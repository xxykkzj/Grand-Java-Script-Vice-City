import { PHOTO_SPOTS } from '../game/palisadeAlbum.js';
import { tidewellCameraPins } from '../game/park.js';
import { TIDEWELL_COUNTERS } from '../game/tidewell.js';
// The full-screen map (M, the MAP button, or a click / tap on the minimap): an 80s neon street map of the whole
// coast (the old town, Solano Key, Sawgrass Key and the water between) drawn from the minimap's painted ground layer
// (ui/hud.js, 1 px a metre) with crisp vector roads, buildings, piers, the causeway and the trestle on top, names,
// and an icon for everything worth finding. The game is paused while it is open (game.paused: the 3D frame is drawn
// once and left), and it only redraws when something changes.
//   pan: drag, the arrow keys or W A S D · zoom: the wheel, a pinch, + / - · C: back to you
//   click / tap: a waypoint there (on an icon: at the icon, with its card); click the pin again to clear it
//   J (or G here): a route to the current objective · X / Delete: clear · M or Esc: close
//   hover an icon (mouse): its card (name, what is there, opening hours where it has them)
//   Tab to search, then use the arrow keys or tap a result to open its card
//   the legend's buttons switch whole categories on and off (remembered on this device)
import { localLabel, localText, t } from '../i18n/i18n.js';
import { resolveAddress } from '../world/addressZones.js';
import * as catalog from 'i18n:zh';
import { ROAD_RECTS, PIER, CAUSEWAY, KEY, MPIER, APIER, HX, HZ } from '../world/layout.js';
import { PARK, BRIDGE, PROAD, PLAZA, CARPARK, OUTPOST, TOWER, SPRING, SANDBAR, ENTRANCE, BW, PARK_DOCK } from '../world/park.js';
import { VIADUCT, JETTY, HELIPAD, LANDMARKS as P_LANDMARKS } from '../world/palisade.js';
import { drawLinks, LANTERN_KEY } from '../world/links.js';
import { CHERRY_TREE, KH, KV } from '../world/key.js';
import { WHEEL } from '../world/pier.js';
import { HOMES } from '../game/homes.js';
import { BERTHS } from '../vehicles/boatmodels.js';
import { LANDMARKS } from '../game/story.js';
import { navGrid } from '../game/nav.js';
import { TIDEWELL } from '../world/tidewell.js';

const $ = (id) => document.getElementById(id);
const CATS = [
  { id: 'place', label: 'PLACES', color: '#ff3fb4' },
  { id: 'shop', label: 'SHOPS', color: '#ffe178' },
  { id: 'home', label: 'HOMES', color: '#7fe0ff' },
  { id: 'boat', label: 'BOATS', color: '#27d8cf' },
  { id: 'service', label: 'SERVICES', color: '#8dffb0' },
  { id: 'sight', label: 'SIGHTS', color: '#ffd166' },
  { id: 'stunt', label: 'STUNTS & ROOFS', color: '#ff8a3d' },
  { id: 'job', label: 'JOBS', color: '#ffe14a' },
  { id: 'police', label: 'PATROL', color: '#ff3a4a' },
];
const CATK = 'neon-coast-mapcats';
const NEAREST_SHOPS = [
  { type: 'sparks', label: 'NEAREST FIREWORKS' },
  { type: 'sparks', label: 'NEAREST TOY BLASTERS' },
  { type: 'clothes', label: 'NEAREST CLOTHES' },
  { type: 'food', label: 'NEAREST FOOD' },
  { type: 'sale', label: 'NEAREST HOMES FOR SALE' },
  { type: 'rental', label: 'NEAREST BOAT RENTAL' },
];
// what is inside each place you can walk into (README "Places you can walk into")
const DESC = {
  bar: ["Dee's bar. Story scenes, and timed odd jobs at the counter (E)."],
  club: ['DJ Kilowatt, a light-tile dance floor (F to dance), the booth lounge and the bar.'],
  wear: ['Eleven looks to try on and buy on the podium.'],
  mart: ["Gus's corner store: soda, hot dogs, candy bars.", 'OPEN 24 HOURS'],
  arms: ["Zizi's neon blasters, ammo and firework bangs."],
  diner: ['Dot serves meals and milkshakes; a jukebox, booths to sit in.'],
  kiosk: ['Smoothies, soft serve and coconuts.', '7:00 TILL 20:00'],
  candy: ['Cotton candy and treats on Starlight Pier.', '10:00 TILL 0:30'],
  arcade: ['Eight cabinets, pinball and Skate Surge ($1 a go).'],
  motel: ['Room 7: sleep till morning or golden hour, or just save.'],
  mall: ["The atrium fountain, Kiki's pretzel cart; the escalator up to Velvet Rope Couture."],
  boutique: ['Formal wear upstairs in the Galleria (take the escalator).'],
  lounge: ['Birdie\'s jazz and country bar under Tidewater Records: drinks, a stage, the jukebox.'],
  spire: ['Leo at the concierge desk; the lift up to the Solstice Terrace, floor 33.'],
  barber: ['Dolly\'s chair: a new cut, colour or facial hair.'],
  realty: ['Brenda Shore sells homes on the coast (listings, tours, keys).'],
  estates: ['Vaughn Castellane sells homes on the coast (listings, tours, keys).'],
  boats: ['Marisol: runabouts, water scooters, a sport boat, a motor yacht and the airboat. Test rides.'],
  bait: ["Cap'n Rudy: the snorkel vest, Tackle Trivia, saltwater taffy."],
};
const CONNECTIONS = new Set(['O9', 'P1', 'S1', 'L3', 'L4', 'L5', 'L6', 'L7']);
const MAJOR_AREAS = new Set(['O6', 'K2', 'K3', 'K4', 'K5', 'K9', 'K10', 'P2', 'P3', 'P5', 'S9']);
const STRIPS = new Set(['O4', 'O5', 'K6', ...CONNECTIONS]);
const MAP_NAMES = [
  ['bay', 'THE BAY', -390, -260, 0], ['sea', 'OPEN SEA', -300, 560, 0], ['islet', 'LANTERN KEY', 520, 360, 1],
  ['back1', 'BACK AVENUE 1', -50, -4, 2], ['back2', 'BACK AVENUE 2', -50, -68, 2],
  ['parkRoad', 'PARK ROAD', -880, 330, 2], ['summitLoop', 'SUMMIT LOOP', 766, -15, 2],
  ...KH.filter(h => h.name !== 'Halcyon Avenue').map(h => [h.name, h.name, (h.x0 + h.x1) / 2, h.z, 2]),
  ...KV.filter(v => v.name !== 'Mango Grove').map(v => [v.name, v.name, v.x, (v.z0 + v.z1) / 2, 2]),
];
const PHOTO_PINS = [...PHOTO_SPOTS, ...tidewellCameraPins];
const ICON_ORDER = ['sight', 'stunt', 'service', 'boat', 'home', 'place', 'shop', 'police', 'job'];
const zh = Object.values(catalog)[0];
const searchKey = text => text.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');

