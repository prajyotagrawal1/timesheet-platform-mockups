/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: role and capability checks. Actions call these, not just the menus.
 */
(function () {
  "use strict";
  const T = window.T365;
  const P = (T.P = {});

  P.role = (uid) => {
    const u = T.user(uid);
    return u ? u.role : "No access";
  };
  P.isAdmin = (uid) => P.role(uid || T.session.uid) === "Admin";

  /** Projects a person manages, programs, observes, or belongs to. */
  P.managed = (uid) => T.s().projects.filter((p) => p.pmId === uid || p.programManagerId === uid);
  P.observed = (uid) => T.s().projects.filter((p) => (p.observers || []).includes(uid));
  P.member = (uid) => T.s().projects.filter((p) => (p.team || []).some((m) => m.userId === uid));
  /** Project ids whose data a person may see in reports. */
  P.reportScope = (uid) => {
    const r = P.role(uid);
    if (r === "Admin" || r === "Project Coordinator") return T.s().projects.map((p) => p.id);
    if (r === "Program Manager" || r === "Project Manager") return T.uniq(P.managed(uid).concat(P.observed(uid)).map((p) => p.id));
    if (r === "Project Observer") return P.observed(uid).map((p) => p.id);
    return P.member(uid).map((p) => p.id);
  };
  const own = (uid, pid) => {
    const p = T.project(pid);
    return !!p && (p.pmId === uid || p.programManagerId === uid || (p.observers || []).includes(uid));
  };

  /**
   * P.can(uid, cap, pid?) capabilities:
   * logAs, clients.view, clients.edit, projects.view, projects.edit, tasks.view, tasks.edit, activities.view, activities.edit,
   * workflow, delegation, dashboard, invoice, settings, users, pending, editApproved, reportsAll, reportsProjects, reportsTeams, powerbi, planner
   */
  P.can = (uid, cap, pid) => {
    const r = P.role(uid);
    const S = T.s();
    if (r === "No access") return false;
    const adm = r === "Admin";
    const pm = r === "Project Manager";
    const gm = r === "Program Manager";
    const ob = r === "Project Observer";
    const co = r === "Project Coordinator";
    switch (cap) {
      case "logAs":
        return adm || gm || (pm && S.settings.features.customization.timeTrackingDelegation);
      case "clients.view":
        return adm || co;
      case "clients.edit":
        return adm;
      case "projects.view":
        return adm || co || pm || gm || ob;
      case "projects.edit":
        return adm || ((pm || gm) && (!pid || own(uid, pid)));
      case "tasks.view":
      case "activities.view":
        return adm || co || pm || gm || ob;
      case "tasks.edit":
      case "activities.edit":
        return adm || ((pm || gm || ob) && (!pid || own(uid, pid)));
      case "workflow":
      case "settings":
      case "users":
      case "invoice":
        return adm;
      case "delegation":
        return true;
      case "dashboard":
        return adm || gm || pm;
      case "powerbi":
        return adm || gm || pm;
      case "planner":
        return adm || gm || pm || co;
      case "pending":
        return adm || gm || pm || co;
      case "editApproved":
        return adm && S.settings.features.permissions.adminEditApproved;
      case "reportsAll":
        return true;
      case "reportsProjects":
        return adm || gm || pm || ob || co;
      case "reportsTeams":
        return adm || gm || pm;
      case "exportComments":
        return true;
      default:
        return false;
    }
  };

  /** Anyone who can approve something: approver roles, workflow members, project managers, delegatees. */
  P.isApprover = (uid) => {
    const S = T.s();
    const r = P.role(uid);
    if (r === "Admin" || r === "Program Manager" || r === "Project Manager") return true;
    if (S.projects.some((p) => p.pmId === uid || p.programManagerId === uid)) return true;
    if (S.workflows.some((w) => w.levels.some((l) => l.approvers.some((a) => a.type === "user" && a.userId === uid)))) return true;
    if (S.users.some((u) => u.managerId === uid)) return true;
    return T.A && T.A.activeDelegations(T.today()).some((d) => d.delegateeId === uid);
  };
  /** Users this person may fill a timesheet for ("Log as"). */
  P.logAsUsers = (uid) => {
    if (!P.can(uid, "logAs")) return [];
    const r = P.role(uid);
    const all = T.activeUsers();
    if (r === "Admin") return all;
    const ids = {};
    P.managed(uid).forEach((p) => p.team.forEach((m) => (ids[m.userId] = true)));
    all.forEach((u) => {
      if (u.managerId === uid) ids[u.id] = true;
    });
    return all.filter((u) => ids[u.id] || u.id === uid);
  };
  /** Gate a UI action: returns true when allowed, toasts a message otherwise. */
  P.guard = (cap, pid, msg) => {
    if (P.can(T.session.uid, cap, pid)) return true;
    T.err(msg || "You do not have permission to do that.");
    return false;
  };
  /** Navigation visibility per the role matrix. */
  P.nav = (key) => {
    const uid = T.session.uid;
    const r = P.role(uid);
    const S = T.s();
    switch (key) {
      case "approval":
        return P.isApprover(uid);
      case "track":
        return S.settings.features.customization.dailyTracking;
      case "dashboard":
        return T.has("dashboard") && P.can(uid, "dashboard");
      case "invoice":
        return S.settings.invoice.enabled && T.has("invoice") && P.can(uid, "invoice");
      case "settings":
        return P.can(uid, "settings");
      case "admin":
        return r !== "No access";
      case "clients":
        return P.can(uid, "clients.view");
      case "projects":
        return P.can(uid, "projects.view");
      case "tasks":
        return P.can(uid, "tasks.view");
      case "activities":
        return S.settings.features.fields.activities && P.can(uid, "activities.view");
      case "workflows":
        return S.settings.features.customization.enableWorkflow && P.can(uid, "workflow");
      case "planner":
        return P.can(uid, "planner");
      case "pending":
        return S.settings.features.customization.pendingWeekly && P.can(uid, "pending");
      case "monthly":
        return S.settings.features.customization.monthly;
      case "invoiceReport":
        return P.can(uid, "invoice");
      case "teams":
        return P.can(uid, "reportsTeams");
      case "projectReports":
        return P.can(uid, "reportsProjects");
      default:
        return true;
    }
  };
})();
