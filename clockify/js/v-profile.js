/*
 * Clockify mock-up: Profile settings (general, notifications, advanced).
 */
(function () {
  "use strict";
  var U = CK.ui;
  var A = CK.api;
  var h = CK.h;
  var TABS = [["general", "General"], ["email", "Email notifications"], ["pumble", "Pumble notifications"], ["advanced", "Advanced"]];

  function tab(route) {
    var t = route.parts[1] || "general";
    return TABS.some(function (x) { return x[0] === t; }) ? t : "general";
  }

  CK.act["prof-save"] = function (el) {
    var card = el.closest(".ck-card");
    var patch = {};
    card.querySelectorAll("[data-prof]").forEach(function (inp) {
      patch[inp.getAttribute("data-prof")] = inp.type === "checkbox" ? inp.checked : inp.value;
    });
    var r = A.updateProfile(CK.me().id, { prefs: CK.me().prefs });
    CK.commit(function (s) {
      var u = CK.user(s.session.userId);
      if (patch.theme) u.prefs.theme = patch.theme;
      if (patch.lang) u.prefs.language = patch.lang;
      if (patch.dur) u.prefs.durationFormat = patch.dur;
      if (patch.compact != null) u.prefs.compact = patch.compact === true || patch.compact === "true";
      Object.keys(patch).forEach(function (k) {
        if (k.indexOf("en_") === 0) u.prefs.emailNotif[k.slice(3)] = !!patch[k];
      });
    });
    void r;
    U.toast("Profile saved");
    CK.refresh();
  };

  CK.views.profile = {
    render: function (route) {
      var me = CK.me();
      var cur = tab(route);
      var p = me.prefs;
      var nav = h`<nav class="ck-setnav">${TABS.map(function (t) { return h`<a class="ck-setlink ${t[0] === cur ? "is-on" : ""}" href="#/profile/${t[0]}">${t[1]}</a>`; })}</nav>`;
      var body;
      if (cur === "email") {
        body = h`<div class="ck-card ck-pad">${nav}<h3 class="ck-h3">Email me when</h3>
          ${[["weeklyReport", "Weekly report"], ["dailyReminder", "Daily reminder"], ["approvals", "Approval requests"], ["timeoff", "Time off"], ["invoices", "Invoices"]].map(function (x) {
            return h`<label class="ck-check ck-block"><input type="checkbox" data-prof="en_${x[0]}" ${p.emailNotif[x[0]] !== false ? "checked" : ""}><span>${x[1]}</span></label>`;
          })}
          <button class="ck-btn ck-btn-primary ck-mt" data-act="prof-save">SAVE</button></div>`;
      } else if (cur === "pumble") {
        body = h`<div class="ck-card ck-pad">${nav}<p class="ck-muted">Pumble notifications mirror email for approvals and reminders.</p>
          <label class="ck-check"><input type="checkbox" checked disabled><span>Approvals</span></label></div>`;
      } else if (cur === "advanced") {
        body = h`<div class="ck-card ck-pad">${nav}
          <button class="ck-btn ck-danger" data-act="prof-del">Delete account</button></div>`;
      } else {
        body = h`<div class="ck-card ck-pad">${nav}
          <div class="ck-field"><label class="ck-label">Theme</label><select class="ck-input" data-prof="theme">${TS.ui.options([{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }], p.theme)}</select></div>
          <div class="ck-field"><label class="ck-label">Duration format</label><select class="ck-input" data-prof="dur">${TS.ui.options([{ value: "full", label: "Full (1h 30m)" }, { value: "compact", label: "Compact" }, { value: "decimal", label: "Decimal" }], p.durationFormat)}</select></div>
          <label class="ck-check"><input type="checkbox" data-prof="compact" ${p.compact ? "checked" : ""}><span>Compact project list</span></label>
          <button class="ck-btn ck-btn-primary ck-mt" data-act="prof-save">SAVE</button></div>`;
      }
      return h`${U.pageHead("Profile settings")}${body}`;
    },
  };
  CK.act["prof-del"] = function () {
    U.modal({
      title: "Delete account",
      body: h`<p>This starts deletion of your CAKE.com account. Workspace time data is retained.</p>
        <div class="ck-field"><label class="ck-label">Type DELETE to confirm</label><input class="ck-input" name="confirm" autocomplete="off"></div>
        <div class="ts-error" data-err></div>`,
      actions: [{ label: "CANCEL" }, { label: "DELETE ACCOUNT", primary: true, onClick: function (hd, v) {
        if (String(v.confirm || "").trim() !== "DELETE") {
          hd.el.querySelector("[data-err]").textContent = 'Type DELETE (all caps) to confirm.';
          return false;
        }
        CK.commit(function (s) { s.session.accountDeletionPending = CK.now(); });
        U.toast("Account deletion initiated (simulated)", { type: "info" });
      } }],
    });
  };
})();