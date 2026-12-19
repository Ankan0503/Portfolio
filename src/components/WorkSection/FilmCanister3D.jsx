import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Shared dimensional constants exported so FilmRollStage aligns 1:1 with the 3D canister
export const CANISTER_3D_METRICS = {
  BODY_H: 2.02,
  CAP_H: 0.18,
  KNOB_H: 0.18,
  BASE_R: 0.72,
  VISIBLE_WORLD_H: 2.98,
  LOOK_Y: 0.08,
};

function detectSoftwareGl() {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function createWrapTexture(renderer, projectCount = 5) {
  const W = 1024;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Rich warm Kodachrome marigold-yellow analog film canister label base (stays vivid under ACESFilmic)
  const baseGrad = ctx.createLinearGradient(0, 0, W, 0);
  baseGrad.addColorStop(0.0, '#DE9B12');
  baseGrad.addColorStop(0.24, '#F5BE24');
  baseGrad.addColorStop(0.5, '#F2B21B');
  baseGrad.addColorStop(0.76, '#F7C22E');
  baseGrad.addColorStop(1.0, '#D48E0D');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle vertical paper fiber mottling
  for (let i = 0; i < 850; i += 1) {
    const x = (i * 197.3) % W;
    const y = (i * 351.7) % H;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,220,0.08)' : 'rgba(120,70,6,0.06)';
    ctx.fillRect(x, y, 2, 18 + (i % 24));
  }

  // Cheerful retro color accent bands along top & bottom rim
  ctx.fillStyle = '#FF5A7E';
  ctx.fillRect(0, 0, W, 42);
  ctx.fillStyle = '#FF7E29';
  ctx.fillRect(0, 42, W, 24);
  ctx.fillStyle = '#2EA87A';
  ctx.fillRect(0, H - 66, W, 24);
  ctx.fillStyle = '#8B68DE';
  ctx.fillRect(0, H - 42, W, 42);

  // Crisp registration hairlines framing the yellow label
  ctx.fillStyle = 'rgba(36, 27, 24, 0.48)';
  ctx.fillRect(0, 66, W, 4);
  ctx.fillRect(0, H - 70, W, 4);

  // Warm ivory "Notes" strip along right front edge (text safely above cutaway window!)
  const ivoryX = 612;
  const ivoryW = 84;
  const ig = ctx.createLinearGradient(ivoryX, 0, ivoryX + ivoryW, 0);
  ig.addColorStop(0, '#FBF6EF');
  ig.addColorStop(0.55, '#F2E9DE');
  ig.addColorStop(1, '#DFD3C5');
  ctx.fillStyle = ig;
  ctx.fillRect(ivoryX, 70, ivoryW, H - 140);
  ctx.fillStyle = 'rgba(36, 27, 24, 0.28)';
  ctx.fillRect(ivoryX, 70, 3, H - 140);

  ctx.fillStyle = 'rgba(92, 80, 73, 0.18)';
  for (let y = 140; y < 500; y += 64) {
    ctx.fillRect(ivoryX + 12, y, ivoryW - 24, 2);
  }
  ctx.save();
  ctx.translate(ivoryX + ivoryW * 0.54, 470);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#4A3D37';
  ctx.font = '700 28px "DM Sans", ui-sans-serif, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Notes: AG · ARCHIVE', 0, 0);
  ctx.restore();

  // Rear DX silver/black contact pattern
  const drawDxCode = (startX) => {
    const cols = 2;
    const rows = 6;
    const cw = 36;
    const ch = 64;
    ctx.fillStyle = '#261F1C';
    ctx.fillRect(startX - 8, 180, cols * (cw + 12) + 8, rows * (ch + 14) + 20);
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const isMetal = (r * 3 + c * 5) % 2 === 0;
        ctx.fillStyle = isMetal ? '#D5CBC2' : '#16110F';
        ctx.fillRect(startX + c * (cw + 12), 196 + r * (ch + 14), cw, ch);
      }
    }
  };
  drawDxCode(110);
  drawDxCode(826);

  // Main front typography shifted cleanly above the horizontal roll inspection window
  ctx.fillStyle = 'rgba(36, 27, 24, 0.34)';
  ctx.fillRect(348, 114, 3, H - 230);

  ctx.fillStyle = '#241B18';
  ctx.font = '800 32px "DM Sans", ui-sans-serif, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AG · 400', 474, 122);

  ctx.fillStyle = '#E85D2A';
  ctx.fillRect(370, 100, 16, 22);
  ctx.fillStyle = '#FFE066';
  ctx.fillRect(374, 105, 8, 5);
  ctx.fillRect(374, 113, 8, 5);

  ctx.save();
  ctx.translate(476, 315);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#241B18';

  ctx.font = '700 22px ui-monospace, Menlo, monospace';
  ctx.globalAlpha = 0.85;
  ctx.fillText('■ 35MM ARCHIVE', 0, -92);

  ctx.globalAlpha = 1;
  ctx.font = '800 32px "DM Sans", ui-sans-serif, sans-serif';
  ctx.fillText('No. of exposures', 28, -38);

  ctx.font = '700 22px ui-monospace, Menlo, monospace';
  const ticks = Array.from({ length: projectCount }, (_, i) => `0${i + 1}`).join(' · ');
  ctx.fillText(ticks, 28, -4);

  ctx.fillStyle = '#D9531E';
  ctx.fillRect(-145, 16, 290, 5);

  ctx.fillStyle = '#241B18';
  ctx.font = '800 30px "DM Sans", ui-sans-serif, sans-serif';
  ctx.fillText('REEL 001 · AG', 0, 62);
  ctx.restore();

  // LARGE, unmistakable front Roll Inspection Cutaway Window spanning almost the full front diameter
  // Centered on u=0.5 (x=512) so the user clearly watches the INNER coiled 35mm film roll get
  // dramatically thinner toward the brushed-steel spindle as it unrolls & thicker when rewound!
  const winX = 330;
  const winY = 530;
  const winW = 364;
  const winH = 342;

  // Header caption directly above cutaway window
  ctx.fillStyle = '#241B18';
  ctx.font = '800 22px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('INNER ROLL · SPOOL', winX + winW / 2, winY - 22);

  // Outer machined dark bezel border around cutaway window
  drawRoundedRectPath(ctx, winX - 14, winY - 14, winW + 28, winH + 28, 30);
  ctx.fillStyle = '#1C1613';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255, 226, 198, 0.48)';
  ctx.stroke();

  // Scale tick marks beneath the window showing full -> empty spool radius
  ctx.fillStyle = '#241B18';
  ctx.font = '800 18px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('F', winX + 22, winY + winH + 38);
  ctx.fillText('½', winX + winW * 0.28, winY + winH + 38);
  ctx.fillText('0', winX + winW / 2, winY + winH + 38);
  ctx.fillText('½', winX + winW * 0.72, winY + winH + 38);
  ctx.fillText('F', winX + winW - 22, winY + winH + 38);

  // Crisp tick lines pointing upward into the window bottom bezel
  ctx.fillStyle = '#1C1613';
  [winX + 22, winX + winW * 0.28, winX + winW / 2, winX + winW * 0.72, winX + winW - 22].forEach((tx) => {
    ctx.fillRect(tx - 1.5, winY + winH + 10, 3, 12);
  });

  // Punch completely transparent opening through the marigold wrap so the real 3D inner coil pops!
  ctx.save();
  drawRoundedRectPath(ctx, winX, winY, winW, winH, 20);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fill();
  ctx.restore();

  // Subtle rim highlight along window edge
  drawRoundedRectPath(ctx, winX, winY, winW, winH, 20);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 232, 204, 0.55)';
  ctx.stroke();

  // Slight film seam line on back side
  ctx.fillStyle = 'rgba(20, 14, 12, 0.35)';
  ctx.fillRect(0, 70, 8, H - 140);
  ctx.fillRect(W - 8, 70, 8, H - 140);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.needsUpdate = true;
  return tex;
}

