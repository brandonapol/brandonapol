import * as THREE from 'three';
import { rng } from './util.js';

// Generated surface detail: paint, wood grain, leather, fabric, book spines.
// Color maps are near-white so a material's `color` still sets the hue;
// bump and roughness maps are linear data. Everything tiles and is cached,
// so a surface used on twenty meshes costs one texture.

const cache = new Map();
function cached(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

function toTexture(canvas, { color = true, repeat = [1, 1] } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
}

// Tileable value noise: sum of octaves, each a periodic lattice with smooth
// interpolation. `octaves` is [[cellsX, cellsY, amplitude], ...]. Returns 0..1.
export function periodicNoise(w, h, seed, octaves) {
  const out = new Float32Array(w * h);
  const r = rng(seed);
  let total = 0;
  for (const [cx, cy, amp] of octaves) {
    total += amp;
    const lattice = Float32Array.from({ length: cx * cy }, r);
    // Per column: the two lattice columns it falls between and the eased
    // weight, so the inner loop is lookups and lerps.
    const i0 = new Int32Array(w);
    const i1 = new Int32Array(w);
    const tx = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      const fx = (x / w) * cx;
      const i = Math.floor(fx);
      const t = fx - i;
      i0[x] = i % cx;
      i1[x] = (i + 1) % cx;
      tx[x] = t * t * (3 - 2 * t);
    }
    for (let y = 0; y < h; y++) {
      const fy = (y / h) * cy;
      const j = Math.floor(fy);
      let ty = fy - j;
      ty = ty * ty * (3 - 2 * ty);
      const row0 = (j % cy) * cx;
      const row1 = ((j + 1) % cy) * cx;
      const base = y * w;
      for (let x = 0; x < w; x++) {
        const a0 = lattice[row0 + i0[x]];
        const b0 = lattice[row1 + i0[x]];
        const a = a0 + (lattice[row0 + i1[x]] - a0) * tx[x];
        const b = b0 + (lattice[row1 + i1[x]] - b0) * tx[x];
        out[base + x] += (a + (b - a) * ty) * amp;
      }
    }
  }
  for (let k = 0; k < out.length; k++) out[k] /= total;
  return out;
}

// Paint a grayscale canvas from a value function (0..1 → lo..hi).
function grayCanvas(w, h, values, lo = 0, hi = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h);
  for (let k = 0; k < values.length; k++) {
    const v = Math.round((lo + (hi - lo) * values[k]) * 255);
    img.data[k * 4] = img.data[k * 4 + 1] = img.data[k * 4 + 2] = v;
    img.data[k * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// Painted drywall: soft blotches in the color map, fine orange peel in the
// bump. Wall UVs are in meters, so one tile covers a square meter.
export function drywall() {
  return cached('drywall', () => {
    const S = 256;
    const tone = periodicNoise(S, S, 11, [[3, 3, 1], [8, 8, 0.6], [24, 24, 0.25]]);
    const peel = periodicNoise(S, S, 12, [[64, 64, 1], [128, 128, 0.7]]);
    return {
      map: toTexture(grayCanvas(S, S, tone, 0.9, 1)),
      bumpMap: toTexture(grayCanvas(S, S, peel), { color: false }),
    };
  });
}

// Wood grain running along v: long streaks, a few knots, near-white so the
// material's color sets the species. One tile is about half a meter.
export function woodGrain(seed = 5) {
  return cached(`wood-${seed}`, () => {
    const W = 256;
    const H = 512;
    const streaks = periodicNoise(W, H, seed, [[48, 3, 1], [96, 6, 0.5], [12, 2, 0.6]]);
    const r = rng(seed + 100);
    const knots = Array.from({ length: 2 }, () => [r() * W, r() * H, 6 + r() * 8]);
    const v = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        // Bend the grain around knots.
        let bend = 0;
        let ring = 0;
        for (const [kx, ky, kr] of knots) {
          const d = Math.hypot(x - kx, (y - ky) * 0.5);
          bend += (kr * 40) / (d * d + 60);
          if (d < kr * 1.4) ring = Math.max(ring, 0.5 + 0.5 * Math.sin(d * 1.3));
        }
        const s = streaks[y * W + ((Math.floor(x + bend * 8) % W) + W) % W];
        const lines = 0.5 + 0.5 * Math.sin((x + bend * 10 + s * 30) * 0.45);
        v[y * W + x] = Math.min(1, 0.55 * s + 0.3 * lines ** 3 + 0.4 * ring);
      }
    }
    const inverted = v.map((a) => 1 - a);
    return {
      map: toTexture(grayCanvas(W, H, inverted, 0.62, 1)),
      bumpMap: toTexture(grayCanvas(W, H, inverted), { color: false }),
    };
  });
}

