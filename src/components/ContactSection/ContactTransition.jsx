import { useEffect, useRef } from 'react';
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  playFilmStripRustle,
  playPullChainClick,
  primeFilmAudio,
} from '../AboutTransition/filmRollAudio';
import './ContactTransition.css';

const DESK_MOTES = [
  { id: 1, left: '34%', top: '34%', size: 4, dx: -28, dy: 52, delay: 0.62, peak: 0.76, end: 0.92 },
  { id: 2, left: '46%', top: '26%', size: 3, dx: 18, dy: 68, delay: 0.64, peak: 0.78, end: 0.94 },
  { id: 3, left: '54%', top: '32%', size: 5, dx: -22, dy: 58, delay: 0.63, peak: 0.77, end: 0.93 },
  { id: 4, left: '63%', top: '40%', size: 3.5, dx: 30, dy: 44, delay: 0.65, peak: 0.79, end: 0.94 },
  { id: 5, left: '42%', top: '48%', size: 3, dx: -16, dy: 38, delay: 0.66, peak: 0.8, end: 0.95 },
  { id: 6, left: '58%', top: '52%', size: 4, dx: 24, dy: 46, delay: 0.65, peak: 0.78, end: 0.93 },
];

function SpotlightMote({ mote, progress }) {
  const x = useTransform(progress, [mote.delay, mote.end], [0, mote.dx]);
  const y = useTransform(progress, [mote.delay, mote.end], [0, mote.dy]);
  const opacity = useTransform(progress, [mote.delay, mote.peak, mote.end], [0, 0.72, 0]);
  const scale = useTransform(progress, [mote.delay, mote.peak, mote.end], [0.4, 1.15, 0.5]);

  return (
    <motion.span
      className="contact-trans__mote"
      style={{
        left: mote.left,
        top: mote.top,
        width: `${mote.size}px`,
        height: `${mote.size}px`,
        x,
        y,
        opacity,
        scale,
      }}
      aria-hidden="true"
    />
  );
}

/**
 * Scroll-linked Darkroom -> Writing Desk Transition:
 * 1) A soft velvet-obsidian blackout rises seamlessly over the bottom of the Director's Room.
 * 2) Once pinned, a brushed-brass overhead lamp shade drops in from top center.
 * 3) Crossing the lamp threshold triggers a subtle pull-chain click + incandescent tungsten
 *    filament flare, pouring a warm golden spotlight cone & drifting dust motes downward.
 * 4) A hairline "Drop a line." chapter mark breathes inside the beam, then the warm desk pool
 *    expands wide to reveal the live 3D airmail envelope settling onto the leather blotter.
 */
