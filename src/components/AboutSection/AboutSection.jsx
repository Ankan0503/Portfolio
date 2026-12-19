import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { playPullChainClick, primeFilmAudio } from '../AboutTransition/filmRollAudio';
import { DarkroomLightingCanvas } from './DarkroomLightingCanvas';
import { DarkroomRoomSurface } from './DarkroomRoomSurface';
import { OverheadPendantLamp } from './OverheadPendantLamp';
import './AboutSection.css';

const ROOM_IMAGE_SRC = '/src/assets/images/darkroom_director_props_1797695799327.jpg';

/**
 * About Section — Scene 1: Inside the Darkroom.
 * Starts dark and softly out of focus with the overhead lamp OFF by default.
 * Pulling the brass lamp chain ignites the flickering tungsten filament and
 * triggers a slow, cinematic camera rack-focus reveal of the entire room.
 */
export function AboutSection({ sectionRef }) {
  const prefersReduced = useReducedMotion();
  const internalRef = useRef(null);
  const windStateRef = useRef({ windGust: 0.35, pendAngle: 0.025, intensity: 0 });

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

  // Lamp starts OFF by default — visitor tugs the brass chain to illuminate & focus the room
  const [lampOn, setLampOn] = useState(false);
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
    pullTimerRef.current = window.setTimeout(() => setChainPulled(false), 220);
    setLampOn((prev) => !prev);
    setIgniteSignal((n) => n + 1);
  }, []);

  return (
    <section
      id="about"
      ref={setMergedRef}
      className={`about-darkroom ${!lampOn ? 'is-lamp-off' : 'is-lamp-on'}`.trim()}
      aria-label="About — Inside the Darkroom"
    >
      {/* 1. Photorealistic wide-angle studio surface with live GPU wind-rippling linen curtains */}
      <DarkroomRoomSurface
        src={ROOM_IMAGE_SRC}
        windStateRef={windStateRef}
        isInView={isInView}
        reducedMotion={Boolean(prefersReduced)}
      />

      {/* 2. Swaying warm cast wall-light pool + deep darkroom vignette */}
      <div className="darkroom-wall-pool" aria-hidden="true" />
      <div className="darkroom-vignette" aria-hidden="true" />

      {/* 3. Real-time tungsten ignition, cinema rack-focus pull, wind pendulum & volumetric rays */}
      <DarkroomLightingCanvas
        hostRef={internalRef}
        windStateRef={windStateRef}
        lampOn={lampOn}
        igniteSignal={igniteSignal}
        isInView={isInView}
        reducedMotion={Boolean(prefersReduced)}
      />

      {/* 4. Subtle analog 35mm grain overlay */}
      <div className="darkroom-grain" aria-hidden="true" />

      {/* 5. Physically swinging overhead pendant lamp, glowing Edison bulb & attached brass pull-chain */}
      <OverheadPendantLamp
        lampOn={lampOn}
        chainPulled={chainPulled}
        onPullChain={handlePullLampChain}
      />
    </section>
  );
}

export default AboutSection;
