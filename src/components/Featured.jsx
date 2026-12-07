import { useEffect, useRef, useState } from 'react';
import { Words } from './shared.jsx';
import { RateLimiterSim } from '../lib/rateLimiterSim.js';

/* Featured project: the token-bucket rate limiter simulation on a canvas. */
export default function Featured() {
  const canvasRef = useRef(null);
  const simRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [simOk, setSimOk] = useState(true);

  useEffect(() => {
    let sim = null;
    try {
      sim = RateLimiterSim.mount(canvasRef.current);
    } catch (err) { sim = null; }
    if (!sim) { setSimOk(false); return; }
    simRef.current = sim;

    const onTheme = () => { if (typeof sim.refreshColors === 'function') sim.refreshColors(); };
    document.addEventListener('themechange', onTheme);
    return () => {
      document.removeEventListener('themechange', onTheme);
      sim.destroy();
      simRef.current = null;
    };
  }, []);

  const onPlay = () => {
    const sim = simRef.current;
    if (!sim) return;
    const p = sim.toggle();
    setPlaying(typeof p === 'boolean' ? p : sim.isPlaying());
  };

  return (
    <section id="featured" className="section featured">
      <div className="featured__meta label" data-reveal="up">
        <span>Featured Project &amp; Live Simulation</span>
        <span>NODE.JS · EXPRESS · REDIS // INDIVIDUAL PROJECT</span>
      </div>

      <h2 className="feat-title" aria-label="Rate Limiter" data-reveal="blur">
        <span className="feat__line" style={{ '--base': '0ms', '--step': '40ms' }}><Words text="RATE" /></span>
        <span className="feat__line" style={{ '--base': '300ms', '--step': '60ms' }}><Words text="LIMITER" /></span>
      </h2>

      <div className="sim-wrap" data-reveal="up">
        <div className="sim">
          <canvas className="sim__canvas" ref={canvasRef} aria-label="Animated token-bucket rate limiter simulation"></canvas>
          <button className={`sim__play${playing ? ' is-playing' : ''}`} type="button"
            aria-label={playing ? 'Pause simulation' : 'Play simulation'}
            aria-pressed={playing} hidden={!simOk} onClick={onPlay}>
            <svg className="sim__icon-play" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><path d="M20 10 L54 32 L20 54 Z" fill="#fff"/></svg>
            <svg className="sim__icon-pause" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1" fill="#fff"/><rect x="14" y="4" width="5" height="16" rx="1" fill="#fff"/></svg>
          </button>
        </div>
      </div>

      <div className="featured__caption" data-reveal="up">
        <p className="featured__cta">Run the token-bucket simulation</p>
        <p className="featured__note">Illustrative demo — not production metrics</p>
      </div>
    </section>
  );
}
