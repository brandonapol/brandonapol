import * as THREE from 'three';
import { mat, mesh, box, cyl, rod, at } from '../util.js';
import { wallFrame } from './room.js';
import { skiTopsheet } from '../textures.js';
import { woodGrain, weave } from '../surfaces.js';

// A wooden pallet stood up flat against the wall, planks running across.
function pallet(w, h) {
  const g = new THREE.Group();
  const { map, bumpMap } = woodGrain(9);
  const across = (t) => Object.assign(t.clone(), { rotation: Math.PI / 2, center: new THREE.Vector2(0.5, 0.5) });
  const grain = { map: across(map), bumpMap: across(bumpMap), bumpScale: 0.8, roughness: 0.9 };
  const boards = [mat(0xa58560, grain), mat(0x8d6d48, grain), mat(0x9a7a52, grain)];
  for (const x of [-w / 2 + 0.05, 0, w / 2 - 0.05]) g.add(at(box(0.08, h, 0.07, 0x6e5536, { roughness: 0.9 }), x, h / 2, 0.035));
  const planks = 7;
  const ph = h / planks - 0.035;
  for (let i = 0; i < planks; i++) {
    const plank = box(w, ph, 0.02, boards[i % 3]);
    plank.position.set((i % 2 ? 0.01 : -0.008), i * (h / planks) + ph / 2 + 0.02, 0.08);
    plank.rotation.z = (i % 3 - 1) * 0.004;
    g.add(plank);
  }
  return g;
}

// A modern technical ice tool, profiled in the wall plane: bent shaft, rubber
// grip with a pinky rest, and a drooping toothed pick with a small hammer.
function iceTool(shaftColor) {
  const g = new THREE.Group();
  const steel = mat(0xa7acb3, { metalness: 0.9, roughness: 0.3 });
  const rubber = mat(0x18181b, { roughness: 0.8 });
  const shaftMat = mat(shaftColor, { metalness: 0.5, roughness: 0.35 });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.035, 0.07, 0),
    new THREE.Vector3(0.05, 0.16, 0),
    new THREE.Vector3(0.03, 0.3, 0),
    new THREE.Vector3(0.0, 0.44, 0),
    new THREE.Vector3(-0.005, 0.52, 0),
  ]);
  g.add(mesh(new THREE.TubeGeometry(curve, 40, 0.011, 8), shaftMat));
  // Grip and pinky rest.
  const grip = new THREE.CatmullRomCurve3(curve.getPoints(40).slice(0, 12));
  g.add(mesh(new THREE.TubeGeometry(grip, 12, 0.016, 8), rubber));
  const rest = box(0.05, 0.018, 0.026, rubber);
  rest.position.set(0.02, -0.005, 0);
  rest.rotation.z = 0.25;
  g.add(rest);
  g.add(at(box(0.012, 0.03, 0.02, steel), -0.004, -0.02, 0)); // spike

  // Head.
  g.add(at(box(0.035, 0.07, 0.024, steel), -0.005, 0.53, 0));
  // Pick: arched top edge, teeth along the bottom.
  const s = new THREE.Shape();
  s.moveTo(0.012, 0.56);
  s.quadraticCurveTo(0.12, 0.56, 0.21, 0.46);
  s.lineTo(0.2, 0.445);
  const teeth = 9;
  for (let i = 0; i <= teeth; i++) {
    const t = i / teeth;
    const x = 0.2 - t * 0.19;
    const y = 0.445 + Math.sin(t * Math.PI * 0.5) * 0.065 - 0.008 * (1 - t);
    s.lineTo(x, y - (i % 2 ? 0.012 : 0));
  }
  s.lineTo(0.012, 0.52);
  s.closePath();
  const pick = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }), steel);
  pick.position.z = -0.003;
  g.add(pick);
  // Hammer on the back.
  g.add(at(box(0.05, 0.03, 0.022, steel), -0.045, 0.545, 0));
  return g;
}

export function pack(color, w = 0.32, h = 0.5, d = 0.2) {
  const g = new THREE.Group();
  const fabric = { roughness: 0.85, ...weave(), bumpScale: 0.5 };
  const body = box(w, h, d, color, fabric);
  body.position.y = h / 2;
  g.add(body);
  g.add(at(box(w * 0.8, h * 0.35, 0.06, color, fabric), 0, h * 0.35, d / 2 + 0.02));
  g.add(at(box(w * 0.9, 0.08, d, 0x1a1a1a), 0, h + 0.03, 0));
  for (const x of [-w / 3, w / 3]) g.add(at(box(0.03, h * 0.8, 0.01, 0x111111), x, h * 0.5, -d / 2 - 0.005)); // straps
  return g;
}

