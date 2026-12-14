/**
 * Neon Coast — 80s Street Props Pack (A3, gaps only)
 *
 * Original procedural low-poly 1980s coastal street furniture filling gaps not
 * already drawn in `src/world/props.js` (collider registry only),
 * `src/world/details.js`, `src/world/streetscape.js`, or `src/world/loose.js`.
 *
 * Skipped (already drawn in details.js / streetscape.js / loose.js):
 * - Enclosed glass phone booth, newspaper dispenser box, Coolwave & Snaxx 24
 *   vending machines, flat-canopy bus shelter, A-frame sandwich board, benches,
 *   trash bins, traffic cones, café tables/chairs, potted plants, raised planters,
 *   4-hoop bike racks, wooden crates, beach balls, alley dumpsters & bin bags.
 *
 * Conventions:
 * - Units in metres. Every prop stands on y = 0, centred on (x = 0, z = 0),
 *   with its front facing +Z.
 * - Pure `#ffffff` is reserved for per-instance repainting and is not used on
 *   fixed-colour surfaces; warm off-whites (`#fbf7f0`, `#f0ecf2`, `#e9f1f7`)
 *   are used instead.
 * - Emissive night elements are exported as matching `...Glow(seed)` functions.
 * - Determinism: every builder accepts `(seed = 0)`; identical seeds produce
 *   identical geometry.
 * - Budget: ≤ 800 triangles per prop (solid + glow combined).
 * - Uses only house helpers (`box`, `cyl`, `merge`, `rng`, `PI`, `shaped`).
 *
 * Export                                | Max Size (W × H × D m) | Exact Tris (solid + glow) | Budget
 * --------------------------------------|------------------------|---------------------------|-------
 * parkingMeter                          | 0.50 × 1.44 × 0.23     | 300–532                   | ≤ 800
 * outdoorArcade (+Glow)                 | 0.79 × 1.88 × 0.87     | 420–564 + 84 = 504–648    | ≤ 800
 * streetFoodCart (+Glow)                | 1.93 × 2.48 × 1.18     | 628 + 72 = 700            | ≤ 800
 * utilityPole                           | 4.42 × 8.55 × 0.54     | 544–764                   | ≤ 800
 * skateboardRail                        | 2.65 × 0.52 × 0.53     | 140–276                   | ≤ 800
 * coastalMailbox                        | 1.11 × 1.29 × 0.56     | 256–512                   | ≤ 800
 * hydrantVariant                        | 1.05 × 0.93 × 0.50     | 396–652                   | ≤ 800
 * pedestalPayphone (+Glow)              | 1.18 × 2.18 × 0.61     | 188–388 + 36–72 = 224–460 | ≤ 800
 * vhsDropBox (+Glow)                    | 0.98 × 1.56 × 0.83     | 256 + 36 = 292            | ≤ 800
 * utilityCabinet (+Glow)                | 1.30 × 1.68 × 0.74     | 268–304 + 36 = 304–340    | ≤ 800
 * iceMerchandiser (+Glow)               | 1.71 × 1.61 × 0.90     | 180–216 + 36 = 216–252    | ≤ 800
 * crosswalkPost (+Glow)                 | 0.78 × 3.01 × 0.78     | 308–476 + 24–60 = 332–536 | ≤ 800
 */