const WALK = [
  { anchorId: 'O1', label: 'Back Bay', desc: 'Follow the pink arrows to Coral Beach. Take the central return and head south on the west sidewalk. Use the crossings at Back Avenue 2, Back Avenue 1 and Lumina Boulevard, then walk through The Promenade to the sand.' },
  { anchorId: 'O6', label: 'Coral Beach', desc: 'Follow the Back Bay signs north. Take the central boardwalk through The Promenade, then use the west-side crossings at Lumina Boulevard, Back Avenue 1 and Back Avenue 2. Turn west at the rear walk.' },
];

function mapAnchors(districts) {
  const anchors = new Map();
  for (const { region } of districts) {
    for (const place of [region, ...region.neighbourhoods]) {
      const { id, name, map, aliases } = place;
      const district = place === region;
      const level = district || CONNECTIONS.has(id) ? 0 : MAJOR_AREAS.has(id) ? 1 : 2;
      anchors.set(id, { id, name, aliases, point: map.anchor, district, level, leader: STRIPS.has(id) });
    }
  }
  for (const [id, name, x, z, level] of MAP_NAMES) {
    if (id === 'islet' && !anchors.has('L')) continue;
    anchors.set(id, { id, name, point: [x, z], level, leader: level === 2 });
  }
  return anchors;
}

