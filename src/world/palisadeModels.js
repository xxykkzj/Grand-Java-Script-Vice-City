/**
 * Neon Coast — Palisade Heights: Landmark & Terrace Models (P1)
 *
 * Original procedural low-poly 1980s coastal cliffside resort architecture for
 * Palisade Heights (Concept 1): Lumina East Viaduct, Starlite Drive-In, Wave 86 FM
 * Observatory & Radio Mast, Cascada Cliffside Villas (3 variants), and terraced
 * limestone bluff & switchback kit.
 *
 * Interface (fixed by `docs/collab/briefs/PALISADE.md`):
 * - Exports one function per piece; every function returns:
 *   `{ solid, neon, colliders, glows, anchors }`
 *   - `solid` and `neon`: non-indexed `THREE.BufferGeometry` with `position`,
 *     `normal`, `color` attributes (no `uv`, no NaN, no pure `#ffffff`).
 *   - `colliders`: `[{ x0, x1, z0, z1, h }]` in the piece's local frame.
 *   - `glows`: `[[x, y, z, '#rrggbb', size]]` in the piece's local frame.
 *   - `anchors`: named points / rectangles / boxes in the piece's local frame.
 * - Local frame: origin `(0, 0, 0)` at the piece's footprint centre on its base
 *   level (`deck top y = 0` for viaduct pieces); `+Z` meaning is stated on every
 *   piece below.
 * - Determinism: identical `(seed, ...)` always produces identical geometry,
 *   colliders, glows, and anchors.
 *
 * Export                        | +Z Faces                 | Budget (solid / neon)
 * ------------------------------|--------------------------|----------------------
 * viaductSegment(seed)          | South / open sea         | ≤ 2,500 / 300
 * viaductArch(seed)             | South / open sea         | ≤ 2,500 / 300
 * driveInScreen(seed)           | Parking amphitheatre     | set ≤ 4,000 / 800
 * driveInKiosk(seed)            | Parking lot / screen     | (combined with screen
 * speakerPost(seed)             | Drive-In screen          |  & kiosk)
 * observatory(seed)             | Cliff edge / sunset sea  | set ≤ 5,000 / 600
 * radioMast(seed)               | Cliff edge / sea         | (combined with obs.)
 * cliffVilla(seed, variant)     | Sea / cliff drop-off     | ≤ 3,500 / 400 each
 * retainingWall(seed, l, h)     | Outward / downhill sea   | ≤ 1,500 total
 * grandStair(seed, rise)        | Downhill / sea (up = -Z) | ≤ 1,500 total
 * hairpinBarrier(seed, length)  | Outward / cliff edge     | ≤ 1,500 total
 * overlookDeck(seed)            | Sea / scenic vista       | ≤ 1,500 total
 * terracePalm(seed)             | Sea / coastal breeze     | ≤ 1,500 total
 * cliffFace(seed, l, h)         | Seaward bluff face       | ≤ 2,000 per 20 m
 */

import * as THREE from 'three';
import { box, cyl, merge } from './detail.js';
import { tint, rng, clamp, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

// ---------------------------------------------------------------------------
// Palette — 1980s glitzy cliffside resort: chalk limestone, pastel stucco,
// turquoise infinity pools, brushed chrome, hot-pink & cyan night neon.
// Pure `#ffffff` is never used (reserved for repaint shaders).
// ---------------------------------------------------------------------------
const C = {
  // Limestone & coastal concrete
  cream:      '#f5efe3',
  offwhite:   '#f2ece6',
  stucco:     '#efe5d4',
  stuccoDk:   '#dfd2be',
  limeTop:    '#efe7d8',
  limeLight:  '#e4d9c6',
  limeMid:    '#cfc2ac',
  limeShade:  '#b4a690',
  limeDark:   '#8f8372',
  wetRock:    '#6b675f',
  concrete:   '#d6cfc3',
  concreteDk: '#aea79c',
  asphalt:    '#2c2b36',
  asphaltLt:  '#3f3e4d',
  laneYellow: '#ffd35a',
  laneWhite:  '#f1ece2',

  // Pastels & architectural accents
  coral:      '#f48882',
  coralDeep:  '#e25e68',
  coralSoft:  '#f9b9b2',
  peach:      '#f7c598',
  terracotta: '#d47452',
  mint:       '#99e2cb',
  teal:       '#22c4ba',
  tealDeep:   '#178e8c',
  lavender:   '#cdbbf0',
  butter:     '#f7e3a1',

  // Metals, glass, timber, pool & foliage
  chrome:     '#d9e2ec',
  steel:      '#9fa8b8',
  steelDk:    '#575e70',
  iron:       '#2a2838',
  ink:        '#1d1b2c',
  glass:      '#1e4560',
  glassLt:    '#5da8c4',
  glassSea:   '#3b8aa3',
  wood:       '#946744',
  woodLt:     '#ba8b60',
  woodDk:     '#5e3e27',
  pool:       '#1fd6dc',
  poolDeep:   '#129db0',
  poolTile:   '#72e8e6',
  palmA:      '#2c8f58',
  palmB:      '#42ab6b',
  palmC:      '#5bc27b',
  trunkA:     '#967558',
  trunkB:     '#7c5e44',
  soil:       '#694e38',
  bloomPink:  '#ff54a4',
  bloomCoral: '#ff7b66',

  // Emissive neon & night accents
  neonPink:   '#ff2bd1',
  neonCyan:   '#18f0ff',
  neonCoral:  '#ff5f87',
  neonGold:   '#ffd75e',
  neonAmber:  '#ffcf7a',
  neonPool:   '#3ef6ff',
  neonWarm:   '#ffe0a0',
  aviRed:     '#ff2030',
  navCyan:    '#2ee6ff',
};

// ---------------------------------------------------------------------------
// Internal geometry & determinism helpers
// ---------------------------------------------------------------------------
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

function finalize(solidParts, neonParts, colliders, glows, anchors) {
  return {
    solid: solidParts.length ? merge(solidParts) : emptyGeom(),
    neon: neonParts.length ? merge(neonParts) : emptyGeom(),
    colliders,
    glows,
    anchors,
  };
}

// Oriented 3D rectangular beam connecting A -> B (12 tris, pure rotation, valid outward normals).
function beam(ax, ay, az, bx, by, bz, w, d, hex) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return null;
  const g = new THREE.BoxGeometry(w, len, d);
  _DIR.set(dx / len, dy / len, dz / len);
  if (_DIR.y < -0.9999) {
    g.rotateX(PI);
  } else {
    _QUAT.setFromUnitVectors(_UP, _DIR);
    g.applyQuaternion(_QUAT);
  }
  g.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  return tint(g, hex);
}

function addBeam(parts, ax, ay, az, bx, by, bz, w, d, hex) {
  const b = beam(ax, ay, az, bx, by, bz, w, d, hex);
  if (b) parts.push(b);
}

// Tapered prism resting at yBot (top scaled by kx, kz > 0.05 for clean normals).
function frustum(w, h, d, x, yBot, z, hex, kx = 0.7, kz = 0.7) {
  return shaped(w, h, d, x, yBot + h * 0.5, z, hex, (lx, ly, lz) => [
    ly > 0 ? lx * kx : lx,
    ly,
    ly > 0 ? lz * kz : lz,
  ]);
}

// Chamfered Jersey-style barrier running along X (wider at bottom, asymmetric top shift optional).
function barrierRunX(len, h, wBot, wTop, x, yBot, z, zShiftTop, hex) {
  const k = wTop / wBot;
  return shaped(len, h, wBot, x, yBot + h * 0.5, z, hex, (lx, ly, lz) => [
    lx,
    ly,
    ly > 0 ? lz * k + zShiftTop : lz,
  ]);
}

// Art-Deco palm-motif viaduct lamp post at (x, yBase, z), bracket arm reaching toward zSign (-1 or +1).
function pushViaductLamp(solid, neon, glows, x, yBase, z, zInwardSign, accentHex) {
  // Base plinth & fluted pole
  solid.push(
    box(0.42, 0.24, 0.42, x, yBase + 0.12, z, C.concreteDk),
    cyl(0.08, 0.12, 4.4, 6, x, yBase + 2.4, z, C.iron),
    cyl(0.14, 0.15, 0.22, 6, x, yBase + 1.25, z, accentHex),
    cyl(0.12, 0.13, 0.22, 6, x, yBase + 3.9, z, accentHex)
  );
  // Splayed palm-frond Deco bracket reaching inward over carriageway
  const armZ = z + zInwardSign * 0.85;
  addBeam(solid, x, yBase + 4.35, z, x, yBase + 4.95, armZ, 0.1, 0.1, C.tealDeep);
  addBeam(solid, x, yBase + 3.85, z, x, yBase + 4.6, z + zInwardSign * 0.55, 0.08, 0.08, accentHex);
  // Small decorative palm-fin crest on the outer side
  addBeam(solid, x, yBase + 4.35, z, x, yBase + 4.82, z - zInwardSign * 0.36, 0.07, 0.07, accentHex);
  // Lantern hood & glowing warm globe
  solid.push(cyl(0.14, 0.32, 0.18, 6, x, yBase + 4.96, armZ, C.iron));
  neon.push(box(0.30, 0.24, 0.30, x, yBase + 4.76, armZ, C.neonAmber));
  glows.push([x, yBase + 4.72, armZ, C.neonAmber, 5.5]);
}

// ===========================================================================
// 1. VIADUCT SEGMENT — 20 m twin-arch deck segment, 18 m wide, deck top y = 0
// Local frame: origin at footprint centre, deck top at y = 0, road along X
// (x in [-10, +10]), width across Z (z in [-9, +9]).
// +Z faces south toward Coral Beach / the open sea.
// ===========================================================================
export function viaductSegment(seed = 0) {
  const r = seeded(0x7101, seed);
  const accent = pick(r, [C.teal, C.coral, C.mint]);
  const neonMain = r() < 0.5 ? C.neonCyan : C.neonPink;
  const neonAlt = neonMain === C.neonCyan ? C.neonPink : C.neonCyan;

  const solid = [];
  const neon = [];
  const glows = [];

  // Main asphalt carriageway slab (20 m long, 18 m wide, top at y = 0)
  solid.push(box(20.0, 0.38, 18.0, 0, -0.19, 0, C.asphalt));
  // Structural box-girder belly beneath deck
  solid.push(box(20.0, 0.72, 16.6, 0, -0.74, 0, C.concrete));

  // Road markings (raised 0.015 m above deck y = 0, zero z-fighting)
  solid.push(
    box(20.0, 0.03, 0.14, 0, 0.015, -0.22, C.laneYellow),
    box(20.0, 0.03, 0.14, 0, 0.015, 0.22, C.laneYellow),
    box(20.0, 0.03, 0.14, 0, 0.015, -6.55, C.laneWhite),
    box(20.0, 0.03, 0.14, 0, 0.015, 6.55, C.laneWhite)
  );
  for (const dx of [-7.5, -2.5, 2.5, 7.5]) {
    solid.push(
      box(2.6, 0.03, 0.13, dx, 0.015, -3.5, C.laneWhite),
      box(2.6, 0.03, 0.13, dx, 0.015, 3.5, C.laneWhite)
    );
  }

  // Raised pedestrian walkways, chamfered Art-Deco parapets & teal accent rails
  for (const s of [-1, 1]) {
    // Walk curb (z = ±7.85, top y = 0.22)
    solid.push(box(20.0, 0.24, 2.2, 0, 0.10, s * 7.9, C.cream));
    // Lower chamfered parapet wall & top Deco coping rail
    solid.push(barrierRunX(20.0, 0.82, 0.56, 0.36, 0, 0.22, s * 8.68, s * 0.06, C.stucco));
    solid.push(box(20.0, 0.12, 0.44, 0, 1.08, s * 8.72, C.cream));
    // Pastel accent band along outer concrete fascia
    solid.push(box(20.0, 0.22, 0.14, 0, -0.42, s * 8.98, accent));
    // Continuous neon fascia tube on the outer seaward/bayward skirt
    neon.push(box(20.0, 0.12, 0.12, 0, -0.18, s * 9.06, neonMain));

    // Stepped Art-Deco parapet piers (half-piers at x = ±9.65 so tiled segments merge cleanly, full pier at x = 0)
    solid.push(
      box(1.1, 1.28, 0.74, 0, 0.72, s * 8.72, C.cream),
      box(0.84, 0.26, 0.56, 0, 1.48, s * 8.72, accent),
      box(0.7, 1.18, 0.68, -9.65, 0.68, s * 8.72, C.cream),
      box(0.7, 1.18, 0.68, 9.65, 0.68, s * 8.72, C.cream)
    );
    // Vertical neon accent bar on centre pier
    neon.push(box(0.14, 0.92, 0.12, 0, 0.82, s * 9.10, neonAlt));
  }

  // Twin-arch concrete substructure (two 9.2 m arches centred at x = -5 and x = +5)
  // Three pier lines across Z (z = -7.2, 0, +7.2) with seabed footings reaching y = -8.0
  const pierSpecs = [
    { x: -9.6, w: 0.8 }, // west half-pier (meets neighbouring east half-pier)
    { x: 0.0,  w: 1.5 }, // central full pier
    { x: 9.6,  w: 0.8 }, // east half-pier
  ];
  for (const p of pierSpecs) {
    // Upper transverse pier cap beam
    solid.push(box(p.w + 0.15, 0.65, 16.4, p.x, -1.35, 0, C.stuccoDk));
    for (const pz of [-6.8, 0, 6.8]) {
      // Main pier column down to y = -8.0
      solid.push(box(p.w, 6.5, 1.8, p.x, -4.75, pz, C.concrete));
      // Wave-cut concrete collar footing
      solid.push(box(p.w + 0.36, 1.4, 2.3, p.x, -6.8, pz, C.concreteDk));
    }
    // Arch cross-bracing tie beam between columns
    solid.push(box(p.w * 0.85, 0.55, 14.0, p.x, -4.6, 0, C.stuccoDk));
  }

  // Twin parabolic arch ribs (5 segments per arch × 2 arches × 3 rib lines = 30 beams)
  const archSpan = 8.5; // clear half-span between piers
  const segs = 5;
  for (const cx of [-5.0, 5.0]) {
    for (let i = 0; i < segs; i++) {
      const t0 = -1 + (2 * i) / segs;
      const t1 = -1 + (2 * (i + 1)) / segs;
      const x0 = cx + t0 * (archSpan * 0.5);
      const x1 = cx + t1 * (archSpan * 0.5);
      const y0 = -1.25 - 3.1 * t0 * t0;
      const y1 = -1.25 - 3.1 * t1 * t1;
      for (const rz of [-6.8, 0, 6.8]) {
        addBeam(solid, x0, y0, rz, x1, y1, rz, 0.65, 1.25, C.stucco);
      }
      // Spandrel strut tying arch haunch up to box girder
      if (i === 1 || i === 3) {
        const xm = (x0 + x1) * 0.5;
        const ym = (y0 + y1) * 0.5;
        const sh = Math.max(0.3, -1.05 - ym);
        for (const rz of [-6.8, 6.8]) {
          solid.push(box(0.42, sh, 0.9, xm, ym + sh * 0.5, rz, C.stuccoDk));
        }
      }
    }
  }

  // Two palm-motif Art-Deco viaduct lamps at x = 0, z = ±8.65
  pushViaductLamp(solid, neon, glows, 0, 1.05, -8.65, 1, accent);
  pushViaductLamp(solid, neon, glows, 0, 1.05, 8.65, -1, accent);

  const colliders = [
    { x0: -10.0, x1: 10.0, z0: -9.0, z1: -8.15, h: 1.25 },
    { x0: -10.0, x1: 10.0, z0: 8.15, z1: 9.0, h: 1.25 },
  ];

  const anchors = {
    deckY: 0,
    length: 20,
    width: 18,
    laneWidth: 14,
    westSeam: [-10, 0, 0],
    eastSeam: [10, 0, 0],
    lamps: [[0, 5.8, -7.8], [0, 5.8, 7.8]],
  };

  return finalize(solid, neon, colliders, glows, anchors);
}

