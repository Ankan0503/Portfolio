import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, MoveHorizontal, RotateCcw } from 'lucide-react';
import { FilmRollFrameCard } from './FilmRollFrameCard';
import { FilmCanister3D, CANISTER_3D_METRICS } from './FilmCanister3D';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Generates the authentic 35mm film strip silhouette shown in the reference photo:
 * straight top & bottom edges tucked seamlessly inside the canister's velvet slit,
 * and a classic curved cut-away leader tongue on the leading right edge.
 */
function buildStripPath(startX, topY, height, exposedLen, tongueLen) {
  const safeLen = Math.max(4, exposedLen);
  const endX = startX + safeLen;
  const bottomY = topY + height;
  const cornerR = Math.min(10, height * 0.038);

  const tLen = Math.min(tongueLen, safeLen * 0.96);
  const tabHeight = Math.round(height * 0.5);
  const tabBottomY = topY + tabHeight;
  const curveStartX = endX - tLen;
  const curveMidX = curveStartX + tLen * 0.16;

  if (safeLen <= 18) {
    return `M ${startX.toFixed(1)} ${topY.toFixed(1)}
            L ${(endX - 4).toFixed(1)} ${topY.toFixed(1)}
            Q ${endX.toFixed(1)} ${topY.toFixed(1)} ${endX.toFixed(1)} ${(topY + 4).toFixed(1)}
            L ${endX.toFixed(1)} ${(tabBottomY - 4).toFixed(1)}
            Q ${endX.toFixed(1)} ${tabBottomY.toFixed(1)} ${(endX - 4).toFixed(1)} ${tabBottomY.toFixed(1)}
            L ${startX.toFixed(1)} ${bottomY.toFixed(1)} Z`;
  }

  return `M ${startX.toFixed(1)} ${topY.toFixed(1)}
          L ${(endX - cornerR).toFixed(1)} ${topY.toFixed(1)}
          Q ${endX.toFixed(1)} ${topY.toFixed(1)} ${endX.toFixed(1)} ${(topY + cornerR).toFixed(1)}
          L ${endX.toFixed(1)} ${(tabBottomY - cornerR).toFixed(1)}
          Q ${endX.toFixed(1)} ${tabBottomY.toFixed(1)} ${(endX - cornerR).toFixed(1)} ${tabBottomY.toFixed(1)}
          L ${(curveStartX + tLen * 0.44).toFixed(1)} ${tabBottomY.toFixed(1)}
          C ${curveMidX.toFixed(1)} ${tabBottomY.toFixed(1)} ${curveStartX.toFixed(1)} ${(tabBottomY + height * 0.18).toFixed(1)} ${curveStartX.toFixed(1)} ${(bottomY - 6).toFixed(1)}
          Q ${curveStartX.toFixed(1)} ${bottomY.toFixed(1)} ${(curveStartX - 6).toFixed(1)} ${bottomY.toFixed(1)}
          L ${startX.toFixed(1)} ${bottomY.toFixed(1)} Z`;
}

