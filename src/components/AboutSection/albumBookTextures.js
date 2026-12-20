import * as THREE from 'three';

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function configureColorTexture(canvas, anisotropy) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function configureDataTexture(canvas, anisotropy) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Shared generator painting authentic black tumbled/pebbled bookbinding leather
 * across (x, 0, w, h) into albedo, bump, and roughness canvases simultaneously.
 * Raised pebble crowns catch soft satin glints while deep creases stay matte black.
 */
function paintBlackPebbleLeather(aCtx, bCtx, rCtx, x, w, h, seedOffset = 0) {
  // Deep jet-black base slightly lifted so grazing light shows real form
  const baseGrad = aCtx.createLinearGradient(x, 0, x + w, 0);
  baseGrad.addColorStop(0, '#0b0b0c');
  baseGrad.addColorStop(0.22, '#141315');
  baseGrad.addColorStop(0.54, '#1b1a1c');
  baseGrad.addColorStop(0.84, '#131214');
  baseGrad.addColorStop(1, '#09090a');
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(x, 0, w, h);

  // Dark recessed valleys baseline for bump & matte roughness
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(x, 0, w, h);
  rCtx.fillStyle = '#e0e0e0'; // ~0.88 matte inside creases
  rCtx.fillRect(x, 0, w, h);

  // Multi-scale organic pebble grid (true tumbled leather hides rather than sparse dots)
  const cell = 7.5;
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const idx = row * 1000 + col + seedOffset;
      const jx = (hash2D(idx, 1.37) - 0.5) * cell * 0.62;
      const jy = (hash2D(idx, 7.91) - 0.5) * cell * 0.62;
      const cx = x + (col + 0.5) * cell + jx;
      const cy = (row + 0.5) * cell + jy;
      const rx = cell * (0.34 + hash2D(idx, 3.13) * 0.24);
      const ry = cell * (0.30 + hash2D(idx, 5.47) * 0.24);
      const rot = hash2D(idx, 9.21) * Math.PI;
      const tone = hash2D(idx, 2.71);

      // Albedo pebble crown (subtle charcoal-black variation)
      const lum = Math.round(17 + tone * 18);
      aCtx.save();
      aCtx.translate(cx, cy);
      aCtx.rotate(rot);
      aCtx.fillStyle = `rgb(${lum}, ${lum}, ${lum + 1})`;
      aCtx.beginPath();
      aCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.restore();

      // Bump pebble mound (brighter center fading to deep crease)
      const bVal = Math.round(150 + tone * 82);
      bCtx.save();
      bCtx.translate(cx, cy);
      bCtx.rotate(rot);
      bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bCtx.beginPath();
      bCtx.ellipse(0, 0, rx * 0.88, ry * 0.88, 0, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.restore();

      // Roughness map: raised pebble peaks get soft satin sheen (0.40–0.56)
      const rVal = Math.round(104 + (1 - tone) * 44);
      rCtx.save();
      rCtx.translate(cx, cy);
      rCtx.rotate(rot);
      rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
      rCtx.beginPath();
      rCtx.ellipse(0, 0, rx * 0.78, ry * 0.78, 0, 0, Math.PI * 2);
      rCtx.fill();
      rCtx.restore();
    }
  }

  // Subtle organic hide grain creases running softly along the spine height
  for (let i = 0; i < 42; i += 1) {
    const lx = x + hash2D(i + seedOffset, 4.4) * w;
    const ly = hash2D(i + seedOffset, 8.8) * h;
    const len = 36 + hash2D(i + seedOffset, 1.9) * 140;
    aCtx.strokeStyle = 'rgba(4, 4, 5, 0.35)';
    aCtx.lineWidth = 1.2;
    aCtx.beginPath();
    aCtx.moveTo(lx, ly);
    aCtx.quadraticCurveTo(lx + (hash2D(i, 6.1) - 0.5) * 12, ly + len * 0.5, lx + (hash2D(i, 3.2) - 0.5) * 10, ly + len);
    aCtx.stroke();

    bCtx.strokeStyle = 'rgba(28, 28, 28, 0.55)';
    bCtx.lineWidth = 1.4;
    bCtx.beginPath();
    bCtx.moveTo(lx, ly);
    bCtx.lineTo(lx + (hash2D(i, 3.2) - 0.5) * 10, ly + len);
    bCtx.stroke();
  }
}

/**
 * Draws realistic recessed saddle-stitching with needle puncture holes
 * and subtle warm-taupe waxed linen thread segments.
 */
