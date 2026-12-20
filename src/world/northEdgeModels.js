/**
 * Old Town North Edge — Procedural Coastal Back-Edge Models (A12 / I-007 #6)
 *
 * Low-poly vertex-colour models for the lived-in north edge behind Back Avenue 2:
 * backyard sheds, sunlit timber pergolas, coastal slat & breeze-block fences,
 * rear service doors with stoops & sconces, residential lantern posts, path bollards,
 * backyard benches, picnic tables, laundry lines, utility clusters, seawall lookouts,
 * side-street seawall landings, and the flush service-lane / walkway strips.
 *
 * All geometry uses the house helpers (`box`, `cyl`, `merge`, `shaped`) with no
 * textures and no pure #ffffff on repaint-neutral solid parts. Every glow part is
 * returned separately (`neon`) plus night-only halo entries (`glows`) so everything
 * merges into Old Town's existing solid, neon and glow batches (0 added draw calls).
 *
 * Scale standard (I-005):
 *   - Courier standing height: 1.80 m
 *   - Shed & rear service doors: 2.20 m leaf, 2.40 m surround
 *   - Shed eave underside: 3.02 m (>= 3.0 m)
 *   - Awning, pergola & lantern undersides: 2.72–2.85 m (>= 2.6 m)
 *   - Bench seat top: 0.50 m; fence height: 1.24 m; bollard height: 0.92 m
 *
 * Export table (dimensions in metres, approximate triangle counts):
 *   Export              | Size (W x H x D)     | Solid tris | Neon tris
 *   --------------------|----------------------|------------|----------
 *   coastalShed         | 3.8 x 3.60 x 3.2     | 168        | 12
 *   yardPergola         | 4.8 x 2.96 x 3.4     | 156        | 36
 *   fenceRun            | len x 1.24 x 0.24    | 48–84      | 0
 *   rearDoorCluster     | 4.6 x 2.95 x 1.25    | 120–132    | 12
 *   coastalLanternPost  | 0.55 x 3.45 x 0.55   | 72         | 12
 *   walkwayBollard      | 0.30 x 0.92 x 0.30   | 36         | 12
 *   yardBench           | 1.80 x 0.92 x 0.62   | 60         | 0
 *   picnicTable         | 2.00 x 0.76 x 1.55   | 84         | 0
 *   laundryLine         | 3.40 x 2.15 x 0.65   | 120        | 0
 *   yardPlanter         | w x 0.54 x d         | 36         | 0
 *   utilityCluster      | 2.40 x 1.35 x 0.95   | 108        | 0
 *   seawallLookout      | 5.80 x 3.45 x 2.90   | 312        | 12
 *   sideStreetLanding   | 12.8 x 0.54 x 8.0    | 168        | 0
 *   serviceLaneStrip    | len x 0.04 x 4.9     | 84–108     | 0
 */

