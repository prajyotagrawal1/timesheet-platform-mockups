/*
 * Clockify mock-up: Browser extension and desktop mini-timer surfaces.
 */
(function () {
  "use strict";
  var F = CK.fmt;
  var U = CK.ui;
  var A = CK.api;
  var h = CK.h;

  function deskState() {
    return CK.runtime.ui.desk = CK.runtime.ui.desk || { autoTrack: true, pomo: 25, idle: false };
  }

  function mini(root, wide) {
    var me = CK.me();
    var run = A.running(me.id);
    var d = deskState();
    root.innerHTML = h`<div class="ck-ext ${wide ? "ck-ext-wide" : ""}"><div class="ck-ext-bar">
      ${run ? h`<span class="ck-ext-t" data-ck-live="${run.start}">${F.durFull(0)}</span><button class="ck-btn ck-btn-stop" data-act="ext-stop">STOP</button>` : h`<input class="ck-input ck-ext-in" placeholder="Description" id="ext-note"><button class="ck-btn ck-btn-primary" data-act="ext-start">START</button>`}
      <button class="ck-iconbtn" data-act="ext-jira" title="Start from Jira">${CK.icon("puzzle", 14)}</button>
      <button class="ck-iconbtn" data-act="ext-web" title="Open web app">${CK.icon("apps", 16)}</button></div>
      ${wide ? h`<div class="ck-ext-desk"><label class="ck-check"><input type="checkbox" data-act="ext-auto" ${d.autoTrack ? "checked" : ""}><span>Auto tracker</span></label>
        <button class="ck-link" data-act="ext-idle">Simulate idle prompt</button>
        <div class="ck-inline">Pomodoro <input class="ck-input ck-xs" data-inp="ext-pomo" value="${d.pomo}"> min
        <button class="ck-btn ck-sm" data-act="ext-pomo-go">Start</button></div></div>` : ""}
      ${d.idle ? h`<div class="ck-ext-idle">You were idle. Keep or discard last 15 minutes?<button class="ck-btn ck-sm" data-act="ext-idle-keep">KEEP</button><button class="ck-btn ck-sm" data-act="ext-idle-drop">DISCARD</button></div>` : ""}
    </div>`.toString();
  }

  CK.surfaces.ext = {
    render: function (root) { mini(root, false); },
    renderDesktop: function (root) { mini(root, true); },
  };
  CK.act["ext-start"] = function () {
    var n = document.getElementById("ext-note");
    if (U.check(A.startTimer(CK.me().id, { note: n ? n.value : "" }, "extension"), "Started")) CK.render();
  };
  CK.act["ext-stop"] = function () { if (U.check(A.stopTimer(CK.me().id), "Stopped")) CK.render(); };
  CK.act["ext-web"] = function () {
    CK.commit(function (s) { s.session.surface = "web"; });
    CK.render();
  };
  CK.act["ext-jira"] = function () { U.toast("Jira issue timer (simulated)", { type: "info" }); };
  CK.act["ext-auto"] = function (el) { deskState().autoTrack = el.checked; };
  CK.act["ext-idle"] = function () { deskState().idle = true; CK.render(); };
  CK.act["ext-idle-keep"] = function () { deskState().idle = false; U.toast("Time kept"); CK.render(); };
  CK.act["ext-idle-drop"] = function () { deskState().idle = false; U.toast("Idle time discarded"); CK.render(); };
  CK.inp["ext-pomo"] = function (el) { deskState().pomo = +el.value || 25; };
  CK.act["ext-pomo-go"] = function () { U.toast("Pomodoro " + deskState().pomo + ":00 (simulated)", { type: "info" }); };
})();