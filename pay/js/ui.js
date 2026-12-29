// 화면 그리기 (결제 로직은 없어요). 값은 모두 textContent 로만 넣고, HTML 로 해석하는 곳은 우리가 만든 고정 글(요금제 데이터)뿐이에요.
import { PLANS, PLAN_ORDER, plansShown, isTaxPlan, won, dotted, PLAN_TAGS } from "./plans.js";

export const $ = (id) => document.getElementById(id);

const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>';

/** 안내 줄 (아래쪽). kind: info · ok · err · warn. 빈 글이면 숨김 */
export function setStatus(text, kind = "info") {
  const el = $("out");
  el.textContent = text || "";
  el.className = "alert status " + kind;
  el.hidden = !text;
}

/** ① 요금제 카드 (판매 중 3장 · 숨긴 요금제를 쓰는 계정은 그 카드도 · 2열). current = 지금 쓰는 요금제 { code, cycle } (없으면 null) */
export function renderPlans(selected, months, current = null) {
  const shown = plansShown(current);
  const group = (tax) => `<div class="plan-group ${tax ? "tax" : "gen"}"><b>${tax ? "세무" : "일반"}</b>${tax ? "일반 기능 + 세무 일정 · 세무 · 급여 계산기" : "일정 · 메모 · D-Day"}</div>`;   // 앱 구독 창 GeneralGroupDesc · TaxGroupDesc 와 같은 글
  const cards = (list) => list.map((code) => {
    const p = PLANS[code], on = code === selected;
    const price = months === 12 ? p.yearly : p.monthly;
    return `<button type="button" role="radio" aria-checked="${on}" data-plan="${code}" class="plan acc-${p.accent}">`
      + (p.recommended ? '<span class="rec">★ 추천</span>' : "")
      + `<span class="plan-top"><span><span class="plan-tag">${PLAN_TAGS[code]}</span><span class="plan-name">${p.name}</span><span class="plan-sub">${p.subtitle}</span></span><span class="radio"></span></span>`
      + (current && current.code === code ? '<span class="cur">지금 쓰는 요금제' + (current.cycle === 12 ? " · 연간" : current.cycle === 1 ? " · 월간" : "") + "</span>" : "")
      + `<span class="plan-bot">${on ? '<span class="sel-pill">✓ 선택됨</span>' : "<span></span>"}<span class="plan-price num"><small>${months === 12 ? "연" : "월"}</small>${won(price)}</span></span>`
      + "</button>";
  }).join("");
  const gen = shown.filter((c) => !isTaxPlan(c)), tax = shown.filter(isTaxPlan);
  $("planGrid").innerHTML = (gen.length ? group(false) + cards(gen) : "") + (tax.length ? group(true) + cards(tax) : "");
}

/** ② 결제 주기 (월간 · 연간) 와 자동 결제 체크 (끄면 월간 1개월 이용권). askAmount = 연간에서 끄려고 해서 월간으로 바꿀지 묻는 중이면 그 이용권 금액, 아니면 null */
export function renderCycle(months, kind, askAmount = null, benefit = null, plan = null) {
  if (plan) { $("c-m-price").textContent = "월 " + won(plan.monthly); $("c-y-price").textContent = "연 " + won(plan.yearly); }
  if (benefit) { $("y-pill").textContent = "연간 " + benefit.text; $("y-badge").textContent = benefit.text; $("s-yearly").textContent = "연간 자동 결제"; $("s-yearly").title = benefit.sub; }
  const once = months === 1 && kind === "once";
  for (const b of document.querySelectorAll("#cycleSeg [data-months]")) b.setAttribute("aria-checked", String(Number(b.dataset.months) === months));
  $("c-auto").checked = !once;
  $("auto-sub").textContent = once ? "꺼짐 · 한 번만 결제" : "이용 기간 마지막 날 오전 7시마다 등록한 카드로 자동 결제돼요";
  $("s-monthly").textContent = once ? "1개월 이용권" : "매월 자동 결제";
  $("auto-off-note").hidden = !once;
  $("ask-monthly").hidden = months !== 12 || askAmount === null;
  if (askAmount !== null) $("ask-amount").textContent = won(askAmount);
}

export function showOnceBlock(text) { const el = $("onceBlock"); el.textContent = text || ""; el.hidden = !text; }

/** 간편결제 3곳 (토스 간편결제사 코드 · 화면 이름) — 1개월 이용권(한 번 결제)에서만 쓸 수 있어요 */
export const EASY_PAYS = [["TOSSPAY", "m-toss", "T", "토스페이"], ["KAKAOPAY", "m-kakao", "pay", "카카오페이"], ["NAVERPAY", "m-naver", "N", "네이버페이"]];

