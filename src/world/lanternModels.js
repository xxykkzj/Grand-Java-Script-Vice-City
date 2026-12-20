/**
 * Neon Coast — Lantern Causeway & Lantern Key Models (A8 · D-002 Plan C, slice 1)
 *
 * Original procedural low-poly 1980s coastal Art-Deco / maritime models replacing
 * `src/world/lanternStubs.js` with an identical interface and local frames so the
 * swap in `src/world/lanternCauseway.js` is a one-line import change.
 *
 * Interface (matches `src/world/lanternStubs.js` & `src/world/palisadeModels.js`):
 * - Every export returns `{ solid, neon, colliders, glows, anchors }`
 *   (and `bascule()` also returns `leaves: [{ solid, pivot, dir }]`, plus
 *   `barriers: [{ solid, neon, pivot, side, end }]` for optional animated gates).
 * - `solid` and `neon`: non-indexed `THREE.BufferGeometry` (`position`, `normal`,
 *   `color`; no `uv`, no NaN/Infinity, zero pure `#ffffff` vertices).
 * - `colliders`: `[{ x0, x1, z0, z1, h }]` in local space.
 * - `glows`: `[[x, y, z, '#rrggbb', size, base]]` in local space.
 * - `anchors`: named coordinates / metadata in local space.
 * - Local frame: origin on road centreline (or piece footprint centre), deck top
 *   at `y = 0`, `+Z` along the causeway (Palisade -> Sawgrass), `X` across it
 *   (`HW = 6` m to parapet inner faces).
 * - Determinism: identical `(seed, ...)` always produces identical geometry and
 *   metadata.
 *
 * Export                             | Local +Z              | Notes
 * -----------------------------------|-----------------------|----------------------------------------
 * deckSegment(seed, len)             | Along causeway        | Road deck, Deco parapets, neon, bents
 * deckJoint(seed)                    | Along causeway (yaw 0)| Round bend cap & marine caisson pier
 * archSpan(seed, len, yFn, open)     | Along causeway        | 7.4 m clearance bowstring neon arch
 * lampPost(seed)                     | Along parapet (+X in) | Coach-lantern Deco causeway lamp
 * bascule(seed, gap, opts)           | Along causeway        | 4 towers, 2 leaves, barriers, signs
 * tollPlazaDiner(seed)               | Front / forecourt     | Lamplighter Diner + toll canopy + neon
 * lookout(seed)                      | Out to sea / sunset   | Cedar sunset deck, lanterns, telescope
 * eastGate(seed)                     | Into Sawgrass park    | Timber park arch & stilted ranger booth
 * isletGround(seed, rx, rz)          | World +Z (yaw 0)      | Lantern Key limestone reef, sand, palms
 */

import * as THREE from 'three';
import { box, cyl, tint, merge, rng, clamp, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

const HW = 6; // parapet inner faces (matches world/links.js LANTERN.hw)

// ---------------------------------------------------------------------------
// Palette — warm coastal 1980s limestone, sun-washed cream, coral-red & teal
// nautical Deco accents, weathered cypress timber, and vivid night neon.
// Pure `#ffffff` is never used (reserved for repaint shaders).
// ---------------------------------------------------------------------------
const C = {
  // Concrete, limestone & road surfaces
  cream:       '#f4ede3',
  stucco:      '#efe5d6',
  stuccoWarm:  '#f2dfc4',
  stuccoDk:    '#d8cbb8',
  concrete:    '#d5cdc0',
  concreteMid: '#bcb3a5',
  concreteDk:  '#948b7e',
  tidal:       '#6e6b62',
  asphalt:     '#353244',
  asphaltLt:   '#464258',
  walk:        '#cabfa9',
  laneYellow:  '#ffd166',
  laneWhite:   '#f0eadf',

  // Coastal Deco & maritime accents
  coral:       '#e84558',
  coralLt:     '#f47c82',
  coralDeep:   '#bd2d40',
  teal:        '#1ec4b8',
  tealDeep:    '#157e7c',
  tealSoft:    '#6ad8ce',
  navy:        '#22354f',
  glass:       '#1f4966',
  glassLt:     '#4f96b3',
  brass:       '#d9a84e',
  hazardYel:   '#f5c338',
  signWhite:   '#f2ece2',

  // Metals, timber & foliage
  chrome:      '#d7e0ea',
  steel:       '#8f98a8',
  steelDk:     '#52586a',
  iron:        '#2b273a',
  timber:      '#855c3c',
  timberLt:    '#b68659',
  timberDk:    '#4f3522',
  cedar:       '#9e6b43',
  parkGreen:   '#256b5e',
  parkGreenLt: '#3a8c7b',
  sand:        '#d4be92',
  sandWarm:    '#dec99e',
  rockLt:      '#a69b8d',
  rockDk:      '#7b7368',
  turf:        '#6fa15e',
  turfLt:      '#85b570',
  palmA:       '#2c8c56',
  palmB:       '#43aa68',
  palmC:       '#5ec27a',
  trunkA:      '#917155',
  trunkB:      '#755940',

  // Emissive night neon & lamp cores (no pure #ffffff)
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

// ---------------------------------------------------------------------------
// Geometry & determinism helpers
// ---------------------------------------------------------------------------
const _UP = new THREE.Vector3(0, 1, 0);
const _DIR = new THREE.Vector3();
const _QUAT = new THREE.Quaternion();

function seeded(salt, seed = 0) {
  const s = (((seed | 0) * 2654435761) ^ salt) >>> 0;
  return rng(s || 1);
}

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
    ...extra,
  };
}

// Oriented 3D rectangular strut connecting A -> B (12 tris, clean outward normals).
function addBeam(parts, ax, ay, az, bx, by, bz, w, d, hex) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return;
  const g = new THREE.BoxGeometry(w, len, d);
  _DIR.set(dx / len, dy / len, dz / len);
  if (_DIR.y < -0.9999) {
    g.rotateX(PI);
  } else {
    _QUAT.setFromUnitVectors(_UP, _DIR);
    g.applyQuaternion(_QUAT);
  }
  g.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  parts.push(tint(g, hex));
}

// Tapered Jersey-style parapet running along Z (wider at bottom, asymmetric top shift).
function parapetZ(len, h, wBot, wTop, x, yBot, z, xShiftTop, hex) {
  const k = wTop / wBot;
  return shaped(wBot, h, len, x, yBot + h * 0.5, z, hex, (lx, ly, lz) => [
    ly > 0 ? lx * k + xShiftTop : lx,
    ly,
    lz,
  ]);
}

// Tapered frustum resting on yBot.
function frustum(w, h, d, x, yBot, z, hex, kx = 0.72, kz = 0.72) {
  return shaped(w, h, d, x, yBot + h * 0.5, z, hex, (lx, ly, lz) => [
    ly > 0 ? lx * kx : lx,
    ly,
    ly > 0 ? lz * kz : lz,
  ]);
}

// Default cosine-ramp arch height profile matching links.js LANTERN arch (rise 7.4, ramp 40, flat 30).
function defaultArchY(z, len = 110, rise = 7.4, flat = 30) {
  const az = Math.abs(z);
  const hf = flat * 0.5;
  const ramp = Math.max(1, len * 0.5 - hf);
  if (az <= hf) return rise;
  if (az >= len * 0.5) return 0;
  const t = (len * 0.5 - az) / ramp;
  return rise * 0.5 * (1 - Math.cos(PI * t));
}

// ===========================================================================
// 1. DECK SEGMENT — straight causeway run `len` m long, deck top at y = 0
// Local frame: origin at centre, road along Z (z in [-len/2, +len/2]),
// parapets' inner faces at x = ±HW (±6 m).
// ===========================================================================
export function deckSegment(seed = 0, len = 48) {
  const L = Math.max(1, Number(len) || 48);
  const S = [], N = [];

  // Structural concrete box slab (top at y = -0.02, bottom at y = -0.92) & recessed belly girder
  S.push(
    box(HW * 2 + 1.0, 0.90, L, 0, -0.47, 0, C.concrete),
    box(HW * 2 - 1.6, 0.36, L, 0, -1.04, 0, C.concreteDk),
    // Dark slate-violet asphalt carriageway (10 m wide, top at y = +0.02)
    box(HW * 2 - 2.0, 0.04, L, 0, 0.00, 0, C.asphalt),
    // Double golden-yellow centreline + subtle white edge lines
    box(0.12, 0.014, L, -0.17, 0.028, 0, C.laneYellow),
    box(0.12, 0.014, L,  0.17, 0.028, 0, C.laneYellow),
    box(0.11, 0.012, L, -(HW - 1.18), 0.027, 0, C.laneWhite),
    box(0.11, 0.012, L,  (HW - 1.18), 0.027, 0, C.laneWhite)
  );

  // Raised pedestrian kerbs, chamfered Art-Deco parapets, coastal fascia & outer neon ribbon
  for (const sx of [-1, 1]) {
    S.push(
      // Promenade walkway kerb (x in [5.0, 6.0], top y = 0.16)
      box(1.0, 0.18, L, sx * (HW - 0.5), 0.07, 0, C.walk),
      // Chamfered coastal concrete parapet (inner face >= HW = 6.0, top y = 0.90)
      parapetZ(L, 0.74, 0.52, 0.36, sx * (HW + 0.26), 0.16, 0, sx * 0.04, C.stucco),
      // Cream Art-Deco top coping rail (y = 0.90..1.00)
      box(0.44, 0.10, L, sx * (HW + 0.28), 0.95, 0, C.cream),
      // Outer teal/coral coastal fascia trim band beneath parapet
      box(0.14, 0.20, L, sx * (HW + 0.54), -0.22, 0, sx > 0 ? C.teal : C.coralLt)
    );
    // Continuous outer neon strip (cyan on +X bay side, hot pink on -X sea side)
    N.push(box(0.08, 0.11, L, sx * (HW + 0.54), 0.58, 0, sx > 0 ? C.neonCyan : C.neonPink));
  }

  // Substructure bents & stepped Deco parapet pilasters every ~24 m
  const n = Math.max(1, Math.round(L / 24));
  const step = L / n;
  for (let i = 0; i < n; i++) {
    const z = -L * 0.5 + (i + 0.5) * step;
    // Chamfered hammerhead pier cap beam & underwater cross-tie
    S.push(
      box(HW * 2 - 1.0, 0.72, 1.8, 0, -1.42, z, C.concreteMid),
      box(HW * 2 - 3.0, 0.48, 0.9, 0, -3.20, z, C.concreteDk)
    );
    for (const sx of [-1, 1]) {
      // Twin tapered marine columns extending deep below waterline + dark tidal collar
      S.push(
        cyl(0.66, 0.80, 6.2, 6, sx * (HW - 2.0), -4.75, z, C.concreteMid),
        cyl(0.84, 0.90, 1.0, 6, sx * (HW - 2.0), -0.95, z, C.tidal),
        // Stepped Deco parapet pilaster & teal cap aligned with bent
        box(0.62, 1.12, 0.82, sx * (HW + 0.30), 0.54, z, C.cream),
        box(0.50, 0.16, 0.68, sx * (HW + 0.30), 1.18, z, sx > 0 ? C.teal : C.coral)
      );
    }
  }

  return out(S, N, {
    anchors: {
      deckY: 0,
      length: L,
      width: HW * 2,
      startSeam: [0, 0, -L * 0.5],
      endSeam: [0, 0, L * 0.5],
    },
  });
}

