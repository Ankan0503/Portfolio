import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { playAlbumPageFlip } from '../AboutTransition/filmRollAudio';
import {
  createAlbumPageTexture,
  createAlbumTitlePageTexture,
  createAntiqueBrassTextures,
  createBookShadowTexture,
  createCoverTextures,
  createEndpaperTexture,
  createLeatherTextures,
  createPageEdgeTexture,
  createSilkRibbonTexture,
} from './albumBookTextures';
import { ALBUM_TITLE_PAGE, PHOTO_ALBUM_SPREADS } from './roomPropsData';

// Physical book proportions (world units, roughly 4:5 linen photo album)
const PAGE_W = 2.62;
const PAGE_H = 3.28;
const BOARD_OVERHANG = 0.14;
const BOARD_W = PAGE_W + BOARD_OVERHANG;
const BOARD_H = PAGE_H + BOARD_OVERHANG * 2;
const BOARD_T = 0.072;
const LEAF_HALF_T = 0.0042;
const SEG_X = 28;
const SEG_Y = 10;

// 6 reading stops: 0 = Closed Front Cover, 1 = Endpaper + Title Page (right), 2..4 = Spreads 01..03, 5 = Closed Back Cover
const MAX_TURN = 5;

// Pre-allocated scratch vectors (zero GC allocations inside render loop)
const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

function detectSoftwareGl(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    return /swiftshader|llvmpipe|software|mesa/i.test(name);
  } catch {
    return false;
  }
}

const TURN_LABELS = [
  'Front Cover',
  'Title Page  ·  Prologue',
  'Frames 01–02  ·  1 / 3',
  'Frames 03–04  ·  2 / 3',
  'Frames 05–06  ·  3 / 3',
  'Back Cover',
];

function getTurnLabel(turnIndex) {
  return TURN_LABELS[turnIndex] || '';
}

/**
 * Adds thin beveled antique-brass corner protectors wrapping both outer corners
 * of a hardcover board (front face, back face, and outer edges).
 */
function addBrassCorners(boardGroup, { w, h, t, isOuterRight, material, geometries }) {
  const arm = 0.34;
  const band = 0.052;
  const capT = t + 0.016;
  const outerX = isOuterRight ? w : 0;
  const dirX = isOuterRight ? -1 : 1;

  // Non-overlapping horizontal bar + vertical leg so coplanar faces never z-fight
  const hGeo = new THREE.BoxGeometry(arm, band, capT);
  const vGeo = new THREE.BoxGeometry(band, arm - band, capT);
  geometries.push(hGeo, vGeo);

  // Outer top corner
  const tlH = new THREE.Mesh(hGeo, material);
  tlH.position.set(outerX + dirX * (arm / 2 - 0.01), h / 2 - band / 2 + 0.01, 0);
  const tlV = new THREE.Mesh(vGeo, material);
  tlV.position.set(outerX + dirX * (band / 2 - 0.01), h / 2 - band - (arm - band) / 2 + 0.01, 0);

  // Outer bottom corner
  const blH = new THREE.Mesh(hGeo, material);
  blH.position.set(outerX + dirX * (arm / 2 - 0.01), -h / 2 + band / 2 - 0.01, 0);
  const blV = new THREE.Mesh(vGeo, material);
  blV.position.set(outerX + dirX * (band / 2 - 0.01), -h / 2 + band + (arm - band) / 2 - 0.01, 0);

  boardGroup.add(tlH, tlV, blH, blV);
}

/**
 * Updates vertex curvature of a double-sided flexible paper leaf.
 * Keeps `front` and `back` identically curved along `u`, offset cleanly by ±LEAF_HALF_T.
 */
