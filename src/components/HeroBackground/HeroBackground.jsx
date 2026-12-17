import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';

/**
 * Reusable Phase 1 HeroBackground component.
 * Renders the multi-layer dark-to-orange atmospheric backdrop,
 * the central circular orange halo disc (which expands into a full-screen
 * solar portal during scroll), and four minimal corner brackets.
 */
export function HeroBackground({ children, className = '' }) {
  const heroScroll = useHeroScroll();
  const fallback = useMotionValue(0);
  const progress = heroScroll ?? fallback;

  // Base dark layers dissolve so the continuous stage color morph shines seamlessly
  const baseLayersOpacity = useTransform(progress, [0.06, 0.42], [1, 0]);
  const floorGlowOpacity = useTransform(progress, [0, 0.28, 0.58], [1, 0.9, 0]);
  const floorGlowScale = useTransform(progress, [0, 0.58], [1, 1.35]);

  // Central solar halo expands into a colossal warp portal
  const haloScale = useTransform(progress, [0, 0.28, 0.62, 0.9], [1, 1.9, 4.8, 6.4]);
  const haloY = useTransform(progress, [0, 0.5, 1], ['0%', '-8%', '-16%']);
  const haloOpacity = useTransform(progress, [0, 0.4, 0.68, 0.88], [1, 0.95, 0.42, 0]);

  // Sharp corner markers fade out immediately on scroll start
  const cornerOpacity = useTransform(progress, [0, 0.18], [0.85, 0]);
  const cornerScale = useTransform(progress, [0, 0.2], [1, 1.15]);

  return (
    <main className={`hero-bg ${className}`.trim()} aria-label="Hero atmospheric canvas">
      {/* Layer 1: Near-black upper-dominant base */}
      <motion.div
        className="hero-bg__base"
        style={{ opacity: baseLayersOpacity }}
        aria-hidden="true"
      />

      {/* Layer 2: Central and lower-middle warm brown transition */}
      <motion.div
        className="hero-bg__warm-transition"
        style={{ opacity: baseLayersOpacity }}
        aria-hidden="true"
      />

      {/* Layer 3: Bottom radial orange floor illumination */}
      <motion.div
        className="hero-bg__bottom-glow"
        style={{ opacity: floorGlowOpacity, scale: floorGlowScale }}
        aria-hidden="true"
      />

      {/* Upper-corner darkness preservation */}
      <motion.div
        className="hero-bg__upper-vignette"
        style={{ opacity: baseLayersOpacity }}
        aria-hidden="true"
      />

      {/* Central circular orange halo disc -> solar portal expansion */}
      <motion.div
        className="hero-bg__halo-wrap"
        style={{
          scale: haloScale,
          y: haloY,
          opacity: haloOpacity,
          transformOrigin: '49.5% 40%',
        }}
        aria-hidden="true"
      >
        <div className="hero-bg__halo" />
      </motion.div>

      {/* Four minimal corner brackets */}
      <motion.div
        className="hero-bg__corner hero-bg__corner--tl"
        style={{ opacity: cornerOpacity, scale: cornerScale }}
        aria-hidden="true"
      />
      <motion.div
        className="hero-bg__corner hero-bg__corner--tr"
        style={{ opacity: cornerOpacity, scale: cornerScale }}
        aria-hidden="true"
      />
      <motion.div
        className="hero-bg__corner hero-bg__corner--bl"
        style={{ opacity: cornerOpacity, scale: cornerScale }}
        aria-hidden="true"
      />
      <motion.div
        className="hero-bg__corner hero-bg__corner--br"
        style={{ opacity: cornerOpacity, scale: cornerScale }}
        aria-hidden="true"
      />

      {children}
    </main>
  );
}

export default HeroBackground;
