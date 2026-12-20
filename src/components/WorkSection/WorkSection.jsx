import { useCallback, useRef, useState } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';
import { PROJECTS } from '../../data/projects';
import { WorkIntro } from './WorkIntro';
import { FilmRollStage } from './FilmRollStage';
import { ExpandedFrameOverlay } from './ExpandedFrameOverlay';
import { WorkClosing } from './WorkClosing';
import { WorkPinboard } from './WorkPinboard';
import './WorkSection.css';

/**
 * Preserved warm ivory editorial background canvas mounted inside the sticky
 * viewport so the Hero -> Work portal morph settles seamlessly into the exact
 * background that stays pinned behind the entire analog film reel experience.
 */
export function WorkBackground({ className = '', isActive = false }) {
  const heroScroll = useHeroScroll();
  const fallback = useMotionValue(1);
  const progress = heroScroll ?? fallback;

  const sectionOpacity = useTransform(progress, [0.38, 0.68, 0.94], [0, 0.88, 1]);
  const imgY = useTransform(progress, [0.38, 1], ['5svh', '0svh']);
  const imgScale = useTransform(progress, [0.38, 1], [1.06, 1]);

  return (
    <motion.div
      className={`work-section-bg-layer ${className}`.trim()}
      style={{
        opacity: sectionOpacity,
        pointerEvents: 'none',
      }}
      aria-hidden={!isActive}
    >
      <motion.img
        src="/src/assets/images/editorial_ivory_background_1797528868674.avif"
        alt="Minimalist warm ivory editorial portfolio background"
        className="work-section__bg"
        style={{
          y: imgY,
          scale: imgScale,
        }}
        referrerPolicy="no-referrer"
      />
    </motion.div>
  );
}

/**
 * Interactive 35mm Analog Film Reel Work Section.
 */
export function WorkSection({ className = '', onBackToTop, isActive = false }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [expandedIndex, setExpandedIndex] = useState(null);
  const reelRefApi = useRef(null);

  const handleExpandFrame = useCallback((_project, index) => {
    setExpandedIndex(index);
  }, []);

  const handleSwitchExpanded = useCallback((nextIdx) => {
    const clamped = Math.max(0, Math.min(PROJECTS.length - 1, nextIdx));
    setExpandedIndex(clamped);
    setActiveIndex(clamped);
    reelRefApi.current?.goToIndex(clamped, true);
  }, []);

  const handleCloseExpanded = useCallback(() => {
    setExpandedIndex(null);
  }, []);

  const activeNumber = PROJECTS[activeIndex]?.number ?? '01';

  return (
    <section
      id="work-showcase"
      className={`work-editorial ${className}`.trim()}
      aria-labelledby="work-section-heading"
    >
      <WorkIntro activeNumber={activeNumber} />

      <FilmRollStage
        projects={PROJECTS}
        activeIndex={activeIndex}
        onActiveIndexChange={setActiveIndex}
        onExpandFrame={handleExpandFrame}
        isExpanded={expandedIndex !== null}
        reelRefApi={reelRefApi}
      />

      <WorkPinboard />

      <WorkClosing onBackToTop={onBackToTop} />

      <ExpandedFrameOverlay
        projects={PROJECTS}
        expandedIndex={expandedIndex}
        onClose={handleCloseExpanded}
        onSwitchIndex={handleSwitchExpanded}
      />
    </section>
  );
}

export default WorkSection;