export function FilmRollStage({
  projects,
  activeIndex,
  onActiveIndexChange,
  onExpandFrame,
  isExpanded,
  reelRefApi,
}) {
  const uid = useId().replace(/:/g, '');
  const stageRef = useRef(null);
  const canvasRef = useRef(null);

  const [stageWidth, setStageWidth] = useState(1200);
  const [viewportH, setViewportH] = useState(
    typeof window !== 'undefined' ? window.innerHeight : 820,
  );
  const [winding, setWinding] = useState(0); // 0 = leader tongue only, 1 = all frames pulled out
  const [velState, setVelState] = useState(0); // smoothed real-time velocity for 3D strip curl & sheen
  const [isDragging, setIsDragging] = useState(false);

  const windingRef = useRef(0);
  const physicsRef = useRef({
    pos: 0,
    vel: 0,
    target: 0,
    mode: 'idle', // 'idle' | 'spring' | 'drag' | 'coast'
    pointerX: 0,
    pointerY: 0,
  });
  const canisterMetricsRef = useRef({ maxCanW: 190, canH: 390, boxH: 470 });
  const canisterApiRef = useRef(null);
  const rafRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const introTimerRef = useRef(0);

  const dragRef = useRef({
    active: false,
    pointerId: null,
    axis: null,
    moved: false,
    startX: 0,
    startY: 0,
    startP: 0,
    lastX: 0,
    lastT: 0,
    vel: 0,
  });
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef(0);
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;

  const isMobile = stageWidth < 720;
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Measure available stage width AND viewport height cleanly across all monitors, laptops & phones
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return undefined;

    const update = () => {
      const w = Math.max(300, Math.round(el.clientWidth));
      const h = Math.max(320, Math.round(window.innerHeight || 820));
      setStageWidth((prev) => (prev === w ? prev : w));
      setViewportH((prev) => (prev === h ? prev : h));
    };
    update();

    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  // Compute exact responsive geometry & true constant-area cylindrical thinning physics
  const geom = useMemo(() => {
    const W = stageWidth;
    const vH = viewportH;
    const compact = W < 720;
    const tiny = W < 400;
    const tablet = W >= 720 && W < 1024;
    const wide = W >= 1680;
    const short = vH < 520;

    // Total stage height guarantees 100% visibility of top rewind knob, top cap, body, bottom cap & shadow
    const H = short
      ? clamp(Math.round(vH * 0.68), 240, 320)
      : compact
        ? clamp(Math.round(vH * 0.46), 288, 368)
        : tablet
          ? clamp(Math.round(vH * 0.48), 400, 490)
          : wide
            ? clamp(Math.round(vH * 0.56), 540, 620)
            : clamp(Math.round(vH * 0.58), 420, 540);

    // Exact 3D-to-DOM vertical projection using CANISTER_3D_METRICS (zero clipping!)
    const { BODY_H, CAP_H, KNOB_H, VISIBLE_WORLD_H, LOOK_Y } = CANISTER_3D_METRICS;
    const estCanH = Math.round(H * (BODY_H / VISIBLE_WORLD_H));

    // Stationary rigid upright 35mm metal canister on the left — authentic Kodak proportions across all screens
    const maxCanW = short
      ? clamp(Math.round(estCanH * 0.48), 72, 110)
      : compact
        ? clamp(Math.round(Math.min(estCanH * 0.46, W * 0.27)), 74, 115)
        : clamp(Math.round(estCanH * 0.49), 130, 212);

    const pxPerUnit = H / VISIBLE_WORLD_H;
    const toPxY = (wy) => H / 2 - (wy - LOOK_Y) * pxPerUnit;

    const canBodyTop = Math.round(toPxY(BODY_H / 2));
    const canBodyBottom = Math.round(toPxY(-BODY_H / 2));
    const canH = canBodyBottom - canBodyTop;
    const canBodyCenterY = canBodyTop + canH / 2;
    const capH = Math.round(CAP_H * pxPerUnit);
    const knobH = Math.round(KNOB_H * pxPerUnit);
    const botCapPx = Math.round(toPxY(-(BODY_H / 2 + CAP_H) + 0.02));
    const topPad = Math.max(8, Math.round(toPxY(BODY_H / 2 + CAP_H + KNOB_H + 0.045)));

    // Pin canister horizontal center axis firmly on the left side — NEVER moves!
    const leftEdgeMargin = tiny
      ? 8
      : short
        ? 12
        : compact
          ? 10
          : wide
            ? clamp(W * 0.036, 48, 86)
            : clamp(W * 0.034, 24, 62);
    const canCenterX = Math.round(leftEdgeMargin + maxCanW / 2);

    const pClamped = clamp(winding, 0, 1);
    const pOvershoot = winding;

    // Outer metal canister shell stays 100% RIGID (ONLY the inner film coil shrinks/thickens!)
    const canW = maxCanW;
    const canLeftX = canCenterX - canW / 2;
    const canRightX = canCenterX + canW / 2;
    const lipX = canRightX - 2; // exit slit edge right at rigid velvet jaws
    // Tuck strip & frames deep behind the rigid 3D canister right flank so zero beige gap appears
    const stripClipX = Math.round(canCenterX + canW * 0.24);

    // Inner coil constant-area physics ratio (matches the 3D coil visible through cutaway window)
    const minCoilRatio = 0.3;
    const thicknessRatio = Math.sqrt(1 - pClamped * (1 - minCoilRatio * minCoilRatio));

    // Straight film strip sits comfortably inside the rigid canister body height & velvet jaws
    const stripInsetY = Math.round(Math.max(compact || short ? 10 : 18, canH * (compact || short ? 0.065 : 0.08)));
    const stripTopY = canBodyTop + stripInsetY;
    const stripH = canH - stripInsetY * 2;
    const railPadY = tiny || short ? 10 : compact ? 14 : wide ? 26 : 20;
    const cardH = stripH - railPadY * 2;
    const availRightW = Math.max(180, W - leftEdgeMargin - maxCanW - (compact || short ? 14 : 28));
    const cardChromeH = compact || short ? 54 : 74;
    const cardPadX = compact || short ? 14 : 28;
    const idealShotH = Math.max(66, cardH - cardChromeH);
    const idealCardW = Math.round(idealShotH * 1.6 + cardPadX);
    const cardW = compact
      ? clamp(idealCardW, 176, Math.max(176, availRightW))
      : short
        ? clamp(idealCardW, 196, Math.max(196, availRightW))
        : tablet
          ? clamp(idealCardW, 256, Math.min(availRightW, 380))
          : wide
            ? clamp(idealCardW, 360, Math.min(availRightW, 560))
            : clamp(idealCardW, 260, Math.min(availRightW, 440));

    const tongueLen = tiny ? 54 : short ? 68 : compact ? 74 : tablet ? 118 : wide ? 176 : 144;
    const frameGap = tiny ? 14 : short ? 18 : compact ? 20 : tablet ? 36 : wide ? 68 : 50;
    const startPadAfterLip = tiny ? 8 : short || compact ? 12 : wide ? 38 : 26;
    const tailPadBehindLast = short || compact ? 40 : wide ? 148 : 112;

    // Frame positions measured backwards from the leading right tip:
    // Leader tongue -> Frame 01 .. Frame 05 (pinned GitHub projects)
    const frameSpans = projects.map((_, idx) => {
      const distFromTipStart = tongueLen + idx * (cardW + frameGap);
      return {
        idx,
        distFromTipStart,
        distFromTipEnd: distFromTipStart + cardW,
      };
    });

    const minExposed = short || compact ? tongueLen + 2 : tongueLen + 8;
    const lastSpan = frameSpans[frameSpans.length - 1];
    const maxExposed = lastSpan.distFromTipEnd + tailPadBehindLast;
    // Soft rubber-band stretch past ends (damped tanh-like pull)
    const overLow = pOvershoot < 0 ? -Math.tanh(-pOvershoot * 4) * 18 : 0;
    const overHigh = pOvershoot > 1 ? Math.tanh((pOvershoot - 1) * 4) * 28 : 0;
    const exposedLen = Math.max(
      24,
      minExposed + pClamped * (maxExposed - minExposed) + overLow + overHigh,
    );

    // Exact milestone progress stops so each frame parks cleanly right next to the canister
    const spanLen = maxExposed - minExposed || 1;
    const stopP = (desiredExposed) => clamp((desiredExposed - minExposed) / spanLen, 0, 1);
    const milestones = [
      { id: 'wound', label: 'Roll', p: 0 },
      ...projects.map((proj, idx) => ({
        id: `f${idx + 1}`,
        label: proj.number,
        p:
          idx === projects.length - 1
            ? 1
            : stopP(frameSpans[idx].distFromTipEnd + startPadAfterLip),
      })),
    ];

    // Strip silhouette path tucked deeply inside the 3D canister's velvet felt slot (zero gap!)
    const stripTuck = Math.max(44, Math.round(canW * 0.45));
    const stripPath = buildStripPath(lipX - stripTuck, stripTopY, stripH, exposedLen + stripTuck, tongueLen);
    const tipX = lipX + exposedLen;

    // Sprocket holes moving smoothly with the strip
    const sprocketSpacing = compact || short ? 22 : wide ? 36 : 30;
    const holeW = compact || short ? 11 : wide ? 18 : 16;
    const holeH = Math.min(railPadY - 6, compact || short ? 14 : wide ? 24 : 20);
    const topHoleY = stripTopY + (railPadY - holeH) / 2;
    const bottomHoleY = stripTopY + stripH - railPadY + (railPadY - holeH) / 2;

    const sprockets = [];
    for (let d = 14; d < exposedLen + 26; d += sprocketSpacing) {
      const hx = tipX - d - holeW / 2;
      if (hx + holeW < lipX - 6) break;
      sprockets.push({ key: `t-${d}`, x: hx, y: topHoleY });
      if (d > tongueLen + 4) {
        sprockets.push({ key: `b-${d}`, x: hx, y: bottomHoleY });
      }
    }

    // Authentic subtle 35mm film edge numbers gliding along the bottom strip margin
    const edgeLabels = projects.map((proj, idx) => {
      const s = frameSpans[idx];
      const cx = tipX - s.distFromTipStart - cardW / 2;
      return {
        key: `edge-${proj.id}`,
        text: `▸ ${proj.number}A · REEL 001`,
        x: cx,
        y: stripTopY + stripH - Math.max(4, (railPadY - holeH) / 2 - 1),
        visible: cx > lipX + 10 && cx < W + 90,
      };
    });

    // Place all frames straight along the horizontal strip using GPU-friendly coordinates
    const frames = projects.map((project, idx) => {
      const s = frameSpans[idx];
      const leftX = tipX - s.distFromTipEnd;
      const rightX = tipX - s.distFromTipStart;
      const visibleLeft = Math.max(lipX, leftX);
      const visibleW = Math.max(0, rightX - visibleLeft);
      const exposedRatio = clamp(visibleW / cardW, 0, 1);
      const onScreenRight = Math.min(W, rightX);
      const onScreenW = Math.max(0, onScreenRight - visibleLeft);

      return {
        project,
        idx,
        leftX,
        topY: stripTopY + railPadY,
        width: cardW,
        height: cardH,
        exposedRatio,
        isVisible: rightX > lipX - 10 && leftX < W + 40,
        isSelectable: onScreenW >= cardW * 0.45,
      };
    });

    // True 3D cylindrical top rewind knob ridges (exact sine projection — zero modulo jumps!)
    const knobW = canW * 0.48;
    const knobHalfW = knobW / 2;
    const knobAngle = pOvershoot * Math.PI * 5.2; // 2.6 full mechanical turns across roll
    const ridgeCount = 12;
    const knobRidges = [];
    for (let i = 0; i < ridgeCount; i += 1) {
      const theta = knobAngle + (i * Math.PI * 2) / ridgeCount;
      const cosT = Math.cos(theta);
      if (cosT > 0.06) {
        const sinT = Math.sin(theta);
        knobRidges.push({
          key: i,
          x: canCenterX + sinT * (knobHalfW - 1.5),
          opacity: clamp(cosT * 0.24, 0.04, 0.24),
        });
      }
    }

    // Subtle specular sheen position gliding organically across the celluloid as it moves
    const sheenX = lipX + ((exposedLen * 0.65) % Math.max(120, exposedLen));

    return {
      W,
      H,
      compact,
      short,
      canCenterX,
      canW,
      maxCanW,
      canLeftX,
      canRightX,
      canBodyTop,
      canBodyBottom,
      canBodyCenterY,
      botCapPx,
      canH,
      capH,
      knobH,
      knobW,
      topPad,
      lipX,
      stripClipX,
      stripTopY,
      stripH,
      railPadY,
      cardW,
      cardH,
      tongueLen,
      exposedLen,
      tipX,
      stripPath,
      sprockets,
      edgeLabels,
      holeW,
      holeH,
      frames,
      milestones,
      knobRidges,
      sheenX,
      pClamped,
      thicknessRatio,
    };
  }, [projects, stageWidth, viewportH, winding]);

  const milestonesRef = useRef(geom.milestones);
  milestonesRef.current = geom.milestones;

  // Mount 3D canvas strictly to full stage height H at top: 0 so NOTHING ever clips!
  const canisterBoxW = Math.round(geom.maxCanW * 1.85);
  const canisterBoxH = geom.H;
  canisterMetricsRef.current = {
    maxCanW: geom.maxCanW,
    canH: geom.canH,
    boxH: canisterBoxH,
  };

  // Wake 3D canister on viewport resize so widthMatch updates even while idle
  useEffect(() => {
    canisterApiRef.current?.wake?.();
  }, [stageWidth, viewportH, geom.maxCanW, geom.H]);

  // Track active frame accurately across ALL projects (previously hardcoded for 3)
  const syncActiveIndex = useCallback(
    (p) => {
      const ms = milestonesRef.current;
      const frameStops = ms.slice(1); // skip 'Roll' at index 0
      if (!frameStops.length) return;
      let nextIdx = 0;
      for (let i = 0; i < frameStops.length - 1; i += 1) {
        const midpoint = (frameStops[i].p + frameStops[i + 1].p) / 2;
        if (p >= midpoint) nextIdx = i + 1;
      }
      if (nextIdx !== activeIndexRef.current) {
        activeIndexRef.current = nextIdx;
        onActiveIndexChange(nextIdx);
      }
    },
    [onActiveIndexChange],
  );

  // Real-time spring-damper physics engine (runs only while moving, idles cleanly at rest)
  const stopPhysicsLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, []);

  const ensurePhysicsLoop = useCallback(() => {
    if (rafRef.current) return;
    lastFrameTimeRef.current = performance.now();

    const step = (now) => {
      const dt = Math.min(0.04, Math.max(0.001, (now - lastFrameTimeRef.current) / 1000));
      lastFrameTimeRef.current = now;
      const ph = physicsRef.current;

      let settled = false;

      if (ph.mode === 'spring') {
        // Weighted mechanical film-spool spring (crisp takeoff, silky zero-jitter settle)
        const stiffness = 112;
        const damping = 19.5;
        const err = ph.target - ph.pos;
        const acc = err * stiffness - ph.vel * damping;
        ph.vel += acc * dt;
        ph.pos += ph.vel * dt;

        if (Math.abs(err) < 0.00045 && Math.abs(ph.vel) < 0.0015) {
          ph.pos = ph.target;
          ph.vel = 0;
          ph.mode = 'idle';
          settled = true;
        }
      } else if (ph.mode === 'coast') {
        // Natural viscous momentum coast with soft rubber-band end rebound
        if (ph.pos < 0 || ph.pos > 1) {
          const bound = ph.pos < 0 ? 0 : 1;
          ph.target = bound;
          ph.mode = 'spring';
        } else {
          const drag = Math.exp(-5.4 * dt);
          ph.vel *= drag;
          ph.pos += ph.vel * dt;

          // Gently clamp bounce right past ends so rubber-band springs cleanly back
          if (ph.pos < -0.06) {
            ph.pos = -0.06;
            ph.vel *= -0.15;
          } else if (ph.pos > 1.06) {
            ph.pos = 1.06;
            ph.vel *= -0.15;
          }

          if (Math.abs(ph.vel) < 0.004) {
            ph.vel = 0;
            if (ph.pos < 0 || ph.pos > 1) {
              ph.target = clamp(ph.pos, 0, 1);
              ph.mode = 'spring';
            } else {
              ph.mode = 'idle';
              settled = true;
            }
          }
        }
      } else if (ph.mode === 'drag') {
        // Velocity softly decays if pointer rests while holding
        ph.vel *= Math.exp(-10 * dt);
      } else {
        ph.vel = 0;
        settled = true;
      }

      windingRef.current = ph.pos;
      setWinding(ph.pos);
      setVelState(ph.vel);
      syncActiveIndex(clamp(ph.pos, 0, 1));
      canisterApiRef.current?.wake();

      if (settled) {
        rafRef.current = 0;
      } else {
        rafRef.current = requestAnimationFrame(step);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [syncActiveIndex]);

  useEffect(() => {
    return () => {
      stopPhysicsLoop();
      clearTimeout(introTimerRef.current);
    };
  }, [stopPhysicsLoop]);

  const animateTo = useCallback(
    (nextP, immediate = false) => {
      const clamped = clamp(nextP, 0, 1);
      const ph = physicsRef.current;

      if (prefersReduced || immediate) {
        stopPhysicsLoop();
        ph.pos = clamped;
        ph.target = clamped;
        ph.vel = 0;
        ph.mode = 'idle';
        windingRef.current = clamped;
        setWinding(clamped);
        setVelState(0);
        syncActiveIndex(clamped);
        canisterApiRef.current?.wake();
        return;
      }

      ph.target = clamped;
      ph.mode = 'spring';
      ensurePhysicsLoop();
    },
    [prefersReduced, stopPhysicsLoop, ensurePhysicsLoop, syncActiveIndex],
  );

  useEffect(() => {
    if (reelRefApi) {
      reelRefApi.current = {
        goToIndex: (frameIdx, immediate = false) => {
          const ms = milestonesRef.current;
          const stop = ms[clamp(frameIdx + 1, 1, Math.max(1, ms.length - 1))];
          if (stop) {
            animateTo(stop.p, immediate);
          }
        },
      };
    }
    return () => {
      if (reelRefApi) reelRefApi.current = null;
    };
  }, [reelRefApi, animateTo]);

  // Subtle welcoming leader-tongue tug on first scroll into view so the 3D knob visibly turns
  useEffect(() => {
    if (prefersReduced) return undefined;
    const el = stageRef.current;
    if (!el) return undefined;

    let played = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !played && windingRef.current < 0.015) {
          played = true;
          animateTo(0.055);
          introTimerRef.current = window.setTimeout(() => {
            if (!dragRef.current.active && windingRef.current < 0.09) {
              animateTo(0);
            }
          }, 540);
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(introTimerRef.current);
    };
  }, [prefersReduced, animateTo]);

  // Horizontal pointer drag anywhere on the reel stage (cards, strip, tongue, canister, or Pull pill)
  // Axis-locked so clean taps still open cards/buttons and vertical swipes scroll the page normally.
  const beginDrag = (e) => {
    if (e.button !== undefined && e.button !== 0) return;

    clearTimeout(introTimerRef.current);
    clearTimeout(suppressTimerRef.current);
    suppressClickRef.current = false;

    const isInteractiveBtn = Boolean(e.target.closest?.('button'));
    if (!isInteractiveBtn) {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }

    const ph = physicsRef.current;
    ph.vel = 0;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      axis: isInteractiveBtn ? null : 'x',
      moved: !isInteractiveBtn,
      startX: e.clientX,
      startY: e.clientY,
      startP: windingRef.current,
      lastX: e.clientX,
      lastT: performance.now(),
      vel: 0,
    };

    if (!isInteractiveBtn) {
      ph.mode = 'drag';
      setIsDragging(true);
      ensurePhysicsLoop();
    }
  };

  const moveDrag = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    const ph = physicsRef.current;
    if (rect) {
      ph.pointerX = clamp(((e.clientX - rect.left) / Math.max(1, rect.width) - 0.14) * 2, -1, 1);
      ph.pointerY = clamp(((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2, -1, 1);
      canisterApiRef.current?.wake();
    }

    const d = dragRef.current;
    if (!d.active) return;

    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;

    // Decide tap vs vertical scroll vs horizontal reel pull when starting on a card or button
    if (d.axis === null) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx) * 1.15) {
        d.active = false;
        d.axis = 'y';
        return;
      }
      if (Math.abs(dx) > 6 && Math.abs(dx) >= Math.abs(dy) * 0.9) {
        d.axis = 'x';
        d.moved = true;
        suppressClickRef.current = true;
        ph.mode = 'drag';
        canvasRef.current?.setPointerCapture?.(e.pointerId);
        setIsDragging(true);
        ensurePhysicsLoop();
      } else {
        return;
      }
    }

    const now = performance.now();
    const dt = Math.max(8, now - d.lastT);
    const step = e.clientX - d.lastX;

    const spanPx =
      stageWidth < 720
        ? clamp(Math.round(stageWidth * 0.88), 280, 500)
        : clamp(Math.round(stageWidth * 1.1), 540, 1920);
    const rawP = d.startP + dx / spanPx;

    let resisted = rawP;
    if (rawP < 0) {
      resisted = -Math.tanh(-rawP * 4.5) * 0.055;
    } else if (rawP > 1) {
      resisted = 1 + Math.tanh((rawP - 1) * 4.5) * 0.055;
    }

    const velP = step / spanPx / (dt / 1000);
    d.vel = d.vel * 0.52 + velP * 0.48;
    d.lastX = e.clientX;
    d.lastT = now;

    ph.pos = resisted;
    ph.vel = d.vel;
    windingRef.current = resisted;
  };

  const endDrag = (e) => {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    const didMove = d.moved && d.axis === 'x';
    d.axis = null;
    d.pointerId = null;

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    }
    setIsDragging(false);

    if (!didMove) return;

    // Prevent the browser's synthetic click from opening a card/button right after dragging it
    suppressClickRef.current = true;
    clearTimeout(suppressTimerRef.current);
    suppressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 120);

    const ph = physicsRef.current;
    const cur = ph.pos;
    if (cur < 0) {
      animateTo(0);
      return;
    }
    if (cur > 1) {
      animateTo(1);
      return;
    }

    // Launch into real viscous momentum coast with natural spool deceleration
    ph.vel = clamp(d.vel * 0.92, -1.8, 1.8);
    if (Math.abs(ph.vel) < 0.04) {
      ph.vel = 0;
      ph.mode = 'idle';
      setVelState(0);
    } else {
      ph.mode = 'coast';
      ensurePhysicsLoop();
    }
  };

  const handleClickCapture = (e) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
      clearTimeout(suppressTimerRef.current);
    }
  };

  useEffect(() => () => clearTimeout(suppressTimerRef.current), []);

  const handlePointerLeave = () => {
    const ph = physicsRef.current;
    ph.pointerX = 0;
    ph.pointerY = 0;
    canisterApiRef.current?.wake();
  };

  // Horizontal trackpad swipe or Shift+Wheel rolls the reel smoothly without hijacking vertical scroll
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      const horiz =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.15
          ? e.deltaX
          : e.shiftKey
            ? e.deltaY
            : 0;
      if (!horiz) return;
      e.preventDefault();
      clearTimeout(introTimerRef.current);

      const ph = physicsRef.current;
      const spanPx = clamp(Math.round(stageWidth * 1.2), 620, 1920);
      const impulse = -horiz / spanPx;
      ph.vel = clamp(ph.vel + impulse * 2.1, -1.6, 1.6);
      ph.pos = clamp(ph.pos + impulse * 0.45, -0.04, 1.04);
      ph.mode = 'coast';
      windingRef.current = ph.pos;
      ensurePhysicsLoop();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [stageWidth, ensurePhysicsLoop]);

  const stepMilestone = (dir) => {
    const cur = clamp(windingRef.current, 0, 1);
    const ms = milestonesRef.current;
    if (dir > 0) {
      const next = ms.find((m) => m.p > cur + 0.04) ?? ms[ms.length - 1];
      animateTo(next.p);
    } else {
      const prev = [...ms].reverse().find((m) => m.p < cur - 0.04) ?? ms[0];
      animateTo(prev.p);
    }
  };

  const handleKeyDown = (e) => {
    if (isExpanded) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepMilestone(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepMilestone(-1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (e.target === e.currentTarget) {
        e.preventDefault();
        if (windingRef.current >= 0.16) {
          onExpandFrame(projects[activeIndex], activeIndex);
        } else {
          stepMilestone(1);
        }
      }
    }
  };

  const sheenGradId = `can-sheen-${uid}`;
  const stripClipId = `can-strip-clip-${uid}`;
  const rightFadeId = `can-rfade-${uid}`;
  const stripGradId = `can-strip-grad-${uid}`;

  // Dynamic 3D flex & glossy specular sweep reacting smoothly to real pulling speed
  const curlDeg = prefersReduced ? 0 : clamp(-velState * 12.5, -8.5, 8.5);
  const tensionTiltX = prefersReduced ? 0 : clamp(Math.abs(velState) * 1.4, 0, 1.8);
  const microBobY = prefersReduced ? 0 : Math.sin(winding * 36) * clamp(Math.abs(velState) * 1.6, 0, 1.4);
  const sheenShiftPct = clamp(50 + velState * 38, 10, 90);
  const sheenBoost = prefersReduced ? 0.18 : clamp(0.18 + Math.abs(velState) * 0.55, 0.18, 0.72);

  const pulledPct = Math.round(geom.pClamped * 100);
  const activeProject = projects[activeIndex] ?? projects[0];
  const visibleCount = geom.frames.filter((f) => f.exposedRatio >= 0.35).length;

  return (
    <div
      ref={stageRef}
      className={`froll-stage ${isExpanded ? 'is-receded' : ''} ${isDragging ? 'is-dragging' : ''} ${isMobile ? 'is-mobile' : ''}`}
      tabIndex={0}
      role="region"
      aria-roledescription="interactive upright 35mm film canister"
      aria-label="Upright 35mm film canister on the left. Drag the film strip straight right or use arrow buttons to pull out project frames."
      onKeyDown={handleKeyDown}
    >
      {/* Compact Top Control Bar */}
      <div className="froll-controls">
        <div className="froll-controls__left">
          <div className="froll-controls__btns">
            <button
              type="button"
              className="froll-ctrl-btn"
              onClick={() => stepMilestone(-1)}
              disabled={geom.pClamped <= 0.02}
              aria-label="Wind film back into canister"
              title="Wind back"
            >
              <ChevronLeft size={18} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="froll-ctrl-btn"
              onClick={() => stepMilestone(1)}
              disabled={geom.pClamped >= 0.98}
              aria-label="Pull film strip out"
              title="Pull out"
            >
              <ChevronRight size={18} strokeWidth={2} />
            </button>
            {geom.pClamped > 0.08 && (
              <button
                type="button"
                className="froll-ctrl-btn is-reset"
                onClick={() => animateTo(0)}
                aria-label="Rewind film completely"
                title="Rewind roll"
              >
                <RotateCcw size={15} strokeWidth={1.9} />
              </button>
            )}
          </div>

          <div className="froll-status" aria-live="polite">
            <span className="froll-status__main">
              {pulledPct === 0 ? 'IN CANISTER' : `${pulledPct}% PULLED`}
            </span>
            <span className="froll-status__sub">
              {visibleCount === 0
                ? isMobile
                  ? 'Swipe anywhere or tap Pull reel'
                  : 'Pull film straight out to the right'
                : `Frame ${activeProject.number} · ${activeProject.title}`}
            </span>
          </div>
        </div>

        <div className="froll-controls__rail">
          <div className="froll-progress-track">
            <span
              className="froll-progress-fill"
              style={{ transform: `scaleX(${Math.max(0.03, geom.pClamped)})` }}
            />
          </div>
          <div className="froll-stops">
            {geom.milestones.map((stop) => {
              const isNear = Math.abs(geom.pClamped - stop.p) < 0.08;
              return (
                <button
                  key={stop.id}
                  type="button"
                  className={`froll-stop-btn ${isNear ? 'is-active' : ''}`}
                  onClick={() => animateTo(stop.p)}
                >
                  {stop.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full-bleed Horizontal Stage: Three.js 3D Upright Canister Left -> Flexible Glossy Film Strip Right */}
      <div
        ref={canvasRef}
        className="froll-canvas froll-canvas--canister"
        style={{
          height: `${geom.H}px`,
          '--sheen-pos': `${sheenShiftPct.toFixed(1)}%`,
          '--sheen-boost': sheenBoost.toFixed(2),
        }}
        onPointerDown={beginDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={handlePointerLeave}
        onClickCapture={handleClickCapture}
      >
        <svg
          className="froll-svg froll-svg--clipped"
          width={geom.W}
          height={geom.H}
          viewBox={`0 0 ${geom.W} ${geom.H}`}
          aria-hidden="true"
        >
          <defs>
            {/* Glossy acetate strip surface shading */}
            <linearGradient id={stripGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2C2420" />
              <stop offset="10%" stopColor="#1D1715" />
              <stop offset="50%" stopColor="#231D1A" />
              <stop offset="92%" stopColor="#181311" />
              <stop offset="100%" stopColor="#110D0C" />
            </linearGradient>

            {/* Gliding celluloid specular sheen */}
            <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(255, 240, 224, 0)" />
              <stop offset="48%" stopColor={`rgba(255, 240, 224, ${(0.08 + Math.abs(velState) * 0.14).toFixed(3)})`} />
              <stop offset="54%" stopColor={`rgba(255, 248, 238, ${(0.12 + Math.abs(velState) * 0.18).toFixed(3)})`} />
              <stop offset="100%" stopColor="rgba(255, 240, 224, 0)" />
            </linearGradient>

            {/* Soft edge vignette on far right viewport boundary */}
            <linearGradient id={rightFadeId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(247, 241, 235, 0)" />
              <stop offset="100%" stopColor="rgba(247, 241, 235, 0.34)" />
            </linearGradient>

            {/* Clip film strip cleanly behind the 3D canister velvet jaws (zero beige seam!) */}
            <clipPath id={stripClipId}>
              <rect
                x={geom.stripClipX}
                y={0}
                width={Math.max(0, geom.W - geom.stripClipX + 2)}
                height={geom.H}
              />
            </clipPath>
          </defs>

          {/* Grounded shadow cast directly beneath the horizontal film strip */}
          <path
            d={geom.stripPath}
            transform={`translate(0, ${(12 + Math.abs(microBobY) * 0.6).toFixed(1)})`}
            clipPath={`url(#${stripClipId})`}
            fill="rgba(36, 27, 24, 0.18)"
          />

          {/* Straight Horizontal 35mm Film Strip */}
          <g clipPath={`url(#${stripClipId})`}>
            <path
              d={geom.stripPath}
              fill={`url(#${stripGradId})`}
              stroke="rgba(255, 224, 198, 0.22)"
              strokeWidth="1"
            />

            {/* Soft top celluloid edge highlight tucked seamlessly inside the velvet jaws */}
            <rect
              x={geom.stripClipX}
              y={geom.stripTopY + 1}
              width={geom.exposedLen + Math.max(0, geom.lipX - geom.stripClipX)}
              height={2}
              fill="rgba(247, 226, 204, 0.1)"
            />

            {/* Subtle gliding celluloid specular sheen band */}
            <rect
              x={geom.sheenX - 110}
              y={geom.stripTopY}
              width={220}
              height={geom.stripH}
              fill={`url(#${sheenGradId})`}
            />

            {/* Die-cut ivory sprocket holes along top AND bottom rails */}
            {geom.sprockets.map((hole) => (
              <rect
                key={hole.key}
                x={hole.x}
                y={hole.y}
                width={geom.holeW}
                height={geom.holeH}
                rx="2.6"
                fill="#F5EDE4"
                stroke="rgba(36, 27, 24, 0.34)"
                strokeWidth="0.7"
              />
            ))}

            {/* Authentic faint orange 35mm frame edge numbers gliding along the lower margin */}
            {geom.edgeLabels.map(
              (lbl) =>
                lbl.visible && (
                  <text
                    key={lbl.key}
                    x={lbl.x}
                    y={lbl.y}
                    textAnchor="middle"
                    fill="rgba(255, 148, 71, 0.56)"
                    className="froll-edge-code"
                  >
                    {lbl.text}
                  </text>
                ),
            )}

            {/* Subtle tip indicator etched inside the leading curved tongue */}
            {geom.exposedLen > 60 && (
              <text
                x={geom.tipX - geom.tongueLen * 0.44}
                y={geom.stripTopY + geom.stripH * 0.36}
                textAnchor="middle"
                fill="rgba(247, 241, 235, 0.58)"
                className="froll-tongue-text"
              >
                {geom.pClamped < 0.08 ? 'PULL →' : '35MM'}
              </text>
            )}
          </g>

          {/* Subtle right-edge exit fade hinting strip continues smoothly off-screen */}
          <rect
            x={geom.W - 32}
            y={geom.stripTopY}
            width={32}
            height={geom.stripH}
            fill={`url(#${rightFadeId})`}
          />
        </svg>

        {/* GPU-composited Project Frames layer tucked behind the 3D canister velvet slit */}
        <div
          className="froll-frames-layer froll-frames-layer--canister"
          style={{
            clipPath: `inset(0px 0px 0px ${Math.max(0, geom.stripClipX)}px)`,
          }}
        >
          {geom.frames.map((frame) => {
            if (!frame.isVisible) return null;
            // Frames closest to the exit slit curl slightly more dynamically as film feeds out
            const distFromLip = Math.max(0, frame.leftX - geom.lipX);
            const slitTension = clamp(1 - distFromLip / (geom.cardW * 0.9), 0.3, 1);
            const frameCurl = curlDeg * slitTension;
            const frameTransform = `translate3d(${frame.leftX.toFixed(2)}px, ${(frame.topY + microBobY).toFixed(2)}px, 0) perspective(1150px) rotateY(${frameCurl.toFixed(2)}deg) rotateX(${(tensionTiltX * 0.45).toFixed(2)}deg)`;

            return (
              <div
                key={frame.project.id}
                className={`froll-frame-anchor ${frame.isSelectable ? 'is-exposed' : ''}`}
                style={{
                  left: 0,
                  top: 0,
                  transform: frameTransform,
                }}
              >
                <FilmRollFrameCard
                  project={frame.project}
                  index={frame.idx}
                  isSelectable={frame.isSelectable}
                  isActive={frame.idx === activeIndex && frame.isSelectable}
                  onSelect={(proj, idx) => onExpandFrame(proj, idx)}
                  width={frame.width}
                  height={frame.height}
                />
              </div>
            );
          })}

          {/* Physical dark velvet slit crease shadow cast OVER the emerging frames right at the canister mouth */}
          <div
            className="froll-lip-overlay"
            aria-hidden="true"
            style={{
              left: `${Math.round(geom.canRightX - 4)}px`,
              top: `${Math.round(geom.stripTopY)}px`,
              height: `${Math.round(geom.stripH)}px`,
            }}
          />
        </div>

        {/* Photorealistic rigid Three.js PBR 35mm Canister (top: 0, height: H — zero clipping!) */}
        <FilmCanister3D
          physicsRef={physicsRef}
          metricsRef={canisterMetricsRef}
          geomRef={canisterApiRef}
          projectCount={projects.length}
          style={{
            left: `${Math.round(geom.canCenterX - canisterBoxW / 2)}px`,
            top: '0px',
            width: `${canisterBoxW}px`,
            height: `${canisterBoxH}px`,
          }}
        />

        {/* Remaining inner film coil readout cleanly positioned below the bottom crimped cap */}
        <div
          className="froll-spool-stamp-dom"
          aria-hidden="true"
          style={{
            left: `${Math.round(geom.canCenterX)}px`,
            top: `${Math.min(geom.H - 14, geom.botCapPx + (geom.compact || geom.short ? 5 : 10))}px`,
          }}
        >
          {Math.round((1 - geom.pClamped) * 100)}% COIL
        </div>

        {/* Quick Pull Out Pill centered cleanly beside the leader tongue — tap OR drag right! */}
        {geom.pClamped < 0.1 && (
          <button
            type="button"
            className="froll-prompt froll-prompt--side is-visible"
            style={{
              left: `${Math.round(Math.min(geom.W - (geom.compact || geom.short ? 118 : 158), geom.tipX + (geom.compact || geom.short ? 10 : 18)))}px`,
              top: `${Math.round(geom.stripTopY + geom.stripH * 0.5)}px`,
            }}
            onClick={() => stepMilestone(1)}
          >
            <MoveHorizontal size={geom.compact || geom.short ? 14 : 15} strokeWidth={2.2} />
            <span>Pull reel</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default FilmRollStage;
