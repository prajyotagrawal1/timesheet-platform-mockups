/*
 * Clockify mock-up: Workspace settings (general, tracking, approval, finances tabs).
 */
(function () {
  "use strict";
  var U = CK.ui;
  var A = CK.api;
  var h = CK.h;
  var TABS = [
    ["general", "General"], ["timesheet", "Timesheet"], ["tracking", "Time tracking"], ["approval", "Approval"], ["lock", "Lock"], ["finances", "Finances"],
  ];

  function tab(route) {
    var t = route.parts[1] || "general";
    return TABS.some(function (x) { return x[0] === t; }) ? t : "general";
  }
  function nav(cur) {
    return h`<nav class="ck-setnav">${TABS.map(function (t) { return h`<a class="ck-setlink ${t[0] === cur ? "is-on" : ""}" href="#/settings/${t[0]}">${t[1]}</a>`; })}</nav>`;
  }
  function saveBtn(path) {
    return h`<button class="ck-btn ck-btn-primary" data-act="set-save" data-path="${path}">SAVE CHANGES</button>`;
  }

  CK.act["set-save"] = function (el) {
    var card = el.closest(".ck-card");
    var path = el.getAttribute("data-path");
    var data = {};
    card.querySelectorAll("[data-set]").forEach(function (inp) {
      data[inp.getAttribute("data-set")] = inp.type === "checkbox" ? inp.checked : inp.value;
    });
    CK.commit(function (s) {
      var o = s.ws.settings;
      if (path === "general") {
        o.general.defaultBillable = !!data.billable;
        o.general.weekStart = +data.weekStart;
        o.general.timeDataDisplay = data.tzMode || o.general.timeDataDisplay;
        o.general.organizeBy.project = data.orgProj || o.general.organizeBy.project;
        o.general.organizeBy.client = data.orgClient || o.general.organizeBy.client;
        o.timesheet.enabled = !!data.tsOn;
      } else if (path === "timesheet") {
        o.timesheet.hideTrackerView = !!data.hideTracker;
      } else if (path === "tracking") {
        o.timeTracking.forceTimer = !!data.force;
        o.timeTracking.breaks = !!data.breaks;
        o.required.project = !!data.reqP;
        o.required.task = !!data.reqT;
      } else if (path === "approval") {
        o.approval.enabled = !!data.apOn;
        o.approval.period = data.period;
      } else if (path === "lock") {
        o.lock.mode = data.lockMode;
        o.lock.date = data.lockDate;
      } else if (path === "finances") {
        o.finances.historicRates = !!data.hist;
      }
      CK.audit("Workspace settings", "Saved settings", path);
    });
    CK.persist();
    U.toast("Settings saved");
  };

  CK.views.settings = {
    render: function (route) {
      if (!CK.perm.isAdmin(CK.me())) return U.noAccess();
      var cur = tab(route);
      var set = CK.S().ws.settings;
      var body;
      if (cur === "timesheet") {
        body = h`<div class="ck-card ck-pad">${nav(cur)}<label class="ck-check ck-block">${U.switchEl("hideTracker", set.timesheet.hideTrackerView, "Hide time tracker view when Timesheet is on")}</label>${saveBtn("timesheet")}</div>`;
      } else if (cur === "tracking") {
        body = h`<div class="ck-card ck-pad">${nav(cur)}
          <label class="ck-check ck-block">${U.switchEl("force", set.timeTracking.forceTimer, "Force timer")}${!CK.plan.has("forceTimer") ? U.lockChip("forceTimer") : ""}</label>
          <label class="ck-check ck-block">${U.switchEl("breaks", set.timeTracking.breaks, "Breaks")}</label>
          <h3 class="ck-h3 ck-mt">Required fields</h3>
          <label class="ck-check"><input type="checkbox" data-set="reqP" ${set.required.project ? "checked" : ""}><span>${CK.word("project")}</span></label>
          <label class="ck-check"><input type="checkbox" data-set="reqT" ${set.required.task ? "checked" : ""}><span>${CK.word("task")}</span></label>
          ${saveBtn("tracking")}</div>`;
      } else if (cur === "approval") {
        body = h`<div class="ck-card ck-pad">${nav(cur)}
          <label class="ck-check ck-block">${U.switchEl("apOn", set.approval.enabled, "Enable approval")}${!CK.plan.has("approval") ? U.lockChip("approval") : ""}</label>
          <div class="ck-field"><label class="ck-label">Period</label><select class="ck-input" data-set="period">${TS.ui.options([{ value: "weekly", label: "Weekly" }, { value: "semi-monthly", label: "Semi-monthly" }, { value: "monthly", label: "Monthly" }], set.approval.period)}</select></div>
          ${saveBtn("approval")}</div>`;
      } else if (cur === "lock") {
        body = h`<div class="ck-card ck-pad">${nav(cur)}
          <select class="ck-input" data-set="lockMode">${TS.ui.options([{ value: "off", label: "Off" }, { value: "fixed", label: "Fixed date" }, { value: "automatic", label: "Automatic" }], set.lock.mode)}</select>
          <input class="ck-input ck-mt" type="date" data-set="lockDate" value="${set.lock.date}">${saveBtn("lock")}</div>`;
      } else if (cur === "finances") {
        body = h`<div class="ck-card ck-pad">${nav(cur)}<label class="ck-check"><input type="checkbox" data-set="hist" ${set.finances.historicRates ? "checked" : ""}><span>Historic rates</span></label>${saveBtn("finances")}</div>`;
      } else {
        body = h`<div class="ck-card ck-pad">${nav(cur)}
          <label class="ck-check ck-block"><input type="checkbox" data-set="tsOn" ${set.timesheet.enabled ? "checked" : ""}><span>Enable Timesheet page</span></label>
          <label class="ck-check ck-block"><input type="checkbox" data-set="billable" ${set.general.defaultBillable ? "checked" : ""}><span>Default billable</span></label>
          <div class="ck-field"><label class="ck-label">Week start</label><select class="ck-input" data-set="weekStart">${TS.ui.options([{ value: "1", label: "Monday" }, { value: "0", label: "Sunday" }], String(set.general.weekStart))}</select></div>
          <div class="ck-field"><label class="ck-label">Time zone for entries</label><select class="ck-input" data-set="tzMode">${TS.ui.options([{ value: "original", label: "Show original time (entry time zone)" }, { value: "viewer", label: "Show in my time zone" }], set.general.timeDataDisplay || "original")}</select></div>
          <div class="ck-field"><label class="ck-label">Organize time by — project label</label><input class="ck-input" data-set="orgProj" value="${set.general.organizeBy.project}" maxlength="40"></div>
          <div class="ck-field"><label class="ck-label">Organize time by — client label</label><input class="ck-input" data-set="orgClient" value="${set.general.organizeBy.client}" maxlength="40"></div>
          ${saveBtn("general")}</div>`;
      }
      return h`${U.pageHead("Workspace settings")}${body}`;
    },
  };
})();