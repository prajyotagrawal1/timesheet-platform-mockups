/* QuickBooks Time mock-up: Team (members, detail, permissions, pay and overtime, time off overrides, groups, CSV import). */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, esc = TS.esc, M = QB.team;
  var TYPE_LABEL = {}; QB.USER_TYPES.forEach(function (t) { TYPE_LABEL[t.id] = t.label; });

  M.can = function (u) { return !!u && (QB.isAdmin(u) || !!u.perms.manage_users); };
  /** Users the actor may manage (all for admins and Manage-users holders). */
  M.statusOf = function (x) { return x.invitePending ? "Invited" : !x.active ? "Archived" : !x.access ? "Access off" : "Active"; };
  QB.statusTone.Invited = "amber"; QB.statusTone["Access off"] = "red";

  QB.view("team", {
    title: "Team",
    can: function (u) { return QB.hasWeb(u) && M.can(u); },
    render: function (r) {
      var isTab = QB.routeTab(r, "tm", { groups: "groups", permissions: "perms" });
      if (r.parts[0] && !isTab) { var x = QB.user(r.parts[0]); if (x) return detail(x); return QB.emptyState("users", "Team member not found", "They may have been deleted.", QB.btn("Back to team", "tmBack")); }
      var tabs = [{ id: "members", label: "Team members" }, { id: "groups", label: "Groups" }, { id: "perms", label: "Permissions" }];
      var tab = QB.tabGet("tm", "members");
      return h`${QB.pageHead("Team", "", "Add people, set permissions and organise them into groups.")}${QB.tabs("tm", tabs, tab)}${tab === "groups" ? groupsHtml() : tab === "perms" ? permsHtml() : listHtml()}`;
    },
  });
  QB.act("tmBack", function () { QB.go("/team"); });
  QB.act("tmOpen", function (el) { QB.go("/team/" + el.getAttribute("data-id")); });

  /* ---------------- members list ---------------- */
  function filtered() {
    var s = QB.st(), q = (QB.ui_("tm:q", "") || "").toLowerCase(), g = QB.ui_("tm:group", "all"), ty = QB.ui_("tm:type", "all"), st = QB.ui_("tm:status", "active");
    return s.users.filter(function (x) {
      if (st === "active" && (!x.active || x.invitePending)) return false;
      if (st === "archived" && x.active) return false;
      if (st === "invited" && !x.invitePending) return false;
      if (g !== "all" && x.group !== g) return false;
      if (ty !== "all" && x.userType !== ty) return false;
      return !q || (x.name + " " + x.email + " " + x.username + " " + x.empNo).toLowerCase().indexOf(q) !== -1;
    });
  }
  function listHtml() {
    var s = QB.st(), me = QB.me(), rows = QB.sorted("tm", filtered(), { name: function (x) { return x.lastName + x.firstName; }, group: function (x) { return (TS.byId(s.groups, x.group) || {}).name || ""; }, type: function (x) { return x.userType; }, last: function (x) { return x.lastActive || ""; } }, "name");
    var sel = QB.ui_("tm:sel", []);
    var tools = h`<div class="qb-toolbar"><span class="qb-search">${QB.icon("search", 14)}<input class="qb-inp qb-inp-sm" type="search" placeholder="Search team members" aria-label="Search team members" data-fk="tm-q" data-inp="tmQ" value="${QB.ui_("tm:q", "")}"></span>${QB.sel([{ value: "all", label: "All groups" }].concat(s.groups.map(function (g) { return { value: g.id, label: g.name }; })), QB.ui_("tm:group", "all"), { chg: "tmF", key: "group" }, "qb-sel-sm")}${QB.sel([{ value: "all", label: "All types" }].concat(QB.USER_TYPES.map(function (t) { return { value: t.id, label: t.label }; })), QB.ui_("tm:type", "all"), { chg: "tmF", key: "type" }, "qb-sel-sm")}${QB.sel([{ value: "active", label: "Active" }, { value: "invited", label: "Invited" }, { value: "archived", label: "Archived" }, { value: "all", label: "Everyone" }], QB.ui_("tm:status", "active"), { chg: "tmF", key: "status" }, "qb-sel-sm")}<span class="qb-spacer"></span>${QB.btn("Import CSV", "tmImport", {}, { icon: "upload" })}${QB.btn("Export CSV", "tmExport", {}, { icon: "download" })}${QB.btn("Add team member", "tmAdd", {}, { kind: "primary", icon: "plus" })}</div>`;
    var bulk = sel.length ? h`<div class="qb-bulk">${sel.length} selected ${QB.btn("Change group", "tmBulkGroup")}${QB.btn("Archive", "tmBulkArchive")}${QB.btn("Clear", "tmSelClear")}</div>` : "";
    var allSel = rows.length && rows.every(function (x) { return sel.indexOf(x.id) !== -1; });
    return h`${tools}${bulk}${rows.length ? h`<div class="qb-tablewrap"><table class="qb-table"><thead><tr><th class="qb-cb"><input type="checkbox" data-act="tmSelAll" aria-label="Select all" ${allSel ? raw("checked") : ""}></th>${QB.sortHead("tm", "name", "Name")}<th>Email</th>${QB.sortHead("tm", "group", "Group")}${QB.sortHead("tm", "type", "Type")}<th>Access</th><th>Status</th>${QB.sortHead("tm", "last", "Last active")}</tr></thead><tbody>${rows.map(function (x) {
      var g = TS.byId(s.groups, x.group), acc = [];
      if (x.perms.mobile) acc.push("App"); if (x.perms.manage_my_timesheets) acc.push("Web"); if (x.perms.pin_login) acc.push("Kiosk");
      return h`<tr class="${x.active ? "" : "is-archived"}"><td class="qb-cb"><input type="checkbox" data-act="tmSel" data-id="${x.id}" aria-label="Select ${x.name}" ${sel.indexOf(x.id) !== -1 ? raw("checked") : ""}></td><td><span class="qb-who">${QB.avatar(x, 26)} <button type="button" class="qb-link-btn" data-act="tmOpen" data-id="${x.id}">${x.name}</button></span><div class="qb-sub">${x.title || ""}</div></td><td>${x.email}</td><td>${g ? g.name : ""}</td><td>${TYPE_LABEL[x.userType]}${x.role === "contractor" ? " (contractor)" : ""}</td><td>${acc.join(", ") || "None"}</td><td>${QB.statusBadge(M.statusOf(x))}</td><td>${x.lastActive ? QB.fmt.ago(x.lastActive) : "Never"}</td></tr>`;
    })}</tbody></table></div><p class="qb-sub">${rows.length} team member${rows.length === 1 ? "" : "s"}${me ? "" : ""}</p>` : QB.emptyState("users", "No team members match", "Change the filters or add a team member.")}`;
  }
  QB.inph("tmQ", function (el) { QB.setUi("tm:q", el.value); QB.requestRender(); });
  QB.chgh("tmF", function (el) { QB.setUi("tm:" + el.getAttribute("data-key"), el.value); QB.setUi("tm:sel", []); QB.render(); });
  QB.act("tmSel", function (el) { var id = el.getAttribute("data-id"), sel = QB.ui_("tm:sel", []).slice(), i = sel.indexOf(id); if (i === -1) sel.push(id); else sel.splice(i, 1); QB.setUi("tm:sel", sel); QB.render(); });
  QB.act("tmSelAll", function (el) { QB.setUi("tm:sel", el.checked ? filtered().map(function (x) { return x.id; }) : []); QB.render(); });
  QB.act("tmSelClear", function () { QB.setUi("tm:sel", []); QB.render(); });
  QB.act("tmBulkGroup", function () {
    var s = QB.st();
    QB.formModal({ title: "Change group", fields: [{ k: "group", label: "Group", type: "select", options: s.groups.map(function (g) { return { value: g.id, label: g.name }; }) }], values: {}, onSubmit: function (v) { var ids = QB.ui_("tm:sel", []); QB.mut(function (st) { ids.forEach(function (id) { TS.byId(st.users, id).group = v.group; }); }); QB.setUi("tm:sel", []); QB.toast("Moved " + ids.length + " team members."); } });
  });
  QB.act("tmBulkArchive", function () {
    var ids = QB.ui_("tm:sel", []).filter(function (id) { return id !== QB.meId(); });
    if (!ids.length) return QB.err("You can't archive yourself.");
    var running = ids.filter(function (id) { return QB.clock.status(id).state !== "out"; });
    if (running.length) return QB.err(QB.userName(running[0]) + " is clocked in. Clock them out before archiving.");
    QB.confirm({ title: "Archive " + ids.length + " team members?", message: "They lose access but their time stays in reports. You can restore them any time.", confirmLabel: "Archive" }).then(function (ok) { if (!ok) return; QB.mut(function (st) { ids.forEach(function (id) { var x = TS.byId(st.users, id); x.active = false; x.access = false; }); }); QB.setUi("tm:sel", []); QB.toast("Archived " + ids.length + " team members."); });
  });
  QB.act("tmExport", function () {
    var s = QB.st();
    QB.csvDownload("team.csv", ["First name", "Last name", "Email", "User name", "Group", "Type", "Title", "Employee number", "Hourly rate", "Status"], filtered().map(function (x) { return [x.firstName, x.lastName, x.email, x.username, (TS.byId(s.groups, x.group) || {}).name, TYPE_LABEL[x.userType], x.title, x.empNo, QB.canSeePay(QB.me()) ? x.payRate : "", M.statusOf(x)]; }));
  });

  /* ---------------- add / import ---------------- */
  function newPin() { var s = QB.st(), pin; do { pin = String(1000 + Math.floor((s.users.length * 7919 + Math.random() * 9000) % 9000)); } while (s.users.some(function (x) { return x.kioskPin === pin; })); return pin; }
  function mkUser(v) {
    var s = QB.st(), type = v.userType || "worker", perms = QB.defaultPerms(type);
    var emp = String(Math.max.apply(null, s.users.map(function (x) { return parseInt(x.empNo, 10) || 0; })) + 1);
    return { id: QB.nextId("u"), name: v.firstName + " " + v.lastName, firstName: v.firstName, lastName: v.lastName, email: v.email, username: v.username || (v.firstName[0] + v.lastName).toLowerCase().replace(/[^a-z0-9]/g, ""), title: v.title || "", group: v.group || (s.groups[0] || {}).id, userType: type, perms: perms, access: true, active: true, empNo: emp, payrollId: "NWL" + emp, hired: TS.clock.today(), payRate: v.payRate || 0, per: "hour", salaried: false, exempt: false, phone: v.phone || "", kioskPin: newPin(), pinSet: false, tz: s.company.timezone || "America/Chicago", role: "employee", trackTimeOnly: false, locationTracking: "inherit", overtime: { mode: "company", custom: { weekly: 40, daily: 8, dtOn: false, dt: 12, california: false } }, notif: { override: false, clockIn: true, clockOut: true, channels: ["push", "email"] }, customFieldValues: {}, lastActive: null, homeSite: "", color: null, favorites: [], qboEmployeeId: null, qboType: "employee", timeOffOverrides: {}, invitePending: !!v.invite };
  }
  function addFields() {
    var s = QB.st();
    return [{ k: "firstName", label: "First name", required: true, half: true, maxlength: 40 }, { k: "lastName", label: "Last name", required: true, half: true, maxlength: 40 },
      { k: "email", label: "Email", type: "email", required: true }, { k: "title", label: "Job title", half: true }, { k: "phone", label: "Mobile phone", half: true },
      { k: "userType", label: "Type", type: "select", options: QB.USER_TYPES.map(function (t) { return { value: t.id, label: t.label }; }), half: true }, { k: "group", label: "Group", type: "select", options: s.groups.map(function (g) { return { value: g.id, label: g.name }; }), half: true },
      QB.canSeePay(QB.me()) ? { k: "payRate", label: "Hourly pay rate ($)", type: "number", min: 0, step: "0.01" } : { k: "payRate", label: "", type: "html", html: "" },
      { k: "invite", label: "Send an invitation email now", type: "checkbox" }];
  }
  function emailTaken(email, except) { return QB.st().users.some(function (x) { return x.id !== except && x.email.toLowerCase() === email.toLowerCase(); }); }
  QB.act("tmAdd", function () {
    QB.formModal({ title: "Add team member", size: "md", fields: addFields(), values: { userType: "worker", invite: true, payRate: "" }, submit: "Add", onSubmit: function (v) {
      if (emailTaken(v.email)) return "A team member with that email already exists.";
      var u = mkUser(v);
      QB.mut(function (st) { st.users.push(u); });
      QB.sysLog("Team member added", u.name);
      QB.toast(u.name + " added." + (v.invite ? " An invitation was sent to " + u.email + "." : ""));
      QB.go("/team/" + u.id);
    } });
  });
  QB.act("tmImport", function () {
    QB.infoModal("Import team members from CSV", h`<p>Columns: <code>First name, Last name, Email, Group, Type, Hourly rate</code>. Type is Worker, Custom, Payroll Manager or Administrator. Groups that don't exist are created.</p>`, "md", [{ label: "Download template", onClick: function () { TS.download("team-template.csv", "First name,Last name,Email,Group,Type,Hourly rate\nJamie,Fox,jamie.fox@northwindlabs.example,Support,Worker,24\n", "text/csv"); QB.toast("Downloaded team-template.csv"); return false; } }, { label: "Choose file", primary: true, onClick: function () { QB.pickFiles({ accept: ".csv,text/csv" }, function (o, files) { QB.readText(files[0], function (t) { importUsers(QB.parseCsv(t)); }); }); } }]);
  });
  function importUsers(rows) {
    var head = (rows.shift() || []).map(function (x) { return x.trim().toLowerCase(); });
    var ix = function (n) { return head.indexOf(n); }, iF = ix("first name"), iL = ix("last name"), iE = ix("email"), iG = ix("group"), iT = ix("type"), iR = ix("hourly rate");
    if (iF === -1 || iL === -1 || iE === -1) return QB.err("The file needs First name, Last name and Email columns.");
    var ok = [], bad = [], seen = {};
    rows.forEach(function (r, i) {
      var f = (r[iF] || "").trim(), l = (r[iL] || "").trim(), e = (r[iE] || "").trim(), n = i + 2;
      if (!f || !l) return bad.push("Row " + n + ": first and last name are required");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return bad.push("Row " + n + ": " + (e || "email") + " isn't a valid email");
      if (emailTaken(e) || seen[e.toLowerCase()]) return bad.push("Row " + n + ": " + e + " already exists");
      var ty = iT === -1 ? "worker" : (QB.USER_TYPES.filter(function (t) { return t.label.toLowerCase() === (r[iT] || "").trim().toLowerCase() || t.id === (r[iT] || "").trim().toLowerCase(); })[0] || {}).id;
      if (!ty) return bad.push("Row " + n + ": unknown type " + r[iT]);
      var rate = iR !== -1 && r[iR] ? Number(r[iR]) : 0;
      if (isNaN(rate) || rate < 0) return bad.push("Row " + n + ": hourly rate isn't a number");
      seen[e.toLowerCase()] = 1; ok.push({ firstName: f, lastName: l, email: e, group: iG === -1 ? "" : (r[iG] || "").trim(), userType: ty, payRate: rate });
    });
    TS.ui.modal({ title: "Import preview", size: "md", cls: "qb-modal", body: h`<p><strong>${ok.length}</strong> team member${ok.length === 1 ? "" : "s"} ready.${bad.length ? " " + bad.length + " skipped." : ""}</p>${ok.length ? h`<table class="qb-table"><thead><tr><th>Name</th><th>Email</th><th>Type</th></tr></thead><tbody>${ok.slice(0, 8).map(function (x) { return h`<tr><td>${x.firstName} ${x.lastName}</td><td>${x.email}</td><td>${TYPE_LABEL[x.userType]}</td></tr>`; })}</tbody></table>` : ""}${bad.length ? h`<ul class="qb-errlist">${bad.slice(0, 8).map(function (b) { return h`<li>${b}</li>`; })}</ul>` : ""}`, actions: [{ label: "Cancel" }, { label: "Import " + ok.length, primary: true, onClick: function () {
      if (!ok.length) { QB.err("There are no valid rows to import."); return false; }
      QB.mut(function (st) { ok.forEach(function (x) { var g = st.groups.filter(function (q) { return q.name.toLowerCase() === x.group.toLowerCase(); })[0]; if (!g && x.group) { g = { id: QB.nextId("g"), name: x.group, managerIds: [] }; st.groups.push(g); } var u = mkUser(Object.assign({ invite: true }, x, { group: g ? g.id : undefined })); st.users.push(u); }); });
      QB.toast("Imported " + ok.length + " team members. Invitations were sent.");
    } }] });
  }

  /* ---------------- detail ---------------- */
  function row(label, val) { return h`<dt>${label}</dt><dd>${val === "" || val == null ? "\u2014" : val}</dd>`; }
  function detail(x) {
    var s = QB.st(), me = QB.me(), pay = QB.canSeePay(me), g = TS.byId(s.groups, x.group), self = x.id === me.id;
    var cfs = s.customFields.filter(function (f) { return f.scope === "user" && f.active; });
    var perms = QB.PERMS.filter(function (p) { return x.perms[p.k]; }).map(function (p) { return p.label; });
    var overs = Object.keys(x.timeOffOverrides || {}).filter(function (k) { return Object.keys(x.timeOffOverrides[k]).length; });
    var head = h`<p><a href="#/team" class="qb-link" data-act="tmBack">\u2190 All team members</a></p>${QB.pageHead(x.name, h`${QB.statusBadge(M.statusOf(x))}${x.invitePending ? QB.btn("Resend invite", "tmResend", { id: x.id }) : ""}${x.invitePending ? QB.btn("Simulate: accept invite", "tmAccept", { id: x.id }) : ""}${x.active ? "" : QB.btn("Restore", "tmRestore", { id: x.id })}`, (x.title || "") + (g ? " \u00b7 " + g.name : ""))}`;
    var cards = [
      QB.card("Profile", h`<dl class="qb-dl">${row("Name", x.name)}${row("Email", x.email)}${row("User name", x.username)}${row("Mobile phone", x.phone)}${row("Job title", x.title)}${row("Group", g && g.name)}${row("Employee number", x.empNo)}${row("Payroll ID", x.payrollId)}${row("Hire date", x.hired && QB.fmt.date(x.hired))}${row("Role", x.role === "contractor" ? "Contractor" : "Employee")}</dl>`, QB.btn("Edit", "tmEdit", { id: x.id }, { icon: "edit" })),
      QB.card("Permissions", h`<p><strong>${TYPE_LABEL[x.userType]}</strong>${x.trackTimeOnly ? " \u00b7 Track time only" : ""}</p><ul class="qb-bullets">${perms.length ? perms.map(function (p) { return h`<li>${p}</li>`; }) : h`<li>No special permissions</li>`}</ul><dl class="qb-dl">${row("View schedule", { own: "Own", group: "Group", company: "Company" }[x.perms.view_schedule])}${row("Manage schedule", { none: "None", own: "Own", group: "Group", company: "Company" }[x.perms.manage_schedule])}${row("Manages groups", QB.managedGroups(x.id).map(function (q) { return q.name; }).join(", "))}</dl>`, QB.btn("Edit", "tmPerms", { id: x.id }, { icon: "edit" })),
      QB.card("Pay and overtime", h`<dl class="qb-dl">${row("Pay rate", pay ? QB.fmt.money(x.payRate) + " / " + (x.per === "year" ? "year" : "hour") : "Hidden")}${row("Pay type", x.salaried ? "Salaried" : "Hourly")}${row("Overtime exempt", x.exempt ? "Yes" : "No")}${row("Overtime rules", x.overtime.mode === "custom" ? "Custom: over " + x.overtime.custom.weekly + " h/week, " + x.overtime.custom.daily + " h/day" : "Company rules")}${row("Pay Rate Engine set", s.settings.payroll.usePRE ? ((s.settings.pre.assignedSets || {})[x.id] ? "Assigned" : "Default") : "Not enabled")}</dl>`, QB.btn("Edit", "tmPay", { id: x.id }, { icon: "edit" })),
      QB.card("Time tracking", h`<dl class="qb-dl">${row("Mobile app", x.perms.mobile ? "On" : "Off")}${row("Web time entry", x.perms.manage_my_timesheets ? "On" : "Off")}${row("Kiosk", x.perms.pin_login ? "On, PIN " + (x.pinSet ? "set" : "not yet set") : "Off")}${row("Location tracking", { inherit: "Company setting", required: "Required", optional: "Optional", off: "Off" }[x.locationTracking])}${row("Notifications", x.notif.override ? "Own settings (" + x.notif.channels.join(", ") + ")" : "Company settings")}</dl>${QB.btn("Reset kiosk PIN", "tmPin", { id: x.id })} ${self ? "" : QB.btn("Reset password", "tmReset", { id: x.id })}`, QB.btn("Edit", "tmTrack", { id: x.id }, { icon: "edit" })),
    ];
    if (QB.addon("timeOffCodes")) cards.push(QB.card("Time off policy overrides", overs.length ? h`<ul class="qb-bullets">${overs.map(function (k) { var c = TS.byId(s.timeOffCodes, k); return h`<li><strong>${c.name}</strong>: ${QB.to.policyText(QB.calc.policy(x, c))}</li>`; })}</ul>` : h`<p class="qb-sub">Follows the company policy for every time off type.</p>`, QB.btn("Edit", "tmTimeOff", { id: x.id }, { icon: "edit" })));
    if (cfs.length && QB.addon("customFields")) cards.push(QB.card("Custom fields", h`<dl class="qb-dl">${cfs.map(function (f) { return row(f.name, (x.customFieldValues || {})[f.id]); })}</dl>`, QB.btn("Edit", "tmCf", { id: x.id }, { icon: "edit" })));
    if (s.qbo.connected) cards.push(QB.card("QuickBooks Online", h`<dl class="qb-dl">${row("Linked as", x.qboEmployeeId ? (x.qboType === "vendor" ? "Vendor " : "Employee ") + x.qboEmployeeId : "Not linked")}</dl><p class="qb-sub">Matching runs by name when you export. Unlinked people are created in QuickBooks.</p>`));
    var danger = h`<div class="qb-card"><div class="qb-card-b qb-actions-row">${x.active && !self ? QB.btn("Archive", "tmArchive", { id: x.id }) : ""}${!x.active ? QB.btn("Delete permanently", "tmDelete", { id: x.id }, { kind: "danger" }) : ""}${self ? h`<span class="qb-sub">You can't archive your own account.</span>` : ""}</div></div>`;
    return h`${head}<div class="qb-grid2e">${cards}</div>${danger}`;
  }
  QB.act("tmEdit", function (el) {
    var x = QB.user(el.getAttribute("data-id")), s = QB.st();
    QB.formModal({ title: "Edit " + x.name, size: "md", values: { firstName: x.firstName, lastName: x.lastName, email: x.email, username: x.username, phone: x.phone, title: x.title, group: x.group, empNo: x.empNo, payrollId: x.payrollId, hired: x.hired, role: x.role }, fields: [
      { k: "firstName", label: "First name", required: true, half: true }, { k: "lastName", label: "Last name", required: true, half: true }, { k: "email", label: "Email", type: "email", required: true }, { k: "username", label: "User name", required: true, half: true, maxlength: 30 }, { k: "phone", label: "Mobile phone", half: true },
      { k: "title", label: "Job title", half: true }, { k: "group", label: "Group", type: "select", half: true, options: s.groups.map(function (g) { return { value: g.id, label: g.name }; }) }, { k: "empNo", label: "Employee number", half: true }, { k: "payrollId", label: "Payroll ID", half: true }, { k: "hired", label: "Hire date", type: "date" },
      { k: "role", label: "Role", type: "select", options: [{ value: "employee", label: "Employee" }, { value: "contractor", label: "Contractor" }] }], onSubmit: function (v) {
        if (emailTaken(v.email, x.id)) return "Another team member already uses that email.";
        if (s.users.some(function (y) { return y.id !== x.id && y.username.toLowerCase() === v.username.toLowerCase(); })) return "That user name is taken.";
        QB.mut(function (st) { var u = TS.byId(st.users, x.id); Object.assign(u, v, { name: v.firstName + " " + v.lastName }); });
        QB.toast("Saved."); } });
  });
  QB.act("tmPerms", function (el) {
    var x = QB.user(el.getAttribute("data-id")), s = QB.st(), me = QB.me();
    var list = QB.PERMS.filter(function (p) { return !p.adminOnly || QB.isAdmin(me); });
    QB.formModal({ title: "Permissions: " + x.name, size: "lg", values: { userType: x.userType, perms: QB.PERMS.filter(function (p) { return x.perms[p.k]; }).map(function (p) { return p.k; }), vs: x.perms.view_schedule, ms: x.perms.manage_schedule, groups: QB.managedGroups(x.id).map(function (g) { return g.id; }), tto: x.trackTimeOnly ? "1" : "" }, fields: [
      { k: "userType", label: "Type", type: "select", options: QB.USER_TYPES.map(function (t) { return { value: t.id, label: t.label }; }), help: "Changing the type resets the permissions to that type's defaults. You can adjust them below." },
      { k: "perms", label: "Permissions", type: "multicheck", options: list.map(function (p) { return { value: p.k, label: p.label }; }) },
      { k: "vs", label: "Can view schedule for", type: "select", options: QB.VIEW_SCHEDULE.map(function (a) { return { value: a[0], label: a[1] }; }), half: true }, { k: "ms", label: "Can manage schedule for", type: "select", options: QB.MANAGE_SCHEDULE.map(function (a) { return { value: a[0], label: a[1] }; }), half: true },
      { k: "groups", label: "Manages these groups", type: "multicheck", options: s.groups.map(function (g) { return { value: g.id, label: g.name }; }), help: "Managers can see and approve time for the groups they manage." },
      { k: "tto", label: "Track time only (can't see anyone's schedule, pay or reports, and can't edit their own time)", type: "checkbox" }],
      onOpen: function (hd) { var b = hd.body; b.querySelector('[name="userType"]').addEventListener("change", function (e) { var d = QB.defaultPerms(e.target.value); b.querySelectorAll('input[name="perms"]').forEach(function (c) { c.checked = !!d[c.value]; }); b.querySelector('[name="vs"]').value = d.view_schedule; b.querySelector('[name="ms"]').value = d.manage_schedule; }); },
      onSubmit: function (v) {
        var admins = s.users.filter(function (y) { return y.active && QB.isAdmin(y); });
        var willBeAdmin = v.userType === "admin" || (v.perms.indexOf("admin") !== -1);
        if (QB.isAdmin(x) && !willBeAdmin && admins.length === 1) return "At least one active administrator is required.";
        if (x.id === me.id && QB.isAdmin(x) && !willBeAdmin) return "You can't remove your own administrator access.";
        QB.mut(function (st) {
          var u = TS.byId(st.users, x.id); u.userType = v.userType;
          QB.PERMS.forEach(function (p) { if (!p.adminOnly || QB.isAdmin(me)) u.perms[p.k] = v.perms.indexOf(p.k) !== -1; });
          if (v.userType === "admin") QB.PERMS.forEach(function (p) { u.perms[p.k] = true; });
          u.perms.view_schedule = v.vs; u.perms.manage_schedule = v.ms; u.trackTimeOnly = !!v.tto;
          st.groups.forEach(function (g) { var i = g.managerIds.indexOf(u.id); if (v.groups.indexOf(g.id) !== -1 && i === -1) g.managerIds.push(u.id); if (v.groups.indexOf(g.id) === -1 && i !== -1) g.managerIds.splice(i, 1); });
        });
        QB.sysLog("Permissions changed", x.name);
        QB.toast("Permissions saved."); } });
  });
  QB.act("tmPay", function (el) {
    var x = QB.user(el.getAttribute("data-id")), pay = QB.canSeePay(QB.me());
    var fields = [];
    if (pay) fields.push({ k: "payRate", label: "Pay rate ($)", type: "number", min: 0, step: "0.01", half: true }, { k: "per", label: "Per", type: "select", half: true, options: [{ value: "hour", label: "Hour" }, { value: "year", label: "Year" }] });
    fields.push({ k: "salaried", label: "Salaried", type: "checkbox" }, { k: "exempt", label: "Exempt from overtime", type: "checkbox" }, { k: "otMode", label: "Overtime rules", type: "radio", options: [{ value: "company", label: "Use company rules" }, { value: "custom", label: "Custom for this person" }] },
      { k: "weekly", label: "Weekly overtime after (hours)", type: "number", min: 0, max: 168, half: true }, { k: "daily", label: "Daily overtime after (hours)", type: "number", min: 0, max: 24, half: true }, { k: "dtOn", label: "Double time", type: "checkbox", half: true }, { k: "dt", label: "Double time after (hours/day)", type: "number", min: 0, max: 24, half: true }, { k: "california", label: "California overtime rules", type: "checkbox" });
    QB.formModal({ title: "Pay and overtime: " + x.name, size: "md", fields: fields, values: { payRate: x.payRate, per: x.per, salaried: x.salaried, exempt: x.exempt, otMode: x.overtime.mode, weekly: x.overtime.custom.weekly, daily: x.overtime.custom.daily, dtOn: x.overtime.custom.dtOn, dt: x.overtime.custom.dt, california: x.overtime.custom.california },
      onOpen: function (hd) { var b = hd.body; function sync() { var c = b.querySelector('input[name="otMode"]:checked').value === "custom"; ["weekly", "daily", "dtOn", "dt", "california"].forEach(function (k) { b.querySelector('[data-field="' + k + '"]').hidden = !c; }); } b.addEventListener("change", sync); sync(); },
      onSubmit: function (v) {
        QB.mut(function (st) { var u = TS.byId(st.users, x.id); if (pay) { u.payRate = v.payRate || 0; u.per = v.per; } u.salaried = !!v.salaried; u.exempt = !!v.exempt; u.overtime = { mode: v.otMode, custom: { weekly: v.weekly || 0, daily: v.daily || 0, dtOn: !!v.dtOn, dt: v.dt || 12, california: !!v.california } }; });
        QB.toast("Saved. Overtime recalculates immediately."); } });
  });
  QB.act("tmTrack", function (el) {
    var x = QB.user(el.getAttribute("data-id"));
    QB.formModal({ title: "Time tracking: " + x.name, size: "md", values: { mobile: x.perms.mobile, web: x.perms.manage_my_timesheets, kiosk: x.perms.pin_login, loc: x.locationTracking, access: x.access, ov: x.notif.override ? "1" : "", ch: x.notif.channels.slice() }, fields: [
      { k: "access", label: "Can sign in", type: "checkbox" }, { k: "mobile", label: "Mobile app time entry", type: "checkbox" }, { k: "web", label: "Web time entry", type: "checkbox" }, { k: "kiosk", label: "Time Kiosk (PIN)", type: "checkbox" },
      { k: "loc", label: "Location tracking", type: "select", options: [{ value: "inherit", label: "Use company setting" }, { value: "required", label: "Required" }, { value: "optional", label: "Optional" }, { value: "off", label: "Off" }] },
      { k: "ov", label: "Use own notification channels", type: "checkbox" }, { k: "ch", label: "Channels", type: "multicheck", options: [{ value: "push", label: "Push" }, { value: "email", label: "Email" }, { value: "sms", label: "Text message" }] }],
      onSubmit: function (v) {
        if (x.id === QB.meId() && !v.access) return "You can't turn off your own access.";
        QB.mut(function (st) { var u = TS.byId(st.users, x.id); u.access = !!v.access; u.perms.mobile = !!v.mobile; u.perms.manage_my_timesheets = !!v.web; u.perms.pin_login = !!v.kiosk; u.locationTracking = v.loc; u.notif.override = !!v.ov; u.notif.channels = v.ch.length ? v.ch : ["email"]; });
        QB.toast("Saved."); } });
  });
  QB.act("tmCf", function (el) {
    var x = QB.user(el.getAttribute("data-id")), cfs = QB.st().customFields.filter(function (f) { return f.scope === "user" && f.active; });
    var vals = {}; cfs.forEach(function (f) { vals["cf_" + f.id] = (x.customFieldValues || {})[f.id] || ""; });
    QB.formModal({ title: "Custom fields: " + x.name, values: vals, fields: cfs.map(function (f) { return f.type === "dropdown" ? { k: "cf_" + f.id, label: f.name, type: "select", options: [{ value: "", label: "(none)" }].concat(f.options.map(function (o) { return { value: o, label: o }; })), required: f.required } : { k: "cf_" + f.id, label: f.name, required: f.required, maxlength: 120 }; }), onSubmit: function (v) { QB.mut(function (st) { var u = TS.byId(st.users, x.id); cfs.forEach(function (f) { u.customFieldValues[f.id] = v["cf_" + f.id]; }); }); QB.toast("Saved."); } });
  });
  QB.act("tmTimeOff", function (el) {
    var x = QB.user(el.getAttribute("data-id")), s = QB.st();
    var fields = [], vals = {};
    s.timeOffCodes.forEach(function (c) {
      var ov = (x.timeOffOverrides || {})[c.id], p = QB.calc.policy(x, c);
      vals["on_" + c.id] = ov && Object.keys(ov).length ? "1" : ""; vals["max_" + c.id] = p.maxBalance; vals["amt_" + c.id] = c.accrual.method === "hoursWorked" ? p.accrueHours : p.hours;
      fields.push({ k: "on_" + c.id, label: c.name + ": override the company policy (" + QB.to.policyText(c.accrual) + ")", type: "checkbox" });
      if (c.accrual.method === "yearly" || c.accrual.method === "perPayPeriod" || c.accrual.method === "hoursWorked") fields.push({ k: "amt_" + c.id, label: c.name + (c.accrual.method === "hoursWorked" ? ": hours earned per " + c.accrual.perHours + " h worked" : ": hours granted"), type: "number", min: 0, step: "0.25", half: true });
      fields.push({ k: "max_" + c.id, label: c.name + ": maximum balance", type: "number", min: 0, step: "1", half: true });
    });
    QB.formModal({ title: "Time off overrides: " + x.name, size: "md", fields: fields, values: vals, onOpen: function (hd) { var b = hd.body; function sync() { s.timeOffCodes.forEach(function (c) { var on = b.querySelector('[name="on_' + c.id + '"]').checked; ["amt_", "max_"].forEach(function (p) { var f = b.querySelector('[data-field="' + p + c.id + '"]'); if (f) f.hidden = !on; }); }); } b.addEventListener("change", sync); sync(); },
      onSubmit: function (v) {
        QB.mut(function (st) { var u = TS.byId(st.users, x.id); u.timeOffOverrides = {}; s.timeOffCodes.forEach(function (c) { if (!v["on_" + c.id]) return; var o = { maxBalance: v["max_" + c.id] || 0 }; if (c.accrual.method === "hoursWorked") o.accrueHours = v["amt_" + c.id] || 0; else if (v["amt_" + c.id] !== undefined && v["amt_" + c.id] !== "") o.hours = v["amt_" + c.id]; u.timeOffOverrides[c.id] = o; }); });
        QB.toast("Time off policy saved."); } });
  });
  QB.act("tmResend", function (el) { QB.toast("Invitation re-sent to " + QB.user(el.getAttribute("data-id")).email + "."); });
  QB.act("tmAccept", function (el) {
    var id = el.getAttribute("data-id");
    QB.formModal({ title: "Simulate: " + QB.userName(id) + " accepts the invite", intro: "This stands in for the person opening the email and choosing a password.", fields: [{ k: "pw", label: "Choose a password", type: "password", required: true }], submit: "Accept invite", onSubmit: function (v) { var min = QB.st().settings.security.passwordMin; if (v.pw.length < min) return "Password must be at least " + min + " characters."; QB.mut(function (st) { TS.byId(st.users, id).invitePending = false; st.passwords = st.passwords || {}; st.passwords[id] = v.pw; }); QB.toast("Invite accepted. They can sign in now."); } });
  });
  QB.act("tmPin", function (el) {
    var id = el.getAttribute("data-id");
    QB.formModal({ title: "Reset kiosk PIN", fields: [{ k: "pin", label: "New 4 to 6 digit PIN", required: true, maxlength: 6, attrs: ' inputmode="numeric" autocomplete="off"' }], onSubmit: function (v) { if (!/^\d{4,6}$/.test(v.pin)) return "Use 4 to 6 digits."; if (QB.st().users.some(function (y) { return y.id !== id && y.kioskPin === v.pin; })) return "That PIN is already used by someone else. Pick another."; QB.mut(function (st) { var u = TS.byId(st.users, id); u.kioskPin = v.pin; u.pinSet = true; }); QB.toast("PIN updated."); } });
  });
  QB.act("tmReset", function (el) { var u = QB.user(el.getAttribute("data-id")); QB.mut(function (st) { st.passwords = st.passwords || {}; st.passwords[u.id] = "Northwind1!"; }); QB.toast("Password reset to the sample password (Northwind1!). A reset email was sent to " + u.email + "."); });
  QB.act("tmArchive", function (el) {
    var x = QB.user(el.getAttribute("data-id"));
    if (QB.clock.status(x.id).state !== "out") return QB.err(x.name + " is clocked in. Clock them out before archiving.");
    if (QB.isAdmin(x) && QB.st().users.filter(function (y) { return y.active && QB.isAdmin(y); }).length < 2) return QB.err("At least one active administrator is required.");
    QB.confirm({ title: "Archive " + x.name + "?", message: "They lose access immediately. Their time stays in reports and you can restore them later.", confirmLabel: "Archive" }).then(function (ok) { if (!ok) return; QB.mut(function (st) { var u = TS.byId(st.users, x.id); u.active = false; u.access = false; }); QB.toast(x.name + " archived."); });
  });
  QB.act("tmRestore", function (el) { var id = el.getAttribute("data-id"); QB.mut(function (st) { var u = TS.byId(st.users, id); u.active = true; u.access = true; }); QB.toast("Restored."); });
  QB.act("tmDelete", function (el) {
    var x = QB.user(el.getAttribute("data-id")), s = QB.st();
    if (s.timesheets.some(function (t) { return t.userId === x.id; })) return QB.err(x.name + " has time on record, so they can't be deleted. Leave them archived.");
    QB.confirm({ title: "Delete " + x.name + "?", message: "This removes them permanently.", confirmLabel: "Delete", danger: true }).then(function (ok) { if (!ok) return; QB.mut(function (st) { st.users = st.users.filter(function (u) { return u.id !== x.id; }); st.groups.forEach(function (g) { g.managerIds = g.managerIds.filter(function (m) { return m !== x.id; }); }); }); QB.go("/team"); QB.toast("Deleted."); });
  });

  /* ---------------- permission matrix ---------------- */
  function permsHtml() {
    var s = QB.st(), users = s.users.filter(function (x) { return x.active; });
    return h`<p class="qb-sub">Who can do what. Select a person's name to change their type and permissions.</p><div class="qb-tablewrap"><table class="qb-table qb-matrix"><thead><tr><th>Team member</th><th>Type</th>${QB.PERMS.map(function (p) { return h`<th title="${p.help}">${p.label}</th>`; })}<th>View schedule</th><th>Manage schedule</th></tr></thead><tbody>${users.map(function (x) { return h`<tr><td><button type="button" class="qb-link-btn" data-act="tmPerms" data-id="${x.id}">${x.name}</button></td><td>${TYPE_LABEL[x.userType]}</td>${QB.PERMS.map(function (p) { return h`<td class="qb-cb">${x.perms[p.k] ? h`<span class="qb-yes" aria-label="Yes">${QB.icon("check", 14)}</span>` : h`<span class="qb-no" aria-label="No">\u2014</span>`}</td>`; })}<td>${{ own: "Own", group: "Group", company: "Company" }[x.perms.view_schedule]}</td><td>${{ none: "None", own: "Own", group: "Group", company: "Company" }[x.perms.manage_schedule]}</td></tr>`; })}</tbody></table></div>`;
  }

  /* ---------------- groups ---------------- */
  function groupsHtml() {
    var s = QB.st();
    return h`<div class="qb-toolbar"><span class="qb-sub">Groups control who managers see and approve, and filter reports and the schedule.</span><span class="qb-spacer"></span>${QB.btn("Add group", "grAdd", {}, { kind: "primary", icon: "plus" })}</div><div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Group</th><th>Managers</th><th class="num">Members</th><th></th></tr></thead><tbody>${s.groups.map(function (g) { var n = s.users.filter(function (u) { return u.group === g.id && u.active; }).length; return h`<tr><td><strong>${g.name}</strong></td><td>${g.managerIds.map(QB.userName).join(", ") || "\u2014"}</td><td class="num">${n}</td><td class="qb-rowact">${QB.iconBtn("edit", "grEdit", { id: g.id }, "Edit " + g.name)}${QB.iconBtn("trash", "grDelete", { id: g.id }, "Delete " + g.name)}</td></tr>`; })}</tbody></table></div>`;
  }
  function groupForm(g) {
    var s = QB.st();
    QB.formModal({ title: g ? "Edit group" : "Add group", values: g ? { name: g.name, managers: g.managerIds.slice(), members: s.users.filter(function (u) { return u.group === g.id; }).map(function (u) { return u.id; }) } : { name: "", managers: [], members: [] }, fields: [
      { k: "name", label: "Group name", required: true, maxlength: 40 }, { k: "managers", label: "Managers", type: "multicheck", options: s.users.filter(function (u) { return u.active; }).map(function (u) { return { value: u.id, label: u.name }; }) }, { k: "members", label: "Members", type: "multicheck", options: s.users.filter(function (u) { return u.active; }).map(function (u) { return { value: u.id, label: u.name }; }), help: "A person belongs to one group. Choosing them here moves them." }], onSubmit: function (v) {
        if (s.groups.some(function (q) { return q.id !== (g && g.id) && q.name.toLowerCase() === v.name.toLowerCase(); })) return "A group with that name already exists.";
        QB.mut(function (st) { var grp = g ? TS.byId(st.groups, g.id) : { id: QB.nextId("g"), name: v.name, managerIds: [] }; grp.name = v.name; grp.managerIds = v.managers; if (!g) st.groups.push(grp); st.users.forEach(function (u) { if (v.members.indexOf(u.id) !== -1) u.group = grp.id; }); });
        QB.toast(g ? "Group saved." : "Group added."); } });
  }
  QB.act("grAdd", function () { groupForm(null); });
  QB.act("grEdit", function (el) { groupForm(TS.byId(QB.st().groups, el.getAttribute("data-id"))); });
  QB.act("grDelete", function (el) {
    var g = TS.byId(QB.st().groups, el.getAttribute("data-id")), s = QB.st();
    var n = s.users.filter(function (u) { return u.group === g.id; }).length;
    if (n) return QB.err(g.name + " still has " + n + " member" + (n === 1 ? "" : "s") + ". Move them to another group first.");
    QB.confirm({ title: "Delete " + g.name + "?", message: "The group has no members.", confirmLabel: "Delete", danger: true }).then(function (ok) { if (ok) { QB.mut(function (st) { st.groups = st.groups.filter(function (q) { return q.id !== g.id; }); }); QB.toast("Group deleted."); } });
  });
})();
