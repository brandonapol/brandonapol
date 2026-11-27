import * as THREE from 'three';
import { mat, mesh, box, rbox, cyl, rod, at } from '../util.js';
import { wallFrame } from './room.js';
import { woodGrain, weave } from '../surfaces.js';
import { prop } from '../assets.js';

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

// Packs and boots are generated models, stood on the floor at a real height.
export const pack = prop;

// A hardtail mountain bike loaded for bikepacking. Built in the x-y plane,
// front wheel toward +x: spoked wheels with disc rotors, a diamond frame
// with paired stays and fork legs, a drivetrain, cockpit and three bags.
export function bike(frameColor) {
  const g = new THREE.Group();
  const R = 0.335; // rim radius
  const TIRE = 0.03;
  const y = R + TIRE;
  const rubber = mat(0x101012, { roughness: 0.95 });
  const alloy = mat(0x2c2d32, { metalness: 0.7, roughness: 0.45 });
  const steel = mat(0x8d9197, { metalness: 0.9, roughness: 0.4 });
  const paint = mat(frameColor, { metalness: 0.3, roughness: 0.45 });
  const black = mat(0x151517, { roughness: 0.7 });
  const fabric = mat(0x1d1e22, { roughness: 0.9, ...weave(), bumpScale: 0.5 });
  const turnZ = (o) => {
    o.rotation.x = Math.PI / 2;
    return o;
  };

  const spokeGeo = new THREE.CylinderGeometry(0.0012, 0.0012, 1, 4);
  const up = new THREE.Vector3(0, 1, 0);
  const wheel = (x, rear) => {
    const w = new THREE.Group();
    w.position.set(x, y, 0);
    w.add(mesh(new THREE.TorusGeometry(R, TIRE, 10, 48), rubber, { shadow: true }));
    w.add(mesh(new THREE.TorusGeometry(R - 0.028, 0.011, 6, 48), alloy));
    w.add(turnZ(cyl(0.022, 0.022, 0.11, alloy, {}, 12)));
    // Spokes lace from alternating hub flanges out to the rim.
    const count = 28;
    const spokes = new THREE.InstancedMesh(spokeGeo, steel, count);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const side = i % 2 ? 1 : -1;
      const from = new THREE.Vector3(Math.cos(a + side * 0.5) * 0.024, Math.sin(a + side * 0.5) * 0.024, side * 0.03);
      const to = new THREE.Vector3(Math.cos(a) * (R - 0.03), Math.sin(a) * (R - 0.03), 0);
      const dir = to.clone().sub(from);
      q.setFromUnitVectors(up, dir.clone().normalize());
      m4.compose(from.clone().add(to).multiplyScalar(0.5), q, new THREE.Vector3(1, dir.length(), 1));
      spokes.setMatrixAt(i, m4);
    }
    w.add(spokes);
    w.add(at(turnZ(cyl(0.08, 0.08, 0.002, steel, {}, 24)), 0, 0, -0.045)); // disc rotor
    if (rear) {
      // Cassette: a cone of sprockets on the drive side.
      for (let i = 0; i < 6; i++) w.add(at(turnZ(cyl(0.062 - i * 0.008, 0.062 - i * 0.008, 0.004, steel, {}, 20)), 0, 0, 0.03 + i * 0.006));
    }
    return w;
  };
  const rearX = -0.54;
  const frontX = 0.56;
  g.add(wheel(rearX, true), wheel(frontX, false));

  const P = {
    rear: [rearX, y, 0],
    front: [frontX, y, 0],
    bb: [-0.07, y - 0.045, 0],
    seat: [-0.2, y + 0.42, 0],
    headTop: [0.345, y + 0.47, 0],
    headBot: [0.385, y + 0.34, 0],
  };
  const off = (p, z) => [p[0], p[1], z];
  g.add(rod(P.bb, P.headBot, 0.026, paint)); // down tube
  g.add(rod(P.seat, P.headTop, 0.019, paint)); // top tube
  g.add(rod(P.bb, [-0.215, y + 0.47, 0], 0.018, paint)); // seat tube
  g.add(rod(P.headTop, P.headBot, 0.026, paint)); // head tube
  for (const z of [-0.055, 0.055]) {
    g.add(rod(off(P.rear, z), off(P.bb, z * 0.5), 0.011, paint)); // chain stays
    g.add(rod(off(P.rear, z), off(P.seat, z * 0.3), 0.009, paint)); // seat stays
    // Suspension fork: fat lowers, slim stanchions.
    const crown = [P.headBot[0] + 0.012, P.headBot[1] - 0.04, z];
    const mid = [frontX - 0.06, y + 0.17, z];
    g.add(rod(crown, mid, 0.015, steel));
    g.add(rod(mid, off(P.front, z), 0.021, black));
  }
  g.add(rod([P.headBot[0] + 0.012, P.headBot[1] - 0.04, -0.07], [P.headBot[0] + 0.012, P.headBot[1] - 0.04, 0.07], 0.018, black)); // fork crown
  g.add(turnZ(at(cyl(0.03, 0.03, 0.09, paint, {}, 14), ...P.bb))); // bottom bracket shell

  // Drivetrain: chainring, cranks a half turn apart, pedals, chain, derailleur.
  const ring = at(turnZ(cyl(0.085, 0.085, 0.004, black, {}, 32)), P.bb[0], P.bb[1], 0.05);
  g.add(ring);
  for (const [z, a] of [[0.062, -0.6], [-0.062, -0.6 + Math.PI]]) {
    const end = [P.bb[0] + Math.cos(a) * 0.17, P.bb[1] + Math.sin(a) * 0.17, z];
    g.add(rod([P.bb[0], P.bb[1], z], end, 0.011, alloy));
    g.add(at(box(0.09, 0.016, 0.085, black), end[0], end[1], z + Math.sign(z) * 0.05));
  }
  g.add(rod([P.bb[0], P.bb[1] + 0.085, 0.05], [rearX, y + 0.055, 0.05], 0.004, steel)); // chain, top run
  g.add(rod([P.bb[0], P.bb[1] - 0.085, 0.05], [rearX + 0.02, y - 0.13, 0.05], 0.004, steel)); // and bottom
  g.add(at(box(0.03, 0.12, 0.02, black), rearX + 0.015, y - 0.08, 0.055)); // derailleur cage

  // Seatpost and saddle.
  g.add(rod([-0.215, y + 0.47, 0], [-0.245, y + 0.59, 0], 0.013, black));
  const saddle = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10), black);
  saddle.scale.set(1.35, 0.2, 0.62);
  g.add(at(saddle, -0.265, y + 0.61, 0));

  // Cockpit: stem, flat bar, grips and brake levers.
  const barY = y + 0.565;
  const barX = 0.37;
  g.add(rod(P.headTop, [0.335, barY - 0.01, 0], 0.016, black));
  g.add(rod([0.335, barY, 0], [barX, barY, 0], 0.016, black)); // stem
  g.add(rod([barX, barY, -0.37], [barX, barY, 0.37], 0.011, black));
  for (const z of [-1, 1]) {
    g.add(rod([barX, barY, z * 0.37], [barX, barY, z * 0.25], 0.016, rubber)); // grip
    g.add(rod([barX + 0.01, barY - 0.005, z * 0.23], [barX + 0.07, barY - 0.03, z * 0.3], 0.005, alloy)); // lever
  }

  // Bags. The frame bag fills the front triangle.
  const tri = new THREE.Shape();
  tri.moveTo(P.seat[0] + 0.035, P.seat[1] - 0.03);
  tri.lineTo(P.headTop[0] - 0.045, P.headTop[1] - 0.035);
  tri.lineTo(P.headBot[0] - 0.05, P.headBot[1] - 0.02);
  tri.lineTo(P.bb[0] + 0.06, P.bb[1] + 0.09);
  tri.closePath();
  const frameBag = mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.06, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), fabric, { shadow: true });
  frameBag.position.z = -0.03;
  g.add(frameBag);
  g.add(rod([P.seat[0] + 0.06, P.seat[1] - 0.075, 0.04], [P.headTop[0] - 0.09, P.headTop[1] - 0.08, 0.04], 0.0025, 0x55585e)); // its zipper
  // Seat pack: a tapered roll strapped under the saddle.
  const seatPack = cyl(0.075, 0.05, 0.36, fabric, {}, 16, { shadow: true });
  seatPack.rotation.z = 1.25;
  g.add(at(seatPack, -0.43, y + 0.55, 0));
  // Bar roll: a dry bag across the handlebar, in a harness.
  const roll = turnZ(cyl(0.075, 0.075, 0.42, mat(0x2a3a2c, { roughness: 0.9, ...weave(), bumpScale: 0.5 }), {}, 18, { shadow: true }));
  g.add(at(roll, barX + 0.09, barY - 0.06, 0));
  for (const z of [-0.12, 0.12]) {
    const strap = mesh(new THREE.TorusGeometry(0.078, 0.006, 6, 20), mat(0x5b5f66, { roughness: 0.8 }));
    g.add(at(strap, barX + 0.09, barY - 0.06, z));
  }
  g.add(at(rbox(0.16, 0.06, 0.05, 0.015, fabric), 0.25, y + 0.5, 0)); // top tube bag
  return g;
}

