/*
 * Clockify mock-up: Mobile app surface (timer + week summary).
 */
(function () {
  "use strict";
  var D = TS.d;
  var F = CK.fmt;
  var U = CK.ui;
  var A = CK.api;
  var h = CK.h;

  function mobTab() {
    return CK.runtime.ui.mobtab = CK.runtime.ui.mobtab || "timer";
  }

  function mobTheme() {
    return CK.runtime.ui.mobtheme = CK.runtime.ui.mobtheme || "light";
  }

  function entryList() {
    var me = CK.me();
    return CK.S().entries.filter(function (e) { return e.userId === me.id && e.end; }).sort(function (a, b) { return a.start < b.start ? 1 : -1; }).slice(0, 50);
  }

  CK.surfaces.mobile = {
    render: function (root) {
      var me = CK.me();
      var run = A.running(me.id);
      var tab = mobTab();
      var theme = mobTheme();
      root.className = "ck-mob-root ck-mob-" + theme;
      var main;
      if (tab === "timer") {
        main = h`<div class="ck-mob-timer">${run ? h`<div class="ck-mob-run" data-ck-live="${run.start}">${F.durFull(0)}</div>
          <div class="ck-mob-modes"><span class="is-on">Timer</span><span data-act="mob-manual">Manual</span><span data-act="mob-break">Break</span><span data-act="mob-pomo">Pomodoro</span></div>
          <button class="ck-btn ck-btn-stop ck-block" data-act="mob-stop">STOP</button>` : h`<input class="ck-input" id="mob-note" placeholder="What are you working on?">
          <div class="ck-mob-modes"><span class="is-on">Timer</span><span data-act="mob-manual">Manual</span><span data-act="mob-break">Break</span><span data-act="mob-pomo">Pomodoro</span></div>
          <button class="ck-btn ck-btn-primary ck-block ck-mt" data-act="mob-start">START</button>`}
          <div class="ck-mob-list">${entryList().map(function (e, i) {
            return h`<div class="ck-mob-row" data-swipe="${e.id}"><div><strong>${e.note || "No description"}</strong><div class="ck-muted ck-small">${F.date(D.date(e.start))} · ${F.dur(CK.calc.sec(e))}</div></div>
              <button class="ck-link ck-del" data-act="mob-del" data-id="${e.id}" title="Swipe left to delete (simulated)">Delete</button></div>`;
          })}</div></div>`;
      } else if (tab === "timeoff") {
        main = h`<h3 class="ck-h3">Time off</h3><div class="ts-tabs ck-tabs">${[["tl", "Timeline"], ["bal", "Balance"], ["req", "Requests"]].map(function (t) {
          var on = (CK.runtime.ui.mobto = CK.runtime.ui.mobto || "tl") === t[0];
          return h`<button class="ts-tab ${on ? "is-active" : ""}" data-act="mob-to" data-v="${t[0]}">${t[1]}</button>`;
        })}</div><p class="ck-muted ck-mt">Vacation balance: <strong>12.5 days</strong> (sample).</p>`;
      } else if (tab === "more") {
        main = h`<h3 class="ck-h3">Manage</h3><button class="ck-btn ck-block" data-act="mob-exp">Expenses</button>
          <button class="ck-btn ck-block ck-mt" data-act="mob-rep">Reports summary</button>
          <div class="ck-field ck-mt"><label class="ck-label">Theme</label><select data-act="mob-theme">${["light", "dark", "oled"].map(function (t) {
            return h`<option value="${t}" ${theme === t ? "selected" : ""}>${t}</option>`;
          })}</select></div>`;
      } else {
        var wk = D.weekStart(CK.today(), F.weekStart(me.id));
        var sec = TS.sum(CK.S().entries.filter(function (e) { return e.userId === me.id && e.end && D.date(e.start) >= wk; }), function (e) { return CK.calc.sec(e); });
        main = h`<p class="ck-muted">Week total: <strong>${F.dur(sec)}</strong></p>`;
      }
      root.innerHTML = h`<div class="ck-mob"><aside class="ck-mob-side"><button class="${tab === "timer" ? "is-on" : ""}" data-act="mob-tab" data-t="timer">Timer</button>
        <button data-act="mob-tab" data-t="sheet">Timesheet</button><button data-act="mob-tab" data-t="timeoff">Time off</button><button data-act="mob-tab" data-t="more">More</button></aside>
        <div class="ck-mob-body"><header class="ck-mob-h"><span>Clockify</span><button class="ck-link" data-act="mob-web">Web</button></header>${main}</div>
        ${run ? h`<footer class="ck-mob-bar"><span data-ck-live="${run.start}">${F.durFull(0)}</span><button class="ck-btn ck-btn-stop ck-sm" data-act="mob-stop">STOP</button></footer>` : ""}
      </div>`.toString();
    },
  };
  CK.act["mob-tab"] = function (el) { CK.runtime.ui.mobtab = el.getAttribute("data-t"); CK.render(); };
  CK.act["mob-to"] = function (el) { CK.runtime.ui.mobto = el.getAttribute("data-v"); CK.render(); };
  CK.act["mob-theme"] = function (el) { CK.runtime.ui.mobtheme = el.value; CK.render(); };
  CK.act["mob-manual"] = function () { U.toast("Manual mode (simulated)", { type: "info" }); };
  CK.act["mob-break"] = function () { if (U.check(A.startTimer(CK.me().id, { note: "Break", type: "BREAK", projectId: CK.S().ws.settings.timeTracking.breakProjectId || "" }, "mobile"), "Break started")) CK.render(); };
  CK.act["mob-pomo"] = function () { U.toast("Pomodoro 25:00 started (simulated)", { type: "info" }); };
  CK.act["mob-del"] = function (el) {
    U.confirmDelete("Delete this entry?", "Delete").then(function (ok) {
      if (ok && U.check(A.deleteEntry(CK.me(), el.getAttribute("data-id")), "Deleted")) CK.render();
    });
  };
  CK.act["mob-exp"] = function () { CK.commit(function (s) { s.session.surface = "web"; }); TS.route.go("/expenses"); CK.render(); };
  CK.act["mob-rep"] = function () { CK.commit(function (s) { s.session.surface = "web"; }); TS.route.go("/reports/summary"); CK.render(); };
  CK.act["mob-web"] = function () {
    CK.commit(function (s) { s.session.surface = "web"; });
    CK.render();
  };
  CK.act["mob-start"] = function () {
    var note = document.getElementById("mob-note");
    if (U.check(A.startTimer(CK.me().id, { note: note ? note.value : "", gps: true }, "mobile"), "Timer started")) CK.render();
  };
  CK.act["mob-stop"] = function () {
    if (U.check(A.stopTimer(CK.me().id), "Stopped")) CK.render();
  };
})();