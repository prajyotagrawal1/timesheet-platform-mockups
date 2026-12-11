/*
 * Clockify mock-up: APPROVALS (Timesheet | Expenses; Pending | Unsubmitted | Archive) and the request detail.
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var A = CK.api;
  var E = CK.eng;
  var h = CK.h;

  var STATE_LABEL = { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected", WITHDRAWN_SUBMISSION: "Withdrawn", WITHDRAWN_APPROVAL: "Withdrawn" };
  var STATE_TONE = { PENDING: "amber", APPROVED: "green", REJECTED: "red", WITHDRAWN_SUBMISSION: "gray", WITHDRAWN_APPROVAL: "gray" };

  function st() {
    var u = CK.runtime.ui;
    if (!u.appr) u.appr = { kind: "TIMESHEET", sub: "pending", sel: [], unsel: [], q: "" };
    return u.appr;
  }
  function stats(req) {
    var me = CK.me();
    if (req.kind === "EXPENSE") {
      var xs = expensesOf(req);
      return { sec: 0, billSec: 0, amount: TS.sum(xs, function (x) { return x.amount; }), qty: TS.sum(xs, function (x) { return x.quantity || 0; }), count: xs.length };
    }
    var rows = E.decorate(A.requestEntries(req), CK.S().ws.settings.rounding, me);
    var t = E.totals(rows);
    return { sec: t.sec, billSec: t.billSec, amount: t.amounts, count: rows.length };
  }
  function expensesOf(req) {
    return CK.S().expenses.filter(function (x) { return x.userId === req.userId && x.date >= req.start && x.date <= req.end; });
  }
  function visibleReqs() {
    var me = CK.me();
    var admin = CK.perm.isAdmin(me);
    return CK.S().approvals.filter(function (r) {
      if (admin) return true;
      if (A.canApprove(me, Object.assign({}, r, { state: "PENDING" }))) return true;
      return r.userId === me.id;
    });
  }
  function periodText(r) {
    return F.weekRange(r.start, D.diffDays(r.start, r.end) + 1);
  }

  /* ---------------- actions (reminders) ---------------- */
  A.remindApprove = function (reqIds) {
    var me = CK.me();
    if (!CK.perm.isAdmin(me) && !CK.perm.isTM(me)) return A.fail("Only admins and managers can send reminders.");
    var n = 0;
    reqIds.forEach(function (id) {
      var r = TS.byId(CK.S().approvals, id);
      if (!r || r.state !== "PENDING") return;
      var apps = A.approversOf(r.userId, r.kind).filter(function (u) { return !CK.perm.isAdmin(u) || CK.perm.isAdmin(me) && false; });
      if (!apps.length) apps = A.approversOf(r.userId, r.kind);
      apps.forEach(function (u) {
        CK.notify(u.id, "Reminder: " + CK.userName(r.userId) + "'s " + (r.kind === "EXPENSE" ? "expenses" : "timesheet") + " for " + periodText(r) + " is waiting for your approval", "/approvals", "approval");
        CK.email(u.email, "Reminder: approval pending", CK.userName(r.userId) + "'s request for " + periodText(r) + " is still pending.", "reminder");
        n += 1;
      });
    });
    CK.audit("Approvals", "Sent approval reminders", String(n) + " recipients");
    CK.persist();
    return A.ok(n);
  };
  A.remindSubmit = function (items) {
    var me = CK.me();
    if (!CK.perm.isAdmin(me) && !CK.perm.isTM(me)) return A.fail("Only admins and managers can send reminders.");
    items.forEach(function (it) {
      var u = CK.user(it.userId);
      if (!u) return;
      CK.notify(u.id, "Please submit your " + (it.kind === "EXPENSE" ? "expenses" : "timesheet") + " for " + F.weekRange(it.start, D.diffDays(it.start, it.end) + 1), "/timesheet?week=" + it.start, "approval");
      CK.email(u.email, "Please submit your timesheet", "Your " + F.weekRange(it.start, D.diffDays(it.start, it.end) + 1) + " period has not been submitted.", "reminder");
    });
    CK.audit("Approvals", "Sent submit reminders", String(items.length) + " members");
    CK.persist();
    return A.ok(items.length);
  };

  /* ---------------- list view ---------------- */
  function tabsHtml(s) {
    var kinds = [["TIMESHEET", "Timesheet"], ["EXPENSE", "Expenses"]];
    var subs = [["pending", "Pending"], ["unsubmitted", "Unsubmitted"], ["archive", "Archive"]];
    return h`<div class="ck-tabs">${kinds.map(function (k) { return h`<button class="ts-tab ${s.kind === k[0] ? "is-active" : ""}" data-act="ap-kind" data-v="${k[0]}" role="tab" aria-selected="${s.kind === k[0]}">${k[1]}</button>`; })}</div>
      <div class="ck-subtabs" role="tablist">${subs.map(function (k) { return h`<button class="ck-subtab ${s.sub === k[0] ? "is-on" : ""}" data-act="ap-sub" data-v="${k[0]}" role="tab" aria-selected="${s.sub === k[0]}">${k[1]}</button>`; })}</div>`;
  }
  function listView() {
    var me = CK.me();
    var s = st();
    if (!CK.plan.has("approval")) return U.upsellPage("approval", "Approve timesheets and expenses, lock approved time and keep a history of every decision.");
    if (!CK.perm.isAdmin(me) && !CK.perm.isTM(me) && !CK.perm.isPM(me)) return U.noAccess("Only admins, team managers and project managers can open Approvals.");
    if (s.kind === "EXPENSE" && !CK.plan.has("expenses")) return h`${U.pageHead("Approvals")}${tabsHtml(s)}${U.upsellPage("expenses", "Track and approve expenses on the Pro plan.")}`;
    var body = s.sub === "pending" ? pendingTab(me, s) : s.sub === "unsubmitted" ? unsubmittedTab(me, s) : archiveTab(me, s);
    var enabled = A.approvalEnabled();
    return h`${U.pageHead("Approvals")}${enabled ? "" : h`<div class="ck-banner ck-banner-warn">${CK.icon("info", 16)}<span>Approval is turned off for this workspace. Existing requests are shown below. An admin can turn it on in Workspace settings > General.</span></div>`}${tabsHtml(s)}${body}`;
  }
  CK.act["ap-kind"] = function (el) { var s = st(); s.kind = el.getAttribute("data-v"); s.sel = []; s.unsel = []; CK.refresh(); };
  CK.act["ap-sub"] = function (el) { var s = st(); s.sub = el.getAttribute("data-v"); s.sel = []; s.unsel = []; CK.refresh(); };

  function pendingTab(me, s) {
    var seeRates = CK.perm.canSeeRates(me);
    var list = visibleReqs().filter(function (r) { return r.state === "PENDING" && (r.kind || "TIMESHEET") === s.kind; });
    list = CK.sortRows(list, "submittedAt", "desc", function (r) { return r.submittedAt; });
    var approvable = list.filter(function (r) { return A.canApprove(me, r); });
    var sel = s.sel.filter(function (id) { return list.some(function (r) { return r.id === id; }); });
    var exp = s.kind === "EXPENSE";
    return h`<div class="ck-card"><div class="ck-filters"><input class="ck-input ck-sm" type="search" placeholder="Search by name" aria-label="Search by name" value="${s.q}" data-inp="ap-q" data-fk="ap-q"><div class="ck-grow"></div>
      ${CK.perm.isAdmin(me) || CK.perm.isTM(me) ? h`<button class="ck-btn" data-act="ap-remind" ${list.length ? "" : "disabled"}>REMIND TO APPROVE</button>` : ""}
      <button class="ck-btn" data-act="ap-reject" ${sel.length ? "" : "disabled"}>REJECT</button><button class="ck-btn" data-act="ap-approve" ${sel.length ? "" : "disabled"}>APPROVE</button><button class="ck-btn ck-btn-primary" data-act="ap-approve-all" ${approvable.length ? "" : "disabled"}>APPROVE ALL</button></div>
      <table class="ck-table"><thead><tr><th class="ck-chkcol"><input type="checkbox" data-act="ap-all" aria-label="Select all requests" ${list.length && sel.length === list.length ? "checked" : ""}></th><th>USER</th><th>PERIOD</th>${exp ? h`<th class="ck-num">QUANTITY</th><th class="ck-num">AMOUNT</th>` : h`<th>TRACKED</th><th>BILLABLE</th>${seeRates ? h`<th>AMOUNT</th>` : ""}`}<th>SUBMITTED</th><th>STATUS</th><th></th></tr></thead><tbody>
      ${list.filter(function (r) { return !s.q || CK.userName(r.userId).toLowerCase().indexOf(s.q.toLowerCase()) !== -1; }).map(function (r) {
        var t = stats(r);
        return h`<tr class="${sel.indexOf(r.id) !== -1 ? "is-sel" : ""}"><td class="ck-chkcol"><input type="checkbox" data-act="ap-sel" data-id="${r.id}" aria-label="Select ${CK.userName(r.userId)}" ${sel.indexOf(r.id) !== -1 ? "checked" : ""} ${A.canApprove(me, r) ? "" : "disabled"}></td>
          <td><a class="ck-projname" href="#/approvals/${r.id}"><span class="ck-row">${U.avatar(CK.user(r.userId), 26)} ${CK.userName(r.userId)}</span></a></td><td>${periodText(r)}</td>
          ${exp ? h`<td class="ck-num">${t.qty || "-"}</td><td class="ck-num">${F.amount(t.amount)}</td>` : h`<td>${F.dur(t.sec)}</td><td>${F.dur(t.billSec)}</td>${seeRates ? h`<td>${E.money(t.amount, "0.00 " + CK.S().ws.currency)}</td>` : ""}`}
          <td>${D.fmt(D.date(r.submittedAt), "MMM D")}, ${F.time(r.submittedAt)}${r.changes ? h` <span class="ck-muted ck-small">(changed ${r.changes}x)</span>` : ""}</td><td>${U.badge("Pending", "amber")}${(r.level || 1) > 1 ? h` <span class="ck-muted ck-small">level ${r.level}</span>` : ""}</td>
          <td class="ck-right"><a class="ck-btn ck-btn-ghost" href="#/approvals/${r.id}">VIEW</a></td></tr>`;
      })}
      ${list.length ? "" : h`<tr><td colspan="9">${U.empty("list", "Nothing to approve", "Submitted " + (exp ? "expenses" : "timesheets") + " from your team show up here.")}</td></tr>`}</tbody></table></div>`;
  }
  CK.inp["ap-q"] = function (el) { st().q = el.value; CK.refreshSoon(); };
  CK.act["ap-all"] = function (el) {
    var me = CK.me();
    var s = st();
    s.sel = el.checked ? visibleReqs().filter(function (r) { return r.state === "PENDING" && (r.kind || "TIMESHEET") === s.kind && A.canApprove(me, r); }).map(function (r) { return r.id; }) : [];
    CK.refresh();
  };
  CK.act["ap-sel"] = function (el) {
    var s = st();
    var id = el.getAttribute("data-id");
    var i = s.sel.indexOf(id);
    if (el.checked && i === -1) s.sel.push(id);
    if (!el.checked && i !== -1) s.sel.splice(i, 1);
    CK.refresh();
  };
  function approveIds(ids) {
    var me = CK.me();
    var ok = 0;
    var err = "";
    ids.forEach(function (id) {
      var r = A.approve(me, id);
      if (r.ok) ok += 1; else err = r.error;
    });
    if (ok) U.toast(ok + " request(s) approved");
    if (err) U.error(err);
    st().sel = [];
    CK.refresh();
  }
  CK.act["ap-approve"] = function () { approveIds(st().sel.slice()); };
  CK.act["ap-approve-all"] = function () {
    var me = CK.me();
    var s = st();
    var ids = visibleReqs().filter(function (r) { return r.state === "PENDING" && (r.kind || "TIMESHEET") === s.kind && A.canApprove(me, r); }).map(function (r) { return r.id; });
    U.confirm("Approve all " + ids.length + " pending request(s)? The entries are locked once approved.", "Approve all", "APPROVE ALL").then(function (y) { if (y) approveIds(ids); });
  };
  function rejectModal(ids, after) {
    U.modal({ title: "Reject " + (ids.length > 1 ? ids.length + " requests" : "request"), size: "sm", body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="rj-n">Note for the submitter <span class="ck-req">*</span></label><textarea id="rj-n" class="ck-input" name="note" rows="3" maxlength="1000" placeholder="What needs to change?" autofocus></textarea></div><div class="ts-error" data-err></div></div>`, actions: [{ label: "CANCEL" }, { label: "REJECT", primary: true, id: "confirm-reject", onClick: function (hd, v) {
      var me = CK.me();
      for (var i = 0; i < ids.length; i++) {
        var r = A.reject(me, ids[i], v.note);
        if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
      }
      U.toast(ids.length + " request(s) rejected");
      st().sel = [];
      if (after) after(); else CK.refresh();
    } }] });
  }
  CK.act["ap-reject"] = function () { rejectModal(st().sel.slice()); };
  CK.act["ap-remind"] = function () {
    var s = st();
    var ids = visibleReqs().filter(function (r) { return r.state === "PENDING" && (r.kind || "TIMESHEET") === s.kind; }).map(function (r) { return r.id; });
    var r = A.remindApprove(ids);
    if (U.check(r, "Reminder sent to " + (r.data || 0) + " approver(s)")) CK.refresh();
  };

  function unsubmittedTab(me, s) {
    var visible = CK.perm.visibleUserIds(me);
    var items = A.unsubmitted(s.kind).filter(function (it) { return visible.indexOf(it.userId) !== -1 && it.userId !== "__x"; });
    var key = function (it) { return it.userId + "|" + it.start; };
    var sel = s.unsel.filter(function (k) { return items.some(function (it) { return key(it) === k; }); });
    var canSubmit = CK.plan.has("bulkSubmit");
    return h`<div class="ck-card"><div class="ck-filters"><div class="ck-grow"></div><button class="ck-btn" data-act="ap-remind-sub" ${items.length ? "" : "disabled"}>REMIND TO SUBMIT</button><button class="ck-btn ck-btn-primary" data-act="ap-submit-sel" ${sel.length ? "" : "disabled"}>SUBMIT${canSubmit ? "" : " (PRO)"}</button></div>
      <table class="ck-table"><thead><tr><th class="ck-chkcol"><input type="checkbox" data-act="ap-uall" aria-label="Select all" ${items.length && sel.length === items.length ? "checked" : ""}></th><th>USER</th><th>PERIOD</th><th>${s.kind === "EXPENSE" ? "AMOUNT" : "TRACKED"}</th><th></th></tr></thead><tbody>
      ${items.length ? items.map(function (it) {
        var req = { userId: it.userId, start: it.start, end: it.end, kind: s.kind };
        var t = stats(req);
        return h`<tr><td class="ck-chkcol"><input type="checkbox" data-act="ap-usel" data-k="${key(it)}" aria-label="Select ${CK.userName(it.userId)}" ${sel.indexOf(key(it)) !== -1 ? "checked" : ""}></td><td><div class="ck-row">${U.avatar(CK.user(it.userId), 26)} ${CK.userName(it.userId)}</div></td><td>${F.weekRange(it.start, D.diffDays(it.start, it.end) + 1)}</td><td>${s.kind === "EXPENSE" ? F.amount(t.amount) : F.dur(t.sec)}</td><td class="ck-right">${U.menuBtn("ap-umenu", "Row actions", 'data-k="' + key(it) + '"')}</td></tr>`;
      }) : h`<tr><td colspan="5">${U.empty("list", "Everything is submitted", "People with unsubmitted time show up here.")}</td></tr>`}</tbody></table></div>`;
  }
  function itemByKey(k) {
    var s = st();
    return A.unsubmitted(s.kind).filter(function (it) { return it.userId + "|" + it.start === k; })[0];
  }
  CK.act["ap-uall"] = function (el) {
    var s = st();
    var visible = CK.perm.visibleUserIds(CK.me());
    s.unsel = el.checked ? A.unsubmitted(s.kind).filter(function (it) { return visible.indexOf(it.userId) !== -1; }).map(function (it) { return it.userId + "|" + it.start; }) : [];
    CK.refresh();
  };
  CK.act["ap-usel"] = function (el) {
    var s = st();
    var k = el.getAttribute("data-k");
    var i = s.unsel.indexOf(k);
    if (el.checked && i === -1) s.unsel.push(k);
    if (!el.checked && i !== -1) s.unsel.splice(i, 1);
    CK.refresh();
  };
  function submitFor(items) {
    var me = CK.me();
    var ok = 0;
    var err = "";
    items.forEach(function (it) {
      var r = A.submit(me, it.userId, it.start, it.kind);
      if (r.ok) ok += 1; else err = CK.userName(it.userId) + ": " + r.error;
    });
    if (ok) U.toast(ok + " submitted for approval");
    if (err) U.error(err);
    st().unsel = [];
    CK.refresh();
  }
  CK.act["ap-submit-sel"] = function () {
    if (!CK.plan.has("bulkSubmit")) return CK.plan.upsell("bulkSubmit");
    submitFor(st().unsel.map(itemByKey).filter(Boolean));
  };
  CK.act["ap-umenu"] = function (el) {
    var it = itemByKey(el.getAttribute("data-k"));
    TS.ui.menu(el, [
      { label: "Submit", onClick: function () { if (!CK.plan.has("bulkSubmit")) return CK.plan.upsell("bulkSubmit"); submitFor([it]); } },
      { label: "Remind to submit", onClick: function () { if (U.check(A.remindSubmit([it]), "Reminder sent to " + CK.userName(it.userId))) CK.refresh(); } },
      { label: "Open timesheet", onClick: function () { TS.route.go("/timesheet", { week: it.start, user: it.userId }); } },
    ], {});
  };
  CK.act["ap-remind-sub"] = function () {
    var s = st();
    var visible = CK.perm.visibleUserIds(CK.me());
    var items = A.unsubmitted(s.kind).filter(function (it) { return visible.indexOf(it.userId) !== -1; });
    if (U.check(A.remindSubmit(items), "Reminder sent to " + items.length + " member(s)")) CK.refresh();
  };

  function archiveTab(me, s) {
    var list = visibleReqs().filter(function (r) { return r.state !== "PENDING" && (r.kind || "TIMESHEET") === s.kind; });
    list = CK.sortRows(list, "updatedAt", "desc", function (r) { return r.updatedAt; });
    var exp = s.kind === "EXPENSE";
    return h`<div class="ck-card"><table class="ck-table"><thead><tr><th>USER</th><th>PERIOD</th><th>${exp ? "AMOUNT" : "TRACKED"}</th><th>STATUS</th><th>UPDATED</th><th>BY</th><th>NOTE</th><th></th></tr></thead><tbody>
      ${list.length ? list.map(function (r) {
        var t = stats(r);
        return h`<tr><td><a class="ck-projname" href="#/approvals/${r.id}"><span class="ck-row">${U.avatar(CK.user(r.userId), 26)} ${CK.userName(r.userId)}</span></a></td><td>${periodText(r)}</td><td>${exp ? F.amount(t.amount) : F.dur(t.sec)}</td><td>${U.badge(STATE_LABEL[r.state], STATE_TONE[r.state])}</td><td>${D.fmt(D.date(r.updatedAt), "MMM D")}, ${F.time(r.updatedAt)}</td><td>${CK.userName(r.updatedBy)}</td><td class="ck-muted">${r.note || ""}</td>
          <td class="ck-right"><a class="ck-btn ck-btn-ghost" href="#/approvals/${r.id}">VIEW</a>${A.canWithdrawApproval(me, r) ? h` <button class="ck-btn" data-act="ap-withdraw-appr" data-id="${r.id}">WITHDRAW APPROVAL</button>` : ""}</td></tr>`;
      }) : h`<tr><td colspan="8">${U.empty("list", "No history yet", "Approved, rejected and withdrawn requests are kept here.")}</td></tr>`}</tbody></table></div>`;
  }
  function withdrawModal(id, after) {
    U.modal({ title: "Withdraw approval", size: "sm", body: h`<div class="ck-form"><p>The entries become editable again and the submitter is notified.</p><div class="ck-field"><label class="ck-label" for="wa-n">Note <span class="ck-req">*</span></label><textarea id="wa-n" class="ck-input" name="note" rows="3" maxlength="1000" autofocus></textarea></div><div class="ts-error" data-err></div></div>`, actions: [{ label: "CANCEL" }, { label: "WITHDRAW", primary: true, id: "confirm-withdraw", onClick: function (hd, v) {
      var r = A.withdrawApproval(CK.me(), id, v.note);
      if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
      U.toast("Approval withdrawn");
      if (after) after(); else CK.refresh();
    } }] });
  }
  CK.act["ap-withdraw-appr"] = function (el) { withdrawModal(el.getAttribute("data-id")); };

  /* ---------------- detail ---------------- */
  function detail(id) {
    var me = CK.me();
    var req = TS.byId(CK.S().approvals, id);
    if (!req) return U.noAccess("This request does not exist.");
    if (!visibleReqs().some(function (r) { return r.id === id; })) return U.noAccess("You do not have access to this request.");
    var exp = req.kind === "EXPENSE";
    var canDecide = A.canApprove(me, req);
    var seeRates = CK.perm.canSeeRates(me);
    var t = stats(req);
    var body;
    if (exp) {
      var xs = expensesOf(req);
      body = h`<table class="ck-table"><thead><tr><th>DATE</th><th>PROJECT</th><th>CATEGORY</th><th>NOTE</th><th class="ck-num">QUANTITY</th><th class="ck-num">AMOUNT</th></tr></thead><tbody>${xs.map(function (x) { var c = TS.byId(CK.S().expenseCategories, x.categoryId); var p = CK.proj(x.projectId); return h`<tr><td>${F.date(x.date)}</td><td>${p ? p.name : ""}</td><td>${c ? c.name : "Uncategorized"}</td><td>${x.note}</td><td class="ck-num">${x.quantity || "-"}</td><td class="ck-num">${F.amount(x.amount)}</td></tr>`; })}</tbody></table>`;
    } else {
      var ents = A.requestEntries(req).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
      var byDay = TS.groupBy ? TS.groupBy(ents, function (e) { return D.date(e.start); }) : {};
      var days = Object.keys(byDay).sort();
      var editable = function (e) { return C.editState(e, me).ok; };
      body = days.length ? days.map(function (d) {
        var list = byDay[d];
        return h`<div class="ck-day"><div class="ck-dayhead"><strong>${F.dayHeader(d)}</strong><span class="ck-grow"></span><span class="ck-daytotal">Total: <strong>${F.dur(TS.sum(list, function (e) { return C.sec(e); }))}</strong></span></div>
          ${list.map(function (e) {
            return h`<div class="ck-erow"><div class="ck-erow-main"><span class="ck-rowdesc ck-static">${e.note || h`<span class="ck-muted">(no description)</span>`}</span>${U.projectChip(e)}${U.tagChips(e.tags)}</div><div class="ck-erow-time">${F.timeRange(e)}</div><strong>${F.dur(C.sec(e))}</strong>${e.billable ? h`<span class="ck-bill on" title="Billable">${CK.icon("dollar", 14)}</span>` : ""}
              <button class="ck-iconbtn" data-act="ap-edit-entry" data-id="${e.id}" aria-label="Edit entry" ${editable(e) ? "" : "disabled"} title="${editable(e) ? "Edit" : "Withdraw the approval or ask an admin to edit this entry"}">${CK.icon("edit", 14)}</button></div>`;
          })}</div>`;
      }) : U.empty("list", "No entries", "There is no time in this period.");
    }
    var hist = (req.history || []).slice().reverse();
    // An array keeps each stat tile as markup; "+" concatenation would turn them into escaped text.
    var statList = (exp
      ? [U.stat("Amount", F.amount(t.amount)), U.stat("Items", String(t.count))]
      : [U.stat("Tracked", F.dur(t.sec)), U.stat("Billable", F.dur(t.billSec))].concat(seeRates ? [U.stat("Amount", E.money(t.amount, "0.00 " + CK.S().ws.currency))] : [])
    ).concat([U.stat("Submitted", D.fmt(D.date(req.submittedAt), "MMM D") + ", " + F.time(req.submittedAt), "by " + CK.userName(req.submittedBy))]);
    return h`<div class="ck-pagehead"><div><a class="ck-link" href="#/approvals">${CK.icon("chevL", 12)} Approvals</a><h1 class="ck-h1">${CK.userName(req.userId)} <span class="ck-muted ck-small">${periodText(req)}</span> ${U.badge(STATE_LABEL[req.state], STATE_TONE[req.state])}</h1></div>
      <div class="ck-pagehead-r">${req.state === "PENDING" && canDecide ? h`<button class="ck-btn" data-act="ap-d-reject" data-id="${id}">REJECT</button><button class="ck-btn ck-btn-primary" data-act="ap-d-approve" data-id="${id}">APPROVE</button>` : ""}${A.canWithdrawApproval(me, req) ? h`<button class="ck-btn" data-act="ap-d-withdraw" data-id="${id}">WITHDRAW APPROVAL</button>` : ""}${req.state === "PENDING" && (req.userId === me.id || req.submittedBy === me.id) ? h`<button class="ck-btn" data-act="ap-d-withdraw-sub" data-id="${id}">WITHDRAW</button>` : ""}</div></div>
      ${req.note ? h`<div class="ck-banner ck-banner-${req.state === "REJECTED" ? "err" : "info"}">${CK.icon("info", 16)}<span><strong>Note:</strong> ${req.note}</span></div>` : ""}
      <div class="ck-stats">${statList}</div>
      <div class="ck-card">${body}</div>
      <div class="ck-card ck-pad"><h2 class="ck-h3">History</h2><ul class="ck-hist">${hist.map(function (x) { return h`<li><strong>${x.action}</strong> by ${CK.userName(x.by)} <span class="ck-muted">${D.fmt(D.date(x.at), "MMM D")}, ${F.time(x.at)}</span>${x.note ? h`: ${x.note}` : ""}</li>`; })}</ul></div>`;
  }
  CK.act["ap-d-approve"] = function (el) {
    var r = A.approve(CK.me(), el.getAttribute("data-id"));
    if (U.check(r, "Request approved")) CK.refresh();
  };
  CK.act["ap-d-reject"] = function (el) { rejectModal([el.getAttribute("data-id")], function () { CK.refresh(); }); };
  CK.act["ap-d-withdraw"] = function (el) { withdrawModal(el.getAttribute("data-id")); };
  CK.act["ap-d-withdraw-sub"] = function (el) {
    var r = A.withdrawPending(CK.me(), el.getAttribute("data-id"));
    if (U.check(r, "Request withdrawn")) CK.refresh();
  };
  CK.act["ap-edit-entry"] = function (el) { U.entryModal({ entry: el.getAttribute("data-id"), onDone: function () { CK.refresh(); } }); };

  CK.views.approvals = {
    render: function (route) {
      if (route.parts[1]) {
        if (!CK.plan.has("approval")) return U.upsellPage("approval", "Approve timesheets and expenses.");
        return detail(route.parts[1]);
      }
      return listView();
    },
  };
})();
