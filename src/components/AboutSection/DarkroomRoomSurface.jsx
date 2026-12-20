import { useEffect, useRef, useState } from 'react';

const VERTEX_SHADER = `
  attribute vec2 aPos;
  varying vec2 vScreenUv;
  void main() {
    vScreenUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  uniform sampler2D uTex;
  uniform vec2 uCanvasSize;
  uniform vec2 uTexSize;
  uniform vec2 uObjPos;
  uniform float uTime;
  uniform float uWind;
  uniform float uPend;
  uniform float uLampI;
  varying vec2 vScreenUv;

  void main() {
    // Exact CSS object-fit: cover + object-position UV mapping (v = 0 top, v = 1 bottom)
    vec2 screenUv = vec2(vScreenUv.x, 1.0 - vScreenUv.y);
    float canvasAspect = uCanvasSize.x / max(1.0, uCanvasSize.y);
    float texAspect = uTexSize.x / max(1.0, uTexSize.y);

    vec2 uv = screenUv;
    if (canvasAspect > texAspect) {
      float scaleY = texAspect / canvasAspect;
      uv.y = (screenUv.y - uObjPos.y) * scaleY + uObjPos.y;
    } else {
      float scaleX = canvasAspect / texAspect;
      uv.x = (screenUv.x - uObjPos.x) * scaleX + uObjPos.x;
    }

    float u = uv.x;
    float v = uv.y;

    // 1. Left linen curtain panel mask (pinned rigid at top rod v=0, drapes down to v~0.84)
    float leftEdgeR = 0.142 + v * 0.028;
    float mLeftX = smoothstep(0.056, 0.084, u) * (1.0 - smoothstep(leftEdgeR - 0.012, leftEdgeR + 0.012, u));
    float mLeftY = smoothstep(0.02, 0.34, v) * (1.0 - smoothstep(0.815, 0.858, v));
    float wLeft = mLeftX * mLeftY;

    // 2. Right linen curtain panel mask (pinned rigid at sloped iron rod v~0.10, ends cleanly above chair)
    float rightEdgeL = 0.236;
    float rightEdgeR = 0.272 + v * 0.022;
    float mRightX = smoothstep(rightEdgeL - 0.008, rightEdgeL + 0.01, u) * (1.0 - smoothstep(rightEdgeR - 0.01, rightEdgeR + 0.008, u));
    float mRightY = smoothstep(0.105, 0.35, v) * (1.0 - smoothstep(0.705, 0.742, v));
    float wRight = mRightX * mRightY;

    // Synchronized gentle darkroom wind billow + organic traveling vertical linen cloth ripples
    float gustDrive = uWind * 0.55 + uPend * 3.8;

    float waveL =
      sin(v * 11.5 - uTime * 1.95 + u * 22.0) * 0.55 +
      sin(v * 20.0 - uTime * 2.85 - u * 16.0) * 0.25 +
      gustDrive * 0.72;

    float waveR =
      sin(v * 12.5 - uTime * 2.1 + u * 24.0 + 1.35) * 0.52 +
      sin(v * 22.0 - uTime * 3.05 - u * 18.0 + 0.7) * 0.26 +
      gustDrive * 0.85;

    // Stronger lower-hem displacement matching real hanging cloth gravity
    float gravityL = pow(clamp(v / 0.84, 0.0, 1.0), 1.35);
    float gravityR = pow(clamp((v - 0.1) / 0.63, 0.0, 1.0), 1.35);

    float dispX = -(wLeft * waveL * gravityL * 0.0085 + wRight * waveR * gravityR * 0.0092);
    float dispY = (wLeft * cos(v * 10.0 - uTime * 1.8) * gravityL + wRight * cos(v * 11.0 - uTime * 2.0 + 1.2) * gravityR) * 0.0018;

    vec2 sampleUv = clamp(uv + vec2(dispX, dispY), vec2(0.001), vec2(0.999));
    vec4 col = texture2D(uTex, sampleUv);

    // Subtle real-time light/shadow ripple across moving linen folds catching the tungsten lamp
    float foldL = cos(v * 11.5 - uTime * 1.95 + u * 22.0) * wLeft * gravityL;
    float foldR = cos(v * 12.5 - uTime * 2.1 + u * 24.0 + 1.35) * wRight * gravityR;
    float foldShade = (foldL + foldR) * (0.045 + uLampI * 0.055);
    col.rgb += vec3(foldShade * 1.08, foldShade * 0.94, foldShade * 0.78);

    gl_FragColor = col;
  }
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * GPU-accelerated photographic room surface that renders the exact darkroom
 * photograph while subtly rippling ONLY the two hanging dark-linen curtain
 * panels in lockstep with the overhead lamp's live wind & pendulum physics.
 * Automatically falls back to the crisp <img> underneath if WebGL is unavailable
 * or prefers-reduced-motion is enabled.
 */
export function DarkroomRoomSurface({
  src,
  windStateRef,
  isInView = false,
  paused = false,
  reducedMotion = false,
}) {
  const canvasRef = useRef(null);
  const inViewRef = useRef(isInView);
  const pausedRef = useRef(paused);
  const [glReady, setGlReady] = useState(false);

  inViewRef.current = isInView;
  pausedRef.current = paused;

  useEffect(() => {
    if (reducedMotion) {
      setGlReady(false);
      return undefined;
    }

    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      premultipliedAlpha: false,
      powerPreference: 'default',
    });
    if (!gl) return undefined;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return undefined;

    const program = gl.createProgram();
    if (!program) return undefined;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return undefined;
    }
    gl.useProgram(program);

    // Full-screen quad
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTex = gl.getUniformLocation(program, 'uTex');
    const uCanvasSize = gl.getUniformLocation(program, 'uCanvasSize');
    const uTexSize = gl.getUniformLocation(program, 'uTexSize');
    const uObjPos = gl.getUniformLocation(program, 'uObjPos');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uWind = gl.getUniformLocation(program, 'uWind');
    const uPend = gl.getUniformLocation(program, 'uPend');
    const uLampI = gl.getUniformLocation(program, 'uLampI');

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let texW = 1408;
    let texH = 768;
    let imgLoaded = false;
    let destroyed = false;
    let rafId = 0;
    const startTime = performance.now();

    const drawFrame = (now) => {
      if (!imgLoaded || destroyed) return;
      const elapsed = (now - startTime) * 0.001;
      const wState = windStateRef?.current || { windGust: 0.3, pendAngle: 0, intensity: 0.94 };
      const isMobile = window.innerWidth <= 640;

      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(uTex, 0);
      gl.uniform2f(uCanvasSize, canvas.width, canvas.height);
      gl.uniform2f(uTexSize, texW, texH);
      gl.uniform2f(uObjPos, isMobile ? 0.46 : 0.5, 0.54);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uWind, wState.windGust);
      gl.uniform1f(uPend, wState.pendAngle);
      gl.uniform1f(uLampI, wState.intensity);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.round(rect.width * dpr));
      const h = Math.max(320, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      drawFrame(performance.now());
    };
    resize();

    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (destroyed) return;
      texW = img.naturalWidth || 1408;
      texH = img.naturalHeight || 768;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      imgLoaded = true;
      drawFrame(performance.now());
      setGlReady(true);
    };
    img.src = src;

    const render = (now) => {
      if (destroyed) return;
      if (imgLoaded && inViewRef.current && !pausedRef.current) {
        drawFrame(now);
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      gl.deleteTexture(texture);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [src, windStateRef, reducedMotion]);

  return (
    <div className="darkroom-photo-layer" aria-hidden="true">
      <img
        src={src}
        alt=""
        className="darkroom-photo"
        referrerPolicy="no-referrer"
        draggable={false}
      />
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          className={`darkroom-photo-canvas ${glReady ? 'is-ready' : ''}`.trim()}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export default DarkroomRoomSurface;
