/**
 * Neon Coast — Palisade Heights: Headland Dressing Prop Kit (A9)
 *
 * Original procedural low-poly 1980s coastal resort dressing pieces for
 * Palisade Heights: trimmed hedge blocks, terraced garden beds, Art-Deco park
 * benches, parasol picnic sets, a coastal belvedere gazebo, retro transit bus
 * shelters, weathered limestone rock outcrops, coastal scrub clusters, Deco
 * planters, retaining-wall step sections, and rim viewing spots.
 *
 * Interface matches `src/world/palisadeModels.js`:
 * - Every exported piece returns `{ solid, neon, colliders, glows, anchors }`.
 * - `solid` and `neon`: non-indexed `THREE.BufferGeometry` with `position`,
 *   `normal`, `color` attributes (no `uv`, no NaN, no pure `#ffffff`).
 * - Local frame: origin `(0, 0, 0)` on the ground at footprint centre (`y = 0`),
 *   with small below-grade footings so nothing floats on gentle coastal grades.
 * - `+Z` faces forward / outward (toward the road, path, or sea vista).
 *
 * Export                                | Approx. tris (solid / neon)
 * --------------------------------------|----------------------------
 * hedgeBlock(seed, length, height, d)   | ~108 / 0
 * gardenBed(seed, w, d)                 | ~160 / 12
 * parkBench(seed)                       | ~84 / 0
 * picnicSet(seed)                       | ~210 / 12
 * gazebo(seed)                          | ~560 / 96
 * busShelter(seed)                      | ~310 / 60
 * rockOutcrop(seed, scale)              | ~144 / 0
 * coastalScrub(seed)                    | ~72 / 0
 * planter(seed, variant)                | ~144 / 12
 * stepSection(seed, height, width)      | ~340 / 24
 * viewingSpot(seed)                     | ~260 / 24
 */

import * as THREE from 'three';
import { box, cyl, merge } from './detail.js';
import { tint, rng, clamp, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

// Palette matches palisadeModels.js (1980s glitzy limestone resort; never pure #ffffff)
const C = {
  cream:      '#f5efe3',
  stucco:     '#efe5d4',
  stuccoDk:   '#dfd2be',
  limeTop:    '#efe7d8',
  limeLight:  '#e4d9c6',
  limeMid:    '#cfc2ac',
  limeShade:  '#b4a690',
  limeDark:   '#8f8372',
  concreteDk: '#aea79c',

  coral:      '#f48882',
  coralDeep:  '#e25e68',
  peach:      '#f7c598',
  terracotta: '#d47452',
  mint:       '#99e2cb',
  teal:       '#22c4ba',
  tealDeep:   '#178e8c',
  lavender:   '#cdbbf0',
  butter:     '#f7e3a1',

  chrome:     '#d9e2ec',
  steelDk:    '#575e70',
  iron:       '#2a2838',
  glassSea:   '#3b8aa3',
  wood:       '#946744',
  woodLt:     '#ba8b60',
  woodDk:     '#5e3e27',

  hedgeA:     '#2e7d4f',
  hedgeB:     '#3f9760',
  hedgeC:     '#54b072',
  scrubA:     '#567f4e',
  scrubB:     '#71955f',
  scrubC:     '#8aa36e',
  agave:      '#4a9e82',
  soil:       '#694e38',
  bloomPink:  '#ff54a4',
  bloomCoral: '#ff7b66',
  bloomGold:  '#ffd45a',

  neonPink:   '#ff2bd1',
  neonCyan:   '#18f0ff',
  neonAmber:  '#ffcf7a',
  neonWarm:   '#ffe0a0',
  neonGold:   '#ffd75e',
};

const _UP = new THREE.Vector3(0, 1, 0);
const _DIR = new THREE.Vector3();
const _QUAT = new THREE.Quaternion();

function seeded(salt, seed = 0) {
  const s = (((seed | 0) * 2654435761) ^ salt) >>> 0;
  return rng(s || 1);
}

const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];

function emptyGeom() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(0), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(0), 3));
  return g;
}

function finalize(solidParts, neonParts, colliders = [], glows = [], anchors = {}) {
  return {
    solid: solidParts.length ? merge(solidParts) : emptyGeom(),
    neon: neonParts.length ? merge(neonParts) : emptyGeom(),
    colliders,
    glows,
    anchors,
  };
}

function addBeam(parts, ax, ay, az, bx, by, bz, w, d, hex) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return;
  const g = new THREE.BoxGeometry(w, len, d);
  _DIR.set(dx / len, dy / len, dz / len);
  if (_DIR.y < -0.9999) g.rotateX(PI);
  else { _QUAT.setFromUnitVectors(_UP, _DIR); g.applyQuaternion(_QUAT); }
  g.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  parts.push(tint(g, hex));
}

