import * as THREE from 'three';

const dhakaClothTextures = new Map();
let clothRoughnessTexture = null;

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')];
}

function makeDataTexture(canvas, repeatX = 1, repeatY = 1, srgb = false) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Procedural soft radial Gaussian smoke sprite fading smoothly from a soft center to transparent edges.
 * Completely eliminates opaque/bubble-like spherical coil smoke and steam artifacts.
 */
export function createSoftSmokeTexture() {
  const size = 256;
  const [c, ctx] = createCanvas(size, size);
  ctx.clearRect(0, 0, size, size);

  const half = size * 0.5;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const sigma = 0.34;
  const twoSigmaSq = 2 * sigma * sigma;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x - half) / half;
      const ny = (y - half) / half;
      const rSq = nx * nx + ny * ny;
      const gauss = Math.exp(-rSq / twoSigmaSq);
      const radialDistance = Math.sqrt(rSq);
      const edgeFade = 1 - THREE.MathUtils.smoothstep(radialDistance, 0.68, 1.0);
      const alpha = Math.max(0, Math.min(1, gauss * edgeFade * 0.34));
      const idx = (y * size + x) * 4;
      d[idx] = 232;
      d[idx + 1] = 234;
      d[idx + 2] = 228;
      d[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1024x1024 Weathered concrete rooftop slabs with organic damp moss & rainwater sheen (no bright circles).
 */
export function createConcretePBR(repeatX = 6, repeatY = 5) {
  const size = 1024;
  const rng = createRng(4021);
  const [diffC, diff] = createCanvas(size, size);
  const [bumpC, bump] = createCanvas(size, size);
  const [roughC, rough] = createCanvas(size, size);

  diff.fillStyle = '#6c665b';
  diff.fillRect(0, 0, size, size);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);
  rough.fillStyle = '#c4c4c4'; // ~0.77 concrete roughness
  rough.fillRect(0, 0, size, size);

  for (let i = 0; i < 18000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = Math.floor(76 + rng() * 54);
    diff.fillStyle = `rgba(${v + 4},${v},${v - 6},${0.08 + rng() * 0.2})`;
    diff.fillRect(x, y, 1 + rng() * 5, 1 + rng() * 5);
    const b = Math.floor(105 + rng() * 50);
    bump.fillStyle = `rgba(${b},${b},${b},0.28)`;
    bump.fillRect(x, y, 2 + rng() * 2, 2 + rng() * 2);
  }

  // Concrete expansion seams
  const step = 256;
  diff.strokeStyle = 'rgba(32,29,24,0.52)';
  diff.lineWidth = 4;
  bump.strokeStyle = '#303030';
  bump.lineWidth = 5;
  rough.strokeStyle = '#dedede';
  rough.lineWidth = 5;

  for (let i = 0; i <= size; i += step) {
    for (const ctx of [diff, bump, rough]) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  }

  // Subtle organic damp patches (non-circular, matte moss + mild sheen ~0.35 roughness)
  for (let i = 0; i < 14; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rx = 45 + rng() * 90;
    const ry = 18 + rng() * 40;
    const ang = rng() * Math.PI;
    const g = diff.createLinearGradient(x - rx, y, x + rx, y);
    g.addColorStop(0, 'rgba(34,38,28,0)');
    g.addColorStop(0.5, 'rgba(34,38,28,0.28)');
    g.addColorStop(1, 'rgba(34,38,28,0)');
    diff.save();
    diff.translate(x, y);
    diff.rotate(ang);
    diff.fillStyle = g;
    diff.fillRect(-rx, -ry, rx * 2, ry * 2);
    diff.restore();
  }

  return {
    map: makeDataTexture(diffC, repeatX, repeatY, true),
    bumpMap: makeDataTexture(bumpC, repeatX, repeatY, false),
    roughnessMap: makeDataTexture(roughC, repeatX, repeatY, false)
  };
}

/**
 * 1024x1024 Charcoal-Grey Granite-Aggregate Dhaka Tarmac (0x2b2e33, ~0.82 matte roughness).
 * Eliminates glare stripes and white road spots via fine stone aggregate & hairline tar cracks.
 */
export function createDhakaAsphaltPBR(repeatX = 10, repeatY = 10) {
  const size = 1024;
  const rng = createRng(6211);
  const [diffC, diff] = createCanvas(size, size);
  const [bumpC, bump] = createCanvas(size, size);
  const [roughC, rough] = createCanvas(size, size);

  diff.fillStyle = '#2b2e33';
  diff.fillRect(0, 0, size, size);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);
  rough.fillStyle = '#d1d1d1'; // ~0.82 matte asphalt roughness
  rough.fillRect(0, 0, size, size);

  // Fine granite & mineral tarmac gravel aggregate
  for (let i = 0; i < 48000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = Math.floor(26 + rng() * 44);
    diff.fillStyle = `rgba(${v},${v + 2},${v + 5},${0.25 + rng() * 0.42})`;
    diff.fillRect(x, y, 1 + rng() * 2.2, 1 + rng() * 2.2);

    const b = Math.floor(88 + rng() * 82);
    bump.fillStyle = `rgba(${b},${b},${b},0.42)`;
    bump.fillRect(x, y, 1.8, 1.8);

    const rv = Math.floor(190 + rng() * 42);
    rough.fillStyle = `rgba(${rv},${rv},${rv},0.45)`;
    rough.fillRect(x, y, 2, 2);
  }

  // Subtle irregular hairline tar cracks & patches (no bright stripes!)
  diff.strokeStyle = 'rgba(18,20,23,0.68)';
  bump.strokeStyle = 'rgba(42,42,42,0.85)';
  rough.strokeStyle = 'rgba(175,175,175,0.6)';
  for (let k = 0; k < 9; k++) {
    let cx = rng() * size;
    let cy = rng() * size;
    let ang = rng() * Math.PI * 2;
    for (const ctx of [diff, bump, rough]) {
      ctx.beginPath();
      ctx.lineWidth = ctx === bump ? 2.5 : 1.6;
      ctx.moveTo(cx, cy);
    }
    for (let seg = 0; seg < 10; seg++) {
      ang += (rng() - 0.5) * 0.85;
      cx += Math.cos(ang) * (18 + rng() * 26);
      cy += Math.sin(ang) * (18 + rng() * 26);
      diff.lineTo(cx, cy);
      bump.lineTo(cx, cy);
      rough.lineTo(cx, cy);
    }
    diff.stroke();
    bump.stroke();
    rough.stroke();
  }

  // Subtle oil/dust tire-wear variation without glossy blowout
  for (let i = 0; i < 12; i++) {
    const px = rng() * size;
    const py = rng() * size;
    const rx = 50 + rng() * 110;
    const ry = 28 + rng() * 65;
    const g = diff.createRadialGradient(px, py, 4, px, py, rx);
    g.addColorStop(0, 'rgba(20,22,25,0.28)');
    g.addColorStop(1, 'rgba(20,22,25,0)');
    diff.fillStyle = g;
    diff.beginPath();
    diff.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    diff.fill();
  }

  return {
    map: makeDataTexture(diffC, repeatX, repeatY, true),
    bumpMap: makeDataTexture(bumpC, repeatX, repeatY, false),
    roughnessMap: makeDataTexture(roughC, repeatX, repeatY, false)
  };
}

export const createDhakaRoadPBR = createDhakaAsphaltPBR;

export function createHumanSkinPBR() {
  const size = 512;
  const rng = createRng(5521);
  const [diffC, diff] = createCanvas(size, size);
  const [bumpC, bump] = createCanvas(size, size);
  const [roughC, rough] = createCanvas(size, size);

  diff.fillStyle = '#ffffff';
  diff.fillRect(0, 0, size, size);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);
  rough.fillStyle = '#d4d4d4';
  rough.fillRect(0, 0, size, size);

  for (let i = 0; i < 9000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const tone = rng() > 0.5 ? 218 : 238;
    diff.fillStyle = `rgba(${tone},${tone},${tone},0.1)`;
    diff.fillRect(x, y, 1, 1);
    const pore = Math.floor(98 + rng() * 62);
    bump.fillStyle = `rgb(${pore},${pore},${pore})`;
    bump.fillRect(x, y, 1, 1);
    const roughness = Math.floor(190 + rng() * 55);
    rough.fillStyle = `rgb(${roughness},${roughness},${roughness})`;
    rough.fillRect(x, y, 2, 2);
  }

  for (let i = 0; i < 80; i++) {
    const x = rng() * size;
    const y = rng() * size;
    diff.fillStyle = `rgba(150,92,68,${0.04 + rng() * 0.08})`;
    diff.beginPath();
    diff.ellipse(x, y, 1.2 + rng() * 1.8, 1.2 + rng() * 1.8, 0, 0, Math.PI * 2);
    diff.fill();
  }

  return {
    map: makeDataTexture(diffC, 1, 1, true),
    bumpMap: makeDataTexture(bumpC, 1, 1, false),
    roughnessMap: makeDataTexture(roughC, 1, 1, false)
  };
}

