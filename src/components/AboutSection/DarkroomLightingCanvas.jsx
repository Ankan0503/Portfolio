import { useEffect, useRef } from 'react';
import { playLampFlickerTick } from '../AboutTransition/filmRollAudio';

/**
 * Real-time photorealistic overhead darkroom lamp & volumetric ray engine:
 * - Single source of truth for ceiling-hung pendulum physics, organic wind gusts,
 *   and stochastic tungsten/ballast flicker.
 * - Exports exact CSS variables (--lamp-i, --lamp-css-deg, --lamp-cord-len,
 *   --lamp-shade-w, --lamp-pool-x, --chain-rel-deg) so the physical pendant
 *   lamp, glass bulb, brass pull-chain, wall light pool, and volumetric light
 *   rays all move as ONE locked physical body.
 * - Renders the tilted volumetric cone, sweeping angled light rays from the
 *   moving bulb, and 72 breeze-drifting dust motes illuminated inside the beam.
 */
export function DarkroomLightingCanvas({
  hostRef,
  mode = 'tungsten', // 'tungsten' | 'safelight'
  igniteSignal = 0,
  isInView = false,
  reducedMotion = false,
}) {
  const canvasRef = useRef(null);
  const modeRef = useRef(mode);
  const inViewRef = useRef(isInView);
  const igniteQueueRef = useRef(0);
  const pointerRef = useRef({ targetX: 0 });

  modeRef.current = mode;
  inViewRef.current = isInView;

  useEffect(() => {
    if (igniteSignal > 0) {
      igniteQueueRef.current = performance.now();
    }
  }, [igniteSignal]);

  useEffect(() => {
    const host = hostRef?.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = 1280;
    let height = 800;
    let cordLen = 92;
    let shadeW = 216;
    let rimY = 182;
    let bulbY = 189;
    let rimHalfW = 94;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(320, Math.round(rect.width));
      height = Math.max(420, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = width < 700;
      cordLen = isMobile
        ? Math.round(Math.max(44, Math.min(68, height * 0.072)))
        : Math.round(Math.max(66, Math.min(112, height * 0.11)));
      shadeW = isMobile ? 168 : 216;

      // Exact geometry matching OverheadPendantLamp SVG viewBox (220 x 124)
      const svgScale = shadeW / 220;
      rimY = cordLen + 92 * svgScale;
      bulbY = cordLen + 99 * svgScale;
      rimHalfW = 95.5 * svgScale;

      host.style.setProperty('--lamp-cord-len', `${cordLen}px`);
      host.style.setProperty('--lamp-shade-w', `${shadeW}px`);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const onPointerMove = (e) => {
      const rect = host.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      pointerRef.current.targetX = Math.max(-1, Math.min(1, nx));
    };
    host.addEventListener('pointermove', onPointerMove, { passive: true });

    // Seed 72 fine darkroom dust motes drifting across the light cone
    const motes = Array.from({ length: 72 }, () => ({
      x: Math.random(),
      y: 0.16 + Math.random() * 0.82,
      r: 0.65 + Math.random() * 1.75,
      vx: (Math.random() - 0.5) * 0.0085,
      vy: -(0.003 + Math.random() * 0.0095),
      phase: Math.random() * Math.PI * 2,
      twinkle: 0.6 + Math.random() * 1.8,
      alpha: 0.25 + Math.random() * 0.6,
    }));

    // Stochastic realistic ballast/filament flicker state
    let intensity = 0.94;
    let nextEventAt = performance.now() + 900 + Math.random() * 1400;
    let activeDip = null;
    let ignitionStart = 0;
    let wasInView = false;
    let lastTime = performance.now();
    let rafId = 0;

    // Physical ceiling-hung pendulum state (positive pendAngle = lamp swings RIGHT)
    let pendAngle = 0.025;
    let pendVel = 0.03;
    let windGust = 0.35;
    let windTarget = 0.45;
    let nextGustAt = performance.now() + 1800 + Math.random() * 2400;

    // Secondary pendulum for the hanging brass pull-chain (lags realistically behind lamp)
    let chainWorldAngle = 0.01;
    let chainWorldVel = 0;

    const IGNITION_STEPS = [
      { t: 0, v: 0.1 },
      { t: 70, v: 0.98 },
      { t: 125, v: 0.2 },
      { t: 195, v: 1.08 },
      { t: 255, v: 0.36 },
      { t: 345, v: 0.98 },
      { t: 420, v: 0.62 },
      { t: 540, v: 1.04 },
      { t: 720, v: 0.94 },
    ];

    const sampleSteps = (steps, elapsed) => {
      for (let i = 0; i < steps.length - 1; i += 1) {
        const a = steps[i];
        const b = steps[i + 1];
        if (elapsed >= a.t && elapsed <= b.t) {
          const u = (elapsed - a.t) / Math.max(1, b.t - a.t);
          return a.v + (b.v - a.v) * u;
        }
      }
      return null;
    };

    const spawnOrganicDip = (now) => {
      const roll = Math.random();
      if (roll < 0.34) {
        const depth = 0.36 + Math.random() * 0.24;
        return {
          start: now,
          depth: 1 - depth,
          sounded: false,
          steps: [
            { t: 0, v: 0.95 },
            { t: 28, v: depth },
            { t: 82, v: depth + 0.08 },
            { t: 148, v: 1.03 },
            { t: 235, v: 0.94 },
          ],
        };
      }
      if (roll < 0.72) {
        const d1 = 0.22 + Math.random() * 0.18;
        const d2 = 0.34 + Math.random() * 0.2;
        return {
          start: now,
          depth: 1 - d1,
          sounded: false,
          steps: [
            { t: 0, v: 0.95 },
            { t: 24, v: d1 },
            { t: 62, v: 0.94 },
            { t: 98, v: d2 },
            { t: 158, v: 1.06 },
            { t: 255, v: 0.94 },
          ],
        };
      }
      return {
        start: now,
        depth: 0.88,
        sounded: false,
        steps: [
          { t: 0, v: 0.95 },
          { t: 22, v: 0.14 },
          { t: 74, v: 0.86 },
          { t: 112, v: 0.24 },
          { t: 156, v: 0.78 },
          { t: 196, v: 0.32 },
          { t: 268, v: 1.08 },
          { t: 390, v: 0.94 },
        ],
      };
    };

    // Subtle fixed angular offsets for volumetric light ray shafts inside the cone
    const RAY_SHAFTS = [
      { offset: -0.27, width: 0.11, alpha: 0.13 },
      { offset: -0.1, width: 0.13, alpha: 0.16 },
      { offset: 0.09, width: 0.12, alpha: 0.15 },
      { offset: 0.26, width: 0.1, alpha: 0.12 },
    ];

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const visible = inViewRef.current;
      if (visible && !wasInView && !reducedMotion) {
        wasInView = true;
        ignitionStart = now;
        playLampFlickerTick(0.75);
      }

      if (igniteQueueRef.current > 0 && !reducedMotion) {
        ignitionStart = igniteQueueRef.current;
        igniteQueueRef.current = 0;
        // Pulling the brass chain imparts a real physical swing to the whole pendant lamp!
        const dir = pendVel >= 0 ? 1 : -1;
        pendVel += dir * 0.34;
        chainWorldVel -= dir * 0.45;
      }

      // 1. Live stochastic filament flicker simulation
      if (reducedMotion) {
        intensity = 0.96;
      } else {
        let targetI =
          0.935 +
          Math.sin(now * 0.021) * 0.022 +
          Math.sin(now * 0.067) * 0.015 +
          Math.sin(now * 0.14) * 0.009 +
          (Math.random() - 0.5) * 0.028;

        if (ignitionStart > 0) {
          const igVal = sampleSteps(IGNITION_STEPS, now - ignitionStart);
          if (igVal !== null) {
            targetI = igVal;
          } else {
            ignitionStart = 0;
            nextEventAt = now + 1100 + Math.random() * 1400;
          }
        } else if (visible) {
          if (!activeDip && now >= nextEventAt) {
            activeDip = spawnOrganicDip(now);
            nextEventAt = now + 1150 + Math.random() * 1850;
          }
          if (activeDip) {
            if (!activeDip.sounded) {
              activeDip.sounded = true;
              if (activeDip.depth > 0.45) {
                playLampFlickerTick(activeDip.depth);
              }
            }
            const dipVal = sampleSteps(activeDip.steps, now - activeDip.start);
            if (dipVal !== null) {
              targetI = dipVal;
            } else {
              activeDip = null;
            }
          }
        }

        const rate = targetI < intensity ? 48 : 24;
        intensity += (targetI - intensity) * Math.min(1, dt * rate);
      }

      // 2. Physical ceiling-hung pendulum driven by organic darkroom wind drafts
      if (reducedMotion) {
        pendAngle = 0;
        pendVel = 0;
        windGust = 0;
        chainWorldAngle = 0;
        chainWorldVel = 0;
      } else {
        if (now >= nextGustAt) {
          windTarget = (Math.random() - 0.5) * 1.5;
          nextGustAt = now + 2000 + Math.random() * 2800;
        }
        windGust += (windTarget - windGust) * Math.min(1, dt * 0.85);

        // Smooth layered wind breeze driving a ~3.5°–6.5° realistic pendant cord swing
        const breezeTarget =
          Math.sin(now * 0.00145) * 0.062 +
          Math.sin(now * 0.00235 + 1.1) * 0.028 +
          windGust * 0.048 +
          pointerRef.current.targetX * 0.024;

        // Damped harmonic pendulum (natural cord frequency ~0.38Hz)
        const stiffness = 5.2;
        const damping = 1.05;
        const pendAccel = (breezeTarget - pendAngle) * stiffness - pendVel * damping;
        pendVel += pendAccel * dt;
        pendAngle = Math.max(-0.175, Math.min(0.175, pendAngle + pendVel * dt));

        // Secondary pendulum for brass pull-chain hanging freely under gravity from the moving socket
        const chainTarget = windGust * 0.04 - pendAccel * 0.08;
        const chainAccel = (chainTarget - chainWorldAngle) * 14.0 - chainWorldVel * 2.8;
        chainWorldVel += chainAccel * dt;
        chainWorldAngle = Math.max(-0.24, Math.min(0.24, chainWorldAngle + chainWorldVel * dt));
      }

      // Convert pendulum radians to exact CSS rotations (CSS +deg = clockwise = left, so negate pendAngle)
      const degPerRad = 180 / Math.PI;
      const lampCssDeg = -pendAngle * degPerRad;
      const chainRelDeg = (pendAngle - chainWorldAngle) * degPerRad;

      // Exact ceiling-pivot coordinates of the moving lamp shade rim & glass bulb
      const pivotX = width * 0.5;
      const sinA = Math.sin(pendAngle);
      const cosA = Math.cos(pendAngle);

      const rimCX = pivotX + sinA * rimY;
      const rimCY = cosA * rimY;
      const bulbX = pivotX + sinA * bulbY;
      const bulbYPos = cosA * bulbY;

      // Cast wall-light pool glides along the tilted central axis of the swinging lamp
      const wallPoolY = height * 0.5;
      const wallPoolX = rimCX + Math.tan(pendAngle) * Math.max(80, wallPoolY - rimCY) - pivotX;

      // Sync all room CSS variables in lockstep with the Canvas rays
      host.style.setProperty('--lamp-i', intensity.toFixed(3));
      host.style.setProperty('--lamp-css-deg', `${lampCssDeg.toFixed(3)}deg`);
      host.style.setProperty('--chain-rel-deg', `${chainRelDeg.toFixed(3)}deg`);
      host.style.setProperty('--lamp-pool-x', `${wallPoolX.toFixed(2)}px`);
      host.style.setProperty('--lamp-sway', `${(sinA * 220).toFixed(2)}px`);

      // 3. Draw volumetric light cone, sweeping angled light rays, and breeze-drifting dust motes
      if (visible) {
        ctx.clearRect(0, 0, width, height);

        const isSafelight = modeRef.current === 'safelight';
        const isMobile = width < 700;

        // Exact tilted left & right edges of the metal cone shade mouth (perpendicular to cord)
        const rimLeftX = rimCX - cosA * rimHalfW;
        const rimLeftY = rimCY + sinA * rimHalfW;
        const rimRightX = rimCX + cosA * rimHalfW;
        const rimRightY = rimCY - sinA * rimHalfW;

        // Cone half-angle emitted by the flared metal hood
        const coneSpread = isMobile ? 0.54 : 0.56;
        const leftRayAngle = pendAngle - coneSpread;
        const rightRayAngle = pendAngle + coneSpread;

        const botLeftX = rimLeftX + Math.tan(leftRayAngle) * (height - rimLeftY);
        const botRightX = rimRightX + Math.tan(rightRayAngle) * (height - rimRightY);
        const botCenterX = bulbX + Math.tan(pendAngle) * (height - bulbYPos);

        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        // A. Wide atmospheric volumetric light cone anchored cleanly to the swinging shade rim
        const coneGrad = ctx.createLinearGradient(bulbX, bulbYPos, botCenterX, height * 0.98);
        if (isSafelight) {
          coneGrad.addColorStop(0, `rgba(255, 82, 38, ${(0.38 * intensity).toFixed(3)})`);
          coneGrad.addColorStop(0.24, `rgba(222, 44, 20, ${(0.2 * intensity).toFixed(3)})`);
          coneGrad.addColorStop(0.64, `rgba(170, 26, 14, ${(0.088 * intensity).toFixed(3)})`);
          coneGrad.addColorStop(1, 'rgba(120, 14, 10, 0)');
        } else {
          coneGrad.addColorStop(0, `rgba(255, 204, 134, ${(0.36 * intensity).toFixed(3)})`);
          coneGrad.addColorStop(0.26, `rgba(244, 150, 68, ${(0.18 * intensity).toFixed(3)})`);
          coneGrad.addColorStop(0.64, `rgba(218, 112, 42, ${(0.078 * intensity).toFixed(3)})`);
          coneGrad.addColorStop(1, 'rgba(180, 82, 24, 0)');
        }

        ctx.beginPath();
        ctx.moveTo(rimLeftX, rimLeftY);
        ctx.lineTo(rimRightX, rimRightY);
        ctx.lineTo(botRightX, height);
        ctx.lineTo(botLeftX, height);
        ctx.closePath();
        ctx.fillStyle = coneGrad;
        ctx.fill();

        // B. Angled volumetric light ray shafts pivoting directly from the moving bulb
        for (let i = 0; i < RAY_SHAFTS.length; i += 1) {
          const ray = RAY_SHAFTS[i];
          const a1 = pendAngle + ray.offset - ray.width * 0.5;
          const a2 = pendAngle + ray.offset + ray.width * 0.5;
          const midA = pendAngle + ray.offset;

          const startOffset = ray.offset * rimHalfW * 0.95;
          const sx = bulbX + cosA * startOffset;
          const sy = bulbYPos - sinA * startOffset;

          const ex1 = sx + Math.tan(a1) * (height - sy);
          const ex2 = sx + Math.tan(a2) * (height - sy);
          const exMid = sx + Math.tan(midA) * (height - sy);

          const rayGrad = ctx.createLinearGradient(sx, sy, exMid, height * 0.92);
          if (isSafelight) {
            rayGrad.addColorStop(0, `rgba(255, 116, 72, ${(ray.alpha * 1.15 * intensity).toFixed(3)})`);
            rayGrad.addColorStop(0.42, `rgba(220, 42, 18, ${(ray.alpha * 0.45 * intensity).toFixed(3)})`);
            rayGrad.addColorStop(1, 'rgba(170, 20, 10, 0)');
          } else {
            rayGrad.addColorStop(0, `rgba(255, 224, 170, ${(ray.alpha * 1.15 * intensity).toFixed(3)})`);
            rayGrad.addColorStop(0.42, `rgba(244, 152, 72, ${(ray.alpha * 0.45 * intensity).toFixed(3)})`);
            rayGrad.addColorStop(1, 'rgba(210, 104, 34, 0)');
          }

          ctx.beginPath();
          ctx.moveTo(sx - cosA * 10, sy + sinA * 10);
          ctx.lineTo(sx + cosA * 10, sy - sinA * 10);
          ctx.lineTo(ex2, height);
          ctx.lineTo(ex1, height);
          ctx.closePath();
          ctx.fillStyle = rayGrad;
          ctx.fill();
        }

        // C. Tighter bright inner hot-core cone directly underneath the moving bulb
        const innerSpread = coneSpread * 0.52;
        const innerLeftX = bulbX - cosA * (rimHalfW * 0.48);
        const innerLeftY = bulbYPos + sinA * (rimHalfW * 0.48);
        const innerRightX = bulbX + cosA * (rimHalfW * 0.48);
        const innerRightY = bulbYPos - sinA * (rimHalfW * 0.48);
        const innerBotL = innerLeftX + Math.tan(pendAngle - innerSpread) * (height - innerLeftY);
        const innerBotR = innerRightX + Math.tan(pendAngle + innerSpread) * (height - innerRightY);

        const innerGrad = ctx.createLinearGradient(bulbX, bulbYPos, botCenterX, height * 0.84);
        if (isSafelight) {
          innerGrad.addColorStop(0, `rgba(255, 130, 82, ${(0.3 * intensity).toFixed(3)})`);
          innerGrad.addColorStop(0.45, `rgba(225, 48, 22, ${(0.1 * intensity).toFixed(3)})`);
          innerGrad.addColorStop(1, 'rgba(180, 22, 12, 0)');
        } else {
          innerGrad.addColorStop(0, `rgba(255, 232, 182, ${(0.3 * intensity).toFixed(3)})`);
          innerGrad.addColorStop(0.45, `rgba(248, 158, 78, ${(0.1 * intensity).toFixed(3)})`);
          innerGrad.addColorStop(1, 'rgba(224, 118, 42, 0)');
        }

        ctx.beginPath();
        ctx.moveTo(innerLeftX, innerLeftY);
        ctx.lineTo(innerRightX, innerRightY);
        ctx.lineTo(innerBotR, height);
        ctx.lineTo(innerBotL, height);
        ctx.closePath();
        ctx.fillStyle = innerGrad;
        ctx.fill();

        // D. Soft downward air bloom directly beneath the moving bulb
        const bulbR = isMobile ? 96 : 150;
        const bulbGrad = ctx.createRadialGradient(bulbX, bulbYPos + 6, 4, bulbX, bulbYPos + 6, bulbR);
        if (isSafelight) {
          bulbGrad.addColorStop(0, `rgba(255, 162, 118, ${(0.75 * intensity).toFixed(3)})`);
          bulbGrad.addColorStop(0.28, `rgba(255, 64, 26, ${(0.42 * intensity).toFixed(3)})`);
          bulbGrad.addColorStop(0.62, `rgba(188, 26, 12, ${(0.14 * intensity).toFixed(3)})`);
          bulbGrad.addColorStop(1, 'rgba(120, 10, 8, 0)');
        } else {
          bulbGrad.addColorStop(0, `rgba(255, 244, 214, ${(0.76 * intensity).toFixed(3)})`);
          bulbGrad.addColorStop(0.26, `rgba(255, 178, 86, ${(0.4 * intensity).toFixed(3)})`);
          bulbGrad.addColorStop(0.6, `rgba(232, 114, 34, ${(0.14 * intensity).toFixed(3)})`);
          bulbGrad.addColorStop(1, 'rgba(180, 74, 18, 0)');
        }
        ctx.fillStyle = bulbGrad;
        ctx.beginPath();
        ctx.arc(bulbX, bulbYPos + 6, bulbR, 0, Math.PI * 2);
        ctx.fill();

        // E. Illuminated darkroom dust motes drifting on the breeze through the swinging cone
        const leftEdgeSlope = Math.tan(leftRayAngle);
        const rightEdgeSlope = Math.tan(rightRayAngle);

        for (let i = 0; i < motes.length; i += 1) {
          const m = motes[i];
          if (!reducedMotion) {
            const breezeDrift = windGust * 0.018 + Math.sin(now * 0.0007 + m.phase) * 0.006;
            m.x += (m.vx + breezeDrift) * dt;
            m.y += m.vy * dt;
            if (m.y < 0.16) {
              m.y = 0.96;
              m.x = 0.18 + Math.random() * 0.64;
            }
            if (m.x < 0.04) m.x = 0.96;
            if (m.x > 0.96) m.x = 0.04;
          }

          const px = m.x * width;
          const py = m.y * height;
          if (py < rimCY) continue;

          const dy = py - rimCY;
          const xMin = rimLeftX + leftEdgeSlope * dy;
          const xMax = rimRightX + rightEdgeSlope * dy;
          const coneCenterX = (xMin + xMax) * 0.5;
          const halfSpan = Math.max(12, (xMax - xMin) * 0.5);
          const distNorm = Math.abs(px - coneCenterX) / halfSpan;

          if (distNorm > 1.04) continue;

          const tY = Math.max(0, Math.min(1, dy / Math.max(1, height - rimCY)));
          const beamMask = Math.max(0, 1 - distNorm * distNorm);
          const depthFade = Math.sin(tY * Math.PI * 0.88 + 0.12);
          const shimmer = 0.65 + 0.35 * Math.sin(now * 0.0022 * m.twinkle + m.phase);
          const a = m.alpha * beamMask * depthFade * shimmer * intensity * 0.8;
          if (a < 0.015) continue;

          ctx.fillStyle = isSafelight
            ? `rgba(255, 168, 128, ${a.toFixed(3)})`
            : `rgba(255, 226, 184, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, m.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      host.removeEventListener('pointermove', onPointerMove);
    };
  }, [hostRef, reducedMotion]);

  return <canvas ref={canvasRef} className="darkroom-light-canvas" aria-hidden="true" />;
}

export default DarkroomLightingCanvas;
