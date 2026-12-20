// Navigation for the map's GPS (game/gps.js): four routing grids over the whole coast and A* on them.
//   drive  the carriageways of all three districts (ROAD_RECTS: the old town's boulevard, avenues and side streets,
//          the Halcyon Causeway, Solano Key's avenues and streets, the Sawgrass trestle, the park road, the outpost
//          plaza and car park) plus the few short joins the rectangles leave open; 3 m cells, dearer near the kerb
//          so the line keeps to the middle of the road
//   walk   dry land (both islands, the causeway, the piers and decks, the park's firm ground and the boardwalk loop)
//          minus everything solid; 2 m cells, the carriageways three times dearer than the sidewalks so a walk keeps
//          to the sidewalks and crosses where it has to
//   boat   water deep enough for a hull, not under a pier, the trestle or the causeway, inside the sea's soft limit;
//          4 m cells. The airboat's own grid also takes the marsh (anything but firm ground)
// Each grid is built the first time it is needed (a few tens of ms) and kept. Cells are labelled by connected
// component, so a destination out of reach (the sandbar from a car, an island on foot) snaps to the nearest cell you
// can reach and the route ends with a straight "off-road" leg.
// Pure data and functions (no rendering, no game state): route(L, mode, sx, sz, ex, ez).
import { ROAD_RECTS, onLand, onCauseway, KEY, HX, seaPull } from '../world/layout.js';
import { onBridge, BRIDGE, BW, BW_BOXES, PARK, inParkGrid, parkFirmD } from '../world/park.js';
import { depthAt, onDeck } from '../world/sea.js';
import { inChannelX } from '../world/causewaySpan.js';
import { PALISADE, onViaduct, inViaductChannel, palisadeWalkable } from '../world/palisade.js';
import { tidewellRoad, onLinkRoad, onLinkDeck, onLinkLand, linkWaterGap } from '../world/links.js';
import { HALCYON } from '../world/halcyon.js';
import { halcyonBankReady } from '../world/addressZones.js';
import { segBlocked } from '../core/util.js';
// (the airboat's firm ground, as vehicles/boats.js airFirm has it)
const airFirm = (x, z) => (inParkGrid(x, z) ? parkFirmD(x, z) < 0.25 : onLand(x, z) && !onDeck(x, z) && !linkWaterGap(x, z));

