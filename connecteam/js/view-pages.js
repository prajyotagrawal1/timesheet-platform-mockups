/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: hub web pages (Overview, Users, Jobs, Scheduling, Time Off, Forms, Tasks,
 * Updates, Chat, Directory, Documents, Automations, Sales, account Settings) and employee web root.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var A = CT.act;
  var W = CT.w;

  function pad(title, body, crumbs) {
    CT.pageMeta = { crumbs: crumbs || [title] };
    return h`<div class="ct-pad" data-testid="page-${(title || "").toLowerCase().replace(/\W+/g, "-")}">${body}</div>`;
  }
  function head(title, sub, actions) {
    return W.head(title, sub, actions || "");
  }

  /* ---------------- Overview ---------------- */
  CT.pages.overview = function () {
    var S = CT.S();
    var me = CT.me();
    var today = CT.today();
    var clocks = CT.clocks();
    var pendingReq = S.requests.filter(function (r) { return r.status === "pending"; }).length;
    var pendingTO = (S.toRequests || []).filter(function (r) { return r.status === "pending"; }).length;
    var waiting = 0;
    var clocked = 0;
    clocks.forEach(function (ck) {
      CT.usersOfClock(ck.id).forEach(function (u) {
        var st = C.status(u.id, today);
        if (st.running) clocked += 1;
        var p = C.period(ck.id, today);
        var a = C.approval(u.id, p.start);
        if (a.submittedAt && !a.approvedAt) waiting += 1;
      });
    });
    var late = 0;
    var onTimeOff = 0;
    clocks.forEach(function (ck) {
      CT.usersOfClock(ck.id).forEach(function (u) {
        var st = C.status(u.id, today);
        if (st.late || st.running_late) late += 1;
        if (st.timeOff) onTimeOff += 1;
      });
    });
    var cards = [
      { label: "Clocked in now", value: clocked, href: "#/timeclock", tone: "blue", icon: "clock" },
      { label: "Timesheets waiting", value: waiting, href: "#/timeclock", tone: "amber", icon: "clipboard" },
      { label: "Pending shift requests", value: pendingReq, href: "#/timeclock", tone: "purple", icon: "inbox" },
      { label: "Time-off requests", value: pendingTO, href: "#/timeoff/requests", tone: "green", icon: "sun" },
    ];
    var attend = h`<section class="ct-card" data-testid="overview-attendance"><div class="ct-card-h"><h3>Attendance today</h3><a class="ct-linkbtn" href="#/timeclock">Open Today</a></div><div class="ct-tiles ct-tiles-s">${[
      { label: "Running late", value: late, tone: "amber" },
      { label: "Clocked in", value: clocked, tone: "blue" },
      { label: "On time off", value: onTimeOff, tone: "green" },
    ].map(function (a) { return h`<div class="ct-tile"><span>${a.label}</span><strong class="ct-tone-${a.tone}">${a.value}</strong></div>`; })}</div></section>`;
    var quick = clocks.map(function (ck) {
      var period = C.period(ck.id, today);
      return h`<a class="ct-card ct-ov-clock" href="#/timeclock/${ck.id}/today"><div class="ct-card-h"><strong>${ck.name}</strong>${CT.badge(C.periodLabel(period), "gray")}</div><p class="ct-hint">${CT.plural(CT.usersOfClock(ck.id).length, "user")} · Access Today, Timesheets and Payroll Prep</p><span class="ct-linkbtn">Open clock ${CT.i("chevR", 14)}</span></a>`;
    });
    return pad("Overview", h`${head("Overview", "Good " + (D.time(CT.now()).slice(0, 2) < "12" ? "morning" : "afternoon") + ", " + CT.firstName(me.id) + ". Here's what's happening at " + S.company.name + ".", W.btn("Open Time Clock", "goTimeclock", { primary: true, icon: "clock" }))}
      <div class="ct-tiles" data-testid="overview-tiles">${cards.map(function (c) {
        return h`<a class="ct-tile ct-tile-link" href="${c.href}"><span>${CT.i(c.icon, 16)} ${c.label}</span><strong class="ct-tone-${c.tone}">${c.value}</strong></a>`;
      })}</div>
      ${attend}
      <section class="ct-card"><div class="ct-card-h"><h3>Time clocks</h3><a class="ct-linkbtn" href="#/timeclock">Manage</a></div><div class="ct-ov-grid">${quick}</div></section>
      <section class="ct-card"><div class="ct-card-h"><h3>Quick links</h3></div><div class="ct-chiprow">
        <a class="ct-chip" href="#/scheduling">Job Scheduling</a>
        <a class="ct-chip" href="#/jobs">Jobs</a>
        <a class="ct-chip" href="#/timeoff">Time Off</a>
        <a class="ct-chip" href="#/users">Users</a>
        <a class="ct-chip" href="#/settings/general">Account settings</a>
      </div></section>`, ["Overview"]);
  };
  CT.on("goTimeclock", function () { CT.go("timeclock"); });

  /* ---------------- Users ---------------- */
  CT.pages.users = function (route) {
    var tab = route.parts[1] || "users";
    var S = CT.S();
    var q = (CT.V.usersQ || "").toLowerCase();
    var tabs = [
      { id: "users", label: "Users" },
      { id: "groups", label: "Smart Groups" },
      { id: "admins", label: "Admins" },
      { id: "policies", label: "Company Policies" },
      { id: "payrates", label: "Pay Rates" },
    ];
    var body;
    if (tab === "groups") {
      body = h`<div class="ct-tablewrap"><table class="ct-table" data-testid="smart-groups"><thead><tr><th>Group</th><th>Members</th><th>Rule</th></tr></thead><tbody>${S.smartGroups.map(function (g) {
        return h`<tr><td><strong>${g.name}</strong></td><td>${CT.groupMembers(g.id).length}</td><td class="ct-hint">${g.kind === "all" ? "Everyone" : g.kind === "manual" ? "Manual list" : "Rule-based"}</td></tr>`;
      })}</tbody></table></div>`;
    } else if (tab === "admins") {
      body = h`<div class="ct-tablewrap"><table class="ct-table" data-testid="admins"><thead><tr><th>Admin</th><th>Role</th><th>Permissions summary</th></tr></thead><tbody>${Object.keys(S.admins).map(function (id) {
        var u = CT.user(id); var a = S.admins[id];
        return h`<tr><td>${W.avatarName(u)}</td><td>${CT.roleLabel(u)}</td><td class="ct-hint">${a.approveTimesheets ? "Approve · " : ""}${a.usersEdit ? "Edit users · " : ""}${a.integrations ? "Integrations" : ""}</td></tr>`;
      })}</tbody></table></div>`;
    } else if (tab === "policies") {
      body = h`<div class="ct-tiles">${["Attendance", "Conduct", "Safety", "Remote work", "Dress code", "Devices"].map(function (n, i) {
        return h`<div class="ct-tile"><span>Policy ${i + 1}</span><strong>${n}</strong><small class="ct-hint">Published · Acknowledge on hire</small></div>`;
      })}</div>`;
    } else if (tab === "payrates") {
      body = h`<div class="ct-tablewrap"><table class="ct-table" data-testid="payrates"><thead><tr><th>User</th><th>Type</th><th class="ct-r">Rate</th><th>OT eligible</th></tr></thead><tbody>${CT.activeUsers().filter(function (u) { return u.payType; }).map(function (u) {
        var r = C.rateRec(u.id, CT.today());
        return h`<tr><td>${W.avatarName(u)}</td><td>${u.payType}</td><td class="ct-r ct-num">${r ? CT.money(r.rate) : "—"}</td><td>${u.otEligible === false ? "No" : "Yes"}</td></tr>`;
      })}</tbody></table></div>`;
    } else {
      var list = CT.activeUsers().filter(function (u) { return !q || u.name.toLowerCase().indexOf(q) !== -1 || (u.email || "").toLowerCase().indexOf(q) !== -1 || (u.dept || "").toLowerCase().indexOf(q) !== -1; });
      body = h`<div class="ct-toolbar">${W.search("usersQ", CT.V.usersQ || "", "Search users")}<span class="ct-sp"></span>${W.btn("Invite user", "inviteUser", { primary: true, icon: "plus" })}</div>
        <div class="ct-tablewrap"><table class="ct-table" data-testid="users-table"><thead><tr><th>Name</th><th>Title</th><th>Department</th><th>Role</th><th>Time clock</th><th></th></tr></thead><tbody>${list.map(function (u) {
          var ck = CT.clockOf(u.id);
          return h`<tr><td>${W.avatarName(u, u.email)}</td><td>${u.title || ""}</td><td>${u.dept || ""}</td><td>${CT.roleLabel(u)}</td><td>${ck ? ck.name : "—"}</td><td class="ct-r"><button type="button" class="ct-linkbtn" data-a="editUser" data-uid="${u.id}">Edit</button></td></tr>`;
        })}</tbody></table></div>`;
    }
    return pad("Users", h`${head(S.ui.usersLabel || "Users", "Directory, smart groups, admins, policies and pay rates.")}${W.tabs(tabs, tab, "#/users")}${body}`, [{ label: "Overview", href: "#/overview" }, "Users"]);
  };
  CT.onInput("usersQ", function (el) { CT.V.usersQ = el.value; CT.scheduleRender(); });
  CT.on("inviteUser", function () {
    CT.form({
      title: "Invite user",
      fields: [
        { name: "name", label: "Full name", required: true },
        { name: "email", label: "Email", type: "email", required: true },
        { name: "title", label: "Title", value: "Team member" },
        { name: "dept", label: "Department", value: "Operations" },
        { name: "role", label: "Role", type: "select", options: [{ value: "user", label: "User" }, { value: "manager", label: "Manager" }, { value: "admin", label: "Admin" }], value: "user" },
      ],
      onSubmit: function (v) {
        CT.mut(function (S) {
          var id = CT.nid("u");
          S.users.push({ id: id, name: v.name, email: v.email, title: v.title, dept: v.dept, role: v.role, phone: "", branch: "b1", managerId: "u10", empNo: "E" + (200 + S.users.length), hired: CT.today(), archived: false, payType: "hourly", otEligible: true, kioskCode: String(1000 + (S.users.length % 9000)), custom: {} });
          var ck = S.clocks[0];
          if (ck) ck.userIds.push(id);
          CT.audit("Invited user", v.name, v.email);
        });
        CT.toast("Invitation sent (simulated).");
        return true;
      },
    });
  });
  CT.on("editUser", function (el) {
    var u = CT.user(el.getAttribute("data-uid"));
    if (!u) return;
    CT.form({
      title: "Edit " + u.name,
      fields: [
        { name: "title", label: "Title", value: u.title || "" },
        { name: "dept", label: "Department", value: u.dept || "" },
        { name: "phone", label: "Phone", value: u.phone || "" },
        { name: "role", label: "Role", type: "select", options: [{ value: "user", label: "User" }, { value: "manager", label: "Manager" }, { value: "admin", label: "Admin" }, { value: "owner", label: "Owner" }], value: u.role },
      ],
      onSubmit: function (v) {
        CT.mut(function () { u.title = v.title; u.dept = v.dept; u.phone = v.phone; if (u.role !== "owner") u.role = v.role; });
        CT.toast("User updated.");
        return true;
      },
    });
  });

  /* ---------------- Jobs ---------------- */
  CT.pages.jobs = function (route) {
    var S = CT.S();
    var q = (CT.V.jobsQ || "").toLowerCase();
    var id = route.parts[1];
    if (id) {
      var job = CT.job(id);
      if (!job) return pad("Jobs", CT.empty("briefcase", "Job not found", ""), ["Jobs"]);
      var subs = S.jobs.filter(function (j) { return j.parentId === id && !j.archived; });
      return pad(job.name, h`${head(job.name, job.code + (job.address ? " · " + job.address : ""), h`<a class="ts-btn" href="#/jobs">Back</a>${W.btn("Edit job", "editJob", { primary: true, attrs: 'data-id="' + id + '"' })}`)}
        <section class="ct-card"><div class="ct-card-h"><h3>Details</h3></div><dl class="ct-kv"><div><dt>Code</dt><dd>${job.code}</dd></div><div><dt>Description</dt><dd>${job.desc || "—"}</dd></div><div><dt>Clocks</dt><dd>${(job.clockIds || []).map(function (c) { var ck = CT.clock(c); return ck ? ck.name : c; }).join(", ") || "—"}</dd></div></dl>
        ${(job.files || []).length ? h`<div class="ct-card-h"><h4>Attachments</h4>${W.btn("Attach file", "jobAttach", { attrs: 'data-id="' + id + '"', icon: "plus" })}</div><ul class="ct-list" data-testid="job-files">${job.files.map(function (f) { return h`<li><strong>${f.name}</strong> <span class="ct-hint">${f.size}</span></li>`; })}</ul>` : h`<p class="ct-hint">${W.btn("Attach description file", "jobAttach", { attrs: 'data-id="' + id + '"', icon: "plus" })}</p>`}</section>
        <section class="ct-card"><div class="ct-card-h"><h3>Sub-jobs</h3>${W.btn("Add sub-job", "addSubJob", { attrs: 'data-parent="' + id + '"', icon: "plus" })}</div>
          <ul class="ct-list">${subs.length ? subs.map(function (s) { return h`<li><strong>${s.name}</strong><span class="ct-hint">${s.code}</span></li>`; }) : h`<li class="ct-hint">No sub-jobs yet.</li>`}</ul></section>`, [{ label: "Jobs", href: "#/jobs" }, job.name]);
    }
    var parents = S.jobs.filter(function (j) { return !j.parentId && !j.archived && (!q || j.name.toLowerCase().indexOf(q) !== -1 || (j.code || "").toLowerCase().indexOf(q) !== -1); });
    var cap = CT.plan.limit("jobs");
    var jobCount = S.jobs.filter(function (j) { return !j.parentId && !j.archived; }).length;
    return pad("Jobs", h`${head("Jobs", "Jobs and sub-jobs used when clocking in and on timesheets.", W.btn("Add job", "addJob", { primary: true, icon: "plus" }))}
      ${cap !== Infinity ? h`<p class="ct-hint" data-testid="jobs-cap">${jobCount} of ${cap} jobs on your plan.</p>` : ""}
      <div class="ct-toolbar">${W.search("jobsQ", CT.V.jobsQ || "", "Search jobs")}</div>
      ${parents.length ? h`<div class="ct-jobgrid" data-testid="jobs-grid">${parents.map(function (j) {
        var n = S.jobs.filter(function (x) { return x.parentId === j.id && !x.archived; }).length;
        var inactive = !CT.jobActive(j);
        return h`<a class="ct-card ct-jobcard ${inactive ? "is-inactive" : ""}" href="#/jobs/${j.id}"><span class="ct-jobdot" style="background:${j.color || "#2D6CF6"}"></span><strong>${j.name}</strong><small>${j.code} · ${CT.plural(n, "sub-job")}${inactive ? " · Plan limit" : ""}</small></a>`;
      })}</div>` : CT.empty("briefcase", "No jobs yet", "Add a job to use when employees clock in or fill out timesheets.")}`, [{ label: "Overview", href: "#/overview" }, "Jobs"]);
  };
  CT.onInput("jobsQ", function (el) { CT.V.jobsQ = el.value; CT.scheduleRender(); });
  CT.on("addJob", function () {
    CT.form({
      title: "Add job",
      fields: [
        { name: "name", label: "Job name", required: true },
        { name: "code", label: "Code", required: true },
        { name: "desc", label: "Description", type: "textarea" },
      ],
      onSubmit: function (v) {
        var cap = CT.plan.limit("jobs");
        var n = CT.S().jobs.filter(function (j) { return !j.parentId && !j.archived; }).length;
        if (cap !== Infinity && n >= cap) return "Your plan allows up to " + cap + " jobs. Archive a job or upgrade your plan.";
        CT.mut(function (S) {
          S.jobs.push({ id: CT.nid("job"), parentId: null, name: v.name, code: v.code, desc: v.desc || "", qualified: { users: [], groups: ["sg_all"] }, address: "", lat: null, lng: null, clockIds: S.clocks.map(function (c) { return c.id; }), color: "#2D6CF6", archived: false, custom: {}, files: [], created: CT.today() });
        });
        CT.toast("Job created.");
        return true;
      },
    });
  });
  CT.on("addSubJob", function (el) {
    var parent = el.getAttribute("data-parent");
    CT.form({
      title: "Add sub-job",
      fields: [{ name: "name", label: "Name", required: true }],
      onSubmit: function (v) {
        CT.mut(function (S) {
          var p = CT.job(parent);
          S.jobs.push({ id: CT.nid("sub"), parentId: parent, name: v.name, code: (p.code || "J") + "-" + v.name.slice(0, 3).toUpperCase(), desc: "", qualified: { users: [], groups: [] }, address: "", lat: null, lng: null, clockIds: p.clockIds || [], color: p.color, archived: false, custom: {}, useParent: true, created: CT.today() });
        });
        CT.toast("Sub-job added.");
        return true;
      },
    });
  });
  CT.on("editJob", function (el) {
    var j = CT.job(el.getAttribute("data-id"));
    if (!j) return;
    CT.form({
      title: "Edit job",
      fields: [
        { name: "name", label: "Name", required: true, value: j.name },
        { name: "code", label: "Code", required: true, value: j.code },
        { name: "desc", label: "Description", type: "textarea", value: j.desc || "" },
        { name: "address", label: "Address", value: j.address || "" },
      ],
      onSubmit: function (v) {
        CT.mut(function () { j.name = v.name; j.code = v.code; j.desc = v.desc; j.address = v.address; });
        CT.toast("Job updated.");
        return true;
      },
    });
  });
  CT.on("jobAttach", function (el) {
    var j = CT.job(el.getAttribute("data-id"));
    if (!j) return;
    CT.form({
      title: "Attach file to job",
      fields: [{ name: "name", label: "File name", required: true, placeholder: "Safety-briefing.pdf" }, { name: "size", label: "Size label", value: "128 KB" }],
      onSubmit: function (v) {
        CT.mut(function () {
          j.files = j.files || [];
          j.files.push({ id: CT.nid("jf"), name: v.name, size: v.size || "", uploadedAt: CT.now() });
        });
        CT.toast("File attached (simulated).");
        return true;
      },
    });
  });

  /* ---------------- Scheduling ---------------- */
  CT.pages.scheduling = function (route) {
    var S = CT.S();
    var scId = route.parts[1] || (S.schedulers[0] && S.schedulers[0].id);
    var sc = CT.scheduler(scId);
    if (!sc) return pad("Job Scheduling", CT.empty("calendar", "No scheduler yet", "Create a scheduler to publish shifts."), ["Job Scheduling"]);
    var week = (CT.V.schedWeek = CT.V.schedWeek || D.weekStart(CT.today(), sc.settings.weekStart || 1));
    var end = D.addDays(week, 6);
    var days = D.range(week, end);
    var shifts = S.shifts.filter(function (s) { return s.schedulerId === sc.id && s.date >= week && s.date <= end; });
    var issues = C.schedIssues(sc.id, week, end);
    var users = C.schedUsers(sc.id);
    return pad("Job Scheduling", h`${head(sc.name, "Week of " + D.fmt(week, "MMM D") + " – " + D.fmt(end, "MMM D, YYYY"), h`${W.btn("Previous", "schedWeek", { attrs: 'data-d="-7"' })}${W.btn("Today", "schedWeek", { attrs: 'data-d="0"' })}${W.btn("Next", "schedWeek", { attrs: 'data-d="7"' })}${W.btn("Settings", "schedSettings", { attrs: 'data-sc="' + sc.id + '"', icon: "settings" })}${sc.settings.autoAssign ? W.btn("Auto-assign week", "schedAutoAssign", { attrs: 'data-sc="' + sc.id + '"' }) : ""}${W.btn("Add shift", "schedAdd", { attrs: 'data-sc="' + sc.id + '"', icon: "plus" })}${W.btn("Publish week", "schedPublish", { primary: true, attrs: 'data-sc="' + sc.id + '"', icon: "send" })}`)}
      ${issues.length ? h`<div class="ct-banner ct-banner-amber" data-testid="sched-issues">${CT.i("alertCircle", 16)} ${CT.plural(issues.length, "scheduling issue")} this week. <button type="button" class="ct-linkbtn" data-a="schedShowIssues" data-sc="${sc.id}">Review</button></div>` : ""}
      <div class="ct-sched" data-testid="sched-grid"><div class="ct-sched-h"><span>Team</span>${days.map(function (d) { return h`<span class="${d === CT.today() ? "is-today" : ""}">${D.fmt(d, "ddd D")}</span>`; })}</div>
      ${users.map(function (u) {
        return h`<div class="ct-sched-row"><div class="ct-sched-u">${W.avatarName(u)}</div>${days.map(function (d) {
          var dayShifts = shifts.filter(function (s) { return s.date === d && s.userIds.indexOf(u.id) !== -1; });
          return h`<div class="ct-sched-cell">${dayShifts.map(function (s) {
            return h`<button type="button" class="ct-shiftpill is-${s.status}" style="border-left-color:${s.color || "#2D6CF6"}" data-a="schedEdit" data-id="${s.id}"><strong>${D.fmtTime(d + "T" + s.start)}–${D.fmtTime(C.shiftEnd(s)).replace(/^.* /, "")}</strong><small>${s.title || CT.jobName(s.jobId) || "Shift"}</small></button>`;
          })}${dayShifts.length ? "" : h`<button type="button" class="ct-shiftadd" data-a="schedAdd" data-sc="${sc.id}" data-uid="${u.id}" data-date="${d}" aria-label="Add shift">+</button>`}</div>`;
        })}</div>`;
      })}</div>
      <section class="ct-card"><div class="ct-card-h"><h3>Open shifts</h3></div>${(function () {
        var open = shifts.filter(function (s) { return s.openSpots > 0; });
        return open.length ? h`<ul class="ct-list">${open.map(function (s) { return h`<li><strong>${s.title || "Open shift"}</strong> · ${D.fmt(s.date, "ddd MMM D")} · ${s.openSpots} spot(s) · ${s.claims.length} claim(s) <button type="button" class="ct-linkbtn" data-a="schedEdit" data-id="${s.id}">Manage</button></li>`; })}</ul>` : h`<p class="ct-hint">No open shifts this week.</p>`;
      })()}</section>`, [{ label: "Overview", href: "#/overview" }, "Job Scheduling"]);
  };
  CT.on("schedSettings", function (el) {
    var sc = CT.scheduler(el.getAttribute("data-sc"));
    if (!sc) return;
    var st = sc.settings;
    CT.form({
      title: "Scheduler settings",
      size: "md",
      fields: [
        { name: "autoAssign", type: "checkbox", label: "Enable auto-assign for open shifts", value: !!st.autoAssign },
        { name: "maxWeekHours", label: "Max hours per user per week", type: "number", min: 1, max: 80, value: (st.limitations && st.limitations.maxWeekHours) || 48 },
        { name: "minRestHours", label: "Minimum rest between shifts (hours)", type: "number", min: 0, max: 24, value: (st.limitations && st.limitations.minRestHours) || 8 },
        { name: "hideFieldsFromUsers", type: "checkbox", label: "Hide custom shift fields from employees", value: !!st.hideFieldsFromUsers },
        { name: "fieldName", label: "Custom shift field label", value: (st.fields && st.fields[0] && st.fields[0].name) || "" },
        { name: "fieldShow", type: "checkbox", label: "Show custom field to employees", value: !(st.fields && st.fields[0]) || st.fields[0].showEmployees !== false },
      ],
      onSubmit: function (v) {
        CT.mut(function () {
          st.autoAssign = !!v.autoAssign;
          st.limitations = st.limitations || {};
          st.limitations.maxWeekHours = Number(v.maxWeekHours) || 48;
          st.limitations.minRestHours = Number(v.minRestHours) || 8;
          st.hideFieldsFromUsers = !!v.hideFieldsFromUsers;
          if (v.fieldName) {
            st.fields = st.fields && st.fields.length ? st.fields : [{ id: "sf_crew", type: "text" }];
            st.fields[0].name = v.fieldName;
            st.fields[0].showEmployees = !!v.fieldShow;
          }
        });
        CT.toast("Scheduler settings saved.");
        return true;
      },
    });
  });
  CT.on("schedAutoAssign", function (el) {
    var scId = el.getAttribute("data-sc");
    var week = CT.V.schedWeek || D.weekStart(CT.today(), 1);
    var n = 0;
    CT.mut(function (S) {
      S.shifts.filter(function (s) { return s.schedulerId === scId && s.date >= week && s.date <= D.addDays(week, 6) && s.openSpots > 0 && !s.userIds.length; }).forEach(function (s) {
        var u = C.schedUsers(scId).filter(function (x) { return s.userIds.indexOf(x.id) === -1; })[0];
        if (u) { s.userIds = [u.id]; s.openSpots = 0; n += 1; }
      });
    });
    CT.toast(n ? "Auto-assigned " + n + " open shift(s)." : "No open shifts to assign.");
  });
  CT.on("schedWeek", function (el) {
    var d = +el.getAttribute("data-d");
    var sc = CT.S().schedulers[0];
    if (d === 0) CT.V.schedWeek = D.weekStart(CT.today(), sc.settings.weekStart || 1);
    else CT.V.schedWeek = D.addDays(CT.V.schedWeek || CT.today(), d);
    CT.scheduleRender();
  });
  CT.on("schedAdd", function (el) {
    var scId = el.getAttribute("data-sc");
    var uid = el.getAttribute("data-uid");
    var date = el.getAttribute("data-date") || CT.today();
    var users = C.schedUsers(scId);
    CT.form({
      title: "Add shift",
      fields: [
        { name: "date", label: "Date", type: "date", required: true, value: date },
        { name: "start", label: "Start", type: "time", required: true, value: "09:00" },
        { name: "end", label: "End", type: "time", required: true, value: "17:00" },
        { name: "title", label: "Title", value: "Shift" },
        { name: "userId", label: "Assignee", type: "select", options: users.map(function (u) { return { value: u.id, label: u.name }; }), value: uid || (users[0] && users[0].id) },
        { name: "jobId", label: "Job", type: "select", options: [{ value: "", label: "None" }].concat(CT.S().jobs.filter(function (j) { return !j.parentId && !j.archived; }).map(function (j) { return { value: j.id, label: j.name }; })) },
      ],
      onSubmit: function (v) {
        var r = A.saveShift({ schedulerId: scId, date: v.date, start: v.start, end: v.end, title: v.title, userIds: v.userId ? [v.userId] : [], jobId: v.jobId || null, status: "draft", openSpots: 0, claims: [], confirm: {}, checkIn: {}, done: {}, attend: {}, custom: {}, color: "#2D6CF6" }, CT.meId());
        if (!r.ok) { CT.err(r.error); return false; }
        CT.toast("Shift saved as draft.");
        return true;
      },
    });
  });
  CT.on("schedEdit", function (el) {
    var s = CT.shift(el.getAttribute("data-id"));
    if (!s) return;
    CT.form({
      title: "Edit shift",
      fields: [
        { name: "date", label: "Date", type: "date", required: true, value: s.date },
        { name: "start", label: "Start", type: "time", required: true, value: s.start },
        { name: "end", label: "End", type: "time", required: true, value: s.end },
        { name: "title", label: "Title", value: s.title || "" },
        { name: "status", label: "Status", type: "select", options: [{ value: "draft", label: "Draft" }, { value: "published", label: "Published" }, { value: "cancelled", label: "Cancelled" }], value: s.status },
      ],
      actions: [{ label: "Delete", danger: true, onClick: function () { A.deleteShift(s.id, "one", CT.meId()); CT.toast("Shift deleted."); return true; } }],
      onSubmit: function (v) {
        var r = A.saveShift(Object.assign({}, s, v), CT.meId());
        if (!r.ok) { CT.err(r.error); return false; }
        CT.toast("Shift updated.");
        return true;
      },
    });
  });
  CT.on("schedPublish", function (el) {
    var scId = el.getAttribute("data-sc");
    var week = CT.V.schedWeek;
    var r = A.publishShifts(scId, week, D.addDays(week, 6), {}, CT.meId());
    if (!r.ok) { CT.err(r.error); return; }
    CT.toast("Week published. Employees were notified.");
  });
  CT.on("schedShowIssues", function (el) {
    var scId = el.getAttribute("data-sc");
    var week = CT.V.schedWeek;
    var list = C.schedIssues(scId, week, D.addDays(week, 6));
    CT.layer({ title: "Scheduling issues", body: h`<ul class="ct-list" data-testid="sched-issue-list">${list.map(function (i) { return h`<li><strong>${i.type}</strong> — ${i.text}</li>`; })}</ul>`, actions: [{ label: "Close", primary: true }] });
  });

  /* ---------------- Time Off ---------------- */
  CT.pages.timeoff = function (route) {
    var tab = route.parts[1] || "overview";
    var S = CT.S();
    var tabs = [
      { id: "overview", label: "Overview" },
      { id: "requests", label: "Requests", count: S.toRequests.filter(function (r) { return r.status === "pending"; }).length },
      { id: "balances", label: "Balances" },
      { id: "policies", label: "Policies" },
      { id: "calendar", label: "Calendar" },
    ];
    var body;
    if (tab === "requests") {
      var reqs = S.toRequests.slice().sort(function (a, b) { return a.from < b.from ? 1 : -1; });
      body = h`<div class="ct-toolbar">${W.btn("Request time off", "toRequest", { primary: true, icon: "plus" })}</div>
        <div class="ct-tablewrap"><table class="ct-table" data-testid="to-requests"><thead><tr><th>Employee</th><th>Policy</th><th>Dates</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>${reqs.map(function (r) {
          var pol = CT.policy(r.policyId);
          return h`<tr><td>${W.avatarName(CT.user(r.userId))}</td><td>${pol ? pol.name : r.policyId}</td><td>${D.fmt(r.from, "MMM D")}${r.to !== r.from ? " – " + D.fmt(r.to, "MMM D") : ""}</td><td>${CT.fmtAmount(C.toAmount(r, r.userId), pol && pol.unit)}</td><td><span class="ct-pill ${r.status === "approved" ? "ct-pill-green" : r.status === "pending" ? "ct-pill-blue" : ""}">${r.status}</span></td><td class="ct-r">${r.status === "pending" ? h`<button type="button" class="ts-btn" data-a="toDecide" data-id="${r.id}" data-ok="0">Decline</button> <button type="button" class="ts-btn ts-btn-primary" data-a="toDecide" data-id="${r.id}" data-ok="1">Approve</button>` : ""}</td></tr>`;
        })}</tbody></table></div>`;
    } else if (tab === "balances") {
      body = h`<div class="ct-tablewrap"><table class="ct-table" data-testid="to-balances"><thead><tr><th>Employee</th>${S.toPolicies.filter(function (p) { return !p.archived; }).map(function (p) { return h`<th class="ct-r">${p.name}</th>`; })}</tr></thead><tbody>${CT.activeUsers().slice(0, 20).map(function (u) {
        return h`<tr><td>${W.avatarName(u)}</td>${S.toPolicies.filter(function (p) { return !p.archived; }).map(function (p) {
          var b = C.toBalance(u.id, p.id, CT.today());
          return h`<td class="ct-r ct-num">${CT.fmtAmount(b.available, p.unit)}</td>`;
        })}</tr>`;
      })}</tbody></table></div>`;
    } else if (tab === "policies") {
      body = h`<div class="ct-tiles">${S.toPolicies.map(function (p) {
        return h`<div class="ct-tile"><span style="color:${p.color}">●</span><strong>${p.name}</strong><small>${p.unit} · ${p.limited ? "Accruing" : "Unlimited"} · ${p.archived ? "Archived" : "Active"}</small></div>`;
      })}</div>`;
    } else if (tab === "calendar") {
      var start = D.weekStart(CT.today(), 1);
      var days = D.range(start, D.addDays(start, 13));
      body = h`<div class="ct-to-cal">${days.map(function (d) {
        var on = S.toRequests.filter(function (r) { return r.status === "approved" && r.from <= d && r.to >= d; });
        return h`<div class="ct-to-day ${d === CT.today() ? "is-today" : ""}"><strong>${D.fmt(d, "ddd D")}</strong>${on.map(function (r) { return h`<span class="ct-to-chip">${CT.firstName(r.userId)}</span>`; })}</div>`;
      })}</div>`;
    } else {
      var pending = S.toRequests.filter(function (r) { return r.status === "pending"; }).length;
      body = h`<div class="ct-tiles"><div class="ct-tile"><span>Pending requests</span><strong>${pending}</strong></div><div class="ct-tile"><span>Policies</span><strong>${S.toPolicies.filter(function (p) { return !p.archived; }).length}</strong></div><div class="ct-tile"><span>On leave today</span><strong>${S.toRequests.filter(function (r) { return r.status === "approved" && r.from <= CT.today() && r.to >= CT.today(); }).length}</strong></div></div>
        <div class="ct-toolbar">${W.btn("Request time off", "toRequest", { primary: true, icon: "plus" })}<a class="ts-btn" href="#/timeoff/requests">Review requests</a></div>`;
    }
    return pad("Time Off", h`${head("Time Off", "Policies, balances, requests and who is away.")}${W.tabs(tabs, tab, "#/timeoff")}${body}`, [{ label: "Overview", href: "#/overview" }, "Time Off"]);
  };
  CT.timeOffRequestForm = function (o) {
    var opts = o || {};
    var uid = opts.uid || CT.meId();
    var pols = C.policiesFor(uid);
    if (!pols.length) { CT.err("No time-off policies are assigned to this user."); return; }
    CT.form({
      title: "Request time off",
      fields: [
        { name: "policyId", label: "Policy", type: "select", options: pols.map(function (p) { return { value: p.id, label: p.name }; }), value: pols[0].id },
        { name: "from", label: "From", type: "date", required: true, value: CT.today() },
        { name: "to", label: "To", type: "date", required: true, value: CT.today() },
        { name: "note", label: "Note", type: "textarea" },
      ],
      onSubmit: function (v) {
        var r = A.requestTimeOff({ userId: uid, policyId: v.policyId, from: v.from, to: v.to, allDay: true, note: v.note || "" }, CT.meId());
        if (!r.ok) { CT.err(r.error); return false; }
        CT.toast("Time-off request submitted.");
        return true;
      },
    });
  };
  CT.on("toRequest", function () { CT.timeOffRequestForm({}); });
  CT.on("toDecide", function (el) {
    var okYes = el.getAttribute("data-ok") === "1";
    var r = A.decideTimeOff(el.getAttribute("data-id"), okYes, {});
    if (!r.ok) { CT.err(r.error); return; }
    CT.toast(okYes ? "Request approved." : "Request declined.");
  });

  /* ---------------- Forms / Tasks / Updates / Chat / Docs / Automations / Sales / Directory ---------------- */
  CT.pages.forms = function () {
    var forms = CT.S().forms;
    return pad("Forms", h`${head("Forms", "Collect checklists and field reports.", W.btn("New form", "formNew", { primary: true, icon: "plus" }))}
      ${forms.length ? h`<div class="ct-tablewrap"><table class="ct-table" data-testid="forms"><thead><tr><th>Form</th><th>Assigned</th><th>Submissions</th><th></th></tr></thead><tbody>${forms.map(function (f) {
        return h`<tr><td><strong>${f.name}</strong><small class="ct-sub-l">${f.desc || ""}</small></td><td>${f.assigned === "sg_all" ? "Everyone" : f.assigned}</td><td>${(f.submissions || []).length}</td><td class="ct-r"><button type="button" class="ct-linkbtn" data-a="formView" data-id="${f.id}">Open</button></td></tr>`;
      })}</tbody></table></div>` : CT.empty("clipboard", "No forms yet", "Create a form to collect checklists and reports from the field.")}`, ["Forms"]);
  };
  CT.on("formNew", function () {
    CT.form({
      title: "New form",
      fields: [{ name: "name", label: "Name", required: true }, { name: "desc", label: "Description", type: "textarea" }],
      onSubmit: function (v) {
        var r = A.saveForm({ name: v.name, desc: v.desc || "", assigned: "sg_all", fields: [{ id: "q1", label: "Notes", type: "text", required: false }], submissions: [] }, CT.meId());
        if (!r.ok) { CT.err(r.error); return false; }
        CT.toast("Form created.");
        return true;
      },
    });
  });
  CT.on("formView", function (el) {
    var f = CT.S().forms.filter(function (x) { return x.id === el.getAttribute("data-id"); })[0];
    if (!f) return;
    CT.layer({
      title: f.name,
      body: h`<p class="ct-hint">${f.desc || ""}</p><ol>${(f.fields || []).map(function (q) { return h`<li>${q.label}${q.required ? " *" : ""}</li>`; })}</ol>
        <h4>Submissions (${(f.submissions || []).length})</h4>
        <ul class="ct-list">${(f.submissions || []).slice(0, 20).map(function (s) { return h`<li>${CT.userName(s.userId)} · ${D.fmt(s.at, "MMM D, h:mm A")}</li>`; })}</ul>`,
      actions: [{ label: "Submit as me", primary: true, onClick: function () { A.submitForm(f.id, CT.meId(), { q1: "Completed from web" }); CT.toast("Submitted."); return true; } }, { label: "Close" }],
    });
  });

  CT.pages.tasks = function () {
    var tasks = CT.S().tasks;
    return pad("Quick Tasks", h`${head("Quick Tasks", "Lightweight to-dos for the team.", W.btn("New task", "taskNew", { primary: true, icon: "plus" }))}
      ${tasks.length ? h`<ul class="ct-tasklist" data-testid="tasks">${tasks.map(function (t) {
        return h`<li class="${t.status === "done" ? "is-done" : ""}"><label><input type="checkbox" data-c="taskToggle" data-id="${t.id}" ${t.status === "done" ? TS.raw("checked") : ""}> <strong>${t.title}</strong></label><small>${t.assignees.map(CT.userName).join(", ")}</small></li>`;
      })}</ul>` : CT.empty("check", "No tasks yet", "Create a task and assign it to someone on your team.")}`, ["Quick Tasks"]);
  };
  CT.on("taskNew", function () {
    CT.form({
      title: "New task",
      fields: [
        { name: "title", label: "Title", required: true },
        { name: "assignee", label: "Assignee", type: "select", options: CT.activeUsers().map(function (u) { return { value: u.id, label: u.name }; }), value: CT.meId() },
      ],
      onSubmit: function (v) {
        A.saveTask({ title: v.title, assignees: [v.assignee], status: "open", due: null }, CT.meId());
        CT.toast("Task created.");
        return true;
      },
    });
  });
  CT.onChange("taskToggle", function (el) { A.toggleTask(el.getAttribute("data-id"), CT.meId()); CT.scheduleRender(); });

  CT.pages.updates = function () {
    var ups = CT.S().updates.filter(function (u) { return !u.scheduled; });
    return pad("Updates", h`${head("Updates", "Company announcements.", W.btn("Post update", "updatePost", { primary: true, icon: "plus" }))}
      ${ups.length ? h`<div class="ct-uplist" data-testid="updates">${ups.map(function (u) {
        return h`<article class="ct-card"><div class="ct-card-h"><strong>${u.pinned ? CT.i("flag", 14) : ""} ${u.title}</strong><small>${CT.userName(u.by)} · ${D.fmt(u.at, "MMM D")}</small></div><p>${u.body}</p></article>`;
      })}</div>` : CT.empty("flag", "No updates yet", "Post an announcement for your team.")}`, ["Updates"]);
  };
  CT.on("updatePost", function () {
    CT.form({
      title: "Post update",
      fields: [{ name: "title", label: "Title", required: true }, { name: "body", label: "Body", type: "textarea", required: true }],
      onSubmit: function (v) {
        A.postUpdate({ title: v.title, body: v.body, pinned: false, scheduled: false }, CT.meId());
        CT.toast("Update posted.");
        return true;
      },
    });
  });

  CT.pages.chat = function (route) {
    var S = CT.S();
    var me = CT.meId();
    var chatId = route.parts[1] || (S.chats[0] && S.chats[0].id);
    var chat = S.chats.filter(function (c) { return c.id === chatId; })[0];
    var msgs = (chat && chat.messages) || [];
    var list = h`<aside class="ct-chat-list" data-testid="chat-list">${S.chats.map(function (c) {
      var last = (c.messages && c.messages[c.messages.length - 1]) || {};
      return h`<a class="ct-chat-i ${c.id === chatId ? "is-on" : ""}" href="#/chat/${c.id}"><strong>${CT.chatTitle(c, me)}</strong><small>${last.text || ""}</small></a>`;
    })}</aside>`;
    var pane = chat
      ? h`<section class="ct-chat-pane"><header><strong>${CT.chatTitle(chat, me)}</strong></header><div class="ct-chat-msgs" data-scroll="chat">${msgs.length ? msgs.map(function (m) {
        var uid = m.from || m.userId;
        return h`<div class="ct-chat-m ${uid === me ? "is-me" : ""}"><strong>${CT.firstName(uid)}</strong><p>${m.text}</p><small>${D.fmt(m.at, "MMM D, h:mm A")}</small></div>`;
      }) : h`<p class="ct-hint ct-m-center">No messages yet. Start the conversation below.</p>`}</div><form class="ct-chat-compose" data-a="noop" onsubmit="return false;"><input class="ts-input" data-fk="chatMsg" data-i="chatMsg" placeholder="Write a message" aria-label="Message"><button type="button" class="ts-btn ts-btn-primary" data-a="chatSend" data-id="${chat.id}">Send</button></form></section>`
      : CT.empty("message", "No chats", "Start a conversation from Users.");
    return pad("Chat", h`${head("Chat", "Team messaging (Communication hub).")}<div class="ct-chat">${list}${pane}</div>`, ["Chat"]);
  };
  CT.V.chatDraft = CT.V.chatDraft || "";
  CT.onInput("chatMsg", function (el) { CT.V.chatDraft = el.value; });
  CT.on("chatSend", function (el) {
    var text = (CT.V.chatDraft || "").trim();
    if (!text) return;
    A.sendChat(el.getAttribute("data-id"), CT.meId(), text);
    CT.V.chatDraft = "";
    CT.scheduleRender();
  });

  CT.pages.directory = function () {
    var users = CT.activeUsers();
    return pad("Directory", h`${head("Directory", "Find people across the company.")}
      <div class="ct-dir" data-testid="directory">${users.map(function (u) {
        return h`<div class="ct-card ct-dir-card">${CT.avatar(u, 48)}<div><strong>${u.name}</strong><small>${u.title} · ${u.dept}</small><small>${u.email} · ${u.phone || ""}</small></div></div>`;
      })}</div>`, ["Directory"]);
  };

  CT.pages.docs = function () {
    var docs = CT.S().docs;
    return pad("Documents", h`${head("Documents", "Policies and files that need a signature.", W.btn("Upload document", "docNew", { primary: true, icon: "plus" }))}
      <div class="ct-tablewrap"><table class="ct-table" data-testid="docs"><thead><tr><th>Document</th><th>Assigned</th><th>Signed</th><th></th></tr></thead><tbody>${docs.map(function (d) {
        var signed = Object.keys(d.signed || {}).length;
        return h`<tr><td><strong>${d.name}</strong></td><td>${d.assigned === "sg_all" ? "Everyone" : d.assigned}</td><td>${signed}</td><td class="ct-r"><button type="button" class="ct-linkbtn" data-a="docSign" data-id="${d.id}">Sign as me</button></td></tr>`;
      })}</tbody></table></div>`, ["Documents"]);
  };
  CT.on("docNew", function () {
    CT.form({
      title: "Upload document",
      fields: [{ name: "name", label: "Name", required: true }],
      onSubmit: function (v) {
        A.saveDoc({ name: v.name, assigned: "sg_all", signed: {}, requireSign: true }, CT.meId());
        CT.toast("Document added.");
        return true;
      },
    });
  });
  CT.on("docSign", function (el) {
    var r = A.signDoc(el.getAttribute("data-id"), CT.meId(), CT.me().name);
    if (!r.ok) { CT.err(r.error); return; }
    CT.toast("Document signed.");
  });

  CT.pages.automations = function () {
    var autos = CT.S().automations || [];
    return pad("Automations", h`${head("Automations", "Trigger actions from time-clock events.", W.btn("New automation", "autoNew", { primary: true, icon: "plus" }))}
      <div class="ct-tablewrap"><table class="ct-table" data-testid="automations"><thead><tr><th>Name</th><th>Trigger</th><th>Action</th><th>Runs</th><th>Status</th></tr></thead><tbody>${autos.map(function (a) {
        return h`<tr><td><strong>${a.name}</strong></td><td>${a.trigger}${a.condition ? " · " + a.condition : ""}</td><td>${a.action}</td><td>${a.runs || 0}</td><td>${a.active ? CT.badge("Active", "green") : CT.badge("Off", "gray")}</td></tr>`;
      })}</tbody></table></div>
      <section class="ct-card"><div class="ct-card-h"><h3>Recent runs</h3></div><ul class="ct-list">${(CT.S().automationLog || []).slice(0, 15).map(function (r) { return h`<li>${D.fmt(r.at, "MMM D, h:mm A")} · <strong>${r.automation}</strong> — ${r.text}</li>`; })}</ul></section>`, ["Automations"]);
  };
  CT.on("autoNew", function () {
    CT.form({
      title: "New automation",
      fields: [
        { name: "name", label: "Name", required: true },
        { name: "trigger", label: "Trigger", type: "select", options: [{ value: "clockIn", label: "Clock in" }, { value: "clockOut", label: "Clock out" }, { value: "timesheetSubmitted", label: "Timesheet submitted" }], value: "clockIn" },
        { name: "action", label: "Action", type: "select", options: [{ value: "notify", label: "Notify admins" }, { value: "chat", label: "Message user" }], value: "notify" },
        { name: "message", label: "Message", value: "{name} triggered this automation." },
      ],
      onSubmit: function (v) {
        A.saveAutomation({ name: v.name, trigger: v.trigger, condition: "", action: v.action, message: v.message, active: true, runs: 0 }, CT.meId());
        CT.toast("Automation saved.");
        return true;
      },
    });
  });

  CT.pages.sales = function () {
    return pad("Sales & Activity", h`${head("Sales & Activity", "Optional activity tracking alongside time.")}
      <div class="ct-empty-card">${CT.empty("chart", "Sales board", "Log visits and deals from the mobile Sales feature. This mock-up keeps a lightweight placeholder so the hub navigation matches Connecteam.")}</div>`, ["Sales & Activity"]);
  };

  /* ---------------- Account settings ---------------- */
  CT.pages.settings = function (route) {
    var tab = route.parts[1] || "general";
    var S = CT.S();
    var tabs = [
      { id: "general", label: "General" },
      { id: "branding", label: "Logo and Colors" },
      { id: "billing", label: "Billing" },
      { id: "security", label: "Security" },
      { id: "audit", label: "Audit log" },
      { id: "api", label: "API & webhooks" },
      { id: "integrations", label: "Integrations" },
    ];
    var body;
    if (tab === "branding") {
      body = h`<section class="ct-card"><div class="ct-card-h"><h3>Brand</h3></div><p>Company: <strong>${S.company.name}</strong></p><p class="ct-hint">Logo and accent colors are simulated for this mock-up.</p>
        <label class="ct-srow"><span>Accent color</span><input type="color" value="${S.company.brandColor || "#2D6CF6"}" data-c="brandColor"></label></section>`;
    } else if (tab === "billing") {
      body = h`<section class="ct-card"><div class="ct-card-h"><h3>Plans</h3></div><div class="ct-tiles">
        <div class="ct-tile"><span>Operations</span><strong>${W.hubPlan("ops")}</strong></div>
        <div class="ct-tile"><span>Communication</span><strong>${W.hubPlan("comm")}</strong></div>
        <div class="ct-tile"><span>HR</span><strong>${W.hubPlan("hr")}</strong></div>
      </div><p class="ct-hint">${S.plan.onTrial ? "Trial ends " + D.fmt(S.plan.trialEnds, "MMM D, YYYY") + "." : "Billing cycle: " + S.plan.billing + "."}</p>
      <button type="button" class="ts-btn ts-btn-primary" data-a="upgrade" data-feature="tsApproval">Compare plans</button></section>`;
    } else if (tab === "security") {
      var sec = (S.company && S.company.security) || {};
      body = h`<section class="ct-card"><div class="ct-card-h"><h3>Security</h3></div>
        <label class="ct-srow"><span>Require 2-step verification for admins</span>${CT.switchEl("sec2fa", !!sec.twoFA, 'data-c="secToggle" data-key="twoFA"', "2FA")}</label>
        <label class="ct-srow"><span>App lock on mobile</span>${CT.switchEl("secLock", !!sec.appLock, 'data-c="secToggle" data-key="appLock"', "App lock")}</label>
        <label class="ct-srow"><span>SSO</span>${CT.switchEl("secSso", !!sec.sso, 'data-c="secToggle" data-key="sso"', "SSO")}</label>
      </section>`;
    } else if (tab === "audit") {
      body = h`<div class="ct-tablewrap"><table class="ct-table" data-testid="audit"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Detail</th></tr></thead><tbody>${S.audit.slice(0, 80).map(function (a) {
        return h`<tr><td>${D.fmt(a.at, "MMM D, h:mm A")}</td><td>${CT.userName(a.actor)}</td><td>${a.action}</td><td>${a.target}</td><td>${a.detail}</td></tr>`;
      })}</tbody></table></div>`;
    } else if (tab === "api") {
      body = h`<section class="ct-card"><div class="ct-card-h"><h3>API keys</h3></div><ul class="ct-list">${(S.api.keys || []).map(function (k) {
        return h`<li><strong>${k.name}</strong><code>${k.key}</code><small>Scopes: ${k.scopes.join(", ")}</small></li>`;
      })}</ul></section>
        <section class="ct-card"><div class="ct-card-h"><h3>Webhooks</h3></div><ul class="ct-list">${(S.api.webhooks || []).map(function (w) {
          return h`<li><strong>${w.url}</strong> · ${w.active ? "Active" : "Off"} · ${w.events.length} events · ${(w.deliveries || []).length} deliveries</li>`;
        })}</ul></section>`;
    } else if (tab === "integrations") {
      body = CT.integrationsPanel();
    } else {
      body = h`<section class="ct-card"><div class="ct-card-h"><h3>Company</h3></div>
        <label class="ct-srow"><span>Company name</span><input class="ts-input" data-fk="coName" data-i="coName" value="${S.company.name}"></label>
        <label class="ct-srow"><span>Users sidebar label</span><input class="ts-input" data-fk="usersLabel" data-i="usersLabel" value="${S.ui.usersLabel || "Users"}"></label>
        <label class="ct-srow"><span>Timesheet timezone</span><input class="ts-input" readonly value="${CT.tzLabel()} (${S.company.timezone})" data-testid="co-tz"></label>
        ${CT.isOwner(CT.meId()) ? h`<label class="ct-srow"><span>Earned Wage Access (Clair)</span>${CT.switchEl("coEwa", S.company.ewa !== false, 'data-c="coEwa"', "Clair EWA for employees")}</label>` : ""}
        <button type="button" class="ts-btn ts-btn-primary" data-a="saveGeneral">Save</button>
      </section>`;
    }
    return pad("Settings", h`${head("Settings", "Account-wide preferences.")}${W.tabs(tabs, tab, "#/settings")}${body}`, [{ label: "Overview", href: "#/overview" }, "Settings"]);
  };
  CT.onInput("coName", function (el) { CT.V.coName = el.value; });
  CT.onInput("usersLabel", function (el) { CT.V.usersLabel = el.value; });
  CT.on("saveGeneral", function () {
    CT.mut(function (S) {
      if (CT.V.coName) S.company.name = CT.V.coName;
      if (CT.V.usersLabel != null) S.ui.usersLabel = CT.V.usersLabel;
      CT.audit("Updated company settings", S.company.name, "");
    });
    CT.toast("Settings saved.");
  });
  CT.onChange("coEwa", function (el) {
    if (!CT.isOwner(CT.meId())) { CT.err("Only the account owner can change Clair EWA."); return; }
    CT.mut(function (S) {
      S.company.ewa = el.checked;
      S.otherInt = S.otherInt || {};
      S.otherInt.clair = S.otherInt.clair || {};
      S.otherInt.clair.connected = el.checked;
      CT.audit(el.checked ? "Enabled Clair EWA" : "Disabled Clair EWA", S.company.name);
    });
    CT.toast("Clair setting saved.");
  });
  CT.onChange("brandColor", function (el) { CT.mut(function (S) { S.company.brandColor = el.value; }); CT.toast("Brand color updated."); });
  CT.onChange("secToggle", function (el) {
    CT.mut(function (S) {
      S.company.security = S.company.security || {};
      S.company.security[el.getAttribute("data-key")] = el.checked;
    });
    CT.toast("Security setting saved.");
  });

  /* ---------------- Employee web root ---------------- */
  CT.employeeWebRoot = function (route) {
    var me = CT.me();
    var clock = CT.clockOf(me.id);
    var tsOnly = clock && CT.timesheetsOnly(me.id);
    var tab = route.parts[1] || (tsOnly ? "timesheet" : "clock");
    if (tsOnly && tab === "clock") { TS.route.go("/me/timesheet"); tab = "timesheet"; }
    var nav = [
      tsOnly ? null : { id: "clock", label: "My Time Clock", href: "#/me/clock" },
      { id: "timesheet", label: "My Timesheet", href: "#/me/timesheet" },
      { id: "schedule", label: "My Schedule", href: "#/me/schedule" },
      { id: "timeoff", label: "Time Off", href: "#/me/timeoff" },
      { id: "requests", label: "My Requests", href: "#/me/requests" },
    ];
    var body;
    if (!clock) body = CT.empty("clock", "No time clock", "Ask an admin to add you to a time clock.");
    else if (tab === "timesheet") {
      var period = CT.curPeriod(clock.id);
      body = CT.sheetBody(clock, me.id, period, route, { self: true, admin: false });
    } else if (tab === "schedule") {
      var week = D.weekStart(CT.today(), 1);
      var days = D.range(week, D.addDays(week, 6));
      body = h`<div class="ct-card"><div class="ct-card-h"><h3>This week</h3></div><ul class="ct-list">${days.map(function (d) {
        var sh = C.schedFor(me.id, d, true);
        return h`<li><strong>${D.fmt(d, "ddd MMM D")}</strong>${sh.length ? sh.map(function (s) { return h`<span class="ct-hint"> · ${D.fmtTime(d + "T" + s.start)}–${D.fmtTime(C.shiftEnd(s))} ${s.title || ""}</span>`; }) : h`<span class="ct-hint"> · Off</span>`}</li>`;
      })}</ul></div>`;
    } else if (tab === "timeoff") {
      var pols = C.policiesFor(me.id);
      body = h`<div class="ct-toolbar">${W.btn("Request time off", "toRequest", { primary: true, icon: "plus" })}</div>
        <div class="ct-tiles">${pols.map(function (p) { var b = C.toBalance(me.id, p.id, CT.today()); return h`<div class="ct-tile"><span>${p.name}</span><strong>${CT.fmtAmount(b.available, p.unit)}</strong></div>`; })}</div>
        <div class="ct-tablewrap"><table class="ct-table"><thead><tr><th>Dates</th><th>Policy</th><th>Status</th></tr></thead><tbody>${CT.S().toRequests.filter(function (r) { return r.userId === me.id; }).map(function (r) {
          return h`<tr><td>${D.fmt(r.from, "MMM D")}${r.to !== r.from ? " – " + D.fmt(r.to, "MMM D") : ""}</td><td>${(CT.policy(r.policyId) || {}).name || ""}</td><td>${r.status}</td></tr>`;
        })}</tbody></table></div>`;
    } else if (tab === "requests") {
      var reqs = CT.S().requests.filter(function (r) { return r.userId === me.id; });
      body = h`<div class="ct-tablewrap"><table class="ct-table"><thead><tr><th>Type</th><th>When</th><th>Status</th></tr></thead><tbody>${reqs.map(function (r) {
        return h`<tr><td>${r.type}</td><td>${D.fmt(r.at || r.created || CT.today(), "MMM D, h:mm A")}</td><td>${r.status}</td></tr>`;
      })}</tbody></table></div>`;
    } else if (tsOnly) {
      var period3 = CT.curPeriod(clock.id);
      body = h`<div class="ct-card" data-testid="me-tsonly"><p class="ct-hint">${CT.i("info", 14)} Timesheets app mode is on. Add shifts on your timesheet — clock in/out is disabled.</p>
        <button type="button" class="ts-btn ts-btn-primary" data-a="shAdd" data-uid="${me.id}" data-date="${CT.today()}" data-type="shift">Add shift</button>
        <a class="ts-btn" href="#/me/timesheet">Open timesheet</a></div>`;
    } else {
      var st = C.status(me.id, CT.today());
      var period2 = C.period(clock.id, CT.today());
      var pay = C.timesheet(me.id, period2.start, CT.today());
      body = h`<div class="ct-card ct-me-clock" data-testid="me-clock">
        <div class="ct-card-h"><h3>${clock.name}</h3>${CT.badge(st.label || (st.running ? "Clocked in" : "Clocked out"), st.running ? "green" : "gray")}</div>
        <p class="ct-hint">Today ${CT.hrs(C.day(me.id, CT.today()).net, "hm")} · Period ${CT.hrs(pay.totals.paidMin, "hm")}</p>
        <div class="ct-btnrow">${st.running
          ? h`<button type="button" class="ts-btn" data-a="meBreak">${st.onBreak ? "End break" : "Start break"}</button><button type="button" class="ts-btn ts-btn-danger" data-a="meOut">End shift</button>`
          : h`<button type="button" class="ts-btn ts-btn-primary" data-a="meIn">Start shift</button>`}
          <a class="ts-btn" href="#/me/timesheet">Open timesheet</a></div>
      </div>`;
    }
    CT.pageMeta = { crumbs: ["My Time Clock"] };
    return h`<div class="ct-web ct-me-web"><div class="ct-col"><header class="ct-top"><div class="ct-crumbs"><strong>My dashboard</strong></div><div class="ct-top-r"><button type="button" class="ct-avbtn" data-a="avatarMenu" aria-label="Account">${CT.avatar(me, 32)}</button></div></header>
      <nav class="ct-me-nav">${nav.filter(Boolean).map(function (n) { return h`<a class="${tab === n.id ? "is-active" : ""}" href="${n.href}">${n.label}</a>`; })}</nav>
      <main class="ct-main" data-scroll="main">${body}</main></div></div>`;
  };
  CT.on("meIn", function () {
    var r = A.clockIn(CT.meId(), { device: "pc" });
    if (!r.ok) { CT.err(r.error); return; }
    CT.toast("Shift started.");
  });
  CT.on("meOut", function () {
    var r = A.clockOut(CT.meId(), { device: "pc" });
    if (!r.ok) { CT.err(r.error); return; }
    CT.toast("Shift ended.");
  });
  CT.on("meBreak", function () {
    var st = C.status(CT.meId(), CT.today());
    var r = st.onBreak ? A.endBreak(CT.meId(), {}) : A.startBreak(CT.meId(), null, {});
    if (!r.ok) { CT.err(r.error); return; }
    CT.toast(st.onBreak ? "Break ended." : "Break started.");
  });

  CT.userEditModal = function (uid, fields) {
    var u = CT.user(uid);
    if (!u || !CT.can("usersEdit", { actor: CT.meId(), target: uid })) {
      CT.err("You can't edit this user.");
      return;
    }
    var want = (fields && fields.length && fields[0]) ? fields : ["Pay type", "Overtime eligibility", "Pay rate", "Worker type"];
    var defs = {
      "Worker type": { name: "workerType", label: "Worker type", type: "select", options: [{ value: "", label: "—" }, { value: "employee", label: "Employee" }, { value: "contractor", label: "Contractor" }], value: u.workerType || "" },
      "Pay type": { name: "payType", label: "Pay type", type: "select", options: [{ value: "", label: "—" }, { value: "hourly", label: "Hourly" }, { value: "salary", label: "Salary" }], value: u.payType || "" },
      "Overtime eligibility": { name: "otEligible", label: "Overtime eligible", type: "select", options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }], value: u.otEligible === false ? "no" : "yes" },
      "Pay rate": { name: "rate", label: "Hourly rate (USD)", type: "number", min: 0, step: "0.01", value: (function () { var r = C.rateRec(u.id, CT.today()); return r && r.type === "hourly" ? r.rate : ""; })() },
    };
    var flds = want.map(function (w) { return defs[w]; }).filter(Boolean);
    if (!flds.length) flds = [defs["Pay type"], defs["Overtime eligibility"]];
    CT.form({
      title: "Update " + u.name,
      intro: "Fix missing payroll fields before export.",
      fields: flds,
      onSubmit: function (v) {
        CT.mut(function (S) {
          if ("workerType" in v) u.workerType = v.workerType || null;
          if ("payType" in v) u.payType = v.payType || null;
          if ("otEligible" in v) u.otEligible = v.otEligible === "no" ? false : v.otEligible === "yes" ? true : u.otEligible;
          if (v.rate !== "" && v.rate != null && !isNaN(Number(v.rate))) {
            var rec = S.payRates.filter(function (x) { return x.userId === u.id; })[0];
            if (!rec) { rec = { userId: u.id, type: "hourly", rate: Number(v.rate), from: u.hired || CT.today() }; S.payRates.push(rec); }
            else rec.rate = Number(v.rate);
          }
          CT.audit("Updated user payroll fields", u.name, want.join(", "));
        });
        CT.toast("User updated.");
        return true;
      },
    });
  };

  CT.integrationsPanel = function (clock) {
    var S = CT.S();
    var K = CT.K;
    var clockId = clock && clock.id;
    return h`<div data-testid="integrations-panel">${clock ? h`<p class="ct-hint">Integrations for <strong>${clock.name}</strong> (company-wide payroll apps are shared).</p>` : ""}
      <section class="ct-card"><div class="ct-card-h"><h3>Payroll</h3></div><div class="ct-intgrid">${K.PAYROLL_PROVIDERS.map(function (p) {
        var int = S.payrollInt[p.id] || {};
        return h`<div class="ct-intcard ${int.connected ? "is-on" : ""}"><strong>${p.name}</strong><p class="ct-hint">${p.blurb || ""}</p>${int.connected ? h`<span class="ct-badge ct-badge-green">Connected</span><small>${int.account || ""}</small>` : h`<button type="button" class="ts-btn" data-a="intConnect" data-p="${p.id}" ${clockId ? TS.raw('data-clock="' + clockId + '"') : ""}>Connect</button>`}</div>`;
      })}</div></section>
      <section class="ct-card"><div class="ct-card-h"><h3>Other integrations</h3></div><ul class="ct-list">${K.OTHER_INTEGRATIONS.map(function (x) {
        var on = S.otherInt[x.id] && S.otherInt[x.id].connected;
        var isClair = x.id === "clair";
        return h`<li data-testid="int-${x.id}"><strong>${x.name}</strong> · ${x.group}<p class="ct-hint">${x.text}</p>${isClair && CT.isOwner(CT.meId()) ? h`<label class="ct-srow"><span>Show Clair to employees</span>${CT.switchEl("clairOn", S.company.ewa !== false && on, 'data-c="clairToggle"', "Clair")}</label>` : ""}${on ? h`<span class="ct-badge ct-badge-green">Connected</span>` : h`<button type="button" class="ts-btn" data-a="intOther" data-id="${x.id}">Connect</button>`}</li>`;
      })}</ul></section>
      ${S.syncLog && S.syncLog.length ? h`<section class="ct-card"><div class="ct-card-h"><h3>Sync log</h3></div><div class="ct-tablewrap"><table class="ct-table ct-table-s"><thead><tr><th>When</th><th>Provider</th><th>Status</th><th>Detail</th></tr></thead><tbody>${S.syncLog.slice(0, 15).map(function (s) {
        return h`<tr><td>${D.fmt(s.at, "MMM D, h:mm A")}</td><td>${s.provider}</td><td>${s.status}</td><td>${s.detail}</td></tr>`;
      })}</tbody></table></div></section>` : ""}`;
  };
  CT.on("intConnect", function (el) {
    if (!CT.need("integrations", { actor: CT.meId() })) return;
    var pid = el.getAttribute("data-p");
    var p = CT.K.PAYROLL_PROVIDERS.filter(function (x) { return x.id === pid; })[0];
    CT.form({
      title: "Connect " + (p ? p.name : "payroll"),
      fields: [{ name: "account", label: "Account name", required: true, placeholder: "e.g. Northwind Labs, Inc." }],
      onSubmit: function (v) {
        CT.mut(function (S) {
          var int = S.payrollInt[pid];
          int.connected = true;
          int.at = CT.now();
          int.account = v.account;
          CT.audit("Connected payroll integration", p.name, v.account);
        });
        CT.toast("Connected.");
        return true;
      },
    });
  });
  CT.on("intOther", function (el) {
    if (!CT.need("integrations", { actor: CT.meId() })) return;
    var id = el.getAttribute("data-id");
    CT.mut(function (S) {
      S.otherInt[id] = S.otherInt[id] || {};
      S.otherInt[id].connected = true;
      S.otherInt[id].at = CT.now();
    });
    CT.toast("Integration connected (simulated).");
  });
  CT.onChange("clairToggle", function (el) {
    if (!CT.isOwner(CT.meId())) { CT.err("Only the account owner can change Clair EWA."); return; }
    CT.mut(function (S) {
      S.company.ewa = el.checked;
      S.otherInt.clair = S.otherInt.clair || {};
      S.otherInt.clair.connected = el.checked;
    });
    CT.toast("Clair setting saved.");
  });
})();
