import * as THREE from 'three';
import { mat, mesh, box, rbox, cyl, rod, at, canvasTexture, rng } from '../util.js';
import { prop, model, standing, wood } from '../assets.js';

// The things that pile up on a desk that gets used. Positions are in the
// desk's frame: x across, z toward the chair, `top` the height of the surface.

function mug() {
  const g = new THREE.Group();
  const ceramic = mat(0x2f4a5a, { roughness: 0.25 });
  const profile = [[0, 0], [0.036, 0], [0.04, 0.004], [0.04, 0.09], [0.037, 0.092], [0.036, 0.012], [0, 0.01]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(profile, 28), ceramic, { shadow: true }));
  const handle = mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 20, Math.PI), ceramic);
  handle.rotation.z = -Math.PI / 2;
  g.add(at(handle, 0.04, 0.048, 0));
  g.add(at(cyl(0.036, 0.036, 0.002, 0x2a1a10, { roughness: 0.15 }, 24), 0, 0.078, 0)); // coffee
  g.add(at(cyl(0.05, 0.05, 0.004, 0xb08a5c, { roughness: 0.95 }, 24), 0, -0.002, 0)); // cork coaster
  return g;
}

function notebook() {
  const g = new THREE.Group();
  g.add(at(rbox(0.15, 0.014, 0.21, 0.004, 0x18191c, { roughness: 0.75 }, { shadow: true }), 0, 0.007, 0));
  g.add(at(box(0.146, 0.01, 0.206, 0xefe9da, { roughness: 0.9 }), 0.003, 0.007, 0)); // page edges
  g.add(at(box(0.008, 0.0155, 0.212, 0x8f76e8, { roughness: 0.8 }), 0.05, 0.007, 0)); // elastic band
  const pen = new THREE.Group();
  pen.add(cyl(0.0045, 0.0045, 0.13, 0x1c1c20, { roughness: 0.4 }, 10));
  pen.add(at(cyl(0.0045, 0.001, 0.012, 0xb9bcc2, { metalness: 0.8, roughness: 0.3 }, 10), 0, -0.071, 0));
  pen.add(at(box(0.002, 0.035, 0.004, 0xb9bcc2, { metalness: 0.8, roughness: 0.3 }), 0.005, 0.045, 0));
  pen.rotation.set(Math.PI / 2, 0, 0.5);
  g.add(at(pen, -0.02, 0.019, 0.01));
  return g;
}

function phone() {
  const g = new THREE.Group();
  g.add(at(rbox(0.072, 0.008, 0.15, 0.0038, 0x1d2126, { roughness: 0.35, metalness: 0.3 }, { shadow: true }), 0, 0.004, 0));
  g.add(at(rbox(0.03, 0.002, 0.03, 0.0009, 0x101214, { roughness: 0.2 }), -0.015, 0.009, -0.05)); // camera bump
  for (const [x, z] of [[-0.021, -0.056], [-0.009, -0.044]]) g.add(at(cyl(0.005, 0.005, 0.001, 0x05060a, { roughness: 0.05 }, 12), x, 0.0105, z));
  return g;
}

function penCup() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.032, 0.09, 20, 1, true), mat(0x3a3b42, { roughness: 0.6, side: THREE.DoubleSide }), { shadow: true }).translateY(0.045));
  g.add(at(cyl(0.032, 0.032, 0.004, 0x3a3b42, { roughness: 0.6 }, 20), 0, 0.002, 0));
  const r = rng(23);
  const colors = [0x1c1c20, 0xc0392b, 0x2f6fb0, 0xe0b23a, 0x1c1c20, 0x3a8f5a];
  colors.forEach((c, i) => {
    const a = (i / colors.length) * Math.PI * 2;
    const base = [Math.cos(a) * 0.012, 0.005, Math.sin(a) * 0.012];
    const tip = [Math.cos(a) * (0.024 + r() * 0.01), 0.13 + r() * 0.03, Math.sin(a) * (0.024 + r() * 0.01)];
    g.add(rod(base, tip, 0.0038, c, { roughness: 0.5 }));
  });
  return g;
}

// A wind-up metronome: every music teacher's desk has one.
function metronome() {
  const g = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(0.022, 0.05, 0.16, 4), wood(0x6b3f22, { roughness: 0.6 }), { shadow: true });
  body.rotation.y = Math.PI / 4;
  g.add(at(body, 0, 0.08, 0));
  g.add(at(box(0.04, 0.11, 0.002, 0xe8dfc8, { roughness: 0.8 }), 0, 0.085, 0.027).rotateX(-0.17)); // scale plate
  const arm = rod([0, 0.03, 0.031], [0.02, 0.15, 0.012], 0.0015, 0xb9bcc2, { metalness: 0.8, roughness: 0.3 });
  g.add(arm);
  g.add(at(box(0.012, 0.014, 0.006, 0xc9a44a, { metalness: 0.8, roughness: 0.35 }), 0.013, 0.11, 0.019)); // sliding weight
  return g;
}

