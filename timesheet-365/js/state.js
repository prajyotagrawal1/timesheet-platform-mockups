/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: state accessors, session (persona/surface), audit, notifications and Power Automate run log.
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;

  /* ---------- session (persona + surface survive reloads) ---------- */
  const SK = "t365.session";
  T.session = { uid: "u3", surface: "sharepoint", teams: "personal", actAs: null };
  try {
    const raw = sessionStorage.getItem(SK);
    if (raw) Object.assign(T.session, JSON.parse(raw));
  } catch (e) {
    /* sessionStorage unavailable */
  }
  T.saveSession = () => {
    try {
      sessionStorage.setItem(SK, JSON.stringify(T.session));
    } catch (e) {
      /* sessionStorage unavailable */
    }
  };
  T.me = () => T.byId(T.s().users, T.session.uid);
  T.myRole = () => (T.me() ? T.me().role : "No access");

  /* ---------- entity lookups ---------- */
  T.client = (id) => T.byId(T.s().clients, id);
  T.project = (id) => T.byId(T.s().projects, id);
  T.task = (id) => T.byId(T.s().tasks, id);
  T.activity = (id) => T.byId(T.s().activities, id);
  T.dept = (id) => T.byId(T.s().departments, id);
  T.title = (k) => T.s().settings.general.titles[k] || { client: "Client", project: "Project", task: "Task", activity: "Activity" }[k];
  T.titleP = (k) => {
    const t = T.title(k);
    return /s$/.test(t) ? t : t + "s";
  };
  T.cpLabel = (pid) => {
    const p = T.project(pid);
    if (!p) return "";
    const c = T.client(p.clientId);
    return (c ? c.name : "") + " : " + p.name;
  };
  T.activeUsers = () => T.s().users.filter((u) => u.status === "Active" && u.role !== "No access");
  T.userByEmail = (email) => T.s().users.find((u) => u.email.toLowerCase() === String(email || "").trim().toLowerCase()) || null;
  T.managerOf = (uid) => {
    const u = T.user(uid);
    return u && u.managerId ? T.user(u.managerId) : null;
  };
  T.isAutoApprovedProject = (pid) => {
    const p = T.project(pid);
    return !!(p && p.autoApprove);
  };

  /* ---------- audit trail (global) ---------- */
  T.audit = (action, entity, detail, o) => {
    const S = T.s();
    S.audit.unshift({ id: T.id("au"), at: (o && o.at) || T.now(), userId: (o && o.by) || (T.__seeding ? "u10" : T.session.uid), action, entity, detail: detail || "" });
    if (S.audit.length > 800) S.audit.length = 800;
  };

  /* ---------- Power Automate run log ---------- */
  T.FLOWS = [
    { id: "f-mail", name: "TS365 Send Email from Graph API", solution: "HR365 Timesheet 365", trigger: "When an HTTP request is received", desc: "Sends every Timesheet 365 email from the shared mailbox through Microsoft Graph." },
    { id: "f-teams", name: "TS365 Smart Reminder (Teams)", solution: "HR365 Timesheet 365", trigger: "Recurrence, daily at 09:00", desc: "Posts a Teams chat message to people with a missing or pending timesheet." },
    { id: "f-approval", name: "TS365 Approval Outcome to Teams", solution: "HR365 Timesheet 365", trigger: "When an item is modified (TS365_Approvals)", desc: "Tells the employee in Teams when a timesheet is approved or rejected." },
    { id: "f-digest", name: "TS365 Weekly Approval Digest", solution: "HR365 Timesheet 365", trigger: "Recurrence, weekly", desc: "Sends approvers a digest of timesheets waiting for them." },
  ];
  T.flowRun = (flowId, detail, o) => {
    if (T.__mute) return;
    const S = T.s();
    const f = S.flowState[flowId];
    if (f && f.enabled === false) return;
    const failed = flowId === "f-mail" && !S.settings.integration.sharedValidated && !S.settings.integration.sendFromUser;
    S.flowRuns.unshift({ id: T.id("run"), flowId, at: (o && o.at) || T.now(), status: failed ? "Failed" : "Succeeded", ms: 380 + (T.hash(detail || "") % 900), detail: detail || "", error: failed ? "Shared mailbox address is not validated." : "" });
    if (S.flowRuns.length > 400) S.flowRuns.length = 400;
  };

  /* ---------- notifications (email + Teams) ---------- */
  T.tpl = (key) => {
    const S = T.s();
    const c = S.emailTemplates.find((t) => t.key === key);
    return c || T.EMAIL_DEFAULTS.find((t) => t.key === key) || null;
  };
  T.fill = (text, ctx) => {
    const map = {
      "[WeekNumber]": ctx.ts ? T.weekNoLabel(ctx.ts.weekStart) : "",
      "[WeekRange]": ctx.ts ? T.weekRange(ctx.ts.weekStart) : "",
      "[Table]": ctx.table || (ctx.ts && T.tableHtml ? T.tableHtml(ctx.ts, ctx.cols || ["Client:Project", "Task", "Activity", "Total", "Timesheet Status"], ctx.projectId) : ""),
      "[User Name]": ctx.userName || (ctx.ts ? T.uname(ctx.ts.userId) : ""),
      "[Project Name]": ctx.projectName || (ctx.projectId && T.project(ctx.projectId) ? T.project(ctx.projectId).name : ""),
      "[Task Name]": ctx.taskName || "",
      "[Activity Name]": ctx.activityName || "",
      "[Approver Name]": ctx.approverName || "",
      "[Approver Comment]": ctx.comment || "-",
      "[Client Name]": ctx.clientName || (ctx.projectId && T.project(ctx.projectId) ? (T.client(T.project(ctx.projectId).clientId) || {}).name || "" : ""),
    };
    return String(text || "").replace(/\[[A-Za-z ]+\]/g, (m) => (m in map ? map[m] : m));
  };
  /**
   * T.notify({key, to:[uid], ctx, channel:"Email"|"Teams"|"Both", at, refTs, refProject, subject, body})
   * Records the message(s) in the notification log and a Power Automate run.
   */
  T.notify = (o) => {
    if (T.__mute) return [];
    const S = T.s();
    const tpl = o.key ? T.tpl(o.key) : null;
    if (tpl && tpl.active === false) return [];
    const ctx = o.ctx || {};
    const subject = o.subject || T.fill(tpl ? tpl.subject : "", ctx);
    const body = o.body || T.fill(tpl ? tpl.body : "", ctx);
    const at = o.at || T.now();
    const out = [];
    T.uniq(o.to || []).forEach((uid) => {
      const u = T.user(uid);
      if (!u) return;
      const chans = o.channel === "Both" ? ["Email", "Teams"] : [o.channel || "Email"];
      chans.forEach((ch) => {
        const n = { id: T.id("ntf"), at, channel: ch, toId: uid, to: ch === "Email" ? u.email : u.name + " (Teams chat)", subject, body, template: tpl ? tpl.name : o.templateName || "Custom", status: "Sent", read: false, refTs: o.refTs || null, refProject: o.refProject || null, action: o.action || null };
        S.notifications.unshift(n);
        out.push(n);
        T.flowRun(ch === "Email" ? "f-mail" : "f-teams", subject, { at });
      });
    });
    if (S.notifications.length > 1200) S.notifications.length = 1200;
    return out;
  };
  T.unreadFor = (uid) => T.s().notifications.filter((n) => n.toId === uid && !n.read);

  /** HTML table used for [Table] in e-mails and previews. */
  T.tableHtml = (ts, cols, onlyProject) => {
    const rows = ts.rows.filter((r) => r.projectId && (!onlyProject || r.projectId === onlyProject));
    const u = T.user(ts.userId) || {};
    const th = (t) => '<th style="text-align:left;border:1px solid #ccc;padding:4px 8px;background:#BFDDF4;color:#005A9E">' + TS.esc(t) + "</th>";
    const td = (t) => '<td style="border:1px solid #ddd;padding:4px 8px">' + TS.esc(t) + "</td>";
    const dayName = (c) => ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(c);
    return (
      '<table style="border-collapse:collapse;font:13px Segoe UI,sans-serif"><tr>' + cols.map(th).join("") + "</tr>" +
      rows.map((r) => {
        const p = T.project(r.projectId) || {};
        return "<tr>" + cols.map((c) => {
          if (c === "Employee Name") return td(u.name);
          if (c === "Client:Project") return td(T.cpLabel(r.projectId));
          if (c === "Week No") return td(T.weekNoLabel(ts.weekStart));
          if (c === "Email") return td(u.email);
          if (c === "Department") return td(u.dept);
          if (c === "Task") return td((T.task(r.taskId) || {}).name || "");
          if (c === "Activity") return td((T.activity(r.activityId) || {}).name || "");
          if (c === "Task Tracked Hours" || c === "Total") return td(T.hm(T.rowMinutes(r)));
          if (c === "Timesheet Status") return td(T.rowStatus(ts, r));
          if (dayName(c) >= 0) return td(T.hm(r.hours[D.addDays(ts.weekStart, (dayName(c) - T.weekStartDay() + 1 + 7) % 7)] || 0));
          return td(p.name || "");
        }).join("") + "</tr>";
      }).join("") + "</table>"
    );
  };
})();
