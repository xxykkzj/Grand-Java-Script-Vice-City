/**
 * Neon Coast — Living City Room Kits & Reversible Open/Closed Sign (D-009 wave 1 · LC3)
 *
 * Procedural low-poly interior room kits for the three new D-009 P3 doors and the
 * reversible OPEN / CLOSED door sign, authored in the house vertex-colour style
 * (`box`, `cyl`, `shaped`, `merge`) with zero external textures or assets.
 *
 * Scale & conventions (AGENTS.md / I-005):
 * - 1 world unit = 1 m; y = 0 is the finished floor (or ground for street signs).
 * - Rooms are centred on (0, 0, 0) with the entry/exit door on +Z (matching game/interiors.js).
 * - Standing courier reference height: 1.80 m.
 * - Door leaves: 2.16 m (single shop doors) and 2.20 m (Mirabel double doors), strictly within 2.10–2.20 m.
 * - Door surrounds: 2.40 m tall.
 * - Floor pitch / single-storey ceilings: 3.40 m (Sunburst, Spin Cycle); grand lobby ceiling: 4.20 m (Mirabel).
 * - Pure #ffffff is never used on vertex-coloured geometry (warm cream #fbf7f0 / ivory #fff6ec instead).
 * - All painted signage & board copy is English uppercase, rendered to one compact procedural CanvasTexture per room.
 * - Pass `{ cutaway: true }` in the Model Lab to omit the ceiling slab and lower the +Z flanking walls while
 *   keeping the full 2.40 m door surround and 2.16–2.20 m glazed door leaf(s) intact for scale inspection.
 *
 * Export                | Footprint (W × H × D m) | Door Leaf / Surround | P3 Cap (Calls / Tris / MiB)
 * ----------------------|-------------------------|----------------------|----------------------------
 * sunburstRoom          | 9.0 × 3.4 × 7.5         | 2.16 m / 2.40 m      | 6 / 9,000 / 1.25
 * spinwashRoom          | 9.0 × 3.4 × 8.0         | 2.16 m / 2.40 m      | 7 / 12,000 / 1.75
 * mirabelRoom           | 12.0 × 4.2 × 9.0        | 2.20 m / 2.40 m      | 8 / 15,000 / 2.00
 * openClosedSign        | 0.46 × 0.42 × 0.04      | mounts at y = 1.48 m | street sign (batched)
 */

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, merge, nightU, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

// ---------------------------------------------------------------------------
// Scale & P3 budget constants (shared with LC7 and Model Lab verification)
// ---------------------------------------------------------------------------
export const LIFE_SCALE = Object.freeze({
  courierH: 1.80,
  doorLeafSingleH: 2.16,
  doorLeafDoubleH: 2.20,
  doorSurroundH: 2.40,
  floorPitch: 3.40,
  lobbyCeilH: 4.20,
  signMountY: 1.48,
});

export const LIFE_ROOM_CAPS = Object.freeze({
  sunburst: Object.freeze({ calls: 6, triangles: 9000, mib: 1.25, hours: [7, 21] }),
  spinwash: Object.freeze({ calls: 7, triangles: 12000, mib: 1.75, hours: [6, 22] }),
  mirabel: Object.freeze({ calls: 8, triangles: 15000, mib: 2.00, hours: [0, 24] }),
});

// ---------------------------------------------------------------------------
// Shared 80s coastal interior palette (no pure #ffffff)
// ---------------------------------------------------------------------------
const PAL = {
  cream: '#fbf7f0',
  ivory: '#fff6ec',
  stucco: '#f3eadc',
  sand: '#eadbc6',
  terracotta: '#d97a54',
  terracottaLt: '#e8a482',
  coral: '#ff7066',
  coralDk: '#d4514a',
  blush: '#f4c6d4',
  blushDk: '#dfa0b4',
  pink: '#ff4fa3',
  magenta: '#ff2bd1',
  teal: '#1ec7be',
  tealDk: '#166e74',
  mint: '#d7f0ea',
  mintDk: '#b4dfd6',
  cyan: '#18f0ff',
  aqua: '#89e8f5',
  gold: '#ffd166',
  brass: '#d8a642',
  amber: '#ffbe42',
  warmLamp: '#fff0c8',
  lime: '#7ae868',
  leafA: '#2f9f6a',
  leafB: '#49ba7e',
  wood: '#9c6b43',
  woodDk: '#634027',
  woodLt: '#c89766',
  walnut: '#3c2538',
  plum: '#2e1b3d',
  ink: '#1d1630',
  slate: '#433d58',
  steel: '#b8c0ce',
  steelDk: '#5a6074',
  chrome: '#d9dfe8',
  glass: '#2c546e',
  velvet: '#8a2356',
  velvetLt: '#c44684',
};

function emptyGeometry() {
  const g = new THREE.BufferGeometry();
  for (const attr of ['position', 'normal', 'color']) {
    g.setAttribute(attr, new THREE.Float32BufferAttribute([], 3));
  }
  return g;
}

function finalizeParts(list) {
  return list.length ? merge(list) : emptyGeometry();
}

function indexParts(list) {
  const geometry = finalizeParts(list);
  // Share duplicate triangle corners while keeping face normals and colours for the room bake.
  const indexed = mergeVertices(geometry, 1e-8);
  geometry.dispose();
  return indexed;
}

function discPool(x, y, z, r, hex, k, axis = 'y') {
  return { disc: [x, y, z, r, hex, k, axis] };
}

function conePool(x, y, z, rt, rb, h, hex, k) {
  return { cone: [x, y, z, rt, rb, h, hex, k] };
}

// Non-overlapping checkerboard floor slabs (top at y = 0.00, thickness 0.10 m)
function addTiledFloor(solid, hx, hz, tileA, tileB, step = 1.5) {
  for (let x = -hx; x < hx - 0.01; x += step) {
    for (let z = -hz; z < hz - 0.01; z += step) {
      const w = Math.min(step, hx - x);
      const d = Math.min(step, hz - z);
      const parity = (Math.round(x / step) + Math.round(z / step)) & 1;
      solid.push(box(w, 0.10, d, x + w * 0.5, -0.05, z + d * 0.5, parity ? tileA : tileB));
    }
  }
}

// Room enclosure with explicit wall separation and optional Model Lab cutaway.
// Walls sit strictly outside [-hx, hx] x [-hz, hz]; door opening is centred at x = 0, z = +hz.
function addRoomShell(solid, neon, {
  hx, hz, h, wallBack, wallSide, wallFront, ceilCol, trimCol, doorW, doorH, surroundH,
  cutaway = false,
}) {
  const t = 0.20;
  // Back wall (-Z), Left wall (-X), Right wall (+X)
  solid.push(
    box(hx * 2 + t * 2, h, t, 0, h * 0.5, -hz - t * 0.5, wallBack),
    box(t, h, hz * 2, -hx - t * 0.5, h * 0.5, 0, wallSide),
    box(t, h, hz * 2, hx + t * 0.5, h * 0.5, 0, wallSide),
  );
  // Subtle perimeter cornice beam at ceiling line (visible in both full and cutaway views)
  const cornH = 0.14;
  solid.push(
    box(hx * 2, cornH, 0.12, 0, h - cornH * 0.5, -hz + 0.06, trimCol),
    box(0.12, cornH, hz * 2 - 0.24, -hx + 0.06, h - cornH * 0.5, 0, trimCol),
    box(0.12, cornH, hz * 2 - 0.24, hx - 0.06, h - cornH * 0.5, 0, trimCol),
  );

  // Front wall (+Z): full enclosed in-game, or low architectural dado cutaway flanking the intact door portal
  const wingW = hx - doorW * 0.5;
  const frontH = cutaway ? 0.42 : h;
  if (wingW > 0.05) {
    for (const s of [-1, 1]) {
      const wx = s * (doorW * 0.5 + wingW * 0.5);
      solid.push(box(wingW, frontH, t, wx, frontH * 0.5, hz + t * 0.5, wallFront));
      if (cutaway) {
        // Crisp section cap on the lowered cutaway wall
        solid.push(box(wingW + 0.02, 0.04, t + 0.04, wx, frontH + 0.02, hz + t * 0.5, PAL.cream));
      }
    }
  }
  if (!cutaway) {
    // Full lintel above the door surround + full ceiling slab
    const overH = Math.max(0.05, h - surroundH);
    solid.push(
      box(doorW, overH, t, 0, surroundH + overH * 0.5, hz + t * 0.5, wallFront),
      box(hx * 2 + t * 2, 0.20, hz * 2 + t * 2, 0, h + 0.10, 0, ceilCol),
    );
  }
  // Exit glow bar above interior threshold (like game/dress.js shell exit sign)
  neon.push(box(0.68, 0.16, 0.04, 0, surroundH + 0.18, hz - 0.03, PAL.lime));
}

// Single glazed shopfront door (2.16 m leaf inside 2.40 m surround) centred at (0, 0, hz).
function addShopDoor(solid, neon, {
  hz, leafW = 1.16, leafH = LIFE_SCALE.doorLeafSingleH, surroundH = LIFE_SCALE.doorSurroundH,
  surroundCol = PAL.teal, trimCol = PAL.cream, leafCol = PAL.coral, neonCol = PAL.cyan, cutaway = false,
}) {
  const frameT = 0.16;
  const surroundW = leafW + frameT * 2 + 0.08;
  const zDoor = hz + 0.06;
  // 2.40 m surround: jamb posts + head lintel + outer Deco trim cap
  solid.push(
    box(frameT, surroundH, 0.24, -(surroundW - frameT) * 0.5, surroundH * 0.5, zDoor, surroundCol),
    box(frameT, surroundH, 0.24, (surroundW - frameT) * 0.5, surroundH * 0.5, zDoor, surroundCol),
    box(surroundW + 0.08, surroundH - leafH, 0.28, 0, leafH + (surroundH - leafH) * 0.5, zDoor, surroundCol),
    box(surroundW + 0.14, 0.06, 0.30, 0, surroundH + 0.03, zDoor, trimCol),
    // Threshold sill plate
    box(leafW + 0.08, 0.025, 0.26, 0, 0.0125, zDoor, PAL.steel),
  );
  // 2.16 m glazed door leaf (solid lower kickpanel + left/right stiles + top rail + muntin + push bar)
  const stile = 0.11;
  const kickH = 0.84;
  const topRailH = 0.14;
  const openH = leafH - kickH - topRailH;
  const openY = kickH + openH * 0.5;
  solid.push(
    box(leafW, kickH, 0.06, 0, kickH * 0.5, zDoor, leafCol),
    box(leafW - 0.08, 0.18, 0.075, 0, 0.12, zDoor, PAL.chrome), // kickplate
    box(stile, openH, 0.06, -(leafW - stile) * 0.5, openY, zDoor, leafCol),
    box(stile, openH, 0.06, (leafW - stile) * 0.5, openY, zDoor, leafCol),
    box(leafW, topRailH, 0.06, 0, leafH - topRailH * 0.5, zDoor, leafCol),
    // Chrome interior/exterior push bar & vertical pull handle
    box(leafW - 0.26, 0.05, 0.14, 0, 1.02, zDoor, PAL.chrome),
    box(0.04, 0.32, 0.14, leafW * 0.36, 1.12, zDoor, PAL.gold),
  );
  if (!cutaway) {
    // Warm sunlit exterior glow pane behind the glazed leaf when enclosed in-game
    neon.push(box(leafW - stile * 2 - 0.02, openH - 0.02, 0.02, 0, openY, zDoor + 0.05, '#ffba7a'));
  }
  // Subtle interior neon perimeter accent along the 2.40 m surround
  neon.push(box(surroundW - 0.06, 0.045, 0.04, 0, surroundH - 0.06, hz - 0.06, neonCol));
  return {
    width: leafW,
    leafHeight: leafH,
    surroundWidth: surroundW,
    surroundHeight: surroundH,
    signMount: [0, LIFE_SCALE.signMountY, zDoor + 0.055],
  };
}