/**
 * ③ 결제 수단. selected = "CARD" | "TOSSPAY" | "KAKAOPAY" | "NAVERPAY" · easyOk = 간편결제를 고를 수 있는지(1개월 이용권일 때만).
 * 정기구독(자동 결제)은 토스 자동결제가 카드만 지원해서 간편결제가 눌리지 않아요 (토스 문서: 자동결제 결제수단은 국내 카드)
 */
export function renderMethods(selected = "CARD", easyOk = false) {
  const sel = easyOk ? selected : "CARD";
  $("methods").innerHTML =
    `<button type="button" role="radio" aria-checked="${sel === "CARD"}" class="method" id="m-card" data-method="CARD"><span class="m-ic m-card">${CHECK.replace('width="14" height="14"', 'width="15" height="15"')}</span><span><span class="m-t">신용 · 체크카드</span><span class="m-s">국내 카드</span></span></button>`
    + EASY_PAYS.map(([code, c, g, n]) =>
      `<button type="button" role="radio" aria-checked="${sel === code}" class="method" data-method="${code}"${easyOk ? "" : ' disabled title="정기구독(자동 결제)은 카드만 쓸 수 있어요"'}><span class="m-ic ${c}">${g}</span><span><span class="m-t">${n}</span><span class="m-s">${easyOk ? "앱으로 결제" : "이용권만 가능"}</span></span></button>`).join("");
}

/**
 * 고른 내용 (quote = plans.js 의 quote 결과): 1단계 선택 요약 + 2단계의 이용 기간 · 요금제 금액.
 * end = 서버가 계산한 새 마지막 날 (이용 중에 요금제를 바꿀 때만 · 없으면 오늘 결제한다고 가정한 날짜) · gift = 연간 혜택 글("2달 무료")
 */
export function renderSummary(q, end = null, gift = "") {
  if (!q) return;
  const { plan, period } = q;
  $("s-plan").textContent = plan.name + " [" + PLAN_TAGS[q.code] + "]";
  $("s-cycle").textContent = q.once ? q.cycleLabel + " · " + won(q.amount) : q.cycleLabel + " (" + (q.yearly ? "연 " : "월 ") + won(q.amount) + ")";
  const showDisc = q.yearly && !q.once && q.discount > 0;
  $("s-gift").hidden = !showDisc; $("s-gift").textContent = gift;
  $("s-period").textContent = dotted(period.start) + " ~ " + (end || dotted(period.end) + (q.yearly ? " (12개월)" : " (1개월)"));
  $("row-discount").hidden = !showDisc;
  if (showDisc) { $("s-list").textContent = won(q.list); $("s-off").textContent = gift; }
  $("s-amount").textContent = won(q.amount);
  $("s-unit").textContent = q.unit;
}

/** 결제 내용 확인 칸 (info = plans.js 의 confirmInfo 결과) */
/** q = 고른 내용(quote) · now = 오늘부터 바로 바뀌는 결제인지 (표시에만 씀) */
export function renderConfirm(info, q, now = false) {
  if (!info) return;
  $("cf-plan").textContent = q.plan.name + " (" + PLAN_TAGS[q.code] + ")";
  $("cf-desc").textContent = q.plan.subtitle;
  const badge = info.scheduled ? "오늘 0원" : q.once ? "한 번만 결제" : "";   // 바로 바뀌는 결제는 위 변경 안내 칸에 '오늘부터 적용' 배지가 있음
  $("cf-badge").textContent = badge; $("cf-badge").hidden = !badge;
  $("row-period").hidden = info.scheduled || now;   // 예약이면 새 기간은 지금 기간이 끝난 뒤에 시작 · 바로 바뀌면 새 마지막 날은 변경 안내 칸에
  $("cf-cycle").textContent = info.cycle;
  $("cf-amount").textContent = info.amount;
  $("cf-amount-sub").textContent = info.amountSub;
  $("cf-next").textContent = info.next;
  $("cf-note").textContent = info.note || "";
  $("cf-note").hidden = !info.note;
}

/** 요금제 변경 안내 칸. head = { title, pill, from, to } (현재 → 변경 요금제 줄 · 없으면 숨김) · note = 안내 글 · warn = 확인 실패 */
export function renderChange(head, note, warn = false) {
  $("change-box").hidden = !head && !note;
  $("change-box").className = "chg" + (warn ? " chg-warn" : "");
  $("change-head").hidden = !head;
  if (head) { $("change-title").textContent = head.title; $("change-pill").textContent = head.pill; $("change-from").textContent = head.from; $("change-to").textContent = head.to; }
  $("change-note").hidden = !note;
  if (note) $("change-note").textContent = note;
}

