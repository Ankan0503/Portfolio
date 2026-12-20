import { motion, useTransform } from 'framer-motion';
import { useHeroParallax } from '../../context/HeroParallaxContext';

const CX = 500;
const CY = 500;
const OUTER_R = 472;
const SCALE_R = 446;
const INNER_R = 408;

// Build 72 delicate radial barrel-grip ticks (major every 6, mid every 3)
const BARREL_TICKS = Array.from({ length: 72 }, (_, i) => {
  const angle = (i * 360) / 72;
  const rad = ((angle - 90) * Math.PI) / 180;
  const isMajor = i % 6 === 0;
  const isMid = !isMajor && i % 3 === 0;
  const r1 = isMajor ? OUTER_R - 22 : isMid ? OUTER_R - 14 : OUTER_R - 9;
  const r2 = OUTER_R;
  return {
    key: i,
    x1: CX + Math.cos(rad) * r1,
    y1: CY + Math.sin(rad) * r1,
    x2: CX + Math.cos(rad) * r2,
    y2: CY + Math.sin(rad) * r2,
    isMajor,
    isMid,
  };
});

// Subtle inner optical diaphragm hairline ticks
const INNER_TICKS = Array.from({ length: 24 }, (_, i) => {
  const angle = (i * 360) / 24;
  const rad = ((angle - 90) * Math.PI) / 180;
  const isCardinal = i % 6 === 0;
  const r1 = isCardinal ? INNER_R - 16 : INNER_R - 7;
  const r2 = INNER_R;
  return {
    key: i,
    x1: CX + Math.cos(rad) * r1,
    y1: CY + Math.sin(rad) * r1,
    x2: CX + Math.cos(rad) * r2,
    y2: CY + Math.sin(rad) * r2,
    isCardinal,
  };
});

// Engraved optical aperture stops arranged smoothly across the upper barrel
const TOP_ENGRAVINGS = [
  { label: '1.4', angle: -54 },
  { label: '2', angle: -32 },
  { label: '2.8', angle: -11 },
  { label: '4', angle: 11 },
  { label: '5.6', angle: 32 },
  { label: '8', angle: 54 },
];

// Engraved focal / focus distance marks along the lower barrel
const BOTTOM_ENGRAVINGS = [
  { label: '35MM', angle: -44 },
  { label: '1:1.4', angle: -16 },
  { label: '0.7M', angle: 12 },
  { label: '∞', angle: 42 },
];

// Subtle 8-blade vintage iris diaphragm geometry
const IRIS_BLADES = Array.from({ length: 8 }, (_, i) => {
  const angle = i * 45 + 16;
  const rad = (angle * Math.PI) / 180;
  const x1 = CX + Math.cos(rad) * INNER_R;
  const y1 = CY + Math.sin(rad) * INNER_R;
  const rad2 = ((angle + 58) * Math.PI) / 180;
  const x2 = CX + Math.cos(rad2) * (INNER_R - 118);
  const y2 = CY + Math.sin(rad2) * (INNER_R - 118);
  return { key: i, x1, y1, x2, y2 };
});

/**
 * Engraved brushed-brass camera lens & aperture ring replacing the sci-fi halo ring.
 * Anchors the hero portrait in the portfolio's analog 35mm cinema aesthetic.
 */