import { box, cyl, merge, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

const C = {
  cream: '#fbf7f0',
  stucco: '#f2e6d6',
  stuccoDk: '#d8cab8',
  terracotta: '#d97352',
  coral: '#f58478',
  teal: '#27c9bf',
  tealDk: '#1a8f8a',
  mint: '#a8e4cf',
  lemon: '#ffe694',
  peach: '#ffc9a3',
  lavender: '#d7c2f0',
  wood: '#a8754b',
  woodLt: '#c49366',
  woodDk: '#6c472c',
  concrete: '#d7cfc4',
  concreteDk: '#aba298',
  paving: '#e6d8cc',
  pavingAlt: '#dccac0',
  ink: '#2d2640',
  door: '#362d4d',
  steel: '#aeb6c4',
  steelDk: '#464a5e',
  soil: '#573d2b',
  brass: '#ffd166',
  warmBulb: '#ffe4a8',
  warmGlow: '#ffcf8a',
};

const PALETTES = [
  { wall: '#f6e7d8', trim: '#27c9bf', roof: '#d97352', door: '#3a7a8c' },
  { wall: '#e4f4eb', trim: '#f58478', roof: '#c96848', door: '#2f6d6a' },
  { wall: '#fff1cc', trim: '#27c9bf', roof: '#e07a5f', door: '#45486a' },
  { wall: '#f7dfe6', trim: '#1fb4ac', roof: '#b85c44', door: '#362d4d' },
];

function pack(solidParts, neonParts = [], glows = [], opts = {}) {
  const { x = 0, y = 0, z = 0, yaw = 0 } = opts;
  const solid = solidParts.length ? merge(solidParts) : null;
  const neon = neonParts.length ? merge(neonParts) : null;
  if (solid) {
    if (yaw) solid.rotateY(yaw);
    if (x || y || z) solid.translate(x, y, z);
  }
  if (neon) {
    if (yaw) neon.rotateY(yaw);
    if (x || y || z) neon.translate(x, y, z);
  }
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const worldGlows = glows.map(([gx, gy, gz, hex, size, base = 0]) => [
    x + gx * c + gz * s,
    y + gy,
    z - gx * s + gz * c,
    hex,
    size,
    base,
  ]);
  return { solid, neon, glows: worldGlows };
}

/**
 * Coastal backyard garden / utility shed.
 * Local +Z is the front doorway face; ground y = 0.
 * Door leaf 2.20 m tall, surround 2.40 m, eave underside 3.02 m.
 */
export function coastalShed(opts = {}) {
  const pal = PALETTES[(opts.variant || 0) % PALETTES.length];
  const wall = opts.wall || pal.wall;
  const trim = opts.trim || pal.trim;
  const roof = opts.roof || pal.roof;
  const doorCol = opts.door || pal.door;

  const S = [];
  const N = [];
  const W = 3.4, D = 2.8, EAVE = 3.02, RIDGE = 3.58;

  // Concrete pad and main stucco / board walls
  S.push(
    box(W + 0.4, 0.08, D + 0.4, 0, 0.04, 0, C.concrete),
    box(W, EAVE, D, 0, EAVE / 2 + 0.08, 0, wall),
    box(W + 0.1, 0.28, D + 0.1, 0, 0.22, 0, C.stuccoDk),
  );

  // Pitched roof: eave underside sits cleanly at y = 3.02 + 0.08 = 3.10 m (3.02 m above pad)
  const roofY = EAVE + 0.08;
  const roofH = RIDGE - EAVE;
  S.push(
    box(W + 0.48, 0.10, D + 0.48, 0, roofY + 0.05, 0, trim),
    shaped(W + 0.42, roofH, D + 0.42, 0, roofY + 0.10 + roofH / 2, 0, roof, (px, py, pz) => [
      px * (py > 0 ? 0.98 : 1),
      py,
      pz * (py > 0 ? 0.04 : 1),
    ]),
  );

  // Front doorway on +Z: 2.40 m surround, 2.20 m leaf resting on the pad (y = 0.08)
  const fz = D / 2;
  S.push(
    box(1.18, 2.40, 0.06, 0, 0.08 + 1.20, fz + 0.02, C.cream),
    box(0.98, 2.20, 0.08, 0, 0.08 + 1.10, fz + 0.04, doorCol),
    box(0.08, 0.12, 0.08, 0.34, 0.08 + 1.04, fz + 0.09, C.brass),
    // Threshold step
    box(1.36, 0.08, 0.42, 0, 0.04, fz + 0.22, C.concreteDk),
  );

  // Shuttered side window on +X
  S.push(
    box(0.06, 0.96, 1.04, W / 2 + 0.02, 1.72, 0, C.cream),
    box(0.08, 0.78, 0.84, W / 2 + 0.03, 1.72, 0, '#2c5b74'),
    box(0.10, 0.10, 1.14, W / 2 + 0.05, 1.20, 0, trim),
  );

  // Warm porch lantern over the door
  S.push(
    box(0.24, 0.08, 0.26, 0, 0.08 + 2.66, fz + 0.14, C.ink),
    box(0.20, 0.06, 0.22, 0, 0.08 + 2.48, fz + 0.14, C.ink),
  );
  N.push(box(0.18, 0.14, 0.18, 0, 0.08 + 2.57, fz + 0.14, C.warmBulb));

  return pack(S, N, [[0, 2.65, fz + 0.32, C.warmGlow, 4.2, 0]], opts);
}

/**
 * Open timber backyard pergola with warm festoon string-light bulbs.
 * Beam underside at y = 2.72 m (>= 2.6 m).
 */
export function yardPergola(opts = {}) {
  const w = opts.w || 4.6;
  const d = opts.d || 3.2;
  const deck = opts.deck !== false;
  const wood = opts.wood || C.wood;
  const beamCol = opts.beam || C.woodLt;
  const clearH = 2.72;

  const S = [];
  const N = [];
  const glows = [];

  if (deck) {
    S.push(
      box(w + 0.35, 0.08, d + 0.35, 0, 0.04, 0, C.woodLt),
      box(w + 0.42, 0.06, 0.10, 0, 0.04, d / 2 + 0.16, C.woodDk),
      box(w + 0.42, 0.06, 0.10, 0, 0.04, -d / 2 - 0.16, C.woodDk),
    );
  }

  // Four sturdy timber posts
  const px = w / 2 - 0.12, pz = d / 2 - 0.12;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      S.push(box(0.16, clearH, 0.16, sx * px, clearH / 2, sz * pz, wood));
    }
  }

  // Side beams and overhead shade rafters
  for (const sz of [-1, 1]) {
    S.push(box(w + 0.36, 0.14, 0.14, 0, clearH + 0.07, sz * pz, beamCol));
  }
  const rafters = 4;
  for (let i = 0; i < rafters; i++) {
    const rx = -w / 2 + (w * i) / (rafters - 1);
    S.push(box(0.10, 0.12, d + 0.36, rx, clearH + 0.18, 0, wood));
  }

  // Warm festoon bulbs tucked beneath the overhead frame
  for (let i = 0; i < 3; i++) {
    const bx = -w * 0.34 + w * 0.34 * i;
    const bz = (i % 2 ? 0.32 : -0.32) * d * 0.65;
    N.push(box(0.12, 0.14, 0.12, bx, clearH - 0.07, bz, C.warmBulb));
  }
  glows.push([0, clearH - 0.1, 0, C.warmGlow, 5.4, 0]);

  return pack(S, N, glows, opts);
}