import { box, cyl, merge, rng, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

// ---------------------------------------------------------------------------
// Palette (80s Neon Coast pastels, weathered street metals, coastal creams)
// Avoids pure `#ffffff` so static merged props never trigger repaint shaders.
// ---------------------------------------------------------------------------
const CREAM = '#fbf7f0';
const OFFWHITE = '#f0ecf2';
const FROST = '#e6f3f8';
const STEEL = '#b2b8c6';
const STEEL_LT = '#cfd6e2';
const STEEL_DK = '#686f80';
const CHROME = '#dde4ef';
const IRON = '#2a2838';
const INK = '#1c182c';
const DARK = '#3a344c';
const RUBBER = '#181720';
const CONCRETE = '#cdc6bc';
const CONCRETE_DK = '#a59e94';
const WOOD = '#8a6242';
const WOOD_DK = '#5c3f2a';
const WOOD_LT = '#b1845b';
const GLASS = '#244b66';
const GLASS_LT = '#93cde0';
const GLASS_INS = '#62b8be';
const BRASS = '#d4aa4c';
const TEAL = '#1ec7be';
const TEAL_DEEP = '#168f8b';
const MINT = '#7fe3c4';
const CORAL = '#ff576e';
const PINK = '#ff4fa8';
const NEON_PINK = '#ff2bd1';
const NEON_CYAN = '#18f0ff';
const NEON_GOLD = '#ffe14a';
const NEON_LIME = '#8dff5a';
const NEON_ORANGE = '#ff7638';
const GOLD = '#ffd24c';
const AMBER = '#ffaa38';
const NAVY = '#233b6e';
const ROYAL = '#2e63b0';
const PURPLE = '#6f42c1';
const RED = '#e23a44';
const GREEN = '#2fa363';

// Deterministic helpers from a prop-salted seed
function seeded(salt, seed = 0) {
  const s = (((seed | 0) * 2654435761) ^ salt) >>> 0;
  return rng(s || 1);
}
const pick = (r, list) => list[Math.floor(r() * list.length) % list.length];

// ---------------------------------------------------------------------------
// Metadata catalogue for world wiring (separate task) & model-lab inspection
// ---------------------------------------------------------------------------
export const PROPS = Object.freeze([
  Object.freeze({
    id: 'parkingMeter',
    glow: null,
    label: '80s Coin Parking Meter',
    footprint: Object.freeze([0.5, 0.23]),
    height: 1.44,
    variants: 6,
    collider: 'circle',
    purpose: 'Single or twin-head coin parking meter for parallel-parking kerbs on Old Town avenues and Solano Key.',
  }),
  Object.freeze({
    id: 'outdoorArcade',
    glow: 'outdoorArcadeGlow',
    label: 'Outdoor Storefront Arcade Cabinet',
    footprint: Object.freeze([0.79, 0.87]),
    height: 1.88,
    variants: 4,
    collider: 'box',
    purpose: 'Upright 80s arcade cabinet with glowing CRT and marquee for sheltered shopfronts, diners, and boardwalks.',
  }),
  Object.freeze({
    id: 'streetFoodCart',
    glow: 'streetFoodCartGlow',
    label: '80s Neon Street-Food Cart',
    footprint: Object.freeze([1.93, 1.18]),
    height: 2.48,
    variants: 3,
    collider: 'box',
    purpose: 'Coastal pushcart (hot dogs, tacos, or shave ice) with striped canopy, sneeze guard, condiments, and neon trim.',
  }),
  Object.freeze({
    id: 'utilityPole',
    glow: null,
    label: 'Wooden Utility Pole with Wires',
    footprint: Object.freeze([4.42, 0.54]),
    height: 8.55,
    variants: 4,
    collider: 'circle',
    purpose: 'Timber phone/power pole with crossarms, ceramic insulators, optional transformer drum, and sagging wire spans.',
  }),
  Object.freeze({
    id: 'skateboardRail',
    glow: null,
    label: '80s Street Skateboard Rail',
    footprint: Object.freeze([2.65, 0.53]),
    height: 0.52,
    variants: 3,
    collider: 'box',
    purpose: 'Flatbar, kinked down-rail, or waxed concrete grind curb with steel coping for plazas, skate spots, and lots.',
  }),
  Object.freeze({
    id: 'coastalMailbox',
    glow: null,
    label: '80s Coastal Postal Drop Box',
    footprint: Object.freeze([1.11, 0.56]),
    height: 1.29,
    variants: 3,
    collider: 'box',
    purpose: 'Freestanding arched-hood street mailbox (single postal, express coral, or paired twin drop box) for street corners.',
  }),
  Object.freeze({
    id: 'hydrantVariant',
    glow: null,
    label: 'Coastal Twin-Nozzle Fire Hydrant Variant',
    footprint: Object.freeze([1.05, 0.5]),
    height: 0.93,
    variants: 4,
    collider: 'circle',
    purpose: 'Detailed cast-iron coastal hydrant with bolted flange, steamer/hose nozzles, and optional striped guard bollards.',
  }),
  Object.freeze({
    id: 'pedestalPayphone',
    glow: 'pedestalPayphoneGlow',
    label: 'Open Hooded Pedestal Payphone',
    footprint: Object.freeze([1.18, 0.61]),
    height: 2.18,
    variants: 4,
    collider: 'box',
    purpose: 'Open-sided post-mounted 80s acoustic-hood payphone (single or twin) for bodegas, motels, and fuel stations.',
  }),
  Object.freeze({
    id: 'vhsDropBox',
    glow: 'vhsDropBoxGlow',
    label: '80s Video Cassette Drop Box',
    footprint: Object.freeze([0.98, 0.83]),
    height: 1.56,
    variants: 3,
    collider: 'box',
    purpose: 'Curbside VHS tape return bin with cassette reel relief and neon roof fin for video stores and strip plazas.',
  }),
  Object.freeze({
    id: 'utilityCabinet',
    glow: 'utilityCabinetGlow',
    label: 'Traffic & Power Control Cabinet',
    footprint: Object.freeze([1.3, 0.74]),
    height: 1.68,
    variants: 3,
    collider: 'box',
    purpose: 'Roadside signal/telecom NEMA cabinet on concrete pad with louver vents, electric meter, and status lamp.',
  }),
  Object.freeze({
    id: 'iceMerchandiser',
    glow: 'iceMerchandiserGlow',
    label: 'Outdoor Bagged-Ice Merchandiser',
    footprint: Object.freeze([1.71, 0.9]),
    height: 1.61,
    variants: 3,
    collider: 'box',
    purpose: 'Frosty sloped-lid outdoor bagged-ice chest with backlit glacier header for marts, motels, and marinas.',
  }),
  Object.freeze({
    id: 'crosswalkPost',
    glow: 'crosswalkPostGlow',
    label: '80s Crosswalk Signal & Button Post',
    footprint: Object.freeze([0.78, 0.78]),
    height: 3.01,
    variants: 4,
    collider: 'circle',
    purpose: 'Kerbside pedestrian crossing post with push-button box, hooded walk/stop signals, and optional street blades.',
  }),
]);

export const PROP_BY_ID = Object.freeze(
  Object.fromEntries(PROPS.map((p) => [p.id, p]))
);

// ===========================================================================
// 1. PARKING METER (single or twin-head 80s coin meter)
// ===========================================================================
function meterHeadParts(cx, baseY, bodyHex, expired, accentHex) {
  return [
    // Lower coin vault cylinder & lock plate
    cyl(0.068, 0.064, 0.16, 8, cx, baseY + 0.08, 0, bodyHex),
    box(0.06, 0.08, 0.03, cx, baseY + 0.08, 0.065, IRON),
    // Tapered upper meter head housing
    shaped(0.15, 0.21, 0.12, cx, baseY + 0.255, 0, bodyHex, (x, y, z) => [
      y > 0 ? x * 0.86 : x,
      y,
      y > 0 ? z * 0.9 : z,
    ]),
    // Rounded dome top cap
    cyl(0.052, 0.07, 0.055, 8, cx, baseY + 0.38, 0, bodyHex),
    // Front bezel frame + glass window
    box(0.118, 0.11, 0.02, cx, baseY + 0.275, 0.062, DARK),
    box(0.096, 0.088, 0.014, cx, baseY + 0.275, 0.072, GLASS_LT),
    // Dial face & status flag (EXPIRED red flag or active green/gold needle)
    box(0.08, 0.025, 0.01, cx, baseY + 0.245, 0.078, CREAM),
    expired
      ? box(0.072, 0.044, 0.012, cx, baseY + 0.292, 0.08, RED)
      : box(0.014, 0.058, 0.012, cx - 0.012, baseY + 0.282, 0.08, GREEN, 0, 0, -0.35),
    // Back inspection window
    box(0.092, 0.082, 0.016, cx, baseY + 0.275, -0.064, GLASS),
    // Brass coin slot & chrome crank bezel on the right side
    box(0.016, 0.044, 0.022, cx + 0.076, baseY + 0.23, 0.018, BRASS),
    box(0.04, 0.016, 0.022, cx, baseY + 0.175, 0.065, accentHex),
  ];
}

export function parkingMeter(seed = 0) {
  const r = seeded(0x1101, seed);
  const twin = r() < 0.48;
  const bodyHex = pick(r, [STEEL, TEAL, '#7ec4b6', '#8d98ab']);
  const collarHex = pick(r, [GOLD, CORAL, TEAL, STEEL_DK]);
  const parts = [
    // Cast base flange bolted into sidewalk
    cyl(0.095, 0.115, 0.045, 8, 0, 0.0225, 0, IRON),
    cyl(0.045, 0.052, 0.09, 8, 0, 0.085, 0, STEEL_DK),
    // Main steel pole
    cyl(0.032, 0.034, twin ? 0.88 : 0.96, 8, 0, twin ? 0.52 : 0.56, 0, STEEL_LT),
    // Colour-coded parking zone collar band
    cyl(0.038, 0.038, 0.12, 8, 0, 0.72, 0, collarHex),
  ];

  if (twin) {
    // Y-bracket cross-bar with dual heads
    parts.push(
      box(0.38, 0.045, 0.055, 0, 0.97, 0, STEEL_DK),
      cyl(0.028, 0.028, 0.07, 6, -0.17, 1.01, 0, STEEL_DK),
      cyl(0.028, 0.028, 0.07, 6, 0.17, 1.01, 0, STEEL_DK),
      ...meterHeadParts(-0.17, 1.03, bodyHex, r() < 0.5, collarHex),
      ...meterHeadParts(0.17, 1.03, bodyHex, r() < 0.5, collarHex)
    );
  } else {
    parts.push(...meterHeadParts(0, 1.03, bodyHex, r() < 0.55, collarHex));
  }
  return merge(parts);
}

// ===========================================================================
// 2. OUTDOOR ARCADE CABINET (+ Glow)
// ===========================================================================
const ARCADE_THEMES = [
  // Invented 80s titles only
  { cab: '#221c3a', side: PINK, stripe: NEON_CYAN, deck: '#2f2454', glowA: NEON_PINK, glowB: NEON_CYAN, crt: '#34f0ff' },
  { cab: '#1a2f42', side: TEAL, stripe: GOLD, deck: '#183f4e', glowA: NEON_GOLD, glowB: TEAL, crt: '#7effb2' },
  { cab: '#2b1834', side: PURPLE, stripe: CORAL, deck: '#3a2048', glowA: CORAL, glowB: NEON_GOLD, crt: '#ff8fe0' },
  { cab: '#232836', side: NEON_ORANGE, stripe: MINT, deck: '#2f3548', glowA: NEON_ORANGE, glowB: NEON_LIME, crt: '#ffe375' },
];

function arcadeSpec(seed) {
  const r = seeded(0x2202, seed);
  const theme = ARCADE_THEMES[Math.floor(r() * ARCADE_THEMES.length)];
  const twoPlayer = r() < 0.6;
  const trimHex = r() < 0.5 ? GOLD : NEON_CYAN;
  return { theme, twoPlayer, trimHex };
}

export function outdoorArcade(seed = 0) {
  const { theme, twoPlayer, trimHex } = arcadeSpec(seed);
  const parts = [
    // Rubber levelling feet & kickplate plinth
    box(0.74, 0.08, 0.78, 0, 0.04, -0.02, RUBBER),
    box(0.72, 0.84, 0.72, 0, 0.48, -0.03, theme.cab),
    // Upper recessed monitor & marquee torso (tapered profile)
    shaped(0.72, 0.96, 0.68, 0, 1.38, -0.05, theme.cab, (x, y, z) => [
      x,
      y,
      z > 0 && y < 0 ? z - 0.1 : z > 0 && y > 0 ? z + 0.08 : z,
    ]),
    // Sculpted side cheeks with bright 80s T-molding & diagonal side-art stripes
    box(0.036, 1.78, 0.74, -0.365, 0.97, -0.02, theme.cab),
    box(0.036, 1.78, 0.74, 0.365, 0.97, -0.02, theme.cab),
    box(0.018, 1.74, 0.03, -0.375, 0.97, 0.35, trimHex),
    box(0.018, 1.74, 0.03, 0.375, 0.97, 0.35, trimHex),
    // Side art chevron stripes (left and right)
    box(0.016, 0.95, 0.14, -0.386, 0.95, -0.04, theme.side, 0.38),
    box(0.016, 0.95, 0.14, 0.386, 0.95, -0.04, theme.side, 0.38),
    box(0.016, 0.75, 0.08, -0.388, 1.02, 0.08, theme.stripe, 0.38),
    box(0.016, 0.75, 0.08, 0.388, 1.02, 0.08, theme.stripe, 0.38),
    // Sloped marquee canopy cap
    box(0.76, 0.06, 0.74, 0, 1.85, -0.01, INK),
    box(0.72, 0.24, 0.04, 0, 1.71, 0.35, INK, -0.14),
    // Speaker grille below marquee
    box(0.64, 0.08, 0.14, 0, 1.54, 0.27, DARK),
    // Recessed dark CRT bezel surround
    box(0.64, 0.56, 0.06, 0, 1.24, 0.16, INK, -0.26),
    box(0.56, 0.44, 0.03, 0, 1.24, 0.19, '#121928', -0.26),
    // Protruding angled control panel deck
    shaped(0.72, 0.14, 0.32, 0, 0.9, 0.28, theme.deck, (x, y, z) => [
      x,
      y > 0 && z > 0 ? y - 0.05 : y,
      z,
    ]),
    box(0.74, 0.05, 0.03, 0, 0.84, 0.44, trimHex),
    // Steel coin-door plate with return chute recess
    box(0.42, 0.46, 0.04, 0, 0.46, 0.34, IRON),
    box(0.36, 0.4, 0.025, 0, 0.46, 0.36, DARK),
    box(0.11, 0.09, 0.03, -0.08, 0.34, 0.37, INK),
    box(0.11, 0.09, 0.03, 0.08, 0.34, 0.37, INK),
    // Rear ventilation louver plate
    box(0.46, 0.36, 0.02, 0, 0.92, -0.4, DARK),
  ];

  // Joysticks and arcade push buttons on control deck
  const sticks = twoPlayer ? [-0.19, 0.13] : [-0.12];
  for (const sx of sticks) {
    parts.push(
      cyl(0.011, 0.011, 0.075, 6, sx, 0.99, 0.31, CHROME),
      cyl(0.026, 0.026, 0.044, 6, sx, 1.035, 0.31, theme.side),
      cyl(0.018, 0.018, 0.02, 6, sx + 0.09, 0.955, 0.32, GOLD),
      cyl(0.018, 0.018, 0.02, 6, sx + 0.14, 0.96, 0.29, theme.stripe),
      cyl(0.018, 0.018, 0.02, 6, sx + 0.19, 0.955, 0.32, CORAL)
    );
  }
  // Start buttons
  parts.push(cyl(0.015, 0.015, 0.018, 6, -0.25, 0.97, 0.22, CREAM));
  if (twoPlayer) parts.push(cyl(0.015, 0.015, 0.018, 6, -0.18, 0.97, 0.22, CREAM));

  return merge(parts);
}

export function outdoorArcadeGlow(seed = 0) {
  const { theme } = arcadeSpec(seed);
  return merge([
    // Illuminated overhead marquee panel + neon accent bar
    box(0.66, 0.19, 0.018, 0, 1.71, 0.378, theme.glowA, -0.14),
    box(0.5, 0.055, 0.014, 0, 1.71, 0.39, theme.glowB, -0.14),
    // Glowing CRT screen + retro synthwave horizon/pixel bars
    box(0.48, 0.36, 0.014, 0, 1.24, 0.212, theme.crt, -0.26),
    box(0.36, 0.036, 0.012, 0, 1.31, 0.224, theme.glowA, -0.26),
    box(0.24, 0.03, 0.012, -0.05, 1.22, 0.224, NEON_GOLD, -0.26),
    // Two glowing red coin-reject buttons
    box(0.055, 0.055, 0.018, -0.08, 0.56, 0.376, RED),
    box(0.055, 0.055, 0.018, 0.08, 0.56, 0.376, RED),
  ]);
}

// ===========================================================================
// 3. 80s NEON STREET-FOOD CART (+ Glow)
// ===========================================================================
const CART_THEMES = [
  // TROPIC DOGS
  { body: CREAM, band: CORAL, awningA: CORAL, awningB: CREAM, trim: GOLD, neon: NEON_GOLD, signBg: '#231938' },
  // SURF TACOS
  { body: '#fff3c4', band: TEAL, awningA: TEAL, awningB: GOLD, trim: PINK, neon: NEON_CYAN, signBg: '#172b3e' },
  // NEON SHAVE ICE
  { body: FROST, band: PINK, awningA: PINK, awningB: MINT, trim: NEON_CYAN, neon: NEON_PINK, signBg: '#28173c' },
];

function cartSpec(seed) {
  const r = seeded(0x3303, seed);
  const theme = CART_THEMES[Math.floor(r() * CART_THEMES.length)];
  const awningTilt = 0.08 + r() * 0.08;
  return { theme, awningTilt };
}

export function streetFoodCart(seed = 0) {
  const { theme, awningTilt } = cartSpec(seed);
  const parts = [
    // Chassis under-frame
    box(1.56, 0.1, 0.86, -0.04, 0.34, 0, IRON),
    // Main painted cart cabinet body + bright 80s waist stripe
    box(1.52, 0.68, 0.88, -0.04, 0.72, 0, theme.body),
    box(1.55, 0.16, 0.91, -0.04, 0.66, 0, theme.band),
    box(1.55, 0.045, 0.91, -0.04, 0.79, 0, theme.trim),
    // Stainless steel work counter & overhanging serving lip (+Z front)
    box(1.62, 0.06, 0.98, -0.04, 1.09, 0.03, STEEL_LT),
    // Recessed steam-well / griddle pan & hinged steel hood on left half
    box(0.76, 0.14, 0.54, -0.34, 1.19, -0.04, STEEL),
    shaped(0.74, 0.16, 0.44, -0.34, 1.33, -0.1, CHROME, (x, y, z) => [
      x,
      y > 0 && z > 0 ? y - 0.07 : y,
      z,
    ]),
    // Glass sneeze guard along front of food well
    box(0.84, 0.28, 0.024, -0.34, 1.26, 0.32, GLASS_LT, -0.18),
    box(0.03, 0.28, 0.03, -0.75, 1.26, 0.3, STEEL_DK),
    box(0.03, 0.28, 0.03, 0.07, 1.26, 0.3, STEEL_DK),
    // Condiment shelf & 3 squeeze bottles (ketchup, mustard, relish/syrup) + napkin box
    box(0.56, 0.04, 0.28, 0.42, 1.14, 0.26, STEEL_DK),
    cyl(0.036, 0.04, 0.16, 5, 0.26, 1.24, 0.26, RED),
    cyl(0.036, 0.04, 0.16, 5, 0.38, 1.24, 0.26, GOLD),
    cyl(0.036, 0.04, 0.16, 5, 0.5, 1.24, 0.26, GREEN),
    box(0.14, 0.14, 0.11, 0.58, 1.19, -0.08, CHROME),
    // Cooler / ice hatch lid on right counter
    box(0.46, 0.05, 0.44, 0.42, 1.14, -0.14, FROST),
    // Front menu plaque mounted on cart apron (+Z)
    box(0.96, 0.44, 0.03, -0.04, 0.72, 0.465, theme.signBg),
    box(0.84, 0.08, 0.02, -0.04, 0.85, 0.482, theme.trim),
    box(0.66, 0.045, 0.02, -0.04, 0.72, 0.482, CREAM),
    box(0.56, 0.045, 0.02, -0.04, 0.62, 0.482, theme.awningB),
    // Push handle bars on +X end
    box(0.24, 0.035, 0.035, 0.84, 1.04, -0.34, STEEL),
    box(0.24, 0.035, 0.035, 0.84, 1.04, 0.34, STEEL),
    box(0.04, 0.04, 0.74, 0.94, 1.04, 0, RUBBER),
    // Twin large hubbed main wheels (left side, grounded at y = 0)
    cyl(0.32, 0.32, 0.075, 8, -0.5, 0.32, 0.48, RUBBER, PI / 2, 0),
    cyl(0.2, 0.2, 0.088, 6, -0.5, 0.32, 0.48, CREAM, PI / 2, 0),
    cyl(0.32, 0.32, 0.075, 8, -0.5, 0.32, -0.48, RUBBER, PI / 2, 0),
    cyl(0.2, 0.2, 0.088, 6, -0.5, 0.32, -0.48, CREAM, PI / 2, 0),
    // Front support legs & small caster wheels on +X end (grounded at y = 0)
    box(0.045, 0.22, 0.045, 0.56, 0.22, 0.34, STEEL_DK),
    box(0.045, 0.22, 0.045, 0.56, 0.22, -0.34, STEEL_DK),
    cyl(0.11, 0.11, 0.05, 6, 0.56, 0.11, 0.34, RUBBER, PI / 2, 0),
    cyl(0.11, 0.11, 0.05, 6, 0.56, 0.11, -0.34, RUBBER, PI / 2, 0),
    // Four square steel canopy corner posts
    box(0.042, 1.24, 0.042, -0.76, 1.7, 0.42, STEEL_LT),
    box(0.042, 1.24, 0.042, 0.68, 1.7, 0.42, STEEL_LT),
    box(0.042, 1.24, 0.042, -0.76, 1.7, -0.42, STEEL_LT),
    box(0.042, 1.24, 0.042, 0.68, 1.7, -0.42, STEEL_LT),
    // Canopy valance skirts (front & back)
    box(1.86, 0.16, 0.03, -0.04, 2.21, 0.55, theme.awningB),
    box(1.86, 0.16, 0.03, -0.04, 2.26, -0.55, theme.awningA),
    // Overhead menu sign backing box
    box(1.24, 0.24, 0.05, -0.04, 2.36, 0.57, theme.signBg),
  ];

  // Five alternating pastel awning stripe panels (no overlapping base slab)
  for (let i = 0; i < 5; i++) {
    const sx = -0.78 + i * 0.37;
    parts.push(
      box(0.372, 0.06, 1.14, sx, 2.345, 0, i % 2 === 0 ? theme.awningA : theme.awningB, awningTilt)
    );
  }
  return merge(parts);
}

export function streetFoodCartGlow(seed = 0) {
  const { theme } = cartSpec(seed);
  return merge([
    // Neon tube framing top sign + warm bulb bar under front canopy
    box(1.18, 0.04, 0.035, -0.04, 2.46, 0.595, theme.neon),
    box(1.18, 0.04, 0.035, -0.04, 2.26, 0.595, theme.trim),
    box(0.92, 0.065, 0.02, -0.04, 2.36, 0.6, CREAM),
    // 3 warm under-canopy work bulbs
    box(0.08, 0.05, 0.08, -0.52, 2.24, 0.22, '#ffe8a8'),
    box(0.08, 0.05, 0.08, -0.04, 2.24, 0.22, '#ffe8a8'),
    box(0.08, 0.05, 0.08, 0.44, 2.24, 0.22, '#ffe8a8'),
  ]);
}

// ===========================================================================
// 4. WOODEN UTILITY / TELEPHONE POLE WITH WIRES
// ===========================================================================
export function utilityPole(seed = 0) {
  const r = seeded(0x4404, seed);
  const hasTransformer = r() < 0.55;
  const doubleArm = r() < 0.6;
  const timberHex = pick(r, [WOOD, '#7b583c', '#6e503a']);
  const armHex = '#6d4c34';
  const parts = [
    // Ground asphalt collar & kick-band
    cyl(0.21, 0.23, 0.08, 8, 0, 0.04, 0, CONCRETE_DK),
    // Tapered creosote timber pole (8.5 m)
    cyl(0.125, 0.195, 8.5, 8, 0, 4.25, 0, timberHex),
    // Metal pole cap & yellow/black reflective safety wrap near street level
    cyl(0.132, 0.132, 0.06, 8, 0, 8.52, 0, STEEL_DK),
    cyl(0.184, 0.188, 0.24, 8, 0, 1.35, 0, GOLD),
    cyl(0.186, 0.189, 0.07, 8, 0, 1.35, 0, IRON),
    // Vertical steel riser conduit & weatherhead box
    cyl(0.028, 0.028, 6.6, 6, 0.19, 3.3, -0.04, STEEL_DK),
    box(0.18, 0.24, 0.14, 0.22, 2.2, 0.02, STEEL),
    // Upper crossarm + diagonal steel V-braces
    box(2.6, 0.12, 0.12, 0, 7.95, 0.14, armHex),
    box(0.72, 0.03, 0.025, -0.34, 7.64, 0.14, STEEL, 0, 0, 0.72),
    box(0.72, 0.03, 0.025, 0.34, 7.64, 0.14, STEEL, 0, 0, -0.72),
  ];

  // Alternating iron climbing pegs up the pole
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    parts.push(box(0.14, 0.028, 0.028, side * 0.2, 2.7 + i * 0.78, 0, IRON));
  }

  // Insulators on upper crossarm (4 ceramic glass-teal pins)
  const topXs = [-1.1, -0.45, 0.45, 1.1];
  for (const ix of topXs) {
    parts.push(cyl(0.036, 0.048, 0.12, 6, ix, 8.07, 0.14, GLASS_INS));
  }

  // Optional lower telephone crossarm
  if (doubleArm) {
    parts.push(
      box(2.1, 0.1, 0.11, 0, 7.1, 0.14, armHex),
      box(0.58, 0.026, 0.022, -0.28, 6.84, 0.14, STEEL, 0, 0, 0.72),
      box(0.58, 0.026, 0.022, 0.28, 6.84, 0.14, STEEL, 0, 0, -0.72)
    );
    for (const ix of [-0.85, 0.85]) {
      parts.push(cyl(0.032, 0.042, 0.1, 6, ix, 7.2, 0.14, CREAM));
    }
  }

  // Optional pole-mounted cylindrical distribution transformer
  if (hasTransformer) {
    parts.push(
      cyl(0.24, 0.24, 0.78, 8, -0.36, 6.15, 0.05, STEEL_DK),
      cyl(0.255, 0.255, 0.06, 8, -0.36, 6.56, 0.05, STEEL),
      box(0.24, 0.07, 0.07, -0.14, 6.36, 0.05, IRON),
      box(0.24, 0.07, 0.07, -0.14, 5.92, 0.05, IRON),
      cyl(0.032, 0.044, 0.22, 6, -0.44, 6.68, 0.05, CONCRETE),
      cyl(0.032, 0.044, 0.22, 6, -0.28, 6.68, 0.05, CONCRETE)
    );
  }

  // Sagging overhead wire spans extending along ±X (4.4 m total width, 4 segments per wire)
  const wireRuns = [
    { y: 8.11, z: 0.14, sag: 0.36 },
    { y: 8.11, z: 0.28, sag: 0.32 },
    { y: doubleArm ? 7.24 : 6.72, z: 0.14, sag: 0.44 },
  ];
  for (const w of wireRuns) {
    const segs = 4;
    const halfSpan = 2.2;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      const x0 = -halfSpan + t0 * (halfSpan * 2);
      const x1 = -halfSpan + t1 * (halfSpan * 2);
      // Catenary-like droop away from the pole toward the mid-span edges (±halfSpan)
      const u0 = Math.abs(x0) / halfSpan;
      const u1 = Math.abs(x1) / halfSpan;
      const y0 = w.y - w.sag * u0 * u0;
      const y1 = w.y - w.sag * u1 * u1;
      const dx = x1 - x0;
      const dy = y1 - y0;
      parts.push(
        box(Math.hypot(dx, dy) + 0.01, 0.022, 0.022, (x0 + x1) / 2, (y0 + y1) / 2, w.z, INK, 0, 0, Math.atan2(dy, dx))
      );
    }
  }

  return merge(parts);
}

