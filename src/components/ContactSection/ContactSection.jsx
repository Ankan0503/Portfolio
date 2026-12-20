import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import {
  ArrowUp,
  ArrowUpRight,
  Download,
  Mail,
  PenLine,
  Send,
} from 'lucide-react';
import {
  EMAIL_URL,
  GITHUB_URL,
  GMAIL_COMPOSE_URL,
  INSTAGRAM_URL,
  LINKEDIN_URL,
} from '../../config/socialLinks';
import {
  RESUME_DOWNLOAD_NAME,
  RESUME_PDF_URL,
} from '../AboutSection/roomPropsData';
import {
  playAlbumPageFlip,
  playEnlargerShutter,
  playFilmStripRustle,
  playMetalCanisterPop,
} from '../AboutTransition/filmRollAudio';
import { DispatchEnvelope3D } from './DispatchEnvelope3D';
import './ContactSection.css';

function formatKolkataClock() {
  try {
    return `${new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date())} IST`;
  } catch {
    return 'IST';
  }
}

/**
 * Contact Section — Final Reel: 3D Airmail Dispatch & End Credits.
 * Only one quiet primary control ("Write note") sits beneath the 3D scene;
 * clicking it flips the envelope, breaks the seal, slides out the letter card,
 * and lets the visitor ink a live note straight onto the 3D stationery.
 */
