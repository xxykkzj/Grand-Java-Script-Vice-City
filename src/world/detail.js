// Keep seeded placement, footprints and the prop index synchronous. A part is a recipe for
// vertices only. Placement can still request exact bounds, e.g. Solano's ground-floor audit.
import * as THREE from 'three';
import { box as makeBox, cyl as makeCylinder, merge as combine } from '../core/util.js';

class Part {
  constructor(make, count) {
    this.make = make;
    this.count = count;
  }
  geometry() { return this.value ||= this.make(); }
  get attributes() {
    return this.count ? { position: { count: this.count } } : this.geometry().attributes;
  }
  computeBoundingBox() {
    const g = this.geometry();
    g.computeBoundingBox();
    this.boundingBox = g.boundingBox;
  }
  deleteAttribute(name) {
    if (this.value) this.value.deleteAttribute(name);
    else this.remove = name;
    return this;
  }
}

// Static batches here are non-indexed. Copy a few parts at a time, retaining the same
// attributes and order as mergeGeometries. Release each recipe once its data has moved.
export function* mergeSteps(list, target = new THREE.BufferGeometry()) {
  let count = 0;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (p instanceof Part) {
      const g = list[i] = p.geometry();
      if (p.remove) g.deleteAttribute(p.remove);
    } else if (typeof p === 'function') list[i] = p();
    count += list[i].attributes.position.count;
    yield;
  }
  for (const [name, a] of Object.entries(list[0].attributes)) {
    const data = new a.array.constructor(count * a.itemSize);
    target.setAttribute(name, new THREE.BufferAttribute(data, a.itemSize, a.normalized));
    let offset = 0;
    for (let i = 0; i < list.length; i++) {
      const src = list[i].attributes[name].array;
      for (let k = 0; k < src.length; k += 16384) {
        data.set(src.length <= 16384 ? src : src.subarray(k, k + 16384), offset + k);
        if (k || !(i % 32)) yield;
      }
      offset += src.length;
    }
    yield;
  }
  for (let i = 0; i < list.length; i++) {
    list[i].dispose();
    if (!(i % 128)) yield;
  }
  list.length = 0;
  // Sorting asks even uncullable meshes for a sphere on first draw. A conservative
  // box sphere avoids a full scan in the player's first frame in the district.
  const pos = target.attributes.position, bounds = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    if (!(i % 2048)) yield;
    bounds.expandByPoint(v.fromBufferAttribute(pos, i));
  }
  target.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
  return target;
}

export function detailPlan() {
  const jobs = [];
  const merge = list => {
    const g = new THREE.BufferGeometry();
    jobs.push(mergeSteps(list, g));
    return g;
  };
  return {
    merge,
    *build() {
      for (const job of jobs) yield* job;
      jobs.length = 0;
    },
    // Keep the lamp kit eager. Its height feeds the shared light map. Other kits, walls
    // and trim can be generated on demand after their lot and window seed are fixed.
    key(parts) {
      return {
        merge,
        box: (...args) => new Part(() => parts.box(...args), 36),
        cyl: (...args) => new Part(() => parts.cyl(...args)),
        kitGeometry: (id, opts) => id === 'lamp1' ? parts.kitGeometry(id, opts) : new Part(() => parts.kitGeometry(id, opts)),
        withWin(p, k) {
          if (!(p instanceof Part)) return parts.withWin(p, k);
          return new Part(() => parts.withWin(p.geometry(), k), p.count);
        },
      };
    },
  };
}

// Palisade's model factories also supply the colliders, anchors and night lights.
// Capture only during the synchronous placement pass, never across a frame or a yield.
let planning = false;
export function planModels(register) {
  planning = true;
  try { return register(); } finally { planning = false; }
}
export const box = (...args) => planning ? () => makeBox(...args) : makeBox(...args);
export const cyl = (...args) => planning ? () => makeCylinder(...args) : makeCylinder(...args);
export const merge = parts => planning ? parts : combine(parts);

export function placeParts(batch, parts, x, y, z, yaw) {
  if (!Array.isArray(parts)) return; // empty model channel
  for (const part of parts) batch.push(() => {
    const g = typeof part === 'function' ? part() : part;
    if (yaw) g.rotateY(yaw);
    return g.translate(x, y, z);
  });
}
