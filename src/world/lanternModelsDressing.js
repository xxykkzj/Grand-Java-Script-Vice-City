/**
 * Neon Coast — Lantern Causeway Dressing Models (A11 · I-006 finding 4)
 *
 * Original procedural low-poly 1980s coastal Art-Deco dressing kit for the 1 km
 * Lantern Causeway stretch between the Lantern Arch and the Lagoon Bascule:
 * - Pull-out bays cantilevered outside the parapet: Bait & Brew kiosk bay and
 *   weathered-cedar fishing spot bay (canopy/pergola undersides >= 2.70 m).
 * - Lighted channel & coastal hazard marker buoys seated at waterline y = -0.6.
 * - Cantilevered English causeway wayfinding signs (>= 4.55 m road clearance),
 *   lit mile markers, and a single-draw-call procedural English sign atlas.
 *
 * Conventions (matching src/world/lanternModels.js & docs/MODEL_BRIEF.md):
 * - Non-indexed BufferGeometry (`position`, `normal`, `color`, no `uv` on static
 *   solid/neon parts; zero pure `#ffffff` vertices).
 * - Every builder returns `{ solid, neon, colliders, glows, anchors, signs }`.
 * - Pull-outs & signs use local origin at the outer parapet face (`+X` inward
 *   toward the carriageway, `-X` outward over water, `+Z` along the causeway).
 *
 * Export                      | Approx. Size (W x H x D m) | Solid / Neon Tris
 * ----------------------------|----------------------------|------------------
 * kioskPullout(seed, opts)    | 6.8 x 4.4 x 18.8           | ~780 / ~96
 * fishingPullout(seed, opts)  | 7.4 x 4.2 x 18.8           | ~740 / ~96
 * causewaySign(seed, opts)    | 4.2 x 5.9 x 0.45           | ~216 / ~48
 * mileMarker(seed, opts)      | 0.85 x 2.45 x 0.55         | ~96 / ~24
 * markerBuoy(seed, kind)      | 1.9 x 3.2 x 1.9            | ~156 / ~24
 * causewaySignMesh(items)     | Batched CanvasTexture mesh | 2 tris per face (+1 call)
 */

import * as THREE from 'three';
import { box, cyl, tint, merge, nightU, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

// Palette matching src/world/lanternModels.js (never uses pure #ffffff).
const C = {
  cream:       '#f4ede3',
  stucco:      '#efe5d6',
  stuccoWarm:  '#f2dfc4',
  concrete:    '#d5cdc0',
  concreteMid: '#bcb3a5',
  concreteDk:  '#948b7e',
  tidal:       '#6e6b62',
  walk:        '#cabfa9',

  coral:       '#e84558',
  coralLt:     '#f47c82',
  coralDeep:   '#bd2d40',
  teal:        '#1ec4b8',
  tealDeep:    '#157e7c',
  navy:        '#22354f',
  glass:       '#1f4966',
  brass:       '#d9a84e',
  hazardYel:   '#f5c338',
  signWhite:   '#f2ece2',
  buoyGreen:   '#24a86e',
  buoyRed:     '#d9364a',
  buoyAmber:   '#ebb634',

  chrome:      '#d7e0ea',
  steel:       '#8f98a8',
  steelDk:     '#52586a',
  iron:        '#2b273a',
  timber:      '#855c3c',
  timberLt:    '#b68659',
  timberDk:    '#4f3522',
  cedar:       '#9e6b43',
  coolerBlue:  '#3a9ad9',
  birdWhite:   '#ebe5da',
  birdGrey:    '#7a8496',

  neonCyan:    '#18f0ff',
  neonPink:    '#ff2bd1',
  neonGold:    '#ffe152',
  neonAmber:   '#ffcf82',
  neonWarm:    '#fff0ba',
  neonWarmDim: '#ffe09c',
  neonRed:     '#ff283c',
  neonGreen:   '#38f288',
  neonLime:    '#8dff5a',
  neonCoral:   '#ff6488',
};

const _UP = new THREE.Vector3(0, 1, 0);
const _DIR = new THREE.Vector3();
const _QUAT = new THREE.Quaternion();

function emptyGeom() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(0), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(0), 3));
  return g;
}

function out(S, N, extra = {}) {
  return {
    solid: S.length ? merge(S) : emptyGeom(),
    neon: N.length ? merge(N) : emptyGeom(),
    colliders: [],
    glows: [],
    anchors: {},
    signs: [],
    ...extra,
  };
}