// ===========================================================================
// 2. VIADUCT ARCH — 40 m boat-channel arch span (6.5 m clear headroom below)
// Local frame: origin at footprint centre, deck top at y = 0 (matches
// viaductSegment so segments tile seamlessly end-to-end when elevated over
// the channel; arch soffit crown sits at y = -0.85 with piers extending down
// to y = -9.5, giving >= 6.5 m clear water headroom above y = -7.35).
// +Z faces south toward Coral Beach / the open sea.
// ===========================================================================
export function viaductArch(seed = 0) {
  const r = seeded(0x7202, seed);
  const accent = pick(r, [C.teal, C.coral]);
  const trim = accent === C.teal ? C.coral : C.teal;
  const neonA = C.neonPink;
  const neonB = C.neonCyan;

  const solid = [];
  const neon = [];
  const glows = [];

  // 40 m asphalt deck (x in [-20, +20], z in [-9, +9], top at y = 0)
  solid.push(box(40.0, 0.38, 18.0, 0, -0.19, 0, C.asphalt));
  // Slim tension box girder keeping maximum under-arch boat clearance
  solid.push(box(40.0, 0.48, 16.8, 0, -0.62, 0, C.concrete));

  // Road lane markings matching viaductSegment
  solid.push(
    box(40.0, 0.03, 0.14, 0, 0.015, -0.22, C.laneYellow),
    box(40.0, 0.03, 0.14, 0, 0.015, 0.22, C.laneYellow),
    box(40.0, 0.03, 0.14, 0, 0.015, -6.55, C.laneWhite),
    box(40.0, 0.03, 0.14, 0, 0.015, 6.55, C.laneWhite)
  );
  for (let dx = -17.5; dx <= 17.51; dx += 5.0) {
    solid.push(
      box(2.6, 0.03, 0.13, dx, 0.015, -3.5, C.laneWhite),
      box(2.6, 0.03, 0.13, dx, 0.015, 3.5, C.laneWhite)
    );
  }

  // Sidewalks, parapets & outer neon fascia tubes
  for (const s of [-1, 1]) {
    solid.push(
      box(40.0, 0.24, 2.2, 0, 0.10, s * 7.9, C.cream),
      barrierRunX(40.0, 0.82, 0.56, 0.36, 0, 0.22, s * 8.68, s * 0.06, C.stucco),
      box(40.0, 0.12, 0.44, 0, 1.08, s * 8.72, C.cream),
      box(40.0, 0.22, 0.14, 0, -0.42, s * 8.98, accent)
    );
    neon.push(box(40.0, 0.12, 0.12, 0, -0.18, s * 9.06, neonB));
  }

  // Channel gateway piers at x = ±18.4 (33.8 m clear navigable channel between inner pier faces)
  for (const sx of [-1, 1]) {
    const px = sx * 18.4;
    // Submerged timber-and-concrete boat fender collar (reaches y = -9.5)
    solid.push(
      box(3.1, 8.8, 19.6, px, -5.1, 0, C.concrete),
      box(3.6, 1.8, 20.6, px, -7.8, 0, C.concreteDk),
      box(3.8, 0.45, 20.8, px, -6.9, 0, C.iron) // rubber boat-fender bumper band
    );
    // Stepped Art-Deco gateway pylons rising on both outer sides of the deck
    for (const sz of [-1, 1]) {
      const pz = sz * 9.35;
      solid.push(
        box(2.6, 4.8, 1.6, px, 2.2, pz, C.cream),
        box(2.1, 3.2, 1.3, px, 5.8, pz, C.stucco),
        box(1.5, 2.0, 1.0, px, 8.2, pz, accent),
        frustum(1.2, 1.4, 0.85, px, 9.2, pz, trim, 0.35, 0.4),
        // Deco fins on pylon outer face
        box(0.32, 6.2, 0.35, px, 4.4, pz + sz * 0.86, trim)
      );
      neon.push(
        box(0.18, 6.0, 0.14, px, 4.5, pz + sz * 1.06, neonA),
        box(0.32, 0.32, 0.32, px, 10.76, pz, C.aviRed)
      );
      glows.push([px, 10.8, pz, C.aviRed, 3.8]);
    }
  }

  // Sculpted under-deck boat-channel arch ribs (soffit crown at y = -0.85, springing down to y = -5.6 at piers)
  const underSegs = 10;
  for (let i = 0; i < underSegs; i++) {
    const t0 = -1 + (2 * i) / underSegs;
    const t1 = -1 + (2 * (i + 1)) / underSegs;
    const x0 = t0 * 17.0;
    const x1 = t1 * 17.0;
    const y0 = -0.88 - 4.4 * Math.pow(Math.abs(t0), 2.4);
    const y1 = -0.88 - 4.4 * Math.pow(Math.abs(t1), 2.4);
    for (const rz of [-7.8, 7.8]) {
      addBeam(solid, x0, y0, rz, x1, y1, rz, 0.72, 1.15, C.stucco);
    }
  }

  // Iconic twin overhead Art-Deco tied-arch steel ribs spanning x = -18..+18 (peak y = +8.6)
  const overSegs = 12;
  const neonSegs = 4;
  for (const sz of [-1, 1]) {
    const az = sz * 8.95;
    for (let i = 0; i < overSegs; i++) {
      const t0 = -1 + (2 * i) / overSegs;
      const t1 = -1 + (2 * (i + 1)) / overSegs;
      const x0 = t0 * 18.0;
      const x1 = t1 * 18.0;
      const y0 = 1.0 + 7.5 * (1 - t0 * t0);
      const y1 = 1.0 + 7.5 * (1 - t1 * t1);
      addBeam(solid, x0, y0, az, x1, y1, az, 0.68, 0.72, accent);
      // Vertical steel suspender hangers down to the parapet
      if (i > 0 && i < overSegs) {
        const hx = x0;
        const hy = y0;
        if (hy > 1.8) {
          solid.push(cyl(0.07, 0.07, hy - 1.05, 5, hx, 1.05 + (hy - 1.05) * 0.5, az, C.chrome));
        }
      }
    }
    // Outer neon spine tube hugging the overhead arch curve (6 clean chords per arch)
    for (let i = 0; i < neonSegs; i++) {
      const t0 = -1 + (2 * i) / neonSegs;
      const t1 = -1 + (2 * (i + 1)) / neonSegs;
      const x0 = t0 * 18.0;
      const x1 = t1 * 18.0;
      const y0 = 1.0 + 7.5 * (1 - t0 * t0);
      const y1 = 1.0 + 7.5 * (1 - t1 * t1);
      addBeam(neon, x0, y0 + 0.44, az + sz * 0.14, x1, y1 + 0.44, az + sz * 0.14, 0.14, 0.14, neonA);
    }
  }

  // Overhead lateral Deco wind-bracing crossbars between the twin arches (y > 6.5 — high road clearance)
  for (const bx of [-8.0, -3.5, 0, 3.5, 8.0]) {
    const t = bx / 18.0;
    const by = 1.0 + 7.5 * (1 - t * t);
    solid.push(box(0.55, 0.45, 17.8, bx, by, 0, C.cream));
    if (bx === 0) {
      // Central sunburst medallion crest on the overhead crown
      solid.push(box(1.1, 1.1, 1.2, 0, by + 0.55, 0, trim));
      neon.push(box(0.32, 0.32, 18.2, 0, by + 0.42, 0, neonB));
      glows.push([0, by + 0.7, 0, neonB, 4.8]);
    }
  }

  // Centre channel navigation clearance lights under the crown soffit (for boats below)
  neon.push(box(0.55, 0.24, 17.4, 0, -1.05, 0, C.navCyan));
  for (const sz of [-1, 1]) {
    glows.push([0, -1.15, sz * 8.9, C.navCyan, 4.5]);
  }

  // 4 palm-motif deck lamps (at x = ±9)
  for (const lx of [-9.0, 9.0]) {
    pushViaductLamp(solid, neon, glows, lx, 1.05, -8.65, 1, accent);
    pushViaductLamp(solid, neon, glows, lx, 1.05, 8.65, -1, accent);
  }

  const colliders = [
    { x0: -20.0, x1: 20.0, z0: -9.0, z1: -8.15, h: 1.25 },
    { x0: -20.0, x1: 20.0, z0: 8.15, z1: 9.0, h: 1.25 },
    { x0: -19.8, x1: -17.0, z0: -10.2, z1: -8.5, h: 10.6 },
    { x0: -19.8, x1: -17.0, z0: 8.5, z1: 10.2, h: 10.6 },
    { x0: 17.0, x1: 19.8, z0: -10.2, z1: -8.5, h: 10.6 },
    { x0: 17.0, x1: 19.8, z0: 8.5, z1: 10.2, h: 10.6 },
  ];

  const anchors = {
    deckY: 0,
    length: 40,
    width: 18,
    soffitY: -0.88,
    clearHeight: 6.5,
    channelX0: -16.8,
    channelX1: 16.8,
    westSeam: [-20, 0, 0],
    eastSeam: [20, 0, 0],
  };

  return finalize(solid, neon, colliders, glows, anchors);
}

