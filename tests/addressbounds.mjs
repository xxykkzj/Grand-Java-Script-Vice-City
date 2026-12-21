// Protect neighborhood boundaries, anchors and address resolver seams.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REGIONS, DISTRICTS, NEIGHBOURHOODS, getAddress } from '../src/world/addresses.js';
import { REGION } from '../src/world/region.js';
import { resolveAddress } from '../src/world/addressZones.js';
import { LANTERN, pointAt } from '../src/world/links.js';

// Query every entry, including the losing ones at seams. Taking the first
// match would hide overlaps and make the answer depend on boot order.
function probe(x, z, id, surface) {
  const at = [x, z, surface ?? 'auto'].join(', ');
  const hits = [];
  for (const entry of REGION) {
    const local = entry.zone(x, z, surface);
    if (local !== null) hits.push([entry.id, local]);
  }
  const result = resolveAddress(x, z, surface);
  if (id === null) {
    assert.deepEqual(hits, [], at);
    assert.deepEqual(result, {
      region: z < -150 ? 'Sound' : z > 300 ? 'Outer' : 'Crown',
      district: null, neighbourhood: null, name: 'Open Water', aliasZh: '开阔水域',
    }, at);
  } else {
    const { parentId, region, district, name, aliasZh } = getAddress(id);
    assert.deepEqual(hits, [[parentId, id]], at);
    assert.deepEqual(result, { region, district, neighbourhood: id, name, aliasZh }, at);
  }
}

function probes(rows) {
  for (const row of rows) probe(...row);
}

test('each phase 1 address has one owner or an offshore label anchor', () => {
  for (const n of NEIGHBOURHOODS.filter(a => a.phase === 1)) {
    const owners = REGION.filter(r => r.neighbourhoods.includes(n));
    assert.deepEqual(owners.map(r => r.id), [n.parentId], n.id);
    probe(...n.map.anchor, n.id);
  }
  for (const d of DISTRICTS.filter(a => a.phase === 1)) {
    const [x, z] = d.map.anchor;
    const { neighbourhood } = resolveAddress(x, z);
    assert.equal(getAddress(neighbourhood)?.parentId, d.id);
    probe(x, z, neighbourhood);
  }
  // Both regional labels sit offshore. They don't claim the water below.
  for (const r of REGIONS.filter(a => a.phase === 1)) probe(...r.map.anchor, null);
});

test('town walk, causeway padding, pier aprons and the east seam', () => {
  const cuts = [-62, 4, 44, 62, 78];
  cuts.forEach((z, i) => {
    probe(0, z - 0.1, 'O' + (i + 1));
    probe(0, z, 'O' + (i + 1));
    probe(0, z + 0.1, 'O' + (i + 2));
  });
  probes([
    [-482, 53, 'K6'], [-481.9, 53, 'O9'], [-298.1, 53, 'O9'], [-298, 53, 'O4'],
    [-390, 42, null], [-390, 42.1, 'O9'], [-390, 63.9, 'O9'], [-390, 64, null],
    [40, 150, 'O6'], [40, 150.1, 'O7'], [31, 180, null], [31.1, 180, 'O7'],
    [40, 252.9, 'O7'], [40, 253, null], [247, 125, 'O6'], [247.1, 125, 'O8'],
    [272, 216.9, 'O8'], [272, 217, null], [297.5, 53, 'O4'], [297.6, 53, 'P1'],
    [300, 53, 'P1'], [300, 0, 'O2'], [300.1, 0, null],
  ]);
});

test('Solano splits only the western mall strip and keeps the marina pier', () => {
  for (const z of [62.1, 100, 100.1, 140]) {
    probes([
      [-890.1, z, 'K9'], [-890, z, 'K10'], [-889.9, z, 'K10'],
      [-706.1, z, 'K10'], [-706, z, 'K7'], [-560, z, 'K7'], [-559.9, z, 'K8'],
    ]);
  }
  probes([
    [-1040, 62, 'K6'], [-880, 44, 'K4'], [-879.9, 44, 'K5'], [-706, -52, 'K5'],
    [-705.9, -52, 'K3'], [-1000, -52.1, 'K1'], [-999.9, -52.1, 'K2'],
    [-799, 211, null], [-798.9, 211, 'K10'], [-790, 239, null], [-730, 211, null],
  ]);
});

test('only bare headland splits at z 6, with both switchbacks intact', () => {
  probes([
    [454.6, 0, null], [454.7, 0, 'P7'], [640, 5.9, 'P7'], [640, 6, 'P8'],
    [640, 6.1, 'P8'], [585, 6, 'P8'], [585, 6.1, 'P3'], [715, 6, 'P2'],
    [506, 6, 'P6'], [654, 10, 'P6'], [462.4, 53, 'P1'], [462.5, 53, 'P8'],
    [540, 162, 'P5'], [540, 180, null],
  ]);
});

test('park fringe, firm entrance, spring circle and rotated sandbar', () => {
  probes([
    [-880, 147, 'K10'], [-880, 147.1, 'S1'], [-880, 282.9, 'S1'], [-880, 283, 'S2'],
    [-935, 270, 'S9'], [-900, 339.9, 'S2'], [-900, 340, 'S4'],
    [-1004, 452, 'S5'], [-1004, 452.1, 'S6'], [-980, 455, 'S5'],
    [-800, 520, 'S9'], [-800, 529, 'S7'], [-750, 537, 'S9'], [-750, 537.1, null],
    [-740, 485, 'S9'], [-739.9, 485, null],
  ]);
});

test('islet ellipse and wet causeway stations, including both strict ends', () => {
  probes([
    [482, 323.9, 'L1'], [482, 324, 'L2'], [482, 324.1, 'L2'],
    [520.5, 324, 'L2'], [520.6, 324, null], [522, 359, null],
    [505, 136, 'P5'], [-880, 309, 'S2'], [-850, 310, 'L7'], [40, 350, null],
  ]);
  for (const [span, id] of [['arch', 'L3'], ['driftwood', 'L4'], ['lagoon', 'L5'], ['eastgate', 'L6']]) {
    const { s } = LANTERN.spans.find(a => a.id === span);
    for (const side of [-1, 1]) {
      for (const d of [39.9, 40, 40.1]) {
        const { x, z } = pointAt(LANTERN, s + side * d);
        probe(x, z, d < 40 ? id : 'L7');
      }
    }
  }
  const p = pointAt(LANTERN, 540);
  for (const d of [8.9, 9.1]) probe(p.x - p.uz * d, p.z + p.ux * d, d < 9 ? 'L7' : null);
});

test('support separates crossings, shore and the water below', () => {
  for (const id of ['O7', 'O8', 'O9', 'K10', 'P1', 'P5', 'S1', 'L3', 'L4', 'L5', 'L7']) {
    const [x, z] = getAddress(id).map.anchor;
    probe(x, z, id, 'deck');
    probe(x, z, null, 'water');
  }
  probes([
    [300, 53, 'O4', 'land'], [-480, 53, 'K6', 'land'], [272, 125, 'O6', 'land'],
    [-850, 310, 'S2', 'land'], [-765, 310, 'L6', 'deck'], [-765, 310, 'S9', 'water'],
    [-880, 260, 'S1', 'deck'], [-880, 260, 'S9', 'water'], [-1004, 476, 'S6', 'water'],
  ]);
});

test('offshore fallback changes strictly outside the central band', () => {
  for (const z of [-150.1, -150, -149.9, 299.9, 300, 300.1]) probe(1000, z, null);
});
