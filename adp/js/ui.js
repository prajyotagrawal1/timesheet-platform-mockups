/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: view helpers, icons, event registry and the route table. */
(function (root) {
  "use strict";
  var ADP = root.ADP;
  var D = TS.d;
  var E = ADP.eng;
  var h = TS.html;
  var raw = TS.raw;
  var esc = TS.esc;
  var UI = (ADP.ui = {});
  UI.h = h; UI.raw = raw; UI.esc = esc;
  ADP.V = {}; // per-view, non-persistent UI state
  ADP.H = {}; // click handlers by data-act
  ADP.C = {}; // change handlers by data-chg
  ADP.on = function (name, fn) { ADP.H[name] = fn; };
  ADP.onChange = function (name, fn) { ADP.C[name] = fn; };
  var ROUTES = (ADP.routes = {});
  ADP.route = function (path, def) { ROUTES[path] = def; };

  var ICONS = {
    clock: "M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z",
    check: "M5 12.5l4.5 4.5L19 7.5",
    pencil: "M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3",
    plus: "M12 5v14M5 12h14",
    trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
    lock: "M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z",
    unlock: "M7 11V8a5 5 0 019.5-2M6 11h12v9H6z",
    warn: "M12 4l9 16H3L12 4zM12 10v5M12 17.5v.5",
    flag: "M6 21V4M6 5h11l-2 4 2 4H6",
    bell: "M6 17V11a6 6 0 0112 0v6l2 2H4l2-2zM10 21h4",
    help: "M12 3a9 9 0 100 18 9 9 0 000-18zM9.5 9.5a2.5 2.5 0 115 .5c0 1.5-2.5 2-2.5 3.5M12 17v.5",
    search: "M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4",
    user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
    calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
    chevron: "M9 6l6 6-6 6",
    down: "M6 9l6 6 6-6",
    dots: "M5 12h.01M12 12h.01M19 12h.01",
    download: "M12 4v11M7 11l5 5 5-5M5 20h14",
    print: "M7 8V4h10v4M6 17H4v-7h16v7h-2M7 14h10v6H7z",
    x: "M6 6l12 12M18 6L6 18",
    info: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.5v.5",
    inbox: "M4 13l2-8h12l2 8M4 13v6h16v-6M4 13h5l1 2h4l1-2h5",
    doc: "M7 3h8l4 4v14H7zM14 3v5h5M10 13h6M10 17h6",
    swap: "M4 8h14l-3-3M20 16H6l3 3",
    send: "M4 12l16-8-6 16-3-7-7-1z",
    people: "M9 11a3 3 0 100-6 3 3 0 000 6zM3 20a6 6 0 0112 0M17 11a2.5 2.5 0 100-5M17 14a5 5 0 014 6",
    dollar: "M12 3v18M16 7.5c0-1.5-1.8-2.5-4-2.5s-4 1-4 2.8c0 3.7 8 1.7 8 5.4 0 1.9-1.8 2.8-4 2.8s-4-1.1-4-2.6",
    play: "M7 5l12 7-12 7z",
    stop: "M6 6h12v12H6z",
    meal: "M7 3v8M5 3v5a2 2 0 004 0V3M7 11v10M17 3c-2 2-3 5-3 8h3v10",
    transfer: "M4 8h14l-3-3M20 16H6l3 3",
    map: "M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z",
    gear: "M12 9a3 3 0 100 6 3 3 0 000-6zM19 12l2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2l-1-2-3 1 .5 2L6.5 8 4.5 8 3.5 11l2 1v2l-2 1 1 3 2-.5L8 19l-.5 2 3 1 1-2h2l1 2 3-1-.5-2L18 17.5l2 .5 1-3-2-1z",
    mail: "M3 6h18v12H3zM3 7l9 7 9-7",
    star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
    face: "M12 3a9 9 0 100 18 9 9 0 000-18zM9 10v1M15 10v1M8.5 15c1 1.5 2.2 2 3.5 2s2.5-.5 3.5-2",
    fingerprint: "M6 18c0-6 2-11 6-11s6 5 6 11M9 20c0-5 1-9 3-9s3 4 3 9M12 14v6",
    qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM19 14v6M14 19h3",
    badge: "M5 4h14v16H5zM9 9a2 2 0 104 0 2 2 0 00-4 0zM8 16c.5-2 2-3 3-3s2.5 1 3 3",
    mobile: "M8 3h8v18H8zM11 18h2",
    ok: "M12 3a9 9 0 100 18 9 9 0 000-18zM8 12.5l3 3 5-6",
  };
  UI.icon = function (name, size, cls) {
    var d = ICONS[name] || ICONS.info;
    var sz = size || 16;
    return raw('<svg class="adp-ic' + (cls ? " " + cls : "") + '" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>');
  };
  UI.logo = function (sub) {
    return raw('<span class="adp-logo" aria-label="ADP Workforce Now"><svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="16" fill="#d0271d"/><path d="M9 24l8-15 8 15h-4.5L17 16.5 13.5 24z" fill="#fff"/><circle cx="17" cy="23.2" r="1.7" fill="#d0271d"/></svg><span class="adp-logo-t"><b>ADP</b><i>' + esc(sub || "Workforce Now") + "</i></span></span>");
  };
  UI.btn = function (label, act, o) {
    o = o || {};
    var data = "";
    Object.keys(o.data || {}).forEach(function (k) { data += " data-" + k + '="' + esc(o.data[k]) + '"'; });
    return raw('<button type="button" class="adp-btn ' + (o.cls || "") + '" data-act="' + esc(act) + '"' + data + (o.disabled ? " disabled" : "") + (o.title ? ' title="' + esc(o.title) + '"' : "") + (o.id ? ' id="' + esc(o.id) + '"' : "") + ">" + (o.icon ? UI.icon(o.icon, 14).toString() + " " : "") + esc(label) + "</button>");
  };
  UI.link = function (label, act, data, cls) {
    var d = "";
    Object.keys(data || {}).forEach(function (k) { d += " data-" + k + '="' + esc(data[k]) + '"'; });
    return raw('<a href="#" class="adp-a ' + (cls || "") + '" data-act="' + esc(act) + '"' + d + ">" + esc(label) + "</a>");
  };
  UI.nav = function (label, path, query, cls) {
    var q = query && Object.keys(query).length ? "?" + new URLSearchParams(query).toString() : "";
    return raw('<a class="adp-a ' + (cls || "") + '" href="#' + esc(path + q) + '" data-nav>' + esc(label) + "</a>");
  };
  UI.hm = function (min) { return min ? TS.dur.hm(min) : "0:00"; };
  UI.hmBlank = function (min) { return min ? TS.dur.hm(min) : ""; };
  UI.dec = function (min) { return TS.dur.dec(min || 0); };
  UI.date = function (d) { return D.fmt(d, "M/D/YYYY"); };
  UI.dayLabel = function (d) { return D.fmt(d, "ddd M/D"); };
  UI.stamp = function (at) { return at ? D.fmt(at, "M/D/YYYY h:mm A") : ""; };
  UI.time = function (dt) { return dt ? D.fmtTime(dt) : ""; };
  UI.badge = function (label, tone) { return raw('<span class="adp-badge adp-b-' + esc(tone || "gray") + '">' + esc(label) + "</span>"); };
  UI.callout = function (type, content, extra) { return h`<div class="adp-callout adp-c-${type}" role="${type === "err" ? "alert" : "status"}">${UI.icon(type === "ok" ? "ok" : type === "err" ? "warn" : type === "warn" ? "warn" : "info", 18)}<div>${content}${extra || ""}</div></div>`; };
  UI.empty = function (title, text) { return h`<div class="adp-empty"><div class="adp-empty-t">${title}</div>${text ? h`<div class="adp-muted">${text}</div>` : ""}</div>`; };
  UI.opts = function (list, selected) { return TS.ui.options(list, selected); };
  UI.field = function (label, control, err, hint) { return h`<label class="adp-field"><span class="adp-lbl">${label}</span>${control}${hint ? h`<span class="adp-hint">${hint}</span>` : ""}${err ? h`<span class="adp-err" role="alert">${err}</span>` : ""}</label>`; };
  UI.empOpts = function (ids, selected, blank) {
    var list = ids.map(function (id) { return { value: id, label: E.name(id) }; }).sort(function (a, b) { return a.label < b.label ? -1 : 1; });
    if (blank) list.unshift({ value: "", label: blank });
    return UI.opts(list, selected);
  };
  UI.flash = function (res, okMsg) {
    if (res && res.ok) { TS.ui.toast(res.message || okMsg || "Saved.", { type: "success" }); return true; }
    TS.ui.toast((res && res.error) || "That did not work.", { type: "error", ms: 7000 });
    return false;
  };
  UI.errBox = function (res) { return res && !res.ok ? UI.callout("err", res.error) : ""; };
  UI.rerender = function () { if (ADP.render) ADP.render(); };
  UI.download = function (name, rows, headers) { TS.download(name, TS.csv(rows, headers)); };
  UI.q = function () { return TS.route.parse().query; };
  UI.go = function (path, query) { TS.route.go(path, query); };
  UI.modal = function (o) { return TS.ui.modal(o); };
  UI.confirm = function (o) { return TS.ui.confirm(o); };
  UI.pairStatus = function (st) {
    var map = { processed: ["ok", "green", "Processed"], unprocessed: ["clock", "gray", "Unprocessed: choose Save & Calculate to process"], warning: ["warn", "amber", "Warning"], error: ["warn", "red", "Error"], adjustment: ["dollar", "purple", "Payroll adjustment"], validation: ["x", "red", "Validation error"] };
    var m = map[st] || map.processed;
    return h`<span class="adp-si adp-si-${m[1]}" title="${m[2]}" role="img" aria-label="${m[2]}">${UI.icon(m[0], 14)}</span>`;
  };
  UI.legend = function () {
    var rows = [["processed", "Processed", "The time pair was calculated and has no open exceptions."], ["unprocessed", "Unprocessed", "Saved but not calculated. Use Save & Calculate."], ["warning", "Warning", "An exception that does not block payroll, for example Late In."], ["error", "Error", "Must be corrected before payroll, for example a missed punch."], ["adjustment", "Payroll adjustment", "Entered by a practitioner for a closed pay period."], ["validation", "Validation error", "Time In or Time Out is invalid."]];
    return h`<table class="adp-tbl adp-tbl-sm"><thead><tr><th>Indicator</th><th>Meaning</th></tr></thead><tbody>${rows.map(function (r) { return h`<tr><td>${UI.pairStatus(r[0])} ${r[1]}</td><td>${r[2]}</td></tr>`; })}<tr><td><span class="adp-sw adp-sw-red"></span> Red cell</td><td>Missed punch: Time Out is missing.</td></tr><tr><td><span class="adp-sw adp-sw-yellow"></span> Yellow flag</td><td>Day worked fewer or more hours than scheduled.</td></tr><tr><td><span class="adp-sw adp-sw-hatch"></span> Gray crosshatch</td><td>Timecard signed off.</td></tr><tr><td><span class="adp-sw adp-sw-orange"></span> Orange Save</td><td>Unsaved edits.</td></tr><tr><td><span class="adp-ghost">8:30 AM</span> Light gray text</td><td>Scheduled times or default labor values, not recorded time.</td></tr></tbody></table>`;
  };
  UI.openLegend = function () { UI.modal({ title: "Legend", size: "lg", body: UI.legend(), actions: [{ label: "Close", primary: true }] }); };

  /** Standard data table. cols: [{key,label,cls,render(row)->html,sort?}] */
  UI.table = function (cols, rows, o) {
    o = o || {};
    if (!rows.length) return UI.empty(o.emptyTitle || "No records found", o.emptyText || "");
    return h`<div class="adp-tbl-wrap"><table class="adp-tbl${o.cls ? " " + o.cls : ""}"><thead><tr>${cols.map(function (c) { return h`<th class="${c.cls || ""}" scope="col">${c.label}</th>`; })}</tr></thead><tbody>${rows.map(function (r, i) { return h`<tr${o.rowAttr ? raw(o.rowAttr(r)) : ""}>${cols.map(function (c) { return h`<td class="${c.cls || ""}">${c.render ? c.render(r, i) : r[c.key]}</td>`; })}</tr>`; })}</tbody></table></div>`;
  };
  UI.pager = function (total, page, per, act) {
    var pages = Math.max(1, Math.ceil(total / per));
    if (pages <= 1) return "";
    return h`<div class="adp-pager"><span>${total} records</span>${UI.btn("Previous", act, { cls: "sm", data: { page: page - 1 }, disabled: page <= 1 })}<span>Page ${page} of ${pages}</span>${UI.btn("Next", act, { cls: "sm", data: { page: page + 1 }, disabled: page >= pages })}</div>`;
  };
  UI.periodLabel = function (per) { return D.fmt(per.start, "M/D/YYYY") + " - " + D.fmt(per.end, "M/D/YYYY"); };
  UI.periodSelect = function (name, selected, act) {
    var s = ADP.st();
    var list = s.periods.slice().reverse().map(function (p) { var cur = p === E.curPeriod(); var nxt = p === E.nextPeriod(); return { value: p.id, label: (cur ? "Current Pay Period: " : nxt ? "Next Pay Period: " : p.status === "Closed" ? "Previous: " : "") + UI.periodLabel(p) }; });
    return h`<select class="adp-sel" aria-label="Pay period" data-chg="${act}" data-fk="${name}" name="${name}">${UI.opts(list, selected)}</select>`;
  };
  UI.tabs = function (tabs, active, act) {
    return h`<div class="adp-tabs" role="tablist">${tabs.map(function (t) { return h`<button type="button" role="tab" class="adp-tab${t.id === active ? " on" : ""}" aria-selected="${t.id === active}" data-act="${act}" data-tab="${t.id}">${t.label}${t.count != null ? h` <span class="adp-tabn">${t.count}</span>` : ""}</button>`; })}</div>`;
  };
  UI.status = function (st) {
    var tone = { Approved: "green", Pending: "amber", Denied: "red", Cancelled: "gray", Open: "green", Locked: "amber", Closed: "gray", "Move Pending": "blue", "Move Failed": "red", Unapproved: "amber", "Not required": "gray", Full: "green", Partial: "amber", None: "gray", Processed: "green", Created: "blue", Imported: "blue", Verified: "blue", Voided: "gray", Published: "green", Draft: "gray" };
    return UI.badge(st, tone[st] || "gray");
  };
  UI.who = function (id) { return E.name(id); };
  UI.person = function (p, size) { return h`<span class="adp-person">${TS.ui.avatar(p, size || 24)}<span>${p.name}</span></span>`; };
  UI.sectionTitle = function (t, right) { return h`<div class="adp-card-h"><h2>${t}</h2><div class="adp-card-r">${right || ""}</div></div>`; };
  UI.card = function (title, body, right, cls) { return h`<section class="adp-card ${cls || ""}">${title ? UI.sectionTitle(title, right) : ""}<div class="adp-card-b">${body}</div></section>`; };
  UI.hoursCell = function (min) { return min ? h`<span class="adp-num">${TS.dur.hm(min)}</span>` : h`<span class="adp-num adp-zero">0:00</span>`; };
  UI.codeHrs = function (code, val) { var cd = E.code(code); return cd.type === "units" ? TS.num(val, 2) + " units" : TS.dur.hm(val); };
  UI.signedLabel = function (ts) { return ts && ts.signedOff ? "Signed off" : ""; };
  UI.kv = function (rows) { return h`<dl class="adp-kv">${rows.map(function (r) { return h`<dt>${r[0]}</dt><dd>${r[1]}</dd>`; })}</dl>`; };
  UI.form = function (fields, errs) { return h`<div class="adp-form">${fields.map(function (f) { return UI.field(f.label, f.control, errs && errs[f.name], f.hint); })}</div>`; };
  UI.input = function (name, val, o) { o = o || {}; return h`<input class="adp-in${o.cls ? " " + o.cls : ""}" name="${name}" value="${val == null ? "" : val}" type="${o.type || "text"}" ${o.ph ? raw('placeholder="' + esc(o.ph) + '"') : ""} ${o.max ? raw('maxlength="' + o.max + '"') : ""} ${o.ro ? raw("readonly") : ""} ${o.fk ? raw('data-fk="' + esc(o.fk) + '"') : ""} autocomplete="off" />`; };
  UI.select = function (name, list, sel, o) { o = o || {}; return h`<select class="adp-sel${o.cls ? " " + o.cls : ""}" name="${name}" ${o.chg ? raw('data-chg="' + esc(o.chg) + '"') : ""} ${o.fk ? raw('data-fk="' + esc(o.fk) + '"') : ""}>${UI.opts(list, sel)}</select>`; };
  UI.checkbox = function (name, checked, label) { return h`<label class="adp-chk"><input type="checkbox" name="${name}" ${checked ? raw("checked") : ""} /> ${label}</label>`; };
  UI.textarea = function (name, val, o) { o = o || {}; return h`<textarea class="adp-in" name="${name}" rows="${o.rows || 3}" ${o.ph ? raw('placeholder="' + esc(o.ph) + '"') : ""}>${val == null ? "" : val}</textarea>`; };
  UI.attachErrs = function (modal, errs) {
    TS.$$(".adp-err.js", modal.body).forEach(function (n) { n.remove(); });
    TS.$$(".adp-bad", modal.body).forEach(function (n) { n.classList.remove("adp-bad"); });
    var first = null;
    Object.keys(errs || {}).forEach(function (k) {
      var el = modal.body.querySelector('[name="' + k + '"]');
      if (!el) return;
      el.classList.add("adp-bad");
      var sp = document.createElement("span");
      sp.className = "adp-err js";
      sp.setAttribute("role", "alert");
      sp.textContent = errs[k];
      el.insertAdjacentElement("afterend", sp);
      if (!first) first = el;
    });
    if (first) first.focus();
  };
  /** Open a form modal. save(values, modal) returns an action result; failures show inline and keep the dialog open. */
  UI.formModal = function (o) {
    var m = UI.modal({
      title: o.title, size: o.size || "md", body: o.body, onOpen: o.onOpen,
      actions: [{ label: o.cancelLabel || "Cancel", id: "cancel" }, { label: o.saveLabel || "Save", id: "save", primary: true, onClick: function (mm, vals) {
        var r = o.save(vals, mm);
        if (r && r.ok === false) {
          UI.attachErrs(mm, r.errors && !Array.isArray(r.errors) ? r.errors : r.fieldErrors || {});
          var box = mm.body.querySelector(".adp-formerr");
          if (!box) { box = document.createElement("div"); box.className = "adp-formerr adp-callout adp-c-err"; box.setAttribute("role", "alert"); mm.body.insertBefore(box, mm.body.firstChild); }
          box.textContent = r.error || "Check the highlighted fields.";
          return false;
        }
        if (r && r.ok) UI.flash(r, "Saved.");
        UI.rerender();
        return true;
      } }],
    });
    return m;
  };
})(typeof window !== "undefined" ? window : globalThis);
