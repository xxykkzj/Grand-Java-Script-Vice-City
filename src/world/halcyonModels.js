/**
 * Halcyon Landing Models — Procedural Buildings, Corner Lights, Quays & Cheek Walls (T-037 / HC2)
 *
 * Implements D-007 §5 slice 2 against HC1's frozen plan (`src/world/halcyon.js`).
 * Pure Three.js + house helpers (`box`, `cyl`, `shaped`, `merge`) with vertex colours,
 * zero external assets/textures, and zero pure `#ffffff` on solid geometry.
 *
 * Conventions:
 * - World coordinates in metres (+X east, +Z south, y = 0 ground/promenade, y = -4 wall base).
 * - Building builders accept an HC1 lot record (or lot id string) and default to world placement
 *   (`{ world: true }`); pass `{ world: false }` for origin-centred local geometry (Model Lab).
 * - West bank (`district: 'key'`) solid geometry carries float attribute `aWin` (`0` plain,
 *   `1` punched, `2` curtain, `3` ribbon) matching `keyCity.js`; east bank (`district: 'old'`)
 *   solid geometry uses `position` + `normal` + `color` only, matching `city.js`.
 * - Emissive geometry (`neon`) never carries `aWin` and merges straight into parent neon batches.
 * - Glow tuples are 6-tuples `[x, y, z, hex, size, base]` compatible with `createGlow` & `neonPools`.
 * - Lamp pools are `{ x, z, r, a, rgb }` records compatible with `keyLampMap` & `createLampMap`.
 *
 * Export table (exact triangle counts — solid + neon):
 *   Export              | Footprint / Size (W × H × D m) | Solid tris | Neon tris | Budget
 *   --------------------|--------------------------------|------------|-----------|--------
 *   halcyonTicket       | 22.0 × 47.7 × 24.0 (roof 45)   | 744        | 324       | bank ≤ 4,500
 *   halcyonHotel        | 22.0 × 35.6 × 20.0 (roof 32)   | 780        | 552       | bank ≤ 4,500
 *   halcyonCoffee       | 22.0 ×  5.6 ×  5.0 (roof  4)   | 396        |  72       | bank ≤ 4,500
 *   halcyonGuesthouse   | 20.0 × 29.8 × 20.0 (roof 27)   | 984        | 492       | bank ≤ 4,500
 *   halcyonFlats        | 24.0 × 25.8 × 24.0 (roof 24)   | 1,620      | 300       | bank ≤ 4,500
 *   halcyonIce          | 24.0 ×  5.6 ×  5.0 (roof  4)   | 396        |  72       | bank ≤ 4,500
 *   halcyonCornerLight  |  0.6 ×  4.4 ×  0.6             |  84        |  24       | per-lamp
 *   buildHalcyonQuay    | 64.0 ×  9.3 × 68.0 per bank    | 1,512/1,524|  96/96    | bank ≤ 2,500
 *   buildHalcyonBank    | Full bank (quay + 3 lots)      | 3,432/4,524| 1,044/960 | total ≤ 15,000
 */

import * as THREE from 'three';
import { box, cyl, merge, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';
import { HALCYON } from './halcyon.js';
import { spanY } from './causewaySpan.js';

export const HALCYON_BUDGET = Object.freeze({
  bankBuildingsTris: 4500,
  bankQuayTris: 2500,
  totalTris: 15000,
  maxGeometryBytes: 2 * 1024 * 1024,
  maxSilhouetteBoxesPerBank: 6,
});

// House palette — no pure #ffffff on solid meshes; warm creams & coastal pastels match both towns.
const P = {
  // Shared quay / seawall / cheek palette (matches edges.js & bridgeModels.js)
  wall: '#e9d8c4',
  wallWet: '#6e665e',
  coping: '#27c9bf',
  rail: '#fbf7f0',
  girder: '#dfd6c9',
  pierDark: '#cfc2b0',
  plinthStone: '#b9aea2',
  paveKey: '#d2bfcb',
  paveKeyHi: '#e8dae3',
  paveOld: '#dcd0c2',
  paveOldHi: '#ede3d6',
  kerbStone: '#efe6ee',
  ink: '#1f1933',
  pole: '#3b3350',
  doorLeaf: '#2b2440',
  steel: '#aeb6c4',
  steelDark: '#474c60',
  brass: '#ffd166',

  // Solano Key (west) cool CBD & coastal deco
  keyStone: '#d6dce6',
  keyStoneDk: '#b4bccb',
  keyCream: '#f4eef7',
  keyGlass: '#26536e',
  keyGlassHi: '#397696',
  keyGlassDk: '#183447',
  keyMint: '#a5e6cf',
  keyTeal: '#27c9bf',
  keyTealDk: '#199891',
  keyRose: '#f2e3ea',
  keyRoseDk: '#dec6d4',
  keyPink: '#ff5fa8',
  keyNeonCyan: '#18f0ff',
  keyNeonPink: '#ff3dc4',
  keyNeonIce: '#96f6ff',

  // Old Town (east) warm stucco & coral deco
  oldCream: '#f4e8d8',
  oldCreamDk: '#e3d2bc',
  oldPeach: '#f6e2cf',
  oldCoral: '#f0786c',
  oldCoralDk: '#cf5d52',
  oldCoralLt: '#f8afa5',
  oldPink: '#ff7fa8',
  oldGlass: '#244b63',
  oldGlassDk: '#1a3649',
  oldTerra: '#c96a4e',
  oldAwningTeal: '#24b8b0',
  oldAwningCoral: '#ee6f63',
  oldNeonCoral: '#ff6e78',
  oldNeonPink: '#ff55a8',
  oldNeonAmber: '#ffcf70',
  oldNeonWarm: '#ffe29a',
  lampWarm: '#ffcf8a',
  lampLens: '#fff0c2',
};

const LOT_BY_ID = new Map(HALCYON.lots.map((l) => [l.id, l]));
const BANK_BY_ID = new Map(HALCYON.banks.map((b) => [b.id, b]));
const BANK_FOR_LOT = new Map(HALCYON.banks.flatMap((b) => b.lots.map((l) => [l.id, b])));

// ---------------------------------------------------------------------------
// Internal geometry & attribute utilities
// ---------------------------------------------------------------------------

function emptyGeometry(withAWin = false) {
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    g.setAttribute(name, new THREE.Float32BufferAttribute([], 3));
  }
  if (withAWin) g.setAttribute('aWin', new THREE.Float32BufferAttribute([], 1));
  return g;
}

function attachWin(g, k = 0) {
  const n = g.attributes.position.count;
  g.setAttribute('aWin', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1));
  return g;
}

function makeSolidPush(list, useWin) {
  const push = (...geoms) => {
    for (const g of geoms) {
      if (useWin) attachWin(g, 0);
      list.push(g);
    }
  };
  push.win = (g, win) => {
    if (useWin) attachWin(g, win);
    list.push(g);
  };
  return push;
}

function translateBounds(b, dx, dy, dz) {
  return {
    x0: b.x0 + dx, x1: b.x1 + dx,
    y0: b.y0 + dy, y1: b.y1 + dy,
    z0: b.z0 + dz, z1: b.z1 + dz,
  };
}

function geometryBounds(solid, neon) {
  const box3 = new THREE.Box3();
  for (const g of [solid, neon]) {
    if (!g || !g.attributes.position.count) continue;
    g.computeBoundingBox();
    box3.union(g.boundingBox);
  }
  if (box3.isEmpty()) return { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0 };
  return {
    x0: box3.min.x, x1: box3.max.x,
    y0: box3.min.y, y1: box3.max.y,
    z0: box3.min.z, z1: box3.max.z,
  };
}

function resolveLot(lotOrId) {
  if (typeof lotOrId === 'string') {
    const found = LOT_BY_ID.get(lotOrId);
    if (!found) throw new Error(`Unknown Halcyon lot id: ${lotOrId}`);
    return found;
  }
  if (!lotOrId || typeof lotOrId !== 'object' || !LOT_BY_ID.has(lotOrId.id)) {
    throw new Error(`Invalid Halcyon lot record: ${lotOrId?.id}`);
  }
  return lotOrId;
}

function resolveBank(bankOrId) {
  if (typeof bankOrId === 'string') {
    const found = BANK_BY_ID.get(bankOrId);
    if (!found) throw new Error(`Unknown Halcyon bank id: ${bankOrId}`);
    return found;
  }
  if (!bankOrId || typeof bankOrId !== 'object' || !BANK_BY_ID.has(bankOrId.id)) {
    throw new Error(`Invalid Halcyon bank record: ${bankOrId?.id}`);
  }
  return bankOrId;
}

// Recessed 2.18–2.20 m glazed double or single door inside a 2.40 m surround (I-005).
// frontDir: +1 for +Z street face, -1 for -Z street face.
function addRecessedDoor(addS, N, {
  cx, wallZ, frontDir, width = 2.0, leafH = 2.20, surroundH = 2.40,
  frameCol = P.rail, leafCol = P.doorLeaf, glassCol = P.keyGlassHi,
  recess = 0.28, doubleDoor = true, transomGlow = P.oldNeonWarm,
}) {
  const f = frontDir;
  const zFrame = wallZ;
  const zDoor = wallZ - f * recess;
  const frameW = width + 0.36;
  const pilW = 0.18;

  // 2.40 m surround jambs + header + threshold sill
  addS(box(pilW, surroundH, recess + 0.14, cx - width / 2 - pilW / 2, surroundH / 2, zFrame - f * (recess / 2), frameCol));
  addS(box(pilW, surroundH, recess + 0.14, cx + width / 2 + pilW / 2, surroundH / 2, zFrame - f * (recess / 2), frameCol));
  addS(box(frameW, surroundH - leafH, recess + 0.16, cx, leafH + (surroundH - leafH) / 2, zFrame - f * (recess / 2), frameCol));
  addS(box(frameW, 0.08, recess + 0.36, cx, 0.04, zFrame + f * 0.08, P.plinthStone));

  // Recessed door leaf (2.16–2.20 m tall) + glazed vision panel + central stile
  addS(box(width, leafH, 0.08, cx, leafH / 2, zDoor, leafCol));
  addS(box(width - 0.28, leafH - 0.56, 0.04, cx, leafH / 2 + 0.16, zDoor + f * 0.05, glassCol));
  if (doubleDoor) {
    addS(box(0.08, leafH, 0.10, cx, leafH / 2, zDoor + f * 0.02, frameCol));
  }
  // Subtle warm transom strip inside the surround
  if (transomGlow) {
    N.push(box(width - 0.12, 0.07, 0.06, cx, leafH + 0.04, zFrame - f * 0.05, transomGlow));
  }
}

