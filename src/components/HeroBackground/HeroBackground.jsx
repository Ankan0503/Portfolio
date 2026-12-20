import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';
import { HeroParallaxProvider, useHeroParallax } from '../../context/HeroParallaxContext';
import { ApertureLensRing } from './ApertureLensRing';
import { OldFilmOverlay } from './OldFilmOverlay';

function HaloDepthLayer({ scrollProgress }) {
  const { px, py } = useHeroParallax();
  const x = useTransform(px, [-1, 1], [18, -18]);
  const y = useTransform(py, [-1, 1], [12, -12]);

  return (
    <motion.div
      className="hero-bg__halo"
      style={{ x, y }}
    >
      <ApertureLensRing scrollProgress={scrollProgress} />
    </motion.div>
  );
}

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

  // Central solar halo expands outward in place without moving upward
  const haloScale = useTransform(progress, [0, 0.28, 0.62, 0.9], [1, 1.65, 2.75, 3.2]);
  const haloOpacity = useTransform(progress, [0, 0.35, 0.62, 0.82], [1, 0.95, 0.38, 0]);

  // Sharp corner markers fade out immediately on scroll start
  const cornerOpacity = useTransform(progress, [0, 0.18], [0.85, 0]);
  const cornerScale = useTransform(progress, [0, 0.2], [1, 1.15]);

  return (
    <HeroParallaxProvider>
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
          opacity: haloOpacity,
        }}
        aria-hidden="true"
      >
        <HaloDepthLayer scrollProgress={progress} />
      </motion.div>

      {/* Subtle 35mm film grain matching Work, About & Contact */}
      <motion.div
        className="hero-bg__grain"
        style={{ opacity: baseLayersOpacity }}
        aria-hidden="true"
      />

      {/* Four minimal brushed-brass cinema viewfinder corner brackets */}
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

      {/* Quiet opening-reel frame markings */}
      <motion.div
        className="hero-bg__frame-tag hero-bg__frame-tag--bl"
        style={{ opacity: cornerOpacity }}
        aria-hidden="true"
      >
        35MM · 24FPS
      </motion.div>
      <motion.div
        className="hero-bg__frame-tag hero-bg__frame-tag--br"
        style={{ opacity: cornerOpacity }}
        aria-hidden="true"
      >
        REEL 01 · KOLKATA
      </motion.div>

      {/* Authentic flickering 35mm old-film overlay (flashes, grain, scratches, dust, hairs & light leaks) */}
      <motion.div
        className="hero-bg__flicker"
        style={{ opacity: baseLayersOpacity }}
        aria-hidden="true"
      >
        <OldFilmOverlay className="hero-bg__flicker-canvas" scrollProgress={progress} />
      </motion.div>

      {children}
    </main>
    </HeroParallaxProvider>
  );
}

export default HeroBackground;
