import * as THREE from 'three';
import * as surfaces from '../surfaces.js';
import { model, wood } from '../assets.js';
import { HALF, mat, mesh, box, rbox, cyl, rod, at, group, canvasTexture } from '../util.js';
import * as tex from '../textures.js';
import { buildClutter } from './clutter.js';

export const DESK = { w: 1.5, d: 0.72, top: 0.74, z: -HALF + 0.42 };

// A faint, blurred shadow from a small lamp. The shadow maps only redraw when
// the lighting changes, so these cost nothing per frame.
function softShadow(light, size, strength) {
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  light.shadow.radius = 4;
  light.shadow.bias = -0.002;
  light.shadow.normalBias = 0.02;
  light.shadow.intensity = strength;
  light.shadow.camera.near = 0.05;
}

function screenMaterial(map) {
  return new THREE.MeshBasicMaterial({ map, toneMapped: false });
}

// Materials shared across the desk. `reflections` gives the metal something
// to reflect, so it reads as aluminum rather than gray paint.
function finishes(reflections) {
  const env = { envMap: reflections, envMapIntensity: 0.6 };
  return {
    shell: mat(0x0d0d10, { roughness: 0.6 }),
    aluminum: mat(0x6f737a, { metalness: 0.9, roughness: 0.45, ...env }),
    silver: mat(0x777a80, { metalness: 0.8, roughness: 0.55, envMap: reflections, envMapIntensity: 0.4 }),
    frame: mat(0x17171a, { metalness: 0.2, roughness: 0.7 }),
  };
}

// A thin-bezel monitor: slim panel with a chin, a bulge on the back for the
// electronics, and a neck rising from a flat plate.
function monitor(w, h, map, standH, { shell, aluminum }) {
  const g = new THREE.Group();
  const y = standH + h / 2;
  g.add(at(rbox(0.26, 0.01, 0.19, 0.004, aluminum, {}, { shadow: true }), 0, 0.005, -0.03));
  const neck = rbox(0.055, y + 0.02, 0.014, 0.005, aluminum, {}, { shadow: true });
  neck.position.set(0, y / 2, -0.07);
  neck.rotation.x = 0.07;
  g.add(neck);
  g.add(at(rbox(0.09, 0.09, 0.04, 0.01, shell), 0, y, -0.04)); // hinge
  g.add(at(rbox(w * 0.74, h * 0.7, 0.03, 0.012, shell), 0, y, -0.016)); // back bulge
  const bezel = 0.007;
  const chin = 0.014;
  g.add(at(rbox(w + 2 * bezel, h + bezel + chin, 0.012, 0.004, shell, {}, { shadow: true }), 0, y - (chin - bezel) / 2, 0));
  const screen = mesh(new THREE.PlaneGeometry(w, h), screenMaterial(map));
  g.add(at(screen, 0, y, 0.0062));
  // Standby light on the chin.
  g.add(at(mesh(new THREE.PlaneGeometry(0.006, 0.002), new THREE.MeshBasicMaterial({ color: 0x9fd0ff })), w / 2 - 0.02, y - h / 2 - chin / 2, 0.0062));
  return { group: g, screen, center: y };
}

// Laptop key rows, as key widths in units of one key; each row is 14.5 wide.
const LAPTOP_ROWS = [
  Array(14).fill(14.5 / 14),
  [...Array(13).fill(1), 1.5],
  [1.5, ...Array(13).fill(1)],
  [1.75, ...Array(11).fill(1), 1.75],
  [2.25, ...Array(10).fill(1), 2.25],
  [1, 1, 1, 1.25, 5, 1.25, 1, 1, 1, 1],
];
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