export function createBigMap(game) {
  const { L, hud, input, audio, gps } = game;
  const root = $('bigmap'), cv = $('bmc'), ctx = cv.getContext('2d'), card = $('bmcard'), leg = $('bmleg'), stat = $('bmstat');
  const head = $('bmhead');
  const base = hud.mapBase;
  const anchors = mapAnchors(game.districts.entries);
  const quayAnchors = new Map(base.halcyonBanks.flatMap(({ main, shoulder, stub, zones }) => [
    [zones[0], [(main.x0 + main.x1) / 2, (main.z0 + stub.z0) / 2]],
    [zones[1], [(shoulder.x0 + shoulder.x1) / 2, (stub.z1 + main.z1) / 2]],
  ]));
  const view = { x: -300, z: 60, k: 1 };
  let open = false, dirty = true, raf = 0, W = 0, H = 0, dpr = 1, lastT = 0, lastDraw = 0, hover = null, pois = [];
  let selected = null, displayed = null, searchEntries = [], returnFocus = null;
  let on = {};
  try { on = JSON.parse(localStorage.getItem(CATK) || '{}') || {}; } catch (e) { on = {}; }
  for (const c of CATS) if (typeof on[c.id] !== 'boolean') on[c.id] = true;

  // ---- the legend: one toggle per category
  leg.textContent = '';
  for (const c of CATS) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.cat = c.id;
    const sw = document.createElement('i'); sw.style.background = c.color;
    b.append(sw, localText(c.label));
    b.setAttribute('aria-pressed', String(on[c.id]));
    b.addEventListener('click', (e) => { e.stopPropagation(); on[c.id] = !on[c.id]; b.setAttribute('aria-pressed', String(on[c.id])); try { localStorage.setItem(CATK, JSON.stringify(on)); } catch (err) { /* private mode */ } dirty = true; });
    leg.appendChild(b);
  }

  const nearest = document.createElement('select');
  nearest.id = 'bmnearest';
  Object.assign(nearest.style, {
    pointerEvents: 'auto', color: 'var(--paper)', background: '#100a24',
    border: '1px solid #27e8ff', font: '800 11px var(--disp)', minHeight: '34px',
  });
  localLabel(nearest, 'GPS · FIND NEAREST');
  nearest.setAttribute('aria-keyshortcuts', 'N');
  const prompt = new Option('', '');
  prompt.disabled = true;
  prompt.append(localText('GPS · FIND NEAREST'));
  if (!input.touchMode) prompt.appendChild(document.createTextNode(' (N)'));
  nearest.appendChild(prompt);
  for (const { type, label } of NEAREST_SHOPS) {
    const option = new Option('', label);
    option.append(game.shopSigns.find((p) => p.type === type).glyph + ' · ', localText(label));
    nearest.appendChild(option);
  }
  nearest.selectedIndex = 0;
  $('bmobj').after(nearest);
  nearest.addEventListener('pointerdown', (e) => e.stopPropagation());
  nearest.addEventListener('change', () => {
    const label = nearest.value;
    nearest.selectedIndex = 0;
    const type = NEAREST_SHOPS.find((entry) => entry.label === label)?.type;
    if (!type) return;
    const f = gps.here();
    let best, distance = Infinity;
    for (const p of game.shopSigns) {
      if (p.type !== type) continue;
      const d = Math.hypot(f.x - p.x, f.z - p.z);
      if (d < distance) { best = p; distance = d; }
    }
    gps.set(best.x, best.z, label);
    hud.toast(label, best.name);
    view.x = best.x; view.z = best.z;
    clampView();
    const marker = pois.find((p) => p.shopKey === best.key);
    selectCard(marker);
    dirty = true;
  });

  // ---- what goes on the map (rebuilt when it opens: homes owned, the jobs, the patrol change)
  const P = (cat, x, z, name, desc, extra = {}) => ({ cat, x, z, name, desc, color: CATS.find((c) => c.id === cat).color, ...extra });
  function build() {
    const out = [];
    const [x, z] = anchors.get('O1').point;
    const beach = L.beach.walks.find(w => w.x === -15);
    const endpoints = [[x, z], [beach.x, beach.z1 + 2]];
    for (const [i, { anchorId, label, desc }] of WALK.entries()) {
      out.push(P('sight', ...endpoints[i], label, desc, { anchorId, walk: true, shape: 'diamond', color: '#ff3fb4' }));
    }
    for (const p of PHOTO_PINS) out.push(P('sight', p.x, p.z, p.name.toUpperCase() + ' PHOTO SPOT',
      input.touchMode ? 'TAP CAMERA OR ALBUM' : 'B RAISES THE CAMERA · L OPENS THE ALBUM', { shape: 'camera', color: '#ffe7b0' }));
    for (const q of [...Object.values(L.places), ...Object.values(L.venues)]) {
      if (q.home || game.shopSigns.some((p) => p.key === q.key)) continue;
      const d = DESC[q.key] || [''];
      let x = q.x, z = q.z;
      const door = q.up && (L.venues[q.up] || L.places[q.up]);
      if (door) { x = door.x + 9; z = door.z - 4; }
      out.push(P(q.key === 'boats' || q.key === 'bait' ? 'boat' : q.key === 'barber' || q.key === 'realty' || q.key === 'estates' ? 'service' : 'place', x, z, q.name, d[0], { hours: d[1] || '', shape: 'sq', color: q.color, key: q.key, door, big: true }));
    }
    // Shop destinations are independent of the private-berth labels below.
    for (const p of game.shopSigns) {
      const d = DESC[p.key] || [];
      out.push(P(p.type === 'rental' ? 'boat' : 'shop', p.x, p.z, p.name,
        p.type === 'rental' ? `$${p.fee} a go. E at the ring.` : d[0], {
        shape: 'shop', glyph: p.glyph, color: p.color, shopKey: p.key, hours: d[1] || '', big: true,
      }));
    }
    for (const h of HOMES) {
      const v = L.venues[h.id]; if (!v) continue;
      const own = game.homes && game.homes.owned(h.id);
      out.push(P('home', v.x, v.z, v.name, own ? 'YOURS. Walk into the ring to go home: sleep, shower, the wardrobe.' : `FOR SALE · $${game.homes.priceOf(h).toLocaleString('en-US')} · ask at Coral Keys Realty or Skyline Estates.`, { shape: 'house', dim: !own, hours: h.tier }));
    }
    for (const b of Object.values(BERTHS)) if ((game.save.boats || []).includes(b.id)) out.push(P('boat', b.ring.x, b.ring.z, b.label, 'Step into the ring on the marina pier to go aboard.', { shape: 'anchor' }));
    out.push(P('service', L.clinic.x, L.clinic.z, 'SEABREEZE CLINIC', 'Where you wake up after a knock-out (for a bill).', { shape: 'cross' }));
    out.push(P('service', L.station.x, L.station.z, 'COAST PATROL STATION', 'The patrol\'s base. Keep your nose clean round here.', { shape: 'shield', color: '#9fd8ff' }));
    const lm = (k) => LANDMARKS[k].at;
    out.push(P('sight', lm('AFTERGLOW BAR')[0] + 6, lm('AFTERGLOW BAR')[1] - 8, 'SOLSTICE TERRACE · FLOOR 33', 'The roof of the Spire: loungers, the Afterglow Bar, the sunset. Up by the lobby lift.', { shape: 'diamond', hours: 'GUESTS 6:00 TILL 2:00' }));
    out.push(P('sight', WHEEL.x, WHEEL.z, 'STARLIGHT WHEEL', 'The Ferris wheel at the end of Starlight Pier; rides, the candy stand.', { shape: 'diamond', hours: 'RIDES 9:00 TILL 2:00' }));
    out.push(P('sight', 40, 233, 'DRIFTWOOD PIER', 'The old pier off Coral Beach; water-scooter rentals at its foot.', { shape: 'diamond', anchorId: 'O7' }));
    out.push(P('sight', CHERRY_TREE.x, CHERRY_TREE.z, 'CHERRY DREAM TREE', 'Fernwood Park\'s cherry tree: E by the trunk picks a pair.', { shape: 'tree', color: '#ff9ad5' }));
    if (game.cat) out.push(P('sight', game.cat.spot.x, game.cat.spot.z, 'MARMALADE', 'The alley cat on her windowsill. Pat her (E).', { shape: 'cat', color: '#ffb05a' }));
    out.push(P('sight', L.key.stadium ? L.key.stadium.cx : -790, L.key.stadium ? L.key.stadium.cz : -100, 'SUNBOWL STADIUM', 'Home of the Stingrays.', { shape: 'diamond', anchorId: 'K2' }));
    out.push(P('sight', OUTPOST.x, OUTPOST.z, 'RANGER OUTPOST', 'Ranger Sunny\'s counter; the airboat and kayak dock behind it.', { shape: 'diamond', anchorId: 'S4' }));
    out.push(P('sight', TOWER.x, TOWER.z, 'FIREWATCH TOWER', 'Climb to the catwalk 16.7 m up; the telescope.', { shape: 'diamond', color: '#ff7a5a' }));
    out.push(P('sight', SPRING.x, SPRING.z, 'CRYSTAL SPRINGS', 'A deep clear spring up the spring run; the grotto, a relic chest.', { shape: 'diamond', color: '#5fe0ff', anchorId: 'S6' }));
    out.push(P('sight', SANDBAR.x, SANDBAR.z, 'PELICAN SANDBAR', 'Tide pools, crabs and a bonfire at night. By boat.', { shape: 'diamond', color: '#ffe7b0', anchorId: 'S7' }));
    out.push(P('sight', ENTRANCE.x, ENTRANCE.z, 'PARK ENTRANCE', 'Sawgrass Key National Park.', { shape: 'diamond', anchorId: 'S2' }));
    out.push(P('sight', (BW.xW + BW.xE) / 2, (BW.zN + BW.zS) / 2, 'CYPRESS BOARDWALK', 'A boardwalk loop over the cypress swamp.', { shape: 'diamond', anchorId: 'S3' }));
    out.push(P('sight', P_LANDMARKS.driveIn.x, P_LANDMARKS.driveIn.z, 'STARLITE DRIVE-IN', 'Terraced 80s outdoor cinema on the mid terrace.', { shape: 'diamond', color: '#ff7ac8', anchorId: 'P3' }));
    for (const c of game.palisade.courses) out.push(P('stunt', c.gates[0].x, c.gates[0].z, c.name, c.hint, { shape: 'diamond', color: '#ffe14a' }));
    out.push(P('sight', P_LANDMARKS.observatory.x, P_LANDMARKS.observatory.z, 'WAVE 86 FM OBSERVATORY', 'Art-Deco broadcast rotunda and radio mast on the summit.', { shape: 'diamond', color: '#27e8ff' }));
    if (anchors.has('L1')) out.push(P('place', LANTERN_KEY.diner.x, LANTERN_KEY.diner.z, 'LANTERN DINER', '', { shape: 'sq' }));
    if (anchors.has('T3')) {
      out.push(P('sight', ...TIDEWELL.anchors.tankDoor, 'TIDEWELL WATER TOWER', '', { shape: 'diamond' }));
      for (const [key, name, alias] of [
        ['twYard', 'TIDEWELL REPAIR YARD', 'TIDEWELL REPAIRS'],
        ['twMarket', 'TIDEWELL FISH EXCHANGE'],
        ['twCourt', 'FIRST LIGHT MOTOR COURT'],
        ['twWindow', 'TANK BURGER', 'TIDEWELL BURGER WINDOW'],
      ]) {
        const { x, z } = TIDEWELL_COUNTERS[key];
        out.push(P('service', x, z, name, '', { aliases: alias ? [alias, zh[alias]] : [], shape: 'sq' }));
      }
    }
    out.push(P('sight', 540, 170, 'SOUTH COVE JETTY', 'Boat landing and swim ladders below the limestone bluffs.', { shape: 'anchor', color: '#27d8cf' }));
    out.push(P('stunt', HELIPAD.x, HELIPAD.z, 'SUMMIT HELIPAD', '30 m cliffside helipad beside Wave 86 FM Observatory.', { shape: 'roof', color: '#ffd447' }));
    void PARK_DOCK;
    for (const r of game.stunts.discoveries) out.push(P('stunt', r.x, r.z, r.name, (game.save.stunts || []).includes(r.id) ? 'Stunt jump · FOUND' : 'Stunt jump · hit it fast and land in the zone', { shape: 'tri' }));
    for (const u of (game.roofs && game.roofs.ups) || []) if (!u.when || u.when()) out.push(P('stunt', u.x, u.z, (u.label || 'ROOF ACCESS').toUpperCase(), 'A street door that goes up (F).', { shape: 'roof' }));
    const pad = L.key.buildings.find((b) => b.name === 'Glasswater Tower');
    if (pad && pad.pad) out.push(P('stunt', pad.pad.x, pad.pad.z, 'GLASSWATER HELIPAD', 'A helicopter waits up here.', { shape: 'roof', color: '#ffd447' }));
    // jobs: the objective (a big star), the open side jobs (cyan stars)
    const st = game.story.starState();
    if (st.target) out.push(P('job', st.target[0], st.target[1], (game.mission && game.mission.title) || 'NEXT JOB', game.mission ? game.mission.text : 'The next job starts at this door.', { shape: 'star', big: true, obj: true }));
    const J = game.story.J;
    if (J) for (const q of J.sideOpen()) { const d0 = game.places.byKey(q.giver), d = d0 && d0.up ? game.places.byKey(d0.up) : d0; if (d) out.push(P('job', d.x + 3, d.z - 3, 'SIDE JOB · ' + q.title, q.blurb || 'A side job starts at this door.', { shape: 'star', color: '#9fe8ff' })); }
    // the patrol, when it is after you
    if (game.wanted > 0) {
      for (const v of game.vehicles.all()) if (v.police && !v.off && !v.sink) out.push(P('police', v.x, v.z, 'COAST PATROL', 'A patrol unit.', { shape: 'dot', small: true }));
      const tmp = []; if (game.pursuit) game.pursuit.blips(tmp);
      for (const b of tmp) out.push(P('police', b.x, b.z, 'PATROL AIR / TANK', 'Heavy pursuit.', { shape: 'dot' }));
    }
    return out;
  }

  // The searchable cards use the same live pins and atlas IDs as the painter.
  function indexCards() {
    const entries = new Map();
    const add = (p, names) => entries.set(p, [...new Set(names.filter(Boolean).map(searchKey))]);
    for (const p of pois) {
      add(p, [p.name, zh[p.name], zh[p.name.toUpperCase()], ...(p.aliases || [])]);
    }
    const registered = [...anchors.values()].filter(a => a.aliases && a.id !== 'L7');
    for (const a of registered) {
      const p = pois.find(p => p.anchorId === a.id) ||
        P('place', ...a.point, a.name, '', { anchorId: a.id, area: a.id !== 'S9' });
      add(p, [...(entries.get(p) || []), a.name, ...a.aliases]);
    }
    for (const a of anchors.values()) {
      if (a.aliases || a.id === 'islet') continue; // shared islet alias resolves to its two named places
      add(P('place', ...a.point, a.name, '', { anchorId: a.id }), [a.name, zh[a.name], zh[a.name.toUpperCase()]]);
    }
    if (anchors.has('T')) {
      const { streets, anchors: points } = TIDEWELL;
      for (const [name, point] of [['Main Street', points.westGate], ['Market Road', streets.market.pts[1]], ['Shift Loop', streets.loop.pts[1]]]) {
        add(P('place', ...point, name, ''), [name, zh[name]]);
      }
    }
    return [...entries].sort(([a], [b]) => Number(!!b.walk) - Number(!!a.walk) || a.name.localeCompare(b.name));
  }

  const finder = document.createElement('div');
  const search = document.createElement('input');
  const results = document.createElement('div');
  const resultStatus = document.createElement('span');
  search.type = 'search'; search.id = 'bmsearch'; search.autocomplete = 'off';
  search.setAttribute('aria-controls', 'bmresults');
  search.setAttribute('aria-expanded', 'false');
  results.id = 'bmresults'; results.hidden = true;
  results.setAttribute('role', 'group');
  localLabel(results, 'MAP SEARCH RESULTS');
  resultStatus.setAttribute('role', 'status');
  Object.assign(finder.style, { position: 'relative', width: 'min(200px, 70vw)', pointerEvents: 'auto' });
  const fieldStyle = { color: 'var(--paper)', background: '#100a24', border: '1px solid #27e8ff' };
  Object.assign(search.style, { ...fieldStyle, width: '100%', minHeight: '36px', padding: '4px 8px', font: '16px var(--disp)' });
  Object.assign(results.style, { ...fieldStyle, position: 'absolute', top: '100%', left: '0', right: '0', maxHeight: 'min(32vh, 252px)', overflow: 'auto', overscrollBehavior: 'contain' });
  resultStatus.style.padding = '8px';
  finder.append(search, results);
  head.querySelector('h2').after(finder);
  root.tabIndex = -1;
  root.setAttribute('aria-modal', 'true');

  function searchLabel() {
    localLabel(search, 'SEARCH THE MAP');
    search.placeholder = t('SEARCH THE MAP');
  }
  searchLabel();

  function showResults(show) {
    results.hidden = !show;
    search.setAttribute('aria-expanded', String(show));
    dirty = true;
  }
  function renderResults() {
    const query = searchKey(search.value);
    const matches = searchEntries.map(([p, names]) => [p, names.indexOf(query) >= 0 ? 0 :
      names.some(name => name.startsWith(query)) ? 1 : names.some(name => name.includes(query)) ? 2 : 3]);
    matches.sort((a, b) => a[1] - b[1]);
    const buttons = [];
    for (const [p, rank] of matches) {
      if (rank === 3) break;
      const b = document.createElement('button'); b.type = 'button';
      b.append(localText(p.name));
      Object.assign(b.style, { display: 'block', width: '100%', textAlign: 'left', minHeight: '40px', overflowWrap: 'anywhere' });
      b.addEventListener('focus', () => previewCard(p));
      b.addEventListener('click', () => {
        previewCard(p);
        action.focus({ preventScroll: true });
        showResults(false);
      });
      buttons.push(b);
    }
    resultStatus.replaceChildren(localText('NO MAP MATCHES'));
    results.replaceChildren(...(buttons.length ? buttons : [resultStatus]));
    results.scrollTop = 0;
    showResults(true);
  }
  search.addEventListener('focus', renderResults);
  search.addEventListener('click', () => { if (results.hidden) renderResults(); });
  search.addEventListener('input', renderResults);
  finder.addEventListener('focusout', e => { if (!finder.contains(e.relatedTarget)) showResults(false); });
  finder.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) { e.stopPropagation(); return; }
    if (e.key === 'Tab' || e.key === 'Escape') return;
    e.stopPropagation();
    if (e.key === 'Enter' && e.target === search) {
      e.preventDefault();
      results.querySelector('button')?.click();
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.hidden) renderResults();
      const next = e.target === search ? (e.key === 'ArrowDown' ? results.firstElementChild : results.lastElementChild) :
        e.key === 'ArrowDown' ? e.target.nextElementSibling : e.target.previousElementSibling || search;
      next?.focus();
    }
  });
  nearest.addEventListener('keydown', e => { if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation(); });
  root.addEventListener('focusin', () => input.clearKeys());
  root.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      e.stopPropagation();
      const controls = [...root.querySelectorAll('button, input, select')].filter(el => el.getClientRects().length && !el.disabled);
      const first = controls[0], last = controls.at(-1);
      if (e.shiftKey ? e.target === first || e.target === root : e.target === last) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    } else if (e.key === ' ' && e.target instanceof HTMLButtonElement) e.stopPropagation();
  });
  document.addEventListener('neon-language', () => { searchLabel(); dirty = true; });

  // ---- drawing
  const sx = (x) => (x - view.x) * view.k + W / 2, sz = (z) => (z - view.z) * view.k + H / 2;
  const wx = (px) => (px - W / 2) / view.k + view.x, wz = (py) => (py - H / 2) / view.k + view.z;
  function fit() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
    const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    dirty = true;
  }
  const clampView = () => {
    view.k = Math.min(7, Math.max(Math.min(W / 2300, H / 1200, 0.45), view.k));
    view.x = Math.min(950, Math.max(-1450, view.x)); view.z = Math.min(800, Math.max(-600, view.z));
  };
  function icon(g, p, x, y, r) {
    g.fillStyle = p.color; g.strokeStyle = '#0a0518'; g.lineWidth = 2.5; g.globalAlpha = p.dim ? 0.55 : 1;
    g.beginPath();
    switch (p.shape) {
      case 'camera': g.rect(x-r,y-r*0.6,r*2,r*1.3); g.rect(x-r*0.5,y-r,r*0.7,r*0.4); break;
      case 'shop': case 'sq': g.rect(x - r, y - r, r * 2, r * 2); break;
      case 'house': g.moveTo(x, y - r - 2); g.lineTo(x + r + 2, y); g.lineTo(x + r - 1, y); g.lineTo(x + r - 1, y + r); g.lineTo(x - r + 1, y + r); g.lineTo(x - r + 1, y); g.lineTo(x - r - 2, y); g.closePath(); break;
      case 'diamond': g.moveTo(x, y - r - 2); g.lineTo(x + r + 2, y); g.lineTo(x, y + r + 2); g.lineTo(x - r - 2, y); g.closePath(); break;
      case 'tri': g.moveTo(x, y - r - 2); g.lineTo(x + r + 1, y + r); g.lineTo(x - r - 1, y + r); g.closePath(); break;
      case 'star': { const R = p.big ? r + 5 : r + 2; for (let k = 0; k < 10; k++) { const a = k * 0.6283 - 1.5708, q = k % 2 ? R * 0.45 : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); break; }
      case 'cross': g.rect(x - r, y - r, r * 2, r * 2); break;
      case 'shield': g.moveTo(x - r, y - r); g.lineTo(x + r, y - r); g.lineTo(x + r, y + 1); g.lineTo(x, y + r + 2); g.lineTo(x - r, y + 1); g.closePath(); break;
      case 'anchor': g.arc(x, y, r, 0, 6.2832); break;
      case 'tree': g.arc(x, y - 1, r + 1, 0, 6.2832); break;
      case 'cat': g.moveTo(x - r, y + r); g.lineTo(x - r, y - r - 2); g.lineTo(x - r * 0.3, y - r * 0.4); g.lineTo(x + r * 0.3, y - r * 0.4); g.lineTo(x + r, y - r - 2); g.lineTo(x + r, y + r); g.closePath(); break;
      case 'roof': g.moveTo(x - r - 1, y + r); g.lineTo(x - r - 1, y - 1); g.lineTo(x, y - r - 2); g.lineTo(x + r + 1, y - 1); g.lineTo(x + r + 1, y + r); g.closePath(); break;
      default: g.arc(x, y, p.small ? r - 1.5 : r, 0, 6.2832);
    }
    g.stroke(); g.fill();
    // a glyph on top for the ones that need telling apart
    g.fillStyle = '#0a0518';
    if (p.shape === 'camera') { g.beginPath(); g.arc(x,y,r*0.4,0,Math.PI*2); g.fill(); }
    else if (p.shape === 'cross') { g.fillRect(x - 1.2, y - r + 2, 2.4, r * 2 - 4); g.fillRect(x - r + 2, y - 1.2, r * 2 - 4, 2.4); }
    else if (p.glyph || p.shape === 'anchor') { g.font = `900 ${r + 3}px ui-monospace,monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.glyph || '⚓', x, y + 0.5); }
    g.globalAlpha = 1;
  }
  const labelRects = [];
  const labelFont = size => `700 ${size}px ui-monospace,Menlo,Consolas,monospace`;
  function placeText(name) {
    const text = t(name), caps = name.toUpperCase();
    if (text !== name || caps === name) return text;
    const translated = t(caps);
    return translated === caps ? name : translated;
  }
  function label(g, name, x, y, color, size, { leader = false, compass = false, source = name, titleControls } = {}) {
    if (!compass && (x < 0 || x > W || y < 0 || y > H)) return;
    const localized = placeText(source);
    const text = localized === source ? name : localized;
    const english = !compass && text !== name ? name : null;
    const small = Math.max(8, size - 3);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = labelFont(size);
    const main = g.measureText(text);
    let w = main.width + 6;
    const top = Math.max(size / 2, main.actualBoundingBoxAscent) + 3;
    let bottom = Math.max(size / 2, main.actualBoundingBoxDescent) + 3;
    const gap = (size + small) / 2 + 2;
    if (english) {
      g.font = labelFont(small);
      const sub = g.measureText(english);
      w = Math.max(w, sub.width + 6);
      bottom = gap + Math.max(small / 2, sub.actualBoundingBoxDescent) + 3;
    }
    const anchorY = y;
    if (leader) y -= bottom + 6;
    const half = w / 2;
    const overlaps = (px, py, [l, t, r, b]) => px - half < r && px + half > l && py - top < b && py + bottom > t;
    const fits = (px, py) => px - half >= 0 && px + half <= W && py - top >= 0 && py + bottom <= H &&
      !labelRects.some(rect => overlaps(px, py, rect));
    if (titleControls && overlaps(x, y, titleControls[0])) {
      const [toolbar, searchResults, pinCard] = titleControls;
      // Lower the whole district title when its anchor is just below the toolbar.
      y = toolbar[3] + top + 1;
      if (overlaps(x, y, searchResults)) y = searchResults[3] + top + 1;
      if (overlaps(x, y, pinCard)) {
        const [left, , right, bottomEdge] = pinCard;
        const placements = [[x, bottomEdge + top + 1], [right + half + 1, y], [left - half - 1, y]];
        const clear = placements.find(([px, py]) => fits(px, py));
        if (!clear) return;
        [x, y] = clear;
      }
    }
    if (!compass && !fits(x, y)) return;
    labelRects.push([x - half, y - top, x + half, y + bottom]);
    if (leader) {
      g.strokeStyle = color; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, anchorY); g.lineTo(x, y + bottom); g.stroke();
    }
    g.font = labelFont(size); g.lineJoin = 'round';
    g.lineWidth = 3.5; g.strokeStyle = 'rgba(8,4,22,.92)'; g.strokeText(text, x, y);
    g.fillStyle = color; g.fillText(text, x, y);
    if (english) {
      g.font = labelFont(small);
      const below = y + gap;
      g.strokeText(english, x, below);
      g.fillText(english, x, below);
    }
  }
  function drawNames(g, vis, radius, scaleWidth) {
    const k = view.k, detail = k > 1.6;
    labelRects.length = 0;
    // Keep captions clear of the controls, including the wrapped phone toolbar.
    const bounds = el => {
      const { left, top, right, bottom } = el.getBoundingClientRect();
      return [left, top, right, bottom];
    };
    const toolbar = bounds(head), searchResults = bounds(results);
    const titleControls = [toolbar, searchResults, bounds(card)];
    labelRects.push(toolbar, bounds(leg), bounds(stat), searchResults, [12, H - 34, 62 + scaleWidth, H - 10]);
    label(g, 'N ▲', W - 30, 20, '#27e8ff', 12, { compass: true });

    const drawPin = p => label(g, p.name, p.sx, p.sy + radius + (p.obj ? 16 : 12), p.color, p.obj ? 12 : 10);
    const drawAnchor = a => {
      const quay = k >= 1.2 && quayAnchors.get(a.id);
      const [x, z] = quay && Math.hypot(quay[0] - view.x, quay[1] - view.z) <
        Math.hypot(a.point[0] - view.x, a.point[1] - view.z) ? quay : a.point;
      const y = sz(z);
      label(g, a.name.toUpperCase(), sx(x), y, a.district ? '#ff3fb4' : a.level < 2 ? '#27e8ff' : 'rgba(233,216,255,.8)',
        a.district ? 18 : a.level < 2 ? 12 : 10,
        { leader: a.leader, source: a.name, titleControls: a.district && y >= toolbar[3] ? titleControls : null });
    };
    let selectedId, selectedPin;
    if (k >= 0.8) {
      const { x, z } = gps.wp || gps.here();
      const water = !gps.wp && (game.vehicle?.boat || game.swim.wet);
      selectedId = resolveAddress(x, z, water ? 'water' : undefined).neighbourhood;
      if (selectedId === 'L7' && !detail) selectedId = 'L';
      if (gps.wp) selectedPin = vis.find(p => p.name === gps.wp.label && Math.hypot(p.x - x, p.z - z) < 1);
    }
    const front = vis.slice().reverse();
    const hasOwnLabel = p => !anchors.has(p.anchorId);
    const isDoor = p => p.cat === 'home' || p.key || p.shopKey;
    for (const p of front) if (p.obj && (detail || p === selectedPin)) drawPin(p);
    if (selectedPin && !selectedPin.obj && hasOwnLabel(selectedPin)) drawPin(selectedPin);
    if (detail) {
      for (const p of front) if (p !== selectedPin && isDoor(p) && hasOwnLabel(p)) drawPin(p);
    }
    const selectedAnchor = anchors.get(selected?.anchorId || selectedPin?.anchorId || selectedId);
    if (selectedAnchor) drawAnchor(selectedAnchor);

    for (const a of anchors.values()) {
      if (a === selectedAnchor || (a.name === selectedAnchor?.name && a.point.every((n, i) => n === selectedAnchor.point[i])) ||
          a.id === (detail ? 'L' : 'L7')) continue; // the causeway's shared district and deck label
      if (a.district && k > 2.6) continue;
      if ((a.level === 1 && k < 0.8) || (a.level === 2 && !detail)) continue;
      drawAnchor(a);
    }
    if (detail) {
      for (const p of front) if (!p.obj && !p.small && p !== selectedPin && !isDoor(p) && hasOwnLabel(p)) drawPin(p);
    }
  }

  function drawStatus() {
    // Translate the destination as a whole before adding the route details.
    const s = gps.state();
    if (s.wp) {
      const text = s.mode === 'drive' ? 'BY ROAD' : s.mode === 'walk' ? 'ON FOOT' : s.mode === 'fly' ? 'AS THE CROW FLIES' : 'BY WATER';
      const distance = gps.S.left || s.len;
      stat.replaceChildren(localText(s.wp.label), ' · ', localText(text), ` · ${distance ? (distance / 1000).toFixed(2) + ' KM' : ''}`);
      if (s.ok === false) stat.append(' · ', localText('NO ROUTE FROM HERE'));
    } else stat.textContent = input.touchMode ? 'TAP THE MAP FOR A WAYPOINT · PINCH TO ZOOM' : 'CLICK FOR A WAYPOINT · DRAG TO PAN · WHEEL TO ZOOM · J: ROUTE TO OBJECTIVE';
  }

  function draw() {
    dirty = false;
    const g = ctx, k = view.k;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#0b1036'; g.fillRect(0, 0, W, H);
    // the world layer
    g.save();
    g.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - view.x * k), dpr * (H / 2 - view.z * k));
    g.imageSmoothingEnabled = k < 2.2;
    g.drawImage(base.canvas, -base.OX, -base.OZ);
    // a faint 100 m grid, like a paper map's
    const x0 = Math.floor(wx(0) / 100) * 100, x1 = wx(W), z0 = Math.floor(wz(0) / 100) * 100, z1 = wz(H);
    g.strokeStyle = 'rgba(39,232,255,.10)'; g.lineWidth = 1 / k; g.beginPath();
    for (let x = x0; x <= x1; x += 100) { g.moveTo(x, z0); g.lineTo(x, z1); }
    for (let z = z0; z <= z1; z += 100) { g.moveTo(x0, z); g.lineTo(x1, z); }
    g.stroke();
    // crisp roads, decks and buildings over the painted layer
    g.fillStyle = '#2d2842';
    for (const r of ROAD_RECTS) g.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0);
    g.fillRect(CAUSEWAY.x0, CAUSEWAY.z0, -HX - CAUSEWAY.x0, CAUSEWAY.z1 - CAUSEWAY.z0);
    drawLinks(g, 0, 0, { fill: '#2d2842', edge: 'rgba(255,63,180,.8)', k });
    g.fillStyle = '#2d2842';
    g.fillRect(PROAD.x0, PROAD.z0, PROAD.x1 - PROAD.x0, PROAD.z1 - PROAD.z0); g.fillRect(PLAZA.x0, PLAZA.z0, PLAZA.x1 - PLAZA.x0, PLAZA.z1 - PLAZA.z0); g.fillRect(CARPARK.x0, CARPARK.z0, CARPARK.x1 - CARPARK.x0, CARPARK.z1 - CARPARK.z0);
    g.fillStyle = '#b98a5e';
    for (const q of [PIER, MPIER, JETTY]) g.fillRect(q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0);
    g.fillRect(APIER.x0, HZ, APIER.x1 - APIER.x0, APIER.z1 - HZ);
    g.fillStyle = '#8a6a48'; g.fillRect(BRIDGE.x - BRIDGE.w / 2, BRIDGE.z0, BRIDGE.w, BRIDGE.z1 - BRIDGE.z0);
    g.strokeStyle = '#d9b382'; g.lineWidth = 2.5; g.strokeRect(BW.xW, BW.zN, BW.xE - BW.xW, BW.zS - BW.zN);
    // the causeway, viaduct and trestle edges in neon
    g.strokeStyle = 'rgba(255,63,180,.8)'; g.lineWidth = Math.max(0.8, 1.4 / k);
    g.strokeRect(CAUSEWAY.x0, CAUSEWAY.z0, -HX - CAUSEWAY.x0, CAUSEWAY.z1 - CAUSEWAY.z0);
    g.strokeRect(VIADUCT.x0, VIADUCT.z0, VIADUCT.x1 - VIADUCT.x0, VIADUCT.z1 - VIADUCT.z0);
    g.strokeRect(BRIDGE.x - BRIDGE.w / 2, BRIDGE.z0, BRIDGE.w, BRIDGE.z1 - BRIDGE.z0);
    if (k > 1.6) {
      g.strokeStyle = 'rgba(255,225,74,.55)'; g.lineWidth = 0.5; g.setLineDash([3, 3]); g.beginPath();
      for (const r of ROAD_RECTS) { const wide = r.x1 - r.x0 > r.z1 - r.z0; if (wide) { const z = (r.z0 + r.z1) / 2; g.moveTo(r.x0, z); g.lineTo(r.x1, z); } else { const x = (r.x0 + r.x1) / 2; g.moveTo(x, r.z0); g.lineTo(x, r.z1); } }
      g.stroke(); g.setLineDash([]);
    }
    if (k > 0.8) {
      g.lineWidth = 0.6 / k * 1.5; g.strokeStyle = 'rgba(10,5,24,.8)';
      for (const s of L.buildings) { g.fillStyle = s.place ? '#ff7ac8' : s.hotel ? '#e889c0' : '#b9a0ee'; g.fillRect(s.x0, s.z0, s.w, s.d); g.strokeRect(s.x0, s.z0, s.w, s.d); }
      for (const s of L.key.buildings) { g.fillStyle = s.style === 'tower' ? '#6fc8f0' : s.style === 'warehouse' ? '#9890a8' : s.hotel ? '#e889c0' : '#b9a0ee'; g.fillRect(s.x0, s.z0, s.w, s.d); g.strokeRect(s.x0, s.z0, s.w, s.d); }
      g.fillStyle = '#b9a0ee';
      for (const bank of base.halcyonBanks) for (const lot of bank.lots) {
        g.fillRect(lot.x0, lot.z0, lot.w, lot.d); g.strokeRect(lot.x0, lot.z0, lot.w, lot.d);
      }
    }
    // the route: a glowing line, the off-road leg dashed
    const R = gps.mini;
    if (R) {
      const pts = R.r.pts;
      g.lineJoin = 'round'; g.lineCap = 'round';
      g.shadowColor = '#ff3fd0'; g.shadowBlur = 12 * dpr;
      g.strokeStyle = 'rgba(255,63,208,.95)'; g.lineWidth = 5 / k;
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke();
      g.shadowBlur = 0; g.strokeStyle = '#ffd6f4'; g.lineWidth = 1.6 / k; g.stroke();
      if (R.r.tail) { const l = pts[pts.length - 1]; g.setLineDash([7 / k, 6 / k]); g.strokeStyle = '#ff9ae6'; g.lineWidth = 3 / k; g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(R.r.tail[0], R.r.tail[1]); g.stroke(); g.setLineDash([]); }
    }
    g.restore();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // The jobs and the patrol go on top of the other icons.
    const vis = pois.filter((p) => p.walk || on[p.cat] || p === selected);
    vis.sort((a, b) => ICON_ORDER.indexOf(a.cat) - ICON_ORDER.indexOf(b.cat));
    const r0 = Math.max(4, Math.min(7, 3 + k * 1.6));
    const pulse = 1 + Math.sin(performance.now() / 200) * 0.15;
    for (const p of vis) {
      const x = sx(p.x), y = sz(p.z);
      p.sx = x; p.sy = y;
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
      icon(g, p, x, y, p.obj ? r0 * pulse : r0);
    }
    const m = k > 3 ? 20 : k > 1.5 ? 50 : k > 0.6 ? 100 : 250, bw = m * k, by = H - 18;
    drawStatus();
    drawNames(g, vis, r0, bw);
    // the waypoint pin
    if (gps.wp) {
      const x = sx(gps.wp.x), y = sz(gps.wp.z);
      g.fillStyle = '#ff3fd0'; g.strokeStyle = '#0a0518'; g.lineWidth = 2.5; g.shadowColor = '#ff3fd0'; g.shadowBlur = 10;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7, y - 13); g.arc(x, y - 17, 8, Math.PI * 0.8, Math.PI * 0.2); g.closePath(); g.stroke(); g.fill();
      g.shadowBlur = 0; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 17, 3, 0, 6.2832); g.fill();
    }
    // you
    const f = gps.here(), hx = sx(f.x), hy = sz(f.z), hd = game.heading();
    g.save(); g.translate(hx, hy); g.rotate(Math.PI - hd);
    g.fillStyle = '#fff'; g.strokeStyle = '#0a0518'; g.lineWidth = 3; g.shadowColor = '#27e8ff'; g.shadowBlur = 10;
    g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.stroke(); g.fill();
    g.restore(); g.shadowBlur = 0;
    // the scale bar
    g.fillStyle = 'rgba(8,4,22,.7)'; g.fillRect(12, by - 16, bw + 50, 24);
    g.strokeStyle = '#27e8ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(18, by); g.lineTo(18 + bw, by); g.moveTo(18, by - 5); g.lineTo(18, by + 2); g.moveTo(18 + bw, by - 5); g.lineTo(18 + bw, by + 2); g.stroke();
    g.font = '700 10px ui-monospace,monospace'; g.textAlign = 'left'; g.fillStyle = '#27e8ff'; g.fillText(m + ' M', 24 + bw, by - 2);
    g.lineJoin = 'miter';
  }
  function loop(t) {
    raf = open ? requestAnimationFrame(loop) : 0;
    if (!open) return;
    const dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
    // held keys pan
    const ax = input.axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']), az = input.axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']);
    if (ax || az) { view.x += ax * 420 / view.k * dt; view.z += az * 420 / view.k * dt; clampView(); selectCard(null); }
    if (dirty || (t - lastDraw > 70 && pois.some((p) => p.obj && on.job))) { lastDraw = t; draw(); }
  }

  // ---- hit tests, the card
  const hit = (px, py) => {
    let best = null, bd = 16;
    for (const p of pois) {
      if (!p.walk && !on[p.cat] && p !== selected) continue;
      const d = Math.hypot(sx(p.x) - px, sz(p.z) - py);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  };
  const action = document.createElement('button');
  action.type = 'button'; action.id = 'bmcard-pin';
  card.setAttribute('role', 'group');
  card.setAttribute('aria-labelledby', 'bmcard-title');
  Object.assign(action.style, { ...fieldStyle, minHeight: '36px', cursor: 'pointer', font: '800 11px var(--disp)' });
  function cardDestination(p) {
    if (!p.area) return p.door || p;
    if (p.door) return p.door;
    // Caption anchors can sit on buildings. Use the same open ground cells as walking GPS.
    const { x0, z0, cs, w, h, cost } = navGrid(L, 'walk');
    const col = Math.floor((p.x - x0) / cs), row = Math.floor((p.z - z0) / cs);
    if (col >= 0 && col < w && row >= 0 && row < h && cost[row * w + col]) return p;
    const radius = Math.ceil(32 / cs);
    let best = p, distance = Infinity;
    for (let j = Math.max(0, row - radius); j <= Math.min(h - 1, row + radius); j++) {
      for (let i = Math.max(0, col - radius); i <= Math.min(w - 1, col + radius); i++) {
        if (!cost[j * w + i]) continue;
        const x = x0 + (i + 0.5) * cs, z = z0 + (j + 0.5) * cs;
        const d = Math.hypot(x - p.x, z - p.z);
        if (d < distance) { best = { x, z }; distance = d; }
      }
    }
    if (best !== p) p.door = best;
    return best;
  }
  function isPinned(p) {
    if (!gps.wp) return false;
    const { x, z } = p.area && gps.wp.label === p.name ? cardDestination(p) : p.door || p;
    return Math.hypot(gps.wp.x - x, gps.wp.z - z) < 3;
  }
  function togglePin(p) {
    if (isPinned(p)) { gps.clear(); audio.blip(false); }
    else {
      const { x, z } = cardDestination(p);
      gps.set(x, z, p.name, p.obj ? 'obj' : 'pin');
    }
    dirty = true;
  }
  function pinLabel() {
    action.replaceChildren(localText(isPinned(selected) ? 'CLEAR WAYPOINT' : 'SET WAYPOINT'));
  }
  action.addEventListener('click', () => { togglePin(selected); pinLabel(); });

  function positionCard(px, py) {
    const cw = card.offsetWidth, ch = card.offsetHeight;
    const top = Math.max(head.getBoundingClientRect().bottom + 6, py + 14);
    card.style.left = Math.max(8, Math.min(W - cw - 8, px + 14)) + 'px';
    card.style.top = Math.max(8, Math.min(H - ch - 8, top)) + 'px';
  }
  function showCard(p, px, py) {
    displayed = p;
    if (!p) { card.hidden = true; return; }
    card.textContent = '';
    const b = document.createElement('b'); b.id = 'bmcard-title'; b.append(localText(p.name)); b.style.color = p.color;
    card.append(b);
    if (p.desc) { const s = document.createElement('span'); s.id = 'bmcard-desc'; s.append(localText(p.desc)); card.append(s); }
    if (p.hours) { const h = document.createElement('em'); h.append(localText(p.hours)); card.append(h); }
    if (selected) {
      action.setAttribute('aria-describedby', p.desc ? 'bmcard-title bmcard-desc' : 'bmcard-title');
      pinLabel(); card.append(action);
    }
    else {
      const hint = document.createElement('small');
      hint.append(localText(isPinned(p) ? 'WAYPOINT SET · CLICK AGAIN TO CLEAR' : 'CLICK TO SET A WAYPOINT'));
      card.append(hint);
    }
    card.style.pointerEvents = selected ? 'auto' : 'none';
    card.hidden = false;
    positionCard(px, py);
  }
  function selectCard(p) {
    selected = p || null;
    hover = null;
    showCard(selected, p && sx(p.x), p && sz(p.z));
    dirty = true;
  }
  function previewCard(p) {
    view.x = p.x; view.z = p.z;
    clampView();
    selectCard(p);
  }
  // a click / tap: on the pin clears it; on an icon sets the waypoint there; elsewhere sets it on the spot
  function tapAt(px, py) {
    if (gps.wp && Math.hypot(sx(gps.wp.x) - px, sz(gps.wp.z) - 17 - py) < 16) { gps.clear(); audio.blip(false); selectCard(null); return 'clear'; }
    const p = hit(px, py);
    if (p) {
      togglePin(p);
      selectCard(p); return 'icon';
    }
    gps.set(wx(px), wz(py), 'WAYPOINT'); selectCard(null);
    return 'spot';
  }

  // ---- pointers: drag pans, a short tap sets, two fingers pinch
  const ptr = new Map();
  let moved = 0, pinch = null;
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    root.focus({ preventScroll: true });
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
    ptr.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    moved = 0;
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k: view.k }; }
  });
  cv.addEventListener('pointermove', (e) => {
    const q = ptr.get(e.pointerId);
    if (!q) { if (e.pointerType === 'mouse' && !selected) { const p = hit(e.offsetX, e.offsetY); if (p !== hover) { hover = p; showCard(p, e.offsetX, e.offsetY); } cv.style.cursor = p ? 'pointer' : 'crosshair'; } return; }
    const dx = e.offsetX - q.x, dy = e.offsetY - q.y; q.x = e.offsetX; q.y = e.offsetY;
    if (ptr.size === 2 && pinch) {
      const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      zoomAt(mx, my, pinch.k * d / Math.max(10, pinch.d) / view.k);
      moved = 99; return;
    }
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 5) { view.x -= dx / view.k; view.z -= dy / view.k; clampView(); selectCard(null); }
  });
  const up = (e) => {
    if (!ptr.has(e.pointerId)) return;
    ptr.delete(e.pointerId);
    if (ptr.size < 2) pinch = null;
    if (ptr.size === 0 && moved <= 5 && e.type === 'pointerup') tapAt(e.offsetX, e.offsetY);
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.offsetX, e.offsetY, e.deltaY < 0 ? 1.2 : 1 / 1.2); }, { passive: false });
  function zoomAt(px, py, f) {
    const ax = wx(px), az = wz(py);
    view.k *= f; clampView();
    view.x = ax - (px - W / 2) / view.k; view.z = az - (py - H / 2) / view.k; clampView();
    selectCard(null);
  }
  const centre = () => { const f = gps.here(); view.x = f.x; view.z = f.z; clampView(); selectCard(null); };
  const btn = (id, fn) => { const el = $(id); el.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); el.addEventListener('pointerdown', (e) => e.stopPropagation()); };
  btn('bmin', () => zoomAt(W / 2, H / 2, 1.4));
  btn('bmout', () => zoomAt(W / 2, H / 2, 1 / 1.4));
  btn('bmctr', centre);
  btn('bmobj', () => { if (gps.toObjective()) { const w = gps.wp; view.x = (w.x + gps.here().x) / 2; view.z = (w.z + gps.here().z) / 2; clampView(); } selectCard(null); });
  const clear = () => { gps.clear(); selectCard(null); };
  btn('bmclr', clear);
  btn('bmx', () => api.close());
  addEventListener('resize', () => { if (open) { fit(); if (displayed) positionCard(sx(displayed.x), sz(displayed.z)); } });

  const api = {
    get open() { return open; },
    toggle() { return open ? api.close() : api.open_(); },
    open_() {
      if (open) return true;
      if (!game.started || game.busy || (game.cheats && game.cheats.open) || game.paused || game.cine.active) return false;
      returnFocus = document.activeElement;
      open = true; root.hidden = false;
      game.paused = true; input.clearKeys(); audio.suspend();
      pois = build(); searchEntries = indexCards(); selectCard(null);
      search.value = ''; showResults(false);
      root.focus({ preventScroll: true });
      fit();
      const f = gps.here();
      view.k = Math.max(view.k, 0.9); view.x = f.x; view.z = f.z; clampView();
      dirty = true; lastT = 0;
      if (!raf) raf = requestAnimationFrame(loop);
      draw();
      return true;
    },
    close() {
      if (!open) return false;
      open = false; root.hidden = true; selectCard(null); showResults(false);
      returnFocus?.focus({ preventScroll: true });
      game.paused = false; input.clearKeys();
      if (game.started) audio.resume();
      return false;
    },
    key(e) {
      const c = e.code;
      if (c === 'Escape' || c === 'KeyM') { if (e.preventDefault) e.preventDefault(); api.close(); }
      else if (c === 'Equal' || c === 'NumpadAdd' || c === 'PageUp') zoomAt(W / 2, H / 2, 1.4);
      else if (c === 'Minus' || c === 'NumpadSubtract' || c === 'PageDown') zoomAt(W / 2, H / 2, 1 / 1.4);
      else if (c === 'KeyC') centre();
      else if (c === 'KeyN') nearest.focus();
      else if (c === 'KeyJ' || c === 'KeyG') { gps.toObjective(); selectCard(null); }
      else if (c === 'KeyX' || c === 'Delete' || c === 'Backspace') clear();
    },
    // automated checks
    view, tapAt, zoomAt, world2screen: (x, z) => [sx(x), sz(z)], get pois() { return pois; }, redraw: () => draw(),
    debug: () => ({ open, view: { ...view }, pois: pois.length, cats: Object.fromEntries(CATS.map((c) => [c.id, pois.filter((p) => p.cat === c.id).length])), names: pois.map((p) => p.name), on: { ...on }, anchors: Object.fromEntries([...anchors].map(([id, a]) => [id, [...a.point]])) }),
  };
  return api;
}
