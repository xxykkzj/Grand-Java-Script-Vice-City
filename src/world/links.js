// Road polylines (T-036): roads that are not axis-aligned rectangles. A link is a centreline polyline with a deck
// width, a height profile along it (flat at y = 0, with fixed clearance arches and drawbridge leaves on it), the
// stretches over water (where it is a deck: the link keeps cars and walkers on it, the sea runs round it) and the
// stretches over land (where the land's own rules hold). Pure data and functions, no rendering, so layout (onRoad,
// onLand, clampToWorld, the zone names, the placement checks), the sea, the nav grids, the GPS, the maps and the
// traffic all read one truth. The world meshes and the drawbridges' behaviour are in world/lanternCauseway.js.
//
//   s    metres along the centreline from its first point
//   lat  metres across it (+ to the left of the way of travel, seen from above with +z south)
//
// The first link is the Lantern Causeway (D-002 plan C, slice 1): Palisade's South Cove, Lantern Key (a small islet
// with a toll-plaza diner and a lookout), a fixed 6.5 m clearance arch, the Driftwood Bascule due south of Driftwood
// Pier, Main across Tidewell Key, the Lagoon Bascule,
// and the Sawgrass East Gate onto the park road.
import { TIDEWELL as T, tidewellSD } from './tidewell.js';
import { clamp } from '../core/util.js';
import { headlandSD } from './palisade.js';
import { parkFirmD, inParkGrid } from './park.js';

// ---------------------------------------------------------------- the data
// hw: half the deck (the parapets' inner faces); road: half the carriageway; lane: the traffic lanes' offset
// spans: what stands on the deck at a point (`v` a vertex index, `off` metres from it along the next segment)
//   arch     a fixed clearance arch: the deck climbs `rise` m over cosine ramps (`ramp` m each) to a flat crown (`flat`
//            m); boats pass under the crown (`open` m either side of the centre)
//   bascule  a drawbridge: a gap of `gap` m bridged by two leaves that lift for boats (world/lanternCauseway.js)
//   gate     a ranger booth and an arch over the road (the Sawgrass East Gate)
// The last point stops in the middle of the park road, north of the park's entrance arch (D-002 has it at the arch
// itself, (-880, 300), where its pylons stand).
export const LANTERN = {
  id: 'lantern', name: 'LANTERN CAUSEWAY', hw: 6, road: 5, lane: 2.2,
  pts: [[505, 136], [498, 240], [470, 318], [300, 420], [40, 440], [-100, 445], [-320, 430], [-440, 410], [-560, 400], [-650, 360], [-765, 310], [-880, 309]],
  spans: [
    { id: 'arch', kind: 'arch', name: 'LANTERN ARCH', v: 2, off: 95, rise: 7.4, ramp: 40, flat: 30, open: 20 },
    { id: 'driftwood', kind: 'bascule', name: 'DRIFTWOOD BASCULE', v: 4, off: 0, gap: 26 },
    { id: 'lagoon', kind: 'bascule', name: 'LAGOON BASCULE', v: 9, off: 0, gap: 22 },
    { id: 'eastgate', kind: 'gate', name: 'SAWGRASS EAST GATE', v: 10, off: 0 },
  ],
};
// Lantern Key: the islet at the causeway's east end (an ellipse), the diner's forecourt where cars may leave the
// deck (a box), and the spots the models stand on (world/lanternCauseway.js)
export const LANTERN_KEY = {
  x: 482, z: 324, rx: 34, rz: 30, name: 'LANTERN KEY',
  pad: { x0: 478, x1: 486, z0: 297, z1: 316 },
  diner: { x: 494, z: 304, yaw: -Math.PI / 2, w: 12, d: 8 },       // faces the road (-x)
  lookout: { x: 462, z: 342, yaw: -1.18 },                         // looks west-south-west, to the sunset
  lighthouse: { x: 500, z: 334 },                                  // (world/horizon.js draws it)
};

// Bascule leaf lift limits (shared with world/lanternCauseway.js, vehicles/vehicles.js and game/stunts.js).
export const BASCULE_MAX_LIFT = 1.3;       // radians (~74.5 deg) fully raised
export const BASCULE_RAMP_MAX = 0.44;      // radians (~25.2 deg): drivable ramp up to here, steeper is a wall
export const BASCULE_STUNT_MIN = 0.14;     // radians (~8 deg): minimum lift angle for a bascule stunt leap

