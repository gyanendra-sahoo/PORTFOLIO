import { useRef, useState } from 'react';
import { ContactLink } from './shared.jsx';
import { SITE_CONFIG as cfg } from '../config.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Field({ name, label, type = 'text', multiline = false, error, autoComplete, required, rows }) {
  const common = {
    id: `f-${name}`, name, required, 'aria-describedby': `err-${name}`,
    'aria-invalid': error ? true : undefined,
  };
  return (
    <div className="field">
      <label className="label" htmlFor={`f-${name}`}>{label}</label>
      {multiline
        ? <textarea {...common} rows={rows} />
        : <input {...common} type={type} autoComplete={autoComplete} />}
      <p className="field__err" id={`err-${name}`} hidden={!error}>{error || ''}</p>
    </div>
  );
}

/* Contact section: links, "Write a message" dialog, form and footer. */
export default function Contact() {
  const dlgRef = useRef(null);
  const openBtnRef = useRef(null);
  const formRef = useRef(null);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ msg: '', kind: '' });

  const openDialog = () => dlgRef.current && dlgRef.current.showModal();
  const closeDialog = () => dlgRef.current && dlgRef.current.close();

  const clearError = (e) => {
    const name = e.target.name;
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const onSubmit = (e) => {
    e.preventDefault();
    setStatus({ msg: '', kind: '' });
    const form = e.currentTarget;
    const f = form.elements;
    const data = {
      name: f.name.value.trim(),
      email: f.email.value.trim(),
      subject: f.subject.value.trim(),
      message: f.message.value.trim(),
    };
    const errs = {
      name: data.name ? '' : 'Please enter your name.',
      email: !data.email ? 'Please enter your email.' : (EMAIL_RE.test(data.email) ? '' : 'Please enter a valid email address.'),
      message: data.message ? '' : 'Please write a message.',
    };
    setErrors(errs);
    const bad = ['name', 'email', 'message'].find((k) => errs[k]);
    if (bad) { f[bad].focus(); return; }

    if (cfg.formEndpoint) {
      setStatus({ msg: 'Sending…', kind: '' });
      fetch(cfg.formEndpoint, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }).then((res) => {
        if (!res.ok) throw new Error('bad status');
        setStatus({ msg: 'Thanks — your message was sent.', kind: 'ok' });
        form.reset();
      }).catch(() => {
        setStatus({ msg: 'Something went wrong. Please email instead.', kind: 'err' });
      });
    } else if (cfg.email) {
      const subject = data.subject || ('Portfolio message from ' + data.name);
      const body = data.message + '\n\n— ' + data.name + ' (' + data.email + ')';
      setStatus({ msg: 'Opening your email app…', kind: 'ok' });
      window.location.href = 'mailto:' + cfg.email +
        '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    } else {
      setStatus({ msg: "The contact form isn't connected yet — links coming soon.", kind: 'err' });
    }
  };

  return (
    <section id="contact" className="contact on-dark" aria-label="Contact">
      <div className="contact__stage">
        <div className="contact__media"><img className="contact__bg" src="assets/img/contact.webp" width="1679" height="937" alt="" loading="lazy" /></div>
        <div className="contact__content">
          <p className="label">// CONTACT</p>
          <h2 className="display contact__title" id="contact-title" aria-label="Let's talk" data-reveal="smear">
            <span className="w-bold">Let's</span><span className="w-thin">talk</span>
          </h2>
          <p className="contact__note">Based in Bengaluru, India — open to backend and full-stack conversations.</p>
          <ul className="clinks">
            <li><span className="label">Email</span><ContactLink linkKey="email" text="Send an email" /></li>
            <li><span className="label">LinkedIn</span><ContactLink linkKey="linkedin" text="LinkedIn profile" /></li>
            <li><span className="label">GitHub</span><ContactLink linkKey="github" text="GitHub profile" /></li>
            <li><span className="label">Résumé (PDF)</span><ContactLink linkKey="resume" text="Download résumé" /></li>
          </ul>
          <button ref={openBtnRef} className="pill pill--light" type="button" id="open-message" onClick={openDialog}>Write a message</button>
        </div>
      </div>

      <footer className="site-footer">
        <span>© 2026 Gyanendra Sahoo</span>
        <span>Hand-built with HTML, CSS &amp; JavaScript</span>
        <a href="#home">Back to top ↑</a>
      </footer>

      <dialog id="message-dialog" className="msg-dialog" aria-labelledby="msg-title" ref={dlgRef}
        onClick={(e) => { if (e.target === dlgRef.current) closeDialog(); }}
        onClose={() => openBtnRef.current && openBtnRef.current.focus()}>
        <header className="msg-dialog__head">
          <h3 id="msg-title">Send a message</h3>
          <button className="msg-close" type="button" aria-label="Close" onClick={closeDialog}>×</button>
        </header>
        <form id="contact-form" ref={formRef} noValidate onSubmit={onSubmit} onInput={clearError}>
          <Field name="name" label="Name" autoComplete="name" required error={errors.name} />
          <Field name="email" label="Email" type="email" autoComplete="email" required error={errors.email} />
          <Field name="subject" label="Subject" error={errors.subject} />
          <Field name="message" label="Message" multiline rows={5} required error={errors.message} />
          <div className="form-actions">
            <button className="pill pill--light" type="submit">Send message</button>
            <p className={`form-status${status.kind === 'ok' ? ' is-ok' : ''}${status.kind === 'err' ? ' is-err' : ''}`}
              role="status" aria-live="polite">{status.msg}</p>
          </div>
        </form>
      </dialog>
    </section>
  );
}
