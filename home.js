// Home page: path tabs.
(function () {
  var $ = function (id) { return document.getElementById(id); };

  // ---- path tabs ----
  var tabs = document.querySelectorAll(".ptabs [role=tab]");
  function pick(k, focus) {
    tabs.forEach(function (t) {
      var on = t.id === "pt-" + k;
      t.classList.toggle("on", on); t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
      $(t.getAttribute("aria-controls")).hidden = !on;
    });
  }
  tabs.forEach(function (t, i) {
    t.onclick = function () { pick(t.id.slice(3)); };
    t.onkeydown = function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
      pick(tabs[(i + d + tabs.length) % tabs.length].id.slice(3), true);
    };
  });
  // Someone who already picked an investing or home path lands on that tab
  if (window.MB && MB.get("journey")) pick("grow");
  // The "Find your path" links with a #grow / #earn hash open that tab
  var h = location.hash.replace("#", ""); if (["solid", "earn", "grow"].indexOf(h) > -1) pick(h);
})();
