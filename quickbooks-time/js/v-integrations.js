/* QuickBooks Time mock-up: Integrations, QuickBooks Online sync, payroll exports, billing. */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, esc = TS.esc, Q = QB.qbo, C = QB.calc;

  function canIntegrate(u) { return QB.isAdmin(u) || QB.isPayroll(u); }

  QB.view("integrations", {
    title: "Integrations",
    can: function (u) { return canIntegrate(u); },
    render: function (r) {
      var sub = r.parts[0] || "hub";
      if (sub === "qbo") return qboPage(r);
      if (sub === "qbd" || QB.PAYROLL_CONNECTORS.indexOf(sub) !== -1) return connectorPage(sub);
      return hubPage(r);
    },
  });

  QB.view("billing", {
    title: "Billing",
    can: function (u) { return QB.isAdmin(u); },
    render: function (r) { return billingPage(); },
  });

  function hubPage(r) {
    var s = QB.st(), u = QB.me();
    var tab = QB.tabGet("int", r.parts[0] === "export" ? "export" : "apps");
    var tabs = [{ id: "apps", label: "Apps" }, { id: "export", label: "Export approved time" }];
    var ready = C.unsynced().length;
    var payrollCards = QB.PAYROLL_CONNECTORS.map(function (k) { var x = s.integrations[k]; var nm = (TS.byId(QB.ADDONS, k) || {}).name || k; return connectorCard(nm, k, x && x.connected, "Export approved hours for completed pay periods."); });
    var apps = h`<div class="qb-grid2">${connectorCard("QuickBooks Online", "qbo", s.qbo.connected, "Import customers, service items and classes. Export approved time as Time Activities or payroll.")}${connectorCard("QuickBooks Desktop", "qbd", s.integrations.qbd.connected, "Web Connector weekly timesheet sync.")}${payrollCards}</div>`;
    var exportTab = h`<div class="qb-card"><div class="qb-card-b">${ready ? QB.alertBox("info", ready + " approved timesheet" + (ready === 1 ? "" : "s") + " are ready to export.") : QB.alertBox("success", "All approved time in range is exported, or nothing is approved yet.")}<p class="qb-sub">Export locks time in QuickBooks Time and marks it exported. Use Unlock exported time to edit again (last 90 days).</p><div class="qb-row2">${field("From", "date", "intFrom", QB.ui_("int:from", QB.period.prev(QB.period.of(TS.clock.today())).from))}${field("To", "date", "intTo", QB.ui_("int:to", QB.period.prev(QB.period.of(TS.clock.today())).to))}</div><div class="qb-actions-row">${QB.btn("Export to QuickBooks Online", "qboExport", {}, { kind: "primary", icon: "upload", disabled: !s.qbo.connected })}${QB.btn("Unlock exported time", "qboUnlock", {}, { icon: "unlock" })}${QB.btn("View sync log", "go", { path: "/integrations/qbo" }, { icon: "list" })}</div></div></div>`;
    return h`${QB.pageHead("Integrations", "", "Connect accounting and payroll apps, then export approved time.")}${QB.tabs("int", tabs, tab)}${tab === "export" ? exportTab : apps}`;
  }

  function connectorCard(title, id, on, desc) {
    var acts = on
      ? h`${QB.btn("Manage", "go", { path: id === "qbo" ? "/integrations/qbo" : "/integrations/" + id }, { kind: "primary" })}${id !== "qbo" ? QB.btn("Disconnect", "intDisc", { k: id }, {}) : QB.btn("Disconnect", "qboDisconnect", {}, {})}`
      : QB.btn("Connect", id === "qbo" ? "qboConnect" : "intConn", { k: id }, { kind: "primary" });
    return h`<section class="qb-card"><header class="qb-card-h"><h2>${title}</h2>${QB.statusBadge(on ? "Active" : "Archived")}</header><div class="qb-card-b"><p class="qb-sub">${desc}</p><div class="qb-actions-row">${acts}</div></div></section>`;
  }

  function field(label, type, name, val) {
    return h`<div class="qb-field"><label class="ts-label">${label}</label><input class="qb-inp" type="${type}" name="${name}" data-chg="intRange" data-end="${name}" value="${val}"></div>`;
  }
  function payField(label, end, k, val) {
    return h`<div class="qb-field"><label class="ts-label">${label}</label><input class="qb-inp" type="date" data-chg="payRange" data-end="${end}" data-k="${k}" value="${val}"></div>`;
  }

  function qboPage(r) {
    var s = QB.st(), tab = QB.tabGet("qbo", r.parts[1] || "status");
    var tabs = [{ id: "status", label: "Connection" }, { id: "import", label: "Import" }, { id: "export", label: "Export preferences" }, { id: "mapping", label: "Payroll mapping" }, { id: "log", label: "Sync log" }];
    var body = tab === "import" ? importTab() : tab === "export" ? exportPrefs() : tab === "mapping" ? mappingTab() : tab === "log" ? logTab() : statusTab();
    return h`<p><a href="#/integrations" class="qb-link" data-act="go" data-path="/integrations">\u2190 All integrations</a></p>${QB.pageHead("QuickBooks Online", s.qbo.connected ? QB.btn("Import now", "qboImport", {}, { icon: "refresh" }) : "", s.qbo.connected ? "Connected to " + s.qbo.company + " \u00b7 Realm " + s.qbo.realm : "Connect to simulate sync with QuickBooks Online.")}${QB.tabs("qbo", tabs, tab)}${body}`;
  }

  function statusTab() {
    var s = QB.st();
    if (!s.qbo.connected) {
      return h`${QB.alertBox("info", "QuickBooks Online is required to use QuickBooks Time. This mock-up simulates OAuth without leaving the page.")}${QB.btn("Connect to QuickBooks Online", "qboConnect", {}, { kind: "primary", icon: "plug" })}`;
    }
    return h`<div class="qb-grid2">${QB.kpi("Company", s.qbo.company, "Realm " + s.qbo.realm)}${QB.kpi("Last sync", QB.fmt.ago(s.qbo.lastSync), "By " + QB.userName(s.qbo.connectedBy))}</div><p>${QB.link("Disconnect", "qboDisconnect", {})}</p>`;
  }

  function importTab() {
    var p = QB.st().qbo.prefs;
    return h`${QB.card("Import from QuickBooks Online", h`<p class="qb-sub">Choose what to pull from QuickBooks Online on each import.</p><div class="qb-checks">${[["importCustomers", "Customers / jobs"], ["importServiceItems", "Service items"], ["importClasses", "Classes"], ["importEmployees", "Employees"], ["importVendors", "Vendors (track time only)"], ["skipInactive", "Skip inactive records"]].map(function (x) { return h`<label class="qb-check"><input type="checkbox" data-chg="qboPref" data-k="${x[0]}" ${p[x[0]] ? raw("checked") : ""}><span>${x[1]}</span></label>`; })}</div>`, QB.btn("Import now", "qboImport", {}, { icon: "refresh" }))}`;
  }

  function exportPrefs() {
    var p = QB.st().qbo.prefs, s = QB.st();
    return QB.card("Export to QuickBooks Online", h`<div class="qb-form"><div class="qb-field"><span class="ts-label">Export as</span>${QB.sel([{ value: "timeActivities", label: "Time Activities" }, { value: "payroll", label: "Payroll totals" }], p.exportAs, { chg: "qboPrefSel", k: "exportAs" })}</div><div class="qb-field"><span class="ts-label">Billable time</span>${QB.sel([{ value: "itemized", label: "Itemized by service item" }, { value: "single", label: "Single line" }], p.billableSettings, { chg: "qboPrefSel", k: "billableSettings" })}</div><label class="qb-check"><input type="checkbox" data-chg="qboPref" data-k="autoExport" ${s.qbo.autoExport ? raw("checked") : ""}><span>Automatically export approved time at end of pay period (simulated)</span></label><div class="qb-field"><label class="ts-label">Export time dated on or after</label><input class="qb-inp" value="${p.exportFrom}" data-chg="qboPref" data-k="exportFrom"></div></div>`, QB.btn("Export All Approved Time", "qboExport", {}, { kind: "primary" }));
  }

  function mappingTab() {
    var s = QB.st(), items = s.qbo.payrollItems;
    return h`<p class="qb-sub">Map each team member's time to QuickBooks payroll items. Overrides by customer are available in the full product.</p><div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Team member</th><th>QBO employee</th><th>Regular</th><th>Overtime</th><th>Double time</th></tr></thead><tbody>${QB.users().map(function (u) { var m = s.qbo.mapping.employees[u.id] || {}; return h`<tr><td>${u.name}</td><td>${u.qboEmployeeId || h`<span class="qb-red">Not mapped</span>`}</td><td>${QB.sel(items.map(function (x) { return { value: x[0], label: x[1] }; }), m.regular || "QBP-REG", { chg: "qboMap", user: u.id, field: "regular" }, "qb-sel-sm")}</td><td>${QB.sel(items.map(function (x) { return { value: x[0], label: x[1] }; }), m.ot || "QBP-OT", { chg: "qboMap", user: u.id, field: "ot" }, "qb-sel-sm")}</td><td>${QB.sel(items.map(function (x) { return { value: x[0], label: x[1] }; }), m.dt || "QBP-DT", { chg: "qboMap", user: u.id, field: "dt" }, "qb-sel-sm")}</td></tr>`; })}</tbody></table></div>`;
  }

  function logTab() {
    var logs = QB.st().qbo.syncLog;
    return h`<div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>When</th><th>Direction</th><th>Level</th><th>Message</th><th></th></tr></thead><tbody>${logs.map(function (l) { return h`<tr><td>${QB.fmt.dt(l.at)}</td><td>${l.dir}</td><td>${QB.statusBadge(l.level === "success" ? "Approved" : l.level === "error" ? "Rejected" : "Submitted")}</td><td>${l.msg}</td><td>${l.fix === "mapping" && !l.resolved ? h`${QB.link("Fix This", "qboFixLog", { id: l.id })} ${l.userId ? QB.link("Exclude user", "qboExcl", { id: l.id, uid: l.userId }) : ""}` : l.fix === "closing" && !l.resolved ? QB.link("View closing date", "go", { path: "/integrations/qbo/export" }) : l.resolved ? "Resolved" : ""}</td></tr>`; })}</tbody></table></div><p class="qb-sub">Closing-date errors require picking export dates after the closing date in QuickBooks Online preferences.</p>`;
  }

  function connectorPage(k) {
    var s = QB.st(), nm = k === "qbd" ? "QuickBooks Desktop" : (TS.byId(QB.ADDONS, k) || {}).name || k, x = k === "qbd" ? s.integrations.qbd : s.integrations[k];
    var pp = QB.period.prev(QB.period.of(TS.clock.today()));
    var from = QB.ui_("pay:" + k + ":from", pp.from), to = QB.ui_("pay:" + k + ":to", pp.to);
    var ready = C.unsynced().length;
    var body;
    if (k === "qbd") {
      body = h`${QB.card("Web Connector", h`<p class="qb-sub">Install the QuickBooks Web Connector on the PC that hosts your company file. Download the .qwc file and enter the authorization code below on the kiosk device screen.</p><p><strong>Authorization code:</strong> <code>NWL-QWC-${s.kiosks[0].id.toUpperCase()}</code></p><label class="qb-check"><input type="checkbox" data-chg="qbdWeekly" ${x.weekly ? raw("checked") : ""}><span>Sync approved timesheets weekly (Sunday night, simulated)</span></label>`, QB.btn("Download .qwc configuration", "qbdDl", {}, { icon: "download" }))}`;
    } else if (k === "gusto") {
      body = h`${QB.card("Export to Gusto", h`<p class="qb-sub">Export approved hours for a <strong>completed</strong> pay period. Use Approve All on the Approvals page first, then export regular, overtime, vacation and sick totals.</p><div class="qb-row2">${payField("From", "pf", k, from)}${payField("To", "pt", k, to)}</div><p class="qb-sub">${ready ? ready + " approved timesheet(s) not yet synced to QuickBooks Online." : "Sample period is ready if time is approved."}</p>`, QB.btn("Export to Gusto", "payExport", { k: k }, { kind: "primary", icon: "upload" }))}`;
    } else if (k === "adp") {
      body = h`${QB.card("Export to ADP RUN", h`<p class="qb-sub">Team members need a Payroll ID on their profile. Export creates a CSV formatted for ADP RUN import.</p><div class="qb-row2">${payField("From", "pf", k, from)}${payField("To", "pt", k, to)}</div>`, QB.btn("Export to ADP RUN", "payExport", { k: k }, { kind: "primary", icon: "upload" }))}`;
    } else {
      body = h`${QB.card("Export to " + nm, h`<p class="qb-sub">Simulated connector. Exports approved hours for the selected pay period as CSV.</p><div class="qb-row2">${payField("From", "pf", k, from)}${payField("To", "pt", k, to)}</div>`, QB.btn("Export approved time", "payExport", { k: k }, { kind: "primary", icon: "upload" }))}`;
    }
    if (!x || !x.connected) body = h`${QB.alertBox("info", "Connect " + nm + " from the Apps tab first.")}${QB.btn("Connect now", "intConn", { k: k }, { kind: "primary" })}`;
    return h`<p><a href="#/integrations" class="qb-link" data-act="go" data-path="/integrations">\u2190 All integrations</a></p>${QB.pageHead(nm, x && x.connected ? QB.statusBadge("Active") : "", "Payroll and accounting export (offline simulation).")}${body}`;
  }

  function payrollExportRows(from, to) {
    return QB.users().filter(function (u) { return u.active && u.access; }).map(function (u) {
      var t = C.hours(u.id, from, to).totals;
      return [u.payrollId || u.empNo, u.lastName, u.firstName, (t.regular / 60).toFixed(2), (t.ot / 60).toFixed(2), (t.dt / 60).toFixed(2), (t.pto / 60).toFixed(2), QB.fmt.range(from, to)];
    });
  }

  QB.chgh("qboPref", function (el) {
    var k = el.getAttribute("data-k"), checked = el.type === "checkbox" ? el.checked : el.value;
    QB.mut(function (s) {
      if (k === "autoExport") s.qbo.autoExport = !!checked;
      else if (el.type === "checkbox") s.qbo.prefs[k] = !!checked;
      else s.qbo.prefs[k] = checked;
    });
  });
  QB.chgh("qboPrefSel", function (el) { QB.mut(function (s) { s.qbo.prefs[el.getAttribute("data-k")] = el.value; }); });

  function billingPage() {
    var b = QB.st().billing, plan = b.plan, seats = QB.users().filter(function (u) { return u.active && u.access; }).length;
    var p = QB.PLANS[plan];
    var cost = (p.base || 0) + seats * (p.perUser || 0);
    return h`${QB.pageHead("Billing and subscription", "", "Plans, payment method and invoices (simulated).")}<div class="qb-grid2">${QB.card("Current plan", h`<p><strong>${plan}</strong> on QuickBooks Online ${b.qboTier}</p><p class="qb-sub">${p.tag}</p><p>${seats} team members with access \u00d7 ${QB.fmt.money(p.perUser)} = ${QB.fmt.money(seats * p.perUser)} / mo<br>Base ${QB.fmt.money(p.base)} / mo</p><p><strong>Estimated ${QB.fmt.money(cost)} / month</strong></p>${QB.btn("Upgrade your plan", "billPlans", {}, { kind: "primary" })}`, "")}${QB.card("Payment", h`<p>${b.paymentMethod}</p><p class="qb-sub">Next charge on ${QB.fmt.date(b.nextBill)}</p>`, "")}</div>`;
  }

  QB.act("qboConnect", function () { var r = Q.connect(QB.me()); if (r.ok) { QB.toast("Connected to QuickBooks Online."); QB.go("/integrations/qbo"); } else if (r.error) QB.err(r.error); });
  QB.act("qboDisconnect", function () { QB.confirm({ title: "Disconnect QuickBooks Online?", message: "Exported time stays in QuickBooks. You can reconnect later.", confirmLabel: "Disconnect", danger: true }).then(function (ok) { if (ok) { Q.disconnect(QB.me()); QB.toast("Disconnected."); QB.render(); } }); });
  QB.act("qboImport", function () { var r = Q.importNow(QB.me()); if (r.ok) QB.toast("Import finished. No changes in the sample company."); });
  QB.act("qboExport", function () {
    var from = QB.ui_("int:from", ""), to = QB.ui_("int:to", "");
    var r = Q.exportApproved(QB.me(), { from: from, to: to });
    if (!r.ok) return QB.err(r.error);
    QB.toast("Exported " + r.count + " timesheet" + (r.count === 1 ? "" : "s") + " to QuickBooks Online.");
    if (r.errors && r.errors.length) QB.toast(r.errors.length + " timesheets could not be exported. Open Payroll mapping.", "error");
  });
  QB.act("qboUnlock", function () {
  QB.formModal({ title: "Unlock exported time", intro: "Unlock time exported in the last 90 days so it can be edited again.", fields: [{ k: "from", label: "From", type: "text" }, { k: "to", label: "To", type: "text" }], values: { from: QB.ui_("int:from", ""), to: QB.ui_("int:to", "") }, submit: "Unlock", onSubmit: function (v) {
      var r = Q.unlockExported(QB.me(), { from: v.from || undefined, to: v.to || undefined });
      if (!r.ok) return r.error;
      QB.toast("Unlocked " + r.count + " timesheet" + (r.count === 1 ? "" : "s") + ".");
    } });
  });
  QB.act("qboFixLog", function (el) { Q.resolveLog(el.getAttribute("data-id")); QB.go("/integrations/qbo/mapping"); });
  QB.act("qboExcl", function (el) {
    var uid = el.getAttribute("data-uid"), lid = el.getAttribute("data-id");
    Q.excludeUser(uid);
    Q.resolveLog(lid);
    QB.toast("Excluded " + QB.userName(uid) + " from QuickBooks export until mapping is fixed.");
    QB.render();
  });
  QB.act("payExport", function (el) {
    var k = el.getAttribute("data-k"), from = QB.ui_("pay:" + k + ":from", ""), to = QB.ui_("pay:" + k + ":to", "");
    if (!from || !to) return QB.err("Choose a from and to date.");
    var head = k === "adp" ? ["Payroll ID", "Last Name", "First Name", "Regular", "Overtime", "Double Time", "PTO", "Period"] : ["Employee ID", "Last", "First", "Regular", "OT", "DT", "Vacation/Sick", "Period"];
    var rows = payrollExportRows(from, to);
    if (!rows.length) return QB.err("No team members to export.");
    QB.csvDownload(k + "-payroll-export.csv", head, rows);
    QB.mut(function (s) {
      s.exports2.push({ id: "ex" + (s.exports2.length + 1), at: QB.nowMin(), target: k, from: from, to: to, count: rows.length });
      QB.sysLog("Payroll export", k + ": " + rows.length + " employees, " + QB.fmt.range(from, to), QB.meId());
    });
    QB.toast("Exported " + rows.length + " rows to " + k + "-payroll-export.csv");
  });
  QB.act("qbdDl", function () {
    var code = "NWL-QWC-" + QB.st().kiosks[0].id.toUpperCase();
    TS.download("northwind-qbwc.qwc", '<?xml version="1.0"?><QBWCXML><AppName>QuickBooks Time</AppName><AppID>time</AppID><OwnerID>{' + code + "}</OwnerID></QBWCXML>", "application/xml");
    QB.toast("Downloaded Web Connector file.");
  });
  QB.chgh("qbdWeekly", function (el) { QB.mut(function (s) { s.integrations.qbd.weekly = el.checked; }); });
  QB.chgh("payRange", function (el) {
    var k = el.getAttribute("data-k"), end = el.getAttribute("data-end");
    QB.setUi("pay:" + k + ":" + (end === "pf" ? "from" : "to"), el.value);
  });
  QB.act("intConn", function (el) {
    var k = el.getAttribute("data-k");
    QB.mut(function (s) { if (s.integrations[k]) s.integrations[k].connected = true; s.addons[k] = true; });
    QB.toast("Connected to " + ((TS.byId(QB.ADDONS, k) || {}).name || k) + " (simulated).");
  });
  QB.act("intDisc", function (el) { var k = el.getAttribute("data-k"); QB.mut(function (s) { if (s.integrations[k]) s.integrations[k].connected = false; }); QB.toast("Disconnected."); });
  QB.chgh("intRange", function (el) { var k = el.getAttribute("data-end") === "intFrom" ? "int:from" : "int:to"; QB.setUi(k, el.value); });
  QB.chgh("qboMap", function (el) {
    var uid = el.getAttribute("data-user"), field = el.getAttribute("data-field");
    QB.mut(function (s) { s.qbo.mapping.employees[uid] = Object.assign({}, s.qbo.mapping.employees[uid] || { qboId: QB.user(uid).qboEmployeeId, payType: "hourly" }); s.qbo.mapping.employees[uid][field] = el.value; });
    QB.toast("Mapping saved.");
  });
  QB.act("billPlans", function () {
    QB.formModal({ title: "Upgrade your plan", size: "md", fields: [{ k: "plan", label: "Plan", type: "radio", options: [{ value: "Premium", label: "Time Premium — $20/mo + $10/user" }, { value: "Elite", label: "Time Elite — $40/mo + $12/user (Projects, geofencing, signatures)" }] }], values: { plan: QB.st().billing.plan }, submit: "Choose plan", onSubmit: function (v) {
      if (v.plan === "Elite" && !QB.plan.elite()) { QB.mut(function (s) { s.billing.plan = "Elite"; s.billing.history.push({ at: QB.nowMin(), plan: "Elite" }); }); QB.toast("Upgraded to Elite. Projects and geofencing are on."); }
      else if (v.plan === "Premium") { QB.mut(function (s) { s.billing.plan = "Premium"; s.billing.history.push({ at: QB.nowMin(), plan: "Premium" }); }); QB.toast("Downgraded to Premium. Elite-only features stop working; history stays."); }
      else QB.toast("You're already on that plan.");
    } });
  });

  /* Classic header: QuickBooks dropdown */
  QB.classicQboMenu = function (anchor) {
    var items = [
      { label: "Launch QuickBooks", onClick: function () { QB.toast("Would open QuickBooks Online in a new tab."); } },
      { label: "Import", onClick: function () { Q.importNow(QB.me()); QB.toast("Import finished."); } },
      { label: "Export All Approved Time", onClick: function () { var pp = QB.period.prev(QB.period.of(TS.clock.today())); var r = Q.exportApproved(QB.me(), { from: pp.from, to: pp.to }); if (r.ok) QB.toast("Exported " + r.count + " timesheets."); else QB.err(r.error); } },
      { label: "Preferences", onClick: function () { QB.go("/integrations/qbo/export"); } },
      { label: "View Sync Log", onClick: function () { QB.go("/integrations/qbo/log"); } },
      { label: "Unlock Exported Time", onClick: function () { QB.acts.qboUnlock(); } },
    ];
    QB.menuAt(anchor, items, { align: "right" });
  };
  QB.act("classicQbo", function (el) { QB.classicQboMenu(el); });
})();