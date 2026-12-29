// 결제 흐름 (토스페이먼츠 + 서버 함수). 화면은 직접 건드리지 않고 hooks(콜백)로만 알려요 → 화면을 바꿔도 결제 코드는 그대로예요.
//
//  정기결제(월/연):  toss-billing-issue prepare(동의 기록 · customerKey) → 토스 카드 등록창 → 돌아오면 issue(빌링키 발급 · 이 페이지는 빌링키를 보지 못해요) → toss-billing-charge first(첫 결제)
//  1개월 이용권(단건): toss-payment-confirm prepare(동의 기록 · 주문 · 서버 금액) → 토스 결제창(카드 전용) → 돌아오면 confirm(서버가 금액 대조 후 최종 승인)
//  카드 변경: prepare(mode=card_change) → 카드 등록창 → issue → 결제하지 않고 끝
//
// hooks: { status(text), onceBlocked(text) } · 결과(resume): { type: none | cancelled | once_done | billing_done | scheduled | card_changed | charge_failed | error, ... }
//   scheduled = 구독 중에 같은 요금제의 결제 주기만 바꿔 카드를 등록함: 지금은 결제하지 않고 지금 기간 마지막 날(end) 오전 7시에 자동 결제 (변경 예약). 다른 요금제는 바로 결제돼서 billing_done
import { call, assertReady, session, NoAnswerError } from "./api.js";
import { explain } from "./errors.js";

// 동의 안내문 버전: index.html 의 동의 글(data-consent)을 고치면 함께 올려요. 서버(consent_documents)에 같은 버전 · 같은 글이 게시돼 있어야 동의가 기록돼요 (tests/server 가 글이 같은지 확인해요)
export const CONSENT_VERSION = "2026-12-draft5";
/** 사용자가 토스 창에서 직접 취소(닫기)한 경우의 코드 — 오류가 아니라 '취소'로 안내해요 */
export const USER_CANCEL_CODES = ["PAY_PROCESS_CANCELED", "USER_CANCEL"];
export const ONCE_BLOCK_MSG = "현재 정기구독 이용 중입니다. 단건 결제는 정기구독 해지 및 만료 후에 이용할 수 있습니다";

// 토스에서 돌아온 뒤 서버의 답을 못 받았을 때: 결제됐는지 모르므로 '실패'라고 하지 않고, 두 번 결제하지 않게 안내해요.
//   서버 쪽: 이용권은 토스에 물어봐서 맞추고 · 카드 등록 뒤 첫 결제는 갱신 작업(10분마다)이 이어서 처리해요 (toss-billing-charge run_due)
const CHECK_APP = " 10분쯤 뒤 DayFlow 앱의 구독 창에서 확인해 주세요.";
export const NO_ANSWER = {
  once: "인터넷 연결이 끊겼거나 서버의 답이 늦어서 결제 결과를 확인하지 못했어요.\n결제됐을 수도 있으니 [결제하기]를 다시 누르지 말아 주세요. 결제됐다면 서버가 토스에 물어봐서 자동으로 맞춰요(약 10분 안)." + CHECK_APP,
  issue: "인터넷 연결이 끊겼거나 서버의 답이 늦어서 카드가 등록됐는지 확인하지 못했어요.\n카드가 등록됐다면 서버가 약 10분 안에 첫 결제를 이어서 진행하니, [결제하기]를 다시 누르지 말아 주세요." + CHECK_APP,
  card: "인터넷 연결이 끊겼거나 서버의 답이 늦어서 카드가 바뀌었는지 확인하지 못했어요. 이 화면에서는 결제하지 않았어요.\nDayFlow 앱의 구독 창에서 카드 번호를 확인해 주세요.",
  first: "카드는 등록됐지만, 인터넷 연결이 끊겼거나 서버의 답이 늦어서 첫 결제 결과를 확인하지 못했어요.\n서버가 약 10분 안에 이어서 처리하니, [결제하기]를 다시 누르지 말아 주세요." + CHECK_APP,
};

