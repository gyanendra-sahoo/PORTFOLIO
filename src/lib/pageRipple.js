/* Converted from js/water.js — logic unchanged. */
/* Liquid lens distortion + RGB split on the two photos only.
   window.PageRipple.mount() -> { destroy() } | null
   A coarse CPU displacement field (viewport space, spring + wobble, pointer-velocity splats)
   is uploaded as a LINEAR texture and read by a shader on sibling canvases that mirror
   .hero__img and .contact__bg. Text and the page background are never touched. */


  /* ---- Tunables ---------------------------------------------------------------- */
  var RADIUS   = 380;   // CSS px, reach of the pointer splat (~10 cm). Gaussian sigma = RADIUS / 2.5
  var FORCE    = 0.07;  // pointer velocity -> field push, applied every 60 Hz step. Bigger = bends more
  var K        = 60;    // spring stiffness pulling the field back to rest (higher = snappier return)
  var DAMP     = 0.92;  // velocity kept per step (lower = fewer wobbles, higher = more wobble)
  var MAX_DISP = 44;    // CSS px, hard cap on displacement of any cell (also the texture's range)
  var RGB_SPLIT = 0.34; // chromatic aberration: R samples at 1.00, G at 1-split/2, B at 1-split of the displacement
  var CELL     = 24;    // CSS px per field cell (coarse grid; LINEAR filtering makes it smooth)

  var SPLASH   = 260;   // px/s radial push on pointerdown
  var BLUR     = 0.15;  // 3x3 smoothing mix per step
  var DT       = 1 / 60;
  var DPR_CAP  = 1.5;
  var SIGMA = RADIUS / 2.5;

  var VS = 'attribute vec2 p; varying vec2 vUv;' +
    'void main(){ vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }';

  var FS = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif',
    'varying vec2 vUv;',
    'uniform sampler2D uImg;',
    'uniform sampler2D uField;',
    'uniform vec4 uRect;',     // canvas bounding rect in viewport CSS px (x, y, w, h)
    'uniform vec2 uCanvas;',   // canvas layout size, CSS px
    'uniform vec2 uDraw;',     // drawn (cover-scaled) image size, CSS px
    'uniform vec2 uOff;',      // drawn image offset inside the canvas, CSS px
    'uniform vec2 uGrid;',     // field cells
    'uniform float uCell;',
    'uniform float uMax;',
    'uniform float uSplit;',
    'void main(){',
    '  vec2 vp = uRect.xy + vUv * uRect.zw;',
    '  vec2 f = (vp / uCell + 0.5) / uGrid;',
    '  vec2 d = (texture2D(uField, f).rg * 255.0 - 128.0) / 127.0 * uMax;',
    '  vec2 base = (vUv * uCanvas - uOff) / uDraw;',
    '  vec2 dl = d * (uCanvas.x / uRect.z) / uDraw;',
    '  float r = texture2D(uImg, base - dl).r;',
    '  float g = texture2D(uImg, base - dl * (1.0 - uSplit * 0.5)).g;',
    '  float b = texture2D(uImg, base - dl * (1.0 - uSplit)).b;',
    '  vec3 c = vec3(r, g, b) + 0.04 * length(d) / uMax;',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'
  ].join('\n');

  function mount() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;

    /* ---- Field (shared by all photos) ----------------------------------------- */
    var gw = 0, gh = 0;
    var dx, dy, vx, vy, tx, ty, bytes, gx, gy;
    var idleFor = 0, raf = 0, last = 0, acc = 0, dead = false;
    var px = 0, py = 0, pvx = 0, pvy = 0, hasPtr = false, lastEvT = 0, splash = null;

    function allocField() {
      gw = Math.ceil(window.innerWidth / CELL) + 2;
      gh = Math.ceil(window.innerHeight / CELL) + 2;
      var n = gw * gh;
      dx = new Float32Array(n); dy = new Float32Array(n);
      vx = new Float32Array(n); vy = new Float32Array(n);
      tx = new Float32Array(n); ty = new Float32Array(n);
      bytes = new Uint8Array(n * 4);
      gx = new Float32Array(gw); gy = new Float32Array(gh);
      for (var i = 0; i < n; i++) { bytes[i * 4] = 128; bytes[i * 4 + 1] = 128; bytes[i * 4 + 3] = 255; }
    }

    function splat(cx, cy, ax, ay, radial) {
      // Gaussian falloff over ~RADIUS; separable so it costs a few hundred exps per step.
      var s2 = 2 * SIGMA * SIGMA, reach = Math.ceil(RADIUS / CELL);
      var ci = Math.round(cx / CELL), cj = Math.round(cy / CELL);
      var i0 = Math.max(0, ci - reach), i1 = Math.min(gw - 1, ci + reach);
      var j0 = Math.max(0, cj - reach), j1 = Math.min(gh - 1, cj + reach);
      var i, j;
      for (i = i0; i <= i1; i++) { var ddx = i * CELL - cx; gx[i] = Math.exp(-ddx * ddx / s2); }
      for (j = j0; j <= j1; j++) { var ddy = j * CELL - cy; gy[j] = Math.exp(-ddy * ddy / s2); }
      for (j = j0; j <= j1; j++) {
        for (i = i0; i <= i1; i++) {
          var w = gx[i] * gy[j], k = j * gw + i;
          if (radial) {
            var rx = i * CELL - cx, ry = j * CELL - cy, r = Math.sqrt(rx * rx + ry * ry) + 1e-3;
            var m = ax * w * (r / (r + 40));
            vx[k] += rx / r * m; vy[k] += ry / r * m;
          } else {
            vx[k] += ax * w; vy[k] += ay * w;
          }
        }
      }
    }

    function step() {
      var n = gw * gh, i, j, k, maxA = 0;
      if (hasPtr) {
        if (splash) { splat(splash.x, splash.y, SPLASH, 0, true); splash = null; }
        var sp = Math.abs(pvx) + Math.abs(pvy);
        if (sp > 1) splat(px, py, pvx * FORCE, pvy * FORCE, false);
        pvx *= 0.9; pvy *= 0.9; // the pointer's push fades when it stops moving
      }
      for (k = 0; k < n; k++) {
        vx[k] = (vx[k] - K * dx[k] * DT) * DAMP;
        vy[k] = (vy[k] - K * dy[k] * DT) * DAMP;
        dx[k] += vx[k] * DT; dy[k] += vy[k] * DT;
      }
      // light 3x3 blur so the field spreads like liquid
      for (j = 0; j < gh; j++) {
        var jm = j > 0 ? j - 1 : j, jp = j < gh - 1 ? j + 1 : j;
        for (i = 0; i < gw; i++) {
          var im = i > 0 ? i - 1 : i, ip = i < gw - 1 ? i + 1 : i;
          k = j * gw + i;
          var ax = (dx[jm * gw + im] + dx[jm * gw + i] + dx[jm * gw + ip] + dx[j * gw + im] + dx[j * gw + ip] +
                    dx[jp * gw + im] + dx[jp * gw + i] + dx[jp * gw + ip]) / 8;
          var ay = (dy[jm * gw + im] + dy[jm * gw + i] + dy[jm * gw + ip] + dy[j * gw + im] + dy[j * gw + ip] +
                    dy[jp * gw + im] + dy[jp * gw + i] + dy[jp * gw + ip]) / 8;
          tx[k] = dx[k] + (ax - dx[k]) * BLUR;
          ty[k] = dy[k] + (ay - dy[k]) * BLUR;
        }
      }
      for (k = 0; k < n; k++) {
        var a = tx[k], b = ty[k], m2 = a * a + b * b;
        if (m2 > MAX_DISP * MAX_DISP) { var s = MAX_DISP / Math.sqrt(m2); a *= s; b *= s; }
        dx[k] = a; dy[k] = b;
        var mm = Math.abs(a) + Math.abs(b) + Math.abs(vx[k]) + Math.abs(vy[k]);
        if (mm > maxA) maxA = mm;
      }
      return maxA;
    }

    function pack() {
      var n = gw * gh, c = 127 / MAX_DISP;
      for (var k = 0; k < n; k++) {
        bytes[k * 4] = Math.max(0, Math.min(255, Math.round(128 + dx[k] * c)));
        bytes[k * 4 + 1] = Math.max(0, Math.min(255, Math.round(128 + dy[k] * c)));
      }
    }

    function zeroField() {
      dx.fill(0); dy.fill(0); vx.fill(0); vy.fill(0);
      for (var k = 0; k < gw * gh; k++) { bytes[k * 4] = 128; bytes[k * 4 + 1] = 128; }
    }

    /* ---- Photo canvases ------------------------------------------------------- */
    function Photo(img) {
      this.img = img; this.ok = false; this.shown = false; this.fieldW = 0; this.fieldH = 0;
      this.w = 0; this.h = 0; this.ox = 0; this.oy = 0; this.dw = 1; this.dh = 1; this.cw = 0; this.ch = 0;
      var c = document.createElement('canvas');
      c.className = img.className ? img.className + ' water-photo' : 'water-photo';
      c.setAttribute('aria-hidden', 'true'); // no alt: the img keeps it
      c.style.cssText = img.style.cssText;
      this.canvas = c;
    }

    Photo.prototype.init = function () {
      var self = this, c = this.canvas, img = this.img;
      var gl = null;
      try {
        gl = c.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false }) ||
             c.getContext('experimental-webgl');
      } catch (e) { gl = null; }
      if (!gl) return false;
      this.gl = gl;
      function sh(type, src) {
        var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
      }
      var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
      if (!vs || !fs) return false;
      var prog = gl.createProgram();
      gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);
      this.prog = prog;
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      var names = ['uImg', 'uField', 'uRect', 'uCanvas', 'uDraw', 'uOff', 'uGrid', 'uCell', 'uMax', 'uSplit'];
      this.u = {};
      for (var i = 0; i < names.length; i++) this.u[names[i]] = gl.getUniformLocation(prog, names[i]);

      function tex(unit) {
        var t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
      }
      this.imgTex = tex(0);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); // throws if tainted
      } catch (e) { return false; }
      this.fieldTex = tex(1);
      gl.uniform1i(this.u.uImg, 0);
      gl.uniform1i(this.u.uField, 1);
      c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.fail(); });
      this.ok = true;
      return true;
    };

    Photo.prototype.geometry = function () {
      var c = this.canvas, img = this.img;
      var cw = c.offsetWidth, ch = c.offsetHeight;
      if (!cw || !ch || !img.naturalWidth) return false;
      var iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(cw / iw, ch / ih);
      this.dw = iw * s; this.dh = ih * s;
      var pos = (getComputedStyle(img).objectPosition || '50% 50%').split(/\s+/);
      function axis(v, free) {
        if (!v) return free * 0.5;
        if (v === 'left' || v === 'top') return 0;
        if (v === 'right' || v === 'bottom') return free;
        if (v === 'center') return free * 0.5;
        var n = parseFloat(v);
        if (isNaN(n)) return free * 0.5;
        return v.indexOf('%') > -1 ? free * n / 100 : n;
      }
      this.ox = axis(pos[0], cw - this.dw); this.oy = axis(pos[1] || pos[0], ch - this.dh);
      this.cw = cw; this.ch = ch;
      var dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      var bw = Math.max(1, Math.round(cw * dpr)), bh = Math.max(1, Math.round(ch * dpr));
      if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh; }
      return true;
    };

    // Draw one frame. `live` = field texture is current; flat frames upload the zeroed field.
    Photo.prototype.draw = function (rect) {
      if (!this.ok) return;
      var gl = this.gl, u = this.u;
      if (!this.geometry()) return;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.fieldTex);
      if (this.fieldW !== gw || this.fieldH !== gh) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gw, gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
        this.fieldW = gw; this.fieldH = gh;
      } else {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gw, gh, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      }
      rect = rect || this.canvas.getBoundingClientRect();
      gl.uniform4f(u.uRect, rect.left, rect.top, Math.max(rect.width, 1), Math.max(rect.height, 1));
      gl.uniform2f(u.uCanvas, this.cw, this.ch);
      gl.uniform2f(u.uDraw, this.dw, this.dh);
      gl.uniform2f(u.uOff, this.ox, this.oy);
      gl.uniform2f(u.uGrid, gw, gh);
      gl.uniform1f(u.uCell, CELL);
      gl.uniform1f(u.uMax, MAX_DISP);
      gl.uniform1f(u.uSplit, RGB_SPLIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!this.shown) { this.shown = true; this.img.classList.add('water-src-hidden'); }
    };

    Photo.prototype.fail = function () {
      this.ok = false; this.shown = false;
      this.img.classList.remove('water-src-hidden');
      if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
      if (this.mo) this.mo.disconnect();
      if (this.ro) this.ro.disconnect();
    };

    Photo.prototype.destroy = function () { this.fail(); };

    var photos = [];

    function addPhoto(img) {
      if (!img || !img.parentNode) return;
      var p = new Photo(img);
      photos.push(p);
      function begin() {
        if (dead || !img.naturalWidth) { p.fail(); return; }
        if (!p.init()) { p.fail(); return; }
        img.parentNode.insertBefore(p.canvas, img.nextSibling);
        p.mo = new MutationObserver(function () {
          p.canvas.style.cssText = img.style.cssText;
          drawFlatOrLive(p);
        });
        p.mo.observe(img, { attributes: true, attributeFilter: ['style'] });
        if (window.ResizeObserver) {
          p.ro = new ResizeObserver(function () { drawFlatOrLive(p); });
          p.ro.observe(p.canvas);
        }
        requestAnimationFrame(function () { if (!dead && p.ok) drawFlatOrLive(p); });
      }
      if (img.complete && img.naturalWidth) begin();
      else {
        img.addEventListener('load', begin, { once: true });
        img.addEventListener('error', function () { p.fail(); }, { once: true });
      }
    }

    function drawFlatOrLive(p) { if (p.ok) p.draw(); }

    function inView(rect) {
      return rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
    }

    /* ---- Loop ----------------------------------------------------------------- */
    function drawAll(onlyVisible) {
      for (var i = 0; i < photos.length; i++) {
        var p = photos[i];
        if (!p.ok) continue;
        var r = p.canvas.getBoundingClientRect(); // moves with scroll + parallax
        if (onlyVisible && !inView(r)) continue;
        p.draw(r);
      }
    }

    function frame(now) {
      raf = 0;
      if (dead) return;
      acc += Math.min((now - last) / 1000, 0.05); last = now;
      var steps = 0, maxA = 0;
      while (acc >= DT && steps < 3) { maxA = step(); acc -= DT; steps++; }
      if (acc > DT) acc = 0;
      pack();
      drawAll(true);
      if (maxA < 0.05 && Math.abs(pvx) + Math.abs(pvy) < 1) idleFor += steps * DT; else idleFor = 0;
      if (idleFor > 0.5) { zeroField(); drawAll(false); idleFor = 0; return; } // flat last frame, loop stops
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (raf || dead || document.hidden) return;
      last = performance.now(); acc = 0; idleFor = 0;
      raf = requestAnimationFrame(frame);
    }

    function onMove(e) {
      var now = e.timeStamp || performance.now();
      if (hasPtr) {
        var dt = Math.max(now - lastEvT, 4) / 1000;
        var ivx = (e.clientX - px) / dt, ivy = (e.clientY - py) / dt;
        var sp = Math.sqrt(ivx * ivx + ivy * ivy);
        if (sp > 4000) { ivx *= 4000 / sp; ivy *= 4000 / sp; }
        pvx = pvx * 0.6 + ivx * 0.4; pvy = pvy * 0.6 + ivy * 0.4;
      }
      px = e.clientX; py = e.clientY; lastEvT = now; hasPtr = true;
      start();
    }

    function onDown(e) {
      px = e.clientX; py = e.clientY; lastEvT = e.timeStamp || performance.now(); hasPtr = true;
      splash = { x: px, y: py };
      start();
    }

    function onResize() {
      allocField();
      for (var i = 0; i < photos.length; i++) if (photos[i].ok) photos[i].draw();
    }

    function onVis() {
      if (document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        zeroField(); drawAll(false);
      }
    }

    allocField();
    var imgs = [document.querySelector('.hero__img'), document.querySelector('.contact__bg')];
    var any = false;
    for (var q = 0; q < imgs.length; q++) if (imgs[q]) { addPhoto(imgs[q]); any = true; }
    if (!any) return null;

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVis);

    return {
      destroy: function () {
        dead = true;
        if (raf) cancelAnimationFrame(raf);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerdown', onDown);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVis);
        for (var i = 0; i < photos.length; i++) photos[i].destroy();
      }
    };
  }

export const PageRipple = { mount };
