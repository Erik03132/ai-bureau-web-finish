(function () {
  var id = 113314969;
  (function (m, e, t, r, i, k, a) {
    m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
    m[i].l = 1 * new Date();
    for (var j = 0; j < e.scripts.length; j++) {
      if (e.scripts[j].src === r) { return; }
    }
    k = e.createElement(t); a = e.getElementsByTagName(t)[0];
    k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
  })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");
  ym(id, "init", {
    clickmap: true,
    trackLinks: true,
    accurateTrackBounce: true,
    webvisor: false,
    trackHash: true
  });

  var fired = {};
  function once(name, fn) {
    return function () {
      if (fired[name]) { return; }
      fired[name] = true;
      fn();
    };
  }
  function goal(name) { ym(id, "reachGoal", name); }

  var chatOpen = once("chat_open", function () { goal("chat_open"); });
  document.addEventListener("click", function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest("a") : null;
    if (!el) { return; }
    var href = el.getAttribute("href") || "";
    if (href.indexOf("tel:") === 0) { goal("phone_click"); }
    if (href.indexOf("t.me/") !== -1) { chatOpen(); }
  });

  var scroll75 = once("scroll_75", function () { goal("scroll_75"); });
  window.addEventListener("scroll", function () {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (max >= 200 && window.scrollY >= max * 0.75) { scroll75(); }
  }, { passive: true });
})();