// ===========================================================================
// 3. DRIVE-IN SCREEN — Starlite Drive-In 26 m × 14 m outdoor cinema tower
// Local frame: origin at footprint centre on ground y = 0.
// +Z faces the parking amphitheatre / audience (screen face normal = +Z).
// ===========================================================================
export function driveInScreen(seed = 0) {
  const r = seeded(0x7303, seed);
  const finA = pick(r, [C.teal, C.coral, C.mint]);
  const finB = finA === C.teal ? C.coral : C.teal;
  const neonA = C.neonPink;
  const neonB = C.neonCyan;

  const solid = [];
  const neon = [];
  const glows = [];

  // Ground stage plinth & Deco apron (y = 0..5.2)
  solid.push(
    box(26.4, 0.7, 3.1, 0, 0.35, -0.35, C.concreteDk),
    box(26.2, 4.4, 2.2, 0, 2.9, -0.35, C.stucco),
    // Recessed pastel marquee frieze panel across the lower front
    box(24.0, 2.2, 0.32, 0, 3.1, 0.78, C.ink),
    box(23.4, 1.75, 0.24, 0, 3.1, 0.90, C.cream),
    // Horizontal teal/coral Deco speed-stripes flanking the apron
    box(26.2, 0.26, 2.34, 0, 1.35, -0.35, finA),
    box(26.2, 0.26, 2.34, 0, 4.85, -0.35, finB)
  );

  // Twin monumental stepped Art-Deco pylon towers framing the 26 m screen (x = ±14.4)
  for (const s of [-1, 1]) {
    const px = s * 14.35;
    solid.push(
      box(2.7, 0.72, 3.25, px, 0.36, -0.2, C.concreteDk),
      box(2.5, 19.9, 2.8, px, 10.67, -0.2, C.cream),
      box(1.9, 2.2, 2.3, px, 21.6, -0.2, C.stucco),
      frustum(1.4, 1.8, 1.7, px, 22.7, -0.2, finA, 0.4, 0.45),
      // Swept outer wing fins (3 stepped vertical speed blades)
      box(1.2, 14.5, 0.5, px + s * 1.45, 12.2, 0.3, finA),
      box(0.85, 11.2, 0.42, px + s * 2.15, 13.0, 0.2, finB),
      box(0.55, 7.6, 0.34, px + s * 2.68, 13.8, 0.1, C.butter),
      // Vertical Deco relief rib facing +Z
      box(0.45, 18.0, 0.32, px, 11.8, 1.24, finB)
    );
    // Vertical pylon neon tubes + crown beacon
    neon.push(
      box(0.16, 17.6, 0.14, px, 11.8, 1.44, neonA),
      box(0.14, 13.8, 0.14, px + s * 1.85, 12.4, 0.62, neonB),
      box(0.32, 0.32, 0.32, px, 24.66, -0.2, neonA)
    );
    glows.push([px, 24.7, -0.2, neonA, 5.2]);
  }

  // Screen backing structure & dark shadowbox bezel
  // Screen face rectangle: width 26 m (x in [-13, 13]), height 14 m (y in [5.6, 19.6]), front z = 0.62
  solid.push(
    // Heavy rear housing box behind screen
    box(26.6, 14.6, 1.4, 0, 12.6, -0.25, C.stuccoDk),
    // Matte off-white fallback projection face (T-025 paints canvas right at z = 0.62)
    box(26.0, 14.0, 0.16, 0, 12.6, 0.50, C.offwhite),
    // Deep navy bezel rails framing all 4 edges cleanly outside [-13..13] x [5.6..19.6]
    box(27.2, 0.68, 0.85, 0, 5.26, 0.75, C.ink),
    box(27.2, 0.68, 0.85, 0, 19.94, 0.75, C.ink),
    box(0.62, 14.0, 0.85, -13.31, 12.6, 0.75, C.ink),
    box(0.62, 14.0, 0.85, 13.31, 12.6, 0.75, C.ink)
  );

  // Neon screen-frame border tubes (outer perimeter of bezel)
  neon.push(
    box(27.6, 0.16, 0.16, 0, 4.95, 1.24, neonB),
    box(27.6, 0.16, 0.16, 0, 20.28, 1.24, neonA),
    box(0.16, 15.2, 0.16, -13.68, 12.6, 1.24, neonB),
    box(0.16, 15.2, 0.16, 13.68, 12.6, 1.24, neonB)
  );

  // Iconic 1980s Neon Sunburst Crown above the top bezel (y = 20.3..24.6)
  solid.push(
    box(15.6, 0.9, 1.1, 0, 20.75, 0.1, C.cream),
    box(10.8, 0.85, 0.9, 0, 21.6, 0.1, finA),
    box(6.0, 0.85, 0.75, 0, 22.4, 0.1, finB),
    // Central geometric star-disc hub
    cyl(1.15, 1.15, 0.55, 8, 0, 22.2, 0.45, C.cream, PI / 2, 0)
  );
  // 9 radiating sunburst rays (alternating solid fins & glowing neon tubes)
  for (let i = -4; i <= 4; i++) {
    const ang = i * 0.25;
    const len = i === 0 ? 3.5 : Math.abs(i) % 2 === 0 ? 3.0 : 2.35;
    const x0 = Math.sin(ang) * 1.0;
    const y0 = 21.8 + Math.cos(ang) * 0.7;
    const x1 = Math.sin(ang) * (1.0 + len);
    const y1 = 21.8 + Math.cos(ang) * (0.7 + len);
    addBeam(solid, x0, y0, 0.25, x1, y1, 0.25, 0.28, 0.22, i % 2 === 0 ? C.butter : C.coralSoft);
    addBeam(neon, x0, y0, 0.48, x1, y1, 0.48, 0.14, 0.14, i % 2 === 0 ? C.neonGold : neonA);
  }
  neon.push(cyl(0.65, 0.65, 0.22, 8, 0, 22.2, 0.78, C.neonGold, PI / 2, 0));
  glows.push([0, 22.4, 1.0, C.neonGold, 7.0]);

  // Lower apron uplights & marquee glow strip
  neon.push(box(23.6, 0.14, 0.14, 0, 4.05, 1.08, C.neonGold));
  for (const gx of [-9.5, 0, 9.5]) {
    glows.push([gx, 4.8, 1.5, neonB, 5.2]);
  }

  // Rear steel A-frame wind bracing truss (visible from upper switchbacks!)
  for (const bx of [-10.0, -3.5, 3.5, 10.0]) {
    // Concrete rear anchor footing at z = -5.0
    solid.push(box(1.1, 0.7, 1.2, bx, 0.35, -5.0, C.concreteDk));
    // Main diagonal A-frame leg up to upper screen truss
    addBeam(solid, bx, 0.5, -5.0, bx, 18.6, -0.95, 0.32, 0.32, C.steel);
    // Mid horizontal tie & secondary diagonal strut
    addBeam(solid, bx, 9.5, -3.0, bx, 9.5, -0.95, 0.22, 0.22, C.steelDk);
    addBeam(solid, bx, 0.5, -5.0, bx, 9.5, -0.95, 0.20, 0.20, C.steelDk);
  }
  // Horizontal rear girder ties connecting the 4 A-frames
  solid.push(
    box(20.6, 0.28, 0.28, 0, 9.5, -3.0, C.steel),
    box(20.6, 0.28, 0.28, 0, 14.5, -1.9, C.steel)
  );

  // Sample speaker-bay anchor coordinates across two sweeping amphitheatre rows in front (+Z)
  const speakerBays = [];
  for (const [rowZ, count, spread] of [[18, 5, 22], [28, 7, 30]]) {
    for (let i = 0; i < count; i++) {
      const u = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      speakerBays.push([Math.round(u * spread * 0.5 * 10) / 10, 0, rowZ + Math.round(u * u * 2.0 * 10) / 10]);
    }
  }

  const colliders = [
    { x0: -16.8, x1: 16.8, z0: -5.6, z1: 1.5, h: 24.5 },
  ];

  const anchors = {
    screenCentre: [0, 12.6, 0.62],
    screenRect: {
      center: [0, 12.6, 0.62],
      width: 26,
      height: 14,
      normal: [0, 0, 1],
      x0: -13,
      x1: 13,
      y0: 5.6,
      y1: 19.6,
      z: 0.62,
    },
    marquee: [0, 3.1, 1.05],
    speakerBays,
  };

  return finalize(solid, neon, colliders, glows, anchors);
}

// ===========================================================================
// 4. DRIVE-IN KIOSK — Retro Snack Bar & Milo's Upper Projection Booth
// Local frame: origin at footprint centre on ground y = 0.
// +Z faces the parking amphitheatre & screen (counters + projector ports face +Z).
// ===========================================================================
export function driveInKiosk(seed = 0) {
  const r = seeded(0x7404, seed);
  const bodyHex = pick(r, [C.cream, C.stucco, '#f7ece0']);
  const accent = pick(r, [C.coral, C.teal]);
  const trim = accent === C.coral ? C.teal : C.coral;
  const neonA = C.neonPink;
  const neonB = C.neonCyan;

  const solid = [];
  const neon = [];
  const glows = [];

  // Raised terrazzo service pad (extends forward under the canopy)
  solid.push(box(11.6, 0.16, 8.6, 0, 0.08, 0.8, C.concrete));

  // Ground-floor Snack Bar volume (10.4 × 3.4 × 5.4, z in [-2.8, +2.6])
  solid.push(
    box(10.4, 3.35, 5.4, 0, 1.83, -0.1, bodyHex),
    // Lower pastel wainscoting band
    box(10.52, 1.05, 5.52, 0, 0.68, -0.1, accent),
    box(10.56, 0.14, 5.56, 0, 1.24, -0.1, trim)
  );

  // Sweeping cantilevered Googie/Deco canopy roof over the +Z customer apron
  solid.push(
    shaped(12.2, 0.42, 8.2, 0, 3.68, 1.0, C.cream, (lx, ly, lz) => [
      lx,
      ly + (lz > 0 ? 0.34 : 0),
      lz,
    ]),
    // Teal underside soffit fascia & pastel roof trim
    box(12.26, 0.16, 0.22, 0, 3.96, 5.05, trim),
    box(0.22, 0.16, 8.2, -6.08, 3.78, 1.0, trim),
    box(0.22, 0.16, 8.2, 6.08, 3.78, 1.0, trim)
  );

  // Angled chrome/teal V-columns supporting the front canopy corners
  for (const sx of [-1, 1]) {
    addBeam(solid, sx * 5.2, 0.16, 4.4, sx * 5.5, 3.85, 4.75, 0.18, 0.18, trim);
    addBeam(solid, sx * 5.2, 0.16, 4.4, sx * 4.7, 3.85, 4.75, 0.14, 0.14, C.chrome);
  }

  // Twin recessed snack counter service bays on +Z (x = -2.4 and +2.4)
  for (const cx of [-2.45, 2.45]) {
    // Dark service opening + warm lit interior counter back
    solid.push(
      box(3.2, 1.45, 0.24, cx, 2.15, 2.58, C.ink),
      box(3.5, 0.14, 0.64, cx, 1.38, 2.86, C.chrome), // stainless order shelf
      // Blank menu board above counter
      box(2.6, 0.56, 0.10, cx, 3.12, 2.66, C.iron)
    );
    // Striped retro mini-awning over each counter window
    for (let i = 0; i < 5; i++) {
      const sw = 3.3 / 5;
      solid.push(
        box(sw + 0.01, 0.08, 0.85, cx - 1.65 + sw * (i + 0.5), 2.94, 2.96, i % 2 === 0 ? accent : C.cream, 0.28)
      );
    }
    // Warm lit service window interior
    neon.push(box(2.9, 1.15, 0.08, cx, 2.15, 2.68, C.neonWarm));
    glows.push([cx, 2.25, 3.15, C.neonWarm, 4.2]);
  }

  // Central condiment & napkin bar between the two windows
  solid.push(
    box(1.25, 1.05, 0.62, 0, 0.68, 2.92, C.stuccoDk),
    box(1.32, 0.10, 0.68, 0, 1.22, 2.92, C.chrome),
    cyl(0.08, 0.08, 0.28, 6, -0.32, 1.38, 2.92, C.coralDeep),
    cyl(0.08, 0.08, 0.28, 6, 0.0, 1.38, 2.92, C.butter),
    cyl(0.08, 0.08, 0.28, 6, 0.32, 1.38, 2.92, C.teal)
  );

  // Side staff entry door (on -X flank)
  solid.push(
    box(0.18, 2.2, 1.1, -5.22, 1.26, -0.6, C.iron),
    box(0.12, 0.8, 0.72, -5.28, 1.68, -0.6, C.glassLt)
  );

  // Upper level: Milo's stepped-back Projection Booth (5.8 × 2.3 × 3.8, y = 3.85..6.15)
  solid.push(
    box(5.8, 2.25, 3.8, 0, 4.95, -0.45, bodyHex),
    box(6.2, 0.26, 4.2, 0, 6.18, -0.45, accent),
    // Rooftop Art-Deco vertical tail-fin sign pylon (no text)
    shaped(0.45, 2.1, 3.2, 0, 7.25, -0.2, trim, (lx, ly, lz) => [
      lx,
      ly + (lz > 0 ? 0.35 : -0.15),
      lz * (ly > 0 ? 0.72 : 1),
    ]),
    // Projection slit dark glass bezel facing +Z
    box(4.6, 0.92, 0.24, 0, 5.1, 1.44, C.ink),
    // Twin brass/chrome 35mm projector lens hoods peeking through ports
    cyl(0.22, 0.26, 0.34, 8, -1.1, 5.1, 1.54, C.steelDk, PI / 2, 0),
    cyl(0.22, 0.26, 0.34, 8, 1.1, 5.1, 1.54, C.steelDk, PI / 2, 0),
    // Rooftop AC condenser box
    box(1.4, 0.65, 1.1, 2.1, 6.55, -1.2, C.steel)
  );

  // Neon fascia ribbon wrapping the cantilevered canopy + glowing projector lenses + roof fin trim
  neon.push(
    box(12.34, 0.14, 0.14, 0, 4.08, 5.14, neonA),
    box(0.14, 0.14, 8.2, -6.16, 3.92, 1.0, neonB),
    box(0.14, 0.14, 8.2, 6.16, 3.92, 1.0, neonB),
    cyl(0.16, 0.16, 0.12, 8, -1.1, 5.1, 1.72, neonB, PI / 2, 0),
    cyl(0.16, 0.16, 0.12, 8, 1.1, 5.1, 1.72, neonB, PI / 2, 0),
    box(0.54, 0.14, 2.4, 0, 8.28, 0.05, neonA)
  );

  // Night glows: projector lens beams + canopy corners + roof fin
  glows.push(
    [-1.1, 5.1, 1.85, neonB, 3.6],
    [1.1, 5.1, 1.85, neonB, 3.6],
    [0, 8.35, 0.6, neonA, 4.5],
    [-4.8, 3.65, 4.6, C.neonAmber, 3.8],
    [4.8, 3.65, 4.6, C.neonAmber, 3.8]
  );

  // Collider covers main kiosk footprint; front canopy apron (z = +2.8..+5.1) stays open for walking
  const colliders = [
    { x0: -5.3, x1: 5.3, z0: -2.9, z1: 2.75, h: 6.3 },
    { x0: -5.65, x1: -4.85, z0: 4.15, z1: 4.85, h: 3.9 },
    { x0: 4.85, x1: 5.65, z0: 4.15, z1: 4.85, h: 3.9 },
  ];

  const anchors = {
    door: [0, 0, 3.8],
    counter: [0, 1.25, 3.1],
    projectionPorts: [[-1.1, 5.1, 1.72], [1.1, 5.1, 1.72]],
    roofY: 6.3,
  };

  return finalize(solid, neon, colliders, glows, anchors);
}

// ===========================================================================
// 5. SPEAKER POST — Twin 1980s Drive-In Clip-On Window Speaker Post
// Local frame: origin at footprint centre on ground y = 0.
// +Z faces the Drive-In screen (cars park on -X and +X sides).
// ===========================================================================
export function speakerPost(seed = 0) {
  const r = seeded(0x7505, seed);
  const baseAccent = pick(r, [C.teal, C.coral, C.butter]);
  const beaconHex = r() < 0.5 ? C.neonCyan : C.neonAmber;

  const solid = [];
  const neon = [];
  const glows = [];

  // Cast concrete bumper base (protects pole from bumpers)
  solid.push(
    cyl(0.20, 0.26, 0.34, 8, 0, 0.17, 0, C.concrete),
    cyl(0.22, 0.23, 0.08, 8, 0, 0.28, 0, baseAccent),
    // Brushed chrome central standpipe
    cyl(0.042, 0.048, 0.96, 8, 0, 0.78, 0, C.chrome),
    // Retro trapezoidal central junction box
    shaped(0.28, 0.20, 0.18, 0, 1.22, 0, C.steelDk, (lx, ly, lz) => [
      ly > 0 ? lx * 0.85 : lx,
      ly,
      lz,
    ]),
    // Beacon hood cap
    cyl(0.07, 0.09, 0.05, 8, 0, 1.42, 0, C.iron)
  );

  // Twin hanging cast-aluminium clip-on car speakers (x = ±0.26)
  for (const s of [-1, 1]) {
    const sx = s * 0.25;
    // Cradle hook arm
    solid.push(box(0.18, 0.035, 0.04, s * 0.17, 1.22, 0, C.chrome));
    // Speaker housing tilted slightly outward on its hook
    solid.push(
      shaped(0.12, 0.24, 0.18, sx, 1.12, 0, C.steel, (lx, ly, lz) => [
        lx * (ly < 0 ? 0.82 : 1),
        ly,
        lz * (ly < 0 ? 0.88 : 1),
      ]),
      // Speaker grille face & volume dial
      box(0.025, 0.17, 0.13, sx + s * 0.06, 1.14, 0, C.ink),
      cyl(0.022, 0.022, 0.025, 6, sx + s * 0.065, 1.03, 0.04, C.chrome, 0, PI / 2),
      // Draped audio cord loop down to junction pole
      addCordSeg(sx, 0.99, 0, s * 0.14, 0.76, 0.04),
      addCordSeg(s * 0.14, 0.76, 0.04, s * 0.04, 1.12, 0.02)
    );
  }

  // Top glowing bay-number beacon lens
  neon.push(cyl(0.072, 0.078, 0.09, 8, 0, 1.36, 0, beaconHex));
  glows.push([0, 1.38, 0, beaconHex, 1.6]);

  const colliders = [
    { x0: -0.34, x1: 0.34, z0: -0.26, z1: 0.26, h: 1.45 },
  ];

  const anchors = {
    leftBay: [-2.2, 0, 0],
    rightBay: [2.2, 0, 0],
    beacon: [0, 1.38, 0],
  };

  return finalize(solid, neon, colliders, glows, anchors);
}