// Pack a lot result, translating local coordinates into world coordinates when world !== false.
function packLot(lot, { solidParts, neonParts, glows, pools, anchors, silColor, useWin, world }) {
  const solid = solidParts.length ? merge(solidParts) : emptyGeometry(useWin);
  const neon = neonParts.length ? merge(neonParts) : emptyGeometry(false);
  const dx = world ? lot.cx : 0;
  const dz = world ? lot.cz : 0;
  if (dx || dz) {
    solid.translate(dx, 0, dz);
    neon.translate(dx, 0, dz);
  }
  const shiftPt = ([x, y, z]) => [x + dx, y, z + dz];
  const outGlows = glows.map(([x, y, z, hex, size, base = 0]) => [x + dx, y, z + dz, hex, size, base]);
  const outPools = pools.map((p) => ({ ...p, x: p.x + dx, z: p.z + dz }));
  const outDoors = (anchors.doors || []).map((d) => ({
    ...d, x: d.x + dx, z: d.z + dz, outX: d.outX + dx, outZ: d.outZ + dz,
  }));
  const outLights = (anchors.lightPoints || []).map((lp) => ({ ...lp, x: lp.x + dx, z: lp.z + dz }));
  const roof = {
    x: anchors.roof.x + dx,
    y: lot.roofY,
    z: anchors.roof.z + dz,
    x0: anchors.roof.x0 + dx,
    x1: anchors.roof.x1 + dx,
    z0: anchors.roof.z0 + dz,
    z1: anchors.roof.z1 + dz,
  };
  const outAnchors = { ...anchors, doors: outDoors, lightPoints: outLights, roof };
  if (anchors.clock) outAnchors.clock = { ...anchors.clock, at: shiftPt(anchors.clock.at) };
  if (anchors.terrace) outAnchors.terrace = { ...anchors.terrace, ...translateBounds(anchors.terrace, dx, 0, dz) };
  if (anchors.stairTower) outAnchors.stairTower = { ...anchors.stairTower, at: shiftPt(anchors.stairTower.at) };
  if (anchors.hatches) outAnchors.hatches = anchors.hatches.map((h) => ({ ...h, x: h.x + dx, z: h.z + dz, outX: h.outX + dx, outZ: h.outZ + dz }));
  if (anchors.awnings) outAnchors.awnings = anchors.awnings.map((a) => ({ ...a, x: a.x + dx, z: a.z + dz }));

  const bank = BANK_FOR_LOT.get(lot.id);
  const bounds = geometryBounds(solid, neon);
  return {
    id: lot.id,
    bankId: bank.id,
    district: bank.district,
    solid,
    neon,
    glows: outGlows,
    pools: outPools,
    anchors: outAnchors,
    bounds,
    roofY: lot.roofY,
    maxY: lot.maxY,
    silhouette: [lot.x0, lot.x1, lot.z0, lot.z1, lot.roofY, silColor],
  };
}

// ---------------------------------------------------------------------------
// 1. West Gate — Ticket Hall & Office Tower (`ticket`, 22 × 24 m, roof 45, max 48)
//    Offices over a double-height glass ticket hall, a glowing cyan clock facing the gate (-X).
// ---------------------------------------------------------------------------
export function halcyonTicket(lotOrId = 'ticket', opts = {}) {
  const lot = resolveLot(lotOrId);
  const world = opts.world ?? true;
  const useWin = opts.aWin ?? true;
  const S = [], N = [], glows = [], pools = [];
  const addS = makeSolidPush(S, useWin);

  const w = lot.w, d = lot.d, hw = w / 2, hd = d / 2; // 11, 12
  const roofY = lot.roofY; // 45
  const podiumH = 7.6;
  const shaftW = w - 1.6, shaftD = d - 2.4; // 20.4 × 21.6 (insets leave room for clock & canopy)
  const podW = w - 1.0, podD = d - 2.0;     // 21.0 × 22.0
  const podZ = -0.3;                         // front face at z = +10.7 (1.3 m inside hd = 12 for canopy)
  const frontWallZ = podZ + podD / 2;        // +10.7

  // Ground plinth & double-height glazed ticket hall (y = 0..7.6)
  addS(box(podW + 0.4, 0.45, podD + 0.4, 0, 0.225, podZ, P.keyStoneDk));
  addS(box(podW - 0.3, podiumH - 0.45, podD - 0.3, 0, 0.45 + (podiumH - 0.45) / 2, podZ, P.keyGlassDk));
  // Outer stone piers framing 4 storefront bays on front (+Z) and 4 bays on west (-X)
  for (const x of [-podW / 2 + 0.45, -4.8, 4.8, podW / 2 - 0.45]) {
    addS(box(0.85, podiumH, 0.72, x, podiumH / 2, frontWallZ - 0.1, P.keyStone));
  }
  for (const z of [-podD / 2 + 0.45, -3.6, 3.6, podD / 2 - 0.45]) {
    addS(box(0.72, podiumH, 0.85, -podW / 2 + 0.1, podiumH / 2, podZ + z, P.keyStone));
    addS(box(0.72, podiumH, 0.85, podW / 2 - 0.1, podiumH / 2, podZ + z, P.keyStone));
  }
  // Glazed ticket-hall display panels on +Z (left & right of central entry) and -X (facing gate)
  for (const x of [-7.5, 7.5]) {
    addS(box(4.4, 5.4, 0.12, x, 3.45, frontWallZ - 0.08, P.keyGlassHi));
    N.push(box(4.0, 0.16, 0.08, x, 5.85, frontWallZ + 0.02, P.keyNeonIce));
  }
  for (const z of [-7.1, 0, 7.1]) {
    addS(box(0.12, 5.4, 6.0, -podW / 2 - 0.02, 3.45, podZ + z, P.keyGlassHi));
    N.push(box(0.08, 0.14, 5.4, -podW / 2 - 0.08, 5.85, podZ + z, P.keyNeonCyan));
  }
  // Mezzanine spandrel & teal podium cornice
  addS(box(podW + 0.5, 0.65, podD + 0.5, 0, podiumH - 0.15, podZ, P.keyStone));
  addS(box(podW + 0.65, 0.24, podD + 0.65, 0, podiumH + 0.25, podZ, P.keyTeal));
  N.push(
    box(podW + 0.68, 0.11, 0.11, 0, podiumH + 0.40, podZ + podD / 2 + 0.30, P.keyNeonCyan),
    box(0.11, 0.11, podD + 0.68, -podW / 2 - 0.30, podiumH + 0.40, podZ, P.keyNeonCyan),
  );

  // Recessed ticket hall central entrance (2.20 m double glass doors in 2.40 m surround) + canopy
  addRecessedDoor(addS, N, {
    cx: 0, wallZ: frontWallZ, frontDir: 1, width: 2.6, leafH: 2.20, surroundH: 2.40,
    frameCol: P.keyCream, leafCol: P.doorLeaf, glassCol: P.keyGlassHi, recess: 0.45,
    transomGlow: P.keyNeonIce,
  });
  // Cantilevered glass-hall entry canopy (underside 3.10 m >= 2.6 m, front edge z = 11.90 < hd = 12.0)
  addS(
    box(8.8, 0.28, 1.35, 0, 3.24, frontWallZ + 0.52, P.keyTeal),
    box(9.0, 0.14, 1.45, 0, 3.44, frontWallZ + 0.52, P.keyCream),
  );
  N.push(box(8.9, 0.09, 0.09, 0, 3.16, frontWallZ + 1.21, P.keyNeonCyan));

  // Upper office tower shaft (y = 7.6..44.4) with aWin = 3 (cool ribbon windows in Solano Key shader)
  const shaftH = roofY - 0.6 - podiumH; // 36.8 m
  const shaftZ = -0.5;
  addS.win(box(shaftW, shaftH, shaftD, 0, podiumH + shaftH / 2, shaftZ, P.keyStone), 3);
  // Corner fluted Art Deco piers & 3-floor horizontal spandrel bands (stays inside lot)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    addS(box(1.15, shaftH + 0.6, 1.15, sx * (shaftW / 2 - 0.25), podiumH + (shaftH + 0.6) / 2, shaftZ + sz * (shaftD / 2 - 0.25), P.keyCream));
  }
  for (let y = 17.8; y < roofY - 2; y += 10.2) {
    addS(box(shaftW + 0.45, 0.52, shaftD + 0.45, 0, y, shaftZ, P.keyStoneDk));
  }
  // Subtle physical blue-glass curtain strips on west & south faces so Model Lab reads office ribbons too
  for (let y = 11.0; y < roofY - 2; y += 6.8) {
    addS(box(shaftW - 2.6, 1.4, 0.08, 0, y, shaftZ + shaftD / 2 + 0.04, P.keyGlass));
    if (Math.abs(y - 19.0) > 3.6) {
      addS(box(0.08, 1.4, shaftD - 2.6, -shaftW / 2 - 0.04, y, shaftZ, P.keyGlass));
    }
  }

  // Signature glowing cyan clock facing the Solano west gate (-X face, y = 19.0 m, above 12 m gate)
  const clockX = -shaftW / 2 - 0.24; // -10.44 (strictly inside -11.0)
  const clockY = 19.0, clockZ = shaftZ;
  addS(
    cyl(2.35, 2.35, 0.28, 12, clockX, clockY, clockZ, P.ink, 0, PI / 2),
    cyl(2.04, 2.04, 0.14, 12, clockX - 0.12, clockY, clockZ, '#122436', 0, PI / 2),
  );
  // Octagonal cyan neon rim + 4 cardinal ticks + hands (8:20 sunset time) + hub
  const rRim = 2.18, segs = 8;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * PI * 2;
    const cy = clockY + Math.cos(a) * rRim, cz = clockZ + Math.sin(a) * rRim;
    N.push(box(0.12, 0.14, 1.76, clockX - 0.20, cy, cz, P.keyNeonCyan, a));
  }
  for (const [dy, dz, hy, hz] of [
    [1.68, 0, 0.36, 0.12], [-1.68, 0, 0.36, 0.12], [0, 1.68, 0.12, 0.36], [0, -1.68, 0.12, 0.36],
  ]) {
    N.push(box(0.10, hy, hz, clockX - 0.22, clockY + dy, clockZ + dz, P.keyNeonIce));
  }
  // Hour hand (~8:20) and minute hand
  N.push(
    box(0.10, 1.15, 0.16, clockX - 0.24, clockY - 0.36, clockZ - 0.38, P.keyNeonCyan, 0.72),
    box(0.10, 1.62, 0.11, clockX - 0.26, clockY - 0.42, clockZ + 0.56, P.keyNeonIce, -0.94),
    box(0.14, 0.26, 0.26, clockX - 0.27, clockY, clockZ, P.keyNeonCyan),
  );

  // Flat landing roof slab at y = 45.0 + parapet & north-offset mechanical crown (<= 48.0)
  addS(box(shaftW + 0.5, 0.6, shaftD + 0.5, 0, roofY - 0.3, shaftZ, P.keyStoneDk));
  const parH = 0.85;
  addS(
    box(shaftW + 0.5, parH, 0.42, 0, roofY + parH / 2, shaftZ + shaftD / 2 + 0.04, P.keyCream),
    box(shaftW + 0.5, parH, 0.42, 0, roofY + parH / 2, shaftZ - shaftD / 2 - 0.04, P.keyCream),
    box(0.42, parH, shaftD - 0.35, -shaftW / 2 - 0.04, roofY + parH / 2, shaftZ, P.keyCream),
    box(0.42, parH, shaftD - 0.35, shaftW / 2 + 0.04, roofY + parH / 2, shaftZ, P.keyCream),
  );
  // Roofline cyan neon crown + north-edge lift penthouse (y = 45..47.7 <= 48, leaving central landing clear)
  N.push(
    box(shaftW + 0.54, 0.14, 0.14, 0, roofY + parH + 0.08, shaftZ + shaftD / 2 + 0.20, P.keyNeonCyan),
    box(0.14, 0.14, shaftD + 0.54, -shaftW / 2 - 0.20, roofY + parH + 0.08, shaftZ, P.keyNeonCyan),
    box(0.14, 0.14, shaftD + 0.54, shaftW / 2 + 0.20, roofY + parH + 0.08, shaftZ, P.keyNeonCyan),
  );
  addS(
    box(7.2, 2.5, 3.8, 0, roofY + 1.25, shaftZ - shaftD / 2 + 2.3, P.keyStone),
    box(7.6, 0.24, 4.1, 0, roofY + 2.62, shaftZ - shaftD / 2 + 2.3, P.keyTeal),
  );

  // Glow sprites & ground lamp pools
  glows.push(
    [clockX - 0.35, clockY, clockZ, P.keyNeonCyan, 9.5, 0.05],
    [0, 3.3, frontWallZ + 1.1, P.keyNeonCyan, 6.2, 0.08],
    [0, roofY + 1.1, shaftZ + shaftD / 2 + 0.3, P.keyNeonCyan, 7.5, 0.05],
  );
  pools.push(
    { x: 0, z: hd + 1.6, r: 9.0, a: 0.45, rgb: '255,214,160' },
    { x: -hw - 1.2, z: 0, r: 9.0, a: 0.38, rgb: '24,240,255' },
  );

  const anchors = {
    doors: [{
      id: 'ticketMain', x: 0, y: 0, z: frontWallZ, yaw: 0, width: 2.6, height: 2.20,
      outX: 0, outZ: hd + 1.5,
    }],
    lightPoints: [
      { id: 'ticketClock', x: clockX - 0.35, y: clockY, z: clockZ, color: P.keyNeonCyan, size: 9.5, role: 'clock' },
      { id: 'ticketCanopy', x: 0, y: 3.3, z: frontWallZ + 1.1, color: P.keyNeonCyan, size: 6.2, role: 'canopy' },
      { id: 'ticketCrown', x: 0, y: roofY + 1.1, z: shaftZ + shaftD / 2 + 0.3, color: P.keyNeonCyan, size: 7.5, role: 'crown' },
    ],
    clock: { at: [clockX - 0.24, clockY, clockZ], normal: [-1, 0, 0], radius: 2.35 },
    roof: {
      x: 0, y: roofY, z: 2.2,
      x0: -shaftW / 2 + 0.6, x1: shaftW / 2 - 0.6,
      z0: shaftZ - shaftD / 2 + 4.6, z1: shaftZ + shaftD / 2 - 0.6,
    },
  };

  return packLot(lot, {
    solidParts: S, neonParts: N, glows, pools, anchors, silColor: P.keyStone, useWin, world,
  });
}

