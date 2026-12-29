// 요금제 데이터 · 금액 · 날짜 계산 (화면과 무관한 순수 함수 — 점검하기 쉬워요).
// ⚠ 표시용 요금표예요. 앱 PlanCatalog(License.cs) · 서버 요금표(결제_요금표.sql)와 같아야 하고, 실제 청구 금액은 서버가 정해요.
//    tests/server 가 이 파일의 요금을 읽어 서버 · 앱 요금과 대조해요 → 아래 한 줄 모양(`코드: { name: "…",` 다음 줄 `monthly: …, yearly: …`)을 바꾸지 마세요.

export const PLANS = {
  GENERAL:      { name: "DayFlow 무료(일반)",
    monthly: 0, yearly: 0, subtitle: "일반 · 메모 · D-Day", tag: "즉시 이용 가능", sync: false, accent: "starter", recommended: false },
  GENERAL_SYNC: { name: "DayFlow Plus",
    monthly: 2990, yearly: 29900, subtitle: "클라우드 동기화 포함", tag: "동기화 포함", sync: true, accent: "plus", recommended: true },
  TAX:          { name: "DayFlow Tax",
    monthly: 1990, yearly: 19900, subtitle: "세무 기능 포함", tag: "즉시 이용 가능", sync: false, accent: "tax", recommended: false },
  TAX_SYNC:     { name: "DayFlow Tax Prime",
    monthly: 4990, yearly: 49900, subtitle: "세무 기능 + 클라우드", tag: "동기화 포함", sync: true, accent: "prime", recommended: false },
  OFFICE5:      { name: "DayFlow Office5 (세무)",
    monthly: 19900, yearly: 199000, subtitle: "관리자 포함 5명 · Tax Prime 기능", tag: "팀 요금제", sync: true, accent: "prime", recommended: false },
  OFFICE5_GENERAL: { name: "DayFlow Office5 (일반)",
    monthly: 11900, yearly: 119000, subtitle: "관리자 포함 5명 · Plus 기능 · 팀 일정 공유", tag: "팀 요금제", sync: true, accent: "plus", recommended: false },
};
export const ALL_PLAN_ORDER = ["GENERAL", "GENERAL_SYNC", "TAX", "TAX_SYNC", "OFFICE5", "OFFICE5_GENERAL"];   // OFFICE5_GENERAL = 일반 팀 (2026-12-19 · 94번 SQL)   // OFFICE5 = 팀 요금제 (2026-12-18 · 추가 좌석은 앱 관리자 창에서 · 실제 금액은 서버가 좌석까지 더해 정함)
// 판매하지 않는(숨긴) 요금제: 결제 화면에 카드가 안 보이고 고를 수 없어요. 요금 · 이름은 PLANS 에 그대로 둬요(다시 팔 때 여기서만 빼면 돼요 · 앱 License.cs PlanInfo.Hidden 과 같게).
// 2026-12-18: 세무(로컬 · DayFlow Tax) 숨김 → 일반 · 일반동기화 · 세무동기화 세 가지만 팔아요
export const HIDDEN_PLANS = ["TAX"];
// 결제하지 않는 무료 요금제 (2026-12-18: 무료(일반) · 서버 요금표에서도 꺼 둠 → 74번 SQL). 결제 화면에는 늘 안 보이고 고를 수 없어요 (무료는 앱에서 로그인만 하면 써요)
export const FREE_PLANS = ["GENERAL"];
export const PLAN_ORDER = ALL_PLAN_ORDER.filter((c) => !HIDDEN_PLANS.includes(c) && !FREE_PLANS.includes(c));
/** 결제 화면에 보일 요금제: 판매 중인 유료 요금제 + (숨긴 요금제라도) 지금 구독 중인 것 (앱 구독 창과 같은 규칙) · 무료 요금제는 늘 빠짐 */
export const plansShown = (current = null) => ALL_PLAN_ORDER.filter((c) => !FREE_PLANS.includes(c) && (!HIDDEN_PLANS.includes(c) || (current && current.code === c)));
/** 결제 화면에서 고를 수 있는 요금제인지 (숨긴 요금제는 지금 그 요금제를 쓰는 계정만 · 모르는 코드는 false) */
export const isOffered = (code, current = null) => plansShown(current).includes(code);
/** 세무 묶음 요금제인지 (나머지는 일반 묶음) — 앱 구독 창처럼 일반(Plus · Office5 일반) · 세무(Tax Prime · Office5) 로 나눠 보여요 (2026-12-19) */
export const isTaxPlan = (code) => code === "TAX" || code === "TAX_SYNC" || code === "OFFICE5";
export const DEFAULT_PLAN = "GENERAL_SYNC";   // 추천 요금제
// Office5 추가 좌석 1석 값 (서버 요금표 OFFICE5_SEAT · 앱 TeamPolicy 와 같음) · 앱이 ?seats=총좌석 으로 알려 줌
export const OFFICE5_SEAT = { monthly: 3990, yearly: 39900 };   // 2026-12-20 다시 3,990 · 39,900 (96번 SQL)
export const OFFICE5_GENERAL_SEAT = { monthly: 2490, yearly: 24900 };   // 일반 팀 1석 (서버 OFFICE5_GENERAL_SEAT · 앱 TeamPolicy.GeneralSeat*)
/** Office5 요금제인지 (세무 팀 · 일반 팀) */
export const isOffice5 = (code) => code === "OFFICE5" || code === "OFFICE5_GENERAL";
/** 결제 서버에 보낼 tier: 일반 팀도 'OFFICE5' (팀 종류는 앱이 결제 전에 서버에 알려 둠 · 금액은 서버 office5_price 가 종류대로) */
export const serverTier = (code) => (code === "OFFICE5_GENERAL" ? "OFFICE5" : code);
let office5Extra = 0;
/** ?seats= 값(총 좌석 5~100)을 받아 추가 좌석 수로 (이상한 값은 0) */
export function parseSeats(v) { const n = Number(v); return Number.isInteger(n) && n >= 5 && n <= 100 ? n - 5 : 0; }
export function setOffice5Extra(n) { office5Extra = Number.isInteger(n) && n >= 0 && n <= 95 ? n : 0; }
export const office5SeatsLabel = (extra) => "총 " + (5 + extra) + "좌석 · 기본 5 + 추가 " + extra;

