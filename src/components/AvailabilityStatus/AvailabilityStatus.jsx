import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';
import './AvailabilityStatus.css';

/**
 * Reusable Phase 6 AvailabilityStatus component.
 * Renders a minimal 6px glowing orange dot and uppercase Space Grotesk status
 * integrated near the top-left AG/ branding area without altering Navbar.
 */
export function AvailabilityStatus({
  label = 'OPEN TO OPPORTUNITIES',
  className = '',
}) {
  const heroScroll = useHeroScroll();
  const fallback = useMotionValue(0);
  const progress = heroScroll ?? fallback;

  const x = useTransform(progress, [0, 0.24], [0, -28]);
  const opacity = useTransform(progress, [0.02, 0.24], [1, 0]);

  return (
    <motion.div
      className={`hero-availability ${className}`.trim()}
      style={{ x, opacity }}
      role="status"
      aria-label={label}
    >
      <span className="hero-availability__dot" aria-hidden="true" />
      <span className="hero-availability__text">{label}</span>
    </motion.div>
  );
}

export default AvailabilityStatus;
