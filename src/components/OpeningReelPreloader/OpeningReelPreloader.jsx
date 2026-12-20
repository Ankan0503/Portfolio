import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { OldFilmOverlay } from '../HeroBackground/OldFilmOverlay';
import {
  isFilmAudioRunning,
  onFilmAudioStateChange,
  playGatePop,
  playReelChangeSound,
  primeFilmAudio,
  unlockFilmAudio,
} from '../AboutTransition/filmRollAudio';
import './OpeningReelPreloader.css';

const GREETINGS = [
  { text: 'নমস্কার', lang: 'Bengali', script: 'bn' },
  { text: 'नमस्ते', lang: 'Hindi', script: 'hi' },
  { text: 'Hello.', lang: 'English', script: 'en' },
  { text: 'Bonjour', lang: 'French', script: 'fr' },
  { text: 'こんにちは', lang: 'Japanese', script: 'ja' },
  { text: 'Hallo', lang: 'German', script: 'de' },
  { text: '안녕하세요', lang: 'Korean', script: 'ko' },
  { text: 'Hola', lang: 'Spanish', script: 'es' },
  { text: 'Ciao', lang: 'Italian', script: 'it' },
  { text: 'Olá', lang: 'Portuguese', script: 'pt' },
  { text: 'مرحبا', lang: 'Arabic', script: 'ar', rtl: true },
  { text: 'Привет', lang: 'Russian', script: 'ru' },
];

// Core images preloaded & decoded before lifting the curtain so animations stay lag-free
const CORE_IMAGES = [
  '/images/character.avif',
  '/images/ag-logo.avif',
  '/assets/projects/aether.avif',
  '/assets/projects/labzero.avif',
  '/assets/projects/mindbloom.avif',
  '/assets/projects/orca.avif',
  '/assets/aistudio/image_843e128b.avif',
  '/assets/resume/page-1.avif',
  '/assets/resume/page-2.avif',
];

const SLOW_HOLD_MS = 5500; // Shows 6 smooth greetings before sprint (~8.1s total w/ sprint & exit)
const SLOW_STEP_MS = 1000; // Calm, smooth greeting cadence while loading
const SLOW_NET_WARN_MS = 10500; // Show slow-internet warning if still loading past 10.5s
const HARD_CAP_MS = 22000; // Safety ceiling so visitors are never trapped on stalled requests

// Accelerating cut durations (ms) for the fast-paced movie-reel sprint (~1.55s total)
const SPRINT_DELAYS_MS = [210, 175, 145, 120, 98, 82, 70, 62, 56, 52, 50, 48, 48, 52, 68];

function preloadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finish, finish);
      } else {
        finish();
      }
    };
    img.onerror = finish;
    img.src = src;
    // Per-asset safety timeout so one slow file never stalls the counter
    setTimeout(finish, 14000);
  });
}

