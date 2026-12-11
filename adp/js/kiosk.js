/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: Time Kiosk (tablet), ADP 700 clock, offline queue, supervisor enrollment, simulated IVR. */
(function (root) {
  "use strict";
  var ADP = root.ADP;
  var D = TS.d;
  var E = ADP.eng;
  var A = ADP.act;
  var UI = ADP.ui;
  var h = UI.h;
  var V = ADP.V;
  function S() { return ADP.st(); }
  function device(mode) {
    var s = S();
    return s.devices.filter(function (d) { return mode === "clock700" ? d.id.indexOf("CLK-") === 0 && d.id !== "KIOSK-1" : d.id === "KIOSK-1"; })[0] || s.devices[0];
  }
  V.kiosk = V.kiosk || { screen: "home", empId: null, pin: "", badge: "", idle: 30, offline: false, pinFails: 0, faceStep: 0, faceOk: false, lcd: "ADP 700\nReady", c700Emp: null };
  function resetIdle() { V.kiosk.idle = S().locationSettings.kioskIdleSec || 30; }
  function findEmpByBadge(b) {
    var norm = String(b || "").indexOf("B") === 0 ? String(b) : "B" + String(b || "");
    return S().people.filter(function (p) { return p.badge === norm; })[0] || null;
  }
  function findEmpByPin(pin) {
    return S().people.filter(function (p) { return String(p.pin) === String(pin); })[0] || null;
  }
  function findEmpByQr(q) {
    var s = S();
    return s.people.filter(function (p) { return p.qr === q; })[0] || null;
  }
  function kioskPunch(empId, type, o) {
    var dev = device(ADP.surface());
    o = Object.assign({ source: ADP.surface() === "clock700" ? "Time Clock" : "Kiosk", clockId: dev.id }, o || {});
    var prev = S().session.userId;
    A.mut(function (st) { st.session.userId = empId; });
    var r = A.punch(empId, type, o);
    A.mut(function (st) { st.session.userId = prev; });
    if (!r.ok && V.kiosk.offline && r.code !== "double") {
      A.mut(function (st) {
        st.kioskQueue.push({ id: A.nid("kq"), empId: empId, type: type, at: TS.clock.isoMin(), clock: dev.id, synced: false });
      });
      return { ok: true, message: "Punch queued (offline). Will sync when online." };
    }
    return r;
  }
  function flushQueue() {
    var s = S();
    var n = 0;
    var prev = s.session.userId;
    s.kioskQueue.filter(function (q) { return !q.synced; }).forEach(function (q) {
      A.mut(function (st) { st.session.userId = q.empId; });
      var r = A.punch(q.empId, q.type, { source: "Kiosk", clockId: q.clock, atOverride: q.at });
      if (r.ok) { A.mut(function (st) { TS.byId(st.kioskQueue, q.id).synced = true; }); n += 1; }
    });
    A.mut(function (st) { st.session.userId = prev; });
    return n;
  }
  function empActions(empId, mode) {
    var ps = ADP.punchState(empId);
    var p = E.person(empId);
    return h`<p>Hello, <b>${p.name.split(" ")[0]}</b></p>
      ${ps.open ? h`<p class="adp-muted">Clocked in since ${UI.time(ps.open.inAt)}</p>` : ""}
      <div class="${mode === "clock700" ? "adp-c700-keys" : "adp-kiosk-methods"}">
        ${mode !== "clock700" ? h`${UI.btn("Clock In", "k-punch", { cls: "adp-kbtn go", data: { type: "in", emp: empId }, disabled: !!ps.open })} ${UI.btn("Clock Out", "k-punch", { cls: "adp-kbtn stop", data: { type: "out", emp: empId }, disabled: !ps.open })} ${UI.btn("Meal", "k-punch", { cls: "adp-kbtn", data: { type: ps.open ? "mealStart" : "mealEnd", emp: empId } })} ${UI.btn("Transfer", "k-transfer", { cls: "adp-kbtn", data: { emp: empId }, disabled: !ps.open })}` : ""}
        ${mode === "clock700" ? h`${UI.btn("IN", "k-punch", { cls: "fn", data: { type: "in", emp: empId } })} ${UI.btn("OUT", "k-punch", { cls: "fn", data: { type: "out", emp: empId } })} ${UI.btn("LUNCH", "k-punch", { cls: "fn", data: { type: "mealStart", emp: empId } })} ${UI.btn("TRANSFER", "k-transfer", { cls: "fn", data: { emp: empId } })} ${UI.btn("LAST PUNCH", "k-last", { cls: "fn", data: { emp: empId } })}` : ""}
      </div>
      ${UI.btn("Done", "k-done", { cls: mode === "clock700" ? "" : "adp-kbtn" })}`;
  }
  function renderKiosk(rootEl, mode) {
    var dev = device(mode);
    var k = V.kiosk;
    resetIdle();
    var body;
    if (k.screen === "home") {
      body = h`<div class="adp-kiosk-c"><div class="adp-kiosk-clock" data-live-clock="h:mm A"></div><p>${dev.name}</p>
        <div class="adp-kiosk-methods">${(dev.methods || ["Badge", "PIN"]).map(function (m) {
          var ic = { Badge: "badge", PIN: "lock", Face: "face", QR: "qr", Finger: "fingerprint" }[m] || "user";
          return UI.btn(m, "k-method", { cls: "adp-kbtn", data: { m: m } });
        })}</div>
        <p class="adp-count30">Auto logout in <span data-kiosk-idle>${k.idle}</span>s</p></div>`;
    } else if (k.screen === "badge") {
      body = h`<div class="adp-kiosk-c"><h2>Enter Badge ID</h2><div class="adp-pin">${k.badge || "\u00a0"}</div><div class="adp-pad">${[1,2,3,4,5,6,7,8,9,"C",0,"Go"].map(function (d) { return h`<button type="button" data-act="k-pad" data-key="${d}">${d}</button>`; })}</div></div>`;
    } else if (k.screen === "pin") {
      body = h`<div class="adp-kiosk-c"><h2>Enter PIN</h2><div class="adp-pin">${k.pin ? "\u2022".repeat(k.pin.length) : "\u00a0"}</div><div class="adp-pad">${[1,2,3,4,5,6,7,8,9,"C",0,"Go"].map(function (d) { return h`<button type="button" data-act="k-pad" data-key="${d}">${d}</button>`; })}</div></div>`;
    } else if (k.screen === "qr") {
      body = h`<div class="adp-kiosk-c"><h2>Scan or enter QR code</h2>${UI.field("", UI.input("qr", k.badge, { ph: "QR-1012" }), "")}${UI.btn("Continue", "k-qr-go", { cls: "adp-kbtn primary" })}</div>`;
    } else if (k.screen === "face") {
      body = h`<div class="adp-kiosk-c"><h2>Face recognition</h2><div class="adp-oval${k.faceOk ? " green" : ""}">${UI.icon("face", 48)}</div><p>${k.faceOk ? "Verified" : "Follow the prompt: " + (["Look left", "Look right", "Look up"][k.faceStep] || "Hold still")}</p>${!k.faceOk ? UI.btn("Next pose", "k-face-step", { cls: "adp-kbtn" }) : UI.btn("Continue", "k-face-done", { cls: "adp-kbtn go" })}</div>`;
    } else if (k.screen === "actions" && k.empId) {
      body = h`<div class="adp-kiosk-c">${empActions(k.empId, mode)}</div>`;
    } else if (k.screen === "sup") {
      body = h`<div class="adp-kiosk-c"><h2>Supervisor menu</h2>${UI.btn("Enroll biometrics", "k-enroll", { cls: "adp-kbtn" })} ${UI.btn("Sync offline punches (" + S().kioskQueue.filter(function (q) { return !q.synced; }).length + ")", "k-sync", { cls: "adp-kbtn" })} ${UI.btn("Exit", "k-done", { cls: "adp-kbtn" })}</div>`;
    } else body = h`<div class="adp-kiosk-c"><p>Session ended.</p>${UI.btn("Start", "k-home", { cls: "adp-kbtn" })}</div>`;
    if (mode === "clock700") {
      rootEl.innerHTML = h`<div class="adp-c700"><p class="adp-c700-sim" role="note"><b>Clock simulation</b> — LCD and keys mimic an ADP 700; firmware and hardware I/O are not connected.</p><div class="adp-c700-lcd">${V.kiosk.lcd || "Ready"}</div><div>${body}</div></div>`.toString();
    } else {
      var qn = S().kioskQueue.filter(function (q) { return !q.synced; }).length;
      rootEl.innerHTML = h`<div class="adp-kiosk"><header class="adp-kiosk-top">${UI.logo("Time Kiosk")}<span>${dev.name}</span></header>
        ${UI.callout("warn", h`<b>Kiosk simulation</b> — This tablet UI mimics ADP Time Kiosk punches only. No physical ADP 300/700 clock or device bus is connected.`)}
        ${body}
        <label class="adp-kiosk-off"><input type="checkbox" data-chg="k-offline" ${k.offline ? "checked" : ""}/> Offline mode</label>
        ${qn ? h`<span class="adp-kiosk-off">Queued: ${qn}</span>` : ""}
        <button type="button" class="adp-kiosk-sup" data-act="k-sup" title="Supervisor">${UI.icon("gear", 20)}</button>
      </div>`.toString();
    }
  }
  ADP.kiosk = {
    render: function (rootEl, mode) { renderKiosk(rootEl, mode); },
    tick: function () {
      if (ADP.surface() !== "kiosk" && ADP.surface() !== "clock700") return;
      V.kiosk.idle = Math.max(0, (V.kiosk.idle || 0) - 1);
      var el = document.querySelector("[data-kiosk-idle]");
      if (el) el.textContent = String(V.kiosk.idle);
      if (V.kiosk.idle === 0 && V.kiosk.screen !== "home") { V.kiosk = { screen: "home", empId: null, pin: "", badge: "", idle: 30, offline: V.kiosk.offline, pinFails: 0, faceStep: 0, faceOk: false, lcd: V.kiosk.lcd }; ADP.render(); }
    },
  };
  ADP.on("k-method", function (el) {
    var m = el.getAttribute("data-m");
    V.kiosk.pin = ""; V.kiosk.badge = "";
    V.kiosk.screen = m === "Badge" ? "badge" : m === "PIN" ? "pin" : m === "Face" ? "face" : m === "QR" ? "qr" : "badge";
    V.kiosk.faceStep = 0; V.kiosk.faceOk = false;
    ADP.render();
  });
  ADP.on("k-pad", function (el) {
    var key = el.getAttribute("data-key");
    if (key === "C") { V.kiosk.pin = ""; V.kiosk.badge = ""; }
    else if (key === "Go") {
      var emp = V.kiosk.screen === "pin" ? findEmpByPin(V.kiosk.pin) : findEmpByBadge(V.kiosk.badge);
      if (!emp) { V.kiosk.pinFails += 1; TS.ui.toast(V.kiosk.pinFails >= 3 ? "Too many tries. Start again." : "Not recognized.", { type: "error" }); if (V.kiosk.pinFails >= 3) { V.kiosk.screen = "home"; V.kiosk.pinFails = 0; } ADP.render(); return; }
      V.kiosk.empId = emp.id; V.kiosk.screen = "actions"; V.kiosk.pinFails = 0;
    } else {
      if (V.kiosk.screen === "pin") V.kiosk.pin = (V.kiosk.pin + key).slice(0, 8);
      else V.kiosk.badge = (V.kiosk.badge + key).slice(0, 8);
    }
    ADP.render();
  });
  ADP.on("k-qr-go", function () {
    var inp = document.querySelector(".adp-kiosk .adp-in");
    var q = inp ? inp.value.trim() : V.kiosk.badge;
    var emp = findEmpByQr(q);
    if (!emp) { TS.ui.toast("QR code not recognized.", { type: "error" }); return; }
    V.kiosk.empId = emp.id; V.kiosk.screen = "actions"; ADP.render();
  });
  ADP.on("k-face-step", function () {
    V.kiosk.faceStep += 1;
    if (V.kiosk.faceStep >= 3) V.kiosk.faceOk = true;
    ADP.render();
  });
  ADP.on("k-face-done", function () {
    var demo = E.person("u4");
    V.kiosk.empId = demo.bio && demo.bio.face ? demo.id : null;
    if (!V.kiosk.empId) { TS.ui.toast("Face not enrolled. Use badge or PIN.", { type: "error" }); V.kiosk.screen = "home"; }
    else V.kiosk.screen = "actions";
    ADP.render();
  });
  ADP.on("k-punch", function (el) {
    var emp = el.getAttribute("data-emp") || V.kiosk.empId;
    var type = el.getAttribute("data-type");
    var r = kioskPunch(emp, type, {});
    V.kiosk.lcd = (E.person(emp).name.split(" ")[0] || "") + "\n" + (r.message || r.error || "");
    TS.ui.toast(r.message || r.error, { type: r.ok ? "success" : "error" });
    if (r.ok) { V.kiosk.screen = "home"; V.kiosk.empId = null; }
    ADP.render();
  });
  ADP.on("k-transfer", function (el) {
    var emp = el.getAttribute("data-emp") || V.kiosk.empId;
    var p = E.person(emp);
    var r = kioskPunch(emp, "transfer", { labor: { dept: p.deptCode, job: p.jobId, loc: p.locId } });
    TS.ui.toast(r.message || r.error, { type: r.ok ? "success" : "error" });
    ADP.render();
  });
  ADP.on("k-last", function (el) {
    var emp = el.getAttribute("data-emp");
    var last = S().punchLog.filter(function (x) { return x.empId === emp; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; })[0];
    V.kiosk.lcd = last ? last.code + "\n" + UI.stamp(last.at) : "No punches";
    ADP.render();
  });
  ADP.on("k-done", function () { V.kiosk.screen = "home"; V.kiosk.empId = null; ADP.render(); });
  ADP.on("k-home", function () { V.kiosk.screen = "home"; ADP.render(); });
  ADP.on("k-sup", function () {
    UI.formModal({
      title: "Supervisor PIN", saveLabel: "Continue",
      body: h`<div class="adp-form">${UI.field("PIN", UI.input("pin", "", { type: "password" }))}</div>`,
      save: function (v) {
        var u = findEmpByPin(v.pin);
        if (!u) return { ok: false, error: "Supervisor not recognized." };
        var caps = A.caps(u.id);
        if (caps.indexOf("devices.manage") === -1 && caps.indexOf("team.edit") === -1) return { ok: false, error: "Supervisor not recognized." };
        V.kiosk.screen = "sup";
        return { ok: true };
      },
    });
  });
  ADP.on("k-sync", function () { var n = flushQueue(); TS.ui.toast("Synced " + n + " punch(es).", { type: "success" }); ADP.render(); });
  ADP.on("k-enroll", function () {
    var emps = S().people.filter(function (p) { return p.entryType === "clocking"; });
    UI.formModal({
      title: "Enroll Face", saveLabel: "Enroll",
      body: h`${UI.field("Employee", UI.select("empId", emps.map(function (p) { return { value: p.id, label: p.name }; }), emps[0].id))}${UI.field("", h`<label><input type="checkbox" name="consent" value="1"/> Employee consents to biometric enrollment</label>`)}`,
      save: function (v) { return A.enrollBiometric(v.empId, "face", v.consent === "1" || v.consent === true); },
    });
  });
  ADP.onChange("k-offline", function (el) { V.kiosk.offline = !!el.checked; if (!V.kiosk.offline) flushQueue(); ADP.render(); });

  /* Phone IVR (review bar extra) */
  ADP.ivr = {
    open: function () {
      var log = [];
      UI.modal({
        title: "Phone punch (IVR simulation)", size: "md",
        body: h`<p class="adp-muted">Dial your company line and enter badge + PIN. This panel simulates the call.</p>
          <div class="adp-form">${UI.field("Badge #", UI.input("badge", "B1004"))}${UI.field("PIN", UI.input("pin", "4004"))}</div>
          <div class="adp-mob-icons">
            ${UI.btn("1 Clock In", "ivr-punch", { cls: "adp-mob-ic", data: { t: "in" } })}
            ${UI.btn("2 Clock Out", "ivr-punch", { cls: "adp-mob-ic", data: { t: "out" } })}
            ${UI.btn("3 Last punch", "ivr-last", { cls: "adp-mob-ic" })}
          </div>
          <pre class="adp-ivr-log" style="background:#f4f4f4;padding:8px;max-height:120px;overflow:auto;font-size:12px">${log.join("\n") || "Transcript will appear here."}</pre>`,
        actions: [{ label: "Close", primary: true }],
      });
    },
  };
  ADP.on("ivr-punch", function (el) {
    var badge = document.querySelector('.ts-modal input[name="badge"]');
    var pin = document.querySelector('.ts-modal input[name="pin"]');
    var emp = findEmpByPin(pin && pin.value);
    if (!emp) { TS.ui.toast("Invalid PIN.", { type: "error" }); return; }
    var prev = S().session.userId;
    A.mut(function (st) { st.session.userId = emp.id; });
    var r = A.punch(emp.id, el.getAttribute("data-t"), { source: "Phone", clockId: "PHONE" });
    A.mut(function (st) { st.session.userId = prev; st.phoneLog.push({ at: TS.clock.isoMin(), empId: emp.id, action: el.getAttribute("data-t"), ok: r.ok, msg: r.message || r.error }); });
    TS.ui.toast(r.message || r.error, { type: r.ok ? "success" : "error" });
  });
  ADP.on("ivr-last", function () {
    var pin = document.querySelector('.ts-modal input[name="pin"]');
    var emp = findEmpByPin(pin && pin.value);
    if (!emp) return;
    var last = S().punchLog.filter(function (x) { return x.empId === emp.id; })[0];
    TS.ui.toast(last ? last.code + " at " + UI.stamp(last.at) : "No punches", { type: "info" });
  });
})(typeof window !== "undefined" ? window : globalThis);