// ===========================================================================
// 2. DECK JOINT — circular bend cap & marine caisson pier at polyline bends
// Local frame: origin at bend vertex, deck top at y = 0, yaw = 0.
// ===========================================================================
export function deckJoint(seed = 0) {
  const S = [];
  // Stepped concrete deck drum (slightly below segment asphalt so no z-fighting)
  S.push(
    cyl(HW + 0.54, HW + 0.54, 0.88, 16, 0, -0.48, 0, C.concrete),
    cyl(HW + 0.62, HW + 0.62, 0.22, 16, 0, -0.22, 0, C.stuccoDk),
    // Carriageway wedge filler disc (y = -0.005..+0.015, seamlessly bridges outer bend)
    cyl(HW - 0.96, HW - 0.96, 0.03, 16, 0, 0.00, 0, C.asphalt),
    // Walkway ring wedge filler
    cyl(HW + 0.02, HW + 0.02, 0.14, 16, 0, -0.05, 0, C.walk),
    // Sturdy central marine caisson pier & weathered tidal fender collar
    cyl(2.6, 3.1, 1.1, 10, 0, -1.40, 0, C.concreteMid),
    cyl(2.1, 2.5, 6.2, 10, 0, -4.85, 0, C.concreteDk),
    cyl(2.55, 2.65, 1.0, 10, 0, -0.95, 0, C.tidal)
  );
  return out(S, [], {
    anchors: { deckY: 0, radius: HW + 0.54 },
  });
}

// ===========================================================================
// 3. ARCH SPAN — Lantern Arch: 7.4 m fixed boat-clearance bowstring arch
// Local frame: origin at span centre, z in [-len/2, +len/2], deck height yFn(z).
// Boat channel sits clear under z in [-open, +open] (default open = 20 m).
// ===========================================================================
export function archSpan(seed = 0, len = 110, yFn = null, open = 20) {
  const L = Math.max(20, Number(len) || 110);
  const OP = Math.max(6, Number(open) || 20);
  const yAt = typeof yFn === 'function' ? yFn : (z) => defaultArchY(z, L);

  const S = [], N = [], glows = [];
  const crownY = yAt(0);

  // Build adaptive z breakpoints: smooth 5 m slices on ramps, 1 long slice across flat crown
  const zs = [];
  const half = L * 0.5;
  let cur = -half;
  while (cur < half - 0.01) {
    zs.push(cur);
    const s0 = Math.abs(yAt(Math.min(half, cur + 1)) - yAt(Math.max(-half, cur - 1)));
    if (s0 < 0.015 && Math.abs(cur) < OP) {
      // Flat crown: jump across the flat section in one clean span
      let next = cur + 5.0;
      while (next < half - 0.01 && Math.abs(yAt(next) - yAt(cur)) < 0.02) next = Math.min(half, next + 5.0);
      cur = Math.max(cur + 5.0, next - 5.0);
      if (Math.abs(yAt(Math.min(half, cur + 5.0)) - yAt(cur)) < 0.02) cur = Math.min(half, cur + 5.0);
    } else {
      cur = Math.min(half, cur + 5.0);
    }
  }
  zs.push(half);

  // Sloped deck, walkways, parapets & golden-amber neon ribbons
  for (let i = 0; i < zs.length - 1; i++) {
    const z0 = zs[i], z1 = zs[i + 1];
    const y0 = yAt(z0), y1 = yAt(z1);
    const zm = (z0 + z1) * 0.5, ym = (y0 + y1) * 0.5;
    const segLen = Math.hypot(z1 - z0, y1 - y0) + 0.08;
    const rx = -Math.atan2(y1 - y0, z1 - z0);
    // Keep deck slim over the open boat channel for maximum headroom
    const inChannel = Math.abs(zm) < OP - 1.0;
    const slabH = inChannel ? 0.64 : 0.88;

    S.push(
      box(HW * 2 + 1.0, slabH, segLen, 0, ym - slabH * 0.5 - 0.02, zm, C.concrete, rx),
      box(HW * 2 - 2.0, 0.04, segLen, 0, ym + 0.00, zm, C.asphalt, rx),
      box(0.30, 0.014, segLen, 0, ym + 0.028, zm, C.laneYellow, rx)
    );
    for (const sx of [-1, 1]) {
      S.push(
        box(1.0, 0.16, segLen, sx * (HW - 0.5), ym + 0.06, zm, C.walk, rx),
        box(0.46, 0.92, segLen, sx * (HW + 0.26), ym + 0.48, zm, C.cream, rx)
      );
      N.push(box(0.08, 0.11, segLen, sx * (HW + 0.53), ym + 0.60, zm, C.neonGold, rx));
    }
  }

  // Approach piers outside the navigable boat channel (|z| > open + 2)
  for (const sz of [-1, 1]) {
    const startZ = OP + 13;
    for (let az = startZ; az < half - 6; az += 16) {
      const pz = sz * az;
      const py = yAt(pz);
      const colH = Math.max(2.0, py + 7.2);
      S.push(box(HW * 2 - 1.2, 0.72, 1.7, 0, py - 1.18, pz, C.concreteMid));
      for (const sx of [-1, 1]) {
        S.push(
          cyl(0.64, 0.78, colH, 6, sx * (HW - 2.0), py - 1.3 - colH * 0.5, pz, C.concreteMid),
          cyl(0.84, 0.90, 1.0, 6, sx * (HW - 2.0), -0.95, pz, C.tidal)
        );
      }
    }
  }

  // Twin channel gateway piers & marine timber fenders at z = ±open
  for (const sz of [-1, 1]) {
    const pz = sz * OP;
    const py = yAt(pz);
    const pierTop = py - 0.6;
    const pierH = pierTop + 7.6;
    // Heavy main channel pier & concrete rub-skirt
    S.push(
      box(HW * 2 + 2.4, pierH, 3.2, 0, pierTop - pierH * 0.5, pz, C.concreteMid),
      box(HW * 2 + 3.8, 1.5, 4.2, 0, -0.45, pz, C.tidal),
      // Timber rub-fender bumpers at waterline facing into the boat channel
      box(HW * 2 + 3.4, 0.9, 0.45, 0, -0.42, pz - sz * 2.1, C.timber)
    );
    for (const sx of [-1, 1]) {
      // Art-Deco fluted arch-springing pylons rising above the parapet at each pier corner
      S.push(
        box(1.4, 3.0, 2.2, sx * (HW + 0.85), py + 1.4, pz, C.cream),
        box(1.56, 0.32, 2.36, sx * (HW + 0.85), py + 2.95, pz, C.teal),
        // Fender dolphin piling cluster beside channel edge
        cyl(0.45, 0.52, 4.0, 6, sx * (HW + 2.1), 0.2, pz, C.timberDk)
      );
      // Red/green marine nav markers at water clearance + red aviation/deck markers at top
      const navCol = sx > 0 ? C.neonGreen : C.neonRed;
      N.push(
        box(0.24, 0.24, 0.24, sx * (HW + 2.1), 2.32, pz, navCol),
        box(0.26, 0.26, 0.26, sx * (HW + 0.85), py + 3.28, pz, C.neonRed)
      );
      glows.push(
        [sx * (HW + 2.1), 2.45, pz, navCol, 3.2, 0.25],
        [sx * (HW + 0.85), py + 3.45, pz, C.neonRed, 3.4, 0.2]
      );
    }
  }

  // Twin signature Art-Deco bowstring arch ribs rising gracefully over the boat channel
  const archSpanZ = OP;
  const archTopY = crownY + 6.4; // generous vertical clearance over the elevated crown
  const springY = Math.max(0.8, yAt(OP) - 0.2);
  const archSegs = 8;
  const ribX = HW + 0.62;

  for (let i = 0; i < archSegs; i++) {
    const t0 = -1 + (2 * i) / archSegs;
    const t1 = -1 + (2 * (i + 1)) / archSegs;
    const z0 = t0 * archSpanZ, z1 = t1 * archSpanZ;
    const y0 = springY + (archTopY - springY) * (1 - t0 * t0);
    const y1 = springY + (archTopY - springY) * (1 - t1 * t1);

    for (const sx of [-1, 1]) {
      // Main cream Deco arch rib + lower teal flange
      addBeam(S, sx * ribX, y0, z0, sx * ribX, y1, z1, 0.72, 0.92, C.cream);
      addBeam(S, sx * (ribX + 0.16), y0 - 0.36, z0, sx * (ribX + 0.16), y1 - 0.36, z1, 0.22, 0.26, C.teal);
      // Glowing cyan & pink neon contour tube along the arch rib
      addBeam(N, sx * (ribX + 0.42), y0, z0, sx * (ribX + 0.42), y1, z1, 0.14, 0.14, sx > 0 ? C.neonCyan : C.neonPink);

      // Vertical hanger rods tying the elevated deck to the arch rib
      if (i >= 2 && i <= archSegs - 2) {
        const dyDeck = yAt(z0) + 0.4;
        if (y0 - dyDeck > 1.2) {
          addBeam(S, sx * ribX, dyDeck, z0, sx * ribX, y0 - 0.3, z0, 0.16, 0.16, C.chrome);
        }
      }
    }

    // Overhead Deco cross-portal bracing beams where arch is high above traffic (y > crownY + 4.8)
    if (i >= 3 && i <= archSegs - 3 && y0 > crownY + 4.8) {
      S.push(box(ribX * 2, 0.42, 0.48, 0, y0, z0, C.teal));
    }
  }

  // Crown medallion & glowing zenith lantern beacon on the arch apex
  S.push(
    box(ribX * 2 + 0.6, 0.68, 1.1, 0, archTopY + 0.06, 0, C.cream),
    box(3.2, 1.05, 1.25, 0, archTopY + 0.22, 0, C.coral)
  );
  N.push(
    box(ribX * 2 - 1.2, 0.14, 0.16, 0, archTopY + 0.06, 0.62, C.neonGold),
    box(ribX * 2 - 1.2, 0.14, 0.16, 0, archTopY + 0.06, -0.62, C.neonGold),
    box(0.45, 0.45, 0.45, 0, archTopY + 0.92, 0, C.neonWarm)
  );
  glows.push([0, archTopY + 1.0, 0, C.neonAmber, 6.5, 0.15]);

  return out(S, N, {
    glows,
    anchors: {
      deckY: 0,
      crownY,
      archTopY,
      clearHeight: crownY - 0.66,
      channelZ0: -OP,
      channelZ1: OP,
    },
  });
}