// ===========================================================================
// 5. 80s STREET SKATEBOARD RAIL (flatbar, kinked down-rail, or waxed grind curb)
// ===========================================================================
export function skateboardRail(seed = 0) {
  const r = seeded(0x5505, seed);
  const style = Math.floor(r() * 3); // 0: flatbar, 1: kinked rail, 2: concrete grind ledge + coping
  const railHex = pick(r, [GOLD, CORAL, TEAL, STEEL_LT]);
  const stickerA = pick(r, [NEON_PINK, NEON_CYAN, NEON_GOLD, NEON_ORANGE]);
  const stickerB = pick(r, [MINT, CORAL, PURPLE, GOLD]);
  const parts = [];

  if (style === 0) {
    // Classic welded tubular steel flatbar (2.6 m long)
    parts.push(
      cyl(0.032, 0.032, 2.6, 8, 0, 0.42, 0, railHex, 0, PI / 2),
      // Waxed & scuffed dark top grind streak
      box(2.2, 0.012, 0.026, 0, 0.452, 0, DARK),
      // End caps
      cyl(0.035, 0.035, 0.03, 8, -1.31, 0.42, 0, IRON, 0, PI / 2),
      cyl(0.035, 0.035, 0.03, 8, 1.31, 0.42, 0, IRON, 0, PI / 2)
    );
    // 3 upright stanchions + wide T-feet + diagonal gussets
    for (const sx of [-1.06, 0, 1.06]) {
      parts.push(
        box(0.055, 0.39, 0.055, sx, 0.215, 0, railHex),
        box(0.14, 0.028, 0.52, sx, 0.014, 0, IRON),
        box(0.04, 0.025, 0.16, sx, 0.08, 0.11, STEEL_DK, -0.7),
        box(0.04, 0.025, 0.16, sx, 0.08, -0.11, STEEL_DK, 0.7)
      );
    }
    // 80s skate stickers on uprights
    parts.push(
      box(0.06, 0.09, 0.06, -1.06, 0.25, 0, stickerA),
      box(0.06, 0.07, 0.06, 1.06, 0.2, 0, stickerB)
    );
  } else if (style === 1) {
    // Kinked street rail: flat top deck + angled down-slope
    const flatLen = 1.25;
    const slopeDx = 1.35;
    const slopeDy = -0.22;
    const slopeLen = Math.hypot(slopeDx, slopeDy);
    const slopeAng = Math.atan2(slopeDy, slopeDx);
    parts.push(
      // Flat upper bar
      box(flatLen, 0.056, 0.056, -0.68, 0.48, 0, railHex),
      box(flatLen - 0.1, 0.01, 0.034, -0.68, 0.51, 0, DARK),
      // Angled down-slope bar
      box(slopeLen + 0.04, 0.056, 0.056, 0.62, 0.37, 0, railHex, 0, 0, slopeAng),
      box(slopeLen - 0.08, 0.01, 0.034, 0.62, 0.402, 0, DARK, 0, 0, slopeAng),
      // 3 height-matched uprights & T-feet
      box(0.055, 0.46, 0.055, -1.16, 0.24, 0, railHex),
      box(0.14, 0.028, 0.52, -1.16, 0.014, 0, IRON),
      box(0.055, 0.46, 0.055, -0.06, 0.24, 0, railHex),
      box(0.14, 0.028, 0.52, -0.06, 0.014, 0, IRON),
      box(0.055, 0.25, 0.055, 1.18, 0.135, 0, railHex),
      box(0.14, 0.028, 0.52, 1.18, 0.014, 0, IRON),
      // Diagonal cross-brace connecting left & centre stanchions + stickers
      box(Math.hypot(1.1, 0.36), 0.028, 0.028, -0.61, 0.24, 0, STEEL_DK, 0, 0, Math.atan2(0.36, 1.1)),
      box(0.062, 0.1, 0.062, -0.06, 0.28, 0, stickerA),
      box(0.062, 0.075, 0.062, -1.16, 0.22, 0, stickerB)
    );
  } else {
    // Low waxed concrete skate curb + steel angle-iron coping + mini rail bar
    parts.push(
      // Chamfered concrete block
      shaped(2.64, 0.36, 0.52, 0, 0.18, 0, CONCRETE, (x, y, z) => [
        y > 0 ? x * 0.985 : x,
        y,
        y > 0 ? z * 0.94 : z,
      ]),
      // Painted red/gold kerb stripe along front face
      box(2.58, 0.07, 0.018, 0, 0.18, 0.258, railHex),
      // Steel angle-iron grind coping on front & back top edges
      box(2.62, 0.04, 0.045, 0, 0.365, 0.23, STEEL_LT),
      box(2.62, 0.04, 0.045, 0, 0.365, -0.23, STEEL_LT),
      // Dark rubbed curb wax marks
      box(1.9, 0.012, 0.055, 0.08, 0.386, 0.22, DARK),
      // Low welded steel rail bar mounted along the back edge
      cyl(0.025, 0.025, 2.36, 8, 0, 0.5, -0.14, railHex, 0, PI / 2),
      box(0.04, 0.14, 0.04, -0.96, 0.43, -0.14, IRON),
      box(0.04, 0.14, 0.04, 0.96, 0.43, -0.14, IRON),
      // Stickers on front concrete wall
      box(0.18, 0.1, 0.018, -0.78, 0.2, 0.264, stickerA, 0, 0, 0.08),
      box(0.14, 0.09, 0.018, 0.65, 0.16, 0.264, stickerB, 0, 0, -0.12)
    );
  }

  return merge(parts);
}

