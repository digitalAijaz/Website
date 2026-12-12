// Support page: a bug report / feature request form. GitHub Pages cannot send email, so the form is
// delivered by Web3Forms (free; the access key below is public by design - it can only send to the
// owner's address). Links can fill it in: support.html?type=bug|feature&app=Find&v=1.1.1
(function () {
  var ACCESS_KEY = "d7c76ebb-9301-46ce-badb-96641df04925";
  var ENDPOINT = "https://api.web3forms.com/submit";

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("support-form");
    if (!form) return;
    var done = document.getElementById("support-done");
    var status = document.getElementById("f-status");
    var submit = document.getElementById("f-submit");
    var appSel = document.getElementById("f-app");

    function kind() { return form.querySelector('input[name="kind"]:checked').value; }
    function showKind() {
      var k = kind();
      form.querySelectorAll("[data-for]").forEach(function (el) {
        var on = el.getAttribute("data-for") === k;
        el.hidden = !on;
        var t = el.querySelector("[data-required]");
        if (t) t.required = on;
      });
      submit.textContent = k === "bug" ? "Send bug report" : "Send feature request";
    }
    form.querySelectorAll('input[name="kind"]').forEach(function (r) { r.addEventListener("change", showKind); });

    // filled in from the link: ?type=feature&app=Find&v=1.1.1
    var q = new URLSearchParams(location.search);
    if (q.get("type") === "feature") form.querySelector('input[value="feature"]').checked = true;
    var app = q.get("app");
    if (app) {
      var has = Array.prototype.some.call(appSel.options, function (o) { return o.value === app; });
      if (!has) { var o = document.createElement("option"); o.textContent = app; appSel.insertBefore(o, appSel.lastElementChild); }
      appSel.value = app;
    }
    if (q.get("v")) document.getElementById("f-version").value = q.get("v");
    showKind();

    function say(text, bad) { status.textContent = text; status.classList.toggle("bad", !!bad); }
    // a failed send still leaves a way to reach him; the typed text stays in the form
    function fail(text) {
      say(text, true);
      var a = document.createElement("a");
      a.href = "mailto:visionaijaz@gmail.com?subject=" + encodeURIComponent("AijazLabs support");
      a.textContent = "email visionaijaz@gmail.com";
      status.appendChild(a);
      status.appendChild(document.createTextNode("."));
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        say("Please fill in the highlighted field.", true);
        return;
      }
      var f = form.elements, k = kind(), appName = f.app.value, ver = f.version.value.trim();
      var title = (k === "bug" ? "Bug report: " : "Feature request: ") + appName + (ver ? " " + ver : "");
      var data = {
        access_key: ACCESS_KEY,
        subject: title,
        from_name: "AijazLabs website",
        botcheck: f.botcheck.checked,
        "Type": k === "bug" ? "Bug report" : "Feature request",
        "App": appName + (ver ? " " + ver : "")
      };
      if (k === "bug") {
        data["Windows"] = f.windows.value;
        data["What happened"] = f.happened.value.trim();
        if (f.expected.value.trim()) data["Expected"] = f.expected.value.trim();
        if (f.steps.value.trim()) data["Steps to reproduce"] = f.steps.value.trim();
      } else {
        data["What they would like"] = f.wish.value.trim();
        if (f.why.value.trim()) data["How it would help"] = f.why.value.trim();
      }
      if (f.name.value.trim()) data.name = f.name.value.trim();
      if (f.email.value.trim()) data.email = f.email.value.trim();     // becomes the reply-to address

      submit.disabled = true;
      say("Sending…");
      fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
                        body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          submit.disabled = false;
          if (res.ok && res.j.success !== false) {
            form.hidden = true;
            done.hidden = false;
            var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            done.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
          } else {
            if (res.j && res.j.message) console.warn("Support form:", res.j.message);
            fail("It could not be sent. Please try again in a moment, or ");
          }
        })
        .catch(function () {
          submit.disabled = false;
          fail("It could not be sent. Check your internet connection and try again, or ");
        });
    });

    document.getElementById("f-again").addEventListener("click", function () {
      ["happened", "expected", "steps", "wish", "why"].forEach(function (n) { form.elements[n].value = ""; });
      say("");
      done.hidden = true;
      form.hidden = false;
    });
  });
})();
