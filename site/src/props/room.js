import * as THREE from 'three';
import { ROOM, HALF, mat, mesh, box, cyl, at, group } from '../util.js';
import * as tex from '../textures.js';
import { drywall, rugPile } from '../surfaces.js';
import { photo, wood } from '../assets.js';

// Wall-local frames. In each, +x runs along the wall (as seen from inside),
// +y is up and +z points into the room.
export const WALLS = {
  north: { position: [0, 0, -HALF], rotY: 0 }, // desk + window; local x = world x
  south: { position: [0, 0, HALF], rotY: Math.PI }, // bookshelf + gear; local x = -world x
  west: { position: [-HALF, 0, 0], rotY: Math.PI / 2 }, // hex panels + lava lamp; local x = -world z
  east: { position: [HALF, 0, 0], rotY: -Math.PI / 2 }, // closet, topo map, door; local x = world z
};

export function wallFrame(name) {
  const g = new THREE.Group();
  g.position.set(...WALLS[name].position);
  g.rotation.y = WALLS[name].rotY;
  return g;
}

// Openings in wall-local coords: { x0, x1, y0, y1 }.
const OPENINGS = {
  north: [{ x0: -0.7, x1: 0.7, y0: 0.95, y1: 2.12 }],
  east: [
    { x0: -1.15, x1: -0.05, y0: 0, y1: 2.03 }, // closet
    { x0: 0.98, x1: 1.76, y0: 0, y1: 2.03 }, // door
  ],
};

const DEPTH = 0.13; // wall thickness at openings
const TRIM = 0x6b4224;

export const WINDOW = OPENINGS.north[0];
export const DOOR = OPENINGS.east[1];
export const CLOSET = OPENINGS.east[0];

// Stained wood trim. Grain runs up the legs and along the heads.
const trim = {
  get up() {
    return (this._up ??= wood(TRIM, { repeat: [1, 3], roughness: 0.75 }));
  },
  get along() {
    return (this._along ??= wood(TRIM, { across: true, repeat: [3, 1], roughness: 0.75 }));
  },
};

// Everything that makes an opening read as built: a jamb lining the wall's
// thickness, casing legs with a back band and an inner bead, a head casing
// with a cap, plinth blocks under door casings and an apron under a window.
function casing(frame, o) {
  const w = o.x1 - o.x0;
  const h = o.y1 - o.y0;
  const cx = (o.x0 + o.x1) / 2;
  const door = o.y0 === 0;
  const cast = { shadow: true };

  // Jambs cast, so the sun patch has the reveal's crisp edges.
  const J = 0.014;
  frame.add(at(box(J, h, DEPTH, trim.up, {}, cast), o.x0 + J / 2, o.y0 + h / 2, -DEPTH / 2));
  frame.add(at(box(J, h, DEPTH, trim.up, {}, cast), o.x1 - J / 2, o.y0 + h / 2, -DEPTH / 2));
  frame.add(at(box(w, J, DEPTH, trim.along, {}, cast), cx, o.y1 - J / 2, -DEPTH / 2));
  if (!door) frame.add(at(box(w, J, DEPTH, trim.along, {}, cast), cx, o.y0 + J / 2, -DEPTH / 2));
  if (door) {
    // Door stops down the middle of the jamb.
    for (const x of [o.x0 + J + 0.006, o.x1 - J - 0.006]) frame.add(at(box(0.012, h - J, 0.035, trim.up), x, (h - J) / 2, -DEPTH / 2));
    frame.add(at(box(w - 2 * J, 0.012, 0.035, trim.along), cx, o.y1 - J - 0.006, -DEPTH / 2));
  }

  const W = 0.075; // casing width
  const T = 0.018; // and thickness
  const REVEAL = 0.006; // how much jamb edge shows inside the casing
  for (const s of [-1, 1]) {
    const inner = (s < 0 ? o.x0 : o.x1) - s * (J - REVEAL);
    const x = inner + (s * W) / 2;
    frame.add(at(box(W, h, T, trim.up), x, o.y0 + h / 2, T / 2));
    frame.add(at(box(0.014, h, T + 0.009, trim.up), inner + s * (W - 0.007), o.y0 + h / 2, (T + 0.009) / 2)); // back band
    frame.add(at(box(0.009, h, T + 0.005, trim.up), inner + s * 0.0045, o.y0 + h / 2, (T + 0.005) / 2)); // bead
    if (door) frame.add(at(box(W + 0.012, 0.13, T + 0.012, trim.up), x, 0.065, (T + 0.012) / 2)); // plinth
  }
  const headW = w + 2 * (W - J + REVEAL);
  const headH = 0.095;
  const headY = o.y1 - J + REVEAL;
  frame.add(at(box(headW + 0.02, headH, T + 0.004, trim.along), cx, headY + headH / 2, (T + 0.004) / 2));
  frame.add(at(box(headW + 0.05, 0.016, T + 0.022, trim.along), cx, headY + headH + 0.008, (T + 0.022) / 2)); // cap
  frame.add(at(box(headW + 0.03, 0.01, T + 0.012, trim.along), cx, headY + 0.005, (T + 0.012) / 2)); // fillet
  if (!door) frame.add(at(box(headW - 0.02, 0.075, T, trim.along), cx, o.y0 - 0.04 - 0.0375, T / 2)); // apron
}

