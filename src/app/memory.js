// On demand only. Inventory includes hidden groups. Draw counts come from the last
// scene pass so inspecting a snapshot never redraws, changes visibility or warms a grid.
import { DoubleSide } from 'three';

function empty() {
  return { geometryBytes: 0, textureBytes: 0, triangles: 0, calls: 0, drawnTriangles: 0 };
}

function instances(o) {
  if (o.isInstancedMesh) return o.count;
  const g = o.geometry;
  return g.isInstancedBufferGeometry ? Math.min(g.instanceCount, g._maxInstanceCount ?? Infinity) : 1;
}

function triangles(o, group) {
  if (!o.isMesh && !o.isSprite) return 0;
  const g = o.geometry, r = g.drawRange;
  const count = g.index?.count ?? g.attributes.position.count;
  const start = Math.max(r.start, group?.start ?? 0);
  const end = Math.min(count, r.start + r.count, group ? group.start + group.count : count);
  return Math.max(0, end - start) / 3 * instances(o);
}

export function memory(game, keyCity) {
  const { scene, renderer, gps, city, parkWorld, palisadeWorld } = game;
  const roots = new Map([[city.group, 'oldTown'], [keyCity.group, 'solano'],
    [parkWorld.group, 'sawgrass'], [palisadeWorld.group, 'palisade']]);
  const groups = Object.fromEntries([...roots.values(), 'global', 'shared'].map(k => [k, empty()]));
  const owners = new Map(), resources = new Map();
  // Attribute views, indices, shared instance matrices and texture views may alias.
  function retain(key, owner, field, bytes) {
    if (!key || !bytes) return;
    const prev = resources.get(key);
    if (!prev) resources.set(key, { owner, field, bytes });
    else if (prev.owner !== owner) prev.owner = 'shared';
  }
  function texture(t, owner) {
    if (!t?.isTexture || t.isRenderTargetTexture) return;
    for (const image of [].concat(t.image || [])) {
      const buf = image.data?.buffer;
      retain(buf || image, owner, 'textureBytes', buf?.byteLength ?? image.width * image.height * 4);
    }
  }
  function visit(o, parent) {
    const owner = roots.get(o) ?? parent;
    const g = o.geometry;
    if (g) {
      owners.set(o, owner);
      for (const a of [g.index, ...Object.values(g.attributes), ...Object.values(g.morphAttributes).flat(),
        o.instanceMatrix, o.instanceColor]) {
        const buf = a?.array?.buffer;
        retain(buf, owner, 'geometryBytes', buf?.byteLength);
      }
      for (const m of [].concat(o.material || [])) {
        for (const v of Object.values(m)) texture(v, owner);
        // Ground lamp maps and vehicle dents are injected by onBeforeCompile.
        const compiled = renderer.properties.has(m) && renderer.properties.get(m).uniforms;
        for (const u of Object.values(compiled || m.uniforms || {})) texture(u.value, owner);
      }
      if (o.isBatchedMesh) {
        for (const t of [o._matricesTexture, o._colorsTexture, o._indirectTexture]) texture(t, owner);
        // Three r187 packs different-sized models into one capacity buffer.
        for (const i of o._instanceInfo) if (i.active && i.visible)
          groups[owner].triangles += o.getGeometryRangeAt(i.geometryIndex).count / 3;
      } else groups[owner].triangles += triangles(o);
    }
    for (const child of o.children) visit(child, owner);
  }
  visit(scene, 'global');
  for (const { owner, field, bytes } of resources.values()) groups[owner][field] += bytes;

  // Mirror WebGLRenderer's two-sided transparent and multi-draw paths.
  const lists = renderer.renderLists.get(scene, 0);
  for (const { object: o, material: m, group } of [...lists.opaque, ...lists.transmissive, ...lists.transparent]) {
    const row = groups[owners.get(o) ?? 'global'];
    const passes = m.transparent && m.side === DoubleSide && !m.forceSinglePass ? 2 : 1;
    if (o.isBatchedMesh) {
      const n = o._multiDrawCount;
      row.calls += passes * (renderer.extensions.has('WEBGL_multi_draw') ? Number(n > 0) : n);
      for (let i = 0; i < n; i++) row.drawnTriangles += passes * o._multiDrawCounts[i] / 3;
    } else if (instances(o)) {
      row.calls += passes;
      row.drawnTriangles += passes * triangles(o, group);
    }
  }
  const total = empty();
  for (const row of Object.values(groups)) for (const k in total) total[k] += row[k];
  const h = performance.memory, nav = gps.navStats(), { calls, triangles: tris } = renderer.info.render;
  nav.gridBytes = Object.values(nav.grids).reduce((sum, n) => sum + n, 0);
  return { groups, total, frame: { calls, triangles: tris }, nav,
    heap: h ? { used: h.usedJSHeapSize, total: h.totalJSHeapSize, limit: h.jsHeapSizeLimit } : null };
}