/** 110번: 전환 시점 라디오. show = 보일지 · mode = "later" | "now" · subs = { later, now } 작은 글 · nowWarn = 즉시 전환 글을 주의 색으로 */
export function renderSwitch(show, mode, subs = {}, nowWarn = false) {
  $("switch-box").hidden = !show;
  if (!show) return;
  $("sw-later").checked = mode !== "now";
  $("sw-now").checked = mode === "now";
  $("sw-later-sub").textContent = subs.later || "";
  $("sw-now-sub").textContent = subs.now || "";
  $("sw-now-sub").className = nowWarn ? "warn" : "";
}

/** 110번: 결제 단추 위 '바로 전환할까요?' 확인 칸 (글이 없으면 숨김) */
export function showNowAsk(text) {
  $("now-ask").hidden = !text;
  $("now-ask-t").textContent = text || "";
  if (text) $("now-yes").focus({ preventScroll: true });
}

/** 단계 표시줄 (1 · 2 · 3) 과 1 · 2단계 화면. canGo = 단계 글자를 눌러 옮겨 갈 수 있는지 */
export function renderStep(step, canGo = true) {
  for (const n of [1, 2, 3]) {
    const el = $("st-" + n), done = n < step;
    el.className = "st" + (n === step ? " on" : done ? " ok" : "");
    el.querySelector(".st-n").textContent = done ? "✓" : String(n);
    if (n === step) el.setAttribute("aria-current", "step"); else el.removeAttribute("aria-current");
    if (n < 3) el.disabled = step === 3 || !canGo;
  }
  $("step1").hidden = step !== 1;
  $("step2").hidden = step !== 2;
}

/** 약관 상세 글 펼치기 · 접기 */
export function showTerms(open) {
  $("terms-body").hidden = !open;
  $("modal").classList.toggle("terms-open", open);   // 펼치면 환불 요약은 접음 (전체 글이 약관 안에 있음)
  $("terms-more").setAttribute("aria-expanded", String(open));
}
/** 약관에 동의하지 않고 결제 단추를 눌렀을 때: 붉은 테두리 + 흔들림 + 말풍선 (on = false 면 지움) */
export function warnTerms(on) {
  const box = $("termsBox");
  $("terms-tip").hidden = !on;
  box.classList.remove("bad", "shake");
  if (on) { void box.offsetWidth; box.classList.add("bad", "shake"); }   // 다시 눌러도 또 흔들리게
}

/** 계정(로그인) 영역 */
export function renderAuth(loggedIn, who) {
  $("auth-out").hidden = loggedIn; $("auth-in").hidden = !loggedIn;
  $("who").textContent = who || "";
}

/** 결제 단추 글 · 켜짐/꺼짐. busy 면 "처리 중…" */
export function renderButton({ label, enabled, busy }) {
  const b = $("go");
  b.disabled = !enabled || !!busy;
  b.textContent = "";
  if (busy) { const s = document.createElement("span"); s.className = "spin"; b.append(s, "처리 중…"); } else b.textContent = label;
}

/** 화면 전환: form(결제 입력) · done(완료) · closed(닫힘) */
export function showView(name) {
  $("modal").hidden = name === "closed";
  $("closed").hidden = name !== "closed";
  $("formView").hidden = name !== "form";
  $("doneView").hidden = name !== "done";
}

/** 완료 화면: info = { title, lead, pill, rows: [[이름, 값], …], total: [이름, 값] | null }. 서버가 돌려준 값만 넣어요 (지어낸 주문번호 같은 건 없어요) */
export function renderDone(info) {
  $("d-pill").textContent = info.pill;
  $("d-title").textContent = info.title;
  $("d-lead").textContent = info.lead;
  const box = $("d-rows"); box.textContent = "";
  for (const [k, v, mono] of info.rows) {
    const row = document.createElement("div"); row.className = "row";
    const a = document.createElement("span"); a.textContent = k;
    const b = document.createElement("b"); b.textContent = v; if (mono) b.className = "mono";
    row.append(a, b); box.append(row);
  }
  if (info.receiptUrl && /^https:\/\/[^\s"'<>]+$/.test(info.receiptUrl)) {   // 영수증 보기 (서버가 준 https 주소만 · 새 탭)
    const row = document.createElement("div"); row.className = "row";
    const a = document.createElement("span"); a.textContent = "영수증";
    const link = document.createElement("a"); link.href = info.receiptUrl; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = "영수증 보기"; link.id = "d-receipt";
    row.append(a, link); box.append(row);
  }
  if (info.total) {
    const row = document.createElement("div"); row.className = "row big";
    const a = document.createElement("span"); a.textContent = info.total[0];
    const b = document.createElement("b"); b.className = "num"; b.textContent = info.total[1];
    row.append(a, b); box.append(row);
  }
  $("d-rows").hidden = !info.rows.length && !info.total;
}