// ===========================================================================
// 4. LAMP POST — iconic 1980s "Lantern" causeway lamp mounted on the parapet
// Local frame: origin at parapet base (y = 0); arm (+X) reaches inward across
// the deck toward the carriageway.
// ===========================================================================
export function lampPost(seed = 0) {
  const S = [], N = [];
  // Stepped Art-Deco stone plinth blending into parapet (y = 0..1.05)
  S.push(
    box(0.42, 1.04, 0.42, 0, 0.52, 0, C.concreteMid),
    box(0.32, 0.16, 0.32, 0, 1.10, 0, C.teal),
    // Tapered dark-iron fluted pole with retro Deco brass rings
    cyl(0.085, 0.135, 5.55, 6, 0, 3.92, 0, C.iron),
    cyl(0.14, 0.15, 0.18, 6, 0, 2.35, 0, C.brass),
    cyl(0.12, 0.13, 0.18, 6, 0, 5.85, 0, C.coral),
    // Top Deco finial cap
    cyl(0.03, 0.11, 0.36, 6, 0, 6.86, 0, C.teal),
    // Swept cantilevered bracket arm reaching along +X over carriageway + scrolled brace
    box(1.82, 0.10, 0.10, 0.88, 6.62, 0, C.iron),
    // Decorative nautical fin crest on outer (-X) side
    box(0.42, 0.12, 0.08, -0.22, 6.56, 0, C.teal)
  );
  addBeam(S, 0.05, 5.95, 0, 1.05, 6.60, 0, 0.075, 0.075, C.brass);

  // Hexagonal maritime coach-lantern hood & base finial hanging at x = 1.72
  S.push(
    cyl(0.10, 0.36, 0.22, 6, 1.72, 6.50, 0, C.iron),
    cyl(0.26, 0.10, 0.12, 6, 1.72, 5.94, 0, C.brass)
  );
  // Warm golden glowing lantern diffuser core
  N.push(cyl(0.22, 0.19, 0.40, 6, 1.72, 6.20, 0, C.neonWarm));

  return out(S, N, {
    glows: [[1.72, 6.12, 0, C.neonAmber, 6.8, 0]],
    anchors: { lamp: [1.72, 6.20, 0], topY: 7.04 },
  });
}

