import * as THREE from 'three';
import { mat, mesh, box, cyl, rod, at, rng } from '../util.js';
import { wallFrame } from './room.js';
import { photo, wood, spine, SPINES } from '../assets.js';

const WOOD = 0x3b2a20;

function shelfUnit(width, height, depth, shelfYs) {
  const g = new THREE.Group();
  const m = wood(WOOD, { repeat: [1, 3], roughness: 0.85 });
  // Shelves run sideways, so their grain does too.
  const shelfMat = wood(WOOD, { across: true, roughness: 0.85 });
  const t = 0.02;
  g.add(at(box(t, height, depth, m, {}, { shadow: true }), -width / 2 + t / 2, height / 2, depth / 2));
  g.add(at(box(t, height, depth, m, {}, { shadow: true }), width / 2 - t / 2, height / 2, depth / 2));
  g.add(at(box(width, height, 0.01, m), 0, height / 2, 0.005));
  for (const y of [...shelfYs, height - t / 2]) g.add(at(box(width - 2 * t, t, depth, shelfMat), 0, y, depth / 2));
  return g;
}

// Books as one instanced mesh per shelf unit.
function books(slots, seed) {
  const r = rng(seed);
  const items = [];
  for (const { x0, x1, y, depth, max = 0.3 } of slots) {
    let x = x0;
    while (x < x1 - 0.02) {
      const t = 0.018 + r() * 0.035;
      if (x + t > x1) break;
      const h = Math.min(max, 0.17 + r() * 0.12);
      const lean = r() < 0.06 ? 0.15 : 0;
      items.push({ x: x + t / 2, y: y + h / 2, z: depth / 2 + 0.01, w: t, h, d: Math.min(depth - 0.04, 0.15 + r() * 0.08), lean });
      x += t + (r() < 0.08 ? 0.04 : 0.002);
    }
  }
  // Photographed spines, dealt like cards so neighbors don't match. Each
  // titled book appears once; the plain ones go around again as needed.
  const all = SPINES.covers.map((_, i) => i);
  const plain = all.filter((i) => !SPINES.titled.includes(i));
  let deck = [];
  let deals = 0;
  for (const b of items) {
    if (!deck.length) deck = shuffle(deals++ ? plain : all, r);
    b.variant = deck.pop();
    b.shade = 0.8 + r() * 0.2; // some have seen more sun than others
  }
  const g = new THREE.Group();
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const color = new THREE.Color();
  const pages = mat(0xe9e2d0, { roughness: 0.9 });
  for (const v of all) {
    const mine = items.filter((b) => b.variant === v);
    if (!mine.length) continue;
    const cover = mat(SPINES.covers[v], { roughness: 0.8 });
    const front = mat(0xffffff, { roughness: 0.85, map: spine(v) });
    // Box faces: +x, -x, +y, -y, +z (the spine), -z.
    const im = new THREE.InstancedMesh(geometry, [cover, cover, pages, pages, front, cover], mine.length);
    mine.forEach((b, i) => {
      q.setFromEuler(new THREE.Euler(0, 0, b.lean));
      m4.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.w, b.h, b.d));
      im.setMatrixAt(i, m4);
      im.setColorAt(i, color.setScalar(b.shade));
    });
    im.receiveShadow = true;
    g.add(im);
  }
  return g;
}

function shuffle(list, r) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function turntable() {
  const g = new THREE.Group();
  g.add(at(box(0.42, 0.08, 0.32, wood(0x8a5a34, { across: true, roughness: 0.7 })), 0, 0.04, 0));
  g.add(at(box(0.42, 0.006, 0.32, 0x1a1a1e, { roughness: 0.3 }), 0, 0.083, 0));
  const platter = new THREE.Group();
  platter.position.set(-0.04, 0.09, 0);
  platter.add(cyl(0.145, 0.145, 0.012, 0x8d9095, { metalness: 0.8, roughness: 0.3 }, 40));
  platter.add(at(cyl(0.14, 0.14, 0.004, 0x0b0b0d, { roughness: 0.25 }, 40), 0, 0.008, 0));
  const label = cyl(0.045, 0.045, 0.005, 0xa78bfa, { roughness: 0.6 }, 24);
  platter.add(at(label, 0, 0.009, 0));
  platter.add(at(box(0.02, 0.006, 0.006, 0xffffff), 0.025, 0.012, 0)); // so you can see it spin
  g.add(platter);
  // Tonearm on a pivot.
  const pivot = new THREE.Group();
  pivot.position.set(0.15, 0.09, -0.1);
  pivot.add(cyl(0.018, 0.018, 0.03, 0xb9bcc2, { metalness: 0.8 }, 12));
  const arm = rod([0, 0.025, 0], [-0.04, 0.025, 0.2], 0.004, 0xd6d8dc, { metalness: 0.8 });
  pivot.add(arm);
  pivot.add(at(box(0.015, 0.012, 0.03, 0x111111), -0.04, 0.02, 0.2));
  pivot.rotation.y = 0.35;
  g.add(pivot);
  return { group: g, platter, pivot };
}

