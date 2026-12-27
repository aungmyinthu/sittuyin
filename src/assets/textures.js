import * as THREE from 'three';

function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x, y, octaves = 4) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * valueNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Restrained 1800s Konbaung-era Burmese Kanote floral/leaf scroll border motifs
function drawKanoteBorder(ctx, size, marginPx, strokeColor, lineWidth) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const outer = marginPx * 0.24;
  const inner = marginPx * 0.80;
  const mid = (outer + inner) * 0.5;

  ctx.globalAlpha = 0.72;
  ctx.strokeRect(outer, outer, size - outer * 2, size - outer * 2);
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = lineWidth * 0.75;
  ctx.strokeRect(inner, inner, size - inner * 2, size - inner * 2);
  ctx.globalAlpha = 0.88;
  ctx.lineWidth = lineWidth;

  const drawEdgeScroll = (length) => {
    const startX = marginPx * 1.05;
    const endX = length - marginPx * 1.05;
    const span = endX - startX;
    const segments = 6;
    const segW = span / segments;
    const amp = (inner - outer) * 0.28;

    ctx.beginPath();
    ctx.moveTo(startX, mid);
    for (let i = 0; i < segments; i++) {
      const x0 = startX + i * segW;
      const x1 = x0 + segW * 0.5;
      const x2 = x0 + segW;
      const dir = i % 2 === 0 ? -1 : 1;
      ctx.bezierCurveTo(x0 + segW * 0.22, mid + dir * amp, x0 + segW * 0.28, mid + dir * amp, x1, mid);
      ctx.bezierCurveTo(x1 + segW * 0.22, mid - dir * amp, x1 + segW * 0.28, mid - dir * amp, x2, mid);
    }
    ctx.stroke();

    for (let i = 0; i < segments; i++) {
      const cx = startX + (i + 0.5) * segW;
      const dir = i % 2 === 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(cx - segW * 0.14, mid);
      ctx.quadraticCurveTo(cx - segW * 0.04, mid + dir * amp * 1.15, cx + segW * 0.09, mid + dir * amp * 0.52);
      ctx.quadraticCurveTo(cx + segW * 0.14, mid + dir * amp * 0.12, cx + segW * 0.04, mid + dir * amp * 0.22);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + segW * 0.06, mid);
      ctx.quadraticCurveTo(cx + segW * 0.18, mid - dir * amp * 0.78, cx + segW * 0.24, mid - dir * amp * 0.32);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, mid + dir * amp * 0.82, lineWidth * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  for (let side = 0; side < 4; side++) {
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate((side * Math.PI) / 2);
    ctx.translate(-size / 2, -size / 2);
    drawEdgeScroll(size);

    const c = mid;
    const r = (inner - outer) * 0.34;
    ctx.beginPath();
    ctx.moveTo(c - r * 0.9, c + r * 0.9);
    ctx.quadraticCurveTo(c - r * 0.65, c - r * 0.65, c + r * 0.9, c - r * 0.9);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(c - r * 0.3, c + r * 0.5);
    ctx.quadraticCurveTo(c - r * 0.95, c - r * 0.15, c - r * 0.15, c - r * 0.85);
    ctx.quadraticCurveTo(c + r * 0.45, c - r * 0.95, c + r * 0.45, c - r * 0.35);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(c, c - r * 0.28);
    ctx.lineTo(c + r * 0.28, c);
    ctx.lineTo(c, c + r * 0.28);
    ctx.lineTo(c - r * 0.28, c);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
  ctx.restore();
}

export function heightToNormalCanvas(heightCanvas, strength = 2.6) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d', { willReadFrequently: true });
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const cx = Math.max(0, Math.min(w - 1, x));
    const cy = Math.max(0, Math.min(h - 1, y));
    return srcData[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t  = sample(x,     y - 1);
      const tr = sample(x + 1, y - 1);
      const l  = sample(x - 1, y);
      const r  = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b  = sample(x,     y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * w + x) * 4;
      dst[idx]     = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

export function generateBoardTextureSet(theme, textureScale = 1.0) {
  const size = Math.max(512, Math.round(1024 * textureScale));
  const marginPx = (0.04 / 0.48) * size;
  const gridPx = size - marginPx * 2;
  const sqPx = gridPx / 8;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext('2d');
  hCtx.fillStyle = 'rgb(138,138,138)';
  hCtx.fillRect(0, 0, size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = 'rgb(142,142,142)';
  rCtx.fillRect(0, 0, size, size);

  const baseRgb = hexToRgb(theme.boardBase);
  const darkRgb = hexToRgb(theme.boardDark);
  const borderRgb = hexToRgb(theme.boardBorder);

  const grad = aCtx.createRadialGradient(size * 0.5, size * 0.48, size * 0.08, size * 0.5, size * 0.5, size * 0.72);
  grad.addColorStop(0, theme.boardBase);
  grad.addColorStop(0.76, theme.boardDark);
  grad.addColorStop(1, theme.boardBorder);
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, size, size);

  const fiberCount = Math.round(size * 0.9);
  for (let i = 0; i < fiberCount; i++) {
    const y = (i / fiberCount) * size;
    const n = hash2(i, 3.17);
    const wave = Math.sin(i * 0.055) * 4.5 + Math.cos(i * 0.017) * 7.0;
    const shade = n > 0.5 ? 1 : -1;
    const r = Math.min(255, Math.max(0, Math.round(lerp(baseRgb.r, darkRgb.r, n) + shade * 10)));
    const g = Math.min(255, Math.max(0, Math.round(lerp(baseRgb.g, darkRgb.g, n) + shade * 7)));
    const b = Math.min(255, Math.max(0, Math.round(lerp(baseRgb.b, darkRgb.b, n) + shade * 5)));
    aCtx.strokeStyle = `rgba(${r},${g},${b},${0.10 + n * 0.14})`;
    aCtx.lineWidth = 0.8 + n * 1.8;
    aCtx.beginPath();
    aCtx.moveTo(0, y);
    aCtx.bezierCurveTo(size * 0.33, y + wave, size * 0.66, y - wave * 0.7, size, y + wave * 0.3);
    aCtx.stroke();

    const hv = Math.round(132 + (n - 0.5) * 18);
    hCtx.strokeStyle = `rgba(${hv},${hv},${hv},0.22)`;
    hCtx.lineWidth = 1.0;
    hCtx.beginPath();
    hCtx.moveTo(0, y);
    hCtx.lineTo(size, y + wave * 0.2);
    hCtx.stroke();
  }

  aCtx.save();
  aCtx.fillStyle = `rgba(${borderRgb.r},${borderRgb.g},${borderRgb.b},0.34)`;
  aCtx.fillRect(0, 0, size, marginPx);
  aCtx.fillRect(0, size - marginPx, size, marginPx);
  aCtx.fillRect(0, marginPx, marginPx, gridPx);
  aCtx.fillRect(size - marginPx, marginPx, marginPx, gridPx);
  aCtx.restore();

  const grooveW = Math.max(2, size * 0.0036);
  const drawGridLines = (ctx, color, width) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (let i = 0; i <= 8; i++) {
      const pos = marginPx + i * sqPx;
      ctx.beginPath();
      ctx.moveTo(pos, marginPx);
      ctx.lineTo(pos, marginPx + gridPx);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(marginPx, pos);
      ctx.lineTo(marginPx + gridPx, pos);
      ctx.stroke();
    }
    ctx.restore();
  };

  drawGridLines(aCtx, 'rgba(18, 9, 4, 0.78)', grooveW * 1.15);
  drawGridLines(hCtx, 'rgb(42, 42, 42)', grooveW * 1.5);
  drawGridLines(rCtx, 'rgb(215, 215, 215)', grooveW * 1.4);

  aCtx.save();
  aCtx.translate(grooveW * 0.4, grooveW * 0.4);
  drawGridLines(aCtx, 'rgba(220, 178, 120, 0.14)', grooveW * 0.5);
  aCtx.restore();

  const drawSitkeDiagonals = (ctx, color, width) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(marginPx + 2, marginPx + 2);
    ctx.lineTo(marginPx + gridPx - 2, marginPx + gridPx - 2);
    ctx.moveTo(marginPx + gridPx - 2, marginPx + 2);
    ctx.lineTo(marginPx + 2, marginPx + gridPx - 2);
    ctx.stroke();

    const cx = size * 0.5;
    const cy = size * 0.5;
    const r = sqPx * 0.16;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  };

  drawSitkeDiagonals(aCtx, 'rgba(20, 10, 4, 0.75)', grooveW * 1.85);
  drawSitkeDiagonals(aCtx, theme.goldInlay, grooveW * 1.05);
  drawSitkeDiagonals(hCtx, 'rgb(190, 190, 190)', grooveW * 1.15);
  drawSitkeDiagonals(rCtx, 'rgb(58, 58, 58)', grooveW * 1.2);

  const kanoteW = Math.max(1.5, size * 0.0024);
  drawKanoteBorder(aCtx, size, marginPx, theme.kanoteColor, kanoteW);
  drawKanoteBorder(hCtx, size, marginPx, 'rgb(74, 74, 74)', kanoteW * 1.35);
  drawKanoteBorder(rCtx, size, marginPx, 'rgb(78, 78, 78)', kanoteW * 1.25);

  aCtx.strokeStyle = theme.goldInlay;
  aCtx.globalAlpha = 0.55;
  aCtx.lineWidth = grooveW * 0.85;
  aCtx.strokeRect(marginPx, marginPx, gridPx, gridPx);
  aCtx.globalAlpha = 1.0;

  const normalCanvas = heightToNormalCanvas(heightCanvas, 2.8);

  const makeTex = (canvas, isColor = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.center.set(0.5, 0.5);
    tex.anisotropy = 8;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: makeTex(albedoCanvas, true),
    normalMap: makeTex(normalCanvas, false),
    bumpMap: makeTex(heightCanvas, false),
    roughnessMap: makeTex(roughCanvas, false),
    dispose() {
      this.map.dispose();
      this.normalMap.dispose();
      this.bumpMap.dispose();
      this.roughnessMap.dispose();
    }
  };
}

