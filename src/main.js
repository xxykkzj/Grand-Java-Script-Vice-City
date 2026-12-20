// Neon Coast: boot, world generation with a loading bar, and wiring the game together.
// The frame loop and the order the systems run in are app/loop.js; drawing, the GPU context and High's post,
// shadows and environment light app/renderer.js; the key hints app/hints.js; the audio mix app/audioMixer.js;
// the debug API (window.__neon) app/debug.js; the player's named modes game/playerState.js.
import { detailPlan } from './world/detail.js';
import { prepareAreas, progressive } from './app/progressive.js';
import { begin, timed } from './app/boot.js';
import { perf } from './app/perf.js';
import * as THREE from 'three';
import { createGrid, pushOutSolids } from './core/util.js';
import { createInput } from './core/input.js';
import { makeLayout, clampToWorld, onLand, propsOnRoad, DOORS } from './world/layout.js';
import { checkBeach } from './world/beach.js';
import { createEat } from './game/eat.js';
import { buildKey } from './world/keyCity.js';
import { buildAds } from './world/ads.js';
import { memory } from './app/memory.js';
import { createDistricts, registerDistricts } from './world/districts.js';
import { createLoose } from './world/loose.js';
import { createHorizon } from './world/horizon.js';
import { createAnimals } from './actors/animals.js';
import { createSky, createOcean } from './world/sky.js';
import { buildGround, buildCity } from './world/city.js';
import { barberPole } from './world/barberpole.js';
import { createEnvironment } from './world/environment.js';
import { createFx } from './vehicles/effects.js';
import { createVehicles } from './vehicles/vehicles.js';
import { createPlayer } from './player/player.js';
import { createFollowCamera } from './player/camera.js';
import { createCockpit } from './player/cockpit.js';
import { createAudio } from './audio/audio.js';
import { createMusic } from './audio/music.js';
import { createHud } from './ui/hud.js';
import { createTouch } from './ui/touch.js';
import { createCheats } from './cheats/cheats.js';
import { makeRoads, buildSignals } from './world/roads.js';
import { createTraffic } from './actors/traffic.js';
import { createPeds } from './actors/peds.js';
import { createDirector } from './game/cutscene.js';
import { createPlaces } from './game/places.js';
import { createVenues } from './game/venues.js';
import { createStory } from './game/missions.js';
import { createRules } from './game/rules.js';
import { createActivity } from './game/activity.js';
import { createDamage } from './game/damage.js';
import { createCombat } from './game/combat.js';
import { createEvents } from './game/events.js';
import { createPursuit } from './game/pursuit.js';
import { createParking } from './game/parking.js';
import { createHeatHint } from './ui/heathint.js';
import { createRooftops } from './game/rooftops.js';
import { createStunts } from './game/stunts.js';
import { createPalisade } from './game/palisade.js';
import { createTidewell } from './game/tidewell.js';
import { createSwim } from './player/swim.js';
import { createUnderwater } from './world/underwater.js';
import { createMarine } from './actors/marine.js';
import { createSinking } from './vehicles/sinking.js';
import { createBoats } from './vehicles/boats.js';
import { createPalisadeFauna } from './actors/palisadeFauna.js';
import { createParkFauna } from './actors/parkfauna.js';
import { createPark } from './game/park.js';
import { quality } from './core/quality.js';
import { createMotes } from './world/motes.js';
import { createCinematic } from './game/cinematic.js';
import { createSpire } from './game/spire.js';
import { createFireworks } from './world/fireworks.js';
import { createPier } from './game/pier.js';
import { createSaves, bindSaveUI, START } from './game/saves.js';
import { createHomes } from './game/homes.js';
import { buildHomeFronts } from './world/homefronts.js';
import { createCat } from './actors/cat.js';
import { createCherryTree } from './world/cherrytree.js';
import { createNeonYard } from './game/neonYard.js';
import { BUSY, createPlayerState } from './game/playerState.js';
import { createRenderer } from './app/renderer.js';
import { createLifeClock, createLoop } from './app/loop.js';
import { createHints } from './app/hints.js';
import { createAudioMixer } from './app/audioMixer.js';
import { installDebug } from './app/debug.js';
import { createGps } from './game/gps.js';
import { createBigMap } from './ui/bigmap.js';

const $ = (id) => document.getElementById(id);
const canvas = $('gl');

