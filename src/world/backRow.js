// Back Avenue 2 and the coastal north edge behind it.
// Model coordinates for back-row lots are relative to the lot centre, with +z towards the road.
import { rng, box, PI } from '../core/util.js';
import { TYPES, build } from './backRowModels.js';
import {
  coastalShed,
  yardPergola,
  fenceRun,
  rearDoorCluster,
  coastalLanternPost,
  walkwayBollard,
  yardBench,
  picnicTable,
  laundryLine,
  yardPlanter,
  utilityCluster,
  seawallLookout,
  sideStreetLanding,
  serviceLaneStrip,
} from './northEdgeModels.js';

const ROOMS = { eat: 'diner', shop: 'mart', arcade: 'arcade' };
const HX = 300, HZ = 150;
const SIDE_X = [-200, -100, 0, 100, 200];
const BLOCKS = [[-288, -206.5], [-193.5, -106.5], [-93.5, -6.5], [6.5, 93.5], [106.5, 193.5], [206.5, 288]];
const LANE_Z = -134.9;
const FLOWERS = ['#ff4fa3', '#ffd447', '#ff8a3d', '#b388ff', '#fbf7f0', '#ff6a8a'];
const WATERFRONT_NORTH = [-234, -150, -78, 65, 146, 223];

// Keep the original frontage and never stretch a model beyond its declared range.
export function planBackRow(lots, blocks) {
  const random = rng(9186);
  const fits = (b, t) => b.w >= t.w[0] && b.d >= t.d[0];
  const types = new Map(), counts = new Map();
  function assign(b, t) {
    types.set(b, t);
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  // Reserve one site per service before dealing the other types. Spread them along the avenue.
  for (const [kind, target] of [['arcade', 150], ['shop', -150], ['eat', 0]]) {
    const candidates = TYPES.filter(t => t.venue === kind);
    const b = lots.filter(b => !types.has(b) && candidates.some(t => fits(b, t)))
      .sort((a, b) => Math.abs(a.cx - target) - Math.abs(b.cx - target))[0];
    if (!b) throw Error('No back-row site for ' + kind);
    assign(b, candidates.find(t => fits(b, t)));
    b.service = kind;
  }
  // Give the smallest remaining parcel in each block to the neighbourhood.
  const open = new Set();
  for (const [left, right] of blocks) {
    const candidates = lots.filter(b => b.cx > left && b.cx < right && !types.has(b) && TYPES.some(t => t.open && fits(b, t)));
    if (!candidates.length) throw Error('No open lot in block at ' + left);
    open.add(candidates.sort((a, b) => a.w - b.w)[0]);
  }
  for (const [i, b] of lots.entries()) {
    if (!types.has(b)) {
      const choices = TYPES.filter(t => t.open === open.has(b) && fits(b, t)
        && t !== types.get(lots[i - 1]) && t !== types.get(lots[i + 1]));
      // Prefer unused types, then alternate the decorative ones. Only the reserved doors get rings.
      const score = t => (counts.get(t) || 0) + (ROOMS[t.venue] ? lots.length : 0);
      const min = Math.min(...choices.map(score)), pool = choices.filter(t => score(t) === min);
      if (!pool.length) throw Error('No back-row type for lot ' + i);
      assign(b, pool[Math.floor(random() * pool.length)]);
    }
    const t = types.get(b);
    b.type = t.id; b.name = t.label; b.open = t.open;
    b.seed = Math.floor(random() * 0x100000000);
    b.floors = t.floors[0] + Math.floor(random() * (t.floors[1] - t.floors[0] + 1));
    b.w = Math.min(b.w, t.w[1]); b.d = Math.min(b.d, t.d[1]);
    b.x0 = b.cx - b.w / 2; b.x1 = b.cx + b.w / 2;
    b.z0 = b.z1 - b.d; b.cz = b.z1 - b.d / 2;
  }
}

// Register the real door, including any setback from the lot edge. A separate key keeps the
// room cache, exit and story triggers independent of the original venue that supplies the interior.
function addVenue(L, b) {
  const door = b.doors.find(d => d.kind === 'venue') || b.doors[0];
  if (!door) throw Error('Missing back-row venue door for ' + b.type);
  const nx = Math.sin(door.yaw), nz = Math.cos(door.yaw), out = 2.3;
  const key = b.venue = 'back_' + b.service;
  L.venues[key] = {
    key, b, name: b.name, title: b.name.toUpperCase(), venue: true, roomType: ROOMS[b.service],
    color: b.neon, face: door.yaw, nx, nz, out, exit: 1.05, camOff: 0.35,
    x: door.x + nx * out, z: door.z + nz * out,
  };
}

function addLifeDoor(L, b, key, name) {
  const door = b.doors.find(d => d.kind === 'door');
  const nx = Math.sin(door.yaw), nz = Math.cos(door.yaw), out = 1.45;
  L.venues[key] = {
    key, b, name, title: name.toUpperCase(), venue: true, lifeDoor: door, along: door.x - b.cx,
    color: b.neon, nx, nz, out, exit: 1.35, camOff: 0.35,
    x: door.x + nx * out, z: door.z + nz * out,
  };
}

// Called inside addDetails before the old town is merged. No separate scene children or
// materials, and no full-lot collision box over a courtyard, driveway or public space.
export function addBackRow(L, solid, neon, glows, footBox, doors) {
  const rearWalls = new Map();
  for (const b of L.backRow) {
    const { cx, cz } = b, model = build(b.type, b);
    solid.push(model.solid.translate(cx, 0, cz));
    if (model.neon) neon.push(model.neon.translate(cx, 0, cz));
    for (const [x, y, z, color, size] of model.glows) glows.push([cx + x, y, cz + z, color, size, 0]);
    b.roofY = model.roofY;
    b.h = Math.max(0, b.roofY - 1.4); // districts adds the old town's cornice height
    b.doors = model.doors.map(d => ({ ...d, x: cx + d.x, z: cz + d.z }));
    for (const d of b.doors) doors.push({ what: b.name + ' door', x: d.x, z: d.z });
    let roof, rearWall = null;
    for (const c of model.colliders) {
      const x0 = cx + c.x0, x1 = cx + c.x1, z0 = cz + c.z0, z1 = cz + c.z1;
      footBox(b.name, x0, x1, z0, z1);
      if (!b.open && c.h >= 3.5 && (x1 - x0) >= 6 && Math.abs(z0 - b.z0) < 0.65) {
        if (!rearWall || (x1 - x0) > (rearWall.x1 - rearWall.x0)) rearWall = { x0, x1, z0, h: c.h };
      }
      // A player standing on the roof must be above the wall's collision height.
      const top = !b.open && b.roofY > 0 && Math.abs(c.h - b.roofY) < 0.6;
      L.solids.push({ x0, x1, z0, z1, h: top ? b.roofY - 0.05 : c.h, b });
      if (top) {
        L.surf.rect(x0, x1, z0, z1, b.roofY, 'roof', { b });
        const area = (x1 - x0) * (z1 - z0);
        if (!roof || area > roof.area) roof = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, area };
      }
    }
    if (rearWall) rearWalls.set(b, rearWall);
    if (roof) {
      const out = { x: b.x0 + 2, z: b.z1 + 1.5, yaw: 0 };
      b.door = L.surf.door(roof.x, roof.z, b.roofY, out, b);
      solid.push(box(1.4, 0.1, 1.4, roof.x, b.roofY + 0.05, roof.z, '#48445c'));
    }
    if (b.service) addVenue(L, b);
    if (b.type === 'bodega' && !L.venues.sunburst) addLifeDoor(L, b, 'sunburst', b.name);
    if (b.type === 'diner' && !L.venues.spinwash) addLifeDoor(L, b, 'spinwash', 'Spin Cycle');
  }
  addNorthEdge(L, solid, neon, glows, footBox, rearWalls);
}

