import { ArrowUp } from 'lucide-react';
import { motion, useMotionTemplate, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';
import './WorkSection.css';

export function WorkSection({ className = '', onBackToTop, isActive = false }) {
  const heroScroll = useHeroScroll();
  const fallback = useMotionValue(1);
  const progress = heroScroll ?? fallback;

  // Editorial ivory canvas rises smoothly upward into sharp focus out of the warm solar bloom
  const sectionOpacity = useTransform(progress, [0.42, 0.72, 0.92], [0, 0.84, 1]);
  const imgY = useTransform(progress, [0.42, 1], ['6svh', '0svh']);
  const imgScale = useTransform(progress, [0.42, 1], [1.09, 1]);
  const blurPx = useTransform(progress, [0.42, 0.86], [14, 0]);
  const imgFilter = useMotionTemplate`blur(${blurPx}px)`;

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
          filter: imgFilter,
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
