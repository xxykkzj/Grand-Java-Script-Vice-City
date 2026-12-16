// STUB models for the Lantern Causeway (T-036), standing in until antigravity's A8 lands as
// src/world/lanternModels.js. Same interface as world/palisadeModels.js, so swapping is the one import line in
// world/lanternCauseway.js (`import * as LM from './lanternStubs.js'` -> './lanternModels.js'):
//   every function returns { solid, neon, colliders, glows, anchors }
//   - solid, neon: non-indexed BufferGeometry (position, normal, color), or null
//   - colliders: [{ x0, x1, z0, z1, h }] local; glows: [[x, y, z, '#rrggbb', size, base]] local; anchors: named points
//   - local frame: origin on the road's centreline (or the piece's footprint centre), deck top y = 0, +Z along the
//     causeway in the direction it is built (Palisade -> Sawgrass), X across it
//   - bascule() also returns leaves: [{ solid, pivot: [x, y, z], dir }]: each leaf's geometry in its pivot's frame,
//     lying along +Z * dir from the pivot (the heel), lifted by rotating about X (world/lanternCauseway.js does it)
// Plain boxes on purpose: simple, cheap and obviously temporary.
import * as THREE from 'three';
import { box, cyl, merge, tint } from '../core/util.js';

const CONC = '#d9cfc2', DECK = '#3b3548', WALK = '#b9ada0', PIER = '#a89c90', LINE = '#ffd166';
const HW = 6;                                       // the parapets' inner faces (world/links.js LANTERN.hw)
const out = (S, N, extra = {}) => ({ solid: S.length ? merge(S) : null, neon: N.length ? merge(N) : null, colliders: [], glows: [], anchors: {}, ...extra });

