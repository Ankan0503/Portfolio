import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ImagePlus } from 'lucide-react';
import { playAlbumPageFlip } from '../AboutTransition/filmRollAudio';
import { ALBUM_OPEN_IMAGE_SRC, PHOTO_ALBUM_SPREADS } from './roomPropsData';

function AlbumPrintMount({ entry }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (entry.isEmptySlot) {
    return (
      <figure
        className="heirloom-print heirloom-print--empty"
        style={{ '--print-tilt': `${entry.tilt ?? 0}deg` }}
      >
        <div className="heirloom-empty-frame">
          <span className="album-corner album-corner--tl" aria-hidden="true" />
          <span className="album-corner album-corner--tr" aria-hidden="true" />
          <span className="album-corner album-corner--bl" aria-hidden="true" />
          <span className="album-corner album-corner--br" aria-hidden="true" />
          <ImagePlus size={20} strokeWidth={1.45} className="album-empty-icon" aria-hidden="true" />
          <p className="heirloom-empty-title">Next Exposure</p>
          <p className="heirloom-empty-hint">{entry.slotNote}</p>
        </div>

        <figcaption className="heirloom-caption-block">
          <span className="heirloom-stamp">{entry.stamp}</span>
          <span className="heirloom-caption">{entry.caption}</span>
        </figcaption>
      </figure>
    );
  }

  const tapeClass = entry.tapeVariant || 'diagonal-a';

  return (
    <figure
      className="heirloom-print"
      style={{ '--print-tilt': `${entry.tilt ?? 0}deg` }}
    >
      {/* Translucent aged masking tape holding the mounted print onto cotton paper */}
      {tapeClass === 'top-center' ? (
        <span className="heirloom-tape heirloom-tape--top" aria-hidden="true" />
      ) : (
        <>
          <span
            className={`heirloom-tape ${tapeClass === 'diagonal-b' ? 'heirloom-tape--tr' : 'heirloom-tape--tl'}`}
            aria-hidden="true"
          />
          <span
            className={`heirloom-tape ${tapeClass === 'diagonal-b' ? 'heirloom-tape--bl' : 'heirloom-tape--br'}`}
            aria-hidden="true"
          />
        </>
      )}

      <div className="heirloom-photo-matte">
        {imgFailed ? (
          <div className="album-photo-fallback">
            <span>{entry.stamp}</span>
          </div>
        ) : (
          <div className="heirloom-photo-aperture">
            <img
              src={entry.src}
              alt={entry.alt}
              referrerPolicy="no-referrer"
              loading="lazy"
              draggable={false}
              className="album-photo-img"
              style={{
                objectPosition: entry.objectPosition || '50% 50%',
                transformOrigin: entry.objectPosition || '50% 50%',
                transform: entry.zoom ? `scale(${entry.zoom})` : undefined,
              }}
              onError={() => setImgFailed(true)}
            />
            <span className="album-film-wash" aria-hidden="true" />
          </div>
        )}
      </div>

      <figcaption className="heirloom-caption-block">
        <span className="heirloom-stamp">{entry.stamp}</span>
        <span className="heirloom-caption">{entry.caption}</span>
      </figcaption>
    </figure>
  );
}

/**
 * Heirloom Photo Album spread rendered directly onto the real top-down
 * photograph of an open antique leather & cotton scrapbook on the darkroom
 * desk (album_open_spread_1797706239869.jpg). The physical binding, brass
 * corners, curved gutter, and burgundy silk ribbon remain grounded while
 * prints, ink stamps, and captions turn smoothly from spread to spread.
 */
