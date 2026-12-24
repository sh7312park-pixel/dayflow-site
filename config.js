// DayFlow 홈페이지 공통 설정 — 값은 여기 한 곳에서만 바꿔요 (index.html · account.html · terms.html · privacy.html 이 모두 읽어요)
// ★ server.key 에는 '공개용(sb_publishable_)' 키만 넣어요. 서버 전용 비밀 키(secret · service_role)는 절대 넣지 마세요.
window.DAYFLOW_CONFIG = {
  // 지금은 연습(시험) 서버예요. 상용 서버로 바꾸는 것은 개발자가 "상용 전환"을 정한 뒤에만 해요.
  gate: 'auto',           // 임시 로그인 화면: true = 켬(회원만 로그인해서 봄 · 새 가입 막힘) · false = 엶 · 'auto' = 2027-04-01 0시(한국)부터 저절로 열되, 서버가 아직 연습 서버면 열지 않아요(연습 서버에 고객이 가입하지 않게 · 2026-12-17). 예전 설명: 2026-12-16 오후 상용 준비 때문에 다시 true
  signupPage: true,       // 회원가입: true = 4단계 가입 페이지(signup.html · 2026-12-23) · false = 예전 가입 창(index.html 안 #auth-modal · 코드는 그대로 남겨 둠)
  siteUrl: 'https://www.dayflow.ai.kr',   // 홈페이지 대표 주소 (Supabase 의 Site URL 도 이 주소로)
  server: { url: 'https://hkzibewlwaeicsekxlnx.supabase.co', key: 'sb_publishable_xlRqwus1QP6XWZH21G-uIw_-jTQjlig' },
  legalVersion: '초안-2026-12.17',   // 가입할 때 동의한 약관 · 방침 버전 (프로그램의 LegalConfig.BetaVersion 과 같은 값 — 문서가 바뀌면 같이 바꿔요)
  legalVersionOpen: '초안-2027-04.13',   // 2027-04-01 부터의 버전 (베타 조항 뺀 문서 · LegalConfig.OpenVersion) — 아래에서 날짜로 골라요
  legalDraft: true,        // 약관 · 방침이 아직 초안이면 true (페이지에 "초안" 띠와 확인 필요 표시가 나와요). 확정되면 false
  supportEmail: 'support@dayflow.ai.kr',   // 고객센터 이메일 (Resend 수신 → 서버 고객 메일함. 2026-12-10 수신 시험 성공)
  downloadUrl: 'https://github.com/sh7312park-pixel/dayflow/releases/download/practice/DayFlow_Setup_v1.1.115_Unified.exe',         // Windows 설치 파일 공개 주소 (아직 정해지지 않음)
  appVersion:'1.1.115',
  // ★ 상용 오픈 스위치 (docs/상용전환_스위치_가이드.md) — 사업자 등록 전(베타)에는 false.
  //   false 면 메뉴 · 바닥글의 [이용약관] 초안 링크가 숨겨져요 (가입 동의 칸의 약관 보기는 그대로).
  //   사업자 등록 당일: 약관 초안 표시를 없애고 사업자 정보를 넣은 뒤 true 로 바꿔요 (PC 앱 BillingConfig.CommercialOpen 과 같이).
  // 'auto' (2026-12-17): 2027-04-01 0시(한국)부터 저절로 true — 단, 서버가 아직 연습 서버면 false 그대로 (gate 와 같은 규칙). 더 일찍 열려면 true 로 바꿔 올려요
  commercialOpen: 'auto',
  // 홈페이지 광고(런칭 이벤트 팝업 · 위 띠 · 오른쪽 아래 단추)를 이 날짜(한국 날짜)부터 보여 줘요. 그 전에는 숨김 (운영자 미리 보기 ?launch=preview 는 그대로). 2026-12-16 결정
  adsFrom: '2027-04-01',
  // 베타 막바지 안내: 이 날짜(한국 날짜)부터 3월 31일까지 위 띠 · 가입 창에 "지금 가입하면 3월 31일까지만 무료예요"를 보여 줘요 (미리 보기 ?beta=late). 2026-12-16 결정 (PC 앱 BetaConfig.LateFrom 과 같은 날)
  lateFrom: '2027-03-15',
  // 약관 변경 사전 안내: 이 날짜(한국)부터 3월 31일까지 위 띠 · 약관 페이지에 "4월 1일부터 이용약관이 바뀌어요" (약관 제3조 ②: 시행일 7일 전부터 알림 · 미리 보기 ?terms=notice) — PC 앱 BetaConfig.TermsNoticeFrom 과 같은 날 (2026-12-17)
  termsNoticeFrom: '2027-03-25'
};
// 베타 기간(광고 시작일 adsFrom 전날 = 2027-03-31 까지 · 한국 날짜)인지 — 가입 단추 · 45일 안내 글을 베타 글로 바꿀 때 써요. 4월 1일부터 저절로 false
window.DF_BETA = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) < (window.DAYFLOW_CONFIG.adsFrom || '2027-04-01');
// 베타 막바지(3월 15일 ~ 31일)인지 — 지금 가입해도 3월 31일까지만 무료라는 것을 알려요. ?beta=late 로 미리 볼 수 있어요 (베타 기간 안에서만)
// 임시 로그인 화면 'auto': 4월 1일부터 열되 연습 서버(hkzibewlwaeicsekxlnx)에 연결돼 있으면 계속 닫아 둬요 — 상용 서버로 바꿔 올리면 그때 열려요
if (window.DAYFLOW_CONFIG.commercialOpen === 'auto') window.DAYFLOW_CONFIG.commercialOpen = !window.DF_BETA && !/hkzibewlwaeicsekxlnx/.test(window.DAYFLOW_CONFIG.server.url);
if (window.DAYFLOW_CONFIG.gate === 'auto') window.DAYFLOW_CONFIG.gate = !(!window.DF_BETA && !/hkzibewlwaeicsekxlnx/.test(window.DAYFLOW_CONFIG.server.url));
// 2027-04-01 0시(한국)부터: 약관 버전을 베타 조항 뺀 문서로 · class="beta-only" 는 숨기고 class="open-only" 를 보여요 (약관 제5조의2 등)
if (!window.DF_BETA) {
  window.DAYFLOW_CONFIG.legalVersion = window.DAYFLOW_CONFIG.legalVersionOpen;
  document.documentElement.classList.add('beta-over');
}
(function () { var st = document.createElement('style'); st.textContent = 'html.beta-over .beta-only{display:none !important} .open-only{display:none} html.beta-over .open-only{display:inline}'; document.head.appendChild(st); })();
window.DF_LATE = window.DF_BETA && (new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) >= (window.DAYFLOW_CONFIG.lateFrom || '2027-03-15') || /[?&]beta=late(&|$)/.test(location.search));
// 약관 변경 사전 안내 기간(termsNoticeFrom ~ 3월 31일)인지
window.DF_TERMS_NOTICE = window.DF_BETA && (new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) >= (window.DAYFLOW_CONFIG.termsNoticeFrom || '2027-03-25') || /[?&]terms=notice(&|$)/.test(location.search));
// 상용 오픈 전에는 class="terms-link" 가 붙은 이용약관 링크를 숨겨요
(function () {
  if (window.DAYFLOW_CONFIG.commercialOpen) return;
  document.documentElement.classList.add('beta-closed');
  var st = document.createElement('style');
  st.textContent = 'html.beta-closed .terms-link{display:none!important}';
  (document.head || document.documentElement).appendChild(st);
})();
