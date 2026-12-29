// 결제 페이지 진입점: 상태 보관 · 화면(ui.js)과 결제(payment.js) · 서버(api.js) 연결.
import { PLANS, DEFAULT_PLAN, isOffered, quote, parseSeats, setOffice5Extra, yearlyBenefit, won, parseCurrent, receiptInfo, changeNoteText, payLineText, confirmInfo, changesNow, dayAfter, dueToday, PAY_AT, withPeriod, parseBetaSync, serverTier, fullName,
  isOffice5, switchOffered, scheduledPaid, switchSubText, switchNoteText, nowAskText } from "./plans.js";
import * as api from "./api.js";
import * as ui from "./ui.js";
import { consentPayload, startPayment, resume, onceAllowed, abandonOrder, ONCE_BLOCK_MSG } from "./payment.js";

const { $ } = ui;
const cfg = api.loadConfig();
const params = new URLSearchParams(location.search);
// 카드 변경 모드 (앱 [카드 변경]이 열어 준 주소 ?mode=card_change): 요금제 · 주기 선택 · 금액 요약을 숨기고 카드만 새로 등록 — 결제는 하지 않아요
// 토스 창에서 돌아오면 주소에 모드가 없어서, 결제를 시작할 때 이 탭에 남긴 표시로 같은 화면을 이어 보여요
const RETURNED = ["code", "authKey", "paymentKey"].some((k) => params.has(k));
const CARD_CHANGE = params.get("mode") === "card_change" || (RETURNED && api.session.get("mode") === "card_change");
// Office5 총 좌석 (앱 구독 창이 ?seats= 로 알려 줌 · 토스 창에서 돌아오면 이 탭에 남긴 값으로)
if (params.has("seats")) api.session.set("seats", String(parseSeats(params.get("seats")) + 5));
setOffice5Extra(parseSeats(params.get("seats") ?? api.session.get("seats")));
// 앱에서 요금제 · 구독 주기를 골라 온 주소(?plan=…&months=1|12) → 다시 고르지 않고 2단계(결제 정보 확인)부터 시작해요
const CONFIRM = !CARD_CHANGE && Object.prototype.hasOwnProperty.call(PLANS, params.get("plan") || "") && (params.get("months") === "1" || params.get("months") === "12");

// ── 상태: 이 탭에만 임시 보관 (탭을 닫으면 사라짐 · 비밀번호는 저장 안 함) ──
const state = { tier: DEFAULT_PLAN, months: 12, kind: "recurring", method: "CARD", token: api.session.get("jwt") || "", who: api.session.get("who") || "", busy: false, step: CONFIRM || CARD_CHANGE || RETURNED ? 2 : 1,
  sw: ["now", "later"].includes(params.get("sw")) ? params.get("sw") : api.session.get("sw") === "now" ? "now" : "later" };   // 110번: 다른 요금제로 바꾸는 시점 (앱 구독 창이 ?sw= 로 알려 줌 · 기본 = 현재 이용 기간 종료 후)