// Individual low-profile keys sitting in a recessed well.
function laptopKeys(width, depth) {
  const g = new THREE.Group();
  g.add(at(box(width + 0.006, 0.0006, depth + 0.006, 0x0b0c0e, { roughness: 0.8 }), 0, 0.0003, 0)); // the well
  const unit = width / 14.5;
  const tall = depth / 5.6; // the function row is a little over half height
  const keys = [];
  let z = -depth / 2;
  LAPTOP_ROWS.forEach((row, r) => {
    const d = r === 0 ? tall * 0.6 : tall;
    let x = -width / 2;
    for (const w of row) {
      keys.push([x + (w * unit) / 2, z + d / 2, w * unit - 0.0016, d - 0.0016]);
      x += w * unit;
    }
    z += d;
  });
  const caps = new THREE.InstancedMesh(UNIT_BOX, mat(0x1c1d21, { roughness: 0.55 }), keys.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  keys.forEach(([x, kz, w, d], i) => caps.setMatrixAt(i, m4.compose(new THREE.Vector3(x, 0.0012, kz), q, new THREE.Vector3(w, 0.0014, d))));
  caps.receiveShadow = true;
  g.add(caps);
  return g;
}

// Rows of tiny holes, for the speaker grilles either side of the keys.
function grille() {
  return canvasTexture(32, 128, (g, w, h) => {
    g.fillStyle = '#777a80';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1a1b1e';
    for (let y = 3; y < h; y += 5) for (let x = 3 + ((y / 5) % 2) * 2.5; x < w; x += 5) g.fillRect(x, y, 2, 2);
  });
}

// A laptop with some body to it: a base that tapers toward the front, a
// keyboard well with real keys, speaker grilles, an inset trackpad, ports
// and feet; and a lid with a bezel, a camera and a barrel hinge.
function laptop(map, open, { silver }) {
  const g = new THREE.Group();
  const W = 0.31;
  const D = 0.215;
  const H = 0.012;
  const base = rbox(W, H, D, 0.004, silver, {}, { shadow: true });
  g.add(at(base, 0, H / 2 + 0.002, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(cyl(0.008, 0.008, 0.002, 0x101012, { roughness: 0.9 }, 10), x * 0.13, 0.001, z * 0.085)); // feet
  const top = H + 0.002;
  g.add(at(laptopKeys(0.262, 0.098), 0, top, -0.04));
  for (const s of [-1, 1]) {
    const speaker = mesh(new THREE.PlaneGeometry(0.012, 0.098), mat(0xffffff, { map: grille(), roughness: 0.6, metalness: 0.5 }));
    speaker.rotation.x = -Math.PI / 2;
    g.add(at(speaker, s * 0.144, top + 0.0002, -0.04));
  }
  // Trackpad: a glassy pad set into a hairline groove.
  g.add(at(box(0.112, 0.0004, 0.07, 0x3a3c41, { roughness: 0.5 }), 0, top + 0.0001, 0.066));
  g.add(at(box(0.109, 0.0006, 0.067, 0x85888e, { roughness: 0.22, metalness: 0.6 }), 0, top + 0.0002, 0.066));
  g.add(at(box(0.05, 0.002, 0.004, 0x5d6066, { roughness: 0.5, metalness: 0.7 }), 0, top - 0.001, D / 2 - 0.0005)); // lid notch
  // Ports along the left edge, a headphone jack on the right.
  for (const z of [-0.07, -0.05, -0.028]) g.add(at(box(0.002, 0.004, 0.011, 0x08080a), -W / 2, 0.008, z));
  g.add(at(cyl(0.002, 0.002, 0.002, 0x08080a, {}, 8).rotateZ(Math.PI / 2), W / 2, 0.008, -0.07));

  const hinge = cyl(0.0055, 0.0055, 0.25, 0x1c1d21, { roughness: 0.5 }, 12);
  hinge.rotation.z = Math.PI / 2;
  g.add(at(hinge, 0, top - 0.001, -D / 2 + 0.003));

  const lid = new THREE.Group();
  lid.position.set(0, top, -D / 2 + 0.003);
  lid.rotation.x = -(open - Math.PI / 2);
  const LH = 0.208;
  lid.add(at(rbox(W, LH, 0.005, 0.0022, silver, {}, { shadow: true }), 0, LH / 2, -0.0025));
  lid.add(at(rbox(W - 0.006, LH - 0.006, 0.0012, 0.0005, 0x08080a, { roughness: 0.2 }), 0, LH / 2, 0.0004)); // glass and bezel
  lid.add(at(mesh(new THREE.PlaneGeometry(W - 0.02, LH - 0.027), screenMaterial(map)), 0, LH / 2 - 0.002, 0.0011));
  lid.add(at(cyl(0.0018, 0.0018, 0.0004, 0x1b2a3a, { roughness: 0.1 }, 10).rotateX(Math.PI / 2), 0, LH - 0.007, 0.0011)); // camera
  lid.add(at(rbox(W - 0.02, 0.006, 0.002, 0.0008, 0x101012, { roughness: 0.8 }), 0, LH - 0.0005, 0.0008)); // rubber gasket lip
  g.add(lid);
  return g;
}

// Key pitch and how far each column sits forward, pinky to index: the
// columnar stagger of an ergonomic split board.
const PITCH = 0.019;
const STAGGER = [0, 0.002, 0.007, 0.01, 0.006, 0.004];
const KEYCAP = new THREE.CylinderGeometry(0.0092, 0.0122, 0.007, 4).rotateY(Math.PI / 4).toNonIndexed();
KEYCAP.computeVertexNormals();

function keyboardHalf(side) {
  const half = new THREE.Group();
  const shell = mat(0x1b1c21, { roughness: 0.55 });
  half.add(at(rbox(0.128, 0.012, 0.098, 0.005, shell, {}, { shadow: true }), 0, 0.006, -0.004));
  half.add(at(rbox(0.07, 0.012, 0.034, 0.005, shell), -side * 0.035, 0.006, 0.052)); // thumb wing

  const keys = [];
  for (let col = 0; col < 6; col++) {
    for (let row = 0; row < 4; row++) {
      keys.push({ x: side * (2.5 - col) * PITCH, z: (row - 1.5) * PITCH - STAGGER[col] - 0.002, turn: 0, accent: col === 0 && row > 0 });
    }
  }
  // Thumb keys fan out toward the middle.
  for (let i = 0; i < 3; i++) {
    keys.push({ x: -side * (0.012 + i * 0.019), z: 0.05 + i * 0.004, turn: side * (0.12 + i * 0.16), accent: i === 1 });
  }
  const caps = new THREE.InstancedMesh(KEYCAP, mat(0xffffff, { roughness: 0.6 }), keys.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const color = new THREE.Color();
  keys.forEach((k, i) => {
    q.setFromEuler(new THREE.Euler(0, k.turn, 0));
    m4.compose(new THREE.Vector3(k.x, 0.0175, k.z), q, one);
    caps.setMatrixAt(i, m4);
    caps.setColorAt(i, color.setHex(k.accent ? 0x8f76e8 : 0x33343c));
  });
  caps.castShadow = true;
  caps.receiveShadow = true;
  half.add(caps);
  // Tented: the inner edge sits higher than the outer.
  half.position.set(side * 0.125, 0.006, 0);
  half.rotation.set(0, -side * 0.2, -side * 0.07);
  return half;
}

function buildKeyboard() {
  const keyboard = new THREE.Group();
  keyboard.add(keyboardHalf(-1), keyboardHalf(1));
  // The cable between the halves, and the one back to the computer.
  const cable = mat(0x0c0c0e, { roughness: 0.7 });
  const link = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.07, 0.012, -0.06),
    new THREE.Vector3(-0.03, 0.004, -0.085),
    new THREE.Vector3(0.03, 0.004, -0.085),
    new THREE.Vector3(0.07, 0.012, -0.06),
  ]);
  keyboard.add(mesh(new THREE.TubeGeometry(link, 24, 0.0022, 6), cable));
  const usb = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.11, 0.012, -0.055),
    new THREE.Vector3(-0.13, 0.003, -0.11),
    new THREE.Vector3(-0.1, 0.003, -0.2),
    new THREE.Vector3(-0.16, 0.003, -0.3),
  ]);
  keyboard.add(mesh(new THREE.TubeGeometry(usb, 24, 0.0018, 6), cable));
  return keyboard;
}

