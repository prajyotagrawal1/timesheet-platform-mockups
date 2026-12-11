/* QuickBooks Time mock-up: Assignments (customers and jobs, assign by team member, service items, classes, custom fields, CSV import). */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, esc = TS.esc, J = QB.jobs;

  /* ---------------- tiny CSV parser (quoted fields) ---------------- */
  QB.parseCsv = function (text) {
    var rows = [], row = [], cur = "", q = false, i = 0;
    text = String(text || "").replace(/^\ufeff/, "");
    for (; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
      else if (c === '"') q = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.length > 1 || row[0] !== "") rows.push(row); row = []; }
      else cur += c;
    }
    row.push(cur); if (row.length > 1 || row[0] !== "") rows.push(row);
    return rows;
  };

  J.canManage = function (u) { return QB.isAdmin(u) || !!u.perms.manage_jobcodes; };
  function managedByQbo(j) { return !!(j && j.qboCustomerId && QB.st().qbo.connected && QB.st().qbo.prefs.importCustomers); }
  J.assignText = function (j) {
    if (j.assignedToAll) return "Everyone";
    var n = j.assignedUserIds.length;
    if (j.kind === "customer") { var kids = QB.st().jobcodes.filter(function (c) { return c.parentId === j.id; }); return kids.length + " job" + (kids.length === 1 ? "" : "s"); }
    return n ? n + " team member" + (n === 1 ? "" : "s") : "Nobody";
  };

  QB.view("assignments", {
    title: "Assignments",
    can: function (u) { return QB.hasWeb(u) && J.canManage(u); },
    render: function (r) {
      var u = QB.me();
      QB.routeTab(r || QB.R, "as", { service: "items" });
      var tabs = [{ id: "jobs", label: QB.lbl.job() }, { id: "assign", label: "By team member" }, { id: "items", label: "Service items & classes" }];
      if (QB.addon("customFields")) tabs.push({ id: "fields", label: "Custom fields" });
      var tab = QB.tabGet("as", "jobs");
      if (!tabs.some(function (x) { return x.id === tab; })) tab = "jobs";
      var body = tab === "assign" ? assignHtml() : tab === "items" ? itemsHtml() : tab === "fields" ? fieldsHtml() : jobsHtml();
      var sub = QB.st().qbo.connected ? "Customers, service items and classes are managed in QuickBooks Online. Assign them to team members here." : "";
      return h`${QB.pageHead("Assignments", "", sub)}${QB.tabs("as", tabs, tab)}${body}`;
    },
  });

  /* ---------------- customers and jobs ---------------- */
  function jobsHtml() {
    var s = QB.st();
    var showArch = QB.ui_("as:arch", false), q = (QB.ui_("as:q", "") || "").toLowerCase();
    var cust = s.jobcodes.filter(function (j) { return j.kind === "customer" && (showArch || j.active); });
    var rows = [];
    cust.forEach(function (c) {
      var kids = s.jobcodes.filter(function (j) { return j.parentId === c.id && (showArch || j.active); });
      var match = !q || c.name.toLowerCase().indexOf(q) !== -1 || kids.some(function (k) { return k.name.toLowerCase().indexOf(q) !== -1; });
      if (!match) return;
      rows.push(c);
      kids.forEach(function (k) { if (!q || c.name.toLowerCase().indexOf(q) !== -1 || k.name.toLowerCase().indexOf(q) !== -1) rows.push(k); });
    });
    var acts = h`<div class="qb-toolbar"><span class="qb-search">${QB.icon("search", 14)}<input class="qb-inp qb-inp-sm" type="search" placeholder="Search ${QB.lbl.job().toLowerCase()}" aria-label="Search ${QB.lbl.job().toLowerCase()}" data-fk="as-q" data-inp="asQ" value="${QB.ui_("as:q", "")}"></span><label class="qb-check"><input type="checkbox" data-chg="asArch" ${showArch ? raw("checked") : ""}><span>Show archived</span></label><span class="qb-spacer"></span>${QB.btn("Import CSV", "asImport", {}, { icon: "upload" })}${QB.btn("Export CSV", "asExport", {}, { icon: "download" })}${QB.btn("Add job", "asJobAdd", {}, { icon: "plus" })}${QB.btn("Add customer", "asCustAdd", {}, { kind: "primary", icon: "plus" })}</div>`;
    return h`${acts}${rows.length ? h`<div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Name</th><th>Short code</th><th>Billable</th><th>Assigned to</th><th>Location</th><th>Source</th><th></th></tr></thead><tbody>${rows.map(function (j) {
      var isC = j.kind === "customer";
      return h`<tr class="${isC ? "is-sub qb-grouprow" : ""} ${j.active ? "" : "is-archived"}"><td>${isC ? h`<strong>${j.name}</strong>` : h`<span class="qb-indent">${j.name}</span>`}${j.active ? "" : h` ${TS.ui.badge("Archived", "gray")}`}${QB.projectOfJob(j.id) ? h` ${TS.ui.badge("Project", "blue")}` : ""}</td><td>${j.shortCode}</td><td>${j.billable ? "Yes" + (j.billableRate ? " \u00b7 " + QB.fmt.money(j.billableRate) + "/h" : "") : "No"}</td><td>${J.assignText(j)}</td><td>${j.geofence && j.geofence.enabled ? h`${QB.icon("pin", 13)} ${j.geofence.radius} m geofence` : j.address || ""}</td><td>${managedByQbo(j) ? TS.ui.badge("QuickBooks", "green") : ""}</td><td class="qb-rowact">${QB.iconBtn("edit", isC ? "asCustEdit" : "asJobEdit", { id: j.id }, "Edit " + j.name)}${isC ? "" : QB.iconBtn("users", "asAssign", { id: j.id }, "Assign " + j.name)}${QB.iconBtn(j.active ? "folder" : "refresh", "asArchive", { id: j.id }, (j.active ? "Archive " : "Restore ") + j.name)}${QB.iconBtn("trash", "asDelete", { id: j.id }, "Delete " + j.name)}</td></tr>`;
    })}</tbody></table></div>` : QB.emptyState("briefcase", "Nothing matches", "Try a different search or add a " + QB.lbl.jobOne().toLowerCase() + ".")}`;
  }
  QB.inph("asQ", function (el) { QB.setUi("as:q", el.value); QB.requestRender(); });
  QB.chgh("asArch", function (el) { QB.setUi("as:arch", el.checked); QB.render(); });

  function custFields(c) {
    return [
      { k: "name", label: "Customer name", required: true, maxlength: 80, disabled: managedByQbo(c) }, { k: "shortCode", label: "Short code", maxlength: 12, half: true }, { k: "email", label: "Billing email", type: "email", half: true },
      { k: "address", label: "Address" }, { k: "billable", label: "New jobs are billable by default", type: "checkbox" },
    ];
  }
  QB.act("asCustAdd", function () {
    QB.formModal({ title: "Add customer", fields: custFields(null), values: { billable: true }, submit: "Add customer", onSubmit: function (v) {
      var s = QB.st();
      if (s.jobcodes.some(function (j) { return j.kind === "customer" && j.name.toLowerCase() === v.name.toLowerCase(); })) return "A customer named " + v.name + " already exists.";
      QB.mut(function (st) { st.jobcodes.push({ id: QB.nextId("c"), parentId: null, name: v.name, shortCode: v.shortCode || v.name.slice(0, 4).toUpperCase(), type: "regular", billable: !!v.billable, billableRate: 0, assignedToAll: false, assignedUserIds: [], active: true, address: v.address || "", lat: null, lng: null, geofence: { enabled: false, radius: 200 }, qboCustomerId: null, customFields: {}, email: v.email, kind: "customer", isProject: false }); });
      QB.toast("Customer added. Add a job under it so team members can track time.");
    } });
  });
  QB.act("asCustEdit", function (el) {
    var c = QB.jc(el.getAttribute("data-id"));
    QB.formModal({ title: "Edit customer", intro: managedByQbo(c) ? "This customer comes from QuickBooks Online. The name is managed there." : undefined, fields: custFields(c), values: { name: c.name, shortCode: c.shortCode, email: c.email || "", address: c.address || "", billable: c.billable }, onSubmit: function (v) {
      if (!managedByQbo(c) && QB.st().jobcodes.some(function (j) { return j.kind === "customer" && j.id !== c.id && j.name.toLowerCase() === v.name.toLowerCase(); })) return "A customer named " + v.name + " already exists.";
      QB.mut(function (st) { var x = TS.byId(st.jobcodes, c.id); if (!managedByQbo(c)) x.name = v.name; x.shortCode = v.shortCode; x.email = v.email; x.address = v.address; x.billable = !!v.billable; });
      QB.toast("Customer saved.");
    } });
  });
  QB.act("asJobAdd", function () { J.jobModal(null); });
  QB.act("asJobEdit", function (el) { J.jobModal(QB.jc(el.getAttribute("data-id"))); });
  J.jobModal = function (j) {
    var s = QB.st(), custs = s.jobcodes.filter(function (x) { return x.kind === "customer" && x.active; });
    if (!custs.length) return QB.err("Add a customer first.");
    var elite = QB.hasFeature("geofencing"), managed = managedByQbo(j);
    var users = QB.users();
    var vals = j ? { name: j.name, parentId: j.parentId, shortCode: j.shortCode, billable: j.billable, billableRate: j.billableRate || "", address: j.address || "", lat: j.lat == null ? "" : j.lat, lng: j.lng == null ? "" : j.lng, gfOn: j.geofence && j.geofence.enabled ? "1" : "", radius: j.geofence ? j.geofence.radius : 200, all: j.assignedToAll ? "1" : "", assigned: j.assignedUserIds.slice(), color: j.color || "#2196F3" } : { name: "", parentId: custs[0].id, shortCode: "", billable: !!custs[0].billable, billableRate: "", address: "", lat: "", lng: "", gfOn: "", radius: 200, all: "", assigned: [], color: "#2196F3" };
    var fields = [
      { k: "parentId", label: "Customer", type: "select", options: custs.map(function (c) { return { value: c.id, label: c.name }; }), disabled: !!(j && managed), required: true },
      { k: "name", label: "Job name", required: true, maxlength: 80, disabled: !!(j && managed) }, { k: "shortCode", label: "Short code", maxlength: 20, half: true },
      { k: "billable", label: "Billable", type: "checkbox", half: true }, { k: "billableRate", label: "Billable rate ($/hr)", type: "number", min: 0, step: "0.01" },
      { k: "address", label: "Address" },
      { k: "lat", label: "Latitude", type: "number", step: "0.0001", min: -90, max: 90, half: true }, { k: "lng", label: "Longitude", type: "number", step: "0.0001", min: -180, max: 180, half: true },
      { k: "color", label: "Colour", type: "color" },
      { k: "all", label: "Assign to all team members", type: "checkbox" }, { k: "assigned", label: "Assigned team members", type: "multicheck", options: users.map(function (x) { return { value: x.id, label: x.name }; }) },
    ];
    if (elite) fields.splice(8, 0, { k: "gfOn", label: "Enable geofence for this job", type: "checkbox" }, { k: "radius", label: "Geofence radius (meters, 50 to 5000)", type: "number", min: 50, max: 5000, step: "10", help: "Clock-ins farther than this from the job location are flagged." });
    else fields.splice(8, 0, { k: "gfNote", type: "html", html: '<div class="qb-help">Geofencing is part of QuickBooks Time Elite.</div>' });
    if (QB.addon("customFields")) s.customFields.filter(function (f) { return f.scope === "jobcode" && f.active; }).forEach(function (f) {
      vals["cf_" + f.id] = j && j.customFields ? j.customFields[f.id] || "" : "";
      fields.push(f.type === "dropdown" ? { k: "cf_" + f.id, label: f.name, type: "select", options: [{ value: "", label: "(none)" }].concat(f.options.map(function (o) { return { value: o, label: o }; })), required: f.required } : { k: "cf_" + f.id, label: f.name, maxlength: 120, required: f.required });
    });
    var extra = [{ label: "Use my device location", onClick: function (hd) { var c = TS.geo.current(); if (c.lat == null) return QB.err("Location permission is off on this device."); hd.body.querySelector('[name="lat"]').value = c.lat; hd.body.querySelector('[name="lng"]').value = c.lng; if (!hd.body.querySelector('[name="address"]').value) hd.body.querySelector('[name="address"]').value = c.name; } }];
    QB.formModal({
      title: j ? "Edit job" : "Add job", size: "md", values: vals, fields: fields, extra: extra, submit: j ? "Save" : "Add job",
      intro: j && managed ? "This job comes from QuickBooks Online. Name and customer are managed there." : undefined,
      onOpen: function (hd) { var b = hd.body; function sync() { var all = b.querySelector('[name="all"]').checked; var f = b.querySelector('[data-field="assigned"]'); f.hidden = all; var r = b.querySelector('[data-field="billableRate"]'); r.hidden = !b.querySelector('[name="billable"]').checked; } b.addEventListener("change", sync); sync(); },
      onSubmit: function (v) {
        var parent = j && managed ? j.parentId : v.parentId, name = j && managed ? j.name : v.name;
        if (s.jobcodes.some(function (x) { return x.id !== (j && j.id) && x.parentId === parent && x.name.toLowerCase() === name.toLowerCase(); })) return "That customer already has a job named " + name + ".";
        var gf = !!v.gfOn;
        if (gf && (v.lat === "" || v.lng === "" || v.lat == null)) return "A geofence needs a latitude and longitude. Enter them or use your device location.";
        if (v.lat !== "" && v.lng === "" || v.lat === "" && v.lng !== "") return "Enter both latitude and longitude.";
        var rec = { name: name, parentId: parent, shortCode: v.shortCode || name.slice(0, 6).toUpperCase(), billable: !!v.billable, billableRate: v.billable ? v.billableRate || 0 : 0, address: v.address, lat: v.lat === "" ? null : v.lat, lng: v.lng === "" ? null : v.lng, geofence: { enabled: gf, radius: v.radius || 200 }, assignedToAll: !!v.all, assignedUserIds: v.all ? [] : v.assigned, color: v.color };
        QB.mut(function (st) {
          var cfv = {}; st.customFields.forEach(function (f) { if (v["cf_" + f.id]) cfv[f.id] = v["cf_" + f.id]; });
          rec.customFields = cfv;
          if (j) Object.assign(TS.byId(st.jobcodes, j.id), rec);
          else st.jobcodes.push(Object.assign({ id: QB.nextId("j"), type: "regular", active: true, qboCustomerId: null, kind: "job", isProject: false }, rec));
          if (!j && st.qbo.connected) QB.sysLog("Job added", name + " is not yet in QuickBooks Online and will be created on the next export.");
        });
        QB.toast(j ? "Job saved." : "Job added.");
      },
    });
  };
  QB.act("asAssign", function (el) {
    var j = QB.jc(el.getAttribute("data-id"));
    QB.formModal({ title: "Assign " + j.name, values: { all: j.assignedToAll ? "1" : "", assigned: j.assignedUserIds.slice() }, fields: [{ k: "all", label: "Assign to all team members", type: "checkbox" }, { k: "assigned", label: "Team members", type: "multicheck", options: QB.users().map(function (x) { return { value: x.id, label: x.name }; }) }], onSubmit: function (v) {
      QB.mut(function (st) { var x = TS.byId(st.jobcodes, j.id); x.assignedToAll = !!v.all; x.assignedUserIds = v.all ? [] : v.assigned; });
      QB.toast("Assignments saved.");
    } });
  });
  QB.act("asArchive", function (el) {
    var j = QB.jc(el.getAttribute("data-id")), s = QB.st();
    var running = s.timesheets.some(function (t) { return !t.end && t.type === "regular" && (t.jobcodeId === j.id || (QB.jc(t.jobcodeId) || {}).parentId === j.id); });
    if (j.active && running) return QB.err("Someone is clocked in to " + j.name + ". Clock them out before archiving it.");
    QB.mut(function (st) { var set = function (x) { x.active = !j.active; }; set(TS.byId(st.jobcodes, j.id)); if (j.kind === "customer") st.jobcodes.forEach(function (c) { if (c.parentId === j.id) set(c); }); });
    QB.toast(j.name + (j.active ? " archived." : " restored."));
  });
  QB.act("asDelete", function (el) {
    var j = QB.jc(el.getAttribute("data-id")), s = QB.st();
    var ids = [j.id].concat(s.jobcodes.filter(function (c) { return c.parentId === j.id; }).map(function (c) { return c.id; }));
    if (s.timesheets.some(function (t) { return ids.indexOf(t.jobcodeId) !== -1; })) return QB.err(j.name + " has timesheets, so it can't be deleted. Archive it instead.");
    if (s.schedule.events.some(function (e) { return ids.indexOf(e.jobcodeId) !== -1; })) return QB.err(j.name + " is used on the schedule. Remove those shifts or archive it.");
    QB.confirm({ title: "Delete " + j.name + "?", message: "It has no time. This removes it permanently.", confirmLabel: "Delete", danger: true }).then(function (ok) { if (!ok) return; QB.mut(function (st) { st.jobcodes = st.jobcodes.filter(function (x) { return ids.indexOf(x.id) === -1; }); st.projects = st.projects.filter(function (p) { return ids.indexOf(p.jobcodeId) === -1; }); }); QB.toast("Deleted."); });
  });
  QB.act("asExport", function () {
    var s = QB.st();
    QB.csvDownload("customers-and-jobs.csv", ["Customer", "Job", "Short code", "Billable", "Rate", "Active", "Address"], s.jobcodes.filter(function (j) { return j.kind === "job"; }).map(function (j) { return [QB.customerOf(j.id).name, j.name, j.shortCode, j.billable ? "Yes" : "No", j.billableRate, j.active ? "Yes" : "No", j.address]; }));
  });
  QB.act("asImport", function () {
    QB.infoModal("Import customers and jobs from CSV", h`<p>Columns: <code>Customer, Job, Short code, Billable, Rate</code>. Existing jobs with the same customer and name are skipped.</p>`, "md", [{ label: "Download template", onClick: function () { TS.download("jobs-template.csv", "Customer,Job,Short code,Billable,Rate\nAcme Corp,Roof inspection,ROOF,Yes,95\n", "text/csv"); QB.toast("Downloaded jobs-template.csv"); return false; } }, { label: "Choose file", primary: true, onClick: function () {
      QB.pickFiles({ accept: ".csv,text/csv" }, function (out, files) { QB.readText(files[0], function (t) { importJobs(QB.parseCsv(t)); }); });
    } }]);
  });
  function importJobs(rows) {
    var head = (rows.shift() || []).map(function (x) { return x.trim().toLowerCase(); });
    var iC = head.indexOf("customer"), iJ = head.indexOf("job");
    if (iC === -1 || iJ === -1) return QB.err("The file needs Customer and Job columns.");
    var iS = head.indexOf("short code"), iB = head.indexOf("billable"), iR = head.indexOf("rate");
    var ok = [], bad = [];
    var s = QB.st();
    rows.forEach(function (r, i) {
      var c = (r[iC] || "").trim(), jn = (r[iJ] || "").trim();
      if (!c || !jn) { bad.push("Row " + (i + 2) + ": customer and job are required"); return; }
      var rate = iR !== -1 && r[iR] ? Number(r[iR]) : 0;
      if (isNaN(rate)) { bad.push("Row " + (i + 2) + ": rate isn't a number"); return; }
      var dupe = s.jobcodes.some(function (j) { return j.kind === "job" && j.name.toLowerCase() === jn.toLowerCase() && (QB.customerOf(j.id) || {}).name.toLowerCase() === c.toLowerCase(); }) || ok.some(function (o) { return o.c.toLowerCase() === c.toLowerCase() && o.j.toLowerCase() === jn.toLowerCase(); });
      if (dupe) { bad.push("Row " + (i + 2) + ": " + c + " / " + jn + " already exists"); return; }
      ok.push({ c: c, j: jn, s: iS !== -1 ? r[iS] : "", b: iB !== -1 ? /^(y|yes|true|1)$/i.test((r[iB] || "").trim()) : false, r: rate });
    });
    var body = h`<p><strong>${ok.length}</strong> job${ok.length === 1 ? "" : "s"} ready to import.${bad.length ? " " + bad.length + " row" + (bad.length === 1 ? "" : "s") + " skipped." : ""}</p>${ok.length ? h`<table class="qb-table"><thead><tr><th>Customer</th><th>Job</th><th>Billable</th><th class="num">Rate</th></tr></thead><tbody>${ok.slice(0, 8).map(function (x) { return h`<tr><td>${x.c}</td><td>${x.j}</td><td>${x.b ? "Yes" : "No"}</td><td class="num">${x.r}</td></tr>`; })}</tbody></table>` : ""}${bad.length ? h`<ul class="qb-errlist">${bad.slice(0, 8).map(function (b) { return h`<li>${b}</li>`; })}</ul>` : ""}`;
    TS.ui.modal({ title: "Import preview", size: "md", body: body, cls: "qb-modal", actions: [{ label: "Cancel" }, { label: "Import " + ok.length, primary: true, onClick: function () {
      if (!ok.length) { QB.err("There are no valid rows to import."); return false; }
      QB.mut(function (st) {
        ok.forEach(function (x) {
          var cu = st.jobcodes.filter(function (j) { return j.kind === "customer" && j.name.toLowerCase() === x.c.toLowerCase(); })[0];
          if (!cu) { cu = { id: QB.nextId("c"), parentId: null, name: x.c, shortCode: x.c.slice(0, 4).toUpperCase(), type: "regular", billable: true, billableRate: 0, assignedToAll: false, assignedUserIds: [], active: true, address: "", lat: null, lng: null, geofence: { enabled: false, radius: 200 }, customFields: {}, kind: "customer", isProject: false }; st.jobcodes.push(cu); }
          st.jobcodes.push({ id: QB.nextId("j"), parentId: cu.id, name: x.j, shortCode: x.s || x.j.slice(0, 6).toUpperCase(), type: "regular", billable: x.b, billableRate: x.r, assignedToAll: false, assignedUserIds: [], active: true, address: "", lat: null, lng: null, geofence: { enabled: false, radius: 200 }, customFields: {}, kind: "job", isProject: false });
        });
      });
      QB.toast("Imported " + ok.length + " jobs.");
    } }] });
  }

  /* ---------------- by team member ---------------- */
  function assignHtml() {
    var users = QB.users(), uid = QB.ui_("as:user", users[0].id);
    var u = QB.user(uid) || users[0];
    var jobs = QB.st().jobcodes.filter(function (j) { return j.kind === "job" && j.active; });
    return h`<div class="qb-toolbar">${QB.sel(users.map(function (x) { return { value: x.id, label: x.name }; }), u.id, { chg: "asUser" }, "")}<span class="qb-spacer"></span>${QB.btn("Assign all", "asAll", { v: 1 })}${QB.btn("Unassign all", "asAll", { v: 0 })}</div><p class="qb-sub">Jobs ${u.name} can clock in to. Jobs assigned to everyone are always available.</p><div class="qb-card"><div class="qb-card-b qb-checkgrid">${jobs.map(function (j) { var all = j.assignedToAll; return h`<label class="qb-check"><input type="checkbox" data-chg="asToggle" data-id="${j.id}" ${all || j.assignedUserIds.indexOf(u.id) !== -1 ? raw("checked") : ""} ${all ? raw("disabled") : ""}><span>${QB.jcName(j.id)}${all ? h` <em class="qb-sub">(everyone)</em>` : ""}</span></label>`; })}</div></div>`;
  }
  QB.chgh("asUser", function (el) { QB.setUi("as:user", el.value); QB.render(); });
  QB.chgh("asToggle", function (el) {
    var uid = QB.ui_("as:user", QB.users()[0].id), id = el.getAttribute("data-id");
    QB.mut(function (st) { var j = TS.byId(st.jobcodes, id), i = j.assignedUserIds.indexOf(uid); if (el.checked && i === -1) j.assignedUserIds.push(uid); else if (!el.checked && i !== -1) j.assignedUserIds.splice(i, 1); });
  });
  QB.act("asAll", function (el) {
    var uid = QB.ui_("as:user", QB.users()[0].id), on = el.getAttribute("data-v") === "1";
    QB.mut(function (st) { st.jobcodes.forEach(function (j) { if (j.kind !== "job" || j.assignedToAll) return; var i = j.assignedUserIds.indexOf(uid); if (on && i === -1) j.assignedUserIds.push(uid); if (!on && i !== -1) j.assignedUserIds.splice(i, 1); }); });
    QB.toast(on ? "Assigned all jobs to " + QB.userName(uid) + "." : "Unassigned " + QB.userName(uid) + " from all jobs.");
  });

  /* ---------------- service items and classes ---------------- */
  function itemsHtml() {
    var s = QB.st(), qbo = s.qbo.connected;
    return h`<div class="qb-grid2e"><div><div class="qb-toolbar"><h3 class="qb-h3">Service items</h3><span class="qb-spacer"></span>${QB.btn("Add service item", "asSiAdd", {}, { icon: "plus" })}</div><div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Name</th><th class="num">Rate</th><th></th></tr></thead><tbody>${s.serviceItems.map(function (x) { return h`<tr class="${x.active ? "" : "is-archived"}"><td>${x.name}${x.active ? "" : h` ${TS.ui.badge("Archived", "gray")}`}</td><td class="num">${x.rate ? QB.fmt.money(x.rate) : ""}</td><td class="qb-rowact">${QB.iconBtn("edit", "asSiEdit", { id: x.id }, "Edit " + x.name)}${QB.iconBtn(x.active ? "folder" : "refresh", "asSiArch", { id: x.id }, (x.active ? "Archive " : "Restore ") + x.name)}</td></tr>`; })}</tbody></table></div></div>
      <div><div class="qb-toolbar"><h3 class="qb-h3">Classes</h3><span class="qb-spacer"></span>${QB.btn("Add class", "asClAdd", {}, { icon: "plus" })}</div><div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Name</th><th></th></tr></thead><tbody>${s.classes.map(function (x) { return h`<tr class="${x.active ? "" : "is-archived"}"><td>${x.name}${x.active ? "" : h` ${TS.ui.badge("Archived", "gray")}`}</td><td class="qb-rowact">${QB.iconBtn("edit", "asClEdit", { id: x.id }, "Edit " + x.name)}${QB.iconBtn(x.active ? "folder" : "refresh", "asClArch", { id: x.id }, (x.active ? "Archive " : "Restore ") + x.name)}</td></tr>`; })}</tbody></table></div></div></div>${qbo ? h`<p class="qb-sub">Imported from QuickBooks Online: ${s.serviceItems.length} service items and ${s.classes.length} classes. Re-import from Integrations to refresh.</p>` : ""}`;
  }
  function simpleForm(title, vals, withRate, onSave) {
    var f = [{ k: "name", label: "Name", required: true, maxlength: 60 }];
    if (withRate) f.push({ k: "rate", label: "Default rate ($/hr)", type: "number", min: 0, step: "0.01" });
    QB.formModal({ title: title, fields: f, values: vals, onSubmit: onSave });
  }
  QB.act("asSiAdd", function () { simpleForm("Add service item", { rate: "" }, true, function (v) { if (QB.st().serviceItems.some(function (x) { return x.name.toLowerCase() === v.name.toLowerCase(); })) return "That service item already exists."; QB.mut(function (s) { s.serviceItems.push({ id: QB.nextId("si"), name: v.name, rate: v.rate || 0, active: true }); }); QB.toast("Service item added."); }); });
  QB.act("asSiEdit", function (el) { var x = QB.si(el.getAttribute("data-id")); simpleForm("Edit service item", { name: x.name, rate: x.rate }, true, function (v) { if (QB.st().serviceItems.some(function (y) { return y.id !== x.id && y.name.toLowerCase() === v.name.toLowerCase(); })) return "That service item already exists."; QB.mut(function (s) { var r = TS.byId(s.serviceItems, x.id); r.name = v.name; r.rate = v.rate || 0; }); QB.toast("Saved."); }); });
  QB.act("asSiArch", function (el) { var id = el.getAttribute("data-id"); QB.mut(function (s) { var r = TS.byId(s.serviceItems, id); r.active = !r.active; }); QB.toast("Updated."); });
  QB.act("asClAdd", function () { simpleForm("Add class", {}, false, function (v) { if (QB.st().classes.some(function (x) { return x.name.toLowerCase() === v.name.toLowerCase(); })) return "That class already exists."; QB.mut(function (s) { s.classes.push({ id: QB.nextId("cl"), name: v.name, active: true }); }); QB.toast("Class added."); }); });
  QB.act("asClEdit", function (el) { var x = QB.cls(el.getAttribute("data-id")); simpleForm("Edit class", { name: x.name }, false, function (v) { if (QB.st().classes.some(function (y) { return y.id !== x.id && y.name.toLowerCase() === v.name.toLowerCase(); })) return "That class already exists."; QB.mut(function (s) { TS.byId(s.classes, x.id).name = v.name; }); QB.toast("Saved."); }); });
  QB.act("asClArch", function (el) { var id = el.getAttribute("data-id"); QB.mut(function (s) { var r = TS.byId(s.classes, id); r.active = !r.active; }); QB.toast("Updated."); });

  /* ---------------- custom fields ---------------- */
  var SCOPES = [["timesheet", "Timesheets"], ["jobcode", "Customers and jobs"], ["user", "Team members"], ["schedule", "Shifts"]];
  function fieldsHtml() {
    var s = QB.st();
    return h`<div class="qb-toolbar"><span class="qb-sub">Custom fields collect extra information on timesheets, jobs, team members and shifts. Required timesheet fields must be filled in before clocking out.</span><span class="qb-spacer"></span>${QB.btn("Add custom field", "asCfAdd", {}, { kind: "primary", icon: "plus" })}</div><div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Name</th><th>Applies to</th><th>Type</th><th>Required</th><th>Jobs</th><th></th></tr></thead><tbody>${s.customFields.map(function (f) { return h`<tr class="${f.active ? "" : "is-archived"}"><td>${f.name}${f.active ? "" : h` ${TS.ui.badge("Archived", "gray")}`}</td><td>${(SCOPES.filter(function (x) { return x[0] === f.scope; })[0] || [])[1]}</td><td>${f.type === "dropdown" ? "Drop-down (" + f.options.length + ")" : "Text"}</td><td>${f.required ? "Yes" : "No"}</td><td>${f.jobs.length ? f.jobs.map(function (j) { return QB.jcName(j, true); }).join(", ") : "All"}</td><td class="qb-rowact">${QB.iconBtn("edit", "asCfEdit", { id: f.id }, "Edit " + f.name)}${QB.iconBtn(f.active ? "folder" : "refresh", "asCfArch", { id: f.id }, (f.active ? "Archive " : "Restore ") + f.name)}${QB.iconBtn("trash", "asCfDel", { id: f.id }, "Delete " + f.name)}</td></tr>`; })}</tbody></table></div>`;
  }
  function cfModal(f) {
    var jobs = QB.st().jobcodes.filter(function (j) { return j.kind === "job"; });
    QB.formModal({ title: f ? "Edit custom field" : "Add custom field", size: "md", values: f ? { name: f.name, scope: f.scope, type: f.type, options: f.options.join("\n"), required: f.required, jobs: f.jobs.slice() } : { scope: "timesheet", type: "text", options: "", required: false, jobs: [] }, fields: [
      { k: "name", label: "Field name", required: true, maxlength: 40 }, { k: "scope", label: "Applies to", type: "select", options: SCOPES.map(function (x) { return { value: x[0], label: x[1] }; }), disabled: !!f }, { k: "type", label: "Type", type: "select", options: [{ value: "text", label: "Text" }, { value: "dropdown", label: "Drop-down" }] },
      { k: "options", label: "Drop-down choices (one per line)", type: "textarea", rows: 4 }, { k: "required", label: "Required", type: "checkbox" }, { k: "jobs", label: "Only for these jobs (none selected = all)", type: "multicheck", options: jobs.map(function (j) { return { value: j.id, label: QB.jcName(j.id) }; }) },
    ], onOpen: function (hd) { var b = hd.body; function sync() { b.querySelector('[data-field="options"]').hidden = b.querySelector('[name="type"]').value !== "dropdown"; } b.addEventListener("change", sync); sync(); },
    onSubmit: function (v) {
      var opts = v.type === "dropdown" ? v.options.split("\n").map(function (x) { return x.trim(); }).filter(Boolean) : [];
      if (v.type === "dropdown" && opts.length < 2) return "A drop-down needs at least two choices.";
      if (QB.st().customFields.some(function (x) { return x.id !== (f && f.id) && x.scope === (f ? f.scope : v.scope) && x.name.toLowerCase() === v.name.toLowerCase(); })) return "A field with that name already exists for this scope.";
      QB.mut(function (s) { var rec = f ? TS.byId(s.customFields, f.id) : { id: QB.nextId("cf"), active: true, scope: v.scope }; Object.assign(rec, { name: v.name, type: v.type, options: opts, required: !!v.required, jobs: v.jobs || [] }); if (!f) s.customFields.push(rec); });
      QB.toast(f ? "Field saved." : "Field added.");
    } });
  }
  QB.act("asCfAdd", function () { cfModal(null); });
  QB.act("asCfEdit", function (el) { cfModal(TS.byId(QB.st().customFields, el.getAttribute("data-id"))); });
  QB.act("asCfArch", function (el) { var id = el.getAttribute("data-id"); QB.mut(function (s) { var f = TS.byId(s.customFields, id); f.active = !f.active; }); QB.toast("Updated."); });
  QB.act("asCfDel", function (el) {
    var id = el.getAttribute("data-id"), f = TS.byId(QB.st().customFields, id);
    QB.confirm({ title: "Delete " + f.name + "?", message: "Values already saved on timesheets stay, but the field disappears.", confirmLabel: "Delete", danger: true }).then(function (ok) { if (ok) { QB.mut(function (s) { s.customFields = s.customFields.filter(function (x) { return x.id !== id; }); }); QB.toast("Field deleted."); } });
  });
})();
