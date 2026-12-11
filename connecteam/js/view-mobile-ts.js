/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: mobile Timesheets (period, days, entries, confirm hours, send for approval) and My requests.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var A = CT.act;
  var M = CT.mobile;

  var USER_VISIBLE = { conflict: "conflicts", breakMissed: "breaks", breakLate: "breaks", breakShort: "breaks", breakOutside: "breaks", breakWaived: "breaks", autoClockOut: "autoClockOut", missingRate: "missingRate" };
  CT.userVisibleIssues = function (uid, from, to) {
    var vis = CT.cfgOf(uid).issues.userVisible;
    return C.issues(uid, from, to).filter(function (i) { return USER_VISIBLE[i.type] && vis[USER_VISIBLE[i.type]]; });
  };
  function periodFor(uid) {
    var clock = CT.clockOf(uid);
    var start = CT.V.mPeriod || C.period(clock.id, CT.today()).start;
    return C.period(clock.id, start);
  }
  function statusOf(uid, p) {
    var clock = CT.clockOf(uid);
    var a = C.approval(uid, p.start);
    if (a.exportedAt) return { label: "Exported", tone: "gray" };
    if (a.approvedAt) return { label: "Approved", tone: "green" };
    if (a.submittedAt) return { label: "Submitted", tone: "blue" };
    if (C.isClosed(clock.id, p.start)) return { label: "Closed", tone: "gray" };
    return { label: "Open", tone: "amber" };
  }

  M.timesheets = function () {
    var me = CT.me();
    var clock = CT.clockOf(me.id);
    var cfg = CT.cfgOf(me.id);
    if (!clock) return h`${M.head("Timesheets", { back: "#/m/home" })}<div class="ct-m-pad">${CT.empty("clipboard", "No timesheet", "You aren't on a time clock yet.")}</div>`;
    if (!cfg.tracking.timesheetAccess) return h`${M.head("Timesheets", { back: "#/m/clock" })}<div class="ct-m-pad">${CT.empty("lock", "Timesheets are hidden", "Your admins turned off timesheet access for this time clock.")}</div>`;
    var today = CT.today();
    var p = periodFor(me.id);
    var upto = p.end > today ? today : p.end;
    var ts = C.timesheet(me.id, p.start, p.end);
    var st = statusOf(me.id, p);
    var a = C.approval(me.id, p.start);
    var closed = C.isClosed(clock.id, p.start);
    var issues = CT.userVisibleIssues(me.id, p.start, p.end);
    var days = ts.days.filter(function (d) { return d.date <= today && (d.entries.length || d.timeOff.approved.length || d.timeOff.pending.length || d.date === today || d.holiday); }).reverse();
    var showPay = CT.canSeePay(me.id);
    var canSubmit = A.canSubmit(me.id);
    var t = ts.totals;
    var currentP = p.start === C.period(clock.id, today).start;
    var canEdit = !closed && !a.approvedAt;
    var back = CT.timesheetsOnly(me.id) ? "#/m/home" : "#/m/clock";
    return h`${M.head("Timesheets", { back: back })}<div class="ct-m-pad ct-m-ts" data-testid="m-timesheets">
      <p class="ct-m-muted" data-testid="tz-label">${CT.tzLabel()} (${CT.S().company.timezone})</p>
      <div class="ct-m-period"><button type="button" class="ct-ib" data-a="mPeriod" data-dir="-1" aria-label="Previous pay period">${CT.i("chevL", 18)}</button><div><strong data-testid="m-period-label">${C.periodLabel(p)}</strong><small>${currentP ? "Current pay period" : "Pay period"}</small></div><button type="button" class="ct-ib" data-a="mPeriod" data-dir="1" aria-label="Next pay period" ${p.end >= C.period(clock.id, today).end ? "disabled" : ""}>${CT.i("chevR", 18)}</button></div>
      <div class="ct-m-tiles"><div class="ct-m-t"><small>Total hours</small><strong data-testid="m-ts-total">${CT.hrs(t.paidMin, "hm")}</strong></div><div class="ct-m-t"><small>Overtime</small><strong>${CT.hrs(t.otMin, "hm")}</strong></div><div class="ct-m-t"><small>Time off</small><strong>${CT.hrs(t.ptoPaidMin, "hm")}</strong></div>${showPay ? h`<div class="ct-m-t"><small>Total pay</small><strong>${CT.money(t.pay)}</strong></div>` : ""}</div>
      ${canSubmit ? h`<div class="ct-m-status is-${st.tone}" data-testid="m-ts-status"><span>${CT.i(st.label === "Open" ? "clock" : "checkCircle", 16)}</span><strong>${st.label}</strong><small>${a.approvedAt ? "Approved " + D.fmt(a.approvedAt, "MMM D") : a.submittedAt ? "Sent " + D.fmt(a.submittedAt, "MMM D, h:mm A") + ". Waiting for approval." : closed ? "This pay period is closed." : "Review your hours, then send them for approval."}</small></div>` : ""}
      ${issues.length ? h`<section class="ct-m-card ct-m-issues" data-testid="m-issues"><h2>${CT.i("alert", 16)} ${CT.plural(issues.length, "issue")} to review</h2>${issues.slice(0, 5).map(function (i) { return h`<p><strong>${D.fmt(i.date, "ddd MMM D")}</strong> ${i.text}</p>`; })}</section>` : ""}
      <div class="ct-m-btnrow">${canEdit && cfg.tracking.userAdd ? h`<button type="button" class="ct-m-chipbtn is-primary" data-a="mAddEntry" data-type="shift" data-testid="m-add-shift">${CT.i("plus", 14)} Add shift</button><button type="button" class="ct-m-chipbtn" data-a="mAddEntry" data-type="break" data-testid="m-add-break">${CT.i("plus", 14)} Add break</button>` : ""}</div>
      ${days.length ? days.map(function (d) { return dayCard(d, me.id, canEdit, cfg); }) : CT.empty("clipboard", "No hours yet", "Hours you track in this pay period show up here.")}
      ${canSubmit && !a.submittedAt && !a.approvedAt && !closed ? h`<div class="ct-m-sticky"><button type="button" class="ct-m-cta" data-a="mSubmit" data-testid="m-submit">Send for Approval</button></div>` : ""}</div>`;
  };
  function dayCard(d, uid, canEdit, cfg) {
    var locked = d.lock.locked;
    var entries = d.entries.filter(function (e) { return e.type === "shift" || e.type === "break"; });
    var editable = canEdit && !locked && cfg.tracking.userEdit;
    return h`<section class="ct-m-card ct-m-day" data-date="${d.date}"><div class="ct-m-dayh"><strong>${D.fmt(d.date, "ddd, MMM D")}</strong>${locked ? h`<span class="ct-m-lock" title="Locked by your admins">${CT.i("lock", 13)} Locked</span>` : ""}<span class="ct-m-dayt">${CT.hrs(d.day.net, "hm")}</span></div>
      ${d.holiday ? h`<p class="ct-m-muted">${CT.i("star", 12)} ${d.holiday}</p>` : ""}
      ${entries.map(function (e) {
        var x = C.eff(e);
        var mins = x.end ? D.diffMin(x.start, x.end) : D.diffMin(x.start, CT.now());
        var br = e.type === "break";
        return h`<div class="ct-m-entry ${br ? "is-break" : ""}" data-eid="${e.id}"><div class="ct-m-entry-m"><strong>${br ? (C.breakRule(e.breakId) || { name: "Break" }).name + (C.breakRule(e.breakId) && !C.breakRule(e.breakId).paid ? " (unpaid)" : "") : CT.jobName(e.jobId, e.subJobId)}</strong><small>${D.fmtTime(x.start)} \u2013 ${x.end ? D.fmtTime(x.end) : "running"}${e.pendingReq ? " \u00b7 Pending approval" : ""}${e.modFrom ? " \u00b7 Edited" : ""}</small>${e.employeeNote ? h`<small class="ct-m-note">${e.employeeNote}</small>` : ""}</div><span class="ct-m-entry-h">${CT.hrs(mins, "hm")}</span>${editable && e.end ? h`<span class="ct-m-entry-a"><button type="button" class="ct-ib" data-a="mEditEntry" data-eid="${e.id}" aria-label="Edit entry">${CT.i("pen", 15)}</button><button type="button" class="ct-ib" data-a="mDelEntry" data-eid="${e.id}" aria-label="Delete entry">${CT.i("trash", 15)}</button></span>` : ""}</div>`;
      })}
      ${d.timeOff.approved.map(function (t) { return h`<div class="ct-m-entry is-off"><div class="ct-m-entry-m"><strong>${t.policy ? t.policy.name : "Time off"}</strong><small>Approved time off</small></div><span class="ct-m-entry-h">${CT.hrs(t.minutes, "hm")}</span></div>`; })}
      ${d.timeOff.pending.map(function (t) { return h`<div class="ct-m-entry is-off"><div class="ct-m-entry-m"><strong>${t.policy ? t.policy.name : "Time off"}</strong><small>Pending approval</small></div></div>`; })}
      ${!entries.length && !d.timeOff.approved.length && !d.holiday ? h`<p class="ct-m-muted">No time tracked.</p>` : ""}
      ${canEdit && !locked && cfg.tracking.userAdd ? h`<button type="button" class="ct-m-link" data-a="mAddEntry" data-type="shift" data-date="${d.date}">${CT.i("plus", 12)} Add time on this day</button>` : ""}</section>`;
  }
  CT.on("mPeriod", function (el) {
    var me = CT.meId();
    var clock = CT.clockOf(me);
    var p = periodFor(me);
    var dir = +el.getAttribute("data-dir");
    var n = dir < 0 ? C.period(clock.id, D.addDays(p.start, -1)) : C.period(clock.id, D.addDays(p.end, 1));
    CT.V.mPeriod = n.start;
    CT.scheduleRender();
  });
  CT.on("mAddEntry", function (el) {
    CT.entryForm({ uid: CT.meId(), type: el.getAttribute("data-type") || "shift", date: el.getAttribute("data-date") || CT.today() });
  });
  CT.on("mEditEntry", function (el) { var e = C.entryById(el.getAttribute("data-eid")); if (e) CT.entryForm({ uid: e.userId, entry: e }); });
  CT.on("mDelEntry", function (el) { CT.deleteEntryFlow(el.getAttribute("data-eid")); });
  CT.on("mSubmit", function () {
    var me = CT.meId();
    var clock = CT.clockOf(me);
    var p = periodFor(me);
    if (C.running(me)) { CT.err("End your shift before you send your timesheet."); return; }
    var ts = C.timesheet(me, p.start, p.end);
    var open = CT.userVisibleIssues(me, p.start, p.end).filter(function (i) { return !i.ignored; });
    var early = p.end > CT.today();
    CT.form({
      title: "Confirm Hours",
      size: "sm",
      intro: h`<span class="ct-info-s">${CT.i("clock", 14)} ${C.periodLabel(p)}: <strong>${CT.hrs(ts.totals.paidMin, "hm")}</strong> hours${ts.totals.otMin ? " including " + CT.hrs(ts.totals.otMin, "hm") + " overtime" : ""}.${early ? " This pay period isn't over yet." : ""}${open.length ? " " + CT.plural(open.length, "issue") + " still to review." : ""}</span>`,
      fields: [{ name: "ok", type: "checkbox", label: "I confirm these hours are correct.", required: true }],
      submitLabel: "Send for Approval",
      onSubmit: function (v) {
        if (!v.ok) return { ok: "Confirm your hours to continue." };
        var r = A.submit(me, p.start, me);
        if (!r.ok) return r.error;
        CT.toast("Timesheet sent for approval.");
        if (r.warn) CT.toast(r.warn, "info");
        return true;
      },
    });
  });

  /* ---------------- My requests ---------------- */
  M.requests = function () {
    var me = CT.me();
    var S = CT.S();
    var tab = CT.V.mReqTab || "pending";
    var clockReq = S.requests.filter(function (r) { return r.userId === me.id; }).map(function (r) {
      return { kind: "Time clock", id: r.id, at: r.createdAt, status: r.status, text: (r.type === "edit" && r.payload && r.payload.delete ? "Delete entry" : r.type === "edit" ? "Edit entry" : r.type === "fence" ? "Outside geofence" : r.type === "break" ? "Add break" : "Add shift") + ": " + CT.requestSummary(r), note: r.note, reason: r.declineReason, cancel: "mCancelReq" };
    });
    var toReq = S.toRequests.filter(function (r) { return r.userId === me.id; }).map(function (r) {
      var pol = CT.policy(r.policyId);
      return { kind: "Time off", id: r.id, at: r.createdAt, status: r.status, text: pol.name + ": " + D.fmt(r.from, "MMM D") + (r.to !== r.from ? " \u2013 " + D.fmt(r.to, "MMM D") : ""), note: r.note, reason: r.declineReason, cancel: "mCancelTo" };
    });
    var rp = S.replacements.filter(function (r) { return r.fromUserId === me.id; }).map(function (r) {
      var s = CT.shift(r.shiftId);
      return { kind: "Shift " + r.kind, id: r.id, at: r.createdAt, status: r.status.indexOf("pending") === 0 ? "pending" : r.status, text: (s ? D.fmt(s.date, "ddd MMM D") + " " + (s.title || "shift") : "Shift") + (r.toUserId ? " with " + CT.firstName(r.toUserId) : ""), note: r.note, reason: r.reason, cancel: "mCancelRepl", sub: r.status === "pending_peer" ? "Waiting for " + CT.firstName(r.toUserId) : r.status === "pending_admin" ? "Waiting for your manager" : "" };
    });
    var all = clockReq.concat(toReq, rp).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var list = all.filter(function (r) { return tab === "pending" ? r.status === "pending" : r.status !== "pending"; });
    return h`${M.head("My requests", { back: "#/m/clock" })}<div class="ct-m-pad" data-testid="m-requests">
      <div class="ct-m-seg" role="tablist">${[["pending", "Pending"], ["history", "History"]].map(function (t) { return h`<button type="button" role="tab" class="${tab === t[0] ? "is-active" : ""}" aria-selected="${tab === t[0]}" data-a="mReqTab" data-tab="${t[0]}">${t[1]}${t[0] === "pending" ? " (" + all.filter(function (r) { return r.status === "pending"; }).length + ")" : ""}</button>`; })}</div>
      ${list.length ? list.map(function (r) {
        return h`<section class="ct-m-card ct-m-req" data-testid="m-req"><div class="ct-m-reqh"><strong>${r.kind}</strong><span class="ct-pill ${r.status === "approved" ? "ct-pill-green" : r.status === "declined" || r.status === "declined_peer" ? "ct-pill-red" : r.status === "pending" ? "ct-pill-amber" : ""}">${r.status === "declined_peer" ? "Declined" : r.status.charAt(0).toUpperCase() + r.status.slice(1)}</span></div><p>${r.text}</p>${r.sub ? h`<small class="ct-m-muted">${r.sub}</small>` : ""}${r.note ? h`<small class="ct-m-muted">Note: ${r.note}</small>` : ""}${r.reason ? h`<small class="ct-m-reason">Reason: ${r.reason}</small>` : ""}<small class="ct-m-muted">${D.fmt(r.at, "MMM D, h:mm A")}</small>${r.status === "pending" ? h`<button type="button" class="ct-m-chipbtn" data-a="${r.cancel}" data-id="${r.id}">Cancel request</button>` : ""}</section>`;
      }) : CT.empty("inbox", tab === "pending" ? "Nothing pending" : "No history yet", tab === "pending" ? "Requests you send to your admins show up here." : "Approved and declined requests show up here.")}</div>`;
  };
  CT.on("mReqTab", function (el) { CT.V.mReqTab = el.getAttribute("data-tab"); CT.scheduleRender(); });
  function cancelFlow(el, fn, label) {
    var id = el.getAttribute("data-id");
    CT.ask({ title: "Cancel this " + label + "?", message: "Your admins won't see it anymore.", confirmLabel: "Cancel request", cancelLabel: "Keep it", danger: true }).then(function (y) {
      if (!y) return;
      var r = fn(id, CT.meId());
      if (!r.ok) CT.err(r.error); else CT.toast("Request cancelled.");
    });
  }
  CT.on("mCancelReq", function (el) { cancelFlow(el, A.cancelRequest, "request"); });
  CT.on("mCancelTo", function (el) { cancelFlow(el, A.cancelTimeOff, "time off request"); });
  CT.on("mCancelRepl", function (el) { cancelFlow(el, A.cancelReplacement, "shift request"); });
})();
