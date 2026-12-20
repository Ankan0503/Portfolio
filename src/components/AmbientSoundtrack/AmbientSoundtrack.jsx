import { useCallback, useEffect, useRef, useState } from 'react';
import { VolumeX } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import './AmbientSoundtrack.css';

const TRACK_SRC = '/assets/audio/yeh-raaten-ambient.m4a';

// Fixed gentle cinema background gain. Track is already mastered to -20.5 LUFS
// with a tight 2.1 LU range so soft and full phrases sound remarkably even.
const TARGET_VOLUME = 0.36;
const FADE_IN_MS = 1800;
const FADE_OUT_MS = 420;

export function AmbientSoundtrack({ isActive = false }) {
  const [muted, setMuted] = useState(false); // ON by default as requested
  const [isPlaying, setIsPlaying] = useState(false);
  const [awaitingGesture, setAwaitingGesture] = useState(false);

  const audioRef = useRef(null);
  const fadeRafRef = useRef(null);
  const mutedRef = useRef(false);
  const activeRef = useRef(isActive);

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
        // Gentle cubic ease-out for velvety cinema fade
        const eased = 1 - Math.pow(1 - t, 3);
        const nextVol = startVol + (target - startVol) * eased;
        audio.volume = Math.max(0, Math.min(1, nextVol));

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

  // Start playing softly once the home screen becomes active (after the opening reel)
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
      // Ignore clicks directly on the soundtrack toggle itself — its onClick handles it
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

  // Keep local playing indicator synced with native audio events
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

    // If browser autoplay paused it while default-ON, clicking starts it immediately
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

  const label = muted ? 'Muted' : awaitingGesture ? 'Sound on' : isPlaying ? 'Mute' : 'Sound';
  const ariaLabel = muted
    ? 'Unmute background music: Yeh Raaten Yeh Mausam'
    : awaitingGesture
      ? 'Play background music: Yeh Raaten Yeh Mausam'
      : 'Mute background music: Yeh Raaten Yeh Mausam';

  return (
    <>
      <audio
        ref={audioRef}
        src={TRACK_SRC}
        preload="metadata"
        loop
        playsInline
        aria-hidden="true"
      />

      <AnimatePresence>
        {isActive && (
          <motion.button
            type="button"
            className={`ambient-sound ${
              muted
                ? 'ambient-sound--muted'
                : awaitingGesture
                  ? 'ambient-sound--waiting'
                  : ''
            }`.trim()}
            onClick={handleToggle}
            aria-label={ariaLabel}
            aria-pressed={!muted && isPlaying}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
          >
            {muted ? (
              <VolumeX size={12} strokeWidth={1.9} className="ambient-sound__icon" aria-hidden="true" />
            ) : awaitingGesture ? (
              <span className="ambient-sound__dot" aria-hidden="true" />
            ) : (
              <span className="ambient-sound__eq" aria-hidden="true">
                <span className="ambient-sound__bar" />
                <span className="ambient-sound__bar" />
                <span className="ambient-sound__bar" />
              </span>
            )}
            <span className="ambient-sound__label">{label}</span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}

export default AmbientSoundtrack;
