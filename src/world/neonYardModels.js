// Procedural low-poly models for Otis's Neon Yard (Tradewind Docks, Solano Key) and custom home neon signs.
// House style: box / cyl / shaped / merge with vertex colours and no textures.
//
// Exports and approximate triangle counts:
//   buildNeonYardGeometry() -> { solid, neon, colliders, pools, anchors, tris }
//     - 1 merged solid BufferGeometry (~4,800 tris): corrugated glass-bending shelter, bending bench,
//       tube rack, transformer & switchboard cabinet, 3 breaker boxes, perimeter fence, crates, cables,
//       yard entry arch, and 9 weathered steel A-frames with sign backing silhouettes.
//     - 1 merged neon BufferGeometry (~3,400 tris, with vec2 attribute aSig = [row, sig]):
//       9 retired 1970s/80s neon signs (3 rows of 3), workshop roof marquee, bending-bench ribbon
//       burner flames & work-in-progress neon curve, switchboard pilot lamps, and entry arch trim.
//   buildHomeSignGeometry(shapeId, hexColor) -> BufferGeometry (~350-550 tris, with float attribute aGlow)
//     - Single merged mesh for a custom home sign (dark steel frame + mounting brackets + bent glass
//       neon sculpture in the player's chosen shape and colour).
//   SIGN_SHAPES, SIGN_COLORS, YARD_ROWS — shared metadata for world/neonYard.js and game/neonYard.js.
import * as THREE from 'three';
import { box, cyl, tint, merge, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

export const SIGN_SHAPES = [
  { id: 'skate', name: 'ROLLER SKATE', note: 'Eight wheels of glowing glass, bent to order.' },
  { id: 'flamingo', name: 'FLAMINGO', note: 'Long neck, bright coastal poise.' },
  { id: 'palm', name: 'PALM TREE', note: 'A curved trunk and five arched fronds.' },
  { id: 'bolt', name: 'LIGHTNING BOLT', note: 'High-voltage 1986, zero thunder.' },
  { id: 'cassette', name: 'CASSETTE TAPE', note: 'Side A forever. Twin spoked reels in glass.' },
  { id: 'moon', name: 'CRESCENT MOON', note: 'A late-night crescent and an atomic star.' },
  { id: 'beep', name: 'BEEP-86 LENS', note: 'A camera-bot lens and a warm tally light.' },
];

export const SIGN_COLORS = [
  { id: 'magenta', name: 'HOT MAGENTA', hex: '#ff2bd1', note: 'Classic Lumina Boulevard pink-magenta.' },
  { id: 'cyan', name: 'ELECTRIC CYAN', hex: '#18f0ff', note: 'Cool argon-mercury lagoon blue.' },
  { id: 'tangerine', name: 'TANGERINE', hex: '#ff6a3d', note: 'Warm pure-neon sunset orange.' },
  { id: 'gold', name: 'SUNSET GOLD', hex: '#ffe14a', note: 'Bright marquee butter-gold.' },
  { id: 'mint', name: 'LIME MINT', hex: '#6dff8a', note: 'Phosphor palm-frond green.' },
  { id: 'violet', name: 'ULTRAVIOLET', hex: '#b388ff', note: 'After-hours synth violet.' },
];

export const YARD_ROWS = [
  { id: 0, name: 'ROW 1 · OLD TOWN CLASSICS', color: '#ff2bd1', rgb: '255,64,210', z: -3.0 },
  { id: 1, name: 'ROW 2 · HARBOUR & HIGHWAY', color: '#ff6a3d', rgb: '255,126,64', z: 3.5 },
  { id: 2, name: 'ROW 3 · STARLIGHT ALLEY', color: '#18f0ff', rgb: '42,235,255', z: 10.0 },
];

const C = {
  ink: '#1f1a30',
  slate: '#353147',
  steel: '#6e7382',
  steelLt: '#9ca2b2',
  rust: '#8a523b',
  tin: '#88949e',
  tinDk: '#5f6a74',
  wood: '#8c603e',
  woodDk: '#573a25',
  concrete: '#b8b2a8',
  sandbag: '#c2ab86',
  copper: '#c87c4b',
  red: '#d93848',
  yellow: '#f2c744',
  teal: '#22a8a2',
  // Neon tube colours
  magenta: '#ff2bd1',
  pink: '#ff5fb4',
  cyan: '#18f0ff',
  tangerine: '#ff6a3d',
  gold: '#ffe14a',
  mint: '#6dff8a',
  violet: '#b388ff',
  coral: '#ff5a6e',
  flame: '#6be8ff',
  warm: '#ffd699',
};

const UP = new THREE.Vector3(0, 1, 0);
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _q = new THREE.Quaternion();

// Oriented rectangular glass tube segment between two 3D points (12 tris, crisp silhouette).
function tubeSeg(ax, ay, az, bx, by, bz, thick, hex) {
  _vA.set(ax, ay, az);
  _vB.set(bx, by, bz);
  _dir.subVectors(_vB, _vA);
  const len = _dir.length();
  if (len < 0.005) return box(thick, thick, thick, ax, ay, az, hex);
  const g = new THREE.BoxGeometry(thick, len + thick * 0.45, thick);
  _q.setFromUnitVectors(UP, _dir.normalize());
  g.applyQuaternion(_q);
  g.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  return tint(g, hex);
}

// Polyline of neon tube segments in local sign space (XY plane at depth z0).
function tubePath(out, pts, thick, hex, z0 = 0.08, closed = false) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    out.push(tubeSeg(a[0], a[1], z0, b[0], b[1], z0, thick, hex));
  }
  if (closed && pts.length > 2) {
    const a = pts[pts.length - 1], b = pts[0];
    out.push(tubeSeg(a[0], a[1], z0, b[0], b[1], z0, thick, hex));
  }
}

