import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';
import { mountLiquidGlassRing } from './liquidGlassRing';
import './EnergyRing.css';

/**
 * Reusable Phase 3 3D Liquid-Glass EnergyRing component.
 * Both 'back' and 'front' segments share identical scroll transforms so the
 * continuous elliptical ring never splits apart and ascends upward as one unit.
 */
export function EnergyRing({ layer = 'front', className = '' }) {
  const containerRef = useRef(null);
  const heroScroll = useHeroScroll();
  const fallback = useMotionValue(0);
  const progress = heroScroll ?? fallback;

  // Identical curves for both 'back' and 'front' keep the 3D ring unified without breaking
  const y = useTransform(progress, [0, 0.62], ['0svh', '-26svh']);
  const scale = useTransform(progress, [0, 0.62], [1, 1.18]);
  const opacity = useTransform(progress, [0.16, 0.6], [1, 0]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    let handle = null;
    try {
      handle = mountLiquidGlassRing(el, layer);
    } catch {
      handle = null;
    }

    return () => {
      try {
        handle?.dispose();
      } catch {
        // Ignore cleanup errors during context loss
      }
    };
  }, [layer]);

  return (
    <motion.div
      className={`hero-energy-ring-stage hero-energy-ring-stage--${layer}`}
      style={{
        y,
        scale,
        opacity,
        transformOrigin: '50% 58%',
      }}
      aria-hidden="true"
    >
      <div
        ref={containerRef}
        className={`hero-energy-ring ${className}`.trim()}
      />
    </motion.div>
  );
}

export default EnergyRing;
