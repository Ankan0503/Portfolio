import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import {
  playAlbumPageFlip,
  playClapperboardSnap,
  playEnlargerShutter,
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

const ROOM_IMAGE_SRC = '/src/assets/images/darkroom_director_props_1797695799327.avif';
const TEX_ASPECT = ROOM_NATURAL_WIDTH / ROOM_NATURAL_HEIGHT;

/**
 * Projects normalized image coordinates (u, v) into the pannable room frame
 * whose width is always >= boxH * TEX_ASPECT so the full wide-angle room
 * remains reachable via horizontal drag/swipe on mobile & small laptops.
 */
function projectPropToStagePercent(u, v, boxW, boxH) {
  const objY = 0.54;
  const boxAspect = boxW / Math.max(1, boxH);
  const sy = boxAspect > TEX_ASPECT ? (v - objY) * (boxAspect / TEX_ASPECT) + objY : v;

  return {
    leftPct: u * 100,
    topPct: Math.max(6, Math.min(94, sy * 100)),
  };
}

/**
 * About Section — Scene 1: The Director's Room.
 * Wide-angle pannable studio: on mobile, tablets, and small laptops visitors
 * can smoothly drag or swipe left/right to explore the entire room with every
 * focus dot mathematically locked onto its physical prop.
 */
export function AboutSection({ sectionRef }) {
  const prefersReduced = useReducedMotion();
  const internalRef = useRef(null);
  const hotspotLayerRef = useRef(null);
  const panTrackThumbRef = useRef(null);
  const windStateRef = useRef({ windGust: 0.35, pendAngle: 0.025, intensity: 0 });

  // Horizontal pan physics state (updated via CSS var at 60fps — zero React re-renders)
  const panRef = useRef({
    x: 0,
    targetX: 0,
    maxPan: 0,
    stageW: 1408,
    pointerId: null,
    startClientX: 0,
    startClientY: 0,
    startPanX: 0,
    axisLocked: null, // 'x' | 'y' | null
    dragging: false,
    movedEnough: false,
    rafId: 0,
  });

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
  const [canPan, setCanPan] = useState(false);
  const [isDraggingPan, setIsDraggingPan] = useState(false);
  const [hasPanned, setHasPanned] = useState(false);
  const [propPositions, setPropPositions] = useState(() =>
    ROOM_PROPS.map((p) => ({ id: p.id, leftPct: p.u * 100, topPct: p.v * 100 })),
  );

  const pullTimerRef = useRef(0);
  const readyTimerRef = useRef(0);
  const suppressClickRef = useRef(false);
  const overlayActive = Boolean(activePropId) || deskOpen;

  const commitPanCss = useCallback(() => {
    const section = internalRef.current;
    if (!section) return;
    const p = panRef.current;
    section.style.setProperty('--room-pan-x', `${p.x.toFixed(2)}px`);

    if (panTrackThumbRef.current && p.maxPan > 1) {
      // Normalized 0 (far left) -> 1 (far right)
      const norm = Math.max(0, Math.min(1, 0.5 - p.x / (p.maxPan * 2)));
      panTrackThumbRef.current.style.left = `${(norm * 72).toFixed(2)}%`;
    }
  }, []);

  const schedulePanLoop = useCallback(() => {
    const p = panRef.current;
    if (p.rafId) return;

    const step = () => {
      p.rafId = 0;
      const diff = p.targetX - p.x;
      if (Math.abs(diff) < 0.25 || prefersReduced) {
        p.x = p.targetX;
        commitPanCss();
        return;
      }
      p.x += diff * (p.dragging ? 0.34 : 0.16);
      commitPanCss();
      p.rafId = window.requestAnimationFrame(step);
    };

    p.rafId = window.requestAnimationFrame(step);
  }, [commitPanCss, prefersReduced]);

  useEffect(() => {
    primeFilmAudio();
    return () => {
      clearTimeout(pullTimerRef.current);
      clearTimeout(readyTimerRef.current);
      if (panRef.current.rafId) {
        window.cancelAnimationFrame(panRef.current.rafId);
      }
    };
  }, []);

  // Recompute full room stage width, max pan range & exact dot positions whenever viewport resizes
  useEffect(() => {
    const section = internalRef.current;
    if (!section) return undefined;

    const updateLayout = () => {
      const rect = section.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      const stageW = Math.max(rect.width, rect.height * TEX_ASPECT);
      const maxPan = Math.max(0, (stageW - rect.width) * 0.5);
      const p = panRef.current;
      p.stageW = stageW;
      p.maxPan = maxPan;
      p.x = Math.max(-maxPan, Math.min(maxPan, p.x));
      p.targetX = Math.max(-maxPan, Math.min(maxPan, p.targetX));

      section.style.setProperty('--room-stage-w', `${stageW.toFixed(1)}px`);
      commitPanCss();
      setCanPan(maxPan > 18);

      setPropPositions(
        ROOM_PROPS.map((prop) => ({
          id: prop.id,
          ...projectPropToStagePercent(prop.u, prop.v, rect.width, rect.height),
        })),
      );
    };

    updateLayout();
    const ro = new ResizeObserver(updateLayout);
    ro.observe(section);
    window.addEventListener('resize', updateLayout, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateLayout);
    };
  }, [commitPanCss]);

  // Smooth horizontal drag / touch swipe panning across the wide-angle room
  const handlePointerDown = useCallback(
    (e) => {
      if (overlayActive) return;
      if (e.button !== undefined && e.button !== 0) return;
      const p = panRef.current;
      if (p.maxPan <= 18) return;

      p.pointerId = e.pointerId;
      p.startClientX = e.clientX;
      p.startClientY = e.clientY;
      p.startPanX = p.targetX;
      p.axisLocked = null;
      p.dragging = true;
      p.movedEnough = false;
      suppressClickRef.current = false;
    },
    [overlayActive],
  );

  const handlePointerMove = useCallback(
    (e) => {
      const p = panRef.current;
      if (!p.dragging || e.pointerId !== p.pointerId) return;

      const dx = e.clientX - p.startClientX;
      const dy = e.clientY - p.startClientY;

      if (!p.axisLocked) {
        if (Math.hypot(dx, dy) < 6) return;
        p.axisLocked = Math.abs(dx) >= Math.abs(dy) * 0.85 ? 'x' : 'y';
        if (p.axisLocked === 'x') {
          p.movedEnough = true;
          suppressClickRef.current = true;
          setIsDraggingPan(true);
          setHasPanned(true);
        }
      }

      if (p.axisLocked === 'x') {
        const next = Math.max(-p.maxPan, Math.min(p.maxPan, p.startPanX + dx));
        p.targetX = next;
        schedulePanLoop();
      }
    },
    [schedulePanLoop],
  );

  const handlePointerEnd = useCallback((e) => {
    const p = panRef.current;
    if (!p.dragging || (e.pointerId !== undefined && e.pointerId !== p.pointerId)) return;

    p.dragging = false;
    p.pointerId = null;
    p.axisLocked = null;
    setIsDraggingPan(false);

    if (p.movedEnough) {
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
    }
  }, []);

  // Optional keyboard ArrowLeft/ArrowRight pan across narrow screens
  useEffect(() => {
    if (overlayActive || !canPan) return undefined;
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const p = panRef.current;
      const step = Math.min(220, p.maxPan * 0.45);
      if (e.key === 'ArrowLeft') {
        p.targetX = Math.min(p.maxPan, p.targetX + step);
        setHasPanned(true);
        schedulePanLoop();
      } else if (e.key === 'ArrowRight') {
        p.targetX = Math.max(-p.maxPan, p.targetX - step);
        setHasPanned(true);
        schedulePanLoop();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canPan, overlayActive, schedulePanLoop]);

  const markVisited = useCallback((id) => {
    setVisitedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const handlePullLampChain = useCallback(() => {
    if (suppressClickRef.current) return;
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
      if (suppressClickRef.current) return;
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
      } else if (item.sound === 'shutter') {
        playEnlargerShutter();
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

  return (
    <section
      id="about"
      ref={setMergedRef}
      className={`about-darkroom ${!lampOn ? 'is-lamp-off' : 'is-lamp-on'} ${propsReady ? 'is-props-ready' : ''} ${overlayActive ? 'has-open-prop' : ''} ${canPan && !overlayActive ? 'is-pannable' : ''} ${isDraggingPan ? 'is-panning' : ''}`.trim()}
      aria-label="About — Inside the Director's Room"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onPointerLeave={handlePointerEnd}
    >
      {/* 1. Full-width pannable wide-angle studio surface with live GPU wind-rippling curtains */}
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

      {/* 6. Crisp white focus dots locked 1:1 to every prop inside the pannable room frame */}
      <div
        ref={hotspotLayerRef}
        className="darkroom-hotspots-layer"
        aria-hidden={!propsReady || overlayActive}
      >
        {ROOM_PROPS.map((prop, idx) => {
          const pos = propPositions[idx];
          if (!pos) return null;
          const isVisited = visitedIds.has(prop.id);
          const isLabelLeft = pos.leftPct > 62 || prop.id === 'chair';

          return (
            <button
              key={prop.id}
              type="button"
              tabIndex={propsReady && !overlayActive ? 0 : -1}
              className={`room-hotspot ${isVisited ? 'is-visited' : ''} ${isLabelLeft ? 'is-label-left' : ''}`.trim()}
              style={{
                left: `${pos.leftPct.toFixed(2)}%`,
                top: `${pos.topPct.toFixed(2)}%`,
                transitionDelay: propsReady ? `${idx * 110}ms` : '0ms',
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

      {/* 7. Subtle horizontal pan indicator on mobile, tablets & compact laptops */}
      {canPan && propsReady && !overlayActive && (
        <div className={`darkroom-pan-guide ${hasPanned ? 'is-quiet' : ''}`.trim()} aria-hidden="true">
          <span className="darkroom-pan-guide__text">Drag left or right to look around</span>
          <span className="darkroom-pan-guide__rail">
            <span ref={panTrackThumbRef} className="darkroom-pan-guide__thumb" />
          </span>
        </div>
      )}

      {/* 8. Photorealistic top-down overhead inspection of the Director's Desk */}
      <DarkroomDeskView
        isOpen={deskOpen}
        suspended={Boolean(activePropId)}
        onSelectItem={handleOpenProp}
        onBackToRoom={handleBackToRoom}
      />

      {/* 9. Physical-artifact inspection overlays */}
      <DarkroomPropOverlay
        activePropId={activePropId}
        onSelectProp={handleOpenProp}
        onClose={handleCloseProp}
      />
    </section>
  );
}

export default AboutSection;