// ===========================================================================
// 6. 80s COASTAL POSTAL DROP BOX (single or paired express mailbox)
// ===========================================================================
function singleMailboxParts(cx, bodyHex, stripeHex, accentHex) {
  return [
    // Four splayed anchor legs & feet (standing cleanly at y = 0)
    box(0.055, 0.24, 0.055, cx - 0.2, 0.12, -0.18, DARK),
    box(0.055, 0.24, 0.055, cx + 0.2, 0.12, -0.18, DARK),
    box(0.055, 0.24, 0.055, cx - 0.2, 0.12, 0.18, DARK),
    box(0.055, 0.24, 0.055, cx + 0.2, 0.12, 0.18, DARK),
    box(0.09, 0.024, 0.09, cx - 0.2, 0.012, -0.18, IRON),
    box(0.09, 0.024, 0.09, cx + 0.2, 0.012, -0.18, IRON),
    box(0.09, 0.024, 0.09, cx - 0.2, 0.012, 0.18, IRON),
    box(0.09, 0.024, 0.09, cx + 0.2, 0.012, 0.18, IRON),
    // Main riveted sheet-metal cabinet
    box(0.5, 0.84, 0.46, cx, 0.64, 0, bodyHex),
    // Waist reflective colour bands
    box(0.518, 0.075, 0.478, cx, 0.6, 0, stripeHex),
    box(0.518, 0.032, 0.478, cx, 0.53, 0, accentHex),
    // Arched barrel-vault rain roof
    cyl(0.245, 0.245, 0.52, 10, cx, 1.06, 0, bodyHex, 0, PI / 2),
    // Extended front rain-hood visor over letter chute (+Z)
    shaped(0.46, 0.18, 0.12, cx, 0.99, 0.25, bodyHex, (x, y, z) => [
      x,
      y < 0 && z > 0 ? y + 0.04 : y,
      z,
    ]),
    // Hinged pull-down letter chute & chrome grab handle
    box(0.38, 0.13, 0.04, cx, 0.92, 0.245, STEEL_LT, -0.22),
    box(0.24, 0.024, 0.045, cx, 0.97, 0.275, CHROME),
    // Lower collection door seam & padlock hasp
    box(0.4, 0.34, 0.016, cx, 0.4, 0.232, bodyHex),
    box(0.04, 0.06, 0.03, cx + 0.14, 0.44, 0.244, BRASS),
    // Side pickup-times schedule card
    box(0.016, 0.18, 0.16, cx + 0.256, 0.82, 0.04, CREAM),
    box(0.018, 0.04, 0.13, cx + 0.258, 0.88, 0.04, accentHex),
  ];
}