function frustum(w, h, d, x, yBot, z, hex, kx = 0.78, kz = 0.78) {
  return shaped(w, h, d, x, yBot + h * 0.5, z, hex, (lx, ly, lz) => [
    ly > 0 ? lx * kx : lx,
    ly,
    ly > 0 ? lz * kz : lz,
  ]);
}

// ===========================================================================
// 1. HEDGE BLOCK — Trimmed coastal resort hedge in a low limestone kerb
// ===========================================================================
export function hedgeBlock(seed = 0, length = 6, height = 1.15, depth = 1.3) {
  const r = seeded(0xA901, seed);
  const L = clamp(length, 2, 16);
  const H = clamp(height, 0.7, 2.2);
  const D = clamp(depth, 0.9, 2.4);
  const accent = pick(r, [C.coral, C.teal, C.mint]);
  const bloom = pick(r, [C.bloomPink, C.bloomCoral, C.bloomGold]);

  const solid = [
    // Low limestone kerb with -0.25 m footing skirt for slopes
    box(L + 0.24, 0.52, D + 0.24, 0, 0.01, 0, C.cream),
    box(L + 0.28, 0.08, D + 0.28, 0, 0.25, 0, accent),
    // Main manicured hedge volume (slight top taper)
    frustum(L - 0.08, H - 0.22, D - 0.08, 0, 0.26, 0, C.hedgeA, 0.96, 0.88),
  ];

  // Layered top crown clusters so long hedges read as organic trimmed foliage, not one flat bar
  const segs = clamp(Math.round(L / 2.2), 2, 6);
  const segW = (L - 0.3) / segs;
  for (let i = 0; i < segs; i++) {
    const sx = -L * 0.5 + 0.15 + (i + 0.5) * segW;
    const dh = (r() - 0.5) * 0.12;
    solid.push(
      box(segW * 0.92, 0.24 + dh, D * 0.74, sx, H + 0.02 + dh * 0.5, (r() - 0.5) * 0.08, i % 2 === 0 ? C.hedgeB : C.hedgeC)
    );
    if (r() < 0.65) {
      solid.push(
        box(0.28, 0.20, 0.28, sx + (r() - 0.5) * segW * 0.4, H + 0.14, (r() < 0.5 ? 1 : -1) * D * 0.26, bloom, 0.15, r() * PI, 0.12)
      );
    }
  }

  const colliders = [{ x0: -L * 0.5 - 0.1, x1: L * 0.5 + 0.1, z0: -D * 0.5 - 0.1, z1: D * 0.5 + 0.1, h: H + 0.2 }];
  return finalize(solid, [], colliders, [], { length: L, height: H });
}

// ===========================================================================
// 2. GARDEN BED — Terraced limestone coastal flower & agave planting bed
// ===========================================================================
export function gardenBed(seed = 0, w = 5.4, d = 3.2) {
  const r = seeded(0xA902, seed);
  const W = clamp(w, 2.4, 12);
  const D = clamp(d, 1.8, 8);
  const accent = pick(r, [C.teal, C.coral, C.mint, C.peach]);
  const bloomA = pick(r, [C.bloomPink, C.bloomCoral, C.bloomGold]);
  const bloomB = bloomA === C.bloomPink ? C.bloomGold : C.bloomPink;

  const solid = [
    // Raised limestone curb wall with -0.28 m skirt for gentle grades
    box(W, 0.68, D, 0, 0.06, 0, C.cream),
    box(W + 0.12, 0.12, D + 0.12, 0, 0.40, 0, C.stucco),
    box(W + 0.06, 0.10, D + 0.06, 0, 0.20, 0, accent),
    // Recessed soil bed
    box(W - 0.45, 0.10, D - 0.45, 0, 0.42, 0, C.soil),
  ];
  const neon = [];
  const glows = [];

  // Central sculpted agave rosette(s)
  const agaveN = W >= 5.0 ? 2 : 1;
  for (let a = 0; a < agaveN; a++) {
    const ax = agaveN === 1 ? 0 : (a === 0 ? -W * 0.22 : W * 0.22);
    const az = (r() - 0.5) * D * 0.14;
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * PI * 2 + r() * 0.3;
      const tipX = ax + Math.cos(ang) * 0.72;
      const tipZ = az + Math.sin(ang) * 0.72;
      addBeam(solid, ax, 0.44, az, tipX, 0.98 + (k % 2) * 0.16, tipZ, 0.20, 0.07, k % 2 === 0 ? C.agave : C.hedgeC);
    }
  }

  // Ornamental shrubs & bright floral cushions around the bed
  const bushN = clamp(Math.round((W * D) / 3.6), 3, 7);
  for (let i = 0; i < bushN; i++) {
    const bx = -W * 0.34 + ((i + 0.5) / bushN) * W * 0.68;
    const bz = (i % 2 === 0 ? 1 : -1) * D * 0.22 + (r() - 0.5) * 0.25;
    const br = 0.36 + r() * 0.22;
    solid.push(
      cyl(br * 0.85, br * 0.65, 0.44, 6, bx, 0.64, bz, i % 2 === 0 ? C.hedgeA : C.hedgeB),
      box(br * 0.85, 0.22, br * 0.85, bx, 0.88, bz, i % 2 === 0 ? bloomA : bloomB, 0.15, r() * PI, 0.15)
    );
  }

  // Subtle low coastal garden bollard light at one corner for warm night reading
  const lx = W * 0.38, lz = D * 0.32;
  solid.push(cyl(0.09, 0.11, 0.52, 6, lx, 0.70, lz, C.iron));
  neon.push(cyl(0.10, 0.10, 0.14, 6, lx, 0.98, lz, C.neonAmber));
  glows.push([lx, 1.02, lz, C.neonAmber, 2.3]);

  const colliders = [{ x0: -W * 0.5, x1: W * 0.5, z0: -D * 0.5, z1: D * 0.5, h: 0.95 }];
  return finalize(solid, neon, colliders, glows, { w: W, d: D });
}