function paintSaddleStitching(aCtx, bCtx, stitchX, h) {
  const dash = 11;
  const gap = 8;
  const step = dash + gap;

  for (let y = 24; y < h - 24; y += step) {
    // Needle puncture shadows at both ends of each stitch
    aCtx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    aCtx.beginPath();
    aCtx.arc(stitchX, y, 2.2, 0, Math.PI * 2);
    aCtx.arc(stitchX, y + dash, 2.2, 0, Math.PI * 2);
    aCtx.fill();

    // Recessed thread groove
    bCtx.strokeStyle = '#202020';
    bCtx.lineWidth = 5;
    bCtx.beginPath();
    bCtx.moveTo(stitchX, y);
    bCtx.lineTo(stitchX, y + dash);
    bCtx.stroke();

    // Subtle waxed taupe-charcoal thread catching light slightly
    aCtx.strokeStyle = 'rgba(138, 122, 98, 0.62)';
    aCtx.lineWidth = 2.1;
    aCtx.lineCap = 'round';
    aCtx.beginPath();
    aCtx.moveTo(stitchX, y + 1);
    aCtx.lineTo(stitchX, y + dash - 1);
    aCtx.stroke();

    // Tiny thread highlight
    aCtx.strokeStyle = 'rgba(218, 200, 168, 0.34)';
    aCtx.lineWidth = 0.85;
    aCtx.beginPath();
    aCtx.moveTo(stitchX - 0.5, y + 2);
    aCtx.lineTo(stitchX - 0.5, y + dash - 2);
    aCtx.stroke();

    // Raised thread ridge in bump map
    bCtx.strokeStyle = '#d8d8d8';
    bCtx.lineWidth = 2.4;
    bCtx.beginPath();
    bCtx.moveTo(stitchX, y + 1);
    bCtx.lineTo(stitchX, y + dash - 1);
    bCtx.stroke();
  }
}

/**
 * Stitched jet-black tumbled leather PBR texture set for the book spine,
 * rounded hinge edges, and raised binding bands.
 */
export function createLeatherTextures(anisotropy = 4) {
  const size = 512;
  const { canvas: albedoC, ctx: aCtx } = makeCanvas(size, size);
  const { canvas: bumpC, ctx: bCtx } = makeCanvas(size, size);
  const { canvas: roughC, ctx: rCtx } = makeCanvas(size, size);

  paintBlackPebbleLeather(aCtx, bCtx, rCtx, 0, size, size, 100);

  // Subtle horizontal raised spine rib shading
  [0.18, 0.39, 0.61, 0.82].forEach((t) => {
    const ry = t * size;
    const rib = aCtx.createLinearGradient(0, ry - 12, 0, ry + 12);
    rib.addColorStop(0, 'rgba(0, 0, 0, 0)');
    rib.addColorStop(0.32, 'rgba(0, 0, 0, 0.52)');
    rib.addColorStop(0.5, 'rgba(84, 82, 86, 0.24)');
    rib.addColorStop(0.7, 'rgba(0, 0, 0, 0.45)');
    rib.addColorStop(1, 'rgba(0, 0, 0, 0)');
    aCtx.fillStyle = rib;
    aCtx.fillRect(0, ry - 12, size, 24);
  });

  paintSaddleStitching(aCtx, bCtx, 28, size);
  paintSaddleStitching(aCtx, bCtx, size - 28, size);

  return {
    map: configureColorTexture(albedoC, anisotropy),
    bumpMap: configureDataTexture(bumpC, anisotropy),
    roughnessMap: configureDataTexture(roughC, anisotropy),
  };
}

/**
 * Authentic quarter-bound hardcover matching the top-down workbench album:
 * deep jet-black pebbled leather on the left (~24% width) joined across a
 * crisp sculpted French hinge groove and saddle stitching to unbleached woven
 * oatmeal bookcloth linen on the right.
 */
