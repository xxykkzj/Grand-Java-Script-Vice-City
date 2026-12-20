// Both landings share the coastal foundation in sea.js. Keep the frontage,
// finishes and light sprites in their own town's existing detail batches.
import * as THREE from 'three';
import { box } from '../core/util.js';
import { HALCYON } from './halcyon.js';
import { buildHalcyonBank } from './halcyonModels.js';
import { HALCYON_COPING } from './layout.js';

function clipSeats(lines, cut) {
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i];
    if (l.kind !== 'wall' || l.x0 !== HALCYON.oldPropX || l.z1 <= cut.a0 || l.z0 >= cut.a1) continue;
    if (l.z0 < cut.a0) l.z1 = cut.a0;
    else lines.splice(i, 1);
  }
}

export function addHalcyonBank(L, bank, S, N, glows) {
  const west = bank.district === 'key';
  if (!west) clipSeats(L.props.lines, bank.cut);

  // HC3 supplies the paving, retaining faces and solid rail cores. The
  // shaped cheek panels sit 4 cm proud of its flat backing under the arch.
  const model = buildHalcyonBank({
    ...bank, slabs: [], walls: [],
    cheeks: bank.cheeks.map(c => ({ ...c, fixed: c.fixed + c.nz * 0.04 })),
  });
  S.push(model.solid);
  N.push(model.neon);
  glows.push(...model.glows);
  // The ground canvases end at the old shore. Use the same night-fading
  // sprite batch for low spill on the new paving outside those textures.
  for (const { x, z, r, a, rgb } of model.pools) {
    const color = new THREE.Color('rgb(' + rgb + ')').multiplyScalar(0.32 * a);
    glows.push([x, 0.18, z, color, r, 0]);
  }

  const trim = (...args) => {
    const g = box(...args);
    if (west) g.setAttribute('aWin', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    S.push(g);
  };
  // Cap the rail recesses using the actual mitres from the traversal plan.
  for (const { x0, x1, z0, z1, h, rail } of HALCYON_COPING) {
    if (!rail || x0 < bank.main.x0 || x1 > bank.main.x1) continue;
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    const along = x1 - x0 > z1 - z0;
    trim(along ? x1 - x0 : 1.44, 0.06, along ? 1.44 : z1 - z0, x, 1, z, '#27c9bf');
    trim(along ? x1 - x0 : 0.16, 0.1, along ? 0.16 : z1 - z0, x, h + 0.05, z, '#fbf7f0');
  }
  // The Key can remain detailed after the shared coastal mesh has culled.
  if (west) for (const { x0, x1, z0, z1 } of bank.slabs) {
    trim(x1 - x0 - 0.12, 3.94, z1 - z0 - 0.12, (x0 + x1) / 2, -2.03, (z0 + z1) / 2, '#bcaeaa');
  }

  // Extend the two low silhouette boxes down into the water. Leave the
  // flat approaches visible above them when the bridge stays detailed.
  for (const b of model.silBoxes) if (b[6] === 0) {
    b[4] = -HALCYON.wallBottomY - 0.04;
    b[7] = HALCYON.wallBottomY;
  }
  L.halcyon ??= {};
  L.halcyon[bank.district] = model.silBoxes;
}

// The west foundation in the coastal tail extends the town's bounding sphere
// across the channel. When looking away from town, draw just that tail. The
// meshes are static, in world space, and shared by the main and reflection views.
function cullTown(mesh, start) {
  const view = new THREE.Frustum(), matrix = new THREE.Matrix4();
  const g = mesh.geometry, east = HALCYON.banks[1];
  let bounds;
  mesh.onBeforeRender = (_, scene, camera) => {
    if (!bounds) {
      if (!g.boundingBox) g.computeBoundingBox();
      bounds = g.boundingBox.clone();
      bounds.min.x = east.faceX;
    }
    view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    if (!view.intersectsBox(bounds)) g.setDrawRange(start, g.attributes.position.count - start);
  };
  mesh.onAfterRender = () => g.setDrawRange(0, Infinity);
}

// The bridge straddles a 48 m shadow grid line along its entire length.
// Reuse one index per parent for the crossing instead of submitting separate
// tiles for both sides of every short stretch. Thin trim stays in the colour
// pass. Walls, roofs, decks and piers still cast from their actual vertices.
function joinShadows(mesh) {
  const span = mesh.userData.waterfront.district === 'causeway';
  const tiles = mesh.userData.shadowTiles.filter(t => {
    const { min, max } = t.geometry.boundingBox;
    return span || (min.x >= HALCYON.deck.x0 && max.x <= HALCYON.deck.x1 &&
      min.z >= HALCYON.banks[0].main.z0 && max.z <= HALCYON.banks[0].shoulder.z1);
  });
  if (tiles.length < 2) return;
  const p = mesh.geometry.attributes.position, indices = [], bounds = new THREE.Box3();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const tile of tiles) {
    const { index, boundingBox } = tile.geometry;
    bounds.union(boundingBox);
    for (let i = 0; i < index.count; i += 3) {
      const u = index.getX(i), v = index.getX(i + 1), w = index.getX(i + 2);
      a.fromBufferAttribute(p, u);
      b.fromBufferAttribute(p, v).sub(a);
      c.fromBufferAttribute(p, w).sub(a);
      if (b.cross(c).lengthSq() >= 0.25) indices.push(u, v, w);
    }
    if (tile !== tiles[0]) tile.visible = false;
  }
  const g = tiles[0].geometry;
  g.setIndex(indices);
  g.boundingBox = bounds;
  g.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
}

export function bindHalcyonBatches(scene, coastStart) {
  const pending = [];
  scene.traverse(mesh => {
    const tag = mesh.userData.waterfront;
    if (!tag) return;
    if (tag.district === 'old') cullTown(mesh, tag.batch === 'solid' ? coastStart : mesh.geometry.attributes.position.count);
    if (tag.batch === 'solid') pending.push(mesh);
  });
  // Deferred districts and a later quality switch both create proxies lazily.
  return () => {
    for (let i = pending.length - 1; i >= 0; i--) {
      if (!pending[i].userData.shadowTiles) continue;
      joinShadows(pending[i]);
      pending.splice(i, 1);
    }
  };
}