// ---------------------------------------------------------------- geometry of a link
function prepare(L) {
  const segs = [];
  let s = 0;
  for (let i = 1; i < L.pts.length; i++) {
    const [ax, az] = L.pts[i - 1], [bx, bz] = L.pts[i], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
    segs.push({ i: i - 1, ax, az, bx, bz, ux, uz, len, s0: s });
    s += len;
  }
  L.segs = segs; L.len = s;
  L.vs = L.pts.map((_, i) => (i < segs.length ? segs[i].s0 : s));
  const pad = L.hw + 40;
  L.box = { x0: Math.min(...L.pts.map((p) => p[0])) - pad, x1: Math.max(...L.pts.map((p) => p[0])) + pad, z0: Math.min(...L.pts.map((p) => p[1])) - pad, z1: Math.max(...L.pts.map((p) => p[1])) + pad };
  for (const sp of L.spans) {
    sp.s = L.vs[sp.v] + sp.off;
    if (sp.kind === 'arch') { sp.s0 = sp.s - sp.flat / 2 - sp.ramp; sp.s1 = sp.s + sp.flat / 2 + sp.ramp; }
    if (sp.kind === 'bascule') {
      sp.s0 = sp.s - sp.gap / 2; sp.s1 = sp.s + sp.gap / 2;
      sp.gates = [sp.s0 - 6, sp.s1 + 6];          // the barrier arms (nothing passes them while the bridge is up)
      sp.stops = [sp.s0 - 14, sp.s1 + 14];        // where traffic waits
      // live state (world/lanternCauseway.js drives it): closed | warning | opening | open | closing; lift 0..1
      sp.state = 'closed'; sp.lift = 0;
    }
    const p = pointAt(L, sp.s); sp.x = p.x; sp.z = p.z; sp.ux = p.ux; sp.uz = p.uz;
  }
  L.arches = L.spans.filter((q) => q.kind === 'arch');
  L.bascules = L.spans.filter((q) => q.kind === 'bascule');
  L.wet = null;                                   // built on first use (needs the park's terrain grid)
  return L;
}
// the point, heading and segment s metres along a link
export function pointAt(L, s) {
  const sg = L.segs;
  let k = 0;
  while (k < sg.length - 1 && s > sg[k].s0 + sg[k].len) k++;
  const g = sg[k], t = clamp(s - g.s0, 0, g.len);
  return { x: g.ax + g.ux * t, z: g.az + g.uz * t, ux: g.ux, uz: g.uz, seg: k };
}
// where (x, z) is relative to a link: { s, lat, seg, d } (d the distance from the centreline), or null when beyond its
// ends or more than hw + reach from it. Flat ends: past the first or last point nothing counts. (One shared object:
// copy what you keep.)
const HIT = { s: 0, lat: 0, d: 0, seg: 0, L: null };
export function linkHit(L, x, z, reach = 0) {
  const B = L.box;
  if (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1) return null;
  let best = Infinity, bs = 0, bl = 0, bk = -1;
  const lim = L.hw + reach;
  for (let k = 0; k < L.segs.length; k++) {
    const g = L.segs[k], dx = x - g.ax, dz = z - g.az, u = dx * g.ux + dz * g.uz;
    if (u < -lim || u > g.len + lim) continue;
    const v = -dx * g.uz + dz * g.ux;            // + left of the way of travel
    if (Math.abs(v) > lim) continue;
    const uc = clamp(u, 0, g.len);
    // inside a bend the next segment can be nearer: keep the nearest centreline point
    const d = Math.hypot(dx - g.ux * uc, dz - g.uz * uc);
    if (d < best) {
      if ((k === 0 && u < 0) || (k === L.segs.length - 1 && u > g.len)) continue;      // flat ends
      best = d; bs = g.s0 + u; bl = v; bk = k;
    }
  }
  if (bk < 0) return null;
  HIT.s = bs; HIT.lat = bl; HIT.d = best; HIT.seg = bk; HIT.L = L;
  return HIT;
}

prepare(LANTERN);
export const LINKS = [LANTERN];

// The two textured land approaches take over once the full deck width is on flat ground.
// Keep these visual cuts independent of the wet table used by traffic and collision.
export const LANTERN_LANDFALLS = {
  cove: { s: 12, inland: -1 },
  park: { s: LANTERN.len - 30, inland: 1 },
};
for (const landing of Object.values(LANTERN_LANDFALLS)) {
  Object.assign(landing, pointAt(LANTERN, landing.s));
}