export function ContactTransition({ transitionRef, scrollProgress }) {
  const internalRef = useRef(null);
  const chamberRef = transitionRef ?? internalRef;
  const prefersReduced = useReducedMotion();

  const lampClickedRef = useRef(false);
  const paperWhisperRef = useRef(false);

  useEffect(() => {
    primeFilmAudio();
  }, []);

  const { scrollYProgress: localProgress } = useScroll({
    target: chamberRef,
    offset: ['start end', 'end end'],
  });

  const activeProgress = scrollProgress ?? localProgress;

  const smooth = useSpring(activeProgress, {
    stiffness: 250,
    damping: 32,
    mass: 0.45,
    restDelta: 0.001,
  });

  // Tactile Web Audio cues synced cleanly once per pass across the lamp click & envelope settle
  useMotionValueEvent(activeProgress, 'change', (latest) => {
    if (prefersReduced) return;

    if (!lampClickedRef.current && latest >= 0.65 && latest <= 0.86) {
      lampClickedRef.current = true;
      playPullChainClick();
    } else if (lampClickedRef.current && latest <= 0.56) {
      lampClickedRef.current = false;
    }

    if (!paperWhisperRef.current && latest >= 0.86) {
      paperWhisperRef.current = true;
      playFilmStripRustle();
    } else if (paperWhisperRef.current && latest <= 0.72) {
      paperWhisperRef.current = false;
    }
  });

  // Phase 1: Velvet darkroom curtain melts the Director's Room into #090807 obsidian
  const scrimOpacity = useTransform(smooth, [0.1, 0.46, 0.84, 0.96], [0, 1, 1, 0]);

  // Subtle brass drafting seam & horizon glow drawing focus downward
  const seamOpacity = useTransform(smooth, [0.3, 0.54, 0.78, 0.9], [0, 0.65, 0.4, 0]);
  const seamScaleY = useTransform(smooth, [0.3, 0.62], [0.05, 1]);

  // Phase 2: Overhead pendant lamp shade drops gently from the ceiling
  const lampY = useTransform(smooth, [0.46, 0.64, 0.84, 0.96], ['-18svh', '0svh', '0svh', '-14svh']);
  const lampOpacity = useTransform(smooth, [0.46, 0.56, 0.84, 0.94], [0, 1, 1, 0]);

  // Tungsten bulb warm-up flicker at click-on (0.64 -> 0.95)
  const bulbGlowOpacity = useTransform(smooth, [0.62, 0.65, 0.68, 0.86, 0.95], [0, 0.95, 1, 0.92, 0]);
  const coneOpacity = useTransform(smooth, [0.63, 0.7, 0.85, 0.96], [0, 0.96, 0.9, 0]);
  const coneScaleX = useTransform(smooth, [0.63, 0.72, 0.95], [0.22, 1.0, 1.85]);
  const coneScaleY = useTransform(smooth, [0.63, 0.72, 0.95], [0.4, 1.0, 1.25]);

  // Warm pool lighting up the tabletop directly below the cone
  const poolOpacity = useTransform(smooth, [0.65, 0.73, 0.87, 0.97], [0, 0.92, 0.78, 0]);
  const poolScale = useTransform(smooth, [0.65, 0.78, 0.97], [0.35, 1.0, 2.3]);

  // Hairline editorial title card framed inside the warm cone
  const titleOpacity = useTransform(smooth, [0.66, 0.73, 0.8, 0.87], [0, 1, 1, 0]);
  const titleY = useTransform(smooth, [0.66, 0.74, 0.87], ['18px', '0px', '-14px']);
  const titleScale = useTransform(smooth, [0.66, 0.76, 0.87], [0.96, 1.0, 1.03]);

  // Crisp expanding brass-tinted aperture ring dissolving seamlessly onto the live 3D desk
  const ringOpacity = useTransform(smooth, [0.78, 0.84, 0.96], [0, 0.55, 0]);
  const ringScale = useTransform(smooth, [0.78, 0.96], [0.38, 1.45]);

  if (prefersReduced) {
    return (
      <div ref={chamberRef} className="contact-transition-chamber" aria-hidden="true">
        <div className="contact-transition-viewport">
          <motion.div className="contact-trans__scrim" style={{ opacity: scrimOpacity }} />
        </div>
      </div>
    );
  }

  return (
    <div ref={chamberRef} className="contact-transition-chamber" aria-hidden="true">
      <div className="contact-transition-viewport">
        {/* Seamless obsidian blackout veil melting out of the Director's Room */}
        <motion.div className="contact-trans__scrim" style={{ opacity: scrimOpacity }} />

        {/* Delicate vertical brass plumb line guiding the eye down toward the desk */}
        <motion.div
          className="contact-trans__plumb"
          style={{ opacity: seamOpacity, scaleY: seamScaleY }}
        />

        {/* Volumetric tungsten spotlight cone */}
        <motion.div
          className="contact-trans__cone"
          style={{ opacity: coneOpacity, scaleX: coneScaleX, scaleY: coneScaleY }}
        />

        {/* Elliptical golden light pool landing right over the leather blotter */}
        <motion.div
          className="contact-trans__pool"
          style={{ opacity: poolOpacity, scale: poolScale }}
        />

        {/* Expanding subtle brass aperture ring clearing straight into the 3D envelope */}
        <motion.div
          className="contact-trans__ring"
          style={{ opacity: ringOpacity, scale: ringScale }}
        />

        {/* Floating warm dust motes drifting downward inside the beam */}
        <div className="contact-trans__motes">
          {DESK_MOTES.map((mote) => (
            <SpotlightMote key={mote.id} mote={mote} progress={smooth} />
          ))}
        </div>

        {/* Minimal overhead brushed-brass pendant shade descending at top center */}
        <motion.div
          className="contact-trans__lamp"
          style={{ y: lampY, opacity: lampOpacity }}
        >
          <span className="contact-trans__cord" />
          <span className="contact-trans__cap" />
          <span className="contact-trans__shade">
            <motion.span
              className="contact-trans__bulb"
              style={{ opacity: bulbGlowOpacity }}
            />
          </span>
        </motion.div>

        {/* Quiet correspondence title mark breathing inside the spotlight pool */}
        <motion.div
          className="contact-trans__title"
          style={{ opacity: titleOpacity, y: titleY, scale: titleScale }}
        >
          <span className="contact-trans__eyebrow">FINAL REEL · CORRESPONDENCE</span>
          <span className="contact-trans__headline">
            Drop a <em>line.</em>
          </span>
        </motion.div>
      </div>
    </div>
  );
}

export default ContactTransition;