const handoff = api.takeHandoffCode();   // 앱이 붙인 자동 로그인 코드 (주소에서는 바로 지워요)
// 앱에서 넘어왔으면 이 탭에 남아 있던 로그인은 먼저 지워요 — 앱에 로그인한 계정이 아닌 계정으로 결제되지 않게
if (handoff) { state.token = ""; state.who = ""; api.session.del("jwt"); api.session.del("who"); api.session.del("hat"); }
// 앱이 알려 준 지금 쓰는 요금제 (유료 구독 중일 때만 · 표시용 — 실제 판단은 서버). 토스 창에서 취소하고 돌아와도 같은 안내가 보이게 이 탭에 적어 두고, 앱에서 새로 열면 지워요
const CURRENT = CARD_CHANGE ? null : (() => {
  const cur = parseCurrent(params);
  if (cur) { api.session.set("cur", new URLSearchParams({ current: cur.code, cycle: String(cur.cycle), until: cur.until || "" }).toString()); return cur; }
  if (RETURNED) return parseCurrent(new URLSearchParams(api.session.get("cur") || ""));
  api.session.del("cur");
  return null;
})();
// 앱이 알려 준 '베타 동기화를 켜 둔 체험 계정' (표시용 — 동기화 없는 요금제를 고르면 결제 전 안내). 토스 창에서 돌아와도 같게 이 탭에 적어 둬요
const BETA_SYNC = CARD_CHANGE ? false : (() => {
  if (parseBetaSync(params)) { api.session.set("bsync", "1"); return true; }
  if (RETURNED) return api.session.get("bsync") === "1";
  api.session.del("bsync");
  return false;
})();
const handedAt = () => Number(api.session.get("hat"));   // 앱에서 넘어와 로그인한 시각 (이 탭에만)
const EXPIRED_MSG = "결제창을 연 지 10분이 지났어요. 다른 계정으로 결제되지 않도록, DayFlow 앱의 구독 창에서 결제창을 다시 열어 주세요.";
(function restore() {
  const t = api.session.get("tier"), m = api.session.get("months"), k = api.session.get("kind");
  if (PLANS[t] && isOffered(t, CURRENT)) state.tier = t;   // 숨긴 요금제(세무 로컬)는 고르지 않아요
  if (m === "1" || m === "12") state.months = Number(m);
  if (k === "once" || k === "recurring") state.kind = k;
  // 앱 [구독하기]가 열어 준 주소(?plan=…&months=…)가 우선
  const plan = params.get("plan"), months = params.get("months");
  if (plan && PLANS[plan] && isOffered(plan, CURRENT)) state.tier = plan;
  if (months === "1" || months === "12") state.months = Number(months);
  if (state.months !== 1) state.kind = "recurring";
})();
let askMonthly = false;   // 연간에서 자동 결제를 끄려고 해서 '월간 이용권으로 바꿀까요?'를 묻는 중
const persist = () => { api.session.set("tier", state.tier); api.session.set("months", String(state.months)); api.session.set("kind", state.kind); api.session.set("jwt", state.token); api.session.set("sw", state.sw); };

const isOnce = () => state.kind === "once" && state.months === 1 && !CARD_CHANGE;   // 1개월 이용권(단건) 결제 방식
const curQuote = () => quote(state.tier, state.months, isOnce());
const reqs = () => [...document.querySelectorAll(".c-req")].filter((c) => !c.closest("label").hidden);   // 단건이면 정기결제 동의 칸은 숨기고 필수에서 뺌
// 결제할 수 있는 로그인 = 앱에서 넘어온 로그인 + 넘어온 지 10분 안 (직접 로그인은 없어요)
const loggedIn = () => api.isLoggedIn(state.token) && api.handoffFresh(handedAt());
// 지금 쓰는 요금제 · 같은 결제 주기를 또 결제하려는지 (주기를 모르면 막지 않음 — 서버가 판단). 1개월 이용권은 서버가 정기구독 중이면 따로 막아요
const sameAsCurrent = () => !!CURRENT && !isOnce() && CURRENT.code === state.tier && CURRENT.cycle !== 0 && CURRENT.cycle === state.months;