function addBeam(parts, ax, ay, az, bx, by, bz, w, d, hex) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return;
  const g = new THREE.BoxGeometry(w, len, d);
  _DIR.set(dx / len, dy / len, dz / len);
  if (_DIR.y < -0.9999) g.rotateX(PI);
  else {
    _QUAT.setFromUnitVectors(_UP, _DIR);
    g.applyQuaternion(_QUAT);
  }
  g.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  parts.push(tint(g, hex));
}

// Shared cantilevered concrete/timber bay platform outside the parapet (x in [-6.2, 0.0], z in [-9.2, 9.2]).
function addPulloutDeck(S, N, glows, { deckColor, trimColor, neonColor, timber = false }) {
  // Main structural apron slab (top y = +0.16, flush with causeway walkway kerb)
  S.push(
    box(6.1, 0.90, 14.4, -3.05, -0.29, 0, C.concrete),
    box(5.9, 0.06, 14.2, -3.05,  0.15, 0, deckColor),
    // Outer coastal fascia ribbon & under-deck longitudinal stringer
    box(0.14, 0.22, 14.4, -6.14, -0.22, 0, trimColor),
    box(0.85, 0.52, 14.0, -4.85, -0.98, 0, C.concreteMid)
  );
  // Chamfered approach wings at z = ±(7.2..9.4) so the bay widens smoothly off the parapet
  for (const sz of [-1, 1]) {
    S.push(
      shaped(6.1, 0.90, 2.2, -3.05, -0.29, sz * 8.3, C.concrete, (lx, ly, lz) => [
        sz * lz > 0 ? lx * 0.12 + 2.68 : lx, ly, lz,
      ]),
      shaped(5.9, 0.06, 2.1, -3.05,  0.15, sz * 8.25, deckColor, (lx, ly, lz) => [
        sz * lz > 0 ? lx * 0.12 + 2.60 : lx, ly, lz,
      ])
    );
  }
  // Six marine pilings with dark tidal collars & transverse cap beams
  for (const pz of [-6.0, 0, 6.0]) {
    S.push(box(5.8, 0.62, 1.0, -3.0, -1.04, pz, C.concreteMid));
    for (const px of [-1.4, -5.2]) {
      S.push(
        cyl(0.42, 0.52, 6.0, 6, px, -4.25, pz, timber ? C.timberDk : C.concreteMid),
        cyl(0.54, 0.58, 0.95, 6, px, -0.95, pz, C.tidal)
      );
    }
  }
  // Continuous outer neon ribbon matching the causeway edge
  N.push(box(0.08, 0.10, 14.2, -6.16, 0.12, 0, neonColor));

  // Perimeter coastal railing along seaward -X edge and ±Z ends
  const railTop = timber ? C.timberLt : C.cream;
  const railMid = timber ? C.timber : C.teal;
  S.push(
    box(0.14, 0.12, 14.1, -5.92, 1.12, 0, railTop),
    box(0.09, 0.08, 14.0, -5.92, 0.68, 0, railMid),
    box(5.8, 0.12, 0.14, -3.0, 1.12, -7.02, railTop),
    box(5.7, 0.08, 0.09, -3.0, 0.68, -7.02, railMid),
    box(5.8, 0.12, 0.14, -3.0, 1.12,  7.02, railTop),
    box(5.7, 0.08, 0.09, -3.0, 0.68,  7.02, railMid)
  );
  // Corner bollard lanterns + intermediate rail stanchions
  for (const [px, pz, lamp] of [
    [-5.92, -7.02, true], [-5.92, 7.02, true],
    [-0.35, -7.02, false], [-0.35, 7.02, false],
    [-5.92, -3.5, false], [-5.92, 0, false], [-5.92, 3.5, false],
  ]) {
    S.push(box(0.18, 1.04, 0.18, px, 0.66, pz, railTop));
    if (lamp) {
      S.push(
        box(0.26, 0.08, 0.26, px, 1.22, pz, C.brass),
        cyl(0.06, 0.20, 0.15, 6, px, 1.54, pz, C.iron)
      );
      N.push(box(0.18, 0.22, 0.18, px, 1.36, pz, C.neonWarm));
      glows.push([px, 1.40, pz, C.neonAmber, 3.4, 0]);
    }
  }
}

