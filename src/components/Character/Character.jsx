import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';
import { useHeroParallax } from '../../context/HeroParallaxContext';
import './Character.css';

/**
 * Reusable Phase 2 Character component.
 * Renders the isolated transparent character PNG positioned centrally in front
 * of the Phase 1 tungsten halo and brass lens ring, with subtle 2.5D pointer
 * parallax and smooth scroll fade.
 */
export function Character({ className = '', alt = 'Developer portrait in frosted visor and graphic tee' }) {
  const heroScroll = useHeroScroll();
  const { px, py } = useHeroParallax();
  const fallback = useMotionValue(0);
  const progress = heroScroll ?? fallback;

  const y = useTransform(progress, [0, 0.58], ['0svh', '8svh']);
  const scale = useTransform(progress, [0, 0.58], [1, 1.06]);
  const opacity = useTransform(progress, [0.1, 0.54], [1, 0]);

  // Tactile 2.5D depth shift + whisper of perspective tilt reacting to cursor
  const parallaxX = useTransform(px, [-1, 1], [-12, 12]);
  const parallaxY = useTransform(py, [-1, 1], [-6, 6]);
  const tiltY = useTransform(px, [-1, 1], [-2.2, 2.2]);
  const tiltX = useTransform(py, [-1, 1], [1.4, -1.4]);

  return (
    <motion.div
      className="hero-character-stage"
      style={{ y, scale, opacity, perspective: 1100 }}
    >
      <motion.div
        className="hero-character-depth"
        style={{
          x: parallaxX,
          y: parallaxY,
          rotateX: tiltX,
          rotateY: tiltY,
        }}
      >
        <img
          src="/images/character.avif"
          alt={alt}
          className={`hero-character ${className}`.trim()}
          draggable={false}
          decoding="async"
        />
      </motion.div>
    </motion.div>
  );
}

export default Character;
