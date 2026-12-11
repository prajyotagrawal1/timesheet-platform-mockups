/*
 * Clockify mock-up: REPORTS shell (header, date range, filter bar, totals, rounding, export, share),
 * Summary and Weekly reports. Detailed, Shared, Attendance, Assignments, Expense and Time off live in v-reports2.js.
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var A = CK.api;
  var E = CK.eng;
  var h = CK.h;
  var R = (CK.rep = {});
  R.pages = {};

  /* ---------------- state ---------------- */
  R.state = function () {
    var u = CK.runtime.ui;
    if (!u.rep) {
      var f = E.defaultFilter();
      var rng = { from: f.from, to: f.to, preset: "this_week" };
      u.rep = {
        range: rng, draft: TS.clone(f), applied: TS.clone(f), group: ["project", "user", ""], chartBy: "project", open: {}, closed: {},
        showAmount: true, showEstimate: false, showCost: false, rounding: TS.clone(CK.S().ws.settings.rounding), weeklyBy: "user", weeklyShow: "time", weeklyEmpty: false, hidden: [],
        gen: false, genTimer: 0, sel: {}, sharedViewer: null, auditMode: "", audit: "", dpage: 1, dsize: 50, attOt: "daily", attGroup: "user", compact: false,
      };
      U.regRange("rep", rng, function () {
        var r = u.rep;
        r.applied.from = r.draft.from = rng.from;
        r.applied.to = r.draft.to = rng.to;
        r.sel = {};
      });
    }
    return u.rep;
  };
  /** Load a shared report's saved range, filters, grouping and rounding; it renders with the creator's permissions. */
  R.enterShared = function (sh) {
    var r = R.state();
    var base = sh.snap ? TS.clone(sh.snap) : Object.assign(E.defaultFilter(), TS.clone(sh.filters || {}));
    if (sh.range) { base.from = sh.range.from; base.to = sh.range.to; }
    r.sharedViewer = sh.createdBy;
    r.range.from = base.from; r.range.to = base.to; r.range.preset = (sh.range && sh.range.preset) || "custom";
    r.applied = base; r.draft = TS.clone(base);
    if (sh.groupBy && sh.groupBy.length) r.group = sh.groupBy.concat(["", "", ""]).slice(0, 3);
    if (sh.rounding) r.rounding = TS.clone(sh.rounding);
    if (sh.weeklyBy) r.weeklyBy = sh.weeklyBy;
    r.sel = {}; r.dpage = 1;
  };
  R.viewer = function () {
    var r = R.state();
    return r.sharedViewer ? CK.user(r.sharedViewer) || CK.me() : CK.me();
  };
  R.rows = function (opts) {
    var r = R.state();
    var v = R.viewer();
    return E.decorate(E.entries(r.applied, v, opts), r.rounding, v);
  };
  R.seeAmount = function () {
    return R.state().showAmount && CK.perm.canSeeRates(R.viewer());
  };
  R.seeCost = function () {
    return R.seeAmount() && CK.plan.has("costRates") && R.state().showCost;
  };

  /* ---------------- filter pop-overs ---------------- */
  function fpop(anchor, o) {
    var node = document.createElement("div");
    node.className = "ck-fpop";
    var q = "";
    function draw() {
      var html = "";
      if (o.status) html += '<div class="ck-fp-row"><label>' + TS.esc(o.status.label) + '</label><select data-fp="status">' + o.status.options.map(function (p) { return '<option value="' + TS.esc(p[0]) + '"' + (p[0] === o.status.value ? " selected" : "") + ">" + TS.esc(p[1]) + "</option>"; }).join("") + "</select></div>";
      if (o.mode) html += '<div class="ck-fp-row"><label>' + TS.esc(o.mode.label) + '</label><select data-fp="mode">' + o.mode.options.map(function (p) { return '<option value="' + TS.esc(p[0]) + '"' + (p[0] === o.mode.value ? " selected" : "") + ">" + TS.esc(p[1]) + "</option>"; }).join("") + "</select></div>";
      if (o.items) {
        html += '<input class="ck-input ck-sm" data-fp="q" placeholder="Search" aria-label="Search" value="' + TS.esc(q) + '">';
        html += '<div class="ck-fp-list">';
        var any = false;
        o.items.forEach(function (it) {
          if (it.head) { html += '<div class="ck-fp-head">' + TS.esc(it.head) + "</div>"; return; }
          if (q && it.label.toLowerCase().indexOf(q.toLowerCase()) === -1) return;
          any = true;
          html += '<label class="ck-fp-item"><input type="checkbox" data-fp="item" value="' + TS.esc(it.id) + '"' + (o.selected.indexOf(it.id) !== -1 ? " checked" : "") + "><span>" + TS.esc(it.label) + (it.sub ? ' <em class="ck-muted">' + TS.esc(it.sub) + "</em>" : "") + "</span></label>";
        });
        if (!any) html += '<div class="ck-muted ck-small ck-pad">No matches</div>';
        html += "</div>";
        html += '<div class="ck-fp-foot"><button type="button" class="ck-link" data-fp="clear">Clear selection</button></div>';
      }
      if (o.text) html += '<input class="ck-input" data-fp="text" placeholder="' + TS.esc(o.text.placeholder) + '" aria-label="' + TS.esc(o.text.placeholder) + '" value="' + TS.esc(o.text.value) + '"><label class="ck-check ck-block"><input type="checkbox" data-fp="none"' + (o.text.none ? " checked" : "") + "><span>" + TS.esc(o.text.noneLabel) + "</span></label>";
      node.innerHTML = html;
    }
    node.addEventListener("change", function (e) {
      var t = e.target;
      var k = t.getAttribute("data-fp");
      if (k === "status") { o.status.value = t.value; o.onStatus(t.value); }
      if (k === "mode") { o.mode.value = t.value; o.onMode(t.value); }
      if (k === "item") {
        var i = o.selected.indexOf(t.value);
        if (t.checked && i === -1) o.selected.push(t.value);
        if (!t.checked && i !== -1) o.selected.splice(i, 1);
        o.onChange(o.selected.slice());
      }
      if (k === "none") { o.text.none = t.checked; o.onText(o.text.value, t.checked); }
      CK.refresh();
    });
    node.addEventListener("input", function (e) {
      var k = e.target.getAttribute("data-fp");
      if (k === "q") { q = e.target.value; var pos = e.target.selectionStart; draw(); var n = node.querySelector('[data-fp="q"]'); n.focus(); n.setSelectionRange(pos, pos); }
      if (k === "text") { o.text.value = e.target.value; o.onText(e.target.value, o.text.none); }
    });
    node.addEventListener("click", function (e) {
      if (e.target.getAttribute("data-fp") === "clear") { o.selected.length = 0; o.onChange([]); draw(); CK.refresh(); }
    });
    draw();
    return TS.ui.popover(anchor, { node: node, width: o.width || 300, cls: "ck-pop" });
  }
  var FILTERS = [
    { id: "team", label: "Team" }, { id: "client", label: "Client" }, { id: "project", label: "Project" }, { id: "task", label: "Task" },
    { id: "tag", label: "Tag" }, { id: "status", label: "Status" }, { id: "description", label: "Description" }, { id: "kiosk", label: "Kiosk" },
  ];
  function badgeCount(id, d) {
    switch (id) {
      case "team": return d.userIds.length + d.groupIds.length + (d.userStatus !== "ACTIVE" ? 1 : 0);
      case "client": return d.clientIds.length;
      case "project": return d.projectIds.length + (d.projectStatus !== "ACTIVE" ? 1 : 0);
      case "task": return d.taskIds.length;
      case "tag": return d.tagIds.length;
      case "status": return (d.billing ? 1 : 0) + (d.approval ? 1 : 0) + (d.invoiced ? 1 : 0) + (d.includeBreaks ? 1 : 0);
      case "description": return (d.description ? 1 : 0) + (d.descNone ? 1 : 0);
      case "kiosk": return d.kioskIds.length;
    }
    return 0;
  }
  CK.act["rep-filter"] = function (el) {
    var r = R.state();
    var d = r.draft;
    var s = CK.S();
    var id = el.getAttribute("data-id");
    var inc = [["include", "Include"], ["exclude", "Exclude"]];
    if (id === "team") {
      var items = [{ head: "Groups" }, { id: E.NONE, label: "Without group" }].concat(s.groups.map(function (g) { return { id: g.id, label: g.name }; })).concat([{ head: "Users" }]).concat(CK.perm.visibleUserIds(R.viewer()).map(CK.user).filter(Boolean).map(function (u) { return { id: u.id, label: u.name || u.email, sub: u.status === "INACTIVE" ? "inactive" : "" }; }));
      fpop(el, { status: { label: "Show", value: d.userStatus, options: [["ACTIVE", "Active"], ["INACTIVE", "Inactive"], ["ALL", "All"]] }, onStatus: function (v) { d.userStatus = v; }, mode: { label: "Users", value: d.userMode, options: inc }, onMode: function (v) { d.userMode = v; }, items: items, selected: d.userIds.concat(d.groupIds), onChange: function (ids) { d.groupIds = ids.filter(function (x) { return x === E.NONE || CK.group(x); }); d.userIds = ids.filter(function (x) { return CK.user(x); }); } });
    } else if (id === "client") {
      fpop(el, { mode: { label: "Match", value: d.clientMode, options: inc }, onMode: function (v) { d.clientMode = v; }, items: [{ id: E.NONE, label: "Without client" }].concat(s.clients.map(function (c) { return { id: c.id, label: c.name, sub: c.archived ? "archived" : "" }; })), selected: d.clientIds, onChange: function (ids) { d.clientIds = ids; } });
    } else if (id === "project") {
      fpop(el, { status: { label: "Show", value: d.projectStatus, options: [["ACTIVE", "Active"], ["ARCHIVED", "Archived"], ["ALL", "All"]] }, onStatus: function (v) { d.projectStatus = v; }, mode: { label: "Match", value: d.projectMode, options: inc }, onMode: function (v) { d.projectMode = v; }, items: [{ id: E.NONE, label: "Without project" }].concat(s.projects.filter(function (p) { return !p.template; }).map(function (p) { return { id: p.id, label: p.name, sub: p.archived ? "archived" : "" }; })), selected: d.projectIds, onChange: function (ids) { d.projectIds = ids; } });
    } else if (id === "task") {
      fpop(el, { mode: { label: "Match", value: d.taskMode, options: inc }, onMode: function (v) { d.taskMode = v; }, items: [{ id: E.NONE, label: "Without task" }].concat(s.tasks.map(function (t) { var p = CK.proj(t.projectId); return { id: t.id, label: t.name, sub: (p ? p.name : "") + (t.status === "DONE" ? " (done)" : "") }; })), selected: d.taskIds, onChange: function (ids) { d.taskIds = ids; } });
    } else if (id === "tag") {
      fpop(el, { mode: { label: "Tag filter", value: d.tagMode, options: [["contains", "Contains"], ["not", "Does not contain"], ["only", "Contains only"]] }, onMode: function (v) { d.tagMode = v; }, items: [{ id: E.NONE, label: "Without tag" }].concat(s.tags.map(function (t) { return { id: t.id, label: t.name, sub: t.archived ? "archived" : "" }; })), selected: d.tagIds, onChange: function (ids) { d.tagIds = ids; } });
    } else if (id === "status") {
      fpop(el, { status: { label: "Billing", value: d.billing, options: [["", "All"], ["billable", "Billable"], ["nonbillable", "Non-billable"]] }, onStatus: function (v) { d.billing = v; }, mode: { label: "Approval", value: d.approval || "", options: [["", "All"], ["approved", "Approved"], ["pending", "Pending approval"]] }, onMode: function (v) { d.approval = v; } });
      var node = document.querySelector(".ck-fpop:last-of-type");
      void node;
      setTimeout(function () {
        var pops = document.querySelectorAll(".ck-fpop");
        var pn = pops[pops.length - 1];
        if (!pn) return;
        var extra = document.createElement("div");
        extra.innerHTML = '<div class="ck-fp-row"><label>Invoicing</label><select data-fx="inv"><option value="">All</option><option value="invoiced"' + (d.invoiced === "invoiced" ? " selected" : "") + '>Invoiced</option><option value="uninvoiced"' + (d.invoiced === "uninvoiced" ? " selected" : "") + '>Not invoiced</option></select></div><label class="ck-check ck-block"><input type="checkbox" data-fx="breaks"' + (d.includeBreaks ? " checked" : "") + '><span>Include breaks</span></label><label class="ck-check ck-block"><input type="checkbox" data-fx="timeoff"' + (r.includeTimeOff ? " checked" : "") + "><span>Time off and holidays</span></label>";
        extra.addEventListener("change", function (e) {
          var k = e.target.getAttribute("data-fx");
          if (k === "inv") d.invoiced = e.target.value;
          if (k === "breaks") d.includeBreaks = e.target.checked;
          if (k === "timeoff") r.includeTimeOff = e.target.checked;
          CK.refresh();
        });
        pn.appendChild(extra);
      }, 0);
    } else if (id === "description") {
      fpop(el, { text: { placeholder: "Contains text", value: d.description, none: d.descNone, noneLabel: "Without description" }, onText: function (v, none) { d.description = v; d.descNone = none; } });
    } else if (id === "kiosk") {
      fpop(el, { items: s.kiosks.map(function (k) { return { id: k.id, label: k.name, sub: k.status === "ARCHIVED" ? "archived" : "" }; }), selected: d.kioskIds, onChange: function (ids) { d.kioskIds = ids; } });
    }
  };
  CK.act["rep-apply"] = function () {
    var r = R.state();
    if (r.genTimer) clearTimeout(r.genTimer);
    r.gen = true;
    r.genTimer = setTimeout(function () {
      r.gen = false;
      r.genTimer = 0;
      var f = TS.clone(r.draft);
      f.from = r.range.from;
      f.to = r.range.to;
      r.applied = f;
      r.sel = {};
      CK.refresh();
    }, 350);
    CK.refresh();
  };
  CK.act["rep-cancel-gen"] = function () {
    var r = R.state();
    if (r.genTimer) clearTimeout(r.genTimer);
    r.gen = false;
    r.genTimer = 0;
    CK.refresh();
  };
  CK.act["rep-clear"] = function () {
    var r = R.state();
    var f = E.defaultFilter();
    f.from = r.range.from;
    f.to = r.range.to;
    r.draft = TS.clone(f);
    r.applied = TS.clone(f);
    r.includeTimeOff = false;
    CK.refresh();
  };
  CK.act["rep-filters-menu"] = function (el) {
    var r = R.state();
    TS.ui.menu(el, FILTERS.map(function (f) {
      return { label: f.label, checked: r.hidden.indexOf(f.id) === -1, onClick: function () { var i = r.hidden.indexOf(f.id); if (i === -1) r.hidden.push(f.id); else r.hidden.splice(i, 1); CK.refresh(); } };
    }), {});
  };

  /* ---------------- shared chrome ---------------- */
  var KINDS = [["summary", "Summary"], ["detail", "Detailed"], ["weekly", "Weekly"], ["shared", "Shared"]];
  R.header = function (kind, opts) {
    var o = opts || {};
    var r = R.state();
    var me = CK.me();
    var admin = CK.perm.isAdmin(me);
    var title = { summary: "Summary report", detail: "Detailed report", weekly: "Weekly report", shared: "Shared reports", attendance: "Attendance report", assignments: "Assignments report", timeoff: "Time off report", expense: "Expense report" }[kind];
    var seg = ["summary", "detail", "weekly", "shared"].indexOf(kind) !== -1 ? h`<div class="ck-seg" role="tablist" aria-label="Report type">${KINDS.map(function (k) { return h`<a class="ck-seg-b ${kind === k[0] ? "is-on" : ""}" href="#/reports/${k[0]}" role="tab" aria-selected="${kind === k[0]}">${k[1].toUpperCase()}</a>`; })}</div>` : "";
    void admin;
    return h`<div class="ck-pagehead"><h1 class="ck-h1">${title}</h1><div class="ck-pagehead-r">${seg}</div></div>`;
  };
  R.bar = function (kind, opts) {
    var o = opts || {};
    var r = R.state();
    var me = CK.me();
    var d = r.draft;
    var canShare = CK.plan.has("shareReports") && !r.sharedViewer && ["summary", "detail", "weekly"].indexOf(kind) !== -1;
    var shown = FILTERS.filter(function (f) { return r.hidden.indexOf(f.id) === -1 && (f.id !== "kiosk" || CK.plan.has("kiosk")) && (!o.only || o.only.indexOf(f.id) !== -1); });
    return h`<div class="ck-repbar"><div class="ck-repbar-top">${U.rangeControl(r.range, "rep")}
      ${o.noRounding ? "" : h`<label class="ck-label-inline" title="${CK.plan.has("rounding") ? "Round every entry before summing" : "Rounding is on the Standard plan"}"><span>Rounding</span> <label class="ck-switch"><input type="checkbox" data-chg="rep-round" ${r.rounding.mode !== "off" ? "checked" : ""} aria-label="Rounding"><span class="ck-switch-track"></span></label></label>${r.rounding.mode !== "off" ? h`<select class="ck-input ck-sm" data-chg="rep-round-mode" aria-label="Rounding method">${TS.ui.options([{ value: "nearest", label: "Round to nearest" }, { value: "up", label: "Round up" }, { value: "down", label: "Round down" }], r.rounding.mode)}</select><select class="ck-input ck-sm" data-chg="rep-round-int" aria-label="Rounding interval">${TS.ui.options([5, 6, 10, 12, 15, 20, 30, 60].map(function (n) { return { value: String(n), label: n + " min" }; }), String(r.rounding.interval))}</select>` : ""}`}
      ${CK.perm.canSeeRates(R.viewer()) && !o.noAmount ? h`<label class="ck-label-inline"><span>Show amount</span> <label class="ck-switch"><input type="checkbox" data-chg="rep-showamt" ${r.showAmount ? "checked" : ""} aria-label="Show amount"><span class="ck-switch-track"></span></label></label>` : ""}
      <div class="ck-grow"></div>${o.actions || ""}
      ${canShare ? h`<button class="ck-btn" data-act="rep-share" data-kind="${kind}">${CK.icon("share", 14)} SHARE</button>` : ""}
      ${o.noExport ? "" : h`<button class="ck-btn" data-act="rep-export-menu" data-kind="${kind}" aria-haspopup="true" id="export-menu">EXPORT ${CK.icon("chevD", 12)}</button>`}
      ${o.noPrint ? "" : h`<button class="ck-btn ck-btn-ghost ck-btn-icon" data-act="rep-print" title="Print" aria-label="Print">${CK.icon("print", 16)}</button>`}</div>
      <div class="ck-repbar-filters">${shown.map(function (f) { var n = badgeCount(f.id, d); return h`<button class="ck-fbtn ${n ? "has" : ""}" data-act="rep-filter" data-id="${f.id}" aria-haspopup="true">${f.label.toUpperCase()}${n ? h` <span class="ck-fbadge">${n}</span>` : ""} ${CK.icon("chevD", 11)}</button>`; })}
        <button class="ck-btn ck-btn-primary" data-act="rep-apply" id="apply-filter">APPLY FILTER</button><button class="ck-link" data-act="rep-clear">Clear filters</button><div class="ck-grow"></div><button class="ck-btn ck-btn-ghost" data-act="rep-filters-menu" aria-haspopup="true">${CK.icon("filter", 14)} Filter</button></div>
      ${r.gen ? h`<div class="ck-banner ck-banner-info"><span>Generating report...</span><button class="ck-link" data-act="rep-cancel-gen">Cancel</button></div>` : ""}
      ${!CK.plan.has("longRange") ? h`<div class="ck-hint ck-pad-x">Free plan: report date ranges are limited to 31 days and export is PDF only.</div>` : ""}</div>`;
  };
  CK.chg["rep-round"] = function (el) {
    var r = R.state();
    if (!CK.plan.has("rounding")) { el.checked = false; return CK.plan.upsell("rounding"); }
    r.rounding = el.checked ? { mode: "nearest", interval: 15 } : { mode: "off", interval: r.rounding.interval };
    CK.refresh();
  };
  CK.chg["rep-round-mode"] = function (el) { R.state().rounding.mode = el.value; CK.refresh(); };
  CK.chg["rep-round-int"] = function (el) { R.state().rounding.interval = +el.value; CK.refresh(); };
  CK.chg["rep-showamt"] = function (el) { R.state().showAmount = el.checked; CK.refresh(); };
  CK.act["rep-print"] = function () { window.print(); };

  R.totals = function (rows) {
    var t = E.totals(rows);
    return h`<div class="ck-totals"><div><span>Total:</span> <strong>${F.dur(t.sec)}</strong></div><div><span>Billable:</span> <strong>${F.dur(t.billSec)}</strong></div>${R.seeAmount() ? h`<div><span>Amount:</span> <strong>${E.money(t.amounts, "0.00 " + CK.S().ws.currency)}</strong></div>` : ""}${R.seeCost() ? h`<div><span>Cost:</span> <strong>${E.money(t.costs, "0.00 " + CK.S().ws.currency)}</strong></div><div><span>Profit:</span> <strong>${E.money(t.profits, "0.00 " + CK.S().ws.currency)}</strong></div>` : ""}</div>`;
  };

  /* ---------------- summary ---------------- */
  var GROUP_OPTS = [["project", "Project"], ["client", "Client"], ["task", "Task"], ["tag", "Tag"], ["user", "User"], ["group", "Group"], ["date", "Date"], ["week", "Week"], ["month", "Month"], ["description", "Description"], ["billability", "Billability"]];
  function groupOpts(sel, allowNone, idx) {
    return TS.ui.options((allowNone ? [{ value: "", label: "None" }] : []).concat(GROUP_OPTS.map(function (g) { return { value: g[0], label: g[0] === "project" ? CK.word("project") : g[0] === "client" ? CK.word("client") : g[1] }; })), sel);
    void idx;
  }
  function chartSeries(rows, by) {
    var r = R.state();
    var days = D.range(r.applied.from, r.applied.to);
    var weekly = days.length > 62;
    var monthly = days.length > 400;
    var bucket = function (row) { var dt = D.date(row.e.start); return monthly ? dt.slice(0, 7) : weekly ? D.weekStart(dt, F.weekStart()) : dt; };
    var keys = monthly ? TS.uniq(days.map(function (x) { return x.slice(0, 7); })) : weekly ? TS.uniq(days.map(function (x) { return D.weekStart(x, F.weekStart()); })) : days;
    var labels = keys.map(function (k) { return monthly ? D.fmt(k + "-01", "MMM") : weekly ? D.fmt(k, "MMM D") : days.length > 14 ? D.fmt(k, "D") : D.fmt(k, "ddd D"); });
    function vals(filterFn) { return keys.map(function (k) { return CK.round2(TS.sum(rows.filter(function (x) { return bucket(x) === k && filterFn(x); }), function (x) { return x.c.sec; }) / 3600); }); }
    var series;
    if (by === "billability") series = [{ name: "Billable", color: "#03A9F4", values: vals(function (x) { return x.e.billable; }) }, { name: "Non-billable", color: "#b0bec5", values: vals(function (x) { return !x.e.billable; }) }];
    else {
      var top = E.group(rows, ["project"]);
      series = top.slice(0, 7).map(function (n) { return { name: n.label, color: n.color, values: vals(function (x) { return (x.e.projectId || E.NONE) === n.id; }) }; });
      if (top.length > 7) { var ids = top.slice(0, 7).map(function (n) { return n.id; }); series.push({ name: "Others", color: "#cfd8dc", values: vals(function (x) { return ids.indexOf(x.e.projectId || E.NONE) === -1; }) }); }
    }
    return { labels: labels, series: series };
  }
  function summaryRows(nodes, depth, r, out) {
    var showEst = r.showEstimate && CK.plan.has("estimates");
    nodes.forEach(function (n, i) {
      var key = depth + ":" + n.key + ":" + n.id + ":" + (n._p || "");
      var open = !r.closed[key];
      if (n.children) n.children.forEach(function (c) { c._p = (n._p || "") + "/" + n.id; });
      out.push({ n: n, depth: depth, key: key, open: open, leaf: !n.children });
      if (n.children && open) summaryRows(n.children, depth + 1, r, out);
      void i;
    });
    void showEst;
    return out;
  }
  function estimateCell(n) {
    if (n.key !== "project" || n.id === E.NONE) return "";
    var p = CK.proj(n.id);
    if (!p) return "";
    var e = C.projectStats(p).estimate;
    if (e.type === "none") return h`<span class="ck-muted">&mdash;</span>`;
    return h`<div class="ck-prog ${e.state === "over" ? "is-over" : e.state === "warn" ? "is-warn" : ""}"><div class="ck-prog-bar"><div style="width:${Math.min(100, e.pct)}%"></div></div><span class="ck-prog-t">${Math.round(e.pct)}%</span></div>`;
  }
  R.pages.summary = function () {
    var r = R.state();
    var rows = R.rows();
    var keys = r.group.filter(Boolean);
    var tree = E.group(rows, keys);
    var flat = summaryRows(tree, 0, r, []);
    var amt = R.seeAmount();
    var cost = R.seeCost();
    var est = r.showEstimate && CK.plan.has("estimates") && keys.indexOf("project") !== -1;
    var chart = chartSeries(rows, r.chartBy);
    var donut = tree.slice(0, 10).map(function (n, i) { return { label: n.label, value: n.sec, color: n.color || ["#03A9F4", "#4CAF50", "#FF9800", "#9C27B0", "#E91E63", "#607D8B", "#795548", "#00BCD4", "#8BC34A", "#F44336"][i % 10] }; });
    var tot = E.totals(rows);
    return h`${R.header("summary")}${R.bar("summary")}${R.totals(rows)}
      <div class="ck-card ck-pad"><div class="ck-row"><label class="ck-label-inline">Chart by <select class="ck-input ck-sm" data-chg="rep-chartby" aria-label="Chart by">${TS.ui.options([{ value: "project", label: CK.word("project") }, { value: "billability", label: "Billability" }], r.chartBy)}</select></label></div>
        <div class="ck-rep-charts">${rows.length ? h`<div class="ck-rep-bar">${TS.charts.bar({ labels: chart.labels, series: chart.series, stacked: true, width: 760, height: 220, format: function (v) { return TS.num(v, v % 1 ? 1 : 0) + "h"; }, title: "Time per day" })}</div><div class="ck-center">${TS.charts.donut({ items: donut, size: 170, center: F.durHM(tot.sec), sub: "total" })}</div>` : U.empty("list", "No results", "Try adjusting the filters to get some results.")}</div></div>
      <div class="ck-card"><div class="ck-filters"><label class="ck-label-inline">Group by
        <select class="ck-input ck-sm" data-chg="rep-group" data-i="0" aria-label="Group by level 1">${groupOpts(r.group[0], false)}</select>
        <select class="ck-input ck-sm" data-chg="rep-group" data-i="1" aria-label="Group by level 2">${groupOpts(r.group[1], true)}</select>
        <select class="ck-input ck-sm" data-chg="rep-group" data-i="2" aria-label="Group by level 3" ${r.group[1] ? "" : "disabled"}>${groupOpts(r.group[2], true)}</select></label><div class="ck-grow"></div>
        ${CK.plan.has("estimates") && keys.indexOf("project") !== -1 ? h`<label class="ck-label-inline"><span>Show estimate</span> <label class="ck-switch"><input type="checkbox" data-chg="rep-showest" ${r.showEstimate ? "checked" : ""} aria-label="Show estimate"><span class="ck-switch-track"></span></label></label>` : ""}
        ${CK.plan.has("costRates") && CK.perm.canSeeRates(R.viewer()) ? h`<label class="ck-label-inline"><span>Show cost</span> <label class="ck-switch"><input type="checkbox" data-chg="rep-showcost" ${r.showCost ? "checked" : ""} aria-label="Show cost"><span class="ck-switch-track"></span></label></label>` : ""}
        <button class="ck-btn ck-btn-ghost" data-act="rep-expand" data-v="1">Expand all</button><button class="ck-btn ck-btn-ghost" data-act="rep-expand" data-v="0">Collapse all</button></div>
      <table class="ck-table ck-sumtable"><thead><tr><th>${keys.map(function (k) { return E.KEYS[k].label; }).join(" / ").toUpperCase() || "GROUP"}</th><th class="ck-num">DURATION</th>${amt ? h`<th class="ck-num">AMOUNT</th>` : ""}${cost ? h`<th class="ck-num">COST</th><th class="ck-num">PROFIT</th>` : ""}${est ? h`<th>PROGRESS</th>` : ""}</tr></thead><tbody>
      ${flat.length ? flat.map(function (x) {
        var n = x.n;
        return h`<tr class="ck-sumrow depth-${x.depth}"><td style="padding-left:${14 + x.depth * 22}px">${x.leaf ? h`<span class="ck-sumleaf"></span>` : h`<button class="ck-iconbtn ck-tog" data-act="rep-tog" data-k="${x.key}" aria-expanded="${x.open}" aria-label="${x.open ? "Collapse" : "Expand"} ${n.label}">${CK.icon(x.open ? "chevD" : "chevR", 13)}</button>`}${n.color ? h`${U.dot(n.color, 9)} ` : ""}<span class="${x.depth === 0 ? "ck-bold" : ""}">${n.label}</span></td><td class="ck-num">${F.dur(n.sec)}</td>${amt ? h`<td class="ck-num">${E.money(n.amounts, "0.00")}</td>` : ""}${cost ? h`<td class="ck-num">${E.money(n.costs, "0.00")}</td><td class="ck-num">${E.money(n.profits, "0.00")}</td>` : ""}${est ? h`<td>${estimateCell(n)}</td>` : ""}</tr>`;
      }) : h`<tr><td colspan="6">${U.empty("list", "No results", "Try adjusting the filters to get some results.")}</td></tr>`}</tbody>
      ${flat.length ? h`<tfoot><tr><td><strong>Total</strong></td><td class="ck-num"><strong>${F.dur(tot.sec)}</strong></td>${amt ? h`<td class="ck-num"><strong>${E.money(tot.amounts, "0.00")}</strong></td>` : ""}${cost ? h`<td class="ck-num"><strong>${E.money(tot.costs, "0.00")}</strong></td><td class="ck-num"><strong>${E.money(tot.profits, "0.00")}</strong></td>` : ""}${est ? h`<td></td>` : ""}</tr></tfoot>` : ""}</table></div>`;
  };
  CK.chg["rep-chartby"] = function (el) { R.state().chartBy = el.value; CK.refresh(); };
  CK.chg["rep-group"] = function (el) {
    var r = R.state();
    var i = +el.getAttribute("data-i");
    r.group[i] = el.value;
    if (!r.group[0]) r.group[0] = "project";
    if (!r.group[1]) r.group[2] = "";
    CK.refresh();
  };
  CK.chg["rep-showest"] = function (el) { R.state().showEstimate = el.checked; CK.refresh(); };
  CK.chg["rep-showcost"] = function (el) { R.state().showCost = el.checked; CK.refresh(); };
  CK.act["rep-tog"] = function (el) { var r = R.state(); var k = el.getAttribute("data-k"); if (r.closed[k]) delete r.closed[k]; else r.closed[k] = true; CK.refresh(); };
  CK.act["rep-expand"] = function (el) {
    var r = R.state();
    if (el.getAttribute("data-v") === "1") r.closed = {};
    else {
      var keys = r.group.filter(Boolean);
      var tree = E.group(R.rows(), keys);
      var out = summaryRows(tree, 0, { closed: {}, showEstimate: false }, []);
      r.closed = {};
      out.forEach(function (x) { if (!x.leaf) r.closed[x.key] = true; });
    }
    CK.refresh();
  };

  /* ---------------- weekly ---------------- */
  R.pages.weekly = function () {
    var r = R.state();
    var rows = R.rows();
    var days = D.range(r.applied.from, r.applied.to);
    var byWeek = days.length > 14;
    var cols = byWeek ? TS.uniq(days.map(function (x) { return D.weekStart(x, F.weekStart()); })) : days;
    var colOf = function (row) { var dt = D.date(row.e.start); return byWeek ? D.weekStart(dt, F.weekStart()) : dt; };
    var key = r.weeklyBy === "project" ? "project" : "user";
    var sub = key === "user" ? "project" : "user";
    var tree = E.group(rows, [key, sub]);
    if (key === "user" && r.weeklyEmpty) {
      var seen = tree.map(function (n) { return n.id; });
      CK.perm.visibleUserIds(R.viewer()).forEach(function (id) {
        var u = CK.user(id);
        if (u && u.status === "ACTIVE" && seen.indexOf(id) === -1 && (!r.applied.userIds.length || r.applied.userIds.indexOf(id) !== -1)) tree.push({ id: id, key: "user", label: u.name, sec: 0, billSec: 0, amounts: {}, rows: [], children: [], count: 0 });
      });
    }
    var amount = r.weeklyShow === "amount";
    var amt = R.seeAmount();
    function cell(list, col) {
      var sub2 = list.filter(function (x) { return colOf(x) === col; });
      if (!sub2.length) return "";
      if (amount) { var t = E.totals(sub2); return E.money(t.amounts, ""); }
      return F.dur(TS.sum(sub2, function (x) { return x.c.sec; }));
    }
    function total(n) { return amount ? E.money(n.amounts, "") : F.dur(n.sec); }
    var tot = E.totals(rows);
    return h`${R.header("weekly")}${R.bar("weekly")}${R.totals(rows)}
      <div class="ck-card"><div class="ck-filters"><label class="ck-label-inline">Group by <select class="ck-input ck-sm" data-chg="rep-wby" aria-label="Weekly group by">${TS.ui.options([{ value: "user", label: "User" }, { value: "project", label: CK.word("project") }], r.weeklyBy)}</select></label>
        <div class="ck-seg" role="group" aria-label="Show"><button class="ck-seg-b ${!amount ? "is-on" : ""}" data-act="rep-wshow" data-v="time">Show time</button><button class="ck-seg-b ${amount ? "is-on" : ""}" data-act="rep-wshow" data-v="amount" ${amt ? "" : "disabled"}>Show amount</button></div>
        ${key === "user" ? h`<label class="ck-check"><input type="checkbox" data-chg="rep-wempty" ${r.weeklyEmpty ? "checked" : ""}><span>Show users without time</span></label>` : ""}</div>
      <div class="ck-tablescroll"><table class="ck-table ck-weekly"><thead><tr><th>${key === "user" ? "USER" : CK.word("project").toUpperCase()}</th>${cols.map(function (c) { return h`<th class="ck-num ${!byWeek && D.isWeekend(c) ? "is-wkend" : ""}">${byWeek ? "Wk " + D.fmt(c, "MMM D") : D.fmt(c, "ddd D")}</th>`; })}<th class="ck-num">TOTAL</th></tr></thead><tbody>
      ${tree.length ? tree.map(function (n) {
        var k = "w:" + n.id;
        var open = !!r.open[k];
        return h`<tr class="ck-sumrow depth-0"><td><button class="ck-iconbtn ck-tog" data-act="rep-wtog" data-k="${k}" aria-expanded="${open}" aria-label="${open ? "Collapse" : "Expand"} ${n.label}">${CK.icon(open ? "chevD" : "chevR", 13)}</button><span class="ck-bold">${n.label}</span></td>${cols.map(function (c) { return h`<td class="ck-num">${cell(n.rows, c)}</td>`; })}<td class="ck-num ck-bold">${total(n)}</td></tr>
          ${open ? (n.children || []).map(function (c) { return h`<tr class="ck-sumrow depth-1"><td style="padding-left:42px">${c.color ? h`${U.dot(c.color, 9)} ` : ""}${c.label}</td>${cols.map(function (cc) { return h`<td class="ck-num">${cell(c.rows, cc)}</td>`; })}<td class="ck-num">${total(c)}</td></tr>`; }) : ""}`;
      }) : h`<tr><td colspan="${cols.length + 2}">${U.empty("list", "No results", "Try adjusting the filters to get some results.")}</td></tr>`}</tbody>
      ${tree.length ? h`<tfoot><tr><td><strong>Total</strong></td>${cols.map(function (c) { return h`<td class="ck-num"><strong>${cell(rows, c)}</strong></td>`; })}<td class="ck-num"><strong>${total(tot)}</strong></td></tr></tfoot>` : ""}</table></div></div>`;
  };
  CK.chg["rep-wby"] = function (el) { R.state().weeklyBy = el.value; CK.refresh(); };
  CK.act["rep-wshow"] = function (el) { R.state().weeklyShow = el.getAttribute("data-v"); CK.refresh(); };
  CK.chg["rep-wempty"] = function (el) { R.state().weeklyEmpty = el.checked; CK.refresh(); };
  CK.act["rep-wtog"] = function (el) { var r = R.state(); var k = el.getAttribute("data-k"); r.open[k] = !r.open[k]; CK.refresh(); };

  /* ---------------- exports ---------------- */
  function dstr(d) { return d.slice(5, 7) + "/" + d.slice(8, 10) + "/" + d.slice(0, 4); }
  function tstr(t) { var hm = D.hm(t.slice(11, 16)); var h12 = Math.floor(hm / 60) % 12 || 12; return CK.pad(h12) + ":" + t.slice(14, 16) + ":00 " + (hm >= 720 ? "PM" : "AM"); }
  R.dec = function (sec) { return CK.round2(sec / 3600).toFixed(2); };
  R.dataset = function (kind) {
    var r = R.state();
    var cur = CK.S().ws.currency;
    var amt = R.seeAmount();
    var cost = R.seeCost();
    var rows = R.rows();
    var name = "Clockify_Time_Report_" + { summary: "Summary", detail: "Detailed", weekly: "Weekly" }[kind] + "_" + dstr(r.applied.from).replace(/\//g, "-") + "-" + dstr(r.applied.to).replace(/\//g, "-");
    var headers = [];
    var out = [];
    if (kind === "summary") {
      var keys = r.group.filter(Boolean);
      headers = keys.map(function (k) { return E.KEYS[k].label; }).concat(["Time (h)", "Time (decimal)"]).concat(amt ? ["Amount (" + cur + ")"] : []).concat(cost ? ["Cost (" + cur + ")", "Profit (" + cur + ")"] : []);
      (function walk(nodes, path) {
        nodes.forEach(function (n) {
          var p = path.concat([n.label]);
          if (n.children) walk(n.children, p);
          else out.push(p.concat([F.durHM(n.sec), R.dec(n.sec)]).concat(amt ? [sumMap(n.amounts)] : []).concat(cost ? [sumMap(n.costs), sumMap(n.profits)] : []));
        });
      })(E.group(rows, keys), []);
    } else if (kind === "detail") {
      headers = ["Project", "Client", "Description", "Task", "User", "Group", "Email", "Tags", "Billable", "Start Date", "Start Time", "End Date", "End Time", "Duration (h)", "Duration (decimal)"];
      if (amt) headers.push("Billable Rate (" + cur + ")", "Billable Amount (" + cur + ")");
      if (cost) headers.push("Cost Rate (" + cur + ")", "Cost Amount (" + cur + ")", "Profit (" + cur + ")");
      headers.push("Date of creation", "Date of approval submission", "Time of approval submission", "Date of approval processing", "Time of approval processing", "Approval processed by", "Approval status");
      rows.slice().sort(function (a, b) { return a.e.start < b.e.start ? -1 : 1; }).forEach(function (x) {
        var e = x.e;
        var p = CK.proj(e.projectId);
        var cl = p ? CK.client(p.clientId) : null;
        var t = e.taskId ? CK.task(e.taskId) : null;
        var u = CK.user(e.userId);
        var gs = CK.S().groups.filter(function (g) { return g.memberIds.indexOf(e.userId) !== -1; }).map(function (g) { return g.name; }).join(", ");
        var req = C.requestFor(e.userId, D.date(e.start));
        var proc = req && req.state !== "PENDING" ? req : null;
        var row = [p ? p.name : "", cl ? cl.name : "", e.note || "", t ? t.name : "", u ? u.name : "", gs, u ? u.email : "", (e.tags || []).map(function (id) { var tg = CK.tag(id); return tg ? tg.name : ""; }).join(", "), e.billable ? "Yes" : "No", dstr(D.date(e.start)), tstr(e.start), dstr(D.date(e.end)), tstr(e.end), F.durHM(x.c.sec), R.dec(x.c.sec)];
        if (amt) row.push(x.c.rate == null ? "" : x.c.rate.toFixed(2), x.c.amount == null ? "" : x.c.amount.toFixed(2));
        if (cost) row.push(CK.round2(C.costRateFor(e)).toFixed(2), x.c.cost.toFixed(2), x.c.profit.toFixed(2));
        row.push(dstr(D.date(e.createdAt || e.start)), req ? dstr(D.date(req.submittedAt)) : "", req ? tstr(req.submittedAt) : "", proc ? dstr(D.date(proc.updatedAt)) : "", proc ? tstr(proc.updatedAt) : "", proc ? CK.userName(proc.updatedBy) : "", req ? ({ PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected", WITHDRAWN_SUBMISSION: "Withdrawn", WITHDRAWN_APPROVAL: "Withdrawn" })[req.state] : "");
        out.push(row);
      });
    } else {
      var days = D.range(r.applied.from, r.applied.to);
      var byWeek = days.length > 14;
      var cols = byWeek ? TS.uniq(days.map(function (x) { return D.weekStart(x, F.weekStart()); })) : days;
      var key = r.weeklyBy === "project" ? "project" : "user";
      headers = [key === "user" ? "User" : "Project"].concat(cols.map(function (c) { return byWeek ? "Week of " + dstr(c) : dstr(c); })).concat(["Total (h)"]);
      E.group(rows, [key]).forEach(function (n) {
        out.push([n.label].concat(cols.map(function (c) {
          var sec = TS.sum(n.rows.filter(function (x) { var dt = D.date(x.e.start); return (byWeek ? D.weekStart(dt, F.weekStart()) : dt) === c; }), function (x) { return x.c.sec; });
          return sec ? F.durHM(sec) : "";
        })).concat([F.durHM(n.sec)]));
      });
    }
    return { name: name, headers: headers, rows: out, title: { summary: "Summary report", detail: "Detailed report", weekly: "Weekly report" }[kind] + " " + F.date(r.applied.from) + " - " + F.date(r.applied.to) };
  };
  function sumMap(m) { return CK.round2(TS.sum(Object.keys(m || {}), function (k) { return m[k]; })).toFixed(2); }
  /** Download a dataset as pdf/csv/xlsx. opts: {title, footer, cols[], logo}. Returns false when plan blocks it. */
  R.exportData = function (ds, fmt, opts) {
    var o = opts || {};
    if ((fmt === "csv" || fmt === "xlsx") && !CK.plan.has("export")) { CK.plan.upsell("export"); return false; }
    var idx = ds.headers.map(function (x, i) { return i; }).filter(function (i) { return !o.cols || o.cols.indexOf(i) !== -1; });
    var headers = idx.map(function (i) { return ds.headers[i]; });
    var rows = ds.rows.map(function (row) { return idx.map(function (i) { return row[i]; }); });
    if (fmt === "pdf") {
      var capped = rows.length > 3000;
      var pre = [o.title || ds.title];
      if (capped) pre.push("Showing the first 3000 of " + rows.length + " rows.");
      CK.file.pdf(ds.name + ".pdf", o.title || ds.title, headers, rows.slice(0, 3000), { pre: pre, post: o.footer ? ["", o.footer] : [], footer: o.logo ? "Northwind Labs - generated by Clockify (mock-up)" : "Generated by Clockify (mock-up)" });
      U.toast("PDF exported" + (capped ? " (first 3000 rows)" : ""));
    } else if (fmt === "csv") {
      CK.file.csv(ds.name + ".csv", headers, rows);
      U.toast("CSV exported");
    } else {
      CK.file.xlsx(ds.name + ".xlsx", headers, rows, "Report");
      U.toast("Excel file exported");
    }
    return true;
  };
  CK.act["rep-export-menu"] = function (el) {
    var kind = el.getAttribute("data-kind");
    var get = function () { return R.exportGet ? R.exportGet(kind) : R.dataset(kind); };
    var paid = CK.plan.has("export");
    function pdfPreview() {
      var ds = get();
      var lines = CK.file.tableLines ? CK.file.tableLines(ds.headers, ds.rows.slice(0, 12)) : ds.rows.slice(0, 12).map(function (r) { return r.join(" · "); });
      U.modal({
        title: "PDF preview (sample)",
        size: "lg",
        body: h`<p class="ck-muted">Durations use h:mm in the export (first 12 rows).</p><pre class="ck-pdfprev">${lines.join("\n")}</pre>`,
        actions: [{ label: "CLOSE" }, { label: "DOWNLOAD PDF", primary: true, onClick: function () { R.exportData(ds, "pdf"); } }],
      });
    }
    TS.ui.menu(el, [
      { label: "Preview PDF", onClick: pdfPreview },
      { label: "Save as PDF", onClick: function () { R.exportData(get(), "pdf"); } },
      { label: "Save as CSV" + (paid ? "" : " (Basic)"), onClick: function () { R.exportData(get(), "csv"); } },
      { label: "Save as Excel" + (paid ? "" : " (Basic)"), onClick: function () { R.exportData(get(), "xlsx"); } },
      { divider: true },
      { label: "Customize export...", onClick: function () { customize(get()); } },
      { label: "Quick export (PDF)", onClick: function () { R.exportData(get(), "pdf"); } },
    ], {});
  };
  function customize(ds) {
    U.modal({
      title: "Customize export", size: "md",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="ce-t">Report title</label><input id="ce-t" class="ck-input" name="title" value="${ds.title}" maxlength="250"></div>
        <div class="ck-field"><label class="ck-label">Columns</label><div class="ck-checklist">${ds.headers.map(function (x, i) { return h`<label class="ck-check ck-block"><input type="checkbox" name="cols" value="${i}" checked><span>${x}</span></label>`; })}</div></div>
        <div class="ck-field"><label class="ck-label" for="ce-n">Notes (footer)</label><textarea id="ce-n" class="ck-input" name="notes" rows="2" maxlength="500" placeholder="Shown at the bottom of the PDF"></textarea></div>
        <label class="ck-check"><input type="checkbox" name="logo" checked><span>Include workspace logo</span></label>
        <div class="ck-field ck-mt"><label class="ck-label" for="ce-f">Format</label><select id="ce-f" class="ck-input" name="fmt"><option value="pdf">PDF</option><option value="csv">CSV</option><option value="xlsx">Excel</option></select></div><div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "EXPORT", primary: true, id: "export-go", onClick: function (hd, v) {
        var cols = [].concat(v.cols === false || v.cols == null ? [] : v.cols).map(Number);
        if (!cols.length) { hd.el.querySelector("[data-err]").textContent = "Choose at least one column."; return false; }
        return R.exportData(ds, v.fmt, { title: v.title, cols: cols, footer: v.notes, logo: !!v.logo }) !== false;
      } }],
    });
  }

  /* ---------------- share ---------------- */
  CK.act["rep-share"] = function (el) {
    var kind = el.getAttribute("data-kind");
    if (!CK.plan.has("shareReports")) return CK.plan.upsell("shareReports");
    var s = CK.S();
    var r = R.state();
    var users = s.users.filter(function (u) { return u.status === "ACTIVE" && u.id !== CK.me().id; });
    U.modal({
      title: "Share report", size: "md",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="sh-n">Name <span class="ck-req">*</span></label><input id="sh-n" class="ck-input" name="name" maxlength="250" placeholder="e.g. Monthly summary for the client" autofocus></div>
        <div class="ck-field"><label class="ck-label">Visibility</label><label class="ck-check ck-block"><input type="radio" name="vis" value="public" checked><span>Public link (anyone with the link)</span></label><label class="ck-check ck-block"><input type="radio" name="vis" value="private"><span>Private (specific users)</span></label>
          <div class="ck-checklist ck-mt" id="sh-users" hidden>${users.map(function (u) { return h`<label class="ck-check ck-block"><input type="checkbox" name="su" value="${u.id}"><span>${u.name}</span></label>`; })}</div></div>
        <label class="ck-check ck-block"><input type="checkbox" name="lock"><span>Lock dates (viewers cannot change the range)</span></label>
        <div class="ck-field ck-mt"><label class="ck-label" for="sh-o">Always open as</label><select id="sh-o" class="ck-input" name="openAs">${TS.ui.options([{ value: kind, label: "As saved (" + kind + ")" }, { value: "summary", label: "Summary" }, { value: "detail", label: "Detailed" }, { value: "weekly", label: "Weekly" }].filter(function (o, i, a) { return a.findIndex(function (x) { return x.value === o.value; }) === i; }), kind)}</select></div>
        <div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "CREATE LINK", primary: true, id: "create-link", onClick: function (hd, v) {
        var name = String(v.name || "").trim();
        var err = hd.el.querySelector("[data-err]");
        if (!name) { err.textContent = "Enter a name for the shared report."; return false; }
        var ids = [].concat(v.su === false || v.su == null ? [] : v.su);
        if (v.vis === "private" && !ids.length) { err.textContent = "Choose at least one user for a private report."; return false; }
        var sh = { id: CK.id("sh"), name: name, type: kind, visibility: v.vis, userIds: v.vis === "private" ? ids : [], range: { from: r.applied.from, to: r.applied.to, preset: r.range.preset }, lockDates: !!v.lock, openAs: v.openAs, groupBy: r.group.filter(Boolean), filters: {}, snap: TS.clone(r.applied), rounding: TS.clone(r.rounding), weeklyBy: r.weeklyBy, createdBy: CK.me().id, createdAt: CK.now(), token: Math.random().toString(36).slice(2, 10) };
        CK.commit(function (st) { st.shared.unshift(sh); CK.audit("Workspace settings", "Shared report", name); });
        hd.close();
        U.modal({ title: "Report shared", size: "sm", body: h`<p>Your link is ready.</p><div class="ck-row"><input class="ck-input ck-grow" readonly value="https://clockify.example/shared/${sh.token}" aria-label="Shared link"><button class="ck-btn" data-act="copy-text" data-t="https://clockify.example/shared/${sh.token}">COPY</button></div><p class="ck-muted ck-small ck-mt">It always reflects your permissions, time zone and week start. Manage it on the Shared tab.</p>`, actions: [{ label: "OPEN SHARED TAB", primary: true, onClick: function () { TS.route.go("/reports/shared"); } }, { label: "CLOSE" }] });
        return false;
      } }],
      onOpen: function (hd) {
        hd.el.addEventListener("change", function (e) { if (e.target.name === "vis") hd.el.querySelector("#sh-users").hidden = e.target.value !== "private"; });
      },
    });
  };
  CK.act["copy-text"] = function (el) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(el.getAttribute("data-t")).catch(function () {});
    U.toast("Link copied");
  };

  /* ---------------- view ---------------- */
  CK.views.reports = {
    render: function (route) {
      var me = CK.me();
      var kind = route.parts[1] || "summary";
      var r = R.state();
      if (kind !== "shared" || !route.parts[2]) r.sharedViewer = null;
      if (CK.perm.isRegular(me) && CK.S().ws.settings.permissions.regularSees === "own" && false) return U.noAccess();
      var feat = { attendance: "attendance", assignments: "assignments", timeoff: "timeoff", expense: "expenses" }[kind];
      if (feat && !CK.plan.has(feat)) return U.upsellPage(feat, { attendance: "See start, end, breaks, overtime and undertime per person.", assignments: "Compare scheduled hours, amounts and profit with what was tracked.", timeoff: "Balances and requests for every policy.", expense: "Filter, group and export every expense." }[kind]);
      if (kind === "assignments" && !CK.perm.can("assignments", me) && !CK.perm.isAdmin(me)) return U.noAccess("Only admins can open the Assignments report.");
      if (["attendance", "assignments"].indexOf(kind) !== -1 && CK.perm.isRegular(me)) return U.noAccess("Only admins and managers can open this report.");
      var page = R.pages[kind];
      if (!page) return U.noAccess("This report does not exist.");
      return page(route);
    },
  };
})();
