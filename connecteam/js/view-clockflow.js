/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: shared clock flows used by the mobile app, the employee web dashboard and the kiosk.
 * Start shift, end shift (shift entries, waiver), breaks, switch job, location and fence preview.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var A = CT.act;

  CT.photoStub = function (uid, label) {
    var name = uid ? CT.userName(uid) : "";
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><rect width="200" height="150" fill="#2b3a55"/><path d="M0 110l40-40 30 30 40-50 90 60v40H0z" fill="#51627f"/><circle cx="150" cy="35" r="12" fill="#d7e3f7"/><rect y="128" width="200" height="22" fill="#000" fill-opacity=".55"/><text x="6" y="143" font-size="9" fill="#fff" font-family="sans-serif">' + CT.esc((label ? label + " \u00b7 " : "") + name + " \u00b7 " + D.fmt(TS.clock.iso(), "MMM D, h:mm A")) + "</text></svg>";
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  };

  /** Location summary used by the clock screens. */
  CT.locationInfo = function (uid, jobId, subId) {
    var fix = TS.geo.current();
    var cfg = CT.cfgOf(uid);
    var clock = CT.clockOf(uid);
    var info = { fix: fix, label: "", tone: "gray", detail: "" };
    if (cfg.location.mode === "off") { info.label = "Location tracking is off"; return info; }
    if (fix.lat == null) { info.label = "Location is off"; info.tone = "red"; info.detail = "Turn on location permissions for this app to clock in."; return info; }
    info.label = fix.name.split(",")[0];
    info.tone = "green";
    if (jobId && clock && CT.plan.has("geofence")) {
      var chk = C.fenceCheck(clock.id, jobId, subId, fix);
      if (chk.restricted) {
        info.tone = chk.inside ? "green" : "red";
        info.detail = chk.inside ? "Inside " + chk.fence.name : "Outside " + chk.fence.name + " (" + Math.round(chk.dist) + " m away)";
      }
    }
    return info;
  };

  function fieldDefs(uid, vals) {
    var cfg = CT.cfgOf(uid);
    return cfg.shiftEntries.fields.map(function (f) {
      var base = { name: f.id, label: f.name, required: false };
      if (f.type === "number") return Object.assign(base, { type: "number", required: f.required, min: 0, inputmode: "decimal", step: "any" });
      if (f.type === "dropdown") return Object.assign(base, { type: "select", required: f.required, options: [{ value: "", label: "Select\u2026" }].concat((f.options || []).map(function (o) { return { value: o, label: o }; })) });
      if (f.type === "checkbox") return Object.assign(base, { type: "checkbox" });
      if (f.type === "image") return Object.assign(base, { type: "checkbox", label: f.name + (f.required ? " (required)" : "") + ": take a photo", hint: "Opens the simulated camera when you save." });
      if (f.type === "date") return Object.assign(base, { type: "date", required: f.required });
      return Object.assign(base, { type: "text", required: f.required, maxlength: 200 });
    });
  }
  function fieldValues(uid, v) {
    var out = {};
    CT.cfgOf(uid).shiftEntries.fields.forEach(function (f) {
      var x = v[f.id];
      if (f.type === "image") out[f.id] = x ? CT.photoStub(uid, f.name) : "";
      else if (f.type === "checkbox") out[f.id] = x ? "Yes" : "";
      else out[f.id] = x == null ? "" : x;
    });
    return out;
  }
  CT.fieldValues = fieldValues;

  function showResult(r, okMsg) {
    if (r.warn) CT.toast(r.warn, "info");
    else if (okMsg) CT.toast(okMsg);
  }

  /* ---------------- start shift ---------------- */
  CT.startShiftFlow = function (uid, o) {
    var opts = o || {};
    var cfg = CT.cfgOf(uid);
    var device = opts.device || CT.deviceOf();
    var options = CT.jobOptions(uid, device);
    if (!options.length) {
      CT.info("No jobs found", h`<p>There are no jobs assigned to you on ${CT.clockOf(uid) ? CT.clockOf(uid).name : "this time clock"}. Ask your admin to qualify you for a job.</p>`, "sm");
      return;
    }
    var shift = opts.shiftId ? CT.shift(opts.shiftId) : null;
    var fixed = cfg.shiftEntries.job.mode === "fixed" ? cfg.shiftEntries.job.fixed[device] : null;
    var preKey = fixed ? fixed + "|" : shift && shift.jobId ? shift.jobId + "|" + (shift.subJobId || "") : options.length === 1 ? options[0].value : "";
    var loc = CT.locationInfo(uid, null, null);
    var fields = [
      { name: "jobKey", label: CT.S().company.resourceLabelSingular, type: "select", required: true, options: (options.length > 1 ? [{ value: "", label: "Select " + CT.S().company.resourceLabelSingular.toLowerCase() + "\u2026" }] : []).concat(options), value: preKey, disabled: !!fixed, hint: fixed ? "Your admin set the job for this device." : "" },
      { name: "note", label: "Add a note (optional)", type: "textarea", rows: 2, maxlength: 250 },
    ];
    CT.form({
      title: shift ? "Start shift: " + (shift.title || "Scheduled shift") : "Start Shift",
      size: "sm",
      cls: "ct-startflow",
      intro: h`<span class="ct-locline is-${loc.tone}" data-testid="loc-line">${CT.i("pin", 14)} ${loc.label}${loc.detail ? " \u00b7 " + loc.detail : ""}</span>`,
      fields: fields,
      submitLabel: "Start Shift",
      onSubmit: function (v) {
        var j = CT.splitJobKey(v.jobKey || preKey);
        var r = A.clockIn(uid, { device: device, jobId: j.jobId, subJobId: j.subJobId, note: v.note, shiftId: opts.shiftId || null });
        if (!r.ok) {
          if (r.code === "tooEarly" && r.opensAt) {
            CT.ask({
              title: "Too early to clock in",
              message: r.error + " Opens at " + D.fmtTime(r.opensAt) + ".",
              cancelLabel: "Remind me",
              confirmLabel: "OK",
            }).then(function (ok) {
              if (!ok) {
                CT.mut(function (S) {
                  S.reminderLog = S.reminderLog || {};
                  S.reminderLog["early:" + uid + ":" + opts.shiftId] = r.opensAt;
                }, { silent: true });
                CT.pushTo(uid, "You can clock in now", "Your scheduled shift is open for clock-in.", "reminder");
                CT.toast("We'll remind you when clock-in opens.", "info");
              }
            });
            return "Too early — wait until " + D.fmtTime(r.opensAt) + " or tap Remind me.";
          }
          if (r.code === "offline") return r.error;
          return r.error || "Couldn't start your shift.";
        }
        showResult(r, "You're clocked in. Have a great shift!");
        if (opts.onDone) opts.onDone(r);
        return true;
      },
      onOpen: function (hd, bodyEl) {
        var sel = bodyEl.querySelector('[name="jobKey"]');
        if (!sel) return;
        var detail = bodyEl.querySelector(".ct-job-detail");
        if (!detail) {
          detail = document.createElement("p");
          detail.className = "ct-hint ct-job-detail";
          if (sel.closest("[data-field]")) sel.closest("[data-field]").appendChild(detail);
        }
        function upd() {
          var opt = options.filter(function (o) { return o.value === sel.value; })[0];
          if (opt && opt.meta && opt.meta.address) {
            detail.innerHTML = (opt.meta.desc ? CT.esc(opt.meta.desc) + " · " : "") + '<a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(opt.meta.address) + '" target="_blank" rel="noopener">Open in Maps</a>';
          } else if (opt && opt.meta && opt.meta.desc) detail.textContent = opt.meta.desc;
          else detail.textContent = "";
        }
        sel.addEventListener("change", upd);
        upd();
      },
    });
  };

  /* ---------------- end shift ---------------- */
  CT.endShiftFlow = function (uid, o) {
    var opts = o || {};
    var run = C.running(uid);
    if (!run) { CT.err("You are not clocked in."); return; }
    var proceed = function (endBreak) {
      var cfg = CT.cfgOf(uid);
      var worked = D.diffMin(run.start, CT.now());
      var rules = C.breakRulesFor(uid, CT.today()).filter(function (r) { return r.kind === "manual" && r.waivable && r.requiredAfterMin && worked >= r.requiredAfterMin; });
      var tookBreak = C.entriesOn(uid, CT.today()).some(function (e) { return e.type === "break"; });
      var fields = [{ name: "note", label: "Add a note (optional)", type: "textarea", rows: 2, maxlength: 250 }].concat(fieldDefs(uid));
      if (rules.length && !tookBreak) fields.push({ name: "waived", type: "checkbox", label: "I choose to waive my " + rules[0].name.toLowerCase() + " break today.", hint: "Your admins will see that you waived it." });
      var loc = CT.locationInfo(uid, run.jobId, run.subJobId);
      var prevAtt = CT.lastShiftAttachments(uid);
      CT.form({
        title: "End Shift",
        size: "sm",
        cls: "ct-endflow",
        intro: h`<span class="ct-info-s">${CT.i("clock", 14)} ${CT.jobName(run.jobId, run.subJobId)} \u00b7 started ${D.fmtTime(run.start)} \u00b7 ${CT.hrs(worked, "hm")} worked</span><br><span class="ct-locline is-${loc.tone}">${CT.i("pin", 14)} ${loc.label}${loc.detail ? " \u00b7 " + loc.detail : ""}</span>`,
        extra: fieldDefs(uid).length ? h`<p class="ct-chiprow"><button type="button" class="ct-chip" data-a="copyShiftEntries">Copy from previous</button><button type="button" class="ct-chip" data-a="clearShiftEntries">Clear all</button></p>` : "",
        fields: fields,
        submitLabel: "End Shift",
        danger: true,
        onOpen: function (hd, bodyEl) {
          bodyEl.addEventListener("click", function (ev) {
            if (ev.target.closest("[data-a='copyShiftEntries']")) {
              if (!prevAtt) { CT.toast("No previous shift entries to copy.", "info"); return; }
              cfg.shiftEntries.fields.forEach(function (f) {
                var el = bodyEl.querySelector('[name="' + f.id + '"]');
                if (!el || prevAtt[f.id] == null) return;
                if (f.type === "checkbox" || f.type === "image") el.checked = !!prevAtt[f.id];
                else el.value = prevAtt[f.id];
              });
              CT.toast("Copied from your last shift.", "info");
            }
            if (ev.target.closest("[data-a='clearShiftEntries']")) {
              cfg.shiftEntries.fields.forEach(function (f) {
                var el = bodyEl.querySelector('[name="' + f.id + '"]');
                if (!el) return;
                if (f.type === "checkbox" || f.type === "image") el.checked = false;
                else el.value = "";
              });
            }
          });
        },
        onSubmit: function (v) {
          var r = A.clockOut(uid, { device: opts.device, note: v.note, fields: fieldValues(uid, v), waived: !!v.waived, endBreak: endBreak });
          if (!r.ok) return r.fieldErrors ? r.fieldErrors : r.error || "Couldn't end your shift.";
          showResult(r, "Shift ended. You worked " + CT.hrs(r.minutes, "hm") + " h.");
          if (opts.onDone) opts.onDone(r);
          return true;
        },
      });
    };
    if (C.openBreak(uid)) CT.ask({ title: "You're on a break", message: "Ending your shift also ends your break. Continue?", confirmLabel: "End break and shift" }).then(function (y) { if (y) proceed(true); });
    else proceed(false);
  };

  /* ---------------- breaks ---------------- */
  CT.startBreakFlow = function (uid, o) {
    var opts = o || {};
    if (!C.running(uid)) { CT.err("Clock in before you start a break."); return; }
    var rules = C.breakRulesFor(uid, CT.today()).filter(function (r) { return r.kind === "manual"; });
    if (!CT.plan.has("breaks") || !rules.length) { CT.info("No breaks available", h`<p>There are no manual breaks for you. Your admin can add break rules in Company Policies.</p>`, "sm"); return; }
    if (rules.length === 1) {
      var r1 = A.startBreak(uid, rules[0].id, { device: opts.device });
      if (!r1.ok) { CT.err(r1.error); return; }
      CT.toast(rules[0].name + " break started.");
      return;
    }
    CT.form({
      title: "Start Break",
      size: "sm",
      fields: [{ name: "breakId", label: "Break type", type: "radio", required: true, value: rules[0].id, options: rules.map(function (r) { return { value: r.id, label: r.display || r.name + " (" + r.minutes + " min " + (r.paid ? "paid" : "unpaid") + ")" }; }) }],
      submitLabel: "Start Break",
      onSubmit: function (v) {
        var r = A.startBreak(uid, v.breakId, { device: opts.device });
        if (!r.ok) return r.error;
        CT.toast(r.rule.name + " break started.");
        return true;
      },
    });
  };
  CT.endBreakFlow = function (uid, o) {
    var r = A.endBreak(uid, { device: o && o.device });
    if (!r.ok) { CT.err(r.error); return; }
    CT.toast("Break ended. Welcome back!");
  };

  /* ---------------- switch job ---------------- */
  CT.switchJobFlow = function (uid, o) {
    var opts = o || {};
    var run = C.running(uid);
    if (!run) { CT.err("You are not clocked in."); return; }
    var options = CT.jobOptions(uid, opts.device || CT.deviceOf());
    var shiftOnly = CT.plan.has("limitations") && CT.cfgOf(uid).limitations.shiftOnly;
    CT.form({
      title: shiftOnly ? "Switch Shift" : "Switch Job",
      size: "sm",
      intro: "You're on " + CT.jobName(run.jobId, run.subJobId) + ". Switching ends this entry and starts a new one right away.",
      fields: [{ name: "jobKey", label: CT.S().company.resourceLabelSingular, type: "select", required: true, options: [{ value: "", label: "Select\u2026" }].concat(options), value: "" }].concat(fieldDefs(uid)),
      submitLabel: "Switch",
      onSubmit: function (v) {
        var j = CT.splitJobKey(v.jobKey);
        var r = A.switchJob(uid, { jobId: j.jobId, subJobId: j.subJobId, fields: fieldValues(uid, v), device: opts.device });
        if (!r.ok) return r.fieldErrors ? r.fieldErrors : r.error;
        CT.toast("Switched to " + CT.jobName(j.jobId, j.subJobId) + ".");
        return true;
      },
    });
  };

  /* ---------------- shared event handlers (mobile, employee web, kiosk) ---------------- */
  function uidOf(el) { return el.getAttribute("data-uid") || CT.meId(); }
  CT.on("startShift", function (el) { CT.startShiftFlow(uidOf(el), { shiftId: el.getAttribute("data-shift") || null }); });
  CT.on("endShift", function (el) { CT.endShiftFlow(uidOf(el)); });
  CT.on("startBreak", function (el) { CT.startBreakFlow(uidOf(el)); });
  CT.on("endBreak", function (el) { CT.endBreakFlow(uidOf(el)); });
  CT.on("switchJob", function (el) { CT.switchJobFlow(uidOf(el)); });
  CT.on("geoRefresh", function () {
    var f = TS.geo.current();
    CT.toast(f.lat == null ? "Still can't find your location. Check the app's location permission." : "Location updated: " + f.name.split(",")[0] + ".");
    CT.scheduleRender();
  });
  CT.on("runNote", function (el) {
    var uid = uidOf(el);
    var run = C.running(uid);
    if (!run) return;
    CT.form({ title: "Shift note", size: "sm", fields: [{ name: "note", label: "Note", type: "textarea", rows: 3, value: run.employeeNote, maxlength: 250 }], onSubmit: function (v) {
      CT.mut(function (S) { var e = S.entries.filter(function (x) { return x.id === run.id; })[0]; e.employeeNote = v.note; }, { silent: false });
      CT.toast("Note saved.");
      return true;
    } });
  });
  CT.on("runPhoto", function (el) {
    var uid = uidOf(el);
    var run = C.running(uid);
    if (!run) return;
    CT.camera({ user: CT.user(uid), title: "Attach a photo to your shift", onCapture: function (shot) {
      CT.mut(function (S) { var e = S.entries.filter(function (x) { return x.id === run.id; })[0]; e.att = Object.assign({}, e.att || {}, { photo_note: shot }); });
      CT.toast("Photo attached to your shift.");
    } });
  });
})();