function addCordSeg(ax, ay, az, bx, by, bz) {
  return beam(ax, ay, az, bx, by, bz, 0.022, 0.022, C.iron);
}

// ===========================================================================
// 6. OBSERVATORY — Wave 86 FM Cliffside Broadcast Rotunda & Sunset Balcony
// Local frame: origin at footprint centre on summit terrace y = 0.
// +Z faces the cliff edge / sunset over Old Town & sea (cantilevered lookout
// balcony projects toward +Z; entrance portico faces -Z toward summit plaza).
// ===========================================================================
export function observatory(seed = 0) {
  const r = seeded(0x7606, seed);
  const accent = pick(r, [C.coral, C.coralDeep]);
  const trim = C.teal;
  const neonA = C.neonPink;
  const neonB = C.neonCyan;

  const solid = [];
  const neon = [];
  const glows = [];

  // Octagonal stepped limestone summit plinth (y = 0..1.2)
  solid.push(
    cyl(9.2, 9.8, 0.75, 12, 0, 0.375, 0, C.limeMid),
    cyl(8.4, 8.7, 0.45, 12, 0, 0.975, 0, C.cream)
  );

  // Main 12-sided Art-Deco white-and-coral broadcast rotunda drum (y = 1.2..6.8)
  solid.push(
    cyl(6.6, 6.75, 5.5, 12, 0, 3.95, 0, C.cream),
    // Recessed wraparound panoramic broadcast-studio glazing band
    cyl(6.82, 6.82, 2.35, 12, 0, 4.35, 0, C.glass),
    // Lower coral dado ring & upper cantilevered coral eyebrow cornice
    cyl(6.95, 7.05, 0.65, 12, 0, 1.55, 0, accent),
    cyl(7.55, 7.1, 0.55, 12, 0, 6.65, 0, C.cream),
    cyl(7.68, 7.62, 0.24, 12, 0, 6.92, 0, accent)
  );

  // 12 vertical stepped coral Art-Deco pilasters around the rotunda perimeter
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    const px = Math.sin(a) * 6.92;
    const pz = Math.cos(a) * 6.92;
    solid.push(box(0.58, 5.6, 0.68, px, 4.0, pz, accent, 0, a, 0));
    // Warm lit broadcast-studio window bays on the +Z sunset arc (facing sea)
    if (Math.cos(a) > 0.15) {
      const am = a + PI / 12;
      const wx = Math.sin(am) * 6.88;
      const wz = Math.cos(am) * 6.88;
      neon.push(box(1.75, 1.45, 0.12, wx, 4.45, wz, C.neonWarm, 0, am, 0));
    }
  }

  // Cantilevered sunset lookout balcony arc projecting toward +Z (deck top y = 3.2, radius 9.8)
  // Built from 7 radial deck wedges spanning angle -75° to +75° around +Z
  const balSegs = 7;
  const balY = 3.2;
  const balRIn = 6.5;
  const balROut = 9.8;
  for (let i = 0; i < balSegs; i++) {
    const a0 = -1.28 + (i / balSegs) * 2.56;
    const a1 = -1.28 + ((i + 1) / balSegs) * 2.56;
    const am = (a0 + a1) * 0.5;
    const chordOut = 2 * balROut * Math.sin((a1 - a0) * 0.5) + 0.15;
    const midR = (balRIn + balROut) * 0.5;
    const dx = Math.sin(am) * midR;
    const dz = Math.cos(am) * midR;
    // Deck slab segment
    solid.push(box(chordOut, 0.42, balROut - balRIn + 0.4, dx, balY - 0.21, dz, C.limeTop, 0, am, 0));
    // Outer glass & chrome balcony rail segment
    const rx = Math.sin(am) * (balROut - 0.18);
    const rz = Math.cos(am) * (balROut - 0.18);
    solid.push(
      box(chordOut, 0.62, 0.08, rx, balY + 0.45, rz, C.glassSea, 0, am, 0),
      box(chordOut + 0.05, 0.11, 0.16, rx, balY + 0.96, rz, C.chrome, 0, am, 0)
    );
    // Neon outer rim strip tracing the cantilevered balcony fascia
    neon.push(box(chordOut + 0.04, 0.14, 0.14, Math.sin(am) * (balROut + 0.06), balY - 0.24, Math.cos(am) * (balROut + 0.06), neonB, 0, am, 0));
    // Sculptural diagonal concrete cantilever struts underneath
    if (i % 2 === 0 || i === balSegs - 1) {
      addBeam(solid, Math.sin(am) * 6.4, 0.5, Math.cos(am) * 6.4, Math.sin(am) * 9.3, balY - 0.35, Math.cos(am) * 9.3, 0.48, 0.65, C.stuccoDk);
      // Chrome railing post
      solid.push(cyl(0.06, 0.06, 1.0, 6, rx, balY + 0.5, rz, C.chrome));
    }
  }
  // Two coin-telescope viewers on the lookout balcony pointing toward +Z sunset
  for (const tx of [-2.4, 2.4]) {
    const tz = 8.75;
    solid.push(
      cyl(0.10, 0.16, 1.15, 6, tx, balY + 0.575, tz, C.steelDk),
      cyl(0.11, 0.14, 0.62, 6, tx, balY + 1.24, tz + 0.08, C.chrome, PI / 2 - 0.12, 0)
    );
  }
  // Exterior side stairs on -X connecting ground terrace (y = 0) up to balcony (y = 3.2)
  const stSteps = 8;
  for (let i = 0; i < stSteps; i++) {
    const sy = ((i + 0.5) / stSteps) * balY;
    const sz = -2.4 + (i / stSteps) * 4.8;
    solid.push(box(2.0, 0.42, 0.72, -8.25, sy, sz, C.cream));
  }
  addBeam(solid, -9.2, 0.9, -2.6, -9.2, balY + 0.95, 2.4, 0.10, 0.10, C.chrome);

  // Ribbed Chrome Observatory Dome & Broadcast Cupola (y = 7.0..13.8)
  solid.push(
    // Stepped teal & cream dome collar drum
    cyl(5.65, 6.1, 1.1, 12, 0, 7.55, 0, trim),
    cyl(5.45, 5.65, 0.45, 12, 0, 8.32, 0, C.cream),
    // Multi-tier faceted chrome observatory dome (4 stacked frustum rings for clean curve)
    cyl(4.85, 5.45, 1.35, 12, 0, 9.22, 0, C.chrome),
    cyl(3.75, 4.85, 1.35, 12, 0, 10.57, 0, C.steel),
    cyl(2.25, 3.75, 1.15, 12, 0, 11.82, 0, C.chrome),
    cyl(0.85, 2.25, 0.75, 12, 0, 12.77, 0, C.steel),
    // Top cupola lantern & short broadcast spire stub
    cyl(0.65, 0.85, 0.55, 8, 0, 13.42, 0, accent),
    cyl(0.06, 0.16, 1.2, 6, 0, 14.3, 0, C.chrome)
  );
  // 8 raised Deco chrome dome ribs + crown neon ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    addBeam(solid, sa * 5.55, 8.5, ca * 5.55, sa * 3.85, 11.2, ca * 3.85, 0.24, 0.30, C.cream);
    addBeam(solid, sa * 3.85, 11.2, ca * 3.85, sa * 0.9, 13.1, ca * 0.9, 0.20, 0.24, C.cream);
    // Dome collar neon halo segments
    const aNext = ((i + 1) / 8) * PI * 2;
    addBeam(neon, sa * 6.05, 8.2, ca * 6.05, Math.sin(aNext) * 6.05, 8.2, Math.cos(aNext) * 6.05, 0.16, 0.16, neonA);
  }
  neon.push(cyl(0.76, 0.76, 0.34, 8, 0, 13.42, 0, neonB));
  glows.push([0, 13.6, 0, neonB, 5.8]);

  // Rear Entrance Portico on -Z (facing the summit plaza & helipad)
  solid.push(
    // Entry steps rising from y = 0 to plinth y = 1.2
    box(4.8, 0.4, 1.6, 0, 0.2, -9.5, C.limeLight),
    box(4.4, 0.8, 1.1, 0, 0.4, -8.8, C.limeTop),
    // Sweeping cantilevered Art-Deco entry marquee canopy
    box(5.6, 0.38, 3.2, 0, 4.35, -7.8, C.cream),
    box(5.74, 0.16, 3.34, 0, 4.62, -7.8, trim),
    // Twin pastel entry columns
    cyl(0.24, 0.28, 3.1, 8, -2.2, 2.7, -8.8, accent),
    cyl(0.24, 0.28, 3.1, 8, 2.2, 2.7, -8.8, accent),
    // Recessed double studio doors
    box(2.8, 2.7, 0.35, 0, 2.55, -6.75, C.ink),
    box(1.1, 2.35, 0.14, -0.62, 2.55, -6.92, C.glassLt),
    box(1.1, 2.35, 0.14, 0.62, 2.55, -6.92, C.glassLt)
  );
  neon.push(box(5.8, 0.16, 0.16, 0, 4.42, -9.45, neonA));
  glows.push(
    [-2.2, 4.1, -9.1, C.neonAmber, 4.0],
    [2.2, 4.1, -9.1, C.neonAmber, 4.0],
    [0, 3.3, 9.9, neonB, 5.5],
    [-6.6, 3.3, 7.2, neonA, 4.6],
    [6.6, 3.3, 7.2, neonA, 4.6]
  );

  // Colliders: rotunda core + outer balcony edge rails (balcony walk deck & -Z entry door apron stay clear)
  const colliders = [
    { x0: -6.8, x1: 6.8, z0: -6.8, z1: 6.8, h: 14.5 },
    { x0: -2.6, x1: -1.8, z0: -9.2, z1: -8.4, h: 4.6 },
    { x0: 1.8, x1: 2.6, z0: -9.2, z1: -8.4, h: 4.6 },
  ];

  const anchors = {
    balcony: [0, balY, 8.2],
    balconyYaw: 0,
    door: [0, 0, -10.4],
    doorYaw: PI,
    booth: [0, 1.2, 3.4],
    roofY: 14.5,
  };

  return finalize(solid, neon, colliders, glows, anchors);
}

// ===========================================================================
// 7. RADIO MAST — 26 m Wave 86 FM Broadcast Tower (red aviation lights +
//    top osprey-nest perch anchor for P2/T-026)
// Local frame: origin at footprint centre on ground y = 0.
// +Z faces the sea / cliff edge (relay dishes face +Z; equipment shed on -Z).
// ===========================================================================
export function radioMast(seed = 0) {
  const r = seeded(0x7707, seed);
  const ringA = C.neonPink;
  const ringB = C.neonCyan;
  const bandRed = C.coralDeep;
  const bandWhite = C.cream;

  const solid = [];
  const neon = [];
  const glows = [];

  // Stepped concrete foundation plinth (y = 0..0.75)
  solid.push(
    cyl(2.35, 2.65, 0.55, 8, 0, 0.275, 0, C.concreteDk),
    cyl(2.05, 2.2, 0.24, 8, 0, 0.67, 0, C.concrete)
  );

  // Compact broadcast transmitter equipment cabinet tucked on -Z
  solid.push(
    box(1.9, 1.75, 1.25, 0, 1.35, -1.65, C.stucco),
    box(2.0, 0.16, 1.35, 0, 2.28, -1.65, C.teal),
    box(1.1, 1.3, 0.12, 0, 1.3, -2.28, C.steelDk)
  );

  // Tapered 4-legged lattice steel broadcast tower (y = 0.7..24.6, 5 tiers × 4.78 m)
  const tiers = 5;
  const yStart = 0.7;
  const yTop = 24.6;
  const rBot = 1.55;
  const rTop = 0.42;

  const legAt = (t) => rBot + (rTop - rBot) * t;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

  for (let ti = 0; ti < tiers; ti++) {
    const t0 = ti / tiers;
    const t1 = (ti + 1) / tiers;
    const y0 = yStart + (yTop - yStart) * t0;
    const y1 = yStart + (yTop - yStart) * t1;
    const rr0 = legAt(t0);
    const rr1 = legAt(t1);
    const colHex = ti % 2 === 0 ? bandRed : bandWhite;
    const braceHex = ti % 2 === 0 ? C.coralSoft : C.steel;

    // 4 tapered corner legs
    for (const [cx, cz] of corners) {
      addBeam(solid, cx * rr0, y0, cz * rr0, cx * rr1, y1, cz * rr1, 0.16, 0.16, colHex);
    }
    // 4 horizontal tie collars + 4 single diagonal cross-braces per tier (alternating direction)
    for (let c = 0; c < 4; c++) {
      const [ax, az] = corners[c];
      const [bx, bz] = corners[(c + 1) % 4];
      addBeam(solid, ax * rr1, y1, az * rr1, bx * rr1, y1, bz * rr1, 0.11, 0.11, colHex);
      if ((ti + c) % 2 === 0) {
        addBeam(solid, ax * rr0, y0, az * rr0, bx * rr1, y1, bz * rr1, 0.08, 0.08, braceHex);
      } else {
        addBeam(solid, bx * rr0, y0, bz * rr0, ax * rr1, y1, az * rr1, 0.08, 0.08, braceHex);
      }
    }
  }

  // Three signature 1980s Wave 86 FM horizontal neon broadcast rings (y = 10.2, 15.0, 19.8)
  const ringSpecs = [
    { y: 10.26, rad: 2.35, hex: ringA },
    { y: 15.04, rad: 1.95, hex: ringB },
    { y: 19.82, rad: 1.55, hex: ringA },
  ];
  for (const rs of ringSpecs) {
    const sides = 6;
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * PI * 2;
      const a1 = ((i + 1) / sides) * PI * 2;
      addBeam(solid, Math.sin(a0) * rs.rad, rs.y, Math.cos(a0) * rs.rad, Math.sin(a1) * rs.rad, rs.y, Math.cos(a1) * rs.rad, 0.12, 0.14, C.chrome);
      addBeam(neon, Math.sin(a0) * (rs.rad + 0.12), rs.y, Math.cos(a0) * (rs.rad + 0.12), Math.sin(a1) * (rs.rad + 0.12), rs.y, Math.cos(a1) * (rs.rad + 0.12), 0.12, 0.12, rs.hex);
    }
    // 4 radial cantilever arms anchoring the ring to the mast legs
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + PI / 4;
      addBeam(solid, Math.sin(a) * 0.6, rs.y, Math.cos(a) * 0.6, Math.sin(a) * rs.rad, rs.y, Math.cos(a) * rs.rad, 0.09, 0.09, C.steelDk);
    }
    glows.push([0, rs.y, rs.rad + 0.2, rs.hex, 3.6]);
  }

  // Parabolic microwave relay dish drum mounted at y = 16.8 facing +Z (seeded azimuth tweak)
  const dishSide = r() < 0.5 ? 1 : -1;
  solid.push(
    cyl(0.68, 0.42, 0.42, 8, dishSide * 0.95, 16.8, 0.65, C.cream, PI / 2, 0),
    cyl(0.72, 0.72, 0.10, 8, dishSide * 0.95, 16.8, 0.86, C.teal, PI / 2, 0),
    cyl(0.55, 0.35, 0.36, 8, -dishSide * 0.85, 13.0, -0.55, C.cream, -PI / 2, 0)
  );

  // Top square osprey-nest cradle platform at y = 24.65 (clear flat surface for P2/T-026!)
  solid.push(
    box(1.55, 0.18, 1.55, 0, 24.66, 0, C.steel),
    // Corner low rim posts (keep centre [0, 24.75, 0] wide open for the osprey nest)
    box(0.12, 0.42, 0.12, -0.7, 24.94, -0.7, C.chrome),
    box(0.12, 0.42, 0.12, 0.7, 24.94, -0.7, C.chrome),
    box(0.12, 0.42, 0.12, -0.7, 24.94, 0.7, C.chrome),
    box(0.12, 0.42, 0.12, 0.7, 24.94, 0.7, C.chrome),
    // Offset FM dipole whip finial rising to exact y = 26.0 (placed at rear edge z = -0.68 so nest is unobstructed)
    cyl(0.045, 0.075, 1.25, 6, 0, 25.35, -0.68, C.chrome)
  );

  // Red aviation obstruction beacons (mid-tier, top platform corners & 26 m tip)
  const aviationLights = [
    [-1.15, 15.04, 0],
    [1.15, 15.04, 0],
    [-0.7, 25.22, 0.7],
    [0.7, 25.22, 0.7],
    [0, 26.0, -0.68],
  ];
  for (let i = 0; i < aviationLights.length; i++) {
    const [lx, ly, lz] = aviationLights[i];
    const sz = i === aviationLights.length - 1 ? 0.24 : 0.18;
    neon.push(box(sz, sz, sz, lx, ly, lz, C.aviRed));
    glows.push([lx, ly, lz, C.aviRed, i === aviationLights.length - 1 ? 5.6 : 4.0]);
  }

  const colliders = [
    { x0: -2.2, x1: 2.2, z0: -2.4, z1: 2.2, h: 26.0 },
  ];

  const anchors = {
    ospreyNest: [0, 24.75, 0],
    nest: [0, 24.75, 0],
    top: [0, 26.0, -0.68],
    height: 26.0,
    aviationLights,
  };

  return finalize(solid, neon, colliders, glows, anchors);
}