// Procedural PBR Texture Packs for Player Shader Presets: Wooden, Metal, Marble, Stone
// Built in neutral grayscale/warm luminance so material.color cleanly tints to ANY player color!
const _shaderPackCache = new Map();

export function getProceduralShaderTextures(shaderType = 'wooden') {
  if (_shaderPackCache.has(shaderType)) {
    return _shaderPackCache.get(shaderType);
  }

  const size = 256;
  const albedoC = document.createElement('canvas');
  const heightC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  albedoC.width = heightC.width = roughC.width = size;
  albedoC.height = heightC.height = roughC.height = size;

  const aCtx = albedoC.getContext('2d');
  const hCtx = heightC.getContext('2d');
  const rCtx = roughC.getContext('2d');

  const aImg = aCtx.createImageData(size, size);
  const hImg = hCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const idx = (y * size + x) * 4;

      let alb = 235;
      let hgt = 128;
      let rgh = 128;

      if (shaderType === 'wooden') {
        // Fine lathe wood grain rings + warm organic streaks
        const n = fbm(u * 4.0, v * 14.0, 4);
        const ring = Math.sin((v * 26.0 + n * 5.2) * Math.PI);
        const grain = 0.5 + 0.5 * ring;
        alb = Math.round(192 + grain * 55 + (n - 0.5) * 22);
        hgt = Math.round(108 + grain * 42 + (n - 0.5) * 20);
        rgh = Math.round(115 + (1 - grain) * 55);
      } else if (shaderType === 'metal') {
        // Anisotropic brushed cast metal + subtle hammered patina micro-variation
        const streak = fbm(u * 3.0, v * 42.0, 3);
        const pit = fbm(u * 16.0, v * 16.0, 3);
        alb = Math.round(218 + (streak - 0.5) * 34 + (pit - 0.5) * 16);
        hgt = Math.round(122 + (streak - 0.5) * 28 + (pit - 0.5) * 18);
        rgh = Math.round(80 + (1 - streak) * 65 + pit * 28);
      } else if (shaderType === 'marble') {
        // Dramatic polished marble veins (bright neutral stone + crisp dark/mineral veins)
        const warp = fbm(u * 4.5, v * 4.5, 4);
        const veinRaw = Math.abs(Math.sin((u * 5.0 + v * 3.5 + warp * 3.6) * Math.PI));
        const vein = Math.pow(veinRaw, 0.28);
        const secondary = Math.pow(Math.abs(Math.sin((u * 9.0 - v * 6.0 + warp * 5.2) * Math.PI)), 0.18);
        const mix = Math.min(1, vein * 0.72 + secondary * 0.28);
        alb = Math.round(128 + mix * 124);
        hgt = Math.round(118 + mix * 24);
        rgh = Math.round(60 + (1 - mix) * 90);
      } else {
        // Carved Stone (porous Bagan sandstone / basalt speckles & chiseled pits)
        const coarse = fbm(u * 10.0, v * 10.0, 4);
        const fine = fbm(u * 32.0, v * 32.0, 3);
        const speck = hash2(x, y);
        const combined = coarse * 0.55 + fine * 0.35 + speck * 0.10;
        alb = Math.round(158 + combined * 86);
        hgt = Math.round(52 + combined * 165);
        rgh = Math.round(175 + (1 - combined) * 70);
      }

      alb = Math.max(0, Math.min(255, alb));
      hgt = Math.max(0, Math.min(255, hgt));
      rgh = Math.max(0, Math.min(255, rgh));

      aImg.data[idx] = aImg.data[idx + 1] = aImg.data[idx + 2] = alb;
      aImg.data[idx + 3] = 255;

      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hgt;
      hImg.data[idx + 3] = 255;

      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rgh;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  hCtx.putImageData(hImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normalStrength = shaderType === 'stone' ? 3.2 : shaderType === 'wooden' ? 1.8 : 1.1;
  const normalC = heightToNormalCanvas(heightC, normalStrength);

  const wrapTex = (canvas, isColor = false) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.center.set(0.5, 0.5);
    t.anisotropy = 4;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };

  const pack = {
    map: wrapTex(albedoC, true),
    normalMap: wrapTex(normalC, false),
    bumpMap: wrapTex(heightC, false),
    roughnessMap: wrapTex(roughC, false)
  };
  _shaderPackCache.set(shaderType, pack);
  return pack;
}

