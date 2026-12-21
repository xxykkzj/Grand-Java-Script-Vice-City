// Protect Halcyon’s reclamation plan, live bridge and story joins.
// D-007 plan invariants, including the live span and story. No district boot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HALCYON as H, halcyonBankAt, onHalcyon, halcyonShoreDistance as distance } from '../src/world/halcyon.js';
import { CAUSEWAY, KEY, HX, onCauseway } from '../src/world/layout.js';
import { CHANNEL_X0, CHANNEL_X1, SPAN_X0, SPAN_X1, inChannelX, spanY } from '../src/world/causewaySpan.js';
import { CHANNEL } from '../src/world/bridgeModels.js';
import { WL, depthAt } from '../src/world/sea.js';
import { LANDMARKS } from '../src/game/story2.js';

const [west, east] = H.banks;
const bounds = r => [r.x0, r.x1, r.z0, r.z1];
const area = r => (r.x1 - r.x0) * (r.z1 - r.z0);
const total = rs => rs.reduce((n, r) => n + area(r), 0);
const gap = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1));
const box = (x, z, r) => ({ x0: x - r, x1: x + r, z0: z - r, z1: z + r });
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`);

test('two immutable district additions, 8,320 gross and 6,016 newly dry', () => {
  assert.deepEqual(H.banks.map(b => [b.id, b.district, ...b.zones]), [['west', 'key', 'K3', 'K8'], ['east', 'old', 'O3', 'O5']]);
  assert.ok(Object.isFrozen(H) && Object.isFrozen(east.paths.north[0]) && H.lots.every(Object.isFrozen));
  assert.deepEqual(bounds(H.deck), [KEY.x1, -HX, CAUSEWAY.z0, CAUSEWAY.z1]);
  assert.deepEqual(H.rects.map(bounds), [
    [-480, -416, 8, 70], [-480, -448, 70, 76], [-364, -300, 8, 70], [-332, -300, 70, 76],
  ]);
  assert.equal(total(H.rects), 8320);
  const slabs = H.banks.flatMap(b => b.slabs);
  assert.equal(total(slabs), 6016);
  for (const r of slabs) assert.ok(r.z1 <= H.deck.z0 || r.z0 >= H.deck.z1);
  for (const b of H.banks) {
    assert.equal(halcyonBankAt(b.faceX, 70), b);
    assert.equal(halcyonBankAt(b.faceX, 70.01), null);
    assert.equal(halcyonBankAt(b.shoreX, 76), b);
    assert.equal(78 - b.shoulder.z1, 2);
  }
});

test('only exterior faces, with the pier and kit removed from plain wall runs', () => {
  assert.equal(H.edges.length, 10);
  assert.equal(H.wallBottomY, -4);
  assert.deepEqual([west.cut.fixed, east.cut.fixed, H.oldPropX], [-479.8, -299.8, -298.95]);
  for (const b of H.banks) {
    assert.deepEqual([b.cut.a0, b.cut.a1], [8, 76]);
    assert.equal(b.bay.a1 - b.bay.a0, 16);
    assert.equal(b.edges.reduce((n, e) => n + e.a1 - e.a0, 0), 196);
    for (const e of b.edges) for (let t = e.a0 + 0.5; t < e.a1; t++) {
      const x = e.alongX ? t : e.fixed, z = e.alongX ? e.fixed : t;
      assert.equal(distance(x, z), 0);
      assert.ok(onHalcyon(x - e.nx * 0.1, z - e.nz * 0.1));
      assert.ok(!onHalcyon(x + e.nx * 0.1, z + e.nz * 0.1));
      const pier = x === b.faceX && z > 44 && z < 62;
      const kit = b === east && x === b.faceX && z > 16 && z < 32;
      const walls = b.walls.filter(w => w.alongX === e.alongX && w.fixed === e.fixed && t > w.a0 && t < w.a1);
      assert.equal(walls.length, pier || kit ? 0 : 1);
    }
    assert.equal(distance(b.shoreX, 39), 31);
    assert.equal(distance(b.shoreX + 10 * b.dir, 70), 6);
    const nearest = {};
    assert.equal(distance(b.swim[0], 7, nearest), 1);
    assert.deepEqual(nearest, { x: b.swim[0], z: 8, nx: 0, nz: -1 });
    assert.ok(onHalcyon(b.swim[0], 9));
  }
  assert.deepEqual([west.bay.a0, east.bay.a0, east.furniture[1].x, east.furniture[1].z], [76, 16, -360, 24]);
  assert.ok(!onHalcyon(-478.7, 79));
});

test('six envelopes, clear terraces, frontage and future north approach', () => {
  assert.deepEqual(H.lots.map(l => [l.id, ...bounds(l), l.maxY]), [
    ['ticket', -474, -452, 12, 36, 48], ['hotel', -448, -426, 16, 36, 36], ['coffee', -474, -452, 69, 74, 6],
    ['guesthouse', -354, -334, 16, 36, 30], ['flats', -330, -306, 12, 36, 26], ['ice', -330, -306, 69, 74, 6],
  ]);
  assert.equal(total(H.lots), 2174);
  for (const b of H.banks) {
    const [a, c, counter] = b.lots;
    assert.equal(gap(a, c), 4);
    assert.equal((b.dir > 0 ? b.faceX - c.x1 : a.x0 - b.faceX), 10);
    assert.equal(counter.w, b === west ? 22 : 24);
    assert.ok(counter.x0 >= b.stub.x0 && counter.x1 <= b.stub.x1);
    for (const l of b.lots) {
      assert.ok(l.roofY > H.groundY && l.roofY <= l.maxY);
      assert.equal(l.frontZ, l === counter ? -1 : 1);
      assert.equal(gap(l, H.deck), l === counter ? 7 : 8);
      for (const x of [l.x0, l.x1]) for (const z of [l.z0, l.z1]) assert.equal(halcyonBankAt(x, z), b);
    }
  }
});

test('four flat openings miss rail inserts, lamps and gates, cheeks end at pier axes', () => {
  assert.deepEqual(H.openings.map(o => [o.x0, o.x1, o.z]), [
    [-464, -458, 44], [-464, -458, 62], [-309, -303, 44], [-309, -303, 62],
  ]);
  for (const b of H.banks) {
    assert.equal(b.stub.x1 - b.stub.x0, 30);
    for (const o of b.openings) {
      assert.ok(o.x0 > b.stub.x0 && o.x1 < b.stub.x1 && o.x0 > b.railInsert.a1);
      // Ground half-widths from edges.addCauseway. The west approach lamp
      // stands just 1 m from the opening and has a 0.12 m base radius.
      for (const [x, radius] of [[b.gateX, b === west ? 1.5 : 0.7], [b.lampX, 0.12], [-326, 0.11]])
        assert.ok(x + radius < o.x0 || x - radius > o.x1);
      assert.equal(spanY(o.x0, o.z) + spanY(o.x1, o.z), 0);
    }
    assert.deepEqual(b.cheeks.map(e => [e.a0, e.a1, e.fixed]), [44, 62].map(z =>
      b === west ? [SPAN_X0, -416, z] : [-364, SPAN_X1, z]));
  }
});

test('two-metre pedestrian loops stay on their own side past the gate and furniture', () => {
  assert.equal(H.pathWidth, 2);
  for (const b of H.banks) {
    const key = b === west, { north, south } = b.paths;
    assert.deepEqual([north[0], south[0]], key ? [[-483, 41.4], [-483, 64.6]] : [[-286, 41.4], [-286, 65]]);
    const obstacles = [...b.lots, H.deck, ...b.furniture.map(p => box(p.x, p.z, 1.1)),
      ...(key ? [42.4, 63.6] : [43.4, 62.6]).map(z => box(b.gateX, z, key ? 1.5 : 0.7)),
      ...[42.65, 63.35].map(z => box(b.faceX, z, 1.3))];
    for (const path of [north, south]) {
      assert.ok(path.slice(1, -1).some(([x, z]) => x === path.at(-1)[0] && z === path.at(-1)[1]));
      assert.ok(path.some(([, z]) => z === (path === north ? 39 : 67.5)));
      for (let i = 1; i < path.length; i++) {
        const [x, z] = path[i - 1], [u, v] = path[i];
        assert.ok((x === u) !== (z === v));
        const segment = { x0: Math.min(x, u), x1: Math.max(x, u), z0: Math.min(z, v), z1: Math.max(z, v) };
        for (const r of obstacles) assert.ok(gap(segment, r) >= H.pathWidth / 2, `${b.id} at ${x},${z}`);
        assert.ok((b.faceX - u) * b.dir >= 5);
        assert.ok(path === north ? v >= 10 && v <= 41.4 : v >= 64.6 && v <= 67.5);
      }
    }
  }
});

test('52 m canal, 47.30 m fender opening and original wet grid before routing margins', () => {
  assert.equal(east.faceX - west.faceX, 52);
  assert.equal(east.shoulder.x0 - west.shoulder.x1, 116);
  close(CHANNEL_X0 - west.faceX, 2.35);
  close(east.faceX - CHANNEL_X1, 2.35);
  close(CHANNEL_X1 - CHANNEL_X0, 47.30);
  close(CHANNEL.clearance - WL, 9.15);
  close(depthAt(-390, 53), 3.14);
  // Only the local 4 m centres. Keep this independent of later routing pads
  // and of whether the live sea mask has started subtracting the fill.
  for (const draft of [0.9, 0.3]) {
    let removed = 0, wet = 0, throat = 0;
    for (let z = -150; z <= 150; z += 4) for (let x = -478; x < -300; x += 4) {
      const crossing = onCauseway(x, z, 2);
      if (crossing && !inChannelX(x, 3)) continue;
      if (onHalcyon(x, z)) { removed++; continue; }
      if (depthAt(x, z) <= draft) continue;
      wet++;
      if (crossing) {
        assert.ok(x >= -410 && x <= -370 && distance(x, z) >= 3);
        throat++;
      }
    }
    assert.deepEqual([removed, wet, throat], [368, draft === 0.9 ? 2871 : 2877, 55]);
  }
});

test('street checkpoints, jet ski turn and both pairs of marker lights', () => {
  const foot = ['HALCYON CAUSEWAY ARCH', 'CAUSEWAY MIDSPAN', 'SOLANO TOLL GATE'].map(k => LANDMARKS[k]);
  assert.deepEqual(foot.map(p => p.at), [[-312, 47], [-390, 47], [-478, 47]]);
  assert.deepEqual(H.deckWalkZ, [47, 59]);
  for (const p of foot) assert.equal(p.y ?? 0, spanY(...p.at));
  for (const z of H.deckWalkZ) {
    assert.ok(z - H.deck.z0 >= 3 && H.deck.z1 - z >= 3);
    for (const r of [...H.lots, ...H.banks.flatMap(b => b.slabs)]) assert.ok(z < r.z0 || z > r.z1);
  }
  const ring = LANDMARKS['HALCYON PILLAR 2'];
  assert.deepEqual(ring.at, [-420, 82]);
  assert.equal(ring.s, 'water');
  assert.equal(distance(...ring.at) - 7, 5);
  assert.deepEqual(H.markers.slice(0, 2).map(p => [p.x, p.z]), [[-416.65, 83], [-363.35, 83]]);
  assert.equal(H.markers.length, 4);
  for (const { x, z, seed } of H.markers) {
    close(x, seed ? CHANNEL_X1 + 3 : CHANNEL_X0 - 3);
    assert.ok(!onHalcyon(x, z) && depthAt(x, z) > 0.9 && distance(x, z) >= 13);
  }
});
