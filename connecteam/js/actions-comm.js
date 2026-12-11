/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: forms, tasks, updates, documents, chat and automations (data actions shared by web and mobile).
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var A = CT.act;

  function fail(msg, extra) { return Object.assign({ ok: false, error: msg }, extra || {}); }
  function ok(extra) { return Object.assign({ ok: true }, extra || {}); }
  function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0] || null; }

  CT.formsFor = function (uid) { return CT.S().forms.filter(function (f) { return !f.archived && (f.assigned === "sg_all" || CT.inGroup(uid, f.assigned)); }); };
  CT.tasksFor = function (uid) { return CT.S().tasks.filter(function (t) { return t.assignees.indexOf(uid) !== -1; }); };
  CT.docsFor = function (uid) { return CT.S().docs.filter(function (d) { return d.assigned === "sg_all" || CT.inGroup(uid, d.assigned); }); };
  CT.chatsFor = function (uid) { return CT.S().chats.filter(function (c) { return c.memberIds.indexOf(uid) !== -1; }); };
  CT.chatTitle = function (c, uid) {
    if (c.kind === "group") return c.name;
    var other = c.memberIds.filter(function (m) { return m !== uid; })[0];
    return CT.userName(other || uid);
  };

  /* ---------------- forms ---------------- */
  A.submitForm = function (formId, uid, answers) {
    var f = byId(CT.S().forms, formId);
    if (!f) return fail("This form no longer exists.");
    var errs = {};
    f.fields.forEach(function (q) {
      var v = answers[q.id];
      var empty = v == null || v === "";
      if (q.required && empty) errs[q.id] = q.label + " is required.";
      else if (!empty && q.type === "number" && isNaN(Number(v))) errs[q.id] = "Enter a number.";
    });
    if (Object.keys(errs).length) return fail("Answer the required questions.", { fieldErrors: errs });
    var entry = { id: CT.nid("fe"), formId: formId, userId: uid, at: CT.now(), answers: answers };
    CT.mut(function (S) {
      S.formEntries.unshift(entry);
      CT.notify("formSubmitted", CT.userName(uid) + " submitted \u201c" + f.name + "\u201d.", { userId: uid, link: "#/forms", actor: uid });
    });
    return ok({ entry: entry });
  };
  A.saveForm = function (v, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.need("jobs", { actor: actor })) return fail("");
    if (!String(v.name || "").trim()) return fail("Give the form a name.", { field: "name" });
    if (!v.fields || !v.fields.length) return fail("Add at least one question.");
    if (v.fields.some(function (q) { return !String(q.label || "").trim(); })) return fail("Every question needs a title.");
    CT.mut(function (S) {
      var f = v.id ? byId(S.forms, v.id) : null;
      if (!f) { f = { id: CT.nid("fm"), created: CT.today() }; S.forms.push(f); }
      Object.assign(f, { name: v.name.trim(), fields: v.fields, assigned: v.assigned || "sg_all" });
      CT.audit((v.id ? "Edited" : "Created") + " form", f.name, "", actor);
    });
    return ok();
  };
  A.deleteForm = function (id, actorId) {
    if (!CT.need("jobs", { actor: actorId || CT.meId() })) return fail("");
    CT.mut(function (S) { S.forms = S.forms.filter(function (f) { return f.id !== id; }); S.formEntries = S.formEntries.filter(function (e) { return e.formId !== id; }); });
    return ok();
  };

  /* ---------------- tasks ---------------- */
  A.saveTask = function (v, actorId) {
    var actor = actorId || CT.meId();
    if (!String(v.title || "").trim()) return fail("Give the task a title.", { field: "title" });
    if (!v.assignees || !v.assignees.length) return fail("Assign the task to at least one person.", { field: "assignees" });
    if (v.due && v.due < CT.today() && !v.id) return fail("The due date can't be in the past.", { field: "due" });
    CT.mut(function (S) {
      var t = v.id ? byId(S.tasks, v.id) : null;
      if (!t) { t = { id: CT.nid("tk"), status: "open", createdBy: actor, labels: [], recurring: "none" }; S.tasks.unshift(t); v.assignees.forEach(function (u) { if (u !== actor) CT.pushTo(u, "New task", v.title.trim() + (v.due ? " (due " + D.fmt(v.due, "MMM D") + ")" : ""), "task", "#/m/tasks"); }); }
      Object.assign(t, { title: v.title.trim(), desc: v.desc || "", assignees: v.assignees, due: v.due || null, recurring: v.recurring || "none", labels: v.labels || t.labels });
    });
    return ok();
  };
  A.toggleTask = function (id, uid) {
    var t = byId(CT.S().tasks, id);
    if (!t) return fail("This task no longer exists.");
    if (t.assignees.indexOf(uid) === -1 && !CT.isAdminUser(CT.user(uid))) return fail("This task isn't assigned to you.");
    CT.mut(function () { t.status = t.status === "done" ? "open" : "done"; t.doneBy = t.status === "done" ? uid : null; t.doneAt = t.status === "done" ? CT.now() : null; });
    return ok({ status: t.status });
  };
  A.deleteTask = function (id) {
    CT.mut(function (S) { S.tasks = S.tasks.filter(function (t) { return t.id !== id; }); });
    return ok();
  };
  /** Create a task assigned to the chosen people (used from the timesheets "Create task" action). */
  CT.taskFromTimesheets = function (uids) {
    if (!uids || !uids.length) { CT.err("Select at least one user first."); return; }
    CT.form({
      title: "Create task",
      size: "sm",
      fields: [
        { name: "title", label: "Task", required: true, value: "Review and submit your timesheet", maxlength: 80 },
        { name: "due", label: "Due date", type: "date", value: D.addDays(CT.today(), 1), min: CT.today() },
        { name: "desc", label: "Description", type: "textarea", rows: 2, value: "Open Time Clock > Timesheets and send it for approval." },
      ],
      intro: "Assigned to " + uids.map(CT.firstName).join(", ") + ".",
      submitLabel: "Create task",
      onSubmit: function (v) {
        var r = A.saveTask({ title: v.title, desc: v.desc, due: v.due, assignees: uids });
        if (!r.ok) return r.error;
        CT.toast("Task created for " + CT.plural(uids.length, "person") + ".");
        return true;
      },
    });
  };

  /* ---------------- updates ---------------- */
  A.postUpdate = function (v, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.can("manageAdmins", { actor: actor }) && !CT.isAdminUser(CT.user(actor))) return fail("Only admins can post updates.");
    if (!String(v.title || "").trim()) return fail("Add a title.", { field: "title" });
    if (!String(v.body || "").trim()) return fail("Write the update.", { field: "body" });
    var schedule = v.scheduled && v.scheduled > CT.now() ? v.scheduled : null;
    CT.mut(function (S) {
      S.updates.unshift({ id: CT.nid("up"), title: v.title.trim(), body: v.body.trim(), at: schedule || CT.now(), by: actor, pinned: !!v.pinned, readConfirm: !!v.readConfirm, readBy: [], scheduled: schedule });
      if (!schedule) S.users.forEach(function (u) { if (!u.archived && u.id !== actor) CT.out("push", u.id, "New update", v.title.trim(), "update"); });
      CT.audit("Posted update", v.title.trim(), schedule ? "Scheduled for " + schedule : "", actor);
    });
    return ok({ scheduled: !!schedule });
  };
  A.confirmUpdate = function (id, uid) {
    var u = byId(CT.S().updates, id);
    if (!u) return fail("This update no longer exists.");
    if (u.readBy.indexOf(uid) !== -1) return ok();
    CT.mut(function () { u.readBy.push(uid); });
    return ok();
  };
  A.deleteUpdate = function (id) { CT.mut(function (S) { S.updates = S.updates.filter(function (u) { return u.id !== id; }); }); return ok(); };

  /* ---------------- documents ---------------- */
  A.signDoc = function (id, uid, typed) {
    var d = byId(CT.S().docs, id);
    if (!d) return fail("This document no longer exists.");
    if (d.signed[uid]) return fail("You already signed this document.");
    var name = CT.userName(uid);
    if (String(typed || "").trim().toLowerCase() !== name.toLowerCase()) return fail("Type your full name (" + name + ") to sign.", { field: "name" });
    CT.mut(function () { d.signed[uid] = { at: CT.now(), name: name }; CT.audit("Signed document", d.name, "", uid); });
    return ok();
  };
  A.saveDoc = function (v, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.isAdminUser(CT.user(actor))) return fail("Only admins can add documents.");
    if (!String(v.name || "").trim()) return fail("Give the document a name.", { field: "name" });
    if (!String(v.body || "").trim()) return fail("Add the text people will sign.", { field: "body" });
    CT.mut(function (S) {
      var d = v.id ? byId(S.docs, v.id) : null;
      if (!d) { d = { id: CT.nid("doc"), kind: "esign", signed: {} }; S.docs.push(d); }
      Object.assign(d, { name: v.name.trim(), body: v.body.trim(), assigned: v.assigned || "sg_all" });
    });
    return ok();
  };

  /* ---------------- chat ---------------- */
  A.sendChat = function (chatId, uid, text) {
    var c = byId(CT.S().chats, chatId);
    if (!c || c.memberIds.indexOf(uid) === -1) return fail("You aren't in this chat.");
    var t = String(text || "").trim();
    if (!t) return fail("Type a message first.");
    if (t.length > 1000) return fail("Messages can be up to 1,000 characters.");
    CT.mut(function () {
      c.messages.push({ id: CT.nid("m"), at: CT.now(), from: uid, text: t });
      c.memberIds.forEach(function (m) { if (m !== uid) CT.out("push", m, CT.userName(uid), t.slice(0, 80), "chat"); });
    });
    return ok();
  };
  A.startChat = function (uid, memberIds, name) {
    var ids = [uid].concat(memberIds.filter(function (m) { return m !== uid; }));
    if (ids.length < 2) return fail("Choose at least one person.");
    if (ids.length === 2) {
      var ex = CT.S().chats.filter(function (c) { return c.kind === "dm" && c.memberIds.length === 2 && c.memberIds.indexOf(ids[1]) !== -1 && c.memberIds.indexOf(uid) !== -1; })[0];
      if (ex) return ok({ chat: ex });
    }
    if (ids.length > 2 && !String(name || "").trim()) return fail("Name the group chat.", { field: "name" });
    var chat = { id: CT.nid("ch"), name: ids.length > 2 ? name.trim() : "", kind: ids.length > 2 ? "group" : "dm", memberIds: ids, messages: [] };
    CT.mut(function (S) { S.chats.unshift(chat); });
    return ok({ chat: chat });
  };

  /* ---------------- automations ---------------- */
  A.saveAutomation = function (v, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.gate("automations")) return fail("");
    if (!CT.isAdminUser(CT.user(actor))) return fail("Only admins can manage automations.");
    if (!String(v.name || "").trim()) return fail("Name the automation.", { field: "name" });
    if (!String(v.message || "").trim()) return fail("Write the message to send.", { field: "message" });
    CT.mut(function (S) {
      var a = v.id ? byId(S.automations, v.id) : null;
      if (!a) { a = { id: CT.nid("au"), runs: 0, active: true, target: "admins" }; S.automations.push(a); }
      Object.assign(a, { name: v.name.trim(), trigger: v.trigger, condition: v.condition || "", action: v.action, message: v.message.trim() });
    });
    return ok();
  };
})();
