import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { playEnlargerShutter, playRelayTripClick } from '../AboutTransition/filmRollAudio';
import { ENLARGER_EASEL_IMAGE_SRC, ENLARGER_FILTERS } from './roomPropsData';

// Geodesic icosahedron projected directly as dark silver-gelatin ink onto the fiber paper
const PHI = (1 + Math.sqrt(5)) / 2;
const RAW_VERTS = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(([x, y, z]) => {
  const len = Math.hypot(x, y, z);
  return [x / len, y / len, z / len];
});

const ICO_EDGES = [];
for (let i = 0; i < RAW_VERTS.length; i += 1) {
  for (let j = i + 1; j < RAW_VERTS.length; j += 1) {
    const dx = RAW_VERTS[i][0] - RAW_VERTS[j][0];
    const dy = RAW_VERTS[i][1] - RAW_VERTS[j][1];
    const dz = RAW_VERTS[i][2] - RAW_VERTS[j][2];
    if (Math.hypot(dx, dy, dz) < 1.15) {
      ICO_EDGES.push([i, j]);
    }
  }
}

// Deterministic vector points scattered across the easel paper for semantic-search study
const VECTOR_POINTS = Array.from({ length: 24 }, (_, idx) => {
  const h1 = Math.sin(idx * 127.1 + 31.7) * 43758.5453;
  const h2 = Math.sin(idx * 269.5 + 18.3) * 43758.5453;
  return {
    x: 0.1 + (h1 - Math.floor(h1)) * 0.8,
    y: 0.14 + (h2 - Math.floor(h2)) * 0.72,
  };
});

/**
 * 01 · Ink-on-paper rotating 3D optical prism canvas directly inside the easel blades.
 */
