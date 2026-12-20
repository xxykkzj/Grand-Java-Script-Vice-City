/**
 * Old Town Back Row — Procedural Neighbourhood Models (T-019a)
 *
 * Catalogue of 8 original back-row building types and 5 open-lot types in the
 * house low-poly vertex-colour style (`box`, `cyl`, `shaped`, `merge`).
 *
 * Local frame:
 * - Origin (0, 0, 0) is the lot centre at ground level (y = 0).
 * - +Z faces Back Avenue (ROADS.back2); lot spans x in [-w/2, w/2], z in [-d/2, d/2].
 * - Same seed + parameters always produces identical geometry.
 * - Pure #ffffff is avoided for repaint-neutral surfaces; warm creams (#fbf7f0) are used.
 * - Every solid part and collider stays strictly within [-w/2, w/2] x [-d/2, d/2].
 * - Every door keeps a collider-free apron in front (+z) for venue beacons & doorCheck().
 * - Every building has a main flat roof collider with h === roofY (centre clear for hatch).
 */

import { box, cyl, merge, rng, clamp, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

export const TYPES = [
  // 8 original back-row building types
  { id: 'motel',      label: 'Palm Court Motel',         open: false, w: [20, 28], d: [24, 44], floors: [2, 2], venue: null },
  { id: 'shops',      label: 'Marigold Plaza',           open: false, w: [20, 28], d: [24, 44], floors: [1, 1], venue: 'shop' },
  { id: 'hall',       label: 'Orchid Mission Hall',      open: false, w: [16, 28], d: [20, 44], floors: [2, 2], venue: null },
  { id: 'apartments', label: 'Coral Palm Courts',        open: false, w: [18, 28], d: [24, 44], floors: [2, 4], venue: null },
  { id: 'rink',       label: 'Roller Lagoon',            open: false, w: [20, 28], d: [24, 44], floors: [2, 3], venue: 'arcade' },
  { id: 'diner',      label: 'Spin Cycle Diner',         open: false, w: [16, 28], d: [20, 44], floors: [1, 2], venue: 'eat' },
  { id: 'wash',       label: 'Bubble Bay Wash',          open: false, w: [16, 28], d: [20, 44], floors: [1, 1], venue: 'wash' },
  { id: 'bodega',     label: 'Sunburst Bodega & Fuel',   open: false, w: [16, 28], d: [20, 44], floors: [1, 2], venue: null },
  // 5 original open-lot types
  { id: 'court',      label: 'Back Bay Court',           open: true,  w: [16, 28], d: [16, 44], floors: [0, 0], venue: null },
  { id: 'garden',     label: 'Hibiscus Community Garden',open: true,  w: [16, 28], d: [16, 44], floors: [0, 0], venue: null },
  { id: 'park',       label: 'Flamingo Pocket Park',     open: true,  w: [16, 28], d: [16, 44], floors: [0, 0], venue: null },
  { id: 'parking',    label: 'Back Bay Lot',             open: true,  w: [16, 28], d: [16, 44], floors: [0, 0], venue: null },
  { id: 'vacant',     label: 'Sunset Billboard Lot',     open: true,  w: [16, 28], d: [16, 44], floors: [0, 0], venue: null },
];

const TYPE_MAP = new Map(TYPES.map((t) => [t.id, t]));

// ---------------------------------------------------------------------------
// Shared palette (80s coastal pastels, stucco, asphalt, foliage, neon)
// ---------------------------------------------------------------------------
const C = {
  cream:     '#fbf7f0',
  stucco:    '#f3eadc',
  stuccoDk:  '#dfd3c0',
  concrete:  '#cfc8be',
  concreteDk:'#a7a198',
  asphalt:   '#323240',
  asphaltLt: '#464556',
  line:      '#f4efe4',
  yellow:    '#ffd25a',
  ink:       '#1f1933',
  door:      '#2b2440',
  glass:     '#244c66',
  glassDk:   '#1a354a',
  steel:     '#b5bcc8',
  steelDk:   '#4d5064',
  chrome:    '#d8dfe8',
  terracotta:'#d16c4d',
  clayDk:    '#a84f36',
  wood:      '#8f5e3c',
  woodDk:    '#5c3b24',
  woodLt:    '#b6845a',
  pool:      '#23cfd6',
  poolDeep:  '#17a8b5',
  lawn:      '#5db569',
  lawnDk:    '#489454',
  leafA:     '#2f8f5c',
  leafB:     '#47ad74',
  leafC:     '#68c279',
  soil:      '#4a3528',
  sand:      '#e8cf9a',
  dirt:      '#bfa780',
  coral:     '#ff7066',
  teal:      '#1ec7be',
  pink:      '#ff59b8',
  cyan:      '#18f0ff',
  amber:     '#ffe082',
  warmGlow:  '#ffd792',
  warmWin:   '#ffcb6b',
  red:       '#e84545',
};

// ---------------------------------------------------------------------------
// Shared low-poly helpers
// ---------------------------------------------------------------------------
function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function makeCtx(id, opts = {}) {
  const meta = TYPE_MAP.get(id);
  if (!meta) throw new Error(`Unknown back-row type: ${id}`);
  const w = Number.isFinite(opts.w) ? opts.w : (meta.w[0] + meta.w[1]) * 0.5;
  const d = Number.isFinite(opts.d) ? opts.d : (meta.d[0] + meta.d[1]) * 0.5;
  const fDef = meta.floors[0];
  const floors = meta.open ? 0 : clamp(Math.round(opts.floors ?? fDef), meta.floors[0], meta.floors[1]);
  const seed = ((opts.seed ?? 1) >>> 0) ^ hashStr(id);
  const rand = rng(seed);
  const color = opts.color || C.stucco;
  // Avoid pure #ffffff in solid meshes (takes no tint; warm cream harmonises better)
  const rawAccent = opts.accent || C.teal;
  const accent = rawAccent.toLowerCase() === '#ffffff' ? C.teal : rawAccent;
  const neon = opts.neon || C.pink;
  const solid = [];
  const neonParts = [];
  const colliders = [];
  const doors = [];
  const glows = [];
  const hw = w * 0.5;
  const hd = d * 0.5;

  const col = (x0, x1, z0, z1, h) => {
    const cx0 = clamp(Math.min(x0, x1), -hw, hw);
    const cx1 = clamp(Math.max(x0, x1), -hw, hw);
    const cz0 = clamp(Math.min(z0, z1), -hd, hd);
    const cz1 = clamp(Math.max(z0, z1), -hd, hd);
    if (cx1 - cx0 > 0.05 && cz1 - cz0 > 0.05 && h > 0.05) {
      colliders.push({ x0: cx0, x1: cx1, z0: cz0, z1: cz1, h });
    }
  };
  const colBox = (cx, cz, bw, bd, h) => col(cx - bw * 0.5, cx + bw * 0.5, cz - bd * 0.5, cz + bd * 0.5, h);

  return { meta, w, d, hw, hd, floors, rand, color, accent, neon, solid, neonParts, colliders, doors, glows, col, colBox };
}

function finalize(ctx, roofY) {
  const ry = Math.round(roofY * 100) / 100;
  return {
    solid: merge(ctx.solid),
    neon: ctx.neonParts.length ? merge(ctx.neonParts) : null,
    colliders: ctx.colliders,
    doors: ctx.doors,
    glows: ctx.glows,
    roofY: ry,
  };
}

// Angled neon tube in the XY plane (at constant z)
function neonSegXY(parts, x0, y0, x1, y1, z, hex, t = 0.12) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 0.01) return;
  parts.push(box(len + t * 0.7, t, t, (x0 + x1) * 0.5, (y0 + y1) * 0.5, z, hex, 0, 0, Math.atan2(dy, dx)));
}

// Tapered hipped / pyramidal prism resting at yBot (top scaled by kTop > 0.04 for clean normals)
function hipCap(parts, w, h, d, x, yBot, z, hex, kx = 0.16, kz = 0.16) {
  parts.push(shaped(w, h, d, x, yBot + h * 0.5, z, hex, (lx, ly, lz) => [
    ly > 0 ? lx * kx : lx,
    ly,
    ly > 0 ? lz * kz : lz,
  ]));
}

// Sloped shed / sawtooth wedge resting at yBot (higher on highSideZ = +1 or -1)
function shedWedge(parts, w, h, d, x, yBot, z, hex, highSideZ = 1) {
  parts.push(shaped(w, h, d, x, yBot + h * 0.5, z, hex, (lx, ly, lz) => {
    const isLow = (highSideZ > 0 && lz < 0) || (highSideZ < 0 && lz > 0);
    return [lx, ly > 0 && isLow ? -h * 0.45 : ly, lz];
  }));
}

// Striped angled shopfront awning facing +z
function stripedAwning(parts, w, depth, x, yTop, zWall, colA, colB, stripes = 5) {
  const sw = w / stripes;
  const tilt = 0.32;
  const zc = zWall + depth * 0.48;
  const yc = yTop - Math.sin(tilt) * depth * 0.45;
  for (let i = 0; i < stripes; i++) {
    const sx = x - w * 0.5 + sw * (i + 0.5);
    parts.push(box(sw + 0.01, 0.12, depth, sx, yc, zc, i % 2 === 0 ? colA : colB, tilt));
  }
  // Scallop/valance drop edge at the front
  parts.push(box(w, 0.24, 0.08, x, yc - Math.sin(tilt) * depth * 0.48 - 0.1, zWall + depth * 0.94, colA));
}

// Row of glazed windows on a +z / -z / ±x wall with optional glowing interior panes
function windowBandZ(ctx, x0, x1, y, z, dirZ, winW, winH, count, litProb = 0.40) {
  const span = x1 - x0;
  if (count < 1 || span < 1.2) return;
  const step = span / count;
  const w = Math.min(winW, step - 0.45);
  if (w < 0.45) return;
  for (let i = 0; i < count; i++) {
    const wx = x0 + step * (i + 0.5);
    const lit = ctx.rand() < litProb;
    // Frame (one clean surround box; sill on ground/accent windows only)
    ctx.solid.push(box(w + 0.22, winH + 0.18, 0.14, wx, y, z + dirZ * 0.04, C.cream));
    if (lit) {
      ctx.neonParts.push(box(w, winH, 0.06, wx, y, z + dirZ * 0.09, C.warmWin));
    } else {
      ctx.solid.push(box(w, winH, 0.06, wx, y, z + dirZ * 0.09, C.glass));
    }
  }
}

function windowBandX(ctx, z0, z1, y, x, dirX, winW, winH, count, litProb = 0.35) {
  const span = z1 - z0;
  if (count < 1 || span < 1.2) return;
  const step = span / count;
  const w = Math.min(winW, step - 0.45);
  if (w < 0.45) return;
  for (let i = 0; i < count; i++) {
    const wz = z0 + step * (i + 0.5);
    const lit = ctx.rand() < litProb;
    ctx.solid.push(box(0.12, winH + 0.16, w + 0.18, x + dirX * 0.04, y, wz, C.cream));
    if (lit) {
      ctx.neonParts.push(box(0.06, winH, w, x + dirX * 0.09, y, wz, C.warmWin));
    } else {
      ctx.solid.push(box(0.06, winH, w, x + dirX * 0.09, y, wz, C.glass));
    }
  }
}

// Rooftop AC condenser unit (36 tris)
function addAcUnit(parts, x, yBase, z) {
  parts.push(
    box(1.6, 0.85, 1.15, x, yBase + 0.425, z, C.steel),
    cyl(0.38, 0.38, 0.08, 6, x - 0.32, yBase + 0.88, z, C.steelDk),
    box(0.55, 0.52, 0.08, x + 0.38, yBase + 0.45, z + 0.58, C.steelDk),
  );
}

// Rooftop cedar water tank on 4 timber stilts (~108 tris)
function addWaterTank(parts, x, yBase, z) {
  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-0.62, 0.62]) {
      parts.push(box(0.14, 1.4, 0.14, x + sx, yBase + 0.7, z + sz, C.woodDk));
    }
  }
  parts.push(
    box(1.6, 0.14, 1.6, x, yBase + 1.42, z, C.woodDk),
    cyl(1.05, 1.08, 1.85, 8, x, yBase + 2.42, z, C.wood),
    cyl(1.10, 1.10, 0.12, 8, x, yBase + 2.05, z, C.steelDk),
    cyl(1.10, 1.10, 0.12, 8, x, yBase + 2.80, z, C.steelDk),
    cyl(0.08, 1.22, 0.72, 8, x, yBase + 3.70, z, C.woodDk),
  );
}

// Stylised low-poly tropical palm (~84 tris)
function addPalm(parts, x, yBase, z, h, leanX = 0.25, leanZ = 0.15) {
  const h1 = h * 0.52, h2 = h * 0.48;
  const rx1 = leanZ * 0.14, rz1 = -leanX * 0.14;
  parts.push(
    cyl(0.16, 0.24, h1, 6, x + leanX * 0.25, yBase + h1 * 0.5, z + leanZ * 0.25, C.wood, rx1, rz1),
    cyl(0.12, 0.16, h2, 6, x + leanX * 0.75, yBase + h1 + h2 * 0.48, z + leanZ * 0.75, C.woodLt, rx1 * 1.3, rz1 * 1.3),
  );
  const tx = x + leanX, ty = yBase + h, tz = z + leanZ;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2 + 0.3;
    const fx = Math.cos(a) * 1.05, fz = Math.sin(a) * 1.05;
    parts.push(shaped(2.0, 0.14, 0.55, tx + fx, ty - 0.1, tz + fz, i % 2 ? C.leafA : C.leafB, (lx, ly, lz) => {
      // Rotate frond around Y and droop its outer tip
      const ca = Math.cos(a), sa = Math.sin(a);
      const droop = lx > 0 ? -0.45 : 0.18;
      const wScale = lx > 0 ? 0.32 : 0.75;
      const rx = lx * ca - lz * wScale * sa;
      const rz = lx * sa + lz * wScale * ca;
      return [rx, ly + droop, rz];
    }));
  }
}

// Stylised low-poly shade tree (~60 tris)
function addShadeTree(parts, x, yBase, z, h, r) {
  const trunkH = h * 0.48;
  parts.push(cyl(0.16, 0.26, trunkH, 6, x, yBase + trunkH * 0.5, z, C.woodDk));
  const cy = yBase + trunkH;
  hipCap(parts, r * 2.0, h * 0.34, r * 2.0, x, cy - 0.2, z, C.leafA, 0.72, 0.72);
  hipCap(parts, r * 1.55, h * 0.30, r * 1.55, x + r * 0.12, cy + h * 0.22, z - r * 0.08, C.leafB, 0.55, 0.55);
  hipCap(parts, r * 0.95, h * 0.20, r * 0.95, x - r * 0.08, cy + h * 0.46, z + r * 0.08, C.leafC, 0.28, 0.28);
}

// Chunky low-poly shrub cluster (24 tris)
function addShrub(parts, x, yBase, z, r, hex = C.leafA, bloomHex = null) {
  hipCap(parts, r * 1.8, r * 1.15, r * 1.8, x, yBase, z, hex, 0.65, 0.65);
  if (bloomHex) parts.push(box(r * 0.55, r * 0.4, r * 0.55, x + r * 0.18, yBase + r * 1.05, z, bloomHex, 0.2, 0.4));
}