function skiPole(length = 1.25) {
  const g = new THREE.Group();
  g.add(at(cyl(0.008, 0.006, length, 0x9aa3ad, { roughness: 0.3, metalness: 0.8 }, 8), 0, length / 2, 0));
  g.add(at(cyl(0.017, 0.015, 0.16, 0x1b1d21, { roughness: 0.8 }, 10), 0, length - 0.06, 0)); // grip
  g.add(at(cyl(0.045, 0.045, 0.008, 0x1b1d21, { roughness: 0.8 }, 14), 0, 0.09, 0)); // basket
  return g;
}

// A pair of touring skis (a generated model) leaned against the wall, tails
// out on the floor, with their poles beside them.
function skis() {
  const g = new THREE.Group();
  const pair = prop('skis', 1.78, { back: true });
  pair.rotation.x = -0.16;
  pair.scale.x = 0.72; // the model's skis run wide
  g.add(pair);
  for (const [dx, lean] of [[-0.2, 0.06], [-0.23, 0.02]]) {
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
  const big = pack('pack', 0.62, { back: true });
  big.position.set(-0.98, 0.5, 0.095);
  big.rotation.z = -0.04;
  gear.add(big);
  const day = pack('daypack', 0.44, { back: true });
  day.position.set(-0.5, 0.66, 0.095);
  day.rotation.z = 0.06;
  gear.add(day);
  const boots = pack('boots', 0.25);
  boots.position.set(-0.02, 0, 0.2);
  boots.rotation.y = 0.3;
  gear.add(boots);

  // Ice tools hung on the wall, picks facing each other.
  const left = prop('ice-tool', 0.52, { back: true });
  left.position.set(-0.4, 1.38, 0.012);
  left.rotation.z = -0.1;
  gear.add(left);
  const right = prop('ice-tool', 0.52, { back: true });
  right.position.set(-1.08, 1.36, 0.012);
  right.scale.x = -1;
  right.rotation.z = 0.13;
  gear.add(right);

  const b = bike(0x2f5f66);
  b.position.set(-0.62, 0, 0.5);
  b.rotation.y = 0.04;
  b.rotation.x = -0.05;
  gear.add(b);

  const s = skis();
  s.position.set(0.25, 0, 0.32);
  gear.add(s);

  return { gear, frame: south };
}