/**
 * 1024x1024 Herringbone & Running-Bond Dhaka Park Brick Walkway PBR (Image 2 reference).
 */
export function createWalkwayBrickPBR(repeatX = 5, repeatY = 2) {
  const size = 1024;
  const rng = createRng(3319);
  const [diffC, diff] = createCanvas(size, size);
  const [bumpC, bump] = createCanvas(size, size);
  const [roughC, rough] = createCanvas(size, size);

  diff.fillStyle = '#3b2820';
  diff.fillRect(0, 0, size, size);
  bump.fillStyle = '#383838';
  bump.fillRect(0, 0, size, size);
  rough.fillStyle = '#929292'; // slightly damp evening park brick sheen
  rough.fillRect(0, 0, size, size);

  const brickTones = ['#8f4328', '#9f4e2e', '#7d3922', '#a85936', '#72321e'];
  const rows = 16;
  const cols = 8;
  const bh = size / rows;
  const bw = size / cols;
  const mortar = 5;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + off + mortar * 0.5;
      const y = r * bh + mortar * 0.5;
      const w = bw - mortar;
      const h = bh - mortar;
      diff.fillStyle = brickTones[Math.floor(rng() * brickTones.length)];
      diff.fillRect(x, y, w, h);

      for (let s = 0; s < 18; s++) {
        diff.fillStyle = rng() > 0.5 ? 'rgba(20,10,5,0.18)' : 'rgba(220,150,95,0.1)';
        diff.fillRect(x + rng() * w, y + rng() * h, 3 + rng() * 10, 2 + rng() * 4);
      }

      const bVal = Math.floor(175 + rng() * 45);
      bump.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bump.fillRect(x, y, w, h);

      const rVal = Math.floor(72 + rng() * 68);
      rough.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rough.fillRect(x, y, w, h);
    }
  }

  return {
    map: makeDataTexture(diffC, repeatX, repeatY, true),
    bumpMap: makeDataTexture(bumpC, repeatX, repeatY, false),
    roughnessMap: makeDataTexture(roughC, repeatX, repeatY, false)
  };
}

export function createGrassPBR(repeatX = 12, repeatY = 12) {
  const size = 512;
  const rng = createRng(821);
  const [c, ctx] = createCanvas(size, size);
  ctx.fillStyle = '#253d1c';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 6500; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const shades = ['#2e4d22', '#3a5d29', '#1e3315', '#496e2f'];
    ctx.fillStyle = shades[Math.floor(rng() * shades.length)];
    ctx.fillRect(x, y, 2 + rng() * 3, 4 + rng() * 7);
  }
  return makeDataTexture(c, repeatX, repeatY, true);
}

export function createDhakaCurbTexture(repeatX = 14) {
  const [c, ctx] = createCanvas(512, 128);
  ctx.fillStyle = '#dcdad2';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#16181a';
  ctx.fillRect(256, 0, 256, 128);
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = 'rgba(65,55,40,0.16)';
    ctx.fillRect(Math.random() * 512, Math.random() * 128, 5, 4);
  }
  return makeDataTexture(c, repeatX, 1, true);
}

/**
 * 1024x1024 Green Dhaka CNG Texture:
 * Weathered emerald green paint with edge scratches, red rose floral decal,
 * and crisp yellow rear sticker ("C.N.G চালিত / মা বাবার দোয়া").
 */
export function createCNGBodyPBR() {
  const size = 1024;
  const rng = createRng(7011);
  const [diffC, diff] = createCanvas(size, size);
  const [roughC, rough] = createCanvas(size, size);

  const g = diff.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, '#0f733b');
  g.addColorStop(0.55, '#0b6132');
  g.addColorStop(1, '#074623');
  diff.fillStyle = g;
  diff.fillRect(0, 0, size, size);

  rough.fillStyle = '#525252'; // Glossy painted sheet metal ~0.32
  rough.fillRect(0, 0, size, size);

  // Scratches, edge chips & mud patina
  for (let i = 0; i < 2000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    diff.fillStyle = rng() > 0.32 ? 'rgba(18,22,16,0.17)' : 'rgba(175,205,155,0.15)';
    diff.fillRect(x, y, 2 + rng() * 14, 1 + rng() * 4);
    rough.fillStyle = 'rgba(165,165,165,0.35)';
    rough.fillRect(x, y, 4, 2);
  }

  // Painted red rose floral decal
  const rx = 280;
  const ry = 540;
  diff.save();
  diff.strokeStyle = '#3ca64f';
  diff.lineWidth = 10;
  diff.beginPath();
  diff.moveTo(rx, ry + 40);
  diff.quadraticCurveTo(rx - 12, ry + 135, rx + 26, ry + 205);
  diff.stroke();
  diff.fillStyle = '#4bb55c';
  diff.beginPath();
  diff.ellipse(rx - 32, ry + 125, 32, 14, -0.5, 0, Math.PI * 2);
  diff.fill();
  diff.beginPath();
  diff.ellipse(rx + 32, ry + 145, 32, 14, 0.45, 0, Math.PI * 2);
  diff.fill();
  for (const [ox, oy, rad, col] of [
    [0, 0, 56, '#b81d28'],
    [-16, -8, 36, '#d92b36'],
    [18, -6, 34, '#cf2532'],
    [0, 12, 32, '#e33b44'],
    [0, -4, 18, '#ff7070']
  ]) {
    diff.fillStyle = col;
    diff.beginPath();
    diff.arc(rx + ox, ry + oy, rad, 0, Math.PI * 2);
    diff.fill();
  }
  diff.restore();

  // Crisp yellow rear sticker ("C.N.G চালিত / মা বাবার দোয়া")
  diff.fillStyle = '#ebc028';
  diff.fillRect(540, 420, 440, 210);
  diff.strokeStyle = '#09381c';
  diff.lineWidth = 10;
  diff.strokeRect(546, 426, 428, 198);
  diff.fillStyle = '#0d2618';
  diff.fillRect(546, 426, 428, 72);
  diff.textAlign = 'center';
  diff.textBaseline = 'middle';
  diff.fillStyle = '#ffffff';
  diff.font = '700 38px "Hind Siliguri", Arial, sans-serif';
  diff.fillText('C.N.G চালিত', 760, 464);
  diff.fillStyle = '#9c141d';
  diff.font = '700 44px "Hind Siliguri", Arial, sans-serif';
  diff.fillText('মা বাবার দোয়া', 760, 562);

  return {
    map: makeDataTexture(diffC, 1, 1, true),
    roughnessMap: makeDataTexture(roughC, 1, 1, false)
  };
}

const cachedSignTextures = new Map();

function markCachedTex(tex) {
  tex.userData = { ...(tex.userData || {}), cached: true };
  return tex;
}

export function createCNGRearTexture() {
  const cacheKey = 'cng_rear';
  if (cachedSignTextures.has(cacheKey)) return cachedSignTextures.get(cacheKey);
  const w = 1024;
  const h = 512;
  const [c, ctx] = createCanvas(w, h);
  ctx.fillStyle = '#ebc028';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#11241a';
  ctx.fillRect(0, 0, w, 190);
  ctx.strokeStyle = '#0d4023';
  ctx.lineWidth = 18;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5f5ef';
  ctx.font = '700 94px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText('C.N.G চালিত', w / 2, 102);
  ctx.fillStyle = '#9e141c';
  ctx.font = '700 110px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText('মা বাবার দোয়া', w / 2, 345);

  const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
  cachedSignTextures.set(cacheKey, tex);
  return tex;
}

/**
 * 512x256 Fuchka-Chotpoti Cart Yellow & Red Panels (Image 7 reference).
 */
export function createFuchkaCartTexture(variant = 'side') {
  const cacheKey = `fuchka:${variant}`;
  if (cachedSignTextures.has(cacheKey)) return cachedSignTextures.get(cacheKey);
  const w = 512;
  const h = 256;
  const rng = createRng(9122);
  const [c, ctx] = createCanvas(w, h);

  ctx.fillStyle = '#ebc323';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#184e2a';
  ctx.lineWidth = 11;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#b3181e';

  if (variant === 'banner') {
    ctx.font = '700 64px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('ফুচকা চটপটি', w / 2, h / 2 + 4);
  } else {
    ctx.font = '700 42px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('এখানে পাওয়া যায়', w / 2, 78);
    ctx.fillText('মজাদার ফুচকা চটপটি', w / 2, 164);
  }

  for (let i = 0; i < 360; i++) {
    ctx.fillStyle = `rgba(38,28,16,${rng() * 0.14})`;
    ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 7, 1 + rng() * 4);
  }
  const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
  cachedSignTextures.set(cacheKey, tex);
  return tex;
}

/**
 * 1024x384 Iconic Haji Nanna Biriyani Signboard ("হাজী নান্না বিরিয়ানী — প্রধান শাখা" + rooster & goat emblems, Image 6 reference).
 */