// Baseboard with a cap, between two points along a wall.
function baseboard(frame, x0, x1) {
  const len = x1 - x0;
  frame.add(at(box(len, 0.1, 0.014, trim.along), (x0 + x1) / 2, 0.05, 0.007));
  frame.add(at(box(len, 0.012, 0.02, trim.along), (x0 + x1) / 2, 0.106, 0.01));
}

// A frame-and-panel door: stiles and rails proud of thinner panels.
// `rails` are [bottom, top] spans measured up from the foot of the door.
function panelDoor(w, h, t, material, { rails, stile = 0.105, mullion = 0 }) {
  const g = new THREE.Group();
  g.add(box(w - 0.01, h - 0.01, t * 0.5, material));
  for (const s of [-1, 1]) g.add(at(box(stile, h, t, material, {}, { shadow: true }), (s * (w - stile)) / 2, 0, 0));
  if (mullion) g.add(box(mullion, h, t, material));
  for (const [y0, y1] of rails) g.add(at(box(w, y1 - y0, t, material), 0, (y0 + y1) / 2 - h / 2, 0));
  return g;
}

function wallMesh(name, material) {
  const shape = new THREE.Shape();
  shape.moveTo(-HALF, 0);
  shape.lineTo(HALF, 0);
  shape.lineTo(HALF, ROOM.h);
  shape.lineTo(-HALF, ROOM.h);
  shape.closePath();
  for (const o of OPENINGS[name] ?? []) {
    const hole = new THREE.Path();
    hole.moveTo(o.x0, o.y0);
    hole.lineTo(o.x0, o.y1);
    hole.lineTo(o.x1, o.y1);
    hole.lineTo(o.x1, o.y0);
    hole.closePath();
    shape.holes.push(hole);
  }
  // Walls block the sun: only the window lets it in. They're single planes,
  // so the material renders both sides into the shadow map (see buildRoom).
  const m = mesh(new THREE.ShapeGeometry(shape), material, { shadow: true });
  const frame = wallFrame(name);
  frame.add(m);
  for (const o of OPENINGS[name] ?? []) casing(frame, o);
  return frame;
}

