/* QuickBooks Time mock-up: Approvals (review, approve, unapprove, reject, remind, history). */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, C = QB.calc, A = QB.appr;

  function rowsNow(u) {
    var r = QB.rangeGet("ap", "lastpp");
    var status = QB.ui_("ap:status", "all"), grp = QB.ui_("ap:group", ""), q = (QB.ui_("ap:q", "") || "").toLowerCase();
    var rows = A.rows(u, r.from, r.to, { status: status, group: grp });
    if (q) rows = rows.filter(function (x) { return x.user.name.toLowerCase().indexOf(q) !== -1; });
    return { rows: rows, range: r };
  }

  QB.view("approvals", {
    title: "Approvals",
    can: function (u) { return QB.hasWeb(u) && QB.scope(u, "approve") !== "none"; },
    render: function () {
      var u = QB.me(), s = QB.st();
      var tab = QB.tabGet("ap", "review");
      var data = rowsNow(u), r = data.range;
      var all = A.rows(u, r.from, r.to, {});
      var cnt = { Submitted: 0, Unapproved: 0, Approved: 0, Rejected: 0 };
      all.forEach(function (x) { cnt[x.status] = (cnt[x.status] || 0) + 1; });
      var ready = (QB.isAdmin(u) || QB.isPayroll(u)) ? C.unsynced().length : 0;
      var sel = QB.ui_("ap:sel", []);
      var preview = A.preview(sel.length ? sel : data.rows.map(function (x) { return x.user.id; }), r.from, r.to);
      var body = tab === "history" ? historyHtml(u) : h`<div class="qb-toolbar">${QB.rangeCtl("ap", "lastpp", { presets: [["thisweek", "This week"], ["lastweek", "Last week"], ["thispp", "This pay period"], ["lastpp", "Last pay period"], ["thismonth", "This month"], ["lastmonth", "Last month"], ["custom", "Custom"]] })}${QB.sel(QB.group_options("All groups"), QB.ui_("ap:group", ""), { chg: "apFilter", key: "group" }, "qb-sel-sm")}${QB.sel(["all", { value: "Submitted", label: "Submitted" }, { value: "Unapproved", label: "Unapproved" }, { value: "Rejected", label: "Rejected" }, { value: "Approved", label: "Approved" }].map(function (x) { return typeof x === "string" ? { value: "all", label: "All statuses" } : x; }), QB.ui_("ap:status", "all"), { chg: "apFilter", key: "status" }, "qb-sel-sm")}<span class="qb-search"><input class="qb-inp qb-inp-sm" type="search" placeholder="Search team members" aria-label="Search team members" data-fk="ap-q" data-inp="apQ" value="${QB.ui_("ap:q", "")}"></span><span class="qb-spacer"></span>${sel.length ? h`<span class="qb-sub">${sel.length} selected</span>${QB.btn("Approve", "apApprove", { bulk: 1 }, { kind: "primary", icon: "check" })}${QB.btn("Unapprove", "apUnapprove", { bulk: 1 }, { icon: "unlock" })}${s.addons.approvals ? QB.btn("Reject", "apReject", { bulk: 1 }, { icon: "undo" }) : ""}` : QB.btn("Approve all submitted", "apApproveSubmitted", {}, { kind: "primary", icon: "check", disabled: !cnt.Submitted })}</div>
        <div class="qb-grid4">${QB.kpi("Submitted", cnt.Submitted, "waiting for review", cnt.Submitted ? "warn" : "")}${QB.kpi("Unapproved", cnt.Unapproved, "not yet submitted")}${QB.kpi("Rejected", cnt.Rejected, "back with employee", cnt.Rejected ? "err" : "")}${QB.kpi("Approved", cnt.Approved, "locked through " + QB.fmt.date(r.to), "ok")}</div>
        ${preview.earlier ? QB.alertBox("info", "Approving through " + QB.fmt.date(r.to) + " also locks " + preview.earlier + " earlier unapproved timesheet" + (preview.earlier === 1 ? "" : "s") + ". Approving locks everything up to the end date.") : ""}
        ${ready ? h`<div class="qb-banner qb-banner-info">${QB.icon("upload", 16)}<span>${ready} approved timesheet${ready === 1 ? "" : "s"} haven't been exported yet.</span>${QB.link("Go to exports", "go", { path: "/integrations" })}</div>` : ""}
        ${tableHtml(u, data)}`;
      return h`${QB.pageHead("Approvals", "", s.addons.approvals ? "Team members submit time, you review it, then approve to lock it." : "Approve time to lock it. Turn on the Approvals add-on to let team members submit timesheets.")}${QB.tabs("ap", [{ id: "review", label: "Review" }, { id: "history", label: "History" }], tab)}${body}`;
    },
  });
  QB.chgh("apFilter", function (el) { QB.setUi("ap:" + el.getAttribute("data-key"), el.value); QB.setUi("ap:sel", []); QB.render(); });
  QB.inph("apQ", function (el) { QB.setUi("ap:q", el.value); QB.requestRender(); });

  function tableHtml(u, data) {
    var sel = QB.ui_("ap:sel", []), r = data.range;
    if (!data.rows.length) return QB.emptyState("clipboard", "No team members here", "Nobody matches these filters for " + QB.fmt.range(r.from, r.to) + ".");
    var rows = QB.sorted("ap", data.rows, { name: function (x) { return x.user.name; }, total: function (x) { return x.hours.work + x.hours.pto; }, status: function (x) { return x.status; }, reg: function (x) { return x.hours.regular; }, ot: function (x) { return x.hours.ot + x.hours.dt; } });
    return h`<div class="qb-tablewrap"><table class="qb-table"><thead><tr><th class="qb-cb"><input type="checkbox" data-act="apSelAll" aria-label="Select all" ${sel.length === rows.length ? raw("checked") : ""}></th>${QB.sortHead("ap", "name", "Team member")}<th>Group</th>${QB.sortHead("ap", "reg", "Regular", "num")}${QB.sortHead("ap", "ot", "Overtime", "num")}<th class="num">Time off</th>${QB.sortHead("ap", "total", "Total", "num")}${QB.sortHead("ap", "status", "Status")}<th></th></tr></thead><tbody>${rows.map(function (x) {
      var uid = x.user.id;
      return h`<tr class="${sel.indexOf(uid) !== -1 ? "is-sel" : ""}"><td class="qb-cb"><input type="checkbox" data-act="apSel" data-id="${uid}" aria-label="Select ${x.user.name}" ${sel.indexOf(uid) !== -1 ? raw("checked") : ""}></td><td><button type="button" class="qb-link-btn" data-act="apView" data-id="${uid}">${x.user.name}</button>${x.running ? h` ${TS.ui.badge("On the clock", "green")}` : ""}</td><td>${QB.grp(x.user.group) ? QB.grp(x.user.group).name : ""}</td><td class="num">${QB.fmt.hours(x.hours.regular)}</td><td class="num">${QB.fmt.hours(x.hours.ot + x.hours.dt)}</td><td class="num">${QB.fmt.hours(x.hours.pto)}</td><td class="num"><strong>${QB.fmt.hours(x.hours.work + x.hours.pto)}</strong></td><td>${QB.statusBadge(x.exported && x.status === "Approved" ? "Exported" : x.status)}${x.sub && x.status === "Submitted" ? h`<div class="qb-sub">Submitted ${QB.fmt.ago(x.sub.at)}</div>` : ""}${x.status === "Rejected" && x.reason ? h`<div class="qb-sub qb-red" title="${x.reason}">${x.reason}</div>` : ""}${!x.count ? h`<div class="qb-sub">No time</div>` : ""}</td><td class="qb-rowact">${x.status === "Approved" ? QB.btn("Unapprove", "apUnapprove", { id: uid }) : QB.btn("Approve", "apApprove", { id: uid }, { kind: "primary" })}${A.canReject(uid, r.from, r.to) && QB.addon("approvals") && x.status !== "Approved" ? QB.btn("Reject", "apReject", { id: uid }) : ""}${x.status === "Unapproved" && QB.addon("approvals") && x.count && x.user.id !== u.id ? QB.iconBtn("bell", "apRemind", { id: uid }, "Remind to submit") : ""}</td></tr>`;
    })}</tbody></table></div>`;
  }
  QB.act("apSel", function (el) { var id = el.getAttribute("data-id"), sel = QB.ui_("ap:sel", []).slice(), i = sel.indexOf(id); if (i === -1) sel.push(id); else sel.splice(i, 1); QB.setUi("ap:sel", sel); QB.render(); });
  QB.act("apSelAll", function (el) { QB.setUi("ap:sel", el.checked ? rowsNow(QB.me()).rows.map(function (x) { return x.user.id; }) : []); QB.render(); });

  function targets(el) {
    var u = QB.me();
    if (el.getAttribute("data-bulk")) return QB.ui_("ap:sel", []).slice();
    if (el.getAttribute("data-submitted")) return rowsNow(u).rows.filter(function (x) { return x.status === "Submitted"; }).map(function (x) { return x.user.id; });
    return [el.getAttribute("data-id")];
  }
  function doApprove(ids) {
    var u = QB.me(), r = QB.rangeGet("ap", "lastpp");
    if (!ids.length) return QB.err("Select at least one team member.");
    var pv = A.preview(ids, r.from, r.to);
    var names = ids.slice(0, 3).map(QB.userName).join(", ") + (ids.length > 3 ? " and " + (ids.length - 3) + " more" : "");
    QB.confirm({ title: "Approve time for " + (ids.length === 1 ? QB.userName(ids[0]) : ids.length + " team members") + "?", message: "Approving locks all time through " + QB.fmt.date(r.to) + " for " + names + (pv.earlier ? ", including " + pv.earlier + " earlier unapproved timesheet" + (pv.earlier === 1 ? "" : "s") : "") + ". Locked time can't be edited until it is unapproved.", confirmLabel: "Approve" }).then(function (ok) {
      if (!ok) return;
      var res = A.approve(u, ids, r.from, r.to);
      if (!res.ok) return QB.err(res.error);
      QB.setUi("ap:sel", []);
      QB.toast("Approved and locked time through " + QB.fmt.date(r.to) + " for " + res.count + " team member" + (res.count === 1 ? "" : "s") + ".");
    });
  }
  QB.act("apApprove", function (el) { doApprove(targets(el)); });
  QB.act("apApproveSubmitted", function (el) { el.setAttribute("data-submitted", "1"); doApprove(targets(el)); });
  QB.act("apUnapprove", function (el) {
    var u = QB.me(), r = QB.rangeGet("ap", "lastpp"), ids = targets(el);
    if (!ids.length) return QB.err("Select at least one team member.");
    var exp = ids.filter(function (id) { return QB.ts.inRange(id, r.from, r.to).some(function (t) { return t.exported; }); });
    QB.confirm({ title: "Unapprove time?", message: "This unlocks time from " + QB.fmt.date(r.from) + " onward for " + ids.length + " team member" + (ids.length === 1 ? "" : "s") + "." + (exp.length ? " Some of this time was already exported, so it stays locked until you use Unlock exported time." : ""), confirmLabel: "Unapprove" }).then(function (ok) {
      if (!ok) return;
      var res = A.unapprove(u, ids, r.from, r.to);
      if (!res.ok) return QB.err(res.error);
      QB.setUi("ap:sel", []);
      QB.toast("Unapproved. Time from " + QB.fmt.date(r.from) + " is unlocked again.");
    });
  });
  QB.act("apReject", function (el) {
    var u = QB.me(), r = QB.rangeGet("ap", "lastpp"), ids = targets(el);
    if (!ids.length) return QB.err("Select at least one team member.");
    var bad = ids.filter(function (id) { return !A.canReject(id, r.from, r.to); });
    if (bad.length) return QB.err(QB.userName(bad[0]) + " hasn't submitted this period, and it wasn't approved before, so it can't be rejected.");
    QB.formModal({ title: "Reject timesheet" + (ids.length === 1 ? " for " + QB.userName(ids[0]) : "s"), intro: "The team member sees your reason and can edit and submit again.", fields: [{ k: "reason", label: "Reason", type: "textarea", required: true, rows: 3 }], submit: "Reject", danger: true, onSubmit: function (v) {
      var err = null;
      ids.forEach(function (id) { var res = A.reject(u, id, r.from, r.to, v.reason); if (!res.ok && !err) err = res.error; });
      if (err) return err;
      QB.setUi("ap:sel", []);
      QB.toast("Rejected. The team member was notified.");
    } });
  });
  QB.act("apRemind", function (el) {
    var id = el.getAttribute("data-id"), r = QB.rangeGet("ap", "lastpp");
    QB.mut(function () { QB.notify({ to: [id], kind: "submit", title: "Please submit your timesheet", body: QB.fmt.range(r.from, r.to) + " is waiting for you to submit.", route: "/time-entries", channels: ["push", "email"], key: "remind|" + id + "|" + r.from + "|" + TS.clock.today() }); });
    QB.toast("Reminder sent to " + QB.userName(id) + ".");
  });

  /* ---------------- detail ---------------- */
  QB.act("apView", function (el) { QB.apprDetail(el.getAttribute("data-id")); });
  QB.apprDetail = function (uid) {
    var u = QB.me(), r = QB.rangeGet("ap", "lastpp");
    var hr = C.hours(uid, r.from, r.to);
    var days = D.range(r.from, r.to).filter(function (d) { return hr.days[d] && (hr.days[d].work || hr.days[d].pto); });
    var flagged = QB.ts.inRange(uid, r.from, r.to).filter(function (t) { return C.flags(t).length; });
    var tt = hr.totals;
    var body = h`<p class="qb-sub">${QB.fmt.range(r.from, r.to)} \u00b7 ${QB.grp(QB.user(uid).group) ? QB.grp(QB.user(uid).group).name : ""}</p><div class="qb-grid4">${QB.kpi("Regular", QB.fmt.hours(tt.regular))}${QB.kpi("Overtime", QB.fmt.hours(tt.ot + tt.dt))}${QB.kpi("Time off", QB.fmt.hours(tt.pto))}${QB.kpi("Total", QB.fmt.hours(tt.work + tt.pto))}</div>
      <table class="qb-table"><thead><tr><th>Day</th><th class="num">Regular</th><th class="num">OT</th><th class="num">Time off</th><th class="num">Total</th></tr></thead><tbody>${days.map(function (d) { var x = hr.days[d]; return h`<tr><td>${QB.fmt.day(d)}</td><td class="num">${QB.fmt.hours(x.regular)}</td><td class="num">${QB.fmt.hours(x.ot + x.dt)}</td><td class="num">${QB.fmt.hours(x.pto)}</td><td class="num">${QB.fmt.hours(x.work + x.pto)}</td></tr>`; })}</tbody></table>
      ${flagged.length ? h`<h3 class="qb-h4">Needs a look</h3><ul class="qb-list">${flagged.map(function (t) { return h`<li>${QB.fmt.day(t.date)} ${QB.jcName(t.jobcodeId, true)} <span class="qb-sub">${C.flags(t).join(", ")}</span></li>`; })}</ul>` : h`<p class="qb-sub">No flags in this period.</p>`}`;
    QB.infoModal(QB.userName(uid) + " \u00b7 timesheet review", body, "lg", [{ label: "Open time entries", onClick: function () { QB.setUi("te:user", uid); QB.setUi("range:te", { preset: "custom", from: r.from, to: r.to }); QB.go("/time-entries"); } }]);
  };

  /* ---------------- history tab ---------------- */
  function historyHtml(u) {
    var log = QB.st().approvalLog.filter(function (l) { return QB.canActOn(u, "approve", l.userId); }).slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    if (!log.length) return QB.emptyState("clipboard", "No approval history yet", "Approvals, rejections and unapprovals appear here.");
    var pg = QB.page("aph", log, 30);
    return h`<div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>When</th><th>Action</th><th>Team member</th><th>Period</th><th>By</th><th>Reason</th></tr></thead><tbody>${pg.rows.map(function (l) { return h`<tr><td>${QB.fmt.dt(l.at)}</td><td>${QB.statusBadge(l.action === "Unapproved" ? "Unapproved" : l.action === "Rejected" ? "Rejected" : l.action === "Submitted" ? "Submitted" : "Approved")} ${l.action === "Approved" || l.action === "Rejected" || l.action === "Submitted" || l.action === "Unapproved" ? "" : l.action}</td><td>${QB.userName(l.userId)}</td><td>${QB.fmt.range(l.from, l.to)}</td><td>${QB.userName(l.actor)}</td><td>${l.note || ""}</td></tr>`; })}</tbody></table>${pg.pager}</div>`;
  }
})();
