/*
 * Clockify mock-up: TIME OFF (balances, timeline, requests, policies for admins).
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var A = CK.api;
  var h = CK.h;
  var ST = { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected", WITHDRAWN: "Withdrawn" };

  function ui() {
    var u = CK.runtime.ui;
    if (!u.to) u.to = { tab: "balance", policy: "" };
    return u.to;
  }

  function balRows(uid) {
    return CK.S().policies.filter(function (p) { return !p.archived && C.policyApplies(p, uid); }).map(function (p) {
      var b = C.balance(uid, p.id);
      return { p: p, b: b, avail: CK.round2(b.available - b.negative) };
    });
  }

  function requestModal(pref) {
    var me = CK.me();
    var pols = CK.S().policies.filter(function (p) { return !p.archived; });
    U.modal({
      title: "Request time off",
      size: "md",
      body: h`<div class="ck-form">
        <div class="ck-field"><label class="ck-label">Policy</label><select class="ck-input" name="policyId">${TS.ui.options(pols.map(function (p) { return { value: p.id, label: p.name }; }), pref && pref.policyId)}</select></div>
        <div class="ck-row"><div class="ck-field ck-grow"><label class="ck-label">From</label><input class="ck-input" type="date" name="from" value="${pref && pref.from || CK.today()}"></div>
        <div class="ck-field ck-grow"><label class="ck-label">To</label><input class="ck-input" type="date" name="to" value="${pref && pref.to || CK.today()}"></div></div>
        <label class="ck-check"><input type="checkbox" name="halfDay"><span>Half day</span></label>
        <div class="ck-field"><label class="ck-label">Note</label><textarea class="ck-input" name="note" rows="3"></textarea></div>
        <div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "REQUEST", primary: true, onClick: function (hd, v) {
        var r = A.requestTimeOff(me, v);
        if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
        U.toast("Time off requested");
        CK.refresh();
      } }],
    });
  }

  CK.act["to-request"] = function () { requestModal(); };
  CK.act["to-tab"] = function (el) { ui().tab = el.getAttribute("data-v"); CK.refresh(); };
  CK.act["to-decide"] = function (el) {
    var id = el.getAttribute("data-id");
    var yes = el.getAttribute("data-yes") === "1";
    if (yes) {
      if (U.check(A.decideTimeOff(CK.me(), id, true, ""), "Approved")) CK.refresh();
    } else {
      U.modal({
        title: "Reject request", size: "sm",
        body: h`<div class="ck-field"><label class="ck-label">Note</label><textarea class="ck-input" name="note" rows="3"></textarea><div class="ts-error" data-err></div></div>`,
        actions: [{ label: "CANCEL" }, { label: "REJECT", primary: true, onClick: function (hd, v) {
          var r = A.decideTimeOff(CK.me(), id, false, v.note);
          if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
          U.toast("Request rejected");
          CK.refresh();
        } }],
      });
    }
  };
  CK.act["to-withdraw"] = function (el) {
    if (U.check(A.withdrawTimeOff(CK.me(), el.getAttribute("data-id")), "Withdrawn")) CK.refresh();
  };

  CK.views.timeoff = {
    render: function () {
      return CK.web.guard("timeoff", "Policies, balances, holidays and requests.", true, function () {
        var me = CK.me();
        var s = CK.S();
        var tab = ui().tab;
        var mine = s.timeOff.filter(function (r) { return r.userId === me.id || CK.perm.isAdmin(me) || CK.perm.manages(me, r.userId); }).sort(function (a, b) { return a.from < b.from ? 1 : -1; });
        var bals = balRows(me.id);
        var tabs = h`<div class="ck-seg" role="tablist"><button class="ck-seg-b ${tab === "balance" ? "is-on" : ""}" data-act="to-tab" data-v="balance">BALANCE</button>
          <button class="ck-seg-b ${tab === "timeline" ? "is-on" : ""}" data-act="to-tab" data-v="timeline">TIMELINE</button>
          <button class="ck-seg-b ${tab === "requests" ? "is-on" : ""}" data-act="to-tab" data-v="requests">REQUESTS</button>
          ${CK.perm.isAdmin(me) ? h`<button class="ck-seg-b ${tab === "policies" ? "is-on" : ""}" data-act="to-tab" data-v="policies">POLICIES</button>` : ""}
          <button class="ck-seg-b ${tab === "holidays" ? "is-on" : ""}" data-act="to-tab" data-v="holidays">HOLIDAYS</button></div>`;
        var body;
        if (tab === "holidays") {
          body = h`<div class="ck-card ck-pad"><table class="ck-table"><thead><tr><th>Date</th><th>Holiday</th><th>Applies to</th></tr></thead><tbody>
            ${s.holidays.map(function (hol) {
              return h`<tr><td>${F.date(hol.date)}</td><td>${hol.name}</td><td>${hol.assignees.all ? "Everyone" : (hol.assignees.groupIds || []).join(", ") || "Selected"}</td></tr>`;
            })}
          </tbody></table></div>`;
        } else if (tab === "balance") {
          body = h`<div class="ck-grid2">${bals.map(function (x) {
            return h`<div class="ck-card ck-pad"><div class="ck-stat-l">${U.dot(x.p.color, 10)} ${x.p.name}</div><div class="ck-stat-v">${TS.num(x.avail, 2)} ${x.p.unit === "hours" ? "h" : "d"}</div><div class="ck-muted ck-small">Accrued ${TS.num(x.b.accrued + x.b.adjust, 2)}, used ${TS.num(x.b.used, 2)}</div></div>`;
          })}</div>`;
        } else if (tab === "requests") {
          body = h`<div class="ck-card"><table class="ck-table"><thead><tr><th>Period</th><th>Policy</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>
            ${mine.length ? mine.map(function (r) {
              var p = CK.policy(r.policyId);
              var can = r.status === "PENDING" && A.canDecideTimeOff(me, r);
              return h`<tr><td>${F.date(r.from)}${r.from !== r.to ? " - " + F.date(r.to) : ""}</td><td>${p ? p.name : r.type}</td><td>${TS.num(C.requestAmount(r), 2)}${p && p.unit === "hours" ? "h" : "d"}${r.halfDay ? " (half)" : ""}</td><td>${ST[r.status] || r.status}</td>
                <td class="ck-right">${r.userId === me.id && (r.status === "PENDING" || r.status === "APPROVED") ? h`<button class="ck-btn ck-btn-ghost" data-act="to-withdraw" data-id="${r.id}">Withdraw</button>` : ""}
                  ${can ? h`<button class="ck-btn ck-btn-primary ck-sm" data-act="to-decide" data-id="${r.id}" data-yes="1">Approve</button> <button class="ck-btn ck-sm" data-act="to-decide" data-id="${r.id}" data-yes="0">Reject</button>` : ""}</td></tr>`;
            }) : h`<tr><td colspan="5">${U.empty("list", "No requests", "Request time off to see balances update.")}</td></tr>`}
          </tbody></table></div>`;
        } else if (tab === "policies" && CK.perm.isAdmin(me)) {
          body = h`<div class="ck-card ck-pad"><table class="ck-table"><thead><tr><th>Policy</th><th>Unit</th><th>Accrual</th><th>Approval</th></tr></thead><tbody>
            ${s.policies.map(function (p) { return h`<tr><td>${U.dot(p.color, 10)} ${p.name}</td><td>${p.unit}</td><td>${p.accrual.enabled ? p.accrual.amount + " / " + p.accrual.period : "Manual"}</td><td>${p.requiresApproval ? "Required" : "Auto-approve"}</td></tr>`; })}
          </tbody></table><p class="ck-muted ck-small">Policy editing is simulated; balances and requests use the seeded rules.</p></div>`;
        } else if (tab === "timeline") {
          body = h`<div class="ck-card ck-pad ck-timeline">${D.range(D.addMonths(CK.today(), -1), D.addMonths(CK.today(), 2)).map(function (d) {
            var hol = C.holidayOn(me.id, d);
            var off = mine.filter(function (r) { return r.status === "APPROVED" && r.from <= d && r.to >= d; });
            if (!hol && !off.length) return "";
            return h`<div class="ck-tlrow"><span class="ck-tld">${F.date(d)}</span>${hol ? h`<span class="ck-badge">${hol.name}</span>` : ""}${off.map(function (r) { return h`<span class="ck-badge ck-badge-green">${r.type}</span>`; })}</div>`;
          })}</div>`;
        } else {
          body = h`<div class="ck-grid2">${bals.map(function (x) {
            return h`<div class="ck-card ck-pad"><div class="ck-stat-l">${U.dot(x.p.color, 10)} ${x.p.name}</div><div class="ck-stat-v">${TS.num(x.avail, 2)} ${x.p.unit === "hours" ? "h" : "d"}</div></div>`;
          })}</div>`;
        }
        return h`${U.pageHead("Time off", h`<button class="ck-btn ck-btn-primary" data-act="to-request">REQUEST TIME OFF</button>`)}
          ${tabs}${body}`;
      });
    },
  };
})();