// A standing desk: a dark top on two telescoping legs with long feet, and
// the height controller under the front edge.
function buildFrame(desk, { frame }) {
  const top = rbox(DESK.w, 0.03, DESK.d, 0.008, wood(0x1c1a19, { across: true, repeat: [2, 1], roughness: 0.8, bumpScale: 0.15 }), {}, { shadow: true });
  desk.add(at(top, 0, DESK.top - 0.015, 0));
  const under = DESK.top - 0.03;
  for (const x of [-0.6, 0.6]) {
    desk.add(at(rbox(0.075, 0.03, 0.66, 0.008, frame, {}, { shadow: true }), x, 0.019, 0)); // foot
    for (const z of [-0.3, 0.3]) desk.add(at(cyl(0.016, 0.016, 0.006, 0x0a0a0c, { roughness: 0.8 }, 12), x, 0.003, z)); // levelers
    desk.add(at(box(0.085, 0.36, 0.055, frame, {}, { shadow: true }), x, 0.034 + 0.18, 0.02)); // lower column
    const upper = under - 0.03 - 0.39;
    desk.add(at(box(0.068, upper, 0.04, frame, {}, { shadow: true }), x, 0.39 + upper / 2, 0.02)); // upper column
    desk.add(at(box(0.05, 0.03, 0.6, frame), x, under - 0.015, 0)); // top bracket
  }
  desk.add(at(box(1.15, 0.04, 0.07, frame), 0, under - 0.02, 0.02)); // crossbeam
  // Height controller with its little readout.
  desk.add(at(rbox(0.15, 0.02, 0.055, 0.005, 0x0e0e11, { roughness: 0.5 }), 0.5, under - 0.01, DESK.d / 2 - 0.03));
  const readout = mesh(new THREE.PlaneGeometry(0.03, 0.01), new THREE.MeshBasicMaterial({ color: 0x8fd6ff }));
  desk.add(at(readout, 0.46, under - 0.01, DESK.d / 2 - 0.0024));
}

