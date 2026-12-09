/* MX — launch-film motion toolkit. Deterministic, seek-safe (pure GSAP tweens on a paused timeline).
   Load order in every frame: gsap → assets/grid.js → assets/mx.js. No randomness, no repeat/yoyo, no wall clock.
   Grid helpers: MX.bar(n) / MX.beat(n) / MX.e(n) eighths / MX.s16(n) sixteenths — all derived from window.MX_BAR. */
(function (w) {
  "use strict";
  /* the film grid comes from the song: assets/grid.js (written by fit-tempo.mjs) sets window.MX_BAR before this file loads */
  var BAR = (w && w.MX_BAR) || 2.734, BEAT = BAR / 4, EIGHTH = BEAT / 2, SIXTEENTH = EIGHTH / 2;

  /* Underdamped spring as a GSAP ease function (iOS-style). zeta = damping ratio (lower = bouncier),
     cycles = oscillations across the tween's duration. Ends exactly on 1. */
  function spring(zeta, cycles) {
    var om = 2 * Math.PI * cycles, a = zeta * om, wd = om * Math.sqrt(1 - zeta * zeta);
    function s(t) { return 1 - Math.exp(-a * t) * (Math.cos(wd * t) + (a / wd) * Math.sin(wd * t)); }
    var r = 1 - s(1);
    return function (p) { return p <= 0 ? 0 : p >= 1 ? 1 : s(p) + r * p; };
  }

  /* Cruise: ease-in over the first `a` of the tween, then CONSTANT speed to the very end — so slow camera moves never decelerate
     into a dead stop (they hand their velocity to the harness transition). Total distance is exactly 1. */
  function cruise(a) {
    var v = 1 / (1 - a / 2);
    return function (p) { return p <= 0 ? 0 : p >= 1 ? 1 : (p < a ? v * p * p / (2 * a) : v * (a / 2 + (p - a))); };
  }

  var S = {
    pop:    spring(0.46, 1.7),  /* ~19% overshoot — small chips, badges, dots, ring ripples            */
    card:   spring(0.56, 1.45), /* ~12% overshoot — cards, thumbnails, photo landings, phones          */
    window: spring(0.62, 1.25), /* ~8%  overshoot — big UI windows, panels, stage plates               */
    soft:   spring(0.85, 1.0)   /* ~0%  overshoot — type blocks, long travel that must not wobble      */
  };
  var E = {
    out: "power4.out",          /* long-tail entrance / opacity / blur clears                           */
    io: "power3.inOut",         /* travel between two points                                            */
    ioX: "expo.inOut",          /* big, decisive travel                                                 */
    silk: "expo.out",           /* fast arrival that glides to rest                                     */
    sine: "sine.inOut",         /* gentle symmetric ease (use cruise for dolly/drift)                   */
    cruise: cruise(0.22),       /* slow camera dolly / drift: eases in, then constant speed to the end  */
    fade: "power2.inOut"
  };

  function arr(x) { return Array.isArray(x) ? x : (x && x.length !== undefined && typeof x !== "string" ? Array.prototype.slice.call(x) : [x]); }
  function ir(o) { return o && o.ir === false ? false : true; }
  /* A t=0 pre-state, set ONCE per element per timeline. Calling flash/punch/ripple again on the same element used to add
     another set() at 0 AFTER the earlier hits, and a later-inserted set at 0 wins on a forward seek, which clobbered a hit
     at t=0. (Still: never point two helpers at the same property of one element; give each effect its own wrapper.) */
  function pre(tl, el, key, vars) {
    var m = tl.__mxPre || (tl.__mxPre = new Map());
    arr(el).forEach(function (e) {
      if (!e) return;
      var ks = m.get(e) || [];
      if (ks.indexOf(key) >= 0) return;
      ks.push(key); m.set(e, ks);
      tl.set(e, vars, 0);
    });
  }

  var MX = {
    BAR: BAR, BEAT: BEAT, EIGHTH: EIGHTH, SIXTEENTH: SIXTEENTH, spring: spring, cruise: cruise, S: S, E: E,
    bar: function (n) { return n * BAR; }, beat: function (n) { return n * BEAT; }, e: function (n) { return n * EIGHTH; }, s16: function (n) { return n * SIXTEENTH; },

    /* Text / line reveal: lines sit inside overflow:hidden masks; each line rises from below the mask,
       un-blurs and fades up. o: {dur=1.05, stagger=0.11, from=115 (yPercent), blur=10, ir}  */
    rise: function (tl, els, t, o) {
      o = o || {};
      tl.fromTo(arr(els),
        { yPercent: o.from == null ? 115 : o.from, opacity: 0, filter: "blur(" + (o.blur == null ? 10 : o.blur) + "px)" },
        { yPercent: 0, opacity: 1, filter: "blur(0px)", duration: o.dur || 1.05, ease: o.ease || E.out, stagger: o.stagger == null ? 0.11 : o.stagger, immediateRender: ir(o) }, t);
    },

    /* Spring pop: scale (and a little lift) with an underdamped spring, opacity arrives fast.
       o: {from=0.6, y=30, dur=1.25, spring=S.card, ir, stagger}  */
    pop: function (tl, els, t, o) {
      o = o || {};
      var list = arr(els), st = o.stagger || 0, dur = o.dur || 1.25, sp = o.spring || S.card;
      tl.fromTo(list, { scale: o.from == null ? 0.6 : o.from, y: o.y == null ? 30 : o.y }, { scale: 1, y: 0, duration: dur, ease: sp, stagger: st, immediateRender: ir(o) }, t);
      tl.fromTo(list, { opacity: 0 }, { opacity: 1, duration: Math.min(0.45, dur * 0.4), ease: "power2.out", stagger: st, immediateRender: ir(o) }, t);
    },

    /* Big UI window enters in 3D: tilt + lift + scale settle on a spring, opacity/blur clear on a long tail.
       o: {rx=9, ry=-10, y=110, from=0.88, dur=1.5, blur=8, ir}  */
    windowIn: function (tl, el, t, o) {
      o = o || {};
      /* three tweens on DISJOINT properties (transform on a spring; opacity and blur on clean tails — they must not overshoot) */
      tl.fromTo(el,
        { y: o.y == null ? 110 : o.y, scale: o.from == null ? 0.88 : o.from, rotationX: o.rx == null ? 9 : o.rx, rotationY: o.ry == null ? -10 : o.ry, transformPerspective: 1800, transformOrigin: "50% 60%" },
        { y: 0, scale: 1, rotationX: 0, rotationY: 0, duration: o.dur || 1.5, ease: S.window, immediateRender: ir(o) }, t);
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.55, ease: "power2.out", immediateRender: ir(o) }, t);
      tl.fromTo(el, { filter: "blur(" + (o.blur == null ? 8 : o.blur) + "px)" }, { filter: "blur(0px)", duration: 0.8, ease: E.out, immediateRender: ir(o) }, t);
    },

    /* Focus-dissolve between two stacked states (screenshots, cards). Outgoing softens and recedes,
       incoming resolves from slightly larger/blurred. o: {dur=0.7, lead=0.0, blur=7}  */
    swap: function (tl, outEl, inEl, t, o) {
      o = o || {};
      var d = o.dur || 0.7, b = o.blur == null ? 7 : o.blur;
      if (outEl) tl.fromTo(outEl, { opacity: 1, scale: 1, filter: "blur(0px)" }, { opacity: 0, scale: 0.985, filter: "blur(" + b + "px)", duration: d * 0.75, ease: E.fade, immediateRender: false }, t);
      if (inEl) tl.fromTo(inEl, { opacity: 0, scale: 1.02, filter: "blur(" + (b + 1) + "px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: d, ease: E.out, immediateRender: false }, t + (o.lead == null ? 0.1 : o.lead));
    },

    /* Ring / spotlight / highlight that FLOWS from one rect to another (x,y,width,height) with a velocity blur.
       Rects are {x,y,width,height} in the element's parent space. o: {dur=0.85, ease=E.io, blur=3}  */
    flow: function (tl, el, from, to, t, o) {
      o = o || {};
      var d = o.dur || 0.85;
      var a = { x: from.x, y: from.y, width: from.width, height: from.height };
      var b = { x: to.x, y: to.y, width: to.width, height: to.height, duration: d, ease: o.ease || E.io, immediateRender: false };
      tl.fromTo(el, a, b, t);
      if (o.blur !== 0) {
        tl.to(el, { filter: "blur(" + (o.blur == null ? 3 : o.blur) + "px)", duration: d * 0.4, ease: "power2.out", immediateRender: false }, t);
        tl.to(el, { filter: "blur(0px)", duration: d * 0.6, ease: "power2.inOut", immediateRender: false }, t + d * 0.4);
      }
    },

    /* Curved flight (arc) from one point to another with a spring landing in scale and a settling tilt.
       from/to are {x,y} offsets in px relative to the element's resting position (to is usually {x:0,y:0}).
       o: {dur=1.15, lift=70 (arc height), rot=-8, s0=1, s1=1, ir}  */
    fly: function (tl, el, from, to, t, o) {
      o = o || {};
      var d = o.dur || 1.15, lift = o.lift == null ? 70 : o.lift;
      var dy = (to.y - from.y) || 1;
      /* y follows power3.inOut PLUS an upward swell of `lift` px at mid-flight (sine arch) — a curved path from two tweens' worth of motion in one */
      var arcEase = function (p) {
        var q = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        return q - (lift * Math.sin(Math.PI * p)) / dy;
      };
      tl.fromTo(el, { x: from.x }, { x: to.x, duration: d, ease: "power2.inOut", immediateRender: ir(o) }, t);
      tl.fromTo(el, { y: from.y }, { y: to.y, duration: d, ease: arcEase, immediateRender: ir(o) }, t);
      tl.fromTo(el, { rotation: o.rot == null ? -8 : o.rot }, { rotation: 0, duration: d, ease: S.card, immediateRender: ir(o) }, t);
      tl.fromTo(el, { scale: o.s0 == null ? 1 : o.s0 }, { scale: o.s1 == null ? 1 : o.s1, duration: d, ease: S.card, immediateRender: ir(o) }, t);
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: Math.min(0.35, d * 0.3), ease: "power2.out", immediateRender: ir(o) }, t);
    },

    /* Landing ripple: a ring element (border) that expands and fades. o: {to=1.7, dur=0.9, a=0.7}  */
    ripple: function (tl, el, t, o) {
      o = o || {};
      /* hidden pre-state at t=0 keeps the ring invisible before its moment (also when scrubbing backwards) */
      pre(tl, el, "ripple", { opacity: 0, scale: 0.9 });
      tl.fromTo(el, { scale: 0.9, opacity: o.a == null ? 0.7 : o.a }, { scale: o.to || 1.7, opacity: 0, duration: o.dur || 0.9, ease: "power2.out", immediateRender: false }, t);
    },

    /* Continuous slow camera dolly (never frozen): scale from 1 → to over the whole duration, cruise ease (constant speed at the end).
       o: {origin="50% 50%", x=0, y=0 (px drift), ir}  */
    dolly: function (tl, el, t, dur, to, o) {
      o = o || {};
      tl.fromTo(el, { scale: 1, x: 0, y: 0, transformOrigin: o.origin || "50% 50%" }, { scale: to == null ? 1.035 : to, x: o.x || 0, y: o.y || 0, duration: dur, ease: o.ease || E.cruise, immediateRender: ir(o) }, t);
    },

    /* Ambient light drift: a big soft radial glow element slowly translates. */
    drift: function (tl, el, t, dur, dx, dy, o) {
      o = o || {};
      tl.fromTo(el, { x: 0, y: 0 }, { x: dx, y: dy, duration: dur, ease: o.ease || E.cruise, immediateRender: ir(o) }, t);
    },

    /* Press: tactile compress + spring release. */
    press: function (tl, el, t, o) {
      o = o || {};
      tl.to(el, { scale: o.down || 0.955, duration: 0.14, ease: "power2.out", immediateRender: false }, t);
      tl.to(el, { scale: 1, duration: 0.9, ease: S.pop, immediateRender: false }, t + 0.14);
    },

    /* Stroke self-draw for SVG paths. */
    draw: function (tl, path, t, dur, o) {
      o = o || {};
      var len = path.getTotalLength ? path.getTotalLength() : 1000;
      tl.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: dur || 1.1, ease: o.ease || E.io, immediateRender: ir(o) }, t);
    },

    /* Word roll in a masked slot: the old word rolls up and out, the new one rolls up from below. */
    roll: function (tl, oldEl, newEl, t, o) {
      o = o || {};
      var d = o.dur || 0.62;
      /* spring only on the transform; opacity + blur on clean tails (a spring on blur overshoots to a NEGATIVE blur, which stalls the filter) */
      if (oldEl) {
        tl.fromTo(oldEl, { yPercent: 0 }, { yPercent: -110, duration: d * 0.8, ease: "power3.in", immediateRender: false }, t);
        tl.fromTo(oldEl, { opacity: 1, filter: "blur(0px)" }, { opacity: 0, filter: "blur(6px)", duration: d * 0.8, ease: "power3.in", immediateRender: false }, t);
      }
      if (newEl) {
        var s = t + d * 0.18;
        tl.fromTo(newEl, { yPercent: 110 }, { yPercent: 0, duration: d, ease: S.card, immediateRender: false }, s);
        tl.fromTo(newEl, { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: d * 0.7, ease: E.out, immediateRender: false }, s);
      }
    },

    /* ================= v3 intensity kit (hit effects). Every helper below must target a
       DEDICATED wrapper element that nothing else animates on the same property (e.g. a "shaker" div
       around the camera, a "punch" div around a hero), so tweens never fight. All deterministic. ================= */

    /* deterministic pseudo-random in [-1, 1] */
    rnd: function (i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; },

    /* Camera shake: decaying deterministic jitter on x/y (+ a hair of rotation). o: {dur=0.42, amp=16, n=12, seed=1, rot=0.6} */
    shake: function (tl, el, t, o) {
      o = o || {};
      var n = o.n || 12, amp = o.amp == null ? 16 : o.amp, seed = o.seed || 1, rot = o.rot == null ? 0.6 : o.rot;
      /* a chain of explicit fromTo segments (NOT keyframe arrays: those leave their first value behind when scrubbed backwards) */
      var pts = [{ x: 0, y: 0, rotation: 0 }];
      for (var i = 0; i < n; i++) { var f = Math.pow(1 - i / n, 1.6); pts.push({ x: MX.rnd(seed * 97 + i) * amp * f, y: MX.rnd(seed * 97 + i + 41) * amp * 0.7 * f, rotation: MX.rnd(seed * 97 + i + 83) * rot * f }); }
      pts.push({ x: 0, y: 0, rotation: 0 });
      var seg = (o.dur || 0.42) / (pts.length - 1);
      for (var k = 0; k < pts.length - 1; k++) {
        var to = { x: pts[k + 1].x, y: pts[k + 1].y, rotation: pts[k + 1].rotation, duration: seg, ease: "sine.inOut", immediateRender: k === 0 };
        tl.fromTo(el, { x: pts[k].x, y: pts[k].y, rotation: pts[k].rotation }, to, t + k * seg);
      }
    },

    /* White (or any colour) flash frame on a full-bleed overlay element. o: {a=0.9, dur=0.24} */
    flash: function (tl, el, t, o) {
      o = o || {};
      pre(tl, el, "flash", { opacity: 0 });
      tl.fromTo(el, { opacity: 0 }, { opacity: o.a == null ? 0.9 : o.a, duration: 0.035, ease: "none", immediateRender: false }, t);
      tl.to(el, { opacity: 0, duration: o.dur || 0.24, ease: "power2.out", immediateRender: false }, t + 0.035);
    },

    /* Zoom punch: a fast scale spike that springs back. o: {to=1.08, dur=0.75} */
    punch: function (tl, el, t, o) {
      o = o || {};
      pre(tl, el, "punch", { scale: 1 });
      tl.to(el, { scale: o.to || 1.08, duration: 0.07, ease: "power2.out", immediateRender: false }, t);
      tl.to(el, { scale: 1, duration: o.dur || 0.75, ease: S.pop, immediateRender: false }, t + 0.07);
    },

    /* Whip-pan ENTRANCE: element arrives from an offset with heavy directional motion blur that clears.
       o: {x=1400, y=0, dur=0.45, blur=26} (negative x = from the left) */
    whipIn: function (tl, el, t, o) {
      o = o || {};
      var b = o.blur == null ? 26 : o.blur;
      tl.fromTo(el, { x: o.x == null ? 1400 : o.x, y: o.y || 0 }, { x: 0, y: 0, duration: o.dur || 0.45, ease: "expo.out", immediateRender: o.ir === false ? false : true }, t);
      tl.fromTo(el, { filter: "blur(" + b + "px)" }, { filter: "blur(0px)", duration: (o.dur || 0.45) * 0.8, ease: "power3.out", immediateRender: o.ir === false ? false : true }, t);
    },

    /* RGB-split glitch: two tinted copies of an element (red + cyan, mix-blend-mode: screen, opacity 0 by default)
       jitter apart and vanish. o: {dur=0.2, amp=12, seed=1} */
    glitch: function (tl, redEl, cyanEl, t, o) {
      o = o || {};
      var amp = o.amp == null ? 12 : o.amp, seed = o.seed || 1, n = 5, d = o.dur || 0.2, seg = d / n;
      /* explicit fromTo steps (seek-safe in both directions): copies jump to jittered offsets, then vanish */
      var prevR = 0, prevC = 0, prevO = 0;
      for (var i = 0; i < n; i++) {
        var xr = i < n - 1 ? MX.rnd(seed * 53 + i) * amp : 0, xc = i < n - 1 ? -MX.rnd(seed * 53 + i + 17) * amp : 0, op = i < n - 1 ? 0.85 : 0;
        tl.fromTo(redEl, { x: prevR, opacity: prevO }, { x: xr, opacity: op, duration: seg, ease: "steps(1)", immediateRender: i === 0 }, t + i * seg);
        tl.fromTo(cyanEl, { x: prevC, opacity: prevO }, { x: xc, opacity: op, duration: seg, ease: "steps(1)", immediateRender: i === 0 }, t + i * seg);
        prevR = xr; prevC = xc; prevO = op;
      }
    },

    /* Hard SLAM entrance for big type / logos: scales down from big with a heavy spring, blur clears fast,
       opacity snaps in. o: {from=1.7, dur=0.9, spring=S.pop, blur=14} */
    slam: function (tl, el, t, o) {
      o = o || {};
      tl.fromTo(el, { scale: o.from || 1.7 }, { scale: 1, duration: o.dur || 0.9, ease: o.spring || S.pop, immediateRender: o.ir === false ? false : true }, t);
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.05, ease: "none", immediateRender: o.ir === false ? false : true }, t);
      tl.fromTo(el, { filter: "blur(" + (o.blur == null ? 14 : o.blur) + "px)" }, { filter: "blur(0px)", duration: 0.28, ease: "power3.out", immediateRender: o.ir === false ? false : true }, t);
    }
  };

  w.MX = MX;
})(window);
