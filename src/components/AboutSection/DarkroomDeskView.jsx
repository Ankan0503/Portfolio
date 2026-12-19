import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { playLampFlickerTick } from '../AboutTransition/filmRollAudio';
import {
  DESK_IMAGE_SRC,
  DESK_ITEMS,
  DESK_NATURAL_HEIGHT,
  DESK_NATURAL_WIDTH,
} from './roomPropsData';

const DESK_ASPECT = DESK_NATURAL_WIDTH / DESK_NATURAL_HEIGHT;

function projectDeskCoverPercent(u, v, boxW, boxH) {
  const objX = 0.5;
  const objY = 0.5;
  const boxAspect = boxW / Math.max(1, boxH);

  let sx = u;
  let sy = v;
  if (boxAspect > DESK_ASPECT) {
    const scaleY = boxAspect / DESK_ASPECT;
    sy = (v - objY) * scaleY + objY;
  } else {
    const scaleX = DESK_ASPECT / boxAspect;
    sx = (u - objX) * scaleX + objX;
  }

  return {
    leftPct: Math.max(12, Math.min(88, sx * 100)),
    topPct: Math.max(18, Math.min(84, sy * 100)),
  };
}

/**
 * Full-screen photorealistic top-down overhead inspection of the Director's
 * Desk showing BOTH the heirloom leather & linen Photo Album (left) and the
 * unexposed 35mm cinema film reel (right) under the warm pendant lamp.
 */
export function DarkroomDeskView({
  isOpen,
  suspended = false,
  onSelectItem,
  onBackToRoom,
}) {
  const prefersReduced = useReducedMotion();
  const stageRef = useRef(null);
  const lampPoolRef = useRef(null);
  const lampDimRef = useRef(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [positions, setPositions] = useState(() =>
    DESK_ITEMS.map((item) => ({
      id: item.id,
      leftPct: item.u * 100,
      topPct: item.v * 100,
    })),
  );

  // Keep both overhead focus dots pinned precisely onto the physical album & reel
  useEffect(() => {
    if (!isOpen) return undefined;
    const node = stageRef.current;
    if (!node) return undefined;

    const update = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      setPositions(
        DESK_ITEMS.map((item) => ({
          id: item.id,
          ...projectDeskCoverPercent(item.u, item.v, rect.width, rect.height),
        })),
      );
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(node);
    window.addEventListener('resize', update, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [isOpen]);

  // Escape backs out to the wide-angle room only when no desk item overlay is open on top
  useEffect(() => {
    if (!isOpen || suspended) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onBackToRoom();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, suspended, onBackToRoom]);

  // Stochastic tungsten filament flicker + clearly visible pendulum light-pool sway
  useEffect(() => {
    if (!isOpen || suspended || prefersReduced) return undefined;

    let raf = 0;
    let level = 0.94;
    let nextFlickerAt = performance.now() + 650 + Math.random() * 1400;
    let flickerEndAt = 0;
    let flickerTarget = 0.94;

    const tick = (now) => {
      if (now >= nextFlickerAt) {
        // Noticeable 90-180ms filament dip (with occasional quick double-stutter)
        flickerTarget = 0.34 + Math.random() * 0.24;
        flickerEndAt = now + 90 + Math.random() * 95;
        const doubleHit = Math.random() < 0.38;
        nextFlickerAt = doubleHit
          ? flickerEndAt + 65 + Math.random() * 55
          : now + 950 + Math.random() * 2100;
        if (flickerTarget < 0.48) {
          playLampFlickerTick(0.45);
        }
      }

      const target = now < flickerEndAt ? flickerTarget : 0.95 + Math.sin(now * 0.0028) * 0.04;
      level += (target - level) * 0.32;

      const swayX = Math.sin(now * 0.0014) * 34;
      const swayY = Math.cos(now * 0.0020) * 12;

      if (lampPoolRef.current) {
        lampPoolRef.current.style.transform = `translate3d(${swayX.toFixed(1)}px, ${swayY.toFixed(1)}px, 0)`;
        lampPoolRef.current.style.opacity = Math.max(0.28, Math.min(1, level)).toFixed(3);
      }
      if (lampDimRef.current) {
        // Clearly perceptible shadow dip across the workbench when the bulb flickers
        const dimOpacity = Math.max(0, (0.96 - level) * 0.72);
        lampDimRef.current.style.opacity = Math.min(0.46, dimOpacity).toFixed(3);
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isOpen, suspended, prefersReduced]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="desk-topdown-view"
          className={`desk-view ${suspended ? 'is-suspended' : ''}`.trim()}
          role="dialog"
          aria-modal="true"
          aria-label="Top-down view of the Director's Desk"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.16 : 0.34 }}
        >
          {/* Real full-bleed overhead photograph of the scarred oak workbench */}
          <motion.div
            ref={stageRef}
            className="desk-view__stage"
            initial={prefersReduced ? false : { scale: 1.07 }}
            animate={{ scale: 1 }}
            exit={prefersReduced ? undefined : { scale: 1.04 }}
            transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
          >
            <img
              src={DESK_IMAGE_SRC}
              alt="Overhead top-down view of the wooden director's desk with a leather-bound photo album on the left and an unexposed 35mm film reel on the right"
              className={`desk-view__photo ${imgLoaded ? 'is-loaded' : ''}`.trim()}
              referrerPolicy="no-referrer"
              draggable={false}
              onLoad={() => setImgLoaded(true)}
            />

            {/* Subtle warm overhead tungsten breathing glow + flicker + edge vignette */}
            <div ref={lampDimRef} className="desk-view__flicker-dim" aria-hidden="true" />
            <div className="desk-view__vignette" aria-hidden="true" />
            <div ref={lampPoolRef} className="desk-view__lamp-warmth" aria-hidden="true" />

            {/* Two crisp white Hitman/GTA-style focus dots directly on Album & Unexposed Reel */}
            <div className="desk-view__hotspots" aria-hidden={suspended}>
              {DESK_ITEMS.map((item, idx) => {
                const pos = positions[idx];
                if (!pos) return null;
                const isLabelLeft = item.u > 0.55;

                return (
                  <button
                    key={item.id}
                    type="button"
                    tabIndex={suspended ? -1 : 0}
                    className={`desk-hotspot ${isLabelLeft ? 'is-label-left' : ''}`.trim()}
                    style={{
                      left: `${pos.leftPct.toFixed(2)}%`,
                      top: `${pos.topPct.toFixed(2)}%`,
                      transitionDelay: prefersReduced ? '0ms' : `${220 + idx * 110}ms`,
                    }}
                    onClick={() => onSelectItem(item.id)}
                    aria-label={`Open ${item.propName}: ${item.chapterTitle}`}
                  >
                    <span className="room-focus-dot" aria-hidden="true">
                      <span className="room-focus-dot__wave" />
                      <span className="room-focus-dot__ring" />
                      <span className="room-focus-dot__core" />
                    </span>
                    <span className="desk-hotspot__label">
                      <span className="desk-hotspot__title">{item.chapterTitle}</span>
                      <span className="desk-hotspot__sub">{item.propName}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Minimal unobtrusive top bar */}
          <div className="desk-view__topbar">
            <button
              type="button"
              className="desk-back-btn"
              onClick={onBackToRoom}
              aria-label="Return to wide room view"
            >
              <ArrowLeft size={15} strokeWidth={1.9} />
              <span>Back to room</span>
            </button>

            <span className="desk-view__caption" aria-hidden="true">
              Director&apos;s Workbench · Top View
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default DarkroomDeskView;