export function lanternAbutmentBed(landing, x, z, y) {
  const dx = x - landing.x, dz = z - landing.z;
  const across = Math.abs(dz * landing.ux - dx * landing.uz);
  const inland = landing.inland * (dx * landing.ux + dz * landing.uz);
  // Reserve clearance under the short overlap at the abutment. Blend back over one
  // terrain cell so the texture and the shoulder continue across the road seam.
  const weight = clamp((10 - across) / 3, 0, 1) * clamp((4 - inland) / 3, 0, 1)
    * clamp((inland + 17) / 3, 0, 1);
  return y - Math.max(0, y + 0.06) * weight;
}

// Include the water at the bends and across the moving leaves, even when the deck is open.
export function lanternShelter(x, z) {
  const B = LANTERN.box;
  if (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1) return false;
  return linkDist(LANTERN, x, z) <= LANTERN.hw + 40 + 1e-6 || onIslet(x, z, -10);
}

// ---------------------------------------------------------------- the height profile
// deck height s metres along a link (0 on the flat, the arches' humps)
export function profileY(L, s) {
  for (const a of L.arches) {
    if (s <= a.s0 || s >= a.s1) continue;
    const c0 = a.s - a.flat / 2, c1 = a.s + a.flat / 2;
    if (s >= c0 && s <= c1) return a.rise;
    const t = s < c0 ? (s - a.s0) / a.ramp : (a.s1 - s) / a.ramp;
    return a.rise * 0.5 * (1 - Math.cos(Math.PI * t));
  }
  return 0;
}
// the deck's height at (x, z) when it is on a link's deck, else null (traffic, the GPS arrows, a car set down under it)
export function linkY(x, z) {
  for (const L of LINKS) { const h = linkHit(L, x, z, 0.5); if (h) return profileY(L, h.s); }
  return null;
}
// slope of the deck along a heading (dx, dz) at (x, z) (traffic pitch)
export function linkSlope(x, z, dx, dz) {
  for (const L of LINKS) {
    const h = linkHit(L, x, z, 0.5);
    if (!h) continue;
    const g = L.segs[h.seg], s = h.s;
    return (profileY(L, s + 0.5) - profileY(L, s - 0.5)) * (dx * g.ux + dz * g.uz);
  }
  return 0;
}

// ---------------------------------------------------------------- over water or over land
// The deck is where the land is not: s metres where Palisade's headland or Sawgrass Key's firm ground is well under
// the road count as land (that land's own edges hold there). Everything else, Lantern Key included, is deck.
function wetTable(L) {
  if (L.wet) return L.wet;
  const n = Math.ceil(L.len) + 1, w = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const p = pointAt(L, i);
    // An oblique landfall needs both parapets on fill before either can end.
    let dry = false, inland = L === LANTERN;
    for (const sd of [-L.hw, 0, L.hw]) {
      const x = p.x - p.uz * sd, z = p.z + p.ux * sd;
      if (inland && tidewellSD(x, z) >= -T.stations.inset) inland = false;
      const land = (x > 440 && headlandSD(x, z) < -5) || (inParkGrid(x, z) && parkFirmD(x, z) < -4);
      if (land) { dry = true; break; }
    }
    w[i] = dry || inland ? 0 : 1;
  }
  // a few metres of margin into the land, so the hand-over sits on solid ground
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) for (let k = -6; k <= 6; k++) if (w[clamp(i + k, 0, n - 1)]) { out[i] = 1; break; }
  return (L.wet = out);
}
export const linkWet = (L, s) => !!wetTable(L)[clamp(Math.round(s), 0, L.wet.length - 1)];

// ---------------------------------------------------------------- Lantern Key (the islet)
const K = LANTERN_KEY;
export const isletE = (x, z) => Math.hypot((x - K.x) / K.rx, (z - K.z) / K.rz);       // < 1 on the islet
export const onIslet = (x, z, m = 0) => isletE(x, z) < 1 - m / Math.min(K.rx, K.rz);
const inPad = (x, z, m = 0) => x > K.pad.x0 + m && x < K.pad.x1 - m && z > K.pad.z0 + m && z < K.pad.z1 - m;

