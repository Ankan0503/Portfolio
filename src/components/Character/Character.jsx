import { motion, useMotionTemplate, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';
import './Character.css';

/**
 * Reusable Phase 2 Character component.
 * Renders the isolated transparent character PNG positioned centrally in front
 * of the Phase 1 orange circular halo, ascending gently into soft focus during scroll.
 */
export function Character({ className = '', alt = 'Developer portrait in frosted visor and graphic tee' }) {
  const heroScroll = useHeroScroll();
  const fallback = useMotionValue(0);
  const progress = heroScroll ?? fallback;

  const y = useTransform(progress, [0, 0.58], ['0svh', '-14svh']);
  const scale = useTransform(progress, [0, 0.58], [1, 1.05]);
  const opacity = useTransform(progress, [0.1, 0.54], [1, 0]);
  const blurPx = useTransform(progress, [0.1, 0.54], [0, 12]);
  const filter = useMotionTemplate`blur(${blurPx}px)`;

  return (
    <motion.div
      className="hero-character-stage"
      style={{ y, scale, opacity, filter }}
    >
      <img
        src="/images/character.png"
        alt={alt}
        className={`hero-character ${className}`.trim()}
        draggable={false}
      />
    </motion.div>
  );
}

export default Character;