// ===========================================================================
// 8. CLIFF VILLA — 3 Distinct Cantilevered 1980s Cliffside Villas
//    (each with an infinity-pool box anchor and an entry door anchor)
// Local frame: origin at footprint centre on terrace/road level y = 0.
// +Z faces the sea / cliff drop-off (cantilevered infinity pool overhangs +Z;
// entry door & carport face -Z toward the cliffside road).
// ===========================================================================
function pushLoungeSet(solid, x, y, z, umbrellaHex) {
  // Pastel resort sun lounger + striped umbrella
  solid.push(
    box(0.75, 0.14, 1.85, x, y + 0.24, z, C.cream),
    box(0.66, 0.10, 1.35, x, y + 0.34, z + 0.2, C.coralSoft),
    box(0.66, 0.10, 0.56, x, y + 0.54, z - 0.58, C.coralSoft, 0.58),
    box(0.62, 0.22, 0.10, x, y + 0.11, z - 0.72, C.chrome),
    box(0.62, 0.22, 0.10, x, y + 0.11, z + 0.72, C.chrome)
  );
  if (umbrellaHex) {
    const ux = x + 1.15;
    solid.push(
      cyl(0.24, 0.28, 0.10, 6, ux, y + 0.05, z, C.concreteDk),
      cyl(0.035, 0.04, 2.35, 6, ux, y + 1.22, z, C.chrome),
      cyl(0.08, 1.35, 0.42, 8, ux, y + 2.42, z, umbrellaHex)
    );
  }
}

function pushInfinityPool(solid, neon, glows, x0, x1, z0, z1, deckY) {
  const pw = x1 - x0;
  const pd = z1 - z0;
  const pcx = (x0 + x1) * 0.5;
  const pcz = (z0 + z1) * 0.5;
  const depth = 1.25;
  const waterY = deckY - 0.12;
  const floorY = deckY - depth;

  // Cantilevered structural basin shell (bottom slab + side & back coping + glass-clear infinity lip on +Z)
  solid.push(
    box(pw + 0.7, 0.36, pd + 0.7, pcx, floorY - 0.18, pcz, C.concrete),
    // Pool interior deep-teal floor & side tiled walls
    box(pw, 0.12, pd, pcx, floorY + 0.06, pcz, C.poolDeep),
    box(0.36, depth + 0.08, pd + 0.4, x0 - 0.18, floorY + depth * 0.5, pcz, C.cream),
    box(0.36, depth + 0.08, pd + 0.4, x1 + 0.18, floorY + depth * 0.5, pcz, C.cream),
    box(pw + 0.7, depth + 0.08, 0.36, pcx, floorY + depth * 0.5, z0 - 0.18, C.cream),
    // Sleek zero-edge wet infinity weir lip on +Z (slightly below water so water spills over)
    box(pw + 0.4, depth - 0.08, 0.24, pcx, floorY + (depth - 0.08) * 0.5, z1 + 0.12, C.poolTile),
    // Bright turquoise water surface
    box(pw - 0.04, 0.10, pd - 0.04, pcx, waterY - 0.05, pcz, C.pool)
  );

  // Glowing underwater turquoise strip around the pool rim (lights up cliffside at night!)
  neon.push(
    box(pw - 0.2, 0.12, 0.12, pcx, waterY - 0.18, z1 - 0.06, C.neonPool),
    box(pw - 0.2, 0.12, 0.12, pcx, waterY - 0.18, z0 + 0.08, C.neonPool),
    box(0.12, 0.12, pd - 0.2, x0 + 0.08, waterY - 0.18, pcz, C.neonPool),
    box(0.12, 0.12, pd - 0.2, x1 - 0.08, waterY - 0.18, pcz, C.neonPool)
  );
  glows.push(
    [pcx - pw * 0.28, waterY + 0.15, pcz, C.neonPool, 5.2],
    [pcx + pw * 0.28, waterY + 0.15, pcz, C.neonPool, 5.2]
  );

  return { x0, x1, y0: floorY, y1: deckY, z0, z1, waterY };
}

