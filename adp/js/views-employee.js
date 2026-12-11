/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: employee views (MyADP-style Home, Timecard, Schedule, Time Off, Attendance, Profile, Pay, Benefits). */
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
  function S() { return ADP.st(); }
  function me() { return S().session.userId; }
  function today() { return TS.clock.today(); }
  function selPeriodId() { var q = UI.q(); return q.period || (V.period && E.period(V.period) ? V.period : E.curPeriod().id); }

  /* ---------------- punching (shared by Home) ---------------- */
  ADP.punchState = function (empId) {
    var open = E.openPair(empId);
    var tdy = E.pairsIn(empId, today(), today()).filter(function (x) { return x.inAt && !x.adj; }).sort(function (a, b) { return a.inAt < b.inAt ? -1 : 1; });
    var last = tdy[tdy.length - 1];
    return { open: open, pairs: tdy, onMeal: !open && !!last && last.outType === "lunch" };
  };
  ADP.doPunch = function (type, o, done) {
    o = Object.assign({ source: "Web" }, o || {});
    var r = A.punch(me(), type, o);
    if (r.needAttest) {
      var m = UI.modal({
        title: "Attestation", size: "sm", closeOnBackdrop: false,
        body: h`<p class="adp-q">${r.needAttest.question}</p>`,
        actions: [{ label: "No", id: "no", onClick: function () { ADP.doPunch(type, Object.assign({}, o, { attest: { answer: "No", question: r.needAttest.question } }), done); } }, { label: "Yes", id: "yes", primary: true, onClick: function () { ADP.doPunch(type, Object.assign({}, o, { attest: { answer: "Yes", question: r.needAttest.question } }), done); } }],
      });
      return;
    }
    V.punchMsg = r;
    UI.flash(r);
    if (done) done(r);
    ADP.render();
  };
  function transferDialog(done) {
    var s = S();
    var p = ADP.me();
    var cur = E.openPair(p.id) || { dept: p.deptCode, job: p.jobId, loc: p.locId };
    UI.formModal({
      title: "Change Work (Transfer)", saveLabel: "Transfer",
      body: h`<div class="adp-form">${UI.field("Department", UI.select("dept", s.laborCats.depts.map(function (d) { return { value: d.code, label: d.code + " - " + d.name }; }), cur.dept))}${UI.field("Job", UI.select("job", s.laborCats.jobs.map(function (j) { return { value: j.id, label: j.name }; }), cur.job))}${UI.field("Location", UI.select("loc", s.laborCats.locs.filter(function (l) { return l.active; }).map(function (l) { return { value: l.id, label: l.code + " " + l.name }; }), cur.loc))}</div>`,
      save: function (v) { var r = A.punch(me(), "transfer", { source: done && done.source || "Web", labor: { dept: v.dept, job: v.job, loc: v.loc } }); return r; },
    });
  }
  function yourTime(p) {
    var ps = ADP.punchState(p.id);
    var per = E.periodOf(today());
    var tc = per ? E.timecard(p.id, per.id) : null;
    var clocking = p.entryType === "clocking" || p.entryType === "time";
    var msg = V.punchMsg && !V.punchMsg.ok ? UI.callout("err", V.punchMsg.error) : "";
    var body;
    if (!clocking) {
      body = h`<p class="adp-muted">${p.entryType === "view" ? "You are a View Only employee. Your time is not recorded here." : "You are not required to clock in or out. Your time entry type is " + (p.entryType === "hours" ? "Hours-Based" : "Exception") + ". Enter non-worked time on your timecard."}</p>${UI.btn("Open Timecard", "nav-timecard", { cls: "primary" })}`;
    } else {
      var rows = ps.pairs.map(function (x) { return h`<li class="adp-punch"><span class="adp-pdot"></span><span>In <b>${UI.time(x.inAt)}</b></span>${x.outAt ? h`<span>Out <b>${UI.time(x.outAt)}</b>${x.outType === "lunch" ? " (Lunch)" : ""}</span>` : h`<span class="adp-run">working <b data-live-since="${x.inAt}" data-live-format="hm">0:00</b></span>`}${UI.icon("check", 16, "adp-okic")}</li>`; });
      var main = ps.open ? UI.btn("CLOCK OUT", "e-punch", { cls: "blue xl", data: { type: "out" }, id: "btn-clock-out" }) : ps.onMeal ? UI.btn("START WORK", "e-punch", { cls: "primary xl", data: { type: "mealEnd" }, id: "btn-clock-in" }) : UI.btn("CLOCK IN", "e-punch", { cls: "primary xl", data: { type: "in" }, id: "btn-clock-in" });
      body = h`${msg}<div class="adp-clockrow"><div class="adp-clock-time" data-live-clock="h:mm:ss A"></div>${main}</div>${ps.open ? h`<div class="adp-clock-sec">${UI.btn("Start Meal", "e-punch", { cls: "sm", data: { type: "mealStart" }, icon: "meal" })}${UI.btn("Change Work (Transfer)", "e-transfer", { cls: "sm", icon: "transfer" })}${UI.btn("Clock out: No Lunch", "e-punch", { cls: "sm", data: { type: "out", nolunch: "1" } })}</div>` : ""}<ul class="adp-punches" aria-label="Today's punches">${rows.length ? rows : h`<li class="adp-muted">No punches recorded today.</li>`}</ul>`;
    }
    var tot = tc ? (E.status(p.id, per.id), tc.total.paid) : 0;
    return UI.card("Your Time", h`${body}<div class="adp-tile-f"><span>Pay period total: <b>${UI.hm(tot)}</b></span>${UI.nav("Go to Timecard", "/time/timecard")}</div>`, null, "adp-tile");
  }
  ADP.on("e-punch", function (el) { ADP.doPunch(el.getAttribute("data-type"), { noLunch: el.getAttribute("data-nolunch") === "1" }); });
  ADP.on("e-transfer", function () { transferDialog({ source: "Web" }); });
  ADP.on("nav-timecard", function () { UI.go("/time/timecard"); });

  /* ---------------- Things to Do ---------------- */
  ADP.thingsToDo = function (uid, role) {
    var s = S();
    var out = [];
    var p = E.person(uid);
    var per = E.curPeriod();
    var st = E.status(uid, per.id);
    var needApprove = st.empRequired && !st.empApproved && today() >= D.addDays(per.end, -1);
    if (needApprove) out.push({ k: "approve", title: "You have a timecard that needs to be submitted", sub: "Pay period " + UI.periodLabel(per), link: "/time/timecard", cta: "Approve Timecard" });
    s.swaps.filter(function (x) { return x.toEmp === uid && x.status === "Awaiting coworker"; }).forEach(function (x) { var sh = TS.byId(s.shifts, x.shiftId); out.push({ k: "swap", title: E.name(x.fromEmp) + " asked to swap " + D.fmt(sh.date, "ddd MMM D"), sub: UI.time(sh.date + "T" + sh.start) + " - " + UI.time(sh.date + "T" + sh.end), link: "/time/schedule", cta: "Accept or decline" }); });
    s.timeOffReq.filter(function (r) { return r.empId === uid && r.partial && !r.partial.accepted && r.status === "Approved"; }).forEach(function (r) { out.push({ k: "partial", title: "Time off partially approved", sub: D.fmt(r.from, "MMM D") + " - " + D.fmt(r.to, "MMM D"), link: "/time/timeoff", cta: "Review" }); });
    if (role === "Manager" || role === "Practitioner") {
      var team = E.visibleEmps(uid, role);
      var toApprove = team.filter(function (id) { var x = E.status(id, per.id); return x.mgrRequired && x.mgr !== "Approved" && x.empApproved; });
      if (toApprove.length) out.push({ k: "tc", title: toApprove.length + " timecard" + (toApprove.length > 1 ? "s" : "") + " to approve", sub: toApprove.map(E.name).join(", "), link: "/team/totals", cta: "Open Totals Summary" });
      var exc = TS.sum(team, function (id) { return E.unresolved(E.timecard(id, per.id)).filter(function (e) { return e.severity !== "Message"; }).length; });
      if (exc) out.push({ k: "exc", title: exc + " exception" + (exc > 1 ? "s" : "") + " to review", sub: "Exceptions By Employee", link: "/team/exceptions", cta: "Review" });
      var tor = s.timeOffReq.filter(function (r) { return r.status === "Pending" && team.indexOf(r.empId) !== -1; });
      if (tor.length) out.push({ k: "to", title: tor.length + " time off request" + (tor.length > 1 ? "s" : "") + " pending", sub: tor.map(function (r) { return E.name(r.empId); }).join(", "), link: "/team/timeoff", cta: "Review" });
      s.swaps.filter(function (x) { return x.status === "Awaiting supervisor" && team.indexOf(x.fromEmp) !== -1; }).forEach(function (x) { var sh = TS.byId(s.shifts, x.shiftId); out.push({ k: "swapa", title: "Shift swap to approve: " + E.name(x.fromEmp) + " and " + E.name(x.toEmp), sub: D.fmt(sh.date, "ddd MMM D"), link: "/team/schedules", cta: "Approve or reject" }); });
      var sr = s.shiftRequests.filter(function (x) { return x.status === "Pending" && team.indexOf(x.empId) !== -1; });
      if (sr.length) out.push({ k: "sr", title: sr.length + " open shift request" + (sr.length > 1 ? "s" : ""), sub: sr.map(function (x) { return E.name(x.empId); }).join(", "), link: "/team/schedules", cta: "Review" });
      var pc = s.pendingChanges.filter(function (x) { return x.status === "Pending" && team.indexOf(x.empId) !== -1; });
      if (pc.length) out.push({ k: "pc", title: pc.length + " pending timecard change" + (pc.length > 1 ? "s" : ""), sub: "Employee correction requests", link: "/team/pending", cta: "Review" });
      var att = s.attendance.notes.filter(function (x) { return !x.read && team.indexOf(x.empId) !== -1; });
      if (att.length) out.push({ k: "att", title: att.length + " unread attendance notification" + (att.length > 1 ? "s" : ""), sub: "Late Arrival and Absence", link: "/team/attendance", cta: "Read" });
    }
    if (role === "Practitioner" && A.can("prepare.payroll")) {
      var cs = per.status;
      if (cs === "Open" && today() >= D.addDays(per.end, -1)) out.push({ k: "pfp", title: "Prepare for Payroll", sub: "Pay period ends " + D.fmt(per.end, "dddd MMM D") + ". Check date " + D.fmt(per.checkDate, "ddd MMM D") + ".", link: "/prepare", cta: "Start Preparation" });
      if (cs === "Locked" && A.can("payroll.cycle")) out.push({ k: "cycle", title: "Pay cycle locked: run payroll", sub: "Import hours in Process > Payroll > Payroll Cycle.", link: "/process/payroll", cta: "Open Payroll Cycle" });
      if (cs === "Locked" && A.can("period.move") && A.cycleFor(per.id) && A.cycleFor(per.id).step === "Processed") out.push({ k: "move", title: "Payroll processed: move to the next period", sub: "Time & Attendance is waiting.", link: "/time/cycles", cta: "Move to Next Period" });
    }
    return out;
  };
  function thingsCard(uid, role) {
    var list = ADP.thingsToDo(uid, role);
    return UI.card("Things to Do", list.length ? h`<ul class="adp-todo">${list.map(function (t) { return h`<li><div><b>${t.title}</b><span class="adp-muted">${t.sub}</span></div>${UI.nav(t.cta, t.link.split("?")[0], t.link.indexOf("?") === -1 ? {} : Object.fromEntries(new URLSearchParams(t.link.split("?")[1])), "adp-btn sm")}</li>`; })}</ul>` : UI.empty("You are all caught up", "No timecards need attention."), null, "adp-tile");
  }
  /** ADP Assist style anomaly callouts. */
  ADP.assist = function (uid) {
    var per = E.curPeriod();
    var tc = E.timecard(uid, per.id);
    var out = [];
    E.unresolved(tc).filter(function (e) { return e.type === "Missed Punch"; }).forEach(function (e) { out.push({ t: "ADP Assist noticed a possible missed punch on " + D.fmt(e.date, "dddd MMM D") + ".", s: "You clocked in at " + UI.time(TS.byId(S().pairs, e.pairId).inAt) + " but there is no clock out." }); });
    tc.weeks.forEach(function (w) { if (w.start <= today() && w.end >= today() && w.worked >= 36 * 60) out.push({ t: "You have worked " + TS.dur.hm(w.worked) + " this week.", s: "Overtime applies after 40:00 in a workweek." }); });
    return out.slice(0, 3);
  };

  /* ---------------- Employee Home ---------------- */
  R("/home", {
    title: "Home", roles: ["Employee", "Manager", "Practitioner"], help: "Your Time shows your clock; Things to Do lists what needs your attention.",
    render: function (q, role) {
      if (role === "Manager") return ADP.views.teamDashboard(q);
      if (role === "Practitioner") return ADP.views.practHome(q);
      var p = ADP.me();
      var per = E.curPeriod();
      var assist = ADP.assist(p.id);
      var inbox = A.myNotifications().filter(function (n) { return ["Attendance", "Time Off", "Schedule", "Pending Changes", "Payroll", "Shift Swap", "Timecard", "Overtime"].indexOf(n.kind) !== -1; }).slice(0, 5);
      var bal = p.policies.map(E.policy).filter(function (x) { return x.requestable; });
      var hasProg = !!E.cls(p).attendanceProgramId;
      return h`<div class="adp-page"><h1 class="adp-h1">Good ${new Date().getHours() < 12 ? "morning" : "day"}, ${p.name.split(" ")[0]}</h1>
        ${assist.length ? h`<div class="adp-assist">${UI.icon("star", 16)}<div><b>ADP Assist</b>${assist.map(function (a) { return h`<div>${a.t} <span class="adp-muted">${a.s}</span></div>`; })}</div></div>` : ""}
        <div class="adp-g2">
          <div>${yourTime(p)}${thingsCard(p.id, "Employee")}</div>
          <div>${UI.card("Time Off", h`<table class="adp-tbl adp-tbl-sm"><thead><tr><th>Plan</th><th class="r">Available</th></tr></thead><tbody>${bal.map(function (pol) { var b = E.balance(p.id, pol.id); return h`<tr><td>${pol.name}</td><td class="r adp-num">${b.balance.toFixed(2)} hrs</td></tr>`; })}</tbody></table><div class="adp-tile-f">${UI.btn("REQUEST TIME OFF", "e-request-to", { cls: "primary" })}${UI.nav("VIEW TIME OFF REQUESTS", "/time/timeoff", { tab: "requests" })}</div><p class="adp-hint">Scheduled requests are not included in the balance.</p>`, null, "adp-tile")}
          ${UI.card("Attendance", h`<p class="adp-muted">${hasProg ? "Let your supervisor know if you will be late or absent." : "You are currently not assigned to an Attendance Program."}</p><div class="adp-tile-f">${UI.btn("Late Arrival", "e-att", { data: { type: "Late Arrival" } })}${UI.btn("Absence", "e-att", { data: { type: "Absence" } })}${UI.nav("My Attendance", "/time/attendance")}</div>`, null, "adp-tile")}
          ${UI.card("Inbox", inbox.length ? h`<ul class="adp-inbox">${inbox.map(function (n) { return h`<li class="${n.read ? "" : "unread"}"><b>${n.title}</b><span>${n.body}</span><i>${UI.stamp(n.at)}</i></li>`; })}</ul>` : UI.empty("Your inbox is empty"), null, "adp-tile")}
          ${UI.card("Your Pay", (function () { var ps = (S().payStatements || []).filter(function (x) { return x.empId === p.id; }).sort(function (a, b) { return a.checkDate < b.checkDate ? 1 : -1; })[0]; return ps ? h`<p>Last check date <b>${UI.date(ps.checkDate)}</b>: gross <b>${TS.money(ps.gross)}</b>, net <b>${TS.money(ps.net)}</b>.</p>${UI.nav("View pay statements", "/pay")}` : h`<p class="adp-muted">No pay statements yet.</p>`; })(), null, "adp-tile")}</div>
        </div></div>`;
    },
  });
  ADP.on("e-request-to", function () { ADP.requestTimeOffDialog(); });
  ADP.on("e-att", function (el) {
    var type = el.getAttribute("data-type");
    UI.formModal({
      title: type === "Late Arrival" ? "Report a Late Arrival" : "Report an Absence", saveLabel: "Submit",
      body: h`<div class="adp-form">${UI.field("Date", UI.input("date", today(), { type: "date" }))}${type === "Late Arrival" ? UI.field("Expected arrival time", UI.input("expected", "9:30 AM")) : ""}${UI.field("Reason", UI.textarea("reason", "", { ph: "For example: doctor appointment" }))}</div>`,
      save: function (v) { var r = A.fileAttendance(me(), type, { date: v.date, expected: v.expected, reason: v.reason }); if (r.ok) { r.message = type + " reported. Confirmation number " + r.conf + "."; } return r; },
    });
  });

  /* ---------------- Employee Timecard (MyADP) ---------------- */
  function dayCell(p, tc, d, st, canEnter) {
    var rows = d.rows.filter(function (r) { return !r.gen || r.gen === "schedule"; });
    var editable = d.rows.filter(function (r) { return r.pair && !r.pair.inAt && !r.pair.adj && !r.pair.reqId; });
    var clockRows = d.rows.filter(function (r) { return r.pair && r.pair.inAt; });
    var holiday = d.holiday;
    var ghost = !d.rows.some(function (r) { return r.pair; }) && d.sched && d.date >= tc.period.start ? UI.time(d.date + "T" + d.sched[0].start) + " - " + UI.time(d.date + "T" + d.sched[d.sched.length - 1].end) : "";
    var codes = Object.keys(d.codes).filter(function (c) { return c !== "REG" || p.payType !== "salary"; });
    var flagTitle = d.flag === "under" ? "Worked " + UI.hm(d.worked) + ", less than scheduled (" + UI.hm(d.schedMin) + ")" : d.flag === "over" ? "Worked " + UI.hm(d.worked) + ", more than scheduled (" + UI.hm(d.schedMin) + ")" : "";
    var hasData = d.rows.some(function (r) { return r.pair || r.gen === "holiday"; });
    return h`<div class="adp-day${D.isWeekend(d.date) ? " we" : ""}${d.date === today() ? " today" : ""}" data-date="${d.date}">
      <div class="adp-day-h"><b>${D.fmt(d.date, "ddd")}</b> <span>${D.fmt(d.date, "M/D")}</span>${d.flag ? h`<span class="adp-flag" title="${flagTitle}" role="img" aria-label="${flagTitle}">${UI.icon("flag", 13)}</span>` : ""}</div>
      <div class="adp-day-hrs">${d.paid ? UI.hm(d.paid) : ""}</div>
      ${holiday ? h`<div class="adp-day-hol">${holiday}</div>` : ""}
      ${clockRows.map(function (r) { return h`<div class="adp-day-p${r.open ? " red" : ""}" title="${r.pair.outType === "lunch" ? "Out for lunch" : ""}">${UI.time(r.pair.inAt).replace(" ", "").toLowerCase()}-${r.pair.outAt ? UI.time(r.pair.outAt).replace(" ", "").toLowerCase() : r.open ? "missing" : "in"}</div>`; })}
      ${codes.map(function (c) { return c === "REG" && !d.rows.some(function (r) { return r.pair && !r.pair.inAt; }) && clockRows.length ? "" : h`<div class="adp-day-c"><span>${c}</span> ${E.code(c).type === "units" ? "" : UI.hm(d.codes[c])}</div>`; })}
      ${Object.keys(d.units).map(function (c) { return h`<div class="adp-day-c"><span>${c}</span> ${TS.num(d.units[c], 0)} mi</div>`; })}
      ${ghost && !hasData ? h`<div class="adp-ghost" title="Scheduled">${ghost}</div>` : ""}
      ${d.rows.some(function (r) { return r.gen === "schedule"; }) ? h`<div class="adp-ghost" title="Generated from your schedule">${UI.hm(d.worked)} scheduled</div>` : ""}
      ${canEnter ? h`<div class="adp-day-a">${hasData && editable.length ? h`<button type="button" class="adp-ic-btn" data-act="e-entry" data-date="${d.date}" data-mode="edit" aria-label="Edit ${D.fmt(d.date, "MMM D")}" title="Edit">${UI.icon("pencil", 14)}</button>` : ""}<button type="button" class="adp-ic-btn" data-act="e-entry" data-date="${d.date}" data-mode="add" aria-label="Add time on ${D.fmt(d.date, "MMM D")}" title="Add">${UI.icon("plus", 14)}</button></div>` : ""}
    </div>`;
  }
  function approvalCard(p, per, st, tc, closed) {
    var ts = E.tcState(p.id, per.id);
    if (closed) return UI.callout("info", h`This pay period is closed. ${S().pairs.some(function (x) { return x.empId === p.id && x.adj && x.date >= per.start && x.date <= per.end; }) ? "A payroll adjustment was entered for you." : ""}`);
    if (!st.empRequired) return UI.callout("info", p.entryType === "view" ? "Your time entry type is View Only." : "You do not need to approve this timecard. Your regular hours are paid automatically (Automatic Pay).");
    if (st.signedOff) return UI.callout("ok", "This timecard was signed off on " + UI.stamp(ts.signedOff.at) + ".");
    if (st.empApproved) {
      var appr = st.approvers.length ? " Your manager (" + st.approvers.map(E.name).join(", ") + ") approved it." : "";
      return h`<div class="adp-callout adp-c-ok" id="adp-approved">${UI.icon("ok", 18)}<div><b>Timecard approved</b> on ${UI.stamp(st.empApproved.at)}${st.empApproved.onBehalf ? " (by your manager on your behalf)" : ""}.${appr}${st.approvedItems && st.approvedItems >= st.items ? "" : ""}</div>${UI.btn("Remove Timecard Approval", "e-unapprove", { cls: "sm", id: "btn-remove-approval" })}</div>`;
    }
    var isEnd = today() >= D.addDays(per.end, -1);
    var errs = st.errors;
    return h`<div class="adp-callout adp-c-${isEnd ? "warn" : "info"}" id="adp-needapprove">${UI.icon(isEnd ? "warn" : "info", 18)}<div><b>${isEnd ? "You have timecards that need to be submitted." : "Approve your timecard when your last shift of the period is done."}</b> ${errs ? "Your timecard has a missed punch. Your manager must correct it before you can approve." : "Approving confirms the hours are accurate."}</div>${UI.btn("Approve Timecard", "e-approve", { cls: "primary", id: "btn-approve", disabled: false })}</div>`;
  }
  R("/time/timecard", {
    title: "Timecard", roles: ["Employee", "Manager", "Practitioner"], help: "Your Timecard shows Total Time, Week Summary, Pay Code Summary and a Weekly Calendar. Use + to add non-worked time and Approve Timecard when it is accurate.",
    render: function (q) {
      var p = ADP.me();
      var pid = selPeriodId();
      V.period = pid;
      var per = E.period(pid);
      var tc = E.timecard(p.id, pid);
      var st = E.status(p.id, pid);
      var closed = per.status === "Closed";
      var cls = E.cls(p);
      var view = V.tcView || "calendar";
      var canEnter = !closed && p.entryType !== "view";
      var idx = S().periods.indexOf(per);
      var codes = Object.keys(tc.total.codes).filter(function (c) { return !(cls.timeGen === "autopay" && c === "REG"); });
      var salaried = cls.timeGen === "autopay";
      var adjs = tc.adjustmentsFor;
      return h`<div class="adp-page">
        <div class="adp-ph"><h1 class="adp-h1">Timecard</h1><div class="adp-toggle" role="tablist"><span class="on">Timecard</span>${UI.nav("Schedule", "/time/schedule")}</div>
          <div class="adp-pp"><button type="button" class="adp-ic-btn" data-act="e-pp" data-dir="-1" aria-label="Previous pay period" ${idx <= 0 ? "disabled" : ""}>${UI.icon("chevron", 14, "flip")}</button>${UI.periodSelect("period", pid, "e-period")}<button type="button" class="adp-ic-btn" data-act="e-pp" data-dir="1" aria-label="Next pay period" ${idx >= S().periods.length - 1 ? "disabled" : ""}>${UI.icon("chevron", 14)}</button>${UI.status(per.status)}</div></div>
        ${approvalCard(p, per, st, tc, closed)}
        ${V.tcMsg ? UI.callout("ok", V.tcMsg) : ""}
        <div class="adp-g-tc">
          <div class="adp-side">
            ${UI.card("", h`<div class="adp-circle" aria-label="Total Time ${UI.hm(tc.total.paid)}"><b>${UI.hm(tc.total.paid)}</b><span>Total Time</span></div>${salaried ? h`<p class="adp-hint">Your ${cls.autoPayHours}:00 regular hours are paid automatically. Only non-regular time shows here.</p>` : ""}`)}
            ${UI.card("Week Summary", h`<table class="adp-tbl adp-tbl-sm"><tbody>${tc.weeks.map(function (w, i) { return h`<tr><td>Week ${i + 1} <span class="adp-muted">${D.fmt(w.start, "M/D")}-${D.fmt(w.end, "M/D")}</span></td><td class="r adp-num">${UI.hm(w.paid)}</td></tr>`; })}</tbody></table>`)}
            ${UI.card("Pay Code Summary", codes.length || Object.keys(tc.total.units).length ? h`<table class="adp-tbl adp-tbl-sm"><tbody>${codes.map(function (c) { return h`<tr><td>${E.code(c).name}</td><td class="r adp-num">${UI.hm(tc.total.codes[c])}</td></tr>`; })}${Object.keys(tc.total.units).map(function (c) { return h`<tr><td>${E.code(c).name}</td><td class="r adp-num">${TS.num(tc.total.units[c], 0)} units</td></tr>`; })}</tbody></table>` : UI.empty(salaried ? "No non-regular time" : "No time recorded", salaried ? "Regular hours are paid automatically." : "Clock in to record time."))}
          </div>
          <div class="adp-mainc">
            <div class="adp-viewtog" role="tablist"><button type="button" class="adp-tab${view === "calendar" ? " on" : ""}" role="tab" data-act="e-view" data-v="calendar">Weekly Calendar</button><button type="button" class="adp-tab${view === "details" ? " on" : ""}" role="tab" data-act="e-view" data-v="details">Transaction Details</button></div>
            ${view === "calendar" ? tc.weeks.map(function (w, i) { return UI.card("Week " + (i + 1) + ": " + D.fmt(w.start, "MMM D") + " - " + D.fmt(w.end, "MMM D"), h`<div class="adp-cal">${w.days.map(function (d) { return dayCell(p, tc, d, st, canEnter); })}</div>`, h`<b>${UI.hm(w.paid)}</b>`); }) : transDetails(p, tc, per, closed)}
            ${adjs.length ? UI.card("Payroll adjustments for this period", UI.table([{ label: "Date", render: function (x) { return UI.date(x.date); } }, { label: "Pay code", render: function (x) { return x.payCode; } }, { label: "Hours", cls: "r", render: function (x) { return UI.hm(x.minutes); } }, { label: "Reason", render: function (x) { return x.adj.reason; } }, { label: "Paid in", render: function (x) { return UI.periodLabel(E.period(x.adj.postPeriodId)); } }, { label: "Status", render: function () { return UI.pairStatus("adjustment"); } }], adjs)) : ""}
          </div>
        </div></div>`;
    },
  });
  function transDetails(p, tc, per, closed) {
    var cls = E.cls(p);
    var rows = tc.rows.filter(function (r) { return !r.gen || true; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var cols = [
      { label: "Date", render: function (r) { return UI.dayLabel(r.date); } },
      { label: "Time In", render: function (r) { return r.pair && r.pair.inAt ? UI.time(r.pair.inAt) : r.gen ? raw('<span class="adp-ghost">' + (r.gen === "holiday" ? "Holiday" : "Scheduled") + "</span>") : ""; } },
      { label: "Time Out", render: function (r) { return r.pair && r.pair.inAt ? (r.pair.outAt ? UI.time(r.pair.outAt) : r.open ? raw('<span class="adp-redcell">Missing</span>') : "working") : ""; } },
      { label: "Out Type", render: function (r) { return r.pair && r.pair.outType === "lunch" ? "Lunch Punch" : r.pair && r.pair.outType === "nolunch" ? "No Lunch" : ""; } },
      { label: "Hours", cls: "r", render: function (r) { return UI.hm(r.minutes); } },
      { label: "Pay Code", render: function (r) { return r.code; } },
      { label: "Department", render: function (r) { return r.pair ? E.deptName(r.pair.dept) : ""; } },
      { label: "Location", render: function (r) { return r.pair ? E.loc(r.pair.loc) : ""; } },
      { label: "Status", render: function (r) { var ex = tc.dayMap[r.date].exceptions.filter(function (e) { return e.pairId === r.id && !e.resolved; }); var st = r.pair && r.pair.adj ? "adjustment" : r.pair && r.pair.dirty ? "unprocessed" : ex.some(function (e) { return e.severity === "Error"; }) ? "error" : ex.some(function (e) { return e.severity === "Warning"; }) ? "warning" : "processed"; return UI.pairStatus(st); } },
    ];
    var canReq = !closed && p.entryType === "clocking";
    if (canReq) cols.push({ label: "", render: function (r) { return r.pair && r.pair.inAt ? (cls.empEditPunches ? UI.btn("Edit", "e-edit-punch", { cls: "sm", data: { id: r.id } }) : UI.btn("Request correction", "e-correct", { cls: "sm", data: { id: r.id, date: r.date } })) : ""; } });
    return UI.card("Transaction Details", h`${UI.table(cols, rows, { emptyTitle: "No time pairs", emptyText: "Nothing recorded in this pay period." })}${canReq ? h`<div class="adp-tile-f">${UI.btn(cls.empEditPunches ? "Add punch" : "Request a missing punch", "e-correct", { data: { id: "", date: today() }, cls: "sm" })}</div>` : ""}<p class="adp-hint">${cls.empEditPunches ? "Your company allows you to add and edit punches." : "Employees cannot add or edit clock punches. Send a correction request and your manager will review it."} Pending Changes: ${S().pendingChanges.filter(function (c) { return c.empId === p.id && c.status === "Pending"; }).length}</p>`);
  }
  ADP.onChange("e-period", function (el) { V.period = el.value; V.tcMsg = ""; UI.go("/time/timecard", { period: el.value }); });
  ADP.on("e-pp", function (el) { var s = S(); var i = s.periods.indexOf(E.period(selPeriodId())) + parseInt(el.getAttribute("data-dir"), 10); if (s.periods[i]) { V.period = s.periods[i].id; V.tcMsg = ""; UI.go("/time/timecard", { period: V.period }); } });
  ADP.on("e-view", function (el) { V.tcView = el.getAttribute("data-v"); ADP.render(); });
  ADP.on("e-approve", function () {
    var pid = selPeriodId();
    UI.confirm({ title: "Approve Timecard", message: "By approving, you confirm that the time on this timecard is accurate and complete for the pay period " + UI.periodLabel(E.period(pid)) + ".", confirmLabel: "OK", cancelLabel: "Cancel" }).then(function (yes) {
      if (!yes) return;
      var r = A.empApprove(me(), pid);
      V.tcMsg = r.ok ? r.message : "";
      UI.flash(r);
      ADP.render();
    });
  });
  ADP.on("e-unapprove", function () {
    var r = A.empRemoveApproval(me(), selPeriodId());
    V.tcMsg = "";
    UI.flash(r);
    ADP.render();
  });
  function codeList(p) {
    var s = S();
    var cls = E.cls(p);
    return s.payCodes.filter(function (c) { return c.active && (c.empEnter || (c.code === "REG" && p.entryType === "hours" && cls.timeGen === "schedule")); });
  }
  function entryDialog(date, pairId) {
    var s = S();
    var p = ADP.me();
    var pid = selPeriodId();
    var cur = pairId ? TS.byId(s.pairs, pairId) : null;
    var list = codeList(p);
    if (!list.length) { UI.flash({ ok: false, error: "No pay codes are available for you to enter." }); return; }
    var code0 = cur ? cur.payCode : list[0].code;
    UI.formModal({
      title: (cur ? "Edit " : "Add ") + D.fmt(date, "dddd, MMM D"), saveLabel: "Save and Close",
      body: h`<div class="adp-form">${UI.field("Pay Code", UI.select("code", list.map(function (c) { return { value: c.code, label: c.name + " (" + c.code + ")" }; }), code0, { fk: "ecode" }))}${UI.field("HOURS", UI.input("hours", cur ? (cur.units ? cur.units : TS.dur.dec(cur.minutes)) : "8", { fk: "ehours" }), "", "Enter hours such as 8 or 4.5. For Mileage, enter miles in the HOURS box.")}${UI.field("Comment (optional)", UI.textarea("note", cur ? cur.note : "", { rows: 2 }))}</div>`,
      save: function (v) {
        var cd = TS.byId(s.payCodes.map(function (c) { return { id: c.code, c: c }; }), v.code).c;
        var n = parseFloat(String(v.hours).replace(",", "."));
        if (!(n > 0)) return { ok: false, error: "Enter a number greater than zero.", errors: { hours: "Enter a number greater than zero." } };
        var r = cd.type === "units" ? A.empAddHours(p.id, pid, date, v.code, 0, v.note, cur && cur.id, n) : A.empAddHours(p.id, pid, date, v.code, TS.dur.parse(v.hours) || Math.round(n * 60), v.note, cur && cur.id, 0);
        if (r.ok) V.tcMsg = "";
        return r;
      },
    });
  }
  ADP.on("e-entry", function (el) {
    var date = el.getAttribute("data-date");
    var mode = el.getAttribute("data-mode");
    var s = S();
    var pid = selPeriodId();
    var tc = E.timecard(me(), pid);
    var editable = tc.dayMap[date].rows.filter(function (r) { return r.pair && !r.pair.inAt && !r.pair.adj && !r.pair.reqId; });
    if (mode === "add" || !editable.length) return entryDialog(date, null);
    if (editable.length === 1) return chooseOrEdit(date, editable);
    chooseOrEdit(date, editable);
    function chooseOrEdit(dt, list) {
      var m = UI.modal({
        title: "Entries on " + D.fmt(dt, "ddd MMM D"), size: "md",
        body: h`<table class="adp-tbl adp-tbl-sm"><tbody>${list.map(function (r) { return h`<tr><td>${E.code(r.code).name}</td><td class="r">${r.pair.units ? r.pair.units + " units" : UI.hm(r.minutes)}</td><td class="r">${UI.btn("Edit", "e-entry-edit", { cls: "sm", data: { id: r.id, date: dt } })} ${UI.btn("Delete", "e-entry-del", { cls: "sm", data: { id: r.id } })}</td></tr>`; })}</tbody></table>`,
        actions: [{ label: "Close", primary: true }],
      });
      V.entryModal = m;
    }
  });
  ADP.on("e-entry-edit", function (el) { if (V.entryModal) V.entryModal.close(); entryDialog(el.getAttribute("data-date"), el.getAttribute("data-id")); });
  ADP.on("e-entry-del", function (el) {
    var id = el.getAttribute("data-id");
    if (V.entryModal) V.entryModal.close();
    UI.confirm({ title: "Delete entry", message: "Delete this entry from your timecard?", confirmLabel: "YES, DELETE", danger: true }).then(function (yes) { if (yes) { UI.flash(A.empDeleteEntry(me(), selPeriodId(), id)); ADP.render(); } });
  });
  function correctionDialog(pairId, date) {
    var s = S();
    var pair = pairId ? TS.byId(s.pairs, pairId) : null;
    var cls = E.cls(ADP.me());
    UI.formModal({
      title: cls.empEditPunches ? (pair ? "Edit punch" : "Add punch") : (pair ? "Request a correction" : "Request a missing punch"), saveLabel: cls.empEditPunches ? "Save" : "Send request",
      body: h`<div class="adp-form">${UI.field("Date", UI.input("date", pair ? pair.date : date, { type: "date" }))}${UI.field("Time In", UI.input("inT", pair && pair.inAt ? D.time(pair.inAt) : "", { ph: "8:30 AM" }))}${UI.field("Time Out", UI.input("outT", pair && pair.outAt ? D.time(pair.outAt) : "", { ph: "5:00 PM" }))}${UI.field(cls.empEditPunches ? "Edit reason" : "Reason", UI.select("reason", s.editReasons.filter(function (r) { return r.active; }).map(function (r) { return { value: r.id, label: r.name }; }), "ER-04"))}${UI.field("Explain the change", UI.textarea("note", "", { rows: 2 }))}</div>`,
      save: function (v) {
        if (cls.empEditPunches) return A.saveTimecard(me(), selPeriodId(), { rows: [{ id: pair ? pair.id : "new1", date: v.date, inT: v.inT, outT: v.outT, outType: pair ? pair.outType : "", payCode: "REG", minutes: 0, dept: pair ? pair.dept : ADP.me().deptCode, job: pair ? pair.job : ADP.me().jobId, loc: pair ? pair.loc : ADP.me().locId, rateMod: "", shiftOvr: "", note: v.note, reason: v.reason }] }, { calculate: false });
        return A.requestCorrection({ empId: me(), date: v.date, pairId: pairId || "", inT: v.inT, outT: v.outT, reason: v.reason, note: v.note });
      },
    });
  }
  ADP.on("e-correct", function (el) { correctionDialog(el.getAttribute("data-id"), el.getAttribute("data-date")); });
  ADP.on("e-edit-punch", function (el) { correctionDialog(el.getAttribute("data-id"), ""); });

  /* ---------------- Employee Schedule ---------------- */
  ADP.shiftLine = function (sh) { return UI.time(sh.date + "T" + sh.start) + " - " + UI.time(sh.date + "T" + sh.end); };
  function scheduleBody(empId, role, from, weeks) {
    var s = S();
    var draftOk = role !== "Employee";
    var dates = D.range(from, D.addDays(from, weeks * 7 - 1));
    return h`<div class="adp-cal adp-cal-sch" style="--cols:7">${dates.map(function (d) {
      var shs = E.shifts(empId, d, draftOk);
      var tos = s.pairs.filter(function (x) { return x.empId === empId && x.date === d && x.kind === "nonworked" && !x.adj && x.payCode !== "HOL"; });
      var hol = s.holidays.filter(function (x) { return x.date === d; })[0];
      return h`<div class="adp-day${D.isWeekend(d) ? " we" : ""}${d === today() ? " today" : ""}"><div class="adp-day-h"><b>${D.fmt(d, "ddd")}</b> <span>${D.fmt(d, "M/D")}</span></div>${hol ? h`<div class="adp-day-hol">${hol.name}</div>` : ""}${shs.map(function (sh) { return h`<div class="adp-shift${sh.published ? "" : " draft"}" style="border-left-color:${sh.color}" title="${E.dept(sh.dept)} / ${E.job(sh.job)} / ${E.loc(sh.loc)}">${ADP.shiftLine(sh)}${sh.published ? "" : h` <i>Draft</i>`}${sh.tags && sh.tags.length ? h`<em>${sh.tags[0]}</em>` : ""}</div>`; })}${tos.map(function (t) { return h`<div class="adp-day-c"><span>${t.payCode}</span> ${UI.hm(t.minutes)}</div>`; })}</div>`;
    })}</div>`;
  }
  R("/time/schedule", {
    title: "Schedule", roles: ["Employee", "Manager", "Practitioner"], help: "Your schedule is read-only. Request a shift swap or an open shift; your supervisor approves changes.",
    render: function () {
      var s = S();
      var p = ADP.me();
      var cur = E.curPeriod();
      var from = V.schFrom || D.weekStart(today(), 0);
      var shifts = E.shifts(p.id, today());
      var open = s.shifts.filter(function (x) { return !x.empId && x.published && x.date >= today(); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      var inSw = s.swaps.filter(function (x) { return x.toEmp === p.id && x.status === "Awaiting coworker"; });
      var mySw = s.swaps.filter(function (x) { return x.fromEmp === p.id || x.toEmp === p.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
      var myShifts = s.shifts.filter(function (x) { return x.empId === p.id && x.published && x.date >= today(); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).slice(0, 8);
      return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">Schedule</h1><div class="adp-toggle">${UI.nav("Timecard", "/time/timecard")}<span class="on">Schedule</span></div><div class="adp-pp">${UI.btn("Previous 2 weeks", "e-sch", { cls: "sm", data: { dir: "-14" } })}${UI.btn("This week", "e-sch", { cls: "sm", data: { dir: "0" } })}${UI.btn("Next 2 weeks", "e-sch", { cls: "sm", data: { dir: "14" } })}</div></div>
        <p class="adp-muted">${D.fmt(from, "MMM D")} - ${D.fmt(D.addDays(from, 13), "MMM D, YYYY")}. Schedules are read-only for employees.</p>
        ${UI.card("", scheduleBody(p.id, "Employee", from, 2))}
        <div class="adp-g2">
          ${UI.card("Request a Shift Swap", myShifts.length ? h`<table class="adp-tbl adp-tbl-sm"><tbody>${myShifts.map(function (x) { return h`<tr><td>${D.fmt(x.date, "ddd MMM D")}</td><td>${ADP.shiftLine(x)}</td><td class="r">${UI.btn("Request a Shift Swap", "e-swap", { cls: "sm", data: { id: x.id } })}</td></tr>`; })}</tbody></table>` : UI.empty("No upcoming shifts"))}
          ${UI.card("Open shifts", open.length ? h`<table class="adp-tbl adp-tbl-sm"><tbody>${open.map(function (x) { var pend = s.shiftRequests.some(function (r) { return r.shiftId === x.id && r.empId === p.id && r.status === "Pending"; }); return h`<tr><td>${D.fmt(x.date, "ddd MMM D")}</td><td>${ADP.shiftLine(x)}<div class="adp-muted">${x.note}</div></td><td class="r">${pend ? UI.badge("Requested", "amber") : UI.btn("Request shift", "e-claim", { cls: "sm", data: { id: x.id } })}</td></tr>`; })}</tbody></table>` : UI.empty("No open shifts"))}
        </div>
        ${UI.card("Shift swaps", mySw.length ? UI.table([{ label: "Shift", render: function (x) { var sh = TS.byId(s.shifts, x.shiftId); return sh ? D.fmt(sh.date, "ddd MMM D") + " " + ADP.shiftLine(sh) : ""; } }, { label: "From", render: function (x) { return E.name(x.fromEmp); } }, { label: "To", render: function (x) { return E.name(x.toEmp); } }, { label: "Comment", render: function (x) { return x.comment; } }, { label: "Accept by", render: function (x) { return UI.date(x.acceptBy); } }, { label: "Status", render: function (x) { return UI.badge(x.status, x.status === "Approved" ? "green" : x.status.indexOf("Awaiting") === 0 ? "amber" : "gray"); } }, { label: "", render: function (x) { return x.status === "Awaiting coworker" && x.toEmp === p.id ? h`${UI.btn("Accept", "e-swap-ans", { cls: "sm primary", data: { id: x.id, a: "1" } })} ${UI.btn("Decline", "e-swap-ans", { cls: "sm", data: { id: x.id, a: "0" } })}` : ""; } }], mySw) : UI.empty("No swap requests"))}
        ${UI.card("My availability", h`<table class="adp-tbl adp-tbl-sm"><tbody>${[0, 1, 2, 3, 4, 5, 6].map(function (d) { var av = (p.availability || []).filter(function (a) { return a.dow === d; })[0]; return h`<tr><td>${D.DAYS[d]}</td><td>${av ? (av.available ? D.fmtTime(av.from) + " - " + D.fmtTime(av.to) : "Unavailable") : "Any time"}</td></tr>`; })}</tbody></table><div class="adp-tile-f">${UI.btn("Edit availability", "e-avail")}</div>`)}
      </div>`;
    },
  });
  ADP.on("e-sch", function (el) { var d = parseInt(el.getAttribute("data-dir"), 10); V.schFrom = d === 0 ? D.weekStart(today(), 0) : D.addDays(V.schFrom || D.weekStart(today(), 0), d); ADP.render(); });
  ADP.on("e-claim", function (el) { UI.flash(A.claimShift(el.getAttribute("data-id"))); ADP.render(); });
  ADP.on("e-swap-ans", function (el) { UI.flash(A.respondSwap(el.getAttribute("data-id"), el.getAttribute("data-a") === "1")); ADP.render(); });
  ADP.on("e-swap", function (el) {
    var s = S();
    var sh = TS.byId(s.shifts, el.getAttribute("data-id"));
    var mates = s.people.filter(function (x) { return x.id !== me() && x.entryType === "clocking"; }).map(function (x) { return { value: x.id, label: x.name }; });
    UI.formModal({
      title: "Request a Shift Swap", saveLabel: "Send request",
      body: h`<p>${D.fmt(sh.date, "dddd MMM D")}: <b>${ADP.shiftLine(sh)}</b></p><div class="adp-form">${UI.field("Coworker", UI.select("toEmp", mates, mates[0].value))}${UI.field("Comment", UI.textarea("comment", "", { rows: 2 }))}${UI.field("Coworker must accept by", UI.input("acceptBy", D.addDays(sh.date, -1), { type: "date" }), "", "Defaults to the day before the shift.")}</div>`,
      save: function (v) { return A.requestSwap({ shiftId: sh.id, toEmp: v.toEmp, comment: v.comment, acceptBy: v.acceptBy }); },
    });
  });
  ADP.on("e-avail", function () {
    var p = ADP.me();
    UI.formModal({
      title: "My availability", size: "md",
      body: h`<table class="adp-tbl adp-tbl-sm"><thead><tr><th>Day</th><th>Available</th><th>From</th><th>To</th></tr></thead><tbody>${[0, 1, 2, 3, 4, 5, 6].map(function (d) { var av = (p.availability || []).filter(function (a) { return a.dow === d; })[0] || { available: true, from: "", to: "" }; return h`<tr><td>${D.DAYS[d]}</td><td><input type="checkbox" name="av${d}" ${av.available ? raw("checked") : ""} /></td><td><input class="adp-in sm" name="from${d}" value="${av.from ? D.fmtTime(av.from) : ""}" placeholder="any" /></td><td><input class="adp-in sm" name="to${d}" value="${av.to ? D.fmtTime(av.to) : ""}" placeholder="any" /></td></tr>`; })}</tbody></table>`,
      save: function (v) {
        var list = [];
        for (var d = 0; d < 7; d++) { var on = !!v["av" + d]; var f = v["from" + d]; var t = v["to" + d]; if (!on) list.push({ dow: d, available: false, from: "", to: "" }); else if (f || t) list.push({ dow: d, available: true, from: f || "12:00 AM", to: t || "11:59 PM" }); }
        return A.saveAvailability(p.id, list);
      },
    });
  });

  /* ---------------- Time off ---------------- */
  ADP.balanceTable = function (empId, small) {
    var p = E.person(empId);
    var s = S();
    var fields = s.systemOptions.balanceFields;
    var pols = p.policies.map(E.policy).filter(Boolean);
    var map = { "Carry Over": "carry", "Earned/Adjusted": function (b) { return b.earned + b.adj; }, Taken: "taken", Scheduled: "scheduled", "Future Projections": "projected", Balance: "balance" };
    return h`<div class="adp-tbl-wrap"><table class="adp-tbl${small ? " adp-tbl-sm" : ""}"><thead><tr><th>Plan</th>${fields.map(function (f) { return h`<th class="r">${f}</th>`; })}<th></th></tr></thead><tbody>${pols.map(function (pol) { var b = E.balance(empId, pol.id); return h`<tr><td>${pol.name}</td>${fields.map(function (f) { var m = map[f]; var v = typeof m === "function" ? m(b) : b[m]; return h`<td class="r adp-num${f === "Balance" ? " b" : ""}">${v.toFixed(2)}</td>`; })}<td>${UI.link("Balance Details", "e-baldet", { id: pol.id, emp: empId })}</td></tr>`; })}</tbody></table></div><p class="adp-hint">Scheduled requests are not included in the balance.</p>`;
  };
  ADP.on("e-baldet", function (el) {
    var pol = E.policy(el.getAttribute("data-id"));
    var empId = el.getAttribute("data-emp");
    var b = E.balance(empId, pol.id);
    var p = E.person(empId);
    UI.modal({
      title: "Balance Details: " + pol.name, size: "md",
      body: h`${UI.kv([["Accrual engine", pol.engine + (pol.engine === "Hours worked" ? ": 1 hour per " + pol.perHours + " hours worked" : "")], ["Waiting period", pol.waitingDays + " days (usable from " + UI.date(b.usableFrom) + ")"], ["Balance cap", pol.cap + " hours"], ["Carry-over", pol.carryOver + (pol.carryOver === "Maximum" ? " (" + pol.carryMax + " hours)" : "")], ["Reset", pol.reset], ["Negative balance", pol.negativeAllowed ? "Allowed with administrator review" : "Not allowed"], ["Carry Over", b.carry.toFixed(2)], ["Earned", b.earned.toFixed(2)], ["Adjusted", b.adj.toFixed(2)], ["Taken", b.taken.toFixed(2)], ["Scheduled", b.scheduled.toFixed(2)], ["Future projections", b.projected.toFixed(2)], ["Balance", b.balance.toFixed(2)]])}<h3>Tenure tiers</h3><table class="adp-tbl adp-tbl-sm"><tbody>${pol.tiers.map(function (t) { return h`<tr><td>${t.fromYrs} to ${t.toYrs > 90 ? "more" : t.toYrs} years</td><td class="r">${t.annual} hours per year</td></tr>`; })}</tbody></table>${(S().accrualAdj.filter(function (a) { return a.empId === empId && a.policyId === pol.id; })).length ? h`<h3>Adjustments</h3>${UI.table([{ label: "Date", render: function (a) { return UI.date(a.date); } }, { label: "Hours", cls: "r", render: function (a) { return a.hours; } }, { label: "Reason", render: function (a) { return a.reason; } }, { label: "By", render: function (a) { return E.name(a.by); } }], S().accrualAdj.filter(function (a) { return a.empId === empId && a.policyId === pol.id; }))}` : ""}`,
      actions: [{ label: "Close", primary: true }],
    });
  });
  ADP.requestTimeOffDialog = function (pre) {
    var s = S();
    var p = ADP.me();
    var types = A.timeOffTypes();
    var step = 1;
    var vals = Object.assign({ code: "PTO", from: D.addDays(today(), 7), to: D.addDays(today(), 7), hoursPerDay: "8", note: "" }, pre || {});
    var m = UI.modal({
      title: "Request Time Off", size: "md", closeOnBackdrop: false,
      body: draw(),
      actions: [{ label: "Cancel", id: "cancel" }, { label: "REVIEW", id: "review", primary: true, onClick: function (mm, v) {
        if (step === 1) {
          Object.assign(vals, v);
          var dates = D.range(vals.from, vals.to).filter(function (d) { return !D.isWeekend(d) && !s.holidays.some(function (x) { return x.date === d; }); });
          if (!vals.from || !vals.to || vals.to < vals.from) { UI.attachErrs(mm, { to: "The end date must be on or after the start date." }); return false; }
          if (!dates.length) { UI.attachErrs(mm, { from: "The dates you chose are all weekends or holidays." }); return false; }
          if (!(parseFloat(vals.hoursPerDay) > 0 && parseFloat(vals.hoursPerDay) <= 24)) { UI.attachErrs(mm, { hoursPerDay: "Enter hours between 0.25 and 24." }); return false; }
          step = 2;
          mm.body.innerHTML = draw().toString();
          var btn = mm.el.querySelector('[data-modal-action="review"]');
          btn.textContent = "SEND FOR APPROVAL";
          btn.setAttribute("data-modal-action", "send");
          return false;
        }
        var r = A.requestTimeOff({ empId: p.id, code: vals.code, from: vals.from, to: vals.to, hoursPerDay: vals.hoursPerDay, note: vals.note });
        if (!r.ok) { var box = mm.body.querySelector(".adp-formerr"); if (!box) { box = document.createElement("div"); box.className = "adp-formerr adp-callout adp-c-err"; mm.body.insertBefore(box, mm.body.firstChild); } box.textContent = r.error; return false; }
        V.toConfirm = r.req;
        UI.flash(r);
        ADP.render();
        return true;
      } }],
    });
    function draw() {
      if (step === 1) return h`<div class="adp-form">${UI.field("Request type", UI.select("code", types.map(function (t) { return { value: t.code, label: t.label }; }), vals.code))}<div class="ts-row">${UI.field("Start date", UI.input("from", vals.from, { type: "date" }))}${UI.field("End date", UI.input("to", vals.to, { type: "date" }))}</div>${UI.field("Hours per day", UI.input("hoursPerDay", vals.hoursPerDay), "", "Any increment is allowed, for example 4 or 2.5.")}${UI.field("Comment (optional)", UI.textarea("note", vals.note, { rows: 2 }))}</div>`;
      var dates = E.reqDates({ from: vals.from, to: vals.to });
      var hrs = parseFloat(vals.hoursPerDay);
      var pol = A.policyFor(p.id, vals.code);
      var b = pol ? E.balance(p.id, pol.id, vals.to) : null;
      return h`<h3>Review your request</h3>${UI.kv([["Type", (types.filter(function (t) { return t.code === vals.code; })[0] || {}).label], ["Dates", D.fmt(vals.from, "ddd MMM D") + " - " + D.fmt(vals.to, "ddd MMM D, YYYY")], ["Working days", String(dates.length)], ["Hours", (dates.length * hrs).toFixed(2)], ["Comment", vals.note || "None"], ["Projected balance after request", b ? (b.available - dates.length * hrs).toFixed(2) + " hours (includes accruals through " + D.fmt(vals.to, "MMM D") + ")" : "No balance tracked for this type"]])}${b && dates.length * hrs > b.available ? UI.callout("warn", pol.negativeAllowed ? "This exceeds your balance. It will be flagged for administrator review." : "This exceeds what you will have accrued. The request will be rejected.") : ""}<p class="adp-hint">Your manager will be emailed. Approved hours post to your timecard when it is still open and the approval is at least 24 hours before the date.</p>`;
    }
  };
  R("/time/timeoff", {
    title: "Time Off", roles: ["Employee", "Manager", "Practitioner"], help: "Balances, REQUEST TIME OFF and your requests with their status.",
    render: function (q) {
      var s = S();
      var p = ADP.me();
      var tab = q.tab || V.toTab || "balances";
      var reqs = s.timeOffReq.filter(function (r) { return r.empId === p.id; });
      var filt = V.toFilter || "All";
      var list = reqs.filter(function (r) { return filt === "All" || r.status === filt; });
      var conf = V.toConfirm;
      return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">Time Off</h1><div class="adp-toggle">${UI.nav("Timecard", "/time/timecard")}${UI.nav("Schedule", "/time/schedule")}<span class="on">Time Off</span></div>${UI.btn("REQUEST TIME OFF", "e-request-to", { cls: "primary" })}</div>
        ${conf ? UI.callout("ok", h`<b>Request pending with your manager.</b> Confirmation ${conf.confirmation}: ${D.fmt(conf.from, "MMM D")} - ${D.fmt(conf.to, "MMM D")}. You will get an email when it is approved or rejected.`) : ""}
        ${UI.tabs([{ id: "balances", label: "Balances" }, { id: "requests", label: "VIEW TIME OFF REQUESTS", count: reqs.filter(function (r) { return r.status === "Pending"; }).length }], tab, "e-to-tab")}
        ${tab === "balances" ? UI.card("Time off balances", ADP.balanceTable(p.id)) : h`<div class="adp-filter"><span>Show</span> ${["All", "Pending", "Approved", "Denied", "Cancelled"].map(function (f) { return UI.btn(f, "e-to-filter", { cls: "sm" + (f === filt ? " primary" : ""), data: { f: f } }); })}</div>
        ${UI.card("", list.length ? UI.table([{ label: "Dates", render: function (r) { return D.fmt(r.from, "ddd MMM D") + (r.to !== r.from ? " - " + D.fmt(r.to, "ddd MMM D") : ""); } }, { label: "Type", render: function (r) { return E.code(r.payCode).name; } }, { label: "Hours", cls: "r", render: function (r) { return (E.reqDates(r).length * r.hoursPerDay).toFixed(2); } }, { label: "Comment", render: function (r) { return r.note; } }, { label: "Status", render: function (r) { return h`${UI.status(r.status)}${r.partial && !r.partial.accepted ? h` ${UI.badge("Partial: action needed", "amber")}` : ""}${r.negative ? h` ${UI.badge("Negative balance", "red")}` : ""}`; } }, { label: "Decision", render: function (r) { return r.decidedBy ? E.name(r.decidedBy) + ", " + UI.stamp(r.decidedAt) + (r.managerComment ? ". " + r.managerComment : "") : ""; } }, { label: "Timecard", render: function (r) { return r.status === "Approved" ? (r.postNote ? raw('<span class="adp-muted">' + TS.esc(r.postNote) + "</span>") : r.postedDates.length ? "Posted" : "Posts when the pay period opens") : ""; } }, { label: "", render: function (r) { return h`${r.partial && !r.partial.accepted ? h`${UI.btn("Accept", "e-partial", { cls: "sm primary", data: { id: r.id, a: "1" } })} ${UI.btn("Decline", "e-partial", { cls: "sm", data: { id: r.id, a: "0" } })}` : ""} ${r.status === "Pending" || r.status === "Approved" ? UI.btn("CANCEL REQUEST", "e-cancel-to", { cls: "sm", data: { id: r.id } }) : ""}`; } }], list) : UI.empty("No time off requests", "Use REQUEST TIME OFF to ask for time away."))}`}
      </div>`;
    },
  });
  ADP.on("e-to-tab", function (el) { V.toTab = el.getAttribute("data-tab"); V.toConfirm = null; UI.go("/time/timeoff", { tab: V.toTab }); });
  ADP.on("e-to-filter", function (el) { V.toFilter = el.getAttribute("data-f"); ADP.render(); });
  ADP.on("e-partial", function (el) { UI.flash(A.acceptPartial(el.getAttribute("data-id"), el.getAttribute("data-a") === "1")); ADP.render(); });
  ADP.on("e-cancel-to", function (el) {
    var id = el.getAttribute("data-id");
    UI.confirm({ title: "Cancel request", message: "Do you want to cancel this time off request?", confirmLabel: "YES, CANCEL THIS", cancelLabel: "No" }).then(function (yes) { if (yes) { UI.flash(A.cancelRequest(id)); V.toConfirm = null; ADP.render(); } });
  });

  /* ---------------- Attendance ---------------- */
  ADP.att = function (empId) {
    var s = S();
    var p = E.person(empId);
    var prog = s.attendance.programs.filter(function (x) { return x.id === E.cls(p).attendanceProgramId; })[0] || null;
    if (!prog) return { prog: null, rows: [], points: 0, level: "None" };
    var map = { "Late In": "Late In", "Clocked Out Early": "Early Out", "Missed Shift": "Missed Shift" };
    var rows = [];
    s.periods.slice(-4).forEach(function (per) {
      E.timecard(empId, per.id).exceptions.forEach(function (e) {
        if (!map[e.type]) return;
        var code = prog.codes.filter(function (c) { return c.code === map[e.type]; })[0];
        if (!code) return;
        var key = "tc|" + e.key;
        var mins = e.type === "Missed Shift" ? 480 : parseInt((e.desc.match(/(\d+) minutes/) || [0, 0])[1], 10);
        rows.push({ key: key, date: e.date, code: code.code, hours: mins / 60, points: code.points, excused: s.attendance.excused[key] || null, src: "Timecard exception" });
      });
    });
    s.attendance.notes.filter(function (n) { return n.empId === empId; }).forEach(function (n) {
      var code = prog.codes.filter(function (c) { return c.code === n.type; })[0];
      if (code) rows.push({ key: "note|" + n.id, date: n.date, code: n.type, hours: n.type === "Absence" ? 8 : 1, points: code.points, excused: s.attendance.excused["note|" + n.id] || null, src: "Notification " + n.conf });
    });
    rows.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var seen = {};
    rows.forEach(function (r) { seen[r.code] = (seen[r.code] || 0) + 1; r.occ = seen[r.code]; });
    var points = TS.sum(rows.filter(function (r) { return !r.excused && r.date >= D.addDays(today(), -90); }), function (r) { return r.points; });
    var lvl = prog.levels.filter(function (l) { return points >= l.at; }).pop();
    return { prog: prog, rows: rows, points: points, level: lvl ? lvl.name : "None" };
  };
  R("/time/attendance", {
    title: "My Attendance", roles: ["Employee", "Manager", "Practitioner"], help: "Attendance notifications and exceptions for your attendance program.",
    render: function () {
      var s = S();
      var p = ADP.me();
      var att = ADP.att(p.id);
      var tab = V.attTab || "notifications";
      var f = V.attF || { type: "ALL", from: D.addDays(today(), -60), to: today() };
      var notes = s.attendance.notes.filter(function (n) { return n.empId === p.id && (f.type === "ALL" || n.type === f.type) && n.date >= f.from && n.date <= f.to; });
      return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">My Attendance</h1><div class="adp-infr" title="Infraction level">Infraction Level: <b>${att.level}</b></div></div>
        ${!att.prog ? UI.callout("info", "You are currently not assigned to an Attendance Program.") : ""}
        <div class="adp-toolbar">${UI.btn("Late Arrival", "e-att", { data: { type: "Late Arrival" } })}${UI.btn("Absence", "e-att", { data: { type: "Absence" } })}</div>
        ${UI.tabs([{ id: "notifications", label: "Attendance Notifications" }, { id: "exceptions", label: "Attendance Exceptions" }], tab, "e-att-tab")}
        ${tab === "notifications" ? h`<div class="adp-card"><div class="adp-card-b"><div class="adp-form row"><label class="adp-field"><span class="adp-lbl">Specify Type</span>${UI.select("type", [{ value: "ALL", label: "ALL" }, { value: "Absence", label: "Absence" }, { value: "Late Arrival", label: "Late Arrival" }], f.type, { chg: "e-att-f", fk: "atype" })}</label><label class="adp-field"><span class="adp-lbl">Specify Date Range</span><span class="adp-range"><input class="adp-in" type="date" name="from" value="${f.from}" data-chg="e-att-f" /> to <input class="adp-in" type="date" name="to" value="${f.to}" data-chg="e-att-f" /></span></label>${UI.btn("Find", "e-att-find", { cls: "primary" })}</div>
        ${UI.table([{ label: "Date", render: function (n) { return UI.date(n.date); } }, { label: "Type", render: function (n) { return n.type; } }, { label: "Reason", render: function (n) { return n.reason; } }, { label: "Confirmation", render: function (n) { return n.conf; } }, { label: "Manager", render: function (n) { return n.read ? "Read by " + E.name(n.readBy) : "Unread"; } }], notes, { emptyTitle: "No attendance notifications", emptyText: "Use Late Arrival or Absence to tell your supervisor." })}</div></div>` : UI.card("", att.prog ? UI.table([{ label: "Date", render: function (r) { return UI.date(r.date); } }, { label: "Tracking Code", render: function (r) { return r.code; } }, { label: "Hours", cls: "r", render: function (r) { return r.hours.toFixed(2); } }, { label: "Points", cls: "r", render: function (r) { return r.points.toFixed(2); } }, { label: "Occurrences", cls: "r", render: function (r) { return r.occ; } }, { label: "Excused", render: function (r) { return r.excused ? "Excused by " + E.name(r.excused.by) : "No"; } }, { label: "Source", render: function (r) { return r.src; } }], att.rows, { emptyTitle: "No attendance exceptions" }) : UI.empty("You are currently not assigned to an Attendance Program."))}
      </div>`;
    },
  });
  ADP.on("e-att-tab", function (el) { V.attTab = el.getAttribute("data-tab"); ADP.render(); });
  ADP.onChange("e-att-f", function (el) { V.attF = Object.assign({ type: "ALL", from: D.addDays(today(), -60), to: today() }, V.attF || {}); V.attF[el.name === "type" ? "type" : el.name] = el.value; });
  ADP.on("e-att-find", function () { ADP.render(); });

  /* ---------------- Profile, Pay, Benefits ---------------- */
  function securityCheckpoint(done) {
    var code = String(100000 + Math.floor(Math.random() * 899999));
    var m;
    m = UI.modal({
      title: "Security checkpoint", size: "sm", closeOnBackdrop: false,
      body: h`<p>For your security, we need to verify it is you before changing sensitive information.</p>${UI.field("Send my code by", UI.select("via", [{ value: "sms", label: "Text message to (512) ***-0104" }, { value: "email", label: "Email to a***@northwindlabs.test" }], "sms"))}<div id="chk-step2" hidden>${UI.field("Enter the 6-digit code", UI.input("code", "", { max: 6 }))}<p class="adp-hint" id="chk-sim"></p></div>`,
      actions: [{ label: "Cancel", id: "cancel" }, { label: "Send code", id: "send", primary: true, onClick: function (mm, v) {
        var step2 = mm.body.querySelector("#chk-step2");
        if (step2.hidden) { step2.hidden = false; mm.body.querySelector("#chk-sim").textContent = "Simulated " + (v.via === "sms" ? "text message" : "email") + ": your ADP verification code is " + code + "."; var b = mm.el.querySelector('[data-modal-action="send"]'); b.textContent = "Verify"; return false; }
        if (String(v.code).trim() !== code) { UI.attachErrs(mm, { code: "That code is not correct. Check the simulated message above and try again." }); return false; }
        done();
        return true;
      } }],
    });
  }
  R("/profile", {
    title: "Profile", roles: ["Employee", "Manager", "Practitioner"], help: "Your employee record and sensitive settings. Changing contact details requires a security checkpoint.",
    render: function () {
      var p = ADP.me();
      var cls = E.cls(p);
      var sup = p.supervisorId ? E.name(p.supervisorId) : "None";
      return h`<div class="adp-page"><h1 class="adp-h1">Profile</h1><div class="adp-g2">
        ${UI.card("Personal information", h`${UI.kv([["Name", p.name], ["Employee ID", p.empNo], ["Job title", p.title], ["Department", E.dept(p.deptCode)], ["Location", E.loc(p.locId)], ["Work state", p.workState], ["Hire date", UI.date(p.hired)], ["Supervisor", sup], ["Email", p.email], ["Mobile phone", p.phone]])}<div class="adp-tile-f">${UI.btn("Change contact information", "e-contact")}</div>`)}
        ${UI.card("Time & Attendance profile", UI.kv([["Pay Class", cls.name], ["Time entry type", (ADP.ENTRY_TYPES.filter(function (x) { return x.v === p.entryType; })[0] || {}).l], ["Employee approval", cls.empApproval ? "Required" : "Not required"], ["Security group", (E.sg(p.sgId) || {}).name], ["Language / culture", p.culture], ["Badge ID", p.badge]]))}
        ${UI.card("Biometrics and mobile sign-on", h`${UI.kv([["Face enrolled", p.bio.face ? "Yes" : "No"], ["Fingerprint enrolled", p.bio.finger ? "Yes" : "No"], ["Biometric consent", p.bio.consentAt ? "Given " + UI.stamp(p.bio.consentAt) : "Not given"], ["Mobile biometric sign-on", p.mobileBio ? "Enabled" : "Off"]])}<p class="adp-hint">Biometric templates are stored only with your written consent (Illinois BIPA, Texas CUBI, Washington). You can withdraw consent and have the data deleted at any time.</p><div class="adp-tile-f">${p.bio.consentAt ? UI.btn("Withdraw consent and delete biometric data", "e-bio-del", { cls: "sm" }) : UI.btn("Give consent and enroll face", "e-bio-enroll", { cls: "sm" })}${UI.btn(p.mobileBio ? "Turn off mobile biometric sign-on" : "Turn on mobile biometric sign-on", "e-mobbio", { cls: "sm" })}</div>`)}
      </div></div>`;
    },
  });
  ADP.on("e-contact", function () {
    var p = ADP.me();
    securityCheckpoint(function () {
      UI.formModal({ title: "Change contact information", body: h`<div class="adp-form">${UI.field("Mobile phone", UI.input("phone", p.phone))}${UI.field("Email", UI.input("email", p.email))}</div>`, save: function (v) { if (!/^\S+@\S+\.\S+$/.test(v.email)) return { ok: false, error: "Enter a valid email address.", errors: { email: "Enter a valid email address." } }; if (v.phone.replace(/\D/g, "").length < 10) return { ok: false, error: "Enter a 10-digit phone number.", errors: { phone: "Enter a 10-digit phone number." } }; A.mut(function (st) { var pp = TS.byId(st.people, p.id); pp.phone = v.phone; pp.email = v.email; A.auditLog("edit", { empId: p.id, field: "Contact information", old: "", nw: "(updated after security checkpoint)", reason: "Self service", text: "Contact info changed" }); }); return { ok: true, message: "Contact information updated." }; } });
    });
  });
  ADP.on("e-bio-enroll", function () {
    var p = ADP.me();
    UI.confirm({ title: "Biometric consent", message: "I consent to Northwind Labs and ADP collecting and storing a template of my face for time clock identification, to be kept until I withdraw consent or leave the company.", confirmLabel: "I consent and enroll" }).then(function (yes) { if (yes) { UI.flash(A.enrollBiometric(p.id, "face", true)); ADP.render(); } });
  });
  ADP.on("e-bio-del", function () { UI.confirm({ title: "Delete biometric data", message: "Your face and fingerprint templates will be deleted and your consent withdrawn. You can still clock in with your badge or PIN.", confirmLabel: "Delete", danger: true }).then(function (yes) { if (yes) { UI.flash(A.removeBiometric(me())); ADP.render(); } }); });
  ADP.on("e-mobbio", function () { var p = ADP.me(); A.mut(function (st) { TS.byId(st.people, p.id).mobileBio = !p.mobileBio; }); UI.flash({ ok: true, message: p.mobileBio ? "Mobile biometric sign-on turned off." : "Mobile biometric sign-on turned on." }); ADP.render(); });
  R("/pay", {
    title: "Pay", roles: ["Employee", "Manager", "Practitioner"], help: "Pay statements created when payroll is processed.",
    render: function () {
      var s = S();
      var p = ADP.me();
      var list = (s.payStatements || []).filter(function (x) { return x.empId === p.id; }).sort(function (a, b) { return a.checkDate < b.checkDate ? 1 : -1; });
      var per = E.curPeriod();
      var proj = E.gross(p.id, per.id);
      return h`<div class="adp-page"><h1 class="adp-h1">Pay</h1>${UI.card("Estimated gross for the current pay period", h`<p class="adp-big">${TS.money(proj)}</p><p class="adp-muted">Estimate from your timecard for ${UI.periodLabel(per)}. Final pay is on your pay statement after payroll is processed.</p>`)}
        ${UI.card("Pay statements", list.length ? UI.table([{ label: "Check date", render: function (x) { return UI.date(x.checkDate); } }, { label: "Pay period", render: function (x) { return UI.periodLabel(E.period(x.periodId)); } }, { label: "Gross", cls: "r", render: function (x) { return TS.money(x.gross); } }, { label: "Taxes", cls: "r", render: function (x) { return TS.money(x.fed + x.fica + x.state); } }, { label: "Net", cls: "r", render: function (x) { return TS.money(x.net); } }, { label: "", render: function (x) { return UI.btn("View", "e-paystub", { cls: "sm", data: { id: x.id } }); } }], list) : UI.empty("No pay statements yet"))}</div>`;
    },
  });
  ADP.on("e-paystub", function (el) {
    var x = TS.byId(S().payStatements, el.getAttribute("data-id"));
    UI.modal({ title: "Pay statement " + UI.date(x.checkDate), size: "lg", body: h`${UI.table([{ label: "Earnings", render: function (l) { return l.name; } }, { label: "Hours", cls: "r", render: function (l) { return l.hours.toFixed(2); } }, { label: "Rate", cls: "r", render: function (l) { return l.rate ? TS.money(l.rate) : ""; } }, { label: "Amount", cls: "r", render: function (l) { return TS.money(l.amount); } }], x.lines)}${UI.kv([["Gross pay", TS.money(x.gross)], ["Federal income tax", TS.money(x.fed)], ["Social Security and Medicare", TS.money(x.fica)], ["State tax", TS.money(x.state)], ["Net pay", TS.money(x.net)]])}`, actions: [{ label: "Print", onClick: function () { TS.print(); return false; } }, { label: "Close", primary: true }] });
  });
  R("/benefits", {
    title: "Benefits", roles: ["Employee", "Manager", "Practitioner"], help: "Your time off plans and how they accrue.",
    render: function () {
      var p = ADP.me();
      return h`<div class="adp-page"><h1 class="adp-h1">Benefits and Time Off Plans</h1>${UI.card("Your time off balances", ADP.balanceTable(p.id))}${p.policies.map(E.policy).map(function (pol) { var b = E.balance(p.id, pol.id); return UI.card(pol.name, UI.kv([["Accrual", pol.engine === "Per pay period" ? (b.policy.tiers[0].annual + " hours a year, paid out each pay period") : pol.engine === "Hours worked" ? "1 hour for every " + pol.perHours + " hours worked" : pol.tiers[0].annual + " hours granted each year"], ["Waiting period", pol.waitingDays + " days"], ["Cap", pol.cap + " hours"], ["Carry-over", pol.carryOver + (pol.carryOver === "Maximum" ? " up to " + pol.carryMax + " hours" : "")], ["Resets", pol.reset]])); })}</div>`;
    },
  });
})(typeof window !== "undefined" ? window : globalThis);
