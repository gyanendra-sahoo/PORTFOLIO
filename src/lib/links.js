import { SITE_CONFIG as cfg } from '../config.js';

/* Resolve a data-link key (email, linkedin, github, resume, projectN-repo|demo)
   to its URL, or null when not configured. Mirrors the original resolveLink(). */
export function resolveLink(key) {
  if (key === 'email') return cfg.email ? 'mailto:' + cfg.email : null;
  if (key === 'linkedin') return cfg.linkedin || null;
  if (key === 'github') return cfg.github || null;
  if (key === 'resume') return cfg.resumeUrl || null;
  const m = /^(project\d+)-(repo|demo)$/.exec(key);
  if (m) {
    const p = cfg.projects && cfg.projects[m[1]];
    return (p && p[m[2]]) || null;
  }
  return null;
}

/* Props for a link element, applying the same rules as applyLinks() in main.js.
   kind: 'pill' (button-style link) or 'clink' (contact row link).
   Returns { href, className, text, extra } where extra are DOM attributes. */
export function linkProps(key, { kind, className, text, id }) {
  const url = resolveLink(key);

  // Header résumé pill: never a dead button — falls back to the contact section
  if (id === 'header-resume' && !url) {
    return { href: '#contact', className, text: 'Contact', extra: {} };
  }

  if (url) {
    const extra = {};
    if (key === 'resume') {
      extra.download = '';
    } else if (key !== 'email') {
      extra.target = '_blank';
      extra.rel = 'noopener';
    }
    const t = key === 'email' && cfg.email && kind === 'clink' ? cfg.email : text;
    return { href: url, className, text: t, extra };
  }

  // Not configured
  if (kind === 'pill') {
    const cls = className
      .replace(/\bpill--(light|accent|ghost)\b/g, '')
      .trim() + ' is-pending pill--disabled';
    return {
      href: undefined, className: cls, text,
      extra: { 'aria-disabled': 'true', role: 'link', title: 'Link to be added' }
    };
  }
  return {
    href: undefined,
    className: className + ' is-pending',
    text: text + ' — to be added',
    extra: { 'aria-disabled': 'true', role: 'link' }
  };
}