// Low-poly chain-link fence run along X or Z (clean rails + spaced posts + subtle wire bars)
function addFenceX(parts, x0, x1, z, h, postHex = C.steelDk, meshHex = '#8894a4') {
  const len = x1 - x0;
  if (len < 0.4) return;
  const cx = (x0 + x1) * 0.5;
  const posts = Math.max(2, Math.round(len / 4.2) + 1);
  for (let i = 0; i < posts; i++) {
    const px = x0 + (len * i) / (posts - 1);
    parts.push(box(0.11, h, 0.11, px, h * 0.5, z, postHex));
  }
  parts.push(
    box(len, 0.08, 0.08, cx, h - 0.06, z, postHex),
    box(len, 0.07, 0.07, cx, h * 0.5, z, meshHex),
    box(len, 0.10, 0.10, cx, 0.12, z, postHex),
  );
  // Thin vertical pickets between posts so it reads as transparent chain-link mesh
  const bays = posts - 1;
  for (let i = 0; i < bays; i++) {
    const bx = x0 + (len * (i + 0.5)) / bays;
    parts.push(box(0.05, h - 0.2, 0.05, bx, h * 0.5, z, meshHex));
  }
}

function addFenceZ(parts, z0, z1, x, h, postHex = C.steelDk, meshHex = '#8894a4') {
  const len = z1 - z0;
  if (len < 0.4) return;
  const cz = (z0 + z1) * 0.5;
  const posts = Math.max(2, Math.round(len / 4.2) + 1);
  for (let i = 0; i < posts; i++) {
    const pz = z0 + (len * i) / (posts - 1);
    parts.push(box(0.11, h, 0.11, x, h * 0.5, pz, postHex));
  }
  parts.push(
    box(0.08, 0.08, len, x, h - 0.06, cz, postHex),
    box(0.07, 0.07, len, x, h * 0.5, cz, meshHex),
    box(0.10, 0.10, len, x, 0.12, cz, postHex),
  );
  const bays = posts - 1;
  for (let i = 0; i < bays; i++) {
    const bz = z0 + (len * (i + 0.5)) / bays;
    parts.push(box(0.05, h - 0.2, 0.05, x, h * 0.5, bz, meshHex));
  }
}

// ===========================================================================
// 1. MOTEL — Palm Court Motel (2-storey U-shaped motor court + pool + pylon)
// ===========================================================================
function buildMotel(ctx) {
  const { w, d, hw, hd, color, accent, neon, rand, solid, neonParts, glows, doors, col, colBox } = ctx;
  const roofY = 6.8;
  const wingW = clamp(w * 0.27, 5.2, 7.2);
  const rearD = clamp(d * 0.25, 5.6, 8.8);
  const sideFrontZ = hd - 3.6;
  const wingLen = sideFrontZ - (-hd + rearD);
  const officeSide = rand() < 0.5 ? 1 : -1; // which front wing holds check-in office + roadside sign
  const courtY = 0.06, walkY = 3.3, walkT = 0.22;

  // Paved courtyard deck & driveway apron (flush above y = 0, no z-fight)
  solid.push(
    box(w - 0.2, courtY, d - 0.2, 0, courtY / 2, 0, C.stucco),
    box(w - wingW * 2 - 0.4, 0.08, 3.8, 0, 0.04, hd - 1.9, C.asphalt),
  );

  // Rear 2-storey wing (main walkable roof collider at h === roofY)
  const rearCz = -hd + rearD * 0.5;
  solid.push(
    box(w - 0.2, roofY, rearD, 0, roofY * 0.5, rearCz, color),
    box(w, 0.55, rearD + 0.2, 0, roofY + 0.275, rearCz, accent), // parapet cap
    box(w - 1.1, 0.08, rearD - 0.9, 0, roofY + 0.54, rearCz, C.concreteDk), // gravel roof deck
    box(w - 0.1, 0.45, rearD + 0.1, 0, 0.225, rearCz, C.stuccoDk), // plinth
  );
  col(-hw + 0.1, hw - 0.1, -hd, -hd + rearD, roofY);

  // Left & right 2-storey guest wings framing the courtyard
  for (const s of [-1, 1]) {
    const wx = s * (hw - wingW * 0.5 - 0.1);
    const wz = -hd + rearD + wingLen * 0.5;
    solid.push(
      box(wingW, roofY, wingLen, wx, roofY * 0.5, wz, color),
      box(wingW + 0.16, 0.55, wingLen + 0.16, wx, roofY + 0.275, wz, accent),
      box(wingW - 0.9, 0.08, wingLen - 0.9, wx, roofY + 0.54, wz, C.concreteDk),
      box(wingW + 0.1, 0.45, wingLen + 0.1, wx, 0.225, wz, C.stuccoDk),
    );
    colBox(wx, wz, wingW, wingLen, roofY);

    // 2nd-floor cantilevered courtyard balcony walkway + railing + support columns
    const walkW = 1.35;
    const walkX = wx - s * (wingW * 0.5 + walkW * 0.5);
    const railX = wx - s * (wingW * 0.5 + walkW - 0.08);
    solid.push(
      box(walkW, walkT, wingLen + 0.2, walkX, walkY, wz, C.cream),
      box(0.10, 0.92, wingLen + 0.2, railX, 3.86, wz, accent),
      box(0.14, 0.12, wingLen + 0.2, railX, 4.35, wz, C.cream),
    );
    const postN = Math.max(3, Math.round(wingLen / 4.2));
    for (let i = 0; i < postN; i++) {
      const pz = -hd + rearD + 0.5 + ((wingLen - 1.0) * i) / (postN - 1);
      solid.push(box(0.18, 3.25, 0.18, railX, 1.625, pz, C.cream));
    }

    // Guest room doors & windows facing the courtyard on both storeys
    const innerX = wx - s * (wingW * 0.5);
    const rooms = Math.max(2, Math.floor(wingLen / 4.4));
    const rStep = wingLen / rooms;
    for (const [f, threshold] of [courtY, walkY + walkT / 2].entries()) {
      const fy = f * 3.35;
      for (let i = 0; i < rooms; i++) {
        const rz = -hd + rearD + rStep * (i + 0.5);
        solid.push(
          box(0.08, 2.4, 1.13, innerX - s * 0.04, threshold + 1.2, rz - 0.65, C.cream),
          box(0.12, 2.2, 0.95, innerX - s * 0.04, threshold + 1.1, rz - 0.65, C.door),
        );
        const lit = rand() < 0.48;
        solid.push(box(0.12, 1.35, 1.35, innerX - s * 0.04, fy + 1.55, rz + 0.72, C.cream));
        if (lit) neonParts.push(box(0.06, 1.15, 1.15, innerX - s * 0.09, fy + 1.55, rz + 0.72, C.warmWin));
        else solid.push(box(0.06, 1.15, 1.15, innerX - s * 0.09, fy + 1.55, rz + 0.72, C.glass));
      }
    }

    // Street-facing end windows on each wing
    windowBandZ(ctx, wx - wingW * 0.38, wx + wingW * 0.38, 4.95, sideFrontZ, 1, 1.7, 1.45, 2, 0.5);
    // Neon roofline tube along the front wing edge
    neonParts.push(box(wingW + 0.2, 0.14, 0.14, wx, roofY + 0.62, sideFrontZ + 0.06, neon));
  }

  // Rear courtyard 2nd-floor connecting balcony + central stair flight
  const courtW = w - wingW * 2 - 0.2;
  const rearWalkZ = -hd + rearD + 0.72;
  solid.push(
    box(courtW + 0.4, walkT, 1.44, 0, walkY, rearWalkZ, C.cream),
    box(courtW + 0.4, 0.92, 0.10, 0, 3.86, rearWalkZ + 0.66, accent),
    box(courtW + 0.4, 0.12, 0.14, 0, 4.35, rearWalkZ + 0.66, C.cream),
  );
  windowBandZ(ctx, -courtW * 0.42, courtW * 0.42, 4.95, -hd + rearD, 1, 1.6, 1.4, Math.max(2, Math.floor(courtW / 3.4)), 0.5);
  // Exterior metal stair flight tucked on the non-office side
  const stX = -officeSide * (courtW * 0.5 - 2.0);
  solid.push(
    box(1.15, 0.22, 4.2, stX, 1.72, rearWalkZ + 2.3, C.steelDk, -0.68),
    box(0.08, 0.85, 4.2, stX + officeSide * 0.55, 2.22, rearWalkZ + 2.3, accent, -0.68),
  );

  // Courtyard turquoise swimming pool + white coping + lounge chairs
  const poolW = clamp(courtW - 4.4, 4.2, 8.2);
  const poolD = clamp(wingLen - 7.0, 5.5, 13.0);
  const poolZ = -hd + rearD + wingLen * 0.5 + 1.2;
  solid.push(
    box(poolW + 1.0, 0.16, poolD + 1.0, 0, 0.10, poolZ, C.cream),
    box(poolW, 0.18, poolD, 0, 0.11, poolZ, C.pool),
    box(poolW - 0.8, 0.19, poolD - 0.8, 0, 0.115, poolZ, C.poolDeep),
  );
  // Pool ladder + 2 poolside sun loungers
  solid.push(
    box(0.08, 0.85, 0.08, poolW * 0.5 - 0.1, 0.48, poolZ + poolD * 0.35, C.chrome),
    box(0.08, 0.85, 0.08, poolW * 0.5 - 0.1, 0.48, poolZ + poolD * 0.35 - 0.55, C.chrome),
  );
  for (const lz of [poolZ - 1.6, poolZ + 1.6]) {
    const lx = -officeSide * (poolW * 0.5 + 1.15);
    if (Math.abs(lx) < courtW * 0.5 - 1.5) {
      solid.push(
        box(0.75, 0.14, 1.85, lx, 0.26, lz, C.cream),
        box(0.72, 0.10, 0.65, lx, 0.48, lz - 0.65, accent, 0.62),
      );
    }
  }
  // Poolside palm tree at front corner of courtyard
  const palmX = -officeSide * (courtW * 0.5 - 1.7);
  solid.push(box(1.5, 0.32, 1.5, palmX, 0.18, sideFrontZ - 1.1, C.stuccoDk));
  addPalm(solid, palmX, 0.32, sideFrontZ - 1.1, 4.8, officeSide * 0.4, 0.25);

  // Front check-in office kiosk with angled mid-century butterfly canopy
  const offX = officeSide * (hw - wingW * 0.5 - 0.1);
  const doorZ = sideFrontZ;
  solid.push(
    box(wingW + 0.4, 0.22, 2.3, offX, 3.18, doorZ + 1.05, accent, -0.14),
    box(0.18, 3.1, 0.18, offX + officeSide * (wingW * 0.45), 1.55, doorZ + 1.95, C.chrome),
    box(1.6, 2.3, 0.14, offX, 1.15, doorZ + 0.05, C.door),
    box(1.3, 1.4, 0.12, offX - officeSide * 1.65, 1.45, doorZ + 0.05, C.glass),
  );
  neonParts.push(box(wingW + 0.35, 0.12, 0.12, offX, 3.06, doorZ + 2.22, neon));
  glows.push([offX, 3.05, doorZ + 2.35, neon, 7]);
  doors.push({ x: offX, z: doorZ, yaw: 0, kind: 'door' });

  // Tall roadside motel pylon sign at the front outer corner (opposite office driveway)
  const signX = -officeSide * (hw - 1.65);
  const signZ = hd - 1.4;
  solid.push(
    box(0.9, 1.1, 0.9, signX, 0.55, signZ, C.stuccoDk),
    cyl(0.18, 0.22, 8.2, 6, signX, 4.6, signZ, C.steelDk),
    box(3.1, 2.3, 0.36, signX, 7.6, signZ, C.ink),
    box(2.1, 0.72, 0.26, signX, 5.7, signZ, C.ink),
    // Googie diamond crest on top
    box(0.9, 0.9, 0.22, signX, 9.3, signZ, accent, 0, 0, PI * 0.25),
  );
  neonParts.push(
    box(3.2, 0.12, 0.12, signX, 8.78, signZ + 0.2, neon),
    box(3.2, 0.12, 0.12, signX, 6.42, signZ + 0.2, neon),
    box(2.4, 0.24, 0.10, signX, 7.85, signZ + 0.22, C.amber),
    box(1.9, 0.20, 0.10, signX, 7.25, signZ + 0.22, C.cyan),
    box(1.5, 0.22, 0.10, signX, 5.70, signZ + 0.18, C.coral),
    box(0.55, 0.55, 0.14, signX, 9.3, signZ + 0.16, C.amber, 0, 0, PI * 0.25),
  );
  glows.push([signX, 7.6, signZ + 0.6, neon, 11]);
  glows.push([0, 0.9, poolZ, C.cyan, 8]);
  colBox(signX, signZ, 1.0, 1.0, 9.5);

  // Rooftop stair bulkhead & AC units (placed off rear roof centre to keep hatch clear)
  solid.push(
    box(2.8, 2.3, 2.8, -officeSide * (hw - wingW * 0.5 - 0.1), roofY + 1.15, -hd + rearD + 2.4, color),
    box(3.0, 0.24, 3.0, -officeSide * (hw - wingW * 0.5 - 0.1), roofY + 2.38, -hd + rearD + 2.4, accent),
  );
  addAcUnit(solid, hw - 3.6, roofY, rearCz);
  addAcUnit(solid, -hw + 3.6, roofY, rearCz);

  return finalize(ctx, roofY);
}