export function cliffVilla(seed = 0, variant = 0) {
  const v = (((Math.floor(variant ?? 0) % 3) + 3) % 3);
  const r = seeded(0x7808 + v * 0x111, seed);

  const solid = [];
  const neon = [];
  const glows = [];
  let colliders = [];
  let anchors = {};

  if (v === 0) {
    // --- VARIANT 0: "Villa Sol" — Cantilevered Miami-Deco Glass Pavilion (Hero Home) ---
    const stucco = pick(r, [C.cream, C.stucco]);
    const accent = pick(r, [C.coral, C.teal]);
    const trim = accent === C.coral ? C.teal : C.coral;
    const neonA = r() < 0.5 ? C.neonPink : C.neonCyan;

    // Cliffside cantilevered foundation slab (stops cleanly behind pool at z = 4.0!) & V-shaped cliff buttresses
    solid.push(
      box(17.6, 0.45, 11.0, 0, -0.225, -1.5, C.limeTop),
      // West narrow coping walkway beside pool (x in [-8.8, -6.15], z in [4.0, 8.2])
      box(2.65, 0.45, 4.2, -7.475, -0.225, 6.1, C.limeTop)
    );
    for (const bx of [-6.0, 0.5, 6.2]) {
      solid.push(box(1.1, 4.8, 1.4, bx, -2.6, 2.2, C.limeMid));
      addBeam(solid, bx, -4.6, 1.8, bx, -1.45, 7.6, 0.85, 0.95, C.limeShade);
    }

    // Ground floor main wing (x in [-7.6, +7.6], z in [-5.6, +3.0], h = 3.5)
    solid.push(
      box(15.2, 3.5, 8.6, 0, 1.75, -1.3, stucco),
      // Panoramic +Z ocean glazing recessed under overhang
      box(12.8, 2.6, 0.24, 0, 1.75, 2.98, C.glass),
      // Vertical chrome mullions across ocean window wall
      box(0.14, 2.65, 0.30, -3.2, 1.75, 3.02, C.chrome),
      box(0.14, 2.65, 0.30, 0, 1.75, 3.02, C.chrome),
      box(0.14, 2.65, 0.30, 3.2, 1.75, 3.02, C.chrome),
      // Cantilevered mid-floor sun-visor deck eyebrow
      box(16.8, 0.38, 10.6, 0, 3.68, -0.8, C.cream),
      box(16.92, 0.16, 10.72, 0, 3.92, -0.8, accent)
    );

    // Upper floor cantilevered penthouse suite (shifted toward +X with sunset balcony on -X)
    solid.push(
      box(10.6, 3.3, 7.8, 2.2, 5.65, -1.0, stucco),
      box(8.8, 2.35, 0.24, 2.2, 5.65, 2.88, C.glass),
      // Sweeping cantilevered roof slab + Deco curved corner fin on +X
      box(12.2, 0.42, 9.6, 2.2, 7.52, -0.5, C.cream),
      box(12.34, 0.18, 9.74, 2.2, 7.80, -0.5, trim),
      // Curved Art-Deco stair tower cylinder on the -X, -Z corner
      cyl(2.15, 2.15, 7.7, 10, -5.6, 3.85, -3.5, accent),
      cyl(2.3, 2.3, 0.28, 10, -5.6, 7.75, -3.5, C.cream),
      // Vertical glass-block window ribbon on stair tower
      box(0.65, 5.4, 0.35, -5.6, 4.1, -5.58, C.glassLt)
    );

    // Upper balcony railing on -X terrace (x in [-7.8, -3.2], y = 3.88)
    solid.push(
      box(4.6, 0.85, 0.08, -5.5, 4.35, 4.1, C.glassSea),
      box(4.7, 0.10, 0.16, -5.5, 4.82, 4.1, C.chrome),
      box(0.08, 0.85, 5.2, -7.8, 4.35, 1.5, C.glassSea),
      box(0.16, 0.10, 5.3, -7.8, 4.82, 1.5, C.chrome)
    );

    // Private open carport canopy on -X, -Z side (x in [-8.4, -4.4], z in [-7.6, -5.0])
    solid.push(
      box(4.2, 0.26, 4.6, -6.2, 2.95, -6.2, C.cream),
      cyl(0.14, 0.16, 2.95, 6, -8.0, 1.47, -8.2, C.chrome),
      cyl(0.14, 0.16, 2.95, 6, -4.4, 1.47, -8.2, C.chrome)
    );

    // Entry doorway portico on -Z (x = +1.2, z = -5.6)
    solid.push(
      box(3.4, 0.30, 1.8, 1.2, 3.25, -6.4, trim),
      box(1.9, 2.55, 0.26, 1.2, 1.32, -5.62, C.woodDk),
      box(0.68, 2.1, 0.12, 0.72, 1.35, -5.74, C.woodLt),
      box(0.68, 2.1, 0.12, 1.68, 1.35, -5.74, C.woodLt),
      // Entry walkway pad
      box(3.6, 0.12, 2.4, 1.2, 0.06, -6.9, C.limeLight)
    );

    // Cantilevered Infinity Pool overhanging +Z (x in [-5.8, +3.0], z in [4.2, 8.2])
    const pool = pushInfinityPool(solid, neon, glows, -5.8, 3.0, 4.2, 8.2, 0.0);

    // Sun-deck patio beside pool (+X side, x in [3.36, 8.8], z in [4.0, 8.2]) with loungers & umbrella
    solid.push(
      box(5.44, 0.45, 4.2, 6.08, -0.225, 6.1, C.limeLight),
      box(5.44, 0.78, 0.08, 6.08, 0.42, 8.15, C.glassSea),
      box(5.50, 0.10, 0.15, 6.08, 0.85, 8.15, C.chrome)
    );
    pushLoungeSet(solid, 4.7, 0, 5.9, pick(r, [C.coral, C.teal, C.butter]));
    pushLoungeSet(solid, 7.3, 0, 5.9, null);

    // Night neon accents & warm lit living-room glass
    neon.push(
      box(16.9, 0.12, 0.12, 0, 3.84, 4.58, neonA),
      box(12.3, 0.12, 0.12, 2.2, 7.66, 4.38, C.neonCyan),
      box(4.8, 1.8, 0.08, 2.2, 5.65, 3.02, C.neonWarm),
      box(5.2, 1.9, 0.08, -1.8, 1.75, 3.12, C.neonWarm)
    );
    glows.push(
      [1.2, 3.05, -6.8, C.neonAmber, 3.6],
      [2.2, 7.75, 4.6, C.neonCyan, 4.8],
      [-5.6, 4.1, -5.8, C.neonWarm, 3.4]
    );

    colliders = [
      { x0: -7.7, x1: 7.7, z0: -5.7, z1: 3.1, h: 7.9 },
      { x0: 3.2, x1: 8.4, z0: 8.0, z1: 8.3, h: 1.0 },
    ];
    anchors = {
      door: [1.2, 0, -7.2],
      doorYaw: PI,
      infinityPool: pool,
      pool,
      garage: [-6.2, 0, -6.5],
      balcony: [-5.4, 3.88, 3.2],
      roofY: 7.8,
      variant: 0,
    };
  } else if (v === 1) {
    // --- VARIANT 1: "Villa Cascada" — Stepped Mint & Terracotta Split-Level ---
    const stucco = pick(r, [C.mint, '#b9ebd9', C.stucco]);
    const roofHex = C.terracotta;
    const accent = pick(r, [C.coral, C.butter]);
    const neonA = C.neonCyan;

    // Two stepped terrace platforms: main deck stops at z = 3.6; lower cabana deck sits strictly WEST of pool (x in [-8.6, -1.96])
    solid.push(
      box(17.2, 0.50, 10.4, 0, -0.25, -1.6, C.limeTop),
      box(6.64, 0.50, 4.6, -5.28, -0.55, 5.9, C.limeLight),
      // Narrow east coping edge beside pool (x in [7.56, 8.6])
      box(1.04, 0.50, 4.6, 8.08, -0.55, 5.9, C.limeLight)
    );
    for (const bx of [-6.4, 0, 6.4]) {
      solid.push(box(1.15, 4.8, 1.5, bx, -2.7, 2.4, C.limeMid));
      addBeam(solid, bx, -4.8, 2.0, bx, -1.75, 7.8, 0.9, 0.9, C.limeShade);
    }

    // Three cascading pastel stucco volumes (left high wing, centre atrium, right sun pavilion)
    solid.push(
      // Left 2-storey living block
      box(7.4, 6.6, 8.2, -4.2, 3.3, -1.6, stucco),
      // Sloped terracotta Mediterranean-80s hip roof cap
      frustum(8.2, 1.35, 9.0, -4.2, 6.6, -1.6, roofHex, 0.55, 0.55),
      // Right 1-storey breezy dining pavilion
      box(7.6, 3.7, 7.6, 4.0, 1.85, -1.2, C.cream),
      frustum(8.4, 1.15, 8.4, 4.0, 3.7, -1.2, roofHex, 0.58, 0.58),
      // Central glass bridge atrium connecting wings
      box(2.8, 4.4, 6.2, -0.2, 2.2, -1.6, C.glass),
      box(3.2, 0.35, 6.8, -0.2, 4.55, -1.6, accent)
    );

    // Arched coastal window bays & cantilevered balconies on +Z
    solid.push(
      box(5.4, 2.3, 0.24, -4.2, 1.7, 2.52, C.glass),
      box(5.4, 2.1, 0.24, -4.2, 5.1, 2.52, C.glass),
      box(5.8, 2.4, 0.24, 4.0, 1.8, 2.62, C.glass),
      // Upper balcony projecting off left wing
      box(6.4, 0.34, 2.4, -4.2, 3.65, 3.6, C.cream),
      box(6.4, 0.85, 0.10, -4.2, 4.22, 4.75, C.glassSea),
      box(6.5, 0.10, 0.16, -4.2, 4.68, 4.75, C.chrome)
    );

    // Entry courtyard doorway on -Z with flanking terracotta planters
    solid.push(
      box(2.2, 2.7, 0.26, -0.2, 1.35, -4.72, C.tealDeep),
      box(3.6, 0.30, 1.6, -0.2, 3.1, -5.4, accent),
      box(1.1, 0.75, 1.1, -2.2, 0.38, -5.9, roofHex),
      box(1.1, 0.75, 1.1, 1.8, 0.38, -5.9, roofHex),
      cyl(0.65, 0.45, 0.65, 6, -2.2, 0.95, -5.9, C.palmB),
      cyl(0.65, 0.45, 0.65, 6, 1.8, 0.95, -5.9, C.palmA)
    );

    // Cantilevered Infinity Pool on the +X, +Z terrace (stepped at y = -0.3)
    const pool = pushInfinityPool(solid, neon, glows, -1.6, 7.2, 3.8, 7.8, -0.3);

    // Sunken poolside cabana pergola on -X, +Z deck
    solid.push(
      box(5.4, 0.18, 3.4, -5.2, 2.45, 5.6, C.woodLt),
      cyl(0.12, 0.14, 2.75, 6, -7.6, 1.05, 4.1, C.cream),
      cyl(0.12, 0.14, 2.75, 6, -2.8, 1.05, 4.1, C.cream),
      cyl(0.12, 0.14, 2.75, 6, -7.6, 1.05, 7.1, C.cream),
      cyl(0.12, 0.14, 2.75, 6, -2.8, 1.05, 7.1, C.cream)
    );
    pushLoungeSet(solid, -5.4, -0.3, 5.6, null);

    // Night neon trim & warm interior windows
    neon.push(
      box(6.5, 0.12, 0.12, -4.2, 3.65, 4.84, neonA),
      box(3.2, 0.14, 0.14, -0.2, 4.55, 1.86, C.neonPink),
      box(4.4, 1.75, 0.08, -4.2, 5.1, 2.66, C.neonWarm),
      box(4.6, 1.8, 0.08, 4.0, 1.8, 2.76, C.neonWarm)
    );
    glows.push(
      [-0.2, 2.95, -5.8, C.neonAmber, 3.8],
      [-4.2, 3.7, 5.0, neonA, 4.4],
      [-5.2, 2.3, 5.6, C.neonWarm, 3.6]
    );

    colliders = [
      { x0: -8.0, x1: 7.9, z0: -5.8, z1: 2.7, h: 7.9 },
      { x0: -7.8, x1: -2.6, z0: 3.9, z1: 7.3, h: 2.6 },
    ];
    anchors = {
      door: [-0.2, 0, -6.4],
      doorYaw: PI,
      infinityPool: pool,
      pool,
      garage: [6.2, 0, -6.5],
      balcony: [-4.2, 3.82, 4.0],
      roofY: 7.95,
      variant: 1,
    };
  } else {
    // --- VARIANT 2: "Villa Horizon" — Retro-Modernist Circular Cliff Rotunda ---
    const stucco = pick(r, [C.peach, C.lavender, C.cream]);
    const accent = pick(r, [C.teal, C.coralDeep]);
    const neonA = C.neonPink;

    // Wide cantilevered limestone podium (stops cleanly at z = 5.2 before pool at z = 5.4!) + cliff buttresses
    solid.push(
      box(18.0, 0.48, 12.1, 0, -0.24, -0.85, C.limeTop),
      box(1.85, 0.48, 3.0, -8.075, -0.24, 6.7, C.limeTop),
      box(1.85, 0.48, 3.0, 8.075, -0.24, 6.7, C.limeTop)
    );
    for (const bx of [-5.8, 5.8]) {
      solid.push(box(1.4, 4.8, 1.6, bx, -2.6, 2.8, C.limeMid));
      addBeam(solid, bx, -4.8, 2.2, bx, -1.45, 7.6, 1.0, 1.1, C.limeShade);
    }

    // Rectangular rear bedroom wing (x in [-8.2, +8.2], z in [-5.8, +0.4])
    solid.push(
      box(16.4, 3.7, 6.2, 0, 1.85, -2.7, stucco),
      box(17.2, 0.36, 7.0, 0, 3.88, -2.7, C.cream),
      box(17.34, 0.16, 7.14, 0, 4.14, -2.7, accent)
    );

    // Signature cantilevered circular glass living-room rotunda jutting toward +Z
    solid.push(
      cyl(4.8, 4.8, 3.7, 12, 0, 1.85, 0.6, C.glass),
      cyl(5.2, 5.2, 0.42, 12, 0, 0.21, 0.6, C.cream),
      // Sweeping winged modernist roof fin crowning the rotunda
      cyl(5.7, 5.3, 0.48, 12, 0, 3.94, 0.6, C.cream),
      cyl(5.85, 5.75, 0.18, 12, 0, 4.26, 0.6, accent),
      // Upper rooftop solarium pavilion + winged brow
      box(7.8, 2.75, 5.2, 0, 5.45, -2.4, C.cream),
      box(6.4, 1.9, 0.24, 0, 5.45, 0.22, C.glass),
      shaped(10.6, 0.38, 7.2, 0, 7.02, -1.8, C.cream, (lx, ly, lz) => [
        lx,
        ly + (lz > 0 ? 0.42 : 0),
        lz,
      ])
    );
    // 6 slender perimeter chrome columns ringing the glass rotunda
    for (let i = 0; i < 6; i++) {
      const a = -1.2 + (i / 5) * 2.4;
      solid.push(cyl(0.11, 0.11, 3.6, 6, Math.sin(a) * 5.05, 1.9, 0.6 + Math.cos(a) * 5.05, C.chrome));
    }

    // Recessed architectural entry doorway on -Z
    solid.push(
      box(4.2, 3.5, 0.65, 0, 1.75, -5.95, C.limeLight),
      box(2.2, 2.6, 0.24, 0, 1.32, -6.22, C.iron),
      box(0.85, 2.2, 0.12, -0.52, 1.32, -6.34, C.teal),
      box(0.85, 2.2, 0.12, 0.52, 1.32, -6.34, C.teal)
    );

    // Full-width lap Infinity Pool hugging the cliff edge on +Z (x in [-6.8, +6.8], z in [5.4, 8.2])
    const pool = pushInfinityPool(solid, neon, glows, -6.8, 6.8, 5.4, 8.2, 0.0);

    // Flanking cantilevered lounger decks on ±X sides of the rotunda
    pushLoungeSet(solid, -6.8, 0, 2.6, pick(r, [C.coral, C.butter]));
    pushLoungeSet(solid, 6.8, 0, 2.6, pick(r, [C.teal, C.coral]));

    // Night neon bands + warm glowing circular living room
    neon.push(
      box(10.7, 0.14, 0.14, 0, 7.42, 1.84, neonA),
      box(5.6, 1.5, 0.08, 0, 5.45, 0.36, C.neonWarm)
    );
    for (let i = 0; i < 6; i++) {
      const a0 = -1.25 + (i / 6) * 2.5;
      const a1 = -1.25 + ((i + 1) / 6) * 2.5;
      addBeam(neon, Math.sin(a0) * 5.88, 4.18, 0.6 + Math.cos(a0) * 5.88, Math.sin(a1) * 5.88, 4.18, 0.6 + Math.cos(a1) * 5.88, 0.14, 0.14, C.neonCyan);
    }
    glows.push(
      [0, 3.1, -6.6, C.neonAmber, 3.8],
      [0, 4.25, 6.5, C.neonCyan, 5.0],
      [0, 7.45, 2.1, neonA, 4.4]
    );

    colliders = [
      { x0: -8.3, x1: 8.3, z0: -6.1, z1: 0.5, h: 7.4 },
      { x0: -5.1, x1: 5.1, z0: 0.4, z1: 5.2, h: 4.3 },
    ];
    anchors = {
      door: [0, 0, -7.2],
      doorYaw: PI,
      infinityPool: pool,
      pool,
      garage: [-6.5, 0, -6.8],
      balcony: [0, 4.2, 4.2],
      roofY: 7.4,
      variant: 2,
    };
  }

  return finalize(solid, neon, colliders, glows, anchors);
}

// ===========================================================================
// 9. RETAINING WALL — Art-Deco Limestone Switchback Terrace Retaining Wall
// Local frame: origin at footprint centre at base y = 0, wall spans X in
// [-length/2, +length/2], rises y = 0..height (+ 0.55 m parapet lip).
// +Z faces outward / downhill toward the sea or lower terrace.
// ===========================================================================
export function retainingWall(seed = 0, length = 20, height = 6) {
  const L = clamp(Number.isFinite(length) ? length : 20, 2, 120);
  const H = clamp(Number.isFinite(height) ? height : 6, 1.5, 30);
  const r = seeded(0x7909, seed);
  const accent = pick(r, [C.coral, C.teal, C.mint]);
  const neonHex = r() < 0.5 ? C.neonPink : C.neonCyan;

  const solid = [];
  const neon = [];
  const glows = [];

  // Battered limestone wall core (wider at base z = +1.15, tapers cleanly to z = +0.65 at top)
  solid.push(
    shaped(L, H, 2.2, 0, H * 0.5, 0, C.limeLight, (lx, ly, lz) => [
      lx,
      ly,
      ly > 0 && lz > 0 ? lz * 0.62 : lz,
    ]),
    // Heavy coastal stone toe plinth at base
    box(L, Math.min(0.9, H * 0.25), 2.45, 0, Math.min(0.45, H * 0.125), 0.08, C.limeShade),
    // Overhanging pastel-cream coping slab + top road safety curb lip
    box(L + 0.04, 0.36, 1.95, 0, H - 0.12, -0.08, C.cream),
    box(L, 0.48, 0.55, 0, H + 0.28, 0.58, C.stucco),
    // Horizontal pastel Deco frieze band just below coping
    box(L, 0.26, 0.18, 0, H - 0.56, 0.74, accent)
  );

  // Rhythmic stepped Art-Deco buttress pilasters (capped at 12 so tris stay well under 1.5k)
  const bayCount = clamp(Math.round(L / 4.5), 1, 11);
  const pilasterCount = bayCount + 1;
  for (let i = 0; i < pilasterCount; i++) {
    const px = -L * 0.5 + (i / bayCount) * L;
    const isEnd = i === 0 || i === pilasterCount - 1;
    const pw = isEnd ? 0.55 : 0.72;
    const pOff = isEnd ? (i === 0 ? pw * 0.5 : -pw * 0.5) : 0;
    // Tapered buttress pilaster protruding on +Z
    solid.push(
      shaped(pw, H + 0.45, 0.75, px + pOff, (H + 0.45) * 0.5, 0.92, C.cream, (lx, ly, lz) => [
        lx * (ly > 0 ? 0.85 : 1),
        ly,
        ly > 0 && lz > 0 ? lz * 0.45 : lz,
      ]),
      // Small pastel Deco cap on top of each pilaster
      box(pw * 0.88, 0.20, 0.62, px + pOff, H + 0.56, 0.62, accent)
    );
  }

  // Horizontal limestone relief coursing ribs (for walls >= 4 m tall)
  if (H >= 4.0) {
    solid.push(box(L, 0.16, 0.22, 0, H * 0.48, 0.94, C.limeMid));
  }

  // Continuous night neon accent tube tucked right under the coping overhang on +Z
  neon.push(box(L, 0.14, 0.14, 0, H - 0.34, 0.92, neonHex));
  const glowN = clamp(Math.round(L / 10), 1, 5);
  for (let i = 0; i < glowN; i++) {
    const gx = glowN === 1 ? 0 : -L * 0.4 + (i / (glowN - 1)) * (L * 0.8);
    glows.push([gx, H - 0.34, 1.15, neonHex, 4.2]);
  }

  const colliders = [
    { x0: -L * 0.5, x1: L * 0.5, z0: -1.1, z1: 1.15, h: H + 0.55 },
  ];

  const anchors = {
    length: L,
    height: H,
    topY: H,
    westSeam: [-L * 0.5, 0, 0],
    eastSeam: [L * 0.5, 0, 0],
  };

  return finalize(solid, neon, colliders, glows, anchors);
}

