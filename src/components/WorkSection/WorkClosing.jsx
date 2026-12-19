import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { MagneticButton } from './MagneticButton';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];
const CLOSING_WORDS = ['END', 'OF', 'REEL.'];

export function WorkClosing({ onBackToTop }) {
  const prefersReduced = useReducedMotion();

  return (
    <footer className="reel-closing" aria-label="End of project archive">
      <div className="reel-closing__inner">
        <h3 className="reel-closing__headline">
          {CLOSING_WORDS.map((word, index) => (
            <span key={word} className="reel-closing__word-mask">
              <motion.span
                className={`reel-closing__word ${index === CLOSING_WORDS.length - 1 ? 'is-accent' : ''}`}
                initial={prefersReduced ? { opacity: 1, y: '0%' } : { opacity: 0, y: '108%' }}
                whileInView={{ opacity: 1, y: '0%' }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{
                  duration: 0.72,
                  delay: 0.05 + index * 0.09,
                  ease: EDITORIAL_EASE,
                }}
              >
                {word}
              </motion.span>
            </span>
          ))}
        </h3>

        <div className="reel-closing__bar">
          <p className="reel-closing__meta">
            <span className="reel-closing__confetti" aria-hidden="true">
              <i style={{ backgroundColor: '#FFB703' }} />
              <i style={{ backgroundColor: '#FF6B8B' }} />
              <i style={{ backgroundColor: '#40B083' }} />
            </span>
            <span>03 PROJECTS</span>
            <span aria-hidden="true">/</span>
            <span>01 CREATIVE JOURNEY</span>
          </p>

          {onBackToTop && (
            <MagneticButton
              className="reel-closing__top-btn"
              onClick={onBackToTop}
              ariaLabel="Back to top"
            >
              <span>Back to top</span>
              <span className="reel-closing__top-circle" aria-hidden="true">
                <ArrowUp size={15} strokeWidth={2} />
              </span>
            </MagneticButton>
          )}
        </div>
      </div>
    </footer>
  );
}

export default WorkClosing;
