import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, RefreshCw, ServerOff } from 'lucide-react';

const DESKTOP_W = 1280;
const DESKTOP_H = 820;

export function LiveSitePreview({ project }) {
  const viewportRef = useRef(null);
  const [scale, setScale] = useState(0.5);
  const [isMobileView, setIsMobileView] = useState(false);
  const [mountIframe, setMountIframe] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [showShotOnly, setShowShotOnly] = useState(false);

  // Track mobile viewport so phones show native responsive live sites instead of tiny shrunk desktops
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const sync = () => setIsMobileView(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Reset state cleanly when switching frames
  useEffect(() => {
    setShowShotOnly(false);
    setLoaded(false);
    setMountIframe(false);

    if (!project.embeddable || !project.liveUrl) return undefined;

    // On phones, keep crisp screenshot first and let the user tap Live for native mobile view
    // (on tablet/desktop, auto-load the live site smoothly right over the screenshot)
    if (window.matchMedia('(max-width: 640px)').matches) return undefined;

    const timer = setTimeout(() => {
      setMountIframe(true);
    }, 900);

    return () => clearTimeout(timer);
  }, [project.id, project.embeddable, project.liveUrl]);

  // Measure container width so desktop live view scales edge-to-edge
  useEffect(() => {
    if (!project.embeddable || showShotOnly || isMobileView) return undefined;
    const el = viewportRef.current;
    if (!el) return undefined;

    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / DESKTOP_W);
    };

    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [project.embeddable, showShotOnly, isMobileView, project.id]);

  const handleReload = () => {
    setShowShotOnly(false);
    setLoaded(false);
    setMountIframe(true);
    setReloadKey((k) => k + 1);
  };

  const hostLabel = project.liveUrl
    ? project.liveUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '')
    : project.repoUrl?.replace(/^https?:\/\//i, '') || project.title;

  if (!project.screenshot) {
    return (
      <div className="live-preview">
        <div className="live-preview__toolbar">
          <div className="live-preview__bar-left">
            <div className="mockup-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <span className="live-preview__url" title={project.repoUrl || ''}>
              <span>{hostLabel}</span>
            </span>
          </div>
          {project.repoUrl && (
            <div className="live-preview__bar-right">
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="live-preview__icon-btn"
                aria-label={`Open ${project.title} on GitHub`}
                title="Open repository"
              >
                <ArrowUpRight size={14} strokeWidth={2.2} aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
        <div className="live-preview__offline-box">
          <ServerOff size={32} strokeWidth={1.6} aria-hidden="true" />
          <strong>Homepage currently unavailable</strong>
          <p>
            Browse the full source and architecture for {project.title} on GitHub.
          </p>
        </div>
      </div>
    );
  }

  const isLiveMode = project.embeddable && !showShotOnly && mountIframe;
  const isLiveVisible = isLiveMode && loaded;

  return (
    <div className="live-preview">
      <div className="live-preview__toolbar">
        <div className="live-preview__bar-left">
          <div className="mockup-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span className="live-preview__url" title={project.liveUrl}>
            <span
              className={`live-preview__dot ${
                !project.embeddable || isLiveVisible || (isMobileView && !mountIframe)
                  ? 'is-ready'
                  : ''
              }`}
              aria-hidden="true"
            />
            <span>{hostLabel}</span>
          </span>
        </div>

        <div className="live-preview__bar-right">
          {project.embeddable && (
            <div className="live-preview__switch" role="tablist" aria-label="View mode">
              <button
                type="button"
                role="tab"
                aria-selected={showShotOnly || !mountIframe}
                className={`live-preview__switch-btn ${showShotOnly || !mountIframe ? 'is-active' : ''}`}
                onClick={() => setShowShotOnly(true)}
              >
                Shot
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isLiveMode}
                className={`live-preview__switch-btn ${isLiveMode ? 'is-active' : ''}`}
                onClick={() => {
                  setShowShotOnly(false);
                  setMountIframe(true);
                }}
              >
                {isLiveMode && !loaded ? 'Loading…' : 'Live'}
              </button>
            </div>
          )}

          {isLiveMode && (
            <button
              type="button"
              className="live-preview__icon-btn"
              onClick={handleReload}
              aria-label="Reload live website"
              title="Reload live site"
            >
              <RefreshCw size={13} strokeWidth={2.1} aria-hidden="true" />
            </button>
          )}

          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="live-preview__icon-btn"
              aria-label={`Open ${project.title} in a new tab`}
              title="Open full site"
            >
              <ArrowUpRight size={14} strokeWidth={2.2} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      {/* Crisp 16:10 real screenshot immediately; live site scales natively on mobile or desktop */}
      <div
        ref={viewportRef}
        className={`live-preview__stage ${isLiveMode && isMobileView ? 'is-mobile-live' : ''}`}
        style={
          isLiveMode && !isMobileView
            ? { height: `${Math.round(DESKTOP_H * scale)}px`, maxHeight: '460px' }
            : undefined
        }
      >
        <img
          src={project.screenshot}
          alt={`${project.title} homepage screenshot`}
          className={`live-preview__shot-img ${isLiveVisible ? 'is-behind' : ''}`}
          draggable={false}
        />

        {isLiveMode && (
          <iframe
            key={`${project.id}-${reloadKey}-${isMobileView ? 'm' : 'd'}`}
            src={project.liveUrl}
            title={`${project.title} live website`}
            className={`live-preview__iframe ${loaded ? 'is-loaded' : ''} ${isMobileView ? 'is-native-mobile' : ''}`}
            style={
              isMobileView
                ? undefined
                : {
                    width: `${DESKTOP_W}px`,
                    height: `${DESKTOP_H}px`,
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                  }
            }
            onLoad={() => setLoaded(true)}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            referrerPolicy="no-referrer"
          />
        )}

        {isLiveMode && !loaded && (
          <span className="live-preview__badge" role="status" aria-live="polite">
            <span className="live-preview__pulse" aria-hidden="true" />
            Loading live site…
          </span>
        )}
      </div>
    </div>
  );
}

export default LiveSitePreview;