export function createHajiBiriyaniTexture() {
  const cacheKey = 'haji_biriyani';
  if (cachedSignTextures.has(cacheKey)) return cachedSignTextures.get(cacheKey);
  const w = 1024;
  const h = 384;
  const [c, ctx] = createCanvas(w, h);

  ctx.fillStyle = '#f2df28';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#c41c24';
  ctx.lineWidth = 18;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Decorative left red strip
  ctx.fillStyle = '#c41c24';
  ctx.fillRect(18, 18, 56, h - 36);

  // Rooster emblem (left side)
  ctx.fillStyle = '#a81d1d';
  ctx.beginPath();
  ctx.ellipse(138, 232, 38, 48, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b5e36';
  ctx.beginPath();
  ctx.arc(128, 178, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eb8d1f';
  ctx.fillRect(106, 174, 14, 7);

  // Black goat emblem (right side)
  ctx.fillStyle = '#1c1c1e';
  ctx.beginPath();
  ctx.ellipse(936, 224, 34, 42, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(918, 176, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(910, 260, 10, 56);
  ctx.fillRect(952, 260, 10, 56);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#1b1610';
  ctx.font = '700 28px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText('সততার সেবা', 225, 58);
  ctx.fillText('সেরা স্বাদ', 855, 58);

  ctx.lineWidth = 10;
  ctx.strokeStyle = '#183d94';
  ctx.font = '700 92px "Hind Siliguri", Arial, sans-serif';
  ctx.strokeText('হাজী নান্না বিরিয়ানী', 525, 165);
  ctx.fillStyle = '#d11722';
  ctx.fillText('হাজী নান্না বিরিয়ানী', 525, 165);

  ctx.fillStyle = '#b81920';
  ctx.font = '700 44px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText('প্রধান শাখা', 525, 275);

  const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
  cachedSignTextures.set(cacheKey, tex);
  return tex;
}

/**
 * Pink/magenta illuminated hanging sign ("নান্না বিরিয়ানী") under storefront awning (Image 6 reference).
 */
export function createNeonSignTexture(text = 'নান্না বিরিয়ানী', bg = '#d62768', fg = '#fff7e6') {
  const cacheKey = `neon:${text}:${bg}:${fg}`;
  if (cachedSignTextures.has(cacheKey)) return cachedSignTextures.get(cacheKey);
  const [c, ctx] = createCanvas(512, 160);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.font = '700 58px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText(text, 256, 84);
  const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
  cachedSignTextures.set(cacheKey, tex);
  return tex;
}

/**
 * Farmgate Metro Station, Khamarbari Building, and Pillar Signboards (Image 4 reference).
 */
export function createFarmgateSignTexture(variant = 'station') {
  const cacheKey = `farmgate_sign:${variant}`;
  if (cachedSignTextures.has(cacheKey)) return cachedSignTextures.get(cacheKey);
  const [c, ctx] = createCanvas(512, 128);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (variant === 'khamarbari') {
    ctx.fillStyle = '#175e38';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#e8eee9';
    ctx.lineWidth = 7;
    ctx.strokeRect(5, 5, 502, 118);
    ctx.fillStyle = '#f5faf6';
    ctx.font = '700 62px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('খামারবাড়ি', 256, 67);
  } else {
    // White & terracotta-orange Dhaka Metro station header ("ফার্মগেট  [MRT]  Farmgate")
    ctx.fillStyle = '#ece9e2';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#c43e2b';
    ctx.fillRect(0, 0, 512, 13);
    ctx.fillRect(0, 115, 512, 13);

    ctx.fillStyle = '#cf2e2e';
    ctx.beginPath();
    ctx.arc(256, 64, 36, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#186b3a';
    ctx.beginPath();
    ctx.arc(256, 64, 36, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#f2f2ef';
    ctx.beginPath();
    ctx.ellipse(256, 64, 23, 9, -0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1c1d21';
    ctx.font = '700 38px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('ফার্মগেট', 118, 66);
    ctx.font = 'bold 35px Arial, sans-serif';
    ctx.fillText('Farmgate', 398, 66);
  }

  const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
  cachedSignTextures.set(cacheKey, tex);
  return tex;
}

/**
 * 1024x512 Weathered Dhaka Mural Brick Wall ("ধর্ম যার যার, দেশটা সবার" / "বাংলাদেশ ২.০" / "ডেঙ্গু মুক্ত ঢাকা চাই", Image 1).
 */
export function createDhakaWallGraffiti(repeatX = 2, repeatY = 1) {
  const w = 1024;
  const h = 512;
  const rng = createRng(5531);
  const [diffC, diff] = createCanvas(w, h);
  const [bumpC, bump] = createCanvas(w, h);
  const [roughC, rough] = createCanvas(w, h);

  diff.fillStyle = '#8b7a68';
  diff.fillRect(0, 0, w, h);
  bump.fillStyle = '#7e7e7e';
  bump.fillRect(0, 0, w, h);
  rough.fillStyle = '#d8d8d8';
  rough.fillRect(0, 0, w, h);

  for (let p = 0; p < 16; p++) {
    const px = rng() * (w - 130);
    const py = rng() * (h - 90);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        diff.fillStyle = c % 2 ? '#7c3f2e' : '#8d4b37';
        diff.fillRect(px + c * 28, py + r * 16, 25, 13);
        bump.fillStyle = '#b4b4b4';
        bump.fillRect(px + c * 28, py + r * 16, 25, 13);
      }
    }
  }

  // Painted Dhaka Blue-Sky Mural Panel (Image 1)
  const skyGrad = diff.createLinearGradient(0, 40, 0, 440);
  skyGrad.addColorStop(0, '#2c7ec4');
  skyGrad.addColorStop(1, '#58b3de');
  diff.fillStyle = skyGrad;
  diff.fillRect(36, 40, 460, 430);

  // Green landscape & landmarks
  diff.fillStyle = '#18703c';
  diff.fillRect(36, 295, 460, 175);
  diff.fillStyle = '#d1262c';
  diff.beginPath();
  diff.arc(266, 255, 52, 0, Math.PI * 2);
  diff.fill();

  // Second mural panel
  diff.fillStyle = '#145a3a';
  diff.fillRect(530, 40, 458, 430);
  diff.fillStyle = '#f0be2e';
  diff.fillRect(548, 255, 422, 195);

  diff.textAlign = 'center';
  diff.textBaseline = 'middle';

  diff.font = '700 42px "Hind Siliguri", Arial, sans-serif';
  diff.strokeStyle = '#ffffff';
  diff.lineWidth = 6;
  diff.strokeText('ধর্ম যার যার,', 266, 108);
  diff.fillStyle = '#a8181f';
  diff.fillText('ধর্ম যার যার,', 266, 108);
  diff.strokeText('দেশটা সবার', 266, 162);
  diff.fillText('দেশটা সবার', 266, 162);

  diff.font = '700 38px "Hind Siliguri", Arial, sans-serif';
  diff.strokeText('বাংলাদেশ ২.০', 266, 392);
  diff.fillStyle = '#d92128';
  diff.fillText('বাংলাদেশ ২.০', 266, 392);

  diff.fillStyle = '#ffe58f';
  diff.font = '700 42px "Hind Siliguri", Arial, sans-serif';
  diff.fillText('ডেঙ্গু মুক্ত ঢাকা চাই', 759, 145);

  diff.fillStyle = '#8f161b';
  diff.font = '700 40px "Hind Siliguri", Arial, sans-serif';
  diff.fillText('পানি জমতে দেবেন না', 759, 348);

  const g = diff.createLinearGradient(0, h - 90, 0, h);
  g.addColorStop(0, 'rgba(30,36,24,0)');
  g.addColorStop(1, 'rgba(30,36,24,0.52)');
  diff.fillStyle = g;
  diff.fillRect(0, h - 90, w, 90);

  return {
    map: makeDataTexture(diffC, repeatX, repeatY, true),
    bumpMap: makeDataTexture(bumpC, repeatX, repeatY, false),
    roughnessMap: makeDataTexture(roughC, repeatX, repeatY, false)
  };
}

export function createBrickPBR(repeatX = 8, repeatY = 1) {
  const w = 1024;
  const h = 512;
  const rng = createRng(9912);
  const [diffC, diff] = createCanvas(w, h);
  const [bumpC, bump] = createCanvas(w, h);
  const [roughC, rough] = createCanvas(w, h);

  diff.fillStyle = '#4e463e';
  diff.fillRect(0, 0, w, h);
  bump.fillStyle = '#383838';
  bump.fillRect(0, 0, w, h);
  rough.fillStyle = '#e8e8e8';
  rough.fillRect(0, 0, w, h);

  const brickColors = ['#7c3c2c', '#8e4733', '#6e3528', '#96513a', '#814030'];
  const rows = 12;
  const cols = 8;
  const bh = h / rows;
  const bw = w / cols;
  const mortar = 5;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * bw + offset + mortar * 0.5;
      const by = r * bh + mortar * 0.5;
      const rectW = bw - mortar;
      const rectH = bh - mortar;

      diff.fillStyle = brickColors[Math.floor(rng() * brickColors.length)];
      diff.fillRect(bx, by, rectW, rectH);

      for (let p = 0; p < 24; p++) {
        const px = bx + rng() * rectW;
        const py = by + rng() * rectH;
        diff.fillStyle = rng() > 0.5 ? 'rgba(28,16,12,0.22)' : 'rgba(182,114,82,0.12)';
        diff.fillRect(px, py, 2 + rng() * 6, 1 + rng() * 3);
      }

      const bVal = Math.floor(175 + rng() * 45);
      bump.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bump.fillRect(bx, by, rectW, rectH);

      const rVal = Math.floor(205 + rng() * 35);
      rough.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rough.fillRect(bx, by, rectW, rectH);
    }
  }

  for (let i = 0; i < 36; i++) {
    const x = rng() * w;
    const sw = 6 + rng() * 18;
    const sh = 60 + rng() * 180;
    const grad = diff.createLinearGradient(0, 0, 0, sh);
    grad.addColorStop(0, 'rgba(30,36,24,0.36)');
    grad.addColorStop(1, 'rgba(30,36,24,0)');
    diff.fillStyle = grad;
    diff.fillRect(x, 0, sw, sh);
  }

  return {
    map: makeDataTexture(diffC, repeatX, repeatY, true),
    bumpMap: makeDataTexture(bumpC, repeatX, repeatY, false),
    roughnessMap: makeDataTexture(roughC, repeatX, repeatY, false)
  };
}

export function createTinPBR(repeatX = 3, repeatY = 2) {
  const size = 512;
  const rng = createRng(7741);
  const [diffC, diff] = createCanvas(size, size);
  const [bumpC, bump] = createCanvas(size, size);
  const [roughC, rough] = createCanvas(size, size);

  const ridges = 18;
  for (let x = 0; x < size; x++) {
    const wave = Math.sin((x / size) * Math.PI * 2 * ridges);
    const norm = wave * 0.5 + 0.5;
    const shade = Math.floor(82 + norm * 42);
    diff.fillStyle = `rgb(${shade - 2},${shade + 3},${shade + 5})`;
    diff.fillRect(x, 0, 1, size);

    const bVal = Math.floor(60 + norm * 175);
    bump.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bump.fillRect(x, 0, 1, size);

    const rVal = Math.floor(80 + (1 - norm) * 45);
    rough.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rough.fillRect(x, 0, 1, size);
  }

  for (const sy of [170, 340]) {
    diff.fillStyle = 'rgba(26,30,32,0.55)';
    diff.fillRect(0, sy, size, 4);
    bump.fillStyle = '#202020';
    bump.fillRect(0, sy, size, 5);
  }

  for (let i = 0; i < 85; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rx = 6 + rng() * 28;
    const ry = 5 + rng() * 20;
    const grad = diff.createRadialGradient(x, y, 1, x, y, rx);
    grad.addColorStop(0, 'rgba(116,56,30,0.68)');
    grad.addColorStop(1, 'rgba(116,56,30,0)');
    diff.fillStyle = grad;
    diff.beginPath();
    diff.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    diff.fill();

    rough.fillStyle = 'rgba(232,232,232,0.72)';
    rough.beginPath();
    rough.ellipse(x, y, rx * 0.85, ry * 0.85, 0, 0, Math.PI * 2);
    rough.fill();
  }

  return {
    map: makeDataTexture(diffC, repeatX, repeatY, true),
    bumpMap: makeDataTexture(bumpC, repeatX, repeatY, false),
    roughnessMap: makeDataTexture(roughC, repeatX, repeatY, false)
  };
}

export function createTankPBR() {
  const w = 512;
  const h = 256;
  const [diffC, diff] = createCanvas(w, h);
  const [bumpC, bump] = createCanvas(w, h);
  const [roughC, rough] = createCanvas(w, h);

  const g = diff.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#073c68');
  g.addColorStop(0.28, '#106fa6');
  g.addColorStop(0.55, '#0b588b');
  g.addColorStop(0.82, '#1373aa');
  g.addColorStop(1, '#073c68');
  diff.fillStyle = g;
  diff.fillRect(0, 0, w, h);

  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, w, h);
  rough.fillStyle = '#484848';
  rough.fillRect(0, 0, w, h);

  for (const ry of [48, 76, 178, 206]) {
    diff.fillStyle = 'rgba(5,32,58,0.45)';
    diff.fillRect(0, ry - 4, w, 8);
    diff.fillStyle = 'rgba(130,210,248,0.22)';
    diff.fillRect(0, ry - 3, w, 3);
    bump.fillStyle = '#e0e0e0';
    bump.fillRect(0, ry - 4, w, 8);
    rough.fillStyle = '#383838';
    rough.fillRect(0, ry - 4, w, 8);
  }

  diff.fillStyle = '#d9eff8';
  diff.font = 'bold 42px Arial';
  diff.textAlign = 'center';
  diff.fillText('GAZI', w / 2, h / 2 + 8);
  diff.font = 'bold 14px Arial';
  diff.fillText('WATER TANK • 1000L', w / 2, h / 2 + 34);

  return {
    map: makeDataTexture(diffC, 1, 1, true),
    bumpMap: makeDataTexture(bumpC, 1, 1, false),
    roughnessMap: makeDataTexture(roughC, 1, 1, false)
  };
}

export function createLungiTexture() {
  const size = 512;
  const rng = createRng(811);
  const [c, ctx] = createCanvas(size, size);
  ctx.fillStyle = '#25394d';
  ctx.fillRect(0, 0, size, size);

  const step = 64;
  for (let i = 0; i < size; i += step) {
    ctx.fillStyle = i % 128 === 0 ? 'rgba(196,174,132,0.45)' : 'rgba(132,42,48,0.38)';
    ctx.fillRect(i, 0, 12, size);
    ctx.fillRect(0, i, size, 12);
    ctx.fillStyle = 'rgba(235,222,192,0.22)';
    ctx.fillRect(i + 18, 0, 3, size);
    ctx.fillRect(0, i + 18, size, 3);
  }

  for (let i = 0; i < size; i += 3) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.025)';
    ctx.fillRect(0, i, size, 1);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.014)' : 'rgba(0,0,0,0.02)';
    ctx.fillRect(i, 0, 1, size);
  }

  for (let i = 0; i < 1800; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const light = rng() > 0.55;
    ctx.fillStyle = light ? 'rgba(240,226,194,0.045)' : 'rgba(0,0,0,0.055)';
    ctx.fillRect(x, y, 1 + rng() * 5, 1);
  }

  const foldShade = ctx.createLinearGradient(0, 0, size, 0);
  foldShade.addColorStop(0, 'rgba(0,0,0,0.18)');
  foldShade.addColorStop(0.18, 'rgba(255,255,255,0.035)');
  foldShade.addColorStop(0.5, 'rgba(0,0,0,0.09)');
  foldShade.addColorStop(0.82, 'rgba(255,255,255,0.025)');
  foldShade.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = foldShade;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(230,216,185,0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(5, 5, size - 10, size - 10);
  ctx.strokeStyle = 'rgba(18,27,38,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(11, 11, size - 22, size - 22);

  const hem = ctx.createLinearGradient(0, size - 22, 0, size);
  hem.addColorStop(0, 'rgba(12,21,31,0)');
  hem.addColorStop(1, 'rgba(12,21,31,0.3)');
  ctx.fillStyle = hem;
  ctx.fillRect(0, size - 22, size, 22);

  return makeDataTexture(c, 2, 2, true);
}

