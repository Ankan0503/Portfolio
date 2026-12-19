import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ServerOff } from 'lucide-react';

function LiveMiniThumb({ url, title, active }) {
  const wrapRef = useRef(null);
  const [scale, setScale] = useState(0.32);
  const [shouldMount, setShouldMount] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Delay mounting the iframe slightly so the screenshot paints instantly and dragging stays 60fps
  useEffect(() => {
    if (!active || !url) {
      setShouldMount(false);
      setLoaded(false);
      return undefined;
    }

    const timer = setTimeout(() => setShouldMount(true), 1400);
    return () => clearTimeout(timer);
  }, [active, url]);

  useEffect(() => {
    if (!shouldMount) return undefined;
    const el = wrapRef.current;
    if (!el) return undefined;

    const update = () => {
      if (el.clientWidth > 0) setScale(el.clientWidth / 1280);
    };

    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [shouldMount]);

  if (!shouldMount || !url) return null;

  return (
    <div
      ref={wrapRef}
      className={`froll-live-thumb ${loaded ? 'is-loaded' : ''}`}
      aria-hidden="true"
    >
      <iframe
        src={url}
        title={`${title} live preview`}
        tabIndex={-1}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        sandbox="allow-scripts allow-same-origin"
        referrerPolicy="no-referrer"
        style={{
          width: '1280px',
          height: '820px',
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      />
    </div>
  );
}

export function FilmRollFrameCard({
  project,
  index,
  isSelectable,
  isActive,
  onSelect,
  width,
  height,
}) {
  return (
    <button
      type="button"
      className={`froll-card froll-card--${project.previewType} ${isSelectable ? 'is-selectable' : 'is-masked'} ${isActive ? 'is-active' : ''}`}
      style={{ width: `${width}px`, height: `${height}px` }}
      onClick={(e) => {
        e.stopPropagation();
        if (isSelectable) {
          onSelect(project, index);
        }
      }}
      tabIndex={isSelectable ? 0 : -1}
      aria-label={
        isSelectable
          ? `Open ${project.title} project showcase`
          : `${project.title} is still wound on the roll`
      }
    >
      <div className="froll-card__top">
        <span className="froll-card__num">
          <i
            className="froll-card__dot"
            style={{ backgroundColor: project.dotColor || '#FFB703' }}
            aria-hidden="true"
          />
          FRAME {project.number}A
        </span>
        <span className="froll-card__stock">{project.exposureTag}</span>
      </div>

      <div className="froll-card__screen">
        {project.screenshot ? (
          <>
            <img
              src={project.screenshot}
              alt={`${project.title} homepage screenshot`}
              className="froll-shot-img"
              draggable={false}
            />
            {project.embeddable && width >= 340 && (
              <LiveMiniThumb
                url={project.liveUrl}
                title={project.title}
                active={isSelectable}
              />
            )}
          </>
        ) : (
          <div className="froll-offline-plate">
            <ServerOff size={26} strokeWidth={1.7} aria-hidden="true" />
            <strong>{project.title}</strong>
            <span>Live server returning 502 · View source on GitHub</span>
          </div>
        )}
      </div>

      <div className="froll-card__foot">
        <div className="froll-card__meta">
          <span className="froll-card__title">{project.title}</span>
          <span className="froll-card__stack">{project.technologies.join(' · ')}</span>
        </div>
        <span className="froll-card__open">
          <span>Open</span>
          <ArrowUpRight size={14} strokeWidth={2.2} aria-hidden="true" />
        </span>
      </div>
    </button>
  );
}

export default FilmRollFrameCard;