// ── 요금제 변경 미리 보기 (서버 계산): 로그인한 뒤 고른 요금제 · 주기마다 한 번 물어봐요. 확인이 끝나기 전 · 실패하면 결제 단추를 잠가요 (틀린 안내를 보고 결제하지 않게)
const previews = new Map();   // "요금제|개월" → { state: "wait" | "ok" | "fail", data }
const swFor = () => state.sw;   // 111번: Office5 도 전환 시점을 골라요
const previewKey = () => state.tier + "|" + state.months + "|" + (swFor() || "");
function currentPreview() {
  if (CARD_CHANGE || !cfg.ok || !loggedIn()) return { state: "ok", data: null };
  const key = previewKey();
  let p = previews.get(key);
  if (!p) {
    p = { state: "wait", data: null }; previews.set(key, p);
    api.previewChange(cfg, state.token, serverTier(state.tier), state.months, swFor()).then((r) => { p.state = r.ok ? "ok" : "fail"; p.data = r.ok ? r.data : null; if (previewKey() === key) refresh(); });
  }
  return p;
}
/** Office5: 앱에서 고른 팀 종류 · 좌석으로 서버가 계산한 금액(98번 SQL price)이 이 화면 금액과 다르면 결제하지 않게 (다른 창에서 좌석 · 종류를 바꾼 경우 등) */
const priceDiffers = (pre) => !CARD_CHANGE && Number.isFinite(pre.data?.price) && pre.data.price !== curQuote().amount;
const PRICE_DIFF = "결제할 금액이 이 화면과 달라요. 앱에서 고른 팀 종류나 좌석이 바뀐 것 같아요. 앱의 구독 창에서 [구독하기]를 다시 눌러 주세요.";
const PREVIEW_WAIT = "요금제를 바꾸면 어떻게 되는지 서버에서 확인하는 중이에요…";
const PREVIEW_FAIL = "서버에서 요금제 변경 내용을 확인하지 못해 결제를 잠갔어요. 인터넷 연결을 확인한 뒤 이 페이지를 새로고침해 주세요.";

