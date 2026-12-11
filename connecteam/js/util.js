/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: namespace, icons, formatting, layer (modal / bottom sheet) + form builder,
 * camera simulator, zip + download helpers. No product state here.
 */
(function (root) {
  "use strict";
  var CT = (root.CT = { surface: "web" });
  var D = TS.d;
  var h = TS.html;
  var esc = TS.esc;
  CT.h = h;
  CT.esc = esc;
  CT.D = D;

  /* ---------------- icons (24px stroke set, original paths) ---------------- */
  var P = {
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.3c2.3.7 3.5 2.6 3.5 5.7"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    settings:
      '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    chevronDown: '<path d="M6 9l6 6 6-6"/>',
    chevronUp: '<path d="M6 15l6-6 6 6"/>',
    chevronLeft: '<path d="M15 6l-6 6 6 6"/>',
    chevronRight: '<path d="M9 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
    check: '<path d="M5 13l4 4L19 7"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    alert: '<path d="M12 3L2 20h20z"/><path d="M12 10v5M12 17.5v.5"/>',
    alertCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16v.5"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18.5h2"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    tablet: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M11 18h2"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21a2 2 0 0 0 4 0"/>',
    download: '<path d="M12 3v12M7 11l5 5 5-5M4 20h16"/>',
    upload: '<path d="M12 16V4M7 8l5-5 5 5M4 20h16"/>',
    message: '<path d="M4 5h16v11H9l-5 4z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18M10.6 6.2A9.6 9.6 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.8M6.6 6.8C3.8 8.6 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1"/>',
    columns: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>',
    dots: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    dotsV: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    coffee: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2"/>',
    repeat: '<path d="M4 11V9a3 3 0 0 1 3-3h12M16 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3"/>',
    camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.5"/>',
    nfc: '<path d="M6 8a8 8 0 0 1 0 8M10 6a12 12 0 0 1 0 12M14 4a16 16 0 0 1 0 16"/>',
    key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l9-8M16 6l3 3M14 8l2 2"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    dollar: '<path d="M12 3v18M16 7.5C15 6.5 13.7 6 12 6c-2.4 0-4 1.1-4 3s1.6 2.6 4 3 4 1.1 4 3-1.6 3-4 3c-1.8 0-3.2-.6-4.2-1.7"/>',
    chart: '<path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-8"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.5M3.5 12h.5M3.5 18h.5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5"/>',
    home: '<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>',
    zap: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5"/>',
    send: '<path d="M21 3L3 11l7 3 3 7zM10 14l11-11"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>',
    printer: '<path d="M7 9V3h10v6M6 18H4v-8h16v8h-2M7 14h10v7H7z"/>',
    power: '<path d="M12 3v9M6.3 6.3a8 8 0 1 0 11.4 0"/>',
    route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/>',
    car: '<path d="M5 16h14l-1.5-6h-11zM3 16v3h3v-3M18 16v3h3v-3M7 13h.5M16.5 13h.5"/>',
    pen: '<path d="M3 21l3-1L19 7l-2-2L4 18zM15 7l2 2"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5"/>',
    split: '<path d="M12 3v7M12 10l-6 7M12 10l6 7M4 21h4M16 21h4"/>',
    scissors: '<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8 8.5L20 19M8 15.5L20 5"/>',
    dot: '<circle cx="12" cy="12" r="5"/>',
    wifiOff: '<path d="M3 3l18 18M8.5 16a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 4-2.3M19 12.5a10 10 0 0 0-5-2.8M2 9a15 15 0 0 1 4-2.7M22 9a15 15 0 0 0-8-3.8M12 20h.01"/>',
    sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    drag: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
    sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    book: '<path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/>',
    clipboard: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 11h6M9 15h4"/>',
    wallet: '<path d="M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l2-3h12M16 14h2"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.5M14 20h3M20 18v3"/>',
    rocket: '<path d="M5 15c-1 1-1.5 4-1.5 4s3-.5 4-1.5M9 15L7 13c0-4 3-8 10-9 0 7-4 10-8 10z"/><circle cx="14.5" cy="9.5" r="1.3"/>',
  };
  P.chevL = P.chevronLeft;
  P.chevR = P.chevronRight;
  P.chevD = P.chevronDown;
  P.chevU = P.chevronUp;
  P.maximize = '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>';
  P.hand = '<path d="M8 12V5a1.5 1.5 0 0 1 3 0v6m0-1V4a1.5 1.5 0 0 1 3 0v7m0-1.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-2-4a1.5 1.5 0 0 1 2.5-1.5L8 14"/>';
  P.money = P.dollar;
  P.switch = P.repeat;
  P.logout = '<path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M16 8l4 4-4 4M20 12H9"/>';
  CT.i = function (name, size, cls) {
    var s = size || 16;
    return TS.raw(
      '<svg class="ct-i' + (cls ? " " + cls : "") + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        (P[name] || P.dot) +
        "</svg>"
    );
  };
  CT.iconNames = Object.keys(P);

  /** Original brand mark: two linked nodes in a rounded square. */
  CT.logo = function (size, color) {
    var s = size || 28;
    return TS.raw(
      '<svg class="ct-logo" width="' + s + '" height="' + s + '" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="' + esc(color || "#2D6CF6") + '"/><circle cx="11" cy="16" r="4.4" fill="none" stroke="#fff" stroke-width="2.6"/><circle cx="21" cy="16" r="4.4" fill="none" stroke="#94CBFF" stroke-width="2.6"/></svg>'
    );
  };

  /* ---------------- formatting ---------------- */
  CT.hrs = function (min, forceFmt) {
    var fmt = forceFmt || (CT.S && CT.S() ? CT.S().company.exportFormat : "hm");
    var m = Math.round(min || 0);
    if (fmt === "dec") return (m / 60).toFixed(2);
    var neg = m < 0;
    m = Math.abs(m);
    return (neg ? "-" : "") + Math.floor(m / 60) + ":" + (m % 60 < 10 ? "0" : "") + (m % 60);
  };
  CT.money = function (n) {
    return TS.money(n || 0, "USD");
  };
  CT.fdate = function (d, p) {
    return D.fmt(d, p || "ddd, MMM D");
  };
  CT.ftime = function (dt) {
    return dt ? D.fmtTime(dt) : "";
  };
  CT.plural = function (n, one, many) {
    return n + " " + (n === 1 ? one : many || one + "s");
  };
  CT.initials = TS.initials;
  CT.pad = function (n) {
    return n < 10 ? "0" + n : "" + n;
  };
  CT.clamp = function (v, a, b) {
    return Math.max(a, Math.min(b, v));
  };
  CT.cmpStr = function (a, b) {
    return String(a).localeCompare(String(b));
  };
  CT.avatar = function (u, size) {
    if (!u) return TS.ui.avatar({ name: "?" }, size);
    return TS.ui.avatar({ id: u.id, name: u.name, color: u.color }, size);
  };

  /* ---------------- small UI snippets ---------------- */
  CT.badge = function (label, tone, title) {
    return TS.raw('<span class="ct-badge ct-badge-' + esc(tone || "gray") + '"' + (title ? ' title="' + esc(title) + '"' : "") + ">" + esc(label) + "</span>");
  };
  CT.switchEl = function (name, checked, attrs, label) {
    return h`<label class="ct-switch"><input type="checkbox" name="${name}" ${TS.raw(checked ? "checked" : "")} ${TS.raw(attrs || "")} aria-label="${label || name}"><span class="ct-slider"></span></label>`;
  };
  CT.empty = function (icon, title, text, actionHtml) {
    return h`<div class="ct-empty"><div class="ct-empty-ic">${CT.i(icon || "inbox", 28)}</div><strong>${title}</strong>${text ? h`<p>${text}</p>` : ""}${actionHtml || ""}</div>`;
  };
  CT.plansLabel = { limited: "Limited", small: "Small Business", basic: "Basic", advanced: "Advanced", expert: "Expert", enterprise: "Enterprise" };

  /* ---------------- layers: modal on web, bottom sheet on mobile / kiosk ---------------- */
  var sheetStack = [];
  function sheetKey(e) {
    if (e.key === "Escape" && sheetStack.length) {
      e.stopPropagation();
      sheetStack[sheetStack.length - 1].close();
    }
  }
  document.addEventListener("keydown", sheetKey, true);

  /**
   * CT.layer({title, body, actions, size, onOpen, onClose, cls}) -> handle {el, body, close, values}
   * Web: TS.ui.modal. Mobile or kiosk: a sheet inside the device frame (#app).
   */
  CT.layer = function (o) {
    if (CT.surface === "web" || !document.getElementById("app")) return TS.ui.modal(o);
    var app = document.getElementById("app");
    var bd = document.createElement("div");
    bd.className = "ct-sheet-bd" + (CT.surface === "kiosk" ? " is-kiosk" : "");
    var sh = document.createElement("div");
    sh.className = "ct-sheet" + (o.cls ? " " + o.cls : "");
    sh.setAttribute("role", "dialog");
    sh.setAttribute("aria-modal", "true");
    sh.setAttribute("aria-label", o.title || "Dialog");
    var head = document.createElement("div");
    head.className = "ct-sheet-head";
    head.innerHTML = '<strong class="ct-sheet-title"></strong><button type="button" class="ct-sheet-x" aria-label="Close">\u00d7</button>';
    head.querySelector(".ct-sheet-title").textContent = o.title || "";
    var body = document.createElement("div");
    body.className = "ct-sheet-body";
    if (o.body instanceof Node) body.appendChild(o.body);
    else body.innerHTML = o.body == null ? "" : String(o.body);
    sh.appendChild(head);
    sh.appendChild(body);
    var handle = {
      el: sh,
      body: body,
      close: function () {
        if (!bd.parentNode) return;
        bd.remove();
        sheetStack = sheetStack.filter(function (x) {
          return x !== handle;
        });
        if (o.onClose) o.onClose();
      },
      values: function () {
        return TS.ui.readForm(body);
      },
    };
    if (o.actions && o.actions.length) {
      var foot = document.createElement("div");
      foot.className = "ct-sheet-foot";
      o.actions.forEach(function (a) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ct-mbtn" + (a.primary ? " is-primary" : "") + (a.danger ? " is-danger" : "");
        if (a.id) b.setAttribute("data-modal-action", a.id);
        b.textContent = a.label;
        b.addEventListener("click", function () {
          var r = a.onClick ? a.onClick(handle, handle.values()) : undefined;
          if (r !== false) handle.close();
        });
        foot.appendChild(b);
      });
      sh.appendChild(foot);
    }
    head.querySelector(".ct-sheet-x").addEventListener("click", handle.close);
    bd.addEventListener("mousedown", function (e) {
      if (e.target === bd && o.closeOnBackdrop !== false) handle.close();
    });
    bd.appendChild(sh);
    app.appendChild(bd);
    sheetStack.push(handle);
    setTimeout(function () {
      var f = sh.querySelector("[autofocus]");
      if (f) f.focus();
    }, 0);
    if (o.onOpen) o.onOpen(handle);
    return handle;
  };

  /** Confirm that works on every surface. Resolves true/false. */
  CT.ask = function (o) {
    var opts = typeof o === "string" ? { message: o } : o;
    return new Promise(function (resolve) {
      var done = false;
      function fin(v) {
        if (!done) {
          done = true;
          resolve(v);
        }
      }
      CT.layer({
        title: opts.title || "Are you sure?",
        size: "sm",
        body: h`<p class="ct-ask-msg">${opts.message || ""}</p>${opts.extra || ""}`,
        actions: [
          { label: opts.cancelLabel || "Cancel", id: "cancel", onClick: function () { fin(false); } },
          { label: opts.confirmLabel || "Confirm", id: "confirm", primary: !opts.danger, danger: !!opts.danger, onClick: function () { fin(true); } },
        ],
        onClose: function () { fin(false); },
      });
    });
  };
  CT.toast = function (msg, type) {
    return TS.ui.toast(msg, { type: type || "success" });
  };
  CT.err = function (msg) {
    return TS.ui.toast(msg, { type: "error", ms: 6000 });
  };
  CT.info = function (title, html, size) {
    return CT.layer({ title: title, size: size || "md", body: html, actions: [{ label: "Close", primary: true, id: "close" }] });
  };

  /* ---------------- generic form builder ---------------- */
  function fieldHtml(f, vals) {
    var v = vals[f.name] != null ? vals[f.name] : f.value;
    var id = "f_" + f.name;
    var req = f.required ? ' <span class="ct-req">*</span>' : "";
    var lab = f.label ? '<label class="ts-label" for="' + id + '">' + esc(f.label) + req + "</label>" : "";
    var hint = f.hint ? '<div class="ct-hint">' + esc(f.hint) + "</div>" : "";
    var ctl = "";
    var attrs = (f.disabled ? " disabled" : "") + (f.autofocus ? " autofocus" : "") + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : "");
    switch (f.type) {
      case "textarea":
        ctl = '<textarea class="ts-textarea" id="' + id + '" name="' + f.name + '" rows="' + (f.rows || 3) + '"' + attrs + ">" + esc(v == null ? "" : v) + "</textarea>";
        break;
      case "select":
        ctl =
          '<select class="ts-select" id="' + id + '" name="' + f.name + '"' + attrs + ">" +
          (f.options || []).map(function (o) {
            var ov = typeof o === "object" ? o.value : o;
            var ol = typeof o === "object" ? o.label : o;
            return '<option value="' + esc(ov) + '"' + (String(ov) === String(v) ? " selected" : "") + (o && o.disabled ? " disabled" : "") + ">" + esc(ol) + "</option>";
          }).join("") + "</select>";
        break;
      case "checkbox":
        return '<div class="ts-field ct-f" data-field="' + f.name + '"><label class="ct-check"><input type="checkbox" name="' + f.name + '" id="' + id + '"' + (v ? " checked" : "") + attrs + "> <span>" + esc(f.label) + req + "</span></label>" + hint + '<div class="ts-error" data-err="' + f.name + '"></div></div>';
      case "toggle":
        return '<div class="ts-field ct-f ct-f-toggle" data-field="' + f.name + '"><span>' + esc(f.label) + "</span>" + CT.switchEl(f.name, !!v, attrs, f.label).toString() + hint + '<div class="ts-error" data-err="' + f.name + '"></div></div>';
      case "radio":
        ctl = '<div class="ct-radios">' + (f.options || []).map(function (o, i) {
          return '<label class="ct-check"><input type="radio" name="' + f.name + '" value="' + esc(o.value) + '"' + (String(o.value) === String(v) ? " checked" : "") + (f.disabled ? " disabled" : "") + "> <span>" + esc(o.label) + "</span></label>";
        }).join("") + "</div>";
        break;
      case "multi":
        ctl = '<div class="ct-multi">' + (f.options || []).map(function (o) {
          var on = (v || []).indexOf(o.value) !== -1;
          return '<label class="ct-check"><input type="checkbox" name="' + f.name + '" value="' + esc(o.value) + '"' + (on ? " checked" : "") + "> <span>" + esc(o.label) + "</span></label>";
        }).join("") + "</div>";
        break;
      case "info":
        return '<div class="ts-field ct-f ct-info" data-field="' + (f.name || "") + '">' + (f.html instanceof Object ? f.html.toString() : esc(f.html || "")) + "</div>";
      case "color":
        ctl = '<input type="color" class="ct-color" id="' + id + '" name="' + f.name + '" value="' + esc(v || "#2D6CF6") + '">';
        break;
      case "file":
        ctl = '<input type="file" class="ts-input" id="' + id + '" name="' + f.name + '"' + (f.accept ? ' accept="' + esc(f.accept) + '"' : "") + ">";
        break;
      default:
        ctl =
          '<input class="ts-input" id="' + id + '" name="' + f.name + '" type="' + (f.type || "text") + '" value="' + esc(v == null ? "" : v) + '"' +
          (f.min != null ? ' min="' + f.min + '"' : "") + (f.max != null ? ' max="' + f.max + '"' : "") + (f.step != null ? ' step="' + f.step + '"' : "") + (f.maxlength ? ' maxlength="' + f.maxlength + '"' : "") +
          attrs + (f.inputmode ? ' inputmode="' + f.inputmode + '"' : "") + ' autocomplete="off">';
    }
    return '<div class="ts-field ct-f' + (f.half ? " ct-half" : "") + '" data-field="' + f.name + '">' + lab + ctl + hint + '<div class="ts-error" data-err="' + f.name + '"></div></div>';
  }

  /**
   * CT.form({title, size, intro, fields, values, submitLabel, cancelLabel, danger, onSubmit(vals, handle), onOpen, extra})
   * Field: {name,label,type,value,options,required,hint,placeholder,min,max,step,rows,half,show(vals),validate(v,vals)->msg}
   * Types: text number email date time datetime-local select textarea checkbox toggle radio multi info color password tel file
   * onSubmit returns true (close), false/undefined (keep open), string (banner error) or {field: message}.
   */
  CT.form = function (o) {
    var fields = o.fields || [];
    var vals0 = o.values || {};
    var body = document.createElement("div");
    body.className = "ct-form";
    body.innerHTML =
      (o.intro ? '<p class="ct-form-intro">' + (o.intro instanceof Object ? o.intro.toString() : esc(o.intro)) + "</p>" : "") +
      '<div class="ct-form-grid">' + fields.map(function (f) { return fieldHtml(f, vals0); }).join("") + "</div>" +
      '<div class="ts-error ct-form-err" data-err="_form" role="alert"></div>' + (o.extra ? o.extra.toString() : "");
    function read() {
      var out = {};
      fields.forEach(function (f) {
        if (f.type === "info") return;
        var wrap = body.querySelector('[data-field="' + f.name + '"]');
        if (wrap && wrap.hidden) return;
        if (f.type === "multi") {
          out[f.name] = TS.$$('input[name="' + f.name + '"]:checked', body).map(function (x) { return x.value; });
        } else if (f.type === "radio") {
          var r = body.querySelector('input[name="' + f.name + '"]:checked');
          out[f.name] = r ? r.value : "";
        } else if (f.type === "checkbox" || f.type === "toggle") {
          var c = body.querySelector('input[name="' + f.name + '"]');
          out[f.name] = !!(c && c.checked);
        } else if (f.type === "file") {
          var fi = body.querySelector('input[name="' + f.name + '"]');
          out[f.name] = fi && fi.files && fi.files[0] ? fi.files[0] : null;
        } else {
          var el = body.querySelector('[name="' + f.name + '"]');
          out[f.name] = el ? el.value : "";
          if (f.type === "number" && out[f.name] !== "") out[f.name] = Number(out[f.name]);
          if (typeof out[f.name] === "string" && f.type !== "password" && f.type !== "textarea") out[f.name] = out[f.name].trim();
        }
      });
      return out;
    }
    function applyShow() {
      var v = read();
      var raw = {};
      fields.forEach(function (f) {
        if (f.show) {
          var wrap = body.querySelector('[data-field="' + f.name + '"]');
          if (wrap) wrap.hidden = !f.show(Object.assign({}, vals0, v, raw));
        }
      });
    }
    body.addEventListener("input", applyShow);
    body.addEventListener("change", function () {
      applyShow();
      if (o.onChange) o.onChange(read(), handle);
    });
    function showErrors(errs) {
      TS.$$("[data-err]", body).forEach(function (e) { e.textContent = ""; });
      var first = null;
      Object.keys(errs).forEach(function (k) {
        var e = body.querySelector('[data-err="' + k + '"]');
        if (e) e.textContent = errs[k];
        if (!first && k !== "_form") first = body.querySelector('[name="' + k + '"]');
      });
      if (first) first.focus();
    }
    function validate(v) {
      var errs = {};
      fields.forEach(function (f) {
        if (f.type === "info" || !(f.name in v)) return;
        var val = v[f.name];
        var empty = val === "" || val == null || (Array.isArray(val) && !val.length);
        if (f.required && empty && f.type !== "checkbox" && f.type !== "toggle") errs[f.name] = (f.label || f.name) + " is required.";
        else if (!empty && f.type === "number") {
          if (isNaN(val)) errs[f.name] = "Enter a number.";
          else if (f.min != null && val < f.min) errs[f.name] = "Must be at least " + f.min + ".";
          else if (f.max != null && val > f.max) errs[f.name] = "Must be at most " + f.max + ".";
        } else if (!empty && f.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)) errs[f.name] = "Enter a valid email address.";
        else if (!empty && f.type === "time" && !/^\d{2}:\d{2}$/.test(val)) errs[f.name] = "Enter a valid time.";
        if (!errs[f.name] && f.validate && !(empty && !f.required)) {
          var m = f.validate(val, v);
          if (m) errs[f.name] = m;
        }
      });
      return errs;
    }
    var handle = CT.layer({
      title: o.title,
      size: o.size || "md",
      cls: o.cls,
      body: body,
      closeOnBackdrop: o.closeOnBackdrop,
      actions: [
        { label: o.cancelLabel || "Cancel", id: "cancel", onClick: function () { if (o.onCancel) o.onCancel(); } },
        {
          label: o.submitLabel || "Save",
          id: "submit",
          primary: !o.danger,
          danger: !!o.danger,
          onClick: function (hd) {
            var v = read();
            var errs = validate(v);
            if (Object.keys(errs).length) {
              showErrors(errs);
              return false;
            }
            var r = o.onSubmit ? o.onSubmit(v, hd) : true;
            if (r && typeof r.then === "function") return false;
            if (r === true) return true;
            if (typeof r === "string") {
              showErrors({ _form: r });
              return false;
            }
            if (r && typeof r === "object") {
              showErrors(r);
              return false;
            }
            return false;
          },
        },
      ],
      onOpen: function (hd) {
        applyShow();
        if (o.onOpen) o.onOpen(hd, body, read);
      },
      onClose: o.onClose,
    });
    handle.read = read;
    handle.setError = function (m) { showErrors({ _form: m }); };
    return handle;
  };

  /* ---------------- camera simulator (selfie / photo) ---------------- */
  CT.camera = function (o) {
    var user = o.user || null;
    var body = document.createElement("div");
    body.innerHTML =
      '<div class="ct-cam"><div class="ct-cam-view' + (o.selfie ? " is-selfie" : "") + '">' +
      '<svg viewBox="0 0 200 150" width="100%" aria-hidden="true"><defs><linearGradient id="cg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#3b4a63"/><stop offset="1" stop-color="#1c2535"/></linearGradient></defs><rect width="200" height="150" fill="url(#cg)"/>' +
      (o.selfie ? '<circle cx="100" cy="62" r="26" fill="#cfd8e6"/><path d="M48 150c4-34 28-48 52-48s48 14 52 48z" fill="#b6c3d6"/>' : '<path d="M0 110l40-40 30 30 40-50 90 60v40H0z" fill="#51627f"/><circle cx="150" cy="35" r="12" fill="#d7e3f7"/>') +
      '<rect x="4" y="4" width="192" height="142" fill="none" stroke="#fff" stroke-opacity=".5" stroke-dasharray="6 6"/></svg>' +
      '<div class="ct-cam-live">LIVE</div></div><p class="ct-hint ct-cam-hint">' + esc(o.hint || "Simulated camera: nothing leaves this page.") + "</p></div>";
    var shot = null;
    CT.layer({
      title: o.title || "Take a photo",
      size: "sm",
      body: body,
      actions: [
        { label: "Cancel", id: "cancel" },
        {
          label: o.captureLabel || "Capture",
          id: "capture",
          primary: true,
          onClick: function (hd) {
            if (!shot) {
              var stamp = D.fmt(TS.clock.iso(), "MMM D, h:mm A");
              var svg =
                '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><rect width="200" height="150" fill="#2b3a55"/>' +
                (o.selfie ? '<circle cx="100" cy="62" r="26" fill="#e3c9b5"/><path d="M48 150c4-34 28-48 52-48s48 14 52 48z" fill="#4c6fa8"/>' : '<path d="M0 110l40-40 30 30 40-50 90 60v40H0z" fill="#51627f"/><circle cx="150" cy="35" r="12" fill="#d7e3f7"/>') +
                '<rect y="128" width="200" height="22" fill="#000" fill-opacity=".55"/><text x="6" y="143" font-size="9" fill="#fff" font-family="sans-serif">' + esc((user ? user.name + " \u00b7 " : "") + stamp) + "</text></svg>";
              shot = "data:image/svg+xml;utf8," + encodeURIComponent(svg);
              body.querySelector(".ct-cam-view").innerHTML = '<img alt="Captured photo" src="' + shot + '" width="100%">';
              body.querySelector(".ct-cam-hint").textContent = "Photo captured. Use it, or cancel to discard.";
              var btn = hd.el.querySelector('[data-modal-action="capture"]');
              if (btn) btn.textContent = o.useLabel || "Use photo";
              return false;
            }
            o.onCapture(shot);
            return true;
          },
        },
      ],
    });
  };

  /* ---------------- downloads, zip ---------------- */
  CT.downloadBlob = function (filename, blob, text) {
    try {
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 0);
    } catch (e) {
      /* download unavailable */
    }
    TS.lastDownload = { filename: filename, size: blob.size, text: text || "" };
  };
  var crcTable = null;
  function crc32(bytes) {
    if (!crcTable) {
      crcTable = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        crcTable[n] = c >>> 0;
      }
    }
    var crc = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }
  /** Store-only zip: files = [{name, text}] -> Blob */
  CT.zip = function (files) {
    var enc = new TextEncoder();
    var parts = [];
    var central = [];
    var offset = 0;
    function u16(v) { return [v & 255, (v >> 8) & 255]; }
    function u32(v) { return [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255]; }
    files.forEach(function (f) {
      var name = enc.encode(f.name);
      var data = enc.encode(f.text);
      var crc = crc32(data);
      var local = [0x50, 0x4b, 3, 4].concat(u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
      parts.push(new Uint8Array(local), name, data);
      central.push({ name: name, crc: crc, size: data.length, offset: offset });
      offset += local.length + name.length + data.length;
    });
    var cdStart = offset;
    central.forEach(function (c) {
      var rec = [0x50, 0x4b, 1, 2].concat(u16(20), u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(c.crc), u32(c.size), u32(c.size), u16(c.name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(c.offset));
      parts.push(new Uint8Array(rec), c.name);
      offset += rec.length + c.name.length;
    });
    var end = [0x50, 0x4b, 5, 6].concat(u16(0), u16(0), u16(central.length), u16(central.length), u32(offset - cdStart), u32(cdStart), u16(0));
    parts.push(new Uint8Array(end));
    return new Blob(parts, { type: "application/zip" });
  };

  /** SpreadsheetML (opens in Excel as a workbook). rows: array of arrays. */
  CT.sheetXml = function (sheetName, headers, rows) {
    function cell(v) {
      var isNum = typeof v === "number" && isFinite(v);
      return '<Cell><Data ss:Type="' + (isNum ? "Number" : "String") + '">' + esc(v == null ? "" : v) + "</Data></Cell>";
    }
    var all = [headers].concat(rows);
    return (
      '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="' + esc(sheetName.slice(0, 30)) + '"><Table>' +
      all.map(function (r) { return "<Row>" + r.map(cell).join("") + "</Row>"; }).join("") +
      "</Table></Worksheet></Workbook>"
    );
  };

  /** Delegated, re-render-safe event binding on a container that is replaced wholesale. */
  CT.bindOnce = function (el, key, fn) {
    if (el.__ctBound && el.__ctBound[key]) return;
    el.__ctBound = el.__ctBound || {};
    el.__ctBound[key] = true;
    fn();
  };
  CT.debounce = function (fn, ms) {
    var t = null;
    return function () {
      var a = arguments;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(null, a); }, ms || 120);
    };
  };
  CT.csvDownload = function (name, headers, rows) {
    TS.download(name, TS.csv(rows, headers), "text/csv;charset=utf-8");
  };
  CT.copy = function (text, msg) {
    TS.ui.copy(text);
    CT.toast(msg || "Copied to clipboard");
  };
})(window);
