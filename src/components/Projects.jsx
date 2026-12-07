import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PillLink, Tags } from './shared.jsx';
import { prefersReduced } from '../lib/hooks.js';

const PROJECTS = [
  {
    num: '01', name: 'API Rate Limiting System', stack: 'Node.js · Express · Redis · Docker', type: 'Backend', focus: 'Throttling',
    problem: 'Prevents API abuse, excessive requests and server overload by throttling how many requests a client can make in a time window.',
    approach: 'Implementing rate-limiting algorithms, Redis-based request tracking and time-window management.',
    metaStack: 'Node.js · Express · Redis · Docker',
    tags: ['Node.js', 'Express.js', 'Redis', 'Docker', 'Git / CI/CD'], keys: ['project1-repo', 'project1-demo'],
  },
  {
    num: '02', name: 'API Monitoring System', stack: 'Node.js · Express · MongoDB / PostgreSQL', type: 'Backend', focus: 'Health checks',
    problem: 'Spots unavailable or unhealthy APIs early through automated, periodic health checks.',
    approach: 'Scheduling health checks, tracking service availability and handling database-related issues.',
    metaStack: 'Node.js · Express · MongoDB / PostgreSQL',
    tags: ['Node.js', 'Express.js', 'MongoDB / PostgreSQL', 'Docker Compose', 'RabbitMQ (planned)'], keys: ['project2-repo', 'project2-demo'],
  },
  {
    num: '03', name: 'URL Shortener', stack: 'React · Node.js · Express · MongoDB', type: 'Full-stack', focus: 'Links + analytics',
    problem: 'Turns long URLs into short, shareable links and tracks click activity.',
    approach: 'Generating unique short codes with Nanoid, counting clicks, and handling link availability and expiry.',
    metaStack: 'React · Node.js · Express · MongoDB',
    tags: ['MongoDB', 'Express.js', 'React.js', 'Node.js', 'Nanoid'], keys: ['project3-repo', 'project3-demo'],
  },
  {
    num: '04', dim: true, name: 'Personal Task Manager', stack: 'MERN', type: 'Full-stack', focus: 'Productivity',
    problem: 'A web application for organising and managing personal tasks.',
    approach: 'Built on the MERN stack. Full write-up coming soon.',
    metaStack: 'MERN',
    tags: ['MongoDB', 'Express.js', 'React.js', 'Node.js'], keys: ['project4-repo', 'project4-demo'],
  },
  {
    num: '05', dim: true, name: 'E-commerce Website', stack: 'Full-stack web', type: 'Full-stack', focus: 'Commerce',
    problem: 'A full-stack e-commerce web application, built during the web development journey.',
    approach: 'Feature details and write-up coming soon.',
    metaStack: 'Full-stack web',
    tags: ['Full-stack web'], keys: ['project5-repo', 'project5-demo'],
  },
];

/* One accordion row. Same open/close sequence as the accordion in main.js:
   the panel is shown at 0fr, reflowed, then expanded; on close it is hidden after the transition. */
function Project({ p }) {
  const [expanded, setExpanded] = useState(false);
  const [hidden, setHidden] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef(null);
  const pendingOpen = useRef(false);

  useLayoutEffect(() => {
    if (!pendingOpen.current) return;
    pendingOpen.current = false;
    if (!prefersReduced() && panelRef.current) void panelRef.current.offsetHeight;
    setIsOpen(true);
  }, [expanded]);

  useEffect(() => {
    const panel = panelRef.current;
    if (expanded || hidden || !panel) return;
    if (prefersReduced()) { setHidden(true); return; }
    let fallback;
    const done = () => {
      panel.removeEventListener('transitionend', onEnd);
      clearTimeout(fallback);
      setHidden(true);
    };
    const onEnd = (ev) => { if (ev.target === panel) done(); };
    panel.addEventListener('transitionend', onEnd);
    fallback = setTimeout(done, 450);
    return () => {
      panel.removeEventListener('transitionend', onEnd);
      clearTimeout(fallback);
    };
  }, [expanded, hidden]);

  const toggle = () => {
    if (!expanded) {
      pendingOpen.current = true;
      setHidden(false);
      setExpanded(true);
    } else {
      setExpanded(false);
      setIsOpen(false);
    }
  };

  const id = `p${Number(p.num)}-panel`;
  return (
    <li className={`proj${p.dim ? ' proj--dim' : ''}${isOpen ? ' is-open' : ''}`}>
      <button className="proj-row" type="button" aria-expanded={expanded} aria-controls={id} onClick={toggle}>
        <span className="proj-num">{p.num}</span>
        <span className="proj-name">
          <svg className="tri" viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M2 0.5 L9 5 L2 9.5 Z" fill="currentColor"/></svg>
          {p.name}
        </span>
        <span className="col-stack">{p.stack}</span>
        <span className="proj-type">{p.type}</span>
        <span className="col-focus">{p.focus}</span>
      </button>
      <div className="proj-panel" id={id} hidden={hidden} ref={panelRef}>
        <div className="proj-panel__inner"><div className="proj-panel__grid">
          <div><h3 className="label">Problem</h3><p>{p.problem}</p></div>
          <div><h3 className="label">Approach / challenge</h3><p>{p.approach}</p></div>
          <div>
            <h3 className="label">Stack &amp; links</h3>
            <p className="proj-meta">Stack: {p.metaStack}<br />Focus: {p.focus}</p>
            <Tags items={p.tags} />
            <div className="proj-links">
              <PillLink linkKey={p.keys[0]} variant="light" text="GitHub" />
              <PillLink linkKey={p.keys[1]} variant="accent" text="Live demo" />
            </div>
          </div>
        </div></div>
      </div>
    </li>
  );
}

export default function Projects() {
  return (
    <section id="projects" className="section projects">
      <div className="projects__inner">
        <div className="sec-head" data-reveal="up">
          <h2 className="h-xl">PROJECTS</h2>
          <p className="label">// SELECTED WORK</p>
        </div>

        <div className="proj-head label" aria-hidden="true">
          <span>#</span><span>Project</span><span className="col-stack">Stack</span><span>Type</span><span className="col-focus">Focus</span>
        </div>

        <ul className="proj-list" data-reveal="rows">
          {PROJECTS.map((p) => <Project key={p.num} p={p} />)}
        </ul>
      </div>
    </section>
  );
}
