/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: Setup framework (generic list + editor), and the Time & Attendance rule sections: pay codes, supplemental codes,
 * pay classes, work rules, punch rounds, zones, overtimes, deviations, meal rules, attestations, holidays, edit reasons,
 * labor categories and pay cycles. Sections register themselves in ADP.setupSections so the Setup menu lists them. */
(function (root) {
  "use strict";
  var ADP = root.ADP;
  var D = TS.d;
  var E = ADP.eng;
  var A = ADP.act;
  var UI = ADP.ui;
  var h = UI.h;
  var raw = UI.raw;
  var V = ADP.V;
  var R = ADP.route;
  function S() { return ADP.st(); }
  function today() { return TS.clock.today(); }
  function esc(x) { return TS.esc(x); }

  var SEC = (ADP.setupSections = []);
  var SETUP = (ADP.setup = { defs: {} });
  var STATES = ["Federal", "California", "Colorado", "Nevada", "New York"];
  var DOWS = [[0, "Sunday"], [1, "Monday"], [2, "Tuesday"], [3, "Wednesday"], [4, "Thursday"], [5, "Friday"], [6, "Saturday"]];
  SETUP.STATES = STATES;
  SETUP.DOWS = DOWS;
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  SETUP.clone = clone;
  function slug(t) { return String(t || "").toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  SETUP.slug = slug;
  function opts(list) { return list.map(function (x) { return Array.isArray(x) ? { value: x[0], label: x[1] } : typeof x === "object" ? x : { value: x, label: x }; }); }
  SETUP.opts = opts;
  function codeOpts(filter) { return S().payCodes.filter(filter || function () { return true; }).map(function (c) { return { value: c.code, label: c.code + " " + c.name }; }); }
  SETUP.codeOpts = codeOpts;
  function nameOpts(list, blank) { var o = list.map(function (x) { return { value: x.id, label: x.name }; }); if (blank) o.unshift({ value: "", label: blank }); return o; }
  SETUP.nameOpts = nameOpts;

  /* ---------------- field renderers ---------------- */
  function numInput(n, v, o) { o = o || {}; return h`<input class="adp-in" type="number" step="${o.step || "any"}" name="${n}" value="${v == null || (typeof v === "number" && isNaN(v)) ? "" : v}" ${o.min != null ? raw('min="' + o.min + '"') : ""} />`; }
  SETUP.numInput = numInput;
  function rowHtml(f, r, i) {
    return h`<div class="adp-rowline" data-row>${f.cols.map(function (c, ci) {
      var nm = ci === 0 ? (f.err || f.n) + i : c.err ? c.err + i : "";
      var ctl = c.t === "sel" ? h`<select class="adp-sel" data-col="${c.n}" ${nm ? raw('name="' + nm + '"') : ""}>${UI.opts(opts(typeof c.opts === "function" ? c.opts() : c.opts), r[c.n])}</select>` : c.t === "chk" ? h`<input type="checkbox" data-col="${c.n}" ${r[c.n] ? raw("checked") : ""} />` : h`<input class="adp-in" data-col="${c.n}" ${c.t === "num" ? raw('type="number" step="any"') : raw('type="text"')} ${nm ? raw('name="' + nm + '"') : ""} value="${r[c.n] == null ? "" : r[c.n]}" />`;
      return h`<label class="adp-rc" style="${c.w ? "flex:0 0 " + c.w : "flex:1"}"><span class="adp-lbl">${c.l}</span>${ctl}</label>`;
    })}${UI.btn("Remove", "sf-delrow", { cls: "sm", title: "Remove row" })}</div>`;
  }
  function rowsField(f, list) {
    return h`<div class="wide adp-rows" data-rows="${f.n}"><div class="adp-rows-h"><b>${f.l}</b>${UI.btn("Add row", "sf-addrow", { cls: "sm", data: { rows: f.n } })}</div>${f.hint ? h`<p class="adp-hint">${f.hint}</p>` : ""}<div class="adp-rows-b">${list.map(function (r, i) { return rowHtml(f, r, i); })}</div></div>`;
  }
  function field(f, rec, isNew) {
    var v = f.get ? f.get(rec) : rec[f.n];
    var ro = f.ro && f.ro(isNew, rec);
    var wide = f.wide ? " wide" : "";
    if (f.html) return f.html(rec, isNew);
    if (f.t === "rows") return rowsField(f, f.get ? f.get(rec) : rec[f.n] || []);
    if (f.t === "multi") return h`<fieldset class="adp-fieldset wide"><legend>${f.l}</legend><div class="adp-multi">${opts(typeof f.opts === "function" ? f.opts() : f.opts).map(function (o) { return h`<label class="adp-chk"><input type="checkbox" data-multi="${f.n}" value="${o.value}" ${(v || []).map(String).indexOf(String(o.value)) !== -1 ? raw("checked") : ""} /> ${o.label}</label>`; })}</div>${f.hint ? h`<span class="adp-hint">${f.hint}</span>` : ""}</fieldset>`;
    if (f.t === "chk") return h`<div class="adp-field${wide}"><label class="adp-chk"><input type="checkbox" name="${f.n}" ${v ? raw("checked") : ""} ${ro ? raw("disabled") : ""} /> ${f.l}</label>${f.hint ? h`<span class="adp-hint">${f.hint}</span>` : ""}</div>`;
    var ctl;
    if (f.t === "sel") ctl = h`<select class="adp-sel" name="${f.n}" ${ro ? raw("disabled") : ""}>${UI.opts(opts(typeof f.opts === "function" ? f.opts(rec) : f.opts), v)}</select>`;
    else if (f.t === "area") ctl = UI.textarea(f.n, v, { rows: f.rows || 3, ph: f.ph });
    else if (f.t === "num") ctl = numInput(f.n, v, f);
    else if (f.t === "date") ctl = UI.input(f.n, v, { type: "date" });
    else ctl = UI.input(f.n, v, { ro: ro, ph: f.ph, max: f.max });
    return h`<div class="${wide.trim()}">${UI.field(f.l, ctl, "", f.hint)}</div>`;
  }
  SETUP.field = field;
  function readField(f, vals, body) {
    if (f.t === "multi") return TS.$$('[data-multi="' + f.n + '"]', body).filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
    if (f.t === "rows") return TS.$$('[data-rows="' + f.n + '"] [data-row]', body).map(function (rowEl) {
      var o = {};
      f.cols.forEach(function (c) { var el = rowEl.querySelector('[data-col="' + c.n + '"]'); o[c.n] = c.t === "chk" ? el.checked : c.t === "num" ? (el.value === "" ? NaN : parseFloat(el.value)) : c.cast === "int" ? parseInt(el.value, 10) : el.value.trim(); });
      return o;
    });
    var v = vals[f.n];
    if (f.t === "chk") return !!v;
    if (f.t === "num") return v === "" || v == null ? NaN : parseFloat(v);
    if (f.cast === "int") return parseInt(v, 10);
    if (typeof v === "string") return v.trim();
    return v;
  }
  SETUP.readField = readField;
  ADP.on("sf-addrow", function (el) {
    var ed = V.editor;
    if (!ed) return;
    var name = el.getAttribute("data-rows");
    var f = ed.fields.filter(function (x) { return x.n === name; })[0];
    var box = el.closest(".adp-rows").querySelector(".adp-rows-b");
    var i = box.querySelectorAll("[data-row]").length;
    box.insertAdjacentHTML("beforeend", rowHtml(f, f.blank ? f.blank() : {}, i).toString());
    var first = box.lastElementChild.querySelector("input,select");
    if (first) first.focus();
  });
  ADP.on("sf-delrow", function (el) {
    var rowEl = el.closest("[data-row]");
    var box = rowEl.parentNode;
    rowEl.remove();
    var f = V.editor && V.editor.fields.filter(function (x) { return x.n === box.parentNode.getAttribute("data-rows"); })[0];
    TS.$$("[data-row]", box).forEach(function (r, i) { var first = r.querySelector("[name]"); if (first && f) first.setAttribute("name", (f.err || f.n) + i); });
  });

  /* ---------------- generic CRUD sections ---------------- */
  function define(def) {
    SETUP.defs[def.id] = def;
    if (def.menu !== false) SEC.push({ id: def.id, label: def.label, group: def.group, cap: def.cap || "setup.manage" });
    R("/setup/" + def.id, { title: def.label, roles: ["Practitioner"], cap: def.cap || "setup.manage", crumb: ["Setup", def.group, def.label], help: def.help || ("Maintain " + def.label.toLowerCase() + ". Changes apply to timecard calculation immediately."), render: function () { return def.page ? def.page(def) : listPage(def); } });
  }
  SETUP.define = define;
  function rowsOf(def) { var s = S(); var list = s[def.coll].slice(); return def.filter ? list.filter(def.filter) : list; }
  function listPage(def) {
    var q = (V.setupQ && V.setupQ[def.id] || "").toLowerCase();
    var all = rowsOf(def);
    var key = def.key || "id";
    var list = all.filter(function (r) { return !q || JSON.stringify(def.cols.map(function (c) { return String(c.render ? c.render(r) : r[c.key]); })).toLowerCase().indexOf(q) !== -1; });
    var can = A.can(def.cap || "setup.manage");
    var cols = def.cols.concat([{ label: "", render: function (r) {
      return h`<span class="adp-rowacts">${UI.btn("Edit", "sf-edit", { cls: "sm", data: { sec: def.id, id: r[key] }, disabled: !can })}${def.copy ? h` ${UI.btn("Copy", "sf-copy", { cls: "sm", data: { sec: def.id, id: r[key] }, disabled: !can })}` : ""}${def.rowActs ? def.rowActs(r) : ""}${def.noDelete ? "" : h` ${UI.btn("Delete", "sf-del", { cls: "sm", data: { sec: def.id, id: r[key] }, disabled: !can })}`}</span>`;
    } }]);
    return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">${def.label}</h1>${UI.btn("Add " + def.single, "sf-add", { cls: "primary", icon: "plus", data: { sec: def.id }, disabled: !can, id: "btn-add-" + def.id })}${def.extraBtn ? def.extraBtn() : ""}</div><p class="adp-sub">${def.desc}</p>
      <div class="adp-filters"><label class="adp-field"><span class="adp-lbl">Filter</span><input class="adp-in" type="search" name="sq" value="${V.setupQ && V.setupQ[def.id] || ""}" data-fk="sq" data-enter="sf-filter" data-sec="${def.id}" placeholder="Type to filter, press Enter" /></label>${UI.btn("Apply filter", "sf-filter", { data: { sec: def.id } })}</div>
      ${UI.card("", UI.table(cols, list, { emptyTitle: "No " + def.label.toLowerCase() + " found", emptyText: q ? "Clear the filter to see all records." : "Choose Add " + def.single + " to create one.", cls: "adp-tbl-sm" }), h`<span class="adp-muted">${list.length} of ${all.length}</span>`)}</div>`;
  }
  ADP.on("sf-filter", function (el) {
    var sec = el.getAttribute("data-sec");
    var inp = TS.$('input[name="sq"]');
    V.setupQ = V.setupQ || {};
    V.setupQ[sec] = inp ? inp.value.trim() : "";
    ADP.render();
  });
  function openEditor(def, rec, isNew) {
    var fields = typeof def.fields === "function" ? def.fields(rec) : def.fields;
    V.editor = { def: def, fields: fields, rec: rec, isNew: isNew };
    UI.formModal({
      title: (isNew ? "Add " : "Edit ") + def.single, size: def.size || "lg", saveLabel: "Save",
      body: h`<div class="adp-form" id="sf-form">${fields.map(function (f) { return field(f, rec, isNew); })}${def.after ? def.after(rec, isNew) : ""}</div>`,
      onOpen: function (m) { if (def.onOpen) def.onOpen(m, rec, isNew); },
      save: function (vals, m) {
        var out = isNew ? clone(rec) : clone(rec);
        fields.forEach(function (f) { if (f.n && !f.html) out[f.n] = readField(f, vals, m.body); });
        if (def.build) def.build(out, vals, m.body, isNew);
        var r = A.setupSave(def.coll, out, isNew);
        if (!r.ok) return r;
        V.editor = null;
        return r;
      },
    });
    var _c = V.editor;
    setTimeout(function () { if (!TS.$(".ts-modal")) V.editor = null; else V.editor = _c; }, 0);
  }
  SETUP.openEditor = openEditor;
  function recOf(def, id) { var key = def.key || "id"; return S()[def.coll].filter(function (r) { return r[key] === id; })[0]; }
  ADP.on("sf-add", function (el) { var def = SETUP.defs[el.getAttribute("data-sec")]; openEditor(def, def.blank(), true); });
  ADP.on("sf-edit", function (el) { var def = SETUP.defs[el.getAttribute("data-sec")]; openEditor(def, clone(recOf(def, el.getAttribute("data-id"))), false); });
  ADP.on("sf-copy", function (el) {
    var def = SETUP.defs[el.getAttribute("data-sec")];
    var rec = clone(recOf(def, el.getAttribute("data-id")));
    var key = def.key || "id";
    rec[key] = def.newKey ? def.newKey(rec.name + " copy") : "";
    rec.name = rec.name + " (copy)";
    openEditor(def, rec, true);
  });
  ADP.on("sf-del", function (el) {
    var def = SETUP.defs[el.getAttribute("data-sec")];
    var id = el.getAttribute("data-id");
    UI.confirm({ title: "Delete " + def.single.toLowerCase(), message: "Delete " + def.single.toLowerCase() + " " + id + "? This cannot be undone.", confirmLabel: "YES, DELETE", danger: true }).then(function (y) { if (y) { UI.flash(A.setupDelete(def.coll, id)); ADP.render(); } });
  });

  var G_RULES = "Time & Attendance Rules";
  var G_ORG = "Company Setup";
  var yn = function (b) { return b ? "Yes" : "No"; };

  /* ---- pay codes and supplemental codes ---- */
  function payCodeFields(supp) {
    return [
      { n: "code", l: "Pay code", ro: function (isNew) { return !isNew; }, hint: "2 to 8 capital letters or digits. Cannot change after creation.", max: 8 },
      { n: "name", l: "Name" },
      { n: "payroll", l: "Payroll earnings code", hint: "Maps to the earnings code in the payroll export." },
      { n: "rateMult", l: "Rate multiplier", t: "num", hint: "1 = straight time, 1.5 = time and a half." },
      { n: "rateAdd", l: supp ? "Amount per unit" : "Add-on rate per hour", t: "num", hint: supp ? "Example: mileage $0.67 per mile." : "Differentials add this amount to the base rate." },
      { n: "unit", l: "Unit of measure", t: "sel", opts: ["Miles", "Dollars", "Pieces", "Units"], hint: "Shown on the timecard for supplemental codes." },
      { n: "effFrom", l: "Effective from", t: "date" }, { n: "effTo", l: "Effective to (blank = no end)", t: "date" },
      { n: "paid", l: "Paid", t: "chk" }, { n: "worked", l: "Counts as time worked", t: "chk" }, { n: "countsOT", l: "Counts toward overtime", t: "chk" },
      { n: "empEnter", l: "Employees can enter", t: "chk" }, { n: "mgrEnter", l: "Managers can enter", t: "chk" }, { n: "auto", l: "Generated automatically by rules", t: "chk" },
      { n: "visibleEmp", l: "Visible to employees", t: "chk" }, { n: "active", l: "Active", t: "chk" },
      { n: "desc", l: "Description", t: "area", wide: true },
    ].filter(function (f) { return supp || f.n !== "unit"; });
  }
  define({ id: "paycodes", group: G_RULES, label: "Pay Codes (Earnings)", single: "pay code", coll: "payCodes", key: "code", filter: function (c) { return !c.supplemental; }, desc: "Pay codes decide how time is paid and which earnings code is exported to payroll.", copy: true, newKey: function () { return ""; },
    cols: [{ label: "Code", key: "code" }, { label: "Name", key: "name" }, { label: "Payroll code", key: "payroll" }, { label: "Multiplier", cls: "r", render: function (c) { return c.rateMult; } }, { label: "Add-on / hr", cls: "r", render: function (c) { return c.rateAdd ? TS.money(c.rateAdd) : ""; } }, { label: "Worked", render: function (c) { return yn(c.worked); } }, { label: "Employee entry", render: function (c) { return yn(c.empEnter); } }, { label: "Automatic", render: function (c) { return yn(c.auto); } }, { label: "Status", render: function (c) { return c.active ? UI.badge("Active", "green") : UI.badge("Inactive", "gray"); } }],
    fields: function () { return payCodeFields(false); },
    blank: function () { return { code: "", name: "", type: "hours", paid: true, worked: false, countsOT: false, payroll: "", rateMult: 1, rateAdd: 0, empEnter: false, mgrEnter: true, auto: false, visibleEmp: true, supplemental: false, effFrom: today(), effTo: "", active: true, desc: "" }; },
    build: function (r) { r.code = String(r.code || "").toUpperCase(); r.type = "hours"; r.supplemental = false; } });
  define({ id: "suppcodes", group: G_RULES, label: "Supplemental Pay Codes", single: "supplemental code", coll: "payCodes", key: "code", filter: function (c) { return c.supplemental; }, desc: "Supplemental codes record units (miles, pieces) or dollar amounts instead of hours. Employees enter the quantity in the HOURS box.", copy: true, newKey: function () { return ""; },
    cols: [{ label: "Code", key: "code" }, { label: "Name", key: "name" }, { label: "Unit", render: function (c) { return c.unit || "Units"; } }, { label: "Amount per unit", cls: "r", render: function (c) { return TS.money(c.rateAdd); } }, { label: "Payroll code", key: "payroll" }, { label: "Employee entry", render: function (c) { return yn(c.empEnter); } }, { label: "Status", render: function (c) { return c.active ? UI.badge("Active", "green") : UI.badge("Inactive", "gray"); } }],
    fields: function () { return payCodeFields(true); },
    blank: function () { return { code: "", name: "", type: "units", unit: "Miles", paid: true, worked: false, countsOT: false, payroll: "", rateMult: 0, rateAdd: 0, empEnter: true, mgrEnter: true, auto: false, visibleEmp: true, supplemental: true, effFrom: today(), effTo: "", active: true, desc: "" }; },
    build: function (r) { r.code = String(r.code || "").toUpperCase(); r.type = "units"; r.supplemental = true; } });

  /* ---- pay classes ---- */
  define({ id: "payclasses", group: G_RULES, label: "Pay Classes", single: "pay class", coll: "payClasses", desc: "A pay class groups employees that share a time-entry type, work rule, approvals and holiday calendar.", copy: true, newKey: function (n) { return slug(n); },
    cols: [{ label: "Name", key: "name" }, { label: "Description", key: "desc" }, { label: "Entry type", render: function (c) { return (ADP.ENTRY_TYPES.filter(function (t) { return t.v === c.entryType; })[0] || {}).l; } }, { label: "Work rule", render: function (c) { var w = TS.byId(S().workRules, c.workRuleId); return w ? w.name : ""; } }, { label: "State overtime", key: "stateOT" }, { label: "Approvals", render: function (c) { return (c.empApproval ? "Employee " : "") + (c.mgrApproval ? "Manager" : ""); } }, { label: "Employees", cls: "r", render: function (c) { return S().people.filter(function (p) { return p.payClassId === c.id; }).length; } }],
    fields: [{ n: "name", l: "Name" }, { n: "desc", l: "Description" }, { n: "workRuleId", l: "Work rule", t: "sel", opts: function () { return nameOpts(S().workRules); } }, { n: "entryType", l: "Time-entry type", t: "sel", opts: ADP.ENTRY_TYPES.map(function (t) { return [t.v, t.l]; }), hint: "Clocking, Time-Based (enter in/out), Hours-Based, or View Only." }, { n: "stateOT", l: "State overtime rules", t: "sel", opts: STATES }, { n: "regularRate", l: "Regular rate calculation", t: "sel", opts: [["weighted", "Weighted average"], ["inEffect", "Rate in effect"]], hint: "Rate in effect is not permitted for California, New York or Nevada." }, { n: "holidayCalId", l: "Holiday calendar", t: "sel", opts: function () { return nameOpts(S().holidayCals, "(none)"); } }, { n: "attendanceProgramId", l: "Attendance program", t: "sel", opts: function () { return nameOpts(S().attendance.programs, "(none)"); } }, { n: "timeGen", l: "Time generation", t: "sel", opts: [["none", "None"], ["schedule", "Generate hours from schedule"], ["autopay", "Automatic Pay (salary)"]] }, { n: "autoPayHours", l: "Automatic Pay hours per pay period", t: "num" }, { n: "empApproval", l: "Employees approve timecards", t: "chk" }, { n: "mgrApproval", l: "Managers approve timecards", t: "chk" }, { n: "lockAtEnd", l: "Lock timecards at end of period", t: "chk" }, { n: "empEditPunches", l: "Employees can edit punches", t: "chk" }],
    blank: function () { return { id: "", name: "", desc: "", workRuleId: "WR-FED", entryType: "clocking", stateOT: "Federal", regularRate: "weighted", holidayCalId: "HC-US", empApproval: true, mgrApproval: true, lockAtEnd: true, empEditPunches: false, timeGen: "none", autoPayHours: 0, attendanceProgramId: "" }; },
    build: function (r, v, b, isNew) { if (isNew) r.id = slug(r.name); r.name = String(r.name || "").toUpperCase(); if (isNaN(r.autoPayHours)) r.autoPayHours = 0; } });

  /* ---- work rules ---- */
  define({ id: "workrules", group: G_RULES, label: "Work Rules", single: "work rule", coll: "workRules", desc: "A work rule combines the default pay code, rounding, meal rules, zones, overtimes and schedule deviations (at most 8 zones, overtimes and deviations).", copy: true, newKey: function (n) { return "WR-" + slug(n); },
    cols: [{ label: "Name", key: "name" }, { label: "Default pay code", key: "defaultPayCode" }, { label: "Rounding", render: function (w) { var p = TS.byId(S().punchRounds, w.punchRoundId); return p ? p.name : ""; } }, { label: "Meal rule", render: function (w) { var m = TS.byId(S().mealRules, w.mealRuleId); return m ? m.name : ""; } }, { label: "Zones", cls: "r", render: function (w) { return w.zoneIds.length; } }, { label: "Overtimes", cls: "r", render: function (w) { return w.overtimeIds.length; } }, { label: "Deviations", cls: "r", render: function (w) { return w.deviationIds.length; } }],
    fields: [{ n: "name", l: "Name" }, { n: "defaultPayCode", l: "Default pay code", t: "sel", opts: function () { return codeOpts(function (c) { return c.worked && !c.auto || c.code === "REG"; }); } }, { n: "punchRoundId", l: "Punch round rule", t: "sel", opts: function () { return nameOpts(S().punchRounds); } }, { n: "mealRuleId", l: "Meal rule", t: "sel", opts: function () { return nameOpts(S().mealRules); } }, { n: "attestId", l: "Attestation", t: "sel", opts: function () { return nameOpts(S().attestTemplates, "(none)"); } }, { n: "maxDailyHrs", l: "Maximum hours per day", t: "num" }, { n: "zoneIds", l: "Zones (precedence: Holiday, Day of Week, Consecutive Day OT, Weekend, Shift Differential)", t: "multi", opts: function () { return nameOpts(S().zones); } }, { n: "overtimeIds", l: "Overtimes", t: "multi", opts: function () { return nameOpts(S().overtimes); } }, { n: "deviationIds", l: "Schedule deviations", t: "multi", opts: function () { return nameOpts(S().deviations); } }],
    blank: function () { return { id: "", name: "", defaultPayCode: "REG", zoneIds: [], overtimeIds: [], deviationIds: [], punchRoundId: "PR-NONE", mealRuleId: "MR-NONE", attestId: "", maxDailyHrs: 12 }; },
    build: function (r, v, b, isNew) { if (isNew) r.id = "WR-" + slug(r.name); if (isNaN(r.maxDailyHrs)) r.maxDailyHrs = 24; } });

  /* ---- punch rounds ---- */
  var SIDES = [["in", "early", "Punch In, early"], ["in", "late", "Punch In, late"], ["out", "early", "Punch Out, early"], ["out", "late", "Punch Out, late"]];
  define({ id: "punchrounds", group: G_RULES, label: "Punch Round Rules", single: "punch round rule", coll: "punchRounds", desc: "Rounds punches around a change point, with an inside/outside round and grace for each of Punch In and Punch Out, early and late. California pay classes cannot use rounding.", copy: true, newKey: function (n) { return "PR-" + slug(n); },
    cols: [{ label: "Name", key: "name" }, { label: "In (early / late)", render: function (p) { return p.in.early.outRound + " / " + p.in.late.outRound + " min"; } }, { label: "Out (early / late)", render: function (p) { return p.out.early.outRound + " / " + p.out.late.outRound + " min"; } }, { label: "Used by", cls: "r", render: function (p) { return S().workRules.filter(function (w) { return w.punchRoundId === p.id; }).length + " work rules"; } }],
    fields: [{ n: "name", l: "Name", wide: true }],
    after: function (rec) {
      return h`<div class="wide adp-prgrid">${SIDES.map(function (sd) { var c = rec[sd[0]][sd[1]]; var nm = sd[0] + "." + sd[1] + "."; return h`<fieldset class="adp-fieldset"><legend>${sd[2]}</legend><div class="adp-form row">${[["change", "Change point (min)"], ["inRound", "Inside round (min)"], ["inGrace", "Inside grace (min)"], ["outRound", "Outside round (min)"], ["outGrace", "Outside grace (min)"]].map(function (k) { return h`<label class="adp-field adp-rc"><span class="adp-lbl">${k[1]}</span>${numInput(nm + k[0], c[k[0]], { min: 0, step: 1 })}</label>`; })}</div></fieldset>`; })}<p class="adp-hint wide">Outside round: rounds toward the nearest increment (for example 15 = DOL 7-minute rule). Grace must be smaller than its round. Setting the change point to 0 turns inside rounding off.</p></div>`;
    },
    blank: function () { var s = function () { return { change: 0, inRound: 0, inGrace: 0, outRound: 0, outGrace: 0 }; }; return { id: "", name: "", in: { early: s(), late: s() }, out: { early: s(), late: s() }, system: false }; },
    build: function (r, v, b, isNew) { if (isNew) r.id = "PR-" + slug(r.name); SIDES.forEach(function (sd) { ["change", "inRound", "inGrace", "outRound", "outGrace"].forEach(function (k) { var n = parseFloat(v[sd[0] + "." + sd[1] + "." + k]); r[sd[0]][sd[1]][k] = isNaN(n) ? 0 : n; }); }); } });

  /* ---- zones ---- */
  define({ id: "zones", group: G_RULES, label: "Zones", single: "zone", coll: "zones", desc: "Zones change the pay code for time that falls in a shift differential window, on a weekend, on a day of the week or on a holiday.", copy: true, newKey: function (n) { return "ZN-" + slug(n); },
    cols: [{ label: "Name", key: "name" }, { label: "Type", key: "type" }, { label: "Window / days", render: function (z) { return z.type === "Shift Differential" ? z.start + " - " + z.end : (z.dows || []).map(function (d) { return DOWS[d][1].slice(0, 3); }).join(", ") || (z.type === "Holiday" ? "Holiday calendar" : ""); } }, { label: "Pay code", key: "payCode" }, { label: "Pay as", key: "payAs" }],
    fields: [{ n: "name", l: "Name" }, { n: "type", l: "Zone type", t: "sel", opts: ["Shift Differential", "Weekend", "Day of Week", "Holiday", "Consecutive Day OT"] }, { n: "start", l: "Start (shift differential)", ph: "6:00 PM" }, { n: "end", l: "End (shift differential)", ph: "10:00 PM" }, { n: "dows", l: "Days", t: "multi", get: function (r) { return r.dows || []; }, opts: DOWS }, { n: "payCode", l: "Pay code", t: "sel", opts: function () { return codeOpts(function (c) { return c.auto || c.worked; }); } }, { n: "payAs", l: "Pay as", t: "sel", opts: ["Add to Default Pay Code", "Replace Only Default Pay Code"] }, { n: "calId", l: "Holiday calendar (holiday zones)", t: "sel", opts: function () { return nameOpts(S().holidayCals, "(none)"); } }],
    blank: function () { return { id: "", name: "", type: "Shift Differential", start: "", end: "", dows: [], payCode: "EVE", payAs: "Add to Default Pay Code", calId: "" }; },
    build: function (r, v, b, isNew) { if (isNew) r.id = "ZN-" + slug(r.name); r.dows = (r.dows || []).map(Number); if (r.start) r.start = TS.dur.parseTime(r.start) || r.start; if (r.end) r.end = TS.dur.parseTime(r.end) || r.end; } });

  /* ---- overtimes ---- */
  define({ id: "overtimes", group: G_RULES, label: "Overtimes", single: "overtime", coll: "overtimes", desc: "Overtime rules allocate hours above a threshold to a premium pay code. Reset scope decides whether the threshold applies per day, shift or week.", copy: true, newKey: function (n) { return "OT-" + slug(n); },
    cols: [{ label: "Name", key: "name" }, { label: "State", key: "state" }, { label: "Reset", key: "reset" }, { label: "Threshold", cls: "r", render: function (o) { return TS.dur.hm(o.thresholdMin); } }, { label: "Multiplier", cls: "r", render: function (o) { return o.mult + "x"; } }, { label: "Pay code", key: "payCode" }, { label: "7th day", render: function (o) { return o.seventh ? "Yes" : ""; } }],
    fields: [{ n: "name", l: "Name", wide: true }, { n: "state", l: "State", t: "sel", opts: STATES }, { n: "reset", l: "Reset", t: "sel", opts: ["New Day", "New Shift", "New Week"] }, { n: "thresholdMin", l: "Threshold (hours:minutes)", get: function (r) { return r.thresholdMin ? TS.dur.hm(r.thresholdMin) : ""; }, ph: "40:00" }, { n: "mult", l: "Pay multiplier", t: "num" }, { n: "payCode", l: "Pay code", t: "sel", opts: function () { return codeOpts(function (c) { return c.code === "OT" || c.code === "DT" || c.auto && c.worked; }); } }, { n: "payAs", l: "Pay as", t: "sel", opts: ["Add to Default Pay Code", "Replace Only Default Pay Code"] }, { n: "seventh", l: "Seventh consecutive day rule (California)", t: "chk" }],
    blank: function () { return { id: "", name: "", reset: "New Week", thresholdMin: 2400, mult: 1.5, payCode: "OT", payAs: "Add to Default Pay Code", state: "Federal", seventh: false }; },
    build: function (r, v, b, isNew) { if (isNew) r.id = "OT-" + slug(r.name); var m = TS.dur.parse(v.thresholdMin); r.thresholdMin = m == null ? 0 : m; } });

  /* ---- deviations, meal rules, attestations ---- */
  define({ id: "deviations", group: G_RULES, label: "Schedule Deviations", single: "deviation", coll: "deviations", desc: "Deviations raise Late In and Clocked Out Early exceptions once the grace period is exceeded.", copy: true, newKey: function (n) { return "DV-" + slug(n); },
    cols: [{ label: "Name", key: "name" }, { label: "Type", key: "type" }, { label: "Grace (min)", cls: "r", key: "graceMin" }, { label: "Pay code", key: "payCode" }],
    fields: [{ n: "name", l: "Name" }, { n: "type", l: "Type", t: "sel", opts: ["Late In", "Early Out"] }, { n: "graceMin", l: "Grace minutes", t: "num" }, { n: "payCode", l: "Pay code", t: "sel", opts: function () { return codeOpts(function (c) { return c.worked; }); } }],
    blank: function () { return { id: "", name: "", type: "Late In", graceMin: 5, payCode: "REG" }; },
    build: function (r, v, b, isNew) { if (isNew) r.id = "DV-" + slug(r.name); } });
  define({ id: "mealrules", group: G_RULES, label: "Meal Rules", single: "meal rule", coll: "mealRules", desc: "Automatic meal deduction, attestation and meal-break penalty settings. A No Lunch out type skips the automatic deduction.", copy: true, newKey: function (n) { return "MR-" + slug(n); },
    cols: [{ label: "Name", key: "name" }, { label: "Auto deduct", render: function (m) { return m.autoDeduct ? m.autoMin + " min after " + m.afterHrs + " h" : "No"; } }, { label: "Attestation", render: function (m) { return yn(m.attest); } }, { label: "Penalty", render: function (m) { return m.penalty ? m.penaltyHrs + " h if no " + m.minMeal + " min meal after " + m.penaltyAfterHrs + " h" : "No"; } }],
    fields: [{ n: "name", l: "Name", wide: true }, { n: "autoDeduct", l: "Automatic meal deduction", t: "chk" }, { n: "autoMin", l: "Deduct minutes", t: "num" }, { n: "afterHrs", l: "When shift is longer than (hours)", t: "num" }, { n: "attest", l: "Ask employees to attest to the meal", t: "chk" }, { n: "penalty", l: "Pay a meal break penalty", t: "chk" }, { n: "penaltyAfterHrs", l: "Penalty if no meal by hour", t: "num" }, { n: "minMeal", l: "Minimum meal minutes", t: "num" }, { n: "penaltyHrs", l: "Penalty hours paid", t: "num" }, { n: "missedAfterHrs", l: "Missed meal exception after (hours)", t: "num" }],
    blank: function () { return { id: "", name: "", autoDeduct: false, autoMin: 30, afterHrs: 6, attest: false, penalty: false, penaltyAfterHrs: 5, minMeal: 30, penaltyHrs: 1, missedAfterHrs: 6 }; },
    build: function (r, v, b, isNew) { if (isNew) r.id = "MR-" + slug(r.name); ["autoMin", "afterHrs", "penaltyAfterHrs", "minMeal", "penaltyHrs", "missedAfterHrs"].forEach(function (k) { if (isNaN(r[k])) r[k] = 0; }); } });
  define({ id: "attest", group: G_RULES, label: "Attestation Templates", single: "attestation", coll: "attestTemplates", desc: "Questions employees answer when they clock. A No answer to a penalty question generates a meal penalty.", copy: true, newKey: function (n) { return "AT-" + slug(n); },
    cols: [{ label: "Name", key: "name" }, { label: "Question", key: "question" }, { label: "Asked at", key: "event" }, { label: "Penalty on No", render: function (a) { return yn(a.penaltyOnNo); } }, { label: "Status", render: function (a) { return a.active ? UI.badge("Active", "green") : UI.badge("Inactive", "gray"); } }],
    fields: [{ n: "name", l: "Name" }, { n: "type", l: "Answer type", t: "sel", opts: ["Yes / No"] }, { n: "question", l: "Question employees will see", t: "area", wide: true }, { n: "event", l: "Ask at", t: "sel", opts: ["Return from meal", "Clock out", "Clock in"] }, { n: "penaltyOnNo", l: "Generate a penalty when the answer is No", t: "chk" }, { n: "active", l: "Active", t: "chk" }],
    blank: function () { return { id: "", name: "", question: "", type: "Yes / No", event: "Return from meal", penaltyOnNo: false, active: true }; },
    build: function (r, v, b, isNew) { if (isNew) r.id = "AT-" + slug(r.name); } });

  /* ---- holidays ---- */
  define({ id: "holidays", group: G_ORG, label: "Holiday Calendars", single: "holiday calendar", coll: "holidayCals", desc: "Holidays post paid holiday hours to eligible employees and make the Holiday zone apply to time worked.", copy: true, newKey: function (n) { return "HC-" + slug(n); }, size: "xl",
    cols: [{ label: "Name", key: "name" }, { label: "Holidays", cls: "r", render: function (c) { return c.items.length; } }, { label: "Next holiday", render: function (c) { var n = c.items.filter(function (x) { return x.date >= today(); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0]; return n ? n.name + " " + UI.date(n.date) : "None upcoming"; } }, { label: "Pay classes", cls: "r", render: function (c) { return S().payClasses.filter(function (p) { return p.holidayCalId === c.id; }).length; } }],
    fields: [{ n: "name", l: "Calendar name", wide: true }, { n: "items", t: "rows", l: "Holidays", err: "h", hint: "Date, name, hours paid, pay code and who is eligible.", get: function (r) { return r.items; }, blank: function () { return { date: "", name: "", hours: 8, payCode: "HOL", eligibility: "Hourly and salaried" }; }, cols: [{ n: "date", l: "Date", t: "date", w: "150px" }, { n: "name", l: "Holiday" }, { n: "hours", l: "Hours", t: "num", w: "80px", err: "hh" }, { n: "payCode", l: "Pay code", t: "sel", opts: function () { return codeOpts(function (c) { return c.code === "HOL" || c.code === "PTO"; }); }, w: "120px" }, { n: "eligibility", l: "Eligibility", t: "sel", opts: ["Hourly and salaried", "Hourly only", "Salaried only"], w: "170px" }] }],
    blank: function () { return { id: "", name: "", items: [] }; },
    build: function (r, v, b, isNew) { if (isNew) r.id = "HC-" + slug(r.name); r.items.sort(function (a, c) { return a.date < c.date ? -1 : 1; }); } });
  var oldFieldDate = function (c) { return c; };
  oldFieldDate();

  /* ---- edit reasons ---- */
  define({ id: "editreasons", group: G_ORG, label: "Edit Reasons", single: "edit reason", coll: "editReasons", desc: "Edit reasons are required when a manager changes a time pair. The default is pre-selected on the timecard.",
    cols: [{ label: "Reason", key: "name" }, { label: "Default", render: function (r) { return S().defaultEditReason === r.id ? UI.badge("Company default", "blue") : ""; } }, { label: "Status", render: function (r) { return r.active ? UI.badge("Active", "green") : UI.badge("Inactive", "gray"); } }],
    rowActs: function (r) { return S().defaultEditReason === r.id ? "" : h` ${UI.btn("Make default", "er-default", { cls: "sm", data: { id: r.id } })}`; },
    fields: [{ n: "name", l: "Reason" }, { n: "active", l: "Active", t: "chk" }],
    blank: function () { return { id: "", name: "", active: true }; },
    build: function (r, v, b, isNew) { if (isNew) { var n = S().editReasons.length + 1; while (TS.byId(S().editReasons, "ER-" + (n < 10 ? "0" + n : n))) n++; r.id = "ER-" + (n < 10 ? "0" + n : n); } } });
  ADP.on("er-default", function (el) { var id = el.getAttribute("data-id"); if (!A.can("setup.manage")) { UI.flash({ ok: false, error: "You do not have permission." }); return; } A.mut(function (st) { st.defaultEditReason = id; }); UI.flash({ ok: true, message: "Company default edit reason updated." }); ADP.render(); });

  /* ---- labor categories ---- */
  A.saveLabor = function (kind, rec, isNew) {
    var s = S();
    if (!A.can("setup.manage")) return A.fail("You do not have permission to maintain labor categories.");
    var list = s.laborCats[kind];
    var key = kind === "jobs" ? "id" : "code";
    var e = null;
    if (!rec.name || !rec.name.trim()) e = { name: "Enter a name." };
    else if (!rec[key] || !/^[A-Za-z0-9-]{1,12}$/.test(rec[key])) { e = {}; e[key] = "Use up to 12 letters, digits or dashes."; }
    else if (isNew && list.some(function (x) { return x[key] === rec[key]; })) { e = {}; e[key] = "That code already exists."; }
    if (!e && kind === "locs") { if (isNaN(rec.lat) || isNaN(rec.lng) || Math.abs(rec.lat) > 90 || Math.abs(rec.lng) > 180) e = { lat: "Enter a valid latitude and longitude." }; else if (!(rec.radius >= 25 && rec.radius <= 5000)) e = { radius: "Geofence radius is 25 to 5000 meters." }; }
    if (e) return A.fail(e[Object.keys(e)[0]], { errors: e });
    A.mut(function (st) { var l2 = st.laborCats[kind]; var i = l2.map(function (x) { return x[key]; }).indexOf(rec[key]); if (i === -1) l2.push(rec); else l2[i] = rec; A.auditLog("edit", { field: "Labor category " + rec[key], old: "", nw: isNew ? "(created)" : "(updated)", reason: "Setup", text: "Setup maintenance" }); });
    return A.ok({ message: "Saved." });
  };
  A.deleteLabor = function (kind, id) {
    var s = S();
    if (!A.can("setup.manage")) return A.fail("You do not have permission.");
    var field = { depts: "deptCode", jobs: "jobId", locs: "locId" }[kind];
    var pf = { depts: "dept", jobs: "job", locs: "loc" }[kind];
    if (s.people.some(function (p) { return p[field] === id; }) || s.pairs.some(function (x) { return x[pf] === id; })) return A.fail("Cannot delete " + id + ": employees or time pairs use it. Mark it inactive or move the employees first.");
    var key = kind === "jobs" ? "id" : "code";
    A.mut(function (st) { st.laborCats[kind] = st.laborCats[kind].filter(function (x) { return x[key] !== id; }); });
    return A.ok({ message: "Deleted." });
  };
  var LAB = { depts: { single: "department", key: "code", fields: [{ n: "code", l: "Department code" }, { n: "name", l: "Name" }], blank: function () { return { code: "", name: "" }; } }, jobs: { single: "job", key: "id", fields: [{ n: "id", l: "Job code" }, { n: "name", l: "Name" }, { n: "baseRate", l: "Job pay rate ($/hr, optional)", t: "num", hint: "Rate in effect and weighted OT use this when the employee works the job." }], blank: function () { return { id: "", name: "", baseRate: 0 }; } }, locs: { single: "location", key: "code", fields: [{ n: "code", l: "Location code" }, { n: "name", l: "Name" }, { n: "address", l: "Address", wide: true }, { n: "state", l: "Work state", t: "sel", opts: ADP.STATES }, { n: "lat", l: "Latitude", t: "num" }, { n: "lng", l: "Longitude", t: "num" }, { n: "radius", l: "Geofence radius (meters)", t: "num" }, { n: "active", l: "Active", t: "chk" }], blank: function () { return { id: "", code: "", key: "", name: "", address: "", state: "TX", lat: 30.2672, lng: -97.7431, radius: 150, active: true }; } } };
  SETUP.LAB = LAB;
  define({ id: "labor", group: G_ORG, label: "Labor Categories", single: "", coll: "laborCats", noDelete: true,
    page: function () {
      var s = S();
      var tab = V.laborTab || "depts";
      var can = A.can("setup.manage");
      var L = LAB[tab];
      var key = L.key;
      var cols = { depts: [{ label: "Code", key: "code" }, { label: "Department", key: "name" }, { label: "Employees", cls: "r", render: function (d) { return s.people.filter(function (p) { return p.deptCode === d.code; }).length; } }], jobs: [{ label: "Job", key: "id" }, { label: "Name", key: "name" }, { label: "Base rate", cls: "r", render: function (j) { return j.baseRate > 0 ? "$" + j.baseRate.toFixed(2) : ""; } }, { label: "Employees", cls: "r", render: function (j) { return s.people.filter(function (p) { return p.jobId === j.id; }).length; } }], locs: [{ label: "Code", key: "code" }, { label: "Location", key: "name" }, { label: "Address", key: "address" }, { label: "State", key: "state" }, { label: "Geofence", render: function (l) { return l.radius + " m at " + l.lat.toFixed(4) + ", " + l.lng.toFixed(4); } }, { label: "Status", render: function (l) { return l.active ? UI.badge("Active", "green") : UI.badge("Inactive", "gray"); } }] }[tab];
      return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">Labor Categories</h1>${UI.btn("Add " + L.single, "lab-add", { cls: "primary", icon: "plus", disabled: !can })}</div><p class="adp-sub">Departments, jobs and locations are the labor charges on time pairs. Each employee has default labor shown in light gray on the timecard.</p>${UI.tabs([{ id: "depts", label: "Departments", count: s.laborCats.depts.length }, { id: "jobs", label: "Jobs", count: s.laborCats.jobs.length }, { id: "locs", label: "Locations", count: s.laborCats.locs.length }], tab, "lab-tab")}${UI.card("", UI.table(cols.concat([{ label: "", render: function (r) { return h`${UI.btn("Edit", "lab-edit", { cls: "sm", data: { id: r[key] }, disabled: !can })} ${UI.btn("Delete", "lab-del", { cls: "sm", data: { id: r[key] }, disabled: !can })}`; } }]), s.laborCats[tab], { cls: "adp-tbl-sm" }))}</div>`;
    } });
  ADP.on("lab-tab", function (el) { V.laborTab = el.getAttribute("data-tab"); ADP.render(); });
  function labEditor(rec, isNew) {
    var tab = V.laborTab || "depts";
    var L = LAB[tab];
    V.editor = { fields: L.fields };
    UI.formModal({ title: (isNew ? "Add " : "Edit ") + L.single, size: "md", saveLabel: "Save", body: h`<div class="adp-form">${L.fields.map(function (f) { return field(f, rec, isNew); })}</div>`,
      save: function (vals, m) { var out = clone(rec); L.fields.forEach(function (f) { out[f.n] = readField(f, vals, m.body); }); if (tab === "locs") { out.id = out.code; out.key = out.key || out.code; } var r = A.saveLabor(tab, out, isNew); return r; } });
  }
  ADP.on("lab-add", function () { labEditor(LAB[V.laborTab || "depts"].blank(), true); });
  ADP.on("lab-edit", function (el) { var tab = V.laborTab || "depts"; var key = LAB[tab].key; labEditor(clone(S().laborCats[tab].filter(function (x) { return x[key] === el.getAttribute("data-id"); })[0]), false); });
  ADP.on("lab-del", function (el) { var tab = V.laborTab || "depts"; var id = el.getAttribute("data-id"); UI.confirm({ title: "Delete", message: "Delete " + id + "?", confirmLabel: "YES, DELETE", danger: true }).then(function (y) { if (y) { UI.flash(A.deleteLabor(tab, id)); ADP.render(); } }); });

  /* ---- pay cycles (A-202) ---- */
  A.savePayCycle = function (o) {
    if (!A.can("setup.manage")) return A.fail("You do not have permission to maintain pay cycles.");
    var off = parseInt(o.checkOffset, 10);
    if (isNaN(off) || off < 0 || off > 21) return A.fail("Check date is 0 to 21 days after the period ends.", { errors: { checkOffset: "Enter 0 to 21 days." } });
    if (!o.name || !o.name.trim()) return A.fail("Enter a name for the pay cycle.", { errors: { name: "Enter a name." } });
    A.mut(function (st) {
      st.payCycle = { name: o.name.trim(), frequency: "Biweekly", firstDay: "Sunday", checkOffset: off, cutoff: o.cutoff || "00:00" };
      st.periods.forEach(function (p) { if (p.status === "Open") p.checkDate = D.addDays(p.end, off); });
      A.auditLog("edit", { field: "Pay cycle definition", old: "", nw: o.name.trim() + ", check date +" + off + " days", reason: "Setup", text: "Pay cycle changed" });
    });
    return A.ok({ message: "Pay cycle saved. Open pay periods now pay " + off + " days after they end." });
  };
  define({ id: "paycycles", group: G_ORG, label: "Pay Cycles", single: "", coll: "periods",
    page: function () {
      var s = S();
      var pc = s.payCycle || { name: "Biweekly Sunday to Saturday", frequency: "Biweekly", firstDay: "Sunday", checkOffset: 6, cutoff: "00:00" };
      var can = A.can("setup.manage");
      return h`<div class="adp-page"><h1 class="adp-h1">Pay Cycles</h1><p class="adp-sub">A pay cycle defines when pay periods start and end and when employees are paid. Pay periods are created automatically as each period is moved to the next.</p>
        <div class="adp-grid g21">${UI.card("Pay cycle definition", h`<div class="adp-form" id="pc-form">${UI.field("Name", UI.input("name", pc.name))}${UI.field("Frequency", h`<input class="adp-in" value="${pc.frequency}" readonly />`, "", "Biweekly cycles anchor on " + D.fmt(ADP.PERIOD_ANCHOR, "ddd MMM D, YYYY") + ".")}${UI.field("Pay period starts on", h`<input class="adp-in" value="${pc.firstDay}" readonly />`)}${UI.field("Check date: days after period end", numInput("checkOffset", pc.checkOffset, { step: 1, min: 0 }))}${UI.field("Daily cutoff time", UI.input("cutoff", pc.cutoff))}</div><div class="adp-tile-f">${UI.btn("Save pay cycle", "pc-save", { cls: "primary", disabled: !can })}</div>`)}
        ${UI.card("Upcoming pay periods", UI.table([{ label: "Start", render: function (p) { return UI.date(p.start); } }, { label: "End", render: function (p) { return UI.date(p.end); } }, { label: "Check date", render: function (p) { return UI.date(p.checkDate); } }, { label: "Status", render: function (p) { return UI.status(p.status); } }], s.periods.slice().reverse(), { cls: "adp-tbl-sm" }))}</div></div>`;
    } });
  ADP.on("pc-save", function () {
    var f = TS.$("#pc-form");
    var r = A.savePayCycle({ name: TS.$('[name="name"]', f).value, checkOffset: TS.$('[name="checkOffset"]', f).value, cutoff: TS.$('[name="cutoff"]', f).value });
    UI.flash(r);
    if (r.ok) ADP.render();
  });
})(typeof window !== "undefined" ? window : globalThis);
