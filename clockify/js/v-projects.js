/*
 * Clockify mock-up: PROJECTS list and the project page (TASKS, ACCESS, STATUS, FORECAST, NOTE, SETTINGS).
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var A = CK.api;
  var h = CK.h;

  /* ---------------- shared: rate modal and tiny markdown ---------------- */
  /** U.rateModal({title, current, currency, withModes, onSave(amount, mode, date) -> result}) */
  U.rateModal = function (o) {
    var cur = o.current == null ? "" : o.current;
    U.modal({
      title: o.title, size: "sm",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="rm-amt">${o.label || "Hourly rate"} (${o.currency || CK.S().ws.currency})</label><input id="rm-amt" class="ck-input" name="amount" inputmode="decimal" value="${cur}" placeholder="0.00" autofocus></div>
        ${o.withModes === false ? "" : h`<div class="ck-field"><label class="ck-label">Apply from</label>
        <label class="ck-check ck-block"><input type="radio" name="mode" value="today" checked><span>Today</span></label>
        <label class="ck-check ck-block"><input type="radio" name="mode" value="first"><span>First entry ever (all existing time)</span></label>
        <label class="ck-check ck-block"><input type="radio" name="mode" value="custom"><span>Custom date</span></label>
        <input class="ck-input ck-sm" type="date" name="date" value="${CK.today()}" aria-label="Custom effective date"></div>`}
        <div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, id: "rate-save", onClick: function (hd, v) {
        var r = o.onSave(String(v.amount).trim(), v.mode || "today", v.date);
        if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
        U.toast("Rate saved");
        CK.refresh();
      } }],
    });
  };
  /** Rate cell as Clockify shows it: "— | Change" or "75.00 USD | Change". */
  U.rateCell = function (hist, attr, canEdit) {
    var v = C.currentRate(hist);
    return h`<span class="ck-ratecell">${v == null ? h`<span class="ck-muted">&mdash;</span>` : F.amount(v)}${canEdit ? h` <span class="ck-muted">|</span> <button class="ck-link" ${TS.raw(attr)}>Change</button>` : ""}</span>`;
  };
  function inline(s) {
    return TS.esc(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>').replace(/(^|\s)(https?:\/\/[^\s<]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
  }
  CK.md = function (text) {
    var out = [];
    var list = false;
    String(text || "").split("\n").forEach(function (ln) {
      var m;
      if ((m = /^\s*[-*]\s+(.*)$/.exec(ln))) {
        if (!list) { out.push("<ul>"); list = true; }
        out.push("<li>" + inline(m[1]) + "</li>");
        return;
      }
      if (list) { out.push("</ul>"); list = false; }
      if ((m = /^(#{1,3})\s+(.*)$/.exec(ln))) out.push("<h" + (m[1].length + 2) + ">" + inline(m[2]) + "</h" + (m[1].length + 2) + ">");
      else if (ln.trim()) out.push("<p>" + inline(ln) + "</p>");
    });
    if (list) out.push("</ul>");
    return TS.raw(out.join(""));
  };

  /* ---------------- list ---------------- */
  function ls() {
    var u = CK.runtime.ui;
    if (!u.projects) {
      var def = { status: "ACTIVE", client: "", access: "", billing: "", q: "", alerts: false };
      u.projects = { draft: Object.assign({}, def), applied: Object.assign({}, def), sel: [] };
      U.pg("projects").size = CK.me().prefs.compactProjects ? 50 : 25;
    }
    return u.projects;
  }
  function visibleProjects(me) {
    var s = CK.S();
    return s.projects.filter(function (p) {
      if (p.template) return false;
      if (CK.perm.isAdmin(me)) return true;
      if (A.canManageProject(p, me)) return true;
      return C.canTrackOn(me, p) || p.archived && p.members.some(function (m) { return m.userId === me.id; });
    });
  }
  function progress(p) {
    var st = C.projectStats(p);
    var e = st.estimate;
    if (e.type === "none") return h`<span class="ck-muted">&mdash;</span>`;
    var pct = Math.min(100, e.pct);
    var txt = e.type === "time" ? F.durHM(e.used) + " / " + F.durHM(e.total) : F.amount(e.used) + " / " + F.amount(e.total);
    return h`<div class="ck-prog ${e.state === "over" ? "is-over" : e.state === "warn" ? "is-warn" : ""}" title="${txt}"><div class="ck-prog-bar"><div style="width:${pct}%"></div></div><span class="ck-prog-t">${Math.round(e.pct)}%${e.state !== "ok" ? h` <span title="${e.state === "over" ? "Over the estimate" : "Alert: " + Math.round(e.pct) + "% of the estimate used"}">${CK.icon("bell", 12)}</span>` : ""}</span></div>`;
  }
  function accessCell(p) {
    var mem = p.members.slice(0, 3);
    return h`<div class="ck-row"><span title="${p.public ? "Public" : "Private"}">${p.public ? CK.icon("globe", 14) : CK.icon("lock", 14)}</span><span class="ck-avstack">${mem.map(function (m) { return U.avatar(CK.user(m.userId), 22); })}</span>${p.members.length > 3 ? h`<span class="ck-muted">+${p.members.length - 3}</span>` : ""}${(p.groupIds || []).length ? h`<span class="ck-badge">${p.groupIds.length} ${p.groupIds.length === 1 ? "group" : "groups"}</span>` : ""}</div>`;
  }
  function listView() {
    var s = CK.S();
    var me = CK.me();
    var st = ls();
    var f = st.applied;
    var seeRates = CK.perm.canSeeRates(me);
    var rows = visibleProjects(me).filter(function (p) {
      if (f.status === "ACTIVE" && p.archived) return false;
      if (f.status === "ARCHIVED" && !p.archived) return false;
      if (f.client && (f.client === E_NONE ? p.clientId : p.clientId !== f.client)) return false;
      if (f.access === "public" && !p.public) return false;
      if (f.access === "private" && p.public) return false;
      if (f.access === "mine" && !p.members.some(function (m) { return m.userId === me.id; })) return false;
      if (f.billing === "billable" && !p.billable) return false;
      if (f.billing === "nonbillable" && p.billable) return false;
      if (f.q && p.name.toLowerCase().indexOf(f.q.toLowerCase()) === -1) return false;
      if (f.alerts && ["warn", "over"].indexOf(C.projectStats(p).estimate.state) === -1) return false;
      return true;
    });
    var alerts = visibleProjects(me).filter(function (p) { return !p.archived && ["warn", "over"].indexOf(C.projectStats(p).estimate.state) !== -1; }).length;
    var stats = {};
    rows.forEach(function (p) { stats[p.id] = C.projectStats(p); });
    var sort = U.sortState("projects", { key: "name", dir: "asc" });
    var getters = {
      name: function (p) { return p.name.toLowerCase(); },
      client: function (p) { var c = CK.client(p.clientId); return c ? c.name.toLowerCase() : ""; },
      tracked: function (p) { return stats[p.id].tracked; },
      amount: function (p) { return stats[p.id].amount; },
      progress: function (p) { return stats[p.id].estimate.pct; },
    };
    rows = CK.sortRows(rows, sort.key, sort.dir, getters[sort.key]);
    var pg = U.pg("projects");
    var pr = U.pager(rows, pg, "projects");
    var canCreate = CK.perm.can("createProjects", me);
    var canMgr = CK.perm.isAdmin(me);
    var sel = st.sel.filter(function (id) { return rows.some(function (p) { return p.id === id; }); });
    var cols = 6 + (seeRates ? 1 : 0);
    return h`${U.pageHead(CK.words("project"), h`${CK.plan.has("scheduling") && CK.perm.isAdmin(me) ? h`<a class="ck-btn ck-btn-ghost ck-btn-icon" href="#/scheduling?tab=projects" title="Forecast" aria-label="Forecast">${CK.icon("schedule", 18)}</a>` : ""}<button class="ck-btn ck-btn-ghost ck-btn-icon" data-act="pr-export" title="Export" aria-label="Export projects">${CK.icon("download", 18)}</button>${canCreate ? h`<button class="ck-btn ck-btn-primary" data-act="pr-new" id="create-project">CREATE NEW ${CK.word("project").toUpperCase()}</button>` : ""}`)}
      <div class="ck-card"><div class="ck-filters">
        <select class="ck-input ck-sm" data-chg="pr-f" data-k="status" aria-label="Status">${TS.ui.options([{ value: "ACTIVE", label: "Active" }, { value: "ARCHIVED", label: "Archived" }, { value: "ALL", label: "All" }], st.draft.status)}</select>
        <select class="ck-input ck-sm" data-chg="pr-f" data-k="client" aria-label="Client"><option value="">Client</option><option value="${E_NONE}" ${st.draft.client === E_NONE ? "selected" : ""}>Without client</option>${TS.ui.options(s.clients.filter(function (c) { return !c.archived; }).map(function (c) { return { value: c.id, label: c.name }; }), st.draft.client)}</select>
        <select class="ck-input ck-sm" data-chg="pr-f" data-k="access" aria-label="Access"><option value="">Access</option>${TS.ui.options([{ value: "public", label: "Public" }, { value: "private", label: "Private" }, { value: "mine", label: "Mine" }], st.draft.access)}</select>
        <select class="ck-input ck-sm" data-chg="pr-f" data-k="billing" aria-label="Billing"><option value="">Billing</option>${TS.ui.options([{ value: "billable", label: "Billable" }, { value: "nonbillable", label: "Non-billable" }], st.draft.billing)}</select>
        <input class="ck-input ck-sm" type="search" placeholder="Find by name" aria-label="Find by name" value="${st.draft.q}" data-inp="pr-q" data-kd="pr-q" data-fk="pr-q">
        <button class="ck-btn ck-btn-primary" data-act="pr-apply">APPLY FILTER</button>
        ${alerts ? h`<button class="ck-btn ${f.alerts ? "on" : ""}" data-act="pr-alerts" title="Projects at or over their estimate alert">${CK.icon("bell", 14)} ${alerts} ${alerts === 1 ? "alert" : "alerts"}</button>` : ""}
      </div>
      ${sel.length ? h`<div class="ck-bulkbar"><strong>${sel.length} selected</strong>${canMgr ? h`<button class="ck-btn" data-act="pr-bulk" data-op="archive">Archive</button><button class="ck-btn" data-act="pr-bulk" data-op="restore">Restore</button><button class="ck-btn" data-act="pr-bulk" data-op="client">Change client</button><button class="ck-btn" data-act="pr-bulk" data-op="billable">Edit billable</button><button class="ck-btn ck-btn-danger" data-act="pr-bulk" data-op="delete">Delete</button>` : h`<span class="ck-muted">Only admins can run bulk actions.</span>`}</div>` : ""}
      <table class="ck-table" data-sortkey="projects"><thead><tr><th class="ck-chkcol"><input type="checkbox" data-act="pr-all" aria-label="Select all projects" ${rows.length && sel.length === rows.length ? "checked" : ""}></th>${U.sortTh("NAME", "name", sort)}${U.sortTh("CLIENT", "client", sort)}${U.sortTh("TRACKED", "tracked", sort)}${seeRates ? U.sortTh("AMOUNT", "amount", sort) : ""}${U.sortTh("PROGRESS", "progress", sort)}<th>ACCESS</th><th></th></tr></thead><tbody>
      ${pr.slice.length ? pr.slice.map(function (p) {
        var c = CK.client(p.clientId);
        var stt = stats[p.id];
        return h`<tr class="${sel.indexOf(p.id) !== -1 ? "is-sel" : ""}"><td class="ck-chkcol"><input type="checkbox" data-act="pr-sel" data-id="${p.id}" aria-label="Select ${p.name}" ${sel.indexOf(p.id) !== -1 ? "checked" : ""}></td>
          <td><a class="ck-projname" href="#/projects/${p.id}" style="--pc:${p.color}">${U.dot(p.color, 10)} <span>${p.name}</span></a>${p.archived ? h` <span class="ck-badge">Archived</span>` : ""}${!p.billable ? "" : h` <span class="ck-bill on" title="Billable">${CK.icon("dollar", 12)}</span>`}</td>
          <td>${c ? c.name : h`<span class="ck-muted">&mdash;</span>`}</td><td>${F.durHM(stt.tracked)}</td>${seeRates ? h`<td>${F.amount(stt.amount)}</td>` : ""}<td>${progress(p)}</td><td>${accessCell(p)}</td>
          <td class="ck-right">${A.canManageProject(p, me) ? U.menuBtn("pr-menu", "Project actions", 'data-id="' + p.id + '"') : ""}</td></tr>`;
      }) : h`<tr><td colspan="${cols + 2}">${U.empty("list", rows.length ? "No results" : "No projects yet", f.q || f.client || f.access || f.billing || f.alerts ? "Try adjusting the filters to get some results." : "Create your first project and start tracking time against it.", canCreate && !(f.q || f.client || f.access || f.billing) ? h`<button class="ck-btn ck-btn-primary" data-act="pr-new">CREATE NEW ${CK.word("project").toUpperCase()}</button>` : "")}</td></tr>`}</tbody></table>${pr.html}</div>`;
  }
  var E_NONE = "__none__";

  CK.chg["pr-f"] = function (el) { ls().draft[el.getAttribute("data-k")] = el.value; };
  CK.inp["pr-q"] = function (el) { ls().draft.q = el.value; };
  CK.keys["pr-q"] = function (el, e) { if (e.key === "Enter") { ls().draft.q = el.value; CK.act["pr-apply"](); } };
  CK.act["pr-apply"] = function () { var st = ls(); st.applied = Object.assign({}, st.draft, { alerts: st.applied.alerts }); st.sel = []; U.pg("projects").page = 1; CK.refresh(); };
  CK.act["pr-alerts"] = function () { var st = ls(); st.applied.alerts = !st.applied.alerts; st.draft.alerts = st.applied.alerts; CK.refresh(); };
  CK.act["pr-new"] = function () { U.createProjectModal({ onCreated: function (p) { TS.route.go("/projects/" + p.id); } }); };
  CK.act["pr-all"] = function (el) {
    var st = ls();
    var me = CK.me();
    st.sel = el.checked ? visibleProjects(me).map(function (p) { return p.id; }) : [];
    CK.refresh();
  };
  CK.act["pr-sel"] = function (el) {
    var st = ls();
    var id = el.getAttribute("data-id");
    var i = st.sel.indexOf(id);
    if (el.checked && i === -1) st.sel.push(id);
    if (!el.checked && i !== -1) st.sel.splice(i, 1);
    CK.refresh();
  };
  CK.act["pr-export"] = function () {
    var me = CK.me();
    var seeRates = CK.perm.canSeeRates(me);
    var head = ["Name", "Client", "Tracked (h)", "Billable", "Access", "Status"].concat(seeRates ? ["Amount"] : []);
    var rows = visibleProjects(me).map(function (p) {
      var c = CK.client(p.clientId);
      var st = C.projectStats(p);
      return [p.name, c ? c.name : "", CK.round2(st.tracked / 3600), p.billable ? "Yes" : "No", p.public ? "Public" : "Private", p.archived ? "Archived" : "Active"].concat(seeRates ? [CK.round2(st.amount)] : []);
    });
    CK.file.csv("Clockify_Projects.csv", head, rows);
    U.toast("Projects exported as CSV");
  };
  function projectAction(op, ids) {
    var errs = [];
    ids.forEach(function (id) {
      var r = op === "archive" ? A.archiveProject(id) : op === "restore" ? A.restoreProject(id) : A.deleteProject(id);
      if (!r.ok) errs.push(r.error);
    });
    if (errs.length) U.error(errs[0]);
    CK.refresh();
    return !errs.length;
  }
  CK.act["pr-bulk"] = function (el) {
    var st = ls();
    var op = el.getAttribute("data-op");
    var ids = st.sel.slice();
    if (op === "delete") {
      U.confirmDelete("Delete " + ids.length + " selected project(s) and all their time entries? This cannot be undone.", "Delete projects").then(function (y) { if (y && projectAction("delete", ids)) st.sel = []; });
    } else if (op === "archive" || op === "restore") {
      if (projectAction(op, ids)) { U.toast(ids.length + " project(s) " + (op === "archive" ? "archived" : "restored")); st.sel = []; }
    } else if (op === "client") {
      U.modal({ title: "Change client", size: "sm", body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label">Client</label><select class="ck-input" name="client" autofocus><option value="">No client</option>${TS.ui.options(CK.S().clients.filter(function (c) { return !c.archived; }).map(function (c) { return { value: c.id, label: c.name }; }), "")}</select></div><div class="ts-error" data-err></div></div>`, actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, onClick: function (hd, v) {
        for (var i = 0; i < ids.length; i++) { var r = A.updateProject(ids[i], { clientId: v.client }); if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; } }
        U.toast("Client changed"); st.sel = []; CK.refresh();
      } }] });
    } else if (op === "billable") {
      U.modal({ title: "Edit billable", size: "sm", body: h`<div class="ck-form"><label class="ck-check ck-block"><input type="radio" name="b" value="1" checked><span>Billable</span></label><label class="ck-check ck-block"><input type="radio" name="b" value="0"><span>Non-billable</span></label><div class="ts-error" data-err></div></div>`, actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, onClick: function (hd, v) {
        for (var i = 0; i < ids.length; i++) { var r = A.updateProject(ids[i], { billable: v.b === "1" }); if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; } }
        U.toast("Billable updated"); st.sel = []; CK.refresh();
      } }] });
    }
  };
  CK.act["pr-menu"] = function (el) {
    var p = CK.proj(el.getAttribute("data-id"));
    var me = CK.me();
    var items = [{ label: "Edit", onClick: function () { TS.route.go("/projects/" + p.id, { tab: "settings" }); } }];
    items.push(p.archived ? { label: "Restore", onClick: function () { var r = A.restoreProject(p.id); if (U.check(r, "Project restored")) CK.refresh(); } } : { label: "Archive", onClick: function () { archiveFlow(p); } });
    if (CK.plan.has("projectTemplates") || p.template) items.push({ label: p.template ? "Don't use as template" : "Make template", onClick: function () { var r = A.setTemplate(p.id, !p.template); if (U.check(r, p.template ? "Removed from templates" : "Marked as template")) CK.refresh(); } });
    else items.push({ label: "Make template (Basic)", onClick: function () { CK.plan.upsell("projectTemplates"); } });
    items.push({ label: "Delete", danger: true, onClick: function () { deleteFlow(p); } });
    void me;
    TS.ui.menu(el, items, {});
  };
  function archiveFlow(p) {
    var hasOpen = CK.S().tasks.some(function (t) { return t.projectId === p.id && t.status !== "DONE"; });
    U.modal({ title: "Archive project", size: "sm", body: h`<div class="ck-form"><p>Archive <strong>${p.name}</strong>? Nobody can track new time on an archived project.</p>${hasOpen ? h`<label class="ck-check"><input type="checkbox" name="done"><span>Also mark all tasks as done</span></label>` : ""}</div>`, actions: [{ label: "CANCEL" }, { label: "ARCHIVE", primary: true, id: "archive-project", onClick: function (hd, v) {
      var r = A.archiveProject(p.id, !!v.done);
      if (!U.check(r, "Project archived")) return false;
      CK.refresh();
    } }] });
  }
  function deleteFlow(p) {
    U.confirmDelete("Delete " + p.name + "? Its tasks and all time tracked on it are removed. This cannot be undone.", "Delete project").then(function (y) {
      if (!y) return;
      var r = A.deleteProject(p.id);
      if (U.check(r, "Project deleted")) { if (TS.route.parse().parts[1]) TS.route.go("/projects"); else CK.refresh(); }
    });
  }

  /* ---------------- project page ---------------- */
  function canStatus(me, p) {
    return CK.perm.isAdmin(me) || A.canManageProject(p, me) || CK.perm.can("projectStatus", me) && (p.members.some(function (m) { return m.userId === me.id; }) || p.public);
  }
  function tabsFor(me, p) {
    var mgr = A.canManageProject(p, me);
    var t = [["tasks", "TASKS"]];
    if (mgr || p.members.some(function (m) { return m.userId === me.id; })) t.push(["access", "ACCESS"]);
    if (canStatus(me, p)) t.push(["status", "STATUS"]);
    if (CK.plan.has("scheduling") && mgr) t.push(["forecast", "FORECAST"]);
    t.push(["note", "NOTE"]);
    if (mgr) t.push(["settings", "SETTINGS"]);
    return t;
  }
  function ps(p) {
    var u = CK.runtime.ui;
    var all = u.projPage || (u.projPage = {});
    return all[p.id] || (all[p.id] = { taskShow: "active", taskQ: "", taskAssignee: "", memberQ: "", noteEdit: false, noteDraft: null });
  }
  function projectPage(route) {
    var me = CK.me();
    var p = CK.proj(route.parts[1]);
    if (!p || (p.template && !CK.perm.isAdmin(me))) return U.noAccess("This project does not exist.");
    if (!visibleProjects(me).some(function (x) { return x.id === p.id; }) && !p.template) return U.noAccess("You do not have access to this project.");
    var tabs = tabsFor(me, p);
    var tab = route.query.tab || "tasks";
    if (!tabs.some(function (t) { return t[0] === tab; })) tab = "tasks";
    var body = ({ tasks: tasksTab, access: accessTab, status: statusTab, forecast: forecastTab, note: noteTab, settings: settingsTab })[tab](p, me);
    var c = CK.client(p.clientId);
    return h`<div class="ck-pagehead"><div><a class="ck-link" href="#/projects">${CK.icon("chevL", 12)} ${CK.words("project")}</a><h1 class="ck-h1 ck-projtitle">${U.dot(p.color, 14)} ${p.name}${c ? h` <span class="ck-muted ck-small">${c.name}</span>` : ""}${p.archived ? h` <span class="ck-badge">Archived</span>` : ""}${p.template ? h` <span class="ck-badge ck-badge-blue">Template</span>` : ""}</h1></div></div>
      <div class="ck-tabs">${tabs.map(function (t) { return h`<a class="ts-tab ${tab === t[0] ? "is-active" : ""}" href="#/projects/${p.id}?tab=${t[0]}" role="tab" aria-selected="${tab === t[0]}">${t[1]}</a>`; })}</div>${body}`;
  }

  /* ---- tasks ---- */
  function tasksTab(p, me) {
    var s = CK.S();
    var st = ps(p);
    var mgr = A.canManageProject(p, me);
    var canAdd = CK.perm.can("createTasks", me) || mgr;
    var seeRates = CK.perm.canSeeRates(me);
    var tasks = s.tasks.filter(function (t) {
      if (t.projectId !== p.id) return false;
      if (st.taskShow === "active" && t.status === "DONE") return false;
      if (st.taskShow === "done" && t.status !== "DONE") return false;
      if (st.taskQ && t.name.toLowerCase().indexOf(st.taskQ.toLowerCase()) === -1) return false;
      if (st.taskAssignee) {
        if (st.taskAssignee.indexOf("g:") === 0) {
          var g = CK.group(st.taskAssignee.slice(2));
          if (!g || !t.assigneeIds.some(function (x) { return g.memberIds.indexOf(x) !== -1; })) return false;
        } else if (t.assigneeIds.indexOf(st.taskAssignee) === -1) return false;
      }
      return true;
    });
    var tracked = {};
    s.entries.forEach(function (e) { if (e.projectId === p.id && e.taskId) tracked[e.taskId] = (tracked[e.taskId] || 0) + C.sec(e); });
    return h`<div class="ck-card"><div class="ck-filters">
      <select class="ck-input ck-sm" data-chg="pp-task-assignee" aria-label="Assignee"><option value="">Anyone</option>${TS.ui.options(p.members.map(function (m) { return { value: m.userId, label: CK.userName(m.userId) }; }).concat(s.groups.map(function (g) { return { value: "g:" + g.id, label: g.name + " (group)" }; })), st.taskAssignee)}</select>
      ${seeRates ? h`<span class="ck-muted">Project billable rate</span> ${U.rateCell(p.rate, 'data-act="pp-rate" data-id="' + p.id + '"', mgr)}` : ""}
      <div class="ck-grow"></div>
      <select class="ck-input ck-sm" data-chg="pp-task-show" aria-label="Show tasks">${TS.ui.options([{ value: "active", label: "Show active" }, { value: "done", label: "Show done" }, { value: "all", label: "Show all" }], st.taskShow)}</select>
      <input class="ck-input ck-sm" type="search" placeholder="Search by name" aria-label="Search tasks" value="${st.taskQ}" data-inp="pp-task-q" data-fk="pp-task-q"></div>
      ${canAdd && !p.archived ? h`<form class="ck-addrow" data-submit="pp-task-add" data-id="${p.id}"><input class="ck-input" name="name" placeholder="Add new Task" aria-label="Add new Task" maxlength="1000" autocomplete="off"><button class="ck-btn ck-btn-primary" type="submit">ADD</button></form>` : ""}
      ${tasks.length ? h`<table class="ck-table"><thead><tr><th class="ck-chkcol"></th><th>Task</th><th>Assignee</th><th>Tracked</th><th>Estimate</th><th>Billable</th>${seeRates && CK.plan.has("taskRates") ? h`<th>Rate</th>` : ""}${seeRates && CK.plan.has("costRates") ? h`<th>Cost rate</th>` : ""}<th></th></tr></thead><tbody>${tasks.map(function (t) {
        return h`<tr class="${t.status === "DONE" ? "is-done" : ""}"><td class="ck-chkcol"><input type="checkbox" data-act="pp-task-done" data-id="${t.id}" aria-label="Mark ${t.name} done" ${t.status === "DONE" ? "checked" : ""} ${mgr ? "" : "disabled"}></td>
          <td class="${t.status === "DONE" ? "ck-strike" : ""}">${t.name}</td>
          <td>${t.assigneeIds.length ? t.assigneeIds.map(function (id) { return h`<span class="ck-chip">${CK.userName(id)}</span> `; }) : ""}${mgr ? h`<button class="ck-link" data-act="pp-task-assign" data-id="${t.id}">+ Assignee</button>` : ""}</td>
          <td>${tracked[t.id] ? F.durHM(tracked[t.id]) : h`<span class="ck-muted">0:00</span>`}</td>
          <td>${t.estimate ? F.durHM(t.estimate * 60) : ""} ${mgr ? h`<button class="ck-link" data-act="pp-task-est" data-id="${t.id}">${t.estimate ? "Edit" : "+ Estimate"}</button>` : ""}</td>
          <td><button class="ck-iconbtn ck-bill ${t.billable ? "on" : ""}" data-act="pp-task-bill" data-id="${t.id}" aria-pressed="${!!t.billable}" aria-label="Billable" ${mgr ? "" : "disabled"}>${CK.icon("dollar", 14)}</button></td>
          ${seeRates && CK.plan.has("taskRates") ? h`<td>${U.rateCell(t.rate, 'data-act="pp-task-rate" data-id="' + t.id + '"', mgr)}</td>` : ""}
          ${seeRates && CK.plan.has("costRates") ? h`<td>${U.rateCell(t.costRate, 'data-act="pp-task-cost" data-id="' + t.id + '"', mgr)}</td>` : ""}
          <td class="ck-right">${mgr ? U.menuBtn("pp-task-menu", "Task actions", 'data-id="' + t.id + '"') : ""}</td></tr>`;
      })}</tbody></table>` : U.empty("list", "No tasks yet", "Add your first one and start tracking progress.")}</div>`;
  }
  CK.chg["pp-task-assignee"] = function (el) { ps(CK.proj(TS.route.parse().parts[1])).taskAssignee = el.value; CK.refresh(); };
  CK.chg["pp-task-show"] = function (el) { ps(CK.proj(TS.route.parse().parts[1])).taskShow = el.value; CK.refresh(); };
  CK.inp["pp-task-q"] = function (el) { ps(CK.proj(TS.route.parse().parts[1])).taskQ = el.value; CK.refreshSoon(); };
  CK.act["pp-task-add"] = function (form) {
    var name = form.elements.name.value;
    var r = A.createTask(form.getAttribute("data-id"), name);
    if (!U.check(r)) return;
    U.toast("Task added");
    CK.refresh();
  };
  CK.act["pp-task-done"] = function (el) {
    var r = A.updateTask(el.getAttribute("data-id"), { status: el.checked ? "DONE" : "ACTIVE" });
    if (!U.check(r)) return CK.refresh();
    CK.refresh();
  };
  CK.act["pp-task-bill"] = function (el) {
    var t = CK.task(el.getAttribute("data-id"));
    if (U.check(A.updateTask(t.id, { billable: !t.billable }))) CK.refresh();
  };
  CK.act["pp-task-assign"] = function (el) {
    var t = CK.task(el.getAttribute("data-id"));
    var p = CK.proj(t.projectId);
    U.multiPick(el, { items: p.members.map(function (m) { return { id: m.userId, label: CK.userName(m.userId) }; }), selected: t.assigneeIds, placeholder: "Search members", onChange: function (ids) { if (U.check(A.updateTask(t.id, { assigneeIds: ids.slice() }))) CK.refresh(); } });
  };
  CK.act["pp-task-est"] = function (el) {
    var t = CK.task(el.getAttribute("data-id"));
    U.modal({ title: "Task estimate", size: "sm", body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="te">Estimate (hh:mm or hours)</label><input id="te" class="ck-input" name="est" value="${t.estimate ? F.durHM(t.estimate * 60) : ""}" placeholder="e.g. 40:00 or 40" autofocus></div><div class="ts-error" data-err></div></div>`, actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, onClick: function (hd, v) {
      var raw = String(v.est).trim();
      var mins = raw ? TS.dur.parse(raw.indexOf(":") === -1 && !/[a-z]/i.test(raw) ? raw + "h" : raw) : 0;
      if (raw && (mins == null || isNaN(mins))) { hd.el.querySelector("[data-err]").textContent = "Enter a valid estimate such as 40:00."; return false; }
      var r = A.updateTask(t.id, { estimate: Math.round(raw ? mins : 0) });
      if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
      CK.refresh();
    } }] });
  };
  function taskRate(field) {
    return function (el) {
      var t = CK.task(el.getAttribute("data-id"));
      U.rateModal({ title: field === "rate" ? "Task billable rate" : "Task cost rate", current: C.currentRate(t[field]), onSave: function (amt, mode, date) {
        if (amt !== "" && (isNaN(+amt) || +amt < 0)) return A.fail("Enter a valid rate.");
        return A.updateTask(t.id, (function () { var o = {}; o[field] = amt === "" ? null : C.applyRate(t[field], +amt, mode === "first" ? "all" : mode, date); return o; })());
      } });
    };
  }
  CK.act["pp-task-rate"] = taskRate("rate");
  CK.act["pp-task-cost"] = taskRate("costRate");
  CK.act["pp-task-menu"] = function (el) {
    var t = CK.task(el.getAttribute("data-id"));
    TS.ui.menu(el, [
      { label: "Edit", onClick: function () {
        U.modal({ title: "Edit task", size: "sm", body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="tn">Task name</label><input id="tn" class="ck-input" name="name" value="${t.name}" maxlength="1000" autofocus></div><div class="ts-error" data-err></div></div>`, actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, onClick: function (hd, v) {
          var r = A.updateTask(t.id, { name: v.name });
          if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
          CK.refresh();
        } }] });
      } },
      { label: t.status === "DONE" ? "Mark active" : "Mark done", onClick: function () { if (U.check(A.updateTask(t.id, { status: t.status === "DONE" ? "ACTIVE" : "DONE" }))) CK.refresh(); } },
      { label: "Delete", danger: true, onClick: function () {
        U.confirmDelete("Delete the task " + t.name + "? Time entries keep their time but lose the task.", "Delete task").then(function (y) { if (y && U.check(A.deleteTask(t.id), "Task deleted")) CK.refresh(); });
      } },
    ], {});
  };
  CK.act["pp-rate"] = function (el) {
    var p = CK.proj(el.getAttribute("data-id"));
    U.rateModal({ title: "Project billable rate", current: C.currentRate(p.rate), onSave: function (amt, mode, date) {
      if (amt !== "" && (isNaN(+amt) || +amt < 0)) return A.fail("Enter a valid rate.");
      return A.updateProject(p.id, { rate: amt === "" ? [] : C.applyRate(p.rate, +amt, mode === "first" ? "all" : mode, date) });
    } });
  };

  /* ---- access ---- */
  function accessTab(p, me) {
    var st = ps(p);
    var mgr = A.canManageProject(p, me);
    var seeRates = CK.perm.canSeeRates(me);
    var members = p.members.filter(function (m) { return !st.memberQ || CK.userName(m.userId).toLowerCase().indexOf(st.memberQ.toLowerCase()) !== -1; });
    return h`<div class="ck-card"><div class="ck-filters"><span class="ck-badge ${p.public ? "ck-badge-green" : "ck-badge-amber"}">${p.public ? "Public" : "Private"}</span><span class="ck-muted ck-small">${p.public ? "Everyone in the workspace can track time on this project." : "Only members and groups can track time on this project."}</span><div class="ck-grow"></div>
      <input class="ck-input ck-sm" type="search" placeholder="Search members" aria-label="Search members" value="${st.memberQ}" data-inp="pp-mem-q" data-fk="pp-mem-q">
      ${mgr ? h`<button class="ck-btn ck-btn-primary" data-act="pp-add-members" data-id="${p.id}">+ Add members</button>` : ""}</div>
      <table class="ck-table"><thead><tr><th>Name</th><th>Project manager</th>${seeRates ? h`<th>Billable rate</th>` : ""}${seeRates && CK.plan.has("costRates") ? h`<th>Cost rate</th>` : ""}<th></th></tr></thead><tbody>
      ${members.map(function (m) {
        var u = CK.user(m.userId);
        return h`<tr><td><div class="ck-row">${U.avatar(u, 26)} <div><div>${CK.userName(m.userId)}</div><div class="ck-muted ck-small">${u ? u.email : ""}</div></div></div></td>
          <td>${CK.plan.has("pm") ? h`<label class="ck-switch"><input type="checkbox" data-chg="pp-pm" data-id="${p.id}" data-uid="${m.userId}" ${m.manager ? "checked" : ""} ${mgr ? "" : "disabled"} aria-label="Project manager: ${CK.userName(m.userId)}"><span class="ck-switch-track"></span></label>` : h`<span class="ck-muted">${m.manager ? "Project manager" : "&mdash;"}</span> ${U.lockChip("pm")}`}</td>
          ${seeRates ? h`<td>${U.rateCell(m.rate, 'data-act="pp-mrate" data-id="' + p.id + '" data-uid="' + m.userId + '" data-f="rate"', mgr)}</td>` : ""}
          ${seeRates && CK.plan.has("costRates") ? h`<td>${U.rateCell(m.costRate, 'data-act="pp-mrate" data-id="' + p.id + '" data-uid="' + m.userId + '" data-f="costRate"', mgr)}</td>` : ""}
          <td class="ck-right">${mgr ? h`<button class="ck-iconbtn" data-act="pp-mem-del" data-id="${p.id}" data-uid="${m.userId}" aria-label="Remove ${CK.userName(m.userId)}">${CK.icon("close", 14)}</button>` : ""}</td></tr>`;
      })}
      ${(p.groupIds || []).map(function (gid) {
        var g = CK.group(gid);
        return g ? h`<tr><td><div class="ck-row">${CK.icon("user", 16)} ${g.name} <span class="ck-badge">Group - ${g.memberIds.length} members</span></div></td><td></td>${seeRates ? h`<td></td>` : ""}${seeRates && CK.plan.has("costRates") ? h`<td></td>` : ""}<td class="ck-right">${mgr ? h`<button class="ck-iconbtn" data-act="pp-grp-del" data-id="${p.id}" data-gid="${gid}" aria-label="Remove group ${g.name}">${CK.icon("close", 14)}</button>` : ""}</td></tr>` : "";
      })}</tbody></table>
      ${!members.length && !(p.groupIds || []).length ? U.empty("list", "No members", "Add members to give them access.") : ""}</div>`;
  }
  CK.inp["pp-mem-q"] = function (el) { ps(CK.proj(TS.route.parse().parts[1])).memberQ = el.value; CK.refreshSoon(); };
  CK.act["pp-add-members"] = function (el) {
    var p = CK.proj(el.getAttribute("data-id"));
    var s = CK.S();
    var items = s.users.filter(function (u) { return u.status === "ACTIVE" && !p.members.some(function (m) { return m.userId === u.id; }); }).map(function (u) { return { id: u.id, label: u.name, sub: u.email }; })
      .concat(s.groups.filter(function (g) { return (p.groupIds || []).indexOf(g.id) === -1; }).map(function (g) { return { id: "g:" + g.id, label: g.name, sub: "Group - " + g.memberIds.length + " members" }; }));
    U.multiPick(el, { items: items, selected: [], placeholder: "Search users and groups", emptyText: "Everyone already has access.", onChange: function (ids) {
      var r = A.addProjectMembers(p.id, ids.filter(function (x) { return x.indexOf("g:") !== 0; }), ids.filter(function (x) { return x.indexOf("g:") === 0; }).map(function (x) { return x.slice(2); }));
      if (U.check(r, "Access updated")) CK.refresh();
    } });
  };
  CK.chg["pp-pm"] = function (el) {
    var r = A.setProjectManager(el.getAttribute("data-id"), el.getAttribute("data-uid"), el.checked);
    if (!U.check(r, el.checked ? "Project manager added" : "Project manager removed")) return CK.refresh();
    CK.refresh();
  };
  CK.act["pp-mrate"] = function (el) {
    var p = CK.proj(el.getAttribute("data-id"));
    var uid = el.getAttribute("data-uid");
    var f = el.getAttribute("data-f");
    var m = p.members.filter(function (x) { return x.userId === uid; })[0];
    U.rateModal({ title: (f === "rate" ? "Billable rate: " : "Cost rate: ") + CK.userName(uid), current: C.currentRate(m[f]), onSave: function (amt, mode, date) { return A.setMemberRate(p.id, uid, f, amt, mode === "first" ? "all" : mode, date); } });
  };
  CK.act["pp-mem-del"] = function (el) {
    var uid = el.getAttribute("data-uid");
    U.confirmDelete("Remove " + CK.userName(uid) + " from this project? Their tracked time stays.", "Remove member", "REMOVE").then(function (y) { if (y && U.check(A.removeProjectMember(el.getAttribute("data-id"), uid), "Member removed")) CK.refresh(); });
  };
  CK.act["pp-grp-del"] = function (el) {
    if (U.check(A.removeProjectGroup(el.getAttribute("data-id"), el.getAttribute("data-gid")), "Group removed")) CK.refresh();
  };

  /* ---- status ---- */
  function statusTab(p, me) {
    var s = CK.S();
    var seeRates = CK.perm.canSeeRates(me);
    var stt = C.projectStats(p);
    var est = stt.estimate;
    var byTask = {};
    s.entries.forEach(function (e) {
      if (e.projectId !== p.id || e.type === "BREAK") return;
      var k = e.taskId || "";
      var o = byTask[k] || (byTask[k] = { sec: 0, amount: 0 });
      o.sec += C.sec(e);
      o.amount += e.billable ? (C.sec(e) / 3600) * C.rateFor(e).amount : 0;
    });
    var rows = Object.keys(byTask).map(function (k) { var t = k ? CK.task(k) : null; return { name: t ? t.name : "(No task)", est: t ? t.estimate * 60 : 0, sec: byTask[k].sec, amount: byTask[k].amount }; }).sort(function (a, b) { return b.sec - a.sec; });
    var donut = rows.map(function (r, i) { return { label: r.name, value: r.sec, color: ["#03A9F4", "#4CAF50", "#FF9800", "#9C27B0", "#E91E63", "#607D8B", "#795548", "#00BCD4"][i % 8] }; });
    return h`<div class="ck-stats">${U.stat("Tracked", F.dur(stt.tracked))}${U.stat("Billable", F.dur(stt.billableSec))}${CK.plan.has("expenses") ? U.stat("Expenses", F.amount(stt.expenses)) : ""}${seeRates ? U.stat("Amount", F.amount(stt.amount)) : ""}${est.type !== "none" ? U.stat(est.type === "time" ? "Time estimate" : "Budget", est.type === "time" ? F.durHM(est.used) + " / " + F.durHM(est.total) : F.amount(est.used) + " / " + F.amount(est.total), Math.round(est.pct) + "% used") : ""}</div>
      ${est.type !== "none" ? h`<div class="ck-card ck-pad"><div class="ck-row"><strong class="ck-grow">${est.type === "time" ? "Time estimate" : "Project budget"}</strong>${est.state === "over" ? h`<span class="ck-badge ck-badge-red">Over by ${est.type === "time" ? F.durHM(est.used - est.total) : F.amount(est.used - est.total)}</span>` : est.state === "warn" ? h`<span class="ck-badge ck-badge-amber">Alert: ${Math.round(est.pct)}% used</span>` : h`<span class="ck-badge ck-badge-green">On track</span>`}</div>${progress(p)}</div>` : ""}
      <div class="ck-dash-grid"><div class="ck-card"><table class="ck-table"><thead><tr><th>Task</th><th>Tracked</th>${CK.plan.has("estimates") ? h`<th>Estimate</th>` : ""}${seeRates ? h`<th>Amount</th>` : ""}</tr></thead><tbody>${rows.length ? rows.map(function (r) { return h`<tr><td>${r.name}</td><td>${F.durHM(r.sec)}</td>${CK.plan.has("estimates") ? h`<td>${r.est ? F.durHM(r.est) + " (" + Math.round((r.sec / r.est) * 100) + "%)" : h`<span class="ck-muted">&mdash;</span>`}</td>` : ""}${seeRates ? h`<td>${F.amount(r.amount)}</td>` : ""}</tr>`; }) : h`<tr><td colspan="4">${U.empty("list", "No time tracked yet", "Time tracked on this project will show up here.")}</td></tr>`}</tbody></table></div>
      <div class="ck-card ck-pad ck-center"><h2 class="ck-h3 ck-left">Tracked by task</h2>${rows.length ? TS.charts.donut({ items: donut, size: 180, center: F.durHM(stt.tracked), sub: "tracked" }) : h`<span class="ck-muted">No data</span>`}</div></div>`;
  }

  /* ---- forecast ---- */
  function forecastTab(p) {
    var s = CK.S();
    var today = CK.today();
    var w0 = D.weekStart(today, F.weekStart());
    var weeks = [-3, -2, -1, 0, 1, 2, 3, 4].map(function (i) { return D.addDays(w0, i * 7); });
    var users = TS.uniq(p.members.map(function (m) { return m.userId; }).concat(s.assignments.filter(function (a) { return a.projectId === p.id; }).map(function (a) { return a.userId; })));
    var me = CK.me();
    function sched(uid, w) { return TS.sum(D.range(w, D.addDays(w, 6)), function (d) { return s.assignments.some(function (a) { return a.projectId === p.id && a.userId === uid; }) ? C.assignedHours(uid, d, me, p.id) : 0; }); }
    function trk(uid, w) { return TS.sum(s.entries.filter(function (e) { return e.projectId === p.id && e.userId === uid && D.date(e.start) >= w && D.date(e.start) <= D.addDays(w, 6); }), function (e) { return C.sec(e); }) / 3600; }
    var totS = 0;
    var totT = 0;
    var body = users.map(function (uid) {
      return h`<tr><td>${CK.userName(uid)}</td>${weeks.map(function (w) { var a = sched(uid, w); var t = trk(uid, w); totS += a; totT += t; return h`<td class="ck-num ${w === w0 ? "is-today" : ""}" title="Scheduled ${TS.num(a, 1)}h, tracked ${TS.num(t, 1)}h"><span class="ck-fc-s">${a ? TS.num(a, 1) : "-"}</span> / <span class="${t > a && a ? "ck-danger" : ""}">${t ? TS.num(t, 1) : "-"}</span></td>`; })}</tr>`;
    });
    var ms = s.milestones.filter(function (m) { return m.projectId === p.id; });
    return h`<div class="ck-card"><div class="ck-pad ck-muted">Scheduled hours / tracked hours per week. Scheduled: ${TS.num(totS, 1)}h. Tracked in these weeks: ${TS.num(totT, 1)}h.${ms.length ? " Milestones: " + ms.map(function (m) { return m.name + " (" + F.date(m.date) + ")"; }).join(", ") : ""}</div>
      ${users.length ? h`<table class="ck-table"><thead><tr><th>Member</th>${weeks.map(function (w) { return h`<th class="ck-num">${D.fmt(w, "MMM D")}</th>`; })}</tr></thead><tbody>${body}</tbody></table>` : U.empty("list", "Nothing scheduled", "Add assignments on the Schedule page to see a forecast.", h`<a class="ck-btn ck-btn-primary" href="#/scheduling">GO TO SCHEDULE</a>`)}</div>`;
  }

  /* ---- note ---- */
  function noteTab(p, me) {
    var st = ps(p);
    var mgr = A.canManageProject(p, me);
    if (st.noteEdit && mgr) {
      var txt = st.noteDraft == null ? p.note : st.noteDraft;
      return h`<div class="ck-card ck-pad"><textarea class="ck-input ck-note-ed" rows="12" name="note" aria-label="Project note (Markdown)" data-inp="pp-note" data-fk="pp-note" maxlength="16384">${txt}</textarea><div class="ck-row ck-mt"><span class="ck-muted ck-small" id="pp-note-count">${txt.length.toLocaleString("en-US")} / 16,384</span><div class="ck-grow"></div><button class="ck-btn" data-act="pp-note-cancel" data-id="${p.id}">CANCEL</button><button class="ck-btn ck-btn-primary" data-act="pp-note-save" data-id="${p.id}">SAVE</button></div></div>`;
    }
    return h`<div class="ck-card ck-pad">${p.note ? h`<div class="ck-md">${CK.md(p.note)}</div>` : h`<p class="ck-muted">No note yet.${mgr ? " Add Markdown notes for the team." : ""}</p>`}${mgr ? h`<div class="ck-mt"><button class="ck-btn" data-act="pp-note-edit" data-id="${p.id}">EDIT NOTE</button></div>` : ""}</div>`;
  }
  CK.act["pp-note-edit"] = function (el) { var st = ps(CK.proj(el.getAttribute("data-id"))); st.noteEdit = true; st.noteDraft = null; CK.refresh(); };
  CK.act["pp-note-cancel"] = function (el) { var st = ps(CK.proj(el.getAttribute("data-id"))); st.noteEdit = false; st.noteDraft = null; CK.refresh(); };
  CK.inp["pp-note"] = function (el) {
    var p = CK.proj(TS.route.parse().parts[1]);
    ps(p).noteDraft = el.value;
    var c = document.getElementById("pp-note-count");
    if (c) c.textContent = el.value.length.toLocaleString("en-US") + " / 16,384";
  };
  CK.act["pp-note-save"] = function (el) {
    var p = CK.proj(el.getAttribute("data-id"));
    var st = ps(p);
    var r = A.updateProject(p.id, { note: st.noteDraft == null ? p.note : st.noteDraft });
    if (!U.check(r, "Note saved")) return;
    st.noteEdit = false;
    st.noteDraft = null;
    CK.refresh();
  };

  /* ---- settings ---- */
  function settingsTab(p, me) {
    var s = CK.S();
    var e = p.estimate;
    var cfs = s.customFields.filter(function (c) { return c.status === "VISIBLE"; });
    var canBill = CK.plan.has("billable");
    return h`<form class="ck-card ck-pad ck-form ck-settings" data-submit="pp-save" data-id="${p.id}">
      <div class="ck-row2"><div class="ck-field"><label class="ck-label" for="ps-name">Project name</label><input id="ps-name" class="ck-input" name="name" value="${p.name}" maxlength="250"></div>
      <div class="ck-field"><label class="ck-label" for="ps-client">Client</label><select id="ps-client" class="ck-input" name="clientId"><option value="">No client</option>${TS.ui.options(s.clients.filter(function (c) { return !c.archived || c.id === p.clientId; }).map(function (c) { return { value: c.id, label: c.name }; }), p.clientId)}</select></div></div>
      <div class="ck-row2"><div class="ck-field"><label class="ck-label">Color</label><div class="ck-swatches">${A.COLORS.map(function (c) { return TS.raw('<label class="ck-swatch' + (c === p.color ? " is-on" : "") + '" style="background:' + c + '"><input type="radio" name="color" value="' + c + '"' + (c === p.color ? " checked" : "") + ' aria-label="Color ' + c + '"></label>'); })}</div></div>
      <div class="ck-field"><label class="ck-label" for="ps-status">Status</label><select id="ps-status" class="ck-input" name="status">${TS.ui.options([{ value: "ACTIVE", label: "Active" }, { value: "ARCHIVED", label: "Archived" }], p.archived ? "ARCHIVED" : "ACTIVE")}</select></div></div>
      <div class="ck-field"><label class="ck-label">Billing</label><label class="ck-check"><input type="checkbox" name="billable" ${p.billable ? "checked" : ""} ${canBill ? "" : "disabled"}><span>Billable</span></label>${canBill ? "" : h` ${U.lockChip("billable")}`}
        ${canBill && CK.perm.canSeeRates(me) ? h`<div class="ck-mt ck-row"><span class="ck-muted">Project billable rate</span> ${U.rateCell(p.rate, 'data-act="pp-rate" data-id="' + p.id + '"', true)}</div>` : ""}</div>
      <div class="ck-field"><label class="ck-label">Estimate</label>
        <select class="ck-input ck-w200" name="estType" aria-label="Estimate type" ${CK.plan.has("estimates") ? "" : "disabled"}>${TS.ui.options([{ value: "none", label: "No estimate" }, { value: "time", label: "Time estimate" }, { value: "budget", label: "Project budget" }], e.type)}</select>${CK.plan.has("estimates") ? "" : h` ${U.lockChip("estimates")}`}
        <div class="ck-row3 ck-mt"><label class="ck-label-inline">Based on <select class="ck-input ck-sm" name="estBasis">${TS.ui.options([{ value: "manual", label: "Manual" }, { value: "task", label: "Task-based" }], e.basis)}</select></label>
        <label class="ck-label-inline">Amount <input class="ck-input ck-sm ck-w120" name="estAmount" inputmode="decimal" value="${e.amount || ""}" placeholder="${e.type === "budget" ? "$" : "hours"}" aria-label="Estimate amount"></label>
        <label class="ck-label-inline">Resets <select class="ck-input ck-sm" name="estReset">${TS.ui.options([{ value: "never", label: "Never" }, { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly" }], e.reset)}</select></label>
        <label class="ck-label-inline">Alert at <input class="ck-input ck-sm ck-w80" name="estAlert" inputmode="numeric" value="${e.alertPct || 80}" aria-label="Alert percentage">%</label></div>
        <div class="ck-mt"><label class="ck-check"><input type="checkbox" name="estNonBill" ${e.includeNonBillable !== false ? "checked" : ""}><span>Include non-billable time</span></label> <label class="ck-check"><input type="checkbox" name="estExp" ${e.includeExpenses ? "checked" : ""}><span>Budget includes billable expenses</span></label> <label class="ck-check"><input type="checkbox" name="estActive" ${e.active !== false ? "checked" : ""}><span>Estimate active</span></label></div></div>
      ${CK.plan.has("customFields") && cfs.length ? h`<div class="ck-field"><label class="ck-label">Custom fields (up to 10 visible per project)</label>${cfs.map(function (c) { var cur = p.customFields[c.id] || {}; return h`<div class="ck-row"><label class="ck-check"><input type="checkbox" name="cfe_${c.id}" ${cur.enabled !== false ? "checked" : ""}><span>${c.name}</span></label><input class="ck-input ck-sm" name="cfv_${c.id}" value="${cur.value || c.defaultValue || ""}" placeholder="Default value" aria-label="Default value for ${c.name}"></div>`; })}</div>` : h`<div class="ck-field"><label class="ck-label">Custom fields</label>${U.lockChip("customFields")}<span class="ck-muted ck-small"> Add fields to time entries on the Pro plan.</span></div>`}
      <div class="ts-error" data-err></div>
      <div class="ck-row"><button class="ck-btn ck-btn-primary" type="submit" id="save-project">SAVE</button><div class="ck-grow"></div>
        <button class="ck-btn" type="button" data-act="pp-template" data-id="${p.id}">${p.template ? "DON'T USE AS TEMPLATE" : "SET AS TEMPLATE"}</button>
        ${p.archived ? h`<button class="ck-btn" type="button" data-act="pp-restore" data-id="${p.id}">RESTORE</button>` : h`<button class="ck-btn" type="button" data-act="pp-archive" data-id="${p.id}">ARCHIVE</button>`}
        <button class="ck-btn ck-btn-danger" type="button" data-act="pp-delete" data-id="${p.id}">DELETE</button></div></form>`;
  }
  CK.act["pp-save"] = function (form) {
    var p = CK.proj(form.getAttribute("data-id"));
    var v = TS.ui.readForm(form);
    var amount = String(v.estAmount).trim() === "" ? 0 : +v.estAmount;
    var err = form.querySelector("[data-err]");
    if (isNaN(amount) || amount < 0) { err.textContent = "Enter a valid estimate amount."; return; }
    var alertPct = +v.estAlert;
    if (isNaN(alertPct) || alertPct < 1 || alertPct > 100) { err.textContent = "Alert percentage must be between 1 and 100."; return; }
    var cf = {};
    CK.S().customFields.forEach(function (c) { if ("cfe_" + c.id in v) cf[c.id] = { enabled: !!v["cfe_" + c.id], value: v["cfv_" + c.id] || "" }; });
    if (Object.keys(cf).filter(function (k) { return cf[k].enabled; }).length > 10) { err.textContent = "A project can show at most 10 custom fields."; return; }
    var patch = { name: v.name, clientId: v.clientId, color: v.color || p.color, archived: v.status === "ARCHIVED", estimate: { type: v.estType, basis: v.estBasis, amount: amount, reset: v.estReset, alertPct: alertPct, includeNonBillable: !!v.estNonBill, includeExpenses: !!v.estExp, active: !!v.estActive } };
    if (CK.plan.has("billable")) patch.billable = !!v.billable;
    if (CK.plan.has("customFields")) patch.customFields = cf;
    var r = A.updateProject(p.id, patch);
    if (!r.ok) { err.textContent = r.error; return; }
    err.textContent = "";
    U.toast("Project saved");
    CK.refresh();
  };
  CK.act["pp-template"] = function (el) {
    var p = CK.proj(el.getAttribute("data-id"));
    if (!CK.plan.has("projectTemplates")) return CK.plan.upsell("projectTemplates");
    if (U.check(A.setTemplate(p.id, !p.template), p.template ? "Removed from templates" : "Project is now a template")) CK.refresh();
  };
  CK.act["pp-archive"] = function (el) { archiveFlow(CK.proj(el.getAttribute("data-id"))); };
  CK.act["pp-restore"] = function (el) { if (U.check(A.restoreProject(el.getAttribute("data-id")), "Project restored")) CK.refresh(); };
  CK.act["pp-delete"] = function (el) { deleteFlow(CK.proj(el.getAttribute("data-id"))); };

  CK.views.projects = {
    render: function (route) {
      return route.parts[1] ? projectPage(route) : listView();
    },
  };
})();