// ===========================================================================
// 5. BASCULE — Driftwood Bascule (and Lagoon Bascule):
// Four 14.5 m Art-Deco control towers, heel piers with marine fenders, overhead
// gantry signboards, gate barrier pedestals & arms, flashing gate signal masts,
// approach warning signboards, and two counterweighted truss leaves.
//
// Local frame: origin at gap centre, deck top y = 0, +Z along causeway.
// `leaves`: [{ solid, pivot: [0, 0, -dir * gap / 2], dir }] (dir = +1, -1).
// `barriers`: [{ solid, neon, pivot: [x, y, z], side, end }] — optional animated
//   arms in horizontal-closed orientation (pivot rotation Z lifts them).
//   By default `opts.staticBarriers !== false` renders raised (~80 deg) static
//   arms into `solid`/`neon` so a 1-line import swap displays complete gates
//   without blocking closed-bridge traffic.
// ===========================================================================
export function bascule(seed = 0, gap = 26, opts = {}) {
  const G = Math.max(12, Number(gap) || 26);
  const staticBarriers = opts.staticBarriers !== false;
  const S = [], N = [], glows = [];
  const towerAnchors = [];
  const barrierAnchors = [];
  const barriers = [];

  for (const sz of [-1, 1]) {
    const pierZ = sz * (G * 0.5 + 2.0);
    const gateZ = sz * (G * 0.5 + 6.0); // matches links.js sp.gates = [s0 - 6, s1 + 6]

    // ---- Marine heel pier & recessed counterweight pit under the hinge
    // Flanking deep pier bulkheads + rear apron leaving an open pit at z in [gap/2..gap/2+1.6]
    S.push(
      box(HW * 2 + 5.2, 7.6, 2.6, 0, -4.15, pierZ + sz * 0.9, C.concreteMid),
      box(HW * 2 + 6.2, 1.4, 4.8, 0, -0.85, pierZ, C.tidal),
      // Rear abutment deck slab tying smoothly into the approaching causeway run
      box(HW * 2 + 1.0, 0.90, 2.2, 0, -0.47, pierZ + sz * 1.1, C.concrete),
      box(HW * 2 - 2.0, 0.04, 2.2, 0, 0.00, pierZ + sz * 1.1, C.asphalt),
      // Flanking pier cheek walls supporting the hinge trunnions at x = ±(HW + 1.4)
      box(2.4, 7.6, 4.4, -(HW + 1.4), -3.85, pierZ, C.concrete),
      box(2.4, 7.6, 4.4,  (HW + 1.4), -3.85, pierZ, C.concrete),
      // Timber marine rub-fenders at waterline facing into the boat channel (cleanly below deck y = 0)
      box(HW * 2 + 5.6, 0.90, 0.48, 0, -0.62, sz * (G * 0.5 + 0.15), C.timber)
    );

    // ---- Pair of Art-Deco Bridge Control Towers at x = ±(HW + 1.7) = ±7.7
    // Inner face sits at |x| = 7.7 - 1.24 = 6.46 m, leaving clear room for rising leaves (<= 6.32 m)
    for (const sx of [-1, 1]) {
      const tx = sx * (HW + 1.7);
      towerAnchors.push([tx, 14.8, pierZ]);

      // Stepped limestone pedestal plinth & fluted Deco shaft
      S.push(
        box(2.68, 2.2, 2.88, tx, 1.1, pierZ, C.concreteMid),
        box(2.48, 7.2, 2.52, tx, 5.7, pierZ, C.stucco),
        // Deco coral & teal horizontal speed-bands
        box(2.60, 0.42, 2.64, tx, 2.4, pierZ, C.teal),
        box(2.60, 0.36, 2.64, tx, 8.9, pierZ, C.coral),
        // Glazed bridge-tender control cabin (y = 9.2..11.8)
        box(2.58, 2.4, 2.62, tx, 10.4, pierZ, C.glass),
        // Corner structural mullions & projecting Deco sun-visor eyebrow
        box(2.70, 0.24, 2.74, tx, 9.25, pierZ, C.cream),
        box(3.16, 0.28, 3.16, tx, 11.72, pierZ, C.cream),
        // Stepped coral-red pagoda/Deco crown & chrome spire finial (height ~14.7 m)
        box(2.84, 0.65, 2.84, tx, 12.18, pierZ, C.coral),
        frustum(2.56, 1.05, 2.56, tx, 12.50, pierZ, C.cream, 0.68, 0.68),
        frustum(1.76, 0.68, 1.76, tx, 13.55, pierZ, C.coralDeep, 0.48, 0.48),
        cyl(0.05, 0.12, 0.85, 6, tx, 14.52, pierZ, C.chrome),
        // Protective dolphin piling outside each pier corner
        cyl(0.48, 0.56, 4.2, 6, sx * (HW + 3.4), 0.25, pierZ - sz * 1.4, C.timberDk)
      );

      // Vertical electric-cyan neon ribs (inner & seaward faces) + warm glowing cab band + red beacon
      const navCol = sx > 0 ? C.neonGreen : C.neonRed;
      N.push(
        box(0.12, 8.8, 0.14, tx - sx * 1.28, 5.8, pierZ, C.neonCyan),
        box(0.14, 8.8, 0.12, tx + sx * 1.28, 5.8, pierZ, C.neonPink),
        // Warm backlit control-cab transom glow strip
        box(2.66, 0.34, 2.70, tx, 10.85, pierZ, C.neonWarmDim),
        // Top red warning beacon globe + channel fender nav light
        box(0.34, 0.34, 0.34, tx, 14.95, pierZ, C.neonRed),
        box(0.24, 0.24, 0.24, sx * (HW + 3.4), 2.48, pierZ - sz * 1.4, navCol)
      );
      glows.push(
        [tx, 15.05, pierZ, C.neonRed, 4.4, 0.3],
        [tx, 10.8, pierZ, C.neonAmber, 4.0, 0.05],
        [sx * (HW + 3.4), 2.6, pierZ - sz * 1.4, navCol, 3.0, 0.25]
      );
    }

    // ---- Overhead Portal Gantry & Bridge Nameplate Signboard (y = 6.9..8.4 m, 6.8 m clear headroom)
    const spanW = (HW + 1.7) * 2 - 2.4;
    S.push(
      box(spanW, 0.46, 0.72, 0, 7.12, pierZ, C.tealDeep),
      box(spanW, 0.26, 0.84, 0, 8.28, pierZ, C.cream),
      // Main nameplate signboard panel (plain coloured Deco placard, facing approaching traffic)
      box(9.8, 1.05, 0.34, 0, 7.72, pierZ + sz * 0.42, C.navy),
      box(9.2, 0.72, 0.08, 0, 7.72, pierZ + sz * 0.62, C.teal),
      // Decorative Deco coral side-wings flanking the signboard
      box(1.1, 0.68, 0.38, -5.45, 7.72, pierZ + sz * 0.42, C.coral),
      box(1.1, 0.68, 0.38,  5.45, 7.72, pierZ + sz * 0.42, C.coral)
    );
    N.push(
      box(9.6, 0.10, 0.10, 0, 8.24, pierZ + sz * 0.65, C.neonGold),
      box(9.6, 0.10, 0.10, 0, 7.20, pierZ + sz * 0.65, C.neonCyan)
    );
    glows.push([0, 7.75, pierZ + sz * 0.9, C.neonGold, 5.2, 0.12]);

    // ---- Barrier Gate Stations, Barrier Arms, Gate Lamps & Approach Signboards at z = gateZ
    for (const sx of [-1, 1]) {
      const gx = sx * (HW + 0.56);
      const pivot = [gx, 1.12, gateZ];
      barrierAnchors.push({ pivot, side: sx, end: sz, length: 5.2 });

      // Heavy yellow-and-slate mechanical gate pedestal & warning stripes
      S.push(
        box(0.76, 0.22, 0.86, gx, 0.11, gateZ, C.concreteDk),
        box(0.58, 1.18, 0.56, gx, 0.78, gateZ, C.hazardYel),
        box(0.62, 0.24, 0.60, gx, 0.45, gateZ, C.iron),
        box(0.62, 0.18, 0.62, gx, 1.40, gateZ, C.coral),
        // Pivot axle drum
        cyl(0.14, 0.14, 0.66, 6, gx, 1.12, gateZ, C.steelDk, PI * 0.5)
      );

      // Build reusable striped barrier boom arm in its local hinge frame (extends along -sx from 0 to 5.2 m)
      const armLen = 5.2;
      const buildArmParts = (raised) => {
        const AS = [], AN = [];
        const segs = 8;
        const segL = armLen / segs;
        // Counterweight box behind hinge (+sx)
        AS.push(box(0.85, 0.26, 0.20, sx * 0.42, 0, 0, C.steelDk));
        AS.push(box(0.32, 0.34, 0.26, sx * 0.76, 0, 0, C.iron));
        // Red & cream striped barrier boom
        for (let k = 0; k < segs; k++) {
          const cx = -sx * ((k + 0.5) * segL);
          AS.push(box(segL + 0.01, 0.14, 0.08, cx, 0, 0, k % 2 === 0 ? C.coral : C.signWhite));
        }
        // Three glowing red gate-arm warning lamps along top of boom
        for (const f of [0.28, 0.56, 0.84]) {
          AN.push(box(0.14, 0.14, 0.12, -sx * (armLen * f), 0.11, 0, C.neonRed));
        }
        if (raised) {
          // Rotate arm upright (~80 deg) so it stands cleanly clear above the parapet:
          // arm extends along -sx, so rotating by -sx * 1.40 lifts +y = (-sx)*sin(-sx*1.40) > 0
          const ang = -sx * 1.40;
          for (const g of AS) { g.rotateZ(ang); g.translate(pivot[0], pivot[1], pivot[2]); }
          for (const g of AN) { g.rotateZ(ang); g.translate(pivot[0], pivot[1], pivot[2]); }
        }
        return { AS, AN };
      };

      // Always expose local-frame arm geometry for future barrier animation (T-042)
      const animArm = buildArmParts(false);
      barriers.push({
        solid: merge(animArm.AS),
        neon: merge(animArm.AN),
        pivot,
        side: sx,
        end: sz,
      });

      // Default: include upright arms in static geometry so 1-line swap shows full gates
      if (staticBarriers) {
        const stArm = buildArmParts(true);
        S.push(...stArm.AS);
        N.push(...stArm.AN);
      }

      // Flashing Gate Signal Mast & Roadside Warning Signboard right beside the gate pedestal
      const mastZ = gateZ + sz * 0.92;
      S.push(
        cyl(0.09, 0.12, 4.1, 6, gx, 2.05, mastZ, C.iron),
        // Twin stacked hooded signal head housing facing approaching traffic
        box(0.46, 1.05, 0.34, gx, 3.65, mastZ + sz * 0.16, C.iron),
        // Sun visors over top & bottom signal lenses
        box(0.44, 0.08, 0.24, gx, 3.96, mastZ + sz * 0.36, C.steelDk),
        box(0.44, 0.08, 0.24, gx, 3.48, mastZ + sz * 0.36, C.steelDk),
        // Roadside warning signboard placard (yellow diamond/rect + red/white stripe border)
        box(0.95, 0.85, 0.10, gx - sx * 0.18, 2.48, mastZ + sz * 0.16, C.hazardYel),
        box(0.76, 0.18, 0.12, gx - sx * 0.18, 2.66, mastZ + sz * 0.18, C.coral),
        box(0.76, 0.14, 0.12, gx - sx * 0.18, 2.34, mastZ + sz * 0.18, C.iron)
      );
      // Glowing red & amber gate signal lenses + halos
      N.push(
        box(0.28, 0.28, 0.10, gx, 3.82, mastZ + sz * 0.33, C.neonRed),
        box(0.28, 0.28, 0.10, gx, 3.34, mastZ + sz * 0.33, C.neonAmber)
      );
      glows.push(
        [gx, 3.82, mastZ + sz * 0.48, C.neonRed, 3.0, 0.22],
        [gx, 3.34, mastZ + sz * 0.48, C.neonAmber, 2.2, 0.12]
      );
    }
  }

  // ---- Two Animated Counterweighted Bascule Leaves
  // Each leaf sits in its heel pivot's frame: pivot at [0, 0, -dir * G / 2],
  // extending along +Z * dir from 0 to L = G / 2 - 0.08.
  // lanternCauseway.js rotates `pivot.rotation.x = -dir * lift * MAX_LIFT`.
  const leaves = [];
  for (const dir of [1, -1]) {
    const L = G * 0.5 - 0.08;
    const LS = [];
    const zc = dir * L * 0.5;

    // Main flush road deck plate & asphalt carriageway (top at y = 0.02, matches deckSegment)
    LS.push(
      box(HW * 2 + 0.36, 0.28, L, 0, -0.14, zc, C.steel),
      box(HW * 2 - 2.0, 0.04, L, 0, 0.00, zc, C.asphalt),
      // Yellow centreline markings, crisp white edge stripes & bold yellow/coral nose hazard beam
      box(0.12, 0.014, L - 0.5, -0.17, 0.028, zc, C.laneYellow),
      box(0.12, 0.014, L - 0.5,  0.17, 0.028, zc, C.laneYellow),
      box(0.12, 0.012, L - 0.4, -(HW - 1.18), 0.027, zc, C.laneWhite),
      box(0.12, 0.012, L - 0.4,  (HW - 1.18), 0.027, zc, C.laneWhite),
      box(HW * 2 - 1.8, 0.03, 0.44, 0, 0.022, dir * (L - 0.24), C.hazardYel),
      box(HW * 2 - 2.2, 0.028, 0.26, 0, 0.023, dir * (L - 0.72), C.coral),
      // Locking nose bumper plate & reflective cyan/amber tip band under the meeting tip
      box(HW * 2 + 0.1, 0.34, 0.28, 0, -0.22, dir * (L - 0.15), C.coral),
      box(HW * 2 - 0.8, 0.14, 0.36, 0, -0.35, dir * (L - 0.48), C.hazardYel),
      box(HW * 2 - 1.4, 0.10, 0.22, 0, -0.36, dir * (L - 0.86), C.neonCyan)
    );

    // Flush steel-grid deck expansion ribs & kerb reflector studs (reads clearly from approach when raised)
    const ribs = 4;
    for (let k = 1; k <= ribs; k++) {
      const rz = dir * ((k / (ribs + 1)) * (L - 1.2) + 0.4);
      LS.push(box(HW * 2 - 2.4, 0.016, 0.22, 0, 0.022, rz, C.steelDk));
      for (const sx of [-1, 1]) {
        LS.push(
          box(0.22, 0.03, 0.46, sx * (HW - 1.02), 0.032, rz, k % 2 === 0 ? C.neonCyan : C.hazardYel)
        );
      }
    }
    // Flush angled hazard chevrons near the tip on the approach deck face
    for (const sx of [-1, 1]) {
      LS.push(
        box(2.1, 0.02, 0.30, sx * 2.55, 0.025, dir * (L - 1.55), C.hazardYel, 0, sx * dir * 0.45, 0),
        box(2.1, 0.02, 0.28, sx * 2.55, 0.025, dir * (L - 2.45), C.coral, 0, sx * dir * 0.45, 0)
      );
    }

    // Sculpted side walkways, coral-red & cream steel truss guardrails (outer |x| <= 6.32 m)
    for (const sx of [-1, 1]) {
      LS.push(
        box(0.96, 0.16, L, sx * (HW - 0.48), 0.06, zc, C.walk),
        // Coral lower side girder & cream/gold upper rail
        box(0.28, 0.56, L, sx * (HW + 0.14), 0.30, zc, C.coral),
        box(0.22, 0.12, L, sx * (HW + 0.16), 0.90, zc, C.cream),
        box(0.08, 0.11, L, sx * (HW + 0.28), 0.62, zc, C.hazardYel),
        // Outer reflector strip along the underside edge of each leaf girder
        box(0.10, 0.10, L - 0.6, sx * (HW + 0.14), -0.32, zc, sx > 0 ? C.neonCyan : C.neonAmber)
      );
      // Stanchions along the leaf side rail
      const railPosts = 4;
      for (let k = 0; k <= railPosts; k++) {
        const pz = dir * (0.35 + (k / railPosts) * (L - 0.7));
        LS.push(box(0.22, 0.86, 0.18, sx * (HW + 0.15), 0.46, pz, C.cream));
      }

      // Haunched underside steel girder & Warren-truss belly (dramatic silhouette when raised!)
      const bays = 4;
      const bayL = L / bays;
      for (let k = 0; k < bays; k++) {
        const zA = dir * (k * bayL);
        const zB = dir * ((k + 1) * bayL);
        const dA = 1.42 - 0.86 * (k / bays);       // deepest at heel (-1.42 m), tapered to tip (-0.56 m)
        const dB = 1.42 - 0.86 * ((k + 1) / bays);
        const gx = sx * (HW - 1.15);
        // Bottom chord + diagonal truss strut
        addBeam(LS, gx, -dA, zA, gx, -dB, zB, 0.34, 0.34, C.steelDk);
        addBeam(LS, gx, -0.22, zA, gx, -dB, zB, 0.22, 0.22, C.steel);
        addBeam(LS, gx, -dA, zA, gx, -0.22, zB, 0.18, 0.18, C.teal);
      }

      // Intermediate longitudinal steel stringers under the carriageway
      LS.push(box(0.26, 0.32, L - 0.6, sx * 2.55, -0.44, zc, C.steelDk));
    }

    // Central longitudinal keel girder & bold underside hazard chevron panels across the bays
    LS.push(
      box(0.46, 0.44, L - 0.6, 0, -0.48, zc, C.steel),
      box(0.22, 0.10, L - 1.0, 0, -0.71, zc, C.teal)
    );
    for (let k = 0; k < 3; k++) {
      const bz = dir * ((k + 0.5) * (L * 0.26) + 1.0);
      const col = k % 2 === 0 ? C.hazardYel : C.coral;
      for (const sx of [-1, 1]) {
        LS.push(box(2.7, 0.08, 0.42, sx * 2.35, -0.32, bz, col, 0, -sx * dir * 0.48, 0));
      }
    }

    // Transverse floor cross-beams & teal trim flanges beneath deck (visible from boats below!)
    for (let k = 1; k <= 3; k++) {
      const bz = dir * ((k / 4) * L);
      LS.push(
        box(HW * 2 - 1.6, 0.36, 0.38, 0, -0.46, bz, C.steelDk),
        box(HW * 2 - 2.0, 0.10, 0.44, 0, -0.64, bz, C.teal)
      );
    }

    // Heel trunnion axle beam & under-heel counterweight apron (swings down into pit on lift)
    LS.push(
      cyl(0.26, 0.26, HW * 2 + 1.1, 8, 0, -0.42, 0, C.iron, 0, PI * 0.5),
      box(HW * 2 - 2.6, 0.92, 1.45, 0, -0.86, -dir * 0.82, C.steelDk)
    );

    leaves.push({
      solid: merge(LS),
      pivot: [0, 0, -dir * G * 0.5],
      dir,
    });
  }

  return out(S, N, {
    glows,
    leaves,
    barriers,
    anchors: {
      gap: G,
      towers: towerAnchors,
      barriers: barrierAnchors,
      clearHeadroom: 6.8,
    },
  });
}

