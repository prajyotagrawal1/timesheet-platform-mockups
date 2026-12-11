/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: practitioner and payroll administrator workflows. Prepare for Payroll wizard, pay cycle statuses and Move to
 * Next Period, projected payroll reconciliation, payroll adjustments, the Payroll Cycle (Start / Paydata / Verify Input /
 * Preview / Process) and the Run-style guided close. Also Employee Directory, Org Chart and Resources. */
(function (root) {
  "use strict";
  var ADP = root.ADP;
  var D = TS.d;
  var E = ADP.eng;
  var A = ADP.act;
  var UI = ADP.ui;
  var h = UI.h;
  var raw = UI.raw;
  var V = ADP.V;
  var R = ADP.route;
  var views = (ADP.views = ADP.views || {});
  function S() { return ADP.st(); }
  function today() { return TS.clock.today(); }
  function uid() { return S().session.userId; }
  function prepPeriods() { return S().periods.filter(function (p) { return p.status !== "Closed"; }); }

  /* ---------------- Prepare for Payroll ---------------- */
  function prepPid() { var q = UI.q(); var pid = q.period || V.prepPid; if (!pid || !E.period(pid)) pid = E.curPeriod().id; V.prepPid = pid; return pid; }
  R("/prepare", {
    title: "Prepare for Payroll", roles: ["Practitioner"], cap: "prepare.payroll", crumb: ["Time", "Time & Attendance", "Prepare for Payroll"],
    help: "Start Preparation checks for missing time pairs and approvals, then create the payroll export file and finish. The pay cycle becomes Locked.",
    render: function () {
      var s = S();
      var pid = prepPid();
      var per = E.period(pid);
      var prep = V.prep && V.prep.pid === pid ? V.prep : null;
      var batch = s.payroll.batches.filter(function (b) { return b.periodId === pid && b.status !== "Voided"; })[0];
      var locked = per.status === "Locked" || per.status === "Move Failed";
      var closed = per.status === "Closed" || per.status === "Move Pending";
      var chk = prep && prep.started ? A.prepareChecks(pid) : null;
      var reportsOk = per.prepReports && per.prepReports.exception && per.prepReports.detail;
      var step = function (n, title, done, cur, body) { return h`<div class="adp-step ${done ? "done" : cur ? "cur" : ""}"><span class="n">${done ? UI.icon("check", 15) : n}</span><div class="b"><b>${title}</b>${body}</div></div>`; };
      return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">Prepare for Payroll</h1><div class="adp-pp"><label class="adp-lbl" for="prep-per">Pay period</label><select id="prep-per" class="adp-sel" data-chg="prep-per" aria-label="Pay period">${UI.opts(S().periods.slice().reverse().map(function (p) { return { value: p.id, label: UI.periodLabel(p) + " (" + p.status + ")" }; }), pid)}</select>${UI.status(per.status)}</div></div>
        ${per.status === "Open" && today() < per.end ? UI.callout("warn", "This pay period has not ended (ends " + D.fmt(per.end, "dddd MMM D") + "). You can prepare early; time recorded afterwards needs the cycle unlocked.") : ""}
        ${closed ? UI.callout("info", "This pay cycle is " + per.status + ". Nothing more to prepare.") : ""}
        ${per.status === "Move Failed" ? UI.callout("err", per.failReason || "The move to the next period failed.") : ""}
        <div class="adp-card"><div class="adp-card-b">
          ${step(1, "Start Preparation", !!(prep && prep.started) || locked || closed, !closed && !locked && !(prep && prep.started), h`<p class="adp-muted">Checks for missing time pairs, missing approvals, unprocessed time pairs and payroll reconciliation errors.</p>${!closed && !locked ? UI.btn(prep && prep.started ? "Run checks again" : "Start Preparation", "pp-start", { cls: "primary", id: "btn-start-prep" }) : ""}`)}
          ${chk ? h`<div class="adp-checks">${chk.items.map(function (i) { return h`<div class="adp-chk-item ${i.count ? "bad" : "ok"}"><div class="adp-chk-h">${i.count ? UI.icon(i.severity === "error" ? "warn" : "info", 18) : UI.icon("ok", 18)}<b>${i.title}</b> ${i.count ? UI.badge(i.count + (i.severity === "error" ? " to fix" : " to review"), i.severity === "error" ? "red" : "amber") : UI.badge("OK", "green")}</div>${i.count ? h`<ul class="adp-small">${i.details.slice(0, 6).map(function (d) { return h`<li>${d}</li>`; })}${i.details.length > 6 ? h`<li>and ${i.details.length - 6} more</li>` : ""}</ul><p class="adp-small"><b>How to fix:</b> ${i.fix}</p><div>${i.link ? UI.nav("Go fix it", i.link, i.link === "/team/exceptions" ? { period: pid } : {}, "adp-btn sm") : ""}${i.action ? UI.btn("Process All", "pp-processall", { cls: "sm primary", data: { pid: pid } }) : ""}</div>` : ""}</div>`; })}<p class="${chk.blocking ? "adp-bad-t" : "adp-ok"}">${chk.blocking ? chk.blocking + " blocking item(s) must be resolved before you can create the export." : "No blocking items. You can create the payroll export."}</p></div>` : ""}
          ${step(2, "Review reports", !!reportsOk || locked || closed, !!(chk && !reportsOk && !locked), h`<p class="adp-muted">Run the Timecard Exception Report and the Payroll Detail Report before closing.</p>${!closed && !locked ? h`${UI.btn("Timecard Exception Report", "pp-report", { data: { r: "exception", id: "rpt-exceptions" } })} ${UI.btn("Payroll Detail Report", "pp-report", { data: { r: "detail", id: "rpt-payroll-detail" } })} ${per.prepReports && per.prepReports.exception ? UI.badge("Exception report viewed", "green") : ""} ${per.prepReports && per.prepReports.detail ? UI.badge("Payroll detail viewed", "green") : ""}` : ""}`)}
          ${step(3, "Create payroll export file", !!batch, !!(chk && !batch && !chk.blocking), h`<p class="adp-muted">Creates the earnings file (Co Code, File #, Earnings Code, Hours, Rate, FLSA week) for ADP Payroll. The file downloads to your computer.</p>${!closed && !locked ? h`<label class="adp-chk"><input type="checkbox" id="pp-proj" ${per.end > today() ? raw("checked") : ""} /> Pay on projected hours (for a period that has not ended; reconcile afterwards)</label><br />${UI.btn("Create Payroll Export File", "pp-export", { cls: "primary", id: "btn-create-export", disabled: !chk || chk.blocking > 0 || !reportsOk })}${!chk ? h` <span class="adp-hint">Run Start Preparation first.</span>` : !reportsOk ? h` <span class="adp-hint">View both reports first.</span>` : ""}` : ""}${batch ? h`<p>${UI.icon("ok", 15)} Batch <b>${batch.id}</b>: ${batch.rows} rows, ${batch.hours.toFixed(2)} hours (${batch.fileName}) ${batch.kind === "Projected" ? UI.badge("Projected", "blue") : ""} ${UI.btn("Download again", "pp-dl", { cls: "sm", data: { id: batch.id } })}</p>` : ""}`)}
          ${step(4, "Finished", locked || closed, !!(batch && !locked && !closed), h`<p class="adp-muted">Finishing locks the pay cycle so the file can be imported in Payroll.</p>${batch && !locked && !closed ? UI.btn("Finished", "pp-finish", { cls: "primary", id: "btn-finish-prep" }) : ""}${locked && !closed ? UI.callout("ok", h`<b>Preparation finished.</b> The pay cycle is ${per.status}. Next: payroll administrators import the hours in Process > Payroll > Payroll Cycle, then use Move to Next Period. ${UI.nav("Pay Cycles", "/time/cycles")}`) : ""}`)}
        </div></div>
        <div class="adp-grid g2">${UI.card("Sign-off preparation", h`<p class="adp-muted">Turn on to stop employees and managers editing while you finish. Practitioners can still edit.</p><label class="adp-chk"><input type="checkbox" data-chg="pp-prepsign" ${per.signOffPrep ? raw("checked") : ""} ${closed ? raw("disabled") : ""} /> Sign-off preparation active for this pay period</label>`)}
        ${locked ? UI.card("Locked pay cycle", h`<p class="adp-muted">While Locked, only users granted access can edit timecards. Unlocking voids the export file.</p><div class="adp-tile-f">${UI.btn("Unlock pay cycle", "pp-unlock", { disabled: !A.can("prepare.payroll") })}${UI.btn("Manage access to locked pay cycles", "pp-access", { disabled: !A.can("lockedAccess.grant") })}</div><p class="adp-hint">Granted: ${per.lockedAccess.length ? per.lockedAccess.map(E.name).join(", ") : "nobody"}</p>`) : ""}</div>
      </div>`;
    },
  });
  ADP.onChange("prep-per", function (el) { V.prepPid = el.value; V.prep = null; UI.go("/prepare", { period: el.value }); });
  ADP.on("pp-start", function () { V.prep = { pid: prepPid(), started: true }; var c = A.prepareChecks(V.prep.pid); TS.ui.toast(c.blocking ? c.blocking + " item(s) need attention." : "All checks passed.", { type: c.blocking ? "error" : "success" }); ADP.render(); });
  ADP.on("pp-processall", function (el) { UI.flash(A.processAll(el.getAttribute("data-pid"))); ADP.render(); });
  ADP.on("pp-report", function (el) {
    var pid = prepPid();
    var which = el.getAttribute("data-r");
    A.setPrepReports(pid, which);
    if (which === "exception") UI.go("/reports", { r: "rpt-exceptions", period: pid, run: "1", back: "prepare" });
    else UI.go("/reports", { r: "rpt-payroll-detail", period: pid, run: "1", back: "prepare" });
  });
  ADP.on("pp-export", function () {
    var pid = prepPid();
    var cb = document.getElementById("pp-proj");
    var r = A.createExport(pid, { projected: !!(cb && cb.checked) });
    if (r.ok) UI.flash({ ok: true, message: "Payroll export " + r.fileName + " created (" + r.rows + " rows, " + r.hours.toFixed(2) + " hours) and downloaded." });
    else UI.flash(r);
    ADP.render();
  });
  ADP.on("pp-dl", function (el) { var b = TS.byId(S().payroll.batches, el.getAttribute("data-id")); TS.download(b.fileName, b.file); });
  ADP.on("pp-finish", function () {
    var pid = prepPid();
    UI.confirm({ title: "Finished", message: "Finish preparation? The pay cycle will be Locked. Only users with access to locked pay cycles can edit timecards until payroll moves to the next period.", confirmLabel: "Finished" }).then(function (y) { if (y) { var r = A.finishPrepare(pid); UI.flash(r); ADP.render(); } });
  });
  ADP.onChange("pp-prepsign", function (el) { UI.flash(A.toggleSignOffPrep(prepPid(), el.checked)); ADP.render(); });
  ADP.on("pp-unlock", function () { var pid = prepPid(); UI.confirm({ title: "Unlock pay cycle", message: "Unlock the pay cycle? The payroll export file will be voided and must be created again.", confirmLabel: "Unlock", danger: true }).then(function (y) { if (y) { UI.flash(A.unlockPeriod(pid)); V.prep = null; ADP.render(); } }); });
  function accessBody(pid) {
    var s = S();
    var per = E.period(pid);
    var pract = Object.keys(s.users).filter(function (u) { return s.users[u].practitioner; });
    return h`<p class="adp-muted">Users with access can edit timecards while the pay cycle is Locked.</p>${UI.table([{ label: "Practitioner", render: function (u) { return E.name(u); } }, { label: "Access", render: function (u) { return per.lockedAccess.indexOf(u) !== -1 ? UI.badge("Granted", "green") : UI.badge("None", "gray"); } }, { label: "", render: function (u) { return UI.btn(per.lockedAccess.indexOf(u) !== -1 ? "Remove" : "Grant", "pp-grant", { cls: "sm", data: { u: u, on: per.lockedAccess.indexOf(u) !== -1 ? "0" : "1" } }); } }], pract)}`;
  }
  ADP.on("pp-access", function () {
    V.accessModal = UI.modal({ title: "Access to locked pay cycles", size: "md", body: accessBody(prepPid()), actions: [{ label: "Close", primary: true }], onClose: function () { V.accessModal = null; } });
  });
  ADP.on("pp-grant", function (el) {
    var pid = prepPid();
    var r = A.grantLockedAccess(pid, el.getAttribute("data-u"), el.getAttribute("data-on") === "1");
    UI.flash(r);
    if (V.accessModal) V.accessModal.body.innerHTML = accessBody(pid).toString();
    ADP.render();
  });

  /* ---------------- Pay cycles / End of period ---------------- */
  R("/time/cycles", {
    title: "Pay Cycles", roles: ["Practitioner"], cap: "prepare.payroll", crumb: ["Time", "Time & Attendance", "Pay Cycles / End of Period"],
    help: "Pay cycle statuses: Open, Locked (prepared), Move Pending, Move Failed, Closed. Move to Next Period requires processed payroll.",
    render: function () {
      var s = S();
      return h`<div class="adp-page"><h1 class="adp-h1">Pay Cycles / End of Period</h1><p class="adp-sub">Pay cycle <b>Biweekly, Sunday to Saturday</b>. Open: employees clock and edit. Locked: prepared for payroll. Closed: no edits (use payroll adjustments).</p>
        ${UI.card("", UI.table([{ label: "Pay period", render: function (p) { return UI.periodLabel(p); } }, { label: "Check date", render: function (p) { return UI.date(p.checkDate); } }, { label: "Status", render: function (p) { return UI.status(p.status); } }, { label: "Export batch", render: function (p) { var b = s.payroll.batches.filter(function (x) { return x.periodId === p.id && x.status !== "Voided"; })[0]; return b ? b.id + " (" + b.status + ")" : ""; } }, { label: "Payroll cycle", render: function (p) { var c = A.cycleFor(p.id); return c ? c.step : ""; } }, { label: "Note", render: function (p) { return p.status === "Move Failed" ? raw('<span class="adp-bad-t">' + TS.esc(p.failReason || "Move failed") + "</span>") : p.status === "Move Pending" ? "Moving to the next pay period..." : p.closedAt ? "Closed " + UI.stamp(p.closedAt) : ""; } }, { label: "", render: function (p) {
          var acts = [];
          if (p.status === "Open") acts.push(UI.nav("Prepare", "/prepare", { period: p.id }, "adp-btn sm"));
          if (p.status === "Locked" || p.status === "Move Failed") acts.push(UI.btn(p.status === "Move Failed" ? "Retry Move to Next Period" : "Move to Next Period", "cy-move", { cls: "sm primary", data: { id: p.id }, disabled: !A.can("period.move"), title: !A.can("period.move") ? "Only a payroll administrator can move to the next period" : "" }));
          if (p.status === "Locked") acts.push(UI.btn("Unlock", "cy-unlock", { cls: "sm", data: { id: p.id } }));
          return h`${acts.map(function (a) { return h`${a} `; })}`;
        } }], s.periods.slice().reverse()))}</div>`;
    },
  });
  ADP.on("cy-move", function (el) {
    var id = el.getAttribute("data-id");
    var r = A.moveToNext(id);
    UI.flash(r);
    ADP.render();
  });
  ADP.on("cy-unlock", function (el) { var id = el.getAttribute("data-id"); UI.confirm({ title: "Unlock pay cycle", message: "Unlock this pay cycle? The export file will be voided.", confirmLabel: "Unlock", danger: true }).then(function (y) { if (y) { UI.flash(A.unlockPeriod(id)); ADP.render(); } }); });

  /* ---------------- Projected payroll and reconciliation ---------------- */
  R("/time/reconciliation", {
    title: "Projected Payroll and Reconciliation", roles: ["Practitioner"], cap: "prepare.payroll", crumb: ["Time", "Time & Attendance", "Projected Payroll and Reconciliation"],
    help: "When payroll is paid on projected hours, reconcile the difference with actual hours. Accept posts an adjustment to the next payroll.",
    render: function () {
      var s = S();
      var batches = s.payroll.batches.filter(function (b) { return b.status !== "Voided"; });
      var recs = s.payroll.reconciliations;
      return h`<div class="adp-page"><h1 class="adp-h1">Projected Payroll and Reconciliation</h1><p class="adp-sub">Projected payroll pays hours that are scheduled but not yet worked when payroll must be run before the period ends.</p>
        ${UI.card("Payroll batches", UI.table([{ label: "Batch", key: "id" }, { label: "Pay period", render: function (b) { return UI.periodLabel(E.period(b.periodId)); } }, { label: "Type", render: function (b) { return b.kind === "Projected" ? UI.badge("Projected", "blue") : UI.badge("Regular", "gray"); } }, { label: "Rows", cls: "r", key: "rows" }, { label: "Hours", cls: "r", render: function (b) { return b.hours.toFixed(2); } }, { label: "Status", render: function (b) { return UI.status(b.status); } }, { label: "", render: function (b) { return b.kind === "Projected" ? UI.btn("Reconcile", "rc-build", { cls: "sm primary", data: { pid: b.periodId }, disabled: recs.some(function (r) { return r.batchId === b.id; }) }) : ""; } }], batches, { emptyTitle: "No batches yet" }))}
        ${recs.map(function (rec) {
          var pend = rec.rows.filter(function (r) { return r.status === "Pending"; }).length;
          return UI.card("Reconciliation for " + UI.periodLabel(E.period(rec.periodId)) + " (batch " + rec.batchId + ")", h`${UI.table([{ label: "Employee", render: function (r) { return E.name(r.empId); } }, { label: "Projected", cls: "r", render: function (r) { return UI.hm(r.projectedMin); } }, { label: "Actual", cls: "r", render: function (r) { return UI.hm(r.projectedMin + r.diffMin); } }, { label: "Difference", cls: "r", render: function (r) { return (r.diffMin > 0 ? "+" : "-") + UI.hm(Math.abs(r.diffMin)); } }, { label: "Action", render: function (r) { return r.diffMin > 0 ? "Pay additional hours" : "Recover overpayment"; } }, { label: "Status", render: function (r) { return UI.badge(r.status, r.status === "Accepted" ? "green" : r.status === "Rejected" ? "gray" : "amber"); } }, { label: "", render: function (r) { return r.status === "Pending" ? h`${UI.btn("Accept", "rc-one", { cls: "sm primary", data: { id: rec.id, e: r.empId, d: "Accept" } })} ${UI.btn("Reject", "rc-one", { cls: "sm", data: { id: rec.id, e: r.empId, d: "Reject" } })}` : ""; } }], rec.rows)}<div class="adp-tile-f">${UI.btn("Accept All", "rc-all", { cls: "primary", data: { id: rec.id, d: "Accept" }, disabled: !pend })}${UI.btn("Reject All", "rc-all", { data: { id: rec.id, d: "Reject" }, disabled: !pend })}</div>`);
        })}</div>`;
    },
  });
  ADP.on("rc-build", function (el) { UI.flash(A.buildReconciliation(el.getAttribute("data-pid"))); ADP.render(); });
  ADP.on("rc-one", function (el) { UI.flash(A.reconcileDecide(el.getAttribute("data-id"), el.getAttribute("data-e"), el.getAttribute("data-d"))); ADP.render(); });
  ADP.on("rc-all", function (el) {
    var id = el.getAttribute("data-id");
    var d = el.getAttribute("data-d");
    UI.confirm({ title: d + " All", message: d === "Accept" ? "Post an adjustment for every pending difference to the next payroll?" : "Reject every pending difference? No adjustments will be posted.", confirmLabel: d + " All" }).then(function (y) { if (y) { UI.flash(A.reconcileDecide(id, null, d)); ADP.render(); } });
  });

  /* ---------------- Payroll adjustments ---------------- */
  views.adjustmentDialog = function (empId) {
    var s = S();
    var closedPer = s.periods.filter(function (p) { return p.status === "Closed"; });
    var emps = E.visibleEmps(uid(), "Practitioner").filter(function (id) { return E.person(id).entryType !== "view"; });
    var def = closedPer[closedPer.length - 1];
    UI.formModal({
      title: "Add payroll adjustment", saveLabel: "Enter adjustment",
      body: h`<p class="adp-muted">Use for time that belongs to a closed pay period. The hours are paid in the next open pay period that has not been prepared.</p><div class="adp-form">${UI.field("Employee", UI.select("empId", emps.map(function (id) { return { value: id, label: E.name(id) }; }), empId || emps[0]))}${UI.field("Date worked (closed period)", UI.input("date", def ? D.addDays(def.end, -3) : "", { type: "date" }), "", def ? "Closed periods: " + closedPer.map(UI.periodLabel).join("; ") : "")}${UI.field("Pay code", UI.select("payCode", s.payCodes.filter(function (c) { return c.active && c.type !== "units" && (c.worked ? c.code === "REG" : c.mgrEnter && !c.auto || c.code === "PTO"); }).map(function (c) { return { value: c.code, label: c.code + " " + c.name }; }), "REG"))}${UI.field("Hours", UI.input("hours", "2"))}<div class="wide">${UI.field("Reason (required)", UI.textarea("reason", "", { rows: 2, ph: "Why is this being adjusted?" }))}</div></div>`,
      save: function (v) { return A.addAdjustment({ empId: v.empId, date: v.date, payCode: v.payCode, hours: v.hours, reason: v.reason }); },
    });
  };
  R("/time/adjustments", {
    title: "Payroll Adjustments", roles: ["Practitioner"], cap: "prepare.payroll", crumb: ["Time", "Time & Attendance", "Payroll Adjustments"],
    render: function () {
      var s = S();
      var list = s.pairs.filter(function (x) { return x.adj; }).sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
      var can = A.can("adjust.payroll");
      return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">Payroll Adjustments</h1>${UI.btn("Add payroll adjustment", "adj-add", { cls: "primary", icon: "plus", disabled: !can })}</div><p class="adp-sub">Corrections to closed pay periods. They appear on the employee's timecard with the payroll adjustment icon and are paid in the receiving period.</p>
        ${UI.card("", UI.table([{ label: "Employee", render: function (x) { return E.name(x.empId); } }, { label: "Original date", render: function (x) { return UI.date(x.date); } }, { label: "Pay code", key: "payCode" }, { label: "Hours", cls: "r", render: function (x) { return (x.adj.negative ? "-" : "") + UI.hm(x.minutes); } }, { label: "Reason", render: function (x) { return x.adj.reason; } }, { label: "Paid in", render: function (x) { var pp = E.period(x.adj.postPeriodId); return pp ? UI.periodLabel(pp) : ""; } }, { label: "Entered by", render: function (x) { return E.name(x.createdBy) + ", " + UI.stamp(x.createdAt); } }, { label: "", render: function (x) { return can ? UI.btn("Remove", "adj-del", { cls: "sm", data: { id: x.id } }) : ""; } }], list, { emptyTitle: "No payroll adjustments", emptyText: "Closed periods are corrected here." }))}</div>`;
    },
  });
  ADP.on("adj-add", function () { views.adjustmentDialog(); });
  ADP.on("adj-del", function (el) { var id = el.getAttribute("data-id"); UI.confirm({ title: "Remove adjustment", message: "Remove this payroll adjustment?", confirmLabel: "YES, REMOVE", danger: true }).then(function (y) { if (y) { UI.flash(A.deleteAdjustment(id)); ADP.render(); } }); });

  /* ---------------- Payroll Cycle (Process > Payroll) ---------------- */
  function cyclePid() { var q = UI.q(); var open = S().periods.filter(function (p) { return p.status === "Locked" || p.status === "Move Failed" || A.cycleFor(p.id); }); var pid = q.period || V.cyPid || (open[open.length - 1] || E.curPeriod()).id; V.cyPid = pid; return pid; }
  R("/process/payroll", {
    title: "Payroll Cycle", roles: ["Practitioner"], cap: "payroll.cycle", crumb: ["Process", "Payroll", "Payroll Cycle"],
    help: "Start the cycle, import the T&A hours into Paydata, Verify Input (mark Inspected), Preview Payroll, then Process Payroll.",
    render: function () {
      var s = S();
      var pid = cyclePid();
      var per = E.period(pid);
      var c = A.cycleFor(pid);
      var batch = s.payroll.batches.filter(function (b) { return b.periodId === pid && b.status !== "Voided"; })[0];
      var steps = ["Start", "Paydata", "Verify Input", "Preview", "Process"];
      var idx = !c ? -1 : { Started: 0, Paydata: 1, "Verify Input": 2, Preview: 3, Processed: 5 }[c.step];
      var emps = s.people.filter(function (p) { return E.payLines(p.id, pid).length; });
      return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">Payroll Cycle</h1><div class="adp-pp"><select class="adp-sel" data-chg="cy-per" aria-label="Pay period">${UI.opts(s.periods.slice().reverse().map(function (p) { return { value: p.id, label: UI.periodLabel(p) + " (" + p.status + ")" }; }), pid)}</select>${UI.status(per.status)}</div></div>
        <div class="adp-stepper" role="list">${steps.map(function (n, i) { return h`<div class="adp-stp${i < idx ? " done" : i === idx ? " cur" : ""}" role="listitem"><span class="n">${i < idx ? UI.icon("check", 13) : i + 1}</span>${n}</div>`; })}</div>
        ${!batch ? UI.callout("warn", h`There is no payroll export file for ${UI.periodLabel(per)}. A practitioner must finish Prepare for Payroll first. ${UI.nav("Prepare for Payroll", "/prepare", { period: pid })}`) : ""}
        ${c && c.step === "Processed" ? UI.callout("ok", "Payroll was processed " + UI.stamp(c.processedAt) + " by " + E.name(c.processedBy) + ". Pay statements are available to employees. Now Move to Next Period.") : ""}
        <div class="adp-card"><div class="adp-card-b adp-flex">${UI.btn("Start", "cy-start", { cls: "primary", id: "btn-cycle-start", disabled: !batch || !!c })}${UI.btn("Import hours to Paydata", "cy-import", { id: "btn-cycle-import", disabled: !c || c.step !== "Started" })}${UI.btn("Verify Input", "cy-verify", { id: "btn-cycle-verify", disabled: !c || ["Paydata", "Verify Input", "Preview"].indexOf(c.step) === -1 })}${UI.btn("Preview Payroll", "cy-preview", { id: "btn-cycle-preview", disabled: !c || !c.inspected || c.step === "Processed" })}${UI.btn("Process Payroll", "cy-process", { cls: "red", id: "btn-cycle-process", disabled: !c || c.step !== "Preview" })}${UI.nav("Move to Next Period", "/time/cycles", {}, "adp-btn")}</div></div>
        ${c && c.step !== "Started" ? UI.card("Paydata: hours from Time & Attendance", h`<p class="adp-muted">Batch ${batch ? batch.id : ""}. Earnings codes come from the pay code mapping. <b>FLSA Work Week</b> is 1 or 2 within the biweekly period. Automatic Pay lines are generated for salaried and exception-hourly pay classes.</p>${UI.table([{ label: "File #", render: function (r) { return r.p.empNo; } }, { label: "Employee", render: function (r) { return r.p.name; } }, { label: "Earnings code", render: function (r) { return r.l.payroll + " " + r.l.name; } }, { label: "FLSA week", cls: "c", render: function (r) { return r.l.flsaWeek; } }, { label: "Hours", cls: "r", render: function (r) { return r.l.units ? "" : r.l.hours.toFixed(2); } }, { label: "Rate", cls: "r", render: function (r) { return r.l.rate ? TS.money(r.l.rate) : ""; } }, { label: "Amount", cls: "r", render: function (r) { return TS.money(r.l.amount); } }, { label: "Source", render: function (r) { return r.l.auto ? UI.badge("Automatic Pay", "blue") : r.l.adjustment ? UI.badge("Adjustment", "purple") : "T&A"; } }], flatLines(emps, pid), { cls: "adp-tbl-sm" })}${c.inspected ? h`<p class="adp-ok">${UI.icon("check", 14)} Input verified and marked Inspected.</p>` : h`<label class="adp-chk"><input type="checkbox" id="cy-insp" /> I have inspected the imported hours</label>`}`) : ""}
        ${c && (c.step === "Preview" || c.step === "Processed") ? UI.card("Preview payroll", previewTable(emps, pid), c.previews ? h`<span class="adp-muted">Preview ${c.previews}</span>` : "") : ""}
      </div>`;
    },
  });
  function flatLines(emps, pid) { var out = []; emps.forEach(function (p) { E.payLines(p.id, pid).forEach(function (l) { out.push({ p: p, l: l }); }); }); return out; }
  function previewTable(emps, pid) {
    var tot = { reg: 0, ot: 0, dt: 0, pto: 0, other: 0, gross: 0 };
    var rows = emps.map(function (p) {
      var ls = E.payLines(p.id, pid);
      var sum = function (codes) { return TS.sum(ls.filter(function (l) { return codes.indexOf(l.code) !== -1; }), function (l) { return l.hours; }); };
      var r = { p: p, reg: sum(["REG"]), ot: sum(["OT"]), dt: sum(["DT"]), pto: sum(["PTO", "SICK", "HOL", "BRV", "JURY"]), gross: E.gross(p.id, pid) };
      tot.reg += r.reg; tot.ot += r.ot; tot.dt += r.dt; tot.pto += r.pto; tot.gross += r.gross;
      return r;
    });
    return h`<div class="adp-grid g4"><div class="adp-stat"><b>${tot.reg.toFixed(2)}</b><span>Regular hours</span></div><div class="adp-stat"><b>${tot.ot.toFixed(2)}</b><span>Overtime hours</span></div><div class="adp-stat"><b>${tot.pto.toFixed(2)}</b><span>PTO / Sick / Holiday hours</span></div><div class="adp-stat"><b>${TS.money(tot.gross)}</b><span>Gross pay</span></div></div>${UI.table([{ label: "Employee", render: function (r) { return r.p.name; } }, { label: "Regular", cls: "r", render: function (r) { return r.reg.toFixed(2); } }, { label: "Overtime", cls: "r", render: function (r) { return r.ot ? r.ot.toFixed(2) : ""; } }, { label: "Double time", cls: "r", render: function (r) { return r.dt ? r.dt.toFixed(2) : ""; } }, { label: "PTO/Sick/Holiday", cls: "r", render: function (r) { return r.pto ? r.pto.toFixed(2) : ""; } }, { label: "Gross", cls: "r", render: function (r) { return TS.money(r.gross); } }], rows, { cls: "adp-tbl-sm" })}`;
  }
  ADP.onChange("cy-per", function (el) { V.cyPid = el.value; UI.go("/process/payroll", { period: el.value }); });
  ADP.on("cy-start", function () { UI.flash(A.cycleStart(cyclePid())); ADP.render(); });
  ADP.on("cy-import", function () { UI.flash(A.cycleImport(cyclePid())); ADP.render(); });
  ADP.on("cy-verify", function () { var cb = document.getElementById("cy-insp"); var c = A.cycleFor(cyclePid()); UI.flash(A.cycleVerify(cyclePid(), c.inspected || !!(cb && cb.checked))); ADP.render(); });
  ADP.on("cy-preview", function () { UI.flash(A.cyclePreview(cyclePid())); ADP.render(); });
  ADP.on("cy-process", function () { var pid = cyclePid(); UI.confirm({ title: "Process Payroll", message: "Process payroll for " + UI.periodLabel(E.period(pid)) + "? Pay statements are created for employees. This cannot be undone.", confirmLabel: "Process Payroll" }).then(function (y) { if (y) { UI.flash(A.cycleProcess(pid)); ADP.render(); } }); });

  /* ---------------- Run-style guided close ---------------- */
  R("/process/run", {
    title: "Run Payroll", roles: ["Practitioner"], cap: "prepare.payroll", crumb: ["Process", "Payroll", "Run Payroll (guided)"],
    help: "Run's guided flow: Resolve Exceptions, Preview Payroll, Approve, Close period.",
    render: function () {
      var s = S();
      var per = E.curPeriod();
      var pid = per.id;
      var chk = A.prepareChecks(pid);
      var emps = s.people.filter(function (p) { return E.payLines(p.id, pid).length; });
      var gross = TS.sum(emps, function (p) { return E.gross(p.id, pid); });
      var exc = chk.items.filter(function (i) { return i.severity === "error" && i.count; });
      var step = V.runStep || 1;
      var st = function (n, t, body) { return h`<div class="adp-step ${step > n ? "done" : step === n ? "cur" : ""}"><span class="n">${step > n ? UI.icon("check", 15) : n}</span><div class="b"><b>${t}</b>${step === n ? body : ""}</div></div>`; };
      return h`<div class="adp-page"><h1 class="adp-h1">Run Payroll (guided)</h1><p class="adp-sub">Timekeeping Plus Scheduling add-on: one flow for a small business. ${UI.periodLabel(per)}, check date ${UI.date(per.checkDate)}.</p>
        <div class="adp-card"><div class="adp-card-b">
          ${st(1, "Resolve Exceptions", h`${exc.length ? h`<ul>${exc.map(function (i) { return h`<li>${i.title}: ${i.count}</li>`; })}</ul>${UI.nav("Open exceptions", "/team/exceptions", { period: pid }, "adp-btn sm")} ${UI.btn("Process all time pairs", "run-processall", { cls: "sm" })}` : UI.callout("ok", "No blocking exceptions.")}<div class="adp-tile-f">${UI.btn("Next: Preview Payroll", "run-next", { cls: "primary", data: { to: "2" }, disabled: exc.length > 0 })}</div>`)}
          ${st(2, "Preview Payroll", h`<p>Estimated gross pay for ${emps.length} employees: <b>${TS.money(gross)}</b></p>${previewTable(emps, pid)}<div class="adp-tile-f">${UI.btn("Back", "run-next", { data: { to: "1" } })}${UI.btn("Next: Approve", "run-next", { cls: "primary", data: { to: "3" } })}</div>`)}
          ${st(3, "Approve", h`<p>Approving confirms the preview and approves every timecard that still needs manager approval (on behalf of employees where needed).</p><div class="adp-tile-f">${UI.btn("Back", "run-next", { data: { to: "2" } })}${UI.btn("Approve all timecards and continue", "run-approve", { cls: "primary", disabled: !A.can("team.approve") })}</div>`)}
          ${st(4, "Close period", h`<p>Creates the payroll export, finishes preparation, runs the payroll cycle and moves to the next period.</p><div class="adp-tile-f">${UI.btn("Back", "run-next", { data: { to: "3" } })}${UI.btn("Close period", "run-close", { cls: "red", id: "btn-run-close" })}</div>`)}
        </div></div>${V.runLog ? UI.card("Result", h`<ul>${V.runLog.map(function (l) { return h`<li class="${l.ok ? "adp-ok" : "adp-bad-t"}">${l.msg}</li>`; })}</ul>`) : ""}</div>`;
    },
  });
  ADP.on("run-next", function (el) { V.runStep = parseInt(el.getAttribute("data-to"), 10); V.runLog = null; ADP.render(); });
  ADP.on("run-processall", function () { UI.flash(A.processAll(E.curPeriod().id)); ADP.render(); });
  ADP.on("run-approve", function () {
    var pid = E.curPeriod().id;
    var bad = [];
    E.visibleEmps(uid(), "Practitioner").filter(function (id) { return id !== uid(); }).forEach(function (id) { var st = E.status(id, pid); if (st.mgrRequired && st.mgr !== "Approved") { var r = A.mgrApprove(id, pid, { type: "timecard" }, { onBehalf: true }); if (!r.ok) bad.push(E.name(id) + ": " + r.error); } });
    V.runLog = bad.map(function (m) { return { ok: false, msg: m }; });
    if (!bad.length) { V.runStep = 4; TS.ui.toast("All timecards approved.", { type: "success" }); }
    else UI.flash({ ok: false, error: bad.length + " timecard(s) could not be approved. See the result below." });
    ADP.render();
  });
  ADP.on("run-close", function () {
    var pid = E.curPeriod().id;
    var log = [];
    var seq = [["Create payroll export", function () { return A.createExport(pid, {}); }], ["Finish preparation", function () { return A.finishPrepare(pid); }], ["Start payroll cycle", function () { return A.cycleStart(pid); }], ["Import hours", function () { return A.cycleImport(pid); }], ["Verify input", function () { return A.cycleVerify(pid, true); }], ["Preview payroll", function () { return A.cyclePreview(pid); }], ["Process payroll", function () { return A.cycleProcess(pid); }], ["Move to next period", function () { return A.moveToNext(pid); }]];
    for (var i = 0; i < seq.length; i++) {
      var r = seq[i][1]();
      log.push({ ok: r.ok, msg: seq[i][0] + ": " + (r.ok ? r.message || "Done." : r.error) });
      if (!r.ok) break;
    }
    V.runLog = log;
    ADP.render();
  });

  /* ---------------- Directory, Org chart, Resources ---------------- */
  R("/people/directory", {
    title: "Employee Directory", roles: ["Manager", "Practitioner"], cap: "team.view", crumb: ["People", "Employee Directory"],
    render: function () {
      var s = S();
      var qv = (V.dirQ || "").toLowerCase();
      var list = s.people.filter(function (p) { return p.status === "Active" && (!qv || (p.name + " " + p.title + " " + p.dept + " " + p.empNo).toLowerCase().indexOf(qv) !== -1); });
      return h`<div class="adp-page"><h1 class="adp-h1">Employee Directory</h1><div class="adp-filters"><label class="adp-field"><span class="adp-lbl">Search</span><input class="adp-in" type="search" name="dq" value="${V.dirQ || ""}" data-fk="dq" data-enter="dir-find" placeholder="Name, title or department" /></label>${UI.btn("Search", "dir-find")}</div>
        ${UI.card("", UI.table([{ label: "Name", render: function (p) { return UI.person(p, 24); } }, { label: "Employee ID", key: "empNo" }, { label: "Title", key: "title" }, { label: "Department", render: function (p) { return E.dept(p.deptCode); } }, { label: "Location", render: function (p) { return E.loc(p.locId); } }, { label: "Supervisor", render: function (p) { return p.supervisorId ? E.name(p.supervisorId) : ""; } }, { label: "Email", key: "email" }, { label: "Phone", key: "phone" }], list, { emptyTitle: "No employees match", emptyText: "Try a different name or department." }))}</div>`;
    },
  });
  ADP.on("dir-find", function () { var i = TS.$('input[name="dq"]'); V.dirQ = i ? i.value.trim() : ""; ADP.render(); });
  R("/talent/org", {
    title: "Org Chart", roles: ["Manager", "Practitioner", "Employee"], crumb: ["Talent", "Org Chart"],
    render: function () {
      var s = S();
      var roots = s.people.filter(function (p) { return !p.supervisorId; });
      function node(p) {
        var kids = s.people.filter(function (x) { return x.supervisorId === p.id; });
        return h`<li><div class="adp-orgn">${UI.person(p, 26)}<span class="adp-muted adp-small">${p.title}</span></div>${kids.length ? h`<ul>${kids.map(node)}</ul>` : ""}</li>`;
      }
      return h`<div class="adp-page"><h1 class="adp-h1">Org Chart</h1>${UI.card("", h`<ul class="adp-org">${roots.map(node)}</ul>`)}</div>`;
    },
  });
  R("/resources", {
    title: "Help Center and Glossary", roles: ["Employee", "Manager", "Practitioner"], crumb: ["Resources", "Help Center and Glossary"],
    render: function () {
      var terms = [["Pay Class", "Groups employees who share rounding, overtime, meal and approval rules."], ["Time Pair", "A Time In and Time Out (or an hours entry) with a pay code and labor charges."], ["Out Type", "Tells the system whether a punch out is a Lunch Punch, No Lunch or blank."], ["Exception", "A problem or notice on a timecard. Errors block payroll; Warnings and Messages do not."], ["Sign Off", "Locks an approved timecard so nobody can change it until the sign-off is removed."], ["Prepare for Payroll", "The practitioner steps that check timecards and create the payroll export."], ["Move to Next Period", "Closes a processed pay period and opens the next one."], ["Payroll Adjustment", "A correction to a closed period, paid in the next payroll."], ["FLSA Work Week", "Week 1 or 2 of the biweekly pay period, used so overtime is paid by workweek."], ["Predictive Scheduling", "Premium pay when a published shift changes with short notice."], ["EVV", "Electronic Visit Verification for home care. This demo uses single clocking; dual clocking for EVV is configured with your ADP representative."]];
      return h`<div class="adp-page"><h1 class="adp-h1">Help Center and Glossary</h1><p class="adp-sub">This is an offline mock-up of Workforce Now Time & Attendance. Nothing leaves your browser.</p>${UI.card("Getting started", h`<ol><li>Pick a persona in the review bar at the top, then use the Role Selector to change between Employee, Manager and Practitioner.</li><li>Employees: clock in on Home, review the Timecard, then Approve Timecard.</li><li>Managers: resolve exceptions, approve in Totals Summary, then Sign Off.</li><li>Practitioners: Prepare for Payroll, then a payroll administrator runs the Payroll Cycle and Move to Next Period.</li></ol>`)}${UI.card("Glossary", UI.table([{ label: "Term", render: function (t) { return h`<b>${t[0]}</b>`; } }, { label: "Meaning", render: function (t) { return t[1]; } }], terms))}${UI.card("Contact support", h`<p>Ask your company's payroll administrator. Mock-up only: ${UI.btn("Open a support case", "res-case", { cls: "sm" })}</p>`)}</div>`;
    },
  });
  ADP.on("res-case", function () { UI.formModal({ title: "Open a support case", saveLabel: "Submit case", body: h`<div class="adp-form">${UI.field("Subject", UI.input("subject", ""))}${UI.field("Describe the problem", UI.textarea("body", "", { rows: 4 }))}</div>`, save: function (v) { if (!String(v.subject).trim()) return { ok: false, error: "Enter a subject.", errors: { subject: "A subject is required." } }; return { ok: true, message: "Case SR-" + Math.floor(100000 + Math.random() * 899999) + " created. Support will email you." }; } }); });
})(typeof window !== "undefined" ? window : globalThis);
