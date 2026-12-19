import { useEffect, useRef } from 'react';
import { playLampFlickerTick } from '../AboutTransition/filmRollAudio';

/**
 * Real-time photorealistic 3D-parallax studio lamp, open-window rain & breeze engine:
 * - Multi-plane 3D camera parallax (--cam-x, --cam-y) separating the foreground
 *   hanging pendant lamp, mid-air volumetric light rays + Z-depth bokeh dust motes,
 *   and the textured plaster back wall so the room has genuine 3D spatial depth.
 * - Ceiling-hung pendulum physics driven by night drafts entering from the open
 *   left casement window + stochastic tungsten filament flicker.
 * - Subtle faint rain streaks drifting outside the open left window pane.
 */
export function DarkroomLightingCanvas({
  hostRef,
  windStateRef,
  lampOn = false,
  igniteSignal = 0,
  isInView = false,
  reducedMotion = false,
}) {
  const canvasRef = useRef(null);
  const lampOnRef = useRef(lampOn);
  const inViewRef = useRef(isInView);
  const igniteQueueRef = useRef(0);
  const pointerRef = useRef({ targetX: 0, targetY: 0, camX: 0, camY: 0 });

  lampOnRef.current = lampOn;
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
    let cordLen = 84;
    let shadeW = 204;
    let rimY = 170;
    let bulbY = 176;
    let rimHalfW = 88;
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
        ? Math.round(Math.max(36, Math.min(58, height * 0.065)))
        : Math.round(Math.max(52, Math.min(92, height * 0.095)));
      shadeW = isMobile ? 142 : 182;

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
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      pointerRef.current.targetX = Math.max(-1, Math.min(1, nx));
      pointerRef.current.targetY = Math.max(-1, Math.min(1, ny));
    };
    const onPointerLeave = () => {
      pointerRef.current.targetX = 0;
      pointerRef.current.targetY = 0;
    };
    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave, { passive: true });

    // Seed 84 multi-depth 3D dust motes (z: 0.25 distant specks -> 1.0 near foreground bokeh)
    const motes = Array.from({ length: 84 }, () => {
      const z = 0.25 + Math.random() * 0.75;
      return {
        x: Math.random(),
        y: 0.12 + Math.random() * 0.86,
        z,
        r: (0.55 + Math.random() * 1.45) * (0.65 + z * 0.95),
        vx: (Math.random() - 0.5) * 0.0085 * (0.6 + z * 0.65),
        vy: -(0.0025 + Math.random() * 0.0085) * (0.6 + z * 0.55),
        phase: Math.random() * Math.PI * 2,
        twinkle: 0.6 + Math.random() * 1.8,
        alpha: (0.24 + Math.random() * 0.56) * (0.6 + z * 0.4),
      };
    });

    // Stochastic realistic ballast/filament flicker + cinema rack-focus state
    let intensity = lampOnRef.current ? 0.94 : 0;
    let roomBlurPx = lampOnRef.current ? 0 : 7.0;
    let roomBreathe = lampOnRef.current ? 1.0 : 1.028;
    let nextEventAt = performance.now() + 1400 + Math.random() * 1400;
    let activeDip = null;
    let ignitionStart = 0;
    let focusStart = 0;
    let lastTime = performance.now();
    let rafId = 0;

    // Physical ceiling-hung pendulum state (positive pendAngle = lamp swings RIGHT)
    let pendAngle = 0.025;
    let pendVel = 0.03;
    let windGust = 0.35;
    let windTarget = 0.45;
    let nextGustAt = performance.now() + 1800 + Math.random() * 2400;

    // Secondary pendulum for the hanging brass pull-chain
    let chainWorldAngle = 0.012;
    let chainWorldVel = 0;

    // Slow, realistic incandescent filament warm-up with authentic ballast stutter (0 -> 1.85s)
    const IGNITION_STEPS = [
      { t: 0, v: 0.0 },
      { t: 95, v: 0.28 },
      { t: 165, v: 0.07 },
      { t: 290, v: 0.56 },
      { t: 380, v: 0.16 },
      { t: 560, v: 0.68 },
      { t: 740, v: 0.42 },
      { t: 1080, v: 0.82 },
      { t: 1450, v: 0.9 },
      { t: 1880, v: 0.95 },
    ];

    // Authentic 35mm cinema camera rack-focus curve:
    // Smoothly pulls from 7.0px defocus -> micro-hunt slight overshoot around 1.65s -> tack-sharp 0px at 2.85s
    const RACK_FOCUS_STEPS = [
      { t: 0, v: 7.0 },
      { t: 320, v: 6.4 },
      { t: 920, v: 3.3 },
      { t: 1420, v: 1.05 },
      { t: 1720, v: 1.68 }, // realistic manual cinema lens micro-hunt before locking plane
      { t: 2220, v: 0.42 },
      { t: 2850, v: 0.0 },
    ];

    const sampleSteps = (steps, elapsed) => {
      for (let i = 0; i < steps.length - 1; i += 1) {
        const a = steps[i];
        const b = steps[i + 1];
        if (elapsed >= a.t && elapsed <= b.t) {
          const u = (elapsed - a.t) / Math.max(1, b.t - a.t);
          // Smoothstep easing between focus keyframes so lens motion feels optical & fluid
          const eased = u * u * (3 - 2 * u);
          return a.v + (b.v - a.v) * eased;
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

    const RAY_SHAFTS = [
      { offset: -0.26, width: 0.11, alpha: 0.12 },
      { offset: -0.09, width: 0.13, alpha: 0.15 },
      { offset: 0.08, width: 0.12, alpha: 0.14 },
      { offset: 0.25, width: 0.1, alpha: 0.11 },
    ];

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const visible = inViewRef.current;
      const isOn = lampOnRef.current;

      if (igniteQueueRef.current > 0) {
        const triggerTime = igniteQueueRef.current;
        igniteQueueRef.current = 0;

        if (isOn) {
          ignitionStart = reducedMotion ? 0 : triggerTime;
          focusStart = triggerTime;
          if (!reducedMotion) {
            playLampFlickerTick(0.8);
          }
        } else {
          ignitionStart = 0;
          focusStart = 0;
          activeDip = null;
        }

        if (!reducedMotion) {
          const dir = pendVel >= 0 ? 1 : -1;
          pendVel += dir * 0.34;
          chainWorldVel -= dir * 0.45;
        }
      }

      // Smooth 3D camera parallax interpolation (gives foreground lamp vs back wall true Z separation)
      if (reducedMotion) {
        pointerRef.current.camX = 0;
        pointerRef.current.camY = 0;
      } else {
        const camLerp = Math.min(1, dt * 3.4);
        pointerRef.current.camX += (pointerRef.current.targetX - pointerRef.current.camX) * camLerp;
        pointerRef.current.camY += (pointerRef.current.targetY - pointerRef.current.camY) * camLerp;
      }
      const { camX, camY } = pointerRef.current;

      // 1. Live stochastic filament warm-up & flicker (or smooth ember cool-down when OFF)
      if (!isOn) {
        intensity += (0 - intensity) * Math.min(1, dt * 5.2);
        if (intensity < 0.002) intensity = 0;
      } else if (reducedMotion) {
        intensity += (0.96 - intensity) * Math.min(1, dt * 3.2);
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
            nextEventAt = now + 1500 + Math.random() * 1600;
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

        const rate = ignitionStart > 0 ? 12 : targetI < intensity ? 48 : 24;
        intensity += (targetI - intensity) * Math.min(1, dt * rate);
      }

      // 1b. Cinema camera rack-focus simulation (defocused in the dark -> slow optical focus pull -> tack sharp)
      let targetBlur = 7.0;
      if (!isOn) {
        targetBlur = 7.0;
      } else if (reducedMotion) {
        targetBlur = 0.0;
      } else if (focusStart > 0) {
        const focusSample = sampleSteps(RACK_FOCUS_STEPS, now - focusStart);
        if (focusSample !== null) {
          targetBlur = focusSample;
        } else {
          focusStart = 0;
          targetBlur = 0.0;
        }
      } else {
        targetBlur = 0.0;
      }

      const focusRate = !isOn ? 3.2 : reducedMotion ? 4.0 : 8.5;
      roomBlurPx += (targetBlur - roomBlurPx) * Math.min(1, dt * focusRate);
      if (roomBlurPx < 0.02) roomBlurPx = 0;

      // Subtle optical prime-lens focus breathing (1.028 defocused -> 1.000 tack-sharp)
      const targetBreathe = 1.0 + (roomBlurPx / 7.0) * 0.028;
      roomBreathe += (targetBreathe - roomBreathe) * Math.min(1, dt * 6.0);

      // 2. Ceiling-hung pendulum driven by gentle organic darkroom air drafts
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

        const breezeTarget =
          Math.sin(now * 0.00145) * 0.062 +
          Math.sin(now * 0.00235 + 1.1) * 0.028 +
          windGust * 0.046 +
          camX * 0.022;

        const stiffness = 5.2;
        const damping = 1.05;
        const pendAccel = (breezeTarget - pendAngle) * stiffness - pendVel * damping;
        pendVel += pendAccel * dt;
        pendAngle = Math.max(-0.175, Math.min(0.175, pendAngle + pendVel * dt));

        const chainTarget = windGust * 0.045 - pendAccel * 0.08;
        const chainAccel = (chainTarget - chainWorldAngle) * 14.0 - chainWorldVel * 2.8;
        chainWorldVel += chainAccel * dt;
        chainWorldAngle = Math.max(-0.24, Math.min(0.24, chainWorldAngle + chainWorldVel * dt));
      }

      const degPerRad = 180 / Math.PI;
      const lampCssDeg = -pendAngle * degPerRad;
      const chainRelDeg = (pendAngle - chainWorldAngle) * degPerRad;

      // Foreground lamp sits closer to camera in Z-space than the back wall (+16px parallax offset)
      const lampParallaxX = camX * 16;
      const pivotX = width * 0.5 + lampParallaxX;
      const sinA = Math.sin(pendAngle);
      const cosA = Math.cos(pendAngle);

      const rimCX = pivotX + sinA * rimY;
      const rimCY = cosA * rimY;
      const bulbX = pivotX + sinA * bulbY;
      const bulbYPos = cosA * bulbY;

      const wallPoolY = height * 0.52;
      const wallPoolX = rimCX + Math.tan(pendAngle) * Math.max(80, wallPoolY - rimCY) - width * 0.5;

      host.style.setProperty('--lamp-i', intensity.toFixed(3));
      host.style.setProperty('--room-blur', `${roomBlurPx.toFixed(2)}px`);
      host.style.setProperty('--room-breathe', roomBreathe.toFixed(4));
      host.style.setProperty('--lamp-css-deg', `${lampCssDeg.toFixed(3)}deg`);
      host.style.setProperty('--chain-rel-deg', `${chainRelDeg.toFixed(3)}deg`);
      host.style.setProperty('--lamp-pool-x', `${wallPoolX.toFixed(2)}px`);
      host.style.setProperty('--lamp-parallax-x', `${lampParallaxX.toFixed(2)}px`);
      host.style.setProperty('--cam-x', camX.toFixed(4));
      host.style.setProperty('--cam-y', camY.toFixed(4));

      if (windStateRef?.current) {
        windStateRef.current.windGust = windGust;
        windStateRef.current.pendAngle = pendAngle;
        windStateRef.current.intensity = intensity;
      }

      // 3. Draw volumetric cone, sweeping angled light rays & 3D bokeh dust motes
      if (visible) {
        ctx.clearRect(0, 0, width, height);

        const isMobile = width < 700;
        const rimLeftX = rimCX - cosA * rimHalfW;
        const rimLeftY = rimCY + sinA * rimHalfW;
        const rimRightX = rimCX + cosA * rimHalfW;
        const rimRightY = rimCY - sinA * rimHalfW;

        const coneSpread = isMobile ? 0.54 : 0.56;
        const leftRayAngle = pendAngle - coneSpread;
        const rightRayAngle = pendAngle + coneSpread;

        const botLeftX = rimLeftX + Math.tan(leftRayAngle) * (height - rimLeftY);
        const botRightX = rimRightX + Math.tan(rightRayAngle) * (height - rimRightY);
        const botCenterX = bulbX + Math.tan(pendAngle) * (height - bulbYPos);

        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        if (intensity > 0.005) {
          // A. Wide atmospheric volumetric light cone anchored cleanly to the swinging shade rim
          const coneGrad = ctx.createLinearGradient(bulbX, bulbYPos, botCenterX, height * 0.96);
          coneGrad.addColorStop(0, `rgba(255, 202, 132, ${(0.34 * intensity).toFixed(3)})`);
          coneGrad.addColorStop(0.28, `rgba(244, 148, 66, ${(0.17 * intensity).toFixed(3)})`);
          coneGrad.addColorStop(0.66, `rgba(218, 112, 42, ${(0.072 * intensity).toFixed(3)})`);
          coneGrad.addColorStop(1, 'rgba(180, 82, 24, 0)');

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

            const rayGrad = ctx.createLinearGradient(sx, sy, exMid, height * 0.9);
            rayGrad.addColorStop(0, `rgba(255, 224, 170, ${(ray.alpha * 1.12 * intensity).toFixed(3)})`);
            rayGrad.addColorStop(0.42, `rgba(244, 152, 72, ${(ray.alpha * 0.44 * intensity).toFixed(3)})`);
            rayGrad.addColorStop(1, 'rgba(210, 104, 34, 0)');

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
          innerGrad.addColorStop(0, `rgba(255, 232, 182, ${(0.29 * intensity).toFixed(3)})`);
          innerGrad.addColorStop(0.45, `rgba(248, 158, 78, ${(0.095 * intensity).toFixed(3)})`);
          innerGrad.addColorStop(1, 'rgba(224, 118, 42, 0)');

          ctx.beginPath();
          ctx.moveTo(innerLeftX, innerLeftY);
          ctx.lineTo(innerRightX, innerRightY);
          ctx.lineTo(innerBotR, height);
          ctx.lineTo(innerBotL, height);
          ctx.closePath();
          ctx.fillStyle = innerGrad;
          ctx.fill();

          // D. Soft downward air bloom directly beneath the moving bulb
          const bulbR = isMobile ? 96 : 154;
          const bulbGrad = ctx.createRadialGradient(bulbX, bulbYPos + 6, 4, bulbX, bulbYPos + 6, bulbR);
          bulbGrad.addColorStop(0, `rgba(255, 244, 214, ${(0.76 * intensity).toFixed(3)})`);
          bulbGrad.addColorStop(0.26, `rgba(255, 178, 86, ${(0.4 * intensity).toFixed(3)})`);
          bulbGrad.addColorStop(0.6, `rgba(232, 114, 34, ${(0.14 * intensity).toFixed(3)})`);
          bulbGrad.addColorStop(1, 'rgba(180, 74, 18, 0)');
          ctx.fillStyle = bulbGrad;
          ctx.beginPath();
          ctx.arc(bulbX, bulbYPos + 6, bulbR, 0, Math.PI * 2);
          ctx.fill();

          // E. Multi-depth 3D dust motes illuminated inside the swinging tungsten beam
          const leftEdgeSlope = Math.tan(leftRayAngle);
          const rightEdgeSlope = Math.tan(rightRayAngle);

          for (let i = 0; i < motes.length; i += 1) {
            const m = motes[i];
            if (!reducedMotion) {
              const breezeDrift = windGust * 0.018 * (0.6 + m.z * 0.6) + Math.sin(now * 0.0007 + m.phase) * 0.005;
              m.x += (m.vx + breezeDrift) * dt;
              m.y += m.vy * dt;
              if (m.y < 0.12) {
                m.y = 0.96;
                m.x = 0.14 + Math.random() * 0.72;
              }
              if (m.x > 0.96) m.x = 0.04;
              if (m.x < 0.04) m.x = 0.96;
            }

            const px = m.x * width + camX * (m.z * 32 - 8);
            const py = m.y * height + camY * (m.z * 18 - 4);
            if (py < rimCY) continue;

            const dy = py - rimCY;
            const xMin = rimLeftX + leftEdgeSlope * dy;
            const xMax = rimRightX + rightEdgeSlope * dy;
            const coneCenterX = (xMin + xMax) * 0.5;
            const halfSpan = Math.max(12, (xMax - xMin) * 0.5);
            const distNorm = Math.abs(px - coneCenterX) / halfSpan;
            if (distNorm > 1.05) continue;

            const tY = Math.max(0, Math.min(1, dy / Math.max(1, height - rimCY)));
            const beamMask = Math.max(0, 1 - distNorm * distNorm);
            const depthFade = Math.sin(tY * Math.PI * 0.88 + 0.12);
            const shimmer = 0.65 + 0.35 * Math.sin(now * 0.0022 * m.twinkle + m.phase);
            const a = m.alpha * beamMask * depthFade * shimmer * intensity * 0.84;
            if (a < 0.015) continue;

            if (m.z > 0.78 && m.r > 1.7) {
              const bokehR = m.r * 2.1;
              const g = ctx.createRadialGradient(px, py, 0, px, py, bokehR);
              g.addColorStop(0, `rgba(255, 224, 180, ${(a * 0.72).toFixed(3)})`);
              g.addColorStop(0.55, `rgba(255, 224, 180, ${(a * 0.25).toFixed(3)})`);
              g.addColorStop(1, 'rgba(255, 224, 180, 0)');
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(px, py, bokehR, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.fillStyle = `rgba(255, 226, 184, ${a.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(px, py, m.r, 0, Math.PI * 2);
              ctx.fill();
            }
          }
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
      host.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [hostRef, windStateRef, reducedMotion]);

  return <canvas ref={canvasRef} className="darkroom-light-canvas" aria-hidden="true" />;
}

export default DarkroomLightingCanvas;