// ===========================================================================
// 6. TOLL PLAZA DINER — "The Lamplighter Diner" on Lantern Key
// Converted 1980s Googie / Art-Deco coastal toll-house diner with cantilevered
// forecourt canopy, wrap-around warm-lit picture windows, lantern roof cupola,
// and rooftop hot-pink & cyan neon marquee.
// Local frame: footprint centre at (0, 0, 0), +Z is front facing the forecourt.
// Collider strictly kept inside [-6..6, -4..4] so forecourt & door stay clear.
// ===========================================================================
export function tollPlazaDiner(seed = 0) {
  const S = [], N = [], glows = [];

  // ---- Main diner volume (12 × 4.2 × 8 m, x in [-6, 6], z in [-4, 4])
  S.push(
    // Raised terrazzo base plinth & pastel-teal Art-Deco wainscoting
    box(12.2, 0.32, 8.2, 0, 0.16, 0, C.concreteMid),
    box(12.0, 1.15, 8.0, 0, 0.88, 0, C.teal),
    // Warm cream coastal stucco upper walls
    box(11.9, 2.75, 7.9, 0, 2.82, 0, C.stuccoWarm),
    // Brushed chrome diner belt-moulding speed-stripe wrapping all 4 walls
    box(12.16, 0.14, 8.16, 0, 1.48, 0, C.chrome),
    box(12.16, 0.12, 8.16, 0, 3.68, 0, C.coral),
    // Sculpted chamfered corner pilasters (Art-Deco vertical ribs)
    box(0.55, 4.1, 0.55, -5.85, 2.1,  3.85, C.cream),
    box(0.55, 4.1, 0.55,  5.85, 2.1,  3.85, C.cream),
    box(0.55, 4.1, 0.55, -5.85, 2.1, -3.85, C.cream),
    box(0.55, 4.1, 0.55,  5.85, 2.1, -3.85, C.cream)
  );

  // ---- Stepped Googie boomerang roofline & vintage toll-plaza lantern cupola
  S.push(
    // Overhanging turquoise roof fascia & upper cream parapet cap
    box(13.0, 0.48, 9.0, 0, 4.44, 0, C.teal),
    box(12.4, 0.24, 8.4, 0, 4.78, 0, C.cream),
    // Old toll-house lantern cupola on roof (x = +3.5, z = -1, echoing stub massing)
    box(3.4, 1.35, 2.6, 3.5, 5.45, -1.0, C.stuccoWarm),
    box(3.0, 0.62, 2.72, 3.5, 5.55, -1.0, C.glass),
    box(3.8, 0.26, 3.0, 3.5, 6.22, -1.0, C.coral),
    frustum(3.4, 0.55, 2.6, 3.5, 6.35, -1.0, C.tealDeep, 0.55, 0.55),
    // Diner kitchen exhaust hood & stainless-steel vent stack on rear roof
    box(1.8, 0.75, 1.6, -2.8, 5.20, -1.8, C.steel),
    cyl(0.24, 0.28, 1.3, 8, -2.8, 6.15, -1.8, C.chrome)
  );
  // Warm interior clerestory glow inside roof cupola
  N.push(box(2.75, 0.36, 2.76, 3.5, 5.55, -1.0, C.neonWarmDim));

  // ---- Front facade (+Z at z = +4): panoramic windows, glowing interior & entry door
  S.push(
    // Panoramic diner window frame & glass
    box(8.1, 1.68, 0.16, 1.25, 2.48, 3.98, C.navy),
    box(7.8, 1.46, 0.12, 1.25, 2.48, 4.03, C.glass),
    // Window chrome mullions
    box(0.10, 1.50, 0.18, -0.7, 2.48, 4.05, C.chrome),
    box(0.10, 1.50, 0.18,  1.25, 2.48, 4.05, C.chrome),
    box(0.10, 1.50, 0.18,  3.2, 2.48, 4.05, C.chrome),
    // Side picture windows on ±X walls
    box(0.16, 1.48, 4.8, -5.98, 2.48, -0.2, C.glass),
    box(0.16, 1.48, 4.8,  5.98, 2.48, -0.2, C.glass),
    // Entry door at x = -4.4 (aligned with anchors.door = [-4.4, 0, 4.6])
    box(1.86, 2.62, 0.18, -4.4, 1.32, 3.98, C.coral),
    box(1.52, 2.38, 0.14, -4.4, 1.24, 4.04, C.timberDk),
    box(1.06, 1.15, 0.10, -4.4, 1.72, 4.08, C.glassLt),
    box(0.85, 0.08, 0.10, -4.4, 1.08, 4.14, C.chrome), // chrome push bar
    // Small front welcome threshold mat
    box(1.9, 0.05, 0.85, -4.4, 0.025, 4.45, C.concreteDk),
    // Exterior counter shelf & 3 retro coral/chrome patio stools right beneath front window
    box(5.8, 0.14, 0.62, 1.3, 1.18, 4.32, C.cream)
  );
  for (const sx of [-0.5, 1.3, 3.1]) {
    S.push(
      cyl(0.06, 0.16, 0.72, 6, sx, 0.36, 4.68, C.chrome),
      cyl(0.28, 0.26, 0.14, 8, sx, 0.78, 4.68, C.coral)
    );
  }

  // Warm backlit diner interior glow strips behind front & side windows + door transom
  N.push(
    box(7.5, 0.62, 0.08, 1.25, 2.75, 4.07, C.neonWarmDim),
    box(0.08, 0.56, 4.4, -6.04, 2.75, -0.2, C.neonWarmDim),
    box(0.08, 0.56, 4.4,  6.04, 2.75, -0.2, C.neonWarmDim),
    box(1.36, 0.24, 0.10, -4.4, 2.68, 4.10, C.neonWarm)
  );

  // ---- Vintage Toll-Plaza Forecourt Canopy (z = 4.0..8.1, width 14.2 m, height 3.65 m)
  S.push(
    // Main coral-red overhanging roof slab + cream underside soffit + teal fascia lip
    box(14.2, 0.34, 4.2, 0, 3.74, 6.05, C.coral),
    box(13.6, 0.12, 3.8, 0, 3.54, 6.05, C.cream),
    box(14.4, 0.14, 0.16, 0, 3.92, 8.12, C.teal),
    // Twin ribbed Art-Deco canopy columns (flanking forecourt wide at x = ±6.45, z = 7.45)
    // Plus coastal turquoise safety bollards protecting the column bases
    box(14.2, 0.14, 0.22, 0, 3.94, 4.10, C.cream)
  );
  for (const sx of [-1, 1]) {
    S.push(
      box(0.68, 0.52, 0.68, sx * 6.45, 0.26, 7.45, C.teal),
      cyl(0.18, 0.24, 3.15, 8, sx * 6.45, 2.02, 7.45, C.cream),
      cyl(0.26, 0.26, 0.18, 8, sx * 6.45, 3.25, 7.45, C.coral),
      // Swept diagonal Deco strut bracing column into canopy beam
      box(0.16, 0.16, 1.8, sx * 6.45, 3.40, 6.65, C.tealDeep)
    );
    // Recessed under-canopy warm light panels
    N.push(box(2.6, 0.08, 0.38, sx * 3.1, 3.48, 6.15, C.neonWarm));
    glows.push([sx * 3.1, 3.30, 6.15, C.neonAmber, 5.8, 0]);
  }
  // Outer canopy cyan neon trim ribbon
  N.push(
    box(14.4, 0.11, 0.11, 0, 3.72, 8.20, C.neonCyan),
    box(13.1, 0.11, 0.11, 0, 4.28, 4.54, C.neonCyan)
  );

  // ---- Iconic Rooftop Neon Marquee Sign ("THE LAMPLIGHTER" — plain Deco sign blocks + neon)
  S.push(
    // Stepped Deco sign backing frame above front cornice
    box(8.8, 1.32, 0.26, 0, 5.48, 4.02, C.navy),
    box(9.4, 0.22, 0.34, 0, 6.22, 4.02, C.cream),
    box(9.4, 0.20, 0.34, 0, 4.74, 4.02, C.teal),
    // Twin vertical chrome sign support posts
    box(0.22, 1.65, 0.22, -3.8, 5.38, 3.82, C.steelDk),
    box(0.22, 1.65, 0.22,  3.8, 5.38, 3.82, C.steelDk),
    // Central sculptural "lantern" fin crest atop marquee
    box(1.5, 0.72, 0.32, 0, 6.65, 4.02, C.coral)
  );
  // Vivid hot-pink primary marquee bar + golden-amber & cyan accent tubes
  N.push(
    box(8.1, 0.58, 0.14, 0, 5.56, 4.18, C.neonPink),
    box(7.4, 0.14, 0.12, 0, 5.04, 4.18, C.neonGold),
    box(8.8, 0.12, 0.12, 0, 6.22, 4.20, C.neonCyan),
    box(0.75, 0.42, 0.16, 0, 6.66, 4.18, C.neonWarm)
  );
  glows.push(
    [0, 5.55, 4.7, C.neonPink, 9.5, 0.16],
    [-4.4, 2.75, 4.45, C.neonAmber, 3.6, 0],
    [1.25, 2.75, 4.55, C.neonAmber, 4.8, 0],
    [3.5, 5.6, -1.0, C.neonAmber, 4.2, 0]
  );

  return out(S, N, {
    glows,
    colliders: [{ x0: -6, x1: 6, z0: -4, z1: 4, h: 5.5 }],
    anchors: {
      door: [-4.4, 0, 4.6],
      counter: [2, 0, -1],
      canopy: [0, 3.5, 6.1],
      sign: [0, 5.55, 4.2],
      roofY: 4.9,
    },
  });
}

