// Builds Palisade Heights (world/palisade.js has the pure terrain and road data):
//   - the painted three-tier limestone headland mesh (1 draw call, groundMaterial with night lamp map)
//   - the Lumina East Viaduct with its 6.5 m clearance boat arch, switchback retaining walls & hairpin barriers,
//     Starlite Drive-In, Wave 86 FM Observatory & 26 m radio mast, three Cascada Cliffside Villas, Grand Stair,
//     Overlook Decks, Cliff Faces, Summit Helipad and South Cove Jetty (merged into 1 solid + 1 neon draw call)
//   - night glow sprites (1 draw call), swaying terrace palms (1 draw call), signboards (1 draw call)
//   - a 1-draw-call horizon silhouette swapped in by world/districts.js when far away.
//
// P1 models (src/world/palisadeModels.js) are being built in parallel to the interface fixed in
// docs/collab/briefs/PALISADE.md: each function returns { solid, neon, colliders, glows, anchors } in local frame.
// Stub pieces with the exact same names and interface live in `PM` below; swapping in P1 is a one-line import change.
import * as THREE from 'three';
import { box, cyl, tint, merge, rng, PI, clamp } from '../core/util.js';
import { quality, texScale, hdr } from '../core/quality.js';
import { shaped } from '../vehicles/models.js';
import { groundMaterial, palmMesh } from './city.js';
import { shadowTag, shadowStatic } from './shadows.js';
import { createGlow } from './glow.js';
import { onRoad, footprint } from './layout.js';
import { boards, P as PAINT } from '../game/dress.js';
import { lampPatch } from './lamplight.js';
import {
  PALISADE, PALISADE_GRID, VIADUCT, VIADUCT_CH, JETTY, JETTY_LADDERS, HELIPAD, LANDMARKS,
  PALISADE_ROAD_RECTS, viaductY, viaductSlope, headlandSD, palisadeTierY, palisadeY, palisadeBed, palisadeFbm,
} from './palisade.js';

// ============================================================================
// P1 model stubs — exact interface from docs/collab/briefs/PALISADE.md.
// To swap in P1 once landed, replace this `PM` block with:
//   import * as PM from './palisadeModels.js';
// ============================================================================
const pack = (S, N, colliders = [], glows = [], anchors = {}) => ({
  solid: S.length ? merge(S) : null,
  neon: N.length ? merge(N) : null,
  colliders,
  glows,
  anchors,
});