// ===========================================================================
// 3. PARK BENCH — Art-Deco timber & limestone resort bench (walk-through)
// ===========================================================================
export function parkBench(seed = 0) {
  const r = seeded(0xA903, seed);
  const accent = pick(r, [C.teal, C.coral, C.mint]);
  const solid = [
    // Limestone end-cheeks with -0.18 m footing
    box(0.18, 0.66, 0.64, -0.92, 0.15, 0, C.cream),
    box(0.18, 0.66, 0.64,  0.92, 0.15, 0, C.cream),
    box(0.22, 0.10, 0.68, -0.92, 0.44, 0, accent),
    box(0.22, 0.10, 0.68,  0.92, 0.44, 0, accent),
    // Timber seat slats + angled backrest
    box(2.16, 0.10, 0.56, 0, 0.49, 0.04, C.woodLt),
    box(2.16, 0.42, 0.10, 0, 0.78, -0.25, C.woodLt, -0.16, 0, 0),
    // Subtle centre steel support strap
    box(0.08, 0.34, 0.08, 0, 0.66, -0.22, C.steelDk),
  ];
  return finalize(solid, [], [], [], { seatY: 0.54 });
}

// ===========================================================================
// 4. PICNIC SET — Resort picnic table, benches & striped 80s parasol umbrella
// ===========================================================================
export function picnicSet(seed = 0) {
  const r = seeded(0xA904, seed);
  const stripe = pick(r, [C.coral, C.teal, C.lavender, C.butter]);
  const solid = [
    // Low travertine patio pad with -0.28 m skirt
    box(3.4, 0.38, 3.0, 0, -0.09, 0, C.limeTop),
    // Table top + twin limestone trestle pedestals
    box(2.1, 0.10, 0.96, 0, 0.78, 0, C.woodLt),
    box(0.18, 0.72, 0.78, -0.74, 0.38, 0, C.cream),
    box(0.18, 0.72, 0.78,  0.74, 0.38, 0, C.cream),
    // Flanking benches on +Z and -Z
    box(2.0, 0.09, 0.38, 0, 0.46,  0.92, C.woodLt),
    box(2.0, 0.09, 0.38, 0, 0.46, -0.92, C.woodLt),
    box(0.16, 0.42, 0.34, -0.72, 0.22,  0.92, C.stucco),
    box(0.16, 0.42, 0.34,  0.72, 0.22,  0.92, C.stucco),
    box(0.16, 0.42, 0.34, -0.72, 0.22, -0.92, C.stucco),
    box(0.16, 0.42, 0.34,  0.72, 0.22, -0.92, C.stucco),
    // Brushed-chrome parasol mast & octagonal 80s canopy
    cyl(0.055, 0.065, 2.55, 6, 0, 1.34, 0, C.chrome),
    cyl(0.18, 1.85, 0.56, 8, 0, 2.66, 0, stripe),
    cyl(1.88, 1.88, 0.14, 8, 0, 2.34, 0, C.cream),
    cyl(0.12, 0.16, 0.18, 6, 0, 3.02, 0, C.cream),
  ];
  const neon = [
    cyl(0.18, 0.18, 0.10, 6, 0, 2.24, 0, C.neonWarm),
  ];
  const glows = [[0, 2.22, 0, C.neonAmber, 3.2]];
  const colliders = [{ x0: -1.1, x1: 1.1, z0: -0.6, z1: 0.6, h: 0.95 }];
  return finalize(solid, neon, colliders, glows, { center: [0, 0.78, 0] });
}