// ===========================================================================
// 10. GRAND STAIR — Terraced Coastal Limestone Staircase with Rest Landings
// Local frame: origin at footprint centre at bottom landing level y = 0.
// +Z faces downhill / toward the sea; climbing the stair ascends toward -Z
// from bottom [0, 0, +run/2] up to top [0, rise, -run/2].
// ===========================================================================
export function grandStair(seed = 0, rise = 14) {
  const R = clamp(Number.isFinite(rise) ? rise : 14, 2, 32);
  const r = seeded(0x7A0A, seed);
  const accent = pick(r, [C.coral, C.teal]);
  const neonHex = r() < 0.5 ? C.neonCyan : C.neonPink;

  const solid = [];
  const neon = [];
  const glows = [];

  // Divide total rise into 1–3 architectural flights with mid-height scenic rest landings
  const flights = R <= 5.5 ? 1 : R <= 11 ? 2 : 3;
  const flightRise = R / flights;
  const flightRun = flightRise * 1.55; // comfortable coastal grade (~33°)
  const landingDepth = 2.6;
  const totalRun = flights * flightRun + (flights + 1) * landingDepth;
  const halfRun = totalRun * 0.5;
  const stairW = 4.6;
  const halfW = stairW * 0.5;

  // Keep total step count capped cleanly so triangles never exceed 1.5k even at rise = 32 m
  const stepsPerFlight = clamp(Math.round(flightRise / 0.52), 4, Math.floor(28 / flights));
  const stepH = flightRise / stepsPerFlight;
  const stepD = flightRun / stepsPerFlight;

  const landings = [];
  let curZ = halfRun; // starts at +halfRun (bottom) and walks toward -halfRun (top)
  let curY = 0;

  for (let f = 0; f <= flights; f++) {
    // Scenic limestone rest landing platform (solid skirt down to y = curY - 1.4 so it sits in slope)
    const lz = curZ - landingDepth * 0.5;
    const skirtH = Math.max(1.2, curY + 0.6);
    solid.push(
      box(stairW + 1.1, 0.36, landingDepth, 0, curY - 0.18, lz, C.cream),
      box(stairW + 0.7, Math.min(skirtH, 4.5), landingDepth - 0.15, 0, curY - 0.36 - Math.min(skirtH, 4.5) * 0.5, lz, C.limeMid)
    );
    landings.push([0, Math.round(curY * 100) / 100, Math.round(lz * 100) / 100]);

    // Art-Deco newel piers & glowing lantern bollards flanking every landing
    for (const sx of [-1, 1]) {
      const px = sx * (halfW + 0.38);
      solid.push(
        box(0.76, 1.25, 0.76, px, curY + 0.625, lz, C.stucco),
        box(0.84, 0.18, 0.84, px, curY + 1.32, lz, accent)
      );
      neon.push(box(0.32, 0.28, 0.32, px, curY + 1.55, lz, C.neonAmber));
      glows.push([px, curY + 1.62, lz, C.neonAmber, 3.2]);
    }

    curZ -= landingDepth;
    if (f === flights) break;

    // Flight of steps ascending from (curY, curZ) to (curY + flightRise, curZ - flightRun)
    const fStartY = curY;
    const fStartZ = curZ;
    const fEndY = curY + flightRise;
    const fEndZ = curZ - flightRun;

    // Continuous structural limestone soffit slab underneath the flight (zero gaps from below!)
    addBeam(solid, 0, fStartY - 0.35, fStartZ, 0, fEndY - 0.35, fEndZ, stairW + 0.6, 0.75, C.limeShade);

    for (let s = 0; s < stepsPerFlight; s++) {
      const sy = fStartY + (s + 0.5) * stepH;
      const sz = fStartZ - (s + 0.5) * stepD;
      solid.push(box(stairW, stepH + 0.16, stepD + 0.08, 0, sy - 0.06, sz, s % 2 === 0 ? C.limeTop : C.cream));
    }

    // Flanking cheek-walls, chrome handrails & neon step-guide strips along both sides
    for (const sx of [-1, 1]) {
      const cx = sx * (halfW + 0.34);
      addBeam(solid, cx, fStartY + 0.38, fStartZ, cx, fEndY + 0.38, fEndZ, 0.56, 0.95, C.stucco);
      addBeam(solid, cx, fStartY + 1.05, fStartZ, cx, fEndY + 1.05, fEndZ, 0.10, 0.10, C.chrome);
      addBeam(neon, sx * (halfW + 0.02), fStartY + 0.45, fStartZ, sx * (halfW + 0.02), fEndY + 0.45, fEndZ, 0.09, 0.09, neonHex);
    }
    // Central chrome divider handrail
    addBeam(solid, 0, fStartY + 1.02, fStartZ, 0, fEndY + 1.02, fEndZ, 0.08, 0.08, C.chrome);

    curY = fEndY;
    curZ = fEndZ;
  }

  // Colliders cover ONLY the left & right flanking cheek-walls (central 4.2 m walk lane stays open!)
  const colliders = [
    { x0: -(halfW + 0.75), x1: -halfW, z0: -halfRun, z1: halfRun, h: R + 1.4 },
    { x0: halfW, x1: halfW + 0.75, z0: -halfRun, z1: halfRun, h: R + 1.4 },
  ];

  const anchors = {
    bottom: [0, 0, halfRun],
    top: [0, R, -halfRun],
    rise: R,
    run: Math.round(totalRun * 100) / 100,
    width: stairW,
    landings,
  };

  return finalize(solid, neon, colliders, glows, anchors);
}

// ===========================================================================
// 11. HAIRPIN BARRIER — Switchback Cliff-Edge Safety Barrier + Chevron Signs
// Local frame: origin at footprint centre on road level y = 0, spans X in
// [-length/2, +length/2].
// +Z faces outward over the cliff edge / sea (-Z faces oncoming switchback traffic).
// ===========================================================================
export function hairpinBarrier(seed = 0, length = 16) {
  const L = clamp(Number.isFinite(length) ? length : 16, 2, 80);
  const r = seeded(0x7B0B, seed);
  const accent = pick(r, [C.teal, C.coral]);
  const neonHex = r() < 0.5 ? C.neonCyan : C.neonPink;

  const solid = [];
  const neon = [];
  const glows = [];

  // Heavy chamfered coastal-cream Jersey safety barrier + dark kerb base
  solid.push(
    box(L, 0.16, 0.76, 0, 0.08, 0, C.concreteDk),
    barrierRunX(L, 0.78, 0.66, 0.28, 0, 0.16, 0, 0.04, C.cream),
    // Accent stripe along top shoulder
    box(L, 0.12, 0.34, 0, 0.90, 0.04, accent),
    // Brushed-steel top cliff-edge safety rail
    box(L, 0.09, 0.09, 0, 1.24, 0.06, C.chrome)
  );

  // Rhythmic rail stanchions & high-visibility 1980s switchback chevron plaques facing -Z
  const postN = clamp(Math.round(L / 4.0) + 1, 2, 12);
  for (let i = 0; i < postN; i++) {
    const px = -L * 0.5 + (i / (postN - 1)) * L;
    const isEnd = i === 0 || i === postN - 1;
    const pOff = isEnd ? (i === 0 ? 0.22 : -0.22) : 0;
    const x = px + pOff;

    // Stepped Deco concrete post pier
    solid.push(
      box(0.42, 1.06, 0.52, x, 0.53, 0.04, isEnd ? C.stucco : C.concrete),
      cyl(0.055, 0.055, 0.30, 6, x, 1.15, 0.06, C.steelDk)
    );

    // High-contrast chevron reflector plaque mounted on interior posts (facing -Z toward drivers)
    if (!isEnd || postN <= 3) {
      solid.push(
        box(0.56, 0.44, 0.06, x, 1.38, -0.02, C.ink),
        // Angled coral/amber chevron arrow bars
        box(0.28, 0.09, 0.04, x, 1.44, -0.06, C.neonAmber, 0, 0, 0.55),
        box(0.28, 0.09, 0.04, x, 1.31, -0.06, C.neonAmber, 0, 0, -0.55)
      );
      neon.push(box(0.16, 0.16, 0.06, x, 1.38, -0.08, C.neonGold));
    }
  }

  // Continuous glowing delineator neon strip facing road traffic (-Z)
  neon.push(box(L - 0.2, 0.09, 0.08, 0, 0.72, -0.26, neonHex));
  const glowN = clamp(Math.round(L / 8), 1, 5);
  for (let i = 0; i < glowN; i++) {
    const gx = glowN === 1 ? 0 : -L * 0.38 + (i / (glowN - 1)) * (L * 0.76);
    glows.push([gx, 0.95, -0.35, neonHex, 2.8]);
  }

  const colliders = [
    { x0: -L * 0.5, x1: L * 0.5, z0: -0.40, z1: 0.40, h: 1.30 },
  ];

  const anchors = {
    length: L,
    height: 1.30,
    westSeam: [-L * 0.5, 0, 0],
    eastSeam: [L * 0.5, 0, 0],
  };

  return finalize(solid, neon, colliders, glows, anchors);
}

// ===========================================================================
// 12. OVERLOOK DECK — Cantilevered Cliffside Vista & Photo-Spot Platform
// Local frame: origin at footprint centre at walk-deck level y = 0.
// +Z faces the sea / panoramic vista (cantilevered deck projects toward +Z;
// pedestrian entry is open on -Z).
// ===========================================================================
export function overlookDeck(seed = 0) {
  const r = seeded(0x7C0C, seed);
  const accent = pick(r, [C.teal, C.coral]);
  const trim = accent === C.teal ? C.coral : C.teal;
  const neonHex = r() < 0.5 ? C.neonCyan : C.neonPink;

  const solid = [];
  const neon = [];
  const glows = [];

  // Cantilevered trapezoidal travertine viewing deck (y = -0.52..0.0, wide at back, flared bow at +Z)
  solid.push(
    box(9.6, 0.52, 4.4, 0, -0.26, -1.2, C.limeTop),
    shaped(9.6, 0.52, 3.2, 0, -0.26, 2.6, C.limeTop, (lx, ly, lz) => [
      lz > 0 ? lx * 0.68 : lx,
      ly,
      lz,
    ]),
    // Raised pastel-terrazzo sunburst/compass inlay flush on deck (y = 0.015)
    cyl(1.65, 1.65, 0.03, 12, 0, 0.015, 0.8, C.cream),
    cyl(1.15, 1.15, 0.04, 12, 0, 0.02, 0.8, accent),
    cyl(0.55, 0.55, 0.05, 8, 0, 0.025, 0.8, trim)
  );

  // Three sculptural angled limestone cliff buttresses underneath (down to y = -4.6)
  for (const bx of [-3.2, 0, 3.2]) {
    solid.push(box(0.85, 4.4, 1.1, bx, -2.4, -1.6, C.limeMid));
    addBeam(solid, bx, -4.4, -1.5, bx * 0.72, -0.45, 3.6, 0.72, 0.80, C.limeShade);
  }

  // Perimeter Art-Deco balustrade along -X, angled front flanks, +Z bow, and +X (-Z stays wide open)
  const railPts = [
    [-4.65, -3.2],
    [-4.65, 1.0],
    [-3.15, 4.05],
    [3.15, 4.05],
    [4.65, 1.0],
    [4.65, -3.2],
  ];
  for (let i = 0; i < railPts.length; i++) {
    const [px, pz] = railPts[i];
    // Stepped Deco balustrade corner pier
    solid.push(
      box(0.52, 1.12, 0.52, px, 0.56, pz, C.cream),
      box(0.58, 0.14, 0.58, px, 1.16, pz, accent)
    );
    if (i < railPts.length - 1) {
      const [nx, nz] = railPts[i + 1];
      // Lower stone curb, tinted sea-glass panel & brushed-chrome top rail
      addBeam(solid, px, 0.14, pz, nx, 0.14, nz, 0.24, 0.28, C.stucco);
      addBeam(solid, px, 0.60, pz, nx, 0.60, nz, 0.08, 0.58, C.glassSea);
      addBeam(solid, px, 1.02, pz, nx, 1.02, nz, 0.14, 0.10, C.chrome);
      // Glowing neon under-lip tracing the cantilevered cliff edge
      addBeam(neon, px * 1.02, -0.30, pz * 1.02, nx * 1.02, -0.30, nz * 1.02, 0.12, 0.12, neonHex);
    }
  }

  // Twin coastal resort benches flanking the viewing deck (-X and +X)
  for (const s of [-1, 1]) {
    const bx = s * 3.55;
    solid.push(
      box(0.62, 0.12, 2.2, bx, 0.48, -0.9, C.woodLt),
      box(0.12, 0.46, 2.2, bx + s * 0.28, 0.72, -0.9, C.woodLt),
      box(0.54, 0.44, 0.16, bx, 0.22, -1.75, C.cream),
      box(0.54, 0.44, 0.16, bx, 0.22, -0.05, C.cream)
    );
  }

  // Iconic chrome coastal coin-telescope viewer at the +Z scenic bow
  solid.push(
    cyl(0.24, 0.32, 0.14, 8, 0, 0.07, 3.25, C.concreteDk),
    cyl(0.08, 0.11, 1.18, 8, 0, 0.72, 3.25, C.steelDk),
    cyl(0.12, 0.15, 0.66, 8, 0, 1.38, 3.35, C.chrome, PI / 2 - 0.10, 0),
    box(0.18, 0.20, 0.16, 0, 1.06, 3.25, accent)
  );

  // Twin Art-Deco globe lamp standards flanking the -Z entrance
  for (const s of [-1, 1]) {
    const lx = s * 4.65;
    solid.push(
      cyl(0.07, 0.10, 2.1, 6, lx, 2.25, -3.2, C.iron),
      cyl(0.16, 0.12, 0.14, 6, lx, 3.28, -3.2, trim)
    );
    neon.push(cyl(0.24, 0.24, 0.34, 8, lx, 3.52, -3.2, C.neonAmber));
    glows.push([lx, 3.55, -3.2, C.neonAmber, 4.4]);
  }
  glows.push([0, -0.25, 4.35, neonHex, 4.8]);

  // Colliders guard the cliff-edge balustrades & telescope while leaving the platform & -Z entry walkable
  const colliders = [
    { x0: -4.9, x1: -4.35, z0: -3.4, z1: 1.2, h: 1.25 },
    { x0: 4.35, x1: 4.9, z0: -3.4, z1: 1.2, h: 1.25 },
    { x0: -3.4, x1: 3.4, z0: 3.8, z1: 4.35, h: 1.25 },
    { x0: -0.35, x1: 0.35, z0: 2.95, z1: 3.65, h: 1.55 },
  ];

  const anchors = {
    photoSpot: [0, 0, 1.6],
    photoLookYaw: 0,
    entry: [0, 0, -3.5],
    telescope: [0, 1.38, 3.35],
    benches: [[-3.55, 0.48, -0.9], [3.55, 0.48, -0.9]],
  };

  return finalize(solid, neon, colliders, glows, anchors);
}

