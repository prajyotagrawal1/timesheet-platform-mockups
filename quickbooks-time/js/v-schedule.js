/* QuickBooks Time mock-up: Schedule (week grid, shifts, open shifts, drafts/publish, templates, copy week, drag to move, iCal, print). */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, esc = TS.esc, S = QB.sch;

  /* ---------------- expansion of repeating shifts ---------------- */
  function repeatDates(ev, from, to) {
    var out = [];
    if (!ev.repeat || ev.repeat === "none") return ev.date >= from && ev.date <= to ? [ev.date] : [];
    var until = ev.repeatUntil || D.addDays(ev.date, 180);
    var cur = ev.date, guard = 0;
    while (cur <= until && cur <= to && guard++ < 800) {
      if (cur >= from && (ev.exceptions || []).indexOf(cur) === -1) out.push(cur);
      if (ev.repeat === "daily") cur = D.addDays(cur, 1);
      else if (ev.repeat === "weekdays") { cur = D.addDays(cur, 1); while (D.isWeekend(cur)) cur = D.addDays(cur, 1); }
      else if (ev.repeat === "weekly") cur = D.addDays(cur, 7);
      else if (ev.repeat === "biweekly") cur = D.addDays(cur, 14);
      else if (ev.repeat === "monthly") cur = D.addMonths(cur, 1);
      else break;
    }
    return out;
  }
  S.expand = function (from, to) {
    var out = [];
    QB.st().schedule.events.forEach(function (ev) {
      repeatDates(ev, from, to).forEach(function (d) { out.push(Object.assign({}, ev, { date: d, occ: ev.id + "@" + d, series: ev.repeat && ev.repeat !== "none" })); });
    });
    return out;
  };
  S.todayShift = function (uid) {
    var today = TS.clock.today();
    var list = S.expand(today, today).filter(function (e) { return e.userIds.indexOf(uid) !== -1 && !e.draft; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    return list[0] || null;
  };
  function hrsOf(e) { if (e.allDay) return 8 * 60; return Math.max(0, D.diffMin(e.date + "T" + e.start, e.date + "T" + e.end)); }
  function shortT(e) { return e.allDay ? "All day" : QB.fmt.time(e.date + "T" + e.start).replace(" AM", "a").replace(" PM", "p").replace(":00", "") + "-" + QB.fmt.time(e.date + "T" + e.end).replace(" AM", "a").replace(" PM", "p").replace(":00", ""); }

  function weekStart() { return QB.ui_("sc:week", D.weekStart(TS.clock.today(), QB.st().company.weekStart)); }
  function visibleEvents(u, from, to) {
    var canSeeDrafts = QB.isAdmin(u) || QB.canManageSchedule(u, null) && u.perms.manage_schedule !== "none" && u.perms.manage_schedule !== "own";
    return S.expand(from, to).filter(function (e) {
      if (e.draft && !canSeeDrafts && !(QB.canManageSchedule(u, e.userIds[0]) && e.userIds.length)) return false;
      if (!e.userIds.length) return true;
      return e.userIds.some(function (id) { return QB.canViewScheduleOf(u, id); });
    });
  }
  function ptoFor(uid, date) {
    var r = QB.st().timeOffRequests.filter(function (q) { return q.userId === uid && q.status !== "denied" && q.status !== "canceled" && q.days.some(function (d) { return d.date === date; }); })[0];
    return r ? { code: QB.code(r.codeId), status: r.status } : null;
  }

  QB.view("schedule", {
    title: "Schedule",
    can: function (u) { return QB.hasWeb(u) && QB.addon("schedule") && u.perms.view_schedule !== undefined; },
    render: function () {
      var u = QB.me(), s = QB.st();
      var wk = weekStart(), days = D.range(wk, D.addDays(wk, 6));
      var mode = QB.ui_("sc:mode", "person");
      var evs = visibleEvents(u, wk, D.addDays(wk, 6));
      var canManageAny = QB.canManageSchedule(u, null);
      var users = QB.users().filter(function (x) { return QB.canViewScheduleOf(u, x.id) && (!QB.ui_("sc:group", "") || x.group === QB.ui_("sc:group", "")); });
      var drafts = evs.filter(function (e) { return e.draft; });
      var openCt = evs.filter(function (e) { return !e.userIds.length; }).length;
      var acts = h`${QB.btn("Print", "scPrint", {}, { icon: "printer" })}${QB.btn("Calendar sync", "scIcal", {}, { icon: "calendar" })}${canManageAny ? h`${QB.btn("Templates", "scTemplates", {}, { icon: "copy", caret: true })}${QB.btn("Publish" + (drafts.length ? " (" + drafts.length + ")" : ""), "scPublish", {}, { icon: "send", disabled: !drafts.length })}${QB.btn("Add shift", "scAdd", {}, { kind: "primary", icon: "plus" })}` : ""}`;
      var head = h`<div class="qb-toolbar">${QB.btn("", "scWeek", { d: -7 }, { icon: "chevron-left", title: "Previous week" })}<strong>${QB.fmt.range(wk, D.addDays(wk, 6))}</strong>${QB.btn("", "scWeek", { d: 7 }, { icon: "chevron-right", title: "Next week" })}${QB.btn("Today", "scWeek", { d: 0 })}${QB.sel([{ value: "person", label: "By team member" }, { value: "job", label: "By " + QB.lbl.jobOne().toLowerCase() }], mode, { chg: "scMode" }, "qb-sel-sm")}${QB.sel(QB.group_options("All groups"), QB.ui_("sc:group", ""), { chg: "scGroup" }, "qb-sel-sm")}<span class="qb-spacer"></span>${canManageAny ? QB.btn("Copy week to next", "scCopy", {}, { icon: "copy" }) : ""}</div>`;
      var grid = mode === "job" ? jobGrid(u, days, evs) : personGrid(u, days, evs, users);
      return h`${QB.pageHead("Schedule", acts, drafts.length ? drafts.length + " draft shift" + (drafts.length === 1 ? "" : "s") + " this week are visible only to schedulers until you publish." : "")}${head}${grid}${openCt && s.schedulePrefs.openShifts ? "" : ""}`;
    },
  });

  function chip(u, e, drag) {
    var jn = e.jobcodeId ? QB.jcName(e.jobcodeId, true) : e.title || "Shift";
    var can = QB.canManageSchedule(u, e.userIds[0] || null) && (e.userIds.every(function (id) { return QB.canManageSchedule(u, id); }));
    var open = !e.userIds.length;
    return h`<div class="qs-chip ${e.draft ? "is-draft" : ""} ${open ? "is-open" : ""}" style="border-left-color:${e.color}" ${drag && can ? raw('draggable="true"') : ""} data-occ="${e.occ}" data-ev="${e.id}" data-date="${e.date}" tabindex="0" role="button" data-act="scOpen" aria-label="${jn} ${shortT(e)}"><span class="qs-t">${shortT(e)}</span><span class="qs-j">${jn}${e.series ? h` ${QB.icon("repeat", 11)}` : ""}</span>${e.draft ? h`<em>Draft</em>` : ""}${open ? h`<em>Open</em>` : ""}</div>`;
  }
  function personGrid(u, days, evs, users) {
    var s = QB.st();
    var canManage = QB.canManageSchedule(u, null);
    var wkLim = QB.calc.otConfig(u).weekly * 60;
    var open = evs.filter(function (e) { return !e.userIds.length; });
    var head = h`<tr><th class="qs-who">Team member</th>${days.map(function (d) { return h`<th class="${d === TS.clock.today() ? "is-today" : ""}">${D.fmt(d, "ddd M/D")}</th>`; })}<th class="num">Scheduled</th></tr>`;
    var body = users.map(function (x) {
      var mine = evs.filter(function (e) { return e.userIds.indexOf(x.id) !== -1; });
      var tot = mine.reduce(function (n, e) { return n + hrsOf(e); }, 0);
      var lim = QB.calc.otConfig(x).weekly * 60;
      return h`<tr><td class="qs-who">${QB.avatar(x, 24)} <span>${x.name}</span></td>${days.map(function (d) {
        var cell = mine.filter(function (e) { return e.date === d; });
        var pto = ptoFor(x.id, d);
        var can = QB.canManageSchedule(u, x.id);
        return h`<td class="qs-cell ${d === TS.clock.today() ? "is-today" : ""}" data-user="${x.id}" data-date="${d}">${pto ? h`<div class="qs-pto ${pto.status === "pending" ? "is-pending" : ""}">${pto.code ? pto.code.name : "Time off"}${pto.status === "pending" ? " (pending)" : ""}</div>` : ""}${cell.map(function (e) { return chip(u, e, true); })}${can && !cell.length && !pto ? h`<button type="button" class="qs-add" data-act="scAddAt" data-user="${x.id}" data-date="${d}" aria-label="Add shift for ${x.name} on ${QB.fmt.day(d)}">+</button>` : ""}</td>`;
      })}<td class="num ${tot > lim ? "qb-red" : ""}" title="${tot > lim ? "Over the weekly overtime threshold" : ""}">${QB.fmt.hours(tot)}</td></tr>`;
    });
    var openRow = s.schedulePrefs.openShifts || open.length ? h`<tr class="qs-openrow"><td class="qs-who"><strong>Open shifts</strong><div class="qb-sub">Unassigned</div></td>${days.map(function (d) { var cell = open.filter(function (e) { return e.date === d; }); return h`<td class="qs-cell" data-user="" data-date="${d}">${cell.map(function (e) { return chip(u, e, true); })}${canManage && !cell.length ? h`<button type="button" class="qs-add" data-act="scAddAt" data-user="" data-date="${d}" aria-label="Add open shift on ${QB.fmt.day(d)}">+</button>` : ""}</td>`; })}<td></td></tr>` : "";
    return h`<div class="qb-tablewrap qs-wrap"><table class="qb-table qs-table"><thead>${head}</thead><tbody>${openRow}${body || h`<tr><td colspan="9">${QB.emptyState("calendar", "No team members to show", "You can't view anyone's schedule with the current group filter.")}</td></tr>`}</tbody></table></div>`;
  }
  function jobGrid(u, days, evs) {
    var jobs = {};
    evs.forEach(function (e) { var k = e.jobcodeId || ""; (jobs[k] = jobs[k] || []).push(e); });
    var keys = Object.keys(jobs).sort(function (a, b) { return (a ? QB.jcName(a) : "~") < (b ? QB.jcName(b) : "~") ? -1 : 1; });
    if (!keys.length) return QB.emptyState("calendar", "No shifts this week", "Add a shift to get started.");
    return h`<div class="qb-tablewrap qs-wrap"><table class="qb-table qs-table"><thead><tr><th class="qs-who">${QB.lbl.jobOne()}</th>${days.map(function (d) { return h`<th class="${d === TS.clock.today() ? "is-today" : ""}">${D.fmt(d, "ddd M/D")}</th>`; })}</tr></thead><tbody>${keys.map(function (k) { return h`<tr><td class="qs-who"><strong>${k ? QB.jcName(k) : "No " + QB.lbl.jobOne().toLowerCase()}</strong></td>${days.map(function (d) { return h`<td class="qs-cell">${jobs[k].filter(function (e) { return e.date === d; }).map(function (e) { return h`<div class="qs-chip ${e.draft ? "is-draft" : ""}" style="border-left-color:${e.color}" data-act="scOpen" data-occ="${e.occ}" data-ev="${e.id}" data-date="${e.date}" role="button" tabindex="0"><span class="qs-t">${shortT(e)}</span><span class="qs-j">${e.userIds.length ? e.userIds.map(function (id) { return QB.user(id).firstName; }).join(", ") : "Open"}</span></div>`; })}</td>`; })}</tr>`; })}</tbody></table></div>`;
  }
  QB.act("scWeek", function (el) { var d = +el.getAttribute("data-d"); QB.setUi("sc:week", d === 0 ? D.weekStart(TS.clock.today(), QB.st().company.weekStart) : D.addDays(weekStart(), d)); QB.render(); });
  QB.chgh("scMode", function (el) { QB.setUi("sc:mode", el.value); QB.render(); });
  QB.chgh("scGroup", function (el) { QB.setUi("sc:group", el.value); QB.render(); });
  QB.act("scAdd", function () { QB.shiftModal({}); });
  QB.act("scAddAt", function (el) { QB.shiftModal({ userId: el.getAttribute("data-user"), date: el.getAttribute("data-date") }); });
  QB.act("scOpen", function (el) { QB.openShift(el.getAttribute("data-ev"), el.getAttribute("data-date")); });
  document.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target instanceof Element && e.target.classList.contains("qs-chip")) { e.preventDefault(); QB.openShift(e.target.getAttribute("data-ev"), e.target.getAttribute("data-date")); } });

  /* ---------------- open a shift (view / claim / edit) ---------------- */
  QB.openShift = function (id, date) {
    var u = QB.me(), ev = TS.byId(QB.st().schedule.events, id);
    if (!ev) return QB.err("That shift no longer exists.");
    var can = ev.userIds.length ? ev.userIds.every(function (x) { return QB.canManageSchedule(u, x); }) : QB.canManageSchedule(u, null);
    if (can) return QB.shiftModal({ id: id, date: date });
    var occ = Object.assign({}, ev, { date: date });
    var open = !ev.userIds.length;
    var body = h`<dl class="qb-dl"><dt>When</dt><dd>${QB.fmt.dayLong(date)}, ${occ.allDay ? "all day" : QB.fmt.time(date + "T" + ev.start) + " - " + QB.fmt.time(date + "T" + ev.end)}</dd><dt>${QB.lbl.jobOne()}</dt><dd>${ev.jobcodeId ? QB.jcName(ev.jobcodeId) : ev.title || "None"}</dd><dt>Who</dt><dd>${open ? "Open shift (nobody assigned)" : ev.userIds.map(QB.userName).join(", ")}</dd>${ev.location ? h`<dt>Location</dt><dd>${ev.location}</dd>` : ""}${ev.notes ? h`<dt>Notes</dt><dd>${ev.notes}</dd>` : ""}</dl>`;
    var acts = [];
    if (open && QB.st().schedulePrefs.claimOpenShifts && !ev.draft) acts.push({ label: "Claim this shift", primary: true, onClick: function () { return claim(ev, date); } });
    TS.ui.modal({ title: "Shift", size: "sm", body: body, cls: "qb-modal", actions: [{ label: "Close" }].concat(acts) });
  };
  function claim(ev, date) {
    var u = QB.me();
    var conflict = S.expand(date, date).filter(function (e) { return e.userIds.indexOf(u.id) !== -1 && e.start < ev.end && ev.start < e.end; })[0];
    if (conflict) { QB.err("You already have a shift that overlaps (" + shortT(conflict) + ")."); return false; }
    QB.mut(function (s) {
      var e = TS.byId(s.schedule.events, ev.id);
      if (e.repeat && e.repeat !== "none") { e.exceptions = (e.exceptions || []).concat([date]); var c = Object.assign({}, e, { id: "sh" + s.schedule.seq++, date: date, repeat: "none", exceptions: [], userIds: [u.id], claimed: true }); s.schedule.events.push(c); }
      else { e.userIds = [u.id]; e.claimed = true; }
      QB.notify({ to: QB.managersOf(u.id).concat(QB.admins()), kind: "schedule", title: u.name + " claimed an open shift", body: QB.fmt.day(date) + " " + (ev.jobcodeId ? QB.jcName(ev.jobcodeId, true) : ev.title), route: "/schedule" });
    });
    QB.toast("Shift claimed. It's now on your schedule.");
  }

  /* ---------------- shift editor ---------------- */
  QB.shiftModal = function (o) {
    var u = QB.me(), s = QB.st();
    var ev = o.id ? TS.byId(s.schedule.events, o.id) : null;
    var manageable = QB.users().filter(function (x) { return QB.canManageSchedule(u, x.id); });
    if (!ev && !manageable.length && !QB.canManageSchedule(u, null)) return QB.err("You can't schedule anyone.");
    var occDate = o.date || (ev ? ev.date : weekStart());
    var vals = ev ? { users: ev.userIds.slice(), date: ev.repeat && ev.repeat !== "none" ? occDate : ev.date, allDay: ev.allDay, start: QB.timeInputVal(ev.start), end: QB.timeInputVal(ev.end), jobcodeId: ev.jobcodeId || "", title: ev.title, location: ev.location, notes: ev.notes, color: ev.color, repeat: ev.repeat, repeatUntil: ev.repeatUntil, remind: String(ev.remindMin || 0), draft: ev.draft ? "1" : "" }
      : { users: o.userId ? [o.userId] : [], date: occDate, allDay: "", start: QB.timeInputVal("08:00"), end: QB.timeInputVal("16:30"), jobcodeId: "", title: "", location: "", notes: "", color: "#2196F3", repeat: "none", repeatUntil: "", remind: "0", draft: s.schedulePrefs.publishBy === "none" ? "" : "1" };
    var fields = [
      { k: "users", label: "Assign to (leave empty for an open shift)", type: "multicheck", options: manageable.map(function (x) { return { value: x.id, label: x.name }; }) },
      { k: "date", label: "Date", type: "date", required: true, half: true }, { k: "allDay", label: "All-day shift", type: "checkbox", half: true },
      { k: "start", label: "Start", type: "time", half: true, placeholder: "8:00 AM" }, { k: "end", label: "End", type: "time", half: true, placeholder: "4:30 PM" },
      { k: "jobcodeId", label: QB.lbl.jobOne(), type: "select", options: QB.jobOptions(null) },
      { k: "title", label: "Title (optional)", type: "text", maxlength: 60 },
      { k: "location", label: "Location", type: "text" },
      { k: "notes", label: "Notes", type: "textarea", rows: 2 },
      { k: "color", label: "Colour", type: "color" },
      { k: "repeat", label: "Repeats", type: "select", options: [{ value: "none", label: "Doesn't repeat" }, { value: "daily", label: "Daily" }, { value: "weekdays", label: "Weekdays" }, { value: "weekly", label: "Weekly" }, { value: "biweekly", label: "Every two weeks" }, { value: "monthly", label: "Monthly" }], half: true },
      { k: "repeatUntil", label: "Repeat until", type: "date", half: true },
      { k: "remind", label: "Reminder before the shift", type: "select", options: [{ value: "0", label: "None" }, { value: "30", label: "30 minutes" }, { value: "60", label: "1 hour" }, { value: "120", label: "2 hours" }, { value: "1440", label: "1 day" }] },
      { k: "cfbox", type: "html", html: '<div id="cfbox">' + QB.cfInputs("schedule", vals.jobcodeId, ev ? ev.customFields : {}) + "</div>" },
      { k: "draft", label: "Save as draft (not visible to team members until published)", type: "checkbox" },
    ];
    var extra = [];
    if (ev) {
      var series = ev.repeat && ev.repeat !== "none";
      extra.push({ label: series ? "Delete this day" : "Delete", cls: "ts-btn-danger", onClick: function (hd) { deleteShift(ev, occDate, false); hd.close(); } });
      if (series) extra.push({ label: "Delete series", cls: "ts-btn-danger", onClick: function (hd) { deleteShift(ev, occDate, true); hd.close(); } });
    }
    QB.formModal({
      title: ev ? "Edit shift" : "Add shift", size: "md", values: vals, fields: fields, submit: ev ? "Save" : "Add shift", extra: extra,
      intro: ev && ev.repeat && ev.repeat !== "none" ? "This shift repeats. Saving changes every shift in the series." : undefined,
      onOpen: function (hd) {
        var b = hd.body, jsel = b.querySelector('[name="jobcodeId"]');
        jsel.addEventListener("change", function () { b.querySelector("#cfbox").innerHTML = QB.cfInputs("schedule", jsel.value, {}); var j = QB.jc(jsel.value); if (j) { if (!b.querySelector('[name="location"]').value) b.querySelector('[name="location"]').value = j.address || ""; if (j.color && !ev) { var r = b.querySelector('input[name="color"][value="' + j.color + '"]'); if (r) r.checked = true; } } });
        function sync() { var ad = b.querySelector('[name="allDay"]').checked; ["start", "end"].forEach(function (k) { b.querySelector('[data-field="' + k + '"]').hidden = ad; }); b.querySelector('[data-field="repeatUntil"]').hidden = b.querySelector('[name="repeat"]').value === "none"; }
        b.addEventListener("change", sync); sync();
      },
      onSubmit: function (v, hd) {
        var st = v.allDay ? "00:00" : QB.parseTime(v.start), en = v.allDay ? "23:59" : QB.parseTime(v.end);
        if (!v.allDay) { if (!st) return "Enter a valid start time."; if (!en) return "Enter a valid end time."; if (en <= st) return "The shift must end after it starts."; }
        if (v.repeat !== "none" && v.repeatUntil && v.repeatUntil < v.date) return "'Repeat until' must be on or after the first shift.";
        var users = v.users || [];
        var bad = users.filter(function (id) { return !QB.canManageSchedule(u, id); });
        if (bad.length) return "You can't schedule " + QB.userName(bad[0]) + ".";
        var conflict = null;
        users.forEach(function (id) { S.expand(v.date, v.date).forEach(function (e) { if (!conflict && e.id !== (ev && ev.id) && e.userIds.indexOf(id) !== -1 && e.start < en && st < e.end) conflict = QB.userName(id) + " already has a shift " + shortT(e) + " on " + QB.fmt.day(v.date) + "."; }); });
        if (conflict) return conflict;
        var cf = QB.readCf(hd.body);
        var missing = QB.cfFor("schedule", v.jobcodeId).filter(function (f) { return f.required && !cf[f.id]; });
        if (missing.length) return "Required: " + missing.map(function (f) { return f.name; }).join(", ");
        var pto = users.filter(function (id) { return ptoFor(id, v.date); });
        var wasDraft = ev ? ev.draft : true;
        var changedFields = [];
        QB.mut(function (st2) {
          var rec = ev ? TS.byId(st2.schedule.events, ev.id) : { id: "sh" + st2.schedule.seq++, exceptions: [], claimed: false };
          var prevUsers = ev ? ev.userIds.slice() : [];
          Object.assign(rec, { userIds: users, date: v.date, start: st, end: en, allDay: !!v.allDay, jobcodeId: v.jobcodeId || null, title: v.title, notes: v.notes, location: v.location, color: v.color || "#2196F3", draft: !!v.draft, repeat: v.repeat, repeatUntil: v.repeat === "none" ? "" : v.repeatUntil, remindMin: +v.remind, customFields: cf });
          if (!ev) st2.schedule.events.push(rec);
          var jn = v.jobcodeId ? QB.jcName(v.jobcodeId, true) : v.title || "shift";
          if (!rec.draft && st2.settings.notifications.schedule.published) {
            if (ev && !ev.draft) { if (st2.settings.notifications.schedule.changed) QB.notify({ to: users, kind: "schedule", title: "Your shift changed", body: QB.fmt.day(v.date) + " " + shortT(Object.assign({}, rec)) + " " + jn, route: "/schedule" }); }
            else QB.notify({ to: users, kind: "schedule", title: "New shift scheduled", body: QB.fmt.day(v.date) + " " + shortT(Object.assign({}, rec)) + " " + jn, route: "/schedule" });
            var removed = prevUsers.filter(function (id) { return users.indexOf(id) === -1; });
            if (removed.length && st2.settings.notifications.schedule.removed) QB.notify({ to: removed, kind: "schedule", title: "You were removed from a shift", body: QB.fmt.day(v.date) + " " + jn, route: "/schedule" });
          }
        });
        QB.toast((ev ? "Shift updated" : "Shift added") + (v.draft ? " as a draft." : ".") + (pto.length ? " Note: " + QB.userName(pto[0]) + " has time off that day." : ""));
      },
    });
  };
  function deleteShift(ev, date, whole) {
    QB.confirm({ title: whole ? "Delete the whole series?" : "Delete this shift?", message: "Assigned team members are notified if the shift was published.", confirmLabel: "Delete", danger: true }).then(function (ok) {
      if (!ok) return;
      QB.mut(function (s) {
        var rec = TS.byId(s.schedule.events, ev.id);
        var series = rec.repeat && rec.repeat !== "none";
        if (series && !whole) rec.exceptions = (rec.exceptions || []).concat([date]);
        else s.schedule.events = s.schedule.events.filter(function (x) { return x.id !== ev.id; });
        if (!rec.draft && rec.userIds.length && s.settings.notifications.schedule.removed) QB.notify({ to: rec.userIds, kind: "schedule", title: "Your shift was removed", body: QB.fmt.day(date), route: "/schedule" });
      });
      QB.toast("Shift deleted.");
    });
  }

  /* ---------------- publish, copy, templates ---------------- */
  QB.act("scPublish", function () {
    var u = QB.me(), wk = weekStart();
    var evs = visibleEvents(u, wk, D.addDays(wk, 6)).filter(function (e) { return e.draft && (!e.userIds.length || e.userIds.every(function (id) { return QB.canManageSchedule(u, id); })); });
    if (!evs.length) return QB.err("There are no draft shifts you can publish this week.");
    var ids = TS.uniq(evs.map(function (e) { return e.id; }));
    var who = TS.uniq([].concat.apply([], evs.map(function (e) { return e.userIds; })));
    QB.confirm({ title: "Publish " + ids.length + " shift" + (ids.length === 1 ? "" : "s") + "?", message: who.length + " team member" + (who.length === 1 ? "" : "s") + " will be notified and can see the schedule.", confirmLabel: "Publish" }).then(function (ok) {
      if (!ok) return;
      QB.mut(function (s) {
        ids.forEach(function (id) { TS.byId(s.schedule.events, id).draft = false; });
        who.forEach(function (id) { QB.notify({ to: [id], kind: "schedule", title: "Your schedule was published", body: QB.fmt.range(wk, D.addDays(wk, 6)), route: "/schedule", key: "pub|" + wk + "|" + QB.nowMin() }); });
        QB.sysLog("Schedule published", ids.length + " shifts, week of " + wk);
      });
      QB.toast("Published " + ids.length + " shifts. " + who.length + " team member" + (who.length === 1 ? "" : "s") + " notified.");
    });
  });
  QB.act("scCopy", function () {
    var u = QB.me(), wk = weekStart(), nxt = D.addDays(wk, 7);
    var src = visibleEvents(u, wk, D.addDays(wk, 6)).filter(function (e) { return !e.series && (!e.userIds.length || e.userIds.every(function (id) { return QB.canManageSchedule(u, id); })); });
    if (!src.length) return QB.err("This week has no shifts you can copy.");
    var existing = S.expand(nxt, D.addDays(nxt, 6));
    var dup = 0;
    QB.mut(function (s) {
      src.forEach(function (e) {
        var nd = D.addDays(e.date, 7);
        var clash = existing.some(function (x) { return x.date === nd && x.start === e.start && x.end === e.end && x.jobcodeId === e.jobcodeId && x.userIds.join() === e.userIds.join(); });
        if (clash) { dup += 1; return; }
        var base = TS.byId(s.schedule.events, e.id);
        s.schedule.events.push(Object.assign({}, base, { id: "sh" + s.schedule.seq++, date: nd, draft: true, userIds: e.userIds.slice(), exceptions: [], repeat: "none", repeatUntil: "", customFields: Object.assign({}, base.customFields) }));
      });
    });
    QB.setUi("sc:week", nxt);
    QB.toast("Copied " + (src.length - dup) + " shifts to next week as drafts" + (dup ? " (" + dup + " already there)" : "") + ".");
  });
  QB.act("scTemplates", function (el) {
    var s = QB.st();
    var items = [{ label: "Save this week as a template", onClick: saveTemplate }, { divider: true }];
    s.schedule.templates.forEach(function (t) { items.push({ label: "Apply: " + t.name, onClick: function () { applyTemplate(t.id); } }); });
    s.schedule.templates.forEach(function (t) { items.push({ label: "Delete template: " + t.name, danger: true, onClick: function () { QB.mut(function (st) { st.schedule.templates = st.schedule.templates.filter(function (x) { return x.id !== t.id; }); }); QB.toast("Template deleted."); } }); });
    QB.menuAt(el, items, {});
  });
  function saveTemplate() {
    var u = QB.me(), wk = weekStart();
    var src = visibleEvents(u, wk, D.addDays(wk, 6)).filter(function (e) { return !e.series; });
    if (!src.length) return QB.err("There are no shifts this week to save.");
    QB.formModal({ title: "Save template", fields: [{ k: "name", label: "Template name", required: true, maxlength: 50 }], intro: src.length + " shifts will be saved.", onSubmit: function (v) {
      QB.mut(function (s) { s.schedule.templates.push({ id: "tp" + (s.schedule.templates.length + 1) + "_" + s.schedule.seq++, name: v.name, events: src.map(function (e) { return { dow: D.dow(e.date), userIds: e.userIds.slice(), start: e.start, end: e.end, jobcodeId: e.jobcodeId, color: e.color, title: e.title, notes: e.notes }; }) }); });
      QB.toast("Template \u201c" + v.name + "\u201d saved.");
    } });
  }
  function applyTemplate(id) {
    var wk = weekStart(), tp = TS.byId(QB.st().schedule.templates, id), u = QB.me();
    var n = 0, skipped = 0;
    QB.mut(function (s) {
      tp.events.forEach(function (t) {
        var d = D.addDays(wk, (t.dow - D.dow(wk) + 7) % 7);
        var ok = t.userIds.every(function (uid) { return QB.canManageSchedule(u, uid); });
        if (!ok) { skipped += 1; return; }
        s.schedule.events.push({ id: "sh" + s.schedule.seq++, userIds: t.userIds.slice(), date: d, start: t.start, end: t.end, allDay: false, jobcodeId: t.jobcodeId, title: t.title, notes: t.notes, location: t.jobcodeId ? (QB.jc(t.jobcodeId) || {}).address || "" : "", color: t.color, draft: true, repeat: "none", repeatUntil: "", seriesId: null, remindMin: 0, customFields: {}, claimed: false, exceptions: [] });
        n += 1;
      });
    });
    QB.toast("Applied \u201c" + tp.name + "\u201d: " + n + " draft shifts added" + (skipped ? ", " + skipped + " skipped (outside your permission)" : "") + ".");
  }

  /* ---------------- drag to move ---------------- */
  var dragOcc = null;
  document.addEventListener("dragstart", function (e) {
    var c = e.target instanceof Element ? e.target.closest(".qs-chip[draggable]") : null;
    if (!c) return;
    dragOcc = { id: c.getAttribute("data-ev"), date: c.getAttribute("data-date") };
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", dragOcc.id);
  });
  document.addEventListener("dragover", function (e) { var c = e.target instanceof Element ? e.target.closest(".qs-cell") : null; if (c && dragOcc) { e.preventDefault(); c.classList.add("is-over"); } });
  document.addEventListener("dragleave", function (e) { var c = e.target instanceof Element ? e.target.closest(".qs-cell") : null; if (c) c.classList.remove("is-over"); });
  document.addEventListener("drop", function (e) {
    var c = e.target instanceof Element ? e.target.closest(".qs-cell") : null;
    if (!c || !dragOcc) return;
    e.preventDefault();
    var tgtUser = c.getAttribute("data-user"), tgtDate = c.getAttribute("data-date");
    var src = dragOcc; dragOcc = null;
    QB.moveShift(src.id, src.date, tgtUser, tgtDate);
  });
  document.addEventListener("dragend", function () { dragOcc = null; TS.$$(".qs-cell.is-over").forEach(function (x) { x.classList.remove("is-over"); }); });
  QB.moveShift = function (id, fromDate, toUser, toDate) {
    var u = QB.me(), s = QB.st(), ev = TS.byId(s.schedule.events, id);
    if (!ev) return;
    var prevUsers = ev.userIds.slice();
    var newUsers = prevUsers.length > 1 ? prevUsers.slice() : toUser ? [toUser] : [];
    if (prevUsers.length > 1 && toUser && prevUsers.indexOf(toUser) === -1) newUsers = [toUser];
    var bad = newUsers.concat(prevUsers).filter(function (x) { return !QB.canManageSchedule(u, x); });
    if (bad.length) return QB.err("You can't change " + QB.userName(bad[0]) + "'s schedule.");
    if (newUsers.join() === prevUsers.join() && toDate === fromDate) return;
    var conflict = null;
    newUsers.forEach(function (uid) { S.expand(toDate, toDate).forEach(function (e) { if (e.id !== id && e.userIds.indexOf(uid) !== -1 && e.start < ev.end && ev.start < e.end) conflict = QB.userName(uid) + " already has a shift then (" + shortT(e) + ")."; }); });
    if (conflict) return QB.err("Can't move the shift: " + conflict);
    QB.mut(function (st) {
      var rec = TS.byId(st.schedule.events, id);
      if (rec.repeat && rec.repeat !== "none") {
        rec.exceptions = (rec.exceptions || []).concat([fromDate]);
        st.schedule.events.push(Object.assign({}, rec, { id: "sh" + st.schedule.seq++, date: toDate, userIds: newUsers, repeat: "none", repeatUntil: "", exceptions: [] }));
      } else { rec.date = toDate; rec.userIds = newUsers; }
      if (!rec.draft && st.settings.notifications.schedule.changed) QB.notify({ to: newUsers, kind: "schedule", title: "Your shift moved", body: QB.fmt.day(toDate) + " " + shortT(Object.assign({}, rec, { date: toDate })), route: "/schedule" });
    });
    QB.toast("Shift moved to " + QB.fmt.day(toDate) + (newUsers.length ? " for " + QB.userName(newUsers[0]) : " (open shift)") + ".");
  };

  /* ---------------- print and iCal ---------------- */
  QB.act("scPrint", function () {
    var u = QB.me(), wk = weekStart(), days = D.range(wk, D.addDays(wk, 6));
    var evs = visibleEvents(u, wk, D.addDays(wk, 6)).filter(function (e) { return !e.draft || QB.canManageSchedule(u, null); });
    var users = QB.users().filter(function (x) { return QB.canViewScheduleOf(u, x.id); });
    var html = h`<table class="qb-table"><thead><tr><th>Team member</th>${days.map(function (d) { return h`<th>${D.fmt(d, "ddd M/D")}</th>`; })}</tr></thead><tbody>${users.map(function (x) { return h`<tr><td>${x.name}</td>${days.map(function (d) { return h`<td>${evs.filter(function (e) { return e.date === d && e.userIds.indexOf(x.id) !== -1; }).map(function (e) { return h`<div>${shortT(e)} ${e.jobcodeId ? QB.jcName(e.jobcodeId, true) : e.title}</div>`; })}</td>`; })}</tr>`; })}</tbody></table>`;
    QB.printPreview("Schedule", html, QB.fmt.range(wk, D.addDays(wk, 6)));
  });
  S.ics = function (uid) {
    var from = D.addDays(TS.clock.today(), -14), to = D.addDays(TS.clock.today(), 90);
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Northwind Labs//QuickBooks Time mock-up//EN"];
    S.expand(from, to).filter(function (e) { return !e.draft && e.userIds.indexOf(uid) !== -1; }).forEach(function (e) {
      function f(d, t) { return d.replace(/-/g, "") + "T" + t.replace(":", "") + "00"; }
      lines.push("BEGIN:VEVENT", "UID:" + e.occ + "@northwind.test", "DTSTART:" + f(e.date, e.start), "DTEND:" + f(e.date, e.end), "SUMMARY:" + (e.jobcodeId ? QB.jcName(e.jobcodeId, true) : e.title || "Shift"), "LOCATION:" + (e.location || ""), "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
  };
  QB.act("scIcal", function () {
    var u = QB.me(), url = "https://time.northwind.test/ical/" + QB.st().schedule.calendarToken + "-" + u.id + ".ics";
    QB.infoModal("Sync with your calendar", h`<p>Subscribe in Google Calendar, Outlook or Apple Calendar with this private link. Anyone with the link can see your published shifts.</p><div class="qb-copybox"><input class="qb-inp" readonly value="${url}" aria-label="Calendar link"></div><p class="qb-sub">Or download your published shifts for the next 90 days as an .ics file.</p>`, "md", [{ label: "Copy link", onClick: function () { TS.ui.copy(url); QB.toast("Calendar link copied."); return false; } }, { label: "Download .ics", onClick: function () { TS.download("my-schedule.ics", S.ics(u.id), "text/calendar"); QB.toast("Downloaded my-schedule.ics"); return false; } }]);
  });
})();
