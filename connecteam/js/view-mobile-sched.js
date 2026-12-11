/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: mobile Schedule (my shifts, open shifts, swap/offer/drop, availability) and Time Off.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var A = CT.act;
  var M = CT.mobile;

  function myScheduler(uid) {
    return CT.S().schedulers.filter(function (s) { return !s.archived && C.schedUsers(s.id).some(function (u) { return u.id === uid; }); })[0] || null;
  }
  CT.mySchedulers = function (uid) { return CT.S().schedulers.filter(function (s) { return !s.archived && C.schedUsers(s.id).some(function (u) { return u.id === uid; }); }); };

  M.schedule = function () {
    var me = CT.me();
    var sc = myScheduler(me.id);
    var tab = CT.V.mSchedTab || "mine";
    var tabs = [["mine", "My shifts"], ["open", "Open"], ["req", "Requests"], ["avail", "Availability"]];
    var S = CT.S();
    var incoming = S.replacements.filter(function (r) { return r.toUserId === me.id && r.status === "pending_peer"; }).length;
    var head = M.head("Schedule", { right: sc ? h`<span class="ct-m-clockname">${sc.name}</span>` : "" });
    var seg = h`<div class="ct-m-seg ct-m-seg4" role="tablist">${tabs.map(function (t) { return h`<button type="button" role="tab" class="${tab === t[0] ? "is-active" : ""}" aria-selected="${tab === t[0]}" data-a="mSchedTab" data-tab="${t[0]}">${t[1]}${t[0] === "req" && incoming ? h` <span class="ct-m-badge is-inline">${incoming}</span>` : ""}</button>`; })}</div>`;
    if (!sc) return h`${head}<div class="ct-m-pad">${CT.empty("calendar", "No schedule yet", "You haven't been added to a schedule.")}</div>`;
    var body = tab === "mine" ? mine(me, sc) : tab === "open" ? open(me, sc) : tab === "req" ? requests(me) : avail(me);
    return h`${head}<div class="ct-m-pad">${seg}${body}</div>`;
  };
  CT.on("mSchedTab", function (el) { CT.V.mSchedTab = el.getAttribute("data-tab"); CT.scheduleRender(); });

  function weekStart() { return CT.V.mWeek || D.weekStart(CT.today(), 1); }
  function mine(me, sc) {
    var wk = weekStart();
    var days = D.range(wk, D.addDays(wk, 6));
    var S = CT.S();
    var run = C.running(me.id);
    var any = false;
    var cards = days.map(function (date) {
      var shifts = C.schedFor(me.id, date, true).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
      var to = C.timeOffOn(me.id, date);
      var hol = CT.holidayOn(date);
      if (!shifts.length && !to.approved.length && !hol) return h`<div class="ct-m-dayrow is-empty ${date === CT.today() ? "is-today" : ""}"><span class="ct-m-dayn"><b>${D.fmt(date, "ddd")}</b>${D.fmt(date, "D")}</span><span class="ct-m-muted">Nothing scheduled</span></div>`;
      any = true;
      return h`<div class="ct-m-dayrow ${date === CT.today() ? "is-today" : ""}"><span class="ct-m-dayn"><b>${D.fmt(date, "ddd")}</b>${D.fmt(date, "D")}</span><div class="ct-m-dayc">${hol ? h`<div class="ct-m-chip is-gray">${hol}</div>` : ""}${to.approved.map(function (t) { return h`<div class="ct-m-chip is-green">${t.policy ? t.policy.name : "Time off"}</div>`; })}${shifts.map(function (s) {
        var conf = s.confirm[me.id];
        var pend = S.replacements.filter(function (r) { return r.shiftId === s.id && r.fromUserId === me.id && (r.status === "pending_peer" || r.status === "pending_admin"); })[0];
        var others = sc.settings.usersSeeAll ? s.userIds.filter(function (u) { return u !== me.id; }).map(CT.firstName) : [];
        var past = C.shiftEnd(s) < CT.now();
        return h`<article class="ct-m-shift" data-testid="m-shift" data-sid="${s.id}"><span class="ct-m-bar" style="background:${s.color}"></span><div class="ct-m-shift-b"><strong>${s.title || "Shift"}</strong><span>${D.fmtTime(s.date + "T" + s.start)} \u2013 ${D.fmtTime(C.shiftEnd(s))} \u00b7 ${CT.hrs(C.shiftLen(s), "hm")} h</span>${s.jobId ? h`<small>${CT.jobName(s.jobId, s.subJobId)}</small>` : ""}${s.location ? h`<small>${CT.i("pin", 11)} ${s.location}</small>` : ""}${s.note ? h`<small class="ct-m-note">${s.note}</small>` : ""}${others.length ? h`<small>With ${others.join(", ")}</small>` : ""}
          <div class="ct-m-shift-s">${conf === "confirmed" ? h`<span class="ct-pill ct-pill-green">Confirmed</span>` : conf === "rejected" ? h`<span class="ct-pill ct-pill-red">Rejected</span>` : h`<span class="ct-pill ct-pill-amber">Needs confirmation</span>`}${pend ? h`<span class="ct-pill ct-pill-blue">${pend.kind === "swap" ? "Swap" : pend.kind === "offer" ? "Offer" : "Drop"} pending</span>` : ""}</div>
          ${past ? "" : h`<div class="ct-m-shift-a">${conf !== "confirmed" ? h`<button type="button" class="ct-m-chipbtn is-primary" data-a="mConfirmShift" data-sid="${s.id}" data-state="confirmed">Confirm</button>` : ""}${conf !== "rejected" && !pend ? h`<button type="button" class="ct-m-chipbtn" data-a="mConfirmShift" data-sid="${s.id}" data-state="rejected">Reject</button>` : ""}${!pend && sc.settings.swap ? h`<button type="button" class="ct-m-chipbtn" data-a="mReplace" data-kind="swap" data-sid="${s.id}">Swap</button>` : ""}${!pend && sc.settings.offer ? h`<button type="button" class="ct-m-chipbtn" data-a="mReplace" data-kind="offer" data-sid="${s.id}">Offer</button><button type="button" class="ct-m-chipbtn" data-a="mReplace" data-kind="drop" data-sid="${s.id}">Drop</button>` : ""}${s.date === CT.today() && !run ? h`<button type="button" class="ct-m-chipbtn is-primary" data-a="startShift" data-shift="${s.id}">Start</button>` : ""}</div>`}</div></article>`;
      })}</div></div>`;
    });
    return h`<div class="ct-m-period"><button type="button" class="ct-ib" data-a="mWeek" data-dir="-1" aria-label="Previous week">${CT.i("chevL", 18)}</button><div><strong data-testid="m-week-label">${D.fmt(wk, "MMM D")} \u2013 ${D.fmt(D.addDays(wk, 6), "MMM D")}</strong><small>${wk === D.weekStart(CT.today(), 1) ? "This week" : "Week"}</small></div><button type="button" class="ct-ib" data-a="mWeek" data-dir="1" aria-label="Next week">${CT.i("chevR", 18)}</button></div>${cards}${any ? "" : h`<p class="ct-m-muted ct-m-center">No shifts published for this week.</p>`}`;
  }
  CT.on("mWeek", function (el) { CT.V.mWeek = D.addDays(weekStart(), 7 * +el.getAttribute("data-dir")); CT.scheduleRender(); });
  CT.on("mConfirmShift", function (el) {
    var sid = el.getAttribute("data-sid");
    var state = el.getAttribute("data-state");
    if (state === "confirmed") { var r = A.confirmShift(sid, CT.meId(), "confirmed"); if (!r.ok) CT.err(r.error); else CT.toast("Shift confirmed."); return; }
    CT.form({ title: "Reject shift", size: "sm", fields: [{ name: "note", label: "Why can't you make it?", type: "textarea", rows: 3, required: true, maxlength: 250 }], submitLabel: "Reject shift", danger: true, onSubmit: function (v) {
      var r = A.confirmShift(sid, CT.meId(), "rejected", v.note);
      if (!r.ok) return r.error;
      CT.toast("Shift rejected. Your manager was notified.");
      return true;
    } });
  });
  CT.on("mReplace", function (el) {
    var me = CT.meId();
    var s = CT.shift(el.getAttribute("data-sid"));
    var kind = el.getAttribute("data-kind");
    var sc = CT.scheduler(s.schedulerId);
    var mates = C.schedUsers(sc.id).filter(function (u) { return u.id !== me; });
    var fields = [];
    if (kind !== "drop") fields.push({ name: "toUserId", label: kind === "swap" ? "Swap with" : "Offer to", type: "select", required: true, options: [{ value: "", label: "Choose a teammate\u2026" }].concat(mates.map(function (u) { return { value: u.id, label: u.name }; })) });
    if (kind === "swap") {
      var theirs = {};
      mates.forEach(function (u) { C.userShifts(u.id, CT.today(), D.addDays(CT.today(), 28)).filter(function (x) { return x.status === "published" && x.id !== s.id; }).forEach(function (x) { (theirs[u.id] = theirs[u.id] || []).push(x); }); });
      var opts = [{ value: "", label: "Choose their shift\u2026" }];
      Object.keys(theirs).forEach(function (u) { theirs[u].forEach(function (x) { opts.push({ value: x.id + "|" + u, label: CT.firstName(u) + ": " + D.fmt(x.date, "ddd MMM D") + " " + D.fmtTime(x.date + "T" + x.start) + "\u2013" + D.fmtTime(C.shiftEnd(x)) }); }); });
      fields.push({ name: "swapKey", label: "Their shift to take", type: "select", required: true, options: opts });
    }
    fields.push({ name: "note", label: "Note (optional)", type: "textarea", rows: 2, maxlength: 250 });
    CT.form({
      title: kind === "swap" ? "Swap shift" : kind === "offer" ? "Offer shift" : "Drop shift",
      size: "sm",
      intro: (s.title || "Shift") + " on " + D.fmt(s.date, "ddd MMM D") + ", " + D.fmtTime(s.date + "T" + s.start) + " to " + D.fmtTime(C.shiftEnd(s)) + (kind === "drop" ? ". Your manager will find a replacement." : "."),
      fields: fields,
      submitLabel: "Send request",
      onSubmit: function (v) {
        var swap = v.swapKey ? v.swapKey.split("|") : [];
        var toUser = kind === "swap" ? swap[1] : v.toUserId;
        if (kind === "swap" && v.toUserId && swap[1] && v.toUserId !== swap[1]) return { swapKey: "Pick one of " + CT.firstName(v.toUserId) + "'s shifts." };
        var r = A.requestReplacement({ kind: kind, shiftId: s.id, fromUserId: me, toUserId: toUser || null, swapShiftId: swap[0] || null, note: v.note });
        if (!r.ok) return r.fieldErrors || (r.field ? (function () { var o = {}; o[r.field === "swapShiftId" ? "swapKey" : r.field] = r.error; return o; })() : r.error);
        CT.toast("Request sent.");
        return true;
      },
    });
  });

  function open(me, sc) {
    var S = CT.S();
    var list = S.shifts.filter(function (s) { return s.schedulerId === sc.id && s.status === "published" && s.openSpots > 0 && s.date >= CT.today(); }).sort(function (a, b) { return (a.date + a.start) < (b.date + b.start) ? -1 : 1; });
    if (!list.length) return CT.empty("calendar", "No open shifts", "When your manager posts shifts anyone can take, they show up here.");
    return h`<div data-testid="m-open">${list.map(function (s) {
      var mineClaim = s.claims.filter(function (c) { return c.userId === me.id && c.status === "pending"; })[0];
      return h`<article class="ct-m-card ct-m-open" data-testid="m-open-shift"><div class="ct-m-reqh"><strong>${s.title || "Open shift"}</strong><span class="ct-pill ct-pill-blue">${CT.plural(s.openSpots, "spot")}</span></div><p>${D.fmt(s.date, "ddd, MMM D")} \u00b7 ${D.fmtTime(s.date + "T" + s.start)} \u2013 ${D.fmtTime(C.shiftEnd(s))}</p>${s.jobId ? h`<small class="ct-m-muted">${CT.jobName(s.jobId, s.subJobId)}</small>` : ""}${s.note ? h`<small class="ct-m-note">${s.note}</small>` : ""}${mineClaim ? h`<span class="ct-pill ct-pill-amber">Waiting for approval</span>` : h`<button type="button" class="ct-m-chipbtn is-primary" data-a="mClaim" data-sid="${s.id}">Claim shift</button>`}</article>`;
    })}</div>`;
  }
  CT.on("mClaim", function (el) {
    var r = A.claimShift(el.getAttribute("data-sid"), CT.meId());
    if (!r.ok) { CT.err(r.error); return; }
    CT.toast(r.pending ? "Request sent. Your manager will approve it." : "The shift is yours!");
  });

  function requests(me) {
    var S = CT.S();
    var inc = S.replacements.filter(function (r) { return r.toUserId === me.id && r.status === "pending_peer"; });
    var out = S.replacements.filter(function (r) { return r.fromUserId === me.id; });
    var line = function (r) { var s = CT.shift(r.shiftId); return s ? D.fmt(s.date, "ddd MMM D") + " \u00b7 " + D.fmtTime(s.date + "T" + s.start) + "\u2013" + D.fmtTime(C.shiftEnd(s)) : ""; };
    return h`<div data-testid="m-repl">${inc.length ? h`<h3 class="ct-m-h3">Waiting for you</h3>${inc.map(function (r) {
      return h`<article class="ct-m-card"><strong>${CT.userName(r.fromUserId)} ${r.kind === "swap" ? "wants to swap shifts" : "offered you a shift"}</strong><p>${line(r)}${r.swapShiftId ? h`<br>for your shift ${(function () { var o = CT.shift(r.swapShiftId); return o ? D.fmt(o.date, "ddd MMM D") + " " + D.fmtTime(o.date + "T" + o.start) : ""; })()}` : ""}</p>${r.note ? h`<small class="ct-m-note">${r.note}</small>` : ""}<div class="ct-m-btnrow"><button type="button" class="ct-m-chipbtn is-primary" data-a="mRespond" data-id="${r.id}" data-accept="1">Accept</button><button type="button" class="ct-m-chipbtn" data-a="mRespond" data-id="${r.id}" data-accept="0">Decline</button></div></article>`;
    })}` : ""}
      <h3 class="ct-m-h3">My requests</h3>${out.length ? out.map(function (r) {
        return h`<article class="ct-m-card"><div class="ct-m-reqh"><strong>${r.kind === "swap" ? "Swap" : r.kind === "offer" ? "Offer" : "Drop"}</strong><span class="ct-pill ${r.status === "approved" ? "ct-pill-green" : r.status.indexOf("declined") === 0 ? "ct-pill-red" : r.status.indexOf("pending") === 0 ? "ct-pill-amber" : ""}">${r.status === "pending_peer" ? "Waiting for " + CT.firstName(r.toUserId) : r.status === "pending_admin" ? "Waiting for manager" : r.status === "declined_peer" ? "Declined by " + CT.firstName(r.toUserId) : r.status.charAt(0).toUpperCase() + r.status.slice(1)}</span></div><p>${line(r)}</p>${r.reason ? h`<small class="ct-m-reason">Reason: ${r.reason}</small>` : ""}${r.status.indexOf("pending") === 0 ? h`<button type="button" class="ct-m-chipbtn" data-a="mCancelRepl" data-id="${r.id}">Cancel request</button>` : ""}</article>`;
      }) : h`<p class="ct-m-muted">No swap, offer or drop requests.</p>`}</div>`;
  }
  CT.on("mRespond", function (el) {
    var id = el.getAttribute("data-id");
    var accept = el.getAttribute("data-accept") === "1";
    var go = function (reason) {
      var r = A.respondReplacement(id, accept, CT.meId(), reason);
      if (!r.ok) { CT.err(r.error); return true; }
      CT.toast(accept ? (r.pendingAdmin ? "Accepted. Waiting for manager approval." : "Done. The shift is yours.") : "Request declined.");
      return true;
    };
    if (accept) go();
    else CT.form({ title: "Decline request", size: "sm", fields: [{ name: "reason", label: "Reason (optional)", type: "textarea", rows: 2 }], submitLabel: "Decline", danger: true, onSubmit: function (v) { return go(v.reason); } });
  });

  function avail(me) {
    var S = CT.S();
    var mine = S.availability.filter(function (a) { return a.userId === me.id; });
    var sc = myScheduler(me.id);
    var st = sc.settings;
    return h`<div data-testid="m-avail"><div class="ct-m-btnrow">${st.availUnavail ? h`<button type="button" class="ct-m-chipbtn is-primary" data-a="mAddAvail" data-kind="unavailable">${CT.i("plus", 14)} Add unavailability</button>` : ""}${st.availPrefer ? h`<button type="button" class="ct-m-chipbtn" data-a="mAddAvail" data-kind="prefer">${CT.i("plus", 14)} Add preferred hours</button>` : ""}</div>
      ${mine.length ? mine.map(function (a) {
        return h`<article class="ct-m-card ct-m-av"><div class="ct-m-reqh"><strong>${a.kind === "unavailable" ? "Unavailable" : "Prefer to work"}</strong><button type="button" class="ct-ib" data-a="mDelAvail" data-id="${a.id}" aria-label="Remove">${CT.i("trash", 15)}</button></div><p>${a.repeat ? "Every " + CT.K.WEEKDAYS[a.dow] : D.fmt(a.date, "ddd, MMM D")} \u00b7 ${a.allDay ? "All day" : D.fmtTime("2000-01-01T" + a.from) + " \u2013 " + D.fmtTime("2000-01-01T" + a.to)}</p>${a.note ? h`<small class="ct-m-muted">${a.note}</small>` : ""}</article>`;
      }) : CT.empty("calendar", "No availability set", "Tell your manager when you can't work.")}</div>`;
  }
  CT.availForm = function (uid, kind, onDone) {
    CT.form({
      title: kind === "prefer" ? "Preferred hours" : "Add unavailability",
      size: "sm",
      fields: [
        { name: "repeat", label: "Repeats every week", type: "toggle", value: false },
        { name: "date", label: "Date", type: "date", min: CT.today(), value: CT.today(), show: function (v) { return !v.repeat; } },
        { name: "dow", label: "Weekday", type: "select", options: CT.K.WEEKDAYS.map(function (n, i) { return { value: String(i), label: n }; }), value: "1", show: function (v) { return !!v.repeat; } },
        { name: "allDay", label: "All day", type: "toggle", value: true },
        { name: "from", label: "From", type: "time", value: "09:00", half: true, show: function (v) { return !v.allDay; } },
        { name: "to", label: "To", type: "time", value: "17:00", half: true, show: function (v) { return !v.allDay; } },
        { name: "note", label: "Note (optional)", maxlength: 120 },
      ],
      onSubmit: function (v) {
        var r = A.addAvailability({ userId: uid, kind: kind, repeat: !!v.repeat, date: v.repeat ? null : v.date, dow: v.repeat ? v.dow : null, allDay: !!v.allDay, from: v.allDay ? "" : v.from, to: v.allDay ? "" : v.to, note: v.note });
        if (!r.ok) return r.fieldErrors || r.error;
        CT.toast("Availability saved.");
        if (onDone) onDone();
        return true;
      },
    });
  };
  CT.on("mAddAvail", function (el) { CT.availForm(CT.meId(), el.getAttribute("data-kind")); });
  CT.on("mDelAvail", function (el) { var r = A.deleteAvailability(el.getAttribute("data-id"), CT.meId()); if (!r.ok) CT.err(r.error); else CT.toast("Removed."); });

  /* ---------------- Time Off ---------------- */
  CT.timeOffRequestForm = function (o) {
    var uid = o.uid;
    var actor = CT.meId();
    var admin = actor !== uid;
    var pols = C.policiesFor(uid);
    if (!pols.length) { CT.info("No time off policies", h`<p>${CT.userName(uid)} isn't assigned to any time off policy yet.</p>`, "sm"); return; }
    var hint = function (v) {
      var pol = CT.policy(v.policyId);
      if (!pol) return "";
      var b = C.toBalance(uid, pol.id, v.from || CT.today());
      var amt = v.from && v.to && v.to >= v.from ? C.toAmount({ userId: uid, policyId: pol.id, from: v.from, to: v.to, allDay: v.allDay !== false, hoursPerDay: +v.hoursPerDay || 8 }, uid) : 0;
      return "This request: " + CT.fmtAmount(amt, pol.unit) + ". Available: " + (b.unlimited ? "Unlimited" : CT.fmtAmount(b.available, pol.unit)) + ".";
    };
    CT.form({
      title: admin ? "Add time off for " + CT.userName(uid) : "Request time off",
      size: "sm",
      cls: "ct-tof",
      intro: o.date ? "" : "",
      fields: [
        { name: "policyId", label: "Type", type: "select", required: true, options: pols.map(function (p) { return { value: p.id, label: p.name + (p.paid ? "" : " (unpaid)") }; }), value: o.policyId || pols[0].id },
        { name: "from", label: "From", type: "date", required: true, value: o.date || D.addDays(CT.today(), 1), half: true },
        { name: "to", label: "To", type: "date", required: true, value: o.date || D.addDays(CT.today(), 1), half: true },
        { name: "allDay", label: "All day", type: "toggle", value: true },
        { name: "hoursPerDay", label: "Hours per day", type: "number", min: 0.5, max: 24, step: 0.5, value: 4, show: function (v) { return !v.allDay; } },
        { name: "note", label: "Note (optional)", type: "textarea", rows: 2, maxlength: 250 },
        { name: "_hint", type: "info", html: "" },
      ],
      onChange: function (v, hd) {
        var el = hd.el.querySelector('[data-field="_hint"]');
        if (el) el.textContent = hint(v);
      },
      onOpen: function (hd, body, read) { var el = body.querySelector('[data-field="_hint"]'); if (el) el.textContent = hint(read()); },
      submitLabel: admin ? "Add time off" : "Send request",
      onSubmit: function (v) {
        var r = A.requestTimeOff({ userId: uid, policyId: v.policyId, from: v.from, to: v.to, allDay: !!v.allDay, hoursPerDay: v.hoursPerDay, note: v.note }, actor);
        if (!r.ok) return r.error || "Couldn't save the request.";
        CT.toast(r.auto ? "Time off added." : "Request sent to your admins.");
        if (o.onDone) o.onDone(r);
        return true;
      },
    });
  };
  M.timeoff = function () {
    var me = CT.me();
    var S = CT.S();
    var today = CT.today();
    var pols = C.policiesFor(me.id);
    var reqs = S.toRequests.filter(function (r) { return r.userId === me.id; }).sort(function (a, b) { return a.from < b.from ? 1 : -1; });
    return h`${M.head("Time Off")}<div class="ct-m-pad" data-testid="m-timeoff">
      <div class="ct-m-balgrid">${pols.map(function (p) {
        var b = C.toBalance(me.id, p.id, today);
        return h`<div class="ct-m-bal" style="--c:${p.color}" data-testid="m-bal"><small>${p.name}</small><strong>${b.unlimited ? "Unlimited" : CT.fmtAmount(b.balance, p.unit)}</strong>${b.unlimited ? h`<small>${CT.fmtAmount(b.used, p.unit)} used</small>` : h`<small>${b.pending ? CT.fmtAmount(b.pending, p.unit) + " pending" : "available"}</small>`}</div>`;
      })}</div>
      <button type="button" class="ct-m-cta" data-a="mRequestTo" data-testid="m-request-to">${CT.i("plus", 18)} Request time off</button>
      <h3 class="ct-m-h3">My requests</h3>${reqs.length ? reqs.map(function (r) {
        var pol = CT.policy(r.policyId);
        return h`<article class="ct-m-card ct-m-req" data-testid="m-to-req"><div class="ct-m-reqh"><strong>${pol.name}</strong><span class="ct-pill ${r.status === "approved" ? "ct-pill-green" : r.status === "declined" ? "ct-pill-red" : r.status === "pending" ? "ct-pill-amber" : ""}">${r.status.charAt(0).toUpperCase() + r.status.slice(1)}</span></div><p>${D.fmt(r.from, "ddd, MMM D")}${r.to !== r.from ? " \u2013 " + D.fmt(r.to, "ddd, MMM D") : ""} \u00b7 ${CT.fmtAmount(C.toAmount(r, me.id), pol.unit)}</p>${r.note ? h`<small class="ct-m-muted">${r.note}</small>` : ""}${r.declineReason ? h`<small class="ct-m-reason">Reason: ${r.declineReason}</small>` : ""}${r.status === "pending" ? h`<button type="button" class="ct-m-chipbtn" data-a="mCancelTo" data-id="${r.id}">Cancel request</button>` : ""}</article>`;
      }) : CT.empty("sun", "No time off requests", "Tap Request time off to ask for a day off.")}</div>`;
  };
  CT.on("mRequestTo", function () { CT.timeOffRequestForm({ uid: CT.meId() }); });
})();