function addBench(S, x, z, faceX = -1) {
  S.push(
    box(0.58, 0.09, 2.2, x, 0.58, z, C.cedar),
    box(0.08, 0.36, 2.2, x - faceX * 0.25, 0.86, z, C.cedar),
    box(0.50, 0.42, 0.10, x, 0.37, z - 0.85, C.iron),
    box(0.50, 0.42, 0.10, x, 0.37, z + 0.85, C.iron)
  );
}

function addLifebuoy(S, x, y, z) {
  S.push(
    box(0.10, 0.62, 0.16, x, y, z - 0.24, C.coral),
    box(0.10, 0.62, 0.16, x, y, z + 0.24, C.coral),
    box(0.10, 0.16, 0.62, x, y + 0.24, z, C.signWhite),
    box(0.10, 0.16, 0.62, x, y - 0.24, z, C.signWhite)
  );
}

// ===========================================================================
// 1. KIOSK PULL-OUT — Bait & Brew / Tackle & Coffee coastal kiosk bay
// Local frame: x = 0 at outer parapet face, -X extends over water, +X faces road.
// ===========================================================================
export function kioskPullout(seed = 1, opts = {}) {
  const alt = (seed % 2) === 0;
  const wallAccent = alt ? C.coral : C.teal;
  const canopyCol = alt ? C.teal : C.coral;
  const neonTrim = alt ? C.neonPink : C.neonCyan;
  const title = opts.title || (alt ? 'BAYVIEW TACKLE & COFFEE' : 'ARCHWAY BAIT & BREW');
  const sub = opts.sub || (alt ? 'OPEN LATE · SUNSET OVERLOOK' : 'COLD DRINKS · FRESH TACKLE');

  const S = [], N = [], glows = [];
  addPulloutDeck(S, N, glows, {
    deckColor: C.walk,
    trimColor: wallAccent,
    neonColor: neonTrim,
    timber: false,
  });

  // ---- Kiosk cabin (3.1 m deep along X, 4.8 m wide along Z, facing +X toward the road)
  const kx = -3.25;
  S.push(
    box(3.2, 0.18, 5.0, kx, 0.25, 0, C.concreteMid),
    box(3.0, 0.96, 4.8, kx, 0.82, 0, wallAccent),
    box(2.94, 1.66, 4.74, kx, 2.08, 0, C.stuccoWarm),
    // Chrome Deco speed-stripe + coral/teal cornice band
    box(3.08, 0.12, 4.88, kx, 1.32, 0, C.chrome),
    box(3.08, 0.14, 4.88, kx, 2.86, 0, canopyCol),
    // Panoramic serving counter window facing +X road + side windows
    box(0.14, 1.15, 3.6, kx + 1.46, 1.98, 0, C.glass),
    box(1.8, 1.05, 4.82, kx, 2.02, 0, C.glass),
    // Timber serving counter sill at y = 1.24 m (+X face)
    box(0.54, 0.12, 3.8, kx + 1.68, 1.24, 0, C.timberLt),
    // Cantilevered Googie awning canopy (underside at y = 2.74 m >= 2.60 m!)
    box(4.6, 0.22, 5.8, kx + 0.55, 2.95, 0, canopyCol),
    box(4.3, 0.10, 5.5, kx + 0.55, 2.79, 0, C.cream),
    // Rooftop Deco marquee signboard backing facing +X road
    box(0.24, 1.02, 4.4, kx + 1.92, 3.62, 0, C.navy),
    box(0.32, 0.14, 4.6, kx + 1.92, 4.18, 0, C.cream),
    box(0.32, 0.12, 4.6, kx + 1.92, 3.08, 0, wallAccent)
  );
  // Three retro counter stools along the serving counter
  for (const sz of [-1.2, 0, 1.2]) {
    S.push(
      cyl(0.06, 0.14, 0.62, 6, kx + 2.15, 0.47, sz, C.chrome),
      cyl(0.24, 0.22, 0.12, 6, kx + 2.15, 0.82, sz, canopyCol)
    );
  }
  // Warm interior counter glow, under-canopy light & marquee neon bars
  N.push(
    box(0.08, 0.52, 3.3, kx + 1.53, 2.18, 0, C.neonWarmDim),
    box(0.10, 0.08, 4.2, kx + 2.12, 2.78, 0, C.neonWarm),
    box(0.10, 0.09, 5.7, kx + 2.88, 2.95, 0, neonTrim),
    box(0.10, 0.09, 4.3, kx + 2.08, 4.16, 0, C.neonGold),
    box(0.10, 0.09, 4.3, kx + 2.08, 3.10, 0, neonTrim)
  );
  glows.push(
    [kx + 2.15, 2.55, 0, C.neonAmber, 4.4, 0],
    // Place the marquee accent halo at the top fin so the English sign lettering stays razor-sharp
    [kx + 2.05, 4.32, 2.25, alt ? C.neonPink : C.neonCyan, 2.2, 0.05]
  );

  // ---- Bay flanks: benches, ice cooler, stacked bait crates, lifebuoy & tackle rack
  addBench(S, -4.6, -4.7, -1);
  addBench(S, -4.6,  4.7, -1);
  addLifebuoy(S, -5.82, 0.72, 0);
  // Blue coastal cooler chest + bait crates on the north/south flanks
  S.push(
    box(0.75, 0.54, 1.15, -1.75, 0.43, -4.5, C.coolerBlue),
    box(0.80, 0.10, 1.20, -1.75, 0.73, -4.5, C.cream),
    box(0.68, 0.46, 0.72, -1.80, 0.39,  4.2, C.timberLt),
    box(0.62, 0.42, 0.66, -1.80, 0.83,  4.25, C.cedar, 0, 0.18, 0),
    // Coastal waste bin near the kiosk corner
    cyl(0.24, 0.20, 0.78, 6, -1.35, 0.55, -3.15, C.tealDeep)
  );

  return out(S, N, {
    glows,
    anchors: { deckY: 0.16, center: [-3.1, 0.16, 0] },
    signs: [{
      title, sub, accent: alt ? C.neonPink : C.neonCyan,
      w: 3.9, h: 0.80, cx: kx + 2.07, cy: 3.63, cz: 0, rotY: PI * 0.5,
    }],
  });
}