// a straight run of deck `len` m long, centred on the origin: slab, carriageway, kerbs, parapets with a neon strip
// on their outer faces, a pier every 24 m
export function deckSegment(seed, len) {
  const S = [], N = [];
  S.push(box(HW * 2 + 0.8, 0.9, len, 0, -0.43, 0, CONC), box(HW * 2 - 2, 0.04, len, 0, 0.03, 0, DECK));
  for (const sx of [-1, 1]) {
    S.push(box(0.9, 0.16, len, sx * (HW - 0.45), 0.08, 0, WALK), box(0.4, 0.9, len, sx * (HW + 0.2), 0.45, 0, CONC));
    N.push(box(0.05, 0.1, len, sx * (HW + 0.43), 0.62, 0, sx > 0 ? '#18f0ff' : '#ff2bd1'));
    S.push(box(0.12, 0.012, len, sx * 0.16, 0.055, 0, LINE));
  }
  const n = Math.max(1, Math.floor(len / 24));
  for (let i = 0; i < n; i++) {
    const z = -len / 2 + (i + 0.5) * (len / n);
    S.push(box(HW * 2 - 1, 0.8, 1.8, 0, -1.25, z, PIER));
    for (const sx of [-1, 1]) S.push(cyl(0.7, 0.8, 6, 6, sx * (HW - 2), -4.6, z, PIER));
  }
  return out(S, N);
}
// the round joint where two runs meet at a bend (covers the wedge between them)
export function deckJoint(seed) {
  return out([cyl(HW + 0.6, HW + 0.6, 0.9, 16, 0, -0.43, 0, CONC), cyl(HW - 1, HW - 1, 0.04, 16, 0, 0.03, 0, DECK)], []);
}
// a fixed clearance arch: len m long, the deck at yFn(z) (z from -len/2), two fenders at the crown's channel (open m
// either side of the middle)
export function archSpan(seed, len, yFn, open) {
  const S = [], N = [], glows = [], step = 2.5;
  for (let z = -len / 2; z < len / 2 - 0.01; z += step) {
    const z1 = Math.min(len / 2, z + step), y0 = yFn(z), y1 = yFn(z1), zm = (z + z1) / 2, ym = (y0 + y1) / 2, l = Math.hypot(z1 - z, y1 - y0), rx = -Math.atan2(y1 - y0, z1 - z);
    S.push(box(HW * 2 + 0.8, 0.9, l + 0.05, 0, ym - 0.43, zm, CONC, rx), box(HW * 2 - 2, 0.04, l + 0.05, 0, ym + 0.03, zm, DECK, rx));
    for (const sx of [-1, 1]) {
      S.push(box(0.4, 0.9, l + 0.05, sx * (HW + 0.2), ym + 0.45, zm, CONC, rx));
      N.push(box(0.05, 0.1, l + 0.05, sx * (HW + 0.43), ym + 0.62, zm, '#ffe14a', rx));
    }
    // the arch's web down to the water where the deck is high
    if (ym > 1.5) S.push(box(HW * 2 - 3, ym - 0.9, l * 0.35, 0, (ym - 0.9) / 2 - 0.6, zm, '#cbbfb0'));
  }
  for (const zz of [-open, open]) {
    S.push(box(HW * 2 + 3, 1.4, 3, 0, -0.2, zz, '#7a6f66'));                           // fenders at the channel
    for (const sx of [-1, 1]) glows.push([sx * (HW + 0.4), yFn(zz) + 1.4, zz, '#ff3040', 3, 0.2]);
  }
  return out(S, N, { glows });
}
// a lamp post on the parapet, its arm over the road (+X: placed so that +X points across the deck)
export function lampPost(seed) {
  const S = [cyl(0.1, 0.13, 6.6, 6, 0, 3.3, 0, '#5a5468'), box(1.7, 0.1, 0.1, 0.85, 6.55, 0, '#5a5468')];
  const N = [box(0.5, 0.12, 0.3, 1.6, 6.45, 0, '#fff2c0')];
  return out(S, N, { glows: [[1.6, 6.3, 0, '#ffcf8a', 6.5, 0]] });
}
// the drawbridge's fixed parts for a gap of `gap` m: four towers, the heel piers, signal heads; and its two leaves
export function bascule(seed, gap) {
  const S = [], N = [], glows = [];
  for (const sz of [-1, 1]) {
    const z = sz * (gap / 2 + 2);
    S.push(box(HW * 2 + 4, 2.2, 4, 0, -1.1, z, PIER));                                // heel pier
    for (const sx of [-1, 1]) {
      S.push(box(2.6, 14, 2.6, sx * (HW + 1.7), 6.6, z, '#efe6da'), box(3.2, 0.6, 3.2, sx * (HW + 1.7), 13.9, z, '#e8384f'));
      N.push(box(0.1, 10, 0.1, sx * (HW + 0.35), 7, z, '#18f0ff'));
      glows.push([sx * (HW + 1.7), 14.8, z, '#ff3040', 4, 0.3], [sx * (HW + 0.6), 3, z + sz * 4, '#ff3040', 2.5, 0.2]);
      S.push(box(0.25, 3, 0.25, sx * (HW + 0.6), 1.5, z + sz * 4, '#2b2540'));      // signal masts by the barrier
    }
  }
  const leaves = [];
  for (const dir of [1, -1]) {
    const L = gap / 2 - 0.1, LS = [], zc = dir * L / 2;
    LS.push(box(HW * 2 + 0.4, 0.6, L, 0, -0.28, zc, '#8d8796'), box(HW * 2 - 2, 0.04, L, 0, 0.03, zc, DECK));
    for (const sx of [-1, 1]) LS.push(box(0.3, 0.9, L, sx * (HW + 0.1), 0.45, zc, '#e8384f'), box(0.05, 0.1, L, sx * (HW + 0.28), 0.62, zc, '#ffd166'));
    LS.push(box(HW * 2, 0.3, 0.2, 0, 0.2, dir * (L - 0.1), '#ffd166'));
    leaves.push({ solid: merge(LS), pivot: [0, 0, -dir * gap / 2], dir });
  }
  return out(S, N, { glows, leaves });
}
// the Lamplighter Diner in the old toll house on Lantern Key: +Z is its front (the road)
export function tollPlazaDiner(seed) {
  const S = [], N = [], glows = [];
  S.push(box(12, 4.2, 8, 0, 2.1, 0, '#f3e1c7'), box(12.8, 0.5, 8.8, 0, 4.45, 0, '#19c9bd'), box(3, 1.6, 2, 3.5, 5.4, -1, '#f3e1c7'));
  S.push(box(10, 1.2, 0.1, 0, 2.2, 4.02, '#2b3a5a'), box(1.6, 2.4, 0.1, -4.4, 1.2, 4.03, '#6a4a3a'));   // windows, the door
  S.push(box(14, 0.3, 4, 0, 3.6, 6, '#e8384f'));                                     // the canopy over the forecourt
  for (const sx of [-1, 1]) S.push(cyl(0.15, 0.15, 3.6, 6, sx * 6.6, 1.8, 7.6, '#efe6da'));
  N.push(box(8, 0.9, 0.12, 0, 5.4, 4.1, '#ff2bd1'), box(12.9, 0.1, 0.1, 0, 4.2, 4.45, '#18f0ff'));
  glows.push([0, 5.4, 4.6, '#ff2bd1', 9, 0.15], [-3, 3.3, 6, '#ffcf8a', 5, 0], [3, 3.3, 6, '#ffcf8a', 5, 0]);
  return out(S, N, { glows, colliders: [{ x0: -6, x1: 6, z0: -4, z1: 4, h: 5.5 }], anchors: { door: [-4.4, 0, 4.6], counter: [2, 0, -1] } });
}
// the lookout on Lantern Key's west shore: a low deck with a rail and a coin telescope; +Z looks out to sea
export function lookout(seed) {
  const S = [box(7, 0.5, 6, 0, 0.25, 0, '#b98a5e')];
  for (const [x, z, w, d] of [[0, 2.9, 7, 0.12], [-3.4, 0, 0.12, 6], [3.4, 0, 0.12, 6]]) S.push(box(w, 0.1, d, x, 1.5, z, '#efe6da'));
  for (const x of [-3.4, 0, 3.4]) S.push(box(0.12, 1.1, 0.12, x, 0.95, 2.9, '#efe6da'));
  S.push(cyl(0.08, 0.1, 1.1, 6, 0, 1.05, 1.8, '#5a5468'), box(0.3, 0.3, 0.7, 0, 1.7, 1.9, '#19c9bd'));
  return out(S, [box(0.05, 0.05, 6.9, 0, 1.57, 2.92, '#ffe14a', 0, Math.PI / 2)], { glows: [[0, 1.7, 2.4, '#ffe14a', 2.5, 0]], anchors: { scope: [0, 0, 1.4] } });
}
// the Sawgrass East Gate: two log pylons off the deck's edges, a carved crossbeam, a ranger booth on a side platform
export function eastGate(seed) {
  const S = [], N = [], glows = [];
  for (const sx of [-1, 1]) S.push(box(1, 11, 1, sx * (HW + 0.9), 1.5, 0, '#6e4e32'), box(1.6, 3, 1.6, sx * (HW + 0.9), -2.6, 0, PIER));
  S.push(box(HW * 2 + 3.4, 0.6, 0.7, 0, 6.6, 0, '#4a3220'), box(HW * 2 - 1, 1.6, 0.36, 0, 5.5, 0, '#2a6f63'));
  S.push(box(4, 0.5, 4, HW + 3.4, 0, 6, PIER), box(3, 2.8, 3, HW + 3.4, 1.6, 6, '#e9d8c4'), box(3.6, 0.3, 3.6, HW + 3.4, 3.1, 6, '#2a6f63'));
  N.push(box(HW * 2 - 1.4, 0.12, 0.12, 0, 4.6, 0.2, '#8dff5a'));
  glows.push([HW + 1.6, 2.4, 6, '#ffcf70', 5, 0], [0, 6.2, 0.6, '#8dff5a', 6, 0.1]);
  return out(S, N, { glows });
}
// Lantern Key itself: an elliptic pad of sand at y = 0 with a rocky skirt down into the sea, a lawn on top
export function isletGround(seed, rx, rz) {
  const top = new THREE.CylinderGeometry(1, 1.22, 2.6, 28, 1);
  top.scale(rx, 1, rz); top.translate(0, -1.28, 0);
  const turf = new THREE.CylinderGeometry(0.82, 0.82, 0.04, 28, 1); turf.scale(rx, 1, rz); turf.translate(4, 0.01, 2);
  return out([tint(top, '#c9b48a'), tint(turf, '#7fa86a')], []);
}