export function buildDesk(scene, { reflections } = {}) {
  const finish = finishes(reflections);
  const desk = new THREE.Group();
  desk.position.set(0, 0, DESK.z);
  scene.add(desk);

  buildFrame(desk, finish);
  // Leather desk mat.
  desk.add(at(rbox(0.95, 0.004, 0.42, 0.0019, 0x7a4a2a, { roughness: 0.8, ...surfaces.leather(), bumpScale: 0.25 }), 0, DESK.top + 0.002, 0.08));

  // Main monitor: the computer station.
  const main = monitor(0.62, 0.36, tex.mainScreen(), 0.2, finish);
  main.group.position.set(0.08, DESK.top, -0.2);
  desk.add(main.group);

  // A light bar sits on top of the main monitor and washes the desk; the
  // webcam is clipped on beside it.
  const barY = main.center + 0.18 + 0.012;
  const bar = cyl(0.011, 0.011, 0.45, finish.shell, {}, 14);
  bar.rotation.z = Math.PI / 2;
  main.group.add(at(bar, 0, barY + 0.012, 0.012));
  main.group.add(at(rbox(0.05, 0.03, 0.035, 0.006, finish.shell), 0, barY, -0.004)); // its clamp
  const strip = mesh(new THREE.PlaneGeometry(0.43, 0.008), new THREE.MeshBasicMaterial({ color: 0xfff0d8 }));
  strip.rotation.x = Math.PI / 2 + 0.5;
  main.group.add(at(strip, 0, barY + 0.003, 0.017));
  main.group.add(at(rbox(0.07, 0.026, 0.03, 0.008, finish.shell), 0.27, barY + 0.006, 0));
  main.group.add(at(cyl(0.008, 0.008, 0.002, 0x05060a, { roughness: 0.05 }, 14).rotateX(Math.PI / 2), 0.27, barY + 0.006, 0.0155));
  // Its light: a wide, soft cone down onto the desk that casts faint shadows,
  // so what sits on the desk is anchored to it at night too.
  const barLight = new THREE.SpotLight(0xffe9c8, 2.2, 1.6, 1.05, 1, 1.6);
  barLight.position.set(0.08, DESK.top + barY + 0.01, DESK.z - 0.2 + 0.03);
  barLight.target.position.set(0.08, DESK.top, DESK.z + 0.12);
  softShadow(barLight, 1024, 0.45);
  scene.add(barLight, barLight.target);

  // Portrait monitor on the left, full of code.
  const side = monitor(0.34, 0.6, tex.codeScreen(), 0.1, finish);
  side.group.position.set(-0.46, DESK.top, -0.18);
  side.group.rotation.y = 0.25;
  desk.add(side.group);

  // Laptops on either side.
  const left = laptop(tex.laptopScreen('map'), 1.85, finish);
  left.position.set(-0.56, DESK.top, 0.12);
  left.rotation.y = 0.35;
  desk.add(left);
  const right = laptop(tex.laptopScreen('term'), 1.75, finish);
  right.position.set(0.56, DESK.top + 0.12, -0.12);
  right.rotation.y = -0.3;
  desk.add(right);
  // Laptop stand: two bent aluminum rails.
  for (const dx of [-0.09, 0.09]) {
    const rail = rbox(0.018, 0.12, 0.16, 0.004, finish.aluminum, {}, { shadow: true });
    rail.position.set(0.56 + dx * Math.cos(0.3), DESK.top + 0.06, -0.12 + dx * Math.sin(0.3));
    rail.rotation.y = -0.3;
    desk.add(rail);
  }

  // Split keyboard: its own station.
  const keyboard = buildKeyboard();
  keyboard.position.set(0, DESK.top + 0.004, 0.14);
  desk.add(keyboard);

  desk.add(at(rbox(0.24, 0.003, 0.2, 0.0014, 0x1e1e22, { roughness: 0.9 }), 0.42, DESK.top + 0.0015, 0.12)); // mouse pad
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.035, 24, 12), mat(0x1a1a1e, { roughness: 0.55 }));
  mouse.scale.set(0.9, 0.5, 1.5);
  mouse.castShadow = true;
  desk.add(at(mouse, 0.42, DESK.top + 0.012, 0.12));
  const wheel = cyl(0.006, 0.006, 0.006, 0x3a3b42, { roughness: 0.6 }, 12);
  wheel.rotation.z = Math.PI / 2;
  desk.add(at(wheel, 0.42, DESK.top + 0.027, 0.098));

  // The yellow Zero to One.
  desk.add(at(rbox(0.14, 0.025, 0.21, 0.003, 0xf2b632, { roughness: 0.6 }, { shadow: true }), 0.62, DESK.top + 0.0125, 0.2));
  desk.add(at(box(0.132, 0.019, 0.004, 0xf4f0e4), 0.62, DESK.top + 0.0125, 0.304)); // its pages
  desk.add(at(cyl(0.045, 0.045, 0.13, 0xdfe6e8, { roughness: 0.1, transparent: true, opacity: 0.4 }), 0.52, DESK.top + 0.065, -0.3)); // mason jar
  buildClutter(desk, DESK.top, { computer: main.group });

  // Desk lamp, warm: a fabric shade that glows brightest around the bulb,
  // on a turned ceramic base. Its light casts soft shadows across the desk.
  const shadeGlow = canvasTexture(8, 64, (g, w, h) => {
    const fade = g.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, '#6a5a44');
    fade.addColorStop(0.45, '#ffffff');
    fade.addColorStop(1, '#8a7658');
    g.fillStyle = fade;
    g.fillRect(0, 0, w, h);
  });
  const lampShade = mesh(
    new THREE.CylinderGeometry(0.07, 0.1, 0.13, 32, 1, true),
    mat(0xf3e6c8, { emissive: 0xffc27a, emissiveIntensity: 0.9, emissiveMap: shadeGlow, roughness: 0.95, side: THREE.DoubleSide }),
  );
  desk.add(at(lampShade, -0.66, DESK.top + 0.3, -0.24));
  for (const [y, r] of [[0.365, 0.07], [0.235, 0.1]]) {
    const rim = mesh(new THREE.TorusGeometry(r, 0.002, 6, 32), mat(0xcdbf9f, { roughness: 0.8 }));
    rim.rotation.x = Math.PI / 2;
    desk.add(at(rim, -0.66, DESK.top + y, -0.24));
  }
  const baseProfile = [[0, 0], [0.058, 0], [0.06, 0.012], [0.03, 0.03], [0.045, 0.09], [0.04, 0.16], [0.016, 0.2], [0.012, 0.24], [0, 0.24]].map(([x, y]) => new THREE.Vector2(x, y));
  desk.add(at(mesh(new THREE.LatheGeometry(baseProfile, 28), mat(0xdedad2, { roughness: 0.35 }), { shadow: true }), -0.66, DESK.top, -0.24));
  desk.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff3d6 })), -0.66, DESK.top + 0.29, -0.24)); // bulb
  const lampLight = new THREE.PointLight(0xffc27a, 0.8, 2.5, 2);
  lampLight.position.set(-0.66, DESK.top + 0.29, DESK.z - 0.24);
  softShadow(lampLight, 512, 0.5);
  scene.add(lampLight);

  const glow = new THREE.PointLight(0x9fb4ff, 0.9, 2.2, 2);
  glow.position.set(0.08, DESK.top + 0.38, DESK.z + 0.1);
  scene.add(glow);

  buildRingLight(scene);
  buildChair(scene, reflections);

  return { computer: main.group, keyboard, lampShade, lampLight, glow, screenCenterY: DESK.top + main.center };
}

