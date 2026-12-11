/*
 * Clockify mock-up: Subscription and billing (plans, trial, card, seat count).
 */
(function () {
  "use strict";
  var U = CK.ui;
  var A = CK.api;
  var h = CK.h;

  CK.act["sub-cycle"] = function (el) {
    CK.commit(function (s) { s.ws.billing.cycle = el.getAttribute("data-v"); });
    CK.refresh();
  };
  CK.act["sub-pick"] = function (el) {
    var id = el.getAttribute("data-plan");
    CK.commit(function (s) { s.ws.trial = null; s.ws.plan = id; });
    if (A.enforceFreeCap) A.enforceFreeCap();
    U.toast("Plan changed to " + CK.PLAN_NAMES[id]);
    CK.refresh();
  };
  CK.act["sub-trial-end"] = function () {
    var list = A.previewTrialDowngrade();
    U.modal({
      title: "If your trial ended today",
      body: h`<p>On the Free plan, only the owner plus four users stay active. These members would be deactivated:</p>
        <ul>${list.map(function (n) { return h`<li>${n}</li>`; })}</ul>`,
      actions: [{ label: "CLOSE" }],
    });
  };
  CK.act["sub-bundle"] = function () {
    U.modal({ title: "CAKE.com Bundle", body: h`<p>Includes Clockify Pro, Pumble Business and Plaky Pro for one price per seat.</p><p class="ck-muted">This mock-up does not process checkout; choose Pro above to match entitlements.</p>`, actions: [{ label: "CLOSE" }] });
  };
  CK.act["sub-cancel"] = function () {
    U.confirm("Cancel paid subscription? The workspace downgrades to Free but keeps your data.", "Cancel subscription", "CANCEL").then(function (ok) {
      if (!ok) return;
      CK.commit(function (s) { s.ws.plan = "free"; s.ws.trial = null; });
      if (A.enforceFreeCap) A.enforceFreeCap();
      U.toast("Subscription cancelled (simulated)");
      CK.refresh();
    });
  };

  CK.views.subscription = {
    render: function () {
      if (!CK.perm.isAdmin(CK.me())) return U.noAccess();
      var s = CK.S();
      var cur = CK.plan.trialActive() ? "pro" : s.ws.plan;
      var seats = A.seatCount();
      var cycle = s.ws.billing.cycle;
      return h`${U.pageHead("Subscription", h`<button class="ck-btn" data-act="sub-trial-end">TRIAL DOWNGRADE PREVIEW</button>`)}
        <div class="ck-seg ck-mb"><button class="ck-seg-b ${cycle === "annual" ? "is-on" : ""}" data-act="sub-cycle" data-v="annual">Annual (SAVE 20%)</button>
          <button class="ck-seg-b ${cycle === "monthly" ? "is-on" : ""}" data-act="sub-cycle" data-v="monthly">Monthly</button></div>
        <div class="ck-grid3">${CK.plan.order.map(function (id) {
          var p = CK.PLAN_PRICE[id][cycle === "annual" ? 0 : 1];
          return h`<div class="ck-card ck-pad ${cur === id ? "is-on" : ""}"><h3 class="ck-h3">${CK.PLAN_NAMES[id]}</h3><div class="ck-price">$${p}<span>/seat/mo</span></div>
            <p class="ck-muted ck-small">${id === "free" ? "Up to 5 users" : "Unlimited users"}</p>
            <button class="ck-btn ck-block ${cur === id ? "" : "ck-btn-primary"}" data-act="sub-pick" data-plan="${id}" ${cur === id ? "disabled" : ""}>${cur === id ? "CURRENT" : "CHOOSE"}</button></div>`;
        })}
        <div class="ck-card ck-pad is-bundle"><div class="ck-bundle-tag">BEST VALUE</div><h3 class="ck-h3">CAKE.com Bundle</h3>
          <p class="ck-muted">Clockify Pro + Pumble + Plaky at a discounted bundle price (simulated).</p>
          <div class="ck-price">$14.99<span>/seat/mo</span></div>
          <button class="ck-btn ck-btn-primary ck-block" data-act="sub-bundle">VIEW BUNDLE</button></div></div>
        <div class="ck-card ck-pad ck-mt"><h3 class="ck-h3">Billing</h3><p>${seats} active seats · Card ${s.ws.billing.card.brand} •••• ${s.ws.billing.card.last4}</p>
          <table class="ck-table ck-mt"><thead><tr><th>Date</th><th>Description</th><th class="ck-num">Amount</th></tr></thead><tbody>
            ${s.ws.billing.history.map(function (row) { return h`<tr><td>${row.date}</td><td>${row.desc}</td><td class="ck-num">$${row.amount}</td></tr>`; })}
          </tbody></table>
          <button class="ck-link" data-act="sub-cancel">Cancel subscription</button></div>`;
    },
  };
})();