/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: boot, review bar wiring, background processing tick, outbox and audit viewers.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var bar = null;

  CT.openOutbox = function () {
    var list = CT.S().outbox.slice(0, 60);
    var icon = { push: "phone", email: "mail", sms: "message" };
    CT.layer({
      title: "Notification outbox (simulated)",
      size: "lg",
      body: h`<p class="ct-hint">Nothing is sent from this mock-up. Every push notification and email Connecteam would send is captured here, newest first.</p>
        ${list.length ? h`<div class="ct-tablewrap"><table class="ct-table ct-table-s" data-testid="outbox"><thead><tr><th>Sent</th><th>Channel</th><th>To</th><th>Subject</th><th>Message</th></tr></thead><tbody>${list.map(function (m) { return h`<tr><td>${D.fmt(m.at, "MMM D, h:mm A")}</td><td>${CT.i(icon[m.channel] || "bell", 13)} ${m.channel}</td><td>${m.to}</td><td>${m.subject}</td><td>${m.body}</td></tr>`; })}</tbody></table></div>` : CT.empty("inbox", "Nothing sent yet", "Approve a timesheet or send a request to see notifications.")}`,
      actions: [{ label: "Close", primary: true }],
    });
  };
  CT.openAuditQuick = function () { CT.go("settings/audit"); };

  function restart() {
    CT.V = CT.V || {};
    Object.keys(CT.V).forEach(function (k) { delete CT.V[k]; });
    CT.store.reset();
    CT.cache.clear();
    CT.loadPersona();
    TS.geo.set(CT.personaDef().geo);
    CT.applySurface();
    C.process();
    TS.route.go(CT.defaultRoute());
    if (bar) { bar.setPersona(CT.persona.id); bar.setSurface(CT.surface); }
    CT.scheduleRender();
  }

  function boot() {
    var first = false;
    try { first = !sessionStorage.getItem("ct.persona"); } catch (e) { first = true; }
    CT.loadPersona();
    if (first) TS.geo.set(CT.personaDef().geo);
    bar = TS.reviewBar({
      product: "Connecteam",
      personas: CT.PERSONAS.map(function (p) { return { id: p.id, label: p.label }; }),
      persona: CT.persona.id,
      onPersona: function (id) { CT.setPersona(id); bar.setSurface(CT.surface); },
      surfaces: [{ id: "web", label: "Web dashboard" }, { id: "mobile", label: "Mobile app" }, { id: "kiosk", label: "Kiosk (tablet)" }],
      surface: CT.surface,
      onSurface: function (id) { CT.setSurface(id); },
      onReset: restart,
      onClock: function () { CT.cache.clear(); C.process(); CT.scheduleRender(); },
      onGeo: function () { C.geoCheck(); CT.scheduleRender(); },
      hubHref: "../index.html",
      showGeo: true,
      extra: [{ id: "outbox", label: "Outbox", onClick: CT.openOutbox }, { id: "audit", label: "Audit log", onClick: CT.openAuditQuick }],
    });
    CT.applySurface();
    C.process();
    CT.store.subscribe(function () { CT.cache.clear(); CT.scheduleRender(); });
    TS.route.onChange(function () { CT.V.reqHandleClose && CT.V.reqHandleClose(); CT.scheduleRender(); });
    if (!window.location.hash) TS.route.go(CT.defaultRoute());
    CT.V.offline = typeof navigator !== "undefined" ? !navigator.onLine : false;
    if (typeof window !== "undefined") {
      window.addEventListener("online", function () { CT.V.offline = false; CT.scheduleRender(); });
      window.addEventListener("offline", function () { CT.V.offline = true; CT.scheduleRender(); });
    }
    CT.scheduleRender();
    setInterval(function () { C.process(); }, 15000);
    setInterval(function () { if (CT.surface === "kiosk" && CT.tickKiosk) CT.tickKiosk(); }, 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
