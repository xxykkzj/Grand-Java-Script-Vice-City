// Places you can walk into: the glowing ring at each door, the entry scene, walking around
// inside, the way back out, and the two shops (outfits at Zigzag Threads, snacks at Pelican Pantry 24).
import { createRoomCam } from './roomcam.js';
import * as THREE from 'three';
import { clamp, lerp, damp, angleDelta, pushOut, timeU, PI, reducedMotion } from '../core/util.js';
import { makeMarker, ease } from './cutscene.js';
import { buildRoom, OY, rimU } from './interiors.js';
import { OUTFITS, SNACKS, BARKS, CAST, VEND, ARMS, ARMS_INTRO } from './story.js';
import { DRIVE_IN_MENU, PALISADE_LANDMARKS, WAVE86_RADIO_LINES } from './palisadeStory.js';
import { BRANDS } from '../world/loose.js';
import { fixHair } from './salon.js';
import { BUSY } from './playerState.js';
import { TIDEWELL_COUNTERS } from './tidewell.js';
import { beginLifeVisit, lifeDoorLine, lifeDoorOpen, lifeDoorSigns, updateLifeSign } from './lifeRooms.js';

const $ = (id) => document.getElementById(id);
const USE_HINT = { bar: 'ask Dee for a delivery', wear: 'try on outfits', mart: 'buy a snack', arms: 'browse the blasters' };
const RIM = { club: '#5a3a8a', bar: '#4a2050', arms: '#2a3a5a' };
const SHOP_NAME = { drivein: 'STARLITE DRIVE-IN KIOSK', mart: 'PELICAN PANTRY 24', arms: 'VOLT & SPARK SUPPLY' };
const statLine = (o) => `${o.kind === 'throw' ? 'BLAST ' + o.radius + ' M' : 'RANGE ' + o.range + ' M'} · DMG ${o.dmg}${o.burst ? ' ×' + o.burst : o.shots ? ' ×' + o.shots : ''} · ${o.ammo} PER BUY`;