// Floor planks: per-plank tone, grain, seams, plus matching roughness and
// bump so the light catches some boards and not others.
export function floorPlanks() {
  return cached('planks', () => {
    const S = 1024;
    const r = rng(7);
    const grain = periodicNoise(256, 256, 21, [[64, 4, 1], [128, 8, 0.5]]);
    const make = () => {
      const c = document.createElement('canvas');
      c.width = c.height = S;
      return [c, c.getContext('2d')];
    };
    const [colorC, color] = make();
    const [roughC, rough] = make();
    const [bumpC, bump] = make();
    bump.fillStyle = '#fff';
    bump.fillRect(0, 0, S, S);

    // A grain tile to stamp into each plank, tinted per plank.
    const grainC = grayCanvas(256, 256, grain, 0, 1);

    const rows = 14;
    const rowH = S / rows;
    for (let i = 0; i < rows; i++) {
      let x = -r() * 400;
      while (x < S) {
        const len = 260 + r() * 420;
        const shade = 118 + r() * 44;
        const warm = 0.58 + r() * 0.06;
        color.fillStyle = `rgb(${shade}, ${shade * warm}, ${shade * 0.33})`;
        color.fillRect(x, i * rowH, len, rowH);
        color.save();
        color.globalAlpha = 0.22;
        color.globalCompositeOperation = 'multiply';
        color.drawImage(grainC, r() * 128, r() * 128, 128, 40, x, i * rowH, len, rowH);
        color.restore();
        // An occasional knot.
        if (r() < 0.25) {
          const kx = x + r() * len;
          const ky = i * rowH + rowH * (0.3 + r() * 0.4);
          const kg = color.createRadialGradient(kx, ky, 0, kx, ky, 9);
          kg.addColorStop(0, 'rgba(50,25,10,0.7)');
          kg.addColorStop(1, 'rgba(50,25,10,0)');
          color.fillStyle = kg;
          color.beginPath();
          color.ellipse(kx, ky, 14, 6, 0, 0, Math.PI * 2);
          color.fill();
        }
        const gloss = 90 + r() * 70;
        rough.fillStyle = `rgb(${gloss},${gloss},${gloss})`;
        rough.fillRect(x, i * rowH, len, rowH);
        // End seams.
        color.fillStyle = 'rgba(30,15,5,0.5)';
        color.fillRect(x, i * rowH, 2, rowH);
        bump.fillStyle = '#000';
        bump.fillRect(x, i * rowH, 2, rowH);
        x += len;
      }
      color.fillStyle = 'rgba(30,15,5,0.45)';
      color.fillRect(0, i * rowH, S, 2);
      bump.fillStyle = '#000';
      bump.fillRect(0, i * rowH, S, 2);
      rough.fillStyle = '#e0e0e0';
      rough.fillRect(0, i * rowH, S, 2);
    }
    return {
      map: toTexture(colorC, { repeat: [2, 2] }),
      roughnessMap: toTexture(roughC, { color: false, repeat: [2, 2] }),
      bumpMap: toTexture(bumpC, { color: false, repeat: [2, 2] }),
    };
  });
}