// ---------------------------------------------------------------------------
// 2. West Nose — Stepped Waterfront Hotel (`hotel`, 22 × 20 m, roof 32, max 36)
//    Stepped terrace facing the channel (+X) and lit corner windows framing the Spire from boats.
// ---------------------------------------------------------------------------
export function halcyonHotel(lotOrId = 'hotel', opts = {}) {
  const lot = resolveLot(lotOrId);
  const world = opts.world ?? true;
  const useWin = opts.aWin ?? true;
  const S = [], N = [], glows = [], pools = [];
  const addS = makeSolidPush(S, useWin);

  const w = lot.w, d = lot.d, hw = w / 2, hd = d / 2; // 11, 10
  const roofY = lot.roofY; // 32
  const lobbyH = 6.8;
  const terraceY = 17.0; // exact 5 × 3.4 m floor pitch for keyCity aWin shader alignment

  const bodyX0 = -hw + 0.6; // -10.4
  const bodyX1 = hw - 0.6;  // +10.4 (channel-facing side)
  const bodyZ0 = -hd + 0.6; // -9.4
  const bodyZ1 = hd - 1.2;  // +8.8 (leaves 1.2 m inside hd=10 for marquee canopy)
  const bw = bodyX1 - bodyX0; // 20.8
  const bd = bodyZ1 - bodyZ0; // 18.2
  const bcx = (bodyX0 + bodyX1) / 2;
  const bcz = (bodyZ0 + bodyZ1) / 2;

  // Ground lobby & waterfront colonnade (y = 0..6.8)
  addS(box(bw + 0.4, 0.45, bd + 0.4, bcx, 0.225, bcz, P.keyRoseDk));
  addS(box(bw - 0.2, lobbyH - 0.45, bd - 0.2, bcx, 0.45 + (lobbyH - 0.45) / 2, bcz, P.keyRose));
  // Street-side storefront glass bays (+Z) & channel-side viewing terrace bays (+X)
  for (const x of [-6.4, 6.4]) {
    addS(box(5.4, 4.4, 0.14, x, 2.85, bodyZ1 - 0.04, P.keyGlassHi));
    N.push(box(5.0, 0.14, 0.08, x, 4.95, bodyZ1 + 0.04, P.oldNeonWarm));
  }
  for (const z of [-5.2, 0, 5.2]) {
    addS(box(0.14, 4.4, 4.2, bodyX1 - 0.04, 2.85, bcz + z, P.keyGlassHi));
    N.push(box(0.08, 0.14, 3.8, bodyX1 + 0.04, 4.95, bcz + z, P.oldNeonWarm));
  }
  // Recessed 2.20 m hotel entrance on +Z + Art Deco cantilevered marquee (underside 3.15 m)
  addRecessedDoor(addS, N, {
    cx: 0, wallZ: bodyZ1, frontDir: 1, width: 2.8, leafH: 2.20, surroundH: 2.40,
    frameCol: P.rail, leafCol: P.doorLeaf, glassCol: P.keyGlassHi, recess: 0.45,
    transomGlow: P.oldNeonWarm,
  });
  addS(
    box(7.8, 0.30, 1.24, 0, 3.30, bodyZ1 + 0.46, P.keyPink),
    box(8.1, 0.16, 1.32, 0, 3.53, bodyZ1 + 0.46, P.rail),
  );
  N.push(
    box(7.9, 0.09, 0.09, 0, 3.18, bodyZ1 + 1.06, P.keyNeonCyan),
    box(8.0, 0.09, 0.09, 0, 3.44, bodyZ1 + 1.08, P.keyNeonPink),
  );

  // Lower hotel tier (y = 6.8..17.0, full width to +X channel edge, aWin = 1)
  const lowH = terraceY - lobbyH; // 10.2 m (3 floors)
  addS.win(box(bw, lowH, bd, bcx, lobbyH + lowH / 2, bcz, P.keyRose), 1);
  for (const y of [lobbyH, lobbyH + 3.4, lobbyH + 6.8, terraceY]) {
    addS(box(bw + 0.45, 0.28, bd + 0.45, bcx, y, bcz, P.rail));
  }

  // Stepped terrace deck at y = 17.0 facing the channel (+X)
  const upX1 = bodyX1 - 5.6; // +4.8 -> 5.6 m deep open waterfront terrace on the east side!
  const upW = upX1 - bodyX0; // 15.2 m
  const upCx = (bodyX0 + upX1) / 2;
  const terX0 = upX1, terX1 = bodyX1;
  // Terrace parapet, glass balustrade, corner pergola canopy & warm terrace neon
  addS(
    box(terX1 - terX0, 0.20, bd, (terX0 + terX1) / 2, terraceY + 0.10, bcz, P.keyRoseDk),
    box(0.24, 1.05, bd, bodyX1 - 0.14, terraceY + 0.62, bcz, P.keyTeal),
    box(terX1 - terX0, 1.05, 0.24, (terX0 + terX1) / 2, terraceY + 0.62, bodyZ0 + 0.14, P.keyTeal),
    box(terX1 - terX0, 1.05, 0.24, (terX0 + terX1) / 2, terraceY + 0.62, bodyZ1 - 0.14, P.keyTeal),
  );
  N.push(
    box(0.10, 0.10, bd + 0.12, bodyX1 + 0.04, terraceY + 1.16, bcz, P.keyNeonCyan),
    box(terX1 - terX0, 0.10, 0.10, (terX0 + terX1) / 2, terraceY + 1.16, bodyZ1 + 0.04, P.keyNeonPink),
    box(terX1 - terX0, 0.10, 0.10, (terX0 + terX1) / 2, terraceY + 1.16, bodyZ0 - 0.04, P.keyNeonPink),
  );

  // Upper stepped hotel tower (y = 17.0..31.4, stepped back from the channel, aWin = 1)
  const upH = roofY - 0.6 - terraceY; // 14.4 m
  addS.win(box(upW, upH, bd - 0.4, upCx, terraceY + upH / 2, bcz, P.keyRose), 1);
  for (const y of [20.4, 23.8, 27.2, 30.6]) {
    addS(box(upW + 0.45, 0.26, bd + 0.05, upCx, y, bcz, P.rail));
  }

  // Lit corner windows wrapping BOTH channel-facing corners (+X/+Z and +X/-Z)
  // so boats approaching from north or south see glowing corners framing the Spire!
  const addCornerWindowStack = (cxCorner, zEdge, zDir, yStart, floors, spanX, spanZ) => {
    for (let f = 0; f < floors; f++) {
      const fy = yStart + f * 3.4 + 1.75;
      // Dark glazing surround + bright glowing wraparound corner glass panes
      addS(
        box(0.14, 1.85, spanZ, cxCorner + 0.04, fy, zEdge - zDir * (spanZ / 2), P.keyGlassDk),
        box(spanX, 1.85, 0.14, cxCorner - spanX / 2, fy, zEdge + zDir * 0.04, P.keyGlassDk),
      );
      const glowCol = f % 2 === 0 ? P.oldNeonWarm : P.keyNeonIce;
      N.push(
        box(0.08, 1.32, spanZ - 0.36, cxCorner + 0.10, fy, zEdge - zDir * (spanZ / 2), glowCol),
        box(spanX - 0.36, 1.32, 0.08, cxCorner - spanX / 2, fy, zEdge + zDir * 0.10, glowCol),
      );
    }
    // Vertical Art Deco corner neon fin right on the water corner
    const finH = floors * 3.4 - 0.4;
    N.push(box(0.14, finH, 0.14, cxCorner + 0.14, yStart + finH / 2 + 0.2, zEdge + zDir * 0.14, P.keyNeonCyan));
  };
  for (const [zEdge, zDir] of [[bodyZ1, 1], [bodyZ0, -1]]) {
    addCornerWindowStack(bodyX1, zEdge, zDir, lobbyH, 3, 3.2, 3.2);
    addCornerWindowStack(upX1, zEdge - zDir * 0.2, zDir, terraceY, 4, 3.0, 3.0);
  }

  // Flat landing roof at y = 32.0 + stepped Art Deco crown on the west rim (<= 35.6 <= 36.0)
  addS(box(upW + 0.5, 0.6, bd + 0.1, upCx, roofY - 0.3, bcz, P.keyRoseDk));
  const parH = 0.75;
  addS(
    box(upW + 0.5, parH, 0.38, upCx, roofY + parH / 2, bcz + (bd - 0.4) / 2 + 0.06, P.rail),
    box(upW + 0.5, parH, 0.38, upCx, roofY + parH / 2, bcz - (bd - 0.4) / 2 - 0.06, P.rail),
    box(0.38, parH, bd - 0.6, bodyX0 - 0.06, roofY + parH / 2, bcz, P.rail),
    box(0.38, parH, bd - 0.6, upX1 + 0.06, roofY + parH / 2, bcz, P.rail),
    // Stepped Deco penthouse crown along west edge (stays inside [bodyX0, bodyX0 + 3.4], leaves landing deck open)
    box(3.2, 2.4, 9.6, bodyX0 + 1.8, roofY + 1.2, bcz, P.keyRose),
    box(2.2, 1.2, 5.8, bodyX0 + 1.5, roofY + 3.0, bcz, P.keyTeal),
  );
  N.push(
    box(0.14, 0.14, bd + 0.2, upX1 + 0.18, roofY + parH + 0.08, bcz, P.keyNeonPink),
    box(upW + 0.4, 0.14, 0.14, upCx, roofY + parH + 0.08, bodyZ1 + 0.02, P.keyNeonPink),
    box(0.14, 0.14, 5.9, bodyX0 + 2.65, roofY + 3.55, bcz, P.keyNeonCyan),
  );

  // Boat-framing corner glows & street-side warm spill
  glows.push(
    [bodyX1 + 0.4, 12.2, bodyZ1 + 0.4, P.keyNeonCyan, 9.0, 0.05],
    [bodyX1 + 0.4, 12.2, bodyZ0 - 0.4, P.keyNeonCyan, 9.0, 0.05],
    [upX1 + 0.4, 25.0, bodyZ1 + 0.3, P.keyNeonPink, 8.5, 0.05],
    [upX1 + 0.4, 25.0, bodyZ0 - 0.3, P.keyNeonPink, 8.5, 0.05],
    [0, 3.3, bodyZ1 + 1.0, P.keyNeonPink, 6.0, 0.08],
  );
  pools.push(
    { x: 0, z: hd + 1.6, r: 9.0, a: 0.46, rgb: '255,214,160' },
    { x: hw + 1.2, z: 0, r: 10.0, a: 0.40, rgb: '24,240,255' },
  );

  const anchors = {
    doors: [{
      id: 'hotelMain', x: 0, y: 0, z: bodyZ1, yaw: 0, width: 2.8, height: 2.20,
      outX: 0, outZ: hd + 1.5,
    }],
    lightPoints: [
      { id: 'hotelCornerSE', x: bodyX1 + 0.4, y: 12.2, z: bodyZ1 + 0.4, color: P.keyNeonCyan, size: 9.0, role: 'corner' },
      { id: 'hotelCornerNE', x: bodyX1 + 0.4, y: 12.2, z: bodyZ0 - 0.4, color: P.keyNeonCyan, size: 9.0, role: 'corner' },
      { id: 'hotelUpperSE', x: upX1 + 0.4, y: 25.0, z: bodyZ1 + 0.3, color: P.keyNeonPink, size: 8.5, role: 'corner' },
      { id: 'hotelUpperNE', x: upX1 + 0.4, y: 25.0, z: bodyZ0 - 0.3, color: P.keyNeonPink, size: 8.5, role: 'corner' },
      { id: 'hotelMarquee', x: 0, y: 3.3, z: bodyZ1 + 1.0, color: P.keyNeonPink, size: 6.0, role: 'canopy' },
    ],
    terrace: { x0: terX0, x1: terX1, y0: terraceY, y1: terraceY, z0: bodyZ0, z1: bodyZ1 },
    roof: {
      x: upCx + 1.4, y: roofY, z: bcz,
      x0: bodyX0 + 3.6, x1: upX1 - 0.6,
      z0: bodyZ0 + 0.8, z1: bodyZ1 - 0.8,
    },
  };

  return packLot(lot, {
    solidParts: S, neonParts: N, glows, pools, anchors, silColor: P.keyRose, useWin, world,
  });
}

