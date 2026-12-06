/* ==========================================================================
   Gyanendra Sahoo portfolio — main.js
   Theme, clock, text fitting/splitting, reveals, statement scroll, header,
   menu, accordion, sim wiring, config links, contact form.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var cfg = window.SITE_CONFIG || {};

  /* ---------------------------------------------------------------- Theme */
  var themeBtn = $('.theme-toggle');

  function currentTheme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

  function reflectTheme() {
    if (!themeBtn) return;
    themeBtn.setAttribute('aria-label', currentTheme() === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  }

  function setTheme(t) {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('gs-theme', t); } catch (e) { /* storage unavailable */ }
    reflectTheme();
    doc.dispatchEvent(new CustomEvent('themechange'));
  }

  reflectTheme();
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      setTheme(currentTheme() === 'light' ? 'dark' : 'light');
    });
  }

  /* ---------------------------------------------------------------- Clock */
  var clockEls = $$('.clock');
  var fmt;
  try {
    fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata', hourCycle: 'h23',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  } catch (e) { fmt = null; }

  function tick() {
    var d = new Date();
    var s = fmt ? fmt.format(d) : d.toTimeString().slice(0, 8);
    clockEls.forEach(function (el) { el.textContent = s; });
  }
  tick();
  setInterval(tick, 1000);

  /* ------------------------------------------------------------ Fit text */
  function fitText(el, target, min, max) {
    if (!el || !target) return;
    el.style.fontSize = '100px';
    var w = el.offsetWidth;
    if (!w) { el.style.fontSize = ''; return; }
    var size = Math.max(min || 40, Math.min(max || 320, 100 * target / w));
    el.style.fontSize = size.toFixed(2) + 'px';
  }

  var heroTitle = $('#hero-title');
  var heroHead = $('.hero__head');

  function fitAll() {
    if (heroTitle && heroHead) {
      var cs = getComputedStyle(heroHead);
      var target = heroHead.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var lines = $$('.line', heroTitle);
      if (window.innerWidth < 700) {
        heroTitle.style.fontSize = '';
        lines.forEach(function (l) { fitText(l, target, 40, 320); });
      } else {
        lines.forEach(function (l) { l.style.fontSize = ''; });
        fitText(heroTitle, target, 40, 320);
      }
      var heroEl = heroTitle.closest('.hero');
      var subEl = $('.hero__sub', heroEl);
      if (heroEl && subEl) {
        // layout positions (ignore transforms) so moving a tagline in the editor never drags the photo
        var top = heroHead.offsetTop + subEl.offsetTop + subEl.offsetHeight - 8;
        heroEl.style.setProperty('--hero-img-top', Math.max(0, Math.round(top)) + 'px');
      }
    }
  }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { fitAll(); onScroll(); }, 100);
  });

  /* -------------------------------------------------------- Char splitting */
  function splitChars(el, opts) {
    if (el.getAttribute('data-split-done')) return;
    el.setAttribute('data-split-done', '1');
    var label = !(opts && opts.label === false);
    var plain = el.textContent.replace(/\s+/g, ' ').trim();
    var isHeading = /^H[1-6]$/.test(el.tagName);
    var i = 0;

    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          n.nodeValue.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(' ')); return; }
            var word = doc.createElement('span');
            word.className = 'word';
            word.setAttribute('aria-hidden', 'true');
            Array.prototype.forEach.call(part, function (c) {
              var s = doc.createElement('span');
              s.className = 'ch';
              s.style.setProperty('--i', i++);
              s.textContent = c;
              word.appendChild(s);
            });
            frag.appendChild(word);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !n.matches('sup, .ch, .word')) {
          walk(n);
        }
      });
    }
    walk(el);

    if (label) {
      if (isHeading) {
        if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', plain);
      } else {
        var sr = doc.createElement('span');
        sr.className = 'sr-only';
        sr.textContent = plain;
        el.insertBefore(sr, el.firstChild);
      }
    }
  }

  $$('[data-split]').forEach(function (el) {
    var lines = $$('.feat__line', el);
    if (lines.length) {
      if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
      lines.forEach(function (l) { splitChars(l, { label: false }); });
    } else {
      splitChars(el);
    }
  });

  /* --------------------------------------------------------------- Reveals */
  var revealEls = $$('[data-reveal]').filter(function (el) { return !el.hasAttribute('data-intro'); });

  // stagger index for children-based variants
  $$('[data-reveal="rows"]').forEach(function (el) {
    Array.prototype.forEach.call(el.children, function (c, idx) { c.style.setProperty('--i', idx); });
  });

  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var makeIO = function (threshold) {
      return new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('is-in'); obs.unobserve(e.target); }
        });
      }, { threshold: threshold, rootMargin: '0px 0px -10% 0px' });
    };
    var ioDefault = makeIO(0.2);
    var ioByT = {};
    revealEls.forEach(function (el) {
      var t = parseFloat(el.getAttribute('data-threshold'));
      if (t) { (ioByT[t] = ioByT[t] || makeIO(t)).observe(el); } else { ioDefault.observe(el); }
    });
  }

  /* ------------------------------------------------------------- Intro */
  var hero = $('#home');
  try { window.PageRipple && window.PageRipple.mount(); } catch (e) { /* no photo distortion */ }
  var heroMedia = $('#hero-media');

  function playIntro() {
    fitAll();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        doc.body.classList.add('is-loaded');
        if (hero) hero.classList.add('is-in');
        if (heroTitle) heroTitle.classList.add('is-in');
      });
    });
  }

  fitAll();
  var introDone = false;
  function startOnce() { if (introDone) return; introDone = true; playIntro(); }
  if (doc.fonts && doc.fonts.ready) {
    doc.fonts.ready.then(function () { fitAll(); startOnce(); });
    setTimeout(function () { fitAll(); startOnce(); }, 1500);
  } else {
    startOnce();
  }
  window.addEventListener('load', function () { fitAll(); });

  /* ------------------------------------------------ Statement scroll words */
  var stmt = $('.statement__text');
  var stmtWords = [];
  if (stmt) {
    var frag = doc.createDocumentFragment();
    stmt.textContent.trim().split(/\s+/).forEach(function (w, idx, arr) {
      var s = doc.createElement('span');
      s.className = 'w';
      s.textContent = w;
      stmtWords.push(s);
      frag.appendChild(s);
      if (idx < arr.length - 1) frag.appendChild(doc.createTextNode(' '));
    });
    stmt.textContent = '';
    stmt.appendChild(frag);
  }

  function updateStatement() {
    if (!stmt) return;
    var vh = window.innerHeight;
    var r = stmt.getBoundingClientRect();
    if (reduce) { stmtWords.forEach(function (w) { w.classList.add('is-lit'); }); return; }
    if (r.bottom < -vh || r.top > vh * 2) return;
    var p = Math.min(1, Math.max(0, (0.85 * vh - r.top) / (r.height + 0.35 * vh)));
    var n = stmtWords.length;
    for (var i = 0; i < n; i++) {
      var lit = (i / n) < p;
      if (stmtWords[i]._lit !== lit) { stmtWords[i]._lit = lit; stmtWords[i].classList.toggle('is-lit', lit); }
    }
  }

  /* ------------------------------------------------- Header + parallax */
  var header = $('#site-header');
  var contactSec = $('#contact');
  var menuOpen = false;

  function updateHeader() {
    if (!header) return;
    var y = window.scrollY || window.pageYOffset;
    header.classList.toggle('is-scrolled', y > 40);
    var over = false;
    if (!menuOpen) {
      if (hero && hero.getBoundingClientRect().bottom > 36) over = true;
      if (contactSec) {
        var cr = contactSec.getBoundingClientRect();
        if (cr.top < 36 && cr.bottom > 36) over = true;
      }
    }
    header.classList.toggle('on-dark', over);
  }

  var contactMedia = $('.contact__media');
  var mqDesk = window.matchMedia('(min-width: 760px)');
  function updateContactParallax() {
    if (reduce || !contactMedia || !contactSec) return;
    if (!mqDesk.matches) { contactMedia.style.transform = ''; return; }
    var r = contactSec.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    contactMedia.style.transform = 'translate3d(0,' + (r.top * -0.08).toFixed(1) + 'px,0)';
  }

  function updateParallax() {
    updateContactParallax();
    if (reduce || !heroMedia || !hero) return;
    var y = window.scrollY || window.pageYOffset;
    if (y > hero.offsetHeight + 40) return;
    heroMedia.style.transform = 'translate3d(0,' + (y * 0.12).toFixed(1) + 'px,0)';
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      updateHeader();
      updateParallax();
      updateStatement();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  updateHeader();
  updateStatement();

  /* ------------------------------------------------------------------ Menu */
  var menu = $('#menu');
  var menuBtn = $('.menu-btn');
  var menuLabel = $('.menu-btn__label');
  var lastFocus = null;

  if (menu) menu.inert = true;

  function setMenu(open) {
    if (!menu || !menuBtn) return;
    menuOpen = open;
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (menuLabel) menuLabel.textContent = open ? 'CLOSE' : 'MENU';
    updateHeader();
    if (open) {
      lastFocus = doc.activeElement;
      var first = $('.menu__list a', menu);
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 30);
    } else {
      menuBtn.focus({ preventScroll: true });
    }
  }

  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!menuOpen); });

  if (menu) {
    $$('.menu__list a', menu).forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        var target = id && id.charAt(0) === '#' ? $(id) : null;
        if (!target) return;
        e.preventDefault();
        setMenu(false);
        target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        try { history.replaceState(null, '', id); } catch (err) { /* ignore */ }
      });
    });
  }

  doc.addEventListener('keydown', function (e) {
    if (!menuOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); setMenu(false); return; }
    if (e.key === 'Tab') {
      var items = $$('.menu__list a', menu);
      items.push(menuBtn);
      var idx = items.indexOf(doc.activeElement);
      if (e.shiftKey) {
        if (idx <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
      } else if (idx === -1 || idx === items.length - 1) {
        e.preventDefault(); items[0].focus();
      }
    }
  });

  /* ------------------------------------------------------ Projects accordion */
  $$('.proj').forEach(function (li) {
    var btn = $('.proj-row', li);
    var panel = $('.proj-panel', li);
    if (!btn || !panel) return;

    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      if (!open) {
        panel.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
        if (reduce) { li.classList.add('is-open'); return; }
        void panel.offsetHeight; // commit 0fr state before expanding
        li.classList.add('is-open');
      } else {
        btn.setAttribute('aria-expanded', 'false');
        li.classList.remove('is-open');
        if (reduce) { panel.hidden = true; return; }
        var done = function () {
          panel.removeEventListener('transitionend', onEnd);
          clearTimeout(fallback);
          if (btn.getAttribute('aria-expanded') === 'false') panel.hidden = true;
        };
        var onEnd = function (ev) { if (ev.target === panel) done(); };
        var fallback = setTimeout(done, 450);
        panel.addEventListener('transitionend', onEnd);
      }
    });
  });

  /* -------------------------------------------------------- Simulation */
  (function wireSim() {
    var canvas = $('.sim__canvas');
    var playBtn = $('.sim__play');
    if (!canvas || !playBtn) return;
    var sim = null;
    try {
      if (window.RateLimiterSim && typeof window.RateLimiterSim.mount === 'function') {
        sim = window.RateLimiterSim.mount(canvas);
      }
    } catch (err) { sim = null; }

    if (!sim) { playBtn.hidden = true; return; }

    function reflect(playing) {
      playBtn.classList.toggle('is-playing', playing);
      playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      playBtn.setAttribute('aria-label', playing ? 'Pause simulation' : 'Play simulation');
    }
    playBtn.addEventListener('click', function () {
      var playing = sim.toggle();
      reflect(typeof playing === 'boolean' ? playing : sim.isPlaying());
    });
    doc.addEventListener('themechange', function () {
      if (typeof sim.refreshColors === 'function') sim.refreshColors();
    });
  })();

  /* ------------------------------------------------------ Links / config */
  function resolveLink(key) {
    if (key === 'email') return cfg.email ? 'mailto:' + cfg.email : null;
    if (key === 'linkedin') return cfg.linkedin || null;
    if (key === 'github') return cfg.github || null;
    if (key === 'resume') return cfg.resumeUrl || null;
    var m = /^(project\d+)-(repo|demo)$/.exec(key);
    if (m) {
      var p = cfg.projects && cfg.projects[m[1]];
      return (p && p[m[2]]) || null;
    }
    return null;
  }

  function applyLinks() {
    $$('[data-link]').forEach(function (el) {
      var key = el.getAttribute('data-link');
      var url = resolveLink(key);
      var textEl = $('.lnk__text', el) || el;
      var original = el.getAttribute('data-orig') || textEl.textContent;
      el.setAttribute('data-orig', original);

      // Header résumé pill: never a dead button
      if (el.id === 'header-resume' && !url) {
        textEl.textContent = 'Contact';
        el.setAttribute('href', '#contact');
        return;
      }

      if (url) {
        el.setAttribute('href', url);
        el.removeAttribute('aria-disabled');
        el.removeAttribute('role');
        el.classList.remove('is-pending');
        if (key === 'resume') {
          el.setAttribute('download', '');
        } else if (key !== 'email') {
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener');
        }
        if (key === 'email' && cfg.email && $('.lnk__text', el)) textEl.textContent = cfg.email;
      } else {
        el.removeAttribute('href');
        el.setAttribute('aria-disabled', 'true');
        el.setAttribute('role', 'link');
        el.classList.add('is-pending');
        if (el.classList.contains('pill')) {
          el.classList.remove('pill--light', 'pill--accent', 'pill--ghost');
          el.classList.add('pill--disabled');
          el.setAttribute('title', 'Link to be added');
        } else {
          textEl.textContent = original + ' — to be added';
        }
      }
    });
  }
  applyLinks();

  /* ------------------------------------------------------- Message dialog */
  var msgDlg = $('#message-dialog');
  var msgBtn = $('#open-message');
  if (msgDlg && msgBtn && typeof msgDlg.showModal === 'function') {
    msgBtn.addEventListener('click', function () { msgDlg.showModal(); });
    $('.msg-close', msgDlg).addEventListener('click', function () { msgDlg.close(); });
    msgDlg.addEventListener('click', function (e) { if (e.target === msgDlg) msgDlg.close(); });
    msgDlg.addEventListener('close', function () { msgBtn.focus(); });
  } else if (msgBtn) {
    msgBtn.addEventListener('click', function () { var m = cfg.email; if (m) window.location.href = 'mailto:' + m; });
  }

  /* ---------------------------------------------------------- Contact form */
  var form = $('#contact-form');
  if (form) {
    var status = $('.form-status', form);
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    var setStatus = function (msg, kind) {
      status.textContent = msg;
      status.classList.toggle('is-ok', kind === 'ok');
      status.classList.toggle('is-err', kind === 'err');
    };

    var setError = function (field, msg) {
      var err = $('#err-' + field.name);
      if (msg) {
        field.setAttribute('aria-invalid', 'true');
        if (err) { err.textContent = msg; err.hidden = false; }
      } else {
        field.removeAttribute('aria-invalid');
        if (err) { err.textContent = ''; err.hidden = true; }
      }
    };

    var validate = function () {
      var firstBad = null;
      var checks = {
        name: function (v) { return v ? '' : 'Please enter your name.'; },
        email: function (v) { return !v ? 'Please enter your email.' : (emailRe.test(v) ? '' : 'Please enter a valid email address.'); },
        message: function (v) { return v ? '' : 'Please write a message.'; }
      };
      Object.keys(checks).forEach(function (k) {
        var f = form.elements[k];
        var msg = checks[k](f.value.trim());
        setError(f, msg);
        if (msg && !firstBad) firstBad = f;
      });
      if (firstBad) firstBad.focus();
      return !firstBad;
    };

    $$('input, textarea', form).forEach(function (f) {
      f.addEventListener('input', function () { if (f.getAttribute('aria-invalid')) setError(f, ''); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      setStatus('', '');
      if (!validate()) return;
      var data = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        subject: form.elements.subject.value.trim(),
        message: form.elements.message.value.trim()
      };

      if (cfg.formEndpoint) {
        setStatus('Sending…', '');
        fetch(cfg.formEndpoint, {
          method: 'POST',
          headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        }).then(function (res) {
          if (!res.ok) throw new Error('bad status');
          setStatus('Thanks — your message was sent.', 'ok');
          form.reset();
        }).catch(function () {
          setStatus('Something went wrong. Please email instead.', 'err');
        });
      } else if (cfg.email) {
        var subject = data.subject || ('Portfolio message from ' + data.name);
        var body = data.message + '\n\n— ' + data.name + ' (' + data.email + ')';
        setStatus('Opening your email app…', 'ok');
        window.location.href = 'mailto:' + cfg.email +
          '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      } else {
        setStatus("The contact form isn't connected yet — links coming soon.", 'err');
      }
    });
  }
})();