/**
 * Low-poly backyard fence run centred on origin along local X.
 * Styles: 'slat' (painted timber), 'breeze' (coastal stucco + teal/coral cap),
 * 'rail' (low open post-and-rail for open parcels).
 */
export function fenceRun(opts = {}) {
  const len = Math.max(1.2, opts.len || 6);
  const style = opts.style || 'slat';
  const accent = opts.accent || C.teal;
  const S = [];

  if (style === 'breeze') {
    const h = 1.18;
    S.push(
      box(len, h - 0.12, 0.20, 0, (h - 0.12) / 2, 0, C.stucco),
      box(len + 0.08, 0.12, 0.28, 0, h - 0.06, 0, accent),
    );
    const piers = Math.max(2, Math.round(len / 4.6) + 1);
    for (let i = 0; i < piers; i++) {
      const px = -len / 2 + (len * i) / (piers - 1);
      S.push(box(0.30, h + 0.12, 0.32, px, (h + 0.12) / 2, 0, C.cream));
    }
  } else if (style === 'rail') {
    const h = 0.84;
    const posts = Math.max(2, Math.round(len / 3.4) + 1);
    for (let i = 0; i < posts; i++) {
      const px = -len / 2 + (len * i) / (posts - 1);
      S.push(box(0.14, h, 0.14, px, h / 2, 0, C.woodDk));
    }
    S.push(
      box(len, 0.09, 0.08, 0, h - 0.10, 0, C.woodLt),
      box(len, 0.08, 0.07, 0, h * 0.46, 0, C.woodLt),
    );
  } else {
    // Painted coastal timber slat fence (1.24 m tall)
    const h = 1.24;
    const panelCol = opts.color || C.cream;
    const posts = Math.max(2, Math.round(len / 3.8) + 1);
    S.push(
      box(len - 0.06, h - 0.10, 0.08, 0, (h - 0.10) / 2, 0, panelCol),
      box(len, 0.10, 0.13, 0, h - 0.05, 0, C.woodLt),
    );
    for (let i = 0; i < posts; i++) {
      const px = -len / 2 + (len * i) / (posts - 1);
      S.push(box(0.14, h + 0.06, 0.15, px, (h + 0.06) / 2, 0, C.wood));
    }
  }

  return pack(S, [], [], opts);
}

/**
 * Rear service doorway cluster to break up blank stucco rear building walls.
 * Local z = 0 sits flush against the building's rear wall; +Z points outward into the yard.
 * Door leaf 2.20 m, surround 2.40 m, awning underside 2.75 m.
 */