/**
 * 앱이 알려 준 '지금 쓰는 요금제' (?current=TAX_SYNC&cycle=1). 정해진 요금제 코드 · 주기(1 · 12)만 받아들이고 나머지는 무시해요.
 * 표시용 힌트일 뿐이에요 — 주소는 누구나 고칠 수 있으니 실제 판단(중복 결제 막기 등)은 서버가 해요. 없으면 null
 */
export function parseCurrent(params) {
  const code = params.get("current"), cycle = Number(params.get("cycle")), until = params.get("until");
  if (!code || !Object.prototype.hasOwnProperty.call(PLANS, code)) return null;
  // until = 지금 기간 마지막 날 (yyyy-MM-dd 모양일 때만 · 표시용)
  return { code, cycle: cycle === 1 || cycle === 12 ? cycle : 0, until: typeof until === "string" && /^\d{4}-\d{2}-\d{2}$/.test(until) && Number.isFinite(Date.parse(until + "T00:00:00Z")) ? until : null };
}

/** 요금제 이름 뒤의 조사: 받침이 있는 이름(… Prime)은 앞의 것, 없는 이름(Plus · Tax)은 뒤의 것 · 무료(일반)은 '반' 받침이라 앞의 것 */
export const PLAN_TAGS = { GENERAL: "일반", GENERAL_SYNC: "일반동기화", TAX: "세무", TAX_SYNC: "세무동기화", OFFICE5: "팀 · 세무동기화", OFFICE5_GENERAL: "팀 · 일반동기화" };   // 앱 SubscribeWindow.TagText 와 같게
/** 영어 이름 뒤에 한국어 이름: "DayFlow Plus (일반동기화)" */
export const fullName = (code) => PLANS[code].name + " (" + PLAN_TAGS[code] + ")";
/** 조사: 괄호 안 마지막 한글의 받침으로 고름 */
const josa = (name, closed, open) => ((name.replace(/[^가-힣]/g, "").slice(-1).charCodeAt(0) - 0xAC00) % 28 ? closed : open);

/**
 * 서버가 계산한 이용 기간을 고른 내용(q)에 넣어요 — 무료 체험 중이거나 처음 구독할 때 실제와 같은 날짜를 보여 주려고.
 * data = 서버 미리 보기. 날짜가 없거나 모양이 다르면 그대로 (오늘 결제한다고 가정한 날짜) · 바로 바뀌는 결제는 changeNoteText 가 따로 안내
 */
export function withPeriod(q, data) {
  if (!q || !data || data.immediate !== false || !dayAfter(data.start) || !dayAfter(data.end) || data.end < data.start) return q;
  const at = (s) => new Date(s + "T00:00:00Z");
  return { ...q, period: { start: at(data.start), end: at(data.end) }, exact: true, trialDays: data.trial_dropped === true ? Math.max(Number(data.dropped_days) || 0, 0) : Number.isInteger(data.trial_days) && data.trial_days > 0 ? data.trial_days : 0, trialDropped: data.trial_dropped === true };   // 112번: 체험 중 즉시 전환은 없어지는 체험 날
}

