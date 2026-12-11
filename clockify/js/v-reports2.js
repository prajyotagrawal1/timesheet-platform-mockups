/*
 * Clockify mock-up: Detailed report (inline editing, time audit, bulk edit, add time for others),
 * Shared reports (create, edit, view with the creator's permissions) and Scheduled reports.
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
  var R = CK.rep;

  /* ---------------- detailed ---------------- */
  function auditFilter(rows, mode) {
    if (mode === "noproject") return rows.filter(function (x) { return !x.e.projectId; });
    if (mode === "notask") return rows.filter(function (x) { return !x.e.taskId; });
    if (mode === "suspicious") return rows.filter(function (x) { var s = C.sec(x.e); return s < 60 || s > 8 * 3600; });
    return rows;
  }
  function rowsDetail() {
    var r = R.state();
    var rows = auditFilter(R.rows(), r.audit);
    rows.sort(function (a, b) { return r.dsort === "asc" ? (a.e.start < b.e.start ? -1 : 1) : (a.e.start < b.e.start ? 1 : -1); });
    return rows;
  }
  function cellRO(r) {
    return !!r.sharedViewer || (r.rounding.mode !== "off" && CK.plan.has("rounding"));
  }
  R.pages.detail = function () {
    var r = R.state();
    var me = CK.me();
    var all = rowsDetail();
    var size = r.dsize;
    var pages = Math.max(1, Math.ceil(all.length / size));
    if (r.dpage > pages) r.dpage = pages;
    var page = all.slice((r.dpage - 1) * size, r.dpage * size);
    var ro = cellRO(r);
    var amt = R.seeAmount();
    var selIds = Object.keys(r.sel).filter(function (k) { return r.sel[k]; });
    var allOn = page.length && page.every(function (x) { return r.sel[x.e.id]; });
    var canOthers = !r.sharedViewer && CK.plan.has("addTimeForOthers") && (CK.perm.isAdmin(me) || CK.perm.setting("editOthers") !== "nobody");
    var auditOn = r.audit ? { noproject: "Without project", notask: "Without task", suspicious: "Suspicious duration" }[r.audit] : "";
    var actions = h`${CK.plan.has("timeAudit") && !r.sharedViewer ? h`<button class="ck-btn ${r.audit ? "ck-btn-on" : ""}" data-act="dt-audit" aria-haspopup="true">TIME AUDIT${auditOn ? ": " + auditOn : ""} ${CK.icon("chevD", 12)}</button>` : ""}${canOthers ? h`<button class="ck-btn" data-act="dt-others" aria-haspopup="true">ADD TIME FOR OTHERS ${CK.icon("chevD", 12)}</button>` : ""}`;
    return h`${R.header("detail")}${R.bar("detail", { actions: actions })}${R.totals(all)}
      ${ro && !r.sharedViewer ? h`<div class="ck-banner ck-banner-info">Rounding is on: entries cannot be edited in this view. Turn rounding off to edit.</div>` : ""}
      ${r.audit ? h`<div class="ck-banner ck-banner-info"><span>Time audit: showing ${CK.pluralize(all.length, "entry", "entries")} ${auditOn.toLowerCase()}.${r.audit === "suspicious" ? " Entries shorter than 1 minute or longer than 8 hours." : ""}</span><button class="ck-link" data-act="dt-audit-clear">Clear</button></div>` : ""}
      <div class="ck-card">${selIds.length ? h`<div class="ck-bulkbar"><span>${selIds.length} selected</span><button class="ck-btn" data-act="dt-bulk-edit" ${ro ? "disabled" : ""}>EDIT</button><button class="ck-btn ck-danger" data-act="dt-bulk-delete" ${ro ? "disabled" : ""}>DELETE</button><button class="ck-link" data-act="dt-sel-clear">Clear selection</button></div>` : ""}
      <div class="ck-tablescroll"><table class="ck-table ck-detail"><thead><tr>${r.sharedViewer ? "" : h`<th class="ck-chkcol"><input type="checkbox" data-chg="dt-selall" ${allOn ? "checked" : ""} aria-label="Select all entries on this page"></th>`}<th>DESCRIPTION</th><th>${CK.words("project").toUpperCase()}</th><th>TAGS</th><th title="Billable">$</th><th>TIME ENTRY</th><th class="ck-sortable is-sorted" data-act="dt-sort" aria-sort="${r.dsort === "asc" ? "ascending" : "descending"}">DATE ${CK.icon(r.dsort === "asc" ? "chevU" : "chevD", 12)}</th><th class="ck-num">DURATION</th>${amt ? h`<th class="ck-num">AMOUNT</th>` : ""}<th>USER</th><th></th></tr></thead><tbody>
      ${page.length ? page.map(function (x) { return detailRow(x, ro, amt, r); }) : h`<tr><td colspan="12">${U.empty("list", "No results", r.audit ? "Nothing to fix for this audit." : "Try adjusting the filters to get some results.")}</td></tr>`}</tbody></table></div>
      <div class="ck-pager"><label class="ck-label-inline">Rows per page <select class="ck-input ck-sm" data-chg="dt-size" aria-label="Rows per page">${TS.ui.options([50, 100, 200].map(function (n) { return { value: String(n), label: String(n) }; }), String(size))}</select></label><div class="ck-grow"></div><span class="ck-muted">${all.length ? (r.dpage - 1) * size + 1 : 0}-${Math.min(all.length, r.dpage * size)} of ${all.length}</span><button class="ck-btn ck-btn-ghost ck-btn-icon" data-act="dt-page" data-d="-1" ${r.dpage <= 1 ? "disabled" : ""} aria-label="Previous page">${CK.icon("chevL", 14)}</button><button class="ck-btn ck-btn-ghost ck-btn-icon" data-act="dt-page" data-d="1" ${r.dpage >= pages ? "disabled" : ""} aria-label="Next page">${CK.icon("chevR", 14)}</button></div></div>`;
  };
  function detailRow(x, ro, amt, r) {
    var e = x.e;
    var st = ro ? { ok: false, reason: r.sharedViewer ? "Shared reports are read-only." : "Turn rounding off to edit." } : C.editState(e, CK.me());
    var ed = st.ok;
    var p = e.projectId ? CK.proj(e.projectId) : null;
    var cl = p ? CK.client(p.clientId) : null;
    var u = CK.user(e.userId);
    var id = e.id;
    var tip = ed ? "" : 'title="' + TS.esc(st.reason) + '"';
    var bill = CK.plan.has("billable");
    return h`<tr class="ck-drow ${ed ? "" : "is-locked"}" data-id="${id}">${r.sharedViewer ? "" : h`<td class="ck-chkcol"><input type="checkbox" data-chg="dt-sel" data-id="${id}" ${r.sel[id] ? "checked" : ""} aria-label="Select entry"></td>`}
      <td>${ed ? h`<input class="ck-cellinput" data-chg="dt-note" data-id="${id}" value="${e.note}" placeholder="Add description" maxlength="3000" aria-label="Description">` : h`<span ${tip}>${e.note || h`<span class="ck-muted">(no description)</span>`}${st.ok === false && st.kind ? h` ${CK.icon("lock", 11)}` : ""}</span>`}</td>
      <td>${ed ? h`<button class="ck-cellbtn" data-act="dt-proj" data-id="${id}" aria-label="Change project">${U.projectChip(e)}</button>` : U.projectChip(e)}${cl ? h`<div class="ck-sub">${cl.name}</div>` : ""}</td>
      <td>${ed ? h`<button class="ck-cellbtn" data-act="dt-tags" data-id="${id}" aria-label="Change tags">${(e.tags || []).length ? U.tagChips(e.tags) : h`<span class="ck-muted">${CK.icon("tag", 13)}</span>`}</button>` : U.tagChips(e.tags)}</td>
      <td>${ed && bill ? h`<button class="ck-cellbtn ck-bill ${e.billable ? "is-on" : ""}" data-act="dt-bill" data-id="${id}" aria-pressed="${!!e.billable}" aria-label="Billable">${CK.icon("dollar", 15)}</button>` : h`<span class="ck-bill ${e.billable ? "is-on" : ""}">${CK.icon("dollar", 15)}</span>`}</td>
      <td class="ck-nowrap">${ed ? h`<input class="ck-cellinput ck-w80" data-chg="dt-start" data-id="${id}" value="${F.time(e.start)}" aria-label="Start time"> - <input class="ck-cellinput ck-w80" data-chg="dt-end" data-id="${id}" value="${F.time(e.end)}" aria-label="End time">` : F.timeRange(e)}</td>
      <td class="ck-nowrap">${ed ? h`<button class="ck-cellbtn" data-act="dt-date" data-id="${id}" aria-label="Change date">${F.date(D.date(e.start))}</button>` : F.date(D.date(e.start))}</td>
      <td class="ck-num">${ed ? h`<input class="ck-cellinput ck-w80 ck-num" data-chg="dt-dur" data-id="${id}" value="${F.dur(x.c.sec)}" aria-label="Duration">` : F.dur(x.c.sec)}</td>
      ${amt ? h`<td class="ck-num">${x.c.amount == null ? "" : F.amount(x.c.amount, x.c.currency)}${x.c.rate != null && e.billable ? h`<div class="ck-sub">${F.amount(x.c.rate, x.c.currency)}/h</div>` : ""}</td>` : ""}
      <td class="ck-nowrap">${u ? u.name : "Deleted user"}</td>
      <td>${r.sharedViewer ? "" : U.menuBtn("dt-menu", "Entry actions", 'data-id="' + id + '"')}</td></tr>`;
  }
  function patchEntry(id, patch, okMsg) {
    var r = A.updateEntry(CK.me(), id, patch);
    if (!U.check(r, okMsg)) { CK.refresh(); return false; }
    CK.refresh();
    return true;
  }
  CK.chg["dt-note"] = function (el) { patchEntry(el.getAttribute("data-id"), { note: el.value }); };
  CK.chg["dt-start"] = function (el) {
    var e = CK.entry(el.getAttribute("data-id"));
    var t = CK.parse.clock(el.value);
    if (!t) { U.error("Enter a valid start time, for example 9:00 AM."); return CK.refresh(); }
    var sd = D.date(e.start);
    var span = e.end ? D.diffSec(e.start, e.end) : 0;
    var ns = sd + "T" + t;
    var patch = { start: ns };
    if (e.end) patch.end = D.date(e.end) + "T" + D.time(e.end);
    if (e.end && patch.end <= ns) patch.end = D.addMin(ns, Math.max(1, Math.round(span / 60)));
    patchEntry(e.id, patch);
  };
  CK.chg["dt-end"] = function (el) {
    var e = CK.entry(el.getAttribute("data-id"));
    var t = CK.parse.clock(el.value);
    if (!t) { U.error("Enter a valid end time, for example 5:30 PM."); return CK.refresh(); }
    var sd = D.date(e.start);
    var st = D.time(e.start);
    patchEntry(e.id, { end: (t <= st ? D.addDays(sd, 1) : sd) + "T" + t });
  };
  CK.chg["dt-dur"] = function (el) {
    var e = CK.entry(el.getAttribute("data-id"));
    var sec = CK.parse.duration(el.value, F.durMode() === "decimal");
    if (sec == null || sec <= 0) { U.error("Enter a valid duration, for example 1:30 or 1.5."); return CK.refresh(); }
    patchEntry(e.id, { end: D.addMin(e.start, Math.round(sec / 60)) });
  };
  CK.chg["dt-sel"] = function (el) { var r = R.state(); r.sel[el.getAttribute("data-id")] = el.checked; CK.refresh(); };
  CK.chg["dt-selall"] = function (el) {
    var r = R.state();
    var all = rowsDetail();
    all.slice((r.dpage - 1) * r.dsize, r.dpage * r.dsize).forEach(function (x) { r.sel[x.e.id] = el.checked; });
    CK.refresh();
  };
  CK.chg["dt-size"] = function (el) { var r = R.state(); r.dsize = +el.value; r.dpage = 1; CK.refresh(); };
  CK.act["dt-page"] = function (el) { var r = R.state(); r.dpage += +el.getAttribute("data-d"); CK.refresh(); };
  CK.act["dt-sort"] = function () { var r = R.state(); r.dsort = r.dsort === "asc" ? "desc" : "asc"; CK.refresh(); };
  CK.act["dt-sel-clear"] = function () { R.state().sel = {}; CK.refresh(); };
  CK.act["dt-proj"] = function (el) {
    var e = CK.entry(el.getAttribute("data-id"));
    U.projectPicker(el, { userId: e.userId, onPick: function (pid, tid) { patchEntry(e.id, { projectId: pid, taskId: tid || "" }); } });
  };
  CK.act["dt-tags"] = function (el) {
    var e = CK.entry(el.getAttribute("data-id"));
    U.tagPicker(el, { selected: e.tags || [], onChange: function (ids) { var r = A.updateEntry(CK.me(), e.id, { tags: ids }); if (!U.check(r)) return; CK.refresh(); } });
  };
  CK.act["dt-bill"] = function (el) {
    var e = CK.entry(el.getAttribute("data-id"));
    patchEntry(e.id, { billable: !e.billable });
  };
  CK.act["dt-date"] = function (el) {
    var e = CK.entry(el.getAttribute("data-id"));
    U.pickDate(el, D.date(e.start), function (nd) {
      var span = D.diffSec(e.start, e.end);
      var ns = nd + "T" + D.time(e.start);
      patchEntry(e.id, { start: ns, end: D.addMin(ns, Math.round(span / 60)) });
    });
  };
  CK.act["dt-menu"] = function (el) {
    var id = el.getAttribute("data-id");
    var e = CK.entry(id);
    var ro = cellRO(R.state());
    TS.ui.menu(el, [
      { label: "Edit", disabled: ro, onClick: function () { U.entryModal({ entry: e }); } },
      { label: "Duplicate", disabled: ro, onClick: function () { if (U.check(A.duplicateEntry(CK.me(), id), "Entry duplicated")) CK.refresh(); } },
      { label: "Add description", disabled: ro || !!e.note, onClick: function () { var inp = document.querySelector('tr[data-id="' + id + '"] [data-chg="dt-note"]'); if (inp) inp.focus(); } },
      { divider: true },
      { label: "Delete", danger: true, disabled: ro, onClick: function () { CK.flow.deleteEntry(id, function () { delete R.state().sel[id]; }); } },
    ], { align: "right" });
  };
  CK.act["dt-bulk-edit"] = function () {
    var r = R.state();
    var ids = Object.keys(r.sel).filter(function (k) { return r.sel[k]; });
    CK.flow.bulkEditModal(ids, function () { r.sel = {}; CK.refresh(); });
  };
  CK.act["dt-bulk-delete"] = function () {
    var r = R.state();
    var ids = Object.keys(r.sel).filter(function (k) { return r.sel[k]; });
    U.confirmDelete("Delete " + CK.pluralize(ids.length, "selected entry", "selected entries") + "? You can undo this right after.", "Delete entries").then(function (y) {
      if (!y) return;
      var res = A.bulkDelete(CK.me(), ids);
      if (res.failed.length) U.error(CK.pluralize(res.failed.length, "entry", "entries") + " not deleted: " + res.failed[0].reason);
      if (res.removed.length) U.toast(CK.pluralize(res.removed.length, "entry", "entries") + " deleted", { undo: function () { A.restoreEntries(res.removed); CK.refresh(); } });
      r.sel = {};
      CK.refresh();
    });
  };
  CK.act["dt-audit"] = function (el) {
    var r = R.state();
    TS.ui.menu(el, [
      { label: "Without project", checked: r.audit === "noproject", onClick: function () { r.audit = "noproject"; r.dpage = 1; CK.refresh(); } },
      { label: "Without task", checked: r.audit === "notask", onClick: function () { r.audit = "notask"; r.dpage = 1; CK.refresh(); } },
      { label: "Suspicious duration (< 1 min or > 8 h)", checked: r.audit === "suspicious", onClick: function () { r.audit = "suspicious"; r.dpage = 1; CK.refresh(); } },
      { divider: true },
      { label: "Show all entries", onClick: function () { r.audit = ""; CK.refresh(); } },
    ], {});
  };
  CK.act["dt-audit-clear"] = function () { R.state().audit = ""; CK.refresh(); };
  CK.act["dt-others"] = function (el) {
    var me = CK.me();
    var users = CK.S().users.filter(function (u) { return u.status === "ACTIVE" && CK.perm.canEditOthers(me, u.id); });
    if (!users.length) return U.error("You do not have permission to add time for others.");
    TS.ui.picker(el, { items: users.map(function (u) { return { id: u.id, label: u.name, sub: u.email }; }), search: true, placeholder: "Search user", width: 280, onPick: function (id) {
      U.entryModal({ userId: id, via: "detailed", title: "Add time for " + CK.userName(id), onDone: function () { CK.refresh(); } });
    } });
  };
  CK.act["rep-invoice"] = function () {
    var rows = R.rows().filter(function (x) { return x.e.billable && !x.e.invoiceId && x.e.projectId; });
    if (!rows.length) return U.error("There is no uninvoiced billable time in this report.");
    if (CK.invoiceFlow && CK.invoiceFlow.fromReport) CK.invoiceFlow.fromReport(rows.map(function (x) { return x.e.id; }), R.state().rounding);
  };

  /* ---------------- shared reports ---------------- */
  function sharedVisible(sh) {
    var me = CK.me();
    if (CK.perm.isAdmin(me) && sh.visibility === "public") return true;
    if (CK.perm.isAdmin(me) && sh.createdBy === me.id) return true;
    if (sh.createdBy === me.id) return true;
    if (sh.visibility === "public") return true;
    return (sh.userIds || []).indexOf(me.id) !== -1;
  }
  function typeLabel(t) { return { summary: "Summary", detailed: "Detailed", detail: "Detailed", weekly: "Weekly" }[t] || t; }
  var tabState = function () { var u = CK.runtime.ui; return (u.sharedTab = u.sharedTab || { tab: "shared" }); };
  R.pages.shared = function (route) {
    if (route.parts[2]) return viewShared(route.parts[2]);
    var me = CK.me();
    var st = tabState();
    var canSched = CK.perm.isAdmin(me);
    if (route.query && route.query.tab) st.tab = route.query.tab;
    if (st.tab === "scheduled" && !canSched) st.tab = "shared";
    var list = CK.S().shared.filter(sharedVisible);
    return h`${R.header("shared")}
      <div class="ck-subtabs" role="tablist"><button class="ck-subtab ${st.tab === "shared" ? "is-on" : ""}" role="tab" data-act="sh-tab" data-v="shared" aria-selected="${st.tab === "shared"}">Shared reports</button>${canSched ? h`<button class="ck-subtab ${st.tab === "scheduled" ? "is-on" : ""}" role="tab" data-act="sh-tab" data-v="scheduled" aria-selected="${st.tab === "scheduled"}">Scheduled reports ${CK.plan.has("scheduledReports") ? "" : U.lockChip("scheduledReports")}</button>` : ""}</div>
      ${st.tab === "scheduled" ? scheduledTab() : h`<div class="ck-card"><table class="ck-table"><thead><tr><th>NAME</th><th>TYPE</th><th>CREATED BY</th><th>VISIBILITY</th><th>DATE RANGE</th><th class="ck-actcol">ACTIONS</th></tr></thead><tbody>
      ${list.length ? list.map(function (sh) {
        var mine = sh.createdBy === me.id || CK.perm.isAdmin(me);
        return h`<tr data-id="${sh.id}"><td><a href="#/reports/shared/${sh.id}" class="ck-bold">${sh.name}</a></td><td>${typeLabel(sh.type)}</td><td>${CK.userName(sh.createdBy)}</td><td>${sh.visibility === "public" ? "Public" : "Private (" + CK.pluralize((sh.userIds || []).length, "user") + ")"}</td><td>${sh.lockDates ? CK.icon("lock", 11) + " " : ""}${F.date(sh.range.from)} - ${F.date(sh.range.to)}</td>
          <td class="ck-actcol"><button class="ck-iconbtn" data-act="sh-copy" data-id="${sh.id}" title="Copy link" aria-label="Copy link">${CK.icon("link", 16)}</button><a class="ck-iconbtn" href="#/reports/shared/${sh.id}" title="Open" aria-label="Open">${CK.icon("eye", 16)}</a>${mine ? h`<button class="ck-iconbtn" data-act="sh-edit" data-id="${sh.id}" title="Edit" aria-label="Edit">${CK.icon("edit", 16)}</button><button class="ck-iconbtn" data-act="sh-del" data-id="${sh.id}" title="Delete" aria-label="Delete">${CK.icon("trash", 16)}</button>` : ""}</td></tr>`;
      }) : h`<tr><td colspan="6">${U.empty("share", "No shared reports yet", "Open a Summary, Detailed or Weekly report and press SHARE to create a link.")}</td></tr>`}</tbody></table></div>`}`;
  };
  CK.act["sh-tab"] = function (el) {
    var v = el.getAttribute("data-v");
    if (v === "scheduled" && !CK.plan.has("scheduledReports")) return CK.plan.upsell("scheduledReports");
    tabState().tab = v;
    CK.refresh();
  };
  CK.act["sh-copy"] = function (el) {
    var sh = TS.byId(CK.S().shared, el.getAttribute("data-id"));
    CK.act["copy-text"]({ getAttribute: function () { return "https://clockify.example/shared/" + sh.token; } });
  };
  CK.act["sh-del"] = function (el) {
    var id = el.getAttribute("data-id");
    var sh = TS.byId(CK.S().shared, id);
    U.confirmDelete("Delete the shared report " + sh.name + "? Anyone with the link loses access.", "Delete shared report").then(function (y) {
      if (!y) return;
      CK.commit(function (s) { s.shared = s.shared.filter(function (x) { return x.id !== id; }); CK.audit("Workspace settings", "Deleted shared report", sh.name); });
      U.toast("Shared report deleted");
      CK.refresh();
    });
  };
  CK.act["sh-edit"] = function (el) {
    var sh = TS.byId(CK.S().shared, el.getAttribute("data-id"));
    var users = CK.S().users.filter(function (u) { return u.status === "ACTIVE"; });
    U.modal({
      title: "Edit shared report", size: "md",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="se-n">Name <span class="ck-req">*</span></label><input id="se-n" class="ck-input" name="name" maxlength="250" value="${sh.name}"></div>
        <div class="ck-field"><label class="ck-label">Visibility</label><label class="ck-check ck-block"><input type="radio" name="vis" value="public" ${sh.visibility === "public" ? "checked" : ""}><span>Public link</span></label><label class="ck-check ck-block"><input type="radio" name="vis" value="private" ${sh.visibility === "private" ? "checked" : ""}><span>Private (specific users)</span></label>
        <div class="ck-checklist ck-mt" id="se-users" ${sh.visibility === "private" ? "" : "hidden"}>${users.map(function (u) { return h`<label class="ck-check ck-block"><input type="checkbox" name="su" value="${u.id}" ${(sh.userIds || []).indexOf(u.id) !== -1 ? "checked" : ""}><span>${u.name}</span></label>`; })}</div></div>
        <label class="ck-check ck-block"><input type="checkbox" name="lock" ${sh.lockDates ? "checked" : ""}><span>Lock dates</span></label>
        <div class="ck-field ck-mt"><label class="ck-label" for="se-o">Always open as</label><select id="se-o" class="ck-input" name="openAs">${TS.ui.options([{ value: "summary", label: "Summary" }, { value: "detailed", label: "Detailed" }, { value: "weekly", label: "Weekly" }], sh.openAs || sh.type)}</select></div><div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, id: "sh-save", onClick: function (hd, v) {
        var name = String(v.name || "").trim();
        var err = hd.el.querySelector("[data-err]");
        if (!name) { err.textContent = "Enter a name."; return false; }
        var ids = [].concat(v.su === false || v.su == null ? [] : v.su);
        if (v.vis === "private" && !ids.length) { err.textContent = "Choose at least one user for a private report."; return false; }
        CK.commit(function () { sh.name = name; sh.visibility = v.vis; sh.userIds = v.vis === "private" ? ids : []; sh.lockDates = !!v.lock; sh.openAs = v.openAs; CK.audit("Workspace settings", "Updated shared report", name); });
        delete (CK.runtime.ui.repShared || {})[sh.id];
        U.toast("Shared report updated");
        CK.refresh();
      } }],
      onOpen: function (hd) { hd.el.addEventListener("change", function (e) { if (e.target.name === "vis") hd.el.querySelector("#se-users").hidden = e.target.value !== "private"; }); },
    });
  };
  function viewShared(id) {
    var sh = TS.byId(CK.S().shared, id);
    if (!sh) return U.noAccess("This shared report does not exist or was deleted.");
    if (!sharedVisible(sh)) return U.noAccess("This is a private shared report. Ask " + CK.userName(sh.createdBy) + " to add you.");
    R.enterShared(sh);
    var kind = { summary: "summary", detailed: "detail", detail: "detail", weekly: "weekly" }[sh.openAs || sh.type] || "summary";
    var inner = R.pages[kind]();
    return h`<div class="ck-banner ck-banner-info ck-sharedbanner"><span>${CK.icon("share", 14)} <strong>${sh.name}</strong> - shared by ${CK.userName(sh.createdBy)}. Amounts, time zone and week start follow the creator's permissions. ${sh.lockDates ? "Dates are locked." : ""}</span><a class="ck-link" href="#/reports/shared">Back to shared reports</a></div>${inner}`;
  }

  /* ---------------- scheduled reports ---------------- */
  var RANGES = ["Yesterday", "Last week", "Last month", "This week so far", "This month so far"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function scheduledTab() {
    var list = CK.S().scheduled;
    if (!CK.plan.has("scheduledReports")) return U.upsellPage("scheduledReports", "Email Summary, Detailed or Weekly reports to your team on a schedule.");
    return h`<div class="ck-card"><div class="ck-filters"><span class="ck-muted">A link to the report is emailed on the schedule below. Emails land in the Emails outbox page of this mock-up.</span><div class="ck-grow"></div><button class="ck-btn ck-btn-primary" data-act="sc-add" id="sc-add">${CK.icon("plus", 14)} NEW SCHEDULED REPORT</button></div>
      <table class="ck-table"><thead><tr><th>NAME</th><th>REPORT</th><th>FREQUENCY</th><th>DATE RANGE</th><th>RECIPIENTS</th><th>FORMAT</th><th>NEXT RUN</th><th>ON</th><th class="ck-actcol">ACTIONS</th></tr></thead><tbody>
      ${list.length ? list.map(function (sc) {
        return h`<tr data-id="${sc.id}"><td class="ck-bold">${sc.name}</td><td>${typeLabel(sc.reportType)}</td><td>${CK.cap(sc.frequency)}${sc.frequency === "weekly" ? " on " + DAYS[+sc.day] : sc.frequency === "monthly" ? " on day " + sc.day : ""} at ${sc.time}</td><td>${sc.range}</td><td>${CK.pluralize(sc.recipients.length, "recipient")}<div class="ck-sub">${sc.recipients.join(", ")}</div></td><td>${sc.format.toUpperCase()}</td><td>${sc.enabled ? F.date(D.date(sc.nextRun)) + " " + sc.nextRun.slice(11, 16) : "Paused"}</td>
          <td><label class="ck-switch"><input type="checkbox" data-chg="sc-toggle" data-id="${sc.id}" ${sc.enabled ? "checked" : ""} aria-label="Enable ${sc.name}"><span class="ck-switch-track"></span></label></td>
          <td class="ck-actcol"><button class="ck-iconbtn" data-act="sc-send" data-id="${sc.id}" title="Send now" aria-label="Send now">${CK.icon("mail", 16)}</button><button class="ck-iconbtn" data-act="sc-edit" data-id="${sc.id}" title="Edit" aria-label="Edit">${CK.icon("edit", 16)}</button><button class="ck-iconbtn" data-act="sc-del" data-id="${sc.id}" title="Delete" aria-label="Delete">${CK.icon("trash", 16)}</button></td></tr>`;
      }) : h`<tr><td colspan="9">${U.empty("mail", "No scheduled reports", "Create one to email a report every day, week or month.")}</td></tr>`}</tbody></table></div>`;
  }
  CK.chg["sc-toggle"] = function (el) {
    var sc = TS.byId(CK.S().scheduled, el.getAttribute("data-id"));
    CK.commit(function () { sc.enabled = el.checked; if (sc.enabled) sc.nextRun = A.nextRun(sc, CK.now()); });
    CK.refresh();
  };
  function scModal(sc) {
    var s = CK.S();
    var cur = sc || { name: "", reportType: "summary", frequency: "weekly", day: 1, time: "08:00", recipients: [CK.me().email], format: "pdf", range: "Last week", enabled: true };
    U.modal({
      title: sc ? "Edit scheduled report" : "New scheduled report", size: "md",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="sc-n">Name <span class="ck-req">*</span></label><input id="sc-n" class="ck-input" name="name" maxlength="250" value="${cur.name}" autofocus></div>
        <div class="ck-row2"><div class="ck-field"><label class="ck-label" for="sc-t">Report</label><select id="sc-t" class="ck-input" name="reportType">${TS.ui.options([{ value: "summary", label: "Summary" }, { value: "detailed", label: "Detailed" }, { value: "weekly", label: "Weekly" }], cur.reportType)}</select></div>
        <div class="ck-field"><label class="ck-label" for="sc-f">Format</label><select id="sc-f" class="ck-input" name="format">${TS.ui.options([{ value: "pdf", label: "PDF" }, { value: "csv", label: "CSV" }, { value: "xlsx", label: "Excel" }], cur.format)}</select></div></div>
        <div class="ck-row3"><div class="ck-field"><label class="ck-label" for="sc-fr">Frequency</label><select id="sc-fr" class="ck-input" name="frequency">${TS.ui.options([{ value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }], cur.frequency)}</select></div>
        <div class="ck-field"><label class="ck-label" for="sc-d">Day</label><select id="sc-d" class="ck-input" name="day">${(cur.frequency === "monthly" ? Array.from({ length: 28 }, function (_, i) { return { value: String(i + 1), label: "Day " + (i + 1) }; }) : DAYS.map(function (d, i) { return { value: String(i), label: d }; })).map(function (o) { return h`<option value="${o.value}" ${String(cur.day) === o.value ? "selected" : ""}>${o.label}</option>`; })}</select></div>
        <div class="ck-field"><label class="ck-label" for="sc-ti">Time</label><input id="sc-ti" class="ck-input" name="time" type="time" value="${cur.time}"></div></div>
        <div class="ck-field"><label class="ck-label" for="sc-r">Date range</label><select id="sc-r" class="ck-input" name="range">${TS.ui.options(RANGES.map(function (r) { return { value: r, label: r }; }), cur.range)}</select></div>
        <div class="ck-field"><label class="ck-label" for="sc-e">Recipients <span class="ck-req">*</span></label><textarea id="sc-e" class="ck-input" name="recipients" rows="2" placeholder="Emails separated by comma or space">${cur.recipients.join(", ")}</textarea></div><div class="ts-error" data-err></div></div>`,
      onOpen: function (hd) {
        var fr = hd.el.querySelector("#sc-fr");
        fr.addEventListener("change", function () {
          var d = hd.el.querySelector("#sc-d");
          d.disabled = fr.value === "daily";
          d.innerHTML = fr.value === "monthly" ? Array.from({ length: 28 }, function (_, i) { return '<option value="' + (i + 1) + '">Day ' + (i + 1) + "</option>"; }).join("") : DAYS.map(function (x, i) { return '<option value="' + i + '"' + (i === 1 ? " selected" : "") + ">" + x + "</option>"; }).join("");
        });
        hd.el.querySelector("#sc-d").disabled = fr.value === "daily";
      },
      actions: [{ label: "CANCEL" }, { label: sc ? "SAVE" : "CREATE", primary: true, id: "sc-save", onClick: function (hd, v) {
        var err = hd.el.querySelector("[data-err]");
        var name = String(v.name || "").trim();
        if (!name) { err.textContent = "Enter a name for the scheduled report."; return false; }
        var em = CK.parseEmails(v.recipients);
        if (!em.ok.length) { err.textContent = "Add at least one valid email address."; return false; }
        if (em.bad.length) { err.textContent = "Not a valid email: " + em.bad.join(", "); return false; }
        if (!v.time) { err.textContent = "Choose a time."; return false; }
        var obj = Object.assign(sc || { id: CK.id("sc"), createdBy: CK.me().id, lastSent: "", sentCount: 0 }, { name: name, reportType: v.reportType, format: v.format, frequency: v.frequency, day: v.frequency === "daily" ? 0 : +v.day, time: v.time, range: v.range, recipients: em.ok });
        obj.nextRun = A.nextRun(obj, CK.now());
        CK.commit(function () { if (!sc) s.scheduled.push(obj); CK.audit("Workspace settings", sc ? "Updated scheduled report" : "Created scheduled report", name); });
        U.toast(sc ? "Scheduled report updated" : "Scheduled report created");
        CK.refresh();
      } }],
    });
  }
  CK.act["sc-add"] = function () { scModal(null); };
  CK.act["sc-edit"] = function (el) { scModal(TS.byId(CK.S().scheduled, el.getAttribute("data-id"))); };
  CK.act["sc-send"] = function (el) {
    var sc = TS.byId(CK.S().scheduled, el.getAttribute("data-id"));
    CK.commit(function () {
      sc.lastSent = CK.now();
      sc.sentCount = (sc.sentCount || 0) + 1;
      sc.recipients.forEach(function (to) { CK.email(to, "Scheduled report: " + sc.name, "Your " + sc.frequency + " " + sc.reportType + " report (" + sc.format.toUpperCase() + ") is ready. Date range: " + sc.range + ".", "report"); });
    });
    U.toast("Report sent to " + CK.pluralize(sc.recipients.length, "recipient"));
    CK.refresh();
  };
  CK.act["sc-del"] = function (el) {
    var id = el.getAttribute("data-id");
    var sc = TS.byId(CK.S().scheduled, id);
    U.confirmDelete("Delete the scheduled report " + sc.name + "?", "Delete scheduled report").then(function (y) {
      if (!y) return;
      CK.commit(function (s) { s.scheduled = s.scheduled.filter(function (x) { return x.id !== id; }); CK.audit("Workspace settings", "Deleted scheduled report", sc.name); });
      U.toast("Scheduled report deleted");
      CK.refresh();
    });
  };
})();
