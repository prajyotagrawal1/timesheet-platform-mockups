/*
 * Clockify mock-up: sign-in / sign-up, logged-out surface, product tour, sample-data banner.
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var A = CK.api;
  var h = CK.h;

  CK.tour = {
    start: function () {
      var steps = [
        ["TIME TRACKER", "Type what you are working on, pick a project and press START. Press STOP to save the entry."],
        ["TIMESHEET", "Enter time in a weekly grid, then submit for approval when your workspace uses approvals."],
        ["REPORTS", "Analyse tracked time. Export CSV or PDF and share links with your team."],
        ["SETTINGS", "Admins configure projects, rates, approvals, kiosks and integrations under Workspace settings."],
      ];
      var i = 0;
      function next() {
        if (i >= steps.length) return;
        var s = steps[i++];
        U.modal({
          title: "Product tour (" + i + " of " + steps.length + ")",
          body: h`<p class="ck-muted">Step ${i} of ${steps.length}</p><h3 class="ck-h3">${s[0]}</h3><p>${s[1]}</p>`,
          actions: i < steps.length ? [{ label: "SKIP", onClick: function () { i = steps.length; } }, { label: "NEXT", primary: true, onClick: next }] : [{ label: "DONE", primary: true }],
        });
      }
      next();
    },
  };

  function authCard(body, title) {
    return h`<div class="ck-auth"><div class="ck-auth-card"><div class="ck-auth-head">${CK.logo(36)}<span>Clockify</span></div>${title ? h`<h1 class="ck-h1 ck-auth-t">${title}</h1>` : ""}${body}</div></div>`;
  }

  CK.surfaces.auth = {
    render: function (root) {
      root.className = "ck-authwrap";
      root.innerHTML = authCard(
        h`<div class="ck-form">
          <button class="ck-btn ck-btn-social" data-act="auth-google">Continue with Google</button>
          <button class="ck-btn ck-btn-social" data-act="auth-ms">Continue with Microsoft</button>
          <button class="ck-btn ck-btn-social" data-act="auth-apple">Continue with Apple</button>
          <div class="ck-or"><span>OR</span></div>
          <button class="ck-btn ck-btn-primary ck-block" data-act="auth-email">Continue with email</button>
          <p class="ck-muted ck-small ck-mt">Already have an account? <button class="ck-link" data-act="auth-login">Log in</button></p>
        </div>`,
        "Free time tracker for teams"
      ).toString();
    },
  };

  CK.act["auth-google"] = CK.act["auth-ms"] = CK.act["auth-apple"] = function () {
    CK.commit(function (s) { s.session.loggedOut = false; s.session.userId = "u3"; s.session.personaId = "user_priya"; });
    U.toast("Signed in with social account (simulated)");
    CK.render();
  };
  CK.act["auth-email"] = function () {
    U.modal({
      title: "Continue with email",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label">Work email</label><input class="ck-input" name="email" type="email" placeholder="you@company.test" autofocus></div><div class="ck-hint">A verification code would be emailed in the real app.</div><div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SEND CODE", primary: true, onClick: function (hd, v) {
        if (!String(v.email).trim()) { hd.el.querySelector("[data-err]").textContent = "Enter your email."; return false; }
        hd.close();
        signupFlow(String(v.email).trim());
      } }],
    });
  };
  function customizeExperience(next) {
    U.modal({
      title: "Help us customize your Clockify experience",
      size: "lg",
      body: h`<p>I'm here to <select class="ck-input ck-inline" name="goal">
        ${TS.ui.options([
          { value: "bill", label: "Bill clients accurately" },
          { value: "profit", label: "Keep projects profitable and on budget" },
          { value: "payroll", label: "Manage team payroll" },
          { value: "monitor", label: "Monitor employee screens or location" },
          { value: "plan", label: "Plan projects and track progress" },
        ], "bill")}
      </select> with my team of <select class="ck-input ck-inline" name="size">
        ${TS.ui.options([
          { value: "1", label: "Just me" }, { value: "2-5", label: "2–5" }, { value: "6-10", label: "6–10" },
          { value: "11-25", label: "11–25" }, { value: "26-50", label: "26–50" }, { value: "51-100", label: "51–100" },
          { value: "101-250", label: "101–250" }, { value: "250+", label: "250+" },
        ], "6-10")}
      </select> and our primary billing model is <select class="ck-input ck-inline" name="billing">
        ${TS.ui.options([
          { value: "hourly", label: "Hourly rate" }, { value: "fixed", label: "Fixed price" },
          { value: "retainer", label: "Retainer" }, { value: "none", label: "Not billed" },
        ], "hourly")}
      </select>.</p>`,
      actions: [{ label: "CONTINUE", primary: true, onClick: function (hd, v) {
        CK.commit(function (s) {
          s.ws.onboarding = { goal: v.goal, size: v.size, billing: v.billing };
          if (v.goal === "monitor") s.ws.settings.activity = s.ws.settings.activity || {};
        });
        hd.close();
        next();
      } }],
    });
  }
  function signupFlow(email) {
    U.modal({
      title: "Create your account",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label">Your name</label><input class="ck-input" name="name" maxlength="80"></div>
        <div class="ck-field"><label class="ck-label">Organization</label><input class="ck-input" name="org" maxlength="80" value="Northwind Labs"></div>
        <label class="ck-check"><input type="checkbox" name="tos" checked><span>I agree to the Terms of Service and Privacy Policy</span></label>
        <div class="ts-error" data-err></div></div>`,
      actions: [{ label: "BACK" }, { label: "CREATE ACCOUNT", primary: true, onClick: function (hd, v) {
        if (!String(v.name).trim() || !String(v.org).trim()) { hd.el.querySelector("[data-err]").textContent = "Name and organization are required."; return false; }
        if (!v.tos) { hd.el.querySelector("[data-err]").textContent = "Accept the terms to continue."; return false; }
        CK.commit(function (s) {
          s.session.loggedOut = false;
          s.session.userId = "u1";
          s.session.personaId = "owner";
          s.ws.trial = { active: true, startedAt: CK.today(), endsAt: D.addDays(CK.today(), 7) };
          s.ws.sampleData = true;
        });
        hd.close();
        customizeExperience(trialWelcome);
      } }],
    });
  }
  function trialWelcome() {
    U.modal({
      title: "Your trial starts today!",
      body: h`<p>You have <strong>7 days</strong> of Pro features. No credit card required.</p>
        <div class="ck-field"><label class="ck-label">Email me about</label>
        <select class="ck-input" name="pref"><option>Product tips and updates</option><option>Important account emails only</option><option>Nothing</option></select></div>
        <p class="ck-muted ck-small">Sample data helps you explore. Remove it anytime from the banner.</p>`,
      actions: [{ label: "GET STARTED", primary: true, onClick: function () {
        if (!CK.me().flags.coachDone) CK.tour.start();
        CK.render();
      } }],
    });
  }
  CK.act["auth-login"] = function () {
    U.modal({
      title: "Log in",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label">Email</label><input class="ck-input" name="email" type="email" value="maya.chen@northwindlabs.test"></div>
        <div class="ck-field"><label class="ck-label">Password</label><input class="ck-input" name="pass" type="password" value="demo"></div>
        <button class="ck-link" type="button" data-act="auth-forgot">Forgot password?</button>
        <button class="ck-btn ck-block ck-mt" data-act="auth-sso">Log in with SSO</button><div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "LOG IN", primary: true, onClick: function (hd, v) {
        if (!String(v.email).trim()) { hd.el.querySelector("[data-err]").textContent = "Enter email and password."; return false; }
        CK.commit(function (s) { s.session.loggedOut = false; });
        CK.render();
      } }],
    });
  };
  CK.act["auth-forgot"] = function () { U.toast("Password reset link sent (simulated)", { type: "info" }); };
  CK.act["auth-sso"] = function () {
    U.modal({
      title: "Single sign-on",
      body: h`<p>Redirecting to your identity provider (simulated).</p><p class="ck-muted ck-small">northwind.clockify.me → SAML</p>`,
      actions: [{ label: "CANCEL" }, { label: "CONTINUE", primary: true, onClick: function () {
        CK.commit(function (s) { s.session.loggedOut = false; s.session.userId = "u10"; s.session.personaId = "admin"; });
        U.toast("Signed in with SSO");
        CK.render();
      } }],
    });
  };
  CK.act["trial-notice"] = function () {
    var s = CK.S();
    var list = (s.ws.trial && s.ws.trial.expiredNotice && s.ws.trial.expiredNotice.deactivated) || A.previewTrialDowngrade();
    U.modal({
      title: "Your trial ended",
      size: "md",
      body: h`<p>The workspace moved to the <strong>Free</strong> plan (5 seats). The following users were deactivated:</p>
        <ul>${list.length ? list.map(function (n) { return h`<li>${n}</li>`; }) : h`<li class="ck-muted">No additional users would be deactivated with current headcount.</li>`}</ul>
        <p class="ck-muted ck-small">Upgrade to restore access for everyone.</p>`,
      actions: [{ label: "CLOSE" }, { label: "SUBSCRIPTION", primary: true, onClick: function () { TS.route.go("/subscription"); } }],
    });
  };
  CK.act["remove-sample"] = function () {
    U.confirm("Remove sample clients, projects, users and time entries from this workspace?", "Remove sample data", "REMOVE").then(function (ok) {
      if (ok && U.check(A.removeSampleData(), "Sample data removed")) CK.refresh();
    });
  };
})();