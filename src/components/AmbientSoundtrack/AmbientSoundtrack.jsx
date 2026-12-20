import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import './AmbientSoundtrack.css';

const TRACK_SRC = '/assets/audio/yeh-raaten-ambient.m4a';
const TRACK_TITLE = 'Yeh Raaten Yeh Mausam';

// Fixed gentle cinema background gain (0–100 via VITE_BG_MUSIC_VOLUME, default 36).
// Track is already loudness-leveled to ~-20 LUFS with a tight 2.1 LU range.
const DEFAULT_VOLUME_PCT = 36;
const rawEnvVolume = import.meta.env.VITE_BG_MUSIC_VOLUME;
const parsedVolumePct =
  rawEnvVolume !== undefined && String(rawEnvVolume).trim() !== ''
    ? Number(rawEnvVolume)
    : DEFAULT_VOLUME_PCT;
const TARGET_VOLUME = Number.isFinite(parsedVolumePct)
  ? Math.max(0, Math.min(100, parsedVolumePct)) / 100
  : DEFAULT_VOLUME_PCT / 100;
const FADE_IN_MS = 1800;
const FADE_OUT_MS = 420;

export function AmbientSoundtrack({ isActive = false, isLightSurface = false }) {
  const [muted, setMuted] = useState(false); // ON by default as requested
  const [isPlaying, setIsPlaying] = useState(false);
  const [awaitingGesture, setAwaitingGesture] = useState(false);

  const audioRef = useRef(null);
  const fadeRafRef = useRef(null);
  const mutedRef = useRef(false);
  const activeRef = useRef(isActive);
  const preUnlockedRef = useRef(false);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    activeRef.current = isActive;
  }, [isActive]);

  const cancelFade = useCallback(() => {
    if (fadeRafRef.current) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
  }, []);

  const fadeTo = useCallback(
    (audio, target, durationMs, onDone) => {
      cancelFade();
      const startVol = audio.volume;
      const startTime = performance.now();

      const step = (now) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        // Smooth cubic ease-out cinema fade
        const eased = 1 - Math.pow(1 - t, 3);
        audio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * eased));

        if (t < 1) {
          fadeRafRef.current = requestAnimationFrame(step);
        } else {
          fadeRafRef.current = null;
          onDone?.();
        }
      };

      fadeRafRef.current = requestAnimationFrame(step);
    },
    [cancelFade],
  );

  const attemptPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || mutedRef.current || !activeRef.current) return Promise.resolve(false);

    audio.volume = Math.min(audio.volume, 0.01);
    const playPromise = audio.play();
    if (!playPromise || typeof playPromise.then !== 'function') {
      setIsPlaying(true);
      setAwaitingGesture(false);
      fadeTo(audio, TARGET_VOLUME, FADE_IN_MS);
      return Promise.resolve(true);
    }

    return playPromise
      .then(() => {
        if (mutedRef.current) {
          audio.pause();
          setIsPlaying(false);
          return false;
        }
        setIsPlaying(true);
        setAwaitingGesture(false);
        fadeTo(audio, TARGET_VOLUME, FADE_IN_MS);
        return true;
      })
      .catch(() => {
        setIsPlaying(false);
        setAwaitingGesture(true);
        return false;
      });
  }, [fadeTo]);

  // Silently prime/unlock HTMLMediaElement on the first interaction even during the
  // opening preloader (e.g., clicking Skip / Sound on) so the song begins immediately
  // without needing a second click once the Home screen opens.
  useEffect(() => {
    if (isActive || preUnlockedRef.current) return undefined;

    const unlockSilently = () => {
      if (preUnlockedRef.current || activeRef.current) return;
      const audio = audioRef.current;
      if (!audio) return;
      preUnlockedRef.current = true;
      audio.volume = 0;
      const p = audio.play();
      if (p?.then) {
        p.then(() => {
          if (!activeRef.current) {
            audio.pause();
            audio.currentTime = 0;
          }
        }).catch(() => {
          preUnlockedRef.current = false;
        });
      }
    };

    window.addEventListener('pointerdown', unlockSilently, { passive: true, once: true });
    window.addEventListener('keydown', unlockSilently, { passive: true, once: true });
    window.addEventListener('touchstart', unlockSilently, { passive: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockSilently);
      window.removeEventListener('keydown', unlockSilently);
      window.removeEventListener('touchstart', unlockSilently);
    };
  }, [isActive]);

  // Start playing softly once the Home screen reveals
  useEffect(() => {
    if (!isActive || muted) return undefined;

    let cancelled = false;
    let gestureAttached = false;

    const removeGestureListeners = () => {
      if (!gestureAttached) return;
      gestureAttached = false;
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
    };

    const handleFirstGesture = (event) => {
      if (event.target?.closest?.('.ambient-sound')) return;
      if (cancelled || mutedRef.current) {
        removeGestureListeners();
        return;
      }
      removeGestureListeners();
      attemptPlay();
    };

    attemptPlay().then((started) => {
      if (!started && !cancelled && !mutedRef.current) {
        gestureAttached = true;
        window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
        window.addEventListener('keydown', handleFirstGesture, { passive: true });
        window.addEventListener('touchstart', handleFirstGesture, { passive: true });
      }
    });

    return () => {
      cancelled = true;
      removeGestureListeners();
    };
  }, [isActive, muted, attemptPlay]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      cancelFade();
    };
  }, [cancelFade]);

  const handleToggle = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!muted && awaitingGesture) {
      attemptPlay();
      return;
    }

    if (muted) {
      setMuted(false);
      mutedRef.current = false;
      audio.volume = 0;
      const playPromise = audio.play();
      if (playPromise?.then) {
        playPromise
          .then(() => {
            setIsPlaying(true);
            setAwaitingGesture(false);
            fadeTo(audio, TARGET_VOLUME, 950);
          })
          .catch(() => {
            setAwaitingGesture(true);
          });
      }
    } else {
      setMuted(true);
      mutedRef.current = true;
      setAwaitingGesture(false);
      fadeTo(audio, 0, FADE_OUT_MS, () => {
        audio.pause();
        setIsPlaying(false);
      });
    }
  };

  const stateClass = muted
    ? 'ambient-sound--muted'
    : awaitingGesture
      ? 'ambient-sound--waiting'
      : isPlaying
        ? 'ambient-sound--playing'
        : '';

  const restLabel = muted ? 'Muted' : awaitingGesture ? 'Tap to play' : 'Now playing';
  const hoverLabel = muted ? 'Unmute' : awaitingGesture ? 'Play track' : 'Mute track';
  const ariaLabel = muted
    ? `Unmute background song: ${TRACK_TITLE}`
    : awaitingGesture
      ? `Play background song: ${TRACK_TITLE}`
      : `Mute background song: ${TRACK_TITLE}`;

  return (
    <>
      <audio
        ref={audioRef}
        src={TRACK_SRC}
        preload={isActive ? 'auto' : 'metadata'}
        loop
        playsInline
        aria-hidden="true"
      />

      <AnimatePresence>
        {isActive && (
          <motion.button
            type="button"
            className={`ambient-sound ${stateClass} ${isLightSurface ? 'ambient-sound--light' : ''}`.trim()}
            onClick={handleToggle}
            aria-label={ariaLabel}
            aria-pressed={!muted && isPlaying}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1], delay: 0.12 }}
          >
            <span className="ambient-sound__disc-wrap" aria-hidden="true">
              {awaitingGesture && !muted && <span className="ambient-sound__pulse-ring" />}
              <span className="ambient-sound__disc">
                <svg className="ambient-sound__grooves" viewBox="0 0 36 36" fill="none">
                  <circle cx="18" cy="18" r="14.5" stroke="var(--as-groove)" strokeWidth="0.6" />
                  <circle cx="18" cy="18" r="11.5" stroke="var(--as-groove)" strokeWidth="0.5" strokeDasharray="18 8" />
                  <circle cx="18" cy="18" r="8.5" stroke="var(--as-groove)" strokeWidth="0.5" />
                  <circle cx="18" cy="18" r="5" fill="#d99a54" fillOpacity="0.9" />
                  <circle cx="18" cy="18" r="1.4" fill="#17120e" />
                </svg>
              </span>
              <span className="ambient-sound__icon-overlay">
                {muted ? (
                  <VolumeX size={13} strokeWidth={2} />
                ) : awaitingGesture ? (
                  <Play size={12} strokeWidth={2.2} fill="currentColor" style={{ marginLeft: 1 }} />
                ) : (
                  <Volume2 size={13} strokeWidth={2} />
                )}
              </span>
            </span>

            <span className="ambient-sound__meta">
              <span className="ambient-sound__status">
                <span className="ambient-sound__status-rest">{restLabel}</span>
                <span className="ambient-sound__status-hover">{hoverLabel}</span>
              </span>
              <span className="ambient-sound__title">{TRACK_TITLE}</span>
            </span>

            <span className="ambient-sound__eq" aria-hidden="true">
              <span className="ambient-sound__bar" />
              <span className="ambient-sound__bar" />
              <span className="ambient-sound__bar" />
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}

export default AmbientSoundtrack;
