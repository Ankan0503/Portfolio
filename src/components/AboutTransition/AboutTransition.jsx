import { useEffect, useRef } from 'react';
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { playGatePop, playSprocketTick, primeFilmAudio } from './filmRollAudio';
import './AboutTransition.css';

const SPROCKET_COUNT = 26;

const TRANSITION_FRAMES = [
  { id: 'f1', code: '06A', stock: 'REEL 01', variant: 'amber', mark: null },
  { id: 'f2', code: '07A', stock: '35MM', variant: 'countdown', mark: '3' },
  { id: 'f3', code: '08A', stock: 'KODAK 400', variant: 'leak', mark: '2' },
  { id: 'f4', code: '09A', stock: 'GATE', variant: 'countdown', mark: '1' },
  { id: 'gate', code: '10A', stock: 'REEL 02', variant: 'gate', mark: null },
];

/**
 * Scroll-linked 3D Cinema Film Roll Transition opening seamlessly into About:
 * 1) Darkroom projector beam dims the Work canvas (0.04 -> 0.22).
 * 2) Multi-plane 3D 35mm film strip sweeps across with mechanical sprocket audio (0.08 -> 0.74).
 * 3) Final frame locks dead-center (0.74) with gate-latch + pop sound, then the film strip
 *    and darkroom scrim burst open (0.74 -> 0.94) revealing the real About section already
 *    sitting right in place at top: 0 — zero extra scroll needed.
 */
