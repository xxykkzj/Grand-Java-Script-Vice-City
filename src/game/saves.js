// Saving and resuming: one autosave slot in localStorage (SAVE_KEY), versioned.
//   profile  the outfit worn and owned, the story chapter, gifts, hair and cap, blasters and ammo, the snorkel
//            vest, the arcade best, stunts found, odd jobs done (kept on every write)
//   world    cash, health, where you are (on foot, in a car / bike / helicopter of the same type and colour, or at
//            a venue's street door), the clock and the weather. Only taken in a clean moment: never with heat on
//            you, during a scene, while down or totalled, in the air or in the water. Otherwise the last clean
//            one stays, so a reload can't shake the Coast Patrol or wake you up somewhere broken.
// A story job in progress isn't kept: CONTINUE puts you back before it started (its giver has it again).
// Autosaves: every AUTOSAVE_S of play, soon after you go in or out of a place, a job step, a respawn, getting
// in or out of a vehicle, on every purchase / haircut (game.persist), when the tab is hidden and on pagehide.
// The motel bed is the manual save. Settings has Export / Import (a code with a checksum, or a .json file).
// Get unstuck and world snapshots share a once-per-second, in-memory fallback for unsafe positions.
import { onLand, onRoad, zoneName } from '../world/layout.js';
import { WL } from '../world/sea.js';
import { nextSolidIndex, pushOut } from '../core/util.js';
import { WEATHER } from '../world/environment.js';
import { STORY_LINE, OUTFITS, SIDE_JOBS, PERKS } from './story.js';
import { DEFAULT_HAIR, fixHair } from './salon.js';
import { HOMES, HOME_IDS } from './homes.js';
import { COURSES, TRIAL_LIMIT } from './palisade.js';
import { START_CASH } from './rules.js';
import { BOAT_IDS } from '../vehicles/boatmodels.js';
import { BUSY } from './playerState.js';

export const SAVE_KEY = 'neon-coast-save-2';
const OLD_KEY = 'neon-coast-save-1';
// schema 3 adds the homes (owned, the car in each parking bay, the last one slept in); schema 4 the boats you own
// (each moored at its private berth) and, in the world snapshot, the boat you are aboard. A schema-2 or -3 slot or
// code still loads (the new fields just start empty). Schema 5 adds Act II: the story chapter runs on past Act I's
// four jobs (STORY_LINE), the side jobs done (side) and the perks they and Act II unlocked (perks); a schema-2 to -4
// slot loads with none of either (a finished Act I simply opens Act II)
// Schema 6 adds Sawgrass Key (park): the album pages photographed, the best slalom time, airboat rentals, badges and
// photo filters; a schema-2 to -5 slot loads with an empty park profile (nothing photographed yet). The album's
// snapshots are kept in their own key (game/park.js ALBUM_KEY), not in the slot or the export code
// Schema 7 adds Palisade trial bests in seconds and Drive-In visits. Schemas 2–6 start with neither.
// Villa Sol reuses homes, garage and lastHome. Stunt discoveries still use stunts.
const VERSION = 7, CODE_TAG = 'NEONCOAST2', OK_V = (v) => Number.isInteger(v) && v >= 2 && v <= VERSION;
const AUTOSAVE_S = 50, MIN_GAP = 3000;
export const START = { x: -10, z: 67, yaw: Math.PI / 2 };
const $ = (id) => document.getElementById(id);
const fin = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const parkDefaults = () => ({ album: {}, best: {}, rents: 0, badges: [], filters: [], filter: null, visits: 0, shown: 0, done: 0, relic: 0 });
export const profileDefaults = () => ({ outfit: 'classic', owned: [], story: 0, gift: {}, arms: {}, armsIntro: 0, vest: 0, motel: null, arcade: 0, hair: { ...DEFAULT_HAIR }, cap: 1, stunts: [], homes: [], garage: {}, lastHome: null, bankroll: 1, boats: [], side: [], perks: [], park: parkDefaults(), palisade: { best: {}, driveInVisits: 0 }, wp: null, neonYard: null });
const PROFILE_KEYS = Object.keys(profileDefaults());