// ---------------------------------------------------------------------------
// 3. Shared builder for the two low south pavilions (`coffee` west & `ice` east)
//    Serving hatches, hinged louvered shutters, thin north canopy (underside 2.86 m), roof 4, max 6.
// ---------------------------------------------------------------------------
function buildSouthCounter(lot, { useWin, world, theme }) {
  const S = [], N = [], glows = [], pools = [];
  const addS = makeSolidPush(S, useWin);

  const w = lot.w, d = lot.d, hw = w / 2, hd = d / 2; // w=22|24, d=5 -> hd=2.5
  const roofY = lot.roofY; // 4.0
  const bodyW = w - 0.8;
  const bodyD = 3.30;
  const bodyZ = hd - 0.25 - bodyD / 2; // +0.60 -> spans z = -1.05..+2.25 (strictly inside ±2.5)
  const frontZ = bodyZ - bodyD / 2;    // -1.05 (faces north toward -Z approach)
  const wallH = 3.62;                  // eave underside >= 3.0 m

  // Base plinth, main pavilion body, eave trim & flat landing roof slab (top at exactly y = 4.0)
  addS(
    box(bodyW + 0.3, 0.36, bodyD + 0.3, 0, 0.18, bodyZ, theme.plinth),
    box(bodyW, wallH - 0.36, bodyD, 0, 0.36 + (wallH - 0.36) / 2, bodyZ, theme.wall),
    box(bodyW + 0.4, 0.38, bodyD + 0.4, 0, roofY - 0.19, bodyZ, theme.roof),
  );
  // Subtle end-wall accent pilasters
  for (const sx of [-1, 1]) {
    addS(box(0.55, wallH, bodyD + 0.16, sx * (bodyW / 2 - 0.18), wallH / 2, bodyZ, theme.trim));
  }

  // Thin cantilevered north canopy (underside 2.86 m >= 2.6 m, front edge z = -2.42 > -2.5)
  const canD = 1.42, canZ = frontZ - canD / 2 + 0.08;
  addS(
    box(bodyW + 0.4, 0.14, canD, 0, 2.93, canZ, theme.canopy),
    box(bodyW + 0.5, 0.08, canD + 0.06, 0, 3.04, canZ, P.rail),
  );
  // Thin angled tie-rods from upper wall down to canopy nose
  for (const x of [-bodyW * 0.38, 0, bodyW * 0.38]) {
    addS(box(0.06, 0.06, 1.38, x, 3.30, canZ + 0.05, P.steelDark, -0.34));
  }
  N.push(box(bodyW + 0.2, 0.07, 0.07, 0, 2.85, canZ - canD / 2 + 0.04, theme.neonA));

  // Two wide serving hatches with stone ledges, propped louvered shutters & warm backlit glow
  const hatchXs = theme.doorSide < 0 ? [-3.4, 4.4] : [-4.4, 3.4];
  const hatchW = w > 22 ? 5.2 : 4.8;
  const hatches = [];
  for (const hx of hatchXs) {
    // Dark recessed hatch opening + warm counter backsplash glow
    addS(
      box(hatchW + 0.28, 1.48, 0.14, hx, 1.82, frontZ - 0.02, P.rail),
      box(hatchW, 1.24, 0.16, hx, 1.80, frontZ - 0.04, P.oldGlassDk),
      // Terrazzo counter ledge at y = 1.06 m
      box(hatchW + 0.48, 0.14, 0.56, hx, 1.06, frontZ - 0.28, theme.counter),
      box(hatchW + 0.24, 0.98, 0.34, hx, 0.49, frontZ - 0.17, theme.trim),
    );
    // Hinged top shutter propped open under the canopy (stays above 2.38 m & inside z > -2.4)
    addS(box(hatchW + 0.12, 0.08, 0.72, hx, 2.58, frontZ - 0.38, theme.shutter, -0.26));
    // Side louvered wing shutters framing the hatch
    for (const sx of [-1, 1]) {
      addS(box(0.46, 1.26, 0.08, hx + sx * (hatchW / 2 + 0.34), 1.80, frontZ - 0.08, theme.shutter));
    }
    N.push(box(hatchW - 0.24, 0.16, 0.06, hx, 2.28, frontZ - 0.12, theme.hatchGlow));
    hatches.push({ id: `${lot.id}Hatch${hatches.length + 1}`, x: hx, y: 1.13, z: frontZ - 0.56, outX: hx, outZ: -hd - 1.5 });
  }

  // Recessed 2.16 m service door (2.40 m surround) on the north face
  const doorX = theme.doorSide * (hw - 2.4);
  addRecessedDoor(addS, N, {
    cx: doorX, wallZ: frontZ, frontDir: -1, width: 1.12, leafH: 2.16, surroundH: 2.40,
    frameCol: P.rail, leafCol: theme.doorLeaf, glassCol: P.keyGlassHi, recess: 0.24,
    doubleDoor: false, transomGlow: theme.hatchGlow,
  });

  // Slim back-rim Art Deco roof crest & neon sign bar (y = 4.0..5.55 <= 6.0, keeps roof clear)
  const crestZ = bodyZ + bodyD / 2 - 0.24;
  addS(
    box(bodyW - 1.2, 0.65, 0.28, 0, roofY + 0.325, crestZ, theme.trim),
    box(9.6, 0.90, 0.26, 0, roofY + 1.05, crestZ, P.ink),
    box(10.0, 0.12, 0.34, 0, roofY + 1.54, crestZ, P.rail),
  );
  N.push(
    box(9.2, 0.12, 0.09, 0, roofY + 1.28, crestZ - 0.16, theme.neonB),
    box(9.2, 0.10, 0.09, 0, roofY + 0.84, crestZ - 0.16, theme.neonA),
  );

  glows.push(
    [hatchXs[0], 2.5, frontZ - 0.6, P.lampWarm, 5.2, 0],
    [hatchXs[1], 2.5, frontZ - 0.6, P.lampWarm, 5.2, 0],
    [0, roofY + 1.1, crestZ - 0.28, theme.neonB, 6.2, 0.08],
  );
  pools.push(
    { x: hatchXs[0], z: -hd - 1.3, r: 7.0, a: 0.42, rgb: '255,214,160' },
    { x: hatchXs[1], z: -hd - 1.3, r: 7.0, a: 0.42, rgb: '255,214,160' },
  );

  const anchors = {
    doors: [{
      id: `${lot.id}Service`, x: doorX, y: 0, z: frontZ, yaw: PI, width: 1.12, height: 2.16,
      outX: doorX, outZ: -hd - 1.5,
    }],
    hatches,
    lightPoints: [
      { id: `${lot.id}Crest`, x: 0, y: roofY + 1.1, z: crestZ - 0.28, color: theme.neonB, size: 6.2, role: 'sign' },
      { id: `${lot.id}Canopy`, x: 0, y: 2.85, z: canZ - canD / 2, color: theme.neonA, size: 5.2, role: 'canopy' },
    ],
    roof: {
      x: 0, y: roofY, z: bodyZ - 0.25,
      x0: -bodyW / 2 + 0.4, x1: bodyW / 2 - 0.4,
      z0: frontZ + 0.1, z1: crestZ - 0.3,
    },
  };

  return packLot(lot, {
    solidParts: S, neonParts: N, glows, pools, anchors, silColor: theme.wall, useWin, world,
  });
}

