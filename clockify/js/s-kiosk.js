/*
 * Clockify mock-up: Kiosk tablet surface (PIN pad, clock in/out, break).
 */
(function () {
  "use strict";
  var U = CK.ui;
  var A = CK.api;
  var h = CK.h;

  function kioskId() {
    var list = CK.S().kiosks.filter(function (k) { return k.status === "ACTIVE"; });
    return CK.S().session.kioskId || (list[0] ? list[0].id : "k1");
  }

  function kioskUsers(kid) {
    var k = CK.find(CK.S().kiosks, kid);
    if (!k) return [];
    var ids = (k.assignees.userIds || []).slice();
    (k.assignees.groupIds || []).forEach(function (gid) {
      var g = TS.byId(CK.S().groups, gid);
      if (g) g.memberIds.forEach(function (uid) { if (ids.indexOf(uid) === -1) ids.push(uid); });
    });
    return ids.map(function (id) { return TS.byId(CK.S().users, id); }).filter(function (u) { return u && u.status !== "INACTIVE"; });
  }

  CK.surfaces.kiosk = {
    render: function (root) {
      var u = CK.runtime.ui.kiosk = CK.runtime.ui.kiosk || { pin: "", user: null, mode: "home" };
      var body;
      if (u.lockedUntil && u.lockedUntil > Date.now()) {
        body = h`<div class="ck-kiosk-pin"><h2>Too many attempts</h2><p>Try again in 1 minute.</p></div>`;
      } else if (!u.user) {
        if (u.mode === "pin") {
          body = h`<div class="ck-kiosk-pin"><h2>Enter PIN</h2><div class="ck-pin-dots">${"••••••".slice(0, CK.S().ws.settings.kiosk.auth === "pin4" ? 4 : 6)}</div>
            <div class="ck-pinpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "C", 0, "OK"].map(function (d) {
              return h`<button class="ck-pinkey" data-act="k-pin" data-d="${d}">${d}</button>`;
            })}</div>
            <button class="ck-link ck-mt" data-act="k-home">Back</button></div>`;
        } else if (u.mode === "qr") {
          body = h`<div class="ck-kiosk-pin"><h2>Scan QR code</h2><div class="ck-qr-mock" aria-hidden="true">QR</div><p class="ck-muted">Point your badge at the camera (simulated).</p>
            <button class="ck-btn" data-act="k-qr-ok">SIMULATE SCAN</button>
            <button class="ck-link ck-mt" data-act="k-home">Back</button></div>`;
        } else {
          var people = kioskUsers(kioskId());
          body = h`<div class="ck-kiosk-home"><h2>Who are you?</h2>
            <div class="ck-kiosk-profiles">${people.map(function (p) {
              return h`<button class="ck-kiosk-prof" data-act="k-pick" data-id="${p.id}">${U.avatar(p, 48)}<span>${p.name || p.email || "User"}</span></button>`;
            })}</div>
            <div class="ck-kiosk-alt"><button class="ck-btn" data-act="k-mode" data-m="pin">ENTER PIN</button>
              <button class="ck-btn" data-act="k-mode" data-m="qr">SCAN QR</button></div></div>`;
        }
      } else {
        var run = A.running(u.user.id);
        body = h`<div class="ck-kiosk-user"><h2>${u.user.name}</h2>
          ${run ? h`<p data-ck-live="${run.start}">${CK.fmt.durFull(0)}</p>` : h`<p>Not clocked in</p>`}
          <button class="ck-btn ck-btn-primary ck-block" data-act="k-in" ${run ? "disabled" : ""}>CLOCK IN</button>
          <button class="ck-btn ck-block" data-act="k-out" ${run ? "" : "disabled"}>CLOCK OUT</button>
          ${CK.plan.has("breaks") ? h`<button class="ck-btn ck-block" data-act="k-break">${run && run.type === "BREAK" ? "END BREAK" : "START BREAK"}</button>` : ""}
          <button class="ck-link ck-mt" data-act="k-reset">Switch person</button></div>`;
      }
      var kn = CK.find(CK.S().kiosks, kioskId());
      root.innerHTML = h`<div class="ck-kiosk"><header>${kn ? kn.name : "Kiosk"} · <button class="ck-link" data-act="k-exit">Exit kiosk</button></header>${body}</div>`.toString();
    },
  };

  function afterClockIn(fn) {
    if (CK.S().ws.settings.kiosk.photo) {
      U.modal({
        title: "Photo capture",
        body: h`<p>Confirm identity with a photo (simulated).</p><div class="ck-photo-mock">📷</div>`,
        actions: [{ label: "SKIP" }, { label: "CAPTURE", primary: true, onClick: function () { fn(); } }],
      });
    } else fn();
  }

  CK.act["k-mode"] = function (el) { CK.runtime.ui.kiosk.mode = el.getAttribute("data-m"); CK.render(); };
  CK.act["k-home"] = function () { CK.runtime.ui.kiosk.mode = "home"; CK.render(); };
  CK.act["k-pick"] = function (el) {
    var person = TS.byId(CK.S().users, el.getAttribute("data-id"));
    if (person) CK.runtime.ui.kiosk.user = person;
    CK.render();
  };
  CK.act["k-qr-ok"] = function () {
    var people = kioskUsers(kioskId());
    if (people[0]) CK.runtime.ui.kiosk.user = people[0];
    CK.render();
  };
  CK.act["k-pin"] = function (el) {
    var d = el.getAttribute("data-d");
    var u = CK.runtime.ui.kiosk;
    if (d === "C") u.pin = "";
    else if (d === "OK") {
      var person = A.kioskUserByPin(u.pin);
      if (person && person.locked) { U.error("Too many failed PIN attempts. Try again in 1 minute."); u.pin = ""; }
      else if (!person) { U.error("PIN not recognized."); u.pin = ""; }
      else u.user = person;
    } else u.pin = (u.pin + d).slice(0, 6);
    CK.render();
  };
  CK.act["k-reset"] = function () { CK.runtime.ui.kiosk = { pin: "", user: null, mode: "home" }; CK.render(); };
  CK.act["k-exit"] = function () { CK.commit(function (s) { s.session.surface = "web"; s.session.kioskId = ""; }); CK.render(); };
  CK.act["k-in"] = function () {
    var u = CK.runtime.ui.kiosk.user;
    afterClockIn(function () {
      if (U.check(A.kioskClock(kioskId(), u.id, "in"), "Clocked in")) CK.render();
    });
  };
  CK.act["k-out"] = function () {
    var u = CK.runtime.ui.kiosk.user;
    if (U.check(A.kioskClock(kioskId(), u.id, "out"), "Clocked out")) CK.render();
  };
  CK.act["k-break"] = function () {
    var u = CK.runtime.ui.kiosk.user;
    if (U.check(A.kioskClock(kioskId(), u.id, "break"), "Break updated")) CK.render();
  };
})();