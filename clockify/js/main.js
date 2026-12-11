/*
 * Clockify mock-up: boot. Creates the store, the review bar, global event delegation and the 1s ticker.
 */
(function () {
  "use strict";
  var D = TS.d;
  var F = CK.fmt;

  CK.runtime.store = TS.store.create("clockify", function (today) {
    return CK.seed(today);
  }, { version: 4 });

  /* ---------------- event delegation (document level so modals and popovers work too) ---------------- */
  function fire(map, attr, e, type) {
    var el = e.target && e.target.closest ? e.target.closest("[" + attr + "]") : null;
    while (el) {
      var name = el.getAttribute(attr);
      var fn = map[name];
      if (fn) {
        if (type === "click" && (el.disabled || el.getAttribute("aria-disabled") === "true")) return;
        var r = fn(el, e);
        if (r !== "bubble") return;
      }
      el = el.parentElement ? el.parentElement.closest("[" + attr + "]") : null;
    }
  }
  document.addEventListener("click", function (e) {
    fire(CK.act, "data-act", e, "click");
  });
  document.addEventListener("change", function (e) {
    fire(CK.chg, "data-chg", e, "change");
  });
  document.addEventListener("input", function (e) {
    fire(CK.inp, "data-inp", e, "input");
  });
  document.addEventListener("keydown", function (e) {
    fire(CK.keys, "data-kd", e, "keydown");
  });
  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (f && f.getAttribute && f.getAttribute("data-submit")) {
      e.preventDefault();
      var fn = CK.act[f.getAttribute("data-submit")];
      if (fn) fn(f, e);
    }
  });
  document.addEventListener("dragover", function (e) {
    if (e.target.closest && e.target.closest("[data-drop]")) e.preventDefault();
  });

  /* ---------------- 1 second ticker ---------------- */
  var tickers = [];
  CK.tick = function (fn) {
    tickers.push(fn);
  };
  var housekeepCount = 0;
  setInterval(function () {
    var now = TS.clock.iso();
    document.querySelectorAll("[data-ck-live]").forEach(function (el) {
      var sec = Math.max(0, D.diffSec(el.getAttribute("data-ck-live"), now));
      var mode = el.getAttribute("data-ck-fmt");
      el.textContent = mode === "hm" ? F.dur(sec, "compact") : mode === "dec" ? F.dur(sec, "decimal") : F.durFull(sec);
    });
    if (CK.web && CK.web.updateTitle) CK.web.updateTitle();
    tickers.forEach(function (fn) {
      fn(now);
    });
    housekeepCount += 1;
    if (housekeepCount % 15 === 0 && CK.api.housekeeping()) CK.refresh();
  }, 1000);

  /* ---------------- review bar ---------------- */
  var surfaceList = [
    { id: "web", label: "Web app" },
    { id: "mobile", label: "Mobile app" },
    { id: "ext", label: "Browser extension" },
    { id: "desktop", label: "Desktop app" },
    { id: "kiosk", label: "Kiosk (tablet)" },
  ];
  function personaList() {
    return CK.PERSONAS.map(function (p) {
      var u = CK.user(p.userId);
      var role = { owner: "Owner", admin: "Admin", tm_sam: "Team manager", tm_jordan: "Team manager", pm: "Project manager", user_priya: "Regular user", user_alex: "Regular user", kiosk: "Kiosk device" }[p.id];
      return { id: p.id, label: p.id === "kiosk" ? "Kiosk device" : role + " - " + (u ? u.name : "?") };
    });
  }
  var bar;
  function setPersona(id) {
    var p = CK.PERSONAS.filter(function (x) { return x.id === id; })[0];
    CK.commit(function (s) {
      s.session.personaId = p.id;
      s.session.userId = p.userId;
      s.session.loggedOut = false;
      if (p.id === "kiosk") s.session.surface = "kiosk";
      else if (s.session.surface === "kiosk") s.session.surface = "web";
    });
    syncBar();
  }
  function syncBar() {
    var s = CK.S();
    if (!bar) return;
    bar.setPersona(s.session.personaId);
    bar.setSurface(s.session.surface);
  }
  function planMenu() {
    var anchor = document.querySelector('[data-rv-extra="plan"]');
    var s = CK.S();
    var items = CK.plan.order.map(function (id) {
      return { label: CK.PLAN_NAMES[id] + (CK.PLAN_PRICE[id] ? "  (" + CK.PLAN_PRICE[id] + ")" : ""), checked: s.ws.plan === id && !CK.plan.trialActive(), onClick: function () { setPlan(id, false); } };
    });
    items.push({ divider: true });
    items.push({ label: "Free trial of Pro (7 days)", checked: CK.plan.trialActive(), onClick: function () { setPlan(null, true); } });
    items.push({ label: "Enterprise bundle", checked: s.ws.plan === "bundle", onClick: function () { setPlan("bundle", false); } });
    TS.ui.menu(anchor, items);
  }
  function setPlan(id, trial) {
    CK.commit(function (s) {
      if (trial) {
        s.ws.trial = { start: CK.today(), days: 7 };
        s.ws.plan = "free";
      } else {
        s.ws.trial = null;
        s.ws.plan = id;
      }
    });
    if (trial) CK.api.housekeeping();
    else CK.api.enforceFreeCap();
    if (bar) bar.refresh();
    CK.refresh();
    CK.ui.toast("Plan changed to " + (trial ? "Free trial (Pro features)" : CK.PLAN_NAMES[id]));
  }
  function planLabel() {
    return "Plan: " + (CK.plan.trialActive() ? "Trial (Pro)" : CK.PLAN_NAMES[CK.S().ws.plan]) + " \u25BE";
  }
  var extras = [
    { id: "plan", label: "Plan", onClick: planMenu },
  ];
  // The review bar reads labels at draw time; a getter keeps the plan label current.
  Object.defineProperty(extras[0], "label", { get: planLabel, enumerable: true });

  function boot() {
    var s = CK.S();
    bar = TS.reviewBar({
      product: "Clockify",
      personas: personaList(),
      persona: s.session.personaId,
      onPersona: setPersona,
      surfaces: surfaceList,
      surface: s.session.surface,
      onSurface: function (id) {
        CK.commit(function (st) {
          st.session.surface = id;
          if (id === "kiosk") {
            st.session.personaId = "kiosk";
            st.session.userId = "u10";
          } else if (st.session.personaId === "kiosk") {
            st.session.personaId = "admin";
            st.session.userId = "u10";
          }
        });
        syncBar();
      },
      onReset: function () {
        var keep = CK.S().session;
        CK.runtime.store.reset();
        CK.runtime.draft = {};
        CK.runtime.ui = {};
        CK.commit(function (st) {
          st.session.personaId = keep.personaId;
          st.session.userId = keep.userId;
          st.session.surface = keep.surface;
        });
        syncBar();
        bar.refresh();
        CK.ui.toast("Sample data restored");
      },
      onClock: function () {
        CK.api.housekeeping();
        CK.refresh();
      },
      onGeo: function () {
        CK.refresh();
      },
      extra: extras,
    });
    CK.runtime.store.subscribe(function () {
      if (bar) bar.refresh();
      CK.refresh();
    });
    TS.route.onChange(function () {
      CK.refresh();
    });
    CK.api.housekeeping();
    CK.render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