/** 무료 체험 중에 결제할 때의 한 줄 (체험이 아니면 빈 글): 비동기화 요금제는 체험을 다 쓴 뒤 시작 · 동기화 요금제는 바로 시작하고 체험은 끝남.
 *  단, 베타 기간(~2027-03-31)에는 서버(68번)가 동기화 요금제도 체험을 다 쓴 뒤(4월 1일)부터 시작해요 → 서버가 준 시작일이 오늘보다 뒤면 그렇게 안내 */
function trialText(q, now = Date.now(), betaSync = false) {
  if (!q.exact || !q.trialDays) return "";
  // 베타 기간에 동기화를 켜 둔 체험 계정이 동기화 없는 요금제를 고르면: 결제하면 베타 동기화가 바로 꺼져요 (앱이 ?betasync=1 로 알려 줌 · 2026-12-17)
  const loss = betaSync && !q.plan.sync && ymd(todayKST(now)) <= BETA_LAST_DAY ? BETA_SYNC_LOSS : "";
  const kept = !q.trialDropped && (!q.plan.sync || (q.period && q.period.start > todayKST(now)));   // 112번: 체험 중 즉시 전환은 남은 체험이 끝나요
  return loss + (kept ? "남은 무료 체험 " + q.trialDays + "일을 그대로 다 쓴 뒤에 시작돼요. " : "결제하면 오늘부터 바로 시작되고, 남은 무료 체험 " + q.trialDays + "일은 끝나요. ");
}
/** 베타 마지막 날 (앱 BetaConfig.End · 서버 beta_end() 와 같음) */
export const BETA_LAST_DAY = "2027-03-31";
/** 베타 동기화를 켠 체험 계정이 동기화 없는 요금제를 결제할 때의 안내 (앱 SubscribeWindow.BetaSyncLossNote 와 같은 뜻) */
export const BETA_SYNC_LOSS = "지금 결제하면 3월 31일까지 쓰던 베타 동기화가 바로 꺼져요. 요금은 4월 1일부터 시작해서 3월 31일에 결제해도 손해가 없어요. ";
/** 앱이 알려 준 '베타 동기화를 켜 둔 체험 계정' 표시 (?betasync=1 · 표시용) */
export const parseBetaSync = (params) => params.get("betasync") === "1";