// ===========================================================================
// 7. LOOKOUT — Lantern Key Sunset Lookout Deck & Coin Telescope
// Local frame: footprint centre at (0, 0, 0), +Z looks out to sea / sunset.
// Walkable low cedar deck (`colliders: []`), steps on inland -Z edge, four
// corner bollard lanterns, coastal benches, and dual-barrel coin telescope.
// ===========================================================================
export function lookout(seed = 0) {
  const S = [], N = [], glows = [];

  // ---- Elevated weathered-cedar timber deck (7.2 × 6.2 m, top at y = 0.42)
  S.push(
    box(7.2, 0.24, 6.2, 0, 0.30, 0, C.timberLt),
    // Outer fascia skirt beam & underside support stringers
    box(7.36, 0.22, 6.36, 0, 0.14, 0, C.timber),
    // Two gentle wide inland entrance steps along -Z edge (walkable onto deck)
    box(4.6, 0.15, 0.55, 0, 0.21, -3.35, C.timberLt),
    box(4.8, 0.14, 0.55, 0, 0.07, -3.88, C.timber)
  );
  // Subtle alternating deck plank seams along X (low tri cost, rich coastal texture)
  for (let i = -2; i <= 2; i++) {
    S.push(box(6.9, 0.02, 0.07, 0, 0.425, i * 1.12, C.timberDk));
  }
  // Six coastal timber pilings anchoring the deck into the sloping rocky shore
  for (const sx of [-3.2, 0, 3.2]) {
    for (const sz of [-2.7, 2.7]) {
      S.push(cyl(0.18, 0.22, 2.2, 6, sx, -0.82, sz, C.timberDk));
    }
  }

  // ---- Nautical whitewashed & teal coastal railing on +Z and ±X edges
  // Top handrail (y = 1.48) & mid-rail (y = 0.96)
  S.push(
    box(7.1, 0.12, 0.14, 0, 1.48,  2.96, C.cream),
    box(7.0, 0.08, 0.08, 0, 0.96,  2.96, C.teal),
    box(0.14, 0.12, 6.0, -3.46, 1.48, 0, C.cream),
    box(0.08, 0.08, 5.9, -3.46, 0.96, 0, C.teal),
    box(0.14, 0.12, 6.0,  3.46, 1.48, 0, C.cream),
    box(0.08, 0.08, 5.9,  3.46, 0.96, 0, C.teal),
    // Short return wing rails flanking the inland steps on -Z
    box(1.3, 0.12, 0.14, -2.85, 1.48, -2.96, C.cream),
    box(1.3, 0.12, 0.14,  2.85, 1.48, -2.96, C.cream)
  );

  // Railing posts: 4 corner bollard lantern posts + intermediate stanchions
  for (const [px, pz, isLantern] of [
    [-3.46,  2.96, true], [ 3.46,  2.96, true],
    [-3.46, -2.96, true], [ 3.46, -2.96, true],
    [ 0.00,  2.96, false], [-1.75, 2.96, false], [ 1.75, 2.96, false],
    [-3.46,  0.00, false], [ 3.46, 0.00, false],
  ]) {
    S.push(box(0.18, 1.18, 0.18, px, 1.00, pz, C.cream));
    if (isLantern) {
      // Brass & iron maritime post-cap lantern on each corner
      S.push(
        box(0.28, 0.08, 0.28, px, 1.62, pz, C.brass),
        cyl(0.06, 0.22, 0.16, 6, px, 1.98, pz, C.iron)
      );
      N.push(box(0.19, 0.24, 0.19, px, 1.78, pz, C.neonWarm));
      glows.push([px, 1.82, pz, C.neonAmber, 3.2, 0]);
    }
  }

  // ---- Twin coastal timber benches along ±X flanks
  for (const sx of [-1, 1]) {
    const bx = sx * 2.72;
    S.push(
      box(0.62, 0.09, 2.2, bx, 0.86, -0.3, C.cedar),
      box(0.08, 0.36, 2.2, bx + sx * 0.28, 1.14, -0.3, C.cedar),
      box(0.52, 0.44, 0.10, bx, 0.64, -1.15, C.iron),
      box(0.52, 0.44, 0.10, bx, 0.64,  0.55, C.iron)
    );
  }

  // ---- Sculpted Retro Coin-Operated Sea Telescope at (0, 0.42, 2.05) (ahead of scope anchor z = 1.4)
  S.push(
    // Stepped cast-iron & chrome pedestal
    cyl(0.28, 0.36, 0.16, 8, 0, 0.50, 2.05, C.iron),
    cyl(0.09, 0.13, 1.08, 8, 0, 1.12, 2.05, C.steelDk),
    // Brass coin-box collar on column
    box(0.22, 0.28, 0.20, 0.14, 1.24, 2.05, C.brass),
    // Swivel yoke & articulated dual-barrel turquoise & chrome telescope head aimed along +Z
    box(0.32, 0.18, 0.26, 0, 1.70, 2.05, C.chrome),
    cyl(0.11, 0.13, 0.78, 8, -0.10, 1.84, 2.12, C.teal, PI * 0.46),
    cyl(0.11, 0.13, 0.78, 8,  0.10, 1.84, 2.12, C.teal, PI * 0.46),
    // Objective lens hoods & brass eyepieces
    cyl(0.13, 0.12, 0.16, 8, -0.10, 1.90, 2.52, C.chrome, PI * 0.46),
    cyl(0.13, 0.12, 0.16, 8,  0.10, 1.90, 2.52, C.chrome, PI * 0.46),
    box(0.32, 0.12, 0.10, 0, 1.78, 1.70, C.iron)
  );

  // ---- Angled coastal plaque lectern on west side of seaward rail
  S.push(
    box(0.12, 0.78, 0.12, -1.75, 0.80, 2.35, C.timberDk),
    box(0.92, 0.08, 0.56, -1.75, 1.22, 2.35, C.navy, -0.45),
    box(0.82, 0.04, 0.44, -1.75, 1.25, 2.34, C.brass, -0.45)
  );

  // Warm golden neon rail accent strip along the seaward handrail
  N.push(box(6.7, 0.06, 0.06, 0, 1.56, 2.98, C.neonGold));
  glows.push([0, 1.68, 2.65, C.neonGold, 3.0, 0]);

  return out(S, N, {
    glows,
    anchors: {
      scope: [0, 0, 1.4],
      entry: [0, 0, -4.1],
      deckY: 0.42,
      benches: [[-2.5, 0.42, -0.3], [2.5, 0.42, -0.3]],
    },
  });
}