// ===========================================================================
// 2. SHOPS — Marigold Plaza (3-shopfront strip mall + front car park)
// ===========================================================================
function buildShops(ctx) {
  const { w, d, hw, hd, color, accent, neon, rand, solid, neonParts, glows, doors, col, colBox } = ctx;
  const roofY = 4.8;
  const bldgD = clamp(d * 0.48, 10.0, 17.5);
  const walkD = 2.4;
  const bldgZ0 = -hd;
  const bldgZ1 = bldgZ0 + bldgD; // shopfront wall Z
  const bldgCz = (bldgZ0 + bldgZ1) * 0.5;
  const parkZ0 = bldgZ1 + walkD;
  const parkD = hd - parkZ0;

  // Front parking asphalt apron + raised sidewalk promenade
  solid.push(
    box(w - 0.1, 0.05, d - 0.1, 0, 0.025, 0, C.asphalt),
    box(w - 0.2, 0.14, walkD + 0.4, 0, 0.07, bldgZ1 + walkD * 0.5, C.concrete),
  );

  // Main retail building mass (flat walkable roof collider at h === roofY)
  const bw = w - 0.4;
  solid.push(
    box(bw, roofY, bldgD, 0, roofY * 0.5, bldgCz, color),
    box(bw + 0.2, 0.65, bldgD + 0.2, 0, roofY + 0.325, bldgCz, C.cream), // crisp parapet
    // Stepped Art-Deco central marquee pediment (breaks up low roofline)
    box(bw * 0.44, 1.9, 1.4, 0, roofY + 1.25, bldgZ1 - 0.7, accent),
    box(bw * 0.30, 0.75, 1.5, 0, roofY + 2.45, bldgZ1 - 0.7, C.cream),
    // Flanking shorter wing parapets
    box(bw * 0.24, 0.75, 0.7, -bw * 0.36, roofY + 0.9, bldgZ1 - 0.35, accent),
    box(bw * 0.24, 0.75, 0.7,  bw * 0.36, roofY + 0.9, bldgZ1 - 0.35, accent),
  );
  col(-bw * 0.5, bw * 0.5, bldgZ0, bldgZ1, roofY);

  // Continuous colonnade canopy along the front walkway (pillars between bays, NEVER in front of doors)
  const canZ = bldgZ1 + walkD * 0.5;
  solid.push(
    box(bw + 0.2, 0.32, walkD, 0, 3.65, canZ, accent),
    box(bw + 0.28, 0.14, 0.18, 0, 3.85, bldgZ1 + walkD, C.cream),
  );
  neonParts.push(
    box(bw + 0.26, 0.12, 0.12, 0, 3.55, bldgZ1 + walkD + 0.05, neon),
    // Pediment glowing deco stripes
    box(bw * 0.40, 0.14, 0.12, 0, roofY + 1.95, bldgZ1 + 0.06, neon),
    box(bw * 0.24, 0.12, 0.12, 0, roofY + 2.60, bldgZ1 + 0.10, C.amber),
  );
  glows.push([0, roofY + 1.9, bldgZ1 + 0.5, neon, 10]);

  // 4 colonnade pillars at bay dividers (x = -bw/2 + 0.4, -bw/6, +bw/6, +bw/2 - 0.4)
  const bayW = bw / 3;
  const pillarXs = [-bw * 0.5 + 0.35, -bayW * 0.5, bayW * 0.5, bw * 0.5 - 0.35];
  for (const px of pillarXs) {
    solid.push(
      box(0.38, 3.55, 0.38, px, 1.775, bldgZ1 + walkD - 0.28, C.cream),
      box(0.52, 0.45, 0.52, px, 0.225, bldgZ1 + walkD - 0.28, C.stuccoDk),
    );
    colBox(px, bldgZ1 + walkD - 0.28, 0.48, 0.48, 3.6);
  }

  // Three distinct shopfronts with varied awnings, wide windows, sign boards, and doors
  const shopPal = [
    [C.coral, C.cream, C.cyan],
    [accent, C.cream, neon],
    [C.teal, C.cream, C.amber],
  ];
  for (let i = 0; i < 3; i++) {
    const bx = (i - 1) * bayW;
    const [ca, cb, cn] = shopPal[i];
    const sw = bayW - 0.7;
    // Shopfront kick wall, big glazed window, recessed door
    const doorOff = i === 1 ? 0 : (i === 0 ? 1.1 : -1.1);
    const dx = bx + doorOff;
    const winX = i === 1 ? bx + sw * 0.28 : bx - Math.sign(doorOff) * 1.1;
    const winW = i === 1 ? sw * 0.34 : sw - 2.1;
    solid.push(
      box(sw, 0.48, 0.16, bx, 0.24, bldgZ1 + 0.08, ca),
      box(1.35, 2.35, 0.14, dx, 1.175, bldgZ1 + 0.06, C.door),
      box(1.45, 0.12, 0.18, dx, 2.40, bldgZ1 + 0.08, C.chrome),
      box(winW, 1.95, 0.12, winX, 1.52, bldgZ1 + 0.06, C.glass),
    );
    if (i === 1) {
      // Symmetrical twin display windows flanking the central venue door
      solid.push(box(winW, 1.95, 0.12, bx - sw * 0.28, 1.52, bldgZ1 + 0.06, C.glass));
      neonParts.push(
        box(winW - 0.3, 0.14, 0.08, bx - sw * 0.28, 2.25, bldgZ1 + 0.12, C.warmGlow),
        box(winW - 0.3, 0.14, 0.08, bx + sw * 0.28, 2.25, bldgZ1 + 0.12, C.warmGlow),
      );
    } else {
      neonParts.push(box(winW - 0.3, 0.14, 0.08, winX, 2.25, bldgZ1 + 0.12, C.warmGlow));
    }
    // Shop fascia sign panel above canopy
    solid.push(box(sw - 0.3, 0.72, 0.18, bx, 4.25, bldgZ1 + 0.1, C.ink));
    neonParts.push(box(sw - 0.9, 0.22, 0.08, bx, 4.25, bldgZ1 + 0.2, cn));
    stripedAwning(solid, sw - 0.2, 1.25, bx, 3.2, bldgZ1 + 0.05, ca, cb, 5);
    glows.push([bx, 2.6, bldgZ1 + 1.5, C.warmGlow, 5.5]);
    doors.push({ x: dx, z: bldgZ1, yaw: 0, kind: i === 1 ? 'venue' : 'door' });
  }

  // Front parking lot markings, concrete stops (offset clear of central x=0 door corridor!), and corner monument sign
  const stallCount = Math.max(4, Math.floor((w - 2.4) / 3.1));
  const sStep = (w - 2.4) / stallCount;
  const lineLen = Math.min(4.8, parkD * 0.48);
  const stallZ = parkZ0 + lineLen * 0.5 + 1.4;
  if (parkD > 4.0) {
    for (let i = 0; i <= stallCount; i++) {
      const lx = -(w - 2.4) * 0.5 + i * sStep;
      solid.push(box(0.12, 0.02, lineLen, lx, 0.06, stallZ, C.line));
    }
    // Concrete wheel stops along the parking bays (skip centre stall to keep clear pedestrian path)
    for (let i = 0; i < stallCount; i++) {
      const sx = -(w - 2.4) * 0.5 + (i + 0.5) * sStep;
      if (Math.abs(sx) < 2.1) continue;
      solid.push(box(1.9, 0.16, 0.24, sx, 0.12, stallZ - lineLen * 0.42, C.concrete));
    }
  }

  // Roadside strip-mall plaza monument sign + planter on one front corner
  const mSide = rand() < 0.5 ? -1 : 1;
  const mx = mSide * (hw - 2.0);
  const mz = hd - 1.5;
  solid.push(
    box(3.0, 0.42, 1.4, mx, 0.21, mz, C.stuccoDk),
    box(0.24, 4.5, 0.24, mx - 1.0, 2.45, mz, C.steelDk),
    box(0.24, 4.5, 0.24, mx + 1.0, 2.45, mz, C.steelDk),
    box(2.7, 2.4, 0.34, mx, 3.6, mz, C.ink),
  );
  neonParts.push(
    box(2.2, 0.24, 0.08, mx, 4.25, mz + 0.2, neon),
    box(2.0, 0.22, 0.08, mx, 3.60, mz + 0.2, C.cyan),
    box(2.1, 0.22, 0.08, mx, 2.95, mz + 0.2, C.amber),
  );
  glows.push([mx, 3.6, mz + 0.5, neon, 8]);
  colBox(mx, mz, 3.0, 1.4, 4.8);

  // Opposite front corner planter with low-poly tropical shrub
  const px = -mSide * (hw - 1.8);
  solid.push(box(2.4, 0.42, 1.5, px, 0.21, mz, C.stuccoDk));
  addShrub(solid, px, 0.42, mz, 0.72, C.leafB, C.pink);
  colBox(px, mz, 2.4, 1.5, 1.0);

  // Rooftop HVAC units (placed off-centre so roof hatch centre stays unobstructed)
  addAcUnit(solid, -bw * 0.34, roofY, bldgCz);
  addAcUnit(solid,  bw * 0.34, roofY, bldgCz);

  return finalize(ctx, roofY);
}

// ===========================================================================
// 3. HALL — Orchid Mission Hall (stucco mission church / community hall + bell tower)
// ===========================================================================
function buildHall(ctx) {
  const { w, d, hw, hd, color, accent, neon, rand, solid, neonParts, glows, doors, col, colBox } = ctx;
  const roofY = 7.6;
  const towerSide = rand() < 0.5 ? -1 : 1;
  const foreD = clamp(d * 0.22, 4.2, 7.8);
  const naveW = clamp(w * 0.72, 11.2, 18.8);
  const naveD = d - foreD - 0.8;
  const naveZ0 = -hd + 0.4;
  const naveZ1 = naveZ0 + naveD;
  const naveCz = (naveZ0 + naveZ1) * 0.5;
  const naveX = -towerSide * Math.min(1.4, (w - naveW) * 0.22);

  // Landscaped terracotta-trimmed forecourt plaza
  solid.push(
    box(w - 0.2, 0.06, d - 0.2, 0, 0.03, 0, C.stucco),
    box(w - 1.4, 0.09, foreD - 0.4, 0, 0.045, hd - foreD * 0.5, C.concrete),
    // Entry steps leading up to the arched portal
    box(4.8, 0.16, 1.4, naveX, 0.12, naveZ1 + 0.7, C.stuccoDk),
  );

  // Main stucco Mission nave (flat roof at roofY inside terracotta hipped skirt eaves)
  solid.push(
    box(naveW, roofY, naveD, naveX, roofY * 0.5, naveCz, color),
    box(naveW + 0.4, 0.55, naveD + 0.4, naveX, 0.275, naveCz, C.stuccoDk),
    // Sloped terracotta tile eave skirts along both long flanks & back
    shaped(naveW + 1.3, 1.15, naveD + 0.9, naveX, roofY + 0.38, naveCz, C.terracotta, (lx, ly, lz) => [
      ly > 0 ? lx * 0.82 : lx,
      ly,
      ly > 0 ? lz * 0.92 : lz,
    ]),
    // Inner recessed flat deck at roofY + 0.92? Keep roof collider cleanly at roofY = 7.6 and make tile eave a perimeter cornice!
  );
  // Actually let's replace that solid cap with clean perimeter terracotta pitched eave fascia + flat walkable roof deck at roofY
  solid.pop();
  const eaveH = 1.15;
  for (const s of [-1, 1]) {
    solid.push(shaped(1.15, eaveH, naveD + 0.8, naveX + s * (naveW * 0.5 - 0.1), roofY - 0.15, naveCz, C.terracotta, (lx, ly, lz) => {
      const inner = (s > 0 && lx < 0) || (s < 0 && lx > 0);
      return [lx, ly > 0 && !inner ? ly - 0.55 : ly, lz];
    }));
  }
  solid.push(shaped(naveW + 0.8, eaveH, 1.15, naveX, roofY - 0.15, naveZ0 + 0.1, C.terracotta, (lx, ly, lz) => [
    lx, ly > 0 && lz < 0 ? ly - 0.55 : ly, lz,
  ]));
  // Low parapet curb around walkable roof
  solid.push(box(naveW - 0.6, 0.35, naveD - 0.6, naveX, roofY - 0.175, naveCz, C.cream));
  col(naveX - naveW * 0.5, naveX + naveW * 0.5, naveZ0, naveZ1, roofY);

  // Iconic stepped Mission Revival curved/scalloped front gable facing +z
  const fz = naveZ1 + 0.15;
  solid.push(
    box(naveW + 0.4, 1.1, 0.65, naveX, roofY + 0.45, fz - 0.25, color),
    box(naveW * 0.68, 1.35, 0.68, naveX, roofY + 1.55, fz - 0.25, color),
    box(naveW * 0.36, 1.15, 0.72, naveX, roofY + 2.65, fz - 0.25, color),
    // Terracotta coping caps crowning each mission step
    box(naveW + 0.7, 0.22, 0.85, naveX, roofY + 1.05, fz - 0.25, C.terracotta),
    box(naveW * 0.72, 0.22, 0.88, naveX, roofY + 2.28, fz - 0.25, C.terracotta),
    hipCap(solid, naveW * 0.40, 0.52, 0.92, naveX, roofY + 3.22, fz - 0.25, C.terracotta, 0.35, 0.6),
  );
  // hipCap pushes to solid and returns undefined; remove the undefined element
  solid.pop();

  // Rose / oculus stained-glass window high on the mission gable + warm halo
  const roseY = roofY - 1.45;
  solid.push(
    cyl(1.45, 1.45, 0.28, 8, naveX, roseY, fz + 0.02, C.cream, PI * 0.5),
    cyl(1.18, 1.18, 0.32, 8, naveX, roseY, fz + 0.04, accent, PI * 0.5),
  );
  neonParts.push(
    cyl(0.95, 0.95, 0.12, 8, naveX, roseY, fz + 0.20, C.amber, PI * 0.5),
    box(0.12, 1.85, 0.14, naveX, roseY, fz + 0.24, C.ink),
    box(1.85, 0.12, 0.14, naveX, roseY, fz + 0.24, C.ink),
  );
  glows.push([naveX, roseY, fz + 0.6, C.amber, 7.5]);

  // Recessed arched mission portal with timber double doors & twin sconce lanterns
  solid.push(
    box(3.8, 3.6, 0.55, naveX, 1.8, fz - 0.05, C.stuccoDk),
    box(2.5, 2.75, 0.18, naveX, 1.375, fz + 0.18, C.woodDk),
    box(0.12, 2.75, 0.22, naveX, 1.375, fz + 0.22, C.woodLt),
    box(2.9, 0.35, 0.65, naveX, 3.55, fz + 0.05, C.terracotta),
  );
  for (const sx of [-2.25, 2.25]) {
    solid.push(box(0.28, 0.52, 0.32, naveX + sx, 2.55, fz + 0.15, C.ink));
    neonParts.push(box(0.18, 0.34, 0.16, naveX + sx, 2.55, fz + 0.28, C.warmGlow));
    glows.push([naveX + sx, 2.55, fz + 0.45, C.warmGlow, 4.2]);
  }
  doors.push({ x: naveX, z: naveZ1, yaw: 0, kind: 'door' });

  // Side cloister buttresses & tall narrow lancet windows along both flanks
  const bays = Math.max(3, Math.floor(naveD / 4.8));
  const bayStep = naveD / bays;
  for (const s of [-1, 1]) {
    const wallX = naveX + s * (naveW * 0.5);
    for (let i = 0; i < bays; i++) {
      const bz = naveZ0 + bayStep * (i + 0.5);
      // Buttress pier between bays
      if (i > 0) {
        const px = wallX + s * 0.24;
        if (Math.abs(px) + 0.3 < hw) {
          solid.push(shaped(0.55, 5.2, 0.72, px, 2.6, naveZ0 + bayStep * i, C.stuccoDk, (lx, ly, lz) => {
            const outer = (s > 0 && lx > 0) || (s < 0 && lx < 0);
            return [outer && ly > 0 ? lx * 0.4 : lx, ly, lz];
          }));
        }
      }
      // Tall mission lancet window
      solid.push(box(0.14, 2.55, 1.15, wallX + s * 0.04, 3.4, bz, C.cream));
      if (rand() < 0.45) neonParts.push(box(0.08, 2.2, 0.85, wallX + s * 0.09, 3.4, bz, C.warmWin));
      else solid.push(box(0.08, 2.2, 0.85, wallX + s * 0.09, 3.4, bz, C.glass));
    }
  }

  // Tall corner Campanile (bell tower) rising to ~13.6 m — signature skyline piece
  const towW = clamp(w * 0.24, 3.6, 4.6);
  const towX = clamp(naveX + towerSide * (naveW * 0.5 + towW * 0.36), -hw + towW * 0.5 + 0.2, hw - towW * 0.5 - 0.2);
  const towZ = naveZ1 - towW * 0.35;
  const shaftH = 9.4;
  solid.push(
    box(towW, shaftH, towW, towX, shaftH * 0.5, towZ, color),
    box(towW + 0.36, 0.42, towW + 0.36, towX, shaftH + 0.1, towZ, C.terracotta),
  );
  // Open belfry stage (4 corner piers + hanging brass bell inside!)
  const belfryH = 2.4;
  const bBase = shaftH + 0.3;
  for (const ox of [-1, 1]) {
    for (const oz of [-1, 1]) {
      solid.push(box(0.62, belfryH, 0.62, towX + ox * (towW * 0.5 - 0.34), bBase + belfryH * 0.5, towZ + oz * (towW * 0.5 - 0.34), C.cream));
    }
  }
  // Hanging golden bell + belfry lantern glow
  solid.push(cyl(0.32, 0.62, 0.95, 6, towX, bBase + 1.25, towZ, C.yellow));
  neonParts.push(box(0.45, 0.45, 0.45, towX, bBase + 1.85, towZ, C.warmGlow));
  glows.push([towX, bBase + 1.4, towZ + towW * 0.4, C.warmGlow, 8]);
  // Pyramidal terracotta tile tower roof + finial
  const capY = bBase + belfryH;
  solid.push(box(towW + 0.42, 0.30, towW + 0.42, towX, capY + 0.15, towZ, C.cream));
  hipCap(solid, towW + 0.7, 1.55, towW + 0.7, towX, capY + 0.30, towZ, C.terracotta, 0.08, 0.08);
  solid.push(box(0.16, 0.95, 0.16, towX, capY + 2.15, towZ, C.yellow));
  colBox(towX, towZ, towW, towW, capY + 1.8);

  // Low stucco garden walls flanking the forecourt (wide central gap for door approach)
  const wallZ = hd - 0.8;
  const gapHalf = 2.6;
  const leftSpan = (naveX - gapHalf) - (-hw + 0.4);
  if (leftSpan > 1.0) {
    const cx = -hw + 0.4 + leftSpan * 0.5;
    solid.push(box(leftSpan, 0.95, 0.38, cx, 0.475, wallZ, C.stucco), box(leftSpan + 0.12, 0.14, 0.48, cx, 1.0, wallZ, C.terracotta));
    colBox(cx, wallZ, leftSpan, 0.42, 1.1);
  }
  const rightSpan = (hw - 0.4) - (naveX + gapHalf);
  if (rightSpan > 1.0) {
    const cx = naveX + gapHalf + rightSpan * 0.5;
    solid.push(box(rightSpan, 0.95, 0.38, cx, 0.475, wallZ, C.stucco), box(rightSpan + 0.12, 0.14, 0.48, cx, 1.0, wallZ, C.terracotta));
    colBox(cx, wallZ, rightSpan, 0.42, 1.1);
  }
  // Twin forecourt palms/shrubs tucked behind the low walls
  const treeX = -towerSide * (hw - 2.1);
  if (Math.abs(treeX - naveX) > 3.2) {
    addPalm(solid, treeX, 0.06, hd - foreD * 0.45, 5.2, towerSide * 0.3, 0.2);
  }

  return finalize(ctx, roofY);
}