// Arc / ring of neon tube segments in local XY plane.
function tubeArc(out, cx, cy, rx, ry, a0, a1, steps, thick, hex, z0 = 0.08) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * (i / steps);
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  tubePath(out, pts, thick, hex, z0, false);
}

// Tag a neon geometry with vec2 aSig = (row, sig) so the single neon mesh can animate rows & flicker.
function tagSig(geo, row, sig) {
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { arr[i * 2] = row; arr[i * 2 + 1] = sig; }
  geo.setAttribute('aSig', new THREE.BufferAttribute(arr, 2));
  return geo;
}

// Transform a list of local-space geometries by tilt (around X), yaw (around Y), and world/yard offset.
function placeParts(list, out, x, y, z, yaw, tiltX = 0, tag = null) {
  for (const g of list) {
    if (tiltX) g.rotateX(tiltX);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    if (tag) tagSig(g, tag[0], tag[1]);
    out.push(g);
  }
}

// ---- Reusable neon shape library (centered on x = 0, y in [-h/2, +h/2], facing +Z) ----
// Used both for the retired yard signs AND for Otis's custom home signs!
function addShapeTubes(neonOut, shapeId, hex, scale = 1, z0 = 0.09, accent = null) {
  const T = 0.075 * scale;
  const P = (pts, col = hex, closed = false, dz = 0) =>
    tubePath(neonOut, pts.map(([x, y]) => [x * scale, y * scale]), T, col, z0 + dz, closed);
  const A = (cx, cy, rx, ry, a0, a1, n, col = hex, dz = 0) =>
    tubeArc(neonOut, cx * scale, cy * scale, rx * scale, ry * scale, a0, a1, n, T, col, z0 + dz);

  if (shapeId === 'skate') {
    const acc = accent || C.gold;
    const acc2 = accent || C.cyan;
    // Boot silhouette
    P([[-0.65, -0.35], [-0.62, 0.68], [-0.12, 0.68], [-0.08, 0.14], [0.55, 0.04], [0.78, -0.18], [0.76, -0.36], [-0.65, -0.36]], hex, false);
    // Sole plate
    P([[-0.66, -0.44], [0.76, -0.44]], acc2);
    // Laces
    P([[-0.06, 0.46], [0.16, 0.42]], acc);
    P([[-0.04, 0.30], [0.20, 0.26]], acc);
    // Four quad wheels
    for (const wx of [-0.46, -0.18, 0.24, 0.54]) A(wx, -0.62, 0.13, 0.13, 0, PI * 2, 7, acc2);
    // Speed streaks behind heel
    P([[-1.08, 0.25], [-0.78, 0.25]], acc);
    P([[-1.00, 0.0], [-0.76, 0.0]], acc);
  } else if (shapeId === 'flamingo') {
    const acc = accent || C.coral;
    // Oval body
    A(0.05, -0.02, 0.52, 0.30, -PI * 0.1, PI * 1.85, 10, hex);
    // S-curved neck + head + hooked beak
    P([[-0.38, 0.06], [-0.52, 0.36], [-0.36, 0.66], [-0.14, 0.72], [-0.02, 0.60]], hex);
    P([[-0.02, 0.60], [0.18, 0.52], [0.12, 0.40]], acc);
    // Wing arc
    A(0.10, -0.02, 0.32, 0.15, -PI * 0.75, PI * 0.1, 6, acc, 0.02);
    // Standing leg + bent second leg
    P([[0.04, -0.32], [0.04, -0.82]], acc);
    P([[0.22, -0.30], [0.42, -0.52], [0.10, -0.58]], acc);
  } else if (shapeId === 'palm') {
    const acc = accent || C.tangerine;
    // Curved trunk
    P([[-0.18, -0.78], [-0.08, -0.32], [0.06, 0.14], [0.02, 0.50]], acc);
    // Five arching fronds
    P([[0.02, 0.48], [-0.42, 0.66], [-0.82, 0.46]], hex);
    P([[0.02, 0.48], [-0.48, 0.34], [-0.78, 0.06]], hex);
    P([[0.02, 0.48], [0.44, 0.68], [0.84, 0.48]], hex);
    P([[0.02, 0.48], [0.50, 0.34], [0.80, 0.08]], hex);
    P([[0.02, 0.48], [0.02, 0.78], [0.24, 0.88]], hex);
    // Sunset horizon arc behind trunk
    A(0.0, -0.55, 0.65, 0.22, 0.15, PI - 0.15, 7, acc);
  } else if (shapeId === 'bolt') {
    const acc = accent || C.gold;
    // Bold 80s lightning bolt outline
    P([[0.18, 0.84], [-0.52, 0.06], [-0.06, 0.06], [-0.30, -0.84], [0.54, -0.02], [0.06, -0.02], [0.18, 0.84]], hex, false);
    // Inner charge spine
    P([[0.04, 0.56], [-0.24, 0.16], [0.20, -0.10], [-0.10, -0.52]], acc, false, 0.02);
  } else if (shapeId === 'cassette') {
    const acc = accent || C.cyan;
    // Outer shell
    P([[-0.86, -0.54], [0.86, -0.54], [0.86, 0.54], [-0.86, 0.54]], hex, true);
    // Top label bar
    P([[-0.70, 0.34], [0.70, 0.34]], acc);
    // Two tape reels
    A(-0.36, 0.02, 0.21, 0.21, 0, PI * 2, 8, acc);
    A(0.36, 0.02, 0.21, 0.21, 0, PI * 2, 8, acc);
    // Centre window bars
    P([[-0.12, 0.10], [0.12, 0.10]], hex);
    P([[-0.12, -0.06], [0.12, -0.06]], hex);
    // Bottom pinch trapezoid
    P([[-0.48, -0.54], [-0.36, -0.28], [0.36, -0.28], [0.48, -0.54]], acc);
  } else if (shapeId === 'moon') {
    const acc = accent || C.cyan;
    // Outer crescent curve + inner concave curve
    A(-0.08, 0.0, 0.72, 0.72, PI * 0.28, PI * 1.72, 10, hex);
    A(0.24, 0.05, 0.56, 0.56, PI * 0.45, PI * 1.55, 8, hex);
    // Four-point atomic starburst beside the crescent
    const sx = 0.46, sy = 0.20;
    P([[sx, sy - 0.34], [sx, sy + 0.34]], acc);
    P([[sx - 0.32, sy], [sx + 0.32, sy]], acc);
    P([[sx - 0.16, sy - 0.16], [sx + 0.16, sy + 0.16]], acc);
    P([[sx - 0.16, sy + 0.16], [sx + 0.16, sy - 0.16]], acc);
  } else if (shapeId === 'beep') {
    const acc = accent || C.coral;
    // BEEP-86 retro camera-bot head housing
    P([[-0.76, -0.48], [0.76, -0.48], [0.76, 0.52], [-0.76, 0.52]], hex, true);
    // Outer & inner camera lens rings
    A(0.0, 0.02, 0.38, 0.38, 0, PI * 2, 10, hex);
    A(0.0, 0.02, 0.18, 0.18, 0, PI * 2, 8, acc);
    // Top viewfinder ridge + red tally dot
    P([[-0.32, 0.52], [-0.24, 0.72], [0.24, 0.72], [0.32, 0.52]], hex);
    A(-0.52, 0.30, 0.09, 0.09, 0, PI * 2, 6, acc, 0.02);
  }
}

