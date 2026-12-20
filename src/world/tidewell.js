// Tidewell Key, metres (+x east, +z south). No boot hook or imports:
// even links.js must be able to read the shore before it builds its wet table.
function freeze(data) {
  for (const value of Object.values(data))
    if (value && typeof value === 'object' && !Object.isFrozen(value)) freeze(value);
  return Object.freeze(data);
}

// Clockwise on the map. The two returns around the slip keep its water off the fill.
export const TIDEWELL_POLYGON = freeze([
  [-585, 370], [-553, 338], [-536, 338], [-536, 366], [-504, 366], [-504, 338],
  [-338, 338], [-305, 371], [-305, 463], [-334, 492], [-554, 492], [-585, 461],
]);

// Euclidean metres to the nearest segment. Half-open ray crossings count a
// shared vertex once. Negative on land, positive in water, exactly zero on a wall.
export function tidewellSD(x, z, nearest) {
  const points = TIDEWELL_POLYGON;
  let inside = false, best = Infinity;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[j], b = points[i];
    const dx = b[0] - a[0], dz = b[1] - a[1], px = x - a[0], pz = z - a[1];
    const dot = px * dx + pz * dz, len2 = dx * dx + dz * dz, cross = dx * pz - dz * px;
    // The next edge owns the far endpoint. A cross product keeps points
    // exactly on the slip walls at zero even for a fractional projection.
    const d2 = dot <= 0 ? px * px + pz * pz : dot < len2 ? cross * cross / len2 : Infinity;
    if (d2 < best) {
      best = d2;
      if (nearest) {
        const t = Math.max(0, dot / len2), length = Math.sqrt(len2);
        nearest.x = a[0] + dx * t; nearest.z = a[1] + dz * t;
        nearest.nx = dz / length; nearest.nz = -dx / length;
      }
    }
    if ((a[1] > z) !== (b[1] > z) && (cross > 0) === (dz > 0)) inside = !inside;
  }
  return best === 0 ? 0 : (inside ? -1 : 1) * Math.sqrt(best);
}

export function onTidewell(x, z, margin = 0) {
  return x >= rect.x0 - margin && x <= rect.x1 + margin && z >= rect.z0 - margin && z <= rect.z1 + margin &&
    tidewellSD(x, z) <= margin;
}

export function tidewellZone(x, z) {
  if (!onTidewell(x, z)) return null;
  return TIDEWELL_REGION.neighbourhoods.find(({ bounds: [a, b, c, d] }) => x >= a && x <= b && z >= c && z <= d);
}

const rect = { x0: -585, x1: -305, z0: 338, z1: 492 };
const junction = [-440, 410], northGate = [-400, 345], yieldPoint = [-360, 430 - 40 / 6];
const berthLadder = [-504, 354];

// Pure portion of the T-054 descriptor. The registry supplies the sliced boot hook.
export const TIDEWELL_REGION = freeze({
  id: 'T', district: 'tidewell', region: 'Reeds', parentId: 'Reeds', phase: 2,
  name: 'Tidewell Key', aliasZh: '潮井岛', aliases: ['潮井岛', 'Tidewell 岛'],
  bounds: [rect.x0, rect.x1, rect.z0, rect.z1], map: { anchor: [-440, 410] },
  neighbourhoods: [
    ['T1', 'Slipway Reach', '船台湾', [-585, -504, 338, 403], [-550, 380]],
    ['T2', 'Auction Quay', '拍卖码头', [-504, -440, 338, 403], [-474, 368]],
    ['T3', 'Tank Square', '水塔广场', [-440, -305, 338, 439], [-356, 387]],
    ['T4', 'Shift Row', '轮班街', [-585, -440, 403, 492], [-508, 436]],
    ['T5', 'First Light', '晨光里', [-440, -305, 439, 492], [-376, 468]],
  ].map(([id, name, aliasZh, bounds, anchor]) => ({
    id, name, aliasZh, aliases: [aliasZh], bounds, map: { anchor },
    parentId: 'T', region: 'Reeds', district: 'tidewell', phase: 2,
  })),
  bootName: 'tidewell', memory: 'tidewell', nav: ['drive', 'walk', 'boat', 'air'],
  size: 'L', budget: { calls: 10, triangles: 160000, geometryBytes: 9000000, buildMs: 200 },
  cull: { show: 240, hide: 270, start: 210, end: 240 },
});