// ===========================================================================
// 4. APARTMENTS — Coral Palm Courts (U-shaped 2-4 floor garden apartment)
// ===========================================================================
function buildApartments(ctx) {
  const { w, d, hw, hd, floors, color, accent, neon, rand, solid, neonParts, glows, doors, col, colBox } = ctx;
  const flH = 3.2;
  const roofY = Math.round((floors * flH + 0.5) * 100) / 100;
  const wingW = clamp(w * 0.29, 5.2, 7.6);
  const rearD = clamp(d * 0.28, 6.4, 10.2);
  const sideFrontZ = hd - 1.4;
  const wingLen = sideFrontZ - (-hd + rearD);
  const courtW = w - wingW * 2 - 0.2;
  const stairSide = rand() < 0.5 ? 1 : -1;

  // Courtyard paving + lush planted lawn strips + stepping-stone walkway
  solid.push(
    box(w - 0.2, 0.05, d - 0.2, 0, 0.025, 0, C.stucco),
    box(courtW - 0.6, 0.07, wingLen + 0.6, 0, 0.035, -hd + rearD + wingLen * 0.5, C.lawn),
    box(2.4, 0.09, wingLen + 1.4, 0, 0.045, -hd + rearD + wingLen * 0.5 + 0.4, C.concrete),
  );

  // Rear residential wing (main walkable roof at roofY)
  const rearCz = -hd + rearD * 0.5;
  solid.push(
    box(w - 0.2, roofY, rearD, 0, roofY * 0.5, rearCz, color),
    box(w, 0.5, rearD + 0.2, 0, roofY + 0.25, rearCz, accent),
    box(w - 1.1, 0.08, rearD - 0.9, 0, roofY + 0.49, rearCz, C.concreteDk),
    box(w - 0.1, 0.45, rearD + 0.1, 0, 0.225, rearCz, C.stuccoDk),
  );
  col(-hw + 0.1, hw - 0.1, -hd, -hd + rearD, roofY);

  // Twin side residential wings + continuous exterior balconies + street Juliet balconies
  for (const s of [-1, 1]) {
    const wx = s * (hw - wingW * 0.5 - 0.1);
    const wz = -hd + rearD + wingLen * 0.5;
    solid.push(
      box(wingW, roofY, wingLen, wx, roofY * 0.5, wz, color),
      box(wingW + 0.16, 0.5, wingLen + 0.16, wx, roofY + 0.25, wz, accent),
      box(wingW - 0.9, 0.08, wingLen - 0.9, wx, roofY + 0.49, wz, C.concreteDk),
      box(wingW + 0.1, 0.45, wingLen + 0.1, wx, 0.225, wz, C.stuccoDk),
    );
    colBox(wx, wz, wingW, wingLen, roofY);

    // Neon roofline stripe on front edge of each wing
    neonParts.push(box(wingW + 0.2, 0.12, 0.12, wx, roofY + 0.52, sideFrontZ + 0.08, neon));

    // Per-floor eyebrows, courtyard galleries, street balconies, and windows
    const innerX = wx - s * (wingW * 0.5);
    const outerX = wx + s * (wingW * 0.5);
    const winCountSide = Math.max(2, Math.min(5, Math.floor(wingLen / 5.4)));
    const winCountOuter = Math.max(2, Math.min(4, Math.floor(wingLen / 6.8)));
    for (let f = 0; f < floors; f++) {
      const fy = f * flH;
      // Courtyard exterior gallery walkway on upper floors (f >= 1)
      if (f >= 1) {
        const gw = 1.25;
        const gx = innerX - s * (gw * 0.5);
        const rx = innerX - s * (gw - 0.06);
        solid.push(
          box(gw, 0.18, wingLen, gx, fy + 0.08, wz, C.cream),
          box(0.08, 0.90, wingLen, rx, fy + 0.62, wz, accent),
          box(0.12, 0.10, wingLen, rx, fy + 1.10, wz, C.cream),
        );
        // Street-facing cantilevered balcony on front wing face
        solid.push(
          box(wingW * 0.72, 0.18, 1.05, wx, fy + 0.08, sideFrontZ + 0.52, C.cream),
          box(wingW * 0.72, 0.88, 0.08, wx, fy + 0.60, sideFrontZ + 1.00, accent),
        );
      }
      // Courtyard-facing windows + outer alley-facing windows + street-facing windows
      windowBandX(ctx, -hd + rearD + 1.0, sideFrontZ - 1.0, fy + 1.75, innerX, -s, 1.9, 1.45, winCountSide, 0.20);
      windowBandX(ctx, -hd + rearD + 1.5, sideFrontZ - 1.5, fy + 1.75, outerX, s, 1.8, 1.35, winCountOuter, 0.08);
      windowBandZ(ctx, wx - wingW * 0.36, wx + wingW * 0.36, fy + 1.75, sideFrontZ, 1, 1.6, 1.45, 2, 0.30);
    }
    // Architectural end-cap support column tying the courtyard balconies cleanly to ground
    const balcTopY = (floors - 1) * flH + 1.05;
    solid.push(box(0.28, balcTopY, 0.28, innerX - s * 1.15, balcTopY * 0.5, sideFrontZ - 0.16, C.cream));
  }

  // Rear wing upper galleries + exterior switchback staircase climbing the courtyard
  const rearFaceZ = -hd + rearD;
  for (let f = 1; f < floors; f++) {
    const fy = f * flH;
    solid.push(
      box(courtW + 0.3, 0.18, 1.35, 0, fy + 0.08, rearFaceZ + 0.68, C.cream),
      box(courtW + 0.3, 0.90, 0.08, 0, fy + 0.62, rearFaceZ + 1.32, accent),
    );
    windowBandZ(ctx, -courtW * 0.42, courtW * 0.42, fy + 1.75, rearFaceZ, 1, 1.7, 1.4, Math.max(2, Math.min(3, Math.floor(courtW / 3.8))), 0.25);

    // Zig-zag external stair flight connecting floor (f-1) to floor f on stairSide
    const stX = stairSide * (courtW * 0.5 - 1.85);
    const stZ = rearFaceZ + 2.8;
    const dir = f % 2 === 1 ? 1 : -1;
    solid.push(
      box(1.05, 0.20, 3.6, stX, fy - flH * 0.5 + 0.1, stZ, C.steelDk, -dir * 0.72),
      box(0.08, 0.80, 3.6, stX - stairSide * 0.52, fy - flH * 0.5 + 0.55, stZ, accent, -dir * 0.72),
    );
  }

  // Ground-floor courtyard lobby portal on rear wing (clear 2.4 m walkway in front)
  solid.push(
    box(2.8, 2.9, 0.35, 0, 1.45, rearFaceZ + 0.14, C.cream),
    box(1.9, 2.45, 0.16, 0, 1.225, rearFaceZ + 0.28, C.door),
    box(3.2, 0.28, 1.3, 0, 3.05, rearFaceZ + 0.65, accent),
  );
  neonParts.push(box(2.6, 0.12, 0.10, 0, 2.86, rearFaceZ + 1.28, C.warmGlow));
  glows.push([0, 2.8, rearFaceZ + 1.5, C.warmGlow, 6]);
  doors.push({ x: 0, z: rearFaceZ, yaw: 0, kind: 'door' });

  // Courtyard palm trees & shrubs flanking the central walkway (keeping path x in [-1.7, 1.7] open!)
  if (courtW >= 6.4) {
    const px = courtW * 0.5 - 1.55;
    for (const pz of [sideFrontZ - 2.6, rearFaceZ + wingLen * 0.55]) {
      addPalm(solid, -px, 0.05, pz, 4.4 + rand() * 1.4, 0.28, 0.18);
      addShrub(solid, px, 0.05, pz, 0.68, C.leafB, C.pink);
    }
  } else {
    addPalm(solid, -stairSide * (courtW * 0.32), 0.05, sideFrontZ - 2.2, 4.8, 0.2, 0.15);
  }

  // Varied skyline rooftop features: stair bulkhead tower + classic cedar water tank on stilts
  const towerX = stairSide * (hw - wingW * 0.5 - 0.1);
  const towerZ = -hd + rearD + 2.0;
  solid.push(
    box(3.1, 2.8, 3.1, towerX, roofY + 1.4, towerZ, color),
    box(3.4, 0.32, 3.4, towerX, roofY + 2.88, towerZ, accent),
  );
  neonParts.push(box(3.45, 0.12, 0.12, towerX, roofY + 3.08, towerZ + 1.7, neon));
  glows.push([towerX, roofY + 3.0, towerZ + 1.9, neon, 7]);

  // Water tank on stilts over opposite corner of rear wing (off-centre so hatch centre stays clear)
  addWaterTank(solid, -stairSide * (hw - 2.8), roofY, rearCz);
  addAcUnit(solid, stairSide * (hw - 3.0), roofY, rearCz);

  return finalize(ctx, roofY);
}

