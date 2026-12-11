/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: Dashboard, Reports, Settings, Invoice, notifications, sibling apps (leave/expense),
 * admin workflows/delegation/planner, help/license, and utility routes missing from the first view pack.
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;
  const h = T.h;
  const U = T.ui;
  const P = T.P;
  const C = T.C;
  const TO = T.TO;
  const EX = T.EX;
  const INV = T.INV;
  const uid = () => T.session.uid;

  /* ---------- help, plans, welcome ---------- */
  T.showPlans = () => {
    const feats = Object.keys(T.FEATURE_PLAN);
    const planIdx = (id) => T.PLAN_ORDER.indexOf(id);
    const onPlan = (f) => (T.has(f) ? "Unlocked" : "Locked");
    const rows = feats.map((f) => {
      const need = T.FEATURE_PLAN[f];
      return T.h`<tr><td>${T.FEATURE_NAME[f] || f}</td>${T.PLANS.map((p) => T.h`<td class="t-c">${planIdx(p.id) >= planIdx(need) ? "✔" : "—"}</td>`)}<td class="t-muted">${T.planFor(f)}</td><td>${onPlan(f)}</td></tr>`;
    });
    U.modal({
      title: "Timesheet 365 plans",
      size: "lg",
      body: h`<p class="t-muted">Set A pricing (per month, billed yearly, USD). Switch plans in the review bar to see locks on menu items immediately.</p><div class="t-plan-grid">${T.j(
        T.PLANS.map((p) => h`<div class="t-plan-card ${T.s().plan === p.id ? "is-on" : ""}"><h3>${p.name}</h3><div class="t-plan-price">$${p.price}<small>/mo</small></div><p class="t-muted">${p.users}</p></div>`)
      )}</div><h3 class="t-h4">Feature matrix</h3><div class="t-gwrap"><table class="t-tbl t-tbl-s"><thead><tr><th>Feature</th>${T.j(T.PLANS.map((p) => T.h`<th>${p.name}</th>`))}<th>From plan</th><th>Your site</th></tr></thead><tbody>${T.j(rows)}</tbody></table></div>`,
      actions: [{ label: "Close" }],
    });
  };
  T.help = (id) => {
    const topics = {
      user: { title: "User Guide", body: "Home tabs: Status lists your weeks; My Task shows assigned work; Weekly Timesheet is the primary grid; Track Time adds daily rows; Approval is for managers; Task status links open tasks to hours." },
      admin: { title: "Admin Guide", body: "Administration: Clients, Projects, Tasks, Activities, Approval Workflow, Delegation, Resource Planner. Settings holds Users, Notifications, Features, Integrations, Email Templates (Enterprise)." },
      feedback: { title: "Feedback", body: "Send feedback to appsupport@apps365.com or use live chat. This mock-up does not post externally." },
      license: { title: "Product Activation / License Validation", body: "Enter the license key from apps365.com. Valid keys unlock unlimited users and dismiss the trial banner." },
    };
    const t = topics[id] || topics.user;
    if (id === "license") {
      U.modal({
        title: t.title,
        size: "sm",
        body: h`<p class="t-muted">${t.body}</p>${U.fld("License key", U.in("licenseKey", T.s().ui.licenseKey || "", { placeholder: "NWL-ENT-2026-XXXX" }), { req: true, err: "licenseKey" }).s}<p class="t-muted">Status: ${T.s().ui.licensed ? T.status("Approved").s : "Trial / not activated"}</p>`,
        actions: [
          { label: "Close" },
          {
            label: "Validate",
            primary: true,
            onClick: (hd, v) => {
              const key = String(v.licenseKey || "").trim();
              if (!/^NWL-(ENT|PRM)-\d{4}-[A-Z0-9]{4}$/i.test(key)) return U.showErrors(hd.body, { licenseKey: "Enter a valid key (for example NWL-ENT-2026-DEMO)." });
              T.commit((s) => {
                s.ui.licenseKey = key.toUpperCase();
                s.ui.licensed = true;
              });
              T.audit("License validated", "License", key);
              T.ok("License activated. All users are now available.");
              T.render();
            },
          },
        ],
      });
      return;
    }
    if (id === "feedback") {
      U.modal({
        title: "Send feedback",
        body: h`${U.fld("Message", U.ta("msg", "", { rows: 4 }), { req: true, err: "msg" }).s}<p class="t-muted">Feedback is recorded in the audit log only in this mock-up (appsupport@apps365.com in production).</p>`,
        actions: [
          { label: "Cancel" },
          {
            label: "Send",
            primary: true,
            onClick: (hd, v) => {
              if (!String(v.msg || "").trim()) return U.showErrors(hd.body, { msg: "Enter a message." });
              T.audit("Feedback submitted", "Help", String(v.msg).trim().slice(0, 200));
              T.ok("Thank you — feedback recorded.");
            },
          },
        ],
      });
      return;
    }
    U.modal({ title: t.title, body: h`<p>${t.body}</p>`, actions: [{ label: "Close" }, { label: "Compare plans", primary: true, onClick: () => T.showPlans() }] });
  };
  T.setupChecklist = () => {
    const S = T.s();
    const steps = [
      { id: "s1", label: "Connect to SharePoint site", done: true },
      { id: "s2", label: "Add clients and projects", done: S.clients.length > 0 },
      { id: "s3", label: "Import users from Microsoft 365", done: S.users.length > 10 },
      { id: "s4", label: "Configure approval workflow", done: S.workflows.length > 0 },
      { id: "s5", label: "Enable notifications", done: !!S.settings.notifications.eow },
      { id: "s6", label: "Publish the app", done: S.ui.setupPublished },
    ];
    U.modal({
      title: "Quick Setup",
      size: "md",
      body: (() => {
        const items = T.j(steps.map((s) => T.h`<li class="${s.done ? "is-done" : ""}"><b>${s.label}</b> ${s.done ? T.status("Completed").s : T.status("Draft").s}</li>`));
        return h`<ol class="t-setup">${items}</ol><p class="t-muted">Complete the checklist, then publish so employees can open Timesheet 365 from the team site.</p>`;
      })(),
      actions: [
        { label: "Close" },
        { label: "Open Settings", onClick: () => T.go("/settings") },
        {
          label: S.ui.setupPublished ? "Republish" : "Publish",
          primary: true,
          onClick: () => {
            T.commit((st) => (st.ui.setupPublished = true));
            T.audit("App published", "Setup", "Quick Setup publish");
            T.ok("Timesheet 365 published to the Northwind Labs site.");
          },
        },
      ],
    });
  };
  T.act("setup-open", () => T.setupChecklist());
  T.welcome = () => {
    U.modal({
      title: "Welcome to Timesheet 365 (mock-up)",
      size: "md",
      body: h`<p>Northwind Labs sample tenant. Use the <b>review bar</b> to switch people and surfaces (SharePoint, Teams, mobile).</p><ul><li>Employees: fill <b>Weekly Timesheet</b> → Draft → Submit.</li><li>Managers: <b>Home → Approval</b>.</li><li>Sibling apps: app launcher → Time Off Manager 365 or Expense 365.</li></ul>`,
      actions: [
        { label: "Skip tour", onClick: () => T.commit((s) => (s.ui.welcomeSeen = true)) },
        { label: "Open Weekly Timesheet", primary: true, onClick: () => { T.commit((s) => (s.ui.welcomeSeen = true)); T.go("/home/weekly"); } },
      ],
    });
  };
  T.act("whatsnew", () => U.alertBox("What's new", "26.1113 — Monthly Timesheet, Template Preview, Apply Column Layout to All Users, Teams smart reminders, Excel Migration."));
  T.act("flows", () => {
    const runs = T.s().flowRuns.slice(0, 12);
    U.modal({
      title: "Power Automate runs",
      size: "lg",
      body: h`<p class="t-muted">Sample flow log from the unified worker. Mailbox validation failures mark the mail flow as Failed.</p><table class="t-tbl t-tbl-s"><thead><tr><th>When</th><th>Flow</th><th>Status</th><th>Detail</th></tr></thead><tbody>${T.j(
        runs.map((r) => {
          const f = T.FLOWS.find((x) => x.id === r.flowId) || { name: r.flowId };
          return h`<tr><td>${T.fdt(r.at)}</td><td>${f.name}</td><td>${T.status(r.status)}</td><td>${r.detail || r.error || ""}</td></tr>`;
        })
      )}</tbody></table>`,
      actions: [{ label: "Close" }],
    });
  });

  /* ---------- sibling navigation ---------- */
  T.siblingNav = (appId) => {
    if (appId === "leave")
      return [
        { label: "Home", to: "/leave/home", icon: "home" },
        { label: "Apply Leave", to: "/leave/apply", icon: "plus" },
        { label: "My Leaves", to: "/leave/mine", icon: "list" },
        { label: "My Approvals", to: "/leave/approvals", icon: "check" },
        { label: "Back to Timesheet 365", to: "/home/weekly", icon: "clock" },
      ];
    return [
      { label: "Home", to: "/expense/home", icon: "home" },
      { label: "My Expenses", to: "/expense/mine", icon: "receipt" },
      { label: "Add Expense", to: "/expense/add", icon: "plus" },
      { label: "Approvals", to: "/expense/approvals", icon: "check" },
      { label: "Back to Timesheet 365", to: "/home/weekly", icon: "clock" },
    ];
  };

  const page = (title, crumbs, body, btns) => h`<div class="t-page">${U.pageHead(title, { crumbs, actions: btns || "" })}${body}</div>`;

  /* ---------- dashboard ---------- */
  T.def("dashboard", {
    title: "Dashboard",
    feature: "dashboard",
    perm: () => P.can(uid(), "dashboard"),
    render: () => {
      const facts = C.facts({ viewer: uid() });
      const t = C.sumFacts(facts);
      const pending = T.s().timesheets.filter((ts) => ["Submitted", "Partially Approved"].includes(T.tsStatus(ts))).length;
      const activeP = T.s().projects.filter((p) => p.status === "Active" && !p.archived).length;
      const activeT = T.s().tasks.filter((x) => x.status !== "Closed" && !x.archived).length;
      const users = T.activeUsers().length;
      const billPct = t.minutes ? Math.round((100 * t.billable) / t.minutes) : 0;
      const tiles = [
        { id: "hours", label: "Total time tracked", val: T.hm(t.minutes, true), color: "#57A5FF" },
        { id: "proj", label: "All active projects", val: activeP, color: "#FC6C05" },
        { id: "tasks", label: "All active tasks", val: activeT, color: "#5A9316" },
        { id: "pend", label: "Total pending timesheets", val: pending, color: "#FAB223" },
        { id: "users", label: "Total active users", val: users, color: "#37C42D" },
      ];
      const byDay = [0, 0, 0, 0, 0, 0, 0];
      facts.forEach((f) => {
        byDay[D.dow(f.date)] += f.minutes;
      });
      const utilRows = T.activeUsers()
        .slice(0, 8)
        .map((u) => {
          const alloc = T.s().allocations.filter((a) => a.userId === u.id).reduce((s, a) => s + (a.hoursPerWeek || 0) * 60, 0);
          const tracked = facts.filter((f) => f.uid === u.id || f.userId === u.id).reduce((s, f) => s + f.minutes, 0);
          const pct = alloc ? Math.min(150, Math.round((100 * tracked) / alloc)) : 0;
          return { name: u.name, alloc, tracked, pct };
        });
      return page(
        "Dashboard",
        T.t("Dashboard"),
        h`<div class="t-dash-tiles">${T.j(tiles.map((x) => h`<div class="t-dash-tile" style="--c:${x.color}"><span class="t-dash-n">${x.val}</span><span class="t-dash-l">${x.label}</span></div>`))}</div><div class="t-dash-row"><div class="t-dash-card"><h3>Billable vs Non Billable Hours</h3><p>${billPct}% billable (${T.hm(t.billable, true)} billable, ${T.hm(t.nonBillable, true)} non-billable)</p>${TS.charts.donut({ items: [{ label: "Billable", value: t.billable || 1, color: "#00B894" }, { label: "Non-billable", value: t.nonBillable || 1, color: "#D63031" }], center: billPct + "%", sub: "billable" })}</div><div class="t-dash-card"><h3>Hours by Weekday</h3>${TS.charts.bar({ labels: D.DAYS.map((d) => d.slice(0, 3)), series: [{ name: "Hours", color: "#57A5FF", values: byDay.map((m) => m / 60) }], width: 520, height: 200, format: (v) => T.num(v, 1) + "h" })}</div></div><div class="t-dash-card"><h3>Utilisation (allocated vs tracked, last 4 weeks)</h3>${TS.charts.bar({ labels: utilRows.map((r) => r.name.split(" ")[0]), series: [{ name: "Tracked h", color: "#8764B8", values: utilRows.map((r) => r.tracked / 60) }, { name: "Allocated h/wk", color: "#c8c6c4", values: utilRows.map((r) => r.alloc / 60) }], width: 640, height: 200, format: (v) => T.num(v, 1) + "h" })}<p class="t-muted">Percentage bars compare tracked time to weekly allocation where set.</p></div>`,
        h`${U.btn("All Reports", "go", { sec: true, a: { "data-path": "/reports/all" } })}`
      );
    },
  });

  /* ---------- reports (shared builder) ---------- */
  const rep = (T.rt.rep = { from: D.addDays(T.today(), -28), to: T.today() });
  function reportPage(title, filterFn) {
    const facts = C.facts({ viewer: uid(), from: rep.from, to: rep.to }).filter(filterFn || (() => true));
    const cols = [
      { k: "u", label: "Employee", get: (f) => f.user },
      { k: "c", label: T.title("client"), get: (f) => f.client },
      { k: "p", label: T.title("project"), get: (f) => f.project },
      { k: "t", label: T.title("task"), get: (f) => f.task },
      { k: "d", label: "Date", get: (f) => T.fd(f.date) },
      { k: "h", label: "Hours", get: (f) => T.hm(f.minutes), align: "right" },
      { k: "s", label: "Status", get: (f) => f.status, html: (f) => T.status(f.status) },
      { k: "a", label: "Amount", get: (f) => (f.amount ? T.money(f.amount, f.currency) : ""), align: "right" },
    ];
    const sum = C.sumFacts(facts);
    return page(
      title,
      "Reports > " + title,
      h`<div class="t-filters"><label class="t-inl">From ${U.date("rep-from", rep.from)}</label><label class="t-inl">To ${U.date("rep-to", rep.to)}</label>${U.btn("Apply", "rep-apply", { primary: true, icon: "filter" })}<span class="t-sp"></span>${U.ib("download", "Export to Excel", "rep-export", { "data-title": title })}</div><p class="t-muted">Total ${T.hm(sum.minutes, true)} · Billable ${T.hm(sum.billable, true)} · ${T.money(sum.amount, "USD")}</p>${U.grid({ id: "rep-" + T.slug(title), cols, rows: facts.slice(0, 500), rowId: (f) => f.tsId + f.rowId + f.date, empty: "No Data Available" })}`
    );
  }
  T.act("rep-apply", () => {
    const box = document.querySelector(".t-page");
    if (!box) return;
    const v = TS.ui.readForm(box);
    if (v.from) rep.from = v.from;
    if (v.to) rep.to = v.to;
    T.render();
  });
  T.act("rep-export", (el) => {
    const title = el.getAttribute("data-title") || "Report";
    const facts = C.facts({ viewer: uid(), from: rep.from, to: rep.to });
    const rows = facts.map((f) => [f.user, f.client, f.project, f.task, f.date, T.hm(f.minutes), f.status, f.amount]);
    TS.download(title.replace(/\s+/g, "_") + ".csv", TS.csv(rows, ["Employee", "Client", "Project", "Task", "Date", "Hours", "Status", "Amount"]));
    T.ok("Exported " + rows.length + " rows.");
  });
  ["all", "project", "hourly", "client", "teams", "invoice", "login", "status"].forEach((id) => {
    const titles = { all: "All Reports", project: "Project Reports", hourly: "Project Report (Hourly)", client: "Client Reports", teams: "My Teams", invoice: "Invoice Report", login: "Login-Logout Report", status: "Status Report" };
    T.def("reports/" + id, {
      title: titles[id],
      perm: () => id === "all" || (id === "teams" ? P.can(uid(), "reportsTeams") : id === "status" ? P.can(uid(), "pending") : P.can(uid(), "reportsProjects")),
      render: () => {
        if (id === "login") {
          const rows = T.s().loginLogout.filter((x) => x.date >= rep.from && x.date <= rep.to);
          return page(titles[id], "Reports", h`${U.grid({ id: "loginrep", cols: [{ k: "u", label: "Employee", get: (r) => T.uname(r.userId) }, { k: "d", label: "Date", get: (r) => T.fd(r.date) }, { k: "in", label: "Log In", get: (r) => r.in || "-" }, { k: "out", label: "Log Out", get: (r) => r.out || "-" }, { k: "h", label: "Hours", get: (r) => T.hm(r.minutes || 0), align: "right" }], rows, rowId: (r) => r.id, empty: "No Data Available" })}`);
        }
        if (id === "invoice") {
          const inv = T.s().invoices;
          return page(titles[id], "Reports", h`${U.grid({ id: "invrep", cols: [{ k: "n", label: "Invoice No", get: (i) => i.number }, { k: "c", label: T.title("client"), get: (i) => (T.client(i.clientId) || {}).name }, { k: "s", label: "Status", get: (i) => i.status, html: (i) => T.status(i.status) }, { k: "t", label: "Total", get: (i) => T.money(i.total, i.currency), align: "right" }], rows: inv, rowId: (i) => i.id, empty: "No Data Available" })}`);
        }
        if (id === "teams") {
          const scope = new Set(P.reportScope(uid()));
          return reportPage(titles[id], (f) => scope.has(f.projectId));
        }
        if (id === "status") {
          const rows = [];
          T.s().timesheets.forEach((ts) => rows.push({ user: T.uname(ts.userId), week: T.weekNoLabel(ts.weekStart), range: T.weekRange(ts.weekStart), status: T.tsStatus(ts) }));
          return page(titles[id], "Reports", h`${U.grid({ id: "statusrep", cols: [{ k: "u", label: "Employee", get: (r) => r.user }, { k: "w", label: "Week", get: (r) => r.week }, { k: "r", label: "Range", get: (r) => r.range }, { k: "s", label: "Timesheet Status", get: (r) => r.status, html: (r) => T.status(r.status) }], rows, rowId: (r, i) => i, empty: "No Data Available" })}`);
        }
        return reportPage(titles[id]);
      },
    });
  });

  /* ---------- settings & users ---------- */
  const setTab = (T.rt.setTab = "general");
  const emailTplTab = (T.rt.emailTplTab = "Manager");
  T.def("settings", {
    title: "Settings",
    perm: () => P.can(uid(), "settings"),
    render: () => {
      const S = T.s();
      const g = S.settings.general;
      const n = S.settings.notifications;
      const integ = S.settings.integration;
      const logs = g.logs || {};
      let body;
      if (setTab === "general")
        body = h`<div class="t-cols t-cols-2">${U.fld("Theme", U.sel("theme", T.THEMES, g.theme), {}).s}${U.fld("Date format", U.sel("dateFormat", T.DATE_FORMATS, g.dateFormat)).s}${U.fld("Currency", U.sel("currency", T.CURRENCIES, g.currency)).s}${U.fld("Language", U.sel("language", T.LANGUAGES, g.language)).s}${U.fld("Week start", U.sel("weekStart", T.DAYNAMES.map((d, i) => ({ value: i, label: d })), g.weekStart)).s}${U.fld("Week format", U.sel("weekFormat", [{ value: "Week 30", label: "Week 30" }, { value: "W30", label: "W30" }], g.weekFormat)).s}${U.fld("ISO week numbers", U.chk("isoWeek", !!g.isoWeek, "Use ISO-8601 week numbering"), {}).s}${U.fld("Display title", U.in("displayTitle", g.displayTitle || "Timesheet 365"), {}).s}</div>`;
      else if (setTab === "branding")
        body = h`<div class="t-cols t-cols-2">${U.fld("Hide SharePoint command bar", U.chk("hideCommandBar", !!g.hide.commandBar, "Command bar")).s}${U.fld("Hide site header", U.chk("hideSiteHeader", !!g.hide.siteHeader, "Site header")).s}${U.fld("Hide comments", U.chk("hideComments", !!g.hide.comments, "Comments")).s}${U.fld("Brand logo file", U.in("brandLogo", (g.brandLogo && g.brandLogo.name) || "", { placeholder: "logo.png" }), {}).s}${U.btn("Choose logo image", "brand-pick", { sec: true, icon: "upload" })}</div>${g.brandLogo && g.brandLogo.preview ? h`<div class="t-brand-prev"><img src="${g.brandLogo.preview}" alt="Brand logo preview" width="120" /></div>` : ""}${U.fld("Custom CSS", U.ta("customCss", g.customCss || "", { rows: 3, placeholder: ".t-suite custom rules" }), {}).s}<div class="t-css-prev" aria-label="Custom CSS preview"><div class="t-css-prev-inner" style="${g.customCss ? g.customCss.replace(/"/g, "") : ""}"><span class="t-rail-name">${g.displayTitle || "Timesheet 365"}</span><span class="t-muted">Preview applies saved CSS to this sample chrome.</span></div></div><p class="t-muted">Custom Theme colours are under General → Theme = Custom Theme.</p>`;
      else if (setTab === "notifications")
        body = h`<div class="t-cols t-cols-2">${U.fld("End-of-week reminder", U.chk("eow", !!n.eow, "Friday reminder to submit")).s}${U.fld("Smart reminder", U.chk("smart", !!n.smart, "Teams smart reminder")).s}${U.fld("Submission to approver", U.chk("subAppr", !!n.subAppr, "E-mail when timesheet submitted")).s}${U.fld("Pending approval digest", U.chk("pendingAppr", !!n.pendingAppr, "Weekly digest for managers")).s}${U.fld("Daily timesheet report", U.chk("dailyReport", !!n.dailyReport, "Daily summary e-mail")).s}${U.fld("Invoice e-mail", U.chk("invoiceMail", !!n.invoiceMail, "When invoice is sent")).s}</div>${U.btn("Send test Teams reminder", "ntf-test-teams", { sec: true, icon: "chat" })}<h3 class="t-h4">Notification audit log</h3>${U.grid({ id: "ntfaudit", cols: [{ k: "a", label: "When", get: (x) => T.fdt(x.at) }, { k: "t", label: "To", get: (x) => x.to }, { k: "s", label: "Subject", get: (x) => x.subject }, { k: "c", label: "Channel", get: (x) => x.channel }], rows: S.notifications.slice(0, 30), rowId: (x) => x.id, empty: "No notifications" })}`;
      else if (setTab === "email") {
        const tplCards = T.j(
          S.emailTemplates
            .filter((tpl) => tpl.tab === emailTplTab)
            .map((tpl) =>
              T.h`<div class="t-dash-card"><h3>${tpl.name}</h3><p class="t-muted">${tpl.subject}</p>${U.fld("Subject", U.in("tpl_sub_" + tpl.key, tpl.subject)).s}${U.fld("Body", U.ta("tpl_body_" + tpl.key, tpl.body.replace(/<br>/g, "\n"), { rows: 4 })).s}${U.chk("tpl_on_" + tpl.key, tpl.active !== false, "Active")}</div>`
            )
        );
        body = h`${U.tabs(["Manager", "User", "System"].map((t) => ({ id: t, label: t })), emailTplTab, "email-tab")}${tplCards}`;
      } else if (setTab === "integrations") {
        const scopes = T.j(Object.keys(integ.scopes || {}).map((k) => T.h`<li>${U.chk("scope_" + k, !!integ.scopes[k], k)}</li>`));
        body = h`<div class="t-cols t-cols-2">${U.fld("Time-Off Manager", U.chk("toffInt", !!S.settings.timeoff.integrate, "Import approved leave into weekly grid")).s}${U.fld("Calendar sync", U.chk("calSync", !!integ.calendarSync, "Outlook calendar events")).s}${U.fld("Planner sync", U.chk("planner", !!integ.planner, "Microsoft Planner tasks")).s}${U.fld("Shared mailbox", U.in("sharedEmail", integ.sharedEmail || "")).s}</div><h3 class="t-h4">Excel migration</h3><p class="t-muted">Map legacy Excel columns to Timesheet 365 fields, preview rows, then import.</p>${U.btn("Open migration wizard", "xls-migrate", { sec: true, icon: "upload" })}<h3 class="t-h4">SharePoint API permissions</h3><ul class="t-chklist">${scopes}</ul>${U.btn("Validate shared mailbox", "mb-validate", { sec: true })}`;
      }
      else if (setTab === "locks")
        body = h`${U.grid({ id: "locks", cols: [{ k: "f", label: "From", get: (l) => T.fd(l.from) }, { k: "t", label: "To", get: (l) => T.fd(l.to) }, { k: "r", label: "Reason", get: (l) => l.reason }], rows: S.locks, rowId: (l) => l.id, empty: "No lock periods" })}${U.btn("Add lock period", "lock-add", { sec: true, icon: "plus" })}`;
      else if (setTab === "audit")
        body = h`${U.grid({ id: "audit", cols: [{ k: "a", label: "When", get: (a) => T.fdt(a.at) }, { k: "u", label: "User", get: (a) => T.uname(a.userId) }, { k: "ac", label: "Action", get: (a) => a.action }, { k: "e", label: "Entity", get: (a) => a.entity }, { k: "d", label: "Detail", get: (a) => a.detail }], rows: S.audit.slice(0, 120), rowId: (a) => a.id, empty: "No audit entries" })}`;
      else if (setTab === "logs")
        body = h`<div class="t-cols t-cols-2">${U.fld("Collect client logs", U.chk("logsOn", !!logs.enabled, "Enabled")).s}${U.fld("Log level", U.sel("logType", ["Error", "Warning", "Info", "Verbose"], logs.type || "Info")).s}${U.fld("Retention (days)", U.in("logRetention", logs.retention || 30, { type: "number" })).s}</div>`;
      else body = h`<p class="t-muted">Select a settings category.</p>`;
      return page(
        "Settings",
        "Settings",
        h`${U.tabs(
          [
            { id: "general", label: "General" },
            { id: "branding", label: "Branding" },
            { id: "notifications", label: "Notifications" },
            { id: "email", label: "Email templates" },
            { id: "integrations", label: "Integrations" },
            { id: "locks", label: "Lock periods" },
            { id: "logs", label: "Logs" },
            { id: "audit", label: "Audit log" },
          ],
          setTab,
          "set-tab"
        )}${body}`,
        h`${U.btn("Quick Setup", "setup-open", { sec: true })}${U.btn("Users", "go", { sec: true, a: { "data-path": "/users" } })}${U.btn("Save", "set-save", { primary: true })}`
      );
    },
  });
  T.act("set-tab", (el) => {
    setTab = el.getAttribute("data-id");
    T.render();
  });
  T.act("email-tab", (el) => {
    emailTplTab = el.getAttribute("data-id");
    T.render();
  });
  T.act("set-save", () => {
    const root = document.querySelector(".t-page");
    const v = TS.ui.readForm(root);
    T.commit((s) => {
      const g = s.settings.general;
      if (v.theme) g.theme = v.theme;
      if (v.dateFormat) g.dateFormat = v.dateFormat;
      if (v.currency) s.settings.general.currency = v.currency;
      if (v.language) g.language = v.language;
      if (v.weekStart != null && v.weekStart !== "") g.weekStart = +v.weekStart;
      if (v.weekFormat) g.weekFormat = v.weekFormat;
      if ("isoWeek" in v) g.isoWeek = !!v.isoWeek;
      if (v.displayTitle) g.displayTitle = v.displayTitle;
      if (v.customCss != null) g.customCss = v.customCss;
      if (v.brandLogo) g.brandLogo = v.brandLogo ? { name: v.brandLogo, size: 0 } : g.brandLogo;
      if ("hideCommandBar" in v) g.hide.commandBar = !!v.hideCommandBar;
      if ("hideSiteHeader" in v) g.hide.siteHeader = !!v.hideSiteHeader;
      if ("hideComments" in v) g.hide.comments = !!v.hideComments;
      const n = s.settings.notifications;
      if ("eow" in v) n.eow = !!v.eow;
      if ("smart" in v) n.smart = !!v.smart;
      if ("subAppr" in v) n.subAppr = !!v.subAppr;
      if ("pendingAppr" in v) n.pendingAppr = !!v.pendingAppr;
      if ("dailyReport" in v) n.dailyReport = !!v.dailyReport;
      if ("invoiceMail" in v) n.invoiceMail = !!v.invoiceMail;
      const integ = s.settings.integration;
      if ("toffInt" in v) s.settings.timeoff.integrate = !!v.toffInt;
      if ("calSync" in v) integ.calendarSync = !!v.calSync;
      if ("planner" in v) integ.planner = !!v.planner;
      if (v.sharedEmail) integ.sharedEmail = v.sharedEmail;
      Object.keys(integ.scopes || {}).forEach((k) => {
        if ("scope_" + k in v) integ.scopes[k] = !!v["scope_" + k];
      });
      if (v.logType) g.logs.type = v.logType;
      if (v.logRetention) g.logs.retention = +v.logRetention;
      if ("logsOn" in v) g.logs.enabled = !!v.logsOn;
      s.emailTemplates.forEach((tpl) => {
        if (v["tpl_sub_" + tpl.key] != null) tpl.subject = v["tpl_sub_" + tpl.key];
        if (v["tpl_body_" + tpl.key] != null) tpl.body = String(v["tpl_body_" + tpl.key]).replace(/\n/g, "<br>");
        if ("tpl_on_" + tpl.key in v) tpl.active = !!v["tpl_on_" + tpl.key];
      });
    });
    T.applyLocale && T.applyLocale();
    if (v.dateFormat && T.W) T.W.invalidate();
    T.audit("Settings saved", "Settings", setTab + " updated");
    T.ok("Settings saved.");
    T.render();
  });
  T.act("brand-pick", async () => {
    const files = await T.pickFile(".png,.jpg,.svg", false);
    if (!files.length) return;
    const f = files[0];
  if (f.size > 2 * 1048576) return T.err("Logo must be 2 MB or smaller.");
    const reader = new FileReader();
    reader.onload = () => {
      T.commit((s) => {
        s.settings.general.brandLogo = { name: f.name, size: f.size, preview: String(reader.result) };
      });
      T.ok("Logo selected — save Settings to keep it.");
      T.render();
    };
    reader.readAsDataURL(f);
  });
  T.act("ntf-test-teams", () => {
    const me = T.session.uid;
    T.notify({
      key: "sys-reminder",
      to: [me],
      subject: "Timesheet 365 — submit your week",
      body: "Smart Reminder: you have not submitted the week of " + T.weekRange(T.weekStartOf(T.today())) + ".",
      channel: "Teams",
      templateName: "Smart Reminder",
    });
    T.save();
    T.ok("Test Teams reminder posted to Activity.");
  });
  T.act("xls-migrate", () => {
    U.modal({
      title: "Excel migration",
      size: "lg",
      body: h`<p>Map columns: Employee · Date · Client · Project · Task · Hours · Status</p><table class="t-tbl t-tbl-s"><thead><tr><th>Excel column</th><th>Timesheet field</th></tr></thead><tbody><tr><td>A Employee</td><td>User</td></tr><tr><td>B Date</td><td>Date</td></tr><tr><td>C Project</td><td>Client : Project</td></tr><tr><td>D Hours</td><td>Duration</td></tr></tbody></table><p class="t-muted">Preview: 128 rows ready · Import writes to weekly timesheets.</p>`,
      actions: [
        { label: "Cancel" },
        {
          label: "Import 128 row(s)",
          primary: true,
          onClick: () => {
            T.commit((s) => s.imports.push({ id: T.id("imp"), at: T.now(), rows: 128, by: uid() }));
            T.audit("Excel migration", "Import", "128 rows");
            T.ok("Imported 128 rows from Excel.");
          },
        },
      ],
    });
  });
  T.act("mb-validate", () => {
    T.commit((s) => (s.settings.integration.sharedValidated = true));
    T.ok("Shared mailbox " + T.s().settings.integration.sharedEmail + " validated.");
  });
  T.act("lock-add", async () => {
    const from = prompt("Lock from (YYYY-MM-DD)", T.today().slice(0, 8) + "01");
    if (!from) return;
    const to = prompt("Lock to (YYYY-MM-DD)", T.today());
    T.commit((s) => s.locks.push({ id: T.id("lk"), from, to: to || from, reason: "Payroll closed", createdBy: uid() }));
    T.ok("Lock period added.");
    T.render();
  });
  T.def("users", {
    title: "Users",
    perm: () => P.can(uid(), "users"),
    render: () => {
      const cols = [
        { k: "n", label: "Name", get: (u) => u.name },
        { k: "e", label: "Email", get: (u) => u.email },
        { k: "r", label: "Role", get: (u) => u.role },
        { k: "d", label: "Department", get: (u) => u.dept },
        { k: "m", label: "Manager", get: (u) => (u.managerId ? T.uname(u.managerId) : "") },
        { k: "s", label: "Status", get: (u) => u.status, html: (u) => T.status(u.status) },
      ];
      return page("Users", "Settings > Users", h`${U.grid({ id: "users", cols, rows: T.s().users, rowId: (u) => u.id, empty: "No Data Available" })}`, h`${U.btn("Add User", "usr-add", { primary: true, icon: "plus" })}${U.btn("Import from CSV", "usr-bulk", { sec: true, icon: "upload" })}${U.btn("Sync Microsoft 365", "usr-add", { sec: true })}`);
    },
  });
  T.act("usr-bulk", () => {
    T.bulk({
      title: "Import users",
      entity: "Users",
      sampleName: "Users_Import_Sample",
      headers: ["Name", "Email", "Role", "Department"],
      sample: [["Jordan Lee", "jordan.lee@northwindlabs.test", "User", "Engineering"]],
      required: ["Name", "Email"],
      validate: (r, seen) => {
        const m = [];
        if (seen[r.Email]) m.push("Duplicate email in file.");
        seen[r.Email] = 1;
        if (T.s().users.some((u) => u.email.toLowerCase() === r.Email.toLowerCase())) m.push("User already exists.");
        if (r.Role && !T.ROLES.includes(r.Role)) m.push("Unknown role.");
        return m;
      },
      commit: (r) =>
        T.commit((s) =>
          s.users.push({
            id: T.id("u"),
            empNo: "9" + ("000" + s.users.length).slice(-3),
            name: r.Name,
            email: r.Email,
            title: r.Role || "User",
            role: r.Role || "User",
            dept: r.Department || "",
            managerId: "u2",
            location: "hq",
            rate: 100,
            onsiteRate: 0,
            costRate: 70,
            autoApprove: false,
            status: "Active",
            guest: false,
            hired: T.today(),
            phone: "",
            custom: {},
          })
        ),
    });
  });
  T.act("usr-add", () => {
    U.modal({
      title: "Sync from Microsoft 365",
      body: h`<p>Import users from Entra ID into the Timesheet 365 user list.</p>${U.chk("fullSync", false, "Full sync (deactivate users not in M365)")}<p class="t-muted">Mock: adds one sample user without touching the network.</p>`,
      actions: [
        { label: "Cancel" },
        {
          label: "Run sync",
          primary: true,
          onClick: () => {
            T.commit((s) => {
              if (!s.users.find((u) => u.email === "demo.sync@northwindlabs.test"))
                s.users.push({ id: T.id("u"), empNo: "9099", name: "Casey Sync", email: "demo.sync@northwindlabs.test", title: "Consultant", role: "User", dept: "Consulting", managerId: "u2", location: "hq", rate: 120, onsiteRate: 0, costRate: 80, autoApprove: false, status: "Active", guest: false, hired: T.today(), phone: "", custom: {} });
            });
            T.audit("M365 user sync", "Users", "1 user added");
            T.ok("Sync complete — 1 user added.");
            T.render();
          },
        },
      ],
    });
  });

  /* ---------- notifications ---------- */
  T.def("notifications", {
    title: "Notifications",
    render: () => {
      const list = T.s().notifications.filter((n) => n.toId === uid()).slice(0, 40);
      return page(
        "Notifications",
        "",
        list.length
          ? T.j(
              list.map((n) => {
                const showAppr = n.action === "approval" && n.refTs && n.refProject;
                const apprRow = showAppr
                  ? T.h`<div class="t-btnrow">${U.btn("Approve from e-mail", "ntf-appr", { cls: "t-btn-ok", a: { "data-id": n.id, "data-do": "Approved" } })}${U.btn("Reject", "ntf-appr", { danger: true, a: { "data-id": n.id, "data-do": "Rejected" } })}</div>`
                  : "";
                return h`<div class="t-msg ${n.read ? "" : "is-unread"}"><h4>${n.subject} <small>${n.channel} · ${T.fdt(n.at)}</small></h4><div class="t-msg-b">${T.raw(n.body)}</div>${apprRow}</div>`;
              })
            )
          : U.empty("No notifications")
      );
    },
  });
  T.act("ntf-appr", (el) => {
    const n = T.byId(T.s().notifications, el.getAttribute("data-id"));
    const action = el.getAttribute("data-do");
    if (!n || !n.refTs || !n.refProject) return;
    const ts = T.byId(T.s().timesheets, n.refTs);
    if (!ts) return T.err("Timesheet no longer available.");
    const comment = action === "Rejected" ? prompt("Rejection comment") : "Approved from e-mail";
    if (action === "Rejected" && !comment) return T.err("Comment required.");
    const r = T.A.decide({ tsId: ts.id, projectId: n.refProject, actor: uid(), action, comment: comment || "" });
    if (r.ok) {
      n.read = true;
      T.save();
      T.ok("Timesheet " + action.toLowerCase() + " from e-mail link.");
      T.render();
    } else T.err(r.error);
  });

  /* ---------- invoice ---------- */
  T.def("invoice", {
    title: "Invoice",
    feature: "invoice",
    perm: () => P.can(uid(), "invoice"),
    render: () => {
      const inv = T.s().invoices;
      return page(
        "Invoice",
        "Invoice",
        h`${U.grid({ id: "invoices", cols: [{ k: "n", label: "Invoice Number", get: (i) => i.number }, { k: "c", label: T.title("client"), get: (i) => (T.client(i.clientId) || {}).name }, { k: "p", label: "Period", get: (i) => T.fd(i.from) + " - " + T.fd(i.to) }, { k: "s", label: "Status", get: (i) => INV.displayStatus(i), html: (i) => T.status(INV.displayStatus(i)) }, { k: "t", label: "Total", get: (i) => T.money(i.total, i.currency), align: "right" }, { k: "od", label: "Overdue", get: (i) => (INV.overdueDays(i) ? INV.overdueDays(i) + " d" : ""), align: "right" }], rows: inv, rowId: (i) => i.id, actions: (i) => h`${U.ib("download", "PDF", "inv-pdf", { "data-id": i.id })}${U.ib("download", "Itemized CSV", "inv-lines", { "data-id": i.id })}${i.status === "Draft" ? U.ib("send", "Send to client", "inv-send", { "data-id": i.id }) : ""}${i.status === "Sent" && i.received < i.total ? U.ib("pay", "Record payment", "inv-pay", { "data-id": i.id }) : ""}`, empty: "No invoices" })}`,
        U.btn("Create invoice", "inv-create", { primary: true, icon: "plus" })
      );
    },
  });
  T.act("inv-pdf", (el) => {
    const i = T.byId(T.s().invoices, el.getAttribute("data-id"));
    if (!i) return;
    TS.download(i.number + ".pdf", INV.pdf(i), "application/pdf");
    T.ok("PDF downloaded.");
  });
  T.act("inv-lines", (el) => {
    const i = T.byId(T.s().invoices, el.getAttribute("data-id"));
    if (!i || !i.lines) return;
    const rows = i.lines.map((l) => [l.desc, T.hm(l.minutes), l.rate, l.amount]);
    TS.download(i.number + "_lines.csv", TS.csv(rows, ["Description", "Hours", "Rate", "Amount"]));
    T.ok("Itemized lines exported.");
  });
  T.act("inv-create", () => {
    const c = T.s().clients.find((x) => x.id === "c1");
    const r = INV.create({ clientId: c.id, from: "2026-11-01", to: "2026-11-30" });
    if (!r.ok) return T.err(r.error);
    T.ok("Invoice " + r.inv.number + " created as Draft.");
    T.render();
  });
  T.act("inv-send", (el) => {
    const r = INV.send(el.getAttribute("data-id"), uid());
    if (r.ok) {
      T.ok("Invoice sent to client by e-mail.");
      T.render();
    } else T.err(r.error);
  });
  T.act("inv-pay", (el) => {
    const id = el.getAttribute("data-id");
    const inv = T.byId(T.s().invoices, id);
  if (!inv) return;
    U.modal({
      title: "Record payment — " + inv.number,
      body: h`${U.fld("Received amount", U.in("amount", String(inv.total - inv.received), { type: "number", step: "0.01" }), { req: true }).s}${U.fld("Paid on", U.date("paidOn", T.today())).s}`,
      actions: [
        { label: "Cancel" },
        {
          label: "Save",
          primary: true,
          onClick: (hd, v) => {
            const r = INV.receive(id, +v.amount, v.paidOn);
            if (r.ok) {
              T.ok("Payment recorded.");
              T.render();
            } else T.err(r.error);
          },
        },
      ],
    });
  });

  /* ---------- leave (Time Off Manager 365) ---------- */
  T.def("leave/home", {
    title: "Time Off Manager 365",
    render: () => {
      const types = T.s().timeoff.types;
      const cards = types.slice(0, 4).map((ty) => {
        const b = TO.balance(uid(), ty.id);
        return h`<div class="t-dash-card"><h3>${ty.name}</h3><p><b>${TO.fmtDays(b.available)}</b> available · ${TO.fmtDays(b.taken)} taken</p></div>`;
      });
      return page(
        "Home",
        "Time Off Manager 365",
        h`<div class="t-dash-row">${T.j(cards)}</div>${U.btn("Apply Leave", "go", { primary: true, a: { "data-path": "/leave/apply" } })}${P.can(uid(), "settings") ? U.btn("Admin dashboard", "go", { sec: true, a: { "data-path": "/leave/admin" } }) : ""}`
      );
    },
  });
  const leaveForm = (T.rt.lv = { typeId: "lt1", from: "", to: "", partial: "Full", hours: "", reason: "", onBehalfUser: "" });
  T.def("leave/apply", {
    title: "Apply Leave",
    render: () => {
      const hr = P.can(uid(), "settings");
      return page(
        "Apply Leave",
        "Time Off Manager 365",
        h`<div class="t-cols t-cols-2">${hr ? U.fld("Employee", U.sel("onBehalfUser", T.activeUsers().map((u) => ({ value: u.id, label: u.name })), leaveForm.onBehalfUser || uid()), { req: true }).s : ""}${U.fld("Leave type", U.sel("typeId", T.s().timeoff.types.map((t) => ({ value: t.id, label: t.name })), leaveForm.typeId), { req: true }).s}${U.fld("From", U.date("from", leaveForm.from), { req: true }).s}${U.fld("To", U.date("to", leaveForm.to), { req: true }).s}${U.fld("Partial day", U.sel("partial", TO.PARTIAL.map((p) => ({ value: p, label: p })), leaveForm.partial)).s}${U.fld("Hours (when partial = Hours)", U.in("hours", leaveForm.hours, { type: "number", step: "0.25" })).s}${U.fld("Reason", U.ta("reason", leaveForm.reason, { rows: 3 }), { req: true }).s}</div>`,
        h`${U.btn("Save draft", "lv-draft", { sec: true })}${U.btn("Submit", "lv-submit", { primary: true })}`
      );
    },
  });
  T.act("lv-draft", () => {
    const v = TS.ui.readForm(document.querySelector(".t-page"));
    const target = v.onBehalfUser || uid();
    const r = TO.apply({ userId: target, typeId: v.typeId, from: v.from, to: v.to || v.from, partial: v.partial, hours: v.hours ? +v.hours : null, reason: v.reason, draft: true, by: uid(), onBehalf: target !== uid() });
    if (r.ok) T.ok("Leave saved as draft.");
    else T.err(Object.values(r.errors || {})[0]);
  });
  T.act("lv-submit", () => {
    const v = TS.ui.readForm(document.querySelector(".t-page"));
    const target = v.onBehalfUser || uid();
    const r = TO.apply({ userId: target, typeId: v.typeId, from: v.from, to: v.to || v.from, partial: v.partial, hours: v.hours ? +v.hours : null, reason: v.reason, by: uid(), onBehalf: target !== uid() });
    if (r.ok) T.ok("Leave submitted for approval.");
    else T.err(Object.values(r.errors || {})[0]);
  });
  T.def("leave/mine", {
    title: "My Leaves",
    render: () => {
      const rows = T.s().timeoff.requests.filter((r) => r.userId === uid());
      return page("My Leaves", "Time Off Manager 365", U.grid({ id: "lv-mine", cols: [{ k: "t", label: "Type", get: (r) => (TO.type(r.typeId) || {}).name }, { k: "f", label: "From", get: (r) => T.fd(r.from) }, { k: "to", label: "To", get: (r) => T.fd(r.to) }, { k: "s", label: "Status", get: (r) => r.status, html: (r) => T.status(r.status) }], rows, rowId: (r) => r.id, empty: "No leave requests" }));
    },
  });
  T.def("leave/approvals", {
    title: "My Approvals",
    render: () => {
      const rows = TO.pendingFor(uid());
      return page("My Approvals", "Time Off Manager 365", rows.length ? T.j(rows.map((r) => h`<div class="t-appr-card"><b>${T.uname(r.userId)}</b> · ${(TO.type(r.typeId) || {}).name} · ${T.fd(r.from)}–${T.fd(r.to)}<div class="t-btnrow">${U.btn("Approve", "lv-appr", { cls: "t-btn-ok", a: { "data-id": r.id, "data-do": "Approved" } })}${U.btn("Reject", "lv-appr", { danger: true, a: { "data-id": r.id, "data-do": "Rejected" } })}</div></div>`)) : U.empty("No pending leave"));
    },
  });
  T.act("lv-appr", (el) => {
    const id = el.getAttribute("data-id");
    const action = el.getAttribute("data-do");
    const comment = action === "Rejected" ? prompt("Rejection reason") : "";
    if (action === "Rejected" && !comment) return T.err("Comment required.");
    const r = TO.decide(id, uid(), action, comment);
    if (r.ok) T.ok("Leave " + action.toLowerCase() + "."); else T.err(r.error);
    T.render();
  });
  T.def("leave/admin", {
    title: "Admin dashboard",
    perm: () => P.can(uid(), "settings"),
    render: () => {
      const S = T.s();
      const today = T.today();
      const absent = S.timeoff.requests.filter((r) => r.status === "Approved" && r.from <= today && r.to >= today).length;
      const pending = S.timeoff.requests.filter((r) => r.status === "Pending").length;
      const byDay = [0, 0, 0, 0, 0, 0, 0];
      S.timeoff.requests.filter((r) => r.status === "Approved").forEach((r) => TO.dayList(r).forEach((d) => byDay[D.dow(d.date)]++));
      return page(
        "Admin dashboard",
        "Time Off Manager 365",
        h`<div class="t-dash-row"><div class="t-dash-card"><h3>On leave today</h3><p><b>${absent}</b></p></div><div class="t-dash-card"><h3>Pending approvals</h3><p><b>${pending}</b></p></div><div class="t-dash-card"><h3>Public holidays</h3><p><b>${S.timeoff.publicHolidays.length}</b></p></div></div><div class="t-dash-card"><h3>Daily absence (approved leave)</h3>${TS.charts.bar({ labels: D.DAYS.map((d) => d.slice(0, 3)), series: [{ name: "Absences", color: "#8764B8", values: byDay }], width: 520, height: 180, format: (v) => T.num(v, 0) })}</div>${U.btn("HR — company leave", "go", { sec: true, a: { "data-path": "/leave/hr" } })}`
      );
    },
  });
  T.def("leave/compoff", {
    title: "Comp Off",
    render: () =>
      page(
        "Comp Off",
        "Time Off Manager 365",
        h`${U.fld("Worked date", U.date("coDate", T.today())).s}${U.fld("Hours worked", U.in("coHours", "8", { type: "number" })).s}${U.fld("Reason", U.ta("coReason", "", { rows: 2 })).s}`,
        U.btn("Submit comp off", "co-submit", { primary: true })
      ),
  });
  T.act("co-submit", () => {
    const v = TS.ui.readForm(document.querySelector(".t-page"));
    const r = TO.compOffRequest({ userId: uid(), date: v.coDate, hours: +v.coHours, reason: v.coReason });
    if (r.ok) T.ok("Comp off submitted."); else T.err(r.error);
  });
  T.def("leave/hr", {
    title: "HR Actions",
    perm: () => P.can(uid(), "settings"),
    render: () =>
      page(
        "HR Actions",
        "Time Off Manager 365",
        h`${U.fld("Company leave name", U.in("clName", "")).s}${U.fld("From", U.date("clFrom", "")).s}${U.fld("To", U.date("clTo", "")).s}${U.btn("Add company leave", "cl-add", { sec: true })}<hr />${U.grid({ id: "companylv", cols: [{ k: "n", label: "Name", get: (c) => c.name }, { k: "f", label: "From", get: (c) => T.fd(c.from) }, { k: "t", label: "To", get: (c) => T.fd(c.to) }], rows: T.s().timeoff.companyLeaves, rowId: (c) => c.id, empty: "No company leaves" })}`
      ),
  });
  T.act("cl-add", () => {
    const v = TS.ui.readForm(document.querySelector(".t-page"));
    const r = TO.addCompanyLeave({ name: v.clName, from: v.clFrom, to: v.clTo });
    if (r.ok) {
      T.ok("Company leave added.");
      T.render();
    } else T.err(r.error);
  });

  /* ---------- expense 365 ---------- */
  T.def("expense/home", { title: "Expense 365", render: () => page("Home", "Expense 365", h`<p>Submit out-of-pocket and mileage claims. Approved claims can be exported to QuickBooks, Xero, or Zoho Books.</p>${U.btn("Add Expense", "go", { primary: true, a: { "data-path": "/expense/add" } })}`) });
  const exForm = (T.rt.ex = { typeId: "et2", date: T.today(), amount: "", merchant: "", description: "", distance: "", routeId: "" });
  const exPayload = (v) => {
    const ty = EX.type(v.typeId);
    const base = { id: T.id("ex"), userId: uid(), typeId: v.typeId, date: v.date, currency: "USD", merchant: v.merchant || "", description: v.description, receipt: ty && ty.mileage ? null : { name: "receipt.pdf", size: 800 } };
    if (ty && ty.mileage) {
      const route = EX.ROUTES.find((r) => r.id === v.routeId);
      const dist = v.distance ? +v.distance : route ? route.mi : 0;
      return Object.assign(base, { distance: dist, distanceUnit: "mi", amount: EX.mileageAmount(dist, "mi"), merchant: route ? route.name : "Mileage" });
    }
    return Object.assign(base, { amount: +v.amount });
  };
  T.def("expense/add", {
    title: "Add Expense",
    render: () => {
      const ty = EX.type(exForm.typeId);
      const mileage = ty && ty.mileage;
      const amountFields = mileage
        ? T.h`${U.fld("Route", U.sel("routeId", EX.ROUTES.map((r) => ({ value: r.id, label: r.name + " (" + r.mi + " mi)" })), exForm.routeId)).s}${U.fld("Distance (miles)", U.in("distance", exForm.distance, { type: "number", step: "0.1" }), { req: true }).s}`
        : T.h`${U.fld("Amount", U.in("amount", exForm.amount, { type: "number", step: "0.01" }), { req: true }).s}${U.fld("Merchant", U.in("merchant", exForm.merchant)).s}`;
      return page(
        "Add Expense",
        "Expense 365",
        h`${U.fld("Type", U.sel("typeId", T.s().expense.types.map((t) => ({ value: t.id, label: t.name })), exForm.typeId, { a: { "data-change": "ex-type" } }), { req: true }).s}${U.fld("Date", U.date("date", exForm.date), { req: true }).s}${amountFields}${U.fld("Description", U.ta("description", exForm.description, { rows: 2 }), { req: true }).s}`,
        h`${U.btn("Save draft", "ex-draft", { sec: true })}${U.btn("Submit", "ex-submit", { primary: true })}`
      );
    },
  });
  T.act("ex-type", (el) => {
    exForm.typeId = el.value;
    T.render();
  });
  T.act("ex-draft", () => {
    const v = TS.ui.readForm(document.querySelector(".t-page"));
    const r = EX.save(exPayload(v), uid(), false);
    if (r.ok) T.ok("Expense saved as draft."); else T.err(Object.values(r.errors || {})[0]);
  });
  T.act("ex-submit", () => {
    const v = TS.ui.readForm(document.querySelector(".t-page"));
    const r = EX.save(Object.assign(exPayload(v), { selfDecl: true }), uid(), true);
    if (r.ok) T.ok("Expense claim submitted."); else T.err(Object.values(r.errors || {})[0]);
  });
  T.def("expense/mine", {
    title: "My Expenses",
    render: () => {
      const rows = T.s().expense.claims.filter((c) => c.userId === uid());
      return page("My Expenses", "Expense 365", U.grid({ id: "ex-mine", cols: [{ k: "n", label: "Ref", get: (c) => c.number }, { k: "d", label: "Date", get: (c) => T.fd(c.date) }, { k: "a", label: "Amount", get: (c) => T.money(c.amountBase, "USD"), align: "right" }, { k: "s", label: "Status", get: (c) => c.status, html: (c) => T.status(c.status) }], rows, rowId: (c) => c.id, empty: "No claims" }));
    },
  });
  T.def("expense/approvals", {
    title: "Approvals",
    render: () => {
      const rows = T.s().expense.claims.filter((c) => EX.eligible(c, uid()));
      return page("Approvals", "Expense 365", rows.length ? T.j(rows.map((c) => h`<div class="t-appr-card"><b>${c.number}</b> ${T.uname(c.userId)} · ${T.money(c.amountBase, "USD")} ${U.btn("Approve", "ex-appr", { cls: "t-btn-ok", a: { "data-id": c.id, "data-do": "Approved" } })}</div>`)) : U.empty("No pending claims"));
    },
  });
  T.act("ex-appr", (el) => {
    const r = EX.decide(el.getAttribute("data-id"), uid(), el.getAttribute("data-do"), "");
    if (r.ok) T.ok("Claim updated."); else T.err(r.error);
    T.render();
  });
  T.def("expense/settings", {
    title: "Expense settings",
    perm: () => P.can(uid(), "settings"),
    render: () => {
      const S = T.s().expense;
      return page(
        "Settings",
        "Expense 365",
        h`<h3 class="t-h4">Expense types</h3>${U.grid({ id: "extypes", cols: [{ k: "n", label: "Name", get: (t) => t.name }, { k: "c", label: "Code", get: (t) => t.code }, { k: "r", label: "Receipt over", get: (t) => (t.receiptOver != null ? T.money(t.receiptOver, "USD") : "—") }], rows: S.types, rowId: (t) => t.id, empty: "No types" })}<h3 class="t-h4">Cost centers</h3>${U.grid({ id: "excc", cols: [{ k: "n", label: "Name", get: (c) => c.name }, { k: "c", label: "Code", get: (c) => c.code }], rows: S.costCenters, rowId: (c) => c.id, empty: "No cost centers" })}<h3 class="t-h4">Accounting export</h3><p class="t-muted">QuickBooks · Xero · Zoho Books connectors update approved claims in the mock audit log.</p>${U.btn("Export to QuickBooks", "ex-export-qb", { sec: true, icon: "download" })}`
      );
    },
  });
  T.act("ex-export-qb", () => {
    const rows = T.s().expense.claims.filter((c) => c.status === "Approved");
    TS.download("Expense_QuickBooks.csv", TS.csv(rows.map((c) => [c.number, c.date, c.amountBase, c.merchant]), ["Ref", "Date", "Amount", "Merchant"]));
    T.audit("Accounting export", "Expense", "QuickBooks CSV " + rows.length + " claims");
    T.ok("Exported " + rows.length + " approved claims.");
  });
  T.def("admin/roles", {
    title: "Roles",
    perm: () => P.can(uid(), "settings"),
    render: () => {
      const caps = ["settings", "clients.edit", "projects.edit", "tasks.edit", "workflow", "dashboard", "invoice", "reportsProjects"];
      const roleOk = (role, cap) => {
        const u = T.s().users.find((x) => x.role === role && x.status === "Active");
        return u ? P.can(u.id, cap) : false;
      };
      const rows = [
        { role: "Admin", desc: "Full administration and settings" },
        { role: "Program Manager", desc: "Program-level reporting and approvals" },
        { role: "Project Manager", desc: "Project maintenance and approvals" },
        { role: "Project Coordinator", desc: "Bulk operations and reporting" },
        { role: "Project Observer", desc: "Read-only reporting" },
        { role: "User", desc: "Timesheets and daily tracking" },
        { role: "No access", desc: "Signed in but cannot use Timesheet 365" },
      ];
      return page(
        "Roles",
        "Administration",
        h`<p class="t-muted">Role capabilities are enforced in this mock-up through <code>P.can</code> checks (sample matrix below).</p>${U.grid({ id: "roles", cols: [{ k: "r", label: "Role", get: (x) => x.role }, { k: "d", label: "Description", get: (x) => x.desc }, { k: "c", label: "Users", get: (x) => T.s().users.filter((u) => u.role === x.role).length, align: "right" }], rows, rowId: (x) => x.role, empty: "—" })}<h3 class="t-h4">Permission matrix (sample)</h3><div class="t-gwrap"><table class="t-tbl t-tbl-s"><thead><tr><th>Capability</th>${T.j(rows.slice(0, 6).map((r) => T.h`<th>${r.role}</th>`))}</tr></thead><tbody>${T.j(caps.map((cap) => T.h`<tr><td>${cap}</td>${T.j(rows.slice(0, 6).map((r) => T.h`<td>${roleOk(r.role, cap) ? "✔" : "—"}</td>`))}</tr>`))}</tbody></table></div>${U.btn("Open Users", "go", { sec: true, a: { "data-path": "/users" } })}`
      );
    },
  });

  /* ---------- admin: workflows, delegation, planner ---------- */
  T.def("admin/workflows", {
    title: "Approval Workflow",
    feature: "workflow",
    perm: () => P.can(uid(), "workflow"),
    render: () => {
      const rows = T.s().workflows;
      return page(
        "Approval Workflow",
        "Administration",
        U.grid({ id: "wfs", cols: [{ k: "n", label: "Name", get: (w) => w.name }, { k: "d", label: "Description", get: (w) => w.desc }, { k: "l", label: "Levels", get: (w) => w.levels.length, align: "right" }, { k: "s", label: "Status", get: (w) => w.status, html: (w) => T.status(w.status) }], rows, rowId: (w) => w.id, actions: (w) => U.ib("edit", "Edit workflow", "wf-edit", { "data-id": w.id }), empty: "No workflows" }),
        U.btn("Add workflow", "wf-add", { sec: true, icon: "plus" })
      );
    },
  });
  T.act("wf-edit", (el) => {
    const w = T.byId(T.s().workflows, el.getAttribute("data-id"));
    if (!w) return;
    U.modal({
      title: "Edit workflow — " + w.name,
      size: "md",
      body: h`${U.fld("Name", U.in("name", w.name)).s}${U.fld("Description", U.ta("desc", w.desc || "", { rows: 2 })).s}<p class="t-muted">${w.levels.length} level(s): ${T.j(w.levels.map((l, i) => "L" + (i + 1) + " " + l.mode + " (" + l.approvers.map((a) => T.A.specLabel(a)).join(", ") + ")"), "; ")}</p>`,
      actions: [
        { label: "Cancel" },
        {
          label: "Save",
          primary: true,
          onClick: (hd, v) => {
            w.name = v.name || w.name;
            w.desc = v.desc || "";
            T.save();
            T.ok("Workflow saved.");
            T.render();
          },
        },
      ],
    });
  });
  T.act("wf-add", () => {
    U.modal({
      title: "Add workflow",
      body: h`${U.fld("Name", U.in("name", "Custom PM flow")).s}${U.fld("Levels", U.in("levels", "2", { type: "number", min: 1, max: 5 })).s}`,
      actions: [
        { label: "Cancel" },
        {
          label: "Create",
          primary: true,
          onClick: (hd, v) => {
            const n = Math.min(5, Math.max(1, +v.levels || 1));
            const levels = [];
            for (let i = 0; i < n; i++) levels.push({ mode: "Any", approvers: [{ type: i ? "program-manager" : "project-manager" }] });
            T.commit((s) => s.workflows.push({ id: T.id("wf"), name: v.name || "New workflow", desc: "", levels, status: "Active" }));
            T.ok("Workflow created.");
            T.render();
          },
        },
      ],
    });
  });
  T.def("admin/delegation", {
    title: "Delegation",
    feature: "delegation",
    render: () => {
      const rows = T.s().delegations;
      return page(
        "Delegation",
        "Administration",
        U.grid({ id: "deleg", cols: [{ k: "t", label: "Title", get: (d) => d.title }, { k: "f", label: "From", get: (d) => T.uname(d.delegatorId) }, { k: "to", label: "To", get: (d) => T.uname(d.delegateeId) }, { k: "r", label: "Range", get: (d) => T.fd(d.start) + " - " + T.fd(d.end) }, { k: "s", label: "Status", get: (d) => (d.status ? "Active" : "Inactive"), html: (d) => T.status(d.status ? "Active" : "Inactive") }], rows, rowId: (d) => d.id, empty: "No delegations" }),
        U.btn("Add delegation", "deleg-add", { primary: true, icon: "plus" })
      );
    },
  });
  T.act("deleg-add", () => {
    U.modal({
      title: "Add delegation",
      body: h`${U.fld("Title", U.in("title", "Coverage while travelling")).s}${U.fld("Delegator", U.sel("delegatorId", T.activeUsers().map((u) => ({ value: u.id, label: u.name })), uid())).s}${U.fld("Delegatee", U.sel("delegateeId", T.activeUsers().map((u) => ({ value: u.id, label: u.name })), "u9")).s}${U.fld("From", U.date("start", T.today())).s}${U.fld("To", U.date("end", D.addDays(T.today(), 14))).s}`,
      actions: [
        { label: "Cancel" },
        {
          label: "Save",
          primary: true,
          onClick: (hd, v) => {
            T.commit((s) =>
              s.delegations.push({ id: T.id("dg"), title: v.title, delegatorId: v.delegatorId, delegateeId: v.delegateeId, start: v.start, end: v.end, type: "Active", status: true, reason: "", createdBy: uid() })
            );
            T.ok("Delegation saved.");
            T.render();
          },
        },
      ],
    });
  });
  T.def("admin/planner", {
    title: "Resource Planner",
    perm: () => P.can(uid(), "planner"),
    render: () => {
      const S = T.s();
      const plans = S.planner.plans;
      const alloc = S.allocations.slice(0, 12);
      return page(
        "Resource Planner",
        "Administration",
        h`<p class="t-muted">Planner sync maps tasks to Microsoft Planner plans. Resource allocations show weekly hours per person and project.</p>${U.btn("Sync Planner now", "pl-sync", { primary: true, icon: "sync" })}${U.grid({ id: "planner", cols: [{ k: "n", label: "Plan", get: (p) => p.name }, { k: "pid", label: T.title("project"), get: (p) => (T.project(p.projectId) || {}).name }, { k: "t", label: "Tasks", get: (p) => (p.tasks || []).length, align: "right" }, { k: "s", label: "Last sync", get: () => T.fdt(S.settings.integration.plannerSynced || S.planner.lastSync || T.now()) }], rows: plans, rowId: (p) => p.id, empty: "No planner plans synced" })}<div class="t-dash-card"><h3>Resource allocation (hours / week)</h3>${TS.charts.bar({ labels: alloc.map((a) => T.uname(a.userId).split(" ")[0]), series: [{ name: "Allocated", color: "#00B894", values: alloc.map((a) => a.hoursPerWeek) }], width: 640, height: 180, format: (v) => v + "h" })}<p class="t-muted">${alloc.length} active allocation rows from Administration → Projects / Tasks.</p></div><div class="t-alloc-grid">${T.j(plans.map((pl) => T.h`<div class="t-alloc-plan"><h4 class="t-h4">${pl.name}</h4><ul>${T.j((pl.tasks || []).map((t) => T.h`<li><b>${t.title}</b> · ${T.uname(t.assigneeId)} · due ${T.fd(t.due)} · ${t.bucket}</li>`))}</ul></div>`))}</div>`
      );
    },
  });
  T.act("pl-sync", () => {
    const at = T.now();
    T.commit((s) => {
      s.settings.integration.plannerSynced = at;
      s.planner.lastSync = at;
    });
    T.audit("Planner sync", "Integration", "Plans refreshed (mock Graph)");
    T.ok("Planner plans synced — no network in this mock-up.");
    T.render();
  });

  /* ---------- stubs: site, power bi, outlook ---------- */
  T.def("site", { title: "Site contents", render: () => page("Site contents", "SharePoint", U.note("Opens the Northwind Labs team site document library in the real tenant.")) });
  T.def("powerbi", {
    title: "Power BI",
    feature: "powerBI",
    render: () =>
      page(
        "Power BI",
        "Apps",
        T.has("powerBI")
          ? h`<div class="t-dash-card"><h3>Executive report (mock embed)</h3><p class="t-muted">Production uses Power BI Embedded with SharePoint list connectors. This panel simulates the published report pages offline.</p><div class="t-pbi-embed" role="img" aria-label="Sample Power BI report preview"><div class="t-pbi-tabs"><span class="is-on">Overview</span><span>Utilisation</span><span>Invoices</span></div><div class="t-pbi-charts">${TS.charts.bar({ labels: ["Acme", "Globex", "Initech", "Umbrella"], series: [{ name: "Billable h", color: "#0078d4", values: [420, 280, 190, 360] }], width: 480, height: 140, format: (v) => v + "h" })}</div><div class="t-pbi-kpis"><span><b>87%</b> utilisation</span><span><b>12</b> pending</span><span><b>$84k</b> WIP</span></div></div>${U.btn("Download .pbix stub", "pbi-dl", { sec: true, icon: "download" })}${U.btn("Open in Power BI Service", "pbi-open", { sec: true })}`
          : U.upgradePrompt("powerBI")
      ),
  });
  T.act("pbi-dl", () => {
    T.dlText("Timesheet365_Sample_Dataset.txt", "Power BI: connect to SharePoint Online lists exported from Timesheet 365.\nMeasures: Billable Hours, Utilisation, Pending Count.");
    T.ok("Dataset readme downloaded.");
  });
  T.act("pbi-open", () => {
    U.alertBox("Power BI Service", "Would open the published workspace report in a new browser tab (requires Entra sign-in and Power BI Pro licenses).");
  });
  T.def("outlook", {
    title: "Outlook",
    render: () => {
      const evs = T.s().calendarEvents.filter((e) => e.userId === uid()).slice(0, 8);
      return page(
        "Outlook calendar sync",
        "Outlook",
        h`<div class="t-cols t-cols-2"><div class="t-dash-card"><h3>Permissions</h3><ul><li><code>Calendars.Read</code> — read meeting subjects and times</li><li><code>offline_access</code> — refresh without signing in each week</li></ul>${U.chk("olConn", !!T.s().settings.integration.calendarSync, "Calendar sync enabled")}</div><div class="t-dash-card"><h3>Connected mailbox</h3><p>${T.me().email}</p><p class="t-muted">Shared mailbox for notifications: ${T.s().settings.integration.sharedEmail}</p></div></div><div class="t-dash-card"><h3>Upcoming meetings (sample)</h3>${U.grid({ id: "ol-ev", cols: [{ k: "s", label: "Subject", get: (e) => e.subject }, { k: "d", label: "Date", get: (e) => T.fd(e.date) }, { k: "t", label: "Time", get: (e) => e.start + "–" + e.end }], rows: evs, rowId: (e) => e.id, empty: "No events" })}</div>${U.btn("Open Weekly Timesheet", "go", { primary: true, a: { "data-path": "/home/weekly" } })}${U.btn("Sync now", "ol-sync", { sec: true })}`
      );
    },
  });
  T.act("ol-sync", () => {
    T.audit("Outlook calendar sync", "Integration", T.plural(T.s().calendarEvents.length, "event") + " in cache");
    T.ok("Calendar events refreshed (mock). Use Sync Calender Events on the weekly grid.");
  });
})();