export function OpeningReelPreloader({ onReveal, onComplete }) {
  const [phase, setPhase] = useState('slow'); // 'slow' | 'sprint' | 'exiting' | 'done'
  const [greetingIdx, setGreetingIdx] = useState(0);
  const [loadProgress, setLoadProgress] = useState(0);
  const [slowWarning, setSlowWarning] = useState(false);
  const [audioReady, setAudioReady] = useState(() => isFilmAudioRunning());
  const [muted, setMuted] = useState(false);
  const [sprintFlash, setSprintFlash] = useState(0);
  const [jitter, setJitter] = useState({ x: 0, y: 0 });

  const startRef = useRef(performance.now());
  const loadedRef = useRef(false);
  const mutedRef = useRef(false);
  const phaseRef = useRef('slow');
  const greetingIdxRef = useRef(0);
  const hasAdvancedRef = useRef(false);
  const finishedRef = useRef(false);
  const reducedMotionRef = useRef(
    typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    greetingIdxRef.current = greetingIdx;
  }, [greetingIdx]);

  // Prime Web Audio unlock listeners and track real-time running state
  useEffect(() => {
    primeFilmAudio();
    return onFilmAudioStateChange((running) => {
      setAudioReady(running);
    });
  }, []);

  // Lock body scroll strictly while the opening curtain is active
  useEffect(() => {
    if (phase === 'done') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  const finishOpening = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (!mutedRef.current && !reducedMotionRef.current) {
      playGatePop(true);
    }
    setPhase('exiting');
    onReveal?.();
    setTimeout(() => {
      setPhase('done');
      onComplete?.();
    }, reducedMotionRef.current ? 320 : 620);
  }, [onReveal, onComplete]);

  // Real asset + webfont preloading progress
  useEffect(() => {
    let active = true;
    const total = CORE_IMAGES.length + 2; // + fonts.ready + window.load
    let completed = 0;

    const bump = () => {
      if (!active) return;
      completed += 1;
      const pct = Math.min(100, Math.round((completed / total) * 100));
      setLoadProgress(pct);
      if (completed >= total) {
        loadedRef.current = true;
      }
    };

    // 1. Preload & decode core site images
    CORE_IMAGES.forEach((src) => {
      preloadImage(src).then(bump);
    });

    // 2. Wait for Google Fonts (Instrument Serif + native scripts)
    if (document.fonts?.ready) {
      document.fonts.ready.then(bump, bump);
    } else {
      bump();
    }

    // 3. Wait for document load event
    if (document.readyState === 'complete') {
      bump();
    } else {
      const onLoad = () => bump();
      window.addEventListener('load', onLoad, { once: true });
      return () => {
        active = false;
        window.removeEventListener('load', onLoad);
      };
    }

    return () => {
      active = false;
    };
  }, []);

  // Slow-internet warning & hard safety release timer
  useEffect(() => {
    const warnTimer = setTimeout(() => {
      if (!loadedRef.current && phaseRef.current === 'slow') {
        setSlowWarning(true);
      }
    }, SLOW_NET_WARN_MS);

    const capTimer = setTimeout(() => {
      loadedRef.current = true;
      setLoadProgress(100);
    }, HARD_CAP_MS);

    return () => {
      clearTimeout(warnTimer);
      clearTimeout(capTimer);
    };
  }, []);

  // Reduced-motion calm path: brief hold on Bengali greeting, then clean fade
  useEffect(() => {
    if (!reducedMotionRef.current) return undefined;
    const check = setInterval(() => {
      const elapsed = performance.now() - startRef.current;
      if ((loadedRef.current && elapsed >= 1200) || elapsed >= 3000) {
        clearInterval(check);
        finishOpening();
      }
    }, 120);
    return () => clearInterval(check);
  }, [finishOpening]);

  // Phase 1: Graceful slow greeting transitions until BOTH 100% loaded AND min hold elapsed
  useEffect(() => {
    if (reducedMotionRef.current || phase !== 'slow') return undefined;

    let cancelled = false;
    let timerId = null;

    const scheduleNext = () => {
      timerId = setTimeout(() => {
        if (cancelled || phaseRef.current !== 'slow') return;

        const elapsed = performance.now() - startRef.current;
        if (loadedRef.current && elapsed >= SLOW_HOLD_MS) {
          setSlowWarning(false);
          setPhase('sprint');
          return;
        }

        hasAdvancedRef.current = true;
        setGreetingIdx((prev) => (prev + 1) % GREETINGS.length);
        scheduleNext();
      }, SLOW_STEP_MS);
    };

    scheduleNext();

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [phase]);

  // Phase 2: Fast-paced accelerating reel sprint once website is 100% ready
  useEffect(() => {
    if (reducedMotionRef.current || phase !== 'sprint') return undefined;

    let cancelled = false;
    let step = 0;
    let timerId = null;
    let cursor = greetingIdxRef.current;

    const runStep = () => {
      if (cancelled || phaseRef.current !== 'sprint') return;
      if (step >= SPRINT_DELAYS_MS.length) {
        setJitter({ x: 0, y: 0 });
        setSprintFlash(0);
        finishOpening();
        return;
      }

      const progressRatio = step / Math.max(1, SPRINT_DELAYS_MS.length - 1);
      // Last frame lands briefly back on Nomoskar for a poetic bookend
      cursor =
        step === SPRINT_DELAYS_MS.length - 1
          ? 0
          : (cursor + 1) % GREETINGS.length;

      setGreetingIdx(cursor);
      setSprintFlash(step % 2 === 0 ? 0.65 + progressRatio * 0.35 : 0.25);
      setJitter({
        x: Math.round((Math.random() - 0.5) * (6 + progressRatio * 10)),
        y: Math.round((Math.random() - 0.5) * (4 + progressRatio * 8)),
      });

      // Rapid-fire escalating projector clacks
      playReelChangeSound(0.68 + progressRatio * 0.32, mutedRef.current);

      const delay = SPRINT_DELAYS_MS[step];
      step += 1;
      timerId = setTimeout(runStep, delay);
    };

    runStep();

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [phase, finishOpening]);

  const handleToggleSound = async () => {
    if (!isFilmAudioRunning()) {
      const ok = await unlockFilmAudio();
      setAudioReady(ok);
      setMuted(false);
      if (ok) {
        playReelChangeSound(0.45, false);
      }
      return;
    }
    setMuted((prev) => {
      const next = !prev;
      if (!next) {
        playReelChangeSound(0.42, false);
      }
      return next;
    });
  };

  const handleSkip = () => {
    finishOpening();
  };

  if (phase === 'done') return null;

  const current = GREETINGS[greetingIdx];
  const isSprint = phase === 'sprint';
  const displayPct = isSprint || phase === 'exiting' ? 100 : loadProgress;

  return (
    <motion.div
      className={`reel-loader ${isSprint ? 'reel-loader--sprint' : ''}`.trim()}
      role="status"
      aria-live="polite"
      aria-label="Loading Ankan Giri portfolio"
      initial={{ opacity: 1 }}
      animate={
        phase === 'exiting'
          ? { opacity: 0, scale: 1.035 }
          : { opacity: 1, scale: 1 }
      }
      transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Ambient tungsten projector glow behind the wordmark */}
      <div className="reel-loader__glow" aria-hidden="true" />

      {/* Brief warm film-burn flash pulsing on rapid sprint cuts */}
      {isSprint && (
        <div
          className="reel-loader__sprint-flash"
          style={{ opacity: sprintFlash }}
          aria-hidden="true"
        />
      )}

      {/* Authentic 16fps vintage film grain, scratches & dust overlay */}
      <div className="reel-loader__film" aria-hidden="true">
        <OldFilmOverlay className="reel-loader__film-canvas" />
      </div>

      {/* Subtle brass viewfinder corners matching the Hero title card */}
      <span className="reel-loader__corner reel-loader__corner--tl" aria-hidden="true" />
      <span className="reel-loader__corner reel-loader__corner--tr" aria-hidden="true" />
      <span className="reel-loader__corner reel-loader__corner--bl" aria-hidden="true" />
      <span className="reel-loader__corner reel-loader__corner--br" aria-hidden="true" />

      {/* Top quiet header strip */}
      <div className="reel-loader__top">
        <span className="reel-loader__meta">Ankan Giri</span>
        <span className="reel-loader__meta">35mm · 24fps</span>
      </div>

      {/* Center greeting stage */}
      <div className="reel-loader__stage">
        {isSprint ? (
          <div
            className="reel-loader__word-wrap reel-loader__word-wrap--sprint"
            style={{
              transform: `translate3d(${jitter.x}px, ${jitter.y}px, 0)`,
            }}
          >
            <span
              className={`reel-loader__word reel-loader__word--${current.script}`}
              dir={current.rtl ? 'rtl' : 'ltr'}
            >
              {current.text}
            </span>
            <span className="reel-loader__lang">{current.lang}</span>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={current.script}
              className="reel-loader__word-wrap"
              initial={{ opacity: 0, y: 16, filter: 'blur(4px)' }}
              animate={{
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
                transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
              }}
              exit={{
                opacity: 0,
                y: -14,
                filter: 'blur(4px)',
                transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
              }}
              onAnimationStart={(definition) => {
                // Only fire the reel click when the NEW incoming word actually appears (never on exit)
                if (definition && typeof definition === 'object' && definition.opacity === 1 && hasAdvancedRef.current) {
                  playReelChangeSound(0.42, mutedRef.current);
                }
              }}
            >
              <span
                className={`reel-loader__word reel-loader__word--${current.script}`}
                dir={current.rtl ? 'rtl' : 'ltr'}
              >
                {current.text}
              </span>
              <span className="reel-loader__lang">{current.lang}</span>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Bottom film-leader exposure bar, slow-connection notice & sound/skip controls */}
      <div className="reel-loader__bottom">
        <div className="reel-loader__progress-group">
          <div className="reel-loader__track" aria-hidden="true">
            <div
              className="reel-loader__fill"
              style={{ transform: `scaleX(${displayPct / 100})` }}
            />
          </div>
          <div className="reel-loader__progress-row">
            <span className="reel-loader__status-text">
              {isSprint ? 'Rolling' : slowWarning ? 'Slow connection detected — still loading' : 'Preparing the reel'}
            </span>
            <span className="reel-loader__pct">{String(displayPct).padStart(3, '0')}%</span>
          </div>
          {slowWarning && !isSprint && (
            <button
              type="button"
              className="reel-loader__enter-now"
              onClick={handleSkip}
            >
              Enter site now
            </button>
          )}
        </div>

        <div className="reel-loader__controls">
          <button
            type="button"
            className="reel-loader__ctrl-btn"
            onClick={handleToggleSound}
            aria-label={audioReady && !muted ? 'Mute reel sound' : 'Enable reel sound'}
          >
            {!audioReady ? 'Sound on' : muted ? 'Unmute' : 'Mute'}
          </button>
          <span className="reel-loader__sep" aria-hidden="true">·</span>
          <button
            type="button"
            className="reel-loader__ctrl-btn"
            onClick={handleSkip}
          >
            Skip
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default OpeningReelPreloader;
