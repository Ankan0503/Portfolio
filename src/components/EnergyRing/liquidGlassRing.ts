import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export type RingLayer = 'back' | 'front';

export interface LiquidGlassRingHandle {
  dispose: () => void;
}

const ORBIT_RX = 4.65;
const ORBIT_RY = 2.16;
const BASE_RADIUS = 0.305;
const TUBULAR_SEGMENTS = 384;
const RADIAL_SEGMENTS = 96;
const ORBIT_DURATION_SEC = 20;

// High-contrast smoked-amber liquid-jelly optical glass palette
const COLOR_GLASS_DARK = new THREE.Color('#080201');
const COLOR_DEEP_AMBER = new THREE.Color('#3D0E00');
const COLOR_LIQUID_ORANGE = new THREE.Color('#FF7200');
const COLOR_LUMINOUS_ORANGE = new THREE.Color('#FF9A36');
const COLOR_BRIGHT_HIGHLIGHT = new THREE.Color('#FFF0D5');
const COLOR_MAGENTA_REFLECT = new THREE.Color('#EC3BBD');
const COLOR_VIOLET_REFLECT = new THREE.Color('#762BFF');

let cachedSoftwareWebGL: boolean | null = null;

function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareWebGL !== null) return cachedSoftwareWebGL;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareWebGL = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareWebGL = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareWebGL;
  } catch {
    cachedSoftwareWebGL = true;
    return true;
  }
}

/**
 * Evaluates a point on a seamless, closed mathematical torus loop
 * in its exact fixed position and shape, passing behind the upper torso (z < 0)
 * and across the front T-shirt (z > 0).
 */
function sampleOrbitPoint(u: number, target: THREE.Vector3): THREE.Vector3 {
  const x = ORBIT_RX * Math.cos(u);
  const y = ORBIT_RY * Math.sin(u);
  const z = 0.04 * Math.sin(2 * u);
  return target.set(x, y, z);
}

/**
 * Builds a closed, continuous, seamless circular-cross-section elliptical tube
 * with strictly uniform cylindrical diameter along its entire path.
 */
function createLiquidGlassRibbonGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const circumDirs: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const center = new THREE.Vector3();
  const prevPt = new THREE.Vector3();
  const nextPt = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const refUp = new THREE.Vector3(0, 0, 1);

  const eps = 1e-4;

  for (let i = 0; i <= TUBULAR_SEGMENTS; i++) {
    const uFrac = i / TUBULAR_SEGMENTS;
    const u = uFrac * Math.PI * 2;

    sampleOrbitPoint(u, center);
    sampleOrbitPoint(u - eps, prevPt);
    sampleOrbitPoint(u + eps, nextPt);

    tangent.subVectors(nextPt, prevPt).normalize();
    normal.crossVectors(tangent, refUp).normalize();
    binormal.crossVectors(normal, tangent).normalize();

    for (let j = 0; j <= RADIAL_SEGMENTS; j++) {
      const vFrac = j / RADIAL_SEGMENTS;
      const v = vFrac * Math.PI * 2;
      const cosV = Math.cos(v);
      const sinV = Math.sin(v);

      const localN = cosV * BASE_RADIUS;
      const localB = sinV * BASE_RADIUS;

      const px = center.x + normal.x * localN + binormal.x * localB;
      const py = center.y + normal.y * localN + binormal.y * localB;
      const pz = center.z + normal.z * localN + binormal.z * localB;

      const cx = -sinV * normal.x + cosV * binormal.x;
      const cy = -sinV * normal.y + cosV * binormal.y;
      const cz = -sinV * normal.z + cosV * binormal.z;

      positions.push(px, py, pz);
      circumDirs.push(cx, cy, cz);
      uvs.push(uFrac, vFrac);
    }
  }

  const stride = RADIAL_SEGMENTS + 1;
  for (let i = 0; i < TUBULAR_SEGMENTS; i++) {
    for (let j = 0; j < RADIAL_SEGMENTS; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);

      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aCircumDir', new THREE.Float32BufferAttribute(circumDirs, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // Weld vertex normals seamlessly across u = 0/2pi and v = 0/2pi boundaries
  const normals = geometry.attributes.normal;
  for (let j = 0; j <= RADIAL_SEGMENTS; j++) {
    const startIdx = j;
    const endIdx = TUBULAR_SEGMENTS * stride + j;
    const nx = (normals.getX(startIdx) + normals.getX(endIdx)) * 0.5;
    const ny = (normals.getY(startIdx) + normals.getY(endIdx)) * 0.5;
    const nz = (normals.getZ(startIdx) + normals.getZ(endIdx)) * 0.5;
    const len = Math.hypot(nx, ny, nz) || 1;
    normals.setXYZ(startIdx, nx / len, ny / len, nz / len);
    normals.setXYZ(endIdx, nx / len, ny / len, nz / len);
  }
  for (let i = 0; i <= TUBULAR_SEGMENTS; i++) {
    const startIdx = i * stride;
    const endIdx = i * stride + RADIAL_SEGMENTS;
    const nx = (normals.getX(startIdx) + normals.getX(endIdx)) * 0.5;
    const ny = (normals.getY(startIdx) + normals.getY(endIdx)) * 0.5;
    const nz = (normals.getZ(startIdx) + normals.getZ(endIdx)) * 0.5;
    const len = Math.hypot(nx, ny, nz) || 1;
    normals.setXYZ(startIdx, nx / len, ny / len, nz / len);
    normals.setXYZ(endIdx, nx / len, ny / len, nz / len);
  }
  normals.needsUpdate = true;
  geometry.computeTangents();

  return geometry;
}