export function coastalMailbox(seed = 0) {
  const r = seeded(0x6606, seed);
  const mode = Math.floor(r() * 3); // 0: coastal postal blue, 1: express coral, 2: twin paired boxes
  if (mode === 0) {
    return merge(singleMailboxParts(0, NAVY, CREAM, CORAL));
  }
  if (mode === 1) {
    return merge(singleMailboxParts(0, TEAL_DEEP, CREAM, GOLD));
  }
  return merge([
    ...singleMailboxParts(-0.29, NAVY, CREAM, CORAL),
    ...singleMailboxParts(0.29, CREAM, CORAL, TEAL),
  ]);
}

// ===========================================================================
// 7. COASTAL FIRE HYDRANT VARIANT (cast-iron twin-nozzle + optional bollards)
// ===========================================================================
export function hydrantVariant(seed = 0) {
  const r = seeded(0x7707, seed);
  const schemes = [
    { body: GOLD, cap: CORAL, collar: CREAM, nut: STEEL_LT },
    { body: '#5ec9a8', cap: CREAM, collar: NAVY, nut: BRASS },
    { body: RED, cap: CREAM, collar: GOLD, nut: STEEL_LT },
    { body: CORAL, cap: GOLD, collar: TEAL, nut: CHROME },
  ];
  const sc = schemes[Math.floor(r() * schemes.length)];
  const withBollards = r() < 0.55;

  const parts = [
    // Bolted octagonal ground flange
    cyl(0.21, 0.23, 0.065, 8, 0, 0.0325, 0, IRON),
    // Lower riser & main fluted cast-iron barrel
    cyl(0.155, 0.18, 0.16, 8, 0, 0.14, 0, sc.body),
    cyl(0.14, 0.15, 0.48, 8, 0, 0.45, 0, sc.body),
    // Painted safety collar ring
    cyl(0.16, 0.16, 0.055, 8, 0, 0.68, 0, sc.collar),
    // Domed cast-iron bonnet & top operating nut
    cyl(0.11, 0.155, 0.11, 8, 0, 0.76, 0, sc.cap),
    cyl(0.055, 0.09, 0.055, 6, 0, 0.84, 0, sc.cap),
    cyl(0.036, 0.036, 0.065, 5, 0, 0.895, 0, sc.nut),
    // Large front steamer nozzle (+Z) & cap
    cyl(0.078, 0.082, 0.16, 8, 0, 0.46, 0.14, sc.body, PI / 2, 0),
    cyl(0.086, 0.086, 0.045, 8, 0, 0.46, 0.22, sc.cap, PI / 2, 0),
    box(0.04, 0.04, 0.035, 0, 0.46, 0.25, sc.nut),
    // Twin side hose nozzles (±X) & hex caps
    cyl(0.055, 0.058, 0.42, 8, 0, 0.52, 0, sc.body, 0, PI / 2),
    cyl(0.064, 0.064, 0.045, 6, -0.22, 0.52, 0, sc.cap, 0, PI / 2),
    cyl(0.064, 0.064, 0.045, 6, 0.22, 0.52, 0, sc.cap, 0, PI / 2),
    // Decorative anchor bolt lugs on flange
    box(0.04, 0.04, 0.04, -0.17, 0.07, 0.08, STEEL_DK),
    box(0.04, 0.04, 0.04, 0.17, 0.07, 0.08, STEEL_DK),
    box(0.04, 0.04, 0.04, 0, 0.07, -0.18, STEEL_DK),
  ];

  // Optional twin yellow-and-dark steel corner guard bollards flanking the hydrant
  if (withBollards) {
    for (const sx of [-0.44, 0.44]) {
      parts.push(
        cyl(0.075, 0.085, 0.04, 8, sx, 0.02, -0.06, IRON),
        cyl(0.058, 0.062, 0.84, 8, sx, 0.46, -0.06, GOLD),
        cyl(0.062, 0.062, 0.11, 8, sx, 0.72, -0.06, IRON),
        cyl(0.042, 0.058, 0.045, 8, sx, 0.9, -0.06, GOLD)
      );
    }
  }
  return merge(parts);
}

