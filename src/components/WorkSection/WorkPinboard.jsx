import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Check, Sparkles } from 'lucide-react';
import { CONTACT_EMAIL, EMAIL_URL, GMAIL_COMPOSE_URL } from '../../config/socialLinks';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

const PIN_NOTES = [
  {
    id: 'craft',
    kicker: 'CRAFT NOTE',
    title: 'How I build',
    body: 'Clean backend logic, playful motion details, and zero cookie-cutter templates.',
    footer: 'Built with curiosity',
    bgClass: 'pin-card--butter',
    tapeClass: 'pin-tape--coral',
    tilt: -2.2,
    pinColor: '#FF6B8B',
  },
  {
    id: 'toolkit',
    kicker: 'TOOLKIT',
    title: 'Favorite stack',
    tags: ['React', 'TypeScript', 'Python', 'FastAPI', 'Django', 'ESP32', 'Qdrant', 'PostgreSQL'],
    footer: 'Across 05 pinned builds',
    bgClass: 'pin-card--blush',
    tapeClass: 'pin-tape--mint',
    tilt: 1.7,
    pinColor: '#3BA87E',
  },
  {
    id: 'obsession',
    kicker: 'ON MY DESK',
    title: 'Tactile web motion',
    body: 'Analog film physics, spring inertia, and bright editorial interfaces that feel alive.',
    footer: '35mm archive inspired',
    bgClass: 'pin-card--mint',
    tapeClass: 'pin-tape--butter',
    tilt: -1.4,
    pinColor: '#F59E0B',
  },
  {
    id: 'hello',
    kicker: 'SAY HELLO',
    title: "Let's make something bright.",
    body: 'Always excited to talk code, design details, or new project ideas.',
    link: { label: CONTACT_EMAIL, href: EMAIL_URL },
    bgClass: 'pin-card--lilac',
    tapeClass: 'pin-tape--peach',
    tilt: 2.1,
    pinColor: '#FF781F',
  },
];

export function WorkPinboard() {
  const prefersReduced = useReducedMotion();
  const [copied, setCopied] = useState(false);

  const handleEmailClick = async () => {
    try {
      await navigator.clipboard?.writeText(CONTACT_EMAIL);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = CONTACT_EMAIL;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 3500);
  };

  return (
    <section className="pinboard" aria-label="Creative studio notes and toolkit pinboard">
      <div className="pinboard__head">
        <span className="pinboard__eyebrow">
          <Sparkles size={13} strokeWidth={2.2} aria-hidden="true" />
          <span>PINNED NOTES</span>
        </span>
        <span className="pinboard__sub">Little scraps from behind the builds</span>
      </div>

      <div className="pinboard__grid">
        {PIN_NOTES.map((note, idx) => (
          <motion.article
            key={note.id}
            className={`pin-card ${note.bgClass}`}
            style={{ '--pin-tilt': `${note.tilt}deg` }}
            initial={
              prefersReduced
                ? { opacity: 1, y: 0, rotate: 0 }
                : { opacity: 0, y: 26, rotate: note.tilt * 1.4 }
            }
            whileInView={
              prefersReduced
                ? { opacity: 1, y: 0, rotate: 0 }
                : { opacity: 1, y: 0, rotate: note.tilt }
            }
            whileHover={
              prefersReduced
                ? undefined
                : { y: -6, rotate: 0, scale: 1.02 }
            }
            viewport={{ once: true, amount: 0.25 }}
            transition={{
              duration: 0.52,
              delay: idx * 0.06,
              ease: EDITORIAL_EASE,
            }}
          >
            {/* Washi tape strip holding down each pinned note */}
            <span className={`pin-tape ${note.tapeClass}`} aria-hidden="true" />

            <div className="pin-card__top">
              <span className="pin-card__kicker">{note.kicker}</span>
              <span
                className="pin-card__dot"
                style={{ backgroundColor: note.pinColor }}
                aria-hidden="true"
              />
            </div>

            <h3 className="pin-card__title">{note.title}</h3>

            {note.body && <p className="pin-card__body">{note.body}</p>}

            {note.tags && (
              <div className="pin-card__tags">
                {note.tags.map((tag) => (
                  <span key={tag} className="pin-card__tag">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {note.link ? (
              <div className="pin-card__email-actions">
                <a
                  className="pin-card__link"
                  href={note.link.href}
                  target="_top"
                  onClick={handleEmailClick}
                >
                  <span>{copied ? 'Copied!' : note.link.label}</span>
                  {copied ? (
                    <Check size={14} strokeWidth={2.4} aria-hidden="true" />
                  ) : (
                    <ArrowUpRight size={14} strokeWidth={2.2} aria-hidden="true" />
                  )}
                </a>
                <a
                  className="pin-card__gmail"
                  href={GMAIL_COMPOSE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open Gmail ↗
                </a>
              </div>
            ) : (
              <span className="pin-card__foot">{note.footer}</span>
            )}
          </motion.article>
        ))}
      </div>
    </section>
  );
}

export default WorkPinboard;
