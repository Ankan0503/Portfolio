import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import {
  playAlbumPageFlip,
  playClapperboardSnap,
  playFilmStripRustle,
  playMetalCanisterPop,
  playPullChainClick,
  primeFilmAudio,
} from '../AboutTransition/filmRollAudio';
import { DarkroomDeskView } from './DarkroomDeskView';
import { DarkroomLightingCanvas } from './DarkroomLightingCanvas';
import { DarkroomPropOverlay } from './DarkroomPropOverlay';
import { DarkroomRoomSurface } from './DarkroomRoomSurface';
import { OverheadPendantLamp } from './OverheadPendantLamp';
import {
  DESK_ITEMS,
  ROOM_NATURAL_HEIGHT,
  ROOM_NATURAL_WIDTH,
  ROOM_PROPS,
} from './roomPropsData';
import './AboutSection.css';

const ROOM_IMAGE_SRC = '/src/assets/images/darkroom_director_props_1797695799327.jpg';
const TEX_ASPECT = ROOM_NATURAL_WIDTH / ROOM_NATURAL_HEIGHT;

function projectPropToCoverPercent(u, v, boxW, boxH, isMobile) {
  const objX = isMobile ? 0.46 : 0.5;
  const objY = 0.54;
  const boxAspect = boxW / Math.max(1, boxH);

  let sx = u;
  let sy = v;
  if (boxAspect > TEX_ASPECT) {
    const scaleY = boxAspect / TEX_ASPECT;
    sy = (v - objY) * scaleY + objY;
  } else {
    const scaleX = TEX_ASPECT / boxAspect;
    sx = (u - objX) * scaleX + objX;
  }

  return {
    leftPct: Math.max(11, Math.min(89, sx * 100)),
    topPct: Math.max(14, Math.min(86, sy * 100)),
  };
}

/**
 * About Section — Scene 1: The Director's Room.
 * Starts dark and softly out of focus with the overhead lamp OFF by default.
 * Pulling the brass lamp chain ignites the flickering tungsten filament and
 * triggers a slow cinema rack-focus reveal, unlocking crisp white focus dots
 * on the Clapperboard (The Director), 35mm Film Strips (The Journey), and
 * the Wooden Workbench (top-down inspection of the leather Photo Album and
 * Unexposed 35mm Film Reel).
 */
