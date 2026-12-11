/*
 * Clockify mock-up: TEAM page (FULL, LIMITED, GROUPS, REMINDERS tabs), invitations, roles, rates,
 * profiles, groups and reminders.
 */
(function () {
  "use strict";
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var A = CK.api;
  var h = CK.h;
  var DAYS = [["1", "Mo"], ["2", "Tu"], ["3", "We"], ["4", "Th"], ["5", "Fr"], ["6", "Sa"], ["0", "Su"]];
  var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var COLS = [["bill", "Billable rate"], ["cost", "Cost rate"], ["role", "Role"], ["group", "Group"], ["weekStart", "Week start"], ["capacity", "Daily capacity"], ["days", "Working days"], ["manager", "Manager"]];

  function ts() {
    var u = CK.runtime.ui;
    if (!u.team) u.team = { status: "ALL", rate: "", cost: "", role: "", group: "", q: "", sel: [], cols: ["bill", "cost", "role", "group"] };
    return u.team;
  }
  function roleBadges(u) {
    var out = [];
    if (u.owner) out.push(U.badge("Owner", "blue"));
    else if (u.admin) out.push(U.badge("Admin", "purple"));
    if (CK.perm.isPM(u)) out.push(U.badge("Project manager", "green"));
    if (CK.S().groups.length && CK.perm.isTM(u) || (u.tmOf || []).length) out.push(U.badge("Team manager", "amber"));
    return out;
  }
  function statusCell(u) {
    if (u.status === "ACTIVE") return U.badge("Active", "green");
    if (u.status === "INACTIVE") return U.badge("Inactive");
    return h`<span class="ck-invited" title="Invitation sent ${F.date(u.invitedAt)}">${CK.icon("mail", 14)} <span class="ck-badge ck-badge-amber">Invited</span></span>`;
  }
  function groupsOf(id) {
    return CK.S().groups.filter(function (g) { return g.memberIds.indexOf(id) !== -1; });
  }
  function managersOf(u) {
    var names = [];
    CK.S().groups.forEach(function (g) {
      if (g.memberIds.indexOf(u.id) !== -1) g.managerIds.forEach(function (m) { if (m !== u.id && names.indexOf(m) === -1) names.push(m); });
    });
    CK.S().users.forEach(function (m) { if ((m.tmOf || []).indexOf(u.id) !== -1 && names.indexOf(m.id) === -1) names.push(m.id); });
    return names.map(CK.userName);
  }

  /* ---------------- view ---------------- */
  CK.views.team = {
    render: function (route) {
      var me = CK.me();
      var admin = CK.perm.isAdmin(me);
      var tab = route.query.tab || "full";
      var tabs = [["full", "FULL"], ["limited", "LIMITED"], ["groups", "GROUPS"], ["reminders", "REMINDERS"]];
      if (!admin && ["limited", "reminders"].indexOf(tab) !== -1) tab = "full";
      var body = ({ full: fullTab, limited: limitedTab, groups: groupsTab, reminders: remindersTab })[tab](me, admin);
      var action = !admin ? "" : tab === "full" ? h`<button class="ck-btn ck-btn-primary" data-act="tm-invite" id="add-member">ADD FULL MEMBER</button>` : tab === "limited" ? h`<button class="ck-btn ck-btn-primary" data-act="tm-add-limited">ADD LIMITED MEMBER</button>` : tab === "groups" ? h`<button class="ck-btn ck-btn-primary" data-act="tm-group-edit">+ ADD NEW GROUP</button>` : h`<button class="ck-btn ck-btn-primary" data-act="tm-rem-edit">ADD NEW REMINDER</button>`;
      return h`${U.pageHead("Team", action)}<div class="ck-tabs">${tabs.filter(function (t) { return admin || ["full", "groups"].indexOf(t[0]) !== -1; }).map(function (t) { return h`<a class="ts-tab ${tab === t[0] ? "is-active" : ""}" href="#/team?tab=${t[0]}" role="tab" aria-selected="${tab === t[0]}">${t[1]}</a>`; })}</div>${body}`;
    },
  };

  function fullTab(me, admin) {
    var s = CK.S();
    var f = ts();
    var seeRates = CK.perm.canSeeRates(me);
    var cols = f.cols.filter(function (c) { return (c !== "bill" && c !== "cost") || seeRates; });
    var ufs = s.userFields.filter(function (x) { return x.status === "VISIBLE"; });
    var visible = CK.perm.visibleUserIds(me);
    var list = s.users.filter(function (u) {
      if (u.status === "LIMITED") return false;
      if (!admin && visible.indexOf(u.id) === -1 && !CK.perm.can("seeRates", me)) { /* regular users still see the member list */ }
      if (f.status === "ACTIVE" && u.status !== "ACTIVE") return false;
      if (f.status === "INACTIVE" && u.status !== "INACTIVE") return false;
      if (f.status === "PENDING" && u.status !== "INVITED") return false;
      if (f.rate === "with" && !C.currentRate(u.billRate)) return false;
      if (f.rate === "without" && C.currentRate(u.billRate)) return false;
      if (f.cost === "with" && !C.currentRate(u.costRate)) return false;
      if (f.cost === "without" && C.currentRate(u.costRate)) return false;
      if (f.role === "owner" && !u.owner) return false;
      if (f.role === "admin" && !u.admin) return false;
      if (f.role === "pm" && !CK.perm.isPM(u)) return false;
      if (f.role === "tm" && !CK.perm.isTM(u)) return false;
      if (f.role === "member" && (u.owner || u.admin || CK.perm.isPM(u) || CK.perm.isTM(u))) return false;
      if (f.group === "__none__" ? groupsOf(u.id).length : f.group && groupsOf(u.id).every(function (g) { return g.id !== f.group; })) return false;
      var q = f.q.trim().toLowerCase();
      return !q || (u.name || "").toLowerCase().indexOf(q) !== -1 || u.email.toLowerCase().indexOf(q) !== -1;
    });
    var sort = U.sortState("team", { key: "name", dir: "asc" });
    list = CK.sortRows(list, sort.key, sort.dir, function (u) {
      if (sort.key === "bill") return C.currentRate(u.billRate) || 0;
      if (sort.key === "cost") return C.currentRate(u.costRate) || 0;
      if (sort.key === "status") return u.status;
      return (u.name || u.email).toLowerCase();
    });
    var pr = U.pager(list, U.pg("team"), "team");
    var sel = f.sel.filter(function (id) { return list.some(function (u) { return u.id === id; }); });
    var selU = sel.map(CK.user);
    var allActive = selU.length && selU.every(function (u) { return u.status === "ACTIVE"; });
    var allInactive = selU.length && selU.every(function (u) { return u.status === "INACTIVE"; });
    return h`<div class="ck-card"><div class="ck-filters">
      <select class="ck-input ck-sm" data-chg="tm-f" data-k="status" aria-label="Status">${TS.ui.options([{ value: "ALL", label: "All" }, { value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive" }, { value: "PENDING", label: "Pending" }], f.status)}</select>
      ${seeRates ? h`<select class="ck-input ck-sm" data-chg="tm-f" data-k="rate" aria-label="Billable rate filter"><option value="">Billable rate</option>${TS.ui.options([{ value: "with", label: "With rate" }, { value: "without", label: "Without rate" }], f.rate)}</select>${CK.plan.has("costRates") ? h`<select class="ck-input ck-sm" data-chg="tm-f" data-k="cost" aria-label="Cost rate filter"><option value="">Cost rate</option>${TS.ui.options([{ value: "with", label: "With rate" }, { value: "without", label: "Without rate" }], f.cost)}</select>` : ""}` : ""}
      <select class="ck-input ck-sm" data-chg="tm-f" data-k="role" aria-label="Role filter"><option value="">Role</option>${TS.ui.options([{ value: "owner", label: "Owner" }, { value: "admin", label: "Admin" }, { value: "pm", label: "Project manager" }, { value: "tm", label: "Team manager" }, { value: "member", label: "Member" }], f.role)}</select>
      <select class="ck-input ck-sm" data-chg="tm-f" data-k="group" aria-label="Group filter"><option value="">Group</option><option value="__none__" ${f.group === "__none__" ? "selected" : ""}>Without group</option>${TS.ui.options(s.groups.map(function (g) { return { value: g.id, label: g.name }; }), f.group)}</select>
      <input class="ck-input ck-sm ck-w200" type="search" placeholder="Search by name or email" aria-label="Search by name or email" value="${f.q}" data-inp="tm-q" data-fk="tm-q">
      <div class="ck-grow"></div><button class="ck-btn ck-btn-ghost" data-act="tm-cols" aria-haspopup="true">${CK.icon("grid", 15)} Columns</button></div>
      ${sel.length && admin ? h`<div class="ck-bulkbar"><strong>${sel.length} selected</strong><button class="ck-btn" data-act="tm-bulk" data-op="off" ${allActive ? "" : "disabled"} title="${allActive ? "" : "Select only active members to deactivate"}">Deactivate</button><button class="ck-btn" data-act="tm-bulk" data-op="on" ${allInactive ? "" : "disabled"} title="${allInactive ? "" : "Select only inactive members to activate"}">Activate</button></div>` : ""}
      <table class="ck-table" data-sortkey="team"><thead><tr>${admin ? h`<th class="ck-chkcol"><input type="checkbox" data-act="tm-all" aria-label="Select all members" ${list.length && sel.length === list.length ? "checked" : ""}></th>` : ""}${U.sortTh("NAME", "name", sort)}
        ${cols.indexOf("bill") !== -1 ? U.sortTh("BILLABLE RATE", "bill", sort) : ""}${cols.indexOf("cost") !== -1 && CK.plan.has("costRates") ? U.sortTh("COST RATE", "cost", sort) : ""}${cols.indexOf("role") !== -1 ? h`<th>ROLE</th>` : ""}${cols.indexOf("group") !== -1 ? h`<th>GROUP</th>` : ""}${cols.indexOf("manager") !== -1 ? h`<th>MANAGER</th>` : ""}${cols.indexOf("weekStart") !== -1 ? h`<th>WEEK START</th>` : ""}${cols.indexOf("capacity") !== -1 ? h`<th>CAPACITY</th>` : ""}${cols.indexOf("days") !== -1 ? h`<th>WORKING DAYS</th>` : ""}${ufs.map(function (x) { return f.cols.indexOf("uf_" + x.id) !== -1 ? h`<th>${x.name.toUpperCase()}</th>` : ""; })}${U.sortTh("STATUS", "status", sort)}<th></th></tr></thead><tbody>
      ${pr.slice.length ? pr.slice.map(function (u) {
        var gs = groupsOf(u.id);
        return h`<tr class="${sel.indexOf(u.id) !== -1 ? "is-sel" : ""}">${admin ? h`<td class="ck-chkcol"><input type="checkbox" data-act="tm-sel" data-id="${u.id}" aria-label="Select ${u.name || u.email}" ${sel.indexOf(u.id) !== -1 ? "checked" : ""}></td>` : ""}
          <td><div class="ck-row">${U.avatar(u, 30)}<div><div>${u.name || h`<span class="ck-muted">(no name yet)</span>`}${u.id === me.id ? h` <span class="ck-muted ck-small">(you)</span>` : ""}</div><div class="ck-muted ck-small">${u.email}</div></div></div></td>
          ${cols.indexOf("bill") !== -1 ? h`<td>${U.rateCell(u.billRate, 'data-act="tm-rate" data-id="' + u.id + '" data-f="billRate"', admin && CK.plan.has("billable"))}</td>` : ""}
          ${cols.indexOf("cost") !== -1 && CK.plan.has("costRates") ? h`<td>${U.rateCell(u.costRate, 'data-act="tm-rate" data-id="' + u.id + '" data-f="costRate"', admin)}</td>` : ""}
          ${cols.indexOf("role") !== -1 ? h`<td>${roleBadges(u).length ? roleBadges(u) : h`<span>Member</span>`} ${admin && !u.owner && u.status !== "INVITED" ? h`<button class="ck-link" data-act="tm-role" data-id="${u.id}">+ Role</button>` : ""}</td>` : ""}
          ${cols.indexOf("group") !== -1 ? h`<td>${gs.map(function (g) { return h`<span class="ck-chip">${g.name}</span> `; })}${admin && CK.plan.has("groups") ? h`<button class="ck-link" data-act="tm-ugroup" data-id="${u.id}">+ Group</button>` : ""}</td>` : ""}
          ${cols.indexOf("manager") !== -1 ? h`<td>${managersOf(u).join(", ") || h`<span class="ck-muted">&mdash;</span>`}</td>` : ""}
          ${cols.indexOf("weekStart") !== -1 ? h`<td>${u.weekStart == null ? "Workspace default" : WEEKDAYS[u.weekStart]}</td>` : ""}
          ${cols.indexOf("capacity") !== -1 ? h`<td>${u.capacity}h${u.partTime ? " (part-time)" : ""}</td>` : ""}
          ${cols.indexOf("days") !== -1 ? h`<td>${DAYS.filter(function (d) { return u.workingDays.indexOf(+d[0]) !== -1; }).map(function (d) { return d[1]; }).join(" ")}</td>` : ""}
          ${ufs.map(function (x) { return f.cols.indexOf("uf_" + x.id) !== -1 ? h`<td>${(u.customFields || {})[x.id] || ""}</td>` : ""; })}
          <td>${statusCell(u)}</td><td class="ck-right">${admin || u.id === me.id ? U.menuBtn("tm-menu", "Member actions", 'data-id="' + u.id + '"') : ""}</td></tr>`;
      }) : h`<tr><td colspan="12">${U.empty("list", "No results", "Try adjusting the filters to get some results.")}</td></tr>`}</tbody></table>${pr.html}</div>`;
  }
  CK.chg["tm-f"] = function (el) { var f = ts(); f[el.getAttribute("data-k")] = el.value; f.sel = []; U.pg("team").page = 1; CK.refresh(); };
  CK.inp["tm-q"] = function (el) { ts().q = el.value; U.pg("team").page = 1; CK.refreshSoon(); };
  CK.act["tm-all"] = function (el) {
    var f = ts();
    f.sel = el.checked ? CK.S().users.filter(function (u) { return u.status !== "LIMITED"; }).map(function (u) { return u.id; }) : [];
    CK.refresh();
  };
  CK.act["tm-sel"] = function (el) {
    var f = ts();
    var id = el.getAttribute("data-id");
    var i = f.sel.indexOf(id);
    if (el.checked && i === -1) f.sel.push(id);
    if (!el.checked && i !== -1) f.sel.splice(i, 1);
    CK.refresh();
  };
  CK.act["tm-cols"] = function (el) {
    var f = ts();
    var ufs = CK.plan.has("userFields") ? CK.S().userFields.filter(function (x) { return x.status === "VISIBLE"; }) : [];
    var items = COLS.concat(ufs.map(function (x) { return ["uf_" + x.id, x.name]; })).map(function (c) {
      return { label: c[1], checked: f.cols.indexOf(c[0]) !== -1, onClick: function () {
        var i = f.cols.indexOf(c[0]);
        if (i === -1) f.cols.push(c[0]); else f.cols.splice(i, 1);
        CK.refresh();
      } };
    });
    TS.ui.menu(el, items, {});
  };
  CK.act["tm-bulk"] = function (el) {
    var f = ts();
    var on = el.getAttribute("data-op") === "on";
    var r = A.setUsersActive(f.sel.slice(), on);
    if (!r.ok) {
      if (r.limit) return CK.plan.upsell("userCap");
      return U.error(r.error);
    }
    U.toast(r.data.length + " member(s) " + (on ? "activated" : "deactivated"));
    f.sel = [];
    CK.refresh();
  };
  CK.act["tm-rate"] = function (el) {
    var u = CK.user(el.getAttribute("data-id"));
    var f = el.getAttribute("data-f");
    if (f === "costRate" && !CK.plan.has("costRates")) return CK.plan.upsell("costRates");
    if (f === "billRate" && !CK.plan.has("billable")) return CK.plan.upsell("billable");
    U.rateModal({ title: (f === "billRate" ? "Billable rate: " : "Cost rate: ") + (u.name || u.email), current: C.currentRate(u[f]), onSave: function (amt, mode, date) { return A.setRate(u.id, f, amt, mode, date); } });
  };
  CK.act["tm-ugroup"] = function (el) {
    var u = CK.user(el.getAttribute("data-id"));
    U.multiPick(el, { items: CK.S().groups.map(function (g) { return { id: g.id, label: g.name }; }), selected: groupsOf(u.id).map(function (g) { return g.id; }), placeholder: "Search groups", emptyText: "No groups yet. Create one on the Groups tab.", onChange: function (ids) { if (U.check(A.setUserGroups(u.id, ids))) CK.refresh(); } });
  };

  /* ---------------- row menu ---------------- */
  CK.act["tm-menu"] = function (el) {
    var u = CK.user(el.getAttribute("data-id"));
    var me = CK.me();
    var admin = CK.perm.isAdmin(me);
    var items = [{ label: "Edit profile", onClick: function () { editProfile(u); } }];
    if (admin) {
      if (u.status === "INVITED") {
        items.push({ label: "Resend invitation", onClick: function () { if (U.check(A.resendInvite(u.id), "Invitation sent to " + u.email)) CK.refresh(); } });
        items.push({ label: "Revoke invitation", danger: true, onClick: function () { U.confirmDelete("Revoke the invitation sent to " + u.email + "?", "Revoke invitation", "REVOKE").then(function (y) { if (y && U.check(A.revokeInvite(u.id), "Invitation revoked")) CK.refresh(); }); } });
      } else if (!u.owner) {
        items.push(u.status === "ACTIVE" ? { label: "Deactivate", onClick: function () { var r = A.setUsersActive([u.id], false); if (U.check(r, (u.name || u.email) + " deactivated")) CK.refresh(); } } : { label: "Activate", onClick: function () {
          var r = A.setUsersActive([u.id], true);
          if (!r.ok && r.limit) return CK.plan.upsell("userCap");
          if (U.check(r, (u.name || u.email) + " activated")) CK.refresh();
        } });
      }
      if (me.owner && u.status === "ACTIVE" && !u.owner) items.push({ label: "Transfer ownership", onClick: function () { transferOwnership(u); } });
      if (me.owner && !u.owner) items.push({ label: "Delete user (CAKE.com)", danger: true, onClick: function () { CK.web.cakeAccount("members"); } });
      if (CK.plan.current() === "enterprise" && u.status === "ACTIVE" && u.id !== me.id) items.push({ label: "Login as", onClick: function () { loginAs(u); } });
    }
    TS.ui.menu(el, items, {});
  };
  function transferOwnership(u) {
    U.confirm("Transfer ownership of " + CK.S().ws.name + " to " + u.name + "? You will become an Admin.", "Transfer ownership", "TRANSFER").then(function (y) {
      if (!y) return;
      CK.commit(function (st) {
        var old = TS.byId(st.users, st.ws.ownerId);
        var nu = TS.byId(st.users, u.id);
        old.owner = false; old.admin = true; nu.owner = true; nu.admin = false;
        st.ws.ownerId = nu.id;
        CK.audit("Users", "Transferred ownership", nu.name, old.name, nu.name);
      });
      U.toast("Ownership transferred to " + u.name);
    });
  }
  function loginAs(u) {
    CK.commit(function (st) {
      st.session.loginAsFrom = st.session.loginAsFrom || st.session.userId;
      CK.audit("Users", "Logged in as", u.name);
      st.session.userId = u.id;
    });
    TS.route.go("/tracker");
    U.toast("Logged in as " + u.name, { type: "info" });
  }

  /* ---------------- invite ---------------- */
  CK.act["tm-invite"] = function () {
    if (!CK.plan.has("userCap") && A.seatCount() >= 5) return CK.plan.upsell("userCap");
    var link = "https://clockify.example/invite/" + CK.S().ws.id;
    U.modal({
      title: "Add full members", size: "md",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="inv-e">Invite by email</label><textarea id="inv-e" class="ck-input" name="emails" rows="3" placeholder="name@company.com, other@company.com" autofocus></textarea><div class="ck-hint">Separate multiple emails with commas, spaces, or semicolons.</div></div>
        <div id="inv-chips" class="ck-chips" aria-live="polite"></div>
        <label class="ck-check"><input type="checkbox" name="names" id="inv-names"><span>Insert names</span></label><div id="inv-namelist"></div>
        <div class="ck-row ck-mt"><input class="ck-input ck-sm ck-grow" readonly value="${link}" aria-label="Invite link"><button type="button" class="ck-btn" data-inv="copy">COPY LINK</button></div>
        <div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SEND INVITE", primary: true, id: "send-invite", onClick: function (hd, v) {
        var p = CK.parseEmails(v.emails);
        var err = hd.el.querySelector("[data-err]");
        if (!p.ok.length) { err.textContent = p.bad.length ? "Not a valid email: " + p.bad[0] : "Enter at least one email address."; return false; }
        if (p.bad.length) { err.textContent = "Not a valid email: " + p.bad.join(", "); return false; }
        var names = p.ok.map(function (e, i) { var inp = hd.el.querySelector('[data-nm="' + i + '"]'); return inp ? inp.value : ""; });
        var r = A.inviteUsers(p.ok, v.names ? names : null);
        if (!r.ok) {
          if (r.limit) { setTimeout(function () { CK.plan.upsell("userCap"); }, 0); return; }
          err.textContent = r.error;
          return false;
        }
        U.toast(r.data.added.length + " invitation(s) sent" + (r.data.skipped.length ? ". Skipped: " + r.data.skipped.join("; ") : ""));
        ts().status = "ALL";
        CK.refresh();
      } }],
      onOpen: function (hd) {
        var ta = hd.el.querySelector("textarea");
        var chips = hd.el.querySelector("#inv-chips");
        var nl = hd.el.querySelector("#inv-namelist");
        var cb = hd.el.querySelector("#inv-names");
        function draw() {
          var p = CK.parseEmails(ta.value);
          chips.innerHTML = p.ok.map(function (e) { return '<span class="ck-chip">' + TS.esc(e) + "</span>"; }).join("") + p.bad.map(function (e) { return '<span class="ck-chip ck-chip-bad" title="Not a valid email">' + TS.esc(e) + "</span>"; }).join("");
          if (cb.checked) {
            var keep = {};
            nl.querySelectorAll("[data-nm]").forEach(function (n) { keep[n.getAttribute("data-email")] = n.value; });
            nl.innerHTML = p.ok.map(function (e, i) { return '<div class="ck-row ck-mt"><span class="ck-grow ck-small">' + TS.esc(e) + '</span><input class="ck-input ck-sm" data-nm="' + i + '" data-email="' + TS.esc(e) + '" maxlength="50" placeholder="Name" aria-label="Name for ' + TS.esc(e) + '" value="' + TS.esc(keep[e] || "") + '"></div>'; }).join("");
          } else nl.innerHTML = "";
        }
        ta.addEventListener("input", draw);
        cb.addEventListener("change", draw);
        hd.el.addEventListener("click", function (e) {
          if (e.target.closest('[data-inv="copy"]')) {
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).catch(function () {});
            U.toast("Invite link copied");
          }
        });
      },
    });
  };

  /* ---------------- profile and roles ---------------- */
  function editProfile(u) {
    var me = CK.me();
    var admin = CK.perm.isAdmin(me);
    var ufs = CK.plan.has("userFields") ? CK.S().userFields.filter(function (x) { return x.status === "VISIBLE"; }) : [];
    U.modal({
      title: "Edit profile", size: "md",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="ep-n">Name</label><input id="ep-n" class="ck-input" name="name" value="${u.name}" maxlength="50" ${admin || u.id === me.id ? "" : "disabled"}></div>
        <div class="ck-row2"><div class="ck-field"><label class="ck-label" for="ep-w">Week starts on</label><select id="ep-w" class="ck-input" name="weekStart"><option value="">Workspace default</option>${TS.ui.options(WEEKDAYS.map(function (d, i) { return { value: String(i), label: d }; }), u.weekStart == null ? "" : String(u.weekStart))}</select></div>
        <div class="ck-field"><label class="ck-label" for="ep-c">Daily capacity (hours)</label><input id="ep-c" class="ck-input" name="capacity" inputmode="decimal" value="${u.capacity}"></div></div>
        <div class="ck-field"><label class="ck-label">Working days</label><div class="ck-row">${DAYS.map(function (d) { return h`<label class="ck-check"><input type="checkbox" name="wd" value="${d[0]}" ${u.workingDays.indexOf(+d[0]) !== -1 ? "checked" : ""}><span>${d[1]}</span></label>`; })}</div></div>
        <label class="ck-check"><input type="checkbox" name="partTime" ${u.partTime ? "checked" : ""}><span>Part-time employment</span></label>
        <div class="ck-field ck-mt"><label class="ck-label" for="ep-u">User ID</label><input id="ep-u" class="ck-input" name="userCode" value="${u.userCode || ""}" maxlength="50" ${admin ? "" : "disabled"}></div>
        ${ufs.map(function (x) { return h`<div class="ck-field"><label class="ck-label">${x.name}</label>${x.type === "DROPDOWN_SINGLE" ? h`<select class="ck-input" name="uf_${x.id}"><option value="">-</option>${TS.ui.options(x.options, (u.customFields || {})[x.id])}</select>` : h`<input class="ck-input" name="uf_${x.id}" value="${(u.customFields || {})[x.id] || ""}" placeholder="${x.placeholder || ""}">`}</div>`; })}
        <div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, id: "save-profile", onClick: function (hd, v) {
        var days = [].concat(v.wd || []).map(Number);
        var patch = { name: v.name.trim(), weekStart: v.weekStart === "" ? null : +v.weekStart, capacity: +v.capacity, workingDays: days, partTime: !!v.partTime };
        if (admin) patch.userCode = v.userCode;
        if (ufs.length) { patch.customFields = Object.assign({}, u.customFields); ufs.forEach(function (x) { patch.customFields[x.id] = v["uf_" + x.id]; }); }
        var r = A.updateProfile(u.id, patch);
        if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
        U.toast("Profile saved");
        CK.refresh();
      } }],
    });
  }
  CK.act["tm-role"] = function (el) {
    var u = CK.user(el.getAttribute("data-id"));
    var me = CK.me();
    if (!CK.plan.has("permissions")) return CK.plan.upsell("permissions");
    var s = CK.S();
    var pmIds = s.projects.filter(function (p) { return p.members.some(function (m) { return m.userId === u.id && m.manager; }); }).map(function (p) { return p.id; });
    var tmG = s.groups.filter(function (g) { return g.managerIds.indexOf(u.id) !== -1; }).map(function (g) { return g.id; });
    var tmU = (u.tmOf || []).slice();
    U.modal({
      title: "Roles: " + (u.name || u.email), size: "md",
      body: h`<div class="ck-form"><label class="ck-check ck-block"><input type="checkbox" name="admin" ${u.admin ? "checked" : ""} ${me.owner ? "" : "disabled"}><span><strong>Admin</strong> <span class="ck-muted ck-small">${me.owner ? "" : "(only the owner can change this)"}</span></span></label>
        <div class="ck-field ck-mt"><label class="ck-label">Project manager of ${CK.plan.has("pm") ? "" : U.lockChip("pm")}</label><div class="ck-checklist">${s.projects.filter(function (p) { return !p.archived && !p.template; }).map(function (p) { return h`<label class="ck-check ck-block"><input type="checkbox" name="pm" value="${p.id}" ${pmIds.indexOf(p.id) !== -1 ? "checked" : ""} ${CK.plan.has("pm") ? "" : "disabled"}><span>${U.dot(p.color, 8)} ${p.name}</span></label>`; })}</div></div>
        <div class="ck-field"><label class="ck-label">Team manager of ${CK.plan.has("teamManager") ? "" : U.lockChip("teamManager")}</label><div class="ck-checklist">${s.groups.map(function (g) { return h`<label class="ck-check ck-block"><input type="checkbox" name="tmg" value="${g.id}" ${tmG.indexOf(g.id) !== -1 ? "checked" : ""} ${CK.plan.has("teamManager") ? "" : "disabled"}><span>Group: ${g.name}</span></label>`; })}${s.users.filter(function (x) { return x.status === "ACTIVE" && x.id !== u.id; }).map(function (x) { return h`<label class="ck-check ck-block"><input type="checkbox" name="tmu" value="${x.id}" ${tmU.indexOf(x.id) !== -1 ? "checked" : ""} ${CK.plan.has("teamManager") ? "" : "disabled"}><span>${x.name}</span></label>`; })}</div></div>
        <div class="ck-hint">A member can approve as a team manager or as a project manager, not both.</div><div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, id: "save-roles", onClick: function (hd, v) {
        var arr = function (x) { return x == null ? [] : Array.isArray(x) ? x : (x === false ? [] : [x]); };
        var r = A.setRoles(u.id, { admin: me.owner ? !!v.admin : undefined, pmProjectIds: CK.plan.has("pm") ? arr(v.pm) : undefined, tmUserIds: CK.plan.has("teamManager") ? arr(v.tmu) : undefined, tmGroupIds: CK.plan.has("teamManager") ? arr(v.tmg) : undefined });
        if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
        U.toast("Roles updated");
        CK.refresh();
      } }],
    });
  };

  /* ---------------- limited ---------------- */
  function limitedTab() {
    var s = CK.S();
    var list = s.users.filter(function (u) { return u.status === "LIMITED"; });
    return h`<div class="ck-card"><div class="ck-pad ck-muted">Limited members have a name and a kiosk PIN, no email. They clock in on kiosks only and are billed at the kiosk-limited seat price.</div>
      <table class="ck-table"><thead><tr><th>NAME</th><th>KIOSK PIN</th><th>KIOSKS</th><th></th></tr></thead><tbody>${list.length ? list.map(function (u) {
        var ks = s.kiosks.filter(function (k) { return !k.status || k.status === "ACTIVE"; }).filter(function (k) { return (k.assignees.userIds || []).indexOf(u.id) !== -1; });
        return h`<tr><td><div class="ck-row">${U.avatar(u, 28)} ${u.name}</div></td><td><span class="ck-mono">${"\u2022".repeat(6)}</span> <button class="ck-link" data-act="tm-pin" data-id="${u.id}">Show PIN</button></td><td>${ks.map(function (k) { return k.name; }).join(", ") || h`<span class="ck-muted">&mdash;</span>`}</td><td class="ck-right">${U.menuBtn("tm-lim-menu", "Limited member actions", 'data-id="' + u.id + '"')}</td></tr>`;
      }) : h`<tr><td colspan="4">${U.empty("list", "No limited members", "Add someone who only needs to clock in on a kiosk.")}</td></tr>`}</tbody></table></div>`;
  }
  CK.act["tm-add-limited"] = function () {
    if (!CK.plan.has("kiosk")) return CK.plan.upsell("kiosk");
    U.modal({ title: "Add limited member", size: "sm", body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="al-n">Name</label><input id="al-n" class="ck-input" name="name" maxlength="50" autofocus></div><div class="ts-error" data-err></div></div>`, actions: [{ label: "CANCEL" }, { label: "ADD", primary: true, onClick: function (hd, v) {
      var r = A.addLimited(v.name);
      if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
      U.toast(v.name + " added. Their kiosk PIN is " + CK.S().pins[r.data.id]);
      CK.refresh();
    } }] });
  };
  CK.act["tm-pin"] = function (el) {
    var id = el.getAttribute("data-id");
    U.modal({ title: "Kiosk PIN: " + CK.userName(id), size: "sm", body: h`<p>PIN: <strong class="ck-mono">${(CK.S().pins || {})[id] || "not set"}</strong></p><p class="ck-muted">Share it privately. It is only used on assigned kiosks.</p>`, actions: [{ label: "CLOSE", primary: true }] });
  };
  CK.act["tm-lim-menu"] = function (el) {
    var u = CK.user(el.getAttribute("data-id"));
    TS.ui.menu(el, [
      { label: "Convert to full member", onClick: function () {
        U.modal({ title: "Convert to full member", size: "sm", body: h`<div class="ck-form"><p>${u.name} gets an email invitation and keeps their time.</p><div class="ck-field"><label class="ck-label" for="cv-e">Email</label><input id="cv-e" class="ck-input" type="email" name="email" autofocus></div><div class="ts-error" data-err></div></div>`, actions: [{ label: "CANCEL" }, { label: "SEND INVITE", primary: true, onClick: function (hd, v) {
          var r = A.convertLimited(u.id, v.email);
          if (!r.ok) { if (r.limit) { setTimeout(function () { CK.plan.upsell("userCap"); }, 0); return; } hd.el.querySelector("[data-err]").textContent = r.error; return false; }
          U.toast("Invitation sent to " + v.email);
          CK.refresh();
        } }] });
      } },
      { label: "Regenerate PIN", onClick: function () { CK.commit(function (s) { s.pins[u.id] = String(Math.floor(100000 + Math.random() * 900000)); CK.audit("Users", "Regenerated kiosk PIN", u.name); }); U.toast("New PIN generated for " + u.name); } },
      { label: "Delete", danger: true, onClick: function () { U.confirmDelete("Delete " + u.name + "? Their time is kept as a deleted user.", "Delete limited member").then(function (y) { if (y && U.check(A.deleteUser(u.id), "Member deleted")) CK.refresh(); }); } },
    ], {});
  };

  /* ---------------- groups ---------------- */
  function groupsTab(me, admin) {
    var s = CK.S();
    if (!CK.plan.has("groups")) return U.upsellPage("groups", "Organize people into groups, give groups project access and assign team managers.");
    return h`<div class="ck-card"><table class="ck-table"><thead><tr><th>NAME</th><th>MEMBERS</th><th>TEAM MANAGERS</th><th>PROJECT ACCESS</th><th></th></tr></thead><tbody>${s.groups.length ? s.groups.map(function (g) {
      var projs = s.projects.filter(function (p) { return (p.groupIds || []).indexOf(g.id) !== -1; });
      return h`<tr><td><strong>${g.name}</strong></td><td><span class="ck-count">${g.memberIds.length}</span> ${g.memberIds.slice(0, 4).map(function (id) { return h`<span class="ck-chip">${CK.userName(id)}</span> `; })}${g.memberIds.length > 4 ? h`<span class="ck-muted">+${g.memberIds.length - 4}</span>` : ""}</td>
        <td>${g.managerIds.length ? g.managerIds.map(function (id) { return h`<span class="ck-chip">${CK.userName(id)}</span> `; }) : h`<span class="ck-muted">&mdash;</span>`}</td>
        <td>${projs.map(function (p) { return h`<span class="ck-chip">${U.dot(p.color, 8)} ${p.name}</span> `; })}${admin ? h`<button class="ck-link" data-act="tm-group-access" data-id="${g.id}">+ Access</button>` : ""}</td>
        <td class="ck-right">${admin ? U.menuBtn("tm-group-menu", "Group actions", 'data-id="' + g.id + '"') : ""}</td></tr>`;
    }) : h`<tr><td colspan="5">${U.empty("list", "No groups yet", "Create a group to organize people and give them project access.")}</td></tr>`}</tbody></table></div>`;
  }
  CK.act["tm-group-menu"] = function (el) {
    var g = CK.group(el.getAttribute("data-id"));
    TS.ui.menu(el, [
      { label: "Edit group", onClick: function () { CK.act["tm-group-edit"]({ getAttribute: function () { return g.id; } }); } },
      { label: "Delete", danger: true, onClick: function () { U.confirmDelete("Delete the group " + g.name + "? Members stay in the workspace.", "Delete group").then(function (y) { if (y && U.check(A.deleteGroup(g.id), "Group deleted")) CK.refresh(); }); } },
    ], {});
  };
  CK.act["tm-group-edit"] = function (el) {
    var id = el.getAttribute("data-id");
    var g = id ? CK.group(id) : null;
    var s = CK.S();
    var users = s.users.filter(function (u) { return u.status === "ACTIVE"; });
    U.modal({
      title: g ? "Edit group" : "Add new group", size: "md",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="gr-n">Group name</label><input id="gr-n" class="ck-input" name="name" value="${g ? g.name : ""}" maxlength="100" autofocus></div>
        <div class="ck-field"><label class="ck-label">Members</label><div class="ck-checklist">${users.map(function (u) { return h`<label class="ck-check ck-block"><input type="checkbox" name="mem" value="${u.id}" ${g && g.memberIds.indexOf(u.id) !== -1 ? "checked" : ""}><span>${u.name}</span></label>`; })}</div></div>
        <div class="ck-field"><label class="ck-label">Team managers ${CK.plan.has("teamManager") ? "" : U.lockChip("teamManager")}</label><div class="ck-checklist">${users.map(function (u) { return h`<label class="ck-check ck-block"><input type="checkbox" name="mgr" value="${u.id}" ${g && g.managerIds.indexOf(u.id) !== -1 ? "checked" : ""} ${CK.plan.has("teamManager") ? "" : "disabled"}><span>${u.name}</span></label>`; })}</div></div>
        <div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: g ? "SAVE" : "CREATE", primary: true, id: "save-group", onClick: function (hd, v) {
        var arr = function (x) { return x == null || x === false ? [] : Array.isArray(x) ? x : [x]; };
        var r = g ? A.updateGroup(g.id, { name: v.name, memberIds: arr(v.mem), managerIds: arr(v.mgr) }) : A.createGroup(v.name);
        if (r.ok && !g) r = A.updateGroup(r.data.id, { memberIds: arr(v.mem), managerIds: arr(v.mgr) });
        if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
        U.toast("Group saved");
        CK.refresh();
      } }],
    });
  };
  CK.act["tm-group-access"] = function (el) {
    var g = CK.group(el.getAttribute("data-id"));
    var projs = CK.S().projects.filter(function (p) { return !p.archived && !p.template; });
    U.multiPick(el, { items: projs.map(function (p) { return { id: p.id, label: p.name, color: p.color }; }), selected: projs.filter(function (p) { return (p.groupIds || []).indexOf(g.id) !== -1; }).map(function (p) { return p.id; }), placeholder: "Search projects", onChange: function (ids) {
      projs.forEach(function (p) {
        var has = (p.groupIds || []).indexOf(g.id) !== -1;
        if (ids.indexOf(p.id) !== -1 && !has) A.addProjectMembers(p.id, [], [g.id]);
        if (ids.indexOf(p.id) === -1 && has) A.removeProjectGroup(p.id, g.id);
      });
      CK.refresh();
    } });
  };

  /* ---------------- reminders ---------------- */
  function remindersTab() {
    var s = CK.S();
    if (!CK.plan.has("reminders")) return U.upsellPage("reminders", "Remind people to track their time with daily, weekly or monthly rules.");
    function who(r) {
      if (r.recipients.everyone) return "Everyone";
      return r.recipients.userIds.map(CK.userName).concat(r.recipients.groupIds.map(function (g) { return CK.group(g) ? CK.group(g).name : ""; })).join(", ");
    }
    return h`<div class="ck-card"><table class="ck-table"><thead><tr><th>NAME</th><th>REPEAT</th><th>EXPECTED</th><th>RECIPIENTS</th><th>SENDS</th><th>ENABLED</th><th></th></tr></thead><tbody>${s.reminders.length ? s.reminders.map(function (r) {
      return h`<tr><td>${r.name}</td><td>${CK.cap(r.repeat)}</td><td>${r.basis === "capacity" ? "Their work capacity" : r.thresholdH + "h"}</td><td>${who(r)}</td><td>${r.repeat === "weekly" ? WEEKDAYS[r.day] + " " : r.repeat === "monthly" ? "Day " + r.day + " " : ""}${r.time}</td>
        <td><label class="ck-switch"><input type="checkbox" data-chg="tm-rem-on" data-id="${r.id}" ${r.enabled ? "checked" : ""} aria-label="Enable ${r.name}"><span class="ck-switch-track"></span></label></td><td class="ck-right">${U.menuBtn("tm-rem-menu", "Reminder actions", 'data-id="' + r.id + '"')}</td></tr>`;
    }) : h`<tr><td colspan="7">${U.empty("list", "No reminders", "Add a rule to nudge people who have not tracked enough time. Reminders skip time off.")}</td></tr>`}</tbody></table></div>`;
  }
  CK.chg["tm-rem-on"] = function (el) {
    var r = TS.byId(CK.S().reminders, el.getAttribute("data-id"));
    if (U.check(A.saveReminder(Object.assign({}, r, { enabled: el.checked })))) CK.refresh();
  };
  CK.act["tm-rem-menu"] = function (el) {
    var r = TS.byId(CK.S().reminders, el.getAttribute("data-id"));
    TS.ui.menu(el, [
      { label: "Edit", onClick: function () { CK.act["tm-rem-edit"]({ getAttribute: function () { return r.id; } }); } },
      { label: "Delete", danger: true, onClick: function () { U.confirmDelete("Delete the reminder " + r.name + "?", "Delete reminder").then(function (y) { if (y && U.check(A.deleteReminder(r.id), "Reminder deleted")) CK.refresh(); }); } },
    ], {});
  };
  CK.act["tm-rem-edit"] = function (el) {
    if (!CK.plan.has("reminders")) return CK.plan.upsell("reminders");
    var id = el.getAttribute("data-id");
    var r = id ? TS.byId(CK.S().reminders, id) : { name: "", repeat: "daily", basis: "capacity", thresholdH: 8, recipients: { everyone: true, userIds: [], groupIds: [] }, day: 5, time: "17:00", enabled: true, lastRun: "" };
    var s = CK.S();
    U.modal({
      title: id ? "Edit reminder" : "Add new reminder", size: "md",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="rm-n">Name</label><input id="rm-n" class="ck-input" name="name" value="${r.name}" maxlength="100" placeholder="e.g. Friday timesheet reminder" autofocus></div>
        <div class="ck-row2"><div class="ck-field"><label class="ck-label" for="rm-r">Repeat</label><select id="rm-r" class="ck-input" name="repeat">${TS.ui.options([{ value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }], r.repeat)}</select></div>
        <div class="ck-field"><label class="ck-label" for="rm-b">Expect</label><select id="rm-b" class="ck-input" name="basis">${TS.ui.options([{ value: "capacity", label: "Their work capacity" }, { value: "custom", label: "Custom time" }], r.basis)}</select></div></div>
        <div class="ck-row2"><div class="ck-field"><label class="ck-label" for="rm-h">Hours (custom time; max 24 daily, 168 weekly, 744 monthly)</label><input id="rm-h" class="ck-input" name="thresholdH" inputmode="decimal" value="${r.thresholdH}"></div>
        <div class="ck-field"><label class="ck-label" for="rm-t">Send at</label><input id="rm-t" class="ck-input" type="time" name="time" value="${r.time}"></div></div>
        <div class="ck-field"><label class="ck-label" for="rm-d">Day (weekly: 0 Sunday to 6 Saturday; monthly: day of month)</label><input id="rm-d" class="ck-input ck-w120" name="day" inputmode="numeric" value="${r.day}"></div>
        <div class="ck-field"><label class="ck-label">Recipients</label><label class="ck-check ck-block"><input type="checkbox" name="everyone" ${r.recipients.everyone ? "checked" : ""}><span>Everyone</span></label><div class="ck-checklist">${s.groups.map(function (g) { return h`<label class="ck-check ck-block"><input type="checkbox" name="rg" value="${g.id}" ${r.recipients.groupIds.indexOf(g.id) !== -1 ? "checked" : ""}><span>Group: ${g.name}</span></label>`; })}${s.users.filter(function (u) { return u.status === "ACTIVE"; }).map(function (u) { return h`<label class="ck-check ck-block"><input type="checkbox" name="ru" value="${u.id}" ${r.recipients.userIds.indexOf(u.id) !== -1 ? "checked" : ""}><span>${u.name}</span></label>`; })}</div></div>
        <div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, id: "save-reminder", onClick: function (hd, v) {
        var arr = function (x) { return x == null || x === false ? [] : Array.isArray(x) ? x : [x]; };
        var res = A.saveReminder(Object.assign({}, r, { id: id || undefined, name: v.name.trim() || "Reminder", repeat: v.repeat, basis: v.basis, thresholdH: +v.thresholdH, day: +v.day, time: v.time, recipients: { everyone: !!v.everyone, userIds: arr(v.ru), groupIds: arr(v.rg) } }));
        if (!res.ok) { hd.el.querySelector("[data-err]").textContent = res.error; return false; }
        U.toast("Reminder saved");
        CK.refresh();
      } }],
    });
  };
})();