/** 110번 SQL: 서버 미리 보기가 '전환 시점을 고를 수 있는 결제'라고 알려 줬는지 (다른 요금제 · 유료 이용 중이거나 무료 체험 중 · 111번부터 Office5 포함) */
export const switchOffered = (pv) => !!pv && (pv.switch_mode === "now" || pv.switch_mode === "later");
/** 전환 시점이 '종료 후'인데 유료 이용 중이라 오늘 결제하고 다음 기간부터 바뀌는 결제인지 */
export const scheduledPaid = (pv) => !!pv && pv.scheduled === true;
/** 무료 체험 중인 계정의 미리 보기인지 (남은 체험 날이 있음) */
const inTrial = (pv) => !!pv && Number.isInteger(pv.trial_days) && pv.trial_days > 0;
/** 라디오 아래 작은 글 (고르기 전 설명). trial = 무료 체험 중 */
export function switchSubText(mode, trial, team = false) {
  if (mode === "later") return trial ? "남은 무료 체험 동안은 지금 요금제를 쓰고, 체험 다음 날부터 새 요금제 시작" : "남은 기간 끝까지 사용 후, 종료 다음 날부터 새 요금제 시작";
  if (trial) return TRIAL_NOW_SUB;
  return team ? OFFICE5_HOLD_SUB : "오늘부터 바로 시작. 일할 계산 · 환급 없이 기존 남은 기간은 종료됩니다.";
}
/** 112번: 무료 체험 중 '결제 후 즉시 전환' 설명 (결제한 날부터 유료 기간 · 남은 체험은 보상 없이 끝남) — 앱 PlanSwitch.TrialNowSub 와 같은 글 */
export const TRIAL_NOW_SUB = "오늘부터 바로 새 요금제와 유료 기간 시작. 남은 무료 체험 기간은 보상 없이 종료됩니다.";
/** 111번: Office5 '결제 후 즉시 전환' 설명 (기존 요금제 기간은 그대로 유효 · Office5 가 끝난 뒤 남아 있으면 기존 요금제로) — 앱 SubscribeWindow.Office5HoldSub 와 같은 글 */
export const OFFICE5_HOLD_SUB = "오늘부터 바로 시작. 기존 요금제는 원래 끝나는 날까지 유효하고, Office5가 끝난 뒤 남아 있으면 기존 요금제로 돌아갑니다.";
/** 고른 전환 시점의 안내 (서버가 계산한 날짜) · pv = 그 시점으로 받은 미리 보기 */
export function switchNoteText(pv, tier) {
  if (!switchOffered(pv) || !PLANS[tier]) return null;
  const name = fullName(tier), to = josa(name, "으로", "로"), dot = (s) => String(s).replace(/-/g, ".");
  if (pv.switch_mode === "later") {
    if (scheduledPaid(pv)) return "남은 기간(" + dot(pv.prev_end) + "까지) 끝까지 사용 후, 종료 다음 날(" + dot(pv.start) + ")부터 " + name + to + " 바뀌어요. 이용 기간은 " + dot(pv.start) + " ~ " + dot(pv.end) + "이에요.";
    const keep = PLANS[pv.keep_tier] ? fullName(pv.keep_tier) : "지금 요금제";
    return "남은 무료 체험(" + dot(dayBefore(pv.start) || pv.start) + "까지) 동안은 " + keep + josa(keep, "을", "를") + " 그대로 쓰고, " + dot(pv.start) + "부터 " + name + to + " 바뀌어요. 이용 기간은 " + dot(pv.start) + " ~ " + dot(pv.end) + "이에요.";
  }
  if (pv.trial_dropped === true) return "결제하면 오늘부터 바로 " + name + to + " 바뀌어요 (" + dot(pv.start) + " ~ " + dot(pv.end) + "). 남은 무료 체험" + (pv.dropped_days > 0 ? " " + pv.dropped_days + "일" : " 기간") + "은 보상 없이 종료됩니다.";   // 112번: 체험 중 즉시 전환
  if (inTrial(pv)) return "결제하면 기능은 오늘 바로 " + name + to + " 바뀌어요. 유료 이용 기간은 남은 무료 체험 다음 날(" + dot(pv.start) + ")부터 " + dot(pv.end) + "까지예요.";
  if (pv.hold_tier && PLANS[pv.hold_tier] && pv.hold_end) {   // 111번: Office5 로 즉시 — 기존 요금제 기간은 그대로 유효
    const old = fullName(pv.hold_tier);
    return "결제하면 오늘부터 바로 " + name + to + " 바뀌어요 (" + dot(pv.start) + " ~ " + dot(pv.end) + "). 기존 " + old + " 기간(" + dot(pv.hold_end) + "까지)은 그대로 유효해서, " + name + josa(name, "이", "가") + " 끝났을 때 남아 있으면 그날까지 " + old + josa(old, "으로", "로") + " 돌아가요.";
  }
  return "결제하면 오늘부터 바로 " + name + to + " 바뀌어요 (" + dot(pv.start) + " ~ " + dot(pv.end) + "). 일할 계산 · 환급 없이 기존 남은 기간" + (pv.dropped_days > 0 ? " " + pv.dropped_days + "일" : "") + "은 종료됩니다.";
}
/** 유료 구독 중 '결제 후 즉시 전환'이라 결제 전에 한 번 더 물어야 하는지 · 물을 글 */
export function nowAskText(pv) {
  if (switchOffered(pv) && pv.switch_mode === "now" && pv.trial_dropped === true) return "남은 무료 체험" + (pv.dropped_days > 0 ? " " + pv.dropped_days + "일" : " 기간") + "은 보상 없이 오늘 종료돼요. 바로 전환할까요?";   // 112번: 체험 중 즉시 전환
  if (!switchOffered(pv) || pv.switch_mode !== "now" || pv.immediate !== true || pv.hold_tier) return null;   // 111번: Office5 는 기존 기간이 그대로 유효해서 묻지 않아요
  return "지금 요금제의 남은 기간" + (pv.dropped_days > 0 ? " " + pv.dropped_days + "일" : "") + "은 일할 계산 · 환급 없이 오늘 종료돼요. 바로 전환할까요?";
}

/** 서버 미리 보기(plan_change_preview)가 '오늘부터 바로 바뀜'인지 */
export const changesNow = (pv) => !!pv && pv.immediate === true;