export function bike(frameColor) {
  const g = new THREE.Group();
  const tire = mat(0x111114, { roughness: 0.9 });
  const rim = mat(0x3a3a40, { metalness: 0.6 });
  const R = 0.34;
  for (const x of [-0.53, 0.55]) {
    const wheel = mesh(new THREE.TorusGeometry(R, 0.035, 8, 32), tire);
    wheel.position.set(x, R + 0.035, 0);
    g.add(wheel);
    const inner = mesh(new THREE.TorusGeometry(R - 0.04, 0.008, 6, 32), rim);
    inner.position.copy(wheel.position);
    g.add(inner);
    g.add(at(cyl(0.025, 0.025, 0.1, 0x2a2a30, {}, 10), x, R + 0.035, 0).rotateX(Math.PI / 2));
  }
  const y = R + 0.035;
  const pts = {
    rear: [-0.53, y, 0],
    front: [0.55, y, 0],
    bb: [-0.05, y - 0.05, 0],
    seat: [-0.2, y + 0.45, 0],
    headTop: [0.36, y + 0.48, 0],
    headBot: [0.4, y + 0.34, 0],
  };
  const tubes = [
    ['bb', 'seat'],
    ['bb', 'headBot'],
    ['seat', 'headTop'],
    ['headTop', 'headBot'],
    ['rear', 'bb'],
    ['rear', 'seat'],
    ['headBot', 'front'],
  ];
  for (const [a, b] of tubes) g.add(rod(pts[a], pts[b], 0.02, frameColor, { metalness: 0.3, roughness: 0.4 }));
  g.add(rod(pts.seat, [-0.24, y + 0.58, 0], 0.012, 0x222222));
  g.add(at(box(0.22, 0.04, 0.08, 0x111111), -0.25, y + 0.6, 0));
  g.add(rod([0.35, y + 0.55, -0.32], [0.35, y + 0.55, 0.32], 0.012, 0x222222));
  g.add(rod(pts.headTop, [0.35, y + 0.55, 0], 0.016, 0x222222));
  const ring = mesh(new THREE.TorusGeometry(0.08, 0.008, 6, 24), mat(0x2a2a2e, { metalness: 0.7 }));
  ring.position.set(...pts.bb);
  ring.position.z = 0.04;
  g.add(ring);
  // Bikepacking bags: frame bag, seat roll, bar roll.
  const bag = box(0.3, 0.18, 0.06, 0x1d1d22, { roughness: 0.9 });
  bag.position.set(0.12, y + 0.26, 0);
  bag.rotation.z = 0.12;
  g.add(bag);
  g.add(at(cyl(0.06, 0.06, 0.28, 0x1d1d22, { roughness: 0.9 }, 12), -0.38, y + 0.6, 0).rotateZ(1.3));
  g.add(at(cyl(0.07, 0.07, 0.4, 0x23262a, { roughness: 0.9 }, 12), 0.42, y + 0.5, 0).rotateX(Math.PI / 2));
  return g;
}