const PM = {
  // Local frame: +x along viaduct (20 m long, -10..+10), z across deck (18 m wide, -9..+9, +z south toward sea), deck top y = 0.
  viaductSegment(seed = 0) {
    void seed;
    const S = [], N = [], glows = [];
    // Twin concrete box girders & pier pair below deck
    S.push(box(20, 0.9, 18, 0, -0.48, 0, '#e8dfd1'));
    for (const sz of [-5.8, 5.8]) {
      S.push(box(2.2, 10, 2.4, -5, -5.8, sz, '#d4c8b8'));
      S.push(box(2.2, 10, 2.4, 5, -5.8, sz, '#d4c8b8'));
      S.push(box(10, 1.4, 1.8, 0, -1.6, sz, '#dfd4c4'));
    }
    // Stepped Art-Deco parapets & lamp brackets
    for (const sz of [-8.75, 8.75]) {
      S.push(box(20, 0.95, 0.5, 0, 0.48, sz, '#f2e8da'));
      S.push(box(20, 0.14, 0.65, 0, 1.0, sz, '#27c9bf'));
      N.push(box(20, 0.1, 0.08, 0, 0.72, sz + Math.sign(sz) * 0.28, sz < 0 ? '#18f0ff' : '#ff2bd1'));
      S.push(cyl(0.08, 0.11, 5.4, 6, 0, 3.6, sz, '#3b3350'));
      S.push(box(0.12, 0.12, 1.4, 0, 6.2, sz - Math.sign(sz) * 0.6, '#3b3350'));
      glows.push([0, 6.0, sz - Math.sign(sz) * 1.15, '#ffcf8a', 6.0]);
    }
    return pack(S, N, [], glows, { deckY: 0 });
  },

  // Local frame: +x along channel span (40 m clear, -20..+20), z across deck (-9..+9, +z south), deck top at crown y = 0.
  // Lowest soffit under crown is y = -0.85 -> 6.55 m clearance above y = 0 when crown placed at y = 7.4 m.
  viaductArch(seed = 0) {
    void seed;
    const S = [], N = [], glows = [];
    // Thin crown box girder (0.85 m thick)
    S.push(box(40, 0.85, 18, 0, -0.425, 0, '#e8dfd1'));
    // Twin sweeping arch ribs flanking the deck (above & below at piers x = +-20, clear > 6.5 m across the boat channel)
    for (const sz of [-9.4, 9.4]) {
      for (let i = 0; i < 8; i++) {
        const a0 = -20 + i * 5, a1 = a0 + 5, xm = (a0 + a1) / 2;
        const y0 = 6.2 * (1 - (a0 / 20) ** 2), y1 = 6.2 * (1 - (a1 / 20) ** 2);
        const ang = Math.atan2(y1 - y0, 5), len = Math.hypot(5, y1 - y0);
        S.push(box(len + 0.15, 0.9, 0.8, xm, (y0 + y1) / 2 + 0.6, sz, '#f6efe4', 0, 0, ang));
        N.push(box(len, 0.16, 0.14, xm, (y0 + y1) / 2 + 1.1, sz + Math.sign(sz) * 0.42, '#ff2bd1', 0, 0, ang));
      }
      // Vertical hangers from arch rib to deck
      for (const hx of [-12, -6, 0, 6, 12]) {
        const yh = 6.2 * (1 - (hx / 20) ** 2) + 0.4;
        S.push(box(0.24, yh, 0.24, hx, yh / 2 + 0.2, sz, '#27c9bf'));
      }
    }
    // Channel piers & fenders at x = +-21 (outside the 40 m clear channel)
    for (const sx of [-21.2, 21.2]) {
      S.push(box(2.8, 12.5, 20.4, sx, -6.6, 0, '#d8cab8'));
      S.push(box(3.4, 1.4, 21.2, sx, -7.8, 0, '#27c9bf')); // waterline fender
      for (const sz of [-9.8, 9.8]) {
        S.push(box(2.2, 11, 2.2, sx, 4.5, sz, '#f2e8da'));
        S.push(box(2.6, 0.6, 2.6, sx, 10.2, sz, '#ff4fa3'));
        N.push(box(2.7, 0.2, 2.7, sx, 9.6, sz, '#18f0ff'));
        glows.push([sx, 10.8, sz, '#18f0ff', 7.5]);
      }
      // Marine navigation lights on the channel pier faces
      glows.push([sx - Math.sign(sx) * 1.5, -5.8, 9.6, sx < 0 ? '#3aff7a' : '#ff3a4a', 4.5]);
      glows.push([sx - Math.sign(sx) * 1.5, -5.8, -9.6, sx < 0 ? '#3aff7a' : '#ff3a4a', 4.5]);
    }
    // Parapets on crown
    for (const sz of [-8.75, 8.75]) {
      S.push(box(40, 0.95, 0.5, 0, 0.48, sz, '#f2e8da'));
      S.push(box(40, 0.14, 0.65, 0, 1.0, sz, '#27c9bf'));
    }
    return pack(S, N, [], glows, { clearanceY: -0.85 });
  },

  // Local frame: +z faces the parking amphitheatre (south). 26 m wide x 14 m tall screen on plinth.
  driveInScreen(seed = 0) {
    void seed;
    const S = [], N = [], glows = [];
    S.push(box(28, 3.2, 3.4, 0, 1.6, 0, '#e8dfd1'));
    S.push(box(26, 13.5, 1.2, 0, 9.8, 0, '#f8f6f2'));            // cinema screen face (+z)
    S.push(box(27.2, 0.6, 1.8, 0, 16.8, 0, '#ff4fa3'));           // top cornice
    // Art-Deco sunburst fins framing the screen
    for (const sx of [-13.6, 13.6]) {
      S.push(box(1.4, 15.5, 2.4, sx, 9.5, 0.2, '#27c9bf'));
      N.push(box(0.24, 15.0, 0.24, sx, 9.5, 1.45, '#18f0ff'));
    }
    N.push(box(26.6, 0.25, 0.2, 0, 16.6, 0.95, '#ff2bd1'));
    N.push(box(26.6, 0.25, 0.2, 0, 3.1, 0.95, '#18f0ff'));
    // Rear steel bracing
    for (const bx of [-9, 0, 9]) S.push(box(0.7, 13, 3.2, bx, 7.5, -2.2, '#5a526a'));
    glows.push([0, 10, 2.5, '#7fe0ff', 16], [-13.6, 16.8, 1.6, '#ff2bd1', 8], [13.6, 16.8, 1.6, '#ff2bd1', 8]);
    return pack(S, N, [{ x0: -14.4, x1: 14.4, z0: -3.8, z1: 1.8, h: 17 }], glows, {
      screenCentre: [0, 9.8, 0.65],
      screenRect: { w: 25.2, h: 12.8, y: 9.8, z: 0.65 },
    });
  },

  // Local frame: +z faces the parking bays.
  driveInKiosk(seed = 0) {
    void seed;
    const S = [], N = [], glows = [];
    S.push(box(13, 4.2, 6.2, 0, 2.1, 0, '#f7d6e0'));
    S.push(box(14.4, 0.6, 7.8, 0, 4.4, 0.4, '#27c9bf'));
    S.push(box(4.6, 1.8, 0.3, 0, 2.1, 3.15, '#1d1630'));          // serving counter window
    S.push(box(3.4, 2.4, 3.6, 0, 5.8, -0.5, '#f2e8da'));          // projection booth
    N.push(box(14.6, 0.2, 0.2, 0, 4.35, 4.35, '#ff2bd1'));
    N.push(box(3.6, 0.16, 0.16, 0, 6.9, 1.35, '#ffe14a'));
    glows.push([0, 3.8, 4.4, '#ff8fc4', 9], [0, 6.2, 1.6, '#ffe14a', 7]);
    return pack(S, N, [{ x0: -6.8, x1: 6.8, z0: -3.3, z1: 3.3, h: 7.2 }], glows, {
      door: [0, 0, 4.2],
      counter: [0, 0, 3.6],
    });
  },

  // Local frame: +z toward bay parking spot.
  speakerPost(seed = 0) {
    void seed;
    const S = [], N = [], glows = [];
    S.push(cyl(0.08, 0.1, 1.25, 6, 0, 0.625, 0, '#d8d0e0'));
    S.push(box(0.55, 0.28, 0.22, 0, 1.22, 0, '#27c9bf'));
    N.push(box(0.14, 0.14, 0.14, 0, 1.42, 0, '#18f0ff'));
    glows.push([0, 1.45, 0, '#18f0ff', 2.4]);
    return pack(S, N, [{ x0: -0.3, x1: 0.3, z0: -0.3, z1: 0.3, h: 1.5 }], glows, { bay: [0, 0, 2.4] });
  },

  // Wave 86 FM Observatory: +z faces the lookout balcony (rotated -PI/2 to face west toward Old Town sunset).
  observatory(seed = 0) {
    void seed;
    const S = [], N = [], glows = [];
    S.push(cyl(9.2, 9.8, 5.4, 16, 0, 2.7, 0, '#f6efe4'));         // white Art-Deco rotunda base
    S.push(cyl(9.6, 9.6, 0.55, 16, 0, 5.5, 0, '#ff8a6b'));        // coral belt cornice
    S.push(cyl(7.8, 8.8, 3.0, 16, 0, 7.1, 0, '#4a90a8'));         // wraparound broadcast glass drum
    // Ribbed chrome dome
    const dome = tint(new THREE.SphereGeometry(7.8, 16, 8, 0, PI * 2, 0, PI / 2).scale(1, 0.72, 1).translate(0, 8.4, 0), '#d8e4ec');
    S.push(dome);
    // Cantilevered sunset lookout balcony (+z)
    S.push(box(12, 0.45, 5.2, 0, 4.6, 9.4, '#f2e8da'));
    S.push(box(12, 1.0, 0.2, 0, 5.3, 11.9, '#27c9bf'));
    // Entrance vestibule (-z / +z)
    S.push(box(4.8, 3.4, 2.4, 0, 1.7, 9.6, '#ff8a6b'));
    N.push(cyl(9.75, 9.75, 0.22, 16, 0, 5.75, 0, '#18f0ff'));
    N.push(cyl(8.0, 8.0, 0.2, 16, 0, 8.65, 0, '#ff2bd1'));
    N.push(box(12.2, 0.16, 0.16, 0, 5.7, 12.0, '#ff2bd1'));
    glows.push([0, 14.5, 0, '#18f0ff', 10], [0, 6.2, 11.8, '#ffcf8a', 9], [0, 3.4, 10.9, '#ff8fc4', 7]);
    return pack(S, N, [{ x0: -9.8, x1: 9.8, z0: -9.8, z1: 9.8, h: 14.2 }], glows, {
      door: [0, 0, 11.6],
      balcony: [0, 4.85, 10.2],
      booth: [0, 0.2, 0],
    });
  },

  // 26 m Wave 86 FM Radio Mast with glowing neon rings and red aviation lights at top.
  radioMast(seed = 0) {
    void seed;
    const S = [], N = [], glows = [];
    S.push(box(4.2, 2.2, 4.2, 0, 1.1, 0, '#e8dfd1'));
    S.push(cyl(0.35, 1.35, 24.5, 8, 0, 14.2, 0, '#f6f1e7'));
    for (const [ry, rad, hex] of [[8, 2.1, '#18f0ff'], [15, 1.6, '#ff2bd1'], [22, 1.1, '#18f0ff']]) {
      S.push(cyl(rad, rad, 0.25, 12, 0, ry, 0, '#3b3350'));
      N.push(cyl(rad + 0.08, rad + 0.08, 0.18, 12, 0, ry, 0, hex));
      glows.push([0, ry, 0, hex, 7]);
    }
    // Top aviation beacon (26 m above base -> 56 m above sea)
    N.push(box(0.45, 0.45, 0.45, 0, 26.2, 0, '#ff2a3a'));
    glows.push([0, 26.4, 0, '#ff2a3a', 11], [0.9, 25.4, 0, '#ff2a3a', 6], [-0.9, 25.4, 0, '#ff2a3a', 6]);
    return pack(S, N, [{ x0: -2.2, x1: 2.2, z0: -2.2, z1: 2.2, h: 26.5 }], glows, { nest: [0, 25.8, 0] });
  },

  // Cantilevered pastel cliffside villa (3 variants). +z faces south toward the cliff & sea; -z faces the road.
  cliffVilla(seed = 0, variant = 0) {
    void seed;
    const PAL = [
      { body: '#f7c5d0', trim: '#27c9bf', neon: '#ff2bd1' },
      { body: '#b8eedc', trim: '#ff8a5c', neon: '#18f0ff' }, // Villa Sol
      { body: '#dfd0f7', trim: '#ffd166', neon: '#ff2bd1' },
    ][variant % 3];
    const S = [], N = [], glows = [];
    // Main two-storey villa volume
    S.push(box(18, 6.2, 11, 0, 3.1, -1.5, PAL.body));
    S.push(box(19.2, 0.55, 12.2, 0, 6.4, -1.5, '#fbf7f0'));
    S.push(box(12, 3.2, 7.5, -2, 8.2, -2, '#f6f1e7'));
    S.push(box(13, 0.4, 8.4, -2, 10.0, -2, PAL.trim));
    // Cantilevered deck & turquoise infinity pool overhanging +z cliff
    S.push(box(16, 1.2, 7.5, 0, -0.4, 7.2, '#e8dfd1'));
    S.push(box(11.4, 0.2, 5.2, 0, 0.22, 7.4, '#24e0d8'));         // turquoise pool water
    N.push(box(11.6, 0.14, 0.14, 0, 0.34, 10.0, '#18f0ff'));      // glowing infinity edge
    N.push(box(19.3, 0.16, 0.16, 0, 6.3, -7.6, PAL.neon));
    // Side garage bay
    S.push(box(5.8, 3.4, 7.0, 11.4, 1.7, -2.5, '#f2e8da'));
    S.push(box(4.2, 2.4, 0.25, 11.4, 1.2, -6.05, '#3b3350'));
    glows.push([0, 0.8, 8.2, '#18f0ff', 10], [0, 3.4, -7.5, '#ffcf8a', 7], [11.4, 3.6, -6.4, '#ffcf8a', 6]);
    return pack(S, N, [
      { x0: -9.2, x1: 9.2, z0: -7.2, z1: 4.1, h: 10.2 },
      { x0: 8.5, x1: 14.4, z0: -6.1, z1: 1.1, h: 3.6 },
    ], glows, {
      door: [0, 0, -7.8],
      pool: { x0: -5.5, x1: 5.5, z0: 4.8, z1: 9.8, y: 0.25 },
      garage: [11.4, 0, -7.6],
    });
  },

  // Local frame: along +x (length), height rising from y = 0..height, +z front face.
  retainingWall(seed = 0, length = 20, height = 6) {
    void seed;
    const S = [], N = [];
    S.push(box(length, height, 1.6, 0, height / 2, 0, '#dfd4c4'));
    S.push(box(length + 0.2, 0.25, 1.9, 0, height + 0.12, 0, '#f6f1e7'));
    // Vertical buttress ribs
    for (let x = -length / 2 + 2; x <= length / 2 - 2; x += 6) {
      S.push(box(0.7, height, 0.45, x, height / 2, 0.9, '#cfc1ae'));
    }
    N.push(box(length, 0.14, 0.14, 0, height - 0.35, 0.88, '#ff2bd1'));
    return pack(S, N, [{ x0: -length / 2, x1: length / 2, z0: -0.9, z1: 0.9, h: height + 0.4 }], [], {});
  },

  // Local frame: rises from y = 0 at x = -20 to y = rise at x = +20 (40 m coastal flight, 6 m wide).
  grandStair(seed = 0, rise = 14) {
    void seed;
    const S = [], N = [], glows = [];
    const run = 40, steps = 20, dx = run / steps, dy = rise / steps;
    for (let i = 0; i < steps; i++) {
      const x = -run / 2 + (i + 0.5) * dx, y = (i + 0.5) * dy;
      S.push(box(dx + 0.15, dy + 0.8, 5.8, x, y - 0.4, 0, i % 2 ? '#efe5d6' : '#e5d9c6'));
    }
    // Side balustrades following the climb
    const ang = Math.atan2(rise, run), len = Math.hypot(run, rise);
    for (const sz of [-3.05, 3.05]) {
      S.push(box(len, 1.0, 0.32, 0, rise / 2 + 0.45, sz, '#f6f1e7', 0, 0, ang));
      N.push(box(len, 0.1, 0.1, 0, rise / 2 + 0.95, sz, '#18f0ff', 0, 0, ang));
    }
    glows.push([-14, rise * 0.15 + 1.4, 0, '#ffcf8a', 5], [0, rise * 0.5 + 1.4, 0, '#ffcf8a', 5], [14, rise * 0.85 + 1.4, 0, '#ffcf8a', 5]);
    return pack(S, N, [
      { x0: -run / 2, x1: run / 2, z0: -3.25, z1: -2.85, h: rise + 1.2 },
      { x0: -run / 2, x1: run / 2, z0: 2.85, z1: 3.25, h: rise + 1.2 },
    ], glows, { bottom: [-run / 2, 0, 0], top: [run / 2, rise, 0] });
  },

  // Local frame: along +x (length), +z toward road.
  hairpinBarrier(seed = 0, length = 16) {
    void seed;
    const S = [], N = [], glows = [];
    S.push(box(length, 1.05, 0.65, 0, 0.525, 0, '#f2e8da'));
    S.push(box(length, 0.16, 0.78, 0, 1.08, 0, '#27c9bf'));
    N.push(box(length, 0.14, 0.12, 0, 0.85, 0.36, '#18f0ff'));
    for (let x = -length / 2 + 2; x <= length / 2 - 2; x += 6) {
      S.push(box(0.45, 0.45, 0.12, x, 0.55, 0.35, '#ffd447'));
    }
    glows.push([-length / 2 + 1, 1.2, 0, '#ff2bd1', 3.5], [length / 2 - 1, 1.2, 0, '#ff2bd1', 3.5]);
    return pack(S, N, [{ x0: -length / 2, x1: length / 2, z0: -0.4, z1: 0.4, h: 1.2 }], glows, {});
  },

  // Local frame: cantilevered 14 m x 8 m scenic deck, +z outward over cliff.
  overlookDeck(seed = 0) {
    void seed;
    const S = [], N = [], glows = [];
    S.push(box(14, 0.5, 8, 0, -0.25, 0, '#c99b6d'));             // timber deck
    S.push(box(14, 0.15, 0.25, 0, 1.05, 3.9, '#fbf7f0'));         // front rail
    for (const sx of [-6.9, 6.9]) S.push(box(0.25, 0.15, 8, sx, 1.05, 0, '#fbf7f0'));
    for (let x = -6.5; x <= 6.5; x += 2.6) S.push(box(0.14, 1.05, 0.14, x, 0.52, 3.9, '#fbf7f0'));
    // Support struts below
    for (const sx of [-5, 5]) S.push(box(0.6, 5.5, 0.6, sx, -3.0, 2.2, '#dfd4c4'));
    // Coin binoculars post
    S.push(cyl(0.08, 0.1, 1.35, 6, 0, 0.68, 3.2, '#3b3350'), box(0.32, 0.2, 0.42, 0, 1.4, 3.25, '#ffd447'));
    N.push(box(14, 0.1, 0.1, 0, 0.95, 4.05, '#ff2bd1'));
    glows.push([-6.8, 1.3, 3.9, '#ffcf8a', 4.5], [6.8, 1.3, 3.9, '#ffcf8a', 4.5]);
    return pack(S, N, [
      { x0: -7.1, x1: 7.1, z0: 3.7, z1: 4.1, h: 1.2 },
      { x0: -7.1, x1: -6.7, z0: -4, z1: 4, h: 1.2 },
      { x0: 6.7, x1: 7.1, z0: -4, z1: 4, h: 1.2 },
    ], glows, { vista: [0, 0.1, 2.4] });
  },

  // Local frame: single palm planter stub (palisadeWorld instances swaying palms via palmMesh for 1-call perf).
  terracePalm(seed = 0) {
    void seed;
    const S = [cyl(0.85, 0.65, 0.7, 8, 0, 0.35, 0, '#e8dfd1')];
    return pack(S, [], [{ x0: -0.8, x1: 0.8, z0: -0.8, z1: 0.8, h: 0.8 }], [], {});
  },

  // Local frame: limestone strata bluff face (length along x, height y = 0..height, +z toward sea).
  cliffFace(seed = 0, length = 20, height = 14) {
    const r = rng(400 + (seed | 0) * 17);
    const S = [];
    const strata = ['#efe6d8', '#e2d4be', '#d2c0a6', '#e7dcc9'];
    const bands = 4, bh = height / bands;
    for (let i = 0; i < bands; i++) {
      const zOff = (bands - 1 - i) * 0.45 + (r() - 0.5) * 0.35;
      S.push(box(length + 0.6, bh + 0.2, 2.6 + (bands - 1 - i) * 0.6, 0, (i + 0.5) * bh, zOff, strata[(i + seed) % strata.length]));
    }
    return pack(S, [], [], [], {});
  },
};