// ===========================================================================
// 2. FISHING PULL-OUT — Weathered-cedar coastal fishing bay & shade pergola
// Local frame: x = 0 at outer parapet face, -X extends over water, +X faces road.
// ===========================================================================
export function fishingPullout(seed = 2, opts = {}) {
  const title = opts.title || 'DRIFTWOOD FISHING BAY';
  const sub = opts.sub || 'CAST LINES · NO WAKE ZONE';

  const S = [], N = [], glows = [];
  addPulloutDeck(S, N, glows, {
    deckColor: C.timberLt,
    trimColor: C.cedar,
    neonColor: C.neonAmber,
    timber: true,
  });

  // Subtle plank accent seams across the cedar fishing deck
  for (let z = -5.6; z <= 5.6; z += 1.85) {
    S.push(box(5.6, 0.015, 0.06, -3.05, 0.185, z, C.timberDk));
  }

  // ---- Open-air coastal timber shade pergola (beam underside at y = 2.78 m >= 2.60 m!)
  const px0 = -4.6, px1 = -1.4, pz0 = -2.8, pz1 = 2.8;
  for (const px of [px0, px1]) {
    for (const pz of [pz0, pz1]) {
      S.push(
        box(0.24, 2.76, 0.24, px, 1.54, pz, C.timber),
        box(0.32, 0.16, 0.32, px, 0.24, pz, C.concreteDk)
      );
    }
  }
  S.push(
    // Perimeter roof beams & teal fascia trim (y = 2.78..3.06)
    box(3.8, 0.22, 6.2, -3.0, 2.90, 0, C.timberDk),
    box(4.0, 0.14, 6.4, -3.0, 3.04, 0, C.teal),
    // Overhead signboard backing facing +X toward the causeway
    box(0.22, 0.88, 4.4, px1 + 0.18, 3.55, 0, C.navy),
    box(0.28, 0.12, 4.55, px1 + 0.18, 4.02, 0, C.cream),
    box(0.28, 0.10, 4.55, px1 + 0.18, 3.08, 0, C.coral)
  );
  // Warm festoon bulbs hanging beneath the pergola beam + neon sign frame
  for (const fz of [-2.1, -0.7, 0.7, 2.1]) {
    N.push(box(0.14, 0.14, 0.14, -3.0, 2.70, fz, C.neonWarm));
  }
  N.push(
    box(0.09, 0.08, 4.3, px1 + 0.32, 4.01, 0, C.neonGold),
    box(0.09, 0.08, 4.3, px1 + 0.32, 3.10, 0, C.neonCyan)
  );
  glows.push(
    [-3.0, 2.62, 0, C.neonAmber, 4.8, 0],
    [px1 + 0.25, 4.18, 2.25, C.neonGold, 2.0, 0.05]
  );

  // ---- Bait-cutting table, cooler, galvanized bucket & coiled mooring cleat under pergola
  S.push(
    box(0.92, 0.09, 1.9, -2.9, 1.00, 0, C.timberLt),
    box(0.12, 0.84, 0.12, -3.28, 0.58, -0.82, C.timberDk),
    box(0.12, 0.84, 0.12, -2.52, 0.58, -0.82, C.timberDk),
    box(0.12, 0.84, 0.12, -3.28, 0.58,  0.82, C.timberDk),
    box(0.12, 0.84, 0.12, -2.52, 0.58,  0.82, C.timberDk),
    // Cooler chest & bait bucket beside the table
    box(0.68, 0.48, 1.05, -2.95, 0.40, 1.75, C.coolerBlue),
    box(0.72, 0.09, 1.10, -2.95, 0.67, 1.75, C.cream),
    cyl(0.20, 0.16, 0.42, 6, -3.1, 0.37, -1.55, C.steel),
    // Heavy timber cleat bollard at seaward edge
    cyl(0.22, 0.24, 0.72, 6, -5.35, 0.52, -5.8, C.timberDk)
  );

  // ---- Four angled fishing rods mounted in rail holders leaning out over the sea (-X)
  for (const rz of [-4.6, -1.6, 1.6, 4.6]) {
    // Holder tube + cork butt + slender tapered rod leaning out to x = -7.6, y = 2.65
    S.push(
      cyl(0.06, 0.06, 0.34, 5, -5.86, 0.96, rz, C.chrome, 0, 0.42),
      box(0.16, 0.14, 0.12, -6.08, 1.24, rz, C.brass)
    );
    addBeam(S, -5.86, 0.95, rz, -7.55, 2.72, rz, 0.055, 0.055, C.coral);
  }

  // ---- Flanking coastal benches, lifebuoy & offshore pelican piling
  addBench(S, -2.35, -4.9, -1);
  addBench(S, -2.35,  4.9, -1);
  addLifebuoy(S, -5.82, 0.72, 0);

  // Offshore weathered timber piling with a stylized low-poly perched coastal gull/pelican
  const bx = -7.25, bz = -6.8;
  S.push(
    cyl(0.26, 0.32, 4.4, 6, bx, -0.45, bz, C.timberDk),
    // Perched coastal bird (chunky friendly 80s low-poly silhouette)
    box(0.32, 0.34, 0.48, bx, 1.94, bz, C.birdWhite),
    box(0.36, 0.18, 0.38, bx, 1.98, bz - 0.04, C.birdGrey),
    box(0.20, 0.22, 0.22, bx, 2.18, bz + 0.18, C.birdWhite),
    box(0.10, 0.10, 0.28, bx, 2.14, bz + 0.38, C.hazardYel)
  );

  return out(S, N, {
    glows,
    anchors: { deckY: 0.16, center: [-3.1, 0.16, 0] },
    signs: [{
      title, sub, accent: C.neonGold,
      w: 3.9, h: 0.72, cx: px1 + 0.31, cy: 3.55, cz: 0, rotY: PI * 0.5,
    }],
  });
}

