/* QuickBooks Time mock-up: Time Kiosk (tablet punch clock). */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, K = QB.clock;

  QB.kioskHtml = function () {
    var dev = TS.byId(QB.st().kiosks, QB.sess.kiosk.deviceId) || QB.st().kiosks[0];
    var screen = QB.sess.kiosk.screen || "list";
    if (screen === "pin") return pinScreen(dev);
    if (screen === "punch") return punchScreen(dev);
    return listScreen(dev);
  };

  function listScreen(dev) {
    var users = QB.users({ includeArchived: false }).filter(function (u) { return QB.hasKiosk(u); });
    return h`<div class="qk-shell"><header class="qk-head"><div>${QB.logoMark(26)}<strong>Time Kiosk</strong><span>${dev.name}</span></div><div class="qb-sub">${QB.st().company.name}</div></header><div class="qk-grid">${users.map(function (u) { var st = K.status(u.id); return h`<button type="button" class="qk-tile" data-act="kioskPick" data-uid="${u.id}">${QB.avatar(u, 48)}${QB.dot(st.state)}<span>${u.firstName}</span><em>${st.state === "in" ? "Clocked in" : st.state === "break" ? "On break" : "Off"}</em></button>`; })}</div><footer class="qk-foot"><button type="button" data-act="kioskAdmin">${QB.icon("gear", 16)} Device settings</button></footer></div>`;
  }

  function pinScreen(dev) {
    var u = QB.user(QB.sess.kiosk.userId);
    var pin = QB.ui_("kiosk:pin", "");
    return h`<div class="qk-shell qk-pin"><header class="qk-head"><button type="button" data-act="kioskBack">\u2190 Back</button><span>${u ? u.name : ""}</span></header><p class="qb-sub">Enter your 4-digit PIN</p><div class="qk-pin-display" aria-live="polite">${"•".repeat(pin.length)}${pin.length < 4 ? "▁" : ""}</div><div class="qk-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "clr", 0, "ok"].map(function (n) { return h`<button type="button" data-act="kioskPin" data-v="${n}">${n === "clr" ? "Clear" : n === "ok" ? "OK" : n}</button>`; })}</div>${dev.prefs.requirePhoto ? h`<label class="qb-check qk-photo"><input type="checkbox" data-chg="kioskPhoto" checked><span>Capture photo on punch (simulated)</span></label><p class="qb-sim-badge">Facial match: simulated \u2014 production uses on-device recognition; this mock-up only stores a placeholder image.</p>` : ""}</div>`;
  }

  function punchScreen(dev) {
    var u = QB.user(QB.sess.kiosk.userId);
    if (!u) return listScreen(dev);
    var st = K.status(u.id);
    var tot = K.dayTotals(u.id);
    var canSubmit = QB.addon("approvals") && QB.appr && QB.appr.submitState(u.id);
    return h`<div class="qk-shell qk-punch"><header class="qk-head"><span>${u.name}</span><button type="button" data-act="kioskDone">Sign out</button></header><div class="qk-status qb-dot-wrap">${QB.dot(st.state)}<div><strong>${st.state === "in" ? "On the clock" : st.state === "break" ? "On a break" : "Off the clock"}</strong><p>${st.t ? QB.jcName(st.t.jobcodeId, true) + " since " + QB.fmt.time(st.t.start) : "Today " + QB.fmt.hours(tot.day)}</p></div></div><div class="qk-actions">${st.state === "out" ? QB.btn("Clock in", "kioskIn", {}, { cls: "qb-btn-xl qb-btn-green" }) : h`${QB.btn("Clock out", "kioskOut", {}, { cls: "qb-btn-xl", kind: "danger" })}${QB.btn("Take a break", "kioskBreak", {}, { icon: "coffee" })}${QB.btn("Switch", "kioskSwitch", {}, { icon: "swap" })}`}</div>${canSubmit ? QB.btn("Submit timesheet", "kioskSubmit", { from: canSubmit.from, to: canSubmit.to }, { kind: "primary", cls: "qk-wide" }) : ""}</div>`;
  }

  function checkPin(u, pin) {
    if (!u.pinSet) return pin.length === 4;
    return u.kioskPin === pin;
  }

  QB.act("kioskPick", function (el) { QB.sess.kiosk.userId = el.getAttribute("data-uid"); QB.sess.kiosk.screen = "pin"; QB.setUi("kiosk:pin", ""); QB.saveSession(); QB.render(); });
  QB.act("kioskBack", function () { QB.sess.kiosk.screen = "list"; QB.sess.kiosk.userId = null; QB.saveSession(); QB.render(); });
  QB.act("kioskDone", function () { QB.sess.kiosk.screen = "list"; QB.sess.kiosk.userId = null; QB.saveSession(); QB.render(); });
  QB.act("kioskPin", function (el) {
    var v = el.getAttribute("data-v"), pin = QB.ui_("kiosk:pin", "");
    if (v === "clr") pin = "";
    else if (v === "ok") {
      var u = QB.user(QB.sess.kiosk.userId);
      if (!checkPin(u, pin)) { QB.toast("That PIN is incorrect.", "error"); pin = ""; }
      else { QB.sess.kiosk.screen = "punch"; QB.toast("Welcome, " + u.firstName + "."); }
    } else pin = (pin + v).slice(0, 4);
    QB.setUi("kiosk:pin", pin);
    if (pin.length === 4 && v !== "ok") {
      var u2 = QB.user(QB.sess.kiosk.userId);
      if (checkPin(u2, pin)) { QB.sess.kiosk.screen = "punch"; }
      else { QB.toast("That PIN is incorrect.", "error"); pin = ""; }
    }
    QB.setUi("kiosk:pin", pin);
    QB.render();
  });
  QB.act("kioskIn", function () { QB.clockInModal(QB.sess.kiosk.userId, "Kiosk"); });
  QB.act("kioskOut", function () { QB.clockOutModal(QB.sess.kiosk.userId, "Kiosk", { ctx: { skipSignature: true } }); });
  QB.act("kioskBreak", function (el) {
    var uid = QB.sess.kiosk.userId, st = K.status(uid);
    if (st.state === "break") K.breakEnd(uid, { via: "Kiosk" });
    else QB.startBreak(el, uid, "Kiosk");
  });
  QB.act("kioskSwitch", function () { QB.switchModal(QB.sess.kiosk.userId, "Kiosk"); });
  QB.act("kioskSubmit", function (el) {
    var uid = QB.sess.kiosk.userId;
    if (!uid) return;
    QB.submitDialog(uid, el.getAttribute("data-from"), el.getAttribute("data-to"));
  });
  QB.act("kioskAdmin", function () {
    QB.formModal({ title: "Kiosk preferences", fields: [{ k: "name", label: "Device name", required: true }, { k: "inactivitySec", label: "Sign out after (seconds)", type: "number", min: 5 }], values: { name: QB.st().kiosks[0].name, inactivitySec: QB.st().kiosks[0].prefs.inactivitySec }, onSubmit: function (v) { QB.mut(function (s) { s.kiosks[0].name = v.name; s.kiosks[0].prefs.inactivitySec = +v.inactivitySec; }); QB.toast("Kiosk preferences saved."); } });
  });
  QB.chgh("kioskPhoto", function (el) { QB.mut(function (s) { s.kiosks[0].prefs.requirePhoto = el.checked; }); });
})();