// Sawgrass Key National Park, the game side (world/park.js is the data, world/parkWorld.js the build, actors/
// parkfauna.js the wildlife):
//   - Ranger Sunny at the outpost counter (E): greets you, reacts to new album photos, warns about storms and the
//     night, and shouts through her megaphone when you scare the wildlife (lines: game/parkLines.js)
//   - the firewatch tower: E at its foot climbs to the catwalk (the view reaches further up there), E at the hatch
//     climbs down, E at the coin telescope ($1) looks through it: drag or WASD to look, wheel / W S / + - to zoom,
//     Space snaps a photo through it, E or Esc steps back
//   - the camera (B, anywhere on foot): a viewfinder over a zoomable first-person view; Space / click snaps. It
//     recognises the album's pages (game/parkAlbum.js: subject + action + where + when), keeps a small snapshot of
//     the moment, pays the page's reward and saves it
//   - the album (L): every page, with a silhouette until you have it, its hint, its note and its reward, your badges
//     and the photo filters you have earned (F cycles them)
//   - the airboat slalom: drive any boat through the rings in order, from the white start ring to the white finish;
//     the time is shown and the best one saved
//   - the park's own music (audio/themes.js 'park') and its marsh ambience (audio/audio.js) while you are there
// Saved in the profile's `park` (game/saves.js, schema 7); the album's snapshots in their own small slot.
import * as THREE from 'three';
import { clamp, damp, angleDelta, PI, timeU, VIEW, reducedMotion, segBlocked } from '../core/util.js';
import { quality } from '../core/quality.js';
import { BUSY } from './playerState.js';
import { OUTFITS } from './story.js';
import { makeCastNPC, addLook } from './interiors.js';
import { CAST_ROW, hairPieces } from '../actors/blocky.js';
import { SUNNY_LINES, SUNNY_LOOK } from './parkLines.js';
import { ALBUM as SAWGRASS_ALBUM, ALBUM_COMPLETE_REWARD } from './parkAlbum.js';
import { PALISADE_CHAPTER, PHOTO_SPOTS, palisadeVistas } from './palisadeAlbum.js';
import { TIDEWELL_CHAPTER, TIDEWELL_PHOTO_SPOTS, TIDEWELL_VISTAS, tidewellVistas } from './tidewellAlbum.js';
import { inPalisade } from '../world/palisade.js';
import { onTidewell, TIDEWELL_REGION } from '../world/tidewell.js';
import { parkDefaults } from './saves.js';
import { localText } from '../i18n/i18n.js';
import { OUTPOST, SUNNY_AT, TOWER, SLALOM, inPark, onBridge, PARK_ZONES, inIdleZone, RELIC, parkBed } from '../world/park.js';

const SAWGRASS = { pages: SAWGRASS_ALBUM, reward: ALBUM_COMPLETE_REWARD };
// The public quay puts the lift in view from ground level. Keep the TW7 page's
// ID, place tag and target so saved photos and page callbacks retain their meaning.
export const tidewellCameraPins = TIDEWELL_PHOTO_SPOTS.map(pin => pin.id === 'gallery'
  ? { id: pin.id, name: 'West Wall', x: -581, y: 0, z: 403,
    hint: 'From West Wall, face north-west toward the Lagoon lift.' }
  : pin);
const CHAPTERS = {
  Palisade: { ...PALISADE_CHAPTER, name: 'Palisade Heights', spots: PHOTO_SPOTS, complete: 'PALISADE CHAPTER COMPLETE' },
  Tidewell: { ...TIDEWELL_CHAPTER, name: TIDEWELL_REGION.name, spots: tidewellCameraPins, complete: 'TIDEWELL CHAPTER COMPLETE' },
};
const liftPin = tidewellCameraPins.find(pin => pin.id === 'gallery');
const liftView = { ...TIDEWELL_VISTAS.find(v => v.spot === liftPin.id), chapter: 'Tidewell', where: liftPin.id, tags: ['view'] };
const chapterPages = Object.values(CHAPTERS).flatMap(chapter => chapter.pages);
const ALBUM = [...SAWGRASS.pages, ...chapterPages];
const spotFor = e => CHAPTERS[e.chapter]?.spots.find(pin => pin.id === e.where);
const placeFor = e => spotFor(e)?.name || PARK_ZONES[e.where] || e.where || 'anywhere';
const actionLabel = action => action === 'lift' ? 'TAKEOFF' : (action || 'any').toUpperCase();
const $ = (id) => document.getElementById(id);
const WL = -0.6;
export const ALBUM_KEY = 'neon-coast-album';
// what the wildlife can be seen doing (actors/parkfauna.js); an entry asking for anything else stays a silhouette
export const KNOWN = {
  gator: ['idle', 'basking', 'sliding', 'swim'], spoonbill: ['idle', 'feeding', 'takeoff', 'flying', 'group'], heron: ['idle', 'feeding', 'takeoff', 'flying'],
  pelican: ['flying', 'dive', 'swim', 'idle', 'feeding', 'takeoff'], manatee: ['swim', 'roll', 'idle'], panther: ['silhouette', 'idle'], raccoon: ['idle', 'feeding'],
  // phase 2
  dolphin: ['swim', 'idle', 'leaping'], turtle: ['swim', 'idle'], crab: ['idle', 'group'], ibis: ['feeding', 'idle', 'takeoff', 'flying'], fish: ['leaping', 'swim', 'group'],
};
for (const { subject, action } of chapterPages) {
  const actions = KNOWN[subject] ??= [];
  if (!actions.includes(action)) actions.push(action);
}
// pages that want something more than subject + action + where + when (the animal must carry this tag too): the gator
// with a heron standing on it, the raccoon in Sunny's hat. When one of these can be had it wins over the plain page.
export const NEEDS = { gator_heron_ride: 'rider', raccoon_hat: 'hat' };
const PHOTO_ORDER = [...ALBUM].sort((a, b) => Number(!!NEEDS[b.id]) - Number(!!NEEDS[a.id]));
const FILTERS = {
  vhs: { label: 'VHS', css: 'saturate(1.5) contrast(1.15) hue-rotate(-8deg)' },
  sepia: { label: 'SEPIA', css: 'sepia(0.85) contrast(1.05)' },
  neon: { label: 'NEON', css: 'saturate(2) hue-rotate(35deg) contrast(1.2) brightness(1.08)' },
  mono: { label: 'MONO', css: 'grayscale(1) contrast(1.2)' },
  instant: { label: 'INSTANT', css: 'sepia(0.25) saturate(1.25) contrast(0.92) brightness(1.08)' },
};
const filterCss = (id) => FILTERS[id]?.css || (id ? 'saturate(1.3)' : 'none');
const filterLabel = (id) => FILTERS[id]?.label || id.toUpperCase();
const pick = (list) => (Array.isArray(list) && list.length ? list[Math.floor(Math.random() * list.length)] : null);

