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
  AmbientSoundtrack,
  AvailabilityStatus,
  Character,
  HeroBackground,
  HeroIntro,
  HeroNameTypography,
  Navbar,
  OpeningReelPreloader,
  ScrollIndicator,
  SocialLinks,
  AboutSection,
  AboutTransition,
  ContactTransition,
  ContactSection,
  WorkBackground,
  WorkSection,
} from './components';

const PORTAL_MOTES = [
  { id: 1, left: '46%', top: '42%', size: 'clamp(8px, 0.9vw, 18px)', dx: '-14vw', dy: '-16svh', peak: 0.34 },
  { id: 2, left: '53%', top: '38%', size: 'clamp(10px, 1.1vw, 24px)', dx: '16vw', dy: '-19svh', peak: 0.42 },
  { id: 3, left: '48%', top: '47%', size: 'clamp(7px, 0.75vw, 16px)', dx: '-18vw', dy: '10svh', peak: 0.48 },
  { id: 4, left: '55%', top: '44%', size: 'clamp(12px, 1.3vw, 28px)', dx: '19vw', dy: '14svh', peak: 0.38 },
  { id: 5, left: '42%', top: '36%', size: 'clamp(6px, 0.7vw, 14px)', dx: '-11vw', dy: '-22svh', peak: 0.52 },
  { id: 6, left: '58%', top: '34%', size: 'clamp(9px, 1vw, 20px)', dx: '14vw', dy: '-23svh', peak: 0.46 },
  { id: 7, left: '50%', top: '52%', size: 'clamp(11px, 1.2vw, 26px)', dx: '3vw', dy: '21svh', peak: 0.44 },
  { id: 8, left: '44%', top: '50%', size: 'clamp(8px, 0.8vw, 17px)', dx: '-16vw', dy: '18svh', peak: 0.56 },
];

