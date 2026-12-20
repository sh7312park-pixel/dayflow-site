// 앱이 '결제창만 있는 창'(Edge 앱 창, 주소에 win=app)으로 열었을 때: 회색 바깥 배경 없이 결제창이 창을 꽉 채워요.
// 토스 창에서 돌아오면 주소에 win=app 이 없어서, 이 탭에 남긴 표시로 같은 모양을 이어 가요. (화면이 깜빡이지 않게 <head> 에서 바로 실행)
(function () {
  var KEY = "dayflow_pay_win";
  var on = false;
  try {
    on = new URLSearchParams(location.search).get("win") === "app";
    if (on) sessionStorage.setItem(KEY, "app"); else on = sessionStorage.getItem(KEY) === "app";
  } catch (e) { /* 저장소를 못 쓰면 주소만 봐요 */ }
  if (!on) return;
  document.documentElement.classList.add("app-win");

  // 창 높이를 내용에 맞춤: Edge 는 앱이 준 --window-size 대신 지난번 창 크기를 기억해 열 때가 있어요 → 아래가 비거나 잘리지 않게 페이지가 직접 맞춰요
  var W = 860, last = 0, first = true, timer = 0;   // W = 앱 PayWindow.Width 와 같은 값
  function fit() {
    var m = document.getElementById("modal");
    if (!m || document.hidden) return;
    var s = m.style.cssText;
    m.style.cssText = s + ";align-self:flex-start!important;height:auto!important;max-height:none!important;min-height:0!important";
    var h = Math.ceil(m.getBoundingClientRect().height);
    m.style.cssText = s;
    if (tossOpen()) h = Math.max(h, 680);   // 토스 카드 입력 화면이 떠 있는 동안은 예전 창 높이(720)만큼 확보
    if (!first && h === last) return;   // 내용이 그대로면 사용자가 바꾼 창 크기를 건드리지 않아요
    var w = first ? Math.min(W, screen.availWidth) : window.outerWidth;
    var o = Math.min(h + window.outerHeight - window.innerHeight, screen.availHeight);
    var wide = first && w !== window.outerWidth;
    first = false; last = wide ? 0 : h;   // 너비가 바뀌면 줄바꿈이 달라져서 한 번 더 재요
    window.resizeTo(w, o);
    var l = screen.availLeft || 0, t = screen.availTop || 0;
    if (wide) window.moveTo(l + Math.round((screen.availWidth - w) / 2), t + Math.round((screen.availHeight - o) / 2));
    else if (window.screenY + o > t + screen.availHeight) window.moveTo(window.screenX, t + screen.availHeight - o);
    if (wide) later(250);
  }
  function tossOpen() { return Array.prototype.some.call(document.querySelectorAll("iframe"), function (f) { return f.getBoundingClientRect().height > 200; }); }
  function later(ms) { clearTimeout(timer); timer = setTimeout(fit, ms); }
  window.addEventListener("load", function () {
    new MutationObserver(function () { later(120); }).observe(document.getElementById("modal"), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["hidden", "class", "open"] });
    new MutationObserver(function () { later(120); }).observe(document.body, { childList: true });
    later(60);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { later(60); });
  });
})();
