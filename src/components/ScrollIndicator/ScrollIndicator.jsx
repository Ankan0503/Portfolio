import { ChevronDown } from 'lucide-react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';
import './ScrollIndicator.css';

/**
 * Reusable Phase 4 minimal futuristic vertical scroll indicator.
 * Uses Framer Motion smooth scroll callback when provided, falling back to
 * scrolling smoothly to the next section below the hero.
 */
export function ScrollIndicator({ targetId, onScrollExplore, className = '' }) {
  const heroScroll = useHeroScroll();
  const fallback = useMotionValue(0);
  const progress = heroScroll ?? fallback;

  const x = useTransform(progress, [0, 0.22], [0, 24]);
  const opacity = useTransform(progress, [0, 0.22], [1, 0]);

  const handleScrollClick = () => {
    if (onScrollExplore) {
      onScrollExplore(targetId);
      return;
    }

    if (typeof document === 'undefined') return;
    const explicitTarget = targetId ? document.getElementById(targetId) : null;
    const heroEl = document.querySelector('main.hero-bg');
    const nextSection =
      explicitTarget ??
      (heroEl?.nextElementSibling instanceof HTMLElement ? heroEl.nextElementSibling : null);

    if (nextSection) {
      nextSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <motion.button
      type="button"
      style={{ x, opacity }}
      className={`hero-scroll ${className}`.trim()}
      onClick={handleScrollClick}
      aria-label="Scroll to explore"
    >
      <span className="hero-scroll__text">SCROLL TO EXPLORE</span>

      <span className="hero-scroll__track" aria-hidden="true">
        <span className="hero-scroll__line" />
        <span className="hero-scroll__runner" />
      </span>

      <span className="hero-scroll__chevron" aria-hidden="true">
        <ChevronDown size={13} strokeWidth={2} />
      </span>
    </motion.button>
  );
}

export default ScrollIndicator;