// ===========================================================================
// 3. CAUSEWAY SIGN — Cantilevered overhead Art-Deco lit English road sign
// Local frame: origin on parapet shoulder (y = 0); +X reaches inward over the
// road edge, clear underside >= 4.55 m. Double-sided text faces (-Z & +Z).
// ===========================================================================
export function causewaySign(seed = 0, opts = {}) {
  const accent = opts.accent || C.neonCyan;
  const frontTitle = opts.frontTitle || 'LANTERN CAUSEWAY';
  const frontSub = opts.frontSub || 'SAWGRASS KEY AHEAD';
  const backTitle = opts.backTitle || 'LANTERN KEY';
  const backSub = opts.backSub || 'PALISADE HEIGHTS';

  const S = [], N = [], glows = [];
  // Stepped Deco parapet plinth, dark-iron column & cantilevered overhead truss arm
  S.push(
    box(0.50, 1.06, 0.50, 0, 0.53, 0, C.concreteMid),
    box(0.38, 0.18, 0.38, 0, 1.12, 0, C.teal),
    cyl(0.11, 0.16, 4.95, 6, 0, 3.66, 0, C.iron),
    cyl(0.17, 0.18, 0.18, 6, 0, 2.40, 0, C.brass),
    cyl(0.04, 0.12, 0.34, 6, 0, 6.26, 0, C.coral),
    // Upper & lower horizontal cantilever arms reaching along +X
    box(3.95, 0.13, 0.14, 1.92, 5.76, 0, C.iron),
    box(3.95, 0.11, 0.14, 1.92, 4.62, 0, C.iron)
  );
  addBeam(S, 0.08, 3.75, 0, 1.25, 4.62, 0, 0.09, 0.09, C.brass);

  // Double-sided Deco signboard cabinet (x in [0.40..3.80], y in [4.68..5.70], z in [-0.09..+0.09])
  const cx = 2.12, cy = 5.19;
  S.push(
    box(3.52, 1.02, 0.18, cx, cy, 0, C.navy),
    box(3.66, 0.10, 0.28, cx, cy + 0.54, 0, C.cream),
    box(3.66, 0.10, 0.24, cx, cy - 0.54, 0, C.cream),
    // Coral Art-Deco vertical accent fins on both ends of the sign blade
    box(0.14, 0.86, 0.22, cx - 1.80, cy, 0, C.coral),
    box(0.14, 0.86, 0.22, cx + 1.80, cy, 0, C.coral)
  );
  // Glowing cyan/gold neon frame bars on both faces (never pure red -> safe near bascules)
  for (const sz of [-1, 1]) {
    N.push(
      box(3.48, 0.075, 0.06, cx, cy + 0.50, sz * 0.12, accent),
      box(3.48, 0.075, 0.06, cx, cy - 0.50, sz * 0.12, C.neonGold)
    );
  }
  // Place the subtle glow halo at the outer Deco fin so the English lettering stays razor-sharp
  glows.push([cx + 1.85, cy + 0.48, 0, accent, 2.1, 0.05]);

  return out(S, N, {
    glows,
    anchors: { clearY: 4.55, signCenter: [cx, cy, 0] },
    signs: [
      // -Z face (seen by traffic travelling along +Z in local frame)
      { title: frontTitle, sub: frontSub, accent, w: 3.34, h: 0.84, cx, cy, cz: -0.105, rotY: PI },
      // +Z face (seen by traffic travelling along -Z in local frame)
      { title: backTitle, sub: backSub, accent, w: 3.34, h: 0.84, cx, cy, cz: 0.105, rotY: 0 },
    ],
  });
}

