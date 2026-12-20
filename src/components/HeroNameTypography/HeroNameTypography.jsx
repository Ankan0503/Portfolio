import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useHeroScroll } from '../../context/HeroScrollContext';
import { useHeroParallax } from '../../context/HeroParallaxContext';
import './HeroNameTypography.css';

function EditorialWord({ text, variant }) {
  return (
    <div className={`hero-name__word hero-name__word--${variant}`}>
      {/* Soft grounded warm-obsidian depth shadow */}
      <span className="hero-name__extrusion" aria-hidden="true">
        {text}
      </span>

      {/* Warm ivory / italic amber title face */}
      <span className="hero-name__face" aria-hidden="true">
        {text}
      </span>
    </div>
  );
}

/**
 * Reusable HeroNameTypography component.
 * Renders "Ankan" (upper-left, layered behind character) and "Giri" (lower-right,
 * layered in the foreground across the character) with multi-plane 2.5D pointer
 * parallax and smooth scroll exit.
 */
export function HeroNameTypography({
  firstName = 'Ankan',
  lastName = 'Giri',
  part = 'both',
  className = '',
}) {
  const showFirst = part === 'both' || part === 'first';
  const showLast = part === 'both' || part === 'last';
  const layerClass = part === 'last' ? 'hero-name--foreground' : '';

  const heroScroll = useHeroScroll();
  const { px, py } = useHeroParallax();
  const fallback = useMotionValue(0);
  const progress = heroScroll ?? fallback;

  const isForeground = part === 'last';
  const x = useTransform(progress, [0, 0.52], ['0vw', isForeground ? '24vw' : '-24vw']);
  const scale = useTransform(progress, [0, 0.52], [1, isForeground ? 1.04 : 0.96]);
  const opacity = useTransform(progress, [0.06, isForeground ? 0.48 : 0.42], [1, 0]);

  // Distinct plane separation: Ankan sits behind portrait, Giri floats ahead
  const depthX = useTransform(px, [-1, 1], isForeground ? [-22, 22] : [11, -11]);
  const depthY = useTransform(py, [-1, 1], isForeground ? [-10, 10] : [7, -7]);

  return (
    <motion.section
      className={`hero-name ${layerClass} ${className}`.trim()}
      style={{ x, scale, opacity }}
      aria-label={showFirst ? `${firstName} ${lastName}` : undefined}
      aria-hidden={!showFirst ? true : undefined}
    >
      <motion.div
        className="hero-name__depth"
        style={{ x: depthX, y: depthY }}
      >
        {showFirst && (
          <h1 className="hero-name__sr-only">
            {firstName} {lastName}
          </h1>
        )}

        {showFirst && (
          <div className="hero-name__slot hero-name__slot--first">
            <EditorialWord text={firstName} variant="first" />
          </div>
        )}

        {showLast && (
          <div className="hero-name__slot hero-name__slot--last">
            <span className="hero-name__mobile-spacer" aria-hidden="true">
              {firstName}
            </span>
            <EditorialWord text={lastName} variant="last" />
          </div>
        )}
      </motion.div>
    </motion.section>
  );
}

export default HeroNameTypography;