// ===========================================================================
// 8. OPEN HOODED PEDESTAL PAYPHONE (+ Glow)
//    Distinct from the enclosed glass phone booths in details.js / keyscape.js.
// ===========================================================================
function payphoneSpec(seed) {
  const r = seeded(0x8808, seed);
  const twin = r() < 0.42;
  const hoodHex = pick(r, [TEAL, GOLD, PINK, ROYAL]);
  const glowHex = pick(r, [NEON_CYAN, NEON_GOLD, NEON_PINK]);
  return { twin, hoodHex, glowHex };
}

function payphoneUnitParts(cx, hoodHex) {
  return [
    // Post baseplate & main steel pedestal
    box(0.28, 0.04, 0.28, cx, 0.02, -0.08, IRON),
    box(0.11, 1.5, 0.11, cx, 0.77, -0.08, STEEL_DK),
    // Back acoustic wall & top hood overhang
    box(0.52, 0.98, 0.06, cx, 1.66, -0.16, hoodHex),
    box(0.56, 0.16, 0.56, cx, 2.1, 0.08, hoodHex),
    // Cantilevered open side acoustic wings (sloped lower edge)
    shaped(0.045, 0.86, 0.48, cx - 0.26, 1.66, 0.06, hoodHex, (x, y, z) => [
      x,
      y < 0 && z > 0 ? y + 0.22 : y,
      z,
    ]),
    shaped(0.045, 0.86, 0.48, cx + 0.26, 1.66, 0.06, hoodHex, (x, y, z) => [
      x,
      y < 0 && z > 0 ? y + 0.22 : y,
      z,
    ]),
    // Small perforated phone-directory shelf underneath
    box(0.46, 0.04, 0.24, cx, 1.16, 0.02, STEEL),
    // Stainless steel payphone housing box
    box(0.26, 0.48, 0.16, cx, 1.54, -0.05, CHROME),
    box(0.22, 0.22, 0.02, cx, 1.64, 0.035, IRON),
    // Pushbutton keypad grid block & silver coin return lever
    box(0.12, 0.12, 0.02, cx + 0.02, 1.58, 0.048, STEEL_LT),
    box(0.08, 0.08, 0.02, cx + 0.03, 1.4, 0.04, DARK),
    // Hung handset on left cradle + short armoured cord
    box(0.05, 0.22, 0.05, cx - 0.12, 1.56, 0.02, RUBBER),
    box(0.065, 0.06, 0.06, cx - 0.12, 1.67, 0.035, RUBBER),
    box(0.065, 0.06, 0.06, cx - 0.12, 1.45, 0.035, RUBBER),
    cyl(0.012, 0.012, 0.26, 5, cx - 0.09, 1.32, 0.01, STEEL_DK, 0, 0.2),
  ];
}

export function pedestalPayphone(seed = 0) {
  const { twin, hoodHex } = payphoneSpec(seed);
  if (!twin) return merge(payphoneUnitParts(0, hoodHex));
  return merge([
    ...payphoneUnitParts(-0.31, hoodHex),
    ...payphoneUnitParts(0.31, hoodHex),
    // Shared horizontal tie-bar between twin pedestals
    box(0.62, 0.05, 0.06, 0, 0.45, -0.08, IRON),
  ]);
}

export function pedestalPayphoneGlow(seed = 0) {
  const { twin, glowHex } = payphoneSpec(seed);
  const xs = twin ? [-0.31, 0.31] : [0];
  const parts = [];
  for (const cx of xs) {
    parts.push(
      // Glowing backlit front & side "PHONE" fascia bands + interior ceiling light
      box(0.48, 0.1, 0.02, cx, 2.1, 0.365, glowHex),
      box(0.32, 0.035, 0.015, cx, 2.1, 0.378, CREAM),
      box(0.3, 0.025, 0.24, cx, 2.01, 0.05, '#fff1c8')
    );
  }
  return merge(parts);
}

// ===========================================================================
// 9. 80s VIDEO CASSETTE RETURN DROP BOX (+ Glow)
// ===========================================================================
const VHS_THEMES = [
  // MOONBEAM VIDEO
  { body: '#241c44', trim: NEON_CYAN, fin: PINK, neon: NEON_CYAN, badge: NEON_PINK },
  // SUNSET TAPE CLUB
  { body: '#3b1e34', trim: GOLD, fin: CORAL, neon: NEON_GOLD, badge: CORAL },
  // LAGOON VIDEO
  { body: '#163646', trim: MINT, fin: TEAL, neon: NEON_LIME, badge: NEON_GOLD },
];

function vhsSpec(seed) {
  const r = seeded(0x9909, seed);
  const theme = VHS_THEMES[Math.floor(r() * VHS_THEMES.length)];
  const wide = r() < 0.4;
  return { theme, wide };
}

