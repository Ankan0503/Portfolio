import { ArrowUp } from 'lucide-react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';
import './WorkSection.css';

export function WorkSection({ className = '', onBackToTop, isActive = false }) {
  const heroScroll = useHeroScroll();
  const fallback = useMotionValue(1);
  const progress = heroScroll ?? fallback;

  // Editorial ivory canvas rises smoothly upward into focus out of the warm solar bloom
  const sectionOpacity = useTransform(progress, [0.38, 0.68, 0.94], [0, 0.88, 1]);
  const imgY = useTransform(progress, [0.38, 1], ['5svh', '0svh']);
  const imgScale = useTransform(progress, [0.38, 1], [1.06, 1]);

  // Subtle back-to-top button settles in cleanly once inside Work
  const backBtnOpacity = useTransform(progress, [0.84, 0.98], [0, 1]);
  const backBtnY = useTransform(progress, [0.84, 0.98], [16, 0]);
  const backBtnScale = useTransform(progress, [0.84, 0.98], [0.85, 1]);

  return (
    <motion.section
      className={`work-section ${className}`.trim()}
      style={{
        opacity: sectionOpacity,
        pointerEvents: isActive ? 'auto' : 'none',
      }}
      aria-label="Work section"
      aria-hidden={!isActive}
    >
      <motion.img
        src="/src/assets/images/editorial_ivory_background_1797528868674.jpg"
        alt="Minimalist warm ivory editorial portfolio background"
        className="work-section__bg"
        style={{
          y: imgY,
          scale: imgScale,
        }}
        referrerPolicy="no-referrer"
      />

      {onBackToTop && (
        <motion.button
          type="button"
          className="work-section__back-btn"
          style={{
            opacity: backBtnOpacity,
            y: backBtnY,
            scale: backBtnScale,
            pointerEvents: isActive ? 'auto' : 'none',
          }}
          tabIndex={isActive ? 0 : -1}
          onClick={onBackToTop}
          aria-label="Return to top"
          title="Back to top"
        >
          <ArrowUp size={16} strokeWidth={2} />
        </motion.button>
      )}
    </motion.section>
  );
}

export default WorkSection;
