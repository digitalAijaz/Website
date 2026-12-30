// Apps page: keep every card on the newest version.
// The page ships with the versions known when it was last edited. On load it reads the release list of
// digitalAijaz/AijazLabs-Installers and, for each app:
//   * "Windows Installer": the highest "<App>-<version>.exe" found;
//   * "Patch Update": "<App>-<version>-patch.exe" of that same version, if there is one;
//     otherwise the button says that this is the latest version;
//   * "What's new in <version>": the line "- <App> <version>: <text>" in that release's notes.
// Older releases are named <App>-Setup-<version>.exe / <App>-Patch-<version>-from-<base>.exe and their
// notes say "- AijazLabs <App> <version>: <text>"; those are read too.
(function () {
  // platform logo inside each download button
  function markOS() {
    document.querySelectorAll(".app-dl, .app-patch, .app-linux, .app-eco .btn-primary").forEach(function (btn) {
      if (btn.querySelector(".os-logo")) return;
      var img = document.createElement("img");
      img.src = "assets/os-" + (btn.classList.contains("app-linux") ? "linux" : "windows") + ".png?v=2";
      img.alt = "";
      img.className = "os-logo";
      btn.insertBefore(img, btn.firstChild);
    });
  }
  markOS();

  // Windows / Linux tabs: the styles show what belongs to the chosen system
  var tabs = document.querySelectorAll(".os-tabs button");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) { t.setAttribute("aria-pressed", String(t === tab)); });
      tab.closest("section").setAttribute("data-os", tab.getAttribute("data-os"));
    });
  });

  var API = "https://api.github.com/repos/digitalAijaz/AijazLabs-Installers/releases?per_page=100";
  var SETUP = /^([A-Za-z0-9]+)-(?:Setup-)?(\d+(?:\.\d+)*)\.exe$/;
  // new: Shot-2.1.1-patch.exe (groups 1, 4); older: Shot-Patch-1.2.3-from-1.2.2.exe (groups 1, 2, 3)
  var PATCH = /^([A-Za-z0-9]+)-(?:Patch-(\d+(?:\.\d+)*)-from-(\d+(?:\.\d+)*)|(\d+(?:\.\d+)*)-patch)\.exe$/;
  // <App> in file names and notes: the app's name (Shot-2.1.1.exe, "- Zip 1.1.2: ...")
  // or, in older releases, its id (AijazShot-Setup-1.2.1.exe) / old name ("- AijazLabs FileWrap 1.1.0: ...").
  // Both lead to the card's data-app id. Same table as FILE_NAMES in Shared/aijaz_build.py (apps repo).
  var IDS = { Rewrite: "AijazDetect", Page: "AijazPDFMaster", Reader: "AijazPDFMaster", VidSaver: "AijazVideoGrab", Convert: "AijazOmniConvert",
              Markdown: "AijazMDForge", Grab: "AijazFileGrab", Booster: "AijazMemManager",
              Tabs: "AijazTabKeeper", Zip: "AijazFileWrap", Passwords: "AijazMasterKey", Pixel: "AijazDrImage" };
  function appId(word) {             // "Zip" / "AijazFileWrap" / "FileWrap" -> "AijazFileWrap"
    if (IDS.hasOwnProperty(word)) return IDS[word];
    return /^Aijaz[A-Z]/.test(word) ? word : "Aijaz" + word;
  }
  var NOTE = /^\s*-\s*(?:AijazLabs\s+)?([A-Za-z0-9]+)\s+(\d+(?:\.\d+)*)\s*:\s*(.+?)\s*$/;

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
      '<p class="app-desc">New from AijazLabs.</p><p class="app-new"></p>' +
      '<div class="app-act"><a class="btn btn-primary app-dl">Windows Installer <span class="app-size"></span></a>' +
      '<small>For new installs and older versions.</small></div>' +
      '<div class="app-act"><a class="btn btn-patch app-patch" href="#" data-latest>Patch Update ' +
      '<span class="app-size"></span></a><small class="app-patch-note"></small>' +
      '<div class="app-msg" role="status"><strong>You’re up to date</strong><span></span></div></div>';
    el.querySelector("h3").textContent = label(key);
    el.querySelector(".app-tile").textContent = label(key).charAt(0);
    return el;
  }

  // "Patch Update" when there is no patch: show the "You're up to date" note instead
  document.addEventListener("click", function (e) {
    var open = document.querySelectorAll(".app-msg.open");
    var b = e.target.closest && e.target.closest(".app-patch[data-latest]");
    for (var i = 0; i < open.length; i++) {
      if (!b || open[i].parentNode !== b.parentNode) open[i].classList.remove("open");
    }
    if (!b) return;
    e.preventDefault();
    b.parentNode.querySelector(".app-msg").classList.toggle("open");
  });

  document.addEventListener("DOMContentLoaded", function () {
    var grid = document.getElementById("app-grid");
    if (!grid || !window.fetch) return;
    fetch(API, { headers: { Accept: "application/vnd.github+json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (releases) {
        var best = {}, patches = {}, notes = {};
        releases.forEach(function (rel) {
          if (rel.draft || rel.prerelease) return;
          (rel.body || "").split(/\r?\n/).forEach(function (line) {
            var n = NOTE.exec(line);
            if (n && !notes[appId(n[1]) + " " + n[2]]) notes[appId(n[1]) + " " + n[2]] = n[3];
          });
          (rel.assets || []).forEach(function (a) {
            var p = PATCH.exec(a.name);
            if (p) {
              var pk = appId(p[1]) + " " + (p[2] || p[4]);
              if (!patches[pk]) patches[pk] = { from: p[3] || "", url: a.browser_download_url, size: a.size };
              return;
            }
            var m = SETUP.exec(a.name);
            if (!m) return;
            var id = appId(m[1]), cur = best[id];
            // Releases come newest first; if the same version appears again in an older release,
            // that older one wins, so an app's date only moves when its version changes.
            if (!cur || !newer(cur.version, m[2])) best[id] = { version: m[2], url: a.browser_download_url, size: a.size, date: rel.published_at };
          });
        });
        var latest = "";
        Object.keys(best).forEach(function (key) {
          var card = document.querySelector('[data-app="' + key + '"]');
          if (!card) { card = newCard(key); grid.appendChild(card); }
          if (!card.querySelector(".app-dl")) {
            // a "Coming soon" card whose first release is out: give it the download buttons, drop the tag
            var fresh = newCard(key), acts = card.querySelectorAll(".app-act"), tag = card.querySelector(".app-tag");
            for (var i = 0; i < acts.length; i++) acts[i].parentNode.removeChild(acts[i]);
            var fbl = card.querySelector(".app-fb"), nacts = fresh.querySelectorAll(".app-act");
            for (var j = 0; j < nacts.length; j++) card.insertBefore(nacts[j], fbl);
            if (tag) tag.parentNode.removeChild(tag);
            if (fbl && /Request a feature/.test(fbl.textContent)) fbl.textContent = "Report a bug or request a feature";
          }
          var b = best[key];
          var shipped = (card.querySelector(".app-ver").textContent.match(/v(\d+(?:\.\d+)*)/) || [])[1];
          var name = card.querySelector("h3").firstChild.textContent.trim();
          card.querySelector(".app-ver").textContent = "v" + b.version + " · " + mb(b.size) + "\nUpdated " + day(b.date);
          var dl = card.querySelector(".app-dl");
          dl.href = b.url;
          dl.querySelector(".app-size").textContent = "(" + mb(b.size) + ")";
          var news = card.querySelector(".app-new"), note = notes[key + " " + b.version];
          news.textContent = "";
          if (note) {
            var lead = document.createElement("b");
            lead.textContent = "What’s new in " + b.version;
            news.appendChild(lead);
            news.appendChild(document.createTextNode(note));
          }
          var pb = card.querySelector(".app-patch"), pn = card.querySelector(".app-patch-note");
          var patch = patches[key + " " + b.version];
          if (patch) {
            pb.href = patch.url;
            pb.removeAttribute("data-latest");
            pb.querySelector(".app-size").textContent = "(" + mb(patch.size) + ")";
            // new patch file names carry no base version: keep the one written in the page for the same version
            var written = shipped === b.version && /For version/.test(pn.textContent);
            if (patch.from) pn.textContent = "For version " + patch.from + " or later. Keeps your settings.";
            else if (!written) pn.textContent = "A small update for the installed app. Keeps your settings.";
          } else {
            pb.href = "#";
            pb.setAttribute("data-latest", "");
            pb.querySelector(".app-size").textContent = "";
            pn.textContent = "No patch available. " + b.version + " is the latest version.";
            if (!card.querySelector(".app-msg")) {     // a card that shipped with a patch has no message yet
              var msg = document.createElement("div");
              msg.className = "app-msg"; msg.setAttribute("role", "status");
              msg.innerHTML = "<strong>You’re up to date</strong><span></span>";
              pb.parentNode.appendChild(msg);
            }
            card.querySelector(".app-msg span").textContent = name + " " + b.version + " is the latest version, " +
              "so there’s nothing to download. Using an older version? Use the Windows Installer instead.";
          }
          var fb = card.querySelector(".app-fb");
          if (!fb) { fb = document.createElement("a"); fb.className = "app-fb"; fb.textContent = "Report a bug or request a feature"; card.appendChild(fb); }
          fb.href = "support.html?app=" + encodeURIComponent(name) + "&v=" + encodeURIComponent(b.version);
          if (b.date > latest) latest = b.date;
        });
        markOS();
        var upd = document.getElementById("app-updated");
        if (upd && latest) { upd.textContent = day(latest); upd.setAttribute("datetime", latest.slice(0, 10)); }
      })
      .catch(function () { /* keep the versions written in the page */ });
  });
})();
