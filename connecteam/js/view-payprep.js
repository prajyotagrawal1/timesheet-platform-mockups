/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: Time Clock > Payroll Prep (checklist before exporting payroll, Review all stepper,
 * user payroll progression, totals, Export to payroll).
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var A = CT.act;
  var W = CT.w;
  var K = CT.K;

  function pv(clockId) {
    CT.V.prep = CT.V.prep || {};
    return (CT.V.prep[clockId] = CT.V.prep[clockId] || { open: "", q: "", state: "" });
  }
  var SECTIONS = [
    { id: "missing", title: "Missing information", sub: "Users without a worker type, pay type, overtime eligibility or pay rate" },
    { id: "pending", title: "Pending requests", sub: "Shift and break requests waiting for an admin" },
    { id: "didntSubmit", title: "Users who didn't submit their timesheet", sub: "Employees have to send hours for approval" },
    { id: "issues", title: "Timesheet issues", sub: "Missed breaks, auto clock outs, conflicts and more" },
    { id: "waiting", title: "Timesheets waiting for approval", sub: "Submitted by employees, not yet approved" },
    { id: "hired", title: "Hired and terminated users", sub: "Check final pay and prorated hours" },
  ];

  CT.payrollPrep = function (clock, route) {
    var s = pv(clock.id);
    var period = CT.curPeriod(clock.id);
    var cfg = CT.cfg(clock.id);
    var me = CT.meId();
    if (!CT.can("approveTimesheets", { actor: me, clockId: clock.id }) && !CT.can("exportTimesheets", { actor: me, clockId: clock.id }) && !CT.isOwner(me)) return h`<div class="ct-pad">${CT.noAccess("Payroll Prep")}</div>`;
    var prep = C.prep(clock.id, period);
    var approvalOn = cfg.payroll.approvalOn && CT.plan.has("tsApproval");
    var paydate = C.payDate(clock.id, period);
    var daysTo = paydate ? D.diffDays(CT.today(), paydate) : null;
    var counts = { missing: prep.missing.length, pending: prep.pending.length, didntSubmit: approvalOn && cfg.payroll.requireSubmit ? prep.didntSubmit.length : 0, issues: CT.plan.has("tsIssues") ? prep.issues.length : 0, waiting: approvalOn ? prep.waiting.length : 0, hired: prep.hired.length };
    var open = Object.keys(counts).filter(function (k) { return counts[k] > 0; });
    var provider = K.PAYROLL_PROVIDERS.filter(function (p) { return CT.S().payrollInt[p.id] && CT.S().payrollInt[p.id].connected; })[0];
    var showPay = CT.canSeePay();
    var prog = prep.progression.filter(function (r) { return (!s.q || CT.userName(r.uid).toLowerCase().indexOf(s.q.toLowerCase()) !== -1) && (!s.state || r.state === s.state); });
    var states = ["Open", "Submitted", "Approved", "Exported"];
    var total = prep.progression.length || 1;
    var sc = {};
    states.forEach(function (x) { sc[x] = prep.progression.filter(function (r) { return r.state === x; }).length; });
    var head = h`<div class="ct-toolbar">${CT.periodButton(clock, period)}${daysTo != null ? h`<span class="ct-paydate" data-testid="payday">${CT.i("dollar", 14)} ${daysTo > 0 ? daysTo + " days until payday" : daysTo === 0 ? "Payday is today" : "Payday was " + -daysTo + " days ago"} <small>(${D.fmt(paydate, "ddd MMM D")})</small></span>` : ""}<span class="ct-sp"></span>${W.search("prepQ-" + clock.id, s.q, "Search users")}
      ${open.length ? W.btn("Review all", "prepReviewAll", { attrs: 'data-clock="' + clock.id + '"', icon: "list" }) : ""}${W.btn(provider ? "Export to payroll" : "Export", provider ? "prepExport" : "exportMenu", { primary: true, icon: "download", attrs: 'data-clock="' + clock.id + '"' })}</div>`;
    var panel = h`<section class="ct-card ct-prepcard" aria-label="Before exporting payroll"><div class="ct-card-h"><h3>Before exporting payroll</h3>${open.length ? CT.badge(open.length + " to review", "amber") : CT.badge("All clear", "green")}</div>
      <ul class="ct-prep">${SECTIONS.map(function (sec) {
        var n = counts[sec.id];
        var disabled = (sec.id === "didntSubmit" && !(approvalOn && cfg.payroll.requireSubmit)) || (sec.id === "waiting" && !approvalOn) || (sec.id === "issues" && !CT.plan.has("tsIssues"));
        var isOpen = s.open === sec.id && n > 0;
        return h`<li class="ct-prep-i ${n ? "has-items" : "is-ok"} ${disabled ? "is-off" : ""}" data-testid="prep-${sec.id}"><button type="button" class="ct-prep-h" data-a="prepToggle" data-clock="${clock.id}" data-sec="${sec.id}" aria-expanded="${isOpen ? "true" : "false"}" ${n ? "" : TS.raw("disabled")}><span class="ct-prep-ic">${n ? CT.i("alertCircle", 18) : CT.i("checkCircle", 18)}</span><span class="ct-prep-t"><strong>${sec.title}</strong><small>${disabled ? "Turned off for this time clock" : sec.sub}</small></span><span class="ct-prep-n">${disabled ? "" : n ? n : "0"}</span>${n ? CT.i(isOpen ? "chevU" : "chevD", 15) : ""}</button>${isOpen ? h`<div class="ct-prep-b">${sectionBody(sec.id, clock, period, prep)}</div>` : ""}</li>`;
      })}</ul></section>`;
    var progress = h`<section class="ct-card" aria-label="User payroll progression"><div class="ct-card-h"><h3>User payroll progression</h3><span class="ct-hint">${C.periodLabel(period)}</span></div>
      <div class="ct-stackbar" role="img" aria-label="${states.map(function (x) { return x + " " + sc[x]; }).join(", ")}">${states.map(function (x) { return sc[x] ? h`<i class="ct-sb-${x.toLowerCase()}" style="width:${(sc[x] / total) * 100}%" title="${x}: ${sc[x]}"></i>` : ""; })}</div>
      <div class="ct-seg ct-seg-w" role="group" aria-label="Filter by status"><button type="button" class="${!s.state ? "is-on" : ""}" data-a="prepState" data-clock="${clock.id}" data-v="">All ${prep.progression.length}</button>${states.map(function (x) { return h`<button type="button" class="${s.state === x ? "is-on" : ""}" data-a="prepState" data-clock="${clock.id}" data-v="${x}">${x} ${sc[x]}</button>`; })}</div>
      <table class="ct-table ct-table-s" data-testid="progression"><thead><tr><th>User</th><th>Status</th><th class="ct-r">Paid hours</th>${showPay ? h`<th class="ct-r">Total pay</th>` : ""}<th></th></tr></thead><tbody>${prog.map(function (r) {
        var u = CT.user(r.uid);
        return h`<tr><td><a class="ct-person-link" href="#/timeclock/${clock.id}/timesheets/${u.id}">${W.avatarName(u)}</a></td><td><span class="ct-pill ${r.state === "Approved" ? "ct-pill-green" : r.state === "Submitted" ? "ct-pill-blue" : r.state === "Exported" ? "ct-pill-purple" : ""}">${r.state}</span></td><td class="ct-r ct-num">${CT.hrs(r.hours)}</td>${showPay ? h`<td class="ct-r ct-num">${CT.money(r.pay)}</td>` : ""}<td class="ct-r"><a class="ct-linkbtn" href="#/timeclock/${clock.id}/timesheets/${u.id}">Open timesheet</a></td></tr>`;
      })}${prog.length ? "" : h`<tr><td colspan="5">${CT.empty("users", "No users in this status", "")}</td></tr>`}</tbody></table></section>`;
    var tot = prep.totals;
    var tiles = h`<div class="ct-tiles"><div class="ct-tile"><span>Regular hours</span><strong>${CT.hrs(tot.regular)}</strong></div><div class="ct-tile"><span>Overtime hours</span><strong class="${tot.ot ? "ct-red" : ""}">${CT.hrs(tot.ot)}</strong></div><div class="ct-tile"><span>Paid time off</span><strong>${CT.hrs(tot.pto)}</strong></div><div class="ct-tile"><span>Total paid hours</span><strong>${CT.hrs(tot.paid)}</strong></div>${showPay ? h`<div class="ct-tile"><span>Total pay</span><strong>${CT.money(tot.pay)}</strong></div>` : ""}</div>`;
    return h`<div class="ct-pad">${head}${tiles}${panel}${progress}</div>`;
  };
  document.addEventListener("input", function (e) {
    var el = e.target;
    var fk = el && el.getAttribute && el.getAttribute("data-fk");
    if (fk && /^prepQ-/.test(fk)) { pv(fk.slice(6)).q = el.value; CT.scheduleRender(); }
  });

  function sectionBody(id, clock, period, prep) {
    if (id === "missing") return h`<table class="ct-table ct-table-s"><tbody>${prep.missing.map(function (m) { return h`<tr><td>${W.avatarName(CT.user(m.uid))}</td><td>${m.fields.map(function (f) { return CT.badge(f, "red"); })}</td><td class="ct-r"><button type="button" class="ts-btn" data-a="prepFixUser" data-uid="${m.uid}" data-fields="${m.fields.join(",")}">Fix</button></td></tr>`; })}</tbody></table>`;
    if (id === "pending") return h`<table class="ct-table ct-table-s"><tbody>${prep.pending.map(function (r) { return h`<tr><td>${W.avatarName(CT.user(r.userId))}</td><td>${r.type === "edit" ? "Shift edit" : r.type === "break" ? "Break" : r.type === "fence" ? "Outside geofence" : "Shift"} request<small class="ct-sub-l">${CT.requestSummary(r)}</small></td><td class="ct-r"><button type="button" class="ts-btn" data-a="prepReq" data-id="${r.id}" data-ok="0">Decline</button> <button type="button" class="ts-btn ts-btn-primary" data-a="prepReq" data-id="${r.id}" data-ok="1">Approve</button></td></tr>`; })}</tbody></table><button type="button" class="ct-linkbtn" data-a="openReqs" data-clock="${clock.id}">Review in Pending Requests</button>`;
    if (id === "didntSubmit") return h`<div class="ct-prep-act"><button type="button" class="ts-btn" data-a="prepRemind" data-clock="${clock.id}" data-kind="submit">${CT.i("bell", 14)} Remind all</button></div><table class="ct-table ct-table-s"><tbody>${prep.didntSubmit.map(function (r) { return h`<tr><td>${W.avatarName(CT.user(r.uid))}</td><td class="ct-r"><button type="button" class="ts-btn" data-a="prepRemindOne" data-uid="${r.uid}">Remind</button> <a class="ct-linkbtn" href="#/timeclock/${clock.id}/timesheets/${r.uid}">Open</a></td></tr>`; })}</tbody></table>`;
    if (id === "issues") {
      var groups = {};
      prep.issues.forEach(function (i) { (groups[i.type] = groups[i.type] || []).push(i); });
      return h`${Object.keys(groups).map(function (type) {
        var t = K.ISSUE_TYPES[type] || { label: type, tone: "gray" };
        var list = groups[type];
        return h`<div class="ct-prep-grp"><div class="ct-prep-grp-h">${CT.badge(t.label, t.tone)} <span>${list.length}</span>${list[0].ignorable ? h`<button type="button" class="ct-linkbtn" data-a="prepIgnoreGroup" data-type="${type}" data-clock="${clock.id}">Ignore all</button>` : ""}</div><ul class="ct-isslist">${list.slice(0, 12).map(function (i) { return h`<li><div class="ct-isslist-t"><strong>${CT.userName(i.uid)} \u00b7 ${D.fmt(i.date, "ddd MMM D")}</strong><span>${i.text}</span></div><div class="ct-isslist-a"><a class="ts-btn" href="#/timeclock/${clock.id}/timesheets/${i.uid}?issues=1">Fix</a>${i.ignorable ? h`<button type="button" class="ct-linkbtn" data-a="prepIgnore" data-key="${i.key}" data-uid="${i.uid}">Ignore Issue</button>` : ""}</div></li>`; })}</ul>${list.length > 12 ? h`<p class="ct-hint">+${list.length - 12} more. Open each timesheet to review.</p>` : ""}</div>`;
      })}`;
    }
    if (id === "waiting") {
      var byAp = {};
      prep.waiting.forEach(function (w) { (byAp[w.approver] = byAp[w.approver] || []).push(w); });
      return h`<div class="ct-prep-act"><button type="button" class="ts-btn ts-btn-primary" data-a="prepApproveAll" data-clock="${clock.id}">Approve all (${prep.waiting.length})</button><button type="button" class="ts-btn" data-a="prepRemind" data-clock="${clock.id}" data-kind="approvers">${CT.i("bell", 14)} Remind all approvers</button></div>${Object.keys(byAp).map(function (ap) { return h`<div class="ct-prep-grp"><div class="ct-prep-grp-h"><strong>Approver: ${CT.userName(ap)}</strong> <span>${byAp[ap].length}</span><button type="button" class="ct-linkbtn" data-a="prepRemindOne" data-uid="${ap}" data-kind="approver">Remind</button></div><table class="ct-table ct-table-s"><tbody>${byAp[ap].map(function (w) { return h`<tr><td>${W.avatarName(CT.user(w.uid))}</td><td class="ct-r"><a class="ct-linkbtn" href="#/timeclock/${clock.id}/timesheets/${w.uid}">Open</a> <button type="button" class="ts-btn" data-a="prepApprove" data-uid="${w.uid}">Approve</button></td></tr>`; })}</tbody></table></div>`; })}`;
    }
    return h`<table class="ct-table ct-table-s"><tbody>${prep.hired.map(function (x) { return h`<tr><td>${W.avatarName(CT.user(x.uid))}</td><td>${CT.badge(x.kind, x.kind === "Hired" ? "green" : "gray")} ${D.fmt(x.date, "ddd MMM D, YYYY")}</td><td class="ct-r"><a class="ct-linkbtn" href="#/timeclock/${clock.id}/timesheets/${x.uid}">Review timesheet</a></td></tr>`; })}</tbody></table>`;
  }

  CT.on("prepToggle", function (el) { var s = pv(el.getAttribute("data-clock")); var id = el.getAttribute("data-sec"); s.open = s.open === id ? "" : id; CT.scheduleRender(); });
  CT.on("prepState", function (el) { pv(el.getAttribute("data-clock")).state = el.getAttribute("data-v"); CT.scheduleRender(); });
  CT.on("prepFixUser", function (el) { CT.userEditModal(el.getAttribute("data-uid"), (el.getAttribute("data-fields") || "").split(",")); });
  CT.on("prepReq", function (el) {
    var id = el.getAttribute("data-id");
    if (el.getAttribute("data-ok") === "1") { var r = A.decide(id, true); if (!r.ok) CT.err(r.error); else CT.toast("Request approved."); return; }
    CT.form({ title: "Decline request", fields: [{ name: "reason", label: "Reason (shown to the employee)", type: "textarea", required: true }], submitLabel: "Decline request", danger: true, onSubmit: function (v) { var r2 = A.decide(id, false, { reason: v.reason }); if (!r2.ok) return r2.error; CT.toast("Request declined."); return true; } });
  });
  CT.on("prepRemind", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var period = CT.curPeriod(clock.id);
    var prep = C.prep(clock.id, period);
    var kind = el.getAttribute("data-kind");
    var uids = kind === "submit" ? prep.didntSubmit.map(function (r) { return r.uid; }) : prep.waiting.map(function (w) { return w.approver; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    var r = A.remind(uids, kind === "submit" ? "Please submit your timesheet for " + C.periodLabel(period) + "." : "Timesheets are waiting for your approval for " + C.periodLabel(period) + ".");
    CT.toast("Reminder sent to " + CT.plural(r.count, "person", "people") + ".");
  });
  CT.on("prepRemindOne", function (el) {
    var uid = el.getAttribute("data-uid");
    var approver = el.getAttribute("data-kind") === "approver";
    A.remind([uid], approver ? "Timesheets are waiting for your approval." : "Please submit your timesheet.");
    CT.toast("Reminder sent to " + CT.userName(uid) + ".");
  });
  CT.on("prepIgnore", function (el) {
    var key = el.getAttribute("data-key");
    var uid = el.getAttribute("data-uid");
    var clock = CT.clockOf(uid);
    var p = CT.curPeriod(clock.id);
    var iss = C.issues(uid, p.start, p.end).filter(function (i) { return i.key === key; })[0];
    if (!iss) return;
    var r = A.ignoreIssue(iss, true, CT.meId());
    if (!r.ok) CT.err(r.error); else CT.toast("Issue ignored.");
  });
  CT.on("prepIgnoreGroup", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var p = CT.curPeriod(clock.id);
    var list = C.prep(clock.id, p).issues.filter(function (i) { return i.type === el.getAttribute("data-type"); });
    var r = A.ignoreMany(list, CT.meId());
    if (!r.ok) CT.err(r.error); else CT.toast("Ignored " + CT.plural(r.count, "issue") + ".");
  });
  CT.on("prepApprove", function (el) { CT.approveFlow([el.getAttribute("data-uid")], CT.curPeriod(CT.clockOf(el.getAttribute("data-uid")).id)); });
  CT.on("prepApproveAll", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var p = CT.curPeriod(clock.id);
    CT.approveFlow(C.prep(clock.id, p).waiting.map(function (w) { return w.uid; }), p);
  });
  CT.on("prepExport", function (el) { var clock = CT.clock(el.getAttribute("data-clock")); CT.payrollExportFlow(clock, CT.curPeriod(clock.id)); });
  CT.on("prepReviewAll", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var period = CT.curPeriod(clock.id);
    var steps = [];
    var idx = 0;
    var hd = CT.layer({ title: "Review all", size: "lg", body: '<div class="ct-review" data-testid="review-all"></div>', actions: [{ label: "Back", id: "back", onClick: function () { if (idx > 0) { idx -= 1; draw(); } return false; } }, { label: "Next", id: "next", primary: true, onClick: function () { if (idx < steps.length - 1) { idx += 1; draw(); return false; } return true; } }] });
    function draw() {
      var cfg = CT.cfg(clock.id);
      var prep = C.prep(clock.id, period);
      var approvalOn = cfg.payroll.approvalOn && CT.plan.has("tsApproval");
      var all = SECTIONS.filter(function (sec) { var n = { missing: prep.missing, pending: prep.pending, didntSubmit: approvalOn && cfg.payroll.requireSubmit ? prep.didntSubmit : [], issues: CT.plan.has("tsIssues") ? prep.issues : [], waiting: approvalOn ? prep.waiting : [], hired: prep.hired }[sec.id]; return n.length > 0; });
      steps = all;
      if (!steps.length) { hd.body.querySelector(".ct-review").innerHTML = h`${CT.empty("checkCircle", "Everything is reviewed", "You're ready to export payroll.")}`.toString(); hd.el.querySelector('[data-modal-action="next"]').textContent = "Done"; return; }
      if (idx >= steps.length) idx = steps.length - 1;
      var sec = steps[idx];
      hd.body.querySelector(".ct-review").innerHTML = h`<p class="ct-hint">Step ${idx + 1} of ${steps.length}</p><h3>${sec.title}</h3><p>${sec.sub}</p>${TS.raw(sectionBody(sec.id, clock, period, prep).toString())}`.toString();
      hd.el.querySelector('[data-modal-action="next"]').textContent = idx === steps.length - 1 ? "Finish" : "Next";
      hd.el.querySelector('[data-modal-action="back"]').disabled = idx === 0;
    }
    var unsub = CT.store.subscribe(function () { if (document.body.contains(hd.el)) draw(); else if (unsub) unsub(); });
    draw();
  });
})();