// Grand Art Deco double glazed doors (2.20 m leaves inside 2.40 m surround) for Hotel Mirabel.
function addMirabelDoubleDoors(solid, neon, { hz, cutaway = false }) {
  const leafW = 1.14;
  const gap = 0.04;
  const leafH = LIFE_SCALE.doorLeafDoubleH;
  const surroundH = LIFE_SCALE.doorSurroundH;
  const frameT = 0.20;
  const openingW = leafW * 2 + gap;
  const surroundW = openingW + frameT * 2;
  const zDoor = hz + 0.06;

  // Stepped Art Deco 2.40 m surround in warm cream & brushed brass
  solid.push(
    box(frameT, surroundH, 0.28, -(surroundW - frameT) * 0.5, surroundH * 0.5, zDoor, PAL.cream),
    box(frameT, surroundH, 0.28, (surroundW - frameT) * 0.5, surroundH * 0.5, zDoor, PAL.cream),
    box(surroundW + 0.16, surroundH - leafH, 0.32, 0, leafH + (surroundH - leafH) * 0.5, zDoor, PAL.cream),
    box(surroundW + 0.28, 0.07, 0.36, 0, surroundH + 0.035, zDoor, PAL.brass),
    // Brass fluted accent strips on the surround jambs
    box(0.05, surroundH - 0.16, 0.31, -(surroundW * 0.5 - frameT * 0.45), surroundH * 0.5, zDoor, PAL.brass),
    box(0.05, surroundH - 0.16, 0.31, (surroundW * 0.5 - frameT * 0.45), surroundH * 0.5, zDoor, PAL.brass),
    box(openingW + 0.12, 0.025, 0.30, 0, 0.0125, zDoor, PAL.brass),
  );

  // Two 2.20 m glazed brass-trimmed Deco door leaves
  const stile = 0.10;
  const kickH = 0.62;
  const topRailH = 0.14;
  const openH = leafH - kickH - topRailH;
  const openY = kickH + openH * 0.5;
  for (const s of [-1, 1]) {
    const cx = s * (leafW * 0.5 + gap * 0.5);
    solid.push(
      box(leafW, kickH, 0.06, cx, kickH * 0.5, zDoor, PAL.walnut),
      box(leafW - 0.08, 0.18, 0.075, cx, 0.12, zDoor, PAL.brass),
      box(stile, openH, 0.06, cx - (leafW - stile) * 0.5, openY, zDoor, PAL.walnut),
      box(stile, openH, 0.06, cx + (leafW - stile) * 0.5, openY, zDoor, PAL.walnut),
      box(leafW, topRailH, 0.06, cx, leafH - topRailH * 0.5, zDoor, PAL.walnut),
      // Art Deco brass diamond mullion in the upper glazing
      box(0.24, 0.24, 0.07, cx, openY + 0.12, zDoor, PAL.brass, 0, 0, PI * 0.25),
      // Twin Deco vertical brass pull handles at the centre meeting stile
      cyl(0.022, 0.022, 0.48, 6, s * 0.14, 1.10, zDoor - 0.06, PAL.gold),
      cyl(0.022, 0.022, 0.48, 6, s * 0.14, 1.10, zDoor + 0.06, PAL.gold),
    );
    if (!cutaway) {
      neon.push(box(leafW - stile * 2 - 0.02, openH - 0.02, 0.02, cx, openY, zDoor + 0.05, '#ffbf8a'));
    }
  }
  neon.push(box(surroundW - 0.08, 0.05, 0.04, 0, surroundH - 0.05, hz - 0.06, PAL.gold));
  return {
    width: openingW,
    leafWidth: leafW,
    leafCount: 2,
    leafHeight: leafH,
    surroundWidth: surroundW,
    surroundHeight: surroundH,
    signMount: [-0.59, LIFE_SCALE.signMountY, zDoor + 0.055],
  };
}

// Low-poly potted coastal palm (matches dress.js plant style, zero coplanar overlaps)
function addPottedPalm(solid, x, z, s = 1, potCol = PAL.teal, rimCol = PAL.gold) {
  solid.push(
    cyl(0.26 * s, 0.20 * s, 0.48 * s, 8, x, 0.24 * s, z, potCol),
    cyl(0.29 * s, 0.28 * s, 0.06 * s, 8, x, 0.50 * s, z, rimCol),
    cyl(0.04 * s, 0.055 * s, 1.10 * s, 6, x, 1.05 * s, z, PAL.wood),
  );
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + 0.25;
    solid.push(
      box(
        0.78 * s, 0.035, 0.18 * s,
        x + Math.cos(a) * 0.34 * s,
        1.54 * s - (i % 2) * 0.06 * s,
        z + Math.sin(a) * 0.34 * s,
        i % 2 ? PAL.leafA : PAL.leafB,
        0, -a, -0.42,
      ),
    );
  }
}

// ===========================================================================
// 1. REVERSIBLE OPEN / CLOSED SIGN (street door mount, flips around Y)
// ===========================================================================
export function openClosedSign(opts = {}) {
  const state = opts.state === 'closed' ? 'closed' : 'open';
  const mountY = opts.mountY ?? LIFE_SCALE.signMountY;
  const openAccent = opts.openAccent ?? PAL.cyan;
  const closedAccent = opts.closedAccent ?? PAL.amber;

  const plaqueW = 0.42;
  const plaqueH = 0.24;
  const plaqueD = 0.028;
  const frameW = plaqueW + 0.04;
  const frameH = plaqueH + 0.04;
  const faceZ = plaqueD * 0.5 + 0.006; // 6 mm proud of plaque body (zero z-fight)

  const solid = [];
  const neon = [];

  // Symmetric stepped Art Deco hanging plaque centred at (0, 0, 0) before lifting to mountY
  solid.push(
    // Inner enamel core
    box(plaqueW, plaqueH, plaqueD, 0, 0, 0, PAL.ink),
    // Outer stepped cream bezel rails (top, bottom, left, right — leaves faces completely clear)
    box(frameW, 0.024, plaqueD + 0.008, 0, (frameH - 0.024) * 0.5, 0, PAL.cream),
    box(frameW, 0.024, plaqueD + 0.008, 0, -(frameH - 0.024) * 0.5, 0, PAL.cream),
    box(0.024, plaqueH, plaqueD + 0.008, -(frameW - 0.024) * 0.5, 0, 0, PAL.cream),
    box(0.024, plaqueH, plaqueD + 0.008, (frameW - 0.024) * 0.5, 0, 0, PAL.cream),
    // Four brass Art Deco corner studs
    box(0.032, 0.032, plaqueD + 0.014, -(frameW * 0.5 - 0.01), (frameH * 0.5 - 0.01), 0, PAL.brass),
    box(0.032, 0.032, plaqueD + 0.014, (frameW * 0.5 - 0.01), (frameH * 0.5 - 0.01), 0, PAL.brass),
    box(0.032, 0.032, plaqueD + 0.014, -(frameW * 0.5 - 0.01), -(frameH * 0.5 - 0.01), 0, PAL.brass),
    box(0.032, 0.032, plaqueD + 0.014, (frameW * 0.5 - 0.01), -(frameH * 0.5 - 0.01), 0, PAL.brass),
    // Twin V-shaped hanging cords meeting at a brass top ring & mounting peg
    box(0.012, 0.165, 0.012, -0.072, frameH * 0.5 + 0.062, 0, PAL.brass, 0, 0, -0.76),
    box(0.012, 0.165, 0.012, 0.072, frameH * 0.5 + 0.062, 0, PAL.brass, 0, 0, 0.76),
    cyl(0.022, 0.022, 0.016, 8, 0, frameH * 0.5 + 0.125, 0, PAL.gold, PI * 0.5),
    cyl(0.014, 0.014, 0.036, 6, 0, frameH * 0.5 + 0.125, 0, PAL.chrome, PI * 0.5),
  );

  // Side-specific neon trim tubes:
  // +Z (OPEN side) glows vibrant coastal cyan + hot pink; -Z (CLOSED side) glows muted warm amber.
  const zNeon = plaqueD * 0.5 + 0.009;
  neon.push(
    // OPEN side (+Z)
    box(plaqueW - 0.03, 0.014, 0.010, 0, plaqueH * 0.5 - 0.008, zNeon, openAccent),
    box(plaqueW - 0.03, 0.014, 0.010, 0, -plaqueH * 0.5 + 0.008, zNeon, PAL.pink),
    // CLOSED side (-Z)
    box(plaqueW - 0.03, 0.014, 0.010, 0, plaqueH * 0.5 - 0.008, -zNeon, closedAccent),
    box(plaqueW - 0.03, 0.014, 0.010, 0, -plaqueH * 0.5 + 0.008, -zNeon, closedAccent),
  );

  const solidGeo = finalizeParts(solid);
  const neonGeo = finalizeParts(neon);
  if (state === 'closed') {
    solidGeo.rotateY(PI);
    neonGeo.rotateY(PI);
  }
  if (mountY) {
    solidGeo.translate(0, mountY, 0);
    neonGeo.translate(0, mountY, 0);
  }

  const glowCol = state === 'open' ? openAccent : closedAccent;
  return {
    solid: solidGeo,
    neon: neonGeo,
    colliders: [],
    glows: [[0, mountY, 0, glowCol, state === 'open' ? 0.85 : 0.62, 0.04]],
    anchors: {
      pivot: [0, mountY, 0],
      hook: [0, mountY + frameH * 0.5 + 0.125, 0],
    },
    panel: {
      kind: 'openClosed',
      state,
      width: plaqueW - 0.03,
      height: plaqueH - 0.03,
      cx: 0,
      cy: mountY,
      faceZ,
      openAccent,
      closedAccent,
    },
    meta: {
      kind: 'openClosedSign',
      state,
      mountY,
      flipYaw: state === 'open' ? 0 : PI,
    },
  };
}

export const openSign = (opts = {}) => openClosedSign({ ...opts, state: 'open' });
export const closedSign = (opts = {}) => openClosedSign({ ...opts, state: 'closed' });