// Pebbled leather for the chair.
export function leather() {
  return cached('leather', () => {
    const S = 256;
    const cells = periodicNoise(S, S, 31, [[40, 40, 1], [80, 80, 0.5]]);
    const pebble = cells.map((v) => Math.min(1, Math.max(0, (v - 0.35) * 2.2)));
    return { bumpMap: toTexture(grayCanvas(S, S, pebble), { color: false, repeat: [6, 6] }) };
  });
}

// Woven nylon for packs: a tight crosshatch with some slub.
export function weave() {
  return cached('weave', () => {
    const S = 128;
    const slub = periodicNoise(S, S, 41, [[8, 8, 1]]);
    const v = new Float32Array(S * S);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const warp = Math.sin((x / S) * Math.PI * 2 * 32) * 0.5 + 0.5;
        const weft = Math.sin((y / S) * Math.PI * 2 * 32) * 0.5 + 0.5;
        const over = ((x >> 2) + (y >> 2)) % 2 ? warp : weft;
        v[y * S + x] = 0.7 * over + 0.3 * slub[y * S + x];
      }
    }
    return {
      map: toTexture(grayCanvas(S, S, v, 0.82, 1), { repeat: [3, 3] }),
      bumpMap: toTexture(grayCanvas(S, S, v), { color: false, repeat: [3, 3] }),
    };
  });
}

// Book spines, near-white so instance colors tint them. A few designs, so
// a shelf doesn't look stamped out. The spine faces +z on a box, which maps
// the full texture; tops and sides get the same texture but are barely seen.
export function bookSpine(variant) {
  return cached(`spine-${variant}`, () => {
    const W = 64;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const r = rng(50 + variant);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, W, H);
    // Cloth/paper texture.
    const n = periodicNoise(W, H, 60 + variant, [[16, 64, 1]]);
    const img = g.getImageData(0, 0, W, H);
    for (let k = 0; k < n.length; k++) {
      const d = (n[k] - 0.5) * 22;
      img.data[k * 4] += d;
      img.data[k * 4 + 1] += d;
      img.data[k * 4 + 2] += d;
    }
    g.putImageData(img, 0, 0);
    const ink = 'rgba(20,16,12,0.55)';
    const foil = 'rgba(255,236,170,0.95)';
    const style = variant % 4;
    if (style === 0) {
      // Two bands top and bottom, title in between.
      g.fillStyle = ink;
      g.fillRect(0, 18, W, 8);
      g.fillRect(0, H - 34, W, 8);
    } else if (style === 1) {
      // A colored block at the top with the title, like a paperback.
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(0, 0, W, 70);
    } else if (style === 2) {
      // Gilt lines.
      g.fillStyle = foil;
      for (const y of [14, 20, H - 26, H - 20]) g.fillRect(0, y, W, 2);
    }
    // Title and author as bars along the spine.
    g.fillStyle = style === 2 ? foil : style === 1 ? 'rgba(255,255,255,0.85)' : ink;
    const titleY = style === 1 ? 14 : 48 + r() * 30;
    const titleLen = 70 + r() * 70;
    g.fillRect(W / 2 - 5, titleY, 10, titleLen);
    g.fillRect(W / 2 - 3, titleY + titleLen + 14, 6, 26 + r() * 20);
    // Publisher mark at the foot.
    g.beginPath();
    g.arc(W / 2, H - 12, 5, 0, Math.PI * 2);
    g.fill();
    const t = toTexture(c);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}

// Rug pile: fine fibers that break up the flat print.
export function rugPile() {
  return cached('rug-pile', () => {
    const S = 256;
    const v = periodicNoise(S, S, 71, [[128, 128, 1], [32, 32, 0.4]]);
    return { bumpMap: toTexture(grayCanvas(S, S, v), { color: false, repeat: [4, 6] }) };
  });
}