function deformLeafGeometry(leaf, progress, prevProgress) {
  const bend = Math.sin(progress * Math.PI);
  const sideSign = Math.cos(progress * Math.PI);
  const velocitySign = Math.sign(progress - prevProgress) || 1;
  const dragAmount = 0.14 * bend * velocitySign;

  const pairs = [
    { mesh: leaf.frontMesh, base: leaf.frontBase, zSign: 1, mirrorU: false },
    { mesh: leaf.backMesh, base: leaf.backBase, zSign: -1, mirrorU: true },
  ];

  for (let k = 0; k < pairs.length; k += 1) {
    const { mesh, base, zSign, mirrorU } = pairs[k];
    const pos = mesh.geometry.attributes.position;
    const arr = pos.array;
    const len = arr.length;

    for (let i = 0; i < len; i += 3) {
      const bx = base[i];
      const by = base[i + 1];
      // Distance from the spine (0 at hinge, 1 at outer fore-edge)
      const uRaw = (bx + PAGE_W * 0.5) / PAGE_W;
      const u = mirrorU ? 1 - uRaw : uRaw;
      const v = (by + PAGE_H * 0.5) / PAGE_H;

      // Soft spine arch when open flat + organic curling arc mid-turn
      const arch = 0.046 * Math.sin(u * Math.PI) * sideSign * (1 - bend);
      const curl = Math.sin(u * Math.PI * 0.86) * 0.42 * bend;
      const cornerLead = (0.5 - v) * dragAmount * u * u;
      // Front mesh normal faces +Z; back mesh is rotated PI around Y so its local +Z faces -Z
      const worldBend = (arch + curl + cornerLead) * zSign;

      arr[i] = bx;
      arr[i + 1] = by;
      arr[i + 2] = worldBend + LEAF_HALF_T;
    }

    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }
}

/**
 * Real Three.js 3D Director's Photo Album.
 * Pops up floating cleanly in front of the dimmed room with zero modal chrome.
 * Pages turn realistically like a heavy physical linen-and-leather hardcover scrapbook.
 */