// Driveable joins outside the road rectangles (aprons, abutments, kerb gaps).
const JOINS = [
  // The marina's east apron leads around the office to the south quay and onto Dockside Road.
  { x0: -816, x1: -806, z0: 123, z1: 143 },
  { x0: -882, x1: -806, z0: 136, z1: 144 },
  { x0: -884, x1: -876, z0: 126, z1: 142 },          // the end of Dockside Road onto the trestle's abutment
  { x0: -893, x1: -883, z0: 306, z1: 324 },          // the park road into the car park
];
const BOUNDS = {
  drive: { x0: KEY.x0 - 12, x1: PALISADE.x1 + 20, z0: -160, z1: 462, cs: 3 },   // (south to the Lantern Causeway)
  walk: { x0: KEY.x0 - 6, x1: PALISADE.x1 + 20, z0: -156, z1: PARK.z1 + 40, cs: 2 },
  boat: { x0: -1460, x1: PALISADE.x1 + 220, z0: -660, z1: 860, cs: 4 },
};
BOUNDS.air = BOUNDS.boat;
const inRect = (r, x, z, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
const onRoads = (x, z) => { for (const r of ROAD_RECTS) if (inRect(r, x, z)) return true; return JOINS.some((r) => inRect(r, x, z)) || onCauseway(x, z, -1) || !!onLinkRoad(x, z, -0.5) || !!tidewellRoad(x, z, -0.5); };
// the boardwalk loop and its two spurs (a 2.5 m deck over the swamp)
const onBoardwalk = (x, z) => {
  const h = 1.6;
  if ((Math.abs(z - BW.zN) < h || Math.abs(z - BW.zS) < h) && x > BW.xW - h && x < BW.xE + h) return true;
  if ((Math.abs(x - BW.xW) < h || Math.abs(x - BW.xE) < h) && z > BW.zN - h && z < BW.zS + h) return true;
  return BW.spurs.some((s) => Math.abs(z - s.z) < h && (s.dir > 0 ? x > s.x0 - 1 && x < s.x0 + 12 : x < s.x0 + 1 && x > s.x0 - 12));
};

// within m of the boardwalk's posts and deck (boats cannot pass under it: world/park.js BW_BOXES)
const nearBoardwalk = (x, z, m) => { for (const b of BW_BOXES) if (x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m) return true; return false; };

const rect = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
const hullMargin = 3;
const halcyonArea = rect(HALCYON.deck.x0 - hullMargin, HALCYON.deck.x1 + hullMargin,
  HALCYON.banks[0].main.z0 - hullMargin, HALCYON.banks[0].shoulder.z1 + hullMargin);

function halcyonBarriers(kind, L) {
  if (kind === 'drive') return null;
  const banks = HALCYON.banks.filter(halcyonBankReady);
  if (!banks.length) return null;
  if (kind !== 'walk') {
    // A square margin is conservative at the quay corners and leaves the existing throat clear.
    return banks.flatMap(({ main, shoulder }) => [main, shoulder].map(r =>
      rect(r.x0 - hullMargin, r.x1 + hullMargin, r.z0 - hullMargin, r.z1 + hullMargin)));
  }

  const { deck } = HALCYON;
  const boxes = [...banks.flatMap(bank => bank.lots), ...L.props.cols.filter(p => p.tag === 'median')];
  for (const z of [deck.z0, deck.z1]) {
    // Cover the parapets and the height break with continuous strips. The flat
    // openings are wider than a grid cell, even after clearance at the ends.
    const innerZ = z === deck.z0 ? z + 0.9 : z - 0.9;
    const addRail = (x0, x1) => boxes.push(rect(x0, x1, Math.min(z, innerZ), Math.max(z, innerZ)));
    let x = deck.x0;
    for (const bank of banks) {
      const gap = bank.openings.find(o => o.z === z);
      addRail(x, gap.x0 + 0.4);
      x = gap.x1 - 0.4;

      // Match the gate footprints in edges.js. Both deck walk lines pass inside the posts.
      const west = bank.dir > 0, radius = west ? 1.5 : 0.7;
      const gateZ = z + Math.sign(z - innerZ) * (west ? 1.6 : 0.6);
      boxes.push(rect(bank.gateX - radius, bank.gateX + radius, gateZ - radius, gateZ + radius));
    }
    addRail(x, deck.x1);
  }
  for (const bank of banks) for (const { alongX, fixed, a0, a1 } of bank.edges) {
    if (alongX) boxes.push(rect(a0, a1, fixed, fixed));
    else if (fixed === bank.faceX) boxes.push(rect(fixed, fixed, a0, deck.z0), rect(fixed, fixed, deck.z1, a1));
    else boxes.push(rect(fixed, fixed, a0, a1));
  }
  return boxes;
}

function clearSegment(G, ax, az, bx, bz) {
  const r = halcyonArea;
  return !G.barriers || Math.max(ax, bx) < r.x0 || Math.min(ax, bx) > r.x1 ||
    Math.max(az, bz) < r.z0 || Math.min(az, bz) > r.z1 || !segBlocked(ax, az, bx, bz, G.barriers);
}

const center = (origin, cs, i) => origin + (i + 0.5) * cs;
function clearStep(G, i, j, ni, nj) {
  return !G.barriers || clearSegment(G, center(G.x0, G.cs, i), center(G.z0, G.cs, j),
    center(G.x0, G.cs, ni), center(G.z0, G.cs, nj));
}

function makeGrid(kind, L) {
  const B = BOUNDS[kind], cs = B.cs, w = Math.ceil((B.x1 - B.x0) / cs), h = Math.ceil((B.z1 - B.z0) / cs), n = w * h;
  // Store costs scaled x5 in Uint8Array (0, 5, 8, 11, 14, 15 = exact 0, 1, 1.6, 2.2, 2.8, 3) to keep memory compact
  const cost = new Uint8Array(n);
  const cx = i => center(B.x0, cs, i), cz = j => center(B.z0, cs, j);
  const barriers = halcyonBarriers(kind, L);
  const clearBox = s => {
    const i0 = Math.max(0, Math.ceil((s.x0 - B.x0) / cs - 0.5)), i1 = Math.min(w - 1, Math.floor((s.x1 - B.x0) / cs - 0.5));
    const j0 = Math.max(0, Math.ceil((s.z0 - B.z0) / cs - 0.5)), j1 = Math.min(h - 1, Math.floor((s.z1 - B.z0) / cs - 0.5));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cost[j * w + i] = 0;
  };
  if (kind === 'drive') {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (onRoads(cx(i), cz(j))) cost[j * w + i] = 5;
    // keep to the middle: cells next to the kerb cost more (a short chamfer distance to the nearest non-road cell)
    const d = new Uint8Array(n).fill(9);
    for (let k = 0; k < n; k++) if (!cost[k]) d[k] = 0;
    for (let pass = 0; pass < 3; pass++) for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const k = j * w + i; if (!cost[k]) continue;
      d[k] = Math.min(d[k], d[k - 1] + 1, d[k + 1] + 1, d[k - w] + 1, d[k + w] + 1);
    }
    for (let k = 0; k < n; k++) if (cost[k]) cost[k] = 5 + Math.max(0, 3 - d[k]) * 3;
    // the road polylines are two-lane causeways with no kerbside parking: their middle costs what a boulevard's does,
    // or the narrow deck would price them out of every route (world/links.js)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; if (cost[k] && onLinkRoad(cx(i), cz(j), -2.5)) cost[k] = 5; }
  } else if (kind === 'walk') {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = cx(i), z = cz(j);
      if (x > 455 && !palisadeWalkable(x, z) && !onLinkLand(x, z)) continue;
      if (onLand(x, z) || onDeck(x, z) || onBoardwalk(x, z)) cost[j * w + i] = onRoads(x, z) && !onBridge(x, z) && !onLinkRoad(x, z) ? 15 : 5;   // (a causeway's deck is its own footway)
    }
    // everything solid at street level: buildings, houses, stands, crates, booths (cell centres inside a box)
    for (const s of L.solids) {
      if (s.y0 > 1 || (s.x1 - s.x0) * (s.z1 - s.z0) < 2.5) continue;
      clearBox(s);
    }
  } else {
    const air = kind === 'air';
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = cx(i), z = cz(j);
      if (onDeck(x, z) || onBridge(x, z, 2.5) || (onCauseway(x, z, 2) && !inChannelX(x, 3)) || (onViaduct(x, z, 2) && !inViaductChannel(x, 3)) || onLinkDeck(x, z, 2.5, true) || seaPull(x, z).over > -12 || nearBoardwalk(x, z, 3.2)) continue;
      const dp = linkWaterGap(x, z, true) ? 9 : depthAt(x, z);       // (a bascule's gap is water: it lifts when a boat comes)
      const ok = air ? (inParkGrid(x, z) ? !airFirm(x, z) : dp > 0.3) : dp > 0.9;
      if (ok) cost[j * w + i] = 5;
    }
  }
  const comp = new Int16Array(n).fill(-1), stack = new Int32Array(n);
  const G = { kind, ...B, w, h, n, cost, comp, barriers };
  if (barriers) barriers.forEach(clearBox);
  // Component labelling and A* use the same barriers between cell centres.
  let nc = 0;
  for (let k = 0; k < n; k++) {
    if (!cost[k] || comp[k] >= 0) continue;
    let sp = 0; stack[sp++] = k; comp[k] = nc;
    while (sp) {
      const q = stack[--sp], qi = q % w, qj = (q - qi) / w;
      if (qi > 0 && cost[q - 1] && comp[q - 1] < 0 && clearStep(G, qi, qj, qi - 1, qj)) { comp[q - 1] = nc; stack[sp++] = q - 1; }
      if (qi < w - 1 && cost[q + 1] && comp[q + 1] < 0 && clearStep(G, qi, qj, qi + 1, qj)) { comp[q + 1] = nc; stack[sp++] = q + 1; }
      if (qj > 0 && cost[q - w] && comp[q - w] < 0 && clearStep(G, qi, qj, qi, qj - 1)) { comp[q - w] = nc; stack[sp++] = q - w; }
      if (qj < h - 1 && cost[q + w] && comp[q + w] < 0 && clearStep(G, qi, qj, qi, qj + 1)) { comp[q + w] = nc; stack[sp++] = q + w; }
    }
    nc++;
  }
  return G;
}

