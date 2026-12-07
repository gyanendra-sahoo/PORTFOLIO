import { Fragment } from 'react';
import { Words, Tags } from './shared.jsx';

/* ---------- About ---------- */
const STATEMENT = 'A Computer Science graduate and Digital Engineer at Tata Consultancy Services, Gyanendra builds scalable web applications that solve real-world problems — and is now going deep on Java, Spring Boot, backend engineering and system design.';

export function About() {
  // Words are rendered as spans; main.js-style scroll lighting is applied in App.
  const words = STATEMENT.split(/\s+/);
  return (
    <section id="about" className="section statement">
      <p className="label" data-reveal="up">// About Me</p>
      <p className="statement__text">
        {words.map((w, i) => (
          <Fragment key={i}>
            <span className="w">{w}</span>
            {i < words.length - 1 ? ' ' : null}
          </Fragment>
        ))}
      </p>

      <dl className="facts" data-reveal="rows">
        <div className="fact"><dt className="label">Location</dt><dd>Bengaluru, Karnataka, India</dd></div>
        <div className="fact"><dt className="label">Currently</dt><dd>Digital Engineer, TCS (full-time)</dd></div>
        <div className="fact"><dt className="label">Focus</dt><dd>Java · Spring Boot · System Design</dd></div>
        <div className="fact"><dt className="label">Off-screen</dt><dd>Gym &amp; fitness, public speaking, side projects</dd></div>
      </dl>
    </section>
  );
}

/* ---------- Skills ---------- */
const GROUPS = [
  { title: 'Languages', items: [
    { name: 'Java', lvl: 3, text: 'Intermediate', pct: '68%' },
    { name: 'JavaScript', lvl: 3, text: 'Intermediate', pct: '68%' },
    { name: 'Python', lvl: 2, text: 'Beginner–Intermediate', pct: '45%' },
  ] },
  { title: 'Frameworks', items: [
    { name: 'React.js', lvl: 3, text: 'Intermediate', pct: '68%' },
    { name: 'Node.js', lvl: 3, text: 'Intermediate', pct: '68%' },
    { name: 'Express.js', lvl: 3, text: 'Intermediate', pct: '68%' },
    { name: 'Spring Boot', lvl: 1, text: 'Learning', pct: '22%', learning: true },
  ] },
  { title: 'Data', items: [
    { name: 'MongoDB', lvl: 3, text: 'Intermediate', pct: '68%' },
    { name: 'PostgreSQL', lvl: 2, text: 'Beginner–Intermediate', pct: '45%' },
    { name: 'Redis', lvl: 2, text: 'Beginner–Intermediate', pct: '45%' },
  ] },
  { title: 'Tools & CS', items: [
    { name: 'Docker', lvl: 2, text: 'Beginner–Intermediate', pct: '45%' },
    { name: 'DSA', lvl: 3, text: 'Intermediate', pct: '68%' },
  ], tags: ['Git', 'GitHub', 'Swagger / OpenAPI'] },
];

const COLS = [
  { title: '// ON THE DESK NOW', tags: ['Java', 'Spring Boot', 'Spring Security', 'REST API development', 'SQL & DBMS', 'Data Structures & Algorithms', 'System Design', 'Backend architecture'] },
  { title: '// NEXT UP', tags: ['Microservices', 'Advanced Spring Boot', 'Spring Cloud', 'Kafka', 'AWS / Cloud', 'System Design (in depth)'] },
  { title: '// ALSO', tags: ['Web application development', 'REST APIs', 'Database design fundamentals', 'Problem-solving', 'Basic UI development', 'Team collaboration', 'Adaptability', 'Communication', 'Analytical thinking'] },
];

function levelText(text) {
  // keep the same soft wrap opportunity as the original markup
  const i = text.indexOf('–');
  return i > -1 ? <>{text.slice(0, i + 1)}<wbr />{text.slice(i + 1)}</> : text;
}

