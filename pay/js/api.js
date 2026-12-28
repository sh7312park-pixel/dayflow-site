// 설정 · 로그인 · 서버 함수 호출 (화면과 무관). 서버 주소 · 키는 config.js(환경변수로 만든 파일)에서만 와요 — 코드에는 값이 없어요.

/** 세션 값은 이 탭에만 (탭을 닫으면 사라짐). 비밀번호는 저장하지 않아요 */
export const session = {
  get: (k) => sessionStorage.getItem("dfw_" + k),
  set: (k, v) => sessionStorage.setItem("dfw_" + k, v),
  del: (k) => sessionStorage.removeItem("dfw_" + k),
};

/** config.js 읽기. 환경은 practice(연습) · production(상용) 두 가지뿐이고, 값이 다 있을 때만 ok */
export function loadConfig() {
  const c = window.DAYFLOW_PAY_CONFIG || {};
  const cfg = { env: c.env, url: String(c.supabaseUrl || "").trim().replace(/\/+$/, ""), pub: String(c.publishableKey || "").trim(), ck: String(c.tossClientKey || "").trim() };
  cfg.ok = (cfg.env === "practice" || cfg.env === "production") && !!cfg.url && !!cfg.pub && !!cfg.ck;
  return cfg;
}

/** 서버 · 키 확인 (로그인 전에도 쓰는 부분). 문제가 있으면 사용자에게 보일 글로 Error. 연습 = 연습 서버 + 테스트 키 · 상용 = 상용 서버 + 실서비스 키 — 하나라도 섞이면 거절해요 */
export function assertConfig(cfg) {
  if (!cfg.ok) throw new Error("결제 페이지가 아직 준비되지 않았어요. 고객센터로 문의해 주세요.");
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(cfg.url)) throw new Error("서버 주소 설정이 올바르지 않아요");
  const prod = cfg.env === "production", prodUrl = cfg.url === "https://iboreccphqjapseumgvl.supabase.co";
  if (prod && !prodUrl) throw new Error("실제 결제 페이지인데 상용 서버 주소가 아니에요");
  if (!prod && prodUrl) throw new Error("상용 서버 주소예요. 연습 결제 페이지에서는 연습 서버(hkzibewlwaeicsekxlnx)만 쓸 수 있어요");
  if (prod && !cfg.ck.startsWith("live_ck_")) throw new Error("실제 결제 페이지에서는 토스 실서비스 키(live_ck_)만 쓸 수 있어요");
  if (!prod && !cfg.ck.startsWith("test_ck_")) throw new Error("토스 클라이언트 키는 test_ck_ 로 시작하는 테스트 키만 쓸 수 있어요");
}

export function jwtExp(t) { try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp * 1000; } catch { return 0; } }
/** 로그인 토큰이 있고 아직 안 지났는지 (약 1시간) */
export const isLoggedIn = (token) => !!token && jwtExp(token) > Date.now();

/** 결제 전 확인: 설정 + 로그인(토큰 만료 포함) */
export function assertReady(cfg, token) {
  assertConfig(cfg);
  if (!token) throw new Error("먼저 로그인해 주세요");
  if (!isLoggedIn(token)) throw new Error("로그인 시간이 지났어요 (약 1시간). 다시 로그인해 주세요.");
}

/** 서버의 답을 기다리는 시간. 서버가 토스를 최대 60초 기다리므로 그보다 길게 (짧으면 결제된 것을 못 보고 끊어요) */
export const CALL_TIMEOUT_MS = 90 * 1000;
/** 인터넷이 끊기거나 답이 너무 늦음 → 서버가 처리했는지 알 수 없는 상태 (거절 · 실패와 구분해서 안내해요) */
export class NoAnswerError extends Error {
  constructor() { super("인터넷 연결이 끊겼거나 서버의 답이 늦어요. 연결을 확인하고 다시 시도해 주세요."); this.name = "NoAnswerError"; }
}

/** 서버 함수 호출 (Supabase Edge Function). 답을 못 받으면 NoAnswerError */
export async function call(cfg, token, fn, body, timeoutMs = CALL_TIMEOUT_MS) {
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), timeoutMs);
  let r, j;
  try {
    r = await fetch(cfg.url + "/functions/v1/" + fn, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: cfg.pub, Authorization: "Bearer " + token },
      body: JSON.stringify(body), signal: ac.signal,
    });
    j = await r.json().catch((e) => { if (r.ok || ac.signal.aborted) throw e; return {}; });   // 성공이라는데 내용을 못 읽었으면 결과를 모르는 것
  } catch { throw new NoAnswerError(); }
  finally { clearTimeout(timer); }
  return { ok: r.ok, status: r.status, body: j };
}

/**
 * 요금제를 바꾸면 어떻게 되는지 서버에 미리 물어봐요 (plan_change_preview · 저장하지 않음).
 * { ok: true, data } = data.immediate 가 true 면 오늘부터 바로 바뀜 · { ok: true, data: null } = 아직 이 기능이 없는 서버(예전 방식) · { ok: false } = 확인 실패
 */
export async function previewChange(cfg, token, tier, months, mode = null) {
  try {
    const r = await fetch(cfg.url + "/rest/v1/rpc/plan_change_preview", {
      method: "POST", headers: { "Content-Type": "application/json", apikey: cfg.pub, Authorization: "Bearer " + token },
      body: JSON.stringify(mode === "now" || mode === "later" ? { p_tier: tier, p_months: months, p_mode: mode } : { p_tier: tier, p_months: months }),   // p_mode: 110번 SQL 전환 시점
    });
    if (r.status === 404) return { ok: true, data: null };
    const j = await r.json().catch(() => null);
    return r.ok && j && typeof j.immediate === "boolean" ? { ok: true, data: j } : { ok: false };
  } catch { return { ok: false }; }
}

/** 주소의 '#code=…'(앱이 붙인 자동 로그인 코드)를 꺼내고 주소에서 바로 지움. 모양이 틀리면 null */
export function takeHandoffCode(loc = location, hist = history) {
  const m = /(?:^#|&)code=([A-Za-z0-9_-]{43})(?:&|$)/.exec(loc.hash || "");
  if (loc.hash) hist.replaceState(null, "", loc.pathname + loc.search);
  return m ? m[1] : null;
}

/** 자동 로그인 코드를 한 번 써서 로그인 (서버 pay-handoff). 성공하면 { ok, token, email } · 지남 · 이미 씀 · 오류면 { ok: false } */
export async function redeemHandoff(cfg, code) {
  assertConfig(cfg);
  try {
    const r = await fetch(cfg.url + "/functions/v1/pay-handoff", {
      method: "POST", headers: { "Content-Type": "application/json", apikey: cfg.pub },
      body: JSON.stringify({ action: "redeem", code }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token || !isLoggedIn(j.access_token)) return { ok: false, status: r.status };
    return { ok: true, token: j.access_token, email: j.email || "" };
  } catch { return { ok: false, status: 0 }; }
}

/** 앱에서 넘어온 뒤 결제를 시작할 수 있는 시간 (오래 열어 둔 탭은 앱에서 계정을 바꿨을 수 있어서 다시 열게 해요) */
export const HANDOFF_MAX_MS = 10 * 60 * 1000;
/** 앱에서 넘어온 시각(handedAt)이 10분 안인지 */
export const handoffFresh = (handedAt, now = Date.now()) => Number.isFinite(handedAt) && handedAt > 0 && now - handedAt >= 0 && now - handedAt <= HANDOFF_MAX_MS;
