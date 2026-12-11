/* QuickBooks Time mock-up: bootstrap, review bar, timers. */
(function () {
  "use strict";

  QB.loadSession();
  QB.initStore();
  QB.wire();

  var rb = null;
  var personaList = QB.PERSONAS.map(function (p) { return { id: p.id, label: p.label }; });
  QB.syncPersona = function () {
    if (!rb) return;
    var p = QB.sess.persona;
    if (!personaList.some(function (x) { return x.id === p; }) && p.indexOf("u:") === 0) {
      var u = QB.user(p.slice(2));
      personaList.push({ id: p, label: (u ? u.name : "User") + " \u2014 signed in" });
    }
    rb.setPersona(p);
    rb.setSurface(QB.sess.surface);
  };

  function applyPersona(id) {
    var s = QB.sess;
    s.persona = id;
    s.signedOut = false;
    var def = TS.byId(QB.PERSONAS, id);
    var u = QB.me();
    if (id === "kiosk") s.surface = "kiosk";
    else if (s.surface === "kiosk") s.surface = "qbo";
    if (id === "mobile") s.surface = "mobile";
    else if (u && !QB.hasWeb(u) && s.surface !== "mobile" && s.surface !== "kiosk") s.surface = QB.hasMobile(u) ? "mobile" : QB.hasKiosk(u) ? "kiosk" : s.surface;
    s.mob.stack = []; s.mob.tab = "clock"; s.mob.sheet = null;
    if (s.surface === "qbo" && !location.hash) location.hash = "#/overview";
    QB.saveSession();
    if (rb) { rb.setPersona(s.persona); rb.setSurface(s.surface); }
    QB.render();
  }

  var offlineBtn = { id: "offline", label: QB.sess.offline ? "Phone: go online" : "Phone: go offline", onClick: function () {
    QB.sess.offline = !QB.sess.offline;
    offlineBtn.label = QB.sess.offline ? "Phone: go online" : "Phone: go offline";
    QB.saveSession();
    if (!QB.sess.offline) QB.clock.sync(true);
    rb.refresh();
    QB.toast(QB.sess.offline ? "The phone is offline. Punches are saved on the device and sync later." : "The phone is back online.");
    QB.render();
  } };

  rb = TS.reviewBar({
    product: "QuickBooks Time",
    personas: personaList,
    persona: QB.sess.persona,
    surfaces: [{ id: "qbo", label: "Web (QuickBooks Online)" }, { id: "classic", label: "Web (Classic)" }, { id: "mobile", label: "Mobile app" }, { id: "kiosk", label: "Kiosk" }],
    surface: QB.sess.surface,
    hubHref: "../index.html",
    extra: [offlineBtn],
    onPersona: applyPersona,
    onSurface: function (id) { QB.sess.surface = id; QB.saveSession(); QB.render(); },
    onGeo: function () { QB.clock.onGeo(); QB.render(); },
    onClock: function () { QB.auto.run(); QB.render(); },
    onReset: function () {
      QB.store.reset();
      QB.resetSession();
      QB.rev += 1;
      QB.auto.run();
      rb.setPersona(QB.sess.persona);
      QB.render();
    },
  });
  QB.rb = rb;

  /* position modals and popovers inside the phone and tablet frames */
  function placeLayers() {
    var app = document.getElementById("app");
    if (!app) return;
    var r = app.getBoundingClientRect();
    var st = document.body.style;
    st.setProperty("--qb-app-l", r.left + "px"); st.setProperty("--qb-app-t", r.top + "px");
    st.setProperty("--qb-app-w", r.width + "px"); st.setProperty("--qb-app-h", r.height + "px");
  }
  QB.hooks.push(placeLayers);
  window.addEventListener("resize", placeLayers);

  window.addEventListener("hashchange", function () { if (QB.sess.surface === "qbo") QB.render(); });
  TS.clock.onChange(function () { QB.auto.run(); QB.render(); });
  QB.auto.run();
  QB.render();
  setInterval(function () { var before = QB.rev; QB.auto.run(); }, 20000);
})();