export function vhsDropBox(seed = 0) {
  const { theme, wide } = vhsSpec(seed);
  const w = wide ? 0.9 : 0.68;
  const parts = [
    // Heavy bolted curb plinth
    box(w + 0.04, 0.12, 0.72, 0, 0.06, 0, IRON),
    // Main steel return bin body
    box(w, 1.06, 0.66, 0, 0.65, 0, theme.body),
    // Sloped top rain cap
    shaped(w + 0.08, 0.16, 0.76, 0, 1.24, 0.02, theme.body, (x, y, z) => [
      x,
      y > 0 && z < 0 ? y - 0.06 : y,
      z,
    ]),
    // Angled 80s retro neon roof fin
    shaped(w - 0.06, 0.24, 0.08, 0, 1.44, 0.12, INK, (x, y, z) => [
      y > 0 ? x * 0.88 : x,
      y,
      z,
    ]),
    // Coloured trim stripe wrapping body
    box(w + 0.02, 0.06, 0.68, 0, 0.82, 0, theme.trim),
    // Front drop-chute overhang hood & chrome swing-in cassette flap (+Z)
    box(w - 0.12, 0.18, 0.12, 0, 1.02, 0.36, DARK),
    box(w - 0.2, 0.09, 0.04, 0, 1.01, 0.425, CHROME, -0.15),
    box(w - 0.26, 0.025, 0.03, 0, 1.03, 0.45, theme.fin),
    // Stylized 80s VHS cassette emblem relief on lower front panel
    box(0.42, 0.24, 0.025, 0, 0.5, 0.34, INK),
    box(0.36, 0.04, 0.015, 0, 0.58, 0.356, theme.badge),
    cyl(0.052, 0.052, 0.022, 8, -0.1, 0.48, 0.356, CREAM, PI / 2, 0),
    cyl(0.052, 0.052, 0.022, 8, 0.1, 0.48, 0.356, CREAM, PI / 2, 0),
    cyl(0.022, 0.022, 0.028, 6, -0.1, 0.48, 0.36, INK, PI / 2, 0),
    cyl(0.022, 0.022, 0.028, 6, 0.1, 0.48, 0.36, INK, PI / 2, 0),
    // Side steel bumper bars (against car doors in drive-up lanes)
    box(0.04, 0.06, 0.62, -w / 2 - 0.02, 0.48, 0, STEEL),
    box(0.04, 0.06, 0.62, w / 2 + 0.02, 0.48, 0, STEEL),
  ];
  return merge(parts);
}

export function vhsDropBoxGlow(seed = 0) {
  const { theme, wide } = vhsSpec(seed);
  const w = wide ? 0.9 : 0.68;
  return merge([
    // Neon header sign tubes on roof fin
    box(w - 0.16, 0.11, 0.022, 0, 1.44, 0.168, theme.fin),
    box(w - 0.14, 0.032, 0.022, 0, 1.52, 0.172, theme.neon),
    // Lit return slot guide bar
    box(w - 0.22, 0.028, 0.02, 0, 1.1, 0.425, theme.neon),
  ]);
}

// ===========================================================================
// 10. TRAFFIC SIGNAL / POWER UTILITY CABINET (+ Glow)
// ===========================================================================
function cabinetSpec(seed) {
  const r = seeded(0xaa0a, seed);
  const wide = r() < 0.5;
  const variant = Math.floor(r() * 3); // 0: raw aluminum, 1: coastal teal-painted, 2: flyer-plastered
  const lampHex = r() < 0.65 ? NEON_LIME : AMBER;
  return { wide, variant, lampHex };
}

export function utilityCabinet(seed = 0) {
  const { wide, variant } = cabinetSpec(seed);
  const w = wide ? 1.06 : 0.78;
  const bodyHex = variant === 1 ? '#7fb8b6' : STEEL_LT;
  const doorHex = variant === 1 ? '#8ec6c4' : '#c4cbd6';

  const parts = [
    // Chamfered poured-concrete mounting pad (base at y = 0)
    shaped(w + 0.14, 0.18, 0.74, 0, 0.09, 0, CONCRETE, (x, y, z) => [
      y > 0 ? x * 0.96 : x,
      y,
      y > 0 ? z * 0.96 : z,
    ]),
    // Main aluminum NEMA enclosure
    box(w, 1.32, 0.62, 0, 0.84, 0, bodyHex),
    // Sloped overhanging rain roof
    shaped(w + 0.08, 0.1, 0.7, 0, 1.54, 0.02, STEEL, (x, y, z) => [
      x,
      y > 0 && z > 0 ? y - 0.03 : y,
      z,
    ]),
    // Front door panel(s) & dark recessed seam + chrome handle
    box(w - 0.1, 1.16, 0.025, 0, 0.84, 0.315, doorHex),
    box(0.022, 1.16, 0.032, wide ? 0 : w * 0.36, 0.84, 0.32, IRON),
    box(0.04, 0.18, 0.04, wide ? 0.08 : w * 0.28, 0.84, 0.34, STEEL_DK),
    // Yellow/black lower corner safety stripe
    box(w + 0.015, 0.08, 0.635, 0, 0.26, 0, GOLD),
    box(w + 0.02, 0.03, 0.64, 0, 0.26, 0, IRON),
    // Side louvered cooling vents (left side)
    box(0.024, 0.36, 0.36, -w / 2 - 0.01, 1.18, 0, STEEL_DK),
    box(0.03, 0.035, 0.32, -w / 2 - 0.018, 1.29, 0, IRON),
    box(0.03, 0.035, 0.32, -w / 2 - 0.018, 1.21, 0, IRON),
    box(0.03, 0.035, 0.32, -w / 2 - 0.018, 1.13, 0, IRON),
    box(0.03, 0.035, 0.32, -w / 2 - 0.018, 1.05, 0, IRON),
    // External kWh electric meter dome on right side
    box(0.1, 0.26, 0.22, w / 2 + 0.045, 0.96, 0.04, STEEL_DK),
    cyl(0.082, 0.088, 0.09, 8, w / 2 + 0.11, 0.96, 0.04, GLASS_LT, 0, PI / 2),
    cyl(0.055, 0.055, 0.1, 8, w / 2 + 0.115, 0.96, 0.04, CREAM, 0, PI / 2),
    // Top telemetry status beacon collar
    cyl(0.045, 0.052, 0.06, 6, -w * 0.28, 1.6, -0.1, IRON),
    // Small yellow high-voltage triangle plaque on front
    box(0.14, 0.14, 0.015, -w * 0.24, 1.2, 0.33, GOLD, 0, 0, PI / 4),
  ];

  // Variant 2: taped-up 80s gig flyers & pastel stickers on the cabinet front
  if (variant === 2) {
    parts.push(
      box(0.24, 0.3, 0.012, -0.18, 0.78, 0.335, PINK, 0, 0, 0.06),
      box(0.2, 0.24, 0.012, 0.16, 0.62, 0.335, GOLD, 0, 0, -0.09),
      box(0.18, 0.14, 0.012, 0.14, 1.08, 0.335, NEON_CYAN, 0, 0, 0.04)
    );
  }
  return merge(parts);
}

export function utilityCabinetGlow(seed = 0) {
  const { wide, lampHex } = cabinetSpec(seed);
  const w = wide ? 1.06 : 0.78;
  return merge([
    // Status indicator dome on roof + tiny front pilot LED
    cyl(0.036, 0.036, 0.06, 6, -w * 0.28, 1.65, -0.1, lampHex),
    box(0.035, 0.035, 0.016, w * 0.26, 1.24, 0.334, lampHex),
  ]);
}

// ===========================================================================
// 11. OUTDOOR BAGGED-ICE MERCHANDISER (+ Glow)
// ===========================================================================
const ICE_THEMES = [
  // FROST BAY
  { body: FROST, trim: TEAL, wave: ROYAL, headerBg: NAVY, neon: NEON_CYAN },
  // CORAL ICE
  { body: CREAM, trim: CORAL, wave: TEAL, headerBg: '#231b3c', neon: NEON_PINK },
  // GLACIER 24
  { body: OFFWHITE, trim: ROYAL, wave: MINT, headerBg: '#16354d', neon: NEON_GOLD },
];

function iceSpec(seed) {
  const r = seeded(0xbb0b, seed);
  const theme = ICE_THEMES[Math.floor(r() * ICE_THEMES.length)];
  const wide = r() < 0.5;
  return { theme, wide };
}