// Shared by the mesh and the climb. The normal points out to sea. Keep the landings
// on the fixed walkways, outside the gates and clear of the arch's fenders.
function lanternLadders(L) {
  const a = L.arches[0], ladders = [];
  const stations = [60, 140, a.s - a.open - 6, a.s + a.open + 6, 410, 540, 810, 945, 1080, 1210, 1457];
  for (const b of L.bascules) stations.push(b.gates[0] - 5, b.gates[1] + 5);
  for (const s of stations) {
    if (T.water.retireStations.includes(s)) continue;
    const p = pointAt(L, s);
    for (const side of [-1, 1]) {
      const nx = -p.uz * side, nz = p.ux * side;
      ladders.push({ s, x: p.x + nx * (L.hw + 0.7), z: p.z + nz * (L.hw + 0.7), nx, nz, y: profileY(L, s), rail: 1.08 });
    }
  }
  // The Key's shallow shelf is wading depth at the foot of the ladders.
  for (const i of [1, 9, -11]) {
    const angle = i * Math.PI / 16;
    const nx = Math.cos(angle), nz = Math.sin(angle);
    ladders.push({ x: K.x + nx * (K.rx + 2), z: K.z + nz * (K.rz + 2), nx, nz, y: 0, rail: 0, inset: 4 });
  }
  return ladders;
}
export const LANTERN_LADDERS = lanternLadders(LANTERN);

export function lanternLadderAt(x, z) {
  for (const l of LANTERN_LADDERS) {
    const dx = x - l.x, dz = z - l.z;
    if (dx * dx + dz * dz < 3 * 3 && (!l.rail || dx * l.nx + dz * l.nz > 0)) return l;
  }
  return null;
}

// ---------------------------------------------------------------- queries for layout, the sea, nav
// Only Main carries a deck. Local strips share its projection maths but never
// enter LINKS, the water mask or the bascule controllers.
const locals = [T.streets.market, T.streets.loop].map(({ pts, width }) =>
  prepare({ pts, hw: width / 2, spans: [], name: T.region.name }));

export function tidewellRoad(x, z, r = 0) {
  const b = T.rect;
  if (x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) return null;
  for (const street of locals) {
    const h = linkHit(street, x, z, r);
    if (h && h.d < street.hw + r) return street;
  }
  for (const [a, b, c, d] of T.streets.aprons)
    if (x > a - r && x < b + r && z > c - r && z < d + r) return T.region;
  for (const [cx, start, width] of T.streets.cuts) {
    if (Math.abs(x - cx) >= width / 2 + r || z < start - r) continue;
    const { centre, vertex } = T.streets.signal;
    const g = LANTERN.segs[cx >= centre[0] ? vertex - 1 : vertex];
    if (z <= g.az + (cx - g.ax) * g.uz / g.ux) return T.region;
  }
  return null;
}