export function rearDoorCluster(opts = {}) {
  const accent = opts.accent || C.teal;
  const variant = opts.variant || 0;
  const S = [];
  const N = [];

  // Concrete stoop, 2.40 m surround, 2.20 m door leaf, brass handle
  S.push(
    box(2.10, 0.12, 1.05, 0, 0.06, 0.52, C.concrete),
    box(1.20, 2.40, 0.08, 0, 0.12 + 1.20, 0.04, C.cream),
    box(1.00, 2.20, 0.10, 0, 0.12 + 1.10, 0.06, C.door),
    box(0.08, 0.12, 0.08, 0.35, 0.12 + 1.04, 0.12, C.brass),
  );

  // Sloped rear canopy awning (underside at y = 2.75 m >= 2.6 m)
  S.push(
    box(2.24, 0.10, 1.12, 0, 2.84, 0.54, accent, 0.14),
    box(2.28, 0.08, 0.08, 0, 2.76, 1.08, C.cream),
  );

  // Warm doorway sconce
  S.push(box(0.22, 0.28, 0.16, -0.78, 2.18, 0.08, C.ink));
  N.push(box(0.16, 0.18, 0.08, -0.78, 2.18, 0.15, C.warmBulb));

  // Side utility details to make the rear wall read as a real working back-of-house
  if (variant % 2 === 0) {
    // AC condenser unit + electrical meter box
    S.push(
      box(1.15, 0.72, 0.56, 1.72, 0.36, 0.34, '#cfd5de'),
      box(0.38, 0.54, 0.14, 1.72, 1.48, 0.08, C.steel),
    );
  } else {
    // Service meter box + pair of tidy waste bins
    S.push(
      box(0.42, 0.56, 0.16, 1.56, 1.52, 0.09, C.steel),
      box(0.56, 0.84, 0.52, 1.48, 0.42, 0.38, C.tealDk),
      box(0.56, 0.84, 0.52, 2.14, 0.42, 0.38, C.coral),
    );
  }

  return pack(S, N, [[-0.78, 2.20, 0.45, C.warmGlow, 4.4, 0]], opts);
}

/**
 * Residential coastal lantern post (3.45 m tall, lantern underside 2.85 m).
 */
export function coastalLanternPost(opts = {}) {
  const poleCol = opts.pole || C.ink;
  const trim = opts.trim || C.teal;
  const S = [
    box(0.42, 0.38, 0.42, 0, 0.19, 0, C.concreteDk),
    cyl(0.07, 0.11, 2.70, 6, 0, 1.68, 0, poleCol),
    box(0.28, 0.10, 0.28, 0, 2.90, 0, trim),
    box(0.46, 0.10, 0.46, 0, 3.36, 0, poleCol),
    box(0.24, 0.10, 0.24, 0, 3.44, 0, trim),
  ];
  const N = [
    box(0.32, 0.36, 0.32, 0, 3.13, 0, C.warmBulb),
  ];
  return pack(S, N, [[0, 3.14, 0, C.warmGlow, 5.4, 0]], opts);
}

/**
 * Low coastal walkway bollard light (0.92 m tall).
 */
export function walkwayBollard(opts = {}) {
  const body = opts.body || C.stucco;
  const cap = opts.cap || C.teal;
  const S = [
    box(0.26, 0.64, 0.26, 0, 0.32, 0, body),
    box(0.32, 0.08, 0.32, 0, 0.88, 0, cap),
    box(0.30, 0.08, 0.30, 0, 0.04, 0, C.concreteDk),
  ];
  const N = [
    box(0.24, 0.20, 0.24, 0, 0.74, 0, C.warmBulb),
  ];
  return pack(S, N, [[0, 0.80, 0, C.warmGlow, 3.8, 0]], opts);
}

/**
 * Coastal timber garden / lookout bench (1.80 m wide, seat top 0.50 m, facing +Z).
 */
export function yardBench(opts = {}) {
  const frame = opts.frame || C.tealDk;
  const slat = opts.slat || C.woodLt;
  const S = [
    box(0.10, 0.48, 0.52, -0.78, 0.24, 0, frame),
    box(0.10, 0.48, 0.52, 0.78, 0.24, 0, frame),
    box(1.80, 0.07, 0.44, 0, 0.465, 0.02, slat),
    box(0.08, 0.46, 0.08, -0.78, 0.68, -0.24, frame, -0.16),
    box(0.08, 0.46, 0.08, 0.78, 0.68, -0.24, frame, -0.16),
    box(1.80, 0.26, 0.06, 0, 0.76, -0.25, slat, -0.16),
  ];
  return pack(S, [], [], opts);
}

/**
 * Coastal backyard timber picnic table (2.0 m x 1.55 m, bench seat top 0.46 m).
 */
