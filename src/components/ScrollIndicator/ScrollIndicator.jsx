import { ChevronDown } from 'lucide-react';
import './ScrollIndicator.css';

/**
 * Reusable Phase 4 minimal futuristic vertical scroll indicator.
 * Scrolls smoothly to the next existing section below the hero if present;
 * does not invent a destination when no next section exists yet.
 */
export function ScrollIndicator({ targetId, className = '' }) {
  const handleScrollClick = () => {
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
    <button
      type="button"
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
    </button>
  );
}

export default ScrollIndicator;