/** 화면에 보인 동의 글 그대로 (공백만 한 칸으로 정리) — 지문은 서버가 계산. 1개월 이용권(단건)은 자동 갱신이 없어서 정기결제 동의는 빼고 3가지만 보내요 */
export function consentPayload(root, once) {
  const items = [...root.querySelectorAll("[data-consent]")]
    .filter((e) => !(once && e.getAttribute("data-consent") === "recurring_billing"))
    .map((e) => ({ kind: e.getAttribute("data-consent"), text: e.textContent.trim().replace(/\s+/g, " ") }));
  return { version: CONSENT_VERSION, items };
}

/** 정기결제 · 단건 · 카드 변경 시작 → 토스 창으로 이동해요 (돌아오는 일은 resume 이 맡아요) */
export async function startPayment({ cfg, token, tier, months, once, cardChange, consent, toss, easyPay, switchMode }, hooks) {
  const sw = !cardChange && (switchMode === "now" || switchMode === "later") ? switchMode : undefined;   // 110번 SQL: 다른 요금제로 바꾸는 시점 (서버가 다시 확인해요)
  assertReady(cfg, token);
  const tp = toss || window.TossPayments;
  const back = location.origin + location.pathname;   // 같은 페이지로 돌아와요
  if (once) {
    hooks.status("1) 동의 내용을 서버에 기록하고 주문을 만드는 중…");
    const o = await call(cfg, token, "toss-payment-confirm", { action: "prepare", tier, consent, switch_mode: sw });
    if (!o.ok && o.body.error === "recurring_active") { hooks.onceBlocked(ONCE_BLOCK_MSG); return; }
    if (!o.ok) { hooks.status("주문을 만들지 못했어요: " + explain(o)); return; }
    session.set("agreed", "1");
    // 주문번호를 이 탭에 기억: 결제창을 닫아 취소하고 돌아올 때 주소에 orderId 가 없을 수 있어서 (토스 문서가 코드마다 분명하지 않음) → 돌아오면 이 번호로 서버에서 정리
    session.set("order", String(o.body.orderId || ""));
    // 간편결제(이용권만): 토스 '카드사 및 간편결제 자체창 연동하기' 문서대로 method "CARD" + card.flowMode "DIRECT" + card.easyPay → 그 앱 결제창이 바로 열려요.
    //   easyPay 값은 문서 예제처럼 한글 이름("토스페이")으로 보내요 (기관 코드 문서: 간편결제사 코드는 일부 형식만 받는 경우가 있음). 화면 안에서는 영문 코드(TOSSPAY…)로 골라요
    const EASY_NAMES = { TOSSPAY: "토스페이", KAKAOPAY: "카카오페이", NAVERPAY: "네이버페이" };
    const easy = Object.prototype.hasOwnProperty.call(EASY_NAMES, easyPay) ? EASY_NAMES[easyPay] : null;
    hooks.status("2) 토스 결제창을 여는 중… (" + (easy || "카드") + ")");
    await tp(cfg.ck).payment({ customerKey: tp.ANONYMOUS }).requestPayment({
      method: "CARD",                                       // 카드 · 간편결제 통합 (가상계좌 · 무통장 · 계좌이체 · 휴대폰은 보이지 않아요)
      ...(easy ? { card: { flowMode: "DIRECT", easyPay: easy } } : {}),
      amount: { currency: "KRW", value: o.body.amount },    // 서버 요금표 금액 (서버가 승인 전에 다시 대조해요)
      orderId: o.body.orderId, orderName: o.body.orderName,
      successUrl: back, failUrl: back,                      // ?paymentKey=…&orderId=…&amount=… / 실패하면 ?code=…&message=…
    });
    return;
  }
  hooks.status("1) 동의 내용을 서버에 기록하고 customerKey 받는 중…");
  const p = await call(cfg, token, "toss-billing-issue", { action: "prepare", tier, months, consent, mode: cardChange ? "card_change" : undefined, switch_mode: sw });
  if (!p.ok) { hooks.status("카드 등록을 시작하지 못했어요: " + explain(p)); return; }
  session.set("agreed", "1"); session.set("mode", cardChange ? "card_change" : "");   // 동의한 상태로 카드 등록창에 갔다는 표시 (돌아왔을 때 결제 진행 조건)
  hooks.status("2) 토스 카드 등록 창을 여는 중…");
  await tp(cfg.ck).payment({ customerKey: p.body.customer_key }).requestBillingAuth({ method: "CARD", successUrl: back, failUrl: back });   // 돌아오면 ?customerKey=…&authKey=…
}

