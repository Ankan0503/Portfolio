/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MotionConfig,
  animate,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { HeroScrollProvider } from './context/HeroScrollContext';
import {
  AudioPlayer,
  AvailabilityStatus,
  Character,
  EnergyRing,
  HeroBackground,
  HeroIntro,
  HeroNameTypography,
  Navbar,
  ScrollIndicator,
  SocialLinks,
  WorkSection,
} from './components';

const PORTAL_MOTES = [
  { id: 1, left: '46%', top: '42%', size: 12, dx: -180, dy: -140, peak: 0.34 },
  { id: 2, left: '53%', top: '38%', size: 16, dx: 210, dy: -170, peak: 0.42 },
  { id: 3, left: '48%', top: '47%', size: 10, dx: -240, dy: 90, peak: 0.48 },
  { id: 4, left: '55%', top: '44%', size: 20, dx: 260, dy: 120, peak: 0.38 },
  { id: 5, left: '42%', top: '36%', size: 9, dx: -140, dy: -210, peak: 0.52 },
  { id: 6, left: '58%', top: '34%', size: 14, dx: 190, dy: -220, peak: 0.46 },
  { id: 7, left: '50%', top: '52%', size: 18, dx: 40, dy: 190, peak: 0.44 },
  { id: 8, left: '44%', top: '50%', size: 11, dx: -210, dy: 160, peak: 0.56 },
];

function PortalMote({ mote, progress }) {
  const x = useTransform(progress, [0.12, 0.85], [0, mote.dx]);
  const y = useTransform(progress, [0.12, 0.85], [0, mote.dy]);
  const scale = useTransform(progress, [0.12, mote.peak, 0.85], [0.2, 1.5, 0.4]);
  const opacity = useTransform(progress, [0.12, mote.peak, 0.82], [0, 0.9, 0]);

  return (
    <motion.div
      className="portal-mote"
      style={{
        left: mote.left,
        top: mote.top,
        width: mote.size,
        height: mote.size,
        x,
        y,
        scale,
        opacity,
      }}
      aria-hidden="true"
    />
  );
}

