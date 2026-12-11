/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 *
 * Timesheet platform mockups: shared core.
 *
 * Offline, dependency-free helpers used by every mock-up in this folder. Each product
 * (Clockify, Connecteam, ADP, QuickBooks Time, Timesheet 365) keeps its own look, terminology,
 * data extensions and workflow; this file only supplies the plumbing so all five run on the same
 * "Northwind Labs" sample company and the same simulated clock.
 *
 * Everything hangs off `window.TS`:
 *   TS.esc / TS.html / TS.raw       safe HTML templating (escapes interpolations)
 *   TS.d                            civil dates and local date-times (strings, never Date objects in state)
 *   TS.dur                          durations, parsing "1.5", "1h 30m", "1:30", "9a", "21:15"
 *   TS.clock                        simulated clock (review bar can fast-forward)
 *   TS.rng                          seeded PRNG
 *   TS.store                        sessionStorage-backed state container with subscribe/reset
 *   TS.seed                         builds the shared sample company, people, clients, projects, entries
 *   TS.pay                          generic overtime / double-time / seventh-day / rounding engine
 *   TS.geo                          simulated device location and geofence maths
 *   TS.ui                           modal, toast, confirm, popover menu, picker, tabs, avatar, badge, table helpers
 *   TS.charts                       SVG bar, stacked bar, donut, line, hbar
 *   TS.csv / TS.download            export helpers
 *   TS.live                         1-second ticker for running timers
 *   TS.route                        tiny hash router
 *   TS.reviewBar                    the non-product bar: persona, surface, clock, device location, reset
 *
 * State is held in sessionStorage per product. Reload keeps it, a new tab starts from the sample,
 * and Reset restores the sample. Add ?now=2026-12-11T09:00 to any URL to pin the simulated clock.
 */
