/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: Administration - Clients, Projects, Tasks, Activities, with bulk import and custom fields.
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;
  const h = T.h;
  const e = T.e;
  const U = T.ui;
  const P = T.P;
  const C = T.C;

  const uid = () => T.session.uid;
  const S = () => T.s();
  const can = (cap, pid, msg) => P.guard(cap, pid, msg || "Your role does not allow this action.");
  const nextCode = (prefix, list) => prefix + "-" + ("0000" + (list.length + 1)).slice(-4);

  /* ---------- custom fields ---------- */
  T.cf = {
    list: (cat) => (T.has("customFields") ? S().customFields.filter((f) => f.category === cat) : []),
    inputs: (cat, vals) => {
      const fs = T.cf.list(cat);
      if (!fs.length) return "";
      return (
        '<h3 class="t-sec-t">Custom fields</h3><div class="t-cols t-cols-2">' +
        fs.map((f) => {
          const v = (vals || {})[f.id];
          const dis = f.editableBy === "Admin" && !P.isAdmin(uid());
          const nm = "cf_" + f.id;
          let ctl;
          if (f.type === "Dropdown") ctl = U.sel(nm, [{ value: "", label: "" }].concat(f.options.map((o) => ({ value: o, label: o }))), v == null ? "" : v, { disabled: dis }).s;
          else if (f.type === "Yes/No") ctl = U.tog(nm, !!v, { disabled: dis }).s;
          else if (f.type === "Person") ctl = U.sel(nm, [{ value: "", label: "" }].concat(T.activeUsers().map((u) => ({ value: u.id, label: u.name }))), v == null ? "" : v, { disabled: dis }).s;
          else if (f.type === "Date") ctl = U.date(nm, v, { disabled: dis }).s;
          else ctl = U.in(nm, v == null ? "" : v, { type: f.type === "Number" ? "number" : "text", disabled: dis }).s;
          return U.fld(f.name, T.raw(ctl), { req: f.required, err: nm, hint: dis ? "Only administrators can edit this field." : "" }).s;
        }).join("") +
        "</div>"
      );
    },
    read: (cat, v, errs, prev) => {
      const out = Object.assign({}, prev || {});
      T.cf.list(cat).forEach((f) => {
        const nm = "cf_" + f.id;
        if (f.editableBy === "Admin" && !P.isAdmin(uid())) return;
        let x = v[nm];
        if (f.type === "Yes/No") x = !!x;
        else if (f.type === "Date") {
          const d = U.dv(x);
          if (d.bad) errs[nm] = "Enter a valid date.";
          x = d.iso;
        } else if (f.type === "Number" && x !== "" && x != null && isNaN(Number(x))) errs[nm] = "Enter a number.";
        if (f.required && (x === "" || x == null)) errs[nm] = f.name + " is required.";
        out[f.id] = x;
      });
      return out;
    },
  };

  /* ---------- bulk import (shared by clients, projects, tasks, activities) ---------- */
  T.bulk = (o) => {
    if (!T.has("bulk")) return U.upgradePrompt("bulk");
    const box = (inner) => '<p class="t-muted">' + e(o.help || "Download the sample file, fill it in and upload it.") + " Maximum " + (o.limit || 1000).toLocaleString("en-US") + " rows per file.</p><div class=\"t-bulk-a\">" + U.btn("Download sample file", "adm-bulk-sample", { sec: true, icon: "download" }).s + U.btn("Choose file (.xlsx, .csv)", "adm-bulk-pick", { primary: true, icon: "upload" }).s + '</div><div id="bulk-res">' + (inner || "") + "</div>";
    const hd = U.modal({ title: o.title, size: "lg", body: T.raw(box("")), actions: [{ label: "Close", primary: true }] });
    T.bulkCtx = { o, hd, box };
  };
  T.act("adm-bulk-sample", () => {
    const o = T.bulkCtx.o;
    T.dlXlsx(o.sampleName + ".xlsx", [o.headers].concat(o.sample), "Sample");
    T.ok("Sample file downloaded.");
  });
  T.act("adm-bulk-pick", async () => {
    const { o, hd } = T.bulkCtx;
    const files = await T.pickFile(".xlsx,.csv", false);
    if (!files.length) return;
    const res = hd.body.querySelector("#bulk-res");
    let rows;
    try {
      rows = await T.readTable(files[0]);
    } catch (er) {
      res.innerHTML = '<div class="t-note t-note-error">' + e(er.message) + "</div>";
      return;
    }
    const head = (rows[0] || []).map((x) => String(x).trim());
    const missing = o.required.filter((c) => !head.includes(c));
    if (missing.length) {
      res.innerHTML = '<div class="t-note t-note-error">The file is missing the column(s): ' + e(missing.join(", ")) + ". Download the sample file for the exact headers.</div>";
      return;
    }
    const data = rows.slice(1);
    if (!data.length) {
      res.innerHTML = '<div class="t-note t-note-error">The file has no records.</div>';
      return;
    }
    if (data.length > (o.limit || 1000)) {
      res.innerHTML = '<div class="t-note t-note-error">The file has ' + data.length + " records. The maximum is " + (o.limit || 1000) + ".</div>";
      return;
    }
    const errs = [];
    let ok = 0;
    const seen = {};
    data.forEach((r, i) => {
      const obj = {};
      head.forEach((c, j) => (obj[c] = String(r[j] == null ? "" : r[j]).trim()));
      const msgs = o.validate(obj, seen);
      if (msgs.length) return errs.push("Row " + (i + 2) + ": " + msgs.join(" "));
      o.commit(obj);
      ok++;
    });
    T.commit((s) => s.imports.unshift({ id: T.id("imp"), at: T.now(), by: uid(), entity: o.entity, file: files[0].name, ok, failed: errs.length }));
    T.audit("Bulk " + (o.update ? "update" : "import"), o.entity, ok + " of " + data.length + " records from " + files[0].name);
    T.save();
    res.innerHTML = "<p><b>Status : " + ok + " of " + data.length + " records are updated.</b>" + (errs.length ? " Message : 'Below records are not completed, Please check, validate, and try to import again.'" : "") + "</p>" + (errs.length ? '<ul class="t-note t-note-error t-bulk-err">' + errs.slice(0, 50).map((x) => "<li>" + e(x) + "</li>").join("") + (errs.length > 50 ? "<li>and " + (errs.length - 50) + " more</li>" : "") + "</ul>" : '<div class="t-note t-note-success">Every record was imported.</div>');
    T.render();
  });

  /* ---------- list head ---------- */
  const head = (title, crumbs, btns) => U.pageHead(title, { crumbs, actions: btns });
  const yesNo = (v) => (v ? "Yes" : "No");
  const archBtn = (st, key) => U.btn(st[key] ? "Show active" : "Archive", "adm-arch-view", { sec: true, a: { "data-k": key }, icon: "archive" });
  const view = (T.rt.adm = { clients: { arch: false }, projects: { arch: false }, tasks: { tab: "tasks", arch: false }, activities: {} });
  T.act("adm-arch-view", (el) => {
    view[el.getAttribute("data-k")].arch = !view[el.getAttribute("data-k")].arch;
    T.render();
  });

  /* ================= Clients ================= */
  const clientFields = (c) => ({ name: c.name, code: c.code || "", description: c.description || "", website: c.website || "", address: c.address || "", address2: c.address2 || "", city: c.city || "", state: c.state || "", country: c.country || "", postal: c.postal || "", currency: c.currency || S().settings.general.currency, paymentTerms: c.paymentTerms == null ? 30 : c.paymentTerms, contact: c.contact || "", email: c.email || "", phone: c.phone || "" });
  T.def("admin/clients", {
    title: T.titleP("client"),
    perm: () => P.can(uid(), "clients.view"),
    render: () => {
      const st = view.clients;
      const rows = S().clients.filter((c) => !!c.archived === st.arch);
      const cols = [
        { k: "n", label: T.title("client") + " Name", get: (r) => r.name },
        { k: "c", label: "Contact Person", get: (r) => r.contact },
        { k: "e", label: "Email", get: (r) => r.email },
        { k: "p", label: "Phone", get: (r) => r.phone },
        { k: "co", label: "Country", get: (r) => r.country },
        { k: "pr", label: T.titleP("project"), get: (r) => S().projects.filter((p) => p.clientId === r.id).length, sortVal: (r) => S().projects.filter((p) => p.clientId === r.id).length, align: "right" },
        { k: "s", label: "Status", get: (r) => (r.archived ? "Archived" : r.status), html: (r) => T.status(r.archived ? "Archived" : r.status) },
      ];
      T.cf.list("Clients").forEach((f) => cols.splice(cols.length - 1, 0, { k: "cf" + f.id, label: f.name, get: (r) => (r.custom || {})[f.id] || "" }));
      const edit = can0("clients.edit");
      return h`<div class="t-page">${head(T.titleP("client"), "Administration > " + T.titleP("client"), h`${edit ? U.btn("Add", "adm-cl-add", { primary: true, icon: "plus" }) : ""}${edit ? (T.has("bulk") ? U.btn("Add Bulk", "adm-cl-bulk", { sec: true }) : U.btn("Add Bulk", "upgrade", { sec: true, a: { "data-f": "bulk" } })) : ""}${edit ? (T.has("bulk") ? U.btn("Update Bulk", "adm-cl-bulk-upd", { sec: true }) : U.btn("Update Bulk", "upgrade", { sec: true, a: { "data-f": "bulk" } })) : ""}${U.ib("download", "Export to Excel", "grid-export", { "data-grid": "clients", "data-file": "Clients" })}${archBtn(st, "clients")}${edit ? U.btn("Delete", "adm-cl-del-bulk", { sec: true, icon: "trash" }) : ""}`)}${U.grid({ id: "clients", cols, rows, rowId: (r) => r.id, sel: edit, actions: (r) => (edit ? h`${U.ib("edit", "Edit " + r.name, "adm-cl-edit", { "data-id": r.id })}${U.ib("archive", (r.archived ? "Unarchive " : "Archive ") + r.name, "adm-cl-arch", { "data-id": r.id })}${U.ib("trash", "Delete " + r.name, "adm-cl-del", { "data-id": r.id }, "danger")}` : ""), empty: "No Data Available" })}</div>`;
    },
  });
  const can0 = (cap) => P.can(uid(), cap);
  T.act("adm-cl-add", () => clientPanel(null));
  T.act("adm-cl-edit", (el) => clientPanel(T.client(el.getAttribute("data-id"))));
  const CL = { step: 0, data: {}, id: null, docs: [], custom: {}, hd: null };
  const clientPanel = (c) => {
    if (!can("clients.edit")) return;
    CL.step = 0;
    CL.id = c ? c.id : null;
    CL.data = c ? clientFields(c) : clientFields({ name: "" });
    CL.docs = c ? (c.docs || []).slice() : [];
    CL.custom = c ? Object.assign({}, c.custom) : {};
    CL.hd = U.panel({ title: c ? "Edit " + T.title("client") : "Add " + T.title("client"), size: "md", body: T.raw(clStep()) });
  };
  const clStep = () => {
    const d = CL.data;
    const sel = (name, opts, v) => U.sel(name, opts, v).s;
    let body;
    if (CL.step === 0)
      body =
        '<div class="t-cols t-cols-2">' + U.fld(T.title("client") + " Name", U.in("name", d.name, { maxlength: 80 }), { req: true, err: "name" }).s + U.fld(T.title("client") + " ID / Code", U.in("code", d.code, { maxlength: 20 }), { err: "code" }).s + "</div>" +
        U.fld(T.title("client") + " Description", U.ta("description", d.description, { rows: 2 }), { err: "description" }).s + U.fld("Website", U.in("website", d.website, { ph: "https://" }), { err: "website" }).s +
        '<div class="t-cols t-cols-2">' + U.fld("Address 1", U.in("address", d.address)).s + U.fld("Address 2", U.in("address2", d.address2)).s + U.fld("City", U.in("city", d.city)).s + U.fld("State", U.in("state", d.state)).s + U.fld("Country", U.in("country", d.country)).s + U.fld("Postal Code", U.in("postal", d.postal)).s + U.fld("Currency", T.raw(sel("currency", T.CURRENCIES, d.currency))).s + U.fld("Payment Terms (days)", U.in("paymentTerms", d.paymentTerms, { type: "number", min: 0, max: 365 }), { err: "paymentTerms", hint: "Used for the invoice due date." }).s + "</div>" + T.cf.inputs("Clients", CL.custom);
    else if (CL.step === 1) body = '<div class="t-cols t-cols-2">' + U.fld("Contact Name", U.in("contact", d.contact), { err: "contact" }).s + U.fld("Email", U.in("email", d.email, { type: "email" }), { err: "email", hint: "Invoices are sent to this address." }).s + U.fld("Phone", U.in("phone", d.phone), { err: "phone" }).s + "</div>";
    else
      body = '<p class="t-muted">Attach contracts or NDAs (pdf, docx, xlsx, png; 5 MB each).</p>' + (CL.docs.length ? '<ul class="t-doclist">' + CL.docs.map((x, i) => "<li>" + T.icon("file", 14).s + " " + e(x.name) + ' <span class="t-muted">' + e(T.fileSize(x.size)) + "</span>" + U.ib("x", "Remove " + x.name, "adm-cl-doc-rm", { "data-i": i }).s + "</li>").join("") + "</ul>" : '<div class="t-empty"><div class="t-empty-t">No documents</div></div>') + U.btn("Upload document", "adm-cl-doc-add", { sec: true, icon: "upload" }).s;
    const last = CL.step === 2;
    return U.steps(["General Details", "Contact", "Document"], CL.step).s + '<div id="cl-body">' + body + '</div><div class="t-pnl-foot">' + (CL.step ? U.btn("Back", "adm-cl-back", { sec: true }).s : "") + '<span class="t-sp"></span>' + U.btn("Cancel", "adm-cl-cancel", { sec: true }).s + U.btn(last ? (CL.id ? "Save " + T.title("client") : "Add " + T.title("client")) : "Save and Continue", last ? "adm-cl-save" : "adm-cl-next", { primary: true }).s + "</div>";
  };
  const clRead = () => Object.assign(CL.data, U.readForm ? {} : {}, readInto(CL.hd.body, CL.data));
  const readInto = (root, base) => {
    const v = TS.ui.readForm(root);
    const out = {};
    Object.keys(base).forEach((k) => k in v && (out[k] = v[k]));
    return out;
  };
  const clValidate = (errs) => {
    const d = CL.data;
    const name = String(d.name || "").trim();
    if (!name) errs.name = T.title("client") + " name is required.";
    else if (S().clients.some((c) => c.id !== CL.id && c.name.toLowerCase() === name.toLowerCase())) errs.name = "A " + T.title("client").toLowerCase() + " with this name already exists.";
    if (d.code && S().clients.some((c) => c.id !== CL.id && c.code && c.code.toLowerCase() === String(d.code).toLowerCase())) errs.code = "This code is already used.";
    if (d.website && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(d.website)) errs.website = "Enter a full web address starting with http:// or https://.";
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) errs.email = "Enter a valid e-mail address.";
    const pt = Number(d.paymentTerms);
    if (d.paymentTerms === "" || isNaN(pt) || pt < 0 || pt > 365) errs.paymentTerms = "Enter 0 to 365 days.";
  };
  const clShow = () => {
    CL.hd.body.innerHTML = clStep();
  };
  T.act("adm-cl-next", () => {
    const errs = {};
    clRead();
    CL.custom = T.cf.read("Clients", TS.ui.readForm(CL.hd.body), errs, CL.custom);
    clValidate(errs);
    const stepKeys = CL.step === 0 ? ["name", "code", "website", "paymentTerms"].concat(Object.keys(errs).filter((k) => k.indexOf("cf_") === 0)) : ["email"];
    const mine = {};
    stepKeys.forEach((k) => errs[k] && (mine[k] = errs[k]));
    if (!U.showErrors(CL.hd.body, mine)) return;
    CL.step++;
    clShow();
  });
  T.act("adm-cl-back", () => {
    clRead();
    CL.step--;
    clShow();
  });
  T.act("adm-cl-cancel", () => CL.hd.close());
  T.act("adm-cl-doc-add", async () => {
    const f = await T.pickFile(".pdf,.docx,.xlsx,.png,.jpg", true);
    f.forEach((x) => {
      if (x.size > 5 * 1048576) return T.err(x.name + " is larger than 5 MB.");
      CL.docs.push({ name: x.name, size: x.size });
    });
    clShow();
  });
  T.act("adm-cl-doc-rm", (el) => {
    CL.docs.splice(Number(el.getAttribute("data-i")), 1);
    clShow();
  });
  T.act("adm-cl-save", () => {
    const errs = {};
    const prev = CL.id ? T.client(CL.id) : null;
    clRead();
    clValidate(errs);
    if (Object.keys(errs).length) {
      CL.step = errs.email ? 1 : 0;
      clShow();
      return U.showErrors(CL.hd.body, errs);
    }
    T.commit((s) => {
      const d = CL.data;
      const rec = { name: String(d.name).trim(), code: d.code, description: d.description, website: d.website, address: d.address, address2: d.address2, city: d.city, state: d.state, country: d.country, postal: d.postal, currency: d.currency, paymentTerms: Number(d.paymentTerms), contact: d.contact, email: d.email, phone: d.phone, docs: CL.docs, custom: CL.custom };
      if (prev) Object.assign(s.clients.find((c) => c.id === prev.id), rec);
      else s.clients.push(Object.assign({ id: T.id("c"), status: "Active", archived: false }, rec));
    });
    T.audit(prev ? "Client updated" : "Client added", "Client", CL.data.name);
    T.save();
    CL.hd.close();
    T.ok(T.title("client") + " " + (prev ? "updated." : "added."));
  });
  T.act("adm-cl-arch", (el) => {
    if (!can("clients.edit")) return;
    const c = T.client(el.getAttribute("data-id"));
    T.commit(() => (c.archived = !c.archived));
    T.audit(c.archived ? "Client archived" : "Client unarchived", "Client", c.name);
    T.ok(c.name + (c.archived ? " archived." : " is active again."));
  });
  const delClients = async (ids) => {
    if (!can("clients.edit")) return;
    if (!ids.length) return T.err("Select at least one " + T.title("client").toLowerCase() + ".");
    const blocked = ids.filter((id) => S().projects.some((p) => p.clientId === id));
    const ok = ids.filter((id) => !blocked.includes(id));
    if (!(await U.confirm({ title: "Delete " + T.titleP("client").toLowerCase(), message: "Delete " + T.plural(ok.length, T.title("client").toLowerCase()) + "?" + (blocked.length ? " " + blocked.map((b) => T.client(b).name).join(", ") + " cannot be deleted because " + (blocked.length > 1 ? "they have" : "it has") + " projects. Archive instead." : "") + " This cannot be undone.", confirmLabel: "Delete", danger: true }))) return;
    T.commit((s) => (s.clients = s.clients.filter((c) => !ok.includes(c.id))));
    T.audit("Clients deleted", "Client", ok.length + " deleted");
    if (U.gridState("clients")) U.gridState("clients").sel = {};
    ok.length ? T.ok(T.plural(ok.length, T.title("client").toLowerCase()) + " deleted.") : T.err("Nothing deleted: the selected " + T.titleP("client").toLowerCase() + " have projects.");
  };
  T.act("adm-cl-del", (el) => delClients([el.getAttribute("data-id")]));
  T.act("adm-cl-del-bulk", () => delClients(U.gridSelected("clients")));
  const clientBulk = (update) => {
    if (!can("clients.edit")) return;
    T.bulk({
      title: update ? "Update Bulk " + T.titleP("client") : "Add Bulk " + T.titleP("client"),
      entity: "Clients",
      update,
      sampleName: update ? "Update_Clients_Sample" : "Add_Clients_Sample",
      headers: ["Client Name", "Client Code", "Contact Name", "Email", "Phone", "Country", "Currency", "Payment Terms"],
      sample: [["Contoso Retail", "CON", "Ana Ruiz", "ana@contoso.test", "512-555-0140", "United States", "USD", "30"]],
      required: ["Client Name"],
      validate: (r, seen) => {
        const m = [];
        const n = r["Client Name"].toLowerCase();
        if (!n) m.push("Client Name is required.");
        if (seen[n]) m.push("Client Name appears twice in the file.");
        seen[n] = true;
        const ex = S().clients.find((c) => c.name.toLowerCase() === n);
        if (!update && ex) m.push("The client '" + r["Client Name"] + "' already exists.");
        if (update && !ex) m.push("The client '" + r["Client Name"] + "' does not exist.");
        if (r.Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.Email)) m.push("Email is not valid.");
        if (r.Currency && !T.CURRENCIES.includes(r.Currency)) m.push("Currency '" + r.Currency + "' is not supported.");
        if (r["Payment Terms"] && isNaN(Number(r["Payment Terms"]))) m.push("Payment Terms must be a number of days.");
        return m;
      },
      commit: (r) =>
        T.commit((s) => {
          const ex = s.clients.find((c) => c.name.toLowerCase() === r["Client Name"].toLowerCase());
          const rec = { name: r["Client Name"], code: r["Client Code"] || (ex && ex.code) || "", contact: r["Contact Name"] || (ex && ex.contact) || "", email: r.Email || (ex && ex.email) || "", phone: r.Phone || (ex && ex.phone) || "", country: r.Country || (ex && ex.country) || "", currency: r.Currency || (ex && ex.currency) || s.settings.general.currency, paymentTerms: r["Payment Terms"] ? Number(r["Payment Terms"]) : ex ? ex.paymentTerms : 30 };
          if (ex) Object.assign(ex, rec);
          else s.clients.push(Object.assign({ id: T.id("c"), status: "Active", archived: false, description: "", website: "", address: "", address2: "", city: "", state: "", postal: "", docs: [], custom: {} }, rec));
        }),
    });
  };
  T.act("adm-cl-bulk", () => clientBulk(false));
  T.act("adm-cl-bulk-upd", () => clientBulk(true));

  /* ================= Projects ================= */
  const hoursTxt = (m) => (m ? T.hm(m) : "");
  T.def("admin/projects", {
    title: T.titleP("project"),
    perm: () => P.can(uid(), "projects.view"),
    render: (r) => {
      const st = view.projects;
      const facts = C.facts();
      const adm = can0("projects.edit");
      const rows = S().projects.filter((p) => !!p.archived === st.arch).filter((p) => P.can(uid(), "projects.view") && (P.isAdmin(uid()) || P.role(uid()) === "Project Coordinator" || P.reportScope(uid()).includes(p.id)));
      const stats = {};
      rows.forEach((p) => (stats[p.id] = C.projectStats(p.id, facts)));
      const cols = [
        { k: "cl", label: T.title("client") + " Name", get: (p) => (T.client(p.clientId) || {}).name },
        { k: "n", label: T.title("project") + " Name", get: (p) => p.name },
        { k: "c", label: T.title("project") + " Code", get: (p) => p.code },
        { k: "pm", label: T.title("project") + " Manager", get: (p) => T.uname(p.pmId) },
        { k: "sd", label: "Start Date", get: (p) => T.fd(p.start), sortVal: (p) => p.start },
        { k: "ed", label: "End Date", get: (p) => T.fd(p.end), sortVal: (p) => p.end || "9999" },
        { k: "al", label: "Allocated Hours", get: (p) => hoursTxt(p.allocated), sortVal: (p) => p.allocated, align: "right" },
        { k: "tr", label: "Tracked", get: (p) => T.hm(stats[p.id].tracked), sortVal: (p) => stats[p.id].tracked, align: "right", html: (p) => { const s = stats[p.id]; return T.raw('<span title="' + (s.allocated ? Math.round(s.pct * 100) + "% of allocated hours" : "No allocation set") + '">' + e(T.hm(s.tracked)) + "</span>" + (s.allocated ? U.pct(s.pct, s.level === "none" ? "ok" : s.level).s : "")); } },
        { k: "bl", label: "Billable", get: (p) => yesNo(p.billable) },
        { k: "s", label: "Status", get: (p) => (p.archived ? "Archived" : p.status), html: (p) => T.status(p.archived ? "Archived" : p.status) },
      ];
      T.cf.list("Projects").forEach((f) => cols.splice(cols.length - 1, 0, { k: "cf" + f.id, label: f.name, get: (p) => (p.custom || {})[f.id] || "" }));
      const open = r.query.open;
      if (open && T.project(open) && !T.rt.admOpened) T.rt.admOpened = open;
      return h`<div class="t-page">${head(T.titleP("project"), "Administration > " + T.titleP("project"), h`${adm ? U.btn("Add", "adm-pj-add", { primary: true, icon: "plus" }) : ""}${adm ? (T.has("bulk") ? U.btn("Add Bulk", "adm-pj-bulk", { sec: true }) : U.btn("Add Bulk", "upgrade", { sec: true, a: { "data-f": "bulk" } })) : ""}${adm ? (T.has("bulk") ? U.btn("Update Bulk", "adm-pj-bulk-upd", { sec: true }) : U.btn("Update Bulk", "upgrade", { sec: true, a: { "data-f": "bulk" } })) : ""}${U.ib("download", "Export to Excel", "grid-export", { "data-grid": "projects", "data-file": "Projects" })}${archBtn(st, "projects")}${adm && T.has("deleteProjects") ? U.btn("Delete", "adm-pj-del-bulk", { sec: true, icon: "trash" }) : ""}`)}${U.grid({ id: "projects", cols, rows, rowId: (p) => p.id, sel: adm && T.has("deleteProjects"), actions: (p) => h`${P.can(uid(), "projects.edit", p.id) ? h`${U.ib("edit", "Edit " + p.name, "adm-pj-edit", { "data-id": p.id })}${U.ib("archive", (p.archived ? "Unarchive " : "Archive ") + p.name, "adm-pj-arch", { "data-id": p.id })}${T.has("disableProjects") ? U.ib("pause", (p.status === "Active" ? "Disable " : "Enable ") + p.name, "adm-pj-toggle", { "data-id": p.id }) : ""}${T.has("deleteProjects") ? U.ib("trash", "Delete " + p.name, "adm-pj-del", { "data-id": p.id }, "danger") : ""}` : U.ib("eye", "View " + p.name, "adm-pj-edit", { "data-id": p.id })}`, empty: "No Data Available" })}</div>`;
    },
    after: () => {
      if (T.rt.admOpened) {
        const id = T.rt.admOpened;
        T.rt.admOpened = null;
        projectPanel(T.project(id));
      }
    },
  });
  const PF = { tab: "general", d: {}, id: null, hd: null, ro: false };
  const projDefaults = () => ({ clientId: "", name: "", code: "", desc: "", start: T.today(), end: "", allocated: 0, budgetAmount: 0, dept: "", programManagerId: "", pmId: "", observers: [], approvers: ["Project Manager"], workflowId: "", autoApprove: false, globalTask: false, billable: false, tm: false, attachments: [], custom: {}, team: [], billing: { method: "flat", rate: 0, currency: S().settings.general.currency, userRates: {}, activityRates: {}, roleRates: {} }, tasks: [], kind: "office" });
  const projectPanel = (p) => {
    PF.id = p ? p.id : null;
    PF.ro = !!p && !P.can(uid(), "projects.edit", p.id);
    if (!p && !can("projects.edit")) return;
    PF.d = p ? T.clone(p) : projDefaults();
    PF.d.billing = Object.assign({ method: "flat", rate: 0, currency: S().settings.general.currency, userRates: {}, activityRates: {}, roleRates: {} }, PF.d.billing);
    PF.d.approvers = PF.d.approvers && PF.d.approvers.length ? PF.d.approvers : ["Project Manager"];
    PF.d.tasks = [];
    PF.tab = "general";
    PF.hd = U.panel({ title: p ? (PF.ro ? "View " : "Edit ") + T.title("project") : "Add " + T.title("project"), size: "xl", body: T.raw(pfView()) });
  };
  const pfTabs = [
    { id: "general", label: "General" },
    { id: "people", label: "People" },
    { id: "tasks", label: "Tasks" },
    { id: "billing", label: "Billing" },
  ];
  const clientItems = () => S().clients.filter((c) => !c.archived).map((c) => ({ id: c.id, label: c.name }));
  const userItems = (list) => (list || T.activeUsers()).map((u) => ({ id: u.id, label: u.name, sub: u.role }));
  const pfBody = () => {
    const d = PF.d;
    const ro = PF.ro;
    const set = S().settings;
    if (PF.tab === "general")
      return (
        '<div class="t-cols t-cols-2">' + U.fld(T.title("client") + " Name", U.combo("clientId", clientItems(), d.clientId, { ph: "Select " + T.title("client"), disabled: ro }), { req: true, err: "clientId", hint: ro ? "" : undefined }).s + U.fld(T.title("project") + " Name", U.in("name", d.name, { maxlength: 80, disabled: ro }), { req: true, err: "name" }).s + U.fld(T.title("project") + " Code", U.in("code", d.code, { maxlength: 20, disabled: ro }), { req: set.features.customization.projectCodeMandatory, err: "code" }).s + U.fld("Department", U.sel("dept", [{ value: "", label: "" }].concat(S().departments.map((x) => ({ value: x.name, label: x.name }))), d.dept, { disabled: ro }), { err: "dept" }).s + "</div>" +
        U.fld(T.title("project") + " Description", U.ta("desc", d.desc, { rows: 2, disabled: ro })).s +
        '<div class="t-cols t-cols-3">' + U.fld(T.title("project") + " Start Date", U.date("start", d.start, { disabled: ro }), { req: true, err: "start" }).s + U.fld(T.title("project") + " End Date", U.date("end", d.end, { disabled: ro }), { req: T.has("projectEnd"), err: "end", hint: T.has("projectEnd") ? "Notifications go out 30 days before the end date." : T.lockTip("projectEnd") }).s + U.fld("Allocated Hours (Project Planned Hours)", U.in("allocated", d.allocated ? T.hm(d.allocated, true) : "", { ph: "hh:mm", disabled: ro }), { err: "allocated" }).s + "</div>" +
        (set.features.customization.enableProgramManager && T.has("programManager") ? U.fld("Program Manager", U.combo("programManagerId", [{ id: "", label: "(None)" }].concat(userItems(T.activeUsers().filter((u) => ["Program Manager", "Admin"].includes(u.role)))), d.programManagerId, { disabled: ro }), { err: "programManagerId" }).s : "") +
        '<div class="t-tgrow">' + [["autoApprove", "Auto Approve", "Timesheets for this project are approved the moment they are submitted.", null], ["globalTask", "Enable Global Task", "Global tasks can be logged against this project.", null], ["billable", "Billable", "Hours are billable and can be invoiced.", "billable"]].map((x) => '<div class="t-spec t-spec-tog"><div class="t-spec-l"><span>' + x[1] + "</span><small>" + x[2] + '</small></div><div class="t-spec-c">' + U.tog(x[0], !!d[x[0]], { feature: x[3], disabled: ro }).s + "</div></div>").join("") + "</div>" +
        '<div class="t-fld"><label class="t-lbl">Attachments</label>' + (d.attachments.length ? '<ul class="t-doclist">' + d.attachments.map((x, i) => "<li>" + T.icon("file", 14).s + " " + e(x.name) + ' <span class="t-muted">' + e(T.fileSize(x.size)) + "</span>" + (ro ? "" : U.ib("x", "Remove " + x.name, "pj-att-rm", { "data-i": i }).s) + "</li>").join("") + "</ul>" : '<div class="t-muted">No attachments</div>') + (ro ? "" : U.btn("Upload attachment", "pj-att-add", { sec: true, icon: "upload" }).s) + "</div>" + T.cf.inputs("Projects", d.custom)
      );
    if (PF.tab === "people") {
      const wf = S().workflows.filter((w) => w.status === "Active");
      return (
        '<div class="t-cols t-cols-2">' + U.fld(T.title("project") + " Manager", U.combo("pmId", userItems(T.activeUsers().filter((u) => ["Admin", "Program Manager", "Project Manager"].includes(u.role))), d.pmId, { disabled: ro }), { req: true, err: "pmId", info: "The manager approves timesheets when the approver is Project Manager. Add the manager to the team below to log time." }).s + U.fld(T.title("project") + " Observers", U.multi("observers", userItems(), d.observers, { ph: "Select observers", disabled: ro }), { info: "Observers can see the project's reports but cannot approve." }).s + "</div>" +
        U.fld("Approvers", T.raw('<div class="t-radios t-radios-v">' + U.radio("apprMode", "pm", d.approvers[0] !== "Workflow", "Project Manager", { a: { "data-change": "adm-pf-appr" } }).s + U.radio("apprMode", "wf", d.approvers[0] === "Workflow", "Approval Workflow", { a: { "data-change": "adm-pf-appr" } }).s + "</div>" + (d.approvers[0] === "Workflow" ? U.combo("workflowId", wf.map((w) => ({ id: w.id, label: w.name, sub: w.levels.length + " level(s)" })), d.workflowId, { ph: "Select workflow", disabled: ro }).s : "")), { req: true, err: "workflowId", hint: d.autoApprove ? "Auto Approve is on, so approvers are not used." : "" }).s +
        '<h3 class="t-sec-t">' + T.title("project") + ' Team Members</h3><table class="t-tbl t-tbl-s"><thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
        (d.team.length ? d.team.map((m, i) => "<tr><td>" + T.person(m.userId, 22).s + "</td><td>" + (ro ? e(m.role) : U.in("trole_" + i, m.role, { cls: "t-in-s", a: { "data-change": "adm-pf-role", "data-i": i }, label: "Role" }).s) + "</td><td>" + (ro ? T.status(m.status).s : U.sel("tst_" + i, ["Active", "Paused"], m.status, { cls: "t-sel-s", a: { "data-change": "adm-pf-mstat", "data-i": i }, label: "Member status" }).s) + '</td><td class="t-td-act">' + (ro ? "" : U.ib("trash", "Remove " + T.uname(m.userId), "adm-pf-mrm", { "data-i": i }, "danger").s) + "</td></tr>").join("") : '<tr><td colspan="4" class="t-td-empty">No members yet</td></tr>') + "</tbody></table>" + (ro ? "" : U.btn("+ Add Members", "adm-pf-madd", { sec: true }).s)
      );
    }
    if (PF.tab === "tasks") {
      const ex = PF.id ? S().tasks.filter((t) => t.projectId === PF.id) : [];
      return (
        (PF.id ? '<p class="t-muted">' + ex.length + " existing " + T.titleP("task").toLowerCase() + " on this project. Manage them in Administration > " + e(T.titleP("task")) + ".</p>" : "") +
        '<table class="t-tbl t-tbl-s"><thead><tr><th>' + e(T.title("task")) + " Name</th><th>Start</th><th>End</th><th>Allocated Hours</th><th>Assign To</th><th></th></tr></thead><tbody>" +
        (d.tasks.length ? d.tasks.map((t, i) => '<tr><td>' + U.in("tn_" + i, t.name, { cls: "t-in-s", a: { "data-change": "adm-pf-tf", "data-i": i, "data-f": "name" }, label: "Task name" }).s + "</td><td>" + U.date("ts_" + i, t.start, { a: { "data-change": "adm-pf-tf", "data-i": i, "data-f": "start" } }).s + "</td><td>" + U.date("te_" + i, t.end, { a: { "data-change": "adm-pf-tf", "data-i": i, "data-f": "end" } }).s + "</td><td>" + U.in("ta_" + i, t.allocated ? T.hm(t.allocated, true) : "", { cls: "t-in-s", ph: "hh:mm", a: { "data-change": "adm-pf-tf", "data-i": i, "data-f": "allocated" }, label: "Allocated hours" }).s + "</td><td>" + U.multi("tas_" + i, userItems(d.team.map((m) => T.user(m.userId)).filter(Boolean)), t.assignees, { ph: "Everyone", a: { "data-change": "adm-pf-tf", "data-i": i, "data-f": "assignees" } }).s + "</td><td>" + (ro ? "" : U.ib("trash", "Remove task row", "adm-pf-trm", { "data-i": i }, "danger").s) + "</td></tr>").join("") : '<tr><td colspan="6" class="t-td-empty">No tasks added here</td></tr>') + "</tbody></table>" + (ro ? "" : U.btn("+ Add task", "adm-pf-tadd", { sec: true }).s)
      );
    }
    const b = d.billing;
    const methods = [["flat", "Flat project hourly rate", null], ["individual", "Individual (user-specific) rate", "userRates"], ["individualOnsite", "Individual with Onsite Rate", "onsite"], ["activity", "Individual activity rates", "activities"]];
    const bill = d.billable;
    return (
      (!bill ? U.note("This project is non-billable. Turn on Billable on the General tab to bill hours.", "warn").s : "") +
      '<div class="t-cols t-cols-2">' + U.fld("Billing method", T.raw(U.sel("bmethod", methods.map((m) => ({ value: m[0], label: m[1] + (m[2] && !T.has(m[2]) ? " (" + T.planFor(m[2]) + ")" : "") })), b.method, { disabled: ro || !bill, a: { "data-change": "adm-pf-bm" } }).s), { err: "bmethod" }).s + U.fld("Currency", T.raw(U.sel("bcur", T.CURRENCIES, b.currency, { disabled: ro || !bill }).s)).s + U.fld(b.method === "flat" ? "Hourly Rate" : "Default Hourly Rate", U.in("brate", b.rate || "", { type: "number", min: 0, step: "0.01", disabled: ro || !bill }), { err: "brate" }).s + U.fld("Budget amount", U.in("budgetAmount", d.budgetAmount || "", { type: "number", min: 0, disabled: ro || !bill }), { hint: "Alerts go to the project manager at 80% and 100%." }).s + "</div>" +
      (T.s().settings.features.permissions.tm ? '<div class="t-spec t-spec-tog"><div class="t-spec-l"><span>Time and Material</span><small>Invoice actual billable hours at the rates above.</small></div><div class="t-spec-c">' + U.tog("tm", !!d.tm, { disabled: ro || !bill }).s + "</div></div>" : "") +
      (b.method === "individual" || b.method === "individualOnsite"
        ? '<h3 class="t-sec-t">Rates per user</h3><table class="t-tbl t-tbl-s"><thead><tr><th>User</th><th>Regular Rate</th>' + (b.method === "individualOnsite" ? "<th>Onsite Rate</th>" : "") + "</tr></thead><tbody>" + (d.team.length ? d.team.map((m) => { const r = b.userRates[m.userId] || { regular: "", onsite: "" }; return "<tr><td>" + T.person(m.userId, 22).s + "</td><td>" + U.in("ur_" + m.userId, r.regular, { type: "number", min: 0, step: "0.01", cls: "t-in-s", disabled: ro || !bill, label: "Regular rate" }).s + "</td>" + (b.method === "individualOnsite" ? "<td>" + U.in("uo_" + m.userId, r.onsite, { type: "number", min: 0, step: "0.01", cls: "t-in-s", disabled: ro || !bill, label: "Onsite rate" }).s + "</td>" : "") + "</tr>"; }).join("") : '<tr><td colspan="3" class="t-td-empty">Add team members on the People tab first</td></tr>') + "</tbody></table>"
        : "") +
      (b.method === "activity" ? '<h3 class="t-sec-t">Rates per activity</h3><table class="t-tbl t-tbl-s"><thead><tr><th>Activity</th><th>Hourly rate</th></tr></thead><tbody>' + S().activities.filter((a) => a.status === "Active" && (a.type === "Global" || a.projectId === PF.id)).map((a) => "<tr><td>" + e(a.name) + "</td><td>" + U.in("ar_" + a.id, b.activityRates[a.id] == null ? "" : b.activityRates[a.id], { type: "number", min: 0, step: "0.01", cls: "t-in-s", disabled: ro || !bill, label: a.name + " rate" }).s + "</td></tr>").join("") + "</tbody></table>" : "")
    );
  };
  const pfView = () => U.tabs(pfTabs, PF.tab, "adm-pf-tab").s + '<div id="pf-body">' + pfBody() + '</div><div class="t-pnl-foot"><span class="t-sp"></span>' + U.btn(PF.ro ? "Close" : "Cancel", "adm-pf-cancel", { sec: true }).s + (PF.ro ? "" : PF.tab !== "billing" ? U.btn("Save and Continue", "adm-pf-next", { primary: true }).s + U.btn(PF.id ? "Save" : "Save " + T.title("project"), "adm-pf-save", { sec: true }).s : U.btn(PF.id ? "Save" : "Save " + T.title("project"), "adm-pf-save", { primary: true }).s) + "</div>";
  const pfDraw = () => (PF.hd.body.innerHTML = pfView());
  /** Read the visible tab back into the working copy. */
  const pfRead = () => {
    const root = PF.hd.body;
    if (PF.ro) return;
    const v = TS.ui.readForm(root);
    const d = PF.d;
    const errs = {};
    if (PF.tab === "general") {
      ["clientId", "name", "code", "dept", "desc"].forEach((k) => k in v && (d[k] = v[k]));
      if ("programManagerId" in v) d.programManagerId = v.programManagerId;
      const sd = U.dv(v.start);
      const ed = U.dv(v.end);
      d.start = sd.iso;
      d.end = ed.iso;
      if (sd.bad) errs.start = "Enter a valid date.";
      if (ed.bad) errs.end = "Enter a valid date.";
      const al = v.allocated ? T.parseDur(v.allocated) : 0;
      if (al == null || al < 0) errs.allocated = "Enter hours as hh:mm.";
      else d.allocated = al;
      d.autoApprove = !!v.autoApprove;
      d.globalTask = !!v.globalTask;
      d.billable = T.has("billable") ? !!v.billable : false;
      d.custom = T.cf.read("Projects", v, errs, d.custom);
    } else if (PF.tab === "people") {
      d.pmId = v.pmId;
      d.observers = U.csvVal(v.observers);
      d.approvers = [v.apprMode === "wf" ? "Workflow" : "Project Manager"];
      d.workflowId = v.apprMode === "wf" ? v.workflowId || "" : "";
    } else if (PF.tab === "billing") {
      const b = d.billing;
      b.method = v.bmethod || b.method;
      b.currency = v.bcur || b.currency;
      b.rate = v.brate === "" || v.brate == null ? 0 : Number(v.brate);
      d.budgetAmount = v.budgetAmount ? Number(v.budgetAmount) : 0;
      d.tm = !!v.tm;
      if (isNaN(b.rate) || b.rate < 0) errs.brate = "Enter a rate of 0 or more.";
      d.team.forEach((m) => {
        const reg = v["ur_" + m.userId];
        const on = v["uo_" + m.userId];
        if (reg !== undefined) b.userRates[m.userId] = { regular: reg === "" ? "" : Number(reg), onsite: on === undefined ? (b.userRates[m.userId] || {}).onsite || "" : on === "" ? "" : Number(on) };
      });
      Object.keys(v).forEach((k) => k.indexOf("ar_") === 0 && (v[k] === "" ? delete b.activityRates[k.slice(3)] : (b.activityRates[k.slice(3)] = Number(v[k]))));
    }
    return errs;
  };
  T.act("adm-pf-tab", (el) => {
    const errs = pfRead();
    if (errs && Object.keys(errs).length) return U.showErrors(PF.hd.body, errs);
    PF.tab = el.getAttribute("data-id");
    pfDraw();
  });
  T.act("adm-pf-next", () => {
    const errs = pfRead();
    if (errs && Object.keys(errs).length) return U.showErrors(PF.hd.body, errs);
    PF.tab = pfTabs[Math.min(pfTabs.length - 1, pfTabs.findIndex((t) => t.id === PF.tab) + 1)].id;
    pfDraw();
  });
  T.act("adm-pf-cancel", () => PF.hd.close());
  T.act("adm-pf-appr", () => {
    pfRead();
    pfDraw();
  });
  T.act("adm-pf-bm", (el) => {
    if (el.value === "individual" && !T.has("userRates")) {
      el.value = PF.d.billing.method;
      return U.upgradePrompt("userRates");
    }
    if (el.value === "individualOnsite" && !T.has("onsite")) {
      el.value = PF.d.billing.method;
      return U.upgradePrompt("onsite");
    }
    pfRead();
    pfDraw();
  });
  T.act("adm-pf-role", (el) => (PF.d.team[Number(el.getAttribute("data-i"))].role = el.value));
  T.act("adm-pf-mstat", (el) => (PF.d.team[Number(el.getAttribute("data-i"))].status = el.value));
  T.act("adm-pf-mrm", (el) => {
    PF.d.team.splice(Number(el.getAttribute("data-i")), 1);
    pfRead();
    pfDraw();
  });
  T.act("adm-pf-madd", (el) => {
    const have = PF.d.team.map((m) => m.userId);
    TS.ui.picker(el, {
      items: T.activeUsers().filter((u) => !have.includes(u.id)).map((u) => ({ id: u.id, label: u.name, sub: u.dept })),
      multi: true,
      width: 300,
      selected: [],
      onChange: (ids) => {
        ids.forEach((id) => !PF.d.team.some((m) => m.userId === id) && PF.d.team.push({ userId: id, role: "Team Member", status: "Active" }));
        PF.hd.body.querySelector("#pf-body").innerHTML = pfBody();
      },
    });
  });
  T.act("adm-pf-tadd", () => {
    PF.d.tasks.push({ name: "", start: PF.d.start, end: "", allocated: 0, assignees: [] });
    PF.hd.body.querySelector("#pf-body").innerHTML = pfBody();
  });
  T.act("adm-pf-trm", (el) => {
    PF.d.tasks.splice(Number(el.getAttribute("data-i")), 1);
    PF.hd.body.querySelector("#pf-body").innerHTML = pfBody();
  });
  T.act("adm-pf-tf", (el) => {
    const t = PF.d.tasks[Number(el.getAttribute("data-i"))];
    const f = el.getAttribute("data-f");
    if (f === "allocated") t.allocated = T.parseDur(el.value) || 0;
    else if (f === "assignees") t.assignees = U.csvVal(el.value);
    else if (f === "start" || f === "end") t[f] = U.dv(el.value).iso;
    else t[f] = el.value;
  });
  T.act("adm-pf-att-add", async () => {
    pfRead();
    const f = await T.pickFile(".pdf,.docx,.xlsx,.png,.jpg", true);
    f.forEach((x) => (x.size > 5 * 1048576 ? T.err(x.name + " is larger than 5 MB.") : PF.d.attachments.push({ name: x.name, size: x.size })));
    pfDraw();
  });
  T.act("adm-pf-att-rm", (el) => {
    pfRead();
    PF.d.attachments.splice(Number(el.getAttribute("data-i")), 1);
    pfDraw();
  });
  const pfValidate = () => {
    const d = PF.d;
    const out = {};
    const set = S().settings;
    if (!d.clientId) out.general = { clientId: "Select a " + T.title("client").toLowerCase() + "." };
    const g = out.general || {};
    if (!String(d.name || "").trim()) g.name = T.title("project") + " name is required.";
    else if (!set.advance.sameProjectNames && S().projects.some((p) => p.id !== PF.id && p.name.toLowerCase() === d.name.trim().toLowerCase() && p.clientId !== d.clientId)) g.name = "Another " + T.title("client").toLowerCase() + " already has a " + T.title("project").toLowerCase() + " with this name (turn on 'Allow Same Project Names for Different Clients' in Advance Settings).";
    else if (S().projects.some((p) => p.id !== PF.id && p.clientId === d.clientId && p.name.toLowerCase() === d.name.trim().toLowerCase())) g.name = "This " + T.title("client").toLowerCase() + " already has a " + T.title("project").toLowerCase() + " with this name.";
    if (set.features.customization.projectCodeMandatory && !String(d.code || "").trim()) g.code = T.title("project") + " code is required.";
    if (d.code && S().projects.some((p) => p.id !== PF.id && p.code && p.code.toLowerCase() === d.code.toLowerCase())) g.code = "This code is already used.";
    if (!d.start) g.start = "Start date is required.";
    if (d.end && d.start && d.end < d.start) g.end = "End date cannot be before the start date.";
    if (T.has("projectEnd") && set.features.customization.projectEndMandatory && !d.end) g.end = "End date is required.";
    if (Object.keys(g).length) out.general = g;
    const pe = {};
    if (!d.pmId) pe.pmId = T.title("project") + " manager is required.";
    if (d.approvers[0] === "Workflow" && !d.workflowId && !d.autoApprove) pe.workflowId = "Choose the approval workflow.";
    if (Object.keys(pe).length) out.people = pe;
    d.tasks.forEach((t, i) => {
      if (!t.name.trim()) (out.tasks = out.tasks || {})["tn_" + i] = "Task name is required.";
    });
    return out;
  };
  T.act("adm-pf-save", () => {
    const first = pfRead();
    if (first && Object.keys(first).length) return U.showErrors(PF.hd.body, first);
    const errs = pfValidate();
    const tabs = Object.keys(errs);
    if (tabs.length) {
      PF.tab = tabs[0];
      pfDraw();
      return U.showErrors(PF.hd.body, errs[tabs[0]]);
    }
    const d = PF.d;
    const prev = PF.id ? T.project(PF.id) : null;
    const id = prev ? prev.id : T.id("p");
    T.commit((s) => {
      const rec = Object.assign({}, d, { name: d.name.trim(), approvers: d.approvers });
      delete rec.tasks;
      if (prev) Object.assign(s.projects.find((p) => p.id === id), rec);
      else s.projects.push(Object.assign({ id, status: "Active", archived: false, alerts: {}, color: TS.palette[s.projects.length % TS.palette.length], kind: "office" }, rec));
      d.tasks.forEach((t) => s.tasks.push({ id: T.id("t"), projectId: id, clientId: d.clientId, code: nextCode("TSK", s.tasks), name: t.name.trim(), status: "Open", start: t.start || d.start, end: t.end || "", allocated: t.allocated || 0, assignees: t.assignees || [], departments: [], memo: "", billable: d.billable, remark: "", disallowExceed: false, global: false, source: "manual", custom: {} }));
      (d.team || []).filter((m) => m.status === "Active" && !prev).forEach((m) => T.notify({ key: "sys-project-new", to: [m.userId], ctx: { projectId: id, userName: T.uname(m.userId) }, channel: "Email", refProject: id }));
    });
    T.audit(prev ? "Project updated" : "Project added", "Project", d.name);
    T.save();
    PF.hd.close();
    T.ok(T.title("project") + " " + (prev ? "updated." : "added.") + (d.tasks.length ? " " + T.plural(d.tasks.length, T.title("task").toLowerCase()) + " created." : ""));
  });
  T.act("adm-pj-add", () => projectPanel(null));
  T.act("adm-pj-edit", (el) => projectPanel(T.project(el.getAttribute("data-id"))));
  T.act("adm-pj-arch", (el) => {
    const p = T.project(el.getAttribute("data-id"));
    if (!can("projects.edit", p.id)) return;
    T.commit(() => (p.archived = !p.archived));
    T.audit(p.archived ? "Project archived" : "Project unarchived", "Project", p.name);
    T.ok(p.name + (p.archived ? " archived. It is hidden from timesheets." : " restored."));
  });
  T.act("adm-pj-toggle", (el) => {
    const p = T.project(el.getAttribute("data-id"));
    if (!can("projects.edit", p.id)) return;
    T.commit(() => (p.status = p.status === "Active" ? "Disabled" : "Active"));
    T.audit("Project " + (p.status === "Active" ? "enabled" : "disabled"), "Project", p.name);
    T.ok(p.name + (p.status === "Active" ? " enabled." : " disabled. It no longer appears in timesheets; existing entries stay."));
  });
  const delProjects = async (ids) => {
    if (!ids.length) return T.err("Select at least one " + T.title("project").toLowerCase() + ".");
    if (!T.has("deleteProjects")) return U.upgradePrompt("deleteProjects");
    const blocked = [];
    const ok = [];
    ids.forEach((id) => {
      const p = T.project(id);
      if (!p || !can("projects.edit", p.id)) return;
      const used = S().timesheets.some((ts) => ts.rows.some((r) => r.projectId === p.id)) || S().daily.some((x) => x.projectId === p.id);
      if (used) blocked.push(p.name);
      else ok.push(id);
    });
    if (!(await U.confirm({ title: "Delete " + T.titleP("project").toLowerCase(), message: "Delete " + T.plural(ok.length, T.title("project").toLowerCase()) + "?" + (blocked.length ? " Skipped (has time): " + blocked.join(", ") + "." : "") + " This cannot be undone.", confirmLabel: "Delete", danger: true }))) return;
    if (!ok.length) return T.err("No deletable projects in the selection.");
    T.commit((s) => {
      ok.forEach((id) => {
        s.projects = s.projects.filter((x) => x.id !== id);
        s.tasks = s.tasks.filter((t) => t.projectId !== id);
      });
    });
    T.audit("Projects deleted", "Project", ok.length + " deleted");
    if (U.gridState("projects")) U.gridState("projects").sel = {};
    T.ok(T.plural(ok.length, T.title("project").toLowerCase()) + " deleted.");
    T.render();
  };
  T.act("adm-pj-del", async (el) => delProjects([el.getAttribute("data-id")]));
  T.act("adm-pj-del-bulk", () => delProjects(U.gridSelected("projects")));
  const projectBulk = (update) => {
    if (!can("projects.edit")) return;
    T.bulk({
      title: (update ? "Update Bulk " : "Add Bulk ") + T.titleP("project"),
      entity: "Projects",
      update,
      sampleName: update ? "Update_Projects_Sample" : "Add_Projects_Sample",
      headers: ["Client Name", "Project Name", "Project Code", "Project Manager Email", "Start Date", "End Date", "Allocated Hours", "Billable", "Hourly Rate"],
      sample: [["Acme Corp", "Acme Intranet", "ACM-INT", "jordan.hale@northwindlabs.test", "2026-12-14", "2027-03-31", "120:00", "Yes", "95"]],
      required: ["Client Name", "Project Name"],
      validate: (r, seen) => {
        const m = [];
        const cl = S().clients.find((c) => c.name.toLowerCase() === r["Client Name"].toLowerCase());
        if (!cl) m.push("The client '" + r["Client Name"] + "' does not exist.");
        if (!r["Project Name"]) m.push("Project Name is required.");
        const k = r["Client Name"] + "|" + r["Project Name"];
        if (seen[k.toLowerCase()]) m.push("Duplicate row in the file.");
        seen[k.toLowerCase()] = true;
        const ex = cl && S().projects.find((p) => p.clientId === cl.id && p.name.toLowerCase() === r["Project Name"].toLowerCase());
        if (!update && ex) m.push("The project '" + r["Project Name"] + "' already exists for this client.");
        if (update && cl && !ex) m.push("The project '" + r["Project Name"] + "' does not exist.");
        if (r["Project Manager Email"] && !T.userByEmail(r["Project Manager Email"])) m.push("Project Manager '" + r["Project Manager Email"] + "' is not a user.");
        ["Start Date", "End Date"].forEach((c) => r[c] && !/^\d{4}-\d{2}-\d{2}$/.test(r[c]) && m.push(c + " must be YYYY-MM-DD."));
        if (r["Allocated Hours"] && T.parseDur(r["Allocated Hours"]) == null) m.push("Allocated Hours must be hh:mm.");
        if (r["Hourly Rate"] && isNaN(Number(r["Hourly Rate"]))) m.push("Hourly Rate must be a number.");
        return m;
      },
      commit: (r) =>
        T.commit((s) => {
          const cl = s.clients.find((c) => c.name.toLowerCase() === r["Client Name"].toLowerCase());
          let p = s.projects.find((x) => x.clientId === cl.id && x.name.toLowerCase() === r["Project Name"].toLowerCase());
          const pm = r["Project Manager Email"] ? T.userByEmail(r["Project Manager Email"]) : null;
          if (!p) {
            p = Object.assign(projDefaults(), { id: T.id("p"), clientId: cl.id, name: r["Project Name"], status: "Active", archived: false, alerts: {}, color: TS.palette[s.projects.length % TS.palette.length] });
            s.projects.push(p);
          }
          if (r["Project Code"]) p.code = r["Project Code"];
          if (pm) {
            p.pmId = pm.id;
            if (!p.team.some((m) => m.userId === pm.id)) p.team.push({ userId: pm.id, role: "Project Manager", status: "Active" });
          }
          if (r["Start Date"]) p.start = r["Start Date"];
          if (r["End Date"]) p.end = r["End Date"];
          if (r["Allocated Hours"]) p.allocated = T.parseDur(r["Allocated Hours"]);
          if (r.Billable) p.billable = /^(yes|true|1)$/i.test(r.Billable);
          if (r["Hourly Rate"]) p.billing.rate = Number(r["Hourly Rate"]);
        }),
    });
  };
  T.act("adm-pj-bulk", () => projectBulk(false));
  T.act("adm-pj-bulk-upd", () => projectBulk(true));

  /* ================= Tasks ================= */
  const taskTracked = (() => {
    let cache = null;
    return (id, fresh) => {
      if (fresh || !cache) {
        cache = {};
        C.facts().forEach((f) => f.taskId && (cache[f.taskId] = (cache[f.taskId] || 0) + f.minutes));
      }
      return cache[id] || 0;
    };
  })();
  T.def("admin/tasks", {
    title: T.titleP("task"),
    perm: () => P.can(uid(), "tasks.view"),
    render: () => {
      const st = view.tasks;
      const edit = can0("tasks.edit");
      taskTracked(null, true);
      const all = S().tasks.filter((t) => !!t.archived === st.arch);
      const scope = P.isAdmin(uid()) || P.role(uid()) === "Project Coordinator" ? null : P.reportScope(uid());
      const rows = all.filter((t) => (st.tab === "global" ? t.global : !t.global) && (!scope || t.global || scope.includes(t.projectId)));
      const cols =
        st.tab === "global"
          ? [
              { k: "n", label: T.title("task") + " Name", get: (t) => t.name },
              { k: "id", label: T.title("task") + " ID", get: (t) => t.code },
              { k: "src", label: "Source", get: (t) => (t.source === "planner" ? "Planner" : "Manual") },
              { k: "bl", label: "Billable", get: (t) => yesNo(t.billable) },
              { k: "tr", label: "Tracked Hours", get: (t) => T.hm(taskTracked(t.id)), sortVal: (t) => taskTracked(t.id), align: "right" },
              { k: "s", label: "Status", get: (t) => t.status, html: (t) => T.status(t.status) },
            ]
          : [
              { k: "n", label: T.title("task") + " Name", get: (t) => t.name },
              { k: "cl", label: T.title("client") + " Name", get: (t) => (T.client(t.clientId) || {}).name },
              { k: "pr", label: T.title("project") + " Name", get: (t) => (T.project(t.projectId) || {}).name },
              { k: "id", label: T.title("task") + " ID", get: (t) => t.code },
              { k: "al", label: "Allocated Hours", get: (t) => hoursTxt(t.allocated), sortVal: (t) => t.allocated, align: "right" },
              { k: "tr", label: "Tracked Hours", get: (t) => T.hm(taskTracked(t.id)), sortVal: (t) => taskTracked(t.id), align: "right", html: (t) => T.raw('<span class="' + (t.allocated && taskTracked(t.id) > t.allocated ? "t-st t-st-rejected" : "") + '">' + e(T.hm(taskTracked(t.id))) + "</span>") },
              { k: "s", label: "Status", get: (t) => t.status, html: (t) => T.status(t.status) },
            ];
      const bulkBtn = (label, act) => (T.has("bulk") ? U.btn(label, act, { sec: true }) : U.btn(label, "upgrade", { sec: true, a: { "data-f": "bulk" } }));
      return h`<div class="t-page">${head(T.titleP("task"), "Administration > " + T.titleP("task"), h`${edit ? U.btn("Add", "adm-tk-add", { primary: true, icon: "plus" }) : ""}${edit ? bulkBtn("Add Bulk", "adm-tk-bulk") : ""}${edit ? U.btn("Reopen", "adm-tk-reopen", { sec: true, icon: "undo" }) : ""}${edit ? bulkBtn("Bulk Move", "adm-tk-move") : ""}${edit ? U.btn("Delete", "adm-tk-del-bulk", { sec: true, icon: "trash" }) : ""}${U.ib("download", "Export to Excel", "grid-export", { "data-grid": "tasks-" + st.tab, "data-file": "Tasks" })}${archBtn(st, "tasks")}`)}${U.tabs([{ id: "tasks", label: T.titleP("task") }, { id: "global", label: "Global Task" }], st.tab, "adm-tk-tab")}${U.grid({ id: "tasks-" + st.tab, cols, rows, rowId: (t) => t.id, sel: edit, actions: (t) => (P.can(uid(), "tasks.edit", t.projectId || undefined) ? h`${U.ib("edit", "Edit " + t.name, "adm-tk-edit", { "data-id": t.id })}${U.ib("archive", (t.archived ? "Unarchive " : "Archive ") + t.name, "adm-tk-arch", { "data-id": t.id })}${U.ib("trash", "Delete " + t.name, "adm-tk-del", { "data-id": t.id }, "danger")}` : ""), empty: "No Data Available" })}</div>`;
    },
  });
  T.act("adm-tk-tab", (el) => {
    view.tasks.tab = el.getAttribute("data-id");
    T.render();
  });
  const sel = () => U.gridSelected("tasks-" + view.tasks.tab);
  const TF = { id: null, d: {}, hd: null };
  const taskPanel = (t) => {
    if (!t && !can("tasks.edit")) return;
    TF.id = t ? t.id : null;
    TF.d = t ? T.clone(t) : { clientId: "", projectId: "", code: "", name: "", status: "Open", start: T.today(), end: "", assignees: [], departments: [], allocated: 0, memo: "", billable: false, remark: "", disallowExceed: false, global: view.tasks.tab === "global" };
    TF.mode = (TF.d.departments || []).length ? "dept" : "people";
    TF.hd = U.panel({ title: t ? "Edit " + T.title("task") : "Add " + T.title("task"), size: "md", body: T.raw(tfView()) });
  };
  const tfView = () => {
    const d = TF.d;
    const projects = S().projects.filter((p) => p.status === "Active" && !p.archived && (!d.clientId || p.clientId === d.clientId) && P.can(uid(), "tasks.edit", p.id));
    const team = d.projectId && T.project(d.projectId) ? T.project(d.projectId).team.map((m) => T.user(m.userId)).filter(Boolean) : T.activeUsers();
    const g = d.global;
    return (
      (g ? "" : '<div class="t-cols t-cols-2">' + U.fld("Select " + T.title("client"), U.combo("clientId", clientItems(), d.clientId, { ph: "Select " + T.title("client"), a: { "data-change": "adm-tf-client" } }), { req: true, err: "clientId" }).s + U.fld(T.title("project") + " Name", U.combo("projectId", projects.map((p) => ({ id: p.id, label: p.name })), d.projectId, { ph: "Select " + T.title("project"), a: { "data-change": "adm-tf-proj" } }), { req: true, err: "projectId" }).s + "</div>") +
      '<div class="t-cols t-cols-2">' + (S().settings.features.fields.taskId ? U.fld(T.title("task") + " ID", U.in("code", d.code, { maxlength: 20 }), { err: "code" }).s : "") + U.fld(T.title("task") + " Name", U.in("name", d.name, { maxlength: 80 }), { req: true, err: "name" }).s + U.fld(T.title("task") + " Status", U.sel("status", ["Open", "Ongoing", "Closed"], d.status)).s + U.fld(T.title("task") + " Start Date", U.date("start", d.start), { req: true, err: "start" }).s + U.fld(T.title("task") + " End Date", U.date("end", d.end), { req: S().settings.features.customization.taskDatesMandatory, err: "end" }).s + U.fld("Allocated " + T.title("task") + " Hours", U.in("allocated", d.allocated ? T.hm(d.allocated, true) : "", { ph: "hh:mm" }), { err: "allocated" }).s + "</div>" +
      U.fld("Assign " + T.title("task") + " To", T.raw('<div class="t-radios">' + U.radio("amode", "people", TF.mode === "people", "People", { a: { "data-change": "adm-tf-mode" } }).s + U.radio("amode", "dept", TF.mode === "dept", "Departments", { a: { "data-change": "adm-tf-mode" } }).s + "</div>" + (TF.mode === "people" ? U.multi("assignees", userItems(team), d.assignees, { ph: "Everyone on the project" }).s : U.multi("departments", S().departments.map((x) => ({ id: x.name, label: x.name })), d.departments || [], { ph: "Select departments" }).s)), { req: true, err: "assignees", hint: TF.mode === "dept" ? "Everyone in the selected departments can log time to this task." : "Leave empty to allow everyone on the project." }).s +
      U.fld("Memo", U.ta("memo", d.memo, { rows: 2 })).s + U.fld("Remark", U.in("remark", d.remark)).s +
      '<div class="t-spec t-spec-tog"><div class="t-spec-l"><span>Billable</span></div><div class="t-spec-c">' + U.tog("billable", !!d.billable, { feature: "billable" }).s + '</div></div><div class="t-spec t-spec-tog"><div class="t-spec-l"><span>Disallow Exceeding Allocated Task Hours</span><small>Blocks time entry beyond the allocation.</small></div><div class="t-spec-c">' + U.tog("disallowExceed", !!d.disallowExceed).s + "</div></div>" +
      T.cf.inputs("Tasks", d.custom) +
      '<div class="t-pnl-foot"><span class="t-sp"></span>' + U.btn("Cancel", "adm-tf-cancel", { sec: true }).s + U.btn("Save", "adm-tf-save", { primary: true }).s + "</div>"
    );
  };
  const tfRead = () => {
    const v = TS.ui.readForm(TF.hd.body);
    const d = TF.d;
    ["clientId", "projectId", "code", "name", "status", "memo", "remark"].forEach((k) => k in v && (d[k] = v[k]));
    d.billable = !!v.billable;
    d.disallowExceed = !!v.disallowExceed;
    d.start = U.dv(v.start).iso;
    d.end = U.dv(v.end).iso;
    d.allocated = v.allocated ? T.parseDur(v.allocated) : 0;
    if ("assignees" in v) d.assignees = U.csvVal(v.assignees);
    if ("departments" in v) d.departments = U.csvVal(v.departments);
    return v;
  };
  T.act("adm-tf-client", () => {
    tfRead();
    TF.d.projectId = "";
    TF.hd.body.innerHTML = tfView();
  });
  T.act("adm-tf-proj", () => {
    tfRead();
    const p = T.project(TF.d.projectId);
    if (p) {
      TF.d.clientId = p.clientId;
      if (!TF.id) TF.d.billable = p.billable;
    }
    TF.hd.body.innerHTML = tfView();
  });
  T.act("adm-tf-mode", (el) => {
    tfRead();
    TF.mode = el.value;
    TF.hd.body.innerHTML = tfView();
  });
  T.act("adm-tf-cancel", () => TF.hd.close());
  T.act("adm-tf-save", () => {
    const v = tfRead();
    const d = TF.d;
    const errs = {};
    if (!d.global && !d.clientId) errs.clientId = "Select a " + T.title("client").toLowerCase() + ".";
    if (!d.global && !d.projectId) errs.projectId = "Select a " + T.title("project").toLowerCase() + ".";
    if (!String(d.name || "").trim()) errs.name = T.title("task") + " name is required.";
    else if (S().tasks.some((t) => t.id !== TF.id && t.name.toLowerCase() === d.name.trim().toLowerCase() && t.projectId === (d.global ? null : d.projectId))) errs.name = "A " + T.title("task").toLowerCase() + " with this name already exists in the " + T.title("project").toLowerCase() + ".";
    const sd = U.dv(v.start);
    const ed = U.dv(v.end);
    if (sd.bad || !sd.iso) errs.start = "Enter a valid start date.";
    if (ed.bad) errs.end = "Enter a valid end date.";
    else if (S().settings.features.customization.taskDatesMandatory && !ed.iso) errs.end = "End date is required.";
    else if (ed.iso && sd.iso && ed.iso < sd.iso) errs.end = "End date cannot be before the start date.";
    if (d.allocated == null) errs.allocated = "Enter hours as hh:mm.";
    if (TF.mode === "dept" && !d.departments.length) errs.assignees = "Select at least one department.";
    d.custom = T.cf.read("Tasks", v, errs, d.custom);
    if (!U.showErrors(TF.hd.body, errs)) return;
    if (TF.mode === "dept") d.assignees = [];
    else d.departments = [];
    T.commit((s) => {
      const rec = Object.assign({}, d, { name: d.name.trim() });
      if (d.global) {
        rec.projectId = null;
        rec.clientId = "c0";
      }
      if (TF.id) Object.assign(s.tasks.find((t) => t.id === TF.id), rec);
      else {
        const t = Object.assign({ id: T.id("t"), code: d.code || nextCode(d.global ? "GTK" : "TSK", s.tasks), source: "manual", archived: false }, rec);
        t.code = d.code || t.code;
        s.tasks.push(t);
        if (t.assignees.length && T.s().settings.notifications.taskAssign) T.notify({ key: "task-assign", to: t.assignees, ctx: { projectId: t.projectId, taskName: t.name, userName: "" }, channel: "Both", refProject: t.projectId });
      }
    });
    T.audit(TF.id ? "Task updated" : "Task added", "Task", d.name);
    T.save();
    TF.hd.close();
    T.ok(T.title("task") + (TF.id ? " updated." : " added."));
  });
  T.act("adm-tk-add", () => taskPanel(null));
  T.act("adm-tk-edit", (el) => taskPanel(T.task(el.getAttribute("data-id"))));
  T.act("adm-tk-arch", (el) => {
    const t = T.task(el.getAttribute("data-id"));
    T.commit(() => (t.archived = !t.archived));
    T.ok(t.name + (t.archived ? " archived." : " restored."));
  });
  const delTasks = async (ids) => {
    if (!ids.length) return T.err("Select at least one " + T.title("task").toLowerCase() + ".");
    const blocked = [];
    const ok = [];
    ids.forEach((id) => {
      const t = T.task(id);
      if (!t) return;
      if (S().timesheets.some((ts) => ts.rows.some((r) => r.taskId === t.id))) blocked.push(t.name);
      else ok.push(id);
    });
    if (!(await U.confirm({ title: "Delete " + T.titleP("task").toLowerCase(), message: "Delete " + T.plural(ok.length, T.title("task").toLowerCase()) + "?" + (blocked.length ? " Skipped (has time): " + blocked.join(", ") + "." : ""), confirmLabel: "Delete", danger: true }))) return;
    if (!ok.length) return T.err("No deletable tasks in the selection.");
    T.commit((s) => (s.tasks = s.tasks.filter((x) => !ok.includes(x.id))));
    U.gridState("tasks-" + view.tasks.tab).sel = {};
    T.ok(T.plural(ok.length, T.title("task").toLowerCase()) + " deleted.");
    T.render();
  };
  T.act("adm-tk-del", async (el) => delTasks([el.getAttribute("data-id")]));
  T.act("adm-tk-del-bulk", () => delTasks(sel()));
  T.act("adm-tk-reopen", () => {
    if (!can("tasks.edit")) return;
    const ids = sel().filter((id) => (T.task(id) || {}).status === "Closed");
    if (!ids.length) return T.err("Select at least one Closed " + T.title("task").toLowerCase() + " to reopen.");
    T.commit(() => ids.forEach((id) => (T.task(id).status = "Open")));
    T.audit("Tasks reopened", "Task", ids.length + " reopened");
    U.gridState("tasks-" + view.tasks.tab).sel = {};
    T.ok(T.plural(ids.length, T.title("task").toLowerCase()) + " reopened.");
  });
  T.act("adm-tk-move", () => {
    if (!can("tasks.edit")) return;
    const ids = sel();
    if (!ids.length) return T.err("Select the " + T.titleP("task").toLowerCase() + " to move first.");
    U.modal({
      title: "Bulk Move",
      size: "sm",
      body: h`<p class="t-muted">Move ${T.plural(ids.length, T.title("task").toLowerCase())} to a ${T.title("project").toLowerCase()}. Planner-synced global tasks become normal tasks.</p>${U.fld(T.title("client"), U.combo("clientId", clientItems(), "", { ph: "Select " + T.title("client") }), { req: true, err: "clientId" })}${U.fld(T.title("project"), U.combo("projectId", U.projectItems(S().projects.filter((p) => p.status === "Active" && !p.archived)), "", { ph: "Select " + T.title("project") }), { req: true, err: "projectId" })}${U.fld(T.title("task") + " Start Date", U.date("start", T.today()), { req: true, err: "start" })}${U.chk("billable", false, "Billable")}`,
      actions: [
        { label: "Cancel" },
        {
          label: "Move",
          primary: true,
          onClick: (hd, v) => {
            const errs = {};
            const p = T.project(v.projectId);
            if (!v.clientId) errs.clientId = "Select a " + T.title("client").toLowerCase() + ".";
            if (!p) errs.projectId = "Select a " + T.title("project").toLowerCase() + ".";
            else if (v.clientId && p.clientId !== v.clientId) errs.projectId = "This " + T.title("project").toLowerCase() + " belongs to another " + T.title("client").toLowerCase() + ".";
            const sd = U.dv(v.start);
            if (!sd.iso) errs.start = "Enter a valid date.";
            if (!U.showErrors(hd.body, errs)) return false;
            T.commit(() =>
              ids.forEach((id) => {
                const t = T.task(id);
                Object.assign(t, { projectId: p.id, clientId: p.clientId, global: false, start: sd.iso, billable: !!v.billable });
              })
            );
            T.audit("Tasks moved", "Task", T.plural(ids.length, "task") + " moved to " + p.name);
            U.gridState("tasks-" + view.tasks.tab).sel = {};
            T.ok(T.plural(ids.length, T.title("task").toLowerCase()) + " moved to " + p.name + ".");
          },
        },
      ],
    });
  });
  T.act("adm-tk-bulk", () => {
    if (!can("tasks.edit")) return;
    T.bulk({
      title: "Add Bulk " + T.titleP("task"),
      entity: "Tasks",
      sampleName: "Add_Tasks_Sample",
      headers: ["Client Name", "Project Name", "Task Name", "Start Date", "End Date", "Allocated Hours", "Assign To (emails)"],
      sample: [["Acme Corp", "Acme Website Redesign", "Accessibility audit", "2026-12-14", "2027-01-15", "40:00", "priya.shah@northwindlabs.test,lena.fischer@northwindlabs.test"]],
      required: ["Client Name", "Project Name", "Task Name"],
      validate: (r, seen) => {
        const m = [];
        const cl = S().clients.find((c) => c.name.toLowerCase() === r["Client Name"].toLowerCase());
        const p = cl && S().projects.find((x) => x.clientId === cl.id && x.name.toLowerCase() === r["Project Name"].toLowerCase());
        if (!cl) m.push("The client '" + r["Client Name"] + "' does not exist.");
        else if (!p) m.push("The project '" + r["Project Name"] + "' does not exist.");
        if (!r["Task Name"]) m.push("Task Name is required.");
        const k = (r["Project Name"] + "|" + r["Task Name"]).toLowerCase();
        if (seen[k]) m.push("Duplicate row in the file.");
        seen[k] = true;
        if (p && S().tasks.some((t) => t.projectId === p.id && t.name.toLowerCase() === r["Task Name"].toLowerCase())) m.push("The task already exists in the project.");
        ["Start Date", "End Date"].forEach((c) => r[c] && !/^\d{4}-\d{2}-\d{2}$/.test(r[c]) && m.push(c + " must be YYYY-MM-DD."));
        if (r["Allocated Hours"] && T.parseDur(r["Allocated Hours"]) == null) m.push("Allocated Hours must be hh:mm.");
        (r["Assign To (emails)"] ? r["Assign To (emails)"].split(",") : []).forEach((x) => !T.userByEmail(x) && m.push("'" + x.trim() + "' is not a user."));
        return m;
      },
      commit: (r) =>
        T.commit((s) => {
          const cl = s.clients.find((c) => c.name.toLowerCase() === r["Client Name"].toLowerCase());
          const p = s.projects.find((x) => x.clientId === cl.id && x.name.toLowerCase() === r["Project Name"].toLowerCase());
          s.tasks.push({ id: T.id("t"), projectId: p.id, clientId: cl.id, code: nextCode("TSK", s.tasks), name: r["Task Name"], status: "Open", start: r["Start Date"] || T.today(), end: r["End Date"] || "", allocated: r["Allocated Hours"] ? T.parseDur(r["Allocated Hours"]) : 0, assignees: (r["Assign To (emails)"] ? r["Assign To (emails)"].split(",") : []).map((x) => T.userByEmail(x).id), departments: [], memo: "", billable: p.billable, remark: "", disallowExceed: false, global: false, source: "manual", custom: {} });
        }),
    });
  });

  /* ================= Activities ================= */
  const ACT_TYPES = ["Global", "Project Specific", "Task Specific", "Global Task Specific"];
  T.def("admin/activities", {
    title: T.titleP("activity"),
    feature: "activities",
    perm: () => P.nav("activities"),
    render: () => {
      const edit = can0("activities.edit");
      const rows = S().activities;
      const ctx = (a) => (a.type === "Project Specific" ? (T.project(a.projectId) || {}).name : a.type.indexOf("Task") !== -1 ? (T.task(a.taskId) || {}).name + (a.type === "Task Specific" && T.task(a.taskId) ? " (" + ((T.project(T.task(a.taskId).projectId) || {}).name || "") + ")" : "") : "All");
      const cols = [
        { k: "n", label: T.title("activity"), get: (a) => a.name },
        { k: "t", label: "Type", get: (a) => a.type },
        { k: "pt", label: T.title("project") + "/" + T.title("task"), get: ctx },
        { k: "al", label: "Allocated Hours", get: (a) => hoursTxt(a.allocated), sortVal: (a) => a.allocated, align: "right" },
        { k: "as", label: "Assigned To", get: (a) => (a.assignees === "all" || !a.assignees.length ? "All users" : a.assignees.map(T.uname).join(", ")) },
        { k: "s", label: "Status", get: (a) => a.status, html: (a) => T.status(a.status) },
      ];
      return h`<div class="t-page">${head(T.titleP("activity"), "Administration > " + T.titleP("activity"), h`${edit ? U.btn("Add", "adm-ac-add", { primary: true, icon: "plus" }) : ""}${edit ? U.btn("Add Bulk", "adm-ac-bulk", { sec: true }) : ""}${edit ? U.btn("Delete", "adm-ac-del-bulk", { sec: true, icon: "trash" }) : ""}${U.ib("download", "Export to Excel", "grid-export", { "data-grid": "activities", "data-file": "Activities" })}`)}${U.grid({ id: "activities", cols, rows, rowId: (a) => a.id, sel: edit, actions: (a) => (edit ? h`${U.ib("edit", "Edit " + a.name, "adm-ac-edit", { "data-id": a.id })}${U.ib("pause", (a.status === "Active" ? "Disable " : "Enable ") + a.name, "adm-ac-toggle", { "data-id": a.id })}${U.ib("trash", "Delete " + a.name, "adm-ac-del", { "data-id": a.id }, "danger")}` : ""), empty: "No Data Available" })}</div>`;
    },
  });
  const AF = { id: null, d: {}, hd: null };
  const afView = () => {
    const d = AF.d;
    const tasks = S().tasks.filter((t) => (d.type === "Global Task Specific" ? t.global : !t.global) && !t.archived);
    return (
      '<div class="t-cols t-cols-2">' + U.fld(T.title("activity"), U.in("name", d.name, { maxlength: 60 }), { req: true, err: "name" }).s + U.fld("Type", U.sel("type", ACT_TYPES, d.type, { a: { "data-change": "adm-af-type" } })).s + "</div>" +
      (d.type === "Project Specific" ? U.fld(T.title("project"), U.combo("projectId", U.projectItems(S().projects.filter((p) => !p.archived)), d.projectId, { ph: "Select " + T.title("project") }), { req: true, err: "projectId" }).s : "") +
      (d.type.indexOf("Task") !== -1 ? U.fld(d.type === "Global Task Specific" ? "Global Task" : T.title("task"), U.combo("taskId", tasks.map((t) => ({ id: t.id, label: t.name, sub: t.global ? "Global" : (T.project(t.projectId) || {}).name })), d.taskId, { ph: "Select " + T.title("task") }), { req: true, err: "taskId" }).s : "") +
      U.fld("Activity Allocated Hours", U.in("allocated", d.allocated ? T.hm(d.allocated, true) : "", { ph: "hh:mm, for example 80:00" }), { err: "allocated" }).s +
      U.fld("Assign Activity to", T.raw((d.assignees === "all" ? U.note("All User are selected", "info").s : "") + U.multi("assignees", userItems(), d.assignees === "all" ? [] : d.assignees, { ph: "All users" }).s), { hint: "Leave empty to assign the activity to all users." }).s +
      '<div class="t-pnl-foot"><span class="t-sp"></span>' + U.btn("Cancel", "adm-af-cancel", { sec: true }).s + (AF.id ? "" : U.btn("Save and Add More", "adm-af-more", { sec: true }).s) + U.btn("Save", "adm-af-save", { primary: true }).s + "</div>"
    );
  };
  const afOpen = (a) => {
    if (!can("activities.edit")) return;
    AF.id = a ? a.id : null;
    AF.d = a ? T.clone(a) : { name: "", type: "Global", projectId: "", taskId: "", allocated: 0, assignees: "all", status: "Active" };
    AF.hd = U.panel({ title: a ? "Edit " + T.title("activity") : "Add " + T.title("activity"), size: "md", body: T.raw(afView()) });
  };
  const afRead = () => {
    const v = TS.ui.readForm(AF.hd.body);
    const d = AF.d;
    d.name = v.name || "";
    d.type = v.type;
    d.projectId = v.projectId || "";
    d.taskId = v.taskId || "";
    d.allocated = v.allocated ? T.parseDur(v.allocated) : 0;
    d.assignees = U.csvVal(v.assignees).length ? U.csvVal(v.assignees) : "all";
    return v;
  };
  T.act("adm-af-type", () => {
    afRead();
    AF.d.taskId = "";
    AF.hd.body.innerHTML = afView();
  });
  T.act("adm-af-cancel", () => AF.hd.close());
  const afSave = (more) => {
    afRead();
    const d = AF.d;
    const errs = {};
    if (!d.name.trim()) errs.name = T.title("activity") + " name is required.";
    else if (S().activities.some((a) => a.id !== AF.id && a.name.toLowerCase() === d.name.trim().toLowerCase() && a.type === d.type && a.projectId === d.projectId && a.taskId === d.taskId)) errs.name = "This " + T.title("activity").toLowerCase() + " already exists for the same context.";
    if (d.type === "Project Specific" && !d.projectId) errs.projectId = "Select a " + T.title("project").toLowerCase() + ".";
    if (d.type.indexOf("Task") !== -1 && !d.taskId) errs.taskId = "Select a " + T.title("task").toLowerCase() + ".";
    if (d.allocated == null || d.allocated < 0) errs.allocated = "Enter hours as hh:mm.";
    if (!U.showErrors(AF.hd.body, errs)) return;
    const rec = { name: d.name.trim(), type: d.type, projectId: d.type === "Project Specific" ? d.projectId : d.type === "Task Specific" ? (T.task(d.taskId) || {}).projectId : null, taskId: d.type.indexOf("Task") !== -1 ? d.taskId : null, allocated: d.allocated, assignees: d.assignees, status: d.status };
    T.commit((s) => (AF.id ? Object.assign(s.activities.find((a) => a.id === AF.id), rec) : s.activities.push(Object.assign({ id: T.id("a") }, rec))));
    T.audit(AF.id ? "Activity updated" : "Activity added", "Activity", rec.name);
    T.ok(T.title("activity") + (AF.id ? " updated." : " added."));
    if (more) {
      AF.d = { name: "", type: d.type, projectId: d.projectId, taskId: d.taskId, allocated: 0, assignees: "all", status: "Active" };
      AF.hd.body.innerHTML = afView();
    } else AF.hd.close();
  };
  T.act("adm-af-save", () => afSave(false));
  T.act("adm-af-more", () => afSave(true));
  T.act("adm-ac-add", () => afOpen(null));
  T.act("adm-ac-edit", (el) => afOpen(T.activity(el.getAttribute("data-id"))));
  T.act("adm-ac-toggle", (el) => {
    if (!can("activities.edit")) return;
    const a = T.activity(el.getAttribute("data-id"));
    T.commit(() => (a.status = a.status === "Active" ? "Disabled" : "Active"));
    T.ok(a.name + (a.status === "Active" ? " enabled." : " disabled."));
  });
  const delActivities = async (ids) => {
    if (!can("activities.edit")) return;
    if (!ids.length) return T.err("Select at least one " + T.title("activity").toLowerCase() + ".");
    const blocked = [];
    const ok = [];
    ids.forEach((id) => {
      const a = T.activity(id);
      if (!a) return;
      if (S().timesheets.some((ts) => ts.rows.some((r) => r.activityId === a.id))) blocked.push(a.name);
      else ok.push(id);
    });
    if (!(await U.confirm({ title: "Delete " + T.titleP("activity").toLowerCase(), message: "Delete " + T.plural(ok.length, T.title("activity").toLowerCase()) + "?" + (blocked.length ? " Skipped (has time): " + blocked.join(", ") + "." : ""), confirmLabel: "Delete", danger: true }))) return;
    if (!ok.length) return T.err("No deletable activities in the selection.");
    T.commit((s) => (s.activities = s.activities.filter((x) => !ok.includes(x.id))));
    U.gridState("activities").sel = {};
    T.ok(T.plural(ok.length, T.title("activity").toLowerCase()) + " deleted.");
    T.render();
  };
  T.act("adm-ac-del", async (el) => delActivities([el.getAttribute("data-id")]));
  T.act("adm-ac-del-bulk", () => delActivities(U.gridSelected("activities")));
  T.act("adm-ac-bulk", () => {
    if (!can("activities.edit")) return;
    T.bulk({
      title: "Add Bulk " + T.titleP("activity"),
      entity: "Activities",
      sampleName: "Add_Activities_Sample",
      headers: ["Activity Name", "Project or Task", "Assign Activity"],
      sample: [["Code Review", "Acme Website Redesign", "priya.shah@northwindlabs.test,lena.fischer@northwindlabs.test"]],
      required: ["Activity Name", "Project or Task", "Assign Activity"],
      validate: (r, seen) => {
        const m = [];
        if (!r["Activity Name"]) m.push("Activity Name is required.");
        const ctx = r["Project or Task"];
        const p = S().projects.find((x) => x.name.toLowerCase() === ctx.toLowerCase());
        const t = S().tasks.find((x) => x.name.toLowerCase() === ctx.toLowerCase());
        if (ctx && ctx.toLowerCase() !== "global" && !p && !t) m.push("'" + ctx + "' is not a project or task.");
        const k = (r["Activity Name"] + "|" + ctx).toLowerCase();
        if (seen[k]) m.push("Duplicate row in the file.");
        seen[k] = true;
        (r["Assign Activity"] ? r["Assign Activity"].split(",") : []).forEach((x) => x.trim() && x.trim().toLowerCase() !== "all" && !T.userByEmail(x) && m.push("'" + x.trim() + "' is not a user."));
        return m;
      },
      commit: (r) =>
        T.commit((s) => {
          const ctx = r["Project or Task"];
          const p = s.projects.find((x) => x.name.toLowerCase() === ctx.toLowerCase());
          const t = !p && s.tasks.find((x) => x.name.toLowerCase() === ctx.toLowerCase());
          const emails = (r["Assign Activity"] || "").split(",").map((x) => x.trim()).filter((x) => x && x.toLowerCase() !== "all");
          s.activities.push({ id: T.id("a"), name: r["Activity Name"], type: p ? "Project Specific" : t ? (t.global ? "Global Task Specific" : "Task Specific") : "Global", projectId: p ? p.id : t && !t.global ? t.projectId : null, taskId: t ? t.id : null, allocated: 0, assignees: emails.length ? emails.map((x) => T.userByEmail(x).id) : "all", status: "Active" });
        }),
    });
  });
})();