const grids = {};
// Searches are synchronous. Keep only the largest workspace needed so far, with a single
// generation counter across modes: the same cell index can mean four different places.
let work = null;
function workspace(n) {
  if (!work || work.g.length < n) {
    work = { g: new Float32Array(n), from: new Int32Array(n),
      seen: new Uint16Array(n), closed: new Uint16Array(n), stamp: 0,
      heap: new Int32Array(n), hf: new Float32Array(n) };
  }
  if (work.stamp === 0xffff) {
    work.seen.fill(0); work.closed.fill(0); work.stamp = 0;
  }
  work.stamp++;
  return work;
}

// Diagnostics must not build any grids. Count retained typed arrays, excluding build scratch.
export function navStats() {
  const bytes = (obj) => Object.values(obj).reduce((n, v) => n + (ArrayBuffer.isView(v) ? v.byteLength : 0), 0);
  return { grids: Object.fromEntries(Object.entries(grids).map(([k, grid]) => [k, bytes(grid)])),
    work: work ? bytes(work) : 0 };
}

export function navGrid(L, kind) {
  if (!grids[kind]) { const t = performance.now(); grids[kind] = makeGrid(kind, L); grids[kind].ms = +(performance.now() - t).toFixed(1); }
  return grids[kind];
}
const cellOf = (G, x, z) => {
  const i = Math.floor((x - G.x0) / G.cs), j = Math.floor((z - G.z0) / G.cs);
  return i < 0 || j < 0 || i >= G.w || j >= G.h ? -1 : j * G.w + i;
};
const ctr = (G, k) => { const i = k % G.w; return [center(G.x0, G.cs, i), center(G.z0, G.cs, (k - i) / G.w)]; };
// the nearest open cell to (x, z) within maxD metres (in component c when given), or -1
function nearest(G, x, z, maxD, c = -1, clear = false) {
  const ci = Math.floor((x - G.x0) / G.cs), cj = Math.floor((z - G.z0) / G.cs), R = Math.ceil(maxD / G.cs);
  let best = -1, bd = Infinity;
  for (let r = 0; r <= R; r++) {
    if ((r - 1) * G.cs > bd) break;
    for (let j = cj - r; j <= cj + r; j++) {
      if (j < 0 || j >= G.h) continue;
      const edge = j === cj - r || j === cj + r;
      for (let i = ci - r; i <= ci + r; i += edge ? 1 : 2 * r || 1) {
        if (i < 0 || i >= G.w) continue;
        const k = j * G.w + i;
        if (!G.cost[k] || (c >= 0 && G.comp[k] !== c)) continue;
        const [px, pz] = ctr(G, k), d = Math.hypot(px - x, pz - z);
        if (d < bd && (!clear || clearSegment(G, x, z, px, pz))) { bd = d; best = k; }
      }
    }
  }
  return best;
}