export function ApertureLensRing({ scrollProgress }) {
  const { px } = useHeroParallax();
  // Subtle optical focus-pull rotation combining scroll and pointer gaze
  const dialRotate = useTransform(
    [scrollProgress, px],
    ([s, x]) => s * 47 + x * 4.5
  );
  const irisRotate = useTransform(
    [scrollProgress, px],
    ([s, x]) => s * -30 - x * 7.5
  );

  return (
    <div className="hero-lens-ring" aria-hidden="true">
      {/* Stationary outer brass barrel housing & engravings */}
      <motion.svg
        className="hero-lens-ring__svg hero-lens-ring__svg--outer"
        viewBox="0 0 1000 1000"
        fill="none"
        style={{ rotate: dialRotate }}
      >
        <defs>
          <linearGradient id="heroBrassStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f8dbb0" stopOpacity="0.62" />
            <stop offset="48%" stopColor="#df9e54" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#f5cfa0" stopOpacity="0.28" />
          </linearGradient>
        </defs>

        {/* Outer bevel & main engraved focus-scale track */}
        <circle cx={CX} cy={CY} r={OUTER_R + 12} stroke="rgba(240, 198, 142, 0.14)" strokeWidth="1" />
        <circle cx={CX} cy={CY} r={OUTER_R} stroke="url(#heroBrassStroke)" strokeWidth="1.25" />
        <circle cx={CX} cy={CY} r={SCALE_R} stroke="rgba(240, 198, 142, 0.2)" strokeWidth="0.8" />
        <circle cx={CX} cy={CY} r={INNER_R} stroke="rgba(240, 198, 142, 0.34)" strokeWidth="1" />

        {/* Knurled barrel degree ticks */}
        {BARREL_TICKS.map((t) => (
          <line
            key={t.key}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.isMajor ? 'rgba(248, 214, 162, 0.56)' : t.isMid ? 'rgba(240, 196, 136, 0.36)' : 'rgba(240, 196, 136, 0.18)'}
            strokeWidth={t.isMajor ? '1.35' : '0.85'}
            strokeLinecap="round"
          />
        ))}

        {/* f-stop engravings along upper arc */}
        {TOP_ENGRAVINGS.map(({ label, angle }) => (
          <g key={label} transform={`rotate(${angle} ${CX} ${CY})`}>
            <text
              x={CX}
              y={CY - SCALE_R + 24}
              textAnchor="middle"
              dominantBaseline="middle"
              className="hero-lens-ring__label"
            >
              {label}
            </text>
          </g>
        ))}

        {/* Focal & focus-distance engravings along lower arc */}
        {BOTTOM_ENGRAVINGS.map(({ label, angle }) => (
          <g key={label} transform={`rotate(${angle} ${CX} ${CY})`}>
            <text
              x={CX}
              y={CY + SCALE_R - 22}
              textAnchor="middle"
              dominantBaseline="middle"
              className="hero-lens-ring__label hero-lens-ring__label--muted"
            >
              {label}
            </text>
          </g>
        ))}

        {/* Classic engraved 12-o'clock brass diamond index marker */}
        <polygon
          points={`${CX},${CY - OUTER_R - 28} ${CX - 4.5},${CY - OUTER_R - 21} ${CX},${CY - OUTER_R - 14} ${CX + 4.5},${CY - OUTER_R - 21}`}
          fill="rgba(244, 194, 126, 0.78)"
        />
      </motion.svg>

      {/* Inner slow-drifting optical iris & fine crosshair markings */}
      <motion.svg
        className="hero-lens-ring__svg hero-lens-ring__svg--inner"
        viewBox="0 0 1000 1000"
        fill="none"
        style={{ rotate: irisRotate }}
      >
        <g className="hero-lens-ring__drift">
          {/* Ultra-faint dashed optical tracking circle */}
          <circle
            cx={CX}
            cy={CY}
            r={INNER_R - 28}
            stroke="rgba(244, 212, 166, 0.14)"
            strokeWidth="0.85"
            strokeDasharray="3 11"
          />

          {/* Subtle vintage 8-blade iris chords */}
          {IRIS_BLADES.map((b) => (
            <line
              key={b.key}
              x1={b.x1}
              y1={b.y1}
              x2={b.x2}
              y2={b.y2}
              stroke="rgba(248, 214, 166, 0.13)"
              strokeWidth="0.85"
            />
          ))}

          {/* Fine inner cardinal & secondary ticks */}
          {INNER_TICKS.map((t) => (
            <line
              key={t.key}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.isCardinal ? 'rgba(248, 214, 162, 0.42)' : 'rgba(240, 196, 136, 0.18)'}
              strokeWidth={t.isCardinal ? '1.15' : '0.75'}
            />
          ))}
        </g>
      </motion.svg>
    </div>
  );
}

export default ApertureLensRing;