// ===========================================================================
// 2. ROOM KIT 1 — SUNBURST BODEGA & FUEL (`sunburst`, 07:00–21:00)
//    Activity: Match a delivery slip to one of three produce crates.
//    Also displays Today & Tomorrow community bulletin board.
// ===========================================================================
export function sunburstRoom(opts = {}) {
  const cutaway = !!opts.cutaway;
  const hx = 4.5;
  const hz = 3.75;
  const h = LIFE_SCALE.floorPitch; // 3.40 m

  const solid = [];
  const neon = [];
  const glows = [];
  const pools = [];
  const hiPools = [];
  const boardEntries = [];

  // Floor & sunlit stucco/coral/teal shell
  addTiledFloor(solid, hx, hz, '#efe2cf', '#e1ccb3', 1.5);
  addRoomShell(solid, neon, {
    hx, hz, h,
    wallBack: '#1f646c',
    wallSide: '#f3e5d0',
    wallFront: '#f3e5d0',
    ceilCol: '#efe6da',
    trimCol: PAL.coral,
    doorW: 1.56,
    doorH: LIFE_SCALE.doorLeafSingleH,
    surroundH: LIFE_SCALE.doorSurroundH,
    cutaway,
  });
  const door = addShopDoor(solid, neon, {
    hz,
    surroundCol: PAL.teal,
    trimCol: PAL.cream,
    leafCol: PAL.coral,
    neonCol: PAL.amber,
    cutaway,
  });

  // Welcome mat inside the door (6 mm above floor, zero z-fight)
  solid.push(box(1.32, 0.018, 0.72, 0, 0.015, hz - 0.56, PAL.tealDk));

  // Teal dado rail along side walls
  for (const s of [-1, 1]) {
    solid.push(
      box(0.04, 0.96, hz * 2 - 0.20, s * (hx - 0.02), 0.48, 0, PAL.teal),
      box(0.06, 0.05, hz * 2 - 0.20, s * (hx - 0.03), 0.985, 0, PAL.cream),
    );
  }

  // --- Checkout Counter & Delivery Slip Station (back-left/centre, z = -1.75) ---
  const cntX = -0.55;
  const cntZ = -1.75;
  solid.push(
    box(3.80, 0.96, 0.76, cntX, 0.48, cntZ, PAL.coral),
    box(3.84, 0.12, 0.80, cntX, 0.06, cntZ, PAL.ink),
    box(3.96, 0.06, 0.94, cntX, 0.99, cntZ, PAL.cream), // counter top at y = 1.02 m
    box(3.82, 0.035, 0.03, cntX, 0.34, cntZ + 0.39, PAL.chrome),
    box(3.82, 0.035, 0.03, cntX, 0.68, cntZ + 0.39, PAL.chrome),
    // Retro register on the left of the counter
    box(0.46, 0.28, 0.38, cntX - 1.25, 1.16, cntZ - 0.04, PAL.slate),
    box(0.38, 0.08, 0.22, cntX - 1.25, 1.06, cntZ + 0.18, PAL.chrome),
    // Delivery slip clipboard right in front of the clerk's spot
    box(0.34, 0.02, 0.44, cntX + 0.35, 1.03, cntZ + 0.14, PAL.wood),
    box(0.26, 0.012, 0.34, cntX + 0.35, 1.046, cntZ + 0.14, PAL.ivory),
    box(0.12, 0.024, 0.05, cntX + 0.35, 1.055, cntZ - 0.03, PAL.chrome),
    // Coffee thermos & stacked cups on the right end
    cyl(0.11, 0.12, 0.34, 8, cntX + 1.38, 1.19, cntZ - 0.06, PAL.teal),
    cyl(0.05, 0.04, 0.10, 6, cntX + 1.12, 1.07, cntZ + 0.04, PAL.ivory),
    cyl(0.05, 0.04, 0.10, 6, cntX + 1.12, 1.17, cntZ + 0.04, PAL.ivory),
  );
  neon.push(
    box(0.34, 0.09, 0.03, cntX - 1.25, 1.33, cntZ + 0.12, PAL.lime),
    box(3.76, 0.04, 0.04, cntX, 0.92, cntZ + 0.41, PAL.amber),
  );

  // Back wall shelving behind the clerk + Sunburst neon emblem above
  solid.push(
    box(4.20, 0.90, 0.56, -0.75, 0.45, -hz + 0.30, PAL.plum),
    box(4.24, 0.05, 0.60, -0.75, 0.925, -hz + 0.30, PAL.amber),
  );
  for (let row = 0; row < 2; row++) {
    const sy = 1.44 + row * 0.54;
    solid.push(box(4.0, 0.045, 0.34, -0.75, sy, -hz + 0.20, PAL.cream));
    const cols = [PAL.coral, PAL.gold, PAL.teal, PAL.pink, PAL.lime, PAL.amber];
    for (let i = 0; i < 10; i++) {
      const ph = 0.22 + (i % 3) * 0.06;
      solid.push(box(0.20, ph, 0.18, -2.45 + i * 0.38, sy + 0.025 + ph * 0.5, -hz + 0.22, cols[(i + row * 3) % cols.length]));
    }
  }
  // Neon Sunburst rays + glowing bar over the clerk's back wall
  const sunX = -0.75;
  const sunY = 2.78;
  const sunZ = -hz + 0.06;
  neon.push(
    box(1.50, 0.06, 0.05, sunX, sunY - 0.16, sunZ, PAL.coral),
    cyl(0.32, 0.32, 0.05, 10, sunX, sunY + 0.04, sunZ, PAL.gold, PI * 0.5),
  );
  for (let i = -2; i <= 2; i++) {
    const ang = i * 0.36;
    neon.push(box(0.05, 0.30, 0.04, sunX + Math.sin(ang) * 0.52, sunY + 0.08 + Math.cos(ang) * 0.42, sunZ, PAL.amber, 0, 0, -ang));
  }
  glows.push([sunX, sunY + 0.10, sunZ + 0.12, PAL.amber, 3.2, 0.05]);

  // --- Cold Drinks Reach-In Cooler (back-right, x = 2.15..4.15, z = -3.40) ---
  solid.push(
    box(2.36, 2.38, 0.68, 3.05, 1.19, -hz + 0.36, PAL.cream),
    box(2.40, 0.24, 0.72, 3.05, 2.48, -hz + 0.36, PAL.teal),
  );
  for (let i = 0; i < 3; i++) {
    const dx = 2.27 + i * 0.78;
    solid.push(
      box(0.68, 1.88, 0.06, dx, 1.24, -hz + 0.72, PAL.glass),
      box(0.04, 0.46, 0.07, dx + 0.24, 1.24, -hz + 0.77, PAL.chrome),
    );
    neon.push(box(0.58, 0.05, 0.04, dx, 2.10, -hz + 0.75, PAL.aqua));
  }

  // --- HERO ACTIVITY: Three Produce Crates Display Stand (left wall, x = -3.65, z = -0.35..+2.05) ---
  const standX = -3.82;
  const standZ = 0.85;
  solid.push(
    // Sloped timber crate rack
    box(0.96, 0.72, 2.76, standX, 0.36, standZ, PAL.wood),
    box(0.08, 1.48, 2.76, standX - 0.44, 0.74, standZ, PAL.woodDk),
    // Striped coral & cream mini-canopy overhang above the produce stand
    box(1.12, 0.08, 2.86, standX + 0.08, 2.22, standZ, PAL.coral, 0, 0, -0.22),
    box(0.06, 0.42, 2.86, standX + 0.60, 1.98, standZ, PAL.cream),
    box(0.08, 1.38, 0.08, standX + 0.44, 1.36, standZ - 1.32, PAL.woodDk),
    box(0.08, 1.38, 0.08, standX + 0.44, 1.36, standZ + 1.32, PAL.woodDk),
  );
  // Three distinct numbered delivery crates sitting side-by-side on the rack
  const crateSpecs = [
    { id: 'citrus', z: standZ - 0.86, label: '1 · CITRUS', fruitA: '#ff9a2e', fruitB: '#ffe14a' },
    { id: 'mango', z: standZ, label: '2 · MANGO', fruitA: '#ff6a4d', fruitB: '#ffbe42' },
    { id: 'keylime', z: standZ + 0.86, label: '3 · KEY LIME', fruitA: '#6bd968', fruitB: '#2f9f6a' },
  ];
  const crateAnchors = [];
  for (const c of crateSpecs) {
    const cx = standX + 0.04;
    const cy = 0.82;
    // Open-top wooden crate (slatted sides + tilted presentation angle toward the aisle)
    solid.push(
      box(0.68, 0.24, 0.74, cx, cy, c.z, PAL.woodLt, 0, 0, -0.18),
      box(0.62, 0.14, 0.66, cx + 0.02, cy + 0.08, c.z, PAL.woodDk, 0, 0, -0.18),
    );
    // Low-poly produce cluster inside each crate
    for (let k = 0; k < 5; k++) {
      const fx = cx - 0.12 + (k % 2) * 0.22;
      const fz = c.z - 0.18 + Math.floor(k / 2) * 0.18;
      solid.push(box(0.16, 0.14, 0.16, fx, cy + 0.17, fz, k % 2 ? c.fruitB : c.fruitA, 0.15, k * 0.5, 0.12));
    }
    crateAnchors.push({ id: c.id, label: c.label, pos: [cx + 0.35, cy + 0.15, c.z] });
  }

  // Separate interactive produce topper prop (LC7 displays/swaps on the counter when the delivery slip matches!)
  const produceDisplayParts = [
    box(0.56, 0.18, 0.42, 0, 0.09, 0, PAL.woodLt),
    box(0.15, 0.14, 0.15, -0.14, 0.21, -0.06, '#ff9a2e', 0.1, 0.3),
    box(0.15, 0.14, 0.15, 0.02, 0.22, 0.06, '#ff6a4d', -0.1, 0.8),
    box(0.15, 0.14, 0.15, 0.16, 0.21, -0.04, '#6bd968', 0.15, 0.4),
    box(0.14, 0.13, 0.14, -0.04, 0.30, -0.02, '#ffe14a', 0.2, 0.6),
  ];

  // --- Right Wall: Today & Tomorrow Bulletin Board + Fuel/Auto Shelf + Potted Palm ---
  // Bulletin board frame (x = +hx - 0.05, z = 0.65)
  solid.push(
    box(0.06, 1.18, 1.56, hx - 0.05, 1.72, 0.65, PAL.teal),
    box(0.04, 1.04, 1.42, hx - 0.08, 1.72, 0.65, '#c89b6e'),
  );
  // Motor oil & road-snacks rack (x = +3.95, z = -1.20)
  solid.push(
    box(0.68, 1.58, 1.66, hx - 0.42, 0.79, -1.25, PAL.slate),
    box(0.72, 0.06, 1.72, hx - 0.42, 1.61, -1.25, PAL.gold),
  );
  for (let row = 0; row < 3; row++) {
    const oy = 0.34 + row * 0.46;
    for (let k = 0; k < 4; k++) {
      solid.push(box(0.24, 0.26, 0.24, hx - 0.46, oy, -1.82 + k * 0.38, k % 2 ? PAL.amber : PAL.coral));
    }
  }
  // Potted palm in the front-right sunlit corner
  addPottedPalm(solid, hx - 0.68, hz - 0.72, 0.92, PAL.terracotta, PAL.cream);

  // --- Overhead Fluorescent Light Bars (included in full rooms; omitted in cutaway so back signage stays unobstructed) ---
  for (const lz of [-1.45, 1.15]) {
    if (!cutaway) {
      solid.push(box(4.60, 0.08, 0.24, 0, h - 0.10, lz, PAL.cream));
      neon.push(box(4.36, 0.04, 0.16, 0, h - 0.15, lz, PAL.warmLamp));
      glows.push([0, h - 0.22, lz, PAL.warmLamp, 2.4, 0.04]);
    }
    pools.push(discPool(0, 0.015, lz, 2.2, '#ffdca8', 0.42));
    hiPools.push(conePool(0, h - 0.18, lz, 0.22, 1.4, 2.4, '#ffe6b8', 0.28));
  }
  pools.push(discPool(standX + 0.55, 0.015, standZ, 1.45, '#ffbe6b', 0.45));

  // --- Shared English Painted Boards (512x256 layout, rasterised at 448x224) ---
  boardEntries.push(
    // 1. Main Bodega header sign over the back counter
    {
      w: 2.80, h: 0.56, x: -0.75, y: 2.28, z: -hz + 0.04, ry: 0,
      rect: [2, 2, 508, 92],
      draw: (c, W, H) => {
        paintRect(c, W, H, '#1b1430', PAL.amber, 5);
        paintText(c, 'SUNBURST BODEGA & FUEL', W * 0.5, H * 0.40, H * 0.36, PAL.gold, { glow: 8, maxWidth: W * 0.90 });
        paintText(c, 'OPEN 07:00 - 21:00  ·  FRESH PRODUCE & GAS', W * 0.5, H * 0.76, H * 0.19, PAL.cream, { maxWidth: W * 0.90 });
      },
    },
    // 2. Crate menu strip above the three produce crates (facing +X into the aisle)
    {
      w: 2.50, h: 0.34, x: standX + 0.645, y: 1.98, z: standZ, ry: PI * 0.5,
      rect: [2, 98, 508, 60],
      draw: (c, W, H) => {
        paintRect(c, W, H, '#201936', PAL.coral, 4);
        paintText(c, '1 CITRUS   ·   2 MANGO   ·   3 KEY LIME', W * 0.5, H * 0.54, H * 0.44, PAL.ivory, { maxWidth: W * 0.92 });
      },
    },
    // 3. Today & Tomorrow Community Notice Board on the right wall (facing -X)
    {
      w: 1.36, h: 0.98, x: hx - 0.115, y: 1.72, z: 0.65, ry: -PI * 0.5,
      rect: [2, 162, 240, 92],
      draw: (c, W, H) => {
        paintRect(c, W, H, '#c89868', PAL.teal, 4);
        c.fillStyle = PAL.tealDk;
        c.fillRect(4, 4, W - 8, H * 0.24);
        paintText(c, 'NEIGHBOURHOOD BOARD', W * 0.5, H * 0.17, H * 0.15, PAL.gold, { maxWidth: W * 0.90 });
        paintPinnedCard(c, W * 0.05, H * 0.30, W * 0.42, H * 0.60, '#fff6e4', PAL.coral, 'TODAY', 'CHECK WITH', 'THE CLERK');
        paintPinnedCard(c, W * 0.53, H * 0.30, W * 0.42, H * 0.60, '#e6f8f5', PAL.teal, 'TOMORROW', 'SUNBURST', 'BULLETIN');
      },
    },
    // 4. Cold drinks header on the reach-in cooler
    {
      w: 2.24, h: 0.22, x: 3.05, y: 2.48, z: -hz + 0.74, ry: 0,
      rect: [248, 162, 262, 46],
      draw: (c, W, H) => {
        paintRect(c, W, H, '#125a64', PAL.cyan, 3);
        paintText(c, 'ICE COLD DRINKS', W * 0.5, H * 0.54, H * 0.56, PAL.ivory, { glow: 5, maxWidth: W * 0.90 });
      },
    },
  );

  return {
    key: 'sunburst',
    hx, hz, h,
    solid: indexParts(solid),
    neon: indexParts(neon),
    boards: { width: 512, height: 256, scale: 7 / 8, entries: boardEntries },
    props: {
      produceDisplay: {
        geometry: indexParts(produceDisplayParts),
        at: [cntX - 0.42, 1.02, cntZ + 0.04],
      },
    },
    glows,
    pools,
    hiPools,
    lights: [
      { x: 0, y: 3.0, z: -1.45, hex: '#ffe2b0', r: 6.5, k: 0.85 },
      { x: 0, y: 3.0, z: 1.15, hex: '#ffd8a8', r: 6.5, k: 0.75 },
      { x: -3.2, y: 2.0, z: 0.85, hex: '#ffc97a', r: 4.5, k: 0.55 },
      { x: 3.0, y: 2.2, z: -2.8, hex: '#9ff0ff', r: 4.0, k: 0.50 },
    ],
    amb: 0.56,
    ambCol: '#fff0dc',
    rim: '#4a2e2a',
    door,
    exit: [0, hz - 1.05],
    entry: [0, hz - 0.95],
    spawn: [0, hz - 2.10],
    me: [-0.25, -0.65],
    cast: { CLERK: [-0.55, -2.75, 0] },
    wide: [3.2, 2.4, 2.9, -0.8, 1.15, -1.2],
    blocks: [
      { x0: -2.55, x1: 1.45, z0: -hz, z1: -1.25 },       // checkout counter & clerk area
      { x0: 1.80, x1: hx, z0: -hz, z1: -2.95 },          // reach-in cooler
      { x0: -hx, x1: -3.25, z0: -0.60, z1: 2.30 },       // three produce crates stand
      { x0: 3.65, x1: hx, z0: -2.15, z1: -0.35 },        // motor oil rack
      { x0: 3.45, x1: hx, z0: 2.65, z1: hz },            // front-right palm
    ],
    seats: [],
    uses: [
      { x: -0.25, z: -0.78, r: 1.45, kind: 'sunburst_counter', hint: 'check the delivery slip' },
      { x: -2.70, z: 0.85, r: 1.45, kind: 'sunburst_crates', hint: 'inspect the produce crates' },
      { x: 3.65, z: 0.65, r: 1.35, kind: 'sunburst_board', hint: 'read the neighbourhood board' },
    ],
    anchors: {
      door: [0, 0, hz],
      signMount: door.signMount,
      clerk: [-0.55, 0, -2.75],
      slip: [cntX + 0.35, 1.04, cntZ + 0.14],
      crates: crateAnchors,
      noticeBoard: [hx - 0.12, 1.72, 0.65],
    },
    meta: { key: 'sunburst', cutaway, caps: LIFE_ROOM_CAPS.sunburst },
  };
}