// ===========================================================================
// 5. RINK — Roller Lagoon (converted sawtooth warehouse + giant neon roller skate)
// ===========================================================================
function buildRink(ctx) {
  const { w, d, hw, hd, floors, color, accent, neon, solid, neonParts, glows, doors, col, colBox } = ctx;
  const roofY = floors === 3 ? 9.4 : 7.4;
  const frontSetback = 3.2; // keeps front marquee & venue beacon cleanly inside/near front apron
  const bodyW = w - 0.6;
  const bodyD = d - frontSetback - 0.4;
  const z0 = -hd + 0.4;
  const z1 = z0 + bodyD;
  const cz = (z0 + z1) * 0.5;

  // Front entrance concrete plaza
  solid.push(box(w - 0.1, 0.06, d - 0.1, 0, 0.03, 0, C.concreteDk));

  // Main converted brick/stucco industrial warehouse shell (roof collider at h === roofY)
  solid.push(
    box(bodyW, roofY, bodyD, 0, roofY * 0.5, cz, color),
    box(bodyW + 0.3, 0.75, bodyD + 0.3, 0, 0.375, cz, C.ink),
    box(bodyW + 0.3, 0.55, bodyD + 0.3, 0, roofY + 0.275, cz, accent),
    box(bodyW - 0.9, 0.08, bodyD - 0.9, 0, roofY + 0.54, cz, C.concreteDk),
    // Bold retro racing stripe wrapping the upper warehouse wall
    box(bodyW + 0.14, 0.65, bodyD + 0.14, 0, roofY - 1.35, cz, accent),
    box(bodyW + 0.16, 0.24, bodyD + 0.16, 0, roofY - 1.92, cz, C.cream),
  );
  col(-bodyW * 0.5, bodyW * 0.5, z0, z1, roofY);

  // Industrial structural pilasters & high clerestory windows along both flanks
  const ribs = Math.max(3, Math.floor(bodyD / 5.5));
  for (const s of [-1, 1]) {
    const wx = s * (bodyW * 0.5);
    for (let i = 0; i <= ribs; i++) {
      const rz = z0 + (bodyD * i) / ribs;
      solid.push(box(0.32, roofY, 0.48, wx + s * 0.12, roofY * 0.5, rz, C.stuccoDk));
    }
    windowBandX(ctx, z0 + 1.0, z1 - 1.0, roofY - 2.6, wx, s, 2.6, 1.15, ribs, 0.30);
  }

  // Sawtooth industrial roof monitors (placed on the rear 2/3 so roof hatch centre stays unobstructed!)
  const sawD = Math.min(4.2, bodyD * 0.17);
  for (const rz of [z0 + sawD * 0.75, z0 + sawD * 2.0]) {
    if (rz + sawD * 0.5 < cz - 1.6) {
      shedWedge(solid, bodyW - 1.6, 1.9, sawD, 0, roofY + 0.3, rz, C.stuccoDk, 1);
      neonParts.push(box(bodyW - 2.2, 0.95, 0.10, 0, roofY + 1.25, rz + sawD * 0.49, C.cyan));
    }
  }
  // Industrial rooftop exhaust stack at back corner
  solid.push(cyl(0.55, 0.65, 2.6, 8, -bodyW * 0.38, roofY + 1.3, z0 + 2.0, C.steelDk));

  // Street-front trapezoidal retro marquee canopy + ticket window + double glazed venue doors
  const marqW = clamp(bodyW * 0.58, 9.6, 14.5);
  const marqD = 2.6;
  solid.push(
    shaped(marqW, 0.95, marqD, 0, 3.85, z1 + marqD * 0.5, C.ink, (lx, ly, lz) => [
      lz > 0 ? lx * 1.12 : lx,
      ly,
      lz,
    ]),
    // Wide flanking angled marquee columns (outside [-3.4, +3.4] so door beacon corridor is wide open!)
    box(0.32, 3.4, 0.32, -marqW * 0.44, 1.7, z1 + marqD * 0.72, C.chrome),
    box(0.32, 3.4, 0.32,  marqW * 0.44, 1.7, z1 + marqD * 0.72, C.chrome),
    // Recessed glazed double entrance doors + ticket booth window
    box(3.4, 2.75, 0.22, 0, 1.375, z1 + 0.08, C.door),
    box(0.14, 2.75, 0.26, 0, 1.375, z1 + 0.10, C.chrome),
    box(2.1, 1.45, 0.18, -marqW * 0.31, 1.55, z1 + 0.08, C.glass),
    box(2.1, 1.45, 0.18,  marqW * 0.31, 1.55, z1 + 0.08, C.glass),
  );
  colBox(-marqW * 0.44, z1 + marqD * 0.72, 0.42, 0.42, 3.5);
  colBox( marqW * 0.44, z1 + marqD * 0.72, 0.42, 0.42, 3.5);
  neonParts.push(
    box(marqW * 1.13, 0.14, 0.12, 0, 4.30, z1 + marqD + 0.04, neon),
    box(marqW * 1.13, 0.14, 0.12, 0, 3.42, z1 + marqD + 0.04, C.cyan),
    box(marqW * 0.82, 0.22, 0.10, 0, 3.86, z1 + marqD + 0.06, C.amber),
    box(3.5, 0.12, 0.10, 0, 2.86, z1 + 0.20, C.warmGlow),
  );
  glows.push([0, 3.85, z1 + marqD + 0.6, neon, 11]);
  doors.push({ x: 0, z: z1, yaw: 0, kind: 'venue' });

  // HERO ROOFTOP GIANT NEON ROLLER-SKATE SIGN on steel truss above front edge!
  const signW = clamp(bodyW * 0.70, 11.0, 16.5);
  const signH = 4.6;
  const signY = roofY + 0.6 + signH * 0.5 + 0.45;
  const signZ = z1 - 1.2;
  // Steel backing board & truss legs
  solid.push(
    box(signW, signH, 0.32, 0, signY, signZ, C.ink),
    box(0.28, 2.2, 0.28, -signW * 0.36, roofY + 1.1, signZ - 0.18, C.steelDk),
    box(0.28, 2.2, 0.28,  signW * 0.36, roofY + 1.1, signZ - 0.18, C.steelDk),
    box(0.22, 2.2, 0.22, 0, roofY + 1.1, signZ - 0.18, C.steelDk),
  );
  const nz = signZ + 0.24;
  // Glowing neon border frame around rooftop sign
  neonParts.push(
    box(signW + 0.2, 0.14, 0.12, 0, signY + signH * 0.5 + 0.06, nz, C.cyan),
    box(signW + 0.2, 0.14, 0.12, 0, signY - signH * 0.5 - 0.06, nz, neon),
  );
  // Giant neon roller-skate icon on left side of billboard (boot + ankle cuff + 4 bright wheels!)
  const skX = -signW * 0.24, skY = signY - 0.2;
  neonSegXY(neonParts, skX - 1.7, skY - 0.9, skX + 1.9, skY - 0.9, nz, neon, 0.16);   // sole plate
  neonSegXY(neonParts, skX - 1.7, skY - 0.9, skX - 1.7, skY + 1.3, nz, neon, 0.16);   // heel back
  neonSegXY(neonParts, skX - 1.7, skY + 1.3, skX - 0.3, skY + 1.3, nz, neon, 0.16);   // ankle top
  neonSegXY(neonParts, skX - 0.3, skY + 1.3, skX + 0.1, skY + 0.1, nz, neon, 0.16);   // laces slope
  neonSegXY(neonParts, skX + 0.1, skY + 0.1, skX + 1.7, skY - 0.1, nz, neon, 0.16);   // vamp
  neonSegXY(neonParts, skX + 1.7, skY - 0.1, skX + 1.9, skY - 0.9, nz, neon, 0.16);   // toe cap
  // 4 glowing skate wheels underneath
  for (const wx of [-1.25, -0.45, 0.55, 1.35]) {
    neonParts.push(cyl(0.32, 0.32, 0.14, 6, skX + wx, skY - 1.35, nz, C.amber, PI * 0.5));
  }
  // Speed lines & retro wave bars on the right half of the sign
  const tx = signW * 0.18;
  neonParts.push(
    box(signW * 0.38, 0.26, 0.12, tx, signY + 1.05, nz, C.cyan),
    box(signW * 0.32, 0.24, 0.12, tx - 0.2, signY + 0.20, nz, C.amber),
    box(signW * 0.36, 0.20, 0.12, tx, signY - 0.65, nz, neon),
  );
  neonSegXY(neonParts, tx - 2.4, signY - 1.3, tx + 2.4, signY - 1.0, nz, C.cyan, 0.13);
  glows.push([0, signY, nz + 0.8, neon, 16]);
  glows.push([skX, skY, nz + 0.8, C.cyan, 11]);

  return finalize(ctx, roofY);
}

// ===========================================================================
// 6. DINER — Spin Cycle Diner (chrome diner + 24h laundromat corner block)
// ===========================================================================
function buildDiner(ctx) {
  const { w, d, hw, hd, floors, color, accent, neon, rand, solid, neonParts, glows, doors, col, colBox } = ctx;
  const dinerH = 4.5;
  const laundH = floors === 2 ? 7.7 : 4.5;
  const roofY = laundH; // taller/equal half carries roofY
  const sideFlip = rand() < 0.5 ? 1 : -1; // flips diner left vs right for street variety

  const frontZ = hd - 2.6;
  const backZ = -hd + 0.6;
  const blockD = frontZ - backZ;
  const blockCz = (frontZ + backZ) * 0.5;
  const halfW = (w - 0.6) * 0.5;

  // Sidewalk & rear service yard pad
  solid.push(box(w - 0.1, 0.06, d - 0.1, 0, 0.03, 0, C.concrete));

  // --- HALF A: Retro Chrome & Coral 80s Diner ---
  const dinX = -sideFlip * (halfW * 0.5 + 0.05);
  const dinW = halfW - 0.15;
  solid.push(
    box(dinW, dinerH, blockD, dinX, dinerH * 0.5, blockCz, C.chrome),
    // Bold coral/teal diner waist stripe & glossy dark check plinth
    box(dinW + 0.14, 0.72, blockD + 0.14, dinX, 0.36, blockCz, C.ink),
    box(dinW + 0.18, 0.45, blockD + 0.18, dinX, 1.05, blockCz, C.coral),
    // Cantilevered stepped chrome Art-Deco cornice overhang
    box(dinW + 0.45, 0.65, blockD + 0.45, dinX, dinerH - 0.25, blockCz, C.coral),
    box(dinW + 0.55, 0.22, blockD + 0.55, dinX, dinerH + 0.18, blockCz, C.cream),
    // Stainless kitchen vent hood & chimney on diner roof
    box(1.6, 1.0, 1.4, dinX, dinerH + 0.65, backZ + 3.0, C.steel),
    cyl(0.28, 0.34, 1.5, 6, dinX, dinerH + 1.55, backZ + 3.0, C.steelDk),
  );
  colBox(dinX, blockCz, dinW, blockD, dinerH);

  // Diner wrap-around ribbon windows with warm amber booth glow
  const winW = dinW - 2.4;
  const dinDoorX = dinX + sideFlip * (dinW * 0.5 - 1.35);
  const dinWinX = dinX - sideFlip * 1.1;
  solid.push(
    box(1.5, 2.4, 0.16, dinDoorX, 1.2, frontZ + 0.06, C.door),
    box(1.7, 0.18, 0.9, dinDoorX, 2.65, frontZ + 0.45, C.coral),
    box(winW, 1.55, 0.14, dinWinX, 2.08, frontZ + 0.06, C.glassDk),
  );
  neonParts.push(
    box(dinW + 0.52, 0.12, 0.12, dinX, dinerH - 0.05, frontZ + 0.30, neon),
    box(dinW + 0.52, 0.10, 0.10, dinX, dinerH - 0.48, frontZ + 0.30, C.cyan),
    box(winW - 0.2, 0.95, 0.06, dinWinX, 2.05, frontZ + 0.12, C.warmWin),
  );
  // Side diner ribbon windows
  const outerDinX = dinX - sideFlip * (dinW * 0.5);
  windowBandX(ctx, backZ + 2.0, frontZ - 1.5, 2.1, outerDinX, -sideFlip, 2.4, 1.35, Math.max(2, Math.min(5, Math.floor(blockD / 5.5))), 0.35);
  doors.push({ x: dinDoorX, z: frontZ, yaw: 0, kind: 'venue' });

  // Diner rooftop neon coffee-cup + steam-wave sign facing Back Avenue!
  const cupX = dinX;
  const cupY = dinerH + 2.0;
  const cupZ = frontZ - 0.6;
  solid.push(
    box(3.8, 2.6, 0.28, cupX, cupY, cupZ, C.ink),
    box(0.20, 1.0, 0.20, cupX - 1.2, dinerH + 0.5, cupZ, C.steelDk),
    box(0.20, 1.0, 0.20, cupX + 1.2, dinerH + 0.5, cupZ, C.steelDk),
  );
  const cnz = cupZ + 0.20;
  neonParts.push(
    // Saucer & mug silhouette
    box(2.2, 0.14, 0.10, cupX, cupY - 0.85, cnz, C.cyan),
    box(1.5, 0.95, 0.10, cupX - 0.1, cupY - 0.25, cnz, C.amber),
    box(0.42, 0.52, 0.10, cupX + 0.85, cupY - 0.25, cnz, C.amber),
  );
  // Two wavy neon steam curls above the cup
  neonSegXY(neonParts, cupX - 0.45, cupY + 0.40, cupX - 0.25, cupY + 1.05, cnz, neon, 0.11);
  neonSegXY(neonParts, cupX + 0.25, cupY + 0.40, cupX + 0.45, cupY + 1.05, cnz, neon, 0.11);
  glows.push([cupX, cupY, cnz + 0.5, neon, 9.5]);

  // --- HALF B: 24-Hour Suds Laundromat (1 or 2 storeys) ---
  const lauX = sideFlip * (halfW * 0.5 + 0.05);
  const lauW = halfW - 0.15;
  solid.push(
    box(lauW, laundH, blockD, lauX, laundH * 0.5, blockCz, color),
    box(lauW + 0.16, 0.48, blockD + 0.16, lauX, 0.24, blockCz, accent),
    box(lauW + 0.26, 0.52, blockD + 0.26, lauX, laundH + 0.26, blockCz, accent),
    box(lauW - 0.85, 0.08, blockD - 0.85, lauX, laundH + 0.51, blockCz, C.concreteDk),
  );
  colBox(lauX, blockCz, lauW, blockD, laundH);

  // Laundromat wide front showcase showing a row of glowing blue-porthole washing machines!
  const lauDoorX = lauX - sideFlip * (lauW * 0.5 - 1.3);
  const lauWinX = lauX + sideFlip * 0.95;
  const lauWinW = lauW - 2.3;
  solid.push(
    box(1.35, 2.35, 0.14, lauDoorX, 1.175, frontZ + 0.06, C.door),
    box(lauWinW, 2.15, 0.14, lauWinX, 1.55, frontZ + 0.06, C.glassDk),
  );
  // Blocky chrome washer fronts + glowing cyan portholes visible in the window
  const washers = Math.max(2, Math.min(5, Math.floor((lauWinW - 0.4) / 1.35)));
  const wStep = (lauWinW - 0.3) / washers;
  for (let i = 0; i < washers; i++) {
    const wx = lauWinX - (lauWinW - 0.3) * 0.5 + wStep * (i + 0.5);
    solid.push(box(0.92, 1.08, 0.08, wx, 1.12, frontZ + 0.12, C.cream));
    neonParts.push(box(0.46, 0.46, 0.06, wx, 1.18, frontZ + 0.17, C.cyan, 0, 0, PI * 0.25));
  }
  stripedAwning(solid, lauW - 0.4, 1.25, lauX, 3.18, frontZ + 0.06, C.teal, C.cream, 5);
  glows.push([lauWinX, 1.6, frontZ + 1.0, C.cyan, 6]);
  doors.push({ x: lauDoorX, z: frontZ, yaw: 0, kind: 'door' });

  // Vertical neon soap-bubble blade sign mounted on the outer laundromat corner
  const blX = lauX + sideFlip * (lauW * 0.5 - 0.45);
  const blY = Math.min(laundH - 0.6, 4.8);
  solid.push(box(0.18, 2.8, 0.85, blX, blY, frontZ + 0.55, C.ink));
  for (const [oy, r] of [[-0.75, 0.22], [0.0, 0.30], [0.85, 0.24]]) {
    neonParts.push(cyl(r, r, 0.24, 6, blX, blY + oy, frontZ + 0.62, C.cyan, 0, PI * 0.5));
  }
  glows.push([blX, blY, frontZ + 0.9, C.cyan, 6.5]);

  // If 2 storeys: upper-floor pastel flat windows + balcony + rooftop AC off-centre
  if (floors === 2) {
    solid.push(box(lauW + 0.3, 0.24, blockD + 0.3, lauX, 3.85, blockCz, C.cream));
    windowBandZ(ctx, lauX - lauW * 0.40, lauX + lauW * 0.40, 5.55, frontZ, 1, 1.6, 1.45, Math.max(2, Math.floor(lauW / 3.2)), 0.5);
    neonParts.push(box(lauW + 0.26, 0.12, 0.12, lauX, laundH + 0.56, frontZ + 0.14, C.amber));
  }
  addAcUnit(solid, lauX, laundH, backZ + 2.4);

  return finalize(ctx, roofY);
}

