/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: individual timesheet (day table, entry editor, locks, approve/reopen, issues, conflicts).
 * Also exposes CT.entryForm / CT.jobOptions used by the mobile app and the employee web dashboard.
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

  function sv(uid) {
    CT.V.sheet = CT.V.sheet || {};
    return (CT.V.sheet[uid] = CT.V.sheet[uid] || { onlyIssues: false, hideEmpty: false, selDays: {}, selEntries: {}, showIgnored: false });
  }

  /* ---------------- shared pickers ---------------- */
  CT.jobOptions = function (uid, device) {
    var out = [];
    C.jobsFor(uid, device || null).forEach(function (j) {
      var hint = (j.desc ? j.desc.slice(0, 60) : "") + (j.address ? (j.desc ? " \u00b7 " : "") + j.address.split(",")[0] : "");
      var subs = C.subJobsOf(j.id, uid);
      if (subs.length) subs.forEach(function (s) { out.push({ value: j.id + "|" + s.id, label: j.name + " \u203a " + s.name + (hint ? " — " + hint : ""), meta: { address: j.address, desc: j.desc } }); });
      else out.push({ value: j.id + "|", label: j.name + (hint ? " — " + hint : ""), meta: { address: j.address, desc: j.desc } });
    });
    return out;
  };
  CT.lastShiftAttachments = function (uid) {
    var rows = CT.S().entries.filter(function (e) { return e.userId === uid && e.type === "shift" && e.att && Object.keys(e.att).length; });
    return rows.length ? rows[rows.length - 1].att : null;
  };
  CT.splitJobKey = function (v) {
    var p = String(v || "").split("|");
    return { jobId: p[0] || null, subJobId: p[1] || null };
  };
  CT.breakOptions = function (uid, date) {
    var rules = C.breakRulesFor(uid, date).filter(function (r) { return r.kind === "manual"; });
    if (!rules.length) rules = CT.S().breakRules.filter(function (r) { return r.kind === "manual"; });
    return rules.map(function (r) { return { value: r.id, label: r.name + " (" + (r.paid ? "paid" : "unpaid") + ", " + r.minutes + " min)" }; });
  };

  /** Ask before an employee edit undoes a submission. Resolves true when the caller should proceed. */
  CT.confirmUndoSubmit = function (uid, date) {
    var clock = CT.clockOf(uid);
    if (A.mode(uid, CT.meId()) !== "self") return Promise.resolve(true);
    var a = C.approval(uid, C.period(clock.id, date).start);
    if (!a.submittedAt || a.approvedAt) return Promise.resolve(true);
    return CT.ask({ title: "These changes will undo your timesheet submission.", message: "You'll need to send the timesheet for approval again after you finish.", confirmLabel: "Save Anyway", cancelLabel: "Make Changes" });
  };

  /**
   * CT.entryForm({uid, entry, type, date, onDone})
   * Add or edit a shift/break. Works for admins (direct) and employees (direct or request, per settings).
   */
  CT.entryForm = function (o) {
    var uid = o.uid;
    var e = o.entry || null;
    var actor = CT.meId();
    var mode = A.mode(uid, actor);
    var type = e ? e.type : o.type || "shift";
    var date = e ? D.date(e.start) : o.date || CT.today();
    var clock = CT.clockOf(uid);
    var cfg = clock.settings;
    var adminEdit = mode === "admin" && actor !== uid;
    var needReq = mode === "self" && (e ? cfg.tracking.userEditApproval : cfg.tracking.userAddApproval) && CT.plan.has("modifyApprovals");
    var opts = CT.jobOptions(uid, CT.deviceOf());
    var jobKey = e && e.jobId ? e.jobId + "|" + (e.subJobId || "") : "";
    var fields = [];
    fields.push({ name: "date", label: "Date", type: "date", required: true, value: date, half: true, max: mode === "admin" || cfg.tracking.futureDates ? null : CT.today() });
    if (type === "shift") fields.push({ name: "jobKey", label: CT.S().company.resourceLabelSingular, type: "select", required: true, options: [{ value: "", label: "Select " + CT.S().company.resourceLabelSingular.toLowerCase() + "\u2026" }].concat(opts), value: jobKey, half: true });
    else fields.push({ name: "breakId", label: "Break type", type: "select", required: true, options: CT.breakOptions(uid, date), value: e ? e.breakId : null, half: true });
    fields.push({ name: "start", label: "Start time", type: "time", required: true, value: e ? D.time(e.start) : cfg.general.defaultStart, half: true });
    fields.push({ name: "end", label: "End time", type: "time", required: !!(e ? e.end : true), value: e && e.end ? D.time(e.end) : "", half: true, hint: e && !e.end ? "Still running. Leave empty to keep it running." : "If the end is earlier than the start, the entry ends the next day." });
    if (needReq) fields.push({ name: "note", label: "Reason for your request (sent to your admins)", type: "textarea", rows: 2, value: "", required: true, maxlength: 250 });
    else if (adminEdit) fields.push({ name: "note", label: "Manager note", type: "textarea", rows: 2, value: e ? e.managerNote : "", maxlength: 250 });
    else fields.push({ name: "note", label: "Note", type: "textarea", rows: 2, value: e ? e.employeeNote : "", maxlength: 250 });
    if (!e && type === "shift" && CT.breakOptions(uid, date).length) {
      fields.push({ name: "alsoBreak", type: "checkbox", label: "Also add a break on this day", value: false });
      fields.push({ name: "breakId", label: "Break type", type: "select", options: CT.breakOptions(uid, date), show: function (v) { return !!v.alsoBreak; } });
      fields.push({ name: "breakStart", label: "Break start", type: "time", show: function (v) { return !!v.alsoBreak; } });
      fields.push({ name: "breakEnd", label: "Break end", type: "time", show: function (v) { return !!v.alsoBreak; } });
    }
    var intro = needReq ? h`<span class="ct-info-s">${CT.i("info", 14)} Your admins have to approve this ${e ? "change" : type} before it counts.</span>` : e && e.modFrom ? h`<span class="ct-info-s">${CT.i("info", 14)} Original times: ${D.fmtTime(e.modFrom.start)} to ${e.modFrom.end ? D.fmtTime(e.modFrom.end) : "running"}.</span>` : null;
    if (cfg.tracking.futureDates && mode !== "admin") intro = h`${intro || ""}<span class="ct-info-s">${CT.i("info", 14)} Your admins allow entries on future dates.</span>`;
    CT.form({
      title: (e ? "Edit " : "Add ") + (type === "break" ? "break" : "shift") + (adminEdit ? " for " + CT.userName(uid) : ""),
      intro: intro,
      fields: fields,
      submitLabel: needReq ? "Send request" : e ? "Save" : "Add " + type,
      onSubmit: function (v, hd) {
        var jk = CT.splitJobKey(v.jobKey);
        CT.confirmUndoSubmit(uid, v.date).then(function (go) {
          if (!go) return;
          var r;
          if (e) {
            r = A.editEntry(e.id, { date: v.date, start: v.start, end: v.end || (e.end ? "" : undefined), jobId: type === "shift" ? jk.jobId : undefined, subJobId: type === "shift" ? jk.subJobId : undefined, breakId: type === "break" ? v.breakId : undefined, note: v.note }, { actor: actor });
          } else {
            r = A.addEntry({ uid: uid, actor: actor, type: type, date: v.date, start: v.start, end: v.end, jobId: jk.jobId, subJobId: jk.subJobId, breakId: v.breakId, note: v.note });
            if (r.ok && v.alsoBreak && v.breakStart && v.breakEnd) {
              var r2 = A.addEntry({ uid: uid, actor: actor, type: "break", date: v.date, start: v.breakStart, end: v.breakEnd, breakId: v.breakId, note: "" });
              if (!r2.ok) CT.toast(r2.error, "info");
            }
          }
          if (!r.ok) { hd.setError(r.error); if (r.field && hd.el.querySelector('[data-err="' + r.field + '"]')) hd.el.querySelector('[data-err="' + r.field + '"]').textContent = r.error; return; }
          hd.close();
          if (r.pending) CT.toast("Request sent. Your admins will review it.");
          else CT.toast((e ? "Saved. " : type === "break" ? "Break added. " : "Shift added. ") + (r.split ? "The shift was split around the break. " : "") + (r.undidSubmission ? "Your submission was undone." : ""));
          if (r.warn) CT.err(r.warn);
          if (o.onDone) o.onDone(r);
        });
        return false;
      },
    });
  };
  CT.deleteEntryFlow = function (id, after) {
    var e = C.entryById(id);
    if (!e) return;
    CT.confirmUndoSubmit(e.userId, D.date(e.start)).then(function (go) {
      if (!go) return;
      CT.ask({ title: "Delete this " + e.type + "?", message: D.fmt(e.start, "ddd MMM D") + ", " + D.fmtTime(e.start) + " to " + (e.end ? D.fmtTime(e.end) : "running") + (A.mode(e.userId, CT.meId()) === "self" && CT.cfgOf(e.userId).tracking.userEditApproval ? ". Your admins have to approve the deletion." : ". This can't be undone."), confirmLabel: "Delete", danger: true }).then(function (yes) {
        if (!yes) return;
        var r = A.deleteEntry(id, {});
        if (!r.ok) { CT.err(r.error); return; }
        CT.toast(r.pending ? "Deletion request sent." : "Entry deleted.");
        if (after) after();
      });
    });
  };

  /* ---------------- conflicts ---------------- */
  CT.conflictModal = function (issue) {
    var uid = issue.uid;
    var opts = [];
    var show = "";
    var S = CT.S();
    if (issue.kind === "overlap") {
      var a = C.entryById(issue.a);
      var b = C.entryById(issue.b);
      if (!a || !b) return;
      var first = a.start <= b.start ? a : b;
      var second = first === a ? b : a;
      show = h`<table class="ct-table ct-table-s"><thead><tr><th></th><th>Start</th><th>End</th><th>Job</th></tr></thead><tbody><tr><td>First shift</td><td>${D.fmtTime(first.start)}</td><td>${D.fmtTime(first.end)}</td><td>${CT.jobName(first.jobId, first.subJobId)}</td></tr><tr><td>Second shift</td><td>${D.fmtTime(second.start)}</td><td>${second.end ? D.fmtTime(second.end) : "Running"}</td><td>${CT.jobName(second.jobId, second.subJobId)}</td></tr></tbody></table>`;
      opts = [{ value: "cutStart", label: "Cut start: second shift starts at " + D.fmtTime(first.end) }, { value: "cutEnd", label: "Cut end: first shift ends at " + D.fmtTime(second.start) }];
    } else if (issue.kind === "break-in-shift") {
      var sh = C.entryById(issue.shiftId);
      var br = C.entryById(issue.breakId);
      if (!sh || !br) return;
      show = h`<p>${CT.userName(uid)} has an unpaid break from ${D.fmtTime(br.start)} to ${D.fmtTime(br.end)} inside the shift ${D.fmtTime(sh.start)} to ${D.fmtTime(sh.end)}.</p>`;
      opts = [{ value: "split", label: "Split containing: " + D.fmtTime(sh.start) + " to " + D.fmtTime(br.start) + " and " + D.fmtTime(br.end) + " to " + D.fmtTime(sh.end) }];
    } else {
      var r = S.toRequests.filter(function (x) { return x.id === issue.reqId; })[0];
      show = h`<p>Approved time off overlaps the shift on ${D.fmt(issue.date, "ddd MMM D")}. Choose which one to keep.</p>`;
      opts = [{ value: "deleteTimeOff", label: "Delete the time off (keep the shift)" }, { value: "rejectTimeOff", label: "Reject the time off (keep the shift)" }];
      if (!r) return;
    }
    var title = issue.kind === "break-in-shift" ? "Confirm Split" : "Resolve conflict";
    CT.form({
      title: title,
      intro: show,
      fields: [{ name: "how", label: "How should we fix it?", type: "radio", options: opts, value: opts[0].value }],
      submitLabel: issue.kind === "overlap" ? "Confirm cut" : issue.kind === "break-in-shift" ? "Confirm Split" : "Confirm",
      onSubmit: function (v) {
        var res = A.resolveConflict(issue, v.how, CT.meId());
        if (!res.ok) return res.error || "Couldn't resolve this conflict.";
        CT.toast(res.message || "Conflict resolved.");
        return true;
      },
    });
  };

  /* ---------------- issues panel ---------------- */
  CT.issuesPanel = function (clock, uid, from, to, opts) {
    var o = opts || {};
    var hd = CT.layer({ title: "Timesheet issues", size: "lg", body: '<div class="ct-issues" data-testid="issues-panel"></div>', actions: [{ label: "Close", primary: true, id: "close" }] });
    var show = false;
    function draw() {
      var all = C.issues(uid, from, to, true);
      var open = all.filter(function (i) { return !i.ignored; });
      var ign = all.filter(function (i) { return i.ignored; });
      var list = show ? all : open;
      hd.body.querySelector(".ct-issues").innerHTML = h`<div class="ct-toolbar"><strong>${CT.userName(uid)}</strong><span class="ct-hint">${C.periodLabel({ start: from, end: to })}</span><span class="ct-sp"></span>${open.some(function (i) { return i.ignorable; }) ? h`<button type="button" class="ts-btn" data-a="issIgnoreAll">Ignore all</button>` : ""}<label class="ct-check"><input type="checkbox" data-c="issShowIgn" ${show ? TS.raw("checked") : ""}> <span>Show ignored (${ign.length})</span></label></div>
        ${list.length ? h`<ul class="ct-isslist">${list.map(function (i) {
          var t = K.ISSUE_TYPES[i.type] || { label: i.type, tone: "gray" };
          return h`<li class="${i.ignored ? "is-ign" : ""}" data-testid="issue-row">${CT.badge(t.label, t.tone)}<div class="ct-isslist-t"><strong>${D.fmt(i.date, "ddd MMM D")}</strong><span>${i.text}</span></div><div class="ct-isslist-a">${issueActions(i)}</div></li>`;
        })}</ul>` : CT.empty("checkCircle", "No open issues", "Everything on this timesheet looks good.")}`.toString();
    }
    function issueActions(i) {
      var k = h`data-key="${i.key}"`;
      var out = [];
      if (i.type === "conflict") out.push(h`<button type="button" class="ts-btn ts-btn-primary" data-a="issFix" ${k}>Resolve</button>`);
      else if (i.type === "autoClockOut" || i.type === "outsideFence" || i.type === "breakLate" || i.type === "breakShort" || i.type === "breakOutside") out.push(h`<button type="button" class="ts-btn" data-a="issFix" ${k}>Edit entry</button>`);
      else if (i.type === "breakMissed") out.push(h`<button type="button" class="ts-btn" data-a="issFix" ${k}>Add break</button>`);
      else if (i.type === "emptyDay") out.push(h`<button type="button" class="ts-btn" data-a="issFix" ${k}>Add shift</button>`);
      else if (i.type === "missingRate") out.push(h`<button type="button" class="ts-btn" data-a="issFix" ${k}>Set pay rate</button>`);
      else if (i.type === "pendingTimeOff") out.push(h`<button type="button" class="ts-btn" data-a="issFix" ${k}>Open request</button>`);
      if (i.ignorable) out.push(h`<button type="button" class="ct-linkbtn" data-a="issIgnore" ${k} data-ign="${i.ignored ? "0" : "1"}">${i.ignored ? "Un-ignore" : "Ignore Issue"}</button>`);
      return out;
    }
    function find(el) { return C.issues(uid, from, to, true).filter(function (i) { return i.key === el.getAttribute("data-key"); })[0]; }
    hd.el.addEventListener("click", function (ev) {
      var el = ev.target.closest("[data-a]");
      if (!el) return;
      var act = el.getAttribute("data-a");
      if (act === "issIgnoreAll") {
        var r = A.ignoreMany(C.issues(uid, from, to), CT.meId());
        if (!r.ok) CT.err(r.error); else CT.toast("Ignored " + CT.plural(r.count, "issue") + ".");
        draw();
      } else if (act === "issIgnore") {
        var iss = find(el);
        if (!iss) return;
        var r2 = A.ignoreIssue(iss, el.getAttribute("data-ign") === "1", CT.meId());
        if (!r2.ok) CT.err(r2.error); else CT.toast(el.getAttribute("data-ign") === "1" ? "Issue ignored." : "Issue is open again.");
        draw();
      } else if (act === "issFix") {
        var is2 = find(el);
        if (!is2) return;
        if (is2.type === "conflict") { CT.conflictModal(is2); return; }
        if (is2.type === "missingRate") { hd.close(); CT.go("settings/payrates", { u: uid }); return; }
        if (is2.type === "pendingTimeOff") { hd.close(); CT.go("timeoff/requests", { r: is2.reqId }); return; }
        if (is2.entryId && C.entryById(is2.entryId)) { CT.entryForm({ uid: uid, entry: C.entryById(is2.entryId), onDone: draw }); return; }
        CT.entryForm({ uid: uid, type: is2.type === "breakMissed" ? "break" : "shift", date: is2.date, onDone: draw });
      }
    });
    hd.el.addEventListener("change", function (ev) {
      if (ev.target.getAttribute("data-c") === "issShowIgn") { show = ev.target.checked; draw(); }
    });
    var unsub = CT.store.subscribe(function () { if (document.body.contains(hd.el)) draw(); else if (unsub) unsub(); });
    draw();
  };

  /* ---------------- the user timesheet page ---------------- */
  function orderOf(clock, period) {
    return C.summaryRows(clock.id, period.start, period.end, null).map(function (r) { return r.user; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
  }
  function entryRow(e, d, uid, s, can, showPay) {
    var eff = C.eff(e);
    var br = e.type === "break";
    var rule = br ? C.breakRule(e.breakId) : null;
    var over = e.end && D.date(e.end) !== D.date(e.start);
    var running = !e.end;
    var min = C.entryMin(e);
    var pend = e.pendingReq ? CT.S().requests.filter(function (r) { return r.id === e.pendingReq && r.status === "pending"; })[0] : null;
    var markers = h`${e.modBy && !e.createdBy ? h`<i class="ct-mk ct-mk-mod" title="Modified by ${CT.userName(e.modBy)} on ${D.fmt(e.modAt, "MMM D, h:mm A")}${e.modFrom ? ". Original: " + D.fmtTime(e.modFrom.start) + " to " + (e.modFrom.end ? D.fmtTime(e.modFrom.end) : "running") : ""}" aria-label="Modified"></i>` : ""}${e.createdBy ? h`<i class="ct-mk ct-mk-adm" title="Created by ${CT.userName(e.createdBy)}" aria-label="Created by admin"></i>` : ""}${over ? h`<span class="ct-moon" title="Overnight shift: ends ${D.fmt(e.end, "ddd MMM D")}">${CT.i("moon", 12)}</span>` : ""}${e.auto ? h`<i class="ct-bang" title="${CT.autoReason(e)}" aria-label="Automatic clock out">!</i>` : ""}`;
    var att = Object.keys(e.att || {}).filter(function (k) { return e.att[k] !== "" && e.att[k] != null; });
    return h`<tr class="ct-entry ${br ? "is-break" : ""} ${s.selEntries[e.id] ? "is-sel" : ""}" data-testid="entry-row" data-eid="${e.id}">
      <td class="ct-chk">${can.edit ? h`<input type="checkbox" data-c="shEntSel" data-uid="${uid}" data-eid="${e.id}" ${s.selEntries[e.id] ? TS.raw("checked") : ""} aria-label="Select entry">` : ""}</td>
      <td><span class="ct-ent-type ${br ? "is-break" : ""}">${CT.i(br ? "coffee" : "clock", 13)}</span> ${br ? h`<span class="ct-ent-br">${rule ? rule.name : "Break"} ${CT.badge(rule && rule.paid ? "Paid" : "Unpaid", rule && rule.paid ? "green" : "gray")}</span>` : h`<span class="ct-ent-job"><i class="ct-dot" style="background:${CT.job(e.jobId) ? CT.job(e.jobId).color : "#94A3B8"}"></i>${CT.jobName(e.jobId, e.subJobId)}</span>`}${pend ? CT.badge("Request pending", "amber") : ""}${e.waived ? CT.badge("Break waived", "gray") : ""}</td>
      <td class="ct-num">${D.fmtTime(e.start)} ${markers}</td><td class="ct-num">${running ? h`<span class="ct-live" data-live-since="${e.start}">Running</span>` : D.fmtTime(e.end) + (over ? " (" + D.fmt(e.end, "ddd") + ")" : "")}</td>
      <td class="ct-r ct-num"><strong>${running ? h`<span data-live-since="${e.start}" data-live-format="hm">${CT.hrs(min)}</span>` : CT.hrs(min)}</strong></td>
      <td class="ct-loc">${e.startLoc ? h`<span title="Clock in location">${CT.i("pin", 12)} ${C.locText(e.startLoc)}</span>` : h`<span class="ct-muted">No location</span>`}${e.endLoc && e.endLoc !== e.startLoc ? h`<span title="Clock out location">${CT.i("pin", 12)} ${C.locText(e.endLoc)}</span>` : ""}${e.outside ? CT.badge("Outside geofence", "amber") : ""}</td>
      <td class="ct-dev">${CT.deviceLabel(e.dev) || "Manual"}${e.devEnd && e.devEnd !== e.dev ? h`<small>${CT.deviceLabel(e.devEnd)}</small>` : ""}</td>
      <td class="ct-notes">${e.employeeNote ? h`<span title="Employee note">${CT.i("message", 12)} ${e.employeeNote}</span>` : ""}${e.managerNote ? h`<span title="Manager note" class="ct-mnote">${CT.i("pen", 12)} ${e.managerNote}</span>` : ""}${att.map(function (k) { return h`<span class="ct-chip-s" title="${k.replace(/^sf_/, "")}">${CT.i("clipboard", 11)} ${String(e.att[k]).slice(0, 24)}</span>`; })}${e.selfieStart || e.selfieEnd ? h`<button type="button" class="ct-linkbtn" data-a="shPhoto" data-eid="${e.id}">${CT.i("camera", 12)} Photo</button>` : ""}</td>
      <td class="ct-ent-a">${can.edit ? h`${W.iconBtn("pen", "shEdit", "Edit entry", 'data-eid="' + e.id + '"')}${W.iconBtn("trash", "shDel", "Delete entry", 'data-eid="' + e.id + '"')}` : ""}${e.modFrom ? W.iconBtn("history", "shHist", "View original times", 'data-eid="' + e.id + '"') : ""}</td></tr>`;
  }
  function dayBlock(d, uid, clock, s, can, showPay, cfg) {
    var dateLbl = D.fmt(d.date, "ddd, MMM D");
    var ls = d.lock;
    var weekend = d.dow === 0 || d.dow === 6;
    var entries = d.entries.filter(function (e) { return e.type === "shift" || e.type === "break"; });
    var to = d.timeOff;
    var sch = d.sched;
    var lockWho = ls.lock ? CT.userName(ls.lock.by) : "";
    var canLock = CT.plan.has("lockDays") && can.lock;
    var rows = [];
    var show = !s.onlyIssues || d.openIssues.length;
    if (!show) return "";
    if (s.hideEmpty && !entries.length && !to.approved.length && !d.holiday) return "";
    rows.push(h`<tr class="ct-dayrow ${ls.locked ? "is-locked" : ""} ${d.date === CT.today() ? "is-today" : ""}" data-testid="day-row" data-date="${d.date}">
      <td class="ct-chk">${canLock ? h`<input type="checkbox" data-c="shDaySel" data-uid="${uid}" data-date="${d.date}" ${s.selDays[d.date] ? TS.raw("checked") : ""} aria-label="Select ${dateLbl}">` : ""}</td>
      <td colspan="2"><div class="ct-daylbl"><button type="button" class="ct-lockbtn ${ls.locked ? "is-locked" : ""}" ${canLock && !ls.closed ? TS.raw('data-a="shLock" data-uid="' + uid + '" data-date="' + d.date + '"') : "disabled"} aria-label="${ls.locked ? "Unlock " : "Lock "}${dateLbl}" title="${ls.locked ? "Locked" + (ls.closed ? " (pay period closed)" : lockWho ? " by " + lockWho : "") + (ls.via === "approval" ? " with the approved timesheet" : "") : "Lock this day"}">${CT.i(ls.locked ? "lock" : "unlock", 14)}</button><strong>${dateLbl}</strong>${weekend ? h`<span class="ct-muted">Weekend</span>` : ""}${d.holiday ? CT.badge(d.holiday.name || "Holiday", "blue") : ""}${to.approved.map(function (t) { return CT.badge((t.policy ? t.policy.name : "Time off") + (t.req.mode === "hours" ? " " + CT.hrs(t.min || 0) : ""), "green"); })}${to.pending.length ? CT.badge("Pending time off", "amber") : ""}${sch.length ? h`<span class="ct-sch" title="Scheduled shifts">${CT.i("calendar", 12)} ${sch.map(function (x) { return D.fmtTime(d.date + "T" + x.start) + "\u2013" + D.fmtTime(d.date + "T" + x.end); }).join(", ")}</span>` : ""}${d.openIssues.length ? h`<span class="ct-issue-ic" title="${d.openIssues.map(function (x) { return x.text; }).join("; ")}">${CT.i("alertCircle", 14)} ${d.openIssues.length}</span>` : ""}${d.overLimit ? CT.badge("Over daily limit", "red") : ""}</div></td>
      <td class="ct-r ct-num"><strong>${d.day.net || to.approved.length ? CT.hrs(d.day.net + d.pay.ptoPaidMin) : ""}</strong></td><td colspan="3" class="ct-daysum">${d.day.unpaidBreakMin ? h`<span>Unpaid breaks ${CT.hrs(d.day.unpaidBreakMin)}</span>` : ""}${d.day.autoBreakMin ? h`<span>Auto break ${CT.hrs(d.day.autoBreakMin)}</span>` : ""}${Object.keys(d.pay.buckets || {}).filter(function (k) { return C.rule(k) && C.rule(k).type !== "regular"; }).map(function (k) { return h`<span class="ct-ot-t">${C.rule(k).name} ${CT.hrs(d.pay.buckets[k])}</span>`; })}${showPay && d.pay.pay ? h`<span class="ct-pay-t">${CT.money(d.pay.pay + (d.pay.ptoPay || 0))}</span>` : ""}</td>
      <td class="ct-ent-a">${can.edit && !ls.locked ? h`${W.iconBtn("plus", "shAdd", "Add shift on " + dateLbl, 'data-uid="' + uid + '" data-date="' + d.date + '" data-type="shift"')}${W.iconBtn("coffee", "shAdd", "Add break on " + dateLbl, 'data-uid="' + uid + '" data-date="' + d.date + '" data-type="break"')}` : ""}</td></tr>`);
    entries.forEach(function (e) { rows.push(entryRow(e, d, uid, s, { edit: can.edit && !ls.locked }, showPay)); });
    if (!entries.length && !to.approved.length && d.workDay && d.date <= CT.today() && !d.holiday) rows.push(h`<tr class="ct-emptyrow"><td></td><td colspan="8">No work recorded</td></tr>`);
    return h`${rows}`;
  }

  CT.userTimesheet = function (clock, uid, route) {
    var u = CT.user(uid);
    var me = CT.meId();
    if (!u || !CT.canManage(me, uid) && me !== uid) return h`${CT.clockHead(clock, "timesheets")}<div class="ct-pad">${CT.noAccess(u ? u.name + "'s timesheet" : "this timesheet")}</div>`;
    var period = CT.curPeriod(clock.id);
    CT.pageMeta = { crumbs: [{ label: "Overview", href: "#/overview" }, { label: "Time Clock", href: "#/timeclock" }, { label: clock.name, href: "#/timeclock/" + clock.id + "/timesheets" }, u.name] };
    return h`<div class="ct-sheetpage">${sheetBody(clock, uid, period, route, { admin: true })}</div>`;
  };

  /** Shared body for admins and the employee web view. opts.self hides the admin chrome. */
  function sheetBody(clock, uid, period, route, opts) {
    var u = CT.user(uid);
    var me = CT.meId();
    var cfg = CT.cfg(clock.id);
    var s = sv(uid);
    var self = !!opts.self;
    var ts = C.timesheet(uid, period.start, period.end);
    var t = ts.totals;
    var st = C.periodStatus(uid, period.start);
    var closed = !period.custom && C.isClosed(clock.id, period.start);
    var showPay = CT.canSeePay(uid);
    var mode = A.mode(uid, me);
    var can = {
      edit: !!mode && !(self && !cfg.tracking.timesheetAccess),
      lock: !self && CT.can("lockDays", { actor: me, clockId: clock.id, target: uid }),
      approve: !self && CT.can("approveTimesheets", { actor: me, clockId: clock.id, target: uid }),
      reopen: !self && CT.can("reopenTimesheets", { actor: me, clockId: clock.id, target: uid }),
      export: !self && CT.can("exportTimesheets", { actor: me, clockId: clock.id, target: uid }),
    };
    var openIssues = ts.issues.filter(function (i) { return !i.ignored; });
    var conflicts = openIssues.filter(function (i) { return i.type === "conflict"; });
    var pend = C.pendingRequests(clock.id, uid);
    var approvalOn = cfg.payroll.approvalOn && CT.plan.has("tsApproval");
    var weeks = {};
    ts.days.forEach(function (d) { var wk = C.weekStart(uid, d.date); (weeks[wk] = weeks[wk] || []).push(d); });
    var order = opts.admin ? orderOf(clock, period) : [];
    var idx = order.map(function (x) { return x.id; }).indexOf(uid);
    var prev = idx > 0 ? order[idx - 1] : null;
    var next = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;
    var selDays = Object.keys(s.selDays).filter(function (k) { return s.selDays[k]; });
    var selEnt = Object.keys(s.selEntries).filter(function (k) { return s.selEntries[k]; });
    var ruleTotals = Object.keys(t.buckets).map(C.rule).filter(function (r) { return r && r.type !== "regular"; });
    var qs = route && route.query && route.query.issues === "1";
    if (!qs) CT.V.issKey = null;
    else if (CT.V.issKey !== window.location.hash) { CT.V.issKey = window.location.hash; CT.after.push(function () { CT.issuesPanel(clock, uid, period.start, period.end); }); }
    var head = h`<div class="ct-sheethead"><div class="ct-sheethead-l">${opts.admin ? h`<a class="ct-back" href="#/timeclock/${clock.id}/timesheets" aria-label="Back to timesheets">${CT.i("arrowLeft", 16)}</a>` : ""}${CT.avatar(u, 44)}<div><h1>${u.name}</h1><p>${u.title || ""} ${CT.badge(CT.roleLabel(u), "blue")}</p></div></div>
      <div class="ct-sheethead-m">${opts.admin ? h`<div class="ct-nextbtns"><button type="button" class="ct-ib" ${prev ? TS.raw('data-a="shNav" data-uid="' + prev.id + '" data-clock="' + clock.id + '"') : "disabled"} aria-label="Previous employee" title="${prev ? prev.name : ""}">${CT.i("chevL", 16)}</button><button type="button" class="ts-btn" ${next ? TS.raw('data-a="shNav" data-uid="' + next.id + '" data-clock="' + clock.id + '"') : "disabled"} data-testid="next-employee">Next employee ${CT.i("chevR", 14)}</button></div>` : ""}${CT.periodButton(clock, period)}</div>
      <div class="ct-sheethead-r">${approvalOn ? h`<span class="ct-pill ${st.submitted || st.approved ? "ct-pill-blue" : ""}" data-testid="submit-pill">${st.submitted || st.approved ? "Submitted" : "Open"}</span><span class="ct-pill ${st.approved ? "ct-pill-green" : ""}" data-testid="approve-pill">${st.approved ? "Approved" : "Open"}</span>${st.exported ? h`<span class="ct-pill ct-pill-purple">Exported</span>` : ""}` : ""}${closed ? CT.badge("Pay period closed", "gray") : ""}</div></div>`;
    var actions = h`<div class="ct-toolbar ct-sheetbar">
      ${can.edit && !closed ? h`<button type="button" class="ts-btn ts-btn-primary" data-a="shAdd" data-uid="${uid}" data-date="${CT.today() >= period.start && CT.today() <= period.end ? CT.today() : period.end}" data-type="shift" data-testid="add-shift">${CT.i("plus", 14)} Add shift</button><button type="button" class="ts-btn" data-a="shAdd" data-uid="${uid}" data-date="${CT.today() >= period.start && CT.today() <= period.end ? CT.today() : period.end}" data-type="break" data-testid="add-break">${CT.i("coffee", 14)} Add break</button><button type="button" class="ts-btn" data-a="shTimeOff" data-uid="${uid}">${CT.i("calendar", 14)} Add time off</button>` : ""}
      ${CT.plan.has("tsIssues") ? h`<button type="button" class="ts-btn ${openIssues.length ? "has-pending" : ""}" data-a="shIssues" data-uid="${uid}" data-clock="${clock.id}" data-testid="review-issues">${CT.i("alertCircle", 14)} Review issues${openIssues.length ? " (" + openIssues.length + ")" : ""}</button>` : ""}
      ${conflicts.length ? h`<button type="button" class="ts-btn" data-a="shConflicts" data-uid="${uid}" data-testid="conflicts-btn">${CT.i("alert", 14)} Conflicts (${conflicts.length})</button>` : ""}
      ${pend.length && !self ? h`<button type="button" class="ts-btn has-pending" data-a="shReqs" data-uid="${uid}" data-clock="${clock.id}">${CT.i("inbox", 14)} ${CT.plural(pend.length, "pending request")}</button>` : ""}<span class="ct-sp"></span>
      <label class="ct-check"><input type="checkbox" data-c="shOnlyIssues" data-uid="${uid}" ${s.onlyIssues ? TS.raw("checked") : ""}> <span>Only days with issues</span></label><label class="ct-check"><input type="checkbox" data-c="shHideEmpty" data-uid="${uid}" ${s.hideEmpty ? TS.raw("checked") : ""}> <span>Hide empty days</span></label>
      ${can.export ? W.btn("Export", "shExport", { icon: "download", attrs: 'data-uid="' + uid + '" data-clock="' + clock.id + '"' }) : ""}
      ${!self && approvalOn && !st.approved && can.approve && !closed ? h`<button type="button" class="ts-btn ts-btn-primary" data-a="shApprove" data-uid="${uid}" data-testid="approve-btn">${CT.i("check", 14)} Approve</button>` : ""}${!self && st.approved && can.reopen && !closed ? h`<button type="button" class="ts-btn" data-a="shReopen" data-uid="${uid}" data-testid="reopen-btn">${CT.i("unlock", 14)} Reopen</button>` : ""}
      ${self && A.canSubmit(uid) && !st.approved && !closed ? (st.submitted ? h`<span class="ct-hint">${CT.i("checkCircle", 14)} Sent for approval</span>` : h`<button type="button" class="ts-btn ts-btn-primary" data-a="shSubmit" data-uid="${uid}" data-testid="submit-ts">Send for Approval</button>`) : ""}</div>`;
    var bulk = selDays.length || selEnt.length ? h`<div class="ct-actionbar" role="region" aria-label="Bulk actions">${selDays.length ? h`<strong>${CT.plural(selDays.length, "day")} selected</strong>${W.btn("Lock days", "shBulkLock", { attrs: 'data-uid="' + uid + '" data-lock="1"', icon: "lock" })}${W.btn("Unlock days", "shBulkLock", { attrs: 'data-uid="' + uid + '" data-lock="0"', icon: "unlock" })}` : ""}${selEnt.length ? h`<strong>${CT.plural(selEnt.length, "entry", "entries")} selected</strong>${W.btn("Delete selected", "shBulkDel", { danger: true, icon: "trash", attrs: 'data-uid="' + uid + '"' })}` : ""}<button type="button" class="ct-linkbtn" data-a="shClearSel" data-uid="${uid}">Clear</button></div>` : "";
    var tiles = h`<div class="ct-tiles"><div class="ct-tile"><span>Total hours</span><strong>${CT.hrs(t.paidMin)}</strong></div><div class="ct-tile"><span>Regular</span><strong>${CT.hrs(t.regMin)}</strong></div>${ruleTotals.map(function (r) { var m = (t.buckets[r.id] || 0) + (t.additional[r.id] || 0); return h`<div class="ct-tile"><span>${r.name}</span><strong class="ct-red">${CT.hrs(m)}</strong></div>`; })}<div class="ct-tile"><span>Paid time off</span><strong class="ct-green">${CT.hrs(t.ptoPaidMin)}</strong></div><div class="ct-tile"><span>Breaks</span><strong>${CT.hrs(t.breakPaid + t.breakUnpaid + t.breakAuto)}</strong><small>${CT.hrs(t.breakUnpaid + t.breakAuto)} unpaid</small></div><div class="ct-tile"><span>Days worked</span><strong>${t.daysWorked}</strong></div>${showPay ? h`<div class="ct-tile"><span>Total pay</span><strong>${t.missingRate ? "No rate" : CT.money(t.pay + t.ptoPay)}</strong></div>` : ""}</div>`;
    var pendBanner = pend.length && !self ? h`` : "";
    var body = h`<div class="ct-tablewrap" data-scroll="sheet-${uid}"><table class="ct-table ct-sheet" data-testid="user-sheet"><thead><tr><th class="ct-chk"></th><th>Entry</th><th>Start</th><th>End</th><th class="ct-r">Hours</th><th>Location</th><th>Device</th><th>Notes</th><th></th></tr></thead><tbody>${Object.keys(weeks).sort().map(function (wk) {
      var days = weeks[wk];
      var wMin = ts.weekMin[wk] || 0;
      var partial = days.length < 7;
      return h`<tr class="ct-weekrow"><td></td><td colspan="3"><strong>Week of ${D.fmt(wk, "MMM D")} \u2013 ${D.fmt(D.addDays(wk, 6), "MMM D")}</strong>${partial ? h`<span class="ct-hint" title="This week continues outside the selected range, so overtime is counted from the full week.">Incomplete week</span>` : ""}</td><td class="ct-r ct-num"><strong>${CT.hrs(wMin)}</strong></td><td colspan="4" class="ct-daysum">Weekly total${can.edit && !closed && wMin < 2400 ? h` <button type="button" class="ct-linkbtn" data-a="shAddHours" data-uid="${uid}" data-date="${days[days.length - 1].date}">Add hours</button>` : ""}</td></tr>${days.map(function (d) { return dayBlock(d, uid, clock, s, can, showPay, cfg); })}`;
    })}</tbody>
      <tfoot><tr><td></td><td colspan="3"><strong>Period total</strong></td><td class="ct-r ct-num"><strong>${CT.hrs(t.paidMin)}</strong></td><td colspan="4">${showPay ? h`<strong>${CT.money(t.pay + t.ptoPay)}</strong> total pay` : ""}</td></tr></tfoot></table></div>`;
    var polOt = C.policyAt(uid, "ot", period.end);
    var tzLine = h`<p class="ct-hint" data-testid="tz-label">Times shown in ${CT.tzLabel()} (${CT.S().company.timezone})</p>`;
    var weightedNote = polOt && polOt.weighted ? h`<p class="ct-hint" data-testid="weighted-ot-note">Overtime uses the week's weighted average rate when you work multiple jobs at different pay rates.</p>` : "";
    return h`${head}${tzLine}${weightedNote}${actions}${tiles}${bulk}${pendBanner}${body}`;
  }
  CT.sheetBody = sheetBody;

  /* ---------------- handlers ---------------- */
  function uidOf(el) { return el.getAttribute("data-uid"); }
  CT.on("shNav", function (el) { CT.go("timeclock/" + el.getAttribute("data-clock") + "/timesheets/" + uidOf(el)); });
  CT.on("shAdd", function (el) { CT.entryForm({ uid: uidOf(el), type: el.getAttribute("data-type"), date: el.getAttribute("data-date") }); });
  CT.on("shEdit", function (el) { var e = C.entryById(el.getAttribute("data-eid")); if (e) CT.entryForm({ uid: e.userId, entry: e }); });
  CT.on("shDel", function (el) { CT.deleteEntryFlow(el.getAttribute("data-eid")); });
  CT.on("shHist", function (el) {
    var e = C.entryById(el.getAttribute("data-eid"));
    if (!e || !e.modFrom) return;
    CT.info("Original times", h`<p>${CT.userName(e.userId)}, ${D.fmt(e.start, "ddd MMM D")}</p><dl class="ct-kv"><div><dt>Original</dt><dd>${D.fmtTime(e.modFrom.start)} \u2013 ${e.modFrom.end ? D.fmtTime(e.modFrom.end) : "running"}</dd></div><div><dt>Now</dt><dd>${D.fmtTime(e.start)} \u2013 ${e.end ? D.fmtTime(e.end) : "running"}</dd></div><div><dt>Changed by</dt><dd>${e.modBy ? CT.userName(e.modBy) : "Unknown"} on ${e.modAt ? D.fmt(e.modAt, "MMM D, h:mm A") : ""}</dd></div></dl>`, "sm");
  });
  CT.on("shPhoto", function (el) {
    var e = C.entryById(el.getAttribute("data-eid"));
    if (!e) return;
    CT.info("Clock photos", h`<div class="ct-photos">${[["Clock in", e.selfieStart, e.start], ["Clock out", e.selfieEnd, e.end]].filter(function (x) { return x[1]; }).map(function (x) { return h`<figure><img alt="${x[0]} photo of ${CT.userName(e.userId)}" src="${x[1]}" width="200"><figcaption>${x[0]}: ${D.fmtTime(x[2])}</figcaption></figure>`; })}</div>`, "md");
  });
  CT.onChange("shDaySel", function (el) { sv(uidOf(el)).selDays[el.getAttribute("data-date")] = el.checked; CT.scheduleRender(); });
  CT.onChange("shEntSel", function (el) { sv(uidOf(el)).selEntries[el.getAttribute("data-eid")] = el.checked; CT.scheduleRender(); });
  CT.on("shClearSel", function (el) { var s = sv(uidOf(el)); s.selDays = {}; s.selEntries = {}; CT.scheduleRender(); });
  CT.onChange("shOnlyIssues", function (el) { sv(uidOf(el)).onlyIssues = el.checked; CT.scheduleRender(); });
  CT.onChange("shHideEmpty", function (el) { sv(uidOf(el)).hideEmpty = el.checked; CT.scheduleRender(); });
  CT.on("shLock", function (el) {
    var uid = uidOf(el);
    var date = el.getAttribute("data-date");
    var locked = C.lockState(uid, date).locked;
    var r = A.lockDay(uid, date, !locked, {});
    if (!r.ok) { if (r.error) CT.err(r.error); return; }
    CT.toast(locked ? "Day unlocked. Employees can edit it again." : "Day locked. Nobody can add or edit time on " + D.fmt(date, "MMM D") + ".");
  });
  CT.on("shBulkLock", function (el) {
    var uid = uidOf(el);
    var s = sv(uid);
    var dates = Object.keys(s.selDays).filter(function (k) { return s.selDays[k]; });
    var lock = el.getAttribute("data-lock") === "1";
    var r = A.lockDays(uid, dates, lock, CT.meId());
    if (!r.ok) { CT.err(r.error); return; }
    s.selDays = {};
    CT.toast((lock ? "Locked " : "Unlocked ") + CT.plural(r.count, "day") + ".");
  });
  CT.on("shBulkDel", function (el) {
    var uid = uidOf(el);
    var s = sv(uid);
    var ids = Object.keys(s.selEntries).filter(function (k) { return s.selEntries[k]; });
    CT.ask({ title: "Delete " + CT.plural(ids.length, "entry", "entries") + "?", message: "This can't be undone.", confirmLabel: "Delete", danger: true }).then(function (yes) {
      if (!yes) return;
      var r = A.bulkDelete(uid, ids, CT.meId());
      if (!r.ok) { CT.err(r.error); return; }
      s.selEntries = {};
      CT.toast("Deleted " + CT.plural(r.count, "entry", "entries") + ".");
      if (r.warn) CT.err(r.warn);
    });
  });
  CT.on("shAddHours", function (el) {
    var uid = uidOf(el);
    var date = el.getAttribute("data-date");
    CT.form({ title: "Add hours", intro: "Adds a shift on " + D.fmt(date, "ddd MMM D") + " starting at the default start time.", fields: [{ name: "hours", label: "Hours to add", type: "number", min: 0.25, max: 16, step: 0.25, value: 8, required: true }], submitLabel: "Add hours", onSubmit: function (v) {
      var r = A.addHours(uid, date, Math.round(v.hours * 60), CT.meId());
      if (!r.ok) return r.error;
      CT.toast("Added " + CT.hrs(Math.round(v.hours * 60)) + " hours.");
      return true;
    } });
  });
  CT.on("shIssues", function (el) { var clock = CT.clock(el.getAttribute("data-clock")); var p = CT.curPeriod(clock.id); CT.issuesPanel(clock, uidOf(el), p.start, p.end); });
  CT.on("shConflicts", function (el) {
    var uid = uidOf(el);
    var clock = CT.clockOf(uid);
    var p = CT.curPeriod(clock.id);
    var list = C.conflicts(uid, p.start, p.end);
    if (!list.length) { CT.toast("No conflicts."); return; }
    if (list.length === 1) { CT.conflictModal(list[0]); return; }
    CT.issuesPanel(clock, uid, p.start, p.end);
  });
  CT.on("shReqs", function (el) { CT.openRequests(el.getAttribute("data-clock"), uidOf(el)); });
  CT.on("shApprove", function (el) {
    var uid = uidOf(el);
    var clock = CT.clockOf(uid);
    var p = CT.curPeriod(clock.id);
    var open = C.issues(uid, p.start, p.end).filter(function (i) { return i.type === "conflict"; });
    if (open.length) { CT.err("Resolve the " + CT.plural(open.length, "conflict") + " before approving this timesheet."); return; }
    CT.approveFlow([uid], p);
  });
  CT.on("shReopen", function (el) {
    var uid = uidOf(el);
    var clock = CT.clockOf(uid);
    var p = CT.curPeriod(clock.id);
    CT.ask({ title: "Reopen " + CT.userName(uid) + "'s timesheet?", message: "Approval is removed and the days locked by approval are unlocked. " + CT.firstName(uid) + " has to submit again.", confirmLabel: "Reopen timesheet" }).then(function (yes) {
      if (!yes) return;
      var r = A.reopen(uid, p.start, {});
      if (!r.ok) { CT.err(r.error); return; }
      CT.toast("Timesheet reopened.");
    });
  });
  CT.on("shSubmit", function (el) {
    var uid = uidOf(el);
    var clock = CT.clockOf(uid);
    var p = CT.curPeriod(clock.id);
    var openIss = C.issues(uid, p.start, p.end).filter(function (i) { return i.type === "conflict"; });
    if (openIss.length) { CT.err("Fix the overlapping entries before you submit. Open Conflicts."); return; }
    var go = function () {
      var r = A.submit(uid, p.start, CT.meId());
      if (!r.ok) { CT.err(r.error); return; }
      CT.toast("Timesheet sent for approval.");
      if (r.warn) CT.err(r.warn);
    };
    if (CT.today() <= p.end) CT.ask({ title: "Pay period isn't over yet", message: "You can send your timesheet now, but hours you add later will undo the submission.", confirmLabel: "Send anyway" }).then(function (y) { if (y) go(); });
    else go();
  });
  CT.on("shTimeOff", function (el) { CT.timeOffRequestForm ? CT.timeOffRequestForm({ uid: uidOf(el) }) : CT.go("timeoff/requests"); });
  CT.on("shExport", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var uid = uidOf(el);
    var p = CT.curPeriod(clock.id);
    TS.ui.menu(el, [
      { label: "Export as PDF", onClick: function () { CT.exportPdf(clock, p, [uid], false); } },
      { label: "Export as Excel (.xls)", onClick: function () { CT.exportTimesheets(clock, p, [uid], "xls"); } },
      { label: "Export as CSV", onClick: function () { CT.exportTimesheets(clock, p, [uid], "csv"); } },
    ], { align: "right" });
  });
})();
