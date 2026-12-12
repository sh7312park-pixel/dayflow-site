// DayFlow 홈페이지 익명 방문 통계 — 서버의 record_usage(종류, 이름)를 불러 "개수 +1"만 보내요 (서버 47번 SQL · 운영자 보드 [분석] 탭)
//  · 보내는 것: 페이지 조회(페이지 이름) · 하루 한 번 방문 · 하루 한 번 유입 경로(사이트 이름 또는 utm_source)
//  · 보내지 않는 것: 이름 · 이메일 · 방문자 번호 · IP 를 담은 값. 쿠키는 쓰지 않아요 (브라우저에 "오늘 셌어요" 날짜 한 줄만 저장)
//  · 브라우저의 '추적 안 함(Do Not Track)' 설정이면 보내지 않아요. 로컬 · 파일로 연 화면 · 운영자 미리 보기 · 검색 로봇은 세지 않아요
//  · 실패해도 화면은 그대로예요. 공개용(sb_publishable_) 키만 써요
(function () {
  var cfg = window.DAYFLOW_CONFIG || {}, srv = cfg.server;
  if (!srv || !srv.url || !srv.key) return;
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
  if (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  if (/bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) return;
  var qs = new URLSearchParams(location.search);
  if (qs.get('launch') === 'preview') return;

  function clean(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function send(kind, key) {
    try {
      fetch(srv.url + '/rest/v1/rpc/record_usage', {
        method: 'POST', keepalive: true, cache: 'no-store',
        headers: { 'Content-Type': 'application/json', 'apikey': srv.key },
        body: JSON.stringify({ p_kind: kind, p_key: key })
      }).catch(function () {});
    } catch (e) {}
  }
  function pageName() {
    var f = location.pathname.split('/').pop().replace(/\.html?$/i, '');
    return clean(f) || 'home';
  }
  function source() {
    var u = clean(qs.get('utm_source'));
    if (u) return u;
    try {
      var h = new URL(document.referrer).hostname.replace(/^www\./, '');
      if (h && h !== location.hostname.replace(/^www\./, '')) return clean(h) || 'other';
    } catch (e) {}
    return 'direct';
  }

  send('site_pv', pageName() === 'index' ? 'home' : pageName());
  var d = today();
  if (store('df_seen') !== d) { store('df_seen', d); send('site_visit', ''); send('site_ref', source()); }
})();