// Ranger Sunny's look (SUNNY_LOOK in parkLines.js describes her; this is the build): khaki shirt and shorts, a ranger
// campaign hat with a green band, oversized gold aviators, a honey feathered bob, a white-and-coral megaphone (per SUNNY_LOOK)
const SKIN = '#d9a47c', KHAKI = '#c9b37c', KHAKI2 = '#a8915c', HAT = '#a8955e', GOLD = '#e8c040', HR = '#e5a95e';
const SUNNY = {
  skin: SKIN, top: KHAKI, topPat: 'weave', legs: KHAKI2, legPat: 'weave', shin: SKIN, cuff: KHAKI, shoe: '#5a3a22', sole: '#2a1a10', belt: '#3a2a18', shoulder: KHAKI,
  wear(K, P) {
    P.body.push(K.B(0.05, 0.02, 0.27, 0.215, 1.5, 0, KHAKI2), K.B(0.05, 0.02, 0.27, -0.215, 1.5, 0, KHAKI2),
      K.B(0.1, 0.11, 0.012, 0.1, 1.36, 0.138, KHAKI2, 'seam'), K.B(0.1, 0.11, 0.012, -0.1, 1.36, 0.138, KHAKI2, 'seam'),
      K.decal(0.06, 0.07, -0.1, 1.37, 0.146, GOLD, 'badge'), K.B(0.16, 0.06, 0.02, 0, 1.49, 0.13, '#2a6f63'), K.B(0.03, 0.42, 0.012, 0, 1.24, 0.139, '#f1ece1'));
    P.head.push(
      // the hat: a wide flat brim, a pinched crown, a band
      K.B(0.52, 0.025, 0.5, 0, 0.345, 0, HAT, 'weave'), K.B(0.3, 0.12, 0.29, 0, 0.42, 0, HAT, 'weave'), K.B(0.305, 0.035, 0.295, 0, 0.375, 0, '#2f6b3a'),
      K.B(0.06, 0.04, 0.3, 0, 0.495, 0, HAT), K.B(0.3, 0.04, 0.06, 0, 0.49, 0, HAT),
      // a feathered bob under the hat
      ...hairPieces(K, { w: 0.3, h: 0.31, d: 0.28, y: 0.17 }, HR, { slots: ['cap', 'bobBack', 'hairL', 'hairR'] }),
      K.B(0.33, 0.06, 0.05, 0, 0.1, -0.15, HR, 'weave'), K.B(0.05, 0.07, 0.2, 0.165, 0.11, -0.02, HR), K.B(0.05, 0.07, 0.2, -0.165, 0.11, -0.02, HR),
      // oversized aviators: two big dark lenses on a gold bar
      K.B(0.125, 0.1, 0.02, 0.07, 0.205, 0.152, '#1a2028'), K.B(0.125, 0.1, 0.02, -0.07, 0.205, 0.152, '#1a2028'),
      K.B(0.3, 0.018, 0.024, 0, 0.258, 0.153, GOLD), K.B(0.025, 0.02, 0.024, 0, 0.22, 0.156, GOLD), K.B(0.04, 0.02, 0.025, 0.06, 0.225, 0.165, '#8fd8ff'));
    // a park patch on each sleeve; a megaphone in the right hand (bell forward), white with a red band
    P.arms((sx) => [K.B(0.136, 0.07, 0.146, 0, -0.08, 0, '#2a6f63')]);
    P.armR.push(K.C(0.045, 0.12, 0.26, 10, 0, -0.56, 0.16, '#f4f1ea', { rx: PI / 2 }), K.C(0.122, 0.122, 0.04, 10, 0, -0.56, 0.29, '#ff7a6a', { rx: PI / 2 }), K.B(0.04, 0.1, 0.04, 0, -0.6, 0.06, '#3a3a3a'));
  },
};

