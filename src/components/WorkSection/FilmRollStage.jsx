import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight, MoveHorizontal, RotateCcw } from 'lucide-react';
import { FilmRollFrameCard } from './FilmRollFrameCard';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Generates the authentic 35mm film strip silhouette shown in the reference photo:
 * straight top & bottom edges emerging cleanly from the canister's velvet slit,
 * and a classic curved cut-away leader tongue on the leading right edge.
 */
function buildStripPath(startX, topY, height, exposedLen, tongueLen) {
  const safeLen = Math.max(4, exposedLen);
  const endX = startX + safeLen;
  const bottomY = topY + height;
  const cornerR = Math.min(10, height * 0.04);

  // Leading tongue stays full height across the top ~48%, then sweeps inward smoothly
  const tLen = Math.min(tongueLen, safeLen * 0.96);
  const tabHeight = Math.round(height * 0.5);
  const tabBottomY = topY + tabHeight;
  const curveStartX = endX - tLen;
  const curveMidX = curveStartX + tLen * 0.16;

  // If very little is exposed, keep simple rounded tab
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

  // Compute exact responsive geometry & milestone stops for ultrawide, desktop, laptop, tablet & phone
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
    const minCanW = Math.round(maxCanW * 0.6); // unmistakably thinner when fully pulled out!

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

    // Pin canister horizontal center axis firmly on the left side so it never slides
    const leftEdgeMargin = tiny ? 10 : compact ? 14 : wide ? clamp(W * 0.036, 48, 86) : clamp(W * 0.034, 24, 62);
    const canCenterX = Math.round(leftEdgeMargin + maxCanW / 2);

    const pClamped = clamp(winding, 0, 1);
    const pOvershoot = winding;

    // Physically narrow cylinder width as film leaves
    const canW = Math.max(minCanW, maxCanW - pClamped * (maxCanW - minCanW));
    const canLeftX = canCenterX - canW / 2;
    const canRightX = canCenterX + canW / 2;
    const canBodyTop = topPad + knobH + capH;
    const canBodyBottom = canBodyTop + canH;
    const lipX = canRightX - 3; // exit slit glued to canister's right edge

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

    // Exact positions measured from the leading right tip backwards along the strip:
    // Tip (leader) -> Frame 01 (Secure Vault) -> Frame 02 (Org Platform) -> Frame 03 (PAPERBACK)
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
    const rawExposed =
      minExposed + pClamped * (maxExposed - minExposed) + (pOvershoot - pClamped) * 60;
    const exposedLen = Math.max(24, rawExposed);

    // Exact milestone progress stops so each frame sits proudly right next to the canister
    const spanLen = maxExposed - minExposed || 1;
    const stopP = (desiredExposed) => clamp((desiredExposed - minExposed) / spanLen, 0, 1);
    const milestones = [
      { id: 'wound', label: 'Roll', p: 0 },
      { id: 'f1', label: '01', p: stopP(frameSpans[0].distFromTipEnd + startPadAfterLip) },
      { id: 'f2', label: '02', p: stopP(frameSpans[1].distFromTipEnd + startPadAfterLip) },
      { id: 'f3', label: '03', p: 1 },
    ];

    // Strip silhouette path (straight horizontally out from lipX with curved 35mm leader tip)
    const stripPath = buildStripPath(lipX - 18, stripTopY, stripH, exposedLen + 18, tongueLen);
    const tipX = lipX + exposedLen;

    // Sprocket holes moving seamlessly with the strip (clipped cleanly inside canister lip!)
    const sprocketSpacing = compact || short ? 22 : wide ? 36 : 30;
    const holeW = compact || short ? 11 : wide ? 18 : 16;
    const holeH = Math.min(railPadY - 6, compact || short ? 14 : wide ? 24 : 20);
    const topHoleY = stripTopY + (railPadY - holeH) / 2;
    const bottomHoleY = stripTopY + stripH - railPadY + (railPadY - holeH) / 2;
    const curveStartDistFromTip = tongueLen;

    const sprockets = [];
    for (let d = 14; d < exposedLen + 18; d += sprocketSpacing) {
      const hx = tipX - d - holeW / 2;
      if (hx + holeW < lipX - 6) break;
      // Top row runs all the way across the curved leader tongue, just like the photo
      sprockets.push({
        key: `t-${d}`,
        x: hx,
        y: topHoleY,
      });
      // Bottom row stops cleanly before the concave leader tongue cutout
      if (d > curveStartDistFromTip + 4) {
        sprockets.push({
          key: `b-${d}`,
          x: hx,
          y: bottomHoleY,
        });
      }
    }

    // Place the 3 massive frames straight along the horizontal strip
    // As the strip pulls past the right edge of the viewport, earlier frames naturally exit off-screen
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
        onScreenRatio: clamp(onScreenW / cardW, 0, 1),
        isVisible: rightX > lipX - 8 && leftX < W + 40,
        isSelectable: onScreenW >= cardW * 0.48,
      };
    });

    // Determine which frame is currently sitting closest to the hero spot beside the canister
    const focusX = lipX + startPadAfterLip + cardW / 2;
    let closestIdx = 0;
    let bestDist = Infinity;
    frames.forEach((f) => {
      if (f.exposedRatio > 0.25) {
        const d = Math.abs(f.leftX + f.width / 2 - focusX);
        if (d < bestDist) {
          bestDist = d;
          closestIdx = f.idx;
        }
      }
    });

    // Knob spin offset (simulates mechanical rotation strictly in place)
    const knobShift = (pOvershoot * 140) % 14;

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
      holeW,
      holeH,
      frames,
      milestones,
      closestIdx,
      knobShift,
      pClamped,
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

  const animateTo = useCallback(
    (nextP, duration = 0.85, ease = 'power3.out') => {
      const clamped = clamp(nextP, 0, 1);
      targetRef.current = clamped;
      tweenRef.current?.kill();

      if (prefersReduced || duration <= 0.01) {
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
            animateTo(stop.p, immediate ? 0.01 : 0.82);
          }
        },
      };
    }
    return () => {
      if (reelRefApi) reelRefApi.current = null;
    };
  }, [reelRefApi, animateTo]);

  // Subtle initial leader breathing tug on first entrance
  useEffect(() => {
    if (prefersReduced) return undefined;
    const el = stageRef.current;
    if (!el) return undefined;

    let played = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !played && windingRef.current < 0.02) {
          played = true;
          const proxy = { p: 0 };
          tweenRef.current = gsap.to(proxy, {
            p: 0.045,
            duration: 0.62,
            ease: 'power2.out',
            onUpdate: () => {
              windingRef.current = proxy.p;
              setWinding(proxy.p);
            },
            onComplete: () => {
              gsap.to(proxy, {
                p: 0,
                duration: 0.56,
                ease: 'power2.inOut',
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

  // Horizontal drag anywhere on the strip or canister pulls film right / winds back left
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

    const spanPx = clamp(Math.round(stageWidth * 0.72), 420, 1380);
    const rawP = d.startP + dx / spanPx;

    let resisted = rawP;
    if (rawP < 0) {
      resisted = rawP * 0.14;
    } else if (rawP > 1) {
      resisted = 1 + (rawP - 1) * 0.14;
    }

    const velP = step / spanPx / (dt / 1000);
    d.vel = d.vel * 0.45 + velP * 0.55;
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
      animateTo(0, 0.52, 'back.out(1.2)');
      return;
    }
    if (cur > 1) {
      animateTo(1, 0.52, 'back.out(1.2)');
      return;
    }

    const momentum = clamp(d.vel * 0.24, -0.26, 0.26);
    animateTo(clamp(cur + momentum, 0, 1), 0.72, 'power3.out');
  };

  const stepMilestone = (dir) => {
    const cur = clamp(windingRef.current, 0, 1);
    const ms = milestonesRef.current;
    if (dir > 0) {
      const next = ms.find((m) => m.p > cur + 0.04) ?? ms[ms.length - 1];
      animateTo(next.p, 0.9, 'power3.out');
    } else {
      const prev = [...ms].reverse().find((m) => m.p < cur - 0.04) ?? ms[0];
      animateTo(prev.p, 0.9, 'power3.out');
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
  const lipShadowId = `can-lip-${uid}`;
  const stripGrainId = `can-grain-${uid}`;
  const knobGradId = `can-knob-${uid}`;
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
                onClick={() => animateTo(0, 0.92, 'power3.inOut')}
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
                  onClick={() => animateTo(stop.p, 0.9, 'power3.out')}
                >
                  {stop.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full-bleed Horizontal Stage: Stationary Upright Canister Left -> Straight Strip Exiting Right */}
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
            {/* Subtle film grain for authentic celluloid texture */}
            <filter id={stripGrainId} x="0%" y="0%" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.92"
                numOctaves="2"
                stitchTiles="stitch"
                result="noise"
              />
              <feColorMatrix type="saturate" values="0" in="noise" result="gray" />
              <feComponentTransfer in="gray" result="soft">
                <feFuncA type="linear" slope="0.06" />
              </feComponentTransfer>
              <feBlend in="SourceGraphic" in2="soft" mode="overlay" />
            </filter>

            {/* Cylindrical dark anodized end-caps & top spindle knob */}
            <linearGradient id={capGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#120E0D" />
              <stop offset="18%" stopColor="#352B27" />
              <stop offset="34%" stopColor="#4A3E38" />
              <stop offset="56%" stopColor="#231C1A" />
              <stop offset="84%" stopColor="#151110" />
              <stop offset="100%" stopColor="#0E0B0A" />
            </linearGradient>

            <linearGradient id={knobGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#14100E" />
              <stop offset="28%" stopColor="#413631" />
              <stop offset="52%" stopColor="#221C19" />
              <stop offset="82%" stopColor="#14100E" />
              <stop offset="100%" stopColor="#0D0A09" />
            </linearGradient>

            {/* Warm burnt-orange editorial canister wrap with real 3D cylinder shading */}
            <linearGradient id={labelGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#9C4312" />
              <stop offset="14%" stopColor="#D4641C" />
              <stop offset="30%" stopColor="#FF8B38" />
              <stop offset="50%" stopColor="#E87524" />
              <stop offset="78%" stopColor="#BE5214" />
              <stop offset="100%" stopColor="#85340B" />
            </linearGradient>

            {/* Crisp warm-ivory "Notes:" strip on right side matching the photo */}
            <linearGradient id={noteGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FAF5EF" />
              <stop offset="55%" stopColor="#F0E6DC" />
              <stop offset="100%" stopColor="#CFC1B5" />
            </linearGradient>

            {/* Exit slit crease shadow directly on the film leaving the right side */}
            <linearGradient id={lipShadowId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(0,0,0,0.68)" />
              <stop offset="38%" stopColor="rgba(0,0,0,0.2)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </linearGradient>

            {/* Very subtle warm fade right at the far right exit edge of the screen */}
            <linearGradient id={rightFadeId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(247, 241, 235, 0)" />
              <stop offset="100%" stopColor="rgba(247, 241, 235, 0.34)" />
            </linearGradient>

            <clipPath id={canClipId}>
              <rect
                x={geom.canLeftX}
                y={geom.canBodyTop}
                width={geom.canW}
                height={geom.canH}
              />
            </clipPath>

            {/* Clip film strip strictly to the right of the canister's velvet slit */}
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
            filter="blur(8px)"
          />

          <path
            d={geom.stripPath}
            transform="translate(0, 14)"
            clipPath={`url(#${stripClipId})`}
            fill="rgba(36, 27, 24, 0.16)"
            filter="blur(10px)"
          />

          {/* 2. Straight Horizontal 35mm Film Strip Emerging from Right Velvet Slit */}
          <g clipPath={`url(#${stripClipId})`}>
            <path
              d={geom.stripPath}
              fill="#211B19"
              stroke="rgba(255, 224, 198, 0.16)"
              strokeWidth="1"
              filter={`url(#${stripGrainId})`}
            />

            {/* Subtle celluloid horizontal sheen */}
            <rect
              x={geom.lipX}
              y={geom.stripTopY + geom.stripH * 0.12}
              width={geom.exposedLen}
              height={geom.stripH * 0.18}
              fill="rgba(243, 197, 168, 0.05)"
            />

            {/* Soft dark velvet lip shadow right where film peels straight out */}
            <rect
              x={geom.lipX}
              y={geom.stripTopY}
              width={44}
              height={geom.stripH}
              fill={`url(#${lipShadowId})`}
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

            {/* Subtle tip indicator etched inside the leading curved tongue */}
            {geom.exposedLen > 60 && (
              <text
                x={geom.tipX - geom.tongueLen * 0.44}
                y={geom.stripTopY + geom.stripH * 0.36}
                textAnchor="middle"
                fill="rgba(247, 241, 235, 0.56)"
                className="froll-tongue-text"
              >
                {geom.pClamped < 0.08 ? 'PULL →' : '35MM'}
              </text>
            )}
          </g>

          {/* 3. Stationary Upright 35mm Film Canister (Left Side — Only Gets Thinner!) */}
          <g className="froll-canister">
            {/* Velvet felt exit lip protruding faintly along right side of cylinder */}
            <rect
              x={geom.canRightX - 5}
              y={geom.stripTopY - 6}
              width={9}
              height={geom.stripH + 12}
              rx="3"
              fill="#14100E"
            />
            <rect
              x={geom.canRightX - 1}
              y={geom.stripTopY - 2}
              width={2.2}
              height={geom.stripH + 4}
              fill="rgba(255, 138, 61, 0.28)"
            />

            {/* Top rewind spindle knob (spins subtly in place via shifting knurling ridges) */}
            <g>
              <rect
                x={geom.canCenterX - geom.canW * 0.24}
                y={geom.topPad + 2}
                width={geom.canW * 0.48}
                height={geom.knobH + 4}
                rx="3"
                fill={`url(#${knobGradId})`}
                stroke="rgba(255, 224, 198, 0.14)"
                strokeWidth="0.8"
              />
              {/* Mechanical ridge lines shifting inside knob silhouette */}
              {Array.from({ length: 5 }).map((_, i) => {
                const kw = geom.canW * 0.44;
                const offset = ((i * kw) / 4 + geom.knobShift) % kw;
                const rx = geom.canCenterX - kw / 2 + offset;
                return (
                  <line
                    key={i}
                    x1={rx}
                    y1={geom.topPad + 5}
                    x2={rx}
                    y2={geom.topPad + geom.knobH + 1}
                    stroke="rgba(255, 240, 225, 0.14)"
                    strokeWidth="1.2"
                  />
                );
              })}
              <ellipse
                cx={geom.canCenterX}
                cy={geom.topPad + 2}
                rx={geom.canW * 0.24}
                ry={geom.compact ? 4 : 5}
                fill="#2F2623"
                stroke="rgba(255, 224, 198, 0.2)"
                strokeWidth="0.8"
              />
            </g>

            {/* Bottom end-cap */}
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
              stroke="rgba(255, 224, 198, 0.16)"
              strokeWidth="0.9"
            />

            {/* Main upright cylindrical canister body (warm burnt orange + ivory notes band) */}
            <g clipPath={`url(#${canClipId})`}>
              <rect
                x={geom.canLeftX}
                y={geom.canBodyTop}
                width={geom.canW}
                height={geom.canH}
                fill={`url(#${labelGradId})`}
              />

              {/* Subtle paper grain texture across canister wrap */}
              <rect
                x={geom.canLeftX}
                y={geom.canBodyTop}
                width={geom.canW}
                height={geom.canH}
                fill="transparent"
                filter={`url(#${stripGrainId})`}
                opacity="0.55"
              />

              {/* Crisp warm-ivory vertical "Notes:" stripe on right edge matching reference photo */}
              <rect
                x={geom.canRightX - geom.canW * 0.18}
                y={geom.canBodyTop}
                width={geom.canW * 0.18}
                height={geom.canH}
                fill={`url(#${noteGradId})`}
              />

              {/* Vertical rule line separating left column */}
              <line
                x1={geom.canLeftX + geom.canW * 0.2}
                y1={geom.canBodyTop + 14}
                x2={geom.canLeftX + geom.canW * 0.2}
                y2={geom.canBodyBottom - 14}
                stroke="rgba(36, 27, 24, 0.38)"
                strokeWidth="1"
              />

              {/* Scaled vertical typography rotated -90° just like the reference canister */}
              <g
                transform={`translate(${geom.canCenterX}, ${geom.canBodyTop + geom.canH / 2}) scale(${(geom.canW / geom.maxCanW).toFixed(3)}, 1) rotate(-90)`}
                fill="#241B18"
                className="froll-can-label"
              >
                <text
                  x="0"
                  y={-geom.maxCanW * 0.36}
                  textAnchor="middle"
                  fontSize={geom.compact ? 8 : 10}
                  fontWeight="600"
                  letterSpacing="0.06em"
                  opacity="0.82"
                >
                  {geom.pClamped < 0.05 ? '□ 35MM ARCHIVE' : '■ 35MM ARCHIVE'}
                </text>

                <text
                  x={geom.compact ? 26 : 42}
                  y={-geom.maxCanW * 0.17}
                  textAnchor="middle"
                  fontSize={geom.compact ? 9 : 11.5}
                  fontWeight="700"
                  letterSpacing="0.04em"
                >
                  No. of exposures
                </text>
                <text
                  x={geom.compact ? 26 : 42}
                  y={-geom.maxCanW * 0.05}
                  textAnchor="middle"
                  fontSize={geom.compact ? 8.5 : 10.5}
                  fontWeight="600"
                >
                  {`${geom.frames[0]?.exposedRatio > 0.35 ? '■' : '□'} 01   ${geom.frames[1]?.exposedRatio > 0.35 ? '■' : '□'} 02   ${geom.frames[2]?.exposedRatio > 0.35 ? '■' : '□'} 03`}
                </text>

                <text
                  x={geom.compact ? -18 : -26}
                  y={geom.maxCanW * 0.08}
                  textAnchor="middle"
                  fontSize={geom.compact ? 8.5 : 11}
                  fontWeight="700"
                  letterSpacing="0.04em"
                >
                  Type of roll
                </text>
                <text
                  x={geom.compact ? -18 : -26}
                  y={geom.maxCanW * 0.2}
                  textAnchor="middle"
                  fontSize={geom.compact ? 8 : 10}
                  fontWeight="600"
                  opacity="0.85"
                >
                  REEL 001 · PORTFOLIO
                </text>

                <text
                  x={-geom.canH * 0.34}
                  y={geom.maxCanW * 0.42}
                  textAnchor="start"
                  fontSize={geom.compact ? 7.5 : 9.5}
                  fontWeight="600"
                  fill="#5C5049"
                >
                  Notes: AG
                </text>
              </g>
            </g>

            {/* Top molded end-cap with crisp specular lip */}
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
              stroke="rgba(255, 224, 198, 0.24)"
              strokeWidth="0.9"
            />
            <ellipse
              cx={geom.canCenterX}
              cy={geom.canBodyTop + 1}
              rx={(geom.canW + 6) / 2}
              ry={geom.compact ? 5 : 7}
              fill="none"
              stroke="rgba(255, 240, 224, 0.2)"
              strokeWidth="1"
            />

            {/* Subtle top-rim progress dot showing remaining roll thickness */}
            <text
              x={geom.canCenterX}
              y={geom.canBodyBottom + geom.capH + (geom.compact ? 18 : 22)}
              textAnchor="middle"
              className="froll-spool-stamp"
              fill="rgba(36, 27, 24, 0.56)"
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

        {/* Massive Straight Rectangular Project Frames clipped strictly to canister exit slit & viewport right edge */}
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
                  left: `${frame.leftX.toFixed(1)}px`,
                  top: `${frame.topY.toFixed(1)}px`,
                  opacity: frame.exposedRatio > 0.04 ? 1 : 0,
                  transform: 'none',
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
