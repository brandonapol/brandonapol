import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Photo textures from /public/textures and models from /public/models.
// Each file is fetched and uploaded
// once: every texture made from it shares one Source, so the same image can
// be used with different repeats, offsets and rotations for free.
// `pending` collects the loads for the loading screen.

export const pending = [];

const sources = new Map();

function source(name) {
  if (!sources.has(name)) {
    const entry = { source: new THREE.TextureSource(null), users: [], loaded: false };
    pending.push(
      new THREE.ImageLoader().loadAsync(`${import.meta.env.BASE_URL}textures/${name}.webp`).then((image) => {
        entry.source.data = image;
        entry.loaded = true;
        for (const t of entry.users) t.needsUpdate = true;
      }),
    );
    sources.set(name, entry);
  }
  return sources.get(name);
}

// `data` marks a texture as numbers (heights, roughness) rather than color.
export function photo(name, { repeat, offset, rotation = 0, mirror = false, wrap = false, data = false } = {}) {
  const entry = source(name);
  const t = new THREE.Texture();
  t.source = entry.source;
  t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (mirror) t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  else if (wrap || repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(...repeat);
  if (offset) t.offset.set(...offset);
  if (rotation) {
    t.center.set(0.5, 0.5);
    t.rotation = rotation;
  }
  entry.users.push(t);
  if (entry.loaded) t.needsUpdate = true;
  return t;
}

// A meshopt-compressed GLB. Resolves to its scene, set to cast and receive
// shadows. Generated models pack their textures as many small UV islands, so
// their maps are sampled without mipmaps: averaging down a level would smear
// neighboring islands into each other and show as seams.
const models = new Map();

export function model(name) {
  if (!models.has(name)) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const load = loader.loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`).then(({ scene }) => {
      scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;
        const map = o.material.map;
        if (map) {
          map.generateMipmaps = false;
          map.minFilter = THREE.LinearFilter;
          map.needsUpdate = true;
        }
      });
      return scene;
    });
    pending.push(load);
    models.set(name, load);
  }
  // Each caller gets its own copy; geometry and materials are shared.
  return models.get(name).then((scene) => scene.clone());
}

// Fit a loaded model to a real-world height, standing on y = 0 and centered
// on its own footprint. With `back`, its back sits on z = 0 instead, for
// things that hang against a wall.
export function standing(scene, height, { back = false } = {}) {
  const box = new THREE.Box3().setFromObject(scene);
  const scale = height / (box.max.y - box.min.y);
  const center = box.getCenter(new THREE.Vector3());
  scene.scale.setScalar(scale);
  scene.position.set(-center.x * scale, -box.min.y * scale, -(back ? box.min.z : center.z) * scale);
  return scene;
}

// A model in its own group, so it can be positioned before it has loaded.
export function prop(name, height, opts) {
  const g = new THREE.Group();
  model(name)
    .then((scene) => g.add(standing(scene, height, opts)))
    .catch((err) => console.warn(`${name}:`, err));
  return g;
}

// Wood from one neutral oak photo: the material color sets the species.
// The grain runs along v; `across` turns it to run along u.
export function wood(color, { repeat = [1, 1], across = false, ...opts } = {}) {
  const map = photo('wood', { repeat, mirror: true, rotation: across ? Math.PI / 2 : 0 });
  // The grain doubles as a roughness map: the pores are duller than the figure.
  return new THREE.MeshStandardMaterial({ color, roughness: 0.75, map, bumpMap: map, roughnessMap: map, bumpScale: 0.35, ...opts });
}

// Book spines come twelve to a sheet, in equal columns.
const SHEET = { width: 1344, column: 112, inset: 4 };
export const SPINES = {
  sheets: 3,
  perSheet: 12,
  // Sheet 1 carries the titled books from the library card: columns 0-3, 10, 11.
  titled: [0, 1, 2, 3, 10, 11],
  // Average cover color per spine, for the faces that aren't the spine.
  covers: [
    0x622a2b, 0x1e304e, 0x2f422c, 0xe1c7b1, 0xd59019, 0x322d25, 0xcb5419, 0x1a5755, 0x653c23, 0x242424, 0x791823, 0x2d452b,
    0xb1bfc7, 0xb1b1b1, 0x70a4c5, 0x672b29, 0x5a603c, 0xb89974, 0xc82e2a, 0x373738, 0xdfcbb3, 0x51253f, 0x9b9e71, 0x8c4025,
    0x35404e, 0x602b29, 0xd3b58f, 0x332b2a, 0xaf7e50, 0x404a38, 0x5b6774, 0xd4ae61, 0xa05638, 0xc5b8a8, 0x233d3f, 0x5c3745,
  ],
};

export function spine(index) {
  const sheet = Math.floor(index / SPINES.perSheet) + 1;
  const column = index % SPINES.perSheet;
  return photo(`books-${sheet}`, {
    repeat: [(SHEET.column - 2 * SHEET.inset) / SHEET.width, 1],
    offset: [(column * SHEET.column + SHEET.inset) / SHEET.width, 0],
  });
}