export function AboutSection({ sectionRef }) {
  const prefersReduced = useReducedMotion();
  const internalRef = useRef(null);
  const hotspotLayerRef = useRef(null);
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
  const [propsReady, setPropsReady] = useState(false);
  const [chainPulled, setChainPulled] = useState(false);
  const [igniteSignal, setIgniteSignal] = useState(0);
  const [deskOpen, setDeskOpen] = useState(false);
  const [activePropId, setActivePropId] = useState(null);
  const [visitedIds, setVisitedIds] = useState(() => new Set());
  const [propPositions, setPropPositions] = useState(() =>
    ROOM_PROPS.map((p) => ({ id: p.id, leftPct: p.u * 100, topPct: p.v * 100 })),
  );

  const pullTimerRef = useRef(0);
  const readyTimerRef = useRef(0);

  useEffect(() => {
    primeFilmAudio();
    return () => {
      clearTimeout(pullTimerRef.current);
      clearTimeout(readyTimerRef.current);
    };
  }, []);

  // Recompute exact object-fit: cover pixel projections whenever the room resizes
  useEffect(() => {
    const layer = hotspotLayerRef.current;
    if (!layer) return undefined;

    const updatePositions = () => {
      const rect = layer.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const isMobile = window.innerWidth <= 640;
      setPropPositions(
        ROOM_PROPS.map((p) => ({
          id: p.id,
          ...projectPropToCoverPercent(p.u, p.v, rect.width, rect.height, isMobile),
        })),
      );
    };

    updatePositions();
    const ro = new ResizeObserver(updatePositions);
    ro.observe(layer);
    window.addEventListener('resize', updatePositions, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updatePositions);
    };
  }, []);

  const markVisited = useCallback((id) => {
    setVisitedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const handlePullLampChain = useCallback(() => {
    playPullChainClick();
    setChainPulled(true);
    clearTimeout(pullTimerRef.current);
    pullTimerRef.current = window.setTimeout(() => setChainPulled(false), 220);

    setLampOn((prev) => {
      const next = !prev;
      clearTimeout(readyTimerRef.current);
      if (next) {
        readyTimerRef.current = window.setTimeout(
          () => setPropsReady(true),
          prefersReduced ? 280 : 1850,
        );
      } else {
        setPropsReady(false);
        setDeskOpen(false);
        setActivePropId(null);
      }
      return next;
    });
    setIgniteSignal((n) => n + 1);
  }, [prefersReduced]);

  const handleOpenProp = useCallback(
    (propId) => {
      if (propId === 'desk') {
        playFilmStripRustle();
        setActivePropId(null);
        setDeskOpen(true);
        markVisited('desk');
        return;
      }

      const item =
        ROOM_PROPS.find((p) => p.id === propId) ||
        DESK_ITEMS.find((p) => p.id === propId);
      if (!item) return;

      if (item.sound === 'clap') {
        playClapperboardSnap();
      } else if (item.sound === 'page') {
        playAlbumPageFlip();
      } else if (item.sound === 'metal') {
        playMetalCanisterPop();
      } else {
        playFilmStripRustle();
      }

      setActivePropId(propId);
      markVisited(propId);
    },
    [markVisited],
  );

  const handleCloseProp = useCallback(() => {
    setActivePropId(null);
  }, []);

  const handleBackToRoom = useCallback(() => {
    playFilmStripRustle();
    setActivePropId(null);
    setDeskOpen(false);
  }, []);

  const overlayActive = Boolean(activePropId) || deskOpen;

  return (
    <section
      id="about"
      ref={setMergedRef}
      className={`about-darkroom ${!lampOn ? 'is-lamp-off' : 'is-lamp-on'} ${propsReady ? 'is-props-ready' : ''} ${overlayActive ? 'has-open-prop' : ''}`.trim()}
      aria-label="About — Inside the Director's Room"
    >
      {/* 1. Pure photorealistic wide-angle studio surface with live GPU wind-rippling curtains */}
      <DarkroomRoomSurface
        src={ROOM_IMAGE_SRC}
        windStateRef={windStateRef}
        isInView={isInView}
        paused={overlayActive}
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

      {/* 6. Crisp white Hitman/GTA-style focus dots on Clapperboard, Film Strips & The Desk */}
      <div
        ref={hotspotLayerRef}
        className="darkroom-hotspots-layer"
        aria-hidden={!propsReady || overlayActive}
      >
        {ROOM_PROPS.map((prop, idx) => {
          const pos = propPositions[idx];
          if (!pos) return null;
          const isVisited = visitedIds.has(prop.id);
          const isLabelLeft = pos.leftPct > 62;

          return (
            <button
              key={prop.id}
              type="button"
              tabIndex={propsReady && !overlayActive ? 0 : -1}
              className={`room-hotspot ${isVisited ? 'is-visited' : ''} ${isLabelLeft ? 'is-label-left' : ''}`.trim()}
              style={{
                left: `${pos.leftPct.toFixed(2)}%`,
                top: `${pos.topPct.toFixed(2)}%`,
                transitionDelay: propsReady ? `${idx * 130}ms` : '0ms',
              }}
              onClick={() => handleOpenProp(prop.id)}
              aria-label={`Inspect ${prop.propName}: ${prop.chapterTitle}`}
            >
              <span className="room-focus-dot" aria-hidden="true">
                <span className="room-focus-dot__wave" />
                <span className="room-focus-dot__ring" />
                <span className="room-focus-dot__core" />
              </span>
              <span className="room-hotspot__label">
                <span className="room-hotspot__title">{prop.chapterTitle}</span>
                <span className="room-hotspot__sub">{prop.propName}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* 7. Photorealistic top-down overhead inspection of the Director's Desk (Album + Unexposed Reel) */}
      <DarkroomDeskView
        isOpen={deskOpen}
        suspended={Boolean(activePropId)}
        onSelectItem={handleOpenProp}
        onBackToRoom={handleBackToRoom}
      />

      {/* 8. Physical-artifact inspection overlay (Clapperboard, Film Strips, Photo Album, Unexposed Reel) */}
      <DarkroomPropOverlay
        activePropId={activePropId}
        onSelectProp={handleOpenProp}
        onClose={handleCloseProp}
      />
    </section>
  );
}

export default AboutSection;
