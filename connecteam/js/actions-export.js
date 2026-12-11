/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: exports (Payroll Totals, Timesheets, Custom templates, PDF), the export dropdown,
 * and the payroll integration push flow with sync log.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var K = CT.K;

  function nameParts(u) { var p = u.name.split(" "); return { first: p[0], last: p.slice(1).join(" ") }; }
  function fmtH(min, o) {
    var t = (o && o.timeFormat) || CT.S().company.exportFormat;
    if (t === "decimal" || t === "dec") return Math.round((min / 60) * Math.pow(10, (o && o.decimals) || 2)) / Math.pow(10, (o && o.decimals) || 2);
    return CT.hrs(min, "hm");
  }
  function usersFor(clock, period, uids) {
    var rows = C.summaryRows(clock.id, period.start, period.end, null);
    return rows.filter(function (r) { return !uids || !uids.length || uids.indexOf(r.user.id) !== -1; });
  }
  function ruleList(rows) {
    var ids = {};
    rows.forEach(function (r) { Object.keys(r.totals.buckets).concat(Object.keys(r.totals.additional)).forEach(function (k) { ids[k] = true; }); });
    return Object.keys(ids).map(C.rule).filter(function (r) { return r && r.type !== "regular"; });
  }
  function fname(base, period, ext) { return base + "_" + period.start + "_to_" + period.end + "." + ext; }

  /* ---------------- builders ---------------- */
  CT.buildPayrollTotals = function (clock, period, uids, o) {
    var opts = o || {};
    var rows = usersFor(clock, period, uids);
    var rules = ruleList(rows);
    var pay = CT.canSeePay();
    var headers = ["Employee ID", "First name", "Last name", "Department", "Pay type", "Regular hours"].concat(rules.map(function (r) { return r.name + " hours"; }), ["Paid time off hours", "Unpaid time off hours", "Total paid hours"], pay ? ["Total pay"] : []);
    var out = rows.filter(function (r) { return opts.noEntries || r.totals.paidMin > 0 || r.totals.ptoUnpaidMin > 0; }).map(function (r) {
      var np = nameParts(r.user);
      var t = r.totals;
      return [r.user.empNo, np.first, np.last, r.user.dept || "", r.user.payType || "", fmtH(t.regMin, opts)].concat(rules.map(function (x) { return fmtH((t.buckets[x.id] || 0) + (t.additional[x.id] || 0), opts); }), [fmtH(t.ptoPaidMin, opts), fmtH(t.ptoUnpaidMin, opts), fmtH(t.paidMin, opts)], pay ? [Math.round((t.pay + t.ptoPay) * 100) / 100] : []);
    });
    return { headers: headers, rows: out };
  };
  CT.buildTimesheets = function (clock, period, uids, o) {
    var opts = o || {};
    var rows = usersFor(clock, period, uids);
    var pay = CT.canSeePay() && opts.rates;
    var headers = ["User", "Date", "Entry type", "Job", "Sub-job", "Start", "End", "Hours", "Break", "Employee note", "Manager note", "Clock-in location", "Clock-out location", "Device"];
    if (opts.userFields) headers.splice(1, 0, "Employee ID", "Department");
    if (pay) headers.push("Hourly rate");
    if (opts.schedTitles) headers.push("Scheduled shift");
    var fields = clock.settings.shiftEntries.fields;
    fields.forEach(function (f) { headers.push(f.name); });
    var out = [];
    rows.forEach(function (r) {
      var any = false;
      D.range(period.start, period.end).forEach(function (date) {
        C.entriesOn(r.user.id, date).forEach(function (e) {
          any = true;
          var br = e.type === "break";
          var rule = br ? C.breakRule(e.breakId) : null;
          var row = [r.user.name, opts.dayName ? D.fmt(date, "ddd MMM D, YYYY") : date, br ? "Break" : "Shift", br ? "" : CT.job(e.jobId) ? CT.job(e.jobId).name : "", br || !e.subJobId ? "" : CT.job(e.subJobId) ? CT.job(e.subJobId).name : "", D.fmtTime(e.start), e.end ? D.fmtTime(e.end) : "", fmtH(C.entryMin(e), opts), br ? rule ? rule.name + (rule.paid ? " (paid)" : " (unpaid)") : "Break" : "", e.employeeNote || "", e.managerNote || "", e.startLoc ? C.locText(e.startLoc) : "", e.endLoc ? C.locText(e.endLoc) : "", opts.device ? CT.deviceLabel(e.dev) : CT.deviceLabel(e.dev)];
          if (opts.userFields) row.splice(1, 0, r.user.empNo, r.user.dept || "");
          if (pay) { var rt = C.hourly(r.user.id, date, e.jobId); row.push(rt == null ? "" : rt); }
          if (opts.schedTitles) row.push(C.schedFor(r.user.id, date, true).map(function (x) { return x.title; }).join("; "));
          fields.forEach(function (f) { row.push(e.att && e.att[f.id] != null ? e.att[f.id] : ""); });
          out.push(row);
        });
      });
      if (!any && opts.noEntries) out.push([r.user.name, period.start, "", "", "", "", "", 0, "", "", "", "", "", ""].concat(new Array(headers.length - 14).fill("")));
    });
    return { headers: headers, rows: out };
  };
  CT.buildFromTemplate = function (clock, period, uids, tpl) {
    var rows = usersFor(clock, period, uids);
    var cols = tpl.columns.filter(function (c) { return c.on; });
    var o = { timeFormat: tpl.timeFormat, decimals: tpl.decimals };
    var get = {
      first: function (r) { return nameParts(r.user).first; }, last: function (r) { return nameParts(r.user).last; }, empNo: function (r) { return r.user.empNo; }, email: function (r) { return r.user.email; },
      regular: function (r) { return fmtH(r.totals.regMin, o); }, overtime: function (r) { return fmtH(r.totals.otMin, o); }, pto: function (r) { return fmtH(r.totals.ptoPaidMin, o); },
      total: function (r) { return fmtH(r.totals.paidMin, o); }, pay: function (r) { return Math.round((r.totals.pay + r.totals.ptoPay) * 100) / 100; }, dept: function (r) { return r.user.dept || ""; },
    };
    return { headers: cols.map(function (c) { return c.label; }), rows: rows.filter(function (r) { return r.totals.paidMin > 0; }).map(function (r) { return cols.map(function (c) { return get[c.key] ? get[c.key](r) : ""; }); }) };
  };

  function logExport(clock, period, kind, format, filename, count) {
    CT.mut(function (S) {
      S.exportsLog.unshift({ id: CT.nid("ex"), at: CT.now(), by: CT.meId(), kind: kind, format: format, clockId: clock.id, periodStart: period.start, periodEnd: period.end, filename: filename, count: count });
      CT.audit("Exported " + kind, clock.name, filename + " (" + format + ")");
    }, { silent: true });
  }
  function sendFile(name, fmt, built) {
    if (fmt === "csv") { var csv = TS.csv(built.rows, built.headers); CT.downloadBlob(name, new Blob([csv], { type: "text/csv;charset=utf-8" }), csv); }
    else { var xml = CT.sheetXml(name.replace(/\.[a-z]+$/, ""), built.headers, built.rows); CT.downloadBlob(name, new Blob([xml], { type: "application/vnd.ms-excel" }), xml); }
  }
  /** kind: "payroll" | "timesheets" | template object */
  CT.exportTimesheets = function (clock, period, uids, fmt, kind, o) {
    if (!CT.can("exportTimesheets", { actor: CT.meId(), clockId: clock.id })) { CT.err("You don't have the \u201cExport timesheets\u201d permission."); return; }
    if (!CT.gate("export")) return;
    var built;
    var base;
    if (kind && typeof kind === "object") { built = CT.buildFromTemplate(clock, period, uids, kind); base = kind.name.replace(/\W+/g, "_"); }
    else if (kind === "payroll") { built = CT.buildPayrollTotals(clock, period, uids, o); base = "Payroll_Totals"; }
    else { built = CT.buildTimesheets(clock, period, uids, o); base = "Timesheets"; }
    var name = fname(base, period, fmt === "csv" ? "csv" : "xls");
    if (!built.rows.length) { CT.err("There is nothing to export for this selection and pay period."); return; }
    sendFile(name, fmt, built);
    logExport(clock, period, typeof kind === "object" ? "Custom export" : kind === "payroll" ? "Payroll Totals" : "Timesheets", fmt === "csv" ? "CSV" : "Excel", name, built.rows.length);
    CT.toast("Exported " + name + " (" + built.rows.length + " rows).");
  };

  /* ---------------- tiny PDF writer (text only, ASCII) ---------------- */
  function pdfAscii(s) { return String(s).replace(/[\u2013\u2014]/g, "-").replace(/\u00b7/g, "|").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[^\x20-\x7e]/g, "").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)"); }
  CT.pdf = function (pages) {
    var objs = [];
    function add(s) { objs.push(s); return objs.length; }
    add("<< /Type /Catalog /Pages 2 0 R >>");
    add("");
    var font = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    var kids = [];
    pages.forEach(function (lines) {
      var y = 760;
      var content = "BT /F1 9 Tf 40 " + y + " Td 12 TL\n" + lines.map(function (l) { return "(" + pdfAscii(l) + ") Tj T*"; }).join("\n") + "\nET";
      var cid = add("<< /Length " + content.length + " >>\nstream\n" + content + "\nendstream");
      var pid = add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents " + cid + " 0 R /Resources << /Font << /F1 " + font + " 0 R >> >> >>");
      kids.push(pid + " 0 R");
    });
    objs[1] = "<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + kids.length + " >>";
    var out = "%PDF-1.4\n";
    var offs = [];
    objs.forEach(function (o, i) { offs.push(out.length); out += i + 1 + " 0 obj\n" + o + "\nendobj\n"; });
    var xref = out.length;
    out += "xref\n0 " + (objs.length + 1) + "\n0000000000 65535 f \n" + offs.map(function (o) { return ("0000000000" + o).slice(-10) + " 00000 n \n"; }).join("") + "trailer\n<< /Size " + (objs.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF";
    return out;
  };
  function sheetLines(clock, uid, period) {
    var u = CT.user(uid);
    var ts = C.timesheet(uid, period.start, period.end);
    var t = ts.totals;
    var lines = ["Timesheet: " + u.name + " (" + u.empNo + ")", clock.name + " | " + C.periodLabel(period), "Exported " + D.fmt(CT.now(), "MMM D, YYYY h:mm A") + " by " + CT.userName(CT.meId()), ""];
    lines.push("Total paid hours " + CT.hrs(t.paidMin) + "   Regular " + CT.hrs(t.regMin) + "   Overtime " + CT.hrs(t.otMin) + "   PTO " + CT.hrs(t.ptoPaidMin));
    lines.push("");
    lines.push("Date            Type    Job                         Start     End       Hours");
    ts.days.forEach(function (d) {
      var es = d.entries;
      if (!es.length) { if (d.timeOff.approved.length) lines.push(D.fmt(d.date, "ddd MMM D").padEnd(16) + "Time off " + d.timeOff.approved.map(function (x) { return x.policy ? x.policy.name : ""; }).join(", ")); return; }
      es.forEach(function (e) {
        lines.push((D.fmt(d.date, "ddd MMM D")).padEnd(16) + (e.type === "break" ? "Break" : "Shift").padEnd(8) + CT.entryJobText(e).slice(0, 26).padEnd(28) + D.fmtTime(e.start).padEnd(10) + (e.end ? D.fmtTime(e.end) : "-").padEnd(10) + CT.hrs(C.entryMin(e)));
      });
      lines.push("                Day total " + CT.hrs(d.day.net));
    });
    return lines.slice(0, 58);
  }
  CT.exportPdf = function (clock, period, uids, multi) {
    if (!CT.gate("export")) return;
    var list = uids && uids.length ? uids : usersFor(clock, period, null).map(function (r) { return r.user.id; });
    if (!list.length) { CT.err("Select at least one user."); return; }
    if (multi || list.length === 1) {
      if (list.length === 1) {
        var txt = CT.pdf([sheetLines(clock, list[0], period)]);
        var n = "Timesheet_" + CT.user(list[0]).name.replace(/\W+/g, "_") + "_" + period.start + ".pdf";
        CT.downloadBlob(n, new Blob([txt], { type: "application/pdf" }), sheetLines(clock, list[0], period).join("\n"));
        logExport(clock, period, "Timesheet PDF", "PDF", n, 1);
        CT.toast("Exported " + n + ".");
        return;
      }
      var files = list.map(function (id) { return { name: "Timesheet_" + CT.user(id).name.replace(/\W+/g, "_") + "_" + period.start + ".pdf", text: CT.pdf([sheetLines(clock, id, period)]) }; });
      var zn = "Timesheets_PDF_" + period.start + ".zip";
      CT.downloadBlob(zn, CT.zip(files), files.map(function (f) { return f.name; }).join("\n"));
      logExport(clock, period, "Timesheets (multiple PDFs)", "ZIP", zn, files.length);
      CT.toast("Exported " + files.length + " PDFs in " + zn + ".");
      return;
    }
    var pages = list.map(function (id) { return sheetLines(clock, id, period); });
    var pn = "Timesheets_" + period.start + "_to_" + period.end + ".pdf";
    CT.downloadBlob(pn, new Blob([CT.pdf(pages)], { type: "application/pdf" }), pages[0].join("\n"));
    logExport(clock, period, "Timesheets PDF", "PDF", pn, list.length);
    CT.toast("Exported " + pn + " (" + list.length + " pages).");
  };

  /* ---------------- export dropdown ---------------- */
  CT.on("exportMenu", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var period = CT.curPeriod(clock.id);
    var me = CT.meId();
    if (!CT.can("exportTimesheets", { actor: me, clockId: clock.id })) { CT.err("You don't have the \u201cExport timesheets\u201d permission."); return; }
    var connected = K.PAYROLL_PROVIDERS.filter(function (p) { return CT.S().payrollInt[p.id] && CT.S().payrollInt[p.id].connected; });
    var items = [
      { label: "Payroll Totals (Excel)", onClick: function () { CT.exportTimesheets(clock, period, null, "xls", "payroll"); } },
      { label: "Payroll Totals (CSV)", onClick: function () { CT.exportTimesheets(clock, period, null, "csv", "payroll"); } },
      { label: "Timesheets (Excel)", onClick: function () { CT.timesheetExportOptions(clock, period, "xls"); } },
      { label: "Timesheets (CSV)", onClick: function () { CT.timesheetExportOptions(clock, period, "csv"); } },
      { label: "All timesheets as PDF", onClick: function () { CT.exportPdf(clock, period, null, false); } },
      { divider: true },
      { label: "Custom export\u2026" + (CT.plan.has("customExport") ? "" : " (Advanced)"), onClick: function () { if (CT.gate("customExport")) CT.customExportModal(clock, period); } },
      { label: "Scheduled vs actual (Excel)" + (CT.plan.has("schedVsActual") ? "" : " (Advanced)"), onClick: function () { if (CT.gate("schedVsActual")) CT.schedVsActual(clock, period); } },
      { divider: true },
      { label: connected.length ? "Export to payroll" : "Connect a payroll integration\u2026", onClick: function () { connected.length ? CT.payrollExportFlow(clock, period) : CT.go("settings/integrations"); } },
      { label: "Export history", onClick: function () { CT.exportHistory(); } },
    ];
    TS.ui.menu(el, items, { align: "right", width: 260 });
  });
  CT.timesheetExportOptions = function (clock, period, fmt) {
    var S = CT.S();
    var saved = (CT.V.exportOpts = CT.V.exportOpts || {});
    CT.form({
      title: "Export timesheets",
      intro: "Choose what goes into the file for " + C.periodLabel(period) + ".",
      fields: K.TS_EXPORT_OPTIONS.filter(function (x) { return x.id !== "layers" || CT.plan.has("shiftEntries"); }).map(function (x) { return { name: x.id, label: x.label, type: "checkbox", value: !!saved[x.id], show: function () { return true; } }; }),
      submitLabel: "Export",
      onSubmit: function (v) { CT.V.exportOpts = v; CT.exportTimesheets(clock, period, null, fmt, "timesheets", v); return true; },
    });
  };
  CT.schedVsActual = function (clock, period) {
    var rows = [];
    usersFor(clock, period, null).forEach(function (r) {
      D.range(period.start, period.end).forEach(function (date) {
        var sched = C.schedMin(r.user.id, date);
        var d = C.day(r.user.id, date);
        if (!sched && !d.net) return;
        rows.push([r.user.name, date, CT.hrs(sched, "hm"), CT.hrs(d.net, "hm"), (d.net - sched >= 0 ? "+" : "-") + CT.hrs(Math.abs(d.net - sched), "hm"), C.schedFor(r.user.id, date, true).map(function (x) { return x.title; }).join("; ")]);
      });
    });
    var built = { headers: ["User", "Date", "Scheduled hours", "Worked hours", "Difference", "Scheduled shifts"], rows: rows };
    if (!rows.length) { CT.err("No scheduled or worked time in this period."); return; }
    var n = fname("Scheduled_vs_actual", period, "xls");
    sendFile(n, "xls", built);
    logExport(clock, period, "Scheduled vs actual", "Excel", n, rows.length);
    CT.toast("Exported " + n + ".");
  };
  CT.exportHistory = function () {
    var list = CT.S().exportsLog;
    CT.layer({ title: "Export history", size: "lg", body: list.length ? h`<div class="ct-tablewrap"><table class="ct-table ct-table-s" data-testid="export-history"><thead><tr><th>When</th><th>By</th><th>Export</th><th>Format</th><th>File</th><th class="ct-r">Rows</th></tr></thead><tbody>${list.map(function (x) { return h`<tr><td>${D.fmt(x.at, "MMM D, h:mm A")}</td><td>${CT.userName(x.by)}</td><td>${x.kind}</td><td>${x.format}</td><td>${x.filename}</td><td class="ct-r">${x.count}</td></tr>`; })}</tbody></table></div>` : CT.empty("download", "No exports yet", "Files you export appear here."), actions: [{ label: "Close", primary: true }] });
  };

  /* ---------------- custom export templates ---------------- */
  var ALL_COLS = [["first", "first_name"], ["last", "last_name"], ["empNo", "employee_id"], ["email", "email"], ["dept", "department"], ["regular", "regular_hours"], ["overtime", "overtime_hours"], ["pto", "paid_time_off"], ["total", "total_paid_hours"], ["pay", "total_pay"]];
  CT.customExportModal = function (clock, period) {
    var tpls = CT.S().exportTemplates;
    CT.layer({ title: "Custom export", size: "md", body: h`<p class="ct-hint">Pick a saved template, or build a new one with your own column names for any payroll system.</p>${tpls.length ? h`<ul class="ct-list">${tpls.map(function (t) { return h`<li><span><strong>${t.name}</strong><small>${t.type} \u00b7 ${t.columns.filter(function (c) { return c.on; }).length} columns \u00b7 ${t.timeFormat === "decimal" ? "decimal hours" : "hh:mm"}</small></span><span><button type="button" class="ts-btn ts-btn-primary" data-a="tplRun" data-id="${t.id}" data-clock="${clock.id}">Export CSV</button> ${CT.iconBtnHtml("pen", "tplEdit", "Edit " + t.name, 'data-id="' + t.id + '"')}${CT.iconBtnHtml("trash", "tplDel", "Delete " + t.name, 'data-id="' + t.id + '"')}</span></li>`; })}</ul>` : CT.empty("file", "No templates yet", "Create one to export exactly the columns your payroll provider expects.")}<button type="button" class="ts-btn" data-a="tplNew">${CT.i("plus", 14)} New template</button>`, actions: [{ label: "Close", primary: true }] });
  };
  CT.iconBtnHtml = function (icon, act, label, attrs) { return CT.w.iconBtn(icon, act, label, attrs); };
  CT.on("tplRun", function (el) {
    var t = CT.S().exportTemplates.filter(function (x) { return x.id === el.getAttribute("data-id"); })[0];
    var clock = CT.clock(el.getAttribute("data-clock"));
    if (t) CT.exportTimesheets(clock, CT.curPeriod(clock.id), null, "csv", t);
  });
  CT.on("tplDel", function (el) {
    var id = el.getAttribute("data-id");
    CT.ask({ title: "Delete this template?", confirmLabel: "Delete", danger: true }).then(function (y) { if (y) { CT.mut(function (S) { S.exportTemplates = S.exportTemplates.filter(function (x) { return x.id !== id; }); }); CT.toast("Template deleted."); } });
  });
  function tplForm(t) {
    var cols = ALL_COLS.map(function (c) { var ex = t && t.columns.filter(function (x) { return x.key === c[0]; })[0]; return ex ? ex : { key: c[0], label: c[1], on: false }; });
    CT.form({
      title: t ? "Edit template" : "New export template",
      size: "lg",
      fields: [
        { name: "name", label: "Template name", required: true, value: t ? t.name : "", maxlength: 40 },
        { name: "timeFormat", label: "Hours format", type: "select", options: [{ value: "decimal", label: "Decimal (7.50)" }, { value: "hm", label: "Hours:minutes (7:30)" }], value: t ? t.timeFormat : "decimal", half: true },
        { name: "decimals", label: "Decimals", type: "number", min: 0, max: 4, value: t ? t.decimals : 2, half: true },
      ].concat(cols.map(function (c) { return { name: "on_" + c.key, label: "Include " + c.key, type: "checkbox", value: c.on, half: true }; }), cols.map(function (c) { return { name: "lb_" + c.key, label: "Header for " + c.key, value: c.label, half: true, maxlength: 40 }; })),
      onSubmit: function (v) {
        var columns = cols.map(function (c) { return { key: c.key, label: v["lb_" + c.key] || c.label, on: !!v["on_" + c.key] }; });
        if (!columns.some(function (c) { return c.on; })) return "Turn on at least one column.";
        CT.mut(function (S) {
          if (t) { var x = S.exportTemplates.filter(function (y) { return y.id === t.id; })[0]; Object.assign(x, { name: v.name, timeFormat: v.timeFormat, decimals: v.decimals, columns: columns }); }
          else S.exportTemplates.push({ id: CT.nid("xt"), name: v.name, type: "Payroll Totals", format: "none", decimals: v.decimals, timeFormat: v.timeFormat, columns: columns });
        });
        CT.toast("Template saved.");
        return true;
      },
    });
  }
  CT.on("tplNew", function () { tplForm(null); });
  CT.on("tplEdit", function (el) { tplForm(CT.S().exportTemplates.filter(function (x) { return x.id === el.getAttribute("data-id"); })[0]); });

  /* ---------------- payroll integration push ---------------- */
  function providerPayload(p, rows, period, int) {
    var skip = int.skipUsers || [];
    var people = rows.filter(function (r) { return skip.indexOf(r.user.id) === -1; });
    if (p.file === "csv") {
      var codes = p.id.indexOf("adp") === 0 ? { reg: "REG", ot: "OT", dt: "DT", pto: "PTO" } : { reg: "Regular", ot: "Overtime", dt: "Double OT", pto: "PTO" };
      var rowsOut = [];
      people.forEach(function (r) {
        var t = r.totals;
        rowsOut.push([r.user.empNo, r.user.name, codes.reg, fmtH(t.regMin, { timeFormat: "decimal", decimals: 2 })]);
        if (t.otMin) rowsOut.push([r.user.empNo, r.user.name, codes.ot, fmtH(t.otMin, { timeFormat: "decimal", decimals: 2 })]);
        if (t.ptoPaidMin) rowsOut.push([r.user.empNo, r.user.name, codes.pto, fmtH(t.ptoPaidMin, { timeFormat: "decimal", decimals: 2 })]);
      });
      return { name: p.id + "_hours_" + period.start + ".csv", text: TS.csv(rowsOut, ["Employee ID", "Name", "Earnings code", "Hours"]), mime: "text/csv", count: people.length };
    }
    if (p.file === "iif") {
      var lines = ["!TIMEACT\tDATE\tJOB\tEMP\tITEM\tDURATION\tNOTE"];
      people.forEach(function (r) { D.range(period.start, period.end).forEach(function (d) { var m = C.day(r.user.id, d).net; if (m) lines.push("TIMEACT\t" + d + "\t\t" + r.user.name + "\tHourly\t" + CT.hrs(m, "hm") + "\t"); }); });
      return { name: "QuickBooks_Desktop_" + period.start + ".iif", text: lines.join("\n"), mime: "text/plain", count: people.length };
    }
    var body = { provider: p.id, payroll_period: { start: period.start, end: period.end }, jobMode: int.jobMode, employees: people.map(function (r) {
      var t = r.totals;
      var obj = { employee_ref: int.users[r.user.id], name: r.user.name, regular_hours: fmtH(t.regMin, { timeFormat: "decimal", decimals: 2 }), overtime_hours: fmtH(t.otMin, { timeFormat: "decimal", decimals: 2 }), total_hours: fmtH(t.paidMin, { timeFormat: "decimal", decimals: 2 }) };
      if (p.pto.length) obj.paid_time_off = fmtH(t.ptoPaidMin, { timeFormat: "decimal", decimals: 2 });
      if (int.jobMode && int.jobMode !== "Don't include jobs") {
        var byJob = {};
        C.entriesIn(r.user.id, period.start, period.end).filter(function (e) { return e.type === "shift" && e.end; }).forEach(function (e) { var k = int.jobMode === "By job and sub-job" && e.subJobId ? (int.jobs[e.jobId] || e.jobId) + "/" + e.subJobId : int.jobs[e.jobId] || e.jobId; byJob[k] = (byJob[k] || 0) + C.entryMin(e); });
        obj.jobs = Object.keys(byJob).map(function (k) { return { job: k, hours: fmtH(byJob[k], { timeFormat: "decimal", decimals: 2 }) }; });
      }
      return obj;
    }) };
    return { name: p.id + "_payload_" + period.start + ".json", text: JSON.stringify(body, null, 2), mime: "application/json", count: people.length };
  }
  CT.providerPayload = providerPayload;

  /** Pick a connected provider (if more than one), check readiness, push, log. */
  CT.payrollExportFlow = function (clock, period, preset) {
    var S = CT.S();
    var connected = K.PAYROLL_PROVIDERS.filter(function (p) { return S.payrollInt[p.id] && S.payrollInt[p.id].connected; });
    if (!CT.can("exportTimesheets", { actor: CT.meId(), clockId: clock.id }) || !CT.can("integrations", { actor: CT.meId() })) { CT.err("Only an admin with the \u201cExport timesheets\u201d permission can push to payroll."); return; }
    if (!CT.gate("payrollIntegration")) return;
    if (!connected.length) { CT.go("settings/integrations"); return; }
    var pick = preset || connected[0].id;
    var prep = C.prep(clock.id, period);
    var rows = usersFor(clock, period, null).filter(function (r) { return r.totals.paidMin > 0; });
    var notApproved = rows.filter(function (r) { var st = C.periodStatus(r.user.id, period.start); return CT.cfg(clock.id).payroll.approvalOn && !st.approved; });
    var unresolved = prep.issues.length;
    CT.form({
      title: "Export to payroll",
      size: "md",
      intro: h`<p>${C.periodLabel(period)} \u00b7 ${rows.length} users with hours</p>${prep.missing.length || notApproved.length || unresolved ? h`<div class="ct-warnbox">${CT.i("alertCircle", 15)} <div><strong>Before exporting payroll</strong><ul>${prep.missing.length ? h`<li>${CT.plural(prep.missing.length, "user")} with missing info</li>` : ""}${notApproved.length ? h`<li>${CT.plural(notApproved.length, "timesheet")} not approved yet</li>` : ""}${unresolved ? h`<li>${CT.plural(unresolved, "unresolved timesheet issue")}</li>` : ""}</ul></div></div>` : h`<div class="ct-okbox">${CT.i("checkCircle", 15)} Every timesheet is approved and clear of issues.</div>`}`,
      fields: [
        { name: "provider", label: "Send to", type: "select", options: connected.map(function (p) { return { value: p.id, label: p.name }; }), value: pick },
        { name: "only", label: "Export only the users without issues for now", type: "checkbox", value: false, show: function () { return notApproved.length > 0 || unresolved > 0; } },
        { name: "close", label: "Close the pay period after exporting", type: "checkbox", value: false, show: function () { return CT.cfg(clock.id).payroll.closePeriods && CT.plan.has("closePeriods") && CT.today() > period.end; } },
      ],
      submitLabel: "Export",
      onSubmit: function (v, hd) {
        var p = K.PAYROLL_PROVIDERS.filter(function (x) { return x.id === v.provider; })[0];
        var int = CT.S().payrollInt[p.id];
        var unapp = {};
        notApproved.forEach(function (r) { unapp[r.user.id] = true; });
        var issueUsers = {};
        prep.issues.forEach(function (i) { issueUsers[i.uid] = true; });
        var exclude = v.only ? Object.keys(unapp).concat(Object.keys(issueUsers)) : [];
        var send = rows.filter(function (r) { return exclude.indexOf(r.user.id) === -1; });
        if (!send.length) return "No users are ready to export. Approve timesheets first.";
        var unmapped = p.file === "json" ? send.filter(function (r) { return !int.users[r.user.id]; }) : [];
        if (unmapped.length) {
          hd.close();
          CT.layer({ title: "Match users with " + p.name, size: "md", body: h`<p>${CT.plural(unmapped.length, "user")} aren't matched with a ${p.name} employee: ${unmapped.map(function (r) { return r.user.name; }).join(", ")}.</p><p class="ct-hint">Match them in Settings > Integrations, or skip them and export the rest.</p>`, actions: [{ label: "Cancel" }, { label: "Open integrations", onClick: function () { CT.go("settings/integrations"); } }, { label: "Skip these users and export", primary: true, onClick: function () { CT.mut(function (S) { S.payrollInt[p.id].skipUsers = unmapped.map(function (r) { return r.user.id; }); }); CT.runPayrollPush(clock, period, p, send.filter(function (r) { return unmapped.indexOf(r) === -1; }), v.close); } }] });
          return false;
        }
        hd.close();
        CT.runPayrollPush(clock, period, p, send, v.close);
        return false;
      },
    });
  };
  CT.runPayrollPush = function (clock, period, p, send, closeAfter) {
    var steps = ["Checking the connection to " + p.name, "Matching " + send.length + " users and pay codes", "Sending hours", "Confirming the import"];
    var hd = CT.layer({ title: "Exporting to " + p.name, size: "sm", body: '<ol class="ct-steps" data-testid="push-steps"></ol>', closeOnBackdrop: false });
    var i = 0;
    var ol = hd.body.querySelector(".ct-steps");
    function draw() { ol.innerHTML = steps.map(function (s, k) { return '<li class="' + (k < i ? "is-done" : k === i ? "is-now" : "") + '">' + CT.esc(s) + "</li>"; }).join(""); }
    draw();
    var tm = setInterval(function () {
      i += 1;
      if (i < steps.length) { draw(); return; }
      clearInterval(tm);
      var int = CT.S().payrollInt[p.id];
      var payload = providerPayload(p, send, period, int);
      var hours = send.reduce(function (t, r) { return t + r.totals.paidMin; }, 0);
      CT.mut(function (S) {
        send.forEach(function (r) {
          var key = r.user.id + "|" + period.start;
          var a = S.approvals[key];
          if (a && a.approvedAt) { a.exportedAt = CT.now(); a.exportTarget = p.id; }
        });
        S.payrollInt[p.id].lastExport = CT.now();
        S.syncLog.unshift({ id: CT.nid("sy"), at: CT.now(), provider: p.id, periodStart: period.start, periodEnd: period.end, users: send.length, hours: hours, status: "success", detail: (p.file === "json" ? "Pushed " : "Exported ") + send.length + " timesheets to " + p.name + (int.jobMode && int.jobMode !== "Don't include jobs" ? " " + int.jobMode.toLowerCase() : "") + ".", by: CT.meId(), file: payload.name });
        S.exportsLog.unshift({ id: CT.nid("ex"), at: CT.now(), by: CT.meId(), kind: "Payroll export to " + p.name, format: p.file.toUpperCase(), clockId: clock.id, periodStart: period.start, periodEnd: period.end, filename: payload.name, count: send.length });
        CT.audit("Exported to " + p.name, "Pay period " + period.start, send.length + " timesheets");
        if (closeAfter && CT.can("payrollManager", { actor: CT.meId(), clockId: clock.id }) && !S.closedPeriods[clock.id + "|" + period.start]) { S.closedPeriods[clock.id + "|" + period.start] = { by: CT.meId(), at: CT.now() }; CT.audit("Closed pay period", clock.name, period.label); }
      });
      CT.downloadBlob(payload.name, new Blob([payload.text], { type: payload.mime }), payload.text);
      hd.close();
      CT.toast("Exported " + send.length + " timesheets to " + p.name + ". " + (p.file === "json" ? "Check " + p.name + " to run payroll." : "Import the downloaded file into " + p.name + "."));
    }, 450);
  };
})();