export function createShirtTexture(baseHex = '#415d4d') {
  const size = 256;
  const rng = createRng(552);
  const [c, ctx] = createCanvas(size, size);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 3) {
    ctx.fillStyle = x % 2 === 0 ? 'rgba(255,255,255,0.016)' : 'rgba(0,0,0,0.022)';
    ctx.fillRect(x, 0, 1, size);
  }
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = `rgba(255,255,255,${rng() * 0.035})`;
    ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 2, 1);
  }
  const sideShade = ctx.createLinearGradient(0, 0, size, 0);
  sideShade.addColorStop(0, 'rgba(0,0,0,0.12)');
  sideShade.addColorStop(0.2, 'rgba(255,255,255,0.025)');
  sideShade.addColorStop(0.52, 'rgba(0,0,0,0.035)');
  sideShade.addColorStop(0.82, 'rgba(255,255,255,0.018)');
  sideShade.addColorStop(1, 'rgba(0,0,0,0.1)');
  ctx.fillStyle = sideShade;
  ctx.fillRect(0, 0, size, size);
  return makeDataTexture(c, 2, 2, true);
}

export function createDhakaClothPBR(pattern = 'plaid', _baseHex = '#42634f') {
  const cached = dhakaClothTextures.get(pattern);
  if (cached) return cached;

  const size = 1024;
  const rng = createRng(7341 + pattern.length * 17);
  const [mapCanvas, map] = createCanvas(size, size);
  const [bumpCanvas, bump] = createCanvas(size, size);

  map.fillStyle = '#ffffff';
  map.fillRect(0, 0, size, size);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);

  if (pattern === 'genji') {
    for (let x = 0; x < size; x += 16) {
      map.fillStyle = x % 32 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(90,84,76,0.09)';
      map.fillRect(x, 0, 4, size);
      bump.fillStyle = x % 32 === 0 ? '#a4a4a4' : '#696969';
      bump.fillRect(x, 0, 4, size);
    }
  } else if (pattern === 'saree') {
    map.strokeStyle = 'rgba(231,188,111,0.72)';
    map.lineWidth = 18;
    map.strokeRect(22, 22, size - 44, size - 44);
    map.strokeStyle = 'rgba(245,219,165,0.6)';
    map.lineWidth = 5;
    map.strokeRect(43, 43, size - 86, size - 86);
    for (let y = 110; y < size; y += 180) {
      for (let x = 110; x < size; x += 180) {
        map.fillStyle = 'rgba(248,215,155,0.38)';
        map.beginPath();
        map.ellipse(x, y, 17, 34, Math.PI / 4, 0, Math.PI * 2);
        map.fill();
      }
    }
  } else if (pattern === 'vest') {
    map.fillStyle = 'rgba(108,20,24,0.45)';
    map.fillRect(0, size * 0.39, size, 22);
    map.fillStyle = 'rgba(255,222,140,0.72)';
    map.fillRect(0, size * 0.68, size, 34);
    bump.fillStyle = '#9b9b9b';
    bump.fillRect(0, size * 0.68, size, 34);
  } else if (pattern === 'plain') {
    for (let x = 0; x < size; x += 18) {
      map.fillStyle = x % 36 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
      map.fillRect(x, 0, 2, size);
      bump.fillStyle = x % 36 === 0 ? '#929292' : '#747474';
      bump.fillRect(x, 0, 2, size);
    }
  } else {
    const spacing = pattern === 'lungi' ? 112 : 144;
    for (let i = 0; i <= size; i += spacing) {
      const tone = pattern === 'lungi' ? 0.28 : 0.20;
      map.fillStyle = `rgba(236,226,194,${tone})`;
      map.fillRect(i, 0, 9, size);
      map.fillRect(0, i, size, 9);
      map.fillStyle = 'rgba(20,25,30,0.22)';
      map.fillRect(i + 15, 0, 4, size);
      map.fillRect(0, i + 15, size, 4);
      bump.fillStyle = '#a0a0a0';
      bump.fillRect(i, 0, 7, size);
      bump.fillRect(0, i, size, 7);
    }
  }

  for (let i = 0; i < 4600; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const light = rng() > 0.52;
    map.fillStyle = light ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    map.fillRect(x, y, 1 + rng() * 3, 1);
    const relief = Math.floor(116 + rng() * 28);
    bump.fillStyle = `rgba(${relief},${relief},${relief},0.42)`;
    bump.fillRect(x, y, 1, 2 + rng() * 3);
  }

  if (!clothRoughnessTexture) {
    const [roughCanvas, rough] = createCanvas(128, 128);
    rough.fillStyle = '#d1d1d1';
    rough.fillRect(0, 0, 128, 128);
    clothRoughnessTexture = makeDataTexture(roughCanvas, 2, 2, false);
  }

  const result = {
    map: makeDataTexture(mapCanvas, 2, 2, true),
    bumpMap: makeDataTexture(bumpCanvas, 2, 2, false),
    roughnessMap: clothRoughnessTexture
  };
  dhakaClothTextures.set(pattern, result);
  return result;
}

