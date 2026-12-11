/* QuickBooks Time mock-up: Projects (Elite): estimates versus actuals, activity feed, access, time. */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, esc = TS.esc, C = QB.calc;
  var STATUS = { not_started: "Not started", in_progress: "In progress", complete: "Complete" };
  var P = (QB.proj = QB.proj || {});

  P.get = function (id) { return TS.byId(QB.st().projects, id); };
  P.access = function (u, p) { if (QB.isAdmin(u) || u.perms.manage_jobcodes) return "edit"; return (p.access || {})[u.id] || null; };
  P.visible = function (u) { return QB.st().projects.filter(function (p) { return !!P.access(u, p); }); };

  QB.view("projects", {
    title: "Projects",
    can: function (u) { return QB.plan.elite() && QB.hasWeb(u) && (QB.isAdmin(u) || !!u.perms.manage_jobcodes || P.visible(u).length > 0); },
    render: function (r) {
      if (r.parts[0]) { var p = P.get(r.parts[0]); if (p && P.access(QB.me(), p)) return detail(p); return QB.emptyState("folder", "Project not found", "It may have been deleted, or you don't have access to it.", QB.btn("Back to projects", "pjBack")); }
      return list();
    },
  });
  QB.act("pjBack", function () { QB.go("/projects"); });
  QB.act("pjOpen", function (el) { QB.go("/projects/" + el.getAttribute("data-id")); });

  /* ---------------- list ---------------- */
  function list() {
    var u = QB.me(), s = QB.st();
    var st = QB.ui_("pj:status", "all"), q = (QB.ui_("pj:q", "") || "").toLowerCase();
    var rows = P.visible(u).filter(function (p) { return (st === "all" || p.status === st) && (!q || p.name.toLowerCase().indexOf(q) !== -1 || QB.customerOf(p.jobcodeId).name.toLowerCase().indexOf(q) !== -1); });
    var canCreate = QB.isAdmin(u) || u.perms.manage_jobcodes;
    var head = QB.pageHead("Projects", canCreate ? QB.btn("New project", "pjNew", {}, { kind: "primary", icon: "plus" }) : "", "Track estimates against actual hours and keep your crew informed in one place.");
    var bar = h`<div class="qb-toolbar"><span class="qb-search">${QB.icon("search", 14)}<input class="qb-inp qb-inp-sm" type="search" placeholder="Search projects" aria-label="Search projects" data-fk="pj-q" data-inp="pjQ" value="${QB.ui_("pj:q", "")}"></span>${QB.sel([{ value: "all", label: "All statuses" }].concat(Object.keys(STATUS).map(function (k) { return { value: k, label: STATUS[k] }; })), st, { chg: "pjStatus" }, "qb-sel-sm")}</div>`;
    var body = rows.length ? h`<div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Project</th><th>Status</th><th>Progress</th><th class="num">Actual</th><th class="num">Estimate</th><th>Dates</th><th>Team</th></tr></thead><tbody>${rows.map(function (p) {
      var a = C.projectActual(p), est = C.projectEstimateMin(p), pct = est ? (a.minutes / est) * 100 : 0;
      return h`<tr><td><button type="button" class="qb-link-btn" data-act="pjOpen" data-id="${p.id}">${p.name}</button><div class="qb-sub">${QB.customerOf(p.jobcodeId).name}</div></td><td>${QB.statusBadge(STATUS[p.status])}</td><td style="min-width:160px">${progress(pct)}</td><td class="num">${QB.fmt.hours(a.minutes)}</td><td class="num">${QB.fmt.hours(est)}</td><td>${QB.fmt.range(p.startDate, p.endDate)}</td><td>${Object.keys(p.access).length}</td></tr>`;
    })}</tbody></table></div>` : QB.emptyState("folder", "No projects", canCreate ? "Create a project from any job to set an estimate and follow progress." : "You haven't been added to any projects yet.");
    return h`${head}${bar}${body}`;
  }
  QB.inph("pjQ", function (el) { QB.setUi("pj:q", el.value); QB.requestRender(); });
  QB.chgh("pjStatus", function (el) { QB.setUi("pj:status", el.value); QB.render(); });
  function progress(pct) {
    var tone = pct > 100 ? "qb-prog-over" : pct > 85 ? "qb-prog-warn" : "";
    return h`<div class="qb-prog ${tone}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><span style="width:${Math.min(100, pct)}%"></span></div><div class="qb-sub">${QB.fmt.pct(pct)} of estimate${pct > 100 ? " (over)" : ""}</div>`;
  }

  /* ---------------- create / edit ---------------- */
  function estFields(type) {
    return [{ k: "hours", label: "Estimated hours", type: "number", min: 0, step: "0.5" }].concat(type === "tasks" ? [{ k: "tasks", label: "Tasks (one per line as Name, hours)", type: "textarea", rows: 4 }] : type === "serviceItems" ? [{ k: "sis", label: "Service items (one per line as Name, hours)", type: "textarea", rows: 4 }] : []);
  }
  function projForm(p) {
    var s = QB.st(), jobs = s.jobcodes.filter(function (j) { return j.kind === "job" && j.active && (!j.isProject || (p && p.jobcodeId === j.id)); });
    if (!jobs.length) return QB.err("Every active job already has a project.");
    var type = p ? p.estimateType : "hours";
    var vals = p ? { jobcodeId: p.jobcodeId, status: p.status, estimateType: p.estimateType, hours: p.estimate.hours, tasks: p.estimate.tasks.map(function (t) { return t.name + ", " + t.hours; }).join("\n"), sis: p.estimate.serviceItems.map(function (t) { return QB.si(t.id).name + ", " + t.hours; }).join("\n"), startDate: p.startDate, endDate: p.endDate, description: p.description, location: p.location } : { jobcodeId: jobs[0].id, status: "not_started", estimateType: "hours", hours: "", tasks: "", sis: "", startDate: TS.clock.today(), endDate: D.addDays(TS.clock.today(), 60), description: "", location: "" };
    var fields = [{ k: "jobcodeId", label: "Job", type: "select", required: true, disabled: !!p, options: jobs.map(function (j) { return { value: j.id, label: QB.jcName(j.id) }; }) }, { k: "status", label: "Status", type: "select", options: Object.keys(STATUS).map(function (k) { return { value: k, label: STATUS[k] }; }) },
      { k: "estimateType", label: "Estimate by", type: "select", options: [{ value: "hours", label: "Total hours" }, { value: "tasks", label: "Tasks" }, { value: "serviceItems", label: "Service items" }] },
      { k: "hours", label: "Estimated hours", type: "number", min: 0, step: "0.5" }, { k: "tasks", label: "Tasks (one per line as Name, hours)", type: "textarea", rows: 4 }, { k: "sis", label: "Service items (one per line as Name, hours)", type: "textarea", rows: 4 },
      { k: "startDate", label: "Start date", type: "date", half: true, required: true }, { k: "endDate", label: "End date", type: "date", half: true, required: true }, { k: "location", label: "Location" }, { k: "description", label: "Description", type: "textarea", rows: 3 }];
    QB.formModal({ title: p ? "Edit project" : "New project", size: "md", fields: fields, values: vals, submit: p ? "Save" : "Create project",
      onOpen: function (hd) { var b = hd.body; function sync() { var t = b.querySelector('[name="estimateType"]').value; b.querySelector('[data-field="hours"]').hidden = t !== "hours"; b.querySelector('[data-field="tasks"]').hidden = t !== "tasks"; b.querySelector('[data-field="sis"]').hidden = t !== "serviceItems"; } b.addEventListener("change", sync); sync(); },
      onSubmit: function (v) {
        if (v.endDate < v.startDate) return "The end date can't be before the start date.";
        var est = { hours: 0, tasks: [], serviceItems: [] };
        function lines(txt) { return String(txt || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { var i = l.lastIndexOf(","); return [l.slice(0, i === -1 ? l.length : i).trim(), i === -1 ? NaN : Number(l.slice(i + 1))]; }); }
        if (v.estimateType === "hours") { if (v.hours === "" || v.hours == null || !(v.hours > 0)) return "Enter the estimated hours."; est.hours = v.hours; }
        else if (v.estimateType === "tasks") { var tl = lines(v.tasks); if (!tl.length || tl.some(function (x) { return !x[0] || isNaN(x[1]) || x[1] < 0; })) return "Enter each task as Name, hours."; est.tasks = tl.map(function (x) { return { name: x[0], hours: x[1] }; }); est.hours = TS.sum(est.tasks, function (x) { return x.hours; }); }
        else { var sl = lines(v.sis), bad = null; est.serviceItems = sl.map(function (x) { var si = QB.st().serviceItems.filter(function (y) { return y.name.toLowerCase() === x[0].toLowerCase(); })[0]; if (!si || isNaN(x[1]) || x[1] < 0) bad = x[0] || "?"; return { id: si && si.id, hours: x[1] }; }); if (!sl.length || bad) return "Each line must be an existing service item name and hours" + (bad ? " (check \"" + bad + "\")." : "."); est.hours = TS.sum(est.serviceItems, function (x) { return x.hours; }); }
        QB.mut(function (st) {
          if (p) { var x = TS.byId(st.projects, p.id); Object.assign(x, { status: v.status, estimateType: v.estimateType, estimate: est, startDate: v.startDate, endDate: v.endDate, description: v.description, location: v.location }); }
          else {
            var j = TS.byId(st.jobcodes, v.jobcodeId); j.isProject = true;
            var acc = {}; (j.assignedUserIds || []).forEach(function (id) { acc[id] = (TS.byId(st.users, id).userType === "worker") ? "view" : "edit"; });
            st.projects.push({ id: QB.nextId("pj"), jobcodeId: v.jobcodeId, name: j.name, status: v.status, estimateType: v.estimateType, estimate: est, startDate: v.startDate, endDate: v.endDate, description: v.description, location: v.location || j.address || "", access: acc, posts: [], seq: 1 });
          }
        });
        QB.toast(p ? "Project saved." : "Project created.");
      } });
  }
  QB.act("pjNew", function () { projForm(null); });
  QB.act("pjEdit", function (el) { projForm(P.get(el.getAttribute("data-id"))); });
  QB.act("pjDelete", function (el) {
    var p = P.get(el.getAttribute("data-id"));
    QB.confirm({ title: "Delete project " + p.name + "?", message: "The activity feed is removed. The job and its time stay.", confirmLabel: "Delete project", danger: true }).then(function (ok) { if (!ok) return; QB.mut(function (st) { st.projects = st.projects.filter(function (x) { return x.id !== p.id; }); TS.byId(st.jobcodes, p.jobcodeId).isProject = false; }); QB.go("/projects"); QB.toast("Project deleted."); });
  });

  /* ---------------- detail ---------------- */
  function detail(p) {
    var u = QB.me(), acc = P.access(u, p), canEdit = acc === "edit";
    var tab = QB.tabGet("pj", "overview");
    var tabs = [{ id: "overview", label: "Overview" }, { id: "feed", label: "Activity feed", count: p.posts.length }, { id: "time", label: "Time" }, { id: "people", label: "People & access" }];
    var actions = canEdit ? h`${QB.sel(Object.keys(STATUS).map(function (k) { return { value: k, label: STATUS[k] }; }), p.status, { chg: "pjSetStatus", id: p.id }, "qb-sel-sm")}${QB.btn("Edit", "pjEdit", { id: p.id }, { icon: "edit" })}${QB.btn("Delete", "pjDelete", { id: p.id }, { icon: "trash" })}` : "";
    var body = tab === "feed" ? feed(p, u, canEdit) : tab === "time" ? timeTab(p, u) : tab === "people" ? people(p, u, canEdit) : overview(p);
    return h`<p><a href="#/projects" class="qb-link" data-act="pjBack">\u2190 All projects</a></p>${QB.pageHead(p.name, actions, QB.customerOf(p.jobcodeId).name + " \u00b7 " + QB.fmt.range(p.startDate, p.endDate))}${QB.tabs("pj", tabs, tab)}${body}`;
  }
  QB.chgh("pjSetStatus", function (el) { var id = el.getAttribute("data-id"); QB.mut(function (st) { TS.byId(st.projects, id).status = el.value; }); QB.toast("Status set to " + STATUS[el.value] + "."); });

  function overview(p) {
    var a = C.projectActual(p), est = C.projectEstimateMin(p), pct = est ? (a.minutes / est) * 100 : 0, rem = est - a.minutes;
    var rows = [];
    if (p.estimateType === "tasks") rows = p.estimate.tasks.map(function (t) { return { name: t.name, est: t.hours * 60, act: null }; });
    else if (p.estimateType === "serviceItems") rows = p.estimate.serviceItems.map(function (t) { return { name: QB.si(t.id).name, est: t.hours * 60, act: a.bySi[t.id] || 0 }; });
    var pm = peopleMin(p), people = Object.keys(pm).map(function (id) { return [id, pm[id]]; }).sort(function (x, y) { return y[1] - x[1]; });
    var j = QB.jc(p.jobcodeId);
    var cost = TS.sum(QB.ts.all().filter(function (t) { return t.jobcodeId === p.jobcodeId && !QB.ts.isBreak(t); }), function (t) { var m = C.tsMinutes(t), us = QB.user(t.userId); return QB.canSeePay(QB.me()) && us ? (m / 60) * us.payRate : 0; });
    return h`<div class="qb-grid4">${QB.kpi("Estimated", QB.fmt.hours(est), "")}${QB.kpi("Actual", QB.fmt.hours(a.minutes), a.count + " timesheets")}${QB.kpi(rem >= 0 ? "Remaining" : "Over by", QB.fmt.hours(Math.abs(rem)), "", rem < 0 ? "err" : "")}${QB.kpi("Complete", QB.fmt.pct(pct), STATUS[p.status])}</div>
      <div class="qb-grid2"><div>${QB.card("Progress", h`${progress(pct)}${rows.length ? h`<table class="qb-table"><thead><tr><th>${p.estimateType === "tasks" ? "Task" : "Service item"}</th><th class="num">Estimate</th><th class="num">Actual</th></tr></thead><tbody>${rows.map(function (r) { return h`<tr><td>${r.name}</td><td class="num">${QB.fmt.hours(r.est)}</td><td class="num">${r.act == null ? "\u2014" : QB.fmt.hours(r.act)}</td></tr>`; })}</tbody></table>${p.estimateType === "tasks" ? h`<p class="qb-sub">Task-level actuals aren't tracked on timesheets. Progress uses total hours.</p>` : ""}` : ""}`)}
        ${QB.card("Hours by team member", people.length ? h`<table class="qb-table"><tbody>${people.map(function (x) { return h`<tr><td>${QB.userName(x[0])}</td><td class="num">${QB.fmt.hours(x[1])}</td></tr>`; })}</tbody></table>` : h`<p class="qb-sub">No time has been tracked yet.</p>`)}</div>
        <div>${QB.card("Details", h`<dl class="qb-dl"><dt>Status</dt><dd>${QB.statusBadge(STATUS[p.status])}</dd><dt>Estimate by</dt><dd>${{ hours: "Total hours", tasks: "Tasks", serviceItems: "Service items" }[p.estimateType]}</dd><dt>Dates</dt><dd>${QB.fmt.range(p.startDate, p.endDate)}</dd><dt>Location</dt><dd>${p.location || "\u2014"}</dd><dt>Billable</dt><dd>${j.billable ? "Yes" + (j.billableRate ? " \u00b7 " + QB.fmt.money(j.billableRate) + "/h" : "") : "No"}</dd>${QB.canSeePay(QB.me()) ? h`<dt>Labor cost</dt><dd>${QB.fmt.money(cost)}</dd>` : ""}<dt>Description</dt><dd>${p.description}</dd></dl>`)}
        ${j.lat != null ? QB.card("Location", QB.mapx.svg({ points: [], fences: [{ lat: j.lat, lng: j.lng, radius: j.geofence.radius || 200, label: j.name }], w: 460, h: 220, title: "Project location" })) : ""}</div></div>`;
  }
  function peopleMin(p) { var m = {}; QB.ts.all().forEach(function (t) { if (t.jobcodeId === p.jobcodeId && !QB.ts.isBreak(t)) m[t.userId] = (m[t.userId] || 0) + C.tsMinutes(t); }); return m; }

  /* ---------------- activity feed ---------------- */
  function feed(p, u, canEdit) {
    var draft = QB.ui_("pj:draft:" + p.id, ""), atts = QB.ui_("pj:att:" + p.id, []);
    var composer = canEdit ? h`<div class="qb-card"><div class="qb-card-b"><label class="ts-label" for="pj-text">Post an update</label><textarea id="pj-text" class="qb-inp" rows="3" data-fk="pj-text" data-inp="pjDraft" data-id="${p.id}" placeholder="Share progress, photos or notes. Use @ to mention a team member.">${draft}</textarea>${atts.length ? raw('<ul class="qb-atts">' + atts.map(function (a, i) { return "<li>" + QB.I.svg("paperclip", 13) + " " + esc(a.name) + ' <button type="button" class="qb-link-btn" data-act="pjAttRm" data-id="' + p.id + '" data-i="' + i + '">Remove</button></li>'; }).join("") + "</ul>") : ""}<div class="qb-actions-row">${QB.btn("Attach", "pjAttach", { id: p.id }, { icon: "paperclip" })}${QB.btn("Post", "pjPost", { id: p.id }, { kind: "primary" })}</div></div></div>` : QB.alertBox("info", "You have view access. Ask a project editor to give you edit access to post.");
    var posts = p.posts.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    return h`${composer}${posts.length ? posts.map(function (po) {
      return h`<article class="qb-card qb-post"><div class="qb-card-b"><div class="qb-post-h">${QB.avatar(QB.user(po.userId), 30)}<div><strong>${QB.userName(po.userId)}</strong><div class="qb-sub">${QB.fmt.ago(po.at)}</div></div><span class="qb-spacer"></span>${po.userId === u.id || QB.isAdmin(u) ? QB.iconBtn("trash", "pjPostDel", { id: p.id, post: po.id }, "Delete post") : ""}</div><p class="qb-post-t">${mention(po.text)}</p>${(po.attachments || []).length ? h`<ul class="qb-atts">${po.attachments.map(function (a) { return h`<li>${QB.icon("paperclip", 13)} ${a.name} <span class="qb-sub">${Math.round(a.size / 1024)} KB</span></li>`; })}</ul>` : ""}${po.replies.map(function (r) { return h`<div class="qb-reply">${QB.avatar(QB.user(r.userId), 22)}<div><strong>${QB.userName(r.userId)}</strong> <span class="qb-sub">${QB.fmt.ago(r.at)}</span><div>${mention(r.text)}</div></div></div>`; })}${canEdit ? h`<div class="qb-reply-form"><input class="qb-inp qb-inp-sm" placeholder="Write a reply" aria-label="Reply" data-fk="pj-r-${po.id}" data-inp="pjReplyDraft" data-id="${po.id}" value="${QB.ui_("pj:r:" + po.id, "")}">${QB.btn("Reply", "pjReply", { id: p.id, post: po.id })}</div>` : ""}</div></article>`;
    }) : QB.emptyState("message", "No updates yet", "Post the first update to start the activity feed.")}`;
  }
  function mention(txt) { return raw(esc(txt).replace(/@([A-Z][a-z]+ [A-Z][a-z]+)/g, '<span class="qb-mention">@$1</span>')); }
  QB.inph("pjDraft", function (el) { QB.setUi("pj:draft:" + el.getAttribute("data-id"), el.value); });
  QB.inph("pjReplyDraft", function (el) { QB.setUi("pj:r:" + el.getAttribute("data-id"), el.value); });
  QB.act("pjAttach", function (el) { var id = el.getAttribute("data-id"); QB.pickFiles({ multiple: true }, function (out) { var cur = QB.ui_("pj:att:" + id, []); if (cur.length + out.length > 5) return QB.err("You can attach up to 5 files per post."); QB.setUi("pj:att:" + id, cur.concat(out.map(function (o) { return { name: o.name, size: o.size }; }))); QB.render(); }); });
  QB.act("pjAttRm", function (el) { var id = el.getAttribute("data-id"), cur = QB.ui_("pj:att:" + id, []).slice(); cur.splice(+el.getAttribute("data-i"), 1); QB.setUi("pj:att:" + id, cur); QB.render(); });
  function mentioned(p, txt, actor) {
    var ids = [];
    QB.users().forEach(function (x) { if (txt.indexOf("@" + x.name) !== -1 && x.id !== actor.id && p.access[x.id]) ids.push(x.id); });
    return ids;
  }
  QB.act("pjPost", function (el) {
    var id = el.getAttribute("data-id"), p = P.get(id), u = QB.me();
    var ta = document.getElementById("pj-text"), txt = (ta ? ta.value : QB.ui_("pj:draft:" + id, "")).trim(), atts = QB.ui_("pj:att:" + id, []);
    if (!txt && !atts.length) return QB.err("Write something or attach a file to post.");
    if (txt.length > 2000) return QB.err("Updates can be up to 2,000 characters.");
    QB.mut(function (st) {
      var x = TS.byId(st.projects, id);
      x.posts.push({ id: "pp" + (x.seq++) + "_" + x.id, userId: u.id, at: TS.clock.isoMin(), text: txt, attachments: atts, replies: [] });
      QB.notify({ to: mentioned(p, txt, u), kind: "project", title: u.name + " mentioned you in " + p.name, body: txt.slice(0, 120), route: "/projects/" + id });
    });
    QB.setUi("pj:draft:" + id, ""); QB.setUi("pj:att:" + id, []);
    QB.toast("Update posted.");
  });
  QB.act("pjReply", function (el) {
    var id = el.getAttribute("data-id"), pid = el.getAttribute("data-post"), p = P.get(id), u = QB.me();
    var inp = el.parentNode.querySelector("input"), txt = (inp ? inp.value : "").trim();
    if (!txt) return QB.err("Write a reply first.");
    QB.mut(function (st) { var po = TS.byId(TS.byId(st.projects, id).posts, pid); po.replies.push({ userId: u.id, at: TS.clock.isoMin(), text: txt }); QB.notify({ to: [po.userId].concat(mentioned(p, txt, u)).filter(function (x) { return x !== u.id; }), kind: "project", title: u.name + " replied in " + p.name, body: txt.slice(0, 120), route: "/projects/" + id }); });
    QB.setUi("pj:r:" + pid, "");
  });
  QB.act("pjPostDel", function (el) {
    var id = el.getAttribute("data-id"), pid = el.getAttribute("data-post");
    QB.confirm({ title: "Delete this post?", message: "Replies are removed with it.", confirmLabel: "Delete", danger: true }).then(function (ok) { if (ok) { QB.mut(function (st) { var x = TS.byId(st.projects, id); x.posts = x.posts.filter(function (q) { return q.id !== pid; }); }); QB.toast("Post deleted."); } });
  });

  /* ---------------- time and people ---------------- */
  function timeTab(p, u) {
    var ts = QB.ts.all().filter(function (t) { return t.jobcodeId === p.jobcodeId && !QB.ts.isBreak(t) && QB.canActOn(u, "view", t.userId); }).sort(function (a, b) { return (a.date + (a.start || "")) < (b.date + (b.start || "")) ? 1 : -1; });
    if (!ts.length) return QB.emptyState("clock", "No time tracked", "Time entered against this job shows up here.");
    return h`<div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Date</th><th>Team member</th><th>Service item</th><th class="num">Hours</th><th>Status</th></tr></thead><tbody>${ts.slice(0, 60).map(function (t) { return h`<tr><td>${QB.fmt.day(t.date)}</td><td>${QB.userName(t.userId)}</td><td>${t.serviceItemId ? QB.si(t.serviceItemId).name : ""}</td><td class="num">${QB.fmt.hours(C.tsMinutes(t))}</td><td>${QB.statusBadge(QB.ts.status(t))}</td></tr>`; })}</tbody></table></div>${ts.length > 60 ? h`<p class="qb-sub">Showing the latest 60 of ${ts.length} timesheets.</p>` : ""}`;
  }
  function people(p, u, canEdit) {
    var ids = Object.keys(p.access);
    var addable = QB.users().filter(function (x) { return !p.access[x.id]; });
    return h`${canEdit ? h`<div class="qb-toolbar">${QB.sel([{ value: "", label: "Add a team member..." }].concat(addable.map(function (x) { return { value: x.id, label: x.name }; })), "", { chg: "pjAddUser", id: p.id }, "")}</div>` : ""}<div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Team member</th><th>Role</th><th>Access</th><th></th></tr></thead><tbody>${ids.map(function (id) { var x = QB.user(id); return h`<tr><td>${QB.userName(id)}</td><td>${x ? x.userType : ""}</td><td>${canEdit ? QB.sel([{ value: "view", label: "Can view" }, { value: "edit", label: "Can edit and post" }], p.access[id], { chg: "pjAccess", id: p.id, user: id }, "qb-sel-sm") : p.access[id] === "edit" ? "Can edit and post" : "Can view"}</td><td class="qb-rowact">${canEdit ? QB.iconBtn("trash", "pjAccessRm", { id: p.id, user: id }, "Remove " + QB.userName(id)) : ""}</td></tr>`; })}</tbody></table></div><p class="qb-sub">Admins and people who manage jobs always have full access.</p>`;
  }
  QB.chgh("pjAddUser", function (el) { if (!el.value) return; var id = el.getAttribute("data-id"), uid = el.value; QB.mut(function (st) { TS.byId(st.projects, id).access[uid] = "view"; }); QB.toast(QB.userName(uid) + " added with view access."); });
  QB.chgh("pjAccess", function (el) { var id = el.getAttribute("data-id"), uid = el.getAttribute("data-user"); QB.mut(function (st) { TS.byId(st.projects, id).access[uid] = el.value; }); QB.toast("Access updated."); });
  QB.act("pjAccessRm", function (el) { var id = el.getAttribute("data-id"), uid = el.getAttribute("data-user"); QB.mut(function (st) { delete TS.byId(st.projects, id).access[uid]; }); QB.toast("Removed " + QB.userName(uid) + " from the project."); });
})();