export function buildRoom(scene) {
  const out = {};

  // Oak strip flooring from a photo, mirrored when it tiles so no seams show.
  // A second map traced from the same photo carries the relief: red is
  // height (boards at slightly different levels, grooves between them),
  // green is roughness (a satin finish that varies board to board).
  const tile = { repeat: [(ROOM.w + 2) / 1.4, ROOM.d / 1.4], mirror: true };
  const relief = photo('floor-detail', { ...tile, data: true });
  const floor = mesh(
    new THREE.PlaneGeometry(ROOM.w + 2, ROOM.d),
    mat(0xffffff, { map: photo('floor', tile), bumpMap: relief, bumpScale: 2.2, roughnessMap: relief, roughness: 1 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.x = 1; // extends under the doorway into the hall
  scene.add(floor);

  const paint = drywall();
  const wallMat = mat(0xa58a76, { roughness: 0.95, ...paint, bumpScale: 0.15, shadowSide: THREE.DoubleSide });
  for (const name of Object.keys(WALLS)) scene.add(wallMesh(name, wallMat));

  const ceiling = mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), mat(0xd8d2c8, {
    roughness: 1,
    // Plane UVs run 0..1, so tile the paint to the room's size in meters.
    map: Object.assign(paint.map.clone(), { repeat: new THREE.Vector2(ROOM.w, ROOM.d) }),
    bumpMap: Object.assign(paint.bumpMap.clone(), { repeat: new THREE.Vector2(ROOM.w, ROOM.d) }),
    bumpScale: 0.25,
    shadowSide: THREE.DoubleSide,
  }), { shadow: true });
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = ROOM.h;
  scene.add(ceiling);

  // Baseboard heater along the desk wall, like the real one.
  scene.add(at(box(ROOM.w - 0.1, 0.18, 0.07, 0xd9d4cc, { roughness: 0.65, metalness: 0.2 }), 0, 0.09, -HALF + 0.035));

  // Baseboards everywhere but the heater wall, broken at the openings.
  const gap = 0.075;
  const south = wallFrame('south');
  baseboard(south, -HALF, HALF);
  const westBase = wallFrame('west');
  baseboard(westBase, -HALF, HALF);
  const eastBase = wallFrame('east');
  baseboard(eastBase, -HALF, CLOSET.x0 - gap);
  baseboard(eastBase, CLOSET.x1 + gap, DOOR.x0 - gap);
  baseboard(eastBase, DOOR.x1 + gap, HALF);
  scene.add(south, westBase, eastBase);

  out.window = buildWindow(scene);
  out.hall = buildHall(scene);
  buildCloset(scene);

  // Rug in the middle of the floor.
  const rug = mesh(new THREE.PlaneGeometry(1.5, 2.1), mat(0xffffff, { map: photo('rug'), ...rugPile(), bumpScale: 0.6, roughness: 1 }));
  rug.rotation.x = -Math.PI / 2;
  rug.rotation.z = Math.PI / 2;
  rug.position.set(-0.1, 0.004, 0.35);
  scene.add(rug);

  // Hexagonal acoustic panels.
  const hexMat = mat(0x18181c, { roughness: 1 });
  // Hung by hand, so none of them quite line up.
  const hex = (frame, u, v, spin = 0) => {
    const h = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 6), hexMat);
    h.rotation.x = Math.PI / 2;
    h.rotation.y = Math.PI / 6 + spin;
    frame.add(at(h, u, v, 0.02));
  };
  // West wall: a cluster on each side of the small bookshelf.
  const west = wallFrame('west');
  [[0.4, 1.52, 0.03], [0.74, 1.73, -0.02], [0.73, 1.33, 0.05]].forEach(([u, v, s]) => hex(west, u, v, s));
  [[-0.8, 1.78, -0.04], [-1.13, 1.57, 0.02]].forEach(([u, v, s]) => hex(west, u, v, s));
  scene.add(west);
  const east = wallFrame('east');
  [[0.36, 0.88, 0.04], [0.71, 0.84, -0.03]].forEach(([u, v, s]) => hex(east, u, v, s));
  scene.add(east);

  // "5261-NY" plate above the door.
  const p = mesh(new THREE.PlaneGeometry(0.3, 0.15), mat(0xffffff, { map: tex.plate(), roughness: 0.4, metalness: 0.3 }));
  east.add(at(p, (DOOR.x0 + DOOR.x1) / 2, 2.22, 0.012));

  // Purple LED strip along the window sill and behind the desk.
  out.led = new THREE.MeshBasicMaterial({ color: 0xa35cff });
  scene.add(at(mesh(new THREE.BoxGeometry(1.5, 0.012, 0.012), out.led), 0, 0.93, -HALF + 0.12));
  scene.add(at(mesh(new THREE.BoxGeometry(1.4, 0.012, 0.012), out.led), 0, 0.68, -HALF + 0.07));

  return out;
}

