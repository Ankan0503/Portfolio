import { useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import {
  DIRECTOR_SLATE_DATA,
  JOURNEY_FRAMES,
  ROOM_PROPS,
  UNEXPOSED_REEL_DATA,
} from './roomPropsData';

/**
 * Tactile physical-artifact inspection overlay for the two focus props inside
 * the Director's Room:
 * - clapperboard -> Hinged cinema slate whose striped clapstick snaps shut on open
 * - filmstrips   -> Backlit 35mm celluloid negative strip with 4 journey frames
 */
export function DarkroomPropOverlay({ activePropId, onSelectProp, onClose }) {
  const activeIndex = ROOM_PROPS.findIndex((p) => p.id === activePropId);
  const activeProp = activeIndex >= 0 ? ROOM_PROPS[activeIndex] : null;

  const goStep = useCallback(
    (delta) => {
      if (activeIndex < 0) return;
      const next = ROOM_PROPS[(activeIndex + delta + ROOM_PROPS.length) % ROOM_PROPS.length];
      onSelectProp(next.id);
    },
    [activeIndex, onSelectProp],
  );

  useEffect(() => {
    if (!activeProp) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        goStep(1);
      } else if (e.key === 'ArrowLeft') {
        goStep(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProp, onClose, goStep]);

  return (
    <AnimatePresence>
      {activeProp && (
        <motion.div
          key="prop-overlay-backdrop"
          className="prop-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`${activeProp.propName} — ${activeProp.chapterTitle}`}
        >
          <motion.div
            key={activeProp.id}
            className={`prop-artifact prop-artifact--${activeProp.id}`}
            initial={{ opacity: 0, y: 26, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 280, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top utility bar: artifact label + prev/next + close */}
            <div className="prop-artifact__bar">
              <span className="prop-artifact__tag">
                <span>{activeProp.index}</span>
                <span className="prop-artifact__sep">/</span>
                <span>{activeProp.propName}</span>
              </span>

              <div className="prop-artifact__nav">
                <button
                  type="button"
                  className="prop-icon-btn"
                  onClick={() => goStep(-1)}
                  aria-label="Previous room object"
                  title="Previous object"
                >
                  <ArrowLeft size={15} strokeWidth={1.9} />
                </button>
                <button
                  type="button"
                  className="prop-icon-btn"
                  onClick={() => goStep(1)}
                  aria-label="Next room object"
                  title="Next object"
                >
                  <ArrowRight size={15} strokeWidth={1.9} />
                </button>
                <button
                  type="button"
                  className="prop-icon-btn prop-icon-btn--close"
                  onClick={onClose}
                  aria-label="Put object back in room"
                  title="Close (Esc)"
                >
                  <X size={16} strokeWidth={2} />
                </button>
              </div>
            </div>

            {/* 1. CINEMA CLAPPERBOARD — Director's Slate */}
            {activeProp.id === 'clapperboard' && (
              <motion.div
                className="slate-board"
                initial={{ y: 0, scale: 1 }}
                animate={{
                  y: [0, 0, 6, -2, 0],
                  scale: [1, 1, 0.992, 1.005, 1],
                }}
                transition={{
                  duration: 0.48,
                  times: [0, 0.42, 0.56, 0.78, 1],
                  ease: 'easeOut',
                }}
              >
                {/* Hinged upper clapstick that swings open and physically snaps shut */}
                <motion.div
                  className="slate-stick slate-stick--top"
                  initial={{ rotate: -34 }}
                  animate={{ rotate: [-34, -34, 0, -3, 0] }}
                  transition={{
                    duration: 0.48,
                    times: [0, 0.22, 0.46, 0.72, 1],
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  aria-hidden="true"
                />
                <div className="slate-stick slate-stick--bottom" aria-hidden="true" />

                <div className="slate-body">
                  <div className="slate-grid-meta">
                    <div>
                      <span className="slate-field">PROD</span>
                      <strong className="slate-val">{DIRECTOR_SLATE_DATA.production}</strong>
                    </div>
                    <div>
                      <span className="slate-field">SCENE</span>
                      <strong className="slate-val">{DIRECTOR_SLATE_DATA.scene}</strong>
                    </div>
                    <div>
                      <span className="slate-field">TAKE</span>
                      <strong className="slate-val">{DIRECTOR_SLATE_DATA.take}</strong>
                    </div>
                    <div>
                      <span className="slate-field">DIRECTOR</span>
                      <strong className="slate-val">{DIRECTOR_SLATE_DATA.director}</strong>
                    </div>
                  </div>

                  <dl className="slate-notes">
                    <div className="slate-notes__row">
                      <dt>NAME</dt>
                      <dd>{DIRECTOR_SLATE_DATA.name}</dd>
                    </div>
                    <div className="slate-notes__row">
                      <dt>EDUCATION</dt>
                      <dd>{DIRECTOR_SLATE_DATA.education}</dd>
                    </div>
                    <div className="slate-notes__row">
                      <dt>ROLL</dt>
                      <dd>{DIRECTOR_SLATE_DATA.roll}</dd>
                    </div>
                    <div className="slate-notes__row">
                      <dt>FOCUS</dt>
                      <dd>{DIRECTOR_SLATE_DATA.focus}</dd>
                    </div>
                    <div className="slate-notes__row">
                      <dt>STATUS</dt>
                      <dd>{DIRECTOR_SLATE_DATA.status}</dd>
                    </div>
                  </dl>
                </div>
              </motion.div>
            )}

            {/* 2. HANGING 35MM FILM STRIPS — Backlit Journey Negatives */}
            {activeProp.id === 'filmstrips' && (
              <div className="negstrip-lightbox">
                <div className="negstrip-header">
                  <h3 className="negstrip-title">The Journey — 3 Exposures</h3>
                  <span className="negstrip-stock">KODAK 5219 · 35MM</span>
                </div>

                <div className="negstrip-acetate">
                  <div className="negstrip-sprockets" aria-hidden="true" />
                  <div className="negstrip-frames">
                    {JOURNEY_FRAMES.map((frame) => (
                      <article key={frame.code} className="negstrip-frame">
                        <div className="negstrip-frame__meta">
                          <span>{frame.code}</span>
                          <span>{frame.era}</span>
                        </div>
                        <h4 className="negstrip-frame__title">{frame.title}</h4>
                        <p className="negstrip-frame__caption">{frame.caption}</p>
                      </article>
                    ))}
                  </div>
                  <div className="negstrip-sprockets" aria-hidden="true" />
                </div>
              </div>
            )}

            {/* 3. UNEXPOSED REEL — Still Shooting / Work in Progress */}
            {activeProp.id === 'unexposed-reel' && (
              <div className="unexposed-card">
                <div className="unexposed-card__frame">
                  <div className="unexposed-card__meta">
                    <span>{UNEXPOSED_REEL_DATA.code}</span>
                    <span>{UNEXPOSED_REEL_DATA.tag}</span>
                  </div>
                  <h3 className="unexposed-card__title">{UNEXPOSED_REEL_DATA.title}</h3>
                  <p className="unexposed-card__caption">{UNEXPOSED_REEL_DATA.caption}</p>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default DarkroomPropOverlay;
