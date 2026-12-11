/*
 * Clockify mock-up: EXPENSES list, add/edit, submit for approval, receipt stub.
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var A = CK.api;
  var h = CK.h;

  function list() {
    var me = CK.me();
    return CK.S().expenses.filter(function (x) {
      return x.userId === me.id || CK.perm.isAdmin(me) || CK.perm.manages(me, x.userId);
    }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }

  function weekApproval(me) {
    var wk = D.weekStart(CK.today(), F.weekStart(me.id));
    return C.requestFor(me.id, wk, "EXPENSE");
  }

  function expenseModal(x) {
    var cats = CK.S().expenseCategories.filter(function (c) { return !c.archived; });
    U.modal({
      title: x ? "Edit expense" : "Add expense",
      size: "md",
      body: h`<div class="ck-form">
        <div class="ck-field"><label class="ck-label">Date</label><input class="ck-input" type="date" name="date" value="${x ? x.date : CK.today()}"></div>
        <div class="ck-field"><label class="ck-label">Category</label><select class="ck-input" name="categoryId">${TS.ui.options(cats.map(function (c) { return { value: c.id, label: c.name }; }), x && x.categoryId)}</select></div>
        <div class="ck-field"><label class="ck-label">${CK.words("project")}</label><button type="button" class="ck-btn" data-act="exp-pick" data-fk="exp-proj">${x && x.projectId ? CK.proj(x.projectId).name : "Select project"}</button><input type="hidden" name="projectId" value="${x ? x.projectId : ""}"></div>
        <div class="ck-row"><div class="ck-field ck-grow"><label class="ck-label">Amount</label><input class="ck-input" name="amount" inputmode="decimal" value="${x ? x.amount : ""}"></div>
        <div class="ck-field"><label class="ck-check ck-mt-lg"><input type="checkbox" name="billable" ${!x || x.billable ? "checked" : ""}><span>Billable</span></label></div></div>
        <div class="ck-field"><label class="ck-label">Note</label><input class="ck-input" name="note" value="${x ? x.note || "" : ""}"></div>
        <div class="ck-field"><label class="ck-label">Receipt</label><input class="ck-input" type="file" name="receipt" accept=".pdf,.png,.jpg,.jpeg"></div>
        <div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, onClick: function (hd, v) {
        var fi = hd.el.querySelector('[name="receipt"]');
        if (fi && fi.files && fi.files[0]) {
          var f = fi.files[0];
          var okType = /\.(pdf|png|jpe?g)$/i.test(f.name);
          if (!okType) { hd.el.querySelector("[data-err]").textContent = "Receipt must be PDF, PNG or JPEG."; return false; }
          if (f.size > 5 * 1024 * 1024) { hd.el.querySelector("[data-err]").textContent = "Receipt must be 5 MB or smaller."; return false; }
          v.receipt = f.name;
        }
        var r = A.saveExpense(v, x && x.id);
        if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
        U.toast("Expense saved");
        CK.refresh();
      } }],
    });
  }

  CK.act["exp-add"] = function () { expenseModal(null); };
  CK.act["exp-edit"] = function (el) { expenseModal(TS.byId(CK.S().expenses, el.getAttribute("data-id"))); };
  CK.act["exp-del"] = function (el) {
    U.confirmDelete("Delete this expense?", "Delete expense").then(function (ok) {
      if (ok && U.check(A.deleteExpense(el.getAttribute("data-id")), "Deleted")) CK.refresh();
    });
  };
  CK.act["exp-submit"] = function () {
    var me = CK.me();
    var wk = D.weekStart(CK.today(), F.weekStart(me.id));
    var req = weekApproval(me);
    if (req && req.state === "PENDING") return U.error("Expenses for this week are already pending approval.");
    U.confirm("Submit expenses for " + F.weekRange(wk) + " for approval?", "Submit expenses", "SUBMIT").then(function (ok) {
      if (ok && U.check(A.submit(me, me.id, wk, "EXPENSE"), "Submitted")) CK.refresh();
    });
  };
  CK.act["exp-withdraw"] = function () {
    var me = CK.me();
    var req = weekApproval(me);
    if (!req || req.state !== "PENDING") return U.error("No pending expense report to withdraw.");
    if (U.check(A.withdrawPending(me, req.id), "Withdrawn")) CK.refresh();
  };
  CK.act["exp-pick"] = function (el) {
    var modal = el.closest(".ck-modal");
    U.projectPicker(el, { selectedId: modal.querySelector('[name="projectId"]').value, onPick: function (pid) {
      modal.querySelector('[name="projectId"]').value = pid;
      el.textContent = CK.proj(pid) ? CK.proj(pid).name : "Select project";
    } });
  };

  CK.views.expenses = {
    render: function () {
      return CK.web.guard("expenses", "Track receipts and mileage, submit expense reports.", true, function () {
        var me = CK.me();
        var rows = list();
        var req = weekApproval(me);
        var banner = req && req.state === "PENDING" ? h`<div class="ck-banner ck-banner-info">${U.badge("Pending approval", "amber")} Expenses for ${F.weekRange(req.start)} are awaiting approval.
          <button class="ck-link" data-act="exp-withdraw">Withdraw</button></div>` : "";
        return h`${U.pageHead("Expenses", h`${req && req.state === "PENDING" ? "" : h`<button class="ck-btn" data-act="exp-submit">SUBMIT FOR APPROVAL</button>`}<button class="ck-btn ck-btn-primary" data-act="exp-add">ADD EXPENSE</button>`)}
          ${banner}
          <div class="ck-card"><table class="ck-table"><thead><tr><th>Date</th><th>User</th><th>Category</th><th>${CK.word("project")}</th><th class="ck-num">Amount</th><th></th></tr></thead><tbody>
            ${rows.length ? rows.map(function (x) {
              var cat = TS.byId(CK.S().expenseCategories, x.categoryId);
              var p = x.projectId ? CK.proj(x.projectId) : null;
              return h`<tr><td>${F.date(x.date)}</td><td>${CK.userName(x.userId)}</td><td>${cat ? cat.name : ""}</td><td>${p ? p.name : ""}</td><td class="ck-num">${F.amount(x.amount)}${x.billable ? h` <span title="Billable">${CK.icon("dollar", 12)}</span>` : ""}</td>
                <td class="ck-right">${h`<button class="ck-iconbtn" data-act="exp-edit" data-id="${x.id}">${CK.icon("edit", 16)}</button><button class="ck-iconbtn" data-act="exp-del" data-id="${x.id}">${CK.icon("trash", 16)}</button>`}</td></tr>`;
            }) : h`<tr><td colspan="6">${U.empty("receipt", "No expenses", "Add mileage, meals or equipment costs.")}</td></tr>`}
          </tbody></table></div>`;
      });
    },
  };
})();