// DayFlow 홈페이지 공통 설정 — 값은 여기 한 곳에서만 바꿔요 (index.html · account.html · terms.html · privacy.html 이 모두 읽어요)
// ★ server.key 에는 '공개용(sb_publishable_)' 키만 넣어요. 서버 전용 비밀 키(secret · service_role)는 절대 넣지 마세요.
window.DAYFLOW_CONFIG = {
  // 지금은 연습(시험) 서버예요. 상용 서버로 바꾸는 것은 개발자가 "상용 전환"을 정한 뒤에만 해요.
  gate: true,              // 임시 공개 중: true 면 가입된 회원이 로그인해야 홈페이지를 볼 수 있고 회원가입은 숨겨요. 정식 공개할 때 false (메인 페이지와 회원가입이 바로 보여요)
  siteUrl: 'https://www.dayflow.ai.kr',   // 홈페이지 대표 주소 (Supabase 의 Site URL 도 이 주소로)
  server: { url: 'https://hkzibewlwaeicsekxlnx.supabase.co', key: 'sb_publishable_xlRqwus1QP6XWZH21G-uIw_-jTQjlig' },
  legalVersion: '초안-2026-11.5',   // 가입할 때 동의한 약관 · 방침 버전 (프로그램의 LegalConfig.Version 과 같은 값 — 문서가 바뀌면 같이 바꿔요)
  legalDraft: true,        // 약관 · 방침이 아직 초안이면 true (페이지에 "초안" 띠와 확인 필요 표시가 나와요). 확정되면 false
  supportEmail: 'support@dayflow.ai.kr',   // 고객센터 이메일 (Resend 수신 → 서버 고객 메일함. 2026-12-10 수신 시험 성공)
  downloadUrl: 'https://github.com/sh7312park-pixel/dayflow/releases/download/practice/DayFlow_Setup_v1.1.62_Unified.exe',         // Windows 설치 파일 공개 주소 (아직 정해지지 않음)
  appVersion:'1.1.62'
};