export function createDhakaCurtainTexture() {
  const [canvas, ctx] = createCanvas(512, 768);
  ctx.fillStyle = '#4b3020';
  ctx.fillRect(0, 0, 512, 768);
  const folds = ctx.createLinearGradient(0, 0, 512, 0);
  folds.addColorStop(0, '#754a2e');
  folds.addColorStop(0.16, '#9a6840');
  folds.addColorStop(0.34, '#583922');
  folds.addColorStop(0.52, '#a77548');
  folds.addColorStop(0.72, '#5b3b24');
  folds.addColorStop(0.88, '#986642');
  folds.addColorStop(1, '#573720');
  ctx.fillStyle = folds;
  ctx.fillRect(12, 0, 488, 768);
  ctx.fillStyle = 'rgba(246,205,134,0.42)';
  for (let y = 110; y < 768; y += 68) ctx.fillRect(12, y, 488, 8);
  ctx.fillStyle = 'rgba(33,22,17,0.38)';
  ctx.fillRect(239, 0, 34, 768);
  ctx.fillStyle = 'rgba(255,220,165,0.7)';
  ctx.fillRect(12, 14, 488, 18);
  return makeDataTexture(canvas, 1, 1, true);
}

export function createTerracottaPBR() {
  const size = 256;
  const rng = createRng(3141);
  const [diffC, diff] = createCanvas(size, size);
  const [bumpC, bump] = createCanvas(size, size);

  diff.fillStyle = '#8b4c32';
  diff.fillRect(0, 0, size, size);
  bump.fillStyle = '#888888';
  bump.fillRect(0, 0, size, size);

  for (let i = 0; i < 1200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    diff.fillStyle = rng() > 0.35 ? 'rgba(55,28,16,0.2)' : 'rgba(180,145,112,0.14)';
    diff.fillRect(x, y, 2 + rng() * 6, 1 + rng() * 3);
    const b = Math.floor(110 + rng() * 45);
    bump.fillStyle = `rgb(${b},${b},${b})`;
    bump.fillRect(x, y, 3, 2);
  }

  const g = diff.createLinearGradient(0, 0, 0, 70);
  g.addColorStop(0, 'rgba(182,168,142,0.34)');
  g.addColorStop(1, 'rgba(182,168,142,0)');
  diff.fillStyle = g;
  diff.fillRect(0, 0, size, 70);

  return {
    map: makeDataTexture(diffC, 2, 1, true),
    bumpMap: makeDataTexture(bumpC, 2, 1, false)
  };
}

/**
 * 1024x1024 Weathered Multi-Story Dhaka Apartment Concrete/Plaster Facade with damp stains.
 */
export function createDhakaApartmentFacadePBR(repeatX = 1, repeatY = 2) {
  const size = 1024;
  const rng = createRng(4417);
  const [diffC, diff] = createCanvas(size, size);
  const [bumpC, bump] = createCanvas(size, size);
  const [roughC, rough] = createCanvas(size, size);

  diff.fillStyle = '#8b8378';
  diff.fillRect(0, 0, size, size);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);
  rough.fillStyle = '#dcdddd'; // ~0.86 stucco roughness
  rough.fillRect(0, 0, size, size);

  for (let i = 0; i < 14000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = Math.floor(110 + rng() * 44);
    diff.fillStyle = `rgba(${v + 6},${v + 2},${v - 5},0.16)`;
    diff.fillRect(x, y, 2 + rng() * 5, 2 + rng() * 5);
    const b = Math.floor(114 + rng() * 34);
    bump.fillStyle = `rgba(${b},${b},${b},0.25)`;
    bump.fillRect(x, y, 2, 2);
  }

  // Horizontal concrete slab ledges between floors
  const floors = 4;
  const fh = size / floors;
  for (let fl = 0; fl < floors; fl++) {
    const y = fl * fh;
    diff.fillStyle = '#655f57';
    diff.fillRect(0, y, size, 16);
    diff.fillStyle = 'rgba(26,28,24,0.34)';
    diff.fillRect(0, y + 16, size, 12);
    bump.fillStyle = '#cfcfcf';
    bump.fillRect(0, y, size, 16);
  }

  // Vertical monsoon dampness & moss stains below ledges
  for (let i = 0; i < 42; i++) {
    const sx = rng() * size;
    const sy = Math.floor(rng() * floors) * fh + 14;
    const sw = 10 + rng() * 26;
    const sh = 65 + rng() * 145;
    const grad = diff.createLinearGradient(0, sy, 0, sy + sh);
    grad.addColorStop(0, 'rgba(32,38,28,0.44)');
    grad.addColorStop(1, 'rgba(32,38,28,0)');
    diff.fillStyle = grad;
    diff.fillRect(sx, sy, sw, sh);
  }

  return {
    map: makeDataTexture(diffC, repeatX, repeatY, true),
    bumpMap: makeDataTexture(bumpC, repeatX, repeatY, false),
    roughnessMap: makeDataTexture(roughC, repeatX, repeatY, false)
  };
}

/**
 * 512x512 Molded Ribbed Rubber Tire Tread PBR (map, bumpMap, 0.85 roughnessMap).
 */