// ===========================================================================
// 5. GAZEBO — 1980s Coastal Art-Deco Belvedere Gazebo / Pavilion (West Lawn)
// Open on +Z and -Z so players can stroll straight through; built-in perimeter
// benches, pastel stepped pagoda roof & glowing soffit ring.
// ===========================================================================
export function gazebo(seed = 0) {
  const r = seeded(0xA905, seed);
  const accent = pick(r, [C.teal, C.coral]);
  const trim = accent === C.teal ? C.coral : C.teal;
  const neonHex = accent === C.teal ? C.neonCyan : C.neonPink;

  const solid = [
    // Raised octagonal travertine plinth with -0.35 m footing skirt + decorative centre inlay
    cyl(3.85, 4.05, 0.66, 8, 0, 0.02, 0, C.limeTop),
    cyl(3.96, 3.96, 0.10, 8, 0, 0.34, 0, accent),
    cyl(1.45, 1.45, 0.04, 8, 0, 0.36, 0, C.cream),
    cyl(0.82, 0.82, 0.05, 8, 0, 0.37, 0, trim),
    // Two gentle entry steps on +Z and -Z
    box(2.2, 0.22, 0.75, 0, 0.11,  3.85, C.cream),
    box(2.2, 0.22, 0.75, 0, 0.11, -3.85, C.cream),
  ];
  const neon = [];
  const glows = [];

  // 8 perimeter octagonal columns & Deco balustrades (open bays at +Z and -Z)
  const R = 3.25;
  const cols = [];
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * (PI / 4); // places flat faces at N, S, E, W
    const cx = Math.sin(a) * R, cz = Math.cos(a) * R;
    cols.push([cx, cz]);
    solid.push(
      box(0.42, 0.44, 0.42, cx, 0.56, cz, C.stucco),
      cyl(0.14, 0.17, 2.85, 6, cx, 2.18, cz, C.cream),
      box(0.44, 0.22, 0.44, cx, 3.68, cz, accent)
    );
  }

  // Balustrade panels on the 6 non-entry sides + built-in resort benches on E & W bays
  for (let i = 0; i < 8; i++) {
    // Faces i=7->0 (front +Z) and i=3->4 (back -Z) stay open for walk-through
    if (i === 7 || i === 3) continue;
    const [x0, z0] = cols[i];
    const [x1, z1] = cols[(i + 1) % 8];
    addBeam(solid, x0, 0.52, z0, x1, 0.52, z1, 0.20, 0.34, C.stucco);
    addBeam(solid, x0, 0.88, z0, x1, 0.88, z1, 0.08, 0.36, C.glassSea);
    addBeam(solid, x0, 1.12, z0, x1, 1.12, z1, 0.18, 0.10, C.chrome);
  }
  // Built-in timber benches inside the +X and -X bays
  for (const s of [-1, 1]) {
    solid.push(
      box(0.54, 0.10, 2.1, s * 2.55, 0.82, 0, C.woodLt),
      box(0.48, 0.42, 0.16, s * 2.55, 0.56, -0.82, C.cream),
      box(0.48, 0.42, 0.16, s * 2.55, 0.56,  0.82, C.cream)
    );
  }

  // Stepped Art-Deco cantilevered octagonal pagoda roof + chrome spire finial
  solid.push(
    cyl(3.85, 4.15, 0.36, 8, 0, 3.92, 0, C.cream),
    cyl(4.22, 4.22, 0.14, 8, 0, 3.82, 0, trim),
    cyl(1.45, 3.82, 1.25, 8, 0, 4.70, 0, accent),
    cyl(0.18, 1.48, 0.72, 8, 0, 5.66, 0, C.cream),
    cyl(0.05, 0.09, 0.95, 6, 0, 6.42, 0, C.chrome)
  );

  // Subtle glowing neon frieze ring under the eaves + central hanging resort globe lantern
  for (let i = 0; i < 8; i++) {
    const [x0, z0] = cols[i], [x1, z1] = cols[(i + 1) % 8];
    addBeam(neon, x0 * 1.18, 3.74, z0 * 1.18, x1 * 1.18, 3.74, z1 * 1.18, 0.10, 0.10, neonHex);
  }
  solid.push(cyl(0.04, 0.04, 0.72, 6, 0, 3.55, 0, C.iron));
  neon.push(cyl(0.28, 0.28, 0.36, 8, 0, 3.06, 0, C.neonAmber));
  glows.push(
    [0, 3.05, 0, C.neonAmber, 5.2],
    [0, 3.85,  3.75, neonHex, 3.2],
    [0, 3.85, -3.75, neonHex, 3.2]
  );

  // Colliders on the solid E & W wall arcs while keeping the N-S corridor open
  const colliders = [
    { x0: -3.55, x1: -2.45, z0: -2.55, z1: 2.55, h: 3.8 },
    { x0:  2.45, x1:  3.55, z0: -2.55, z1: 2.55, h: 3.8 },
  ];
  return finalize(solid, neon, colliders, glows, { center: [0, 0.36, 0] });
}

