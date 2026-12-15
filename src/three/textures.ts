import * as THREE from 'three';
import { TeamConfig } from '../types/game';

/**
 * Generates high-resolution procedural stadium grass pitch albedo texture
 * with alternating mowed bands, subtle cross-cut sheen, organic turf blade grain,
 * natural box wear, and crisp regulation chalk markings.
 */
export function createPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 2048;
  const height = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Rich stadium perimeter apron turf
  ctx.fillStyle = '#155026';
  ctx.fillRect(0, 0, width, height);

  const padX = 160;
  const padY = 140;
  const fieldW = width - padX * 2;
  const fieldH = height - padY * 2;

  // 20 alternating horizontal mowed broadcast grass bands
  const bands = 20;
  const bandH = fieldH / bands;
  for (let i = 0; i < bands; i++) {
    const grad = ctx.createLinearGradient(0, padY + i * bandH, 0, padY + (i + 1) * bandH);
    if (i % 2 === 0) {
      grad.addColorStop(0, '#2a8f46');
      grad.addColorStop(0.5, '#258440');
      grad.addColorStop(1, '#227a3b');
    } else {
      grad.addColorStop(0, '#1c6b34');
      grad.addColorStop(0.5, '#19612f');
      grad.addColorStop(1, '#1b6732');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(padX, padY + i * bandH, fieldW, bandH + 1);
  }

  // Subtle cross-mow vertical stadium sheen stripes
  ctx.globalAlpha = 0.085;
  const vBands = 14;
  const vBandW = fieldW / vBands;
  for (let i = 0; i < vBands; i += 2) {
    ctx.fillStyle = '#dcfce7';
    ctx.fillRect(padX + i * vBandW, padY, vBandW, fieldH);
  }
  ctx.globalAlpha = 1;

  // Natural penalty-box & center-circle turf wear
  const drawWear = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(rx, ry));
    grad.addColorStop(0, `rgba(124, 104, 54, ${alpha})`);
    grad.addColorStop(0.55, `rgba(68, 102, 44, ${alpha * 0.45})`);
    grad.addColorStop(1, 'rgba(30, 95, 45, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const midY = padY + fieldH / 2;
  const midX = padX + fieldW / 2;
  drawWear(midX, padY + fieldH * 0.032, 136, 58, 0.25);
  drawWear(midX, padY + fieldH * 0.968, 136, 58, 0.25);
  drawWear(midX, midY, 58, 58, 0.14);

  // Fine directional grass blade micro-fibers (subtle multi-tone organic detail)
  for (let i = 0; i < 42000; i++) {
    const gx = Math.random() * width;
    const gy = Math.random() * height;
    ctx.fillStyle =
      Math.random() > 0.48
        ? 'rgba(187, 247, 208, 0.048)'
        : 'rgba(4, 22, 10, 0.065)';
    ctx.fillRect(gx, gy, 2, 3.5);
  }

  // Crisp regulation chalk markings with natural chalk softness
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.95)';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.95)';
  ctx.lineWidth = 8.5;
  ctx.lineJoin = 'miter';

  // Touchlines & Goal lines
  ctx.strokeRect(padX, padY, fieldW, fieldH);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(padX, midY);
  ctx.lineTo(padX + fieldW, midY);
  ctx.stroke();

  // Center circle & spot
  const centerR = fieldW * 0.145;
  ctx.beginPath();
  ctx.arc(midX, midY, centerR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(midX, midY, 10, 0, Math.PI * 2);
  ctx.fill();

  // Penalty areas & 6-yard boxes
  const penW = fieldW * 0.58;
  const penH = fieldH * 0.16;
  const sixW = fieldW * 0.27;
  const sixH = fieldH * 0.055;
  const penSpotOffset = fieldH * 0.11;

  // Top goal (-Z)
  ctx.strokeRect(midX - penW / 2, padY, penW, penH);
  ctx.strokeRect(midX - sixW / 2, padY, sixW, sixH);
  ctx.beginPath();
  ctx.arc(midX, padY + penSpotOffset, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(midX, padY + penSpotOffset, centerR * 0.9, 0.21 * Math.PI, 0.79 * Math.PI);
  ctx.stroke();

  // Bottom goal (+Z)
  ctx.strokeRect(midX - penW / 2, padY + fieldH - penH, penW, penH);
  ctx.strokeRect(midX - sixW / 2, padY + fieldH - sixH, sixW, sixH);
  ctx.beginPath();
  ctx.arc(midX, padY + fieldH - penSpotOffset, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(midX, padY + fieldH - penSpotOffset, centerR * 0.9, 1.21 * Math.PI, 1.79 * Math.PI);
  ctx.stroke();

  // Corner arcs
  const cornerR = 26;
  const corners: [number, number, number, number][] = [
    [padX, padY, 0, Math.PI / 2],
    [padX + fieldW, padY, Math.PI / 2, Math.PI],
    [padX + fieldW, padY + fieldH, Math.PI, Math.PI * 1.5],
    [padX, padY + fieldH, Math.PI * 1.5, Math.PI * 2],
  ];
  corners.forEach(([cx, cy, a0, a1]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, cornerR, a0, a1);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates procedural normal map for the mowed grass pitch so directional floodlights
 * and sunlight create lifelike grass-grain specular sheen & alternating mower-direction shimmer.
 */
export function createPitchNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const padY = 70;
  const fieldH = size - padY * 2;
  const bandH = fieldH / 20;

  for (let y = 0; y < size; y++) {
    const bandIdx = Math.floor((y - padY) / bandH);
    const mowerTiltY = bandIdx >= 0 && bandIdx < 20 ? (bandIdx % 2 === 0 ? 10 : -10) : 0;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      // Fast deterministic turf micro-noise
      const h = Math.sin(x * 1.37 + y * 2.13) * Math.cos(x * 0.71 - y * 1.91);
      const bladeX = Math.round(128 + h * 26);
      const bladeY = Math.round(128 + mowerTiltY + (Math.cos(x * 2.1 + y * 0.9) * 18));
      data[idx] = Math.max(0, Math.min(255, bladeX));
      data[idx + 1] = Math.max(0, Math.min(255, bladeY));
      data[idx + 2] = 242;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates seamless fabric wrinkle & athletic micro-weave normal map for player jerseys and shorts.
 */
export function createFabricNormalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      // Diagonal athletic shirt creases around ribs & waist + crisp textile weave
      const fold =
        Math.sin(u * 2 + v * 3) * 14 +
        Math.sin(u * 4 - v * 2) * 8 +
        Math.sin(y * 0.65) * 4;
      const weave = ((x ^ y) & 1) === 0 ? 6 : -6;
      data[idx] = Math.max(0, Math.min(255, 128 + fold + weave));
      data[idx + 1] = Math.max(0, Math.min(255, 128 + Math.cos(u * 3 + v * 4) * 14));
      data[idx + 2] = 246;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates modern thermal-bonded football panel texture + subtle seam shading
 */
export function createFootballTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, size, size);

  // Micro-dimpled polyurethane cover
  for (let i = 0; i < 4500; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }

  const drawPolygon = (
    cx: number,
    cy: number,
    r: number,
    sides: number,
    fill: string,
    stroke: string,
    lw = 4
  ) => {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  };

  const cols = 6;
  const rows = 4;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const cx = (c / cols) * size + (r % 2 === 0 ? 0 : size / (cols * 2));
      const cy = (r / rows) * size;
      drawPolygon(cx, cy, 48, 6, 'rgba(14, 165, 233, 0.14)', '#94a3b8', 3.5);
      drawPolygon(cx, cy, 30, 5, '#0f172a', '#e2e8f0', 3.5);
      drawPolygon(cx, cy, 20, 5, '#1e293b', 'rgba(16, 185, 129, 0.7)', 1.5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates authentic team jersey texture with fabric weave, collar/hem stitching,
 * geometric club crest, chest sponsor wordmark, and realistic drape shading.
 */
export function createJerseyTexture(team: TeamConfig, number = ''): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = team.primaryColor;
  ctx.fillRect(0, 0, size, size);

  if (team.kitPattern === 'vertical-stripes') {
    const stripeCount = 8;
    const stripeW = size / stripeCount;
    ctx.fillStyle = team.secondaryColor;
    for (let i = 0; i < stripeCount; i += 2) {
      ctx.fillRect(i * stripeW, 0, stripeW, size);
    }
  } else if (team.kitPattern === 'sleeves') {
    ctx.fillStyle = team.secondaryColor;
    ctx.fillRect(0, 0, size, 40);
    ctx.fillStyle = team.accentColor;
    ctx.fillRect(0, 40, size, 10);
  } else {
    ctx.fillStyle = team.secondaryColor;
    ctx.fillRect(0, 0, size, 32);
    ctx.fillRect(0, size - 24, size, 24);
    ctx.fillStyle = team.accentColor;
    ctx.fillRect(size * 0.23, 0, 10, size);
    ctx.fillRect(size * 0.75, 0, 10, size);
  }

  // Natural athletic fabric weave & subtle chest/rib contour shading
  ctx.fillStyle = 'rgba(0,0,0,0.045)';
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 1);
  }
  const chestShadow = ctx.createLinearGradient(0, size * 0.35, 0, size * 0.92);
  chestShadow.addColorStop(0, 'rgba(0,0,0,0)');
  chestShadow.addColorStop(0.55, 'rgba(0,0,0,0.08)');
  chestShadow.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = chestShadow;
  ctx.fillRect(0, 0, size, size);

  // Subtle folded seam highlights
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(size * 0.14, size * 0.56);
  ctx.quadraticCurveTo(size * 0.24, size * 0.63, size * 0.36, size * 0.58);
  ctx.moveTo(size * 0.62, size * 0.6);
  ctx.quadraticCurveTo(size * 0.75, size * 0.68, size * 0.88, size * 0.6);
  ctx.stroke();

  const textCol = team.id === 'real-madrid' ? '#0f172a' : '#ffffff';

  // Left Chest Club Crest Shield (u ~ 0.18..0.22 on front of cylinder)
  const crestX = size * 0.18;
  const crestY = size * 0.26;
  ctx.save();
  ctx.fillStyle = team.secondaryColor;
  ctx.strokeStyle = team.accentColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(crestX - 15, crestY - 14);
  ctx.lineTo(crestX + 15, crestY - 14);
  ctx.lineTo(crestX + 14, crestY + 6);
  ctx.lineTo(crestX, crestY + 18);
  ctx.lineTo(crestX - 14, crestY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Front Sponsor / Club Emblem (centered on front chest u = 0.25)
  ctx.fillStyle = textCol;
  ctx.font = '800 36px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(team.shortName, size * 0.25, size * 0.44);
  ctx.font = '700 15px "Barlow Condensed", sans-serif';
  ctx.globalAlpha = 0.82;
  ctx.fillText('NX SPORTS PRO', size * 0.25, size * 0.495);
  ctx.globalAlpha = 1;

  if (number) {
    ctx.fillStyle = textCol;
    ctx.font = '800 124px "Barlow Condensed", sans-serif';
    ctx.fillText(number, size * 0.75, size * 0.54);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates crisp transparent back kit print (surname + large squad number)
 * fitted cleanly on each player's upper back so teammates look distinct & broadcast-authentic.
 */
export function createBackPlateTexture(
  surname: string,
  number: string,
  textColor: string,
  outlineColor: string
): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  const cleanName = surname.trim().split(' ').pop()?.toUpperCase().slice(0, 11) || 'PLAYER';
  const cleanNum = number.trim().slice(0, 2) || '10';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Player Surname across shoulders
  ctx.font = '800 38px "Barlow Condensed", sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = outlineColor;
  ctx.strokeText(cleanName, w / 2, 46);
  ctx.fillStyle = textColor;
  ctx.fillText(cleanName, w / 2, 46);

  // Large Squad Number
  ctx.font = '800 148px "Barlow Condensed", sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = outlineColor;
  ctx.strokeText(cleanNum, w / 2, 152);
  ctx.fillStyle = textColor;
  ctx.fillText(cleanNum, w / 2, 152);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates realistic multi-segment stadium perimeter LED hoardings
 */
export function createLedBoardTexture(accentColor: string, maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, width, 0);
  grad.addColorStop(0, '#071330');
  grad.addColorStop(0.5, '#0b1e48');
  grad.addColorStop(1, '#071330');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, width, 7);
  ctx.fillRect(0, height - 7, width, 7);

  ctx.font = '800 54px "Barlow Condensed", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('THE PITCH IS OURS', 34, height / 2);

  ctx.fillStyle = '#38bdf8';
  ctx.fillText('NX SPORTS', 455, height / 2);

  ctx.fillStyle = '#fde047';
  ctx.fillText('PRO STADIUM', 725, height / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft radial grounding shadow texture under boots and match ball
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates high-detail natural athlete face texture aligned at UV u=0.5
 * with anatomical cheekbone gradients, detailed irises, eyelids, nose bridge shading,
 * lips, and optional sculpted jawline beard/stubble.
 */
export function createPlayerFaceTexture(
  skinHex: number,
  hairHex: number,
  hasBeard: boolean
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const baseColor = new THREE.Color(skinHex);
  const darker = baseColor.clone().multiplyScalar(0.72);
  const shadowSkin = baseColor.clone().multiplyScalar(0.84);
  const blush = baseColor.clone().lerp(new THREE.Color('#dc7264'), 0.24);
  const browHighlight = baseColor.clone().lerp(new THREE.Color('#ffffff'), 0.14);

  ctx.fillStyle = `#${baseColor.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.52;

  // Forehead highlight & cheekbone contours
  const foreGrad = ctx.createRadialGradient(cx, cy - 30, 4, cx, cy - 30, 46);
  foreGrad.addColorStop(0, `#${browHighlight.getHexString()}`);
  foreGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = foreGrad;
  ctx.fillRect(0, 0, size, size);

  const cheekGrad = ctx.createRadialGradient(cx, cy + 10, 10, cx, cy + 10, 66);
  cheekGrad.addColorStop(
    0,
    `rgba(${Math.round(blush.r * 255)}, ${Math.round(blush.g * 255)}, ${Math.round(blush.b * 255)}, 0.34)`
  );
  cheekGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cheekGrad;
  ctx.fillRect(0, 0, size, size);

  // Temple & under-jaw depth shading
  ctx.fillStyle = `rgba(${Math.round(shadowSkin.r * 255)}, ${Math.round(shadowSkin.g * 255)}, ${Math.round(shadowSkin.b * 255)}, 0.36)`;
  ctx.fillRect(0, cy + 36, size, size);

  // Subtle beard / stubble around jawline & chin
  if (hasBeard) {
    const hCol = new THREE.Color(hairHex);
    ctx.fillStyle = `rgba(${Math.round(hCol.r * 255)}, ${Math.round(hCol.g * 255)}, ${Math.round(hCol.b * 255)}, 0.34)`;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 34, 38, 28, 0, 0, Math.PI);
    ctx.fill();
  }

  // Natural hairline taper across top of forehead
  const hairColStr = `#${new THREE.Color(hairHex).getHexString()}`;
  ctx.fillStyle = hairColStr;
  ctx.fillRect(0, 0, size, size * 0.22);

  // Sculpted eyebrows
  ctx.strokeStyle = hairColStr;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 28, cy - 16);
  ctx.quadraticCurveTo(cx - 18, cy - 22, cx - 8, cy - 15);
  ctx.moveTo(cx + 8, cy - 15);
  ctx.quadraticCurveTo(cx + 18, cy - 22, cx + 28, cy - 16);
  ctx.stroke();

  // Expressive Eyes (upper lid crease + sclera + colored iris + pupil + glint)
  [-18, 18].forEach((ox) => {
    ctx.strokeStyle = `#${darker.getHexString()}`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx + ox, cy - 5, 9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy - 5, 7.6, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3b2818';
    ctx.beginPath();
    ctx.arc(cx + ox, cy - 5, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(cx + ox, cy - 5, 2.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + ox - 1.3, cy - 6.3, 1.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Nose bridge highlight & nostril shadow
  ctx.strokeStyle = `#${darker.getHexString()}`;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - 2, cy - 6);
  ctx.lineTo(cx - 4, cy + 12);
  ctx.lineTo(cx + 4, cy + 13);
  ctx.stroke();

  // Contoured lips
  ctx.strokeStyle = '#7c3f38';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy + 27);
  ctx.quadraticCurveTo(cx, cy + 30, cx + 12, cy + 27);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Official Referee Kit texture (volt-green / black pro match official shirt with pockets & FIFA badge)
 */
export function createRefereeJerseyTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // High-vis referee neon volt + black athletic collar/cuffs
  ctx.fillStyle = '#a3e635';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, size, 24);
  ctx.fillRect(size * 0.22, 0, 10, size);
  ctx.fillRect(size * 0.76, 0, 10, size);

  // Zip placket
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(size * 0.246, 22, 5, 42);

  // Two breast card pockets
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.5;
  ctx.fillRect(size * 0.14, size * 0.34, 24, 30);
  ctx.strokeRect(size * 0.14, size * 0.34, 24, 30);
  ctx.fillRect(size * 0.28, size * 0.34, 24, 30);
  ctx.strokeRect(size * 0.28, size * 0.34, 24, 30);

  // Official referee crest
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(size * 0.19, size * 0.24, 8.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
