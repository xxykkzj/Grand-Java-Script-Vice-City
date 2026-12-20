// The debug API for devtools and the automated checks: window.__neon (the game object) and window.__neon.debug
// (warp, skip, time, spawn, inspect ... about two hundred helpers the test scripts drive the game with).
// main.js installs it only when the build says so (build.mjs: __DEBUG_API__, see README "Build"): the shipped dist
// keeps it for now because the checks run against dist; `node build.mjs --debug-api=query` installs it only with
// ?debug in the URL, `--debug-api=off` leaves this module out of the bundle altogether.
import * as THREE from 'three';
import { bootTimes } from './boot.js';
import { memory } from './memory.js';
import { timeU, beatNow, BEAT_LEN, nightU, VIEW } from '../core/util.js';
import { onRoad, propsOnRoad, zoneName, FOOTPRINTS, FOOTBOXES, DOORS, footprintsOnRoad } from '../world/layout.js';
import { checkBeach, BEACH_ZONES } from '../world/beach.js';
import { LAMP_BREAK } from '../world/loose.js';
import { LAMP_GAIN } from '../world/city.js';
import { CLUB_CROWD } from '../game/story.js';
import { lifeNotice } from '../game/lifeLines.js';
import { bedAt, depthAt, islandDist, TIDEWELL_LADDERS } from '../world/sea.js';
import { OY } from '../game/interiors.js';
import { signal } from '../world/roads.js';
import { where } from '../world/where.js';

// B-001: opt-in, post-draw recording. No sampling or per-car allocations while stopped.
// Source hooks label mutations; an absent hook is reported as untagged, never inferred from distance.
export function createCarRecorder(game, gpu) {
  const causes = ['recycle/retype', 'LOD', 'hero pool', 'setType elsewhere', 'untagged'];
  const fields = ['type', 'model', 'lod', 'hero'];
  const frustum = new THREE.Frustum(), projection = new THREE.Matrix4(), matrix = new THREE.Matrix4();
  const sphere = new THREE.Sphere(), previousFrustum = new THREE.Frustum();
  let recording = null, last = null, originalDraw = null, wrappedDraw = null;
  const previous = new Map(), pending = new Map(), hooks = new Map(), swaps = new Map();

  function attach(c) {
    if (hooks.has(c)) return;
    const old = c._carTrace;
    hooks.set(c, old);
    c._carTrace = (cause, changed, detail) => {
      old?.(cause, changed, detail);
      const list = pending.get(c.idx) || [];
      list.push({ cause, fields: changed, detail }); pending.set(c.idx, list);
      recording.sourceCounts[cause] = (recording.sourceCounts[cause] || 0) + 1;
    };
  }
  function visible(c, visual, view = frustum) {
    const { camera } = game, { mesh, parts } = visual;
    if (c.off || !camera.layers.test(mesh.layers)) return false;
    for (let obj = mesh; obj; obj = obj.parent) if (!obj.visible) return false;
    // Read actual instance flags/matrices, including the zero-scale hiding of base cars and the cockpit.
    for (const index of parts) {
      if (mesh.isBatchedMesh && !mesh.getVisibleAt(index)) continue;
      mesh.getMatrixAt(index, matrix);
      if (matrix.elements[0] === 0 && matrix.elements[1] === 0 && matrix.elements[2] === 0) continue;
      if (mesh.isBatchedMesh) mesh.getBoundingSphereAt(mesh.getGeometryIdAt(index), sphere);
      else {
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
        sphere.copy(mesh.geometry.boundingSphere);
      }
      sphere.applyMatrix4(matrix).applyMatrix4(mesh.matrixWorld);
      if (view.intersectsSphere(sphere)) return true;
    }
    return false;
  }
  function sample() {
    const r = recording, { camera, vehicles } = game;
    const t = (performance.now() - r.startedAt) / 1000;
    r.elapsed = t; r.gameSeconds = timeU.value - r.gameStartedAt;
    if (r.frames.length) r.maxFrameGap = Math.max(r.maxFrameGap, t - r.frames[r.frames.length - 1].t);
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const rows = [], eligible = game.started && !game.paused && !game.cut.active && !document.hidden && !game.inside;
    if (!eligible) r.invalidFrames++;
    for (const c of vehicles.cars) {
      attach(c);
      const visual = vehicles.carVisual(c), onScreen = visible(c, visual);
      const row = [c.idx, c.type, visual.model, c.lod ?? null, !!c.hero, c.x, c.z, onScreen];
      const inRange = Math.hypot(c.x - camera.position.x, (c.y || 0) - camera.position.y, c.z - camera.position.z) <= 400;
      if (inRange) { rows.push(row); if (onScreen) r.visibleSamples++; }
      const prev = previous.get(c.idx), sources = pending.get(c.idx) || [];
      // Traffic places cars before the follow camera moves. A newly revealed
      // pool slot is a different car only if BOTH ends were outside the old view.
      // Keep catching visible departures and arrivals inside the previous frame.
      const placed = sources.some(s => s.cause === 'recycle/retype' && s.detail === 'place');
      const hiddenReuse = placed && prev && !prev.row[7] && !visible(c, visual, previousFrustum);
      if (hiddenReuse) swaps.delete(c.idx);
      if (prev && !hiddenReuse && (inRange || prev.inRange) && (prev.row[7] || onScreen)) {
        const changes = [];
        for (let i = 0; i < fields.length; i++) {
          if (row[i + 1] === prev.row[i + 1]) continue;
          const field = fields[i], source = sources.slice().reverse().find((s) => s.fields.includes(field));
          const cause = source?.cause || 'untagged';
          changes.push({ field, from: prev.row[i + 1], to: row[i + 1], cause, detail: source?.detail || null });
          r.counts[cause][field]++;
        }
        if (changes.length) {
          r.events.push({ t, idx: c.idx, before: prev.row, after: row, changes, sources });
          for (const cause of new Set(changes.map((v) => v.cause))) r.counts[cause].transitions++;
          if (changes.some((v) => v.field === 'type')) r.typeChanges++;
          if (changes.some((v) => v.field === 'model')) {
            r.modelChanges++;
            const times = (swaps.get(c.idx) || []).filter((v) => t - v < 10);
            if (times.length) r.rapidSwaps.push({ idx: c.idx, previous: times[times.length - 1], t });
            times.push(t); swaps.set(c.idx, times);
          }
        }
      }
      previous.set(c.idx, { row, inRange });
    }
    previousFrustum.copy(frustum);
    pending.clear();
    r.frames.push({ t, gameTime: r.gameSeconds, rows });
    if (t >= r.seconds) stop();
  }
  function summary(r) {
    if (!r) return null;
    const { frames, startedAt, gameStartedAt, ...out } = r;
    return { ...out, frameCount: frames.length, running: !!recording };
  }
  function stop() {
    if (!recording) return summary(last);
    last = recording; recording = null;
    if (gpu.draw === wrappedDraw) gpu.draw = originalDraw;
    for (const [c, old] of hooks) { if (old === undefined) delete c._carTrace; else c._carTrace = old; }
    hooks.clear(); pending.clear(); previous.clear(); swaps.clear();
    return summary(last);
  }
  return {
    start({ seconds = 60 } = {}) {
      if (!Number.isFinite(seconds) || seconds <= 0) throw Error('seconds must be positive');
      stop();
      recording = { seconds, startedAt: performance.now(), gameStartedAt: timeU.value, elapsed: 0, gameSeconds: 0,
        counts: Object.fromEntries(causes.map((c) => [c, { transitions: 0, type: 0, model: 0, lod: 0, hero: 0 }])),
        sourceCounts: {}, frames: [], events: [], visibleSamples: 0, invalidFrames: 0, maxFrameGap: 0,
        typeChanges: 0, modelChanges: 0, rapidSwaps: [] };
      for (const c of game.vehicles.cars) attach(c);
      originalDraw = gpu.draw;
      wrappedDraw = (...args) => { const result = originalDraw(...args); if (recording) sample(); return result; };
      gpu.draw = wrappedDraw;
      sample(); // Baseline from the last drawn frame, so the first live transition is included.
      return { running: true, seconds };
    },
    stop,
    status: () => {
      const r = recording || last;
      return r ? { running: !!recording, elapsed: r.elapsed, seconds: r.seconds, gameSeconds: r.gameSeconds, frameCount: r.frames.length } : null;
    },
    data: () => recording || last,
  };
}

