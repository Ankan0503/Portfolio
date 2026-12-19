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
 * Stitched espresso saddle-leather PBR texture set for the book spine,
 * hinge edges, and quarter-binding strips.
 */
export function createLeatherTextures(anisotropy = 4) {
  const size = 512;
  const { canvas: albedoC, ctx: aCtx } = makeCanvas(size, size);
  const { canvas: bumpC, ctx: bCtx } = makeCanvas(size, size);

  const grad = aCtx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#0d0d0f');
  grad.addColorStop(0.28, '#17171a');
  grad.addColorStop(0.5, '#1e1e22');
  grad.addColorStop(0.72, '#161619');
  grad.addColorStop(1, '#0c0c0e');
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Pebble grain + organic leather pores
  for (let i = 0; i < 6500; i += 1) {
    const x = hash2D(i, 1.3) * size;
    const y = hash2D(i, 7.9) * size;
    const r = 0.8 + hash2D(i, 3.7) * 2.8;
    const shade = hash2D(i, 9.1);
    aCtx.fillStyle =
      shade > 0.5
        ? `rgba(88, 88, 96, ${(shade - 0.5) * 0.24})`
        : `rgba(0, 0, 0, ${(0.5 - shade) * 0.42})`;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();

    const bv = Math.round(108 + shade * 48);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Horizontal raised spine binding ribs subtle shading
  [0.18, 0.39, 0.61, 0.82].forEach((t) => {
    const ry = t * size;
    const rib = aCtx.createLinearGradient(0, ry - 10, 0, ry + 10);
    rib.addColorStop(0, 'rgba(12, 6, 3, 0)');
    rib.addColorStop(0.35, 'rgba(14, 7, 3, 0.44)');
    rib.addColorStop(0.5, 'rgba(130, 88, 56, 0.26)');
    rib.addColorStop(0.68, 'rgba(14, 7, 3, 0.38)');
    rib.addColorStop(1, 'rgba(12, 6, 3, 0)');
    aCtx.fillStyle = rib;
    aCtx.fillRect(0, ry - 10, size, 20);
  });

  // Subtle stitched linen thread marks along both hinge borders
  aCtx.strokeStyle = 'rgba(220, 194, 152, 0.38)';
  aCtx.lineWidth = 2;
  aCtx.setLineDash([7, 7]);
  aCtx.beginPath();
  aCtx.moveTo(26, 20);
  aCtx.lineTo(26, size - 20);
  aCtx.moveTo(size - 26, 20);
  aCtx.lineTo(size - 26, size - 20);
  aCtx.stroke();
  aCtx.setLineDash([]);

  const map = configureColorTexture(albedoC, anisotropy);
  const bumpMap = configureDataTexture(bumpC, anisotropy);
  return { map, bumpMap };
}

/**
 * Woven oatmeal linen hardcover board with espresso quarter-leather binding
 * and refined blind-debossed antique gold title on the front cover.
 */
export function createCoverTextures({ isFront = true, anisotropy = 4 }) {
  const W = 1024;
  const H = 1320;
  const { canvas: albedoC, ctx } = makeCanvas(W, H);
  const { canvas: bumpC, ctx: bCtx } = makeCanvas(W, H);

  // Natural warm oatmeal bookcloth linen base (matching the workbench album cover)
  ctx.fillStyle = '#cabba0';
  ctx.fillRect(0, 0, W, H);
  bCtx.fillStyle = '#7e7e7e';
  bCtx.fillRect(0, 0, W, H);

  // Multi-scale slubby warp & weft linen weave fibers (albedo + bump)
  for (let y = 0; y < H; y += 2) {
    const j1 = hash2D(y, 2.1);
    const j2 = hash2D(y * 0.37, 9.4);
    const alpha = j1 > 0.5 ? 0.08 + j2 * 0.08 : 0.07 + j2 * 0.09;
    ctx.fillStyle = j1 > 0.48 ? `rgba(248, 240, 222, ${alpha.toFixed(3)})` : `rgba(82, 62, 40, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, y, W, j2 > 0.72 ? 2 : 1.2);
    const bv = j1 > 0.48 ? Math.round(145 + j2 * 40) : Math.round(92 + j2 * 25);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, W, 1.5);
  }
  for (let x = 0; x < W; x += 2) {
    const j1 = hash2D(x, 8.7);
    const j2 = hash2D(x * 0.41, 3.3);
    const alpha = j1 > 0.5 ? 0.07 + j2 * 0.07 : 0.07 + j2 * 0.09;
    ctx.fillStyle = j1 > 0.48 ? `rgba(246, 236, 214, ${alpha.toFixed(3)})` : `rgba(76, 56, 36, ${alpha.toFixed(3)})`;
    ctx.fillRect(x, 0, j2 > 0.72 ? 2 : 1.2, H);
    const bv = j1 > 0.48 ? Math.round(142 + j2 * 38) : Math.round(90 + j2 * 26);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, 0, 1.5, H);
  }

  // Natural flax slub flecks & subtle organic woven variations
  for (let i = 0; i < 2400; i += 1) {
    const fx = hash2D(i, 1.3) * W;
    const fy = hash2D(i, 7.9) * H;
    const fw = 1.2 + hash2D(i, 3.1) * 3.8;
    const fh = 1.0 + hash2D(i, 5.2) * 2.2;
    const dark = hash2D(i, 9.1) > 0.35;
    ctx.fillStyle = dark ? 'rgba(92, 62, 34, 0.14)' : 'rgba(252, 246, 232, 0.16)';
    ctx.fillRect(fx, fy, fw, fh);
  }

  // Symmetric studio edge falloff so top-right & bottom-right match evenly
  const vignette = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.16, W * 0.5, H * 0.5, W * 0.88);
  vignette.addColorStop(0, 'rgba(255, 250, 238, 0.12)');
  vignette.addColorStop(0.7, 'rgba(130, 102, 68, 0.04)');
  vignette.addColorStop(1, 'rgba(48, 30, 16, 0.28)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  // Quarter-binding pebbled black leather strip along the spine (~23% width)
  const stripW = 234;
  const stripX = isFront ? 0 : W - stripW;
  const stripGrad = ctx.createLinearGradient(stripX, 0, stripX + stripW, 0);
  if (isFront) {
    stripGrad.addColorStop(0, '#0c0c0e');
    stripGrad.addColorStop(0.18, '#161619');
    stripGrad.addColorStop(0.72, '#1d1d21');
    stripGrad.addColorStop(0.95, '#131316');
    stripGrad.addColorStop(1, '#0b0b0d');
  } else {
    stripGrad.addColorStop(0, '#0b0b0d');
    stripGrad.addColorStop(0.05, '#131316');
    stripGrad.addColorStop(0.28, '#1d1d21');
    stripGrad.addColorStop(0.82, '#161619');
    stripGrad.addColorStop(1, '#0c0c0e');
  }
  ctx.fillStyle = stripGrad;
  ctx.fillRect(stripX, 0, stripW, H);

  // Rich pebbled black leather grain (albedo + bump relief)
  for (let i = 0; i < 3600; i += 1) {
    const x = stripX + hash2D(i, 4.1) * stripW;
    const y = hash2D(i, 5.9) * H;
    const r = 1.2 + hash2D(i, 1.8) * 2.8;
    const sh = hash2D(i, 6.3);
    ctx.fillStyle = sh > 0.48 ? 'rgba(92, 92, 100, 0.16)' : 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = sh > 0.48 ? 168 : 88;
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Hinge crease groove shadow beside the leather strip
  const creaseX = isFront ? stripW : W - stripW;
  const crease = ctx.createLinearGradient(creaseX - 10, 0, creaseX + 18, 0);
  crease.addColorStop(0, 'rgba(12, 6, 3, 0)');
  crease.addColorStop(0.36, 'rgba(12, 6, 3, 0.48)');
  crease.addColorStop(0.58, 'rgba(255, 240, 210, 0.16)');
  crease.addColorStop(1, 'rgba(12, 6, 3, 0)');
  ctx.fillStyle = crease;
  ctx.fillRect(creaseX - 10, 0, 28, H);

  // Tight cream-gold saddle-stitched seam down the leather edge
  const stitchX = isFront ? stripW - 18 : W - stripW + 18;
  ctx.strokeStyle = 'rgba(218, 194, 152, 0.72)';
  ctx.lineWidth = 2.8;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(stitchX, 24);
  ctx.lineTo(stitchX, H - 24);
  ctx.stroke();
  ctx.setLineDash([]);

  // Keep the front cover clean & pure tactile linen + leather like the workbench photo;
  // back cover keeps a quiet minimal AG archive stamp.
  if (!isFront) {
    const frameCenterX = (W - stripW) * 0.5;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(62, 40, 22, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(frameCenterX, H * 0.5, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(62, 40, 22, 0.6)';
    ctx.font = '600 28px Georgia, "Cormorant Garamond", serif';
    ctx.fillText('AG', frameCenterX, H * 0.5 + 1);
    ctx.font = '400 16px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(62, 40, 22, 0.46)';
    ctx.fillText('OFF-SCREEN ARCHIVE', frameCenterX, H * 0.5 + 78);
  }

  return {
    map: configureColorTexture(albedoC, anisotropy),
    bumpMap: configureDataTexture(bumpC, anisotropy),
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
