// D-008 §3. Resolve stable IDs from terrain data, independently of scene registration,
// translated labels and the order in which districts boot.
import { tidewellZone } from './tidewell.js';
import { getAddress } from './addresses.js';
import { KEY, inKey, onMarinaPier } from './key.js';
import { inPark, onBridge, parkFirm, parkWhere } from './park.js';
import { headlandSD, inPalisade, onJetty, onViaduct } from './palisade.js';
import { LANTERN, LANTERN_KEY, linkHit, linkWet, onIslet } from './links.js';
import { HALCYON, halcyonBankAt } from './halcyon.js';
import { onLand } from './layout.js';

// Use a point inland of the planned swim exit and clear of the existing deck.
// The frozen plan is available before the land is installed by layout.
export const halcyonBankReady = bank => onLand(bank.swim[0], bank.swim[1] + HALCYON.pathWidth);

// These three atlas boxes already include the legacy 3 m pier aprons and
// 2 m causeway margin. Their outside edges are strict, unlike the town shore.
function inside(id, x, z) {
  const [west, east, north, south] = getAddress(id).bounds;
  return x > west && x < east && z > north && z < south;
}

function town(x, z, deck) {
  if (deck && inside('O8', x, z)) return 'O8';
  if (deck && inside('O7', x, z)) return 'O7';
  const [west, east, north] = getAddress('O1').bounds;
  if (x < west || x > east || z < north || z > getAddress('O6').bounds[3]) return null;
  if (z > 78) return 'O6';
  if (z > 62) return 'O5';
  if (z > 44) return 'O4';
  if (z > 4) return 'O3';
  return z > -62 ? 'O2' : 'O1';
}

function solano(x, z, deck) {
  if (deck && z > KEY.z1 && onMarinaPier(x, z, 3)) return 'K10';
  if (!inKey(x, z)) return null;
  // Extend the existing docks/marina split through the western mall strip.
  if (z > 62) {
    if (x > -560) return 'K8';
    if (x >= -706) return 'K7';
    return x < -890 ? 'K9' : 'K10';
  }
  if (z > 44) return 'K6';
  if (x > -706) return 'K3';
  if (z < -52) return x > -1000 ? 'K2' : 'K1';
  return x > -880 ? 'K5' : 'K4';
}

function palisade(x, z, deck) {
  if (deck && onViaduct(x, z, 2.5)) return 'P1';
  if (deck && onJetty(x, z, 4)) return 'P5';
  if (!inPalisade(x, z, 12) || headlandSD(x, z) > 8) return null;
  if (x > 685 && z < 12) return 'P2';
  if (x > 550 && x < 632 && z > 6 && z < 74) return 'P3';
  if (z > 98 && x > 555) return 'P4';
  if (z > 120 && x <= 555) return 'P5';
  if ((x > 492 && x < 520 && z < 44) || (x > 642 && x < 672 && z < 84)) return 'P6';
  return z < 6 ? 'P7' : 'P8';
}

const parkIds = {
  boardwalk: 'S3', outpost: 'S4', mangroves: 'S5', spring: 'S6',
  sandbar: 'S7', flats: 'S8', bay: 'S9',
};

function sawgrass(x, z, deck) {
  if (deck && onBridge(x, z, 3)) return 'S1';
  if (!inPark(x, z, 25)) return null;
  if (x > -940 && x < -840 && z < 340 && parkFirm(x, z)) return 'S2';
  return parkIds[parkWhere(x, z)] ?? 'S9';
}

const spanIds = { arch: 'L3', driftwood: 'L4', lagoon: 'L5', eastgate: 'L6' };

function lantern(x, z, deck) {
  if (onIslet(x, z, -4)) return z < LANTERN_KEY.z ? 'L1' : 'L2';
  if (!deck) return null;
  const hit = linkHit(LANTERN, x, z, 3);
  if (!hit || !linkWet(LANTERN, hit.s)) return null;
  // Projecting a point back onto its segment can turn exactly 40 m into
  // 39.99999999999997 m. Keep both endpoints outside the named span.
  for (const span of LANTERN.spans) {
    if (Math.abs(hit.s - span.s) < 40 - 1e-9) return spanIds[span.id] ?? 'L7';
  }
  return 'L7';
}

// Without a support hint, preserve the script's x/z precedence. A boat can
// still be in protected marsh water, even directly below a crossing.
function neighbourhoodAt(x, z, surface) {
  if (surface === 'water') return sawgrass(x, z, false);
  const deck = surface !== 'land';
  const bank = halcyonBankAt(x, z);
  if (bank && halcyonBankReady(bank)) {
    if (z < HALCYON.deck.z0) return bank.zones[0];
    if (z > HALCYON.deck.z1) return bank.zones[1];
  }
  if (deck && inside('O9', x, z)) return 'O9';
  return lantern(x, z, deck) ?? tidewellZone(x, z)?.id ?? sawgrass(x, z, deck) ?? palisade(x, z, deck) ??
    solano(x, z, deck) ?? town(x, z, deck);
}

// REGION.zone returns its own winning neighbourhood ID or null. Overlapping
// search boxes must agree on the winner regardless of which is queried first.
export function zoneFor({ id, district, bounds: [west, east, north, south] }) {
  const eastLimit = district === 'key' ? HALCYON.banks[0].faceX : east;
  return (x, z, surface) => {
    if (x < west || x > eastLimit || z < north || z > south) return null;
    const local = neighbourhoodAt(x, z, surface);
    return getAddress(local)?.parentId === id ? local : null;
  };
}

export function resolveAddress(x, z, surface) {
  const neighbourhood = neighbourhoodAt(x, z, surface);
  if (neighbourhood) {
    const { region, district, name, aliasZh } = getAddress(neighbourhood);
    return { region, district, neighbourhood, name, aliasZh };
  }
  const region = z < -150 ? 'Sound' : z > 300 ? 'Outer' : 'Crown';
  return { region, district: null, neighbourhood: null, name: 'Open Water', aliasZh: '开阔水域' };
}