// ---- Retired sign builders (local space: bottom rests on y = 0, facing +Z) ----
// Each sign is mounted on a sturdy weathered steel A-frame trestle with sandbag/concrete feet.
function buildAFrame(solidOut, w, h) {
  const legH = h + 0.3;
  const footX = w * 0.44;
  // Twin front and rear angled steel A-frame legs
  for (const sx of [-footX, footX]) {
    solidOut.push(
      box(0.10, legH, 0.10, sx, legH * 0.49, 0.28, C.steel, -0.14),
      box(0.10, legH, 0.10, sx, legH * 0.49, -0.58, C.rust, 0.24),
      // Cross tie bar and concrete anchor foot
      box(0.09, 0.09, 0.96, sx, 0.52, -0.16, C.slate),
      box(0.42, 0.16, 0.56, sx, 0.08, -0.78, C.sandbag),
      box(0.36, 0.12, 0.42, sx, 0.06, 0.46, C.concrete),
    );
  }
  // Horizontal steel mounting rails and transformer box on the rear
  solidOut.push(
    box(w * 0.96, 0.10, 0.10, 0, h * 0.30, -0.04, C.steel),
    box(w * 0.96, 0.10, 0.10, 0, h * 0.76, -0.08, C.steel),
    box(0.56, 0.42, 0.34, 0, 0.62, -0.44, C.slate),
    box(0.12, 0.26, 0.12, 0.14, 0.92, -0.44, C.copper),
  );
}