// FNV-1a over the JSON text: catches a code that got cut short or edited
export function checksum(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
const toB64 = (s) => btoa(unescape(encodeURIComponent(s)));
const fromB64 = (s) => decodeURIComponent(escape(atob(s)));

// ---- validation: anything odd falls back to the default for that field; not an object at all -> null
function cleanWorld(w) {
  if (!w || typeof w !== 'object' || Array.isArray(w)) return null;
  const o = {
    cash: fin(w.cash) ? clamp(Math.floor(w.cash), 0, 1e9) : START_CASH,
    health: fin(w.health) ? clamp(Math.round(w.health), 1, 100) : 100,
    tod: fin(w.tod) ? ((w.tod % 24) + 24) % 24 : 19,
    day: fin(w.day) ? clamp(Math.floor(w.day), 1, 1e6) : 1,
    weather: typeof w.weather === 'string' && WEATHER[w.weather] ? w.weather : 'clear',
    zone: typeof w.zone === 'string' ? w.zone.slice(0, 40) : '',
    venue: typeof w.venue === 'string' && /^[a-z]{2,16}$/.test(w.venue) ? w.venue : null,
    pos: null, vehicle: null, boat: null,
  };
  const p = w.pos;
  if (p && fin(p.x) && fin(p.z) && Math.abs(p.x) < 4000 && Math.abs(p.z) < 4000) o.pos = { x: p.x, y: fin(p.y) ? clamp(p.y, 0, 400) : 0, z: p.z, yaw: fin(p.yaw) ? p.yaw : 0 };
  const v = w.vehicle;
  if (v && ['car', 'bike', 'heli'].includes(v.kind) && fin(v.x) && fin(v.z) && Math.abs(v.x) < 4000 && Math.abs(v.z) < 4000) {
    o.vehicle = { kind: v.kind, type: typeof v.type === 'string' ? v.type.slice(0, 24) : null, color: typeof v.color === 'string' && /^#[0-9a-f]{6}$/i.test(v.color) ? v.color : null,
      x: v.x, z: v.z, yaw: fin(v.yaw) ? v.yaw : 0, y: fin(v.y) ? clamp(v.y, 0, 400) : 0, hi: v.hi === 1 ? 1 : 0 };
  }
  const bt = w.boat;
  if (bt && BOAT_IDS.includes(bt.id) && fin(bt.x) && fin(bt.z) && Math.abs(bt.x) < 4000 && Math.abs(bt.z) < 4000) o.boat = { id: bt.id, x: bt.x, z: bt.z, yaw: fin(bt.yaw) ? bt.yaw : 0, helm: !!bt.helm };
  return o;
}
// The old filter spelling is accepted only at the save boundary.
const currentFilterId = (id) => id === 'pola\u0072oid' ? 'instant' : id;

// Sawgrass Key's part of the profile: anything odd is dropped (album ids are kept even if the album's entries change)
function cleanPark(p) {
  const o = parkDefaults();
  if (!p || typeof p !== 'object' || Array.isArray(p)) return o;
  if (p.album && typeof p.album === 'object' && !Array.isArray(p.album)) for (const id of Object.keys(p.album).slice(0, 80)) {
    const a = p.album[id];
    if (!/^[a-z0-9_-]{1,40}$/i.test(id) || !a || typeof a !== 'object') continue;
    o.album[id] = { d: fin(a.d) ? clamp(Math.floor(a.d), 1, 1e6) : 1, h: fin(a.h) ? clamp(a.h, 0, 24) : 12, w: typeof a.w === 'string' ? a.w.slice(0, 16) : null, f: typeof a.f === 'string' ? currentFilterId(a.f).slice(0, 16) : null };
  }
  if (p.best && typeof p.best === 'object') for (const k of ['slalom', 'last']) if (fin(p.best[k]) && p.best[k] > 1 && p.best[k] < 3600) o.best[k] = +p.best[k].toFixed(2);
  o.rents = fin(p.rents) ? clamp(Math.floor(p.rents), 0, 1e6) : 0;
  if (Array.isArray(p.badges)) o.badges = [...new Set(p.badges.filter((b) => typeof b === 'string').map((b) => b.slice(0, 40)))].slice(0, 60);
  if (Array.isArray(p.filters)) o.filters = [...new Set(p.filters.filter((f) => typeof f === 'string' && /^[a-z0-9_-]{1,16}$/i.test(f)).map(currentFilterId))].slice(0, 20);
  const selected = currentFilterId(p.filter);
  o.filter = o.filters.includes(selected) ? selected : null;
  for (const k of ['visits', 'shown', 'done', 'relic']) o[k] = fin(p[k]) ? clamp(Math.floor(p[k]), 0, 1e6) : 0;
  return o;
}
export function cleanSlot(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const s = profileDefaults();
  if (typeof raw.outfit === 'string' && OUTFITS.some((o) => o.id === raw.outfit)) s.outfit = raw.outfit;
  if (Array.isArray(raw.owned)) s.owned = [...new Set(raw.owned.filter((id) => typeof id === 'string' && OUTFITS.some((o) => o.id === id)))];
  s.story = clamp(Math.floor(+raw.story || 0), 0, STORY_LINE.length);
  if (Array.isArray(raw.side)) s.side = [...new Set(raw.side.filter((k) => SIDE_JOBS.some((m) => m.id === k)))];
  if (Array.isArray(raw.perks)) s.perks = [...new Set(raw.perks.filter((k) => typeof k === 'string' && (k === 'villasol15' || Object.prototype.hasOwnProperty.call(PERKS, k))))];
  if (raw.gift && typeof raw.gift === 'object') for (const k in raw.gift) if (raw.gift[k] === true && /^[a-z0-9_-]{1,24}$/i.test(k)) s.gift[k] = true;
  if (raw.arms && typeof raw.arms === 'object' && !Array.isArray(raw.arms)) {
    const a = raw.arms, o = {}, m = {};
    if (a.owned && typeof a.owned === 'object') for (const k in a.owned) o[k] = !!a.owned[k];
    if (a.ammo && typeof a.ammo === 'object') for (const k in a.ammo) if (fin(a.ammo[k])) m[k] = Math.max(0, Math.floor(a.ammo[k]));
    s.arms = { owned: o, ammo: m, cur: typeof a.cur === 'string' ? a.cur : null };
  }
  s.armsIntro = raw.armsIntro ? 1 : 0;
  s.vest = raw.vest ? 1 : 0;
  s.arcade = fin(raw.arcade) ? clamp(Math.floor(raw.arcade), 0, 1e7) : 0;
  s.hair = fixHair(raw.hair);
  s.cap = raw.cap === 0 ? 0 : 1;
  if (Array.isArray(raw.stunts)) s.stunts = [...new Set(raw.stunts.filter((k) => typeof k === 'string').map((k) => k.slice(0, 32)))];
  if (Array.isArray(raw.homes)) s.homes = [...new Set(raw.homes.filter((k) => HOME_IDS.includes(k)))];
  if (raw.garage && typeof raw.garage === 'object' && !Array.isArray(raw.garage)) for (const h of HOMES) {
    const g = raw.garage[h.id];
    if (h.bay && g && typeof g.type === 'string' && /^[a-z]{2,16}$/.test(g.type) && typeof g.color === 'string' && /^#[0-9a-f]{6}$/i.test(g.color)) s.garage[h.id] = { type: g.type, color: g.color };
  }
  s.bankroll = raw.bankroll ? 1 : 0;
  if (Array.isArray(raw.boats)) s.boats = [...new Set(raw.boats.filter((k) => BOAT_IDS.includes(k)))];
  s.lastHome = HOME_IDS.includes(raw.lastHome) && s.homes.includes(raw.lastHome) ? raw.lastHome : null;
  if (raw.motel && fin(raw.motel.cash) && fin(raw.motel.tod)) s.motel = { cash: raw.motel.cash, tod: raw.motel.tod, at: fin(raw.motel.at) ? raw.motel.at : 0 };
  s.park = cleanPark(raw.park);
  if (raw.v >= 7 && raw.palisade) {
    const { best, driveInVisits } = raw.palisade;
    if (fin(driveInVisits)) s.palisade.driveInVisits = clamp(Math.floor(driveInVisits), 0, 1e6);
    for (const { id } of COURSES) {
      const time = best?.[id];
      if (fin(time) && time >= 0.01 && time <= TRIAL_LIMIT) s.palisade.best[id] = +time.toFixed(2);
    }
  }
  // the GPS waypoint (game/gps.js): a point on the map and its label
  { const w = raw.wp; if (w && fin(w.x) && fin(w.z) && Math.abs(w.x) < 4000 && Math.abs(w.z) < 4000) s.wp = { x: +w.x.toFixed(1), z: +w.z.toFixed(1), label: typeof w.label === 'string' ? w.label.slice(0, 40) : 'WAYPOINT', obj: w.obj ? 1 : 0 }; }
  // Otis's Neon Yard (game/neonYard.js): optional save field (no schema bump)
  if (raw.neonYard && typeof raw.neonYard === 'object' && !Array.isArray(raw.neonYard)) {
    const ny = raw.neonYard, rows = [0, 0, 0], signs = {};
    if (Array.isArray(ny.rows)) for (let i = 0; i < 3; i++) rows[i] = ny.rows[i] ? 1 : 0;
    if (ny.signs && typeof ny.signs === 'object' && !Array.isArray(ny.signs)) for (const id of HOME_IDS) {
      const e = ny.signs[id];
      if (e && typeof e === 'object' && typeof e.shape === 'string' && /^[a-z0-9_-]{1,16}$/i.test(e.shape) && typeof e.color === 'string' && /^#[0-9a-f]{6}$/i.test(e.color)) {
        signs[id] = { shape: e.shape, color: e.color.toLowerCase() };
      }
    }
    s.neonYard = { rows, fixed: ny.fixed ? 1 : 0, tested: ny.tested ? 1 : 0, signs };
  }
  return {
    profile: s,
    jobs: fin(raw.jobs) ? clamp(Math.floor(raw.jobs), 0, 1e6) : 0,
    at: fin(raw.at) ? raw.at : 0,
    world: cleanWorld(raw.world),
  };
}

// read the slot, or migrate the old one (and its motel cash and clock) into it
function load(storage) {
  let raw = null, from = null;
  try { raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (raw) from = 'v2'; } catch (e) { raw = null; }
  if (!raw || !OK_V(raw.v)) {
    raw = null;
    try {
      const old = JSON.parse(localStorage.getItem(OLD_KEY) || 'null');
      if (old && typeof old === 'object') {
        raw = { ...old };
        if (old.motel && fin(old.motel.cash)) raw.world = { cash: old.motel.cash, tod: old.motel.tod, health: 100 };
        from = 'v1';
      }
    } catch (e) { raw = null; }
  }
  const slot = raw ? cleanSlot(raw) : null;
  return { slot, from: slot ? from : null, storage };
}

export function createSaves(game) {
  let storage = true;
  try { const k = 'neon-coast-probe'; localStorage.setItem(k, '1'); localStorage.removeItem(k); } catch (e) { storage = false; }
  const loaded = load(storage);
  const save = profileDefaults();
  // REWIND locks the preset until the next unlock. Remember the listener's choice
  // for this session, but never expose a locked theme to the mixer or the counter.
  let sunsetSelected = false;
  Object.defineProperty(game, 'sunsetCruiser', {
    get: () => sunsetSelected && save.perks.includes('wave86_sunset'),
    set: on => { sunsetSelected = !!on && save.perks.includes('wave86_sunset'); },
  });
  let slot = loaded.slot;
  if (slot) Object.assign(save, slot.profile);
  let world = slot ? slot.world : null, jobs0 = slot ? slot.jobs : 0, savedAt = slot ? slot.at : 0;
  const stats = { writes: 0, autos: 0, skipped: 0, lastWhy: null, failed: 0, migrated: loaded.from === 'v1', restored: false };
  let has = !!slot, warned = false, lastWrite = 0, autoT = AUTOSAVE_S, soon = 1e9, lastKey = '';

  // A profile-only write or export can reuse a world from before the coast changed.
  function repairBoat(w) {
    if (!w?.boat || !game.boats) return false;
    const b = w.boat, p = game.boats.savedSpot(b);
    if (!p) { w.boat = null; return true; }
    if (p.x === b.x && p.z === b.z && p.yaw === b.yaw) return false;
    Object.assign(b, p);
    w.pos = { ...p, y: 0 };
    w.zone = zoneName(p.x, p.z);
    return true;
  }
  function payload() {
    repairBoat(world);
    const o = { v: VERSION, at: savedAt || Date.now() };
    for (const k of PROFILE_KEYS) o[k] = save[k];
    o.jobs = game.stats ? game.stats.jobs : jobs0;
    o.world = world;
    return o;
  }
  function write() {
    if (!storage || game.importing) return false;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload()));
      stats.writes++; has = true;
      return true;
    } catch (e) {
      stats.failed++;
      if (!warned && game.started) { warned = true; game.hud.toast('SAVING UNAVAILABLE IN THIS BROWSER', 'THE GAME STILL PLAYS · PROGRESS WON\'T SURVIVE A RELOAD'); }
      return false;
    }
  }
  // a migrated save: write it in the new slot and retire the old key (only once the new one is safely written)
  if (loaded.from === 'v1' && storage && write()) { try { localStorage.removeItem(OLD_KEY); } catch (e) { /* ignore */ } }

  // Recovery points live only for this run. Recheck them before use (a bridge can open,
  // and a spot you skated through may be too tight for the car you're driving now).
  let lastLand = null, lastBoat = null, sampleIn = 1;
  function blocked(x, y, z, r) {
    const { solids, props } = game.L, p = { x, z };
    for (let i = nextSolidIndex(solids, p, r); i >= 0; i = nextSolidIndex(solids, p, r, i)) {
      const b = solids[i];
      if (y > b.h) continue;
      if (pushOut(p, r, b)) return true;
    }
    return props.collide(p, r, y) > 0;
  }
  function landSpot(p, v, yaw) {
    const { x, z } = p;
    if (!fin(x) || !fin(z)) return null;
    // A query capped at the player's feet misses the entire hill when already buried.
    const surf = game.L.surf, y = surf.at(x, z);
    if (surf.last?.bascule || (!y && !onLand(x, z))) return null;
    // Heightless searches (road nodes and nearby pavement) must not climb onto buildings.
    if (p.y === undefined && surf.last?.tag === 'roof') return null;
    if (p.y !== undefined && (!fin(p.y) || Math.abs(p.y - y) > 0.35)) return null;
    const spot = { x, y, z, yaw };
    if (v) {
      const body = { ...spot, kind: v.kind, shape: v.shape };
      for (const [cx, cz, r] of game.vehicles.circlesOf(body)) if (blocked(cx, y, cz, r)) return null;
    } else if (blocked(x, y, z, 0.45)) return null;
    return spot;
  }
  function recoverySpot(v) {
    const remembered = lastLand && landSpot(lastLand, v, lastLand.yaw);
    if (remembered) return remembered;
    const f = game.focus(), yaw = game.heading();
    let best = null, distance = Infinity;
    for (const n of game.R.nodes) {
      const d = (n.x - f.x) ** 2 + (n.z - f.z) ** 2;
      if (d >= distance) continue;
      const spot = landSpot(n, v, yaw);
      if (spot) { best = spot; distance = d; }
    }
    return best || { ...START, y: 0 };
  }
  function remember() {
    const { busy, inside, vehicle: v, player, boats, swim } = game;
    if (busy || inside || swim.wet) return;
    const b = v?.boat ? v : boats.aboard?.boat;
    if (b) {
      const spot = boats.boatSpot(b);
      if (spot) lastBoat = { boat: b, ...spot };
    } else if (v ? !v.air && !v.sink && !v.wreck : player.onGround) {
      const spot = landSpot(game.focus(), v, game.heading());
      if (spot) lastLand = spot;
    }
  }
  function unstuck() {
    const { vehicle: v, player, cam, boats, inside } = game;
    game.act.reset();
    player.vault.reset();
    game.swim.sleep(cam);
    if (inside) {
      const r = inside.room;
      game.places.enterRoom(inside.key, ...(r.spawn || [0, r.hz - 2.6]));
      return;
    }
    const a = boats.aboard;
    let p;
    if (v?.boat || a) {
      const b = v || a.boat, spot = boats.boatFallback(b, lastBoat);
      if (!spot) return;
      const { x, z, yaw } = spot;
      Object.assign(b, { x, z, yaw, y: WL, speed: 0, vx: 0, vy: 0, vz: 0, yawRate: 0, heave: 0, tx: 0, tz: 0, air: false, airVy: 0, onRamp: null });
      b.wk.last = null;
      if (a) a.vx = a.vz = 0;
      p = v || boats.toWorld(b, a.lx, a.ly, a.lz, {});
      player.floor = v ? 0 : p.y;
    } else {
      p = recoverySpot(v);
      if (v) Object.assign(v, p, { gy: p.y, speed: 0, vx: 0, vy: 0, vz: 0, spin: 0, tvx: 0, tvz: 0, tx: 0, tz: 0,
        air: false, vyRamp: 0, surf: null, flipA: 0 });
      if (v?.kind === 'heli') v.floor = p.y;
      player.floor = 0;
      player.yaw = p.yaw;
    }
    player.pos.set(p.x, p.y, p.z);
    player.vel.set(0, 0, 0);
    Object.assign(player, { speed: 0, vy: 0, sy: p.y - player.floor, fallFrom: p.y, onGround: true, leap: false });
    cam.yaw = game.heading(); cam.pitch = 0.2; cam.snap(game.focus());
  }

  // ---- is now a clean moment to take the world snapshot? null when it is, else why not
  function unsafe() {
    const g = game;
    if (!g.started) return 'not started';
    if (g.wanted > 0) return 'heat';
    if (g.deathCam || g.health <= 0 || g.busy === BUSY.DOWN || document.body.classList.contains('dead')) return 'down';
    if (g.busy && !((g.busy === BUSY.SHOP || g.busy === BUSY.ARCADE) && g.inside)) return 'busy ' + g.busy;
    if (g.cut && g.cut.active) return 'scene';
    if (g.stunts && g.stunts.cam) return 'stunt';
    // aboard your own boat (at the helm or on deck) and she is not under way: a clean moment (vehicles/boats.js)
    const ob = g.boats && g.boats.aboardOwned();
    if (ob) return ob.moving ? 'boat moving' : null;
    if (g.boats && g.boats.aboard) return 'water';
    // A fall through the terrain can leave the airborne flag set indefinitely.
    const buried = p => p.y < g.L.surf.at(p.x, p.z) - 0.35;
    const v = g.vehicle;
    if (v) {
      if (v.boat) return 'water';
      if (v.wreck || v.burn > 0 || v.sink || v.jacking) return 'vehicle';
      if ((v.kind === 'heli' ? v.y - (v.floor || 0) > 0.6 : v.air) && !buried(v)) return 'airborne';
      if (v.kind !== 'heli' && !onLand(v.x, v.z) && !g.L.surf.at(v.x, v.z)) return 'water';
    } else if (!g.inside && !(g.spire && g.spire.on)) {
      if (g.swim && g.swim.wet) return 'water';
      const p = g.player.pos;
      if (!g.player.onGround && !buried(p)) return 'airborne';
      if (!onLand(p.x, p.z) && !g.L.surf.at(p.x, p.z)) return 'water';
    }
    return null;
  }
  function snapshot() {
    const g = game, { env } = g;
    const w = { cash: Math.floor(g.money), health: Math.round(g.health), tod: +env.tod.toFixed(3), day: env.day || 1, weather: env.weather, zone: '', venue: null, pos: null, vehicle: null, boat: null };
    const p = g.inside;
    if (p) { const k = p.up || p.key, q = g.places.byKey(k) || p; w.venue = k; w.zone = String(q.name || '').toUpperCase(); }
    else if (g.spire && g.spire.on) { w.venue = 'spire'; w.zone = 'THE SOLSTICE SPIRE'; }
    else if (g.boats?.aboardOwned()) {
      const b = g.boats.snapshot(lastBoat);
      if (!b) return null;
      w.boat = b; w.pos = { x: b.x, y: 0, z: b.z, yaw: b.yaw }; w.zone = zoneName(b.x, b.z);
    } else {
      const v = g.vehicle;
      const f = landSpot(g.focus(), v, g.heading()) || recoverySpot(v);
      if (v && (v.kind === 'car' || v.kind === 'bike' || v.kind === 'heli') && !v.police) {
        w.vehicle = { kind: v.kind, type: v.type || null, color: typeof v.color === 'string' ? v.color : null, ...f, hi: v.hi === 1 ? 1 : 0 };
      }
      w.pos = f;
      w.zone = zoneName(f.x, f.z);
    }
    return w;
  }
  const ic = () => $('saveic');
  function blink() {
    const el = ic(); if (!el) return;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(blink.t); blink.t = setTimeout(() => el.classList.remove('on'), 1600);
  }
  // take the snapshot (if clean) and write; force skips the throttle
  function attempt(reason, force = false) {
    const why = unsafe();
    if (why) { stats.skipped++; stats.lastWhy = why; return false; }
    if (!force && Date.now() - lastWrite < MIN_GAP) return false;
    const next = snapshot();
    if (!next) { stats.skipped++; stats.lastWhy = 'no safe water'; return false; }
    world = next; savedAt = Date.now(); lastWrite = savedAt; stats.lastWhy = null;
    const ok = write();
    if (ok && reason !== 'hidden' && reason !== 'manual') blink();
    if (ok && reason === 'auto') stats.autos++;
    return ok;
  }

  // ---- resume -------------------------------------------------------------------------------------
  // a spot to stand: the saved one if it is on a roof / deck or on dry land off the carriageways, else the nearest
  // such spot within 90 m, else the start
  function safeFoot(p) {
    const here = landSpot(p, null, p.yaw);
    if (here && (here.y > 0.3 || !onRoad(p.x, p.z, 0.4))) return { ...here, snapped: false };
    for (let r = 1.5; r <= 90; r += 1.5) {
      const n = Math.max(8, Math.round(r * 2));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
        if (onRoad(x, z, 0.4)) continue;
        const spot = landSpot({ x, z }, null, p.yaw);
        if (spot) return { ...spot, snapped: true };
      }
    }
    return { x: START.x, y: 0, z: START.z, snapped: true };
  }
  function restoreVehicle(sv) {
    const { vehicles, player, cam } = game;
    // Old slots may predate raised roads. Only resume on a roof if the slot was already up there.
    const T = vehicles.VTYPES[sv.type];
    const type = T && T.kind === sv.kind ? sv.type : (sv.kind === 'bike' ? 'comet' : 'sedan');
    const body = { kind: sv.kind, shape: sv.kind === 'heli' ? 'heli' : type };
    const spot = landSpot(sv, body, sv.yaw) || landSpot({ x: sv.x, z: sv.z }, body, sv.yaw);
    if (!spot) return false;
    const { y } = spot;
    let c = null;
    if (sv.kind === 'heli') {
      c = vehicles.spawnHeli(sv.x, sv.z, sv.yaw, sv.hi, y);
    } else {
      c = vehicles.cars.find((k) => k.spare && k.kind === sv.kind && k.off && !k.driven) || vehicles.cars.find((k) => k.spare && k.kind === sv.kind && !k.driven);
      if (!c) return false;
      vehicles.setType(c, type, sv.color);
      Object.assign(c, { off: false, ...spot, gy: y, vx: 0, vy: 0, vz: 0, spin: 0, tvx: 0, tvz: 0, air: false, park: { x: sv.x, z: sv.z, yaw: sv.yaw }, wreck: false, burn: 0 });
      vehicles.retint(c);
    }
    c.driven = true; game.vehicle = c; game.mode = c.kind;
    player.pos.set(c.x, c.y || 0, c.z); player.vel.set(0, 0, 0); player.vy = 0;
    player.setHidden(c.kind !== 'bike');
    cam.yaw = c.yaw; cam.pitch = 0.2; cam.snap(c);
    return true;
  }
  function resume() {
    const w = world, g = game;
    if (g.stats) g.stats.jobs = jobs0;
    if (!w) {
      // Rules already supplied the starting cash. Record it before the first
      // snapshot so the next Continue won't refill a spent balance.
      if (!save.bankroll) { save.bankroll = 1; write(); }
      stats.restored = 'start';
      return { where: 'start' };
    }
    const { env, places, player } = g;
    g.health = w.health; g.wanted = 0;
    const repaired = repairBoat(w), topUp = !save.bankroll;
    // Profile-only writes reuse this world. Keep the one-time grant and its flag
    // together even if a purchase or a page hide precedes the first clean snapshot.
    if (topUp) { w.cash = Math.max(w.cash, START_CASH); save.bankroll = 1; }
    g.money = w.cash;
    if (repaired || topUp) write();
    env.tod = w.tod; env.day = w.day || 1; env.target = null;
    env.setWeather(w.weather, 3);
    const W = WEATHER[w.weather]; for (const k in env.w) if (k in W) env.w[k] = W[k];
    env.wet = W.rain > 0 ? 0.7 : 0;
    let where = 'start';
    const p = w.venue && places.byKey(w.venue);
    if (p && !p.hidden && p.home && save.homes.includes(p.key)) {
      // your own home: you wake up inside (by the bed if you slept there)
      const r = places.roomOf(p), sp = r.spawn || [0, r.hz - 2.6];
      places.enterRoom(p.key, sp[0], sp[1]); where = 'home:' + p.key;
    } else if (p && !p.hidden) {
      const [x, z] = places.outside(p); places.putOutside(x, z, places.faceYaw(p)); where = 'door:' + p.key;
    } else if (w.boat && save.boats.includes(w.boat.id) && g.boats && g.boats.resumeAboard(w.boat)) where = 'boat';
    else if (w.vehicle && restoreVehicle(w.vehicle)) where = 'vehicle';
    else if (w.pos) {
      const s = safeFoot(w.vehicle ? { x: w.vehicle.x + Math.cos(w.vehicle.yaw) * 3, y: 0, z: w.vehicle.z - Math.sin(w.vehicle.yaw) * 3 } : w.pos);
      places.putOutside(s.x, s.z, w.pos.yaw);
      player.pos.y = player.sy = player.fallFrom = s.y; player.onGround = true; g.cam.snap(player.pos);
      where = s.snapped ? 'snapped' : 'foot';
    }
    stats.restored = where;
    return { where };
  }

  // ---- the profile: REWIND and NEW GAME clear the same things
  function resetProfile() {
    lastLand = lastBoat = null; sampleIn = 1;
    Object.assign(save, profileDefaults());
    const g = game;
    if (g.combat) g.combat.reset();
    if (g.palisade) g.palisade.reset();
    if (g.neonYard) g.neonYard.reset();
    if (g.player) { g.player.model.setOutfit(OUTFITS.find((o) => o.id === 'classic') || OUTFITS[0]); g.player.model.setHair(save.hair, true); }
  }
  function newGame() {
    sunsetSelected = false;
    resetProfile();
    world = null; savedAt = 0; jobs0 = 0; has = false;
    if (game.env) game.env.day = 1;
    if (game.stats) game.stats.jobs = 0;
    try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(OLD_KEY); localStorage.removeItem('neon-coast-album'); } catch (e) { /* ignore */ }
  }

  // ---- export / import
  function exportCode() {
    if (game.started) attempt('export', true);
    const json = JSON.stringify(payload());
    return `${CODE_TAG}.${toB64(json)}.${checksum(json)}`;
  }
  function exportFile() {
    const p = payload(), json = JSON.stringify(p);
    return JSON.stringify({ format: 'neon-coast-save', sum: checksum(json), save: p }, null, 1);
  }
  // text: a pasted code or a file's contents. Returns { slot } or { error }
  function parseImport(text) {
    const t = String(text || '').trim();
    let json = null, sum = null;
    const m = /^NEONCOAST2\.([A-Za-z0-9+/=\s]+)\.([0-9a-f]{8})$/.exec(t.replace(/\s+/g, ''));
    if (m) { try { json = fromB64(m[1]); } catch (e) { return { error: 'THAT CODE IS DAMAGED' }; } sum = m[2]; }
    else if (t[0] === '{') {
      let f; try { f = JSON.parse(t); } catch (e) { return { error: 'NOT A SAVE FILE' }; }
      if (!f || f.format !== 'neon-coast-save' || !f.save) return { error: 'NOT A NEON COAST SAVE' };
      json = JSON.stringify(f.save); sum = f.sum;
    } else return { error: 'NOT A NEON COAST SAVE CODE' };
    if (checksum(json) !== sum) return { error: 'CHECKSUM MISMATCH: THE CODE WAS CUT SHORT OR CHANGED' };
    let raw; try { raw = JSON.parse(json); } catch (e) { return { error: 'THAT CODE IS DAMAGED' }; }
    if (!raw || !OK_V(raw.v)) return { error: 'UNKNOWN SAVE VERSION' };
    const s = cleanSlot(raw);
    return s ? { slot: s, raw } : { error: 'THAT SAVE DOESN\'T LOOK RIGHT' };
  }
  function importText(text) {
    const r = parseImport(text);
    if (r.error) return r;
    if (!storage) return { error: 'SAVING UNAVAILABLE IN THIS BROWSER' };
    const o = { v: VERSION, at: r.slot.at || Date.now(), ...r.slot.profile, jobs: r.slot.jobs, world: r.slot.world };
    repairBoat(o.world);
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(o)); localStorage.removeItem(OLD_KEY); } catch (e) { return { error: 'SAVING UNAVAILABLE IN THIS BROWSER' }; }
    return { ok: true };
  }

  // ---- the title card's summary line
  function summary() {
    const w = world || {};
    const parts = [];
    parts.push('$' + (w.cash ?? START_CASH).toLocaleString('en-US'));
    if (fin(w.tod)) { const h = Math.floor(w.tod), mm = Math.floor((w.tod - h) * 60); parts.push(String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0')); }
    if (w.zone) parts.push(w.zone);
    parts.push(save.story < STORY_LINE.length ? `CHAPTER ${save.story + 1}: ${STORY_LINE[save.story].title}` : 'STORY COMPLETE');
    return parts.join(' · ');
  }
  function ago() {
    if (!savedAt) return '';
    const s = Math.max(0, (Date.now() - savedAt) / 1000);
    return s < 90 ? 'SAVED JUST NOW' : s < 5400 ? `SAVED ${Math.round(s / 60)} MIN AGO` : s < 172800 ? `SAVED ${Math.round(s / 3600)} H AGO` : `SAVED ${Math.round(s / 86400)} DAYS AGO`;
  }

  // ---- when: page hidden / closed, a timer, and soon after the situation changes
  // (not while an import reloads the page: the imported slot is already written)
  const flush = () => { if (game.started && !game.importing) attempt('hidden', true); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  addEventListener('pagehide', flush);
  addEventListener('beforeunload', flush);
  function tick(dt) {
    if (!game.started || game.paused) return;
    if ((sampleIn -= dt) <= 0) { sampleIn = 1; remember(); }
    const A = game.story && game.story.active, v = game.vehicle;
    const key = (game.inside ? game.inside.key : '-') + '|' + (game.busy || '') + '|' + (A ? (A.m.id || A.m.title) + ':' + A.si : '') + '|' + save.story + '|' + (v ? v.kind + (v.idx ?? '') : '') + '|' + (game.spire && game.spire.on ? 1 : 0) + '|' + (game.boats ? game.boats.saveKey() : '');
    if (key !== lastKey) { lastKey = key; soon = Math.min(soon, 1.2); }
    if (soon < 1e8 && (soon -= dt) <= 0) soon = attempt('event') ? 1e9 : 4;
    if ((autoT -= dt) <= 0) autoT = attempt('auto') ? AUTOSAVE_S : 5;
  }

  const api = {
    save, stats, attempt, write, unsafe, resume, resetProfile, newGame, summary, ago, tick,
    exportCode, exportFile, parseImport, importText, safeFoot, blocked, unstuck,
    get has() { return has && !!(world || savedAt || slot); },
    get storage() { return storage; },
    get world() { return world; },
    // The caller has already credited live cash and marked the discovery. When
    // the camera blocks a snapshot, carry just that award into the safe world.
    persistAward(delta) {
      if (!unsafe()) return attempt('award', true);
      if (!world) world = cleanWorld({ cash: START_CASH });
      world.cash += delta;
      return write();
    },
    // Ordinary profile writes keep the previous world intact while unsafe.
    persist() { if (!attempt('profile', true)) write(); },
    // the motel bed: a deliberate save (the same slot)
    manual() {
      if (!storage) return { ok: false, why: 'SAVING UNAVAILABLE IN THIS BROWSER' };
      const why = unsafe();
      if (why && why !== 'busy door') return { ok: false, why: why === 'heat' ? 'NOT WITH HEAT ON YOU' : 'NOT RIGHT NOW' };
      // the bed's fade holds busy = 'door': take the snapshot as if it weren't there
      const b = game.busy; if (b === BUSY.DOOR) game.busy = null;
      const ok = attempt('manual', true);
      game.busy = b;
      return { ok, why: ok ? null : 'COULD NOT SAVE IN THIS BROWSER' };
    },
    warnOnce() { if (!storage && !warned) { warned = true; game.hud.toast('SAVING UNAVAILABLE IN THIS BROWSER', 'THE GAME STILL PLAYS · PROGRESS WON\'T SURVIVE A RELOAD'); } },
  };
  return api;
}

// ---- Settings: Export / Import (works with touch: plain buttons, a textarea, a file picker)
export function bindSaveUI(game, saves) {
  const box = $('savebox'), code = $('savecode'), msg = $('savemsg'), exp = $('sexpwrap'), imp = $('simpwrap'), file = $('sfilein');
  if (!box) return;
  const say = (t, bad = false) => { msg.textContent = t; msg.classList.toggle('bad', bad); };
  const show = (mode) => { box.hidden = false; exp.hidden = mode !== 'export'; imp.hidden = mode !== 'import'; };
  code.addEventListener('focus', () => { game.input.typing = true; });
  code.addEventListener('blur', () => { game.input.typing = !!(game.cheats && game.cheats.open); });
  $('sexport').addEventListener('click', () => {
    show('export'); code.readOnly = true; code.value = saves.exportCode();
    say(saves.storage ? 'COPY THIS CODE, OR DOWNLOAD IT AS A FILE. IMPORT IT ON ANY DEVICE.' : 'SAVING IS UNAVAILABLE HERE, BUT THIS CODE STILL HOLDS YOUR PROGRESS.');
    if (!game.input.touchMode) { code.focus(); code.select(); }
  });
  $('simport').addEventListener('click', () => { show('import'); code.readOnly = false; code.value = ''; say('PASTE A SAVE CODE, OR LOAD A .JSON FILE. THIS REPLACES YOUR CURRENT SAVE.'); code.focus(); });
  $('scopy').addEventListener('click', async () => {
    let ok = false;
    try { if (navigator.clipboard) { await navigator.clipboard.writeText(code.value); ok = true; } } catch (e) { ok = false; }
    if (!ok) { try { code.readOnly = false; code.select(); ok = document.execCommand('copy'); code.readOnly = true; } catch (e) { ok = false; } }
    say(ok ? 'COPIED' : 'SELECT THE CODE AND COPY IT BY HAND', !ok);
  });
  $('sdown').addEventListener('click', () => {
    try {
      const url = URL.createObjectURL(new Blob([saves.exportFile()], { type: 'application/json' })), a = document.createElement('a');
      a.href = url; a.download = 'neon-coast-save.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000); say('DOWNLOADED NEON-COAST-SAVE.JSON');
    } catch (e) { say('DOWNLOAD NOT AVAILABLE HERE: COPY THE CODE INSTEAD', true); }
  });
  const apply = (text) => {
    game.importing = true;
    const r = saves.importText(text);
    if (r.error) game.importing = false;
    if (r.error) { say(r.error, true); game.audio.blip(false); return false; }
    say('SAVE IMPORTED · RELOADING…'); game.importing = true;
    setTimeout(() => location.reload(), 400);
    return true;
  };
  $('sload').addEventListener('click', () => apply(code.value));
  $('sfile').addEventListener('click', () => file.click());
  file.addEventListener('change', () => {
    const f = file.files && file.files[0]; if (!f) return;
    if (f.size > 200000) { say('THAT FILE IS TOO BIG TO BE A SAVE', true); return; }
    const rd = new FileReader();
    rd.onload = () => { code.value = String(rd.result || ''); apply(code.value); file.value = ''; };
    rd.onerror = () => say('COULD NOT READ THAT FILE', true);
    rd.readAsText(f);
  });
}
