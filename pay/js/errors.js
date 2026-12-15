// 결제 오류를 쉬운 말로 (서버 · 토스가 돌려준 코드 → 사용자에게 보일 글). 오류 코드는 고객센터 문의용으로 끝에 괄호로 남겨요.
// 토스 카드 오류 문구는 앱 BillingInfo.cs 의 BillingText.Reason 과 같은 표현이에요 (한쪽을 고치면 다른 쪽도).

const TOSS = {
  REJECT_CARD_PAYMENT: "카드 한도 초과 또는 잔액 부족으로 결제되지 않았어요",
  INVALID_CARD_EXPIRATION: "카드의 유효기간이 지났어요",
  INVALID_STOPPED_CARD: "사용 정지 상태인 카드예요",
  INVALID_REJECT_CARD: "카드사에서 결제를 거절했어요",
  REJECT_CARD_COMPANY: "카드사에서 결제를 거절했어요",
  INVALID_CARD_LOST_OR_STOLEN: "분실 · 도난 신고된 카드예요",
  NOT_FOUND_BILLING: "등록된 카드 정보를 확인할 수 없어요",
  INVALID_BILL_KEY_REQUEST: "등록된 카드 정보를 확인할 수 없어요",
  NOT_MATCHES_CUSTOMER_KEY: "등록된 카드 정보를 확인할 수 없어요",
  NOT_SUPPORTED_CARD_TYPE: "이 카드로는 자동 결제를 할 수 없어요",
  NOT_REGISTERED_CARD_COMPANY: "이 카드로는 자동 결제를 할 수 없어요",
  EXCEED_MAX_DAILY_PAYMENT_COUNT: "오늘 이 카드로 결제할 수 있는 횟수를 넘었어요",
  EXCEED_MAX_PAYMENT_AMOUNT: "카드 결제 한도를 넘었어요",
  INVALID_CARD_NUMBER: "카드 번호를 다시 확인해 주세요",
  PAY_PROCESS_ABORTED: "결제가 중간에 멈췄어요. 다시 시도해 주세요",
  FAILED_INTERNAL_SYSTEM_PROCESSING: "결제 서비스에 일시적인 문제가 있었어요",
  FAILED_DB_PROCESSING: "결제 서비스에 일시적인 문제가 있었어요",
  FAILED_CARD_COMPANY_RESPONSE: "결제 서비스에 일시적인 문제가 있었어요",
};

const SERVER = {
  unauthorized: "로그인이 만료됐어요. 다시 로그인해 주세요",
  account_suspended: "이용이 중지된 계정이에요. 고객센터로 문의해 주세요",
  already_paid: "이미 결제가 끝났어요. 앱에서 [새로고침]을 눌러 확인해 주세요",
  payment_in_progress: "진행 중인 결제가 있어요. 잠시 뒤 다시 해 주세요",
  in_progress: "진행 중인 결제가 있어요. 잠시 뒤 다시 해 주세요",
  too_many: "오늘은 더 시도할 수 없어요. 내일 다시 해 주세요",
  consent_required: "필수 약관에 모두 동의해 주세요",
  bad_consent_version: "약관 안내가 바뀌었어요. 페이지를 새로고침한 뒤 다시 동의해 주세요",
  bad_consent_text: "약관 안내가 바뀌었어요. 페이지를 새로고침한 뒤 다시 동의해 주세요",
  no_price: "이 요금제는 지금 결제할 수 없어요",
  no_card: "등록된 카드가 없어요. 요금제를 골라 구독해 주세요",
  card_only: "카드 · 간편결제(토스페이 · 카카오페이 · 네이버페이)만 가능해요. 결제는 취소됐어요",
  amount_mismatch: "결제 금액이 주문과 달라 승인하지 않았어요 (결제되지 않았어요)",
  order_closed: "이미 끝났거나 확인이 필요한 주문이에요",
  no_order: "주문을 찾을 수 없어요. 처음부터 다시 진행해 주세요",
  recurring_active: "현재 정기구독 이용 중입니다. 단건 결제는 정기구독 해지 및 만료 후에 이용할 수 있습니다",
  toss_unreachable: "결제 서비스와 연결이 원활하지 않아요. 잠시 뒤 다시 해 주세요",
  toss_bad_response: "결제 서비스와 연결이 원활하지 않아요. 잠시 뒤 다시 해 주세요",
  toss_error: "결제 서비스에서 처리하지 못했어요. 잠시 뒤 다시 해 주세요",
  db_error: "서버에서 처리하지 못했어요. 잠시 뒤 다시 해 주세요 (계속되면 고객센터로 문의해 주세요)",
  decrypt_failed: "서버에서 처리하지 못했어요. 고객센터로 문의해 주세요",
  customer_key_mismatch: "카드 등록 정보가 맞지 않아요. 처음부터 다시 진행해 주세요",
  not_configured: "결제 설정을 점검하고 있어요. 잠시 뒤 다시 해 주세요",
  not_test_key: "결제 설정을 점검하고 있어요. 잠시 뒤 다시 해 주세요",
  bad_request: "요청이 올바르지 않아요. 페이지를 새로고침한 뒤 다시 해 주세요",
  forbidden: "이 작업은 할 수 없어요",
};

/** 토스 카드 오류 코드 → 쉬운 말 (모르면 null) */
export const tossReason = (code) => (code && Object.prototype.hasOwnProperty.call(TOSS, code) ? TOSS[code] : null);

/**
 * 서버 함수 응답({ status, body }) → 사용자에게 보일 한 줄.
 * 순서: 토스 카드 오류 코드 → 서버가 보낸 한국어 안내 → 서버 오류 코드 표 → 로그인 만료(401) → 일반 문구. 끝에 (오류 코드: …)
 */
export function explain(res) {
  const b = (res && res.body) || {};
  const status = res ? res.status : 0;
  const err = typeof b.error === "string" ? b.error : "";
  const code = typeof b.code === "string" ? b.code : "";
  const korean = typeof b.message === "string" && /[가-힣]/.test(b.message) ? b.message : null;
  const text = tossReason(code)
    || korean
    || (err && Object.prototype.hasOwnProperty.call(SERVER, err) ? SERVER[err] : null)
    || (status === 401 ? SERVER.unauthorized : null)
    || "처리하지 못했어요. 잠시 뒤 다시 해 주세요";
  const tag = err || code || (status ? "HTTP " + status : "");
  return text + (tag ? " (오류 코드: " + tag + ")" : "");
}
