// One reload when a hashed chunk from the page's deploy is gone. The next
// deploy keeps those files; this covers the open tab.
// Served as a same-origin external file (not an inline script): the security
// review of every page refuses `location` writes in inline markup, and an
// external file also keeps the page eligible for a strict script-src CSP.
(function () {
  try {
    var k = "shipsite-chunk-reload:" + location.pathname;
    function once() {
      try {
        if (sessionStorage.getItem(k)) return;
        sessionStorage.setItem(k, "1");
      } catch (e) { return; }
      location.reload();
    }
    addEventListener("error", function (e) {
      var t = e.target;
      if (!t || (t.tagName !== "SCRIPT" && t.tagName !== "LINK")) return;
      if (String(t.src || t.href || "").indexOf("/_next/static/") >= 0) once();
    }, true);
    addEventListener("unhandledrejection", function (e) {
      var r = e.reason;
      if (r && (r.name === "ChunkLoadError" || /ChunkLoadError|Loading chunk .+ failed/.test(String((r && r.message) || r)))) once();
    });
  } catch (e) {}
})();
