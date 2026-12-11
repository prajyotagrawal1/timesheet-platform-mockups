/* QuickBooks Time mock-up: icons and shared UI components. */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, esc = TS.esc, raw = TS.raw;

  var P = {
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.8 0 4.5 2 4.5 5"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 017.5-2"/>',
    pin: '<path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    paperclip: '<path d="M20 11l-8 8a5 5 0 01-7-7l9-9a3.5 3.5 0 015 5l-9 9a2 2 0 01-3-3l8-8"/>',
    star: '<path d="M12 3.5l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.9l6.1-.8z"/>',
    "chevron-down": '<path d="M6 9l6 6 6-6"/>',
    "chevron-up": '<path d="M6 15l6-6 6 6"/>',
    "chevron-right": '<path d="M9 6l6 6-6 6"/>',
    "chevron-left": '<path d="M15 6l-6 6 6 6"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9"/>',
    bell: '<path d="M6 16v-5a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 115 0c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    printer: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
    filter: '<path d="M4 5h16l-6 8v6l-4-2v-4z"/>',
    "more-v": '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
    "more-h": '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    refresh: '<path d="M20 11a8 8 0 10-2.3 5.7M20 5v6h-6"/>',
    play: '<path d="M7 5l12 7-12 7z"/>',
    coffee: '<path d="M5 9h12v6a4 4 0 01-4 4H9a4 4 0 01-4-4zM17 10h2a2 2 0 010 4h-2M8 3v3M12 3v3"/>',
    swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    alert: '<path d="M12 3l10 18H2zM12 10v5M12 18h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    building: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 13h18"/>',
    dollar: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.5-1-1.500-1.500-2.500-1.500-1.500 0-2.500.8-2.500 2s1 1.700 2.500 2 2.500.8 2.500 2-1 2-2.500 2c-1 0-2-.5-2.500-1.500M12 6v2M12 16v2"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
    grid: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    home: '<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="3.5"/>',
    pen: '<path d="M3 21l3.5-1 12-12-2.500-2.500-12 12zM14 7l2.500 2.500"/>',
    logout: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
    sync: '<path d="M4 12a8 8 0 0113.7-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 01-13.700 5.600L4 15.500M4 20v-4.500h4.500"/>',
    link: '<path d="M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1"/>',
    plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 01-12 0zM12 17v4"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
    car: '<path d="M5 16V11l2-5h10l2 5v5M3 16h18v3H3zM7 19v1M17 19v1M5 11h14"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    columns: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M9 4v16M15 4v16"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    zap: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    tablet: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M11 18h2"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
    wifi: '<path d="M3 9a14 14 0 0118 0M6 12.500a9.500 9.500 0 0112 0M9 16a5 5 0 016 0M12 19.500h.01"/>',
    folder: '<path d="M3 6h7l2 2h9v11H3z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
    repeat: '<path d="M4 11V9a3 3 0 013-3h12M16 3l3 3-3 3M20 13v2a3 3 0 01-3 3H5M8 21l-3-3 3-3"/>',
    undo: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3"/>',
    apps: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  };
  QB.I.svg = function (name, size, extra) {
    var s = size || 16;
    var fillIcons = { "more-v": 1, "more-h": 1, grip: 1 };
    return '<svg class="qb-ic' + (extra ? " " + extra : "") + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="' + (fillIcons[name] ? "currentColor" : "none") + '" stroke="' + (fillIcons[name] ? "none" : "currentColor") + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || P.info) + "</svg>";
  };
  QB.icon = function (name, size, extra) { return raw(QB.I.svg(name, size, extra)); };
  /** Original QuickBooks Time style mark: a green disc with a clock hand and a check. Not Intuit artwork. */
  QB.logoMark = function (size) {
    var s = size || 28;
    return raw('<svg width="' + s + '" height="' + s + '" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#2CA01C"/><circle cx="16" cy="16" r="10.500" fill="none" stroke="#fff" stroke-width="2.200"/><path d="M16 9.500V16l4.500 3" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  };

  /* ---------------- small builders ---------------- */
  QB.attrs = function (o) {
    var s = "";
    Object.keys(o || {}).forEach(function (k) { if (o[k] !== undefined && o[k] !== null && o[k] !== false) s += " data-" + k + '="' + esc(o[k]) + '"'; });
    return raw(s);
  };
  /** QB.btn("Label", "act.name", {id:..}, {kind:"primary", icon:"plus", cls:"", title:""}) */
  QB.btn = function (label, act, data, o) {
    var op = o || {};
    var a = Object.assign({ act: act }, data || {});
    return h`<button type="button" class="qb-btn ${op.kind ? "qb-btn-" + op.kind : ""} ${op.cls || ""}"${QB.attrs(a)}${op.title ? raw(' title="' + esc(op.title) + '"') : ""}${op.disabled ? raw(" disabled") : ""}>${op.icon ? QB.icon(op.icon, op.iconSize || 15) : ""}${label ? raw("<span>" + esc(label) + "</span>") : ""}${op.caret ? QB.icon("chevron-down", 13) : ""}</button>`;
  };
  QB.iconBtn = function (icon, act, data, title, cls) {
    return h`<button type="button" class="qb-ibtn ${cls || ""}"${QB.attrs(Object.assign({ act: act }, data || {}))} title="${title || ""}" aria-label="${title || icon}">${QB.icon(icon, 16)}</button>`;
  };
  QB.link = function (label, act, data, cls) { return h`<a href="#" class="qb-link ${cls || ""}"${QB.attrs(Object.assign({ act: act }, data || {}))}>${label}</a>`; };
  QB.statusTone = { Approved: "green", Unapproved: "gray", Submitted: "blue", Rejected: "red", Exported: "purple", Pending: "amber", Denied: "red", Canceled: "gray", Draft: "gray", Published: "green", "On the clock": "green", "On break": "amber", Active: "green", Archived: "gray", "Not started": "gray", "In progress": "blue", Complete: "green", Locked: "gray", Invoiced: "purple" };
  QB.statusBadge = function (s) { return TS.ui.badge(s, QB.statusTone[s] || "gray"); };
  QB.emptyState = function (icon, title, body, actionHtml) {
    return h`<div class="qb-empty"><div class="qb-empty-ic">${QB.icon(icon, 34)}</div><h3>${title}</h3><p>${body}</p>${actionHtml || ""}</div>`;
  };
  QB.alertBox = function (tone, html, icon) {
    return h`<div class="qb-alert qb-alert-${tone}" role="${tone === "error" ? "alert" : "status"}">${QB.icon(icon || (tone === "error" ? "alert" : tone === "success" ? "check" : "info"), 16)}<div>${html}</div></div>`;
  };
  QB.pageHead = function (title, actions, sub) {
    return h`<div class="qb-pagehead"><div><h1>${title}</h1>${sub ? h`<p class="qb-sub">${sub}</p>` : ""}</div><div class="qb-pagehead-actions">${actions || ""}</div></div>`;
  };
  QB.card = function (title, body, actions, cls) {
    return h`<section class="qb-card ${cls || ""}">${title ? h`<header class="qb-card-h"><h2>${title}</h2><div class="qb-card-a">${actions || ""}</div></header>` : ""}<div class="qb-card-b">${body}</div></section>`;
  };
  QB.opts = function (list, sel) { return TS.ui.options(list, sel); };
  QB.sel = function (list, sel, attrs, cls) {
    return h`<select class="qb-sel ${cls || ""}"${QB.attrs(attrs)}>${TS.ui.options(list, sel)}</select>`;
  };
  QB.kpi = function (label, value, sub, tone) { return h`<div class="qb-kpi ${tone ? "qb-kpi-" + tone : ""}"><div class="qb-kpi-l">${label}</div><div class="qb-kpi-v">${value}</div>${sub ? h`<div class="qb-kpi-s">${sub}</div>` : ""}</div>`; };
  QB.avatar = function (u, size) { return TS.ui.avatar(u, size || 28); };
  QB.dot = function (state) { return raw('<span class="qb-dot qb-dot-' + (state || "off") + '" title="' + (state === "in" ? "On the clock" : state === "break" ? "On a break" : "Off the clock") + '"></span>'); };
  QB.lockIcon = function (reason) { return raw('<span class="qb-lock" title="' + esc(reason ? reason + " (locked)" : "Locked") + '">' + QB.I.svg("lock", 13) + "</span>"); };
  QB.tabs = function (tabs, active, attr) { return TS.ui.tabs(tabs, active, { attr: attr || "data-tab", cls: "qb-tabs" }); };
  QB.menuAt = function (anchor, items, opts) { return TS.ui.menu(anchor, items, opts); };
  QB.confirm = function (o) { return TS.ui.confirm(o); };
  QB.toast = function (m, t) { TS.ui.toast(m, { type: t || "success" }); };
  QB.go = function (path, q) { TS.route.go(path, q); };

  /* ---------------- tables ---------------- */
  QB.sortRows = function (rows, key, dir, getters) {
    if (!key || !getters[key]) return rows;
    var d = dir === "desc" ? -1 : 1;
    return rows.slice().sort(function (a, b) { var x = getters[key](a), y = getters[key](b); if (typeof x === "string") x = x.toLowerCase(); if (typeof y === "string") y = y.toLowerCase(); return x < y ? -d : x > y ? d : 0; });
  };
  QB.sortHead = function (stateKey, key, label, cls) {
    var st = QB.ui_("sort:" + stateKey, {});
    var on = st.key === key;
    return h`<th class="${cls || ""} qb-th-sort" scope="col" aria-sort="${on ? (st.dir === "desc" ? "descending" : "ascending") : "none"}"><button type="button"${QB.attrs({ act: "sort", key: stateKey, col: key })}>${label}${on ? QB.icon(st.dir === "desc" ? "chevron-down" : "chevron-up", 12) : ""}</button></th>`;
  };
  QB.act("sort", function (el) {
    var k = "sort:" + el.getAttribute("data-key");
    var st = QB.ui_(k, {});
    var col = el.getAttribute("data-col");
    var ns = st.key === col ? { key: col, dir: st.dir === "asc" ? "desc" : "asc" } : { key: col, dir: "asc" };
    QB.setUi(k, ns);
    QB.render();
  });
  QB.sorted = function (stateKey, rows, getters) { var st = QB.ui_("sort:" + stateKey, {}); return QB.sortRows(rows, st.key, st.dir, getters); };
  QB.page = function (key, rows, size) {
    var n = size || 25;
    var p = Math.max(1, Math.min(QB.ui_("page:" + key, 1), Math.ceil(rows.length / n) || 1));
    var slice = rows.slice((p - 1) * n, p * n);
    var pages = Math.ceil(rows.length / n);
    var pager = pages > 1 ? h`<div class="qb-pager"><span>${(p - 1) * n + 1}-${Math.min(rows.length, p * n)} of ${rows.length}</span>${QB.btn("", "page", { key: key, p: p - 1 }, { icon: "chevron-left", disabled: p <= 1, title: "Previous page" })}<span>Page ${p} of ${pages}</span>${QB.btn("", "page", { key: key, p: p + 1 }, { icon: "chevron-right", disabled: p >= pages, title: "Next page" })}</div>` : "";
    return { rows: slice, pager: pager, page: p };
  };
  QB.act("page", function (el) { QB.setUi("page:" + el.getAttribute("data-key"), +el.getAttribute("data-p")); QB.render(); });

  /* ---------------- ranges ---------------- */
  QB.rangeGet = function (key, defPreset) {
    var r = QB.ui_("range:" + key, null) || { preset: defPreset || "thispp" };
    if (r.preset === "custom") return { preset: "custom", from: r.from || QB.rangeOf("thisweek").from, to: r.to || QB.rangeOf("thisweek").to };
    var x = QB.rangeOf(r.preset);
    return { preset: r.preset, from: x.from, to: x.to };
  };
  QB.rangeCtl = function (key, defPreset, opts) {
    var r = QB.rangeGet(key, defPreset);
    var list = (opts && opts.presets) || QB.RANGES;
    return h`<span class="qb-range"><select class="qb-sel" data-chg="range" data-key="${key}" aria-label="Date range">${TS.ui.options(list.map(function (x) { return { value: x[0], label: x[1] }; }), r.preset)}</select>${r.preset === "custom" ? h`<input type="date" class="qb-inp qb-inp-date" data-chg="rangeDate" data-key="${key}" data-end="from" value="${r.from}" aria-label="From date"><span class="qb-dash">to</span><input type="date" class="qb-inp qb-inp-date" data-chg="rangeDate" data-key="${key}" data-end="to" value="${r.to}" aria-label="To date">` : h`<span class="qb-range-txt">${QB.fmt.range(r.from, r.to)}</span>`}</span>`;
  };
  QB.chgh("range", function (el) {
    var key = el.getAttribute("data-key");
    var cur = QB.rangeGet(key);
    QB.setUi("range:" + key, el.value === "custom" ? { preset: "custom", from: cur.from, to: cur.to } : { preset: el.value });
    QB.render();
  });
  QB.chgh("rangeDate", function (el) {
    var key = el.getAttribute("data-key");
    var cur = QB.rangeGet(key);
    var v = el.value;
    if (!v) return;
    var n = { preset: "custom", from: cur.from, to: cur.to };
    n[el.getAttribute("data-end")] = v;
    if (n.to < n.from) { if (el.getAttribute("data-end") === "from") n.to = n.from; else n.from = n.to; }
    QB.setUi("range:" + key, n);
    QB.render();
  });

  /* ---------------- generic form modal ---------------- */
  QB.parseTime = function (s) { return TS.dur.parseTime(s); };
  QB.timeInputVal = function (hhmm) { return hhmm ? QB.fmt.time(hhmm) : ""; };
  function fieldHtml(f, v) {
    var id = "ff_" + f.k;
    var req = f.required ? " *" : "";
    var common = ' name="' + esc(f.k) + '" id="' + id + '"' + (f.disabled ? " disabled" : "") + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : "") + (f.attrs || "");
    var inner = "";
    switch (f.type) {
      case "textarea": inner = '<textarea class="qb-inp" rows="' + (f.rows || 3) + '"' + common + ">" + esc(v == null ? "" : v) + "</textarea>"; break;
      case "select":
        inner = '<select class="qb-sel qb-sel-full"' + common + ">" + TS.ui.options(f.options || [], v).toString() + "</select>"; break;
      case "checkbox": return '<div class="qb-field" data-field="' + esc(f.k) + '"><label class="qb-check"><input type="checkbox"' + common + (v ? " checked" : "") + ' value="1"><span>' + esc(f.label) + "</span></label>" + (f.help ? '<div class="qb-help">' + esc(f.help) + "</div>" : "") + '<div class="ts-error" data-err-for="' + esc(f.k) + '" hidden></div></div>';
      case "multicheck":
        inner = '<div class="qb-checks">' + (f.options || []).map(function (o) {
          var ov = typeof o === "object" ? o.value : o, ol = typeof o === "object" ? o.label : o;
          return '<label class="qb-check"><input type="checkbox" name="' + esc(f.k) + '" value="' + esc(ov) + '"' + ((v || []).indexOf(ov) !== -1 ? " checked" : "") + "><span>" + esc(ol) + "</span></label>";
        }).join("") + "</div>"; break;
      case "radio":
        inner = '<div class="qb-checks">' + (f.options || []).map(function (o) {
          var ov = typeof o === "object" ? o.value : o, ol = typeof o === "object" ? o.label : o;
          return '<label class="qb-check"><input type="radio" name="' + esc(f.k) + '" value="' + esc(ov) + '"' + (String(v) === String(ov) ? " checked" : "") + "><span>" + esc(ol) + "</span></label>";
        }).join("") + "</div>"; break;
      case "color":
        inner = '<div class="qb-swatches" role="radiogroup" aria-label="Colour">' + QB.COLORS.map(function (c) {
          return '<label class="qb-swatch" title="' + esc(c[0]) + '" style="background:' + c[1] + '"><input type="radio" name="' + esc(f.k) + '" value="' + c[1] + '"' + (v === c[1] ? " checked" : "") + '><span class="sr-only">' + esc(c[0]) + "</span></label>";
        }).join("") + "</div>"; break;
      case "html": return '<div class="qb-field" data-field="' + esc(f.k) + '">' + (f.label ? '<span class="ts-label">' + esc(f.label) + "</span>" : "") + (f.html instanceof Object && f.html.toString ? f.html.toString() : f.html) + "</div>";
      case "file": inner = '<input type="file" class="qb-inp"' + common + (f.multiple ? " multiple" : "") + (f.accept ? ' accept="' + esc(f.accept) + '"' : "") + ">"; break;
      default: inner = '<input class="qb-inp" type="' + (f.type === "time" ? "text" : f.type || "text") + '"' + common + ' value="' + esc(v == null ? "" : v) + '"' + (f.min != null ? ' min="' + f.min + '"' : "") + (f.max != null ? ' max="' + f.max + '"' : "") + (f.step ? ' step="' + f.step + '"' : "") + (f.maxlength ? ' maxlength="' + f.maxlength + '"' : "") + (f.type === "number" ? ' inputmode="decimal"' : "") + ">";
    }
    return '<div class="qb-field" data-field="' + esc(f.k) + '"><label class="ts-label" for="' + id + '">' + esc(f.label) + req + "</label>" + inner + (f.help ? '<div class="qb-help">' + esc(f.help) + "</div>" : "") + '<div class="ts-error" data-err-for="' + esc(f.k) + '" hidden></div></div>';
  }
  QB.formHtml = function (fields, values) {
    var out = "", i = 0;
    while (i < fields.length) {
      var f = fields[i];
      if (f.hidden) { i++; continue; }
      if (f.half && fields[i + 1] && fields[i + 1].half && !fields[i + 1].hidden) { out += '<div class="qb-row2">' + fieldHtml(f, values[f.k]) + fieldHtml(fields[i + 1], values[fields[i + 1].k]) + "</div>"; i += 2; }
      else { out += fieldHtml(f, values[f.k]); i++; }
    }
    return out;
  };
  QB.setFieldError = function (container, k, msg) {
    var el = container.querySelector('[data-err-for="' + k + '"]');
    if (!el) return;
    el.textContent = msg || "";
    el.hidden = !msg;
    var inp = container.querySelector('[name="' + k + '"]');
    if (inp) inp.setAttribute("aria-invalid", msg ? "true" : "false");
  };
  QB.readFields = function (container, fields) {
    var v = TS.ui.readForm(container);
    fields.forEach(function (f) {
      if (f.type === "number" && v[f.k] !== undefined && v[f.k] !== "") v[f.k] = Number(v[f.k]);
      if (f.type === "multicheck" && !v[f.k]) v[f.k] = [];
      if (typeof v[f.k] === "string" && f.type !== "textarea" && f.type !== "password") v[f.k] = v[f.k].trim();
    });
    return v;
  };
  /** Read and validate form fields inside box. Returns the values, or null after marking the errors. */
  QB.validateForm = function (box, fields) {
    var v = QB.readFields(box, fields), firstBad = null;
    fields.forEach(function (f) { QB.setFieldError(box, f.k, ""); });
    fields.forEach(function (f) {
      var wrap = box.querySelector('[data-field="' + f.k + '"]');
      if (f.hidden || f.disabled || (wrap && wrap.hidden)) return;
      var val = v[f.k], msg = "";
      if (f.required && (val === undefined || val === "" || (Array.isArray(val) && !val.length))) msg = (f.label || "This field") + " is required";
      else if (f.type === "number" && val !== "" && val !== undefined && isNaN(val)) msg = "Enter a number";
      else if (f.type === "number" && val !== "" && val !== undefined && f.min != null && val < f.min) msg = "Must be at least " + f.min;
      else if (f.type === "number" && val !== "" && val !== undefined && f.max != null && val > f.max) msg = "Must be at most " + f.max;
      else if (f.type === "email" && val && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)) msg = "Enter a valid email address";
      else if (f.type === "time" && val && !QB.parseTime(val)) msg = "Enter a time like 9:30 AM";
      else if (f.validate) msg = f.validate(val, v) || "";
      if (msg) { QB.setFieldError(box, f.k, msg); if (!firstBad) firstBad = f.k; }
    });
    if (firstBad) { var el = box.querySelector('[name="' + firstBad + '"]'); if (el) el.focus(); return null; }
    return v;
  };
  /**
   * QB.formModal({title, size, intro, fields, values, submit, cancel, danger, onSubmit(values, handle) -> false | string | undefined, extra: [{label,onClick}], onOpen(handle)})
   */
  QB.formModal = function (o) {
    var values = o.values || {};
    var handleRef = null;
    var body = (o.intro ? '<p class="qb-modal-intro">' + (o.intro.toString ? o.intro.toString() : esc(o.intro)) + "</p>" : "") + '<div class="qb-formerr" role="alert" hidden></div><div class="qb-form">' + QB.formHtml(o.fields, values) + "</div>";
    var actions = (o.extra || []).map(function (x) { return { label: x.label, cls: x.cls, onClick: function (hd) { x.onClick(hd); return false; } }; });
    actions.push({ label: o.cancel || "Cancel", onClick: function () { if (o.onCancel) o.onCancel(); } });
    actions.push({
      label: o.submit || "Save", primary: !o.danger, danger: !!o.danger, id: "submit",
      onClick: function (hd) {
        var box = hd.body;
        var v = QB.validateForm(box, o.fields);
        if (!v) return false;
        var top = box.querySelector(".qb-formerr");
        if (o.validate) { var m = o.validate(v); if (m) { top.textContent = m; top.hidden = false; return false; } }
        var r = o.onSubmit ? o.onSubmit(v, hd) : undefined;
        if (typeof r === "string") { top.textContent = r; top.hidden = false; return false; }
        return r === false ? false : undefined;
      },
    });
    var hd = TS.ui.modal({ title: o.title, size: o.size || "md", body: raw(body), actions: actions, onOpen: function (handle) { handleRef = handle; if (o.onOpen) o.onOpen(handle); }, cls: "qb-modal " + (o.cls || "") });
    return hd;
  };
  /** Show a modal with arbitrary HTML and a Close button. */
  QB.infoModal = function (title, html, size, extraActions) {
    return TS.ui.modal({ title: title, size: size || "md", body: html, actions: (extraActions || []).concat([{ label: "Close", primary: !(extraActions && extraActions.length) }]), cls: "qb-modal" });
  };

  /* ---------------- files, csv, xls, print ---------------- */
  QB.pickFiles = function (opts, cb) {
    var inp = document.createElement("input");
    inp.type = "file";
    if (opts && opts.multiple) inp.multiple = true;
    if (opts && opts.accept) inp.accept = opts.accept;
    inp.style.display = "none";
    document.body.appendChild(inp);
    inp.addEventListener("change", function () {
      var files = Array.prototype.slice.call(inp.files || []);
      var out = [];
      var left = files.length;
      if (!left) { inp.remove(); return; }
      files.forEach(function (f) {
        var rec = { name: f.name, size: f.size, type: f.type };
        var done = function () { out.push(rec); left -= 1; if (!left) { inp.remove(); cb(out, files); } };
        if (f.type.indexOf("image/") === 0 && f.size < 400000) { var r = new FileReader(); r.onload = function () { rec.thumb = r.result; done(); }; r.onerror = done; r.readAsDataURL(f); }
        else done();
      });
    });
    inp.click();
  };
  QB.readText = function (file, cb) { var r = new FileReader(); r.onload = function () { cb(String(r.result || "")); }; r.onerror = function () { cb(""); }; r.readAsText(file); };
  QB.csvDownload = function (name, headers, rows) { TS.download(name, "\ufeff" + TS.csv(rows, headers), "text/csv;charset=utf-8"); QB.toast("Downloaded " + name); };
  QB.xlsDownload = function (name, sheets) {
    var x = '<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">';
    sheets.forEach(function (s) {
      x += '<Worksheet ss:Name="' + esc(s.name.slice(0, 31)) + '"><Table>';
      [s.headers].concat(s.rows).forEach(function (r, ri) {
        x += "<Row>" + r.map(function (c) { var isN = ri > 0 && typeof c === "number"; return '<Cell><Data ss:Type="' + (isN ? "Number" : "String") + '">' + esc(c == null ? "" : c) + "</Data></Cell>"; }).join("") + "</Row>";
      });
      x += "</Table></Worksheet>";
    });
    x += "</Workbook>";
    TS.download(name, x, "application/vnd.ms-excel");
    QB.toast("Downloaded " + name);
  };
  QB.printPreview = function (title, html, sub) {
    var c = QB.st().company;
    var body = h`<div class="qb-pdf"><div class="qb-pdf-head">${c.logo ? raw('<img class="qb-pdf-logo" alt="' + esc(c.name) + ' logo" src="' + esc(c.logo) + '">') : h`<div class="qb-pdf-brand">${QB.logoMark(26)}<strong>${c.name}</strong></div>`}<div class="qb-pdf-meta"><div class="qb-pdf-title">${title}</div><div>${sub || ""}</div><div>Generated ${QB.fmt.dt(TS.clock.isoMin())}</div></div></div>${raw(html.toString())}<div class="qb-pdf-foot">Page 1 of 1 \u00b7 ${c.name} \u00b7 QuickBooks Time</div></div>`;
    return TS.ui.modal({ title: "Report preview (PDF)", size: "xl", body: body, cls: "qb-modal qb-modal-print", actions: [{ label: "Close" }, { label: "Print / Save as PDF", primary: true, onClick: function () { document.body.classList.add("qb-printing"); TS.print(); setTimeout(function () { document.body.classList.remove("qb-printing"); }, 800); return false; } }] });
  };
  QB.pdfNote = function () { return QB.toast("Opened as PDF preview. Use Print / Save as PDF."); };

  /* ---------------- pickers ---------------- */
  /** Job picker with Favorites, Nearby (by location) and hierarchy. */
  QB.pickJob = function (anchor, o) {
    var u = QB.user(o.userId);
    var items = [];
    var vis = QB.jobsFor(u, { includeCustomers: !!o.allowCustomer, projectsOnly: o.projectsOnly });
    var fav = (u && u.favorites) || [];
    var fix = o.fix || (o.nearby ? TS.geo.current() : null);
    if (fav.length) vis.filter(function (j) { return fav.indexOf(j.id) !== -1; }).forEach(function (j) { items.push({ id: j.id, label: j.name, sub: QB.customerOf(j.id) ? QB.customerOf(j.id).name : "", group: "Favorites \u2605" }); });
    if (o.nearby && fix && fix.lat != null) {
      vis.filter(function (j) { return j.geofence && j.lat != null && TS.geo.distance(fix.lat, fix.lng, j.lat, j.lng) <= Math.max(j.geofence.radius || 200, 500); }).forEach(function (j) { items.push({ id: j.id, label: j.name, sub: TS.geo.distance(fix.lat, fix.lng, j.lat, j.lng) + " m", group: "Nearby" }); });
    }
    vis.forEach(function (j) { var c = QB.customerOf(j.id); items.push({ id: j.id, label: j.parentId ? j.name : j.name, sub: j.parentId ? j.shortCode : "", group: c && c.id !== j.id ? c.name : QB.lbl.jobOne() + "s" }); });
    if (o.none !== false) items.unshift({ id: "", label: "(no " + QB.lbl.jobOne().toLowerCase() + ")", group: "" });
    return TS.ui.picker(anchor, { items: items, selected: o.selected ? [o.selected] : [], placeholder: "Search " + QB.lbl.job().toLowerCase(), onPick: function (id) { o.onPick(id); }, width: o.width || 320 });
  };
  /** Jobs a user may clock into (assigned, active, non-system). */
  QB.jobsFor = function (u, o) {
    var op = o || {};
    return QB.st().jobcodes.filter(function (j) {
      if (j.kind === "system" || !j.active) return false;
      if (!op.includeCustomers && j.kind === "customer") return false;
      if (op.projectsOnly && !j.isProject) return false;
      if (!u) return true;
      if (j.assignedToAll) return true;
      if (j.kind === "customer") return QB.st().jobcodes.some(function (c) { return c.parentId === j.id && c.active && (c.assignedToAll || c.assignedUserIds.indexOf(u.id) !== -1); });
      return j.assignedUserIds.indexOf(u.id) !== -1;
    });
  };
  QB.pickUser = function (anchor, o) {
    var items = o.users.map(function (u) { var g = QB.grp(u.group); return { id: u.id, label: u.name, sub: g ? g.name : "" }; });
    if (o.all) items.unshift({ id: "", label: o.all, sub: "" });
    return TS.ui.picker(anchor, { items: items, selected: o.selected ? [o.selected] : [""], placeholder: "Search team members", onPick: function (id) { o.onPick(id); }, width: 280 });
  };

  /* ---------------- hierarchical select options for jobs ---------------- */
  QB.jobOptions = function (u, o) {
    var out = [{ value: "", label: "(no " + QB.lbl.jobOne().toLowerCase() + ")" }];
    QB.jobsFor(u, o).forEach(function (j) { out.push({ value: j.id, label: QB.jcName(j.id) }); });
    return out;
  };
  QB.si_options = function () { return [{ value: "", label: "(none)" }].concat(QB.st().serviceItems.filter(function (s) { return s.active; }).map(function (s) { return { value: s.id, label: s.name }; })); };
  QB.class_options = function () { return [{ value: "", label: "(none)" }].concat(QB.st().classes.filter(function (s) { return s.active; }).map(function (s) { return { value: s.id, label: s.name }; })); };
  QB.group_options = function (allLabel) { var l = QB.st().groups.map(function (g) { return { value: g.id, label: g.name }; }); return allLabel ? [{ value: "", label: allLabel }].concat(l) : l; };

  /* ---------------- schematic map (no network) ---------------- */
  QB.mapx.svg = function (o) {
    var W = o.w || 520, H = o.h || 300;
    var pts = (o.points || []).filter(function (p) { return p.lat != null; });
    var fences = (o.fences || []).filter(function (f) { return f.lat != null; });
    var lats = [], lngs = [];
    pts.forEach(function (p) { lats.push(p.lat); lngs.push(p.lng); });
    fences.forEach(function (f) { var dLat = f.radius / 111000, dLng = f.radius / (111000 * Math.cos((f.lat * Math.PI) / 180)); lats.push(f.lat - dLat, f.lat + dLat); lngs.push(f.lng - dLng, f.lng + dLng); });
    if (!lats.length) { lats = [30.2672]; lngs = [-97.7431]; }
    var minLat = Math.min.apply(null, lats), maxLat = Math.max.apply(null, lats), minLng = Math.min.apply(null, lngs), maxLng = Math.max.apply(null, lngs);
    var padLat = Math.max((maxLat - minLat) * 0.18, 0.0012), padLng = Math.max((maxLng - minLng) * 0.18, 0.0015);
    minLat -= padLat; maxLat += padLat; minLng -= padLng; maxLng += padLng;
    var kx = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
    var spanX = (maxLng - minLng) * kx, spanY = maxLat - minLat;
    var scale = Math.min(W / spanX, H / spanY);
    var offX = (W - spanX * scale) / 2, offY = (H - spanY * scale) / 2;
    function px(lng) { return offX + (lng - minLng) * kx * scale; }
    function py(lat) { return offY + (maxLat - lat) * scale; }
    var seed = Math.abs(Math.round((minLat + minLng) * 1000)) % 97;
    var s = '<svg class="qb-map-svg" viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="' + esc(o.title || "Map") + '"><rect width="' + W + '" height="' + H + '" fill="#eef1ea"/>';
    s += '<path d="M0 ' + (H * 0.72) + " C" + W * 0.25 + " " + (H * 0.62) + "," + W * 0.5 + " " + (H * 0.85) + "," + W + " " + (H * 0.7) + " L" + W + " " + H + ' L0 ' + H + 'Z" fill="#cfe3f1" opacity=".8"/>';
    s += '<rect x="' + (W * 0.08 + seed) + '" y="' + (H * 0.1) + '" width="' + W * 0.2 + '" height="' + H * 0.22 + '" rx="10" fill="#d4e8c7"/>';
    for (var i = 0; i < 6; i++) { var x = ((i * 97 + seed * 13) % 100) / 100 * W; s += '<line x1="' + x + '" y1="0" x2="' + (x + (i % 2 ? 40 : -30)) + '" y2="' + H + '" stroke="#fff" stroke-width="' + (i % 3 === 0 ? 7 : 4) + '"/>'; }
    for (var j = 0; j < 5; j++) { var y = ((j * 61 + seed * 7) % 100) / 100 * H; s += '<line x1="0" y1="' + y + '" x2="' + W + '" y2="' + (y + (j % 2 ? 22 : -18)) + '" stroke="#fff" stroke-width="' + (j % 2 ? 6 : 4) + '"/>'; }
    fences.forEach(function (f) {
      var r = f.radius * scale / 111000 * 1;
      var rr = (f.radius / 111000) * scale;
      s += '<circle cx="' + px(f.lng) + '" cy="' + py(f.lat) + '" r="' + rr + '" fill="rgba(0,119,197,.14)" stroke="#0077C5" stroke-width="1.5" stroke-dasharray="5 3"/>';
      if (f.label) s += '<text x="' + px(f.lng) + '" y="' + (py(f.lat) - rr - 4) + '" font-size="10" text-anchor="middle" fill="#055393" font-weight="600">' + esc(f.label) + "</text>";
    });
    if (o.path && pts.length > 1) s += '<polyline fill="none" stroke="#2196F3" stroke-width="2" stroke-dasharray="4 3" points="' + pts.map(function (p) { return px(p.lng) + "," + py(p.lat); }).join(" ") + '"/>';
    pts.forEach(function (p) {
      var col = p.color || { in: "#2CA01C", out: "#D52B1E", mid: "#2196F3", break: "#EF6C00", user: "#2CA01C" }[p.type] || "#2196F3";
      var cx = px(p.lng), cy = py(p.lat);
      s += '<g><title>' + esc(p.title || p.label || "") + '</title><circle cx="' + cx + '" cy="' + cy + '" r="' + (p.type === "mid" ? 5 : 9) + '" fill="' + col + '" stroke="#fff" stroke-width="2.5"/>';
      if (p.initials) s += '<text x="' + cx + '" y="' + (cy + 3.5) + '" font-size="9" text-anchor="middle" fill="#fff" font-weight="700">' + esc(p.initials) + "</text>";
      if (p.label) s += '<text x="' + (cx + 12) + '" y="' + (cy + 4) + '" font-size="10.5" fill="#1f2933" paint-order="stroke" stroke="#fff" stroke-width="3">' + esc(p.label) + "</text>";
      s += "</g>";
    });
    s += '<g transform="translate(' + (W - 26) + ',22)"><circle r="13" fill="#fff" opacity=".9"/><path d="M0 -9 L4 3 L0 0 L-4 3Z" fill="#393A3D"/><text y="11" font-size="8" text-anchor="middle" fill="#393A3D">N</text></g>';
    s += '<text x="8" y="' + (H - 8) + '" font-size="9" fill="#6b6c72">Schematic map \u00b7 no network tiles</text></svg>';
    return raw(s);
  };

  /* ---------------- signature pad ---------------- */
  QB.signaturePad = function (canvas, onChange) {
    var ctx = canvas.getContext("2d");
    ctx.lineWidth = 2.2; ctx.lineCap = "round"; ctx.strokeStyle = "#1f2933";
    var drawing = false, inked = false;
    function pos(e) { var r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height }; }
    canvas.addEventListener("pointerdown", function (e) { drawing = true; var p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } });
    canvas.addEventListener("pointermove", function (e) { if (!drawing) return; var p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); inked = true; if (onChange) onChange(true); });
    function end() { drawing = false; }
    canvas.addEventListener("pointerup", end); canvas.addEventListener("pointerleave", end);
    return { clear: function () { ctx.clearRect(0, 0, canvas.width, canvas.height); inked = false; if (onChange) onChange(false); }, isInked: function () { return inked; }, data: function () { return inked ? canvas.toDataURL("image/png") : null; }, ink: function () { ctx.beginPath(); ctx.moveTo(20, 60); ctx.bezierCurveTo(60, 10, 90, 100, 140, 40); ctx.stroke(); inked = true; if (onChange) onChange(true); } };
  };
  QB.sigHtml = function (id) { return '<div class="qb-sig"><canvas id="' + id + '" width="440" height="140" aria-label="Signature pad"></canvas></div><div class="qb-sig-actions"><button type="button" class="qb-btn" data-sig-clear="' + id + '">Clear</button><button type="button" class="qb-btn" data-sig-sample="' + id + '">Insert sample signature</button></div>'; };
})();
