import { PillLink } from './shared.jsx';

export const NAV = [
  ['home', 'Home'], ['about', 'About'], ['skills', 'Skills'], ['experience', 'Experience'],
  ['featured', 'Projects'], ['education', 'Education'], ['achievements', 'Achievements'], ['contact', 'Contact']
];

export function SkipLink() {
  return <a className="skip-link" href="#main">Skip to content</a>;
}

export function Header({ theme, onToggleTheme, menuOpen, onToggleMenu, scrolled, onDark, menuBtnRef }) {
  return (
    <header className={`site-header${onDark ? ' on-dark' : ''}${scrolled ? ' is-scrolled' : ''}`} id="site-header">
      <div className="site-header__left">
        <span className="label clock-label">GMT+5:30 // BENGALURU</span>
        <time className="clock" aria-label="Current time in Bengaluru">--:--:--</time>
      </div>

      <button ref={menuBtnRef} className="menu-btn" type="button"
        aria-expanded={menuOpen} aria-controls="menu" onClick={onToggleMenu}>
        <span className="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        <span className="menu-btn__label">{menuOpen ? 'CLOSE' : 'MENU'}</span>
      </button>

      <div className="site-header__right">
        <button className="theme-toggle" type="button"
          aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
          onClick={onToggleTheme}>
          <svg className="icon-sun" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
          <svg className="icon-moon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>
        </button>
        <PillLink id="header-resume" linkKey="resume" variant="light" text="Résumé" wrapText />
      </div>
    </header>
  );
}

export function Menu({ open, menuRef, onNavigate }) {
  return (
    <div className={`menu${open ? ' is-open' : ''}`} id="menu" role="dialog" aria-modal="true" aria-label="Site menu" ref={menuRef}>
      <nav className="menu__inner" aria-label="Primary">
        <ol className="menu__list">
          {NAV.map(([id, label], idx) => (
            <li key={id}>
              <a href={`#${id}`} onClick={(e) => onNavigate(e, id)}>
                <span className="menu__num">{String(idx + 1).padStart(2, '0')}</span>
                <span className="menu__label">{label}</span>
              </a>
            </li>
          ))}
        </ol>
        <div className="menu__foot">
          <span className="label">// NAVIGATION</span>
          <span className="menu__clock"><span className="label clock-label">GMT+5:30 // BENGALURU</span> <time className="clock">--:--:--</time></span>
        </div>
      </nav>
    </div>
  );
}
