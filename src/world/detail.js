// Keep seeded placement, footprints and the prop index synchronous. A part is a recipe for
// vertices only. Placement can still request exact bounds, e.g. Solano's ground-floor audit.
import * as THREE from 'three';
import { box as makeBox, cyl as makeCylinder, merge as combine } from '../core/util.js';

// A placement reads a shared prototype. Transform only its own range of the
// destination streams, so even large models never need a full clone.
export class Placement {
  constructor(source, transform) {
    this.attributes = source.attributes;
    this.transform = transform;
  }
}

// The two urban districts place thousands of boxes. Reuse a non-indexed
// template instead of allocating and discarding an indexed mesh for each.
// No yield between filling the scratch box and copying its 36 vertices.
const unit = makeBox(1, 1, 1, 0, 0, 0, 0).attributes;
const scratch = makeBox(1, 1, 1, 0, 0, 0, 0);
const colour = new THREE.Color();
class BoxPart {
  constructor(args) {
    this.attributes = unit;
    this.args = args;
  }
  computeBoundingBox() {
    const g = this.fill();
    g.computeBoundingBox();
    this.boundingBox = g.boundingBox;
    g.boundingBox = null;
  }
  deleteAttribute(name) { if (name === 'aWin') this.win = undefined; }
  fill() {
    const [w, h, d, x, y, z, hex, rx, ry, rz] = this.args;
    const { position, normal, color } = scratch.attributes;
    normal.array.set(unit.normal.array);
    colour.set(hex);
    // Most facade parts only translate. Fold that into the copy, retaining
    // the Float32 rounding that precedes translation in the geometry builder.
    const rotated = rx || ry || rz;
    const dx = rotated ? 0 : x, dy = rotated ? 0 : y, dz = rotated ? 0 : z;
    for (let i = 0; i < 36; i++) {
      position.setXYZ(i, Math.fround(unit.position.getX(i) * w) + dx,
        Math.fround(unit.position.getY(i) * h) + dy, Math.fround(unit.position.getZ(i) * d) + dz);
      color.setXYZ(i, colour.r, colour.g, colour.b);
    }
    if (rx) scratch.rotateX(rx);
    if (rz) scratch.rotateZ(rz);
    if (ry) scratch.rotateY(ry);
    if (rotated) scratch.translate(x, y, z);
    if (this.pose) {
      const { x, y, z, yaw } = this.pose;
      if (yaw) scratch.rotateY(yaw);
      scratch.translate(x, y, z);
    }
    return scratch;
  }
}

// The native box builder flips face normals for signed dimensions. Keep its
// exact behaviour for the few inverted or flat pieces in the emissive trim.
function boxRecipe(...args) {
  return args[0] > 0 && args[1] > 0 && args[2] > 0 ? new BoxPart(args) : makeBox(...args);
}

// Queued batches need their attribute layout and vertex counts for shader
// compilation and registration. Their final streams can wait for the merge.
export function batch(list, deferred = false) {
  const geometry = new THREE.BufferGeometry();
  let vertices = 0;
  for (const part of list) vertices += part.attributes.position.count;
  const first = list[0];
  const length = deferred ? 0 : vertices;
  for (const [name, a] of Object.entries(first.attributes)) {
    const data = new a.array.constructor(length * a.itemSize);
    geometry.setAttribute(name, new THREE.BufferAttribute(data, a.itemSize, a.normalized));
  }
  if (first instanceof BoxPart && first.win !== undefined)
    geometry.setAttribute('aWin', new THREE.BufferAttribute(new Float32Array(length), 1));
  if (deferred) {
    for (const a of Object.values(geometry.attributes)) {
      a.count = vertices;
      a.array = null;
    }
  }
  return geometry;
}