// One ski as a swept cross-section: sidecut along its length, a turned-up
// tip and a small tail kick. Local y runs tail (0) to tip (length); the top
// sheet faces +z, the base faces -z.
function skiGeometry(length = 1.8) {
  const N = 48;
  const thick = 0.016;
  const width = (t) => 0.082 + 0.03 * Math.abs(t - 0.45) ** 1.6 * (t > 0.45 ? 1.4 : 1); // waist near the boot
  const curve = (t) => {
    // Centerline (y, z) and its tangent angle.
    const tip = Math.max(0, (t - 0.86) / 0.14);
    const tail = Math.max(0, (0.05 - t) / 0.05);
    return { y: t * length, z: 0.09 * tip ** 2 + 0.025 * tail ** 2 };
  };
  const pos = [];
  const uv = [];
  const index = [];
  const groups = [];
  // Faces: 0 top, 1 base, 2 left, 3 right. Each gets its own vertex rows.
  const corner = (t, side, up) => {
    const c = curve(t);
    return [side * width(t) / 2, c.y, c.z + (up ? thick / 2 : -thick / 2)];
  };
  const faces = [
    [(t) => corner(t, -1, true), (t) => corner(t, 1, true)],
    [(t) => corner(t, 1, false), (t) => corner(t, -1, false)],
    [(t) => corner(t, -1, false), (t) => corner(t, -1, true)],
    [(t) => corner(t, 1, true), (t) => corner(t, 1, false)],
  ];
  faces.forEach(([a, b], f) => {
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      pos.push(...a(t), ...b(t));
      uv.push(0, t, 1, t);
    }
    const start = index.length;
    for (let i = 0; i < N; i++) {
      const k = base + i * 2;
      index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    groups.push([start, index.length - start, f === 0 ? 0 : 1]);
  });
  // Caps at the tail and tip.
  for (const t of [0, 1]) {
    const base = pos.length / 3;
    pos.push(...corner(t, -1, true), ...corner(t, 1, true), ...corner(t, 1, false), ...corner(t, -1, false));
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    const start = index.length;
    if (t === 0) index.push(base, base + 2, base + 1, base, base + 3, base + 2);
    else index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    groups.push([start, 6, 1]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  for (const [start, count, m] of groups) geo.addGroup(start, count, m);
  geo.computeVertexNormals();
  return { geometry: geo, curve, length };
}

function binding(y) {
  const g = new THREE.Group();
  const dark = mat(0x18191c, { roughness: 0.4, metalness: 0.3 });
  const accent = mat(0x5d636b, { roughness: 0.35, metalness: 0.6 });
  g.add(at(box(0.07, 0.085, 0.04, dark), 0, y + 0.17, 0.028)); // toe piece
  g.add(at(box(0.05, 0.03, 0.03, accent), 0, y + 0.2, 0.05));
  g.add(at(box(0.07, 0.11, 0.05, dark), 0, y - 0.16, 0.033)); // heel piece
  g.add(at(box(0.05, 0.05, 0.03, accent), 0, y - 0.13, 0.065)); // heel lever
  g.add(at(box(0.06, 0.24, 0.006, accent), 0, y, 0.011)); // track plate
  return g;
}

function skiPole(length = 1.25) {
  const g = new THREE.Group();
  g.add(at(cyl(0.008, 0.006, length, 0x9aa3ad, { roughness: 0.3, metalness: 0.8 }, 8), 0, length / 2, 0));
  g.add(at(cyl(0.017, 0.015, 0.16, 0x1b1d21, { roughness: 0.8 }, 10), 0, length - 0.06, 0)); // grip
  g.add(at(cyl(0.045, 0.045, 0.008, 0x1b1d21, { roughness: 0.8 }, 14), 0, 0.09, 0)); // basket
  return g;
}

function skis() {
  const g = new THREE.Group();
  const { geometry, curve, length } = skiGeometry(1.8);
  const top = new THREE.MeshStandardMaterial({ map: skiTopsheet(), roughness: 0.35 });
  const base = mat(0x15171a, { roughness: 0.6 });
  for (const dx of [-0.055, 0.055]) {
    const ski = new THREE.Group();
    const m = mesh(geometry, [top, base], { shadow: true });
    ski.add(m);
    const b = binding(0.44 * length);
    b.position.z = curve(0.44).z;
    ski.add(b);
    ski.position.x = dx;
    ski.rotation.z = dx * 0.25;
    g.add(ski);
  }
  // Leaned back against the wall: tails out on the floor, tips at the wall.
  g.rotation.x = -0.16;

  for (const [dx, lean] of [[-0.16, 0.06], [-0.19, 0.02]]) {
    const p = skiPole();
    p.position.set(dx, 0, 0.2);
    p.rotation.x = -0.12;
    p.rotation.z = lean;
    g.add(p);
  }
  return g;
}

// The gear corner on the south wall (wall-local x is -world x): a pallet
// against the wall with packs hung on it, ice tools above, a bike in front.
export function buildGear(scene) {
  const south = wallFrame('south');
  scene.add(south);
  const gear = new THREE.Group();
  south.add(gear);

  const p = pallet(0.95, 1.15);
  p.position.set(-0.72, 0, 0.005);
  p.rotation.z = 0.012;
  gear.add(p);

  // Packs hung off the pallet, boots on the floor below.
  const big = pack(0x2b2f2a, 0.32, 0.52, 0.16);
  big.position.set(-0.98, 0.55, 0.19);
  big.rotation.z = -0.04;
  gear.add(big);
  const vest = pack(0x3e5a3a, 0.24, 0.34, 0.12);
  vest.position.set(-0.5, 0.68, 0.17);
  vest.rotation.z = 0.06;
  gear.add(vest);
  for (const [u, r] of [[-0.62, 0.1], [-0.72, -0.15]]) {
    const boot = box(0.1, 0.24, 0.28, 0x2a2a2e);
    boot.position.set(u, 0.12, 0.3);
    boot.rotation.y = r;
    gear.add(boot);
  }

  // Ice tools hung by their picks, leaning out, picks facing each other.
  const left = iceTool(0xd9782b);
  left.position.set(-0.36, 1.38, 0.03);
  left.scale.x = -1;
  left.rotation.z = -0.1;
  gear.add(left);
  const right = iceTool(0x8a8f98);
  right.position.set(-1.12, 1.36, 0.03);
  right.rotation.z = 0.13;
  gear.add(right);

  const b = bike(0x23272e);
  b.position.set(-0.62, 0, 0.5);
  b.rotation.y = 0.04;
  b.rotation.x = -0.05;
  gear.add(b);

  const s = skis();
  s.position.set(0.28, 0, 0.32);
  gear.add(s);

  return { gear, frame: south };
}
