/* QuickBooks Time mock-up: Reports (catalogue, filters, Payroll report with drill-down, itemized pies, exceptions, exports, audit). */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, esc = TS.esc, C = QB.calc, R = QB.rep;
  var CATALOG = [];
  R.groups = ["Top reports", "Payroll", "Logging and auditing", "Exports", "Tracking", "Exceptions", "Add-ons", "QuickBooks Online"];

  /* A report: {id, group, name, desc, need(u), extra:[fields], run(f, u) -> {cols:[{l,t}], rows, foot, html, note}} */
  function def(o) { CATALOG.push(o); }
  R.catalog = function () { return CATALOG; };
  R.byId = function (id) { return TS.byId(CATALOG, id); };
  R.canRun = function (rep, u) { return rep.need ? !!rep.need(u) : QB.scope(u, "reports") !== "none"; };
  R.visible = function (u) { return CATALOG.filter(function (r) { return R.canRun(r, u); }); };

  QB.view("reports", { title: "Reports", can: function (u) { return QB.hasWeb(u) && (QB.scope(u, "reports") !== "none" || QB.canInvoice(u) || QB.scope(u, "approve") !== "none"); }, render: function (r) {
    var u = QB.me();
    if (r.parts[0] === "invoices") return QB.inv ? QB.inv.page() : "";
    if (r.parts[0]) { var rep = R.byId(r.parts[0]); if (rep && R.canRun(rep, u)) return runPage(rep, u); return QB.emptyState("chart", "Report not available", "You don't have permission to run that report.", QB.btn("All reports", "rpBack")); }
    return catalogPage(u);
  } });
  QB.act("rpBack", function () { QB.go("/reports"); });
  QB.act("rpOpen", function (el) { var id = el.getAttribute("data-id"); if (id === "approvals") QB.go("/approvals"); else QB.go("/reports/" + id); });

  function catalogPage(u) {
    var q = (QB.ui_("rp:q", "") || "").toLowerCase(), fav = QB.ui_("rp:fav", []);
    var list = R.visible(u).filter(function (r) { return !q || (r.name + " " + r.desc + " " + r.group).toLowerCase().indexOf(q) !== -1; });
    var tabs = [{ id: "reports", label: "Reports" }]; if (QB.canInvoice(u) && QB.inv && QB.inv.enabled()) tabs.push({ id: "invoices", label: "Invoices" });
    var sec = function (title, items) { return items.length ? h`<section class="qb-card"><header class="qb-card-h"><h2>${title}</h2></header><div class="qb-card-b qb-replist">${items.map(function (r) { return h`<div class="qb-reprow"><button type="button" class="qb-star ${fav.indexOf(r.id) !== -1 ? "is-on" : ""}" data-act="rpFav" data-id="${r.id}" aria-label="${fav.indexOf(r.id) !== -1 ? "Remove from" : "Add to"} favourites: ${r.name}" aria-pressed="${fav.indexOf(r.id) !== -1}">${QB.icon("star", 16)}</button><div><button type="button" class="qb-link-btn" data-act="rpOpen" data-id="${r.id}">${r.name}</button><div class="qb-sub">${r.desc}</div></div></div>`; })}</div></section>` : ""; };
    var favs = list.filter(function (r) { return fav.indexOf(r.id) !== -1; });
    return h`${QB.pageHead("Reports", "", "Run, print and download reports for the people you can see.")}${tabs.length > 1 ? h`<p><a class="qb-link" href="#/reports/invoices" data-act="go" data-path="/reports/invoices">Go to invoices</a></p>` : ""}<div class="qb-toolbar"><span class="qb-search">${QB.icon("search", 14)}<input class="qb-inp qb-inp-sm" type="search" placeholder="Search reports" aria-label="Search reports" data-fk="rp-q" data-inp="rpQ" value="${QB.ui_("rp:q", "")}"></span></div>${sec("Favorites", favs)}${R.groups.map(function (g) { return sec(g, list.filter(function (r) { return r.group === g; })); })}${list.length ? "" : QB.emptyState("search", "No reports match", "Try a different search.")}`;
  }
  QB.inph("rpQ", function (el) { QB.setUi("rp:q", el.value); QB.requestRender(); });
  QB.act("rpFav", function (el) { var id = el.getAttribute("data-id"), f = QB.ui_("rp:fav", []).slice(), i = f.indexOf(id); if (i === -1) f.push(id); else f.splice(i, 1); QB.setUi("rp:fav", f); QB.render(); });

  /* ---------------- filters and helpers ---------------- */
  function filters(rep) {
    var rg = QB.rangeGet("rp", "lastpp");
    var f = { from: rg.from, to: rg.to, group: QB.ui_("rp:group", "all"), user: QB.ui_("rp:user", "all"), fmt: QB.ui_("rp:fmt", QB.hoursMode() === "dec" ? "dec" : "hm"), x: {} };
    (rep.extra || []).forEach(function (e) { f.x[e.k] = QB.ui_("rp:x:" + rep.id + ":" + e.k, e.def); });
    return f;
  }
  R.users = function (f, u) {
    return QB.visibleUsers(u, "reports").filter(function (x) { return (f.group === "all" || x.group === f.group) && (f.user === "all" || x.id === f.user); });
  };
  var H = function (m, f) { return QB.fmt.hours(m, f.fmt === "dec" ? "dec" : "hm"); };
  function hrsTotals(uid, f) { return C.hours(uid, f.from, f.to).totals; }
  function work(t) { return !QB.ts.isBreak(t); }
  function cust(jid) { var c = QB.customerOf(jid); return c ? c.name : ""; }
  function tsFor(f, u, filt) { return R.users(f, u).reduce(function (a, x) { return a.concat(QB.ts.inRange(x.id, f.from, f.to).filter(function (t) { return work(t) && (!filt || filt(t)); })); }, []).sort(function (a, b) { return (a.date + (a.start || "")) < (b.date + (b.start || "")) ? -1 : 1; }); }

  /* ---------------- run page ---------------- */
  function runPage(rep, u) {
    var f = filters(rep), s = QB.st();
    var groups = [{ value: "all", label: "All groups" }].concat(QB.st().groups.filter(function (g) { return QB.scope(u, "reports") === "all" || QB.managedGroups(u.id).some(function (m) { return m.id === g.id; }); }).map(function (g) { return { value: g.id, label: g.name }; }));
    var people = [{ value: "all", label: "All team members" }].concat(QB.visibleUsers(u, "reports").map(function (x) { return { value: x.id, label: x.name }; }));
    var out; try { out = rep.run(f, u) || {}; } catch (e) { console.error("[QBT] report failed", e); out = { note: "This report couldn't be built." }; }
    var extra = (rep.extra || []).map(function (e) { return h`<label class="qb-inlinefield"><span>${e.label}</span>${e.type === "select" ? QB.sel(e.options, f.x[e.k], { chg: "rpX", key: e.k, rid: rep.id }, "qb-sel-sm") : h`<input class="qb-inp qb-inp-sm" type="${e.type || "text"}" value="${f.x[e.k]}" min="${e.min != null ? e.min : ""}" data-fk="rpx-${e.k}" data-chg="rpX" data-key="${e.k}" data-rid="${rep.id}" aria-label="${e.label}">`}</label>`; });
    var bar = h`<div class="qb-card"><div class="qb-card-b qb-filterbar"><div class="qb-filterrow">${rep.noRange ? "" : QB.rangeCtl("rp", "lastpp")}${rep.noPeople ? "" : h`${QB.sel(groups, f.group, { chg: "rpF", key: "group" }, "qb-sel-sm")}${QB.sel(people, f.user, { chg: "rpF", key: "user" }, "qb-sel-sm")}`}${rep.hours ? h`<label class="qb-inlinefield"><span>Show hour totals in</span>${QB.sel([{ value: "dec", label: "Decimal" }, { value: "hm", label: "HH:MM" }], f.fmt, { chg: "rpF", key: "fmt" }, "qb-sel-sm")}</label>` : ""}${extra}${QB.btn("Run report", "rpRun", {}, { kind: "primary" })}</div></div></div>`;
    var cols = out.cols || [];
    var exportsOn = !!(out.rows && out.rows.length) || !!out.exportRows;
    var acts = h`${QB.btn("Download", "rpDl", { id: rep.id }, { icon: "download", caret: true, cls: "" })}${QB.btn("Open as PDF", "rpPdf", { id: rep.id }, { icon: "file" })}${QB.btn("", "rpPrint", { id: rep.id }, { icon: "printer", title: "Print" })}`;
    var table = out.html ? out.html : out.rows ? (out.rows.length ? h`<div class="qb-tablewrap"><table class="qb-table"><thead><tr>${cols.map(function (c) { return h`<th class="${c.t && c.t !== "s" ? "num" : ""}">${c.l}</th>`; })}</tr></thead><tbody>${out.rows.map(function (r) { return h`<tr class="${r._cls || ""}">${cols.map(function (c, i) { return cell(c, r[i], f); })}</tr>`; })}</tbody>${out.foot ? h`<tfoot><tr>${cols.map(function (c, i) { return cell(c, out.foot[i], f); })}</tr></tfoot>` : ""}</table></div>` : QB.emptyState("chart", out.emptyTitle || "Nothing to report", out.empty || "No data matches these filters.")) : "";
    return h`<p><a href="#/reports" class="qb-link" data-act="rpBack">\u2190 All reports</a></p>${QB.pageHead(rep.name, exportsOn ? acts : "", rep.desc)}${bar}${out.note ? QB.alertBox(out.tone || "info", out.note) : ""}${out.kpis || ""}${table}${out.after || ""}`;
  }
  function cell(c, v, f) {
    var t = c.t || "s";
    if (v == null || v === "") return h`<td></td>`;
    if (t === "h") return h`<td class="num ${c.cls ? c.cls(v) : ""}">${H(v, f)}</td>`;
    if (t === "$") return h`<td class="num">${QB.fmt.money(v)}</td>`;
    if (t === "n") return h`<td class="num">${v}</td>`;
    if (t === "d") return h`<td>${QB.fmt.date(v)}</td>`;
    return h`<td>${v}</td>`;
  }
  QB.act("rpRun", function () { QB.render(); QB.toast("Report updated."); });
  QB.chgh("rpF", function (el) { QB.setUi("rp:" + el.getAttribute("data-key"), el.value); QB.render(); });
  QB.chgh("rpX", function (el) { QB.setUi("rp:x:" + el.getAttribute("data-rid") + ":" + el.getAttribute("data-key"), el.type === "number" ? Number(el.value) : el.value); QB.render(); });

  /* ---------------- exports ---------------- */
  function exportData(rep) {
    var u = QB.me(), f = filters(rep), out = rep.run(f, u) || {};
    if (out.exportRows) return { head: out.exportHead, rows: out.exportRows, title: rep.name };
    var cols = out.cols || [];
    function cv(c, v) { return c.t === "h" ? (f.fmt === "dec" ? (v / 60).toFixed(2) : TS.dur.hm(v)) : c.t === "$" ? Number(v).toFixed(2) : v == null ? "" : v; }
    var rows = (out.rows || []).map(function (r) { return cols.map(function (c, i) { return cv(c, r[i]); }); });
    if (out.foot) rows.push(cols.map(function (c, i) { return cv(c, out.foot[i]); }));
    return { head: cols.map(function (c) { return c.l; }), rows: rows, title: rep.name, f: f };
  }
  QB.act("rpDl", function (el) {
    var rep = R.byId(el.getAttribute("data-id"));
    QB.menuAt(el, [{ label: "CSV", onClick: function () { var d = exportData(rep); QB.csvDownload(slug(rep.name) + ".csv", d.head, d.rows); } }, { label: "Excel (.xls)", onClick: function () { var d = exportData(rep); QB.xlsDownload(slug(rep.name) + ".xls", [{ name: rep.name, headers: d.head, rows: d.rows }]); } }]);
  });
  function slug(n) { return n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function pdf(rep) { var d = exportData(rep), f = filters(rep); QB.printPreview(rep.name, h`<table class="qb-table"><thead><tr>${d.head.map(function (c) { return h`<th>${c}</th>`; })}</tr></thead><tbody>${d.rows.map(function (r) { return h`<tr>${r.map(function (c) { return h`<td>${c}</td>`; })}</tr>`; })}</tbody></table>`, rep.noRange ? "" : QB.fmt.range(f.from, f.to)); }
  QB.act("rpPdf", function (el) { pdf(R.byId(el.getAttribute("data-id"))); });
  QB.act("rpPrint", function (el) { pdf(R.byId(el.getAttribute("data-id"))); });
  R.exportData = exportData;

  /* ---------------- Payroll report (expandable) ---------------- */
  def({ id: "payroll", group: "Top reports", name: "Payroll report", desc: "Hours by team member with regular, overtime and time off. Expand a row for daily detail.", hours: true, run: function (f, u) {
    var s = QB.st(), users = R.users(f, u), pre = s.settings.payroll.usePRE && QB.addon("payRateEngine");
    var exp = QB.ui_("rp:exp", []), tot = { regular: 0, ot: 0, dt: 0, pto: 0, total: 0, buckets: {} };
    var keys = {}; if (pre) users.forEach(function (x) { Object.keys(hrsTotals(x.id, f).buckets).forEach(function (k) { keys[k] = 1; }); });
    var bk = Object.keys(keys).sort();
    var body = users.map(function (x) {
      var t = hrsTotals(x.id, f), open = exp.indexOf(x.id) !== -1 || exp.indexOf("*") !== -1;
      tot.regular += t.regular; tot.ot += t.ot; tot.dt += t.dt; tot.pto += t.pto; tot.total += t.total; Object.keys(t.buckets).forEach(function (k) { tot.buckets[k] = (tot.buckets[k] || 0) + t.buckets[k]; });
      var main = h`<tr class="qb-prow"><td><button type="button" class="qb-expander" data-act="rpExp" data-id="${x.id}" aria-expanded="${open}" aria-label="${open ? "Collapse" : "Expand"} ${x.name}">${open ? "\u2212" : "+"}</button> <strong>${x.name}</strong></td><td class="num">${H(t.regular, f)}</td>${pre ? bk.map(function (k) { return h`<td class="num qb-red">${t.buckets[k] ? H(t.buckets[k], f) : ""}</td>`; }) : h`<td class="num ${t.ot ? "qb-red" : ""}">${H(t.ot, f)}</td><td class="num ${t.dt ? "qb-red" : ""}">${H(t.dt, f)}</td>`}<td class="num qb-pto">${t.pto ? H(t.pto, f) : H(0, f)}</td><td class="num"><strong>${H(t.total, f)}</strong></td></tr>`;
      if (!open) return main;
      var days = C.hours(x.id, f.from, f.to).days;
      var det = Object.keys(days).sort().filter(function (d) { return days[d].work || days[d].pto; }).map(function (d) {
        var dd = days[d], tsl = QB.ts.inRange(x.id, d, d).filter(work);
        return h`<tr class="qb-drow"><td class="qb-dind">${QB.fmt.day(d)}${tsl.map(function (t) { return h` <button type="button" class="qb-ibtn" data-act="rpEditTs" data-id="${t.id}" title="Edit timesheet ${t.id}" aria-label="Edit timesheet on ${QB.fmt.day(d)}">${QB.icon("edit", 13)}</button>`; })}</td><td class="num">${H(dd.regular, f)}</td>${pre ? bk.map(function (k) { return h`<td class="num qb-red">${dd.buckets[k] ? H(dd.buckets[k], f) : ""}</td>`; }) : h`<td class="num ${dd.ot ? "qb-red" : ""}">${dd.ot ? H(dd.ot, f) : ""}</td><td class="num ${dd.dt ? "qb-red" : ""}">${dd.dt ? H(dd.dt, f) : ""}</td>`}<td class="num qb-pto">${dd.pto ? H(dd.pto, f) : ""}</td><td class="num">${H(dd.work + dd.pto, f)}</td></tr>`;
      });
      var add = QB.canActOn(u, "manage", x.id) ? h`<tr class="qb-drow"><td colspan="${pre ? bk.length + 4 : 6}" class="qb-dind"><button type="button" class="qb-link-btn" data-act="rpAddTs" data-user="${x.id}">+ Add timesheet</button></td></tr>` : "";
      return h`${main}${det}${add}`;
    });
    var unapproved = users.some(function (x) { return QB.ts.inRange(x.id, f.from, f.to).some(function (t) { return QB.ts.status(t) !== "Approved" && QB.ts.status(t) !== "Exported"; }); });
    var head = h`<thead><tr><th>Team member</th><th class="num">Regular</th>${pre ? bk.map(function (k) { return h`<th class="num">${C.bucketLabel(k)}</th>`; }) : h`<th class="num">Overtime</th><th class="num">Double time</th>`}<th class="num">Time off</th><th class="num">Total</th></tr></thead>`;
    var foot = h`<tfoot><tr><td>Total (${users.length})</td><td class="num">${H(tot.regular, f)}</td>${pre ? bk.map(function (k) { return h`<td class="num">${H(tot.buckets[k] || 0, f)}</td>`; }) : h`<td class="num">${H(tot.ot, f)}</td><td class="num">${H(tot.dt, f)}</td>`}<td class="num">${H(tot.pto, f)}</td><td class="num">${H(tot.total, f)}</td></tr></tfoot>`;
    return { note: unapproved ? "Some time in this range isn't approved yet. Approve it before you run payroll." : "", tone: "warn", exportHead: ["Employee", "Payroll ID", "Group", "Start Date", "End Date", "Regular", "Overtime", "Double Time", "PTO", "Total"],
      exportRows: users.map(function (x) { var t = hrsTotals(x.id, f), g = TS.byId(s.groups, x.group); return [x.name, x.payrollId, g ? g.name : "", f.from, f.to, (t.regular / 60).toFixed(2), (t.ot / 60).toFixed(2), (t.dt / 60).toFixed(2), (t.pto / 60).toFixed(2), (t.total / 60).toFixed(2)]; }),
      html: h`<div class="qb-toolbar">${QB.btn("Expand all", "rpExpAll", {})}${QB.btn("Collapse all", "rpColAll", {})}</div><div class="qb-tablewrap"><table class="qb-table qb-ptable">${head}<tbody>${body}</tbody>${foot}</table></div>` };
  } });
  QB.act("rpExp", function (el) { var id = el.getAttribute("data-id"), e = QB.ui_("rp:exp", []).filter(function (x) { return x !== "*"; }), i = e.indexOf(id); if (i === -1) e.push(id); else e.splice(i, 1); QB.setUi("rp:exp", e); QB.render(); });
  QB.act("rpExpAll", function () { QB.setUi("rp:exp", ["*"]); QB.render(); });
  QB.act("rpColAll", function () { QB.setUi("rp:exp", []); QB.render(); });
  QB.act("rpEditTs", function (el) { QB.tsEditor({ id: el.getAttribute("data-id") }); });
  QB.act("rpAddTs", function (el) { QB.tsEditor({ userId: el.getAttribute("data-user"), date: filters(R.byId("payroll")).to }); });

  /* ---------------- Approvals shortcut, Itemized total time ---------------- */
  def({ id: "approvals", group: "Top reports", name: "Approvals report", desc: "Review, approve and lock time. Opens the Approvals page.", need: function (u) { return QB.addon("approvals") && QB.scope(u, "approve") !== "none"; }, run: function () { return {}; } });
  function pie(items, title) {
    var total = TS.sum(items, function (x) { return x.v; }), ang = -Math.PI / 2, cols = ["#2ca01c", "#0077c5", "#ef6c00", "#6a5e72", "#d52b1e", "#00838f", "#827717", "#785548"];
    if (!total) return h`<p class="qb-sub">No hours.</p>`;
    var paths = items.map(function (it, i) {
      var a2 = ang + (it.v / total) * Math.PI * 2, large = a2 - ang > Math.PI ? 1 : 0;
      var p = items.length === 1 ? '<circle cx="80" cy="80" r="70" fill="' + cols[i % cols.length] + '"/>' : '<path d="M80 80 L' + (80 + 70 * Math.cos(ang)).toFixed(2) + " " + (80 + 70 * Math.sin(ang)).toFixed(2) + " A70 70 0 " + large + " 1 " + (80 + 70 * Math.cos(a2)).toFixed(2) + " " + (80 + 70 * Math.sin(a2)).toFixed(2) + ' Z" fill="' + cols[i % cols.length] + '"/>';
      ang = a2; return p;
    }).join("");
    return h`<div class="qb-pie"><svg viewBox="0 0 160 160" width="160" height="160" role="img" aria-label="${title}">${raw(paths)}</svg><ul class="qb-legend">${items.map(function (it, i) { return h`<li><span class="qb-swatch-s" style="background:${cols[i % cols.length]}"></span>${it.l} <span class="qb-sub">${QB.fmt.hours(it.v)} (${Math.round((it.v / total) * 100)}%)</span></li>`; })}</ul></div>`;
  }
  def({ id: "itemized", group: "Top reports", name: "Itemized total time (project report)", desc: "Hours by customer, job and team member with pie charts. Download the timesheets behind it.", hours: true, extra: [{ k: "show", label: "Show", type: "select", def: "active", options: [{ value: "active", label: "Active jobs" }, { value: "all", label: "Active and archived jobs" }] }], run: function (f, u) {
    var ts = tsFor(f, u, function (t) { return !QB.ts.isPto(t) && (f.x.show === "all" || (QB.jc(t.jobcodeId) || {}).active !== false); });
    var byJob = TS.groupBy(ts, function (t) { return t.jobcodeId; }), byUser = TS.groupBy(ts, function (t) { return t.userId; });
    var jobItems = Object.keys(byJob).map(function (k) { return { l: QB.jcName(k), v: TS.sum(byJob[k], C.tsMinutes) }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 8);
    var userItems = Object.keys(byUser).map(function (k) { return { l: QB.userName(k), v: TS.sum(byUser[k], C.tsMinutes) }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 8);
    var rows = Object.keys(byJob).map(function (k) { var j = QB.jc(k); var l = byJob[k]; return [cust(k), j ? j.name : "", TS.sum(l, C.tsMinutes), TS.sum(l.filter(function (t) { return t.billable; }), C.tsMinutes), Object.keys(TS.groupBy(l, function (t) { return t.userId; })).length]; }).sort(function (a, b) { return b[2] - a[2]; });
    return { cols: [{ l: "Customer" }, { l: "Job" }, { l: "Hours", t: "h" }, { l: "Billable hours", t: "h" }, { l: "Team members", t: "n" }], rows: rows, foot: ["Total", "", TS.sum(rows, function (r) { return r[2]; }), TS.sum(rows, function (r) { return r[3]; }), ""], kpis: h`<div class="qb-grid2e"><div class="qb-card"><div class="qb-card-h"><h2>Hours by job</h2></div><div class="qb-card-b">${pie(jobItems, "Hours by job")}</div></div><div class="qb-card"><div class="qb-card-h"><h2>Hours by team member</h2></div><div class="qb-card-b">${pie(userItems, "Hours by team member")}</div></div></div>`,
      after: h`<p>${QB.btn("View timesheets", "rpToEntries")} ${QB.btn("Download timesheets (.csv)", "rpItemCsv")}</p>` };
  } });
  QB.act("rpToEntries", function () { var f = filters(R.byId("itemized")); QB.setUi("range:te", { preset: "custom", from: f.from, to: f.to }); QB.go("/time-entries"); });
  QB.act("rpItemCsv", function () { var f = filters(R.byId("itemized")), u = QB.me(); QB.csvDownload("itemized-timesheets.csv", ["Job", "Parent Job", "Team Member", "Date", "Hours", "Billable", "Notes"], tsFor(f, u, function (t) { return !QB.ts.isPto(t); }).map(function (t) { var j = QB.jc(t.jobcodeId); return [j ? j.name : "", cust(t.jobcodeId), QB.userName(t.userId), t.date, (C.tsMinutes(t) / 60).toFixed(2), t.billable ? "Yes" : "No", t.notes]; })); });

  /* ---------------- Payroll group (CSV-style) ---------------- */
  def({ id: "wage", group: "Payroll", name: "Wage report", desc: "Gross wages from pay rates, including overtime multipliers.", hours: true, need: function (u) { return QB.canSeePay(u); }, run: function (f, u) {
    var rows = R.users(f, u).map(function (x) { var t = hrsTotals(x.id, f), w = C.wage(x, t); return [x.name, x.payrollId, x.payRate, t.regular, t.ot + t.dt, t.pto, t.total, w]; });
    return { cols: [{ l: "Team member" }, { l: "Payroll ID" }, { l: "Pay rate", t: "$" }, { l: "Regular", t: "h" }, { l: "Overtime", t: "h" }, { l: "Time off", t: "h" }, { l: "Total", t: "h" }, { l: "Gross wages", t: "$" }], rows: rows, foot: ["Total", "", "", TS.sum(rows, function (r) { return r[3]; }), TS.sum(rows, function (r) { return r[4]; }), TS.sum(rows, function (r) { return r[5]; }), TS.sum(rows, function (r) { return r[6]; }), TS.sum(rows, function (r) { return r[7]; })] };
  } });
  def({ id: "payroll-summary", group: "Payroll", name: "Payroll hours summary by team member", desc: "Fixed-column summary including D/T hours. CSV only.", hours: true, run: function (f, u) {
    var rows = R.users(f, u).map(function (x) { var t = hrsTotals(x.id, f); return [x.name, x.payrollId, t.regular, t.ot, t.dt, t.pto, t.total]; });
    return { cols: [{ l: "Team member" }, { l: "Payroll ID" }, { l: "Regular", t: "h" }, { l: "OT Hours", t: "h" }, { l: "D/T Hours", t: "h" }, { l: "PTO Hours", t: "h" }, { l: "Total Hours", t: "h" }], rows: rows };
  } });
  def({ id: "payroll-day", group: "Payroll", name: "Payroll by day", desc: "One row per team member per day with regular, overtime, double time and time off hours.", hours: true, run: function (f, u) {
    var rows = []; R.users(f, u).forEach(function (x) { var days = C.hours(x.id, f.from, f.to).days; Object.keys(days).sort().forEach(function (d) { var v = days[d]; if (v.work || v.pto) rows.push([x.username, x.firstName, x.lastName, x.payrollId, (TS.byId(QB.st().groups, x.group) || {}).name, d, v.regular, v.ot, v.dt, v.pto, v.work + v.pto]); }); });
    return { cols: [{ l: "Username" }, { l: "First Name" }, { l: "Last Name" }, { l: "Payroll ID" }, { l: "Group" }, { l: "Date", t: "d" }, { l: "Regular Hours", t: "h" }, { l: "OT Hours", t: "h" }, { l: "DT Hours", t: "h" }, { l: "PTO Hours", t: "h" }, { l: "Total Hours", t: "h" }], rows: rows };
  } });
  def({ id: "payroll-totals", group: "Payroll", name: "Payroll totals", desc: "Totals per team member for the period, ready for payroll entry.", hours: true, run: function (f, u) {
    var rows = R.users(f, u).map(function (x) { var t = hrsTotals(x.id, f); return [x.name, x.payrollId, (TS.byId(QB.st().groups, x.group) || {}).name, f.from, f.to, t.regular, t.ot, t.dt, t.pto, t.work]; });
    return { cols: [{ l: "Employee" }, { l: "Payroll ID" }, { l: "Group" }, { l: "Start Date", t: "d" }, { l: "End Date", t: "d" }, { l: "Regular", t: "h" }, { l: "Overtime", t: "h" }, { l: "Double Time", t: "h" }, { l: "PTO", t: "h" }, { l: "Total Work", t: "h" }], rows: rows };
  } });
  def({ id: "individual", group: "Payroll", name: "Individual timesheets", desc: "Every timesheet with job, location and status.", run: function (f, u) {
    var rows = tsFor(f, u).map(function (t) { var x = QB.user(t.userId), fix = t.locIn || {}; return [t.id, x.username, x.firstName, x.lastName, x.payrollId, (TS.byId(QB.st().groups, x.group) || {}).name, t.date, t.type === "manual" ? "" : t.start.slice(11, 16), t.type === "manual" || !t.end ? "" : t.end.slice(11, 16), C.tsMinutes(t) / 60, QB.jcName(t.jobcodeId), t.serviceItemId ? QB.si(t.serviceItemId).name : "", t.classId ? QB.cls(t.classId).name : "", t.billable ? "Yes" : "No", t.notes, t.via, fix.lat == null ? "" : fix.lat, fix.lng == null ? "" : fix.lng, QB.ts.status(t), QB.ts.locked(t) ? "Yes" : "No"]; });
    return { cols: ["Timesheet ID", "Username", "First Name", "Last Name", "Payroll ID", "Group", "Date", "Start", "End", "Hours", "Jobcode/Customer", "Service Item", "Class", "Billable", "Notes", "Location (device)", "Latitude", "Longitude", "Status", "Locked"].map(function (l) { return { l: l, t: l === "Hours" ? "n" : "s" }; }), rows: rows.map(function (r) { r[9] = r[9].toFixed(2); return r; }) };
  } });

  /* ---------------- Logging and auditing ---------------- */
  def({ id: "ale", group: "Logging and auditing", name: "Applicable Large Employer (ALE) hours", desc: "Monthly hours of service for ACA reporting. 130 or more hours a month counts as full-time.", noRange: true, extra: [{ k: "year", label: "Year", type: "number", def: 2026, min: 2020 }], need: function (u) { return QB.scope(u, "reports") === "all"; }, run: function (f, u) {
    var y = f.x.year || 2026, today = TS.clock.today();
    var rows = QB.visibleUsers(u, "reports").map(function (x) {
      var m = [], tot = 0, ft = 0;
      for (var i = 1; i <= 12; i++) { var a = y + "-" + (i < 10 ? "0" : "") + i + "-01", b = D.monthEnd(a); var t = a > today ? 0 : C.hours(x.id, a, b).totals.total; m.push(t); tot += t; if (t >= 130 * 60) ft++; }
      return [x.name].concat(m).concat([tot, ft >= 6 ? "Full-time" : "Part-time"]);
    });
    return { cols: [{ l: "Team member" }].concat("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ").map(function (l) { return { l: l, t: "h" }; })).concat([{ l: "Total", t: "h" }, { l: "Status" }]), rows: rows, note: "Hours are shown for the months already worked this year.", tone: "info" };
  } });
  def({ id: "approvals-history", group: "Logging and auditing", name: "Approvals history", desc: "Who approved, unapproved or rejected time and when.", need: function (u) { return QB.scope(u, "approve") !== "none" || QB.scope(u, "reports") === "all"; }, run: function (f, u) {
    var rows = QB.st().approvalLog.filter(function (l) { return l.at.slice(0, 10) >= f.from && l.at.slice(0, 10) <= f.to && QB.canActOn(u, "reports", l.userId) || (QB.canActOn(u, "approve", l.userId) && l.at.slice(0, 10) >= f.from && l.at.slice(0, 10) <= f.to); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).map(function (l) { return [QB.fmt.dt(l.at), QB.userName(l.actor), l.action, QB.userName(l.userId), QB.fmt.range(l.from, l.to)]; });
    return { cols: ["Date/Time", "Actor", "Action", "Team member", "Date range"].map(function (l) { return { l: l }; }), rows: rows, note: D.diffDays(f.from, f.to) > 21 ? "Downloads for this report are limited to 21 days at a time." : "", tone: "info" };
  } });
  def({ id: "timeoff-balances", group: "Logging and auditing", name: "Time off balances", desc: "Current balances, accrued and used for every time off type.", noRange: true, need: function (u) { return QB.addon("timeOffCodes") && (QB.scope(u, "reports") !== "none" || QB.scope(u, "timeoff") !== "none"); }, run: function (f, u) {
    var s = QB.st(), rows = [], yr = TS.clock.today().slice(0, 4);
    R.users(f, u).forEach(function (x) { s.timeOffCodes.forEach(function (c) { var led = C.ledgerFor(x.id, c.id), p = C.policy(x, c); if (!led.length && p.method === "none") return; var acc = 0, used = 0; led.forEach(function (l) { if ((l.date || l.at || "").slice(0, 4) === yr) { if (l.hours > 0) acc += l.hours; else used += -l.hours; } }); rows.push([x.name, c.name, C.balance(x.id, c.id), Math.round(acc * 100) / 100, Math.round(used * 100) / 100, QB.to.policyText(p)]); }); });
    return { cols: [{ l: "Name" }, { l: "Time off code" }, { l: "Balance (hrs)", t: "n" }, { l: "Accrued YTD", t: "n" }, { l: "Used YTD", t: "n" }, { l: "Policy" }], rows: rows };
  } });
  def({ id: "system-log", group: "Logging and auditing", name: "System log", desc: "Account activity such as settings changes and exports. 90 days at most.", need: function (u) { return QB.isAdmin(u); }, run: function (f) {
    var to = f.to, from = D.diffDays(f.from, to) > 90 ? D.addDays(to, -90) : f.from;
    var rows = QB.st().logs.filter(function (l) { var d = l.at.slice(0, 10); return d >= from && d <= to; }).map(function (l) { return [QB.fmt.dt(l.at), l.actor ? QB.userName(l.actor) : "System", l.action, l.detail]; });
    return { cols: ["Date/Time", "Actor", "Action", "Details"].map(function (l) { return { l: l }; }), rows: rows, note: D.diffDays(f.from, to) > 90 ? "Showing the most recent 90 days." : "", tone: "info" };
  } });
  def({ id: "timesheet-log", group: "Logging and auditing", name: "Timesheet log", desc: "Every change to timesheets: adds, edits, deletes, clock events.", run: function (f, u) {
    var rows = QB.st().history.filter(function (e) { var t = QB.ts.byId(e.tsId); var d = e.at.slice(0, 10); return d >= f.from && d <= f.to && (!t || QB.canActOn(u, "reports", t.userId)) && (f.user === "all" || (t && t.userId === f.user)); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).map(function (e) { var t = QB.ts.byId(e.tsId); return [QB.fmt.dt(e.at), t ? QB.userName(t.userId) : "(deleted)", e.tsId, e.action, e.details, e.actor ? QB.userName(e.actor) : "System", e.via || ""]; });
    return { cols: ["Date/Time", "Team member", "Timesheet", "Action", "Details", "Changed by", "Source"].map(function (l) { return { l: l }; }), rows: rows };
  } });
  def({ id: "recent-edited", group: "QuickBooks Online", name: "Recent/edited time activities", desc: "Time that was edited after it was entered, newest first.", run: function (f, u) {
    var rows = QB.st().history.filter(function (e) { var t = QB.ts.byId(e.tsId), d = e.at.slice(0, 10); return /edit|add|delet|adjust/i.test(e.action) && d >= f.from && d <= f.to && (!t || QB.canActOn(u, "reports", t.userId)); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).map(function (e) { var t = QB.ts.byId(e.tsId); return [QB.fmt.dt(e.at), t ? QB.userName(t.userId) : "(deleted)", e.action, e.details, QB.userName(e.actor)]; });
    return { cols: ["Edited", "Team member", "Action", "What changed", "By"].map(function (l) { return { l: l }; }), rows: rows };
  } });

  /* ---------------- Exports ---------------- */
  def({ id: "job-export", group: "Exports", name: "Job export", desc: "All customers and jobs with codes, rates and assignments.", noRange: true, noPeople: true, need: function (u) { return QB.isAdmin(u) || !!u.perms.manage_jobcodes; }, run: function () {
    var rows = QB.st().jobcodes.filter(function (j) { return j.kind === "job" || j.kind === "customer"; }).map(function (j) { return [j.name, j.parentId ? QB.jcName(j.parentId) : "", j.shortCode, j.active ? "Yes" : "No", j.billable ? "Yes" : "No", j.billableRate || 0, j.assignedToAll ? "Everyone" : j.assignedUserIds.length + " people", j.address || ""]; });
    return { cols: ["Name", "Parent", "Short code", "Active", "Billable", "Rate", "Assigned", "Address"].map(function (l) { return { l: l, t: l === "Rate" ? "n" : "s" }; }), rows: rows };
  } });
  def({ id: "user-export", group: "Exports", name: "User export", desc: "Team members in the same format as the import file.", noRange: true, noPeople: true, need: function (u) { return QB.isAdmin(u) || !!u.perms.manage_users; }, run: function () {
    var s = QB.st(), rows = s.users.map(function (x) { return [x.firstName, x.lastName, x.username, x.email, x.empNo, x.payrollId, x.hired, (TS.byId(s.groups, x.group) || {}).name, QB.canSeePay(QB.me()) ? x.payRate : "", x.per, x.salaried ? "Yes" : "No", x.exempt ? "Yes" : "No", x.perms.manage_my_timesheets ? "Yes" : "No", QB.isAdmin(x) ? "Yes" : "No", x.perms.mobile ? "Yes" : "No", x.access ? "Yes" : "No", x.perms.status_box ? "Yes" : "No", x.phone, x.perms.pin_login ? "Yes" : "No", x.tz, x.kioskPin, x.active ? "Yes" : "No", x.perms.view_schedule, x.perms.manage_schedule]; });
    return { cols: ["First Name", "Last Name", "User Name", "Email", "Employee #", "Payroll ID", "Hire Date", "Group", "Pay Rate (US $)", "Per", "Salaried", "Exempt", "Manage their timesheets", "Admin", "Mobile time entry", "Enabled", "Who's Working", "Phone #", "Kiosk time entry", "Timezone", "Kiosk PIN", "Active", "View schedule", "Manage schedule"].map(function (l) { return { l: l }; }), rows: rows };
  } });
  def({ id: "group-export", group: "Exports", name: "Groups and group managers export", desc: "Groups with their managers and members.", noRange: true, noPeople: true, need: function (u) { return QB.isAdmin(u) || !!u.perms.manage_users; }, run: function () {
    var s = QB.st(); return { cols: ["Group", "Managers", "Members"].map(function (l) { return { l: l }; }), rows: s.groups.map(function (g) { return [g.name, g.managerIds.map(QB.userName).join("; "), s.users.filter(function (x) { return x.group === g.id; }).map(function (x) { return x.name; }).join("; ")]; }) };
  } });

  /* ---------------- Tracking ---------------- */
  def({ id: "job-costing", group: "Tracking", name: "Job costing by team member", desc: "Labor cost against billable value for each job and person.", hours: true, need: function (u) { return QB.canSeePay(u) || QB.scope(u, "reports") === "all"; }, run: function (f, u) {
    var pay = QB.canSeePay(u), rows = [];
    var m = {}; tsFor(f, u, function (t) { return !QB.ts.isPto(t); }).forEach(function (t) { var k = t.jobcodeId + "|" + t.userId, r = m[k] = m[k] || [QB.jcName(t.jobcodeId), QB.userName(t.userId), 0, 0, 0, 0], us = QB.user(t.userId), mins = C.tsMinutes(t); r[2] += mins; r[4] += (mins / 60) * (us.payRate || 0); if (t.billable) { r[3] += mins; r[5] += (mins / 60) * (t.billableRate || 0); } });
    rows = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
    var cols = [{ l: "Job" }, { l: "Team member" }, { l: "Hours", t: "h" }, { l: "Billable hours", t: "h" }, { l: "Labor cost", t: "$" }, { l: "Billable value", t: "$" }];
    if (!pay) { cols = cols.filter(function (c) { return c.t !== "$"; }); rows = rows.map(function (r) { return r.slice(0, 4); }); }
    return { cols: cols, rows: rows };
  } });
  def({ id: "gps", group: "Tracking", name: "GPS points", desc: "Recorded locations for each clock event and trail point.", need: function (u) { return QB.scope(u, "reports") !== "none" && QB.hasFeature("geofencing"); }, run: function (f, u) {
    var rows = []; tsFor(f, u).forEach(function (t) { (t.points || []).forEach(function (p) { rows.push([t.id, QB.userName(t.userId), QB.fmt.dt(p.at), p.lat, p.lng, p.acc, p.type === "in" ? "In" : p.type === "out" ? "Out" : "Mid"]); }); });
    return { cols: ["Timesheet ID", "User", "Time", "Latitude", "Longitude", "Accuracy (m)", "Type"].map(function (l) { return { l: l, t: /itude|Accuracy/.test(l) ? "n" : "s" }; }), rows: rows, empty: "No location points were recorded in this range." };
  } });
  def({ id: "hours-by", group: "Tracking", name: "Hours by date, team member, job, group or top-level job", desc: "Total hours grouped any way you choose.", hours: true, extra: [{ k: "by", label: "Group by", type: "select", def: "member", options: [{ value: "date", label: "Date" }, { value: "member", label: "Team member" }, { value: "job", label: "Full job" }, { value: "group", label: "Group" }, { value: "top", label: "Top-level job" }] }], run: function (f, u) {
    var by = f.x.by, ts = tsFor(f, u, function (t) { return !QB.ts.isPto(t); });
    var key = { date: function (t) { return t.date; }, member: function (t) { return QB.userName(t.userId); }, job: function (t) { return QB.jcName(t.jobcodeId); }, group: function (t) { return (TS.byId(QB.st().groups, QB.user(t.userId).group) || {}).name || "(none)"; }, top: function (t) { return cust(t.jobcodeId); } }[by];
    var g = TS.groupBy(ts, key), rows = Object.keys(g).sort().map(function (k) { return [by === "date" ? QB.fmt.day(k) : k, TS.sum(g[k], C.tsMinutes), TS.sum(g[k].filter(function (t) { return t.billable; }), C.tsMinutes), g[k].length]; });
    return { cols: [{ l: { date: "Date", member: "Team member", job: "Job", group: "Group", top: "Customer" }[by] }, { l: "Hours", t: "h" }, { l: "Billable", t: "h" }, { l: "Timesheets", t: "n" }], rows: rows, foot: ["Total", TS.sum(rows, function (r) { return r[1]; }), TS.sum(rows, function (r) { return r[2]; }), TS.sum(rows, function (r) { return r[3]; })] };
  } });

  /* ---------------- Exceptions ---------------- */
  def({ id: "less-than", group: "Exceptions", name: "Less than X hours worked on a weekday", desc: "Find short days that may be missing time.", hours: true, extra: [{ k: "hrs", label: "Hours", type: "number", def: 6, min: 0 }], run: function (f, u) {
    var rows = [], lim = (f.x.hrs || 0) * 60, today = TS.clock.today(), ev = QB.st().schedule.events;
    R.users(f, u).forEach(function (x) {
      var days = C.hours(x.id, f.from, f.to).days;
      Object.keys(days).sort().forEach(function (d) {
        var dow = D.dow(d), w = days[d].work + days[d].pto;
        if (d >= today || dow === 0 || dow === 6 || w >= lim) return;
        var scheduled = ev.some(function (e) { return e.userIds.indexOf(x.id) !== -1 && e.date === d; });
        if (w > 0 || scheduled) rows.push([x.name, d, w]);
      });
    });
    return { cols: [{ l: "Team member" }, { l: "Date", t: "d" }, { l: "Hours worked", t: "h" }], rows: rows, empty: "Everyone worked at least " + f.x.hrs + " hours on every weekday they were scheduled." };
  } });
  def({ id: "not-approved", group: "Exceptions", name: "Not yet approved or submitted", desc: "People whose time in this range is still open.", hours: true, run: function (f, u) {
    var rows = R.users(f, u).map(function (x) { var ts = QB.ts.inRange(x.id, f.from, f.to).filter(work), un = ts.filter(function (t) { return QB.ts.status(t) === "Unapproved"; }), sb = ts.filter(function (t) { return QB.ts.status(t) === "Submitted"; }); return [x.name, TS.sum(un, C.tsMinutes), TS.sum(sb, C.tsMinutes), un.length + sb.length]; }).filter(function (r) { return r[3]; });
    return { cols: [{ l: "Team member" }, { l: "Not submitted", t: "h" }, { l: "Submitted, waiting", t: "h" }, { l: "Timesheets", t: "n" }], rows: rows, empty: "Everything in this range is approved." };
  } });
  def({ id: "geofence-ex", group: "Exceptions", name: "Geofencing timesheet exceptions", desc: "Clock-ins or outs outside the job's geofence.", need: function (u) { return QB.hasFeature("geofencing") && QB.scope(u, "reports") !== "none"; }, run: function (f, u) {
    var rows = tsFor(f, u, function (t) { return t.flags && t.flags.indexOf("geofence") !== -1; }).map(function (t) { return [QB.userName(t.userId), t.date, QB.jcName(t.jobcodeId), t.geoNote || "Outside the geofence", t.id]; });
    return { cols: ["Team member", "Date", "Job", "Exception", "Timesheet"].map(function (l) { return { l: l, t: l === "Date" ? "d" : "s" }; }), rows: rows, empty: "No geofence exceptions in this range." };
  } });

  /* ---------------- Add-ons and Elite ---------------- */
  def({ id: "punch-export", group: "Add-ons", name: "Punch time export", desc: "Clock-in and clock-out punches only.", need: function (u) { return QB.isAdmin(u) || QB.isPayroll(u); }, run: function (f, u) {
    var rows = tsFor(f, u, function (t) { return t.type === "regular"; }).map(function (t) { return [QB.userName(t.userId), t.start.slice(0, 10), t.start.slice(11, 16), t.end ? t.end.slice(11, 16) : "", QB.jcName(t.jobcodeId), t.via]; });
    return { cols: ["Team member", "Date", "In", "Out", "Job", "Source"].map(function (l) { return { l: l }; }), rows: rows };
  } });
  def({ id: "manual-export", group: "Add-ons", name: "Manual time export", desc: "Time entered as durations or typed times.", need: function (u) { return QB.isAdmin(u) || QB.isPayroll(u); }, run: function (f, u) {
    var rows = tsFor(f, u, function (t) { return t.type === "manual"; }).map(function (t) { return [QB.userName(t.userId), t.date, C.tsMinutes(t), QB.jcName(t.jobcodeId), t.notes]; });
    return { cols: [{ l: "Team member" }, { l: "Date", t: "d" }, { l: "Hours", t: "h" }, { l: "Job" }, { l: "Notes" }], rows: rows, hours: true };
  } });
  def({ id: "dcaa", group: "Add-ons", name: "DCAA audit report", desc: "Every edit with its mandatory reason, who made it and when.", need: function (u) { return QB.addon("dcaa") && QB.scope(u, "reports") !== "none"; }, run: function (f, u) {
    var rows = QB.st().history.filter(function (e) { var t = QB.ts.byId(e.tsId), d = e.at.slice(0, 10); return d >= f.from && d <= f.to && (!t || QB.canActOn(u, "reports", t.userId)) && /edit|delet/i.test(e.action); }).map(function (e) { var t = QB.ts.byId(e.tsId); return [QB.fmt.dt(e.at), t ? QB.userName(t.userId) : "", e.action, e.details, QB.userName(e.actor), e.reason || ""]; });
    return { cols: ["When", "Team member", "Action", "Details", "By", "Reason"].map(function (l) { return { l: l }; }), rows: rows };
  } });
  def({ id: "mileage", group: "Add-ons", name: "Mileage tracking report", desc: "Miles per timesheet, job and team member.", need: function (u) { return QB.hasFeature("mileage") && QB.scope(u, "reports") !== "none"; }, run: function (f, u) {
    var rows = tsFor(f, u, function (t) { return t.miles > 0; }).map(function (t) { return [QB.userName(t.userId), t.date, QB.jcName(t.jobcodeId), t.milesStart || "", t.milesEnd || "", t.miles, t.milesMethod || "Manual"]; });
    return { cols: ["Employee", "Date", "Job", "Start Mileage", "End Mileage", "Miles", "Method"].map(function (l) { return { l: l, t: /Mileage|Miles/.test(l) ? "n" : "s" }; }), rows: rows, foot: ["Total", "", "", "", "", Math.round(TS.sum(rows, function (r) { return r[5]; }) * 10) / 10, ""] };
  } });
  def({ id: "project-est", group: "Add-ons", name: "Project estimates vs actuals", desc: "Estimated hours against hours tracked for every project.", noRange: true, noPeople: true, hours: true, need: function (u) { return QB.hasFeature("projects") && (QB.isAdmin(u) || QB.scope(u, "reports") !== "none"); }, run: function () {
    var rows = QB.st().projects.map(function (p) { var a = C.projectActual(p).minutes, e = C.projectEstimateMin(p); return [p.name, cust(p.jobcodeId), p.status.replace("_", " "), e, a, e - a, e ? Math.round((a / e) * 100) : 0]; });
    return { cols: [{ l: "Project" }, { l: "Customer" }, { l: "Status" }, { l: "Estimate", t: "h" }, { l: "Actual", t: "h" }, { l: "Remaining", t: "h", cls: function (v) { return v < 0 ? "qb-red" : ""; } }, { l: "% of estimate", t: "n" }], rows: rows };
  } });

  /* ---------------- QuickBooks Online group ---------------- */
  def({ id: "by-worker", group: "QuickBooks Online", name: "Time by worker", desc: "Total and billable hours per team member.", hours: true, run: function (f, u) {
    var rows = R.users(f, u).map(function (x) { var t = hrsTotals(x.id, f); return [x.name, t.work, C.billableMinutes(x.id, f.from, f.to), t.pto]; }).filter(function (r) { return r[1] || r[3]; });
    return { cols: [{ l: "Team member" }, { l: "Hours worked", t: "h" }, { l: "Billable", t: "h" }, { l: "Time off", t: "h" }], rows: rows, foot: ["Total", TS.sum(rows, function (r) { return r[1]; }), TS.sum(rows, function (r) { return r[2]; }), TS.sum(rows, function (r) { return r[3]; })] };
  } });
  def({ id: "by-customer", group: "QuickBooks Online", name: "Time by customer", desc: "Hours and billable value per customer.", hours: true, run: function (f, u) {
    var g = TS.groupBy(tsFor(f, u, function (t) { return !QB.ts.isPto(t); }), function (t) { return cust(t.jobcodeId); });
    var rows = Object.keys(g).sort().map(function (k) { var l = g[k]; return [k, TS.sum(l, C.tsMinutes), TS.sum(l.filter(function (t) { return t.billable; }), C.tsMinutes), TS.sum(l.filter(function (t) { return t.billable; }), function (t) { return (C.tsMinutes(t) / 60) * (t.billableRate || 0); })]; });
    return { cols: [{ l: "Customer" }, { l: "Hours", t: "h" }, { l: "Billable", t: "h" }, { l: "Billable value", t: "$" }], rows: rows };
  } });
  def({ id: "unbilled", group: "QuickBooks Online", name: "Unbilled time", desc: "Billable time that hasn't been added to an invoice.", hours: true, run: function (f, u) {
    var g = TS.groupBy(tsFor(f, u, function (t) { return t.billable && !QB.ts.isPto(t) && !t.invoiceId && (t.type === "manual" || t.end); }), function (t) { return cust(t.jobcodeId); });
    var rows = Object.keys(g).sort().map(function (k) { var l = g[k]; return [k, l.length, TS.sum(l, C.tsMinutes), TS.sum(l, function (t) { return (C.tsMinutes(t) / 60) * (t.billableRate || 0); })]; });
    return { cols: [{ l: "Customer" }, { l: "Timesheets", t: "n" }, { l: "Hours", t: "h" }, { l: "Amount", t: "$" }], rows: rows, foot: ["Total", TS.sum(rows, function (r) { return r[1]; }), TS.sum(rows, function (r) { return r[2]; }), TS.sum(rows, function (r) { return r[3]; })], after: QB.canInvoice(QB.me()) && QB.inv && QB.inv.enabled() ? h`<p>${QB.btn("Create invoices", "go", { path: "/reports/invoices" }, { kind: "primary" })}</p>` : "" };
  } });
})();