// on a link's carriageway (with a margin r): the placement checks keep everything off it. Returns the link (it has
// a name, like a road rectangle) or null.
export function onLinkRoad(x, z, r = 0) {
  for (const L of LINKS) { const h = linkHit(L, x, z, r); if (h && Math.abs(h.lat) < L.road + r) return L; }
  return null;
}
// is this bascule's gap a hole right now (the leaves are not down)
const gapOpen = (b) => b.state === 'opening' || b.state === 'open' || b.state === 'closing';
const inGap = (L, s) => { for (const b of L.bascules) if (s > b.s0 && s < b.s1) return b; return null; };
// Height of one bascule leaf (dir +1 from s0 toward +s, dir -1 from s1 toward -s), or -Infinity off the leaf.
export function basculeLeafY(b, dir, s) {
  const ang = b.lift * BASCULE_MAX_LIFT;
  if (ang <= 0.01) return -Infinity;
  const len = b.gap * 0.5 - 0.08;
  const proj = len * Math.cos(ang);
  const u = dir > 0 ? s - b.s0 : b.s1 - s;
  if (u < 0 || u > proj) return -Infinity;
  return u * Math.tan(ang);
}
// Water under a lifting/open bascule gap for sinking vehicles and swimmers: keep the low heel (leaf y <= 0.9 m)
// dry while rising so a car climbing the ramp does not trigger sinking.js before clearing 0.8 m.
function basculeWaterGap(b, s) {
  if (!gapOpen(b) || b.lift <= 0.01) return false;
  const ang = b.lift * BASCULE_MAX_LIFT;
  const len = b.gap * 0.5 - 0.08;
  const m = b.lift > 0.92 ? 3.5 : Math.min(len * Math.cos(ang), Math.max(3.5, 0.9 / Math.tan(ang)));
  return s > b.s0 + m && s < b.s1 - m;
}
// Did a vehicle that launched off bascule `b`'s leaf `dir` land cleanly on the far leaf or far deck?
export function basculeLanded(b, dir, c, surface) {
  if (!b || !c || c.sink || c.wreck) return false;
  if (surface && surface.bascule === b && surface.dir === -dir) return true;
  for (const L of LINKS) {
    if (!L.bascules.includes(b)) continue;
    const h = linkHit(L, c.x, c.z, 2);
    if (!h || Math.abs(h.lat) > L.hw + 1) return false;
    return dir > 0 ? h.s >= b.s1 - 0.5 : h.s <= b.s0 + 0.5;
  }
  return false;
}
// dry footing: the deck (not the drawbridge's gap while it is up), Lantern Key, the diner's forecourt
export function onLinkLand(x, z) {
  if (onIslet(x, z) || inPad(x, z)) return true;
  for (const L of LINKS) {
    const h = linkHit(L, x, z, 0);
    if (!h || Math.abs(h.lat) > L.hw) continue;
    const b = inGap(L, h.s);
    if (b && gapOpen(b)) return false;
    return true;
  }
  return false;
}
// where the sea runs through a link: under an arch's crown, and through a bascule's gap while it is up. always: the
// gaps count as open whatever the leaves do (the boat nav grid: the bridge opens when a boat comes)
export function linkOpening(L, s, always = false) {
  for (const a of L.arches) if (Math.abs(s - a.s) < a.open) return a;
  for (const b of L.bascules) {
    const m = 3.5;                                  // the raised leaves stand in the ends of the gap
    if (s > b.s0 + m && s < b.s1 - m && (always || b.lift > 0.92)) return b;
  }
  return null;
}
// the deck over the water, solid down to the sea (depthAt, the boat nav grid): true where (x, z) is on it
export function onLinkDeck(x, z, m = 0, always = false) {
  for (const L of LINKS) {
    const h = linkHit(L, x, z, m);
    if (!h || Math.abs(h.lat) > L.hw + m || !linkWet(L, h.s)) continue;
    if (linkOpening(L, h.s, always)) return false;
    if (!always && L.bascules.some((b) => basculeWaterGap(b, h.s))) return false;
    return true;
  }
  return false;
}
// the water under a link's opening (an airboat may pass there though the deck counts as land)
export function linkWaterGap(x, z, always = false) {
  for (const L of LINKS) { const h = linkHit(L, x, z, 0); if (h && Math.abs(h.lat) <= L.hw + 1 && linkOpening(L, h.s, always)) return true; }
  return false;
}

// depthAt treats the first metre outside the parapet as dry too. Keep swimmers
// beyond that apron, including when a leaf closes over them between frames.
// Boats still use the narrower hull collision and can pass through the channels.
export function clearSwimmer(p, dropping = false) {
  const L = LANTERN;
  for (let i = 0; i < 3; i++) {
    const h = linkHit(L, p.x, p.z, 1.1);
    if (!h || !linkWet(L, h.s) || onIslet(p.x, p.z)) return;
    if (!dropping && linkOpening(L, h.s)) return;
    const g = L.segs[h.seg], dl = (h.lat < 0 ? -1 : 1) * (L.hw + 1.12) - h.lat;
    p.x -= g.uz * dl; p.z += g.ux * dl;
  }
}
// the bed round Lantern Key: dry inside, a rocky shelf round it (sea.js takes the higher of this and the sea's own)
export function isletBed(x, z) {
  const e = isletE(x, z);
  if (e > 2.2) return -Infinity;
  const d = (e - 1) * Math.min(K.rx, K.rz);
  return d < 0 ? 0 : -0.7 - d * 0.22;
}