function buildWindow(scene) {
  const o = WINDOW;
  const w = o.x1 - o.x0;
  const h = o.y1 - o.y0;
  const frame = wallFrame('north');
  scene.add(frame);

  // What's outside, set back from the wall so it parallaxes a little.
  // Two photos of the same yard: the day one fades in over the night one.
  const night = new THREE.MeshBasicMaterial({ map: photo('outdoors-night') });
  const day = new THREE.MeshBasicMaterial({ map: photo('outdoors-day'), transparent: true, opacity: 0 });
  const view = new THREE.PlaneGeometry(w * 2.2, h * 2);
  frame.add(at(mesh(view, night), 0, (o.y0 + o.y1) / 2, -1.2));
  frame.add(at(mesh(view, day), 0, (o.y0 + o.y1) / 2, -1.19));

  // Double-hung sashes, set back in the jamb.
  const white = mat(0xf1eee8, { roughness: 0.65 });
  const cy = (o.y0 + o.y1) / 2;
  const cast = { shadow: true };
  const S = 0.04; // sash rail width
  for (const x of [o.x0 + S / 2 + 0.01, o.x1 - S / 2 - 0.01]) frame.add(at(box(S, h, 0.035, white, {}, cast), x, cy, -0.095));
  for (const y of [o.y0 + S / 2 + 0.01, o.y1 - S / 2 - 0.01]) frame.add(at(box(w, S, 0.035, white, {}, cast), 0, y, -0.095));
  frame.add(at(box(w, 0.045, 0.05, white, {}, cast), 0, cy, -0.09)); // meeting rail
  frame.add(at(box(0.022, h, 0.025, white, {}, cast), 0, cy, -0.1)); // muntin
  frame.add(at(box(0.05, 0.012, 0.02, 0xb9a26a, { metalness: 0.7, roughness: 0.35 }), 0, cy + 0.028, -0.07)); // sash lock
  frame.add(at(box(w + 0.19, 0.035, 0.2, white, {}, cast), 0, o.y0 - 0.0175, -0.02)); // stool

  // Venetian blinds, lowered part way with the slats tilted open.
  const slat = mat(0xf4f1ea, { roughness: 0.55 });
  const pitch = 0.021;
  const count = Math.floor((h * 0.4) / pitch);
  const top = o.y1 - 0.05;
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(w - 0.045, 0.0012, 0.025), slat, count);
  const m4 = new THREE.Matrix4();
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0, 0));
  const one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < count; i++) slats.setMatrixAt(i, m4.compose(new THREE.Vector3(0, top - i * pitch, -0.04), tilt, one));
  slats.castShadow = true;
  slats.receiveShadow = true;
  frame.add(slats);
  const bottom = top - count * pitch;
  frame.add(at(box(w - 0.03, 0.03, 0.045, white, {}, cast), 0, o.y1 - 0.029, -0.04)); // headrail
  frame.add(at(box(w - 0.045, 0.012, 0.026, white, {}, cast), 0, bottom, -0.04)); // bottom rail
  const cord = mat(0xe6e1d6, { roughness: 0.9 });
  for (const x of [-w * 0.32, w * 0.32]) {
    for (const z of [-0.052, -0.028]) frame.add(at(box(0.0016, top - bottom, 0.0016, cord), x, (top + bottom) / 2, z)); // ladders
  }
  frame.add(at(box(0.002, 0.55, 0.002, cord), w / 2 - 0.07, o.y1 - 0.045 - 0.275, -0.018)); // lift cord
  frame.add(at(cyl(0.006, 0.004, 0.025, cord, {}, 8), w / 2 - 0.07, o.y1 - 0.045 - 0.56, -0.018));
  const wand = cyl(0.0035, 0.0035, 0.42, 0xe9edf0, { roughness: 0.2, transparent: true, opacity: 0.7 }, 8);
  wand.rotation.z = 0.03;
  frame.add(at(wand, -w / 2 + 0.07, o.y1 - 0.045 - 0.21, -0.016));

  // A few bottles on the sill.
  frame.add(at(box(0.07, 0.2, 0.07, 0x6b3a12, { roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85 }), 0.42, o.y0 + 0.1, -0.05));
  frame.add(at(box(0.08, 0.18, 0.08, 0xdfe7ea, { roughness: 0.1, transparent: true, opacity: 0.45 }), 0.6, o.y0 + 0.09, -0.05));
  return { view: { day, night } };
}

