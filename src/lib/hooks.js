import { useEffect, useRef, useState } from 'react';

export const prefersReduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Live Asia/Kolkata clock. Writes into every .clock element, like main.js. */
export function useClock() {
  useEffect(() => {
    let fmt = null;
    try {
      fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata', hourCycle: 'h23',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
    } catch (e) { fmt = null; }
    const tick = () => {
      const d = new Date();
      const s = fmt ? fmt.format(d) : d.toTimeString().slice(0, 8);
      document.querySelectorAll('.clock').forEach((el) => { el.textContent = s; });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
}

/* Scroll-reveal for every [data-reveal] element (except data-intro), as in main.js.
   Adds .is-in once the element is on screen. Also sets --i on [data-reveal="rows"] children. */
export function useReveals() {
  useEffect(() => {
    const doc = document;
    const all = Array.prototype.slice.call(doc.querySelectorAll('[data-reveal]'))
      .filter((el) => !el.hasAttribute('data-intro'));

    doc.querySelectorAll('[data-reveal="rows"]').forEach((el) => {
      Array.prototype.forEach.call(el.children, (c, idx) => c.style.setProperty('--i', idx));
    });

    if (prefersReduced() || !('IntersectionObserver' in window)) {
      all.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const makeIO = (threshold) => new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); obs.unobserve(e.target); }
      });
    }, { threshold, rootMargin: '0px 0px -10% 0px' });

    const ioDefault = makeIO(0.2);
    const ioByT = {};
    all.forEach((el) => {
      const t = parseFloat(el.getAttribute('data-threshold'));
      if (t) { (ioByT[t] = ioByT[t] || makeIO(t)).observe(el); } else { ioDefault.observe(el); }
    });
    return () => {
      ioDefault.disconnect();
      Object.keys(ioByT).forEach((k) => ioByT[k].disconnect());
    };
  }, []);
}

/* Theme state, persisted to localStorage, mirrored onto <html data-theme>.
   Dispatches a 'themechange' event on document, as the original did. */
export function useTheme() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
  const first = useRef(true);
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (first.current) { first.current = false; return; }
    try { localStorage.setItem('gs-theme', theme); } catch (e) { /* storage unavailable */ }
    document.dispatchEvent(new CustomEvent('themechange'));
  }, [theme]);
  return [theme, setTheme];
}