function snap(G, x, z, maxD, c) {
  const k = nearest(G, x, z, maxD, c);
  if (k < 0 || !G.barriers || clearSegment(G, x, z, ...ctr(G, k)) || !clearSegment(G, x, z, x, z)) return k;
  // Immediately either side of a rail, the closest cell can be on the wrong side.
  const visible = nearest(G, x, z, Math.min(maxD, 2 * G.cs), c, true);
  return visible < 0 ? k : visible;
}
// A* with a binary heap; 8 neighbours, no cutting corners. Returns the cells from s to e, or null
function astar(G, s, e) {
  const { w, cost } = G;
  const { g, from, seen, closed, heap, hf, stamp: st } = workspace(G.n);
  const [ex, ez] = ctr(G, e), cs = G.cs;
  const hx = (k) => { const i = k % w, j = (k - i) / w, dx = Math.abs(G.x0 + (i + 0.5) * cs - ex) / cs, dz = Math.abs(G.z0 + (j + 0.5) * cs - ez) / cs; return (Math.max(dx, dz) + 0.4142 * Math.min(dx, dz)) * cs; };
  let n = 0;
  const push = (k, f) => { let i = n++; while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; heap[i] = heap[p]; hf[i] = hf[p]; i = p; } heap[i] = k; hf[i] = f; };
  const pop = () => {
    const top = heap[0], lk = heap[--n], lf = hf[n];
    let i = 0;
    for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; heap[i] = heap[c]; hf[i] = hf[c]; i = c; }
    heap[i] = lk; hf[i] = lf;
    return top;
  };
  seen[s] = st; g[s] = 0; from[s] = -1; push(s, hx(s));
  const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];
  let iters = 0;
  while (n) {
    const k = pop();
    if (closed[k] === st) continue;
    closed[k] = st;
    if (k === e) break;
    if (++iters > 400000 || n > heap.length - 16) return null;
    const ki = k % w, kj = (k - ki) / w;
    for (let d = 0; d < 8; d++) {
      const ni = ki + DI[d], nj = kj + DJ[d];
      if (ni < 0 || nj < 0 || ni >= w || nj >= G.h) continue;
      const q = nj * w + ni;
      if (!cost[q] || closed[q] === st) continue;
      if (d >= 4 && (!cost[kj * w + ni] || !cost[nj * w + ki] || G.comp[q] !== G.comp[k])) continue;
      if (!clearStep(G, ki, kj, ni, nj)) continue;
      const step = (d >= 4 ? 1.41421 : 1) * cs * (cost[k] + cost[q]) * 0.1, ng = g[k] + step;
      if (seen[q] === st && ng >= g[q]) continue;
      seen[q] = st; g[q] = ng; from[q] = k; push(q, ng + hx(q));
    }
  }
  if (closed[e] !== st) return null;
  const out = [];
  for (let k = e; k >= 0; k = from[k]) out.push(k);
  return out.reverse();
}
// can you go straight from a to b on open cells no dearer than the dearer end (walk: a straight line never cuts
// across a carriageway the grid path went round)
function sight(G, ax, az, bx, bz) {
  if (!clearSegment(G, ax, az, bx, bz)) return false;
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (G.cs * 0.4));
  const ka = cellOf(G, ax, az), kb = cellOf(G, bx, bz);
  const lim = Math.max(G.cost[ka] || 5, G.cost[kb] || 5);
  for (let t = 1; t < n; t++) {
    const k = cellOf(G, ax + (bx - ax) * t / n, az + (bz - az) * t / n);
    if (k < 0 || !G.cost[k] || (G.kind !== 'drive' && G.cost[k] > lim)) return false;
  }
  return true;
}
// string pulling: keep only the corners
function smooth(G, pts) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  let i = 0;
  while (i < pts.length - 1) {
    let j = Math.min(pts.length - 1, i + 2);
    let best = i + 1;
    // look ahead as far as the line of sight holds (in growing steps, then back off)
    for (; j < pts.length; j++) { if (sight(G, pts[i][0], pts[i][1], pts[j][0], pts[j][1])) best = j; else if (j - best > 6) break; }
    out.push(pts[best]); i = best;
  }
  return out;
}
export const polyLen = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; };