function noWebGL() {
  $('title').hidden = true; $('hud').hidden = true; canvas.hidden = true; $('nogl').hidden = false;
}
// Yield one frame so the progress bar paints without hitting Blink's low-priority setTimeout throttling
// after long synchronous builders. A short timer fallback keeps boot moving in hidden/background tabs.
function paintYield() {
  return new Promise((resolve) => {
    let done = false;
    const fin = () => { if (!done) { done = true; resolve(); } };
    const timer = setTimeout(fin, 40);
    const next = () => { clearTimeout(timer); fin(); };
    if (!document.hidden && typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        if (typeof MessageChannel === 'function') {
          const ch = new MessageChannel();
          ch.port1.onmessage = next;
          ch.port2.postMessage(null);
        } else next();
      });
    } else if (typeof MessageChannel === 'function') {
      const ch = new MessageChannel();
      ch.port1.onmessage = next;
      ch.port2.postMessage(null);
    }
  });
}
function progress(p, text) {
  $('bar').firstElementChild.style.width = Math.round(p * 100) + '%';
  $('status').textContent = text;
  const done = begin('progress' + Math.round(p * 100));
  return paintYield().then(done);
}

async function boot() {
  const ready = begin('titleReady'), full = begin('worldFullyBuilt');
  const gpu = timed('createRenderer', () => createRenderer(canvas));
  if (!gpu) { noWebGL(); return; }
  const { renderer, adaptive, bloom } = gpu;
  const scene = timed('THREE.Scene', () => new THREE.Scene());
  const camera = timed('THREE.PerspectiveCamera', () => new THREE.PerspectiveCamera(62, 1, 0.25, 2600));
  const cockpit = timed('createCockpit', () => createCockpit(scene));     // first-person dashboards, fixed to the vehicle
  const game = {};
  gpu.follow(camera);

  await progress(0.06, 'MIXING THE SUNSET…');
  const sky = timed('createSky', () => createSky(scene)), ocean = timed('createOcean', () => createOcean(scene));
  const L = timed('makeLayout', () => makeLayout());
  // Procedural world textures are write-once 2D canvases read back by smallCopy() and WebGL texImage2D.
  // Keeping them on CPU-backed 2D contexts during world generation avoids Chrome's OOP-R GPU raster queue
  // flushes (which stalled progress50/progress56 and LayerTreeHost teardown); restored before live HUD canvases.
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function getBoot2dContext(type, opts) {
    if (type === '2d' && (!opts || opts.willReadFrequently === undefined)) {
      return origGetContext.call(this, type, opts ? { willReadFrequently: true, ...opts } : { willReadFrequently: true });
    }
    return origGetContext.call(this, type, opts);
  };
  const saves = game.saves = timed('createSaves', () => createSaves(game));
  const save = game.save = saves.save;
  const townPlan = detailPlan(), keyPlan = detailPlan();
  let groundCanvas, city, keyCity, ads, entries;
  try {
    await progress(0.2, 'PAVING LUMINA BOULEVARD…');
    groundCanvas = timed('buildGround', () => buildGround(scene, L, renderer));
    await progress(0.38, 'RAISING DECO HOTELS…');
    city = timed('buildCity', () => buildCity(scene, L, townPlan));
    // Include the custom buildings in the silhouette and maps once the generic facade pass is over.
    L.buildings.push(...L.backRow.filter(b => !b.open));
    // Fade & Fringe's spinning barber pole on its bracket by the door (world/details.js builds the bracket)
    { const v = L.venues.barber, pole = timed('barberPole', () => barberPole()); pole.position.set(v.b.cx + v.along + 2.15, 2.105, v.b.z1 + 0.36); city.group.add(pole); }
    await progress(0.5, 'OPENING THE HALCYON CAUSEWAY…');
    keyCity = timed('buildKey', () => buildKey(scene, L, renderer, L.adSigns, keyPlan));
    ads = timed('buildAds', () => buildAds(scene, L.adSigns));
    await progress(0.56, 'PLANTING THE SAWGRASS…');
    entries = await registerDistricts({
      scene, L, renderer, ocean,
      town: { world: city, steps: townPlan.build(), canvas: groundCanvas },
      key: { world: keyCity, steps: keyPlan.build() },
    });
  } finally {
    HTMLCanvasElement.prototype.getContext = origGetContext;
  }
  const horizon = timed('createHorizon', () => createHorizon(scene, city.blinkers));
  const districts = timed('createDistricts', () => createDistricts(horizon, entries));
  const { town, key, park: reserve, palisade, lantern: crossing } = districts.byName;
  const parkWorld = reserve.d, palisadeWorld = palisade.d, lantern = crossing.d;
  const titleFocus = prepareAreas(districts, districts.jobs, saves, L, START);
  delete districts.jobs;
  city.setLights = (n, l, g) => { districts.setLights(n, l, g); ads.setLights(n); };
  await progress(0.62, 'PARKING THE CARS…');
  const audio = timed('createAudio', () => createAudio());
  const music = timed('createMusic', () => createMusic(audio));
  const fx = timed('createFx', () => createFx(scene));
  const vehicles = timed('createVehicles', () => createVehicles(scene, L, fx, audio));
  await progress(0.76, 'LACING UP THE SKATES…');
  const player = timed('createPlayer', () => createPlayer(scene, L));
  const cam = timed('createFollowCamera', () => createFollowCamera(camera, L.solids));
  const env = timed('createEnvironment', () => createEnvironment(scene, sky, ocean, city, camera, audio));
  parkWorld.env = env;
  // rain details: the lamps the streaks light up round, the awning edges and shelter roofs that drip
  env.lampList = [...L.lamps, ...(L.key.lamps || [])];
  env.dripSpots = [];
  for (const b of L.buildings) if (b.row === 1) env.dripSpots.push([b.cx, 2.85, b.z1 + 1.5, b.w * 0.6, 0.2]);
  for (const [x, z, yaw] of L.busStops || []) env.dripSpots.push([x + Math.sin(yaw) * 0.6, 2.5, z + Math.cos(yaw) * 0.6, 3.0, 0.2]);
  const input = timed('createInput', () => createInput(canvas));
  const hud = timed('createHud', () => createHud(L, town.map.canvas, renderer, key.map.canvas, reserve.map.canvas, palisade.map.canvas));
  districts.paintMap(hud.mapBase);
  if (perf.on) hud.togglePerf(true);    // ?perf in the URL: the frame-time panel from the start (app/perf.js)
  // the old town's street doors: the five places' entrances (city.js builds them on the building's centre line) and
  // the shopfront doors the venues there use (layout.js VENUE_DEFS along)
  for (const k in L.places) { const p = L.places[k]; p.nx = 0; p.nz = 1; DOORS.push({ what: p.name + ' entrance', x: p.b.cx, z: p.b.z1 }); }
  for (const k in L.venues) { const p = L.venues[k]; if (p.isle !== 'key' && !p.hidden && !p.b.service) DOORS.push({ what: p.name + ' shopfront door', x: p.b.cx + p.along, z: p.b.z1 }); }
  const motes = timed('createMotes', () => createMotes(scene, L, camera, env));
  // graphics quality and High's shadows / environment light (app/renderer.js)
  timed('gpu.lighting', () => gpu.lighting(scene, env, ocean, L));
  const roads = timed('makeRoads', () => makeRoads());
  const signals = timed('buildSignals', () => buildSignals(scene, roads, city.bodyMat, L.props));
  timed('L.props.build', () => L.props.build());
  // dev builds: nothing may stand on a carriageway
  if (typeof __DEV__ !== 'undefined' && __DEV__) { const bad = propsOnRoad(L); if (bad.length) console.error('PROPS ON THE ROAD', bad); else console.info('prop placement OK: nothing on the carriageways'); const bb = checkBeach(L); if (bb.length) console.error('PROPS IN A BEACH EXCLUSION ZONE', bb); else console.info('beach OK: the court, paths, ramp, lifeguard spots and wet sand are clear'); }
  const grid = timed('createGrid', () => createGrid(14));


  Object.assign(game, {
    titleFocus, mode: 'foot', paused: false, perf, vehicle: null, started: false,
    input, hud, audio, music, env, vehicles, player, L, cam, camera, renderer, scene, fx, R: roads, grid, wanted: 0, busy: null, districts, adaptive, bloom, motes, quality, ocean,
    city, parkWorld, palisadeWorld, lantern, focus: () => (game.vehicle ? game.vehicle : player.pos), shadows: gpu.shadows, envLight: gpu.envLight,
    heading: () => (game.vehicle ? game.vehicle.yaw : player.yaw),
  });
  gpu.onResize = () => game.hud.resize();
  await progress(0.84, 'FILLING THE STREETS…');
  const traffic = game.traffic = timed('createTraffic', () => createTraffic(roads, vehicles, grid, game));
  const peds = game.peds = timed('createPeds', () => createPeds(scene, roads, grid, game));
  game.life = createLifeClock(game);
  const animals = game.animals = timed('createAnimals', () => createAnimals(scene, game));
  const loose = game.loose = timed('createLoose', () => createLoose(scene, game, city, fx, audio));
  game.persist = () => { if (!game.arrivalHold) saves.persist(); };
  const cut = game.cut = timed('createDirector', () => createDirector(camera, game));
  const rules = game.rules = timed('createRules', () => createRules(game, scene));
  const damage = game.damage = timed('createDamage', () => createDamage(game));
  const places = game.places = timed('createPlaces', () => createPlaces(game, scene, camera));
  const venues = game.venues = timed('createVenues', () => createVenues(game));
  // homes and the estate agencies (game/homes.js); the street doors and the houseboat (world/homefronts.js)
  const homes = game.homes = timed('createHomes', () => createHomes(game));
  const fronts = game.fronts = timed('buildHomeFronts', () => buildHomeFronts(L, city.group, keyCity.group));
  const story = game.story = timed('createStory', () => createStory(game, scene));
  const act = game.act = timed('createActivity', () => createActivity(game));
  const eat = game.eat = timed('createEat', () => createEat(game));
  const combat = game.combat = timed('createCombat', () => createCombat(game, scene));
  const events = game.events = timed('createEvents', () => createEvents(game, scene));
  const pursuit = game.pursuit = timed('createPursuit', () => createPursuit(game, scene));
  const parking = game.parking = timed('createParking', () => createParking(game));
  for (const h of homes.HOMES) if (h.bay) for (let i = parking.slots.length - 1; i >= 0; i--) { const q = parking.slots[i]; if (Math.hypot(q.x - h.bay.x, q.z - h.bay.z) < 6) parking.slots.splice(i, 1); }
  const heatHint = timed('createHeatHint', () => createHeatHint(game));
  const roofs = game.roofs = timed('createRooftops', () => createRooftops(game));
  const stunts = game.stunts = timed('createStunts', () => createStunts(game));
  const cine = game.cine = timed('createCinematic', () => createCinematic(game));
  // the Solstice Spire: the lift to its roof terrace, the guests, the bar, waiting for the sunset
  const spire = game.spire = timed('createSpire', () => createSpire(game, scene));
  vehicles.onNoLand = () => spire.noLand();
  // Starlight Pier: the wheel ride, the candy stand, the pier crowd, its music
  const pier = game.pier = timed('createPier', () => createPier(game, scene));
  // the distant fireworks over the bay, every third night (world/fireworks.js)
  const fireworks = game.fireworks = timed('createFireworks', () => createFireworks(game, scene));
  // Marmalade, the cat on the windowsill in the midtown alley
  const cat = game.cat = timed('createCat', () => createCat(game, scene));
  // the Cherry Dream Tree in Fernwood Park: E by the trunk picks a pair of cherries
  const cherry = game.cherry = timed('createCherryTree', () => createCherryTree(game));
  // Otis's Neon Yard at Tradewind Docks: breakers, Otis Vane, custom home signs
  const neonYard = game.neonYard = timed('createNeonYard', () => createNeonYard(game));
  // a second helicopter waits on the Glasswater Tower helipad downtown
  const padT = L.key.buildings.find((b) => b.name === 'Glasswater Tower');
  timed('vehicles.spawnHeli', () => vehicles.spawnHeli(padT.pad.x, padT.pad.z, Math.PI / 2, 1, padT.roofY));
  // the sea: swimming, everything under the surface, sea life, sinking vehicles
  const sea = game.sea = timed('createUnderwater', () => createUnderwater(scene, camera, sky, ocean, env, game));
  const swim = game.swim = timed('createSwim', () => createSwim(game));
  const marine = game.marine = timed('createMarine', () => createMarine(scene, game, sea));
  const sinking = game.sinking = timed('createSinking', () => createSinking(game));
  // boats and jet skis: the dealer's craft, your berths, the rentals, the bay's traffic, the wakes and spray
  const boats = game.boats = timed('createBoats', () => createBoats(game, scene));
  districts.attach(game);
  // Sawgrass Key: the wildlife (actors/parkfauna.js), Ranger Sunny, the tower, the camera and album, the slalom (game/park.js)
  const fauna = game.fauna = timed('createParkFauna', () => createParkFauna(scene, game, parkWorld));
  game.palisadeFauna = timed('createPalisadeFauna', () => createPalisadeFauna(scene, game, palisadeWorld));
  const park = game.park = timed('createPark', () => createPark(game, scene, parkWorld, fauna));
  game.palisade = timed('createPalisade', () => createPalisade(game));
  game.tidewell = timed('createTidewell', () => createTidewell(game, districts.byName.tidewell));
  // Act II's props, cast, scenes and perks (game/jobs2.js) dress systems made above
  timed('story.init', () => story.init());
  // the GPS (game/gps.js: the waypoint, the route, the chevrons, the chip) and the full-screen map (ui/bigmap.js, M)
  const gps = game.gps = timed('createGps', () => createGps(game, scene));
  const bigmap = game.bigmap = timed('createBigMap', () => createBigMap(game));
  // indoors the camera renders layer 1 only: the room, the courier, the rings and the lights
  scene.traverse((o) => { if (o.isLight) o.layers.enable(1); });
  sky.mesh.layers.enable(2);                  // the villa's courtyard: only the sky behind the room
  player.model.root.traverse((o) => o.layers.enable(1)); player.shadow.layers.enable(1);
  const cheats = timed('createCheats', () => createCheats(game));
  game.cheats = cheats;
  const touch = game.touch = timed('createTouch', () => createTouch(game));
  timed('bindSaveUI', () => bindSaveUI(game, saves));
  const me = { x: 0, z: 0, isPed: true, isPlayer: true };
  game.scene = scene;
  vehicles.eye = camera.position;
  // under an awning or a shelter (the rain sound drums on the canopy): the shopfronts of the back streets, the hotel
  // canopies, the bus shelters
  const covers = [];
  for (const b of L.buildings) if (b.row !== 2) covers.push([b.x0 + 1, b.x1 - 1, b.z1, b.z1 + (b.row > 0 ? 2.6 : 3.4)]);
  for (const [x, z] of L.busStops || []) covers.push([x - 1.7, x + 1.7, z - 0.9, z + 0.9]);
  const underCover = (p) => p.y < 2.2 && covers.some((c) => p.x > c[0] && p.x < c[1] && p.z > c[2] && p.z < c[3]);
  game.underCover = underCover;

  function interact() {
    const v = game.vehicle;
    if (game.busy) return;
    if (boats.interact()) return;          // boats: the helm, boarding, the rentals, climbing aboard, stepping ashore
    if (park.interact()) return;           // Sawgrass Key: Ranger Sunny, the firewatch tower and its telescope
    if (!v && swim.wet) { swim.interact(); return; }
    if (act.mode) { act.toggle(); return; }
    if (game.inside) { places.use(); return; }
    if (!v && spire.on && spire.use()) return;
    if (!v && pier.use()) return;
    if (!v && cat.canPat() && cat.pat()) { story.onPat(); return; }
    if (!v && cherry.canPick() && cherry.pick()) return;
    if (!v && neonYard.interact()) return;
    if (game.palisade && game.palisade.interact()) return;
    if (game.tidewell.interact()) return;
    if (v) {
      // what it stands on: a heli's landing floor, a ground vehicle's surface (a roof, a deck, the causeway's arched span)
      const floor = v.floor || (v.kind !== 'heli' ? v.gy : 0) || 0;
      if (v.kind === 'heli' && v.y - floor > 0.6) { hud.toast('LAND FIRST', 'HOLD C TO DESCEND'); return; }
      const dry = onLand(v.x, v.z) || floor > 0.3;
      if (v.kind === 'heli' && !dry) { hud.toast('NOWHERE TO STAND', 'FLY BACK OVER LAND FIRST'); return; }
      v.driven = false;
      // step out beside it, on whatever it stands on (a roof, a deck); if that side is off the edge, try the other
      const side = (v.spec && v.kind === 'car' ? Math.max(v.radius, v.spec.w / 2 + 0.55) : v.radius) + 1.1;
      // (ground beside it: up to 2.6 m above the car's floor, so an uphill side on a hillside counts as ground
      // instead of dropping her through the hill to whatever lies below; a side more than 1.8 m below is an edge)
      const at = (x, z) => L.surf.at(x, z, floor > 0.3 ? floor + 2.6 : 1.2);
      const bad = (x, z) => floor > 0.3 && at(x, z) < floor - 1.8;
      let px = v.x + Math.cos(v.yaw) * side, pz = v.z - Math.sin(v.yaw) * side;
      if (bad(px, pz)) { px = v.x - Math.cos(v.yaw) * side; pz = v.z + Math.sin(v.yaw) * side; }
      if (bad(px, pz)) { const bk = Math.max(v.radius, (v.len || 0) / 2) + 1.6; px = v.x - Math.sin(v.yaw) * bk; pz = v.z - Math.cos(v.yaw) * bk; }
      player.pos.set(px, at(px, pz), pz);
      if (player.pos.y < 0.3) pushOutSolids(player.pos, 0.6, L.solids, 2);   // (core/util.js: only the boxes near her)
      clampToWorld(player.pos, 0.6);
      player.vel.set(0, 0, 0); player.vy = 0; player.yaw = v.yaw; player.fallFrom = player.pos.y;
      player.setHidden(false);
      game.vehicle = null; game.mode = 'foot';
      audio.thud(0.25);
    } else {
      const n = vehicles.nearest(player.pos);
      if (!n || n.jacking) return;
      if (n.ai) { rules.startJack(n); return; }
      n.driven = true; game.vehicle = n; game.mode = n.kind;
      player.setHidden(n.kind !== 'bike');
      audio.thud(0.3);
    }
  }
  const fire = () => { if (game.mode === 'tank') vehicles.fire(); };

  // a tap or click during a scene: finish the line, then move on
  canvas.addEventListener('click', () => { if (input.enabled && game.busy === BUSY.CUT) cut.next(); });
  input.onKey = (e) => {
    // the full-screen map takes every key while it is open (pan, zoom, route, close)
    if (bigmap.open) { bigmap.key(e); return; }
    if (game.busy === BUSY.CUT) {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') cut.next();
      else if (e.code === 'KeyX' || e.code === 'Escape') cut.skip();
      return;
    }
    // Sawgrass Key: the camera (B), the album (L), the telescope; the album and the viewfinder take every key
    if (park.key(e)) return;
    if (game.palisade && game.palisade.key(e)) return;
    // riding the Starlight Wheel: its own keys (look, wait, skip, step out); the music and time keys still work
    if (game.busy === BUSY.RIDE) { if (pier.key(e) !== 'pass') return; }
    if (game.busy === BUSY.SHOP) { places.key(e); return; }
    if (game.busy === BUSY.ARCADE) { venues.key(e); return; }
    if (game.busy === BUSY.FAIL) { story.key(e); return; }
    // weapons: 1-5 pick one (when not dancing), Q cycles (and holsters)
    const wd = /^(Digit|Numpad)([1-5])$/.exec(e.code);
    // seated on the Solstice Terrace: 1 waits for the sunset, 2 for the night
    if (wd && spire.seated && !game.busy && !cheats.open && (wd[2] === '1' || wd[2] === '2')) { spire.wait(wd[2] === '1' ? 'sunset' : 'night'); return; }
    if (wd && homes.seatedView() && !game.busy && !cheats.open && (wd[2] === '1' || wd[2] === '2')) { homes.wait(wd[2] === '1' ? 'sunset' : 'night'); return; }
    if (wd && boats.seatedView() && !game.busy && !cheats.open && (wd[2] === '1' || wd[2] === '2')) { boats.wait(wd[2] === '1' ? 'sunset' : 'night'); return; }
    if (wd && (wd[2] === '1' || wd[2] === '2') && game.tidewell.waitFor(wd[2] === '1' ? 'sunset' : 'night')) return;
    if (wd && !act.dancing && game.started && !game.busy && !cheats.open) { combat.select(+wd[2]); return; }
    // dancing: 1-8 pick a move and hit the beat, arrows step through the moves
    if (act.dancing && !game.busy) {
      const d = /^(Digit|Numpad)([1-8])$/.exec(e.code);
      if (d) { act.press(+d[2] - 1); return; }
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { act.press(act.move + (e.code === 'ArrowRight' ? 1 : -1)); return; }
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { act.press(act.move); return; }
    }
    switch (e.code) {
      case 'BracketLeft': case 'BracketRight': { const sp = env.stepSpeed(e.code === 'BracketLeft' ? -1 : 1); hud.toast(sp ? `TIME ×${sp}` : 'TIME FROZEN', sp ? `ONE GAME MINUTE = ${+(1 / sp).toFixed(2)} S` : 'THE CLOCK IS STOPPED'); break; }
      case 'Backquote': case 'KeyT': e.preventDefault(); cheats.toggle(true); break;
      case 'KeyE': interact(); break;
      case 'KeyF': if (game.mode === 'tank') fire(); else if (game.started && !game.busy && !cheats.open && !game.tidewell.alternate()) act.toggle(); break;
      case 'KeyN': hud.toast('TIME SKIP', 'FAST-FORWARDING TO ' + env.cycle().replace('GOLDEN', 'GOLDEN HOUR')); break;
      // M (or Tab): the full-screen map; Shift+M mutes everything (the ♪ button, top right, switches the music)
      case 'KeyM': case 'Tab':
        if (e.preventDefault) e.preventDefault();
        if (e.shiftKey && e.code === 'KeyM') { toggleMute(); break; }
        if (game.started && !cheats.open && !bigmap.toggle() && !bigmap.open) hud.toast('NO MAP RIGHT NOW', 'FINISH WHAT YOU ARE DOING FIRST');
        break;
      // J: the GPS to the current objective (the story's star, else the nearest side job)
      case 'KeyJ': if (game.started && !cheats.open) gps.toObjective(); break;
      case 'KeyP': hud.togglePerf(); break;
      // headlights: high beam / low beam in your car (vehicles.js, world/headlamps.js)
      case 'KeyH': if (game.vehicle && game.vehicle.kind === 'car' && game.started && !game.busy) { vehicles.highBeam = !vehicles.highBeam; hud.toast(vehicles.highBeam ? 'HIGH BEAM' : 'LOW BEAM', 'H SWITCHES THE HEADLIGHTS'); } break;
      case 'F3': if (e.preventDefault) e.preventDefault(); hud.togglePerf(); break;
      case 'KeyK': if (game.started && !game.busy && !cheats.open && !cine.start()) hud.toast('CINEMATIC MODE', 'NOT AVAILABLE INDOORS OR IN A SCENE'); break;
      case 'KeyV': hud.toast('CAMERA', cam.cycleView().name); break;
      case 'KeyQ': if (game.started && !game.busy && !cheats.open) combat.cycle(1); break;
    }
  };

  await progress(0.92, 'SWITCHING ON THE NEON…');
  const ctl = { move: 0, strafe: 0, sprint: false, jump: false, throttle: 0, steer: 0, hand: false, up: false, down: false };
  // the touch top bar's music button shows whether the street music is on
  const syncMusicBtn = () => { const b = $('bmute'); if (b) { b.classList.toggle('off', !audio.streetOn); b.setAttribute('aria-pressed', String(audio.streetOn)); } };
  audio.onAutoOff = () => { syncMusicBtn(); hud.toast('MUSIC OFF', 'TAP ♪ (TOP RIGHT) TO TURN IT BACK ON'); };
  // the ♪ button (top right, ui/touch.js): music on / off; right-click or a long press (or Shift+M): all sound
  function toggleMusic() {
    const r = audio.toggleMusic(); syncMusicBtn();
    if (r === 'off') hud.toast('MUSIC OFF', 'SOUND EFFECTS STAY ON · ♪ (TOP RIGHT) TURNS IT BACK ON');
    else hud.toast('MUSIC ON', r === 'street' ? 'THE STREET MUSIC IS BACK · ♪ AGAIN SWITCHES ALL MUSIC OFF' : 'STREET AND INDOOR THEMES · ♪ TO SWITCH OFF');
  }
  function toggleMute() { hud.toast(audio.toggleMute() ? 'ALL SOUND OFF' : 'ALL SOUND ON', 'SHIFT+M OR RIGHT-CLICK ♪ · ♪ ALONE SWITCHES THE MUSIC'); }
  game.toggleMusic = toggleMusic; game.toggleMute = toggleMute;
  // a click or tap on the minimap opens the full map
  $('mapwrap').addEventListener('click', (e) => { e.stopPropagation(); if (input.enabled && !bigmap.open) bigmap.toggle(); });
  $('mapwrap').addEventListener('pointerdown', (e) => e.stopPropagation());
  syncMusicBtn();
  // the player's named mode (game/playerState.js), the key hints, the audio mix and the frame loop (app/)
  const state = game.state = timed('createPlayerState', () => createPlayerState(game));
  const hints = timed('createHints', () => createHints(game));
  const mixer = timed('createAudioMixer', () => createAudioMixer(game, { underCover, state }));
  timed('gpu.world', () => gpu.world({ game, player, sky, env, scene, camera }));
  game.progressive = progressive(game, gpu, full);
  const loop = timed('createLoop', () => createLoop(game, { gpu, signals, cockpit, keyCity, horizon, heatHint, hints, mixer, state, ctl, me, fire }));
  // the debug API (window.__neon, game.debug): build.mjs decides (__DEBUG_API__: 2 always, 1 with ?debug in the URL,
  // 0 left out of the bundle); the shipped dist has it for now, the automated checks use it
  if (__DEBUG_API__ === 2 || (__DEBUG_API__ === 1 && (__DEV__ || location.search.includes('debug')))) timed('installDebug', () => {
    installDebug(game, { gpu, interact, underCover, mixer, heatHint, state, sky, keyCity });
    const snapshot = game.debug.mem;
    game.debug.mem = () => {
      const report = snapshot();
      // Keep the original additive totals. For roots outside the four legacy slots,
      // ask the same inventory for their exclusive resources in a separate view.
      report.regions = {};
      for (const { region, d } of entries) {
        report.regions[region.district] = report.groups[region.memory] ??
          memory({ ...game, city: d }, keyCity).groups.oldTown;
      }
      return report;
    };
  });
  // what casts and receives the sun's shadow on High, and the blob shadows that fade while it is on (app/renderer.js)
  timed('gpu.tagScene', () => gpu.tagScene(scene));
  // compile shaders + draw one frame behind the title card before declaring ready
  env.update(0);
  horizon.update(env);
  cam.snap(titleFocus);
  cam.update(0.016, input, 'foot', titleFocus, player.yaw, 0, fx, 0);
  sea.warm(true); marine.warm(true);
  // Compile registered materials against the same lighting as their first draw.
  const staged = districts.areas.filter(a => a.steps).map(a => a.group);
  timed('reserveGroups', () => gpu.reserveGroups(staged));
  const roots = [scene, ...staged];
  await progress(0.96, 'COMPILING THE NEON…');
  const parallel = renderer.compileAsync && renderer.extensions.has('KHR_parallel_shader_compile');
  const compiled = begin(parallel ? 'compileAsync' : 'compile');
  gpu.prepareCompile();
  try {
    const post = bloom.on && bloom.warm(parallel);
    if (parallel) await Promise.all([...roots.map(root => renderer.compileAsync(root, camera, scene)), post]);
    else for (const root of roots) renderer.compile(root, camera, scene);
  } catch (e) {
    timed('compileFallback', () => { for (const root of roots) renderer.compile(root, camera, scene); });
  }
  finally { gpu.finishCompile(); compiled(); }
  sea.warm(false); marine.warm(false);
  districts.update(camera);
  timed('gpu.draw', () => gpu.draw());                                 // warms the bloom shaders too
  adaptive.reset();
  await progress(1, 'READY');
  timed('loop.start', () => loop.start());

  gpu.hooks.lost = () => {
    loop.stop(); input.clearKeys();
    try { game.persist(); } catch (e) { /* saves.js decides whether this is a clean moment */ }
    audio.suspend();
  };
  gpu.hooks.restored = () => {
    // three.js re-creates its GL state and re-uploads buffers and textures on its own; draw one frame to prove it
    try {
      gpu.restore();
      loop.resetClock(); gpu.redraw = true;
      if (!document.hidden && !loop.running) loop.start();
      if (game.started && !game.paused) audio.resume();
    } catch (err) { console.error(err); location.reload(); }   // the autosave brings you back through CONTINUE
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { loop.stop(); audio.suspend(); music.update(0, true, true); input.clearKeys(); }
    else if (!loop.running && !gpu.lost) { loop.resetClock(); adaptive.reset(); loop.start(); if (game.started && !game.paused) audio.resume(); }
  });

  const title = $('title'), go = $('go'), newg = $('newg'), conf = $('newconf'), sumry = $('sumry');
  $('bar').hidden = true; $('status').hidden = true; go.hidden = false; $('keys').hidden = false; $('tkeys').hidden = false; $('ctlpick').hidden = false;
  // a save on this device: CONTINUE (with where you were) or NEW GAME (asks first: it wipes the save)
  if (saves.has) {
    go.textContent = 'CONTINUE';
    sumry.innerHTML = '';
    const b = document.createElement('b'); b.textContent = saves.summary();
    const i = document.createElement('i'); i.textContent = saves.ago();
    sumry.append(b, i); sumry.hidden = false; newg.hidden = false;
  }
  const start = (how = saves.has ? 'continue' : 'new') => {
    if (game.started) return;
    touch.save();
    game.started = true;
    audio.start();
    cam.yaw = Math.PI / 2; cam.pitch = 0.2;
    cheats.parkHeli();
    title.classList.add('out');
    setTimeout(() => { title.hidden = true; }, 700);
    hud.show();
    if (how === 'continue') {
      const r = saves.resume();
      gps.restore();
      hud.toast('PROGRESS RESTORED', r.where === 'vehicle' ? 'RIGHT WHERE YOU PARKED IT' : r.where === 'boat' ? 'ABOARD YOUR BOAT' : r.where.startsWith('door') ? 'OUTSIDE WHERE YOU LEFT OFF' : saves.summary());
      if (!saves.storage) setTimeout(() => saves.warnOnce(), 3200);
    } else {
      hud.toast('HELICOPTER PARKED NEARBY', input.touchMode ? 'WALK UP AND TAP E · CODES: TAP CODES' : 'WALK UP AND PRESS E · CODES: PRESS T');
      // the local news: the causeway is open again (once the helicopter toast has had its turn)
      setTimeout(() => hud.toast('WAVE 86 NEWS: HALCYON CAUSEWAY REOPENS', 'STORM REPAIRS DONE · SOLANO KEY IS A SHORT DRIVE WEST'), 3200);
      if (!saves.storage) setTimeout(() => saves.warnOnce(), 6400);
    }
    input.enabled = true;
    game.progressive.guard();
    go.blur();
  };
  const askNew = (on) => { conf.hidden = !on; go.hidden = on; newg.hidden = on; if (on) $('newyes').focus({ preventScroll: true }); else go.focus({ preventScroll: true }); };
  newg.addEventListener('click', (e) => { e.stopPropagation(); askNew(true); });
  $('newno').addEventListener('click', (e) => { e.stopPropagation(); askNew(false); });
  $('newyes').addEventListener('click', (e) => { e.stopPropagation(); saves.newGame(); sumry.hidden = true; conf.hidden = true; start('new'); });
  go.addEventListener('click', (e) => { e.stopPropagation(); start(); });
  title.addEventListener('click', (e) => { if (!e.target.closest('#ctlpick,#tlinks,#newg,#newconf,#sumry') && conf.hidden) start(); });
  go.focus({ preventScroll: true });
  ready();
}

boot().catch((err) => {
  console.error(err);
  $('status').textContent = 'SOMETHING WENT WRONG — SEE THE CONSOLE';
});

