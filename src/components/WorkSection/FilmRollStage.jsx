import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ChevronDown, ChevronUp, MoveVertical, RotateCcw } from 'lucide-react';
import { FilmRollFrameCard } from './FilmRollFrameCard';

// Milestone stops along winding progress p ∈ [0, 1]
const MILESTONES = [
  { id: 'wound', label: 'Roll', p: 0 },
  { id: 'f1', label: '01', p: 0.36 },
  { id: 'f2', label: '02', p: 0.68 },
  { id: 'f3', label: '03', p: 1 },
];

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

function cubicPoint(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

function cubicTangent(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const dx =
    3 * mt * mt * (p1.x - p0.x) +
    6 * mt * t * (p2.x - p1.x) +
    3 * t * t * (p3.x - p2.x);
  const dy =
    3 * mt * mt * (p1.y - p0.y) +
    6 * mt * t * (p2.y - p1.y) +
    3 * t * t * (p3.y - p2.y);
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len, angle: Math.atan2(dy, dx) };
}

/**
 * Generates an Archimedean spiral SVG path that physically loses turns
 * as the film unwinds from the large upright circular spool.
 */
function buildSpiralPath(cx, cy, rInner, rOuter, extraAngleRad) {
  const layerPitch = 8.4;
  const turns = Math.max(1.2, (rOuter - rInner) / layerPitch);
  const steps = Math.max(84, Math.round(turns * 36));
  let d = '';

  for (let i = 0; i <= steps; i += 1) {
    const f = i / steps;
    const angle = f * turns * Math.PI * 2 + extraAngleRad;
    const r = rInner + f * (rOuter - rInner);
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    d += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

/**
 * Builds an upright flexible 35mm ribbon with subtle 3D perspective flare:
 * tucked cleanly inside the shrinking circular spool at the top, widening
 * smoothly to full cinematic frame width as it unrolls downward.
 */
function buildUprightRibbon(p0, p1, p2, p3, startHalfW, endHalfW, flareDist, samples = 60) {
  const pts = [];
  const leftPts = [];
  const rightPts = [];
  let cumLen = 0;

  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const pt = cubicPoint(p0, p1, p2, p3, t);
    const tan = cubicTangent(p0, p1, p2, p3, t);
    // For downward tangent (0, 1), normal (-ty, tx) points left (-1, 0)
    const nx = -tan.y;
    const ny = tan.x;

    if (i > 0) {
      cumLen += Math.hypot(pt.x - pts[i - 1].x, pt.y - pts[i - 1].y);
    }
    pts.push({ x: pt.x, y: pt.y, nx, ny, tx: tan.x, ty: tan.y, angle: tan.angle, dist: cumLen, t });
  }

  const totalLen = cumLen || 1;
  const tongueCut = Math.min(72, totalLen * 0.42);

  const halfWidthAt = (d) => {
    const flare = smoothstep(0, flareDist, d);
    let hw = startHalfW + (endHalfW - startHalfW) * flare;
    const fromTip = totalLen - d;
    if (fromTip < tongueCut && tongueCut > 12) {
      const u = 1 - fromTip / tongueCut;
      hw *= 1 - u * 0.24;
    }
    return hw;
  };

  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    const hw = halfWidthAt(p.dist);
    // Classic slightly asymmetric 35mm leader tongue trim at bottom tip
    const fromTip = totalLen - p.dist;
    let lhw = hw;
    let rhw = hw;
    if (fromTip < tongueCut && tongueCut > 12) {
      const u = 1 - fromTip / tongueCut;
      lhw = halfWidthAt(p.dist) * (1 + u * 0.04);
      rhw = halfWidthAt(p.dist) * (1 - u * 0.22);
    }
    leftPts.push({ x: p.x + p.nx * lhw, y: p.y + p.ny * lhw });
    rightPts.push({ x: p.x - p.nx * rhw, y: p.y - p.ny * rhw });
  }

  let bodyPath = `M ${leftPts[0].x.toFixed(1)} ${leftPts[0].y.toFixed(1)}`;
  for (let i = 1; i < leftPts.length; i += 1) {
    bodyPath += ` L ${leftPts[i].x.toFixed(1)} ${leftPts[i].y.toFixed(1)}`;
  }
  for (let i = rightPts.length - 1; i >= 0; i -= 1) {
    bodyPath += ` L ${rightPts[i].x.toFixed(1)} ${rightPts[i].y.toFixed(1)}`;
  }
  bodyPath += ' Z';

  let centerPath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i += 1) {
    centerPath += ` L ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
  }

  const sampleAtDist = (dist) => {
    const target = clamp(dist, 0, totalLen);
    let idx = 0;
    while (idx < pts.length - 2 && pts[idx + 1].dist < target) {
      idx += 1;
    }
    const a = pts[idx];
    const b = pts[idx + 1] ?? a;
    const span = b.dist - a.dist || 1;
    const f = clamp((target - a.dist) / span, 0, 1);
    const d = a.dist + (b.dist - a.dist) * f;
    return {
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      nx: a.nx + (b.nx - a.nx) * f,
      ny: a.ny + (b.ny - a.ny) * f,
      tx: a.tx + (b.tx - a.tx) * f,
      ty: a.ty + (b.ty - a.ty) * f,
      angle: a.angle + (b.angle - a.angle) * f,
      halfW: halfWidthAt(d),
    };
  };

  return { bodyPath, centerPath, totalLen, sampleAtDist, tip: pts[pts.length - 1] };
}

/**
 * Generates perforated 35mm sprocket holes running along BOTH the left and right
 * flared edges of the upright unwinding film ribbon.
 */
function buildUprightSprockets(ribbon, spacing, inset, holeW, holeH, offsetFromSpool) {
  const holes = [];
  const start = Math.max(10, offsetFromSpool % spacing);

  for (let d = start; d < ribbon.totalLen - 26; d += spacing) {
    const s = ribbon.sampleAtDist(d);
    const deg = (s.angle * 180) / Math.PI - 90;
    const railOffset = Math.max(8, s.halfW - inset);
    const fromTip = ribbon.totalLen - d;
    holes.push({
      key: `l-${d.toFixed(0)}`,
      x: s.x + s.nx * railOffset,
      y: s.y + s.ny * railOffset,
      deg,
      w: holeW,
      h: holeH,
    });
    if (fromTip > 46) {
      holes.push({
        key: `r-${d.toFixed(0)}`,
        x: s.x - s.nx * railOffset,
        y: s.y - s.ny * railOffset,
        deg,
        w: holeW,
        h: holeH,
      });
    }
  }
  return holes;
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
  const svgWrapRef = useRef(null);

  const [stageWidth, setStageWidth] = useState(1200);
  const [winding, setWinding] = useState(0); // 0 = tightly wound, 1 = fully unwound
  const [isDragging, setIsDragging] = useState(false);

  const windingRef = useRef(0);
  const targetRef = useRef(0);
  const tweenRef = useRef(null);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startP: 0,
    lastX: 0,
    lastY: 0,
    lastT: 0,
    vel: 0,
  });
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;

  const isMobile = stageWidth < 720;
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Measure available stage width cleanly for 1:1 SVG & card coordinates
  useEffect(() => {
    const el = svgWrapRef.current;
    if (!el) return undefined;

    const update = () => {
      const w = Math.max(320, Math.round(el.clientWidth));
      setStageWidth((prev) => (prev === w ? prev : w));
    };
    update();

    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const syncActiveIndex = useCallback(
    (p) => {
      let nextIdx = 0;
      if (p >= 0.82) nextIdx = 2;
      else if (p >= 0.5) nextIdx = 1;
      else nextIdx = 0;
      if (nextIdx !== activeIndexRef.current) {
        activeIndexRef.current = nextIdx;
        onActiveIndexChange(nextIdx);
      }
    },
    [onActiveIndexChange],
  );

  const animateTo = useCallback(
    (nextP, duration = 0.88, ease = 'power3.out') => {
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
          const stop = MILESTONES[clamp(frameIdx + 1, 1, 3)];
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

  // Subtle initial breathing unwind cue on first entrance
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
            p: 0.055,
            duration: 0.68,
            ease: 'power2.out',
            onUpdate: () => {
              windingRef.current = proxy.p;
              setWinding(proxy.p);
            },
            onComplete: () => {
              gsap.to(proxy, {
                p: 0.015,
                duration: 0.52,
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

  // Pointer drag interaction (supports downward OR rightward drag on desktop)
  const beginDrag = (e, pointerMode = 'any') => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest?.('button.froll-card.is-selectable')) return;

    tweenRef.current?.kill();
    e.currentTarget.setPointerCapture?.(e.pointerId);

    dragRef.current = {
      active: true,
      mode: pointerMode,
      startX: e.clientX,
      startY: e.clientY,
      startP: windingRef.current,
      lastX: e.clientX,
      lastY: e.clientY,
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
    const dy = e.clientY - d.startY;
    const useY = d.mode === 'vertical' || (d.mode === 'any' && Math.abs(dy) >= Math.abs(dx));
    const delta = useY ? dy : dx;
    const step = useY ? e.clientY - d.lastY : e.clientX - d.lastX;

    const spanPx = isMobile ? 420 : 540;
    const rawP = d.startP + delta / spanPx;

    let resisted = rawP;
    if (rawP < 0) {
      resisted = rawP * 0.14;
    } else if (rawP > 1) {
      resisted = 1 + (rawP - 1) * 0.14;
    }

    const velP = step / spanPx / (dt / 1000);
    d.vel = d.vel * 0.45 + velP * 0.55;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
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

    const momentum = clamp(d.vel * 0.22, -0.24, 0.24);
    animateTo(clamp(cur + momentum, 0, 1), 0.72, 'power3.out');
  };

  const stepMilestone = (dir) => {
    const cur = clamp(windingRef.current, 0, 1);
    if (dir > 0) {
      const next = MILESTONES.find((m) => m.p > cur + 0.05) ?? MILESTONES[MILESTONES.length - 1];
      animateTo(next.p, 0.9, 'power3.out');
    } else {
      const prev =
        [...MILESTONES].reverse().find((m) => m.p < cur - 0.05) ?? MILESTONES[0];
      animateTo(prev.p, 0.9, 'power3.out');
    }
  };

  const handleKeyDown = (e) => {
    if (isExpanded) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      stepMilestone(1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      stepMilestone(-1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (e.target === e.currentTarget) {
        e.preventDefault();
        if (windingRef.current >= 0.24) {
          onExpandFrame(projects[activeIndex], activeIndex);
        } else {
          stepMilestone(1);
        }
      }
    }
  };

  const pClamped = clamp(winding, 0, 1);
  const pOvershoot = winding;

  // Live Upright Circular Film Roll Geometry (responsive on desktop, tablet, and phone)
  const geom = useMemo(() => {
    const W = stageWidth;
    const compact = W < 720;

    // HUGE circular spool up top that shrinks visibly as you unwind
    const rMax = compact ? clamp(W * 0.36, 128, 168) : clamp(W * 0.19, 192, 232);
    const rMin = compact ? rMax * 0.68 : rMax * 0.64;
    const rCore = compact ? rMax * 0.33 : rMax * 0.31;
    const rCoil = Math.sqrt(rMax * rMax - pClamped * (rMax * rMax - rMin * rMin));

    const cx = W / 2;
    const cy = Math.round(rMax + 20);
    const spoolDeg = pOvershoot * 760;

    // HUGE wide rectangular project frames centered inside the upright 35mm strip
    const railPad = compact ? 32 : 58; // left & right perforated sprocket rails
    const cardW = compact ? clamp(W - railPad * 2 - 12, 248, 420) : clamp(W * 0.56, 480, 650);
    const cardH = compact ? Math.round(cardW * 0.72) : Math.round(cardW * 0.54);
    const stripW = cardW + railPad * 2;
    const endHalfW = stripW / 2;
    const startHalfW = Math.min(endHalfW, rCoil * 0.86);

    const frameGap = compact ? 22 : 34;
    const tonguePad = compact ? 64 : 84;
    const tailPad = compact ? 32 : 48;

    const frameSpans = projects.map((_, idx) => {
      const start = tonguePad + idx * (cardH + frameGap);
      return { start, end: start + cardH };
    });

    const minExposed = compact ? 72 : 94;
    const maxExposed = frameSpans[frameSpans.length - 1].end + tailPad;
    const visibleExposed =
      minExposed + pClamped * (maxExposed - minExposed) + (pOvershoot - pClamped) * 70;

    // Smooth vertical exit lip + perspective flare widening from spool to full frame width
    const lipY = cy + rCoil * 0.58;
    const p0 = { x: cx, y: cy + rCoil * 0.08 };
    const lipOffset = lipY - p0.y;
    const totalSpan = lipOffset + visibleExposed;
    const flareDist = lipOffset + (compact ? 95 : 155);

    // Subtle organic flexible S-curve sway as film hangs down from the spool
    const sway = (compact ? 10 : 22) * (0.25 + Math.sin(pClamped * Math.PI) * 0.75);
    const p1 = { x: cx + sway, y: p0.y + totalSpan * 0.34 };
    const p2 = { x: cx - sway * 1.15, y: p0.y + totalSpan * 0.68 };
    const p3 = { x: cx + sway * 0.2, y: p0.y + totalSpan };

    const ribbon = buildUprightRibbon(p0, p1, p2, p3, startHalfW, endHalfW, flareDist, 64);
    const sprocketSpacing = compact ? 28 : 34;
    const sprocketInset = compact ? 15 : 22;
    const holeW = compact ? 11 : 16;
    const holeH = compact ? 15 : 21;
    const sprockets = buildUprightSprockets(
      ribbon,
      sprocketSpacing,
      sprocketInset,
      holeW,
      holeH,
      visibleExposed,
    );
    const spiralPath = buildSpiralPath(cx, cy, rCore + 5, rCoil - 3, (spoolDeg * Math.PI) / 180);

    // Position the 3 massive frames straight along the live curved spine
    const frames = projects.map((project, idx) => {
      const span = frameSpans[idx];
      const centerS = (span.start + span.end) / 2;
      const distFromLip = visibleExposed - centerS;
      const exposedRatio = clamp((visibleExposed - span.start) / (span.end - span.start), 0, 1);
      const sSample = ribbon.sampleAtDist(clamp(lipOffset + distFromLip, 0, ribbon.totalLen));
      const cardDeg = (sSample.angle * 180) / Math.PI - 90;
      return {
        project,
        idx,
        x: sSample.x,
        y: sSample.y,
        deg: cardDeg,
        exposedRatio,
        isVisible: visibleExposed > span.start - 10,
        isSelectable: exposedRatio >= 0.56,
        width: cardW,
        height: cardH,
      };
    });

    // Dynamic canvas height grows organically as the film unwinds (zero dead space when wound!)
    const H = Math.ceil(Math.max(cy + rCoil + 34, lipY + visibleExposed + 34));

    return {
      W,
      H,
      cx,
      cy,
      rCore,
      rCoil,
      spoolDeg,
      ribbon,
      sprockets,
      spiralPath,
      frames,
      endHalfW,
      lipY,
      exposedLen: visibleExposed,
      compact,
      railPad,
      cardW,
      cardH,
    };
  }, [pClamped, pOvershoot, projects, stageWidth]);

  const clipPathId = `froll-strip-clip-${uid}`;
  const grainId = `froll-grain-${uid}`;
  const metalGradId = `froll-metal-${uid}`;
  const coilGradId = `froll-coil-${uid}`;
  const lipShadowId = `froll-lip-${uid}`;

  const woundPct = Math.round((1 - pClamped) * 100);
  const exposedPct = Math.round(pClamped * 100);
  const activeProject = projects[activeIndex] ?? projects[0];
  const exposedCount = geom.frames.filter((f) => f.isSelectable).length;

  return (
    <div
      ref={stageRef}
      className={`froll-stage ${isExpanded ? 'is-receded' : ''} ${isDragging ? 'is-dragging' : ''} ${isMobile ? 'is-mobile' : ''}`}
      tabIndex={0}
      role="region"
      aria-roledescription="interactive upright circular film roll"
      aria-label="Upright circular 35mm film roll. Drag downward or use arrow buttons to unwind and expose project frames."
      onKeyDown={handleKeyDown}
    >
      {/* Minimal Sticky-Friendly Top Winding Control Bar right above/beside the roll */}
      <div className="froll-controls">
        <div className="froll-controls__left">
          <div className="froll-controls__btns">
            <button
              type="button"
              className="froll-ctrl-btn"
              onClick={() => stepMilestone(-1)}
              disabled={pClamped <= 0.02}
              aria-label="Rewind film roll"
              title="Rewind"
            >
              <ChevronUp size={18} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="froll-ctrl-btn"
              onClick={() => stepMilestone(1)}
              disabled={pClamped >= 0.98}
              aria-label="Unwind film roll"
              title="Unwind"
            >
              <ChevronDown size={18} strokeWidth={2} />
            </button>
            {pClamped > 0.08 && (
              <button
                type="button"
                className="froll-ctrl-btn is-reset"
                onClick={() => animateTo(0, 0.92, 'power3.inOut')}
                aria-label="Rewind completely"
                title="Rewind roll"
              >
                <RotateCcw size={15} strokeWidth={1.9} />
              </button>
            )}
          </div>

          <div className="froll-status" aria-live="polite">
            <span className="froll-status__main">
              {exposedPct === 0 ? 'WOUND' : `${exposedPct}% UNWOUND`}
            </span>
            <span className="froll-status__sub">
              {exposedCount === 0
                ? 'Drag spool down to reveal frames'
                : `${exposedCount}/0${projects.length} exposed · ${activeProject.title}`}
            </span>
          </div>
        </div>

        <div className="froll-controls__rail">
          <div className="froll-progress-track">
            <span
              className="froll-progress-fill"
              style={{ transform: `scaleX(${Math.max(0.03, pClamped)})` }}
            />
          </div>
          <div className="froll-stops">
            {MILESTONES.map((stop) => {
              const isNear = Math.abs(pClamped - stop.p) < 0.14;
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

      {/* Giant Upright Circular Roll + Dynamically Growing Unwinding Ribbon */}
      <div
        ref={svgWrapRef}
        className="froll-canvas"
        style={{ height: `${geom.H}px` }}
        onPointerDown={(e) => beginDrag(e, isMobile ? 'vertical' : 'any')}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <svg
          className="froll-svg"
          width={geom.W}
          height={geom.H}
          viewBox={`0 0 ${geom.W} ${geom.H}`}
          aria-hidden="true"
        >
          <defs>
            <filter id={grainId} x="0%" y="0%" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.9"
                numOctaves="2"
                stitchTiles="stitch"
                result="noise"
              />
              <feColorMatrix type="saturate" values="0" in="noise" result="gray" />
              <feComponentTransfer in="gray" result="soft">
                <feFuncA type="linear" slope="0.065" />
              </feComponentTransfer>
              <feBlend in="SourceGraphic" in2="soft" mode="overlay" />
            </filter>

            <radialGradient id={metalGradId} cx="38%" cy="34%" r="70%">
              <stop offset="0%" stopColor="#4A3D37" />
              <stop offset="56%" stopColor="#261F1C" />
              <stop offset="100%" stopColor="#14100E" />
            </radialGradient>

            <radialGradient id={coilGradId} cx="46%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#181311" />
              <stop offset="56%" stopColor="#241D1A" />
              <stop offset="86%" stopColor="#2F2420" />
              <stop offset="100%" stopColor="#14100E" />
            </radialGradient>

            <linearGradient id={lipShadowId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(0,0,0,0.72)" />
              <stop offset="40%" stopColor="rgba(0,0,0,0.22)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </linearGradient>

            <clipPath id={clipPathId}>
              <path d={geom.ribbon.bodyPath} />
            </clipPath>
          </defs>

          {/* 1. Grounded Cast Shadow under Giant Upright Spool */}
          <ellipse
            cx={geom.cx + 12}
            cy={geom.cy + geom.rCoil * 0.94}
            rx={geom.rCoil * 0.92}
            ry={24}
            fill="rgba(36, 27, 24, 0.18)"
            filter="blur(12px)"
          />

          {/* 2. Soft Curved Cast Shadow under the Unwinding Film Strip */}
          <path
            d={geom.ribbon.bodyPath}
            transform="translate(12, 16)"
            fill="rgba(36, 27, 24, 0.18)"
            filter="blur(11px)"
          />

          {/* 3. Wide Continuous Upright 35mm Film Ribbon */}
          <g className="froll-ribbon">
            <path
              d={geom.ribbon.bodyPath}
              fill="#211B19"
              stroke="rgba(255, 224, 198, 0.18)"
              strokeWidth="1.2"
              filter={`url(#${grainId})`}
            />

            <g clipPath={`url(#${clipPathId})`}>
              {/* Soft celluloid highlight down the flexible strip */}
              <path
                d={geom.ribbon.centerPath}
                fill="none"
                stroke="rgba(243, 197, 168, 0.065)"
                strokeWidth={geom.endHalfW * 0.72}
                transform="translate(-44, 0)"
              />

              {/* Curved curl shadow right where the film peels downward off the spool */}
              <rect
                x={geom.cx - geom.endHalfW - 10}
                y={geom.lipY - 8}
                width={geom.endHalfW * 2 + 20}
                height={108}
                fill={`url(#${lipShadowId})`}
              />

              {/* Classic trimmed leader tip marking */}
              {geom.exposedLen > 56 && (
                <g
                  transform={`translate(${geom.ribbon.tip.x}, ${geom.ribbon.tip.y - 26})`}
                >
                  <line
                    x1={-geom.endHalfW * 0.36}
                    y1="-16"
                    x2={geom.endHalfW * 0.36}
                    y2="-16"
                    stroke="rgba(232, 117, 36, 0.58)"
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill="rgba(247, 241, 235, 0.68)"
                    className="froll-leader-text"
                  >
                    {pClamped < 0.14 ? 'PULL DOWN ▾' : 'END OF LEADER · 00A'}
                  </text>
                </g>
              )}
            </g>

            {/* Die-cut 35mm sprocket holes running along BOTH left and right curved edges */}
            {geom.sprockets.map((hole) => (
              <rect
                key={hole.key}
                x={-hole.w / 2}
                y={-hole.h / 2}
                width={hole.w}
                height={hole.h}
                rx="2.6"
                fill="#F5EDE4"
                stroke="rgba(36, 27, 24, 0.34)"
                strokeWidth="0.7"
                transform={`translate(${hole.x.toFixed(1)}, ${hole.y.toFixed(1)}) rotate(${hole.deg.toFixed(1)})`}
              />
            ))}
          </g>

          {/* 4. Giant Central Upright Circular Film Roll & Shrinking Spiral Layers */}
          <g className="froll-spool">
            <circle
              cx={geom.cx}
              cy={geom.cy}
              r={geom.rCoil}
              fill={`url(#${coilGradId})`}
              stroke="rgba(255, 224, 198, 0.18)"
              strokeWidth="1.6"
            />

            <circle
              cx={geom.cx}
              cy={geom.cy}
              r={geom.rCoil - 2}
              fill="none"
              stroke="rgba(232, 117, 36, 0.44)"
              strokeWidth="1.4"
              strokeDasharray="22 32"
              transform={`rotate(${geom.spoolDeg.toFixed(1)} ${geom.cx} ${geom.cy})`}
            />

            <path
              d={geom.spiralPath}
              fill="none"
              stroke="rgba(247, 241, 235, 0.15)"
              strokeWidth="1.35"
              strokeLinecap="round"
            />

            <path
              d={geom.spiralPath}
              fill="none"
              stroke="rgba(232, 117, 36, 0.2)"
              strokeWidth="0.8"
              strokeDasharray="26 48"
              strokeLinecap="round"
            />

            <g transform={`translate(${geom.cx}, ${geom.cy}) rotate(${geom.spoolDeg.toFixed(1)})`}>
              <circle
                r={geom.rCore}
                fill={`url(#${metalGradId})`}
                stroke="rgba(255, 224, 198, 0.26)"
                strokeWidth="1.6"
              />
              <circle
                r={geom.rCore * 0.86}
                fill="none"
                stroke="#E87524"
                strokeWidth="1.8"
                strokeDasharray="6 12"
                opacity="0.78"
              />
              {Array.from({ length: 6 }).map((_, i) => {
                const a = i * 60;
                const rOut = geom.rCore * 0.72;
                const rIn = geom.rCore * 0.36;
                return (
                  <path
                    key={i}
                    d={`M ${(rIn * Math.cos(-0.28)).toFixed(1)} ${(rIn * Math.sin(-0.28)).toFixed(1)}
                        L ${(rOut * Math.cos(-0.34)).toFixed(1)} ${(rOut * Math.sin(-0.34)).toFixed(1)}
                        A ${rOut.toFixed(1)} ${rOut.toFixed(1)} 0 0 1 ${(rOut * Math.cos(0.34)).toFixed(1)} ${(rOut * Math.sin(0.34)).toFixed(1)}
                        L ${(rIn * Math.cos(0.28)).toFixed(1)} ${(rIn * Math.sin(0.28)).toFixed(1)}
                        A ${rIn.toFixed(1)} ${rIn.toFixed(1)} 0 0 0 ${(rIn * Math.cos(-0.28)).toFixed(1)} ${(rIn * Math.sin(-0.28)).toFixed(1)} Z`}
                    fill="#F3E9DE"
                    opacity="0.93"
                    stroke="rgba(36, 27, 24, 0.42)"
                    strokeWidth="1"
                    transform={`rotate(${a})`}
                  />
                );
              })}
              <circle
                r={geom.rCore * 0.28}
                fill="#1C1614"
                stroke="rgba(255, 224, 198, 0.24)"
                strokeWidth="1.2"
              />
              <circle r={geom.rCore * 0.14} fill="#F5EDE4" />
              <rect
                x={-geom.rCore * 0.04}
                y={-geom.rCore * 0.22}
                width={geom.rCore * 0.08}
                height={geom.rCore * 0.14}
                fill="#E87524"
                rx="1"
              />
            </g>

            <text
              x={geom.cx}
              y={geom.cy - geom.rCore - 14}
              textAnchor="middle"
              className="froll-spool-stamp"
              fill="rgba(255, 138, 61, 0.92)"
            >
              35MM · {woundPct}% WOUND
            </text>
          </g>
        </svg>

        {/* Massive Rectangular Project Frames emerging physically from under the spool lip */}
        <div
          className="froll-frames-layer"
          style={{
            clipPath: `inset(${Math.max(0, Math.round(geom.lipY - 4))}px 0 0 0)`,
          }}
        >
          {geom.frames.map((frame) => {
            if (!frame.isVisible) return null;
            const curlFactor = clamp((1 - frame.exposedRatio) * 1.15, 0, 1);
            const curlTransform = `translate(-50%, -50%) rotate(${frame.deg.toFixed(2)}deg) perspective(1100px) rotateX(${(curlFactor * 22).toFixed(1)}deg)`;
            return (
              <div
                key={frame.project.id}
                className={`froll-frame-anchor ${frame.isSelectable ? 'is-exposed' : ''}`}
                style={{
                  left: `${frame.x.toFixed(1)}px`,
                  top: `${frame.y.toFixed(1)}px`,
                  opacity: clamp(frame.exposedRatio * 1.45, 0, 1),
                  transform: curlTransform,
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

        {/* Dedicated grab target over the circular spool so touch dragging spins cleanly without hijacking page scroll */}
        <div
          className="froll-spool-handle"
          style={{
            left: `${(geom.cx - geom.rCoil).toFixed(1)}px`,
            top: `${(geom.cy - geom.rCoil).toFixed(1)}px`,
            width: `${(geom.rCoil * 2).toFixed(1)}px`,
            height: `${(geom.rCoil * 2).toFixed(1)}px`,
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            beginDrag(e, isMobile ? 'vertical' : 'any');
          }}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-hidden="true"
        />

        {/* Quick pull button right beneath leader tongue while tightly wound */}
        {pClamped < 0.14 && (
          <button
            type="button"
            className="froll-prompt is-visible"
            style={{ top: `${Math.round(geom.lipY + geom.exposedLen + 8)}px` }}
            onClick={() => stepMilestone(1)}
          >
            <MoveVertical size={13} strokeWidth={2.2} />
            <span>Unwind reel</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default FilmRollStage;
