import { linkProps } from '../lib/links.js';

/* Splits text into word and character spans, like splitChars() in main.js.
   Each character gets --i (its index), used for staggered reveal delays. */
export function Words({ text, start = 0 }) {
  let i = start;
  return text.split(/(\s+)/).filter(Boolean).map((part, k) => {
    if (/^\s+$/.test(part)) return ' ';
    return (
      <span key={k} className="word" aria-hidden="true">
        {Array.from(part).map((c, j) => (
          <span key={j} className="ch" style={{ '--i': i++ }}>{c}</span>
        ))}
      </span>
    );
  });
}

/* Pill-style link (header résumé, project GitHub / Live demo). */
export function PillLink({ linkKey, variant = 'light', text, id, wrapText = false }) {
  const p = linkProps(linkKey, { kind: 'pill', className: `pill pill--${variant}`, text, id });
  return (
    <a className={p.className} id={id} href={p.href} {...p.extra}>
      {wrapText ? <span className="lnk__text">{p.text}</span> : p.text}
    </a>
  );
}

/* Contact row link with the ↗ arrow. */
export function ContactLink({ linkKey, text }) {
  const p = linkProps(linkKey, { kind: 'clink', className: 'clink', text });
  return (
    <a className={p.className} href={p.href} {...p.extra}>
      <span className="lnk__text">{p.text}</span>
      <span className="arrow" aria-hidden="true">↗</span>
    </a>
  );
}

export function Tags({ items, tight = false }) {
  return (
    <ul className={`tags${tight ? ' tags--tight' : ''}`}>
      {items.map((t) => <li key={t} className="tag">{t}</li>)}
    </ul>
  );
}
