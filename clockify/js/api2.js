/*
 * Clockify mock-up: master-data actions (projects, tasks, clients, tags, members, groups, roles,
 * rates, reminders, sample data). Permissions are enforced here, not only in the UI.
 */
(function () {
  "use strict";
  var D = TS.d;
  var A = CK.api;
  var C = CK.calc;
  var ok = A.ok;
  var fail = A.fail;
  var COLORS = ["#009688", "#03A9F4", "#FF9800", "#9C27B0", "#E91E63", "#4CAF50", "#795548", "#607D8B", "#F44336", "#3F51B5", "#00BCD4", "#8BC34A"];
  A.COLORS = COLORS;
  function lower(s) {
    return String(s || "").trim().toLowerCase();
  }
  function isMgr(p, u) {
    return CK.perm.isAdmin(u) || p.members.some(function (m) { return m.userId === u.id && m.manager; });
  }
  A.canManageProject = function (p, u) {
    return isMgr(p, u || CK.me());
  };

  /* ---------------- clients ---------------- */
  A.createClient = function (name, extra) {
    var me = CK.me();
    if (!CK.perm.can("createClients", me)) return fail("You do not have permission to create clients.");
    var n = String(name || "").trim();
    if (!n) return fail("Client name is required.");
    if (n.length > 100) return fail("Client name can have at most 100 characters.");
    var s = CK.S();
    if (s.clients.some(function (c) { return lower(c.name) === lower(n); })) return fail("A client named \"" + n + "\" already exists.");
    var c = Object.assign({ id: CK.id("c"), name: n, email: "", address: "", archived: false, currency: "" }, extra || {});
    s.clients.push(c);
    CK.audit("Clients", "Created client", n);
    CK.persist();
    return ok(c);
  };
  A.updateClient = function (id, patch) {
    var me = CK.me();
    var c = CK.client(id);
    if (!c) return fail("Client not found.");
    if (!CK.perm.isAdmin(me)) return fail("Only admins can edit clients.");
    if (patch.name != null) {
      var n = String(patch.name).trim();
      if (!n) return fail("Client name is required.");
      if (CK.S().clients.some(function (x) { return x.id !== id && lower(x.name) === lower(n); })) return fail("A client named \"" + n + "\" already exists.");
      patch.name = n;
    }
    if (patch.currency && !CK.plan.has("clientCurrency")) return fail("Assigning a currency to a client requires the Pro plan.");
    var before = c.name + (c.archived ? " (archived)" : "");
    Object.assign(c, patch);
    CK.audit("Clients", "Updated client", c.name, before, c.name + (c.archived ? " (archived)" : ""));
    CK.persist();
    return ok(c);
  };
  A.deleteClient = function (id) {
    var c = CK.client(id);
    if (!c) return fail("Client not found.");
    if (!CK.perm.isAdmin(CK.me())) return fail("Only admins can delete clients.");
    var s = CK.S();
    if (s.invoices.some(function (i) { return i.clientId === id; })) return fail("This client has invoices and cannot be deleted. Archive it instead.");
    s.projects.forEach(function (p) { if (p.clientId === id) p.clientId = ""; });
    s.clients = s.clients.filter(function (x) { return x.id !== id; });
    CK.audit("Clients", "Deleted client", c.name);
    CK.persist();
    return ok(c);
  };

  /* ---------------- tags ---------------- */
  A.createTag = function (name) {
    var me = CK.me();
    if (!CK.perm.can("createTags", me)) return fail("You do not have permission to create tags.");
    var n = String(name || "").trim();
    if (!n) return fail("Tag name is required.");
    if (n.length > 100) return fail("Tag name can have at most 100 characters.");
    var s = CK.S();
    if (s.tags.some(function (t) { return lower(t.name) === lower(n); })) return fail("A tag named \"" + n + "\" already exists.");
    var t = { id: CK.id("tg"), name: n, archived: false };
    s.tags.push(t);
    CK.audit("Tags", "Created tag", n);
    CK.persist();
    return ok(t);
  };
  A.updateTag = function (id, patch) {
    var t = CK.tag(id);
    if (!t) return fail("Tag not found.");
    if (!CK.perm.isAdmin(CK.me()) && !CK.perm.can("createTags", CK.me())) return fail("You do not have permission to edit tags.");
    if (patch.name != null) {
      var n = String(patch.name).trim();
      if (!n) return fail("Tag name is required.");
      if (CK.S().tags.some(function (x) { return x.id !== id && lower(x.name) === lower(n); })) return fail("A tag named \"" + n + "\" already exists.");
      patch.name = n;
    }
    var before = t.name + (t.archived ? " (archived)" : "");
    Object.assign(t, patch);
    CK.audit("Tags", "Updated tag", t.name, before, t.name + (t.archived ? " (archived)" : ""));
    CK.persist();
    return ok(t);
  };
  A.deleteTag = function (id) {
    var t = CK.tag(id);
    if (!t) return fail("Tag not found.");
    if (!CK.perm.isAdmin(CK.me())) return fail("Only admins can delete tags.");
    var s = CK.S();
    s.entries.forEach(function (e) { if (e.tags) e.tags = e.tags.filter(function (x) { return x !== id; }); });
    s.tags = s.tags.filter(function (x) { return x.id !== id; });
    CK.audit("Tags", "Deleted tag", t.name);
    CK.persist();
    return ok(t);
  };

  /* ---------------- projects ---------------- */
  function dupName(name, clientId, exceptId) {
    return CK.S().projects.some(function (p) { return p.id !== exceptId && !p.template && lower(p.name) === lower(name) && (p.clientId || "") === (clientId || ""); });
  }
  A.createProject = function (o) {
    var me = CK.me();
    var s = CK.S();
    if (!CK.perm.can("createProjects", me)) return fail("You do not have permission to create projects.");
    var n = String(o.name || "").trim();
    if (!n) return fail("Project name is required.");
    if (n.length > 250) return fail("Project name can have at most 250 characters.");
    if (dupName(n, o.clientId)) return fail("A project with this name already exists for the same client.");
    var pub = o.public !== false;
    if (!pub && !CK.plan.has("privateProjects")) return fail("Private projects require the Basic plan.");
    var tpl = o.templateId ? CK.proj(o.templateId) : null;
    var p = {
      id: CK.id("p"), name: n, clientId: o.clientId || "", color: o.color || COLORS[s.projects.length % COLORS.length], archived: false,
      billable: tpl ? tpl.billable : A.defaultBillable(""), public: pub, template: false, note: tpl ? tpl.note : "",
      estimate: tpl ? TS.clone(tpl.estimate) : { type: "none", basis: "manual", amount: 0, reset: "never", includeNonBillable: true, includeExpenses: false, alertPct: 80, active: true },
      rate: tpl ? TS.clone(tpl.rate) : [], members: [], groupIds: [], customFields: {}, code: "",
    };
    if (!CK.plan.has("billable")) p.billable = false;
    p.members.push({ userId: me.id, rate: null, costRate: null, manager: true });
    if (tpl) {
      tpl.members.forEach(function (m) { if (m.userId !== me.id) p.members.push(Object.assign(TS.clone(m), { manager: false })); });
      s.tasks.filter(function (t) { return t.projectId === tpl.id; }).forEach(function (t) {
        s.tasks.push(Object.assign(TS.clone(t), { id: CK.id("t"), projectId: p.id, status: "ACTIVE" }));
      });
    }
    s.projects.push(p);
    CK.audit("Projects", "Created project", n);
    CK.fire("NEW_PROJECT", { id: p.id, name: n });
    CK.persist();
    return ok(p);
  };
  A.updateProject = function (id, patch) {
    var me = CK.me();
    var p = CK.proj(id);
    if (!p) return fail("Project not found.");
    if (!isMgr(p, me)) return fail("Only admins and project managers can edit this project.");
    var s = CK.S();
    if (patch.name != null) {
      var n = String(patch.name).trim();
      if (!n) return fail("Project name is required.");
      if (n.length > 250) return fail("Project name can have at most 250 characters.");
      var cl = patch.clientId != null ? patch.clientId : p.clientId;
      if (dupName(n, cl, id)) return fail("A project with this name already exists for the same client.");
      patch.name = n;
    } else if (patch.clientId != null && dupName(p.name, patch.clientId, id)) return fail("A project with this name already exists for the same client.");
    if (patch.public === false && !CK.plan.has("privateProjects")) return fail("Private projects require the Basic plan.");
    if (patch.note != null && patch.note.length > 16384) return fail("The note can have at most 16,384 characters.");
    if (patch.estimate) {
      if (patch.estimate.type === "budget" && !CK.plan.has("budget")) return fail("Project budget requires the Pro plan.");
      if (patch.estimate.type !== "none" && !CK.plan.has("estimates")) return fail("Project estimates require the Basic plan.");
      if (patch.estimate.amount < 0) return fail("The estimate cannot be negative.");
    }
    if (patch.rate && !CK.plan.has("billable")) return fail("Billable rates require the Basic plan.");
    var wasBillable = p.billable;
    Object.keys(patch).forEach(function (k) {
      if (k === "estimate") p.estimate = Object.assign({}, p.estimate, patch.estimate);
      else p[k] = patch[k];
    });
    if (patch.billable != null && patch.billable !== wasBillable && !patch.billable) {
      s.entries.forEach(function (e) { if (e.projectId === id && !e.end === false && !e.invoiceId && C.entryApproval(e) !== "approved") e.billable = false; });
    }
    CK.audit("Projects", "Updated project", p.name);
    CK.persist();
    return ok(p);
  };
  A.archiveProject = function (id, markTasksDone) {
    var p = CK.proj(id);
    if (!p) return fail("Project not found.");
    var r = A.updateProject(id, { archived: true });
    if (!r.ok) return r;
    if (markTasksDone) CK.S().tasks.forEach(function (t) { if (t.projectId === id) t.status = "DONE"; });
    CK.audit("Projects", "Archived project", p.name);
    CK.persist();
    return ok(p);
  };
  A.restoreProject = function (id) {
    var r = A.updateProject(id, { archived: false });
    if (r.ok) CK.audit("Projects", "Restored project", r.data.name);
    return r;
  };
  A.deleteProject = function (id) {
    var p = CK.proj(id);
    if (!p) return fail("Project not found.");
    if (!isMgr(p, CK.me())) return fail("Only admins and project managers can delete this project.");
    var s = CK.S();
    if (s.entries.some(function (e) { return e.projectId === id && (e.invoiceId || C.entryApproval(e) === "approved"); })) return fail("This project has approved or invoiced time and cannot be deleted. Archive it instead.");
    if (s.running && 0) return fail("");
    s.entries = s.entries.filter(function (e) { return e.projectId !== id; });
    s.tasks = s.tasks.filter(function (t) { return t.projectId !== id; });
    s.expenses.forEach(function (x) { if (x.projectId === id) { x.projectId = ""; x.taskId = ""; } });
    s.projects = s.projects.filter(function (x) { return x.id !== id; });
    CK.audit("Projects", "Deleted project", p.name);
    CK.persist();
    return ok(p);
  };
  A.setTemplate = function (id, on) {
    if (!CK.plan.has("projectTemplates")) return fail("Project templates require the Basic plan.");
    return A.updateProject(id, { template: !!on });
  };
  A.addProjectMembers = function (id, userIds, groupIds) {
    var p = CK.proj(id);
    if (!p) return fail("Project not found.");
    if (!isMgr(p, CK.me())) return fail("Only admins and project managers can change access.");
    (userIds || []).forEach(function (uid) {
      if (!p.members.some(function (m) { return m.userId === uid; })) p.members.push({ userId: uid, rate: null, costRate: null, manager: false });
    });
    (groupIds || []).forEach(function (g) { if ((p.groupIds || []).indexOf(g) === -1) (p.groupIds = p.groupIds || []).push(g); });
    CK.audit("Projects", "Changed project access", p.name, "", (userIds || []).map(CK.userName).join(", "));
    CK.persist();
    return ok(p);
  };
  A.removeProjectMember = function (id, userId) {
    var p = CK.proj(id);
    if (!p) return fail("Project not found.");
    if (!isMgr(p, CK.me())) return fail("Only admins and project managers can change access.");
    p.members = p.members.filter(function (m) { return m.userId !== userId; });
    CK.audit("Projects", "Removed project member", p.name, CK.userName(userId), "");
    CK.persist();
    return ok(p);
  };
  A.removeProjectGroup = function (id, groupId) {
    var p = CK.proj(id);
    if (!p || !isMgr(p, CK.me())) return fail("Only admins and project managers can change access.");
    p.groupIds = (p.groupIds || []).filter(function (g) { return g !== groupId; });
    CK.persist();
    return ok(p);
  };
  A.setProjectManager = function (id, userId, on) {
    var p = CK.proj(id);
    if (!p) return fail("Project not found.");
    if (!CK.plan.has("pm")) return fail("Project managers require the Basic plan.");
    if (!CK.perm.isAdmin(CK.me()) && !isMgr(p, CK.me())) return fail("Only admins and project managers can assign project managers.");
    var m = p.members.filter(function (x) { return x.userId === userId; })[0];
    if (!m) return fail("Add the user to the project first.");
    if (!on && p.members.filter(function (x) { return x.manager; }).length === 1 && m.manager && !CK.perm.isAdmin(CK.me())) return fail("A project needs at least one project manager.");
    m.manager = !!on;
    CK.audit("Projects", on ? "Made project manager" : "Removed project manager", p.name, "", CK.userName(userId));
    CK.persist();
    return ok(p);
  };
  A.setMemberRate = function (id, userId, field, amount, mode, customDate) {
    var p = CK.proj(id);
    if (!p || !isMgr(p, CK.me())) return fail("Only admins and project managers can change rates.");
    if (field === "costRate" && !CK.plan.has("costRates")) return fail("Cost rates require the Pro plan.");
    if (field === "rate" && !CK.plan.has("billable")) return fail("Billable rates require the Basic plan.");
    var m = p.members.filter(function (x) { return x.userId === userId; })[0];
    if (!m) return fail("User is not a project member.");
    if (amount != null && amount !== "" && (isNaN(+amount) || +amount < 0)) return fail("Enter a valid rate.");
    m[field] = amount === "" || amount == null ? null : C.applyRate(m[field], +amount, mode || "today", customDate);
    CK.audit("Projects", "Changed project member rate", p.name + " / " + CK.userName(userId), "", amount);
    CK.persist();
    return ok(m);
  };

  /* ---------------- tasks ---------------- */
  A.createTask = function (projectId, name) {
    var p = CK.proj(projectId);
    if (!p) return fail("Project not found.");
    if (!CK.perm.can("createTasks", CK.me()) && !isMgr(p, CK.me())) return fail("You do not have permission to create tasks.");
    var n = String(name || "").trim();
    if (!n) return fail("Task name is required.");
    if (n.length > 1000) return fail("Task name is too long.");
    var s = CK.S();
    if (s.tasks.some(function (t) { return t.projectId === projectId && lower(t.name) === lower(n); })) return fail("This project already has a task named \"" + n + "\".");
    var t = { id: CK.id("t"), projectId: projectId, name: n, status: "ACTIVE", assigneeIds: [], estimate: 0, billable: p.billable, rate: null, costRate: null };
    s.tasks.push(t);
    CK.audit("Tasks", "Created task", p.name + ": " + n);
    CK.persist();
    return ok(t);
  };
  A.updateTask = function (id, patch) {
    var t = CK.task(id);
    if (!t) return fail("Task not found.");
    var p = CK.proj(t.projectId);
    if (!p || !isMgr(p, CK.me())) return fail("Only admins and project managers can edit tasks.");
    if (patch.name != null) {
      var n = String(patch.name).trim();
      if (!n) return fail("Task name is required.");
      if (CK.S().tasks.some(function (x) { return x.id !== id && x.projectId === t.projectId && lower(x.name) === lower(n); })) return fail("This project already has a task named \"" + n + "\".");
      patch.name = n;
    }
    if (patch.rate && !CK.plan.has("taskRates")) return fail("Task rates require the Standard plan.");
    if (patch.costRate && !CK.plan.has("costRates")) return fail("Cost rates require the Pro plan.");
    if (patch.estimate != null && (isNaN(+patch.estimate) || +patch.estimate < 0)) return fail("Enter a valid estimate.");
    Object.assign(t, patch);
    CK.audit("Tasks", "Updated task", p.name + ": " + t.name);
    CK.persist();
    return ok(t);
  };
  A.deleteTask = function (id) {
    var t = CK.task(id);
    if (!t) return fail("Task not found.");
    var p = CK.proj(t.projectId);
    if (!p || !isMgr(p, CK.me())) return fail("Only admins and project managers can delete tasks.");
    var s = CK.S();
    s.entries.forEach(function (e) { if (e.taskId === id) e.taskId = ""; });
    s.tasks = s.tasks.filter(function (x) { return x.id !== id; });
    CK.audit("Tasks", "Deleted task", p.name + ": " + t.name);
    CK.persist();
    return ok(t);
  };

  /* ---------------- team ---------------- */
  function admin() {
    return CK.perm.isAdmin(CK.me());
  }
  A.seatCount = function () {
    return CK.S().users.filter(function (u) { return u.status === "ACTIVE" || u.status === "INVITED"; }).length;
  };
  A.inviteUsers = function (emails, names) {
    if (!admin()) return fail("Only admins can invite members.");
    var s = CK.S();
    var added = [];
    var skipped = [];
    (emails || []).forEach(function (em, i) {
      var e = lower(em);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { skipped.push(em + " (not a valid email)"); return; }
      if (s.users.some(function (u) { return lower(u.email) === e; })) { skipped.push(em + " (already in the workspace)"); return; }
      if (!CK.plan.has("userCap") && A.seatCount() + added.length >= 5) { skipped.push(em + " (Free plan limit)"); return; }
      var nm = names && names[i] ? String(names[i]).trim().slice(0, 50) : "";
      var u = {
        id: CK.id("u"), name: nm, email: e, status: "INVITED", owner: false, admin: false, tmOf: [], billRate: [], costRate: [], capacity: 8, workingDays: [1, 2, 3, 4, 5], weekStart: null,
        tz: s.ws.timezone, invitedAt: CK.today(), customFields: {}, flags: { coachDone: false }, prefs: CK.defaultPrefs ? CK.defaultPrefs() : {}, avatarIdx: s.users.length,
      };
      if (!u.prefs || !u.prefs.emailNotif) u.prefs = TS.clone(TS.byId(s.users, "u3").prefs);
      s.users.push(u);
      CK.email(e, "You are invited to " + s.ws.name + " on Clockify", "Hi" + (nm ? " " + nm : "") + ", " + CK.me().name + " invited you to join the " + s.ws.name + " workspace. Accept the invitation: https://clockify.example/invite/" + u.id, "invite");
      CK.audit("Users", "Invited user", e);
      added.push(u);
    });
    CK.persist();
    if (!added.length && skipped.length) return fail(skipped[0].indexOf("Free plan") !== -1 ? "limit" : "No invitations were sent: " + skipped.join("; "), { skipped: skipped, limit: skipped.some(function (x) { return x.indexOf("Free plan") !== -1; }) });
    return ok({ added: added, skipped: skipped });
  };
  A.resendInvite = function (id) {
    var u = CK.user(id);
    if (!admin()) return fail("Only admins can resend invitations.");
    if (!u || u.status !== "INVITED") return fail("This user is not pending.");
    CK.email(u.email, "Reminder: you are invited to " + CK.S().ws.name, "Your invitation is still waiting. Accept: https://clockify.example/invite/" + u.id, "invite");
    CK.audit("Users", "Resent invitation", u.email);
    CK.persist();
    return ok(u);
  };
  A.revokeInvite = function (id) {
    var u = CK.user(id);
    if (!admin()) return fail("Only admins can revoke invitations.");
    if (!u || u.status !== "INVITED") return fail("This user is not pending.");
    CK.S().users = CK.S().users.filter(function (x) { return x.id !== id; });
    CK.audit("Users", "Revoked invitation", u.email);
    CK.persist();
    return ok(u);
  };
  /** Activate / deactivate several users. Admins cannot manage owners or other admins. */
  A.setUsersActive = function (ids, active) {
    var me = CK.me();
    if (!admin()) return fail("Only admins can change member status.");
    var s = CK.S();
    var list = ids.map(CK.user).filter(Boolean);
    for (var i = 0; i < list.length; i++) {
      var u = list[i];
      if (u.owner) return fail("The workspace owner cannot be deactivated.");
      if (u.admin && !me.owner) return fail("Only the owner can manage admins.");
      if (u.id === me.id && !active) return fail("You cannot deactivate yourself.");
      if (active && u.status === "ACTIVE") return fail(u.name + " is already active.");
      if (!active && u.status !== "ACTIVE") return fail((u.name || u.email) + " is not active.");
    }
    if (active && !CK.plan.has("userCap") && A.seatCount() + list.length > 5) return fail("limit", { limit: true });
    list.forEach(function (u) {
      u.status = active ? "ACTIVE" : "INACTIVE";
      if (!active) A.discardTimer(u.id);
      CK.audit("Users", active ? "Activated user" : "Deactivated user", u.name || u.email);
    });
    CK.persist();
    return ok(list);
  };
  A.deleteUser = function (id) {
    var u = CK.user(id);
    if (!u) return fail("User not found.");
    if (!CK.perm.isOwner(CK.me())) return fail("Only the owner can delete users.");
    if (u.owner) return fail("Transfer ownership before deleting the owner.");
    var s = CK.S();
    s.users = s.users.filter(function (x) { return x.id !== id; });
    s.groups.forEach(function (g) { g.memberIds = g.memberIds.filter(function (x) { return x !== id; }); g.managerIds = g.managerIds.filter(function (x) { return x !== id; }); });
    s.projects.forEach(function (p) { p.members = p.members.filter(function (m) { return m.userId !== id; }); });
    CK.audit("Users", "Deleted user", u.name || u.email);
    CK.persist();
    return ok(u);
  };
  A.updateProfile = function (id, patch) {
    var me = CK.me();
    var u = CK.user(id);
    if (!u) return fail("User not found.");
    if (id !== me.id && !admin()) return fail("Only admins can edit other members.");
    if (patch.capacity != null && (isNaN(+patch.capacity) || +patch.capacity < 0 || +patch.capacity > 24)) return fail("Capacity must be between 0 and 24 hours.");
    if (patch.name != null && !String(patch.name).trim() && u.status !== "INVITED") return fail("Name is required.");
    if (patch.userFields && !CK.plan.has("userFields")) delete patch.userFields;
    Object.assign(u, patch);
    CK.audit("Users", "Edited profile", u.name || u.email);
    CK.persist();
    return ok(u);
  };
  /** Role assignment: {admin, pmProjectIds[], tmUserIds[], tmGroupIds[]}. */
  A.setRoles = function (id, o) {
    var me = CK.me();
    var u = CK.user(id);
    if (!u) return fail("User not found.");
    if (!admin()) return fail("Only admins can assign roles.");
    if (!CK.plan.has("permissions")) return fail("Roles require the Basic plan.");
    if (u.owner) return fail("The owner role cannot be changed.");
    if (o.admin != null && !!o.admin !== !!u.admin && !me.owner) return fail("Only the owner can add or remove admins.");
    var s = CK.S();
    var tmWanted = (o.tmUserIds || []).length || (o.tmGroupIds || []).length;
    var pmWanted = (o.pmProjectIds || []).length;
    if (tmWanted && pmWanted) return fail("A member can be an approver as a team manager or as a project manager, not both.");
    if (o.admin != null) u.admin = !!o.admin;
    if (o.pmProjectIds) {
      if (!CK.plan.has("pm")) return fail("Project managers require the Basic plan.");
      s.projects.forEach(function (p) {
        var want = o.pmProjectIds.indexOf(p.id) !== -1;
        var m = p.members.filter(function (x) { return x.userId === id; })[0];
        if (want && !m) p.members.push({ userId: id, rate: null, costRate: null, manager: true });
        else if (m) m.manager = want;
      });
    }
    if (o.tmUserIds || o.tmGroupIds) {
      if (tmWanted && !CK.plan.has("teamManager")) return fail("Team managers require the Standard plan.");
      u.tmOf = (o.tmUserIds || []).slice();
      s.groups.forEach(function (g) {
        var want = (o.tmGroupIds || []).indexOf(g.id) !== -1;
        g.managerIds = g.managerIds.filter(function (x) { return x !== id; });
        if (want) g.managerIds.push(id);
      });
    }
    CK.audit("Users", "Changed roles", u.name || u.email, "", CK.perm.roleLabels(u).join(", "));
    CK.persist();
    return ok(u);
  };
  A.setRate = function (id, field, amount, mode, customDate) {
    var u = CK.user(id);
    if (!u) return fail("User not found.");
    if (!admin()) return fail("Only admins can change rates.");
    if (field === "billRate" && !CK.plan.has("billable")) return fail("Billable rates require the Basic plan.");
    if (field === "costRate" && !CK.plan.has("costRates")) return fail("Cost rates require the Pro plan.");
    if (amount !== "" && amount != null && (isNaN(+amount) || +amount < 0)) return fail("Enter a valid amount.");
    if (mode === "custom" && !customDate) return fail("Choose the date the rate takes effect.");
    var before = C.currentRate(u[field]);
    var effective = mode === "first" ? "all" : mode;
    u[field] = amount === "" || amount == null ? [] : C.applyRate(u[field], +amount, effective, customDate);
    CK.audit("Users", field === "billRate" ? "Changed billable rate" : "Changed cost rate", u.name || u.email, before == null ? "-" : before, amount === "" ? "-" : amount);
    CK.persist();
    return ok(u);
  };
  A.addLimited = function (name) {
    if (!admin()) return fail("Only admins can add limited members.");
    if (!CK.plan.has("kiosk")) return fail("Limited members require the Basic plan.");
    var n = String(name || "").trim();
    if (!n) return fail("Name is required.");
    var s = CK.S();
    var u = { id: CK.id("l"), name: n, email: "", status: "LIMITED", owner: false, admin: false, tmOf: [], billRate: [], costRate: [], capacity: 8, workingDays: [1, 2, 3, 4, 5], weekStart: null, tz: s.ws.timezone, invitedAt: CK.today(), customFields: {}, flags: {}, prefs: TS.clone(TS.byId(s.users, "u3").prefs), avatarIdx: s.users.length };
    s.users.push(u);
    s.pins = s.pins || {};
    s.pins[u.id] = String(Math.floor(100000 + Math.random() * 900000));
    CK.audit("Users", "Added limited member", n);
    CK.persist();
    return ok(u);
  };
  A.convertLimited = function (id, email) {
    var u = CK.user(id);
    if (!admin()) return fail("Only admins can convert limited members.");
    var e = lower(email);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return fail("Enter a valid email address.");
    if (CK.S().users.some(function (x) { return lower(x.email) === e; })) return fail("That email is already in the workspace.");
    if (!CK.plan.has("userCap") && A.seatCount() >= 5) return fail("limit", { limit: true });
    u.email = e;
    u.status = "INVITED";
    CK.email(e, "You are invited to " + CK.S().ws.name + " on Clockify", "Your limited profile was upgraded to a full member.", "invite");
    CK.audit("Users", "Converted limited member to full", u.name, "", e);
    CK.persist();
    return ok(u);
  };

  /* ---------------- groups ---------------- */
  A.createGroup = function (name) {
    if (!admin()) return fail("Only admins can create groups.");
    if (!CK.plan.has("groups")) return fail("User groups require the Basic plan.");
    var n = String(name || "").trim();
    if (!n) return fail("Group name is required.");
    var s = CK.S();
    if (s.groups.some(function (g) { return lower(g.name) === lower(n); })) return fail("A group with this name already exists.");
    var g = { id: CK.id("g"), name: n, memberIds: [], managerIds: [] };
    s.groups.push(g);
    CK.audit("Users", "Created group", n);
    CK.persist();
    return ok(g);
  };
  A.updateGroup = function (id, patch) {
    var g = CK.group(id);
    if (!g) return fail("Group not found.");
    if (!admin()) return fail("Only admins can edit groups.");
    if (patch.name != null) {
      var n = String(patch.name).trim();
      if (!n) return fail("Group name is required.");
      if (CK.S().groups.some(function (x) { return x.id !== id && lower(x.name) === lower(n); })) return fail("A group with this name already exists.");
      patch.name = n;
    }
    if (patch.managerIds && patch.managerIds.length && !CK.plan.has("teamManager")) return fail("Team managers require the Standard plan.");
    Object.assign(g, patch);
    CK.audit("Users", "Updated group", g.name);
    CK.persist();
    return ok(g);
  };
  A.deleteGroup = function (id) {
    var g = CK.group(id);
    if (!g) return fail("Group not found.");
    if (!admin()) return fail("Only admins can delete groups.");
    var s = CK.S();
    s.groups = s.groups.filter(function (x) { return x.id !== id; });
    s.projects.forEach(function (p) { p.groupIds = (p.groupIds || []).filter(function (x) { return x !== id; }); });
    CK.audit("Users", "Deleted group", g.name);
    CK.persist();
    return ok(g);
  };
  A.setUserGroups = function (userId, groupIds) {
    if (!admin()) return fail("Only admins can change groups.");
    CK.S().groups.forEach(function (g) {
      g.memberIds = g.memberIds.filter(function (x) { return x !== userId; });
      if (groupIds.indexOf(g.id) !== -1) g.memberIds.push(userId);
    });
    CK.audit("Users", "Changed groups", CK.userName(userId), "", groupIds.map(function (g) { return CK.group(g).name; }).join(", "));
    CK.persist();
    return ok();
  };

  /* ---------------- reminders ---------------- */
  A.saveReminder = function (r) {
    if (!admin()) return fail("Only admins can manage reminders.");
    if (!CK.plan.has("reminders")) return fail("Reminders require the Standard plan.");
    var max = r.repeat === "daily" ? 24 : r.repeat === "weekly" ? 168 : 744;
    if (r.basis === "custom") {
      if (isNaN(+r.thresholdH) || +r.thresholdH <= 0) return fail("Enter the number of hours to expect.");
      if (+r.thresholdH > max) return fail("A " + r.repeat + " reminder can expect at most " + max + " hours.");
    }
    if (!r.recipients.everyone && !r.recipients.userIds.length && !r.recipients.groupIds.length) return fail("Choose who gets this reminder.");
    var s = CK.S();
    var ex = r.id ? TS.byId(s.reminders, r.id) : null;
    if (ex) Object.assign(ex, r);
    else s.reminders.push(Object.assign({ id: CK.id("rem"), enabled: true, lastRun: "" }, r));
    CK.audit("Workspace settings", ex ? "Updated reminder" : "Created reminder", r.name);
    CK.persist();
    return ok(r);
  };
  A.deleteReminder = function (id) {
    if (!admin()) return fail("Only admins can manage reminders.");
    var s = CK.S();
    s.reminders = s.reminders.filter(function (r) { return r.id !== id; });
    CK.audit("Workspace settings", "Deleted reminder", id);
    CK.persist();
    return ok();
  };

  function mgr() {
    var u = CK.me();
    return CK.perm.isAdmin(u) || CK.perm.isTM(u) || CK.perm.isPM(u);
  }

  /* ---------------- expenses ---------------- */
  A.saveExpense = function (data, id) {
    var me = CK.me();
    if (!CK.plan.has("expenses")) return fail("Expenses require the Pro plan.");
    var d = data || {};
    var uid = d.userId || me.id;
    if (uid !== me.id && !CK.perm.canEditOthers(me, uid)) return fail("You cannot add expenses for this person.");
    if (!d.date || !d.categoryId) return fail("Date and category are required.");
    if (isNaN(+d.amount) || +d.amount <= 0) return fail("Enter a positive amount.");
    var cat = TS.byId(CK.S().expenseCategories, d.categoryId);
    if (!cat || cat.archived) return fail("Choose an active category.");
    var row = id ? TS.byId(CK.S().expenses, id) : null;
    if (row && row.userId !== uid && !CK.perm.isAdmin(me)) return fail("You can only edit your own expenses.");
    var patch = {
      userId: uid, date: d.date, projectId: d.projectId || "", taskId: d.taskId || "", categoryId: d.categoryId,
      amount: CK.round2(+d.amount), quantity: d.quantity == null || d.quantity === "" ? 0 : +d.quantity,
      note: String(d.note || "").slice(0, 500), billable: !!d.billable, receipt: d.receipt || row && row.receipt || null,
      invoiceId: row ? row.invoiceId : "",
    };
    if (row) Object.assign(row, patch);
    else CK.S().expenses.push(Object.assign({ id: CK.id("x") }, patch));
    CK.audit("Expenses", row ? "Updated expense" : "Created expense", cat.name, "", patch.amount);
    CK.persist();
    return ok(row || CK.S().expenses[CK.S().expenses.length - 1]);
  };
  A.deleteExpense = function (id) {
    var me = CK.me();
    var x = TS.byId(CK.S().expenses, id);
    if (!x) return fail("Expense not found.");
    if (x.userId !== me.id && !CK.perm.isAdmin(me)) return fail("You can only delete your own expenses.");
    if (x.invoiceId) return fail("Remove this expense from the invoice first.");
    CK.S().expenses = CK.S().expenses.filter(function (e) { return e.id !== id; });
    CK.audit("Expenses", "Deleted expense", x.note || id);
    CK.persist();
    return ok();
  };

  /* ---------------- invoices ---------------- */
  A.nextInvoiceNumber = function () {
    var n = CK.S().invoiceSettings.next || 1;
    CK.S().invoiceSettings.next = n + 1;
    return "Invoice" + n;
  };
  A.saveInvoice = function (data, id) {
    if (!CK.plan.has("invoicing")) return fail("Invoicing requires the Standard plan.");
    if (!CK.perm.can("invoices", CK.me())) return fail("Only admins can manage invoices.");
    var d = data || {};
    var inv = id ? TS.byId(CK.S().invoices, id) : null;
    if (!inv && !d.clientId) return fail("Choose a client.");
    if (inv && inv.status === "VOID") return fail("Void invoices cannot be edited.");
    var row = inv || {
      id: CK.id("inv"), number: d.number || A.nextInvoiceNumber(), clientId: d.clientId,
      currency: CK.client(d.clientId).currency || CK.S().ws.currency,
      issue: d.issue || CK.today(), due: d.due || D.addDays(CK.today(), CK.S().invoiceSettings.defaults.dueDays || 30),
      status: "UNSENT", subject: d.subject || CK.S().invoiceSettings.defaults.subject,
      notes: d.notes || CK.S().invoiceSettings.defaults.notes, billFromId: d.billFromId || "bf1",
      items: [], taxPct: CK.S().invoiceSettings.defaults.taxPct, tax2Pct: 0, taxMode: "simple",
      discountPct: 0, payments: [], sentAt: "", recipients: [], createdBy: CK.me().id,
    };
    if (inv) row = inv;
    if (d.items) row.items = d.items;
    if (d.number) row.number = String(d.number).slice(0, 40);
    if (d.discountPct != null) row.discountPct = Math.max(0, Math.min(100, +d.discountPct));
    if (!inv) CK.S().invoices.unshift(row);
    CK.audit("Invoices", inv ? "Updated invoice" : "Created invoice", row.number);
    CK.persist();
    return ok(row);
  };
  A.sendInvoice = function (id, recipients) {
    var inv = TS.byId(CK.S().invoices, id);
    if (!inv) return fail("Invoice not found.");
    if (inv.status === "VOID") return fail("Void invoices cannot be sent.");
    inv.status = inv.status === "UNSENT" ? "SENT" : inv.status;
    inv.sentAt = CK.now();
    inv.recipients = recipients || inv.recipients || [];
    var cl = CK.client(inv.clientId);
    if (cl && cl.email) CK.email(cl.email, CK.S().invoiceSettings.emails.invoiceSubject.replace("{number}", inv.number).replace("{company}", "Northwind Labs"), CK.S().invoiceSettings.emails.invoiceBody.replace("{number}", inv.number).replace("{total}", C.invoiceTotals(inv).total).replace("{due}", inv.due).replace("{company}", "Northwind Labs"), "invoice");
    CK.persist();
    return ok(inv);
  };
  A.recordPayment = function (id, amount, date, note) {
    var inv = TS.byId(CK.S().invoices, id);
    if (!inv || inv.status === "VOID") return fail("Invoice not found.");
    if (isNaN(+amount) || +amount <= 0) return fail("Enter a positive payment amount.");
    inv.payments.push({ id: CK.id("pay"), date: date || CK.today(), amount: CK.round2(+amount), note: note || "" });
    var due = C.invoiceTotals(inv).due;
    inv.status = due <= 0 ? "PAID" : "PARTIALLY_PAID";
    CK.persist();
    return ok(inv);
  };
  A.voidInvoice = function (id) {
    var inv = TS.byId(CK.S().invoices, id);
    if (!inv) return fail("Invoice not found.");
    inv.items.forEach(function (it) {
      if (it.source && it.source.ids) it.source.ids.forEach(function (eid) { var e = CK.entry(eid); if (e) e.invoiceId = ""; });
    });
    inv.status = "VOID";
    CK.persist();
    return ok(inv);
  };
  A.createRecurringInvoice = function (ri) {
    if (!ri || !ri.enabled) return fail("Not enabled");
    var items = (ri.items || []).map(function (it) { return Object.assign({ id: CK.id("it"), tax: true, tax2: false, source: null }, it); });
    var inv = A.saveInvoice({ clientId: ri.clientId, items: items, subject: ri.name }).data;
    A.sendInvoice(inv.id, []);
    ri.next = D.addMonths(CK.today(), ri.every === "monthly" ? 1 : 12);
    return ok(inv);
  };

  /* ---------------- schedule ---------------- */
  A.saveAssignment = function (data, id) {
    if (!CK.plan.has("scheduling")) return fail("Scheduling requires the Pro plan.");
    if (!mgr()) return fail("Only managers can edit the schedule.");
    var d = data || {};
    if (!d.projectId || !d.userId || !d.start || !d.end) return fail("Project, person and dates are required.");
    var row = id ? TS.byId(CK.S().assignments, id) : null;
  var patch = {
      projectId: d.projectId, taskId: d.taskId || "", userId: d.userId, start: d.start, end: d.end,
      hoursPerDay: +d.hoursPerDay || 8, startTime: d.startTime || "09:00", billable: d.billable !== false,
      note: String(d.note || "").slice(0, 300), published: d.published !== false,
      repeat: d.repeat || { type: "none", until: "" },
    };
    if (row) Object.assign(row, patch);
    else CK.S().assignments.push(Object.assign({ id: CK.id("as") }, patch));
    CK.audit("Workspace settings", row ? "Updated assignment" : "Created assignment", CK.userName(patch.userId));
    CK.persist();
    return ok(row || CK.S().assignments[CK.S().assignments.length - 1]);
  };
  A.publishAssignments = function (ids) {
    if (!mgr()) return fail("Only managers can publish assignments.");
    (ids || []).forEach(function (id) {
      var a = TS.byId(CK.S().assignments, id);
      if (a) a.published = true;
    });
    CK.persist();
    return ok();
  };

  /* ---------------- kiosks ---------------- */
  A.saveKiosk = function (data, id) {
    if (!admin()) return fail("Only admins can manage kiosks.");
    if (!CK.plan.has("kiosk")) return fail("Kiosk requires the Basic plan.");
    var d = data || {};
    if (!String(d.name || "").trim()) return fail("Kiosk name is required.");
    var row = id ? TS.byId(CK.S().kiosks, id) : null;
    var patch = {
      name: String(d.name).trim(), assignees: d.assignees || { userIds: [], groupIds: [] },
      defaultProjectId: d.defaultProjectId || "", auth: d.auth !== false, status: d.status || "ACTIVE",
    };
    if (row) Object.assign(row, patch);
    else CK.S().kiosks.push(Object.assign({ id: CK.id("k"), createdAt: CK.today() }, patch));
    CK.persist();
    return ok(row || CK.S().kiosks[CK.S().kiosks.length - 1]);
  };
  A.kioskUserByPin = function (pin) {
    pin = String(pin || "");
    var s = CK.S();
    var uid = null;
    Object.keys(s.pins || {}).forEach(function (k) { if (s.pins[k] === pin) uid = k; });
    return uid ? CK.user(uid) : null;
  };
  A.kioskClock = function (kioskId, userId, action, projectId) {
    var u = CK.user(userId);
    if (!u || (u.status !== "ACTIVE" && u.status !== "LIMITED")) return fail("Unknown person.");
    var run = A.running(userId);
    if (action === "in") {
      if (run) return fail(u.name + " is already clocked in.");
      var ki = CK.find(CK.S().kiosks, kioskId);
      return A.startTimer(userId, { projectId: projectId || (ki ? ki.defaultProjectId : "") || "", note: "Kiosk clock-in", kioskId: kioskId }, "kiosk");
    }
    if (action === "out") return run ? A.stopTimer(userId) : fail("Not clocked in.");
    if (action === "break") {
      if (!CK.plan.has("breaks")) return fail("Breaks require the Basic plan.");
      if (run && run.type === "BREAK") return A.stopTimer(userId);
      if (run) A.stopTimer(userId);
      var bp = CK.S().ws.settings.timeTracking.breakProjectId || "";
      return A.startTimer(userId, { projectId: bp, note: "Break", type: "BREAK" }, "kiosk");
    }
    return fail("Unknown action.");
  };

  A.kioskUserByPin = function (pin) {
    var ui = CK.runtime.ui.kiosk = CK.runtime.ui.kiosk || {};
    if (ui.lockedUntil && ui.lockedUntil > Date.now()) return { locked: true };
    var match = "";
    Object.keys(CK.S().pins || {}).forEach(function (uid) {
      if (CK.S().pins[uid] === pin) match = uid;
    });
    if (!match) {
      ui.fail = (ui.fail || 0) + 1;
      if (ui.fail >= 3) {
        ui.fail = 0;
        ui.lockedUntil = Date.now() + 60000;
      }
      return null;
    }
    ui.fail = 0;
    var user = TS.byId(CK.S().users, match);
    return user && user.status !== "INACTIVE" ? user : null;
  };

  A.importUsersCsv = function (rows) {
    if (!admin()) return fail("Only admins can import users.");
    if (!rows || !rows.length) return fail("No rows to import.");
    var added = [];
    CK.commit(function (s) {
      rows.forEach(function (r) {
        var email = String(r.email || "").trim().toLowerCase();
        if (!email || s.users.some(function (u) { return u.email.toLowerCase() === email; })) return;
        var id = CK.id("u");
        var adminRole = String(r.role || "").toLowerCase().indexOf("admin") !== -1;
        s.users.push({
          id: id, name: String(r.name || email.split("@")[0]), email: email, status: "INVITED", owner: false, admin: adminRole, tmOf: [],
          billRate: [], costRate: [], capacity: 8, workingDays: [1, 2, 3, 4, 5], weekStart: null, tz: s.ws.timezone, invitedAt: CK.today(),
          customFields: {}, flags: { coachDone: false }, prefs: CK.defaultPrefs ? CK.defaultPrefs() : {}, avatarIdx: s.users.length,
        });
        added.push(id);
      });
      s.imports.unshift({
        id: CK.id("imp"), type: "users", at: CK.now(), by: CK.me().id, rows: added.length, userIds: added.slice(),
        revertUntil: D.addDays(CK.today(), 2) + "T23:59", reverted: false,
      });
    });
    CK.audit("Workspace settings", "Imported users", added.length + " rows");
    CK.persist();
    return ok({ count: added.length });
  };

  A.revertImport = function (importId) {
    if (!admin()) return fail("Only admins can revert imports.");
    var imp = TS.byId(CK.S().imports, importId);
    if (!imp || imp.reverted) return fail("Import not found or already reverted.");
    if (imp.revertUntil && imp.revertUntil < CK.today()) return fail("Revert window expired (48 hours).");
    CK.commit(function (s) {
      imp.reverted = true;
      (imp.userIds || []).forEach(function (uid) {
        s.users = s.users.filter(function (u) { return u.id !== uid; });
      });
    });
    CK.audit("Workspace settings", "Reverted import", importId);
    CK.persist();
    return ok();
  };

  A.saveCustomFieldDef = function (data, id) {
    if (!admin()) return fail("Only admins can edit custom fields.");
    if (!CK.plan.has("customFields")) return fail("Custom fields require the Pro plan.");
    var d = data || {};
    var name = String(d.name || "").trim();
    if (!name) return fail("Name is required.");
    var row = id ? TS.byId(CK.S().customFields, id) : null;
    var patch = {
      name: name, type: d.type || "TXT", status: d.status || "VISIBLE", required: !!d.required,
      editableBy: d.editableBy || "everyone", description: String(d.description || ""), placeholder: String(d.placeholder || ""),
      defaultValue: String(d.defaultValue || ""), options: (d.options || []).slice(),
    };
    if (row) Object.assign(row, patch);
    else CK.S().customFields.push(Object.assign({ id: CK.id("cf") }, patch));
    CK.persist();
    return ok(row || patch);
  };

  A.exportWorkspaceYear = function (year) {
    if (!admin()) return fail("Only admins can export workspace data.");
    var y = String(year || new Date().getFullYear());
    var s = CK.S();
    var entries = s.entries.filter(function (e) { return e.start && e.start.slice(0, 4) === y && e.end; });
    var headers = ["User", "Date", "Start", "End", "Duration(h)", "Project", "Description"];
    var rows = entries.map(function (e) {
      return [CK.userName(e.userId), D.date(e.start), D.time(e.start), D.time(e.end), (CK.calc.sec(e) / 3600).toFixed(2), e.projectId ? CK.proj(e.projectId).name : "", e.note];
    });
    CK.file.csv("clockify-export-" + y + ".csv", headers, rows);
    CK.audit("Workspace settings", "Exported data", y);
    return ok({ rows: rows.length });
  };

  /* ---------------- workspace settings patch ---------------- */
  A.patchSettings = function (path, value) {
    if (!admin()) return fail("Only admins can change workspace settings.");
    var parts = path.split(".");
    var o = CK.S().ws.settings;
    for (var i = 0; i < parts.length - 1; i++) o = o[parts[i]] = o[parts[i]] || {};
    o[parts[parts.length - 1]] = value;
    CK.audit("Workspace settings", "Changed " + parts.join(" "), parts[parts.length - 1], "", String(value));
    CK.persist();
    return ok();
  };

  /* ---------------- sample data (sign-up workspaces) ---------------- */
  A.removeSampleData = function () {
    var s = CK.S();
    var me = CK.me();
    var sampleU = s.users.filter(function (u) { return u.sample; }).map(function (u) { return u.id; });
    var sampleP = s.projects.filter(function (p) { return p.sample; }).map(function (p) { return p.id; });
    s.entries = s.entries.filter(function (e) { return !(sampleU.indexOf(e.userId) !== -1 || sampleP.indexOf(e.projectId) !== -1 || e.sample); });
    s.projects = s.projects.filter(function (p) { return !p.sample; });
    s.tasks = s.tasks.filter(function (t) { return sampleP.indexOf(t.projectId) === -1; });
    s.clients = s.clients.filter(function (c) { return !c.sample; });
    s.users = s.users.filter(function (u) { return !u.sample; });
    s.groups.forEach(function (g) { g.memberIds = g.memberIds.filter(function (x) { return sampleU.indexOf(x) === -1; }); });
    s.ws.sampleData = false;
    CK.audit("Workspace settings", "Removed sample data", me.name);
    CK.persist();
    return ok();
  };
})();