function buildRingLight(scene) {
  const g = new THREE.Group();
  g.position.set(-0.92, 0, -1.6);
  g.add(rod([0, 0, 0], [0, 1.35, 0], 0.012, 0x111114, { metalness: 0.5 }));
  for (const a of [0, 2.1, 4.2]) g.add(rod([0, 0.45, 0], [Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22], 0.01, 0x111114));
  const ring = mesh(new THREE.TorusGeometry(0.2, 0.025, 12, 48), new THREE.MeshBasicMaterial({ color: 0x4a6bff }));
  ring.position.y = 1.55;
  ring.rotation.y = 0.5;
  g.add(ring);
  scene.add(g);
}

// The chair is a generated model (image-to-3D from a reference photo), about
// 1.9 units tall and centered on its origin. `reflections` is an environment
// map for its chrome, which would otherwise render black.
const CHAIR_HEIGHT = 1.12;

function buildChair(scene, reflections) {
  const g = new THREE.Group();
  // Swiveled out toward the room, off to the right, so it doesn't hide the screens.
  g.position.set(0.78, 0, -0.78);
  g.rotation.y = -Math.PI / 2 + 0.35;
  scene.add(g);
  model('chair').then((chair) => {
    const box = new THREE.Box3().setFromObject(chair);
    const scale = CHAIR_HEIGHT / (box.max.y - box.min.y);
    chair.scale.setScalar(scale);
    chair.position.y = -box.min.y * scale;
    chair.traverse((o) => {
      if (!o.isMesh) return;
      // Leather is a soft sheen; only the chrome mirrors the room.
      const chrome = o.material.metalness > 0.5;
      o.material.envMap = reflections;
      o.material.envMapIntensity = chrome ? 0.8 : 0.25;
      if (!chrome) o.material.roughness = 0.62;
    });
    g.add(chair);
  }).catch((err) => console.warn('chair:', err));
}

export { group };
