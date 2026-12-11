/*
 * Clockify mock-up: DASHBOARD (stats band, daily bars, most tracked activities, donut, team activities)
 * and the admin-only Insights add-on cards.
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var E = CK.eng;
  var h = CK.h;

  function st() {
    var d = CK.runtime.ui.dash;
    if (!d) {
      var p = C.preset("this_week");
      d = CK.runtime.ui.dash = { scope: "me", group: "project", from: p.from, to: p.to, preset: "this_week", userId: "", sort: "total", showAll: false, tab: "dashboard" };
      U.regRange("dash", d);
    }
    return d;
  }
  function canTeam(me) {
    return CK.perm.can("teamDashboard", me) && CK.perm.visibleUserIds(me).length > 1;
  }
  function filterFor(d, me) {
    var f = E.defaultFilter();
    f.from = d.from;
    f.to = d.to;
    f.userStatus = "ALL";
    if (d.scope === "me" || !canTeam(me)) f.userIds = [me.id];
    else if (d.userId) f.userIds = [d.userId];
    return f;
  }
  function hours(sec) {
    return CK.round2(sec / 3600);
  }

  function insightCard(kind) {
    var s = CK.S();
    var T = {
      members: function () {
        var act = s.users.filter(function (u) { return u.status === "ACTIVE"; }).length;
        var inv = s.users.filter(function (u) { return u.status === "INVITED"; }).length;
        return { title: "Members", big: act, sub: inv + " invited, " + s.users.filter(function (u) { return u.status === "INACTIVE"; }).length + " inactive", link: "/team" };
      },
      projects: function () {
        var over = s.projects.filter(function (p) { return !p.archived && C.projectStats(p).estimate.state === "over"; }).length;
        return { title: "Projects", big: s.projects.filter(function (p) { return !p.archived && !p.template; }).length, sub: over + " over estimate", link: "/projects" };
      },
      financial: function () {
        var unpaid = TS.sum(s.invoices.filter(function (i) { return ["SENT", "PARTIALLY_PAID", "OVERDUE"].indexOf(C.invoiceStatus(i)) !== -1; }), function (i) { var t = C.invoiceTotals(i); return t.balance; });
        return { title: "Financial", big: F.money(unpaid), sub: "outstanding on invoices", link: "/invoices" };
      },
      timesheets: function () {
        return { title: "Timesheets to approve", big: s.approvals.filter(function (r) { return r.state === "PENDING" && (r.kind || "TIMESHEET") === "TIMESHEET"; }).length, sub: "pending requests", link: "/approvals" };
      },
      timeoff: function () {
        return { title: "Time off", big: s.timeOff.filter(function (r) { return r.status === "PENDING"; }).length, sub: "pending requests", link: "/time-off" };
      },
      expenses: function () {
        var pend = s.expenses.length;
        return { title: "Expenses", big: pend, sub: F.money(TS.sum(s.expenses, function (x) { return x.amount; })) + " in total", link: "/expenses" };
      },
      unpaid: function () {
        var list = s.invoices.filter(function (i) { return C.invoiceStatus(i) === "OVERDUE"; });
        return { title: "Unpaid invoices", big: list.length, sub: "overdue", link: "/invoices" };
      },
    };
    return T[kind] ? T[kind]() : null;
  }
  var CARD_KINDS = [["members", "Members"], ["projects", "Projects"], ["financial", "Financial"], ["timesheets", "Timesheets to approve"], ["timeoff", "Time off"], ["expenses", "Expenses"], ["unpaid", "Unpaid invoices"]];

  function insightsAvailable() {
    var a = TS.byId(CK.S().addons, "insights");
    return !!(a && a.state === "enabled");
  }

  CK.views.dashboard = {
    render: function () {
      var me = CK.me();
      var d = st();
      var team = canTeam(me);
      if (!team) d.scope = "me";
      var showInsights = CK.perm.isAdmin(me) && insightsAvailable();
      if (d.tab === "insights" && !showInsights) d.tab = "dashboard";
      var tabs = showInsights ? h`<div class="ts-tabs ck-tabs">${[["dashboard", "Dashboard"], ["insights", "Insights"]].map(function (t) { return h`<button class="ts-tab ${d.tab === t[0] ? "is-active" : ""}" data-act="dash-tab" data-tab="${t[0]}">${t[1]}</button>`; })}</div>` : "";
      if (d.tab === "insights") return h`${U.pageHead("Dashboard")}${tabs}${insightsHtml()}`;
      var f = filterFor(d, me);
      var rows = E.decorate(E.entries(f, me), CK.S().ws.settings.rounding, me);
      var tot = E.totals(rows);
      var seeRates = CK.perm.canSeeRates(me);
      var byProject = E.group(rows, ["project"]);
      var byClient = E.group(rows, ["client"]).filter(function (n) { return n.id !== E.NONE; });
      var perDay = [];
      var days = D.range(d.from, d.to);
      var weekly = days.length > 31;
      var buckets = weekly ? E.group(rows, ["week"]).map(function (n) { return n.id; }) : days;
      var labels = buckets.map(function (b) { return weekly ? D.fmt(b, "MMM D") : days.length > 10 ? D.fmt(b, "D") : D.fmt(b, "ddd D"); });
      var bucketOf = function (r) { var dt = D.date(r.e.start); return weekly ? D.weekStart(dt, F.weekStart()) : dt; };
      var series;
      if (d.group === "billability") {
        series = [{ name: "Billable", color: "#03A9F4", values: buckets.map(function (b) { return hours(TS.sum(rows.filter(function (r) { return bucketOf(r) === b && r.e.billable; }), function (r) { return r.c.sec; })); }) }, { name: "Non-billable", color: "#b0bec5", values: buckets.map(function (b) { return hours(TS.sum(rows.filter(function (r) { return bucketOf(r) === b && !r.e.billable; }), function (r) { return r.c.sec; })); }) }];
      } else {
        var top = byProject.slice(0, 7);
        series = top.map(function (n) { return { name: n.label, color: n.color, values: buckets.map(function (b) { return hours(TS.sum(rows.filter(function (r) { return bucketOf(r) === b && (r.e.projectId || E.NONE) === n.id; }), function (r) { return r.c.sec; })); }) }; });
        if (byProject.length > 7) {
          var ids = top.map(function (n) { return n.id; });
          series.push({ name: "Others", color: "#cfd8dc", values: buckets.map(function (b) { return hours(TS.sum(rows.filter(function (r) { return bucketOf(r) === b && ids.indexOf(r.e.projectId || E.NONE) === -1; }), function (r) { return r.c.sec; })); }) });
        }
      }
      void perDay;
      var acts = E.group(rows, ["project", "task"]);
      var flat = [];
      acts.forEach(function (pn) { (pn.children || []).forEach(function (tn) { flat.push({ label: pn.label + (tn.id !== E.NONE ? ": " + tn.label : ""), value: hours(tn.sec), color: pn.color || "#03A9F4" }); }); });
      flat.sort(function (a, b) { return b.value - a.value; });
      var shown = d.showAll ? flat : flat.slice(0, 10);
      var donutItems = d.group === "billability"
        ? [{ label: "Billable", value: tot.billSec, color: "#03A9F4" }, { label: "Non-billable", value: tot.sec - tot.billSec, color: "#b0bec5" }]
        : byProject.map(function (n) { return { label: n.label, value: n.sec, color: n.color }; });
      var userOpts = canTeam(me) ? CK.perm.visibleUserIds(me).map(CK.user).filter(function (u) { return u && u.status !== "LIMITED" && u.status !== "INVITED"; }) : [];
      return h`${U.pageHead("Dashboard", h`<button class="ck-btn" data-act="dash-export">${CK.icon("download", 15)} EXPORT PDF</button>`)}${tabs}
      <div class="ck-toolbar">
        <label class="ck-label-inline">Group by <select class="ck-input ck-sm" data-chg="dash-group" aria-label="Chart grouping">${TS.ui.options([{ value: "project", label: "Project" }, { value: "billability", label: "Billability" }], d.group)}</select></label>
        ${team ? h`<div class="ck-seg" role="group" aria-label="Scope"><button class="ck-seg-b ${d.scope === "me" ? "is-on" : ""}" data-act="dash-scope" data-scope="me">Only me</button><button class="ck-seg-b ${d.scope === "team" ? "is-on" : ""}" data-act="dash-scope" data-scope="team">Team</button></div>` : h`<span class="ck-badge">Only me</span>`}
        ${team && d.scope === "team" ? h`<select class="ck-input ck-sm" data-chg="dash-user" aria-label="Filter by user"><option value="">All users</option>${TS.ui.options(userOpts.map(function (u) { return { value: u.id, label: u.name }; }), d.userId)}</select>` : ""}
        <div class="ck-grow"></div>${U.rangeControl(d, "dash")}</div>
      <div class="ck-stats">${U.stat("Total time", F.dur(tot.sec))}${U.stat("Top Project", byProject[0] ? byProject[0].label : "-", byProject[0] ? F.dur(byProject[0].sec) : "")}${U.stat("Top Client", byClient[0] ? byClient[0].label : "-", byClient[0] ? F.dur(byClient[0].sec) : "")}${CK.plan.has("billable") ? U.stat("Billable", F.dur(tot.billSec)) : ""}${seeRates ? U.stat("Amount", E.money(tot.amounts, "0.00 " + CK.S().ws.currency)) : ""}</div>
      <div class="ck-card ck-pad"><h2 class="ck-h3">${weekly ? "Weekly" : "Daily"} time (hours)</h2>${rows.length ? TS.charts.bar({ labels: labels, series: series, stacked: true, width: 1000, height: 260, format: function (v) { return TS.num(v, v % 1 ? 1 : 0) + "h"; }, title: "Time per day" }) : U.empty("list", "No time tracked in this period", "Start a timer or change the date range.")}
        <div class="ck-legend">${series.map(function (s) { return h`<span class="ck-legend-i">${U.dot(s.color)} ${s.name}</span>`; })}</div></div>
      <div class="ck-dash-grid">
        <div class="ck-card ck-pad"><div class="ck-row"><h2 class="ck-h3 ck-grow">Most tracked activities</h2>${flat.length > 10 ? h`<button class="ck-link" data-act="dash-all">${d.showAll ? "Show top 10" : "Show all (" + flat.length + ")"}</button>` : ""}</div>${shown.length ? TS.charts.hbar({ items: shown, width: 560, labelWidth: 220, format: function (v) { return TS.num(v, 1) + "h"; }, title: "Most tracked activities" }) : h`<div class="ck-muted">Nothing tracked yet.</div>`}</div>
        <div class="ck-card ck-pad ck-center"><h2 class="ck-h3 ck-left">${d.group === "billability" ? "Billability" : "Project share"}</h2>${rows.length ? TS.charts.donut({ items: donutItems, size: 190, center: F.durHM(tot.sec), sub: "total" }) : h`<div class="ck-muted">No data</div>`}<div class="ck-legend ck-legend-col">${donutItems.slice(0, 8).map(function (i) { return h`<span class="ck-legend-i">${U.dot(i.color)} ${i.label} <span class="ck-muted">${F.durHM(i.value)}</span></span>`; })}</div></div>
      </div>
      ${d.scope === "team" && team ? teamActivities(me, d, rows) : ""}`;
    },
  };

  function teamActivities(me, d, rows) {
    var s = CK.S();
    var ids = CK.perm.visibleUserIds(me).filter(function (id) { var u = CK.user(id); return u && u.status === "ACTIVE"; });
    var pinned = me.prefs.pinnedTeam || [];
    var list = ids.map(function (id) {
      var run = CK.api.running(id);
      var last = run || s.entries.filter(function (e) { return e.userId === id && e.end; }).sort(function (a, b) { return a.end < b.end ? 1 : -1; })[0];
      var tot = TS.sum(rows.filter(function (r) { return r.e.userId === id; }), function (r) { return r.c.sec; });
      return { id: id, run: run, last: last, tot: tot, latest: last ? (last.end || CK.now()) : "" };
    });
    list.sort(function (a, b) {
      var pa = pinned.indexOf(a.id) !== -1 ? 0 : 1;
      var pb = pinned.indexOf(b.id) !== -1 ? 0 : 1;
      if (pa !== pb) return pa - pb;
      return d.sort === "latest" ? (a.latest < b.latest ? 1 : -1) : b.tot - a.tot;
    });
    var clocked = s.entries.filter(function (e) { return !e.end && ids.indexOf(e.userId) !== -1 && e.type !== "BREAK" && (e.source === "kiosk" || e.kioskId); });
    var onBreak = s.entries.filter(function (e) { return !e.end && ids.indexOf(e.userId) !== -1 && e.type === "BREAK"; });
    return h`<div class="ck-card"><div class="ck-pad ck-row"><h2 class="ck-h3 ck-grow" style="margin:0">Team activities</h2><label class="ck-label-inline">Sort by <select class="ck-input ck-sm" data-chg="dash-sort" aria-label="Sort team activities">${TS.ui.options([{ value: "total", label: "Total" }, { value: "latest", label: "Latest" }], d.sort)}</select></label></div>
      ${clocked.length || onBreak.length ? h`<div class="ck-pad ck-clocked">${clocked.length ? h`<span><strong>Clocked in:</strong> ${clocked.map(function (e) { return CK.userName(e.userId); }).join(", ")}</span>` : ""}${onBreak.length ? h`<span class="ck-pend"><strong>On break:</strong> ${onBreak.map(function (e) { return CK.userName(e.userId); }).join(", ")}</span>` : ""}</div>` : ""}
      <table class="ck-table"><thead><tr><th>User</th><th>Current / last activity</th><th class="ck-right">Total time</th><th></th></tr></thead><tbody>${list.map(function (r) {
        var p = r.last && r.last.projectId ? CK.proj(r.last.projectId) : null;
        return h`<tr><td><div class="ck-row">${U.avatar(CK.user(r.id), 26)} ${CK.userName(r.id)}</div></td><td>${r.run ? h`<span class="ck-rundot" title="Timer running"></span>` : ""}${r.last ? h`${r.last.note || "(no description)"} ${p ? h`<span style="color:${p.color}">- ${p.name}</span>` : ""}` : h`<span class="ck-muted">No activity</span>`}</td><td class="ck-right">${F.dur(r.tot)}</td><td class="ck-right"><button class="ck-iconbtn ${pinned.indexOf(r.id) !== -1 ? "on" : ""}" data-act="dash-pin" data-id="${r.id}" aria-label="${pinned.indexOf(r.id) !== -1 ? "Unpin" : "Pin to top"} ${CK.userName(r.id)}" aria-pressed="${pinned.indexOf(r.id) !== -1}">${CK.icon("pin", 15)}</button></td></tr>`;
      })}</tbody></table></div>`;
  }

  function insightsHtml() {
    var s = CK.S();
    var cards = s.ws.insightCards || ["members", "projects", "financial", "timesheets"];
    return h`<div class="ck-page"><div class="ck-row ck-mb"><p class="ck-muted ck-grow">Insights shows up to 4 cards for admins. Choose which ones to display.</p><button class="ck-btn" data-act="insight-cust">CUSTOMIZE CARDS</button></div><div class="ck-insights">${cards.map(function (k) {
      var c = insightCard(k);
      return c ? h`<a class="ck-insight" href="#${c.link}"><div class="ck-stat-l">${c.title}</div><div class="ck-insight-v">${c.big}</div><div class="ck-stat-s">${c.sub}</div></a>` : "";
    })}</div></div>`;
  }

  CK.act["dash-tab"] = function (el) { st().tab = el.getAttribute("data-tab"); CK.refresh(); };
  CK.chg["dash-group"] = function (el) { st().group = el.value; CK.refresh(); };
  CK.act["dash-scope"] = function (el) { st().scope = el.getAttribute("data-scope"); CK.refresh(); };
  CK.chg["dash-user"] = function (el) { st().userId = el.value; CK.refresh(); };
  CK.chg["dash-sort"] = function (el) { st().sort = el.value; CK.refresh(); };
  CK.act["dash-all"] = function () { st().showAll = !st().showAll; CK.refresh(); };
  CK.act["dash-pin"] = function (el) {
    var me = CK.me();
    var id = el.getAttribute("data-id");
    CK.commit(function () {
      var p = me.prefs.pinnedTeam || (me.prefs.pinnedTeam = []);
      var i = p.indexOf(id);
      if (i === -1) p.push(id); else p.splice(i, 1);
    });
  };
  CK.act["insight-cust"] = function () {
    var cur = (CK.S().ws.insightCards || ["members", "projects", "financial", "timesheets"]).slice();
    U.modal({
      title: "Customize Insights", size: "sm",
      body: h`<div class="ck-form"><p class="ck-muted">Pick up to 4 cards.</p>${CARD_KINDS.map(function (k) { return h`<label class="ck-check ck-block"><input type="checkbox" name="cards" value="${k[0]}" ${cur.indexOf(k[0]) !== -1 ? "checked" : ""}><span>${k[1]}</span></label>`; })}<div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, id: "ins-save", onClick: function (hd, v) {
        var sel = [].concat(v.cards || []);
        if (sel.length > 4) { hd.el.querySelector("[data-err]").textContent = "Choose 4 cards at most."; return false; }
        CK.commit(function (s) { s.ws.insightCards = sel; });
      } }],
    });
  };
  CK.act["dash-export"] = function () {
    var me = CK.me();
    var d = st();
    var f = filterFor(d, me);
    var rows = E.decorate(E.entries(f, me), CK.S().ws.settings.rounding, me);
    var byProject = E.group(rows, ["project"]);
    var tot = E.totals(rows);
    var seeRates = CK.perm.canSeeRates(me);
    var body = byProject.map(function (n) { return [n.label, F.durHM(n.sec), seeRates ? E.money(n.amounts, "0.00") : ""]; });
    CK.file.pdf("Clockify_Dashboard_" + d.from + "-" + d.to, "Dashboard " + F.date(d.from) + " - " + F.date(d.to), ["Project", "Time (h)", "Amount"], body, { pre: ["Total time: " + F.durHM(tot.sec), "Scope: " + (d.scope === "me" ? "Only me" : "Team")], footer: "Generated by Clockify mock-up" });
    U.toast("Dashboard exported as PDF");
  };
})();
