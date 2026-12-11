/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: UI building blocks (forms, combos, grids with per-column search, panels, tabs, filters).
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;
  const U = (T.ui = {});

  T.dlPdf = (filename, bytes) => TS.download(filename, bytes, "application/pdf");

  /* ---------- small builders ---------- */
  const attrs = (a) =>
    a
      ? Object.keys(a)
          .filter((k) => a[k] !== false && a[k] != null)
          .map((k) => " " + k + (a[k] === true ? "" : '="' + TS.esc(a[k]) + '"'))
          .join("")
      : "";
  U.attrs = attrs;
  const raw = TS.raw;
  const esc = TS.esc;

  U.ib = (icon, title, act, a, cls) => raw('<button type="button" class="t-ib ' + (cls || "") + '" title="' + esc(title) + '" aria-label="' + esc(title) + '" data-act="' + esc(act) + '"' + attrs(a) + ">" + T.icon(icon, 16).s + "</button>");
  U.btn = (label, act, o) => {
    o = o || {};
    return raw('<button type="button" class="t-btn' + (o.primary ? " t-btn-primary" : "") + (o.danger ? " t-btn-danger" : "") + (o.sec ? " t-btn-sec" : "") + (o.cls ? " " + o.cls : "") + '" data-act="' + esc(act) + '"' + attrs(o.a) + (o.disabled ? " disabled" : "") + (o.title ? ' title="' + esc(o.title) + '"' : "") + ">" + (o.icon ? T.icon(o.icon, 15).s + " " : "") + esc(label) + "</button>");
  };
  U.link = (label, act, a) => raw('<button type="button" class="t-link" data-act="' + esc(act) + '"' + attrs(a) + ">" + esc(label) + "</button>");

  U.in = (name, value, o) => {
    o = o || {};
    return raw('<input class="t-in ' + (o.cls || "") + '" type="' + (o.type || "text") + '" name="' + esc(name) + '" value="' + esc(value == null ? "" : value) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : "") + (o.id ? ' id="' + esc(o.id) + '"' : "") + (o.disabled ? " disabled" : "") + (o.readonly ? " readonly" : "") + (o.maxlength ? ' maxlength="' + o.maxlength + '"' : "") + (o.min != null ? ' min="' + o.min + '"' : "") + (o.max != null ? ' max="' + o.max + '"' : "") + (o.step ? ' step="' + o.step + '"' : "") + attrs(o.a) + (o.label ? ' aria-label="' + esc(o.label) + '"' : "") + " />");
  };
  U.ta = (name, value, o) => {
    o = o || {};
    return raw('<textarea class="t-in t-ta ' + (o.cls || "") + '" name="' + esc(name) + '" rows="' + (o.rows || 3) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : "") + (o.disabled ? " disabled" : "") + attrs(o.a) + ">" + esc(value == null ? "" : value) + "</textarea>");
  };
  U.sel = (name, options, value, o) => {
    o = o || {};
    return raw('<select class="t-in t-sel ' + (o.cls || "") + '" name="' + esc(name) + '"' + (o.disabled ? " disabled" : "") + (o.multiple ? " multiple" : "") + attrs(o.a) + (o.label ? ' aria-label="' + esc(o.label) + '"' : "") + ">" + TS.ui.options(options, value).s + "</select>");
  };
  U.chk = (name, checked, label, o) => {
    o = o || {};
    return raw('<label class="t-chk ' + (o.cls || "") + '"><input type="checkbox" name="' + esc(name) + '"' + (o.value != null ? ' value="' + esc(o.value) + '"' : "") + (checked ? " checked" : "") + (o.disabled ? " disabled" : "") + attrs(o.a) + " /><span>" + esc(label || "") + "</span></label>");
  };
  U.radio = (name, value, checked, label, o) => raw('<label class="t-chk"><input type="radio" name="' + esc(name) + '" value="' + esc(value) + '"' + (checked ? " checked" : "") + attrs(o && o.a) + " /><span>" + esc(label) + "</span></label>");
  /** Fluent toggle. Locked toggles show a lock and the plan tooltip. */
  U.tog = (name, on, o) => {
    o = o || {};
    const locked = o.feature && !T.has(o.feature);
    return raw('<label class="t-tog' + (locked ? " is-locked" : "") + '"' + (locked ? ' title="' + esc(T.lockTip(o.feature)) + '"' : "") + '><input type="checkbox" role="switch" name="' + esc(name) + '"' + (on && !locked ? " checked" : "") + (o.disabled || locked ? " disabled" : "") + attrs(o.a) + ' /><span class="t-tg" aria-hidden="true"></span><span class="t-tg-l">' + (o.label ? esc(o.label) : on && !locked ? "On" : "Off") + "</span>" + (locked ? T.icon("lock", 13).s : "") + "</label>");
  };
  /** Labelled field. o: {req, hint, err, cls} */
  U.fld = (label, control, o) => {
    o = o || {};
    return raw('<div class="t-fld ' + (o.cls || "") + '"><label class="t-lbl">' + esc(label) + (o.req ? '<span class="t-req" aria-hidden="true"> *</span>' : "") + (o.info ? ' <span class="t-info" title="' + esc(o.info) + '">' + T.icon("info", 13).s + "</span>" : "") + "</label>" + (control == null ? "" : control instanceof Object && control.s != null ? control.s : esc(control)) + (o.hint ? '<div class="t-hint">' + esc(o.hint) + "</div>" : "") + '<div class="t-err" data-err="' + esc(o.err || "") + '"></div></div>');
  };
  U.cols = (n, items) => raw('<div class="t-cols t-cols-' + n + '">' + items.map((x) => (x && x.s != null ? x.s : esc(x))).join("") + "</div>");
  U.sec = (title, body) => raw('<div class="t-sec"><h3 class="t-sec-t">' + esc(title) + "</h3>" + (body && body.s != null ? body.s : esc(body)) + "</div>");
  U.empty = (msg, sub) => raw('<div class="t-empty"><div class="t-empty-t">' + esc(msg || "No Data Available") + "</div>" + (sub ? '<div class="t-empty-s">' + esc(sub) + "</div>" : "") + "</div>");
  U.note = (msg, tone) => raw('<div class="t-note t-note-' + (tone || "info") + '">' + (typeof msg === "string" ? esc(msg) : msg.s) + "</div>");
  U.chip = (label, tone) => raw('<span class="t-chip t-chip-' + (tone || "gray") + '">' + esc(label) + "</span>");
  U.pct = (v, level) => raw('<div class="t-bar t-bar-' + (level || "ok") + '" title="' + Math.round(v * 100) + '%"><span style="width:' + Math.min(100, Math.round(v * 100)) + '%"></span></div>');

  /** Mark field errors inside a container: errs = {name: message} */
  U.showErrors = (root, errs) => {
    TS.$$(".t-err", root).forEach((e) => (e.textContent = ""));
    TS.$$(".is-bad", root).forEach((e) => e.classList.remove("is-bad"));
    let first = null;
    Object.keys(errs || {}).forEach((k) => {
      const el = root.querySelector('[name="' + k + '"]');
      const box = root.querySelector('.t-err[data-err="' + k + '"]');
      if (el) {
        el.classList.add("is-bad");
        const cb = el.closest(".t-combo-wrap");
        if (cb) cb.classList.add("is-bad");
        if (!first) first = el;
      }
      if (box) box.textContent = errs[k];
      else if (el && el.parentElement) {
        const d = document.createElement("div");
        d.className = "t-err";
        d.textContent = errs[k];
        el.parentElement.appendChild(d);
      }
    });
    if (first && first.type !== "hidden") first.focus();
    return !Object.keys(errs || {}).length;
  };

  /* ---------- combo (searchable single select) and multi select ---------- */
  const comboReg = {};
  let comboN = 0;
  U.combo = (name, items, value, o) => {
    o = o || {};
    const id = "cb" + ++comboN;
    comboReg[id] = { items, o };
    const cur = items.find((i) => String(i.id) === String(value));
    return raw('<span class="t-combo-wrap"><button type="button" class="t-combo' + (cur ? "" : " is-empty") + '" data-act="combo" data-cid="' + id + '"' + (o.disabled ? " disabled" : "") + (o.title ? ' title="' + esc(o.title) + '"' : "") + ">" + '<span class="t-combo-l">' + esc(cur ? cur.label : o.ph || "Select") + "</span>" + T.icon("chevd", 13).s + '</button><input type="hidden" name="' + esc(name) + '" value="' + esc(value == null ? "" : value) + '"' + attrs(o.a) + " /></span>");
  };
  T.act("combo", (el) => {
    const reg = comboReg[el.getAttribute("data-cid")];
    if (!reg) return;
    const hid = el.parentElement.querySelector("input");
    const items = typeof reg.items === "function" ? reg.items() : reg.items;
    TS.ui.picker(el, {
      items,
      selected: [hid.value],
      placeholder: reg.o.searchPh || "Search",
      width: reg.o.width || Math.max(240, el.offsetWidth),
      onPick: (id, it) => {
        hid.value = id;
        el.firstChild.textContent = it.label;
        el.classList.toggle("is-empty", !id);
        hid.dispatchEvent(new Event("change", { bubbles: true }));
      },
    });
  });
  U.multi = (name, items, values, o) => {
    o = o || {};
    const id = "cb" + ++comboN;
    comboReg[id] = { items, o };
    const vs = (values || []).map(String);
    const label = vs.length === 0 ? o.ph || "Select" : vs.length === items.length && items.length > 1 ? "All selected" : vs.length <= 2 ? items.filter((i) => vs.includes(String(i.id))).map((i) => i.label).join(", ") : vs.length + " selected";
    return raw('<span class="t-combo-wrap"><button type="button" class="t-combo' + (vs.length ? "" : " is-empty") + '" data-act="multi" data-cid="' + id + '"' + (o.disabled ? " disabled" : "") + '><span class="t-combo-l">' + esc(label) + "</span>" + T.icon("chevd", 13).s + '</button><input type="hidden" name="' + esc(name) + '" value="' + esc(vs.join(",")) + '"' + attrs(o.a) + " /></span>");
  };
  T.act("multi", (el) => {
    const reg = comboReg[el.getAttribute("data-cid")];
    if (!reg) return;
    const hid = el.parentElement.querySelector("input");
    const items = typeof reg.items === "function" ? reg.items() : reg.items;
    TS.ui.picker(el, {
      items,
      multi: true,
      selected: hid.value ? hid.value.split(",") : [],
      width: Math.max(260, el.offsetWidth),
      onChange: (ids) => {
        hid.value = ids.join(",");
        const sel = items.filter((i) => ids.includes(String(i.id)));
        el.firstChild.textContent = !ids.length ? reg.o.ph || "Select" : ids.length === items.length && items.length > 1 ? "All selected" : ids.length <= 2 ? sel.map((i) => i.label).join(", ") : ids.length + " selected";
        el.classList.toggle("is-empty", !ids.length);
        hid.dispatchEvent(new Event("change", { bubbles: true }));
      },
    });
  });
  U.csvVal = (v) => (v ? String(v).split(",").filter(Boolean) : []);

  /* ---------- date field (typed in the configured format, or picked) ---------- */
  U.date = (name, iso, o) => {
    o = o || {};
    return raw('<span class="t-datef"><input class="t-in" type="text" name="' + esc(name) + '" value="' + esc(iso ? T.fd(iso) : "") + '" placeholder="' + esc(T.dateFormat().toLowerCase()) + '"' + (o.disabled ? " disabled" : "") + attrs(o.a) + ' /><button type="button" class="t-ib" data-act="pick-date" aria-label="Pick date"' + (o.disabled ? " disabled" : "") + (o.min ? ' data-min="' + esc(o.min) + '"' : "") + (o.max ? ' data-max="' + esc(o.max) + '"' : "") + ">" + T.icon("calendar", 15).s + "</button></span>");
  };
  T.act("pick-date", (el) => {
    const inp = el.parentElement.querySelector("input");
    TS.ui.datePicker(el, {
      value: T.pd(inp.value) || T.today(),
      weekStart: T.weekStartDay(),
      min: el.getAttribute("data-min") || undefined,
      max: el.getAttribute("data-max") || undefined,
      onPick: (d) => {
        inp.value = T.fd(d);
        inp.dispatchEvent(new Event("change", { bubbles: true }));
      },
    });
  });
  /** Read a date field from a values object. Returns {iso, bad}. */
  U.dv = (v) => {
    const s = String(v == null ? "" : v).trim();
    if (!s) return { iso: "", bad: false };
    const iso = T.pd(s);
    return { iso: iso || "", bad: !iso };
  };

  /* ---------- modal and panel ---------- */
  U.modal = (o) => TS.ui.modal(Object.assign({}, o, { cls: "t-mod " + (o.cls || "") }));
  U.panel = (o) => TS.ui.modal(Object.assign({ size: "md" }, o, { cls: "t-panel t-panel-" + (o.size || "md") + " " + (o.cls || "") }));
  U.confirm = (o) => TS.ui.confirm(o);
  U.alertBox = (title, message) => U.modal({ title, size: "sm", body: T.h`<p class="ts-confirm-msg">${message}</p>`, actions: [{ label: "Close", primary: true }] });
  /** Wizard-style steps strip. */
  U.steps = (list, cur) => raw('<ol class="t-steps">' + list.map((s, i) => '<li class="' + (i === cur ? "is-cur" : i < cur ? "is-done" : "") + '"><span>' + (i < cur ? "\u2713" : i + 1) + "</span>" + esc(s) + "</li>").join("") + "</ol>");

  /* ---------- tabs ---------- */
  U.tabs = (list, active, act, o) => raw('<div class="t-tabs ' + ((o && o.cls) || "") + '" role="tablist">' + list.map((t) => '<button type="button" role="tab" class="t-tab' + (t.id === active ? " is-on" : "") + '" aria-selected="' + (t.id === active ? "true" : "false") + '" data-act="' + esc(act) + '" data-id="' + esc(t.id) + '">' + esc(t.label) + (t.count != null ? ' <span class="t-tab-n">' + esc(t.count) + "</span>" : "") + "</button>").join("") + "</div>");
  U.pageHead = (title, o) => {
    o = o || {};
    return raw('<div class="t-ph"><div><h1 class="t-h1">' + esc(title) + "</h1>" + (o.crumbs ? '<div class="t-crumbs">' + esc(o.crumbs) + "</div>" : "") + (o.sub ? '<div class="t-sub">' + esc(o.sub) + "</div>" : "") + '</div><div class="t-ph-act">' + (o.actions ? (o.actions.s != null ? o.actions.s : o.actions.map((a) => a.s).join("")) : "") + "</div></div>");
  };

  /* ---------- data grid with per-column search, sort, paging, selection ---------- */
  const gridReg = {};
  const gst = (id) => (T.dtState[id] = T.dtState[id] || { sort: { k: null, dir: "asc" }, q: {}, page: 0, size: 10, sel: {} });
  U.gridState = gst;
  U.gridSelected = (id) => Object.keys(gst(id).sel).filter((k) => gst(id).sel[k]);
  U.gridRows = (id) => {
    const cfg = gridReg[id];
    if (!cfg) return [];
    const st = gst(id);
    let rows = cfg.rows.slice();
    Object.keys(st.q).forEach((k) => {
      const q = String(st.q[k] || "").trim().toLowerCase();
      if (!q) return;
      const col = cfg.cols.find((c) => c.k === k);
      if (col) rows = rows.filter((r) => String(col.get(r) == null ? "" : col.get(r)).toLowerCase().indexOf(q) !== -1);
    });
    if (st.sort.k) {
      const col = cfg.cols.find((c) => c.k === st.sort.k);
      if (col) {
        const dir = st.sort.dir === "asc" ? 1 : -1;
        rows.sort((a, b) => {
          const x = col.sortVal ? col.sortVal(a) : col.get(a);
          const y = col.sortVal ? col.sortVal(b) : col.get(b);
          return (typeof x === "number" && typeof y === "number" ? x - y : String(x == null ? "" : x).localeCompare(String(y == null ? "" : y), undefined, { numeric: true })) * dir;
        });
      }
    }
    return rows;
  };
  const gridBody = (id) => {
    const cfg = gridReg[id];
    const st = gst(id);
    const all = U.gridRows(id);
    const pages = Math.max(1, Math.ceil(all.length / st.size));
    if (st.page >= pages) st.page = pages - 1;
    const rows = all.slice(st.page * st.size, st.page * st.size + st.size);
    const span = cfg.cols.length + (cfg.sel ? 1 : 0) + (cfg.actions ? 1 : 0);
    const tbody = rows.length
      ? rows
          .map((r) => {
            const rid = cfg.rowId ? cfg.rowId(r) : "";
            return (
              '<tr data-rid="' + esc(rid) + '"' + (cfg.rowAct ? ' class="is-click" data-act="' + esc(cfg.rowAct) + '" data-id="' + esc(rid) + '"' : "") + (cfg.rowCls ? ' data-cls="' + esc(cfg.rowCls(r)) + '"' : "") + ">" +
              (cfg.sel ? '<td class="t-td-sel"><input type="checkbox" data-change="grid-sel" data-grid="' + esc(id) + '" data-rid="' + esc(rid) + '" aria-label="Select row"' + (st.sel[rid] ? " checked" : "") + " /></td>" : "") +
              cfg.cols.map((c) => '<td class="' + (c.align ? "t-" + c.align : "") + (c.cls ? " " + c.cls : "") + '">' + (c.html ? (c.html(r) == null ? "" : c.html(r).s != null ? c.html(r).s : esc(c.html(r))) : esc(c.get(r) == null ? "" : c.get(r))) + "</td>").join("") +
              (cfg.actions ? '<td class="t-td-act">' + cfg.actions(r).s + "</td>" : "") +
              "</tr>" +
              (cfg.detail && cfg.isOpen && cfg.isOpen(r) ? '<tr class="t-exp-r"><td colspan="' + span + '">' + cfg.detail(r).s + "</td></tr>" : "")
            );
          })
          .join("")
      : '<tr><td colspan="' + span + '" class="t-td-empty">' + esc(cfg.empty || "No Data Available") + "</td></tr>";
    const from = all.length ? st.page * st.size + 1 : 0;
    const to = Math.min(all.length, (st.page + 1) * st.size);
    const pager =
      '<span class="t-pg-info">' + from + "-" + to + " of " + all.length + '</span><span class="t-pg-size"><label>Entries <select class="t-in t-sel t-sel-s" data-change="grid-size" data-grid="' + esc(id) + '" aria-label="Entries per page">' + [10, 25, 50, 100].map((n) => '<option value="' + n + '"' + (n === st.size ? " selected" : "") + ">" + n + "</option>").join("") + "</select></label></span>" +
      '<span class="t-pg-nav"><button type="button" class="t-ib" data-act="grid-page" data-grid="' + esc(id) + '" data-d="-1" aria-label="Previous page"' + (st.page <= 0 ? " disabled" : "") + ">" + T.icon("chevl", 14).s + "</button><span class=\"t-pg-n\">" + (st.page + 1) + " of " + pages + '</span><button type="button" class="t-ib" data-act="grid-page" data-grid="' + esc(id) + '" data-d="1" aria-label="Next page"' + (st.page >= pages - 1 ? " disabled" : "") + ">" + T.icon("chevr", 14).s + "</button></span>";
    return { tbody, pager, count: all.length };
  };
  /** U.grid({id, cols:[{k,label,get,html,align,w,nosort,nosearch,sortVal}], rows, rowId, sel, actions, rowAct, empty, foot}) */
  U.grid = (cfg) => {
    gridReg[cfg.id] = cfg;
    const st = gst(cfg.id);
    const b = gridBody(cfg.id);
    const head =
      "<tr>" +
      (cfg.sel ? '<th class="t-td-sel"><input type="checkbox" data-change="grid-sel-all" data-grid="' + esc(cfg.id) + '" aria-label="Select all rows" /></th>' : "") +
      cfg.cols
        .map(
          (c) =>
            '<th class="' + (c.align ? "t-" + c.align : "") + '"' + (c.w ? ' style="min-width:' + c.w + 'px"' : "") + ' aria-sort="' + (st.sort.k === c.k ? (st.sort.dir === "asc" ? "ascending" : "descending") : "none") + '">' +
            (c.nosort ? '<span class="t-th-l">' + esc(c.label) + "</span>" : '<button type="button" class="t-th-b" data-act="grid-sort" data-grid="' + esc(cfg.id) + '" data-k="' + esc(c.k) + '">' + esc(c.label) + (st.sort.k === c.k ? '<span class="t-sort">' + (st.sort.dir === "asc" ? "\u2191" : "\u2193") + "</span>" : '<span class="t-sort t-sort-off">\u2195</span>') + "</button>") +
            (c.nosearch || cfg.noSearch ? "" : '<input class="t-th-q" type="search" data-input="grid-q" data-grid="' + esc(cfg.id) + '" data-k="' + esc(c.k) + '" value="' + esc(st.q[c.k] || "") + '" placeholder="Search" aria-label="Search ' + esc(c.label) + '" />') +
            "</th>"
        )
        .join("") +
      (cfg.actions ? '<th class="t-td-act"><span class="t-th-l">Action</span></th>' : "") +
      "</tr>";
    return raw('<div class="t-grid" data-grid="' + esc(cfg.id) + '"><div class="t-gwrap"><table class="t-tbl"><thead>' + head + "</thead><tbody>" + b.tbody + '</tbody></table></div><div class="t-pager">' + b.pager + "</div></div>");
  };
  const refreshGrid = (id) => {
    const root = document.querySelector('.t-grid[data-grid="' + id + '"]');
    if (!root || !gridReg[id]) return;
    const b = gridBody(id);
    root.querySelector("tbody").innerHTML = b.tbody;
    root.querySelector(".t-pager").innerHTML = b.pager;
  };
  T.act("grid-sort", (el) => {
    const id = el.getAttribute("data-grid");
    const st = gst(id);
    const k = el.getAttribute("data-k");
    if (st.sort.k === k) st.sort.dir = st.sort.dir === "asc" ? "desc" : "asc";
    else st.sort = { k, dir: "asc" };
    T.render();
  });
  T.act("grid-q", (el) => {
    const id = el.getAttribute("data-grid");
    const st = gst(id);
    st.q[el.getAttribute("data-k")] = el.value;
    st.page = 0;
    refreshGrid(id);
  });
  T.act("grid-page", (el) => {
    const st = gst(el.getAttribute("data-grid"));
    st.page = Math.max(0, st.page + Number(el.getAttribute("data-d")));
    refreshGrid(el.getAttribute("data-grid"));
  });
  T.act("grid-size", (el) => {
    const st = gst(el.getAttribute("data-grid"));
    st.size = Number(el.value);
    st.page = 0;
    refreshGrid(el.getAttribute("data-grid"));
  });
  T.act("grid-sel", (el) => {
    gst(el.getAttribute("data-grid")).sel[el.getAttribute("data-rid")] = el.checked;
    document.dispatchEvent(new CustomEvent("t-sel", { detail: el.getAttribute("data-grid") }));
  });
  T.act("grid-sel-all", (el) => {
    const id = el.getAttribute("data-grid");
    const st = gst(id);
    const cfg = gridReg[id];
    U.gridRows(id).slice(st.page * st.size, st.page * st.size + st.size).forEach((r) => (st.sel[cfg.rowId(r)] = el.checked));
    refreshGrid(id);
    document.dispatchEvent(new CustomEvent("t-sel", { detail: id }));
  });
  /** Export the filtered grid (all pages) as xlsx / csv. */
  U.gridExport = (id, filename, kind) => {
    const cfg = gridReg[id];
    if (!cfg) return;
    const rows = [cfg.cols.map((c) => c.label)].concat(U.gridRows(id).map((r) => cfg.cols.map((c) => (c.exp ? c.exp(r) : c.get(r) == null ? "" : c.get(r)))));
    if (kind === "csv") T.dlCsv(filename + ".csv", rows);
    else if (kind === "pdf") U.gridExportPdf(filename, rows);
    else T.dlXlsx(filename + ".xlsx", rows, filename.slice(0, 30));
    if (kind !== "pdf") T.ok("Exported " + (rows.length - 1) + " row(s) to " + (kind === "csv" ? "CSV" : "Excel") + ".");
  };
  U.gridExportPdf = (filename, rows) => {
    const head = rows[0] || [];
    const data = rows.slice(1, 501);
    const bytes = T.pdf.table({
      title: filename,
      subtitle: data.length + " row(s)",
      landscape: head.length > 5,
      columns: head.map((label) => ({ label: String(label), w: 1 })),
      rows: data.map((r) => head.map((_, i) => (r[i] == null ? "" : String(r[i])))),
    });
    TS.download(filename + ".pdf", bytes, "application/pdf");
    T.ok("PDF downloaded.");
  };
  U.exportMenu = (anchor, id, filename) =>
    TS.ui.menu(anchor, [
      { label: "Export to Excel (.xlsx)", onClick: () => U.gridExport(id, filename, "xlsx") },
      { label: "Export to CSV", onClick: () => U.gridExport(id, filename, "csv") },
      { label: "Export to PDF", onClick: () => U.gridExport(id, filename, "pdf") },
      { label: "Print", onClick: () => window.print() },
    ]);
  T.act("grid-export", (el) => U.exportMenu(el, el.getAttribute("data-grid"), el.getAttribute("data-file")));

  /* ---------- Settings field spec renderer (declarative panels) ---------- */
  const getPath = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
  const setPath = (o, p, v) => {
    const ks = p.split(".");
    ks.slice(0, -1).forEach((k) => (o = o[k] = o[k] || {}));
    o[ks[ks.length - 1]] = v;
  };
  U.getPath = getPath;
  U.setPath = setPath;
  /** fields: [{path, type:'toggle'|'select'|'text'|'number'|'textarea'|'days'|'hint'|'heading', label, options, feature, info, show(settings), min, max, suffix}] */
  U.specForm = (fields, S) => {
    const out = fields.map((f) => {
      if (f.show && !f.show(S)) return "";
      if (f.type === "heading") return '<h3 class="t-sec-t">' + esc(f.label) + "</h3>";
      if (f.type === "hint") return '<div class="t-note t-note-info">' + esc(f.label) + "</div>";
      const v = getPath(S, f.path);
      const nm = f.path;
      const dis = f.feature && !T.has(f.feature);
      let ctl;
      if (f.type === "toggle") ctl = U.tog(nm, !!v, { feature: f.feature, a: f.react ? { "data-change": "spec-react" } : null }).s;
      else if (f.type === "select") ctl = U.sel(nm, typeof f.options === "function" ? f.options(S) : f.options, v, { disabled: dis, a: f.react ? { "data-change": "spec-react" } : null }).s;
      else if (f.type === "number") ctl = '<span class="t-numf">' + U.in(nm, v, { type: "number", min: f.min, max: f.max, step: f.step, disabled: dis }).s + (f.suffix ? '<span class="t-suffix">' + esc(f.suffix) + "</span>" : "") + "</span>";
      else if (f.type === "dur") ctl = U.in(nm, T.hm(v || 0, true), { disabled: dis, ph: "hh:mm" }).s;
      else if (f.type === "textarea") ctl = U.ta(nm, v, { rows: f.rows || 3 }).s;
      else if (f.type === "days") ctl = '<div class="t-days">' + [1, 2, 3, 4, 5, 6, 0].map((d) => U.chk(nm, (v || []).includes(d), T.DAYNAMES[d].slice(0, 3), { value: d, disabled: dis }).s).join("") + "</div>";
      else ctl = U.in(nm, v, { disabled: dis, ph: f.ph }).s;
      const lock = dis ? ' <span class="t-lockic" title="' + esc(T.lockTip(f.feature)) + '">' + T.icon("lock", 13).s + " " + esc(T.planFor(f.feature)) + "</span>" : "";
      return '<div class="t-spec' + (f.type === "toggle" ? " t-spec-tog" : "") + '"><div class="t-spec-l"><span>' + esc(f.label) + (f.info ? ' <span class="t-info" title="' + esc(f.info) + '">' + T.icon("info", 13).s + "</span>" : "") + lock + "</span>" + (f.hint ? '<small>' + esc(f.hint) + "</small>" : "") + '</div><div class="t-spec-c">' + ctl + "</div></div>";
    });
    return raw('<div class="t-specs">' + out.join("") + "</div>");
  };
  /** Apply the form values into the settings object per field spec. Returns {errors}. */
  U.specApply = (fields, S, vals, root) => {
    const errors = {};
    const next = [];
    fields.forEach((f) => {
      if (!f.path || f.type === "hint" || f.type === "heading") return;
      if (f.show && !f.show(S)) return;
      if (f.feature && !T.has(f.feature)) return;
      const raw0 = vals[f.path];
      let v = raw0;
      if (f.type === "toggle") v = !!raw0;
      else if (f.type === "number") {
        v = raw0 === "" || raw0 == null ? NaN : Number(raw0);
        if (isNaN(v) || (f.min != null && v < f.min) || (f.max != null && v > f.max)) errors[f.path] = "Enter a number" + (f.min != null ? " from " + f.min : "") + (f.max != null ? " to " + f.max : "") + ".";
      } else if (f.type === "dur") {
        v = T.parseDur(raw0);
        if (v == null) errors[f.path] = "Enter time as hh:mm.";
      } else if (f.type === "days") v = (Array.isArray(raw0) ? raw0 : []).map(Number);
      else if (f.type === "select" && f.num) v = Number(raw0);
      else if (f.type === "select" && f.bool) v = raw0 === "true";
      if (f.req && (v === "" || v == null)) errors[f.path] = "This field is required.";
      if (f.validate) {
        const m = f.validate(v, vals);
        if (m) errors[f.path] = m;
      }
      next.push([f.path, v]);
    });
    if (Object.keys(errors).length) {
      if (root) U.showErrors(root, errors);
      return { errors };
    }
    next.forEach((p) => setPath(S, p[0], p[1]));
    return { errors: null };
  };
  T.act("spec-react", () => {
    /* panels that react to a toggle re-render themselves through their own onChange hook */
    const h = U.specHook;
    if (h) h();
  });

  /* ---------- filter chips ---------- */
  U.chips = (list, clearAct) => raw('<div class="t-chips">' + list.map((c) => '<span class="t-chip-f">' + esc(c.label) + ': <b>' + esc(c.value) + '</b><button type="button" class="t-chip-x" data-act="' + esc(clearAct) + '" data-k="' + esc(c.k) + '" aria-label="Remove filter ' + esc(c.label) + '">\u00d7</button></span>').join("") + "</div>");

  /* ---------- plan lock badge for menu items ---------- */
  U.lock = (feature) => (T.has(feature) ? "" : raw('<span class="t-lockic" title="' + esc(T.lockTip(feature)) + '">' + T.icon("lock", 12).s + "</span>"));
  U.upgradePrompt = (feature) => {
    U.modal({
      title: "Upgrade required",
      size: "sm",
      body: T.h`<p>${T.lockTip(feature)}.</p><p class="t-muted">Plans: Standard, Plus, Premium and Enterprise. Use the plan switcher in the review bar or Help > License Validation to try another plan.</p>`,
      actions: [{ label: "Close" }, { label: "Compare plans", primary: true, onClick: () => T.showPlans() }],
    });
    return false;
  };

  /* ---------- date range quick helpers ---------- */
  U.rangeFor = (id) => {
    const today = T.today();
    const ws = T.weekStartOf(today);
    return (
      { thisWeek: [ws, D.addDays(ws, 6)], lastWeek: [D.addDays(ws, -7), D.addDays(ws, -1)], thisMonth: [D.monthStart(today), D.monthEnd(today)], lastMonth: [D.monthStart(D.addMonths(today, -1)), D.monthEnd(D.addMonths(today, -1))], last3: [D.monthStart(D.addMonths(today, -2)), D.monthEnd(today)], last6: [D.addDays(ws, -42), D.addDays(ws, 6)] }[id] || [today, today]
    );
  };
  U.userItems = (list, o) => (list || T.activeUsers()).map((u) => ({ id: u.id, label: u.name + (o && o.role ? " (" + u.role + ")" : ""), sub: u.email }));
  U.projectItems = (list) => (list || T.s().projects).map((p) => ({ id: p.id, label: T.cpLabel(p.id), sub: p.code }));
  U.clientItems = () => T.s().clients.map((c) => ({ id: c.id, label: c.name }));
  U.deptItems = () => T.s().departments.map((d) => ({ id: d.name, label: d.name }));
})();