export default function App() {
  const [activeSection, setActiveSection] = useState('HOME');
  const [navSyncKey, setNavSyncKey] = useState(0);
  const [isWorkActive, setIsWorkActive] = useState(false);

  const stageRef = useRef(null);
  const scrollAnimationRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 24,
    restDelta: 0.0008,
  });

  // Master backdrop color continuously morphing from dark obsidian -> ember -> molten orange -> peach -> cream -> ivory
  const backdropColor = useTransform(
    smoothProgress,
    [0, 0.22, 0.42, 0.62, 0.8, 1],
    ['#0b0b0d', '#241108', '#8f3f13', '#df8548', '#f2e8de', '#f7f1eb'],
  );

  // Expanding solar shockwave rings + sunlit peach-ivory bloom rising smoothly upward
  const ring1Scale = useTransform(smoothProgress, [0.1, 0.68], [0.42, 3.1]);
  const ring1Y = useTransform(smoothProgress, [0.1, 0.68], ['0svh', '-14svh']);
  const ring1Opacity = useTransform(smoothProgress, [0.1, 0.34, 0.66], [0, 0.85, 0]);

  const ring2Scale = useTransform(smoothProgress, [0.2, 0.82], [0.28, 3.4]);
  const ring2Y = useTransform(smoothProgress, [0.2, 0.82], ['0svh', '-18svh']);
  const ring2Opacity = useTransform(smoothProgress, [0.2, 0.48, 0.82], [0, 0.72, 0]);

  const bloomScale = useTransform(smoothProgress, [0.22, 0.78], [0.85, 1.35]);
  const bloomY = useTransform(smoothProgress, [0.22, 0.78], ['4svh', '-8svh']);
  const bloomOpacity = useTransform(smoothProgress, [0.22, 0.54, 0.86], [0, 0.92, 0]);

  const stopScrollAnimation = useCallback(() => {
    if (scrollAnimationRef.current) {
      scrollAnimationRef.current.stop();
      scrollAnimationRef.current = null;
    }
  }, []);

  useEffect(() => {
    const cancelOnUserInput = () => stopScrollAnimation();
    window.addEventListener('wheel', cancelOnUserInput, { passive: true });
    window.addEventListener('touchstart', cancelOnUserInput, { passive: true });
    return () => {
      window.removeEventListener('wheel', cancelOnUserInput);
      window.removeEventListener('touchstart', cancelOnUserInput);
      stopScrollAnimation();
    };
  }, [stopScrollAnimation]);

  // Sync Navbar active state and pointer-events gating cleanly as scroll passes midpoint
  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const workView = latest >= 0.55;
    setIsWorkActive((prev) => (prev !== workView ? workView : prev));

    const next = workView ? 'WORK' : 'HOME';
    setActiveSection((prev) => {
      if (prev !== next) {
        setNavSyncKey((k) => k + 1);
        return next;
      }
      return prev;
    });
  });

  const smoothScrollToSection = useCallback(
    (hashId) => {
      if (typeof window === 'undefined' || !stageRef.current) return;

      const maxScroll = Math.max(0, stageRef.current.offsetHeight - window.innerHeight);
      const targetY = hashId === 'home' ? 0 : maxScroll;

      stopScrollAnimation();

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        window.scrollTo(0, targetY);
        return;
      }

      scrollAnimationRef.current = animate(window.scrollY, targetY, {
        duration: 1.65,
        ease: [0.16, 1, 0.3, 1],
        onUpdate: (latest) => window.scrollTo(0, latest),
        onComplete: () => {
          scrollAnimationRef.current = null;
        },
      });
    },
    [stopScrollAnimation],
  );

  const navigateToSection = useCallback(
    (section, syncNavbar) => {
      setActiveSection(section);
      if (syncNavbar) {
        setNavSyncKey((prev) => prev + 1);
      }

      const hashId = section.toLowerCase();
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', `#${hashId}`);
        smoothScrollToSection(hashId);
      }
    },
    [smoothScrollToSection],
  );

  return (
    <MotionConfig reducedMotion="user">
      <div ref={stageRef} className="portfolio-cinema-stage">
        <div id="home" className="portfolio-cinema-anchor portfolio-cinema-anchor--home" />
        <div id="work" className="portfolio-cinema-anchor portfolio-cinema-anchor--work" />

        <motion.div
          className={`portfolio-cinema-viewport ${isWorkActive ? 'portfolio-cinema-viewport--work' : ''}`.trim()}
          style={{ backgroundColor: backdropColor }}
        >
          <HeroScrollProvider value={smoothProgress}>
            <HeroBackground>
              <Navbar
                key={navSyncKey}
                initialActive={activeSection}
                onNavigate={(item) => navigateToSection(item, false)}
              />
              <AvailabilityStatus />
              <AudioPlayer />
              <EnergyRing layer="back" />
              <HeroNameTypography part="first" />
              <Character />
              <HeroNameTypography part="last" />
              <EnergyRing layer="front" />
              <HeroIntro onNavigate={(item) => navigateToSection(item, true)}>
                <SocialLinks />
              </HeroIntro>
              <ScrollIndicator
                targetId="work"
                onScrollExplore={() => navigateToSection('WORK', true)}
              />
            </HeroBackground>

            {/* Concentric Portal Shockwave Rings, Floating Motes & Sunlit Bloom */}
            <motion.div
              className="portal-shockwave-ring"
              style={{ scale: ring1Scale, y: ring1Y, opacity: ring1Opacity }}
              aria-hidden="true"
            />
            <motion.div
              className="portal-shockwave-ring portal-shockwave-ring--soft"
              style={{ scale: ring2Scale, y: ring2Y, opacity: ring2Opacity }}
              aria-hidden="true"
            />
            <motion.div
              className="portal-light-bloom"
              style={{ scale: bloomScale, y: bloomY, opacity: bloomOpacity }}
              aria-hidden="true"
            />
            {PORTAL_MOTES.map((mote) => (
              <PortalMote key={mote.id} mote={mote} progress={smoothProgress} />
            ))}

            {/* Seamless Editorial Work Canvas Reveal */}
            <WorkSection
              isActive={isWorkActive}
              onBackToTop={() => navigateToSection('HOME', true)}
            />
          </HeroScrollProvider>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
