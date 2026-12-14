// Back Avenue 2. Model coordinates are relative to the lot centre, with +z towards the road.
import { rng, box } from '../core/util.js';
import { TYPES, build } from './backRowModels.js';

const ROOMS = { eat: 'diner', shop: 'mart', arcade: 'arcade' };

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

// Called inside addDetails before the old town is merged. No separate scene children or
// materials, and no full-lot collision box over a courtyard, driveway or public space.
export function addBackRow(L, solid, neon, glows, footBox, doors) {
  for (const b of L.backRow) {
    const { cx, cz } = b, model = build(b.type, b);
    solid.push(model.solid.translate(cx, 0, cz));
    if (model.neon) neon.push(model.neon.translate(cx, 0, cz));
    for (const [x, y, z, color, size] of model.glows) glows.push([cx + x, y, cz + z, color, size, 0]);
    b.roofY = model.roofY;
    b.h = Math.max(0, b.roofY - 1.4); // districts adds the old town's cornice height
    b.doors = model.doors.map(d => ({ ...d, x: cx + d.x, z: cz + d.z }));
    for (const d of b.doors) doors.push({ what: b.name + ' door', x: d.x, z: d.z });
    let roof;
    for (const c of model.colliders) {
      const x0 = cx + c.x0, x1 = cx + c.x1, z0 = cz + c.z0, z1 = cz + c.z1;
      footBox(b.name, x0, x1, z0, z1);
      // A player standing on the roof must be above the wall's collision height.
      const top = !b.open && b.roofY > 0 && Math.abs(c.h - b.roofY) < 0.6;
      L.solids.push({ x0, x1, z0, z1, h: top ? b.roofY - 0.05 : c.h, b });
      if (top) {
        L.surf.rect(x0, x1, z0, z1, b.roofY, 'roof', { b });
        const area = (x1 - x0) * (z1 - z0);
        if (!roof || area > roof.area) roof = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, area };
      }
    }
    if (roof) {
      const out = { x: b.x0 + 2, z: b.z1 + 1.5, yaw: 0 };
      b.door = L.surf.door(roof.x, roof.z, b.roofY, out, b);
      solid.push(box(1.4, 0.1, 1.4, roof.x, b.roofY + 0.05, roof.z, '#48445c'));
    }
    if (b.service) addVenue(L, b);
  }
}
