/*
 * Clockify mock-up: SCHEDULE (Projects and Team views, assignments, publish).
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var A = CK.api;
  var h = CK.h;

  function ui() {
    var u = CK.runtime.ui;
    if (!u.sched) u.sched = { view: "team", week: D.weekStart(CK.today(), F.weekStart()) };
    return u.sched;
  }

  CK.act["sch-view"] = function (el) { ui().view = el.getAttribute("data-v"); CK.refresh(); };
  CK.act["sch-week"] = function (el) {
    var d = +el.getAttribute("data-d");
    ui().week = D.addDays(ui().week, d * 7);
    CK.refresh();
  };
  CK.act["sch-pub"] = function () {
    var ids = CK.S().assignments.filter(function (a) { return !a.published; }).map(function (a) { return a.id; });
    if (U.check(A.publishAssignments(ids), "Assignments published")) CK.refresh();
  };

  CK.views.schedule = {
    render: function () {
      return CK.web.guard("scheduling", "Plan who works on which project each day.", CK.perm.isAdmin(CK.me()) || CK.perm.isPM(CK.me()) || CK.perm.isTM(CK.me()), function () {
        var st = ui();
        var days = D.range(st.week, D.addDays(st.week, 6));
        var asg = CK.S().assignments.filter(function (a) { return a.start <= days[6] && a.end >= days[0]; });
        var users = CK.activeUsers().filter(function (u) { return u.status === "ACTIVE"; });
        if (st.view === "projects") {
          return h`${U.pageHead("Schedule", h`<div class="ck-seg"><button class="ck-seg-b" data-act="sch-view" data-v="team">TEAM</button><button class="ck-seg-b is-on" data-act="sch-view" data-v="projects">PROJECTS</button></div>`)}
            <div class="ck-card ck-pad">${CK.S().projects.filter(function (p) { return !p.archived && !p.template; }).map(function (p) {
              var cnt = asg.filter(function (a) { return a.projectId === p.id; }).length;
              return h`<div class="ck-wsrow"><div><span class="ck-dot" style="background:${p.color}"></span> <strong>${p.name}</strong><div class="ck-muted">${cnt} assignment${cnt === 1 ? "" : "s"} this week</div></div></div>`;
            })}</div>`;
        }
        return h`${U.pageHead("Schedule", h`
          <button class="ck-btn" data-act="sch-pub">PUBLISH</button>
          <div class="ck-seg"><button class="ck-seg-b is-on" data-act="sch-view" data-v="team">TEAM</button><button class="ck-seg-b" data-act="sch-view" data-v="projects">PROJECTS</button></div>
          <button class="ck-btn" data-act="sch-week" data-d="-1">◀</button><span class="ck-muted">${F.weekRange(st.week)}</span><button class="ck-btn" data-act="sch-week" data-d="1">▶</button>`)}
          <div class="ck-card ck-scroll-x"><table class="ck-table ck-sched"><thead><tr><th>Person</th>${days.map(function (d) { return h`<th class="${D.isWeekend(d) ? "is-wkend" : ""} ${d === CK.today() ? "is-today" : ""}">${F.dayShort(d)}</th>`; })}</tr></thead><tbody>
            ${users.slice(0, 10).map(function (u) {
              return h`<tr><td>${u.name}</td>${days.map(function (d) {
                var cell = asg.filter(function (a) { return a.userId === u.id && a.start <= d && a.end >= d; });
                return h`<td class="ck-schcell">${cell.map(function (a) { var p = CK.proj(a.projectId); return p ? h`<span class="ck-schpill" style="border-color:${p.color}">${p.name}${a.published ? "" : " *"}</span>` : ""; })}</td>`;
              })}</tr>`;
            })}
          </tbody></table><p class="ck-muted ck-small ck-pad">* Unpublished assignment</p></div>`;
      });
    },
  };
})();