// ===========================================================================
// 3. ROOM KIT 2 — SPIN CYCLE LAUNDRY (`spinwash`, 06:00–22:00)
//    Activity: Start a washer and pair two lost socks while it turns;
//    attendant pins the matching pair above the drum.
// ===========================================================================
export function spinwashRoom(opts = {}) {
  const cutaway = !!opts.cutaway;
  const hx = 4.5;
  const hz = 4.0;
  const h = LIFE_SCALE.floorPitch; // 3.40 m

  const solid = [];
  const neon = [];
  const glows = [];
  const pools = [];
  const hiPools = [];
  const boardEntries = [];

  // Mint & cream retro terrazzo linoleum floor + coastal teal shell
  addTiledFloor(solid, hx, hz, '#e4f4f0', '#c7e6e0', 1.5);
  addRoomShell(solid, neon, {
    hx, hz, h,
    wallBack: '#e7f4f2',
    wallSide: '#dff0ee',
    wallFront: '#e7f4f2',
    ceilCol: '#eff6f5',
    trimCol: PAL.teal,
    doorW: 1.56,
    doorH: LIFE_SCALE.doorLeafSingleH,
    surroundH: LIFE_SCALE.doorSurroundH,
    cutaway,
  });
  const door = addShopDoor(solid, neon, {
    hz,
    surroundCol: PAL.teal,
    trimCol: PAL.cream,
    leafCol: PAL.teal,
    neonCol: PAL.cyan,
    cutaway,
  });

  // Striped rubber welcome mat
  solid.push(box(1.30, 0.018, 0.72, 0, 0.015, hz - 0.58, PAL.coral));

  // Teal tile wainscot & coral race stripe around the room
  solid.push(
    box(hx * 2 - 0.12, 0.12, 0.04, 0, 2.52, -hz + 0.02, PAL.coral),
    box(0.04, 0.12, hz * 2 - 0.20, -hx + 0.02, 2.52, 0, PAL.coral),
    box(0.04, 0.12, hz * 2 - 0.20, hx - 0.02, 2.52, 0, PAL.coral),
  );

  // --- HERO ACTIVITY: Bank of 5 Front-Load Washing Machines along the back wall (z = -3.55) ---
  // Plinth base & continuous rear backsplash counter
  solid.push(
    box(5.70, 0.12, 0.86, 0, 0.06, -hz + 0.46, PAL.slate),
    box(5.70, 0.14, 0.18, 0, 1.26, -hz + 0.12, PAL.teal),
  );
  const washerXs = [-2.20, -1.10, 0.00, 1.10, 2.20];
  for (const [wi, wx] of washerXs.entries()) {
    const wz = -hz + 0.46;
    const isHero = wi === 2;
    // Cream enamel machine body, teal control header, soap tray & dial knobs
    solid.push(
      box(0.96, 1.06, 0.76, wx, 0.65, wz, PAL.cream),
      box(0.96, 0.18, 0.78, wx, 1.12, wz + 0.01, isHero ? PAL.coral : PAL.teal),
      box(0.24, 0.10, 0.04, wx - 0.30, 1.12, wz + 0.41, PAL.cream),
      cyl(0.045, 0.045, 0.04, 6, wx + 0.24, 1.12, wz + 0.41, PAL.gold, PI * 0.5),
      // Chrome circular porthole bezel + dark recessed tub cavity
      cyl(0.30, 0.30, 0.08, 12, wx, 0.58, wz + 0.38, PAL.chrome, PI * 0.5),
      cyl(0.24, 0.24, 0.04, 12, wx, 0.58, wz + 0.41, PAL.ink, PI * 0.5),
    );
    // Glowing cyan water-suds porthole on running / standby washers (hero drum sits separately for spinning!)
    if (!isHero) {
      neon.push(cyl(0.21, 0.21, 0.025, 10, wx, 0.58, wz + 0.43, wi % 2 ? PAL.cyan : PAL.aqua, PI * 0.5));
    } else {
      // Hero machine indicator LED & bright rim so the player spots the active washer immediately
      neon.push(
        box(0.18, 0.045, 0.03, wx, 1.12, wz + 0.41, PAL.lime),
        cyl(0.29, 0.29, 0.02, 12, wx, 0.58, wz + 0.425, PAL.cyan, PI * 0.5),
      );
    }
  }

  // Separate spinning drum + tumbling clothes mesh for the hero centre washer (pivot at [0, 0.58, -3.10])
  const spinDrumParts = [
    cyl(0.215, 0.215, 0.03, 12, 0, 0, 0, PAL.aqua, PI * 0.5),
    // 3 tumbling garment wedges inside the porthole that visibly rotate when drum.rotation.z spins
    box(0.14, 0.09, 0.035, 0.08, 0.07, 0.015, PAL.pink, 0, 0, 0.45),
    box(0.13, 0.08, 0.035, -0.09, 0.03, 0.015, PAL.gold, 0, 0, -0.65),
    box(0.12, 0.08, 0.035, 0.01, -0.09, 0.015, PAL.cream, 0, 0, 0.25),
    box(0.05, 0.05, 0.038, -0.04, -0.04, 0.018, PAL.coral),
  ];

  // --- Lost-Sock Cork Pinboard & Clothesline directly above the washer bank ---
  solid.push(
    // Cork pinboard + teal frame above the hero washer
    box(2.40, 0.86, 0.05, 0, 1.90, -hz + 0.05, PAL.teal),
    box(2.26, 0.72, 0.03, 0, 1.90, -hz + 0.08, '#d4a678'),
    // Clothesline wire & two brass wall hooks spanning the pinboard
    box(2.14, 0.016, 0.016, 0, 2.04, -hz + 0.13, PAL.steelDk),
    cyl(0.025, 0.025, 0.08, 6, -1.07, 2.04, -hz + 0.11, PAL.brass, PI * 0.5),
    cyl(0.025, 0.025, 0.08, 6, 1.07, 2.04, -hz + 0.11, PAL.brass, PI * 0.5),
  );
  // Three static unmatched single socks already pinned along the sides of the clothesline
  const singleSocks = [
    [-0.78, PAL.pink, PAL.cream],
    [-0.46, PAL.gold, PAL.teal],
    [0.74, PAL.coral, PAL.ivory],
  ];
  for (const [sx, sCol, stripe] of singleSocks) {
    solid.push(
      box(0.03, 0.07, 0.03, sx, 2.06, -hz + 0.13, PAL.woodLt), // clothespin
      box(0.09, 0.22, 0.03, sx, 1.90, -hz + 0.13, sCol),
      box(0.095, 0.04, 0.034, sx, 1.96, -hz + 0.13, stripe),
      box(0.13, 0.08, 0.03, sx + 0.03, 1.79, -hz + 0.13, sCol, 0, 0, -0.25),
    );
  }
  // Separate toggleable matching sock pair prop pinned right above the hero washer (LC7 toggles visible on match!)
  const pinnedSocksParts = [];
  for (const dx of [-0.085, 0.085]) {
    pinnedSocksParts.push(
      box(0.032, 0.075, 0.032, dx, 0.14, 0, PAL.woodLt), // clothespin
      box(0.095, 0.23, 0.032, dx, -0.02, 0, PAL.cyan),
      box(0.10, 0.045, 0.036, dx, 0.04, 0, PAL.pink),
      box(0.10, 0.045, 0.036, dx, -0.04, 0, PAL.gold),
      box(0.135, 0.08, 0.032, dx + 0.03, -0.13, 0, PAL.cyan, 0, 0, -0.25),
    );
  }

  // Neon soap bubbles glowing high on the back wall (echoing Spin Cycle's exterior blade sign!)
  for (const [bx, by, br, bc] of [[-2.65, 2.86, 0.24, PAL.cyan], [-2.12, 3.04, 0.16, PAL.pink], [2.15, 3.02, 0.18, PAL.cyan], [2.68, 2.84, 0.25, PAL.pink]]) {
    neon.push(cyl(br, br, 0.04, 10, bx, by, -hz + 0.06, bc, PI * 0.5));
  }
  glows.push([0, 2.88, -hz + 0.24, PAL.cyan, 3.2, 0.05]);

  // --- Left Wall: Twin Stacked Commercial Dryers + Detergent Vending + Rolling Towel Cart ---
  for (const dz of [-1.85, -0.55]) {
    const dx = -hx + 0.46;
    solid.push(
      box(0.84, 2.08, 1.08, dx, 1.04, dz, PAL.cream),
      box(0.86, 0.18, 1.10, dx, 2.02, dz, PAL.coral),
      box(0.86, 0.10, 1.10, dx, 1.04, dz, PAL.teal),
    );
    // Upper & lower dryer drums
    for (const dy of [0.56, 1.54]) {
      solid.push(
        cyl(0.28, 0.28, 0.06, 10, dx + 0.43, dy, dz, PAL.chrome, 0, PI * 0.5),
        cyl(0.22, 0.22, 0.04, 10, dx + 0.45, dy, dz, PAL.ink, 0, PI * 0.5),
      );
      neon.push(cyl(0.18, 0.18, 0.025, 10, dx + 0.47, dy, dz, PAL.amber, 0, PI * 0.5));
    }
  }
  // Detergent & quarter-change vending machine (left-front, z = 1.15)
  solid.push(
    box(0.62, 1.66, 0.94, -hx + 0.34, 0.83, 1.15, PAL.teal),
    box(0.65, 0.14, 0.98, -hx + 0.34, 1.72, 1.15, PAL.cream),
    box(0.06, 0.34, 0.62, -hx + 0.66, 0.42, 1.15, PAL.ink),
    box(0.06, 0.24, 0.18, -hx + 0.66, 1.16, 1.44, PAL.chrome),
  );
  // Rolling towel-day laundry cart (Monday runners tie-in!) at (-3.55, +2.45)
  const cartX = -3.62;
  const cartZ = 2.48;
  solid.push(
    box(0.76, 0.52, 0.58, cartX, 0.48, cartZ, PAL.steel),
    box(0.68, 0.46, 0.50, cartX, 0.52, cartZ, PAL.ivory),
    // Rolled pastel towels tucked in the basket
    cyl(0.10, 0.10, 0.44, 8, cartX - 0.16, 0.82, cartZ, PAL.pink, PI * 0.5),
    cyl(0.10, 0.10, 0.44, 8, cartX + 0.04, 0.84, cartZ, PAL.teal, PI * 0.5),
    cyl(0.10, 0.10, 0.44, 8, cartX + 0.22, 0.82, cartZ, PAL.gold, PI * 0.5),
  );
  for (const sx of [-0.30, 0.30]) for (const sz of [-0.22, 0.22]) {
    solid.push(cyl(0.05, 0.05, 0.04, 6, cartX + sx, 0.05, cartZ + sz, PAL.ink, 0, PI * 0.5));
    solid.push(box(0.04, 0.22, 0.04, cartX + sx, 0.16, cartZ + sz, PAL.steelDk));
  }

  // --- Right Wall: Attendant Folding Counter + Pastel Waiting Bench ---
  // Attendant desk & towel-folding counter (right-back, x = 3.20, z = -1.15)
  solid.push(
    box(0.84, 0.92, 2.25, 3.05, 0.46, -1.15, PAL.teal),
    box(0.96, 0.06, 2.38, 3.05, 0.95, -1.15, PAL.cream),
    // Folded towel stacks + lost-sock sorting basket on the counter
    box(0.36, 0.10, 0.44, 3.05, 1.03, -1.75, PAL.blush),
    box(0.34, 0.10, 0.42, 3.05, 1.13, -1.75, PAL.mint),
    box(0.32, 0.10, 0.40, 3.05, 1.23, -1.75, PAL.gold),
    box(0.46, 0.24, 0.46, 3.05, 1.10, -0.55, PAL.coral),
    cyl(0.06, 0.075, 0.055, 8, 2.78, 1.01, -1.15, PAL.gold), // counter bell
  );
  // Waiting bench & central folding island (right-front, z = 1.65)
  solid.push(
    box(0.62, 0.10, 1.92, hx - 0.52, 0.44, 1.65, PAL.coral),
    box(0.10, 0.44, 1.92, hx - 0.24, 0.68, 1.65, PAL.coralDk),
    box(0.08, 0.40, 0.08, hx - 0.74, 0.20, 0.82, PAL.chrome),
    box(0.08, 0.40, 0.08, hx - 0.74, 0.20, 2.48, PAL.chrome),
    box(0.08, 0.40, 0.08, hx - 0.30, 0.20, 0.82, PAL.chrome),
    box(0.08, 0.40, 0.08, hx - 0.30, 0.20, 2.48, PAL.chrome),
  );

  // --- Overhead Chrome Exhaust Duct + Daylight Fluorescent Fixtures ---
  solid.push(
    cyl(0.15, 0.15, 6.4, 8, -3.55, h - 0.26, -0.45, PAL.steel, PI * 0.5),
  );
  if (!cutaway) {
    solid.push(
      box(4.80, 0.08, 0.26, 0.20, h - 0.10, -1.35, PAL.cream),
      box(4.80, 0.08, 0.26, 0.20, h - 0.10, 1.45, PAL.cream),
    );
    neon.push(
      box(4.56, 0.04, 0.16, 0.20, h - 0.15, -1.35, '#e8fbff'),
      box(4.56, 0.04, 0.16, 0.20, h - 0.15, 1.45, '#e8fbff'),
    );
    glows.push([0.20, h - 0.22, -1.35, PAL.aqua, 2.4, 0.04]);
    glows.push([0.20, h - 0.22, 1.45, PAL.warmLamp, 2.2, 0.04]);
  }
  pools.push(
    discPool(0, 0.015, -2.55, 2.3, '#88f2ff', 0.45),
    discPool(0.20, 0.015, 1.15, 2.2, '#d8f6ff', 0.35),
    discPool(-3.3, 0.015, -1.2, 1.4, '#ffc880', 0.38),
  );
  hiPools.push(
    conePool(0.20, h - 0.18, -1.35, 0.24, 1.5, 2.4, '#c8f8ff', 0.26),
    conePool(0.20, h - 0.18, 1.45, 0.24, 1.5, 2.4, '#e6f8ff', 0.22),
  );

  // --- Shared English Painted Boards (1 single 512x256 CanvasTexture = 0.50 MiB) ---
  boardEntries.push(
    // 1. Spin Cycle header sign high on the back wall
    {
      w: 3.10, h: 0.54, x: 0, y: 2.94, z: -hz + 0.04, ry: 0,
      rect: [2, 2, 508, 86],
      draw: (c, W, H) => {
        paintRect(c, W, H, '#17233a', PAL.cyan, 5);
        paintText(c, 'SPIN CYCLE LAUNDRY', W * 0.5, H * 0.40, H * 0.38, PAL.cyan, { glow: 8, maxWidth: W * 0.90 });
        paintText(c, 'WASH · DRY · FOLD   ·   06:00 - 22:00', W * 0.5, H * 0.78, H * 0.19, PAL.ivory, { maxWidth: W * 0.90 });
      },
    },
    // 2. Lost Socks pinboard banner
    {
      w: 1.56, h: 0.22, x: 0, y: 2.22, z: -hz + 0.115, ry: 0,
      rect: [2, 92, 508, 56],
      draw: (c, W, H) => {
        paintRect(c, W, H, PAL.coral, PAL.ivory, 3);
        paintText(c, 'LOST & FOUND SOCKS', W * 0.5, H * 0.54, H * 0.54, PAL.ivory, { maxWidth: W * 0.90 });
      },
    },
    // 3. Detergent & Quarters vending panel (facing +X, clears chrome coin slot at z = 1.44)
    {
      w: 0.62, h: 0.60, x: -hx + 0.665, y: 1.24, z: 0.98, ry: PI * 0.5,
      rect: [2, 152, 150, 102],
      draw: (c, W, H) => {
        paintRect(c, W, H, '#1b2742', PAL.gold, 4);
        paintText(c, 'SUDS &', W * 0.5, H * 0.30, H * 0.22, PAL.cyan, { glow: 5, maxWidth: W * 0.88 });
        paintText(c, 'QUARTERS', W * 0.5, H * 0.56, H * 0.20, PAL.gold, { maxWidth: W * 0.88 });
        paintText(c, '25c · SOAP', W * 0.5, H * 0.82, H * 0.14, PAL.ivory, { maxWidth: W * 0.88 });
      },
    },
    // 4. Right wall Laundry Rules & Towel Day poster (facing -X)
    {
      w: 1.48, h: 0.92, x: hx - 0.04, y: 1.72, z: 1.65, ry: -PI * 0.5,
      rect: [158, 152, 352, 102],
      draw: (c, W, H) => {
        paintRect(c, W, H, '#fbf7f0', PAL.teal, 4);
        c.fillStyle = PAL.teal;
        c.fillRect(4, 4, W - 8, H * 0.26);
        paintText(c, 'HOUSE RULES', W * 0.5, H * 0.18, H * 0.16, PAL.ivory, { maxWidth: W * 0.90 });
        paintText(c, '1. CHECK POCKETS FOR SAND', W * 0.5, H * 0.44, H * 0.12, PAL.ink, { maxWidth: W * 0.92 });
        paintText(c, '2. MATCH LOST SOCKS AT BOARD', W * 0.5, H * 0.63, H * 0.12, PAL.ink, { maxWidth: W * 0.92 });
        paintText(c, '3. MON 06-08: RUNNERS TOWEL DAY', W * 0.5, H * 0.82, H * 0.12, PAL.coralDk, { maxWidth: W * 0.92 });
      },
    },
  );

  return {
    key: 'spinwash',
    hx, hz, h,
    solid: finalizeParts(solid),
    neon: finalizeParts(neon),
    boards: { width: 512, height: 256, entries: boardEntries },
    props: {
      spinDrum: {
        geometry: finalizeParts(spinDrumParts),
        at: [0, 0.58, -hz + 0.895],
      },
      pinnedSocks: {
        geometry: finalizeParts(pinnedSocksParts),
        at: [0, 1.92, -hz + 0.145],
      },
    },
    glows,
    pools,
    hiPools,
    lights: [
      { x: 0.2, y: 3.0, z: -1.35, hex: '#e8fbff', r: 6.5, k: 0.85 },
      { x: 0.2, y: 3.0, z: 1.45, hex: '#fff4dc', r: 6.5, k: 0.78 },
      { x: 0, y: 1.0, z: -3.0, hex: '#6af0ff', r: 4.5, k: 0.55 },
      { x: -3.4, y: 1.4, z: -1.2, hex: '#ffca7a', r: 4.0, k: 0.50 },
    ],
    amb: 0.58,
    ambCol: '#edf9f8',
    rim: '#26444e',
    door,
    exit: [0, hz - 1.05],
    entry: [0, hz - 0.95],
    spawn: [0, hz - 2.15],
    me: [0, -2.05],
    cast: { CLERK: [3.85, -1.15, -PI * 0.5] },
    wide: [3.4, 2.5, 3.1, -0.4, 1.15, -2.0],
    blocks: [
      { x0: -2.95, x1: 2.95, z0: -hz, z1: -3.05 },       // washer bank
      { x0: -hx, x1: -3.55, z0: -2.45, z1: 1.70 },       // dryers + soap vending
      { x0: -4.05, x1: -3.18, z0: 2.12, z1: 2.84 },      // towel cart
      { x0: 2.55, x1: hx, z0: -2.40, z1: 0.10 },         // attendant counter & area
      { x0: 3.60, x1: hx, z0: 0.62, z1: 2.68 },          // waiting bench
    ],
    seats: [
      { x: hx - 0.58, z: 1.25, y: 0.49, yaw: -PI * 0.5, kind: 'bench' },
      { x: hx - 0.58, z: 2.05, y: 0.49, yaw: -PI * 0.5, kind: 'bench' },
    ],
    uses: [
      { x: 0, z: -2.45, r: 1.45, kind: 'spinwash_washer', hint: 'start the washer & match socks' },
      { x: 2.05, z: -1.15, r: 1.35, kind: 'spinwash_counter', hint: 'talk to the laundry attendant' },
    ],
    anchors: {
      door: [0, 0, hz],
      signMount: door.signMount,
      clerk: [3.85, 0, -1.15],
      heroWasher: [0, 0.58, -hz + 0.895],
      sockBoard: [0, 1.92, -hz + 0.145],
    },
    meta: { key: 'spinwash', cutaway, caps: LIFE_ROOM_CAPS.spinwash },
  };
}