function buildHall(scene) {
  // A short hallway past the open door, lit warm.
  const o = DOOR;
  const z0 = o.x0 - 0.3;
  const z1 = o.x1 + 0.3;
  const len = 1.8;
  const hallMat = new THREE.MeshStandardMaterial({ color: 0xc9a982, roughness: 1, side: THREE.BackSide });
  const hall = mesh(new THREE.BoxGeometry(len, ROOM.h, z1 - z0), hallMat);
  hall.position.set(HALF + len / 2 + 0.005, ROOM.h / 2 - 0.01, (z0 + z1) / 2);
  scene.add(hall);
  // The box sits 1 cm low so the shared floor plane shows through.
  const runner = mesh(new THREE.PlaneGeometry(1.4, 0.5), mat(0x8c8f86, { roughness: 1 }));
  runner.rotation.x = -Math.PI / 2;
  runner.position.set(HALF + 0.9, 0.005, (z0 + z1) / 2);
  scene.add(runner);

  // The door, swung open into the hall.
  const dw = o.x1 - o.x0 - 0.03;
  const door = panelDoor(dw, 2.0, 0.04, wood(0xb87a44, { repeat: [1, 2], roughness: 0.8 }), {
    mullion: 0.09,
    rails: [[0, 0.22], [0.84, 0.99], [1.56, 1.67], [1.89, 2.0]],
  });
  door.position.set(HALF + DEPTH / 2 + dw / 2, 1.0, o.x1 - 0.036);
  scene.add(door);
  // Hinges on the jamb it hangs from.
  for (const y of [0.22, 1.0, 1.78]) scene.add(at(box(0.03, 0.09, 0.004, 0xb99a4e, { metalness: 0.8, roughness: 0.35 }), HALF + DEPTH / 2 - 0.02, y, o.x1 - 0.016));
  scene.add(at(cyl(0.028, 0.028, 0.006, 0xc9a44a, { metalness: 0.8, roughness: 0.3 }, 16), HALF + o.x1 - o.x0 - 0.1, 0.95, o.x1 - 0.036));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), mat(0xc9a44a, { metalness: 0.8, roughness: 0.3 }));
  knob.position.set(HALF + o.x1 - o.x0 - 0.1, 0.95, o.x1 - 0.085);
  scene.add(knob);

  const light = new THREE.PointLight(0xffc98a, 1.4, 3, 1.6);
  light.position.set(HALF + 1.0, 2.1, (z0 + z1) / 2);
  scene.add(light);
  return { light };
}

function buildCloset(scene) {
  const o = CLOSET;
  const w = o.x1 - o.x0;
  const depth = 0.6;
  const inside = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 1, side: THREE.BackSide });
  const box3 = mesh(new THREE.BoxGeometry(depth, o.y1, w), inside);
  box3.position.set(HALF + depth / 2 + 0.005, o.y1 / 2 - 0.01, (o.x0 + o.x1) / 2);
  scene.add(box3);

  // Sliding doors, closed: the back panel on the left, the front one on the right.
  const door = wood(0xc4854a, { repeat: [1, 2], roughness: 0.8 });
  const pull = mat(0x3a2414);
  const half = w / 2;
  const dh = o.y1 - 0.03;
  const leaf = () => {
    const d = panelDoor(half + 0.03, dh, 0.028, door, { stile: 0.085, rails: [[0, 0.16], [dh / 2 - 0.05, dh / 2 + 0.05], [dh - 0.1, dh]] });
    d.rotation.y = Math.PI / 2;
    return d;
  };
  // Hung inside the jamb, the front leaf overlapping the back one.
  scene.add(at(leaf(), HALF + 0.085, dh / 2 + 0.005, o.x0 + half / 2));
  scene.add(at(leaf(), HALF + 0.05, dh / 2 + 0.005, o.x1 - half / 2));
  scene.add(at(box(0.005, 0.12, 0.03, pull), HALF + 0.07, 1.0, o.x0 + 0.045));
  scene.add(at(box(0.005, 0.12, 0.03, pull), HALF + 0.035, 1.0, o.x1 - 0.045));
  scene.add(at(box(0.09, 0.02, w - 0.03, 0x8a8d92, { metalness: 0.7, roughness: 0.4 }), HALF + 0.065, o.y1 - 0.024, (o.x0 + o.x1) / 2)); // track
}

export { group };
