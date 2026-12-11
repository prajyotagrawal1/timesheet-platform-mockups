/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: hours, billable split, rates, budgets, utilisation, leave and report facts.
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;
  const C = (T.C = {});

  T.rowMinutes = (r) => {
    let t = 0;
    for (const k in r.hours) t += r.hours[k] || 0;
    return t;
  };
  T.rowKey = (r) => [r.projectId || "", r.taskId || "", r.activityId || "", r.workplace || ""].join("|");
  T.rowIn = (r, dates) => dates.reduce((a, d) => a + (r.hours[d] || 0), 0);

  /* ---------- status derivation ---------- */
  T.projectFlow = (ts, pid) => (ts.flows && ts.flows[pid]) || null;
  T.rowStatus = (ts, r) => {
    const f = r.projectId ? T.projectFlow(ts, r.projectId) : null;
    return f ? f.status : "Draft";
  };
  /** Week-level status derived from per-project approval outcomes. */
  T.tsStatus = (ts) => {
    const per = {};
    ts.rows.forEach((r) => {
      if (r.projectId && (T.rowMinutes(r) > 0 || T.projectFlow(ts, r.projectId))) per[r.projectId] = T.rowStatus(ts, r);
    });
    const st = Object.keys(per).map((k) => per[k]);
    if (!st.length || st.every((s) => s === "Draft")) return "Draft";
    if (st.every((s) => s === st[0])) return st[0];
    const rej = st.filter((s) => s === "Rejected").length;
    if (rej) return "Partially Rejected";
    if (st.includes("Approved")) return "Partially Approved";
    return "Submitted";
  };
  T.findTs = (uid, ws) => T.s().timesheets.find((t) => t.userId === uid && t.weekStart === ws) || null;

  /* ---------- calendar rules ---------- */
  C.dailyTarget = (date) => (T.s().settings.features.customization.weekdayHours[D.dow(date)] || 0) * 60;
  C.isTrackDay = (date) => {
    const days = T.has("weekdays") ? T.s().settings.advance.trackDays : [1, 2, 3, 4, 5];
    return days.includes(D.dow(date));
  };
  C.holiday = (uid, date) => {
    const S = T.s();
    const u = T.user(uid);
    const loc = u ? u.location : null;
    const ph = S.timeoff.publicHolidays.find((h) => h.date === date && (h.locId === "all" || h.locId === loc));
    if (ph) return ph.name;
    const cl = S.timeoff.companyLeaves.find((c) => date >= c.from && date <= c.to);
    return cl ? cl.name + " (company leave)" : null;
  };
  C.offDay = (pid, date) => {
    const o = T.s().offDays.find((x) => x.date === date && (!x.projectIds || !x.projectIds.length || (pid && x.projectIds.includes(pid))));
    return o ? o.name : null;
  };
  C.leaveInfo = (uid, date) => {
    const S = T.s();
    if (!S.settings.timeoff.integrate || !T.has("timeoff")) return { min: 0, names: [] };
    let min = 0;
    const names = [];
    S.timeoff.requests.forEach((r) => {
      if (r.userId !== uid || r.status !== "Approved" || date < r.from || date > r.to) return;
      const ty = T.byId(S.timeoff.types, r.typeId) || { name: "Leave" };
      if (!ty.includeWeekends && (D.isWeekend(date) || C.holiday(uid, date))) return;
      const full = C.dailyTarget(date) || 480;
      const m = r.partial === "Hours" ? Math.round((r.hours || 0) * 60) : r.partial === "First half" || r.partial === "Second half" ? Math.round(full / 2) : r.partial === "Quarter" ? Math.round(full / 4) : full;
      min += m;
      names.push(ty.name);
    });
    return { min: Math.min(min, C.dailyTarget(date) || min), names };
  };
  C.availableMin = (uid, from, to) => {
    let a = 0;
    D.range(from, to).forEach((d) => {
      if (!C.isTrackDay(d) || C.holiday(uid, d)) return;
      a += Math.max(0, C.dailyTarget(d) - C.leaveInfo(uid, d).min);
    });
    return a;
  };

  /* ---------- lock windows and week windows ---------- */
  C.lockedOn = (date) => {
    const l = T.s().locks.find((x) => date >= x.from && date <= x.to);
    return l || null;
  };
  /** Weeks relative to today's week; negative = past. */
  C.weekOffset = (ws) => Math.round(D.diffDays(T.weekStartOf(T.today()), ws) / 7);
  C.weekWindowError = (ws, viewerUid) => {
    const pm = T.s().settings.features.permissions;
    const off = C.weekOffset(ws);
    if (off < -pm.pastWeeks) return "Timesheets older than " + pm.pastWeeks + " weeks cannot be edited or submitted (Advance Permissions).";
    if (off > pm.futureWeeks) return "Timesheets more than " + pm.futureWeeks + " week(s) ahead cannot be submitted (Advance Permissions).";
    return null;
  };

  /* ---------- who can log what ---------- */
  C.pickableProjects = (uid) => {
    const S = T.s();
    const all = S.settings.features.permissions.allProjects;
    return S.projects.filter((p) => {
      if (p.status !== "Active" || p.archived) return false;
      if (all) return true;
      return (p.team || []).some((m) => m.userId === uid && m.status === "Active");
    });
  };
  C.tasksFor = (uid, pid, includeClosed) => {
    const S = T.s();
    const p = T.project(pid);
    return S.tasks.filter((t) => {
      if (t.archived) return false;
      if (t.global ? !(p && p.globalTask) : t.projectId !== pid) return false;
      if (!includeClosed && t.status === "Closed" && !S.settings.features.permissions.afterDeadline) return false;
      return !t.assignees || !t.assignees.length || t.assignees.includes(uid);
    });
  };
  C.activitiesFor = (uid, pid, tid) => {
    const S = T.s();
    const task = tid ? T.task(tid) : null;
    return S.activities.filter((a) => {
      if (a.status !== "Active") return false;
      if (a.assignees && a.assignees !== "all" && a.assignees.length && !a.assignees.includes(uid)) return false;
      if (a.type === "Global") return true;
      if (a.type === "Project Specific") return a.projectId === pid;
      if (a.type === "Task Specific") return a.taskId === tid && !!tid;
      if (a.type === "Global Task Specific") return !!task && task.global && a.taskId === tid;
      return false;
    });
  };

  /* ---------- rates, amounts, cost ---------- */
  C.rate = (p, uid, aid, workplace) => {
    if (!p || !p.billable) return 0;
    const b = p.billing || { method: "flat", rate: 0, userRates: {}, activityRates: {}, roleRates: {} };
    const u = T.user(uid) || {};
    let r = null;
    if (b.method === "individual" && b.userRates[uid]) r = b.userRates[uid].regular;
    else if (b.method === "individualOnsite" && b.userRates[uid]) r = workplace === "Onsite" ? b.userRates[uid].onsite : b.userRates[uid].regular;
    else if (b.method === "activity" && aid && b.activityRates[aid] != null) r = b.activityRates[aid];
    if (r == null && b.method !== "flat") {
      const m = (p.team || []).find((x) => x.userId === uid);
      if (m && b.roleRates && b.roleRates[m.role] != null) r = b.roleRates[m.role];
      else if (T.s().settings.features.permissions.useUserRate && u.rate > 0 && b.method !== "activity") r = workplace === "Onsite" && u.onsiteRate > 0 ? u.onsiteRate : u.rate;
    }
    return r == null ? b.rate || 0 : r;
  };
  C.costRate = (uid) => {
    const u = T.user(uid);
    return u ? u.costRate || 0 : 0;
  };

  /* ---------- report facts ---------- */
  /** One fact per (timesheet row x day with time). Scoped to what `viewer` may see. */
  C.facts = (o) => {
    const S = T.s();
    o = o || {};
    const viewer = o.viewer;
    const scope = viewer ? T.P.reportScope(viewer) : null;
    const role = viewer ? T.P.role(viewer) : "Admin";
    const out = [];
    S.timesheets.forEach((ts) => {
      const u = T.user(ts.userId);
      if (!u) return;
      const own = ts.userId === viewer;
      ts.rows.forEach((r) => {
        if (!r.projectId) return;
        if (viewer && !own) {
          if (role === "User") return;
          if (!scope.includes(r.projectId)) return;
        }
        const p = T.project(r.projectId);
        if (!p) return;
        const c = T.client(p.clientId) || {};
        const task = T.task(r.taskId) || {};
        const act = T.activity(r.activityId) || {};
        const fl = T.projectFlow(ts, r.projectId);
        const st = fl ? fl.status : "Draft";
        const ws = ts.weekStart;
        Object.keys(r.hours).forEach((date) => {
          const m = r.hours[date];
          if (!(m > 0)) return;
          if (o.from && date < o.from) return;
          if (o.to && date > o.to) return;
          const rate = r.billable ? C.rate(p, ts.userId, r.activityId, r.workplace) : 0;
          out.push({
            tsId: ts.id, rowId: r.id, userId: ts.userId, user: u.name, empNo: u.empNo, dept: u.dept, userStatus: u.status, mgrId: u.managerId,
            date, weekStart: ws, month: date.slice(0, 7), weekNo: T.weekInfo(ws).no,
            clientId: p.clientId, client: c.name || "", projectId: p.id, project: p.name, projectCode: p.code, pmId: p.pmId, currency: (p.billing && p.billing.currency) || "USD",
            taskId: r.taskId, task: task.name || "", activityId: r.activityId, activity: act.name || "", workplace: r.workplace || "",
            minutes: m, billable: !!r.billable, status: st, comment: (r.comments && r.comments[date]) || "",
            submittedDate: fl && fl.submittedAt ? D.date(fl.submittedAt) : "", approvedDate: fl && fl.status === "Approved" && fl.resolvedAt ? D.date(fl.resolvedAt) : "", rejectedDate: fl && fl.status === "Rejected" && fl.resolvedAt ? D.date(fl.resolvedAt) : "",
            rate, amount: (m / 60) * rate, cost: (m / 60) * C.costRate(ts.userId),
          });
        });
      });
    });
    return out;
  };
  C.sumFacts = (facts) => {
    const t = { minutes: 0, billable: 0, nonBillable: 0, amount: 0, cost: 0 };
    facts.forEach((f) => {
      t.minutes += f.minutes;
      if (f.billable) t.billable += f.minutes;
      else t.nonBillable += f.minutes;
      t.amount += f.amount;
      t.cost += f.cost;
    });
    return t;
  };

  /* ---------- projects, tasks, budgets ---------- */
  C.projectStats = (pid, facts) => {
    const p = T.project(pid);
    const fs = (facts || C.facts()).filter((f) => f.projectId === pid);
    const t = C.sumFacts(fs);
    const alloc = p ? p.allocated || 0 : 0;
    const pct = alloc ? t.minutes / alloc : 0;
    const bAmt = p ? p.budgetAmount || 0 : 0;
    return { tracked: t.minutes, billable: t.billable, amount: t.amount, cost: t.cost, allocated: alloc, remaining: alloc - t.minutes, pct, level: !alloc ? "none" : pct >= 1 ? "over" : pct >= 0.8 ? "warn" : "ok", budgetAmount: bAmt, amountPct: bAmt ? t.amount / bAmt : 0 };
  };
  C.taskTracked = (tid, facts) => (facts || C.facts()).filter((f) => f.taskId === tid).reduce((a, f) => a + f.minutes, 0);
  C.activityTracked = (aid, facts) => (facts || C.facts()).filter((f) => f.activityId === aid).reduce((a, f) => a + f.minutes, 0);
  C.checkBudgets = () => {
    T.s().projects.forEach((p) => {
      if (!p.allocated || p.status !== "Active") return;
      const st = C.projectStats(p.id);
      p.alerts = p.alerts || {};
      const rcpt = T.uniq([p.pmId, p.programManagerId].filter(Boolean));
      if (st.pct >= 1 && !p.alerts.over) {
        p.alerts.over = true;
        p.alerts.warn = true;
        T.notify({ key: null, to: rcpt, subject: "Budget exceeded: " + p.name, body: p.name + " has used " + Math.round(st.pct * 100) + "% of its " + T.hm(p.allocated, true) + " allocated hours (" + T.hm(st.tracked, true) + " tracked).", templateName: "Project budget alert", refProject: p.id, channel: "Both" });
      } else if (st.pct >= 0.8 && !p.alerts.warn) {
        p.alerts.warn = true;
        T.notify({ key: null, to: rcpt, subject: "Budget warning: " + p.name, body: p.name + " has used " + Math.round(st.pct * 100) + "% of its allocated hours.", templateName: "Project budget alert", refProject: p.id, channel: "Email" });
      }
    });
  };

  /* ---------- utilisation ---------- */
  C.util = (uid, from, to, facts) => {
    const fs = (facts || C.facts()).filter((f) => f.userId === uid && f.date >= from && f.date <= to);
    const t = C.sumFacts(fs);
    const avail = C.availableMin(uid, from, to);
    return { logged: t.minutes, billable: t.billable, available: avail, pct: avail ? t.minutes / avail : 0, billablePct: avail ? t.billable / avail : 0 };
  };

  /* ---------- week navigation helpers used by several views ---------- */
  C.userWeekMinutes = (uid, ws) => {
    const ts = T.findTs(uid, ws);
    return ts ? ts.rows.reduce((a, r) => a + T.rowMinutes(r), 0) : 0;
  };
  /** Overdue: a past week not submitted after the configured overdue day of the following week. */
  C.overdue = (uid, ws) => {
    const S = T.s();
    const ts = T.findTs(uid, ws);
    const st = ts ? T.tsStatus(ts) : "Draft";
    if (!(st === "Draft")) return null;
    const hasHours = ts && ts.rows.some((r) => T.rowMinutes(r) > 0);
    const wsNext = D.addDays(ws, 7);
    let due = wsNext;
    while (D.dow(due) !== S.settings.notifications.overdueDay) due = D.addDays(due, 1);
    if (T.today() <= due) return null;
    const days = D.diffDays(due, T.today());
    return { days, hasHours, due };
  };
})();
