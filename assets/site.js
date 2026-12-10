// Theme toggle, mobile menu, copy-email button, email-link choices.
(function () {
  var root = document.documentElement;
  try {
    var saved = localStorage.getItem("theme");
    if (saved === "dark" || saved === "light") root.setAttribute("data-theme", saved);
  } catch (e) {}

  function isDark() {
    var t = root.getAttribute("data-theme");
    if (t) return t === "dark";
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var themeBtn = document.getElementById("theme-toggle");
    function paint() {
      if (!themeBtn) return;
      themeBtn.setAttribute("aria-label", isDark() ? "Switch to light theme" : "Switch to dark theme");
    }
    paint();
    if (themeBtn) themeBtn.addEventListener("click", function () {
      var next = isDark() ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      paint();
    });

    var menuBtn = document.getElementById("menu-toggle");
    var links = document.getElementById("nav-links");
    function setMenu(open) {
      links.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    if (menuBtn && links) {
      menuBtn.addEventListener("click", function () { setMenu(!links.classList.contains("open")); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && links.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
      });
      document.addEventListener("click", function (e) {           // the menu lies over the page: a click beside it closes it
        if (links.classList.contains("open") && !e.target.closest(".site-header")) setMenu(false);
      });
    }

    document.querySelectorAll("[data-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy");
        var label = btn.textContent;
        function done(msg) { btn.textContent = msg; setTimeout(function () { btn.textContent = label; }, 1800); }
        if (navigator.clipboard) {
          navigator.clipboard.writeText(text).then(function () { done("Copied"); }, function () { done(text); });
        } else { done(text); }
      });
    });

    // Looping slideshows: <div class="slideshow" data-interval="ms"> with .slide figures
    // Slideshows run even with "reduce motion" on: the stylesheet then drops the cross-fade, so slides swap without animation
    document.querySelectorAll(".slideshow").forEach(function (show) {
      var slides = show.querySelectorAll(".slide");
      var caption = show.querySelector(".slide-caption");
      var count = show.querySelector(".slide-count");
      var interval = parseInt(show.getAttribute("data-interval"), 10) || 4500;
      var i = 0, timer = null, paused = false;
      if (slides.length < 2) return;
      // Images marked data-src load only when their slide (or the next one) is about to show
      function prime(k) {
        var img = slides[(k + slides.length) % slides.length].querySelector("img[data-src]");
        if (img) { img.src = img.getAttribute("data-src"); img.removeAttribute("data-src"); }
      }
      prime(0); prime(1);
      // A video slide plays to the end, then the show moves on; leaving it pauses the video
      function videoOf(k) { return slides[k].querySelector("video"); }
      function playIfVideo() {
        var v = videoOf(i);
        if (!v) return;
        try { v.currentTime = 0; } catch (e) {}
        var at = i;
        // If the browser blocks playback, show the poster for one interval and move on
        var p = v.play(); if (p && p.catch) p.catch(function () {
          setTimeout(function () { if (at === i && !paused && !document.hidden) { go(i + 1); start(); } }, interval);
        });
      }
      slides.forEach(function (s, k) {
        var v = s.querySelector("video");
        if (v) v.addEventListener("ended", function () { if (k === i && !paused) { go(i + 1); start(); } });
      });
      function go(n) {
        var old = videoOf(i); if (old) old.pause();
        slides[i].classList.remove("is-active");
        i = (n + slides.length) % slides.length;
        prime(i); prime(i + 1);
        slides[i].classList.add("is-active");
        if (caption) caption.textContent = slides[i].getAttribute("data-caption") || "";
        if (count) count.textContent = (i + 1) + " / " + slides.length;
        playIfVideo();
      }
      function start() {
        stop();
        if (paused || videoOf(i)) return;   // videos advance on "ended"
        timer = setInterval(function () { go(i + 1); if (videoOf(i)) stop(); }, interval);
      }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }
      show.querySelectorAll(".slide-btn").forEach(function (b) {
        b.addEventListener("click", function () { go(i + parseInt(b.getAttribute("data-dir"), 10)); start(); });
      });
      show.addEventListener("mouseenter", function () { paused = true; stop(); });
      show.addEventListener("mouseleave", function () { paused = false; start(); });
      show.addEventListener("focusin", function () { paused = true; stop(); });
      show.addEventListener("focusout", function () { paused = false; start(); });
      document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
      playIfVideo();
      start();
    });

    // Email links: a plain mailto: link does nothing on a PC without an email app (Gmail in the browser,
    // for example), so offer Gmail, Outlook.com, the email app, or copying the address.
    var mailBox = null, mailData = null;
    function parseMail(href) {
      var q = href.slice(7).split("?"), out = { to: decodeURIComponent(q[0]), subject: "", body: "" };
      (q[1] || "").split("&").forEach(function (kv) {
        var i = kv.indexOf("=");
        if (i < 0) return;
        var k = kv.slice(0, i).toLowerCase(), v = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " "));
        if (k === "subject" || k === "body") out[k] = v;
      });
      return out;
    }
    function enc(v) { return encodeURIComponent(v); }
    function mailDialog() {
      if (mailBox) return mailBox;
      mailBox = document.createElement("dialog");
      mailBox.className = "mail-pick";
      mailBox.tabIndex = -1;
      mailBox.innerHTML =
        '<button type="button" class="mail-x" aria-label="Close"></button>' +
        '<h3>Send by email</h3><p class="mail-to"></p>' +
        '<div class="mail-opts">' +
        '<a class="btn btn-primary" data-mail="gmail" target="_blank" rel="noopener">Gmail</a>' +
        '<a class="btn btn-primary" data-mail="outlook" target="_blank" rel="noopener">Outlook.com</a>' +
        '<a class="btn btn-ghost" data-mail="app">Email app</a>' +
        '<button type="button" class="btn btn-ghost" data-mail="copy">Copy address</button></div>' +
        '<small>Gmail and Outlook.com open in a new tab with the message filled in.</small>';
      document.body.appendChild(mailBox);
      mailBox.querySelector(".mail-x").addEventListener("click", function () { mailBox.close(); });
      mailBox.addEventListener("click", function (e) {           // a click on the dimmed page closes it
        if (e.target === mailBox) {
          var r = mailBox.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) mailBox.close();
        }
      });
      mailBox.querySelectorAll("a[data-mail]").forEach(function (a) {
        a.addEventListener("click", function () { setTimeout(function () { mailBox.close(); }, 50); });
      });
      var copy = mailBox.querySelector('[data-mail="copy"]');
      copy.addEventListener("click", function () {
        function done(msg) { copy.textContent = msg; setTimeout(function () { copy.textContent = "Copy address"; }, 1800); }
        if (navigator.clipboard) navigator.clipboard.writeText(mailData.to).then(function () { done("Copied"); }, function () { done(mailData.to); });
        else done(mailData.to);
      });
      return mailBox;
    }
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="mailto:"]');
      if (!a || !window.HTMLDialogElement || (mailBox && mailBox.contains(a))) return;
      e.preventDefault();
      var m = mailData = parseMail(a.getAttribute("href")), box = mailDialog();
      box.querySelector(".mail-to").textContent = "To " + m.to + (m.subject ? "  ·  " + m.subject : "");
      box.querySelector('[data-mail="gmail"]').href = "https://mail.google.com/mail/?view=cm&fs=1&to=" + enc(m.to) +
        "&su=" + enc(m.subject) + "&body=" + enc(m.body);
      box.querySelector('[data-mail="outlook"]').href = "https://outlook.live.com/mail/0/deeplink/compose?to=" + enc(m.to) +
        "&subject=" + enc(m.subject) + "&body=" + enc(m.body);
      box.querySelector('[data-mail="app"]').href = a.getAttribute("href");
      box.showModal();
      box.focus();                                  // no focus ring on the close button
    });

    var y = document.getElementById("year");
    if (y) y.textContent = new Date().getFullYear();
  });
})();