// ===========================================================================
// 4. ROOM KIT 3 — HOTEL MIRABEL LOBBY (`mirabel`, Solano Key · open all day)
//    Activity: Sort a postcard into the right cubby by its view;
//    night porter gives the next gathering's time and place.
// ===========================================================================
export function mirabelRoom(opts = {}) {
  const cutaway = !!opts.cutaway;
  const hx = 6.0;
  const hz = 4.5;
  const h = LIFE_SCALE.lobbyCeilH; // 4.20 m grand Art Deco lobby

  const solid = [];
  const neon = [];
  const glows = [];
  const pools = [];
  const hiPools = [];
  const boardEntries = [];

  // Marble terrazzo checkerboard floor + teal/gold Art Deco lobby runner rug
  addTiledFloor(solid, hx, hz, '#f6ede4', '#ead4dc', 1.5);
  addRoomShell(solid, neon, {
    hx, hz, h,
    wallBack: '#f4e3e8',
    wallSide: '#f8ece6',
    wallFront: '#f8ece6',
    ceilCol: '#efe5e8',
    trimCol: PAL.brass,
    doorW: 2.72,
    doorH: LIFE_SCALE.doorLeafDoubleH,
    surroundH: LIFE_SCALE.doorSurroundH,
    cutaway,
  });
  const door = addMirabelDoubleDoors(solid, neon, { hz, cutaway });

  // Plush teal & gold lobby carpet runner leading from double doors to reception (6 mm above floor)
  solid.push(
    box(2.50, 0.016, 4.90, 0, 0.014, 1.45, PAL.tealDk),
    box(2.22, 0.016, 4.62, 0, 0.022, 1.45, PAL.brass),
    box(2.04, 0.016, 4.44, 0, 0.030, 1.45, PAL.teal),
  );

  // Art Deco marble dado + brass chair rail along left & right walls
  for (const s of [-1, 1]) {
    solid.push(
      box(0.05, 1.05, hz * 2 - 0.24, s * (hx - 0.025), 0.525, 0, PAL.blush),
      box(0.08, 0.06, hz * 2 - 0.24, s * (hx - 0.04), 1.08, 0, PAL.brass),
    );
  }

  // --- Stepped Art Deco Fluted Pilasters & Vertical Neon Sconces on Back Wall ---
  for (const sx of [-1, 1]) {
    const px = sx * 3.15;
    solid.push(
      box(0.64, h - 0.16, 0.38, px, (h - 0.16) * 0.5, -hz + 0.19, PAL.cream),
      box(0.76, 0.34, 0.46, px, 0.17, -hz + 0.23, PAL.walnut),
      box(0.78, 0.24, 0.48, px, h - 0.26, -hz + 0.24, PAL.brass),
      // Brass Art Deco wall sconce housings
      box(0.16, 1.24, 0.12, px, 2.35, -hz + 0.44, PAL.brass),
    );
    neon.push(
      box(0.08, 1.08, 0.06, px, 2.35, -hz + 0.51, PAL.warmLamp),
      box(0.05, 2.55, 0.05, px + sx * 0.28, 2.15, -hz + 0.41, PAL.pink),
    );
    glows.push([px, 2.35, -hz + 0.62, PAL.warmLamp, 2.6, 0.04]);
  }

  // --- HERO ACTIVITY: Art Deco Reception Desk & Postcard Cubby Wall ---
  // Reception desk (centred at x = 0, z = -2.00, top at y = 1.04 m)
  const deskZ = -2.00;
  solid.push(
    box(4.40, 0.98, 0.86, 0, 0.49, deskZ, PAL.walnut),
    box(4.46, 0.14, 0.90, 0, 0.07, deskZ, PAL.brass),
    // Fluted pastel blush front fascia panels + brass ribs
    box(4.12, 0.68, 0.04, 0, 0.54, deskZ + 0.44, PAL.blushDk),
    box(4.56, 0.06, 1.04, 0, 1.01, deskZ, PAL.cream),
    // Stepped curved-feel end returns
    box(0.86, 0.98, 0.96, -2.02, 0.49, deskZ - 0.42, PAL.walnut),
    box(0.86, 0.98, 0.96, 2.02, 0.49, deskZ - 0.42, PAL.walnut),
    box(0.96, 0.06, 1.04, -2.02, 1.01, deskZ - 0.42, PAL.cream),
    box(0.96, 0.06, 1.04, 2.02, 1.01, deskZ - 0.42, PAL.cream),
    // Desk accessories: brass bell, leather guest register, brass banker's lamp, postcard sorting tray
    cyl(0.065, 0.08, 0.06, 8, -0.92, 1.07, deskZ + 0.16, PAL.gold),
    box(0.44, 0.04, 0.34, 0.00, 1.06, deskZ + 0.14, PAL.velvet),
    box(0.38, 0.02, 0.28, 0.00, 1.09, deskZ + 0.14, PAL.ivory),
    // Brass desk lamp on left end
    cyl(0.09, 0.11, 0.04, 8, -1.65, 1.06, deskZ - 0.06, PAL.brass),
    cyl(0.02, 0.02, 0.34, 6, -1.65, 1.24, deskZ - 0.06, PAL.brass),
    box(0.26, 0.10, 0.16, -1.65, 1.42, deskZ - 0.04, PAL.teal),
    // Postcard sorting tray on right side of desk
    box(0.54, 0.06, 0.36, 1.15, 1.07, deskZ + 0.12, PAL.brass),
    box(0.18, 0.018, 0.12, 1.04, 1.11, deskZ + 0.12, PAL.ivory, 0, 0.15),
    box(0.18, 0.018, 0.12, 1.24, 1.11, deskZ + 0.14, PAL.blush, 0, -0.22),
  );
  for (let i = -3; i <= 3; i++) {
    solid.push(box(0.04, 0.66, 0.04, i * 0.58, 0.54, deskZ + 0.47, PAL.brass));
  }
  neon.push(
    box(0.20, 0.03, 0.10, -1.65, 1.36, deskZ - 0.04, PAL.warmLamp),
    box(4.24, 0.04, 0.04, 0, 0.94, deskZ + 0.48, PAL.gold),
  );

  // --- Postcard & Room-Key Cubby Wall behind the desk (z = -hz + 0.24, x = -2.2..+2.2) ---
  const cubZ = -hz + 0.24;
  solid.push(
    box(4.48, 1.62, 0.36, 0, 1.84, cubZ, PAL.walnut),
    box(4.62, 0.10, 0.42, 0, 2.70, cubZ, PAL.brass),
    box(4.56, 0.96, 0.48, 0, 0.48, cubZ + 0.06, PAL.plum),
    box(4.62, 0.05, 0.52, 0, 0.985, cubZ + 0.06, PAL.cream),
  );
  // 4 columns × 3 rows of brass cubby dividers (12 cubbies, middle row holds the 4 featured coastal views!)
  for (let col = 0; col <= 4; col++) {
    const cx = -2.08 + col * 1.04;
    solid.push(box(0.055, 1.50, 0.38, cx, 1.84, cubZ + 0.03, PAL.brass));
  }
  for (let row = 0; row <= 3; row++) {
    const ry = 1.09 + row * 0.50;
    solid.push(box(4.24, 0.05, 0.38, 0, ry, cubZ + 0.03, PAL.brass));
  }
  // Small stacked mail / room keys inside the top & bottom rows for lived-in lobby richness
  for (let col = 0; col < 4; col++) {
    const cx = -1.56 + col * 1.04;
    // Bottom row: key fobs / folded letters
    solid.push(
      box(0.24, 0.05, 0.16, cx - 0.18, 1.15, cubZ + 0.12, PAL.ivory),
      box(0.10, 0.18, 0.03, cx + 0.22, 1.24, cubZ + 0.14, col % 2 ? PAL.teal : PAL.coral),
    );
    // Top row: brass pigeonhole tags
    solid.push(box(0.32, 0.10, 0.03, cx, 2.34, cubZ + 0.16, PAL.gold));
  }
  const cubbyAnchors = [
    { id: 'coral_beach', label: 'CORAL BEACH', pos: [-1.56, 1.84, cubZ + 0.20] },
    { id: 'solano_key', label: 'SOLANO KEY', pos: [-0.52, 1.84, cubZ + 0.20] },
    { id: 'driftwood_pier', label: 'DRIFTWOOD PIER', pos: [0.52, 1.84, cubZ + 0.20] },
    { id: 'sawgrass_key', label: 'SAWGRASS KEY', pos: [1.56, 1.84, cubZ + 0.20] },
  ];

  // Separate interactive sorted-postcard prop (LC7 places/shows it inside the matched cubby!)
  const sortedCardParts = [
    box(0.46, 0.30, 0.028, 0, 0, 0, PAL.gold),
    box(0.40, 0.24, 0.032, 0, 0, 0.004, PAL.ivory),
    box(0.34, 0.10, 0.034, 0, 0.04, 0.006, PAL.cyan),
    box(0.34, 0.08, 0.034, 0, -0.05, 0.006, PAL.coral),
  ];

  // Grand Art Deco Sunburst Fan Crest & brass nameplate backing above the cubby wall
  const crestY = 3.58;
  const crestZ = -hz + 0.08;
  solid.push(
    box(3.24, 0.54, 0.14, 0, 3.04, -hz + 0.09, PAL.brass),
    cyl(0.36, 0.36, 0.08, 12, 0, crestY, crestZ, PAL.brass, PI * 0.5),
  );
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.28;
    neon.push(box(0.055, 0.48, 0.05, Math.sin(a) * 0.64, crestY + Math.cos(a) * 0.30 - 0.08, crestZ + 0.04, i % 2 ? PAL.gold : PAL.pink, 0, 0, -a));
  }

  // --- Left Bay: Velvet 80s Lobby Lounge Sofa + Brass Coffee Table + Twin Palms ---
  const sofaX = -4.92;
  const sofaZ = 0.55;
  solid.push(
    box(0.92, 0.42, 2.50, sofaX, 0.21, sofaZ, PAL.velvet),
    box(0.76, 0.12, 2.16, sofaX + 0.06, 0.46, sofaZ, PAL.velvetLt),
    box(0.24, 0.74, 2.50, sofaX - 0.34, 0.58, sofaZ, PAL.velvet),
    box(0.92, 0.58, 0.22, sofaX, 0.29, sofaZ - 1.14, PAL.velvet),
    box(0.92, 0.58, 0.22, sofaX, 0.29, sofaZ + 1.14, PAL.velvet),
    // Brass Deco coffee table in front of sofa
    box(0.76, 0.05, 1.46, -3.55, 0.50, sofaZ, PAL.cream),
    box(0.80, 0.03, 1.50, -3.55, 0.47, sofaZ, PAL.brass),
    cyl(0.035, 0.035, 0.46, 6, -3.82, 0.23, sofaZ - 0.58, PAL.brass),
    cyl(0.035, 0.035, 0.46, 6, -3.28, 0.23, sofaZ - 0.58, PAL.brass),
    cyl(0.035, 0.035, 0.46, 6, -3.82, 0.23, sofaZ + 0.58, PAL.brass),
    cyl(0.035, 0.035, 0.46, 6, -3.28, 0.23, sofaZ + 0.58, PAL.brass),
    // Miniature fanned postcard stand on the coffee table
    box(0.26, 0.20, 0.16, -3.55, 0.62, sofaZ, PAL.brass),
    box(0.16, 0.16, 0.02, -3.55, 0.64, sofaZ + 0.09, PAL.aqua),
  );
  addPottedPalm(solid, -5.18, -3.55, 1.05, PAL.teal, PAL.gold);
  addPottedPalm(solid, -5.18, 3.65, 1.05, PAL.teal, PAL.gold);
  addPottedPalm(solid, 5.18, -3.55, 1.05, PAL.teal, PAL.gold);

  // --- Right Bay: Art Deco Elevator Portal (2.16 m leaves / 2.40 m surround) + Luggage Trolley + Notice Easel ---
  const elZ = -0.35;
  solid.push(
    // 2.40 m marble & brass elevator surround
    box(0.18, LIFE_SCALE.doorSurroundH, 2.34, hx - 0.09, LIFE_SCALE.doorSurroundH * 0.5, elZ, PAL.cream),
    box(0.22, 0.12, 2.44, hx - 0.11, LIFE_SCALE.doorSurroundH + 0.04, elZ, PAL.brass),
    // Two 2.16 m brushed-brass elevator doors with Deco chevron bars
    box(0.08, LIFE_SCALE.doorLeafSingleH, 0.94, hx - 0.16, LIFE_SCALE.doorLeafSingleH * 0.5, elZ - 0.49, PAL.brass),
    box(0.08, LIFE_SCALE.doorLeafSingleH, 0.94, hx - 0.16, LIFE_SCALE.doorLeafSingleH * 0.5, elZ + 0.49, PAL.brass),
    // Half-moon Deco brass floor indicator dial above elevator
    cyl(0.36, 0.36, 0.06, 10, hx - 0.07, 2.74, elZ, PAL.brass, 0, PI * 0.5),
  );
  neon.push(box(0.04, 0.24, 0.06, hx - 0.11, 2.78, elZ, PAL.gold, 0.35));

  // Brass Bellhop Luggage Trolley (right-front, x = 4.65, z = 2.65)
  const trX = 4.68;
  const trZ = 2.68;
  solid.push(
    box(0.84, 0.10, 1.24, trX, 0.18, trZ, PAL.velvet),
    box(0.88, 0.05, 1.28, trX, 0.13, trZ, PAL.brass),
    // Arched brass tubular side posts + top dome bar
    cyl(0.028, 0.028, 1.62, 6, trX, 0.99, trZ - 0.54, PAL.gold),
    cyl(0.028, 0.028, 1.62, 6, trX, 0.99, trZ + 0.54, PAL.gold),
    box(0.06, 0.06, 1.14, trX, 1.80, trZ, PAL.gold),
    // Stacked 80s hard-shell suitcases on the trolley
    box(0.62, 0.34, 0.78, trX, 0.40, trZ - 0.08, PAL.teal),
    box(0.50, 0.26, 0.62, trX, 0.70, trZ + 0.04, PAL.coral, 0, 0.14),
    box(0.34, 0.20, 0.42, trX, 0.93, trZ - 0.04, PAL.gold, 0, -0.20),
  );

  // Today & Tomorrow Brass Notice Easel (right-centre, x = 3.15, z = 1.85, angled toward the entrance!)
  const eaX = 3.18;
  const eaZ = 1.85;
  const eaRy = -0.52;
  const cs = Math.cos(eaRy);
  const sn = Math.sin(eaRy);
  const eAt = (lx, lz) => [eaX + lx * cs + lz * sn, eaZ - lx * sn + lz * cs];
  for (const [lx, lz, rx] of [[-0.36, 0.14, -0.14], [0.36, 0.14, -0.14], [0, -0.32, 0.22]]) {
    const [px, pz] = eAt(lx, lz);
    solid.push(box(0.045, 1.68, 0.045, px, 0.84, pz, PAL.brass, rx, eaRy));
  }
  const [ebX, ebZ] = eAt(0, 0.08);
  solid.push(box(0.98, 1.18, 0.06, ebX, 1.38, ebZ, PAL.walnut, 0, eaRy));

  // --- Tiered Art Deco Sunburst Chandelier (centred over lobby runner at z = 1.15, well above 1.80 m courier!) ---
  const chZ = 1.15;
  solid.push(
    cyl(0.03, 0.03, 0.48, 6, 0, h - 0.24, chZ, PAL.brass),
    cyl(0.84, 0.76, 0.10, 14, 0, h - 0.48, chZ, PAL.brass),
    cyl(0.52, 0.44, 0.10, 12, 0, h - 0.68, chZ, PAL.brass),
    cyl(0.24, 0.16, 0.12, 10, 0, h - 0.84, chZ, PAL.gold),
  );
  neon.push(
    cyl(0.80, 0.80, 0.05, 14, 0, h - 0.54, chZ, PAL.warmLamp),
    cyl(0.48, 0.48, 0.05, 12, 0, h - 0.74, chZ, PAL.pink),
  );
  glows.push([0, h - 0.64, chZ, PAL.warmLamp, 3.6, 0.05]);
  glows.push([0, 3.55, -hz + 0.35, PAL.pink, 3.0, 0.05]);

  pools.push(
    discPool(0, 0.038, chZ, 2.8, '#ffe0a8', 0.48),
    discPool(0, 0.015, -1.15, 2.2, '#ffd0dc', 0.40),
    discPool(-3.8, 0.015, 0.55, 1.8, '#ffc8d8', 0.36),
    discPool(3.3, 0.015, 1.75, 1.6, '#ffe2b0', 0.34),
  );
  hiPools.push(
    conePool(0, h - 0.76, chZ, 0.36, 2.2, 2.9, '#ffe8ba', 0.30),
  );

  // --- Shared English Painted Boards (1 single 512x512 CanvasTexture = 1.00 MiB) ---
  const [efX, efZ] = eAt(0, 0.125);
  boardEntries.push(
    // 1. Hotel Mirabel Deco nameplate over the cubby wall
    {
      w: 3.10, h: 0.44, x: 0, y: 3.04, z: -hz + 0.175, ry: 0,
      rect: [2, 2, 508, 76],
      draw: (c, W, H) => {
        paintRect(c, W, H, PAL.walnut, PAL.gold, 5);
        paintText(c, 'HOTEL MIRABEL', W * 0.5, H * 0.42, H * 0.46, PAL.gold, { glow: 8, maxWidth: W * 0.90 });
        paintText(c, 'SOLANO KEY  ·  LOBBY & CONCIERGE', W * 0.5, H * 0.80, H * 0.21, PAL.cream, { maxWidth: W * 0.90 });
      },
    },
    // 2. Four scenic coastal postcard view headers inside the middle cubby row
    {
      w: 4.10, h: 0.42, x: 0, y: 1.84, z: cubZ + 0.20, ry: 0,
      rect: [2, 82, 508, 68],
      draw: (c, W, H) => {
        c.fillStyle = '#251730';
        c.fillRect(0, 0, W, H);
        const views = [
          ['CORAL BEACH', '#ff8aa8', '#18f0ff', '#ffd166'],
          ['SOLANO KEY', '#6840b8', '#ff5fa8', '#ffd166'],
          ['DRIFTWOOD PIER', '#1f70a8', '#ff9a4a', '#ffe89a'],
          ['SAWGRASS KEY', '#2a7c5f', '#7ae868', '#ffd166'],
        ];
        const cw = W / 4;
        views.forEach(([title, skyA, skyB, sunCol], i) => {
          const ox = i * cw + 6;
          const bw = cw - 12;
          const bh = H - 10;
          const gr = c.createLinearGradient(0, 5, 0, 5 + bh * 0.62);
          gr.addColorStop(0, skyA);
          gr.addColorStop(1, skyB);
          c.fillStyle = gr;
          c.fillRect(ox, 5, bw, bh);
          c.fillStyle = sunCol;
          c.beginPath();
          c.arc(ox + bw * 0.5, 5 + bh * 0.44, bh * 0.20, 0, PI * 2);
          c.fill();
          c.fillStyle = '#1b1430';
          c.fillRect(ox, 5 + bh * 0.60, bw, bh * 0.40);
          c.strokeStyle = PAL.gold;
          c.lineWidth = 2;
          c.strokeRect(ox, 5, bw, bh);
          paintText(c, title, ox + bw * 0.5, 5 + bh * 0.81, bh * 0.21, PAL.ivory, { maxWidth: bw * 0.90 });
        });
      },
    },
    // 3. Today & Tomorrow Lobby Concierge Notice Easel (angled toward the entrance)
    {
      w: 0.88, h: 1.06, x: efX, y: 1.38, z: efZ, ry: eaRy,
      rect: [2, 156, 250, 352],
      draw: (c, W, H) => {
        paintRect(c, W, H, '#1f1530', PAL.gold, 6);
        paintText(c, 'HOTEL MIRABEL', W * 0.5, H * 0.11, H * 0.075, PAL.gold, { maxWidth: W * 0.86 });
        paintText(c, 'CONCIERGE SCHEDULE', W * 0.5, H * 0.19, H * 0.048, PAL.blush, { maxWidth: W * 0.86 });
        c.fillStyle = PAL.brass;
        c.fillRect(W * 0.12, H * 0.24, W * 0.76, 3);
        paintPinnedCard(c, W * 0.08, H * 0.29, W * 0.84, H * 0.28, '#fbf4e8', PAL.teal, 'TODAY', 'ASK THE NIGHT PORTER', 'AT THE FRONT DESK');
        paintPinnedCard(c, W * 0.08, H * 0.63, W * 0.84, H * 0.28, '#f8eaf0', PAL.pink, 'TOMORROW', 'POSTCARD SWAP', 'SOLANO STEPS / LOBBY');
      },
    },
    // 4. Framed Art Deco Solano Travel Poster on the left wall (facing +X)
    {
      w: 1.32, h: 1.72, x: -hx + 0.04, y: 2.22, z: 0.55, ry: PI * 0.5,
      rect: [258, 156, 252, 352],
      draw: (c, W, H) => {
        const gr = c.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, '#2a164c');
        gr.addColorStop(0.55, '#ff6a8a');
        gr.addColorStop(1, '#ffd166');
        c.fillStyle = gr;
        c.fillRect(0, 0, W, H);
        c.fillStyle = '#fff0b8';
        c.beginPath();
        c.arc(W * 0.5, H * 0.54, W * 0.30, 0, PI * 2);
        c.fill();
        c.fillStyle = '#1b1430';
        c.fillRect(0, H * 0.62, W, H * 0.38);
        c.fillStyle = PAL.teal;
        c.fillRect(W * 0.16, H * 0.68, W * 0.68, 5);
        c.strokeStyle = PAL.gold;
        c.lineWidth = 8;
        c.strokeRect(4, 4, W - 8, H - 8);
        paintText(c, 'SOLANO KEY', W * 0.5, H * 0.14, H * 0.088, PAL.ivory, { glow: 6, maxWidth: W * 0.86 });
        paintText(c, 'MIRABEL BY THE BAY', W * 0.5, H * 0.84, H * 0.062, PAL.gold, { maxWidth: W * 0.86 });
      },
    },
  );

  return {
    key: 'mirabel',
    hx, hz, h,
    solid: finalizeParts(solid),
    neon: finalizeParts(neon),
    boards: { width: 512, height: 512, entries: boardEntries },
    props: {
      sortedCard: {
        geometry: finalizeParts(sortedCardParts),
        at: [-0.52, 1.84, cubZ + 0.24],
      },
    },
    glows,
    pools,
    hiPools,
    lights: [
      { x: 0, y: 3.4, z: 0.55, hex: '#ffe4b4', r: 8.5, k: 0.90 },
      { x: 0, y: 3.0, z: -2.5, hex: '#ffd6e2', r: 7.5, k: 0.80 },
      { x: -3.2, y: 2.4, z: -3.8, hex: '#ffca88', r: 5.5, k: 0.62 },
      { x: 3.2, y: 2.4, z: -3.8, hex: '#ffca88', r: 5.5, k: 0.62 },
    ],
    amb: 0.52,
    ambCol: '#fae8ee',
    rim: '#4a2b3e',
    door,
    exit: [0, hz - 1.10],
    entry: [0, hz - 1.00],
    spawn: [0, hz - 2.30],
    me: [0, -0.85],
    cast: { CLERK: [0, -3.15, 0] },
    wide: [4.2, 2.9, 3.6, -0.4, 1.35, -2.0],
    blocks: [
      { x0: -2.55, x1: 2.55, z0: -hz, z1: -1.42 },       // reception desk & cubby area
      { x0: -hx, x1: -4.35, z0: -0.85, z1: 1.95 },       // velvet sofa
      { x0: -4.05, x1: -3.05, z0: -0.30, z1: 1.40 },     // coffee table
      { x0: -hx, x1: -4.60, z0: -hz, z1: -3.05 },        // back-left palm
      { x0: -hx, x1: -4.60, z0: 3.10, z1: hz },          // front-left palm
      { x0: 4.60, x1: hx, z0: -hz, z1: -3.05 },          // back-right palm
      { x0: 4.10, x1: 5.25, z0: 1.95, z1: 3.40 },        // bellhop luggage trolley
      { x0: 2.65, x1: 3.70, z0: 1.35, z1: 2.35 },        // notice easel
    ],
    seats: [
      { x: -4.78, z: -0.10, y: 0.52, yaw: PI * 0.5, kind: 'sofa' },
      { x: -4.78, z: 1.15, y: 0.52, yaw: PI * 0.5, kind: 'sofa' },
    ],
    uses: [
      { x: 0, z: -1.05, r: 1.55, kind: 'mirabel_desk', hint: 'sort a postcard & ask the porter' },
      { x: 2.45, z: 2.25, r: 1.45, kind: 'mirabel_board', hint: 'read the concierge schedule' },
    ],
    anchors: {
      door: [0, 0, hz],
      signMount: door.signMount,
      clerk: [0, 0, -3.15],
      cubbies: cubbyAnchors,
      noticeEasel: [eaX, 1.38, eaZ],
    },
    meta: { key: 'mirabel', cutaway, caps: LIFE_ROOM_CAPS.mirabel },
  };
}