/**
 * Generates a soft-feathered elongated studio reflection card texture
 * for broad, curved liquid-glass specular reflections.
 */
function createStudioCardTexture(
  innerHex: string,
  midHex: string,
  outerRgba: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 64, 6, 128, 64, 124);
    grad.addColorStop(0.0, innerHex);
    grad.addColorStop(0.42, midHex);
    grad.addColorStop(1.0, outerRgba);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Restrained studio reflection environment map generating:
 * - Narrow elongated studio strip softboxes for crisp curved highlights
 * - Rich translucent amber-orange wrap fills (darker below for 3D underside contrast)
 * - Subtle pink & violet grazing studio accents
 */
function createLiquidGlassEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#040100');

  const createdGeos: THREE.BufferGeometry[] = [];
  const createdMats: THREE.Material[] = [];
  const createdTex: THREE.Texture[] = [];

  const warmStripTex = createStudioCardTexture('#FFF0D5', '#FFB454', 'rgba(255, 114, 0, 0)');
  const amberStripTex = createStudioCardTexture('#FF8C1A', '#FF7200', 'rgba(40, 10, 0, 0)');
  const deepAmberTex = createStudioCardTexture('#7A2600', '#140500', 'rgba(0, 0, 0, 0)');
  const violetCardTex = createStudioCardTexture('#762BFF', '#3A108A', 'rgba(0, 0, 0, 0)');
  const pinkCardTex = createStudioCardTexture('#EC3BBD', '#8A1868', 'rgba(0, 0, 0, 0)');
  createdTex.push(warmStripTex, amberStripTex, deepAmberTex, violetCardTex, pinkCardTex);

  const addPanel = (
    w: number,
    h: number,
    tex: THREE.Texture,
    colorHex: string,
    intensity: number,
    pos: [number, number, number],
    lookAt: [number, number, number] = [0, 0, 0],
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(colorHex).multiplyScalar(intensity),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const panel = new THREE.Mesh(geo, mat);
    panel.position.set(...pos);
    panel.lookAt(...lookAt);
    envScene.add(panel);
    createdGeos.push(geo);
    createdMats.push(mat);
  };

  // High-contrast studio strip softboxes for crisp curved glass reflections
  addPanel(17.0, 0.36, warmStripTex, '#FFF0D5', 3.4, [-5.4, 6.4, 7.2]);
  addPanel(15.5, 0.34, warmStripTex, '#FFF0D5', 3.1, [7.0, 4.6, 6.4]);
  addPanel(12.0, 0.30, warmStripTex, '#FFF0D5', 2.2, [-4.2, -5.8, 7.0]);

  // Focused amber-orange rim & bounce strips (leaving dark glass gaps for high-contrast refraction)
  addPanel(16.0, 1.8, amberStripTex, '#FF7200', 2.1, [-8.6, 2.4, 3.6]);
  addPanel(16.0, 1.8, amberStripTex, '#FF9A36', 2.0, [0.4, 8.8, 2.8]);
  addPanel(15.0, 1.8, amberStripTex, '#FF7200', 1.9, [8.8, -0.4, 3.4]);
  addPanel(16.0, 2.2, deepAmberTex, '#7A2600', 0.85, [0.0, -8.8, 2.8]);

  // Subtle violet & magenta rim accents
  addPanel(7.5, 1.4, violetCardTex, '#762BFF', 1.15, [-7.6, -5.8, 1.8]);
  addPanel(7.0, 1.4, pinkCardTex, '#EC3BBD', 1.05, [7.6, -5.2, 2.0]);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const envTex = pmremGenerator.fromScene(envScene, 0.012).texture;

  pmremGenerator.dispose();
  createdGeos.forEach((g) => g.dispose());
  createdMats.forEach((m) => m.dispose());
  createdTex.forEach((t) => t.dispose());

  return envTex;
}