export function createPlaces(game, scene, camera) {
  const { L, player, hud, audio, env, cam, cut, save } = game;
  // the story places and the venues (game/venues.js) share the rings, the walk-in and the way out
  const list = [...Object.values(L.places), ...Object.values(L.venues || {})].filter((p) => !p.hidden), rooms = {};
  // Outdoor counters use walk-in rings too, without creating rooms or street doors.
  const counters = {};
  function counter(key, landmark, who, nx, nz) {
    const { at: [x, z], y } = PALISADE_LANDMARKS[landmark], color = CAST[who].color;
    const mark = makeMarker(game.palisadeWorld.group, color);
    mark.position.set(x, y, z);
    mark.visible = false;
    counters[key] = { key, who, x, y, z, nx, nz, color, mark, armed: true };
  }
  counter('drivein', 'STARLITE DRIVE-IN KIOSK', 'MILO', 0, -1);
  counter('observatory', 'WAVE 86 OBSERVATORY', 'ROXY', 1, 0);
  counter('carmen', 'CASCADA VILLA SOL', 'CARMEN', 0, -1);
  const outdoor = Object.values(counters);
  const byKey = (k) => counters[k] || TIDEWELL_COUNTERS[k === 'twBurger' ? 'twWindow' : k] || L.places[k] || (L.venues && L.venues[k]);
  // a door faces along (nx, nz): +z for everything on Lumina Boulevard
  const N = (p) => [p.nx ?? 0, p.nz ?? 1];
  const faceYaw = (p) => { const [nx, nz] = N(p); return Math.atan2(nx, nz); };
  const outside = (p, d = p.exit ?? 3.4) => { const [nx, nz] = N(p); return [p.x + nx * d, p.z + nz * d]; };
  // out of the door: a short walk from the ring onto the sidewalk with the camera looking back from the street,
  // then she turns along the street and the camera comes round behind her (never inside a canopy or an atrium)
  const walkOutOf = (p) => {
    if (!game.rules || !game.rules.walkOut) return;
    const [nx, nz] = N(p), [x1, z1] = outside(p), side = Math.atan2(nx, nz) + PI / 2;
    game.rules.walkOut(p.x, p.z, x1, z1, side, { camOff: p.camOff ?? -0.35 });
  };
  // the use spots in a room (E): r.uses, or the single r.use; the nearest one in reach
  const usesOf = (r) => r.uses || (r.use ? [r.use] : []);
  const onLevel = (u) => Math.abs((u.fy || 0) - (player.pos.y - OY)) < 1.2;
  const nearUse = (r) => { let best = null, bd = 1e9; for (const u of usesOf(r)) { if (!onLevel(u)) continue; const d = Math.hypot(player.pos.x - r.ox - u.x, player.pos.z - r.oz - u.z); if (d < u.r && d < bd) { bd = d; best = u; } } return best; };
  let shopUse = null;
  const lifeDoors = list.filter(p => p.lifeDoor);
  for (const p of list) {
    const district = p.lifeDoor && game.districts.byName[p.isle === 'key' ? 'key' : 'town'];
    p.mark = district ? makeMarker(district.group, p.color, 0.88, 2.4)
      : makeMarker(p.b.service ? game.city.group : scene, p.color);
    p.mark.position.set(p.x, 0, p.z); p.armed = true;
  }
  lifeDoorSigns(lifeDoors);
  const exitMark = makeMarker(scene, '#fff6ec', 0.8, 2.6), useMark = makeMarker(scene, '#ffe14a', 0.7, 1.8);
  exitMark.layers.enable(1); useMark.layers.enable(1);
  const local = { x: 0, z: 0 };
  // room helpers: where the way out is (default: by the door on +z), the walkable box, the floor level under a
  // spot (rooms with stairs, a mezzanine or a pool: r.floorAt(lx, lz, ly)) and the ceiling over it
  const exitAt = (r) => r.exit || [0, r.hz - 1.1];
  const bnd = (r) => r.bounds || { x0: r.x0 ?? -r.hx, x1: r.x1 ?? r.hx, z0: -r.hz, z1: r.hz };
  const ceilAt = (r, lx, lz, y) => (r.ceilAt ? r.ceilAt(lx, lz, y) : r.h || 3.2);
  let ly = 0;                                    // the courier's floor height in the room (0: the ground floor)
  const blockOn = (b, y) => b.y0 === undefined || (y >= b.y0 - 0.3 && y < b.y1);
  let shop = null, sel = 0, msg = '', heatCd = 0, barkN = 0, vend = null;

  const isWear = (k) => k === 'wear' || k === 'boutique';
  const worn = () => OUTFITS.find((o) => o.id === save.outfit) || OUTFITS[0];
  const owns = (o) => !o.price || save.owned.includes(o.id) || (o.gift && save.gift[o.id]);
  player.model.setOutfit(worn());
  player.model.setHair(fixHair(save.hair), !!save.cap);       // the cut from Fade & Fringe (game/salon.js)

  // Rooms are built on first entry and kept in a small LRU: the current room plus the two most recently visited.
  // An evicted room is taken out of the scene and its own geometry, materials and textures are freed (anything the
  // rest of the scene still uses is left alone). Going back in simply builds it again, so nothing that has to
  // outlive a visit may live on the room object (homes.js keeps the TV channel, the radio and the garage car itself).
  const KEEP_ROOMS = 3, lru = [];
  function disposeRoom(r) {
    const g = r.group; if (!g) return;
    scene.remove(g);
    const live = { geo: new Set(), mat: new Set(), tex: new Set() };
    const texOf = (m, f) => {
      for (const k in m) { const v = m[k]; if (v && v.isTexture) f(v); }
      if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) f(v); }
    };
    const eachMat = (o, f) => { if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) f(m); };
    const walk = (o, f) => { if (o === g) return; f(o); for (const c of o.children) walk(c, f); };
    walk(scene, (o) => { if (o.geometry) live.geo.add(o.geometry); eachMat(o, (m) => { live.mat.add(m); texOf(m, (t) => live.tex.add(t)); }); });
    const gone = { geo: new Set(), mat: new Set(), tex: new Set(), skel: new Set() };
    g.traverse((o) => {
      if (o.isSkinnedMesh && o.skeleton) gone.skel.add(o.skeleton);       // its bone texture is not freed by the mesh
      if (o.geometry && !live.geo.has(o.geometry)) gone.geo.add(o.geometry);
      eachMat(o, (m) => { if (!live.mat.has(m)) gone.mat.add(m); texOf(m, (t) => { if (!live.tex.has(t) && !t.userData.keep) gone.tex.add(t); }); });
    });
    for (const k of gone.skel) k.dispose();
    for (const t of gone.tex) t.dispose();
    for (const m of gone.mat) m.dispose();
    for (const o of gone.geo) o.dispose();
    r.disposed = true;
  }
  function evict(key) {
    const r = rooms[key]; delete rooms[key];
    const p = byKey(key); if (p && p.room === r) p.room = null;
    if (r) disposeRoom(r);
  }
  const room = (p) => {
    const i = lru.indexOf(p.key); if (i >= 0) lru.splice(i, 1);
    lru.push(p.key);
    if (!rooms[p.key]) rooms[p.key] = buildRoom(p, scene, game);
    for (let k = 0; lru.length > KEEP_ROOMS && k < lru.length;) {
      const old = lru[k];
      if (old === p.key || (game.inside && game.inside.key === old)) { k++; continue; }
      lru.splice(k, 1); evict(old);
    }
    return rooms[p.key];
  };
  const bark = (key) => {
    // Act II adds lines (and speakers: BEEP-86 at the Flamingo, Coraline upstairs) once their job is done (game/jobs2.js)
    const ex = game.story && game.story.barkPool ? game.story.barkPool(key) : [];
    const b = BARKS[key]; if (!b && !ex.length) return game.homes ? game.homes.bark(key) : '';
    const pool = [...(b ? b[1].map((l) => [key === 'boutique' ? 'LAURENT' : CAST[b[0]].name, l]) : []), ...ex.map(([k, l]) => [CAST[k] ? CAST[k].name : k, l])];
    const [who, line] = pool[barkN++ % pool.length];
    return `${who}: “${line}”`;
  };

  let liner = 0;
  function visitCounter(q) {
    q.armed = false;
    const ev = game.story.onEnter(q.key);
    if (ev) return game.story.J.talkHere(ev.lines, ev.done);
    if (q.key === 'drivein') return openShop(q.key);
    if (q.key === 'observatory' && game.story.perk('wave86_sunset')) {
      game.sunsetCruiser = !game.sunsetCruiser;
      if (game.sunsetCruiser) {
        hud.toast('SUNSET CRUISER', WAVE86_RADIO_LINES[liner++ % WAVE86_RADIO_LINES.length]);
        return;
      }
    }
    hud.toast(CAST[q.who].name, bark(q.key));
  }

  function setInside(p, x, z) {
    const r = p.room = room(p);
    if (game.inside && game.inside !== p) game.inside.room.group.visible = false;
    if (p.lifeDoor && game.inside !== p) beginLifeVisit(game, p);
    r.group.visible = true; game.inside = p; audio.club = p.key === 'club';
    // a home with a view onto the real town (game/homerooms.js): outdoor fog and sky for the town pass
    const lookOut = !!(r.view && !r.view.sky); env.indoor = !lookOut; env.roomLit = lookOut;
    rimU.value.set(r.rim || RIM[p.key] || '#3a3046');   // a soft rim light on the characters
    camRoom = null;
    camera.layers.set(1);                       // indoors only the room, the courier and the rings are drawn
    ly = r.floorAt ? Math.max(0, r.floorAt(x, z, 0)) : 0;
    player.floor = OY + ly; player.pos.set(r.ox + x, OY + ly, r.oz + z); player.vel.set(0, 0, 0); player.vy = 0; player.onGround = true; player.yaw = r.faceIn ?? PI; player.speed = 0;
    { const [ex, ez] = exitAt(r); exitMark.position.set(r.ox + ex, OY, r.oz + ez); }
    const u0 = usesOf(r)[0];
    if (u0) useMark.position.set(r.ox + u0.x, OY, r.oz + u0.z);
    if (game.venues) game.venues.entered(p);
    if (game.story && game.story.dress) game.story.dress(r);      // who is in the room (Act II guests, game/jobs2.js)
  }
  function putOutside(x, z, yaw = 0, y = 0) {
    if (game.boats) game.boats.drop();
    if (game.inside) {
      if (game.inside.lifeDoor && shop) closeShop();
      game.inside.room.group.visible = false;
    }
    if (game.act) game.act.reset();
    game.inside = null; env.indoor = false; env.roomLit = false; audio.club = false; camera.layers.set(0); rimU.value.set(0); ly = 0;
    for (const p of list) p.armed = Math.hypot(p.x - x, p.z - z) > 3;
    player.floor = y; player.pos.set(x, y, z); player.yaw = yaw; player.vel.set(0, 0, 0); player.vy = 0; player.speed = 0;
    cam.yaw = yaw; cam.pitch = 0.2; cam.snap(player.pos);
    exitMark.visible = useMark.visible = false;
  }
  let camRoom = null, fpWas = false;
  // third person walking about indoors: the orbit camera (drag / swipe turns it round Skye, it pulls in at walls)
  const orbit = createRoomCam(camera, cam, OY);
  // first person indoors: the eyes at Skye's height, a hand's width in front, kept inside the room's walls and under
  // its ceiling (the near plane is 0.25 m, the eyes sit at least 0.3 m inside the walls, so the clamp keeps it from clipping through)
  function firstPersonCam(r) {
    const c = camera.position, yaw = cam.yaw, lp = clamp(cam.pitch - 0.2, -0.9, 0.9), cp = Math.cos(lp);
    let lx = player.pos.x - r.ox + Math.sin(yaw) * 0.12, lz = player.pos.z - r.oz + Math.cos(yaw) * 0.12;
    const B = bnd(r), y0 = player.pos.y - OY;
    lx = clamp(lx, B.x0 + 0.3, B.x1 - 0.3); lz = clamp(lz, B.z0 + 0.3, B.z1 - 0.3);
    c.set(r.ox + lx, OY + Math.min(y0 + (r.swimming ? 1.2 : 1.62), ceilAt(r, lx, lz, y0) - 0.3), r.oz + lz);
    camera.lookAt(c.x + Math.sin(yaw) * cp, c.y - Math.sin(lp), c.z + Math.cos(yaw) * cp);
    cut.setFov(72);
  }
  const roamCam = (r, lx, lz, k = 1) => {
    let x = r.ox + lx * 0.55, y = OY + Math.min(3.4, r.h - 0.7), z = r.oz + Math.min(r.hz - 0.5, lz + 7.5);
    const c = camera.position, alt = r.camFor && r.camFor(lx, lz, ly);
    if (alt) { x = r.ox + alt[0]; y = OY + alt[1]; z = r.oz + alt[2]; }
    // rooms with a side room ease the camera between its spots instead of cutting
    if (r.camFor && k >= 1 && camRoom === r) k = 1 - Math.exp(-5 * (game.dt || 0.016));
    camRoom = r;
    if (k >= 1) c.set(x, y, z); else c.set(lerp(c.x, x, k), lerp(c.y, y, k), lerp(c.z, z, k));
    camera.lookAt(r.ox + lx, OY + ly + (alt && alt[3] !== undefined ? alt[3] : 1.1), r.oz + lz - (alt && alt[4] !== undefined ? alt[4] : 0.6));
  };

  // Walk-in scene: low shot of the courier rolling up to the door, cut inside, a wide reveal,
  // then either a conversation (ev = { lines, leave, done }) or you get the run of the place.
  function enter(p, ev) {
    if (game.act) game.act.reset();
    if (game.story) game.story.cue = ev ? ev.lines : null;
    const r = room(p), b = p.b, T1 = ev ? 2.4 : 1.5;
    const goal = ev ? r.me : r.spawn || [0, r.hz - 2.6], from = r.entry || [0, r.hz - 1];
    // street-side staging in the door's own frame: a along the face (t), b out from it (n)
    const [nx, nz] = N(p), tx = nz, tz = -nx, fy = faceYaw(p), out = p.out ?? 5.2;
    const W = (a, q) => [p.x + tx * a + nx * q, p.z + tz * a + nz * q];
    const sa = (player.pos.x - p.x) * tx + (player.pos.z - p.z) * tz, sb = (player.pos.x - p.x) * nx + (player.pos.z - p.z) * nz;
    const beats = [
      {
        dur: reducedMotion ? 0.6 : T1,
        start() { cut.setFov(40); },
        tick(k, dt) {
          const e = ease(k), at = W(lerp(sa, 0, ease(k * 2)), lerp(sb, 2.2 - out, ease(k * 1.15))), cp = W(9 - e * 3, 9 - e * 1.5), lk = W(1.2 * (1 - e), 1.5 - out);
          player.pos.set(at[0], 0, at[1]); player.yaw = fy + PI; player.speed = k < 0.85 ? 4 : 0;
          player.animate(dt, 0, null);
          camera.position.set(cp[0], 1.1 + e * 0.6, cp[1]);
          camera.lookAt(lk[0], lerp(Math.min(b.h - 2.4, 12), 1.5, e), lk[1]);
          if (k > 0.8) cut.fade(true);
        },
      },
      { dur: 0.28, start() { cut.fade(true); } },
      {
        dur: reducedMotion ? 0.8 : ev ? 2 : 1.6,
        start() { setInside(p, from[0], from[1]); cut.fade(false); hud.toast(p.title, ev ? '' : bark(p.key)); },
        tick(k, dt) {
          const e = ease(k), lx = lerp(from[0], goal[0], e), lz = lerp(from[1], goal[1], e), w = r.wide;
          player.pos.set(r.ox + lx, OY + ly, r.oz + lz); player.yaw = r.entry ? Math.atan2(goal[0] - from[0], goal[1] - from[1]) : PI + (goal[0] ? -0.3 * Math.sign(goal[0]) * (1 - e) : 0); player.speed = k < 0.9 ? 3.5 : 0;
          player.animate(dt, 0, null);
          r.idle(timeU.value, dt, reducedMotion);
          cut.setFov(lerp(46, ev ? 46 : 60, e));
          camera.position.set(r.ox + w[0] - (reducedMotion ? 0 : e * 0.8 * Math.sign(w[0])), OY + w[1] - e * 0.3, r.oz + w[2]);
          camera.lookAt(r.ox + lerp(w[3], lx, 0.4), OY + w[4], r.oz + lerp(w[5], lz, 0.4));
          if (!ev && k > 0.55) roamCam(r, lx, lz, ease((k - 0.55) / 0.45));
        },
      },
      ...(ev ? cut.talkBeats(r, ev.lines) : []),
    ];
    // if the scene is skipped before the cut inside, still end up indoors (or the door ring re-fires)
    cut.run(beats, () => { if (!ev || !ev.leave) setInside(p, goal[0], goal[1]); after(p, ev); }, !!(ev && ev.leave));
  }
  // the first time you walk into Volt & Spark, Zizi gives you the safety talk
  function firstVisit(key) {
    if (key !== 'arms' || save.armsIntro) return null;
    return { lines: ARMS_INTRO, leave: false, done: () => { save.armsIntro = 1; game.persist(); } };
  }
  function after(p, ev) {
    if (!ev) return;
    if (ev.leave) { putOutside(...outside(p), faceYaw(p)); walkOutOf(p); }
    ev.done();
  }
  // a conversation when you are already inside
  function talk(ev) {
    const p = game.inside;
    if (game.act) game.act.reset();
    if (game.story && game.story.dress) { game.story.cue = ev.lines; game.story.dress(p.room); }
    cut.run(cut.talkBeats(p.room, ev.lines), () => after(p, ev), !!ev.leave);
  }
  function leave() {
    const p = game.inside;
    // upstairs rooms (Velvet Rope Couture) lead back down into the room below, not out to the street
    if (p.up) { game.venues.escalator(false); return; }
    game.busy = BUSY.DOOR; cut.fade(true);
    setTimeout(() => { putOutside(...outside(p), faceYaw(p)); game.busy = null; walkOutOf(p); setTimeout(() => cut.fade(false), 60); }, 320);
  }

  // ---- shops
  const el = { box: $('shop'), t: $('shopt'), l: $('shopl'), f: $('shopf') };
  // a venue menu (game/venues.js): { title, items(), pick(item, i), label, foot, greet() }
  const prov = () => (game.venues ? game.venues.menu(shop) : null);
  const freeSnacks = DRIVE_IN_MENU.map(o => ({ ...o, price: 0 }));
  const items0 = () => {
    if (shop === 'drivein') return game.story.perk('drivein_snacks') ? freeSnacks : DRIVE_IN_MENU;
    const v = prov(); return v ? v.items() : shop === 'wear' ? OUTFITS.filter((o) => !o.shop) : shop === 'boutique' ? OUTFITS.filter((o) => o.shop === 'boutique') : shop === 'vend' ? VEND[vend.brand] || VEND.coolwave : shop === 'arms' ? ARMS : SNACKS; };
  // a one-off line a story step wants you to buy here (Act II's buy step, game/jobs2.js: { story: true, ... })
  const items = () => { const x = game.story && game.story.shopExtra ? game.story.shopExtra(shop) : null; return x ? [...items0(), x] : items0(); };
  const tryOn = (o) => { if (!o.story) player.model.setOutfit(o); };
  function render() {
    const wear = isWear(shop), arms = shop === 'arms', list = items(), inv = game.arms, v = prov();
    if (sel >= list.length) sel = 0;
    el.t.textContent = game.inside?.roomType === shop ? game.inside.title : v ? v.title : shop === 'boutique' ? 'VELVET ROPE COUTURE' : wear ? 'ZIGZAG THREADS' : shop === 'vend' ? (BRANDS[vend.brand] || BRANDS.coolwave).name : SHOP_NAME[shop] || 'PELICAN PANTRY 24';
    el.l.textContent = '';
    list.forEach((o, i) => {
      const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'), pr = document.createElement('i');
      b.textContent = o.name; s.textContent = o.note;
      pr.textContent = o.story ? '$' + o.price : v ? (o.tag ?? (o.price ? '$' + o.price : '')) : wear ? (save.outfit === o.id ? 'WEARING' : owns(o) ? 'OWNED' : '$' + o.price) : arms && inv.owned[o.id] ? `+${o.ammo} AMMO · $${o.refill}` : '$' + o.price;
      if (wear && o.gift && !owns(o)) s.textContent += ' (' + o.gift + ', or buy it)';
      if (arms && !o.story) s.textContent += ` ${statLine(o)}${inv.owned[o.id] ? ` · CARRYING ${inv.ammo[o.id]}` : ''}`;
      if (i === sel) li.className = 'sel';
      // tap / click: the first tap picks, a tap on the picked line buys or wears it
      li.addEventListener('click', () => { if (!shop) return; if (sel === i) buy(); else { sel = i; msg = ''; audio.step(1); if (wear) tryOn(items()[i]); const pv = prov(); if (pv && pv.preview) pv.preview(items()[i]); render(); } });
      li.append(b, pr, s); el.l.appendChild(li);
    });
    // a long list (the salon's styles) keeps the picked line in view
    { const li = el.l.querySelector('.sel'); if (li && li.scrollIntoView && el.box.scrollHeight > el.box.clientHeight + 2) li.scrollIntoView({ block: 'nearest' }); }
    if (v) {
      const bb = el.box.querySelector('[data-k="Enter"]'); if (bb) bb.textContent = v.label;
      el.f.textContent = msg || (game.input.touchMode ? `Tap to choose · tap again or ${v.label} · ${v.mode && v.mode !== 'top' ? 'DONE goes back' : 'DONE to leave'}` : v.foot || `W/S choose · Enter ${v.label.toLowerCase()} · Esc done`); return;
    }
    el.f.textContent = msg || (game.input.touchMode ? (wear ? 'Tap to try on · tap again or WEAR / BUY · DONE to leave' : 'Tap to choose · tap again or BUY · DONE to leave') : wear ? 'W/S choose · Enter wear or buy · Esc done · a new look sheds one star of heat' : arms ? 'W/S choose · Enter buy · Esc done · outside: 1-5 or Q to pick, click / R to fire, G to throw' : 'W/S choose · Enter buy · Esc done');
  }
  for (const b of el.box.querySelectorAll('[data-k]')) b.addEventListener('click', () => { if (shop) api.key({ code: b.dataset.k }); });
  function openShop(kind) {
    shop = kind; game.busy = BUSY.SHOP; const v = prov();
    if (v && v.open) v.open();
    msg = v ? v.greet() : kind === 'vend' ? 'IT HUMS AT YOU EXPECTANTLY' : bark(kind);
    sel = isWear(kind) ? Math.max(0, items().findIndex((o) => o.id === save.outfit)) : 0;
    el.box.hidden = false; render();
    const bb = el.box.querySelector('[data-k="Enter"]'); if (bb) bb.textContent = v ? v.label : isWear(kind) ? 'WEAR / BUY' : 'BUY';
    audio.blip(true);
  }
  function closeShop() {
    const v = prov(); if (v && v.close) v.close();
    shop = null; shopUse = null; game.busy = null; el.box.hidden = true;
    player.model.setOutfit(worn());
  }
  // The try-on view: Skye on the fitting platform is framed in the part of the screen the menu leaves free
  // (to the right of it on a landscape screen, above it when it sits at the bottom of a portrait one). The
  // camera keeps its three-quarter angle, backs off far enough for her to fit that area, then turns so she
  // lands in its middle.
  const FIT_DIR = new THREE.Vector3(1.5, 0.45, 2.9).normalize();
  // o: what to fit (default: all of her, 1.9 m on the platform); the salon fits her head and shoulders
  function frameFitting(x, y, z, o = {}) {
    const W = innerWidth, H = innerHeight, rc = el.box.getBoundingClientRect();
    const bottom = !el.box.hidden && rc.top > H * 0.3 && rc.width > W * 0.6;      // the menu across the bottom
    const fx0 = bottom ? 0 : el.box.hidden ? 0 : Math.min(W * 0.7, rc.right), fy1 = bottom ? rc.top : H;
    const cx = (fx0 + W) / 2, cy = fy1 / 2, fw = W - fx0, fh = fy1;
    const fov = 42, tv = Math.tan(fov * Math.PI / 360), th = tv * camera.aspect;
    // she is about 1.9 m tall standing on the platform (and 0.9 m wide as she turns): fit 78 % of the free area
    const dist = Math.max(o.min ?? 2.6, (o.h ?? 2.1) / (2 * tv * 0.78 * fh / H), (o.w ?? 1.1) / (2 * th * 0.78 * fw / W));
    const sy = y + (o.cy ?? 0.9);
    camera.position.set(x + FIT_DIR.x * dist, sy + FIT_DIR.y * dist, z + FIT_DIR.z * dist);
    camera.lookAt(x, sy, z);
    const nx = cx / W * 2 - 1, ny = 1 - cy / H * 2;
    camera.rotateY(Math.atan(nx * th)); camera.rotateX(-Math.atan(ny * tv));
  }
  function buy() {
    const v = prov();
    { const o = items()[sel]; if (o && o.story) { if (game.money < o.price) { msg = `NOT ENOUGH CASH: ${o.name} IS $${o.price}`; audio.blip(false); return render(); } game.money -= o.price; audio.cash(); audio.pickup(); closeShop(); game.story.bought(o); return; } }
    if (v) { const m = v.pick(items()[sel], sel); if (!shop) return; msg = m || ''; if (v.takeSel) { const k = v.takeSel(); if (k !== null && k !== undefined) sel = k; } return render(); }
    if (isWear(shop)) {
      const o = items()[sel];
      if (save.outfit === o.id) { msg = 'YOU ARE WEARING IT'; return render(); }
      if (!owns(o)) {
        if (game.money < o.price) { msg = `NOT ENOUGH CASH: ${o.name} IS $${o.price}`; audio.blip(false); return render(); }
        game.money -= o.price; save.owned.push(o.id);
      }
      save.outfit = o.id; player.model.setOutfit(o); audio.pickup();
      msg = 'LOOKING SHARP: ' + o.name;
      if (game.wanted > 0 && timeU.value > heatCd) { game.wanted--; heatCd = timeU.value + 45; msg += ' · COAST PATROL IS LOOKING FOR THE OLD JACKET: -1 HEAT'; }
      game.persist();
    } else if (shop === 'arms') {
      const [ok, m] = game.combat.buy(items()[sel]);
      msg = m;
      if (ok) { audio.cash(); audio.pickup(); } else audio.blip(false);
    } else {
      const o = items()[sel];
      if (game.money < o.price) { msg = 'NOT ENOUGH CASH'; audio.blip(false); return render(); }
      game.money -= o.price;
      if (shop === 'vend') { game.loose.drop(vend); audio.cash(); } else audio.pickup();
      // eat or drink it (game/eat.js): health up to 100, or REFRESHED at full health
      msg = game.eat.consume(o);
    }
    render();
  }

  const api = {
    fpOn: false,        // first person indoors this frame (app/loop.js hides the body)
    get ly() { return ly; },
    setLy(v) { ly = v; player.floor = OY + v; },
    // automated checks: take one small step to (lx, lz) with the same rules as walking (stairs, levels)
    stepTo(lx, lz) {
      const r = game.inside && game.inside.room; if (!r) return null;
      if (r.floorAt) { const f = r.floorAt(lx, lz, ly); if (f - ly > 0.45) return { blocked: true, ly }; ly = f; player.floor = OY + ly; }
      player.pos.set(r.ox + lx, OY + ly, r.oz + lz); return { ly };
    },
    roamCam, frameFitting,
    // A delivery can finish on the same frame that the player walks into the shop ring.
    disarmCounters() {
      const p = game.focus();
      for (const q of outdoor) if (Math.hypot(p.x - q.x, p.z - q.z) <= 3) q.armed = false;
    },
    list, enter, talk, putOutside, bark, byKey, openShop, closeShop, render, outside, faceYaw,
    lifeHint() {
      if (game.wanted || game.story.active) return null;
      const q = lifeDoors.find(p => Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 6);
      if (!q) return null;
      const line = lifeDoorLine(game, q);
      return ['Door', `${line.name} · ${line.hint}`];
    },
    useTidewellCounter(q) {
      const ev = !game.vehicle && game.story.onEnter(q.key);
      if (ev) game.story.J.talkHere(ev.lines, ev.done);
      else openShop(q.key);
    },
    // a place's room (built on first use), and stepping straight into it at room (x, z) (the Spire's lift)
    roomOf: (p) => room(p),
    enterRoom(key, x, z) { const p = byKey(key); setInside(p, x, z); return p.room; },
    get shopUse() { return shopUse; },
    // F at a street vending machine
    openVend(m) { vend = m; game.act.reset(); player.vel.set(0, 0, 0); player.speed = 0; player.yaw = m.yaw + PI; openShop('vend'); },
    get shop() { return shop; },
    // debug / retry helpers
    warp(key) { const p = byKey(key); if (game.inside) putOutside(...outside(game.inside), faceYaw(game.inside)); p.armed = true; player.pos.set(p.x, p.y || 0, p.z); },
    warpInside(key) { const p = byKey(key), r = room(p), m = r.me || r.spawn || [0, r.hz - 2.6]; setInside(p, m[0], m[1]); },
    // walk out of the current room at once (automated checks)
    exit() { const p = game.inside; if (p) putOutside(...outside(p), faceYaw(p)); },
    key(e) {
      const n = items().length;
      if (e.code === 'Escape' || e.code === 'Backspace' || e.code === 'KeyQ') {
        // a menu with sub-lists (the salon) steps back to its top list first
        const v = prov();
        if (v && v.back && v.back()) { const k = v.takeSel ? v.takeSel() : 0; sel = k ?? 0; msg = ''; audio.step(1); return render(); }
        return closeShop();
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') sel = (sel + n - 1) % n;
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') sel = (sel + 1) % n;
      else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'KeyE' || e.code === 'Space') return buy();
      else return;
      msg = ''; audio.step(1);
      if (isWear(shop)) tryOn(items()[sel]);
      { const v = prov(); if (v && v.preview) v.preview(items()[sel]); }
      render();
    },
    // pick a menu line directly (automated checks): select line i and press it
    choose(i) { if (!shop) return null; sel = i; const v = prov(); if (v && v.preview) v.preview(items()[i]); buy(); return msg; },
    get msg() { return msg; },
    // E while inside
    use() {
      const p = game.inside, r = p && p.room;
      if (!r || game.busy) return;
      if (game.homes && game.homes.press()) return;          // reeling in a fish, getting out of the shower...
      const u = nearUse(r);
      if (!u) return;
      if (p.key === 'bar') game.story.askDee();
      else if (game.homes && game.homes.use(p, u)) shopUse = u;
      else if (game.venues && game.venues.use(p, u)) shopUse = u;
      else openShop(p.roomType || p.key);
    },
    hint() {
      if (shop) return [['W S', 'choose'], ['Enter', prov()?.label.toLowerCase() || (isWear(shop) ? 'wear / buy' : 'buy')], ['Esc', 'done']];
      const p = game.inside, r = p.room;
      const hh = game.homes && game.homes.hint();
      if (hh) return hh;
      const ah = game.act.hint();
      if (ah) return ah;
      const u = nearUse(r), f = game.act.fHint();
      return [...(u ? [['E', typeof u.hint === 'function' ? u.hint() : u.hint || USE_HINT[p.roomType || p.key]]] : []), ...(f ? [f] : []), ['WASD', 'move'], ['Shift', 'hurry'], ['Door', 'walk into the white ring to leave']];
    },
    update(dt, ctl) {
      const p = game.inside;
      api.fpOn = false;
      for (const q of outdoor) {
        const d = Math.hypot(player.pos.x - q.x, player.pos.z - q.z);
        const active = !p && d < 50 && (q.key !== 'carmen' || game.story.J.done('cliffside_rush'));
        // Keep the destination clear through a delivery and its closing conversation.
        q.mark.visible = active && !game.busy && !game.story.active;
        if (d > 3) q.armed = true;
        if (!active || d >= 1.7 || game.vehicle || Math.abs(player.pos.y - q.y) > 1.5) continue;
        if (q.armed && q.mark.visible) visitCounter(q);
        q.armed = false;
      }
      if (!p) { fpWas = false; orbit.reset();
        // door rings on the street
        const show = game.busy !== BUSY.CUT && game.busy !== BUSY.DOOR;
        for (const q of list) {
          const d = Math.hypot(player.pos.x - q.x, player.pos.z - q.z);
          if (q.lifeDoor) {
            const open = lifeDoorOpen(q.key, env.tod);
            updateLifeSign(q, open);
            q.mark.visible = show && open && d < 45 && !game.wanted && !game.story.active;
            if (d > 3) q.armed = true;
            if (q.mark.visible && q.armed && !game.busy && !game.vehicle && d < 1.35 && player.pos.y < 1.5) {
              q.armed = false;
              enter(q, null);
              break;
            }
            continue;
          }
          const shut = q.home && !(game.homes && game.homes.owned(q.key)) && !(game.story.opens && game.story.opens(q.key));
          // The pillar shader fades to zero at 170 m. Allow for its rim and
          // the camera step after this tick. Door use still follows the player.
          q.mark.visible = show && !shut && camera.position.distanceToSquared(q.mark.position) < 200 ** 2;
          if (!q.armed) { if (d > 3) q.armed = true; continue; }
          if (shut) { if (show && !game.busy && !game.vehicle && d < 1.7 && player.pos.y < 2) { q.armed = false; game.homes.forSale(q); } continue; }
          if (show && !game.busy && !game.vehicle && d < 1.7 && player.pos.y < 2) { enter(q, game.story.onEnter(q.key) || firstVisit(q.key)); break; }
        }
        return;
      }
      for (const q of list) q.mark.visible = false;
      const r = p.room;
      if (game.busy === BUSY.CUT) { exitMark.visible = useMark.visible = false; orbit.reset(); return; }
      r.idle(timeU.value, dt, reducedMotion);
      const lock = game.story.lockInside();
      exitMark.visible = !lock; useMark.visible = usesOf(r).length > 0 && !shop && !lock && game.busy !== BUSY.ARCADE;
      if (useMark.visible) {
        // the yellow ring sits on the nearest use spot
        let best = null, bd = 1e9;
        for (const u of usesOf(r)) { const d = Math.hypot(player.pos.x - r.ox - u.x, player.pos.z - r.oz - u.z) + (onLevel(u) ? 0 : 50); if (d < bd) { bd = d; best = u; } }
        useMark.position.set(r.ox + best.x, OY + (best.fy || 0), r.oz + best.z);
      }
      if (game.busy === BUSY.ARCADE && game.venues) { orbit.reset(); game.venues.arcadeUpdate(dt); return; }
      if (shop) {
        orbit.reset();
        const u = shopUse || r.use;
        const pv = prov();
        if (pv && pv.fit) {
          // the wardrobe at home: the same try-on framing, standing on the floor in front of it
          player.pos.set(r.ox + u.x, OY + ly, r.oz + u.z); player.yaw += angleDelta(player.yaw, (u.face ?? 0.25) + (reducedMotion ? 0 : Math.sin(timeU.value * 0.9) * 0.5)) * (1 - Math.exp(-5 * dt));
          frameFitting(r.ox + u.x, OY + ly, r.oz + u.z);
        } else if (isWear(shop)) {
          player.pos.set(r.ox + u.x, OY + 0.22, r.oz + u.z - 0.4); player.yaw += angleDelta(player.yaw, 0.25 + (reducedMotion ? 0 : Math.sin(timeU.value * 0.9) * 0.5)) * (1 - Math.exp(-5 * dt));
          frameFitting(r.ox + u.x, OY + 0.22, r.oz + u.z - 0.4);
        } else if (shop === 'salon') {
          // Dolly's chair: she turns slowly so the back of the cut shows too (ponytails, buns, braids)
          player.pos.set(r.ox + u.x, OY, r.oz + u.z - 0.3); player.yaw += angleDelta(player.yaw, 0.35 + (reducedMotion ? 0 : Math.sin(timeU.value * 0.7) * 1.1)) * (1 - Math.exp(-4 * dt));
          frameFitting(r.ox + u.x, OY, r.oz + u.z - 0.3, { h: 1.3, w: 0.95, cy: 1.7, min: 1.7 });
        } else {
          const g = u.look ? { x: u.look[0], z: u.look[1] } : r.npc[u.clerk || r.clerk || 'GUS'], cs = u.cam || [-1.3, 2, 2.1];
          player.pos.set(r.ox + u.x, OY + ly, r.oz + u.z); player.yaw += angleDelta(player.yaw, Math.atan2(g.x - u.x, g.z - u.z)) * (1 - Math.exp(-8 * dt));
          camera.position.set(r.ox + u.x + cs[0], OY + ly + cs[1], r.oz + u.z + cs[2]); camera.lookAt(r.ox + g.x - (u.look ? 0 : 0.6), OY + ly + (u.lookY || 1.3), r.oz + g.z);
        }
        cut.setFov(42);
        player.speed = 0; player.animate(dt, 0, null);
        return;
      }
      if (!game.busy && game.homes && game.homes.drive(dt, ctl, r)) { orbit.reset(); return; }
      // sitting on a stool / sofa, or dancing (the dance owns the camera)
      if (!game.busy && game.act.mode) {
        game.act.update(dt, ctl, game.input);
        if (game.act.dancing) { orbit.reset(); return; }
        if (game.act.mode) {
          const sc = game.act.seat && game.act.seat.ref && game.act.seat.ref.cam;
          orbit.reset();
          if (sc && game.homes) { game.homes.seatCam(r, sc, dt); return; }
          cut.setFov(60); roamCam(r, player.pos.x - r.ox, player.pos.z - r.oz); return;
        }
      }
      // walking around indoors in THIRD PERSON: the orbit camera (game/roomcam.js): drag / swipe turns it round Skye,
      // it pulls in when a wall, a ceiling, the mezzanine or big furniture is in the way, and W walks the way it looks
      // (like the street). In FIRST PERSON (V) the camera is Skye's eyes instead: mouse / swipe looks round, W walks
      // where you look, the body is hidden (app/loop.js)
      const fp = cam.first && !game.busy && !lock;
      if (fp && !fpWas) { cam.yaw = player.yaw; cam.pitch = 0.2; }
      fpWas = fp; api.fpOn = fp;
      if (fp) orbit.reset(); else orbit.begin(r);
      if (fp) { const inp = game.input; if (inp.dragDX || inp.dragDY) { cam.yaw -= inp.dragDX * 0.0055; cam.pitch = clamp(cam.pitch + inp.dragDY * 0.004, -0.7, 1.1); } }
      if (!game.busy) {
        let dx = ctl.strafe, dz = -ctl.move;
        { const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw); dx = fx * ctl.move - fz * ctl.strafe; dz = fz * ctl.move + fx * ctl.strafe; }
        const len = Math.hypot(dx, dz), top = (ctl.sprint ? 7 : 4.6) * (player.boost || 1) * (r.swimming ? 0.45 : 1);
        if (len > 0) { const k = top * Math.min(1, len) / len; dx *= k; dz *= k; }
        player.vel.x = damp(player.vel.x, dx, len > 0 ? 7 : 4, dt); player.vel.z = damp(player.vel.z, dz, len > 0 ? 7 : 4, dt);
        const px = player.pos.x - r.ox, pz = player.pos.z - r.oz;
        local.x = px + player.vel.x * dt; local.z = pz + player.vel.z * dt;
        for (const b of r.blocks) if (blockOn(b, ly)) pushOut(local, 0.42, b);
        if (r.pushPeople) r.pushPeople(local, 0.3);
        { const B = bnd(r); local.x = clamp(local.x, B.x0 + 0.5, B.x1 - 0.5); local.z = clamp(local.z, B.z0 + 0.5, B.z1 - 0.5); }
        if (r.floorAt) {
          // stairs and levels: step up at most 0.45 m (more is a wall), drop down by falling
          let f = r.floorAt(local.x, local.z, ly);
          if (f - ly > 0.45) { local.x = px; local.z = pz; f = r.floorAt(px, pz, ly); player.vel.x *= 0.3; player.vel.z *= 0.3; }
          ly = f >= ly ? f : Math.max(f, ly - dt * 7);
          player.floor = OY + ly;
        }
        player.pos.set(r.ox + local.x, OY + ly, r.oz + local.z);
        player.speed = Math.hypot(player.vel.x, player.vel.z);
        let turn = 0;
        if (fp) { turn = angleDelta(player.yaw, cam.yaw); player.yaw = cam.yaw; }
        else if (player.speed > 0.5) { turn = angleDelta(player.yaw, Math.atan2(player.vel.x, player.vel.z)); player.yaw += turn * (1 - Math.exp(-10 * dt)); }
        player.onGround = true;
        player.animate(dt, turn, audio);
        { const [ex, ez] = exitAt(r); if (!lock && ly < 0.5 && Math.hypot(local.x - ex, local.z - ez) < 0.9) { leave(); return; } }
        if (game.homes) game.homes.afterWalk(dt, ctl, r, ly);
      } else { player.speed = 0; player.animate(dt, 0, null); }
      if (fp) { firstPersonCam(r); return; }
      cut.setFov(60);
      orbit.update(dt, r, game.input, bnd(r), ceilAt, ly);
    },
    orbit,
    blips(out) {
      if (game.inside) return;
      for (const q of list) {
        if (q.home) { if (game.homes && game.homes.owned(q.key)) out.push({ x: q.x, z: q.z, color: q.color, near: false, house: true }); continue; }
        out.push({ x: q.x, z: q.z, color: q.color, near: true, sq: true });
      }
    },
  };
  return api;
}