// ===========================================================================
// 5. PROCEDURAL ENGLISH CANVAS ATLAS HELPERS (zero external assets)
// ===========================================================================
function paintRect(c, W, H, bg, border, lineW = 4) {
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = border;
  c.lineWidth = lineW;
  c.strokeRect(lineW * 0.5, lineW * 0.5, W - lineW, H - lineW);
}

function paintText(c, text, x, y, px, col, { align = 'center', glow = 0, maxWidth = 0 } = {}) {
  c.save();
  let size = Math.max(8, Math.round(px));
  const setFont = (s) => { c.font = `800 ${s}px "Trebuchet MS", "Segoe UI", sans-serif`; };
  setFont(size);
  if (maxWidth > 0) {
    const measured = c.measureText(text).width;
    if (measured > maxWidth) {
      size = Math.max(7, Math.floor((size * maxWidth) / measured));
      setFont(size);
    }
  }
  c.textAlign = align;
  c.textBaseline = 'middle';
  if (glow) {
    c.shadowColor = col;
    c.shadowBlur = glow;
  }
  c.fillStyle = col;
  c.fillText(text, x, y);
  c.restore();
}

function paintPinnedCard(c, x, y, w, h, bg, accent, head, line1, line2) {
  c.fillStyle = bg;
  c.fillRect(x, y, w, h);
  c.fillStyle = accent;
  c.fillRect(x, y, w, h * 0.30);
  c.strokeStyle = 'rgba(29,22,48,0.22)';
  c.lineWidth = 2;
  c.strokeRect(x, y, w, h);
  paintText(c, head, x + w * 0.5, y + h * 0.16, h * 0.20, PAL.ivory, { maxWidth: w * 0.88 });
  paintText(c, line1, x + w * 0.5, y + h * 0.53, h * 0.16, PAL.ink, { maxWidth: w * 0.90 });
  paintText(c, line2, x + w * 0.5, y + h * 0.78, h * 0.15, PAL.slate, { maxWidth: w * 0.90 });
}