// ===========================================================================
// 7. WASH — Bubble Bay Wash (drive-through wash bay + cantilevered canopy)
// ===========================================================================
function buildWash(ctx) {
  const { w, d, hw, hd, color, accent, neon, rand, solid, neonParts, glows, doors, col, colBox } = ctx;
  const roofY = 4.8;
  const baySide = rand() < 0.5 ? -1 : 1; // wash tunnel left or right, vacuum canopy on other side

  // Wet-look concrete car-wash pad + teal/yellow guide stripes
  solid.push(
    box(w - 0.1, 0.06, d - 0.1, 0, 0.03, 0, C.asphaltLt),
    box(0.18, 0.02, d - 2.4, -baySide * (w * 0.24), 0.07, 0, C.yellow),
    box(0.18, 0.02, d - 2.4, -baySide * (w * 0.24) + 3.2 * baySide, 0.07, 0, C.teal),
  );

  // Main wash-tunnel & equipment building on baySide (walkable roof at h === roofY)
  const bayW = clamp(w * 0.48, 7.6, 12.2);
  const bayD = clamp(d * 0.62, 12.5, 23.0);
  const bayX = baySide * (hw - bayW * 0.5 - 0.2);
  const bayZ = -1.2;
  const bayZ0 = bayZ - bayD * 0.5;
  const bayZ1 = bayZ + bayD * 0.5;

  solid.push(
    box(bayW, roofY, bayD, bayX, roofY * 0.5, bayZ, color),
    box(bayW + 0.26, 0.55, bayD + 0.26, bayX, roofY + 0.275, bayZ, accent),
    box(bayW - 0.85, 0.08, bayD - 0.85, bayX, roofY + 0.54, bayZ, C.concreteDk),
    // Bold diagonal/horizontal racing band along wash bay
    box(bayW + 0.12, 0.55, bayD + 0.12, bayX, 2.8, bayZ, C.teal),
    box(bayW + 0.14, 0.22, bayD + 0.14, bayX, 3.22, bayZ, C.cream),
    // Deep recessed tunnel entry portal facing Back Avenue (dark bay + spinning brush cylinders visible!)
    box(bayW * 0.54, 3.35, 0.24, bayX + baySide * (bayW * 0.15), 1.675, bayZ1 + 0.06, C.ink),
    cyl(0.62, 0.62, 2.8, 8, bayX + baySide * (bayW * 0.15) - 1.0, 1.55, bayZ1 + 0.12, C.pink),
    cyl(0.62, 0.62, 2.8, 8, bayX + baySide * (bayW * 0.15) + 1.0, 1.55, bayZ1 + 0.12, C.cyan),
    // Cashier office door & window on inner edge of wash bay facing +z
    box(1.3, 2.25, 0.14, bayX - baySide * (bayW * 0.30), 1.125, bayZ1 + 0.06, C.door),
    box(1.6, 1.15, 0.14, bayX - baySide * (bayW * 0.30), 2.75, bayZ1 + 0.06, C.glass),
  );
  col(bayX - bayW * 0.5, bayX + bayW * 0.5, bayZ0, bayZ1, roofY);
  const cashDoorX = bayX - baySide * (bayW * 0.30);
  doors.push({ x: cashDoorX, z: bayZ1, yaw: 0, kind: 'venue' });

  // Sculptural wave-crest parapet + giant glowing neon soap bubbles atop the wash bay front!
  const waveZ = bayZ1 - 0.65;
  solid.push(
    shaped(bayW + 0.4, 1.55, 0.55, bayX, roofY + 1.15, waveZ, C.teal, (lx, ly, lz) => [
      lx,
      ly > 0 ? ly + Math.sin((lx / bayW) * PI * 2) * 0.42 : ly,
      lz,
    ]),
  );
  // 4 floating glowing soap-bubble discs crowning the front parapet
  const bubbles = [[-0.32, 1.85, 0.82, C.cyan], [-0.05, 2.45, 1.05, neon], [0.22, 1.95, 0.72, C.amber], [0.40, 1.45, 0.55, C.cyan]];
  for (const [bxK, byOff, br, bCol] of bubbles) {
    const bx = bayX + bxK * bayW;
    const by = roofY + byOff;
    solid.push(cyl(br + 0.08, br + 0.08, 0.18, 8, bx, by, waveZ + 0.25, C.ink, PI * 0.5));
    neonParts.push(cyl(br, br, 0.12, 8, bx, by, waveZ + 0.34, bCol, PI * 0.5));
  }
  neonParts.push(
    box(bayW + 0.3, 0.14, 0.12, bayX, roofY + 0.48, bayZ1 + 0.18, neon),
    box(bayW * 0.56, 0.14, 0.12, bayX + baySide * (bayW * 0.15), 3.45, bayZ1 + 0.18, C.cyan),
  );
  glows.push([bayX, roofY + 2.2, waveZ + 0.8, neon, 12]);

  // Adjacent wide cantilevered drying/vacuum canopy on -baySide
  const canW = w - bayW - 0.8;
  const canD = clamp(d * 0.54, 10.0, 20.0);
  const canX = -baySide * (hw - canW * 0.5 - 0.2);
  const canZ = 0.2;
  const canY = 4.15;
  solid.push(
    shaped(canW, 0.58, canD, canX, canY, canZ, C.cream, (lx, ly, lz) => [
      ly > 0 ? lx * 1.04 : lx,
      ly,
      ly > 0 ? lz * 1.03 : lz,
    ]),
    box(canW + 0.16, 0.22, canD + 0.16, canX, canY - 0.12, canZ, accent),
  );
  neonParts.push(
    box(canW + 0.24, 0.12, 0.12, canX, canY + 0.02, canZ + canD * 0.5 + 0.12, C.cyan),
    box(0.12, 0.12, canD + 0.24, canX - baySide * (canW * 0.5 + 0.12), canY + 0.02, canZ, neon),
    // Under-canopy bright fluorescent strip tubes
    box(0.24, 0.08, canD * 0.72, canX, canY - 0.32, canZ, C.warmGlow),
  );
  glows.push([canX, canY - 0.2, canZ + canD * 0.4, C.cyan, 8]);

  // Canopy support columns + self-serve vacuum islands along outer edge (leaving lane wide open!)
  const colX = canX - baySide * (canW * 0.5 - 0.85);
  for (const cz of [canZ - canD * 0.34, canZ + canD * 0.34]) {
    solid.push(
      box(0.36, canY - 0.2, 0.36, colX, (canY - 0.2) * 0.5, cz, C.teal),
      box(0.85, 0.38, 1.85, colX, 0.22, cz, C.concrete),
      // Retro chrome vacuum drum + blue top cap
      cyl(0.30, 0.32, 1.35, 8, colX + baySide * 0.35, 1.05, cz, C.chrome),
      cyl(0.34, 0.34, 0.22, 8, colX + baySide * 0.35, 1.80, cz, C.coral),
    );
    colBox(colX, cz, 1.0, 1.9, 4.0);
  }

  // Front corner striped safety bollards + rooftop blower unit (off roof centre)
  for (const ox of [-0.5, 0.5]) {
    solid.push(cyl(0.11, 0.12, 0.9, 6, bayX + baySide * (bayW * 0.5 - 0.2) + ox * 0.2, 0.48, bayZ1 + 0.65, C.yellow));
  }
  addAcUnit(solid, bayX, roofY, bayZ0 + 2.2);

  return finalize(ctx, roofY);
}

// ===========================================================================
// 8. BODEGA — Sunburst Bodega & Fuel (gas canopy + pump islands + corner store)
// ===========================================================================
function buildBodega(ctx) {
  const { w, d, hw, hd, floors, color, accent, neon, rand, solid, neonParts, glows, doors, col, colBox } = ctx;
  const roofY = floors === 2 ? 7.6 : 4.4;
  const foreD = clamp(d * 0.46, 9.2, 17.5);
  const storeD = d - foreD - 0.4;
  const storeW = w - 0.6;
  const storeZ0 = -hd + 0.4;
  const storeZ1 = storeZ0 + storeD;
  const storeCz = (storeZ0 + storeZ1) * 0.5;

  // Asphalt forecourt + raised concrete store apron
  solid.push(
    box(w - 0.1, 0.05, d - 0.1, 0, 0.025, 0, C.asphalt),
    box(storeW + 0.2, 0.12, 1.8, 0, 0.06, storeZ1 + 0.9, C.concrete),
  );

  // Rear corner bodega building (walkable roof at h === roofY)
  solid.push(
    box(storeW, roofY, storeD, 0, roofY * 0.5, storeCz, color),
    box(storeW + 0.16, 0.45, storeD + 0.16, 0, 0.225, storeCz, C.stuccoDk),
    box(storeW + 0.28, 0.52, storeD + 0.28, 0, roofY + 0.26, storeCz, accent),
    box(storeW - 0.9, 0.08, storeD - 0.9, 0, roofY + 0.51, storeCz, C.concreteDk),
    // Vibrant bodega belly stripe
    box(storeW + 0.12, 0.42, storeD + 0.12, 0, 3.25, storeCz, C.coral),
  );
  col(-storeW * 0.5, storeW * 0.5, storeZ0, storeZ1, roofY);

  // Bodega front entrance (centre x = 0) + flanking display windows + outdoor produce stand + ice box
  solid.push(
    box(1.65, 2.35, 0.16, 0, 1.175, storeZ1 + 0.06, C.door),
    box(1.85, 0.14, 0.22, 0, 2.42, storeZ1 + 0.08, C.chrome),
  );
  const sideWinW = Math.max(2.2, storeW * 0.30);
  for (const s of [-1, 1]) {
    const wx = s * (storeW * 0.28 + 0.4);
    solid.push(box(sideWinW, 1.65, 0.14, wx, 1.65, storeZ1 + 0.06, C.glass));
    neonParts.push(box(sideWinW - 0.3, 0.12, 0.08, wx, 2.28, storeZ1 + 0.12, C.warmGlow));
  }
  stripedAwning(solid, storeW - 0.8, 1.35, 0, 3.12, storeZ1 + 0.06, C.coral, C.cream, 7);
  // Outdoor colourful fruit crates on left + white ice-chest cooler on right (both well outside x in [-1.8, 1.8])
  const crateX = -storeW * 0.34;
  solid.push(
    box(2.2, 0.65, 0.72, crateX, 0.42, storeZ1 + 0.52, C.wood),
    box(0.62, 0.24, 0.52, crateX - 0.65, 0.84, storeZ1 + 0.52, C.yellow),
    box(0.62, 0.24, 0.52, crateX, 0.84, storeZ1 + 0.52, C.coral),
    box(0.62, 0.24, 0.52, crateX + 0.65, 0.84, storeZ1 + 0.52, C.leafB),
    // Ice-chest cooler on right side
    box(1.65, 1.05, 0.78, storeW * 0.34, 0.62, storeZ1 + 0.52, C.cream),
    box(1.68, 0.16, 0.80, storeW * 0.34, 1.18, storeZ1 + 0.52, C.cyan),
  );
  doors.push({ x: 0, z: storeZ1, yaw: 0, kind: 'door' });

  // Upper floor windows if 2 storeys + rooftop billboard frame on the front parapet
  if (floors === 2) {
    windowBandZ(ctx, -storeW * 0.42, storeW * 0.42, 5.45, storeZ1, 1, 1.6, 1.45, Math.max(3, Math.floor(storeW / 3.8)), 0.48);
  }
  const bbW = clamp(storeW * 0.52, 7.2, 11.5);
  const bbZ = storeZ1 - 1.1;
  solid.push(
    box(bbW, 2.3, 0.26, 0, roofY + 2.05, bbZ, C.ink),
    box(0.22, 1.0, 0.22, -bbW * 0.34, roofY + 0.55, bbZ, C.steelDk),
    box(0.22, 1.0, 0.22,  bbW * 0.34, roofY + 0.55, bbZ, C.steelDk),
  );
  neonParts.push(
    box(bbW + 0.16, 0.12, 0.10, 0, roofY + 3.24, bbZ + 0.16, neon),
    box(bbW * 0.72, 0.26, 0.10, 0, roofY + 2.25, bbZ + 0.18, C.amber),
    box(bbW * 0.54, 0.20, 0.10, 0, roofY + 1.65, bbZ + 0.18, C.cyan),
  );
  glows.push([0, roofY + 2.1, bbZ + 0.6, neon, 10]);

  // --- Forecourt Fuel Canopy & Twin Pump Islands ---
  const canW = clamp(w * 0.78, 11.5, 19.5);
  const canD = clamp(foreD * 0.52, 4.8, 7.8);
  const canZ = storeZ1 + foreD * 0.54;
  const canY = 4.45;
  solid.push(
    box(canW, 0.62, canD, 0, canY, canZ, C.cream),
    box(canW + 0.16, 0.28, canD + 0.16, 0, canY - 0.12, canZ, accent),
  );
  neonParts.push(
    box(canW + 0.24, 0.12, 0.12, 0, canY + 0.08, canZ + canD * 0.5 + 0.10, neon),
    box(canW + 0.24, 0.12, 0.12, 0, canY + 0.08, canZ - canD * 0.5 - 0.10, C.cyan),
    box(canW * 0.76, 0.08, 0.28, 0, canY - 0.34, canZ, C.warmGlow),
  );
  glows.push([0, canY - 0.1, canZ + canD * 0.5, neon, 9]);

  // Two fuel-pump islands placed symmetrically left/right of x = 0 (keeping central door path wide open!)
  const islX = clamp(canW * 0.31, 3.2, 5.2);
  for (const s of [-1, 1]) {
    const ix = s * islX;
    solid.push(
      box(1.15, 0.22, canD * 0.78, ix, 0.13, canZ, C.concrete),
      box(0.40, canY - 0.3, 0.40, ix, (canY - 0.3) * 0.5, canZ, C.cream),
    );
    // Two blocky retro fuel dispensers straddling the canopy column
    for (const dz of [-1.25, 1.25]) {
      const pz = canZ + dz;
      solid.push(
        box(0.76, 1.55, 0.56, ix, 0.98, pz, C.coral),
        box(0.80, 0.35, 0.60, ix, 1.68, pz, C.cream),
        box(0.62, 0.42, 0.60, ix, 1.28, pz, C.ink),
      );
      neonParts.push(box(0.46, 0.18, 0.64, ix, 1.32, pz, C.amber));
    }
    colBox(ix, canZ, 1.2, canD * 0.78, canY);
  }

  // Tall corner roadside fuel price-totem sign
  const totSide = rand() < 0.5 ? -1 : 1;
  const tx = totSide * (hw - 1.5);
  const tz = hd - 1.2;
  solid.push(
    box(0.32, 6.8, 0.32, tx, 3.4, tz, C.steelDk),
    box(2.2, 3.0, 0.34, tx, 5.4, tz, C.ink),
    box(2.4, 0.35, 0.42, tx, 6.95, tz, accent),
  );
  neonParts.push(
    box(1.75, 0.26, 0.08, tx, 6.25, tz + 0.20, neon),
    box(1.55, 0.20, 0.08, tx, 5.55, tz + 0.20, C.amber),
    box(1.55, 0.20, 0.08, tx, 4.95, tz + 0.20, C.cyan),
    box(1.55, 0.20, 0.08, tx, 4.35, tz + 0.20, '#8dff5a'),
  );
  glows.push([tx, 5.5, tz + 0.5, C.amber, 8.5]);
  colBox(tx, tz, 1.2, 1.2, 7.0);

  // Rooftop AC off-centre
  addAcUnit(solid, -storeW * 0.32, roofY, storeZ0 + 2.4);

  return finalize(ctx, roofY);
}