// Helper: safely ensure UVs and uv1 (required by Three.js aoMap) on any BufferGeometry (including Interleaved/Quantized GLBs)
export function ensureCleanUVs(geometry, isCustomGlb = false) {
  if (!geometry || !geometry.attributes?.position) return geometry;
  const pos = geometry.attributes.position;
  let uv = geometry.attributes.uv;

  if (!uv) {
    const arr = new Float32Array(pos.count * 2);
    geometry.computeBoundingBox();
    const bb = geometry.boundingBox;
    const dx = Math.max(1e-4, bb.max.x - bb.min.x);
    const dz = Math.max(1e-4, bb.max.z - bb.min.z);
    const dy = Math.max(1e-4, bb.max.y - bb.min.y);
    const flatXZ = dy < Math.min(dx, dz) * 0.4;
    for (let i = 0; i < pos.count; i++) {
      if (flatXZ) {
        arr[i * 2] = (pos.getX(i) - bb.min.x) / dx;
        arr[i * 2 + 1] = (pos.getZ(i) - bb.min.z) / dz;
      } else {
        const ang = Math.atan2(pos.getZ(i), pos.getX(i));
        arr[i * 2] = (ang / (Math.PI * 2)) + 0.5;
        arr[i * 2 + 1] = (pos.getY(i) - bb.min.y) / dy;
      }
    }
    uv = new THREE.BufferAttribute(arr, 2);
    geometry.setAttribute('uv', uv);
  } else if (!isCustomGlb && !uv.isInterleavedBufferAttribute && !uv.normalized) {
    // Normalize tiny meter-scale UVs on procedural ExtrudeGeometry into [0..1]
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const spanU = maxU - minU;
    const spanV = maxV - minV;
    if (spanU > 1e-6 && spanV > 1e-6 && (spanU < 0.25 || spanV < 0.25)) {
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (uv.getX(i) - minU) / spanU, (uv.getY(i) - minV) / spanV);
      }
      uv.needsUpdate = true;
    }
  }

  // Safely copy uv -> uv1 using a fresh Float32Array (never fails on InterleavedBufferAttribute)
  if (!geometry.attributes.uv1 && uv) {
    const uv1Arr = new Float32Array(uv.count * 2);
    for (let i = 0; i < uv.count; i++) {
      uv1Arr[i * 2] = uv.getX(i);
      uv1Arr[i * 2 + 1] = uv.getY(i);
    }
    geometry.setAttribute('uv1', new THREE.BufferAttribute(uv1Arr, 2));
  }
  return geometry;
}