export function picnicTable(opts = {}) {
  const wood = opts.wood || C.woodLt;
  const leg = opts.leg || C.woodDk;
  const S = [
    box(2.00, 0.08, 0.84, 0, 0.72, 0, wood),
    box(2.00, 0.06, 0.30, 0, 0.43, 0.62, wood),
    box(2.00, 0.06, 0.30, 0, 0.43, -0.62, wood),
    box(0.10, 0.72, 0.10, -0.72, 0.36, 0.36, leg, 0.38),
    box(0.10, 0.72, 0.10, -0.72, 0.36, -0.36, leg, -0.38),
    box(0.10, 0.72, 0.10, 0.72, 0.36, 0.36, leg, 0.38),
    box(0.10, 0.72, 0.10, 0.72, 0.36, -0.36, leg, -0.38),
  ];
  return pack(S, [], [], opts);
}

/**
 * Lived-in backyard clothesline with pastel coastal towels & shirts.
 */
export function laundryLine(opts = {}) {
  const S = [
    // Two T-poles
    box(0.08, 2.10, 0.08, -1.65, 1.05, 0, C.steelDk),
    box(0.08, 2.10, 0.08, 1.65, 1.05, 0, C.steelDk),
    box(0.08, 0.08, 0.66, -1.65, 2.08, 0, C.steelDk),
    box(0.08, 0.08, 0.66, 1.65, 2.08, 0, C.steelDk),
    // Lines
    box(3.30, 0.03, 0.03, 0, 2.08, -0.22, C.cream),
    box(3.30, 0.03, 0.03, 0, 2.08, 0.22, C.cream),
    // Hanging laundry (beachy pastels)
    box(0.56, 0.74, 0.05, -0.95, 1.69, -0.22, C.coral),
    box(0.48, 0.62, 0.05, -0.18, 1.75, -0.22, C.cream),
    box(0.62, 0.78, 0.05, 0.74, 1.67, 0.22, C.teal),
    box(0.46, 0.56, 0.05, -0.46, 1.78, 0.22, C.lemon),
  ];
  return pack(S, [], [], opts);
}

/**
 * Low coastal masonry planter box (pairs with instanced L.planters foliage).
 */
export function yardPlanter(opts = {}) {
  const w = opts.w || 2.4;
  const d = opts.d || 1.0;
  const trim = opts.trim || C.teal;
  const S = [
    box(w, 0.46, d, 0, 0.23, 0, C.stucco),
    box(w + 0.10, 0.08, d + 0.10, 0, 0.50, 0, trim),
    box(w - 0.18, 0.06, d - 0.18, 0, 0.46, 0, C.soil),
  ];
  return pack(S, [], [], opts);
}

/**
 * Backyard coastal clutter: leaning surfboard pair + crates / cooler, or garden potting bench.
 */
export function utilityCluster(opts = {}) {
  const variant = opts.variant || 0;
  const S = [];
  if (variant % 2 === 0) {
    // Surfboard rack + milk crates + cooler box
    S.push(
      box(1.40, 0.10, 0.52, 0, 0.05, 0, C.woodDk),
      box(0.10, 1.10, 0.10, -0.62, 0.55, -0.18, C.wood),
      box(0.10, 1.10, 0.10, 0.62, 0.55, -0.18, C.wood),
      box(1.40, 0.08, 0.08, 0, 1.04, -0.18, C.wood),
      // Two colourful surfboards resting in the rack
      box(0.46, 1.75, 0.07, -0.26, 0.94, 0.04, C.coral, -0.18),
      box(0.14, 1.70, 0.08, -0.26, 0.94, 0.05, C.cream, -0.18),
      box(0.44, 1.65, 0.07, 0.30, 0.89, 0.04, C.teal, -0.15),
      // Cooler box beside rack
      box(0.64, 0.42, 0.42, 1.08, 0.21, 0.08, C.lemon),
      box(0.68, 0.08, 0.46, 1.08, 0.44, 0.08, C.cream),
    );
  } else {
    // Timber potting bench + terracotta pots + watering can
    S.push(
      box(1.80, 0.08, 0.72, 0, 0.86, 0, C.woodLt),
      box(1.66, 0.06, 0.60, 0, 0.34, 0, C.wood),
      box(0.09, 0.86, 0.09, -0.82, 0.43, -0.28, C.woodDk),
      box(0.09, 0.86, 0.09, 0.82, 0.43, -0.28, C.woodDk),
      box(0.09, 0.86, 0.09, -0.82, 0.43, 0.28, C.woodDk),
      box(0.09, 0.86, 0.09, 0.82, 0.43, 0.28, C.woodDk),
      cyl(0.14, 0.10, 0.24, 6, -0.45, 1.02, 0.05, C.terracotta),
      cyl(0.12, 0.09, 0.20, 6, -0.12, 1.00, -0.06, C.terracotta),
      box(0.32, 0.26, 0.22, 0.45, 1.03, 0.02, C.teal),
    );
  }
  return pack(S, [], [], opts);
}

