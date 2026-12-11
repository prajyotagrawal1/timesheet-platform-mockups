/*
 * Clockify mock-up: ACTIVITY audit log and MONITORING (screenshots timeline stub).
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var h = CK.h;

  function auditRows() {
    var q = (CK.runtime.ui.actq = CK.runtime.ui.actq || "");
    var cat = CK.runtime.ui.actcat = CK.runtime.ui.actcat || "";
    return CK.S().audit.filter(function (a) {
      if (cat && a.category !== cat) return false;
      return !q || (a.target + a.action + a.category + CK.userName(a.userId)).toLowerCase().indexOf(q.toLowerCase()) !== -1;
    });
  }

  CK.inp["act-q"] = function (el) {
    CK.runtime.ui.actq = el.value;
    CK.refreshSoon();
  };
  CK.act["act-cat"] = function (el) {
    CK.runtime.ui.actcat = el.value;
    CK.refresh();
  };
  CK.act["act-export"] = function () {
    var rows = auditRows();
    var headers = ["When", "User", "Category", "Action", "Target", "Previous", "Next"];
    var data = rows.map(function (a) {
      return [a.at, CK.userName(a.userId), a.category, a.action, a.target, a.prev, a.next];
    });
    CK.file.csv("audit-log.csv", headers, data);
    U.toast("Audit log exported");
  };

  CK.views.activity = {
    render: function () {
      if (!CK.perm.isAdmin(CK.me())) return U.noAccess();
      var rows = auditRows();
      var cats = ["", "Projects", "Users", "Invoices", "Workspace settings"];
      return h`${U.pageHead("Activity", h`<button class="ck-btn" data-act="act-export">EXPORT CSV</button>`)}
        <div class="ck-card"><div class="ck-filters">
          <input class="ck-input ck-sm" placeholder="Search audit log" data-inp="act-q" data-fk="act-q" value="${CK.runtime.ui.actq || ""}">
          <select class="ck-input ck-sm" data-act="act-cat">${cats.map(function (c) { return h`<option value="${c}" ${CK.runtime.ui.actcat === c ? "selected" : ""}>${c || "All categories"}</option>`; })}</select>
        </div>
        <table class="ck-table"><thead><tr><th>When</th><th>User</th><th>Category</th><th>Action</th><th>Target</th></tr></thead><tbody>
          ${rows.slice(0, 80).map(function (a) {
            return h`<tr><td>${D.fmt(a.at, "MMM D, h:mm a")}</td><td>${CK.userName(a.userId)}</td><td>${a.category}</td><td>${a.action}</td><td>${a.target}</td></tr>`;
          })}
        </tbody></table></div>`;
    },
  };

  function monTab() {
    return CK.runtime.ui.montab = CK.runtime.ui.montab || "screens";
  }

  CK.act["mon-tab"] = function (el) {
    CK.runtime.ui.montab = el.getAttribute("data-tab");
    CK.refresh();
  };

  CK.views.monitoring = {
    render: function () {
      return CK.web.guard("monitoring", "Desktop activity, apps & websites and optional screenshots.", CK.perm.isAdmin(CK.me()), function () {
        var cfg = CK.S().ws.settings.activity;
        var tab = monTab();
        var m = CK.S().monitoring;
        var body;
        if (tab === "locations") {
          body = h`${m.locations.map(function (loc) {
            return h`<div class="ck-card ck-pad-sm ck-mt"><strong>${CK.userName(loc.userId)} · ${F.date(loc.date)}</strong>
              <ol class="ck-route">${loc.points.map(function (p) { return h`<li>${p.t} — ${p.label} (${p.lat.toFixed(2)}, ${p.lng.toFixed(2)})</li>`; })}</ol>
              <p class="ck-muted ck-small">Route replay is simulated with ordered GPS points.</p></div>`;
          })}`;
        } else if (tab === "rules") {
          body = h`<table class="ck-table"><thead><tr><th>Rule</th><th>Apps</th><th class="ck-num">Share</th></tr></thead><tbody>
            ${m.rules.map(function (r) { return h`<tr><td>${r.name}</td><td>${r.apps.join(", ")}</td><td class="ck-num">${r.pct}%</td></tr>`; })}
          </tbody></table>
          <h3 class="ck-h3 ck-mt">Utilization (today)</h3>
          <table class="ck-table"><thead><tr><th>User</th><th class="ck-num">Capacity</th><th class="ck-num">Utilization</th></tr></thead><tbody>
            ${(m.utilization || []).map(function (u) {
              return h`<tr><td>${CK.userName(u.userId)}</td><td class="ck-num">${u.capacityH ? u.capacityH + "h" : "0h"}</td><td class="ck-num">${C.formatUtilization(u.activeSec, u.capacityH)}</td></tr>`;
            })}
          </tbody></table><p class="ck-muted ck-small">Shows "/" when expected capacity is 0; values above 999% display as 999%+.</p>`;
        } else {
          body = h`<div class="ck-ss-grid">${m.screenshots.map(function (ss) {
            return h`<div class="ck-ss-card ${ss.blurred ? "is-blur" : ""}"><div class="ck-ss-thumb">${ss.blurred ? "Blurred preview" : "Screenshot"}</div>
              <div class="ck-ss-meta"><strong>${CK.userName(ss.userId)}</strong><div class="ck-muted ck-small">${D.fmt(ss.at, "MMM D, h:mm a")}</div>
              <div>${ss.app} — ${ss.title}</div></div></div>`;
          })}</div>`;
        }
        return h`${U.pageHead("Monitoring")}
          <div class="ck-card ck-pad"><p>Screenshots every <strong>${cfg.screenshots.interval / 60} minutes</strong>${cfg.screenshots.blur ? " (blurred by default)" : ""}.</p>
            <div class="ts-tabs ck-tabs ck-mt">${[["screens", "Screenshots"], ["locations", "Locations"], ["rules", "Productivity"]].map(function (t) {
              return h`<button class="ts-tab ${tab === t[0] ? "is-active" : ""}" data-act="mon-tab" data-tab="${t[0]}">${t[1]}</button>`;
            })}</div>
            <div class="ck-mt">${body}</div></div>`;
      });
    },
  };
})();