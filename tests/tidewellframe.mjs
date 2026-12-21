// Protect Tidewell’s fixed frame, road and water topology.
// Run with node --test tests/tidewellframe.mjs. No renderer or active district required.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIDEWELL as T, tidewellSD as sd } from '../src/world/tidewell.js';
import { LANTERN as L, LANTERN_LADDERS, linkHit, linkOpening, pointAt } from '../src/world/links.js';
import { CHANNELS } from '../src/world/park.js';

const { polygon, stations: S, water: W } = T;
const cm = s => Math.round(s * 100) / 100;

test('clockwise fill, chamfer and open slip', () => {
  let area = 0;
  for (const [i, [x, z]] of polygon.entries()) {
    const [u, v] = polygon[(i + 1) % polygon.length];
    area += (x * v - z * u) / 2;
    assert.equal(sd(x, z), 0);
    assert.equal(sd((x + u) / 2, (z + v) / 2), 0);
  }
  assert.equal(area, 40266.5);
  assert.equal(sd(-520, 371), -5);
  assert.equal(sd(-300, 410), 5);
  assert.equal(sd(-585, 338), Math.sqrt(512));
  assert.equal(sd(-520, 366), 0);
  assert.equal(sd(...T.anchors.twBerth), 5);
  for (let z = 337; z < 366; z++) for (let x = W.slipClearX[0]; x <= W.slipClearX[1]; x++)
    assert.ok(sd(x, z) > 0);
  for (const p of W.ladders) assert.equal(sd(...p), 0);
});

test('all three deck samples clear both shores after wet dilation', () => {
  const inset = s => {
    const p = pointAt(L, s);
    return Math.min(...[-L.hw, 0, L.hw].map(t => -sd(p.x - t * p.uz, p.z + t * p.ux)));
  };
  const raw = [];
  for (let s = 0; s <= L.len; s++) if (inset(s) > S.inset) raw.push(s);
  assert.deepEqual([raw[0], raw.at(-1)], S.rawDry);
  assert.equal(raw.length, raw.at(-1) - raw[0] + 1);
  assert.deepEqual([raw[0] + S.dilation, raw.at(-1) - S.dilation], S.dry);
  assert.deepEqual([S.dry[0] - 0.5, S.dry[1] + 0.5], S.joins);
  assert.deepEqual(S.joins.map(s => cm(inset(s))), [11.37, 10.04]);
  assert.deepEqual(T.streets.main.vertices.map(i => cm(L.vs[i])), S.vertices);
  assert.deepEqual([5, 8].map((i, k) => {
    const g = L.segs[i];
    return cm(g.s0 + ((k ? T.rect.x0 : T.rect.x1) - g.ax) / g.ux);
  }), S.shores);
});

test('Lagoon stops, pier exits and channel stay clear', () => {
  const b = L.bascules.find(span => span.id === 'lagoon');
  assert.deepEqual(b.stops.map(cm), S.lagoon.stops);
  assert.deepEqual(b.gates.map(cm), S.lagoon.gates);
  assert.deepEqual([cm(b.s0), cm(b.s1)], S.lagoon.hinges);
  assert.equal(cm(b.stops[0] - 40), S.lagoon.call);
  assert.ok(S.lagoon.call > S.joins[1]);
  const buried = LANTERN_LADDERS.filter(l => sd(l.x, l.z) < 0);
  assert.deepEqual(buried, []);
  assert.ok(LANTERN_LADDERS.every(l => !W.retireStations.includes(l.s)));
  for (const s of W.lagoonLandings)
    assert.equal(LANTERN_LADDERS.filter(l => cm(l.s) === s && sd(l.x, l.z) > 0).length, 2);
  const mouth = CHANNELS.find(c => c.id === 'mouth');
  assert.deepEqual([mouth.pts.at(-1), mouth.w], [W.approach[0], W.width]);
  // The bridge bends at the centre. Check the actual opening across both rails.
  assert.equal(linkOpening(L, linkHit(L, ...W.testLaunch, 40).s, true), b);
  for (let t = -8; t <= 8; t += 0.25) {
    const hit = linkHit(L, b.x + t * 0.406, b.z - t * 0.914, 3);
    assert.equal(linkOpening(L, hit.s, true), b);
  }
  for (const [x, z] of W.approach) assert.ok(x + W.width / 2 < T.rect.x0);
  for (const offset of [-1, 1]) {
    const edge = b.s + offset * W.throat / 2;
    assert.equal(linkOpening(L, edge - offset * 0.01, true), b);
    assert.equal(linkOpening(L, edge + offset * 0.01, true), null);
  }
});
