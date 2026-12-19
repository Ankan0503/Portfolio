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
 * Scroll-linked 3D Cinema Film Roll Transition -> Blank About Pop-Up:
 * 1) Darkroom projector beam sweeps down over the end of the Work section.
 * 2) A 3-plane deep 35mm film roll (trailing blurred depth loop + extruded 3D
 *    hero celluloid strip + foreground warm light leak) rolls across the screen
 *    with scroll-synced mechanical sprocket clicks.
 * 3) The final frame snaps flat into the projector gate with a crisp latch + pop
 *    sound, and the blank About page physically pops up out of that frame.
 */
export function AboutTransition({ transitionRef }) {
  const internalRef = useRef(null);
  const chamberRef = transitionRef ?? internalRef;
  const prefersReduced = useReducedMotion();

  // Audio playback tracking refs
  const lastStepRef = useRef(-1);
  const lastProgressRef = useRef(0);
  const lastTickTimeRef = useRef(0);
  const gatePoppedRef = useRef(false);

  useEffect(() => {
    primeFilmAudio();
  }, []);

  const { scrollYProgress } = useScroll({
    target: chamberRef,
    offset: ['start end', 'end end'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    mass: 0.5,
    restDelta: 0.001,
  });

  // Sync realistic mechanical 35mm sprocket clicks & gate pop-up audio directly to scroll
  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (prefersReduced) return;

    const prev = lastProgressRef.current;
    const delta = latest - prev;
    lastProgressRef.current = latest;

    // 1. Velocity-reactive sprocket advance clicks while the film strip rolls through the gate
    if (latest >= 0.12 && latest <= 0.7) {
      const step = Math.floor((latest - 0.12) / 0.036);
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

    // 2. Crisp projector gate-latch + warm pop sound right as About pops open
    if (!gatePoppedRef.current && prev < 0.71 && latest >= 0.71) {
      gatePoppedRef.current = true;
      playGatePop(true);
    } else if (gatePoppedRef.current && latest <= 0.64) {
      gatePoppedRef.current = false;
      playGatePop(false);
    }
  });

  // 1) Darkroom dimming backdrop & projector lamp beam
  const backdropOpacity = useTransform(smooth, [0.06, 0.24, 0.92], [0, 0.96, 1]);
  const beamOpacity = useTransform(smooth, [0.1, 0.34, 0.78, 0.94], [0, 0.95, 0.85, 0]);
  const beamScale = useTransform(smooth, [0.1, 0.72], [0.88, 1.12]);

  // 2) Background blurred trailing film loop (true Z-depth parallax)
  const backLoopX = useTransform(smooth, [0.08, 0.82], ['38%', '-58%']);
  const backLoopOpacity = useTransform(smooth, [0.12, 0.26, 0.68, 0.82], [0, 0.42, 0.36, 0]);

  // 3) Hero 3D film strip rolling across the gate & straightening into dead-center lock
  //    5 frames: index 0..4; frame 4 (gate frame) sits at right end -> shift X to center it at 0.70!
  const stripX = useTransform(smooth, [0.08, 0.7], ['56%', '-39.5%']);
  const stripY = useTransform(smooth, [0.08, 0.38, 0.7], ['10svh', '-2svh', '0svh']);
  const stripRotateY = useTransform(smooth, [0.08, 0.42, 0.68], [-24, 7, 0]);
  const stripRotateX = useTransform(smooth, [0.08, 0.42, 0.68], [16, 6, 0]);
  const stripRotateZ = useTransform(smooth, [0.08, 0.44, 0.68], [-6.5, 1.8, 0]);
  const stripZ = useTransform(smooth, [0.08, 0.46, 0.7], [-120, 48, 0]);

  // As the About page pops out of the gate frame (0.72 -> 0.96), the surrounding film strip bursts past camera
  const stageScale = useTransform(smooth, [0.08, 0.7, 0.96], [0.9, 1.0, 2.35]);
  const stageOpacity = useTransform(smooth, [0.06, 0.18, 0.76, 0.92], [0, 1, 1, 0]);

  // Specular acetate sheen gliding across the celluloid
  const sheenX = useTransform(smooth, [0.1, 0.72], ['-35%', '42%']);

  // Foreground warm light-leak streak drifting faster in Z-space
  const frontFlareX = useTransform(smooth, [0.12, 0.78], ['32vw', '-38vw']);
  const frontFlareOpacity = useTransform(smooth, [0.14, 0.45, 0.74, 0.86], [0, 0.85, 0.6, 0]);

  // Brief warm optical projector gate flash right at lock-in
  const gateFlashOpacity = useTransform(smooth, [0.66, 0.73, 0.84], [0, 0.78, 0]);

  // 4) Tactile Pop-Up Reveal of the blank About surface bursting straight from the locked frame
  const popupOpacity = useTransform(smooth, [0.69, 0.74], [0, 1]);
  const popupScale = useTransform(smooth, [0.7, 0.86, 0.93, 0.98], [0.34, 1.02, 0.995, 1]);
  const popupY = useTransform(smooth, [0.7, 0.88, 0.98], ['42px', '-4px', '0px']);
  const popupRotateX = useTransform(smooth, [0.7, 0.88], [13, 0]);
  const popupRadius = useTransform(smooth, [0.7, 0.9, 0.97], ['22px', '10px', '0px']);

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
        {/* Darkroom atmospheric backdrop */}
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
            {/* Floating cast shadow + physical extruded film back-edge for true 3D thickness */}
            <div className="film-roll-shadow" />
            <div className="film-roll-extrude" />

            <div className="film-roll-strip">
              <motion.div className="film-roll-strip__sheen" style={{ x: sheenX }} />

              {/* Top backlit sprocket rail */}
              <div className="film-roll-sprockets film-roll-sprockets--top">
                {Array.from({ length: SPROCKET_COUNT }, (_, i) => (
                  <span key={`t-${i}`} className="film-roll-hole" />
                ))}
              </div>

              {/* 35mm Cinema Exposure Frames */}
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

              {/* Bottom backlit sprocket rail */}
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

        {/* Blank About page physically popping up out of the locked 35mm gate frame */}
        <div className="about-popup-shell">
          <motion.div
            className="about-popup-surface"
            style={{
              opacity: popupOpacity,
              scale: popupScale,
              y: popupY,
              rotateX: popupRotateX,
              borderRadius: popupRadius,
            }}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Intentionally blank About canvas ready for the next design phase.
 */
export function AboutSection({ sectionRef }) {
  return (
    <section
      id="about"
      ref={sectionRef}
      className="about-blank-page"
      aria-label="About section"
    />
  );
}

export default AboutTransition;
