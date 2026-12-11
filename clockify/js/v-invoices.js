/*
 * Clockify mock-up: INVOICES list and invoice editor (send, payments, void).
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var A = CK.api;
  var h = CK.h;
  var TONE = { UNSENT: "gray", SENT: "blue", PAID: "green", PARTIALLY_PAID: "amber", VOID: "gray", OVERDUE: "red" };

  function statusOf(inv) {
    var st = C.invoiceStatus(inv);
    return { label: st === "PARTIALLY_PAID" ? "Partially paid" : st.charAt(0) + st.slice(1).toLowerCase().replace("_", " "), tone: TONE[st] || "gray" };
  }

  function listView() {
    var s = CK.S();
    if (!CK.perm.can("invoices", CK.me())) return U.noAccess();
    return h`${U.pageHead("Invoices", h`<button class="ck-btn ck-btn-primary" data-act="inv-create">CREATE INVOICE</button>`)}
      <div class="ck-card"><table class="ck-table"><thead><tr><th>Number</th><th>Client</th><th>Issue</th><th>Due</th><th class="ck-num">Total</th><th>Status</th><th></th></tr></thead><tbody>
        ${s.invoices.map(function (iv) {
          var st = statusOf(iv);
          var t = C.invoiceTotals(iv);
          return h`<tr><td><a class="ck-link" href="#/invoices/${iv.id}">${iv.number}</a></td><td>${CK.client(iv.clientId).name}</td><td>${F.date(iv.issue)}</td><td>${F.date(iv.due)}</td><td class="ck-num">${F.amount(t.total, iv.currency)}</td>
            <td>${U.badge(st.label, st.tone)}</td><td class="ck-right"><a class="ck-btn ck-btn-ghost" href="#/invoices/${iv.id}">OPEN</a></td></tr>`;
        })}
      </tbody></table></div>`;
  }

  function detailView(id) {
    var iv = TS.byId(CK.S().invoices, id);
    if (!iv) return U.noAccess("Invoice not found.");
    var t = C.invoiceTotals(iv);
    var st = statusOf(iv);
    return h`${U.pageHead(iv.number, h`
      ${iv.status !== "VOID" ? h`<button class="ck-btn" data-act="inv-send" data-id="${iv.id}">SEND</button>` : ""}
      ${t.due > 0 && iv.status !== "VOID" ? h`<button class="ck-btn" data-act="inv-pay" data-id="${iv.id}">RECORD PAYMENT</button>` : ""}
      ${iv.status !== "VOID" ? h`<button class="ck-btn ck-danger" data-act="inv-void" data-id="${iv.id}">VOID</button>` : ""}`)}
      <div class="ck-banner">${U.badge(st.label, st.tone)} <span class="ck-muted">Due ${F.date(iv.due)} · Balance ${F.amount(t.due, iv.currency)}</span></div>
      <div class="ck-card ck-pad ck-mb">${iv.status !== "VOID" ? h`<div class="ck-row2 ck-mb">
        <div class="ck-field"><label class="ck-label">Invoice number</label><input class="ck-input ck-sm" data-inp="inv-num" data-id="${iv.id}" data-fk="inv-num-${iv.id}" value="${iv.number}"></div>
        <div class="ck-field"><label class="ck-label">Discount %</label><input class="ck-input ck-sm" data-inp="inv-disc" data-id="${iv.id}" data-fk="inv-disc-${iv.id}" value="${iv.discountPct || 0}"></div>
        <button class="ck-btn ck-sm" data-act="inv-disc-line" data-id="${iv.id}">ADD CREDIT LINE</button></div>` : ""}
      <table class="ck-table"><thead><tr><th>Description</th><th class="ck-num">Qty</th><th class="ck-num">Rate</th><th class="ck-num">Amount</th></tr></thead><tbody>
        ${iv.items.map(function (it) { return h`<tr><td>${it.desc}</td><td class="ck-num">${it.qty}</td><td class="ck-num">${F.amount(it.unitPrice, iv.currency)}</td><td class="ck-num">${F.amount(it.qty * it.unitPrice, iv.currency)}</td></tr>`; })}
      </tbody></table>
      <div class="ck-invtot"><div>Subtotal ${F.amount(t.subtotal, iv.currency)}</div>${t.discount ? h`<div>Discount (${iv.discountPct || 0}%) −${F.amount(t.discount, iv.currency)}</div>` : ""}<div>Tax ${F.amount(t.tax, iv.currency)}</div><div><strong>Total ${F.amount(t.total, iv.currency)}</strong></div></div>
      ${iv.payments.length ? h`<h3 class="ck-h3 ck-mt">Payments</h3><ul>${iv.payments.map(function (p) { return h`<li>${F.date(p.date)} — ${F.amount(p.amount, iv.currency)} ${p.note ? "· " + p.note : ""}</li>`; })}</ul>` : ""}
      </div>`;
  }

  CK.act["inv-create"] = function () {
    if (!CK.plan.has("invoicing")) return CK.plan.upsell("invoicing");
    var clients = CK.S().clients.filter(function (c) { return !c.archived; });
    U.modal({
      title: "Create invoice", body: h`<div class="ck-field"><label class="ck-label">Client</label><select class="ck-input" name="clientId">${TS.ui.options(clients.map(function (c) { return { value: c.id, label: c.name }; }))}</select></div>`,
      actions: [{ label: "CANCEL" }, { label: "CREATE", primary: true, onClick: function (hd, v) {
        var r = A.saveInvoice({ clientId: v.clientId, items: [{ desc: "Services rendered", unitPrice: 100, qty: 1, tax: true, tax2: false, source: null }] });
        if (!U.check(r, "Invoice created")) return false;
        TS.route.go("/invoices/" + r.data.id);
      } }],
    });
  };
  CK.inp["inv-num"] = function (el) {
    var id = el.getAttribute("data-id");
    var inv = TS.byId(CK.S().invoices, id);
    if (!inv || inv.status === "VOID") return;
    inv.number = el.value;
    CK.persist();
  };
  CK.inp["inv-disc"] = function (el) {
    var id = el.getAttribute("data-id");
    if (U.check(A.saveInvoice({ discountPct: el.value }, id), "Discount updated")) CK.refreshSoon();
  };
  CK.act["inv-disc-line"] = function (el) {
    var inv = TS.byId(CK.S().invoices, el.getAttribute("data-id"));
    if (!inv) return;
    inv.items.push({ id: CK.id("it"), desc: "Credit / adjustment", qty: 1, unitPrice: -50, tax: false, tax2: false, source: null });
    CK.persist();
    CK.refresh();
  };
  CK.act["inv-send"] = function (el) {
    var id = el.getAttribute("data-id");
    var inv = TS.byId(CK.S().invoices, id);
    if (!inv) return;
    var tmpl = CK.S().invoiceSettings.emails;
    var tot = C.invoiceTotals(inv);
    U.modal({
      title: "Send invoice email",
      body: h`<div class="ck-field"><label class="ck-label">Subject</label><input class="ck-input" name="subj" value="${tmpl.invoiceSubject.replace("{number}", inv.number).replace("{company}", "Northwind Labs")}"></div>
        <div class="ck-field"><label class="ck-label">Body</label><textarea class="ck-input" name="body" rows="6">${tmpl.invoiceBody.replace("{number}", inv.number).replace("{total}", tot.total).replace("{due}", inv.due).replace("{company}", "Northwind Labs")}</textarea></div>
        <p class="ck-muted ck-small">Parameters: {number}, {total}, {due}, {company}</p>`,
      actions: [{ label: "CANCEL" }, { label: "SEND", primary: true, onClick: function () {
        if (U.check(A.sendInvoice(id), "Invoice sent")) CK.refresh();
      } }],
    });
  };
  CK.act["inv-pay"] = function (el) {
    var id = el.getAttribute("data-id");
    var due = C.invoiceTotals(TS.byId(CK.S().invoices, id)).due;
    U.modal({
      title: "Record payment", body: h`<div class="ck-field"><label class="ck-label">Amount</label><input class="ck-input" name="amount" value="${due}"></div>`,
      actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, onClick: function (hd, v) {
        if (U.check(A.recordPayment(id, v.amount), "Payment recorded")) CK.refresh();
      } }],
    });
  };
  CK.act["inv-void"] = function (el) {
    U.confirmDelete("Void this invoice? Linked time entries are un-invoiced.", "Void invoice", "VOID").then(function (ok) {
      if (ok && U.check(A.voidInvoice(el.getAttribute("data-id")), "Invoice voided")) TS.route.go("/invoices");
    });
  };

  CK.views.invoices = {
    render: function (route) {
      return CK.web.guard("invoicing", "Create, send and record payments on client invoices.", CK.perm.can("invoices", CK.me()), function () {
        var id = route.parts[1];
        return id ? detailView(id) : listView();
      });
    },
  };
})();