/** 결제 전 안내: 오늘부터 바로 바뀌는 결제. pv = 서버가 계산한 값 (새 마지막 날 · 남은 금액 · 더해지는 날 · 남은 무료 날) */
export function immediateNoteText(pv, tier) {
  if (!changesNow(pv) || !PLANS[tier]) return null;
  const prev = PLANS[pv.prev_tier], next = PLANS[tier], prevName = prev && fullName(pv.prev_tier), nextName = fullName(tier), dot = (s) => String(s).replace(/-/g, ".");
  let t = "결제하면 " + (prev ? "지금 쓰는 " + prevName + josa(prevName, "은", "는") + " 바로 끝나고 " : "") + "오늘부터 " + nextName + josa(nextName, "으로", "로") + " 바뀌어요. ";
  if (pv.credit_days > 0) t += "지금 요금제의 남은 금액 " + won(pv.credit_won) + "만큼 새 요금제를 " + pv.credit_days + "일 더 쓸 수 있어요. ";
  if (pv.free_days > 0) t += "남은 무료 " + pv.free_days + "일도 그대로 이어져요. ";
  t += "새 요금제의 마지막 날은 " + dot(pv.end) + "이에요.";
  if (prev && prev.sync && !next.sync) t += " 클라우드 동기화는 바로 멈춰요.";
  if (prev && String(pv.prev_tier).startsWith("TAX") && !tier.startsWith("TAX")) t += " 세무 기능은 바로 쓸 수 없게 돼요.";
  return t;
}

/** 결제 전 요금제 변경 안내 — 예전 방식(다음 기간부터)으로 동작하는 서버용. 지금 요금제와 다른 요금제를 고른 경우. 마지막 날을 알면 날짜까지 */
export function changeNoteText(current, tier, once, pv = null) {
  if (changesNow(pv)) return immediateNoteText(pv, tier);
  if (!current || current.code === tier || !PLANS[tier]) return null;
  const name = fullName(tier), from = current.until ? dayAfter(current.until) : null;
  const head = from
    ? "지금 요금제는 " + current.until + "까지 그대로 쓰고, " + from + "부터 " + name + josa(name, "으로", "로") + " 바뀌어요. "
    : "요금제를 바꾸면 지금 요금제는 남은 기간 마지막 날까지 그대로 쓰고, 그다음 날부터 " + name + josa(name, "으로", "로") + " 바뀌어요. ";
  return head + (once ? "1개월 이용권은 지금 결제되고, 이용 기간은 바뀌는 날부터 시작해요." : "정기구독은 지금 결제되지 않고, 바뀌기 전날 오전 7시에 자동 결제돼요.");
}

/** 자동결제 시각: 이용 기간 마지막 날 오전 7시(한국 시간) — 서버 billing_pay_hour(127번 SQL) · 앱 BillingText.PayHour 와 같게 */
export const PAY_HOUR = 7;
export const PAY_AT = " 오전 " + PAY_HOUR + "시";
/** 해지 마감 안내 (앱 BillingText.CancelDeadline 과 같은 내용) */
export const CANCEL_DEADLINE = "자동결제는 이용 기간 마지막 날 오전 7시(한국 시간)에 진행되며, 해지를 원하시면 그날 오전 7시 이전까지 해지해 주세요.";
/** 지금 기간의 마지막 날(until)이 오늘이면 오늘 안에 결제돼요: 그 시각을 글로 (오늘이 아니면 null). 7시가 지났으면 서버가 다음 차례(10분마다)에 결제해요 */
export function dueToday(until, now = Date.now()) {
  if (until !== ymd(todayKST(now))) return null;
  return new Date(now + 9 * 3600 * 1000).getUTCHours() < PAY_HOUR ? "오늘" + PAY_AT : "오늘 카드 등록 뒤 약 10분 안";
}

export const won = (n) => Number(n).toLocaleString("ko-KR") + "원";

/**
 * 결제 단추 바로 위 한 줄: 오늘 얼마가 결제되는지 · 자동 결제인지. q = quote 결과.
 * 지금 유료로 이용 중(current)인데 같은 요금제의 주기만 바꿔 등록하면 오늘은 결제되지 않고, 지금 기간 마지막 날 오전 7시에 자동 결제돼요. 다른 요금제는 오늘 결제돼요 (pv = 서버 미리 보기)
 */
export function payLineText(current, q, once, cardChange, pv = null) {
  if (cardChange) return "오늘은 결제되지 않아요 · 다음 자동 결제부터 새 카드로 결제돼요";
  if (!q) return "";
  if (once) return "오늘 " + won(q.amount) + " 한 번만 결제 · 자동 결제 없음";
  const every = q.yearly ? "매년" : "매월";
  const due = current && !changesNow(pv) && !scheduledPaid(pv) ? dueToday(current.until) : null;
  if (due) return due + "에 " + won(q.amount) + " 결제 · 이후 " + every + " 자동 결제";
  if (current && !changesNow(pv) && !scheduledPaid(pv)) return "오늘은 결제되지 않아요 · 지금 기간 마지막 날" + PAY_AT + "부터 " + every + " " + won(q.amount) + " 자동 결제";
  return "오늘 " + won(q.amount) + " 결제 · 이후 " + every + " 자동 결제";
}

