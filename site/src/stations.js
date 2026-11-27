import * as THREE from 'three';

const HOVER_COLOR = new THREE.Color(0xa78bfa);

// Station registry: each interactive object has meshes to hit-test, a camera
// pose to fly to, and an `open` action that runs on arrival.
//
//   stations.add({
//     id, name, hint,
//     object,                     // Object3D (or array) whose meshes are clickable
//     focus: { position, target } // Vector3s; omit for instant actions
//     open(), close()             // close is optional
//   })
export class Stations extends EventTarget {
  constructor({ scene, camera, controls, canvas, tooltip }) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.controls = controls;
    this.canvas = canvas;
    this.tooltip = tooltip;
    this.list = [];
    this.byMesh = new Map();
    this.hovered = null;
    this.active = null;
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    // Last known mouse position, so hover can follow the view as it turns
    // under a still cursor. Null when the mouse is off the canvas.
    this.mouse = null;
    this.lastView = { quaternion: new THREE.Quaternion(), fov: 0 };
    this.stale = false;
    // Set when something was added to the scene after the stations were.
    this.late = false;

    controls.addEventListener('hover', (e) => {
      if (e.pointerType !== 'mouse') return;
      this.mouse = { clientX: e.clientX, clientY: e.clientY, pointerType: 'mouse' };
      this.repick();
    });
    controls.addEventListener('leave', () => {
      this.mouse = null;
      this.setHovered(null);
    });
    controls.addEventListener('dragstart', () => {
      this.setHovered(null);
      this.stale = true;
    });
    controls.addEventListener('tap', (e) => this.onTap(e));
  }

  add(station) {
    station.materials = [];
    station.roots = [station.object].flat();
    this.adopt(station);
    this.list.push(station);
    return station;
  }

  // Register a station's meshes. Runs again before each hit-test and tint,
  // because models load after their station is added.
  adopt(station) {
    for (const root of station.roots) root.traverse((o) => {
      if (!o.isMesh || this.byMesh.has(o)) return;
      this.byMesh.set(o, station);
      // Clone so hover tint doesn't leak into shared materials.
      const clone = (m) => {
        if (!m.emissive) return m;
        const c = m.clone();
        station.materials.push({ material: c, base: c.emissive.clone(), intensity: c.emissiveIntensity });
        return c;
      };
      o.material = Array.isArray(o.material) ? o.material.map(clone) : clone(o.material);
    });
  }

  get(id) {
    return this.list.find((s) => s.id === id);
  }

  pick(x, y) {
    if (this.late) {
      for (const station of this.list) this.adopt(station);
      this.late = false;
    }
    this.ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    // Hit-test the whole scene so walls and furniture occlude stations behind them.
    const hit = this.raycaster.intersectObject(this.scene, true).find((h) => h.object.visible && !h.object.userData.noHit);
    return hit ? (this.byMesh.get(hit.object) ?? null) : null;
  }

  repick() {
    this.lastView.quaternion.copy(this.camera.quaternion);
    this.lastView.fov = this.camera.fov;
    this.stale = false;
    const m = this.mouse;
    this.setHovered(m ? this.pick(m.clientX, m.clientY) : null, m);
  }

  // Per frame: if the view moved under a still mouse (inertia, keys, a flight
  // landing), hit-test again so the highlight doesn't stick to the old object.
  update() {
    // Hover only shows in look mode; re-check once a flight lands.
    if (!this.mouse || this.controls.pointers.size > 0 || this.controls.mode !== 'look') {
      this.stale = true;
      return;
    }
    const moved = !this.camera.quaternion.equals(this.lastView.quaternion) || this.camera.fov !== this.lastView.fov;
    if (moved || this.stale) this.repick();
  }

  setHovered(station, point) {
    if (this.controls.mode !== 'look' || station === this.active) station = null;
    if (station !== this.hovered) {
      this.tint(this.hovered, false);
      this.tint(station, true);
      this.hovered = station;
      this.canvas.style.cursor = station ? 'pointer' : '';
    }
    if (station) {
      this.tooltip.show(station.name, station.hint, point);
    } else {
      this.tooltip.hide();
    }
  }

  tint(station, on) {
    if (!station) return;
    for (const { material, base, intensity } of station.materials) {
      if (on) {
        material.emissive.copy(base).lerp(HOVER_COLOR, 0.5);
        material.emissiveIntensity = Math.max(intensity, 0.35);
      } else {
        material.emissive.copy(base);
        material.emissiveIntensity = intensity;
      }
    }
  }

  onTap(e) {
    const station = this.pick(e.clientX, e.clientY);
    if (this.controls.mode === 'flying') return;
    if (!station) {
      if (this.active) this.close();
      this.setHovered(null);
      return;
    }
    if (station === this.active) return;
    // On touch, the first tap highlights and names it; the second opens it.
    if (e.pointerType !== 'mouse' && this.hovered !== station && this.controls.mode === 'look') {
      this.setHovered(station, e);
      return;
    }
    this.activate(station);
  }

  async activate(station) {
    this.setHovered(null);
    this.dispatchEvent(Object.assign(new Event('visit'), { station }));
    if (!station.focus) {
      station.open();
      return;
    }
    if (this.active) this.active.close?.();
    this.active = station;
    this.dispatchEvent(new Event('focusstart'));
    await this.controls.focus(station.focus.position, station.focus.target);
    if (this.active === station) station.open();
  }

  async close() {
    const station = this.active;
    if (!station) return;
    this.active = null;
    station.close?.();
    this.dispatchEvent(new Event('focusend'));
    await this.controls.back();
  }
}

// Camera pose `distance` meters from `target`, along `dir` (toward the room).
export function focusFrom(target, dir, distance) {
  const t = new THREE.Vector3(...target);
  const d = new THREE.Vector3(...dir).normalize().multiplyScalar(distance);
  return { target: t, position: t.clone().add(d) };
}
