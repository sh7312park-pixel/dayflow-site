// 앱이 '결제창만 있는 창'(Edge 앱 창, 주소에 win=app)으로 열었을 때: 회색 바깥 배경 없이 결제창이 창을 꽉 채워요.
// 토스 창에서 돌아오면 주소에 win=app 이 없어서, 이 탭에 남긴 표시로 같은 모양을 이어 가요. (화면이 깜빡이지 않게 <head> 에서 바로 실행)
(function () {
  var KEY = "dayflow_pay_win";
  var on = false;
  try {
    on = new URLSearchParams(location.search).get("win") === "app";
    if (on) sessionStorage.setItem(KEY, "app"); else on = sessionStorage.getItem(KEY) === "app";
  } catch (e) { /* 저장소를 못 쓰면 주소만 봐요 */ }
  if (on) document.documentElement.classList.add("app-win");
})();
