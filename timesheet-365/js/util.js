/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: namespace, formatting, week maths, icons, CSV parsing, event registry.
 */
(function () {
  "use strict";
  const T = (window.T365 = { acts: {}, reg: {}, views: {}, dtState: {} });
  const D = TS.d;
  const DUR = TS.dur;

  T.h = TS.html;
  T.e = TS.esc;
  T.raw = TS.raw;
  T.j = (arr, sep) => TS.raw(arr.map((x) => TS.esc(x)).join(sep == null ? "" : sep));
  T.s = () => T.__seeding || T.store.get();
  T.cfg = () => T.s().settings;
  T.save = () => {
    if (!T.__seeding && T.store) T.store.save();
  };
  T.commit = (fn) => T.store.set(fn);
  T.byId = (arr, id) => (arr || []).find((x) => x.id === id) || null;
  T.sum = TS.sum;
  T.uniq = TS.uniq;
  T.clone = TS.clone;
  T.now = () => TS.clock.iso();
  T.today = () => TS.clock.today();
  T.id = (p) => TS.uid(p);
  T.sortBy = TS.sortBy;
  T.cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

  /* ---------- actions registry and global delegation ---------- */
  T.act = (name, fn) => {
    T.acts[name] = fn;
  };
  function dispatch(attr, e) {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const el = t.closest("[" + attr + "]");
    if (!el || el.disabled) return;
    const fn = T.acts[el.getAttribute(attr)];
    if (!fn) {
      console.error("[T365] no action registered for " + el.getAttribute(attr));
      return;
    }
    fn(el, e);
  }
  document.addEventListener("click", (e) => dispatch("data-act", e));
  document.addEventListener("change", (e) => dispatch("data-change", e));
  document.addEventListener("input", (e) => dispatch("data-input", e));
  document.addEventListener("keydown", (e) => dispatch("data-key", e));
  document.addEventListener("focusout", (e) => dispatch("data-blur", e));
  document.addEventListener("dblclick", (e) => dispatch("data-dbl", e));

  /* ---------- text helpers ---------- */
  T.slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  T.pad2 = (n) => (n < 10 ? "0" + n : "" + n);
  T.clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  T.plural = (n, w, p) => n + " " + (n === 1 ? w : p || w + "s");
  T.trunc = (s, n) => (s && s.length > n ? s.slice(0, n - 1) + "\u2026" : s || "");
  T.hash = (s) => {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h;
  };

  /* ---------- time format ---------- */
  T.timeFormat = () => (T.s().settings.features.customization.timeFormat === "decimal" ? "decimal" : "hh:mm");
  /** Minutes -> "08:00" (or "8.00" in decimal mode). */
  T.hm = (min, force) => {
    if (min == null) return "";
    if (!force && T.timeFormat() === "decimal") return (min / 60).toFixed(2);
    const m = Math.round(Math.abs(min));
    return (min < 0 ? "-" : "") + T.pad2(Math.floor(m / 60)) + ":" + T.pad2(m % 60);
  };
  T.hmZ = (min) => (min ? T.hm(min) : T.timeFormat() === "decimal" ? "0.00" : "00:00");
  T.hours = (min) => (min / 60).toFixed(2);
  /** Parse a duration; null when invalid. Bare numbers are hours; "8:30" "8.5" "1h30" accepted. */
  T.parseDur = (text) => {
    const t = String(text == null ? "" : text).trim();
    if (!t) return 0;
    const v = DUR.parse(t);
    if (v == null) return null;
    return Math.round(v);
  };
  T.parseHm = (text) => {
    const m = /^(\d{1,3}):(\d{2})$/.exec(String(text || "").trim());
    return m ? +m[1] * 60 + +m[2] : null;
  };

  /* ---------- money ---------- */
  T.money = (n, cur) => TS.money(n, cur || T.s().settings.general.currency);
  T.num = (n, dec) => {
    const x = Number(n);
    if (!Number.isFinite(x)) return dec != null ? (0).toFixed(dec) : "0";
    return dec != null ? x.toFixed(dec) : String(Math.round(x));
  };

  /* ---------- date format (Settings > General > Date Format) ---------- */
  T.dateFormat = () => T.s().settings.general.dateFormat || "MM/DD/YYYY";
  T.fd = (iso) => (iso ? D.fmt(iso, T.dateFormat()) : "");
  T.fdt = (dt) => (dt ? D.fmt(dt, T.dateFormat() + " h:mm A") : "");
  T.fdShort = (iso) => D.fmt(iso, "DD MMM");
  T.fdLong = (iso) => D.fmt(iso, "ddd, MMM D, YYYY");
  /** Parse typed date per the configured format. */
  T.pd = (text) => {
    const t = String(text || "").trim();
    if (!t) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
    const pat = T.dateFormat();
    const order = [];
    const rx = new RegExp(
      "^" +
        pat.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&").replace(/YYYY|MMM|MM|DD/g, (tok) => {
          order.push(tok);
          return tok === "YYYY" ? "(\\d{4})" : tok === "MMM" ? "([A-Za-z]{3})" : "(\\d{1,2})";
        }) +
        "$"
    );
    const m = rx.exec(t);
    if (!m) return null;
    let y = 0;
    let mo = 0;
    let d = 0;
    order.forEach((tok, i) => {
      const v = m[i + 1];
      if (tok === "YYYY") y = +v;
      else if (tok === "MM") mo = +v;
      else if (tok === "DD") d = +v;
      else mo = D.MONTHS.findIndex((x) => x.slice(0, 3).toLowerCase() === v.toLowerCase()) + 1;
    });
    if (!y || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    const iso = y + "-" + T.pad2(mo) + "-" + T.pad2(d);
    return D.parts(D.addDays(iso, 0)) && D.addDays(iso, 0) === iso ? iso : null;
  };

  /* ---------- weeks ---------- */
  const gen = () => T.s().settings.general;
  T.weekStartDay = () => gen().weekStart;
  T.weekStartOf = (d) => D.weekStart(d, gen().weekStart);
  function wk1(y) {
    return D.weekStart(y + (gen().isoWeek ? "-01-04" : "-01-01"), gen().weekStart);
  }
  T.weekInfo = (ws) => {
    let y = D.parts(D.addDays(ws, 3)).y;
    if (ws < wk1(y)) y -= 1;
    else if (ws >= wk1(y + 1)) y += 1;
    return { year: y, no: Math.floor(D.diffDays(wk1(y), ws) / 7) + 1 };
  };
  T.weeksInYear = (y) => Math.round(D.diffDays(wk1(y), wk1(y + 1)) / 7);
  T.weekFromYN = (y, n) => D.addDays(wk1(y), (n - 1) * 7);
  T.weekLabel = (n) => (gen().weekFormat === "W30" ? "W" + T.pad2(n) : "Week " + n);
  T.weekNoLabel = (ws) => T.weekLabel(T.weekInfo(ws).no);
  T.weekRange = (ws) => T.fd(ws) + "-" + T.fd(D.addDays(ws, 6));
  T.weekDates = (ws) => D.range(ws, D.addDays(ws, 6));
  T.dowShort = (d) => D.dayName(d, true);

  /* ---------- status vocabulary ---------- */
  T.STATUS_TONE = {
    Draft: "draft",
    Submitted: "submitted",
    Approved: "approved",
    "Partially Approved": "partial",
    "Partially Rejected": "partialrej",
    Rejected: "rejected",
    Open: "submitted",
    Ongoing: "ongoing",
    Closed: "draft",
    Active: "approved",
    Disabled: "draft",
    Inactive: "draft",
    Paused: "ongoing",
    Hold: "ongoing",
    Sent: "submitted",
    Pending: "ongoing",
    Cancelled: "draft",
    Paid: "approved",
    Archived: "draft",
    Overdue: "rejected",
    Sync: "submitted",
  };
  T.status = (s) => T.h`<span class="t-st t-st-${T.STATUS_TONE[s] || "draft"}">${s}</span>`;

  /* ---------- icons ---------- */
  const IC = {
    waffle: '<circle cx="5" cy="5" r="1.7"/><circle cx="12" cy="5" r="1.7"/><circle cx="19" cy="5" r="1.7"/><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/><circle cx="5" cy="19" r="1.7"/><circle cx="12" cy="19" r="1.7"/><circle cx="19" cy="19" r="1.7"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    home: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    clipboard: '<path d="M9 4h6v3H9z"/><path d="M7 5H5v16h14V5h-2"/><path d="M9 14l2 2 4-4"/>',
    chart: '<path d="M4 20V11M10 20V4M16 20v-7M22 20H2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3.2-5.5 7-5.5s7 2 7 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M17 14.5c3 0 5 1.6 5 4.5"/>',
    admin: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3.2-5.5 7-5.5 1.6 0 3 .3 4.2.9"/><circle cx="18" cy="17" r="2.5"/><path d="M18 12.5v1.5M18 20v1.5M13.5 17H15M21 17h1.5M14.8 13.8l1 1M20.2 19.2l1 1M14.8 20.2l1-1M20.2 14.8l1-1"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h5"/>',
    gear: '<circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.1.9-1.1 1.8M12 17h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    archive: '<rect x="3" y="4" width="18" height="4"/><path d="M5 8v12h14V8M10 12h4"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
    stop: '<rect x="6" y="6" width="12" height="12" fill="currentColor"/>',
    download: '<path d="M12 3v12M7 11l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 17V5M7 9l5-5 5 5M4 21h16"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    bell: '<path d="M6 16v-5a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
    clip: '<path d="M20 11l-8 8a5 5 0 01-7-7l9-9a3.5 3.5 0 015 5l-9 9a2 2 0 01-3-3l8-8"/>',
    dots: '<circle cx="12" cy="5" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="19" r="1.6" fill="currentColor"/>',
    dotsh: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
    send: '<path d="M3 11l18-8-8 18-2-8z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    chevl: '<path d="M15 5l-7 7 7 7"/>',
    chevr: '<path d="M9 5l7 7-7 7"/>',
    chevd: '<path d="M5 9l7 7 7-7"/>',
    chevu: '<path d="M5 15l7-7 7 7"/>',
    folder: '<path d="M3 6h6l2 2h10v11H3z"/>',
    refresh: '<path d="M20 6v5h-5M4 18v-5h5"/><path d="M5.5 9A8 8 0 0118 7M18.5 15A8 8 0 016 17"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    columns: '<rect x="3" y="4" width="18" height="16"/><path d="M9 4v16M15 4v16"/>',
    dollar: '<circle cx="12" cy="12" r="9"/><path d="M12 6v12M15 9.2a3 3 0 00-3-1.7c-1.7 0-3 .9-3 2.3s1 2 3 2.4 3 1 3 2.4-1.3 2.3-3 2.3a3 3 0 01-3-1.7"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    plane: '<path d="M2 16l20-9-6 15-4-6z"/>',
    planner: '<rect x="3" y="4" width="18" height="16"/><path d="M3 9h18M7 13h5M10 17h7"/>',
    flow: '<rect x="3" y="4" width="7" height="5" rx="1"/><rect x="14" y="15" width="7" height="5" rx="1"/><path d="M6.5 9v3a2 2 0 002 2H17v1"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
    sync: '<path d="M4 12a8 8 0 0113.7-5.7L20 8M20 4v4h-4M20 12a8 8 0 01-13.7 5.7L4 16M4 20v-4h4"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    book: '<path d="M4 4h7a2 2 0 012 2v14a2 2 0 00-2-2H4zM20 4h-7v16h7z"/>',
    sort: '<path d="M8 5v14M4 15l4 4 4-4M16 19V5M12 9l4-4 4 4"/>',
    bank: '<path d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18"/>',
    file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
    moon: '<path d="M20 14A8 8 0 0110 4a8 8 0 1010 10z"/>',
    dash: '<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="5"/><rect x="13" y="10" width="8" height="11"/><rect x="3" y="13" width="8" height="8"/>',
    megaphone: '<path d="M3 10v4l11 4V6z"/><path d="M14 8c3 0 5 1.8 5 4s-2 4-5 4M6 15l1.5 5h3L9 16"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
    sp: '<circle cx="9" cy="9" r="6"/><circle cx="16" cy="14" r="5"/><circle cx="10" cy="18" r="3"/>',
    pbi: '<rect x="4" y="12" width="4" height="8"/><rect x="10" y="7" width="4" height="13"/><rect x="16" y="3" width="4" height="17"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 2h6l1-2h5"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1-1"/>',
    flag: '<path d="M5 21V4M5 4h13l-2 4 2 4H5"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    swap: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
    notebook: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 3v18M12 8h4M12 12h4"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
  };
  T.icon = (name, size, cls) =>
    TS.raw(
      '<svg class="t-ic' + (cls ? " " + cls : "") + '" width="' + (size || 16) + '" height="' + (size || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[name] || IC.info) + "</svg>"
    );
  T.hasIcon = (n) => !!IC[n];

  /** Original product mark: clock face over a calendar block. */
  T.logo = (size) =>
    TS.raw(
      '<svg width="' + (size || 28) + '" height="' + (size || 28) + '" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#fff"/><circle cx="16" cy="16" r="12.5" fill="none" stroke="#005A9E" stroke-width="2.2"/><path d="M16 8.5V16l5 3" fill="none" stroke="#005A9E" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16" cy="16" r="1.6" fill="#2B88D8"/></svg>'
    );

  /* ---------- avatars / people ---------- */
  T.uname = (id) => {
    const u = T.byId(T.s().users, id);
    return u ? u.name : id || "";
  };
  T.user = (id) => T.byId(T.s().users, id);
  T.avatar = (id, size) => TS.ui.avatar(T.user(id) || { name: "?", id: "0" }, size || 26);
  T.person = (id, size) => {
    const u = T.user(id);
    return T.h`<span class="t-person">${T.avatar(id, size || 22)}<span>${T.uname(id)}${u && u.guest ? T.h`<span class="t-chip t-chip-gray" title="Guest user">Guest</span>` : ""}</span></span>`;
  };
  T.trialLimited = () => {
    const S = T.s();
    if (S.ui.licensed) return null;
    const end = D.addDays(S.trial.startedAt, S.trial.days);
    if (!S.trial.startedAt || T.today() <= end) return null;
    return ["u3", "u4", "u6"];
  };

  /* ---------- CSV parsing ---------- */
  T.parseCsv = (text) => {
    const rows = [];
    let row = [];
    let cur = "";
    let q = false;
    const s = String(text || "").replace(/^\uFEFF/, "");
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) {
        if (c === '"') {
          if (s[i + 1] === '"') {
            cur += '"';
            i++;
          } else q = false;
        } else cur += c;
      } else if (c === '"') q = true;
      else if (c === ",") {
        row.push(cur);
        cur = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && s[i + 1] === "\n") i++;
        row.push(cur);
        cur = "";
        rows.push(row);
        row = [];
      } else cur += c;
    }
    if (cur !== "" || row.length) {
      row.push(cur);
      rows.push(row);
    }
    return rows.filter((r) => r.some((c) => String(c).trim() !== ""));
  };

  /** Choose files from disk. Resolves File[] (empty when cancelled). */
  T.pickFile = (accept, multiple) =>
    new Promise((resolve) => {
      const inp = document.createElement("input");
      inp.type = "file";
      if (accept) inp.accept = accept;
      inp.multiple = !!multiple;
      inp.style.display = "none";
      document.body.appendChild(inp);
      inp.addEventListener("change", () => {
        const files = Array.prototype.slice.call(inp.files || []);
        inp.remove();
        resolve(files);
      });
      inp.click();
    });
  T.readText = (file) =>
    new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(r.error);
      r.readAsText(file);
    });
  T.readBuf = (file) =>
    new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.readAsArrayBuffer(file);
    });
  T.fileSize = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");

  /** CSV/XLSX bulk import wizard (admin grids). */
  T.bulk = (o) => {
    T.pickFile(".csv,.xlsx", false).then(async (files) => {
      if (!files.length) return;
      let table;
      try {
        table = await T.readTable(files[0]);
      } catch (er) {
        T.err(er.message || String(er));
        return;
      }
      if (!table.length) return T.err("The file is empty.");
      const headers = table[0].map((c) => String(c || "").trim());
      const miss = (o.required || []).filter((h) => !headers.includes(h));
      if (miss.length) return T.err("Missing required column(s): " + miss.join(", "));
      const seen = {};
      const errors = [];
      let ok = 0;
      for (let i = 1; i < table.length; i++) {
        const rec = {};
        headers.forEach((h, j) => (rec[h] = table[i][j] != null ? String(table[i][j]).trim() : ""));
        if (!Object.values(rec).some((v) => v)) continue;
        const msgs = o.validate ? o.validate(rec, seen) || [] : [];
        if (msgs.length) {
          errors.push({ line: i + 1, msgs });
          continue;
        }
        o.commit(rec);
        ok++;
      }
      T.save();
      T.audit(o.update ? "Bulk update" : "Bulk add", o.entity, ok + " row(s), " + errors.length + " error(s)");
      const errHtml =
        errors.length > 0
          ? '<p class="t-muted"><b>' +
            errors.length +
            " row(s) could not be imported</b></p><ol class='t-bulk-err'>" +
            errors
              .slice(0, 40)
              .map((e) => "<li>Row " + e.line + ": " + T.e(e.msgs.join("; ")) + "</li>")
              .join("") +
            (errors.length > 40 ? "<li>…and " + (errors.length - 40) + " more</li>" : "") +
            "</ol>"
          : "";
      T.ui.modal({
        title: o.title + " — summary",
        size: "md",
        body: T.raw('<p><b>' + ok + "</b> row(s) imported successfully.</p>" + errHtml),
        actions: [
          { label: "Download sample", onClick: () => T.dlXlsx(o.sampleName + ".xlsx", [o.headers].concat(o.sample || []), "Sample") },
          { label: "Close", primary: true, onClick: () => T.render() },
        ],
      });
      if (ok) T.ok(T.plural(ok, "row") + " imported.");
    });
  };

  /* ---------- toasts ---------- */
  T.toast = (msg, type, o) => TS.ui.toast(msg, Object.assign({ type: type || "info" }, o || {}));
  T.ok = (m) => T.toast(m, "success");
  T.err = (m) => T.toast(m, "error");

  /** UI string for the selected Settings language (English strings pass through). */
  T.langCode = () =>
    ({ English: "en", Arabic: "ar", Czech: "cs", Dutch: "nl", German: "de", French: "fr", Hungarian: "hu", Italian: "it", Japanese: "ja", Polish: "pl", Portuguese: "pt", Russian: "ru", Spanish: "es", Ukrainian: "uk" })[T.s().settings.general.language] || "en";
  T.L10N = {
    de: { Settings: "Einstellungen", Dashboard: "Dashboard", Approval: "Genehmigung", "Weekly Timesheet": "Wochenarbeitszeit", "Track Time": "Zeit erfassen", Help: "Hilfe", Notifications: "Benachrichtigungen", "Access denied": "Zugriff verweigert" },
    fr: { Settings: "Paramètres", Dashboard: "Tableau de bord", Approval: "Approbation", "Weekly Timesheet": "Feuille de temps hebdomadaire", "Track Time": "Suivre le temps", Help: "Aide", Notifications: "Notifications", "Access denied": "Accès refusé" },
    es: { Settings: "Configuración", Dashboard: "Panel", Approval: "Aprobación", "Weekly Timesheet": "Parte semanal", "Track Time": "Registrar tiempo", Help: "Ayuda", Notifications: "Notificaciones", "Access denied": "Acceso denegado" },
  };
  T.t = (s) => {
    const m = T.L10N[T.langCode()];
    return m && m[s] ? m[s] : s;
  };
  T.applyLocale = () => {
    try {
      document.documentElement.lang = T.langCode();
    } catch (er) {
      /* ignore */
    }
  };
})();