function InkPrismStudy({ pointerRef, reducedMotion }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let angle = 0.7;
    let lastTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(180, Math.round(rect.width * dpr));
      canvas.height = Math.max(120, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!reducedMotion) {
        angle += dt * 0.36;
      }

      const w = canvas.getBoundingClientRect().width || 360;
      const h = canvas.getBoundingClientRect().height || 180;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const scale = Math.min(w, h) * 0.36;

      const px = pointerRef.current?.x ?? 0;
      const py = pointerRef.current?.y ?? 0;
      const ry = angle + px * 1.15;
      const rx = 0.36 + py * 0.85;
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);

      ctx.clearRect(0, 0, w, h);

      // Subtle optical grain-focuser crosshair etched on the photographic print
      ctx.strokeStyle = 'rgba(28, 22, 18, 0.24)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 1.16, 0, Math.PI * 2);
      ctx.moveTo(cx - scale * 1.45, cy);
      ctx.lineTo(cx + scale * 1.45, cy);
      ctx.moveTo(cx, cy - scale * 1.24);
      ctx.lineTo(cx, cy + scale * 1.24);
      ctx.stroke();

      const proj = (f) =>
        RAW_VERTS.map(([vx, vy, vz]) => {
          const x1 = vx * f * cosY - vz * f * sinY;
          const z1 = vx * f * sinY + vz * f * cosY;
          const y1 = vy * f * cosX - z1 * f * sinX;
          const z2 = vy * f * sinX + z1 * f * cosX;
          const d = 3.2 / (3.2 - z2);
          return { x: cx + x1 * scale * d, y: cy + y1 * scale * d, z: z2 };
        });

      const outer = proj(1.0);
      const inner = proj(0.48);

      ICO_EDGES.forEach(([a, b]) => {
        const pa = outer[a];
        const pb = outer[b];
        const depth = ((pa.z + pb.z) * 0.5 + 1) * 0.5;
        ctx.strokeStyle = `rgba(18, 15, 13, ${(0.24 + depth * 0.62).toFixed(3)})`;
        ctx.lineWidth = depth > 0.55 ? 1.5 : 0.9;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      });

      ICO_EDGES.forEach(([a, b]) => {
        const pa = inner[a];
        const pb = inner[b];
        ctx.strokeStyle = 'rgba(28, 78, 108, 0.52)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      });

      outer.forEach((pt) => {
        ctx.fillStyle = pt.z > 0 ? '#14110f' : 'rgba(28, 22, 18, 0.36)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.z > 0 ? 2.4 : 1.4, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [pointerRef, reducedMotion]);

  return <canvas ref={canvasRef} className="easel-print__canvas" aria-hidden="true" />;
}

/**
 * 03 · Ink-on-paper semantic vector field responding to pointer proximity.
 */
function InkVectorStudy({ pointerRef, reducedMotion }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(180, Math.round(rect.width * dpr));
      canvas.height = Math.max(120, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      const w = canvas.getBoundingClientRect().width || 360;
      const h = canvas.getBoundingClientRect().height || 180;
      const qx = ((pointerRef.current?.x ?? 0) * 0.5 + 0.5) * w;
      const qy = ((pointerRef.current?.y ?? 0) * 0.5 + 0.5) * h;

      ctx.clearRect(0, 0, w, h);

      // Quiet baseline coordinate axes
      ctx.strokeStyle = 'rgba(28, 22, 18, 0.18)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(w * 0.08, h * 0.5);
      ctx.lineTo(w * 0.92, h * 0.5);
      ctx.moveTo(w * 0.5, h * 0.1);
      ctx.lineTo(w * 0.5, h * 0.9);
      ctx.stroke();

      // Nearest vector neighbors linked to the movable optical probe
      const radius = Math.min(w, h) * 0.58;
      const ranked = VECTOR_POINTS.map((pt) => {
        const px = pt.x * w;
        const py = pt.y * h;
        const dist = Math.hypot(px - qx, py - qy);
        return { px, py, dist };
      }).sort((a, b) => a.dist - b.dist);

      ranked.slice(0, 5).forEach((item, idx) => {
        const strength = Math.max(0.18, 1 - item.dist / (radius * 1.4));
        ctx.strokeStyle = `rgba(52, 26, 98, ${(0.28 + strength * 0.56).toFixed(3)})`;
        ctx.lineWidth = idx === 0 ? 1.5 : 1;
        ctx.setLineDash(idx > 2 ? [3, 3] : []);
        ctx.beginPath();
        ctx.moveTo(qx, qy);
        ctx.lineTo(item.px, item.py);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      ranked.forEach((item, idx) => {
        const isHit = idx < 5;
        ctx.fillStyle = isHit ? '#2d1a5e' : 'rgba(28, 22, 18, 0.42)';
        ctx.beginPath();
        ctx.arc(item.px, item.py, isHit ? 3.2 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      });

      // Probe reticle
      ctx.strokeStyle = '#181412';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(qx, qy, 7, 0, Math.PI * 2);
      ctx.stroke();

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [pointerRef, reducedMotion]);

  return <canvas ref={canvasRef} className="easel-print__canvas" aria-hidden="true" />;
}

/**
 * 02 · Authentic copper-trace PCB & digital pulse schematic inked on fiber paper.
 * Clicking directly on the paper toggles the logic level / relay state.
 */
function InkCircuitStudy() {
  const [high, setHigh] = useState(false);

  const toggle = useCallback(() => {
    setHigh((prev) => {
      const next = !prev;
      playRelayTripClick(next);
      return next;
    });
  }, []);

  return (
    <button
      type="button"
      className="easel-circuit-btn"
      onClick={toggle}
      aria-label={high ? 'Switch circuit output low' : 'Switch circuit output high'}
    >
      <svg viewBox="0 0 360 156" className="easel-print__svg" aria-hidden="true">
        {/* PCB bus traces */}
        <path
          d="M28 46 H104 L126 68 H208 L228 46 H332"
          fill="none"
          stroke={high ? '#9f3218' : '#261e18'}
          strokeWidth={high ? 2.4 : 1.5}
        />
        <path
          d="M28 108 H138 L158 88 H248 L268 108 H332"
          fill="none"
          stroke="rgba(38, 30, 24, 0.5)"
          strokeWidth="1.3"
        />
        {/* Solder pads */}
        {[
          [28, 46], [28, 108], [332, 46], [332, 108],
        ].map(([cx, cy]) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r="5.5" fill="none" stroke="#241c16" strokeWidth="1.6" />
            <circle cx={cx} cy={cy} r="2" fill={high ? '#9f3218' : '#241c16'} />
          </g>
        ))}
        {/* IC schematic block */}
        <rect
          x="136"
          y="54"
          width="88"
          height="46"
          fill="none"
          stroke="#1c1612"
          strokeWidth="1.6"
        />
        <text
          x="180"
          y="75"
          textAnchor="middle"
          fill="#1a1410"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          fontSize="11"
          fontWeight="600"
        >
          GPIO · PWM
        </text>
        <text
          x="180"
          y="91"
          textAnchor="middle"
          fill={high ? '#9f3218' : '#4a3d33'}
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          fontSize="9.5"
        >
          {high ? 'OUT: HIGH' : 'OUT: LOW'}
        </text>
        {/* Square-wave trace along bottom */}
        <path
          d={
            high
              ? 'M34 136 V122 H84 V136 H134 V122 H184 V136 H234 V122 H284 V136 H326'
              : 'M34 136 H96 V126 H146 V136 H212 V126 H262 V136 H326'
          }
          fill="none"
          stroke={high ? '#9f3218' : 'rgba(36, 28, 22, 0.58)'}
          strokeWidth="1.4"
        />
      </svg>
    </button>
  );
}

/**
 * 04 · Editorial Swiss typographic & optical grid study inked onto fiber paper.
 */
function InkGridStudy() {
  return (
    <div className="easel-type-study" aria-hidden="true">
      <div className="easel-type-study__cols">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="easel-type-study__glyph">Aa</div>
      <div className="easel-type-study__rules">
        <span>Cap height · 1.08</span>
        <span>Optical rhythm · 8pt</span>
      </div>
    </div>
  );
}

/**
 * Full-bleed overhead camera view straight down onto the real darkroom enlarger
 * baseboard easel and blank photographic fiber paper — zero modal dialog boxes
 * and zero repeated project entries.
 */
export function DarkroomEnlargerConsole({ onClose }) {
  const prefersReduced = useReducedMotion();
  const pointerRef = useRef({ x: 0.12, y: -0.08 });
  const lightPoolRef = useRef(null);

  const [activeIdx, setActiveIdx] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [focusValue, setFocusValue] = useState(prefersReduced ? 100 : 28);
  const [flashKey, setFlashKey] = useState(0);

  const activeFilter = ENLARGER_FILTERS[activeIdx] || ENLARGER_FILTERS[0];
  // Optical focus blur maps smoothly from 5.2px out-of-focus -> 0px razor sharp
  const blurPx = Math.max(0, (1 - focusValue / 100) * 5.2);

  // Smooth initial rack-focus pull as the visitor leans over the enlarger easel
  useEffect(() => {
    if (prefersReduced) {
      setFocusValue(100);
      return undefined;
    }
    let rafId = 0;
    const start = performance.now();
    const duration = 760;

    const pull = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      setFocusValue(Math.round(28 + eased * 72));
      if (t < 1) {
        rafId = window.requestAnimationFrame(pull);
      }
    };

    const delay = window.setTimeout(() => {
      rafId = window.requestAnimationFrame(pull);
    }, 140);

    return () => {
      window.clearTimeout(delay);
      window.cancelAnimationFrame(rafId);
    };
  }, [prefersReduced]);

  const selectFilter = useCallback(
    (idx) => {
      const next = (idx + ENLARGER_FILTERS.length) % ENLARGER_FILTERS.length;
      if (next === activeIdx) return;
      setActiveIdx(next);
      setFlashKey((n) => n + 1);
      playEnlargerShutter();
    },
    [activeIdx],
  );

  // Keyboard navigation: Left/Right swap glass filter, Escape returns to the room
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        selectFilter(activeIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        selectFilter(activeIdx - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIdx, onClose, selectFilter]);

  // Move pointer-tracked optical spotlight gently across the easel paper
  const handleStagePointerMove = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    pointerRef.current.x = nx;
    pointerRef.current.y = ny;

    if (lightPoolRef.current) {
      const pctX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
      const pctY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
      lightPoolRef.current.style.background = `radial-gradient(ellipse 34% 38% at ${pctX.toFixed(1)}% ${pctY.toFixed(1)}%, var(--safelight) 0%, rgba(0, 0, 0, 0) 74%)`;
    }
  }, []);

  return (
    <motion.div
      className="enlarger-view"
      role="dialog"
      aria-modal="true"
      aria-label="Darkroom enlarger easel top-down view"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: prefersReduced ? 0.16 : 0.3 }}
      style={{
        '--gel-rgb': activeFilter.gelRgb,
        '--safelight': activeFilter.safelight,
      }}
      onPointerMove={handleStagePointerMove}
    >
      {/* Aspect-locked 16:9 full-bleed stage keeps the silver-gelatin print physically glued inside the steel easel blades */}
      <motion.div
        className="enlarger-view__stage"
        initial={prefersReduced ? false : { scale: 1.07 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
      >
        <img
          src={ENLARGER_EASEL_IMAGE_SRC}
          alt="Overhead view straight down onto a darkroom enlarger baseboard holding blank cream photographic fiber paper clamped under steel and brass masking blades"
          className={`enlarger-view__photo ${imgLoaded ? 'is-loaded' : ''}`.trim()}
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={() => setImgLoaded(true)}
        />

        {/* Dynamic safelight beam & cursor dodge-and-burn pool over the real desk wood */}
        <div ref={lightPoolRef} className="enlarger-view__safelight" aria-hidden="true" />
        <div className="enlarger-view__vignette" aria-hidden="true" />

        {/* Silver-gelatin exposure projected straight INTO the real blank cream fiber paper */}
        <div className="easel-sheet">
          {!prefersReduced && (
            <motion.div
              key={flashKey}
              className="easel-sheet__flash"
              initial={{ opacity: 0.45 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.32, ease: 'easeOut' }}
              aria-hidden="true"
            />
          )}

          <div
            className="easel-print"
            style={{
              filter: `blur(${blurPx.toFixed(2)}px)`,
              opacity: 0.72 + (focusValue / 100) * 0.28,
            }}
          >
            <div className="easel-print__header">
              <span className="easel-print__plate">Plate {activeFilter.plate}</span>
              <span className="easel-print__meta">{activeFilter.label}</span>
            </div>

            <div className="easel-print__body">
              <h2 className="easel-print__title">{activeFilter.heading}</h2>
              <p className="easel-print__note">{activeFilter.note}</p>
            </div>

            <div className="easel-print__visual">
              {activeFilter.mode === 'prism' && (
                <InkPrismStudy pointerRef={pointerRef} reducedMotion={Boolean(prefersReduced)} />
              )}
              {activeFilter.mode === 'circuit' && <InkCircuitStudy />}
              {activeFilter.mode === 'vectors' && (
                <InkVectorStudy pointerRef={pointerRef} reducedMotion={Boolean(prefersReduced)} />
              )}
              {activeFilter.mode === 'grid' && <InkGridStudy />}
            </div>

            <p className="easel-print__tools">{activeFilter.tools.join(' · ')}</p>
          </div>
        </div>
      </motion.div>

      {/* Quiet unobtrusive top bar matching the Desk view */}
      <div className="desk-view__topbar">
        <button
          type="button"
          className="desk-back-btn"
          onClick={onClose}
          aria-label="Return to wide room view"
        >
          <ArrowLeft size={15} strokeWidth={1.9} />
          <span>Back to room</span>
        </button>

        <span className="desk-view__caption" aria-hidden="true">
          Enlarger Easel · Top View
        </span>
      </div>

      {/* Minimal physical bench-edge controls: 4 optical filters + live lens focus ring */}
      <div className="enlarger-dock" role="region" aria-label="Enlarger optical controls">
        <div className="enlarger-dock__filters" role="tablist" aria-label="Exposure filters">
          {ENLARGER_FILTERS.map((filter, idx) => {
            const selected = idx === activeIdx;
            return (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={selected}
                className={`enlarger-dock__tab ${selected ? 'is-active' : ''}`.trim()}
                onClick={() => selectFilter(idx)}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        <label className="enlarger-dock__focus">
          <span>Focus</span>
          <input
            type="range"
            min="0"
            max="100"
            value={focusValue}
            onChange={(e) => setFocusValue(Number(e.target.value))}
            aria-label="Adjust enlarger lens focus"
          />
        </label>
      </div>
    </motion.div>
  );
}

export default DarkroomEnlargerConsole;