// Backing silhouette tin + neon tubes for each of the 9 retired signs.
function buildRetiredSign(kind) {
  const S = [], N = [];
  if (kind === 'bowling') {
    // 1. Starlight Bowl: cracked bowling pin + ball
    buildAFrame(S, 3.0, 3.6);
    S.push(
      box(2.7, 2.9, 0.14, 0, 2.15, 0.0, C.ink),
      box(2.86, 0.12, 0.20, 0, 3.62, 0.0, C.steel),
      box(2.86, 0.12, 0.20, 0, 0.68, 0.0, C.steel),
    );
    // Tall bowling pin neon outline (centered at x = -0.35, y = 2.15)
    const pin = [
      [-0.72, 0.95], [-0.82, 1.55], [-0.66, 2.25], [-0.52, 2.65],
      [-0.58, 3.12], [-0.35, 3.38], [-0.12, 3.12], [-0.18, 2.65],
      [-0.04, 2.25], [0.12, 1.55], [0.02, 0.95],
    ];
    tubePath(N, pin, 0.085, C.warm, 0.11, true);
    // Twin red-magenta neck stripes
    tubePath(N, [[-0.55, 2.58], [-0.15, 2.58]], 0.08, C.magenta, 0.13);
    tubePath(N, [[-0.58, 2.38], [-0.12, 2.38]], 0.08, C.magenta, 0.13);
    // Bowling ball beside the pin + three finger holes
    tubeArc(N, 0.72, 1.55, 0.48, 0.48, 0, PI * 2, 10, 0.085, C.cyan, 0.11);
    for (const [fx, fy] of [[0.64, 1.72], [0.82, 1.70], [0.74, 1.54]]) {
      N.push(box(0.09, 0.09, 0.08, fx, fy, 0.12, C.gold));
    }
    // Starburst accent at top right
    tubePath(N, [[0.52, 2.95], [1.02, 2.95]], 0.07, C.gold, 0.11);
    tubePath(N, [[0.77, 2.70], [0.77, 3.20]], 0.07, C.gold, 0.11);
  } else if (kind === 'pelican') {
    // 2. Pelican Pier: giant humming pelican with big curved pouch bill
    buildAFrame(S, 3.6, 3.3);
    S.push(
      box(3.3, 2.5, 0.14, 0, 2.05, 0.0, '#18243a'),
      box(3.46, 0.12, 0.20, 0, 3.32, 0.0, C.teal),
      box(3.46, 0.12, 0.20, 0, 0.78, 0.0, C.teal),
    );
    // Sweeping wing & body
    tubeArc(N, -0.35, 1.85, 0.88, 0.46, -PI * 0.2, PI * 1.15, 10, 0.085, C.cyan, 0.11);
    tubePath(N, [[-1.18, 1.98], [-0.50, 2.05], [0.22, 1.72], [-0.95, 1.48]], 0.08, C.cyan, 0.11);
    // Neck, head crest & iconic huge pouch bill
    tubePath(N, [[0.25, 1.95], [0.35, 2.55], [0.62, 2.86], [0.32, 2.96]], 0.085, C.warm, 0.11);
    tubePath(N, [[0.62, 2.86], [1.46, 2.52], [1.26, 2.10], [0.68, 2.04], [0.46, 2.38]], 0.085, C.gold, 0.12);
    N.push(box(0.11, 0.11, 0.08, 0.56, 2.66, 0.13, C.magenta));
    // Two glowing wave ribbons below
    tubePath(N, [[-1.35, 1.10], [-0.65, 1.24], [0.05, 1.08], [0.75, 1.24], [1.35, 1.10]], 0.075, C.cyan, 0.11);
  } else if (kind === 'palm') {
    // 3. Palms Motel: crooked twin palm & sunset bar
    buildAFrame(S, 3.2, 3.5);
    S.push(
      box(2.9, 2.7, 0.14, 0, 2.15, 0.0, '#241736'),
      box(3.04, 0.12, 0.20, 0, 3.52, 0.0, C.coral),
    );
    const localN = [];
    addShapeTubes(localN, 'palm', C.mint, 1.35, 0.11, C.tangerine);
    placeParts(localN, N, 0, 2.15, 0, 0, 0);
    // Outer deco border
    tubePath(N, [[-1.32, 0.94], [1.32, 0.94], [1.32, 3.36], [-1.32, 3.36]], 0.07, C.gold, 0.10, true);
  } else if (kind === 'arrow') {
    // 4. OPEN 25 HRS — buzzing mid-century boomerang arrow (the sputtering repairable sign!)
    buildAFrame(S, 3.8, 3.1);
    S.push(
      shaped(3.6, 1.55, 0.16, 0, 2.10, 0.0, '#2a182e', (lx, ly, lz) => [lx + (lx > 0 ? 0.35 : 0), ly * (lx > 0.8 ? 0.65 : 1), lz]),
      box(3.75, 0.14, 0.22, 0, 1.25, 0.0, C.rust),
    );
    // Giant neon arrow outline pointing right
    tubePath(N, [
      [-1.58, 1.62], [0.58, 1.62], [0.58, 1.22], [1.74, 2.10],
      [0.58, 2.98], [0.58, 2.58], [-1.58, 2.58], [-1.24, 2.10],
    ], 0.095, C.tangerine, 0.12, true);
    // Inner glowing "25" chevron & pulsing bars
    tubePath(N, [[-0.95, 2.34], [-0.45, 2.34], [-0.45, 2.10], [-0.95, 2.10], [-0.95, 1.84], [-0.45, 1.84]], 0.08, C.gold, 0.14);
    tubePath(N, [[0.24, 2.34], [-0.22, 2.34], [-0.22, 2.10], [0.24, 2.10], [0.24, 1.84], [-0.22, 1.84]], 0.08, C.gold, 0.14);
    // Arrowhead inner chevron
    tubePath(N, [[0.82, 2.46], [1.34, 2.10], [0.82, 1.74]], 0.08, C.cyan, 0.14);
  } else if (kind === 'rocket') {
    // 5. Sunset Drive-In: retro atomic rocket & exhaust zigzag
    buildAFrame(S, 3.1, 3.6);
    S.push(
      box(2.7, 2.8, 0.14, 0, 2.15, 0.0, '#161b34'),
      box(2.84, 0.12, 0.20, 0, 3.56, 0.0, C.steelLt),
    );
    // Rocket fuselage & nosecone
    tubePath(N, [[-0.36, 1.48], [-0.42, 2.42], [0.0, 3.36], [0.42, 2.42], [0.36, 1.48]], 0.09, C.cyan, 0.11, true);
    // Swept side fins
    tubePath(N, [[-0.40, 2.04], [-0.98, 1.42], [-0.36, 1.48]], 0.085, C.magenta, 0.11);
    tubePath(N, [[0.40, 2.04], [0.98, 1.42], [0.36, 1.48]], 0.085, C.magenta, 0.11);
    // Porthole window
    tubeArc(N, 0.0, 2.38, 0.20, 0.20, 0, PI * 2, 8, 0.08, C.gold, 0.13);
    // Exhaust flame zigzag
    tubePath(N, [[-0.22, 1.42], [-0.36, 1.05], [0.0, 1.24], [0.0, 0.84], [0.36, 1.05], [0.22, 1.42]], 0.08, C.tangerine, 0.12);
  } else if (kind === 'flamingo') {
    // 6. Flamingo Lounge: classic pink neon flamingo
    buildAFrame(S, 3.1, 3.4);
    S.push(
      box(2.8, 2.6, 0.14, 0, 2.08, 0.0, '#28142b'),
      box(2.94, 0.12, 0.20, 0, 3.40, 0.0, C.pink),
    );
    const localN = [];
    addShapeTubes(localN, 'flamingo', C.magenta, 1.35, 0.11, C.coral);
    placeParts(localN, N, 0, 2.08, 0, 0, 0);
    tubePath(N, [[-1.24, 0.90], [1.24, 0.90]], 0.075, C.cyan, 0.11);
  } else if (kind === 'cassette') {
    // 7. Wave 86: giant glowing mixtape cassette
    buildAFrame(S, 3.5, 3.1);
    S.push(
      box(3.2, 2.2, 0.14, 0, 1.98, 0.0, '#1c1538'),
      box(3.36, 0.12, 0.20, 0, 3.10, 0.0, C.violet),
    );
    const localN = [];
    addShapeTubes(localN, 'cassette', C.violet, 1.55, 0.11, C.cyan);
    placeParts(localN, N, 0, 1.98, 0, 0, 0);
  } else if (kind === 'moon') {
    // 8. Tidewater: crescent moon & atomic starburst
    buildAFrame(S, 3.2, 3.3);
    S.push(
      box(2.9, 2.5, 0.14, 0, 2.05, 0.0, '#141936'),
      box(3.04, 0.12, 0.20, 0, 3.32, 0.0, C.gold),
    );
    const localN = [];
    addShapeTubes(localN, 'moon', C.gold, 1.35, 0.11, C.cyan);
    placeParts(localN, N, 0, 2.05, 0, 0, 0);
  } else {
    // 9. Roller Rink: giant quad roller skate
    buildAFrame(S, 3.4, 3.3);
    S.push(
      box(3.1, 2.5, 0.14, 0, 2.05, 0.0, '#241434'),
      box(3.24, 0.12, 0.20, 0, 3.32, 0.0, C.magenta),
    );
    const localN = [];
    addShapeTubes(localN, 'skate', C.magenta, 1.32, 0.11, C.gold);
    placeParts(localN, N, 0.08, 2.15, 0, 0, 0);
  }
  return { S, N };
}

