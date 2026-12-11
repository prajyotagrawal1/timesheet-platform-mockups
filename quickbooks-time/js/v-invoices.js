/* QuickBooks Time mock-up: customer invoicing from billable time (Time invoicing add-on, or "Add time to invoice" when QuickBooks Online is connected). */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, C = QB.calc, V = (QB.inv = QB.inv || {});

  V.enabled = function () { var s = QB.st(); return QB.hasFeature("invoicing") || !!s.qbo.connected; };
  V.source = function () { return QB.st().qbo.connected ? "QuickBooks Online" : "QuickBooks Time"; };
  function cust(jid) { var c = QB.customerOf(jid); return c ? c : { id: "", name: "(none)" }; }
  function hrs(t) { return C.tsMinutes(t) / 60; }
  function amount(t) { return Math.round(hrs(t) * (t.billableRate || 0) * 100) / 100; }
  /** Billable, finished, not yet invoiced time. Approval is required when the Approvals add-on is on. */
  V.unbilled = function (from, to) {
    var needApproved = QB.addon("approvals"), skipped = 0;
    var list = QB.ts.all().filter(function (t) {
      if (!t.billable || QB.ts.isBreak(t) || QB.ts.isPto(t) || t.invoiceId || (t.type !== "manual" && !t.end)) return false;
      if (t.date < from || t.date > to) return false;
      if (needApproved && QB.ts.status(t) !== "Approved") { skipped++; return false; }
      return true;
    });
    return { list: list, skipped: skipped };
  };

  V.page = function () {
    var u = QB.me();
    if (!QB.canInvoice(u) || !V.enabled()) return QB.noAccess ? QB.noAccess("reports") : "";
    var tab = QB.tabGet("inv", "unbilled");
    var tabs = [{ id: "unbilled", label: "Unbilled time" }, { id: "list", label: "Invoices" }];
    return h`<p><a href="#/reports" class="qb-link" data-act="rpBack">\u2190 All reports</a></p>${QB.pageHead("Invoices", "", V.source() === "QuickBooks Online" ? "Billable time becomes an invoice in QuickBooks Online (simulated here)." : "Turn billable time into customer invoices.")}${QB.tabs("inv", tabs, tab)}${tab === "list" ? listHtml() : unbilledHtml()}`;
  };

  function unbilledHtml() {
    var r = QB.rangeGet("inv", "lastmonth"), un = V.unbilled(r.from, r.to);
    var g = TS.groupBy(un.list, function (t) { return cust(t.jobcodeId).id; });
    var ids = Object.keys(g).sort(function (a, b) { return QB.jcName(a) < QB.jcName(b) ? -1 : 1; });
    return h`<div class="qb-toolbar">${QB.rangeCtl("inv", "lastmonth")}</div>${un.skipped ? QB.alertBox("info", un.skipped + " billable timesheet" + (un.skipped === 1 ? " is" : "s are") + " not approved yet and can't be invoiced. Approve them first.") : ""}${ids.length ? h`<div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Customer</th><th class="num">Timesheets</th><th class="num">Hours</th><th class="num">Amount</th><th></th></tr></thead><tbody>${ids.map(function (k) { var l = g[k]; return h`<tr><td><strong>${QB.jcName(k)}</strong></td><td class="num">${l.length}</td><td class="num">${QB.fmt.hours(TS.sum(l, C.tsMinutes))}</td><td class="num">${QB.fmt.money(TS.sum(l, amount))}</td><td class="qb-rowact">${QB.btn("Create invoice", "invNew", { id: k }, { kind: "primary" })}</td></tr>`; })}</tbody></table></div>` : QB.emptyState("dollar", "Nothing to invoice", "There is no approved, billable, uninvoiced time in this range.")}`;
  }
  function listHtml() {
    var s = QB.st(), inv = s.invoices.slice().sort(function (a, b) { return a.no < b.no ? 1 : -1; });
    return inv.length ? h`<div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Number</th><th>Customer</th><th>Date</th><th>Period</th><th class="num">Amount</th><th>Status</th><th>Created in</th><th></th></tr></thead><tbody>${inv.map(function (i) { return h`<tr class="${i.status === "Void" ? "is-archived" : ""}"><td><button type="button" class="qb-link-btn" data-act="invView" data-id="${i.id}">${i.no}</button></td><td>${QB.jcName(i.customerId)}</td><td>${QB.fmt.date(i.date)}</td><td>${QB.fmt.range(i.from, i.to)}</td><td class="num">${QB.fmt.money(i.total)}</td><td>${QB.statusBadge(i.status === "Sent" ? "Submitted" : i.status === "Paid" ? "Approved" : i.status === "Void" ? "Canceled" : "Draft")}<span class="qb-sub"> ${i.status}</span></td><td>${i.source}</td><td class="qb-rowact">${QB.iconBtn("more-h", "invMenu", { id: i.id }, "Actions for " + i.no)}</td></tr>`; })}</tbody></table></div>` : QB.emptyState("dollar", "No invoices yet", "Create one from the Unbilled time tab.");
  }

  QB.act("invNew", function (el) {
    var cid = el.getAttribute("data-id"), r = QB.rangeGet("inv", "lastmonth"), un = V.unbilled(r.from, r.to);
    var mine = un.list.filter(function (t) { return cust(t.jobcodeId).id === cid; });
    var today = TS.clock.today(), total = TS.sum(mine, amount);
    QB.formModal({ title: "Invoice " + QB.jcName(cid), size: "md", intro: mine.length + " timesheets, " + QB.fmt.hours(TS.sum(mine, C.tsMinutes)) + ", " + QB.fmt.money(total) + ". Invoicing locks this time.", values: { date: today, due: D.addDays(today, 30), detail: QB.st().qbo.prefs.billableSettings === "summary" ? "summary" : "itemized", memo: "" }, submit: "Create invoice", fields: [
      { k: "date", label: "Invoice date", type: "date", half: true, required: true }, { k: "due", label: "Due date", type: "date", half: true, required: true },
      { k: "detail", label: "Detail level", type: "radio", options: [{ value: "itemized", label: "One line per timesheet (employee, job, hours, rate)" }, { value: "summary", label: "One line per job" }] },
      { k: "memo", label: "Memo to customer", type: "textarea", rows: 2 }], onSubmit: function (v) {
        if (v.due < v.date) return "The due date can't be before the invoice date.";
        if (!mine.length) return "There is no time to invoice.";
        var s = QB.st(), id = "inv" + s.invSeq, no = String(s.invSeq);
        var lines = v.detail === "itemized" ? mine.map(function (t) { return { tsId: t.id, date: t.date, who: QB.userName(t.userId), job: QB.jcName(t.jobcodeId, true), service: t.serviceItemId ? QB.si(t.serviceItemId).name : "", hrs: Math.round(hrs(t) * 100) / 100, rate: t.billableRate || 0, amt: amount(t) }; }) : Object.keys(TS.groupBy(mine, function (t) { return t.jobcodeId; })).map(function (k) { var l = mine.filter(function (t) { return t.jobcodeId === k; }); return { tsId: null, date: r.to, who: "", job: QB.jcName(k, true), service: "", hrs: Math.round(TS.sum(l, hrs) * 100) / 100, rate: l[0].billableRate || 0, amt: Math.round(TS.sum(l, amount) * 100) / 100 }; });
        QB.mut(function (st) { st.invSeq++; st.invoices.push({ id: id, no: no, customerId: cid, date: v.date, due: v.due, from: r.from, to: r.to, lines: lines, total: Math.round(TS.sum(lines, function (l) { return l.amt; }) * 100) / 100, status: "Draft", source: V.source(), createdBy: QB.meId(), memo: v.memo, tsIds: mine.map(function (t) { return t.id; }) }); st.timesheets.forEach(function (t) { if (mine.some(function (m) { return m.id === t.id; })) t.invoiceId = id; }); });
        QB.sysLog("Invoice created", "#" + no + " for " + QB.jcName(cid));
        QB.setUi("tab:inv", "list");
        QB.toast("Invoice #" + no + " created.");
      } });
  });
  function invoiceHtml(i) {
    var c = QB.st().company;
    return h`<div class="qb-invoice"><div class="qb-inv-top"><div><strong>${c.name}</strong><div class="qb-sub">${c.address || ""}</div></div><div class="qb-inv-meta"><div class="qb-pdf-title">INVOICE ${i.no}</div><div>Date ${QB.fmt.date(i.date)}</div><div>Due ${QB.fmt.date(i.due)}</div></div></div><p><strong>Bill to</strong><br>${QB.jcName(i.customerId)}<br>${(QB.jc(i.customerId) || {}).address || ""}</p><table class="qb-table"><thead><tr><th>Date</th><th>Description</th><th class="num">Hours</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead><tbody>${i.lines.map(function (l) { return h`<tr><td>${l.tsId ? QB.fmt.date(l.date) : ""}</td><td>${l.job}${l.who ? " \u00b7 " + l.who : ""}${l.service ? " \u00b7 " + l.service : ""}</td><td class="num">${l.hrs.toFixed(2)}</td><td class="num">${QB.fmt.money(l.rate)}</td><td class="num">${QB.fmt.money(l.amt)}</td></tr>`; })}</tbody><tfoot><tr><td colspan="4">Total due</td><td class="num">${QB.fmt.money(i.total)}</td></tr></tfoot></table>${i.memo ? h`<p>${i.memo}</p>` : ""}</div>`;
  }
  QB.act("invView", function (el) { var i = TS.byId(QB.st().invoices, el.getAttribute("data-id")); QB.printPreview("Invoice " + i.no, invoiceHtml(i), QB.jcName(i.customerId)); });
  QB.act("invMenu", function (el) {
    var id = el.getAttribute("data-id"), i = TS.byId(QB.st().invoices, id);
    var set = function (st, msg) { QB.mut(function (s) { TS.byId(s.invoices, id).status = st; }); QB.toast(msg); };
    var items = [{ label: "View / print", onClick: function () { QB.printPreview("Invoice " + i.no, invoiceHtml(i), QB.jcName(i.customerId)); } }, { label: "Download CSV", onClick: function () { QB.csvDownload("invoice-" + i.no + ".csv", ["Date", "Team member", "Job", "Service item", "Hours", "Rate", "Amount"], i.lines.map(function (l) { return [l.date, l.who, l.job, l.service, l.hrs, l.rate, l.amt]; })); } }];
    if (i.status === "Draft") items.push({ label: "Mark as sent", onClick: function () { set("Sent", "Invoice " + i.no + " sent to the customer."); } });
    if (i.status === "Sent" || i.status === "Draft") items.push({ label: "Mark as paid", onClick: function () { set("Paid", "Invoice " + i.no + " marked paid."); } });
    if (i.status !== "Void") items.push({ label: "Void and unlock time", onClick: function () {
      QB.confirm({ title: "Void invoice " + i.no + "?", message: "The time becomes billable again and unlocked.", confirmLabel: "Void invoice", danger: true }).then(function (ok) { if (!ok) return; QB.mut(function (s) { TS.byId(s.invoices, id).status = "Void"; s.timesheets.forEach(function (t) { if (t.invoiceId === id) delete t.invoiceId; }); }); QB.toast("Invoice voided."); });
    } });
    QB.menuAt(el, items, {});
  });
})();