/** 토스에서 돌아왔을 때 이어서 처리. 돌아온 게 아니면 { type: "none" } */
export async function resume({ cfg, token, search }, hooks) {
  const q = new URLSearchParams(search);
  if (q.get("code")) {
    // 토스 창에서 취소 · 실패하고 돌아옴: 결제는 되지 않았어요. 주소의 코드를 지우고(새로고침해도 같은 안내가 다시 뜨지 않게) 동의 표시도 지워요 (다시 결제하려면 처음부터 동의)
    history.replaceState(null, "", location.pathname);
    session.del("agreed"); session.del("mode");
    const code = q.get("code");
    const orderId = q.get("orderId") || session.get("order") || null;   // 주소에 없으면 결제창을 열 때 기억해 둔 이용권 주문번호
    session.del("order");
    return { type: "cancelled", code, message: q.get("message") || "", orderId, byUser: USER_CANCEL_CODES.includes(code) };
  }

  // 1개월 이용권(단건) 결제창에서 돌아옴 → 서버에 최종 승인 요청 (주문 · 금액은 서버가 다시 대조)
  const paymentKey = q.get("paymentKey"), orderId = q.get("orderId"), amountQ = q.get("amount");
  if (paymentKey && orderId && amountQ) {
    history.replaceState(null, "", location.pathname);
    session.del("order");   // 결제창에서 정상으로 돌아옴 → 기억해 둔 주문번호는 필요 없음
    try {
      if (session.get("agreed") !== "1") return { type: "error", message: "약관 동의 확인이 없어서 결제를 진행하지 않았어요. 처음부터 다시 진행해 주세요." };
      session.del("agreed");
      assertReady(cfg, token);
      hooks.status("3) 서버에서 결제를 최종 승인하는 중… (최대 60초)");
      const c = await call(cfg, token, "toss-payment-confirm", { action: "confirm", paymentKey, orderId, amount: Number(amountQ) });
      if (c.ok && c.body.status === "done") return { type: "once_done", end: c.body.end, orderId, amount: Number(amountQ), nextTier: c.body.next_tier || null, nextFrom: c.body.next_tier_from || null,
        receipt: typeof c.body.receipt_url === "string" ? c.body.receipt_url : null, payLabel: typeof c.body.pay_label === "string" ? c.body.pay_label : null };
      return { type: "error", message: "결제가 완료되지 않았어요: " + explain(c)
        + (c.body.status === "pending" ? "\n승인 결과를 확인하지 못했어요. 중복 결제되지 않게 [결제하기]를 다시 누르지 말고 기다려 주세요 — 서버가 토스에 물어봐서 자동으로 맞춰요(약 10분 안)." : "") };
    } catch (e) { return { type: "error", message: e instanceof NoAnswerError ? NO_ANSWER.once : "오류: " + e.message }; }
  }

  // 정기결제 카드 등록창에서 돌아옴 → 빌링키 발급(서버) → 첫 결제(서버)
  const authKey = q.get("authKey"), customerKey = q.get("customerKey");
  if (!authKey || !customerKey) return { type: "none" };
  history.replaceState(null, "", location.pathname);   // 주소창에서 authKey 지우기
  let step = "issue";   // 답을 못 받았을 때 어디까지 갔는지 (안내가 달라요)
  try {
    if (session.get("agreed") !== "1") return { type: "error", message: "약관 동의 확인이 없어서 결제를 진행하지 않았어요. 처음부터 다시 진행해 주세요." };
    session.del("agreed");
    assertReady(cfg, token);
    if (session.get("mode") === "card_change") step = "card";
    hooks.status("3) 서버에 카드 등록(빌링키 발급) 요청 중… (최대 60초)");
    const r = await call(cfg, token, "toss-billing-issue", { action: "issue", authKey, customerKey });
    if (!r.ok) return { type: "error", message: "카드를 등록하지 못했어요: " + explain(r) };
    const card = ((r.body.card_issuer || "") + " " + (r.body.card_masked || "")).trim();
    if (session.get("mode") === "card_change") {   // 카드 변경: 결제하지 않음
      session.del("mode");
      return { type: "card_changed", card };
    }
    step = "first";
    hooks.status("카드 등록 완료 (" + card + ")\n4) 첫 결제 진행 중… (최대 60초)");
    const c = await call(cfg, token, "toss-billing-charge", { action: "first" });
    // 이미 유료 기간이 남아 있음(409 already_paid): 실패가 아니라 '변경 예약' — 지금 기간 마지막 날 오전 7시에 등록한 카드 · 새 주기로 자동 결제돼요
    if (!c.ok && c.status === 409 && c.body.error === "already_paid") return { type: "scheduled", end: typeof c.body.end === "string" ? c.body.end : null, card };
    // 카드를 등록하는 사이 Office5 팀에 합류함: 서버가 결제하지 않고 자동결제도 껐어요 (아래의 '다시 시도할 수 있어요' 안내는 맞지 않음)
    if (c.body.error === "in_team" || c.body.error === "member_of_other_team" || c.body.error === "pay_closed") return { type: "charge_failed", card, message: "결제하지 않았고 자동결제도 꺼 두었어요: " + explain(c) };
    return c.ok
      ? { type: "billing_done", end: c.body.end, card, receipt: typeof c.body.receipt_url === "string" ? c.body.receipt_url : null }
      : { type: "charge_failed", card, message: "카드는 등록됐지만 첫 결제가 되지 않았어요: " + explain(c)
          // 서버 규칙: 첫 결제가 실패해도 자동결제는 켜진 채 남아서, 이용 기간 마지막 날 오전 7시에 등록한 카드로 다시 결제를 시도할 수 있어요 (결제_승인_설정.sql billing_due)
          + "\n등록한 카드로 자동결제가 켜져 있어서, 이용 기간 마지막 날 오전 7시부터 이 카드로 다시 결제를 시도할 수 있어요. 원하지 않으시면 DayFlow 앱의 구독 창에서 [자동 결제 해지] 또는 [카드 정보 삭제]를 눌러 주세요. 다른 카드로 결제하려면 처음부터 다시 진행해 주세요." };
  } catch (e) {
    if (!(e instanceof NoAnswerError)) return { type: "error", message: "오류: " + e.message };
    if (step === "card") session.del("mode");
    return { type: "error", message: NO_ANSWER[step] };
  }
}

/**
 * 이용권 결제창에서 취소 · 실패하고 돌아왔을 때 그 주문을 서버에서 바로 정리해요 (안 하면 10분 동안 '진행 중인 결제'로 막혀요).
 * 정리됐으면 true. 서버가 아직 이 기능을 모르거나(배포 전) 실패하면 false — 그때는 10분 뒤 서버가 알아서 정리해요
 */
export async function abandonOrder(cfg, token, orderId) {
  if (!orderId || !/^dfw-1m-[0-9a-f]{32}$/.test(orderId)) return false;
  try {
    const r = await call(cfg, token, "toss-payment-confirm", { action: "abandon", orderId });
    return r.ok && r.body.status === "abandoned";
  } catch { return false; }
}

/** 정기구독 이용 중(카드 등록 + 자동 갱신 켜짐)이면 단건 선택이 막혀 있는지 서버에 물어요. 확인 실패 시에는 막지 않고 서버가 결제 때 다시 확인해요 */
export async function onceAllowed(cfg, token) {
  try {
    const r = await call(cfg, token, "toss-payment-confirm", { action: "check" });
    return !(r.ok && r.body.allowed === false);
  } catch { return true; }
}
