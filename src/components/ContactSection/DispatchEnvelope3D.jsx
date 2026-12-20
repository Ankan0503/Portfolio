import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createContactShadowTexture,
  createDeskWoodTextures,
  createEnvelopeBackTexture,
  createEnvelopeFrontTexture,
  createFlapExteriorTexture,
  createLeatherBlotterTextures,
  createLetterCardTexture,
  createPaperBumpTexture,
  createSilkLiningTexture,
  createStampTexture,
  createWaxSealTexture,
} from './dispatchPostcardTextures';

const ENV_W = 3.85;
const ENV_H = 2.55;
const ENV_T = 0.064;

const _vec2 = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

function detectSoftwareGl() {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Normalizes a geometry's UVs into [0..1] based on its local X/Y bounding box
 * so ExtrudeGeometry / ShapeGeometry textures always map cleanly with zero stretching.
 */
function normalizePlanarUVs(geometry) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const spanX = Math.max(1e-5, box.max.x - box.min.x);
  const spanY = Math.max(1e-5, box.max.y - box.min.y);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  if (!uv) return;
  for (let i = 0; i < pos.count; i += 1) {
    const u = (pos.getX(i) - box.min.x) / spanX;
    const v = (pos.getY(i) - box.min.y) / spanY;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

/**
 * Multi-part turned antique-brass & black lacquer fountain pen resting beside the envelope.
 */
function buildFountainPen({ brassMat, lacquerMat, goldNibMat, geometries }) {
  const pen = new THREE.Group();

  const barrelPts = [
    new THREE.Vector2(0.004, -1.08),
    new THREE.Vector2(0.048, -0.96),
    new THREE.Vector2(0.062, -0.52),
    new THREE.Vector2(0.066, 0.34),
    new THREE.Vector2(0.058, 0.58),
    new THREE.Vector2(0.048, 0.66),
  ];
  const barrelGeo = new THREE.LatheGeometry(barrelPts, 28);
  // Negative Z rotation maps +Y -> +X so tapered front meets the brass grip collar seamlessly!
  barrelGeo.rotateZ(-Math.PI * 0.5);
  geometries.push(barrelGeo);
  const barrel = new THREE.Mesh(barrelGeo, lacquerMat);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  pen.add(barrel);

  const bandGeo = new THREE.CylinderGeometry(0.069, 0.069, 0.085, 28);
  bandGeo.rotateZ(Math.PI * 0.5);
  geometries.push(bandGeo);
  const band = new THREE.Mesh(bandGeo, brassMat);
  band.position.x = 0.08;
  pen.add(band);

  const finialGeo = new THREE.CylinderGeometry(0.048, 0.056, 0.09, 24);
  finialGeo.rotateZ(Math.PI * 0.5);
  geometries.push(finialGeo);
  const finial = new THREE.Mesh(finialGeo, brassMat);
  finial.position.x = -1.0;
  pen.add(finial);

  // Brass grip collar overlaps smoothly into the front neck of the lacquer barrel
  const gripGeo = new THREE.CylinderGeometry(0.056, 0.04, 0.3, 28);
  gripGeo.rotateZ(Math.PI * 0.5);
  geometries.push(gripGeo);
  const grip = new THREE.Mesh(gripGeo, brassMat);
  grip.position.x = 0.72;
  grip.castShadow = true;
  pen.add(grip);

  // Brass collar ring at junction of barrel and grip section
  const neckRingGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.045, 28);
  neckRingGeo.rotateZ(Math.PI * 0.5);
  geometries.push(neckRingGeo);
  const neckRing = new THREE.Mesh(neckRingGeo, brassMat);
  neckRing.position.x = 0.58;
  pen.add(neckRing);

  const nibShape = new THREE.Shape();
  nibShape.moveTo(0, -0.038);
  nibShape.lineTo(0.24, -0.004);
  nibShape.lineTo(0.27, 0);
  nibShape.lineTo(0.24, 0.004);
  nibShape.lineTo(0, 0.038);
  nibShape.closePath();
  const nibGeo = new THREE.ExtrudeGeometry(nibShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  nibGeo.translate(0, 0, -0.006);
  nibGeo.rotateX(Math.PI * 0.5);
  geometries.push(nibGeo);
  const nib = new THREE.Mesh(nibGeo, goldNibMat);
  // Embedded securely inside the brass grip section tip
  nib.position.set(0.82, 0.012, 0);
  pen.add(nib);

  // Pocket clip mounted snugly onto the brass cap band & finial end
  const clipGeo = new THREE.BoxGeometry(0.66, 0.022, 0.028);
  geometries.push(clipGeo);
  const clip = new THREE.Mesh(clipGeo, brassMat);
  clip.position.set(-0.62, 0.072, 0);
  clip.castShadow = true;
  pen.add(clip);

  const clipBallGeo = new THREE.SphereGeometry(0.022, 16, 12);
  geometries.push(clipBallGeo);
  const clipBall = new THREE.Mesh(clipBallGeo, brassMat);
  clipBall.position.set(-0.3, 0.068, 0);
  pen.add(clipBall);

  return pen;
}

/**
 * Multi-part turned walnut & brushed antique-brass postmark hand stamp.
 */
function buildHandStamp({ brassMat, walnutMat, inkPadMat, geometries }) {
  const stamp = new THREE.Group();

  const basePadGeo = new THREE.CylinderGeometry(0.3, 0.315, 0.06, 36);
  geometries.push(basePadGeo);
  const basePad = new THREE.Mesh(basePadGeo, inkPadMat);
  basePad.position.y = 0.03;
  basePad.castShadow = true;
  stamp.add(basePad);

  // Lower beveled brass collar
  const plateGeo = new THREE.CylinderGeometry(0.255, 0.31, 0.09, 36);
  geometries.push(plateGeo);
  const plate = new THREE.Mesh(plateGeo, brassMat);
  plate.position.y = 0.095;
  plate.castShadow = true;
  plate.receiveShadow = true;
  stamp.add(plate);

  // Upper brass ferrule ring
  const ringGeo = new THREE.CylinderGeometry(0.115, 0.145, 0.08, 28);
  geometries.push(ringGeo);
  const ring = new THREE.Mesh(ringGeo, brassMat);
  ring.position.y = 0.175;
  stamp.add(ring);

  // Turned dark walnut knob handle
  const knobPts = [
    new THREE.Vector2(0.088, 0.2),
    new THREE.Vector2(0.078, 0.34),
    new THREE.Vector2(0.17, 0.48),
    new THREE.Vector2(0.225, 0.6),
    new THREE.Vector2(0.195, 0.72),
    new THREE.Vector2(0.095, 0.79),
    new THREE.Vector2(0.004, 0.8),
  ];
  const knobGeo = new THREE.LatheGeometry(knobPts, 32);
  geometries.push(knobGeo);
  const knob = new THREE.Mesh(knobGeo, walnutMat);
  knob.castShadow = true;
  knob.receiveShadow = true;
  stamp.add(knob);

  return stamp;
}

/**
 * Hand-pressed irregular oxblood wax seal with an upright crisp AG monogram face.
 */
function buildWaxSeal({ waxColorMap, waxMat, geometries }) {
  const seal = new THREE.Group();

  const rimShape = new THREE.Shape();
  const segs = 36;
  for (let i = 0; i <= segs; i += 1) {
    const a = (i / segs) * Math.PI * 2;
    const wobble =
      0.275 +
      Math.sin(a * 5 + 0.6) * 0.02 +
      Math.cos(a * 3 - 0.9) * 0.016 +
      Math.sin(a * 9) * 0.007;
    const x = Math.cos(a) * wobble;
    const y = Math.sin(a) * wobble;
    if (i === 0) rimShape.moveTo(x, y);
    else rimShape.lineTo(x, y);
  }
  const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.013,
    bevelSize: 0.013,
    bevelSegments: 3,
  });
  rimGeo.translate(0, 0, -0.018);
  geometries.push(rimGeo);
  const rimMesh = new THREE.Mesh(rimGeo, waxMat);
  rimMesh.castShadow = true;
  seal.add(rimMesh);

  // Raised circular coin base
  const coinBaseGeo = new THREE.CylinderGeometry(0.198, 0.21, 0.028, 36);
  coinBaseGeo.rotateX(Math.PI * 0.5);
  geometries.push(coinBaseGeo);
  const coinBase = new THREE.Mesh(coinBaseGeo, waxMat);
  coinBase.position.z = 0.018;
  seal.add(coinBase);

  // Crisp flat CircleGeometry cap guarantees exact upright horizontal AG monogram!
  const capGeo = new THREE.CircleGeometry(0.195, 36);
  geometries.push(capGeo);
  const capMat = new THREE.MeshPhysicalMaterial({
    map: waxColorMap,
    roughness: 0.34,
    metalness: 0.05,
    clearcoat: 0.56,
    clearcoatRoughness: 0.26,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.z = 0.035;
  seal.add(cap);

  seal.userData.extraMaterial = capMat;
  return seal;
}

/**
 * Interactive Three.js 3D Stamped Airmail Dispatch Envelope.
 * Built with true open-throat pocket geometry so the back flap unfolds cleanly
 * behind the rising letter card with zero intersections or clipping.
 */
export function DispatchEnvelope3D({
  isOpen = false,
  isFlipped = false,
  isDispatched = false,
  stampSignal = 0,
  hasEntered = true,
  noteData,
  onToggleInteract,
  onStampImpact,
  prefersReduced = false,
}) {
  const mountRef = useRef(null);
  const stateRef = useRef({
    isOpen,
    isFlipped,
    isDispatched,
    stampSignal,
    hasEntered,
    prefersReduced,
  });
  const onToggleRef = useRef(onToggleInteract);
  const onStampImpactRef = useRef(onStampImpact);
  const requestRenderRef = useRef(() => {});
  const textureApiRef = useRef({
    setDispatched: () => {},
    updateLetter: () => {},
  });
  const noteDataRef = useRef(noteData);
  const stampAnimRef = useRef({ pending: false, active: false, inked: false, t: 0 });
  const lastStampSignalRef = useRef(stampSignal);

  useEffect(() => {
    onToggleRef.current = onToggleInteract;
  }, [onToggleInteract]);

  useEffect(() => {
    onStampImpactRef.current = onStampImpact;
  }, [onStampImpact]);

  useEffect(() => {
    stateRef.current.isOpen = isOpen;
    stateRef.current.isFlipped = isFlipped;
    stateRef.current.hasEntered = hasEntered;
    stateRef.current.prefersReduced = prefersReduced;
    if (isOpen || isFlipped) {
      stampAnimRef.current.pending = false;
    }
    requestRenderRef.current();
  }, [hasEntered, isFlipped, isOpen, prefersReduced]);

  useEffect(() => {
    stateRef.current.isDispatched = isDispatched;
    // Wait to reveal the DISPATCHED ink mark until the hand stamp physically presses down
    if (!stampAnimRef.current.pending && !stampAnimRef.current.active) {
      textureApiRef.current.setDispatched(isDispatched);
    }
    requestRenderRef.current();
  }, [isDispatched]);

  useEffect(() => {
    noteDataRef.current = noteData;
    textureApiRef.current.updateLetter(noteData || {});
    requestRenderRef.current();
  }, [noteData]);

  useEffect(() => {
    if (stampSignal !== lastStampSignalRef.current) {
      lastStampSignalRef.current = stampSignal;
      stampAnimRef.current = { pending: true, active: false, inked: false, t: 0 };
      textureApiRef.current.setDispatched(false);
      requestRenderRef.current();
    }
  }, [stampSignal]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(260, mount.clientWidth || 720);
    const height = Math.max(240, mount.clientHeight || 420);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'dispatch-3d__canvas';
    mount.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090807');
    // Linear fog keeps the hero envelope at 0% haze while melting far desk edges into obsidian
    scene.fog = new THREE.Fog('#090807', 11.5, 24.5);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = 0.36;
    }
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 60);
    camera.position.set(0, 2.25, 6.45);
    camera.lookAt(0, 0.1, 0);

    // Balanced studio warm/cool lighting — bright crisp ink contrast on cream paper
    const hemi = new THREE.HemisphereLight('#92adc9', '#2b1e14', 0.42);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#ffe4bc', 2.85);
    keyLight.position.set(3.2, 6.0, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -5;
      keyLight.shadow.camera.right = 5;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    // Soft balanced rear fill so cream card stays warm and dark blue-black ink pops without glare
    const backKeyLight = new THREE.DirectionalLight('#ffecd0', 1.45);
    backKeyLight.position.set(-2.4, 3.8, -6.2);
    scene.add(backKeyLight);

    // Overhead tungsten desk lamp spotlight pooling warmly across the leather blotter & walnut grain
    const deskSpot = new THREE.SpotLight('#ffdfb0', 9.5, 22, Math.PI * 0.34, 0.85, 1.35);
    deskSpot.position.set(0.4, 5.8, 2.2);
    deskSpot.target.position.set(0, -1.3, 0.2);
    scene.add(deskSpot);
    scene.add(deskSpot.target);

    const rimLight = new THREE.DirectionalLight('#eaa158', 0.95);
    rimLight.position.set(-4.5, 2.2, -2.5);
    scene.add(rimLight);

    const geometries = [];
    const materials = [];
    const textures = [];

    const frontTexApi = createEnvelopeFrontTexture(maxAniso);
    const backTex = createEnvelopeBackTexture(maxAniso);
    const flapTex = createFlapExteriorTexture(maxAniso);
    const stampTex = createStampTexture(maxAniso);
    const liningTex = createSilkLiningTexture(maxAniso);
    const paperBump = createPaperBumpTexture(maxAniso);
    const waxTex = createWaxSealTexture(maxAniso);
    const letterTexApi = createLetterCardTexture(maxAniso);
    const deskTex = createDeskWoodTextures(maxAniso);
    const blotterTex = createLeatherBlotterTextures(maxAniso);
    const shadowTex = createContactShadowTexture();

    textures.push(
      frontTexApi.texture,
      backTex,
      flapTex,
      stampTex,
      liningTex,
      paperBump,
      waxTex,
      letterTexApi.texture,
      deskTex.colorMap,
      deskTex.roughnessMap,
      deskTex.bumpMap,
      blotterTex.colorMap,
      blotterTex.bumpMap,
      shadowTex,
    );

    textureApiRef.current = {
      setDispatched: (flag) => frontTexApi.setDispatched(flag),
      updateLetter: (data) => letterTexApi.update(data),
    };
    if (stateRef.current.isDispatched) {
      frontTexApi.setDispatched(true);
    }

    // Solid 3D walnut plank desk tabletop with bumped wood grain fading into horizon fog
    const deskGeo = new THREE.BoxGeometry(64, 0.4, 48);
    geometries.push(deskGeo);
    const deskMat = new THREE.MeshStandardMaterial({
      map: deskTex.colorMap,
      roughnessMap: deskTex.roughnessMap,
      bumpMap: deskTex.bumpMap,
      bumpScale: 0.032,
      roughness: 0.78,
      metalness: 0.06,
    });
    materials.push(deskMat);
    const desk = new THREE.Mesh(deskGeo, deskMat);
    desk.position.y = -1.52;
    desk.receiveShadow = true;
    scene.add(desk);

    // Raised stitched espresso-leather writing blotter mat seated directly on top of the walnut desk
    const blotterGeo = new THREE.BoxGeometry(7.4, 0.038, 4.2);
    geometries.push(blotterGeo);
    const blotterEdgeMat = new THREE.MeshStandardMaterial({
      color: '#1b120c',
      roughness: 0.82,
      metalness: 0.05,
    });
    const blotterTopMat = new THREE.MeshStandardMaterial({
      map: blotterTex.colorMap,
      bumpMap: blotterTex.bumpMap,
      bumpScale: 0.016,
      roughness: 0.74,
      metalness: 0.04,
    });
    materials.push(blotterEdgeMat, blotterTopMat);
    const blotter = new THREE.Mesh(blotterGeo, [
      blotterEdgeMat,
      blotterEdgeMat,
      blotterTopMat,
      blotterEdgeMat,
      blotterEdgeMat,
      blotterEdgeMat,
    ]);
    blotter.position.set(0.08, -1.301, 0.35);
    blotter.castShadow = true;
    blotter.receiveShadow = true;
    scene.add(blotter);

    // Subtle brass border inlay strip framing the leather blotter mat
    const tackGeo = new THREE.CylinderGeometry(0.055, 0.062, 0.016, 20);
    geometries.push(tackGeo);
    const brassTackMat = new THREE.MeshPhysicalMaterial({
      color: '#d4a656',
      metalness: 0.94,
      roughness: 0.24,
    });
    materials.push(brassTackMat);
    [
      [-3.3, 1.78],
      [3.3, 1.78],
      [-3.3, -1.78],
      [3.3, -1.78],
    ].forEach(([tx, tz]) => {
      const tack = new THREE.Mesh(tackGeo, brassTackMat);
      tack.position.set(0.08 + tx, -1.278, 0.35 + tz);
      tack.castShadow = true;
      scene.add(tack);
    });

    // Contact shadow beneath envelope + stamp sitting cleanly on top of the leather blotter
    const contactMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    materials.push(contactMat);

    const envShadowGeo = new THREE.PlaneGeometry(5.5, 3.3);
    envShadowGeo.rotateX(-Math.PI * 0.5);
    geometries.push(envShadowGeo);
    const envShadow = new THREE.Mesh(envShadowGeo, contactMat);
    envShadow.position.set(0, -1.279, 0.06);
    scene.add(envShadow);

    const stampShadowGeo = new THREE.PlaneGeometry(1.1, 1.1);
    stampShadowGeo.rotateX(-Math.PI * 0.5);
    geometries.push(stampShadowGeo);
    const stampShadow = new THREE.Mesh(stampShadowGeo, contactMat);
    stampShadow.position.set(2.58, -1.279, 0.35);
    scene.add(stampShadow);

    // Shared PBR materials
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: '#d4a656',
      metalness: 0.94,
      roughness: 0.22,
      anisotropy: 0.65,
    });
    const goldNibMat = new THREE.MeshStandardMaterial({
      color: '#e8c170',
      metalness: 0.96,
      roughness: 0.16,
    });
    const lacquerMat = new THREE.MeshPhysicalMaterial({
      color: '#141315',
      metalness: 0.12,
      roughness: 0.18,
      clearcoat: 0.92,
      clearcoatRoughness: 0.14,
    });
    const walnutMat = new THREE.MeshStandardMaterial({
      color: '#462a17',
      roughness: 0.52,
      metalness: 0.04,
    });
    const inkPadMat = new THREE.MeshStandardMaterial({
      color: '#5f1713',
      roughness: 0.92,
      metalness: 0.0,
    });
    const waxMat = new THREE.MeshPhysicalMaterial({
      color: '#7c1914',
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.62,
      clearcoatRoughness: 0.24,
    });
    const paperEdgeMat = new THREE.MeshStandardMaterial({
      color: '#e2d4b8',
      roughness: 0.92,
      metalness: 0.0,
    });
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTexApi.texture,
      bumpMap: paperBump,
      bumpScale: 0.005,
      roughness: 0.92,
      metalness: 0.0,
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: backTex,
      bumpMap: paperBump,
      bumpScale: 0.005,
      roughness: 0.92,
      metalness: 0.0,
    });
    const flapExtMat = new THREE.MeshStandardMaterial({
      map: flapTex,
      bumpMap: paperBump,
      bumpScale: 0.006,
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.FrontSide,
    });
    const stampMat = new THREE.MeshStandardMaterial({
      map: stampTex,
      roughness: 0.42,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const liningMat = new THREE.MeshStandardMaterial({
      map: liningTex,
      roughness: 0.56,
      metalness: 0.06,
      side: THREE.DoubleSide,
    });
    const letterFrontMat = new THREE.MeshStandardMaterial({
      map: letterTexApi.texture,
      roughness: 0.96,
      metalness: 0.0,
    });
    const letterBackMat = new THREE.MeshStandardMaterial({
      color: '#f2e8d4',
      roughness: 0.92,
      metalness: 0.0,
    });
    materials.push(
      brassMat,
      goldNibMat,
      lacquerMat,
      walnutMat,
      inkPadMat,
      waxMat,
      paperEdgeMat,
      frontMat,
      backMat,
      flapExtMat,
      stampMat,
      liningMat,
      letterFrontMat,
      letterBackMat,
    );

    // Hero envelope pivot group
    const heroGroup = new THREE.Group();
    heroGroup.position.set(0, 0.14, 0.12);
    scene.add(heroGroup);

    // 1. TRUE OPEN-THROAT ENVELOPE POCKET (front wall + back wall + left/right/bottom seams, open top!)
    const wallT = 0.014;
    const wallGeo = new THREE.BoxGeometry(ENV_W, ENV_H, wallT);
    geometries.push(wallGeo);

    // Front wall facing +Z
    const frontWall = new THREE.Mesh(wallGeo, [
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      frontMat,
      liningMat,
    ]);
    frontWall.position.z = ENV_T * 0.5 - wallT * 0.5;
    frontWall.castShadow = true;
    frontWall.receiveShadow = true;
    heroGroup.add(frontWall);

    // Back wall facing -Z
    const backWall = new THREE.Mesh(wallGeo, [
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      liningMat,
      backMat,
    ]);
    backWall.position.z = -(ENV_T * 0.5 - wallT * 0.5);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    heroGroup.add(backWall);

    // Left, right & bottom closed side walls (top edge stays open!)
    const sideWallGeo = new THREE.BoxGeometry(0.016, ENV_H, ENV_T);
    const botWallGeo = new THREE.BoxGeometry(ENV_W, 0.016, ENV_T);
    geometries.push(sideWallGeo, botWallGeo);

    const leftWall = new THREE.Mesh(sideWallGeo, paperEdgeMat);
    leftWall.position.x = -ENV_W * 0.5 + 0.008;
    const rightWall = new THREE.Mesh(sideWallGeo, paperEdgeMat);
    rightWall.position.x = ENV_W * 0.5 - 0.008;
    const botWall = new THREE.Mesh(botWallGeo, paperEdgeMat);
    botWall.position.y = -ENV_H * 0.5 + 0.008;
    heroGroup.add(leftWall, rightWall, botWall);

    // 2. Raised perforated vintage aviation postage stamp (top-right of front wall)
    const stampGeo = new THREE.BoxGeometry(0.64, 0.76, 0.01);
    geometries.push(stampGeo);
    const stampMesh = new THREE.Mesh(stampGeo, [
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      stampMat,
      paperEdgeMat,
    ]);
    stampMesh.position.set(ENV_W * 0.5 - 0.54, ENV_H * 0.5 - 0.58, ENV_T * 0.5 + 0.006);
    stampMesh.rotation.z = 0.024;
    heroGroup.add(stampMesh);

    // 3. Heavyweight inner letter card ALWAYS centered inside the open pocket (z = 0)
    //    Zero clipping or piercing at any animation angle!
    const letterW = ENV_W - 0.36;
    const letterH = ENV_H - 0.34;
    const letterGeo = new THREE.BoxGeometry(letterW, letterH, 0.018);
    geometries.push(letterGeo);
    const letterMesh = new THREE.Mesh(letterGeo, [
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      letterFrontMat,
      letterBackMat,
    ]);
    letterMesh.castShadow = true;
    letterMesh.receiveShadow = true;
    // Rotate PI around Y so the printed note faces the back camera (-Z) when flipped & opened
    letterMesh.rotation.y = Math.PI;
    letterMesh.position.set(0, -0.02, 0);
    heroGroup.add(letterMesh);

    // 4. Triangular hinged back flap with NORMALIZED 0..1 UVs & clean cotton texture
    const flapPivot = new THREE.Group();
    flapPivot.position.set(0, ENV_H * 0.5, -ENV_T * 0.5 - 0.006);
    heroGroup.add(flapPivot);

    const flapShape = new THREE.Shape();
    flapShape.moveTo(-ENV_W * 0.5 + 0.012, 0);
    flapShape.lineTo(ENV_W * 0.5 - 0.012, 0);
    flapShape.quadraticCurveTo(0.08, -ENV_H * 0.52, 0, -ENV_H * 0.55);
    flapShape.quadraticCurveTo(-0.08, -ENV_H * 0.52, -ENV_W * 0.5 + 0.012, 0);

    const flapExtGeo = new THREE.ShapeGeometry(flapShape, 24);
    normalizePlanarUVs(flapExtGeo);
    geometries.push(flapExtGeo);

    // Exterior clean cotton rag side facing -Z when closed
    const flapOuter = new THREE.Mesh(flapExtGeo, flapExtMat);
    flapOuter.rotation.y = Math.PI;
    flapOuter.position.z = -0.006;
    flapOuter.castShadow = true;
    flapPivot.add(flapOuter);

    // Crimson silk inner lining side facing +Z when closed (and facing viewer -Z when open 180deg!)
    const flapLiningGeo = new THREE.ShapeGeometry(flapShape, 24);
    normalizePlanarUVs(flapLiningGeo);
    geometries.push(flapLiningGeo);
    const flapLining = new THREE.Mesh(flapLiningGeo, liningMat);
    flapLining.position.z = 0.002;
    flapPivot.add(flapLining);

    // 5. Hand-pressed oxblood wax seal with upright AG monogram on the closed back flap tip
    const waxSeal = buildWaxSeal({ waxColorMap: waxTex, waxMat, geometries });
    materials.push(waxSeal.userData.extraMaterial);
    waxSeal.position.set(0, -ENV_H * 0.52, -0.032);
    waxSeal.rotation.y = Math.PI;
    flapPivot.add(waxSeal);

    // 6. Resting brass & lacquer fountain pen positioned flush on the leather blotter mat
    const pen = buildFountainPen({ brassMat, lacquerMat, goldNibMat, geometries });
    pen.position.set(-2.32, -1.213, 0.92);
    pen.rotation.set(0, 0.42, 0);
    scene.add(pen);

    // 7. Resting walnut & brass postmark hand stamp cleanly seated on top of the blotter mat
    const stampHome = { x: 2.58, y: -1.282, z: 0.35 };
    const handStamp = buildHandStamp({ brassMat, walnutMat, inkPadMat, geometries });
    handStamp.position.set(stampHome.x, stampHome.y, stampHome.z);
    scene.add(handStamp);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const anim = {
      yaw: -0.08,
      pitch: -0.08,
      targetYaw: -0.08,
      targetPitch: -0.08,
      dragYaw: 0,
      dragPitch: 0,
      hoverX: 0,
      hoverY: 0,
      flapAngle: 0,
      flapZ: -ENV_T * 0.5 - 0.006,
      cardLift: 0,
      sealOpacity: 1,
      camZ: 6.45,
      camY: 2.25,
      lookY: 0.08,
      heroY: stateRef.current.hasEntered || stateRef.current.prefersReduced ? 0.14 : 0.92,
      arrivalRoll: stateRef.current.hasEntered || stateRef.current.prefersReduced ? 0 : -0.09,
      arrivalPitch: stateRef.current.hasEntered || stateRef.current.prefersReduced ? 0 : -0.16,
      baseCamZ: 6.45,
      baseCamY: 2.25,
      openCamZ: 9.9,
      openCamY: 2.67,
      sizedOnce: false,
      dragging: false,
      moved: false,
      downX: 0,
      downY: 0,
      startDragYaw: 0,
      startDragPitch: 0,
    };

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb) {
      const gl = renderer.getContext();
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const st = stateRef.current;
        const dampRate = st.prefersReduced ? 30 : 7.8;

        // Current physical completion gates for strict zero-collision choreography
        const flapFullyOpen = anim.flapAngle >= Math.PI * 0.96;
        const flapFullyClosed = anim.flapAngle <= 0.1;
        const cardFullyInside = anim.cardLift <= 0.05;
        const yawOffset = anim.dragYaw + anim.hoverX * 0.16;
        const turnedToBack = Math.abs(anim.yaw - (Math.PI + yawOffset)) < 0.34;
        const frontTargetYaw = -0.08 + yawOffset;
        const frontTargetPitch = Math.max(
          -0.55,
          Math.min(0.45, -0.08 + anim.dragPitch + anim.hoverY * 0.1),
        );
        const envelopeFullyFront =
          !st.isOpen &&
          !st.isFlipped &&
          cardFullyInside &&
          flapFullyClosed &&
          Math.abs(anim.yaw - frontTargetYaw) < 0.045 &&
          Math.abs(anim.pitch - frontTargetPitch) < 0.045 &&
          Math.abs(anim.heroY - 0.14) < 0.03 &&
          Math.abs(anim.arrivalRoll) < 0.02;

        // Step order when opening:  turn to back  ->  open flap fully  ->  slide letter card out
        // Step order when closing:  tuck card inside  ->  fold flap shut  ->  turn back to front  ->  hand stamp!
        const canFlipBack = st.isFlipped || st.isOpen;
        const desiredBaseYaw = canFlipBack
          ? Math.PI
          : cardFullyInside && flapFullyClosed
            ? -0.08
            : Math.PI;
        const desiredBasePitch = st.isOpen ? -0.02 : -0.08;
        anim.targetYaw = desiredBaseYaw + yawOffset;
        anim.targetPitch = Math.max(
          -0.55,
          Math.min(0.45, desiredBasePitch + anim.dragPitch + anim.hoverY * 0.1),
        );

        anim.yaw = THREE.MathUtils.damp(anim.yaw, anim.targetYaw, dampRate, dt);
        anim.pitch = THREE.MathUtils.damp(anim.pitch, anim.targetPitch, dampRate, dt);

        // Flap target: open only after turning to the back; close only after the letter is safely inside
        let targetFlap = anim.flapAngle;
        if (st.isOpen) {
          targetFlap = turnedToBack || anim.flapAngle > 0.04 ? Math.PI * 1.03 : 0;
        } else {
          targetFlap = cardFullyInside ? 0 : Math.PI * 1.03;
        }

        // Slide hinge smoothly behind the open throat slot as soon as the flap crosses vertical
        const flapOpenT = Math.max(0, Math.min(1, anim.flapAngle / Math.PI));
        const targetFlapZ =
          flapOpenT > 0.38 ? ENV_T * 0.5 + 0.016 : -ENV_T * 0.5 - 0.006;

        // Letter card target: rise ONLY after the flap is completely open behind the slot!
        const targetLift = st.isOpen && flapFullyOpen ? 1.88 : -0.02;

        // Camera glides smoothly upward & out once the letter actually starts rising
        const showOpenFrame = st.isOpen && (flapFullyOpen || anim.cardLift > 0.05);
        const targetCamZ = showOpenFrame ? anim.openCamZ : anim.baseCamZ;
        const targetCamY = showOpenFrame ? anim.openCamY : anim.baseCamY;
        const targetLookY = showOpenFrame ? 0.68 : 0.08;
        // Smoothly glide down & settle onto the leather blotter when Contact enters view
        const settledIn = st.hasEntered || st.prefersReduced;
        const targetHeroY = !settledIn ? 0.92 : showOpenFrame ? -0.22 : 0.14;
        const targetRoll = settledIn ? 0 : -0.09;
        const targetArrivalPitch = settledIn ? 0 : -0.16;

        anim.flapAngle = THREE.MathUtils.damp(anim.flapAngle, targetFlap, st.prefersReduced ? 30 : 7.6, dt);
        anim.flapZ = THREE.MathUtils.damp(anim.flapZ, targetFlapZ, st.prefersReduced ? 30 : 12.0, dt);
        anim.cardLift = THREE.MathUtils.damp(anim.cardLift, targetLift, st.prefersReduced ? 30 : 6.2, dt);
        anim.camZ = THREE.MathUtils.damp(anim.camZ, targetCamZ, st.prefersReduced ? 30 : 5.4, dt);
        anim.camY = THREE.MathUtils.damp(anim.camY, targetCamY, st.prefersReduced ? 30 : 5.4, dt);
        anim.lookY = THREE.MathUtils.damp(anim.lookY, targetLookY, st.prefersReduced ? 30 : 5.4, dt);
        anim.heroY = THREE.MathUtils.damp(anim.heroY, targetHeroY, st.prefersReduced ? 30 : 4.2, dt);
        anim.arrivalRoll = THREE.MathUtils.damp(anim.arrivalRoll, targetRoll, st.prefersReduced ? 30 : 4.0, dt);
        anim.arrivalPitch = THREE.MathUtils.damp(anim.arrivalPitch, targetArrivalPitch, st.prefersReduced ? 30 : 4.0, dt);

        camera.position.set(0, anim.camY, anim.camZ);
        camera.lookAt(0, anim.lookY, 0);

        heroGroup.rotation.y = anim.yaw;
        heroGroup.rotation.x = anim.pitch + anim.arrivalPitch;
        heroGroup.rotation.z = anim.arrivalRoll;
        heroGroup.position.y = anim.heroY;

        flapPivot.rotation.x = anim.flapAngle;
        flapPivot.position.z = anim.flapZ;

        letterMesh.position.y = anim.cardLift;
        // Tuck subtly inside width/height when sealed so edges never peek
        const openRatio = Math.max(0, Math.min(1, (anim.cardLift + 0.02) / 0.4));
        letterMesh.scale.set(
          THREE.MathUtils.lerp(0.95, 1.0, openRatio),
          THREE.MathUtils.lerp(0.92, 1.0, openRatio),
          1,
        );

        // Wax seal gracefully shrinks/tucks out of sight once flap opens past vertical
        const sealScale = Math.max(0, 1 - Math.max(0, anim.flapAngle - 0.15) / 1.1);
        waxSeal.visible = sealScale > 0.02;
        waxSeal.scale.setScalar(sealScale);

        // Begin the hand stamp ONLY after the envelope is closed & fully rotated to the front
        if (stampAnimRef.current.pending && envelopeFullyFront) {
          stampAnimRef.current.pending = false;
          stampAnimRef.current.active = true;
          stampAnimRef.current.t = 0;
        }

        // Brass & walnut hand postmark stamp press animation on the exact DISPATCHED spot
        let stampMoving = false;
        if (stampAnimRef.current.active) {
          stampMoving = true;
          stampAnimRef.current.t += dt / 0.88;
          const p = Math.min(1, stampAnimRef.current.t);
          if (p < 0.36) {
            const k = p / 0.36;
            const e = 1 - Math.pow(1 - k, 3);
            handStamp.position.set(
              THREE.MathUtils.lerp(stampHome.x, -1.04, e),
              THREE.MathUtils.lerp(stampHome.y, 0.32, e) + Math.sin(k * Math.PI) * 0.85,
              THREE.MathUtils.lerp(stampHome.z, 0.72, e),
            );
            handStamp.rotation.x = Math.sin(k * Math.PI) * 0.55;
          } else if (p < 0.56) {
            const k = (p - 0.36) / 0.2;
            const press = Math.sin(k * Math.PI);
            handStamp.position.set(-1.04, 0.02 - press * 0.14, 0.52 - press * 0.3);
            handStamp.rotation.x = 1.15 * press;
            if (!stampAnimRef.current.inked && p >= 0.46) {
              stampAnimRef.current.inked = true;
              textureApiRef.current.setDispatched(true);
              onStampImpactRef.current?.();
            }
          } else {
            const k = (p - 0.56) / 0.44;
            const e = k * k * (3 - 2 * k);
            handStamp.position.set(
              THREE.MathUtils.lerp(-1.04, stampHome.x, e),
              THREE.MathUtils.lerp(0.18, stampHome.y, e) + Math.sin(k * Math.PI) * 0.78,
              THREE.MathUtils.lerp(0.62, stampHome.z, e),
            );
            handStamp.rotation.x = Math.sin(k * Math.PI) * 0.35;
          }
          if (p >= 1) {
            stampAnimRef.current.active = false;
            handStamp.position.set(stampHome.x, stampHome.y, stampHome.z);
            handStamp.rotation.set(0, 0, 0);
          }
        }

        renderer.render(scene, camera);

        const pendingGate =
          stampAnimRef.current.pending ||
          (st.isOpen && (!turnedToBack || !flapFullyOpen || anim.cardLift < 1.87)) ||
          (!st.isOpen && (!cardFullyInside || !flapFullyClosed));

        const stillMoving =
          stampMoving ||
          pendingGate ||
          Math.abs(anim.targetYaw - anim.yaw) > 0.002 ||
          Math.abs(anim.targetPitch - anim.pitch) > 0.002 ||
          Math.abs(targetFlap - anim.flapAngle) > 0.003 ||
          Math.abs(targetFlapZ - anim.flapZ) > 0.001 ||
          Math.abs(targetLift - anim.cardLift) > 0.003 ||
          Math.abs(targetCamZ - anim.camZ) > 0.004 ||
          Math.abs(targetLookY - anim.lookY) > 0.003 ||
          Math.abs(targetHeroY - anim.heroY) > 0.003 ||
          Math.abs(targetRoll - anim.arrivalRoll) > 0.002 ||
          Math.abs(targetArrivalPitch - anim.arrivalPitch) > 0.002;

        const finishFrame = () => {
          renderBusy = false;
          if (disposed) return;
          if (renderDirty || stillMoving) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(finishFrame);
        else finishFrame();
      });
    };
    requestRenderRef.current = requestRender;

    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      document.fonts.ready.then(() => {
        if (disposed) return;
        letterTexApi.update(noteDataRef.current || {});
        requestRender();
      });
    }

    const el = renderer.domElement;
    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      anim.dragging = true;
      anim.moved = false;
      anim.downX = e.clientX;
      anim.downY = e.clientY;
      anim.startDragYaw = anim.dragYaw;
      anim.startDragPitch = anim.dragPitch;
      if (e.pointerType === 'mouse') {
        el.setPointerCapture?.(e.pointerId);
      }
    };

    const onPointerMove = (e) => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        anim.hoverX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        anim.hoverY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      }
      if (anim.dragging) {
        const dx = e.clientX - anim.downX;
        const dy = e.clientY - anim.downY;
        // Let vertical touch swipes scroll the page naturally
        if (e.pointerType !== 'mouse' && !anim.moved && Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx) * 1.2) {
          anim.dragging = false;
          return;
        }
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
          anim.moved = true;
        }
        anim.dragYaw = Math.max(-1.2, Math.min(1.2, anim.startDragYaw + dx * 0.008));
        anim.dragPitch = Math.max(-0.4, Math.min(0.4, anim.startDragPitch + dy * 0.005));
      }
      requestRender();
    };

    const onPointerUp = (e) => {
      if (!anim.dragging) return;
      anim.dragging = false;
      if (e.pointerType === 'mouse') {
        el.releasePointerCapture?.(e.pointerId);
      }

      if (!anim.moved) {
        const rect = el.getBoundingClientRect();
        _vec2.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -(((e.clientY - rect.top) / rect.height) * 2 - 1),
        );
        _raycaster.setFromCamera(_vec2, camera);
        const hits = _raycaster.intersectObject(heroGroup, true);
        if (hits.length > 0) {
          onToggleRef.current?.();
        }
      }
      requestRender();
    };

    const onPointerLeave = () => {
      if (!anim.dragging) {
        anim.hoverX = 0;
        anim.hoverY = 0;
        requestRender();
      }
    };

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointerleave', onPointerLeave);

    const handleResize = () => {
      if (disposed || !mount) return;
      const w = Math.max(240, mount.clientWidth || 720);
      const h = Math.max(220, mount.clientHeight || 420);
      const aspect = w / h;
      camera.aspect = aspect;

      // Exact FOV framing so the envelope + pen + stamp AND lifted letter fit cleanly on every screen
      const halfTanV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const closedNeedW = (w < 540 ? 4.95 : 5.75) * 0.5 / (halfTanV * aspect);
      const closedNeedH = 3.15 * 0.5 / halfTanV;
      anim.baseCamZ = Math.max(6.45, Math.min(13.8, Math.max(closedNeedW, closedNeedH) * 1.06));
      anim.baseCamY = anim.baseCamZ * 0.34;

      const openNeedW = 4.45 * 0.5 / (halfTanV * aspect);
      const openNeedH = 5.15 * 0.5 / halfTanV;
      anim.openCamZ = Math.max(anim.baseCamZ + 2.4, Math.min(16.2, Math.max(openNeedW, openNeedH) * 1.05));
      anim.openCamY = anim.baseCamY + 0.48;

      if (!anim.sizedOnce) {
        anim.sizedOnce = true;
        anim.camZ = stateRef.current.isOpen ? anim.openCamZ : anim.baseCamZ;
        anim.camY = stateRef.current.isOpen ? anim.openCamY : anim.baseCamY;
      }

      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      requestRender();
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(mount);
    handleResize();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointerleave', onPointerLeave);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (el.parentNode === mount) {
        mount.removeChild(el);
      }
    };
  }, []);

  return <div ref={mountRef} className="dispatch-3d" aria-label="Interactive 3D stamped airmail envelope" />;
}

export default DispatchEnvelope3D;