function refresh() {
  if (!loggedIn() && state.token) { state.token = ""; state.who = ""; api.session.del("who"); api.session.del("hat"); persist(); ui.setStatus(EXPIRED_MSG, "warn"); }
  ui.renderAuth(loggedIn(), state.who);
  const pre = currentPreview(), pv = changesNow(pre.data) ? pre.data : null;
  const offered = !CARD_CHANGE && pre.state === "ok" && switchOffered(pre.data);   // 110번: 전환 시점을 고를 수 있는 결제 (서버가 알려 줌)
  const trialPv = offered && Number.isInteger(pre.data.trial_days) && pre.data.trial_days > 0;
  const team = isOffice5(state.tier);   // 111번: Office5 즉시 전환은 기존 요금제 기간이 그대로 유효 (잃는 것이 없어 빨간 글이 아님)
  if (!CARD_CHANGE) ui.renderSwitch(offered, state.sw, { later: switchSubText("later", trialPv, team), now: switchSubText("now", trialPv, team) }, trialPv || !team);   // 112번: 체험 중 즉시 전환은 남은 체험이 없어져서 빨간 글
  if (!offered) ui.showNowAsk(null);
  if (!isOnce()) state.method = "CARD";   // 정기구독 · 카드 변경은 카드만
  ui.renderMethods(state.method, isOnce());
  if (!CARD_CHANGE) {
    ui.renderPlans(state.tier, state.months, CURRENT);
    const gift = yearlyBenefit(state.tier);
    ui.renderCycle(state.months, state.kind, askMonthly ? quote(state.tier, 1, true).amount : null, gift, PLANS[state.tier]);
    const shown = withPeriod(curQuote(), pre.data);   // 서버가 계산한 이용 기간 (체험 중이면 체험 다음 날부터 등)
    ui.renderSummary(shown, pv ? pv.end.replace(/-/g, ".") : null, gift.text);
    ui.renderConfirm(confirmInfo(CURRENT, shown, pv || pre.data, BETA_SYNC), shown, !!pv);
    $("sec-methods").hidden = !isOnce();   // 결제 수단은 1개월 이용권(간편결제를 고를 수 있음)일 때만 보여요 — 정기결제는 카드만이라 고를 게 없어요
    $("yearly-note").hidden = isOnce() || state.months !== 12;   // 연간 구독: 중도 해지 환불 기준
    $("monthly-note").hidden = !$("yearly-note").hidden;
  }
  ui.renderStep(state.step, !state.busy && !CARD_CHANGE);
  $("row-c3").hidden = isOnce();
  $("cancel-how").hidden = isOnce();
  $("terms-title").textContent = isOnce() ? "서비스 이용약관, 개인정보 처리방침 및 환불 규정에 모두 동의합니다." : "서비스 이용약관, 개인정보 처리방침 및 정기결제 · 환불 규정에 모두 동의합니다.";
  const all = reqs();
  $("c-all").checked = all.length > 0 && all.every((c) => c.checked);
  if ($("c-all").checked) ui.warnTerms(false);
  const q = curQuote();
  // 같은 요금제의 주기만 바꾸면 오늘은 결제되지 않고 카드만 등록돼요 (지금 기간 마지막 날 오전 7시에 자동 결제). 다른 요금제는 오늘 결제하고 바로 바뀌어요
  const label = CARD_CHANGE ? "카드 변경하기" : isOnce() ? won(q.amount) + " 결제하기 (한 번만)" : offered ? won(q.amount) + " 결제하고 요금제 변경하기" : CURRENT && !pv && !scheduledPaid(pre.data) ? (dueToday(CURRENT.until) ? "카드 등록하기" : "카드 등록하기 (오늘 결제 0원)") : won(q.amount) + (pv ? " 결제하고 요금제 변경하기" : " 결제하기");
  const same = sameAsCurrent();
  $("same-note").hidden = !same;
  const diff = pre.state === "ok" && priceDiffers(pre);
  const note = diff ? PRICE_DIFF : pre.state === "wait" && CURRENT ? PREVIEW_WAIT : pre.state === "fail" ? PREVIEW_FAIL
    : offered ? switchNoteText(pre.data, state.tier)   // 110번: 고른 전환 시점의 날짜 (서버 계산)
    : changeNoteText(CURRENT, state.tier, isOnce(), pv);   // 다른 요금제로 바꾸면: 오늘부터 바로 · 남은 금액은 날짜로
  const prev = pv && PLANS[pv.prev_tier] ? pv.prev_tier : offered && PLANS[pre.data.prev_tier] ? pre.data.prev_tier : offered && PLANS[pre.data.keep_tier] ? pre.data.keep_tier : CURRENT ? CURRENT.code : null;
  const later = offered && state.sw === "later";
  const head = pre.state === "ok" && !diff && note && prev && prev !== state.tier
    ? { title: pv ? "요금제 즉시 변경 안내" : "요금제 변경 안내", pill: later ? "현재 기간 종료 후 적용" : pv || offered ? "오늘부터 적용" : "다음 기간부터 적용", from: fullName(prev), to: fullName(state.tier) } : null;
  ui.renderChange(head, note, pre.state === "fail" || diff);
  const line = same || diff || pre.state !== "ok" ? "" : payLineText(CURRENT, q, isOnce(), CARD_CHANGE, pv || pre.data);
  $("pay-line").textContent = line;
  $("pay-line").hidden = !line;
  ui.renderButton({ label, enabled: cfg.ok && loggedIn() && all.every((c) => c.checked) && !same && pre.state === "ok" && !diff, busy: state.busy });
  $("terms-hint").textContent = (loggedIn() ? "" : "로그인한 뒤 ") + "약관에 모두 동의하면 결제 버튼이 켜져요.";
  $("terms-hint").hidden = cfg.ok && loggedIn() && all.every((c) => c.checked);
}

async function guardOnce() {
  if (!isOnce() || !loggedIn()) { if (!isOnce()) ui.showOnceBlock(""); return; }
  if (!(await onceAllowed(cfg, state.token))) { state.kind = "recurring"; persist(); ui.showOnceBlock(ONCE_BLOCK_MSG); refresh(); }
  else ui.showOnceBlock("");
}