// ===========================================================================
// 6. BUS SHELTER — Retro 1980s Palisade Transit Stop Shelter (+Z faces road)
// ===========================================================================
export function busShelter(seed = 0) {
  const r = seeded(0xA906, seed);
  const accent = pick(r, [C.teal, C.coral]);
  const neonHex = accent === C.teal ? C.neonCyan : C.neonPink;

  const solid = [
    // Travertine stop pad with -0.26 m footing skirt
    box(5.6, 0.42, 2.5, 0, -0.05, 0, C.limeTop),
    // Three stepped Deco cream rear piers
    box(0.34, 2.55, 0.34, -2.25, 1.42, -0.92, C.cream),
    box(0.34, 2.55, 0.34,  0.00, 1.42, -0.92, C.cream),
    box(0.34, 2.55, 0.34,  2.25, 1.42, -0.92, C.cream),
    // Tinted sea-glass back windscreen & chrome mullions
    box(4.25, 1.78, 0.08, 0, 1.42, -0.92, C.glassSea),
    box(4.60, 0.24, 0.24, 0, 0.34, -0.92, C.stucco),
    box(4.60, 0.14, 0.20, 0, 2.38, -0.92, accent),
    // Left side wind-screen + illuminated transit map housing on -X end
    box(0.26, 2.45, 1.65, -2.25, 1.38, -0.10, C.cream),
    box(0.30, 1.45, 1.10, -2.25, 1.44, -0.06, C.iron),
    // Cantilevered winged 80s roof canopy tilting slightly up toward road (+Z)
    shaped(5.5, 0.28, 2.65, 0, 2.82, 0.08, C.cream, (lx, ly, lz) => [lx, ly + (lz > 0 ? 0.18 : 0), lz]),
    shaped(5.62, 0.14, 2.74, 0, 2.98, 0.08, accent, (lx, ly, lz) => [lx, ly + (lz > 0 ? 0.18 : 0), lz]),
    // Built-in timber waiting bench
    box(3.2, 0.10, 0.50, 0.35, 0.62, -0.42, C.woodLt),
    box(0.16, 0.46, 0.44, -0.95, 0.38, -0.42, C.cream),
    box(0.16, 0.46, 0.44,  1.65, 0.38, -0.42, C.cream),
    // Retro lollipop bus-stop marker pole at +X corner
    cyl(0.06, 0.075, 2.75, 6, 2.58, 1.52, 0.72, C.steelDk),
    cyl(0.32, 0.32, 0.10, 8, 2.58, 2.98, 0.72, accent, PI / 2, 0),
  ];

  const neon = [
    // Front roof neon fascia strip
    box(5.4, 0.10, 0.10, 0, 2.98, 1.42, neonHex),
    // Warm overhead soffit tube + glowing transit map panel + stop sign centre
    box(3.4, 0.08, 0.14, 0.2, 2.68, -0.20, C.neonWarm),
    box(0.34, 1.24, 0.90, -2.25, 1.44, -0.06, C.neonAmber),
    cyl(0.20, 0.20, 0.12, 8, 2.58, 2.98, 0.72, C.neonGold, PI / 2, 0),
  ];
  const glows = [
    [0.2, 2.65, 0.1, C.neonWarm, 4.6],
    [-2.0, 1.50, 0.0, C.neonAmber, 3.0],
    [2.58, 3.05, 0.72, C.neonGold, 2.6],
  ];
  const colliders = [
    { x0: -2.45, x1: 2.45, z0: -1.12, z1: -0.68, h: 2.9 },
    { x0: -2.45, x1: -2.02, z0: -1.05, z1: 0.78, h: 2.8 },
  ];
  return finalize(solid, neon, colliders, glows, { front: [0, 0.16, 1.2] });
}

