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

// One page owns one renderer. Its restore hook must also see streams packed
// on later visits, after the initial reservation table has been consumed.
const recover = new Set();

export function staticPack() {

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
      // A render list can outlive the last draw of a retired district. Drop
      // both recovery formats immediately, including the frontage survey.
      function retire() {
        geometry.removeEventListener('dispose', retire);
        recover.delete(attr);
        attr.data.runs = attr.data.array = attr.probe = null;
        attr.data.onUpload(() => {});
      }
      geometry.addEventListener('dispose', retire);
      attr.data.onUpload(function () {
        // r187 also calls this after every partial bufferSubData.
        if (!buffers?.has(attr)) this.array = null;
      });
    }
    replacements.clear();
  }

  return { prepare, finish, restore() { for (const attr of recover) restore(attr); } };
}

// The city builders also register collision, traffic and interactive props.
// Replaying registration would duplicate them. Keep a lossless, compressed
// vertex source for immutable batches only. Never retain the geometry, upload
// buffers, recovery runs or a generator closed over the placement lists.
function compress(bytes) {
  const stream = bytes.stream().pipeThrough(new CompressionStream('deflate'));
  return new Response(stream).arrayBuffer();
}

export function archiveBatch(geometry) {
  const layout = [], parts = [];
  const save = (name, a) => {
    const packed = a instanceof PackedAttribute;
    if (packed) restore(a);
    const data = a.array;
    layout.push({ name, type: data.constructor, length: data.length, size: a.itemSize,
      packed: packed && !a.probe, normalized: !packed && a.normalized });
    parts.push(data);
  };
  for (const [name, a] of Object.entries(geometry.attributes)) save(name, a);
  if (geometry.index) save(null, geometry.index);
  return { layout, bytes: compress(new Blob(parts)), box: geometry.boundingBox, sphere: geometry.boundingSphere };
}

export function* waitFor(promise) {
  let done = false, value, error;
  promise.then(result => { value = result; done = true; }, err => { error = err; done = true; });
  while (!done) yield 'decode';
  if (error) throw error;
  return value;
}

export function* rebuildBatch(batch) {
  const bytes = yield* waitFor(batch.bytes);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  const decoded = yield* waitFor(new Response(stream).arrayBuffer());
  const g = new THREE.BufferGeometry();
  g.boundingBox = batch.box;
  g.boundingSphere = batch.sphere;
  let offset = 0;
  for (const { name, type, length, size, packed, normalized } of batch.layout) {
    // Separate buffers so the position view cannot retain the other streams.
    const end = offset + type.BYTES_PER_ELEMENT * length;
    const data = new type(decoded.slice(offset, end));
    offset = end;
    let a;
    if (packed) {
      const values = new Float32Array(length / 4 * 3), scale = type === Int8Array ? 127 : 255;
      for (let i = 0, j = 0; i < length; i += 4) {
        if (!(i % 16384)) yield 'unpack';
        for (let k = 0; k < 3; k++) values[j++] = data[i + k] / scale;
      }
      a = new THREE.BufferAttribute(values, size);
    } else a = new THREE.BufferAttribute(data, size, normalized);
    if (name === null) g.setIndex(a);
    else g.setAttribute(name, a);
    yield 'streams';
  }
  return g;
}
