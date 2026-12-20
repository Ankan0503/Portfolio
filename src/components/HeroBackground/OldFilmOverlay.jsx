import { useEffect, useRef } from 'react';

const FRAME_INTERVAL_MS = 62; // ~16fps classic silent-film projector cadence
const MAX_DPR = 1; // Organic film grain stays crisp while cutting fillrate 36-56% on HiDPI
const GRAIN_TILE_SIZE = 224;

function createGrainTile() {
  const tile = document.createElement('canvas');
  tile.width = GRAIN_TILE_SIZE;
  tile.height = GRAIN_TILE_SIZE;
  const ctx = tile.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(GRAIN_TILE_SIZE, GRAIN_TILE_SIZE);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = Math.random();
    if (r > 0.72) {
      // Warm bright silver-halide grain speck
      data[i] = 255;
      data[i + 1] = 236;
      data[i + 2] = 204;
      data[i + 3] = Math.floor((r - 0.72) * 145);
    } else if (r < 0.22) {
      // Dark emulsion grain speck
      data[i] = 12;
      data[i + 1] = 9;
      data[i + 2] = 7;
      data[i + 3] = Math.floor((0.22 - r) * 170);
    } else {
      data[i + 3] = 0;
    }
  }
  ctx.putImageData(img, 0, 0);
  return tile;
}

function createVignetteCanvas(width, height) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, width);
  c.height = Math.max(1, height);
  const vctx = c.getContext('2d');
  if (!vctx) return null;

  const vig = vctx.createRadialGradient(
    width * 0.5,
    height * 0.49,
    Math.min(width, height) * 0.26,
    width * 0.5,
    height * 0.49,
    Math.max(width, height) * 0.74
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(0.68, 'rgba(10, 7, 5, 0.26)');
  vig.addColorStop(1, 'rgba(4, 3, 2, 0.62)');
  vctx.fillStyle = vig;
  vctx.fillRect(0, 0, width, height);
  return c;
}

function makeScratch(width, persistent) {
  return {
    x: Math.random() * width,
    drift: (Math.random() - 0.5) * (persistent ? 1.8 : 4.5),
    jitter: persistent ? 2.6 : 1.5,
    width: Math.random() < 0.72 ? 0.8 + Math.random() * 0.7 : 1.4 + Math.random() * 1.1,
    alpha: persistent ? 0.14 + Math.random() * 0.24 : 0.18 + Math.random() * 0.34,
    dark: Math.random() < 0.24,
    life: persistent ? 14 + Math.floor(Math.random() * 44) : 1 + Math.floor(Math.random() * 3),
    age: 0,
    broken: Math.random() < 0.45,
    segStart: Math.random() * 0.35,
    segEnd: 0.48 + Math.random() * 0.52,
  };
}

/**
 * Procedural 35mm / vintage silent-film overlay inspired by classic
 * flickering old-film reels: irregular exposure flashes, shutter dips,
 * moving silver-halide grain, jittering vertical scratches, dust & dirt specks,
 * occasional trapped projector hairs, and brief warm edge light leaks.
 * Optimized with a cached grain pattern, pre-baked vignette, and zero idle polling.
 */
