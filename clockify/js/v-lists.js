/*
 * Clockify mock-up: CLIENTS and TAGS pages.
 */
(function () {
  "use strict";
  var U = CK.ui;
  var A = CK.api;
  var h = CK.h;
  var CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "CHF", "JPY", "INR", "SEK", "NOK", "DKK", "PLN", "BRL", "MXN", "NZD", "SGD"];

  function st(key) {
    var u = CK.runtime.ui;
    var all = u.lists || (u.lists = {});
    return all[key] || (all[key] = { show: "ACTIVE", q: "" });
  }

  /* ---------------- clients ---------------- */
  function clientsView() {
    var me = CK.me();
    var s = CK.S();
    if (!CK.perm.isAdmin(me) && !CK.perm.can("createClients", me)) return U.noAccess();
    var f = st("clients");
    var admin = CK.perm.isAdmin(me);
    var list = s.clients.filter(function (c) {
      if (f.show === "ACTIVE" && c.archived) return false;
      if (f.show === "ARCHIVED" && !c.archived) return false;
      return !f.q || c.name.toLowerCase().indexOf(f.q.toLowerCase()) !== -1;
    });
    var sort = U.sortState("clients", { key: "name", dir: "asc" });
    list = CK.sortRows(list, sort.key, sort.dir, function (c) { return sort.key === "projects" ? s.projects.filter(function (p) { return p.clientId === c.id; }).length : String(c[sort.key] || "").toLowerCase(); });
    var pr = U.pager(list, U.pg("clients"), "clients");
    return h`${U.pageHead(CK.words("client"))}
      <div class="ck-card"><div class="ck-filters">
        <select class="ck-input ck-sm" data-chg="ls-show" data-k="clients" aria-label="Show">${TS.ui.options([{ value: "ACTIVE", label: "Show active" }, { value: "ARCHIVED", label: "Show archived" }, { value: "ALL", label: "Show all" }], f.show)}</select>
        <input class="ck-input ck-sm" type="search" placeholder="Search by name" aria-label="Search by name" value="${f.q}" data-inp="ls-q" data-k="clients" data-fk="cl-q"></div>
        ${CK.perm.can("createClients", me) ? h`<form class="ck-addrow" data-submit="cl-add"><input class="ck-input" name="name" placeholder="Add new Client" aria-label="Add new Client" maxlength="100" autocomplete="off"><button class="ck-btn ck-btn-primary" type="submit">ADD</button></form>` : ""}
        <table class="ck-table" data-sortkey="clients"><thead><tr>${U.sortTh("NAME", "name", sort)}${U.sortTh("ADDRESS", "address", sort)}${U.sortTh("CURRENCY", "currency", sort)}${U.sortTh("PROJECTS", "projects", sort)}<th></th></tr></thead><tbody>
        ${pr.slice.length ? pr.slice.map(function (c) {
          var n = s.projects.filter(function (p) { return p.clientId === c.id && !p.template; }).length;
          return h`<tr class="${c.archived ? "is-done" : ""}"><td>${c.name}${c.archived ? h` <span class="ck-badge">Archived</span>` : ""}</td><td class="ck-muted">${c.address || ""}</td><td>${c.currency || (CK.plan.has("clientCurrency") ? h`<span class="ck-muted">${s.ws.currency} (workspace)</span>` : h`<span class="ck-muted">${s.ws.currency}</span> ${U.lockChip("clientCurrency")}`)}</td><td>${n}</td>
            <td class="ck-right">${admin ? U.menuBtn("cl-menu", "Client actions", 'data-id="' + c.id + '"') : ""}</td></tr>`;
        }) : h`<tr><td colspan="5">${U.empty("list", "No results", f.q ? "Try adjusting the filters to get some results." : "Add your first client above.")}</td></tr>`}</tbody></table>${pr.html}</div>`;
  }
  CK.chg["ls-show"] = function (el) { st(el.getAttribute("data-k")).show = el.value; U.pg(el.getAttribute("data-k")).page = 1; CK.refresh(); };
  CK.inp["ls-q"] = function (el) { st(el.getAttribute("data-k")).q = el.value; U.pg(el.getAttribute("data-k")).page = 1; CK.refreshSoon(); };
  CK.act["cl-add"] = function (form) {
    var r = A.createClient(form.elements.name.value);
    if (!U.check(r, "Client added")) return;
    CK.refresh();
  };
  CK.act["cl-menu"] = function (el) {
    var c = CK.client(el.getAttribute("data-id"));
    TS.ui.menu(el, [
      { label: "Edit", onClick: function () { editClient(c); } },
      c.archived ? { label: "Restore", onClick: function () { if (U.check(A.updateClient(c.id, { archived: false }), "Client restored")) CK.refresh(); } } : { label: "Archive", onClick: function () { if (U.check(A.updateClient(c.id, { archived: true }), "Client archived")) CK.refresh(); } },
      { label: "Delete", danger: true, onClick: function () {
        var n = CK.S().projects.filter(function (p) { return p.clientId === c.id; }).length;
        U.confirmDelete("Delete " + c.name + "?" + (n ? " " + n + " project(s) will be left without a client." : ""), "Delete client").then(function (y) { if (y && U.check(A.deleteClient(c.id), "Client deleted")) CK.refresh(); });
      } },
    ], {});
  };
  function editClient(c) {
    var canCur = CK.plan.has("clientCurrency");
    var cur = CK.S().ws.settings.finances.currencies || [];
    var opts = TS.uniq(cur.concat(CURRENCIES));
    U.modal({
      title: "Edit client", size: "md",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="ec-n">Client name</label><input id="ec-n" class="ck-input" name="name" value="${c.name}" maxlength="100" autofocus></div>
        <div class="ck-field"><label class="ck-label" for="ec-e">Email</label><input id="ec-e" class="ck-input" type="email" name="email" value="${c.email || ""}"></div>
        <div class="ck-field"><label class="ck-label" for="ec-a">Address</label><textarea id="ec-a" class="ck-input" name="address" rows="3" maxlength="3000">${c.address || ""}</textarea></div>
        <div class="ck-field"><label class="ck-label" for="ec-c">Currency</label><select id="ec-c" class="ck-input" name="currency" ${canCur ? "" : "disabled"}><option value="">Workspace currency (${CK.S().ws.currency})</option>${TS.ui.options(opts, c.currency)}</select>${canCur ? "" : h`<div class="ck-hint">${U.lockChip("clientCurrency")} Assigning a currency to a client is a Pro feature.</div>`}</div>
        <div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, id: "save-client", onClick: function (hd, v) {
        var email = String(v.email || "").trim();
        if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { hd.el.querySelector("[data-err]").textContent = "Enter a valid email address."; return false; }
        var patch = { name: v.name, email: email, address: v.address };
        if (canCur) patch.currency = v.currency;
        var r = A.updateClient(c.id, patch);
        if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
        U.toast("Client saved");
        CK.refresh();
      } }],
    });
  }

  /* ---------------- tags ---------------- */
  function tagsView() {
    var me = CK.me();
    var s = CK.S();
    if (!CK.perm.isAdmin(me) && !CK.perm.can("createTags", me)) return U.noAccess();
    var f = st("tags");
    var admin = CK.perm.isAdmin(me);
    var list = s.tags.filter(function (t) {
      if (f.show === "ACTIVE" && t.archived) return false;
      if (f.show === "ARCHIVED" && !t.archived) return false;
      return !f.q || t.name.toLowerCase().indexOf(f.q.toLowerCase()) !== -1;
    });
    var uses = {};
    s.entries.forEach(function (e) { (e.tags || []).forEach(function (t) { uses[t] = (uses[t] || 0) + 1; }); });
    var sort = U.sortState("tags", { key: "name", dir: "asc" });
    list = CK.sortRows(list, sort.key, sort.dir, function (t) { return sort.key === "uses" ? uses[t.id] || 0 : sort.key === "status" ? (t.archived ? 1 : 0) : t.name.toLowerCase(); });
    var pr = U.pager(list, U.pg("tags"), "tags");
    return h`${U.pageHead(CK.words("tag") === "Tags" ? "Tags" : CK.words("tag"))}
      <div class="ck-card"><div class="ck-filters">
        <select class="ck-input ck-sm" data-chg="ls-show" data-k="tags" aria-label="Show">${TS.ui.options([{ value: "ACTIVE", label: "Show active" }, { value: "ARCHIVED", label: "Show archived" }, { value: "ALL", label: "Show all" }], f.show)}</select>
        <input class="ck-input ck-sm" type="search" placeholder="Search by name" aria-label="Search by name" value="${f.q}" data-inp="ls-q" data-k="tags" data-fk="tg-q"></div>
        ${CK.perm.can("createTags", me) ? h`<form class="ck-addrow" data-submit="tg-add"><input class="ck-input" name="name" placeholder="Add new tag" aria-label="Add new tag" maxlength="100" autocomplete="off"><button class="ck-btn ck-btn-primary" type="submit">ADD</button></form>` : ""}
        <table class="ck-table" data-sortkey="tags"><thead><tr>${U.sortTh("NAME", "name", sort)}${U.sortTh("STATUS", "status", sort)}${U.sortTh("USED ON", "uses", sort)}<th></th></tr></thead><tbody>
        ${pr.slice.length ? pr.slice.map(function (t) {
          return h`<tr class="${t.archived ? "is-done" : ""}"><td><span class="ck-tagchip">${t.name}</span></td><td>${t.archived ? U.badge("Archived") : U.badge("Active", "green")}</td><td>${uses[t.id] || 0} ${uses[t.id] === 1 ? "entry" : "entries"}</td><td class="ck-right">${admin ? U.menuBtn("tg-menu", "Tag actions", 'data-id="' + t.id + '"') : ""}</td></tr>`;
        }) : h`<tr><td colspan="4">${U.empty("list", "No results", f.q ? "Try adjusting the filters to get some results." : "Add your first tag above.")}</td></tr>`}</tbody></table>${pr.html}</div>`;
  }
  CK.act["tg-add"] = function (form) {
    var r = A.createTag(form.elements.name.value);
    if (!U.check(r, "Tag added")) return;
    CK.refresh();
  };
  CK.act["tg-menu"] = function (el) {
    var t = CK.tag(el.getAttribute("data-id"));
    TS.ui.menu(el, [
      { label: "Edit", onClick: function () {
        U.modal({ title: "Edit tag", size: "sm", body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="et-n">Tag name</label><input id="et-n" class="ck-input" name="name" value="${t.name}" maxlength="100" autofocus></div><div class="ts-error" data-err></div></div>`, actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, onClick: function (hd, v) {
          var r = A.updateTag(t.id, { name: v.name });
          if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
          U.toast("Tag saved");
          CK.refresh();
        } }] });
      } },
      t.archived ? { label: "Restore", onClick: function () { if (U.check(A.updateTag(t.id, { archived: false }), "Tag restored")) CK.refresh(); } } : { label: "Archive", onClick: function () { if (U.check(A.updateTag(t.id, { archived: true }), "Tag archived. It can no longer be added to new entries.")) CK.refresh(); } },
      { label: "Delete", danger: true, onClick: function () { U.confirmDelete("Delete the tag " + t.name + "? It is removed from every time entry.", "Delete tag").then(function (y) { if (y && U.check(A.deleteTag(t.id), "Tag deleted")) CK.refresh(); }); } },
    ], {});
  };

  CK.views.clients = { render: clientsView };
  CK.views.tags = { render: tagsView };
})();
