import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Download, Search } from 'lucide-react';
import {
  EMAIL_URL,
  GITHUB_URL,
  LINKEDIN_URL,
} from '../../config/socialLinks';
import { playAlbumPageFlip, playMetalCanisterPop } from '../AboutTransition/filmRollAudio';
import {
  RESUME_DOWNLOAD_NAME,
  RESUME_PAGE_IMAGES,
  RESUME_PDF_URL,
} from './roomPropsData';

const LOUPE_SIZE = 182;
const LOUPE_ZOOM = 2.15;

/**
 * Physical Director's Clipboard view for the resume:
 * renders Ankan's real uploaded PDF pages as crisp cotton sheets clamped
 * under an aged-brass bulldog clip on a weathered walnut hardboard — zero
 * browser PDF toolbar and zero dialog boxes. Includes physical page flip
 * and an interactive brass magnifying loupe lens.
 */
export function DarkroomDirectorChairView({ onClose }) {
  const prefersReduced = useReducedMotion();
  const sheetRef = useRef(null);

  const [pageIdx, setPageIdx] = useState(0);
  const [turnState, setTurnState] = useState(null); // { id, dir: 1|-1, fromIdx, toIdx }
  const [loupeOn, setLoupeOn] = useState(false);
  const [loupePos, setLoupePos] = useState({
    visible: false,
    x: 0,
    y: 0,
    w: 500,
    h: 707,
  });

  const turnTimerRef = useRef(0);
  const turnSeqRef = useRef(0);

  const totalPages = RESUME_PAGE_IMAGES.length;
  const activePage = RESUME_PAGE_IMAGES[pageIdx] || RESUME_PAGE_IMAGES[0];
  const backPage = RESUME_PAGE_IMAGES[(pageIdx + 1) % totalPages];
  const isTurning = Boolean(turnState);

  useEffect(() => {
    return () => {
      clearTimeout(turnTimerRef.current);
    };
  }, []);

  const finishTurn = useCallback((seq) => {
    clearTimeout(turnTimerRef.current);
    setTurnState((prev) => {
      if (!prev || prev.id !== seq) return prev;
      setPageIdx(prev.toIdx);
      return null;
    });
  }, []);

  const goToPage = useCallback(
    (nextIdx) => {
      const clamped = (nextIdx + totalPages) % totalPages;
      const currentIdx = turnState ? turnState.toIdx : pageIdx;
      if (clamped === currentIdx) return;

      const dir = clamped > currentIdx ? 1 : -1;
      clearTimeout(turnTimerRef.current);
      playAlbumPageFlip();

      if (prefersReduced) {
        setTurnState(null);
        setPageIdx(clamped);
        return;
      }

      const seq = ++turnSeqRef.current;
      setLoupePos((p) => ({ ...p, visible: false }));
      setTurnState({
        id: seq,
        dir,
        fromIdx: currentIdx,
        toIdx: clamped,
      });
      // Safety fallback in case animationend is skipped (e.g., background tab)
      turnTimerRef.current = window.setTimeout(() => {
        finishTurn(seq);
      }, 780);
    },
    [finishTurn, pageIdx, prefersReduced, totalPages, turnState],
  );

  const toggleLoupe = useCallback(() => {
    setLoupeOn((prev) => {
      playMetalCanisterPop();
      if (prev) {
        setLoupePos((p) => ({ ...p, visible: false }));
      }
      return !prev;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToPage((turnState ? turnState.toIdx : pageIdx) + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPage((turnState ? turnState.toIdx : pageIdx) - 1);
      } else if (e.key === 'l' || e.key === 'L') {
        toggleLoupe();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToPage, onClose, pageIdx, toggleLoupe, turnState]);

  const handleSheetPointerMove = useCallback(
    (e) => {
      if (!loupeOn || isTurning || !sheetRef.current) return;
      const rect = sheetRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setLoupePos({
        visible: true,
        x,
        y,
        w: Math.max(1, rect.width),
        h: Math.max(1, rect.height),
      });
    },
    [isTurning, loupeOn],
  );

  const handleSheetPointerLeave = useCallback(() => {
    setLoupePos((p) => ({ ...p, visible: false }));
  }, []);

  const handleSheetClick = useCallback(() => {
    if (loupeOn) return;
    goToPage((turnState ? turnState.toIdx : pageIdx) + 1);
  }, [goToPage, loupeOn, pageIdx, turnState]);

  // Forward turn: base is destination (toIdx), turning leaf is source (fromIdx) lifting up over the clip.
  // Backward turn: base is source (fromIdx), turning leaf is destination (toIdx) folding back down from the clip.
  const displayedIdx = turnState ? turnState.toIdx : pageIdx;
  const basePageIdx = turnState
    ? turnState.dir === 1
      ? turnState.toIdx
      : turnState.fromIdx
    : pageIdx;
  const leafPageIdx = turnState
    ? turnState.dir === 1
      ? turnState.fromIdx
      : turnState.toIdx
    : null;
  const basePage = RESUME_PAGE_IMAGES[basePageIdx] || activePage;
  const leafPage = leafPageIdx !== null ? RESUME_PAGE_IMAGES[leafPageIdx] : null;

  return (
    <motion.div
      className="clipboard-scene"
      role="dialog"
      aria-modal="true"
      aria-label="Director's Clipboard — Ankan Giri Resume"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: prefersReduced ? 0.16 : 0.28 }}
    >
      {/* Subtle overhead tungsten grazing light & vignette across the darkroom table */}
      <div className="clipboard-scene__pool" aria-hidden="true" />
      <div className="clipboard-scene__vignette" aria-hidden="true" />

      {/* Quiet minimal top bar matching Desk & Enlarger views */}
      <div className="clipboard-topbar">
        <button
          type="button"
          className="desk-back-btn"
          onClick={onClose}
          aria-label="Return to wide room view"
        >
          <ArrowLeft size={15} strokeWidth={1.9} />
          <span>Back to room</span>
        </button>

        <div className="clipboard-topbar__actions">
          <a
            href={RESUME_PDF_URL}
            target="_blank"
            rel="noreferrer"
            className="clipboard-text-action"
          >
            <span>Open PDF</span>
            <ArrowUpRight size={14} strokeWidth={1.8} />
          </a>
          <a
            href={RESUME_PDF_URL}
            download={RESUME_DOWNLOAD_NAME}
            className="clipboard-download-btn"
          >
            <Download size={14} strokeWidth={1.9} />
            <span>Download PDF</span>
          </a>
        </div>
      </div>

      {/* Physical weathered walnut clipboard resting under the tungsten beam */}
      <motion.div
        className="clipboard-stage"
        initial={prefersReduced ? false : { opacity: 0, y: 26, rotate: -1.4, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, rotate: -0.6, scale: 1 }}
        transition={{ type: 'spring', stiffness: 210, damping: 26 }}
      >
        <div className="clipboard-board">
          {/* Stamped aged-brass bulldog clip clamped firmly onto the top margin */}
          <div className="brass-clip" aria-hidden="true">
            <div className="brass-clip__loop" />
            <div className="brass-clip__plate">
              <span className="brass-clip__rivet" />
              <span className="brass-clip__engraving">CALL SHEET · CV</span>
              <span className="brass-clip__rivet" />
            </div>
            <div className="brass-clip__hinge" />
            <div className="brass-clip__shadow" />
          </div>

          {/* Fanned second sheet peeking subtly beneath for real stack thickness */}
          <div className="clipboard-stack" aria-hidden="true">
            <img
              src={backPage.src}
              alt=""
              className="clipboard-stack__img"
              referrerPolicy="no-referrer"
              draggable={false}
            />
          </div>

          {/* Interactive sheet deck: resting base sheet + real 3D front/back turning leaf */}
          <div
            ref={sheetRef}
            className={`clipboard-sheet ${loupeOn ? 'is-loupe-active' : ''} ${isTurning ? 'is-turning' : ''}`.trim()}
            onPointerMove={handleSheetPointerMove}
            onPointerLeave={handleSheetPointerLeave}
            onClick={handleSheetClick}
            role={loupeOn ? undefined : 'button'}
            tabIndex={loupeOn ? -1 : 0}
            aria-label={
              loupeOn
                ? `${activePage.label} — magnifying lens active`
                : `${RESUME_PAGE_IMAGES[displayedIdx].label} of ${totalPages} — click to turn page`
            }
            onKeyDown={(e) => {
              if (!loupeOn && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                goToPage((turnState ? turnState.toIdx : pageIdx) + 1);
              }
            }}
          >
            {/* Resting flat sheet beneath the turn */}
            <div className="clipboard-sheet__base">
              <img
                src={basePage.src}
                alt={basePage.alt}
                className="clipboard-sheet__img"
                referrerPolicy="no-referrer"
                draggable={false}
              />
              <div className="clipboard-sheet__paper-tint" aria-hidden="true" />
              {turnState && (
                <div
                  key={`shadow-${turnState.id}`}
                  className={`clipboard-sheet__turn-shadow ${turnState.dir === 1 ? 'is-forward' : 'is-backward'}`}
                  aria-hidden="true"
                />
              )}
            </div>

            {/* Real 3D turning cotton leaf with front printed side & cotton paper reverse */}
            {turnState && leafPage && (
              <div
                key={`leaf-${turnState.id}`}
                className={`clipboard-turn-leaf ${turnState.dir === 1 ? 'is-forward' : 'is-backward'}`}
                aria-hidden="true"
                onAnimationEnd={(e) => {
                  if (e.target === e.currentTarget) {
                    finishTurn(turnState.id);
                  }
                }}
              >
                <div className="clipboard-turn-leaf__face clipboard-turn-leaf__face--front">
                  <img
                    src={leafPage.src}
                    alt=""
                    className="clipboard-sheet__img"
                    referrerPolicy="no-referrer"
                    draggable={false}
                  />
                  <div className="clipboard-sheet__paper-tint" />
                  <div className="clipboard-turn-leaf__crease" />
                  <div className="clipboard-turn-leaf__shade clipboard-turn-leaf__shade--front" />
                </div>

                <div className="clipboard-turn-leaf__face clipboard-turn-leaf__face--back">
                  <img
                    src={leafPage.src}
                    alt=""
                    className="clipboard-turn-leaf__bleed"
                    referrerPolicy="no-referrer"
                    draggable={false}
                  />
                  <div className="clipboard-turn-leaf__paper-back" />
                  <div className="clipboard-turn-leaf__shade clipboard-turn-leaf__shade--back" />
                </div>
              </div>
            )}

            {/* Subtle dog-eared page-turn cue on bottom-right corner */}
            {!loupeOn && !isTurning && (
              <span className="clipboard-sheet__corner" aria-hidden="true" />
            )}

            {/* Real circular brass optical magnifying loupe */}
            {loupeOn && !isTurning && loupePos.visible && (
              <div
                className="clipboard-loupe"
                aria-hidden="true"
                style={{
                  width: `${LOUPE_SIZE}px`,
                  height: `${LOUPE_SIZE}px`,
                  left: `${loupePos.x - LOUPE_SIZE / 2}px`,
                  top: `${loupePos.y - LOUPE_SIZE / 2}px`,
                  backgroundImage: `url(${activePage.src})`,
                  backgroundSize: `${(loupePos.w * LOUPE_ZOOM).toFixed(1)}px ${(loupePos.h * LOUPE_ZOOM).toFixed(1)}px`,
                  backgroundPosition: `${(LOUPE_SIZE / 2 - loupePos.x * LOUPE_ZOOM).toFixed(1)}px ${(LOUPE_SIZE / 2 - loupePos.y * LOUPE_ZOOM).toFixed(1)}px`,
                }}
              />
            )}
          </div>
        </div>
      </motion.div>

      {/* Quiet bench-edge strip: page flip, loupe toggle & direct links */}
      <div className="clipboard-footer">
        <div className="clipboard-pages" role="tablist" aria-label="Resume pages">
          {RESUME_PAGE_IMAGES.map((page, idx) => (
            <button
              key={page.src}
              type="button"
              role="tab"
              aria-selected={idx === displayedIdx}
              className={`clipboard-page-btn ${idx === displayedIdx ? 'is-active' : ''}`.trim()}
              onClick={() => goToPage(idx)}
            >
              {page.label}
            </button>
          ))}
        </div>

        <span className="clipboard-sep" aria-hidden="true">·</span>

        <button
          type="button"
          className={`clipboard-loupe-btn ${loupeOn ? 'is-active' : ''}`.trim()}
          onClick={toggleLoupe}
          aria-pressed={loupeOn}
        >
          <Search size={13} strokeWidth={1.9} />
          <span>{loupeOn ? 'Loupe on' : 'Loupe'}</span>
        </button>

        <span className="clipboard-sep" aria-hidden="true">·</span>

        <nav className="clipboard-social" aria-label="Direct contact links">
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a href={LINKEDIN_URL} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a href={EMAIL_URL}>
            Email
          </a>
        </nav>
      </div>
    </motion.div>
  );
}

export default DarkroomDirectorChairView;