// A route from (sx, sz) to (ex, ez) for a mode: 'drive' | 'walk' | 'boat' | 'air' (the airboat) | 'fly' (a straight line).
// { mode, pts: [[x, z]...] (the line to follow), tail: [x, z] | null (a straight off-road leg at the end, drawn
//   dashed), len (metres, tail included), ok (a path on the grid was found), ms }
export function route(L, mode, sx, sz, ex, ez) {
  const t0 = performance.now();
  const straight = (why) => ({ mode, pts: [[sx, sz]], tail: [ex, ez], len: Math.hypot(ex - sx, ez - sz), ok: false, why, ms: +(performance.now() - t0).toFixed(1) });
  if (mode === 'fly') return { ...straight('fly'), ok: true };
  const G = navGrid(L, mode);
  const s = snap(G, sx, sz, mode === 'walk' ? 60 : 120);
  if (s < 0) return straight('no grid near you');
  const e = snap(G, ex, ez, 2000, G.comp[s]);
  if (e < 0) return straight('out of reach');
  const cells = s === e ? [s] : astar(G, s, e);
  if (!cells) return straight('no path');
  let pts = cells.map((k) => ctr(G, k));
  if (clearSegment(G, sx, sz, ...pts[0])) {
    if (pts.length === 1 || clearSegment(G, sx, sz, ...pts[1])) pts[0] = [sx, sz];
    else pts.unshift([sx, sz]);
  }
  const [lx, lz] = pts[pts.length - 1];
  const off = Math.hypot(ex - lx, ez - lz);
  let tail = null;
  if (off > Math.max(10, G.cs * 2.5) || !clearSegment(G, lx, lz, ex, ez)) tail = [ex, ez];
  else pts.push([ex, ez]);
  pts = smooth(G, pts);
  const len = polyLen(pts) + (tail ? Math.hypot(tail[0] - pts[pts.length - 1][0], tail[1] - pts[pts.length - 1][1]) : 0);
  return { mode, pts, tail, len, ok: true, ms: +(performance.now() - t0).toFixed(1) };
}
// what fraction of a polyline's sampled points lie on the carriageway (the checks: a walk keeps to the sidewalks)
export function onRoadShare(pts) {
  let n = 0, on = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], d = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(d / 2));
    for (let t = 0; t < m; t++) { n++; if (onRoads(ax + (bx - ax) * t / m, az + (bz - az) * t / m)) on++; }
  }
  return n ? on / n : 0;
}
// is every sampled point of a polyline on water (boat routes)
export function waterShare(pts, air = false) {
  let n = 0, wet = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], d = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(d / 3));
    for (let t = 0; t <= m; t++) { const x = ax + (bx - ax) * t / m, z = az + (bz - az) * t / m; n++; if (air && inParkGrid(x, z) ? !airFirm(x, z) : depthAt(x, z) > 0.3 && !onDeck(x, z)) wet++; }
  }
  return n ? wet / n : 1;
}
export { BRIDGE };