// ===========================================================================
// 7. ROCK OUTCROP — Weathered coastal limestone strata cluster (East Strip)
// ===========================================================================
export function rockOutcrop(seed = 0, scale = 1.0) {
  const r = seeded(0xA907, seed);
  const s = clamp(scale, 0.6, 1.8);
  const solid = [];

  // Main angled limestone crag buried -0.6 m so it seats cleanly on uneven rim slopes
  const mainW = 2.6 * s, mainH = 1.9 * s, mainD = 2.1 * s;
  solid.push(
    shaped(mainW, mainH + 0.6, mainD, 0, mainH * 0.5 - 0.3, 0, C.limeMid, (lx, ly, lz) => [
      lx * (ly > 0 ? 0.56 : 1.08) + (ly > 0 ? 0.22 * s : 0),
      ly,
      lz * (ly > 0 ? 0.62 : 1.05),
    ]),
    // Secondary shoulder slab in lighter chalk limestone
    shaped(mainW * 0.74, mainH * 0.64 + 0.5, mainD * 0.72, -mainW * 0.42, mainH * 0.32 - 0.25, mainD * 0.24, C.limeLight, (lx, ly, lz) => [
      lx * (ly > 0 ? 0.62 : 1.05),
      ly,
      lz * (ly > 0 ? 0.68 : 1.05),
    ]),
    // Lower weathered dark limestone shelf on opposite flank
    shaped(mainW * 0.66, mainH * 0.46 + 0.45, mainD * 0.68, mainW * 0.46, mainH * 0.23 - 0.22, -mainD * 0.22, C.limeShade, (lx, ly, lz) => [
      lx * (ly > 0 ? 0.68 : 1.08),
      ly,
      lz * (ly > 0 ? 0.64 : 1.06),
    ])
  );

  // Two small wind-blown coastal scrub tufts tucked at the rock base
  for (let i = 0; i < 2; i++) {
    const a = r() * PI * 2;
    const tx = Math.cos(a) * mainW * 0.48, tz = Math.sin(a) * mainD * 0.48;
    solid.push(
      cyl(0.32 * s, 0.16 * s, 0.42 * s, 5, tx, 0.20 * s, tz, i === 0 ? C.scrubA : C.scrubB)
    );
  }

  const colliders = [{ x0: -mainW * 0.58, x1: mainW * 0.58, z0: -mainD * 0.52, z1: mainD * 0.52, h: mainH * 0.95 }];
  return finalize(solid, [], colliders, [], { scale: s });
}

// ===========================================================================
// 8. COASTAL SCRUB — Wind-swept sea-grape & coastal sage bush (walk-through)
// ===========================================================================
export function coastalScrub(seed = 0) {
  const r = seeded(0xA908, seed);
  const solid = [];
  const tones = [C.scrubA, C.scrubB, C.scrubC, C.hedgeA, C.agave];
  const n = 4 + (Math.floor(r() * 2));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + r() * 0.5;
    const dist = i === 0 ? 0 : 0.35 + r() * 0.55;
    const rad = i === 0 ? 0.62 : 0.36 + r() * 0.24;
    const h = i === 0 ? 0.72 + r() * 0.26 : 0.44 + r() * 0.28;
    solid.push(
      cyl(rad * 0.92, rad * 0.52, h + 0.16, 5, Math.cos(a) * dist, h * 0.5 - 0.08, Math.sin(a) * dist, tones[i % tones.length])
    );
  }
  if (r() < 0.45) {
    solid.push(box(0.24, 0.18, 0.24, (r() - 0.5) * 0.5, 0.78, (r() - 0.5) * 0.5, pick(r, [C.bloomCoral, C.bloomGold]), 0.2, r() * PI, 0.15));
  }
  return finalize(solid, [], [], [], {});
}