export function createTireTreadPBR() {
  const size = 512;
  const rng = createRng(9181);
  const [diffC, diff] = createCanvas(size, size);
  const [bumpC, bump] = createCanvas(size, size);
  const [roughC, rough] = createCanvas(size, size);

  diff.fillStyle = '#202224';
  diff.fillRect(0, 0, size, size);
  bump.fillStyle = '#383838';
  bump.fillRect(0, 0, size, size);
  rough.fillStyle = '#d8d8d8'; // ~0.85 dusty matte rubber
  rough.fillRect(0, 0, size, size);

  // Circumferential grooves & angled tread lugs
  const lugs = 22;
  const stepY = size / lugs;
  for (let y = 0; y < lugs; y++) {
    const base = y * stepY;
    diff.fillStyle = '#2b2d30';
    bump.fillStyle = '#e5e5e5';
    for (const ctx of [diff, bump]) {
      ctx.beginPath();
      ctx.moveTo(40, base + 4);
      ctx.lineTo(240, base + stepY * 0.55);
      ctx.lineTo(240, base + stepY * 0.88);
      ctx.lineTo(40, base + stepY * 0.42);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(472, base + 4);
      ctx.lineTo(272, base + stepY * 0.55);
      ctx.lineTo(272, base + stepY * 0.88);
      ctx.lineTo(472, base + stepY * 0.42);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Center rib
  diff.fillStyle = '#282a2d';
  diff.fillRect(244, 0, 24, size);
  bump.fillStyle = '#d4d4d4';
  bump.fillRect(244, 0, 24, size);

  // Roadside dust speckle
  for (let i = 0; i < 3200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    diff.fillStyle = `rgba(98,88,72,${rng() * 0.14})`;
    diff.fillRect(x, y, 2, 2);
  }

  return {
    map: makeDataTexture(diffC, 4, 1, true),
    bumpMap: makeDataTexture(bumpC, 4, 1, false),
    roughnessMap: makeDataTexture(roughC, 4, 1, false)
  };
}

/**
 * 256x256 Fibrous Dark-Green Pressed Pyrethrum Mosquito Coil Texture + Bump.
 */
export function createCoilFiberTexture() {
  const size = 256;
  const rng = createRng(7124);
  const [diffC, diff] = createCanvas(size, size);
  const [bumpC, bump] = createCanvas(size, size);

  diff.fillStyle = '#234222';
  diff.fillRect(0, 0, size, size);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);

  for (let i = 0; i < 4500; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const c = rng() > 0.45 ? 'rgba(20,38,18,0.45)' : 'rgba(72,102,52,0.32)';
    diff.fillStyle = c;
    diff.fillRect(x, y, 1 + rng() * 3, 1 + rng() * 2);
    const b = Math.floor(90 + rng() * 75);
    bump.fillStyle = `rgb(${b},${b},${b})`;
    bump.fillRect(x, y, 2, 2);
  }

  return {
    map: makeDataTexture(diffC, 6, 1, true),
    bumpMap: makeDataTexture(bumpC, 6, 1, false)
  };
}

/**
 * Sculpted anatomical mosquito wing PBR set ({ map, alphaMap, bumpMap })
 * with tapered silhouette cutout, raised longitudinal veins & fringed margin.
 */
export function createWingTexture() {
  const w = 512;
  const h = 256;
  const [diffC, ctx] = createCanvas(w, h);
  const [alphaC, alpha] = createCanvas(w, h);
  const [bumpC, bump] = createCanvas(w, h);

  ctx.clearRect(0, 0, w, h);
  alpha.fillStyle = '#000000';
  alpha.fillRect(0, 0, w, h);
  bump.fillStyle = '#606060';
  bump.fillRect(0, 0, w, h);

  // Anatomical tapered wing outline path (narrow root stalk -> swept leading margin -> rounded tip)
  function traceWingOutline(c) {
    c.beginPath();
    c.moveTo(8, h * 0.48);
    c.bezierCurveTo(95, h * 0.16, 330, h * 0.14, 494, h * 0.44);
    c.bezierCurveTo(506, h * 0.56, 470, h * 0.80, 355, h * 0.84);
    c.bezierCurveTo(210, h * 0.88, 92, h * 0.72, 8, h * 0.52);
    c.closePath();
  }

  // Smooth membrane silhouette in alphaMap
  traceWingOutline(alpha);
  const aGrad = alpha.createLinearGradient(0, 0, w, 0);
  aGrad.addColorStop(0, '#c8c8c8');
  aGrad.addColorStop(0.5, '#969696');
  aGrad.addColorStop(1, '#787878');
  alpha.fillStyle = aGrad;
  alpha.fill();

  // Translucent iridescent membrane color fill
  traceWingOutline(ctx);
  const grad = ctx.createLinearGradient(0, h * 0.2, w, h * 0.85);
  grad.addColorStop(0, 'rgba(195, 224, 230, 0.86)');
  grad.addColorStop(0.55, 'rgba(218, 232, 236, 0.72)');
  grad.addColorStop(1, 'rgba(182, 206, 218, 0.65)');
  ctx.fillStyle = grad;
  ctx.fill();

  // Longitudinal chitin veins + bumpMap relief + solid vein alpha
  const veins = [
    [[8, h * 0.48], [160, h * 0.22], [478, h * 0.42]], // Costal / subcostal leading edge
    [[8, h * 0.49], [190, h * 0.34], [492, h * 0.48]], // R1 radial vein
    [[12, h * 0.50], [220, h * 0.48], [480, h * 0.60]], // R2+3
    [[14, h * 0.51], [210, h * 0.64], [435, h * 0.74]], // Median vein
    [[14, h * 0.52], [170, h * 0.74], [335, h * 0.82]], // Cubital vein
    [[190, h * 0.34], [275, h * 0.49]],                // Cross-vein r-m
    [[235, h * 0.50], [295, h * 0.68]],                // Cross-vein m-cu
    [[310, h * 0.40], [385, h * 0.54]]
  ];

  for (let vi = 0; vi < veins.length; vi++) {
    const pts = veins[vi];
    const width = vi < 2 ? 4.5 : 2.6;
    for (const [targetCtx, strokeCol, lw] of [
      [ctx, 'rgba(22, 28, 26, 0.92)', width],
      [alpha, '#ffffff', width + 0.8],
      [bump, '#ffffff', width + 1.5]
    ]) {
      targetCtx.strokeStyle = strokeCol;
      targetCtx.lineWidth = lw;
      targetCtx.lineCap = 'round';
      targetCtx.beginPath();
      targetCtx.moveTo(pts[0][0], pts[0][1]);
      if (pts.length === 3) {
        targetCtx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
      } else {
        targetCtx.lineTo(pts[1][0], pts[1][1]);
      }
      targetCtx.stroke();
    }
  }

  // Costal rim + micro-fringed trailing margin hairs
  traceWingOutline(ctx);
  ctx.strokeStyle = 'rgba(20, 26, 24, 0.92)';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  traceWingOutline(alpha);
  alpha.strokeStyle = '#ffffff';
  alpha.lineWidth = 3.2;
  alpha.stroke();

  const map = new THREE.CanvasTexture(diffC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const alphaMap = new THREE.CanvasTexture(alphaC);
  alphaMap.colorSpace = THREE.NoColorSpace;
  alphaMap.anisotropy = 4;
  alphaMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;

  return { map, alphaMap, bumpMap };
}

/**
 * Procedural Dhaka street posters ("TO-LET", Dengue awareness, and "পাত্রী চাই").
 */
export function createDhakaPosterTexture(variant = 'tolet') {
  const cacheKey = `poster:${variant}`;
  if (cachedSignTextures.has(cacheKey)) return cachedSignTextures.get(cacheKey);
  const w = 256;
  const h = 320;
  const rng = createRng(variant.length * 913 + 77);
  const [c, ctx] = createCanvas(w, h);

  if (variant === 'dengue') {
    ctx.fillStyle = '#f4d03f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(16, 16, w - 32, 130);
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 10;
    ctx.strokeRect(16, 16, w - 32, h - 32);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 44px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('ডেঙ্গু প্রতিরোধে এগিয়ে আসুন', w / 2, 82);

    // Crossed-out mosquito badge
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(w / 2, 275, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.ellipse(w / 2, 275, 36, 14, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w / 2 - 54, 222);
    ctx.lineTo(w / 2 + 54, 328);
    ctx.stroke();

    ctx.fillStyle = '#18181b';
    ctx.font = '700 44px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('টবে পানি জমাবেন না!', w / 2, 430);
    ctx.fillStyle = '#991b1b';
    ctx.font = '700 32px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('৩ দিনে ১ দিন জমানো পানি ফেলুন', w / 2, 505);
    ctx.fillStyle = '#14532d';
    ctx.font = '700 28px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('সচেতন নাগরিক সমাজ • ঢাকা', w / 2, 575);
  } else if (variant === 'patri') {
    ctx.fillStyle = '#f8efe0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#9f1239';
    ctx.fillRect(20, 22, w - 40, 128);
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 22, w - 40, h - 44);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 72px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('পাত্রী চাই', w / 2, 86);

    ctx.fillStyle = '#1e293b';
    ctx.font = '700 38px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('মশা-মুক্ত বাসা ও', w / 2, 240);
    ctx.fillText('র‍্যাকেট চালাতে দক্ষ পাত্রী আবশ্যক', w / 2, 305);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '700 34px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('সৎ ও ভদ্র ঘটক যোগাযোগ করুন', w / 2, 395);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(46, 468, w - 92, 92);
    ctx.fillStyle = '#fde047';
    ctx.font = '700 34px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('মোবা: ০১৭XX-মশামুক্ত', w / 2, 514);
  } else {
    // Classic Dhaka "TO-LET" wall flyer
    ctx.fillStyle = '#f3f1e8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(18, 18, w - 36, 152);
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 88px Arial, sans-serif';
    ctx.fillText('TO-LET', w / 2, 96);

    ctx.fillStyle = '#111827';
    ctx.font = '700 40px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('ছাদ সংলগ্ন ফ্ল্যাট ভাড়া হবে', w / 2, 236);

    ctx.fillStyle = '#b91c1c';
    ctx.font = '700 42px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('ব্যাচেলর ও মশা', w / 2, 318);
    ctx.fillText('ভাড়া দেওয়া হয় না!', w / 2, 378);

    ctx.fillStyle = '#334155';
    ctx.font = '700 30px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('সকাল-সন্ধ্যা কয়েল ফ্রি', w / 2, 456);

    // Tear-off phone tabs
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    for (let t = 0; t < 4; t++) {
      const tx = 28 + t * 114;
      ctx.strokeRect(tx, 520, 108, 92);
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.fillText('018XX', tx + 54, 566);
    }
  }

  // Subtle weathered paper spots & masking tape strips at top corners
  for (let i = 0; i < 350; i++) {
    ctx.fillStyle = `rgba(60,46,30,${rng() * 0.1})`;
    ctx.fillRect(rng() * w, rng() * h, 3 + rng() * 10, 2 + rng() * 6);
  }
  ctx.fillStyle = 'rgba(222,206,162,0.85)';
  ctx.save();
  ctx.translate(48, 22);
  ctx.rotate(-0.45);
  ctx.fillRect(-38, -12, 76, 24);
  ctx.restore();
  ctx.save();
  ctx.translate(w - 48, 22);
  ctx.rotate(0.45);
  ctx.fillRect(-38, -12, 76, 24);
  ctx.restore();

  const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
  cachedSignTextures.set(`poster:${variant}`, tex);
  return tex;
}

/**
 * Green Reflective Bangladesh Highway / Neighborhood Overhead Gantry Sign Texture.
 */
export function createHighwayAreaSignTexture(titleBn, subEn) {
  const cacheKey = `highway:${titleBn}:${subEn}`;
  if (cachedSignTextures.has(cacheKey)) return cachedSignTextures.get(cacheKey);
  const w = 512;
  const h = 160;
  const [c, ctx] = createCanvas(w, h);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0c6838');
  grad.addColorStop(1, '#084b28');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#f4f8f5';
  ctx.lineWidth = 7;
  ctx.strokeRect(9, 9, w - 18, h - 18);

  ctx.fillStyle = '#f4f8f5';
  ctx.beginPath();
  ctx.moveTo(41, 80);
  ctx.lineTo(66, 56);
  ctx.lineTo(66, 70);
  ctx.lineTo(88, 70);
  ctx.lineTo(88, 90);
  ctx.lineTo(66, 90);
  ctx.lineTo(66, 104);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 42px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText(titleBn, 280, 64);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.fillText(subEn, 280, 116);

  const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
  cachedSignTextures.set(cacheKey, tex);
  return tex;
}

/**
 * Crisp illuminated Dhaka Farmgate landmark signs (Ananda Cinema, Movie Posters, Bata, Tailors, Tea Stall, Overbridge Banners).
 */

export function createFarmgateLandmarkTexture(variant = 'ananda') {
  const cacheKey = `farmgate:${variant}`;
  if (cachedSignTextures.has(cacheKey)) return cachedSignTextures.get(cacheKey);
  const rng = createRng(variant.length * 613 + 91);

  if (variant === 'movie_poster_a' || variant === 'movie_poster_b') {
    const [c, ctx] = createCanvas(256, 384);
    const isA = variant === 'movie_poster_a';
    const grad = ctx.createLinearGradient(0, 0, 0, 384);
    grad.addColorStop(0, isA ? '#881337' : '#1e3a8a');
    grad.addColorStop(0.55, isA ? '#d97706' : '#dc2626');
    grad.addColorStop(1, '#111827');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 384);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 240, 368);

    // Dramatic starburst & silhouettes
    ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
    ctx.beginPath();
    ctx.arc(128, 150, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(98, 132, 28, 0, Math.PI * 2);
    ctx.arc(158, 140, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(72, 162, 112, 86);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 32px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText(isA ? 'ঢাকার রাজপথ' : 'বীর মশা ২.০', 128, 294);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('চলছে আনন্দ সিনেমায়!', 128, 340);
    const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
    cachedSignTextures.set(cacheKey, tex);
    return tex;
  }

  if (variant === 'bridge_banner') {
    const [c, ctx] = createCanvas(256, 384);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, 0, 256, 384);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 256, 86);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 298, 256, 86);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 372);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 32px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('পরিচ্ছন্ন ঢাকা', 128, 44);
    ctx.fillStyle = '#14532d';
    ctx.font = '700 34px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('মশারি', 128, 165);
    ctx.fillText('টানিয়ে ঘুমান', 128, 222);
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 28px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('ডেঙ্গু প্রতিরোধে', 128, 342);
    const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
    cachedSignTextures.set(cacheKey, tex);
    return tex;
  }

  const [c, ctx] = createCanvas(512, 128);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (variant === 'ananda') {
    ctx.fillStyle = '#6f0f1e';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 7;
    ctx.strokeRect(5, 5, 502, 118);
    for (let lx = 14; lx < 500; lx += 18) {
      ctx.fillStyle = lx % 36 === 14 ? '#fef08a' : '#f97316';
      ctx.beginPath();
      ctx.arc(lx, 13, 3, 0, Math.PI * 2);
      ctx.arc(lx, 115, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fde047';
    ctx.font = '700 42px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('আনন্দ সিনেমা', 256, 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.fillText('ANANDA CINEMA HALL • FARMGATE', 256, 93);
  } else if (variant === 'bata') {
    ctx.fillStyle = '#d41c28';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic bold 58px Georgia, serif';
    ctx.fillText('Bata', 160, 64);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillText('BAZAR', 345, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('ফার্মগেট শাখা', 345, 88);
  } else if (variant === 'tailors') {
    ctx.fillStyle = '#0f3f4c';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#e5c158';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 33px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('টেইলার্স & ফেব্রিক্স', 256, 51);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 17px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('শার্ট • প্যান্ট • ব্লেজার • পাঞ্জাবি', 256, 91);
  } else {
    ctx.fillStyle = '#0c5c36';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 34px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('মামা চা ও নাস্তা কর্ণার', 256, 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 17px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('গরম দুধ চা • সিঙ্গারা • ফুচকা', 256, 91);
  }

  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = `rgba(0,0,0,${rng() * 0.06})`;
    ctx.fillRect(rng() * 512, rng() * 128, 2 + rng() * 5, 1);
  }

  const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
  cachedSignTextures.set(cacheKey, tex);
  return tex;
}

export function createBambooMatTexture(repeatX = 2, repeatY = 2) {
  const cacheKey = `bamboo:${repeatX}:${repeatY}`;
  if (cachedSignTextures.has(cacheKey)) return cachedSignTextures.get(cacheKey);
  const rng = createRng(8821);
  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#9c7848';
  ctx.fillRect(0, 0, 256, 256);

  const strip = 16;
  for (let y = 0; y < 256; y += strip) {
    for (let x = 0; x < 256; x += strip) {
      const horiz = ((x + y) / strip) % 2 === 0;
      ctx.fillStyle = horiz ? '#b58d58' : '#856439';
      ctx.fillRect(x + 1, y + 1, strip - 2, strip - 2);
      ctx.fillStyle = 'rgba(42, 26, 12, 0.25)';
      ctx.fillRect(x, y, strip, 1);
      ctx.fillRect(x, y, 1, strip);
    }
  }
  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = `rgba(36,22,10,${rng() * 0.1})`;
    ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 6, 1);
  }
  const tex = markCachedTex(makeDataTexture(c, repeatX, repeatY, true));
  cachedSignTextures.set(cacheKey, tex);
  return tex;
}