export function ContactSection({ sectionRef, onBackToTop }) {
  const prefersReduced = useReducedMotion();
  const internalRef = useRef(null);
  const setMergedRef = useCallback(
    (node) => {
      internalRef.current = node;
      if (sectionRef) {
        sectionRef.current = node;
      }
    },
    [sectionRef],
  );
  const hasEntered = useInView(internalRef, { once: true, amount: 0.2 });

  const [isFlipped, setIsFlipped] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [isDispatched, setIsDispatched] = useState(false);
  const [stampSignal, setStampSignal] = useState(0);
  const [clock, setClock] = useState(() => formatKolkataClock());

  const [name, setName] = useState('');
  const [replyEmail, setReplyEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [sendStatus, setSendStatus] = useState('idle'); // 'idle' | 'sending' | 'sent' | 'error'
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatKolkataClock()), 30000);
    return () => {
      window.clearInterval(id);
    };
  }, []);

  const handleToggleComposer = useCallback(() => {
    setComposerOpen((prev) => {
      const next = !prev;
      if (next) {
        playFilmStripRustle();
        setIsFlipped(true);
        setIsOpen(true);
      } else {
        playMetalCanisterPop();
        setIsOpen(false);
        setIsFlipped(false);
      }
      return next;
    });
  }, []);

  const handleEnvelopeClick = useCallback(() => {
    if (!isFlipped) {
      playAlbumPageFlip();
      setIsFlipped(true);
    } else if (!isOpen) {
      playFilmStripRustle();
      setIsOpen(true);
    } else {
      playAlbumPageFlip();
      setIsOpen(false);
      setIsFlipped(false);
    }
  }, [isFlipped, isOpen]);

  const buildGmailHref = useCallback(() => {
    const subject = name.trim()
      ? `Note from ${name.trim()}`
      : 'Hello Ankan';
    const body = [
      message.trim(),
      name.trim() || replyEmail.trim()
        ? `\n— ${name.trim() || 'Visitor'}${replyEmail.trim() ? ` (${replyEmail.trim()})` : ''}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
    return `${GMAIL_COMPOSE_URL}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [message, name, replyEmail]);

  const clearFeedback = useCallback(() => {
    if (sendStatus !== 'idle') {
      setSendStatus('idle');
      setStatusMessage('');
    }
  }, [sendStatus]);

  const handleStampAndSend = useCallback(
    async (e) => {
      e.preventDefault();
      if (sendStatus === 'sending') return;

      const trimmedEmail = replyEmail.trim();
      const trimmedMsg = message.trim();
      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setSendStatus('error');
        setStatusMessage('Please enter a valid reply email address.');
        return;
      }
      if (trimmedMsg.length < 2) {
        setSendStatus('error');
        setStatusMessage('Please write a short message before sending.');
        return;
      }

      setSendStatus('sending');
      setStatusMessage('');

      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            email: trimmedEmail,
            message: trimmedMsg,
            website,
          }),
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          setSendStatus('error');
          setStatusMessage(
            data?.error || 'Could not send right now. Please try Open in Gmail beside this button.',
          );
          return;
        }

        playFilmStripRustle();
        setIsOpen(false);
        setIsFlipped(false);
        setIsDispatched(true);
        setStampSignal((n) => n + 1);
        setSendStatus('sent');
        setStatusMessage('Delivered straight to Ankan’s inbox. Thanks for writing.');
      } catch {
        setSendStatus('error');
        setStatusMessage('Network error while sending. Please try Open in Gmail beside this button.');
      }
    },
    [message, name, replyEmail, sendStatus, website],
  );

  return (
    <section
      id="contact"
      ref={setMergedRef}
      className="contact-reel"
      aria-label="Contact and End Credits"
    >
      <div className="contact-reel__spill" aria-hidden="true" />
      <div className="contact-reel__grain" aria-hidden="true" />

      {/* Quiet minimal top masthead */}
      <motion.div
        className="contact-masthead"
        initial={prefersReduced ? false : { opacity: 0, y: 22, scale: 0.985 }}
        animate={hasEntered || prefersReduced ? { opacity: 1, y: 0, scale: 1 } : undefined}
        transition={{ duration: 0.72, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="contact-masthead__meta">
          <span>KOLKATA · {clock}</span>
        </div>
        <h2 className="contact-masthead__title">
          Say <span className="contact-masthead__italic">hello.</span>
        </h2>
        <p className="contact-masthead__sub">
          Click the envelope to open it, or write your note straight onto the card inside.
        </p>
      </motion.div>

      {/* Unobstructed full-bleed 3D Dispatch Envelope stage */}
      <div className="contact-stage">
        <DispatchEnvelope3D
          isOpen={isOpen}
          isFlipped={isFlipped}
          isDispatched={isDispatched}
          stampSignal={stampSignal}
          hasEntered={hasEntered}
          noteData={{ name, email: replyEmail, message }}
          onToggleInteract={handleEnvelopeClick}
          onStampImpact={playEnlargerShutter}
          prefersReduced={Boolean(prefersReduced)}
        />
      </div>

      {/* Single clean action: Write note */}
      <motion.div
        className="contact-dock"
        role="toolbar"
        aria-label="Letter action"
        initial={prefersReduced ? false : { opacity: 0, y: 14 }}
        animate={hasEntered || prefersReduced ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 0.56, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <button
          type="button"
          className={`contact-dock__btn contact-dock__btn--solo ${composerOpen ? 'is-active' : ''}`.trim()}
          onClick={handleToggleComposer}
          aria-expanded={composerOpen}
        >
          <PenLine size={15} strokeWidth={1.9} />
          <span>{composerOpen ? 'Close note' : 'Write note'}</span>
        </button>
      </motion.div>

      {/* Unboxed stationery writing strip rendered cleanly BELOW the 3D viewport */}
      {composerOpen && (
        <motion.form
          className="contact-note-strip"
          onSubmit={handleStampAndSend}
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            className="contact-honeypot"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />

          <div className="contact-note-strip__row">
            <label className="contact-field">
              <span>Your name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFeedback();
                }}
                placeholder="Jane Doe"
                autoComplete="name"
                maxLength={80}
              />
            </label>

            <label className="contact-field">
              <span>Reply email</span>
              <input
                type="email"
                value={replyEmail}
                onChange={(e) => {
                  setReplyEmail(e.target.value);
                  clearFeedback();
                }}
                placeholder="you@company.com"
                autoComplete="email"
                maxLength={120}
                required
              />
            </label>
          </div>

          <label className="contact-field">
            <span>Message (writes live onto the 3D card above)</span>
            <textarea
              rows={2}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                clearFeedback();
              }}
              placeholder="Hi Ankan, wanted to reach out about…"
              maxLength={2000}
              required
            />
          </label>

          <div className="contact-note-strip__actions">
            <button
              type="submit"
              className="contact-send-btn"
              disabled={sendStatus === 'sending'}
            >
              <Send size={14} strokeWidth={1.9} />
              <span>
                {sendStatus === 'sending'
                  ? 'Sending…'
                  : sendStatus === 'sent'
                    ? 'Sent — send another'
                    : 'Stamp & send'}
              </span>
            </button>
            <a
              href={buildGmailHref()}
              target="_blank"
              rel="noreferrer"
              className="contact-gmail-link"
              onClick={() => {
                playFilmStripRustle();
                setIsOpen(false);
                setIsFlipped(false);
                setIsDispatched(true);
                setStampSignal((n) => n + 1);
              }}
            >
              <Mail size={14} strokeWidth={1.8} />
              <span>Open in Gmail</span>
              <ArrowUpRight size={13} strokeWidth={1.8} />
            </a>
          </div>

          {statusMessage && (
            <p
              className={`contact-send-status contact-send-status--${sendStatus}`}
              role="status"
              aria-live="polite"
            >
              {statusMessage}
            </p>
          )}
        </motion.form>
      )}

      {/* Clean End-Credits Footer */}
      <footer className="contact-credits">
        <nav className="contact-credits__links" aria-label="Direct contact and profile links">
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a href={LINKEDIN_URL} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
            Instagram
          </a>
          <a href={RESUME_PDF_URL} download={RESUME_DOWNLOAD_NAME} className="contact-credits__cv">
            <Download size={13} strokeWidth={1.9} />
            <span>Resume PDF</span>
          </a>
          <a href={EMAIL_URL}>
            Email
          </a>
          <button
            type="button"
            className="contact-credits__top"
            onClick={() => onBackToTop?.()}
          >
            <span>Back to top</span>
            <ArrowUp size={13} strokeWidth={2} />
          </button>
        </nav>

        <div className="contact-credits__reel-line">
          <span>MADE BY ANKAN GIRI</span>
          <span aria-hidden="true">·</span>
          <span>THANKS FOR WATCHING</span>
          <span aria-hidden="true">·</span>
          <span>© 2026</span>
        </div>
      </footer>
    </section>
  );
}

export default ContactSection;