function PortalMote({ mote, progress }) {
  const x = useTransform(progress, [0.12, 0.85], ['0vw', mote.dx]);
  const y = useTransform(progress, [0.12, 0.85], ['0svh', mote.dy]);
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
  const [isWorkActive, setIsWorkActive] = useState(false);
  const [homeReady, setHomeReady] = useState(false);

  const stageRef = useRef(null);
  const heroMorphRef = useRef(null);
  const aboutTransitionRef = useRef(null);
  const aboutSectionRef = useRef(null);
  const contactTransitionRef = useRef(null);
  const contactSectionRef = useRef(null);
  const scrollAnimationRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: heroMorphRef,
    offset: ['start start', 'end end'],
  });

  const { scrollYProgress: aboutScrollProgress } = useScroll({
    target: aboutTransitionRef,
    offset: ['start end', 'end end'],
  });

  const { scrollYProgress: contactScrollProgress } = useScroll({
    target: contactTransitionRef,
    offset: ['start end', 'end end'],
  });

  // Low-latency spring smooths discrete wheel steps without sluggish lag
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 340,
    damping: 36,
    mass: 0.45,
    restDelta: 0.001,
  });

  // GPU-composited warm-to-ivory backdrop overlay (avoids main-thread backgroundColor repaints)
  const warmBackdropOpacity = useTransform(smoothProgress, [0.08, 0.45, 0.78], [0, 0.78, 1]);

  // Expanding solar shockwave rings + sunlit peach-ivory bloom rising smoothly upward
  const ring1Scale = useTransform(smoothProgress, [0.1, 0.68], [0.42, 2.8]);
  const ring1Y = useTransform(smoothProgress, [0.1, 0.68], ['0svh', '-14svh']);
  const ring1Opacity = useTransform(smoothProgress, [0.1, 0.34, 0.66], [0, 0.85, 0]);

  const ring2Scale = useTransform(smoothProgress, [0.2, 0.82], [0.28, 3.0]);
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

  // Sync Navbar active state and pointer-events gating cleanly across HOME, WORK, and ABOUT
  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const workView = latest >= 0.55;
    setIsWorkActive((prev) => (prev !== workView ? workView : prev));

    const contactEl = contactSectionRef.current;
    const aboutEl = aboutSectionRef.current;
    const inContact =
      contactEl && contactEl.getBoundingClientRect().top <= window.innerHeight * 0.35;
    const inAbout =
      aboutEl && aboutEl.getBoundingClientRect().top <= window.innerHeight * 0.25;
    const next = inContact ? 'CONTACT' : inAbout ? 'ABOUT' : workView ? 'WORK' : 'HOME';
    setActiveSection((prev) => (prev !== next ? next : prev));
  });

  useEffect(() => {
    const onScroll = () => {
      const contactEl = contactSectionRef.current;
      const aboutEl = aboutSectionRef.current;
      if (contactEl && contactEl.getBoundingClientRect().top <= window.innerHeight * 0.35) {
        setActiveSection((prev) => (prev !== 'CONTACT' ? 'CONTACT' : prev));
      } else if (aboutEl && aboutEl.getBoundingClientRect().top <= window.innerHeight * 0.25) {
        setActiveSection((prev) => (prev !== 'ABOUT' ? 'ABOUT' : prev));
      } else if (scrollYProgress.get() >= 0.55) {
        setActiveSection((prev) => (prev !== 'WORK' ? 'WORK' : prev));
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [scrollYProgress]);

  const smoothScrollToSection = useCallback(
    (hashId) => {
      if (typeof window === 'undefined' || !heroMorphRef.current) return;

      const maxMorphScroll = Math.max(0, heroMorphRef.current.offsetHeight - window.innerHeight);
      let targetY = maxMorphScroll;
      if (hashId === 'home') {
        targetY = 0;
      } else if (hashId === 'about' && aboutSectionRef.current) {
        targetY = aboutSectionRef.current.getBoundingClientRect().top + window.scrollY;
      } else if (hashId === 'contact' && contactSectionRef.current) {
        targetY = contactSectionRef.current.getBoundingClientRect().top + window.scrollY;
      }

      stopScrollAnimation();

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        window.scrollTo(0, targetY);
        return;
      }

      scrollAnimationRef.current = animate(window.scrollY, targetY, {
        duration: hashId === 'about' || hashId === 'contact' ? 2.15 : 1.65,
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
    (section) => {
      setActiveSection(section);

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
      <OpeningReelPreloader onReveal={() => setHomeReady(true)} />
      <AmbientSoundtrack
        isActive={homeReady}
        isLightSurface={activeSection === 'WORK'}
      />
      <div ref={stageRef} className="portfolio-cinema-stage">
        <div ref={heroMorphRef} className="portfolio-morph-sentinel" aria-hidden="true" />
        <div id="home" className="portfolio-cinema-anchor portfolio-cinema-anchor--home" />
        <div id="work" className="portfolio-cinema-anchor portfolio-cinema-anchor--work" />

        <div
          className={`portfolio-cinema-viewport ${isWorkActive ? 'portfolio-cinema-viewport--work' : ''}`.trim()}
        >
          <motion.div
            className="portfolio-cinema-warm-backdrop"
            style={{ opacity: warmBackdropOpacity }}
            aria-hidden="true"
          />
          <HeroScrollProvider value={smoothProgress}>
            <HeroBackground>
              <Navbar
                initialActive={activeSection}
                onNavigate={(item) => navigateToSection(item, false)}
              />
              <AvailabilityStatus />
              <HeroNameTypography part="first" />
              <Character />
              <HeroNameTypography part="last" />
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

            {/* Seamless Editorial Work Background Canvas */}
            <WorkBackground isActive={isWorkActive} />
          </HeroScrollProvider>
        </div>

        {/* Scrolling Editorial Work / Projects Showcase */}
        <WorkSection
          isActive={isWorkActive}
          onBackToTop={() => navigateToSection('HOME', true)}
        />

        {/* 3D cinema film roll transition opening directly into About with zero gap */}
        <AboutTransition
          transitionRef={aboutTransitionRef}
          scrollProgress={aboutScrollProgress}
        />

        {/* Darkroom About section popping up right where the film roll locks */}
        <AboutSection
          sectionRef={aboutSectionRef}
          revealProgress={aboutScrollProgress}
        />

        {/* Overhead tungsten desk-lamp descent revealing the 3D writing desk */}
        <ContactTransition
          transitionRef={contactTransitionRef}
          scrollProgress={contactScrollProgress}
        />

        {/* Final Reel: 3D Airmail Dispatch Contact section & cinema end credits */}
        <ContactSection
          sectionRef={contactSectionRef}
          onBackToTop={() => navigateToSection('HOME', true)}
        />
      </div>
    </MotionConfig>
  );
}
