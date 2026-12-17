import { motion, useMotionTemplate, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';
import './Character.css';

/**
 * Reusable Phase 2 Character component.
 * Scales smoothly forward and sinks subtly into the warm floor glow during scroll.
 */
export function Character({ className = '', alt = 'Developer portrait in frosted visor and graphic tee' }) {
  const heroScroll = useHeroScroll();
  const fallback = useMotionValue(0);
  const progress = heroScroll ?? fallback;

  const y = useTransform(progress, [0, 0.54], ['0svh', '8svh']);
  const scale = useTransform(progress, [0, 0.54], [1, 1.16]);
  const opacity = useTransform(progress, [0.08, 0.54], [1, 0]);
  const blurPx = useTransform(progress, [0.08, 0.54], [0, 14]);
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
