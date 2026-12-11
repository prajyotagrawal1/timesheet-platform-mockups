/*
 * Clockify mock-up: more workspace settings (planning, permissions, integrations, API) plus
 * Kiosk admin, Integrations route, email outbox and beta program pages.
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var A = CK.api;
  var h = CK.h;
  var TABS2 = [
    ["planning", "Time planning"], ["permissions", "Permissions"], ["integrations", "Integrations"],
    ["import", "Import"], ["fields", "Custom fields"], ["export", "Export"], ["security", "Security"], ["api", "API"],
  ];

  function nav2(cur) {
    return h`<nav class="ck-setnav">${TABS2.map(function (t) { return h`<a class="ck-setlink ${t[0] === cur ? "is-on" : ""}" href="#/settings/${t[0]}">${t[1]}</a>`; })}</nav>`;
  }

  CK.views.integrations = {
    render: function () {
      TS.route.go("/settings/integrations");
      return h``;
    },
  };

  CK.act["addon-toggle"] = function (el) {
    var id = el.getAttribute("data-id");
    CK.commit(function (s) {
      var a = TS.byId(s.addons, id);
      if (a) a.state = a.state === "enabled" ? "available" : "enabled";
    });
    CK.refresh();
  };
  CK.act["kiosk-launch"] = function (el) {
    CK.commit(function (s) { s.session.surface = "kiosk"; s.session.kioskId = el.getAttribute("data-id"); });
    CK.render();
  };

  function importWizard() {
    var w = CK.runtime.ui.impw = CK.runtime.ui.impw || { step: 1, type: "users", text: "name,email,role\nAlex Guest,alex.guest@northwind.test,Member\nPat Admin,pat.admin@northwind.test,Admin" };
    var body;
    if (w.step === 1) {
      body = h`<p>Choose what to import:</p>
        <label class="ck-check ck-block"><input type="radio" name="itype" value="users" ${w.type === "users" ? "checked" : ""}><span>Users</span></label>
        <label class="ck-check ck-block"><input type="radio" name="itype" value="projects" ${w.type === "projects" ? "checked" : ""}><span>Projects & clients</span></label>
        <label class="ck-check ck-block"><input type="radio" name="itype" value="time" ${w.type === "time" ? "checked" : ""}><span>Time entries</span></label>`;
    } else if (w.step === 2) {
      body = h`<p>Paste CSV or edit the sample mapping for <strong>${w.type}</strong>.</p>
        <textarea class="ck-input" name="csv" rows="8">${w.text}</textarea>
        <p class="ck-muted ck-small">Columns map automatically: name · email · role (users).</p>`;
    } else {
      var past = CK.S().imports.filter(function (i) { return !i.reverted; }).slice(0, 8);
      body = h`<p class="ck-muted">Recent imports can be reverted within 48 hours.</p>
        <table class="ck-table"><thead><tr><th>When</th><th>Type</th><th>Rows</th><th></th></tr></thead><tbody>
          ${past.length ? past.map(function (i) {
            var can = i.type === "users" && i.revertUntil && i.revertUntil >= CK.today();
            return h`<tr><td>${D.fmt(i.at, "MMM D, h:mm a")}</td><td>${i.type}</td><td>${i.rows}</td>
              <td>${can ? h`<button class="ck-link" data-act="imp-revert" data-id="${i.id}">Revert</button>` : h`<span class="ck-muted">—</span>`}</td></tr>`;
          }) : h`<tr><td colspan="4" class="ck-muted">No imports yet.</td></tr>`}
        </tbody></table>`;
    }
    U.modal({
      title: "Import data — step " + w.step + " of 3",
      size: "md",
      body: h`<div class="ck-form" data-imp-step="${w.step}">${body}</div>`,
      actions: [
        { label: w.step === 1 ? "CANCEL" : "BACK", onClick: function () { if (w.step > 1) { w.step--; importWizard(); } } },
        { label: w.step === 3 ? "CLOSE" : "NEXT", primary: true, onClick: function (hd, v) {
          if (w.step === 1) {
            w.type = v.itype || "users";
            w.step = 2;
            importWizard();
            return false;
          }
          if (w.step === 2) {
            w.text = v.csv || "";
            if (w.type === "users") {
              var rows = w.text.split(/\n/).slice(1).map(function (line) {
                var p = line.split(",");
                return { name: (p[0] || "").trim(), email: (p[1] || "").trim(), role: (p[2] || "").trim() };
              }).filter(function (r) { return r.email; });
              if (!U.check(A.importUsersCsv(rows), "Import complete")) return false;
            } else U.toast("Import queued (simulated)", { type: "info" });
            w.step = 3;
            importWizard();
            return false;
          }
          hd.close();
          CK.refresh();
        } },
      ],
    });
  }

  function settings2Body(cur) {
    var s = CK.S().ws.settings;
    if (cur === "planning") {
      return h`<div class="ck-card ck-pad">${nav2(cur)}
        <label class="ck-check"><input type="checkbox" ${s.planning.scheduleEnabled ? "checked" : ""} disabled><span>Scheduling</span></label>
        <label class="ck-check"><input type="checkbox" ${s.planning.timeOffEnabled ? "checked" : ""} disabled><span>Time off</span></label></div>`;
    }
    if (cur === "permissions") {
      return h`<div class="ck-card ck-pad">${nav2(cur)}<p class="ck-muted">Roles & permissions restrict who creates projects, sees rates and hides pages from regular users.</p>
        <p>Create projects: <strong>${s.permissions.createProjects}</strong></p>
        <p>See billable rates: <strong>${s.permissions.seeRates}</strong></p></div>`;
    }
    if (cur === "import") {
      return h`<div class="ck-card ck-pad">${nav2(cur)}<p>Import users, projects, clients, tasks and time entries from CSV (simulated).</p>
        <button class="ck-btn ck-btn-primary" data-act="imp-wizard">START IMPORT WIZARD</button>
        <button class="ck-btn ck-mt" data-act="imp-users">QUICK IMPORT USERS</button></div>`;
    }
    if (cur === "fields") {
      var cfs = CK.S().customFields;
      return h`<div class="ck-card ck-pad">${nav2(cur)}
        <p class="ck-muted">Custom fields appear on time entries when the Pro plan is active.</p>
        <button class="ck-btn ck-btn-primary ck-mb" data-act="cf-add">ADD FIELD</button>
        <table class="ck-table"><thead><tr><th>Name</th><th>Type</th><th>Status</th><th></th></tr></thead><tbody>
          ${cfs.map(function (c) {
            return h`<tr><td>${c.name}</td><td>${c.type}</td><td>${U.badge(c.status === "VISIBLE" ? "Visible" : "Hidden", c.status === "VISIBLE" ? "green" : "gray")}</td>
              <td><button class="ck-link" data-act="cf-edit" data-id="${c.id}">Edit</button></td></tr>`;
          })}
        </tbody></table></div>`;
    }
    if (cur === "export") {
      var yr = CK.runtime.ui.expyear = CK.runtime.ui.expyear || String(new Date().getFullYear());
      return h`<div class="ck-card ck-pad">${nav2(cur)}
        <p>Download all time entries for a calendar year as CSV.</p>
        <div class="ck-inline ck-mt"><label class="ck-label" for="ex-y">Year</label>
          <select id="ex-y" class="ck-input ck-sm" data-inp="ex-year" data-fk="ex-year">${[0, 1, 2].map(function (i) {
            var y = new Date().getFullYear() - i;
            return h`<option value="${y}" ${String(y) === yr ? "selected" : ""}>${y}</option>`;
          })}</select>
          <button class="ck-btn ck-btn-primary" data-act="ex-year-go">EXPORT CSV</button></div></div>`;
    }
    if (cur === "security") {
      var sec = s.security;
      return h`<div class="ck-card ck-pad">${nav2(cur)}
        <div class="ck-field"><label class="ck-label">Workspace subdomain</label>
          <div class="ck-inline"><input class="ck-input" data-inp="sec-sub" data-fk="sec-sub" value="${sec.subdomain || "northwind"}" maxlength="32"><span class="ck-muted">.clockify.me</span>
          <button class="ck-btn" data-act="sec-sub-save">SAVE</button></div></div>
        <div class="ck-field ck-mt"><label class="ck-label">Data region</label>
          <select class="ck-input" data-inp="sec-region" data-fk="sec-region">
            ${TS.ui.options([{ value: "USA", label: "United States" }, { value: "EU", label: "European Union" }, { value: "AU", label: "Australia" }], sec.region)}
          </select></div>
        <h3 class="ck-h3 ck-mt">Single sign-on</h3>
        <p class="ck-muted ck-small">Configure SAML in this mock-up; login uses the simulated redirect flow.</p>
        <label class="ck-check"><input type="checkbox" data-inp="sso-on" data-fk="sso-on" ${sec.sso.enabled ? "checked" : ""}><span>Enable SAML SSO</span></label>
        <div class="ck-field"><label class="ck-label">Identity provider template</label>
          <select class="ck-input" data-inp="sso-idp" data-fk="sso-idp">${TS.ui.options([{ value: "Okta", label: "Okta" }, { value: "Azure", label: "Microsoft Entra ID" }, { value: "Google", label: "Google Workspace" }, { value: "OneLogin", label: "OneLogin" }], sec.sso.idp || "Okta")}</select></div>
        <div class="ck-field"><label class="ck-label">Entity ID</label><input class="ck-input" data-inp="sso-entity" data-fk="sso-entity" placeholder="urn:clockify:northwind" value="${sec.sso.entityId || ""}"></div>
        <div class="ck-field"><label class="ck-label">SSO URL</label><input class="ck-input" data-inp="sso-url" data-fk="sso-url" placeholder="https://idp.example.com/sso/saml" value="${sec.sso.ssoUrl || ""}"></div>
        <button class="ck-btn ck-mt" data-act="sso-save">SAVE SSO</button> <button class="ck-link" data-act="sso-test">Test connection</button>
        <h3 class="ck-h3 ck-mt">SCIM provisioning</h3>
        <p class="ck-muted ck-small">Base URL and bearer token are shown only in production. Toggle is disabled here (see C-289).</p>
        <label class="ck-check"><input type="checkbox" ${sec.scim.enabled ? "checked" : ""} disabled><span>Enable SCIM</span></label></div>`;
    }
    if (cur === "api") {
      return h`<div class="ck-card ck-pad">${nav2(cur)}<p>API key (masked): <code>${CK.S().apiKeys[CK.me().id] || "—"}...</code></p>
        <table class="ck-table ck-mt"><thead><tr><th>Webhook</th><th>Event</th><th>Status</th></tr></thead><tbody>
          ${CK.S().webhooks.map(function (w) { return h`<tr><td>${w.name}</td><td>${w.event}</td><td>${w.enabled ? U.badge("On", "green") : U.badge("Off")}</td></tr>`; })}
        </tbody></table></div>`;
    }
    return h`<div class="ck-card ck-pad">${nav2(cur)}<div class="ck-grid2">${CK.S().addons.map(function (a) {
      return h`<div class="ck-card ck-pad-sm"><strong>${a.name}</strong><p class="ck-muted ck-small">${a.desc}</p>
        <button class="ck-btn ck-sm" data-act="addon-toggle" data-id="${a.id}">${a.state === "enabled" ? "DISABLE" : "ENABLE"}</button></div>`;
    })}</div>`;
  }

  CK.act["imp-wizard"] = function () { CK.runtime.ui.impw = { step: 1, type: "users", text: "" }; importWizard(); };
  CK.act["imp-users"] = function () { CK.runtime.ui.impw = { step: 2, type: "users", text: "name,email,role\nAlex Guest,alex.guest@northwind.test,Member" }; importWizard(); };
  CK.act["imp-revert"] = function (el) {
    if (U.check(A.revertImport(el.getAttribute("data-id")), "Import reverted")) CK.refresh();
  };
  CK.inp["ex-year"] = function (el) { CK.runtime.ui.expyear = el.value; };
  CK.act["ex-year-go"] = function () {
    var y = CK.runtime.ui.expyear || new Date().getFullYear();
    U.check(A.exportWorkspaceYear(y), "Export started");
  };
  CK.act["sec-sub-save"] = function () {
    var v = (CK.runtime.ui["sec-sub"] || "northwind").trim();
    if (U.check(A.patchSettings("security.subdomain", v), "Subdomain saved")) CK.refresh();
  };
  CK.inp["sec-region"] = function (el) {
    if (U.check(A.patchSettings("security.region", el.value), "Region updated")) CK.refresh();
  };
  CK.inp["sso-on"] = function (el) { CK.runtime.ui.ssoOn = el.checked; };
  CK.inp["sso-idp"] = function (el) { CK.runtime.ui.ssoIdp = el.value; };
  CK.inp["sso-entity"] = function (el) { CK.runtime.ui.ssoEntity = el.value; };
  CK.inp["sso-url"] = function (el) { CK.runtime.ui.ssoUrl = el.value; };
  CK.act["sso-save"] = function () {
    var ui = CK.runtime.ui;
  var sec = CK.S().ws.settings.security.sso;
    sec.enabled = ui.ssoOn != null ? ui.ssoOn : sec.enabled;
    if (ui.ssoIdp) sec.idp = ui.ssoIdp;
    if (ui.ssoEntity != null) sec.entityId = ui.ssoEntity;
    if (ui.ssoUrl != null) sec.ssoUrl = ui.ssoUrl;
    CK.persist();
    U.toast("SSO settings saved (simulated)");
    CK.refresh();
  };
  CK.act["sso-test"] = function () {
    U.toast("Connection successful (simulated)", { type: "success" });
  };
  CK.inp["sec-sub"] = function (el) { CK.runtime.ui["sec-sub"] = el.value; };

  function cfModal(row) {
    U.modal({
      title: row ? "Edit custom field" : "Add custom field",
      body: h`<div class="ck-form">
        <div class="ck-field"><label class="ck-label">Name</label><input class="ck-input" name="name" value="${row ? row.name : ""}"></div>
        <div class="ck-field"><label class="ck-label">Type</label><select class="ck-input" name="type">${TS.ui.options([
          { value: "TXT", label: "Text" }, { value: "NUMBER", label: "Number" }, { value: "LINK", label: "Link" },
          { value: "CHECKBOX", label: "Switch" }, { value: "DROPDOWN_SINGLE", label: "Dropdown" },
        ], row ? row.type : "TXT")}</select></div>
        <div class="ck-field"><label class="ck-label">Status</label><select class="ck-input" name="status">${TS.ui.options([{ value: "VISIBLE", label: "Visible" }, { value: "INVISIBLE", label: "Hidden" }], row ? row.status : "VISIBLE")}</select></div>
      </div>`,
      actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, onClick: function (hd, v) {
        if (U.check(A.saveCustomFieldDef(v, row && row.id), "Field saved")) CK.refresh();
      } }],
    });
  }
  CK.act["cf-add"] = function () { cfModal(null); };
  CK.act["cf-edit"] = function (el) { cfModal(TS.byId(CK.S().customFields, el.getAttribute("data-id"))); };

  var base = CK.views.settings.render;
  CK.views.settings.render = function (route) {
    var p = route.parts[1];
    if (TABS2.some(function (t) { return t[0] === p; })) {
      if (!CK.perm.isAdmin(CK.me())) return U.noAccess();
      return h`${U.pageHead("Workspace settings")}${settings2Body(p)}`;
    }
    return base(route);
  };

  CK.views.kiosks = {
    render: function () {
      return CK.web.guard("kiosk", "Shared tablets for clock-in with PIN or QR.", CK.perm.isAdmin(CK.me()) || CK.perm.isTM(CK.me()), function () {
        return h`${U.pageHead("Kiosks", h`<button class="ck-btn ck-btn-primary" data-act="kiosk-add">CREATE KIOSK</button>`)}
          <div class="ck-card">${CK.S().kiosks.map(function (k) {
            return h`<div class="ck-wsrow"><div><strong>${k.name}</strong> ${U.badge(k.status, k.status === "ACTIVE" ? "green" : "gray")}<div class="ck-muted">Default project: ${k.defaultProjectId ? CK.proj(k.defaultProjectId).name : "None"}</div></div>
              <button class="ck-btn" data-act="kiosk-launch" data-id="${k.id}">LAUNCH</button></div>`;
          })}</div>`;
      });
    },
  };
  CK.act["kiosk-add"] = function () {
    U.modal({
      title: "Create kiosk", body: h`<div class="ck-field"><label class="ck-label">Name</label><input class="ck-input" name="name" value="New kiosk"></div>`,
      actions: [{ label: "CANCEL" }, { label: "CREATE", primary: true, onClick: function (hd, v) {
        if (U.check(CK.api.saveKiosk({ name: v.name }), "Kiosk created")) CK.refresh();
      } }],
    });
  };

  CK.views.emails = {
    render: function () {
      return h`${U.pageHead("Notification emails (mock-up outbox)")}<div class="ck-card"><table class="ck-table"><thead><tr><th>To</th><th>Subject</th><th>At</th><th></th></tr></thead><tbody>
        ${CK.S().emails.map(function (m) {
          return h`<tr><td>${m.to}</td><td>${m.subject}</td><td>${TS.d.fmt(m.at, "MMM D, h:mm a")}</td>
            <td><button class="ck-link" data-act="email-prev" data-id="${m.id}">Preview</button></td></tr>`;
        })}
      </tbody></table></div>`;
    },
  };
  CK.act["email-prev"] = function (el) {
    var m = TS.byId(CK.S().emails, el.getAttribute("data-id"));
    if (!m) return;
    U.modal({ title: m.subject, size: "md", body: h`<p class="ck-muted">To: ${m.to}</p><pre class="ck-emailprev">${m.body || "(no body)"}</pre>`, actions: [{ label: "CLOSE" }] });
  };

  CK.views.beta = {
    render: function () {
      return h`${U.pageHead("Beta testing program")}<div class="ck-card ck-pad"><p class="ck-muted">Join early access for multi-level approval, Insights add-on and upcoming Calendar views.</p>
        <div class="ck-wsrow"><div><strong>Multi-level approval</strong> ${U.badge("Beta", "blue")}</div><label class="ck-check"><input type="checkbox" checked><span>Enrolled</span></label></div>
        <div class="ck-wsrow"><div><strong>Insights forecasting</strong> ${U.badge("COMING SOON", "gray")}</div></div>
        <div class="ck-wsrow"><div><strong>Calendar heat map</strong> ${U.badge("COMING SOON", "gray")}</div></div></div>`;
    },
  };
})();