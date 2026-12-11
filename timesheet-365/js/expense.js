/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: Expense 365 logic (claims, forex, mileage, workflow levels with approver budget limits, payment, exports)
 * and Invoice module logic (billing lines from approved timesheets, rounding, numbering, payments, credit notes, PDF).
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;
  const EX = (T.EX = {});
  const INV = (T.INV = {});

  /* =================== Expense 365 =================== */
  EX.STATUS = ["Draft", "Pending", "Approved", "Rejected", "Paid"];
  EX.type = (id) => T.byId(T.s().expense.types, id);
  EX.DEFAULT_FOREX = { USD: 1, EUR: 1.08, GBP: 1.27, CAD: 0.73, AUD: 0.65, INR: 0.012, JPY: 0.0067, AED: 0.27, ZAR: 0.054, CHF: 1.12, KRW: 0.00072, NGN: 0.00065 };
  EX.rate = (cur) => {
    const f = T.s().expense.forex.find((x) => x.from === cur);
    return f ? f.rate : EX.DEFAULT_FOREX[cur] || 1;
  };
  EX.number = () => {
    const S = T.s().expense;
    S.counter += 1;
    return "EXP-" + ("0000" + S.counter).slice(-4);
  };
  EX.amountBase = (c) => Math.round(c.amount * (c.currency === "USD" ? 1 : c.fxRate || EX.rate(c.currency)) * 100) / 100;
  EX.mileageAmount = (distance, unit) => Math.round(distance * T.s().expense.mileage.rate * (unit === "km" ? 0.621371 : 1) * 100) / 100;
  EX.ROUTES = [
    { id: "r1", name: "Austin HQ to Acme Corp site", mi: 5.2 },
    { id: "r2", name: "Austin HQ to Umbrella Health site", mi: 7.9 },
    { id: "r3", name: "Austin HQ to Stark Logistics, Houston", mi: 164 },
    { id: "r4", name: "Austin HQ to Globex Plaza, Dallas", mi: 195 },
    { id: "r5", name: "Acme Corp site to Umbrella Health site", mi: 9.4 },
  ];
  EX.workflow = () => T.s().expense.workflows[0];
  EX.levels = (claim) => {
    const wf = EX.workflow();
    const out = [];
    wf.levels.forEach((l) => {
      let ap = T.uniq(l.approvers.map((s) => (s.type === "people-manager" ? (T.user(claim.userId) || {}).managerId : s.type === "manager2" ? ((T.managerOf(claim.userId) || {}).managerId) : s.userId)).filter(Boolean)).filter((a) => a !== claim.userId);
      if (!ap.length) ap = T.activeUsers().filter((u) => u.role === "Admin" && u.id !== claim.userId).map((u) => u.id).slice(0, 1);
      if (ap.length) out.push({ approvers: ap, limit: l.limit, decisions: [], status: "Waiting", label: l.label });
    });
    return out;
  };
  EX.validate = (c, strict) => {
    const S = T.s();
    const errs = {};
    const ty = EX.type(c.typeId);
    if (!ty) errs.typeId = "Select an expense type.";
    if (!c.date) errs.date = "Select the expense date.";
    if (c.date && c.date > D.addDays(T.today(), S.expense.settings.futureDays)) errs.date = "Future-dated expenses are not allowed.";
    if (ty && ty.mileage) {
      if (!(c.distance > 0)) errs.distance = "Enter the distance.";
    } else if (!(c.amount > 0)) errs.amount = "Enter an amount greater than zero.";
    if (strict) {
      if (ty && !ty.mileage && !String(c.merchant || "").trim()) errs.merchant = "Enter the merchant.";
      if (ty && ty.receiptOver != null && !ty.mileage && c.amountBase > ty.receiptOver && !c.receipt) errs.receipt = "A receipt is required for " + ty.name + " over " + T.money(ty.receiptOver, "USD") + ".";
      if (S.expense.settings.selfDeclaration && !c.selfDecl) errs.selfDecl = "Tick the self declaration.";
      if (!String(c.description || "").trim()) errs.description = "Enter a description.";
    }
    return Object.keys(errs).length ? errs : null;
  };
  EX.save = (c, by, submit) => {
    const S = T.s();
    const ty = EX.type(c.typeId);
    if (ty && ty.mileage) {
      c.currency = "USD";
      c.amount = EX.mileageAmount(c.distance || 0, c.unit || "mi");
    }
    c.fxRate = c.currency === "USD" ? 1 : c.fxRate || EX.rate(c.currency);
    c.amountBase = EX.amountBase(c);
    const errs = EX.validate(c, submit);
    if (errs) return { ok: false, errors: errs };
    const at = c.at || T.now();
    let rec = T.byId(S.expense.claims, c.id);
    if (!rec) {
      rec = Object.assign({ id: c.id || T.id("ex"), number: EX.number(), history: [], levels: [], current: 0, createdAt: at }, c);
      S.expense.claims.unshift(rec);
    } else {
      if (!["Draft", "Rejected"].includes(rec.status)) return { ok: false, errors: { typeId: "Only draft or rejected claims can be edited." } };
      Object.assign(rec, c);
    }
    if (submit) {
      rec.status = "Pending";
      rec.levels = EX.levels(rec);
      rec.levels[0].status = "Pending";
      rec.current = 0;
      rec.history.push({ at, by, action: "Submitted" });
      T.notify({ key: null, to: rec.levels[0].approvers, subject: "Expense claim " + rec.number + " from " + T.uname(rec.userId), body: T.uname(rec.userId) + " submitted " + T.money(rec.amountBase, "USD") + " for " + (ty ? ty.name : "expense") + " (" + rec.merchant + ").", templateName: "Expense Approval", channel: "Email", action: "expense", at });
    } else {
      rec.status = "Draft";
      rec.history.push({ at, by, action: "Saved as draft" });
    }
    T.save();
    return { ok: true, rec };
  };
  EX.eligible = (c, actor) => {
    if (c.status !== "Pending") return false;
    const l = c.levels[c.current];
    if (!l || actor === c.userId) return false;
    if (T.P.role(actor) === "Admin") return true;
    if (l.approvers.includes(actor)) return true;
    return l.approvers.some((a) => T.A.delegateesOf(a).some((d) => d.delegateeId === actor));
  };
  EX.decide = (id, actor, action, comment, at) => {
    const c = T.byId(T.s().expense.claims, id);
    if (!c || !EX.eligible(c, actor)) return { ok: false, error: "You cannot act on this claim." };
    if (action === "Rejected" && !String(comment || "").trim()) return { ok: false, error: "A comment is required when rejecting a claim." };
    const a = at || T.now();
    const l = c.levels[c.current];
    l.decisions.push({ by: actor, action, comment: comment || "", at: a });
    c.history.push({ at: a, by: actor, action, detail: comment || "" });
    if (action === "Rejected") {
      c.status = "Rejected";
      l.status = "Rejected";
    } else {
      l.status = "Approved";
      const limit = l.limit == null ? Infinity : l.limit;
      if (c.amountBase <= limit || c.current + 1 >= c.levels.length) c.status = "Approved";
      else {
        c.current += 1;
        c.levels[c.current].status = "Pending";
        T.notify({ key: null, to: c.levels[c.current].approvers, subject: "Expense claim " + c.number + " needs your approval", body: T.uname(c.userId) + "'s claim of " + T.money(c.amountBase, "USD") + " exceeds " + T.uname(actor) + "'s approval limit of " + T.money(limit, "USD") + ".", templateName: "Expense Approval", channel: "Email", action: "expense", at: a });
      }
    }
    if (c.status !== "Pending") T.notify({ key: null, to: [c.userId], subject: "Expense " + c.number + " " + c.status.toLowerCase(), body: "Your expense claim " + c.number + " was " + c.status.toLowerCase() + " by " + T.uname(actor) + (comment ? ". Comment: " + comment : "."), templateName: "Expense " + c.status, channel: "Email", at: a });
    T.save();
    return { ok: true, claim: c };
  };
  EX.pay = (id, by) => {
    const c = T.byId(T.s().expense.claims, id);
    if (!c || c.status !== "Approved") return { ok: false, error: "Only approved claims can be paid." };
    if (!["Admin"].includes(T.P.role(by))) return { ok: false, error: "Only Finance / administrators can mark claims as paid." };
    c.status = "Paid";
    c.paidAt = T.now();
    c.history.push({ at: c.paidAt, by, action: "Paid" });
    T.notify({ key: null, to: [c.userId], subject: "Expense " + c.number + " paid", body: "Your reimbursement of " + T.money(c.amountBase, "USD") + " has been paid.", templateName: "Expense Paid", channel: "Email" });
    T.save();
    return { ok: true };
  };
  EX.clone = (id, by) => {
    const c = T.byId(T.s().expense.claims, id);
    if (!c) return { ok: false };
    const copy = Object.assign({}, T.clone(c), { id: T.id("ex"), number: EX.number(), status: "Draft", date: T.today(), levels: [], current: 0, history: [{ at: T.now(), by, action: "Cloned from " + c.number }], createdAt: T.now(), userId: by, selfDecl: false });
    T.s().expense.claims.unshift(copy);
    T.save();
    return { ok: true, rec: copy };
  };
  EX.remove = (id, by) => {
    const S = T.s().expense;
    const c = T.byId(S.claims, id);
    if (!c || !["Draft", "Rejected"].includes(c.status) || (c.userId !== by && T.P.role(by) !== "Admin")) return { ok: false, error: "Only draft or rejected claims can be deleted." };
    S.claims = S.claims.filter((x) => x.id !== id);
    T.save();
    return { ok: true };
  };
  /** Rows for the accounting hand-off (QuickBooks, Xero, Zoho Books shaped CSV). */
  EX.exportRows = (system, claims) => {
    const rows = claims.map((c) => {
      const ty = EX.type(c.typeId) || {};
      const cc = T.byId(T.s().expense.costCenters, c.costCenterId) || {};
      return { c, ty, cc };
    });
    if (system === "QuickBooks")
      return [["Date", "Vendor", "Account", "Description", "Amount", "Class", "Employee", "Ref No"]].concat(rows.map((r) => [r.c.date, r.c.merchant, r.ty.name, r.c.description, r.c.amountBase.toFixed(2), r.cc.name || "", T.uname(r.c.userId), r.c.number]));
    if (system === "Xero")
      return [["*ContactName", "*InvoiceNumber", "*InvoiceDate", "*DueDate", "Description", "*Quantity", "*UnitAmount", "*AccountCode", "TrackingName1", "TrackingOption1"]].concat(rows.map((r) => [r.c.merchant, r.c.number, r.c.date, r.c.date, r.c.description, 1, r.c.amountBase.toFixed(2), r.ty.code || "", "Cost Centre", r.cc.name || ""]));
    return [["Expense Date", "Expense Account", "Paid Through", "Vendor", "Amount", "Reference#", "Notes", "Project Name"]].concat(rows.map((r) => [r.c.date, r.ty.name, "Employee Reimbursements", r.c.merchant, r.c.amountBase.toFixed(2), r.c.number, r.c.description, (T.project(r.c.projectId) || {}).name || ""]));
  };

  /* =================== Invoice module =================== */
  INV.round = (min) => {
    const c = T.s().settings.invoice;
    return TS.dur.round(min, c.timeStep, c.timeMode === "up" ? "up" : c.timeMode === "down" ? "down" : "nearest");
  };
  INV.taken = () => {
    const keys = {};
    T.s().invoices.forEach((i) => i.status !== "Cancelled" && !i.creditFor && (i.keys || []).forEach((k) => (keys[k] = i.number)));
    return keys;
  };
  INV.factKey = (f) => f.tsId + "|" + f.rowId + "|" + f.date;
  /** Approved, billable, not-yet-invoiced lines for a client and range, grouped by project, person and rate. */
  INV.build = (o) => {
    const taken = INV.taken();
    const fs = T.C.facts().filter((f) => f.clientId === o.clientId && f.status === "Approved" && f.billable && f.rate > 0 && f.date >= o.from && f.date <= o.to && (!o.projectIds || !o.projectIds.length || o.projectIds.includes(f.projectId)) && (!o.userIds || !o.userIds.length || o.userIds.includes(f.userId)) && !taken[INV.factKey(f)]);
    const groups = {};
    fs.forEach((f) => {
      const k = f.projectId + "|" + f.userId + "|" + f.rate;
      const g = (groups[k] = groups[k] || { projectId: f.projectId, userId: f.userId, rate: f.rate, minutes: 0, keys: [], tasks: {}, currency: f.currency });
      g.minutes += f.minutes;
      g.keys.push(INV.factKey(f));
      g.tasks[f.task || "General"] = true;
    });
    const lines = Object.keys(groups).map((k) => {
      const g = groups[k];
      const min = INV.round(g.minutes);
      const amount = Math.round((min / 60) * g.rate * 100) / 100;
      return { projectId: g.projectId, userId: g.userId, desc: T.project(g.projectId).name + ": " + T.uname(g.userId) + " (" + Object.keys(g.tasks).join(", ") + ")", minutes: min, rawMinutes: g.minutes, rate: g.rate, amount, keys: g.keys, currency: g.currency };
    });
    const subtotal = lines.reduce((a, l) => a + l.amount, 0);
    const cur = lines.length ? lines[0].currency : (T.client(o.clientId) || {}).currency || "USD";
    return { lines, subtotal: Math.round(subtotal * 100) / 100, currency: cur, mixedCurrency: lines.some((l) => l.currency !== cur) };
  };
  INV.number = () => {
    const c = T.s().settings.invoice;
    const n = c.prefix + ("0000" + c.next).slice(-4) + c.suffix;
    c.next += 1;
    return n;
  };
  INV.create = (o) => {
    const S = T.s();
    const b = INV.build(o);
    if (!b.lines.length) return { ok: false, error: "No approved, billable, un-invoiced time found for that client and period." };
    if (b.mixedCurrency) return { ok: false, error: "The selected projects bill in different currencies. Create one invoice per currency." };
    const cl = T.client(o.clientId);
    const cfg = S.settings.invoice;
    const tax = Math.round(b.subtotal * ((o.taxPct || 0) / 100) * 100) / 100;
    const issue = o.issue || T.today();
    const inv = { id: o.id || T.id("inv"), number: INV.number(), clientId: o.clientId, projectIds: T.uniq(b.lines.map((l) => l.projectId)), from: o.from, to: o.to, lines: b.lines.map((l) => ({ projectId: l.projectId, userId: l.userId, desc: l.desc, minutes: l.minutes, rate: l.rate, amount: l.amount })), keys: [].concat.apply([], b.lines.map((l) => l.keys)), currency: b.currency, subtotal: b.subtotal, taxPct: o.taxPct || 0, tax, total: Math.round((b.subtotal + tax) * 100) / 100, status: "Draft", issue, due: D.addDays(issue, cl && cl.paymentTerms != null ? cl.paymentTerms : cfg.dueDays), received: 0, paidOn: "", createdBy: o.by || T.session.uid, notes: o.notes != null ? o.notes : cfg.notes, createdAt: T.now() };
    S.invoices.unshift(inv);
    T.audit("Invoice created", "Invoice", inv.number + " for " + (cl ? cl.name : ""));
    T.save();
    return { ok: true, inv };
  };
  INV.send = (id, by) => {
    const inv = T.byId(T.s().invoices, id);
    if (!inv || inv.status !== "Draft") return { ok: false, error: "Only draft invoices can be sent." };
    inv.status = "Sent";
    inv.sentAt = T.now();
    const cl = T.client(inv.clientId);
    if (T.s().settings.invoice.sendMail && T.s().settings.notifications.invoiceMail) {
      T.notify({ key: "sys-invoice", to: [by], ctx: { clientName: cl ? cl.name : "" }, subject: "Invoice " + inv.number + " sent to " + (cl ? cl.email : "client"), body: "Invoice " + inv.number + " for " + T.money(inv.total, inv.currency) + " was e-mailed to " + (cl ? cl.name + " &lt;" + cl.email + "&gt;" : "the client") + ". Due " + T.fd(inv.due) + ".", channel: "Email" });
    }
    T.save();
    return { ok: true };
  };
  INV.receive = (id, amount, date) => {
    const inv = T.byId(T.s().invoices, id);
    if (!inv || inv.status === "Draft") return { ok: false, error: "Send the invoice before recording a payment." };
    if (!(amount > 0)) return { ok: false, error: "Enter the amount received." };
    if (inv.received + amount > inv.total + 0.005) return { ok: false, error: "The amount exceeds the outstanding balance of " + T.money(inv.total - inv.received, inv.currency) + "." };
    inv.received = Math.round((inv.received + amount) * 100) / 100;
    inv.paidOn = date || T.today();
    T.save();
    return { ok: true };
  };
  INV.remove = (id) => {
    const S = T.s();
    const inv = T.byId(S.invoices, id);
    if (!inv || inv.status !== "Draft") return { ok: false, error: "Only draft invoices can be deleted." };
    S.invoices = S.invoices.filter((x) => x.id !== id);
    T.save();
    return { ok: true };
  };
  INV.credit = (id, reason) => {
    const S = T.s();
    const inv = T.byId(S.invoices, id);
    if (!inv || inv.status === "Draft") return { ok: false, error: "Credit notes are issued against sent invoices." };
    if (S.invoices.some((x) => x.creditFor === id)) return { ok: false, error: "A credit note already exists for " + inv.number + "." };
    if (!String(reason || "").trim()) return { ok: false, error: "Enter a reason for the credit note." };
    const cn = { id: T.id("inv"), number: "CN-" + inv.number.replace(/^INV-/, ""), creditFor: id, clientId: inv.clientId, projectIds: inv.projectIds, from: inv.from, to: inv.to, lines: inv.lines.map((l) => Object.assign({}, l, { amount: -l.amount })), keys: [], currency: inv.currency, subtotal: -inv.subtotal, taxPct: inv.taxPct, tax: -inv.tax, total: -inv.total, status: "Sent", issue: T.today(), due: T.today(), received: 0, paidOn: "", createdBy: T.session.uid, notes: reason, createdAt: T.now() };
    inv.creditedBy = cn.number;
    S.invoices.unshift(cn);
    T.save();
    return { ok: true, cn };
  };
  INV.overdueDays = (inv) => (inv.status === "Sent" && inv.received < inv.total && inv.due < T.today() && !inv.creditFor ? D.diffDays(inv.due, T.today()) : 0);
  INV.displayStatus = (inv) => (inv.received >= inv.total && inv.total > 0 ? "Paid" : INV.overdueDays(inv) ? "Overdue" : inv.status);
  INV.pdf = (inv) => {
    const doc = T.pdf.doc({ landscape: false });
    const cl = T.client(inv.clientId) || {};
    const org = T.s().settings.features.org;
    const BLUE = [0, 0.353, 0.62];
    doc.rect(0, 0, doc.W, 90, BLUE);
    doc.text(40, 42, inv.creditFor ? "CREDIT NOTE" : "INVOICE", { size: 22, bold: true, color: [1, 1, 1] });
    doc.text(40, 64, inv.number, { size: 11, color: [0.85, 0.92, 1] });
    doc.text(doc.W - 40, 42, org.name, { size: 12, bold: true, color: [1, 1, 1], align: "right" });
    doc.text(doc.W - 40, 58, org.address, { size: 8, color: [0.85, 0.92, 1], align: "right" });
    doc.text(40, 120, "Bill to", { size: 8, bold: true, color: [0.4, 0.4, 0.4] });
    doc.text(40, 134, cl.name || "", { size: 11, bold: true });
    doc.text(40, 148, cl.address || cl.address1 || "", { size: 9 });
    doc.text(40, 160, cl.email || "", { size: 9 });
    doc.text(doc.W - 40, 120, "Issue date: " + T.fd(inv.issue), { size: 9, align: "right" });
    doc.text(doc.W - 40, 134, "Due date: " + T.fd(inv.due), { size: 9, align: "right" });
    doc.text(doc.W - 40, 148, "Period: " + T.fd(inv.from) + " to " + T.fd(inv.to), { size: 9, align: "right" });
    let y = 195;
    doc.rect(40, y - 12, doc.W - 80, 20, [0.75, 0.867, 0.957]);
    doc.text(46, y, "Description", { size: 8.5, bold: true, color: BLUE });
    doc.text(330, y, "Hours", { size: 8.5, bold: true, color: BLUE, align: "right" });
    doc.text(410, y, "Rate", { size: 8.5, bold: true, color: BLUE, align: "right" });
    doc.text(doc.W - 46, y, "Amount", { size: 8.5, bold: true, color: BLUE, align: "right" });
    y += 22;
    inv.lines.forEach((l) => {
      if (y > 740) {
        doc.page();
        y = 60;
      }
      doc.text(46, y, T.trunc(l.desc, 62), { size: 8.5 });
      doc.text(330, y, (l.minutes / 60).toFixed(2), { size: 8.5, align: "right" });
      doc.text(410, y, T.money(l.rate, inv.currency), { size: 8.5, align: "right" });
      doc.text(doc.W - 46, y, T.money(l.amount, inv.currency), { size: 8.5, align: "right" });
      doc.line(40, y + 5, doc.W - 40, y + 5, [0.9, 0.9, 0.9]);
      y += 17;
    });
    y += 10;
    doc.text(doc.W - 150, y, "Subtotal", { size: 9 });
    doc.text(doc.W - 46, y, T.money(inv.subtotal, inv.currency), { size: 9, align: "right" });
    y += 15;
    doc.text(doc.W - 150, y, "Tax (" + inv.taxPct + "%)", { size: 9 });
    doc.text(doc.W - 46, y, T.money(inv.tax, inv.currency), { size: 9, align: "right" });
    y += 18;
    doc.text(doc.W - 150, y, "Total", { size: 11, bold: true });
    doc.text(doc.W - 46, y, T.money(inv.total, inv.currency), { size: 11, bold: true, align: "right" });
    y += 36;
    doc.text(40, y, "Notes", { size: 8, bold: true, color: [0.4, 0.4, 0.4] });
    doc.text(40, y + 14, T.trunc(inv.notes || "", 110), { size: 8.5 });
    doc.text(40, y + 40, "Bank: " + org.bank + " | Account " + org.account + " | SWIFT " + org.swift, { size: 8, color: [0.4, 0.4, 0.4] });
    return doc.build();
  };
})();
