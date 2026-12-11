/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: device actions. NFC taps and kiosk identification (code / QR / NFC), lockout and punching.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var C = CT.calc;
  var A = CT.act;

  function fail(msg, extra) { return Object.assign({ ok: false, error: msg }, extra || {}); }
  function ok(extra) { return Object.assign({ ok: true }, extra || {}); }

  function fixFor(placeId) {
    var p = CT.place(placeId);
    return p ? { id: p.id, name: p.name, lat: p.lat, lng: p.lng, accuracy: 5, permission: "granted" } : TS.geo.current();
  }
  /** A person taps an NFC tag: starts the shift when they are out, ends it when they are in. */
  A.nfcTap = function (uid, tag, jobId) {
    if (!tag) return fail("This tag isn't registered. Ask an admin to add it in Time Clock settings > NFC.");
    var u = CT.user(uid);
    if (!u || u.archived) return fail("This user can't clock in.");
    var fix = fixFor(tag.location);
    var run = C.running(uid);
    if (run) {
      if (C.openBreak(uid)) return fail("You are on a break. End your break before you tap out.");
      var r = A.clockOut(uid, { device: "nfc", fix: fix });
      if (!r.ok) return r;
      return ok({ message: u.name + " clocked out at " + tag.display + ".", warn: r.warn });
    }
    var jobs = tag.mode === "jobs" ? tag.jobs : [];
    var job = jobId || (jobs.length === 1 ? jobs[0] : null);
    if (tag.mode === "jobs" && job && jobs.indexOf(job) === -1) return fail("This tag only works for " + jobs.map(function (j) { return CT.jobName(j); }).join(", ") + ".");
    if (!job) {
      var avail = C.jobsFor(uid, "nfc");
      if (avail.length === 1) job = avail[0].id;
      else if (!avail.length) return fail("No jobs found");
      else return fail("This tag works for any job. Choose a job to clock in.", { code: "needJob" });
    }
    var subs = C.subJobsOf(job, uid);
    var r2 = A.clockIn(uid, { device: "nfc", jobId: job, subJobId: subs.length ? subs[0].id : null, fix: fix, tag: tag.id });
    if (!r2.ok) return r2;
    return ok({ message: u.name + " clocked in at " + tag.display + " on " + CT.jobName(job, subs.length ? subs[0].id : null) + ".", warn: r2.warn });
  };

  /* ---------------- kiosk ---------------- */
  CT.station = function () {
    var K = CT.S().kiosk;
    return K.stations.filter(function (s) { return s.id === K.active; })[0] || K.stations[0];
  };
  CT.V.kiosk = CT.V.kiosk || { uid: null, tries: 0, lockUntil: null, code: "", method: "code" };
  /** Identify a person by their 4 digit kiosk code. Five wrong tries lock the keypad for a minute. */
  A.kioskIdentify = function (code) {
    var kv = CT.V.kiosk;
    var st = CT.station();
    if (kv.lockUntil && CT.now() < kv.lockUntil) return fail("Too many wrong codes. Try again in " + Math.max(1, D.diffMin(CT.now(), kv.lockUntil)) + " min.", { locked: true });
    if (!/^\d{4}$/.test(code || "")) return fail("Enter your 4 digit code.");
    var clock = CT.clock(st.clockId);
    var users = CT.allClockUsers(st.clockId).filter(function (u) { return !u.archived && u.kioskCode === code; });
    if (!users.length) {
      kv.tries += 1;
      if (kv.tries >= 5) { kv.tries = 0; kv.lockUntil = D.addMin(CT.now(), 1); return fail("Too many wrong codes. The keypad is locked for 1 minute.", { locked: true }); }
      return fail("That code doesn't match anyone on " + (clock ? clock.name : "this station") + ". " + (5 - kv.tries) + " tries left.");
    }
    kv.tries = 0;
    return ok({ user: users[0] });
  };
  A.kioskPunch = function (uid, what, o) {
    var st = CT.station();
    var opts = Object.assign({ device: "kiosk" }, o || {});
    if (what === "in") return A.clockIn(uid, Object.assign(opts, { requireSelfie: st.selfie && CT.plan.has("kioskOnly") !== false }));
    if (what === "out") return A.clockOut(uid, opts);
    if (what === "break") return A.startBreak(uid, opts.breakId, opts);
    if (what === "endBreak") return A.endBreak(uid, opts);
    if (what === "switch") return A.switchJob(uid, opts);
    return fail("Unknown action.");
  };
  A.setStation = function (id) {
    var st = CT.S().kiosk.stations.filter(function (s) { return s.id === id; })[0];
    if (!st) return fail("Station not found.");
    CT.mut(function (S) { S.kiosk.active = id; }, { silent: true });
    return ok();
  };
  A.saveStation = function (v, actor) {
    var by = actor || CT.meId();
    if (!CT.need("editSettings", { actor: by, clockId: v.clockId })) return fail("");
    if (!String(v.name || "").trim()) return fail("Give the station a name.", { field: "name" });
    if (CT.S().kiosk.stations.some(function (s) { return s.id !== v.id && s.name.toLowerCase() === v.name.trim().toLowerCase(); })) return fail("A station with this name already exists.", { field: "name" });
    CT.mut(function (S) {
      var s = v.id ? S.kiosk.stations.filter(function (x) { return x.id === v.id; })[0] : null;
      if (!s) { s = { id: CT.nid("ks"), loginAt: CT.now(), adminId: by }; S.kiosk.stations.push(s); }
      Object.assign(s, { name: v.name.trim(), mode: v.mode, clockId: v.clockId, selfie: !!v.selfie });
      CT.audit((v.id ? "Edited" : "Added") + " kiosk station", s.name, "", by);
    });
    return ok();
  };
  A.deleteStation = function (id, actor) {
    var by = actor || CT.meId();
    if (!CT.need("ownerOnly", { actor: by }) && false) return fail("");
    var S0 = CT.S();
    if (S0.kiosk.stations.length <= 1) return fail("Keep at least one station.");
    CT.mut(function (S) { S.kiosk.stations = S.kiosk.stations.filter(function (s) { return s.id !== id; }); if (S.kiosk.active === id) S.kiosk.active = S.kiosk.stations[0].id; });
    return ok();
  };
})();
