/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: kiosk surface (PIN identification, clock in/out, breaks, switch job).
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var A = CT.act;

  function kv() {
    return CT.V.kiosk;
  }

  function renderPin(st) {
    var lock = kv().lockUntil && CT.now() < kv().lockUntil;
    return h`<div class="ct-kiosk ct-kiosk-pin" data-testid="kiosk-pin" data-surface-root="kiosk">
      <header class="ct-kiosk-head"><div>${CT.logo(40)}</div><h1>${st.name}</h1><p>Enter your 4-digit Kiosk Code</p></header>
      <div class="ct-kiosk-code" data-testid="kiosk-code-display">${"•".repeat(kv().code.length)}${kv().code.length < 4 ? h`<span class="ct-kiosk-caret"></span>` : ""}</div>
      <div class="ct-kiosk-pad" role="group" aria-label="PIN keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "clr", 0, "ok"].map(function (n) {
        if (n === "clr") return h`<button type="button" class="ct-kiosk-key" data-a="kDigit" data-d="clr" ${lock ? "disabled" : ""}>Clear</button>`;
        if (n === "ok") return h`<button type="button" class="ct-kiosk-key is-ok" data-a="kSubmit" ${lock || kv().code.length !== 4 ? "disabled" : ""}>OK</button>`;
        return h`<button type="button" class="ct-kiosk-key" data-a="kDigit" data-d="${n}" ${lock ? "disabled" : ""}>${n}</button>`;
      })}</div>
      ${lock ? h`<p class="ct-kiosk-warn">Too many wrong codes. Try again in ${Math.max(1, D.diffMin(CT.now(), kv().lockUntil))} min.</p>` : h`<p class="ct-hint ct-kiosk-hint">Station: ${st.mode === "all" ? "Full app tools" : "Time Clock only"} · Portrait mode</p>`}
      <button type="button" class="ct-linkbtn" data-a="kSmsLogin">Log in with phone (SMS)</button>
      <button type="button" class="ct-linkbtn ct-kiosk-settings" data-a="kStationMenu">Station options</button>
    </div>`;
  }

  function renderUser(uid) {
    var u = CT.user(uid);
    var st = CT.station();
    var today = CT.today();
    var run = C.running(uid);
    var br = C.openBreak(uid);
    var loc = CT.locationInfo(uid, run ? run.jobId : null, run ? run.subJobId : null);
    var selfie = st.selfie && !kv().selfieDone;
    if (selfie) {
      return h`<div class="ct-kiosk ct-kiosk-selfie" data-testid="kiosk-selfie"><header class="ct-kiosk-head"><h1>Confirm it's you</h1><p>${u.name}</p></header>
        <p class="ct-hint">This station requires a selfie before clocking in.</p>
        <button type="button" class="ts-btn ts-btn-primary ct-kiosk-cta" data-a="kSelfie" data-uid="${uid}">${CT.i("camera", 18)} Take selfie</button>
        <button type="button" class="ct-linkbtn" data-a="kLogout">Use a different code</button></div>`;
    }
    var main;
    if (run) {
      main = h`<div class="ct-kiosk-run" data-testid="kiosk-run"><p class="ct-kiosk-status">${br ? "On break" : "Clocked in"}</p>
        <div class="ct-kiosk-timer" data-live-since="${br ? br.start : run.start}">0:00:00</div>
        <p><strong>${CT.jobName(run.jobId, run.subJobId)}</strong></p>
        <div class="ct-kiosk-btns">${br
          ? h`<button type="button" class="ts-btn ts-btn-primary" data-a="kPunch" data-what="endBreak" data-uid="${uid}">End break</button>`
          : h`<button type="button" class="ts-btn" data-a="kPunch" data-what="break" data-uid="${uid}">Start break</button>
            <button type="button" class="ts-btn" data-a="kSwitch" data-uid="${uid}">Switch job</button>
            <button type="button" class="ts-btn ts-btn-danger" data-a="kPunch" data-what="out" data-uid="${uid}">Clock out</button>`}</div>`;
    } else {
      main = h`<div class="ct-kiosk-idle" data-testid="kiosk-idle"><p class="ct-hint">Hello, ${u.name}</p>
        <button type="button" class="ts-btn ts-btn-primary ct-kiosk-cta" data-a="kPunch" data-what="in" data-uid="${uid}">${CT.i("play", 20)} Clock in</button></div>`;
    }
    return h`<div class="ct-kiosk ct-kiosk-app" data-testid="kiosk-app" data-surface-root="kiosk">
      <header class="ct-kiosk-head"><div>${CT.avatar(u, 48)}<button type="button" class="ct-linkbtn" data-a="kLogout">Switch user</button></div><h1>${st.name}</h1></header>
      <div class="ct-m-loc is-${loc.tone}" data-testid="kiosk-location"><span>${CT.i("pin", 16)}</span><span>${loc.label}${loc.detail ? " · " + loc.detail : ""}</span></div>
      ${main}
      <p class="ct-hint">Today ${CT.hrs(C.day(uid, today).net, "hm")} h</p>
    </div>`;
  }

  CT.kioskRoot = function () {
    var route = TS.route.parse();
    if (route.parts[0] !== "k") {
      TS.route.go("/k");
      route = TS.route.parse();
    }
    var st = CT.station();
    var uid = kv().uid;
    if (!uid) return renderPin(st);
    return renderUser(uid);
  };

  CT.tickKiosk = function () {
    var root = document.getElementById("ct-root");
    if (root) TS.live.tick(root);
  };

  CT.on("kDigit", function (el) {
    var d = el.getAttribute("data-d");
    var k = kv();
    if (k.lockUntil && CT.now() < k.lockUntil) return;
    if (d === "clr") k.code = "";
    else if (k.code.length < 4) k.code += d;
    CT.scheduleRender();
  });
  CT.on("kSubmit", function () {
    var r = A.kioskIdentify(kv().code);
    if (!r.ok) {
      CT.err(r.error);
      if (r.locked) kv().code = "";
      CT.scheduleRender();
      return;
    }
    kv().uid = r.user.id;
    kv().code = "";
    kv().selfieDone = false;
    CT.scheduleRender();
  });
  CT.on("kLogout", function () {
    kv().uid = null;
    kv().code = "";
    kv().selfieDone = false;
    CT.scheduleRender();
  });
  CT.on("kSelfie", function (el) {
    var uid = el.getAttribute("data-uid");
    CT.camera({
      user: CT.user(uid),
      selfie: true,
      title: "Selfie verification",
      onCapture: function () {
        kv().selfieDone = true;
        CT.toast("Photo captured.");
        CT.scheduleRender();
      },
    });
  });
  CT.on("kPunch", function (el) {
    var uid = el.getAttribute("data-uid");
    var what = el.getAttribute("data-what");
    if (what === "in" && CT.station().selfie && !kv().selfieDone) {
      CT.err("Take a selfie first.");
      return;
    }
    if (what === "in") {
      CT.startShiftFlow(uid, { device: "kiosk" });
      return;
    }
    if (what === "out") {
      CT.endShiftFlow(uid, { device: "kiosk" });
      return;
    }
    var r = A.kioskPunch(uid, what, {});
    if (!r.ok) CT.err(r.error);
    else CT.toast(what === "endBreak" ? "Break ended." : "Break started.");
    CT.scheduleRender();
  });
  CT.on("kSwitch", function (el) {
    CT.switchJobFlow(el.getAttribute("data-uid"), { device: "kiosk" });
  });
  CT.on("kSmsLogin", function () {
    var code = String(Math.floor(100000 + Math.random() * 900000));
    CT.V.kioskSms = { code: code, phone: "" };
    CT.form({
      title: "Station login",
      intro: "Enter the admin phone number. We'll send a one-time SMS code (simulated in the notification outbox).",
      size: "sm",
      fields: [{ name: "phone", label: "Phone", type: "tel", required: true, value: CT.me().phone || "" }, { name: "sms", label: "SMS code", type: "text", required: true, maxlength: 6, hint: "Use code " + code + " from Outbox in this mock-up." }],
      submitLabel: "Sign in to station",
      onSubmit: function (v) {
        if (v.sms.trim() !== code) return "That code doesn't match.";
        CT.out("sms", CT.meId(), "Kiosk station code", "Your Connecteam kiosk code is " + code + ". It expires in 10 minutes.", "kioskLogin");
        CT.toast("Station signed in as " + CT.station().name + ".");
        return true;
      },
    });
    CT.out("sms", CT.meId(), "Kiosk station code", "Your Connecteam kiosk code is " + code + ". It expires in 10 minutes.", "kioskLogin");
  });
  CT.on("kStationMenu", function (el) {
    var S = CT.S();
    var cur = CT.station();
    var items = S.kiosk.stations.map(function (s) {
      return { label: s.name + (s.id === S.kiosk.active ? " (current)" : ""), onClick: function () { A.setStation(s.id); kv().uid = null; kv().code = ""; CT.scheduleRender(); } };
    });
    items.push({ divider: true });
    items.push({ label: "Mode: " + (cur.mode === "all" ? "All app tools" : "Time Clock only"), onClick: function () {
      A.saveStation({ id: cur.id, name: cur.name, mode: cur.mode === "all" ? "tc" : "all", clockId: cur.clockId, selfie: cur.selfie }, CT.meId());
      CT.scheduleRender();
    } });
    items.push({ label: (cur.selfie ? "Disable" : "Enable") + " selfie security", onClick: function () {
      A.saveStation({ id: cur.id, name: cur.name, mode: cur.mode, clockId: cur.clockId, selfie: !cur.selfie }, CT.meId());
      CT.scheduleRender();
    } });
    items.push({ divider: true });
    items.push({ label: "Manage stations (admin)", onClick: function () { CT.go("settings/general"); } });
    TS.ui.menu(el, items, { align: "center", width: 280 });
  });
})();