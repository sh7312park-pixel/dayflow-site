// DayFlow 홈페이지 공통 설정 — 값은 여기 한 곳에서만 바꿔요 (index.html · account.html · terms.html · privacy.html 이 모두 읽어요)
// ★ server.key 에는 '공개용(sb_publishable_)' 키만 넣어요. 서버 전용 비밀 키(secret · service_role)는 절대 넣지 마세요.
window.DAYFLOW_CONFIG = {
  // 지금은 연습(시험) 서버예요. 상용 서버로 바꾸는 것은 개발자가 "상용 전환"을 정한 뒤에만 해요.
  gate: false,             // 2026-12-16 임시 로그인 화면 걷음 (메인 페이지 · 회원가입 바로 보임). 예전 임시 공개 중: true 면 가입된 회원이 로그인해야 홈페이지를 볼 수 있고 회원가입은 숨겨요. 정식 공개할 때 false (메인 페이지와 회원가입이 바로 보여요)
  siteUrl: 'https://www.dayflow.ai.kr',   // 홈페이지 대표 주소 (Supabase 의 Site URL 도 이 주소로)
  server: { url: 'https://hkzibewlwaeicsekxlnx.supabase.co', key: 'sb_publishable_xlRqwus1QP6XWZH21G-uIw_-jTQjlig' },
  legalVersion: '초안-2026-12.3',   // 가입할 때 동의한 약관 · 방침 버전 (프로그램의 LegalConfig.Version 과 같은 값 — 문서가 바뀌면 같이 바꿔요)
  legalDraft: true,        // 약관 · 방침이 아직 초안이면 true (페이지에 "초안" 띠와 확인 필요 표시가 나와요). 확정되면 false
  supportEmail: 'support@dayflow.ai.kr',   // 고객센터 이메일 (Resend 수신 → 서버 고객 메일함. 2026-12-10 수신 시험 성공)
  downloadUrl: 'https://github.com/sh7312park-pixel/dayflow/releases/download/practice/DayFlow_Setup_v1.1.85_Unified.exe',         // Windows 설치 파일 공개 주소 (아직 정해지지 않음)
  appVersion:'1.1.85',
  // ★ 상용 오픈 스위치 (docs/상용전환_스위치_가이드.md) — 사업자 등록 전(베타)에는 false.
  //   false 면 메뉴 · 바닥글의 [이용약관] 초안 링크가 숨겨져요 (가입 동의 칸의 약관 보기는 그대로).
  //   사업자 등록 당일: 약관 초안 표시를 없애고 사업자 정보를 넣은 뒤 true 로 바꿔요 (PC 앱 BillingConfig.CommercialOpen 과 같이).
  commercialOpen: false,
  // 홈페이지 광고(런칭 이벤트 팝업 · 위 띠 · 오른쪽 아래 단추)를 이 날짜(한국 날짜)부터 보여 줘요. 그 전에는 숨김 (운영자 미리 보기 ?launch=preview 는 그대로). 2026-12-16 결정
  adsFrom: '2027-04-01'
};
// 베타 기간(광고 시작일 adsFrom 전날 = 2027-03-31 까지 · 한국 날짜)인지 — 가입 단추 · 45일 안내 글을 베타 글로 바꿀 때 써요. 4월 1일부터 저절로 false
window.DF_BETA = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) < (window.DAYFLOW_CONFIG.adsFrom || '2027-04-01');
// 상용 오픈 전에는 class="terms-link" 가 붙은 이용약관 링크를 숨겨요
(function () {
  if (window.DAYFLOW_CONFIG.commercialOpen) return;
  document.documentElement.classList.add('beta-closed');
  var st = document.createElement('style');
  st.textContent = 'html.beta-closed .terms-link{display:none!important}';
  (document.head || document.documentElement).appendChild(st);
})();