/** "2026-12-23" → "2026-12-24" (모양이 다르면 null) */
export function dayAfter(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const t = Date.parse(s + "T00:00:00Z");
  return Number.isFinite(t) ? new Date(t + 86400000).toISOString().slice(0, 10) : null;
}
/** "2026-12-24" → "2026-12-23" (모양이 다르면 null) */
export function dayBefore(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const t = Date.parse(s + "T00:00:00Z");
  return Number.isFinite(t) ? new Date(t - 86400000).toISOString().slice(0, 10) : null;
}

const APP_LEAD = "DayFlow 앱이 켜져 있으면 잠시 뒤(10초 안팎) 자동으로 반영돼요. 바로 안 바뀌면 앱 구독 창의 [새로고침]을 눌러 주세요.";

/**
 * 완료 화면 내용 (서버가 준 값만 씀). q = 고른 요금제 · 주기(quote 결과).
 *  · scheduled: 구독 중에 결제 주기만 바꿔 카드를 등록함 → 지금은 결제하지 않고, 지금 기간 마지막 날 오전 7시에 자동 결제 (변경 예약 · 예전 방식 서버는 다른 요금제도)
 *  · once_done + next_tier: 이용권은 결제됐고, 지금 요금제를 마지막 날까지 쓴 뒤 next_tier_from 부터 새 요금제 (변경 예약)
 */
