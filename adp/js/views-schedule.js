/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: supervisor scheduling. Weekly schedule grid (draft and published shifts), assign templates, publish,
 * open shifts and requests, shift swaps and predictive scheduling tags. */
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
  function today() { return TS.clock.today(); }
  function team() { return E.visibleEmps(S().session.userId, ADP.role()); }
  function weekFrom() { return V.schWeek || D.weekStart(today(), 0); }

  function shiftCell(sh, tags) {
    var tag = tags.filter(function (t) { return t.shiftId === sh.id && t.status === "Active"; })[0];
    return h`<div class="adp-shift${sh.published ? "" : " draft"}${sh.empId ? "" : " open"}${tag ? " tagged" : ""}" style="border-left-color:${sh.color || "#2f6fb0"}" role="button" tabindex="0" data-act="s-edit" data-id="${sh.id}" title="${E.dept(sh.dept)} / ${E.job(sh.job)} / ${E.loc(sh.loc)}${sh.note ? ". " + sh.note : ""}">${UI.time(sh.date + "T" + sh.start).replace(" ", "").toLowerCase()}-${UI.time(sh.date + "T" + sh.end).replace(" ", "").toLowerCase()}${sh.published ? "" : h` <i>Draft</i>`}${tag ? h`<span class="adp-tag" title="Predictive scheduling: ${tag.change}">PRED</span>` : ""}<small>${E.deptName(sh.dept)}</small></div>`;
  }

  R("/team/schedules", {
    title: "Schedules", roles: ["Manager", "Practitioner"], cap: "team.view", crumb: ["My Team", "Time & Attendance", "Schedules"],
    help: "Add or move shifts, then Publish to notify employees. Late changes to published shifts can create predictive scheduling tags.",
    render: function (q) {
      var s = S();
      var tab = V.schTab || "grid";
      var t = team();
      var can = A.can("schedule.manage");
      var from = weekFrom();
      var days = D.range(from, D.addDays(from, 6));
      var unpub = s.shifts.filter(function (x) { return !x.published && (!x.empId || t.indexOf(x.empId) !== -1); });
      var pendingSw = s.swaps.filter(function (x) { return x.status === "Awaiting supervisor" && t.indexOf(x.fromEmp) !== -1; });
      var pendingSr = s.shiftRequests.filter(function (x) { return x.status === "Pending" && t.indexOf(x.empId) !== -1; });
      var body;
      if (tab === "grid") body = gridTab(t, days, can, from, unpub);
      else if (tab === "templates") body = templatesTab(t, can);
      else if (tab === "open") body = openTab(t, can);
      else if (tab === "swaps") body = swapsTab(t, can);
      else body = predictiveTab();
      return h`<div class="adp-page"><h1 class="adp-h1">Schedules</h1>${q.emp && t.indexOf(q.emp) !== -1 ? UI.callout("info", h`Showing the schedule for ${E.name(q.emp)}. ${UI.nav("Show the whole team", "/team/schedules")}`) : ""}${UI.tabs([{ id: "grid", label: "Schedule" }, { id: "templates", label: "Templates and Assign" }, { id: "open", label: "Open Shifts", count: pendingSr.length || null }, { id: "swaps", label: "Shift Swaps", count: pendingSw.length || null }, { id: "pred", label: "Predictive Scheduling" }], tab, "s-tab")}${body}</div>`;
    },
  });
  function gridTab(t, days, can, from, unpub) {
    var s = S();
    var tags = s.predictiveTags;
    var q = UI.q();
    var show = q.emp && t.indexOf(q.emp) !== -1 ? [q.emp] : t;
    var open = s.shifts.filter(function (x) { return !x.empId && x.date >= days[0] && x.date <= days[6]; });
    return h`<div class="adp-toolbar">${UI.btn("Previous week", "s-week", { cls: "sm", data: { dir: "-7" } })}${UI.btn("This week", "s-week", { cls: "sm", data: { dir: "0" } })}${UI.btn("Next week", "s-week", { cls: "sm", data: { dir: "7" } })}<b>${D.fmt(days[0], "MMM D")} - ${D.fmt(days[6], "MMM D, YYYY")}</b><span class="sp"></span>${UI.btn("Import WFM feed", "s-feed", { cls: "sm", disabled: !can, title: "Simulated schedule feed import" })}${UI.btn("Add shift", "s-add", { icon: "plus", disabled: !can })}${UI.btn("Publish schedule" + (unpub.length ? " (" + unpub.length + ")" : ""), "s-publish", { cls: "primary", disabled: !can })}</div>
      <p class="adp-hint">Dashed shifts are drafts: employees see only published shifts. Red outline: a predictive scheduling tag exists for the shift.</p>
      <div class="adp-sched" role="grid" aria-label="Weekly schedule"><div class="hd">Employee</div>${days.map(function (d) { return h`<div class="hd${d === today() ? " today" : ""}">${D.fmt(d, "ddd M/D")}</div>`; })}
        <div class="nm">Open shifts</div>${days.map(function (d) { return h`<div>${open.filter(function (x) { return x.date === d; }).map(function (x) { return shiftCell(x, tags); })}${can ? h`<button type="button" class="adp-ic-btn" data-act="s-add" data-date="${d}" aria-label="Add open shift on ${d}">${UI.icon("plus", 12)}</button>` : ""}</div>`; })}
        ${show.map(function (id) {
          var p = E.person(id);
          return h`<div class="nm">${TS.ui.avatar(p, 22)} ${p.name}</div>${days.map(function (d) {
            var shs = E.shifts(id, d, true);
            var to = s.pairs.filter(function (x) { return x.empId === id && x.date === d && x.kind === "nonworked" && x.payCode !== "HOL" && !x.adj; });
            var av = (p.availability || []).filter(function (a) { return a.dow === D.dow(d) && !a.available; })[0];
            return h`<div class="${av ? "unavail" : ""}">${shs.map(function (x) { return shiftCell(x, tags); })}${to.map(function (x) { return h`<div class="adp-day-c"><span>${x.payCode}</span> ${UI.hm(x.minutes)}</div>`; })}${av ? h`<div class="adp-small adp-muted">Unavailable</div>` : ""}${can ? h`<button type="button" class="adp-ic-btn" data-act="s-add" data-date="${d}" data-emp="${id}" aria-label="Add shift for ${p.name} on ${d}">${UI.icon("plus", 12)}</button>` : ""}</div>`;
          })}`;
        })}</div>`;
  }
  ADP.on("s-tab", function (el) { V.schTab = el.getAttribute("data-tab"); ADP.render(); });
  ADP.on("s-week", function (el) { var d = parseInt(el.getAttribute("data-dir"), 10); V.schWeek = d === 0 ? D.weekStart(today(), 0) : D.addDays(weekFrom(), d); ADP.render(); });

  function shiftDialog(sh, pre) {
    var s = S();
    var t = team();
    var isNew = !sh;
    var cur = sh || Object.assign({ id: "", empId: "", date: today(), start: "08:00", end: "16:30", dept: "", job: "", loc: "", breakMin: 30, note: "" }, pre || {});
    var emp = cur.empId ? E.person(cur.empId) : null;
    var d0 = cur.dept || (emp ? emp.deptCode : s.laborCats.depts[0].code);
    var tpls = [{ value: "", label: "No template" }].concat(s.shiftTemplates.map(function (x) { return { value: x.id, label: x.name }; }));
    UI.formModal({
      title: isNew ? "Add shift" : "Edit shift", size: "md", saveLabel: isNew ? "Add shift" : "Save shift",
      body: h`<div class="adp-form">${UI.field("Employee", UI.select("empId", [{ value: "", label: "Open shift (unassigned)" }].concat(t.map(function (id) { return { value: id, label: E.name(id) }; })), cur.empId || ""))}${UI.field("Date", UI.input("date", cur.date, { type: "date" }))}${UI.field("Start", UI.input("start", D.fmtTime(cur.start)))}${UI.field("End", UI.input("end", D.fmtTime(cur.end)))}${UI.field("Break (minutes)", UI.input("breakMin", String(cur.breakMin)))}${UI.field("Paid break (counts as work time)", UI.chk("breakPaid", !!cur.breakPaid), "", "When company break policy is Paid, break minutes are not deducted from scheduled hours.")}${UI.field("Shift template", UI.select("templateId", tpls, cur.templateId || ""), "", "Choosing a template fills the times when you pick it from the list in the Templates tab.")}${UI.field("Department", UI.select("dept", s.laborCats.depts.map(function (x) { return { value: x.code, label: x.code + " " + x.name }; }), d0))}${UI.field("Job", UI.select("job", s.laborCats.jobs.map(function (x) { return { value: x.id, label: x.name }; }), cur.job || (emp ? emp.jobId : "J-TECH")))}${UI.field("Location", UI.select("loc", s.laborCats.locs.filter(function (x) { return x.active; }).map(function (x) { return { value: x.id, label: x.code + " " + x.name }; }), cur.loc || (emp ? emp.locId : "01")))}<div class="wide">${UI.field("Note", UI.input("note", cur.note || ""))}</div></div>${!isNew && cur.published ? UI.callout("warn", "This shift is published. Moving or shortening it with less than the predictive scheduling notice creates a tag and may owe the employee a premium.") : ""}`,
      save: function (v) {
        var r = A.saveShift({ id: cur.id || undefined, empId: v.empId || null, date: v.date, start: v.start, end: v.end, dept: v.dept, job: v.job, loc: v.loc, breakMin: v.breakMin, breakPaid: !!v.breakPaid, note: v.note, templateId: v.templateId, color: cur.color }, {});
        if (r.ok && r.warnings && r.warnings.length) r.message += " Warning: " + r.warnings.join(" ");
        return r;
      },
      onOpen: !isNew ? function (m) {
        var foot = m.el.querySelector(".ts-modal-foot") || m.el;
        var b = document.createElement("button");
        b.type = "button"; b.className = "adp-btn"; b.textContent = "Delete shift"; b.setAttribute("data-modal-delete", "1");
        b.addEventListener("click", function () {
          m.close();
          UI.confirm({ title: "Delete shift", message: "Delete this shift?" + (cur.published ? " It is published, so a predictive scheduling tag may be created." : ""), confirmLabel: "YES, DELETE", danger: true }).then(function (y) { if (y) { UI.flash(A.deleteShift(cur.id)); ADP.render(); } });
        });
        foot.insertBefore(b, foot.firstChild);
      } : undefined,
    });
  }
  ADP.on("s-add", function (el) { var pre = {}; if (el.getAttribute("data-date")) pre.date = el.getAttribute("data-date"); if (el.getAttribute("data-emp")) pre.empId = el.getAttribute("data-emp"); shiftDialog(null, pre); });
  ADP.on("s-edit", function (el) { if (!A.can("schedule.manage")) { UI.flash({ ok: false, error: "You do not have permission to change schedules." }); return; } shiftDialog(TS.byId(S().shifts, el.getAttribute("data-id"))); });
  ADP.on("s-publish", function () {
    var from = weekFrom();
    var to = D.addDays(from, 13);
    UI.formModal({
      title: "Publish schedule", saveLabel: "Publish",
      body: h`<p class="adp-muted">Publishes every draft shift in the range. Employees are notified of their shifts.</p><div class="adp-form">${UI.field("From", UI.input("from", from, { type: "date" }))}${UI.field("To", UI.input("to", to, { type: "date" }))}</div>`,
      save: function (v) { if (!v.from || !v.to || v.to < v.from) return { ok: false, error: "Enter a valid date range.", errors: { to: "End must be on or after start." } }; return A.publishSchedule(v.from, v.to, null); },
    });
  });
  ADP.on("s-feed", function () {
    var from = weekFrom();
    var to = D.addDays(from, 13);
    UI.confirm({
      title: "Import WFM schedule feed",
      message: "Pull published shifts from the simulated WFM schedule feed for " + D.fmt(from, "MMM D") + " - " + D.fmt(to, "MMM D") + "? Late changes inside the predictive notice window create premium tags.",
      confirmLabel: "Import feed",
    }).then(function (y) { if (y) { UI.flash(A.importScheduleFeed(from, to)); ADP.render(); } });
  });

  function templatesTab(t, can) {
    var s = S();
    var sel = V.schAssign || (V.schAssign = {});
    return h`${UI.card("Shift templates", UI.table([{ label: "Name", key: "name" }, { label: "Tags", render: function (x) { return x.tags.join(", "); } }, { label: "Segments", render: function (x) { return x.segments.map(function (g) { return g.type + " " + D.fmtTime(g.start) + "-" + D.fmtTime(g.end); }).join(" | "); } }], s.shiftTemplates, { cls: "adp-tbl-sm" }))}
      ${UI.card("Schedule templates", UI.table([{ label: "Name", key: "name" }, { label: "Weeks", cls: "r", key: "weeks" }, { label: "Pattern", render: function (x) { return x.pattern.map(function (wk, i) { return "Wk " + (i + 1) + ": " + wk.map(function (c, di) { return c ? D.DAYS[di].slice(0, 2) + " " + (TS.byId(s.shiftTemplates, c) || { name: "" }).name.split(" ")[0] : ""; }).filter(Boolean).join(", "); }).join("; "); } }], s.schedTemplates, { cls: "adp-tbl-sm" }))}
      ${UI.card("Assign a schedule template", h`<div class="adp-form">${UI.field("Template", UI.select("tpl", s.schedTemplates.map(function (x) { return { value: x.id, label: x.name }; }), V.schTpl || s.schedTemplates[0].id, { chg: "s-tpl", fk: "stpl" }))}${UI.field("Starting on", UI.input("from", V.schFromD || D.addDays(D.weekStart(today(), 0), 14), { type: "date", fk: "sfrom" }))}${UI.field("For how many weeks", UI.input("weeks", V.schWeeks || "4", { fk: "sweeks" }))}</div><p><b>Employees</b></p><div>${t.map(function (id) { return h`<label class="adp-chk"><input type="checkbox" data-chg="s-asel" data-id="${id}" ${sel[id] ? raw("checked") : ""} /> ${E.name(id)}</label>`; })}</div><div class="adp-tile-f">${UI.btn("Assign template", "s-assign", { cls: "primary", disabled: !can })}<span class="adp-hint">Creates draft shifts. Days that already have a shift are skipped. Use Publish to notify employees.</span></div>`)}`;
  }
  ADP.onChange("s-tpl", function (el) { V.schTpl = el.value; });
  ADP.onChange("s-asel", function (el) { V.schAssign = V.schAssign || {}; V.schAssign[el.getAttribute("data-id")] = el.checked; });
  ADP.on("s-assign", function () {
    var root2 = document.getElementById("app");
    var tpl = root2.querySelector('[name="tpl"]').value;
    var from = root2.querySelector('[name="from"]').value;
    var weeks = root2.querySelector('[name="weeks"]').value;
    V.schFromD = from; V.schWeeks = weeks;
    var ids = Object.keys(V.schAssign || {}).filter(function (k) { return V.schAssign[k]; });
    var r = A.assignTemplate(ids, tpl, from, weeks);
    UI.flash(r);
    if (r.ok) { V.schTab = "grid"; V.schWeek = D.weekStart(from, 0); }
    ADP.render();
  });

  function openTab(t, can) {
    var s = S();
    var open = s.shifts.filter(function (x) { return !x.empId && x.date >= today(); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var reqs = s.shiftRequests.filter(function (r) { return t.indexOf(r.empId) !== -1; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    return h`${UI.card("Open shifts", UI.table([{ label: "Date", render: function (x) { return UI.dayLabel(x.date); } }, { label: "Time", render: function (x) { return ADP.shiftLine(x); } }, { label: "Location", render: function (x) { return E.loc(x.loc); } }, { label: "Note", key: "note" }, { label: "Published", render: function (x) { return x.published ? UI.badge("Published", "green") : UI.badge("Draft", "gray"); } }, { label: "Requests", cls: "r", render: function (x) { return s.shiftRequests.filter(function (r) { return r.shiftId === x.id && r.status === "Pending"; }).length; } }, { label: "", render: function (x) { return can ? UI.btn("Edit", "s-edit", { cls: "sm", data: { id: x.id } }) : ""; } }], open, { emptyTitle: "No open shifts", emptyText: "Use Add shift with Open shift (unassigned) to create one." }), UI.btn("Add open shift", "s-add", { cls: "sm primary", disabled: !can }))}
      ${UI.card("Open shift requests", UI.table([{ label: "Employee", render: function (r) { return E.name(r.empId); } }, { label: "Shift", render: function (r) { var x = TS.byId(s.shifts, r.shiftId); return x ? D.fmt(x.date, "ddd MMM D") + " " + ADP.shiftLine(x) : "Shift removed"; } }, { label: "Requested", render: function (r) { return UI.stamp(r.at); } }, { label: "Status", render: function (r) { return UI.badge(r.status, r.status === "Approved" ? "green" : r.status === "Pending" ? "amber" : "gray"); } }, { label: "", render: function (r) { return r.status === "Pending" ? h`${UI.btn("Approve", "s-sr", { cls: "sm primary", data: { id: r.id, a: "1" } })} ${UI.btn("Reject", "s-sr", { cls: "sm", data: { id: r.id, a: "0" } })}` : ""; } }], reqs, { emptyTitle: "No open shift requests" }))}`;
  }
  ADP.on("s-sr", function (el) { UI.flash(A.decideShiftRequest(el.getAttribute("data-id"), el.getAttribute("data-a") === "1")); ADP.render(); });
  function swapsTab(t, can) {
    var s = S();
    var list = s.swaps.filter(function (x) { return t.indexOf(x.fromEmp) !== -1 || t.indexOf(x.toEmp) !== -1; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    return UI.card("Shift swap requests", UI.table([{ label: "Shift", render: function (x) { var sh = TS.byId(s.shifts, x.shiftId); return sh ? D.fmt(sh.date, "ddd MMM D") + " " + ADP.shiftLine(sh) : ""; } }, { label: "From", render: function (x) { return E.name(x.fromEmp); } }, { label: "To", render: function (x) { return E.name(x.toEmp); } }, { label: "Comment", key: "comment" }, { label: "Status", render: function (x) { return UI.badge(x.status, x.status === "Approved" ? "green" : x.status.indexOf("Awaiting") === 0 ? "amber" : "gray"); } }, { label: "", render: function (x) { return x.status === "Awaiting supervisor" ? h`${UI.btn("Approve swap", "s-sw", { cls: "sm primary", data: { id: x.id, a: "1" }, disabled: !can })} ${UI.btn("Reject", "s-sw", { cls: "sm", data: { id: x.id, a: "0" }, disabled: !can })}` : ""; } }], list, { emptyTitle: "No swap requests", emptyText: "Employees request swaps from their Schedule page." }));
  }
  ADP.on("s-sw", function (el) { UI.flash(A.decideSwap(el.getAttribute("data-id"), el.getAttribute("data-a") === "1")); ADP.render(); });
  function predictiveTab() {
    var s = S();
    var pr = s.predictive;
    var can = A.can("setup.manage");
    return h`${UI.callout("info", pr.enabled ? "Predictive scheduling is on: changes to a published shift inside " + pr.noticeDays + " days of the shift create a tag, and the employee earns the " + (s.payCodes.filter(function (c) { return c.code === pr.payCode; })[0] || { name: pr.payCode }).name + " premium. Employee-initiated swaps never create tags." : "Predictive scheduling is turned off in Setup.")}
      ${UI.card("Predictive scheduling tags", UI.table([{ label: "Employee", render: function (t) { return E.name(t.empId); } }, { label: "Shift date", render: function (t) { return UI.date(t.date); } }, { label: "Change", key: "change" }, { label: "Premium hours", cls: "r", render: function (t) { return t.hours.toFixed(2); } }, { label: "Created", render: function (t) { return UI.stamp(t.createdAt) + " by " + E.name(t.by); } }, { label: "Status", render: function (t) { return UI.badge(t.status, t.status === "Active" ? "red" : "gray"); } }, { label: "", render: function (t) { return can ? UI.btn(t.status === "Active" ? "Delete tag" : "Restore tag", "s-tag", { cls: "sm", data: { id: t.id, st: t.status === "Active" ? "Deleted" : "Active" } }) : ""; } }], s.predictiveTags, { emptyTitle: "No tags", emptyText: "Tags appear when a published shift changes with short notice." }))}`;
  }
  ADP.on("s-tag", function (el) { UI.flash(A.predictiveTagStatus(el.getAttribute("data-id"), el.getAttribute("data-st"))); ADP.render(); });
})(typeof window !== "undefined" ? window : globalThis);
