import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Github, X } from 'lucide-react';
import { LiveSitePreview } from './previews/LiveSitePreview';

export function ExpandedFrameOverlay({
  projects,
  expandedIndex,
  onClose,
  onSwitchIndex,
}) {
  const containerRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const isOpen = expandedIndex !== null && expandedIndex >= 0;
  const project = isOpen ? projects[expandedIndex] : null;

  // Lock body scroll & handle keyboard navigation while expanded
  useEffect(() => {
    if (!isOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowRight' && expandedIndex < projects.length - 1) {
        onSwitchIndex(expandedIndex + 1);
      } else if (event.key === 'ArrowLeft' && expandedIndex > 0) {
        onSwitchIndex(expandedIndex - 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, expandedIndex, projects.length, onClose, onSwitchIndex]);

  const totalLabel = String(projects.length).padStart(2, '0');

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="expanded-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.01 : 0.28 }}
          onClick={onClose}
          role="presentation"
        >
          <motion.div
            ref={containerRef}
            className="expanded-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="expanded-frame-title"
            initial={
              prefersReduced
                ? { opacity: 1 }
                : {
                    opacity: 0,
                    scale: 0.88,
                    clipPath: 'inset(6% 6% 6% 6% round 18px)',
                  }
            }
            animate={
              prefersReduced
                ? { opacity: 1 }
                : {
                    opacity: 1,
                    scale: 1,
                    clipPath: 'inset(0% 0% 0% 0% round 18px)',
                  }
            }
            exit={
              prefersReduced
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    scale: 0.9,
                    clipPath: 'inset(6% 6% 6% 6% round 18px)',
                  }
            }
            transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Cinema Frame Bar */}
            <div className="expanded-sheet__top">
              <div className="expanded-sheet__kicker">
                <span className="reel-rec-dot" aria-hidden="true" />
                <span>REEL 001</span>
                <span aria-hidden="true">·</span>
                <span className="is-orange">FRAME {project.number}</span>
                <span aria-hidden="true">·</span>
                <span>{project.frameLabel}</span>
              </div>

              <button
                type="button"
                className="expanded-sheet__close"
                onClick={onClose}
                aria-label="Close expanded project showcase"
              >
                <span>Back to reel</span>
                <X size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            {/* Body Split: Typography Left + Real Homepage Screenshot / Live Site Right */}
            <div className="expanded-sheet__grid">
              <motion.div
                key={`info-${project.id}`}
                className="expanded-sheet__details"
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              >
                <h3 id="expanded-frame-title" className="expanded-sheet__title">
                  {project.title}
                </h3>

                <p className="expanded-sheet__description">{project.overview}</p>

                <ul className="expanded-sheet__highlights">
                  {project.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>

                <div className="expanded-sheet__tags">
                  {project.technologies.map((tech) => (
                    <span key={tech} className="expanded-sheet__tag">
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="expanded-sheet__actions">
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="expanded-sheet__cta"
                    >
                      <span>Live Demo</span>
                      <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
                    </a>
                  )}
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`expanded-sheet__cta ${project.liveUrl ? 'is-ghost' : ''}`}
                    >
                      <Github size={15} strokeWidth={2} aria-hidden="true" />
                      <span>GitHub Repo</span>
                    </a>
                  )}
                </div>
              </motion.div>

              <div className="expanded-sheet__preview-wrap">
                <LiveSitePreview key={`live-${project.id}`} project={project} />
              </div>
            </div>

            {/* Bottom Frame Switcher inside Expanded Lightbox */}
            <div className="expanded-sheet__footer">
              <button
                type="button"
                className="expanded-sheet__nav-btn"
                disabled={expandedIndex === 0}
                onClick={() => onSwitchIndex(expandedIndex - 1)}
              >
                <ArrowLeft size={15} strokeWidth={1.9} aria-hidden="true" />
                <span>Previous Frame</span>
              </button>

              <span className="expanded-sheet__index">
                {project.number} / {totalLabel}
              </span>

              <button
                type="button"
                className="expanded-sheet__nav-btn"
                disabled={expandedIndex === projects.length - 1}
                onClick={() => onSwitchIndex(expandedIndex + 1)}
              >
                <span>Next Frame</span>
                <ArrowRight size={15} strokeWidth={1.9} aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default ExpandedFrameOverlay;