export const TIDEWELL = freeze({
  region: TIDEWELL_REGION, rect, polygon: TIDEWELL_POLYGON, groundY: 0, waterY: -0.6,
  // Stations increase from South Cove towards Sawgrass. Only the half-cell
  // joins cut geometry. Shore and vertex surveys are rounded to centimetres.
  stations: {
    shores: [991.69, 1276.16], vertices: [1006.73, 1128.38, 1248.80],
    inset: 5, rawDry: [998, 1268], dilation: 6, dry: [1004, 1262], joins: [1003.5, 1262.5],
    lagoon: {
      centre: 1347.29, call: 1282.29, stops: [1322.29, 1372.29],
      gates: [1330.29, 1364.29], hinges: [1336.29, 1358.29],
    },
  },
  streets: {
    main: { link: 'lantern', vertices: [6, 7, 8], halfWidth: 5, lane: 2.2, walk: 3, asphaltY: 0.02, kerbY: 0.16 },
    signal: { vertex: 7, centre: junction, halfExtent: 8, cycle: 30 },
    market: { width: 8, pts: [junction, [-440, 384], [-400, 352]] },
    reserve: { halfWidth: 10, chord: [junction, northGate], spur: [[-400, 352], northGate, [-360, 250], [-322, 150], [-318, 53]] },
    loop: { width: 8, pts: [junction, [-440, 450], [-360, 450], yieldPoint], yield: yieldPoint },
    // Forecourts, loading cuts and bays share their limits with the road grid.
    cuts: [[-540, 388, 6], [-475, 386, 7], [-348, 407, 6], [-324, 407, 6]],
    aprons: [[-351, -321, 402, 407], [-491, -456, 386, 396], [-429, -381, 454, 460], [-371, -356, 454, 460]],
    yardCutX: -540, parkingZ: 457, pylonOffset: 9,
  },
  // Plot envelopes [x0, x1, z0, z1]. Doors and counter approaches stay outside.
  plots: {
    yard: [-570, -542, 371, 389], hull: [-531, -515, 371, 389], slip: [-536, -504, 338, 366],
    market: [-498, -456, 354, 382], nets: [-497, -461, 343, 351], tank: [-364, -348, 379, 395],
    rooms: [-550, -466, 425, 447], court: [[-421, -381, 461, 475], [-371, -331, 461, 475]],
    burger: [-344, -328, 389, 401],
  },
  anchors: {
    eastGate: [-320, 430], westGate: [-560, 400], northGate, warp: [-326, 422],
    twYard: [-550, 392], twBerth: [-509, 354], twMarket: [-474, 385], twCourt: [-401, 458],
    twBurger: [-336, 404], tank: [-356, 387], tankDoor: [-356, 398],
    inletHead: [-520, 367], auctionSteps: [-451, 350], southWash: [-480, 488],
    breezeway: [-376, 457], gallery: [-356, 396], galleryY: 18,
    pelicans: [[-535, 344], [-505, 344]], crabs: [-451, 346], skimmerZ: [498, 510],
  },
  water: {
    slipClearX: [-530, -514], berthLadder,
    ladders: [[-536, 354], berthLadder, [-462, 338], [-305, 405], [-376, 492], [-520, 492], [-585, 432]],
    // Each station has two sides. Keep all other link ladders, including the four at Lagoon.
    retireStations: [1080, 1210], lagoonLandings: [1325.29, 1369.29], shelterBeyondRail: 40,
    // The park mouth and the test boat's launch are existing data. The bends
    // connecting them are a reserved track, not a new dredged channel.
    approach: [[-748, 360], [-700, 390], [-666, 397], [-650, 360], [-634, 323]],
    testLaunch: [-662, 387], width: 18, throat: 15, minLift: 0.92, targetDepth: 1.7,
    sailB: [[-550, 530], [-320, 530], [-285, 564], [-320, 598], [-550, 598], [-585, 564]],
  },
  target: { calls: 6, triangles: 48000, geometryBytes: 6000000, lightMapBytes: 250000, extraNavCells: 0, maxGrowth: 0.10 },
  // [eye x,y,z, target x,y,z] for debug.shot and tests/viewperf.py.
  cameras: {
    east: [-320, 3, 430, -440, 4, 410],
    auction: [-474, 2, 395, -474, 4, 370],
    lagoon: [-666, 3, 397, -550, 6, 390],
    south: [-445, 3, 548, -356, 20, 387],
    tower: [-356, 19.6, 396, -550, 3, 400],
  },
});