export function createCoverTextures({ isFront = true, anisotropy = 4 }) {
  const W = 1024;
  const H = 1320;
  const { canvas: albedoC, ctx } = makeCanvas(W, H);
  const { canvas: bumpC, ctx: bCtx } = makeCanvas(W, H);
  const { canvas: roughC, ctx: rCtx } = makeCanvas(W, H);

  // 1. Unbleached raw oatmeal bookcloth linen base
  ctx.fillStyle = '#c4b497';
  ctx.fillRect(0, 0, W, H);
  bCtx.fillStyle = '#7c7c7c';
  bCtx.fillRect(0, 0, W, H);
  rCtx.fillStyle = '#ededed'; // ~0.93 matte natural linen
  rCtx.fillRect(0, 0, W, H);

  // Multi-scale woven warp & weft basket weave with irregular flax slub thickness
  for (let y = 0; y < H; y += 3) {
    const j1 = hash2D(y, 2.13);
    const j2 = hash2D(y * 0.37, 9.41);
    const bright = j1 > 0.46;
    const alpha = bright ? 0.1 + j2 * 0.08 : 0.1 + j2 * 0.11;
    ctx.fillStyle = bright
      ? `rgba(248, 240, 222, ${alpha.toFixed(3)})`
      : `rgba(82, 62, 38, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, y, W, j2 > 0.72 ? 2 : 1.4);

    const bv = bright ? Math.round(154 + j2 * 38) : Math.round(88 + j2 * 24);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, W, 1.6);
  }
  for (let x = 0; x < W; x += 3) {
    const j1 = hash2D(x, 8.71);
    const j2 = hash2D(x * 0.41, 3.31);
    const bright = j1 > 0.48;
    const alpha = bright ? 0.09 + j2 * 0.07 : 0.09 + j2 * 0.1;
    ctx.fillStyle = bright
      ? `rgba(245, 236, 214, ${alpha.toFixed(3)})`
      : `rgba(74, 54, 34, ${alpha.toFixed(3)})`;
    ctx.fillRect(x, 0, j2 > 0.7 ? 2 : 1.4, H);

    const bv = bright ? Math.round(148 + j2 * 36) : Math.round(84 + j2 * 26);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, 0, 1.6, H);
  }

  // Natural raw flax seed flecks & organic darker warp threads
  for (let i = 0; i < 3200; i += 1) {
    const fx = hash2D(i, 1.3) * W;
    const fy = hash2D(i, 7.9) * H;
    const horiz = hash2D(i, 2.5) > 0.5;
    const fw = horiz ? 4 + hash2D(i, 3.1) * 10 : 1.3;
    const fh = horiz ? 1.3 : 4 + hash2D(i, 5.2) * 10;
    const dark = hash2D(i, 9.1) > 0.34;
    ctx.fillStyle = dark ? 'rgba(84, 58, 32, 0.18)' : 'rgba(252, 246, 230, 0.18)';
    ctx.fillRect(fx, fy, fw, fh);
  }

  // Subtle natural handling patina along outer corners & edges
  const vignette = ctx.createRadialGradient(W * 0.54, H * 0.5, W * 0.16, W * 0.54, H * 0.5, W * 0.85);
  vignette.addColorStop(0, 'rgba(255, 250, 238, 0.08)');
  vignette.addColorStop(0.66, 'rgba(116, 92, 62, 0.07)');
  vignette.addColorStop(1, 'rgba(42, 28, 16, 0.34)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  // 2. Deep jet-black tumbled pebble leather quarter-binding (~24% width on spine side)
  const stripW = 248;
  const stripX = isFront ? 0 : W - stripW;
  paintBlackPebbleLeather(ctx, bCtx, rCtx, stripX, stripW, H, isFront ? 500 : 900);

  // Edge bevel shading & realistic leather-over-board thickness lip onto the linen
  const seamX = isFront ? stripW : W - stripW;
  const groove = ctx.createLinearGradient(
    isFront ? seamX - 18 : seamX + 18,
    0,
    isFront ? seamX + 26 : seamX - 26,
    0,
  );
  groove.addColorStop(0, 'rgba(0, 0, 0, 0)');
  groove.addColorStop(0.32, 'rgba(0, 0, 0, 0.72)');
  groove.addColorStop(0.45, 'rgba(0, 0, 0, 0.88)');
  groove.addColorStop(0.56, 'rgba(255, 246, 226, 0.14)');
  groove.addColorStop(0.72, 'rgba(26, 18, 10, 0.24)');
  groove.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = groove;
  ctx.fillRect(Math.min(seamX - 26, seamX + 26), 0, 52, H);

  // Deep French hinge trough in bump map so grazing light carves the real crease
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(seamX - 6, 0, 12, H);

  // Recessed waxed saddle-stitching running neatly parallel inside the black leather edge
  const stitchX = isFront ? stripW - 22 : W - stripW + 22;
  paintSaddleStitching(ctx, bCtx, stitchX, H);

  // Quiet embossed monogram on back cover only — front stays pure black leather & linen
  if (!isFront) {
    const frameCenterX = (W - stripW) * 0.5;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(56, 38, 22, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(frameCenterX, H * 0.5, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 38, 22, 0.58)';
    ctx.font = '600 28px Georgia, "Cormorant Garamond", serif';
    ctx.fillText('AG', frameCenterX, H * 0.5 + 1);
    ctx.font = '400 16px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(56, 38, 22, 0.44)';
    ctx.fillText('OFF-SCREEN ARCHIVE', frameCenterX, H * 0.5 + 78);
  }

  return {
    map: configureColorTexture(albedoC, anisotropy),
    bumpMap: configureDataTexture(bumpC, anisotropy),
    roughnessMap: configureDataTexture(roughC, anisotropy),
  };
}

/**
 * Brushed aged antique-brass PBR textures for stamped hardcover corner protectors.
 */
export function createAntiqueBrassTextures(anisotropy = 4) {
  const size = 256;
  const { canvas: albedoC, ctx: aCtx } = makeCanvas(size, size);
  const { canvas: roughC, ctx: rCtx } = makeCanvas(size, size);

  const grad = aCtx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#967c4c');
  grad.addColorStop(0.38, '#bfa167');
  grad.addColorStop(0.68, '#8a6f3f');
  grad.addColorStop(1, '#6f562e');
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#5c5c5c'; // ~0.36 satin brushed brass
  rCtx.fillRect(0, 0, size, size);

  // Fine hairline brushed metal grain + faint tarnish micro-specks
  for (let i = 0; i < 420; i += 1) {
    const y = hash2D(i, 3.1) * size;
    const shade = hash2D(i, 7.2);
    aCtx.strokeStyle =
      shade > 0.5
        ? `rgba(244, 222, 168, ${(shade - 0.5) * 0.22})`
        : `rgba(42, 30, 12, ${(0.5 - shade) * 0.26})`;
    aCtx.lineWidth = 0.8 + hash2D(i, 1.5) * 1.1;
    aCtx.beginPath();
    aCtx.moveTo(0, y);
    aCtx.lineTo(size, y + (hash2D(i, 4.9) - 0.5) * 6);
    aCtx.stroke();

    const rv = Math.round(70 + shade * 60);
    rCtx.strokeStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.lineWidth = 1;
    rCtx.beginPath();
    rCtx.moveTo(0, y);
    rCtx.lineTo(size, y);
    rCtx.stroke();
  }

  return {
    map: configureColorTexture(albedoC, anisotropy),
    roughnessMap: configureDataTexture(roughC, anisotropy),
  };
}

/**
 * Woven deep oxblood grosgrain silk bookmark ribbon texture with stitched
 * selvage borders, soft vertical sheen, and contact shadow emerging from the spine.
 */
export function createSilkRibbonTexture(anisotropy = 4) {
  const W = 128;
  const H = 512;
  const { canvas, ctx } = makeCanvas(W, H);

  // Rich dark burgundy base with soft cylindrical silk luster
  const across = ctx.createLinearGradient(0, 0, W, 0);
  across.addColorStop(0, '#2c0a10');
  across.addColorStop(0.14, '#561822');
  across.addColorStop(0.45, '#6a1f2b');
  across.addColorStop(0.66, '#4f151e');
  across.addColorStop(0.88, '#581922');
  across.addColorStop(1, '#28080e');
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, W, H);

  // Fine horizontal grosgrain cross-rib weave
  for (let y = 0; y < H; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255, 224, 214, 0.065)' : 'rgba(18, 4, 6, 0.16)';
    ctx.fillRect(0, y, W, 1.5);
  }

  // Crisp hemmed satin selvage borders
  ctx.fillStyle = 'rgba(20, 4, 7, 0.42)';
  ctx.fillRect(0, 0, 7, H);
  ctx.fillRect(W - 7, 0, 7, H);
  ctx.fillStyle = 'rgba(232, 184, 172, 0.18)';
  ctx.fillRect(9, 0, 2, H);
  ctx.fillRect(W - 11, 0, 2, H);

  // Deep shadow right where the ribbon emerges from the bottom spine edge
  const topShadow = ctx.createLinearGradient(0, 0, 0, H * 0.42);
  topShadow.addColorStop(0, 'rgba(8, 2, 3, 0.72)');
  topShadow.addColorStop(0.45, 'rgba(12, 3, 5, 0.28)');
  topShadow.addColorStop(1, 'rgba(12, 3, 5, 0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(0, 0, W, H * 0.42);

  return configureColorTexture(canvas, anisotropy);
}

/**
 * Soft radial contact drop shadow behind the floating hardcover album
 * so it feels heavy and physically suspended in the dark studio.
 */
export function createBookShadowTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  const grad = ctx.createRadialGradient(256, 268, 40, 256, 268, 236);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.56)');
  grad.addColorStop(0.84, 'rgba(0, 0, 0, 0.18)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Horizontal layered archival cotton paper edge texture for thick page blocks.
 */
export function createPageEdgeTexture(anisotropy = 4) {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#ddd0b7';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    const n = hash2D(y, 5.2);
    const tone = Math.round(202 + n * 38);
    ctx.fillStyle = `rgb(${tone}, ${Math.round(tone * 0.94)}, ${Math.round(tone * 0.83)})`;
    ctx.fillRect(0, y, 256, 1.5);
  }

  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(68, 48, 28, 0.16)');
  grad.addColorStop(0.5, 'rgba(255, 248, 232, 0.08)');
  grad.addColorStop(1, 'rgba(68, 48, 28, 0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  return configureColorTexture(canvas, anisotropy);
}

/**
 * Shared warm archival cotton rag paper base painted onto any page canvas.
 */
function paintCottonPageBase(ctx, W, H, side) {
  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  baseGrad.addColorStop(0, '#f3ebda');
  baseGrad.addColorStop(0.55, '#ece2cc');
  baseGrad.addColorStop(1, '#e1d4b8');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Fine organic cotton rag fibers & subtle specks
  for (let i = 0; i < 4200; i += 1) {
    const x = hash2D(i, 1.1) * W;
    const y = hash2D(i, 6.7) * H;
    const n = hash2D(i, 3.3);
    ctx.fillStyle =
      n > 0.55 ? 'rgba(255, 252, 244, 0.22)' : 'rgba(128, 96, 60, 0.065)';
    ctx.fillRect(x, y, 1 + n * 3, 1);
  }

  // Spine gutter crease shadow on the inner binding edge
  const gutterW = 140;
  const gGrad =
    side === 'left'
      ? ctx.createLinearGradient(W, 0, W - gutterW, 0)
      : ctx.createLinearGradient(0, 0, gutterW, 0);
  gGrad.addColorStop(0, 'rgba(42, 26, 14, 0.34)');
  gGrad.addColorStop(0.32, 'rgba(56, 36, 18, 0.14)');
  gGrad.addColorStop(1, 'rgba(56, 36, 18, 0)');
  ctx.fillStyle = gGrad;
  ctx.fillRect(side === 'left' ? W - gutterW : 0, 0, gutterW, H);

  // Very subtle outer margin aging edge
  const edgeGrad =
    side === 'left'
      ? ctx.createLinearGradient(0, 0, 42, 0)
      : ctx.createLinearGradient(W, 0, W - 42, 0);
  edgeGrad.addColorStop(0, 'rgba(84, 58, 32, 0.14)');
  edgeGrad.addColorStop(1, 'rgba(84, 58, 32, 0)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(side === 'left' ? 0 : W - 42, 0, 42, H);
}

/**
 * Inside back cover archival endpaper with restrained studio ex-libris seal.
 */
export function createEndpaperTexture(anisotropy = 4) {
  const W = 1024;
  const H = 1280;
  const { canvas, ctx } = makeCanvas(W, H);
  paintCottonPageBase(ctx, W, H, 'left');

  ctx.strokeStyle = 'rgba(72, 48, 28, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(110, 120, W - 220, H - 240);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(78, 52, 30, 0.56)';
  ctx.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('END OF ROLL', W / 2, H / 2 - 24);
  ctx.font = 'italic 600 40px Georgia, "Cormorant Garamond", serif';
  ctx.fillStyle = 'rgba(52, 34, 20, 0.68)';
  ctx.fillText('More exposures developing soon.', W / 2, H / 2 + 28);

  return configureColorTexture(canvas, anisotropy);
}

function drawTapeStrip(ctx, x, y, w, h, angleRad) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);

  ctx.shadowColor = 'rgba(42, 26, 12, 0.24)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;

  // Translucent slightly torn cream masking tape
  const tGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  tGrad.addColorStop(0, 'rgba(226, 210, 178, 0.72)');
  tGrad.addColorStop(0.5, 'rgba(244, 234, 208, 0.86)');
  tGrad.addColorStop(1, 'rgba(220, 202, 168, 0.72)');
  ctx.fillStyle = tGrad;

  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w / 2, -h / 2);
  ctx.lineTo(w / 2 - 4, 0);
  ctx.lineTo(w / 2, h / 2);
  ctx.lineTo(-w / 2, h / 2);
  ctx.lineTo(-w / 2 + 4, 0);
  ctx.closePath();
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255, 250, 236, 0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function parseObjectPosition(posStr = '50% 50%') {
  const parts = posStr.trim().split(/\s+/);
  const px = parts[0] && parts[0].endsWith('%') ? parseFloat(parts[0]) / 100 : 0.5;
  const py = parts[1] && parts[1].endsWith('%') ? parseFloat(parts[1]) / 100 : 0.5;
  return { px: Number.isFinite(px) ? px : 0.5, py: Number.isFinite(py) ? py : 0.5 };
}

function drawCroppedFilmImage(ctx, img, dx, dy, dw, dh, objectPosition, zoom = 1) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;

  const { px, py } = parseObjectPosition(objectPosition);
  const srcAspect = iw / ih;
  const dstAspect = dw / dh;

  let baseW;
  let baseH;
  if (srcAspect > dstAspect) {
    baseH = ih;
    baseW = ih * dstAspect;
  } else {
    baseW = iw;
    baseH = iw / dstAspect;
  }

  const safeZoom = Math.max(1, zoom || 1);
  const cropW = baseW / safeZoom;
  const cropH = baseH / safeZoom;
  const sx = Math.max(0, Math.min(iw - cropW, (iw - cropW) * px));
  const sy = Math.max(0, Math.min(ih - cropH, (ih - cropH) * py));

  ctx.save();
  ctx.filter = 'contrast(1.06) saturate(0.86) sepia(0.14) brightness(0.96)';
  ctx.drawImage(img, sx, sy, cropW, cropH, dx, dy, dw, dh);
  ctx.restore();

  // Warm 35mm corner vignette
  const vGrad = ctx.createRadialGradient(
    dx + dw / 2,
    dy + dh / 2,
    Math.min(dw, dh) * 0.25,
    dx + dw / 2,
    dy + dh / 2,
    Math.max(dw, dh) * 0.72,
  );
  vGrad.addColorStop(0, 'rgba(0,0,0,0)');
  vGrad.addColorStop(1, 'rgba(28,18,10,0.28)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(dx, dy, dw, dh);
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Draws a single archival matte photo print (or open mounting-corner slot)
 * centered at (centerX, centerY) with proportional tape, shadow, and corner mounts.
 */
function drawArchivalPhotoSlot(ctx, centerX, centerY, photoW, photoH, photoCfg, loadedImg) {
  const tiltRad = ((photoCfg.tilt || 0) * Math.PI) / 180;
  const padSide = Math.max(14, Math.round(photoW * 0.042));
  const padTop = padSide;
  const padBottom = Math.max(26, Math.round(photoW * 0.085));
  const matteW = photoW + padSide * 2;
  const matteH = photoH + padTop + padBottom;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(tiltRad);

  if (photoCfg.isEmptySlot) {
    // Open mounting slot with 4 black archival photo-mounting corners
    ctx.fillStyle = 'rgba(255, 250, 240, 0.48)';
    ctx.fillRect(-photoW / 2, -photoH / 2, photoW, photoH);
    ctx.strokeStyle = 'rgba(72, 50, 30, 0.42)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(-photoW / 2, -photoH / 2, photoW, photoH);
    ctx.setLineDash([]);

    const cSize = Math.max(24, Math.round(photoW * 0.08));
    ctx.fillStyle = '#241a12';
    // TL
    ctx.beginPath();
    ctx.moveTo(-photoW / 2 - 3, -photoH / 2 - 3);
    ctx.lineTo(-photoW / 2 - 3 + cSize, -photoH / 2 - 3);
    ctx.lineTo(-photoW / 2 - 3, -photoH / 2 - 3 + cSize);
    ctx.closePath();
    ctx.fill();
    // TR
    ctx.beginPath();
    ctx.moveTo(photoW / 2 + 3, -photoH / 2 - 3);
    ctx.lineTo(photoW / 2 + 3 - cSize, -photoH / 2 - 3);
    ctx.lineTo(photoW / 2 + 3, -photoH / 2 - 3 + cSize);
    ctx.closePath();
    ctx.fill();
    // BL
    ctx.beginPath();
    ctx.moveTo(-photoW / 2 - 3, photoH / 2 + 3);
    ctx.lineTo(-photoW / 2 - 3 + cSize, photoH / 2 + 3);
    ctx.lineTo(-photoW / 2 - 3, photoH / 2 + 3 - cSize);
    ctx.closePath();
    ctx.fill();
    // BR
    ctx.beginPath();
    ctx.moveTo(photoW / 2 + 3, photoH / 2 + 3);
    ctx.lineTo(photoW / 2 + 3 - cSize, photoH / 2 + 3);
    ctx.lineTo(photoW / 2 + 3, photoH / 2 + 3 - cSize);
    ctx.closePath();
    ctx.fill();

    // Minimal geometric aperture glyph
    const glyphR = Math.max(16, Math.round(photoH * 0.08));
    ctx.strokeStyle = 'rgba(84, 56, 32, 0.56)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -glyphR * 0.85, glyphR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-glyphR * 0.45, -glyphR * 0.85);
    ctx.lineTo(glyphR * 0.45, -glyphR * 0.85);
    ctx.moveTo(0, -glyphR * 1.3);
    ctx.lineTo(0, -glyphR * 0.4);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2d2117';
    const titlePx = Math.max(22, Math.round(photoW * 0.068));
    ctx.font = `600 ${titlePx}px Georgia, "Cormorant Garamond", serif`;
    ctx.fillText('Next frame', 0, glyphR * 0.85);

    ctx.fillStyle = 'rgba(66, 46, 28, 0.68)';
    const subPx = Math.max(13, Math.round(photoW * 0.036));
    ctx.font = `500 ${subPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(photoCfg.slotLabel || 'OPEN SLOT', 0, glyphR * 2.15);
  } else {
    // Contact shadow + cream archival matte board
    ctx.save();
    ctx.shadowColor = 'rgba(36, 20, 8, 0.34)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = 5;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#faf6ee';
    ctx.fillRect(-matteW / 2, -matteH / 2, matteW, matteH);
    ctx.restore();

    ctx.strokeStyle = 'rgba(120, 96, 68, 0.18)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-matteW / 2, -matteH / 2, matteW, matteH);

    // Inner photo aperture
    const imgX = -photoW / 2;
    const imgY = -matteH / 2 + padTop;
    ctx.fillStyle = '#1b1511';
    ctx.fillRect(imgX, imgY, photoW, photoH);

    if (loadedImg) {
      drawCroppedFilmImage(
        ctx,
        loadedImg,
        imgX,
        imgY,
        photoW,
        photoH,
        photoCfg.objectPosition,
        photoCfg.zoom,
      );
    } else {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(232, 212, 186, 0.56)';
      ctx.font = '500 18px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText('DEVELOPING…', 0, imgY + photoH / 2);
    }

    // Translucent masking tape strips holding the matte print onto the cotton page
    const tapeW = Math.max(76, Math.round(photoW * 0.24));
    const tapeH = Math.max(22, Math.round(tapeW * 0.28));
    if (photoCfg.tapeVariant === 'top-center') {
      drawTapeStrip(ctx, 0, -matteH / 2 - 2, tapeW * 1.1, tapeH, -0.04);
    } else if (photoCfg.tapeVariant === 'diagonal-b') {
      drawTapeStrip(ctx, matteW / 2 - 12, -matteH / 2 + 10, tapeW, tapeH, 0.64);
      drawTapeStrip(ctx, -matteW / 2 + 14, matteH / 2 - 12, tapeW, tapeH, 0.62);
    } else {
      drawTapeStrip(ctx, -matteW / 2 + 12, -matteH / 2 + 10, tapeW, tapeH, -0.64);
      drawTapeStrip(ctx, matteW / 2 - 14, matteH / 2 - 12, tapeW, tapeH, -0.62);
    }
  }

  ctx.restore();
}

function getPhotoCollageSlots(count) {
  if (count >= 3) {
    return [
      { x: 512, y: 540, w: 540, h: 315 },
      { x: 324, y: 942, w: 340, h: 252 },
      { x: 700, y: 952, w: 340, h: 252 },
    ];
  }
  if (count === 2) {
    return [
      { x: 374, y: 558, w: 430, h: 312 },
      { x: 646, y: 920, w: 430, h: 312 },
    ];
  }
  return [{ x: 512, y: 736, w: 660, h: 495 }];
}

function paintAlbumPageContent(ctx, W, H, pageData, side, loadedImages = []) {
  paintCottonPageBase(ctx, W, H, side);

  const marginX = 96;
  const contentW = W - marginX * 2;

  // Archival folio header
  ctx.textBaseline = 'alphabetic';
  ctx.font = '600 21px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = 'rgba(66, 44, 24, 0.56)';
  if (side === 'left') {
    ctx.textAlign = 'left';
    ctx.fillText(`PAGE ${pageData.pageNum}`, marginX, 118);
    ctx.textAlign = 'right';
    ctx.fillText('35MM PRINT', W - marginX, 118);
  } else {
    ctx.textAlign = 'left';
    ctx.fillText('ARCHIVE · I', marginX, 118);
    ctx.textAlign = 'right';
    ctx.fillText(`PAGE ${pageData.pageNum}`, W - marginX, 118);
  }

  // Hairline rule beneath folio header
  ctx.strokeStyle = 'rgba(62, 42, 24, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(marginX, 140);
  ctx.lineTo(W - marginX, 140);
  ctx.stroke();

  // Rust-sepia rubber ink stamp + serif heading + small description
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8b431c';
  ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(pageData.stamp || '', marginX, 178);

  ctx.fillStyle = '#221810';
  ctx.font = '700 46px Georgia, "Cormorant Garamond", serif';
  ctx.fillText(pageData.heading || '', marginX, 232);

  ctx.fillStyle = '#3a2b1e';
  ctx.font = 'italic 500 29px Georgia, "Cormorant Garamond", serif';
  const descLines = wrapText(ctx, pageData.description || pageData.caption || '', contentW);
  descLines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, marginX, 276 + idx * 36);
  });

  // 2–3 archival photo frames arranged in a balanced scrapbook collage
  const photos = Array.isArray(pageData.photos) && pageData.photos.length
    ? pageData.photos.slice(0, 3)
    : [pageData];
  const slots = getPhotoCollageSlots(photos.length);

  photos.forEach((photoCfg, idx) => {
    const slot = slots[idx];
    if (!slot) return;
    drawArchivalPhotoSlot(
      ctx,
      slot.x,
      slot.y,
      slot.w,
      slot.h,
      photoCfg,
      loadedImages[idx] || null,
    );
  });

  // Tiny subtle bottom folio mark
  ctx.fillStyle = 'rgba(78, 52, 28, 0.34)';
  ctx.font = '500 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`— ${pageData.pageNum} —`, W / 2, H - 78);
}