export function DarkroomPhotoAlbum() {
  const prefersReduced = useReducedMotion();
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [turnDir, setTurnDir] = useState(1);

  const totalSpreads = PHOTO_ALBUM_SPREADS.length;
  const current = PHOTO_ALBUM_SPREADS[spreadIndex];

  const turnTo = useCallback(
    (nextIndex, direction) => {
      if (nextIndex < 0 || nextIndex >= totalSpreads || nextIndex === spreadIndex) return;
      playAlbumPageFlip();
      setTurnDir(direction);
      setSpreadIndex(nextIndex);
    },
    [spreadIndex, totalSpreads],
  );

  const goPrev = useCallback(() => {
    if (spreadIndex > 0) turnTo(spreadIndex - 1, -1);
  }, [spreadIndex, turnTo]);

  const goNext = useCallback(() => {
    if (spreadIndex < totalSpreads - 1) turnTo(spreadIndex + 1, 1);
  }, [spreadIndex, totalSpreads, turnTo]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') {
        e.stopPropagation();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.stopPropagation();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [goNext, goPrev]);

  return (
    <div className="heirloom-album">
      {/* Desktop/Tablet: Photorealistic 16:9 open leather album with live mounted prints */}
      <div className="heirloom-stage">
        <img
          src={ALBUM_OPEN_IMAGE_SRC}
          alt="Open antique espresso-leather photo album with blank cream archival pages resting on a scarred wooden darkroom desk"
          className="heirloom-book-photo"
          referrerPolicy="no-referrer"
          draggable={false}
        />

        {/* Animated page-turn shadow sweep across center gutter */}
        <AnimatePresence initial={false}>
          {!prefersReduced && (
            <motion.div
              key={`sweep-${current.id}`}
              className="heirloom-turn-shadow"
              initial={{ opacity: 0.42, x: turnDir > 0 ? '18%' : '-18%' }}
              animate={{ opacity: 0, x: turnDir > 0 ? '-12%' : '12%' }}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              aria-hidden="true"
            />
          )}
        </AnimatePresence>

        {/* Left & Right print regions mapped precisely inside the real cream pages */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id}
            className="heirloom-spread-layer"
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, x: turnDir > 0 ? 18 : -18 }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, x: turnDir > 0 ? -18 : 18 }
            }
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Left cotton page */}
            <div className="heirloom-page heirloom-page--left">
              <div className="heirloom-page__folio">
                <span>Director&apos;s Album</span>
                <span>{current.left.pageNum}</span>
              </div>
              <div className="heirloom-page__slot">
                <AlbumPrintMount entry={current.left} />
              </div>
            </div>

            {/* Right cotton page */}
            <div className="heirloom-page heirloom-page--right">
              <div className="heirloom-page__folio">
                <span>Off-Screen &amp; Field</span>
                <span>{current.right.pageNum}</span>
              </div>
              <div className="heirloom-page__slot">
                <AlbumPrintMount entry={current.right} />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Invisible left/right page edge hit targets for natural book flipping */}
        {spreadIndex > 0 && (
          <button
            type="button"
            className="heirloom-edge-hit heirloom-edge-hit--left"
            onClick={goPrev}
            aria-label="Turn to previous album spread"
          />
        )}
        {spreadIndex < totalSpreads - 1 && (
          <button
            type="button"
            className="heirloom-edge-hit heirloom-edge-hit--right"
            onClick={goNext}
            aria-label="Turn to next album spread"
          />
        )}
      </div>

      {/* Clean unboxed page-turn controls */}
      <div className="album-controls">
        <button
          type="button"
          className="album-turn-btn"
          onClick={goPrev}
          disabled={spreadIndex === 0}
          aria-label="Previous album spread"
        >
          <ChevronLeft size={16} strokeWidth={1.8} />
          <span>Previous page</span>
        </button>

        <div className="album-progress" aria-live="polite">
          <span>{current.label}</span>
          <span className="album-progress__sep" aria-hidden="true">·</span>
          <span>
            Spread {spreadIndex + 1} / {totalSpreads}
          </span>
        </div>

        <button
          type="button"
          className="album-turn-btn"
          onClick={goNext}
          disabled={spreadIndex === totalSpreads - 1}
          aria-label="Next album spread"
        >
          <span>Next page</span>
          <ChevronRight size={16} strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}

export default DarkroomPhotoAlbum;
