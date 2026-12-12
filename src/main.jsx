import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import './style.css';
import data from './data.json';

const { meta, socials, work, skills, projects, notes, contactTypes } = data;

function Arrow({ dir = 'ne' }) {
  const d = dir === 'down' ? 'M12 5v14M6 13l6 6 6-6' : dir === 'right' ? 'M5 12h14M13 6l6 6-6 6' : 'M7 17L17 7M8 7h9v9';
  return (
    <svg className="arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const KEY_TERMS = [
  'production-grade web applications',
  'simple Hinglish',
  'React 19',
  'React Fiber',
  'AI-assisted patient report summaries',
  'clinical note generation',
  'music streaming PWA',
  'AI-powered song recommendations',
  'reusable component library',
  'mentored junior developers',
  'mobile-first, accessible interfaces',
  'LCP, CLS, INP',
  'actionable fixes',
  'interruptible rendering',
  'useTransition',
  'useDeferredValue',
  'Module Federation',
  'independent deployments',
  'shared state',
  'Semantic HTML',
  'accessibility tree',
  'skip links',
  'a11y testing',
  'ARIA roles',
  'keyboard navigation',
  'focus management',
  'modals and dialogs',
  'live regions',
  'WCAG contrast',
  'Web App Manifest',
  'Service Workers',
  'offline caching',
  'caching strategies',
  'Background Sync',
  'push notifications',
  'IndexedDB',
  'app shell',
  'update flow',
  'list virtualization',
  'code splitting',
  'memoization',
  'debouncing',
  'Web Workers',
  'bundle optimization',
  'Firebase authentication',
  'real-time answer grading',
  'rate-limit handling',
  'error boundaries',
];

const TERM_REGEX = new RegExp(
  `(${KEY_TERMS.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
  'g'
);

function HighlightText({ text }) {
  if (!text) return null;
  return text.split(TERM_REGEX).map((part, i) =>
    i % 2 === 1 ? <mark className="hl" key={i}>{part}</mark> : <React.Fragment key={i}>{part}</React.Fragment>
  );
}

const ROLE_TOPICS = ['React & TypeScript', 'AI-powered UIs', 'Core Web Vitals', 'Hinglish tech teaching'];

function RoleRotator() {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setIdx(i => (i + 1) % ROLE_TOPICS.length), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="rotator" aria-live="off">
      <span key={idx} className="rotator-word">{ROLE_TOPICS[idx]}</span>
    </span>
  );
}

/* ── Audio helpers ── */
function getSafeAudioUrl(url) {
  if (!url || typeof url !== 'string') return null;
  if (url.startsWith('/') && !url.startsWith('//')) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.href : null;
  } catch {
    return null;
  }
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function VoiceIntro({ src, fallbackDuration = '0:30', isPlaying, onToggle }) {
  const audioRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const safeSrc = getSafeAudioUrl(src);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !safeSrc) return;
    if (isPlaying) {
      el.play().catch(() => {
        setUnavailable(true);
        onToggle(false);
      });
    } else {
      el.pause();
    }
  }, [isPlaying, safeSrc, onToggle]);

  if (!safeSrc) return null;
  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="voice">
      <audio
        ref={audioRef}
        src={safeSrc}
        preload="none"
        onLoadedMetadata={e => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={e => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => {
          setCurrentTime(0);
          onToggle(false);
        }}
        onError={() => {
          setUnavailable(true);
          if (isPlaying) onToggle(false);
        }}
      />
      <button
        type="button"
        className={`voice-btn${isPlaying ? ' is-playing' : ''}`}
        disabled={unavailable}
        onClick={() => onToggle(!isPlaying)}
        aria-label={unavailable ? 'Voice intro coming soon' : isPlaying ? 'Pause voice intro' : 'Play 30-second voice intro'}
      >
        <span className="voice-icon" aria-hidden="true">
          {isPlaying ? (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="7 4 20 12 7 20 7 4" /></svg>
          )}
        </span>
        <span className="voice-text">
          <strong>{unavailable ? 'Intro coming soon' : isPlaying ? 'Playing my intro' : 'Hear my intro'}</strong>
          <small>
            {isPlaying && duration > 0
              ? `${formatTime(currentTime)} / ${formatTime(duration)}`
              : `${duration > 0 ? formatTime(duration) : fallbackDuration} · voice note`}
          </small>
        </span>
        <span className={`voice-eq${isPlaying ? ' active' : ''}`} aria-hidden="true">
          <i /><i /><i /><i /><i />
        </span>
        <span className="voice-progress" style={{ width: `${progress}%` }} aria-hidden="true" />
      </button>
    </div>
  );
}

/* ── Drive PDF ── */
function getSafeDriveUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'drive.google.com') return null;
    const match = parsed.pathname.match(/^\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (!match || match[1].startsWith('YOUR_')) return null;
    return {
      preview: `https://drive.google.com/file/d/${match[1]}/preview`,
      external: `https://drive.google.com/file/d/${match[1]}/view?usp=sharing`,
    };
  } catch {
    return null;
  }
}