// ── 단계 전환 (화면만 바뀌고 고른 값은 그대로) ──
function goStep(n) {
  if (state.busy || CARD_CHANGE || state.step === 3 || n === state.step) return;
  state.step = n; askMonthly = false; refresh();
  $("formView").scrollTop = 0;
  $(n === 1 ? "h-plans" : "h-sum").focus({ preventScroll: true });
}
$("st-1").addEventListener("click", () => goStep(1));
$("st-2").addEventListener("click", () => goStep(2));
$("back").addEventListener("click", () => goStep(1));
$("next").addEventListener("click", () => goStep(2));
$("terms-more").addEventListener("click", () => ui.showTerms($("terms-body").hidden));
// 결제 단추가 약관 때문에 잠겨 있을 때 누르면(잠긴 단추는 눌림을 받지 않아 바깥 칸이 받아요) 약관 칸을 흔들어 알려요
$("go-wrap").addEventListener("click", (e) => {
  if (e.target !== $("go-wrap") || state.busy || !$("go").disabled) return;
  if (!loggedIn()) return $("auth-out").scrollIntoView({ block: "center" });
  if (!reqs().every((c) => c.checked)) ui.warnTerms(true);
});

// ── 사용자 조작 ──
$("planGrid").addEventListener("click", (e) => { const b = e.target.closest("[data-plan]"); if (b) { state.tier = b.dataset.plan; persist(); refresh(); $("planGrid").querySelector("[aria-checked=true]").focus(); } });
$("cycleSeg").addEventListener("click", (e) => {
  const b = e.target.closest("[data-months]"); if (!b) return;
  askMonthly = false; state.months = Number(b.dataset.months); if (state.months !== 1) { state.kind = "recurring"; ui.showOnceBlock(""); }
  persist(); refresh(); guardOnce();
});
// 자동 결제 체크 (기본 켜짐). 월간에서 끄면 1개월 이용권, 연간은 한 번만 결제가 없어서 체크를 둔 채 월간 이용권으로 바꿀지 물어봐요
$("c-auto").addEventListener("change", () => {
  const on = $("c-auto").checked;
  askMonthly = !on && state.months !== 1;
  if (!askMonthly) state.kind = on ? "recurring" : "once";
  persist(); refresh(); guardOnce();
});
$("ask-yes").addEventListener("click", () => { askMonthly = false; state.months = 1; state.kind = "once"; persist(); refresh(); guardOnce(); });
$("ask-no").addEventListener("click", () => { askMonthly = false; refresh(); });
$("methods").addEventListener("click", (e) => { const b = e.target.closest("[data-method]"); if (b && !b.disabled) { state.method = b.dataset.method; refresh(); } });
$("c-all").addEventListener("change", () => { reqs().forEach((c) => { c.checked = $("c-all").checked; }); refresh(); });
// 110번: 전환 시점 고르기 → 그 시점으로 서버에 다시 물어봐요 (날짜 · 금액 안내가 바뀜)
for (const id of ["sw-later", "sw-now"]) $(id).addEventListener("change", (e) => { if (e.target.checked) { state.sw = e.target.value === "now" ? "now" : "later"; ui.showNowAsk(null); persist(); refresh(); } });
document.querySelectorAll(".c-req").forEach((c) => c.addEventListener("change", refresh));