// Sorting needs the same box sphere as the eager build. Keep the inner loop
// on packed XYZ floats, with a deadline check between short runs of vertices.
function* boundsSteps(positions) {
  const bounds = new THREE.Box3(), { min, max } = bounds;
  for (let start = 0; start < positions.length; start += 128 * 3) {
    yield 'bounds';
    const end = Math.min(start + 128 * 3, positions.length);
    for (let i = start; i < end; i += 3) {
      const x = positions[i], y = positions[i + 1], z = positions[i + 2];
      if (x < min.x) min.x = x;
      if (y < min.y) min.y = y;
      if (z < min.z) min.z = z;
      if (x > max.x) max.x = x;
      if (y > max.y) max.y = y;
      if (z > max.z) max.z = z;
    }
  }
  return bounds.getBoundingSphere(new THREE.Sphere());
}

export function* mergeSteps(list, target = batch(list)) {
  const attributes = Object.entries(target.attributes);
  for (const [name, a] of attributes) {
    if (a.array !== null) continue;
    const Type = list[0].attributes[name]?.array.constructor ?? Float32Array;
    a.array = new Type(a.count * a.itemSize);
  }
  const view = new THREE.BufferGeometry();
  // Reuse the attribute wrappers across placement windows. Only the typed
  // array views change. This geometry never reaches the renderer.
  for (const name of ['position', 'normal']) view.setAttribute(name, new THREE.BufferAttribute(new Float32Array(0), 3));
  let offset = 0;
  for (let i = 0; i < list.length; i++) {
    const p = list[i], box = p instanceof BoxPart;
    const g = box ? p.fill() : p;
    for (const [name, a] of attributes) {
      if (box && name === 'aWin') { a.array.fill(p.win, offset, offset + 36); continue; }
      const src = g.attributes[name].array;
      for (let k = 0; k < src.length; k += 8192) {
        if (k) yield;
        a.array.set(src.length <= 8192 ? src : src.subarray(k, k + 8192), offset * a.itemSize + k);
      }
    }
    const count = g.attributes.position.count;
    if (p instanceof Placement) {
      for (let j = 0; j < count; j += 128) {
        if (j) yield;
        const start = (offset + j) * 3, end = start + Math.min(128, count - j) * 3;
        for (const name of ['position', 'normal']) {
          const attr = view.attributes[name];
          attr.array = target.attributes[name].array.subarray(start, end);
          attr.count = (end - start) / 3;
        }
        p.transform(view);
      }
    } else if (!box) g.dispose();
    offset += count;
    list[i] = null;
    yield;
  }
  list.length = 0;
  if (offset !== target.attributes.position.count) throw Error('Static batch size changed');
  target.boundingSphere = yield* boundsSteps(target.attributes.position.array);
  return target;
}

export function detailPlan() {
  const jobs = [];
  const merge = (list, phase = 'merge') => {
    const g = batch(list, true);
    jobs.push({ phase, steps: mergeSteps(list, g) });
    return g;
  };
  return {
    merge,
    *build() {
      for (const { phase, steps } of jobs) {
        yield phase;
        yield* steps;
      }
      jobs.length = 0;
    },
    // Kit and cylinder counts come from the exact geometry. Walls and
    // trim have a known size even before the first vertex is written.
    key(parts) {
      return {
        ...parts, merge,
        box: boxRecipe,
        withWin(p, k = 0) {
          if (!(p instanceof BoxPart)) return parts.withWin(p, k);
          p.win = k;
          return p;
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
export const box = (...args) => planning ? boxRecipe(...args) : makeBox(...args);
export const cyl = makeCylinder;
export const merge = parts => planning ? parts : combine(parts);

export function placeParts(batch, parts, x, y, z, yaw) {
  if (!Array.isArray(parts)) return; // empty model channel
  const pose = { x, y, z, yaw };
  for (const part of parts) {
    if (part instanceof BoxPart) {
      part.pose = pose;
      batch.push(part);
    } else {
      batch.push(new Placement(part, g => {
        if (yaw) g.rotateY(yaw);
        g.translate(x, y, z);
      }));
    }
  }
}
