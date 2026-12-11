/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: boot. Creates the store, the review bar, persona and surface switching, reset, reminders and navigation guards.
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;
  const A = T.A;
  const W = T.W;

  if (!T.store) T.store = TS.store.create("timesheet-365", (today) => T.seed(today), { version: 3 });

  const PERSONAS = [
    { id: "u10", note: "Administrator and Finance approver" },
    { id: "u1", note: "Program manager" },
    { id: "u2", note: "Project manager" },
    { id: "u5", note: "Line manager" },
    { id: "u9", note: "Delegate approver" },
    { id: "u3", note: "Employee" },
    { id: "u6", note: "Employee" },
    { id: "u4", note: "Employee" },
    { id: "u8", note: "Project coordinator" },
    { id: "u11", note: "Project observer" },
    { id: "u13", note: "Guest without a role" },
  ];
  const SURFACES = [
    { id: "sharepoint", label: "SharePoint site" },
    { id: "teams", label: "Microsoft Teams tab" },
    { id: "mobile", label: "Mobile browser" },
    { id: "outlook", label: "Outlook add-in" },
  ];
  const personaList = () => PERSONAS.map((p) => ({ id: p.id, label: p.note + " - " + T.uname(p.id) }));
  let bar = null;

  T.syncBar = () => {
    if (!bar) return;
    bar.setPersona(T.session.uid);
    bar.setSurface(T.session.surface);
  };

  const planLabel = () => "Plan: " + ((T.PLANS.find((p) => p.id === T.s().plan) || {}).name || "") + " \u25BE";
  const setPlan = (id) => {
    T.commit((s) => (s.plan = id));
    T.audit("Plan changed", "License", "Plan set to " + id + " in the review bar");
    T.save();
    if (bar) bar.refresh();
    T.ok("Plan changed to " + (T.PLANS.find((p) => p.id === id) || {}).name + ". Locked features update immediately.");
  };
  const planMenu = () => {
    const anchor = document.querySelector('[data-rv-extra="plan"]');
    TS.ui.menu(
      anchor,
      T.PLANS.map((p) => ({ label: p.name + "  ($" + p.price + " /month)", checked: T.s().plan === p.id, onClick: () => setPlan(p.id) }))
    );
  };

  const setPersona = (id) =>
    T.guard(() => {
      const allow = T.trialLimited();
      if (allow && !allow.includes(id)) {
        T.err("Trial ended: only " + allow.length + " users remain active until you validate a license (Help → Product Activation).");
        return;
      }
      W.invalidate();
      T.rt.drawer = false;
      T.session.uid = id;
      T.saveSession();
      const r = TS.route.parse();
      if (!r.parts.length) TS.route.go("/home/weekly");
      T.render();
      T.syncBar();
    });
  const setSurface = (id) => T.guard(() => T.setSurface(id));

  /** Run the reminder engine, which reads the simulated clock. */
  const housekeeping = () => {
    try {
      const n = A.runReminders();
      if (n) T.save();
    } catch (er) {
      console.error("[T365] reminders failed", er);
    }
  };

  /** Intercept link clicks so the unsaved-changes prompt can run before the hash changes. */
  document.addEventListener("click", (ev) => {
    const a = ev.target instanceof Element ? ev.target.closest('a[href^="#/"]') : null;
    if (!a || !W.isDirty()) return;
    ev.preventDefault();
    const href = a.getAttribute("href");
    T.guard(() => {
      window.location.hash = href.slice(1);
    });
  });
  window.addEventListener("beforeunload", (ev) => {
    if (W.isDirty()) {
      ev.preventDefault();
      ev.returnValue = "";
    }
  });

  const boot = () => {
    const s = T.s();
    if (!T.user(T.session.uid)) T.session.uid = "u3";
    bar = TS.reviewBar({
      product: "Timesheet 365",
      personas: personaList(),
      persona: T.session.uid,
      onPersona: setPersona,
      surfaces: SURFACES,
      surface: T.session.surface,
      onSurface: setSurface,
      showGeo: false,
      onReset: () => {
        T.store.reset();
        try {
          sessionStorage.removeItem("t365-timers");
        } catch (er) {
          /* ignore */
        }
        W.invalidate();
        T.dtState = {};
        T.rt.open = {};
        T.rt.drawer = false;
        T.rt.prefill = null;
        T.saveSession();
        housekeeping();
        TS.route.go("/home/weekly");
        T.render();
        T.syncBar();
        bar.refresh();
        T.ok("Sample data restored.");
      },
      onClock: () => {
        housekeeping();
        T.render();
      },
      extra: [{ id: "plan", label: planLabel(), onClick: planMenu }],
    });
    const extra = bar && document.querySelector('[data-rv-extra="plan"]');
    if (extra) extra.textContent = planLabel();
    T.store.subscribe(() => {
      const ex = document.querySelector('[data-rv-extra="plan"]');
      if (ex) ex.textContent = planLabel();
      T.render();
    });
    let lastHash = window.location.hash;
    window.addEventListener("hashchange", () => {
      if (!W.isDirty()) {
        lastHash = window.location.hash;
        return;
      }
      const next = window.location.hash;
      window.location.hash = lastHash;
      T.guard(() => {
        lastHash = next;
        window.location.hash = next;
      });
    });
    TS.route.onChange(() => {
      const r = TS.route.parse();
      if (!r.parts.length) return TS.route.go("/home/weekly");
      lastHash = window.location.hash;
      T.applyLocale && T.applyLocale();
      T.render();
    });
    if (!TS.route.parse().parts.length) window.location.replace("#/home/weekly");
    if (T.applyLocale) T.applyLocale();
    if (T.restoreTimers) T.restoreTimers();
    housekeeping();
    T.render();
    if (T.welcome && T.myRole() === "Admin" && !s.ui.welcomeSeen && !/[?&]nowelcome/.test(window.location.search)) T.welcome();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