// ---- Corrugated workshop shelter, glass-bending bench, and roof marquee ----
function buildWorkshop(S, N) {
  // Shelter spans lx in [-10.2, -1.2], lz in [-15.8, -8.4], eaves at 3.25 m rising to 3.95 m
  const cx = -5.7, cz = -12.1, w = 9.0, d = 7.4;
  // Concrete work slab (3 cm high so it stands clear of y = 0)
  S.push(box(w + 0.6, 0.06, d + 0.6, cx, 0.03, cz, '#5b5666'));
  // Six steel corner & mid roof posts
  for (const px of [-10.0, -5.7, -1.4]) {
    S.push(
      box(0.18, 3.92, 0.18, px, 1.96, -15.6, C.steel),
      box(0.18, 3.30, 0.18, px, 1.65, -8.6, C.steel),
    );
  }
  // Back corrugated tin wall (north) and west side wall (open on south & east so players walk right in)
  S.push(
    box(w, 3.85, 0.14, cx, 1.93, -15.65, C.tin),
    box(0.14, 3.55, d, -10.12, 1.78, cz, C.tinDk),
  );
  // Corrugation ribs on back & side walls
  for (let rx = -9.6; rx <= -1.8; rx += 0.9) S.push(box(0.12, 3.75, 0.06, rx, 1.90, -15.54, C.tinDk));
  for (let rz = -15.0; rz <= -9.2; rz += 0.9) S.push(box(0.06, 3.45, 0.12, -10.02, 1.75, rz, C.tin));
  // Sloped corrugated tin roof (higher at back -Z, lower at front +Z: eaves 3.30 m >= 3.0 m scale standard)
  S.push(box(w + 0.8, 0.14, d + 0.8, cx, 3.62, cz, C.tin, 0.09));
  for (let rx = -9.8; rx <= -1.6; rx += 1.05) {
    S.push(box(0.10, 0.08, d + 0.7, rx, 3.70, cz, C.tinDk, 0.09));
  }
  // Steel roof fascia trim
  S.push(box(w + 0.9, 0.22, 0.12, cx, 3.30, -8.25, C.teal));

  // Workshop roof neon marquee (always lit, aSig = [-1, 0])
  S.push(
    box(5.6, 1.35, 0.18, cx, 4.35, -8.35, C.ink),
    box(0.14, 1.10, 0.14, cx - 2.3, 3.80, -8.35, C.steel),
    box(0.14, 1.10, 0.14, cx + 2.3, 3.80, -8.35, C.steel),
  );
  const mN = [];
  // Neon border rectangle + lightning emblem + glowing tube wave on roof marquee
  tubePath(mN, [[-2.62, -0.54], [2.62, -0.54], [2.62, 0.54], [-2.62, 0.54]], 0.08, C.cyan, 0.13, true);
  tubePath(mN, [[-2.10, 0.0], [-1.55, 0.34], [-1.00, -0.30], [-0.45, 0.34], [0.10, -0.30], [0.65, 0.34]], 0.08, C.magenta, 0.14);
  tubePath(mN, [[1.35, 0.42], [1.02, 0.02], [1.28, 0.02], [1.14, -0.42], [1.62, -0.02], [1.34, -0.02], [1.35, 0.42]], 0.08, C.gold, 0.14);
  // Warm under-canopy strip light
  mN.push(box(6.4, 0.07, 0.08, 0, -1.20, -1.6, C.warm));
  placeParts(mN, N, cx, 4.35, -8.35, 0, 0, [-1, 0]);

  // Glass-bending bench (centered at lx = -6.8, lz = -12.6)
  const bx = -6.8, bz = -12.6;
  S.push(
    box(3.4, 0.14, 1.35, bx, 0.94, bz, C.wood),
    box(3.2, 0.08, 1.15, bx, 0.32, bz, C.woodDk),
    // Bench legs
    box(0.12, 0.92, 0.12, bx - 1.55, 0.46, bz - 0.55, C.slate),
    box(0.12, 0.92, 0.12, bx + 1.55, 0.46, bz - 0.55, C.slate),
    box(0.12, 0.92, 0.12, bx - 1.55, 0.46, bz + 0.55, C.slate),
    box(0.12, 0.92, 0.12, bx + 1.55, 0.46, bz + 0.55, C.slate),
    // Ribbon gas burner manifold + brass regulator + vacuum pump under bench
    box(0.95, 0.16, 0.24, bx - 0.65, 1.09, bz - 0.18, C.steel),
    cyl(0.08, 0.10, 0.24, 6, bx - 1.25, 1.12, bz - 0.18, C.copper),
    cyl(0.24, 0.24, 0.85, 8, bx - 2.15, 0.45, bz - 0.2, C.teal),     // neon gas tank
    cyl(0.24, 0.24, 0.85, 8, bx - 2.15, 0.45, bz + 0.35, C.coral),   // argon gas tank
    box(0.68, 0.44, 0.46, bx + 0.9, 0.58, bz, C.slate),              // bombarder transformer
    // Vertical glass-tube storage rack against back wall
    box(2.4, 0.10, 0.42, -3.5, 0.92, -15.1, C.wood),
    box(2.4, 0.10, 0.42, -3.5, 1.82, -15.1, C.wood),
    box(0.10, 2.20, 0.10, -4.65, 1.10, -15.1, C.steel),
    box(0.10, 2.20, 0.10, -2.35, 1.10, -15.1, C.steel),
  );
  // Glowing blue-white ribbon burner flames + glowing work-in-progress bent neon loop on the jig + spare tubes
  const bN = [];
  for (let i = 0; i < 6; i++) {
    bN.push(box(0.06, 0.14, 0.06, bx - 1.02 + i * 0.15, 1.24, bz - 0.18, C.flame));
  }
  // Work-in-progress curved neon tube resting flat on the bending bench jig (y = 1.05)
  bN.push(
    tubeSeg(bx + 0.12, 1.05, bz + 0.24, bx + 0.46, 1.05, bz - 0.18, 0.055, C.magenta),
    tubeSeg(bx + 0.46, 1.05, bz - 0.18, bx + 0.86, 1.05, bz + 0.22, 0.055, C.magenta),
    tubeSeg(bx + 0.86, 1.05, bz + 0.22, bx + 1.24, 1.05, bz - 0.14, 0.055, C.cyan),
  );
  // Coloured raw glass rods leaning in the back rack
  const rodCols = [C.magenta, C.cyan, C.tangerine, C.gold, C.mint, C.violet];
  rodCols.forEach((col, i) => {
    bN.push(box(0.045, 2.15, 0.045, -4.35 + i * 0.34, 1.15, -15.05, col));
  });
  for (const g of bN) N.push(tagSig(g, -1, 0));
}