export function halcyonCoffee(lotOrId = 'coffee', opts = {}) {
  const lot = resolveLot(lotOrId);
  return buildSouthCounter(lot, {
    useWin: opts.aWin ?? true,
    world: opts.world ?? true,
    theme: {
      wall: P.keyCream, plinth: P.keyStoneDk, trim: P.keyTeal, roof: P.keyStone,
      canopy: P.keyTealDk, counter: P.rail, shutter: P.keyMint, doorLeaf: P.keyTealDk,
      hatchGlow: P.oldNeonWarm, neonA: P.keyNeonCyan, neonB: P.keyNeonPink, doorSide: -1,
    },
  });
}

export function halcyonIce(lotOrId = 'ice', opts = {}) {
  const lot = resolveLot(lotOrId);
  return buildSouthCounter(lot, {
    useWin: opts.aWin ?? false,
    world: opts.world ?? true,
    theme: {
      wall: P.oldCream, plinth: P.oldCreamDk, trim: P.oldCoral, roof: P.oldCreamDk,
      canopy: P.oldCoral, counter: P.rail, shutter: P.oldAwningTeal, doorLeaf: P.oldCoralDk,
      hatchGlow: P.oldNeonWarm, neonA: P.oldNeonPink, neonB: P.oldNeonAmber, doorSide: 1,
    },
  });
}

// ---------------------------------------------------------------------------
// 4. East Nose — Cream Deco Guesthouse (`guesthouse`, 20 × 20 m, roof 27, max 30)
//    Cream stucco deco body, coral stair tower inside 30 m cap, warm individual bays & lit -X water corners.
// ---------------------------------------------------------------------------
export function halcyonGuesthouse(lotOrId = 'guesthouse', opts = {}) {
  const lot = resolveLot(lotOrId);
  const world = opts.world ?? true;
  const useWin = opts.aWin ?? false;
  const S = [], N = [], glows = [], pools = [];
  const addS = makeSolidPush(S, useWin);

  const w = lot.w, d = lot.d, hw = w / 2, hd = d / 2; // 10, 10
  const roofY = lot.roofY; // 27
  const x0 = -hw + 0.6, x1 = hw - 0.6; // -9.4..+9.4 (width 18.8)
  const z0 = -hd + 0.6, z1 = hd - 1.2; // -9.4..+8.8 (depth 18.2, leaving 1.2 m on +Z for porch canopy)
  const bw = x1 - x0, bd = z1 - z0, bcx = (x0 + x1) / 2, bcz = (z0 + z1) / 2;
  const groundH = 4.0;

  // Main cream stucco deco volume (y = 0..26.4) + roof slab to 27.0
  addS(
    box(bw + 0.4, 0.55, bd + 0.4, bcx, 0.275, bcz, P.oldCreamDk),
    box(bw, roofY - 0.6 - 0.55, bd, bcx, 0.55 + (roofY - 1.15) / 2, bcz, P.oldCream),
    box(bw + 0.5, 0.6, bd + 0.5, bcx, roofY - 0.3, bcz, P.oldCreamDk),
  );
  // Art Deco horizontal eyebrow bands (teal on ground frieze, cream/coral above)
  addS(box(bw + 0.52, 0.34, bd + 0.52, bcx, groundH, bcz, P.coping));
  for (const y of [10.4, 16.8, 23.2]) {
    addS(box(bw + 0.38, 0.24, bd + 0.38, bcx, y, bcz, P.oldCreamDk));
  }

  // Recessed 2.20 m entrance on +Z (offset slightly east of the coral stair tower) + porch canopy
  const doorX = 2.0;
  addRecessedDoor(addS, N, {
    cx: doorX, wallZ: z1, frontDir: 1, width: 2.4, leafH: 2.20, surroundH: 2.40,
    frameCol: P.rail, leafCol: P.oldCoralDk, glassCol: P.oldGlass, recess: 0.40,
    transomGlow: P.oldNeonWarm,
  });
  // Art Deco porch canopy (underside 3.05 m >= 2.6 m, front edge z = 9.95 < 10)
  addS(
    box(6.4, 0.26, 1.22, doorX, 3.18, z1 + 0.52, P.coping),
    box(6.7, 0.14, 1.32, doorX, 3.38, z1 + 0.52, P.rail),
  );
  N.push(box(6.5, 0.08, 0.08, doorX, 3.08, z1 + 1.12, P.oldNeonAmber));

  // Ground-floor warm individual window bays (+Z east of door, and -X north of stair tower)
  addS(
    box(3.4, 2.0, 0.12, 6.6, 2.0, z1 + 0.02, P.oldGlass),
    box(0.12, 2.0, 4.4, x0 - 0.02, 2.0, -4.4, P.oldGlass),
  );
  N.push(
    box(3.0, 1.5, 0.06, 6.6, 2.0, z1 + 0.08, P.oldNeonWarm),
    box(0.06, 1.5, 3.8, x0 - 0.08, 2.0, -4.4, P.oldNeonWarm),
  );

  // Coral stair tower on the south-west channel/street corner (x: -9.50..-5.70, z: 4.8..9.0)
  // Rises cleanly to y = 29.8 m (<= 30.0 cap) with glowing glass-block stair windows.
  const stX = -7.60, stZ = 6.90, stW = 3.8, stD = 4.2, stTop = 29.8;
  addS(
    box(stW, stTop - 0.8, stD, stX, (stTop - 0.8) / 2, stZ, P.oldCoral),
    box(stW + 0.36, 0.32, stD + 0.36, stX, 27.1, stZ, P.rail),
    box(stW - 0.5, 0.55, stD - 0.5, stX, stTop - 0.52, stZ, P.oldCoralDk),
    box(stW - 1.2, 0.25, stD - 1.2, stX, stTop - 0.125, stZ, P.coping),
  );
  // Vertical glowing glass-block stair slots on -X (boat face) and +Z (street face)
  addS(
    box(0.12, 22.8, 1.5, stX - stW / 2 - 0.02, 15.2, stZ, P.oldGlassDk),
    box(1.5, 22.8, 0.12, stX, 15.2, stZ + stD / 2 + 0.02, P.oldGlassDk),
  );
  for (let i = 0; i < 6; i++) {
    const wy = 6.2 + i * 3.5;
    N.push(
      box(0.08, 2.3, 1.05, stX - stW / 2 - 0.08, wy, stZ, i % 2 ? P.oldNeonWarm : P.oldNeonAmber),
      box(1.05, 2.3, 0.08, stX, wy, stZ + stD / 2 + 0.08, i % 2 ? P.oldNeonAmber : P.oldNeonWarm),
    );
  }
  // Vertical coral-amber corner rib facing the channel & south boat approach
  N.push(box(0.14, 24.4, 0.14, stX - stW / 2 - 0.10, 15.2, stZ + stD / 2 + 0.10, P.oldNeonCoral));

  // Lit north-west channel corner windows (-X / -Z) framing the north boat approach
  for (let f = 0; f < 6; f++) {
    const wy = 5.6 + f * 3.2;
    addS(
      box(0.12, 1.65, 2.8, x0 - 0.04, wy, z0 + 1.5, P.oldGlassDk),
      box(2.8, 1.65, 0.12, x0 + 1.5, wy, z0 - 0.04, P.oldGlassDk),
    );
    if (f % 2 === 0 || f === 5) {
      N.push(
        box(0.08, 1.18, 2.3, x0 - 0.10, wy, z0 + 1.5, P.oldNeonWarm),
        box(2.3, 1.18, 0.08, x0 + 1.5, wy, z0 - 0.10, P.oldNeonWarm),
      );
    }
  }
  N.push(box(0.14, 21.0, 0.14, x0 - 0.12, 15.4, z0 - 0.12, P.oldNeonAmber));

  // Warm individual upper window bays on +Z (street), -X (channel), and +X (east)
  // Keeping panes compact (3 bays × 6 floors on +Z, 2 bays on -X & +X) stays well inside triangle budget
  for (let f = 0; f < 6; f++) {
    const wy = 5.6 + f * 3.2;
    for (const [i, wx] of [-2.2, 2.0, 6.2].entries()) {
      addS(box(1.9, 1.65, 0.10, wx, wy, z1 + 0.03, P.oldGlass));
      if ((f + i) % 2 === 0) N.push(box(1.45, 1.18, 0.06, wx, wy, z1 + 0.09, P.oldNeonWarm));
    }
    for (const [i, wz] of [-2.0, 2.0].entries()) {
      addS(box(0.10, 1.65, 1.9, x0 - 0.03, wy, wz, P.oldGlass));
      addS(box(0.10, 1.65, 1.9, x1 + 0.03, wy, wz, P.oldGlass));
      if ((f + i) % 3 === 1) N.push(box(0.06, 1.18, 1.45, x0 - 0.09, wy, wz, P.oldNeonAmber));
    }
  }

  // Low perimeter roof parapet around the clear y = 27.0 landing deck
  const parH = 0.72;
  addS(
    box(bw - 3.6, parH, 0.36, bcx + 1.8, roofY + parH / 2, z1 - 0.12, P.rail),
    box(bw + 0.4, parH, 0.36, bcx, roofY + parH / 2, z0 + 0.12, P.rail),
    box(0.36, parH, bd - 4.4, x0 + 0.12, roofY + parH / 2, bcz - 2.0, P.rail),
    box(0.36, parH, bd - 0.4, x1 - 0.12, roofY + parH / 2, bcz, P.rail),
  );
  N.push(
    box(bw - 3.4, 0.12, 0.12, bcx + 1.8, roofY + parH + 0.08, z1 + 0.08, P.oldNeonCoral),
    box(0.12, 0.12, bd - 4.4, x0 - 0.08, roofY + parH + 0.08, bcz - 2.0, P.oldNeonCoral),
  );

  glows.push(
    [stX - stW / 2 - 0.3, 18.0, stZ + stD / 2 + 0.3, P.oldNeonCoral, 9.0, 0.05],
    [x0 - 0.3, 14.0, z0 - 0.3, P.oldNeonAmber, 8.5, 0.05],
    [doorX, 3.2, z1 + 1.0, P.lampWarm, 5.5, 0],
  );
  pools.push(
    { x: doorX, z: hd + 1.5, r: 8.5, a: 0.44, rgb: '255,214,160' },
    { x: -hw - 1.2, z: 0, r: 9.5, a: 0.38, rgb: '255,140,120' },
  );

  const anchors = {
    doors: [{
      id: 'guesthouseMain', x: doorX, y: 0, z: z1, yaw: 0, width: 2.4, height: 2.20,
      outX: doorX, outZ: hd + 1.5,
    }],
    lightPoints: [
      { id: 'guesthouseTowerSW', x: stX - stW / 2 - 0.3, y: 18.0, z: stZ + stD / 2 + 0.3, color: P.oldNeonCoral, size: 9.0, role: 'corner' },
      { id: 'guesthouseCornerNW', x: x0 - 0.3, y: 14.0, z: z0 - 0.3, color: P.oldNeonAmber, size: 8.5, role: 'corner' },
      { id: 'guesthouseCanopy', x: doorX, y: 3.2, z: z1 + 1.0, color: P.lampWarm, size: 5.5, role: 'canopy' },
    ],
    stairTower: { at: [stX, stTop, stZ], topY: stTop },
    roof: {
      x: 1.8, y: roofY, z: -1.4,
      x0: -5.4, x1: x1 - 0.6,
      z0: z0 + 0.6, z1: z1 - 0.6,
    },
  };

  return packLot(lot, {
    solidParts: S, neonParts: N, glows, pools, anchors, silColor: P.oldCream, useWin, world,
  });
}