// ===========================================================================
// 4. MILE MARKER — Backlit Art-Deco distance marker pylon on parapet shoulder
// Local frame: origin on parapet shoulder (y = 0), +X toward road.
// ===========================================================================
export function mileMarker(seed = 0, opts = {}) {
  const accent = opts.accent || C.neonGold;
  const title = opts.title || 'MILE 1';
  const sub = opts.sub || 'LANTERN CAUSEWAY';

  const S = [], N = [], glows = [];
  S.push(
    box(0.42, 1.04, 0.42, 0, 0.52, 0, C.concreteMid),
    box(0.36, 0.14, 0.36, 0, 1.10, 0, C.teal),
    box(0.24, 1.02, 0.24, 0, 1.66, 0, C.iron),
    // Double-sided distance placard box (y = 1.32..2.02)
    box(0.84, 0.66, 0.16, 0.22, 1.68, 0, C.navy),
    box(0.92, 0.09, 0.24, 0.22, 2.04, 0, C.cream),
    box(0.92, 0.08, 0.22, 0.22, 1.32, 0, C.coral),
    // Top amber lantern cap (y = 2.26 m < 3.0 m)
    cyl(0.06, 0.18, 0.14, 6, 0, 2.34, 0, C.iron)
  );
  N.push(
    box(0.16, 0.18, 0.16, 0, 2.18, 0, C.neonWarm),
    box(0.80, 0.055, 0.05, 0.22, 2.00,  0.10, accent),
    box(0.80, 0.055, 0.05, 0.22, 2.00, -0.10, accent)
  );
  glows.push([0, 2.22, 0, C.neonAmber, 2.8, 0]);

  return out(S, N, {
    glows,
    anchors: { topY: 2.41 },
    signs: [
      { title, sub, accent, w: 0.76, h: 0.54, cx: 0.22, cy: 1.68, cz: -0.095, rotY: PI },
      { title, sub, accent, w: 0.76, h: 0.54, cx: 0.22, cy: 1.68, cz:  0.095, rotY: 0 },
    ],
  });
}