// ===========================================================================
// 9. COURT — Back Bay Court (open basketball court + chain-link fence + lights)
// ===========================================================================
function buildCourt(ctx) {
  const { w, d, hw, hd, accent, neon, solid, neonParts, glows, col, colBox } = ctx;
  const courtW = clamp(w - 3.6, 11.5, 19.0);
  const courtD = clamp(d - 4.4, 11.2, 29.0);
  const hcw = courtW * 0.5;
  const hcd = courtD * 0.5;

  // Asphalt outer surround + terracotta-coral playing court slab + crisp white court markings
  solid.push(
    box(w - 0.2, 0.04, d - 0.2, 0, 0.02, 0, '#3e4d5e'),
    box(courtW, 0.06, courtD, 0, 0.03, 0, '#d87654'),
    // Perimeter boundary lines
    box(courtW + 0.12, 0.02, 0.14, 0, 0.065, -hcd, C.line),
    box(courtW + 0.12, 0.02, 0.14, 0, 0.065,  hcd, C.line),
    box(0.14, 0.02, courtD, -hcw, 0.065, 0, C.line),
    box(0.14, 0.02, courtD,  hcw, 0.065, 0, C.line),
    // Half-court line & centre jump circle
    box(courtW, 0.02, 0.14, 0, 0.065, 0, C.line),
    cyl(1.9, 1.9, 0.02, 10, 0, 0.064, 0, C.teal),
    cyl(1.72, 1.72, 0.024, 10, 0, 0.066, 0, '#d87654'),
  );

  // Twin painted key lanes + steel gooseneck hoops + backboards + rims at both ends
  const keyW = Math.min(4.2, courtW * 0.34);
  const keyD = Math.min(4.6, courtD * 0.26);
  for (const s of [-1, 1]) {
    const endZ = s * hcd;
    solid.push(
      box(keyW, 0.022, keyD, 0, 0.065, endZ - s * keyD * 0.5, C.teal),
      box(keyW + 0.16, 0.024, 0.12, 0, 0.068, endZ - s * keyD, C.line),
    );
    // Steel post just behind the baseline
    const postZ = endZ + s * 0.55;
    const armZ = endZ - s * 0.25;
    solid.push(
      cyl(0.10, 0.13, 3.6, 6, 0, 1.8, postZ, C.steelDk),
      box(0.14, 0.14, 0.95, 0, 3.45, (postZ + armZ) * 0.5, C.steelDk),
      // White backboard + coral shooter's square + orange hoop rim + net cone
      box(1.85, 1.15, 0.10, 0, 3.55, armZ, C.cream),
      box(0.68, 0.48, 0.12, 0, 3.38, armZ - s * 0.02, C.coral),
      cyl(0.28, 0.28, 0.07, 8, 0, 3.05, armZ - s * 0.34, '#ff6338'),
      cyl(0.25, 0.14, 0.42, 6, 0, 2.80, armZ - s * 0.34, C.cream),
    );
    colBox(0, postZ, 0.4, 0.4, 3.6);
  }

  // Chain-link perimeter fence (3.1 m tall) on sides, back, and partial front leaving wide 4.8 m entry gate
  const fH = 3.1;
  const fx = hw - 0.35;
  const fzBack = -hd + 0.35;
  const fzFront = hd - 0.35;
  addFenceZ(solid, fzBack, fzFront, -fx, fH);
  addFenceZ(solid, fzBack, fzFront,  fx, fH);
  addFenceX(solid, -fx, fx, fzBack, fH);
  col(-fx - 0.12, -fx + 0.12, fzBack, fzFront, fH);
  col( fx - 0.12,  fx + 0.12, fzBack, fzFront, fH);
  col(-fx, fx, fzBack - 0.12, fzBack + 0.12, fH);

  const gateHalf = 2.4;
  if (fx - gateHalf > 0.8) {
    addFenceX(solid, -fx, -gateHalf, fzFront, fH);
    addFenceX(solid,  gateHalf, fx,  fzFront, fH);
    col(-fx, -gateHalf, fzFront - 0.12, fzFront + 0.12, fH);
    col( gateHalf, fx,  fzFront - 0.12, fzFront + 0.12, fH);
    // Overhead court entrance crossbar arch over the gate
    solid.push(box(gateHalf * 2 + 0.2, 0.16, 0.16, 0, fH, fzFront, C.teal));
    neonParts.push(box(gateHalf * 1.4, 0.14, 0.10, 0, fH + 0.14, fzFront + 0.08, neon));
  }

  // Sideline aluminium bleacher bench
  const blX = -hw + 1.15;
  if (hw - hcw > 1.6) {
    solid.push(
      box(0.55, 0.10, 5.2, blX, 0.48, 0, C.chrome),
      box(0.55, 0.10, 5.2, blX - 0.45, 0.88, 0, C.chrome),
      box(0.95, 0.44, 0.16, blX - 0.2, 0.22, -2.0, C.steelDk),
      box(0.95, 0.44, 0.16, blX - 0.2, 0.22,  2.0, C.steelDk),
    );
    colBox(blX - 0.2, 0, 1.0, 5.2, 1.0);
  }

  // Twin tall court floodlight poles (illuminates the court at dusk & night)
  const poleX = hw - 0.9;
  for (const pz of [-courtD * 0.28, courtD * 0.28]) {
    solid.push(
      cyl(0.09, 0.14, 7.6, 6, poleX, 3.8, pz, C.steelDk),
      box(0.95, 0.14, 0.14, poleX - 0.42, 7.55, pz, C.steelDk),
      box(0.52, 0.28, 0.92, poleX - 0.82, 7.45, pz, C.ink),
    );
    neonParts.push(box(0.14, 0.22, 0.82, poleX - 1.04, 7.40, pz, C.warmGlow));
    glows.push([poleX - 1.1, 7.35, pz, C.warmGlow, 9.5]);
    colBox(poleX, pz, 0.35, 0.35, 7.6);
  }

  return finalize(ctx, 0);
}

// ===========================================================================
// 10. GARDEN — Hibiscus Community Garden (raised beds + pergola + tool shed)
// ===========================================================================
function buildGarden(ctx) {
  const { w, d, hw, hd, color, accent, rand, solid, neonParts, glows, col, colBox } = ctx;

  // Grassy verge + sandy decomposed-granite garden cross-paths
  solid.push(
    box(w - 0.2, 0.04, d - 0.2, 0, 0.02, 0, C.lawn),
    box(2.4, 0.06, d - 1.2, 0, 0.03, 0, C.dirt),
    box(w - 1.6, 0.06, 2.2, 0, 0.03, 0, C.dirt),
  );

  // Raised timber planting beds arranged in neat quadrants (adaptive to lot size)
  const bedW = clamp((w - 5.2) * 0.46, 2.2, 4.4);
  const bedD = clamp((d - 6.8) * 0.24, 2.6, 5.4);
  const rowsZ = d > 26 ? [-d * 0.32, -d * 0.13, d * 0.15, d * 0.33] : [-d * 0.24, d * 0.24];
  const bedX = Math.min(hw - bedW * 0.5 - 1.1, 1.6 + bedW * 0.5);
  const blooms = [C.pink, C.yellow, C.coral, '#b388ff'];

  for (const s of [-1, 1]) {
    for (let ri = 0; ri < rowsZ.length; ri++) {
      // Leave back-right corner open for the garden tool shed!
      if (s === 1 && ri === 0) continue;
      const bx = s * bedX;
      const bz = rowsZ[ri];
      solid.push(
        box(bedW, 0.44, bedD, bx, 0.24, bz, C.wood),
        box(bedW - 0.26, 0.46, bedD - 0.26, bx, 0.25, bz, C.soil),
      );
      // Leafy vegetable & flower mounds inside each raised bed
      const plants = Math.max(2, Math.min(3, Math.round(bedD / 2.0)));
      for (let pi = 0; pi < plants; pi++) {
        const pz = bz - bedD * 0.34 + (bedD * 0.68 * pi) / Math.max(1, plants - 1);
        const leafHex = (pi + ri) % 2 === 0 ? C.leafA : C.leafB;
        const flHex = rand() < 0.6 ? blooms[Math.floor(rand() * blooms.length)] : null;
        addShrub(solid, bx + (rand() - 0.5) * (bedW * 0.35), 0.46, pz, 0.44 + rand() * 0.14, leafHex, flHex);
      }
      colBox(bx, bz, bedW, bedD, 0.55);
    }
  }

  // Central slatted timber pergola arbor over the path intersection + climbing bougainvillea + benches
  const pergW = 3.8, pergD = 3.6, pergH = 2.75;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * (pergW * 0.5 - 0.14), pz = sz * (pergD * 0.5 - 0.14);
      solid.push(box(0.18, pergH, 0.18, px, pergH * 0.5, pz, C.woodDk));
      colBox(px, pz, 0.24, 0.24, pergH);
    }
  }
  solid.push(
    box(pergW + 0.3, 0.16, 0.20, 0, pergH, -pergD * 0.5 + 0.14, C.wood),
    box(pergW + 0.3, 0.16, 0.20, 0, pergH,  pergD * 0.5 - 0.14, C.wood),
  );
  for (let i = -2; i <= 2; i++) {
    solid.push(box(0.14, 0.12, pergD + 0.3, i * 0.78, pergH + 0.12, 0, C.woodLt));
  }
  // Climbing bougainvillea blossom clusters draping the pergola roof
  addShrub(solid, -1.2, pergH + 0.12, -0.8, 0.65, C.leafA, C.pink);
  addShrub(solid,  1.1, pergH + 0.12,  0.9, 0.60, C.leafB, C.coral);
  // Warm lantern under pergola centre
  neonParts.push(box(0.32, 0.28, 0.32, 0, pergH - 0.22, 0, C.warmGlow));
  glows.push([0, pergH - 0.25, 0, C.warmGlow, 6.5]);

  // Pastel wooden garden tool shed in the back-right corner
  const shW = 3.2, shD = 2.8, groundY = 0.04, shH = groundY + 3, roofH = 0.85;
  const shX = hw - shW * 0.5 - 1.0;
  const shZ = -hd + shD * 0.5 + 1.2;
  solid.push(
    box(shW, shH, shD, shX, shH * 0.5, shZ, color),
    box(1.2, 2.4, 0.06, shX, groundY + 1.2, shZ + shD * 0.5 + 0.025, C.woodLt),
    box(1.0, 2.2, 0.10, shX, groundY + 1.1, shZ + shD * 0.5 + 0.04, C.woodDk),
    box(0.75, 0.75, 0.10, shX - shW * 0.5 - 0.04, 1.35, shZ, C.glass),
  );
  hipCap(solid, shW + 0.45, roofH, shD + 0.45, shX, shH, shZ, accent, 0.08, 0.88);
  colBox(shX, shZ, shW, shD, shH + roofH - 0.05);

  // Low pastel garden picket fence on perimeter (wide open front gate) + warm garden lamp posts
  const pfH = 1.05;
  const fx = hw - 0.35, fz0 = -hd + 0.35, fz1 = hd - 0.35;
  addFenceZ(solid, fz0, fz1, -fx, pfH, C.cream, C.stucco);
  addFenceZ(solid, fz0, fz1,  fx, pfH, C.cream, C.stucco);
  addFenceX(solid, -fx, fx, fz0, pfH, C.cream, C.stucco);
  addFenceX(solid, -fx, -2.0, fz1, pfH, C.cream, C.stucco);
  addFenceX(solid,  2.0, fx,  fz1, pfH, C.cream, C.stucco);
  col(-fx - 0.1, -fx + 0.1, fz0, fz1, pfH);
  col( fx - 0.1,  fx + 0.1, fz0, fz1, pfH);
  col(-fx, fx, fz0 - 0.1, fz0 + 0.1, pfH);
  col(-fx, -2.0, fz1 - 0.1, fz1 + 0.1, pfH);
  col( 2.0, fx,  fz1 - 0.1, fz1 + 0.1, pfH);

  // Twin entrance timber arch posts with warm globe lanterns
  for (const sx of [-2.05, 2.05]) {
    solid.push(box(0.20, 2.4, 0.20, sx, 1.2, fz1, C.woodDk));
    neonParts.push(box(0.28, 0.28, 0.28, sx, 2.52, fz1, C.warmGlow));
    glows.push([sx, 2.55, fz1, C.warmGlow, 5.2]);
  }
  solid.push(box(4.4, 0.16, 0.22, 0, 2.38, fz1, C.wood));

  return finalize(ctx, 0);
}

// ===========================================================================
// 11. PARK — Flamingo Pocket Park (small shady park with playground)
// ===========================================================================
function buildPark(ctx) {
  const { w, d, hw, hd, accent, rand, solid, neonParts, glows, colBox } = ctx;

  // Emerald lawn pad + cream diagonal/curved-feeling park walkway + timber-rimmed sandpit
  solid.push(
    box(w - 0.2, 0.04, d - 0.2, 0, 0.02, 0, C.lawn),
    box(2.5, 0.06, d - 1.4, -hw * 0.28, 0.03, 0, C.stucco),
    box(w * 0.45, 0.06, 2.3, 0, 0.03, hd * 0.25, C.stucco),
  );

  // Recessed golden sandpit playground area
  const pitW = clamp(w * 0.54, 7.6, 12.5);
  const pitD = clamp(d * 0.48, 7.4, 15.0);
  const pitX = hw * 0.14;
  const pitZ = -hd * 0.10;
  solid.push(
    box(pitW + 0.45, 0.22, pitD + 0.45, pitX, 0.11, pitZ, C.wood),
    box(pitW, 0.24, pitD, pitX, 0.12, pitZ, C.sand),
  );

  // Playground 1: Pastel Slide Tower (climbing steps, canopy roof, angled yellow slide chute)
  const slX = pitX - pitW * 0.22;
  const slZ = pitZ - pitD * 0.16;
  for (const ox of [-0.85, 0.85]) {
    for (const oz of [-0.85, 0.85]) {
      solid.push(box(0.16, 3.1, 0.16, slX + ox, 1.55, slZ + oz, C.woodDk));
    }
  }
  solid.push(
    box(1.9, 0.16, 1.9, slX, 1.85, slZ, C.woodLt),
    box(1.9, 0.55, 0.10, slX, 2.22, slZ - 0.88, C.coral),
    box(0.10, 0.55, 1.9, slX - 0.88, 2.22, slZ, C.coral),
    box(0.10, 0.55, 1.9, slX + 0.88, 2.22, slZ, C.coral),
    // Angled slide chute descending toward +z
    box(0.86, 0.12, 3.2, slX, 1.05, slZ + 2.1, C.yellow, 0.56),
    box(0.08, 0.24, 3.2, slX - 0.42, 1.15, slZ + 2.1, C.coral, 0.56),
    box(0.08, 0.24, 3.2, slX + 0.42, 1.15, slZ + 2.1, C.coral, 0.56),
    // Rear climbing ladder rails
    box(0.10, 2.0, 0.10, slX - 0.35, 0.95, slZ - 1.15, C.teal, -0.32),
    box(0.10, 2.0, 0.10, slX + 0.35, 0.95, slZ - 1.15, C.teal, -0.32),
  );
  hipCap(solid, 2.3, 0.85, 2.3, slX, 3.1, slZ, accent, 0.12, 0.12);
  colBox(slX, slZ, 1.9, 1.9, 3.4);

  // Playground 2: Classic A-Frame Swing Set with 2 hanging swings
  const swX = pitX + pitW * 0.24;
  const swZ = pitZ + pitD * 0.18;
  const swLen = Math.min(3.8, pitW * 0.44);
  solid.push(box(swLen + 0.4, 0.12, 0.12, swX, 2.65, swZ, C.teal));
  for (const s of [-1, 1]) {
    const ax = swX + s * (swLen * 0.5);
    solid.push(
      box(0.11, 2.75, 0.11, ax, 1.35, swZ - 0.52, C.teal,  0.22),
      box(0.11, 2.75, 0.11, ax, 1.35, swZ + 0.52, C.teal, -0.22),
    );
    colBox(ax, swZ, 0.35, 1.35, 2.7);
  }
  for (const ox of [-0.75, 0.75]) {
    solid.push(
      box(0.04, 1.95, 0.04, swX + ox - 0.22, 1.65, swZ, C.chrome),
      box(0.04, 1.95, 0.04, swX + ox + 0.22, 1.65, swZ, C.chrome),
      box(0.56, 0.08, 0.26, swX + ox, 0.68, swZ, C.coral),
    );
  }

  // Playground 3: Bright Seesaw near front of sandpit
  const ssX = pitX - pitW * 0.20;
  const ssZ = pitZ + pitD * 0.30;
  if (pitD > 9.0) {
    solid.push(
      box(0.22, 0.62, 0.36, ssX, 0.42, ssZ, C.steelDk),
      box(2.8, 0.10, 0.30, ssX, 0.76, ssZ, C.pink, 0, 0, 0.16),
    );
  }

  // Shade trees & palms framing the pocket park perimeter
  const treeSpots = [
    [-hw + 2.2, -hd + 2.4, 5.6, 2.1, false],
    [ hw - 2.3, -hd + 2.6, 6.2, 1.9, true],
    [-hw + 2.2,  hd - 3.0, 5.4, 2.0, true],
    [ hw - 2.4,  hd - 2.8, 5.0, 1.9, false],
  ];
  for (const [tx, tz, th, tr, isPalm] of treeSpots) {
    if (isPalm) addPalm(solid, tx, 0.04, tz, th, (rand() - 0.5) * 0.6, (rand() - 0.5) * 0.4);
    else addShadeTree(solid, tx, 0.04, tz, th, tr);
    colBox(tx, tz, 0.6, 0.6, 4.0);
  }

  // Two pastel park benches along the walkway + 2 vintage globe park lamps
  for (const bz of [-hd * 0.22, hd * 0.24]) {
    const bx = -hw * 0.28 - 1.85;
    if (bx > -hw + 0.9) {
      solid.push(
        box(0.56, 0.10, 2.1, bx, 0.48, bz, accent),
        box(0.10, 0.52, 2.1, bx - 0.24, 0.76, bz, accent),
        box(0.52, 0.46, 0.14, bx, 0.23, bz - 0.8, C.steelDk),
        box(0.52, 0.46, 0.14, bx, 0.23, bz + 0.8, C.steelDk),
      );
      colBox(bx, bz, 0.65, 2.1, 0.9);
    }
  }
  for (const [lx, lz] of [[-hw * 0.28 + 1.65, hd - 2.2], [-hw * 0.28 + 1.65, -hd + 3.2]]) {
    solid.push(cyl(0.08, 0.12, 3.6, 6, lx, 1.8, lz, C.ink));
    neonParts.push(box(0.42, 0.42, 0.42, lx, 3.78, lz, C.warmGlow));
    glows.push([lx, 3.8, lz, C.warmGlow, 6.5]);
    colBox(lx, lz, 0.3, 0.3, 3.8);
  }

  // Decorative low street-side stucco bollards framing the park frontage
  for (let x = -hw + 1.4; x <= hw - 1.4; x += 3.6) {
    if (Math.abs(x - (-hw * 0.28)) < 2.2) continue;
    solid.push(box(0.32, 0.78, 0.32, x, 0.39, hd - 0.45, C.cream));
  }

  return finalize(ctx, 0);
}