export function buildShelves(scene) {
  const out = {};

  // Tall bookshelf on the south wall. Wall-local x is -world x.
  const south = wallFrame('south');
  scene.add(south);
  const tall = shelfUnit(0.8, 1.85, 0.3, [0.03, 0.42, 0.79, 1.16, 1.5]);
  tall.position.x = 0.85;
  tall.rotation.y = -0.015;
  south.add(tall);
  out.books = [];
  tall.add(
    books(
      [
        { x0: 0.07, x1: 0.38, y: 0.8, depth: 0.3 },
        { x0: -0.38, x1: 0.38, y: 1.17, depth: 0.3 },
        { x0: -0.38, x1: 0.2, y: 1.51, depth: 0.3 },
      ],
      41,
    ),
  );
  out.books.push(tall.children.at(-1));
  // A modest number of books: the rest of the shelf is music.
  const cardboard = mat(0x2a2622, { roughness: 0.9 });
  const spines = mat(0xffffff, { map: photo('records'), roughness: 0.8 });
  const sleeves = mesh(new THREE.BoxGeometry(0.62, 0.32, 0.28), [cardboard, cardboard, cardboard, cardboard, spines, cardboard]);
  tall.add(at(sleeves, -0.05, 0.04 + 0.16, 0.15));
  const tt = turntable();
  tt.group.position.set(-0.15, 0.8, 0.16);
  tall.add(tt.group);
  out.records = { objects: [sleeves, tt.group], platter: tt.platter, arm: tt.pivot };

  // Starry Night print leaning on top.
  const starry = mesh(new THREE.PlaneGeometry(0.5, 0.39), mat(0xffffff, { map: photo('starry-night'), roughness: 0.6 }));
  const starryFrame = box(0.54, 0.43, 0.02, 0x15120f);
  const lean = new THREE.Group();
  lean.add(starryFrame, at(starry, 0, 0, 0.011));
  lean.position.set(0.85, 1.85 + 0.2, 0.08);
  lean.rotation.x = -0.12;
  south.add(lean);

  // Small bookshelf on the west wall, with the lava lamp and globe on top.
  const west = wallFrame('west');
  scene.add(west);
  // Tall and narrow, so the lava lamp sits up between the hex panels.
  const small = shelfUnit(0.6, 1.62, 0.28, [0.03, 0.36, 0.69, 1.0, 1.31]);
  small.position.x = -0.2;
  small.rotation.y = 0.03;
  west.add(small);
  small.add(
    books(
      [
        { x0: -0.27, x1: 0.27, y: 0.04, depth: 0.28, max: 0.31 },
        { x0: -0.27, x1: 0.1, y: 0.37, depth: 0.28 },
        { x0: -0.1, x1: 0.27, y: 0.7, depth: 0.28 },
        { x0: -0.27, x1: 0.05, y: 1.01, depth: 0.28 },
        { x0: -0.05, x1: 0.27, y: 1.32, depth: 0.28, max: 0.28 },
      ],
      43,
    ),
  );
  out.books.push(small.children.at(-1));
  const globe = new THREE.Group();
  globe.add(cyl(0.05, 0.06, 0.02, 0x3a2a1a));
  globe.add(rod([0, 0.01, 0], [0, 0.12, 0], 0.006, 0x8a6d3a, { metalness: 0.6 }));
  globe.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), mat(0xffffff, { map: photo('globe'), roughness: 0.6 })), 0, 0.2, 0));
  globe.position.set(0.18, 0.37, 0.14);
  small.add(globe);
  // Hats, because the real shelf has them.
  const hat = new THREE.Group();
  hat.add(cyl(0.16, 0.16, 0.01, 0x8a3b3b, {}, 24));
  hat.add(at(cyl(0.08, 0.095, 0.1, 0x8a3b3b, {}, 24), 0, 0.05, 0));
  hat.position.set(-0.12, 1.631, 0.14);
  hat.rotation.z = 0.05;
  small.add(hat);

  out.lavaAnchor = { frame: west, u: -0.2 + 0.16, y: 1.63, z: 0.15 };
  return out;
}