/**
 * Creates a high-resolution 1024×1280 CanvasTexture for one scrapbook page
 * and smoothly repaints it in place as each local 35mm photograph loads.
 */
export function createAlbumPageTexture(pageData, side, anisotropy, onReady) {
  const W = 1024;
  const H = 1280;
  const { canvas, ctx } = makeCanvas(W, H);
  const photos = Array.isArray(pageData.photos) && pageData.photos.length
    ? pageData.photos.slice(0, 3)
    : [pageData];
  const loadedImages = new Array(photos.length).fill(null);

  paintAlbumPageContent(ctx, W, H, pageData, side, loadedImages);

  const texture = configureColorTexture(canvas, anisotropy);
  let disposed = false;

  photos.forEach((photoCfg, idx) => {
    if (!photoCfg || photoCfg.isEmptySlot || !photoCfg.src) return;
    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (disposed) return;
      loadedImages[idx] = img;
      paintAlbumPageContent(ctx, W, H, pageData, side, loadedImages);
      texture.needsUpdate = true;
      onReady?.();
    };
    img.onerror = () => {
      if (disposed) return;
      onReady?.();
    };
    img.src = photoCfg.src;
  });

  return {
    texture,
    cancel: () => {
      disposed = true;
    },
  };
}

/**
 * Creates a dedicated inside-front-cover title / prologue left page
 * for college memories & hackathon diaries.
 */