export function AboutTransition({ transitionRef, scrollProgress }) {
  const internalRef = useRef(null);
  const chamberRef = transitionRef ?? internalRef;
  const prefersReduced = useReducedMotion();

  const lastStepRef = useRef(-1);
  const lastProgressRef = useRef(0);
  const lastTickTimeRef = useRef(0);
  const gatePoppedRef = useRef(false);

  useEffect(() => {
    primeFilmAudio();
  }, []);

  const { scrollYProgress: localProgress } = useScroll({
    target: chamberRef,
    offset: ['start end', 'end end'],
  });

  const activeProgress = scrollProgress ?? localProgress;

  const smooth = useSpring(activeProgress, {
    stiffness: 260,
    damping: 32,
    mass: 0.45,
    restDelta: 0.001,
  });

  // Sync realistic mechanical 35mm sprocket clicks & gate pop-up audio directly to scroll
  useMotionValueEvent(activeProgress, 'change', (latest) => {
    if (prefersReduced) return;

    const prev = lastProgressRef.current;
    const delta = latest - prev;
    lastProgressRef.current = latest;

    if (latest >= 0.1 && latest <= 0.73) {
      const step = Math.floor((latest - 0.1) / 0.038);
      const now = performance.now();
      if (step !== lastStepRef.current && now - lastTickTimeRef.current >= 42) {
        lastStepRef.current = step;
        lastTickTimeRef.current = now;
        const speed = Math.min(1, Math.abs(delta) * 28);
        playSprocketTick(speed);
      }
    } else {
      lastStepRef.current = -1;
    }

    if (!gatePoppedRef.current && prev < 0.74 && latest >= 0.74) {
      gatePoppedRef.current = true;
      playGatePop(true);
    } else if (gatePoppedRef.current && latest <= 0.68) {
      gatePoppedRef.current = false;
      playGatePop(false);
    }
  });

  // 1) Darkroom dimming scrim covers Work while rolling, then dissolves cleanly to expose real About
  const backdropOpacity = useTransform(smooth, [0.05, 0.22, 0.74, 0.91], [0, 1, 1, 0]);
  const beamOpacity = useTransform(smooth, [0.08, 0.3, 0.76, 0.92], [0, 0.95, 0.85, 0]);
  const beamScale = useTransform(smooth, [0.08, 0.74], [0.88, 1.12]);

  // 2) Background blurred trailing film loop (true Z-depth parallax)
  const backLoopX = useTransform(smooth, [0.08, 0.84], ['38%', '-58%']);
  const backLoopOpacity = useTransform(smooth, [0.1, 0.24, 0.7, 0.84], [0, 0.42, 0.36, 0]);

  // 3) Hero 3D film strip rolling across the gate & snapping dead-center on Frame 10A at 0.74
  const stripX = useTransform(smooth, [0.08, 0.74], ['56%', '-39.3%']);
  const stripY = useTransform(smooth, [0.08, 0.4, 0.74], ['10svh', '-2svh', '0svh']);
  const stripRotateY = useTransform(smooth, [0.08, 0.44, 0.72], [-24, 7, 0]);
  const stripRotateX = useTransform(smooth, [0.08, 0.44, 0.72], [16, 6, 0]);
  const stripRotateZ = useTransform(smooth, [0.08, 0.46, 0.72], [-6.5, 1.8, 0]);
  const stripZ = useTransform(smooth, [0.08, 0.48, 0.74], [-120, 48, 0]);

  // Film strip bursts past the camera as the real About section pops through the locked frame
  const stageScale = useTransform(smooth, [0.08, 0.74, 0.96], [0.9, 1.0, 2.45]);
  const stageOpacity = useTransform(smooth, [0.05, 0.16, 0.78, 0.93], [0, 1, 1, 0]);

  // Glossy acetate reflection sweeping across the film strip
  const sheenX = useTransform(smooth, [0.08, 0.74], ['-35%', '42%']);

  // Foreground warm light-leak streak drifting faster in foreground Z-space
  const frontFlareX = useTransform(smooth, [0.1, 0.8], ['32vw', '-38vw']);
  const frontFlareOpacity = useTransform(smooth, [0.12, 0.46, 0.76, 0.88], [0, 0.85, 0.58, 0]);

  // Brief warm optical projector gate flash right at lock-in
  const gateFlashOpacity = useTransform(smooth, [0.7, 0.76, 0.88], [0, 0.74, 0]);

  // Hollow expanding amber aperture gate frame framing the popping About page
  const apertureOpacity = useTransform(smooth, [0.72, 0.78, 0.93], [0, 0.9, 0]);
  const apertureScale = useTransform(smooth, [0.72, 0.94], [0.34, 1.06]);
  const apertureRadius = useTransform(smooth, [0.72, 0.92], ['22px', '0px']);

  if (prefersReduced) {
    return (
      <div ref={chamberRef} className="about-transition-chamber" aria-hidden="true">
        <div className="about-transition-viewport">
          <motion.div className="film-trans-backdrop" style={{ opacity: backdropOpacity }} />
        </div>
      </div>
    );
  }

  return (
    <div ref={chamberRef} className="about-transition-chamber" aria-hidden="true">
      <div className="about-transition-viewport">
        {/* Darkroom dimming scrim that dissolves out right as About pops in underneath */}
        <motion.div className="film-trans-backdrop" style={{ opacity: backdropOpacity }} />

        {/* Overhead projector lamp light cone */}
        <motion.div
          className="film-trans-beam"
          style={{ opacity: beamOpacity, scale: beamScale }}
        />

        {/* Depth Plane 1 (Rear): Soft blurred trailing loop of the 35mm film roll */}
        <motion.div
          className="film-roll-depth-back"
          style={{
            x: backLoopX,
            y: '-50%',
            z: -220,
            rotateX: 19,
            rotateY: 16,
            rotateZ: 7,
            opacity: backLoopOpacity,
          }}
        >
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="film-roll-depth-back__cell" />
          ))}
        </motion.div>

        {/* Depth Plane 2 (Hero): 3D Extruded 35mm Film Roll sweeping through the projector gate */}
        <motion.div
          className="film-roll-stage-3d"
          style={{ scale: stageScale, opacity: stageOpacity }}
        >
          <motion.div
            className="film-roll-rig"
            style={{
              x: stripX,
              y: stripY,
              z: stripZ,
              rotateX: stripRotateX,
              rotateY: stripRotateY,
              rotateZ: stripRotateZ,
            }}
          >
            <div className="film-roll-shadow" />
            <div className="film-roll-extrude" />

            <div className="film-roll-strip">
              <motion.div className="film-roll-strip__sheen" style={{ x: sheenX }} />

              <div className="film-roll-sprockets film-roll-sprockets--top">
                {Array.from({ length: SPROCKET_COUNT }, (_, i) => (
                  <span key={`t-${i}`} className="film-roll-hole" />
                ))}
              </div>

              <div className="film-roll-frames">
                {TRANSITION_FRAMES.map((frame) => (
                  <div
                    key={frame.id}
                    className={`film-roll-frame film-roll-frame--${frame.variant}`}
                  >
                    <div className="film-roll-frame__code">
                      <span>▸ {frame.code}</span>
                      <span>{frame.stock}</span>
                    </div>

                    {frame.mark ? (
                      <div className="film-roll-crosshair">{frame.mark}</div>
                    ) : frame.variant === 'amber' ? (
                      <div className="film-roll-frame__motif" />
                    ) : null}

                    <div className="film-roll-frame__code">
                      <span>35MM</span>
                      <span>AG/</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="film-roll-sprockets film-roll-sprockets--bottom">
                {Array.from({ length: SPROCKET_COUNT }, (_, i) => (
                  <span key={`b-${i}`} className="film-roll-hole" />
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Depth Plane 3 (Foreground): Warm amber light-leak gliding across foreground Z-space */}
        <motion.div
          className="film-trans-flare-front"
          style={{ x: frontFlareX, opacity: frontFlareOpacity }}
        />

        {/* Crisp warm projector gate flash at lock-in */}
        <motion.div className="film-trans-gate-flash" style={{ opacity: gateFlashOpacity }} />

        {/* Hollow glowing aperture border bursting outward as real About pops through */}
        <div className="about-popup-shell">
          <motion.div
            className="film-trans-aperture-ring"
            style={{
              opacity: apertureOpacity,
              scale: apertureScale,
              borderRadius: apertureRadius,
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default AboutTransition;
