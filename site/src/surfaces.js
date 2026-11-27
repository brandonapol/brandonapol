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

// Pebbled leather for the chair.
export function leather() {
  return cached('leather', () => {
    const S = 256;
    const cells = periodicNoise(S, S, 31, [[40, 40, 1], [80, 80, 0.5]]);
    const pebble = cells.map((v) => Math.min(1, Math.max(0, (v - 0.35) * 2.2)));
    return { bumpMap: toTexture(grayCanvas(S, S, pebble), { color: false, repeat: [6, 6] }) };
  });
}

// Rotomolded plastic, like a hard cooler: a fine, even orange-peel grain.
export function rotomold() {
  return cached('rotomold', () => {
    const S = 256;
    const v = periodicNoise(S, S, 81, [[96, 96, 1], [48, 48, 0.5], [6, 6, 0.25]]);
    return { bumpMap: toTexture(grayCanvas(S, S, v), { color: false, repeat: [5, 5] }) };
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

// Rug pile: fine fibers that break up the flat print.
export function rugPile() {
  return cached('rug-pile', () => {
    const S = 256;
    const v = periodicNoise(S, S, 71, [[128, 128, 1], [32, 32, 0.4]]);
    return { bumpMap: toTexture(grayCanvas(S, S, v), { color: false, repeat: [4, 6] }) };
  });
}