// ===========================================================================
// 12. PARKING — Back Bay Lot (surface car park + booth + barrier + lights)
// ===========================================================================
function buildParking(ctx) {
  const { w, d, hw, hd, accent, neon, rand, solid, neonParts, glows, col, colBox } = ctx;
  const boothSide = rand() < 0.5 ? -1 : 1;

  // Asphalt lot surface + perimeter concrete curbs
  solid.push(
    box(w - 0.1, 0.04, d - 0.1, 0, 0.02, 0, C.asphalt),
    box(w - 0.2, 0.28, 0.65, 0, 0.14, -hd + 0.35, C.concrete),
    box(0.65, 0.28, d - 0.8, -hw + 0.35, 0.14, 0, C.concrete),
    box(0.65, 0.28, d - 0.8,  hw - 0.35, 0.14, 0, C.concrete),
  );
  col(-hw, hw, -hd, -hd + 0.7, 0.6);
  col(-hw, -hw + 0.7, -hd, hd - 0.5, 0.6);
  col( hw - 0.7, hw, -hd, hd - 0.5, 0.6);

  // Painted parking stall lines on both flanks along Z (leaves wide central drive aisle!)
  const stallD = clamp((w - 6.8) * 0.5, 3.8, 5.2);
  const startZ = -hd + 2.2;
  const endZ = hd - 4.6;
  const baySpan = endZ - startZ;
  const bays = Math.max(2, Math.floor(baySpan / 3.2));
  const step = baySpan / bays;

  for (const s of [-1, 1]) {
    const lx = s * (hw - 0.85 - stallD * 0.5);
    const stopX = s * (hw - 1.35);
    for (let i = 0; i <= bays; i++) {
      const z = startZ + i * step;
      solid.push(box(stallD, 0.02, 0.12, lx, 0.05, z, C.line));
    }
    // Concrete wheel bumpers near the outer curb of each bay
    for (let i = 0; i < bays; i++) {
      const bz = startZ + (i + 0.5) * step;
      solid.push(box(0.24, 0.14, 1.85, stopX, 0.09, bz, C.yellow));
    }
  }
  // Directional lane arrows painted along central aisle
  for (const az of [-d * 0.18, d * 0.16]) {
    solid.push(box(0.22, 0.02, 2.2, 0, 0.05, az, C.line));
  }

  // Front corner Art-Deco parking attendant booth + raised striped barrier arm
  const bx = boothSide * (hw - 2.1);
  const bz = hd - 2.0;
  solid.push(
    box(2.2, 2.55, 2.3, bx, 1.275, bz, C.cream),
    box(2.24, 0.92, 2.34, bx, 0.46, bz, accent),
    box(2.75, 0.28, 2.85, bx, 2.68, bz, accent),
    // Wrap-around dark booth glass
    box(2.26, 0.95, 1.65, bx, 1.80, bz, C.glass),
    box(1.65, 0.95, 2.36, bx, 1.80, bz, C.glass),
    // Barrier gate pedestal & raised red/white striped gate arm
    box(0.36, 1.05, 0.36, bx - boothSide * 1.45, 0.525, bz + 0.4, C.yellow),
    box(3.4, 0.12, 0.08, bx - boothSide * 2.8, 1.65, bz + 0.4, C.coral, 0, 0, boothSide * 0.48),
  );
  neonParts.push(
    box(2.8, 0.12, 0.12, bx, 2.84, bz + 1.44, neon),
    box(1.2, 0.16, 0.08, bx, 2.42, bz + 1.20, C.amber),
  );
  glows.push([bx, 2.7, bz + 1.6, neon, 7]);
  colBox(bx, bz, 2.4, 2.5, 2.8);

  // Rear perimeter tropical planter hedges
  for (let x = -hw + 2.2; x <= hw - 2.2; x += 4.2) {
    addShrub(solid, x, 0.26, -hd + 0.5, 0.65, C.leafA);
  }

  // Twin steel double-arm parking lot floodlight masts along the side curb
  const mastX = -boothSide * (hw - 0.65);
  for (const mz of [-d * 0.24, d * 0.22]) {
    solid.push(
      cyl(0.09, 0.13, 6.8, 6, mastX, 3.4, mz, C.steelDk),
      box(1.2, 0.12, 0.12, mastX + boothSide * 0.55, 6.75, mz, C.steelDk),
      box(0.55, 0.22, 0.85, mastX + boothSide * 1.05, 6.66, mz, C.ink),
    );
    neonParts.push(box(0.42, 0.10, 0.72, mastX + boothSide * 1.05, 6.53, mz, C.warmGlow));
    glows.push([mastX + boothSide * 1.05, 6.45, mz, C.warmGlow, 8.5]);
    colBox(mastX, mz, 0.4, 0.4, 6.8);
  }

  return finalize(ctx, 0);
}

// ===========================================================================
// 13. VACANT — Sunset Billboard Lot (vacant sand/grass lot + giant 80s billboard)
// ===========================================================================
function buildVacant(ctx) {
  const { w, d, hw, hd, accent, neon, rand, solid, neonParts, glows, col, colBox } = ctx;

  // Sun-bleached sandy earth pad + patchy coastal weeds + old cracked concrete foundation remnant
  solid.push(
    box(w - 0.2, 0.04, d - 0.2, 0, 0.02, 0, C.dirt),
    box(w * 0.52, 0.06, d * 0.36, -hw * 0.14, 0.03, -hd * 0.14, C.concreteDk),
    box(w * 0.32, 0.055, d * 0.28, hw * 0.24, 0.028, hd * 0.20, C.lawnDk),
    box(w * 0.28, 0.055, d * 0.22, -hw * 0.26, 0.028, hd * 0.24, C.lawn),
  );

  // HERO GIANT ROADSIDE BILLBOARD (angled slightly toward Back Avenue, 100% original 80s wave/sun art)
  const bbW = clamp(w * 0.72, 10.5, 16.2);
  const bbH = 4.6;
  const bbY = 7.4;
  const bbZ = -hd * 0.06;
  const yaw = (rand() < 0.5 ? 1 : -1) * 0.14;
  const ca = Math.cos(yaw), sa = Math.sin(yaw);
  const rotPt = (lx, lz) => [lx * ca + lz * sa, bbZ - lx * sa + lz * ca];

  // Heavy twin steel H-beam legs + rear diagonal struts + catwalk deck
  for (const sx of [-bbW * 0.30, bbW * 0.30]) {
    const [px, pz] = rotPt(sx, -0.35);
    solid.push(
      box(0.42, bbY - bbH * 0.5 + 0.8, 0.42, px, (bbY - bbH * 0.5 + 0.8) * 0.5, pz, C.steelDk, 0, yaw),
      box(1.1, 0.45, 1.1, px, 0.225, pz, C.concrete, 0, yaw),
    );
    colBox(px, pz, 1.1, 1.1, bbY + bbH * 0.5);
  }
  // Billboard dark frame, steel catwalk, and bold geometric 80s sunset-wave & palm-stripe art panels
  const [bx, bz] = rotPt(0, 0);
  const [cx, cz] = rotPt(0, 0.65);
  solid.push(
    box(bbW + 0.5, bbH + 0.5, 0.36, bx, bbY, bz, C.ink, 0, yaw),
    box(bbW, bbH, 0.14, ...[rotPt(0, 0.16)[0], bbY, rotPt(0, 0.16)[1]], '#2a1d4f', 0, yaw),
    // Layered synth-coastal horizon stripes across the billboard face
    box(bbW - 0.5, 1.15, 0.10, ...[rotPt(0, 0.22)[0], bbY - 1.50, rotPt(0, 0.22)[1]], C.teal, 0, yaw),
    box(bbW - 0.5, 0.72, 0.10, ...[rotPt(0, 0.22)[0], bbY - 0.52, rotPt(0, 0.22)[1]], C.pink, 0, yaw),
    box(bbW - 0.5, 0.65, 0.10, ...[rotPt(0, 0.22)[0], bbY + 0.18, rotPt(0, 0.22)[1]], C.coral, 0, yaw),
    // Steel service catwalk running along the bottom front edge
    box(bbW + 0.2, 0.12, 0.92, cx, bbY - bbH * 0.5 - 0.28, cz, C.steelDk, 0, yaw),
  );
  // Glowing neon sun disc, wave bars, top border tube, and 3 uplight fixtures on the catwalk
  const [sunX, sunZ] = rotPt(-bbW * 0.22, 0.30);
  const [topX, topZ] = rotPt(0, 0.26);
  const [barX, barZ] = rotPt(bbW * 0.18, 0.28);
  const sunDisc = cyl(1.15, 1.15, 0.12, 10, 0, 0, 0, C.amber, PI * 0.5);
  sunDisc.rotateY(yaw);
  sunDisc.translate(sunX, bbY + 0.65, sunZ);
  neonParts.push(
    box(bbW + 0.4, 0.14, 0.12, topX, bbY + bbH * 0.5 + 0.26, topZ, neon, 0, yaw),
    sunDisc,
    box(bbW * 0.42, 0.28, 0.10, barX, bbY + 1.05, barZ, C.cyan, 0, yaw),
    box(bbW * 0.34, 0.22, 0.10, barX, bbY + 0.35, barZ, C.amber, 0, yaw),
  );
  for (const fx of [-bbW * 0.32, 0, bbW * 0.32]) {
    const [lx, lz] = rotPt(fx, 1.15);
    solid.push(box(0.55, 0.18, 0.28, lx, bbY - bbH * 0.5 - 0.16, lz, C.ink, 0, yaw));
    neonParts.push(box(0.45, 0.12, 0.14, lx, bbY - bbH * 0.5 - 0.04, lz - 0.06, C.warmGlow, 0, yaw));
  }
  glows.push([topX, bbY + 0.4, topZ + 1.0, neon, 15]);
  glows.push([sunX, bbY + 0.65, sunZ + 0.8, C.amber, 10]);

  // Weathered chain-link perimeter fence (back, sides, and partial front leaving a wide gap)
  const fH = 2.3;
  const fx = hw - 0.35, fz0 = -hd + 0.35, fz1 = hd - 0.35;
  addFenceZ(solid, fz0, fz1, -fx, fH);
  addFenceZ(solid, fz0, fz1,  fx, fH);
  addFenceX(solid, -fx, fx, fz0, fH);
  addFenceX(solid, -fx, -2.6, fz1, fH);
  addFenceX(solid,  3.2, fx,  fz1, fH);
  col(-fx - 0.1, -fx + 0.1, fz0, fz1, fH);
  col( fx - 0.1,  fx + 0.1, fz0, fz1, fH);
  col(-fx, fx, fz0 - 0.1, fz0 + 0.1, fH);
  col(-fx, -2.6, fz1 - 0.1, fz1 + 0.1, fH);
  col( 3.2, fx,  fz1 - 0.1, fz1 + 0.1, fH);

  // Rustic wooden sawhorse barrier + stacked crates + wild coastal palm & scrub bushes
  const shX = -1.2, shZ = hd - 2.6;
  solid.push(
    box(2.1, 0.22, 0.12, shX, 0.92, shZ, accent),
    box(0.12, 0.95, 0.12, shX - 0.78, 0.47, shZ, C.wood),
    box(0.12, 0.95, 0.12, shX + 0.78, 0.47, shZ, C.wood),
  );
  colBox(shX, shZ, 2.1, 0.4, 1.0);

  // Wild scrub foliage & volunteer palm tree sprouting in the back corner
  addPalm(solid, -hw + 2.6, 0.04, -hd + 3.0, 5.8, 0.55, 0.25);
  for (let i = 0; i < 5; i++) {
    const sx = (rand() - 0.5) * (w - 3.6);
    const sz = (rand() - 0.5) * (d - 4.0);
    if (Math.hypot(sx - shX, sz - shZ) < 2.2) continue;
    addShrub(solid, sx, 0.04, sz, 0.55 + rand() * 0.35, i % 2 ? C.lawnDk : C.leafA, i === 0 ? C.yellow : null);
  }

  return finalize(ctx, 0);
}

// ===========================================================================
// Public factory dispatch
// ===========================================================================
const BUILDERS = {
  motel:      buildMotel,
  shops:      buildShops,
  hall:       buildHall,
  apartments: buildApartments,
  rink:       buildRink,
  diner:      buildDiner,
  wash:       buildWash,
  bodega:     buildBodega,
  court:      buildCourt,
  garden:     buildGarden,
  park:       buildPark,
  parking:    buildParking,
  vacant:     buildVacant,
};

export function build(id, opts = {}) {
  const fn = BUILDERS[id];
  if (!fn) throw new Error(`Unknown back-row model id: ${id}`);
  return fn(makeCtx(id, opts));
}
