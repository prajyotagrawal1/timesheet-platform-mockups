/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: constants, plan matrix, default settings and e-mail templates.
 */
(function () {
  "use strict";
  const T = window.T365;

  T.PLAN_ORDER = ["standard", "plus", "premium", "enterprise"];
  T.PLANS = [
    { id: "standard", name: "Standard", price: 49.99, users: "Up to 10 users", features: ["2 support tickets per year", "Free updates via Microsoft store", "Integrates with Office 365", "SharePoint-hosted app, data stays in your SharePoint", "Weekly / Daily timesheets", "Selection of Project / People Manager as approver", "Auto approve timesheets", "Track hours, log hours & live tracking", "Draft / Submit / Approve timesheets", "Project / Tasks tracking", "Daily / Weekly / Monthly reports"] },
    { id: "plus", name: "Plus", price: 74.99, users: "Up to 20 users", features: ["Everything in Standard", "4 support tickets per annum", "Clone weekly time sheets", "Detailed project report", "Billable / non-billable hours tracking", "Flat hourly cost for projects, user-specific hourly cost", "Four user roles", "My team report", "Bulk project / task creation", "Custom columns, self-assign task"] },
    { id: "premium", name: "Premium", price: 149.99, users: "Up to 30 users, +$2 / additional user", features: ["Everything in Plus", "Unlimited support", "Additional Program Manager role", "Pending weekly timesheet reminders", "Bulk activities creation and Activity tracking", "Select week days for time tracking", "Add Office 365 external users (optional)", "Disable projects"] },
    { id: "enterprise", name: "Enterprise", price: 199.99, users: "Up to 30 users, +$3 / additional user", features: ["Everything in Premium", "Configure start day of the week", "Integrate with Time off Manager Plus", "Project end date & notifications", "Email Templates, Delete projects", "Add Office 365 external users", "Customize with Power Automate, API connectivity", "Connect with Power BI", "Dedicated Account Manager"] },
  ];
  /** Minimum plan per gated feature (Set A from the inventory; the not-gated items are placed at Premium/Enterprise, inferred). */
  T.FEATURE_PLAN = {
    clone: "plus", billable: "plus", userRates: "plus", roles: "plus", myTeam: "plus", projectReport: "plus", bulk: "plus", customColumns: "plus", selfAssign: "plus", customFields: "plus", exportComments: "plus", clientReports: "plus", nonBillableCol: "plus",
    programManager: "premium", pendingReminders: "premium", activities: "premium", weekdays: "premium", disableProjects: "premium", workflow: "premium", delegation: "premium", dashboard: "premium", auditLog: "premium", excelMigration: "premium", monthly: "premium", planner: "premium", calendarSync: "premium",
    weekStart: "enterprise", projectEnd: "enterprise", deleteProjects: "enterprise", emailTemplates: "enterprise", timeoff: "enterprise", powerAutomate: "enterprise", api: "enterprise", powerBI: "enterprise", externalUsers: "enterprise", invoice: "enterprise", onsite: "premium",
  };
  T.FEATURE_NAME = {
    clone: "Clone row", billable: "Billable / non-billable tracking", userRates: "User-specific rates", roles: "Four user roles", myTeam: "My Teams report", projectReport: "Detailed project report", bulk: "Bulk create / update", customColumns: "Custom columns", selfAssign: "Self-assign task", customFields: "Custom fields", exportComments: "Export with comments", clientReports: "Client reports", nonBillableCol: "Non-billable column",
    programManager: "Program Manager role", pendingReminders: "Pending weekly timesheet reminders", activities: "Activity tracking", weekdays: "Select week days for tracking", disableProjects: "Disable projects", workflow: "Approval workflows", delegation: "Delegation", dashboard: "Dashboard", auditLog: "Audit logs", excelMigration: "Excel Migration", monthly: "Monthly Timesheet", planner: "Planner and Outlook integration", calendarSync: "Outlook calendar sync",
    weekStart: "Configure start day of the week", projectEnd: "Project end date & notifications", deleteProjects: "Delete projects", emailTemplates: "Email Templates", timeoff: "Time Off Manager integration", powerAutomate: "Customize with Power Automate", api: "API connectivity", powerBI: "Connect with Power BI", externalUsers: "External (guest) users", invoice: "Invoice module", onsite: "Onsite billing",
  };
  T.has = (feature) => T.PLAN_ORDER.indexOf(T.s().plan) >= T.PLAN_ORDER.indexOf(T.FEATURE_PLAN[feature] || "standard");
  T.planFor = (feature) => {
    const p = T.PLANS.find((x) => x.id === (T.FEATURE_PLAN[feature] || "standard"));
    return p ? p.name : "Standard";
  };
  T.lockTip = (feature) => (T.FEATURE_NAME[feature] || feature) + " is available in " + T.planFor(feature);

  T.ROLES = ["Admin", "Program Manager", "Project Manager", "Project Observer", "Project Coordinator", "User", "No access"];
  T.ROLE_SHORT = { Admin: "Administrator", "Program Manager": "Program manager", "Project Manager": "Project manager", "Project Observer": "Project observer", "Project Coordinator": "Project coordinator", User: "Employee", "No access": "No access" };
  T.WORKPLACES = ["Office", "Onsite", "WFH"];
  T.DATE_FORMATS = ["MM/DD/YYYY", "DD/MM/YYYY", "YYYY/MM/DD", "DD-MMM-YYYY", "MMM DD, YYYY"];
  T.CURRENCIES = ["USD", "EUR", "GBP", "JPY", "KRW", "NGN", "AED", "INR", "ZAR", "CAD", "AUD", "CHF"];
  T.LANGUAGES = ["English", "Arabic", "Czech", "Dutch", "German", "French", "Hungarian", "Italian", "Japanese", "Polish", "Portuguese", "Russian", "Spanish", "Ukrainian"];
  T.DAYNAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  T.THEMES = ["Light Mode", "Dark Mode", "Site Theme", "Custom Theme"];

  T.defaultSettings = () => ({
    general: {
      theme: "Light Mode",
      customTheme: { primary: "#691174", secondary: "#972AA5", header: "#E1C5E5", button: "#E0BED0", suite: "#8D398F" },
      dateFormat: "MM/DD/YYYY",
      currency: "USD",
      language: "English",
      useBrowserLanguage: false,
      weekFormat: "Week 30",
      isoWeek: true,
      weekStart: 1,
      titles: { client: "Client", project: "Project", task: "Task", activity: "Activity" },
      customCss: "",
      webpartTitle: true,
      sideNav: true,
      hide: { fullPage: false, customCss: false, webpartTitle: false, sideNav: false, recommendations: true, commandBar: false, topBar: false, comments: true, siteHeader: false },
      useSpUrlTeams: false,
      logs: { enabled: true, type: "Info", threshold: 500, retention: 30 },
      brandLogo: null,
      favicon: null,
      timezone: "(UTC-06:00) Central Time (US & Canada)",
    },
    advance: { trackDays: [1, 2, 3, 4, 5], sameProjectNames: false, excludeFinance: false, disableBillables: false, allowedDomains: "northwindlabs.test", externalUsers: false },
    notifications: {
      eow: true, eowDay: 5, smart: true, followingDay: true, followingDayDay: 1, pastWeeks: 2, overdueDay: 2, notifyPmOverdue: true,
      subAppr: true, pendingAppr: true, weeklyApprDay: 1, autoApprNotif: true, taskAssign: true, dailyReport: false, dailyReminder: false,
      invoiceMail: true, sharedMailbox: "timesheets@northwindlabs.test", localShared: false, managerPending: true, reminderTime: "09:00",
    },
    features: {
      org: { name: "Northwind Labs", address: "200 Market St, Austin, TX 78701", bank: "First Austin Bank", account: "000123456789", routing: "111000025", swift: "FAUSUS44", branches: ["Austin HQ", "Acme Corp site", "Umbrella Health site"] },
      fields: { tasks: true, activities: true, projectId: true, taskId: false, deptId: false, workplace: true, taskStatus: true },
      workplaceOptions: ["Office", "Onsite", "WFH"],
      customization: {
        pendingWeekly: true, mandatoryTask: true, projectCodeMandatory: false, taskDatesMandatory: false, enableProgramManager: true, timeTrackingDelegation: true,
        approver: "Project Manager", enableWorkflow: true, dailyTracking: true, showTemplate: true, showCopyPrev: true, showClone: true, selfAssign: true, selfAssignBillable: false,
        disallowExceed: false, autosave: true, columnLayoutAll: false, weekdayHours: { 0: 0, 1: 8, 2: 8, 3: 8, 4: 8, 5: 8, 6: 0 }, minHours: 15, timeFormat: "hh:mm", monthly: true,
      },
      permissions: { pastWeeks: 4, futureWeeks: 1, upcomingDays: false, adminEditApproved: true, userEditSubmitted: false, syncDept: false, prevSyncRange: "Last 1 Year", tm: true, useUserRate: true, afterDeadline: false, allProjects: false },
      restrict: { enabled: true, maxDaily: 720, maxWeekly: 3600, byRules: false, rules: [{ id: "r1", name: "Field Services daily cap", dept: "Field Services", maxDaily: 840, maxWeekly: 4800 }] },
      showSample: false,
    },
    timeoff: { integrate: true, siteUrl: "https://northwindlabs.sharepoint.com/sites/timeoff" },
    integration: {
      scopes: { "Presence.Read.All": true, "User.Read.All": true, "MailboxSettings.Read": true, "Calendars.Read": true, "Group.Read.All": true, "Chat.ReadWrite": true, "Chat.Create": true, "Mail.Read.Shared": true },
      sendFromUser: false, sharedEmail: "timesheets@northwindlabs.test", sharedValidated: true, calendarSync: true, planner: true, plannerSynced: null, excel: { standard: true, map: {} },
    },
    invoice: { enabled: true, prefix: "INV-2026-", suffix: "", next: 44, timeStep: 15, timeMode: "nearest", amountRounding: "0.01", dueDays: 30, notes: "Payment is due within the terms stated above. Thank you for your business.", sendMail: true, template: "Invoice from [Organization]\nBill to: [Client]\nPeriod: [Period]", creditTemplate: "Credit note from [Organization]\nAgainst invoice [Invoice Number]" },
    dashboard: { sample: false, layout: ["hours", "billable", "weekday", "projects", "tasks", "activities", "employees", "status", "pending"] },
  });

  T.PLACEHOLDERS = ["[WeekNumber]", "[WeekRange]", "[Table]", "[User Name]", "[Project Name]", "[Task Name]", "[Activity Name]", "[Approver Name]", "[Approver Comment]", "[Client Name]"];
  const sig = "<br><br>Timesheet 365 &middot; Northwind Labs";
  T.EMAIL_DEFAULTS = [
    { key: "mgr-weekly", tab: "Manager", name: "Weekly timesheet pending approval", subject: "[WeekNumber] [WeekRange] timesheet pending approval: [User Name]", body: "Hi [Approver Name],<br><br>[User Name] submitted the timesheet for [WeekNumber] ([WeekRange]). It is waiting for your approval.<br><br>[Table]<br>Open Timesheet 365 > Home > Approval to approve or reject." + sig, cols: ["Employee Name", "Client:Project", "Week No", "Email", "Department"] },
    { key: "usr-submit", tab: "User", name: "Weekly Timesheet Submissions", subject: "Weekly timesheet submitted: [WeekNumber] [WeekRange]", body: "Hi [User Name],<br><br>Your timesheet for [WeekNumber] ([WeekRange]) was submitted.<br><br>[Table]" + sig, cols: ["Client:Project", "Task", "Activity", "Total", "Timesheet Status"] },
    { key: "usr-daily", tab: "User", name: "Daily Timesheet Submission", subject: "Daily timesheet submitted", body: "Hi [User Name],<br><br>Your daily time was added to [WeekNumber] ([WeekRange]).<br><br>[Table]" + sig, cols: ["Client:Project", "Task", "Activity", "Task Tracked Hours", "Total"] },
    { key: "usr-approved", tab: "User", name: "Timesheet Approved", subject: "Timesheet approved: [WeekNumber] [WeekRange]", body: "Hi [User Name],<br><br>[Approver Name] approved your timesheet for [Project Name], [WeekNumber] ([WeekRange]).<br><br>Comment: [Approver Comment]<br><br>[Table]" + sig, cols: ["Client:Project", "Task", "Activity", "Total", "Timesheet Status"] },
    { key: "usr-rejected", tab: "User", name: "Timesheet Rejected", subject: "Timesheet rejected: [WeekNumber] [WeekRange]", body: "Hi [User Name],<br><br>[Approver Name] rejected your timesheet for [Project Name], [WeekNumber] ([WeekRange]).<br><br>Reason: [Approver Comment]<br><br>Please correct it and submit again." + sig, cols: ["Client:Project", "Task", "Activity", "Total", "Timesheet Status"] },
    { key: "usr-pending", tab: "User", name: "Pending Weekly Timesheet", subject: "Reminder: your timesheet for [WeekNumber] is not submitted", body: "Hi [User Name],<br><br>Your timesheet for [WeekNumber] ([WeekRange]) has not been submitted yet.<br><br>[Table]<br>Please submit it in Timesheet 365." + sig, cols: ["Client:Project", "Task", "Activity", "Total", "Timesheet Status"] },
    { key: "sys-project-new", tab: "System", name: "Project Creation", subject: "You were added to project [Project Name]", body: "Hi [User Name],<br><br>You are now a team member of [Client Name] : [Project Name]." + sig },
    { key: "sys-project-upd", tab: "System", name: "Project Updation", subject: "Project [Project Name] was updated", body: "Hi [User Name],<br><br>The project [Project Name] was updated or is nearing its end date." + sig },
    { key: "sys-invoice", tab: "System", name: "Invoice Sent", subject: "Invoice from Northwind Labs", body: "Dear [Client Name],<br><br>Please find your invoice attached." + sig },
    { key: "sys-access", tab: "System", name: "AccessRequest", subject: "Access request from [User Name]", body: "[User Name] requested access to Timesheet 365." + sig },
    { key: "sys-missing1", tab: "System", name: "Missing approver notification (workflow)", subject: "Workflow is missing approvers: [Project Name]", body: "The approval workflow for [Project Name] is missing approvers. Timesheets are routed to the administrator until it is fixed." + sig },
    { key: "sys-missing2", tab: "System", name: "Missing approver notification (user)", subject: "No approver found for [User Name]", body: "No approver could be resolved for [User Name]'s timesheet on [Project Name]." + sig },
    { key: "sys-edited", tab: "System", name: "Weekly Timesheet edited", subject: "Your timesheet was edited by an administrator", body: "Hi [User Name],<br><br>The approved timesheet for [WeekNumber] ([WeekRange]) was edited by [Approver Name]." + sig },
    { key: "sys-manager", tab: "System", name: "Request to Assign User Manager", subject: "Please assign a manager to [User Name]", body: "[User Name] has no manager in Timesheet 365. Open Settings > Users and assign one." + sig },
    { key: "sys-delegation", tab: "System", name: "Delegation Removed", subject: "Delegation removed", body: "The delegation [Project Name] was removed." + sig },
    { key: "sys-update-users", tab: "System", name: "App update (users)", subject: "Timesheet 365 was updated", body: "Timesheet 365 was updated to a new version." + sig },
    { key: "sys-update-admins", tab: "System", name: "App update (admins)", subject: "Timesheet 365 update available", body: "A new Timesheet 365 version is available in your App Catalog." + sig },
    { key: "task-assign", tab: "System", name: "Task assigned", subject: "New task assigned: [Task Name]", body: "Hi [User Name],<br><br>You were assigned the task [Task Name] on [Project Name]." + sig },
    { key: "reminder-eow", tab: "User", name: "End of week reminder", subject: "Please submit your timesheet for [WeekNumber]", body: "Hi [User Name],<br><br>The week [WeekNumber] ([WeekRange]) is ending. Please complete and submit your timesheet." + sig, cols: ["Client:Project", "Task", "Total", "Timesheet Status"] },
  ];

  T.DASH_WIDGETS = [
    { id: "hours", title: "Total Hours Logged" },
    { id: "billable", title: "Billable vs Non Billable Hours" },
    { id: "weekday", title: "Hours by Weekday" },
    { id: "projects", title: "Hours by Projects" },
    { id: "tasks", title: "Hours by Tasks" },
    { id: "activities", title: "Hours by Activities" },
    { id: "employees", title: "Hours by Employee" },
    { id: "status", title: "Timesheet Submission Status" },
    { id: "pending", title: "Pending Timesheet" },
  ];
  T.CUSTOM_CATEGORIES = ["Users", "Projects", "Clients", "Tasks", "Weekly Timesheets"];
  T.FIELD_TYPES = ["Text", "Number", "Date", "Dropdown", "Yes/No", "Person"];
})();
