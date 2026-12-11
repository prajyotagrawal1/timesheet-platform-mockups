/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: boot, review bar wiring and seed finalisation. */
(function (root) {
  "use strict";
  var ADP = root.ADP;
  var E = ADP.eng;
  var A = ADP.act;
  var UI = ADP.ui;

  function finalize() {
    var s = ADP.st();
    var needs = s.payroll.batches.some(function (b) { return !b.file; });
    if (!needs && s.payStatements) return;
    ADP.store.set(function (st) {
      st.payroll.batches.forEach(function (b) {
        if (b.file) return;
        var rows = A._csvRows(b.periodId);
        rows.forEach(function (r) { r[1] = b.id; });
        b.file = TS.csv(rows, A.exportHeaders);
        b.rows = rows.length;
        b.hours = TS.sum(rows, function (r) { return parseFloat(r[5] || 0); });
      });
      st.payStatements = [];
      st.payroll.cycles.forEach(function (c) { if (c.step === "Processed") A._buildStatements(st, c.periodId); });
    });
  }
  ADP.finalize = finalize;

  var PERSONAS = [
    { id: "u4", label: "Employee: Alex Rivera (hourly field tech)" },
    { id: "u7", label: "Employee: Marcus Webb (hourly installer)" },
    { id: "u12", label: "Employee: Tessa Nguyen (hourly, California)" },
    { id: "u11", label: "Employee: Owen Price (exception hourly, hours-based)" },
    { id: "u8", label: "Employee: Hana Sato (salaried, hours-only)" },
    { id: "u5", label: "Supervisor: Sam Okafor" },
    { id: "u10", label: "Practitioner / T&A Administrator: Chloe Dubois" },
    { id: "u13", label: "Payroll Administrator: Linda Okafor" },
    { id: "u1", label: "Super User: Maya Chen" },
  ];
  var bar;
  function boot() {
    finalize();
    var s = ADP.st();
    bar = TS.reviewBar({
      product: "ADP Workforce Now Time & Attendance",
      personas: PERSONAS, persona: s.session.userId,
      onPersona: function (id) {
        ADP.guard(function () { A.setPersona(id); ADP.V.signedOut = false; ADP.V.draft = null; UI.go("/home"); ADP.render(); });
        bar.setPersona(ADP.st().session.userId);
      },
      surfaces: [{ id: "web", label: "Web (Workforce Now / MyADP)" }, { id: "mobile", label: "ADP Mobile app" }, { id: "kiosk", label: "ADP Time Kiosk (tablet)" }, { id: "clock700", label: "ADP 700 time clock" }],
      surface: ADP.surface(),
      onSurface: function (id) { ADP.setSurface(id); },
      onReset: function () { ADP.V = ADP.V || {}; Object.keys(ADP.V).forEach(function (k) { delete ADP.V[k]; }); ADP.store.reset(); finalize(); A.tickReminders(); UI.go("/home"); bar.setPersona(ADP.st().session.userId); ADP.render(); },
      onGeo: function () { ADP.render(); },
      onClock: function () { A.reconcileTimeOffPosting(); A.tickReminders(); ADP.render(); },
      hubHref: "../index.html", showGeo: true,
      extra: [{ id: "ivr", label: "Phone (IVR)", onClick: function () { ADP.ivr.open(); } }, { id: "outbox", label: "Email outbox", onClick: function () { ADP.openOutbox(); } }],
    });
    ADP.store.subscribe(function () { ADP.refresh(); });
    ADP.mount();
    A.reconcileTimeOffPosting();
    A.tickReminders();
    var surf = ADP.surface();
    TS.frame(surf === "mobile" ? "phone" : surf === "kiosk" || surf === "clock700" ? "tablet" : "desktop");
    if (!root.location.hash) root.location.hash = "#/home";
    ADP.render();
    setInterval(function () { if (ADP.surface() === "kiosk" || ADP.surface() === "clock700") ADP.kiosk.tick(); }, 1000);
  }
  ADP.openOutbox = function () {
    var s = ADP.st();
    var list = s.emails.slice(0, 40);
    UI.modal({ title: "Email outbox (simulated)", size: "lg", body: UI.h`<p class="adp-muted">Workforce Now emails are not sent in this mock-up. Every notification email is captured here.</p>${list.length ? UI.table([{ label: "Sent", render: function (r) { return UI.stamp(r.at); } }, { label: "To", render: function (r) { return r.toName + " <" + r.to + ">"; } }, { label: "Subject", key: "subject" }, { label: "Message", key: "body" }], list) : UI.empty("No email yet", "Submit a time off request or approve a timecard to generate email.")}`, actions: [{ label: "Close", primary: true }] });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(typeof window !== "undefined" ? window : globalThis);