// ---------------------------------------------------------------------------
// 5. East Gate — Two Shopfronts Below Flats (`flats`, 24 × 24 m, roof 24, max 26)
//    Two ground-floor shops with striped awnings facing Lumina (+Z) under 6 residential floors.
// ---------------------------------------------------------------------------
export function halcyonFlats(lotOrId = 'flats', opts = {}) {
  const lot = resolveLot(lotOrId);
  const world = opts.world ?? true;
  const useWin = opts.aWin ?? false;
  const S = [], N = [], glows = [], pools = [];
  const addS = makeSolidPush(S, useWin);

  const w = lot.w, d = lot.d, hw = w / 2, hd = d / 2; // 12, 12
  const roofY = lot.roofY; // 24
  const x0 = -hw + 0.6, x1 = hw - 0.6; // -11.4..+11.4 (22.8 m)
  const z0 = -hd + 0.6, z1 = hd - 1.5; // -11.4..+10.5 (21.9 m; leaves 1.5 m on +Z for striped awnings)
  const bw = x1 - x0, bd = z1 - z0, bcx = (x0 + x1) / 2, bcz = (z0 + z1) / 2;
  const shopH = 4.2;

  // Ground shopfront base + upper residential flats stucco volume + flat roof slab at y = 24.0
  addS(
    box(bw + 0.4, 0.45, bd + 0.4, bcx, 0.225, bcz, P.oldCreamDk),
    box(bw, shopH - 0.45, bd, bcx, 0.45 + (shopH - 0.45) / 2, bcz, P.oldCream),
    box(bw, roofY - 0.6 - shopH, bd, bcx, shopH + (roofY - 0.6 - shopH) / 2, bcz, P.oldPeach),
    box(bw + 0.5, 0.6, bd + 0.5, bcx, roofY - 0.3, bcz, P.oldCreamDk),
  );
  // Horizontal floor-level Art Deco string courses
  addS(box(bw + 0.52, 0.34, bd + 0.52, bcx, shopH, bcz, P.oldTerra));
  for (const y of [10.6, 17.0, 23.2]) {
    addS(box(bw + 0.36, 0.22, bd + 0.36, bcx, y, bcz, P.rail));
  }

  // Two ground-floor shopfronts along +Z (left shop teal, right shop coral) with striped awnings
  const shops = [
    { id: 'flatsShopWest', cx: -5.6, trim: P.oldAwningTeal, doorCol: P.keyTealDk, stripeA: P.oldAwningTeal, neon: P.coping },
    { id: 'flatsShopEast', cx: 5.6, trim: P.oldAwningCoral, doorCol: P.oldCoralDk, stripeA: P.oldAwningCoral, neon: P.oldNeonPink },
  ];
  const doors = [], awnings = [];
  // Central dividing masonry pier between the two shopfronts
  addS(box(0.76, shopH, 0.46, 0, shopH / 2, z1 + 0.08, P.rail));

  for (const sh of shops) {
    // Shop fascia board + recessed 2.18 m door + display window bay beside it
    addS(
      box(10.4, 0.66, 0.22, sh.cx, shopH - 0.50, z1 + 0.08, sh.trim),
      // Wide shop display window (4.8 m)
      box(4.8, 2.35, 0.14, sh.cx + (sh.cx < 0 ? -2.2 : 2.2), 1.48, z1 + 0.02, P.oldGlass),
      box(5.0, 0.36, 0.22, sh.cx + (sh.cx < 0 ? -2.2 : 2.2), 0.18, z1 + 0.06, sh.trim),
    );
    N.push(
      box(4.4, 0.20, 0.06, sh.cx + (sh.cx < 0 ? -2.2 : 2.2), 2.48, z1 + 0.10, P.oldNeonWarm),
      box(10.0, 0.09, 0.08, sh.cx, shopH - 0.14, z1 + 0.22, sh.neon),
    );
    const doorX = sh.cx + (sh.cx < 0 ? 2.4 : -2.4);
    addRecessedDoor(addS, N, {
      cx: doorX, wallZ: z1, frontDir: 1, width: 1.9, leafH: 2.18, surroundH: 2.40,
      frameCol: P.rail, leafCol: sh.doorCol, glassCol: P.oldGlass, recess: 0.34,
      transomGlow: P.oldNeonWarm,
    });
    doors.push({
      id: sh.id, x: doorX, y: 0, z: z1, yaw: 0, width: 1.9, height: 2.18,
      outX: doorX, outZ: hd + 1.5,
    });

    // Striped sloped awning projecting 1.32 m toward Lumina (+Z), underside 2.76 m >= 2.6 m (strictly inside z <= 12)
    const awW = 9.8, stripes = 7, sw = awW / stripes;
    const awD = 1.32, awZ = z1 + awD / 2;
    for (let i = 0; i < stripes; i++) {
      const sx = sh.cx - awW / 2 + (i + 0.5) * sw;
      const col = i % 2 === 0 ? sh.stripeA : P.rail;
      addS(shaped(sw, 0.16, awD, sx, 3.04, awZ, col, (lx, ly, lz) => [
        lx,
        ly + (lz > 0 ? -0.20 : 0.26), // drops to 2.76 m at front lip, meets fascia at 3.38 m
        lz,
      ]));
      // Short vertical scalloped valance tab at front lip
      addS(box(sw, 0.16, 0.05, sx, 2.84, z1 + awD, col));
    }
    awnings.push({ id: `${sh.id}Awning`, x: sh.cx, y: 2.76, z: z1 + awD, width: awW });
  }

  // Upper residential flats: 6 floors (y = 4.2..23.4) with warm individual window bays & juliet balconies
  for (let f = 0; f < 6; f++) {
    const wy = 5.8 + f * 3.2;
    for (const [i, wx] of [-8.2, -3.0, 3.0, 8.2].entries()) {
      addS(box(2.1, 1.65, 0.10, wx, wy, z1 + 0.03, P.oldGlass));
      if ((f + i) % 2 === 0) N.push(box(1.65, 1.18, 0.06, wx, wy, z1 + 0.09, P.oldNeonWarm));
      // Compact balcony slab & railing on alternate floors
      if (f % 2 === 1 && (i === 1 || i === 2)) {
        addS(
          box(2.6, 0.16, 0.72, wx, wy - 0.92, z1 + 0.36, P.rail),
          box(2.6, 0.68, 0.08, wx, wy - 0.50, z1 + 0.68, P.coping),
        );
      }
    }
    // Side windows facing east (+X, Lumina / Old Town) & west (-X, alley)
    for (const [i, wz] of [-5.2, 0, 5.2].entries()) {
      addS(
        box(0.10, 1.65, 2.0, x1 + 0.03, wy, bcz + wz, P.oldGlass),
        box(0.10, 1.65, 2.0, x0 - 0.03, wy, bcz + wz, P.oldGlass),
      );
      if ((f + i) % 3 === 0) N.push(box(0.06, 1.18, 1.55, x1 + 0.09, wy, bcz + wz, P.oldNeonAmber));
    }
  }

  // Rooftop Art Deco parapet & stepped central pediment (y = 24.0..25.8 <= 26.0, flat roof open)
  const parH = 0.72;
  addS(
    box(bw + 0.4, parH, 0.38, bcx, roofY + parH / 2, z1 - 0.12, P.rail),
    box(bw + 0.4, parH, 0.38, bcx, roofY + parH / 2, z0 + 0.12, P.rail),
    box(0.38, parH, bd - 0.4, x0 + 0.12, roofY + parH / 2, bcz, P.rail),
    box(0.38, parH, bd - 0.4, x1 - 0.12, roofY + parH / 2, bcz, P.rail),
    // Stepped front Art Deco pediment on +Z rim
    box(8.8, 1.05, 0.46, 0, roofY + 1.10, z1 - 0.12, P.oldCoral),
    box(4.8, 0.55, 0.46, 0, roofY + 1.50, z1 - 0.12, P.coping),
  );
  N.push(box(bw + 0.42, 0.12, 0.12, bcx, roofY + parH + 0.08, z1 + 0.10, P.oldNeonAmber));

  glows.push(
    [-5.6, 3.8, z1 + 1.1, P.coping, 6.0, 0.08],
    [5.6, 3.8, z1 + 1.1, P.oldNeonPink, 6.0, 0.08],
    [0, roofY + 1.2, z1 + 0.25, P.oldNeonAmber, 7.2, 0.05],
  );
  pools.push(
    { x: -5.6, z: hd + 1.5, r: 8.0, a: 0.44, rgb: '255,214,160' },
    { x: 5.6, z: hd + 1.5, r: 8.0, a: 0.44, rgb: '255,214,160' },
  );

  const anchors = {
    doors,
    awnings,
    lightPoints: [
      { id: 'flatsShopWestLight', x: -5.6, y: 3.8, z: z1 + 1.1, color: P.coping, size: 6.0, role: 'shopfront' },
      { id: 'flatsShopEastLight', x: 5.6, y: 3.8, z: z1 + 1.1, color: P.oldNeonPink, size: 6.0, role: 'shopfront' },
      { id: 'flatsCrownLight', x: 0, y: roofY + 1.2, z: z1 + 0.25, color: P.oldNeonAmber, size: 7.2, role: 'crown' },
    ],
    roof: {
      x: 0, y: roofY, z: bcz,
      x0: x0 + 0.6, x1: x1 - 0.6,
      z0: z0 + 0.6, z1: z1 - 0.8,
    },
  };

  return packLot(lot, {
    solidParts: S, neonParts: N, glows, pools, anchors, silColor: P.oldPeach, useWin, world,
  });
}