export function createRustyTinTexture(repeatX = 3, repeatY = 2) {
  const cacheKey = `rustytin:${repeatX}:${repeatY}`;
  if (cachedSignTextures.has(cacheKey)) return cachedSignTextures.get(cacheKey);
  const rng = createRng(8834);
  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#62696f';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    const g = ctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, '#444b50');
    g.addColorStop(0.45, '#7e868c');
    g.addColorStop(1, '#3d4348');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 16, 256);
    if (rng() < 0.7) {
      ctx.fillStyle = `rgba(128, 58, 28, ${0.22 + rng() * 0.28})`;
      ctx.fillRect(x + rng() * 5, rng() * 140, 6 + rng() * 8, 45 + rng() * 90);
    }
  }
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = `rgba(118, 48, 22, ${rng() * 0.14})`;
    ctx.fillRect(rng() * 256, rng() * 256, 3 + rng() * 7, 2 + rng() * 5);
  }
  const tex = markCachedTex(makeDataTexture(c, repeatX, repeatY, true));
  cachedSignTextures.set(cacheKey, tex);
  return tex;
}

export function createLiveCricketTVTexture() {
  const [c, ctx] = createCanvas(256, 192);
  const tex = makeDataTexture(c, 1, 1, true);
  let lastDraw = -1;

  function update(elapsed) {
    if (lastDraw >= 0 && elapsed - lastDraw < 0.22) return;
    lastDraw = elapsed;

    // Night stadium backdrop + floodlight glow + green pitch
    const sky = ctx.createLinearGradient(0, 0, 0, 110);
    sky.addColorStop(0, '#091529');
    sky.addColorStop(1, '#1b3556');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 192);

    // Crowd stadium rim
    ctx.fillStyle = '#263a52';
    ctx.fillRect(0, 56, 256, 28);
    ctx.fillStyle = '#1f7a3e';
    ctx.fillRect(0, 84, 256, 108);

    // Cricket pitch strip
    ctx.fillStyle = '#c8aa74';
    ctx.beginPath();
    ctx.moveTo(106, 94);
    ctx.lineTo(150, 94);
    ctx.lineTo(176, 166);
    ctx.lineTo(80, 166);
    ctx.closePath();
    ctx.fill();

    // Moving batsman & bowler animation
    const swing = Math.sin(elapsed * 4.2);
    ctx.fillStyle = '#0f6a3c';
    ctx.fillRect(120 + swing * 4, 118, 10, 20);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(114 + Math.cos(elapsed * 3.1) * 14, 96, 8, 16);
    // Crease lines & stumps
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(122, 98, 2, 10);
    ctx.fillRect(126, 98, 2, 10);
    ctx.fillRect(130, 98, 2, 10);

    // Top LIVE pill
    ctx.fillStyle = 'rgba(185, 28, 28, 0.92)';
    ctx.fillRect(8, 8, 66, 22);
    if (Math.floor(elapsed * 2.5) % 2 === 0) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(20, 19, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVE', 29, 19);

    // Highlight SIX badge flash periodically
    if (Math.floor(elapsed * 0.45) % 4 === 0) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(184, 8, 62, 22);
      ctx.fillStyle = '#14532d';
      ctx.font = 'bold 13px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SIX! 6', 215, 19);
    }

    // Broadcast Score Ticker Bar at bottom
    ctx.fillStyle = 'rgba(8, 28, 22, 0.94)';
    ctx.fillRect(0, 158, 256, 34);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 158, 52, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BAN', 26, 176);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('148/3 (17.2) • LIVE', 62, 176);

    tex.needsUpdate = true;
  }

  update(0);
  return { tex, update };
}