// the solid stretches of a link's deck (s ranges): over the water, minus the openings as they are now
function wetRanges(L) {
  if (L.wetR) return L.wetR;
  const w = wetTable(L), out = [];
  let a = -1;
  for (let i = 0; i <= w.length; i++) {
    if (i < w.length && w[i]) { if (a < 0) a = i; } else if (a >= 0) { out.push([Math.max(0, a - 0.5), Math.min(L.len, i - 0.5)]); a = -1; }
  }
  return (L.wetR = out);
}
function solidPieces(L) {
  const cuts = [];
  for (const q of L.arches) cuts.push([q.s - q.open, q.s + q.open]);
  for (const q of L.bascules) if (q.lift > 0.92) cuts.push([q.s0 + 3.5, q.s1 - 3.5]);
  let out = wetRanges(L).map((r) => r.slice());
  for (const [c0, c1] of cuts) {
    const nx = [];
    for (const [a, b, ca, cb] of out) { if (c1 <= a || c0 >= b) nx.push([a, b, ca, cb]); else { if (c0 > a) nx.push([a, c0, ca, 1]); if (c1 < b) nx.push([c1, b, 1, cb]); } }
    out = nx;
  }
  return out;                                       // [a, b, aIsCut, bIsCut]
}
// push something in the water (a swimmer, a boat's hull circle) out of the deck and the islet. Returns true if moved.
export function pushFromLinks(p, r) {
  let hit = false;
  // the islet: out of its ellipse (radially)
  const e = isletE(p.x, p.z), m = r / Math.min(K.rx, K.rz);
  if (e < 1 + m) {
    const k = (1 + m) / Math.max(e, 1e-3);
    p.x = K.x + (p.x - K.x) * k; p.z = K.z + (p.z - K.z) * k; hit = true;
  }
  for (const L of LINKS) {
    const B = L.box;
    if (p.x < B.x0 || p.x > B.x1 || p.z < B.z0 || p.z > B.z1) continue;
    const pieces = solidPieces(L);
    for (const g of L.segs) {
      const dx = p.x - g.ax, dz = p.z - g.az, u = dx * g.ux + dz * g.uz, v = -dx * g.uz + dz * g.ux, lim = L.hw + r;
      if (Math.abs(v) >= lim) continue;
      const s = g.s0 + u;
      for (const [a, b, ca, cb] of pieces) {
        // the piece on this segment; its ends are walls only where an opening cuts it (elsewhere the deck goes on)
        const lo = Math.max(a, g.s0), hi = Math.min(b, g.s0 + g.len);
        if (hi <= lo) continue;
        const wallLo = ca && lo === a, wallHi = cb && hi === b;
        if (s < lo - (wallLo ? r : 0) || s > hi + (wallHi ? r : 0)) continue;
        const side = lim - Math.abs(v);
        let along = Infinity, to = 0;
        if (wallLo && s - (lo - r) < along) { along = s - (lo - r); to = -1; }
        if (wallHi && hi + r - s < along) { along = hi + r - s; to = 1; }
        if (along < side) { p.x += g.ux * to * along; p.z += g.uz * to * along; }
        else { const sg = v >= 0 ? 1 : -1; p.x += -g.uz * sg * side; p.z += g.ux * sg * side; }
        hit = true;
        break;
      }
    }
  }
  return hit;
}

