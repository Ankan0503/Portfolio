import { createContext, useContext, useEffect, useMemo } from 'react';
import { useMotionValue, useSpring } from 'framer-motion';

const HeroParallaxContext = createContext(null);

const SPRING_CONFIG = {
  stiffness: 105,
  damping: 24,
  mass: 0.65,
  restDelta: 0.001,
};

/**
 * Lightweight 2.5D pointer parallax context for the hero opening title card.
 * Tracks normalized mouse coordinates [-1, 1] via MotionValues (zero React re-renders),
 * smoothly spring-damped, and respects prefers-reduced-motion.
 */
export function HeroParallaxProvider({ children }) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const px = useSpring(rawX, SPRING_CONFIG);
  const py = useSpring(rawY, SPRING_CONFIG);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(pointer: fine)');
    if (reduced.matches || !finePointer.matches) {
      return undefined;
    }

    const onPointerMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = Math.max(-1, Math.min(1, (e.clientX / w) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, (e.clientY / h) * 2 - 1));
      rawX.set(nx);
      rawY.set(ny);
    };

    const onPointerLeave = () => {
      rawX.set(0);
      rawY.set(0);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('blur', onPointerLeave, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
    };
  }, [rawX, rawY]);

  const value = useMemo(() => ({ px, py }), [px, py]);

  return (
    <HeroParallaxContext.Provider value={value}>
      {children}
    </HeroParallaxContext.Provider>
  );
}

export function useHeroParallax() {
  const ctx = useContext(HeroParallaxContext);
  const fallbackX = useMotionValue(0);
  const fallbackY = useMotionValue(0);
  return ctx ?? { px: fallbackX, py: fallbackY };
}
