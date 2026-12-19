import { useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import {
  DIRECTOR_SLATE_DATA,
  JOURNEY_FRAMES,
  ROOM_PROPS,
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
              <div className="slate-board">
                {/* Hinged upper clapstick that physically snaps shut on open */}
                <motion.div
                  className="slate-stick slate-stick--top"
                  initial={{ rotate: -19 }}
                  animate={{ rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.06 }}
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
                </div>
              </div>
            )}

            {/* 2. HANGING 35MM FILM STRIPS — Backlit Journey Negatives */}
            {activeProp.id === 'filmstrips' && (
              <div className="negstrip-lightbox">
                <div className="negstrip-header">
                  <h3 className="negstrip-title">The Journey — 4 Exposures</h3>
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default DarkroomPropOverlay;
