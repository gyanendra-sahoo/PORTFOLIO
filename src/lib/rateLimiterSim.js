/* Converted from js/sim.js — logic unchanged. */
/* RateLimiterSim — animated token-bucket rate limiter on a canvas.
 * window.RateLimiterSim.mount(canvas, options?) -> { play, pause, toggle, isPlaying, refreshColors, destroy }
 * Self-contained, no dependencies. Logical space is 1000 x 1000 units. */


  var FALLBACK = {
    bg: '#0b0d12', fg: '#f5f6f8', muted: '#8b909c', line: 'rgba(255,255,255,.12)',
    cyan: '#35c8ff', accent: '#1f6bff', danger: '#6b7280'
  };
  var VARS = { bg: '--bg-2', fg: '--fg', muted: '--muted', line: '--line', cyan: '--cyan', accent: '--accent', danger: '--danger-soft' };

  var CAP = 10, REFILL = 4, MAX_PARTICLES = 120, GATE_X = 500;
  var MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  var SANS = '"Inter Tight", system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }

  function parseColor(str, fb) {
    var s = (str || '').trim(), m;
    if (!s) s = fb;
    if ((m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s))) {
      var h = m[1];
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
    }
    if ((m = /^rgba?\(([^)]+)\)$/i.exec(s))) {
      var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
      if (p.length >= 3 && p.every(function (n) { return !isNaN(n); })) {
        return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
      }
    }
    return s === fb ? [0, 0, 0, 1] : parseColor(fb, fb);
  }
  function rgba(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + clamp(c[3] * a, 0, 1).toFixed(3) + ')'; }

  function mount(canvas, options) {
    options = options || {};
    var ctx = canvas.getContext('2d');
    if (!ctx) return stub();

    var C = {};
    var w = 0, h = 0, dpr = 1, scale = 1;
    var parts = [], pulses = [];
    var tokens = 5, okCount = 0, rejCount = 0;
    var burstTimer = 2.2, burstLeft = 0, burstRate = 0, burstAcc = 0;
    var raf = 0, last = 0;
    var userPlaying = false, onScreen = true, destroyed = false;
    var io = null, ro = null;

    function readColors() {
      var cs = getComputedStyle(canvas);
      for (var k in VARS) C[k] = parseColor(cs.getPropertyValue(VARS[k]), FALLBACK[k]);
    }

    function resize() {
      var cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (!cw || !ch) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, Math.round(cw * dpr));
      h = Math.max(1, Math.round(ch * dpr));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      scale = Math.min(w, h) / 1000;
      draw();
    }

    /* ---------- simulation ---------- */
    function spawn() {
      if (parts.length >= MAX_PARTICLES) return;
      parts.push({ x: 80, y: rand(260, 740), vx: rand(260, 340), vy: 0, s: 0, age: 0, a: 1, ly: 0 });
    }

    // s: 0 flying, 1 passed (towards API), 2 rejected, 3 absorbed by API
    function update(dt) {
      tokens = Math.min(CAP, tokens + REFILL * dt);

      if (Math.random() < 3 * dt) spawn();
      burstTimer -= dt;
      if (burstTimer <= 0) {
        burstLeft = 12 + Math.floor(Math.random() * 7);
        burstRate = burstLeft / 0.8;
        burstAcc = 0;
        burstTimer = rand(4.6, 5.4);
      }
      if (burstLeft > 0) {
        burstAcc += dt * burstRate;
        while (burstAcc >= 1 && burstLeft > 0) { spawn(); burstAcc -= 1; burstLeft--; }
      }

      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.age += dt;
        if (p.s === 0) {
          p.x += p.vx * dt;
          if (p.x >= GATE_X) {
            if (tokens >= 1) {
              tokens -= 1; okCount++; p.s = 1; p.age = 0;
            } else {
              rejCount++; p.s = 2; p.age = 0; p.x = GATE_X - 9; p.vx = -25; p.vy = -90; p.ly = p.y - 24;
            }
          }
        } else if (p.s === 1) {
          p.x += p.vx * dt;
          p.y += (500 - p.y) * Math.min(1, dt * 3.2);
          if (p.x >= 770) {
            p.s = 3; p.age = 0;
            pulses.push({ x: 770, y: p.y, age: 0 });
          }
        } else if (p.s === 2) {
          p.vy += 1500 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.a = 1 - p.age / 0.8;
          if (p.a <= 0) { parts.splice(i, 1); continue; }
        } else {
          p.x += 90 * dt;
          p.y += (500 - p.y) * Math.min(1, dt * 6);
          p.a = 1 - p.age / 0.4;
          if (p.a <= 0) { parts.splice(i, 1); continue; }
        }
      }
      for (var j = pulses.length - 1; j >= 0; j--) {
        pulses[j].age += dt;
        if (pulses[j].age > 0.6) pulses.splice(j, 1);
      }
    }

    function seed() {
      parts = []; pulses = [];
      tokens = 5; okCount = 0; rejCount = 0;
      [[150, 330], [235, 575], [320, 420], [405, 660], [458, 295], [190, 700]].forEach(function (d) {
        parts.push({ x: d[0], y: d[1], vx: 300, vy: 0, s: 0, age: 0, a: 1, ly: 0 });
      });
      parts.push({ x: 578, y: 470, vx: 300, vy: 0, s: 1, age: 0.3, a: 1, ly: 0 });
      parts.push({ x: 672, y: 492, vx: 300, vy: 0, s: 1, age: 0.6, a: 1, ly: 0 });
      parts.push({ x: 491, y: 606, vx: -25, vy: 330, s: 2, age: 0.22, a: 0.72, ly: 340 });
      parts.push({ x: 489, y: 700, vx: -25, vy: 560, s: 2, age: 0.4, a: 0.5, ly: 360 });
      pulses.push({ x: 770, y: 505, age: 0.2 });
    }

    /* ---------- drawing ---------- */
    function text(str, x, y, font, color, align) {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = align || 'left';
      ctx.fillText(str, x, y);
    }

    function draw() {
      if (!w || destroyed) return;
      var px = 1000 / (scale * 1000) ; // 1 device px in logical units
      var css = px * dpr;              // 1 css px in logical units
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = rgba(C.bg, 1);
      ctx.fillRect(0, 0, w, h);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.textBaseline = 'alphabetic';
      ctx.shadowBlur = 0;

      // background fill (logical square) + grid + glow
      ctx.fillStyle = rgba(C.bg, 1);
      ctx.fillRect(0, 0, 1000, 1000);
      ctx.strokeStyle = rgba(C.line, 0.4);
      ctx.lineWidth = css;
      ctx.beginPath();
      for (var g = 50; g < 1000; g += 50) {
        ctx.moveTo(g, 0); ctx.lineTo(g, 1000);
        ctx.moveTo(0, g); ctx.lineTo(1000, g);
      }
      ctx.stroke();
      var rg = ctx.createRadialGradient(500, 500, 0, 500, 500, 620);
      rg.addColorStop(0, rgba(C.accent, 0.12));
      rg.addColorStop(1, rgba(C.accent, 0));
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, 1000, 1000);

      // clients zone
      ctx.strokeStyle = rgba(C.line, 1);
      ctx.lineWidth = css;
      ctx.setLineDash([6 * css, 6 * css]);
      ctx.strokeRect(60, 240, 240, 520);
      ctx.setLineDash([]);
      text('CLIENTS', 60, 226, '500 18px ' + MONO, rgba(C.muted, 1));

      // gate -> API lane
      ctx.strokeStyle = rgba(C.line, 1);
      ctx.setLineDash([4 * css, 8 * css]);
      ctx.beginPath(); ctx.moveTo(503, 500); ctx.lineTo(760, 500); ctx.stroke();
      ctx.setLineDash([]);

      // gate bar
      ctx.fillStyle = rgba(C.muted, 1);
      ctx.fillRect(GATE_X - 3, 240, 6, 520);
      text('GATE', GATE_X, 792, '500 16px ' + MONO, rgba(C.muted, 1), 'center');

      // API box
      ctx.strokeStyle = rgba(C.muted, 0.55);
      ctx.lineWidth = css;
      ctx.strokeRect(760, 420, 160, 160);
      text('API · 200 OK', 840, 506, '500 17px ' + MONO, rgba(C.fg, 0.9), 'center');

      // token gauge
      text('TOKENS ' + Math.floor(tokens) + '/' + CAP, GATE_X, 176, '500 16px ' + MONO, rgba(C.muted, 1), 'center');
      var cw = 20, gap = 5, gx = GATE_X - (CAP * cw + (CAP - 1) * gap) / 2;
      for (var i = 0; i < CAP; i++) {
        var x = gx + i * (cw + gap), f = clamp(tokens - i, 0, 1);
        ctx.fillStyle = rgba(C.line, 0.5);
        ctx.fillRect(x, 190, cw, 30);
        if (f > 0) {
          if (f >= 1) { ctx.shadowColor = rgba(C.cyan, 0.8); ctx.shadowBlur = 10 * dpr; }
          ctx.fillStyle = rgba(C.cyan, f >= 1 ? 1 : 0.55);
          ctx.fillRect(x, 190, cw * f, 30);
          ctx.shadowBlur = 0;
        }
        ctx.strokeStyle = rgba(C.line, 1);
        ctx.lineWidth = 1.5 * css;
        ctx.strokeRect(x, 190, cw, 30);
      }

      // pulses
      for (var k = 0; k < pulses.length; k++) {
        var pu = pulses[k], t = pu.age / 0.6;
        ctx.strokeStyle = rgba(C.cyan, 0.7 * (1 - t));
        ctx.lineWidth = 2 * css;
        ctx.beginPath(); ctx.arc(pu.x, pu.y, 7 + 24 * t, 0, 6.2832); ctx.stroke();
      }

      // particles
      for (var n = 0; n < parts.length; n++) {
        var p = parts[n], col = p.s === 2 ? C.danger : p.s === 0 ? C.fg : C.cyan;
        if (p.s === 1 || p.s === 3) { ctx.shadowColor = rgba(C.cyan, 0.9); ctx.shadowBlur = 8 * dpr; }
        ctx.fillStyle = rgba(col, p.a);
        ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, 6.2832); ctx.fill();
        ctx.shadowBlur = 0;
        if (p.s === 2) {
          var pop = clamp(p.age / 0.12, 0, 1), sz = Math.round(12 + 6 * pop);
          text('429', p.x + 4, p.ly, '500 ' + sz + 'px ' + MONO, rgba(C.muted, p.a * pop), 'center');
        }
      }

      // HUD
      text('TOKEN BUCKET · CAP 10 · REFILL 4/s', 60, 78, '500 22px ' + MONO, rgba(C.fg, 0.92));
      var cwid = (ctx.font = '500 22px ' + MONO, ctx.measureText('0').width);
      var hx = 60, hy = 112, s1 = '200 OK  ', s2 = String(okCount), s3 = '    429  ', s4 = String(rejCount);
      text(s1, hx, hy, '500 22px ' + MONO, rgba(C.muted, 1)); hx += s1.length * cwid;
      text(s2, hx, hy, '500 22px ' + MONO, rgba(C.cyan, 1)); hx += s2.length * cwid;
      text(s3, hx, hy, '500 22px ' + MONO, rgba(C.muted, 1)); hx += s3.length * cwid;
      text(s4, hx, hy, '500 22px ' + MONO, rgba(C.danger, 1));

      // cover title
      var tf = '800 56px ' + SANS;
      if ('letterSpacing' in ctx) ctx.letterSpacing = '-1.5px';
      text('RATE', 60, 897, tf, rgba(C.fg, 1));
      text('LIMITER', 60, 950, tf, rgba(C.fg, 1));
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    }

    /* ---------- loop / lifecycle ---------- */
    function shouldRun() { return userPlaying && onScreen && !document.hidden && !destroyed; }

    function frame(ts) {
      raf = 0;
      if (!shouldRun()) return;
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
      last = ts;
      update(dt);
      draw();
      raf = requestAnimationFrame(frame);
    }
    function sync() {
      if (shouldRun()) { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    function onVis() { sync(); }

    readColors();
    seed();
    resize();
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(resize); ro.observe(canvas); }
    else window.addEventListener('resize', resize);
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(function (e) { onScreen = e[e.length - 1].isIntersecting; sync(); }, { threshold: 0 });
      io.observe(canvas);
    }
    document.addEventListener('visibilitychange', onVis);
    if (document.fonts) {
      var redraw = function () { draw(); };
      try {
        document.fonts.load('800 56px "Inter Tight"').then(redraw, function () {});
        document.fonts.load('500 22px "JetBrains Mono"').then(redraw, function () {});
        document.fonts.ready.then(redraw);
      } catch (e) {}
    }

    var controller = {
      play: function () { userPlaying = true; sync(); },
      pause: function () { userPlaying = false; sync(); draw(); },
      toggle: function () { userPlaying ? controller.pause() : controller.play(); return userPlaying; },
      isPlaying: function () { return userPlaying; },
      refreshColors: function () { readColors(); draw(); },
      destroy: function () {
        destroyed = true; userPlaying = false;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
        if (io) io.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        parts = []; pulses = [];
      }
    };
    if (options.autoplay) controller.play();
    return controller;
  }

  function stub() {
    var f = function () {};
    return { play: f, pause: f, toggle: function () { return false; }, isPlaying: function () { return false; }, refreshColors: f, destroy: f };
  }

export const RateLimiterSim = { mount };