// Shared PBR + UV applier (fixes texture loading, UV repeat/offset/rotation/wrap, and GLB material override)
export function applyPbrAndUvToMaterial(material, pbr, useClearcoat = true) {
  if (!material || !pbr) return;

  // Color + tint intensity blending (1.0 = full color, 0.0 = pure white untinted texture)
  const baseCol = new THREE.Color(pbr.color || '#ffffff');
  const white = new THREE.Color('#ffffff');
  const tint = pbr.tintIntensity ?? 1.0;
  material.color.copy(white).lerp(baseCol, tint);

  material.roughness = pbr.roughness ?? 0.5;
  material.metalness = pbr.metalness ?? 0.05;
  if (material.normalScale) {
    const ns = pbr.normalScale ?? 0.8;
    material.normalScale.set(ns, ns);
  }
  material.bumpScale = pbr.bumpScale ?? 0.0015;
  material.aoMapIntensity = pbr.aoIntensity ?? 1.0;
  if ('clearcoat' in material) {
    material.clearcoat = useClearcoat ? (pbr.clearcoat ?? 0) : 0;
    material.clearcoatRoughness = pbr.clearcoatRoughness ?? 0.2;
  }
  if (material.emissive) {
    material.emissive.set(pbr.emissive || '#000000');
    material.emissiveIntensity = pbr.emissiveIntensity ?? 0;
  }

  const wrapMode =
    pbr.uvWrap === 'mirror'
      ? THREE.MirroredRepeatWrapping
      : pbr.uvWrap === 'clamp'
      ? THREE.ClampToEdgeWrapping
      : THREE.RepeatWrapping;

  const repU = pbr.uvTileU || 1;
  const repV = pbr.uvTileV || 1;
  const offX = pbr.uvOffsetX || 0;
  const offY = pbr.uvOffsetY || 0;
  const rotRad = THREE.MathUtils.degToRad(pbr.uvRotationDeg || 0);

  const slots = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'aoMap'];
  slots.forEach((slot) => {
    const tex = material[slot];
    if (!tex) return;
    tex.wrapS = wrapMode;
    tex.wrapT = wrapMode;
    tex.center.set(0.5, 0.5);
    tex.repeat.set(repU, repV);
    tex.offset.set(offX, offY);
    tex.rotation = rotRad;
    tex.needsUpdate = true;
  });

  material.needsUpdate = true;
}
