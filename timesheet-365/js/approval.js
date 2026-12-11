/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: approval chain engine (levels, Any/All, delegation, skips), cancel, bulk, reminders.
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;
  const A = (T.A = {});

  /* ---------- delegation ---------- */
  A.activeDelegations = (date) => T.s().delegations.filter((d) => d.status && d.start <= date && date <= d.end);
  A.delegateesOf = (uid, date) => A.activeDelegations(date || T.today()).filter((d) => d.delegatorId === uid);
  A.heldAway = (uid, date) => A.activeDelegations(date || T.today()).some((d) => d.delegatorId === uid && d.type === "Hold");
  /** "Sam Okafor (Diego Alvarez)" when a delegation is active. */
  A.approverLabel = (uid) => {
    const ds = A.delegateesOf(uid);
    return T.uname(uid) + (ds.length ? " (" + ds.map((d) => T.uname(d.delegateeId)).join(", ") + ")" : "");
  };

  /* ---------- level templates and resolution ---------- */
  A.workflowFor = (p) => {
    const S = T.s();
    if (!S.settings.features.customization.enableWorkflow || !T.has("workflow") || !p || !p.workflowId) return null;
    const w = T.byId(S.workflows, p.workflowId);
    return w && w.status === "Active" ? w : null;
  };
  A.templateLevels = (p) => {
    const w = A.workflowFor(p);
    if (w) return w.levels.map((l) => ({ mode: l.mode, specs: l.approvers }));
    const mode = T.s().settings.features.customization.approver;
    if (mode === "People Manager") return [{ mode: "Any", specs: [{ type: "people-manager" }] }];
    if (mode === "Project Manager") return [{ mode: "Any", specs: [{ type: "project-manager" }] }];
    return [];
  };
  A.resolveSpec = (spec, p, subjectUid) => {
    let id = null;
    if (spec.type === "people-manager") id = (T.user(subjectUid) || {}).managerId;
    else if (spec.type === "project-manager") id = p.pmId;
    else if (spec.type === "program-manager") id = p.programManagerId;
    else if (spec.type === "user") id = spec.userId;
    const u = id ? T.user(id) : null;
    return u && u.status === "Active" && u.role !== "No access" ? id : null;
  };
  A.specLabel = (spec) => ({ "people-manager": "People Manager", "project-manager": "Project Manager", "program-manager": "Program Manager" }[spec.type] || T.uname(spec.userId));

  /* ---------- building and advancing a flow ---------- */
  A.buildFlow = (ts, pid, at, opts) => {
    const S = T.s();
    const p = T.project(pid);
    const u = T.user(ts.userId);
    const levels = A.templateLevels(p);
    const w = A.workflowFor(p);
    const flow = { workflowId: w ? w.id : null, workflowName: w ? w.name : "Default approver", levels: [], current: null, status: "Submitted", submittedAt: at, resolvedAt: null, auto: false };
    if (p.autoApprove || (u && u.autoApprove) || !levels.length) {
      flow.auto = true;
      flow.status = "Approved";
      flow.resolvedAt = at;
      flow.workflowName = p.autoApprove || (u && u.autoApprove) ? "Auto Approve" : "Auto approve (no approver configured)";
      ts.history.push({ at, by: "system", action: "Auto approved", detail: p.name + ": " + flow.workflowName });
      if (S.settings.notifications.autoApprNotif) T.notify({ key: "usr-approved", to: [ts.userId], ctx: { ts, projectId: pid, approverName: "Timesheet 365 (auto approve)", comment: "Auto approved" }, at, refTs: ts.id, refProject: pid, channel: "Email" });
      return flow;
    }
    flow.levels = levels.map((l, i) => ({ idx: i, mode: l.mode, specs: l.specs, approvers: [], status: "Waiting", skipped: false, decisions: [], reason: "" }));
    A.activate(ts, flow, 0, at, pid);
    return flow;
  };
  A.activate = (ts, flow, from, at, pid) => {
    const S = T.s();
    const p = T.project(pid);
    const approvedBefore = [];
    flow.levels.forEach((l) => l.decisions.forEach((d) => d.action === "Approved" && d.approverId && approvedBefore.push(d.approverId)));
    for (let i = from; i < flow.levels.length; i++) {
      const l = flow.levels[i];
      const resolved = T.uniq(l.specs.map((s) => A.resolveSpec(s, p, ts.userId)).filter(Boolean));
      const approvers = resolved.filter((a) => a !== ts.userId && !approvedBefore.includes(a));
      if (!approvers.length) {
        l.skipped = true;
        l.status = "Skipped";
        l.reason = !resolved.length ? "No approver could be resolved" : resolved.every((a) => a === ts.userId) ? "Approver is the submitter" : "Approver already approved an earlier level";
        ts.history.push({ at, by: "system", action: "Level " + (i + 1) + " skipped", detail: p.name + ": " + l.reason });
        if (!resolved.length) {
          const admins = T.activeUsers().filter((x) => x.role === "Admin").map((x) => x.id);
          T.notify({ key: "sys-missing1", to: admins, ctx: { ts, projectId: pid }, at, channel: "Email" });
        }
        continue;
      }
      l.approvers = approvers;
      l.status = "Pending";
      flow.current = i;
      if (S.settings.notifications.subAppr) {
        const to = approvers.slice();
        approvers.forEach((a) => A.delegateesOf(a, D.date(at)).forEach((d) => to.push(d.delegateeId)));
        to.forEach((aid) => T.notify({ key: "mgr-weekly", to: [aid], ctx: { ts, projectId: pid, approverName: T.uname(aid) }, at, refTs: ts.id, refProject: pid, channel: "Email", action: "approval" }));
      }
      return;
    }
    // Nothing left: either every level was skipped at the start (fall back to the admin) or the chain is complete.
    if (flow.levels.every((l) => l.status === "Skipped")) {
      const admins = T.activeUsers().filter((x) => x.role === "Admin" && x.id !== ts.userId).map((x) => x.id);
      if (!admins.length) {
        flow.current = null;
        flow.status = "Approved";
        flow.resolvedAt = at;
        return;
      }
      const l = flow.levels[0];
      l.mode = "Any";
      l.approvers = admins;
      l.status = "Pending";
      l.skipped = false;
      l.reason = "Fallback to administrator";
      flow.current = 0;
      T.notify({ key: "sys-missing2", to: admins, ctx: { ts, projectId: pid }, at, channel: "Email" });
      return;
    }
    flow.current = null;
    flow.status = "Approved";
    flow.resolvedAt = at;
  };

  /* ---------- eligibility and decisions ---------- */
  A.eligibility = (ts, pid, actor, onDate) => {
    const fl = T.projectFlow(ts, pid);
    if (!fl || fl.status !== "Submitted") return { ok: false, reason: "This timesheet is not waiting for approval." };
    if (actor === ts.userId) return { ok: false, reason: "You cannot approve your own timesheet." };
    const l = fl.levels[fl.current];
    if (!l) return { ok: false, reason: "No active level." };
    const date = onDate || T.today();
    const isAdmin = T.P.role(actor) === "Admin";
    if (l.approvers.includes(actor) && !A.heldAway(actor, date)) {
      if (l.decisions.some((d) => d.approverId === actor && d.action === "Approved")) return { ok: false, reason: "You already approved this level." };
      return { ok: true, slot: actor, level: l };
    }
    for (const a of l.approvers) {
      if (A.delegateesOf(a, date).some((d) => d.delegateeId === actor) && !l.decisions.some((d) => d.approverId === a)) return { ok: true, slot: a, onBehalfOf: a, level: l };
    }
    if (isAdmin) return { ok: true, slot: null, override: true, level: l };
    return { ok: false, reason: "You are not an approver at the current level." };
  };
  A.decide = (o) => {
    const S = T.s();
    const ts = T.byId(S.timesheets, o.tsId);
    if (!ts) return { ok: false, error: "Timesheet not found." };
    const el = A.eligibility(ts, o.projectId, o.actor, o.at ? D.date(o.at) : null);
    if (!el.ok) return { ok: false, error: el.reason };
    if (o.action === "Rejected" && !String(o.comment || "").trim()) return { ok: false, error: "A comment is required when rejecting a timesheet." };
    const at = o.at || T.now();
    const fl = T.projectFlow(ts, o.projectId);
    const l = fl.levels[fl.current];
    const p = T.project(o.projectId);
    l.decisions.push({ approverId: el.slot, by: o.actor, onBehalfOf: el.onBehalfOf || null, override: !!el.override, action: o.action, comment: o.comment || "", at });
    const who = T.uname(o.actor) + (el.onBehalfOf ? " on behalf of " + T.uname(el.onBehalfOf) : el.override ? " (administrator)" : "");
    if (o.action === "Rejected") {
      l.status = "Rejected";
      fl.status = "Rejected";
      fl.resolvedAt = at;
      fl.rejectComment = o.comment;
      fl.rejectedBy = o.actor;
      ts.history.push({ at, by: o.actor, action: "Rejected", detail: p.name + ", level " + (l.idx + 1) + " by " + who + ": " + o.comment });
      T.notify({ key: "usr-rejected", to: [ts.userId], ctx: { ts, projectId: o.projectId, approverName: T.uname(o.actor), comment: o.comment }, at, refTs: ts.id, refProject: o.projectId, channel: "Both" });
      T.flowRun("f-approval", "Rejected: " + T.uname(ts.userId) + " / " + p.name, { at });
    } else {
      ts.history.push({ at, by: o.actor, action: "Approved", detail: p.name + ", level " + (l.idx + 1) + " by " + who + (o.comment ? ": " + o.comment : "") });
      const done = el.override || l.mode === "Any" || l.approvers.every((a) => l.decisions.some((d) => d.approverId === a && d.action === "Approved"));
      if (done) {
        l.status = "Approved";
        A.activate(ts, fl, l.idx + 1, at, o.projectId);
        if (fl.status === "Approved") {
          ts.history.push({ at, by: "system", action: "Approved", detail: p.name + ": all approval levels complete" });
          T.notify({ key: "usr-approved", to: [ts.userId], ctx: { ts, projectId: o.projectId, approverName: T.uname(o.actor), comment: o.comment }, at, refTs: ts.id, refProject: o.projectId, channel: "Both" });
          T.flowRun("f-approval", "Approved: " + T.uname(ts.userId) + " / " + p.name, { at });
        }
      }
    }
    return { ok: true, status: fl.status };
  };
  A.bulkApprove = (items, actor, comment) => {
    let ok = 0;
    const errors = [];
    items.forEach((it) => {
      const r = A.decide({ tsId: it.tsId, projectId: it.projectId, actor, action: "Approved", comment });
      if (r.ok) ok++;
      else errors.push(T.uname((T.byId(T.s().timesheets, it.tsId) || {}).userId) + ": " + r.error);
    });
    return { ok, errors };
  };
  /** Approvals visible to a person: pending for them, or any they decided, or on projects they manage. */
  A.items = (viewer) => {
    const S = T.s();
    const out = [];
    const isAdmin = T.P.role(viewer) === "Admin";
    S.timesheets.forEach((ts) => {
      Object.keys(ts.flows || {}).forEach((pid) => {
        const fl = ts.flows[pid];
        const p = T.project(pid);
        if (!p) return;
        const el = A.eligibility(ts, pid, viewer);
        const involved = fl.levels.some((l) => l.approvers.includes(viewer) || l.decisions.some((d) => d.by === viewer || d.approverId === viewer) || l.approvers.some((a) => A.delegateesOf(a).some((d) => d.delegateeId === viewer)));
        const mgr = p.pmId === viewer || p.programManagerId === viewer;
        if (!(isAdmin || el.ok || involved || mgr)) return;
        if (ts.userId === viewer && !isAdmin) return;
        out.push({ ts, projectId: pid, flow: fl, actionable: el.ok, onBehalfOf: el.onBehalfOf || null, override: !!el.override });
      });
    });
    return out;
  };
  A.waitingOn = (fl) => {
    if (fl.status !== "Submitted") return "";
    const l = fl.levels[fl.current];
    if (!l) return "";
    const rem = l.mode === "All" ? l.approvers.filter((a) => !l.decisions.some((d) => d.approverId === a)) : l.approvers;
    return "L" + (l.idx + 1) + ": " + rem.map((a) => A.approverLabel(a)).join(l.mode === "All" ? " and " : " or ");
  };

  /* ---------- cancel (recall) ---------- */
  A.canCancel = (ts) => {
    const fl = Object.keys(ts.flows || {}).map((k) => ts.flows[k]);
    return fl.length > 0 && fl.every((f) => f.status === "Submitted" && f.levels.every((l) => !l.decisions.length)) && fl.some((f) => f.status === "Submitted");
  };
  A.cancel = (ts, by, at) => {
    if (!A.canCancel(ts)) return { ok: false, error: "This timesheet can no longer be cancelled because an approver has already acted on it." };
    ts.flows = {};
    ts.history.push({ at: at || T.now(), by, action: "Cancelled", detail: "Submission cancelled by " + T.uname(by) + "; returned to Draft" });
    return { ok: true };
  };

  /* ---------- reminders (Settings > Notifications) ---------- */
  A.expectedUsers = () => T.activeUsers().filter((u) => !u.guest && T.s().projects.some((p) => (p.team || []).some((m) => m.userId === u.id && m.status === "Active")));
  A.missingFor = (ws) =>
    A.expectedUsers().filter((u) => {
      const ts = T.findTs(u.id, ws);
      return !ts || T.tsStatus(ts) === "Draft";
    });
  A.remind = (uid, ws, key, by, channel) => {
    const ts = T.findTs(uid, ws) || { id: "x", userId: uid, weekStart: ws, rows: [], flows: {}, history: [] };
    return T.notify({ key: key || "usr-pending", to: [uid], ctx: { ts, userName: T.uname(uid), cols: ["Client:Project", "Task", "Activity", "Total", "Timesheet Status"] }, channel: channel || (T.s().settings.notifications.smart ? "Both" : "Email"), refTs: ts.id, action: "weekly" });
  };
  A.runReminders = () => {
    const S = T.s();
    const n = S.settings.notifications;
    const today = T.today();
    if (D.hm(TS.clock.isoMin().slice(11)) < D.hm(n.reminderTime)) return 0;
    const mark = (k) => {
      if (S.reminderLog[k]) return false;
      S.reminderLog[k] = today;
      return true;
    };
    const dow = D.dow(today);
    const ws = T.weekStartOf(today);
    let sent = 0;
    if (n.eow && dow === n.eowDay && mark("eow|" + today)) {
      A.missingFor(ws).forEach((u) => {
        A.remind(u.id, ws, "reminder-eow", "system");
        sent++;
      });
    }
    if (n.followingDay && dow === n.followingDayDay && mark("follow|" + today)) {
      for (let i = 1; i <= n.pastWeeks; i++) {
        const pw = D.addDays(ws, -7 * i);
        A.missingFor(pw).forEach((u) => {
          A.remind(u.id, pw, "usr-pending", "system");
          sent++;
        });
      }
    }
    if (n.notifyPmOverdue && dow === n.overdueDay && mark("overdue|" + today)) {
      const pw = D.addDays(ws, -7);
      const late = A.missingFor(pw);
      const byPm = {};
      late.forEach((u) => S.projects.forEach((p) => (p.team || []).some((m) => m.userId === u.id) && p.pmId && p.pmId !== u.id && ((byPm[p.pmId] = byPm[p.pmId] || []).includes(u.name) || byPm[p.pmId].push(u.name))));
      Object.keys(byPm).forEach((pm) => {
        T.notify({ key: null, to: [pm], subject: "Overdue timesheets for " + T.weekNoLabel(pw), body: "These people have not submitted " + T.weekNoLabel(pw) + " (" + T.weekRange(pw) + "): " + byPm[pm].join(", "), templateName: "Overdue notification to Project Manager", channel: "Email" });
        sent++;
      });
    }
    if (n.pendingAppr && dow === n.weeklyApprDay && mark("apprDigest|" + today)) {
      const byApprover = {};
      S.timesheets.forEach((ts) =>
        Object.keys(ts.flows).forEach((pid) => {
          const fl = ts.flows[pid];
          if (fl.status !== "Submitted") return;
          const l = fl.levels[fl.current];
          if (l) l.approvers.forEach((a) => ((byApprover[a] = byApprover[a] || []).push({ ts, pid })));
        })
      );
      Object.keys(byApprover).forEach((a) => {
        const list = byApprover[a];
        T.notify({ key: null, to: [a], subject: "Timesheets waiting for your approval (" + list.length + ")", body: "You have " + list.length + " timesheet(s) waiting: " + list.map((x) => T.uname(x.ts.userId) + " (" + T.weekNoLabel(x.ts.weekStart) + ")").join(", "), templateName: "Pending Timesheet Approval Notification", channel: "Email", action: "approval" });
        T.flowRun("f-digest", "Digest for " + T.uname(a) + ": " + list.length + " item(s)");
        sent++;
      });
    }
    if (n.dailyReminder && !D.isWeekend(today) && mark("daily|" + today)) {
      A.expectedUsers().forEach((u) => {
        const hrs = (T.findTs(u.id, ws) || { rows: [] }).rows.reduce((a, r) => a + (r.hours[D.addDays(today, -1)] || 0), 0);
        if (!hrs && !D.isWeekend(D.addDays(today, -1))) {
          T.notify({ key: null, to: [u.id], subject: "Did you log yesterday?", body: "No time was logged for " + T.fd(D.addDays(today, -1)) + ".", templateName: "Daily reminder", channel: "Teams" });
          sent++;
        }
      });
    }
    if (T.has("projectEnd")) {
      S.projects.forEach((p) => {
        if (!p.end || p.status !== "Active") return;
        const left = D.diffDays(today, p.end);
        if (left > 30 || left < 0 || !mark("end|" + p.id + "|" + p.end)) return;
        T.notify({ key: "sys-project-upd", to: T.uniq([p.pmId, p.programManagerId].filter(Boolean)), ctx: { projectId: p.id, userName: "Project team" }, subject: p.name + " ends in " + T.plural(left, "day"), channel: "Email", refProject: p.id });
        sent++;
      });
    }
    if (sent) T.save();
    return sent;
  };
})();
