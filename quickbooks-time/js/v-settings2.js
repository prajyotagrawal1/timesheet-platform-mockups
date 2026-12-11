/* QuickBooks Time mock-up: Settings sections for the Pay Rate Engine (rules, sets, assignments) and Breaks. */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, S = QB.settings;
  var DAYS = [0, 1, 2, 3, 4, 5, 6].map(function (n) { return { value: n, label: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][n] }; });
  var TYPES = { week: "After weekly hours", day: "On specific weekdays", payPeriod: "After pay period hours", holiday: "On holidays", timeOfDay: "Time of day window", consecutive: "Consecutive day" };

  /* ---------------- Pay Rate Engine ---------------- */
  S.add({ id: "pay-rate", group: "Payroll", label: "Pay Rate Engine", show: function () { return QB.addon("payRateEngine"); }, render: function () {
    var s = QB.st(), pre = s.settings.pre, tab = QB.tabGet("pre", "rules");
    var on = !!s.settings.payroll.usePRE;
    var tabs = [{ id: "rules", label: "Rules" }, { id: "sets", label: "Sets" }, { id: "assign", label: "Assignments" }];
    var banner = on ? QB.alertBox("success", "The Pay Rate Engine is on. Payroll reports show one column per multiplier.") : QB.alertBox("warn", h`The Pay Rate Engine is off, so the basic overtime rules apply. ${QB.link("Turn it on", "settingsGo", { id: "payroll" })} under Pay period and overtime.`);
    var body = tab === "sets" ? setsHtml(pre) : tab === "assign" ? assignHtml(pre) : rulesHtml(pre);
    return h`${banner}${QB.tabs("pre", tabs, tab)}${body}`;
  } });
  function ruleText(r) {
    var pay = r.mult > 0 ? r.mult + "x" : "+" + QB.fmt.money(r.fixed) + "/hr";
    var when = { week: "after " + r.threshold + " hours in the week", payPeriod: "after " + r.threshold + " hours in the pay period", day: "on " + (r.days || []).map(function (d) { return DAYS[d].label; }).join(", ") + (r.threshold ? " after " + r.threshold + " h" : ""), holiday: "on holidays" + ((r.dates || []).length ? " and " + r.dates.length + " extra date(s)" : ""), timeOfDay: "between " + QB.fmt.time(r.from) + " and " + QB.fmt.time(r.to), consecutive: "from day " + r.threshold + " of consecutive work" }[r.type];
    return pay + " " + when;
  }
  function rulesHtml(pre) {
    return h`<div class="qb-toolbar"><span class="qb-sub">Rules say when extra pay applies. Add them to sets, then assign a set to people.</span><span class="qb-spacer"></span>${QB.btn("Add rule", "prAdd", {}, { kind: "primary", icon: "plus" })}</div><div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Rule</th><th>Type</th><th>Pay</th><th>Used in</th><th></th></tr></thead><tbody>${pre.rules.map(function (r) { var used = pre.sets.filter(function (x) { return x.ruleIds.indexOf(r.id) !== -1; }).map(function (x) { return x.name; }); return h`<tr><td><strong>${r.name}</strong></td><td>${TYPES[r.type]}</td><td>${ruleText(r)}</td><td>${used.join(", ") || h`<span class="qb-sub">No set</span>`}</td><td class="qb-rowact">${QB.iconBtn("edit", "prEdit", { id: r.id }, "Edit " + r.name)}${QB.iconBtn("copy", "prDup", { id: r.id }, "Duplicate " + r.name)}${QB.iconBtn("trash", "prDel", { id: r.id }, "Delete " + r.name)}</td></tr>`; })}</tbody></table></div>`;
  }
  function ruleForm(r) {
    var v = r ? { name: r.name, type: r.type, threshold: r.threshold, pay: r.mult > 0 ? "mult" : "fixed", mult: r.mult || "", fixed: r.fixed || "", days: (r.days || []).slice(), dates: (r.dates || []).join("\n"), from: QB.timeInputVal(r.from), to: QB.timeInputVal(r.to) } : { name: "", type: "week", threshold: 40, pay: "mult", mult: 1.5, fixed: "", days: [], dates: "", from: "", to: "" };
    QB.formModal({ title: r ? "Edit rule" : "Add rule", size: "md", values: v, submit: r ? "Save" : "Add rule", fields: [
      { k: "name", label: "Rule name", required: true, maxlength: 40 }, { k: "type", label: "Applies", type: "select", options: Object.keys(TYPES).map(function (k) { return { value: k, label: TYPES[k] }; }) },
      { k: "threshold", label: "Hours threshold", type: "number", min: 0, max: 744, step: "0.25" }, { k: "days", label: "Days of the week", type: "multicheck", options: DAYS }, { k: "dates", label: "Extra dates (one per line as YYYY-MM-DD)", type: "textarea", rows: 3 },
      { k: "from", label: "From", type: "time", half: true }, { k: "to", label: "Until", type: "time", half: true },
      { k: "pay", label: "Extra pay", type: "radio", options: [{ value: "mult", label: "Multiplier of the hourly rate" }, { value: "fixed", label: "Fixed amount added per hour" }] }, { k: "mult", label: "Multiplier (for example 1.5)", type: "number", min: 1, max: 5, step: "0.05", half: true }, { k: "fixed", label: "Amount per hour ($)", type: "number", min: 0, max: 500, step: "0.01", half: true }],
      onOpen: function (hd) { var b = hd.body; function sync() { var t = b.querySelector('[name="type"]').value, p = b.querySelector('[name="pay"]:checked').value; var m = { threshold: ["week", "payPeriod", "consecutive", "day"], days: ["day"], dates: ["holiday"], from: ["timeOfDay"], to: ["timeOfDay"] }; Object.keys(m).forEach(function (k) { b.querySelector('[data-field="' + k + '"]').hidden = m[k].indexOf(t) === -1; }); b.querySelector('[data-field="mult"]').hidden = p !== "mult"; b.querySelector('[data-field="fixed"]').hidden = p !== "fixed"; } b.addEventListener("change", sync); sync(); },
      onSubmit: function (x) {
        if (QB.st().settings.pre.rules.some(function (q) { return q.id !== (r && r.id) && q.name.toLowerCase() === x.name.toLowerCase(); })) return "A rule with that name already exists.";
        if (x.type === "day" && !x.days.length) return "Choose at least one weekday.";
        var dates = x.dates.split("\n").map(function (d) { return d.trim(); }).filter(Boolean);
        if (x.type === "holiday" && dates.some(function (d) { return !/^\d{4}-\d{2}-\d{2}$/.test(d); })) return "Dates must look like 2026-12-24.";
        var from = QB.parseTime(x.from), to = QB.parseTime(x.to);
        if (x.type === "timeOfDay" && (!from || !to || from === to)) return "Enter a start and an end time that differ.";
        if (x.pay === "mult" && !(x.mult > 1)) return "The multiplier must be greater than 1.";
        if (x.pay === "fixed" && !(x.fixed > 0)) return "Enter the amount to add per hour.";
        if (x.type === "consecutive" && !(x.threshold >= 2)) return "Consecutive days start from day 2 or later.";
        var rec = { name: x.name, type: x.type, threshold: x.threshold || 0, mult: x.pay === "mult" ? x.mult : 0, fixed: x.pay === "fixed" ? x.fixed : 0, days: x.type === "day" ? x.days.map(Number) : [], dates: x.type === "holiday" ? dates : [], from: x.type === "timeOfDay" ? from : "", to: x.type === "timeOfDay" ? to : "" };
        QB.mut(function (st) { if (r) Object.assign(TS.byId(st.settings.pre.rules, r.id), rec); else st.settings.pre.rules.push(Object.assign({ id: QB.nextId("pr") }, rec)); });
        QB.toast(r ? "Rule saved." : "Rule added.");
      } });
  }
  QB.act("prAdd", function () { ruleForm(null); });
  QB.act("prEdit", function (el) { ruleForm(TS.byId(QB.st().settings.pre.rules, el.getAttribute("data-id"))); });
  QB.act("prDup", function (el) { var r = TS.byId(QB.st().settings.pre.rules, el.getAttribute("data-id")); QB.mut(function (st) { st.settings.pre.rules.push(Object.assign(TS.clone(r), { id: QB.nextId("pr"), name: r.name + " (copy)" })); }); QB.toast("Rule duplicated."); });
  QB.act("prDel", function (el) {
    var id = el.getAttribute("data-id"), pre = QB.st().settings.pre, r = TS.byId(pre.rules, id), used = pre.sets.filter(function (x) { return x.ruleIds.indexOf(id) !== -1; });
    QB.confirm({ title: "Delete " + r.name + "?", message: used.length ? "It is removed from " + used.map(function (x) { return x.name; }).join(", ") + "." : "No set uses it.", confirmLabel: "Delete", danger: true }).then(function (ok) { if (!ok) return; QB.mut(function (st) { st.settings.pre.rules = st.settings.pre.rules.filter(function (x) { return x.id !== id; }); st.settings.pre.sets.forEach(function (x) { x.ruleIds = x.ruleIds.filter(function (q) { return q !== id; }); }); }); QB.toast("Rule deleted."); });
  });
  function setsHtml(pre) {
    return h`<div class="qb-toolbar"><span class="qb-sub">A set is a group of rules. Set one as the default for people without an assignment.</span><span class="qb-spacer"></span>${QB.btn("Add set", "psAdd", {}, { kind: "primary", icon: "plus" })}</div><div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Set</th><th>Rules</th><th>People</th><th></th></tr></thead><tbody>${pre.sets.map(function (x) { var n = QB.users().filter(function (u) { return (pre.assignedSets[u.id] || (pre.sets.filter(function (q) { return q.isDefault; })[0] || {}).id) === x.id; }).length; return h`<tr><td><strong>${x.name}</strong> ${x.isDefault ? TS.ui.badge("Default", "blue") : ""}</td><td>${x.ruleIds.map(function (id) { return (TS.byId(pre.rules, id) || {}).name; }).join(", ") || h`<span class="qb-sub">No rules</span>`}</td><td>${n}</td><td class="qb-rowact">${QB.iconBtn("edit", "psEdit", { id: x.id }, "Edit " + x.name)}${QB.iconBtn("trash", "psDel", { id: x.id }, "Delete " + x.name)}</td></tr>`; })}</tbody></table></div>`;
  }
  function setForm(x) {
    var pre = QB.st().settings.pre;
    QB.formModal({ title: x ? "Edit set" : "Add set", values: x ? { name: x.name, ruleIds: x.ruleIds.slice(), isDefault: x.isDefault } : { name: "", ruleIds: [], isDefault: false }, fields: [{ k: "name", label: "Set name", required: true, maxlength: 40 }, { k: "ruleIds", label: "Rules in this set", type: "multicheck", options: pre.rules.map(function (r) { return { value: r.id, label: r.name + " (" + ruleText(r) + ")" }; }) }, { k: "isDefault", label: "Use as the default set", type: "checkbox" }], onSubmit: function (v) {
      if (pre.sets.some(function (q) { return q.id !== (x && x.id) && q.name.toLowerCase() === v.name.toLowerCase(); })) return "A set with that name already exists.";
      if (x && x.isDefault && !v.isDefault) return "There must always be a default set. Make another set the default instead.";
      QB.mut(function (st) { var p = st.settings.pre; var rec = x ? TS.byId(p.sets, x.id) : { id: QB.nextId("ps") }; rec.name = v.name; rec.ruleIds = v.ruleIds; if (v.isDefault) p.sets.forEach(function (q) { q.isDefault = false; }); rec.isDefault = !!v.isDefault || (!x && !p.sets.length); if (!x) p.sets.push(rec); });
      QB.toast(x ? "Set saved." : "Set added.");
    } });
  }
  QB.act("psAdd", function () { setForm(null); });
  QB.act("psEdit", function (el) { setForm(TS.byId(QB.st().settings.pre.sets, el.getAttribute("data-id"))); });
  QB.act("psDel", function (el) {
    var id = el.getAttribute("data-id"), pre = QB.st().settings.pre, x = TS.byId(pre.sets, id);
    if (x.isDefault) return QB.err("The default set can't be deleted. Make another set the default first.");
    QB.confirm({ title: "Delete " + x.name + "?", message: "People assigned to it move to the default set.", confirmLabel: "Delete", danger: true }).then(function (ok) { if (!ok) return; QB.mut(function (st) { var p = st.settings.pre; p.sets = p.sets.filter(function (q) { return q.id !== id; }); Object.keys(p.assignedSets).forEach(function (u) { if (p.assignedSets[u] === id) delete p.assignedSets[u]; }); }); QB.toast("Set deleted."); });
  });
  function assignHtml(pre) {
    var def = pre.sets.filter(function (x) { return x.isDefault; })[0];
    var opts = pre.sets.map(function (x) { return { value: x.id, label: x.name + (x.isDefault ? " (default)" : "") }; });
    return h`<p class="qb-sub">Team members without a choice use ${def ? def.name : "no set"}. Exempt people never get overtime.</p><div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Team member</th><th>Overtime exempt</th><th>Set</th></tr></thead><tbody>${QB.users().map(function (u) { return h`<tr><td>${u.name}</td><td>${u.exempt ? "Yes" : "No"}</td><td>${QB.sel(opts, pre.assignedSets[u.id] || (def && def.id), { chg: "prAssign", user: u.id }, "qb-sel-sm")}</td></tr>`; })}</tbody></table></div>`;
  }
  QB.chgh("prAssign", function (el) { var uid = el.getAttribute("data-user"), v = el.value; QB.mut(function (st) { var p = st.settings.pre, def = p.sets.filter(function (x) { return x.isDefault; })[0]; if (def && def.id === v) delete p.assignedSets[uid]; else p.assignedSets[uid] = v; }); QB.toast("Assigned."); });

  /* ---------------- Breaks ---------------- */
  S.add({ id: "breaks", group: "Time tracking", label: "Breaks", show: function () { return QB.addon("breaks"); }, render: function () {
    var s = QB.st(), rules = s.settings.breakRules;
    return h`<div class="qb-toolbar"><span class="qb-sub">Automatic breaks are taken out of long shifts. Manual breaks are started by the team member.</span><span class="qb-spacer"></span>${QB.btn("Add break rule", "brAdd", {}, { kind: "primary", icon: "plus" })}</div><div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Name</th><th>Type</th><th>Length</th><th>Applies to</th><th></th></tr></thead><tbody>${rules.map(function (r) { var who = r.groups.length || r.users.length ? r.groups.map(function (g) { return (TS.byId(s.groups, g) || {}).name; }).concat(r.users.map(QB.userName)).join(", ") : "Everyone"; return h`<tr><td><strong>${r.name}</strong></td><td>${r.kind === "auto" ? "Automatic after " + r.afterHours + " h" : "Manual"} \u00b7 ${r.paid ? "Paid" : "Unpaid"}${r.autoReturn ? " \u00b7 auto return" : ""}</td><td>${r.lengthMin} min</td><td>${who}<div class="qb-sub">${r.days.length === 7 ? "Every day" : r.days.map(function (d) { return DAYS[d].label; }).join(", ")}</div></td><td class="qb-rowact">${QB.iconBtn("edit", "brEdit", { id: r.id }, "Edit " + r.name)}${QB.iconBtn("trash", "brDel", { id: r.id }, "Delete " + r.name)}</td></tr>`; })}</tbody></table></div>`;
  } });
  function breakForm(r) {
    var s = QB.st();
    var v = r ? { name: r.name, kind: r.kind, paid: r.paid ? "1" : "", lengthMin: r.lengthMin, afterHours: r.afterHours, placeAfterHours: r.placeAfterHours, days: r.days.slice(), groups: r.groups.slice(), users: r.users.slice(), autoReturn: r.autoReturn, cantEndEarly: r.cantEndEarly } : { name: "", kind: "manual", paid: "", lengthMin: 30, afterHours: 6, placeAfterHours: 4, days: [1, 2, 3, 4, 5], groups: [], users: [], autoReturn: false, cantEndEarly: false };
    QB.formModal({ title: r ? "Edit break rule" : "Add break rule", size: "md", values: v, fields: [
      { k: "name", label: "Name", required: true, maxlength: 30, half: true }, { k: "kind", label: "Type", type: "select", options: [{ value: "manual", label: "Manual (team member starts it)" }, { value: "auto", label: "Automatic (added to long shifts)" }], half: true }, { k: "paid", label: "Paid break", type: "checkbox" },
      { k: "lengthMin", label: "Length (minutes)", type: "number", min: 1, max: 240, required: true, half: true }, { k: "afterHours", label: "Add after this many hours worked", type: "number", min: 0.5, max: 24, step: "0.25", half: true }, { k: "placeAfterHours", label: "Place it this many hours into the shift", type: "number", min: 0, max: 24, step: "0.25" },
      { k: "cantEndEarly", label: "Break can't be ended early", type: "checkbox" }, { k: "autoReturn", label: "Clock the person back in when the break time is up", type: "checkbox" },
      { k: "days", label: "Days", type: "multicheck", options: DAYS }, { k: "groups", label: "Only these groups (none = everyone)", type: "multicheck", options: s.groups.map(function (g) { return { value: g.id, label: g.name }; }) }, { k: "users", label: "Only these people", type: "multicheck", options: QB.users().map(function (u) { return { value: u.id, label: u.name }; }) }],
      onOpen: function (hd) { var b = hd.body; function sync() { var a = b.querySelector('[name="kind"]').value === "auto"; ["afterHours", "placeAfterHours"].forEach(function (k) { b.querySelector('[data-field="' + k + '"]').hidden = !a; }); b.querySelector('[data-field="cantEndEarly"]').hidden = a; } b.addEventListener("change", sync); sync(); },
      onSubmit: function (x) {
        if (!x.days.length) return "Choose at least one day.";
        if (x.kind === "auto" && x.placeAfterHours > x.afterHours) return "The break can't start after the point where it is added.";
        var rec = { name: x.name, kind: x.kind, paid: !!x.paid, lengthMin: x.lengthMin, afterHours: x.kind === "auto" ? x.afterHours : 0, placeAfterHours: x.kind === "auto" ? x.placeAfterHours || 0 : 0, days: x.days.map(Number), groups: x.groups, users: x.users, autoReturn: !!x.autoReturn, cantEndEarly: x.kind === "manual" && !!x.cantEndEarly };
        QB.mut(function (st) { if (r) Object.assign(TS.byId(st.settings.breakRules, r.id), rec); else st.settings.breakRules.push(Object.assign({ id: QB.nextId("br") }, rec)); });
        QB.toast(r ? "Break rule saved." : "Break rule added.");
      } });
  }
  QB.act("brAdd", function () { breakForm(null); });
  QB.act("brEdit", function (el) { breakForm(TS.byId(QB.st().settings.breakRules, el.getAttribute("data-id"))); });
  QB.act("brDel", function (el) { var id = el.getAttribute("data-id"), r = TS.byId(QB.st().settings.breakRules, id); QB.confirm({ title: "Delete " + r.name + "?", message: "Breaks already recorded stay on timesheets.", confirmLabel: "Delete", danger: true }).then(function (ok) { if (!ok) return; QB.mut(function (st) { st.settings.breakRules = st.settings.breakRules.filter(function (x) { return x.id !== id; }); }); QB.toast("Break rule deleted."); }); });
})();