function PdfViewerModal({ note, onClose }) {
  const safeUrls = getSafeDriveUrl(note.drive);
  const closeRef = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    const onKeyDown = e => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      opener?.focus?.();
    };
  }, [onClose]);

  return createPortal(
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${note.title} PDF viewer`}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-head">
          <div>
            <span className="eyebrow" style={{ color: note.accent }}>{note.tag}</span>
            <h3>{note.title}</h3>
          </div>
          <div className="modal-actions">
            {safeUrls && (
              <a className="btn btn-ghost btn-sm" href={safeUrls.external} target="_blank" rel="noopener noreferrer">
                Open in Drive <Arrow />
              </a>
            )}
            <button ref={closeRef} type="button" className="icon-btn" onClick={onClose} aria-label="Close PDF viewer">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
          </div>
        </div>
        {safeUrls ? (
          <iframe
            className="modal-frame"
            src={safeUrls.preview}
            title={`${note.title} PDF`}
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="modal-fallback">
            <p>This one is still being written. Follow <a href={meta.instagram} target="_blank" rel="noopener noreferrer">@abhaycodess</a> to catch it when it drops.</p>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

/* ── Sections ── */
function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <header className={`nav${scrolled ? ' is-scrolled' : ''}`}>
      <div className="wrap nav-inner">
        <a className="mark" href="#top" aria-label={`${meta.name}, back to top`}>
          <span className="mark-badge">AK</span>
          <span className="mark-name">{meta.name}</span>
        </a>
        <nav className="nav-links" aria-label="Sections">
          <a href="#work">Experience</a>
          <a href="#stack">Stack</a>
          <a href="#projects">Projects</a>
          <a href="#notes">Notes</a>
        </nav>
        <a className="btn btn-dark btn-sm" href="#contact">Get in touch <Arrow /></a>
      </div>
    </header>
  );
}

function Hero() {
  const [playing, setPlaying] = useState(false);
  const onToggle = useCallback(v => setPlaying(v), []);
  const linkedInUrl = socials.find(s => s.label === 'LinkedIn')?.url;
  const [first, ...rest] = meta.name.split(' ');

  return (
    <section id="top" className="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="status enter" style={{ '--d': 0 }}>
            <span className="status-dot" aria-hidden="true" />
            {meta.role}<span className="status-extra"> · open to conversations</span>
          </p>
          <h1 className="hero-title enter" style={{ '--d': 1 }}>
            {first} <em>{rest.join(' ')}</em>
          </h1>
          <p className="hero-sub enter" style={{ '--d': 2 }}>
            Building with <RoleRotator />
          </p>
          <p className="hero-intro enter" style={{ '--d': 3 }}><HighlightText text={meta.intro} /></p>
          <div className="hero-actions enter" style={{ '--d': 4 }}>
            <a className="btn btn-accent" href="#work">See my experience <Arrow dir="down" /></a>
            {linkedInUrl && (
              <a className="btn btn-ghost" href={linkedInUrl} target="_blank" rel="noopener noreferrer">LinkedIn <Arrow /></a>
            )}
          </div>
          <dl className="hero-facts enter" style={{ '--d': 5 }}>
            <div><dt>Companies</dt><dd>{work.length}</dd></div>
            <div><dt>Free PDF notes</dt><dd><a className="hero-fact-link" href="#notes">{notes.length} <Arrow dir="down" /></a></dd></div>
            <div><dt>Focus</dt><dd>React · TS · AI</dd></div>
          </dl>
        </div>

        <figure className={`portrait enter-photo${playing ? ' is-playing' : ''}`}>
          <img src="/avatar.png" alt={`Portrait of ${meta.name}`} width="1254" height="1254" fetchpriority="high" />
          <div className="portrait-tag">
            <a href={meta.instagram} target="_blank" rel="noopener noreferrer">@abhaycodess <Arrow /></a>
            <span>{meta.degree}</span>
          </div>
          <div className="portrait-voice">
            <VoiceIntro src={meta.introAudio} fallbackDuration={meta.introAudioDuration} isPlaying={playing} onToggle={onToggle} />
          </div>
        </figure>
      </div>
    </section>
  );
}

function SectionHead({ index, label, title, children }) {
  return (
    <div className="section-head">
      <div>
        <p className="eyebrow"><span className="eyebrow-num">{index}</span>{label}</p>
        <h2>{title}</h2>
      </div>
      {children && <div className="section-aside">{children}</div>}
    </div>
  );
}

function Experience() {
  const [open, setOpen] = useState(0);
  return (
    <section id="work" className="section">
      <div className="wrap">
        <SectionHead index="01" label="Experience" title={<>Where I've <em>built.</em></>}>
          <p>Four teams across healthcare, music streaming, e-commerce and the web.</p>
        </SectionHead>
        <ol className="xp">
          {work.map((w, i) => {
            const isOpen = open === i;
            return (
              <li key={w.company} className={`xp-row${isOpen ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="xp-toggle"
                  aria-expanded={isOpen}
                  aria-controls={`xp-${i}`}
                  onClick={() => setOpen(isOpen ? -1 : i)}
                >
                  <span className="xp-num">0{i + 1}</span>
                  <span className="xp-logo" style={{ background: w.color }} aria-hidden="true">{w.initial}</span>
                  <span className="xp-company">
                    <strong>{w.company}</strong>
                    <small>{w.role}</small>
                  </span>
                  <span className="xp-type">{w.type}</span>
                  <span className="xp-plus" aria-hidden="true" />
                </button>
                <div id={`xp-${i}`} className="xp-panel" role="region" aria-label={`${w.company} details`}>
                  <div className="xp-panel-inner">
                    <div className="xp-body">
                      <h3>{w.title}</h3>
                      <p><HighlightText text={w.desc} /></p>
                      <ul className="chips">{w.tags.map(t => <li key={t}>{t}</li>)}</ul>
                    </div>
                    <div className="xp-metric">
                      <span>Outcome</span>
                      <strong>{w.metric}</strong>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

const SKILL_ICONS = {
  '01': <path d="M8 9l-4 3 4 3M16 9l4 3-4 3M13.5 6l-3 12" />,
  '02': <path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z" />,
  '03': <><path d="M12 3l7 3v5c0 4.5-3 8.3-7 9.5-4-1.2-7-5-7-9.5V6l7-3z" /><path d="M9 12l2 2 4-4" /></>,
  '04': <><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></>,
};

function Stack() {
  return (
    <section id="stack" className="section section-alt">
      <div className="wrap">
        <SectionHead index="02" label="Stack" title={<>What I work <em>with.</em></>}>
          <p>The tools I reach for every day, and the problems I like solving with them.</p>
        </SectionHead>
        <div className="skills">
          {skills.map(s => (
            <article key={s.num} className="skill">
              <div className="skill-top">
                <span className="skill-icon">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {SKILL_ICONS[s.num] || SKILL_ICONS['04']}
                  </svg>
                </span>
                <span className="skill-num">{s.num}</span>
              </div>
              <h3>{s.title}</h3>
              <ul className="chips chips-soft">
                {s.detail.split('·').map(d => <li key={d}>{d.trim()}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Projects() {
  const githubUrl = socials.find(s => s.label === 'GitHub')?.url;
  const portfolioUrl = socials.find(s => s.label === 'Portfolio')?.url;
  return (
    <section id="projects" className="section">
      <div className="wrap">
        <SectionHead index="03" label="Side projects" title={<>Beyond the <em>day job.</em></>}>
          <div className="aside-links">
            {githubUrl && <a className="btn btn-ghost btn-sm" href={githubUrl} target="_blank" rel="noopener noreferrer">GitHub <Arrow /></a>}
            {portfolioUrl && <a className="btn btn-ghost btn-sm" href={portfolioUrl} target="_blank" rel="noopener noreferrer">Portfolio <Arrow /></a>}
          </div>
        </SectionHead>
        <div className="projects">
          {projects.map((p, i) => (
            <article key={p.title} className={`project project-${i % 2 ? 'b' : 'a'}`}>
              <span className="eyebrow">{p.type.toLowerCase()}</span>
              <h3>{p.title}</h3>
              <p><HighlightText text={p.desc} /></p>
              <span className="project-index" aria-hidden="true">0{i + 1}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Statement() {
  return (
    <section className="statement">
      <div className="wrap statement-inner">
        <p className="eyebrow eyebrow-light">How I teach</p>
        <h2>Understand the <em>why</em>, not just the answer.</h2>
        <p className="statement-body">
          Interview prep should go beyond memorizing definitions. I take the concepts I use in real
          applications and explain them with practical examples and visuals, in Hinglish.
        </p>
      </div>
    </section>
  );
}

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const NOTE_TAGS = ['All', ...new Set(notes.map(n => n.tag))];

function Notes() {
  const [active, setActive] = useState(null);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('All');
  const q = query.trim().toLowerCase();
  const filtered = notes.filter(n =>
    (tag === 'All' || n.tag === tag) &&
    (!q || `${n.title} ${n.tag} ${n.desc}`.toLowerCase().includes(q))
  );
  const reset = () => { setQuery(''); setTag('All'); };

  return (
    <section id="notes" className="section">
      <div className="wrap">
        <SectionHead index="04" label="Free resources" title={<>Interview <em>notes.</em></>}>
          <p>Handmade PDF notes from real interview prep. Read them right here, nothing to download.</p>
        </SectionHead>
        <div className="notes-tools">
          <label className="notes-search">
            <SearchIcon />
            <span className="sr-only">Search PDF notes</span>
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Escape') setQuery(''); }}
              placeholder="Search notes: React, CLS, a11y…"
              autoComplete="off"
              enterKeyHint="search"
            />
          </label>
          <div className="notes-tags" role="group" aria-label="Filter notes by topic">
            {NOTE_TAGS.map(t => (
              <button key={t} type="button" className={`notes-tag${tag === t ? ' is-active' : ''}`} aria-pressed={tag === t} onClick={() => setTag(t)}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <p className="notes-count" aria-live="polite">
          {filtered.length === notes.length ? `${notes.length} PDFs` : `${filtered.length} of ${notes.length} PDFs`}
        </p>
        {filtered.length > 0 ? (
          <div className="notes">
            {filtered.map(n => (
              <button
                key={n.title}
                type="button"
                className="note"
                style={{ '--tint': n.color, '--accent-note': n.accent }}
                onClick={() => setActive(n)}
                aria-label={`Read ${n.title} notes (PDF)`}
              >
                <span className="note-sheet" aria-hidden="true">
                  <span className="note-sheet-tag">PDF</span>
                  <span className="note-sheet-title">{n.title}</span>
                  <span className="note-sheet-lines"><i /><i /><i /><i /></span>
                </span>
                <span className="note-meta">
                  <span className="eyebrow" style={{ color: n.accent }}>{n.tag}</span>
                  <strong>{n.title}</strong>
                  <span className="note-desc"><HighlightText text={n.desc} /></span>
                  <span className="note-cta">Read notes <Arrow dir="right" /></span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="notes-empty">
            <p>No notes match “{query.trim() || tag}” yet.</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>Clear search</button>
          </div>
        )}
        <p className="notes-foot">
          New topics drop regularly. Follow{' '}
          <a href={meta.instagram} target="_blank" rel="noopener noreferrer">@abhaycodess</a> on Instagram to catch them first.
        </p>
      </div>
      {active && <PdfViewerModal note={active} onClose={() => setActive(null)} />}
    </section>
  );
}

/* Mobile-only floating CTA: visible on load, hides once notes or contact are on screen */
function NotesFab() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const targets = ['notes', 'contact'].map(id => document.getElementById(id)).filter(Boolean);
    if (!targets.length || !('IntersectionObserver' in window)) return;
    const inView = new Set();
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => (e.isIntersecting ? inView.add(e.target.id) : inView.delete(e.target.id)));
      setShow(inView.size === 0);
    }, { threshold: 0 });
    targets.forEach(t => io.observe(t));
    return () => io.disconnect();
  }, []);
  return (
    <a className={`notes-fab${show ? ' is-visible' : ''}`} href="#notes" aria-hidden={!show} tabIndex={show ? 0 : -1}>
      <span className="notes-fab-badge" aria-hidden="true">PDF</span>
      Free interview notes
      <span className="notes-fab-count">{notes.length}</span>
    </a>
  );
}

function Contact() {
  const [type, setType] = useState(contactTypes[0]);
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [copied, setCopied] = useState(false);
  const body = `Hi Abhay,\n\n${message}\n\nFrom: ${name}\nEmail: ${email}`;

  return (
    <section id="contact" className="contact">
      <div className="wrap contact-grid">
        <div className="contact-copy">
          <p className="eyebrow eyebrow-light"><span className="status-dot" aria-hidden="true" />Inbox open</p>
          <h2>Let's <em>talk.</em></h2>
          <p>
            Stuck on a frontend concept? Have an idea for a reel, or want to collaborate? Send me a
            message and I'll get back to you.
          </p>
          <a className="contact-email" href={`mailto:${meta.email}`}>{meta.email} <Arrow /></a>
          <ul className="contact-socials">
            {socials.map(s => (
              <li key={s.label}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label} <Arrow /></a></li>
            ))}
            <li><a href={meta.instagram} target="_blank" rel="noopener noreferrer">Instagram <Arrow /></a></li>
          </ul>
        </div>

        <form
          className="form"
          onSubmit={e => {
            e.preventDefault();
            window.location.href = `mailto:${meta.email}?subject=${encodeURIComponent(type + ' — ' + name)}&body=${encodeURIComponent(body)}`;
          }}
        >
          <fieldset className="choices">
            <legend>What's it about?</legend>
            {contactTypes.map(t => (
              <button key={t} type="button" aria-pressed={type === t} className={`choice${type === t ? ' is-active' : ''}`} onClick={() => setType(t)}>
                {t}
              </button>
            ))}
          </fieldset>
          <div className="field-row">
            <label className="field">
              <span>Your name</span>
              <input required maxLength={100} autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Ada Lovelace" />
            </label>
            <label className="field">
              <span>Your email</span>
              <input required type="email" maxLength={254} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
            </label>
          </div>
          <label className="field">
            <span>Your message</span>
            <textarea required rows="5" maxLength={1500} value={message} onChange={e => setMessage(e.target.value)} placeholder="Hey Abhay, I wanted to ask…" />
          </label>
          <div className="form-foot">
            <button className="btn btn-accent" type="submit">Open email draft <Arrow /></button>
            <button
              type="button"
              className="btn btn-ghost-light"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(body);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? 'Copied' : 'Copy message'}
            </button>
          </div>
          <small className="form-note">This opens your email app. Nothing is sent from this page.</small>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <p className="footer-name">{meta.name}<span>.</span></p>
        <p>Frontend engineer · B.Tech, {meta.college}</p>
        <a className="footer-top" href="#top">Back to top <Arrow /></a>
      </div>
    </footer>
  );
}

function App() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <main id="main">
        <Hero />
        <Experience />
        <Stack />
        <Projects />
        <Statement />
        <Notes />
        <Contact />
      </main>
      <Footer />
      <NotesFab />
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