// ===========================================================================
// 13. TERRACE PALM — Sculpted Coastal Palm in Art-Deco Limestone Planter
// Local frame: origin at footprint centre at terrace level y = 0.
// +Z faces the sea / coastal breeze (trunk sweeps gently toward +Z).
// ===========================================================================
function pushPalmTrunkAndCrown(solid, r, x0, y0, z0, height, leanX, leanZ, frondCount) {
  const segs = 6;
  let px = x0, py = y0, pz = z0;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const nx = x0 + leanX * t1 * t1;
    const ny = y0 + height * t1;
    const nz = z0 + leanZ * t1 * t1;
    const w = 0.34 - 0.14 * t0;
    addBeam(solid, px, py, pz, nx, ny, nz, w, w, i % 2 === 0 ? C.trunkA : C.trunkB);
    px = nx; py = ny; pz = nz;
  }

  // Lush green crownshaft & small coconut cluster
  solid.push(cyl(0.18, 0.21, 0.72, 6, px, py + 0.32, pz, C.palmA));
  const crownY = py + 0.65;
  for (let c = 0; c < 3; c++) {
    const ca = c * 2.1 + r() * 0.5;
    solid.push(cyl(0.11, 0.13, 0.22, 5, px + Math.cos(ca) * 0.22, crownY - 0.25, pz + Math.sin(ca) * 0.22, C.woodDk));
  }

  // Solid 3D arching palm fronds (2-segment tapered diamond blades — never single-sided!)
  for (let k = 0; k < frondCount; k++) {
    const yaw = (k / frondCount) * PI * 2 + r() * 0.28;
    const fLen = 2.4 + (k % 3) * 0.35;
    const lift = 0.55 + (k % 2) * 0.32;
    const droop = 0.95 + (k % 2) * 0.45;
    const dx = Math.sin(yaw);
    const dz = Math.cos(yaw);
    const hex = k % 3 === 0 ? C.palmA : k % 3 === 1 ? C.palmB : C.palmC;

    // Inner rising frond segment
    const mx = px + dx * (fLen * 0.48);
    const my = crownY + lift;
    const mz = pz + dz * (fLen * 0.48);
    addBeam(solid, px, crownY, pz, mx, my, mz, 0.46, 0.08, hex);

    // Outer drooping frond tip segment
    const ex = px + dx * fLen;
    const ey = crownY + lift - droop;
    const ez = pz + dz * fLen;
    addBeam(solid, mx, my, mz, ex, ey, ez, 0.28, 0.06, hex);
  }

  return [px, crownY, pz];
}

export function terracePalm(seed = 0) {
  const r = seeded(0x7D0D, seed);
  const accent = pick(r, [C.teal, C.coral, C.mint]);
  const bloomHex = pick(r, [C.bloomPink, C.bloomCoral, C.butter]);
  const twin = r() < 0.35;

  const solid = [];
  const neon = [];
  const glows = [];

  // Octagonal Art-Deco limestone terrace planter with recessed soil & floral accents
  solid.push(
    cyl(1.12, 1.02, 0.58, 8, 0, 0.29, 0, C.cream),
    cyl(1.16, 1.15, 0.14, 8, 0, 0.56, 0, C.stucco),
    cyl(1.14, 1.14, 0.10, 8, 0, 0.30, 0, accent),
    cyl(0.92, 0.92, 0.12, 8, 0, 0.54, 0, C.soil)
  );

  // Coastal bougainvillea / agave base tufts around the planter rim
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + 0.4;
    const bx = Math.cos(a) * 0.62;
    const bz = Math.sin(a) * 0.62;
    solid.push(
      cyl(0.28, 0.18, 0.32, 5, bx, 0.72, bz, C.palmA),
      box(0.22, 0.18, 0.22, bx * 1.08, 0.88, bz * 1.08, bloomHex, 0.2, a, 0.2)
    );
  }

  // Main wind-swept coastal palm trunk + optional twin shorter companion trunk
  const mainH = 6.4 + r() * 2.2;
  const leanX = (r() - 0.5) * 1.1;
  const leanZ = 0.75 + r() * 0.85; // leans gently toward +Z (sea breeze)
  const crown = pushPalmTrunkAndCrown(solid, r, twin ? -0.22 : 0, 0.55, 0, mainH, leanX, leanZ, 10);

  if (twin) {
    pushPalmTrunkAndCrown(solid, r, 0.28, 0.55, -0.14, mainH * 0.68, leanX + 0.9, -0.45, 7);
  }

  // Subtle recessed warm resort uplight collar tucked inside the planter
  neon.push(cyl(0.42, 0.42, 0.06, 8, 0, 0.62, 0, C.neonWarm));
  glows.push([0, 0.78, 0, C.neonWarm, 2.4]);

  const colliders = [
    { x0: -1.05, x1: 1.05, z0: -1.05, z1: 1.05, h: 1.2 },
    { x0: -0.35, x1: 0.35, z0: -0.35, z1: 0.35, h: Math.round(mainH * 10) / 10 },
  ];

  const anchors = {
    crown: crown.map((n) => Math.round(n * 100) / 100),
    planterTopY: 0.58,
    height: Math.round((crown[1] + 1.1) * 100) / 100,
  };

  return finalize(solid, neon, colliders, glows, anchors);
}

// ===========================================================================
// 14. CLIFF FACE — Layered Coastal Limestone Strata for Bluff Edges
// Local frame: origin at footprint centre at base/waterline y = 0 (wet rock
// skirt extends to y = -2.2 so it grounds cleanly below WL = -0.6); spans X
// in [-length/2, +length/2], rises y = 0..height.
// +Z faces seaward (eroded limestone ledges, falcon perches & sea-cut base
// face +Z; -Z backs into the headland terrain mesh).
// ===========================================================================
export function cliffFace(seed = 0, length = 20, height = 14) {
  const L = clamp(Number.isFinite(length) ? length : 20, 4, 120);
  const H = clamp(Number.isFinite(height) ? height : 14, 2, 40);
  const r = seeded(0x7E0E, seed);

  const solid = [];
  const neon = []; // natural limestone bluff — zero neon (empty non-indexed BufferGeometry)
  const glows = [];
  const perches = [];

  // ~6 craggy stepped geological columns per 20 m (scales linearly with length, well under 2k tris / 20 m)
  const cols = Math.max(2, Math.round(L / 3.2));
  const colW = L / cols;

  // 6 strongly stepped coastal limestone strata: wide wave-cut sea ledge stepping back to bright chalk caprock
  const strata = [
    { t0: -2.2 / H, t1: 0.14, hex: C.wetRock,   protrude: 3.45, taper: 0.74 },
    { t0: 0.14,     t1: 0.34, hex: C.limeDark,  protrude: 2.55, taper: 0.80 },
    { t0: 0.34,     t1: 0.56, hex: C.limeShade, protrude: 1.95, taper: 0.86 },
    { t0: 0.56,     t1: 0.76, hex: C.limeMid,   protrude: 1.45, taper: 1.12 },
    { t0: 0.76,     t1: 0.91, hex: C.limeLight, protrude: 1.65, taper: 0.88 },
    { t0: 0.91,     t1: 1.00, hex: C.limeTop,   protrude: 1.30, taper: 0.96 },
  ];

  // Continuous solid rear backing core so adjacent columns never leak light through cracks
  solid.push(box(L, H + 2.2, 3.0, 0, (H - 2.2) * 0.5, -2.0, C.limeDark));

  for (let c = 0; c < cols; c++) {
    const cx = -L * 0.5 + (c + 0.5) * colW;
    const isEdge = c === 0 || c === cols - 1;
    // Dramatic headland buttress projection alternating along X
    const colOut = isEdge ? 0.1 : (c % 2 === 0 ? 0.85 : -0.45) + (r() - 0.5) * 0.65;
    const colWAdj = colW + 0.36;

    for (let s = 0; s < strata.length; s++) {
      const st = strata[s];
      const y0 = st.t0 * H;
      const y1 = st.t1 * H;
      const sh = Math.max(0.42, y1 - y0);
      const jitter = (r() - 0.5) * 0.85;
      const frontZ = Math.max(0.7, st.protrude + colOut + jitter);
      const backZ = -1.6;
      const d = frontZ - backZ;
      const zCenter = (frontZ + backZ) * 0.5;
      const skewX = (r() - 0.5) * 0.55;
      const kTopZ = clamp(st.taper + (r() - 0.5) * 0.16, 0.58, 1.22);
      const slantX = (r() - 0.5) * 0.45; // diagonal rock-face facet angle

      solid.push(
        shaped(colWAdj, sh + 0.10, d, cx, y0 + sh * 0.5, zCenter, st.hex, (lx, ly, lz) => [
          lx + (ly > 0 ? skewX : 0),
          ly,
          lz > 0 ? (ly > 0 ? lz * kTopZ : lz) + (lx > 0 ? slantX : -slantX) * 0.35 : lz,
        ])
      );

      // Angular limestone boulder/talus shelf jutting out at base or mid-cliff
      if (s === 0 && c % 2 === 0) {
        solid.push(
          frustum(colW * 0.85, 1.6, 1.8, cx + (r() - 0.5) * 0.5, -0.4, frontZ - 0.15, C.limeDark, 0.55, 0.45)
        );
      }

      // Natural seaward peregrine-falcon / swallow perch ledges + hardy coastal scrub tufts
      if ((s === 2 || s === 4) && (c % 2 === (s === 2 ? 0 : 1))) {
        const ledgeZ = zCenter + (d * 0.5) * kTopZ;
        perches.push([
          Math.round(cx * 100) / 100,
          Math.round(y1 * 100) / 100,
          Math.round((ledgeZ - 0.25) * 100) / 100,
        ]);
        // Lush coastal scrub & sea-grape bushes clinging to limestone shelves
        solid.push(
          cyl(0.65, 0.35, 0.62, 6, cx + (r() - 0.5) * 0.5, y1 + 0.24, ledgeZ - 0.42, r() < 0.5 ? C.palmA : C.palmB)
        );
      }
    }

    // Irregular chalk-white limestone rim cap + coastal turf tufts along the top edge
    solid.push(
      box(colWAdj, 0.42, 2.5, cx, H + 0.04, -0.3 + colOut * 0.35, C.limeTop)
    );
    if (c % 2 === 1) {
      solid.push(
        cyl(0.72, 0.45, 0.55, 6, cx, H + 0.38, 0.45 + colOut * 0.3, C.palmB),
        cyl(0.45, 0.32, 0.45, 5, cx + 0.65, H + 0.32, 0.25 + colOut * 0.3, C.palmC)
      );
    }
  }

  const colliders = [
    { x0: -L * 0.5, x1: L * 0.5, z0: -3.5, z1: 3.6, h: H + 0.25 },
  ];

  const anchors = {
    length: L,
    height: H,
    topY: H,
    westSeam: [-L * 0.5, 0, 0],
    eastSeam: [L * 0.5, 0, 0],
    perches,
  };

  return finalize(solid, neon, colliders, glows, anchors);
}

// ===========================================================================
// 13. STUNT RAMP — Palisade Heights Art-Deco coastal kicker ramp (T-025b)
// Local frame: origin at footprint centre on base y = 0; +Z is launch travel
// direction (foot at z = -len/2, y = 0; lip at z = +len/2, y = h).
// ===========================================================================
export function stuntRamp(seed = 0, len = 9, w = 5, h = 2.4) {
  const r = seeded(0x7d0d, seed);
  const accent = pick(r, [C.teal, C.coral]);
  const neonEdge = C.neonPink;
  const neonLip = C.neonCyan;
  const slope = h / len;
  const pitch = Math.atan(-slope);
  const slant = Math.hypot(len, h);
  const skirt = -0.45;

  const solid = [];
  const neon = [];
  const glows = [];

  // Sloped coral-orange stunt wedge with a -0.45 m below-grade footing skirt
  const wedge = new THREE.BoxGeometry(w, 1, len, 1, 1, 4);
  const pos = wedge.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const top = (z + len * 0.5) * slope;
    pos.setY(i, pos.getY(i) > 0 ? top : skirt);
  }
  wedge.computeVertexNormals();
  solid.push(tint(wedge, '#ff6a3d'));

  // Art-Deco limestone side cheek skirts hugging both outer flanks
  for (const s of [-1, 1]) {
    const cheek = new THREE.BoxGeometry(0.32, 1, len, 1, 1, 2);
    const cp = cheek.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const z = cp.getZ(i);
      const top = (z + len * 0.5) * slope + 0.08;
      cp.setY(i, cp.getY(i) > 0 ? top : skirt);
    }
    cheek.computeVertexNormals();
    cheek.translate(s * (w * 0.5 + 0.16), 0, 0);
    solid.push(tint(cheek, C.cream));
    // Pastel Deco speed-stripe along outer face
    solid.push(box(0.08, 0.20, slant * 0.92, s * (w * 0.5 + 0.34), h * 0.38, 0, accent, pitch));
    // Glowing neon rail along the top deck edge
    neon.push(box(0.11, 0.11, slant, s * (w * 0.5 + 0.06), h * 0.5 + 0.11, 0, neonEdge, pitch));
    // Launch-lip marker bollard + glow beacon
    solid.push(cyl(0.10, 0.12, 0.42, 6, s * (w * 0.5 + 0.20), h + 0.20, len * 0.5 - 0.16, C.iron));
    neon.push(cyl(0.11, 0.11, 0.16, 6, s * (w * 0.5 + 0.20), h + 0.48, len * 0.5 - 0.16, neonLip));
    glows.push([s * (w * 0.5 + 0.20), h + 0.52, len * 0.5 - 0.16, neonLip, 3.2]);
  }

  // High-contrast gold hazard stripes across the launch deck
  for (let k = 0.5; k < len - 0.4; k += 1.65) {
    const z = -len * 0.5 + k;
    const y = k * slope + 0.03;
    solid.push(box(w * 0.88, 0.04, 0.56, 0, y, z, C.laneYellow, pitch));
  }
  // Glowing cyan launch lip bar across the takeoff edge
  neon.push(box(w + 0.16, 0.10, 0.12, 0, h + 0.04, len * 0.5 + 0.02, neonLip));

  return finalize(solid, neon, [], glows, {
    lip: [0, h, len * 0.5],
    foot: [0, 0, -len * 0.5],
  });
}