// Keep a walker or a vehicle (circle radius m) on a link where it is a deck. Returns null when the link has nothing to
// say about (x, z) (the land's own clamp decides), else whether it moved it.
//   - across: between the parapets (Lantern Key: the deck, the islet on foot, the diner's forecourt on wheels)
//   - along: not past a bascule's barrier arms while the bridge is not down
export function clampLink(o, m, w = 0) {
  const wheels = m > 0.9;
  const playerVehicle = !!(w & 1) && (wheels || m < 0.5);
  for (const L of LINKS) {
    // Lantern Key first: the whole islet and a ring of water round it belong to the link
    const e = isletE(o.x, o.z), nearIslet = e < 1.35;
    const h = linkHit(L, o.x, o.z, 3);
    const onDeckLine = h && linkWet(L, h.s);
    if (!onDeckLine && !nearIslet) continue;
    // along: the drawbridges (walkers and AI traffic are held at the barriers; player vehicles drive through and break the arms)
    if (!playerVehicle && h) for (const b of L.bascules) {
      if (b.state === 'closed' || b.state === 'warning') continue;
      const [g0, g1] = b.gates;
      if (h.s > g0 - m && h.s < g1 + m && Math.abs(h.lat) < L.hw + 1) {
        const to = h.s - g0 < g1 - h.s ? g0 - m : g1 + m, p = pointAt(L, to), dl = h.lat;
        o.x = p.x - p.uz * dl; o.z = p.z + p.ux * dl; return true;
      }
    }
    const lim = L.hw - m - 0.3;
    if (h && Math.abs(h.lat) <= lim) return false;
    // on Lantern Key: on foot the islet; player vehicles may drive off the unrailed forecourt and shoreline into the sea
    if (nearIslet) {
      if (playerVehicle && (!h || h.d > L.hw + 1.5 || (h.lat < -lim && o.x >= K.pad.x0))) return false;
      const okIslet = wheels ? inPad(o.x, o.z, m * 0.6) : onIslet(o.x, o.z, m + 0.6);
      if (okIslet) return false;
      // nearest legal spot: back across onto the deck, or into the islet / forecourt
      let bx = o.x, bz = o.z, bd = Infinity;
      if (h) { const sg = h.lat >= 0 ? 1 : -1, g = L.segs[h.seg], dl = sg * lim - h.lat; bx = o.x - g.uz * dl; bz = o.z + g.ux * dl; bd = Math.abs(dl); }
      if (wheels) {
        const px = clamp(o.x, K.pad.x0 + m * 0.6, K.pad.x1 - m * 0.6), pz = clamp(o.z, K.pad.z0 + m * 0.6, K.pad.z1 - m * 0.6), d = Math.hypot(px - o.x, pz - o.z);
        if (d < bd) { bx = px; bz = pz; bd = d; }
      } else {
        const k = (1 - (m + 0.6) / Math.min(K.rx, K.rz)) / Math.max(e, 1e-3), px = K.x + (o.x - K.x) * k, pz = K.z + (o.z - K.z) * k, d = Math.hypot(px - o.x, pz - o.z);
        if (d < bd) { bx = px; bz = pz; bd = d; }
      }
      if (bd === Infinity) continue;
      o.x = bx; o.z = bz; return true;
    }
    // over the water: back between the parapets
    if (h && Math.abs(h.lat) < L.hw + 3) {
      const g = L.segs[h.seg], sg = h.lat >= 0 ? 1 : -1, dl = sg * lim - h.lat;
      o.x -= g.uz * dl; o.z += g.ux * dl;
      return true;
    }
  }
  return null;
}

// ---------------------------------------------------------------- what is near: zone names, traffic
export function linkZoneName(x, z) {
  if (onIslet(x, z, -4)) return 'LANTERN KEY';
  for (const L of LINKS) {
    const h = linkHit(L, x, z, 3);
    if (!h || !linkWet(L, h.s)) continue;
    for (const sp of L.spans) if (sp.kind !== 'arch' && Math.abs(h.s - sp.s) < 40) return sp.kind === 'gate' ? 'SAWGRASS KEY · EAST GATE' : sp.name;
    return L.name;
  }
  return null;
}
// the lane graph (world/roads.js): one node per vertex, the first tied to Palisade's first junction (p0) along South
// Cove Road. The ends are dead ends: the cars turn round at the Sawgrass end.
export const LINK_TRAFFIC = LINKS.map((L) => ({ L, from: 'p0', nodes: L.pts.map(([x, z], i) => ({ id: L.id + i, x, z })), off: L.lane, hw: L.road }));
// how far ahead (along a heading) a car at (x, z) must stop for a drawbridge that is not down, or null
export function bridgeStop(x, z, hx, hz) {
  for (const L of LINKS) {
    if (!L.bascules.some((b) => b.state !== 'closed')) continue;
    const h = linkHit(L, x, z, 1);
    if (!h) continue;
    const g = L.segs[h.seg], dir = hx * g.ux + hz * g.uz > 0 ? 1 : -1;
    for (const b of L.bascules) {
      if (b.state === 'closed') continue;
      const stop = dir > 0 ? b.stops[0] : b.stops[1], toStop = (stop - h.s) * dir;
      // (past the stop line when the warning starts: drive on across, the bridge waits for the deck to clear)
      if (toStop >= 0 && toStop < 90) return toStop;
    }
  }
  return null;
}

