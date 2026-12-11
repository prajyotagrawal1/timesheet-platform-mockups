/*
 * Clockify mock-up: shared UI building blocks (pickers, entry modal, toasts, tables, empty states).
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var h = CK.h;

  /* ---------------- toast, modal, confirm ---------------- */
  U.toast = function (msg, o) {
    var opts = o || {};
    return TS.ui.toast(msg, { type: opts.type || "success", undo: opts.undo, ms: opts.ms || (opts.undo ? 20000 : 3800) });
  };
  U.error = function (msg) {
    return TS.ui.toast(msg, { type: "error", ms: 6000 });
  };
  U.modal = function (o) {
    var opts = Object.assign({ size: "md", cls: "ck-modal" }, o);
    if (opts.cls.indexOf("ck-modal") === -1) opts.cls += " ck-modal";
    return TS.ui.modal(opts);
  };
  /** Delete confirmation: red DELETE, Cancel link, as in Clockify. */
  U.confirmDelete = function (message, title, label) {
    return TS.ui.confirm({ title: title || "Delete", message: message, confirmLabel: label || "DELETE", cancelLabel: "Cancel", danger: true });
  };
  U.confirm = function (message, title, label) {
    return TS.ui.confirm({ title: title || "Confirm", message: message, confirmLabel: label || "CONFIRM", cancelLabel: "Cancel" });
  };
  /** Result handler: toast an error, return true on success. */
  U.check = function (r, okMsg) {
    if (!r.ok) {
      U.error(r.error);
      return false;
    }
    if (okMsg) U.toast(okMsg);
    return true;
  };

  /* ---------------- small components ---------------- */
  var AV = ["#009688", "#03A9F4", "#8BC34A", "#FF9800", "#9C27B0", "#E91E63", "#607D8B", "#795548", "#3F51B5", "#00BCD4", "#CDDC39", "#FF5722"];
  U.avatar = function (user, size) {
    var s = size || 28;
    var name = (user && user.name) || (user && user.email) || "?";
    var idx = user && user.avatarIdx != null ? user.avatarIdx : 0;
    return TS.raw('<span class="ck-av" style="width:' + s + "px;height:" + s + "px;background:" + AV[idx % AV.length] + ";font-size:" + Math.round(s * 0.4) + 'px" aria-hidden="true">' + TS.esc(TS.initials(name)) + "</span>");
  };
  U.dot = function (color, size) {
    return TS.raw('<span class="ck-dot" style="background:' + TS.esc(color || "#9aa7b0") + (size ? ";width:" + size + "px;height:" + size + "px" : "") + '"></span>');
  };
  U.badge = function (label, tone) {
    return TS.raw('<span class="ck-badge ck-badge-' + (tone || "gray") + '">' + TS.esc(label) + "</span>");
  };
  U.lockChip = function (feature) {
    return TS.raw('<span class="ck-lockchip" title="Available on ' + TS.esc(CK.PLAN_NAMES[CK.plan.minFor(feature)]) + '">' + CK.icon("lock", 12).s + CK.PLAN_NAMES[CK.plan.minFor(feature)] + "</span>");
  };
  U.switchEl = function (name, checked, label, attrs) {
    return TS.raw('<label class="ck-switch"><input type="checkbox" name="' + TS.esc(name) + '"' + (checked ? " checked" : "") + (attrs ? " " + attrs : "") + '><span class="ck-switch-track"></span>' + (label ? '<span class="ck-switch-label">' + TS.esc(label) + "</span>" : "") + "</label>");
  };
  U.field = function (label, control, hint, cls) {
    return h`<div class="ck-field ${cls || ""}"><label class="ck-label">${label}</label>${control}${hint ? h`<div class="ck-hint">${hint}</div>` : ""}</div>`;
  };
  U.stat = function (label, value, sub) {
    return h`<div class="ck-stat"><div class="ck-stat-l">${label}</div><div class="ck-stat-v">${value}</div>${sub ? h`<div class="ck-stat-s">${sub}</div>` : ""}</div>`;
  };
  var ILL = {
    stopwatch: '<svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true"><ellipse cx="48" cy="86" rx="26" ry="5" fill="#dde8ee"/><circle cx="48" cy="50" r="30" fill="#fff" stroke="#b7c8d3" stroke-width="4"/><circle cx="48" cy="50" r="23" fill="#e8f6fd"/><path d="M48 33v17l11 7" stroke="#03A9F4" stroke-width="4" stroke-linecap="round" fill="none"/><rect x="42" y="12" width="12" height="7" rx="2" fill="#b7c8d3"/><path d="M70 24l5-5" stroke="#b7c8d3" stroke-width="5" stroke-linecap="round"/></svg>',
    list: '<svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true"><ellipse cx="48" cy="86" rx="28" ry="5" fill="#dde8ee"/><rect x="20" y="14" width="56" height="68" rx="6" fill="#fff" stroke="#b7c8d3" stroke-width="4"/><path d="M32 34h32M32 48h32M32 62h20" stroke="#03A9F4" stroke-width="4" stroke-linecap="round"/></svg>',
    receipt: '<svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true"><ellipse cx="48" cy="86" rx="26" ry="5" fill="#dde8ee"/><path d="M24 12h48v70l-8-5-8 5-8-5-8 5-8-5-8 5z" fill="#fff" stroke="#b7c8d3" stroke-width="4" stroke-linejoin="round"/><path d="M34 32h28M34 46h28M34 60h14" stroke="#03A9F4" stroke-width="4" stroke-linecap="round"/></svg>',
  };
  U.empty = function (kind, title, text, actionHtml) {
    return h`<div class="ck-empty">${TS.raw(ILL[kind] || ILL.list)}<div class="ck-empty-t">${title}</div>${text ? h`<div class="ck-empty-s">${text}</div>` : ""}${actionHtml || ""}</div>`;
  };
  U.projectChip = function (e) {
    var p = e.projectId ? CK.proj(e.projectId) : null;
    if (!p) return h`<span class="ck-muted">No project</span>`;
    var t = e.taskId ? CK.task(e.taskId) : null;
    return h`<span class="ck-projchip" style="color:${p.color}">${p.name}${t ? h`<span class="ck-task">: ${t.name}</span>` : ""}</span>`;
  };
  U.tagChips = function (ids) {
    return (ids || [])
      .map(function (id) { return CK.tag(id); })
      .filter(Boolean)
      .map(function (t) { return h`<span class="ck-tagchip">${t.name}</span>`; });
  };
  U.sortTh = function (label, key, sort, extraCls) {
    var on = sort && sort.key === key;
    return h`<th class="${extraCls || ""} ck-sortable ${on ? "is-sorted" : ""}" data-act="sort" data-key="${key}" aria-sort="${on ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}">${label}${on ? CK.icon(sort.dir === "asc" ? "chevU" : "chevD", 12) : ""}</th>`;
  };
  /** Pager state: {page, size}. Returns {slice, html}. */
  U.pager = function (rows, pg, key) {
    var size = pg.size || 50;
    var pages = Math.max(1, Math.ceil(rows.length / size));
    var page = Math.min(pg.page || 1, pages);
    var slice = rows.slice((page - 1) * size, page * size);
    var html = h`<div class="ck-pager"><span class="ck-muted">${rows.length ? (page - 1) * size + 1 : 0} - ${Math.min(rows.length, page * size)} of ${rows.length}</span><label class="ck-muted">Rows <select data-chg="pager-size" data-key="${key}">${TS.ui.options([25, 50, 100, 200], size)}</select></label><button class="ck-btn ck-btn-ghost" data-act="pager" data-key="${key}" data-dir="-1" ${page <= 1 ? "disabled" : ""}>${CK.icon("chevL", 14)}</button><span>${page} / ${pages}</span><button class="ck-btn ck-btn-ghost" data-act="pager" data-key="${key}" data-dir="1" ${page >= pages ? "disabled" : ""}>${CK.icon("chevR", 14)}</button></div>`;
    return { slice: slice, html: html };
  };
  U.pg = function (key) {
    var all = CK.runtime.ui.pg || (CK.runtime.ui.pg = {});
    return all[key] || (all[key] = { page: 1, size: 50 });
  };
  U.sortState = function (key, def) {
    var all = CK.runtime.ui.sort || (CK.runtime.ui.sort = {});
    return all[key] || (all[key] = def || { key: "name", dir: "asc" });
  };
  CK.act.sort = function (el) {
    var host = el.closest("[data-sortkey]");
    var st = U.sortState(host ? host.getAttribute("data-sortkey") : "default");
    TS.ui.sortToggle(st, el.getAttribute("data-key"));
    CK.refresh();
  };
  CK.act.pager = function (el) {
    var pg = U.pg(el.getAttribute("data-key"));
    pg.page = (pg.page || 1) + +el.getAttribute("data-dir");
    CK.refresh();
  };
  CK.chg["pager-size"] = function (el) {
    var pg = U.pg(el.getAttribute("data-key"));
    pg.size = +el.value;
    pg.page = 1;
    CK.refresh();
  };

  /* ---------------- popover pickers ---------------- */
  function popNode(cls) {
    var n = document.createElement("div");
    n.className = "ck-pick " + (cls || "");
    return n;
  }
  /** Generic single/multi picker, wraps TS.ui.picker. items: [{id,label,sub,color,group}] */
  U.pick = function (anchor, o) {
    return TS.ui.picker(anchor, Object.assign({ width: 300, search: true }, o));
  };

  /**
   * Project picker: search by project or client, grouped by client, task expander, star favourites,
   * Create new Project (when allowed) and Ctrl+Enter quick create.
   */
  U.projectPicker = function (anchor, o) {
    var user = CK.user(o.userId || CK.me().id);
    var me = CK.me();
    var root = popNode("ck-projpick");
    var expanded = {};
    var q = "";
    root.innerHTML = '<input class="ck-pick-search" type="search" placeholder="Search Project or Client" aria-label="Search Project or Client"><div class="ck-pick-list"></div><div class="ck-pick-foot"></div>';
    var input = root.querySelector("input");
    var list = root.querySelector(".ck-pick-list");
    var foot = root.querySelector(".ck-pick-foot");
    var canCreate = o.canCreate !== false && CK.perm.can("createProjects", me);
    function starred() {
      return me.prefs.starred || (me.prefs.starred = []);
    }
    function draw() {
      var s = CK.S();
      var term = q.trim().toLowerCase();
      var projects = s.projects.filter(function (p) {
        if (p.archived || p.template) return false;
        if (!C.canTrackOn(user, p)) return false;
        var tasks = s.tasks.filter(function (t) { return t.projectId === p.id && t.status !== "DONE"; });
        if (o.requireTask && !tasks.length) return false;
        var cl = CK.client(p.clientId);
        if (term && (p.name + " " + (cl ? cl.name : "")).toLowerCase().indexOf(term) === -1) return false;
        return true;
      });
      var groups = {};
      projects.forEach(function (p) {
        var cl = CK.client(p.clientId);
        var key = cl && !cl.archived ? cl.name : "NO CLIENT";
        (groups[key] = groups[key] || []).push(p);
      });
      var keys = Object.keys(groups).sort(function (a, b) { return a === "NO CLIENT" ? 1 : b === "NO CLIENT" ? -1 : a.localeCompare(b); });
      var out = "";
      if (o.allowNone !== false && !term && !o.requireProject) {
        out += '<button type="button" class="ck-pick-item' + (!o.selectedId ? " is-sel" : "") + '" data-pp="none"><span class="ck-muted">No project</span></button>';
      }
      keys.forEach(function (k) {
        out += '<div class="ck-pick-group">' + TS.esc(k) + "</div>";
        groups[k]
          .sort(function (a, b) { return (starred().indexOf(b.id) !== -1) - (starred().indexOf(a.id) !== -1) || a.name.localeCompare(b.name); })
          .forEach(function (p) {
            var tasks = s.tasks.filter(function (t) { return t.projectId === p.id && t.status !== "DONE"; });
            var isStar = starred().indexOf(p.id) !== -1;
            out += '<div class="ck-pick-proj"><button type="button" class="ck-pick-item' + (o.selectedId === p.id && !o.selectedTaskId ? " is-sel" : "") + '" data-pp="p" data-id="' + p.id + '"><span class="ck-dot" style="background:' + TS.esc(p.color) + '"></span><span class="ck-pick-name" style="color:' + TS.esc(p.color) + '">' + TS.esc(p.name) + "</span>" + (CK.client(p.clientId) ? '<span class="ck-pick-sub">' + TS.esc(CK.client(p.clientId).name) + "</span>" : "") + "</button>";
            out += '<button type="button" class="ck-pick-star' + (isStar ? " on" : "") + '" data-pp="star" data-id="' + p.id + '" aria-label="' + (isStar ? "Unfavorite" : "Favorite") + " " + TS.esc(p.name) + '">' + CK.icon("star", 14).s + "</button>";
            if (tasks.length) out += '<button type="button" class="ck-pick-tasks" data-pp="exp" data-id="' + p.id + '">' + tasks.length + (tasks.length === 1 ? " Task" : " Tasks") + " " + CK.icon(expanded[p.id] || term ? "chevU" : "chevD", 12).s + "</button>";
            out += "</div>";
            if ((expanded[p.id] || term) && tasks.length) {
              tasks.forEach(function (t) {
                out += '<button type="button" class="ck-pick-item ck-pick-task' + (o.selectedTaskId === t.id ? " is-sel" : "") + '" data-pp="t" data-id="' + t.id + '" data-pid="' + p.id + '">' + TS.esc(t.name) + "</button>";
              });
            }
          });
      });
      if (!projects.length) out += '<div class="ck-pick-empty">No matching projects</div>';
      list.innerHTML = out;
      var foots = "";
      if (canCreate) {
        foots = '<button type="button" class="ck-pick-create" data-pp="create">' + CK.icon("plus", 14).s + " Create new Project</button>";
        if (term && !projects.some(function (p) { return p.name.toLowerCase() === term; })) foots += '<div class="ck-hint">Press Ctrl+Enter to quickly create "' + TS.esc(q.trim()) + '" project.</div>';
      }
      foot.innerHTML = foots;
    }
    function quick(name) {
      var r = U.createProjectQuick(name, o.userId);
      if (r) {
        pop.close();
        o.onPick(r.id, "");
      }
    }
    input.addEventListener("input", function () {
      q = input.value;
      draw();
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && q.trim() && canCreate) {
        e.preventDefault();
        quick(q.trim());
      }
    });
    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pp]");
      if (!b) return;
      var k = b.getAttribute("data-pp");
      var id = b.getAttribute("data-id");
      if (k === "none") {
        pop.close();
        o.onPick("", "");
      } else if (k === "p") {
        pop.close();
        o.onPick(id, "");
      } else if (k === "t") {
        pop.close();
        o.onPick(b.getAttribute("data-pid"), id);
      } else if (k === "exp") {
        expanded[id] = !expanded[id];
        draw();
      } else if (k === "star") {
        var st = starred();
        var i = st.indexOf(id);
        if (i === -1) st.push(id);
        else st.splice(i, 1);
        CK.persist();
        draw();
      } else if (k === "create") {
        pop.close();
        U.createProjectModal({ name: q.trim(), onCreated: function (p) { o.onPick(p.id, ""); } });
      }
    });
    var pop = TS.ui.popover(anchor, { node: root, width: o.width || 360, cls: "ck-pop", onOpen: function () { draw(); input.focus(); } });
    return pop;
  };

  /** Tag picker with multi-select, search and Ctrl+Enter quick create. */
  U.tagPicker = function (anchor, o) {
    var sel = (o.selected || []).slice();
    var root = popNode("ck-tagpick");
    root.innerHTML = '<input class="ck-pick-search" type="search" placeholder="Search or add tag" aria-label="Search tags"><div class="ck-pick-list"></div><div class="ck-pick-foot"></div>';
    var input = root.querySelector("input");
    var list = root.querySelector(".ck-pick-list");
    var foot = root.querySelector(".ck-pick-foot");
    var canCreate = CK.perm.can("createTags", CK.me());
    function draw() {
      var term = input.value.trim().toLowerCase();
      var tags = CK.S().tags.filter(function (t) { return !t.archived && (!term || t.name.toLowerCase().indexOf(term) !== -1); });
      list.innerHTML = tags.length
        ? tags.map(function (t) {
            return '<label class="ck-pick-check"><input type="checkbox" data-tg="' + t.id + '"' + (sel.indexOf(t.id) !== -1 ? " checked" : "") + "><span>" + TS.esc(t.name) + "</span></label>";
          }).join("")
        : '<div class="ck-pick-empty">No tags found</div>';
      foot.innerHTML = term && canCreate && !CK.S().tags.some(function (t) { return t.name.toLowerCase() === term; }) ? '<div class="ck-hint">Press Ctrl+Enter to quickly create "' + TS.esc(input.value.trim()) + '" tag.</div>' : "";
    }
    input.addEventListener("input", draw);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        var name = input.value.trim();
        if (!name || !canCreate) return;
        var r = CK.api.createTag(name);
        if (!r.ok) return U.error(r.error);
        sel.push(r.data.id);
        input.value = "";
        o.onChange(sel.slice());
        draw();
      }
    });
    root.addEventListener("change", function (e) {
      var id = e.target.getAttribute("data-tg");
      if (!id) return;
      var i = sel.indexOf(id);
      if (e.target.checked && i === -1) sel.push(id);
      if (!e.target.checked && i !== -1) sel.splice(i, 1);
      o.onChange(sel.slice());
    });
    return TS.ui.popover(anchor, { node: root, width: 280, cls: "ck-pop", onOpen: function () { draw(); input.focus(); } });
  };
  /** Users / groups / generic multi picker. */
  U.multiPick = function (anchor, o) {
    return TS.ui.picker(anchor, { items: o.items, selected: o.selected || [], multi: o.multi !== false, search: o.search !== false, placeholder: o.placeholder || "Search", width: o.width || 300, onChange: o.onChange, onPick: o.onPick, emptyText: o.emptyText });
  };
  U.userItems = function (filter) {
    return CK.S().users
      .filter(function (u) { return u.status !== "INVITED" && (!filter || filter(u)); })
      .map(function (u) { return { id: u.id, label: u.name + (u.status === "INACTIVE" ? " (inactive)" : ""), sub: u.email }; });
  };
  U.projectItems = function (opts) {
    var o = opts || {};
    return CK.S().projects
      .filter(function (p) { return (o.archived || !p.archived) && (o.templates || !p.template); })
      .map(function (p) { var c = CK.client(p.clientId); return { id: p.id, label: p.name, sub: c ? c.name : "", color: p.color }; });
  };

  /* ---------------- project and tag quick creation ---------------- */
  U.createProjectQuick = function (name, userId) {
    var r = CK.api.createProject({ name: name });
    if (!r.ok) {
      U.error(r.error);
      return null;
    }
    U.toast("Project " + name + " created");
    return r.data;
  };
  U.createProjectModal = function (o) {
    var opts = o || {};
    var me = CK.me();
    if (!CK.perm.can("createProjects", me)) return U.error("You do not have permission to create projects.");
    var colors = ["#009688", "#03A9F4", "#FF9800", "#9C27B0", "#E91E63", "#4CAF50", "#795548", "#607D8B", "#F44336", "#3F51B5", "#00BCD4", "#8BC34A"];
    var color = colors[CK.S().projects.length % colors.length];
    var tpls = CK.S().projects.filter(function (p) { return p.template && !p.archived; });
    var clientId = "";
    U.modal({
      title: "Create new project",
      size: "md",
      body: h`<div class="ck-form">
        <div class="ck-field"><label class="ck-label" for="np-name">Project name <span class="ck-req">*</span></label><input id="np-name" class="ck-input" name="name" maxlength="250" value="${opts.name || ""}" placeholder="Enter project name" autofocus></div>
        <div class="ck-row2"><div class="ck-field"><label class="ck-label">Client</label><button type="button" class="ck-input ck-selectbtn" data-np="client"><span data-np-client>Select client</span>${CK.icon("chevD", 14)}</button></div>
        <div class="ck-field"><label class="ck-label">Color</label><div class="ck-swatches" data-np="colors">${colors.map(function (c) { return TS.raw('<button type="button" class="ck-swatch' + (c === color ? " is-on" : "") + '" style="background:' + c + '" data-c="' + c + '" aria-label="Color ' + c + '"></button>'); })}<input type="color" class="ck-colorinput" value="${color}" data-np="custom" aria-label="Custom color"></div></div></div>
        <div class="ck-row2"><div class="ck-field"><label class="ck-label">Template</label><select class="ck-input" name="template">${TS.ui.options([{ value: "", label: "No template" }].concat(tpls.map(function (p) { return { value: p.id, label: p.name }; })), "")}</select></div>
        <div class="ck-field"><label class="ck-label">Visibility</label><label class="ck-check"><input type="checkbox" name="public" checked ${CK.plan.has("privateProjects") ? "" : "disabled"}><span>Public</span></label>${CK.plan.has("privateProjects") ? "" : h`<div class="ck-hint">${U.lockChip("privateProjects")} Private projects need a paid plan.</div>`}</div></div>
        <div class="ts-error" data-err></div></div>`,
      actions: [
        { label: "CANCEL" },
        {
          label: "CREATE", primary: true, id: "create-project",
          onClick: function (hd, v) {
            var r = CK.api.createProject({ name: v.name, clientId: clientId, color: color, public: v.public !== false, templateId: v.template });
            if (!r.ok) {
              hd.el.querySelector("[data-err]").textContent = r.error;
              return false;
            }
            U.toast("Project " + r.data.name + " created");
            if (opts.onCreated) opts.onCreated(r.data);
            else CK.refresh();
          },
        },
      ],
      onOpen: function (hd) {
        hd.el.addEventListener("click", function (e) {
          var sw = e.target.closest("[data-c]");
          if (sw) {
            color = sw.getAttribute("data-c");
            hd.el.querySelectorAll(".ck-swatch").forEach(function (x) { x.classList.toggle("is-on", x === sw); });
          }
          var cb = e.target.closest('[data-np="client"]');
          if (cb) {
            var items = [{ id: "", label: "No client" }].concat(CK.S().clients.filter(function (c) { return !c.archived; }).map(function (c) { return { id: c.id, label: c.name }; }));
            TS.ui.picker(cb, { items: items, selected: [clientId], search: true, placeholder: "Select client", create: CK.perm.can("createClients", CK.me()) ? { label: "+ Create new client", onCreate: function (text) { var r = CK.api.createClient(text); if (r.ok) { clientId = r.data.id; hd.el.querySelector("[data-np-client]").textContent = r.data.name; } else U.error(r.error); } } : null, onPick: function (id, it) { clientId = id; hd.el.querySelector("[data-np-client]").textContent = it.label; } });
          }
        });
        hd.el.addEventListener("input", function (e) {
          if (e.target.getAttribute("data-np") === "custom") {
            color = e.target.value;
            hd.el.querySelectorAll(".ck-swatch").forEach(function (x) { x.classList.remove("is-on"); });
          }
        });
      },
    });
  };

  /* ---------------- calendar-ish date button ---------------- */
  U.pickDate = function (anchor, value, cb, opts) {
    return TS.ui.datePicker(anchor, Object.assign({ value: value, weekStart: F.weekStart(), onPick: cb }, opts || {}));
  };

  /* ---------------- time entry modal (add / edit) ---------------- */
  /**
   * U.entryModal({entry, userId, date, start, end, onDone, title})
   * entry present -> edit; otherwise add.
   */
  U.entryModal = function (o) {
    var me = CK.me();
    var editing = o.entry ? CK.entry(o.entry.id || o.entry) : null;
    if (editing) {
      var st = C.editState(editing, me);
      if (!st.ok) return U.error(st.reason);
    }
    var userId = editing ? editing.userId : o.userId || me.id;
    var state = editing
      ? { note: editing.note, projectId: editing.projectId, taskId: editing.taskId, tags: (editing.tags || []).slice(), billable: editing.billable, date: D.date(editing.start), start: D.time(editing.start), end: editing.end ? D.time(editing.end) : "", custom: Object.assign({}, editing.customFields || {}) }
      : { note: o.note || "", projectId: o.projectId || "", taskId: o.taskId || "", tags: [], billable: CK.api.defaultBillable(o.projectId), date: o.date || CK.today(), start: o.start || "09:00", end: o.end || "10:00", custom: {} };
    if (!editing && o.projectId == null && CK.S().ws.settings.timesheet.enabled === false) state.projectId = "";
    var force = CK.S().ws.settings.timeTracking.forceTimer && CK.plan.has("forceTimer") && !CK.perm.isAdmin(me);
    function dur() {
      if (!state.end) return "";
      var a = D.hm(state.start);
      var b = D.hm(state.end);
      var min = b > a ? b - a : b + 1440 - a;
      return F.dur(min * 60);
    }
    function body() {
      var p = state.projectId ? CK.proj(state.projectId) : null;
      var t = state.taskId ? CK.task(state.taskId) : null;
      var req = CK.S().ws.settings.required;
      var cfs = CK.plan.has("customFields") ? CK.S().customFields.filter(function (c) { return c.status === "VISIBLE"; }) : [];
      return h`<div class="ck-form" data-em>
        <div class="ck-field"><label class="ck-label" for="em-note">Description ${req.description && CK.plan.has("requiredFields") ? h`<span class="ck-req">*</span>` : ""}</label><input id="em-note" class="ck-input" name="note" value="${state.note}" maxlength="3000" placeholder="What have you worked on?" autofocus></div>
        <div class="ck-em-line">
          <button type="button" class="ck-btn ck-btn-ghost ck-projbtn" data-em="project" style="${p ? "color:" + p.color : ""}">${p ? h`${U.dot(p.color)} ${p.name}${t ? ": " + t.name : ""}` : h`${CK.icon("plus", 14)} Project ${(req.project || CK.S().ws.settings.timesheet.enabled) && CK.plan.has("requiredFields") ? h`<span class="ck-req">*</span>` : ""}`}</button>
          <button type="button" class="ck-btn ck-btn-ghost" data-em="tags" aria-label="Tags">${CK.icon("tag", 16)}${state.tags.length ? h` <span class="ck-count">${state.tags.length}</span>` : ""}</button>
          ${CK.plan.has("billable") ? h`<button type="button" class="ck-btn ck-btn-ghost ck-bill ${state.billable ? "on" : ""}" data-em="bill" aria-pressed="${state.billable}" aria-label="Billable" ${CK.perm.can("billableStatus", me) ? "" : "disabled"}>${CK.icon("dollar", 16)}</button>` : ""}
        </div>
        <div class="ck-em-line">
          <label class="ck-label-inline">Start <input class="ck-input ck-time" name="start" value="${F.time(state.start)}" ${force && editing ? "disabled" : ""} data-em="start" aria-label="Start time"></label>
          <label class="ck-label-inline">End <input class="ck-input ck-time" name="end" value="${state.end ? F.time(state.end) : ""}" data-em="end" ${editing && !editing.end ? "disabled placeholder='running'" : ""} aria-label="End time"></label>
          <button type="button" class="ck-btn ck-btn-ghost" data-em="date" aria-label="Date">${CK.icon("calendar", 16)} ${F.date(state.date)}</button>
          <label class="ck-label-inline">Duration <input class="ck-input ck-dur" name="dur" value="${dur()}" data-em="dur" ${editing && !editing.end ? "disabled" : ""} aria-label="Duration"></label>
        </div>
        ${cfs.length ? h`<div class="ck-cf">${cfs.map(function (c) { return U.customFieldInput(c, state.custom[c.id], "cf_" + c.id); })}</div>` : ""}
        ${CK.S().users.length && (!editing && userId !== me.id) ? h`<div class="ck-hint">Adding time for ${CK.userName(userId)}</div>` : ""}
        <div class="ts-error" data-err></div></div>`;
    }
    var hd = U.modal({
      title: o.title || (editing ? "Edit time entry" : "Add time entry"),
      size: "md",
      body: body(),
      actions: (editing ? [{ label: "DELETE", id: "delete", cls: "ck-delete-left", danger: true, onClick: function (hh) {
        U.confirmDelete("Are you sure you want to delete entry?").then(function (yes) {
          if (!yes) return;
          var r = CK.api.deleteEntry(CK.me(), editing.id);
          if (!U.check(r)) return;
          hh.close();
          U.toast("Entry deleted", { undo: function () { CK.api.restoreEntries(r.data); CK.refresh(); } });
          if (o.onDone) o.onDone();
          CK.refresh();
        });
        return false;
      } }] : []).concat([
        { label: "CANCEL" },
        {
          label: editing ? "SAVE" : "ADD", primary: true, id: "save-entry",
          onClick: function (hh) {
            var el = hh.el;
            var err = el.querySelector("[data-err]");
            var note = el.querySelector('[name="note"]').value;
            var sHM = CK.parse.clock(el.querySelector('[name="start"]').value);
            var eRaw = el.querySelector('[name="end"]').value;
            var eHM = eRaw ? CK.parse.clock(eRaw) : "";
            if (!sHM) { err.textContent = "Enter a valid start time."; return false; }
            if (eRaw && !eHM) { err.textContent = "Enter a valid end time."; return false; }
            var times;
            if (editing && !editing.end) times = { start: state.date + "T" + sHM, end: null };
            else times = CK.api.mkTimes(state.date, sHM, eHM || sHM);
            if (!editing && !eRaw) { err.textContent = "Enter an end time or a duration."; return false; }
            var cf = {};
            CK.S().customFields.forEach(function (c) { var inp = el.querySelector('[name="cf_' + c.id + '"]'); if (inp) cf[c.id] = inp.type === "checkbox" ? inp.checked : inp.value; });
            var r;
            if (editing) {
              var patch = { note: note, projectId: state.projectId, taskId: state.taskId, tags: state.tags, billable: state.billable, start: times.start, customFields: cf };
              if (times.end) patch.end = times.end;
              r = CK.api.updateEntry(CK.me(), editing.id, patch);
            } else {
              r = CK.api.addEntry(CK.me(), { userId: userId, start: times.start, end: times.end, projectId: state.projectId, taskId: state.taskId, tags: state.tags, billable: state.billable, note: note, customFields: cf, source: o.source || "manual" }, { via: o.via || "manual" });
            }
            if (!r.ok) { err.textContent = r.error; return false; }
            U.toast(editing ? "Entry updated" : "Time entry added");
            if (o.onDone) o.onDone(r.data);
            CK.refresh();
          },
        },
      ]),
    });
    function redraw() {
      var note = hd.el.querySelector('[name="note"]');
      if (note) state.note = note.value;
      var cf = hd.el.querySelectorAll('[name^="cf_"]');
      cf.forEach(function (inp) { state.custom[inp.name.slice(3)] = inp.type === "checkbox" ? inp.checked : inp.value; });
      hd.body.innerHTML = body().toString();
    }
    hd.el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-em]");
      if (!b) return;
      var k = b.getAttribute("data-em");
      if (k === "project") {
        U.projectPicker(b, { userId: userId, selectedId: state.projectId, selectedTaskId: state.taskId, requireTask: CK.S().ws.settings.required.task && CK.plan.has("requiredFields"), onPick: function (pid, tid) {
          var changed = pid !== state.projectId;
          state.projectId = pid;
          state.taskId = tid;
          if (changed) state.billable = CK.api.defaultBillable(pid);
          redraw();
        } });
      } else if (k === "tags") {
        U.tagPicker(b, { selected: state.tags, onChange: function (ids) { state.tags = ids; var c = hd.el.querySelector('[data-em="tags"]'); c.innerHTML = CK.icon("tag", 16).s + (ids.length ? ' <span class="ck-count">' + ids.length + "</span>" : ""); } });
      } else if (k === "bill") {
        state.billable = !state.billable;
        b.classList.toggle("on", state.billable);
        b.setAttribute("aria-pressed", String(state.billable));
      } else if (k === "date") {
        U.pickDate(b, state.date, function (d) { state.date = d; b.innerHTML = CK.icon("calendar", 16).s + " " + TS.esc(F.date(d)); });
      }
    });
    hd.el.addEventListener("change", function (e) {
      var k = e.target.getAttribute("data-em");
      var sIn = hd.el.querySelector('[name="start"]');
      var eIn = hd.el.querySelector('[name="end"]');
      var dIn = hd.el.querySelector('[name="dur"]');
      if (k === "start" || k === "end") {
        var v = CK.parse.clock(e.target.value);
        if (v) {
          state[k] = v;
          e.target.value = F.time(v);
        }
        if (state.end) dIn.value = dur();
      } else if (k === "dur") {
        var sec = CK.parse.duration(e.target.value, F.durMode() === "decimal");
        if (sec != null && sec > 0) {
          var endMin = (D.hm(state.start) + Math.round(sec / 60)) % 1440;
          state.end = D.fromMin(endMin);
          eIn.value = F.time(state.end);
          dIn.value = dur();
        }
      }
      void sIn;
    });
    return hd;
  };
  U.customFieldInput = function (c, value, name) {
    var label = TS.esc(c.name) + (c.required ? ' <span class="ck-req">*</span>' : "");
    var v = value == null ? c.defaultValue || "" : value;
    var dis = c.editableBy === "admins" && !CK.perm.isAdmin(CK.me()) ? " disabled" : "";
    var ctl;
    if (c.type === "NUMBER") ctl = '<input class="ck-input" type="number" name="' + name + '" value="' + TS.esc(v) + '" placeholder="' + TS.esc(c.placeholder) + '"' + dis + ">";
    else if (c.type === "LINK") ctl = '<input class="ck-input" type="url" name="' + name + '" value="' + TS.esc(v) + '" placeholder="https://"' + dis + ">";
    else if (c.type === "CHECKBOX") ctl = '<label class="ck-check"><input type="checkbox" name="' + name + '"' + (v === true || v === "true" ? " checked" : "") + dis + "><span>" + TS.esc(c.name) + "</span></label>";
    else if (c.type === "DROPDOWN_SINGLE" || c.type === "DROPDOWN_MULTIPLE") ctl = '<select class="ck-input" name="' + name + '"' + dis + '><option value="">Select</option>' + c.options.map(function (op) { return '<option value="' + TS.esc(op) + '"' + (op === v ? " selected" : "") + ">" + TS.esc(op) + "</option>"; }).join("") + "</select>";
    else ctl = '<input class="ck-input" type="text" name="' + name + '" value="' + TS.esc(v) + '" placeholder="' + TS.esc(c.placeholder) + '"' + dis + ">";
    return TS.raw('<div class="ck-field"><label class="ck-label">' + (c.type === "CHECKBOX" ? "" : label) + "</label>" + ctl + "</div>");
  };

  /* ---------------- date range control used by reports, dashboard, etc ---------------- */
  /** U.rangeControl(state, key) -> html. State {from,to,preset}. Handlers: data-act="range-*". */
  U.rangeControl = function (state, key) {
    return h`<div class="ck-range" data-range="${key}"><button class="ck-btn ck-btn-ghost ck-btn-icon" data-act="range-step" data-key="${key}" data-dir="-1" aria-label="Previous">${CK.icon("chevL", 14)}</button><button class="ck-btn ck-rangebtn" data-act="range-open" data-key="${key}" aria-haspopup="true">${CK.icon("calendar", 15)} <span>${C.rangeLabel(state, state.preset)}</span> ${CK.icon("chevD", 12)}</button><button class="ck-btn ck-btn-ghost ck-btn-icon" data-act="range-step" data-key="${key}" data-dir="1" aria-label="Next">${CK.icon("chevR", 14)}</button></div>`;
  };
  CK.runtime.ranges = {};
  /** Register a range state so handlers can find it: U.regRange(key, state, onChange). */
  U.regRange = function (key, state, onChange) {
    CK.runtime.ranges[key] = { state: state, onChange: onChange };
  };
  function limitRange(st) {
    if (!CK.plan.has("longRange") && D.diffDays(st.from, st.to) > 30) {
      U.error("Your plan supports date ranges up to 31 days. Upgrade to Basic for longer ranges.");
      return false;
    }
    return true;
  }
  CK.act["range-step"] = function (el) {
    var r = CK.runtime.ranges[el.getAttribute("data-key")];
    if (!r) return;
    var n = C.stepRange(r.state, +el.getAttribute("data-dir"));
    r.state.from = n.from;
    r.state.to = n.to;
    r.state.preset = "custom";
    if (r.onChange) r.onChange();
    CK.refresh();
  };
  CK.act["range-open"] = function (el) {
    var r = CK.runtime.ranges[el.getAttribute("data-key")];
    if (!r) return;
    var items = C.PRESETS.map(function (p) { return { label: p[1], onClick: function () {
      if (p[0] === "custom") {
        U.pickDate(el, r.state.from, function () {}, { mode: "range", range: { from: r.state.from, to: r.state.to }, onRange: function (a, b) {
          var cand = { from: a, to: b };
          if (!limitRange(cand)) return;
          r.state.from = a; r.state.to = b; r.state.preset = "custom";
          if (r.onChange) r.onChange();
          CK.refresh();
        } });
        return;
      }
      var pr = C.preset(p[0]);
      if (!limitRange(pr)) return;
      r.state.from = pr.from; r.state.to = pr.to; r.state.preset = p[0];
      if (r.onChange) r.onChange();
      CK.refresh();
    } }; });
    TS.ui.menu(el, items, {});
  };

  /* ---------------- standard page head ---------------- */
  U.pageHead = function (title, actionsHtml, subHtml) {
    return h`<div class="ck-pagehead"><h1 class="ck-h1">${title}</h1><div class="ck-pagehead-r">${actionsHtml || ""}</div></div>${subHtml || ""}`;
  };
  U.noAccess = function (msg) {
    return h`<div class="ck-card ck-pad">${U.empty("list", "You do not have access to this page", msg || "Ask a workspace admin if you need it.", h`<a class="ck-btn ck-btn-primary" href="#/tracker">GO TO TIME TRACKER</a>`)}</div>`;
  };
  U.upsellPage = function (feature, blurb) {
    var min = CK.plan.minFor(feature);
    var canUp = CK.perm.isAdmin(CK.me());
    return h`<div class="ck-card ck-pad ck-upsellpage"><div class="ck-upsell-ic">${CK.icon("lock", 32)}</div><h2 class="ck-h2">${CK.plan.label(feature)} is on the ${CK.PLAN_NAMES[min]} plan</h2><p class="ck-muted">${blurb || ""}</p>${canUp ? h`<a class="ck-btn ck-btn-primary" href="#/subscription">UPGRADE</a>` : h`<p class="ck-muted">Ask a workspace admin to upgrade.</p>`}</div>`;
  };
  U.menuBtn = function (id, label, extra) {
    return h`<button type="button" class="ck-btn ck-btn-ghost ck-btn-icon ck-more" data-act="${id}" ${extra || ""} aria-label="${label || "More"}" aria-haspopup="menu">${CK.icon("dots", 18)}</button>`;
  };
})();