// ===========================================================================
// 5. MARKER BUOY — Coastal lighted channel / no-wake marker buoy
// Local frame: origin at sea waterline (world y = -0.60 m). Top stays <= 2.3 m
// above waterline (world y <= 1.7 m), cleanly below bascule signal height 3.0 m.
// ===========================================================================
export function markerBuoy(seed = 0, kind = 'red') {
  const spec = {
    red:   { body: C.buoyRed,   neon: C.neonRed,   glow: C.neonRed,   cap: 'cone' },
    green: { body: C.buoyGreen, neon: C.neonGreen, glow: C.neonGreen, cap: 'can'  },
    amber: { body: C.buoyAmber, neon: C.neonGold,  glow: C.neonAmber, cap: 'can'  },
  }[kind] || { body: C.buoyRed, neon: C.neonRed, glow: C.neonRed, cap: 'cone' };

  const S = [], N = [];
  // Submerged ballast skirt & wide buoyant drum with reflective cream stripe
  S.push(
    cyl(0.92, 0.45, 0.85, 8, 0, -0.45, 0, C.tidal),
    cyl(0.94, 0.94, 0.56, 8, 0,  0.18, 0, spec.body),
    cyl(0.96, 0.96, 0.16, 8, 0,  0.22, 0, C.signWhite),
    cyl(0.76, 0.92, 0.24, 8, 0,  0.54, 0, spec.body)
  );
  // Four-leg tapered Deco daymark lattice tower rising to solar lantern cage
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI * 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    addBeam(S, ca * 0.56, 0.62, sa * 0.56, ca * 0.26, 1.78, sa * 0.26, 0.08, 0.08, spec.body);
  }
  S.push(
    // Daymark band & top shape (nun cone for red, flat can for green/amber)
    cyl(0.42, 0.48, 0.26, 8, 0, 1.32, 0, C.signWhite),
    spec.cap === 'cone'
      ? cyl(0.08, 0.36, 0.38, 8, 0, 1.88, 0, spec.body)
      : cyl(0.32, 0.32, 0.34, 8, 0, 1.86, 0, spec.body),
    // Lantern crown collar
    cyl(0.20, 0.22, 0.10, 6, 0, 2.08, 0, C.iron)
  );
  // Glowing marine beacon lens (world y ≈ 1.62 m)
  N.push(cyl(0.16, 0.16, 0.24, 6, 0, 2.24, 0, spec.neon));

  return out(S, N, {
    glows: [[0, 2.28, 0, spec.glow, 3.6, 0.22]],
    anchors: { lantern: [0, 2.24, 0] },
  });
}

// ===========================================================================
// 6. PROCEDURAL ENGLISH SIGN ATLAS & SINGLE-DRAW-CALL BATCHED MESH
// ===========================================================================
const CELL_W = 512;
const CELL_H = 144;
const ATLAS_COLS = 2;

function cellUv(index, rows) {
  const col = index % ATLAS_COLS;
  const row = Math.floor(index / ATLAS_COLS);
  return [col / ATLAS_COLS, 1 - row / rows, (col + 1) / ATLAS_COLS, 1 - (row + 1) / rows];
}