function emissiveCanvasMaterial(canvas, cacheKey, { unlit = false } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (unlit) {
    const material = new THREE.MeshBasicMaterial({ map: texture, fog: false });
    return { material, texture };
  }
  const material = new THREE.MeshLambertMaterial({ map: texture });
  material.customProgramCacheKey = () => cacheKey;
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = nightU;
    sh.fragmentShader =
      'uniform float uNight;\n' +
      sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * (0.42 + 0.62 * uNight);',
      );
  };
  return { material, texture };
}

/**
 * Paint ONE shared procedural CanvasTexture atlas for a room kit's `boards` spec
 * (`{ width, height, scale?, entries }`) and return ONE single-sided Mesh (1 draw call).
 * Pass `{ unlit: true }` in game/interiors.js (unlit baked rooms); omit in Model Lab
 * so boards stay balanced by day and glow legibly at night.
 */
export function lifeBoardsMesh(boardSpec, opts = {}) {
  if (!boardSpec || !boardSpec.entries || !boardSpec.entries.length) return null;
  const W = boardSpec.width || 512;
  const H = boardSpec.height || 256;
  const scale = boardSpec.scale ?? 1;
  const cv = document.createElement('canvas');
  cv.width = W * scale;
  cv.height = H * scale;
  const ctx = cv.getContext('2d');
  // Draw and map UVs in the authored layout so the signs keep their proportions.
  ctx.scale(cv.width / W, cv.height / H);
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(0, 0, W, H);

  const count = boardSpec.entries.length;
  const cols = 2;
  const rows = Math.max(1, Math.ceil(count / cols));
  const cellW = Math.floor(W / cols);
  const cellH = Math.floor(H / rows);
  const pad = 2;
  const quads = [];

  boardSpec.entries.forEach((entry, i) => {
    let ox, oy, cw, ch;
    if (entry.rect) {
      [ox, oy, cw, ch] = entry.rect;
    } else {
      const col = i % cols;
      const row = Math.floor(i / cols);
      ox = col * cellW + pad;
      oy = row * cellH + pad;
      cw = cellW - pad * 2;
      ch = cellH - pad * 2;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, oy, cw, ch);
    ctx.clip();
    ctx.translate(ox, oy);
    entry.draw(ctx, cw, ch);
    ctx.restore();

    const u0 = ox / W;
    const u1 = (ox + cw) / W;
    const v1 = 1 - oy / H;
    const v0 = 1 - (oy + ch) / H;

    const q = new THREE.PlaneGeometry(entry.w, entry.h).toNonIndexed();
    const uv = q.attributes.uv;
    for (let k = 0; k < uv.count; k++) {
      uv.setXY(k, u0 + uv.getX(k) * (u1 - u0), v0 + uv.getY(k) * (v1 - v0));
    }
    if (entry.rx) q.rotateX(entry.rx);
    if (entry.ry) q.rotateY(entry.ry);
    q.translate(entry.x, entry.y, entry.z);
    quads.push(q);
  });

  const geometry = merge(quads);
  const { material, texture } = emissiveCanvasMaterial(cv, 'life-room-boards', opts);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.lifeBoard = true;
  return {
    mesh,
    geometry,
    material,
    texture,
    textureBytes: cv.width * cv.height * 4,
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}

/**
 * Paint ONE compact 512×128 CanvasTexture (0.25 MiB) holding both English OPEN and
 * CLOSED faces, returning ONE batched Mesh for any list of `openClosedSign()` placements:
 * `placements`: array of `{ panel, x?, y?, z?, yaw? }` (or raw `panel` objects).
 */
export function openClosedTextMesh(placements, opts = {}) {
  if (!placements || !placements.length) return null;
  const W = 512;
  const H = 128;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');

  // Left half (u: 0..0.5): OPEN face — vibrant coastal teal-indigo & neon cyan/pink
  {
    const cw = W * 0.5;
    const gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#123e4d');
    gr.addColorStop(1, '#181838');
    c.fillStyle = gr;
    c.fillRect(0, 0, cw, H);
    c.strokeStyle = PAL.cyan;
    c.lineWidth = 4;
    c.strokeRect(6, 6, cw - 12, H - 12);
    c.strokeStyle = PAL.pink;
    c.lineWidth = 2;
    c.strokeRect(12, 12, cw - 24, H - 24);
    paintText(c, 'OPEN', cw * 0.5, H * 0.44, 52, PAL.ivory, { glow: 10 });
    paintText(c, 'COME ON IN', cw * 0.5, H * 0.80, 16, PAL.gold);
  }
  // Right half (u: 0.5..1.0): CLOSED face — deep twilight indigo & warm amber/coral
  {
    const ox = W * 0.5;
    const cw = W * 0.5;
    const gr = c.createLinearGradient(ox, 0, ox, H);
    gr.addColorStop(0, '#2a183c');
    gr.addColorStop(1, '#161028');
    c.fillStyle = gr;
    c.fillRect(ox, 0, cw, H);
    c.strokeStyle = PAL.amber;
    c.lineWidth = 4;
    c.strokeRect(ox + 6, 6, cw - 12, H - 12);
    c.strokeStyle = PAL.coral;
    c.lineWidth = 2;
    c.strokeRect(ox + 12, 12, cw - 24, H - 24);
    paintText(c, 'CLOSED', ox + cw * 0.5, H * 0.44, 44, PAL.amber, { glow: 8 });
    paintText(c, 'SEE YOU SOON', ox + cw * 0.5, H * 0.80, 15, PAL.blush);
  }

  const quads = [];
  const makeFace = (p, isClosedCell, isBack, x, y, z, yaw) => {
    const q = new THREE.PlaneGeometry(p.width, p.height).toNonIndexed();
    const u0 = isClosedCell ? 0.504 : 0.004;
    const u1 = isClosedCell ? 0.996 : 0.496;
    const uv = q.attributes.uv;
    for (let k = 0; k < uv.count; k++) {
      uv.setXY(k, u0 + uv.getX(k) * (u1 - u0), 0.02 + uv.getY(k) * 0.96);
    }
    if (isBack) q.rotateY(PI);
    q.translate(p.cx || 0, p.cy || 0, isBack ? -p.faceZ : p.faceZ);
    if (yaw) q.rotateY(yaw);
    if (x || y || z) q.translate(x, y, z);
    return q;
  };

  for (const item of placements) {
    const wrapped = item && typeof item === 'object' && 'panel' in item;
    const p = wrapped ? item.panel : item;
    const x = wrapped ? (item.x ?? 0) : 0;
    const y = wrapped ? (item.y ?? 0) : 0;
    const z = wrapped ? (item.z ?? 0) : 0;
    const yaw = wrapped ? (item.yaw ?? 0) : 0;
    const flipped = p.state === 'closed';
    // Front (+Z) shows OPEN when open, CLOSED when closed; back (-Z) shows the opposite face
    quads.push(
      makeFace(p, flipped, false, x, y, z, yaw),
      makeFace(p, !flipped, true, x, y, z, yaw),
    );
  }

  const geometry = merge(quads);
  const { material, texture } = emissiveCanvasMaterial(cv, 'life-open-closed-sign', opts);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.lifeSignFace = true;
  return {
    mesh,
    geometry,
    material,
    texture,
    textureBytes: W * H * 4,
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