(function (root) {
  "use strict";

  var TS = {};
  root.TS = TS;

  /* ------------------------------------------------------------------ */
  /* Escaping and templating                                             */
  /* ------------------------------------------------------------------ */

  function SafeString(s) {
    this.s = s;
  }
  SafeString.prototype.toString = function () {
    return this.s;
  };

  TS.esc = function (v) {
    if (v == null) return "";
    if (v instanceof SafeString) return v.s;
    return String(v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  /** Mark a string as trusted HTML. */
  TS.raw = function (s) {
    return new SafeString(s == null ? "" : String(s));
  };

  /**
   * Tagged template: html`<b>${userText}</b>`. Interpolated strings are escaped, arrays are joined
   * (each element escaped unless it came from TS.raw / nested html``). Returns a SafeString.
   */
  TS.html = function (strings) {
    var out = strings[0];
    for (var i = 1; i < arguments.length; i++) {
      var v = arguments[i];
      if (Array.isArray(v)) {
        var joined = "";
        for (var j = 0; j < v.length; j++) joined += TS.esc(v[j]);
        out += joined;
      } else if (v === false || v == null) {
        out += "";
      } else {
        out += TS.esc(v);
      }
      out += strings[i];
    }
    return new SafeString(out);
  };

  TS.$ = function (sel, ctx) {
    return (ctx || document).querySelector(sel);
  };
  TS.$$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  };

  /** Event delegation: TS.on(root, "click", "[data-action]", (e, el) => ...). */
  TS.on = function (rootEl, type, selector, handler) {
    rootEl.addEventListener(type, function (e) {
      var t = e.target;
      if (!(t instanceof Element)) return;
      var el = t.closest(selector);
      if (el && rootEl.contains(el)) handler(e, el);
    });
  };

  var uidN = 0;
  TS.uid = function (prefix) {
    uidN += 1;
    return (prefix || "id") + "_" + Date.now().toString(36) + uidN.toString(36) + Math.random().toString(36).slice(2, 5);
  };

  TS.clone = function (o) {
    return JSON.parse(JSON.stringify(o));
  };

  TS.groupBy = function (arr, keyFn) {
    var m = {};
    arr.forEach(function (x) {
      var k = keyFn(x);
      (m[k] = m[k] || []).push(x);
    });
    return m;
  };
  TS.sum = function (arr, fn) {
    var t = 0;
    for (var i = 0; i < arr.length; i++) t += fn ? fn(arr[i]) : arr[i];
    return t;
  };
  TS.uniq = function (arr) {
    return arr.filter(function (v, i) {
      return arr.indexOf(v) === i;
    });
  };
  TS.sortBy = function (arr, fn, dir) {
    var d = dir === "desc" ? -1 : 1;
    return arr.slice().sort(function (a, b) {
      var x = fn(a);
      var y = fn(b);
      return x < y ? -d : x > y ? d : 0;
    });
  };
  TS.byId = function (arr, id) {
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  };

  /* ------------------------------------------------------------------ */
  /* Seeded PRNG                                                         */
  /* ------------------------------------------------------------------ */

  TS.rng = function (seed) {
    var a = seed >>> 0 || 1;
    var f = function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = function (lo, hi) {
      return lo + Math.floor(f() * (hi - lo + 1));
    };
    f.pick = function (arr) {
      return arr[Math.floor(f() * arr.length)];
    };
    f.chance = function (p) {
      return f() < p;
    };
    return f;
  };

  /* ------------------------------------------------------------------ */
  /* Dates                                                               */
  /* Civil date: "YYYY-MM-DD". Local date-time: "YYYY-MM-DDTHH:MM[:SS]". */
  /* No time zone: the whole mock-up runs in company-local time.          */
  /* ------------------------------------------------------------------ */

  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function p2(n) {
    return n < 10 ? "0" + n : "" + n;
  }

  var D = (TS.d = {});
  D.MONTHS = MONTHS;
  D.DAYS = DAYS;

  /** Parse "YYYY-MM-DD" or "YYYY-MM-DDTHH:MM[:SS]" into components. */
  D.parts = function (s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(s || "");
    if (!m) return null;
    return { y: +m[1], mo: +m[2], d: +m[3], h: m[4] ? +m[4] : 0, mi: m[5] ? +m[5] : 0, s: m[6] ? +m[6] : 0 };
  };
  /** Local Date object for a date or date-time string. */
  D.toDate = function (s) {
    var p = D.parts(s);
    return new Date(p.y, p.mo - 1, p.d, p.h, p.mi, p.s);
  };
  D.iso = function (date) {
    return date.getFullYear() + "-" + p2(date.getMonth() + 1) + "-" + p2(date.getDate());
  };
  D.isoDT = function (date, withSeconds) {
    return D.iso(date) + "T" + p2(date.getHours()) + ":" + p2(date.getMinutes()) + (withSeconds ? ":" + p2(date.getSeconds()) : "");
  };
  D.date = function (dt) {
    return (dt || "").slice(0, 10);
  };
  D.time = function (dt) {
    return (dt || "").slice(11, 16);
  };
  D.combine = function (date, hhmm) {
    return date + "T" + hhmm;
  };
  D.addDays = function (s, n) {
    var p = D.parts(s);
    var dt = new Date(Date.UTC(p.y, p.mo - 1, p.d + n));
    return dt.getUTCFullYear() + "-" + p2(dt.getUTCMonth() + 1) + "-" + p2(dt.getUTCDate());
  };
  D.addMonths = function (s, n) {
    var p = D.parts(s);
    var dt = new Date(Date.UTC(p.y, p.mo - 1 + n, 1));
    var last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
    return dt.getUTCFullYear() + "-" + p2(dt.getUTCMonth() + 1) + "-" + p2(Math.min(p.d, last));
  };
  /** Day of week 0 (Sunday) to 6. */
  D.dow = function (s) {
    var p = D.parts(s);
    return new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay();
  };
  /** First day of the week containing s. weekStart 0 = Sunday, 1 = Monday. */
  D.weekStart = function (s, weekStart) {
    var ws = weekStart == null ? 1 : weekStart;
    var diff = (D.dow(s) - ws + 7) % 7;
    return D.addDays(D.date(s), -diff);
  };
  D.weekEnd = function (s, weekStart) {
    return D.addDays(D.weekStart(s, weekStart), 6);
  };
  D.monthStart = function (s) {
    return s.slice(0, 8) + "01";
  };
  D.monthEnd = function (s) {
    return D.addDays(D.addMonths(D.monthStart(s), 1), -1);
  };
  /** Inclusive list of dates from a to b. */
  D.range = function (a, b) {
    var out = [];
    var cur = a;
    var guard = 0;
    while (cur <= b && guard++ < 4000) {
      out.push(cur);
      cur = D.addDays(cur, 1);
    }
    return out;
  };
  D.diffDays = function (a, b) {
    var pa = D.parts(a);
    var pb = D.parts(b);
    return Math.round((Date.UTC(pb.y, pb.mo - 1, pb.d) - Date.UTC(pa.y, pa.mo - 1, pa.d)) / 86400000);
  };
  /** Whole minutes between two date-times (a to b), DST-safe. */
  D.diffMin = function (a, b) {
    var pa = D.parts(a);
    var pb = D.parts(b);
    var ta = Date.UTC(pa.y, pa.mo - 1, pa.d, pa.h, pa.mi, pa.s);
    var tb = Date.UTC(pb.y, pb.mo - 1, pb.d, pb.h, pb.mi, pb.s);
    return Math.round((tb - ta) / 60000);
  };
  D.diffSec = function (a, b) {
    var pa = D.parts(a);
    var pb = D.parts(b);
    return Math.round((Date.UTC(pb.y, pb.mo - 1, pb.d, pb.h, pb.mi, pb.s) - Date.UTC(pa.y, pa.mo - 1, pa.d, pa.h, pa.mi, pa.s)) / 1000);
  };
  D.addMin = function (dt, n) {
    var p = D.parts(dt);
    var t = new Date(Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi + n, p.s));
    return (
      t.getUTCFullYear() + "-" + p2(t.getUTCMonth() + 1) + "-" + p2(t.getUTCDate()) + "T" + p2(t.getUTCHours()) + ":" + p2(t.getUTCMinutes())
    );
  };
  /** Minutes since midnight of an "HH:MM" string. */
  D.hm = function (hhmm) {
    var m = /^(\d{1,2}):(\d{2})/.exec(hhmm || "");
    return m ? +m[1] * 60 + +m[2] : 0;
  };
  D.fromMin = function (min) {
    var m = ((min % 1440) + 1440) % 1440;
    return p2(Math.floor(m / 60)) + ":" + p2(m % 60);
  };
  D.isWeekend = function (s) {
    var w = D.dow(s);
    return w === 0 || w === 6;
  };
  D.dayName = function (s, short) {
    var n = DAYS[D.dow(s)];
    return short ? n.slice(0, 3) : n;
  };
  D.monthName = function (s, short) {
    var n = MONTHS[D.parts(s).mo - 1];
    return short ? n.slice(0, 3) : n;
  };

  /**
   * Format a date or date-time. Tokens: YYYY YY MMMM MMM MM M DD D dddd ddd HH H hh h mm ss A a.
   * Wrap literal text in square brackets: "[at] h:mm a".
   */
  D.fmt = function (s, pattern) {
    if (!s) return "";
    var p = D.parts(s);
    if (!p) return String(s);
    var dow = D.dow(s);
    var h12 = p.h % 12 === 0 ? 12 : p.h % 12;
    var map = {
      YYYY: "" + p.y,
      YY: ("" + p.y).slice(2),
      MMMM: MONTHS[p.mo - 1],
      MMM: MONTHS[p.mo - 1].slice(0, 3),
      MM: p2(p.mo),
      M: "" + p.mo,
      DD: p2(p.d),
      D: "" + p.d,
      dddd: DAYS[dow],
      ddd: DAYS[dow].slice(0, 3),
      HH: p2(p.h),
      H: "" + p.h,
      hh: p2(h12),
      h: "" + h12,
      mm: p2(p.mi),
      ss: p2(p.s),
      A: p.h < 12 ? "AM" : "PM",
      a: p.h < 12 ? "am" : "pm",
    };
    return (pattern || "YYYY-MM-DD").replace(/\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DD|D|dddd|ddd|HH|H|hh|h|mm|ss|A|a/g, function (tok, lit) {
      return lit != null ? lit : map[tok];
    });
  };
  /** "9:30 am" style time from "HH:MM" or a date-time. */
  D.fmtTime = function (v, use24) {
    if (!v) return "";
    var t = v.length > 5 ? v.slice(11, 16) : v;
    var m = D.hm(t);
    var h = Math.floor(m / 60);
    var mi = m % 60;
    if (use24) return p2(h) + ":" + p2(mi);
    return (h % 12 === 0 ? 12 : h % 12) + ":" + p2(mi) + " " + (h < 12 ? "AM" : "PM");
  };

  /* ------------------------------------------------------------------ */
  /* Durations and parsing                                               */
  /* ------------------------------------------------------------------ */

  var DUR = (TS.dur = {});
  /** 450 -> "7:30" */
  DUR.hm = function (min, opts) {
    var neg = min < 0;
    var m = Math.round(Math.abs(min));
    var s = Math.floor(m / 60) + ":" + p2(m % 60);
    if (opts && opts.pad) s = p2(Math.floor(m / 60)) + ":" + p2(m % 60);
    return (neg ? "-" : "") + s;
  };
  /** 450 -> "7.50" */
  DUR.dec = function (min, places) {
    return (min / 60).toFixed(places == null ? 2 : places);
  };
  /** 450 -> "7h 30m" */
  DUR.long = function (min) {
    var m = Math.round(Math.abs(min));
    var h = Math.floor(m / 60);
    var r = m % 60;
    if (h && r) return h + "h " + r + "m";
    if (h) return h + "h";
    return r + "m";
  };
  /** 27015 seconds -> "7:30:15" */
  DUR.hms = function (sec) {
    var s = Math.max(0, Math.round(sec));
    return Math.floor(s / 3600) + ":" + p2(Math.floor((s % 3600) / 60)) + ":" + p2(s % 60);
  };
  /**
   * Parse a human duration to minutes. Accepts "1.5", "1,5", "1:30", "1h30", "1h 30m", "90m", "90 min", "2h", ".5".
   * Bare numbers are hours. Returns null when the text is not a duration.
   */
  DUR.parse = function (text, bareUnit) {
    if (text == null) return null;
    var t = String(text).trim().toLowerCase().replace(",", ".");
    if (!t) return null;
    var m;
    if ((m = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(t))) return +m[1] * 60 + +m[2] + (m[3] ? +m[3] / 60 : 0);
    if ((m = /^(?:(\d+(?:\.\d+)?)\s*h(?:ours?|rs?)?)?\s*(?:(\d+(?:\.\d+)?)\s*m(?:in(?:utes?)?)?)?$/.exec(t)) && (m[1] || m[2])) {
      return Math.round((m[1] ? +m[1] * 60 : 0) + (m[2] ? +m[2] : 0));
    }
    if ((m = /^(\d+)\s*h\s*(\d{1,2})$/.exec(t))) return +m[1] * 60 + +m[2];
    if ((m = /^(\d*\.?\d+)$/.exec(t))) return Math.round(+m[1] * (bareUnit === "min" ? 1 : 60));
    return null;
  };
  /**
   * Parse a clock time to "HH:MM" (24 hour). "9", "9a", "930", "9:30 pm", "21:15", "0930", "noon".
   * Returns null when invalid.
   */
  DUR.parseTime = function (text) {
    if (text == null) return null;
    var t = String(text).trim().toLowerCase().replace(/\./g, "");
    if (!t) return null;
    if (t === "noon") return "12:00";
    if (t === "midnight") return "00:00";
    var m = /^(\d{1,2})(?::?(\d{2}))?\s*(a|p|am|pm)?$/.exec(t);
    if (!m) return null;
    var h = +m[1];
    var mi = m[2] ? +m[2] : 0;
    var ap = m[3];
    if (mi > 59) return null;
    if (ap) {
      if (h < 1 || h > 12) return null;
      if (ap[0] === "p" && h < 12) h += 12;
      if (ap[0] === "a" && h === 12) h = 0;
    } else if (h > 24 || (h === 24 && mi > 0)) {
      return null;
    }
    if (h === 24) h = 0;
    return p2(h) + ":" + p2(mi);
  };
  DUR.round = function (min, step, mode) {
    if (!step) return min;
    if (mode === "up") return Math.ceil(min / step) * step;
    if (mode === "down") return Math.floor(min / step) * step;
    return Math.round(min / step) * step;
  };

  TS.money = function (n, cur, opts) {
    var c = cur || "USD";
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: c,
        minimumFractionDigits: opts && opts.noCents ? 0 : 2,
        maximumFractionDigits: opts && opts.noCents ? 0 : 2,
      }).format(n || 0);
    } catch (e) {
      return "$" + (n || 0).toFixed(2);
    }
  };
  TS.num = function (n, places) {
    return Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: places || 0, maximumFractionDigits: places == null ? 2 : places });
  };

  /* ------------------------------------------------------------------ */
  /* Simulated clock                                                     */
  /* ------------------------------------------------------------------ */

  var CLOCK_KEY = "ts.clock.offset";
  var clockOffset = 0;
  var clockListeners = [];
  function loadClock() {
    try {
      var q = new URLSearchParams(root.location ? root.location.search : "");
      var now = q.get("now") || (q.get("today") ? q.get("today") + "T" + D.isoDT(new Date()).slice(11) : null);
      if (now) {
        var target = D.toDate(now.length === 10 ? now + "T09:00" : now).getTime();
        clockOffset = target - Date.now();
        sessionStorage.setItem(CLOCK_KEY, String(clockOffset));
        return;
      }
      var saved = sessionStorage.getItem(CLOCK_KEY);
      if (saved != null) clockOffset = +saved || 0;
    } catch (e) {
      clockOffset = 0;
    }
  }
  TS.clock = {
    /** Date whose local components are the simulated company-local time. */
    now: function () {
      return new Date(Date.now() + clockOffset);
    },
    /** "YYYY-MM-DDTHH:MM:SS" */
    iso: function () {
      return D.isoDT(TS.clock.now(), true);
    },
    /** "YYYY-MM-DDTHH:MM" (minute precision) */
    isoMin: function () {
      return D.isoDT(TS.clock.now());
    },
    today: function () {
      return D.iso(TS.clock.now());
    },
    advance: function (ms) {
      clockOffset += ms;
      try {
        sessionStorage.setItem(CLOCK_KEY, String(clockOffset));
      } catch (e) {
        /* sessionStorage unavailable */
      }
      clockListeners.forEach(function (fn) {
        fn();
      });
    },
    reset: function () {
      clockOffset = 0;
      try {
        sessionStorage.removeItem(CLOCK_KEY);
      } catch (e) {
        /* sessionStorage unavailable */
      }
      clockListeners.forEach(function (fn) {
        fn();
      });
    },
    onChange: function (fn) {
      clockListeners.push(fn);
    },
  };
  TS.today = function () {
    return TS.clock.today();
  };
  loadClock();

  /* ------------------------------------------------------------------ */
  /* Store                                                               */
  /* ------------------------------------------------------------------ */

  /**
   * TS.store.create("clockify", seedFn, {version: 1}) ->
   *   { get(), set(patchOrFn), subscribe(fn), reset(), save() }
   * `set` accepts a patch object or a function(state) that mutates and returns nothing; it saves and notifies.
   * Mutating via get() then calling save() also works.
   */
  TS.store = {
    create: function (name, seedFn, opts) {
      var key = "ts." + name + ".state";
      var version = (opts && opts.version) || 1;
      var subs = [];
      var state = null;
      function load() {
        try {
          var raw = sessionStorage.getItem(key);
          if (raw) {
            var parsed = JSON.parse(raw);
            if (parsed && parsed.__v === version) return parsed;
          }
        } catch (e) {
          /* fall through to seed */
        }
        return null;
      }
      function seed() {
        var s = seedFn(TS.clock.today());
        s.__v = version;
        return s;
      }
      state = load() || seed();
      var api = {
        get: function () {
          return state;
        },
        save: function () {
          try {
            sessionStorage.setItem(key, JSON.stringify(state));
          } catch (e) {
            /* quota or disabled: continue in memory */
          }
        },
        set: function (patch) {
          if (typeof patch === "function") patch(state);
          else Object.keys(patch).forEach(function (k) {
            state[k] = patch[k];
          });
          api.save();
          api.notify();
        },
        notify: function () {
          subs.slice().forEach(function (fn) {
            fn(state);
          });
        },
        subscribe: function (fn) {
          subs.push(fn);
          return function () {
            subs = subs.filter(function (f) {
              return f !== fn;
            });
          };
        },
        reset: function () {
          state = seed();
          api.save();
          api.notify();
        },
      };
      api.save();
      return api;
    },
  };

  /* ------------------------------------------------------------------ */
  /* Live ticker for running timers                                      */
  /* ------------------------------------------------------------------ */

  /**
   * Elements with data-live-since="<date-time>" show elapsed h:mm:ss; add data-live-format="hm" for h:mm
   * or "dec" for decimal hours. Elements with data-live-clock show the simulated wall clock; format with
   * data-live-clock="h:mm:ss A".
   */
  var liveTimer = null;
  TS.live = {
    tick: function (ctx) {
      var c = ctx || document;
      var now = TS.clock.iso();
      TS.$$("[data-live-since]", c).forEach(function (el) {
        var sec = D.diffSec(el.getAttribute("data-live-since"), now);
        var f = el.getAttribute("data-live-format");
        el.textContent = f === "hm" ? DUR.hm(sec / 60) : f === "dec" ? DUR.dec(sec / 60) : DUR.hms(sec);
      });
      TS.$$("[data-live-clock]", c).forEach(function (el) {
        el.textContent = D.fmt(now, el.getAttribute("data-live-clock") || "h:mm:ss A");
      });
    },
    start: function () {
      if (liveTimer) return;
      liveTimer = setInterval(function () {
        TS.live.tick();
      }, 1000);
    },
  };

  /* ------------------------------------------------------------------ */
  /* Routing                                                             */
  /* ------------------------------------------------------------------ */

  /** Hash router: "#/timesheet?week=2026-12-07" -> {path:"/timesheet", query:{week:"..."}, parts:["timesheet"]} */
  TS.route = {
    parse: function () {
      var h = (root.location.hash || "#/").slice(1);
      var qi = h.indexOf("?");
      var path = qi === -1 ? h : h.slice(0, qi);
      var query = {};
      if (qi !== -1) {
        new URLSearchParams(h.slice(qi + 1)).forEach(function (v, k) {
          query[k] = v;
        });
      }
      if (!path) path = "/";
      return { path: path, query: query, parts: path.split("/").filter(Boolean) };
    },
    go: function (path, query) {
      var q = query && Object.keys(query).length ? "?" + new URLSearchParams(query).toString() : "";
      var target = "#" + path + q;
      if (root.location.hash === target) root.dispatchEvent(new HashChangeEvent("hashchange"));
      else root.location.hash = target;
    },
    onChange: function (fn) {
      root.addEventListener("hashchange", fn);
    },
  };

  /* ------------------------------------------------------------------ */
  /* CSV and downloads                                                   */
  /* ------------------------------------------------------------------ */

  TS.csv = function (rows, headers) {
    function cell(v) {
      var s = v == null ? "" : String(v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }
    var lines = [];
    if (headers) lines.push(headers.map(cell).join(","));
    rows.forEach(function (r) {
      lines.push(r.map(cell).join(","));
    });
    return lines.join("\r\n");
  };
  TS.download = function (filename, text, mime) {
    try {
      var blob = new Blob([text], { type: mime || "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 0);
    } catch (e) {
      /* download unavailable */
    }
    TS.lastDownload = { filename: filename, size: text.length, text: text };
  };
  TS.print = function () {
    try {
      root.print();
    } catch (e) {
      /* print unavailable */
    }
  };

  /* ------------------------------------------------------------------ */
  /* Geolocation simulation                                              */
  /* ------------------------------------------------------------------ */

  var GEO_KEY = "ts.geo.choice";
  TS.geo = {
    /** Named places a tester can "stand" in. Lat/lng are fictional. */
    places: [
      { id: "hq", name: "Northwind HQ, 200 Market St, Austin", lat: 30.2672, lng: -97.7431 },
      { id: "acme", name: "Acme Corp site, 88 Industrial Way", lat: 30.3011, lng: -97.7033 },
      { id: "umbrella", name: "Umbrella Health site, 12 Clinic Rd", lat: 30.2244, lng: -97.7702 },
      { id: "home", name: "Home office", lat: 30.3498, lng: -97.7189 },
      { id: "far", name: "Out of town (Dallas)", lat: 32.7767, lng: -96.797 },
      { id: "denied", name: "Location permission denied", lat: null, lng: null },
    ],
    choice: function () {
      try {
        return sessionStorage.getItem(GEO_KEY) || "hq";
      } catch (e) {
        return "hq";
      }
    },
    set: function (id) {
      try {
        sessionStorage.setItem(GEO_KEY, id);
      } catch (e) {
        /* sessionStorage unavailable */
      }
    },
    /** Current simulated fix: {id,name,lat,lng,accuracy,permission:"granted"|"denied"} */
    current: function () {
      var p = TS.byId(TS.geo.places, TS.geo.choice()) || TS.geo.places[0];
      if (p.id === "denied") return { id: p.id, name: p.name, lat: null, lng: null, accuracy: null, permission: "denied" };
      return { id: p.id, name: p.name, lat: p.lat, lng: p.lng, accuracy: 12, permission: "granted" };
    },
    /** Metres between two points. */
    distance: function (lat1, lng1, lat2, lng2) {
      var R = 6371000;
      var rad = Math.PI / 180;
      var dLat = (lat2 - lat1) * rad;
      var dLng = (lng2 - lng1) * rad;
      var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
      return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
    },
    /** Is the current fix inside the circular fence {lat,lng,radius}? */
    inside: function (fence, fix) {
      var f = fix || TS.geo.current();
      if (f.lat == null || !fence) return false;
      return TS.geo.distance(f.lat, f.lng, fence.lat, fence.lng) <= fence.radius;
    },
  };

  /* ------------------------------------------------------------------ */
  /* Holidays (US federal, computed)                                     */
  /* ------------------------------------------------------------------ */

  function nthDow(year, month, dow, n) {
    var first = new Date(Date.UTC(year, month, 1)).getUTCDay();
    var day = 1 + ((dow - first + 7) % 7) + (n - 1) * 7;
    return year + "-" + p2(month + 1) + "-" + p2(day);
  }
  function lastDow(year, month, dow) {
    var last = new Date(Date.UTC(year, month + 1, 0));
    var day = last.getUTCDate() - ((last.getUTCDay() - dow + 7) % 7);
    return year + "-" + p2(month + 1) + "-" + p2(day);
  }
  function observed(date) {
    var w = D.dow(date);
    if (w === 6) return D.addDays(date, -1);
    if (w === 0) return D.addDays(date, 1);
    return date;
  }
  TS.holidays = function (year) {
    return [
      { date: observed(year + "-01-01"), name: "New Year's Day" },
      { date: nthDow(year, 0, 1, 3), name: "Martin Luther King Jr. Day" },
      { date: nthDow(year, 1, 1, 3), name: "Presidents' Day" },
      { date: lastDow(year, 4, 1), name: "Memorial Day" },
      { date: observed(year + "-06-19"), name: "Juneteenth" },
      { date: observed(year + "-07-04"), name: "Independence Day" },
      { date: nthDow(year, 8, 1, 1), name: "Labor Day" },
      { date: nthDow(year, 9, 1, 2), name: "Columbus Day" },
      { date: observed(year + "-11-11"), name: "Veterans Day" },
      { date: nthDow(year, 10, 4, 4), name: "Thanksgiving Day" },
      { date: observed(year + "-12-25"), name: "Christmas Day" },
    ];
  };
  TS.holidayMap = function (fromYear, toYear) {
    var m = {};
    for (var y = fromYear; y <= toYear; y++) TS.holidays(y).forEach(function (h) {
      m[h.date] = h.name;
    });
    return m;
  };

  /* ------------------------------------------------------------------ */
  /* Pay rules engine (overtime, double time, seventh day, rounding)     */
  /* ------------------------------------------------------------------ */

  /**
   * TS.pay.week(days, rules) -> {days:[{date,worked,regular,ot,dt,holiday}], totals:{regular,ot,dt,worked}}
   *   days  : [{date, minutes, holiday?:bool, restDay?:bool}] in order, one workweek (up to 7 days)
   *   rules : { dailyOT:{after:min,mult}|null, dailyDT:{after:min,mult}|null, weeklyOT:{after:min,mult}|null,
   *             seventhDay:bool }
   * Order of precedence follows the common US rule set used by ADP, QuickBooks Time and Connecteam:
   *   1. Seventh consecutive day in the workweek: first 8h at OT, remainder at DT (when enabled).
   *   2. Daily double time beyond dailyDT.after.
   *   3. Daily overtime between dailyOT.after and dailyDT.after.
   *   4. Weekly overtime: regular minutes above weeklyOT.after (never double counted with daily OT).
   * All values are minutes.
   */
  TS.pay = {
    week: function (days, rules) {
      var r = rules || {};
      var out = [];
      var consecutive = 0;
      days.forEach(function (d) {
        consecutive = d.minutes > 0 ? consecutive + 1 : 0;
        var worked = d.minutes;
        var reg = worked;
        var ot = 0;
        var dt = 0;
        if (r.seventhDay && consecutive === 7 && worked > 0) {
          var firstEight = Math.min(worked, 480);
          ot = firstEight;
          dt = worked - firstEight;
          reg = 0;
        } else {
          if (r.dailyDT && reg > r.dailyDT.after) {
            dt = reg - r.dailyDT.after;
            reg = r.dailyDT.after;
          }
          if (r.dailyOT && reg > r.dailyOT.after) {
            ot += reg - r.dailyOT.after;
            reg = r.dailyOT.after;
          }
        }
        out.push({ date: d.date, worked: worked, regular: reg, ot: ot, dt: dt, holiday: !!d.holiday });
      });
      if (r.weeklyOT) {
        var cumulative = 0;
        out.forEach(function (d) {
          // Weekly OT applies to minutes that are still regular once the weekly total passes the threshold.
          var before = cumulative;
          cumulative += d.regular;
          if (cumulative > r.weeklyOT.after) {
            var over = Math.min(d.regular, cumulative - Math.max(before, r.weeklyOT.after));
            d.regular -= over;
            d.ot += over;
          }
        });
      }
      var totals = { regular: 0, ot: 0, dt: 0, worked: 0 };
      out.forEach(function (d) {
        totals.regular += d.regular;
        totals.ot += d.ot;
        totals.dt += d.dt;
        totals.worked += d.worked;
      });
      return { days: out, totals: totals };
    },
    /** Pay value in currency from {regular,ot,dt} minutes. */
    cost: function (totals, rate, mult) {
      var m = mult || { ot: 1.5, dt: 2 };
      return (totals.regular / 60) * rate + (totals.ot / 60) * rate * m.ot + (totals.dt / 60) * rate * m.dt;
    },
    /** Round a punch to the nearest step (minutes), with an optional grace window around the scheduled time. */
    roundPunch: function (hhmm, step, mode, scheduledHHMM, graceMin) {
      var m = D.hm(hhmm);
      if (scheduledHHMM != null && graceMin) {
        var s = D.hm(scheduledHHMM);
        if (Math.abs(m - s) <= graceMin) return D.fromMin(s);
      }
      return D.fromMin(DUR.round(m, step, mode));
    },
  };

  /* ------------------------------------------------------------------ */
  /* Sample company: Northwind Labs                                      */
  /* ------------------------------------------------------------------ */

  var PALETTE = ["#2563eb", "#059669", "#d97706", "#db2777", "#7c3aed", "#0891b2", "#dc2626", "#65a30d", "#ea580c", "#4f46e5", "#0d9488", "#9333ea"];
  TS.palette = PALETTE;

  /**
   * TS.seed.build(todayISO) -> shared base data. Each product clones this into its own state and extends it
   * with product-specific records (rates tables, jobcodes, pay codes, approval status, schedules).
   *
   * Entries are plain objects: {id,userId,start,end|null,projectId,taskId,billable,note,tags[],source,breakMin?}
   * `start`/`end` are local date-times "YYYY-MM-DDTHH:MM". A null `end` is a running timer.
   */
  TS.seed = {
    PEOPLE: [
      { id: "u1", name: "Maya Chen", email: "maya.chen@northwindlabs.test", title: "Chief of Operations", dept: "Operations", location: "hq", role: "owner", managerId: null, payType: "salary", payRate: 62, billRate: 0, hired: "2019-03-04", empNo: "1001", phone: "(512) 555-0101", schedule: "std" },
      { id: "u2", name: "Jordan Hale", email: "jordan.hale@northwindlabs.test", title: "Engineering Manager", dept: "Engineering", location: "hq", role: "manager", managerId: "u1", payType: "salary", payRate: 55, billRate: 165, hired: "2020-06-15", empNo: "1002", phone: "(512) 555-0102", schedule: "std" },
      { id: "u3", name: "Priya Shah", email: "priya.shah@northwindlabs.test", title: "Software Engineer", dept: "Engineering", location: "hq", role: "employee", managerId: "u2", payType: "hourly", payRate: 46, billRate: 135, hired: "2022-01-10", empNo: "1003", phone: "(512) 555-0103", schedule: "std" },
      { id: "u4", name: "Alex Rivera", email: "alex.rivera@northwindlabs.test", title: "Field Technician", dept: "Field Services", location: "acme", role: "employee", managerId: "u5", payType: "hourly", payRate: 32, billRate: 95, hired: "2021-09-20", empNo: "1004", phone: "(512) 555-0104", schedule: "field" },
      { id: "u5", name: "Sam Okafor", email: "sam.okafor@northwindlabs.test", title: "Field Services Lead", dept: "Field Services", location: "hq", role: "manager", managerId: "u1", payType: "salary", payRate: 48, billRate: 120, hired: "2020-02-03", empNo: "1005", phone: "(512) 555-0105", schedule: "field" },
      { id: "u6", name: "Lena Fischer", email: "lena.fischer@northwindlabs.test", title: "Product Designer", dept: "Design", location: "hq", role: "employee", managerId: "u2", payType: "hourly", payRate: 40, billRate: 125, hired: "2022-05-23", empNo: "1006", phone: "(512) 555-0106", schedule: "std" },
      { id: "u7", name: "Marcus Webb", email: "marcus.webb@northwindlabs.test", title: "Installer", dept: "Field Services", location: "umbrella", role: "employee", managerId: "u5", payType: "hourly", payRate: 29, billRate: 85, hired: "2023-04-17", empNo: "1007", phone: "(512) 555-0107", schedule: "field" },
      { id: "u8", name: "Hana Sato", email: "hana.sato@northwindlabs.test", title: "Support Specialist", dept: "Support", location: "hq", role: "employee", managerId: "u1", payType: "hourly", payRate: 27, billRate: 70, hired: "2023-08-01", empNo: "1008", phone: "(512) 555-0108", schedule: "std" },
      { id: "u9", name: "Diego Alvarez", email: "diego.alvarez@northwindlabs.test", title: "Electrician", dept: "Field Services", location: "acme", role: "employee", managerId: "u5", payType: "hourly", payRate: 36, billRate: 105, hired: "2021-11-08", empNo: "1009", phone: "(512) 555-0109", schedule: "field" },
      { id: "u10", name: "Chloe Dubois", email: "chloe.dubois@northwindlabs.test", title: "Payroll & Finance Admin", dept: "Finance", location: "hq", role: "admin", managerId: "u1", payType: "salary", payRate: 44, billRate: 0, hired: "2021-02-15", empNo: "1010", phone: "(512) 555-0110", schedule: "std" },
      { id: "u11", name: "Owen Price", email: "owen.price@northwindlabs.test", title: "Contract Designer", dept: "Design", location: "home", role: "employee", managerId: "u2", payType: "hourly", payRate: 52, billRate: 140, hired: "2024-01-08", empNo: "1011", phone: "(512) 555-0111", schedule: "flex" },
      { id: "u12", name: "Tessa Nguyen", email: "tessa.nguyen@northwindlabs.test", title: "Support Specialist", dept: "Support", location: "hq", role: "employee", managerId: "u1", payType: "hourly", payRate: 26, billRate: 70, hired: "2024-06-03", empNo: "1012", phone: "(512) 555-0112", schedule: "std" },
    ],
    DEPTS: ["Operations", "Engineering", "Field Services", "Design", "Support", "Finance"],
    LOCATIONS: [
      { id: "hq", name: "Northwind HQ", address: "200 Market St, Austin, TX", lat: 30.2672, lng: -97.7431, radius: 150 },
      { id: "acme", name: "Acme Corp site", address: "88 Industrial Way, Austin, TX", lat: 30.3011, lng: -97.7033, radius: 200 },
      { id: "umbrella", name: "Umbrella Health site", address: "12 Clinic Rd, Austin, TX", lat: 30.2244, lng: -97.7702, radius: 200 },
      { id: "home", name: "Remote", address: "Work from home", lat: 30.3498, lng: -97.7189, radius: 100 },
    ],
    CLIENTS: [
      { id: "c1", name: "Acme Corp", email: "ap@acme.test", address: "88 Industrial Way, Austin, TX" },
      { id: "c2", name: "Globex", email: "billing@globex.test", address: "1 Globex Plaza, Dallas, TX" },
      { id: "c3", name: "Initech", email: "accounts@initech.test", address: "4120 Freidrich Ln, Austin, TX" },
      { id: "c4", name: "Umbrella Health", email: "finance@umbrellahealth.test", address: "12 Clinic Rd, Austin, TX" },
      { id: "c5", name: "Stark Logistics", email: "ap@starklogistics.test", address: "900 Dock St, Houston, TX" },
      { id: "c0", name: "Northwind Labs (internal)", email: "", address: "" },
    ],
    PROJECTS: [
      { id: "p1", code: "ACM-WEB", name: "Acme Website Redesign", clientId: "c1", color: "#2563eb", billable: true, rate: 135, budgetHours: 480, managerId: "u2", memberIds: ["u2", "u3", "u6", "u11"], kind: "office" },
      { id: "p2", code: "ACM-APP", name: "Acme Mobile App", clientId: "c1", color: "#7c3aed", billable: true, rate: 140, budgetHours: 640, managerId: "u2", memberIds: ["u2", "u3", "u6"], kind: "office" },
      { id: "p3", code: "GLB-MIG", name: "Globex Data Migration", clientId: "c2", color: "#059669", billable: true, rate: 150, budgetHours: 320, managerId: "u2", memberIds: ["u2", "u3"], kind: "office" },
      { id: "p4", code: "INI-SUP", name: "Initech Support Retainer", clientId: "c3", color: "#d97706", billable: true, rate: 80, budgetHours: 200, managerId: "u1", memberIds: ["u8", "u12"], kind: "office" },
      { id: "p5", code: "UMB-INS", name: "Umbrella Clinic Install", clientId: "c4", color: "#db2777", billable: true, rate: 95, budgetHours: 560, managerId: "u5", memberIds: ["u5", "u7", "u9", "u4"], kind: "field" },
      { id: "p6", code: "STK-WIR", name: "Stark Warehouse Wiring", clientId: "c5", color: "#0891b2", billable: true, rate: 105, budgetHours: 420, managerId: "u5", memberIds: ["u5", "u4", "u9", "u7"], kind: "field" },
      { id: "p7", code: "NWL-ADM", name: "Internal Admin", clientId: "c0", color: "#6b7280", billable: false, rate: 0, budgetHours: 0, managerId: "u1", memberIds: [], kind: "any" },
      { id: "p8", code: "NWL-TRN", name: "Training & Development", clientId: "c0", color: "#65a30d", billable: false, rate: 0, budgetHours: 0, managerId: "u1", memberIds: [], kind: "any" },
    ],
    TASKS: [
      { id: "t1", projectId: "p1", name: "Design" },
      { id: "t2", projectId: "p1", name: "Development" },
      { id: "t3", projectId: "p1", name: "QA" },
      { id: "t4", projectId: "p2", name: "Design" },
      { id: "t5", projectId: "p2", name: "Development" },
      { id: "t6", projectId: "p2", name: "Release" },
      { id: "t7", projectId: "p3", name: "Mapping" },
      { id: "t8", projectId: "p3", name: "Migration scripts" },
      { id: "t9", projectId: "p3", name: "Validation" },
      { id: "t10", projectId: "p4", name: "Ticket handling" },
      { id: "t11", projectId: "p4", name: "Onboarding calls" },
      { id: "t12", projectId: "p5", name: "Site survey" },
      { id: "t13", projectId: "p5", name: "Install" },
      { id: "t14", projectId: "p5", name: "Commissioning" },
      { id: "t15", projectId: "p6", name: "Conduit" },
      { id: "t16", projectId: "p6", name: "Cabling" },
      { id: "t17", projectId: "p6", name: "Inspection" },
      { id: "t18", projectId: "p7", name: "Meetings" },
      { id: "t19", projectId: "p7", name: "Admin" },
      { id: "t20", projectId: "p8", name: "Course" },
      { id: "t21", projectId: "p8", name: "Mentoring" },
    ],
    TAGS: ["meeting", "remote", "on-site", "urgent", "review", "travel", "pairing"],
    NOTES: {
      Design: ["Wireframes for checkout flow", "Component library audit", "Design review with client", "Icon set cleanup"],
      Development: ["Implement booking form", "Fix pagination bug", "API integration", "Refactor auth module", "Code review"],
      QA: ["Regression pass on staging", "Cross-browser checks", "Accessibility fixes"],
      Release: ["App store submission", "Release notes and smoke test"],
      Mapping: ["Field mapping workshop", "Schema diff review"],
      "Migration scripts": ["Batch 3 load script", "Rollback script"],
      Validation: ["Row count reconciliation", "Sample data sign-off"],
      "Ticket handling": ["Tier 1 queue", "Escalations", "Password resets"],
      "Onboarding calls": ["Kickoff call with ops lead", "Training session"],
      "Site survey": ["Walk-through with facilities", "Panel photos and measurements"],
      Install: ["Mount racks level 2", "Pull cable runs", "Install fixtures"],
      Commissioning: ["Power-up and test", "Customer sign-off"],
      Conduit: ["Bend and mount EMT", "Core drilling"],
      Cabling: ["Terminate patch panel", "Cable certification"],
      Inspection: ["Pre-inspection checklist", "Inspector walkthrough"],
      Meetings: ["Weekly team sync", "1:1s", "Planning"],
      Admin: ["Expense reports", "Inbox and scheduling"],
      Course: ["Safety refresher", "Conference session"],
      Mentoring: ["Pairing with new hire"],
    },
    /** Which project ids each person logs to (weights favour the first). */
    ASSIGN: {
      u1: ["p7", "p7", "p8"],
      u2: ["p1", "p2", "p3", "p7"],
      u3: ["p1", "p2", "p3"],
      u4: ["p5", "p6"],
      u5: ["p5", "p6", "p7"],
      u6: ["p1", "p2", "p8"],
      u7: ["p5", "p6"],
      u8: ["p4", "p4", "p7"],
      u9: ["p6", "p5"],
      u10: ["p7", "p7"],
      u11: ["p1", "p2"],
      u12: ["p4", "p4", "p7"],
    },
    /**
     * Build the shared base data relative to `todayISO`. Entries cover the six full weeks before the current
     * week plus the current week up to yesterday. Deterministic for a given date.
     */
    build: function (todayISO) {
      var today = todayISO || TS.clock.today();
      var rnd = TS.rng(parseInt(today.replace(/-/g, ""), 10) % 100000);
      var S = TS.seed;
      var holidays = TS.holidayMap(D.parts(today).y - 1, D.parts(today).y + 1);
      var curWeek = D.weekStart(today, 1);
      var first = D.addDays(curWeek, -42);
      var people = TS.clone(S.PEOPLE);
      var entries = [];
      var leaveDays = {};
      // A few fixed time-off days per person so every product shows leave on the sheet.
      var leavePlan = [
        { u: "u3", offset: -23, days: 1, type: "vacation" },
        { u: "u6", offset: -16, days: 2, type: "vacation" },
        { u: "u8", offset: -9, days: 1, type: "sick" },
        { u: "u4", offset: -30, days: 2, type: "vacation" },
        { u: "u12", offset: -2, days: 1, type: "personal" },
      ];
      leavePlan.forEach(function (lp) {
        var d = D.addDays(curWeek, lp.offset);
        for (var i = 0; i < lp.days; i++) {
          var dd = D.addDays(d, i);
          if (!D.isWeekend(dd)) leaveDays[lp.u + "|" + dd] = lp.type;
        }
      });
      var timeOff = [];
      leavePlan.forEach(function (lp, i) {
        var from = D.addDays(curWeek, lp.offset);
        while (D.isWeekend(from)) from = D.addDays(from, 1);
        var to = D.addDays(from, lp.days - 1);
        timeOff.push({ id: "to" + (i + 1), userId: lp.u, type: lp.type, from: from, to: to, status: "approved", note: "", hoursPerDay: 8 });
      });
      // One pending request in the future for the approval flow.
      timeOff.push({ id: "to_pending", userId: "u7", type: "vacation", from: D.addDays(curWeek, 15), to: D.addDays(curWeek, 16), status: "pending", note: "Family trip", hoursPerDay: 8 });
      var last = D.addDays(today, -1);
      var n = 0;
      people.forEach(function (p) {
        var projects = S.ASSIGN[p.id];
        var dates = D.range(first, last);
        dates.forEach(function (date) {
          if (D.isWeekend(date)) return;
          if (holidays[date]) return;
          if (leaveDays[p.id + "|" + date]) return;
          if (p.schedule !== "flex" && rnd.chance(0.02)) return;
          if (p.schedule === "flex" && rnd.chance(0.35)) return;
          var startMin;
          var targetMin;
          var lunchStart;
          var lunchLen;
          if (p.schedule === "field") {
            startMin = 7 * 60 + [0, 0, 15, 30][rnd.int(0, 3)];
            targetMin = 8 * 60 + (rnd.chance(0.28) ? rnd.int(1, 4) * 30 : 0);
            lunchStart = 11 * 60 + 30 + rnd.int(0, 2) * 15;
            lunchLen = 30;
          } else if (p.schedule === "flex") {
            startMin = 10 * 60 + rnd.int(0, 4) * 30;
            targetMin = rnd.int(4, 7) * 60;
            lunchStart = 13 * 60;
            lunchLen = 30;
          } else {
            startMin = 8 * 60 + 30 + [0, 0, 15, 30, -15][rnd.int(0, 4)];
            targetMin = 8 * 60 + (rnd.chance(0.12) ? rnd.int(1, 3) * 30 : 0);
            lunchStart = 12 * 60 + rnd.int(0, 2) * 15;
            lunchLen = rnd.pick([30, 45, 60]);
          }
          // Marcus has a heavy-overtime pattern two weeks of six.
          if (p.id === "u7" && (D.diffDays(first, date) % 21 < 10) && rnd.chance(0.7)) targetMin += 120;
          var morning = Math.max(120, Math.min(lunchStart - startMin, targetMin - 120));
          var afternoon = targetMin - morning;
          var blocks = [];
          blocks.push([startMin, startMin + morning]);
          if (afternoon > 0) blocks.push([startMin + morning + lunchLen, startMin + morning + lunchLen + afternoon]);
          blocks.forEach(function (b, bi) {
            var pid = rnd.pick(projects);
            var proj = TS.byId(S.PROJECTS, pid);
            var tasks = S.TASKS.filter(function (t) {
              return t.projectId === pid;
            });
            var task = rnd.pick(tasks);
            // Split long blocks into two entries on different tasks sometimes
            var segs = [[b[0], b[1], task]];
            if (b[1] - b[0] >= 240 && rnd.chance(0.4)) {
              var mid = b[0] + Math.round((b[1] - b[0]) / 2 / 15) * 15;
              segs = [
                [b[0], mid, task],
                [mid, b[1], rnd.pick(tasks)],
              ];
            }
            segs.forEach(function (sg) {
              var t = sg[2];
              var noteList = S.NOTES[t.name] || [""];
              n += 1;
              entries.push({
                id: "e" + n,
                userId: p.id,
                start: date + "T" + D.fromMin(sg[0]),
                end: date + "T" + D.fromMin(sg[1]),
                projectId: pid,
                taskId: t.id,
                billable: proj.billable && !(proj.billable && rnd.chance(0.06)),
                note: rnd.pick(noteList),
                tags: rnd.chance(0.25) ? [rnd.pick(S.TAGS)] : [],
                source: p.schedule === "field" ? (bi === 0 ? "mobile" : "mobile") : rnd.chance(0.6) ? "timer" : "manual",
              });
            });
          });
        });
      });
      return {
        company: { name: "Northwind Labs", timezone: "America/Chicago", tzLabel: "Central Time (US & Canada)", weekStart: 1, currency: "USD" },
        people: people,
        locations: TS.clone(S.LOCATIONS),
        clients: TS.clone(S.CLIENTS),
        projects: TS.clone(S.PROJECTS),
        tasks: TS.clone(S.TASKS),
        tags: S.TAGS.slice(),
        entries: entries,
        timeOff: timeOff,
        holidays: Object.keys(holidays).map(function (k) {
          return { date: k, name: holidays[k] };
        }),
        seedDate: today,
        nextEntryN: n + 1,
      };
    },
  };

  /* ------------------------------------------------------------------ */
  /* Entry helpers                                                       */
  /* ------------------------------------------------------------------ */

  TS.entry = {
    /** Minutes for an entry; a running entry counts up to the simulated now. */
    minutes: function (e) {
      var end = e.end || TS.clock.isoMin();
      return Math.max(0, D.diffMin(e.start, end));
    },
    date: function (e) {
      return D.date(e.start);
    },
    onDate: function (entries, userId, date) {
      return entries.filter(function (e) {
        return e.userId === userId && D.date(e.start) === date;
      });
    },
    inRange: function (entries, from, to, userId) {
      return entries.filter(function (e) {
        var d = D.date(e.start);
        return d >= from && d <= to && (!userId || e.userId === userId);
      });
    },
    /** Minutes per date for a user in [from,to], as a map. */
    dailyMinutes: function (entries, userId, from, to) {
      var m = {};
      entries.forEach(function (e) {
        if (e.userId !== userId) return;
        var d = D.date(e.start);
        if (d < from || d > to) return;
        m[d] = (m[d] || 0) + TS.entry.minutes(e);
      });
      return m;
    },
    /** Do two entries for the same user overlap? */
    overlaps: function (entries, candidate) {
      return entries.some(function (e) {
        if (e.id === candidate.id || e.userId !== candidate.userId) return false;
        var aEnd = e.end || TS.clock.isoMin();
        var bEnd = candidate.end || TS.clock.isoMin();
        return e.start < bEnd && candidate.start < aEnd;
      });
    },
    /** Merge a day's entries into a punch view: first in, last out, worked, gaps (breaks). */
    punches: function (entries, userId, date) {
      var list = TS.entry.onDate(entries, userId, date).sort(function (a, b) {
        return a.start < b.start ? -1 : 1;
      });
      if (!list.length) return null;
      var worked = 0;
      var gaps = [];
      list.forEach(function (e, i) {
        worked += TS.entry.minutes(e);
        if (i > 0) {
          var prevEnd = list[i - 1].end;
          if (prevEnd && e.start > prevEnd) gaps.push({ from: prevEnd, to: e.start, minutes: D.diffMin(prevEnd, e.start) });
        }
      });
      return { first: list[0].start, last: list[list.length - 1].end, running: list.some(function (e) {
        return !e.end;
      }), worked: worked, gaps: gaps, entries: list };
    },
  };

  /* ------------------------------------------------------------------ */
  /* UI primitives                                                       */
  /* ------------------------------------------------------------------ */

  var UI = (TS.ui = {});

  function ensureLayer(id, cls) {
    var el = document.getElementById(id);
    if (!el) {
      el = document.createElement("div");
      el.id = id;
      el.className = cls || "";
      document.body.appendChild(el);
    }
    return el;
  }

  /** Initials avatar. */
  UI.avatar = function (person, size) {
    var name = person && person.name ? person.name : "?";
    var initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map(function (w) {
        return w[0];
      })
      .join("")
      .toUpperCase();
    var idx = person && person.id ? parseInt(String(person.id).replace(/\D/g, ""), 10) || 0 : 0;
    var color = (person && person.color) || PALETTE[idx % PALETTE.length];
    var s = size || 28;
    return TS.raw(
      '<span class="ts-avatar" style="width:' + s + "px;height:" + s + "px;background:" + color + ";font-size:" + Math.round(s * 0.4) + 'px" aria-hidden="true">' + TS.esc(initials) + "</span>"
    );
  };

  /** Status badge: UI.badge("Approved", "green"). Colours: green amber red blue gray purple. */
  UI.badge = function (label, tone) {
    return TS.raw('<span class="ts-badge ts-badge-' + TS.esc(tone || "gray") + '">' + TS.esc(label) + "</span>");
  };

  /** Toasts. UI.toast("Saved", {type:"success"|"error"|"info", undo: fn, ms: 4000}) */
  UI.toast = function (msg, opts) {
    var o = opts || {};
    var layer = ensureLayer("ts-toasts", "ts-toasts");
    var t = document.createElement("div");
    t.className = "ts-toast ts-toast-" + (o.type || "info");
    t.setAttribute("role", o.type === "error" ? "alert" : "status");
    t.innerHTML = '<span class="ts-toast-msg"></span>';
    t.querySelector(".ts-toast-msg").textContent = msg;
    if (o.undo) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ts-toast-btn";
      b.textContent = o.undoLabel || "Undo";
      b.addEventListener("click", function () {
        o.undo();
        t.remove();
      });
      t.appendChild(b);
    }
    var x = document.createElement("button");
    x.type = "button";
    x.className = "ts-toast-x";
    x.setAttribute("aria-label", "Dismiss");
    x.textContent = "\u00d7";
    x.addEventListener("click", function () {
      t.remove();
    });
    t.appendChild(x);
    layer.appendChild(t);
    setTimeout(function () {
      if (t.parentNode) t.remove();
    }, o.ms || 4500);
    return t;
  };

  var modalStack = [];

  /**
   * UI.modal({title, body: SafeString|string|Node, actions:[{label, primary, danger, id, onClick(handle, values)}],
   *           size: "sm"|"md"|"lg"|"xl", onOpen(handle), onClose(), cls, closeOnBackdrop})
   * Returns {el, body, close(), values()}. `values()` reads every [name] control in the body.
   * An action's onClick may return false to keep the modal open (use for validation).
   */
  UI.modal = function (opts) {
    var layer = ensureLayer("ts-modals", "ts-modals");
    var backdrop = document.createElement("div");
    backdrop.className = "ts-backdrop";
    var dlg = document.createElement("div");
    dlg.className = "ts-modal ts-modal-" + (opts.size || "md") + (opts.cls ? " " + opts.cls : "");
    dlg.setAttribute("role", "dialog");
    dlg.setAttribute("aria-modal", "true");
    dlg.setAttribute("aria-label", opts.title || "Dialog");
    var head = document.createElement("div");
    head.className = "ts-modal-head";
    var title = document.createElement("h2");
    title.className = "ts-modal-title";
    title.textContent = opts.title || "";
    var x = document.createElement("button");
    x.type = "button";
    x.className = "ts-modal-x";
    x.setAttribute("aria-label", "Close");
    x.textContent = "\u00d7";
    head.appendChild(title);
    head.appendChild(x);
    var body = document.createElement("div");
    body.className = "ts-modal-body";
    if (opts.body instanceof Node) body.appendChild(opts.body);
    else body.innerHTML = opts.body == null ? "" : opts.body instanceof SafeString ? opts.body.s : String(opts.body);
    dlg.appendChild(head);
    dlg.appendChild(body);
    var handle = {
      el: dlg,
      body: body,
      close: function () {
        if (!backdrop.parentNode) return;
        backdrop.remove();
        modalStack = modalStack.filter(function (m) {
          return m !== handle;
        });
        document.removeEventListener("keydown", onKey, true);
        if (opts.onClose) opts.onClose();
      },
      values: function () {
        return UI.readForm(body);
      },
    };
    if (opts.actions && opts.actions.length) {
      var foot = document.createElement("div");
      foot.className = "ts-modal-foot";
      opts.actions.forEach(function (a) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ts-btn" + (a.primary ? " ts-btn-primary" : "") + (a.danger ? " ts-btn-danger" : "") + (a.cls ? " " + a.cls : "");
        if (a.id) b.setAttribute("data-modal-action", a.id);
        b.textContent = a.label;
        b.addEventListener("click", function () {
          var r = a.onClick ? a.onClick(handle, handle.values()) : undefined;
          if (r !== false) handle.close();
        });
        foot.appendChild(b);
      });
      dlg.appendChild(foot);
    }
    function onKey(e) {
      if (e.key === "Escape" && modalStack[modalStack.length - 1] === handle) {
        e.stopPropagation();
        handle.close();
      }
    }
    x.addEventListener("click", handle.close);
    if (opts.closeOnBackdrop !== false) {
      backdrop.addEventListener("mousedown", function (e) {
        if (e.target === backdrop) handle.close();
      });
    }
    backdrop.appendChild(dlg);
    layer.appendChild(backdrop);
    modalStack.push(handle);
    document.addEventListener("keydown", onKey, true);
    var focusEl = dlg.querySelector("[autofocus], input:not([type=hidden]), select, textarea") || dlg.querySelector(".ts-btn-primary") || x;
    setTimeout(function () {
      if (focusEl) focusEl.focus();
    }, 0);
    if (opts.onOpen) opts.onOpen(handle);
    return handle;
  };

  /** Promise-based confirm. UI.confirm({title, message, confirmLabel, danger}) -> Promise<boolean> */
  UI.confirm = function (opts) {
    var o = typeof opts === "string" ? { message: opts } : opts;
    return new Promise(function (resolve) {
      var settled = false;
      function done(v) {
        if (!settled) {
          settled = true;
          resolve(v);
        }
      }
      UI.modal({
        title: o.title || "Are you sure?",
        size: "sm",
        body: TS.html`<p class="ts-confirm-msg">${o.message || ""}</p>`,
        actions: [
          { label: o.cancelLabel || "Cancel", id: "cancel", onClick: function () { done(false); } },
          { label: o.confirmLabel || "Confirm", id: "confirm", primary: !o.danger, danger: !!o.danger, onClick: function () { done(true); } },
        ],
        onClose: function () { done(false); },
      });
    });
  };

  /** Read every [name] control inside a container into an object. Checkbox -> boolean, multiple checkboxes with same name -> array. */
  UI.readForm = function (container) {
    var out = {};
    TS.$$("[name]", container).forEach(function (el) {
      var n = el.getAttribute("name");
      if (el.disabled && el.getAttribute("data-read-disabled") == null) return;
      if (el.type === "checkbox") {
        var group = TS.$$('[name="' + n + '"]', container);
        if (group.length > 1) {
          out[n] = out[n] || [];
          if (el.checked) out[n].push(el.value);
        } else out[n] = el.checked;
      } else if (el.type === "radio") {
        if (el.checked) out[n] = el.value;
        else if (!(n in out)) out[n] = out[n];
      } else if (el.tagName === "SELECT" && el.multiple) {
        out[n] = Array.prototype.slice.call(el.selectedOptions).map(function (o) {
          return o.value;
        });
      } else out[n] = el.value;
    });
    return out;
  };

  var openPopovers = [];
  function closePopovers() {
    openPopovers.slice().forEach(function (p) {
      p.close();
    });
  }
  document.addEventListener("mousedown", function (e) {
    openPopovers.slice().forEach(function (p) {
      if (!p.el.contains(e.target) && !(p.anchor && p.anchor.contains(e.target))) p.close();
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closePopovers();
  });
  root.addEventListener("scroll", function (e) {
    openPopovers.slice().forEach(function (p) {
      if (p.closeOnScroll && !p.el.contains(e.target)) p.close();
    });
  }, true);

  /**
   * Anchored popover. UI.popover(anchorEl, {html, cls, width, align:"left"|"right", onOpen(el, handle), onClose})
   * Returns {el, close(), reposition()}.
   */
  UI.popover = function (anchor, opts) {
    closePopovers();
    var el = document.createElement("div");
    el.className = "ts-popover" + (opts.cls ? " " + opts.cls : "");
    el.setAttribute("role", opts.role || "dialog");
    if (opts.width) el.style.width = typeof opts.width === "number" ? opts.width + "px" : opts.width;
    if (opts.node) el.appendChild(opts.node);
    else el.innerHTML = opts.html instanceof SafeString ? opts.html.s : opts.html || "";
    document.body.appendChild(el);
    var handle = {
      el: el,
      anchor: anchor,
      closeOnScroll: opts.closeOnScroll === true,
      close: function () {
        if (!el.parentNode) return;
        el.remove();
        openPopovers = openPopovers.filter(function (p) {
          return p !== handle;
        });
        if (opts.onClose) opts.onClose();
      },
      reposition: function () {
        var r = anchor.getBoundingClientRect();
        var w = el.offsetWidth;
        var h = el.offsetHeight;
        var left = opts.align === "right" ? r.right - w : r.left;
        left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
        var top = r.bottom + 4;
        if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4);
        el.style.left = left + "px";
        el.style.top = top + "px";
      },
    };
    openPopovers.push(handle);
    handle.reposition();
    if (opts.onOpen) opts.onOpen(el, handle);
    handle.reposition();
    return handle;
  };

  /**
   * Action menu. UI.menu(anchor, [{label, onClick, danger, icon, disabled, divider:true, header:"Text"}], {align})
   */
  UI.menu = function (anchor, items, opts) {
    var el = document.createElement("div");
    el.className = "ts-menu";
    items.forEach(function (it) {
      if (it.divider) {
        var hr = document.createElement("div");
        hr.className = "ts-menu-divider";
        el.appendChild(hr);
        return;
      }
      if (it.header) {
        var hd = document.createElement("div");
        hd.className = "ts-menu-header";
        hd.textContent = it.header;
        el.appendChild(hd);
        return;
      }
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ts-menu-item" + (it.danger ? " is-danger" : "") + (it.checked ? " is-checked" : "");
      b.setAttribute("role", "menuitem");
      if (it.disabled) b.disabled = true;
      b.textContent = (it.checked ? "\u2713 " : "") + it.label;
      b.addEventListener("click", function () {
        pop.close();
        if (it.onClick) it.onClick();
      });
      el.appendChild(b);
    });
    var pop = UI.popover(anchor, { node: el, align: (opts && opts.align) || "left", role: "menu", cls: "ts-popover-menu", width: opts && opts.width });
    return pop;
  };

  /**
   * Searchable picker (single or multi). UI.picker(anchor, {items:[{id,label,sub,color,group,disabled}], selected:[ids], multi, search:true,
   *   placeholder, onPick(id, item) | onChange(ids), emptyText, create:{label, onCreate(text)}, width})
   */
  UI.picker = function (anchor, opts) {
    var selected = (opts.selected || []).slice();
    var el = document.createElement("div");
    el.className = "ts-picker";
    var input = null;
    if (opts.search !== false) {
      input = document.createElement("input");
      input.type = "search";
      input.className = "ts-picker-search";
      input.placeholder = opts.placeholder || "Search";
      input.setAttribute("aria-label", opts.placeholder || "Search");
      el.appendChild(input);
    }
    var list = document.createElement("div");
    list.className = "ts-picker-list";
    list.setAttribute("role", "listbox");
    el.appendChild(list);
    function renderList() {
      var q = input ? input.value.trim().toLowerCase() : "";
      list.innerHTML = "";
      var lastGroup = null;
      var shown = 0;
      opts.items.forEach(function (it) {
        if (q && (it.label + " " + (it.sub || "")).toLowerCase().indexOf(q) === -1) return;
        shown += 1;
        if (it.group && it.group !== lastGroup) {
          var g = document.createElement("div");
          g.className = "ts-picker-group";
          g.textContent = it.group;
          list.appendChild(g);
          lastGroup = it.group;
        }
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ts-picker-item" + (selected.indexOf(it.id) !== -1 ? " is-selected" : "");
        b.setAttribute("role", "option");
        b.setAttribute("aria-selected", selected.indexOf(it.id) !== -1 ? "true" : "false");
        b.setAttribute("data-id", it.id);
        if (it.disabled) b.disabled = true;
        var dot = it.color ? '<span class="ts-dot" style="background:' + TS.esc(it.color) + '"></span>' : "";
        var box = opts.multi ? '<span class="ts-check' + (selected.indexOf(it.id) !== -1 ? " on" : "") + '"></span>' : "";
        b.innerHTML = box + dot + '<span class="ts-picker-label">' + TS.esc(it.label) + "</span>" + (it.sub ? '<span class="ts-picker-sub">' + TS.esc(it.sub) + "</span>" : "");
        b.addEventListener("click", function () {
          if (opts.multi) {
            var i = selected.indexOf(it.id);
            if (i === -1) selected.push(it.id);
            else selected.splice(i, 1);
            if (opts.onChange) opts.onChange(selected.slice());
            renderList();
          } else {
            pop.close();
            if (opts.onPick) opts.onPick(it.id, it);
            if (opts.onChange) opts.onChange([it.id]);
          }
        });
        list.appendChild(b);
      });
      if (!shown) {
        var em = document.createElement("div");
        em.className = "ts-picker-empty";
        em.textContent = opts.emptyText || "No results";
        list.appendChild(em);
      }
      if (opts.create && q) {
        var c = document.createElement("button");
        c.type = "button";
        c.className = "ts-picker-create";
        c.textContent = (opts.create.label || "Create") + ' "' + input.value.trim() + '"';
        c.addEventListener("click", function () {
          var text = input.value.trim();
          pop.close();
          opts.create.onCreate(text);
        });
        list.appendChild(c);
      }
    }
    if (input) input.addEventListener("input", renderList);
    var pop = UI.popover(anchor, { node: el, width: opts.width || 280, cls: "ts-popover-picker", onOpen: function () {
      renderList();
      if (input) input.focus();
    } });
    return pop;
  };

  /** Segmented tabs HTML. UI.tabs([{id,label,count}], activeId, {attr:"data-tab", cls}) -> SafeString; handle clicks with TS.on. */
  UI.tabs = function (tabs, active, opts) {
    var attr = (opts && opts.attr) || "data-tab";
    return TS.raw(
      '<div class="ts-tabs ' + ((opts && opts.cls) || "") + '" role="tablist">' +
        tabs
          .map(function (t) {
            return (
              '<button type="button" role="tab" class="ts-tab' + (t.id === active ? " is-active" : "") + '" aria-selected="' + (t.id === active ? "true" : "false") + '" ' + attr + '="' + TS.esc(t.id) + '">' +
              TS.esc(t.label) + (t.count != null ? ' <span class="ts-tab-count">' + TS.esc(t.count) + "</span>" : "") + "</button>"
            );
          })
          .join("") +
        "</div>"
    );
  };

  /** Build <option> list. UI.options([{value,label}] | ["a","b"], selected) */
  UI.options = function (list, selected) {
    return TS.raw(
      list
        .map(function (o) {
          var v = typeof o === "object" ? o.value : o;
          var l = typeof o === "object" ? o.label : o;
          return '<option value="' + TS.esc(v) + '"' + (String(v) === String(selected) ? " selected" : "") + ">" + TS.esc(l) + "</option>";
        })
        .join("")
    );
  };

  /** Sort helper state for tables: UI.sortToggle(state, key) cycles asc/desc. */
  UI.sortToggle = function (state, key) {
    if (state.key === key) state.dir = state.dir === "asc" ? "desc" : "asc";
    else {
      state.key = key;
      state.dir = "asc";
    }
    return state;
  };

  UI.copy = function (text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text);
    } catch (e) {
      /* clipboard unavailable */
    }
    TS.lastCopied = text;
  };

  /** Simple month-grid date picker. UI.datePicker(anchor, {value, min, max, weekStart, onPick(date), mode:"day"|"range", range:{from,to}, onRange(from,to), highlightWeek}) */
  UI.datePicker = function (anchor, opts) {
    var weekStart = opts.weekStart == null ? 1 : opts.weekStart;
    var view = (opts.value || (opts.range && opts.range.from) || TS.clock.today()).slice(0, 8) + "01";
    var rangeFrom = opts.range ? opts.range.from : null;
    var rangeTo = opts.range ? opts.range.to : null;
    var picking = null;
    var el = document.createElement("div");
    el.className = "ts-datepicker";
    function draw() {
      var first = D.weekStart(view, weekStart);
      var cells = D.range(first, D.addDays(first, 41));
      var heads = [];
      for (var i = 0; i < 7; i++) heads.push(D.DAYS[(weekStart + i) % 7].slice(0, 2));
      el.innerHTML =
        '<div class="ts-dp-head"><button type="button" class="ts-dp-nav" data-dp="prev" aria-label="Previous month">\u2039</button><strong>' +
        TS.esc(D.fmt(view, "MMMM YYYY")) +
        '</strong><button type="button" class="ts-dp-nav" data-dp="next" aria-label="Next month">\u203a</button></div>' +
        '<div class="ts-dp-grid">' + heads.map(function (h) { return '<span class="ts-dp-dow">' + h + "</span>"; }).join("") +
        cells.map(function (c) {
          var out = c.slice(0, 7) !== view.slice(0, 7);
          var dis = (opts.min && c < opts.min) || (opts.max && c > opts.max);
          var sel = c === opts.value || (rangeFrom && rangeTo && c >= rangeFrom && c <= rangeTo) || c === rangeFrom;
          var inWeek = opts.highlightWeek && opts.value && D.weekStart(c, weekStart) === D.weekStart(opts.value, weekStart);
          return '<button type="button" class="ts-dp-day' + (out ? " is-out" : "") + (sel ? " is-sel" : "") + (inWeek ? " is-week" : "") + (c === TS.clock.today() ? " is-today" : "") + '" data-date="' + c + '"' + (dis ? " disabled" : "") + ">" + D.parts(c).d + "</button>";
        }).join("") + "</div>" +
        (opts.shortcuts ? '<div class="ts-dp-shortcuts">' + opts.shortcuts.map(function (s) { return '<button type="button" class="ts-dp-short" data-short="' + TS.esc(s.id) + '">' + TS.esc(s.label) + "</button>"; }).join("") + "</div>" : "");
    }
    var pop = UI.popover(anchor, { node: el, cls: "ts-popover-dp", onOpen: draw });
    el.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      if (b.getAttribute("data-dp") === "prev") { view = D.addMonths(view, -1); draw(); pop.reposition(); return; }
      if (b.getAttribute("data-dp") === "next") { view = D.addMonths(view, 1); draw(); pop.reposition(); return; }
      var sc = b.getAttribute("data-short");
      if (sc && opts.onShortcut) { pop.close(); opts.onShortcut(sc); return; }
      var date = b.getAttribute("data-date");
      if (!date) return;
      if (opts.mode === "range") {
        if (!picking) { picking = date; rangeFrom = date; rangeTo = date; draw(); }
        else {
          var a = picking < date ? picking : date;
          var z = picking < date ? date : picking;
          pop.close();
          opts.onRange(a, z);
        }
      } else {
        pop.close();
        opts.onPick(date);
      }
    });
    return pop;
  };

  /* ------------------------------------------------------------------ */
  /* Charts (SVG strings)                                                */
  /* ------------------------------------------------------------------ */

  var CH = (TS.charts = {});
  function niceMax(v) {
    if (v <= 0) return 1;
    var pow = Math.pow(10, Math.floor(Math.log10(v)));
    var n = v / pow;
    var nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
    return nice * pow;
  }
  /**
   * CH.bar({labels:[], series:[{name,color,values:[]}], stacked:true, width, height, unit:"h", format(v)}) -> SafeString svg.
   */
  CH.bar = function (o) {
    var W = o.width || 640;
    var H = o.height || 240;
    var pad = { l: 44, r: 12, t: 12, b: 30 };
    var iw = W - pad.l - pad.r;
    var ih = H - pad.t - pad.b;
    var series = o.series;
    var n = o.labels.length;
    var maxV = 0;
    for (var i = 0; i < n; i++) {
      var tot = 0;
      var mx = 0;
      series.forEach(function (s) {
        tot += s.values[i] || 0;
        mx = Math.max(mx, s.values[i] || 0);
      });
      maxV = Math.max(maxV, o.stacked ? tot : mx);
    }
    var top = niceMax(maxV);
    var fmt = o.format || function (v) { return TS.num(v, 0); };
    var out = '<svg class="ts-chart" viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="' + TS.esc(o.title || "Bar chart") + '">';
    for (var g = 0; g <= 4; g++) {
      var y = pad.t + ih - (ih * g) / 4;
      out += '<line x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + y + '" y2="' + y + '" stroke="#e5e7eb"/>';
      out += '<text x="' + (pad.l - 6) + '" y="' + (y + 4) + '" font-size="10" text-anchor="end" fill="#6b7280">' + TS.esc(fmt((top * g) / 4)) + "</text>";
    }
    var band = iw / n;
    var barW = Math.min(36, band * (o.stacked ? 0.6 : 0.8) / (o.stacked ? 1 : series.length));
    for (var k = 0; k < n; k++) {
      var cx = pad.l + band * k + band / 2;
      var acc = 0;
      series.forEach(function (s, si) {
        var v = s.values[k] || 0;
        var h = (v / top) * ih;
        var x = o.stacked ? cx - barW / 2 : cx - (barW * series.length) / 2 + barW * si;
        var yy = o.stacked ? pad.t + ih - ((acc + v) / top) * ih : pad.t + ih - h;
        if (v > 0) out += '<rect x="' + x + '" y="' + yy + '" width="' + barW + '" height="' + h + '" rx="2" fill="' + TS.esc(s.color) + '"><title>' + TS.esc(s.name + ": " + fmt(v)) + "</title></rect>";
        acc += v;
      });
      out += '<text x="' + cx + '" y="' + (H - 10) + '" font-size="10" text-anchor="middle" fill="#6b7280">' + TS.esc(o.labels[k]) + "</text>";
    }
    out += "</svg>";
    return TS.raw(out);
  };
  /** CH.hbar({items:[{label,value,color}], width, format}) horizontal bars sorted as given. */
  CH.hbar = function (o) {
    var W = o.width || 520;
    var rowH = 26;
    var H = o.items.length * rowH + 8;
    var maxV = Math.max.apply(null, o.items.map(function (i) { return i.value; }).concat([1]));
    var labelW = o.labelWidth || 150;
    var fmt = o.format || function (v) { return TS.num(v, 1); };
    var out = '<svg class="ts-chart" viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="' + TS.esc(o.title || "Bar chart") + '">';
    o.items.forEach(function (it, i) {
      var y = 4 + i * rowH;
      var w = ((W - labelW - 70) * it.value) / maxV;
      out += '<text x="' + (labelW - 8) + '" y="' + (y + 16) + '" font-size="11" text-anchor="end" fill="#374151">' + TS.esc(it.label.length > 24 ? it.label.slice(0, 23) + "\u2026" : it.label) + "</text>";
      out += '<rect x="' + labelW + '" y="' + (y + 3) + '" width="' + Math.max(w, 1) + '" height="16" rx="3" fill="' + TS.esc(it.color || "#2563eb") + '"/>';
      out += '<text x="' + (labelW + w + 6) + '" y="' + (y + 16) + '" font-size="11" fill="#374151">' + TS.esc(fmt(it.value)) + "</text>";
    });
    out += "</svg>";
    return TS.raw(out);
  };
  /** CH.donut({items:[{label,value,color}], size, center:"text", sub:"text"}) */
  CH.donut = function (o) {
    var S = o.size || 180;
    var r = S / 2 - 10;
    var cx = S / 2;
    var cy = S / 2;
    var total = TS.sum(o.items, function (i) { return i.value; }) || 1;
    var out = '<svg class="ts-chart ts-donut" viewBox="0 0 ' + S + " " + S + '" width="' + S + '" height="' + S + '" role="img" aria-label="' + TS.esc(o.title || "Donut chart") + '">';
    var a0 = -Math.PI / 2;
    o.items.forEach(function (it) {
      if (it.value <= 0) return;
      var a1 = a0 + (it.value / total) * Math.PI * 2;
      if (it.value / total > 0.9999) {
        out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + TS.esc(it.color) + '" stroke-width="22"/>';
      } else {
        var x0 = cx + r * Math.cos(a0);
        var y0 = cy + r * Math.sin(a0);
        var x1 = cx + r * Math.cos(a1);
        var y1 = cy + r * Math.sin(a1);
        out += '<path d="M' + x0 + " " + y0 + " A" + r + " " + r + " 0 " + (a1 - a0 > Math.PI ? 1 : 0) + " 1 " + x1 + " " + y1 + '" fill="none" stroke="' + TS.esc(it.color) + '" stroke-width="22"><title>' + TS.esc(it.label + ": " + TS.num(it.value, 1)) + "</title></path>";
      }
      a0 = a1;
    });
    if (o.center) out += '<text x="' + cx + '" y="' + (cy + 2) + '" text-anchor="middle" font-size="18" font-weight="700" fill="#111827">' + TS.esc(o.center) + "</text>";
    if (o.sub) out += '<text x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle" font-size="10" fill="#6b7280">' + TS.esc(o.sub) + "</text>";
    out += "</svg>";
    return TS.raw(out);
  };
  /** CH.line({labels, series:[{name,color,values}], width, height, format}) */
  CH.line = function (o) {
    var W = o.width || 640;
    var H = o.height || 220;
    var pad = { l: 44, r: 12, t: 12, b: 28 };
    var iw = W - pad.l - pad.r;
    var ih = H - pad.t - pad.b;
    var n = o.labels.length;
    var maxV = 0;
    o.series.forEach(function (s) { s.values.forEach(function (v) { maxV = Math.max(maxV, v || 0); }); });
    var top = niceMax(maxV);
    var fmt = o.format || function (v) { return TS.num(v, 0); };
    var out = '<svg class="ts-chart" viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="' + TS.esc(o.title || "Line chart") + '">';
    for (var g = 0; g <= 4; g++) {
      var y = pad.t + ih - (ih * g) / 4;
      out += '<line x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + y + '" y2="' + y + '" stroke="#e5e7eb"/>';
      out += '<text x="' + (pad.l - 6) + '" y="' + (y + 4) + '" font-size="10" text-anchor="end" fill="#6b7280">' + TS.esc(fmt((top * g) / 4)) + "</text>";
    }
    o.series.forEach(function (s) {
      var pts = s.values.map(function (v, i) {
        var x = pad.l + (n === 1 ? iw / 2 : (iw * i) / (n - 1));
        var yy = pad.t + ih - ((v || 0) / top) * ih;
        return x + "," + yy;
      });
      out += '<polyline fill="none" stroke="' + TS.esc(s.color) + '" stroke-width="2" points="' + pts.join(" ") + '"/>';
    });
    for (var i = 0; i < n; i++) {
      var x = pad.l + (n === 1 ? iw / 2 : (iw * i) / (n - 1));
      out += '<text x="' + x + '" y="' + (H - 8) + '" font-size="10" text-anchor="middle" fill="#6b7280">' + TS.esc(o.labels[i]) + "</text>";
    }
    out += "</svg>";
    return TS.raw(out);
  };
  /** CH.spark(values, color) tiny inline sparkline. */
  CH.spark = function (values, color, w, h) {
    var W = w || 80;
    var H = h || 22;
    var mx = Math.max.apply(null, values.concat([1]));
    var pts = values.map(function (v, i) {
      return (values.length === 1 ? W / 2 : (W * i) / (values.length - 1)) + "," + (H - 2 - ((v / mx) * (H - 4)));
    });
    return TS.raw('<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true"><polyline fill="none" stroke="' + TS.esc(color || "#2563eb") + '" stroke-width="1.6" points="' + pts.join(" ") + '"/></svg>');
  };

  /* ------------------------------------------------------------------ */
  /* Review bar (not part of the product being mocked)                    */
  /* ------------------------------------------------------------------ */

  /**
   * TS.reviewBar({
   *   product: "Clockify",
   *   personas: [{id, label, sub?}],           // who you are signed in as
   *   persona: currentId,
   *   onPersona(id),
   *   surfaces: [{id, label}],                 // e.g. Web, Mobile app, Kiosk
   *   surface: currentId,
   *   onSurface(id),
   *   onReset(),                               // restore the sample
   *   hubHref: "../index.html",
   *   showGeo: true,                           // device-location simulator
   *   extra: [{id,label,onClick}]              // product-specific buttons
   * })
   * Builds <div id="ts-review"> at the top of <body> and an <div id="app"> wrapper below it if missing.
   * Returns {setPersona, setSurface, refresh}.
   */
  TS.reviewBar = function (o) {
    var bar = document.getElementById("ts-review");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "ts-review";
      document.body.insertBefore(bar, document.body.firstChild);
    }
    document.body.classList.add("ts-has-review");
    function draw() {
      var geo = TS.geo.choice();
      bar.innerHTML =
        '<a class="rv-home" href="' + TS.esc(o.hubHref || "../index.html") + '" title="Back to the mock-up hub">\u2190 Hub</a>' +
        '<span class="rv-title">' + TS.esc(o.product) + " mock-up <em>review bar, not part of the product</em></span>" +
        '<label class="rv-field">Signed in as <select data-rv="persona">' +
        (o.personas || []).map(function (p) {
          return '<option value="' + TS.esc(p.id) + '"' + (p.id === o.persona ? " selected" : "") + ">" + TS.esc(p.label) + "</option>";
        }).join("") + "</select></label>" +
        (o.surfaces && o.surfaces.length > 1
          ? '<label class="rv-field">Surface <select data-rv="surface">' +
            o.surfaces.map(function (s) {
              return '<option value="' + TS.esc(s.id) + '"' + (s.id === o.surface ? " selected" : "") + ">" + TS.esc(s.label) + "</option>";
            }).join("") + "</select></label>"
          : "") +
        '<span class="rv-field rv-clock" title="Simulated clock"><span data-live-clock="ddd MMM D, h:mm:ss A"></span>' +
        '<button type="button" data-rv="adv" data-min="15" title="Advance the simulated clock 15 minutes">+15m</button>' +
        '<button type="button" data-rv="adv" data-min="60" title="Advance the simulated clock 1 hour">+1h</button>' +
        '<button type="button" data-rv="adv" data-min="480" title="Advance the simulated clock 8 hours">+8h</button>' +
        '<button type="button" data-rv="adv" data-min="1440" title="Advance the simulated clock 1 day">+1d</button>' +
        '<button type="button" data-rv="clockreset" title="Return to real time">now</button></span>' +
        (o.showGeo !== false
          ? '<label class="rv-field">Device at <select data-rv="geo">' +
            TS.geo.places.map(function (p) {
              return '<option value="' + p.id + '"' + (p.id === geo ? " selected" : "") + ">" + TS.esc(p.name) + "</option>";
            }).join("") + "</select></label>"
          : "") +
        (o.extra || []).map(function (x) {
          return '<button type="button" class="rv-btn" data-rv-extra="' + TS.esc(x.id) + '">' + TS.esc(x.label) + "</button>";
        }).join("") +
        '<button type="button" class="rv-btn" data-rv="reset">Reset sample data</button>';
      TS.live.tick(bar);
    }
    draw();
    bar.addEventListener("change", function (e) {
      var t = e.target;
      var k = t.getAttribute("data-rv");
      if (k === "persona") {
        o.persona = t.value;
        if (o.onPersona) o.onPersona(t.value);
      } else if (k === "surface") {
        o.surface = t.value;
        if (o.onSurface) o.onSurface(t.value);
      } else if (k === "geo") {
        TS.geo.set(t.value);
        if (o.onGeo) o.onGeo(t.value);
      }
    });
    bar.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var k = b.getAttribute("data-rv");
      if (k === "adv") {
        TS.clock.advance(+b.getAttribute("data-min") * 60000);
        if (o.onClock) o.onClock();
      } else if (k === "clockreset") {
        TS.clock.reset();
        if (o.onClock) o.onClock();
      } else if (k === "reset") {
        UI.confirm({ title: "Reset sample data?", message: "Everything you entered in this mock-up is discarded and the sample company returns.", confirmLabel: "Reset", danger: true }).then(function (ok) {
          if (ok && o.onReset) o.onReset();
        });
      }
      var ex = b.getAttribute("data-rv-extra");
      if (ex) {
        var item = TS.byId(o.extra || [], ex);
        if (item && item.onClick) item.onClick();
      }
    });
    TS.clock.onChange(function () {
      TS.live.tick(bar);
    });
    TS.live.start();
    return {
      refresh: draw,
      setPersona: function (id) {
        o.persona = id;
        draw();
      },
      setSurface: function (id) {
        o.surface = id;
        draw();
      },
    };
  };

  /** Wrap #app in a phone or tablet frame. TS.frame("phone"|"tablet"|"desktop"). */
  TS.frame = function (kind) {
    var app = document.getElementById("app");
    if (!app) return;
    document.body.classList.remove("ts-frame-phone", "ts-frame-tablet", "ts-frame-desktop");
    document.body.classList.add("ts-frame-" + (kind || "desktop"));
  };

  /** Escape/format helpers frequently needed in templates. */
  TS.initials = function (name) {
    return (name || "?")
      .split(/\s+/)
      .slice(0, 2)
      .map(function (w) {
        return w[0];
      })
      .join("")
      .toUpperCase();
  };
})(typeof window !== "undefined" ? window : globalThis);