// ---------------------------------------------------------------- the maps
// the deck as a thick line in world units on a 2D canvas whose origin is at world (-ox, -oz) (the minimap's painted
// layer: ox, oz its OX, OZ; the full map: 0, 0 inside its world transform); neon edges when `edge` is a colour
export function drawLinks(g, ox = 0, oz = 0, { fill = '#3b3548', edge = null, k = 1 } = {}) {
  g.save();
  g.lineJoin = 'round'; g.lineCap = 'butt';
  for (const L of LINKS) {
    // The shared district map owns the dry street and its intersections.
    const path = () => {
      g.beginPath();
      for (const seg of L.segs) {
        const [east, west] = T.stations.joins;
        const end = seg.s0 + seg.len;
        const a = seg.s0 < east ? seg.s0 : Math.max(seg.s0, west);
        const b = seg.s0 < east ? Math.min(end, east) : end;
        if (a >= b) continue;
        const p = pointAt(L, a), q = pointAt(L, b);
        if (!seg.i || a === west) g.moveTo(ox + p.x, oz + p.z);
        g.lineTo(ox + q.x, oz + q.z);
      }
    };
    g.fillStyle = '#8f857c'; g.beginPath(); g.ellipse(ox + K.x, oz + K.z, K.rx, K.rz, 0, 0, Math.PI * 2); g.fill();
    if (edge) { g.strokeStyle = edge; g.lineWidth = L.hw * 2 + Math.max(1.4, 2.8 / k); path(); g.stroke(); }
    g.strokeStyle = fill; g.lineWidth = L.hw * 2; path(); g.stroke();
    g.fillStyle = fill; g.fillRect(ox + K.pad.x0, oz + K.pad.z0, K.pad.x1 - K.pad.x0, K.pad.z1 - K.pad.z0);
    for (const b of L.bascules) { g.fillStyle = '#ffd166'; g.beginPath(); g.arc(ox + b.x, oz + b.z, 4, 0, Math.PI * 2); g.fill(); }
  }
  g.restore();
}
// for the full map: names along the causeway
export const LINK_LABELS = [[T.region.name.toUpperCase(), ...T.region.map.anchor, 1], ['LANTERN CAUSEWAY', -200, 470, 1], ['LANTERN KEY', 520, 360, 1], ['DRIFTWOOD BASCULE', 40, 466, 2], ['SAWGRASS EAST GATE', -765, 290, 2]];

// distance from (x, z) to a link's centreline (district culling)
export function linkDist(L, x, z) {
  let d = Infinity;
  for (const g of L.segs) { const dx = x - g.ax, dz = z - g.az, u = clamp(dx * g.ux + dz * g.uz, 0, g.len); d = Math.min(d, Math.hypot(dx - g.ux * u, dz - g.uz * u)); }
  return d;
}
// the deck's surfaces (world/surfaces.js): the arches' humps and the raising bascule leaves (the flat deck is the
// ground's own height, like the Halcyon Causeway's stubs)
export function registerLinks(surf) {
  for (const L of LINKS) {
    for (const a of L.arches) {
      const p0 = pointAt(L, a.s0), p1 = pointAt(L, a.s1), m = L.hw + 1;
      surf.curve(Math.min(p0.x, p1.x) - m, Math.max(p0.x, p1.x) + m, Math.min(p0.z, p1.z) - m, Math.max(p0.z, p1.z) + m, (x, z) => {
        const h = linkHit(L, x, z, 0.4);
        return h && h.s > a.s0 && h.s < a.s1 && Math.abs(h.lat) < L.hw + 0.4 ? profileY(L, h.s) : -Infinity;
      }, 'bridge', { link: L.id, arch: a.id });
    }
    // Separate curves per leaf keep gradients and takeoff detection clean across the gap.
    for (const b of L.bascules) {
      const p0 = pointAt(L, b.s0), p1 = pointAt(L, b.s1), m = L.hw + 2;
      const x0 = Math.min(p0.x, p1.x, b.x) - m, x1 = Math.max(p0.x, p1.x, b.x) + m;
      const z0 = Math.min(p0.z, p1.z, b.z) - m, z1 = Math.max(p0.z, p1.z, b.z) + m;
      for (const dir of [1, -1]) {
        const grad = (x, z, out) => {
          const ang = b.lift * BASCULE_MAX_LIFT, h = linkHit(L, x, z, 1);
          if (ang <= 0.01 || !h) { out.gx = 0; out.gz = 0; return out; }
          const g = L.segs[h.seg], slope = Math.tan(ang) * dir;
          out.gx = g.ux * slope; out.gz = g.uz * slope;
          return out;
        };
        surf.curve(x0, x1, z0, z1, (x, z) => {
          const h = linkHit(L, x, z, 0.4);
          return h && Math.abs(h.lat) < L.hw + 0.4 ? basculeLeafY(b, dir, h.s) : -Infinity;
        }, 'bridge', { link: L.id, bascule: b, dir, grad, kicker: true, basculeStunt: b.id === 'driftwood' });
      }
    }
  }
}