export function Skills() {
  return (
    <section id="skills" className="section skills">
      <div className="sec-head" data-reveal="up">
        <h2 className="h-xl">THE <span className="w-thin">STACK</span></h2>
        <p className="label">// SKILLS &amp; LEVELS</p>
      </div>

      <div className="desk" data-reveal="meters">
        {GROUPS.map((g) => (
          <div className="desk__group" key={g.title}>
            <h3 className="label">{g.title}</h3>
            <ul className="strips">
              {g.items.map((s, i) => (
                <li key={s.name} className={`strip${s.learning ? ' is-learning' : ''}`}
                  style={{ '--i': i, '--lvl': s.pct }}>
                  <div className="strip__track" role="meter" aria-label={s.name} aria-valuemin="0" aria-valuemax="3"
                    aria-valuenow={s.lvl} aria-valuetext={s.text}>
                    <span className="strip__fill"></span>
                  </div>
                  <span className="strip__name">{s.name}</span>
                  <span className="strip__lvl">{levelText(s.text)}</span>
                </li>
              ))}
            </ul>
            {g.tags ? <Tags items={g.tags} tight /> : null}
          </div>
        ))}
      </div>
      <p className="legend">LEVELS: LEARNING · BEGINNER–INTERMEDIATE · INTERMEDIATE — self-assessed</p>

      <div className="skill-cols" data-reveal="rows">
        {COLS.map((c) => (
          <div key={c.title}>
            <h3 className="label">{c.title}</h3>
            <Tags items={c.tags} />
          </div>
        ))}
      </div>

      <p className="goal" data-reveal="up"><strong>Goal: design, build and maintain scalable, production-level backend systems.</strong></p>
    </section>
  );
}

/* ---------- Experience & education ---------- */
const ROWS = [
  { period: 'Present', org: 'Tata Consultancy Services', role: 'Digital Engineer · Full-time', loc: 'Bengaluru, IN', status: ['Current', 'pill--accent'] },
  { id: 'education', period: '2022 — 2026', org: 'GIET University', role: 'B.Tech · Computer Science & Engineering', loc: 'Odisha, IN', status: ['Completed', 'pill--ghost'] },
  { period: 'Course', org: 'Apna College', role: 'Web Development', loc: 'Online', status: ['Certified', 'pill--ghost'] },
  { period: 'Course', org: 'Apna College', role: 'Data Structures & Algorithms', loc: 'Online', status: ['Certified', 'pill--ghost'] },
  { period: 'Course', org: 'NPTEL', role: 'Python Programming', loc: 'Online', status: ['Certified', 'pill--ghost'] },
];

export function Timeline() {
  return (
    <section id="experience" className="section timeline">
      <div className="sec-head">
        <h2 className="h-xl h-xl--md glow-head" aria-label="Work / Study Timeline" data-reveal="smear" data-threshold=".4">
          <Words text="WORK / STUDY" /> <span className="glow-word"><Words text="TIMELINE" start={10} /></span>
        </h2>
        <p className="label" data-reveal="up">// EXPERIENCE &amp; EDUCATION</p>
      </div>

      <div className="table-wrap">
        <table className="tl">
          <caption className="sr-only">Experience, education and certificates</caption>
          <thead>
            <tr>
              <th scope="col" className="label">Period</th>
              <th scope="col" className="label">Organisation</th>
              <th scope="col" className="label">Role / Programme</th>
              <th scope="col" className="label">Location</th>
              <th scope="col" className="label">Status</th>
            </tr>
          </thead>
          <tbody data-reveal="rows">
            {ROWS.map((r) => (
              <tr key={r.org + r.period + r.role} id={r.id}>
                <td data-label="Period" className="tl__period">{r.period}</td>
                <td data-label="Organisation">{r.org}</td>
                <td data-label="Role / Programme">{r.role}</td>
                <td data-label="Location">{r.loc}</td>
                <td data-label="Status"><span className={`pill ${r.status[1]} pill--sm`}>{r.status[0]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="foot-row">
        <p>* Core coursework: DSA · OOP · DBMS · Operating Systems · Computer Networks · Software Engineering · Web Development</p>
        <p>DOCUMENT // PORTFOLIO V1.0 // G. SAHOO</p>
      </div>
    </section>
  );
}

/* ---------- Achievements ---------- */
const ACH = [
  { fig: '2×', title: 'Smart India Hackathon', text: 'Selected at the internal (college) level of Smart India Hackathon, twice.' },
  { fig: '5th', title: 'Learnathon Hackathon', text: 'Secured 5th position in the college-level Learnathon Hackathon.' },
  { fig: 'TCS', title: 'TCS Digital', text: 'Selected for the Digital Engineer role at Tata Consultancy Services.' },
];

export function Achievements() {
  return (
    <section id="achievements" className="section achievements">
      <div className="sec-head" data-reveal="up">
        <h2 className="h-xl">MILE<span className="w-thin">STONES</span></h2>
        <p className="label">// ACHIEVEMENTS</p>
      </div>
      <div className="ach">
        {ACH.map((a) => (
          <article className="ach__col" key={a.fig}>
            <p className="fig" data-reveal="blur"><span className="sr-only">{a.fig}</span><Words text={a.fig} /></p>
            <h3 className="label">{a.title}</h3>
            <p>{a.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