// ===========================================================================
// 9. PLANTER — Art-Deco Limestone Planter (0 = long, 1 = square urn, 2 = wall alcove)
// ===========================================================================
export function planter(seed = 0, variant = 0) {
  const r = seeded(0xA909, seed);
  const accent = pick(r, [C.coral, C.teal, C.mint, C.peach]);
  const bloom = pick(r, [C.bloomPink, C.bloomCoral, C.bloomGold]);

  const W = variant === 1 ? 1.9 : variant === 2 ? 4.4 : 3.6;
  const D = variant === 1 ? 1.9 : variant === 2 ? 1.9 : 1.35;
  const H = variant === 2 ? 1.05 : 0.76;
  const skirt = variant === 2 ? 0.85 : 0.28;

  const solid = [
    // Tapered limestone box with footing skirt
    shaped(W, H + skirt, D, 0, (H - skirt) * 0.5, 0, C.cream, (lx, ly, lz) => [
      ly < 0 ? lx * 0.94 : lx,
      ly,
      ly < 0 ? lz * 0.94 : lz,
    ]),
    // Rim coping & Deco pastel stripe
    box(W + 0.16, 0.14, D + 0.16, 0, H + 0.02, 0, C.stucco),
    box(W + 0.08, 0.12, D + 0.08, 0, H * 0.58, 0, accent),
    // Soil bed
    box(W - 0.36, 0.10, D - 0.36, 0, H + 0.01, 0, C.soil),
  ];

  const tuftN = variant === 1 ? 2 : 3;
  for (let i = 0; i < tuftN; i++) {
    const tx = tuftN === 1 ? 0 : -W * 0.30 + (i / (tuftN - 1)) * W * 0.60;
    const tz = (r() - 0.5) * D * 0.20;
    const h = 0.55 + (i % 2) * 0.22;
    solid.push(
      cyl(0.46, 0.28, h, 6, tx, H + h * 0.5, tz, i % 2 === 0 ? C.hedgeA : C.hedgeB),
      box(0.32, 0.24, 0.32, tx, H + h + 0.06, tz, bloom, 0.18, r() * PI, 0.14)
    );
  }
  // Sculpted agave fan blades in the centre
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * PI * 2 + 0.4;
    addBeam(solid, 0, H + 0.06, 0, Math.cos(a) * 0.58, H + 0.72, Math.sin(a) * 0.58, 0.18, 0.06, C.agave);
  }

  const neon = [box(W * 0.55, 0.07, 0.07, 0, H - 0.06, D * 0.5 + 0.06, C.neonWarm)];
  const glows = [[0, H + 0.12, D * 0.48, C.neonAmber, 2.3]];
  const colliders = [{ x0: -W * 0.52, x1: W * 0.52, z0: -D * 0.52, z1: D * 0.52, h: H + 0.45 }];
  return finalize(solid, neon, colliders, glows, { w: W, d: D, h: H });
}

// ===========================================================================
// 10. STEP SECTION — Retaining-wall architectural limestone step & planter bay
// Local frame: origin at base centre y = 0; +Z faces outward / downhill toward
// the switchback road or beach; rises up toward -Z to break 100 m wall repeats.
// ===========================================================================
export function stepSection(seed = 0, height = 5.0, width = 6.2) {
  const r = seeded(0xA90A, seed);
  const H = clamp(height, 2.2, 12.0);
  const W = clamp(width, 4.0, 9.0);
  const accent = pick(r, [C.coral, C.teal, C.mint]);
  const bloom = pick(r, [C.bloomPink, C.bloomCoral]);

  const solid = [];
  const neon = [];
  const glows = [];

  const run = clamp(H * 0.65, 2.2, 4.8);
  const steps = clamp(Math.round(H / 0.62), 4, 10);
  const sh = H / steps, sd = run / steps;
  const stairW = W - 2.0;

  // Solid limestone backing core (buried -1.0 m so it locks cleanly into sloped wall terrain)
  solid.push(
    box(W, H + 1.0, 1.6, 0, (H - 1.0) * 0.5, -run * 0.5 - 0.35, C.limeLight),
    box(W + 0.12, 0.32, 1.8, 0, H + 0.06, -run * 0.5 - 0.35, C.cream),
    box(W + 0.16, 0.16, 0.22, 0, H - 0.28, -run * 0.5 + 0.50, accent)
  );

  // Stepped treads descending toward +Z
  for (let i = 0; i < steps; i++) {
    const sy = (i + 0.5) * sh;
    const sz = run * 0.5 - (i + 0.5) * sd;
    const bodyH = sy + 0.85;
    solid.push(
      box(stairW, bodyH, sd + 0.08, 0, sy - bodyH * 0.5 + sh * 0.5, sz, i % 2 === 0 ? C.cream : C.limeTop)
    );
  }

  // Flanking stepped Art-Deco cheek walls with tiered planter pockets + blooms
  for (const s of [-1, 1]) {
    const cx = s * (stairW * 0.5 + 0.52);
    // Lower planter pocket at +Z foot
    solid.push(
      box(0.96, H * 0.48 + 0.9, run * 0.52, cx, (H * 0.48 - 0.9) * 0.5, run * 0.24, C.stucco),
      box(1.04, 0.14, run * 0.56, cx, H * 0.48 + 0.04, run * 0.24, accent),
      cyl(0.38, 0.24, 0.44, 6, cx, H * 0.48 + 0.28, run * 0.24, C.hedgeB),
      box(0.28, 0.20, 0.28, cx, H * 0.48 + 0.52, run * 0.24, bloom, 0.15, s * 0.6, 0.12),
      // Upper cheek wall pier rising to H + 0.55
      box(0.96, H + 1.35, run * 0.54, cx, (H - 0.35) * 0.5, -run * 0.24, C.cream),
      box(1.04, 0.18, run * 0.58, cx, H + 0.52, -run * 0.24, accent)
    );
    // Warm Deco lantern cap on each upper cheek pier
    neon.push(box(0.32, 0.24, 0.32, cx, H + 0.72, -run * 0.24, C.neonAmber));
    glows.push([cx, H + 0.78, -run * 0.24, C.neonAmber, 3.0]);
  }
  // Centre brushed-chrome handrail along the step bay
  addBeam(solid, 0, 0.92, run * 0.46, 0, H + 0.92, -run * 0.46, 0.08, 0.08, C.chrome);

  const colliders = [{ x0: -W * 0.5, x1: W * 0.5, z0: -run * 0.5 - 1.0, z1: run * 0.5 + 0.2, h: H + 0.6 }];
  return finalize(solid, neon, colliders, glows, { width: W, height: H });
}