// ===========================================================================
// 8. EAST GATE — Sawgrass Key National Park East Gate & Ranger Booth
// Local frame: origin on road centreline, deck top y = 0, +Z into Sawgrass.
// Pylons stand at x = ±(HW + 0.9) = ±6.9, z = 0 (matches lanternCauseway.js
// footprints), overhead carved timber beam & neon park signboard at y = 5.4..7.7,
// stilted ranger check-in booth on side platform at x = HW + 3.4 = 9.4, z = 6.
// ===========================================================================
export function eastGate(seed = 0) {
  const S = [], N = [], glows = [];
  const px = HW + 0.9; // 6.9 m (exact footprint coordinate in lanternCauseway.js)

  // ---- Twin Timber & Limestone Gateway Pylons at x = ±6.9, z = 0
  for (const sx of [-1, 1]) {
    const x = sx * px;
    S.push(
      // Marine concrete & limestone pier footing extending into marsh/water
      box(1.8, 5.4, 1.9, x, -2.55, 0, C.concreteMid),
      box(1.96, 1.1, 2.06, x, -0.55, 0, C.tidal),
      box(1.48, 0.95, 1.58, x, 0.55, 0, C.stuccoDk),
      // Paired stout cypress timber gateway logs
      cyl(0.36, 0.42, 7.1, 8, x, 4.45, -0.42, C.timber),
      cyl(0.36, 0.42, 7.1, 8, x, 4.45,  0.42, C.timber),
      // Iron bolt collar bands
      box(0.95, 0.18, 1.68, x, 1.85, 0, C.iron),
      box(0.95, 0.18, 1.68, x, 5.15, 0, C.iron),
      // Carved pyramidal timber cap & finial atop each pylon
      frustum(1.16, 0.52, 1.86, x, 7.98, 0, C.timberDk, 0.55, 0.55),
      // Hanging bronze lantern bracket facing road
      box(0.68, 0.10, 0.10, x - sx * 0.62, 4.25, 0, C.iron),
      cyl(0.08, 0.24, 0.18, 6, x - sx * 0.88, 4.14, 0, C.iron)
    );
    // Diagonal timber knee-brace supporting overhead crossbeam
    addBeam(S, x - sx * 0.22, 4.35, 0, x - sx * 2.15, 6.25, 0, 0.28, 0.34, C.timberDk);

    // Warm gateway lantern sconce
    N.push(box(0.24, 0.30, 0.24, x - sx * 0.88, 3.92, 0, C.neonWarm));
    glows.push([x - sx * 0.88, 3.88, 0, C.neonAmber, 4.6, 0]);
  }

  // ---- Overhead Carved Timber Crossbeam & Park Entrance Signboard (clear y >= 5.2 m)
  const beamW = px * 2 + 2.8;
  S.push(
    // Twin heavy dark-cedar overhead beams with overhanging notched log ends
    box(beamW, 0.58, 0.46, 0, 6.85, -0.34, C.timberDk),
    box(beamW, 0.58, 0.46, 0, 6.85,  0.34, C.timberDk),
    // Sloped weathered-timber weather-cap protecting the sign from rain
    frustum(beamW + 0.5, 0.52, 1.65, 0, 7.12, 0, C.parkGreen, 0.94, 0.45),
    // Main cypress-green park signboard panel framed in cream & warm cedar
    box(HW * 2 - 0.6, 1.56, 0.34, 0, 5.76, 0, C.parkGreen),
    box(HW * 2 - 0.3, 0.16, 0.44, 0, 6.56, 0, C.timberLt),
    box(HW * 2 - 0.3, 0.16, 0.44, 0, 4.96, 0, C.timberLt),
    // Stylized rising-sun / marsh-crest emblem mounted above centre of gate
    box(2.8, 0.62, 0.28, 0, 7.82, 0, C.timberLt),
    box(1.6, 0.48, 0.34, 0, 8.26, 0, C.brass)
  );
  // Sawgrass-lime & warm gold neon sign trim on both faces of the gate
  N.push(
    box(HW * 2 - 1.2, 0.12, 0.10, 0, 4.86,  0.24, C.neonLime),
    box(HW * 2 - 1.2, 0.12, 0.10, 0, 4.86, -0.24, C.neonLime),
    box(HW * 2 - 1.4, 0.10, 0.10, 0, 6.46,  0.24, C.neonGold),
    box(HW * 2 - 1.4, 0.10, 0.10, 0, 6.46, -0.24, C.neonGold)
  );
  glows.push(
    [0, 5.9,  0.7, C.neonLime, 6.2, 0.12],
    [0, 5.9, -0.7, C.neonLime, 5.2, 0.10]
  );

  // ---- Ranger Welcome Booth on a Stilted Timber Platform at x = HW + 3.4 = 9.4, z = 6.0
  const bx = HW + 3.4, bz = 6.0;
  S.push(
    // Stilted timber deck & walkway spur linking back toward causeway parapet
    box(4.6, 0.36, 4.6, bx, -0.02, bz, C.timberLt),
    box(2.2, 0.28, 2.0, HW + 1.2, -0.04, bz, C.timber),
    // Corner platform pilings into marsh/water
    cyl(0.22, 0.26, 5.4, 6, bx - 1.9, -2.75, bz - 1.9, C.timberDk),
    cyl(0.22, 0.26, 5.4, 6, bx + 1.9, -2.75, bz - 1.9, C.timberDk),
    cyl(0.22, 0.26, 5.4, 6, bx - 1.9, -2.75, bz + 1.9, C.timberDk),
    cyl(0.22, 0.26, 5.4, 6, bx + 1.9, -2.75, bz + 1.9, C.timberDk),
    // Ranger kiosk body (3.1 × 2.8 × 3.1 m): cedar base + warm cream upper cabin
    box(3.1, 1.15, 3.1, bx, 0.72, bz, C.cedar),
    box(3.0, 1.65, 3.0, bx, 2.12, bz, C.stuccoWarm),
    // Wrap-around screened kiosk windows & road-facing check-in counter sill (-X face)
    box(3.14, 0.98, 2.2, bx, 2.02, bz, C.glass),
    box(2.2, 0.98, 3.14, bx, 2.02, bz, C.glass),
    box(0.45, 0.12, 2.2, bx - 1.68, 1.32, bz, C.timberLt),
    // Overhanging pitched park-green tin roof
    box(4.0, 0.22, 4.0, bx, 3.06, bz, C.parkGreen),
    frustum(3.9, 0.85, 3.9, bx, 3.16, bz, C.parkGreenLt, 0.25, 0.25),
    // Timber railing around the outer edge of the ranger platform
    box(4.5, 0.10, 0.10, bx, 1.05, bz + 2.2, C.timber),
    box(0.10, 0.10, 4.5, bx + 2.2, 1.05, bz, C.timber),
    // Park flagstaff & small fluttering coral/gold pennant
    cyl(0.04, 0.06, 5.2, 6, bx + 1.95, 2.65, bz - 1.95, C.chrome),
    box(0.04, 0.56, 1.05, bx + 1.95, 4.82, bz - 1.40, C.coral),
    box(0.05, 0.22, 0.65, bx + 1.95, 4.82, bz - 1.55, C.hazardYel)
  );
  // Warm interior kiosk glow & road-facing porch lamp
  N.push(
    box(3.18, 0.42, 1.9, bx, 2.18, bz, C.neonWarmDim),
    box(1.9, 0.42, 3.18, bx, 2.18, bz, C.neonWarmDim),
    box(0.24, 0.22, 0.24, bx - 1.75, 2.86, bz, C.neonWarm)
  );
  glows.push([bx - 1.85, 2.75, bz, C.neonAmber, 5.2, 0]);

  return out(S, N, {
    glows,
    anchors: {
      pylons: [[-px, 0, 0], [px, 0, 0]],
      booth: [bx, 0, bz],
      clearHeight: 4.8,
    },
  });
}