export function OldFilmOverlay({ className = '', scrollProgress = null }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) {
      return;
    }

    const grainTile = createGrainTile();
    const grainPattern = grainTile ? ctx.createPattern(grainTile, 'repeat') : null;
    let vigCanvas = null;
    let width = 0;
    let height = 0;
    let timerId = null;
    let running = true;
    let isFadedOut = scrollProgress ? scrollProgress.get() >= 0.44 : false;

    const scratches = [];
    let leakState = null; // { side, progress, speed, strength }
    let hairState = null; // { x, y, len, angle, curve, life, age, dark }
    let prevExposure = 0;
    let framesSinceFlash = 0;
    let framesSinceLeak = 0;
    let framesSinceHair = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      width = Math.round(rect.width);
      height = Math.round(rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      vigCanvas = createVignetteCanvas(width, height);

      if (scratches.length === 0) {
        scratches.push(makeScratch(width, true));
        scratches.push(makeScratch(width, true));
      }
    };

    const drawFilmFrame = () => {
      if (width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);

      // 1. Irregular projector exposure flicker (flashes + dark shutter dips)
      framesSinceFlash += 1;
      let targetExposure = (Math.random() - 0.5) * 0.14;
      if (framesSinceFlash > 7 && Math.random() < 0.14) {
        targetExposure = Math.random() < 0.62 ? 0.1 + Math.random() * 0.11 : -(0.12 + Math.random() * 0.11);
        framesSinceFlash = 0;
      }
      const exposure = prevExposure * 0.35 + targetExposure * 0.65;
      prevExposure = exposure;

      if (exposure > 0.008) {
        ctx.fillStyle = `rgba(255, 224, 174, ${(exposure * 0.68).toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      } else if (exposure < -0.008) {
        ctx.fillStyle = `rgba(6, 5, 4, ${(Math.abs(exposure) * 0.92).toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Pre-baked breathing vintage vignette (1 cheap blit instead of rebuilding gradient)
      if (vigCanvas) {
        const vigAlpha = 0.58 + Math.random() * 0.18 + Math.max(0, -exposure) * 0.35;
        ctx.save();
        ctx.globalAlpha = Math.min(1, vigAlpha);
        const shiftX = (Math.random() - 0.5) * 6;
        const shiftY = (Math.random() - 0.5) * 4;
        ctx.drawImage(vigCanvas, shiftX, shiftY, width, height);
        ctx.restore();
      }

      // 3. Occasional warm edge light leak / film burn
      framesSinceLeak += 1;
      if (!leakState && framesSinceLeak > 36 && Math.random() < 0.045) {
        leakState = {
          side: Math.random() < 0.5 ? 0 : 1,
          y: 0.12 + Math.random() * 0.76,
          progress: 0,
          speed: 0.045 + Math.random() * 0.04,
          strength: 0.16 + Math.random() * 0.15,
        };
        framesSinceLeak = 0;
      }
      if (leakState) {
        leakState.progress += leakState.speed;
        const env = Math.sin(leakState.progress * Math.PI);
        if (leakState.progress >= 1 || env <= 0) {
          leakState = null;
        } else {
          const lx = leakState.side === 0 ? -width * 0.04 : width * 1.04;
          const ly = height * leakState.y;
          const lr = Math.max(width, height) * (0.34 + env * 0.14);
          const leakGrad = ctx.createRadialGradient(lx, ly, 0, lx, ly, lr);
          leakGrad.addColorStop(0, `rgba(255, 206, 132, ${(env * leakState.strength).toFixed(3)})`);
          leakGrad.addColorStop(0.42, `rgba(218, 118, 42, ${(env * leakState.strength * 0.56).toFixed(3)})`);
          leakGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = leakGrad;
          ctx.fillRect(0, 0, width, height);
        }
      }

      // 4. Moving silver-halide grain via single cached CanvasPattern fillRect
      if (grainPattern) {
        const ox = Math.floor(Math.random() * GRAIN_TILE_SIZE);
        const oy = Math.floor(Math.random() * GRAIN_TILE_SIZE);
        ctx.save();
        ctx.globalAlpha = 0.11 + Math.random() * 0.06;
        ctx.translate(-ox, -oy);
        ctx.fillStyle = grainPattern;
        ctx.fillRect(ox, oy, width, height);
        ctx.restore();
      }

      // 5. Dynamic vertical celluloid scratches
      if (scratches.length < 4 && Math.random() < 0.26) {
        scratches.push(makeScratch(width, Math.random() < 0.35));
      }
      if (Math.random() < 0.09 && scratches.length < 6) {
        scratches.push(makeScratch(width, false));
      }

      for (let i = scratches.length - 1; i >= 0; i -= 1) {
        const s = scratches[i];
        s.age += 1;
        s.x += s.drift + (Math.random() - 0.5) * s.jitter;
        if (s.age > s.life || s.x < -10 || s.x > width + 10) {
          scratches.splice(i, 1);
          continue;
        }

        // Flicker visibility slightly from frame to frame
        if (Math.random() < 0.18) continue;

        const lifeFade = s.age < 2 ? s.age / 2 : s.age > s.life - 2 ? (s.life - s.age) / 2 : 1;
        const alpha = s.alpha * lifeFade * (0.7 + Math.random() * 0.45);
        const startY = s.broken ? height * (s.segStart + (Math.random() - 0.5) * 0.04) : 0;
        const endY = s.broken ? height * (s.segEnd + (Math.random() - 0.5) * 0.04) : height;

        ctx.strokeStyle = s.dark
          ? `rgba(8, 6, 4, ${Math.min(0.42, alpha * 1.1).toFixed(3)})`
          : `rgba(255, 238, 206, ${Math.min(0.48, alpha).toFixed(3)})`;
        ctx.lineWidth = s.width;
        ctx.beginPath();
        ctx.moveTo(s.x, startY);
        // Very slight bow / gate wobble
        ctx.lineTo(s.x + (Math.random() - 0.5) * 1.6, endY);
        ctx.stroke();
      }

      // 6. Occasional faint horizontal splice / frame-line flicker
      if (Math.random() < 0.05) {
        const sy = Math.random() < 0.5 ? height * (0.04 + Math.random() * 0.16) : height * (0.8 + Math.random() * 0.16);
        ctx.fillStyle = `rgba(255, 232, 194, ${(0.07 + Math.random() * 0.09).toFixed(3)})`;
        ctx.fillRect(0, sy, width, 1 + Math.random() * 1.2);
      }

      // 7. Random dust specks, micro-dirt & soft emulsion blotches
      const dustCount = 5 + Math.floor(Math.random() * 12);
      for (let i = 0; i < dustCount; i += 1) {
        const dx = Math.random() * width;
        const dy = Math.random() * height;
        const r = Math.random() < 0.84 ? 0.6 + Math.random() * 1.3 : 1.8 + Math.random() * 2.8;
        const isDark = Math.random() < 0.34;
        const a = isDark ? 0.22 + Math.random() * 0.34 : 0.2 + Math.random() * 0.42;

        ctx.fillStyle = isDark
          ? `rgba(10, 7, 5, ${a.toFixed(3)})`
          : `rgba(255, 236, 204, ${a.toFixed(3)})`;

        ctx.beginPath();
        if (Math.random() < 0.4) {
          ctx.ellipse(dx, dy, r * (1 + Math.random() * 0.9), r * (0.65 + Math.random() * 0.4), Math.random() * Math.PI, 0, Math.PI * 2);
        } else {
          ctx.arc(dx, dy, r, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      // Rare soft out-of-focus dirt blotch
      if (Math.random() < 0.12) {
        const bx = Math.random() * width;
        const by = Math.random() * height;
        const br = 6 + Math.random() * 16;
        const darkBlotch = Math.random() < 0.6;
        const blotchGrad = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        blotchGrad.addColorStop(0, darkBlotch ? 'rgba(6, 4, 3, 0.22)' : 'rgba(255, 234, 198, 0.16)');
        blotchGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = blotchGrad;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }

      // 8. Occasional curved trapped projector hair/fiber
      framesSinceHair += 1;
      if (!hairState && framesSinceHair > 22 && Math.random() < 0.08) {
        const nearEdge = Math.random() < 0.65;
        hairState = {
          x: nearEdge ? (Math.random() < 0.5 ? Math.random() * width * 0.18 : width * (0.82 + Math.random() * 0.18)) : width * (0.2 + Math.random() * 0.6),
          y: height * (0.1 + Math.random() * 0.8),
          len: 20 + Math.random() * 42,
          angle: Math.random() * Math.PI * 2,
          curve: (Math.random() - 0.5) * 32,
          life: 2 + Math.floor(Math.random() * 5),
          age: 0,
          dark: Math.random() < 0.55,
        };
        framesSinceHair = 0;
      }
      if (hairState) {
        hairState.age += 1;
        const h = hairState;
        const hx2 = h.x + Math.cos(h.angle) * h.len;
        const hy2 = h.y + Math.sin(h.angle) * h.len;
        const cx = (h.x + hx2) * 0.5 - Math.sin(h.angle) * h.curve;
        const cy = (h.y + hy2) * 0.5 + Math.cos(h.angle) * h.curve;

        ctx.strokeStyle = h.dark ? 'rgba(10, 7, 5, 0.34)' : 'rgba(255, 236, 202, 0.3)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(h.x + (Math.random() - 0.5) * 1.5, h.y + (Math.random() - 0.5) * 1.5);
        ctx.quadraticCurveTo(cx, cy, hx2, hy2);
        ctx.stroke();

        if (h.age >= h.life) hairState = null;
      }
    };

    const startLoop = () => {
      if (!running || timerId !== null || document.hidden || isFadedOut) return;
      drawFilmFrame();
      timerId = window.setInterval(() => {
        if (!running || document.hidden || isFadedOut) {
          if (timerId !== null) {
            clearInterval(timerId);
            timerId = null;
          }
          return;
        }
        drawFilmFrame();
      }, FRAME_INTERVAL_MS);
    };

    const stopLoop = () => {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const unsubScroll = scrollProgress?.on('change', (v) => {
      const nextFaded = v >= 0.44;
      if (nextFaded !== isFadedOut) {
        isFadedOut = nextFaded;
        if (isFadedOut) {
          stopLoop();
        } else {
          startLoop();
        }
      }
    });

    resize();
    startLoop();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    document.addEventListener('visibilitychange', onVisibility);

    const onMotionChange = (e) => {
      if (e.matches) {
        running = false;
        stopLoop();
        ctx.clearRect(0, 0, width, height);
      }
    };
    motionQuery.addEventListener?.('change', onMotionChange);

    return () => {
      running = false;
      stopLoop();
      unsubScroll?.();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery.removeEventListener?.('change', onMotionChange);
    };
  }, [scrollProgress]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}

export default OldFilmOverlay;