/**
 * Coastal seawall lookout deck (5.8 m x 2.9 m).
 * Local -Z faces the bay/seawall; +Z faces back toward town.
 * Includes timber deck, two benches facing the bay, coin spyglass viewer and warm corner lantern.
 */
export function seawallLookout(opts = {}) {
  const accent = opts.accent || C.teal;
  const S = [];
  const N = [];
  const glows = [];

  // Raised timber deck platform (flush 0.08 m step)
  S.push(
    box(5.80, 0.08, 2.80, 0, 0.04, 0, C.woodLt),
    box(5.90, 0.09, 0.14, 0, 0.045, -1.36, accent),
    box(5.90, 0.09, 0.14, 0, 0.045, 1.36, C.woodDk),
  );

  // Two coastal benches facing the water (-Z)
  for (const bx of [-1.45, 1.45]) {
    const b = yardBench({ x: bx, y: 0.08, z: 0.45, yaw: PI, frame: C.ink, slat: C.cream });
    S.push(b.solid);
  }

  // Coin binocular / bay spyglass viewer near the front edge
  S.push(
    cyl(0.08, 0.12, 1.34, 6, 0, 0.08 + 0.67, -0.82, C.steelDk),
    box(0.24, 0.14, 0.34, 0, 0.08 + 1.40, -0.86, C.steel),
    cyl(0.055, 0.055, 0.36, 6, -0.07, 0.08 + 1.42, -0.94, C.ink, PI / 2),
    cyl(0.055, 0.055, 0.36, 6, 0.07, 0.08 + 1.42, -0.94, C.ink, PI / 2),
  );

  // Corner warm coastal lantern post (x = -2.55, z = -0.95)
  const lp = coastalLanternPost({ x: -2.55, y: 0.08, z: -0.95, trim: accent });
  S.push(lp.solid);
  N.push(lp.neon);
  glows.push(...lp.glows);

  return pack(S, N, glows, opts);
}

/**
 * Stepping-stone seawall landing at the north end of a side street (strictly north of z = -140.8).
 * Leaves the ground shader exposed between pavers so the warm L.lampMap pools shine through at night.
 */
export function sideStreetLanding(opts = {}) {
  const accent = opts.accent || C.teal;
  const S = [
    // Crisp entrance & seawall threshold kerbs
    box(9.8, 0.04, 0.28, 0, 0.02, 3.55, accent),
    box(9.8, 0.04, 0.28, 0, 0.02, -3.95, accent),
  ];
  // Twin stepping-stone paths guiding walkers around the central chevron board to the seawall
  for (const sx of [-2.9, 2.9]) {
    for (const sz of [2.2, 0.0, -2.2]) {
      S.push(box(1.65, 0.036, 0.90, sx, 0.018, sz, C.cream));
    }
  }
  // Corner planter boxes flanking the entry (local x = +-5.85, z = +2.8 -> world z = -142.0)
  for (const sx of [-1, 1]) {
    const p = yardPlanter({ x: sx * 5.85, z: 2.8, w: 1.7, d: 1.1, trim: accent });
    S.push(p.solid);
  }

  return pack(S, [], [], opts);
}

/**
 * Flush coastal walkway / service lane kerb framing along one block (no collider, driveable).
 * Keeps the ground plane open between kerbs so L.lampMap night pools, headlights and rain puddles
 * render directly on the service lane surface.
 */
export function serviceLaneStrip(opts = {}) {
  const len = opts.len || 78;
  const S = [
    // Crisp teal north kerb and warm stone south kerb framing the 4.5 m coastal lane
    box(len, 0.04, 0.24, 0, 0.02, -2.36, C.teal),
    box(len, 0.034, 0.10, 0, 0.017, -2.18, C.cream),
    box(len, 0.04, 0.24, 0, 0.02, 2.36, C.stuccoDk),
  ];
  // Periodic thin terrazzo cross-bands so the lane reads cleanly in daylight without masking night pools
  const step = 14;
  for (let x = -len / 2 + step / 2; x < len / 2 - 2; x += step) {
    S.push(box(0.38, 0.024, 4.32, x, 0.012, 0, C.paving));
  }
  return pack(S, [], [], opts);
}