// 결제 시작 → 토스 창으로 이동해요 (성공하면 이 페이지를 떠나요)
$("now-no").addEventListener("click", () => { ui.showNowAsk(null); $("go").focus(); });
$("now-yes").addEventListener("click", () => { ui.showNowAsk(null); pay(true); });
$("go").addEventListener("click", () => pay(false));
async function pay(nowConfirmed) {
  try {
    if (!reqs().every((c) => c.checked)) return ui.setStatus("필수 약관에 모두 동의해 주세요.", "warn");   // 버튼이 잠겨 있지만 한 번 더 확인
    if (!loggedIn()) { refresh(); return ui.setStatus(EXPIRED_MSG, "warn"); }   // 버튼을 누르는 순간 한 번 더 (탭을 오래 열어 둔 경우)
    if (currentPreview().state !== "ok") return ui.setStatus(PREVIEW_FAIL, "warn");
    if (priceDiffers(currentPreview())) return ui.setStatus(PRICE_DIFF, "warn");
    if (sameAsCurrent()) return ui.setStatus("지금 이용 중인 요금제 · 결제 주기와 같아요. 다른 요금제나 결제 주기를 골라 주세요.", "warn");
    // 110번: 유료 구독 중 '결제 후 즉시 전환'이면 단추 바로 위에서 한 번 더 물어요 (남은 기간은 환급 없이 끝나요)
    const pre = currentPreview(), offered = !CARD_CHANGE && switchOffered(pre.data), ask = offered ? nowAskText(pre.data) : null;
    if (ask && !nowConfirmed) return ui.showNowAsk(ask);
    if (offered) api.session.set("swnote", switchNoteText(pre.data, state.tier) || ""); else api.session.del("swnote");   // 완료 화면에서 다시 보여 줄 안내 (토스 창에 다녀와도)
    state.busy = true; refresh(); persist();
    await startPayment({ cfg, token: state.token, tier: serverTier(state.tier), months: state.months, once: isOnce(), cardChange: CARD_CHANGE, consent: consentPayload(document, isOnce()), easyPay: isOnce() && state.method !== "CARD" ? state.method : null, switchMode: offered ? state.sw : null }, {
      status: (t) => ui.setStatus(t),
      onceBlocked: (t) => { state.kind = "recurring"; persist(); ui.showOnceBlock(t); ui.setStatus(t, "warn"); },
    });
  } catch (e) { ui.setStatus("오류: " + e.message, "err"); }
  finally { state.busy = false; refresh(); }
}

// 닫기: 창을 닫아 보고(앱이 연 탭은 못 닫을 수 있어요), 안 닫히면 "닫힘" 화면
let returning = false;   // 토스에서 돌아와 서버에 결제를 확인하는 중
const closeModal = () => { if (state.busy || returning) return; try { window.close(); } catch { /* ignore */ } ui.showView("closed"); };
$("x").addEventListener("click", closeModal);
$("cancel").addEventListener("click", closeModal);
$("cancel1").addEventListener("click", closeModal);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("modal").hidden) closeModal(); });
document.addEventListener("mousedown", (e) => { if ((e.target === document.body || e.target === document.documentElement) && e.clientX < document.documentElement.clientWidth) closeModal(); });   // 모달 바깥을 누르면 닫기
$("reopen").addEventListener("click", () => { ui.showView(state.step === 3 ? "done" : "form"); });
$("again").addEventListener("click", () => { api.session.del("agreed"); location.href = location.pathname; });
$("done-close").addEventListener("click", closeModal);

