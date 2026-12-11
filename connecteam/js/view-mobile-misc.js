/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: mobile Chat, Forms, Tasks, Updates, Documents and the admin tools (who's working, requests, approvals).
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var A = CT.act;
  var M = CT.mobile;

  /* ---------------- Chat ---------------- */
  M.chat = function (route) {
    var me = CT.me();
    var S = CT.S();
    var id = route.parts[2];
    if (id === "ta") {
      var msgs = S.taMessages.filter(function (t) { return t.toUserId === me.id; }).slice().reverse();
      CT.after.push(function () { var any = S.taMessages.some(function (t) { return t.toUserId === me.id && !t.read; }); if (any) CT.mut(function (st) { st.taMessages.forEach(function (t) { if (t.toUserId === me.id) t.read = true; }); }, { silent: true }); });
      return h`${M.head("Time Assistant", { back: "#/m/chat" })}<div class="ct-m-pad ct-m-conv" data-testid="m-ta">${msgs.length ? msgs.map(function (t) { return h`<div class="ct-m-bubble is-them"><small>Time Assistant \u00b7 ${D.fmt(t.at, "MMM D, h:mm A")}</small><p>${t.text}</p></div>`; }) : CT.empty("message", "No messages", "Reminders and timesheet notes show up here.")}</div>`;
    }
    if (id) {
      var c = S.chats.filter(function (x) { return x.id === id && x.memberIds.indexOf(me.id) !== -1; })[0];
      if (!c) return h`${M.head("Chat", { back: "#/m/chat" })}<div class="ct-m-pad">${CT.empty("message", "Chat not found", "This chat was removed.")}</div>`;
      return h`${M.head(CT.chatTitle(c, me.id), { back: "#/m/chat" })}<div class="ct-m-conv-wrap"><div class="ct-m-pad ct-m-conv" data-testid="m-conv">${c.messages.length ? c.messages.map(function (m) {
        var mine = m.from === me.id;
        return h`<div class="ct-m-bubble ${mine ? "is-me" : "is-them"}"><small>${mine ? "You" : CT.userName(m.from)} \u00b7 ${D.fmt(m.at, "MMM D, h:mm A")}</small><p>${m.text}</p></div>`;
      }) : h`<p class="ct-m-muted ct-m-center">No messages yet. Say hi!</p>`}</div>
        <div class="ct-m-compose"><input class="ts-input" data-fk="m-compose" data-enter="mSend" data-cid="${c.id}" placeholder="Type a message" maxlength="1000" aria-label="Message"><button type="button" class="ct-m-send" data-a="mSend" data-cid="${c.id}" aria-label="Send message">${CT.i("send", 18)}</button></div></div>`;
    }
    var ta = S.taMessages.filter(function (t) { return t.toUserId === me.id; });
    var chats = CT.chatsFor(me.id).slice().sort(function (a, b) { var la = a.messages[a.messages.length - 1]; var lb = b.messages[b.messages.length - 1]; return (la ? la.at : "") < (lb ? lb.at : "") ? 1 : -1; });
    return h`${M.head("Chat", { right: h`<button type="button" class="ct-ib" data-a="mNewChat" aria-label="New chat">${CT.i("plus", 20)}</button>` })}<div class="ct-m-pad"><ul class="ct-m-list" data-testid="m-chats"><li><a href="#/m/chat/ta"><span class="ct-m-ava is-ta">${CT.i("sparkle", 18)}</span><span class="ct-m-list-t"><strong>Time Assistant</strong><small>${ta[0] ? ta[0].text.slice(0, 60) : "No messages"}</small></span>${ta.some(function (t) { return !t.read; }) ? h`<span class="ct-m-badge is-inline">${ta.filter(function (t) { return !t.read; }).length}</span>` : ""}</a></li>${chats.map(function (c) {
      var last = c.messages[c.messages.length - 1];
      return h`<li><a href="#/m/chat/${c.id}"><span class="ct-m-ava">${CT.initials(CT.chatTitle(c, me.id))}</span><span class="ct-m-list-t"><strong>${CT.chatTitle(c, me.id)}</strong><small>${last ? (last.from === me.id ? "You: " : "") + last.text.slice(0, 60) : "No messages yet"}</small></span></a></li>`;
    })}</ul></div>`;
  };
  CT.on("mSend", function (el) {
    var cid = el.getAttribute("data-cid");
    var input = document.querySelector('[data-fk="m-compose"]');
    if (!input) return;
    var r = A.sendChat(cid, CT.meId(), input.value);
    if (!r.ok) { CT.err(r.error); return; }
    input.value = "";
    CT.after.push(function () { var c = document.querySelector(".ct-m-conv"); if (c) c.scrollTop = c.scrollHeight; var i2 = document.querySelector('[data-fk="m-compose"]'); if (i2) i2.focus(); });
  });
  CT.on("mNewChat", function () {
    var me = CT.meId();
    var users = CT.activeUsers().filter(function (u) { return u.id !== me; });
    CT.form({ title: "New chat", size: "sm", fields: [{ name: "members", label: "People", type: "multi", required: true, options: users.map(function (u) { return { value: u.id, label: u.name }; }) }, { name: "name", label: "Group name (for 3 or more people)", maxlength: 40 }], submitLabel: "Start chat", onSubmit: function (v) {
      var r = A.startChat(me, v.members, v.name);
      if (!r.ok) return r.field ? (function () { var o = {}; o[r.field] = r.error; return o; })() : r.error;
      CT.go("m/chat/" + r.chat.id);
      return true;
    } });
  });

  /* ---------------- Forms ---------------- */
  function questionFields(f) {
    return f.fields.map(function (q) {
      var b = { name: q.id, label: q.label, required: q.required };
      if (q.type === "dropdown") return Object.assign(b, { type: "select", options: [{ value: "", label: "Select\u2026" }].concat((q.options || []).map(function (o) { return { value: o, label: o }; })) });
      if (q.type === "number") return Object.assign(b, { type: "number", step: "any", inputmode: "decimal" });
      if (q.type === "image") return Object.assign(b, { type: "checkbox", label: q.label + ": attach a photo", required: false });
      if (q.type === "checkbox") return Object.assign(b, { type: "checkbox", required: false });
      return Object.assign(b, { type: "text", maxlength: 300 });
    });
  }
  CT.fillForm = function (formId, uid, onDone) {
    var f = CT.S().forms.filter(function (x) { return x.id === formId; })[0];
    if (!f) return;
    CT.form({ title: f.name, size: "sm", fields: questionFields(f), submitLabel: "Submit", onSubmit: function (v) {
      var ans = {};
      f.fields.forEach(function (q) { ans[q.id] = q.type === "image" ? (v[q.id] ? CT.photoStub(uid, f.name) : "") : q.type === "checkbox" ? (v[q.id] ? "Yes" : "No") : v[q.id]; });
      var r = A.submitForm(formId, uid, ans);
      if (!r.ok) return r.fieldErrors || r.error;
      CT.toast("Form submitted.");
      if (onDone) onDone();
      return true;
    } });
  };
  M.forms = function () {
    var me = CT.me();
    var S = CT.S();
    var forms = CT.formsFor(me.id);
    var mine = S.formEntries.filter(function (e) { return e.userId === me.id; });
    return h`${M.head("Forms", { back: "#/m/more" })}<div class="ct-m-pad" data-testid="m-forms"><ul class="ct-m-list">${forms.length ? forms.map(function (f) { return h`<li><button type="button" class="ct-m-rowbtn" data-a="mFillForm" data-id="${f.id}">${CT.i("clipboard", 20)}<span class="ct-m-list-t"><strong>${f.name}</strong><small>${f.fields.length} questions</small></span>${CT.i("chevR", 16)}</button></li>`; }) : h`<li class="ct-m-muted">No forms assigned to you.</li>`}</ul>
      <h3 class="ct-m-h3">My submissions</h3>${mine.length ? mine.map(function (e) { var f = S.forms.filter(function (x) { return x.id === e.formId; })[0]; return h`<article class="ct-m-card"><strong>${f ? f.name : "Form"}</strong><small class="ct-m-muted">${D.fmt(e.at, "MMM D, h:mm A")}</small>${f ? f.fields.map(function (q) { var a = e.answers[q.id]; return a == null || a === "" ? "" : h`<p><b>${q.label}</b> ${q.type === "image" ? h`<img class="ct-m-thumb" alt="Attached photo" src="${a}">` : String(a)}</p>`; }) : ""}</article>`; }) : h`<p class="ct-m-muted">You haven't submitted any forms.</p>`}</div>`;
  };
  CT.on("mFillForm", function (el) { CT.fillForm(el.getAttribute("data-id"), CT.meId()); });

  /* ---------------- Tasks ---------------- */
  M.tasks = function () {
    var me = CT.me();
    var tab = CT.V.mTaskTab || "open";
    var all = CT.tasksFor(me.id);
    var list = all.filter(function (t) { return tab === "open" ? t.status !== "done" : t.status === "done"; }).sort(function (a, b) { return (a.due || "9") < (b.due || "9") ? -1 : 1; });
    return h`${M.head("Tasks", { back: "#/m/more" })}<div class="ct-m-pad" data-testid="m-tasks"><div class="ct-m-seg" role="tablist">${[["open", "To do"], ["done", "Done"]].map(function (t) { return h`<button type="button" role="tab" class="${tab === t[0] ? "is-active" : ""}" aria-selected="${tab === t[0]}" data-a="mTaskTab" data-tab="${t[0]}">${t[1]}</button>`; })}</div>
      ${list.length ? list.map(function (t) {
        var late = t.status !== "done" && t.due && t.due < CT.today();
        return h`<article class="ct-m-card ct-m-task ${t.status === "done" ? "is-done" : ""}"><label class="ct-m-taskchk"><input type="checkbox" data-c="mToggleTask" data-id="${t.id}" ${TS.raw(t.status === "done" ? "checked" : "")} aria-label="Mark ${t.title} as ${t.status === "done" ? "not done" : "done"}"><span><strong>${t.title}</strong>${t.desc ? h`<small>${t.desc}</small>` : ""}<small class="${late ? "ct-m-reason" : "ct-m-muted"}">${t.due ? (late ? "Overdue \u00b7 " : "Due ") + D.fmt(t.due, "ddd, MMM D") : "No due date"}${t.recurring !== "none" ? " \u00b7 repeats " + t.recurring : ""}</small></span></label></article>`;
      }) : CT.empty("check", tab === "open" ? "All caught up" : "Nothing done yet", tab === "open" ? "No open tasks assigned to you." : "Completed tasks show up here.")}</div>`;
  };
  CT.on("mTaskTab", function (el) { CT.V.mTaskTab = el.getAttribute("data-tab"); CT.scheduleRender(); });
  CT.onChange("mToggleTask", function (el) { var r = A.toggleTask(el.getAttribute("data-id"), CT.meId()); if (!r.ok) CT.err(r.error); else CT.toast(r.status === "done" ? "Task completed." : "Task reopened."); CT.scheduleRender(); });

  /* ---------------- Updates ---------------- */
  M.updates = function (route) {
    var me = CT.me();
    var S = CT.S();
    var id = route.parts[2];
    if (id) {
      var u = S.updates.filter(function (x) { return x.id === id; })[0];
      if (!u) return h`${M.head("Update", { back: "#/m/updates" })}<div class="ct-m-pad">${CT.empty("flag", "Update not found", "")}</div>`;
      var read = u.readBy.indexOf(me.id) !== -1;
      return h`${M.head("Update", { back: "#/m/updates" })}<div class="ct-m-pad" data-testid="m-update"><article class="ct-m-card"><h2>${u.title}</h2><small class="ct-m-muted">${CT.userName(u.by)} \u00b7 ${D.fmt(u.at, "MMM D, h:mm A")}</small><p class="ct-m-body">${u.body}</p>${u.readConfirm ? (read ? h`<span class="ct-pill ct-pill-green">${CT.i("checkCircle", 13)} You confirmed you read this</span>` : h`<button type="button" class="ct-m-cta" data-a="mReadUpdate" data-id="${u.id}">I've read this</button>`) : ""}</article></div>`;
    }
    var list = S.updates.filter(function (x) { return !x.scheduled || x.scheduled <= CT.now(); }).sort(function (a, b) { return a.pinned !== b.pinned ? (a.pinned ? -1 : 1) : a.at < b.at ? 1 : -1; });
    return h`${M.head("Updates", { back: "#/m/more" })}<div class="ct-m-pad" data-testid="m-updates">${list.length ? list.map(function (u) { var read = u.readBy.indexOf(me.id) !== -1; return h`<a class="ct-m-card ct-m-upd2" href="#/m/updates/${u.id}"><strong>${u.pinned ? CT.i("flag", 13) + " " : ""}${u.title}</strong><p>${u.body.slice(0, 110)}${u.body.length > 110 ? "\u2026" : ""}</p><small class="ct-m-muted">${CT.userName(u.by)} \u00b7 ${D.fmt(u.at, "MMM D")}${u.readConfirm && !read ? " \u00b7 Needs your confirmation" : ""}</small></a>`; }) : CT.empty("flag", "No updates", "")}</div>`;
  };
  CT.on("mReadUpdate", function (el) { var r = A.confirmUpdate(el.getAttribute("data-id"), CT.meId()); if (!r.ok) CT.err(r.error); else CT.toast("Thanks, your confirmation was recorded."); });

  /* ---------------- Documents ---------------- */
  CT.signDocForm = function (docId, uid) {
    var d = CT.S().docs.filter(function (x) { return x.id === docId; })[0];
    CT.form({ title: d.name, size: "sm", intro: d.body, fields: [{ name: "name", label: "Type your full name to sign (" + CT.userName(uid) + ")", required: true, autofocus: true }], submitLabel: "Sign document", onSubmit: function (v) {
      var r = A.signDoc(docId, uid, v.name);
      if (!r.ok) return { name: r.error };
      CT.toast("Document signed.");
      return true;
    } });
  };
  M.docs = function () {
    var me = CT.me();
    var docs = CT.docsFor(me.id);
    return h`${M.head("Documents", { back: "#/m/more" })}<div class="ct-m-pad" data-testid="m-docs">${docs.length ? docs.map(function (d) { var s = d.signed[me.id]; return h`<article class="ct-m-card"><div class="ct-m-reqh"><strong>${d.name}</strong>${s ? h`<span class="ct-pill ct-pill-green">Signed</span>` : h`<span class="ct-pill ct-pill-amber">Needs signature</span>`}</div><p class="ct-m-muted">${d.body.slice(0, 120)}${d.body.length > 120 ? "\u2026" : ""}</p>${s ? h`<small class="ct-m-muted">Signed ${D.fmt(s.at, "MMM D, YYYY")}</small>` : h`<button type="button" class="ct-m-chipbtn is-primary" data-a="mSignDoc" data-id="${d.id}">Review and sign</button>`}</article>`; }) : CT.empty("file", "No documents", "Documents assigned to you show up here.")}</div>`;
  };
  CT.on("mSignDoc", function (el) { CT.signDocForm(el.getAttribute("data-id"), CT.meId()); });

  /* ---------------- Admin tools on mobile ---------------- */
  M.admin = function () {
    var me = CT.me();
    if (!CT.isAdminUser(me)) return h`${M.head("Manage", { back: "#/m/more" })}<div class="ct-m-pad">${CT.empty("lock", "Admins only", "You don't have access to these tools.")}</div>`;
    var S = CT.S();
    var today = CT.today();
    var tab = CT.V.mAdminTab || "working";
    var clocks = CT.clocks().filter(function (c) { return CT.can("view", { clockId: c.id }); });
    var people = [];
    clocks.forEach(function (c) { CT.visibleUsers(c.id).forEach(function (u) { if (people.every(function (p) { return p.u.id !== u.id; })) people.push({ u: u, c: c }); }); });
    var pend = S.requests.filter(function (r) { return r.status === "pending" && CT.can("approveRequests", { clockId: r.clockId, target: r.userId }); });
    var toPend = S.toRequests.filter(function (r) { return r.status === "pending" && CT.can("timeOffApprove", { target: r.userId }); });
    var tabs = [["working", "Who's working"], ["req", "Requests (" + (pend.length + toPend.length) + ")"], ["ts", "Timesheets"]];
    var body;
    if (tab === "working") {
      body = h`<div data-testid="m-working">${people.map(function (p) {
        var st = C.status(p.u.id, today);
        return h`<article class="ct-m-card ct-m-person"><span>${CT.avatar(p.u, 36)}</span><div class="ct-m-person-t"><strong>${p.u.name}</strong><small>${st.running ? CT.jobName(st.running.jobId, st.running.subJobId) + " \u00b7 since " + D.fmtTime(st.running.start) : st.label}</small></div><span class="ct-pill ${st.tone === "green" ? "ct-pill-green" : st.tone === "purple" ? "ct-pill-purple" : ""}">${st.onBreak ? "On break" : st.running ? "Clocked in" : st.key === "clockedOut" ? "Clocked out" : st.key === "timeOff" ? "Time off" : "Not in"}</span></article>`;
      })}</div>`;
    } else if (tab === "req") {
      body = h`<div data-testid="m-admin-req">${pend.length + toPend.length === 0 ? CT.empty("inbox", "No pending requests", "You're all caught up.") : ""}${pend.map(function (r) { return h`<article class="ct-m-card"><div class="ct-m-reqh"><strong>${CT.userName(r.userId)}</strong><span class="ct-pill ct-pill-amber">Time clock</span></div><p>${CT.requestSummary(r)}</p>${r.note ? h`<small class="ct-m-muted">${r.note}</small>` : ""}<div class="ct-m-btnrow"><button type="button" class="ct-m-chipbtn is-primary" data-a="mDecideReq" data-id="${r.id}" data-approve="1">Approve</button><button type="button" class="ct-m-chipbtn" data-a="mDecideReq" data-id="${r.id}" data-approve="0">Decline</button></div></article>`; })}
        ${toPend.map(function (r) { var pol = CT.policy(r.policyId); return h`<article class="ct-m-card"><div class="ct-m-reqh"><strong>${CT.userName(r.userId)}</strong><span class="ct-pill ct-pill-amber">Time off</span></div><p>${pol.name}: ${D.fmt(r.from, "MMM D")}${r.to !== r.from ? " \u2013 " + D.fmt(r.to, "MMM D") : ""} \u00b7 ${CT.fmtAmount(C.toAmount(r, r.userId), pol.unit)}</p>${r.note ? h`<small class="ct-m-muted">${r.note}</small>` : ""}<div class="ct-m-btnrow"><button type="button" class="ct-m-chipbtn is-primary" data-a="mDecideTo" data-id="${r.id}" data-approve="1">Approve</button><button type="button" class="ct-m-chipbtn" data-a="mDecideTo" data-id="${r.id}" data-approve="0">Decline</button></div></article>`; })}</div>`;
    } else {
      body = h`<div data-testid="m-admin-ts">${clocks.map(function (c) {
        var p = C.period(c.id, CT.V.mAdminPeriod || D.addDays(C.period(c.id, today).start, -1));
        return h`<h3 class="ct-m-h3">${c.name} \u00b7 ${C.periodLabel(p)}</h3>${CT.visibleUsers(c.id).map(function (u) {
          var a = C.approval(u.id, p.start);
          var t = C.timesheet(u.id, p.start, p.end).totals;
          return h`<article class="ct-m-card ct-m-person"><span>${CT.avatar(u, 36)}</span><div class="ct-m-person-t"><strong>${u.name}</strong><small>${CT.hrs(t.paidMin, "hm")} h \u00b7 ${a.approvedAt ? "Approved" : a.submittedAt ? "Submitted" : "Not submitted"}</small></div>${a.approvedAt ? h`<span class="ct-pill ct-pill-green">Approved</span>` : h`<button type="button" class="ct-m-chipbtn is-primary" data-a="mApproveTs" data-uid="${u.id}" data-start="${p.start}">Approve</button>`}</article>`;
        })}`;
      })}</div>`;
    }
    return h`${M.head("Manage", { back: "#/m/more" })}<div class="ct-m-pad"><div class="ct-m-seg ct-m-seg3" role="tablist">${tabs.map(function (t) { return h`<button type="button" role="tab" class="${tab === t[0] ? "is-active" : ""}" aria-selected="${tab === t[0]}" data-a="mAdminTab" data-tab="${t[0]}">${t[1]}</button>`; })}</div>${body}</div>`;
  };
  CT.on("mAdminTab", function (el) { CT.V.mAdminTab = el.getAttribute("data-tab"); CT.scheduleRender(); });
  CT.on("mDecideReq", function (el) {
    var id = el.getAttribute("data-id");
    if (el.getAttribute("data-approve") === "1") { var r = A.decide(id, true, {}); if (!r.ok) CT.err(r.error); else CT.toast("Request approved."); return; }
    CT.form({ title: "Decline request", size: "sm", fields: [{ name: "reason", label: "Reason", type: "textarea", required: true, rows: 2 }], submitLabel: "Decline", danger: true, onSubmit: function (v) { var r = A.decide(id, false, { reason: v.reason }); if (!r.ok) return r.error; CT.toast("Request declined."); return true; } });
  });
  CT.on("mDecideTo", function (el) {
    var id = el.getAttribute("data-id");
    if (el.getAttribute("data-approve") === "1") { var r = A.decideTimeOff(id, true); if (!r.ok) { if (r.error) CT.err(r.error); } else CT.toast("Time off approved."); return; }
    CT.form({ title: "Decline time off", size: "sm", fields: [{ name: "reason", label: "Reason", type: "textarea", required: true, rows: 2 }], submitLabel: "Decline", danger: true, onSubmit: function (v) { var r = A.decideTimeOff(id, false, { reason: v.reason }); if (!r.ok) return r.error; CT.toast("Time off declined."); return true; } });
  });
  CT.on("mApproveTs", function (el) {
    var r = A.approve(el.getAttribute("data-uid"), el.getAttribute("data-start"), {});
    if (!r.ok) { if (r.error) CT.err(r.error); return; }
    CT.toast("Timesheet approved.");
  });
})();