// ---- Main transformer cabinet + 3 row breaker switches + cable troughs ----
function buildSwitchboard(S, N) {
  // Main transformer cabinet on the north-east side of the aisle (lx = 8.4, lz = -8.6)
  const tx = 8.4, tz = -8.6;
  S.push(
    box(1.75, 2.25, 1.25, tx, 1.13, tz, C.slate),
    box(1.88, 0.14, 1.38, tx, 2.28, tz, C.steel),
    // Cooling fins + ceramic insulators + copper busbars on top
    box(0.14, 1.5, 1.0, tx - 0.92, 1.1, tz, C.steel),
    box(0.14, 1.5, 1.0, tx + 0.92, 1.1, tz, C.steel),
    cyl(0.12, 0.14, 0.38, 6, tx - 0.45, 2.52, tz, C.concrete),
    cyl(0.12, 0.14, 0.38, 6, tx, 2.52, tz, C.concrete),
    cyl(0.12, 0.14, 0.38, 6, tx + 0.45, 2.52, tz, C.concrete),
    box(1.2, 0.06, 0.06, tx, 2.74, tz, C.copper),
    // Heavy steel cable trough connecting transformer to all 3 breaker pedestals
    box(0.32, 0.14, 20.0, 8.4, 0.07, 1.2, C.slate),
  );
  N.push(tagSig(box(0.14, 0.14, 0.06, tx - 0.4, 1.85, tz + 0.64, C.gold), -1, 0));
  N.push(tagSig(box(0.14, 0.14, 0.06, tx, 1.85, tz + 0.64, C.mint), -1, 0));

  // 3 individual breaker switch pedestals along lx = 7.8, aligned with the 3 sign rows
  YARD_ROWS.forEach((row, i) => {
    const bx = 7.8, bz = row.z;
    // Steel stanchion posts + heavy NEMA breaker box + big red/yellow knife-switch handle
    S.push(
      box(0.12, 1.65, 0.12, bx, 0.83, bz - 0.34, C.steel),
      box(0.12, 1.65, 0.12, bx, 0.83, bz + 0.34, C.steel),
      box(0.46, 0.92, 0.82, bx, 1.26, bz, C.slate),
      box(0.52, 0.10, 0.88, bx, 1.74, bz, C.steelLt),
      // Breaker handle facing west (-X, into the yard) and east (+X, from entry)
      box(0.16, 0.08, 0.36, bx - 0.28, 1.24, bz, C.red),
      box(0.10, 0.34, 0.08, bx - 0.34, 1.38, bz - 0.16, C.yellow),
      box(0.10, 0.34, 0.08, bx - 0.34, 1.38, bz + 0.16, C.yellow),
      // Conduit feeding west from the breaker straight to its row of signs
      box(16.0, 0.08, 0.12, -0.4, 0.04, bz - 0.45, C.ink),
    );
    // Pilot lamp bar on top of each breaker box (aSig = [rowIndex, -1] so it flips immediately!)
    N.push(
      tagSig(box(0.10, 0.16, 0.62, bx - 0.24, 1.58, bz, row.color), i, -1),
      tagSig(box(0.10, 0.16, 0.62, bx + 0.24, 1.58, bz, row.color), i, -1),
      tagSig(box(0.22, 0.18, 0.22, bx, 1.88, bz, row.color), i, -1),
    );
  });
}

