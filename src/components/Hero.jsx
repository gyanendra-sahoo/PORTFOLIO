import { useEffect, useRef } from 'react';
import { Words, PillLink } from './shared.jsx';

/* Hero: photo, name, intro animation and fit-to-width sizing (fitAll in main.js). */
export default function Hero() {
  const heroRef = useRef(null);
  const titleRef = useRef(null);
  const headRef = useRef(null);
  const subRef = useRef(null);

  useEffect(() => {
    const hero = heroRef.current;
    const heroTitle = titleRef.current;
    const heroHead = headRef.current;
    const sub = subRef.current;

    const fitText = (el, target, min, max) => {
      if (!el || !target) return;
      el.style.fontSize = '100px';
      const w = el.offsetWidth;
      if (!w) { el.style.fontSize = ''; return; }
      const size = Math.max(min || 40, Math.min(max || 320, 100 * target / w));
      el.style.fontSize = size.toFixed(2) + 'px';
    };

    const fitAll = () => {
      const cs = getComputedStyle(heroHead);
      const target = heroHead.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const lines = heroTitle.querySelectorAll('.line');
      if (window.innerWidth < 700) {
        heroTitle.style.fontSize = '';
        lines.forEach((l) => fitText(l, target, 40, 320));
      } else {
        lines.forEach((l) => { l.style.fontSize = ''; });
        fitText(heroTitle, target, 40, 320);
      }
      // layout positions (ignore transforms) so moving a tagline never drags the photo
      const top = heroHead.offsetTop + sub.offsetTop + sub.offsetHeight - 8;
      hero.style.setProperty('--hero-img-top', Math.max(0, Math.round(top)) + 'px');
    };

    fitAll();

    let introDone = false;
    const playIntro = () => {
      fitAll();
      requestAnimationFrame(() => requestAnimationFrame(() => {
        document.body.classList.add('is-loaded');
        hero.classList.add('is-in');
        heroTitle.classList.add('is-in');
      }));
    };
    const startOnce = () => { if (introDone) return; introDone = true; playIntro(); };

    let fallbackTimer = null;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { fitAll(); startOnce(); });
      fallbackTimer = setTimeout(() => { fitAll(); startOnce(); }, 1500);
    } else {
      startOnce();
    }

    const onLoad = () => fitAll();
    window.addEventListener('load', onLoad);

    let resizeTimer;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(fitAll, 100);
    };
    window.addEventListener('resize', onResize);

    return () => {
      clearTimeout(fallbackTimer);
      clearTimeout(resizeTimer);
      window.removeEventListener('load', onLoad);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <section id="home" className="hero on-dark" aria-label="Introduction" ref={heroRef}>
      <div className="hero__media" id="hero-media">
        <img className="hero__img" src="assets/img/hero.webp" width="2000" height="1116"
          alt="Portrait of Gyanendra Sahoo wearing over-ear headphones, lit by blue light streaks" fetchPriority="high" />
      </div>

      <div className="hero__head" ref={headRef}>
        <h1 className="display hero__title" id="hero-title" aria-label="Gyanendra Sahoo"
          data-reveal="smear" data-intro ref={titleRef}>
          <span className="line"><span className="w-bold"><Words text="Gyanendra" start={0} /></span></span>
          <span className="line"><span className="w-thin"><Words text="Sahoo" start={9} /></span><sup className="mark">SWE</sup></span>
        </h1>
        <div className="hero__sub fade-up" ref={subRef}>
          <span className="label label--on-photo">Software Engineer — Java Backend &amp; Full-Stack</span>
          <span className="label label--on-photo">[ TCS // DIGITAL ENGINEER ]</span>
        </div>
      </div>

      <div className="hero__bottom fade-up">
        <ul className="bullets">
          <li>Java, Spring Boot and Node.js — REST APIs and backend systems.</li>
          <li>Digital Engineer at Tata Consultancy Services // Bengaluru, India</li>
        </ul>
        <a className="pill pill--light" href="#featured">See projects</a>
      </div>
    </section>
  );
}