// ===========================================================================
// 11. VIEWING SPOT — Rim viewing alcove with seat-wall, viewer & globe bollards
// Local frame: +Z faces the sea / scenic vista; -Z stays open for pedestrians.
// ===========================================================================
export function viewingSpot(seed = 0) {
  const r = seeded(0xA90B, seed);
  const accent = pick(r, [C.teal, C.coral]);
  const trim = accent === C.teal ? C.coral : C.teal;

  const solid = [
    // Trapezoidal travertine terrace pad with -0.35 m skirt
    box(6.0, 0.48, 2.4, 0, -0.14, -0.4, C.limeTop),
    shaped(6.0, 0.48, 1.8, 0, -0.14, 1.7, C.limeTop, (lx, ly, lz) => [lz > 0 ? lx * 0.72 : lx, ly, lz]),
    // Sunburst terrazzo floor medallion
    cyl(1.10, 1.10, 0.03, 10, 0, 0.12, 0.4, C.cream),
    cyl(0.62, 0.62, 0.04, 10, 0, 0.13, 0.4, accent),
    // Low Art-Deco coastal parapet wall along +Z vista rim + flanking piers
    box(4.2, 0.72, 0.36, 0, 0.46, 2.42, C.cream),
    box(4.32, 0.12, 0.44, 0, 0.84, 2.42, accent),
    box(0.54, 1.08, 0.54, -2.25, 0.64, 2.38, C.stucco),
    box(0.54, 1.08, 0.54,  2.25, 0.64, 2.38, C.stucco),
    box(0.60, 0.14, 0.60, -2.25, 1.22, 2.38, trim),
    box(0.60, 0.14, 0.60,  2.25, 1.22, 2.38, trim),
    // Twin side timber benches facing inward
    box(0.56, 0.10, 2.0, -2.35, 0.56, -0.2, C.woodLt),
    box(0.48, 0.44, 0.16, -2.35, 0.32, -0.95, C.cream),
    box(0.48, 0.44, 0.16, -2.35, 0.32,  0.55, C.cream),
    box(0.56, 0.10, 2.0,  2.35, 0.56, -0.2, C.woodLt),
    box(0.48, 0.44, 0.16,  2.35, 0.32, -0.95, C.cream),
    box(0.48, 0.44, 0.16,  2.35, 0.32,  0.55, C.cream),
    // Brushed-chrome coastal coin-viewer at +Z bow
    cyl(0.08, 0.11, 1.10, 6, 0, 0.66, 1.85, C.steelDk),
    cyl(0.11, 0.14, 0.60, 6, 0, 1.30, 1.94, C.chrome, PI / 2 - 0.10, 0),
  ];
  const neon = [
    cyl(0.22, 0.22, 0.28, 8, -2.25, 1.44, 2.38, C.neonAmber),
    cyl(0.22, 0.22, 0.28, 8,  2.25, 1.44, 2.38, C.neonAmber),
  ];
  const glows = [
    [-2.25, 1.48, 2.38, C.neonAmber, 3.6],
    [ 2.25, 1.48, 2.38, C.neonAmber, 3.6],
  ];
  const colliders = [
    { x0: -2.55, x1: 2.55, z0: 2.12, z1: 2.68, h: 1.35 },
  ];
  return finalize(solid, neon, colliders, glows, { vista: [0, 0.12, 1.2] });
}
