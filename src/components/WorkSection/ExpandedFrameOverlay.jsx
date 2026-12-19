import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { SecureVaultPreview } from './previews/SecureVaultPreview';
import { OrgPlatformPreview } from './previews/OrgPlatformPreview';
import { PaperbackPreview } from './previews/PaperbackPreview';

function ExpandedPreview({ type }) {
  switch (type) {
    case 'secure-vault':
      return <SecureVaultPreview />;
    case 'org-platform':
      return <OrgPlatformPreview />;
    case 'paperback':
      return <PaperbackPreview />;
    default:
      return null;
  }
}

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

  // Project-specific GSAP internal layer assembly animation on open / switch
  useEffect(() => {
    if (!isOpen || !project || prefersReduced) return undefined;
    const el = containerRef.current;
    if (!el) return undefined;

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(el);
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      if (project.previewType === 'secure-vault') {
        tl.fromTo(
          q('[data-anim="vault-browser"]'),
          { scale: 0.92, y: 26, rotateY: -6, opacity: 0 },
          { scale: 1, y: 0, rotateY: 0, opacity: 1, duration: 0.65 },
        )
          .fromTo(
            q('[data-anim="vault-sidebar"]'),
            { x: -34, opacity: 0 },
            { x: 0, opacity: 1, duration: 0.5 },
            0.14,
          )
          .fromTo(
            q('[data-anim="vault-row"]'),
            { y: 18, opacity: 0 },
            { y: 0, opacity: 1, stagger: 0.075, duration: 0.45 },
            0.22,
          )
          .fromTo(
            q('[data-anim="vault-indicator"]'),
            { scale: 0.7, opacity: 0.2 },
            { scale: 1, opacity: 1, stagger: 0.05, duration: 0.4 },
            0.3,
          )
          .fromTo(
            q('[data-anim="vault-float"]'),
            { x: 42, y: 26, rotateZ: 3, opacity: 0 },
            { x: 0, y: 0, rotateZ: 0, opacity: 1, duration: 0.58 },
            0.34,
          );
      } else if (project.previewType === 'org-platform') {
        tl.fromTo(
          q('[data-anim="org-browser"]'),
          { x: 48, scale: 0.94, opacity: 0 },
          { x: 0, scale: 1, opacity: 1, duration: 0.65 },
        )
          .fromTo(
            q('[data-anim="org-rail"]'),
            { y: -24, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.48 },
            0.16,
          )
          .fromTo(
            q('[data-anim="org-row"]'),
            { x: 24, opacity: 0 },
            { x: 0, opacity: 1, stagger: 0.08, duration: 0.45 },
            0.22,
          )
          .fromTo(
            q('[data-anim="org-check"]'),
            { scale: 0, opacity: 0 },
            { scale: 1, opacity: 1, stagger: 0.03, duration: 0.36, ease: 'back.out(1.6)' },
            0.34,
          )
          .fromTo(
            q('[data-anim="org-float"]'),
            { x: -42, y: 22, opacity: 0 },
            { x: 0, y: 0, opacity: 1, duration: 0.55 },
            0.36,
          )
          .fromTo(
            q('[data-anim="org-bar"]'),
            { scaleY: 0, transformOrigin: 'bottom center' },
            { scaleY: 1, stagger: 0.07, duration: 0.5 },
            0.44,
          );
      } else if (project.previewType === 'paperback') {
        tl.fromTo(
          q('[data-anim="paper-browser"]'),
          { y: 40, scale: 0.94, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.66 },
        )
          .fromTo(
            q('[data-anim="paper-book"]'),
            {
              y: 44,
              opacity: 0,
              rotateZ: (_i, target) => Number(target.getAttribute('data-tilt') || 0),
            },
            { y: 0, opacity: 1, rotateZ: 0, stagger: 0.085, duration: 0.62 },
            0.18,
          )
          .fromTo(
            q('[data-anim="paper-ribbon"]'),
            { scaleY: 0, transformOrigin: 'top center' },
            { scaleY: 1, duration: 0.42 },
            0.46,
          )
          .fromTo(
            q('[data-anim="paper-float"]'),
            { x: 46, y: 28, rotateZ: 3, opacity: 0 },
            { x: 0, y: 0, rotateZ: 0, opacity: 1, duration: 0.58 },
            0.36,
          );
      }
    }, containerRef);

    return () => ctx.revert();
  }, [isOpen, project, prefersReduced]);

  const externalUrl = project ? project.liveUrl || project.repoUrl : null;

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

            {/* Body Split: Staggered Typography Left + Assembling Live UI Right */}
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

                {externalUrl ? (
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="expanded-sheet__cta"
                  >
                    <span>Explore project</span>
                    <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
                  </a>
                ) : (
                  <p className="expanded-sheet__note">
                    Live preview and repository links available upon request.
                  </p>
                )}
              </motion.div>

              <div className="expanded-sheet__preview-wrap">
                <ExpandedPreview key={`preview-${project.id}`} type={project.previewType} />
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
                {project.number} / 0{projects.length}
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