function createInnerCoilTexture(renderer) {
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // High-contrast rich dark film base with warm amber/tangerine emulsion stripes so
  // spinning AND radius shrinking are unmistakable through the bright aluminum cutaway window!
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0.0, '#1E1512');
  g.addColorStop(0.25, '#3E261A');
  g.addColorStop(0.5, '#5C3723');
  g.addColorStop(0.75, '#342016');
  g.addColorStop(1.0, '#18110E');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Crisp ivory 35mm sprocket holes + amber stripes centered squarely inside the cutaway window UV band
  ctx.fillStyle = '#F5EDE4';
  for (let x = 0; x < W; x += 32) {
    drawRoundedRectPath(ctx, x + 7, 272, 18, 22, 4);
    ctx.fill();
    drawRoundedRectPath(ctx, x + 7, 404, 18, 22, 4);
    ctx.fill();
    // Secondary row higher up for any top-angled reflections
    drawRoundedRectPath(ctx, x + 7, 92, 18, 22, 4);
    ctx.fill();
  }

  // Distinct bright tangerine & cream horizontal film bands squarely framed inside the window
  ctx.fillStyle = '#FF781F';
  ctx.fillRect(0, 314, W, 20);
  ctx.fillStyle = '#FFD166';
  ctx.fillRect(0, 338, W, 12);
  ctx.fillStyle = '#FF781F';
  ctx.fillRect(0, 354, W, 20);

  // Bold vertical film frame divider ticks so rapid spin reads unmistakably
  ctx.fillStyle = 'rgba(255, 224, 188, 0.34)';
  for (let x = 0; x < W; x += 64) {
    ctx.fillRect(x, 268, 4, 162);
  }

  // Crisp film code label printed on the wound coil itself
  ctx.fillStyle = 'rgba(255, 246, 234, 0.94)';
  ctx.font = '800 22px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('35MM FILM', W * 0.25, 396);
  ctx.fillText('35MM FILM', W * 0.75, 396);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createPaperRoughnessTexture() {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(S, S);
  const data = img.data;
  for (let i = 0; i < S * S; i += 1) {
    const hash = Math.sin(i * 12.9898 + (i % S) * 78.233) * 43758.5453;
    const n = hash - Math.floor(hash);
    const v = Math.round(98 + n * 42);
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createVelvetBumpTexture() {
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(S, S);
  const data = img.data;
  for (let i = 0; i < S * S; i += 1) {
    const hash = Math.sin(i * 41.31 + (i % S) * 19.77) * 29431.23;
    const n = hash - Math.floor(hash);
    const v = Math.round(60 + n * 165);
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  return tex;
}

function createContactShadowTexture() {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, S * 0.08, S / 2, S / 2, S * 0.48);
  g.addColorStop(0.0, 'rgba(26, 18, 15, 0.52)');
  g.addColorStop(0.45, 'rgba(30, 22, 18, 0.26)');
  g.addColorStop(0.78, 'rgba(36, 27, 24, 0.08)');
  g.addColorStop(1.0, 'rgba(36, 27, 24, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSteppedCapGeometry(outerR, innerR, height, isTop) {
  const pts = [];
  if (isTop) {
    pts.push(new THREE.Vector2(innerR * 0.62, 0));
    pts.push(new THREE.Vector2(outerR * 0.96, 0));
    pts.push(new THREE.Vector2(outerR * 1.03, height * 0.08));
    pts.push(new THREE.Vector2(outerR * 1.055, height * 0.22));
    pts.push(new THREE.Vector2(outerR * 1.05, height * 0.72));
    pts.push(new THREE.Vector2(outerR * 1.07, height * 0.84));
    pts.push(new THREE.Vector2(outerR * 1.01, height * 0.98));
    pts.push(new THREE.Vector2(outerR * 0.88, height));
    pts.push(new THREE.Vector2(outerR * 0.82, height * 0.88));
    pts.push(new THREE.Vector2(innerR, height * 0.86));
    pts.push(new THREE.Vector2(innerR * 0.92, height * 0.98));
    pts.push(new THREE.Vector2(innerR * 0.56, height * 0.98));
  } else {
    pts.push(new THREE.Vector2(0, 0));
    pts.push(new THREE.Vector2(outerR * 0.86, 0));
    pts.push(new THREE.Vector2(outerR * 1.02, height * 0.06));
    pts.push(new THREE.Vector2(outerR * 1.065, height * 0.2));
    pts.push(new THREE.Vector2(outerR * 1.05, height * 0.74));
    pts.push(new THREE.Vector2(outerR * 1.055, height * 0.88));
    pts.push(new THREE.Vector2(outerR * 0.97, height));
    pts.push(new THREE.Vector2(innerR * 0.62, height));
  }
  const geo = new THREE.LatheGeometry(pts, 64);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Rigid, realistic Three.js PBR 35mm metal film canister:
 * - Outer metal body, crimped caps, and velvet exit jaws NEVER shrink or stretch.
 * - ONLY the inner coiled film spool visible through the front inspection window
 *   shrinks/thickens using true constant-area physics as film unrolls & rewinds.
 * - Full top rewind knob, crimped caps, and contact shadow stay 100% visible inside H.
 */
export function FilmCanister3D({
  physicsRef,
  metricsRef,
  geomRef,
  projectCount = 5,
  className = '',
  style,
}) {
  const mountRef = useRef(null);
  const projectCountRef = useRef(projectCount);
  projectCountRef.current = projectCount;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const isSoftwareGl = detectSoftwareGl();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
      premultipliedAlpha: true,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    mount.appendChild(canvas);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const { BODY_H, CAP_H, KNOB_H, BASE_R, VISIBLE_WORLD_H, LOOK_Y } = CANISTER_3D_METRICS;

    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);

    // Balanced warm/cool 3-point studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf3f6ff, 0xe8cfb4, 0.96);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.35);
    keyLight.position.set(-4.2, 5.2, 5.8);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.camera.left = -2.2;
      keyLight.shadow.camera.right = 2.2;
      keyLight.shadow.camera.top = 2.4;
      keyLight.shadow.camera.bottom = -2.4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffb878, 1.35);
    rimLight.position.set(4.5, 1.8, -2.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xdce8ff, 0.72);
    fillLight.position.set(3.2, -1.2, 4.4);
    scene.add(fillLight);

    // Procedural textures (zero external dependencies)
    const wrapTex = createWrapTexture(renderer, projectCountRef.current);
    const coilTex = createInnerCoilTexture(renderer);
    const paperRoughTex = createPaperRoughnessTexture();
    const velvetBumpTex = createVelvetBumpTexture();
    const contactShadowTex = createContactShadowTexture();

    // Materials with clear roughness/metalness contrast (>= 0.25) across adjacent parts
    // Transparent cutout window reveals the real 3D inner film coil behind!
    const wrapMat = new THREE.MeshStandardMaterial({
      map: wrapTex,
      roughnessMap: paperRoughTex,
      bumpMap: paperRoughTex,
      bumpScale: 0.005,
      roughness: 0.62,
      metalness: 0.06,
      alphaTest: 0.45,
      side: THREE.FrontSide,
    });

    // Bright warm brushed-aluminum interior chamber lining behind the cutaway window so
    // the shrinking dark/amber coiled film roll pops with massive contrast as side gaps open up!
    const innerChamberMat = new THREE.MeshStandardMaterial({
      color: 0xd9cfc4,
      emissive: 0x3b332c,
      emissiveIntensity: 0.35,
      roughness: 0.42,
      metalness: 0.55,
      side: THREE.BackSide,
    });

    const coilMat = new THREE.MeshStandardMaterial({
      map: coilTex,
      emissive: 0x1f1108,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.12,
    });

    const spindleMat = new THREE.MeshStandardMaterial({
      color: 0xd9d0c8,
      roughness: 0.2,
      metalness: 0.88,
    });

    const capMat = new THREE.MeshStandardMaterial({
      color: 0x1b1614,
      roughness: 0.3,
      metalness: 0.74,
    });

    const seamMat = new THREE.MeshStandardMaterial({
      color: 0x3f3530,
      roughness: 0.2,
      metalness: 0.9,
    });

    const knobMat = new THREE.MeshStandardMaterial({
      color: 0x221c19,
      roughness: 0.28,
      metalness: 0.76,
    });

    const accentDotMat = new THREE.MeshStandardMaterial({
      color: 0xff781f,
      roughness: 0.32,
      metalness: 0.15,
    });

    const velvetMat = new THREE.MeshStandardMaterial({
      color: 0x110c0b,
      bumpMap: velvetBumpTex,
      bumpScale: 0.015,
      roughness: 0.96,
      metalness: 0.0,
    });

    const acetateMat = new THREE.MeshPhysicalMaterial({
      color: 0x201917,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      side: THREE.DoubleSide,
    });

    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.56,
    });

    // Root canister group (rigid — gentle subtle breathing tilt only, never shrinks!)
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Rigid outer metal shell assembly (fixed width & height at all times!)
    const shellGroup = new THREE.Group();
    rootGroup.add(shellGroup);

    // 1. Dark hollow interior cavity lining so empty cutaway sides look deep & physical
    const cavityGeo = new THREE.CylinderGeometry(BASE_R * 0.985, BASE_R * 0.985, BODY_H * 0.99, 48, 1, true);
    const cavityMesh = new THREE.Mesh(cavityGeo, innerChamberMat);
    shellGroup.add(cavityMesh);

    // 2. Central brushed-steel fixed spindle shaft (clearly revealed as coil shrinks down!)
    const innerSpindleGeo = new THREE.CylinderGeometry(BASE_R * 0.17, BASE_R * 0.17, BODY_H * 0.98, 28);
    const innerSpindleMesh = new THREE.Mesh(innerSpindleGeo, spindleMat);
    shellGroup.add(innerSpindleMesh);

    // 3. INNER COILED FILM ROLL — the ONLY part that shrinks & thickens when unrolling/rewinding!
    const coilGroup = new THREE.Group();
    shellGroup.add(coilGroup);

    const coilGeo = new THREE.CylinderGeometry(BASE_R * 0.94, BASE_R * 0.94, BODY_H * 0.94, 48, 1, false);
    const coilMesh = new THREE.Mesh(coilGeo, coilMat);
    coilGroup.add(coilMesh);

    // Subtle orange/silver coiled-film shoulder rings emphasizing radius contraction inside window
    const coilRingGeo = new THREE.TorusGeometry(BASE_R * 0.94, 0.022, 10, 48);
    const coilRingMat = new THREE.MeshStandardMaterial({
      color: 0xff9447,
      roughness: 0.35,
      metalness: 0.25,
    });
    const coilRingMid = new THREE.Mesh(coilRingGeo, coilRingMat);
    coilRingMid.rotation.x = Math.PI / 2;
    coilRingMid.position.y = -0.34;
    coilGroup.add(coilRingMid);

    // 4. Outer rigid printed marigold canister wrap (rotate PI so u=0.5 front & window face +Z camera!)
    const bodyGeo = new THREE.CylinderGeometry(BASE_R, BASE_R, BODY_H, 64, 1, true);
    const bodyMesh = new THREE.Mesh(bodyGeo, wrapMat);
    bodyMesh.rotation.y = Math.PI;
    bodyMesh.castShadow = !isSoftwareGl;
    bodyMesh.receiveShadow = !isSoftwareGl;
    shellGroup.add(bodyMesh);

    // 5. Rigid stepped crimped top end-cap (rotate PI so LatheGeometry seam faces away to rear)
    const topCapGeo = createSteppedCapGeometry(BASE_R, BASE_R * 0.5, CAP_H, true);
    const topCapMesh = new THREE.Mesh(topCapGeo, capMat);
    topCapMesh.rotation.y = Math.PI;
    topCapMesh.position.y = BODY_H / 2 - 0.02;
    topCapMesh.castShadow = !isSoftwareGl;
    topCapMesh.receiveShadow = !isSoftwareGl;
    shellGroup.add(topCapMesh);

    const topSeamGeo = new THREE.TorusGeometry(BASE_R * 1.008, 0.012, 12, 64);
    const topSeamMesh = new THREE.Mesh(topSeamGeo, seamMat);
    topSeamMesh.rotation.x = Math.PI / 2;
    topSeamMesh.position.y = BODY_H / 2 + 0.006;
    shellGroup.add(topSeamMesh);

    // 6. Rigid stepped crimped bottom end-cap (rotate PI so LatheGeometry seam faces away to rear)
    const botCapGeo = createSteppedCapGeometry(BASE_R, BASE_R * 0.5, CAP_H, false);
    const botCapMesh = new THREE.Mesh(botCapGeo, capMat);
    botCapMesh.rotation.y = Math.PI;
    botCapMesh.position.y = -BODY_H / 2 - CAP_H + 0.02;
    botCapMesh.castShadow = !isSoftwareGl;
    botCapMesh.receiveShadow = !isSoftwareGl;
    shellGroup.add(botCapMesh);

    const botSeamMesh = new THREE.Mesh(topSeamGeo, seamMat);
    botSeamMesh.rotation.x = Math.PI / 2;
    botSeamMesh.position.y = -BODY_H / 2 - 0.006;
    shellGroup.add(botSeamMesh);

    // 7. Rotating multi-part top rewind spindle & knurled knob (spins with exact no-slip physics!)
    const knobGroup = new THREE.Group();
    knobGroup.position.y = BODY_H / 2 + CAP_H - 0.055;
    rootGroup.add(knobGroup);

    const stemGeo = new THREE.CylinderGeometry(BASE_R * 0.34, BASE_R * 0.42, 0.08, 32);
    const stemMesh = new THREE.Mesh(stemGeo, seamMat);
    stemMesh.position.y = 0.035;
    knobGroup.add(stemMesh);

    const knobBodyGeo = new THREE.CylinderGeometry(BASE_R * 0.46, BASE_R * 0.47, KNOB_H, 48);
    const knobBodyMesh = new THREE.Mesh(knobBodyGeo, knobMat);
    knobBodyMesh.position.y = 0.055 + KNOB_H / 2;
    knobBodyMesh.castShadow = !isSoftwareGl;
    knobGroup.add(knobBodyMesh);

    // 24 instanced knurled vertical grip ribs catching studio specular highlights
    const ribCount = 24;
    const ribGeo = new THREE.BoxGeometry(0.022, KNOB_H * 0.84, 0.028);
    const ribsInstanced = new THREE.InstancedMesh(ribGeo, seamMat, ribCount);
    const dummy = new THREE.Object3D();
    const ribR = BASE_R * 0.472;
    for (let i = 0; i < ribCount; i += 1) {
      const ang = (i / ribCount) * Math.PI * 2;
      dummy.position.set(Math.sin(ang) * ribR, 0.055 + KNOB_H / 2, Math.cos(ang) * ribR);
      dummy.rotation.set(0, ang, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      ribsInstanced.setMatrixAt(i, dummy.matrix);
    }
    ribsInstanced.instanceMatrix.needsUpdate = true;
    ribsInstanced.computeBoundingSphere();
    knobGroup.add(ribsInstanced);

    // Machined top cap bevel + fork handle bar + bright orange rotation index pip
    const knobCapGeo = new THREE.CylinderGeometry(BASE_R * 0.43, BASE_R * 0.46, 0.028, 40);
    const knobCapMesh = new THREE.Mesh(knobCapGeo, seamMat);
    knobCapMesh.position.y = 0.055 + KNOB_H + 0.012;
    knobGroup.add(knobCapMesh);

    const barGeo = new THREE.BoxGeometry(BASE_R * 0.72, 0.024, 0.075);
    const barMesh = new THREE.Mesh(barGeo, knobMat);
    barMesh.position.y = 0.055 + KNOB_H + 0.032;
    knobGroup.add(barMesh);

    const pipGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.02, 16);
    const pipMesh = new THREE.Mesh(pipGeo, accentDotMat);
    pipMesh.position.set(BASE_R * 0.24, 0.055 + KNOB_H + 0.038, 0);
    knobGroup.add(pipMesh);

    // 8. Fixed rigid right-side velvet light-trap exit lip housing (zero seam gap!)
    const lipGroup = new THREE.Group();
    rootGroup.add(lipGroup);

    const jawH = BODY_H * 0.96;
    const jawGeo = new THREE.BoxGeometry(0.28, jawH, 0.16);
    const jawBack = new THREE.Mesh(jawGeo, capMat);
    jawBack.position.set(-0.02, 0, -0.095);
    jawBack.castShadow = !isSoftwareGl;
    lipGroup.add(jawBack);

    const jawFront = new THREE.Mesh(jawGeo, capMat);
    jawFront.position.set(-0.02, 0, 0.095);
    jawFront.castShadow = !isSoftwareGl;
    lipGroup.add(jawFront);

    const coreBridgeGeo = new THREE.BoxGeometry(0.18, jawH * 0.97, 0.11);
    const coreBridge = new THREE.Mesh(coreBridgeGeo, velvetMat);
    coreBridge.position.set(0.02, 0, 0);
    lipGroup.add(coreBridge);

    const feltGeo = new THREE.BoxGeometry(0.18, jawH * 0.97, 0.055);
    const feltFront = new THREE.Mesh(feltGeo, velvetMat);
    feltFront.position.set(0.06, 0, 0.036);
    lipGroup.add(feltFront);

    const feltBack = new THREE.Mesh(feltGeo, velvetMat);
    feltBack.position.set(0.06, 0, -0.036);
    lipGroup.add(feltBack);

    const lipRimGeo = new THREE.BoxGeometry(0.024, jawH * 0.98, 0.03);
    const lipRimFront = new THREE.Mesh(lipRimGeo, seamMat);
    lipRimFront.position.set(0.125, 0, 0.09);
    lipGroup.add(lipRimFront);

    // Subtle glossy curved acetate film stub emerging straight out of the velvet jaws
    const stubGeo = new THREE.PlaneGeometry(0.38, BODY_H * 0.88, 10, 1);
    const stubPos = stubGeo.attributes.position;
    for (let i = 0; i < stubPos.count; i += 1) {
      const px = stubPos.getX(i);
      const t = (px + 0.19) / 0.38;
      stubPos.setZ(i, Math.sin(t * Math.PI * 0.55) * 0.024);
    }
    stubGeo.computeVertexNormals();
    const stubMesh = new THREE.Mesh(stubGeo, acetateMat);
    stubMesh.position.set(0.13, 0, 0);
    lipGroup.add(stubMesh);

    // Grounded soft radial contact shadow plane directly under bottom end-cap
    const shadowGeo = new THREE.PlaneGeometry(BASE_R * 2.9, BASE_R * 1.9);
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, -BODY_H / 2 - CAP_H + 0.01, 0);
    scene.add(shadowMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let width = 180;
    let height = 440;
    const updateSize = () => {
      const rect = mount.getBoundingClientRect();
      width = Math.max(80, Math.round(rect.width));
      height = Math.max(120, Math.round(rect.height));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;

      // Exact camera framing so 100% of top rewind knob + bottom cap + shadow fit cleanly inside H
      const halfFovRad = THREE.MathUtils.degToRad(camera.fov / 2);
      const dist = VISIBLE_WORLD_H / (2 * Math.tan(halfFovRad));
      const pitch = 0.085;
      camera.position.set(0, LOOK_Y + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
      camera.lookAt(0, LOOK_Y, 0);
      camera.updateProjectionMatrix();
      requestTick();
    };

    let lastP = physicsRef?.current?.pos ?? 0;
    let knobAngle = 0;
    let tiltZ = 0;
    let tiltX = 0;
    let lastTime = performance.now();
    let frameId = 0;
    let disposed = false;
    let running = false;

    const afterDraw = (cb) => {
      if (disposed) return;
      const gl = renderer.getContext();
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const renderFrame = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const phys = physicsRef?.current || { pos: 0, vel: 0, pointerX: 0, pointerY: 0 };
      const pRaw = phys.pos ?? 0;
      const pClamped = Math.max(0, Math.min(1, pRaw));
      const vel = phys.vel ?? 0;

      // Rigid outer metal canister width matched cleanly to DOM maxCanW (NEVER shrinks on unroll!)
      const m = metricsRef?.current;
      let widthMatch = 1;
      if (m && m.boxH > 0 && m.maxCanW > 0) {
        const pxPerUnit = m.boxH / VISIBLE_WORLD_H;
        const desiredFullDiameterWorld = m.maxCanW / Math.max(1, pxPerUnit);
        widthMatch = Math.max(0.55, Math.min(1.5, desiredFullDiameterWorld / (BASE_R * 2)));
      }
      const fixedR = BASE_R * widthMatch;

      // TRUE shrinking inner film COIL physics!
      // Coil fills 100% of the wide inspection window at rest (p=0), then smoothly shrinks down
      // to 26% around the central brushed-steel spindle as film pulls out — immediately obvious!
      const minCoilRatio = 0.26;
      const sqrtRatio = Math.sqrt(1 - pClamped * (1 - minCoilRatio * minCoilRatio));
      const linearRatio = 1 - pClamped * (1 - minCoilRatio);
      const coilRatio = linearRatio * 0.58 + sqrtRatio * 0.42;
      const currentCoilR = fixedR * 0.94 * coilRatio;

      // True no-slip angular integration driven by shrinking inner coil radius!
      const dP = pRaw - lastP;
      lastP = pRaw;
      const stripArc = dP * 6.8;
      knobAngle += stripArc / Math.max(0.18, currentCoilR);

      // Gentle physical wobble when pulled fast — outer shell & jaws stay rock-solid & plumb!
      const targetTiltZ = Math.max(-0.018, Math.min(0.018, -vel * 0.012));
      tiltZ = THREE.MathUtils.damp(tiltZ, targetTiltZ, 12, dt);

      const targetTiltX = Math.max(-0.025, Math.min(0.025, (phys.pointerY || 0) * 0.022));
      tiltX = THREE.MathUtils.damp(tiltX, targetTiltX, 9, dt);

      // Keep OUTER metal canister rigid & undistorted at fixed widthMatch
      shellGroup.scale.set(widthMatch, 1, widthMatch);

      // Animate ONLY the inner coiled film roll shrinking & spinning inside the cutaway window!
      coilGroup.scale.set(coilRatio, 1, coilRatio);
      coilMesh.rotation.y = -knobAngle;
      innerSpindleMesh.rotation.y = -knobAngle;

      // Spin the top knurled rewind knob in exact mechanical lockstep with the inner coil!
      const knobScale = 0.88 + widthMatch * 0.12;
      knobGroup.scale.set(knobScale, 1, knobScale);
      knobGroup.rotation.y = -knobAngle;

      // Keep velvet exit mouth rigidly anchored to the fixed outer canister flank
      lipGroup.position.x = fixedR * 0.94;
      stubMesh.rotation.y = Math.max(-0.12, Math.min(0.12, vel * 0.1));

      // Subtle tactile hover parallax & pulling micro-breathe
      rootGroup.rotation.set(tiltX, (phys.pointerX || 0) * 0.075, tiltZ);
      rootGroup.position.y =
        Math.abs(vel) > 0.01 ? Math.sin(now * 0.044) * Math.min(0.008, Math.abs(vel) * 0.005) : 0;

      // Contact shadow stays constant beneath the rigid metal canister
      shadowMesh.scale.set(widthMatch * 1.05, 1, widthMatch * 0.95);

      renderer.render(scene, camera);

      const isMoving =
        Math.abs(vel) > 0.0012 ||
        Math.abs(dP) > 0.0002 ||
        Math.abs(tiltZ - targetTiltZ) > 0.0008 ||
        Math.abs(tiltX - targetTiltX) > 0.0008;

      if (isMoving) {
        if (isSoftwareGl) afterDraw(renderFrame);
        else frameId = requestAnimationFrame(renderFrame);
      } else {
        running = false;
      }
    };

    const requestTick = () => {
      if (disposed || running) return;
      running = true;
      lastTime = performance.now();
      frameId = requestAnimationFrame(renderFrame);
    };

    if (geomRef) {
      geomRef.current = {
        wake: requestTick,
      };
    }

    const ro = new ResizeObserver(updateSize);
    ro.observe(mount);
    updateSize();

    return () => {
      disposed = true;
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (geomRef) geomRef.current = null;

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      wrapTex.dispose();
      coilTex.dispose();
      paperRoughTex.dispose();
      velvetBumpTex.dispose();
      contactShadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentNode === mount) mount.removeChild(canvas);
    };
    // Intentionally mounted once — continuous sync happens via refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={mountRef}
      className={`froll-canister-3d ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
}

export default FilmCanister3D;
