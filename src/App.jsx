import { useEffect, useRef, useState } from 'react';
import { SkipLink, Header, Menu } from './components/Chrome.jsx';
import Hero from './components/Hero.jsx';
import { About, Skills, Timeline, Achievements } from './components/Sections.jsx';
import Featured from './components/Featured.jsx';
import Projects from './components/Projects.jsx';
import Contact from './components/Contact.jsx';
import { useClock, useReveals, useTheme, prefersReduced } from './lib/hooks.js';
import { PageRipple } from './lib/pageRipple.js';

export default function App() {
  const [theme, setTheme] = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [onDark, setOnDark] = useState(true);
  const menuRef = useRef(null);
  const menuBtnRef = useRef(null);
  const menuMounted = useRef(false);

  useClock();
  useReveals();

  /* Photo distortion on the hero and contact photos (pageRipple.js) */
  useEffect(() => {
    let ripple = null;
    try { ripple = PageRipple.mount(); } catch (e) { ripple = null; }
    return () => { if (ripple) ripple.destroy(); };
  }, []);

  /* Menu: inert + html.menu-open, focus handoff, Escape / Tab trap */
  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    menu.inert = !menuOpen;
    document.documentElement.classList.toggle('menu-open', menuOpen);
    if (!menuMounted.current) { menuMounted.current = true; return; }
    if (menuOpen) {
      const first = menu.querySelector('.menu__list a');
      const t = setTimeout(() => { if (first) first.focus({ preventScroll: true }); }, 30);
      return () => clearTimeout(t);
    }
    if (menuBtnRef.current) menuBtnRef.current.focus({ preventScroll: true });
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); setMenuOpen(false); return; }
      if (e.key === 'Tab') {
        const items = Array.from(menuRef.current.querySelectorAll('.menu__list a'));
        items.push(menuBtnRef.current);
        const idx = items.indexOf(document.activeElement);
        if (e.shiftKey) {
          if (idx <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
        } else if (idx === -1 || idx === items.length - 1) {
          e.preventDefault(); items[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const onNavigate = (e, id) => {
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    setMenuOpen(false);
    target.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
    try { history.replaceState(null, '', '#' + id); } catch (err) { /* ignore */ }
  };

  /* Header state, hero + contact parallax, statement lighting, on scroll/resize */
  useEffect(() => {
    const reduce = prefersReduced();
    const hero = document.getElementById('home');
    const heroMedia = document.getElementById('hero-media');
    const contactSec = document.getElementById('contact');
    const contactMedia = document.querySelector('.contact__media');
    const stmt = document.querySelector('.statement__text');
    const stmtWords = stmt ? Array.from(stmt.querySelectorAll('.w')) : [];
    const mqDesk = window.matchMedia('(min-width: 760px)');

    const updateHeader = () => {
      const y = window.scrollY || window.pageYOffset;
      setScrolled(y > 40);
      let over = false;
      if (!menuOpen) {
        if (hero && hero.getBoundingClientRect().bottom > 36) over = true;
        if (contactSec) {
          const cr = contactSec.getBoundingClientRect();
          if (cr.top < 36 && cr.bottom > 36) over = true;
        }
      }
      setOnDark(over);
    };

    const updateContactParallax = () => {
      if (reduce || !contactMedia || !contactSec) return;
      if (!mqDesk.matches) { contactMedia.style.transform = ''; return; }
      const r = contactSec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      contactMedia.style.transform = 'translate3d(0,' + (r.top * -0.08).toFixed(1) + 'px,0)';
    };

    const updateParallax = () => {
      updateContactParallax();
      if (reduce || !heroMedia || !hero) return;
      const y = window.scrollY || window.pageYOffset;
      if (y > hero.offsetHeight + 40) return;
      heroMedia.style.transform = 'translate3d(0,' + (y * 0.12).toFixed(1) + 'px,0)';
    };

    const updateStatement = () => {
      if (!stmt) return;
      const vh = window.innerHeight;
      const r = stmt.getBoundingClientRect();
      if (reduce) { stmtWords.forEach((w) => w.classList.add('is-lit')); return; }
      if (r.bottom < -vh || r.top > vh * 2) return;
      const p = Math.min(1, Math.max(0, (0.85 * vh - r.top) / (r.height + 0.35 * vh)));
      const n = stmtWords.length;
      for (let i = 0; i < n; i++) {
        const lit = (i / n) < p;
        if (stmtWords[i]._lit !== lit) { stmtWords[i]._lit = lit; stmtWords[i].classList.toggle('is-lit', lit); }
      }
    };

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        updateHeader();
        updateParallax();
        updateStatement();
      });
    };
    let resizeTimer;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { updateHeader(); updateParallax(); updateStatement(); }, 100);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    updateHeader();
    updateStatement();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      clearTimeout(resizeTimer);
    };
  }, [menuOpen]);

  return (
    <>
      <SkipLink />
      <Header
        theme={theme}
        onToggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((o) => !o)}
        scrolled={scrolled}
        onDark={onDark}
        menuBtnRef={menuBtnRef}
      />
      <Menu open={menuOpen} menuRef={menuRef} onNavigate={onNavigate} />

      <main id="main">
        <Hero />
        <About />
        <Skills />
        <Timeline />
        <Featured />
        <Projects />
        <Achievements />
      </main>

      <Contact />
    </>
  );
}