export function createTongStallSignTexture(variant = 'main') {
  const cacheKey = `tong:${variant}`;
  if (cachedSignTextures.has(cacheKey)) return cachedSignTextures.get(cacheKey);
  const rng = createRng(variant.length * 733 + 8803);

  if (variant === 'counter' || variant === 'main') {
    const [c, ctx] = createCanvas(512, 128);
    // Painted dark-blue corrugated tin front panel with crisp hand-painted white Bengali lettering
    ctx.fillStyle = '#143354';
    ctx.fillRect(0, 0, 512, 128);
    for (let x = 0; x < 512; x += 14) {
      ctx.fillStyle = x % 28 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)';
      ctx.fillRect(x, 0, 7, 128);
    }
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, 502, 118);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(8, 8, 496, 22);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 12px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('★ সকাল-সন্ধ্যা টাটকা চা ও আড্ডার আসর ★', 256, 19);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 34px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('মামার চায়ের দোকান', 256, 60);

    ctx.fillStyle = '#fde047';
    ctx.font = '700 17px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('গরম চা • রুটি • বিস্কুট • কলা • সিঙ্গারা', 256, 99);
    const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
    cachedSignTextures.set(cacheKey, tex);
    return tex;
  }

  if (variant === 'price_tea' || variant === 'price_biscuit') {
    const [c, ctx] = createCanvas(256, 128);
    ctx.fillStyle = variant === 'price_tea' ? '#7c2d12' : '#0f5132';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 40px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText(variant === 'price_tea' ? 'চা ১০ টাকা' : 'বিস্কুট ৫ টাকা', 128, 66);
    const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
    cachedSignTextures.set(cacheKey, tex);
    return tex;
  }

  if (variant === 'clock') {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(128, 128, 112, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#111827';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90, i % 3 === 0 ? 6 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // 6:20 PM evening time
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128, 186);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(188, 162);
    ctx.stroke();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(84, 68);
    ctx.stroke();
    const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
    cachedSignTextures.set(cacheKey, tex);
    return tex;
  }

  if (variant === 'sugar_sack') {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#a68255';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(40,24,10,0.14)' : 'rgba(255,235,200,0.08)';
      ctx.fillRect(0, y, 256, 2);
    }
    for (let x = 0; x < 256; x += 6) {
      ctx.fillStyle = 'rgba(40,24,10,0.10)';
      ctx.fillRect(x, 0, 2, 256);
    }
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 62, 208, 130);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#14532d';
    ctx.font = '700 48px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('চিনি 1kg', 128, 118);
    ctx.fillStyle = '#7c2d12';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText('PURE REFINED SUGAR', 128, 166);
    const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
    cachedSignTextures.set(cacheKey, tex);
    return tex;
  }

  if (variant === 'chips_strip') {
    const [c, ctx] = createCanvas(128, 512);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 128, 512);
    const cols = ['#dc2626', '#f59e0b', '#16a34a', '#2563eb', '#db2777'];
    for (let i = 0; i < 5; i++) {
      const y = 8 + i * 100;
      ctx.fillStyle = cols[i];
      ctx.fillRect(10, y, 108, 90);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.strokeRect(12, y + 2, 104, 86);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(i % 2 === 0 ? 'CHIPS' : 'BISCUIT', 64, y + 38);
      ctx.fillStyle = '#fef08a';
      ctx.font = '700 16px "Hind Siliguri", Arial, sans-serif';
      ctx.fillText('১০৳', 64, y + 66);
    }
    const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
    cachedSignTextures.set(cacheKey, tex);
    return tex;
  }

  if (variant === 'newspaper') {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#ede6d6';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(12, 12, 232, 42);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 22px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('দৈনিক ঢাকা বার্তা', 128, 33);
    ctx.fillStyle = '#111827';
    ctx.font = '700 18px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText('ঢাকায় এডিস মশার তাণ্ডব!', 128, 74);
    ctx.fillStyle = '#475569';
    ctx.fillRect(16, 94, 104, 68);
    ctx.fillStyle = '#334155';
    for (let y = 96; y < 236; y += 14) {
      const startX = y < 170 ? 128 : 16;
      const w = y < 170 ? 110 : 224;
      ctx.fillRect(startX, y, w * (0.75 + rng() * 0.24), 6);
    }
    const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
    cachedSignTextures.set(cacheKey, tex);
    return tex;
  }

  if (variant === 'shop_pharmacy' || variant === 'shop_mudi' || variant === 'shop_laundry') {
    const [c, ctx] = createCanvas(512, 192);
    const bg = variant === 'shop_pharmacy' ? '#0f5132' : variant === 'shop_mudi' ? '#1e3a8a' : '#6b1d2f';
    const sub = variant === 'shop_pharmacy'
      ? 'ওষুধ • ফার্স্ট এইড • মশার কয়েল'
      : variant === 'shop_mudi'
        ? 'চাল • ডাল • তেল • নিত্যপ্রয়োজনীয়'
        : 'ইস্ত্রি • ওয়াশ • শার্ট-প্যান্ট সেলাই';
    const title = variant === 'shop_pharmacy'
      ? 'বিসমিল্লাহ ফার্মেসি'
      : variant === 'shop_mudi'
        ? 'মায়ের দোয়া মুদি দোকান'
        : 'ঢাকা লন্ড্রি ও টেইলার্স';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 176);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 44px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText(title, 256, 76);
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 24px "Hind Siliguri", Arial, sans-serif';
    ctx.fillText(sub, 256, 138);
    const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
    cachedSignTextures.set(cacheKey, tex);
    return tex;
  }

  const [c, ctx] = createCanvas(512, 256);
  ctx.fillStyle = '#0f3d2c';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(16, 16, 480, 56);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef08a';
  ctx.font = '700 32px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText('বিসমিল্লাহ স্টোর & ভ্যারাইটি', 256, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText('চা খাইতে খাইতে দেশ উদ্ধার!', 256, 132);
  ctx.fillStyle = '#fde047';
  ctx.font = '700 26px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText('ঠাণ্ডা পানীয় • পান-সুপারি • কেক', 256, 198);
  const tex = markCachedTex(makeDataTexture(c, 1, 1, true));
  cachedSignTextures.set(cacheKey, tex);
  return tex;
}