export function createPark(game, scene, parkWorld, fauna) {
  parkWorld.game = game;
  const { player, hud, audio, env, camera, input, save } = game;
  if (!save.park || typeof save.park !== 'object') save.park = parkDefaults();
  let PK = save.park;
  // (NEW GAME and REWIND replace the profile, and the loaded save arrives after this runs: always read the live one)
  const sync = () => { if (!save.park || typeof save.park !== 'object') save.park = parkDefaults(); PK = save.park; };
  const S = { inPark: false, music: 0, marsh: 0, scope: null, sayT: 0, scareT: 0, talkT: 0, onTower: false, lastNear: 0, slalom: null, gateFlash: 0 };
  const stats = { talks: 0, climbs: 0, scopes: 0, photos: 0, pages: 0, slaloms: 0, megaphone: 0, coins: 0 };

  // ---------------------------------------------------------------- Ranger Sunny
  CAST_ROW.SUNNY = CAST_ROW.JUNE;          // (her face row: the shades cover the eyes, the mouth still talks)
  addLook('SUNNY', SUNNY);
  const sunny = makeCastNPC('SUNNY');
  const sc = Math.cos(OUTPOST.yaw), ss = Math.sin(OUTPOST.yaw);
  const SX = OUTPOST.x + SUNNY_AT.lx * sc + SUNNY_AT.lz * ss, SZ = OUTPOST.z - SUNNY_AT.lx * ss + SUNNY_AT.lz * sc;
  sunny.g.position.set(SX, OUTPOST.floor, SZ); sunny.g.rotation.y = OUTPOST.yaw;
  parkWorld.group.add(sunny.g);
  // where you stand to talk to her: in front of the counter
  const CX = OUTPOST.x + SUNNY_AT.lx * sc + (SUNNY_AT.counter.lz + 1.1) * ss, CZ = OUTPOST.z - SUNNY_AT.lx * ss + (SUNNY_AT.counter.lz + 1.1) * sc;
  const bubble = document.createElement('div'); bubble.id = 'psay'; bubble.setAttribute('aria-live', 'polite'); document.body.appendChild(bubble);
  function say(line, megaphone = false, k = 1) {
    if (!line) return;
    bubble.textContent = '';
    const b = document.createElement('b'); b.textContent = megaphone ? 'RANGER SUNNY · MEGAPHONE' : 'RANGER SUNNY';
    const t = document.createElement('span'); t.textContent = line;
    bubble.append(b, t); bubble.classList.add('on'); bubble.classList.toggle('mega', megaphone);
    S.sayT = (3.2 + line.length * 0.045) * k; S.talkT = Math.min(S.sayT, 3.5); S.sayUntil = performance.now() + S.sayT * 1000;
    S.lastLine = line;
    if (megaphone) { audio.horn(0.35); stats.megaphone++; }
    else if (audio.blip) audio.blip(true);
  }
  const nearSunny = () => !game.vehicle && Math.abs(player.pos.y - OUTPOST.floor) < 0.6 && Math.hypot(player.pos.x - CX, player.pos.z - CZ) < 1.9;
  const progress = (pages = ALBUM) => pages.reduce((n, e) => n + Number(!!PK.album[e.id]), 0);
  function talk() {
    stats.talks++;
    const n = progress(SAWGRASS.pages), total = SAWGRASS.pages.length;
    let line = null;
    if (total && n >= total && !PK.done) { PK.done = 1; line = pick(SUNNY_LINES.albumDone); game.persist(); }
    else if (n > (PK.shown || 0)) { PK.shown = n; line = pick(SUNNY_LINES.photoGood); game.persist(); }
    else if (env.weather === 'storm' || (env.w && env.w.rain > 0.5)) line = pick(SUNNY_LINES.storm);
    else if (env.tod > 19.8 || env.tod < 5.5) line = pick(SUNNY_LINES.night);
    line = line || pick(SUNNY_LINES.greet) || 'Welcome to Sawgrass Key!';
    say(line);
    setTimeout(() => { if (S.sayT <= 0.1) return; hud.toast('WILDLIFE ALBUM · ' + n + ' / ' + total, 'B RAISES THE CAMERA · L OPENS THE ALBUM'); }, 2200);
    return true;
  }
  // scaring the wildlife: Sunny on the megaphone (at most once every 25 s), only when it was you, fast or loud
  // (her line names the animal where one of her `scared` lines does: the gators, the spoonbills, the manatees...;
  // otherwise one that names none)
  const WORD = { gator: /GATOR/i, spoonbill: /SPOONBILL/i, manatee: /MANATEE/i, heron: /HERON/i, pelican: /PELICAN/i, ibis: /IBIS/i, crab: /CRAB/i, raccoon: /RACCOON/i, panther: /PANTHER/i, dolphin: /DOLPHIN/i, turtle: /TURTLE/i };
  const ANY = /GATOR|SPOONBILL|MANATEE|HERON|PELICAN|IBIS|CRAB|RACCOON|PANTHER|DOLPHIN|TURTLE/i;
  function scaredLine(why) {
    const L = Array.isArray(SUNNY_LINES.scared) ? SUNNY_LINES.scared : [];
    const own = WORD[why] ? L.filter((l) => WORD[why].test(l)) : [];
    return pick(own.length ? own : L.filter((l) => !ANY.test(l))) || pick(L) || 'Slow down near the wildlife!';
  }
  fauna.onScare = (a, why, T) => {
    if (!S.inPark || S.scareT > 0) return;
    if (!(T.air || T.v > 7 || (!T.foot && T.v > 3))) return;
    S.scareT = 25;
    S.lastScare = why;
    // (in the tunnels or the spring, in a boat: the idle-speed line)
    if (S.zone && game.vehicle) { S.idleT = 20; stats.idleWarnings = (stats.idleWarnings || 0) + 1; say(idleLine(), true); return; }
    say(scaredLine(why), true);
  };
  // the idle-speed zone: the mangrove tunnels and Crystal Springs (manatees!): too fast in a boat and Sunny is on the
  // megaphone (her manatee line, or the idle-speed one)
  const idleLine = () => pick((SUNNY_LINES.scared || []).filter((l) => /MANATEE|IDLE/i.test(l))) || 'IDLE SPEED IN THE TUNNELS!';
  function idleZone(dt) {
    const v = game.vehicle;
    const z = v && v.boat ? inIdleZone(v.x, v.z) : null;
    if (z && !S.zone) hud.toast(z === 'spring' ? 'CRYSTAL SPRINGS · IDLE SPEED' : 'MANGROVE TUNNEL · IDLE SPEED ZONE', 'MANATEES ABOUT · NO WAKE');
    S.zone = z;
    if (!z) { S.zoneFast = 0; return; }
    const sp = Math.hypot(v.vx || 0, v.vz || 0);
    S.zoneFast = sp > 6.5 ? (S.zoneFast || 0) + dt : 0;
    S.idleT = (S.idleT || 0) - dt;
    if (S.zoneFast > 0.8 && S.idleT <= 0 && !(S.sayT > 0 && bubble.classList.contains('mega') && /MANATEE|IDLE/i.test(S.lastLine || ''))) {
      S.idleT = 20; S.scareT = Math.max(S.scareT, 12); stats.idleWarnings = (stats.idleWarnings || 0) + 1;
      say(idleLine(), true);
    }
  }

  // ---------------------------------------------------------------- the firewatch tower and its telescope
  const T = TOWER, foot = { x: T.x, z: T.z - 4.1 }, hatch = { x: T.x + T.hatch.lx, z: T.z + T.hatch.lz }, scope = { x: T.x + T.scope.lx, z: T.z + T.scope.lz };
  const onCatwalk = () => !game.vehicle && player.pos.y > T.deck - 1 && Math.abs(player.pos.x - T.x) < 3 && Math.abs(player.pos.z - T.z) < 3;
  const nearFoot = () => !game.vehicle && player.pos.y < 1 && Math.abs(player.pos.x - T.x) < 4.6 && Math.abs(player.pos.z - T.z) < 4.6;
  const nearScope = () => onCatwalk() && Math.hypot(player.pos.x - scope.x, player.pos.z - scope.z) < 1.3;
  const nearHatch = () => onCatwalk() && Math.hypot(player.pos.x - hatch.x, player.pos.z - hatch.z) < 1.4;
  function fadeTo(fn, msg) {
    game.busy = BUSY.DOOR; game.cut.fade(true);
    setTimeout(() => { fn(); game.busy = null; setTimeout(() => game.cut.fade(false), 80); if (msg) hud.toast(...msg); }, reducedMotion ? 200 : 480);
  }
  function climbUp() {
    stats.climbs++;
    fadeTo(() => { player.pos.set(hatch.x, T.deck, hatch.z - 0.1); player.vel.set(0, 0, 0); player.vy = 0; player.onGround = true; player.floor = T.deck; player.fallFrom = T.deck; player.yaw = 0; game.cam.yaw = 0; game.cam.snap && game.cam.snap(player.pos); },
      ['FIREWATCH TOWER · 17 M UP', 'THE COIN TELESCOPE IS ON THE FAR CORNER · E AT THE HATCH CLIMBS DOWN']);
  }
  function climbDown() { fadeTo(() => { player.pos.set(foot.x, 0, foot.z); player.vel.set(0, 0, 0); player.vy = 0; player.onGround = true; player.floor = 0; player.fallFrom = 0; player.yaw = PI; game.cam.snap && game.cam.snap(player.pos); }, ['BACK ON THE GROUND', '']); }
  // keep the courier on the catwalk: round the cabin, inside the rail
  function catwalk() {
    if (!onCatwalk()) return;
    const p = player.pos, lx = p.x - T.x, lz = p.z - T.z, M = 2.25, C = 1.78;
    let x = clamp(lx, -M, M), z = clamp(lz, -M, M);
    if (Math.abs(x) < C && Math.abs(z) < C) { if (Math.abs(x) > Math.abs(z)) x = Math.sign(x || 1) * C; else z = Math.sign(z || 1) * C; }
    p.x = T.x + x; p.z = T.z + z;
  }
  let viewBoost = false;
  function boost(on) {
    if (on === viewBoost) return;
    viewBoost = on;
    VIEW.far = on ? (quality.high ? 2.3 : 1.65) : 1; VIEW.fog = on ? 1.9 : 1;
  }

  // ---------------------------------------------------------------- the camera and the telescope (BUSY.SCOPE)
  const baseFov = camera.fov;
  let vfEl = null;
  function overlay(kind) {
    if (!vfEl) { vfEl = document.createElement('div'); vfEl.id = 'pscope'; vfEl.innerHTML = '<i class="ring"></i><b class="zl"></b><b class="ct"></b>'; document.body.appendChild(vfEl); }
    vfEl.className = kind || '';
    vfEl.style.display = kind ? 'block' : 'none';
    vfEl.style.filter = kind === 'cam' && PK.filter ? filterCss(PK.filter) : '';
  }
  const vf = (on, k, label) => { const J = game.story && game.story.J; if (J) J.viewfinder(on, k, label); };
  function openScope(kind) {
    if (game.busy) return false;
    const coin = kind === 'scope';
    if (coin) { if (game.money < 1) { hud.toast('THE TELESCOPE TAKES A $1 COIN', 'NOT ENOUGH CASH'); return true; } game.money -= 1; stats.coins++; audio.cash(); }
    stats.scopes++;
    const eye = coin ? { x: scope.x, y: T.deck + 1.5, z: scope.z + 0.3 } : { x: player.pos.x, y: player.pos.y + (game.swim.wet ? 0.35 : 1.58), z: player.pos.z };
    // from the helm of a boat: the eye rides along, and the boat holds her course and speed while the camera is up
    const boat = !coin && game.vehicle && game.vehicle.boat ? game.vehicle : null;
    if (boat) { boatEye(boat, eye); if (game.boats) game.boats.S.cruise = Math.max(0, boat.speed || 0); }
    S.scope = { kind, eye, boat, yaw: game.cam.yaw, pitch: coin ? 0.04 : clamp(game.cam.pitch - 0.25, -0.6, 0.6), fov: coin ? 22 : 50, t: 0, hint: '' };
    game.busy = BUSY.SCOPE;
    player.model.root.visible = false;
    if (kind === 'scope') boost(true);
    overlay(kind === 'scope' ? 'tel' : 'cam');
    if (kind === 'cam') vf(true, 0, 'FRAME A SUBJECT IN THE BOX · SPACE TO SNAP');
    hud.toast(kind === 'scope' ? 'COIN TELESCOPE · -$1' : 'CAMERA UP', kind === 'scope' ? 'DRAG TO LOOK · WHEEL OR W/S TO ZOOM · SPACE SNAPS · E BACK' : 'DRAG TO LOOK · WHEEL OR W/S TO ZOOM · SPACE SNAPS · B BACK');
    return true;
  }
  function closeScope() {
    if (!S.scope) return;
    const k = S.scope.kind;
    S.scope = null; game.busy = null;
    camera.fov = baseFov; camera.updateProjectionMatrix();
    player.model.root.visible = true;
    overlay(null); vf(false);
    if (k === 'scope' && !onCatwalk()) boost(false);
  }
  function boatEye(b, eye) { const st = b.spec.seat || [0, 0.8, 0], c = Math.cos(b.yaw), sn = Math.sin(b.yaw); eye.x = b.x + c * st[0] + sn * st[2]; eye.y = b.y + st[1] + 0.75; eye.z = b.z - sn * st[0] + c * st[2]; }
  function camUpdate(dt) {
    const s = S.scope; if (!s) return;
    s.t += dt;
    if (s.boat) { if (game.vehicle !== s.boat) { closeScope(); return; } boatEye(s.boat, s.eye); }
    // look: drag (mouse / touch), arrows; zoom: the wheel, W / S, + / -
    s.yaw -= input.dragDX * 0.0042 * (s.fov / 50); s.pitch = clamp(s.pitch - input.dragDY * 0.0034 * (s.fov / 50), -1.2, 1.2);
    const kx = input.axis(['ArrowRight', 'KeyD'], ['ArrowLeft', 'KeyA']), ky = input.axis(['ArrowDown'], ['ArrowUp']), kz = input.axis(['KeyS', 'Minus', 'NumpadSubtract'], ['KeyW', 'Equal', 'NumpadAdd']);
    s.yaw -= kx * dt * 0.9 * (s.fov / 50); s.pitch = clamp(s.pitch + ky * dt * 0.7 * (s.fov / 50), -1.2, 1.2);
    const minF = s.kind === 'scope' ? 4 : 12, maxF = s.kind === 'scope' ? 30 : 55;
    s.fov = clamp(s.fov * Math.pow(1.12, input.wheel) * Math.pow(0.35, kz * dt), minF, maxF);
    camera.fov = damp(camera.fov, s.fov, 10, dt); camera.updateProjectionMatrix();
    const c = Math.cos(s.pitch);
    camera.position.set(s.eye.x, s.eye.y, s.eye.z);
    camera.lookAt(s.eye.x + Math.sin(s.yaw) * c, s.eye.y + Math.sin(s.pitch), s.eye.z + Math.cos(s.yaw) * c);
    game.cam.yaw = s.yaw;
    if (vfEl) vfEl.querySelector('.zl').textContent = (s.kind === 'scope' ? 'ZOOM ' : 'LENS ') + (50 / s.fov).toFixed(1) + 'x';
    // the camera: what is in the frame (green box when an album page could be had)
    const shot = frame();
    s.best = shot;
    if (s.kind === 'cam') vf(true, shot.page ? 1 : shot.any ? 0.4 : 0, shot.label);
    else if (vfEl) vfEl.querySelector('.ct').textContent = shot.label;
  }

  // ---------------------------------------------------------------- recognising album pages
  const _v = new THREE.Vector3();
  const SIZE = { gator: 3, spoonbill: 1.0, heron: 1.4, pelican: 1.5, manatee: 3, panther: 2.2, raccoon: 1.1, dolphin: 2.6, turtle: 1.2, crab: 0.45, ibis: 0.9, fish: 0.6 };
  const nowWhen = () => {
    const h = env.tod, w = env.weather, rain = env.w ? env.w.rain || 0 : 0, set = new Set(['any']);
    if (h >= 7 && h < 18.2) set.add('day');
    if (h >= 5.3 && h < 7.6) set.add('sunrise');
    if (h >= 17.8 && h < 19.7) set.add('sunset');
    if (h >= 18.8 && h < 21.2) set.add('dusk');
    if (h >= 20.5 || h < 5.6) set.add('night');
    if (w === 'storm') set.add('storm');
    if (rain > 0.25 || w === 'rain') set.add('rain');
    return set;
  };
  // the framed animals (in the yellow box, big enough, not hidden behind a building) and the best album page among them
  function frame() {
    // A snap can follow an aim before the renderer updates the camera (including while paused).
    camera.updateMatrixWorld();
    const when = nowWhen(), cam = camera.position, inBox = [];
    const list = [...fauna.sightable(), ...(game.palisadeFauna?.sightable() || []), ...palisadeVistas(game),
      ...(game.tidewell?.fauna?.sightable() || []), ...tidewellVistas(game)];
    if (Math.hypot(cam.x - liftPin.x, cam.z - liftPin.z) < 2.5 && Math.abs(cam.y - liftPin.y - 1.6) < 2) list.push(liftView);
    const th = Math.tan(camera.fov * PI / 360);
    for (const o of list) {
      _v.set(o.x, o.y, o.z).project(camera);
      if (_v.z > 1 || Math.abs(_v.x) > 0.44 || Math.abs(_v.y) > 0.44) continue;
      const d = Math.hypot(o.x - cam.x, o.y - cam.y, o.z - cam.z), apparent = (o.size || SIZE[o.species] || 1) / (d * th * 2);
      if (apparent < 0.045 || d > 420) continue;
      if (segBlocked(cam.x, cam.z, o.x, o.z, game.L.solids) && cam.y < 30) continue;
      inBox.push({ ...o, d, apparent });
    }
    if (!inBox.length) return { any: false, label: 'FRAME A SUBJECT IN THE BOX', page: null };
    inBox.sort((a, b) => b.apparent - a.apparent);
    let page = null, near = null;
    // (the biggest animal in the frame with a page still to be had wins)
    scan: for (const o of inBox) for (const e of PHOTO_ORDER) {
      if (!e || e.subject !== o.species || (o.chapter || null) !== (e.chapter || null)) continue;
      if (NEEDS[e.id] && !o.tags.includes(NEEDS[e.id])) continue;
      const okA = !e.action || o.tags.includes(e.action), okW = !e.where || e.where === 'any' || e.where === o.where || (e.where === 'bay' && !inPark(o.x, o.z, -10)), okT = !e.when || when.has(e.when);
      if (okA && okW && okT) { if (!PK.album[e.id] || !page) { page = { e, o }; if (!PK.album[e.id]) break scan; } }
      else if (!near && !PK.album[e.id]) near = { e, o, okA, okW, okT };
    }
    const subject = page || near;
    const name = subject?.e.action === 'view' ? subject.e.title.toUpperCase() : (subject?.o || inBox[0]).species.toUpperCase();
    if (page && !PK.album[page.e.id]) return { any: true, page, label: 'ALBUM PAGE: ' + page.e.title.toUpperCase() + ' · SPACE!' };
    if (page) return { any: true, page: null, repeat: page, label: `${name} · ALREADY IN THE ALBUM` };
    if (near) return { any: true, page: null, near, label: `${name} · THE ALBUM WANTS IT ${!near.okA ? actionLabel(near.e.action) : !near.okW ? 'IN THE ' + placeFor(near.e).toUpperCase() : 'AT ' + String(near.e.when).toUpperCase()}` };
    return { any: true, page: null, label: `${name} · NICE SHOT` };
  }
  // a small snapshot of the frame just drawn (app/loop.js calls game.afterDraw right after rendering)
  function snapshot(cb) {
    game.afterDraw = () => {
      try {
        const src = game.renderer.domElement, c = document.createElement('canvas'); c.width = 192; c.height = 108;
        const g = c.getContext('2d'), sw = src.width, sh = src.height, cw = Math.min(sw, sh * 16 / 9) * 0.62, ch = cw * 9 / 16;
        g.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, 192, 108);
        cb(c.toDataURL('image/jpeg', 0.72));
      } catch (e) { cb(null); }
    };
  }
  function snap() {
    const s = S.scope; if (!s) return;
    stats.photos++;
    audio.pickup && audio.tone && 0;
    if (audio.shutter) audio.shutter(); else audio.blip(true);
    const fd = $('fade'); if (fd && !reducedMotion) { fd.style.background = '#fff'; fd.classList.add('on'); setTimeout(() => { fd.classList.remove('on'); setTimeout(() => { fd.style.background = ''; }, 300); }, 90); }
    const shot = frame();
    if (!shot.page) { hud.toast(shot.any ? 'SNAP!' : 'SNAP! JUST SCENERY', shot.label); return; }
    const { e, o } = shot.page;
    snapshot((url) => { if (url) storeThumb(e.id, url); });
    PK.album[e.id] = { d: env.day || 1, h: +env.tod.toFixed(2), w: o.where, f: PK.filter || null };
    stats.pages++;
    const before = game.money;
    const reward = grant(e.reward);
    if (!reward.length) {
      const label = 'A FINE PHOTO';
      reward.push(label);
    }
    hud.toast('NEW ALBUM PAGE: ' + String(e.title).toUpperCase(), [...reward, `${progress()} / ${ALBUM.length}`]);
    audio.pickup();
    const chapter = CHAPTERS[e.chapter];
    if (!chapter && progress(SAWGRASS.pages) === SAWGRASS.pages.length) albumComplete();
    if (chapter && progress(chapter.pages) === chapter.pages.length && !PK.badges.includes(chapter.reward.badge)) {
      hud.toast(chapter.complete, grant(chapter.reward));
    }
    game.saves.persistAward(game.money - before);
    if (api.onPage) api.onPage(e);
  }
  function grant(r) {
    if (!r || typeof r !== 'object') return [];
    const out = [];
    if (Number.isFinite(r.cash) && r.cash > 0) { game.money += Math.min(r.cash, 100000); out.push('+$' + Math.round(r.cash).toLocaleString('en-US')); }
    if (typeof r.outfit === 'string') {
      // album files may use longer ids (Gemini's album says safari_shorts / ranger_jacket / campaign_hat)
      const id = ({ safari_shorts: 'safari', ranger_jacket: 'ranger', campaign_hat: 'campaign' })[r.outfit] || r.outfit;
      const o = OUTFITS.find((q) => q.id === id);
      if (o) { if (!save.owned.includes(o.id)) save.owned.push(o.id); out.push('NEW OUTFIT: ' + o.name + ' (AT ZIGZAG THREADS)'); }
      else { const k = 'outfit:' + String(r.outfit).slice(0, 24); if (!PK.badges.includes(k)) PK.badges.push(k); out.push('OUTFIT VOUCHER: ' + String(r.outfit).toUpperCase()); }
    }
    if (typeof r.filter === 'string') {
      const f = r.filter.slice(0, 16);
      if (!PK.filters.includes(f)) {
        PK.filters.push(f);
        const label = `PHOTO FILTER: ${filterLabel(f)} (F IN THE ALBUM)`;
        out.push(label);
      }
    }
    if (typeof r.badge === 'string') {
      const b = r.badge.slice(0, 32);
      if (!PK.badges.includes(b)) PK.badges.push(b);
      const label = `BADGE: ${b.toUpperCase()}`;
      out.push(label);
    }
    return out;
  }
  // the full album: Honorary Ranger, and the album file's own grand prize (ALBUM_COMPLETE_REWARD: cash, an outfit (a
  // voucher badge until it exists), a photo filter, a badge); the Ranger Jacket too if a page has not given it already
  function albumComplete() {
    if (PK.badges.includes('Honorary Ranger')) return;
    PK.badges.push('Honorary Ranger');
    const got = grant(SAWGRASS.reward);
    if (OUTFITS.find((o) => o.id === 'ranger') && !save.owned.includes('ranger')) save.owned.push('ranger');
    const label = 'VISIT SUNNY';
    const chapter = PK;
    setTimeout(() => {
      if (save.park !== chapter) return;
      hud.toast('ALBUM COMPLETE! HONORARY RANGER', [...got, label]);
      audio.pickup();
    }, 2600);
    if (api.onComplete) api.onComplete();
  }
  // the snapshots: their own small slot (not in the save code), so a reload still shows them
  const thumbs = (() => { try { return JSON.parse(localStorage.getItem(ALBUM_KEY) || '{}') || {}; } catch (e) { return {}; } })();
  function storeThumb(id, url) { thumbs[id] = url; try { localStorage.setItem(ALBUM_KEY, JSON.stringify(thumbs)); } catch (e) { /* full or blocked: kept for this session */ } }

  // ---------------------------------------------------------------- the album screen (BUSY.ALBUM)
  let alEl = null, alSel = 0;
  function silhouette(subject) {
    const c = document.createElement('canvas'); c.width = 192; c.height = 108;
    const g = c.getContext('2d'), grd = g.createLinearGradient(0, 0, 0, 108); grd.addColorStop(0, '#2a3a3a'); grd.addColorStop(1, '#1a2422'); g.fillStyle = grd; g.fillRect(0, 0, 192, 108);
    g.fillStyle = '#0b0f10'; g.strokeStyle = '#0b0f10'; g.lineCap = 'round'; g.lineWidth = 5;
    const E = (x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 6.3); g.fill(); };
    const Ln = (pts, w = 5) => { g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    switch (subject) {
      case 'gator': E(96, 70, 52, 9); E(150, 68, 18, 6); Ln([[44, 70], [20, 74]], 6); Ln([[70, 78], [64, 88]], 4); Ln([[118, 78], [124, 88]], 4); break;
      case 'spoonbill': case 'ibis': E(92, 52, 20, 13); Ln([[108, 46], [118, 28], [124, 24]], 5); Ln([[124, 24], [146, 32]], 3); E(149, 33, 5, 3); Ln([[86, 64], [84, 94]], 2); Ln([[96, 64], [98, 94]], 2); break;
      case 'heron': E(90, 50, 18, 12); Ln([[104, 44], [112, 30], [104, 18], [114, 12]], 4); Ln([[114, 12], [136, 14]], 3); Ln([[86, 62], [86, 98]], 2); Ln([[94, 62], [96, 98]], 2); break;
      case 'pelican': E(94, 58, 26, 15); E(124, 38, 9, 8); Ln([[130, 38], [160, 46]], 5); Ln([[130, 44], [154, 52]], 6); break;
      case 'skimmer': E(93, 63, 25, 8); E(119, 58, 10, 6); Ln([[125, 60], [150, 66], [154, 73]], 3); Ln([[99, 61], [81, 37], [53, 27]], 7); break;
      case 'manatee': case 'dolphin': case 'turtle': E(96, 60, 50, 18); E(150, 64, 12, 9); E(38, 60, 14, 10); break;
      case 'panther': E(96, 56, 34, 11); E(140, 44, 11, 9); Ln([[70, 64], [66, 92]], 6); Ln([[84, 64], [86, 92]], 6); Ln([[110, 64], [108, 92]], 6); Ln([[124, 62], [128, 92]], 6); Ln([[62, 52], [38, 60], [28, 78]], 5); break;
      case 'raccoon': E(96, 66, 24, 14); E(126, 58, 11, 10); Ln([[72, 64], [52, 54]], 9); break;
      case 'crab': E(96, 70, 26, 12); E(134, 52, 14, 9, -0.5); Ln([[118, 66], [130, 56]], 5); Ln([[70, 74], [56, 86]], 3); Ln([[78, 78], [68, 92]], 3); Ln([[114, 78], [124, 92]], 3); Ln([[88, 60], [86, 48]], 2); Ln([[102, 60], [104, 48]], 2); break;
      case 'hermitCrab': E(89, 57, 26, 21, -0.3); E(111, 69, 19, 9); E(136, 57, 11, 7, -0.5); Ln([[120, 69], [134, 59]], 5); Ln([[106, 74], [95, 87]], 3); Ln([[114, 76], [121, 87]], 3); break;
      case 'fish': E(96, 56, 36, 11); Ln([[60, 56], [44, 44]], 5); Ln([[60, 56], [44, 68]], 5); E(124, 54, 3, 3); break;
      default: g.font = '900 54px Trebuchet MS'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 96, 56);
    }
    return c.toDataURL();
  }
  const sil = {};
  function renderAlbum(revealSelection = false) {
    if (!alEl) return;
    const total = ALBUM.length, have = progress();
    const head = alEl.querySelector('.ah'), grid = alEl.querySelector('.ag'), info = alEl.querySelector('.ai');
    head.textContent = '';
    const t = document.createElement('b'); t.append(localText('ALBUM'));
    const n = document.createElement('span'); n.textContent = `${have} / ${total} PAGES`;
    const fl = document.createElement('span'); fl.className = 'af';
    fl.append(localText(`FILTER: ${PK.filter ? filterLabel(PK.filter) : 'NONE'}`));
    if (PK.filters.length) fl.append(' (F)');
    const bd = document.createElement('span'); bd.className = 'ab';
    const badges = PK.badges.filter(badge => !badge.startsWith('outfit:'));
    if (!badges.length) bd.append(localText('NO BADGES YET'));
    badges.forEach((badge, i) => bd.append(i ? '  ★ ' : '★ ', localText(badge.toUpperCase())));
    head.append(t, n, fl, bd);
    const scroll = grid.scrollTop;
    grid.textContent = '';
    ALBUM.forEach((e, i) => {
      if (!e) return;
      const got = PK.album[e.id], chapter = CHAPTERS[e.chapter];
      const card = document.createElement('button'); card.type = 'button'; card.className = 'ac' + (got ? ' got' : '') + (i === alSel ? ' sel' : '');
      card.dataset.page = e.id;
      const im = document.createElement('img'); im.alt = got ? e.title : 'Not photographed yet';
      im.src = got && thumbs[e.id] ? thumbs[e.id] : sil[e.subject] || (sil[e.subject] = silhouette(e.subject));
      if (got) im.style.filter = filterCss(PK.filter);
      const cap = document.createElement('b');
      if (chapter) cap.append(localText(chapter.name.toUpperCase()), ' / ');
      cap.append(localText(got ? e.title : '???'));
      const rar = document.createElement('i'); rar.textContent = '★'.repeat(clamp(e.rarity | 0, 1, 3));
      card.append(im, cap, rar);
      card.addEventListener('click', () => { alSel = i; renderAlbum(); });
      grid.appendChild(card);
    });
    grid.scrollTop = scroll;
    if (revealSelection) grid.children[alSel]?.scrollIntoView({ block: 'nearest' });
    const e = ALBUM[alSel];
    info.textContent = '';
    if (e) {
      const got = PK.album[e.id], known = KNOWN[e.subject] && KNOWN[e.subject].includes(e.action);
      const h = document.createElement('b');
      h.append(localText(got ? e.title : 'NOT YET PHOTOGRAPHED'));
      if (e.action !== 'view') h.append(' · ', localText(e.subject === 'hermitCrab' ? 'HERMIT CRAB' : e.subject.toUpperCase()));
      const w = document.createElement('span');
      w.append(localText(actionLabel(e.action)), ' · ', localText(placeFor(e).toUpperCase()), ' · ', localText((e.when || 'any').toUpperCase()));
      const hint = document.createElement('p'); hint.textContent = known ? (spotFor(e)?.hint || e.hint) : 'Not seen on Sawgrass Key yet. Maybe one day.';
      const note = document.createElement('p'); note.className = 'an'; note.textContent = got ? e.note : '';
      const rw = document.createElement('span'); rw.className = 'ar';
      rw.append(rewardText(e.reward));
      if (got) rw.append(' · ', localText('COLLECTED'));
      info.append(h, w, hint, note, rw);
    }
  }
  function rewardText(r) {
    if (r?.filter && !r.cash && !r.outfit) return localText(`REWARD: FILTER (${filterLabel(r.filter)})`);
    if (r?.badge && !r.cash && !r.outfit) return localText(`REWARD: BADGE (${r.badge.toUpperCase()})`);
    const prize = r?.cash ? '$' + r.cash : r?.outfit ? 'OUTFIT (' + r.outfit.toUpperCase() + ')' : '—';
    return localText(`REWARD: ${prize}`);
  }
  function openAlbum() {
    if (game.busy && game.busy !== BUSY.SCOPE) return false;
    if (S.scope) closeScope();
    if (!alEl) {
      alEl = document.createElement('div'); alEl.id = 'palbum'; alEl.setAttribute('role', 'dialog'); alEl.setAttribute('aria-label', 'Wildlife album');
      alEl.innerHTML = '<div class="ah"></div><div class="ag"></div><div class="ai"></div><div class="ak"><button type="button" data-k="KeyF">FILTER</button><button type="button" data-k="Escape">CLOSE</button></div>';
      document.body.appendChild(alEl);
      for (const b of alEl.querySelectorAll('[data-k]')) b.addEventListener('click', (ev) => { ev.stopPropagation(); api.key({ code: b.dataset.k, preventDefault() {} }); });
    }
    if (onTidewell(player.pos.x, player.pos.z) && ALBUM[alSel].chapter !== 'Tidewell') {
      alSel = ALBUM.indexOf(TIDEWELL_CHAPTER.pages[0]);
    }
    game.busy = BUSY.ALBUM; alEl.hidden = false; renderAlbum(true); audio.blip(true);
    return true;
  }
  function closeAlbum() { if (!alEl || alEl.hidden) return; alEl.hidden = true; game.busy = null; }
  function cycleFilter() {
    const all = [null, ...PK.filters];
    PK.filter = all[(all.indexOf(PK.filter) + 1) % all.length] ?? null;
    renderAlbum(); game.persist();
  }

  // ---------------------------------------------------------------- the airboat slalom
  const G = SLALOM.pts, NG = G.length;
  const tmEl = document.createElement('div'); tmEl.id = 'pslalom'; tmEl.hidden = true; document.body.appendChild(tmEl);
  const col = new THREE.Color();
  function paintRings() {
    const sl = S.slalom;
    for (let i = 0; i < NG; i++) {
      let c = i === 0 || i === NG - 1 ? '#ffffff' : '#ffb347';
      if (sl) c = i < sl.next ? '#5dff8a' : i === sl.next ? (S.gateFlash > 0 ? '#ffffff' : '#ffe14a') : '#ff8a3d';
      parkWorld.rings.setColorAt(i, col.set(c));
    }
    parkWorld.rings.instanceColor.needsUpdate = true;
  }
  const lastP = { x: 0, z: 0, boat: null };
  function crossed(i, x, z) {
    const g = G[i], fx = Math.sin(g.yaw), fz = Math.cos(g.yaw);
    const a = (lastP.x - g[0]) * fx + (lastP.z - g[1]) * fz, b = (x - g[0]) * fx + (z - g[1]) * fz;
    if (!(a < 0 && b >= 0)) return false;
    const t = a / (a - b), cx = lastP.x + (x - lastP.x) * t, cz = lastP.z + (z - lastP.z) * t;
    return Math.abs((cx - g[0]) * fz - (cz - g[1]) * fx) < SLALOM.r + 0.4;
  }
  function slalom(dt) {
    const v = game.vehicle;
    if (lastP.boat && lastP.boat !== v) {
      lastP.boat = null;
      endSlalom(false, 'LEFT THE BOAT');
    }
    if (!v?.boat) return;
    // The hull keeps moving during these views, so an active run needs each simulated tick.
    if (game.busy && !(S.slalom && (game.busy === BUSY.SCOPE || game.busy === BUSY.ALBUM))) return;
    const x = v.x, z = v.z;
    if (lastP.boat) {
      const sl = S.slalom;
      if (!sl) { if (crossed(0, x, z)) { S.slalom = { t: 0, next: 1, missed: 0 }; stats.slaloms++; hud.toast('SAWGRASS SLALOM · GO!', `THROUGH THE RINGS IN ORDER · BEST ${PK.best.slalom ? fmt(PK.best.slalom) : '—'}`); audio.blip(true); paintRings(); } }
      else {
        sl.t += dt;
        if (crossed(sl.next, x, z)) {
          sl.next++; S.gateFlash = 0.25; audio.blip(true);
          if (sl.next >= NG) finishSlalom();
          else paintRings();
        } else {
          // skipped a ring (went past it far to the side): it counts as a miss, and the course moves on
          const g = G[sl.next], fx = Math.sin(g.yaw), fz = Math.cos(g.yaw);
          if ((x - g[0]) * fx + (z - g[1]) * fz > 6 && Math.hypot(x - g[0], z - g[1]) > SLALOM.r + 2 && Math.hypot(x - g[0], z - g[1]) < 30) { sl.missed++; sl.next++; hud.toast('MISSED A RING', '+5 SECONDS'); sl.t += 5; if (sl.next >= NG) finishSlalom(); else paintRings(); }
          else if (sl.t > 150 || Math.hypot(x - g[0], z - g[1]) > 140) endSlalom(false, 'TOO FAR OFF THE COURSE');
        }
      }
    }
    lastP.x = x; lastP.z = z; lastP.boat = v;
    if (S.slalom) { tmEl.hidden = false; tmEl.textContent = `SLALOM ${fmt(S.slalom.t)} · RING ${Math.min(S.slalom.next, NG - 1)} / ${NG - 1}${PK.best.slalom ? ' · BEST ' + fmt(PK.best.slalom) : ''}`; }
  }
  const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
  function finishSlalom() {
    const sl = S.slalom, t = +sl.t.toFixed(2), prev = PK.best.slalom;
    const first = !prev, better = !prev || t < prev;
    if (better) PK.best.slalom = t;
    PK.best.last = t;
    const award = first ? 500 : better ? 150 : 0;
    game.money += award;
    hud.toast(better ? (first ? 'SLALOM COMPLETE · ' + fmt(t) : 'NEW BEST · ' + fmt(t)) : 'SLALOM COMPLETE · ' + fmt(t), first ? '+$500 · YOUR FIRST RUN IS ON THE BOARD' : better ? '+$150 · BEAT ' + fmt(prev) : 'BEST ' + fmt(prev) + (sl.missed ? ' · ' + sl.missed + ' MISSED' : ''));
    audio.pickup();
    S.slalom = null; tmEl.hidden = true; paintRings(); game.saves.persistAward(award);
    if (api.onSlalom) api.onSlalom(t);
  }
  function endSlalom(ok, why) { if (!S.slalom) return; S.slalom = null; tmEl.hidden = true; paintRings(); if (!ok) hud.toast('SLALOM OFF', why || ''); }

  // ---------------------------------------------------------------- per frame
  function update(dt) {
    sync();
    // something else took over (a knock-out, a scene, a door): put the camera and the album away
    if (S.scope && game.busy !== BUSY.SCOPE) { const b = game.busy; closeScope(); game.busy = b; }
    if (alEl && !alEl.hidden && game.busy !== BUSY.ALBUM) { alEl.hidden = true; }
    const f = game.focus(), cp = camera.position;
    const here = !game.inside && (inPark(f.x, f.z, 30) || onBridge(f.x, f.z, 6));
    if (here && !S.inPark) { PK.visits = (PK.visits || 0) + 1; if (PK.visits === 1) setTimeout(() => hud.toast('SAWGRASS KEY NATIONAL PARK', 'RANGER SUNNY IS AT THE OUTPOST · B RAISES YOUR CAMERA'), 600); }
    S.inPark = here;
    // the park's music (an indoor-style theme: audio/audioMixer.js) and the marsh round you
    const inside = !game.inside && inPark(cp.x, cp.z, 10) ? 1 : 0;
    S.music = damp(S.music, inside, inside > S.music ? 0.8 : 1.4, dt);
    S.marsh = damp(S.marsh, !game.inside && inPark(cp.x, cp.z, 40) ? 1 : 0, 1, dt);
    // Sunny: shifts weight, glances around, turns to you, gestures, and raises the megaphone when she shouts
    if (parkWorld.group.visible && !game.paused && !game.arrivalHold) {
      const camD = Math.hypot(cp.x - SX, cp.z - SZ);
      if (camD < 35) {
        const d = Math.hypot(player.pos.x - SX, player.pos.z - SZ), t = timeU.value;
        const seed = SX + SZ * 0.7;
        const mega = bubble.classList.contains('mega') && S.sayT > 0;
        const talking = S.talkT > 0 && !mega;
        const gesture = talking || (!mega && Math.sin(t * 0.8 + seed) > 0.52);
        const pose = game.peds.idlePose(seed, gesture, false);
        const want = d < 9 ? clamp(angleDelta(OUTPOST.yaw, Math.atan2(player.pos.x - SX, player.pos.z - SZ)), -0.85, 0.85) : 0;
        const look = d < 9 ? want + pose.look * (talking ? 1.4 : 0.55) : pose.look;
        sunny.g.rotation.z = damp(sunny.g.rotation.z, pose.lean * 0.85, 6, dt);
        sunny.g.rotation.y = damp(sunny.g.rotation.y, OUTPOST.yaw + pose.lean * 1.15, 4, dt);
        sunny.g.position.y = OUTPOST.floor + Math.sin(t * 1.6) * 0.006;
        sunny.head.rotation.y = damp(sunny.head.rotation.y, clamp(look, -0.95, 0.95), 5, dt);
        sunny.head.rotation.x = damp(sunny.head.rotation.x, mega ? -0.06 : pose.nod, 6, dt);
        sunny.head.rotation.z = damp(sunny.head.rotation.z, -pose.lean, 6, dt);
        sunny.armR.rotation.x = damp(sunny.armR.rotation.x, mega ? -1.55 : -0.26 + Math.sin(t * 1.3 + seed) * 0.14 + pose.lean * 0.5, 6, dt);
        sunny.armR.rotation.z = damp(sunny.armR.rotation.z, mega ? -0.06 : -0.14 - pose.lean, 6, dt);
        sunny.armL.rotation.x = damp(sunny.armL.rotation.x, mega ? -0.3 : (gesture ? pose.arm : -0.18 + pose.arm), 6, dt);
        sunny.armL.rotation.z = damp(sunny.armL.rotation.z, 0.14 + pose.lean, 6, dt);
      }
      sunny.talking = S.talkT > 0; sunny.tickFace(dt);
    }
    // (the line stays up for its reading time in real seconds, whatever the clock or the frame rate does)
    // (checked on its own: the game clock can run down sayT before the real-time deadline, e.g. while time is
    // fast-forwarded or during a knock-out and respawn, and the bubble then never closed)
    if (S.sayT > 0) S.sayT -= dt;
    if (bubble.classList.contains('on') && (performance.now() > S.sayUntil || game.inside || game.busy === BUSY.DOWN || game.busy === BUSY.WALKOUT || game.busy === BUSY.CUT || (!S.inPark && !nearSunny()))) { S.sayT = 0; bubble.classList.remove('on', 'mega'); }
    if (S.talkT > 0) S.talkT -= dt;
    if (S.scareT > 0) S.scareT -= dt;
    if (S.gateFlash > 0) { S.gateFlash -= dt; if (S.gateFlash <= 0) paintRings(); }
    // the tower: the catwalk keeps you in; the view goes further while you are up there
    catwalk();
    const up = onCatwalk() || (S.scope && S.scope.kind === 'scope');
    if (up !== viewBoost) boost(up);
    if (game.started) slalom(dt);
    if (game.started && S.inPark) { idleZone(dt); relic(); }
  }
  // the relic chest on the bottom of Crystal Springs: dive down to it and it opens (once)
  function relic() {
    if (PK.relic || !game.swim || !game.swim.wet || !game.swim.S.submerged) return;
    const p = player.pos;
    if (Math.hypot(p.x - RELIC.x, p.z - RELIC.z) > 2.2 || p.y > parkBed(RELIC.x, RELIC.z) + 2.6) return;
    PK.relic = 1; game.money += 350; stats.relics = (stats.relics || 0) + 1;
    if (!PK.badges.includes('Spring Diver')) PK.badges.push('Spring Diver');
    hud.toast('RELIC CHEST: AN OLD RANGER\'S BRASS COMPASS', '+$350 · BADGE: SPRING DIVER');
    audio.pickup(); if (game.boats && game.boats.water) game.boats.water.burst(RELIC.x, RELIC.z, 6, 0.6, 1, 0.3);
    game.saves.persistAward(350);
    if (api.onRelic) api.onRelic();
  }

  // ---------------------------------------------------------------- E, keys, hints, touch, blips
  function interact() {
    sync();
    if (game.busy || game.vehicle || game.inside) return false;
    if (nearSunny()) return talk();
    if (nearScope()) return openScope('scope');
    if (nearHatch()) { climbDown(); return true; }
    if (nearFoot()) { climbUp(); return true; }
    return false;
  }
  const canCamera = () => game.started && !game.busy && !game.inside && (!game.vehicle || (game.vehicle.boat && !game.vehicle.down)) && !(game.boats && game.boats.aboard && game.boats.aboard.boat !== game.vehicle) && !game.act.mode && !(game.cheats && game.cheats.open) && !(game.swim.wet && game.swim.S.submerged);
  function key(e) {
    sync();
    if (game.busy === BUSY.ALBUM) {
      const n = ALBUM.length;
      if (e.code === 'Escape' || e.code === 'KeyL' || e.code === 'Backspace') closeAlbum();
      else if (e.code === 'KeyF') cycleFilter();
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') { alSel = (alSel + 1) % n; renderAlbum(true); }
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { alSel = (alSel - 1 + n) % n; renderAlbum(true); }
      else if (['ArrowDown', 'KeyS', 'ArrowUp', 'KeyW'].includes(e.code)) {
        const cols = getComputedStyle(alEl.querySelector('.ag')).gridTemplateColumns.split(' ').length;
        alSel = clamp(alSel + (e.code === 'ArrowDown' || e.code === 'KeyS' ? cols : -cols), 0, n - 1);
        renderAlbum(true);
      }
      return true;
    }
    if (game.busy === BUSY.SCOPE) {
      if (e.code === 'Space' || e.code === 'Enter') { snap(); return true; }
      if (e.code === 'Escape' || e.code === 'KeyE' || (e.code === 'KeyB' && S.scope && S.scope.kind === 'cam')) { closeScope(); return true; }
      if (e.code === 'KeyL') { openAlbum(); return true; }
      return true;
    }
    if (game.busy) return false;
    if (e.code === 'KeyB' && canCamera()) { openScope('cam'); return true; }
    if (e.code === 'KeyL' && game.started && !game.inside && !(game.cheats && game.cheats.open)) { openAlbum(); return true; }
    return false;
  }
  function hint() {
    if (game.busy === BUSY.SCOPE) return [['Drag / arrows', 'look'], ['Wheel / W S', 'zoom'], ['Space', 'snap'], ['L', 'album'], [S.scope && S.scope.kind === 'cam' ? 'B / Esc' : 'E / Esc', 'lower it']];
    if (game.busy === BUSY.ALBUM) return [['Arrows', 'pages'], ['F', 'photo filter'], ['L / Esc / Backspace', 'close']];
    if (game.busy || game.vehicle || game.inside) return null;
    if (nearSunny()) return [['E', 'talk to Ranger Sunny'], ['B', 'camera'], ['L', 'album']];
    if (nearScope()) return [['E', 'coin telescope ($1)'], ['B', 'camera'], ['WASD', 'walk the catwalk']];
    if (nearHatch()) return [['E', 'climb down'], ['B', 'camera']];
    if (nearFoot()) return [['E', 'climb the firewatch tower'], ['B', 'camera']];
    return null;
  }
  // The helm can be offshore beyond the district boundary.
  const cameraActions = () => canCamera() && (game.vehicle?.boat || S.inPark || inPalisade(player.pos.x, player.pos.z, 20) || onTidewell(player.pos.x, player.pos.z));
  const parkKeys = () => cameraActions() ? [['B', 'camera'], ['L', 'album']] : [];
  function touchButtons() {
    if (game.busy === BUSY.SCOPE) return [['Space', 'SNAP'], ['KeyW', 'ZOOM +'], ['KeyS', 'ZOOM −'], ['KeyL', 'ALBUM'], ['Escape', 'BACK']];
    if (game.busy === BUSY.ALBUM) return [['KeyF', 'FILTER'], ['Escape', 'CLOSE']];
    if (game.busy || game.vehicle || game.inside) return null;
    const e = nearSunny() ? 'TALK' : nearScope() ? 'SCOPE $1' : nearHatch() ? 'DOWN' : nearFoot() ? 'CLIMB' : null;
    if (e) return [['Space', 'JUMP'], ['KeyE', e], ['KeyB', 'CAMERA']];
    return null;
  }
  const extraButtons = () => cameraActions() ? [['KeyB', 'CAMERA'], ['KeyL', 'ALBUM']] : [];
  function blips(out) {
    if (game.inside) return;
    out.push({ x: OUTPOST.x, z: OUTPOST.z, color: '#ffd166', near: true, sq: true });
    if (S.inPark) out.push({ x: TOWER.x, z: TOWER.z, color: '#ff7a5a', near: true });
    for (const { x, z } of tidewellCameraPins) out.push({ x, z, color: '#ffe7b0', near: true, sq: true });
    const v = game.vehicle;
    if (v && v.boat && S.inPark) { const i = S.slalom ? Math.min(S.slalom.next, NG - 1) : 0; out.push({ x: G[i][0], z: G[i][1], color: S.slalom ? '#ffe14a' : '#ffffff', near: true, diamond: !!S.slalom }); }
  }
  // the scenes / doors / respawns that move you away: drop the camera, the scope and the album
  function drop() { closeScope(); closeAlbum(); }
  paintRings();
  if (game.boats) game.boats.onRent = (b) => { if (b.spec.kind === 'airboat') { PK.rents = (PK.rents || 0) + 1; game.persist(); } };

  const api = {
    S, stats, sunny, KNOWN,
    update, interact, key, hint, parkKeys, touchButtons, extraButtons, blips, drop, camUpdate,
    get camOn() { return !!S.scope; },
    get music() { return S.music; },
    get marsh() { return S.marsh; },
    get inPark() { return S.inPark; },
    get onTower() { return onCatwalk(); },
    // ---- debug (automated checks)
    debug: {
      state: () => ({ inPark: S.inPark, music: +S.music.toFixed(2), marsh: +S.marsh.toFixed(2), scope: S.scope && { kind: S.scope.kind, fov: +S.scope.fov.toFixed(1), label: S.scope.best && S.scope.best.label }, busy: game.busy, tower: onCatwalk(), view: { ...VIEW }, slalom: S.slalom && { t: +S.slalom.t.toFixed(2), next: S.slalom.next }, park: JSON.parse(JSON.stringify(PK)), say: bubble.classList.contains('on') ? S.lastLine : null, stats: { ...stats }, thumbs: Object.keys(thumbs) }),
      sunny: () => { player.pos.set(CX, OUTPOST.floor, CZ); player.vel.set(0, 0, 0); player.vy = 0; player.floor = OUTPOST.floor; player.onGround = true; return [CX, CZ]; },
      talk: () => (nearSunny() ? talk() : 'not near'),
      towerFoot: () => { player.pos.set(foot.x, 0, foot.z); player.vel.set(0, 0, 0); player.vy = 0; player.onGround = true; return [foot.x, foot.z]; },
      toScope: () => { player.pos.set(scope.x - 0.4, T.deck, scope.z - 0.6); player.floor = T.deck; player.vy = 0; player.onGround = true; return onCatwalk(); },
      e: () => interact(),
      key: (code) => key({ code, preventDefault() {} }),
      // aim the camera / scope at a point and say what is framed
      aim(x, y, z) { const s = S.scope; if (!s) return null; const dx = x - s.eye.x, dy = y - s.eye.y, dz = z - s.eye.z; s.yaw = Math.atan2(dx, dz); s.pitch = Math.atan2(dy, Math.hypot(dx, dz)); camUpdate(1 / 30); return frame().label; },
      zoom(f) { if (S.scope) S.scope.fov = f; return f; },
      frame: () => { const r = frame(); return { any: r.any, label: r.label, page: r.page && r.page.e.id }; },
      snap: () => { snap(); return Object.keys(PK.album); },
      slalomGate: (i) => G[i] && [G[i][0], G[i][1], G[i].yaw],
      grant: (reward) => grant(reward).join(' · ') || 'A FINE PHOTO',
    },
  };
  return api;
}