// ---- Perimeter yard fence, east entry neon arch, crates & spare drums ----
function buildPerimeterAndProps(S, N) {
  // Low industrial post-and-rail fence framing north (lz = -16.8), west (lx = -11.8), and south (lz = 16.8)
  const fenceSeg = (x0, z0, x1, z1) => {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
    const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
    S.push(
      box(0.08, 0.08, len, mx, 1.12, mz, C.steel, 0, yaw),
      box(0.07, 0.07, len, mx, 0.58, mz, C.steel, 0, yaw),
      box(0.14, 0.18, len, mx, 0.09, mz, C.concrete, 0, yaw),
    );
    const posts = Math.max(2, Math.round(len / 3.8));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      S.push(box(0.11, 1.32, 0.11, x0 + dx * t, 0.66, z0 + dz * t, C.slate));
    }
  };
  fenceSeg(-11.8, -16.6, 11.4, -16.6);     // north fence
  fenceSeg(-11.8, -16.6, -11.8, 16.6);     // west fence (parallel to overpass)
  fenceSeg(-11.8, 16.6, -3.5, 16.6);       // south-west fence (gap at -3.5..+3.5 for quay walk)
  fenceSeg(3.5, 16.6, 11.4, 16.6);         // south-east fence
  fenceSeg(11.4, -16.6, 11.4, -5.5);       // east-north wing (open 12 m gate facing Dockside Road)
  fenceSeg(11.4, 6.5, 11.4, 16.6);         // east-south wing

  // East entry gantry arch over Dockside Road entrance (lx = 11.4, lz = -5.5..+6.5 -> open clearance 4.2 m!)
  const ax = 11.4, az0 = -5.5, az1 = 6.5, azm = (az0 + az1) * 0.5;
  S.push(
    box(0.32, 4.6, 0.32, ax, 2.3, az0, C.slate),
    box(0.32, 4.6, 0.32, ax, 2.3, az1, C.slate),
    box(0.42, 0.55, 12.4, ax, 4.65, azm, C.ink),
    box(0.46, 0.12, 12.6, ax, 4.96, azm, C.teal),
  );
  // Always-on neon rim along both faces of the entry arch (draws players in from Dockside Road at night!)
  N.push(
    tagSig(box(0.08, 0.10, 12.1, ax + 0.24, 4.50, azm, C.magenta), -1, 0),
    tagSig(box(0.08, 0.10, 12.1, ax - 0.24, 4.50, azm, C.magenta), -1, 0),
    tagSig(box(0.08, 0.10, 12.1, ax + 0.24, 4.82, azm, C.cyan), -1, 0),
    tagSig(box(0.08, 0.10, 12.1, ax - 0.24, 4.82, azm, C.cyan), -1, 0),
    tagSig(box(0.10, 3.6, 0.10, ax + 0.18, 2.4, az0, C.gold), -1, 0),
    tagSig(box(0.10, 3.6, 0.10, ax + 0.18, 2.4, az1, C.gold), -1, 0),
  );

  // Stacked crates, salvaged oil drums & spare transformer reels in corners (clear of walkways)
  S.push(
    box(1.3, 1.0, 1.3, 4.2, 0.50, -14.4, C.wood, 0, 0.18),
    box(1.0, 0.85, 1.0, 5.7, 0.42, -14.7, C.woodDk, 0, -0.22),
    box(0.85, 0.72, 0.85, 4.4, 1.36, -14.4, C.wood, 0, -0.35),
    cyl(0.34, 0.34, 0.96, 8, 2.2, 0.48, -14.6, C.rust),
    cyl(0.34, 0.34, 0.96, 8, 1.35, 0.48, -14.9, C.teal),
    // Spare wire spool near the switchboard
    cyl(0.58, 0.58, 0.10, 10, 9.6, 0.05, -13.2, C.wood),
    cyl(0.36, 0.36, 0.62, 8, 9.6, 0.41, -13.2, C.copper),
    cyl(0.58, 0.58, 0.10, 10, 9.6, 0.76, -13.2, C.wood),
  );
}

