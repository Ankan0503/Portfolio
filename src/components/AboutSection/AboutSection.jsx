import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { playPullChainClick, primeFilmAudio } from '../AboutTransition/filmRollAudio';
import { DarkroomLightingCanvas } from './DarkroomLightingCanvas';
import { OverheadPendantLamp } from './OverheadPendantLamp';
import './AboutSection.css';

/**
 * About Section — Scene 1: Inside the Darkroom (Unobstructed Room Stage).
 * Photorealistic analog darkroom environment driven by a physically swinging,
 * flickering overhead pendant lamp, volumetric dust-mote rays, and interactive
 * brass pull-chain.
 */
export function AboutSection({ sectionRef }) {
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

  const isInView = useInView(internalRef, { amount: 0.12 });

  const [lampMode, setLampMode] = useState('tungsten'); // 'tungsten' | 'safelight'
  const [chainPulled, setChainPulled] = useState(false);
  const [igniteSignal, setIgniteSignal] = useState(0);
  const pullTimerRef = useRef(0);

  useEffect(() => {
    primeFilmAudio();
    return () => clearTimeout(pullTimerRef.current);
  }, []);

  const handlePullLampChain = useCallback(() => {
    playPullChainClick();
    setChainPulled(true);
    clearTimeout(pullTimerRef.current);
    pullTimerRef.current = window.setTimeout(() => setChainPulled(false), 210);
    setLampMode((prev) => (prev === 'tungsten' ? 'safelight' : 'tungsten'));
    setIgniteSignal((n) => n + 1);
  }, []);

  return (
    <section
      id="about"
      ref={setMergedRef}
      className={`about-darkroom ${lampMode === 'safelight' ? 'is-safelight' : ''}`.trim()}
      aria-label="About — Inside the Darkroom"
    >
      {/* 1. Photorealistic lamp-free analog darkroom interior reacting live to --lamp-i */}
      <div className="darkroom-photo-layer" aria-hidden="true">
        <img
          src="/src/assets/images/darkroom_wall_clean_1797692382897.jpg"
          alt=""
          className="darkroom-photo"
          referrerPolicy="no-referrer"
          draggable={false}
        />
      </div>

      {/* 2. Ruby-amber safelight tint wash + swaying wall-light pool + deep room vignette */}
      <div className="darkroom-safelight-wash" aria-hidden="true" />
      <div className="darkroom-wall-pool" aria-hidden="true" />
      <div className="darkroom-vignette" aria-hidden="true" />

      {/* 3. Real-time stochastic lamp flicker + volumetric dust-mote rays canvas */}
      <DarkroomLightingCanvas
        hostRef={internalRef}
        mode={lampMode}
        igniteSignal={igniteSignal}
        isInView={isInView}
        reducedMotion={Boolean(prefersReduced)}
      />

      {/* 4. Subtle analog 35mm grain overlay */}
      <div className="darkroom-grain" aria-hidden="true" />

      {/* 5. Physically swinging overhead pendant lamp, glowing Edison bulb & attached brass pull-chain */}
      <OverheadPendantLamp
        lampMode={lampMode}
        chainPulled={chainPulled}
        onPullChain={handlePullLampChain}
      />
    </section>
  );
}

export default AboutSection;
