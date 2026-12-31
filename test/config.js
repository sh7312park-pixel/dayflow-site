// DayFlow 홈페이지 공통 설정 — 값은 여기 한 곳에서만 바꿔요 (index.html · account.html · terms.html · privacy.html 이 모두 읽어요)
// ★ server.key 에는 '공개용(sb_publishable_)' 키만 넣어요. 서버 전용 비밀 키(secret · service_role)는 절대 넣지 마세요.
window.DAYFLOW_CONFIG = {
  // 지금은 연습(시험) 서버예요. 상용 서버로 바꾸는 것은 개발자가 "상용 전환"을 정한 뒤에만 해요.
  gate: true,             // 임시 로그인 화면: true = 켬(회원만 로그인해서 봄 · 예전 가입 창 막힘) · false = 엶. ★ 날짜로 저절로 열리지 않아요 — 오픈 날 직접 false 로 바꿔 올려요 (2026-12-29 개발자 결정 · 예전 'auto' 는 정해 둔 날에 저절로 열려서 없앴어요)
  signupPage: true,       // 회원가입: true = 4단계 가입 페이지(signup.html · 2026-12-23) · false = 예전 가입 창(index.html 안 #auth-modal · 코드는 그대로 남겨 둠)
  siteUrl: 'https://www.dayflow.ai.kr',   // 홈페이지 대표 주소 (Supabase 의 Site URL 도 이 주소로)
  server: { url: 'https://hkzibewlwaeicsekxlnx.supabase.co', key: 'sb_publishable_xlRqwus1QP6XWZH21G-uIw_-jTQjlig' },
  legalVersion: '초안-2026-12.22',   // 가입할 때 동의한 약관 · 방침 버전 (프로그램의 LegalConfig.Version 과 같은 값 — 문서가 바뀌면 같이 바꿔요)
  legalDraft: true,        // 약관 · 방침이 아직 초안이면 true (페이지에 "초안" 띠와 확인 필요 표시가 나와요). 확정되면 false
  supportEmail: 'support@dayflow.ai.kr',   // 고객센터 이메일 (Resend 수신 → 서버 고객 메일함. 2026-12-10 수신 시험 성공)
  downloadUrl: 'https://github.com/sh7312park-pixel/dayflow/releases/download/practice/DayFlow_Setup_v1.1.157_Unified.exe',         // Windows 설치 파일 공개 주소 (아직 정해지지 않음)
  appVersion:'1.1.157',
  // ★ 상용 오픈 스위치 (docs/상용전환_스위치_가이드.md) — 사업자 등록 전에는 false.
  //   false 면 메뉴 · 바닥글의 [이용약관] 초안 링크가 숨겨져요 (가입 동의 칸의 약관 보기는 그대로).
  //   사업자 등록 당일: 약관 초안 표시를 없애고 사업자 정보를 넣은 뒤 true 로 바꿔요 (PC 앱 BillingConfig.CommercialOpen 과 같이).
  // ★ 날짜로 저절로 열리지 않아요 (2026-12-29) — 오픈 날 gate 와 함께 직접 바꿔요
  commercialOpen: false,
  // 홈페이지 광고(런칭 이벤트 팝업 · 위 띠 · 오른쪽 아래 단추)는 날짜가 아니라, 운영자 대시보드 [결제 열기]를 켠 뒤부터 나와요 (서버 app_status 의 commercial_open · 운영자 미리 보기 ?launch=preview 는 그대로). 2026-12-29 결정
};
// 상용 오픈 전에는 class="terms-link" 가 붙은 이용약관 링크를 숨겨요
(function () {
  if (window.DAYFLOW_CONFIG.commercialOpen) return;
  document.documentElement.classList.add('pre-open');
  var st = document.createElement('style');
  st.textContent = 'html.pre-open .terms-link{display:none!important}';
  (document.head || document.documentElement).appendChild(st);
})();

// 연습용 사본(/test/) 표시 — _build/test_site.py 가 붙였어요
document.addEventListener('DOMContentLoaded', function () { document.title = '[연습] ' + document.title; });