// ============================================================================
// Painted terrain texture & lamp light map
// ============================================================================
function paintGround(G) {
  const PXM = 2.0, tk = texScale();
  const CW = Math.round(G.w * PXM * tk), CH = Math.round(G.h * PXM * tk);
  const cv = document.createElement('canvas');
  cv.width = CW; cv.height = CH;
  const g = cv.getContext('2d');
  const s = CW / G.w;
  const img = g.createImageData(CW, CH), d = img.data;

  for (let py = 0; py < CH; py++) {
    const wz = G.z0 + py / s;
    for (let px = 0; px < CW; px++) {
      const wx = G.x0 + px / s;
      const sd = headlandSD(wx, wz);
      const n = palisadeFbm(wx * 0.12, wz * 0.12);
      const n2 = palisadeFbm(wx * 0.55 + 3, wz * 0.55 - 2);
      let r, gg, bb;
      if (sd > 1.2) {
        // Seafloor / bluff submerged limestone
        const t = clamp((sd - 1.2) / 14, 0, 1);
        r = 212 - t * 90 + (n - 0.5) * 18;
        gg = 198 - t * 65 + (n - 0.5) * 16;
        bb = 168 - t * 35 + (n - 0.5) * 12;
      } else {
        const y = palisadeTierY(wx, wz);
        const gx = palisadeTierY(wx + 1.5, wz) - palisadeTierY(wx - 1.5, wz);
        const gz = palisadeTierY(wx, wz + 1.5) - palisadeTierY(wx, wz - 1.5);
        const slope = Math.hypot(gx, gz) / 3;
        if (slope > 0.35 || sd > -3.2) {
          // Chalk-white & warm buff stratified limestone cliff
          const band = Math.sin(y * 1.45 + n * 2.5) * 14;
          r = 228 + band + (n2 - 0.5) * 16;
          gg = 216 + band * 0.9 + (n2 - 0.5) * 14;
          bb = 196 + band * 0.75 + (n2 - 0.5) * 12;
        } else {
          // Sun-warmed coastal turf & terraced hillside gardens
          const hi = clamp(y / 30, 0, 1);
          r = 122 + hi * 28 + (n - 0.5) * 34;
          gg = 166 + hi * 14 + (n - 0.5) * 28;
          bb = 104 + hi * 22 + (n2 - 0.5) * 18;
        }
      }
      const o = (py * CW + px) * 4;
      d[o] = clamp(r, 0, 255);
      d[o + 1] = clamp(gg, 0, 255);
      d[o + 2] = clamp(bb, 0, 255);
      d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);

  const X = (x) => (x - G.x0) * s, Z = (z) => (z - G.z0) * s;
  const rect = (x0, z0, x1, z1, col) => { g.fillStyle = col; g.fillRect(X(x0), Z(z0), (x1 - x0) * s, (z1 - z0) * s); };

  // Warm travertine plazas: Starlite Drive-In amphitheatre, Wave 86 Summit terrace, Villa gardens
  rect(552, 10, 628, 70, '#5a5268');                               // Drive-In lot
  rect(690, -68, 756, 12, '#e6dac8');                              // Observatory & Helipad summit plaza
  for (const v of LANDMARKS.villas) rect(v.x - 14, v.z - 11, v.x + 16, v.z + 12, '#e8dcc8');

  // Grand Stair limestone paths
  for (const st of LANDMARKS.stairs) rect(st.x0 - 2, st.z - 3.6, st.x1 + 2, st.z + 3.6, '#ece2d2');

  // Switchback roads: kerbs, dark asphalt, double-yellow centrelines
  for (const rd of PALISADE_ROAD_RECTS) {
    if (rd.x1 <= 462) continue;                                    // viaduct is its own deck mesh
    rect(rd.x0 - 1.2, rd.z0 - 1.2, rd.x1 + 1.2, rd.z1 + 1.2, '#dfd4c4');
  }
  for (const rd of PALISADE_ROAD_RECTS) {
    if (rd.x1 <= 462) continue;
    rect(rd.x0, rd.z0, rd.x1, rd.z1, '#3b3548');
  }
  // Centre yellow markings
  g.fillStyle = '#ffd35c';
  for (const rd of PALISADE_ROAD_RECTS) {
    if (rd.x1 <= 462) continue;
    const w = rd.x1 - rd.x0, h = rd.z1 - rd.z0;
    if (w > h) {
      const cz = (rd.z0 + rd.z1) / 2;
      g.fillRect(X(rd.x0 + 2), Z(cz - 0.25), (w - 4) * s, 0.5 * s);
    } else {
      const cx = (rd.x0 + rd.x1) / 2;
      g.fillRect(X(cx - 0.25), Z(rd.z0 + 2), 0.5 * s, (h - 4) * s);
    }
  }
  // Drive-In parking bay lines
  g.fillStyle = '#f4eef7';
  for (const b of LANDMARKS.driveIn.bays) {
    g.fillRect(X(b.x - 2.6), Z(b.z - 3.2), 0.25 * s, 6.4 * s);
    g.fillRect(X(b.x + 2.4), Z(b.z - 3.2), 0.25 * s, 6.4 * s);
  }
  // Summit Helipad concrete pad + yellow circle + H
  const H = HELIPAD;
  rect(H.x - H.r, H.z - H.r, H.x + H.r, H.z + H.r, '#4b4658');
  g.strokeStyle = '#ffd447'; g.lineWidth = 0.7 * s;
  g.beginPath(); g.arc(X(H.x), Z(H.z), (H.r - 1.6) * s, 0, PI * 2); g.stroke();
  g.fillStyle = '#ffd447';
  g.fillRect(X(H.x - 2.8), Z(H.z - 3.6), 1.1 * s, 7.2 * s);
  g.fillRect(X(H.x + 1.7), Z(H.z - 3.6), 1.1 * s, 7.2 * s);
  g.fillRect(X(H.x - 2.2), Z(H.z - 0.55), 4.4 * s, 1.1 * s);

  return cv;
}

function lampMap(G, pools) {
  const c = document.createElement('canvas');
  c.width = G.w; c.height = G.h;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, G.w, G.h);
  g.globalCompositeOperation = 'lighter';
  for (const [x, z, rad, a, rgb = '255,198,130'] of pools) {
    const gr = g.createRadialGradient(x - G.x0, z - G.z0, 0, x - G.x0, z - G.z0, rad);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.45, `rgba(${rgb},${a * 0.42})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - G.x0 - rad, z - G.z0 - rad, rad * 2, rad * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.flipY = false; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  return tex;
}

// Three-tier heightfield mesh (3 m grid, skips deep outer sea quads)
function groundGeometry(G) {
  const ST = 3;
  const nx = Math.floor(G.w / ST) + 1, nz = Math.floor(G.h / ST) + 1;
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), idx = [];
  for (let j = 0; j < nz; j++) {
    const z = G.z0 + j * ST;
    for (let i = 0; i < nx; i++) {
      const x = G.x0 + i * ST, k = j * nx + i;
      pos[k * 3] = x;
      pos[k * 3 + 1] = Math.max(palisadeBed(x, z), -5.0);
      pos[k * 3 + 2] = z;
      uv[k * 2] = (i * ST) / G.w;
      uv[k * 2 + 1] = 1 - (j * ST) / G.h;
    }
  }
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) < -3.4) continue;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(G.x0 + G.w / 2, 14, G.z0 + G.h / 2), Math.hypot(G.w, G.h) * 0.6);
  return geo;
}

// ============================================================================
// Main district builder
// ============================================================================
export function buildPalisade(scene, L, renderer) {
  const G = PALISADE_GRID, P = L.props;
  const group = new THREE.Group();
  group.name = 'palisade';
  scene.add(group);

  const S = [], N = [], glows = [], poolLamps = [];
  const anchors = {
    driveIn: { bays: [] },
    observatory: null,
    mast: null,
    villas: {},
    overlooks: {},
    helipad: { ...HELIPAD },
    jetty: { x: 540, y: 0, z: 170 },
    t025: LANDMARKS.t025,
  };
  const stats = { tris: 0, groundTris: 0, palms: 0, pieces: 0 };

  // Helper: place a P1-interface piece { solid, neon, colliders, glows, anchors } into world space
  function placePiece(piece, x, y, z, yaw = 0, opts = {}) {
    stats.pieces++;
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const toW = (lx, ly, lz) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];

    if (piece.solid) {
      const g = piece.solid;
      if (yaw) g.rotateY(yaw);
      g.translate(x, y, z);
      S.push(g);
    }
    if (piece.neon) {
      const g = piece.neon;
      if (yaw) g.rotateY(yaw);
      g.translate(x, y, z);
      N.push(g);
    }
    for (const gw of piece.glows || []) {
      const [wx, wy, wz] = toW(gw[0], gw[1], gw[2]);
      glows.push([wx, wy, wz, gw[3], gw[4], gw[5] || 0]);
    }
    if (!opts.noCollide) {
      for (const c of piece.colliders || []) {
        // Compute world AABB for the rotated local box
        const pts = [[c.x0, c.z0], [c.x1, c.z0], [c.x1, c.z1], [c.x0, c.z1]].map(([lx, lz]) => toW(lx, 0, lz));
        const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]));
        const z0 = Math.min(...pts.map((p) => p[2])), z1 = Math.max(...pts.map((p) => p[2]));
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
        if (opts.solid) {
          L.solids.push({ x0, x1, z0, z1, h: y + c.h, palisade: true });
        } else if (!onRoad(cx, cz, Math.min(w, d) * 0.5 - 0.05)) {
          P.box(cx, cz, w, d, y + c.h, 0, y - 0.2).tag = opts.tag || 'palisade';
        }
      }
    }
    // Transform named anchors to world space for T-025
    const outA = {};
    for (const [k, v] of Object.entries(piece.anchors || {})) {
      if (Array.isArray(v) && v.length === 3 && typeof v[0] === 'number') {
        const [wx, wy, wz] = toW(v[0], v[1], v[2]);
        outA[k] = { x: +wx.toFixed(2), y: +wy.toFixed(2), z: +wz.toFixed(2), yaw };
      } else if (v && typeof v === 'object' && 'x0' in v && 'z0' in v) {
        const p0 = toW(v.x0, v.y || 0, v.z0), p1 = toW(v.x1, v.y || 0, v.z1);
        outA[k] = { x0: Math.min(p0[0], p1[0]), x1: Math.max(p0[0], p1[0]), z0: Math.min(p0[2], p1[2]), z1: Math.max(p0[2], p1[2]), y: y + (v.y || 0) };
      } else {
        outA[k] = v;
      }
    }
    return outA;
  }

  // ---- 1. Lumina East Viaduct (x 300..460, z 44..62)
  {
    const V = VIADUCT;
    // Place the 40 m boat-clearance centre arch at crown (x = 380, y = 7.4, z = 53)
    placePiece(PM.viaductArch(0), 380, V.rise, V.z, 0, { noCollide: true });

    // Place approach twin-arch viaduct segments on the two flat abutments
    placePiece(PM.viaductSegment(0), 310, 0, V.z, 0, { noCollide: true });
    placePiece(PM.viaductSegment(1), 450, 0, V.z, 0, { noCollide: true });

    // Smooth slope-following asphalt deck, yellow lines, white dashes, and parapets along the entire 160 m span
    // so the visual road surface matches viaductY(x) to 0.00 m with zero steps.
    const deckStrip = (x0, x1, yOff, h, z, w, hex) => {
      const dx = x1 - x0, mx = (x0 + x1) / 2, y0 = viaductY(x0) + yOff, y1 = viaductY(x1) + yOff;
      return shaped(dx, h, w, mx, 0, z, hex, (lx, ly, lz) => [lx, ly + (lx < 0 ? y0 : y1), lz]);
    };
    const ST = 10;
    for (let x = V.x0; x < V.x1; x += ST) {
      const x1 = x + ST;
      // Roadway asphalt surface
      S.push(deckStrip(x, x1, -0.06, 0.14, V.z, 17.2, '#3b3548'));
      // Double yellow centre line
      S.push(deckStrip(x, x1, 0.02, 0.02, V.z - 0.35, 0.22, '#ffd35c'));
      S.push(deckStrip(x, x1, 0.02, 0.02, V.z + 0.35, 0.22, '#ffd35c'));
      // Neon curb edge lines
      S.push(deckStrip(x, x1, 0.02, 0.02, V.z - 8.3, 0.28, '#ff8fc4'));
      S.push(deckStrip(x, x1, 0.02, 0.02, V.z + 8.3, 0.28, '#ff8fc4'));
      // Ramp structure & parapets on sloped bays (320..360 and 400..440)
      if ((x >= 320 && x < 360) || (x >= 400 && x < 440)) {
        S.push(deckStrip(x, x1, -0.52, 0.85, V.z, 18, '#e8dfd1'));
        for (const sz of [V.z0 + 0.25, V.z1 - 0.25]) {
          S.push(deckStrip(x, x1, 0.48, 0.95, sz, 0.5, '#f2e8da'));
          S.push(deckStrip(x, x1, 1.0, 0.14, sz, 0.65, '#27c9bf'));
          N.push(deckStrip(x, x1, 0.72, 0.1, sz + (sz < V.z ? -0.28 : 0.28), 0.08, sz < V.z ? '#18f0ff' : '#ff2bd1'));
        }
        // Piers down to sea bed (skipping boat channel x 360..400)
        if (x % 20 === 0) {
          const ym = viaductY(x + 5);
          for (const sz of [V.z - 5.8, V.z + 5.8]) {
            S.push(box(2.2, ym + 6.5, 2.4, x + 5, (ym - 6.5) / 2 - 0.4, sz, '#d4c8b8'));
          }
          // Viaduct lamp posts along ramp
          for (const s of [-1, 1]) {
            const lz = V.z + s * 8.75;
            S.push(cyl(0.08, 0.11, 5.4, 6, x + 5, ym + 3.6, lz, '#3b3350'));
            S.push(box(0.12, 0.12, 1.4, x + 5, ym + 6.2, lz - s * 0.6, '#3b3350'));
            glows.push([x + 5, ym + 6.0, lz - s * 1.15, '#ffcf8a', 6.0, 0]);
            footprint('viaduct lamp', x + 5, lz, 0.08);
          }
        }
      }
      // Solid parapet colliders strictly outside the carriageway (z = 44.15 & z = 61.85; road rect is 44.8..61.2)
      const hi = Math.max(viaductY(x), viaductY(x1)), lo = Math.min(viaductY(x), viaductY(x1));
      P.box(x + ST / 2, V.z0 + 0.2, ST, 0.4, hi + 1.3, 0, lo - 0.3).tag = 'viaduct';
      P.box(x + ST / 2, V.z1 - 0.2, ST, 0.4, hi + 1.3, 0, lo - 0.3).tag = 'viaduct';
    }
    // Welcome gateway arch at the Palisade end of the viaduct (x = 458)
    for (const sz of [V.z0 - 0.7, V.z1 + 0.7]) {
      S.push(box(1.6, 13.5, 1.6, 458, 6.75, sz, '#f2e8da'));
      S.push(box(2.0, 0.6, 2.0, 458, 13.7, sz, '#ff4fa3'));
      N.push(box(2.1, 0.2, 2.1, 458, 13.1, sz, '#18f0ff'));
      glows.push([458, 14.2, sz, '#ff2bd1', 7, 0.1]);
      footprint('viaduct gate', 458, sz, 0.75);
    }
    S.push(box(1.1, 1.2, V.w + 2.8, 458, 12.8, V.z, '#f2e8da'));
    N.push(box(0.16, 0.16, V.w + 2.8, 457.4, 12.3, V.z, '#18f0ff'));
  }

  // ---- 2. Retaining walls along the terraced cliffs (between Tier 1/2 and Tier 2/3)
  for (let z = -66; z <= 38; z += 20) {
    const wy = palisadeTierY(522, z);
    placePiece(PM.retainingWall(z, 20, 14 - wy + 1), 522, wy, z, -PI / 2, { tag: 'retaining' });
  }
  for (let z = -74; z <= 70; z += 20) {
    const wy = palisadeTierY(673, z);
    placePiece(PM.retainingWall(z + 50, 20, 30 - wy + 1), 673, wy, z, -PI / 2, { tag: 'retaining' });
  }

  // ---- 3. Hairpin safety barriers (outer edges of curves and switchback drop-offs, strictly outside road rects)
  const barriers = [
    // Hairpin 1 north rim (z = -97.6, road rect z0 = -96)
    [522, -97.6, 48, 0],
    // Ramp 1A west drop-off (x = 496.4, road rect x0 = 498)
    [496.4, -40, 24, PI / 2], [496.4, -10, 24, PI / 2], [496.4, 20, 24, PI / 2],
    // Hairpin 2 south-east rim (x = 664.8, z = 88) & south edge (z = 96.6)
    [664.8, 86, 18, -PI / 2],
    // Hairpin 3 north rim (z = -103.6, road rect z0 = -102)
    [682, -103.6, 36, 0], [744, -103.6, 36, 0],
    // Summit East outer cliff rim (x = 774.8, road rect x1 = 773)
    [774.8, -55, 36, -PI / 2], [774.8, -10, 36, -PI / 2], [774.8, 55, 36, -PI / 2],
    // Summit South cliff rim (z = 86.6, road rect z1 = 85)
    [735, 86.6, 36, PI],
  ];
  for (let i = 0; i < barriers.length; i++) {
    const [bx, bz, blen, byaw] = barriers[i];
    const by = palisadeY(bx, bz);
    placePiece(PM.hairpinBarrier(i, blen), bx, by, bz, byaw, { tag: 'barrier' });
  }

  // ---- 4. Landmarks (using P1 stubs)
  // Starlite Drive-In (Tier 2, y = 14)
  {
    const D = LANDMARKS.driveIn;
    anchors.driveIn.screen = placePiece(PM.driveInScreen(1), D.screen.x, D.screen.y, D.screen.z, D.screen.yaw, { solid: true });
    anchors.driveIn.kiosk = placePiece(PM.driveInKiosk(2), D.kiosk.x, D.kiosk.y, D.kiosk.z, D.kiosk.yaw, { solid: true });
    D.bays.forEach((b, i) => {
      const a = placePiece(PM.speakerPost(i), b.x - 2.6, b.y, b.z, b.yaw, { tag: 'speaker' });
      anchors.driveIn.bays.push({ x: b.x, y: b.y, z: b.z, yaw: b.yaw, post: a });
    });
    poolLamps.push([D.screen.x, D.screen.z + 10, 26, 0.7, '120,210,255']);
    poolLamps.push([D.kiosk.x, D.kiosk.z - 5, 16, 0.75, '255,140,210']);
  }
  // Wave 86 FM Observatory & 26 m Radio Mast (Tier 3, y = 30)
  {
    const O = LANDMARKS.observatory, M = LANDMARKS.mast;
    anchors.observatory = placePiece(PM.observatory(3), O.x, O.y, O.z, O.yaw, { solid: true });
    anchors.mast = placePiece(PM.radioMast(4), M.x, M.y, M.z, 0, { solid: true });
    poolLamps.push([O.x - 10, O.z, 18, 0.8, '120,230,255']);
    poolLamps.push([HELIPAD.x, HELIPAD.z, 15, 0.65, '255,215,110']);
  }
  // Cascada Cliffside Villas (3 variants)
  for (const v of LANDMARKS.villas) {
    anchors.villas[v.id] = placePiece(PM.cliffVilla(10 + v.variant, v.variant), v.x, v.y, v.z, v.yaw, { solid: true });
    poolLamps.push([v.x, v.z + 7, 14, 0.85, '40,240,235']);
    poolLamps.push([v.x, v.z - 8, 12, 0.65, '255,205,140']);
  }
  // Grand Stair (two coastal flights connecting Cove -> Tier 2 -> Tier 3)
  for (let i = 0; i < LANDMARKS.stairs.length; i++) {
    const st = LANDMARKS.stairs[i];
    placePiece(PM.grandStair(i, st.y1 - st.y0), (st.x0 + st.x1) / 2, st.y0, st.z, 0, { tag: 'stair' });
  }
  // Overlook Decks
  for (let i = 0; i < LANDMARKS.overlooks.length; i++) {
    const ov = LANDMARKS.overlooks[i];
    anchors.overlooks[ov.id] = placePiece(PM.overlookDeck(i), ov.x, ov.y, ov.z, ov.yaw, { tag: 'overlook' });
    poolLamps.push([ov.x, ov.z, 12, 0.7, '255,195,130']);
  }
  // Limestone cliffFace accents around outer bluffs (facing the sea)
  const cliffs = [
    [474, -40, -PI / 2, 24, 10], [474, 100, -PI / 2, 24, 8],
    [590, -142, PI, 28, 16], [720, -142, PI, 28, 28],
    [810, -40, PI / 2, 28, 28], [810, 60, PI / 2, 28, 26],
    [620, 148, 0, 28, 14], [735, 148, 0, 28, 26],
  ];
  cliffs.forEach(([cx, cz, cyaw, clen, ch], i) => {
    placePiece(PM.cliffFace(i, clen, ch), cx, -1.2, cz, cyaw, { noCollide: true });
  });

  // ---- 5. South Cove Jetty (x 534..546, z 140..176, y = 0, with two swim exit ladders at z = 168)
  {
    const J = JETTY, jx = (J.x0 + J.x1) / 2, jlen = J.z1 - J.z0, jzc = (J.z0 + J.z1) / 2;
    S.push(box(J.x1 - J.x0, 0.45, jlen, jx, -0.225, jzc, '#b98a5e'));
    for (let z = J.z0 + 2; z < J.z1; z += 3.5) S.push(box(J.x1 - J.x0 - 0.4, 0.02, 0.16, jx, 0.012, z, '#93683f'));
    // Pilings down to the cove seabed
    for (let z = J.z0 + 4; z <= J.z1 - 1; z += 7.5) {
      for (const sx of [J.x0 + 0.5, J.x1 - 0.5]) S.push(cyl(0.28, 0.3, 5.2, 6, sx, -2.5, z, '#5e4028'));
    }
    // Bollards & warm jetty lamps
    for (const z of [J.z0 + 10, J.z1 - 3]) {
      for (const sx of [J.x0 + 0.4, J.x1 - 0.4]) {
        S.push(cyl(0.08, 0.1, 3.6, 6, sx, 1.8, z, '#3b3350'), box(0.4, 0.18, 0.4, sx, 3.65, z, '#fff2c8'));
        glows.push([sx, 3.5, z, '#ffcf8a', 5.5, 0]);
        P.circle(sx, z, 0.16, 3.8).tag = 'jetty';
      }
    }
    // Swim exit ladders at JETTY_LADDERS (x = 534 & 546, z = 168)
    for (const l of JETTY_LADDERS) {
      const sx = l.x + l.s * 0.22, hx = l.x - l.s * 0.35;
      for (const o of [-0.3, 0.3]) {
        S.push(box(0.07, 3.8, 0.07, sx, -0.7, l.z + o, '#cfd6dd'));
        S.push(box(0.07, 0.07, 0.07, sx, 1.2, l.z + o, '#cfd6dd'), box(0.45, 0.06, 0.07, hx + l.s * 0.1, 1.22, l.z + o, '#cfd6dd'));
      }
      for (let y = -2.4; y < 1.1; y += 0.33) S.push(box(0.05, 0.05, 0.6, sx, y, l.z, '#b7c0c9'));
      glows.push([sx, 1.3, l.z, '#18f0ff', 3.2, 0]);
    }
    N.push(box(J.x1 - J.x0, 0.1, 0.1, jx, 0.06, J.z1 - 0.1, '#18f0ff'));
    poolLamps.push([jx, jzc, 16, 0.7, '255,205,130']);
  }

  // ---- 6. Helipad corner lights & switchback street lamps (strictly off ROAD_RECTS)
  {
    const H = HELIPAD;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const lx = H.x + sx * (H.r - 0.6), lz = H.z + sz * (H.r - 0.6);
      S.push(box(0.4, 0.3, 0.4, lx, H.y + 0.15, lz, '#3b3350'));
      N.push(box(0.28, 0.18, 0.28, lx, H.y + 0.36, lz, '#ffd447'));
      glows.push([lx, H.y + 0.5, lz, '#ffd447', 4.5, 0.15]);
    }
    const lamp = (x, z, yaw) => {
      if (onRoad(x, z, 0.45)) return;
      const y = palisadeY(x, z);
      S.push(cyl(0.07, 0.11, 5.6, 6, x, y + 2.8, z, '#3b3350'));
      S.push(box(0.1, 0.1, 1.3, x + Math.sin(yaw) * 0.55, y + 5.55, z + Math.cos(yaw) * 0.55, '#3b3350'));
      const hx = x + Math.sin(yaw) * 1.15, hz = z + Math.cos(yaw) * 1.15;
      glows.push([hx, y + 5.35, hz, '#ffcf8a', 6.0, 0]);
      poolLamps.push([hx, hz, 12, 0.75]);
      P.circle(x, z, 0.18, y + 5.8, y - 0.2).tag = 'palisadeLamp';
      footprint('palisade lamp', x, z, 0.14);
    };
    for (let z = -70; z <= 35; z += 35) lamp(495.5, z, PI / 2);
    for (let z = -70; z <= 70; z += 35) lamp(531.0, z, PI / 2);
    for (let x = 560; x <= 640; x += 35) lamp(x, 79.0, 0);
    for (let z = -75; z <= 65; z += 35) lamp(646.5, z, PI / 2);
    for (let x = 675; x <= 755; x += 40) lamp(x, -86.0, PI);
    for (let z = -65; z <= 65; z += 38) lamp(775.5, z, -PI / 2);
  }

  // ---- 7. Swaying coastal palms (1 InstancedMesh draw call; thinned on Low)
  const palms = [];
  {
    const pr = rng(8624);
    const maxP = quality.high ? 58 : 34;
    const spots = [
      // Tier 1 coastal entry & cove
      [476, 36], [476, 70], [488, 22], [488, 84], [490, 120], [520, 118],
      // Tier 2 Drive-In perimeter & villa gardens
      [554, -4], [585, -2], [616, -2], [634, 18], [634, 62], [556, 72], [615, 74],
      [562, 108], [602, 110], [612, 126], [648, 106], [568, -68], [595, -80], [620, -60],
      // Tier 3 Summit Observatory & Cliff Villas
      [690, -76], [718, -78], [748, -74], [692, -16], [748, 6], [690, 48], [724, 48], [748, 48],
      [712, 102], [756, 102], [782, -20], [784, 15], [784, 72], [722, -24],
    ];
    for (const [x, z] of spots) {
      if (palms.length >= maxP) break;
      if (headlandSD(x, z) > -4 || onRoad(x, z, 1.4)) continue;
      const y = palisadeY(x, z);
      palms.push({ x, y, z, s: 0.8 + pr() * 0.35, yaw: pr() * PI * 2 });
    }
    // Extra scenic hillside palms on High
    for (let i = 0; i < 160 && palms.length < maxP; i++) {
      const x = 472 + pr() * 324, z = -126 + pr() * 256;
      if (headlandSD(x, z) > -6 || onRoad(x, z, 2.2)) continue;
      if (x > 550 && x < 632 && z > 6 && z < 74) continue;         // Drive-In sightline
      if (Math.hypot(x - HELIPAD.x, z - HELIPAD.z) < 16) continue; // Helipad rotor clear
      if (Math.hypot(x - LANDMARKS.observatory.x, z - LANDMARKS.observatory.z) < 16) continue;
      if (LANDMARKS.villas.some((v) => Math.hypot(x - v.x, z - v.z) < 16)) continue;
      if (palms.some((p) => Math.hypot(p.x - x, p.z - z) < 9)) continue;
      const gx = palisadeTierY(x + 1, z) - palisadeTierY(x - 1, z);
      const gz = palisadeTierY(x, z + 1) - palisadeTierY(x, z - 1);
      if (Math.hypot(gx, gz) > 0.65) continue;
      palms.push({ x, y: palisadeY(x, z), z, s: 0.78 + pr() * 0.4, yaw: pr() * PI * 2 });
    }
    for (const p of palms) {
      P.circle(p.x, p.z, 0.3 * p.s, p.y + 8, p.y - 0.2).tag = 'palisadePalm';
    }
    stats.palms = palms.length;
  }
  const palmM = palms.length ? palmMesh(palms) : null;
  if (palmM) group.add(palmM);

  // ---- 8. Signboards (1 draw call via boards() atlas)
  const Bd = boards(512);
  {
    Bd.add(11.5, 1.5, 457.3, 12.8, VIADUCT.z, -PI / 2, (c, W, H) => {
      PAINT.fill(c, W, H, '#1d1630'); PAINT.frame(c, W, H, '#18f0ff', 4);
      PAINT.text(c, 'PALISADE HEIGHTS', W / 2, H * 0.42, H * 0.44, '#ff7ac8', { max: W * 0.92 });
      PAINT.text(c, 'LUMINA EAST VIADUCT · SWITCHBACKS AHEAD', W / 2, H * 0.78, H * 0.22, '#ffe14a', { max: W * 0.92 });
    });
    Bd.add(8.0, 1.4, LANDMARKS.driveIn.kiosk.x, 14 + 5.6, LANDMARKS.driveIn.kiosk.z + 3.4, 0, (c, W, H) => {
      PAINT.fill(c, W, H, '#1d1630'); PAINT.frame(c, W, H, '#ff2bd1', 4);
      PAINT.text(c, 'STARLITE DRIVE-IN', W / 2, H * 0.52, H * 0.48, '#18f0ff', { max: W * 0.92 });
    });
    Bd.add(7.0, 1.2, LANDMARKS.observatory.x - 10.6, 30 + 6.3, LANDMARKS.observatory.z, -PI / 2, (c, W, H) => {
      PAINT.fill(c, W, H, '#1d1630'); PAINT.frame(c, W, H, '#ffe14a', 4);
      PAINT.text(c, 'WAVE 86 FM · SUMMIT', W / 2, H * 0.52, H * 0.46, '#ff8a6b', { max: W * 0.92 });
    });
  }
  const signMesh = Bd.mesh();
  if (signMesh) group.add(signMesh);

  // ---- 9. Final merged district meshes & terrain
  const gc = paintGround(G);
  const gtex = new THREE.CanvasTexture(gc);
  gtex.colorSpace = THREE.SRGBColorSpace;
  gtex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const lampTex = lampMap(G, poolLamps);

  const groundGeo = groundGeometry(G);
  const ground = new THREE.Mesh(groundGeo, groundMaterial(gtex, lampTex, G.x0, G.z0, G.w, G.h, false));
  ground.frustumCulled = false;
  group.add(ground);
  stats.groundTris = Math.round(groundGeo.index.count / 3);

  const bodyMat = shadowTag(new THREE.MeshLambertMaterial({ vertexColors: true }), true, true);
  bodyMat.customProgramCacheKey = () => 'palisade-body';
  bodyMat.onBeforeCompile = (sh) => lampPatch(sh);
  const body = shadowStatic(new THREE.Mesh(merge(S), bodyMat));
  body.frustumCulled = false;
  group.add(body);

  const neonMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const neon = new THREE.Mesh(merge(N), neonMat);
  neon.frustumCulled = false;
  group.add(neon);

  stats.tris = Math.round((body.geometry.attributes.position.count + neon.geometry.attributes.position.count) / 3);

  const glow = createGlow(group, glows.length + 4);
  for (const gw of glows) glow.add(gw[0], gw[1], gw[2], gw[3], gw[4], gw[5] || 0);
  glow.commit();

  // ---- 10. 1-draw-call distant silhouette boxes: [x0, x1, z0, z1, h, hex, win, y0]
  // Shown whenever the camera is > 300/330 m from Palisade Heights (e.g. all 7 existing viewperf cameras).
  const silBoxes = [
    // Lumina East Viaduct deck & arch silhouette
    [300, 460, 44, 62, 2.5, '#d8cab8', 0, 0],
    [360, 400, 44, 62, 8.5, '#e8dfd1', 0, 0],
    // Stepped three-tier limestone headland
    [462, 526, -110, 145, 2.2, '#e2d6c4', 0, 0],
    [522, 672, -125, 146, 14, '#e6dac8', 0, 0],
    [672, 810, -130, 146, 29, '#ebe0d0', 0, 0],
    // Landmarks at true elevations
    [571, 599, 12, 16, 15, '#f6efe4', 1, 14],              // Starlite Drive-In screen
    [700, 720, -50, -30, 13, '#f6efe4', 1, 30],            // Wave 86 Observatory
    [720, 724, -58, -54, 26, '#ff6a8a', 0, 30],            // Wave 86 Radio Mast (reaching y = 56 m)
    [570, 590, 104, 120, 9, '#f7c5d0', 1, 14],             // Cascada Villa 0
    [622, 644, 104, 120, 9, '#b8eedc', 1, 14],             // Villa Sol
    [724, 746, 102, 118, 9, '#dfd0f7', 1, 28],             // Summit Villa
    [534, 546, 140, 176, 1.2, '#b98a5e', 0, 0],            // South Cove Jetty
  ];

  return {
    group,
    groundCanvas: gc,
    silBoxes,
    anchors,
    stats,
    setLights(neonK) {
      neonMat.color.setScalar((0.5 + neonK * 0.9) * (1 + hdr.neon * neonK));
    },
    check() {
      const bad = [];
      for (const p of palms) if (onRoad(p.x, p.z, 0.4)) bad.push({ what: 'palisade palm', x: p.x, z: p.z });
      return bad;
    },
  };
}