const LOT_BUILDERS = Object.freeze({
  ticket: halcyonTicket,
  hotel: halcyonHotel,
  coffee: halcyonCoffee,
  guesthouse: halcyonGuesthouse,
  flats: halcyonFlats,
  ice: halcyonIce,
});

export function buildHalcyonLot(lotOrId, opts = {}) {
  const lot = resolveLot(lotOrId);
  return LOT_BUILDERS[lot.id](lot, opts);
}

// ---------------------------------------------------------------------------
// 6. Corner Lights — Art Deco Coastal Quay-Corner Beacon Lamp
//    Stands on the seawall coping (base y = 0 in local space, mountY = 0.99 on quay).
// ---------------------------------------------------------------------------
export function halcyonCornerLight(opts = {}) {
  const bankId = opts.bank === 'east' ? 'east' : 'west';
  const useWin = opts.aWin ?? false;
  const x = opts.x ?? 0, y = opts.y ?? 0, z = opts.z ?? 0, yaw = opts.yaw ?? 0;
  const accent = opts.accent || (bankId === 'west' ? P.keyNeonCyan : P.oldNeonCoral);
  const collar = bankId === 'west' ? P.keyTeal : P.oldCoral;

  const S = [], N = [];
  const addS = makeSolidPush(S, useWin);

  // Stepped coastal Art Deco plinth + tapered dark pole + double collar + lantern cage
  addS(
    box(0.56, 0.24, 0.56, 0, 0.12, 0, P.wall),
    box(0.42, 0.22, 0.42, 0, 0.35, 0, collar),
    cyl(0.08, 0.12, 3.20, 6, 0, 2.06, 0, P.pole),
    box(0.28, 0.12, 0.28, 0, 3.68, 0, collar),
    // Lantern crown cap & base ring
    box(0.50, 0.10, 0.50, 0, 4.24, 0, P.pole),
    box(0.32, 0.10, 0.32, 0, 4.34, 0, collar),
  );
  // Frosted warm lantern globe + vertical Art Deco accent neon fin
  N.push(
    box(0.38, 0.46, 0.38, 0, 3.96, 0, P.lampLens),
    box(0.08, 1.35, 0.08, 0, 2.75, 0.14, accent),
  );

  const solid = merge(S);
  const neon = merge(N);
  if (yaw) { solid.rotateY(yaw); neon.rotateY(yaw); }
  if (x || y || z) { solid.translate(x, y, z); neon.translate(x, y, z); }

  const c = Math.cos(yaw), s = Math.sin(yaw);
  const toW = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
  const lantern = toW(0, 3.98, 0);
  const finPt = toW(0, 2.95, 0.18);

  return {
    bankId,
    solid,
    neon,
    glows: [
      [lantern[0], lantern[1], lantern[2], P.lampWarm, 6.5, 0],
      [finPt[0], finPt[1], finPt[2], accent, 5.8, 0.1],
    ],
    pools: [{ x, z, r: 9.5, a: 0.78, rgb: '255,196,128' }],
    anchors: {
      base: [x, y, z],
      lantern,
      lightPoint: { id: opts.id || `cornerLight_${bankId}`, x: lantern[0], y: lantern[1], z: lantern[2], baseY: y, color: accent, size: 6.5, role: 'cornerLight' },
    },
  };
}

// ---------------------------------------------------------------------------
// 7. Quay & Cheek-Wall Kit (`buildHalcyonQuay`)
//    Slabs (y = 0), exposed retaining walls down to -4 with inland coping & rails,
//    cosine-sampled cheek walls tucked below spanY, flush opening kerbs, and corner lights.
// ---------------------------------------------------------------------------
const WALL_T = 1.00;
const COPING_W = 1.20;
const WALL_TOP = 0.85;
const COPING_TOP = 0.99;