// ctx: the few things main.js keeps outside the game object (the renderer module gpu, interact(), underCover(), the
// audio mix state, the heat hint, the player state, the sky)
export function installDebug(game, ctx) {
  const { gpu, interact, underCover, mixer, heatHint, state, sky } = ctx;
  const { places, cam, audio, L, cut, vehicles, player, env, fireworks, traffic, peds, animals, sea, swim, marine, sinking, input, act, eat,
    save, loose, renderer, quality, ocean, adaptive, motes, cine, cheats, rules, damage, combat, events, stunts, roofs, districts, venues, music, fx,
    pursuit, hud, story, parking, spire, pier, cat, saves, homes, boats, scene, camera } = game;
  const { bloom, shadows, envLight, draw } = gpu;
  const sound = mixer.sound;
  const carRecorder = createCarRecorder(game, gpu);
  const $ = (id) => document.getElementById(id);
  window.__neon = game;                       // handy for poking around in devtools
  // debug helpers (devtools / automated checks): __neon.debug.warp('club'), .skip(), .bike()
  game.debug = {
    bootTimes,
    mem: () => memory(game, ctx.keyCity),
    carRecordStart: (options) => carRecorder.start(options),
    carRecordStop: () => carRecorder.stop(),
    carRecordStatus: () => carRecorder.status(),
    carRecordData: () => carRecorder.data(),
    warp: (key) => places.warp(key),
    camYaw: (y) => { cam.yaw = y; cam.pitch = 0.12; },
    engine: () => audio.engineGain(),
    engineState: () => audio.engineState(),
    skate: () => audio.skateGain(),
    pool: (i) => L.neonPools[i],
    skip: () => cut.skip(),
    bike: () => { const b = vehicles.cars.find((c) => c.kind === 'bike' && !c.ai); player.pos.set(b.x + 1.6, 0, b.z); return b; },
    to: (x, z) => { if (game.vehicle) { game.vehicle.x = x; game.vehicle.z = z; } else player.pos.set(x, player.floor, z); },
    // set the clock (hours, e.g. 3 or 8.5); the traffic and the crowd follow it over the next seconds
    time: (h) => { env.tod = ((h % 24) + 24) % 24; env.target = null; return env.tod; },
    // the fireworks over the bay (world/fireworks.js): start a show now; which nights get one; the day number
    fireworks: () => { if (fireworks.on) fireworks.stop(); fireworks.start('debug'); return fireworks.state(); },
    fwState: () => fireworks.state(),
    fwSeek: (t) => fireworks.seek(t),
    fwSchedule: (from = 1, days = 9) => fireworks.schedule(from, days),
    day: (d) => { if (d !== undefined) env.day = d; return env.day; },
    // Allocate the detailed rosters only on inspection. Count occupied slots
    // even when one member has finished its path but still belongs to a pair.
    life() {
      const { clock, ticks, jumps, skipping } = game.life;
      const { borrowed, assignments, wet, groups, completed } = peds.routines.snapshot();
      const roles = {};
      for (const p of peds.peds) if (p.routine) {
        const kind = p.routine.group.plan.kind;
        roles[kind] = (roles[kind] || 0) + 1;
      }
      const stops = {};
      let active = 0, held = 0, served = 0;
      const plans = traffic.services.snapshot();
      for (const { id, car, site, held: reserved, completed, skipped, pickups } of plans) {
        stops[id] = { car, site, held: reserved, completed, skipped, pickups };
        if (car !== null) active++;
        if (reserved) held++;
        served += completed;
      }
      // Each dispatch pass checks every plan, including off-duty services.
      const work = { assignments: skipping ? 0 : assignments, serviceChecks: clock && !skipping ? plans.length : 0 };
      const notices = clock && {
        today: lifeNotice(clock.today.id, { wet, closed: clock.hour >= clock.today.end }),
        tomorrow: lifeNotice(clock.tomorrow.id, { wet }),
      };
      return { ticks, jumps, skipping, clock: clock && { ...clock }, notices, wet,
        borrowed, roles, groups, completed, stops, active, held, served, work };
    },
    keeperLog: () => game.lantern.keeperLog.entries(),
    counts: () => ({ cars: traffic.count(), carTarget: traffic.target, peds: peds.active, pedTarget: peds.target, animals: animals.count(), ...animals.stats, dog: { ...animals.dog } }),
    interact: () => interact(),
    // ---- the sea (automated checks): everything is placed directly, software GL is slow
    sea: () => ({ ...sea.stats(), swim: swim.state(), marine: { ...marine.stats }, sink: { ...sinking.stats }, cam: { x: +camera.position.x.toFixed(1), y: +camera.position.y.toFixed(2), z: +camera.position.z.toFixed(1) } }),
    swim: () => swim.state(),
    breath: (v) => { swim.S.breath = v; return v; },
    tidewellLadders: () => TIDEWELL_LADDERS.map(l => ({ ...l })),
    seaFn: (x, z) => ({ bed: +bedAt(x, z).toFixed(2), depth: +depthAt(x, z).toFixed(2), d: +islandDist(x, z).toFixed(1) }),
    marineSample: () => marine.sample(),
    marineForce: (s = 5) => marine.force(s),
    shark: () => marine.sharkState(),
    sharkSpawn: () => marine.spawnShark(),
    sink: (v) => sinking.sink(v || game.vehicle),
    sunk: (v) => !!(v && v.sink) && { y: +v.y.toFixed(2), settled: v.sink.settled, t: +v.sink.t.toFixed(1) },
    audioUnder: () => ({ under: sound.under, ctxFilter: audio.ready }),
    foot: (x, y, z) => { player.pos.set(x, y, z); player.vel.set(0, 0, 0); player.vy = 0; return player.pos.toArray(); },
    key: (code) => input.onKey({ code, repeat: false, preventDefault() {} }),
    // the courier's sitting / dancing state, and the rhythm game
    act: () => ({ mode: act.mode, seat: act.seat && act.seat.kind, move: act.move, combo: act.combo, best: act.best, vibe: act.vibe, rival: act.rival, x: player.pos.x, z: player.pos.z, y: player.pos.y }),
    beat: () => beatNow(),
    // press a dance move key exactly on the next beat (for automated checks at a few fps)
    onBeat: (code) => new Promise((res) => { const wait = (Math.ceil(beatNow() + 0.02) - beatNow()) * BEAT_LEN * 1000; setTimeout(() => { input.onKey({ code, repeat: false, preventDefault() {} }); res(act.combo); }, Math.max(0, wait)); }),
    inside: (k) => places.warpInside(k),
    floor: () => { const r = game.inside && game.inside.room; if (r) player.pos.set(r.ox + 0.6, player.floor, r.oz - 1.5); },
    props: () => ({ colliders: L.props.cols.length, seats: L.props.seats.length, lines: L.props.lines.length }),
    moving: () => peds.peds.filter((p) => !p.off && p.v > 0.3).length,
    sittingPeds: () => peds.peds.filter((p) => !p.off && p.hang && p.hang.kind === 'seat').length,
    // ---- checks for the new systems
    propsOnRoad: () => propsOnRoad(L),
    onRoad: (x, z, r = 0) => !!onRoad(x, z, r),
    // everything built into the town meshes that stands on the ground (sign legs, shelters, booths...): none on a lane
    footprints: () => { const by = {}; for (const f of FOOTPRINTS) { const k = f.what.split(':')[0]; by[k] = (by[k] || 0) + 1; } return { n: FOOTPRINTS.length, by, bad: footprintsOnRoad(), list: FOOTPRINTS.filter((f) => /sign leg/.test(f.what)).map((f) => [f.what, +f.x.toFixed(1), +f.z.toFixed(1)]) }; },
    // ---- the beach: what stands in the exclusion zones (should be []), palms on the sand, the beach crowd
    beachCheck: () => [...checkBeach(L), ...game.parkWorld.check()],
    // ---- Sawgrass Key (world/park.js, world/parkWorld.js, actors/parkfauna.js, game/park.js)
    park: game.park && game.park.debug,
    parkWorld: () => ({ ...game.parkWorld.stats, shown: districts.showC, plantsDrawn: { ...game.parkWorld.stats.drawn } }),
    parkCheck: () => game.parkWorld.check(),
    fauna: () => game.fauna.state(),
    palisadePlacement: () => {
      const { dressing, exclusions, roads } = game.palisadeWorld;
      return { props: dressing.map(p => ({ ...p, bounds: { ...p.bounds } })),
        exclusions: [...exclusions, ...roads].map(r => ({ ...r })) };
    },
    palisadeFauna: () => game.palisadeFauna.state(),
    faunaPanther: () => game.fauna.panther(),
    faunaPantherState: () => game.fauna.pantherState(),
    parkSeaFn: (x, z) => ({ bed: +bedAt(x, z).toFixed(2), depth: +depthAt(x, z).toFixed(2), zone: zoneName(x, z) }),
    eat: () => eat.state(),
    cherry: () => game.cherry.state(),
    cherryGo: () => { const t = game.L.key.cherryTree; player.pos.set(t.x, 0, t.z - 2.2); player.vel.set(0, 0, 0); player.yaw = 0; return [t.x, t.z]; },
    neonYard: () => game.neonYard && game.neonYard.state(),
    neonYardGo: (s) => game.neonYard && game.neonYard.warp(s),
    shot: (a) => {
      game.shotCam = a || null;
      // Traffic runs before the camera system; make a new test view effective before that first tick too.
      if (a) { camera.position.set(a[0], a[1], a[2]); camera.lookAt(a[3], a[4], a[5]); camera.updateMatrixWorld(); }
      return !!game.shotCam;
    },
    beachZones: () => BEACH_ZONES.map((z) => ({ ...z })),
    beachPalms: () => L.palms.filter((p) => p.z > 78 && Math.abs(p.x) < 300).length,
    beach: () => peds.beach.state(),
    beachSettle: () => peds.beach.settle(),
    beachPeople: () => peds.beach.list.filter((p) => !p.off).map((p) => ({ type: p.slot ? p.slot.type : null, mode: p.mode, x: +p.x.toFixed(1), z: +p.z.toFixed(1), gy: +(p.gy || 0).toFixed(2), state: p.state })),
    club: () => {
      const r = game.inside && game.inside.key === 'club' ? game.inside.room : L.places.club.room;
      if (!r) return null;
      const on = r.crowd.filter((d) => d.on), zones = r.exclude || [];
      const inZone = on.filter((d) => d.kind !== 'sit' && zones.some((z) => Math.hypot(d.x - z.x, d.z - z.z) < z.r)).length;
      return { tier: r.tier, people: on.length, dancers: on.filter((d) => d.kind === 'dance').length, zones: zones.length, dancersInZone: inZone,
        seated: act.mode === 'sit' && act.seat && act.seat.kind, npcSeated: Object.keys(r.npc).filter((k) => r.npc[k].seated), cut: cut.active };
    },
    tiers: () => CLUB_CROWD,
    outfit: () => ({ id: save.outfit, bottom: player.model.look.bottom, skirt: player.model.skirt.visible }),
    loose: (kind, i = 0) => { const b = loose.bodies.filter((o) => o.kind === kind)[i]; return b && loose.status(b); },
    looseBody: (kind, i = 0) => loose.bodies.filter((o) => o.kind === kind)[i],
    lamp: (i) => { const l = L.lamps[i]; return { x: l.x, z: l.z, yaw: l.yaw, off: l.col.off, dead: !!l.dead }; },
    lampBreak: LAMP_BREAK,
    // ground lamp-light term under a lamp head at full night, and the night ambient
    nightLight: (x, z) => ({ lampTerm: L.lampMap.sample(x, z) * LAMP_GAIN * nightU.value, mapValue: L.lampMap.sample(x, z), night: nightU.value, hemi: env.hemi.intensity }),
    drawCalls: () => renderer.info.render.calls,
    // ---- graphics (automated checks)
    gfx: (l) => { if (l) quality.set(l, false); return { level: quality.level, bloom: bloom.on, bloomPasses: bloom.stats.passes, hdr: bloom.on && bloom.hdr, msaa: bloom.on && bloom.msaa, allocs: bloom.stats.allocs, shadows: shadows.on, shadowK: +shadows.k.toFixed(2), shadowMaps: shadows.stats.maps, shadowHalf: shadows.stats.half, env: envLight.on, envBuilds: envLight.stats.builds, environment: !!scene.environment, foam: ocean.uniforms.uFoam.value, pools: quality.high && L.neonPools.length, calls: renderer.info.render.calls }; },
    adaptive: () => ({ scale: +adaptive.scale.toFixed(3), ratio: +adaptive.ratio().toFixed(3), drops: adaptive.drops, rises: adaptive.rises, avg: +adaptive.avg.toFixed(1), enabled: adaptive.enabled, base: adaptive.base, dpr: renderer.getPixelRatio() }),
    motes: () => motes.stats(),
    cine: () => ({ active: cine.active, hud: getComputedStyle($('hud')).display, bars: $('cine').classList.contains('cm') }),
    pools: () => ({ old: L.neonPools.length, key: L.key.lampMap && true }),
    // ---- damage, weapons, patrol lasers (automated checks set velocities directly: software GL is slow)
    cheat: (code) => cheats.exec(code),
    parked: (i = 0) => vehicles.cars.filter((k) => k.kind === 'car' && !k.traffic && !k.police && !k.off)[i],
    drive: (c) => { if (game.vehicle) game.vehicle.driven = false; act.reset(); c.driven = true; game.vehicle = c; game.mode = c.kind; player.setHidden(c.kind !== 'bike'); return c.idx; },
    leave: () => { if (game.vehicle) rules.leaveVehicle(); },
    put: (v, x, z, yaw) => Object.assign(v, { x, z, yaw: yaw ?? v.yaw, vx: 0, vy: 0, vz: 0, y: v.kind === 'heli' ? v.y : 0, spin: 0 }),
    vel: (vx, vz, v = game.vehicle) => { v.vx = vx; v.vz = vz; if (v.kind !== 'heli') v.yaw = Math.atan2(vx, vz); },
    dmg: (v) => damage.state(v || game.vehicle),
    hit: (v, n) => damage.hit(v || game.vehicle, n, 'player'),
    repair: (v) => damage.repair(v || game.vehicle),
    wanted: (n) => { game.wanted = n; return n; },
    // a patrol car on the lane `dist` m behind (x, z), heading along yaw, chasing
    copBehind: (i, dist = 22) => { const c = traffic.police[i], f = game.focus(), y = game.heading(); traffic.railNear(c, f.x - Math.sin(y) * dist, f.z - Math.cos(y) * dist, y); vehicles.paint(c, '#19b8b0'); damage.repair(c); return c; },
    police: () => combat.lasers(),
    combat: () => ({ ...combat.stats, cur: combat.inv.cur, ammo: { ...combat.inv.ammo }, held: combat.held }),
    fireAt: (v) => combat.fireAt(v),
    bang: (charge = 0.3, behind = true) => combat.throwBang(charge, behind),
    weapon: (id) => combat.set(id),
    projectiles: () => combat.projectiles(),
    fx: () => fx.stats(),
    // street events: start one now ('bag' | 'getaway' | 'suspect'), read its state, jump to what you are after
    event: (type) => events.start(type),
    evt: () => events.state(),
    evtStats: () => ({ ...events.stats }),
    // ---- the key, rooftops, stunts (automated checks)
    spots: () => ({ causeway: [-390, 53], keyAve: [-640, 53], stadium: [-790, -40], downtown: [-600, -46], park: [-790, 20], grove: [-1000, 0], marina: [-790, 140], docks: [-960, 110] }),
    roofOf: (name) => { const b = [...L.buildings, ...L.key.buildings].find((k) => k.name === name); return b && { x: b.cx, z: b.cz, y: b.roofY, door: { x: b.door.x, z: b.door.z, out: b.door.out }, pad: b.pad || null }; },
    onRoof: (name) => { const b = [...L.buildings, ...L.key.buildings].find((k) => k.name === name); if (game.vehicle) rules.leaveVehicle(); player.pos.set(b.cx, b.roofY + 0.05, b.cz + (b.pad ? b.pad.r + 2 : 0)); player.vel.set(0, 0, 0); player.vy = 0; player.onGround = true; return player.pos.toArray(); },
    ground: (x, z, y = 999) => L.surf.at(x, z, y),
    helis: () => vehicles.helis.map((h) => ({ x: +h.x.toFixed(1), y: +h.y.toFixed(2), z: +h.z.toFixed(1), floor: +(h.floor || 0).toFixed(2), driven: h.driven, hp: Math.round(h.hp) })),
    roofs: () => ({ ...roofs.stats, near: !!roofs.near(), y: +player.pos.y.toFixed(2), onGround: player.onGround, health: Math.round(game.health), busy: game.busy }),
    roofDoor: () => roofs.down(),
    stunt: (id, speed) => stunts.line(id, speed),
    stunts: () => ({ ...stunts.stats, found: stunts.found(), total: stunts.total, scale: stunts.scale, money: game.money, v: game.vehicle && { x: +game.vehicle.x.toFixed(1), y: +game.vehicle.y.toFixed(2), z: +game.vehicle.z.toFixed(1), air: !!game.vehicle.air, hp: Math.round(game.vehicle.hp) } }),
    districts: () => ({ a: districts.showA, b: districts.showB }),
    zone: () => { const f = game.focus(); return zoneName(f.x, f.z); },
    where: (x, z, options) => where(game, x, z, options),
    nearCount: (r = 150) => { const f = game.focus(); return { cars: vehicles.cars.filter((c) => !c.off && c.ai && Math.hypot(c.x - f.x, c.z - f.z) < r).length, peds: peds.peds.filter((p) => !p.off && Math.hypot(p.x - f.x, p.z - f.z) < r).length, kit: vehicles.cars.filter((c) => !c.off && c.model && c.ai).length }; },
    // ---- the venues (automated checks)
    venue: () => {
      const p = game.inside, r = p && p.room;
      return { inside: p ? p.key : null, busy: game.busy, shop: places.shop, msg: places.msg, money: game.money, health: Math.round(game.health), tod: +env.tod.toFixed(2),
        calls: renderer.info.render.calls, meshes: r ? r.drawn() : 0, arcade: { mode: venues.arcade.mode, score: Math.floor(venues.arcade.score), best: save.arcade || 0 }, vest: !!save.vest, motel: save.motel || null, stats: { ...venues.stats },
        x: +(player.pos.x - (r ? r.ox : 0)).toFixed(2), z: +(player.pos.z - (r ? r.oz : 0)).toFixed(2) };
    },
    // stand on a room's use spot (i) and press E; choose(i) picks a line in an open menu
    useAt: (i = 0) => { const r = game.inside && game.inside.room; if (!r) return null; const u = (r.uses || [r.use])[i]; player.pos.set(r.ox + u.x, player.floor, r.oz + u.z); places.use(); return game.busy; },
    choose: (i) => places.choose(i),
    exitRoom: () => places.exit(),
    // the Blue Pelican's record player and its now-playing card
    music: () => { const S = music.state, el = document.getElementById('nowplay'); return { status: S.status, tracks: S.tracks.length, note: S.note, playing: S.playing, level: +S.level.toFixed(2), rec: +music.rec.toFixed(2), skips: S.skips, room: sound.room, card: el && !el.hidden ? el.textContent : null }; },
    // Coast Patrol escalation: what is out (patrol cars, roadblocks, the helicopter, the tank) and their shots
    pursuit: () => ({ wanted: game.wanted, patrols: traffic.police.filter((c) => !c.off).length, blocks: traffic.blocks, heli: pursuit.heli, tank: pursuit.tank, ...pursuit.stats, laserShots: combat.stats.laserShots, laserHits: combat.stats.laserHits, stuns: combat.stats.stuns }),
    pursuitWarp: () => pursuit.warp(),
    deathState: () => ({ busy: game.busy, slow: game.slow || 1, card: document.getElementById('card').className, title: document.getElementById('cardt').textContent, dead: document.body.classList.contains('dead'), totalled: rules.stats.totalled, x: +player.pos.x.toFixed(1), z: +player.pos.z.toFixed(1), clinic: [L.clinic.x, L.clinic.z], vehicle: !!game.vehicle, health: Math.round(game.health), money: game.money }),
    heatHint: () => heatHint.state(),
    mapDots: () => ({ ...hud.dots }),
    star: () => story.starState(),
    parking: () => parking.check(),
    // ---- vehicle types (vehicles/types.js): what's in the traffic and parked, and a vehicle of any type to try
    vtypes: () => { const t = {}, all = {}; for (const c of vehicles.cars) { if (c.off || c.police) continue; all[c.type] = (all[c.type] || 0) + 1; if (c.ai && c.traffic) t[c.type] = (t[c.type] || 0) + 1; } return { traffic: t, all, total: vehicles.cars.length }; },
    parkedCheck: () => parking.parkedCheck(),
    // how many car slots a vehicle of each type fits right now (a long one needs both ends clear)
    parkFits: () => { const o = {}; for (const id of ['sedan', 'muscle', 'delivery', 'icecream', 'bus']) o[id] = parking.slots.filter((s) => !s.bike && parking.fits(s, vehicles.VTYPES[id].len)).length; return o; },
    street: () => L.streetStats,
    asType: (id, x, z, yaw = 0) => {
      const T = vehicles.VTYPES[id]; if (!T) return null;
      const c = vehicles.cars.find((k) => k.spare && k.kind === T.kind && k.type === id && !k.driven) || vehicles.cars.find((k) => k.spare && k.kind === T.kind && !k.driven);
      vehicles.setType(c, id); Object.assign(c, { off: false, x, z, yaw, y: 0, vx: 0, vy: 0, vz: 0, spin: 0, park: { x, z, yaw } }); vehicles.retint(c);
      return c.idx;
    },
    car: (i) => vehicles.cars[i],
    nearestVacant: () => parking.nearest(),
    footSpots: (n) => parking.samples(n),
    // music: which theme plays, the auto-off and the M switch
    musicState: () => ({ ...audio.musicState(), room: sound.room, want: sound.theme }),
    musicAuto: (sec) => audio.musicAuto(sec),
    venueKeys: () => [...Object.keys(L.places), ...Object.keys(L.venues)],
    // ---- the Solstice Spire (automated checks)
    spire: () => spire.state(),
    spireWarp: (x, z) => spire.warp(x, z),
    spireSettle: () => spire.settle(),
    spireSeats: () => spire.seats(),
    // every door ring: on the sidewalk (not the road), its beacon clear of the building and its street-side parts,
    // within ~2 m (along the wall) of a door on the façade. [] when all is well
    doorCheck: (all = false) => {
      const out = [];
      for (const p of [...Object.values(L.places), ...Object.values(L.venues)].filter((q) => !q.hidden)) {
        const b = p.b, nx = p.nx ?? 0, nz = p.nz ?? 1, R = 1.4, res = { door: p.key };
        if (onRoad(p.x, p.z, 1.0)) res.road = true;
        const hit = [...L.solids.map((q) => ({ what: q.b ? 'building ' + (q.b.name || '') : 'solid', ...q })), ...FOOTBOXES.filter((f) => !/^door:/.test(f.what))].find((q) => p.x + R > q.x0 && p.x - R < q.x1 && p.z + R > q.z0 && p.z - R < q.z1);
        if (hit) res.beaconIn = hit.what;
        let best = 1e9;
        for (const d of DOORS) { const lat = Math.abs((p.x - d.x) * nz - (p.z - d.z) * nx), dep = (p.x - d.x) * nx + (p.z - d.z) * nz; if (dep > -0.5 && dep < 9) best = Math.min(best, lat); }
        res.doorLat = +best.toFixed(2);
        if (best > 2) res.noDoor = true;
        if (all || res.road || res.beaconIn || res.noDoor) out.push(res);
      }
      return out;
    },
    pier: () => pier.state(),
    cat: () => ({ ...cat.state(), purrGain: audio.purrLevel(), meows: audio.meows || 0 }),
    catGo: () => { const s = cat.spot; player.pos.set(s.x, 0, s.z); player.vel.set(0, 0, 0); return s; },
    rainAudio: () => audio.rainState(),
    // force a rainbow now (optionally at hour h; it needs the sun up and lower than 41 degrees: early morning, late afternoon)
    rainbow: (h) => { if (h !== undefined) { env.tod = h; env.target = null; } env.bow.force = true; return { ...env.bow }; },
    bow: () => ({ ...env.bow, k: +env.bow.k.toFixed(3), u: +sky.uniforms.uBow.value.toFixed(3) }),
    rain: () => ({ weather: env.weather, rain: +env.w.rain.toFixed(2), wet: +env.wet.toFixed(3), bolts: env.bolts || 0, thunderLag: env.thunderLag ?? null, peds: peds.rainStats(), splash: env.splash.visible, under: underCover(player.pos) }),
    pierRideTo: (t) => pier.rideTo(t),
    pierGuests: (h, w = 'clear') => { env.setWeather(w); env.w.rain = w === 'rain' ? 0.6 : w === 'storm' ? 1 : 0; env.tod = h; env.target = null; return pier.settle(); },
    spireGuests: (h, w = 'clear') => { env.setWeather(w); env.w.rain = w === 'rain' || w === 'storm' ? 0.8 : 0; env.tod = h; env.target = null; return spire.settle(); },
    tris: () => renderer.info.render.triangles,
    view: (far, fog) => { if (far) VIEW.far = far; if (fog) VIEW.fog = fog; return { ...VIEW }; },
    // ---- saving (automated checks)
    saveNow: (force = true) => saves.attempt('debug', force),
    saveState: () => ({ has: saves.has, storage: saves.storage, unsafe: saves.unsafe(), world: saves.world, stats: { ...saves.stats }, summary: saves.summary() }),
    // ---- homes (automated checks)
    homes: () => homes.state(),
    own: (k, on = true) => { const i = save.homes.indexOf(k); if (on && i < 0) save.homes.push(k); if (!on && i >= 0) save.homes.splice(i, 1); return [...save.homes]; },
    tour: (k, ag) => homes.tour(k, ag),
    fish: () => homes.fishState(), biteNow: () => homes.biteNow(), fishM: (m) => homes.fishSetM(m),
    useKind: (kind) => { const r = game.inside && game.inside.room; if (!r) return null; const u = (r.uses || [r.use]).find((q) => q.kind === kind); if (!u) return 'no ' + kind; places.setLy(u.fy || 0); player.pos.set(r.ox + u.x, OY + (u.fy || 0), r.oz + u.z); places.use(); return game.busy || (homes.act && homes.act.kind) || 'used'; },
    sitAt: (i) => { const r = game.inside && game.inside.room; const s = r.seats[i]; places.setLy(s.fy || 0); player.pos.set(r.ox + s.x, OY + (s.fy || 0), r.oz + s.z); return act.toggle() && act.mode; },
    // walk the courier outdoors to each point in turn with the real walking rules (swim.update, then player.update), in
    // fixed 1/30 s steps; logs her height and whether the water took her. opts.sprint / opts.blind (no stopping when stuck)
    walkOut: (pts, opts = {}) => {
      const c = { move: 0, strafe: 0, sprint: !!opts.sprint, jump: false, down: false, throttle: 0, steer: 0, up: false }, out = [];
      let yMin = 1e9, yMax = -1e9, wet = 0, maxDrop = 0, prevY = player.pos.y, frames = 0;
      for (const [tx, tz, tag] of pts) {
        let t = 0, best = 1e9, still = 0, ok = false;
        while (t < (opts.maxT || 30)) {
          const dx = tx - player.pos.x, dz = tz - player.pos.z, d = Math.hypot(dx, dz);
          if (d < 0.25) { ok = true; break; }
          { const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), ux = dx / d, uz = dz / d; c.move = fx * ux + fz * uz; c.strafe = -fz * ux + fx * uz; }
          if (!swim.update(1 / 30, c, cam)) player.update(1 / 30, c, cam.yaw, vehicles, audio);
          t += 1 / 30; frames++;
          const y = player.pos.y; yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); if (swim.S.wet) wet++; maxDrop = Math.max(maxDrop, prevY - y); prevY = y;
          if (d < best - 0.02) { best = d; still = 0; } else if (!opts.blind && (still += 1 / 30) > 1) break;
        }
        out.push({ tag, to: [tx, tz], ok, at: [+player.pos.x.toFixed(2), +player.pos.y.toFixed(2), +player.pos.z.toFixed(2)], t: +t.toFixed(1), wet: swim.S.wet });
      }
      player.vel.set(0, 0, 0);
      return { out, yMin: +yMin.toFixed(2), yMax: +yMax.toFixed(2), wetFrames: wet, maxDrop: +maxDrop.toFixed(2), frames };
    },
    // walk the courier indoors to each point in turn with the real walking rules (places.update: blocks, stairs,
    // levels), in fixed 1/30 s steps; stops at a point when she is there or has made no progress for a second
    walkPath: (pts, maxT = 40) => {
      const r = game.inside && game.inside.room; if (!r) return null;
      const c = { move: 0, strafe: 0, sprint: false, jump: false }, out = [];
      for (const [tx, tz, tag] of pts) {
        let t = 0, best = 1e9, still = 0, ok = false, lyMin = 1e9, lyMax = -1e9;
        while (t < maxT) {
          const lx = player.pos.x - r.ox, lz = player.pos.z - r.oz, dx = tx - lx, dz = tz - lz, d = Math.hypot(dx, dz);
          if (d < 0.3) { ok = true; break; }
          // (indoors W/S/A/D go the way the camera looks, first or third person: turn the world direction into keys)
          { const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), ux = dx / d, uz = dz / d; c.move = fx * ux + fz * uz; c.strafe = -fz * ux + fx * uz; }
          places.update(1 / 30, c); t += 1 / 30;
          if (!game.inside) break;
          lyMin = Math.min(lyMin, places.ly); lyMax = Math.max(lyMax, places.ly);
          if (d < best - 0.02) { best = d; still = 0; } else if ((still += 1 / 30) > 1) break;
        }
        out.push({ tag, to: [tx, tz], ok, at: [+(player.pos.x - r.ox).toFixed(2), +(player.pos.z - r.oz).toFixed(2)], ly: +places.ly.toFixed(2), lyMin: +lyMin.toFixed(2), lyMax: +lyMax.toFixed(2), t: +t.toFixed(1), inside: !!game.inside });
        if (!game.inside) break;
      }
      player.vel.set(0, 0, 0);
      return out;
    },
    roomAt: (x, z, ly = 0) => { const r = game.inside.room; places.setLy(ly); player.pos.set(r.ox + x, OY + ly, r.oz + z); return [x, z, ly]; },
    lum: () => { draw(); const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let s2 = 0, n = 0, cr = 0, cg = 0, cb = 0; for (let i = 0; i < px.length; i += 4 * 7) { s2 += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]; cr += px[i]; cg += px[i + 1]; cb += px[i + 2]; n++; } return { mean: +(s2 / n).toFixed(1), rgb: [cr / n | 0, cg / n | 0, cb / n | 0], calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; },
    boats: boats.debug,
    evtGo: (off = 0.6) => { const t = events.target(); if (!t) return null; const v = game.vehicle; if (v) { v.x = t.x + off; v.z = t.z; v.vx = v.vz = 0; } else player.pos.set(t.x + off, 0, t.z); return t; },
    // ---- the story (Act I and II, side jobs): start a job by id (at step n), jump to a step, finish the current step,
    // a fail + retry from the checkpoint, the state, the perks
    job: (id, n = 0) => story.debugJob(id, n),
    step: (n) => story.debugStep(n),
    finish: () => story.debugFinish(),
    retry: () => story.debugRetry(),
    jobState: () => story.debugState(),
    chapter: (n) => { if (n !== undefined) save.story = n; return save.story; },
    perks: () => ({ perks: [...(save.perks || [])], side: [...(save.side || [])], story: save.story }),
    act2: () => ({ ...story.J.stats, targets: story.J.targets.map((q) => ({ x: +q.x.toFixed(1), y: +q.y.toFixed(1), z: +q.z.toFixed(1), alive: q.alive })), npcs: Object.keys(story.J.npcs).filter((k) => story.J.npcs[k].g.visible) }),
    // the player's mode (game/playerState.js) and its last few changes
    playerState: () => ({ mode: state.mode, reason: state.reason, history: [...state.history] }),
  };
  game.signalAt = (n, h) => signal(n, h, timeU.value);
}
