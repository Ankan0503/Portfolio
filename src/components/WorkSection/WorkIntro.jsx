import { motion, useReducedMotion } from 'framer-motion';
import { MoveHorizontal } from 'lucide-react';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

const HEADING_WORDS = [
  { text: 'Every', accent: false },
  { text: 'build', accent: true },
  { text: 'has', accent: false },
  { text: 'a', accent: false },
  { text: 'story.', accent: true },
];

export function WorkIntro({ activeNumber = '01' }) {
  const prefersReduced = useReducedMotion();
  let charCounter = 0;

  return (
    <header className="reel-intro">
      <div className="reel-intro__inner">
        {/* Top Row: Label + Authentic Film Counter Marking */}
        <div className="reel-intro__top">
          <motion.p
            className="reel-intro__label"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
          >
            // 02 — THE PROJECT ARCHIVE
          </motion.p>

          <motion.div
            className="reel-intro__counter"
            aria-label={`Reel 001, 35 millimeter, frame ${activeNumber}`}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.6, delay: 0.1, ease: EDITORIAL_EASE }}
          >
            <span className="reel-rec-dot" aria-hidden="true" />
            <span>REEL 001</span>
            <span className="reel-intro__counter-sep" aria-hidden="true">/</span>
            <span>35MM</span>
            <span className="reel-intro__counter-sep" aria-hidden="true">/</span>
            <span className="reel-intro__counter-active">FRAME {activeNumber}</span>
          </motion.div>
        </div>

        {/* Character-by-character Cormorant Garamond Display Heading + Joyful Pinned Stamp */}
        <div className="reel-intro__headline-row">
          <h2 id="work-section-heading" className="reel-intro__heading" aria-label="Every build has a story.">
            {HEADING_WORDS.map((word, wordIdx) => (
              <span
                key={`${word.text}-${wordIdx}`}
                className={`reel-intro__word ${word.accent ? 'is-accent' : ''}`}
                aria-hidden="true"
              >
                {Array.from(word.text).map((char) => {
                  const idx = charCounter++;
                  return (
                    <span key={`${char}-${idx}`} className="reel-intro__char-mask">
                      <motion.span
                        className="reel-intro__char"
                        initial={
                          prefersReduced
                            ? { opacity: 1, y: '0%' }
                            : { opacity: 0, y: '112%' }
                        }
                        whileInView={{ opacity: 1, y: '0%' }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{
                          duration: 0.68,
                          delay: 0.06 + idx * 0.026,
                          ease: EDITORIAL_EASE,
                        }}
                      >
                        {char}
                      </motion.span>
                    </span>
                  );
                })}
              </span>
            ))}
          </h2>

          <motion.div
            className="reel-intro__sticker"
            aria-hidden="true"
            initial={prefersReduced ? { opacity: 1, rotate: 3 } : { opacity: 0, scale: 0.88, rotate: 6 }}
            whileInView={{ opacity: 1, scale: 1, rotate: 3 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.55, delay: 0.3, ease: EDITORIAL_EASE }}
          >
            <span className="reel-intro__sticker-tape" />
            <span className="reel-intro__sticker-text">crafted with joy ✦</span>
          </motion.div>
        </div>

        {/* Self-drawing joyful sunlit rainbow underline rule */}
        <motion.div
          className="reel-intro__underline"
          aria-hidden="true"
          initial={prefersReduced ? { scaleX: 1 } : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: 0.45 }}
          transition={{ duration: 1.05, delay: 0.34, ease: EDITORIAL_EASE }}
        />

        {/* Supporting Copy + Drag Instruction */}
        <div className="reel-intro__bottom">
          <motion.p
            className="reel-intro__description"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.45 }}
            transition={{ duration: 0.65, delay: 0.38, ease: EDITORIAL_EASE }}
          >
            A collection of ideas, experiments and digital experiences, captured frame by frame.
          </motion.p>

          <motion.div
            className="reel-intro__hint"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.45 }}
            transition={{ duration: 0.6, delay: 0.48, ease: EDITORIAL_EASE }}
          >
            <span className="reel-intro__hint-icon" aria-hidden="true">
              <MoveHorizontal size={15} strokeWidth={1.85} />
            </span>
            <span>HOLD + DRAG RIGHT TO PULL OUT</span>
          </motion.div>
        </div>
      </div>
    </header>
  );
}

export default WorkIntro;
