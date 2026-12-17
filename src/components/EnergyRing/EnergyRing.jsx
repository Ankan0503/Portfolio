import { useEffect, useRef } from 'react';
import { mountLiquidGlassRing } from './liquidGlassRing';
import './EnergyRing.css';

/**
 * Reusable Phase 3 3D Liquid-Glass EnergyRing component.
 * Mounts an independent WebGL canvas for either the 'back' orbital segment (behind
 * the character) or the 'front' orbital segment (sweeping across the lower torso).
 */
export function EnergyRing({ layer = 'front', className = '' }) {
  const containerRef = useRef(null);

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
    <div
      ref={containerRef}
      className={`hero-energy-ring hero-energy-ring--${layer} ${className}`.trim()}
      aria-hidden="true"
    />
  );
}

export default EnergyRing;
