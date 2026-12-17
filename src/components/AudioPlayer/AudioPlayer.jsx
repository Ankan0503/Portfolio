import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';
import './AudioPlayer.css';

const DEFAULT_TRACK_SRC = '/audio/ashke.mp3';

/**
 * Ambient background audio player with a minimal mute/unmute toggle.
 * Starts muted by default; clicking unmute starts/resumes playback.
 */
export function AudioPlayer({
  src = DEFAULT_TRACK_SRC,
  title = 'Ashke',
  className = '',
}) {
  const audioRef = useRef(null);
  const [isMuted, setIsMuted] = useState(true);
  const [hasError, setHasError] = useState(false);

  const heroScroll = useHeroScroll();
  const fallback = useMotionValue(0);
  const progress = heroScroll ?? fallback;

  const y = useTransform(progress, [0, 0.28], [0, -24]);
  const opacity = useTransform(progress, [0.02, 0.26], [1, 0]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = isMuted;
    audio.volume = 0.65;
  }, [isMuted]);

  const handleToggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isMuted) {
      audio.muted = false;
      audio.volume = 0.65;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setHasError(false);
            setIsMuted(false);
          })
          .catch(() => {
            setHasError(true);
            setIsMuted(false);
          });
      } else {
        setIsMuted(false);
      }
    } else {
      audio.muted = true;
      audio.pause();
      setIsMuted(true);
    }
  };

  return (
    <motion.div className={`hero-audio ${className}`.trim()} style={{ y, opacity }}>
      <audio
        ref={audioRef}
        src={src}
        loop
        preload="auto"
        muted={isMuted}
        onError={() => setHasError(true)}
      />
      <button
        type="button"
        className={`hero-audio__btn ${!isMuted ? 'hero-audio__btn--active' : ''}`.trim()}
        onClick={handleToggleMute}
        aria-pressed={!isMuted}
        aria-label={isMuted ? `Unmute ${title} audio` : `Mute ${title} audio`}
        title={
          hasError
            ? 'Add ashke.mp3 to public/audio/ashke.mp3'
            : isMuted
              ? `Play ${title}`
              : `Mute ${title}`
        }
      >
        {isMuted ? (
          <VolumeX size={16} strokeWidth={2} aria-hidden="true" />
        ) : (
          <Volume2 size={16} strokeWidth={2} aria-hidden="true" />
        )}
        <span className="hero-audio__label">
          {isMuted ? 'MUTED' : title.toUpperCase()}
        </span>
      </button>
    </motion.div>
  );
}

export default AudioPlayer;