function duck() {
  const g = new THREE.Group();
  const yellow = mat(0xf2c21b, { roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), yellow);
  body.scale.set(1.2, 0.85, 1);
  g.add(at(body, 0, 0.017, 0));
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.013, 14, 10), yellow), 0.014, 0.038, 0));
  const beak = cyl(0.001, 0.006, 0.012, 0xe2701c, { roughness: 0.5 }, 8);
  beak.rotation.z = -Math.PI / 2;
  g.add(at(beak, 0.03, 0.036, 0));
  for (const z of [-0.006, 0.006]) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.0018, 6, 6), mat(0x111111)), 0.024, 0.042, z));
  return g;
}

function stickyNote(color, seed) {
  const r = rng(seed);
  const map = canvasTexture(96, 96, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(30,30,60,0.75)';
    c.lineWidth = 3;
    c.lineCap = 'round';
    // A few lines of handwriting, as squiggles.
    for (let line = 0; line < 4; line++) {
      c.beginPath();
      const y = 22 + line * 18;
      const end = 30 + r() * 52;
      c.moveTo(12, y);
      for (let x = 12; x < end; x += 6) c.lineTo(x + 6, y + (r() - 0.5) * 7);
      c.stroke();
    }
  });
  return mesh(new THREE.PlaneGeometry(0.05, 0.05), mat(0xffffff, { map, roughness: 0.9, side: THREE.DoubleSide }));
}

// A dock behind the monitors with its tangle of cables.
function dock() {
  const g = new THREE.Group();
  g.add(at(rbox(0.13, 0.024, 0.07, 0.006, 0x24252a, { roughness: 0.5, metalness: 0.4 }, { shadow: true }), 0, 0.012, 0));
  g.add(at(mesh(new THREE.PlaneGeometry(0.004, 0.004), new THREE.MeshBasicMaterial({ color: 0x7cf29a })), 0.05, 0.014, 0.0352));
  const cable = mat(0x0c0c0e, { roughness: 0.7 });
  const runs = [
    [[-0.04, 0.012, -0.035], [-0.1, 0.004, -0.06], [-0.22, 0.004, 0.0], [-0.2, 0.004, 0.09]],
    [[0, 0.012, -0.035], [0.02, 0.004, -0.07], [-0.3, 0.004, -0.05], [-0.62, 0.004, 0.03]],
    [[0.04, 0.012, -0.035], [0.1, 0.004, -0.05], [0.2, 0.004, 0.02], [0.24, 0.05, 0.12]],
  ];
  for (const pts of runs) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    g.add(mesh(new THREE.TubeGeometry(curve, 28, 0.0024, 6), cable));
  }
  return g;
}

export function buildClutter(desk, top, { computer }) {
  const put = (object, x, z, turn = 0) => {
    object.position.set(x, top, z);
    object.rotation.y = turn;
    desk.add(object);
    return object;
  };
  put(mug(), 0.24, 0.0, -0.9).position.y += 0.004;
  put(notebook(), -0.3, 0.21, 0.14).position.y += 0.004;
  put(phone(), 0.2, 0.25, -0.25).position.y += 0.004;
  put(penCup(), 0.69, -0.3);
  put(metronome(), 0.37, -0.29, -0.35);
  put(dock(), 0.3, -0.33);
  put(duck(), 0.2, -0.235, -0.7).position.y += 0.01; // on the monitor's base plate
  // Headphones laid flat on the book at the right of the desk.
  const cans = new THREE.Group();
  model('headphones')
    .then((scene) => {
      const inner = new THREE.Group();
      inner.add(standing(scene, 0.19));
      inner.rotation.x = -Math.PI / 2;
      cans.add(inner);
      // Tipped over, they rest on whatever is now lowest.
      cans.updateMatrixWorld(true);
      inner.position.y -= new THREE.Box3().setFromObject(inner).min.y - cans.getWorldPosition(new THREE.Vector3()).y;
    })
    .catch((err) => console.warn('headphones:', err));
  put(cans, 0.62, 0.2, 0.5).position.y += 0.026;
  // The little bust of Bach.
  put(prop('bach', 0.16), -0.17, -0.28, 0.25);

  // An energy bar, a carabiner of keys, a couple of guitar picks.
  put(rbox(0.11, 0.012, 0.036, 0.005, 0xc9772c, { roughness: 0.35, metalness: 0.5 }, { shadow: true }), -0.02, 0.31, 0.2).position.y += 0.01;
  const biner = mesh(new THREE.TorusGeometry(0.022, 0.004, 8, 24), mat(0xd9782b, { metalness: 0.7, roughness: 0.35 }));
  biner.scale.set(1, 1.7, 1);
  biner.rotation.x = Math.PI / 2;
  put(biner, 0.5, 0.31, 0.4).position.y += 0.004;
  for (const [x, z, c] of [[0.09, 0.3, 0xc0392b], [0.075, 0.325, 0x2a8f7a]]) {
    put(cyl(0.012, 0.012, 0.001, c, { roughness: 0.4 }, 3), x, z, x * 30).position.y += 0.0045;
  }

  // Sticky notes on the bottom bezel of the main monitor. They belong to
  // the computer, so clicking through them still opens it.
  const notes = [[-0.27, 0xfff27a, 3, 0.05], [-0.2, 0xff9fc0, 5, -0.06]];
  for (const [x, color, seed, tilt] of notes) {
    const note = stickyNote(`#${color.toString(16)}`, seed);
    note.position.set(x, 0.2 + 0.012, 0.0075);
    note.rotation.z = tilt;
    computer.add(note);
  }
}