function paintSignAtlas(entries) {
  const list = entries.length ? entries : [{ title: 'LANTERN CAUSEWAY', sub: '', accent: C.neonCyan }];
  const rows = Math.max(1, Math.ceil(list.length / ATLAS_COLS));
  const cv = document.createElement('canvas');
  cv.width = CELL_W * ATLAS_COLS;
  cv.height = CELL_H * rows;
  const g = cv.getContext('2d');

  g.fillStyle = '#0e172a';
  g.fillRect(0, 0, cv.width, cv.height);

  const cells = [];
  list.forEach((e, i) => {
    const ox = (i % ATLAS_COLS) * CELL_W;
    const oy = Math.floor(i / ATLAS_COLS) * CELL_H;
    const accent = e.accent || C.neonCyan;

    g.save();
    g.beginPath();
    g.rect(ox, oy, CELL_W, CELL_H);
    g.clip();
    g.translate(ox, oy);

    // Coastal Deco midnight-navy enamel plate
    const bg = g.createLinearGradient(0, 0, 0, CELL_H);
    bg.addColorStop(0, '#18294a');
    bg.addColorStop(0.5, '#111d36');
    bg.addColorStop(1, '#0c1528');
    g.fillStyle = bg;
    g.fillRect(0, 0, CELL_W, CELL_H);

    // Crisp illuminated Art-Deco border & corner bars
    g.strokeStyle = accent;
    g.lineWidth = 4;
    g.strokeRect(7, 7, CELL_W - 14, CELL_H - 14);
    g.fillStyle = C.coral;
    g.fillRect(7, 7, 20, 7);
    g.fillRect(CELL_W - 27, 7, 20, 7);
    g.fillRect(7, CELL_H - 14, 20, 7);
    g.fillRect(CELL_W - 27, CELL_H - 14, 20, 7);

    const drawFit = (text, y, maxPx, color, glowColor) => {
      if (!text) return;
      const maxW = CELL_W - 44;
      let px = maxPx;
      const tpl = '800 %px "Arial Narrow", "Trebuchet MS", "Segoe UI", sans-serif';
      g.font = tpl.replace('%', px);
      const m = g.measureText(text).width;
      if (m > maxW) {
        px = Math.max(18, Math.floor((px * maxW) / m));
        g.font = tpl.replace('%', px);
      }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.shadowColor = glowColor;
      g.shadowBlur = 9;
      g.lineWidth = 5;
      g.strokeStyle = '#090e1c';
      g.strokeText(text, CELL_W * 0.5, y);
      g.shadowBlur = 3;
      g.fillStyle = color;
      g.fillText(text, CELL_W * 0.5, y);
    };

    if (e.sub) {
      drawFit(e.title, CELL_H * 0.36, 48, '#fffaf0', accent);
      // Thin horizontal Deco divider rule
      g.shadowBlur = 0;
      g.fillStyle = accent;
      g.fillRect(46, CELL_H * 0.60, CELL_W - 92, 2);
      drawFit(e.sub, CELL_H * 0.77, 29, '#ffe89e', accent);
    } else {
      drawFit(e.title, CELL_H * 0.52, 56, '#fffaf0', accent);
    }

    g.restore();
    cells.push(cellUv(i, rows));
  });

  return { canvas: cv, rows, cells };
}

/**
 * Build ONE batched Mesh containing all English sign faces for the causeway.
 * `placements`: array of `{ title, sub, accent, w, h, cx, cy, cz, rotY, wx, wy, wz, wyaw }`.
 */
export function causewaySignMesh(placements) {
  if (!placements || !placements.length || typeof document === 'undefined') return null;
  const entries = [];
  const keyMap = new Map();
  const jobs = [];

  for (const p of placements) {
    const title = String(p.title || '').trim().toUpperCase();
    const sub = String(p.sub || '').trim().toUpperCase();
    const accent = p.accent || C.neonCyan;
    const key = `${title}|${sub}|${accent}`;
    let idx = keyMap.get(key);
    if (idx === undefined) {
      idx = entries.length;
      keyMap.set(key, idx);
      entries.push({ title, sub, accent });
    }
    jobs.push({ p, idx });
  }

  const atlas = paintSignAtlas(entries);
  const quads = jobs.map(({ p, idx }) => {
    const cell = atlas.cells[idx];
    const q = new THREE.PlaneGeometry(p.w, p.h).toNonIndexed();
    const uv = q.attributes.uv;
    for (let k = 0; k < uv.count; k++) {
      uv.setXY(k, cell[0] + uv.getX(k) * (cell[2] - cell[0]), cell[3] + uv.getY(k) * (cell[1] - cell[3]));
    }
    if (p.rotY) q.rotateY(p.rotY);
    q.translate(p.cx, p.cy, p.cz);
    if (p.wyaw) q.rotateY(p.wyaw);
    q.translate(p.wx, p.wy, p.wz);
    return q;
  });

  const geometry = merge(quads);
  geometry.computeBoundingSphere();
  const texture = new THREE.CanvasTexture(atlas.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshLambertMaterial({ map: texture });
  material.customProgramCacheKey = () => 'lantern-causeway-signs';
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = nightU;
    sh.fragmentShader =
      'uniform float uNight;\n' +
      sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * (0.28 + 0.50 * uNight);',
      );
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'lantern-signs';
  return { mesh, material, texture, count: jobs.length, entries };
}
