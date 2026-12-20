import * as THREE from 'three';

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finalizeTexture(canvas, { isColor = true, maxAnisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rich, clean cotton-rag paper surface with fine fibers and gentle warm edge toning.
 */
function paintCottonPaperBase(ctx, w, h, rng, baseHex = '#f5ecd9', edgeDarken = 0.08) {
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle uneven natural paper shading
  for (let i = 0; i < 36; i += 1) {
    const cx = rng() * w;
    const cy = rng() * h;
    const rad = w * (0.09 + rng() * 0.2);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, rng() > 0.45 ? 'rgba(218, 198, 160, 0.09)' : 'rgba(255, 252, 245, 0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // Fine cotton rag fibers
  ctx.lineWidth = 1;
  const fiberCount = Math.floor((w * h) / 650);
  for (let i = 0; i < fiberCount; i += 1) {
    const x = rng() * w;
    const y = rng() * h;
    const len = 4 + rng() * 14;
    const ang = rng() * Math.PI * 2;
    ctx.strokeStyle =
      rng() > 0.5 ? 'rgba(130, 106, 74, 0.065)' : 'rgba(255, 253, 248, 0.22)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // Gentle vignette edge patina
  if (edgeDarken > 0) {
    const edge = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, w * 0.68);
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(1, `rgba(90, 68, 42, ${edgeDarken})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
  }
}

/**
 * Vintage PAR AVION crimson & Prussian-blue barber-pole edge chevrons.
 */
function paintAirmailBorder(ctx, w, h) {
  const band = 30;
  const stripeW = 48;
  const gap = 30;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, band);
  ctx.rect(0, h - band, w, band);
  ctx.rect(0, 0, band, h);
  ctx.rect(w - band, 0, band, h);
  ctx.clip();

  const totalSpan = w + h;
  let toggle = 0;
  for (let x = -h; x < totalSpan; x += stripeW + gap) {
    ctx.fillStyle = toggle % 2 === 0 ? '#9e2620' : '#1b3f66';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripeW, 0);
    ctx.lineTo(x + stripeW - h, h);
    ctx.lineTo(x - h, h);
    ctx.closePath();
    ctx.fill();
    toggle += 1;
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(58, 42, 26, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(band + 1, band + 1, w - band * 2 - 2, h - band * 2 - 2);
}

function paintKolkataPostmark(ctx, cx, cy, dateStr, timeStr) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.12);
  ctx.strokeStyle = 'rgba(20, 18, 16, 0.88)';
  ctx.fillStyle = 'rgba(20, 18, 16, 0.9)';

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 70, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = '700 17px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KOLKATA GPO', 0, -40);
  ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('700001 · IN', 0, 42);

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-64, -18);
  ctx.lineTo(64, -18);
  ctx.moveTo(-64, 18);
  ctx.lineTo(64, 18);
  ctx.stroke();

  ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(dateStr, 0, -4);
  ctx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(timeStr, 0, 10);

  // 4 crisp wavy cancellation lines reaching across toward the stamp
  ctx.lineWidth = 3;
  for (let row = 0; row < 4; row += 1) {
    const oy = -38 + row * 25;
    ctx.beginPath();
    for (let x = 86; x <= 255; x += 8) {
      const y = oy + Math.sin((x - 86) * 0.1) * 5;
      if (x === 86) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function paintDispatchedStamp(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.2);

  ctx.strokeStyle = '#9e1c16';
  ctx.fillStyle = '#9e1c16';
  ctx.lineWidth = 8;
  ctx.strokeRect(-185, -52, 370, 104);

  ctx.lineWidth = 3;
  ctx.strokeRect(-171, -38, 342, 76);

  ctx.font = '800 44px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DISPATCHED', 0, 2);

  ctx.restore();
}

function getFormattedKolkataStamp() {
  try {
    const now = new Date();
    const dateStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
      .format(now)
      .toUpperCase();
    const timeStr = `${new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(now)} IST`;
    return { dateStr, timeStr };
  } catch {
    return { dateStr: '20 DEC 2026', timeStr: '00:00 IST' };
  }
}

/**
 * High-resolution 1536×1020 front cotton airmail envelope texture with razor-sharp dark ink.
 */
export function createEnvelopeFrontTexture(maxAnisotropy = 8) {
  const w = 1536;
  const h = 1020;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rng = makeRng(5032026);

  const repaint = (isDispatched = false) => {
    paintCottonPaperBase(ctx, w, h, rng, '#f6eedc', 0.08);
    paintAirmailBorder(ctx, w, h);

    // Minimal PAR AVION tag (pure visual postage detail)
    ctx.save();
    ctx.translate(82, 86);
    ctx.fillStyle = '#183b61';
    ctx.fillRect(0, 0, 224, 62);
    ctx.strokeStyle = 'rgba(250, 244, 232, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(6, 6, 212, 50);
    ctx.fillStyle = '#fcf7ed';
    ctx.font = '600 20px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAR AVION', 112, 24);
    ctx.font = '500 12px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText('AIR MAIL', 112, 43);
    ctx.restore();

    // Crisp Kolkata GPO postmark positioned neatly beside the raised postage stamp
    const { dateStr, timeStr } = getFormattedKolkataStamp();
    paintKolkataPostmark(ctx, w - 418, 198, dateStr, timeStr);

    // Clean, ultra-legible recipient address block — ONLY name & email
    const lineX = 412;
    const lineW = w - lineX - 118;
    const rows = [566, 682];

    ctx.strokeStyle = 'rgba(58, 44, 30, 0.28)';
    ctx.lineWidth = 2;
    rows.forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(lineX, y);
      ctx.lineTo(lineX + lineW, y);
      ctx.stroke();
    });

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = '#110e0c';
    ctx.font = '400 112px "Instrument Serif", Georgia, serif';
    ctx.fillText('Ankan Giri', lineX + 2, 546);

    ctx.font = '500 38px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillStyle = '#1d1915';
    ctx.fillText('ankangiri05@gmail.com', lineX + 6, 660);

    if (isDispatched) {
      paintDispatchedStamp(ctx, 290, 628);
    }
  };

  repaint(false);
  const texture = finalizeTexture(canvas, { isColor: true, maxAnisotropy });
  return {
    texture,
    canvas,
    setDispatched(flag) {
      repaint(Boolean(flag));
      texture.needsUpdate = true;
    },
  };
}

/**
 * Vintage perforated aviation postage stamp texture.
 */
export function createStampTexture(maxAnisotropy = 8) {
  const w = 320;
  const h = 380;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fcf6ea';
  ctx.fillRect(0, 0, w, h);

  // Scalloped die-cut perforation notches
  ctx.fillStyle = '#d3c2a4';
  const teeth = 12;
  for (let i = 0; i <= teeth; i += 1) {
    const px = (i / teeth) * w;
    ctx.beginPath();
    ctx.arc(px, 0, 7, 0, Math.PI * 2);
    ctx.arc(px, h, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  const vTeeth = 14;
  for (let i = 0; i <= vTeeth; i += 1) {
    const py = (i / vTeeth) * h;
    ctx.beginPath();
    ctx.arc(0, py, 7, 0, Math.PI * 2);
    ctx.arc(w, py, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const pad = 22;
  const grad = ctx.createLinearGradient(0, pad, 0, h - pad);
  grad.addColorStop(0, '#12263f');
  grad.addColorStop(0.55, '#26476a');
  grad.addColorStop(0.84, '#b86435');
  grad.addColorStop(1, '#842f20');
  ctx.fillStyle = grad;
  ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);

  ctx.strokeStyle = 'rgba(255, 249, 238, 0.88)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(pad + 8, pad + 8, w - pad * 2 - 16, h - pad * 2 - 16);

  // Crisp biplane silhouette
  ctx.save();
  ctx.translate(w * 0.5, h * 0.49);
  ctx.rotate(-0.18);
  ctx.fillStyle = '#fcf5e6';
  ctx.beginPath();
  ctx.moveTo(-82, 5);
  ctx.lineTo(68, -5);
  ctx.lineTo(82, 3);
  ctx.lineTo(68, 12);
  ctx.lineTo(-82, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-26, -28, 68, 9);
  ctx.fillRect(-20, 15, 58, 8);
  ctx.fillRect(-8, -19, 4, 34);
  ctx.fillRect(22, -19, 4, 34);
  ctx.beginPath();
  ctx.moveTo(-82, 5);
  ctx.lineTo(-70, -22);
  ctx.lineTo(-52, 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(252, 245, 230, 0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(86, -24);
  ctx.lineTo(86, 28);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#fff9ee';
  ctx.textAlign = 'center';
  ctx.font = '700 24px "Space Grotesk", sans-serif';
  ctx.fillText('INDIA POST', w * 0.5, 62);
  ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('AIR MAIL · AVIATION', w * 0.5, 86);

  ctx.textAlign = 'left';
  ctx.font = '700 36px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('₹ 25', pad + 18, h - pad - 22);

  ctx.textAlign = 'right';
  ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('CAL · 26', w - pad - 18, h - pad - 26);

  return finalizeTexture(canvas, { isColor: true, maxAnisotropy });
}

/**
 * Clean back-of-envelope folded cotton seam texture (no distorted top flap stripes).
 */
export function createEnvelopeBackTexture(maxAnisotropy = 8) {
  const w = 1536;
  const h = 1020;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rng = makeRng(88412);

  paintCottonPaperBase(ctx, w, h, rng, '#efe4cc', 0.1);
  paintAirmailBorder(ctx, w, h);

  // Subtle folded lower envelope pocket shadow lines meeting cleanly in center
  ctx.strokeStyle = 'rgba(92, 70, 44, 0.34)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(32, h - 32);
  ctx.lineTo(w * 0.5, h * 0.44);
  ctx.lineTo(w - 32, h - 32);
  ctx.stroke();

  const leftGrad = ctx.createLinearGradient(0, 0, w * 0.36, h * 0.65);
  leftGrad.addColorStop(0, 'rgba(84, 62, 36, 0.08)');
  leftGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.5, h * 0.46);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  const rightGrad = ctx.createLinearGradient(w, 0, w * 0.64, h * 0.65);
  rightGrad.addColorStop(0, 'rgba(84, 62, 36, 0.08)');
  rightGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rightGrad;
  ctx.beginPath();
  ctx.moveTo(w, 0);
  ctx.lineTo(w * 0.5, h * 0.46);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(54, 42, 30, 0.72)';
  ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('AG/ STUDIO PRESS  ·  100% COTTON RAG  ·  KOLKATA', w * 0.5, h - 74);

  return finalizeTexture(canvas, { isColor: true, maxAnisotropy });
}

/**
 * Dedicated clean woven cotton exterior texture specifically for the triangular top flap
 * (zero border stripes so ExtrudeGeometry UVs always look spotless and crisp!).
 */
export function createFlapExteriorTexture(maxAnisotropy = 8) {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rng = makeRng(71209);

  paintCottonPaperBase(ctx, w, h, rng, '#f3e8d0', 0.12);

  // Subtle folded diagonal seam tint toward the pointed tip (v = 0 is bottom tip!)
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255, 250, 240, 0.16)');
  g.addColorStop(0.75, 'rgba(138, 112, 78, 0.05)');
  g.addColorStop(1, 'rgba(98, 76, 48, 0.18)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle crisp blind-debossed V-stitch / border accent along top flap edges
  ctx.strokeStyle = 'rgba(104, 80, 52, 0.34)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(22, 8);
  ctx.lineTo(w * 0.5, h - 24);
  ctx.lineTo(w - 22, 8);
  ctx.stroke();

  return finalizeTexture(canvas, { isColor: true, maxAnisotropy });
}

/**
 * Rich deep crimson silk inner envelope lining (visible cleanly behind the open card!).
 */
export function createSilkLiningTexture(maxAnisotropy = 8) {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const g = ctx.createRadialGradient(w * 0.5, h * 0.38, 40, w * 0.5, h * 0.5, w * 0.7);
  g.addColorStop(0, '#6e1d19');
  g.addColorStop(1, '#3f0e0c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(222, 180, 110, 0.16)';
  ctx.lineWidth = 1.4;
  const step = 36;
  for (let x = -h; x < w + h; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + h, h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + h, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  return finalizeTexture(canvas, { isColor: true, maxAnisotropy });
}

export function createPaperBumpTexture(maxAnisotropy = 8) {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rng = makeRng(99104);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 6000; i += 1) {
    const x = rng() * w;
    const y = rng() * h;
    const v = Math.floor(112 + rng() * 34);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 1 + rng() * 3, 1 + rng() * 2);
  }

  const tex = finalizeTexture(canvas, { isColor: false, maxAnisotropy });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Embossed oxblood sealing wax monogram (mapped upright onto a CircleGeometry cap!).
 */
export function createWaxSealTexture(maxAnisotropy = 8) {
  const s = 384;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');

  const g = ctx.createRadialGradient(s * 0.38, s * 0.32, 16, s * 0.5, s * 0.5, s * 0.5);
  g.addColorStop(0, '#ab2b22');
  g.addColorStop(0.55, '#781813');
  g.addColorStop(1, '#430b08');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  ctx.strokeStyle = 'rgba(255, 200, 178, 0.32)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(s * 0.5, s * 0.5, s * 0.36, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(24, 3, 3, 0.52)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(s * 0.5 + 2, s * 0.5 + 2, s * 0.36, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp upright horizontal AG monogram
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 132px "Cormorant Garamond", Georgia, serif';
  ctx.fillStyle = 'rgba(24, 3, 3, 0.58)';
  ctx.fillText('AG', s * 0.5 + 3, s * 0.52 + 3);
  ctx.fillStyle = 'rgba(252, 198, 172, 0.58)';
  ctx.fillText('AG', s * 0.5 - 1, s * 0.52 - 1);

  return finalizeTexture(canvas, { isColor: true, maxAnisotropy });
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i += 1) {
    const next = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * High-contrast 1536×960 dynamic stationery letter card updated LIVE as the user types.
 */
export function createLetterCardTexture(maxAnisotropy = 8) {
  const w = 1536;
  const h = 960;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rng = makeRng(441188);

  const repaint = ({ name = '', email = '', message = '' } = {}) => {
    paintCottonPaperBase(ctx, w, h, rng, '#fbf5e6', 0.06);

    // Classic double rule stationery frame
    ctx.strokeStyle = 'rgba(116, 88, 52, 0.44)';
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, w - 84, h - 84);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(56, 56, w - 112, h - 112);

    // Crisp dark header strip
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '600 22px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillStyle = '#7e1812';
    ctx.fillText('TO ANKAN GIRI', 102, 96);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#1b1713';
    const { dateStr } = getFormattedKolkataStamp();
    ctx.fillText(dateStr, w - 102, 96);

    // Subtle ruled writing lines
    ctx.strokeStyle = 'rgba(72, 54, 34, 0.22)';
    ctx.lineWidth = 2;
    for (let y = 264; y <= 724; y += 76) {
      ctx.beginPath();
      ctx.moveTo(102, y);
      ctx.lineTo(w - 102, y);
      ctx.stroke();
    }

    // Rich, deep fountain-pen blue-black ink — unmistakably readable from any angle
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const hasMsg = message.trim().length > 0;
    ctx.fillStyle = hasMsg ? '#07080d' : '#26201a';
    ctx.strokeStyle = hasMsg ? '#07080d' : '#26201a';
    ctx.lineWidth = hasMsg ? 1.1 : 0.4;
    ctx.font = hasMsg
      ? 'italic 600 56px "Cormorant Garamond", Georgia, serif'
      : 'italic 500 48px "Cormorant Garamond", Georgia, serif';

    const bodyText = hasMsg
      ? message.trim()
      : 'Write a note below and it will appear right here in ink.';

    const paragraphs = bodyText.split(/\n+/);
    let lineIdx = 0;
    for (let p = 0; p < paragraphs.length; p += 1) {
      const wrapped = wrapText(ctx, paragraphs[p], w - 216);
      for (let i = 0; i < wrapped.length; i += 1) {
        if (lineIdx > 5) break;
        const tx = 108;
        const ty = 250 + lineIdx * 76;
        ctx.fillText(wrapped[i], tx, ty);
        if (hasMsg) ctx.strokeText(wrapped[i], tx, ty);
        lineIdx += 1;
      }
      if (lineIdx > 5) break;
    }

    // Crisp pitch-dark sign-off & reply email
    ctx.fillStyle = '#0a0807';
    ctx.strokeStyle = '#0a0807';
    ctx.lineWidth = 0.7;
    ctx.font = '600 48px "Cormorant Garamond", Georgia, serif';
    const sig = name.trim() ? `— ${name.trim()}` : '— Your Name';
    ctx.fillText(sig, 108, 838);
    if (name.trim()) ctx.strokeText(sig, 108, 838);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0f131a';
    ctx.font = '600 26px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(email.trim() || 'your@email.com', w - 108, 834);
  };

  repaint({});
  const texture = finalizeTexture(canvas, { isColor: true, maxAnisotropy });
  return {
    texture,
    update(data) {
      repaint(data);
      texture.needsUpdate = true;
    },
  };
}

/**
 * Realistic multi-plank smoked walnut hardwood desk textures (albedo + bump + roughness)
 * with organic wavy growth rings, wood pores, knots, and beveled plank seams.
 */
export function createDeskWoodTextures(maxAnisotropy = 8) {
  const w = 1024;
  const h = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d');

  const rng = makeRng(20261220);
  const plankCount = 4;
  const plankH = h / plankCount;

  for (let p = 0; p < plankCount; p += 1) {
    const py = p * plankH;
    const baseR = 46 + Math.floor(rng() * 14);
    const baseG = 31 + Math.floor(rng() * 9);
    const baseB = 20 + Math.floor(rng() * 6);
    const knotX = (0.18 + rng() * 0.64) * w;
    const knotY = py + (0.28 + rng() * 0.44) * plankH;

    cCtx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
    cCtx.fillRect(0, py, w, plankH);

    rCtx.fillStyle = 'rgb(165, 165, 165)';
    rCtx.fillRect(0, py, w, plankH);

    bCtx.fillStyle = 'rgb(132, 132, 132)';
    bCtx.fillRect(0, py, w, plankH);

    // Flowing organic hardwood grain curves warped naturally around a wood knot
    for (let i = 0; i < 68; i += 1) {
      const oy = py + (i / 68) * plankH;
      const dark = rng() > 0.35;
      const alpha = 0.08 + rng() * 0.16;
      cCtx.strokeStyle = dark
        ? `rgba(18, 10, 5, ${alpha})`
        : `rgba(104, 72, 44, ${alpha * 0.72})`;
      cCtx.lineWidth = 1.2 + rng() * 2.4;

      rCtx.strokeStyle = dark ? 'rgba(215, 215, 215, 0.32)' : 'rgba(110, 110, 110, 0.28)';
      rCtx.lineWidth = cCtx.lineWidth;

      bCtx.strokeStyle = dark ? 'rgba(84, 84, 84, 0.38)' : 'rgba(176, 176, 176, 0.28)';
      bCtx.lineWidth = cCtx.lineWidth;

      cCtx.beginPath();
      rCtx.beginPath();
      bCtx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const dx = x - knotX;
        const dy = oy - knotY;
        const dist = Math.sqrt(dx * dx * 0.22 + dy * dy);
        const knotWarp = Math.exp(-dist / 58) * (dy >= 0 ? 18 : -18);
        const wave =
          Math.sin(x * 0.008 + p * 1.9 + i * 0.22) * 5.5 +
          Math.cos(x * 0.021 + i * 0.4) * 1.8;
        const y = Math.max(py + 2, Math.min(py + plankH - 2, oy + wave + knotWarp));
        if (x === 0) {
          cCtx.moveTo(x, y);
          rCtx.moveTo(x, y);
          bCtx.moveTo(x, y);
        } else {
          cCtx.lineTo(x, y);
          rCtx.lineTo(x, y);
          bCtx.lineTo(x, y);
        }
      }
      cCtx.stroke();
      rCtx.stroke();
      bCtx.stroke();
    }

    // Subtle darker cathedral knot center
    const kg = cCtx.createRadialGradient(knotX, knotY, 2, knotX, knotY, 34);
    kg.addColorStop(0, 'rgba(14, 7, 3, 0.65)');
    kg.addColorStop(0.5, 'rgba(28, 15, 7, 0.22)');
    kg.addColorStop(1, 'rgba(0,0,0,0)');
    cCtx.fillStyle = kg;
    cCtx.fillRect(knotX - 42, knotY - 42, 84, 84);

    // Fine wood pores
    for (let s = 0; s < 950; s += 1) {
      const px = rng() * w;
      const py2 = py + rng() * plankH;
      const plen = 6 + rng() * 18;
      cCtx.fillStyle = 'rgba(12, 6, 3, 0.16)';
      cCtx.fillRect(px, py2, plen, 1.2);
      bCtx.fillStyle = 'rgba(65, 65, 65, 0.25)';
      bCtx.fillRect(px, py2, plen, 1.2);
    }

    // Beveled dark plank seam groove + slight warm catch-light lip
    cCtx.fillStyle = 'rgba(7, 4, 2, 0.85)';
    cCtx.fillRect(0, py, w, 4);
    cCtx.fillStyle = 'rgba(116, 82, 52, 0.22)';
    cCtx.fillRect(0, py + 4, w, 2);

    bCtx.fillStyle = 'rgb(20, 20, 20)';
    bCtx.fillRect(0, py, w, 5);
    bCtx.fillStyle = 'rgb(185, 185, 185)';
    bCtx.fillRect(0, py + 5, w, 2);
  }

  const colorMap = finalizeTexture(colorCanvas, { isColor: true, maxAnisotropy });
  const roughnessMap = finalizeTexture(roughCanvas, { isColor: false, maxAnisotropy });
  const bumpMap = finalizeTexture(bumpCanvas, { isColor: false, maxAnisotropy });
  [colorMap, roughnessMap, bumpMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
  });

  return { colorMap, roughnessMap, bumpMap };
}

/**
 * Stitched dark espresso-saddle leather writing blotter mat texture (albedo + bump)
 * resting under the envelope, fountain pen, and brass hand stamp.
 */
export function createLeatherBlotterTextures(maxAnisotropy = 8) {
  const w = 1024;
  const h = 640;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d');

  const rng = makeRng(808421);

  // Rich dark racing-espresso leather base with gentle center sheen
  const bg = cCtx.createRadialGradient(w * 0.5, h * 0.45, 60, w * 0.5, h * 0.5, w * 0.65);
  bg.addColorStop(0, '#2a1f19');
  bg.addColorStop(0.65, '#1d1511');
  bg.addColorStop(1, '#120d0a');
  cCtx.fillStyle = bg;
  cCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = 'rgb(120, 120, 120)';
  bCtx.fillRect(0, 0, w, h);

  // Subtle pebbled leather grain
  for (let i = 0; i < 16000; i += 1) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.8 + rng() * 1.9;
    const bright = rng() > 0.5;
    cCtx.fillStyle = bright ? 'rgba(110, 82, 58, 0.08)' : 'rgba(6, 4, 3, 0.16)';
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = bright ? 'rgba(168, 168, 168, 0.35)' : 'rgba(78, 78, 78, 0.35)';
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Fine blind-tooled antique gold border hairline
  cCtx.strokeStyle = 'rgba(196, 152, 82, 0.38)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(32, 32, w - 64, h - 64);

  // Crisp perimeter saddle stitching
  cCtx.strokeStyle = 'rgba(218, 184, 126, 0.42)';
  cCtx.lineWidth = 2;
  cCtx.setLineDash([8, 7]);
  cCtx.strokeRect(20, 20, w - 40, h - 40);
  cCtx.setLineDash([]);

  const colorMap = finalizeTexture(colorCanvas, { isColor: true, maxAnisotropy });
  const bumpMap = finalizeTexture(bumpCanvas, { isColor: false, maxAnisotropy });
  return { colorMap, bumpMap };
}

export function createContactShadowTexture() {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(s * 0.5, s * 0.5, s * 0.08, s * 0.5, s * 0.5, s * 0.5);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
