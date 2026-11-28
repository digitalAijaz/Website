// Apps page: keep every card on the newest installer.
// The page ships with the versions known when it was last edited. On load it reads the
// release list of digitalAijaz/AijazLabs-Installers and, for each app, swaps in the
// highest "<App>-Setup-<version>.exe" found, so a new release replaces the old link.
(function () {
  var API = "https://api.github.com/repos/digitalAijaz/AijazLabs-Installers/releases?per_page=100";
  var MAIL = "visionaijaz@gmail.com";   // feedback goes to the site's contact address
  var SETUP =/^(Aijaz[A-Za-z0-9]+)-Setup-(\d+(?:\.\d+)*)\.exe$/;

  function newer(a, b) {            // true if version a > version b
    var x = a.split("."), y = b.split(".");
    for (var k = 0; k < Math.max(x.length, y.length); k++) {
      var d = (parseInt(x[k], 10) || 0) - (parseInt(y[k], 10) || 0);
      if (d) return d > 0;
    }
    return false;
  }
  function mb(bytes) { return Math.max(1, Math.round(bytes / 1e6)) + " MB"; }
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function day(iso) {               // "2026-11-24T08:24:18Z" -> "24 Nov 2026" (UTC date, same as the page)
    var p = iso.slice(0, 10).split("-");
    return parseInt(p[2], 10) + " " + MONTHS[parseInt(p[1], 10) - 1] + " " + p[0];
  }
  function label(key) { return key.replace(/^Aijaz/, "").replace(/([a-z])([A-Z])/g, "$1 $2"); }

  function newCard(key) {
    var el = document.createElement("article");
    el.className = "card app-card";
    el.setAttribute("data-app", key);
    el.innerHTML =
      '<div class="app-head"><span class="app-tile" aria-hidden="true"></span>' +
      '<div><h3></h3><span class="meta app-ver"></span></div></div>' +
      '<p>New from AijazLabs.</p>' +
      '<a class="btn btn-primary app-dl">Download</a>';
    el.querySelector("h3").textContent = label(key);
    el.querySelector(".app-tile").textContent = label(key).charAt(0);
    return el;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var grid = document.getElementById("app-grid");
    if (!grid || !window.fetch) return;
    fetch(API, { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (releases) {
        var best = {};
        releases.forEach(function (rel) {
          if (rel.draft || rel.prerelease) return;
          (rel.assets || []).forEach(function (a) {
            var m = SETUP.exec(a.name);
            if (!m) return;
            var cur = best[m[1]];
            // Releases come newest first; if the same version appears again in an older release,
            // that older one wins, so an app's date only moves when its version changes.
            if (!cur || !newer(cur.version, m[2])) best[m[1]] = { version: m[2], url: a.browser_download_url, size: a.size, date: rel.published_at };
          });
        });
        var latest = "";
        Object.keys(best).forEach(function (key) {
          var card = grid.querySelector('[data-app="' + key + '"]');
          if (!card) { card = newCard(key); grid.appendChild(card); }
          var b = best[key];
          card.querySelector(".app-ver").textContent = "v" + b.version + " · " + mb(b.size) + "\nUpdated " + day(b.date);
          card.querySelector(".app-dl").href = b.url;
          var fb = card.querySelector(".app-fb");
          if (!fb) { fb = document.createElement("a"); fb.className = "app-fb"; fb.textContent = "Report a bug or suggest an idea"; card.appendChild(fb); }
          var name = card.querySelector("h3").firstChild.textContent.trim();
          fb.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent("AijazLabs " + name + " " + b.version + ": feedback") +
            "&body=" + encodeURIComponent("Bug or idea:\n\nSteps to see it (for a bug):\n\nApp version: " + b.version + "\nWindows version:\n");
          if (b.date > latest) latest = b.date;
        });
        var upd = document.getElementById("app-updated");
        if (upd && latest) { upd.textContent = day(latest); upd.setAttribute("datetime", latest.slice(0, 10)); }
      })
      .catch(function () { /* keep the versions written in the page */ });
  });
})();