export function buildHalcyonQuay(bankOrId, opts = {}) {
  const bank = resolveBank(bankOrId);
  const world = opts.world ?? true;
  const useWin = opts.aWin ?? (bank.district === 'key');
  const spanYFn = opts.spanYFn || spanY;
  const west = bank.id === 'west';

  const S = [], N = [], glows = [], pools = [];
  const addS = makeSolidPush(S, useWin);

  const paveMain = west ? P.paveKey : P.paveOld;
  const paveHi = west ? P.paveKeyHi : P.paveOldHi;

  // 7a. Three dry quay paving slabs (top strictly at y = HALCYON.groundY = 0)
  const slabH = 0.45;
  for (const r of bank.slabs) {
    addS(box(r.x1 - r.x0, slabH, r.z1 - r.z0, (r.x0 + r.x1) / 2, HALCYON.groundY - slabH / 2, (r.z0 + r.z1) / 2, paveMain));
  }
  // Subtle coastal viewing-terrace border paving strip inland of the channel wall (10 m terrace)
  const terX0 = west ? bank.faceX - 9.2 : bank.faceX + 1.4;
  const terX1 = west ? bank.faceX - 1.4 : bank.faceX + 9.2;
  addS(box(terX1 - terX0, 0.016, 26.0, (terX0 + terX1) / 2, 0.008, 24.0, paveHi));

  // Flush kerb-change threshold pads at the two flat stub parapet openings (D-007 §3)
  const openingAnchors = [];
  for (const o of bank.openings) {
    const cx = (o.x0 + o.x1) / 2, ow = o.x1 - o.x0;
    const isNorth = o.z <= HALCYON.deck.z0;
    const padZ = isNorth ? o.z - 0.65 : o.z + 0.65;
    const edgeZ = isNorth ? o.z - 0.14 : o.z + 0.14;
    addS(
      box(ow, 0.018, 1.30, cx, 0.009, padZ, P.kerbStone),
      box(ow, 0.022, 0.24, cx, 0.011, edgeZ, P.coping),
    );
    openingAnchors.push({ x0: o.x0, x1: o.x1, z: o.z, cx, y: HALCYON.groundY });
  }

  // 7b. Exposed retaining walls (down to HALCYON.wallBottomY = -4, all thickness strictly inland)
  // Trim perpendicular N-S wall runs where they meet E-W runs (z = 8, 70, 76) to eliminate corner z-fighting.
  const wallH = WALL_TOP - HALCYON.wallBottomY; // 4.85 m (-4.0..+0.85)
  const wallCy = (WALL_TOP + HALCYON.wallBottomY) / 2;
  const quayEnds = [];

  for (const w of bank.walls) {
    const { alongX, fixed, a0, a1, nx, nz } = w;
    quayEnds.push({
      alongX, fixed, a0, a1, nx, nz,
      start: alongX ? [a0, 0, fixed] : [fixed, 0, a0],
      end: alongX ? [a1, 0, fixed] : [fixed, 0, a1],
    });

    // Corner trim on N-S walls so E-W runs own the 1.20 m corner square cleanly
    let lo = a0, hi = a1;
    if (!alongX) {
      if (Math.abs(a0 - bank.main.z0) < 0.01) lo += COPING_W;
      if (Math.abs(a1 - bank.main.z1) < 0.01) hi -= COPING_W;
      if (Math.abs(a1 - bank.shoulder.z1) < 0.01) hi -= COPING_W;
    }
    const len = hi - lo;
    if (len <= 0.05) continue;
    const mid = (lo + hi) / 2;

    const place = (inlandCenter, thick, y, h, hex, sLo = lo, sHi = hi) => {
      const sl = sHi - sLo;
      if (sl <= 0.02) return;
      const sm = (sLo + sHi) / 2;
      if (alongX) {
        const cz = fixed - nz * inlandCenter;
        addS(box(sl, h, thick, sm, y, cz, hex));
      } else {
        const cx = fixed - nx * inlandCenter;
        addS(box(thick, h, sl, cx, y, sm, hex));
      }
    };

    // Retaining face down to y = -4 (inset 0.06 m under the coping lip, still strictly inland!)
    place(0.06 + WALL_T / 2, WALL_T, wallCy, wallH, P.wall);
    // Submerged / tide-line dark stone plinth band (flush with fixed, never seaward!)
    place(0.08, 0.16, -0.65, 0.90, P.wallWet);
    // Teal coping cap (0..1.20 m inland, y = 0.85..0.99 matching swim.js traversal)
    place(COPING_W / 2, COPING_W, (WALL_TOP + COPING_TOP) / 2, COPING_TOP - WALL_TOP, P.coping);

    // Dual horizontal cream rails centred at 0.55 m inland, trimmed cleanly at corners
    let rLo = a0, rHi = a1;
    if (alongX) {
      if (Math.abs(a0 - bank.faceX) < 0.01 || Math.abs(a0 - bank.shoulder.x0) < 0.01) rLo += 0.55;
      if (Math.abs(a1 - bank.faceX) < 0.01 || Math.abs(a1 - bank.shoulder.x1) < 0.01) rHi -= 0.55;
    } else {
      if (Math.abs(a0 - bank.main.z0) < 0.01) rLo += 0.55;
      if (Math.abs(a1 - bank.main.z1) < 0.01 || Math.abs(a1 - bank.shoulder.z1) < 0.01) rHi -= 0.55;
    }
    place(0.55, 0.07, 1.40, 0.06, P.rail, rLo, rHi);
    place(0.55, 0.09, 1.80, 0.07, P.rail, rLo, rHi);

    // Rail posts every ~4.2 m along the uncut run
    const rLen = rHi - rLo;
    const steps = Math.max(1, Math.round(rLen / 4.2));
    for (let i = 1; i < steps; i++) {
      const a = rLo + (i / steps) * rLen;
      const cx = alongX ? a : fixed - nx * 0.55;
      const cz = alongX ? fixed - nz * 0.55 : a;
      addS(box(0.09, 0.86, 0.09, cx, 1.42, cz, P.rail));
    }
  }

  // 7c. Rising bridge cheek walls (`bank.cheeks`, sampled along spanY, thickness strictly under deck 44..62)
  const cheekEnds = [];
  const cheekT = 0.84;
  const cheekSegs = 8;
  for (const c of bank.cheeks) {
    const { a0, a1, fixed, nz } = c; // nz = -1 at z=44 (inland is +z), nz = +1 at z=62 (inland is -z)
    const cheekZ = fixed - nz * (cheekT / 2);
    const dx = (a1 - a0) / cheekSegs;
    const yStart = spanYFn(a0, 53), yEnd = spanYFn(a1, 53);
    cheekEnds.push({
      z: fixed, nz,
      start: [a0, yStart, fixed],
      end: [a1, yEnd, fixed],
    });

    for (let i = 0; i < cheekSegs; i++) {
      const x0 = a0 + i * dx, x1 = x0 + dx;
      const y0 = Math.max(0.0, spanYFn(x0, 53) - 0.28);
      const y1 = Math.max(0.0, spanYFn(x1, 53) - 0.28);
      const yBot = -0.35;
      // Shaped cheek panel rising cleanly from y = -0.35 to y0/y1 right under the bridge deck slab
      addS(shaped(dx, 1, cheekT, (x0 + x1) / 2, 0, cheekZ, P.girder, (lx, ly, lz) => [
        lx,
        ly < 0 ? yBot : (lx < 0 ? y0 : y1),
        lz,
      ]));
    }
    // Base concrete plinth & architectural pilasters where cheek height exceeds 1.1 m (strictly inside deck z)
    const pilPositions = [0.42, 0.62, 0.82, 0.96];
    for (const frac of pilPositions) {
      const px = west ? a0 + (a1 - a0) * frac : a1 - (a1 - a0) * frac;
      const topH = spanYFn(px, 53) - 0.34;
      if (topH > 1.1) {
        addS(box(0.62, topH, 0.14, px, topH / 2, fixed - nz * 0.08, P.pierDark));
      }
    }
    const plinthStart = west ? a0 + (a1 - a0) * 0.25 : a0;
    const plinthEnd = west ? a1 : a1 - (a1 - a0) * 0.25;
    addS(box(plinthEnd - plinthStart, 0.50, 0.16, (plinthStart + plinthEnd) / 2, 0.25, fixed - nz * 0.09, P.plinthStone));
  }

  // 7d. Four corner lights mounted inland on the coping (clear of paths, lots, swim-up, bay & pylons)
  const stepX = west ? bank.shoulder.x1 : bank.shoulder.x0;
  const cornerSpecs = [
    { id: `${bank.id}ChannelNorth`, x: bank.faceX - bank.dir * 0.60, z: bank.main.z0 + 0.60, yaw: west ? PI * 0.75 : -PI * 0.75 },
    { id: `${bank.id}ChannelSouth`, x: bank.faceX - bank.dir * 0.60, z: bank.main.z1 - 0.60, yaw: west ? PI * 0.25 : -PI * 0.25 },
    { id: `${bank.id}ShoulderCorner`, x: stepX - bank.dir * 0.60, z: bank.shoulder.z1 - 0.60, yaw: west ? PI * 0.25 : -PI * 0.25 },
    { id: `${bank.id}NorthMid`, x: west ? -450 : -330, z: bank.main.z0 + 0.60, yaw: PI },
  ];
  const lightPoints = [];
  for (const spec of cornerSpecs) {
    const lamp = halcyonCornerLight({
      bank: bank.id, id: spec.id, x: spec.x, y: COPING_TOP, z: spec.z, yaw: spec.yaw, aWin: useWin,
    });
    S.push(lamp.solid);
    N.push(lamp.neon);
    glows.push(...lamp.glows);
    pools.push(...lamp.pools);
    lightPoints.push(lamp.anchors.lightPoint);
  }

  const solid = merge(S);
  const neon = N.length ? merge(N) : emptyGeometry(false);
  const offsetX = world ? 0 : -(bank.main.x0 + bank.main.x1) / 2;
  const offsetZ = world ? 0 : -(bank.main.z0 + bank.shoulder.z1) / 2;
  if (offsetX || offsetZ) {
    solid.translate(offsetX, 0, offsetZ);
    neon.translate(offsetX, 0, offsetZ);
  }
  const shift3 = ([ax, ay, az]) => [ax + offsetX, ay, az + offsetZ];

  return {
    id: bank.id,
    district: bank.district,
    solid,
    neon,
    glows: glows.map(([gx, gy, gz, hex, size, base]) => [gx + offsetX, gy, gz + offsetZ, hex, size, base]),
    pools: pools.map((p) => ({ ...p, x: p.x + offsetX, z: p.z + offsetZ })),
    anchors: {
      quayEnds: quayEnds.map((q) => ({ ...q, start: shift3(q.start), end: shift3(q.end) })),
      cheekEnds: cheekEnds.map((c) => ({ ...c, start: shift3(c.start), end: shift3(c.end) })),
      openings: openingAnchors.map((o) => ({
        ...o, x0: o.x0 + offsetX, x1: o.x1 + offsetX, z: o.z + offsetZ, cx: o.cx + offsetX,
      })),
      lightPoints: lightPoints.map((lp) => ({ ...lp, x: lp.x + offsetX, z: lp.z + offsetZ })),
      swim: [bank.swim[0] + offsetX, 0, bank.swim[1] + offsetZ],
      bay: bank.bay,
    },
    bounds: geometryBounds(solid, neon),
    silhouette: [
      [bank.main.x0, bank.main.x1, bank.main.z0, bank.main.z1, 0.99, paveMain, 0],
      [bank.shoulder.x0, bank.shoulder.x1, bank.shoulder.z0, bank.shoulder.z1, 0.99, paveMain, 0],
    ],
  };
}

// ---------------------------------------------------------------------------
// 8. Bank & Full-Kit Composers (`buildHalcyonBank`, `buildHalcyonKit`)
//    Assemble a bank's quay + 3 envelopes into one solid + one neon geometry for HC5.
// ---------------------------------------------------------------------------
export function buildHalcyonBank(bankOrId, opts = {}) {
  const bank = resolveBank(bankOrId);
  const world = opts.world ?? true;
  const useWin = opts.aWin ?? (bank.district === 'key');

  const quay = buildHalcyonQuay(bank, { world: true, aWin: useWin, spanYFn: opts.spanYFn });
  const lots = bank.lots.map((l) => buildHalcyonLot(l, { world: true, aWin: useWin }));

  const solid = merge([quay.solid, ...lots.map((l) => l.solid)]);
  const neon = merge([quay.neon, ...lots.map((l) => l.neon)]);

  const offsetX = world ? 0 : -(bank.main.x0 + bank.main.x1) / 2;
  const offsetZ = world ? 0 : -(bank.main.z0 + bank.shoulder.z1) / 2;
  if (offsetX || offsetZ) {
    solid.translate(offsetX, 0, offsetZ);
    neon.translate(offsetX, 0, offsetZ);
  }
  const shift3 = ([ax, ay, az]) => [ax + offsetX, ay, az + offsetZ];

  const glows = [
    ...quay.glows,
    ...lots.flatMap((l) => l.glows),
  ].map(([gx, gy, gz, hex, size, base]) => [gx + offsetX, gy, gz + offsetZ, hex, size, base]);
  const pools = [
    ...quay.pools,
    ...lots.flatMap((l) => l.pools),
  ].map((p) => ({ ...p, x: p.x + offsetX, z: p.z + offsetZ }));

  const doors = lots.flatMap((l) => l.anchors.doors.map((d) => ({
    ...d, lotId: l.id, x: d.x + offsetX, z: d.z + offsetZ, outX: d.outX + offsetX, outZ: d.outZ + offsetZ,
  })));
  const lightPoints = [
    ...quay.anchors.lightPoints,
    ...lots.flatMap((l) => l.anchors.lightPoints),
  ].map((lp) => ({ ...lp, x: lp.x + offsetX, z: lp.z + offsetZ }));
  const roofs = lots.map((l) => ({
    lotId: l.id,
    x: l.anchors.roof.x + offsetX,
    y: l.anchors.roof.y,
    z: l.anchors.roof.z + offsetZ,
    x0: l.anchors.roof.x0 + offsetX,
    x1: l.anchors.roof.x1 + offsetX,
    z0: l.anchors.roof.z0 + offsetZ,
    z1: l.anchors.roof.z1 + offsetZ,
  }));

  const silBoxes = [...quay.silhouette, ...lots.map((l) => l.silhouette)]; // 2 quay + 3 buildings = 5 <= 6

  return {
    id: bank.id,
    district: bank.district,
    solid,
    neon,
    glows,
    pools,
    silBoxes,
    anchors: {
      doors,
      lightPoints,
      roofs,
      quayEnds: quay.anchors.quayEnds.map((q) => ({ ...q, start: shift3(q.start), end: shift3(q.end) })),
      cheekEnds: quay.anchors.cheekEnds.map((c) => ({ ...c, start: shift3(c.start), end: shift3(c.end) })),
      openings: quay.anchors.openings.map((o) => ({
        ...o, x0: o.x0 + offsetX, x1: o.x1 + offsetX, z: o.z + offsetZ, cx: o.cx + offsetX,
      })),
      swim: shift3(quay.anchors.swim),
      bay: bank.bay,
      lots: Object.fromEntries(lots.map((l) => [l.id, l.anchors])),
    },
    bounds: geometryBounds(solid, neon),
  };
}

export function buildHalcyonKit(opts = {}) {
  const west = buildHalcyonBank('west', opts);
  const east = buildHalcyonBank('east', opts);
  return { west, east, banks: [west, east] };
}
