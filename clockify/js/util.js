/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Clockify mock-up: namespace, icons, formatting, parsing helpers.
 */
(function (root) {
  "use strict";
  var D = TS.d;
  var CK = (root.CK = {
    views: {},
    ui: {},
    api: {},
    calc: {},
    perm: {},
    surfaces: {},
    fmt: {},
    parse: {},
    act: {},
    chg: {},
    inp: {},
    keys: {},
    runtime: { draft: {}, ui: {} },
  });
  CK.h = TS.html;
  CK.raw = TS.raw;
  CK.esc = TS.esc;
  CK.id = function (p) {
    return TS.uid(p || "id");
  };

  /* ---------------- icons (original line icons, 24px grid) ---------------- */
  var P = {
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    timesheet: '<rect x="4.5" y="3" width="15" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    schedule: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M3.5 9h17M7 13h6M10 16.5h7"/>',
    expenses: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><circle cx="12" cy="14.5" r="2"/>',
    timeoff: '<path d="M3.5 12.5a8.5 8.5 0 0117 0z"/><path d="M12 12.5V19a2 2 0 004 0"/>',
    dashboard: '<rect x="3.5" y="3.5" width="7.5" height="9.5" rx="1"/><rect x="13" y="3.5" width="7.5" height="5.5" rx="1"/><rect x="13" y="11" width="7.5" height="9.5" rx="1"/><rect x="3.5" y="15" width="7.5" height="5.5" rx="1"/>',
    reports: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    kiosk: '<rect x="5" y="3" width="14" height="13" rx="2"/><path d="M9 21h6M12 16v5"/>',
    approvals: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    projects: '<path d="M3 7.5A2 2 0 015 5.5h4l2 2h8a2 2 0 012 2v8.5a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
    team: '<circle cx="9" cy="8.5" r="3.3"/><path d="M2.8 20c0-3.5 2.8-5.8 6.2-5.8s6.2 2.3 6.2 5.8"/><circle cx="17" cy="9.5" r="2.4"/><path d="M17.2 14.4c2.5.1 4 1.8 4 4.6"/>',
    clients: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.8 3.1-6 7-6s7 2.2 7 6"/>',
    tags: '<path d="M3.5 12.2V4.5h7.7l8.3 8.3a1.5 1.5 0 010 2.1l-5.6 5.6a1.5 1.5 0 01-2.1 0z"/><circle cx="8" cy="9" r="1.2"/>',
    invoices: '<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    monitoring: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="M7 11l3-3 2 2 4-4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 14a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3h0a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9v0a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    bell: '<path d="M6 16.5V11a6 6 0 1112 0v5.5l1.5 2h-15z"/><path d="M10 21a2 2 0 004 0"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.3M12 17v.2"/>',
    apps: '<rect x="4" y="4" width="4" height="4" rx="1"/><rect x="10" y="4" width="4" height="4" rx="1"/><rect x="16" y="4" width="4" height="4" rx="1"/><rect x="4" y="10" width="4" height="4" rx="1"/><rect x="10" y="10" width="4" height="4" rx="1"/><rect x="16" y="10" width="4" height="4" rx="1"/><rect x="4" y="16" width="4" height="4" rx="1"/><rect x="10" y="16" width="4" height="4" rx="1"/><rect x="16" y="16" width="4" height="4" rx="1"/>',
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
    stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor"/>',
    pause: '<path d="M8 6v12M16 6v12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    tag: '<path d="M3.5 12.2V4.5h7.7l8.3 8.3a1.5 1.5 0 010 2.1l-5.6 5.6a1.5 1.5 0 01-2.1 0z"/><circle cx="8" cy="9" r="1.2"/>',
    dollar: '<path d="M12 3v18M16.5 7.5c-.6-1.4-2.3-2.2-4.5-2.2-2.5 0-4.2 1.2-4.2 3 0 4.2 8.9 1.7 8.9 6 0 1.800-1.900 3.100-4.700 3.100-2.200 0-4-.9-4.600-2.600"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>',
    edit: '<path d="M4 20l1-4.500L16.500 4a2 2 0 013 3L8 18.500z"/><path d="M14.500 6l3.500 3.500"/>',
    editcheck: '<path d="M4 20l1-4.500L15 5.500a2 2 0 013 3L8 18.500z"/><path d="M14 20l2 2 5-5"/>',
    dots: '<circle cx="12" cy="5.5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="18.5" r="1.4" fill="currentColor"/>',
    dotsH: '<circle cx="5.5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor"/>',
    chevD: '<path d="M6 9.5l6 6 6-6"/>',
    chevU: '<path d="M6 14.5l6-6 6 6"/>',
    chevL: '<path d="M14.500 5.500l-6.500 6.500 6.500 6.500"/>',
    chevR: '<path d="M9.500 5.500l6.500 6.500-6.500 6.500"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    lock: '<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V7.500a4 4 0 018 0v3"/>',
    star: '<path d="M12 3.500l2.700 5.500 6 .9-4.400 4.200 1 6-5.300-2.800-5.300 2.800 1-6L3.300 9.900l6-.9z"/>',
    search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
    copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 8.500V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7.500a2 2 0 002 2h2.500"/>',
    download: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M4.500 20h15"/>',
    upload: '<path d="M12 16V5M7.500 9.500L12 5l4.500 4.500M4.500 20h15"/>',
    mail: '<rect x="3" y="5.500" width="18" height="13" rx="2"/><path d="M3.500 7l8.500 6.500L20.500 7"/>',
    user: '<circle cx="12" cy="8" r="3.600"/><path d="M5 20c0-3.800 3.100-6 7-6s7 2.200 7 6"/>',
    filter: '<path d="M4 5h16l-6 7.500V19l-4 1.500v-8z"/>',
    list: '<path d="M8.500 6H20M8.500 12H20M8.500 18H20"/><circle cx="4.500" cy="6" r="1" fill="currentColor"/><circle cx="4.500" cy="12" r="1" fill="currentColor"/><circle cx="4.500" cy="18" r="1" fill="currentColor"/>',
    cup: '<path d="M5 8.500h11v6a4 4 0 01-4 4H9a4 4 0 01-4-4z"/><path d="M16 10h1.500a2.500 2.500 0 010 5H16M8 3.500v2M11.500 3.500v2"/>',
    split: '<circle cx="6" cy="6.500" r="2.500"/><circle cx="6" cy="17.500" r="2.500"/><path d="M8 8l12 8.500M8 16l12-8.500"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500v.1"/>',
    warn: '<path d="M12 4l9.500 16.500h-19z"/><path d="M12 10v4.500M12 17.500v.1"/>',
    print: '<path d="M7 9V4h10v5M7 17H4.500a1 1 0 01-1-1v-5.500a2 2 0 012-2h13a2 2 0 012 2V16a1 1 0 01-1 1H17"/><rect x="7" y="14" width="10" height="6" rx="1"/>',
    share: '<circle cx="6" cy="12" r="2.500"/><circle cx="17.500" cy="6" r="2.500"/><circle cx="17.500" cy="18" r="2.500"/><path d="M8.200 10.800l7.100-3.600M8.200 13.200l7.100 3.600"/>',
    link: '<path d="M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1"/>',
    camera: '<path d="M4 8h3l1.500-2.500h7L17 8h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.500"/>',
    pin: '<path d="M12 21s-6.500-5.800-6.500-11a6.500 6.500 0 0113 0c0 5.200-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.300"/>',
    drag: '<circle cx="9" cy="6" r="1.200" fill="currentColor"/><circle cx="15" cy="6" r="1.200" fill="currentColor"/><circle cx="9" cy="12" r="1.200" fill="currentColor"/><circle cx="15" cy="12" r="1.200" fill="currentColor"/><circle cx="9" cy="18" r="1.200" fill="currentColor"/><circle cx="15" cy="18" r="1.200" fill="currentColor"/>',
    eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
    refresh: '<path d="M20 11a8 8 0 00-14.500-4M4 5v3.500h3.500M4 13a8 8 0 0014.500 4M20 19v-3.500h-3.500"/>',
    cloud: '<path d="M7 18.500a4.500 4.500 0 01-.5-9A6 6 0 0118 10.500a4 4 0 01-.5 8z"/>',
    layers: '<path d="M12 3.500l9 4.500-9 4.500L3 8z"/><path d="M3 12.500l9 4.500 9-4.500M3 16.500l9 4.500 9-4.500"/>',
    puzzle: '<path d="M10 4.500a2 2 0 114 0V6h3.500a1 1 0 011 1v3.500H20a2 2 0 110 4h-1.500V18a1 1 0 01-1 1H14v-1.500a2 2 0 10-4 0V19H6.500a1 1 0 01-1-1v-3.500H7a2 2 0 100-4H5.500V7a1 1 0 011-1H10z"/>',
    pomodoro: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 6V3.500M10 3.500h4M12 9.500v4l2.500 1.500"/>',
    flag: '<path d="M5.500 21V4M5.500 4.500h11l-2 4 2 4h-11"/>',
    grid: '<path d="M4 4h16v16H4zM4 12h16M12 4v16"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>',
    moon: '<path d="M20 14.500A8 8 0 019.500 4 8 8 0 1020 14.500z"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>',
    qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h3v3M20 14v.1M14 20h2M20 17v3"/>',
    menu: '<path d="M4 6.500h16M4 12h16M4 17.500h16"/>',
    undo: '<path d="M9 7L4.500 11.500 9 16M5 11.500h9.500a5 5 0 010 10H12"/>',
    receipt: '<path d="M6 3.500h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h4"/>',
    bolt: '<path d="M13 3L5 13.500h6L10 21l8-10.500h-6z"/>',
    swap: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.200 3 14.800 0 18M12 3c-3 3.200-3 14.800 0 18"/>',
    cake: '<path d="M4 20h16M5 20v-7h14v7M5 13c2 0 2-1.500 3.500-1.500S10 13 12 13s2-1.500 3.500-1.500S17 13 19 13M12 8V5.500M12 4v.1"/>',
    badge: '<circle cx="12" cy="9" r="5.500"/><path d="M8.500 13.500L7 21l5-2.500 5 2.500-1.500-7.500"/>',
  };
  CK.icon = function (name, size, cls) {
    var s = size || 20;
    var body = P[name] || P.info;
    return TS.raw(
      '<svg class="ck-i ck-i-' + name + (cls ? " " + cls : "") + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + "</svg>"
    );
  };
  /** Original Clockify-style clock mark: blue rounded square with a white clock face. */
  CK.logo = function (size) {
    var s = size || 30;
    return TS.raw(
      '<svg class="ck-logo" width="' + s + '" height="' + s + '" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#03A9F4"/><circle cx="16" cy="16" r="9.500" fill="none" stroke="#fff" stroke-width="2.600"/><path d="M16 10.500V16l3.600 2.200" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><path d="M23.500 6.500l2.800 2.800" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/></svg>'
    );
  };

  /* ---------------- misc helpers ---------------- */
  CK.debounce = function (fn, ms) {
    var t = null;
    return function () {
      var a = arguments;
      clearTimeout(t);
      t = setTimeout(function () {
        fn.apply(null, a);
      }, ms || 200);
    };
  };
  CK.cap = function (s) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
  };
  CK.round2 = function (n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  };
  CK.clamp = function (n, a, b) {
    return Math.max(a, Math.min(b, n));
  };
  CK.pad = function (n) {
    return n < 10 ? "0" + n : "" + n;
  };
  CK.pluralize = function (n, one, many) {
    return n + " " + (n === 1 ? one : many || one + "s");
  };
  CK.parseEmails = function (text) {
    var parts = String(text || "")
      .split(/[\s,;]+/)
      .map(function (s) {
        return s.trim();
      })
      .filter(Boolean);
    var ok = [];
    var bad = [];
    parts.forEach(function (p) {
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p)) {
        if (ok.indexOf(p.toLowerCase()) === -1) ok.push(p.toLowerCase());
      } else bad.push(p);
    });
    return { ok: ok, bad: bad };
  };
  CK.sortRows = function (rows, key, dir, getter) {
    var d = dir === "desc" ? -1 : 1;
    return rows.slice().sort(function (a, b) {
      var x = getter ? getter(a, key) : a[key];
      var y = getter ? getter(b, key) : b[key];
      if (typeof x === "string") x = x.toLowerCase();
      if (typeof y === "string") y = y.toLowerCase();
      return x < y ? -d : x > y ? d : 0;
    });
  };

  /* ---------------- parsers (Clockify grammar, inventory 4.1) ---------------- */
  /** Duration text typed in the Time Tracker. Returns seconds or null. */
  CK.parse.duration = function (text, decimalMode) {
    if (text == null) return null;
    var t = String(text).trim().toLowerCase().replace(",", ".");
    if (!t) return null;
    var m;
    // h:mm and h:mm:ss
    if ((m = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(t))) return +m[1] * 3600 + +m[2] * 60 + (m[3] ? +m[3] : 0);
    // 1h 30m 20s combos
    if ((m = /^(?:(\d+(?:\.\d+)?)\s*h(?:ours?|rs?)?)?\s*(?:(\d+(?:\.\d+)?)\s*m(?:in(?:ute)?s?)?)?\s*(?:(\d+(?:\.\d+)?)\s*s(?:ec(?:ond)?s?)?)?$/.exec(t)) && (m[1] || m[2] || m[3])) {
      return Math.round((m[1] ? +m[1] * 3600 : 0) + (m[2] ? +m[2] * 60 : 0) + (m[3] ? +m[3] : 0));
    }
    // decimals are hours
    if ((m = /^(\d*)\.(\d+)$/.exec(t))) return Math.round(parseFloat(t) * 3600);
    if ((m = /^\d+$/.exec(t))) {
      var n = +t;
      if (decimalMode) return n * 3600;
      if (n < 60) return n * 60;
      if (n < 100) return n * 60;
      var hh = Math.floor(n / 100);
      var mm = n % 100;
      if (mm > 59) return n * 60;
      return hh * 3600 + mm * 60;
    }
    return null;
  };
  /** Clock time typed into start/end boxes ("0345", "9.45", "1pm", "130"). Returns "HH:MM" or null. */
  CK.parse.clock = function (text) {
    return TS.dur.parseTime(text);
  };
  /** Timesheet cell: bare numbers are hours (1.5, 1:30, 1h30). Returns minutes or null. Empty -> 0. */
  CK.parse.cell = function (text) {
    var t = String(text == null ? "" : text).trim();
    if (!t) return 0;
    var v = TS.dur.parse(t);
    if (v == null) {
      var s = CK.parse.duration(t);
      return s == null ? null : Math.round(s / 60);
    }
    return v;
  };

  /* ---------------- file export helpers wired later (files.js) ---------------- */
  CK.on = function (el, type, selector, fn) {
    TS.on(el, type, selector, fn);
  };
})(window);