export function receiptInfo(res, q) {
  let info = receiptInfoBase(res, q);
  // 간편결제: 포인트 · 쿠폰 · 머니로 낸 금액은 카드 매출전표에 없고 그 간편결제 앱에서 확인해요 (토스페이먼츠 간편결제 안내)
  if (res.payLabel && res.payLabel !== "신용/체크카드") info = { ...info, lead: info.lead + " 포인트 · 머니로 결제한 금액의 영수증은 " + res.payLabel + " 앱에서 확인해 주세요." };
  const r = typeof res.receipt === "string" && /^https:\/\/[^\s"'<>]+$/.test(res.receipt) ? res.receipt : null;   // 영수증 보기 (https 만)
  return r ? { ...info, receiptUrl: r } : info;
}
function receiptInfoBase(res, q) {
  const p = q.plan;
  const card = res.payLabel && res.payLabel !== "신용/체크카드" ? ["결제 수단", String(res.payLabel)] : res.card ? ["결제 수단", "신용/체크카드 · " + res.card] : ["결제 수단", "신용/체크카드"];
  if (res.type === "card_changed") return { pill: "카드 변경 완료", title: "카드를 변경했어요", lead: "다음 자동 결제부터 새 카드로 결제돼요. 요금제와 결제 주기는 그대로예요. 오늘 오전 7시 자동 결제가 실패해서 카드를 바꾼 경우에는 약 10분 안에 새 카드로 다시 결제돼요.", rows: [card], total: null };
  const cycle = res.type === "once_done" ? "1개월 이용권" : q.yearly ? "연간 구독" : "월간 구독";
  if (res.type === "scheduled") {
    const from = dayAfter(res.end), due = dueToday(res.end);
    return { pill: "변경 예약 완료", title: "요금제 변경을 예약했어요",
      lead: "지금 요금제는 " + (res.end || "남은 기간 마지막 날") + "까지 그대로 쓰고, " + (from ? from + "부터 " : "그다음 날부터 ") + p.name + josa(p.name, "으로", "로") + " 바뀌어요. " + (due ? "아직 결제되지 않았고, " + due + "에" : "오늘은 결제되지 않았고, " + (from ? res.end : "이용 기간 마지막 날") + PAY_AT + "에") + " 등록한 카드로 자동 결제돼요. " + APP_LEAD,
      rows: [["새 요금제", p.name + " (" + cycle + ")"], ["바뀌는 날", from || "-"], ["자동 결제일", from ? res.end + PAY_AT : "이용 기간 마지막 날" + PAY_AT], card], total: ["자동 결제일에 결제할 금액", won(q.amount)] };
  }
  const amount = res.type === "once_done" ? res.amount : q.amount;
  const rows = [];
  if (res.orderId) rows.push(["주문 번호", res.orderId, true]);
  if (res.type === "once_done" && res.nextTier && res.nextFrom) {
    const lastCur = dayBefore(res.nextFrom);
    rows.push(["새 요금제", p.name + " (" + cycle + ")"], ["바뀌는 날", res.nextFrom], ["이용 마지막 날", res.end ? String(res.end) : "-"], card);
    return { pill: "변경 예약 완료", title: "결제가 완료되고 요금제 변경을 예약했어요",
      lead: "지금 요금제는 " + (lastCur || "남은 기간 마지막 날") + "까지 그대로 쓰고, " + res.nextFrom + "부터 " + p.name + josa(p.name, "으로", "로") + " 바뀌어요. 자동으로 다시 결제되지 않아요. " + APP_LEAD,
      rows, total: ["결제 완료 금액", won(amount)] };
  }
  rows.push(["이용 요금제", p.name + " (" + cycle + ")"], ["이용 마지막 날", res.end ? String(res.end) : "-"], card);
  const lead = res.type === "once_done"
    ? "자동으로 다시 결제되지 않아요. DayFlow 앱이 켜져 있으면 잠시 뒤(10초 안팎) 자동으로 구독 중으로 바뀌어요. 바로 안 바뀌면 앱 구독 창의 [새로고침]을 눌러 주세요."
    : "DayFlow 앱이 켜져 있으면 잠시 뒤(10초 안팎) 자동으로 구독 중으로 바뀌고 모든 기능을 쓸 수 있어요. 바로 안 바뀌면 앱 구독 창의 [새로고침]을 눌러 주세요.";
  return { pill: "구독 활성화 완료", title: "결제가 정상적으로 완료되었어요", lead, rows, total: ["결제 완료 금액", won(amount)] };
}

/**
 * 결제 내용 확인 칸 (앱 구독 창에서 요금제 · 주기를 골라 온 경우). current = 앱이 알려 준 지금 쓰는 유료 요금제(없으면 null), q = quote 결과.
 *  · 처음 구독(체험 · 만료 포함): 오늘 결제 · 다음 자동 결제는 이용 기간 마지막 날 오전 7시
 *  · 이미 유료로 이용 중(current)인데 같은 요금제의 주기를 바꿔 등록: 오늘은 결제되지 않고(서버 toss-billing-charge 'already_paid' → 변경 예약), 지금 기간 마지막 날 오전 7시에 자동 결제
 *  · 이미 유료로 이용 중인데 다른 요금제(pv.immediate): 오늘 결제하고 바로 바뀜 · 마지막 날은 서버가 계산한 값
 *  · 1개월 이용권: 오늘 한 번만 결제 · 다음 자동 결제 없음
 * 표시용이에요 — 실제 청구 여부 · 금액은 서버가 정해요.
 */
export function confirmInfo(current, q, pv = null, betaSync = false) {
  if (!q) return null;
  const p = q.plan, once = q.once, now = changesNow(pv), scheduled = !!current && !once && !now && !scheduledPaid(pv);   // 110번: 다른 요금제를 '종료 후 전환'으로 고르면 오늘 결제해요
  const dot = (s) => String(s).replace(/-/g, ".");
  const cycle = once ? "1개월 이용권 (한 번만 결제)" : q.yearly ? "연간 구독 (12개월)" : "월간 구독 (매월)";
  const due = scheduled ? dueToday(current.until) : null;   // 지금 기간의 마지막 날이 오늘이면 '오늘은 결제되지 않아요'가 아니에요
  const amount = scheduled && !due ? won(0) : won(q.amount);
  const amountSub = due ? due + "에 결제돼요" : scheduled ? "오늘은 결제되지 않아요" : once ? "부가세 포함 · 한 번만 결제" : q.yearly && q.discount > 0 ? "정가 " + won(q.list) + "에서 " + won(q.discount) + " 할인" : "부가세 포함";
  let next, note;
  if (once) {
    next = "없음 (자동 결제 안 함)";
    note = trialText(q, Date.now(), betaSync) + (now ? "새 요금제의 마지막 날은 " + dot(pv.end) : "이용 기간은 " + dotted(q.period.start) + " ~ " + dotted(q.period.end)) + "이에요. 끝나면 무료(일반)로 바뀌고, 계속 쓰려면 다시 결제해 주세요.";
  } else if (scheduled) {
    next = (current.until ? dot(current.until) + (due && due !== "오늘" + PAY_AT ? "" : PAY_AT) : "지금 이용 기간 마지막 날" + PAY_AT) + " · " + won(q.amount);
    note = current.code === q.code
      ? "지금 이용 기간" + (current.until ? "(" + dot(current.until) + "까지)" : "") + "이 끝나면 " + (q.yearly ? "연간" : "월간") + " 구독으로 이어지고, 요금은 " + (due || "지금 이용 기간 마지막 날" + PAY_AT) + "에 등록한 카드로 자동 결제돼요. 해지를 원하시면 그 전까지 해지해 주세요."
      : null;   // 다른 요금제로 바꾸는 안내는 아래 change-note 가 해요
  } else if (now) {
    next = dot(pv.end) + PAY_AT + " · " + won(q.amount);
    note = null;   // 남은 금액 · 더해지는 날 안내는 아래 change-note 가 해요
  } else {
    next = dotted(q.period.end) + PAY_AT + " · " + won(q.amount);
    note = trialText(q, Date.now(), betaSync) + "이용 기간은 " + dotted(q.period.start) + " ~ " + dotted(q.period.end) + "이에요. " + CANCEL_DEADLINE + (q.exact ? "" : " 날짜는 오늘 결제한다고 가정한 안내예요.");
  }
  return { plan: p.name + " (" + p.subtitle + ")", cycle, amount, amountSub, next, note, scheduled };
}

// 날짜 규칙: 앱 SubscriptionPeriod.cs · 서버 sub_period_end 와 같음 (n개월 뒤 같은 날짜 · 없으면 그 달 마지막 날 · 마지막 날 = 그 전날)
export function addMonthsClamped(d, n) {
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + n, day = d.getUTCDate();
  const ny = y + Math.floor(m / 12), nm = ((m % 12) + 12) % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return new Date(Date.UTC(ny, nm, Math.min(day, last)));
}
export const ymd = (d) => d.toISOString().slice(0, 10);
export const dotted = (d) => ymd(d).replace(/-/g, ".");
export function todayKST(now = Date.now()) { const d = new Date(now + 9 * 3600 * 1000); d.setUTCHours(0, 0, 0, 0); return d; }   // 한국 날짜 오늘 (UTC 자정으로 표현)

/** 오늘 결제한다고 가정한 이용 기간: 시작 · 마지막 날 (다음 자동결제는 마지막 날 오전 7시) */
export function periodFor(months, now = Date.now()) {
  const start = todayKST(now), next = addMonthsClamped(start, months);
  return { start, end: new Date(next.getTime() - 86400000) };
}

/** 연간 혜택 글 — 요금표에서 계산 (할인율을 글로 적어 두지 않아요): "2달 무료" · 딱 떨어지지 않으면 "16.7% 할인" */
export function yearlyBenefit(planCode) {
  const p = PLANS[planCode];
  if (!p) return null;
  const saved = p.monthly * 12 - p.yearly, free = saved / p.monthly;
  if (saved <= 0) return { text: "1년", sub: "12개월 이용" };
  return Number.isInteger(free) ? { text: free + "달 무료", sub: "12개월 이용 · " + (12 - free) + "개월 결제" }
    : { text: Math.round(saved / (p.monthly * 12) * 1000) / 10 + "% 할인", sub: "12개월 이용 · " + won(saved) + " 할인" };
}

/**
 * 선택 내용의 금액 · 문구. once = 1개월 이용권(한 번만 결제 · 자동 갱신 없음, 월 요금과 같음).
 * discount: 연간 구독이 월 요금 × 12 보다 싼 만큼 (2개월 할인).
 */
export function quote(planCode, months, once = false, now = Date.now()) {
  let p = PLANS[planCode];
  if (!p) return null;
  const yearly = months === 12;
  // Office5: 앱 구독 창에서 고른 추가 좌석만큼 더함 (서버 office5_price 와 같은 계산 · 실제 청구는 서버가)
  const extra = isOffice5(planCode) ? office5Extra : 0;
  const seat = planCode === "OFFICE5_GENERAL" ? OFFICE5_GENERAL_SEAT : OFFICE5_SEAT;
  if (extra > 0) p = { ...p, name: p.name + " (" + office5SeatsLabel(extra) + ")", monthly: p.monthly + seat.monthly * extra, yearly: p.yearly + seat.yearly * extra };
  const list = yearly ? p.monthly * 12 : p.monthly;
  const amount = yearly ? p.yearly : p.monthly;
  const per = periodFor(months, now);
  return {
    plan: p, code: planCode, months, once, yearly, amount, list,
    discount: list - amount, discountPct: list ? Math.round(((list - amount) / list) * 1000) / 10 : 0,
    unit: once ? "" : yearly ? "/ 년" : "/ 월",
    cycleLabel: once ? "1개월 이용권 (한 번만 결제)" : yearly ? "연간 구독" : "월간 구독",
    period: per,
  };
}
