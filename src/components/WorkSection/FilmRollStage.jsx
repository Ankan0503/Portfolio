import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight, MoveHorizontal, RotateCcw } from 'lucide-react';
import { FilmRollFrameCard } from './FilmRollFrameCard';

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
  const [isDragging, setIsDragging] = useState(false);

  const windingRef = useRef(0);
  const targetRef = useRef(0);
  const tweenRef = useRef(null);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startP: 0,
    lastX: 0,
    lastT: 0,
    vel: 0,
  });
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

    // Stationary upright 35mm canister on the left — scales cleanly with both width & screen height
    const maxCanW = compact
      ? clamp(Math.round(W * 0.27), 84, 126)
      : tablet
        ? clamp(Math.round(W * 0.18), 138, 184)
        : wide
          ? clamp(Math.round(W * 0.14), 210, 290)
          : clamp(Math.round(W * 0.15), 165, 224);
    const minCanWRatio = 0.6;
    const minCanW = Math.round(maxCanW * minCanWRatio);

    const canH = compact
      ? clamp(Math.min(Math.round(W * 0.84), Math.round(vH * 0.54)), 214, 360)
      : tablet
        ? clamp(Math.min(Math.round(W * 0.44), Math.round(vH * 0.54)), 214, 420)
        : wide
          ? clamp(Math.min(Math.round(W * 0.34), Math.round(vH * 0.56)), 440, 610)
          : clamp(Math.min(Math.round(W * 0.34), Math.round(vH * 0.55)), 320, 490);

    const capH = tiny || short ? 18 : compact ? 24 : wide ? 36 : 30;
    const knobH = tiny || short ? 14 : compact ? 20 : wide ? 34 : 26;
    const topPad = compact || short ? 10 : wide ? 24 : 18;
    const bottomPad = compact || short ? 16 : wide ? 34 : 26;
    const H = topPad + knobH + capH + canH + capH + bottomPad;

    // Pin canister horizontal center axis firmly on the left side — never moves!
    const leftEdgeMargin = tiny ? 10 : compact ? 14 : wide ? clamp(W * 0.036, 48, 86) : clamp(W * 0.034, 24, 62);
    const canCenterX = Math.round(leftEdgeMargin + maxCanW / 2);

    const pClamped = clamp(winding, 0, 1);
    const pOvershoot = winding;

    // True constant-area unwinding physics: outer layers thin smoothly faster, slowing near spindle
    const thicknessRatio = Math.sqrt(1 - pClamped * (1 - minCanWRatio * minCanWRatio));
    const canW = Math.max(minCanW, maxCanW * thicknessRatio);
    const canLeftX = canCenterX - canW / 2;
    const canRightX = canCenterX + canW / 2;
    const canBodyTop = topPad + knobH + capH;
    const canBodyBottom = canBodyTop + canH;
    const lipX = canRightX - 3; // exit slit glued right against the canister's velvet lip

    // Tall straight film strip pulling out from right side of canister
    const stripInsetY = tiny || short ? 10 : compact ? 18 : wide ? 30 : 24;
    const stripTopY = canBodyTop + stripInsetY;
    const stripH = canH - stripInsetY * 2;
    const railPadY = tiny || short ? 18 : compact ? 24 : wide ? 42 : 34;
    const cardH = stripH - railPadY * 2;
    const availRightW = W - leftEdgeMargin - maxCanW;
    const cardW = compact
      ? clamp(Math.round(availRightW - 18), 184, 340)
      : tablet
        ? clamp(Math.round(availRightW - 58), 320, 480)
        : wide
          ? clamp(Math.round(cardH * 1.56), 540, 760)
          : clamp(Math.round(cardH * 1.56), 380, 590);

    const tongueLen = tiny ? 70 : compact ? 92 : tablet ? 124 : wide ? 184 : 150;
    const frameGap = tiny ? 20 : compact ? 28 : tablet ? 38 : wide ? 72 : 54;
    const startPadAfterLip = tiny ? 10 : compact ? 14 : wide ? 40 : 28;
    const tailPadBehindLast = compact ? 56 : wide ? 156 : 116;

    // Frame positions measured backwards from the leading right tip:
    // Leader tongue -> Frame 01 (Secure Vault) -> Frame 02 (Org Platform) -> Frame 03 (PAPERBACK)
    const frameSpans = projects.map((_, idx) => {
      const distFromTipStart = tongueLen + idx * (cardW + frameGap);
      return {
        idx,
        distFromTipStart,
        distFromTipEnd: distFromTipStart + cardW,
      };
    });

    const minExposed = compact ? tongueLen + 2 : tongueLen + 8;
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
      { id: 'f1', label: '01', p: stopP(frameSpans[0].distFromTipEnd + startPadAfterLip) },
      { id: 'f2', label: '02', p: stopP(frameSpans[1].distFromTipEnd + startPadAfterLip) },
      { id: 'f3', label: '03', p: 1 },
    ];

    // Strip silhouette path tucked 28px seamlessly inside the dark velvet felt slot
    const stripPath = buildStripPath(lipX - 28, stripTopY, stripH, exposedLen + 28, tongueLen);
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

    // Place the 3 large frames straight along the horizontal strip using GPU-friendly coordinates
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
      canCenterX,
      canW,
      maxCanW,
      minCanW,
      canLeftX,
      canRightX,
      canBodyTop,
      canBodyBottom,
      canH,
      capH,
      knobH,
      knobW,
      topPad,
      lipX,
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

  const syncActiveIndex = useCallback(
    (p) => {
      const ms = milestonesRef.current;
      let nextIdx = 0;
      const mid12 = (ms[1].p + ms[2].p) / 2;
      const mid23 = (ms[2].p + ms[3].p) / 2;
      if (p >= mid23) nextIdx = 2;
      else if (p >= mid12) nextIdx = 1;
      else nextIdx = 0;
      if (nextIdx !== activeIndexRef.current) {
        activeIndexRef.current = nextIdx;
        onActiveIndexChange(nextIdx);
      }
    },
    [onActiveIndexChange],
  );

  // Silky weighted mechanical tween — smooth ramp-up, effortless coast, damped settle
  const animateTo = useCallback(
    (nextP, durationOverride = null, ease = 'power2.inOut') => {
      const clamped = clamp(nextP, 0, 1);
      const dist = Math.abs(clamped - windingRef.current);
      const duration =
        durationOverride !== null
          ? durationOverride
          : clamp(0.45 + dist * 0.92, 0.45, 1.08);

      targetRef.current = clamped;
      tweenRef.current?.kill();

      if (prefersReduced || dist < 0.001 || duration <= 0.01) {
        windingRef.current = clamped;
        setWinding(clamped);
        syncActiveIndex(clamped);
        return;
      }

      const proxy = { p: windingRef.current };
      tweenRef.current = gsap.to(proxy, {
        p: clamped,
        duration,
        ease,
        onUpdate: () => {
          windingRef.current = proxy.p;
          setWinding(proxy.p);
          syncActiveIndex(proxy.p);
        },
      });
    },
    [prefersReduced, syncActiveIndex],
  );

  useEffect(() => {
    if (reelRefApi) {
      reelRefApi.current = {
        goToIndex: (frameIdx, immediate = false) => {
          const ms = milestonesRef.current;
          const stop = ms[clamp(frameIdx + 1, 1, 3)];
          if (stop) {
            animateTo(stop.p, immediate ? 0.01 : null, 'power2.inOut');
          }
        },
      };
    }
    return () => {
      if (reelRefApi) reelRefApi.current = null;
    };
  }, [reelRefApi, animateTo]);

  // Subtle welcoming leader-tongue tug on first scroll into view
  useEffect(() => {
    if (prefersReduced) return undefined;
    const el = stageRef.current;
    if (!el) return undefined;

    let played = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !played && windingRef.current < 0.015) {
          played = true;
          const proxy = { p: 0 };
          tweenRef.current = gsap.to(proxy, {
            p: 0.038,
            duration: 0.56,
            ease: 'sine.out',
            onUpdate: () => {
              windingRef.current = proxy.p;
              setWinding(proxy.p);
            },
            onComplete: () => {
              tweenRef.current = gsap.to(proxy, {
                p: 0,
                duration: 0.62,
                ease: 'sine.inOut',
                onUpdate: () => {
                  windingRef.current = proxy.p;
                  setWinding(proxy.p);
                },
              });
            },
          });
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      tweenRef.current?.kill();
    };
  }, [prefersReduced]);

  // Horizontal pointer drag with damped real-world inertia & soft elastic end stops
  const beginDrag = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest?.('button.froll-card.is-selectable')) return;

    tweenRef.current?.kill();
    e.currentTarget.setPointerCapture?.(e.pointerId);

    dragRef.current = {
      active: true,
      startX: e.clientX,
      startP: windingRef.current,
      lastX: e.clientX,
      lastT: performance.now(),
      vel: 0,
    };
    setIsDragging(true);
  };

  const moveDrag = (e) => {
    const d = dragRef.current;
    if (!d.active) return;

    const now = performance.now();
    const dt = Math.max(8, now - d.lastT);
    const dx = e.clientX - d.startX;
    const step = e.clientX - d.lastX;

    const spanPx = clamp(Math.round(stageWidth * 0.78), 440, 1480);
    const rawP = d.startP + dx / spanPx;

    let resisted = rawP;
    if (rawP < 0) {
      resisted = rawP * 0.28;
    } else if (rawP > 1) {
      resisted = 1 + (rawP - 1) * 0.28;
    }

    const velP = step / spanPx / (dt / 1000);
    d.vel = d.vel * 0.55 + velP * 0.45;
    d.lastX = e.clientX;
    d.lastT = now;

    windingRef.current = resisted;
    setWinding(resisted);
    syncActiveIndex(clamp(resisted, 0, 1));
  };

  const endDrag = (e) => {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setIsDragging(false);

    const cur = windingRef.current;
    if (cur < 0) {
      animateTo(0, 0.42, 'power3.out');
      return;
    }
    if (cur > 1) {
      animateTo(1, 0.42, 'power3.out');
      return;
    }

    // Natural damped momentum coast after releasing drag
    const speed = Math.abs(d.vel);
    const momentum = clamp(d.vel * 0.26, -0.32, 0.32);
    const target = clamp(cur + momentum, 0, 1);
    const coastDur = clamp(0.42 + speed * 0.32, 0.42, 0.96);
    animateTo(target, coastDur, 'power3.out');
  };

  const stepMilestone = (dir) => {
    const cur = clamp(windingRef.current, 0, 1);
    const ms = milestonesRef.current;
    if (dir > 0) {
      const next = ms.find((m) => m.p > cur + 0.04) ?? ms[ms.length - 1];
      animateTo(next.p, null, 'power2.inOut');
    } else {
      const prev = [...ms].reverse().find((m) => m.p < cur - 0.04) ?? ms[0];
      animateTo(prev.p, null, 'power2.inOut');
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

  const capGradId = `can-cap-${uid}`;
  const labelGradId = `can-label-${uid}`;
  const noteGradId = `can-note-${uid}`;
  const cylShadeId = `can-cyl-shade-${uid}`;
  const lipShadowId = `can-lip-${uid}`;
  const knobGradId = `can-knob-${uid}`;
  const sheenGradId = `can-sheen-${uid}`;
  const canClipId = `can-body-clip-${uid}`;
  const stripClipId = `can-strip-clip-${uid}`;
  const rightFadeId = `can-rfade-${uid}`;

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
                onClick={() => animateTo(0, 1.02, 'power2.inOut')}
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
                ? 'Pull film straight out to the right'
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
              const isNear = Math.abs(geom.pClamped - stop.p) < 0.1;
              return (
                <button
                  key={stop.id}
                  type="button"
                  className={`froll-stop-btn ${isNear ? 'is-active' : ''}`}
                  onClick={() => animateTo(stop.p, null, 'power2.inOut')}
                >
                  {stop.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full-bleed Horizontal Stage: Stationary Upright Canister Left -> Silky Straight Strip Exiting Right */}
      <div
        ref={canvasRef}
        className="froll-canvas froll-canvas--canister"
        style={{ height: `${geom.H}px` }}
        onPointerDown={beginDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <svg
          className="froll-svg froll-svg--clipped"
          width={geom.W}
          height={geom.H}
          viewBox={`0 0 ${geom.W} ${geom.H}`}
          aria-hidden="true"
        >
          <defs>
            {/* Cylindrical dark anodized end-caps & top spindle knob */}
            <linearGradient id={capGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#120E0D" />
              <stop offset="16%" stopColor="#352B27" />
              <stop offset="32%" stopColor="#52453E" />
              <stop offset="56%" stopColor="#231C1A" />
              <stop offset="86%" stopColor="#151110" />
              <stop offset="100%" stopColor="#0C0908" />
            </linearGradient>

            <linearGradient id={knobGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#14100E" />
              <stop offset="28%" stopColor="#463A34" />
              <stop offset="54%" stopColor="#221C19" />
              <stop offset="82%" stopColor="#14100E" />
              <stop offset="100%" stopColor="#0C0908" />
            </linearGradient>

            {/* Bright joyful sunlit marigold-yellow analog wrap echoing the reference photo */}
            <linearGradient id={labelGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F0B429" />
              <stop offset="30%" stopColor="#FFE169" />
              <stop offset="68%" stopColor="#FFD23F" />
              <stop offset="100%" stopColor="#E5A218" />
            </linearGradient>

            {/* Warm ivory Notes strip */}
            <linearGradient id={noteGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FAF5EF" />
              <stop offset="60%" stopColor="#F2E9DF" />
              <stop offset="100%" stopColor="#DDD0C3" />
            </linearGradient>

            {/* True cylindrical shading pass layered ABOVE printed text so it hugs the curved metal */}
            <linearGradient id={cylShadeId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(18, 12, 10, 0.48)" />
              <stop offset="12%" stopColor="rgba(18, 12, 10, 0.14)" />
              <stop offset="28%" stopColor="rgba(255, 240, 224, 0.24)" />
              <stop offset="46%" stopColor="rgba(255, 240, 224, 0.04)" />
              <stop offset="76%" stopColor="rgba(18, 12, 10, 0.12)" />
              <stop offset="100%" stopColor="rgba(14, 9, 8, 0.52)" />
            </linearGradient>

            {/* Deep velvet slit exit shadow */}
            <linearGradient id={lipShadowId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(8, 5, 4, 0.8)" />
              <stop offset="35%" stopColor="rgba(12, 8, 6, 0.28)" />
              <stop offset="100%" stopColor="rgba(0, 0, 0, 0)" />
            </linearGradient>

            {/* Gliding celluloid specular sheen */}
            <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(247, 232, 214, 0)" />
              <stop offset="50%" stopColor="rgba(247, 232, 214, 0.075)" />
              <stop offset="100%" stopColor="rgba(247, 232, 214, 0)" />
            </linearGradient>

            {/* Soft edge vignette on far right viewport boundary */}
            <linearGradient id={rightFadeId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(247, 241, 235, 0)" />
              <stop offset="100%" stopColor="rgba(247, 241, 235, 0.28)" />
            </linearGradient>

            <clipPath id={canClipId}>
              <rect
                x={geom.canLeftX}
                y={geom.canBodyTop}
                width={geom.canW}
                height={geom.canH}
              />
            </clipPath>

            {/* Clip film strip cleanly against canister velvet exit lip */}
            <clipPath id={stripClipId}>
              <rect
                x={geom.lipX - 1}
                y={0}
                width={Math.max(0, geom.W - geom.lipX + 2)}
                height={geom.H}
              />
            </clipPath>
          </defs>

          {/* 1. Grounded Cast Shadows */}
          <ellipse
            cx={geom.canCenterX + 4}
            cy={geom.canBodyBottom + geom.capH + 6}
            rx={geom.canW * 0.56}
            ry={geom.compact ? 11 : 15}
            fill="rgba(36, 27, 24, 0.24)"
          />

          <path
            d={geom.stripPath}
            transform="translate(0, 12)"
            clipPath={`url(#${stripClipId})`}
            fill="rgba(36, 27, 24, 0.14)"
          />

          {/* 2. Straight Horizontal 35mm Film Strip (zero per-frame blur/turbulence = silky 60–120fps) */}
          <g clipPath={`url(#${stripClipId})`}>
            <path
              d={geom.stripPath}
              fill="#211B19"
              stroke="rgba(255, 224, 198, 0.18)"
              strokeWidth="1"
            />

            {/* Soft top celluloid edge highlight */}
            <rect
              x={geom.lipX}
              y={geom.stripTopY + 1}
              width={geom.exposedLen}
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

          {/* 3. Stationary Upright 35mm Film Canister (Left Side — Only Gets Thinner!) */}
          <g className="froll-canister">
            {/* Velvet felt exit lip right along the cylinder edge */}
            <rect
              x={geom.canRightX - 5}
              y={geom.stripTopY - 6}
              width={10}
              height={geom.stripH + 12}
              rx="3"
              fill="#120E0D"
            />
            <rect
              x={geom.canRightX - 0.5}
              y={geom.stripTopY - 2}
              width={2.2}
              height={geom.stripH + 4}
              fill="rgba(255, 138, 61, 0.32)"
            />

            {/* Top rewind spindle knob with true 3D sine-projected rotating ridges */}
            <g>
              <rect
                x={geom.canCenterX - geom.knobW / 2}
                y={geom.topPad + 2}
                width={geom.knobW}
                height={geom.knobH + 4}
                rx="3"
                fill={`url(#${knobGradId})`}
                stroke="rgba(255, 224, 198, 0.16)"
                strokeWidth="0.8"
              />
              {geom.knobRidges.map((r) => (
                <line
                  key={r.key}
                  x1={r.x}
                  y1={geom.topPad + 5}
                  x2={r.x}
                  y2={geom.topPad + geom.knobH + 1}
                  stroke={`rgba(255, 238, 220, ${r.opacity.toFixed(3)})`}
                  strokeWidth="1.25"
                />
              ))}
              <ellipse
                cx={geom.canCenterX}
                cy={geom.topPad + 2}
                rx={geom.knobW / 2}
                ry={geom.compact ? 4 : 5}
                fill="#2F2623"
                stroke="rgba(255, 224, 198, 0.24)"
                strokeWidth="0.8"
              />
            </g>

            {/* Bottom molded end-cap */}
            <rect
              x={geom.canLeftX - 3}
              y={geom.canBodyBottom - 2}
              width={geom.canW + 6}
              height={geom.capH}
              fill={`url(#${capGradId})`}
            />
            <ellipse
              cx={geom.canCenterX}
              cy={geom.canBodyBottom + geom.capH - 2}
              rx={(geom.canW + 6) / 2}
              ry={geom.compact ? 8 : 11}
              fill="#191412"
              stroke="rgba(255, 224, 198, 0.18)"
              strokeWidth="0.9"
            />

            {/* Main upright cylindrical canister body — crisp 1:1 un-squished print shaded by cylindrical light */}
            <g clipPath={`url(#${canClipId})`}>
              <rect
                x={geom.canLeftX}
                y={geom.canBodyTop}
                width={geom.canW}
                height={geom.canH}
                fill={`url(#${labelGradId})`}
              />

              {/* Warm ivory vertical Notes band along the right edge matching the reference photo */}
              <rect
                x={geom.canRightX - Math.max(16, geom.canW * 0.17)}
                y={geom.canBodyTop}
                width={Math.max(16, geom.canW * 0.17)}
                height={geom.canH}
                fill={`url(#${noteGradId})`}
              />

              {/* Cheerful coral, tangerine & mint retro stripe accents along top and bottom rim */}
              <rect
                x={geom.canLeftX}
                y={geom.canBodyTop}
                width={geom.canW}
                height={geom.compact ? 6 : 8}
                fill="#FF6B8B"
              />
              <rect
                x={geom.canLeftX}
                y={geom.canBodyTop + (geom.compact ? 6 : 8)}
                width={geom.canW}
                height={geom.compact ? 4 : 5}
                fill="#FF8E3C"
              />
              <rect
                x={geom.canLeftX}
                y={geom.canBodyBottom - (geom.compact ? 10 : 13)}
                width={geom.canW}
                height={geom.compact ? 4 : 5}
                fill="#40B083"
              />
              <rect
                x={geom.canLeftX}
                y={geom.canBodyBottom - (geom.compact ? 6 : 8)}
                width={geom.canW}
                height={geom.compact ? 6 : 8}
                fill="#9D7CE8"
              />

              {/* Subtle vertical divider rule */}
              <line
                x1={geom.canLeftX + geom.canW * 0.2}
                y1={geom.canBodyTop + 14}
                x2={geom.canLeftX + geom.canW * 0.2}
                y2={geom.canBodyBottom - 14}
                stroke="rgba(36, 27, 24, 0.34)"
                strokeWidth="1"
              />

              {/* Crisp un-squished vertical label text (1:1 aspect ratio, naturally masked as cylinder thins!) */}
              <g
                transform={`translate(${geom.canCenterX - geom.canW * 0.06}, ${geom.canBodyTop + geom.canH / 2}) rotate(-90)`}
                fill="#241B18"
                className="froll-can-label"
                opacity={clamp(0.45 + geom.thicknessRatio * 0.55, 0.45, 1)}
              >
                <text
                  x="0"
                  y={-geom.canW * 0.32}
                  textAnchor="middle"
                  fontSize={geom.compact ? 7.5 : 9.5}
                  fontWeight="600"
                  letterSpacing="0.06em"
                  opacity="0.82"
                >
                  {geom.pClamped < 0.05 ? '□ 35MM ARCHIVE' : '■ 35MM ARCHIVE'}
                </text>

                <text
                  x={geom.compact ? 22 : 36}
                  y={-geom.canW * 0.13}
                  textAnchor="middle"
                  fontSize={geom.compact ? 8.5 : 11}
                  fontWeight="700"
                  letterSpacing="0.04em"
                >
                  No. of exposures
                </text>
                <text
                  x={geom.compact ? 22 : 36}
                  y={-geom.canW * 0.01}
                  textAnchor="middle"
                  fontSize={geom.compact ? 8 : 10}
                  fontWeight="600"
                >
                  {`${geom.frames[0]?.exposedRatio > 0.35 ? '■' : '□'} 01  ${geom.frames[1]?.exposedRatio > 0.35 ? '■' : '□'} 02  ${geom.frames[2]?.exposedRatio > 0.35 ? '■' : '□'} 03`}
                </text>

                <text
                  x={geom.compact ? -18 : -28}
                  y={geom.canW * 0.12}
                  textAnchor="middle"
                  fontSize={geom.compact ? 8 : 10.5}
                  fontWeight="700"
                  letterSpacing="0.04em"
                >
                  Type of roll
                </text>
                <text
                  x={geom.compact ? -18 : -28}
                  y={geom.canW * 0.24}
                  textAnchor="middle"
                  fontSize={geom.compact ? 7.5 : 9.5}
                  fontWeight="600"
                  opacity="0.85"
                >
                  REEL 001 · DEV
                </text>
              </g>

              {/* Vertical Notes stamp centered on the ivory band */}
              <g
                transform={`translate(${geom.canRightX - Math.max(8, geom.canW * 0.085)}, ${geom.canBodyBottom - 20}) rotate(-90)`}
              >
                <text
                  x="0"
                  y="3"
                  textAnchor="start"
                  fontSize={geom.compact ? 7.5 : 9}
                  fontWeight="600"
                  fill="#5C5049"
                  className="froll-can-label"
                >
                  Notes: AG
                </text>
              </g>

              {/* Real cylindrical shading pass overlaid smoothly on top of the printed wrap */}
              <rect
                x={geom.canLeftX}
                y={geom.canBodyTop}
                width={geom.canW}
                height={geom.canH}
                fill={`url(#${cylShadeId})`}
              />
            </g>

            {/* Top molded end-cap with crisp specular bevel */}
            <rect
              x={geom.canLeftX - 3}
              y={geom.topPad + geom.knobH}
              width={geom.canW + 6}
              height={geom.capH}
              fill={`url(#${capGradId})`}
            />
            <ellipse
              cx={geom.canCenterX}
              cy={geom.topPad + geom.knobH}
              rx={(geom.canW + 6) / 2}
              ry={geom.compact ? 7 : 10}
              fill="#2B221F"
              stroke="rgba(255, 224, 198, 0.26)"
              strokeWidth="0.9"
            />
            <ellipse
              cx={geom.canCenterX}
              cy={geom.canBodyTop + 1}
              rx={(geom.canW + 6) / 2}
              ry={geom.compact ? 5 : 7}
              fill="none"
              stroke="rgba(255, 240, 224, 0.22)"
              strokeWidth="1"
            />

            {/* Remaining roll readout strictly centered below stationary cylinder */}
            <text
              x={geom.canCenterX}
              y={geom.canBodyBottom + geom.capH + (geom.compact ? 18 : 22)}
              textAnchor="middle"
              className="froll-spool-stamp"
              fill="rgba(36, 27, 24, 0.58)"
            >
              {Math.round((geom.canW / geom.maxCanW) * 100)}% ROLL
            </text>
          </g>

          {/* Subtle right-edge exit fade hinting strip continues smoothly off-screen */}
          <rect
            x={geom.W - 26}
            y={geom.stripTopY}
            width={26}
            height={geom.stripH}
            fill={`url(#${rightFadeId})`}
          />
        </svg>

        {/* GPU-composited Project Frames layer clipped strictly to canister velvet slit & right viewport edge */}
        <div
          className="froll-frames-layer froll-frames-layer--canister"
          style={{
            clipPath: `inset(0px 0px 0px ${Math.max(0, Math.round(geom.lipX))}px)`,
          }}
        >
          {geom.frames.map((frame) => {
            if (!frame.isVisible) return null;
            return (
              <div
                key={frame.project.id}
                className={`froll-frame-anchor ${frame.isSelectable ? 'is-exposed' : ''}`}
                style={{
                  left: 0,
                  top: 0,
                  transform: `translate3d(${frame.leftX.toFixed(2)}px, ${frame.topY.toFixed(2)}px, 0)`,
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
              left: `${Math.round(geom.lipX)}px`,
              top: `${Math.round(geom.stripTopY)}px`,
              height: `${Math.round(geom.stripH)}px`,
            }}
          />
        </div>

        {/* Quick Pull Out Pill sitting right beside the curved leader tongue while wound */}
        {geom.pClamped < 0.1 && (
          <button
            type="button"
            className="froll-prompt froll-prompt--side is-visible"
            style={{
              left: `${Math.round(Math.min(geom.W - (geom.compact ? 118 : 158), geom.tipX + (geom.compact ? 10 : 18)))}px`,
              top: `${Math.round(geom.stripTopY + geom.stripH * 0.25)}px`,
            }}
            onClick={() => stepMilestone(1)}
          >
            <MoveHorizontal size={geom.compact ? 12 : 14} strokeWidth={2.2} />
            <span>Pull reel</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default FilmRollStage;