// ===========================================================================
// 9. ISLET GROUND — Lantern Key sculpted reef islet, sand terrace, rocky
// revetment skirt, forecourt apron, and clear-of-road coastal palms & bollards.
// Local frame: centred at LANTERN_KEY (482, 324), yaw = 0, top <= y = +0.005
// so the causeway asphalt (y = +0.02) always rides cleanly above with zero
// z-fighting.
// ===========================================================================
function pushCoastalPalm(S, x, z, h, leanX, leanZ, yaw, r) {
  const segs = 5;
  let px = x, py = -0.05, pz = z;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const nx = x + leanX * t1 * t1;
    const ny = h * t1;
    const nz = z + leanZ * t1 * t1;
    const w = 0.42 - 0.18 * t0;
    addBeam(S, px, py, pz, nx, ny, nz, w, w, i % 2 === 0 ? C.trunkA : C.trunkB);
    px = nx; py = ny; pz = nz;
  }
  // Crown coconut cluster
  S.push(box(0.45, 0.34, 0.45, px, py - 0.14, pz, C.timberDk));
  // 6 arched low-poly palm fronds (2 segments each = 12 beams)
  const fronds = 6;
  const cols = [C.palmA, C.palmB, C.palmC];
  for (let i = 0; i < fronds; i++) {
    const a = yaw + (i / fronds) * PI * 2 + (r() - 0.5) * 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    const len1 = 1.45 + r() * 0.35;
    const len2 = 1.35 + r() * 0.35;
    const mx = px + ca * len1, my = py + 0.52 + r() * 0.2, mz = pz + sa * len1;
    const ex = mx + ca * len2, ey = my - 0.88 - r() * 0.25, ez = mz + sa * len2;
    const col = cols[i % cols.length];
    addBeam(S, px, py + 0.08, pz, mx, my, mz, 0.42, 0.08, col);
    addBeam(S, mx, my, mz, ex, ey, ez, 0.32, 0.07, cols[(i + 1) % cols.length]);
  }
}

// Distance from local point (x, z) to a 2D segment (ax, az) -> (bx, bz)
function distToSeg2D(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 1e-6 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
  return Math.hypot(x - (ax + dx * t), z - (az + dz * t));
}

export function isletGround(seed = 0, rx = 34, rz = 30) {
  const RX = Math.max(8, Number(rx) || 34);
  const RZ = Math.max(8, Number(rz) || 30);
  const r = seeded(0xA809, seed);
  const S = [], N = [], glows = [];

  // Organic scalloped coral-sand island plateau (top at y = -0.025, below deck asphalt y = +0.02)
  const top = new THREE.CylinderGeometry(1.0, 1.18, 2.2, 28, 1);
  const pos = top.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const wave = 1 + 0.035 * Math.sin(ang * 3 + 0.7) + 0.02 * Math.cos(ang * 5 - 0.4);
    pos.setXYZ(i, vx * RX * wave, vy, vz * RZ * wave);
  }
  top.translate(0, -1.125, 0);
  top.computeVertexNormals();
  S.push(tint(top, C.sand));

  // Lower submerged limestone reef shelf skirt (y = -4.2..-1.3)
  const reef = new THREE.CylinderGeometry(1.14, 1.42, 2.8, 24, 1);
  reef.scale(RX, 1, RZ);
  reef.translate(0, -2.75, 0);
  S.push(tint(reef, C.rockDk));

  // Sunlit coastal turf patch on the east/south-east side (kept below deck height, clear of road)
  const turf = new THREE.CylinderGeometry(0.56, 0.60, 0.035, 22, 1);
  turf.scale(RX, 1, RZ);
  turf.translate(RX * 0.24, -0.012, RZ * 0.06);
  S.push(tint(turf, C.turf));

  // Paved sandy-terracotta forecourt pad tying the causeway road to the Lamplighter Diner
  // (matches LANTERN_KEY.pad x 478..486, z 297..316 relative to centre 482, 324 => dx -4..+4, dz -27..-8)
  if (RX >= 24 && RZ >= 20) {
    S.push(
      box(14.5, 0.03, 19.5, 2.5, -0.014, -17.5, C.walk),
      // Low stepped coastal kerb edging the back/south rim of the diner forecourt
      box(11.0, 0.14, 0.36, 4.5, 0.05, -8.1, C.concrete)
    );
  }

  // Clearance helper against Lantern Key's road segments, diner/forecourt, lookout, and lighthouse
  // (in islet-local coordinates around (482, 324))
  const scaleX = RX / 34, scaleZ = RZ / 30;
  const isClear = (lx, lz, pad = 2.0) => {
    // Causeway polyline segments crossing the islet: (16,-84) -> (-12,-6) -> (-182,96)
    if (distToSeg2D(lx, lz, 16 * scaleX, -84 * scaleZ, -12 * scaleX, -6 * scaleZ) < HW + pad + 1.5) return false;
    if (distToSeg2D(lx, lz, -12 * scaleX, -6 * scaleZ, -182 * scaleX, 96 * scaleZ) < HW + pad + 1.5) return false;
    // Diner + forecourt box
    if (lx > -6 * scaleX - pad && lx < 20 * scaleX + pad && lz > -28 * scaleZ - pad && lz < -8 * scaleZ + pad) return false;
    // Lookout box around (-20, +18)
    if (Math.hypot(lx - (-20 * scaleX), lz - (18 * scaleZ)) < 6.5 + pad) return false;
    // Lighthouse & rock base around (+18, +10)
    if (Math.hypot(lx - (18 * scaleX), lz - (10 * scaleZ)) < 10.5 + pad) return false;
    return true;
  };

  // Sculpted shoreline riprap limestone boulders ring around outer edge (all checked clear of road)
  const rockCount = 16;
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * PI * 2 + (r() - 0.5) * 0.22;
    const radK = 0.94 + r() * 0.12;
    const lx = Math.cos(a) * RX * radK;
    const lz = Math.sin(a) * RZ * radK;
    if (!isClear(lx, lz, 2.2)) continue;
    const rw = 2.2 + r() * 2.4;
    const rh = 1.1 + r() * 1.1;
    const rd = 2.0 + r() * 2.0;
    S.push(frustum(rw, rh, rd, lx, -0.85, lz, i % 2 === 0 ? C.rockLt : C.rockDk, 0.65, 0.68));
  }

  // Coastal coconut palms in guaranteed scenic, road-clear spots on Lantern Key
  const palmSpots = [
    [ 22 * scaleX, -15 * scaleZ, 7.6,  1.2, -0.6], // NE behind diner
    [ 25 * scaleX,  -6 * scaleZ, 6.4,  1.4,  0.4], // East shore between diner & lighthouse
    [  4 * scaleX,  21 * scaleZ, 7.8, -0.7,  1.3], // South shore
    [-11 * scaleX,  23 * scaleZ, 6.6, -1.1,  0.9], // SW flanking sunset lookout
  ];
  const palmAnchors = [];
  for (const [px, pz, ph, leanX, leanZ] of palmSpots) {
    if (!isClear(px, pz, 1.5)) continue;
    pushCoastalPalm(S, px, pz, ph, leanX, leanZ, r() * PI * 2, r);
    palmAnchors.push([px, ph, pz]);
  }

  // Warm low pathway bollard lanterns guiding walkers between the diner and the lookout at night
  const bollardSpots = [
    [  2 * scaleX,  -6 * scaleZ],
    [ -5 * scaleX,   6 * scaleZ],
    [-12 * scaleX,  14 * scaleZ],
  ];
  for (const [bx, bz] of bollardSpots) {
    if (!isClear(bx, bz, 0.8)) continue;
    S.push(
      cyl(0.12, 0.15, 0.88, 6, bx, 0.44, bz, C.iron),
      cyl(0.06, 0.19, 0.12, 6, bx, 1.06, bz, C.brass)
    );
    N.push(cyl(0.11, 0.11, 0.18, 6, bx, 0.94, bz, C.neonWarm));
    glows.push([bx, 0.96, bz, C.neonAmber, 2.8, 0]);
  }

  return out(S, N, {
    glows,
    anchors: {
      rx: RX,
      rz: RZ,
      palms: palmAnchors,
    },
  });
}
