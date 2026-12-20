// Only the merged, non-instanced shadow casters opt in. StaticDrawUsage alone
// also describes mutable meshes (including vehicles). Keep position and index
// intact for shadow tiles, bounds and picking, and leave extra streams alone.
import * as THREE from 'three';

function eligible(mesh) {
  if (!mesh.isMesh || mesh.userData.shadowStatic !== true || mesh.userData.shadowMoving ||
      mesh.isInstancedMesh || mesh.isBatchedMesh || mesh.isSkinnedMesh) return false;
  const g = mesh.geometry, { position, normal, color } = g.attributes;
  return !g.isInstancedBufferGeometry && !Object.keys(g.morphAttributes).length && [position, normal, color].every(a =>
    a?.isBufferAttribute && a.usage === THREE.StaticDrawUsage && !a.normalized &&
    a.itemSize === 3 && a.count === position.count && a.array instanceof Float32Array);
}

// Four-byte alignment without a fourth shader component. In particular the
// town shares its RGB material with unpacked lamps and animated objects.
class PackedAttribute extends THREE.InterleavedBufferAttribute {
  constructor(count, signed, probe) {
    const bytes = signed ? new Int8Array(count * 4) : new Uint8Array(count * 4);
    super(new THREE.InterleavedBuffer(bytes, 4), 3, 0, true);
    this.signed = signed;
    // The frontage survey reads tightly packed float XYZ directly in these
    // two districts. WebGL binds data.array, independently of that CPU view.
    this.probe = probe;
  }

  get array() { return this.probe ?? this.data.array; }

  // Mesh.raycast interpolates a hit normal through these accessors. If a
  // picker requests it, keep the decoded copy for subsequent hits.
  getX(i) { restore(this); return super.getX(i); }
  getY(i) { restore(this); return super.getY(i); }
  getZ(i) { restore(this); return super.getZ(i); }
}

// The fourth byte is padding on the GPU. In the recovery copy it stores
// repeat count minus one: one word per constant face/colour run, up to 256
// vertices. Keep the packed stream itself if runs would save nothing.
function* encode(attr, src) {
  const { data, probe, signed } = attr;
  const dst = data.array ??= new (signed ? Int8Array : Uint8Array)(data.count * 4);
  const scale = signed ? 127 : 255;
  const words = new Uint32Array(dst.buffer);
  let runs = 0, start = 0;
  for (let i = 0; i < words.length; i++) {
    if (!(i % 4096)) yield 'pack';
    for (let j = 0; j < 3; j++) {
      const v = src[i * 3 + j];
      if (!(v >= (signed ? -1.00001 : 0) && v <= 1.00001)) return false;
      dst[i * 4 + j] = Math.round(v * scale);
    }
    if (!i || words[i] !== words[start] || i - start === 256) { runs++; start = i; }
  }
  if (!probe && runs < words.length) {
    const backup = data.runs = new Uint32Array(runs);
    let n = 0;
    for (let i = 0; i < words.length;) {
      if (!(n % 512)) yield 'pack';
      const first = i++, word = words[first];
      while (i < words.length && i - first < 256 && words[i] === word) i++;
      backup[n++] = word | ((i - first - 1) << 24);
    }
  }
  return true;
}

function restore(attr) {
  const { data, probe } = attr;
  if (data.array) return;
  if (probe) {
    for (const _ of encode(attr, probe)) { /* synchronous context restore */ }
  } else {
    const words = new Uint32Array(data.count);
    let offset = 0;
    for (const run of data.runs) {
      const end = offset + (run >>> 24) + 1;
      words.fill(run & 0xffffff, offset, end);
      offset = end;
    }
    data.array = attr.signed ? new Int8Array(words.buffer) : new Uint8Array(words.buffer);
  }
}

export function staticPack() {
  const recover = new Set();

  // Staged districts still have empty float streams at reserve time. Reserve
  // the smaller GPU buffers instead, but let mergeSteps finish on floats.
  function prepare(root) {
    const replacements = new Map();
    root.traverse(mesh => {
      if (!eligible(mesh)) return;
      const geometry = mesh.geometry, { normal, color } = geometry.attributes;
      const district = mesh.userData.waterfront?.district;
      const probe = district === 'old' || district === 'key';
      replacements.set(normal, { geometry, name: 'normal', attr: new PackedAttribute(normal.count, true, probe ? normal.array : null) });
      replacements.set(color, { geometry, name: 'color', attr: new PackedAttribute(color.count, false, null) });
    });
    return replacements;
  }

  function* finish(replacements, buffers) {
    for (const [source, { geometry, name, attr }] of replacements) {
      if (!geometry.boundingBox) {
        // A single computeBoundingBox on a distant district can overrun the
        // progressive frame budget. Publish only the complete box.
        const box = new THREE.Box3(), v = new THREE.Vector3(), p = geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          if (!(i % 4096)) yield 'pack-bounds';
          box.expandByPoint(v.fromBufferAttribute(p, i));
        }
        geometry.boundingBox = box;
      }
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      if (!(yield* encode(attr, source.array))) {
        // Out-of-gamut data must stay float. The original was never reserved.
        buffers?.delete(attr);
        continue;
      }
      geometry.setAttribute(name, attr);
      if (!attr.data.runs && !attr.probe) continue;
      recover.add(attr);
      geometry.addEventListener('dispose', () => recover.delete(attr));
      attr.data.onUpload(function () {
        // r187 also calls this after every partial bufferSubData.
        if (!buffers?.has(attr)) this.array = null;
      });
    }
    replacements.clear();
  }

  return { prepare, finish, restore() { for (const attr of recover) restore(attr); } };
}