export function createAlbumTitlePageTexture(titleData, anisotropy) {
  const W = 1024;
  const H = 1280;
  const { canvas, ctx } = makeCanvas(W, H);

  paintCottonPageBase(ctx, W, H, 'right');

  const marginX = 96;
  const contentW = W - marginX * 2;
  const centerX = W / 2;

  // Subtle double archival frame border
  ctx.strokeStyle = 'rgba(72, 48, 28, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 82, W - 144, H - 164);
  ctx.strokeStyle = 'rgba(72, 48, 28, 0.1)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(86, 96, W - 172, H - 192);

  // Top archive kicker stamp
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#8b431c';
  ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(titleData.stamp || '', centerX, 260);

  // Thin ornamental rule
  ctx.strokeStyle = 'rgba(139, 67, 28, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(centerX - 110, 292);
  ctx.lineTo(centerX + 110, 292);
  ctx.stroke();

  // Main book title (supports explicit line breaks)
  const titleLines = String(titleData.title || '').split('\n');
  ctx.fillStyle = '#1e150e';
  ctx.font = '700 66px Georgia, "Cormorant Garamond", serif';
  let curY = 408;
  titleLines.forEach((line) => {
    ctx.fillText(line.trim(), centerX, curY);
    curY += 82;
  });

  // Italic subtitle
  ctx.fillStyle = '#3b2c1f';
  ctx.font = 'italic 500 32px Georgia, "Cormorant Garamond", serif';
  const subLines = wrapText(ctx, titleData.subtitle || '', contentW - 80);
  let subY = curY + 28;
  subLines.forEach((line) => {
    ctx.fillText(line, centerX, subY);
    subY += 44;
  });

  // Minimalist film-sprocket / aperture emblem divider
  const emblemY = 760;
  ctx.strokeStyle = 'rgba(72, 48, 28, 0.42)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(centerX - 160, emblemY);
  ctx.lineTo(centerX - 38, emblemY);
  ctx.moveTo(centerX + 38, emblemY);
  ctx.lineTo(centerX + 160, emblemY);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(centerX, emblemY, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(centerX, emblemY, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#8b431c';
  ctx.fill();

  return configureColorTexture(canvas, anisotropy);
}
