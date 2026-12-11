/* QuickBooks Time mock-up: Time entries (list, display by, columns, bulk, map, history), editor, weekly time card, time slider, AI upload. */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, esc = TS.esc, K = QB.clock, C = QB.calc, T = QB.ts;

  var ALL_COLS = [["date", "Date"], ["person", "Team member"], ["in", "Time in"], ["out", "Time out"], ["dur", "Hours"], ["job", null], ["service", "Service item"], ["class", "Class"], ["bill", "Billable"], ["notes", "Notes"], ["src", "Source"], ["loc", "Location"], ["status", "Status"], ["flags", "Flags"]];
  var DEF_COLS = ["date", "person", "in", "out", "dur", "job", "notes", "status", "flags"];
  function colLabel(c) { return c[1] || QB.lbl.jobOne(); }

  /* ---------------- filters and data ---------------- */
  QB.teUsers = function (u) { return QB.users().filter(function (x) { return QB.canActOn(u, "view", x.id) || x.id === u.id; }); };
  function filtered(u) {
    var r = QB.rangeGet("te", "thisweek");
    var who = QB.ui_("te:user", u.id);
    var users = QB.teUsers(u);
    var grp = QB.ui_("te:group", "");
    var ids = who === "all" ? users.filter(function (x) { return !grp || x.group === grp; }).map(function (x) { return x.id; }) : users.some(function (x) { return x.id === who; }) ? [who] : [u.id];
    var job = QB.ui_("te:job", ""), st = QB.ui_("te:status", ""), fl = QB.ui_("te:flag", ""), q = (QB.ui_("te:q", "") || "").toLowerCase();
    var rows = [];
    ids.forEach(function (id) { T.inRange(id, r.from, r.to).forEach(function (t) { rows.push(t); }); });
    rows = rows.filter(function (t) {
      if (job && t.jobcodeId !== job && (QB.jc(t.jobcodeId) || {}).parentId !== job) return false;
      if (st) { var s2 = T.lockReason(t) === "Exported" ? "Exported" : T.status(t); if (st !== s2) return false; }
      if (fl && !(t.flags || []).concat(t.editedByManager ? ["edited"] : []).some(function (f) { return f === fl; }) && !(fl === "missed" && C.flags(t).indexOf("Missed clock-out") !== -1)) return false;
      if (q && (t.notes + " " + QB.jcName(t.jobcodeId) + " " + QB.userName(t.userId)).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    return { rows: rows, range: r, ids: ids, who: who };
  }
  QB.teFiltered = filtered;
  function statusOf(t) { return T.lockReason(t) === "Exported" ? "Exported" : T.status(t); }
  function durCell(t) {
    if (T.running(t)) return h`<span class="qb-live" data-live-since="${t.start}" data-live-format="hm">0:00</span>`;
    return QB.fmt.hours(C.tsMinutes(t));
  }
  function flagChips(t) {
    return C.flags(t).map(function (f) { return h`<span class="qb-chip ${/geofence|Missed|Edited/.test(f) ? "qb-chip-warn" : ""}">${f}</span>`; });
  }
  function cell(c, t, u) {
    var usr = QB.user(t.userId);
    var j = QB.jc(t.jobcodeId);
    switch (c) {
      case "date": return h`<td>${QB.fmt.day(t.date)} ${T.lockReason(t) ? QB.lockIcon(T.lockReason(t)) : ""}</td>`;
      case "person": return h`<td>${usr ? usr.name : "?"}</td>`;
      case "in": return h`<td>${t.type === "manual" ? raw('<span class="qb-sub">duration</span>') : QB.fmt.time(t.start)}</td>`;
      case "out": return h`<td>${t.type === "manual" ? "" : t.end ? QB.fmt.time(t.end) : raw('<span class="qb-live-badge">on the clock</span>')}</td>`;
      case "dur": return h`<td class="num">${durCell(t)}</td>`;
      case "job": return h`<td>${j ? (j.kind === "system" ? raw("<em>" + esc(j.name) + "</em>") : QB.jcName(t.jobcodeId)) : raw('<span class="qb-sub">(no job)</span>')}</td>`;
      case "service": return h`<td>${t.serviceItemId && QB.si(t.serviceItemId) ? QB.si(t.serviceItemId).name : ""}</td>`;
      case "class": return h`<td>${t.classId && QB.cls(t.classId) ? QB.cls(t.classId).name : ""}</td>`;
      case "bill": return h`<td>${t.billable ? "Yes" : ""}</td>`;
      case "notes": return h`<td class="qb-notes-cell" title="${t.notes}">${t.notes}${(t.attachments || []).length ? h` ${QB.icon("paperclip", 12)}${t.attachments.length}` : ""}</td>`;
      case "src": return h`<td>${t.via}</td>`;
      case "loc": return h`<td>${t.locIn ? h`<button type="button" class="qb-link-btn" data-act="teMap" data-id="${t.id}">${QB.icon("pin", 13)} ${t.locIn.place && t.locIn.place.length < 28 ? t.locIn.place : "View map"}</button>` : ""}</td>`;
      case "status": return h`<td>${QB.statusBadge(statusOf(t))}</td>`;
      case "flags": return h`<td>${flagChips(t)}</td>`;
    }
    return "<td></td>";
  }
  var GET = {
    date: function (t) { return t.date + t.start; }, person: function (t) { return QB.userName(t.userId); }, in: function (t) { return t.start; }, out: function (t) { return t.end || "z"; },
    dur: function (t) { return C.tsMinutes(t); }, job: function (t) { return QB.jcName(t.jobcodeId); }, service: function (t) { return t.serviceItemId || ""; }, class: function (t) { return t.classId || ""; },
    bill: function (t) { return t.billable ? 1 : 0; }, notes: function (t) { return t.notes; }, src: function (t) { return t.via; }, loc: function (t) { return t.locIn ? t.locIn.place : ""; }, status: function (t) { return statusOf(t); }, flags: function (t) { return C.flags(t).length; },
  };

  QB.teToolbar = function (u) {
    var users = QB.teUsers(u);
    var who = QB.ui_("te:user", u.id);
    var jobOpts = [{ value: "", label: "All " + QB.lbl.job().toLowerCase() }].concat(QB.st().jobcodes.filter(function (j) { return j.kind !== "system" && j.active; }).map(function (j) { return { value: j.id, label: QB.jcName(j.id) }; }));
    var multi = users.length > 1;
    return h`<div class="qb-toolbar">${multi ? QB.sel([{ value: "all", label: "All team members" }].concat(users.map(function (x) { return { value: x.id, label: x.name }; })), who, { chg: "teUser" }, "") : ""}${multi && who === "all" ? QB.sel(QB.group_options("All groups"), QB.ui_("te:group", ""), { chg: "teFilter", key: "group" }, "qb-sel-sm") : ""}${QB.rangeCtl("te", "thisweek")}${QB.sel(jobOpts, QB.ui_("te:job", ""), { chg: "teFilter", key: "job" }, "qb-sel-sm")}${QB.sel([{ value: "", label: "Any status" }, "Unapproved", "Submitted", "Approved", "Rejected", "Exported"], QB.ui_("te:status", ""), { chg: "teFilter", key: "status" }, "qb-sel-sm")}${QB.sel([{ value: "", label: "Any flag" }, { value: "geofence", label: "Geofence exception" }, { value: "edited", label: "Edited by manager" }, { value: "adjusted", label: "Clock-out adjusted" }, { value: "rounded", label: "Rounded" }, { value: "offline", label: "Synced offline" }, { value: "remote", label: "Remote clock-in" }, { value: "missed", label: "Missed clock-out" }], QB.ui_("te:flag", ""), { chg: "teFilter", key: "flag" }, "qb-sel-sm")}<span class="qb-search"><input class="qb-inp qb-inp-sm" type="search" placeholder="Search notes" aria-label="Search time entries" data-fk="te-q" data-inp="teQ" value="${QB.ui_("te:q", "")}"></span></div>`;
  };
  QB.chgh("teUser", function (el) { QB.setUi("te:user", el.value); QB.setUi("te:sel", []); QB.render(); });
  QB.chgh("teFilter", function (el) { QB.setUi("te:" + el.getAttribute("data-key"), el.value); QB.render(); });
  QB.inph("teQ", function (el) { QB.setUi("te:q", el.value); QB.requestRender(); });

  QB.view("time-entries", {
    title: "Time entries",
    can: function (u) { return QB.hasWeb(u); },
    render: function (r) {
      var u = QB.me(), s = QB.st();
      QB.routeTab(r || QB.R, "te", { manual: "weekly", slider: "slider" });
      var tools = s.settings.timeCardSelector.tools;
      var priv = QB.isAdmin(u) || QB.scope(u, "manage") !== "none";
      var tabs = [{ id: "list", label: "Timesheets" }];
      if (priv || tools.manual) tabs.push({ id: "weekly", label: "Weekly time card" });
      if (priv || tools.slider) tabs.push({ id: "slider", label: "Time slider" });
      var tab = QB.tabGet("te", "list");
      if (!tabs.some(function (x) { return x.id === tab; })) tab = "list";
      var acts = h`${QB.btn("Add time", "teAddMenu", {}, { kind: "primary", icon: "plus", caret: true })}${QB.btn("Export", "teExport", {}, { icon: "download", caret: true })}`;
      var body = tab === "weekly" ? weeklyHtml(u) : tab === "slider" ? sliderHtml(u) : listHtml(u);
      return h`${QB.pageHead("Time entries", acts, s.addons.approvals ? "Approved time is locked. Edits to locked time need an unapprove first." : "")}${QB.tabs("te", tabs, tab)}${body}`;
    },
  });

  function listHtml(u) {
    var f = filtered(u);
    var cols = QB.ui_("te:cols", DEF_COLS);
    var by = QB.ui_("te:by", "timesheet");
    var rows = QB.sorted("te", f.rows, GET);
    if (!QB.ui_("sort:te", null)) rows = rows.slice().sort(function (a, b) { return a.date === b.date ? (a.start < b.start ? 1 : -1) : a.date < b.date ? 1 : -1; });
    var sel = QB.ui_("te:sel", []);
    var work = 0, tot = { reg: 0, ot: 0, pto: 0 };
    f.ids.forEach(function (id) { var hr = C.hours(id, f.range.from, f.range.to).totals; tot.reg += hr.regular; tot.ot += hr.ot + hr.dt; tot.pto += hr.pto; work += hr.work + hr.pto; });
    var showCols = ALL_COLS.filter(function (c) { return cols.indexOf(c[0]) !== -1 && (c[0] !== "person" || f.ids.length > 1 || f.who === "all"); });
    var pg = QB.page("te", rows, by === "timesheet" ? 40 : 400);
    function rowHtml(t) {
      var can = T.canEdit(u, t);
      var running = T.running(t);
      return h`<tr class="${sel.indexOf(t.id) !== -1 ? "is-sel" : ""}"><td class="qb-cb"><input type="checkbox" data-act="teSel" data-id="${t.id}" aria-label="Select timesheet" ${sel.indexOf(t.id) !== -1 ? raw("checked") : ""}></td>${showCols.map(function (c) { return cell(c[0], t, u); })}<td class="qb-rowact">${can.ok ? QB.iconBtn("edit", "teEdit", { id: t.id }, "Edit") : QB.iconBtn("eye", "teEdit", { id: t.id }, "View (locked)")}${QB.iconBtn("clipboard", "teHist", { id: t.id }, "History")}${can.ok ? QB.iconBtn("trash", "teDel", { id: t.id }, "Delete") : ""}</td></tr>`;
    }
    var groupsHtml;
    var ncols = showCols.length + 2;
    if (by === "timesheet") groupsHtml = pg.rows.map(rowHtml);
    else {
      var keyOf = by === "day" ? function (t) { return t.date; } : by === "person" ? function (t) { return t.userId; } : function (t) { return t.jobcodeId; };
      var groups = TS.groupBy(pg.rows, keyOf);
      var keys = Object.keys(groups).sort(function (a, b) { return by === "day" ? (a < b ? 1 : -1) : QB.jcName(a) < QB.jcName(b) ? -1 : 1; });
      if (by === "person") keys.sort(function (a, b) { return QB.userName(a) < QB.userName(b) ? -1 : 1; });
      groupsHtml = keys.map(function (k) {
        var m = groups[k].reduce(function (n, t) { return n + (T.isBreak(t) && t.jobcodeId === "jb_unpaid" ? 0 : C.tsMinutes(t)); }, 0);
        var label = by === "day" ? QB.fmt.dayLong(k) : by === "person" ? QB.userName(k) : QB.jcName(k);
        return h`<tr class="is-sub qb-grouprow"><td colspan="${ncols}"><strong>${label}</strong> <span class="qb-sub">${groups[k].length} timesheet${groups[k].length === 1 ? "" : "s"} \u00b7 ${QB.fmt.hours(m)}</span></td></tr>${groups[k].map(rowHtml)}`;
      });
    }
    var bulk = sel.length ? h`<div class="qb-bulk">${sel.length} selected ${QB.btn("Change " + QB.lbl.jobOne().toLowerCase(), "teBulkJob", {}, { icon: "swap" })}${QB.btn("Delete", "teBulkDel", {}, { icon: "trash" })}${QB.btn("Clear", "teSelClear", {})}</div>` : "";
    var map = QB.ui_("te:map", false);
    return h`${QB.teToolbar(u)}<div class="qb-toolbar"><span class="qb-sub">Display by</span>${QB.sel([{ value: "timesheet", label: "Timesheet" }, { value: "day", label: "Day" }, { value: "person", label: "Team member" }, { value: "job", label: QB.lbl.jobOne() }], by, { chg: "teBy" }, "qb-sel-sm")}${QB.btn("Columns", "teCols", {}, { icon: "columns", caret: true })}${QB.btn(map ? "Hide map" : "Map", "teMapToggle", {}, { icon: "map" })}<span class="qb-spacer"></span><span class="qb-sub">${rows.length} timesheet${rows.length === 1 ? "" : "s"}</span></div>
      <div class="qb-grid4">${QB.kpi("Total hours", QB.fmt.hours(work))}${QB.kpi("Regular", QB.fmt.hours(tot.reg))}${QB.kpi("Overtime", QB.fmt.hours(tot.ot), "", tot.ot ? "warn" : "")}${QB.kpi("Time off", QB.fmt.hours(tot.pto))}</div>
      ${bulk}${map ? mapPanel(rows) : ""}
      ${rows.length ? h`<div class="qb-tablewrap"><table class="qb-table"><thead><tr><th class="qb-cb"><input type="checkbox" data-act="teSelAll" aria-label="Select all" ${sel.length && sel.length >= pg.rows.length ? raw("checked") : ""}></th>${showCols.map(function (c) { return QB.sortHead("te", c[0], colLabel(c), c[0] === "dur" ? "num" : ""); })}<th></th></tr></thead><tbody>${groupsHtml}</tbody></table>${pg.pager}</div>` : QB.emptyState("clock", "No time entries", "Nothing matches these filters for " + QB.fmt.range(f.range.from, f.range.to) + ".", QB.btn("Add time", "teAdd", {}, { kind: "primary", icon: "plus" }))}`;
  }
  QB.chgh("teBy", function (el) { QB.setUi("te:by", el.value); QB.render(); });
  QB.act("teMapToggle", function () { QB.setUi("te:map", !QB.ui_("te:map", false)); QB.render(); });
  function mapPanel(rows) {
    var pts = [], fences = [];
    rows.forEach(function (t) {
      if (t.locIn) pts.push({ lat: t.locIn.lat, lng: t.locIn.lng, type: "in", title: QB.userName(t.userId) + " in " + QB.fmt.time(t.start) });
      if (t.locOut) pts.push({ lat: t.locOut.lat, lng: t.locOut.lng, type: "out", title: QB.userName(t.userId) + " out " + QB.fmt.time(t.end) });
      var j = QB.jc(t.jobcodeId);
      if (j && j.geofence && j.geofence.enabled && j.lat != null && !fences.some(function (f) { return f.label === j.name; })) fences.push({ lat: j.lat, lng: j.lng, radius: j.geofence.radius, label: j.name });
    });
    return pts.length ? h`<div class="qb-card"><div class="qb-card-b"><div class="qb-mapbox">${QB.mapx.svg({ points: pts, fences: fences, w: 900, h: 280, title: "Punch locations" })}</div><p class="qb-sub">${pts.length} punch location${pts.length === 1 ? "" : "s"}. Green = clock in, red = clock out. Only mobile punches and kiosks that record location appear.</p></div></div>` : QB.alertBox("info", "None of these timesheets have a location. Locations come from mobile punches.");
  }
  QB.act("teSel", function (el) {
    var id = el.getAttribute("data-id"), sel = QB.ui_("te:sel", []).slice();
    var i = sel.indexOf(id);
    if (i === -1) sel.push(id); else sel.splice(i, 1);
    QB.setUi("te:sel", sel); QB.render();
  });
  QB.act("teSelAll", function (el) {
    var u = QB.me(), f = filtered(u);
    var pg = QB.page("te", QB.sorted("te", f.rows, GET), 40);
    QB.setUi("te:sel", el.checked ? pg.rows.map(function (t) { return t.id; }) : []); QB.render();
  });
  QB.act("teSelClear", function () { QB.setUi("te:sel", []); QB.render(); });
  QB.act("teCols", function (el) {
    var cols = QB.ui_("te:cols", DEF_COLS);
    var html = '<div class="qb-colpick"><div class="qb-colpick-h">Show columns</div>' + ALL_COLS.map(function (c) { return '<label class="qb-check"><input type="checkbox" data-chg="teCol" data-key="' + c[0] + '"' + (cols.indexOf(c[0]) !== -1 ? " checked" : "") + (c[0] === "dur" ? " disabled" : "") + "><span>" + esc(colLabel(c)) + "</span></label>"; }).join("") + "</div>";
    TS.ui.popover(el, { html: html, width: 220 });
  });
  QB.chgh("teCol", function (el) {
    var k = el.getAttribute("data-key"), cols = QB.ui_("te:cols", DEF_COLS).slice();
    var i = cols.indexOf(k);
    if (el.checked && i === -1) cols.push(k); else if (!el.checked && i !== -1) cols.splice(i, 1);
    cols = ALL_COLS.map(function (c) { return c[0]; }).filter(function (c) { return cols.indexOf(c) !== -1; });
    QB.setUi("te:cols", cols); QB.render();
  });
  QB.act("teHist", function (el) { T.openLog(el.getAttribute("data-id")); });
  QB.act("teEdit", function (el) { QB.tsEditor({ id: el.getAttribute("data-id") }); });
  QB.act("teAdd", function () { QB.tsEditor({}); });
  QB.act("teDel", function (el) { QB.deleteTs(el.getAttribute("data-id")); });
  QB.deleteTs = function (id, after) {
    var t = T.byId(id), u = QB.me();
    if (!t) return;
    var p = T.canEdit(u, t);
    if (!p.ok) return QB.err(p.why);
    var dcaa = QB.addon("dcaa");
    var msg = "Delete the " + QB.fmt.hours(C.tsMinutes(t)) + " timesheet for " + QB.userName(t.userId) + " on " + QB.fmt.date(t.date) + "? This can't be undone, but the deletion is logged.";
    if (dcaa) return QB.formModal({ title: "Delete timesheet", intro: msg, fields: [{ k: "reason", label: "Reason (required in DCAA mode)", type: "textarea", required: true }], submit: "Delete", danger: true, onSubmit: function (v) { var r = T.remove(u, id, v.reason); if (!r.ok) return r.error; QB.toast("Timesheet deleted."); if (after) after(); } });
    QB.confirm({ title: "Delete timesheet?", message: msg, confirmLabel: "Delete", danger: true }).then(function (ok) {
      if (!ok) return;
      var r = T.remove(u, id);
      if (!r.ok) return QB.err(r.error);
      QB.setUi("te:sel", QB.ui_("te:sel", []).filter(function (x) { return x !== id; }));
      QB.toast("Timesheet deleted.");
      if (after) after();
    });
  };
  QB.act("teBulkDel", function () {
    var ids = QB.ui_("te:sel", []), u = QB.me();
    var blocked = ids.filter(function (id) { var t = T.byId(id); return !t || !T.canEdit(u, t).ok; });
    if (blocked.length) return QB.err(blocked.length + " of the selected timesheets are locked or you can't edit them. Unselect them and try again.");
    QB.confirm({ title: "Delete " + ids.length + " timesheets?", message: "These timesheets will be removed. Each deletion is logged.", confirmLabel: "Delete", danger: true }).then(function (ok) {
      if (!ok) return;
      var n = 0;
      ids.forEach(function (id) { if (T.remove(u, id, "Bulk delete").ok) n += 1; });
      QB.setUi("te:sel", []); QB.toast("Deleted " + n + " timesheet" + (n === 1 ? "" : "s") + ".");
    });
  });
  QB.act("teBulkJob", function () {
    var ids = QB.ui_("te:sel", []), u = QB.me();
    var ts = ids.map(T.byId).filter(Boolean);
    var blocked = ts.filter(function (t) { return !T.canEdit(u, t).ok; });
    if (blocked.length) return QB.err(blocked.length + " of the selected timesheets are locked or you can't edit them.");
    QB.formModal({ title: "Change " + QB.lbl.jobOne().toLowerCase() + " for " + ts.length + " timesheets", fields: [{ k: "jobcodeId", label: QB.lbl.jobOne(), type: "select", options: QB.jobOptions(null), required: true }, { k: "serviceItemId", label: "Service item (optional)", type: "select", options: QB.si_options() }], values: { jobcodeId: "" }, submit: "Update", onSubmit: function (v) {
      var fail = null, n = 0;
      ts.forEach(function (t) {
        var r = T.save(u, { userId: t.userId, type: t.type, date: t.date, startTime: t.start.slice(11, 16), endTime: t.end ? t.end.slice(11, 16) : "", endNextDay: t.end && D.date(t.end) > t.date, currently: !t.end && t.type === "regular", durationMin: t.durationMin, jobcodeId: v.jobcodeId, serviceItemId: v.serviceItemId || t.serviceItemId, classId: t.classId, billable: t.billable, billableRate: t.billableRate, notes: t.notes, customFields: t.customFields, attachments: t.attachments, miles: t.miles, reason: "Bulk change" }, t.id);
        if (!r.ok && !fail) fail = r.error; else n += 1;
      });
      if (fail) return "Some timesheets could not be changed: " + fail;
      QB.setUi("te:sel", []); QB.toast("Updated " + n + " timesheets.");
    } });
  });

  /* ---------------- map for one timesheet ---------------- */
  QB.act("teMap", function (el) { QB.openTsMap(el.getAttribute("data-id")); });
  QB.openTsMap = function (id) {
    var t = T.byId(id);
    if (!t) return;
    var j = QB.jc(t.jobcodeId);
    var pts = (t.points || []).map(function (p) { return { lat: p.lat, lng: p.lng, type: p.type === "in" ? "in" : p.type === "out" ? "out" : "mid", title: p.type + " " + QB.fmt.time(p.at) }; });
    if (!pts.length && t.locIn) pts.push({ lat: t.locIn.lat, lng: t.locIn.lng, type: "in", title: "In" });
    var fences = j && j.geofence && j.geofence.enabled && j.lat != null ? [{ lat: j.lat, lng: j.lng, radius: j.geofence.radius, label: j.name + " geofence" }] : [];
    var body = pts.length ? h`<div class="qb-mapbox">${QB.mapx.svg({ points: pts, fences: fences, path: true, w: 640, h: 320, title: "Timesheet location" })}</div><p>${t.locIn ? h`Clock in: <strong>${t.locIn.place}</strong> (\u00b1${t.locIn.acc} m). ` : ""}${t.locOut ? h`Clock out: <strong>${t.locOut.place}</strong>. ` : ""}${pts.length > 2 ? pts.length - 2 + " GPS points recorded on the way." : ""}</p>${t.geoNote ? QB.alertBox("warn", t.geoNote) : ""}` : QB.emptyState("map", "No location recorded", "Web punches don't record a location. Mobile punches record location when tracking is on.");
    QB.infoModal(QB.userName(t.userId) + " \u00b7 " + QB.fmt.date(t.date), body, "lg");
  };

  /* ---------------- export ---------------- */
  QB.act("teExport", function (el) {
    QB.menuAt(el, [
      { label: "Download CSV", onClick: function () { exportCsv(); } },
      { label: "Download Excel (.xls)", onClick: function () { exportXls(); } },
      { label: "Print / PDF", onClick: function () { exportPdf(); } },
    ], {});
  });
  function exportRows(u) {
    var f = filtered(u);
    return f.rows.slice().sort(function (a, b) { return (a.date + a.start) < (b.date + b.start) ? -1 : 1; }).map(function (t) { return [QB.userName(t.userId), t.date, t.type === "manual" ? "" : t.start.slice(11, 16), t.end ? t.end.slice(11, 16) : "", (C.tsMinutes(t) / 60).toFixed(2), QB.jcName(t.jobcodeId), t.serviceItemId ? QB.si(t.serviceItemId).name : "", t.billable ? "Yes" : "No", t.notes, t.via, statusOf(t)]; });
  }
  function exHead() { return ["Team member", "Date", "Time in", "Time out", "Hours", QB.lbl.jobOne(), "Service item", "Billable", "Notes", "Source", "Status"]; }
  function exportCsv() { QB.csvDownload("time-entries.csv", exHead(), exportRows(QB.me())); }
  function exportXls() { QB.xlsDownload("time-entries.xls", [{ name: "Time entries", headers: exHead(), rows: exportRows(QB.me()).map(function (r) { r[4] = +r[4]; return r; }) }]); }
  function exportPdf() {
    var rows = exportRows(QB.me());
    QB.printPreview("Time entries", h`<table class="qb-table"><thead><tr>${exHead().map(function (c) { return h`<th>${c}</th>`; })}</tr></thead><tbody>${rows.map(function (r) { return h`<tr>${r.map(function (c) { return h`<td>${c}</td>`; })}</tr>`; })}</tbody></table>`, QB.fmt.range(filtered(QB.me()).range.from, filtered(QB.me()).range.to));
  }

  /* ---------------- add menu ---------------- */
  QB.act("teAddMenu", function (el) {
    var u = QB.me();
    var items = [{ label: "Add timesheet", onClick: function () { QB.tsEditor({}); } }, { label: "Weekly time card", onClick: function () { QB.setUi("tab:te", "weekly"); QB.render(); } }, { label: "Time slider", onClick: function () { QB.setUi("tab:te", "slider"); QB.render(); } }, { label: "Upload a paper timesheet (AI)", onClick: function () { aiUpload(); } }];
    QB.menuAt(el, items, {});
  });

  /* ---------------- timesheet editor ---------------- */
  QB.tsEditor = function (o) {
    var actor = QB.me(), s = QB.st();
    var t = o.id ? T.byId(o.id) : null;
    if (o.id && !t) return QB.err("That timesheet no longer exists.");
    var uid = t ? t.userId : o.userId || QB.ui_("te:user", actor.id) !== "all" && QB.ui_("te:user", actor.id) || actor.id;
    if (!QB.user(uid) || (!t && !T.canAddFor(actor, uid).ok)) uid = actor.id;
    var perm = t ? T.canEdit(actor, t) : T.canAddFor(actor, uid);
    if (t && !perm.ok) return readOnlyTs(t, perm.why);
    if (!perm.ok) return QB.err(perm.why);
    var who = QB.users().filter(function (x) { return T.canAddFor(actor, x.id).ok; });
    var tgt = QB.user(uid);
    var type = t ? t.type : o.type || "regular";
    var dcaa = QB.addon("dcaa");
    var vals = t ? { userId: uid, date: t.date, type: type, startTime: t.type === "regular" ? QB.timeInputVal(t.start.slice(11, 16)) : "", endTime: t.end ? QB.timeInputVal(t.end.slice(11, 16)) : "", endNextDay: t.end && D.date(t.end) > t.date ? "1" : "", currently: !t.end && t.type === "regular" ? "1" : "", duration: t.type === "manual" ? QB.fmt.hours(t.durationMin, "hm") : "", jobcodeId: t.jobcodeId, serviceItemId: t.serviceItemId || "", classId: t.classId || "", billable: t.billable, billableRate: t.billableRate || "", notes: t.notes, miles: t.miles || "", applyBreak: "" }
      : { userId: uid, date: o.date || TS.clock.today(), type: type, startTime: "", endTime: "", endNextDay: "", currently: "", duration: "", jobcodeId: o.jobcodeId || (tgt.favorites && tgt.favorites[0]) || "", serviceItemId: "", classId: "", billable: false, billableRate: "", notes: "", miles: "", applyBreak: "" };
    var curJob = QB.jc(vals.jobcodeId);
    if (!t && curJob) { vals.billable = curJob.billable; vals.billableRate = curJob.billableRate || ""; }
    var att = t ? (t.attachments || []).slice() : [];
    var fields = [];
    if (who.length > 1 && !t) fields.push({ k: "userId", label: "Team member", type: "select", options: who.map(function (x) { return { value: x.id, label: x.name }; }) });
    fields.push({ k: "date", label: "Date", type: "date", required: true, half: true });
    if (!t) fields.push({ k: "type", label: "Entry type", type: "select", options: [{ value: "regular", label: "Time in / time out" }, { value: "manual", label: "Duration" }], half: true });
    fields.push({ k: "startTime", label: "Time in", type: "time", placeholder: "9:00 AM", half: true });
    fields.push({ k: "endTime", label: "Time out", type: "time", placeholder: "5:00 PM", half: true });
    fields.push({ k: "endNextDay", label: "Time out is the next day", type: "checkbox" });
    fields.push({ k: "currently", label: "Currently working (still on the clock)", type: "checkbox" });
    fields.push({ k: "duration", label: "Hours worked", type: "text", placeholder: "7:30 or 7.5", help: "Use hours and minutes (7:30) or decimal (7.5)." });
    fields.push({ k: "jobcodeId", label: QB.lbl.jobOne(), type: "select", options: QB.jobOptions(tgt) });
    fields.push({ k: "serviceItemId", label: "Service item", type: "select", options: QB.si_options(), half: true });
    fields.push({ k: "classId", label: "Class", type: "select", options: QB.class_options(), half: true });
    fields.push({ k: "billable", label: "Billable", type: "checkbox", half: true });
    fields.push({ k: "billableRate", label: "Billable rate ($/hr)", type: "number", min: 0, step: "0.01", half: true });
    fields.push({ k: "notes", label: "Notes", type: "textarea", rows: 2 });
    fields.push({ k: "cfbox", type: "html", html: '<div id="cfbox">' + QB.cfInputs("timesheet", vals.jobcodeId, t ? t.customFields : {}) + "</div>" });
    if (QB.hasFeature("mileage")) fields.push({ k: "miles", label: "Miles", type: "number", min: 0, step: "0.1", help: "Enter miles or use Calculate from GPS.", half: true });
    if (QB.addon("attachments")) fields.push({ k: "att", type: "html", label: "Attachments", html: '<div id="att-box">' + attHtml(att) + '</div><input type="file" class="qb-inp" name="files" multiple aria-label="Add attachments">' });
    if (QB.addon("breaks") && type === "regular") fields.push({ k: "applyBreak", label: "Apply automatic break deductions for this day", type: "checkbox" });
    if (t && dcaa) fields.push({ k: "reason", label: "Reason for change (DCAA) *", type: "textarea", rows: 2, required: true });
    var extra = [];
    if (t) extra.push({ label: "History", onClick: function () { T.openLog(t.id); } });
    if (t && QB.hasFeature("mileage") && t.points && t.points.length > 1) extra.push({ label: "Calculate miles from GPS", onClick: function (hd) { var m = 0; for (var i = 1; i < t.points.length; i++) m += TS.geo.distance(t.points[i - 1].lat, t.points[i - 1].lng, t.points[i].lat, t.points[i].lng); var inp = hd.body.querySelector('[name="miles"]'); if (inp) inp.value = (m / 1609.34).toFixed(1); } });
    var hdl = QB.formModal({
      title: t ? "Edit timesheet" : "Add timesheet", size: "md", values: vals, fields: fields, submit: t ? "Save" : "Add", extra: extra,
      intro: t ? QB.userName(uid) + " \u00b7 " + (t.via || "") + (t.editedByManager ? " \u00b7 edited by a manager" : "") : undefined,
      onOpen: function (hd) {
        var b = hd.body;
        function fld(k) { return b.querySelector('[data-field="' + k + '"]'); }
        function sync() {
          var tp = (b.querySelector('[name="type"]') || { value: type }).value;
          var cur = b.querySelector('[name="currently"]').checked;
          ["startTime", "endTime", "endNextDay", "currently", "applyBreak"].forEach(function (k) { var e = fld(k); if (e) e.hidden = tp === "manual"; });
          var dur = fld("duration"); if (dur) dur.hidden = tp !== "manual";
          if (tp !== "manual") { var en = fld("endTime"); if (en) en.hidden = cur; var nd = fld("endNextDay"); if (nd) nd.hidden = cur; }
          var brate = fld("billableRate"); if (brate) brate.hidden = !b.querySelector('[name="billable"]').checked;
        }
        b.addEventListener("change", sync); sync();
        var jsel = b.querySelector('[name="jobcodeId"]'), box = b.querySelector("#cfbox");
        jsel.addEventListener("change", function () { box.innerHTML = QB.cfInputs("timesheet", jsel.value, t ? t.customFields : {}); var j = QB.jc(jsel.value); if (j && !t) { b.querySelector('[name="billable"]').checked = !!j.billable; b.querySelector('[name="billableRate"]').value = j.billableRate || ""; sync(); } });
        var usel = b.querySelector('[name="userId"]');
        if (usel) usel.addEventListener("change", function () { var tu = QB.user(usel.value); jsel.innerHTML = QB.opts(QB.jobOptions(tu), "").toString(); });
        b.addEventListener("click", function (e) { var rm = e.target.closest("[data-att-rm]"); if (!rm) return; att.splice(+rm.getAttribute("data-att-rm"), 1); b.querySelector("#att-box").innerHTML = attHtml(att); });
      },
      onSubmit: function (v, hd) {
        var tp = v.type || type;
        var st = v.startTime ? QB.parseTime(v.startTime) : "", en = v.endTime ? QB.parseTime(v.endTime) : "";
        var dur = null;
        if (tp === "manual") { dur = TS.dur.parse(v.duration); if (dur == null) return "Enter the hours worked, like 8, 7.5 or 7:30."; }
        else if (v.startTime && !st) return "Time in isn't a valid time.";
        else if (v.endTime && !en) return "Time out isn't a valid time.";
        var newAtt = att.slice();
        var fe = hd.body.querySelector('input[type="file"][name="files"]');
        if (fe && fe.files) Array.prototype.slice.call(fe.files).forEach(function (f) { newAtt.push({ name: f.name, size: f.size, type: f.type }); });
        var res = T.save(actor, { userId: v.userId || uid, type: tp, date: v.date, startTime: st, endTime: en, endNextDay: !!v.endNextDay, currently: !!v.currently, durationMin: dur, jobcodeId: v.jobcodeId || "", serviceItemId: v.serviceItemId || null, classId: v.classId || null, billable: !!v.billable, billableRate: v.billableRate, notes: v.notes, customFields: QB.readCf(hd.body), attachments: newAtt, miles: v.miles, applyBreak: !!v.applyBreak, reason: v.reason }, t ? t.id : null);
        if (!res.ok) return res.error;
        QB.toast(res.nochange ? "No changes to save." : t ? "Timesheet updated." + (res.t.userId !== actor.id ? " " + QB.userName(res.t.userId) + " was notified." : "") : "Timesheet added.");
      },
    });
    return hdl;
  };
  function attHtml(att) {
    return att.length ? '<ul class="qb-atts">' + att.map(function (a, i) { return "<li>" + QB.I.svg("paperclip", 13) + " " + esc(a.name) + ' <span class="qb-sub">' + QB.bytes(a.size || 0) + '</span><button type="button" class="qb-link-btn" data-att-rm="' + i + '">Remove</button></li>'; }).join("") + "</ul>" : '<p class="qb-sub">No attachments.</p>';
  }
  function readOnlyTs(t, why) {
    var rows = [["Team member", QB.userName(t.userId)], ["Date", QB.fmt.dayLong(t.date)], ["Time", t.type === "manual" ? QB.fmt.hours(t.durationMin) + " (duration)" : QB.fmt.time(t.start) + " - " + (t.end ? QB.fmt.time(t.end) : "on the clock")], ["Hours", QB.fmt.hours(C.tsMinutes(t))], [QB.lbl.jobOne(), QB.jcName(t.jobcodeId)], ["Service item", t.serviceItemId ? QB.si(t.serviceItemId).name : ""], ["Status", statusOf(t)], ["Notes", t.notes], ["Source", t.via]];
    var body = h`${QB.alertBox("info", why)}<dl class="qb-dl">${rows.map(function (r) { return h`<dt>${r[0]}</dt><dd>${r[1] || ""}</dd>`; })}</dl>`;
    QB.infoModal("Timesheet details", body, "md", [{ label: "History", onClick: function () { T.openLog(t.id); return false; } }]);
  }

  /* ---------------- weekly time card ---------------- */
  function weekKey(uid, wk) { return "tw:draft:" + uid + "|" + wk; }
  function weeklyUser(u) {
    var users = QB.users().filter(function (x) { return T.canAddFor(u, x.id).ok; });
    var id = QB.ui_("tw:user", u.id);
    return { users: users, id: users.some(function (x) { return x.id === id; }) ? id : users.length ? users[0].id : u.id };
  }
  function weekStartSel() { return QB.ui_("tw:week", D.weekStart(TS.clock.today(), QB.st().company.weekStart)); }
  function draftFor(uid, wk) {
    var key = weekKey(uid, wk), d = QB.ui_(key, null);
    if (d) return d;
    var days = D.range(wk, D.addDays(wk, 6));
    var rows = {}, order = [], notes = {};
    T.inRange(uid, wk, D.addDays(wk, 6)).filter(function (t) { return t.type === "manual" && !T.isPto(t) && !t.timeOffReqId; }).forEach(function (t) {
      var k = [t.jobcodeId, t.serviceItemId || "", t.classId || ""].join("|");
      if (!rows[k]) { rows[k] = { jobcodeId: t.jobcodeId, serviceItemId: t.serviceItemId || "", classId: t.classId || "", cells: {} }; order.push(k); }
      rows[k].cells[t.date] = QB.fmt.hours(t.durationMin, "hm");
      if (t.notes) notes[t.date] = t.notes;
    });
    d = { rows: order.map(function (k) { return rows[k]; }), notes: notes };
    if (!d.rows.length) d.rows.push({ jobcodeId: "", serviceItemId: "", classId: "", cells: {} });
    QB.setUi(key, d);
    return d;
  }
  function weeklyHtml(u) {
    var w = weeklyUser(u), uid = w.id, tgt = QB.user(uid);
    var wk = weekStartSel(), days = D.range(wk, D.addDays(wk, 6));
    var d = draftFor(uid, wk);
    var colTot = {}, grand = 0;
    var bad = false;
    function mins(txt) { if (txt == null || String(txt).trim() === "") return 0; var m = TS.dur.parse(txt); return m == null ? NaN : m; }
    var rowsHtml = d.rows.map(function (r, ri) {
      var rt = 0;
      var cells = days.map(function (dd) {
        var txt = r.cells[dd] == null ? "" : r.cells[dd];
        var m = mins(txt);
        var inval = isNaN(m);
        if (inval) bad = true; else { rt += m; colTot[dd] = (colTot[dd] || 0) + m; }
        var locked = T.dateLocked(uid, dd);
        return h`<td class="qb-wc"><input class="qb-inp qb-inp-cell ${inval ? "is-bad" : ""}" inputmode="decimal" data-fk="tw-${ri}-${dd}" data-chg="twCell" data-row="${ri}" data-date="${dd}" value="${txt}" aria-label="${QB.fmt.day(dd)} hours, row ${ri + 1}" ${locked ? raw("disabled title=\"Locked (approved)\"") : ""} ${inval ? raw('aria-invalid="true"') : ""}></td>`;
      });
      grand += rt;
      return h`<tr><td class="qb-wjob"><button type="button" class="qb-pickbtn" data-act="twPick" data-row="${ri}">${r.jobcodeId ? QB.jcName(r.jobcodeId) : "Choose " + QB.lbl.jobOne().toLowerCase()}${QB.icon("chevron-down", 12)}</button><div class="qb-wsub">${QB.sel(QB.si_options(), r.serviceItemId, { chg: "twField", row: ri, f: "serviceItemId" }, "qb-sel-xs")}${QB.sel(QB.class_options(), r.classId, { chg: "twField", row: ri, f: "classId" }, "qb-sel-xs")}</div></td>${cells}<td class="num"><strong>${QB.fmt.hours(rt)}</strong></td><td>${QB.iconBtn("x", "twRemove", { row: ri }, "Remove row")}</td></tr>`;
    });
    var noteRow = days.map(function (dd) { return h`<td class="qb-wc"><input class="qb-inp qb-inp-cell" data-fk="tw-n-${dd}" data-chg="twNote" data-date="${dd}" placeholder="Note" value="${d.notes[dd] || ""}" aria-label="${QB.fmt.day(dd)} notes"></td>`; });
    var hr = C.hours(uid, wk, D.addDays(wk, 6)).totals;
    var users = w.users.length > 1 ? QB.sel(w.users.map(function (x) { return { value: x.id, label: x.name }; }), uid, { chg: "twUser" }, "") : h`<strong>${tgt.name}</strong>`;
    return h`<div class="qb-toolbar">${users}${QB.btn("", "twWeek", { d: -7 }, { icon: "chevron-left", title: "Previous week" })}<strong>${QB.fmt.range(wk, D.addDays(wk, 6))}</strong>${QB.btn("", "twWeek", { d: 7 }, { icon: "chevron-right", title: "Next week" })}${QB.btn("This week", "twWeek", { d: 0 })}<span class="qb-spacer"></span>${QB.btn("Copy last week", "twCopy", {}, { icon: "copy" })}${QB.btn("Add row", "twAdd", {}, { icon: "plus" })}</div>
      ${bad ? QB.alertBox("error", "One or more cells aren't valid hours. Use values like 8, 7.5 or 7:30.") : ""}
      <div class="qb-tablewrap"><table class="qb-table qb-wtable"><thead><tr><th>${QB.lbl.jobOne()} / service / class</th>${days.map(function (dd) { return h`<th class="num ${T.dateLocked(uid, dd) ? "is-locked" : ""}">${D.fmt(dd, "ddd")}<br><span class="qb-sub">${D.fmt(dd, "M/D")}</span>${T.dateLocked(uid, dd) ? QB.lockIcon("Approved") : ""}</th>`; })}<th class="num">Total</th><th></th></tr></thead><tbody>${rowsHtml}<tr><td class="qb-wjob"><span class="qb-sub">Day notes</span></td>${noteRow}<td></td><td></td></tr></tbody><tfoot><tr><td>Total</td>${days.map(function (dd) { return h`<td class="num">${QB.fmt.hours(colTot[dd] || 0)}</td>`; })}<td class="num">${QB.fmt.hours(grand)}</td><td></td></tr></tfoot></table></div>
      <p class="qb-sub">Week total on the timesheet including clock time and time off: ${QB.fmt.hours(hr.work + hr.pto)}. ${QB.fmt.hours(hr.ot + hr.dt)} overtime.</p>
      <div class="qb-actions-row">${QB.btn("Save time card", "twSave", {}, { kind: "primary", disabled: bad })}${QB.btn("Discard changes", "twDiscard", {})}</div>`;
  }
  function curDraft() { var u = QB.me(), w = weeklyUser(u), wk = weekStartSel(); return { uid: w.id, wk: wk, key: weekKey(w.id, wk), d: draftFor(w.id, wk) }; }
  QB.chgh("twUser", function (el) { QB.setUi("tw:user", el.value); QB.render(); });
  QB.act("twWeek", function (el) {
    var n = +el.getAttribute("data-d"), wk = weekStartSel();
    QB.setUi("tw:week", n === 0 ? D.weekStart(TS.clock.today(), QB.st().company.weekStart) : D.addDays(wk, n)); QB.render();
  });
  QB.chgh("twCell", function (el) { var c = curDraft(); c.d.rows[+el.getAttribute("data-row")].cells[el.getAttribute("data-date")] = el.value.trim(); QB.setUi(c.key, c.d); QB.requestRender(); });
  QB.chgh("twNote", function (el) { var c = curDraft(); c.d.notes[el.getAttribute("data-date")] = el.value; QB.setUi(c.key, c.d); QB.requestRender(); });
  QB.chgh("twField", function (el) { var c = curDraft(); c.d.rows[+el.getAttribute("data-row")][el.getAttribute("data-f")] = el.value; QB.setUi(c.key, c.d); QB.requestRender(); });
  QB.act("twAdd", function () { var c = curDraft(); c.d.rows.push({ jobcodeId: "", serviceItemId: "", classId: "", cells: {} }); QB.setUi(c.key, c.d); QB.render(); });
  QB.act("twRemove", function (el) {
    var c = curDraft(), i = +el.getAttribute("data-row"), r = c.d.rows[i];
    var lockedUse = Object.keys(r.cells).some(function (dd) { return r.cells[dd] && T.dateLocked(c.uid, dd); });
    if (lockedUse) return QB.err("This row has time in a locked period, so it can't be removed.");
    c.d.rows.splice(i, 1);
    if (!c.d.rows.length) c.d.rows.push({ jobcodeId: "", serviceItemId: "", classId: "", cells: {} });
    QB.setUi(c.key, c.d); QB.render();
  });
  QB.act("twPick", function (el) {
    var c = curDraft(), i = +el.getAttribute("data-row");
    QB.pickJob(el, { userId: c.uid, selected: c.d.rows[i].jobcodeId, onPick: function (id) { c.d.rows[i].jobcodeId = id; QB.setUi(c.key, c.d); QB.render(); } });
  });
  QB.act("twCopy", function () {
    var c = curDraft(), pw = D.addDays(c.wk, -7);
    var prev = T.inRange(c.uid, pw, D.addDays(pw, 6)).filter(function (t) { return t.type === "manual" && !T.isPto(t) && !t.timeOffReqId; });
    if (!prev.length) return QB.err("Last week has no manual time to copy.");
    var rows = {}, order = [];
    prev.forEach(function (t) { var k = [t.jobcodeId, t.serviceItemId || "", t.classId || ""].join("|"); if (!rows[k]) { rows[k] = { jobcodeId: t.jobcodeId, serviceItemId: t.serviceItemId || "", classId: t.classId || "", cells: {} }; order.push(k); } rows[k].cells[D.addDays(t.date, 7)] = QB.fmt.hours(t.durationMin, "hm"); });
    c.d.rows = order.map(function (k) { return rows[k]; });
    QB.setUi(c.key, c.d); QB.toast("Copied " + order.length + " row" + (order.length === 1 ? "" : "s") + " from last week. Review, then save."); QB.render();
  });
  QB.act("twDiscard", function () { var c = curDraft(); QB.setUi(c.key, null); QB.render(); QB.toast("Changes discarded."); });
  QB.act("twSave", function () {
    var c = curDraft(), u = QB.me();
    var rows = [];
    var missingJob = false;
    c.d.rows.forEach(function (r) {
      var cells = {}, any = false;
      Object.keys(r.cells).forEach(function (dd) { var tx = r.cells[dd]; if (tx === "" || tx == null) return; var m = TS.dur.parse(tx); cells[dd] = m; any = true; });
      D.range(c.wk, D.addDays(c.wk, 6)).forEach(function (dd) { if (cells[dd] === undefined) cells[dd] = null; });
      if (any && !r.jobcodeId && QB.jobsFor(QB.user(c.uid)).length) missingJob = true;
      rows.push({ jobcodeId: r.jobcodeId, serviceItemId: r.serviceItemId, classId: r.classId, cells: cells });
    });
    if (missingJob) return QB.err("Choose a " + QB.lbl.jobOne().toLowerCase() + " for every row that has hours.");
    var res = T.saveWeekly(u, c.uid, c.wk, rows, c.d.notes);
    if (!res.ok) return QB.err(res.error);
    QB.setUi(c.key, null);
    QB.toast(res.nochange ? "No changes to save." : "Time card saved.");
  });

  /* ---------------- time slider ---------------- */
  function sliderHtml(u) {
    var w = weeklyUser(u), uid = w.id;
    var date = QB.ui_("sl:date", TS.clock.today());
    var sv = QB.ui_("sl:start", 36), ev = QB.ui_("sl:end", 68);
    var existing = T.inRange(uid, date, date).filter(function (t) { return t.type === "regular"; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    function lab(q) { var m = q * 15; return QB.fmt.time(date + "T" + String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0")); }
    var jid = QB.ui_("sl:job", "");
    var tgt = QB.user(uid);
    var users = w.users.length > 1 ? QB.sel(w.users.map(function (x) { return { value: x.id, label: x.name }; }), uid, { chg: "twUser" }, "") : h`<strong>${tgt.name}</strong>`;
    return h`<div class="qb-card"><div class="qb-card-b"><div class="qb-toolbar">${users}<input type="date" class="qb-inp qb-inp-date" data-chg="slDate" value="${date}" aria-label="Date"></div>
      <div class="qb-slider"><div class="qb-slider-labels"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>12 AM</span></div><div class="qb-slider-track"><div class="qb-slider-fill" id="sl-fill" style="left:${(sv / 96) * 100}%;width:${((ev - sv) / 96) * 100}%"></div>${existing.map(function (t) { var a = D.diffMin(date + "T00:00", t.start) / 15, b = t.end ? D.diffMin(date + "T00:00", t.end) / 15 : 96; return h`<div class="qb-slider-ex" style="left:${Math.max(0, a / 96 * 100)}%;width:${Math.max(0.5, (Math.min(96, b) - Math.max(0, a)) / 96 * 100)}%" title="${QB.jcName(t.jobcodeId)}"></div>`; })}</div>
      <label class="ts-label" for="sl-s">Start</label><input type="range" id="sl-s" min="0" max="95" value="${sv}" data-inp="slSlide" data-which="start" aria-label="Start time"><label class="ts-label" for="sl-e">End</label><input type="range" id="sl-e" min="1" max="96" value="${ev}" data-inp="slSlide" data-which="end" aria-label="End time"></div>
      <p class="qb-slider-sum"><strong id="sl-txt">${lab(sv)} - ${lab(ev)}</strong> <span id="sl-dur" class="qb-sub">${QB.fmt.hours((ev - sv) * 15)}</span></p>
      <div class="qb-row2"><div class="qb-field"><label class="ts-label" for="sl-job">${QB.lbl.jobOne()}</label>${QB.sel(QB.jobOptions(tgt), jid, { chg: "slJob" }, "qb-sel-full")}</div><div class="qb-field"><label class="ts-label" for="sl-notes">Notes</label><input class="qb-inp" id="sl-notes" data-fk="sl-notes" data-chg="slNotes" value="${QB.ui_("sl:notes", "")}"></div></div>
      ${QB.btn("Save time", "slSave", {}, { kind: "primary" })}</div></div>
      <h3 class="qb-h4">Already on ${QB.fmt.date(date)}</h3>${existing.length ? h`<ul class="qb-list">${existing.map(function (t) { return h`<li>${QB.fmt.time(t.start)} - ${t.end ? QB.fmt.time(t.end) : "now"} <strong>${QB.jcName(t.jobcodeId)}</strong><span class="qb-sub">${QB.fmt.hours(C.tsMinutes(t))}</span></li>`; })}</ul>` : h`<p class="qb-sub">No time on this day yet.</p>`}`;
  }
  QB.chgh("slDate", function (el) { if (el.value) { QB.setUi("sl:date", el.value); QB.render(); } });
  QB.chgh("slJob", function (el) { QB.setUi("sl:job", el.value); });
  QB.chgh("slNotes", function (el) { QB.setUi("sl:notes", el.value); });
  QB.inph("slSlide", function (el) {
    var which = el.getAttribute("data-which"), sv = QB.ui_("sl:start", 36), ev = QB.ui_("sl:end", 68), v = +el.value;
    if (which === "start") { sv = Math.min(v, ev - 1); el.value = sv; } else { ev = Math.max(v, sv + 1); el.value = ev; }
    QB.setUi("sl:start", sv); QB.setUi("sl:end", ev);
    var date = QB.ui_("sl:date", TS.clock.today());
    function lab(q) { var m = q * 15; return QB.fmt.time(date + "T" + String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0")); }
    document.getElementById("sl-txt").textContent = lab(sv) + " - " + lab(ev);
    document.getElementById("sl-dur").textContent = QB.fmt.hours((ev - sv) * 15);
    var f = document.getElementById("sl-fill"); f.style.left = (sv / 96) * 100 + "%"; f.style.width = ((ev - sv) / 96) * 100 + "%";
  });
  QB.act("slSave", function () {
    var u = QB.me(), w = weeklyUser(u), date = QB.ui_("sl:date", TS.clock.today());
    var sv = QB.ui_("sl:start", 36), ev = QB.ui_("sl:end", 68);
    function hhmm(q) { var m = q * 15; return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
    var jid = QB.ui_("sl:job", "");
    if (!jid && QB.jobsFor(QB.user(w.id)).length) return QB.err("Choose a " + QB.lbl.jobOne().toLowerCase() + " first.");
    var j = QB.jc(jid);
    var r = T.save(u, { userId: w.id, type: "regular", date: date, startTime: hhmm(sv), endTime: ev === 96 ? "23:59" : hhmm(ev), jobcodeId: jid, billable: j ? j.billable : false, billableRate: j ? j.billableRate : 0, notes: QB.ui_("sl:notes", "") });
    if (!r.ok) return QB.err(r.error);
    QB.toast("Saved " + QB.fmt.hours((ev - sv) * 15) + " on " + QB.fmt.date(date) + ".");
  });

  /* ---------------- AI timesheet upload (simulated) ---------------- */
  function aiUpload() {
    var u = QB.me();
    QB.pickFiles({ accept: "image/*,.pdf" }, function (files) {
      var f = files[0];
      var uid = QB.ui_("te:user", u.id) === "all" ? u.id : QB.ui_("te:user", u.id);
      var wk = D.weekStart(TS.clock.today(), QB.st().company.weekStart);
      var tgt = QB.user(T.canAddFor(u, uid).ok ? uid : u.id);
      var jobs = QB.jobsFor(tgt);
      var seed = f.name.length;
      var jid = jobs.length ? jobs[seed % jobs.length].id : "";
      var draft = D.range(wk, D.addDays(wk, 4)).filter(function (d) { return d <= TS.clock.today() && !T.dateLocked(tgt.id, d); }).map(function (d, i) { return { date: d, hours: [8, 7.5, 8, 6, 8][(i + seed) % 5], conf: [0.98, 0.91, 0.74, 0.95, 0.88][(i + seed) % 5] }; });
      if (!draft.length) return QB.err("There are no unlocked days this week to fill from the upload.");
      var body = h`<p class="qb-sim-badge">Simulated AI \u2014 no file is uploaded or analyzed. Rows are generated locally from the file name for demo only.</p><p class="qb-sub">We read <strong>${f.name}</strong> (${QB.bytes(f.size)}) and found ${draft.length} days for ${tgt.name}. Review each row. Low-confidence rows are highlighted.</p><table class="qb-table"><thead><tr><th>Date</th><th>Hours</th><th>Confidence</th></tr></thead><tbody>${draft.map(function (r, i) { return h`<tr class="${r.conf < 0.8 ? "is-sel" : ""}"><td>${QB.fmt.day(r.date)}</td><td><input class="qb-inp qb-inp-sm" name="h${i}" value="${r.hours}" aria-label="Hours for ${QB.fmt.day(r.date)}"></td><td>${Math.round(r.conf * 100)}%${r.conf < 0.8 ? " check this" : ""}</td></tr>`; })}</tbody></table><p class="qb-field"><label class="ts-label">${QB.lbl.jobOne()}</label>${QB.sel(QB.jobOptions(tgt), jid, { }, "qb-sel-full")}</p>`;
      TS.ui.modal({ title: "Review timesheet from upload", size: "md", body: body, cls: "qb-modal", actions: [{ label: "Cancel" }, { label: "Create timesheets", primary: true, onClick: function (hd) {
        var job = hd.body.querySelector("select").value, n = 0, err = null;
        draft.forEach(function (r, i) {
          var m = TS.dur.parse(hd.body.querySelector('[name="h' + i + '"]').value);
          if (m == null) { err = "Hours for " + QB.fmt.day(r.date) + " aren't valid."; return; }
          if (!m) return;
          var res = T.save(u, { userId: tgt.id, type: "manual", date: r.date, durationMin: m, jobcodeId: job, notes: "Imported from " + f.name });
          if (res.ok) n += 1; else err = res.error;
        });
        if (err) { QB.err(err); return false; }
        QB.toast("Created " + n + " timesheets from the upload.");
      } }] });
    });
  }
})();