// Dress the continuous north strip behind Back Avenue 2 (z = -113..-150) as a lived-in coastal
// edge with fenced yards, sheds, pergolas, palms, seawall lookouts, lit side-street termini,
// and a clear, lit service lane along z = -134.9. Everything merges into Old Town's existing
// batches (0 extra draw calls) and paints its warm pools into L.lampMap on both Low and High.
function addNorthEdge(L, solid, neon, glows, footBox, rearWalls) {
  const rand = rng(9212);
  const P = L.props;
  const lightPools = [];
  const placed = [];

  const emit = (part) => {
    if (part.solid) solid.push(part.solid);
    if (part.neon) neon.push(part.neon);
    for (const g of part.glows) glows.push(g);
  };
  const addPool = (x, z, r, a, rgb = '255,196,128') => {
    lightPools.push({ x, z, r, a, rgb });
  };
  const hitsRoad = (x, z, hx, hz) =>
    z + hz > -140.25 && SIDE_X.some((s) => x + hx > s - 6.35 && x - hx < s + 6.35);
  const clearOfTreesAndLamps = (x, z, r) => {
    for (const p of L.palms) if (Math.hypot(p.x - x, p.z - z) < r + 0.85) return false;
    for (const l of L.lamps) if (Math.hypot(l.x - x, l.z - z) < r + 0.75) return false;
    return placed.every(([px, pz, pr]) => Math.hypot(px - x, pz - z) >= r + pr + 0.2);
  };
  const reserve = (x, z, r) => placed.push([x, z, r]);

  const addBoxCol = (tag, x, z, w, d, h, yaw = 0) => {
    const rot = Math.abs(Math.sin(yaw)) > 0.7;
    const hw = (rot ? d : w) / 2, hd = (rot ? w : d) / 2;
    if (hitsRoad(x, z, hw, hd)) return false;
    const col = P.box(x, z, w, d, h, yaw);
    col.tag = 'northEdge:' + tag;
    footBox('north edge: ' + tag, x - hw, x + hw, z - hd, z + hd);
    return true;
  };

  const addSeatBench = (x, z, yaw, frame, slat, baseY = 0) => {
    if (!addBoxCol('bench', x, z, 1.80, 0.62, baseY + 0.92, yaw)) return;
    emit(yardBench({ x, y: baseY, z, yaw, frame, slat }));
    const s = Math.sin(yaw), c = Math.cos(yaw);
    for (const o of [-0.46, 0.46]) {
      P.seat(x + c * o + s * 0.08, z - s * o + c * 0.08, yaw, baseY + 0.50, 'bench');
    }
    reserve(x, z, 1.0);
  };

  const addYardPalm = (x, z) => {
    if (Math.abs(x) > 287.5 || hitsRoad(x, z, 0.55, 0.55) || !clearOfTreesAndLamps(x, z, 1.35)) return false;
    const s = 0.82 + rand() * 0.34, yaw = rand() * PI * 2;
    const p = { x, z, s, yaw };
    p.col = P.circle(x, z, 0.3 * s, 8);
    p.col.tag = 'palm';
    p.col.i = L.palms.length;
    L.palms.push(p);
    reserve(x, z, 0.9);
    return true;
  };

  const addPlanterBox = (x, z, w, d, trim, yaw = 0) => {
    const rot = Math.abs(Math.sin(yaw)) > 0.7;
    const hw = (rot ? d : w) / 2, hd = (rot ? w : d) / 2;
    if (hitsRoad(x, z, hw, hd) || !clearOfTreesAndLamps(x, z, Math.max(hw, hd) + 0.15)) return false;
    addBoxCol('planter', x, z, w, d, 0.56, yaw);
    emit(yardPlanter({ x, z, w, d, trim, yaw }));
    const n = w > 2.3 ? 2 : 1;
    const s = Math.sin(yaw), c = Math.cos(yaw);
    for (let i = 0; i < n; i++) {
      const lx = n === 1 ? 0 : (i ? 0.55 : -0.55);
      const lz = (rand() - 0.5) * (d * 0.25);
      L.planters.push({
        x: x + lx * c + lz * s,
        z: z - lx * s + lz * c,
        y: 0.50,
        s: 0.98 + rand() * 0.28,
        yaw: rand() * PI * 2,
        c: FLOWERS[Math.floor(rand() * FLOWERS.length)],
        grass: rand() < 0.25,
      });
    }
    reserve(x, z, Math.max(hw, hd));
    return true;
  };

  const placeFixture = (kind, x, z, trim, shifts = [0, 1.8, -1.8, 3.4, -3.4]) => {
    for (const dx of shifts) {
      const px = x + dx;
      if (Math.abs(px) > 287.5 || hitsRoad(px, z, 0.4, 0.4) || !clearOfTreesAndLamps(px, z, 0.85)) continue;
      if (kind === 'lantern') {
        addBoxCol('lantern', px, z, 0.44, 0.44, 3.45);
        emit(coastalLanternPost({ x: px, z, trim }));
        addPool(px, z, 12.0, 0.62);
      } else {
        addBoxCol('bollard', px, z, 0.32, 0.32, 0.92);
        emit(walkwayBollard({ x: px, z, cap: trim }));
        addPool(px, z, 9.5, 0.52);
      }
      reserve(px, z, 0.5);
      return true;
    }
    return false;
  };

  // --- 1. Continuous flush coastal service lane / walkway along z = -134.9 (strictly clear of roads)
  for (const [x0, x1] of BLOCKS) {
    const cx = (x0 + x1) / 2, len = x1 - x0;
    emit(serviceLaneStrip({ x: cx, z: LANE_Z, len }));
    // Rhythm of coastal lantern posts & bollards along both edges of the lane (keeps z = -132.2..-137.8 100% open)
    const count = Math.max(3, Math.round(len / 22));
    for (let i = 0; i < count; i++) {
      const fx = x0 + 8 + ((len - 16) * i) / (count - 1);
      const northSide = i % 2 === 0;
      const fz = northSide ? -138.15 : -131.75;
      const trim = i % 2 === 0 ? '#27c9bf' : '#f58478';
      placeFixture(northSide ? 'lantern' : 'bollard', fx, fz, trim);
    }
  }

  // --- 2. Side-street seawall termini: paved path to seawall + twin wayfinding lanterns + warm pools
  for (const [si, sx] of SIDE_X.entries()) {
    const accent = si % 2 === 0 ? '#27c9bf' : '#f58478';
    emit(sideStreetLanding({ x: sx, z: -144.8, accent }));
    // Corner planters built inside sideStreetLanding sit at (sx +- 5.85, -142.0): register colliders & flowers
    for (const side of [-1, 1]) {
      const px = sx + side * 5.85, pz = -142.0;
      addBoxCol('landing planter', px, pz, 1.7, 1.1, 0.56);
      L.planters.push({
        x: px,
        z: pz,
        y: 0.50,
        s: 1.05 + rand() * 0.2,
        yaw: rand() * PI * 2,
        c: FLOWERS[Math.floor(rand() * FLOWERS.length)],
        grass: false,
      });
      reserve(px, pz, 0.9);
      placeFixture('lantern', sx + side * 7.6, -140.9, accent, [0, side * 1.4, side * 2.8]);
    }
    // Warm pools marking the turn-off along the north lane and lighting the path right to the seawall
    addPool(sx, -137.2, 12.5, 0.64);
    addPool(sx, -144.8, 11.0, 0.58);
  }

  // --- 3. Seawall lookouts along the north grass (clear of palms, side streets & waterfront stands)
  const lookoutSpots = [-258, -176, -62, 166, 264];
  for (const [li, lx] of lookoutSpots.entries()) {
    const lz = -146.4;
    if (WATERFRONT_NORTH.some((wx) => Math.abs(wx - lx) < 5.5)) continue;
    if (!clearOfTreesAndLamps(lx, lz, 2.2)) continue;
    const accent = li % 2 === 0 ? '#27c9bf' : '#f58478';
    emit(seawallLookout({ x: lx, z: lz, accent }));
    // Colliders & sittable seats for the two lookout benches (facing the bay, yaw = PI)
    for (const bx of [-1.45, 1.45]) {
      addBoxCol('lookout bench', lx + bx, lz + 0.45, 1.80, 0.62, 1.00, PI);
      for (const o of [-0.46, 0.46]) P.seat(lx + bx - o, lz + 0.45 - 0.08, PI, 0.58, 'bench');
    }
    addBoxCol('lookout viewer', lx, lz - 0.86, 0.40, 0.40, 1.55);
    addBoxCol('lookout lantern', lx - 2.55, lz - 0.95, 0.44, 0.44, 3.53);
    addPool(lx - 2.55, lz - 0.95, 10.5, 0.60);
    reserve(lx, lz, 3.1);
    addYardPalm(lx + 4.3, -143.6);
  }

  // Give the 15 existing north seawall lamps (edges.js: x = -288.4 + 40*k, z = -149.6) ground light pools
  for (let x = -288.4; x < HX - 4; x += 40) addPool(x, -148.5, 7.5, 0.42);

  // --- 4. Dress every back-row lot's rear yard (strictly north of b.z0, south of z = -131.6)
  const sortedLots = [...L.backRow].sort((a, b) => a.x0 - b.x0);
  let shedCount = 0, pergolaCount = 0;

  for (const [idx, b] of sortedLots.entries()) {
    const yardZ0 = -130.9;                      // north yard boundary (clears service lane at -132.5)
    const yardZ1 = b.z0 - 0.4;                  // south yard boundary (strictly north of lot geometry)
    const depth = yardZ1 - yardZ0;              // ~7.5..8.5 m behind deep lots, ~14..17 m behind wide setbacks
    const wideSetback = depth >= 12.5;
    const x0 = b.x0 + 0.45, x1 = b.x1 - 0.45, w = x1 - x0, cx = (x0 + x1) / 2;
    const accent = idx % 2 === 0 ? '#27c9bf' : '#f58478';

    // Rear service doorway cluster flush against buildings that have a solid blank north wall
    const wall = rearWalls.get(b);
    if (wall && (wall.x1 - wall.x0) >= 7.5) {
      const dx = (wall.x0 + wall.x1) / 2 + (idx % 2 ? -1.4 : 1.4);
      const clampedX = Math.max(wall.x0 + 3.2, Math.min(wall.x1 - 3.2, dx));
      const wz = wall.z0 - 0.04;
      emit(rearDoorCluster({ x: clampedX, z: wz, yaw: PI, accent, variant: idx }));
      // Collider for the side condenser/bins offset along local +X (world -X at yaw = PI)
      addBoxCol('rear utility', clampedX - 1.75, wz - 0.38, 1.30, 0.65, 0.90);
      addPool(clampedX + 0.78, wz - 1.2, 8.5, 0.50);
      reserve(clampedX, wz - 0.8, 2.2);
    }

    if (b.open) {
      // Open parcels stay open & breezy: low timber post-and-rail wings framing a wide central entry
      const wing = Math.min(4.2, w * 0.22);
      for (const side of [-1, 1]) {
        const fx = side < 0 ? x0 + wing / 2 : x1 - wing / 2;
        if (addBoxCol('open rail', fx, yardZ0, wing, 0.24, 0.86)) {
          emit(fenceRun({ x: fx, z: yardZ0, len: wing, style: 'rail', accent }));
        }
      }
      if (wideSetback) {
        // Wide open setbacks (Hibiscus Garden & Back Bay Court): inviting community overlook pocket
        const pz = (yardZ0 + yardZ1) / 2 + 0.4;
        const perX = cx - w * 0.16;
        emit(yardPergola({ x: perX, z: pz, w: 4.8, d: 3.2 }));
        addPool(perX, pz, 11.0, 0.58);
        for (const sx of [-2.28, 2.28]) for (const sz of [-1.48, 1.48]) {
          addBoxCol('pergola post', perX + sx, pz + sz, 0.24, 0.24, 2.8);
        }
        addSeatBench(perX, pz + 0.55, PI, '#1a8f8a', '#fbf7f0', 0.08);
        addSeatBench(perX, pz - 0.55, 0, '#1a8f8a', '#fbf7f0', 0.08);
        // Stepping stones linking the lot to the north service lane
        for (let stz = yardZ0 + 1.0; stz < yardZ1 - 0.8; stz += 2.1) {
          solid.push(box(1.3, 0.04, 0.85, cx + w * 0.18, 0.02, stz, '#e4d8ca'));
        }
        addPlanterBox(cx + w * 0.34, yardZ0 + 1.8, 2.2, 1.0, accent);
        // Utility / potting bench on garden, surfboard rack on court
        const ux = cx + w * 0.30, uz = yardZ1 - 2.4;
        if (addBoxCol('yard utility', ux, uz, 2.0, 0.9, 1.2)) {
          emit(utilityCluster({ x: ux, z: uz, yaw: PI, variant: b.type === 'garden' ? 1 : 0 }));
        }
        addYardPalm(x1 - 2.2, yardZ0 + 2.2);
      } else {
        // Deep open parcels (park, billboard lot, car parks): corner planter + park bench + palm
        addPlanterBox(x0 + 2.0, yardZ0 + 1.3, 2.2, 0.95, accent);
        if (b.type === 'park') addSeatBench(cx, yardZ0 + 1.6, PI, '#2d2640', '#c49366');
        if (idx % 2 === 0) addYardPalm(x1 - 2.2, yardZ0 + 3.6);
      }
      continue;
    }

    // --- Fenced rear yards for the 12 building lots
    const fenceStyle = idx % 2 === 0 ? 'slat' : 'breeze';
    const gateW = 3.2;
    const gateX = cx + (idx % 3 === 0 ? -1.8 : idx % 3 === 1 ? 1.8 : 0);
    const leftLen = Math.max(0, (gateX - gateW / 2) - x0);
    const rightLen = Math.max(0, x1 - (gateX + gateW / 2));

    if (leftLen >= 1.4 && addBoxCol('fence', x0 + leftLen / 2, yardZ0, leftLen, 0.28, 1.26)) {
      emit(fenceRun({ x: x0 + leftLen / 2, z: yardZ0, len: leftLen, style: fenceStyle, accent }));
    }
    if (rightLen >= 1.4 && addBoxCol('fence', x1 - rightLen / 2, yardZ0, rightLen, 0.28, 1.26)) {
      emit(fenceRun({ x: x1 - rightLen / 2, z: yardZ0, len: rightLen, style: fenceStyle, accent }));
    }
    // Side fence returns (stop shy of the rear wall so inter-lot alleys stay clean)
    const sideLen = Math.min(depth - 1.4, 4.8);
    if (sideLen >= 1.6) {
      const szMid = yardZ0 + sideLen / 2 + 0.14;
      for (const fx of [x0 + 0.14, x1 - 0.14]) {
        if (addBoxCol('side fence', fx, szMid, 0.28, sideLen, 1.26)) {
          emit(fenceRun({ x: fx, z: szMid, len: sideLen, style: fenceStyle, accent, yaw: PI / 2 }));
        }
      }
    }
    // Stepping stones from the open backyard gate into the yard
    for (let stz = yardZ0 + 0.7; stz < Math.min(yardZ1 - 1.2, yardZ0 + 6.5); stz += 1.95) {
      solid.push(box(1.15, 0.04, 0.72, gateX, 0.02, stz, '#e4d8ca'));
    }

    // Place a backyard shed on 8 of the 12 building lots (always on the wider side of the gate)
    const shedSide = leftLen >= rightLen ? -1 : 1;
    const wantShed = wideSetback ? (b.type === 'wash' || b.type === 'motel') : (shedCount < 6 || idx < 6);
    if (wantShed && (shedSide < 0 ? leftLen : rightLen) >= 5.2) {
      const sx = shedSide < 0 ? x0 + 2.8 : x1 - 2.8;
      const sz = yardZ0 + 2.6;
      const syaw = shedSide < 0 ? PI / 2 : -PI / 2;
      if (addBoxCol('shed', sx, sz, 3.8, 3.2, 3.6, syaw)) {
        emit(coastalShed({ x: sx, z: sz, yaw: syaw, variant: shedCount }));
        addPool(sx + Math.sin(syaw) * 2.1, sz + Math.cos(syaw) * 2.1, 8.5, 0.52);
        reserve(sx, sz, 2.3);
        shedCount++;
      }
    }

    // Opposite side of the yard: pergola (on wide setbacks), picnic table, clothesline, bench & clutter
    const altSide = -shedSide;
    const altX = altSide < 0 ? x0 + Math.min(4.6, leftLen * 0.55) : x1 - Math.min(4.6, rightLen * 0.55);

    if (wideSetback) {
      // Wide setback courtyard behind apartments, wash, rink & motel
      const perX = altSide < 0 ? x0 + Math.max(3.6, w * 0.28) : x1 - Math.max(3.6, w * 0.28);
      const perZ = yardZ0 + depth * 0.52;
      emit(yardPergola({ x: perX, z: perZ, w: 4.6, d: 3.2 }));
      addPool(perX, perZ, 11.0, 0.58);
      for (const sx of [-2.18, 2.18]) for (const sz of [-1.48, 1.48]) {
        addBoxCol('pergola post', perX + sx, perZ + sz, 0.24, 0.24, 2.8);
      }
      if (pergolaCount % 2 === 0) {
        if (addBoxCol('picnic table', perX, perZ, 2.0, 1.55, 0.78)) {
          emit(picnicTable({ x: perX, y: 0.08, z: perZ }));
        }
      } else {
        addSeatBench(perX, perZ + 0.55, PI, '#2d2640', '#fbf7f0', 0.08);
      }
      pergolaCount++;

      // Second lived-in element in the spacious rear courtyard
      const midX = shedSide < 0 ? x0 + 4.4 : x1 - 4.4;
      const midZ = yardZ1 - 3.6;
      if (b.type === 'apartments' || b.type === 'motel') {
        if (addBoxCol('clothesline', midX, midZ, 3.4, 0.65, 2.15)) {
          emit(laundryLine({ x: midX, z: midZ }));
        }
      } else if (addBoxCol('yard utility', midX, midZ, 2.2, 0.9, 1.4)) {
        emit(utilityCluster({ x: midX, z: midZ, yaw: PI, variant: idx }));
      }
      addPlanterBox(cx, yardZ1 - 2.2, 2.2, 1.0, accent);
      addYardPalm(x0 + 2.2, yardZ1 - 2.2);
    } else {
      // Cozy ~8 m deep backyard
      const uz = yardZ0 + 3.0;
      if (idx % 3 === 0) {
        if (clearOfTreesAndLamps(altX, uz, 1.4) && addBoxCol('picnic table', altX, uz, 2.0, 1.55, 0.78)) {
          emit(picnicTable({ x: altX, z: uz }));
          reserve(altX, uz, 1.5);
        }
      } else if (idx % 3 === 1) {
        if (clearOfTreesAndLamps(altX, uz, 1.8) && addBoxCol('clothesline', altX, uz, 3.4, 0.65, 2.15)) {
          emit(laundryLine({ x: altX, z: uz }));
          reserve(altX, uz, 1.8);
        }
      } else if (clearOfTreesAndLamps(altX, uz, 1.1)) {
        addSeatBench(altX, uz, PI, '#1a8f8a', '#c49366');
      }
      if (w >= 22) {
        const clX = altSide < 0 ? x0 + 2.2 : x1 - 2.2;
        const clZ = yardZ1 - 1.6;
        if (clearOfTreesAndLamps(clX, clZ, 1.4) && addBoxCol('yard utility', clX, clZ, 2.1, 0.85, 1.35)) {
          emit(utilityCluster({ x: clX, z: clZ, yaw: PI, variant: idx }));
          reserve(clX, clZ, 1.3);
        }
      }
      addPlanterBox(gateX + (altSide * 2.6), yardZ0 + 1.0, 2.0, 0.9, accent);
      if (idx % 2 === 0) addYardPalm(altSide < 0 ? x0 + 1.9 : x1 - 1.9, yardZ1 - 2.0);
    }
  }

  // --- 5. Paint north-edge warm light pools into Old Town's ground lamp map on both Low and High
  if (L.lampMap && L.lampMap.tex && L.lampMap.tex.image && !L.lampMap._northEdgeWrapped) {
    const baseRepaint = L.lampMap.repaint.bind(L.lampMap);
    const canvas = L.lampMap.tex.image;
    const ctx = canvas.getContext('2d');
    const drawPool = (x, z, rad, a, rgb) => {
      const px = x + HX, pz = z + HZ;
      const g = ctx.createRadialGradient(px, pz, 0, px, pz, rad);
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(0.45, `rgba(${rgb},${a * 0.42})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(px - rad, pz - rad, rad * 2, rad * 2);
    };
    L.lampMap.repaint = () => {
      baseRepaint();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of lightPools) drawPool(p.x, p.z, p.r, p.a, p.rgb);
      ctx.restore();
      L.lampMap.tex.needsUpdate = true;
    };
    L.lampMap._northEdgeWrapped = true;
  }
}
