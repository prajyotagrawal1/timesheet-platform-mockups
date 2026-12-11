/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: Setup part 2. Shift and schedule templates, predictive scheduling, time off policies and the PTO plan wizard,
 * system options, notifications, punch controls, time clocks, pay code distribution, and People maintenance (employees, users,
 * security groups, access profiles, biometrics) with the security checkpoint for sensitive changes. */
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
  var SETUP = ADP.setup;
  var define = SETUP.define;
  var clone = SETUP.clone;
  var slug = SETUP.slug;
  var nameOpts = SETUP.nameOpts;
  var codeOpts = SETUP.codeOpts;
  var numInput = SETUP.numInput;
  function S() { return ADP.st(); }
  function today() { return TS.clock.today(); }
  function uid() { return S().session.userId; }
  var G_RULES = "Time & Attendance Rules";
  var G_SCHED = "Scheduling";
  var G_TIME = "Time Off and Accruals";
  var G_COMPANY = "Company Setup";
  var G_DEV = "Time Clocks and Devices";
  var yn = function (b) { return b ? "Yes" : "No"; };

  /* ---------------- security checkpoint (A-262) ---------------- */
  ADP.checkpoint = function (reason) {
    return new Promise(function (resolve) {
      if (V.cpOk) { resolve(true); return; }
      var code = String(100000 + ((S().rev * 7919 + 13) % 900000));
      var sent = false;
      function send() { A.mut(function () { A.email(uid(), "Your ADP verification code", "Use verification code " + code + " to confirm: " + reason + ". The code expires in 10 minutes. If you did not request it, contact your administrator."); }); sent = true; }
      send();
      var done = false;
      UI.modal({
        title: "Security checkpoint", size: "sm", id: "cp",
        body: h`<p>For your security, confirm this sensitive change: <b>${reason}</b>.</p><p class="adp-muted">We sent a 6-digit verification code to ${ADP.me().email}. In this mock-up the message is in the Email outbox at the top of the page.</p>${UI.field("Verification code", UI.input("code", "", { ph: "6 digits", max: 6, fk: "cp-code" }))}<div class="adp-formerr-slot"></div><p>${UI.link("Send a new code", "cp-resend", {})}</p>`,
        actions: [{ label: "Cancel", id: "cancel", onClick: function () { done = true; resolve(false); } }, { label: "Verify", id: "verify", primary: true, onClick: function (m, vals) {
          if (String(vals.code).trim() !== code) { var slot = m.body.querySelector(".adp-formerr-slot"); slot.innerHTML = '<div class="adp-callout adp-c-err" role="alert">That code is not correct. Check the code in the Email outbox and try again.</div>'; return false; }
          V.cpOk = true; done = true; resolve(true);
        } }],
        onClose: function () { if (!done) resolve(false); },
      });
      ADP.on("cp-resend", function () { send(); TS.ui.toast("A new verification code was sent.", { type: "success" }); });
      if (!sent) send();
    });
  };

  /* ---------------- shift templates ---------------- */
  var COLORS = [["#2f6fb0", "Blue"], ["#2e8b57", "Green"], ["#7a4fb5", "Purple"], ["#c27a12", "Amber"], ["#b5423f", "Red"], ["#0e7490", "Teal"], ["#6b7280", "Gray"]];
  define({ id: "shifttemplates", group: G_SCHED, label: "Shift Templates", single: "shift template", coll: "shiftTemplates", size: "xl", desc: "A shift template is a reusable shift with Regular, Transfer (different labor) and Break segments. Use End Day 2 for shifts that cross midnight.", copy: true, newKey: function (n) { return "ST-" + slug(n); },
    cols: [{ label: "Name", render: function (t) { return h`<span class="adp-sw" style="background:${t.color}"></span> ${t.name}`; } }, { label: "Tags", render: function (t) { return t.tags.join(", "); } }, { label: "Hours", render: function (t) { var g = t.segments; return g.length ? g[0].start + " - " + g[g.length - 1].end : ""; } }, { label: "Segments", cls: "r", render: function (t) { return t.segments.length; } }, { label: "Labor", render: function (t) { return [t.dept && E.deptName(t.dept), t.loc && E.loc(t.loc)].filter(Boolean).join(" / "); } }],
    fields: [{ n: "name", l: "Name" }, { n: "color", l: "Color", t: "sel", opts: COLORS }, { n: "tags", l: "Tags (comma separated)", get: function (r) { return (r.tags || []).join(", "); } }, { n: "dept", l: "Department", t: "sel", opts: function () { return [{ value: "", label: "(employee default)" }].concat(S().laborCats.depts.map(function (d) { return { value: d.code, label: d.code + " " + d.name }; })); } }, { n: "job", l: "Job", t: "sel", opts: function () { return [{ value: "", label: "(employee default)" }].concat(S().laborCats.jobs.map(function (j) { return { value: j.id, label: j.name }; })); } }, { n: "loc", l: "Location", t: "sel", opts: function () { return [{ value: "", label: "(employee default)" }].concat(S().laborCats.locs.map(function (l) { return { value: l.id, label: l.code + " " + l.name }; })); } },
      { n: "segments", t: "rows", l: "Segments", err: "seg", hint: "Times accept 8, 8:30a or 17:00.", blank: function () { return { type: "Regular", day: 1, start: "", endDay: 1, end: "" }; }, cols: [{ n: "type", l: "Type", t: "sel", opts: ["Regular", "Transfer", "Break"], w: "110px" }, { n: "day", l: "Start day", t: "sel", opts: [["1", "1"], ["2", "2"]], cast: "int", w: "70px", err: "sd" }, { n: "start", l: "Start", w: "90px", err: "st" }, { n: "endDay", l: "End day", t: "sel", opts: [["1", "1"], ["2", "2"]], cast: "int", w: "70px", err: "ed" }, { n: "end", l: "End", w: "90px", err: "en" }] }],
    blank: function () { return { id: "", name: "", color: "#2f6fb0", tags: [], segments: [{ type: "Regular", day: 1, start: "", endDay: 1, end: "" }], dept: "", job: "", loc: "" }; },
    build: function (r, v, b, isNew) { if (isNew) r.id = "ST-" + slug(r.name); r.tags = String(v.tags || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean); r.segments.forEach(function (g) { g.start = TS.dur.parseTime(g.start) || g.start; g.end = TS.dur.parseTime(g.end) || g.end; if (isNaN(g.day)) g.day = 1; if (isNaN(g.endDay)) g.endDay = 1; }); } });

  /* ---------------- schedule templates ---------------- */
  define({ id: "scheduletemplates", group: G_SCHED, label: "Schedule Templates", single: "schedule template", coll: "schedTemplates", size: "xl", desc: "A schedule template repeats shift templates over 1 to 8 weeks. Assign it to employees from My Team > Schedules > Assign Template.", copy: true, newKey: function (n) { return "SCH-" + slug(n); },
    cols: [{ label: "Name", key: "name" }, { label: "Weeks", cls: "r", key: "weeks" }, { label: "Shifts per cycle", cls: "r", render: function (t) { return t.pattern.reduce(function (a, wk) { return a + wk.filter(Boolean).length; }, 0); } }, { label: "Pattern", render: function (t) { return t.pattern[0].map(function (x, i) { return (x ? "" : "-") + (x ? "SMTWTFS"[i] : "SMTWTFS"[i]); }).join(" "); } }],
    fields: [{ n: "name", l: "Name" }, { n: "weeks", l: "Weeks in rotation", t: "sel", cast: "int", opts: [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return [String(n), String(n)]; }) }],
    after: function (rec) {
      var sts = S().shiftTemplates;
      var opts = [{ value: "", label: "Off" }].concat(sts.map(function (t) { return { value: t.id, label: t.name }; }));
      var days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      var rows = [];
      for (var w = 0; w < 8; w++) rows.push(w);
      return h`<div class="wide adp-rows"><div class="adp-rows-h"><b>Weekly pattern</b></div><div class="adp-tbl-wrap"><table class="adp-tbl adp-tbl-sm" id="sch-pat"><thead><tr><th>Week</th>${days.map(function (d) { return h`<th>${d}</th>`; })}</tr></thead><tbody>${rows.map(function (w) { var wk = rec.pattern[w] || []; return h`<tr data-wk="${w}" ${w >= rec.weeks ? raw("hidden") : ""}><td>${w + 1}</td>${days.map(function (d, i) { return h`<td><select class="adp-sel" name="pat-${w}-${i}" aria-label="Week ${w + 1} ${d}">${UI.opts(opts, wk[i] || "")}</select></td>`; })}</tr>`; })}</tbody></table></div></div>`;
    },
    blank: function () { return { id: "", name: "", weeks: 1, pattern: [[null, null, null, null, null, null, null]] }; },
    build: function (r, v, b, isNew) { if (isNew) r.id = "SCH-" + slug(r.name); var pat = []; for (var w = 0; w < r.weeks; w++) { var wk = []; for (var d = 0; d < 7; d++) wk.push(v["pat-" + w + "-" + d] || null); pat.push(wk); } r.pattern = pat; if (!pat.some(function (wk) { return wk.some(Boolean); })) { r.name = r.name; } } });
  ADP.onChange("sch-weeks", function () {});
  var origDef = SETUP.defs.scheduletemplates;
  origDef.fields[1].chg = "sch-weeks";
  ADP.onChange("sch-weeks", function (el) { var n = parseInt(el.value, 10); TS.$$("#sch-pat tbody tr").forEach(function (tr) { tr.hidden = parseInt(tr.getAttribute("data-wk"), 10) >= n; }); });

  /* ---------------- time off policies + PTO plan wizard ---------------- */
  define({ id: "policies", group: G_TIME, label: "Time Off Policies", single: "time off policy", coll: "timeOffPolicies", size: "xl", desc: "Accrual engine (per pay period, per hours worked or annual grant), tenure tiers, waiting period, cap and carry-over.", copy: true, newKey: function (n) { return "POL-" + slug(n); },
    extraBtn: function () { return UI.btn("PTO plan wizard", "pol-wiz", { id: "btn-pto-wizard", icon: "star", disabled: !A.can("setup.manage") }); },
    cols: [{ label: "Name", key: "name" }, { label: "Pay code", key: "payCode" }, { label: "Accrual", key: "engine" }, { label: "Waiting (days)", cls: "r", key: "waitingDays" }, { label: "Cap", cls: "r", render: function (p) { return p.cap + " h"; } }, { label: "Carry-over", render: function (p) { return p.carryOver === "Maximum" ? "Up to " + p.carryMax + " h" : p.carryOver; } }, { label: "Employees", cls: "r", render: function (p) { return S().people.filter(function (x) { return x.policies.indexOf(p.id) !== -1; }).length; } }],
    fields: [{ n: "name", l: "Name" }, { n: "payCode", l: "Pay code", t: "sel", opts: function () { return codeOpts(function (c) { return ["PTO", "SICK", "BRV", "JURY", "HOL"].indexOf(c.code) !== -1; }); } }, { n: "engine", l: "Accrual engine", t: "sel", opts: ["Per pay period", "Hours worked", "Annual grant"] }, { n: "perHours", l: "Hours worked per 1 hour earned", t: "num", hint: "Hours worked engine only." }, { n: "waitingDays", l: "Waiting period (days)", t: "num" }, { n: "cap", l: "Balance cap (hours)", t: "num" }, { n: "carryOver", l: "Carry-over", t: "sel", opts: ["None", "Maximum", "Unlimited"] }, { n: "carryMax", l: "Carry-over maximum (hours)", t: "num" }, { n: "reset", l: "Resets on", t: "sel", opts: ["Calendar year", "Anniversary date", "Fiscal year"] }, { n: "negativeAllowed", l: "Allow a negative balance", t: "chk" }, { n: "requestable", l: "Employees can request this time off", t: "chk" },
      { n: "tiers", t: "rows", l: "Accrual by tenure", err: "t", hint: "Annual hours earned by years of service. Years must not overlap.", blank: function () { return { fromYrs: 0, toYrs: 99, annual: 40 }; }, cols: [{ n: "fromYrs", l: "From year", t: "num", w: "100px" }, { n: "toYrs", l: "To year", t: "num", w: "100px", err: "ty" }, { n: "annual", l: "Annual hours", t: "num", w: "120px", err: "an" }] }],
    blank: function () { return { id: "", name: "", payCode: "PTO", engine: "Per pay period", perHours: 0, tiers: [{ fromYrs: 0, toYrs: 99, annual: 80 }], waitingDays: 0, cap: 120, carryOver: "None", carryMax: 0, reset: "Calendar year", negativeAllowed: false, requestable: true }; },
    build: function (r, v, b, isNew) { if (isNew) r.id = "POL-" + slug(r.name); ["perHours", "waitingDays", "cap", "carryMax"].forEach(function (k) { if (isNaN(r[k])) r[k] = 0; }); } });
  ADP.on("pol-wiz", function () {
    var step = 1;
    var s = S();
    var body = h`<div class="adp-wiz"><div class="adp-stepper" role="list"><div class="adp-stp cur" data-s="1" role="listitem"><span class="n">1</span>Basics</div><div class="adp-stp" data-s="2" role="listitem"><span class="n">2</span>Accrual</div><div class="adp-stp" data-s="3" role="listitem"><span class="n">3</span>Carry-over</div><div class="adp-stp" data-s="4" role="listitem"><span class="n">4</span>Assign</div></div>
      <div data-step="1"><div class="adp-form">${UI.field("Plan name", UI.input("name", "", { ph: "Paid Time Off 2027" }))}${UI.field("Pay code", UI.select("payCode", codeOpts(function (c) { return ["PTO", "SICK", "BRV", "JURY"].indexOf(c.code) !== -1; }), "PTO"))}${UI.field("Waiting period (days)", numInput("waitingDays", 90, { step: 1, min: 0 }))}${UI.checkbox("requestable", true, "Employees can request this time off")}</div></div>
      <div data-step="2" hidden><div class="adp-form">${UI.field("How is time earned?", UI.select("engine", ["Per pay period", "Hours worked", "Annual grant"], "Per pay period"))}${UI.field("Hours worked per 1 hour earned", numInput("perHours", 30, { step: 1, min: 0 }), "", "Hours worked engine only.")}${UI.field("Annual hours: 0 to 2 years", numInput("t1", 80, { min: 0 }))}${UI.field("Annual hours: 2 to 5 years", numInput("t2", 120, { min: 0 }))}${UI.field("Annual hours: 5 years and over", numInput("t3", 160, { min: 0 }))}</div></div>
      <div data-step="3" hidden><div class="adp-form">${UI.field("Balance cap (hours)", numInput("cap", 200, { min: 0 }))}${UI.field("Carry-over", UI.select("carryOver", ["None", "Maximum", "Unlimited"], "Maximum"))}${UI.field("Carry-over maximum (hours)", numInput("carryMax", 40, { min: 0 }))}${UI.field("Resets on", UI.select("reset", ["Calendar year", "Anniversary date", "Fiscal year"], "Calendar year"))}${UI.checkbox("negativeAllowed", false, "Allow a negative balance")}</div></div>
      <div data-step="4" hidden><p class="adp-muted">Choose who gets this plan. You can change assignments later in People > Employees.</p><div class="adp-multi">${s.people.filter(function (p) { return p.status === "Active" && p.entryType !== "view"; }).map(function (p) { return h`<label class="adp-chk"><input type="checkbox" data-wizemp value="${p.id}" /> ${p.name}</label>`; })}</div><div class="adp-formerr-slot"></div></div></div>`;
    var m = UI.modal({ title: "PTO plan wizard", size: "lg", body: body, actions: [
      { label: "Back", id: "back", onClick: function (mm) { go(mm, step - 1); return false; } },
      { label: "Next", id: "next", primary: true, onClick: function (mm, vals) {
        var errs = {};
        if (step === 1) { if (!String(vals.name).trim()) errs.name = "Enter a plan name."; }
        if (step === 2) { ["t1", "t2", "t3"].forEach(function (k) { if (isNaN(parseFloat(vals[k])) || parseFloat(vals[k]) < 0) errs[k] = "Enter annual hours."; }); if (vals.engine === "Hours worked" && !(parseFloat(vals.perHours) > 0)) errs.perHours = "Enter hours worked per 1 hour earned."; }
        if (step === 3) { if (isNaN(parseFloat(vals.cap)) || parseFloat(vals.cap) < 0) errs.cap = "Enter a cap."; if (vals.carryOver === "Maximum" && isNaN(parseFloat(vals.carryMax))) errs.carryMax = "Enter the carry-over maximum."; }
        if (Object.keys(errs).length) { UI.attachErrs(mm, errs); return false; }
        UI.attachErrs(mm, {});
        if (step < 4) { go(mm, step + 1); return false; }
        var n = parseFloat;
        var rec = { id: "POL-" + slug(vals.name), name: String(vals.name).trim(), payCode: vals.payCode, engine: vals.engine, perHours: n(vals.perHours) || 0, tiers: [{ fromYrs: 0, toYrs: 2, annual: n(vals.t1) }, { fromYrs: 2, toYrs: 5, annual: n(vals.t2) }, { fromYrs: 5, toYrs: 99, annual: n(vals.t3) }], waitingDays: n(vals.waitingDays) || 0, cap: n(vals.cap), carryOver: vals.carryOver, carryMax: vals.carryOver === "Maximum" ? n(vals.carryMax) : 0, reset: vals.reset, negativeAllowed: !!vals.negativeAllowed, requestable: !!vals.requestable };
        if (S().timeOffPolicies.some(function (p) { return p.id === rec.id; })) { mm.body.querySelector(".adp-formerr-slot").innerHTML = '<div class="adp-callout adp-c-err" role="alert">A plan with this name already exists. Go back and choose another name.</div>'; return false; }
        var r = A.setupSave("timeOffPolicies", rec, true);
        if (!r.ok) { mm.body.querySelector(".adp-formerr-slot").innerHTML = '<div class="adp-callout adp-c-err" role="alert">' + TS.esc(r.error) + "</div>"; return false; }
        var ids = TS.$$("[data-wizemp]", mm.body).filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
        A.mut(function (st) { ids.forEach(function (id) { var p = TS.byId(st.people, id); if (p.policies.indexOf(rec.id) === -1) p.policies.push(rec.id); }); });
        UI.flash({ ok: true, message: "Plan " + rec.name + " created and assigned to " + ids.length + " employee(s)." });
        return true;
      } },
    ] });
    function go(mm, to) {
      step = Math.max(1, Math.min(4, to));
      TS.$$("[data-step]", mm.body).forEach(function (p) { p.hidden = parseInt(p.getAttribute("data-step"), 10) !== step; });
      TS.$$(".adp-stp", mm.body).forEach(function (p) { var n = parseInt(p.getAttribute("data-s"), 10); p.className = "adp-stp" + (n === step ? " cur" : n < step ? " done" : ""); });
      mm.el.querySelector('[data-modal-action="next"]').textContent = step === 4 ? "Create plan" : "Next";
      mm.el.querySelector('[data-modal-action="back"]').disabled = step === 1;
    }
    go(m, 1);
  });

  /* ---------------- predictive scheduling (A-219) ---------------- */
  function formPage(o) {
    return h`<div class="adp-page"><h1 class="adp-h1">${o.title}</h1><p class="adp-sub">${o.desc}</p>${UI.card("", h`<div class="adp-form" id="${o.id}">${o.fields.map(function (f) { return SETUP.field(f, o.rec, false); })}</div>${o.extra || ""}<div class="adp-tile-f">${UI.btn("Save", o.act, { cls: "primary", id: "btn-" + o.act, disabled: !o.can })}${UI.btn("Cancel changes", "fp-cancel", {})}${o.can ? "" : h`<span class="adp-hint">You do not have permission to change these settings.</span>`}</div>`)}</div>`;
  }
  ADP.on("fp-cancel", function () { ADP.render(); });
  function readForm(id, fields) {
    var box = TS.$("#" + id);
    var vals = UI.readForm(box);
    var out = {};
    fields.forEach(function (f) { out[f.n] = SETUP.readField(f, vals, box); });
    return out;
  }
  var PRED_FIELDS = [{ n: "enabled", l: "Predictive scheduling is on", t: "chk", wide: true }, { n: "noticeDays", l: "Required notice (days)", t: "num", hint: "Changes inside this window to a published shift earn a premium." }, { n: "effFrom", l: "Effective from", t: "date" }, { n: "criteria", l: "Premium applies when a shift is", t: "multi", opts: ["Shift Added", "Shift Deleted", "Shift Extended", "Shift Shortened", "Shift Moved"] }, { n: "bonusKind", l: "Premium type", t: "sel", opts: ["Fixed", "Percent"] }, { n: "bonusHours", l: "Fixed premium (hours of pay)", t: "num" }, { n: "bonusPct", l: "Percent premium (% of shift pay)", t: "num" }, { n: "wageRate", l: "Rate used", t: "sel", opts: ["% of regular rate", "Base rate", "Weighted average rate"] }, { n: "payCode", l: "Premium pay code", t: "sel", opts: function () { return codeOpts(function (c) { return c.auto; }); } }, { n: "excludeSelfService", l: "Do not charge a premium for employee-initiated swaps and claims", t: "chk", wide: true }];
  define({ id: "predictive", group: G_SCHED, label: "Predictive Scheduling", single: "", coll: "predictive", cap: "setup.manage", page: function () { return formPage({ id: "pred-form", title: "Predictive Scheduling", desc: "Pay a premium when a published schedule changes inside the notice window. Tags created by schedule changes are reviewed in My Team > Schedules > Predictive Scheduling.", rec: S().predictive, fields: PRED_FIELDS, act: "pred-save", can: A.can("setup.manage") }); } });
  ADP.on("pred-save", function () { var o = readForm("pred-form", PRED_FIELDS); if (isNaN(o.noticeDays)) o.noticeDays = -1; if (isNaN(o.bonusHours)) o.bonusHours = 0; if (isNaN(o.bonusPct)) o.bonusPct = 0; if (o.bonusKind === "Fixed" && !(o.bonusHours > 0) && o.enabled) { UI.flash({ ok: false, error: "Enter the premium hours (greater than zero) for a fixed premium." }); return; } UI.flash(A.savePredictive(o)); ADP.render(); });

  /* ---------------- system options (A-217, A-220, A-171, A-269) ---------------- */
  var BAL_FIELDS = ["Carry Over", "Earned/Adjusted", "Taken", "Scheduled", "Future Projections", "Balance"];
  var SYS_FIELDS = [{ n: "language", l: "Default language and culture", t: "sel", opts: [["en-US", "English (United States)"], ["en-GB", "English (United Kingdom)"], ["es-US", "Spanish (United States)"], ["fr-CA", "French (Canada)"]] }, { n: "postingNoticeHours", l: "Time off posting: hours before the date", t: "num", hint: "Approved time off posts to the timecard this many hours before the day." }, { n: "breakPolicy", l: "Default break treatment", t: "sel", opts: [["unpaid", "Unpaid (deduct from schedule; meal punch or auto-deduct)"], ["paid", "Paid (break is work time; no auto meal deduction)"]], hint: "Paid vs unpaid break handling for schedule hours and meal rules." }, { n: "autoStateOT", l: "Automatic state overtime by work location", t: "chk", wide: true, hint: "Employees in CA, CO or NV use that state's overtime rules even when their pay class is Federal." }, { n: "includeFuture", l: "Include future projections in the available balance", t: "chk", wide: true }, { n: "plusScheduling", l: "Timekeeping Plus Scheduling add-on", t: "chk", wide: true, hint: "Turns on the guided Run Payroll flow (Process > Payroll > Run Payroll)." }, { n: "balanceFields", l: "Balance columns shown to employees", t: "multi", opts: BAL_FIELDS }];
  define({ id: "options", group: G_COMPANY, label: "System Options", single: "", coll: "systemOptions", page: function () { var o = clone(S().systemOptions); if (o.postingNoticeHours == null) o.postingNoticeHours = 24; if (o.plusScheduling == null) o.plusScheduling = true; return formPage({ id: "sys-form", title: "System Options", desc: "Company-wide Time & Attendance options.", rec: o, fields: SYS_FIELDS, act: "sys-save", can: A.can("setup.manage") }); } });
  ADP.on("sys-save", function () { var o = readForm("sys-form", SYS_FIELDS); if (isNaN(o.postingNoticeHours) || o.postingNoticeHours < 0 || o.postingNoticeHours > 168) { UI.flash({ ok: false, error: "Posting notice is 0 to 168 hours." }); return; } if (!o.balanceFields.length) { UI.flash({ ok: false, error: "Choose at least one balance column." }); return; } UI.flash(A.saveSystemOptions(o)); ADP.render(); });

  /* ---------------- notifications (A-218) ---------------- */
  define({ id: "notifications", group: G_COMPANY, label: "Notification Rules", single: "notification rule", coll: "notifRules", noDelete: true, desc: "Reminders sent to the Home page and by email. The Prepare for Payroll and approval reminders run before the period ends.",
    cols: [{ label: "Rule", key: "name" }, { label: "Audience", key: "audience" }, { label: "Days before period end", cls: "r", key: "daysBefore" }, { label: "Home", render: function (r) { return yn(r.home); } }, { label: "Email", render: function (r) { return yn(r.email); } }, { label: "Status", render: function (r) { return r.enabled ? UI.badge("On", "green") : UI.badge("Off", "gray"); } }],
    fields: [{ n: "name", l: "Rule" }, { n: "audience", l: "Audience", t: "sel", opts: ["Employee", "Manager", "Practitioner"] }, { n: "daysBefore", l: "Days before the period ends", t: "num" }, { n: "home", l: "Show on Home page", t: "chk" }, { n: "email", l: "Send email", t: "chk" }, { n: "enabled", l: "Rule is on", t: "chk" }],
    blank: function () { return { id: "NR-" + (S().notifRules.length + 1), name: "", audience: "Manager", daysBefore: 1, email: true, home: true, enabled: true }; },
    build: function (r) { if (isNaN(r.daysBefore) || r.daysBefore < 0) r.daysBefore = 0; } });

  /* ---------------- punch controls ---------------- */
  var PUNCH_FIELDS = [{ n: "webPunch", l: "Employees can clock from the web", t: "chk" }, { n: "mobilePunch", l: "Employees can clock from ADP Mobile", t: "chk" }, { n: "phonePunch", l: "Employees can clock by phone (IVR)", t: "chk" }, { n: "mobileMode", l: "Mobile location", t: "sel", opts: ["Off", "Capture location only", "Require location within geofence"] }, { n: "allowDenied", l: "Allow clocking when location permission is denied", t: "chk" }, { n: "ipRestrict", l: "Restrict web clocking to approved IP ranges", t: "chk" }, { n: "remoteExempt", l: "Remote employees are exempt from IP restriction", t: "chk" }, { n: "kioskIdleSec", l: "Kiosk auto sign-out (seconds)", t: "num" }];
  A.saveIpRange = function (rec, del) {
    if (!A.can("devices.manage") && !A.can("setup.manage")) return A.fail("You do not have permission.");
    if (!del) {
      if (!rec.label || !rec.label.trim()) return A.fail("Enter a label.", { errors: { label: "Enter a label." } });
      var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/.exec(rec.cidr || "");
      if (!m || [m[1], m[2], m[3], m[4]].some(function (x) { return +x > 255; }) || +m[5] > 32) return A.fail("Enter a valid range such as 203.0.113.0/24.", { errors: { cidr: "Enter a valid CIDR range." } });
    }
    A.mut(function (st) { var l = st.locationSettings.ipRanges; if (del) st.locationSettings.ipRanges = l.filter(function (x) { return x.id !== rec.id; }); else { var i = l.map(function (x) { return x.id; }).indexOf(rec.id); if (i === -1) l.push(Object.assign({ id: A.nid("ip") }, rec)); else l[i] = rec; } });
    return A.ok({ message: del ? "IP range removed." : "IP range saved." });
  };
  define({ id: "punchcontrols", group: G_DEV, label: "Punch Controls (IP and Location)", single: "", coll: "locationSettings", cap: "devices.manage", page: function () {
    var ls = S().locationSettings;
    var extra = h`<h3 class="adp-h3">Approved IP ranges</h3>${UI.table([{ label: "Label", key: "label" }, { label: "Range (CIDR)", key: "cidr" }, { label: "", render: function (r) { return h`${UI.btn("Edit", "ip-edit", { cls: "sm", data: { id: r.id } })} ${UI.btn("Remove", "ip-del", { cls: "sm", data: { id: r.id } })}`; } }], ls.ipRanges, { cls: "adp-tbl-sm", emptyTitle: "No approved ranges", emptyText: "With IP restriction on, nobody can clock from the web." })}<div class="adp-tile-f">${UI.btn("Add IP range", "ip-add", { icon: "plus" })}</div><div class="adp-callout adp-c-info">${UI.icon("info", 18)}<div><b>Electronic Visit Verification (EVV).</b> Home-care companies that must dual-clock (visit start and end at the client address) configure EVV with their ADP representative. This product records single clocking with location and does not submit EVV data to state aggregators.</div></div>`;
    return formPage({ id: "punch-form", title: "Punch Controls (IP and Location)", desc: "Where and how employees may clock. Geofences are the locations in Labor Categories.", rec: ls, fields: PUNCH_FIELDS, act: "punch-save", can: A.can("devices.manage") || A.can("setup.manage"), extra: extra });
  } });
  ADP.on("punch-save", function () { var o = readForm("punch-form", PUNCH_FIELDS); if (isNaN(o.kioskIdleSec) || o.kioskIdleSec < 10 || o.kioskIdleSec > 600) { UI.flash({ ok: false, error: "Kiosk auto sign-out is 10 to 600 seconds." }); return; } UI.flash(A.saveLocationSettings(o)); ADP.render(); });
  function ipDialog(rec) {
    UI.formModal({ title: rec.id ? "Edit IP range" : "Add IP range", size: "sm", body: h`<div class="adp-form">${UI.field("Label", UI.input("label", rec.label || ""))}${UI.field("Range (CIDR)", UI.input("cidr", rec.cidr || "", { ph: "203.0.113.0/24" }))}</div>`, save: function (v) { return A.saveIpRange(Object.assign({}, rec, { label: v.label, cidr: v.cidr.trim() }), false); } });
  }
  ADP.on("ip-add", function () { ipDialog({}); });
  ADP.on("ip-edit", function (el) { ipDialog(clone(S().locationSettings.ipRanges.filter(function (x) { return x.id === el.getAttribute("data-id"); })[0])); });
  ADP.on("ip-del", function (el) { var id = el.getAttribute("data-id"); UI.confirm({ title: "Remove IP range", message: "Remove this approved IP range?", confirmLabel: "YES, REMOVE", danger: true }).then(function (y) { if (y) { UI.flash(A.saveIpRange({ id: id }, true)); ADP.render(); } }); });

  /* ---------------- time clocks ---------------- */
  A.syncDevice = function (id) {
    if (!A.can("devices.manage")) return A.fail("You do not have permission to manage time clocks.");
    var d = TS.byId(S().devices, id);
    if (d.status === "Offline") return A.fail(d.name + " is offline. Check power and network, then try again.");
    A.mut(function (st) { var x = TS.byId(st.devices, id); x.lastSync = TS.clock.now ? TS.clock.now().slice(0, 16) : today() + "T09:00"; });
    return A.ok({ message: d.name + " synchronized. Employees and settings are up to date." });
  };
  define({ id: "clocks", group: G_DEV, label: "Time Clocks", single: "time clock", coll: "devices", cap: "devices.manage", size: "lg", desc: "ADP 700 and 300 time clocks, and the Time Kiosk app. Double-punch prevention ignores a second punch inside the minimum interval.", copy: true, newKey: function (n) { return "CLK-" + slug(n); },
    cols: [{ label: "Name", key: "name" }, { label: "Model", key: "model" }, { label: "Location", render: function (d) { return E.loc(d.location); } }, { label: "Serial", key: "serial" }, { label: "Status", render: function (d) { return d.status === "Online" ? UI.badge("Online", "green") : UI.badge(d.status, "red"); } }, { label: "Last sync", render: function (d) { return UI.stamp(d.lastSync); } }, { label: "Methods", render: function (d) { return d.methods.join(", "); } }, { label: "Firmware", key: "firmware" }],
    rowActs: function (d) { return h` ${UI.btn("Sync now", "clk-sync", { cls: "sm", data: { id: d.id } })}`; },
    fields: [{ n: "name", l: "Name" }, { n: "model", l: "Model", t: "sel", opts: ["ADP 700 Timeclock", "ADP 300 Timeclock", "ADP Time Kiosk app"] }, { n: "location", l: "Location", t: "sel", opts: function () { return S().laborCats.locs.map(function (l) { return { value: l.id, label: l.code + " " + l.name }; }); } }, { n: "conn", l: "Connection", t: "sel", opts: ["Cloud Connect", "Direct", "Wi-Fi", "Ethernet"] }, { n: "serial", l: "Serial number" }, { n: "status", l: "Status", t: "sel", opts: ["Online", "Offline"] }, { n: "firmware", l: "Firmware" }, { n: "doublePunchMin", l: "Double-punch prevention (minutes)", t: "num" }, { n: "biometrics", l: "Biometric reader attached", t: "chk" }, { n: "methods", l: "Sign-in methods", t: "multi", opts: ["Badge", "PIN", "Face", "QR", "Finger"] }, { n: "functionKeys", l: "Function keys (ADP 700)", t: "multi", opts: ["Transfer", "Lunch", "Tips", "Last Punch"] }],
    blank: function () { return { id: "", name: "", model: "ADP 700 Timeclock", location: "01", conn: "Cloud Connect", serial: "", status: "Online", lastSync: today() + "T09:00", firmware: "4.2.1", doublePunchMin: 1, biometrics: false, methods: ["Badge", "PIN"], functionKeys: [] }; },
    build: function (r, v, b, isNew) { if (isNew) r.id = "CLK-" + slug(r.name); if (isNaN(r.doublePunchMin)) r.doublePunchMin = -1; } });
  ADP.on("clk-sync", function (el) { UI.flash(A.syncDevice(el.getAttribute("data-id"))); ADP.render(); });

  /* ---------------- pay code distribution and combination rules (A-213) ---------------- */
  A.codeAllowed = function (payClassId, code) { var d = S().codeDist; if (!d || !d[payClassId]) return true; return d[payClassId].indexOf(code) !== -1; };
  ADP.codeAllowedFor = function (empId, code) { var p = E.person(empId); return !p || A.codeAllowed(p.payClassId, code); };
  A.saveDistribution = function (map) {
    if (!A.can("setup.manage")) return A.fail("You do not have permission.");
    for (var k in map) if (map[k].indexOf("REG") === -1 && S().payClasses.some(function (c) { return c.id === k && c.entryType !== "view"; })) return A.fail("Pay class " + k + " must keep the REG pay code.");
    A.mut(function (st) { st.codeDist = map; A.auditLog("edit", { field: "Pay code distribution", old: "", nw: "(updated)", reason: "Setup", text: "Pay code distribution changed" }); });
    return A.ok({ message: "Distribution saved. Employees only see the pay codes distributed to their pay class." });
  };
  A.generateCombos = function () {
    var s = S();
    if (!A.can("setup.manage")) return A.fail("You do not have permission.");
    var combos = [];
    s.workRules.forEach(function (w) {
      w.zoneIds.forEach(function (zid) {
        var z = TS.byId(s.zones, zid);
        w.overtimeIds.forEach(function (oid) {
          var o = TS.byId(s.overtimes, oid);
          if (!z || !o) return;
          var zc = E.code(z.payCode);
          combos.push({ id: "CB-" + w.id + "-" + z.id + "-" + o.id, workRuleId: w.id, zone: z.name, overtime: o.name, result: z.payAs === "Add to Default Pay Code" ? o.payCode + " rate plus the " + z.payCode + " differential (" + TS.money(zc.rateAdd) + " per hour)" : z.payCode + " replaces " + o.payCode + " (" + zc.rateMult + "x)" });
        });
      });
    });
    var seen = {};
    combos = combos.filter(function (c) { var k = c.zone + "|" + c.overtime + "|" + c.workRuleId; if (seen[k]) return false; seen[k] = 1; return true; });
    if (!combos.length) return A.fail("No work rule has both a zone and an overtime, so there is nothing to combine.");
    A.mut(function (st) { st.comboRules = combos; });
    return A.ok({ message: combos.length + " combination rule(s) generated." });
  };
  define({ id: "distribution", group: G_RULES, label: "Pay Code Distribution", single: "", coll: "payCodes", page: function () {
    var s = S();
    var codes = s.payCodes.filter(function (c) { return c.active; });
    var dist = s.codeDist || {};
    var can = A.can("setup.manage");
    return h`<div class="adp-page"><h1 class="adp-h1">Pay Code Distribution</h1><p class="adp-sub">Choose which pay codes each pay class can use on timecards. Combination rules are generated for every zone and overtime pair in a work rule.</p>
      ${UI.card("Distribute pay codes to pay classes", h`<div class="adp-tbl-wrap"><table class="adp-tbl adp-tbl-sm" id="dist-tbl"><thead><tr><th>Pay class</th>${codes.map(function (c) { return h`<th class="c" title="${c.name}">${c.code}</th>`; })}<th></th></tr></thead><tbody>${s.payClasses.map(function (pc) { return h`<tr data-pc="${pc.id}"><td>${pc.name}</td>${codes.map(function (c) { return h`<td class="c"><input type="checkbox" data-dc="${c.code}" aria-label="${pc.name} ${c.code}" ${(dist[pc.id] ? dist[pc.id].indexOf(c.code) !== -1 : true) ? raw("checked") : ""} ${c.code === "REG" ? raw("disabled") : ""} /></td>`; })}<td>${UI.btn("All", "dist-all", { cls: "sm", data: { id: pc.id } })}</td></tr>`; })}</tbody></table></div><div class="adp-tile-f">${UI.btn("Save distribution", "dist-save", { cls: "primary", disabled: !can })}${UI.btn("Auto-generate combination rules", "dist-combos", { disabled: !can, id: "btn-gen-combos" })}</div>`)}
      ${UI.card("Combination rules", UI.table([{ label: "Work rule", render: function (c) { return (TS.byId(s.workRules, c.workRuleId) || {}).name; } }, { label: "Zone", key: "zone" }, { label: "Overtime", key: "overtime" }, { label: "Pays", key: "result" }, { label: "", render: function (c) { return UI.btn("Remove", "dist-rm", { cls: "sm", data: { id: c.id }, disabled: !can }); } }], s.comboRules || [], { cls: "adp-tbl-sm", emptyTitle: "No combination rules yet", emptyText: "Choose Auto-generate combination rules." }))}</div>`;
  } });
  ADP.on("dist-all", function (el) { TS.$$('tr[data-pc="' + el.getAttribute("data-id") + '"] input[data-dc]').forEach(function (c) { c.checked = true; }); });
  ADP.on("dist-save", function () {
    var map = {};
    TS.$$("#dist-tbl tbody tr").forEach(function (tr) { map[tr.getAttribute("data-pc")] = TS.$$("input[data-dc]", tr).filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute("data-dc"); }); });
    var r = A.saveDistribution(map);
    UI.flash(r);
    if (r.ok) ADP.render();
  });
  ADP.on("dist-combos", function () { UI.flash(A.generateCombos()); ADP.render(); });
  ADP.on("dist-rm", function (el) { var id = el.getAttribute("data-id"); A.mut(function (st) { st.comboRules = (st.comboRules || []).filter(function (c) { return c.id !== id; }); }); ADP.render(); });

  /* ================= People maintenance ================= */
  function peopleRoute(id, label, cap, render, crumb) { R("/setup/" + id, { title: label, roles: ["Practitioner"], cap: cap, crumb: crumb || ["People", label], render: render }); }

  /* ---- employees ---- */
  A.addEmployee = function (rec) {
    var s = S();
    if (!A.can("users.manage")) return A.fail("You do not have permission to add employees.");
    var e = {};
    if (!rec.name || !rec.name.trim()) e.name = "Enter the employee's name.";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rec.email || "")) e.email = "Enter a valid email address.";
    else if (s.people.some(function (p) { return p.email.toLowerCase() === rec.email.toLowerCase(); })) e.email = "That email is already in use.";
    if (!rec.payClassId) e.payClassId = "Choose a pay class.";
    if (!(parseFloat(rec.payRate) > 0)) e.payRate = "Enter a pay rate greater than zero.";
    if (!rec.hired || rec.hired > today()) e.hired = "Enter the hire date (not in the future).";
    if (Object.keys(e).length) return A.fail(e[Object.keys(e)[0]], { errors: e });
    var n = Math.max.apply(null, s.people.map(function (p) { return parseInt(p.empNo, 10); })) + 1;
    var pin = String(3000 + n - 1000);
    while (s.people.some(function (p) { return p.pin === pin; })) pin = String(parseInt(pin, 10) + 1);
    var id = "u" + (s.people.length + 1);
    var cls = TS.byId(s.payClasses, rec.payClassId);
    A.mut(function (st) {
      st.people.push({ id: id, name: rec.name.trim(), email: rec.email.trim(), title: rec.title || "", dept: E.deptName(rec.deptCode), location: "hq", role: "employee", managerId: rec.supervisorId || null, payType: cls.id === "SALARIED-EXEMPT" ? "salary" : "hourly", payRate: parseFloat(rec.payRate), billRate: 0, hired: rec.hired, empNo: String(n), phone: rec.phone || "", schedule: "std", deptCode: rec.deptCode, jobId: rec.jobId, locId: rec.locId, payClassId: rec.payClassId, entryType: cls.entryType, workState: rec.workState || "TX", sgId: rec.sgId, supervisorId: rec.supervisorId || null, badge: "B" + n, pin: pin, qr: "QR-" + n, policies: ["PTO-STD"], remote: false, bio: { face: false, finger: false, consentAt: null }, culture: "en-US", defaultEditReason: null, status: "Active", availability: [], mobileBio: false });
      st.users[id] = { accessRoles: ["Employee"], isSupervisor: false, administrator: false, groups: [], profileId: "AP-EMP", practitioner: null, superUser: false, loginStatus: "Access Granted", reportGroup: "RG-OWN" };
      A.auditLog("edit", { empId: id, field: "Employee", old: "", nw: "(hired)", reason: "Maintenance", text: "Employee added" });
      A.email(id, "Welcome to ADP Workforce Now", "Your account was created. Your kiosk PIN is " + pin + " and your badge number is B" + n + ".");
    });
    return A.ok({ message: rec.name.trim() + " added. Kiosk PIN " + pin + ", badge B" + n + ".", id: id });
  };
  var EMP_FIELDS = [{ n: "name", l: "Name" }, { n: "email", l: "Email" }, { n: "phone", l: "Phone" }, { n: "title", l: "Job title" }, { n: "hired", l: "Hire date", t: "date" }, { n: "payClassId", l: "Pay class", t: "sel", opts: function () { return nameOpts(S().payClasses); } }, { n: "payRate", l: "Pay rate ($ per hour, or hourly equivalent)", t: "num" }, { n: "deptCode", l: "Default department", t: "sel", opts: function () { return S().laborCats.depts.map(function (d) { return { value: d.code, label: d.code + " " + d.name }; }); } }, { n: "jobId", l: "Default job", t: "sel", opts: function () { return nameOpts(S().laborCats.jobs); } }, { n: "locId", l: "Default location", t: "sel", opts: function () { return S().laborCats.locs.map(function (l) { return { value: l.id, label: l.code + " " + l.name }; }); } }, { n: "workState", l: "Work state", t: "sel", opts: ADP.STATES }, { n: "sgId", l: "Security group", t: "sel", opts: function () { return nameOpts(S().securityGroups); } }, { n: "supervisorId", l: "Supervisor", t: "sel", opts: function () { return [{ value: "", label: "(none)" }].concat(S().people.filter(function (p) { return S().users[p.id].isSupervisor; }).map(function (p) { return { value: p.id, label: p.name }; })); } }];
  function empDialog(rec, isNew) {
    var fields = EMP_FIELDS.slice();
    if (!isNew) fields = fields.concat([{ n: "badge", l: "File # / badge" }, { n: "pin", l: "Kiosk PIN (4 digits)", hint: "Must be unique." }, { n: "entryType", l: "Time-entry type", t: "sel", opts: ADP.ENTRY_TYPES.map(function (t) { return [t.v, t.l]; }) }, { n: "status", l: "Status", t: "sel", opts: ["Active", "Terminated"] }, { n: "policies", l: "Time off policies", t: "multi", opts: function () { return nameOpts(S().timeOffPolicies); } }]);
    V.editor = { fields: fields };
    UI.formModal({ title: isNew ? "Add employee" : "Edit employee: " + rec.name, size: "lg", body: h`<div class="adp-form">${fields.map(function (f) { return SETUP.field(f, rec, isNew); })}</div>`,
      save: function (vals, m) {
        var out = clone(rec);
        fields.forEach(function (f) { out[f.n] = SETUP.readField(f, vals, m.body); });
        if (out.status === "Terminated" && out.id === uid()) return A.fail("You cannot terminate your own account.");
        if (isNew) return A.addEmployee(out);
        out.supervisorId = out.supervisorId || null;
        var cls = TS.byId(S().payClasses, out.payClassId);
        out.payType = cls && cls.id === "SALARIED-EXEMPT" ? "salary" : "hourly";
        out.dept = E.deptName(out.deptCode);
        return A.saveEmployee(out);
      } });
  }
  peopleRoute("employees", "Employees (Maintenance)", "users.manage", function () {
    var s = S();
    var q = (V.empQ || "").toLowerCase();
    var list = s.people.filter(function (p) { return !q || (p.name + " " + p.empNo + " " + p.title).toLowerCase().indexOf(q) !== -1; });
    var can = A.can("users.manage");
    return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">Employees (Maintenance)</h1>${UI.btn("Add employee", "emp-add", { cls: "primary", icon: "plus", disabled: !can, id: "btn-add-emp" })}</div><p class="adp-sub">Employee records drive pay class, default labor, approvals and kiosk sign-in.</p><div class="adp-filters"><label class="adp-field"><span class="adp-lbl">Find employee</span><input class="adp-in" type="search" name="eq" value="${V.empQ || ""}" data-fk="eq" data-enter="emp-find" placeholder="Name, number or title" /></label>${UI.btn("Find", "emp-find")}</div>
      ${UI.card("", UI.table([{ label: "Employee", render: function (p) { return UI.person(p, 24); } }, { label: "ID", key: "empNo" }, { label: "Title", key: "title" }, { label: "Pay class", key: "payClassId" }, { label: "Entry type", render: function (p) { return (ADP.ENTRY_TYPES.filter(function (t) { return t.v === p.entryType; })[0] || {}).l; } }, { label: "Rate", cls: "r", render: function (p) { return TS.money(p.payRate); } }, { label: "Status", render: function (p) { return p.status === "Active" ? UI.badge("Active", "green") : UI.badge(p.status, "gray"); } }, { label: "Biometrics", render: function (p) { return p.bio.face || p.bio.finger ? UI.badge("Enrolled", "blue") : "None"; } }, { label: "", render: function (p) { return h`${UI.btn("Edit", "emp-edit", { cls: "sm", data: { id: p.id }, disabled: !can })} ${UI.btn("Biometrics", "emp-bio", { cls: "sm", data: { id: p.id } })}`; } }], list, { cls: "adp-tbl-sm", emptyTitle: "No employees match" }))}</div>`;
  });
  ADP.on("emp-find", function () { var i = TS.$('input[name="eq"]'); V.empQ = i ? i.value.trim() : ""; ADP.render(); });
  ADP.on("emp-add", function () { empDialog({ id: "", name: "", email: "", phone: "", title: "", hired: today(), payClassId: "HOURLY-FED", payRate: 22, deptCode: "300", jobId: "J-TECH", locId: "01", workState: "TX", sgId: "SG-FIELD", supervisorId: "u5" }, true); });
  ADP.on("emp-edit", function (el) { empDialog(clone(E.person(el.getAttribute("data-id"))), false); });
  ADP.on("emp-bio", function (el) { ADP.bioDialog(el.getAttribute("data-id")); });
  ADP.bioDialog = function (empId) {
    var p = E.person(empId);
    var m = UI.modal({ title: "Biometrics: " + p.name, size: "md", body: h`<div id="bio-body">${bioBody(p)}</div>`, actions: [{ label: "Close", primary: true }] });
    function redraw() { var pp = E.person(empId); m.body.querySelector("#bio-body").innerHTML = bioBody(pp).toString(); }
    ADP.on("bio-enroll", function (el) { var kind = el.getAttribute("data-kind"); var cb = m.body.querySelector("[name=consent]"); var r = A.enrollBiometric(empId, kind, !!(cb && cb.checked)); UI.flash(r); redraw(); });
    ADP.on("bio-remove", function () { UI.confirm({ title: "Delete biometric data", message: "Delete " + p.name + "'s biometric data and withdraw consent? They will need to enroll again to use face or fingerprint.", confirmLabel: "YES, DELETE", danger: true }).then(function (y) { if (y) { UI.flash(A.removeBiometric(empId)); redraw(); } }); });
  };
  function bioBody(p) {
    return h`<p class="adp-muted">Face and fingerprint templates are encrypted, never stored as images, and used only to verify identity at clocks.</p>${UI.kv([["Face", p.bio.face ? UI.badge("Enrolled", "green") : "Not enrolled"], ["Fingerprint", p.bio.finger ? UI.badge("Enrolled", "green") : "Not enrolled"], ["Consent recorded", p.bio.consentAt ? UI.stamp(p.bio.consentAt) : "No consent on file"]])}<label class="adp-chk"><input type="checkbox" name="consent" ${p.bio.consentAt ? raw("checked") : ""} /> ${p.name} has read the biometric notice and consents to collection and storage of biometric identifiers (BIPA, Texas CUBI, Washington).</label><div class="adp-tile-f">${UI.btn("Enroll face", "bio-enroll", { cls: "primary", data: { kind: "face" } })}${UI.btn("Enroll fingerprint", "bio-enroll", { data: { kind: "finger" } })}${UI.btn("Delete biometric data", "bio-remove", { disabled: !(p.bio.face || p.bio.finger) })}</div>`;
  }

  /* ---- users ---- */
  var PRAC = [["", "(none)"], ["limited", "Limited Practitioner"], ["admin", "Time Administrator"], ["payroll", "Payroll Administrator"], ["super", "Super User (EL_ALL)"]];
  peopleRoute("users", "Users", "users.manage", function () {
    var s = S();
    var can = A.can("users.manage");
    return h`<div class="adp-page"><h1 class="adp-h1">Users</h1><p class="adp-sub">Access Role decides which role menus a user can open. Is Supervisor and security group access decide which employees a manager can see. Changes need a verification code.</p>
      ${UI.card("", UI.table([{ label: "User", render: function (p) { return UI.person(p, 24); } }, { label: "Access roles", render: function (p) { return s.users[p.id].accessRoles.join(", "); } }, { label: "Supervisor", render: function (p) { return yn(s.users[p.id].isSupervisor); } }, { label: "Administrator", render: function (p) { return yn(s.users[p.id].administrator); } }, { label: "Practitioner level", render: function (p) { return (PRAC.filter(function (x) { return x[0] === (s.users[p.id].practitioner || ""); })[0] || [])[1]; } }, { label: "Access profile", render: function (p) { var ap = TS.byId(s.accessProfiles, s.users[p.id].profileId); return ap ? ap.name : ""; } }, { label: "Report group", render: function (p) { return s.users[p.id].reportGroup; } }, { label: "Login", render: function (p) { var l = s.users[p.id].loginStatus; return l === "Access Granted" ? UI.badge(l, "green") : UI.badge(l, "red"); } }, { label: "", render: function (p) { return UI.btn("Edit", "usr-edit", { cls: "sm", data: { id: p.id }, disabled: !can }); } }], s.people.filter(function (p) { return p.status === "Active"; }), { cls: "adp-tbl-sm" }))}</div>`;
  });
  ADP.on("usr-edit", function (el) {
    var id = el.getAttribute("data-id");
    var s = S();
    var p = E.person(id);
    var u = s.users[id];
    UI.formModal({ title: "Edit user: " + p.name, size: "lg", saveLabel: "Save user", body: h`<div class="adp-form" id="usr-form">${SETUP.field({ n: "accessRoles", l: "Access roles", t: "multi", opts: ["Employee", "Manager", "Practitioner"] }, u, false)}${SETUP.field({ n: "isSupervisor", l: "Is Supervisor", t: "chk" }, u, false)}${SETUP.field({ n: "administrator", l: "Administrator", t: "chk" }, u, false)}${SETUP.field({ n: "practitioner", l: "Practitioner level", t: "sel", opts: PRAC, get: function (r) { return r.practitioner || ""; } }, u, false)}${SETUP.field({ n: "profileId", l: "Access profile", t: "sel", opts: nameOpts(s.accessProfiles) }, u, false)}${SETUP.field({ n: "reportGroup", l: "Report group", t: "sel", opts: [["RG-OWN", "Own reports"], ["RG-TEAM", "Team reports"], ["RG-ALL", "All company reports"]] }, u, false)}${SETUP.field({ n: "loginStatus", l: "Login status", t: "sel", opts: ["Access Granted", "Locked", "Disabled"] }, u, false)}${SETUP.field({ n: "groups", l: "Security group access (employees the user can manage)", t: "multi", opts: nameOpts(s.securityGroups) }, u, false)}</div>`,
      save: function (vals, m) {
        var body = m.body;
        var patch = { accessRoles: TS.$$('[data-multi="accessRoles"]', body).filter(function (c) { return c.checked; }).map(function (c) { return c.value; }), isSupervisor: !!vals.isSupervisor, administrator: !!vals.administrator, practitioner: vals.practitioner || null, profileId: vals.profileId, reportGroup: vals.reportGroup, loginStatus: vals.loginStatus, groups: TS.$$('[data-multi="groups"]', body).filter(function (c) { return c.checked; }).map(function (c) { return c.value; }) };
        if (patch.accessRoles.indexOf("Employee") === -1) return A.fail("Every user keeps the Employee role.");
        if (patch.accessRoles.indexOf("Manager") !== -1 && !patch.isSupervisor) return A.fail("The Manager role needs Is Supervisor turned on.");
        if (patch.practitioner && patch.accessRoles.indexOf("Practitioner") === -1) patch.accessRoles.push("Practitioner");
        if (id === uid() && (patch.accessRoles.indexOf("Practitioner") === -1 || patch.loginStatus !== "Access Granted")) return A.fail("You cannot remove your own practitioner access or lock your own login.");
        if (patch.accessRoles.indexOf("Practitioner") === -1) { patch.practitioner = null; patch.administrator = false; }
        // The verification dialog opens after this modal closes so the user sees one dialog at a time.
        setTimeout(function () { ADP.checkpoint("Change access for " + p.name).then(function (ok) { if (!ok) { UI.flash({ ok: false, error: "Change cancelled: verification was not completed." }); return; } UI.flash(A.saveUser(id, patch)); ADP.render(); }); }, 0);
        return { ok: true, message: "Verification required to finish saving." };
      } });
  });

  /* ---- security groups ---- */
  peopleRoute("security", "Security Groups", "security.manage", function () {
    var s = S();
    var tab = V.secTab || "groups";
    var can = A.can("security.manage");
    var sups = s.people.filter(function (p) { return s.users[p.id].isSupervisor; });
    var body;
    if (tab === "groups") body = UI.card("", UI.table([{ label: "Group", key: "name" }, { label: "Description", key: "desc" }, { label: "Members", cls: "r", render: function (g) { return s.people.filter(function (p) { return p.sgId === g.id; }).length; } }, { label: "Supervisors", render: function (g) { return g.supervisorIds.map(E.name).join(", "); } }, { label: "", render: function (g) { return h`${UI.btn("Edit", "sg-edit", { cls: "sm", data: { id: g.id }, disabled: !can })} ${UI.btn("Delete", "sg-del", { cls: "sm", data: { id: g.id }, disabled: !can })}`; } }], s.securityGroups, { cls: "adp-tbl-sm" }));
    else if (tab === "members") body = UI.card("Membership: which group each employee belongs to", h`<p class="adp-hint">Membership decides whose timecards fall in a group. It is separate from access: a supervisor only manages groups they were given access to.</p>${UI.table([{ label: "Employee", render: function (p) { return UI.person(p, 22); } }, { label: "Security group", render: function (p) { return h`<select class="adp-sel" data-chg="sg-member" data-id="${p.id}" aria-label="Group for ${p.name}" ${can ? "" : raw("disabled")}>${UI.opts(nameOpts(s.securityGroups), p.sgId)}</select>`; } }], s.people.filter(function (p) { return p.status === "Active"; }), { cls: "adp-tbl-sm" })}`);
    else body = UI.card("Access: which groups each supervisor can manage", h`<div class="adp-tbl-wrap"><table class="adp-tbl adp-tbl-sm"><thead><tr><th>Supervisor</th>${s.securityGroups.map(function (g) { return h`<th class="c">${g.name}</th>`; })}</tr></thead><tbody>${sups.map(function (p) { return h`<tr><td>${p.name}</td>${s.securityGroups.map(function (g) { return h`<td class="c"><input type="checkbox" data-chg="sg-access" data-u="${p.id}" data-g="${g.id}" aria-label="${p.name} ${g.name}" ${s.users[p.id].groups.indexOf(g.id) !== -1 ? raw("checked") : ""} ${can ? "" : raw("disabled")} /></td>`; })}</tr>`; })}</tbody></table></div>`);
    return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">Security Groups</h1>${tab === "groups" ? UI.btn("Add security group", "sg-add", { cls: "primary", icon: "plus", disabled: !can }) : ""}</div>${UI.tabs([{ id: "groups", label: "Groups" }, { id: "members", label: "Membership" }, { id: "access", label: "Access" }], tab, "sg-tab")}${body}</div>`;
  });
  ADP.on("sg-tab", function (el) { V.secTab = el.getAttribute("data-tab"); ADP.render(); });
  ADP.onChange("sg-member", function (el) { UI.flash(A.setSecurityMembership(el.value, el.getAttribute("data-id"), true)); ADP.render(); });
  ADP.onChange("sg-access", function (el) { var r = A.setSecurityAccess(el.getAttribute("data-u"), el.getAttribute("data-g"), el.checked); if (!r.ok) UI.flash(r); else TS.ui.toast("Access updated.", { type: "success" }); ADP.render(); });
  function sgDialog(rec, isNew) {
    var s = S();
    var sups = s.people.filter(function (p) { return s.users[p.id].isSupervisor; }).map(function (p) { return { value: p.id, label: p.name }; });
    var fields = [{ n: "name", l: "Name" }, { n: "desc", l: "Description" }, { n: "supervisorIds", l: "Primary supervisors (approve and sign off)", t: "multi", opts: sups }];
    UI.formModal({ title: isNew ? "Add security group" : "Edit security group", size: "md", body: h`<div class="adp-form">${fields.map(function (f) { return SETUP.field(f, rec, isNew); })}</div>`, save: function (v, m) { var out = clone(rec); fields.forEach(function (f) { out[f.n] = SETUP.readField(f, v, m.body); }); if (isNew) out.id = "SG-" + slug(out.name); return A.setupSave("securityGroups", out, isNew); } });
  }
  ADP.on("sg-add", function () { sgDialog({ id: "", name: "", desc: "", supervisorIds: [] }, true); });
  ADP.on("sg-edit", function (el) { sgDialog(clone(TS.byId(S().securityGroups, el.getAttribute("data-id"))), false); });
  ADP.on("sg-del", function (el) { var id = el.getAttribute("data-id"); UI.confirm({ title: "Delete security group", message: "Delete this security group?", confirmLabel: "YES, DELETE", danger: true }).then(function (y) { if (y) { UI.flash(A.setupDelete("securityGroups", id)); ADP.render(); } }); });

  /* ---- access profiles ---- */
  peopleRoute("access", "Product Profiles and Access Profiles", "security.manage", function () {
    var s = S();
    var can = A.can("security.manage");
    return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">Product Profiles and Access Profiles</h1>${UI.btn("Add access profile", "ap-add", { cls: "primary", icon: "plus", disabled: !can })}</div><p class="adp-sub">An access profile (ACP) sets what a user may do inside Time & Attendance. A permission set to None is enforced: the action is refused even if the button is reachable.</p>
      ${UI.card("", UI.table([{ label: "Profile", key: "name" }, { label: "Description", key: "desc" }, { label: "Edit permissions", cls: "r", render: function (a) { return s.acpKeys.filter(function (k) { return a.acp[k[0]] === "Edit"; }).length + " of " + s.acpKeys.length; } }, { label: "Users", cls: "r", render: function (a) { return Object.keys(s.users).filter(function (u) { return s.users[u].profileId === a.id; }).length; } }, { label: "", render: function (a) { return h`${UI.btn("Edit", "ap-edit", { cls: "sm", data: { id: a.id }, disabled: !can })} ${UI.btn("Delete", "ap-del", { cls: "sm", data: { id: a.id }, disabled: !can })}`; } }], s.accessProfiles, { cls: "adp-tbl-sm" }))}</div>`;
  });
  function apDialog(rec, isNew) {
    var s = S();
    UI.formModal({ title: isNew ? "Add access profile" : "Edit access profile", size: "lg", body: h`<div class="adp-form" id="ap-form">${UI.field("Name", UI.input("name", rec.name))}${UI.field("Description", UI.input("desc", rec.desc))}<fieldset class="adp-fieldset wide"><legend>Permissions (None, or Edit)</legend><div class="adp-multi">${s.acpKeys.map(function (k) { return h`<label class="adp-lbl">${k[1]}<select class="adp-sel" name="acp-${k[0]}"><option value="None" ${rec.acp[k[0]] !== "Edit" ? raw("selected") : ""}>None</option><option value="Edit" ${rec.acp[k[0]] === "Edit" ? raw("selected") : ""}>Edit</option></select></label>`; })}</div></fieldset></div>`,
      save: function (v) { var out = clone(rec); out.name = v.name.trim(); out.desc = v.desc.trim(); s.acpKeys.forEach(function (k) { out.acp[k[0]] = v["acp-" + k[0]]; }); if (isNew) out.id = "AP-" + slug(out.name); return A.setupSave("accessProfiles", out, isNew); } });
  }
  ADP.on("ap-add", function () { var acp = {}; S().acpKeys.forEach(function (k) { acp[k[0]] = "None"; }); apDialog({ id: "", name: "", desc: "", acp: acp }, true); });
  ADP.on("ap-edit", function (el) { apDialog(clone(TS.byId(S().accessProfiles, el.getAttribute("data-id"))), false); });
  ADP.on("ap-del", function (el) { var id = el.getAttribute("data-id"); UI.confirm({ title: "Delete access profile", message: "Delete this access profile?", confirmLabel: "YES, DELETE", danger: true }).then(function (y) { if (y) { UI.flash(A.setupDelete("accessProfiles", id)); ADP.render(); } }); });
})(typeof window !== "undefined" ? window : globalThis);