export function iceMerchandiser(seed = 0) {
  const { theme, wide } = iceSpec(seed);
  const w = wide ? 1.68 : 1.28;
  const parts = [
    // Rubber base skids (standing cleanly at y = 0)
    box(0.12, 0.08, 0.84, -w * 0.4, 0.04, 0, RUBBER),
    box(0.12, 0.08, 0.84, w * 0.4, 0.04, 0, RUBBER),
    // Lower insulated chest body
    box(w, 0.68, 0.86, 0, 0.42, 0, theme.body),
    // Sloped upper freezer torso (classic reach-in front slant)
    shaped(w, 0.52, 0.86, 0, 1.02, 0, theme.body, (x, y, z) => [
      x,
      y,
      y > 0 && z > 0 ? z - 0.26 : z,
    ]),
    // Heavy steel corner bumpers & horizontal frost stripe
    box(w + 0.03, 0.1, 0.89, 0, 0.16, 0, theme.trim),
    // Stylized geometric icicle / wave graphic relief along front apron
    box(w - 0.14, 0.12, 0.02, 0, 0.5, 0.435, theme.wave),
    box(0.24, 0.18, 0.022, -w * 0.25, 0.42, 0.44, theme.trim, 0, 0, PI / 4),
    box(0.24, 0.18, 0.022, 0, 0.42, 0.44, theme.trim, 0, 0, PI / 4),
    box(0.24, 0.18, 0.022, w * 0.25, 0.42, 0.44, theme.trim, 0, 0, PI / 4),
    // Top condenser housing box + cooling slats
    box(w - 0.16, 0.22, 0.5, 0, 1.38, -0.14, STEEL_LT),
    box(w - 0.3, 0.14, 0.03, 0, 1.38, -0.395, DARK),
    // Backlit overhead "ICE" lightbox frame
    box(w - 0.06, 0.3, 0.12, 0, 1.46, 0.14, theme.headerBg),
  ];

  // Sloped lift-up freezer doors (1 wide or 2 side-by-side) with chrome handles
  const doors = wide ? [-w * 0.23, w * 0.23] : [0];
  const dw = wide ? w * 0.42 : w * 0.72;
  for (const dx of doors) {
    parts.push(
      box(dw, 0.48, 0.045, dx, 1.02, 0.31, theme.trim, -0.46),
      box(dw - 0.08, 0.38, 0.03, dx, 1.02, 0.33, FROST, -0.46),
      box(dw * 0.42, 0.032, 0.055, dx, 0.87, 0.415, CHROME)
    );
  }

  return merge(parts);
}

export function iceMerchandiserGlow(seed = 0) {
  const { theme, wide } = iceSpec(seed);
  const w = wide ? 1.68 : 1.28;
  return merge([
    // Illuminated "ICE" lightbox face + icy accent bars
    box(w - 0.16, 0.22, 0.02, 0, 1.46, 0.205, FROST),
    box(w - 0.28, 0.045, 0.015, 0, 1.52, 0.218, theme.neon),
    box(w - 0.38, 0.055, 0.015, 0, 1.42, 0.218, theme.trim),
  ]);
}

// ===========================================================================
// 12. 80s PEDESTRIAN CROSSWALK SIGNAL & PUSH-BUTTON POST (+ Glow)
// ===========================================================================
function crosswalkSpec(seed) {
  const r = seeded(0xcc0c, seed);
  const dual = r() < 0.45;
  const walkLit = r() < 0.5;
  const withBlades = r() < 0.55;
  const housingHex = pick(r, [GOLD, '#29483e', IRON]);
  return { dual, walkLit, withBlades, housingHex };
}

function signalBoxParts(cx, cy, cz, housingHex, rotY) {
  const s = Math.sin(rotY), c = Math.cos(rotY);
  const at = (lx, ly, lz) => [cx + c * lx + s * lz, cy + ly, cz - s * lx + c * lz];
  return [
    // Stacked WALK / DON'T-WALK housing box
    box(0.32, 0.52, 0.24, ...at(0, 0, 0), housingHex, 0, rotY),
    // Upper & lower recessed dark signal lenses
    box(0.24, 0.2, 0.02, ...at(0, 0.12, 0.12), INK, 0, rotY),
    box(0.24, 0.2, 0.02, ...at(0, -0.12, 0.12), INK, 0, rotY),
    // Classic deep sun-hood visors over both lenses
    box(0.26, 0.028, 0.14, ...at(0, 0.22, 0.18), housingHex, 0, rotY),
    box(0.025, 0.14, 0.12, ...at(-0.125, 0.15, 0.17), housingHex, 0, rotY),
    box(0.025, 0.14, 0.12, ...at(0.125, 0.15, 0.17), housingHex, 0, rotY),
    box(0.26, 0.028, 0.14, ...at(0, -0.02, 0.18), housingHex, 0, rotY),
    box(0.025, 0.14, 0.12, ...at(-0.125, -0.09, 0.17), housingHex, 0, rotY),
    box(0.025, 0.14, 0.12, ...at(0.125, -0.09, 0.17), housingHex, 0, rotY),
  ];
}

export function crosswalkPost(seed = 0) {
  const { dual, withBlades, housingHex } = crosswalkSpec(seed);
  const parts = [
    // Bolted square pedestal baseplate & tapered collar
    box(0.3, 0.045, 0.3, 0, 0.0225, 0, IRON),
    cyl(0.072, 0.11, 0.18, 8, 0, 0.13, 0, STEEL_DK),
    // Galvanized steel signal pole (2.75 m tall)
    cyl(0.052, 0.056, 2.55, 8, 0, 1.48, 0, STEEL_LT),
    cyl(0.066, 0.066, 0.06, 8, 0, 2.77, 0, IRON),
    // Waist-high yellow pedestrian push-button box & advisory plaque
    box(0.13, 0.22, 0.09, 0, 1.08, 0.08, GOLD),
    cyl(0.026, 0.028, 0.03, 8, 0, 1.04, 0.13, CHROME, PI / 2, 0),
    box(0.18, 0.24, 0.02, 0, 1.34, 0.075, CREAM),
    box(0.13, 0.035, 0.015, 0, 1.39, 0.088, INK),
    box(0.1, 0.03, 0.015, 0, 1.29, 0.088, CORAL),
    // Mounting bracket & primary +Z signal housing
    box(0.08, 0.06, 0.14, 0, 2.38, 0.1, STEEL_DK),
    ...signalBoxParts(0, 2.38, 0.24, housingHex, 0),
  ];

  // Optional 90° corner secondary signal housing (+X facing)
  if (dual) {
    parts.push(
      box(0.14, 0.06, 0.08, 0.1, 2.38, 0, STEEL_DK),
      ...signalBoxParts(0.24, 2.38, 0, housingHex, PI / 2)
    );
  }

  // Optional crossed pastel street-name blades at the finial
  if (withBlades) {
    parts.push(
      box(0.58, 0.14, 0.026, 0, 2.94, 0, TEAL_DEEP),
      box(0.46, 0.04, 0.032, 0, 2.94, 0, CREAM),
      box(0.026, 0.14, 0.58, 0, 2.84, 0, TEAL_DEEP),
      box(0.032, 0.04, 0.46, 0, 2.84, 0, CREAM)
    );
  }

  return merge(parts);
}

export function crosswalkPostGlow(seed = 0) {
  const { dual, walkLit } = crosswalkSpec(seed);
  const parts = [];
  const addLit = (cx, cy, cz, rotY, isWalk) => {
    const s = Math.sin(rotY), c = Math.cos(rotY);
    const at = (lx, ly, lz) => [cx + c * lx + s * lz, cy + ly, cz - s * lx + c * lz];
    if (isWalk) {
      // Lower lens: glowing cyan/off-white walking figure bars
      parts.push(
        box(0.045, 0.045, 0.015, ...at(0, -0.065, 0.134), NEON_CYAN, 0, rotY),
        box(0.05, 0.085, 0.015, ...at(0, -0.135, 0.134), CREAM, 0, rotY),
        box(0.09, 0.028, 0.015, ...at(0, -0.185, 0.134), NEON_CYAN, 0, rotY)
      );
    } else {
      // Upper lens: glowing coral-orange stop hand block
      parts.push(
        box(0.11, 0.11, 0.015, ...at(0, 0.115, 0.134), NEON_ORANGE, 0, rotY),
        box(0.09, 0.045, 0.015, ...at(0, 0.175, 0.134), CORAL, 0, rotY)
      );
    }
  };
  addLit(0, 2.38, 0.24, 0, walkLit);
  if (dual) addLit(0.24, 2.38, 0, PI / 2, !walkLit);
  return merge(parts);
}