// ---- Complete Neon Yard geometry builder (local space centred at origin) ----
export function buildNeonYardGeometry() {
  const S = [], N = [];

  buildWorkshop(S, N);
  buildSwitchboard(S, N);
  buildPerimeterAndProps(S, N);

  // 9 retired signs in 3 rows of 3 (each angled organically on its steel A-frame)
  const SIGN_LAYOUT = [
    // Row 0 (lz = -3.0)
    { row: 0, sig: 0, kind: 'bowling',  x: -8.0, z: -3.0, yaw: 0.14,  tilt: -0.05, pool: '255,64,210' },
    { row: 0, sig: 1, kind: 'pelican',  x: -2.4, z: -3.1, yaw: -0.08, tilt: -0.04, pool: '42,235,255' },
    { row: 0, sig: 2, kind: 'palm',     x: 3.1,  z: -2.9, yaw: -0.18, tilt: -0.06, pool: '110,255,140' },
    // Row 1 (lz = +3.5) — 'arrow' carries sig = 9 (the sputtering sign you can tap or zap!)
    { row: 1, sig: 9, kind: 'arrow',    x: -7.9, z: 3.6,  yaw: 0.10,  tilt: -0.04, pool: '255,118,58', sputter: true },
    { row: 1, sig: 1, kind: 'rocket',   x: -2.2, z: 3.4,  yaw: -0.06, tilt: -0.05, pool: '42,235,255' },
    { row: 1, sig: 2, kind: 'flamingo', x: 3.2,  z: 3.6,  yaw: -0.14, tilt: -0.04, pool: '255,64,185' },
    // Row 2 (lz = +10.0)
    { row: 2, sig: 0, kind: 'cassette', x: -8.0, z: 10.0, yaw: 0.12,  tilt: -0.05, pool: '180,120,255' },
    { row: 2, sig: 1, kind: 'moon',     x: -2.3, z: 10.2, yaw: -0.05, tilt: -0.04, pool: '255,225,74' },
    { row: 2, sig: 2, kind: 'skate',    x: 3.2,  z: 9.9,  yaw: -0.16, tilt: -0.05, pool: '255,64,210' },
  ];

  const colliders = [
    // Shelter rear & west walls + bending bench + gas tanks
    { x: -5.7, z: -15.65, w: 9.2, d: 0.5, h: 3.9, tag: 'shelterWall' },
    { x: -10.12, z: -12.1, w: 0.5, d: 7.6, h: 3.6, tag: 'shelterSide' },
    { x: -6.8, z: -12.6, w: 3.6, d: 1.5, h: 1.3, tag: 'bench' },
    { x: -8.95, z: -12.5, w: 0.7, d: 1.2, h: 1.0, tag: 'tanks' },
    // Main transformer + crates + arch posts
    { x: 8.4, z: -8.6, w: 2.0, d: 1.5, h: 2.8, tag: 'transformer' },
    { x: 4.9, z: -14.5, w: 3.2, d: 1.6, h: 1.8, tag: 'crates' },
    { x: 9.6, z: -13.2, w: 1.3, d: 1.3, h: 0.9, tag: 'spool' },
    { x: 11.4, z: -5.5, w: 0.5, d: 0.5, h: 4.8, tag: 'archPost' },
    { x: 11.4, z: 6.5, w: 0.5, d: 0.5, h: 4.8, tag: 'archPost' },
    // Perimeter fences
    { x: -0.2, z: -16.6, w: 23.4, d: 0.35, h: 1.3, tag: 'fence' },
    { x: -11.8, z: 0.0, w: 0.35, d: 33.4, h: 1.3, tag: 'fence' },
    { x: -7.65, z: 16.6, w: 8.5, d: 0.35, h: 1.3, tag: 'fence' },
    { x: 7.45, z: 16.6, w: 8.1, d: 0.35, h: 1.3, tag: 'fence' },
    { x: 11.4, z: -11.05, w: 0.35, d: 11.1, h: 1.3, tag: 'fence' },
    { x: 11.4, z: 11.55, w: 0.35, d: 10.1, h: 1.3, tag: 'fence' },
  ];

  // Breaker box colliders
  for (const row of YARD_ROWS) {
    colliders.push({ x: 7.8, z: row.z, w: 0.65, d: 1.0, h: 1.9, tag: 'breaker' });
  }

  // Light pools (for lamplight.js / K.lampMap): always-on workshop + arch + switchable row pools
  const pools = [
    { row: -1, x: -5.7, z: -11.2, r: 9.5, a: 0.52, rgb: '255,196,130' },
    { row: -1, x: 11.2, z: 0.5, r: 8.2, a: 0.36, rgb: '255,64,210' },
  ];

  let sputterLocal = null;
  for (const s of SIGN_LAYOUT) {
    const built = buildRetiredSign(s.kind);
    placeParts(built.S, S, s.x, 0, s.z, s.yaw, s.tilt);
    placeParts(built.N, N, s.x, 0, s.z, s.yaw, s.tilt, [s.row, s.sig]);
    colliders.push({ x: s.x, z: s.z, w: 3.4, d: 1.4, h: 3.6, tag: 'sign:' + s.kind });
    pools.push({ row: s.row, x: s.x, z: s.z + 1.2, r: 7.4, a: 0.42, rgb: s.pool });
    if (s.sputter) sputterLocal = { x: s.x, y: 2.1, z: s.z, kind: s.kind };
  }

  const solid = merge(S);
  const neon = merge(N);
  const solidTris = solid.attributes.position.count / 3;
  const neonTris = neon.attributes.position.count / 3;

  return {
    solid,
    neon,
    colliders,
    pools,
    anchors: {
      otis: { x: -4.1, y: 0.06, z: -10.8, yaw: 0.62 },
      otisTalk: { x: -3.2, z: -9.5 },
      breakers: YARD_ROWS.map((r) => ({ row: r.id, name: r.name, x: 7.8, z: r.z, standX: 6.4, standZ: r.z })),
      sputter: sputterLocal,
      entry: { x: 11.4, z: 0.5 },
    },
    tris: { solid: solidTris, neon: neonTris, total: solidTris + neonTris },
  };
}

// ---- Custom home neon sign (1 single merged mesh with per-vertex aGlow: 0 = frame, 1 = neon glass) ----
// Origin is at the bottom-centre of the mounting bracket; front faces +Z. Width ~2.8 m, height ~2.2 m.
export function buildHomeSignGeometry(shapeId, hexColor) {
  const S = [], N = [];
  // Dark steel oval/rectangular backing frame + mounting stanchions
  S.push(
    box(2.75, 2.05, 0.12, 0, 1.32, -0.02, C.ink),
    box(2.88, 0.10, 0.16, 0, 2.38, -0.02, C.slate),
    box(2.88, 0.10, 0.16, 0, 0.26, -0.02, C.slate),
    box(0.10, 2.16, 0.16, -1.40, 1.32, -0.02, C.slate),
    box(0.10, 2.16, 0.16, 1.40, 1.32, -0.02, C.slate),
    // Twin vertical mounting feet + rear wall-bracket bars (works on roofs AND balconies!)
    box(0.12, 0.42, 0.12, -0.82, 0.14, -0.04, C.steel),
    box(0.12, 0.42, 0.12, 0.82, 0.14, -0.04, C.steel),
    box(0.10, 0.10, 0.52, -0.82, 0.85, -0.32, C.steel),
    box(0.10, 0.10, 0.52, 0.82, 0.85, -0.32, C.steel),
    box(0.42, 0.30, 0.20, 0, 0.55, -0.18, C.slate), // mini transformer box
  );

  // Outer glowing border tube + chosen neon shape on the front (+Z) face
  const rawN = [];
  tubePath(rawN, [[-1.28, -0.90], [1.28, -0.90], [1.28, 0.90], [-1.28, 0.90]], 0.055, hexColor, 0.08, true);
  addShapeTubes(rawN, shapeId, hexColor, 0.92, 0.12, hexColor);
  placeParts(rawN, N, 0, 1.32, 0, 0, 0);

  const tagGlow = (list, val) => list.map((g) => {
    const n = g.attributes.position.count;
    g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(val), 1));
    return g;
  });

  return merge([...tagGlow(S, 0), ...tagGlow(N, 1)]);
}