// ── 토스에서 돌아왔을 때 ──
/** 완료 화면에 자동 결제 상태 · 다음 결제일 · 오늘 결제한 금액을 더해요 (서버가 준 마지막 날 · 고른 금액만 씀) */
function withAutoRows(info, res, q) {
  const add = res.type === "billing_done" ? [["자동 결제", "켜짐 (언제든 해지 가능)"], ["다음 자동 결제일", res.end && dayAfter(res.end) ? res.end + PAY_AT + " · " + won(q.amount) : "앱 구독 창에서 확인해 주세요"]]
    : res.type === "once_done" ? [["자동 결제", "없음 (한 번만 결제)"]]
    : res.type === "scheduled" ? [["자동 결제", "켜짐 (언제든 해지 가능)"], ["오늘 결제한 금액", "0원"]]
    : [["오늘 결제한 금액", "0원"]];   // card_changed
  return { ...info, rows: [...info.rows, ...add] };
}
const receipt = (res) => {   // 완료 화면 내용 (plans.js · 점검 페이지가 확인) · 110번: 고른 전환 시점 안내를 맨 앞에
  const info = receiptInfo(res, curQuote()), sw = api.session.get("swnote");
  api.session.del("swnote");
  return sw && res.type !== "card_changed" ? { ...info, lead: sw + " " + info.lead } : info;
};
(async () => {
  returning = RETURNED;
  let res;
  try { res = await resume({ cfg, token: state.token, search: location.search }, { status: (t) => ui.setStatus(t) }); }
  finally { returning = false; }
  if (res.type === "none") return;
  // 토스에서 돌아온 결과(취소 · 실패) 안내는 아래쪽에 있어서, 바로 보이게 그 자리로 이동
  setTimeout(() => { try { $("out").scrollIntoView({ block: "center" }); } catch { /* ignore */ } }, 0);
  if (res.type === "once_done" || res.type === "billing_done" || res.type === "scheduled" || res.type === "card_changed") {
    // 3단계 완료: 창을 닫지 않고 같은 모달에서 보여요
    ui.setStatus(""); api.session.del("cur");
    state.step = 3; ui.renderStep(3);
    ui.renderDone(withAutoRows(receipt(res), res, curQuote())); ui.showView("done"); $("d-title").focus({ preventScroll: true }); return;
  }
  if (res.type === "cancelled") {
    // 이용권 주문이면 서버에서 바로 정리 (승인 전이라 돈은 나가지 않았어요) — 안 되면 10분 뒤 서버가 정리
    const cleaned = res.orderId && loggedIn() ? await abandonOrder(cfg, state.token, res.orderId) : false;
    const onceNote = !res.orderId ? "" : cleaned ? "\n바로 다시 결제할 수 있어요." : "\n방금 연 1개월 이용권 주문은 서버에서 최대 10분 뒤 정리돼요. 그 전에 다시 결제하면 '진행 중인 결제가 있어요'라고 나올 수 있어요.";
    if (res.byUser) return ui.setStatus("결제를 취소했어요. 결제되지 않았어요." + onceNote, "info");
    return ui.setStatus("결제(카드 등록)가 되지 않았어요: " + (res.message || "알 수 없는 이유") + " (" + res.code + ")\n결제되지 않았어요. 카드를 확인한 뒤 다시 시도해 주세요." + onceNote, "err");
  }
  ui.setStatus(res.message, "err");   // error · charge_failed
})();

// ── 처음 그리기 ──
if (CARD_CHANGE) {
  for (const id of ["sel", "sec-auto", "refund-box", "stepper", "back", "cf-cycle"]) $(id).hidden = true;
  $("cc-note").hidden = false; $("title").textContent = "카드 변경"; $("h-sum").textContent = "새 카드 등록";
}
if (cfg.ok && cfg.env === "practice") $("env-banner").hidden = false;   // 실제 결제 페이지에는 '테스트 결제 환경' 안내를 보이지 않아요
ui.showView("form");
if (!cfg.ok) ui.setStatus("결제 페이지 설정(config.js)이 없어요. 관리자에게 문의해 주세요.", "err");
refresh();
setTimeout(guardOnce, 0);
// 앱에서 넘어온 자동 로그인 코드 → 한 번 써서 앱의 계정으로 로그인해요. 안 되면 앱에서 다시 열도록 안내 (직접 로그인은 없어요)
if (handoff && cfg.ok) (async () => {
  ui.setStatus("DayFlow 앱의 로그인을 확인하는 중…");
  const r = await api.redeemHandoff(cfg, handoff);
  if (!r.ok) { ui.setStatus("앱의 로그인을 이어받지 못했어요 (시간이 지났거나 이미 쓴 링크예요). DayFlow 앱의 구독 창에서 결제창을 다시 열어 주세요.", "warn"); return; }
  state.token = r.token; state.who = r.email; api.session.set("who", r.email); api.session.set("hat", String(Date.now())); persist();
  refresh(); guardOnce();
  ui.setStatus("약관에 모두 동의한 뒤 결제 버튼을 눌러 주세요. 결제창은 10분 동안 쓸 수 있어요.", "ok");
})();   // 이전에 고른 결제 방식이 단건이면 한 번 확인