/**
 * Optical-glass / polished amber resin material:
 * - Uniform cylindrical 3D depth with richer burnt-amber underside shadows
 * - Narrow, curved warm-white & golden-orange surface highlights
 * - Subtle pink & violet Fresnel accents
 * - Balanced light transmission & translucency without blown-out glow
 * - 100% seamless across front/back clipping planes
 */
function createMoltenLiquidGlassMaterial(
  layer: RingLayer,
  timeUniform: { value: number },
): THREE.MeshPhysicalMaterial {
  const isFront = layer === 'front';
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, isFront ? 1 : -1), 0);

  const material = new THREE.MeshPhysicalMaterial({
    color: COLOR_GLASS_DARK.clone(),
    metalness: 0.0,
    roughness: 0.022,
    clearcoat: 1.0,
    clearcoatRoughness: 0.016,
    ior: 1.52,
    reflectivity: 1.0,
    specularIntensity: 1.0,
    specularColor: COLOR_BRIGHT_HIGHLIGHT.clone(),
    envMapIntensity: 2.25,
    emissive: COLOR_GLASS_DARK.clone(),
    emissiveIntensity: 0.01,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    side: THREE.FrontSide,
    clippingPlanes: [clipPlane],
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.uniforms.uIsFront = { value: isFront ? 1.0 : 0.0 };
    shader.uniforms.uGlassDark = { value: COLOR_GLASS_DARK.clone() };
    shader.uniforms.uDeepAmber = { value: COLOR_DEEP_AMBER.clone() };
    shader.uniforms.uLiquidOrange = { value: COLOR_LIQUID_ORANGE.clone() };
    shader.uniforms.uLuminousOrange = { value: COLOR_LUMINOUS_ORANGE.clone() };
    shader.uniforms.uWarmHighlight = { value: COLOR_BRIGHT_HIGHLIGHT.clone() };
    shader.uniforms.uMagentaReflect = { value: COLOR_MAGENTA_REFLECT.clone() };
    shader.uniforms.uVioletReflect = { value: COLOR_VIOLET_REFLECT.clone() };
    material.userData.shader = shader;

    shader.vertexShader =
      `uniform float uTime;\nattribute vec3 aCircumDir;\nvarying vec2 vTubeUv;\nvarying vec3 vRingWorldPos;\nvarying vec3 vCircumDirView;\n` +
      shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vTubeUv = uv;
      vRingWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vCircumDirView = normalize(normalMatrix * aCircumDir);
      `,
    );

    shader.fragmentShader =
      `
      uniform float uTime;
      uniform float uIsFront;
      uniform vec3 uGlassDark;
      uniform vec3 uDeepAmber;
      uniform vec3 uLiquidOrange;
      uniform vec3 uLuminousOrange;
      uniform vec3 uWarmHighlight;
      uniform vec3 uMagentaReflect;
      uniform vec3 uVioletReflect;
      varying vec2 vTubeUv;
      varying vec3 vRingWorldPos;
      varying vec3 vCircumDirView;
      ` + shader.fragmentShader;

    // Liquid-jelly longitudinal flow ripples + clear-amber optical glass volume
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `
      #include <normal_fragment_maps>
      float angleU = vTubeUv.x * 6.2831853;
      float angleV = vTubeUv.y * 6.2831853;

      // Viscous traveling fluid shear & capillary waves along the torus
      float fluidShearA = sin(angleU * 3.0 - uTime * 0.72 + 0.55 * sin(angleV * 2.0 + uTime * 0.42));
      float fluidShearB = cos(angleU * 5.0 + uTime * 0.95 - 0.45 * cos(angleV * 3.0 - uTime * 0.52));

      // Silky longitudinal liquid-flow ripples twisted in place (once left, once right)
      float twistedV = angleV + angleU + 0.65 * sin(angleU * 2.0 + uTime * 0.45) + 0.12 * fluidShearA;
      float ripplePhaseA = twistedV * 6.0;
      float ripplePhaseB = twistedV * 10.0 - 0.85 * cos(angleU * 2.0 - uTime * 0.35) + 0.25 * fluidShearB;
      float rippleSlope = cos(ripplePhaseA) * 0.22 + sin(ripplePhaseB) * 0.13 + 0.045 * (fluidShearA - fluidShearB);
      float rippleCrest = 0.5 + 0.5 * sin(ripplePhaseA + 0.3 * fluidShearA);

      normal = normalize(normal + normalize(vCircumDirView) * rippleSlope);

      vec3 vDirGlass = normalize(vViewPosition);
      vec3 nGlass = normalize(normal);
      float ndotvGlass = abs(dot(nGlass, vDirGlass));
      float rimWall = pow(1.0 - ndotvGlass, 1.75);

      // Environmental proximity to the central character & orange halo
      float torsoProximity = exp(-length(vRingWorldPos.xy - vec2(0.15, -0.55)) * 0.42);
      float contactAO = mix(1.0, 0.84, smoothstep(-0.2, 0.5, vRingWorldPos.z) * smoothstep(2.2, 0.2, abs(vRingWorldPos.x)) * smoothstep(0.15, -0.65, nGlass.y));

      // Smoked-amber liquid-jelly interior reflecting the dark T-shirt & studio
      vec3 glassBody = mix(uGlassDark, uDeepAmber, smoothstep(0.12, 0.76, rimWall) + rippleCrest * 0.14);
      glassBody = mix(glassBody, uLiquidOrange, smoothstep(0.46, 0.96, rimWall) * (0.72 + 0.16 * torsoProximity));
      // Subtle dark T-shirt reflection along inward/underside curves
      float shirtRefl = smoothstep(0.15, 0.85, dot(reflect(-vDirGlass, nGlass), normalize(vec3(0.0, -0.35, 0.92))));
      glassBody = mix(glassBody, uGlassDark, shirtRefl * (1.0 - rimWall) * 0.45);
      glassBody *= contactAO;

      // Subtle violet & magenta reflections in the deep liquid grooves and underside
      vec3 reflGlass = reflect(-vDirGlass, nGlass);
      float undersideMask = smoothstep(0.22, -0.72, nGlass.y);
      float magentaRefl = smoothstep(0.06, 0.86, dot(reflGlass, normalize(vec3(0.62, -0.45, 0.64)))) * (0.30 + 0.70 * undersideMask);
      float violetRefl = smoothstep(0.06, 0.86, dot(reflGlass, normalize(vec3(-0.65, -0.42, 0.63)))) * (0.30 + 0.70 * undersideMask);
      glassBody = mix(glassBody, uMagentaReflect, magentaRefl * rimWall * 0.28);
      glassBody = mix(glassBody, uVioletReflect, violetRefl * rimWall * 0.30);

      diffuseColor.rgb = glassBody;
      `,
    );

    // Optical glass Fresnel edge glow + parallel liquid-jelly caustic ribbons + crisp #FFF0D5 speculars
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      vec3 vDirEm = normalize(vViewPosition);
      vec3 nEm = normalize(normal);
      float ndotv = abs(dot(nEm, vDirEm));
      float fresnelEdge = pow(1.0 - ndotv, 2.15);
      float shoulderFresnel = pow(1.0 - ndotv, 1.50);
      // Smooth continuous front-to-back depth factor (zero hard seam at z = 0)
      float depthBlend = smoothstep(-0.65, 0.65, vRingWorldPos.z);
      float frontBoost = mix(0.94, 1.14, depthBlend);

      // Parallel internal refractive caustic ribbons with slow viscous fluid advection
      vec3 rRay = refract(-vDirEm, nEm, 1.0 / 1.52);
      float fluidDrift = sin(angleU * 2.0 - uTime * 0.58) * 0.45;
      float causticBand = pow(clamp(0.5 + 0.5 * sin(rRay.y * 5.8 + rRay.x * 2.6 + angleU - uTime * 0.65 + fluidDrift), 0.0, 1.0), 3.6);
      float secondaryBand = pow(clamp(0.5 + 0.5 * cos(rRay.y * 4.2 - rRay.x * 3.0 + angleU * 2.0 + uTime * 0.48), 0.0, 1.0), 4.4);

      float torsoGlowMask = exp(-length(vRingWorldPos.xy - vec2(0.15, -0.55)) * 0.40);
      vec3 glassRimGlow =
        uLiquidOrange * (fresnelEdge * (0.78 + 0.18 * torsoGlowMask) + causticBand * 0.42) +
        uLuminousOrange * (pow(fresnelEdge, 1.55) * (0.50 + 0.16 * torsoGlowMask) + causticBand * 0.30 + secondaryBand * 0.20);

      // Sharp, wet #FFF0D5 specular highlights riding along the liquid-jelly ridges
      vec3 specLightA = normalize(vec3(-0.46, 0.70, 0.54));
      vec3 specLightB = normalize(vec3(0.58, 0.52, 0.62));
      vec3 halfA = normalize(specLightA + vDirEm);
      vec3 halfB = normalize(specLightB + vDirEm);

      float warmShoulderA = pow(max(dot(nEm, halfA), 0.0), 22.0);
      float crispSpecA = pow(max(dot(nEm, halfA), 0.0), 86.0);
      float warmShoulderB = pow(max(dot(nEm, halfB), 0.0), 26.0);
      float crispSpecB = pow(max(dot(nEm, halfB), 0.0), 102.0);

      float arcGateA = smoothstep(-0.50, 0.75, sin(angleU * 2.0 + 0.55));
      float arcGateB = smoothstep(-0.45, 0.78, cos(angleU * 2.0 - 0.45));

      vec3 surfaceHighlights = (
        uLuminousOrange * (warmShoulderA * 0.32 * arcGateA + warmShoulderB * 0.26 * arcGateB) +
        uWarmHighlight * (crispSpecA * 1.50 * arcGateA + crispSpecB * 1.28 * arcGateB)
      );

      // Subtle magenta & violet reflected sheen on underside/grooves
      vec3 reflEm = reflect(-vDirEm, nEm);
      float underEmMask = smoothstep(0.22, -0.72, nEm.y);
      float magentaSheen = smoothstep(0.06, 0.86, dot(reflEm, normalize(vec3(0.62, -0.45, 0.64)))) * (0.25 + 0.75 * underEmMask);
      float violetSheen = smoothstep(0.06, 0.86, dot(reflEm, normalize(vec3(-0.65, -0.42, 0.63)))) * (0.25 + 0.75 * underEmMask);
      vec3 accentSheen =
        uMagentaReflect * (magentaSheen * 0.24 * shoulderFresnel) +
        uVioletReflect * (violetSheen * 0.26 * shoulderFresnel);

      totalEmissiveRadiance += (glassRimGlow + surfaceHighlights + accentSheen) * frontBoost;
      `,
    );

    // Clear liquid-jelly translucency: dark core lets background/T-shirt show through,
    // while Fresnel rims, liquid-ripple crests, and bright highlights stay crisp
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 vDirAlpha = normalize(vViewPosition);
      float ndotvAlpha = abs(dot(normalize(normal), vDirAlpha));
      float rimAlpha = pow(1.0 - ndotvAlpha, 1.9);
      float lumBoost = clamp(max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) * 0.58, 0.0, 0.76);
      float depthAlphaBlend = smoothstep(-0.65, 0.65, vRingWorldPos.z);
      float baseCoreAlpha = mix(0.66, 0.56, depthAlphaBlend);
      float glassAlpha = clamp(mix(baseCoreAlpha, 0.96, rimAlpha) + lumBoost, 0.54, 0.99);
      diffuseColor.a = glassAlpha;
      #include <opaque_fragment>
      `,
    );
  };

  return material;
}

/**
 * Mounts and manages a WebGL 3D translucent molten liquid-glass orbit ring
 * for either the 'back' (behind character) or 'front' (in front of torso) depth layer.
 */
export function mountLiquidGlassRing(
  container: HTMLElement,
  layer: RingLayer,
): LiquidGlassRingHandle {
  const isSoftwareGl = detectSoftwareWebGL();
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
      premultipliedAlpha: true,
    });
  } catch {
    return { dispose: () => {} };
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.localClippingEnabled = true;

  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.pointerEvents = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const envTexture = createLiquidGlassEnvironment(renderer);
  scene.environment = envTexture;

  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
  camera.position.set(0, 0, 12);
  camera.lookAt(0, 0, 0);

  // Controlled studio lighting rig for 3D cylindrical depth & luminous liquid-orange contrast
  const hemiLight = new THREE.HemisphereLight('#FF9A36', '#45120A', 0.56);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#FFF0D5', 1.75);
  keyLight.position.set(-5.0, 6.8, 7.8);
  scene.add(keyLight);

  const orangeKeyLight = new THREE.DirectionalLight('#FF7200', 1.35);
  orangeKeyLight.position.set(6.2, 4.4, 5.2);
  scene.add(orangeKeyLight);

  const amberRimLight = new THREE.DirectionalLight('#FF654F', 0.72);
  amberRimLight.position.set(-4.2, -6.0, 4.8);
  scene.add(amberRimLight);

  const purpleAccentLight = new THREE.PointLight('#762BFF', 2.2, 26, 1.6);
  purpleAccentLight.position.set(-6.8, -3.2, 2.4);
  scene.add(purpleAccentLight);

  const goldGlideLight = new THREE.PointLight('#FFF0D5', 1.85, 26, 1.7);
  goldGlideLight.position.set(-5.2, 2.2, 8.2);
  scene.add(goldGlideLight);

  const timeUniform = { value: 0 };
  const geometry = createLiquidGlassRibbonGeometry();
  const material = createMoltenLiquidGlassMaterial(layer, timeUniform);

  const ringMesh = new THREE.Mesh(geometry, material);
  const ringGroup = new THREE.Group();
  ringGroup.position.set(0.28, -1.12, 0);
  ringGroup.rotation.order = 'ZYX';
  ringGroup.rotation.x = THREE.MathUtils.degToRad(-58);
  ringGroup.rotation.z = THREE.MathUtils.degToRad(18);
  ringGroup.add(ringMesh);
  scene.add(ringGroup);

  // Restrained optical specular polish bloom (never blows out or brightens hero)
  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let renderTarget: THREE.WebGLRenderTarget | null = null;

  if (!isSoftwareGl && renderer.capabilities.isWebGL2) {
    try {
      const pr = renderer.getPixelRatio();
      renderTarget = new THREE.WebGLRenderTarget(
        Math.max(Math.floor(width * pr), 1),
        Math.max(Math.floor(height * pr), 1),
        {
          type: THREE.HalfFloatType,
          format: THREE.RGBAFormat,
          samples: Math.min(4, renderer.capabilities.maxSamples || 0),
        },
      );
      composer = new EffectComposer(renderer, renderTarget);
      composer.setPixelRatio(pr);
      composer.setSize(width, height);

      const renderPass = new RenderPass(scene, camera);
      renderPass.clearColor = new THREE.Color(0x000000);
      renderPass.clearAlpha = 0;
      composer.addPass(renderPass);

      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.036, 0.16, 0.78);
      const tintPalette: [number, number, number][] = [
        [1.0, 0.80, 0.46],
        [1.0, 0.60, 0.18],
        [0.95, 0.45, 0.06],
        [0.82, 0.34, 0.04],
        [0.65, 0.22, 0.02],
      ];
      bloomPass.bloomTintColors.forEach((vec, idx) => {
        const [r, g, b] = tintPalette[idx] || [1.0, 0.55, 0.12];
        vec.set(r, g, b);
      });
      composer.addPass(bloomPass);

      const outputPass = new OutputPass();
      composer.addPass(outputPass);
    } catch {
      bloomPass?.dispose();
      composer?.dispose();
      renderTarget?.dispose();
      bloomPass = null;
      composer = null;
      renderTarget = null;
    }
  }

  renderer.setSize(width, height, false);
  if (!isSoftwareGl) {
    try {
      renderer.compile(scene, camera);
    } catch {
      // Proceed to render even if pre-compile is unsupported
    }
  }

  let disposed = false;
  let frameId = 0;
  let contextLost = false;
  const startTimeSec = typeof performance !== 'undefined' ? performance.now() * 0.001 : 0;

  const updateSize = () => {
    if (disposed) return;
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    const pr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);

    if (composer && bloomPass) {
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    }
  };

  const resizeObserver = new ResizeObserver(updateSize);
  resizeObserver.observe(container);

  const renderFrame = (elapsedSec: number) => {
    if (disposed || contextLost) return;
    // Use shared wall-clock seconds so 'back' and 'front' canvases stay 100% synchronized
    const t = elapsedSec;
    const phase = ((t % ORBIT_DURATION_SEC) / ORBIT_DURATION_SEC) * Math.PI * 2;
    timeUniform.value = t;

    // Full-swing vertical float and smooth right-to-left / left-to-right tilt across 0°
    ringGroup.position.y = -1.05 + 0.16 * Math.sin(t * 0.82);
    ringGroup.rotation.z = THREE.MathUtils.degToRad(2 + 18 * Math.sin(t * 0.45));
    ringGroup.rotation.x = THREE.MathUtils.degToRad(-58 + 2.5 * Math.cos(t * 0.62));

    // Smooth, gentle studio highlight glide across the wet molten-glass surface
    goldGlideLight.position.x = -4.8 * Math.cos(phase);
    goldGlideLight.position.y = 1.6 + 1.15 * Math.sin(phase);
    purpleAccentLight.position.y = 1.4 + 0.9 * Math.sin(phase + Math.PI * 0.35);

    if (composer && !isSoftwareGl) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  };

  const afterDraw = (cb: () => void) => {
    if (disposed) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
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
  };

  const getElapsedSec = () =>
    (typeof performance !== 'undefined' ? performance.now() * 0.001 : startTimeSec);

  const tick = () => {
    if (disposed || contextLost) return;
    renderFrame(getElapsedSec());
    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  };

  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
  };

  const onContextRestored = () => {
    contextLost = false;
    renderFrame(getElapsedSec());
    if (!prefersReducedMotion) {
      tick();
    }
  };

  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  if (prefersReducedMotion) {
    renderFrame(0);
  } else {
    tick();
  }

  return {
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      geometry.dispose();
      material.dispose();
      envTexture.dispose();
      bloomPass?.dispose();
      composer?.dispose();
      renderTarget?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();

      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