export function DarkroomPhotoAlbum3D({ onClose }) {
  const mountRef = useRef(null);
  const turnTargetRef = useRef(0);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const [turnIndex, setTurnIndex] = useState(0);
  const [statusReady, setStatusReady] = useState(false);

  const apiRef = useRef({
    setTurn: () => {},
    requestRender: () => {},
  });

  const goToTurn = useCallback((nextIdx, silent = false) => {
    const clamped = Math.max(0, Math.min(MAX_TURN, nextIdx));
    if (clamped === turnTargetRef.current) return;
    turnTargetRef.current = clamped;
    setTurnIndex(clamped);
    apiRef.current.setTurn(clamped);
    if (!silent) {
      playAlbumPageFlip();
    }
  }, []);

  const turnNext = useCallback(() => goToTurn(turnTargetRef.current + 1), [goToTurn]);
  const turnPrev = useCallback(() => goToTurn(turnTargetRef.current - 1), [goToTurn]);

  const progressLabel = useMemo(() => getTurnLabel(turnIndex), [turnIndex]);

  // Keyboard navigation: Left/Right/Space flip pages, Escape closes cleanly
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRef.current?.();
      } else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        turnNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        turnPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [turnNext, turnPrev]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    let disposed = false;
    let rafId = 0;
    let renderPending = false;
    let lastTime = performance.now();

    const width = Math.max(320, mount.clientWidth || window.innerWidth);
    const height = Math.max(320, mount.clientHeight || window.innerHeight);

    // 1. Renderer setup with software-WebGL detection & crisp color tone mapping
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    const isSoftware = detectSoftwareGl(renderer.getContext());
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.84;
    renderer.shadowMap.enabled = !isSoftware;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'album3d-canvas';
    mount.appendChild(renderer.domElement);

    const anisotropy = isSoftware
      ? 1
      : Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4);

    // 2. Scene, Camera & IBL RoomEnvironment for realistic brass glints and linen sheen
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40);

    const fitCameraToViewport = (w, h) => {
      const aspect = w / Math.max(1, h);
      // Generously frame both closed cover and full open double spread with room for the bottom bar
      const spreadW = BOARD_W * 2.34;
      const spreadH = BOARD_H * 1.48;
      const vFovRad = THREE.MathUtils.degToRad(camera.fov);
      const distH = spreadH / (2 * Math.tan(vFovRad / 2));
      const distW = spreadW / (2 * Math.tan(vFovRad / 2) * aspect);
      const dist = Math.max(distH, distW, 7.2);
      camera.position.set(0, -0.06, dist);
      camera.lookAt(0, -0.08, 0);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    };
    fitCameraToViewport(width, height);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    // 3. Studio darkroom lighting: grazing 3/4 warm key sculpts leather pebbles, hinge groove & brass edges
    const hemiLight = new THREE.HemisphereLight('#f2dec2', '#261a12', 0.48);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#ffddb2', 1.68);
    keyLight.position.set(4.4, 2.8, 4.8);
    if (!isSoftware) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#b9c9de', 0.44);
    fillLight.position.set(-4.2, 0.8, 3.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#ffba73', 0.72);
    rimLight.position.set(-2.2, 3.6, -4.0);
    scene.add(rimLight);

    // 4. Track disposable GPU resources cleanly
    const geometries = [];
    const materials = [];
    const textures = [];
    const pageCancelers = [];

    const requestRender = () => {
      if (disposed || renderPending) return;
      renderPending = true;
      rafId = window.requestAnimationFrame(tick);
    };

    const onTextureReady = () => {
      if (!disposed) requestRender();
    };

    // 5. Generate tactile PBR textures
    const leather = createLeatherTextures(anisotropy);
    const frontCoverTex = createCoverTextures({ isFront: true, anisotropy });
    const backCoverTex = createCoverTextures({ isFront: false, anisotropy });
    const brassTex = createAntiqueBrassTextures(anisotropy);
    const pageEdgeTex = createPageEdgeTexture(anisotropy);
    const endpaperTex = createEndpaperTexture(anisotropy);
    const silkRibbonTex = createSilkRibbonTexture(anisotropy);
    const shadowTex = createBookShadowTexture();

    textures.push(
      leather.map,
      leather.bumpMap,
      leather.roughnessMap,
      frontCoverTex.map,
      frontCoverTex.bumpMap,
      frontCoverTex.roughnessMap,
      backCoverTex.map,
      backCoverTex.bumpMap,
      backCoverTex.roughnessMap,
      brassTex.map,
      brassTex.roughnessMap,
      pageEdgeTex,
      endpaperTex,
      silkRibbonTex,
      shadowTex,
    );

    const titlePageTex = createAlbumTitlePageTexture(ALBUM_TITLE_PAGE, anisotropy);
    textures.push(titlePageTex);

    const pageDataList = [
      PHOTO_ALBUM_SPREADS[0].left, // 0: Page 01 (leaf 0 back - left)
      PHOTO_ALBUM_SPREADS[0].right, // 1: Page 02 (leaf 1 front - right)
      PHOTO_ALBUM_SPREADS[1].left, // 2: Page 03 (leaf 1 back - left)
      PHOTO_ALBUM_SPREADS[1].right, // 3: Page 04 (leaf 2 front - right)
      PHOTO_ALBUM_SPREADS[2].left, // 4: Page 05 (leaf 2 back - left)
      PHOTO_ALBUM_SPREADS[2].right, // 5: Page 06 (leaf 3 front - right)
    ];
    const pageSides = ['left', 'right', 'left', 'right', 'left', 'right'];
    const pageTextures = pageDataList.map((data, idx) => {
      const built = createAlbumPageTexture(data, pageSides[idx], anisotropy, onTextureReady);
      textures.push(built.texture);
      pageCancelers.push(built.cancel);
      return built.texture;
    });

    // Shared PBR materials
    const leatherMat = new THREE.MeshStandardMaterial({
      map: leather.map,
      bumpMap: leather.bumpMap,
      bumpScale: 0.042,
      roughnessMap: leather.roughnessMap,
      roughness: 1.0,
      metalness: 0.04,
      envMapIntensity: 0.85,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      map: brassTex.map,
      roughnessMap: brassTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.88,
      envMapIntensity: 0.92,
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      map: pageEdgeTex,
      roughness: 0.92,
      metalness: 0,
      envMapIntensity: 0.3,
    });
    const frontBoardMat = new THREE.MeshStandardMaterial({
      map: frontCoverTex.map,
      bumpMap: frontCoverTex.bumpMap,
      bumpScale: 0.046,
      roughnessMap: frontCoverTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.02,
      envMapIntensity: 0.68,
    });
    const backBoardMat = new THREE.MeshStandardMaterial({
      map: backCoverTex.map,
      bumpMap: backCoverTex.bumpMap,
      bumpScale: 0.046,
      roughnessMap: backCoverTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.02,
      envMapIntensity: 0.68,
    });
    const endpaperMat = new THREE.MeshStandardMaterial({
      map: endpaperTex,
      roughness: 0.88,
      metalness: 0,
    });
    const ribbonMat = new THREE.MeshStandardMaterial({
      map: silkRibbonTex,
      roughness: 0.62,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    materials.push(
      leatherMat,
      brassMat,
      edgeMat,
      frontBoardMat,
      backBoardMat,
      endpaperMat,
      ribbonMat,
      shadowMat,
    );

    // 6. Build the Composite 3D Hardcover Book
    const stageRoot = new THREE.Group();
    scene.add(stageRoot);

    // Soft grounded studio drop shadow behind the book (expands smoothly when opened)
    const shadowGeo = new THREE.PlaneGeometry(BOARD_W * 1.48, BOARD_H * 1.32);
    geometries.push(shadowGeo);
    const bookShadow = new THREE.Mesh(shadowGeo, shadowMat);
    bookShadow.position.set(0.06, -0.14, -0.32);
    stageRoot.add(bookShadow);

    const bookGroup = new THREE.Group();
    stageRoot.add(bookGroup);

    // Hit proxy reference for clicking outside the book to close
    const bookHitTargets = [];

    // 6a. Stitched Espresso Leather Spine Bridge (rounded backing cylinder arc)
    const spineGeo = new THREE.BoxGeometry(0.18, BOARD_H, 0.21);
    geometries.push(spineGeo);
    const spineMesh = new THREE.Mesh(spineGeo, leatherMat);
    spineMesh.position.set(0, 0, -0.02);
    bookGroup.add(spineMesh);
    bookHitTargets.push(spineMesh);

    const spineCapGeo = new THREE.CylinderGeometry(0.105, 0.105, BOARD_H, 20, 1, false, Math.PI * 0.5, Math.PI);
    geometries.push(spineCapGeo);
    const spineCap = new THREE.Mesh(spineCapGeo, leatherMat);
    spineCap.rotation.y = Math.PI * 0.5;
    spineCap.position.set(0, 0, -0.10);
    bookGroup.add(spineCap);

    // Raised horizontal binding bands on the spine exterior
    const bandGeo = new THREE.CylinderGeometry(0.114, 0.114, 0.065, 18, 1, false, Math.PI * 0.5, Math.PI);
    geometries.push(bandGeo);
    [-1.12, -0.38, 0.38, 1.12].forEach((by) => {
      const band = new THREE.Mesh(bandGeo, leatherMat);
      band.rotation.y = Math.PI * 0.5;
      band.position.set(0, by, -0.10);
      bookGroup.add(band);
    });

    // 6b. Twin draped oxblood silk bookmark ribbons matching the physical album on the workbench
    const buildRibbon = ({ w, len, swayAmp, tiltX, zBase, offsetX, notchDepth }) => {
      const topY = -BOARD_H * 0.5 + 0.09;
      const geo = new THREE.PlaneGeometry(w, len, 4, 14);
      const rPos = geo.attributes.position;
      const rUv = geo.attributes.uv;
      for (let i = 0; i < rPos.count; i += 1) {
        const u = rUv.getX(i);
        const v = rUv.getY(i);
        const t = 1 - v;
        const notch = (1 - Math.abs(u - 0.5) * 2) * notchDepth * Math.pow(t, 4);
        const yPos = topY - t * len + notch;
        const swayX = Math.sin(t * Math.PI * 0.7) * swayAmp + t * tiltX;
        const drapeZ = zBase + Math.sin(t * Math.PI * 0.85) * 0.024;
        rPos.setXYZ(i, rPos.getX(i) + swayX, yPos, drapeZ);
      }
      geo.computeVertexNormals();
      geometries.push(geo);
      const mesh = new THREE.Mesh(geo, ribbonMat);
      mesh.position.set(offsetX, 0, -0.004);
      return mesh;
    };

    const ribbonMain = buildRibbon({
      w: 0.092,
      len: 0.44,
      swayAmp: 0.032,
      tiltX: 0.06,
      zBase: -0.016,
      offsetX: 0.02,
      notchDepth: 0.068,
    });
    const ribbonSecond = buildRibbon({
      w: 0.082,
      len: 0.36,
      swayAmp: -0.024,
      tiltX: 0.14,
      zBase: -0.028,
      offsetX: 0.09,
      notchDepth: 0.056,
    });
    bookGroup.add(ribbonMain, ribbonSecond);

    // 6c. Front Hardcover Board (pivot at spine x=0, outside = Front Cover, inside = Page 01)
    const frontCoverPivot = new THREE.Group();
    frontCoverPivot.position.set(0, 0, 0.068);
    bookGroup.add(frontCoverPivot);

    const boardGeo = new THREE.BoxGeometry(BOARD_W, BOARD_H, BOARD_T);
    geometries.push(boardGeo);
    const frontBoardMesh = new THREE.Mesh(boardGeo, leatherMat);
    frontBoardMesh.position.set(BOARD_W / 2, 0, 0);
    frontBoardMesh.castShadow = !isSoftware;
    frontBoardMesh.receiveShadow = !isSoftware;
    frontCoverPivot.add(frontBoardMesh);
    bookHitTargets.push(frontBoardMesh);

    const coverFaceGeo = new THREE.PlaneGeometry(BOARD_W - 0.02, BOARD_H - 0.02);
    geometries.push(coverFaceGeo);
    const frontOuter = new THREE.Mesh(coverFaceGeo, frontBoardMat);
    frontOuter.position.set(BOARD_W / 2, 0, BOARD_T / 2 + 0.002);
    frontCoverPivot.add(frontOuter);

    const innerPageGeo = new THREE.PlaneGeometry(PAGE_W, PAGE_H);
    geometries.push(innerPageGeo);
    const page01Mat = new THREE.MeshStandardMaterial({
      map: endpaperTex,
      roughness: 0.98,
      metalness: 0,
      envMapIntensity: 0.22,
    });
    materials.push(page01Mat);
    const frontInnerPage01 = new THREE.Mesh(innerPageGeo, page01Mat);
    frontInnerPage01.position.set(PAGE_W / 2 + 0.01, 0, -BOARD_T / 2 - 0.003);
    frontInnerPage01.rotation.y = Math.PI;
    frontCoverPivot.add(frontInnerPage01);

    addBrassCorners(frontCoverPivot, {
      w: BOARD_W,
      h: BOARD_H,
      t: BOARD_T,
      isOuterRight: true,
      material: brassMat,
      geometries,
    });

    // 6d. Back Hardcover Board (pivot at spine x=0, inside = Endpaper, outside = Back Cover)
    const backCoverPivot = new THREE.Group();
    backCoverPivot.position.set(0, 0, -0.068);
    bookGroup.add(backCoverPivot);

    const backBoardMesh = new THREE.Mesh(boardGeo, leatherMat);
    backBoardMesh.position.set(BOARD_W / 2, 0, 0);
    backBoardMesh.castShadow = !isSoftware;
    backBoardMesh.receiveShadow = !isSoftware;
    backCoverPivot.add(backBoardMesh);
    bookHitTargets.push(backBoardMesh);

    const backInner = new THREE.Mesh(innerPageGeo, endpaperMat);
    backInner.position.set(PAGE_W / 2 + 0.01, 0, BOARD_T / 2 + 0.003);
    backCoverPivot.add(backInner);

    const backOuter = new THREE.Mesh(coverFaceGeo, backBoardMat);
    backOuter.position.set(BOARD_W / 2, 0, -BOARD_T / 2 - 0.002);
    backOuter.rotation.y = Math.PI;
    backCoverPivot.add(backOuter);

    addBrassCorners(backCoverPivot, {
      w: BOARD_W,
      h: BOARD_H,
      t: BOARD_T,
      isOuterRight: true,
      material: brassMat,
      geometries,
    });

    // 6e. Layered Cream Archival Paper Edge Blocks (left & right stacks visible along edges)
    const stackGeo = new THREE.BoxGeometry(PAGE_W - 0.01, PAGE_H - 0.01, 0.055);
    geometries.push(stackGeo);
    const rightEdgeBlock = new THREE.Mesh(stackGeo, edgeMat);
    rightEdgeBlock.position.set(PAGE_W / 2, 0, -0.012);
    bookGroup.add(rightEdgeBlock);

    const leftEdgeBlock = new THREE.Mesh(stackGeo, edgeMat);
    leftEdgeBlock.position.set(-PAGE_W / 2, 0, -0.012);
    leftEdgeBlock.scale.z = 0.05;
    bookGroup.add(leftEdgeBlock);

    // 6f. Four Flexible Double-Sided Cotton Paper Leaves (Title|01, 02|03, 04|05, 06|Endpaper)
    const leafPairs = [
      { frontTex: titlePageTex, backTex: pageTextures[0], baseZ: 0.024 }, // Leaf 0: Title | P01
      { frontTex: pageTextures[1], backTex: pageTextures[2], baseZ: 0.008 }, // Leaf 1: P02 | P03
      { frontTex: pageTextures[3], backTex: pageTextures[4], baseZ: -0.008 }, // Leaf 2: P04 | P05
      { frontTex: pageTextures[5], backTex: endpaperTex, baseZ: -0.024 }, // Leaf 3: P06 | Endpaper
    ];

    const leaves = leafPairs.map((cfg) => {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0, cfg.baseZ);
      bookGroup.add(pivot);

      const fGeo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, SEG_X, SEG_Y);
      const bGeo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, SEG_X, SEG_Y);
      geometries.push(fGeo, bGeo);

      const fMat = new THREE.MeshStandardMaterial({
        map: cfg.frontTex,
        roughness: 0.98,
        metalness: 0,
        envMapIntensity: 0.22,
      });
      const bMat = new THREE.MeshStandardMaterial({
        map: cfg.backTex,
        roughness: 0.98,
        metalness: 0,
        envMapIntensity: 0.22,
      });
      materials.push(fMat, bMat);

      const frontMesh = new THREE.Mesh(fGeo, fMat);
      frontMesh.position.set(PAGE_W / 2, 0, 0.0008);
      frontMesh.castShadow = !isSoftware;
      frontMesh.receiveShadow = !isSoftware;

      const backMesh = new THREE.Mesh(bGeo, bMat);
      backMesh.position.set(PAGE_W / 2, 0, -0.0008);
      backMesh.rotation.y = Math.PI;
      backMesh.castShadow = !isSoftware;
      backMesh.receiveShadow = !isSoftware;

      pivot.add(frontMesh, backMesh);
      bookHitTargets.push(frontMesh, backMesh);

      const leafObj = {
        pivot,
        baseZ: cfg.baseZ,
        frontMesh,
        backMesh,
        frontBase: new Float32Array(fGeo.attributes.position.array),
        backBase: new Float32Array(bGeo.attributes.position.array),
        progress: 0,
        prevProgress: 0,
        target: 0,
      };
      deformLeafGeometry(leafObj, 0, 0);
      return leafObj;
    });

    // 7. Animated state: strictly fixed centered book; only covers and paper leaves move
    const state = {
      frontP: 0,
      frontTarget: 0,
      backP: 0,
      backTarget: 0,
      pointerDown: false,
      pointerStartX: 0,
      pointerStartY: 0,
    };

    // Place the book steady & lifted slightly above the bottom page bar
    stageRoot.position.set(0, 0.12, 0);
    stageRoot.rotation.set(0, 0, 0);
    stageRoot.scale.setScalar(1);

    const applyTurnTargets = (idx) => {
      state.frontTarget = idx >= 1 ? 1 : 0;
      leaves[0].target = idx >= 2 ? 1 : 0;
      leaves[1].target = idx >= 3 ? 1 : 0;
      leaves[2].target = idx >= 4 ? 1 : 0;
      leaves[3].target = idx >= 5 ? 1 : 0;
      state.backTarget = idx >= 5 ? 1 : 0;
      requestRender();
    };

    apiRef.current.setTurn = applyTurnTargets;
    apiRef.current.requestRender = requestRender;

    // 8. On-demand coalesced render tick
    const tick = (now) => {
      renderPending = false;
      if (disposed) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const leafDamp = 1 - Math.exp(-6.8 * dt);
      const coverDamp = 1 - Math.exp(-6.0 * dt);

      let moving = false;

      // Smooth front cover swing
      if (Math.abs(state.frontTarget - state.frontP) > 0.0005) {
        state.frontP += (state.frontTarget - state.frontP) * coverDamp;
        moving = true;
      } else {
        state.frontP = state.frontTarget;
      }
      frontCoverPivot.rotation.y = -state.frontP * Math.PI;
      frontCoverPivot.position.z = 0.068 * (1 - 2 * state.frontP) + Math.sin(state.frontP * Math.PI) * 0.06;

      // Smooth flexible paper leaf turns with vertex bending
      let leavesTurnedSum = 0;
      for (let i = 0; i < leaves.length; i += 1) {
        const leaf = leaves[i];
        const prev = leaf.progress;
        if (Math.abs(leaf.target - leaf.progress) > 0.0005) {
          leaf.progress += (leaf.target - leaf.progress) * leafDamp;
          moving = true;
        } else {
          leaf.progress = leaf.target;
        }
        leaf.prevProgress = prev;
        leaf.pivot.rotation.y = -leaf.progress * Math.PI;

        // Reverse stack Z from +baseZ (right stack) to -baseZ (left stack) + mid-turn lift
        // so newly turned leaves stay cleanly on top without popping at the end of the turn
        const arcLift = Math.sin(leaf.progress * Math.PI) * 0.055;
        leaf.pivot.position.z = leaf.baseZ * (1 - 2 * leaf.progress) + arcLift;

        if (Math.abs(leaf.progress - prev) > 0.0001 || Math.abs(leaf.target - leaf.progress) > 0.0005) {
          deformLeafGeometry(leaf, leaf.progress, prev);
        }
        leavesTurnedSum += leaf.progress;
      }

      // Smooth back cover swing (closes slightly after last leaf so paper never clips the board)
      const effectiveBackTarget =
        state.backTarget === 1 && leaves[leaves.length - 1].progress < 0.22 ? 0 : state.backTarget;
      if (Math.abs(effectiveBackTarget - state.backP) > 0.0005) {
        state.backP += (effectiveBackTarget - state.backP) * coverDamp;
        moving = true;
      } else {
        state.backP = effectiveBackTarget;
      }
      backCoverPivot.rotation.y = -state.backP * Math.PI;
      backCoverPivot.position.z = -0.068 * (1 - 2 * state.backP) + Math.sin(state.backP * Math.PI) * 0.06;

      // Dynamic left / right stacked paper edge thickness (strictly tucked beneath visible top pages)
      const unturnedCount = Math.max(0, leaves.length - leavesTurnedSum);
      const turnedCount = Math.max(0, leavesTurnedSum);

      if (unturnedCount > 0.12 && state.backP < 0.55) {
        const thickness = 0.016 * unturnedCount;
        rightEdgeBlock.visible = true;
        rightEdgeBlock.scale.z = thickness / 0.055;
        rightEdgeBlock.position.z = -0.030 + thickness * 0.5;
      } else {
        rightEdgeBlock.visible = false;
      }

      if (turnedCount > 0.12 && state.frontP > 0.35 && state.backP < 0.55) {
        const thickness = 0.016 * turnedCount;
        leftEdgeBlock.visible = true;
        leftEdgeBlock.scale.z = thickness / 0.055;
        leftEdgeBlock.position.z = -0.056 + thickness * 0.5;
      } else {
        leftEdgeBlock.visible = false;
      }

      // Keep book centered whether closed front, open spread, or closed back
      const targetCenterX =
        -BOARD_W * 0.5 * (1 - state.frontP) + BOARD_W * 0.5 * state.backP;
      bookGroup.position.x = targetCenterX;

      // Grounded shadow scales smoothly from single closed cover to double open spread
      const openSpan = Math.max(0, state.frontP - state.backP);
      bookShadow.scale.x = 1 + openSpan * 0.78;

      renderer.render(scene, camera);

      if (moving) {
        requestRender();
      }
    };

    // Initial render starts CLOSED on the Front Cover — waits for the user to open it
    setStatusReady(true);
    requestRender();

    // 9. Clean stationary interactions (Click cover/right to turn forward, left to turn back, swipe horizontally, click outside to close)
    const canvasEl = renderer.domElement;

    const toNdc = (clientX, clientY) => {
      const rect = canvasEl.getBoundingClientRect();
      _ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      _ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      state.pointerDown = true;
      state.pointerStartX = e.clientX;
      state.pointerStartY = e.clientY;
    };

    const onPointerMove = (e) => {
      // Update cursor cleanly without tilting or moving the book
      toNdc(e.clientX, e.clientY);
      _raycaster.setFromCamera(_ndc, camera);
      const hits = _raycaster.intersectObjects(bookHitTargets, false);
      canvasEl.style.cursor = hits.length > 0 ? 'pointer' : 'default';
    };

    const onPointerUp = (e) => {
      if (!state.pointerDown) return;
      state.pointerDown = false;

      const dx = e.clientX - state.pointerStartX;
      const dy = e.clientY - state.pointerStartY;

      // Fast horizontal swipe flips pages naturally on touch/trackpad
      if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) {
          goToTurn(turnTargetRef.current + 1);
        } else {
          goToTurn(turnTargetRef.current - 1);
        }
        return;
      }

      if (Math.hypot(dx, dy) > 10) return;

      // Clean click: raycast against book geometry
      toNdc(e.clientX, e.clientY);
      _raycaster.setFromCamera(_ndc, camera);
      const hits = _raycaster.intersectObjects(bookHitTargets, false);

      if (hits.length === 0) {
        // Clicking empty dark backdrop outside the book puts it back on the desk
        closeRef.current?.();
        return;
      }

      // Closed Front Cover opens forward; Closed Back Cover opens backward; Open spread flips by side
      const hit = hits[0].point;
      if (turnTargetRef.current === 0) {
        goToTurn(1);
      } else if (turnTargetRef.current === MAX_TURN) {
        goToTurn(MAX_TURN - 1);
      } else if (hit.x >= 0) {
        goToTurn(turnTargetRef.current + 1);
      } else {
        goToTurn(turnTargetRef.current - 1);
      }
    };

    const onResize = () => {
      if (disposed || !mount) return;
      const w = Math.max(320, mount.clientWidth || window.innerWidth);
      const h = Math.max(320, mount.clientHeight || window.innerHeight);
      renderer.setSize(w, h);
      fitCameraToViewport(w, h);
      requestRender();
    };

    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('pointermove', onPointerMove);
    canvasEl.addEventListener('pointerup', onPointerUp);
    canvasEl.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('resize', onResize, { passive: true });

    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', onResize);

      pageCancelers.forEach((cancel) => cancel());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === mount) {
        mount.removeChild(canvasEl);
      }
    };
  }, [goToTurn]);

  return (
    <div
      className="album3d-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Director's Photo Album — 3D Interactive Book"
    >
      {/* Pure isolated Three.js canvas host (no backdrop-filter over WebGL) */}
      <div
        ref={mountRef}
        className={`album3d-mount ${statusReady ? 'is-ready' : ''}`.trim()}
      />

      {/* Quiet minimal floating close control */}
      <button
        type="button"
        className="album3d-close"
        onClick={onClose}
        aria-label="Close photo album"
        title="Close (Esc)"
      >
        <X size={18} strokeWidth={1.8} />
      </button>

      {/* Quiet minimal cue while the blank linen cover sits closed */}
      {turnIndex === 0 && (
        <span className="album3d-cue" aria-hidden="true">
          Click cover to open
        </span>
      )}

      {/* Ultra-minimal floating bottom page-turn control strip */}
      <div className="album3d-bar" role="group" aria-label="Album page controls">
        <button
          type="button"
          className="album3d-btn"
          onClick={turnPrev}
          disabled={turnIndex === 0}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} strokeWidth={1.8} />
        </button>

        <span className="album3d-status">{progressLabel}</span>

        <button
          type="button"
          className="album3d-btn"
          onClick={turnNext}
          disabled={turnIndex === MAX_TURN}
          aria-label="Next page"
        >
          <ChevronRight size={16} strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}

export default DarkroomPhotoAlbum3D;
