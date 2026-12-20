// Act II's side of the job runner (missions.js runs the jobs; story2.js has the script): the named landmarks, the
// props the jobs need, the new cast out in the world, scenes on the spot, the new step types and the perks.
//   props     built the first time a job needs them, shown only while it does: the dock gate and its latches,
//             BEEP-86, Marty's relay dishes, the GLITZWALK banner and the stage at the Sunbowl, Marty's prop barge,
//             the Coral Queen's bell, Brenda's inflatable palms, the Moonlite's FAMILY VACANCY pylon (always there)
//             with Marmalade dangling off it, Leo's ledger pages, Vex's camera rig, Zizi's fireworks barge, the
//             fire-escape ladder (a perk). A handful of merged meshes each.
//   scenes    a step's `talk` plays where you are, with whoever is there (BEEP-86 at the docks, Vex and June at the
//             Afterglow Bar, Marmalade on her sill...): the same director as indoors (game/cutscene.js) on a little
//             outdoor "room"; at the helm, in the saddle or on the wheel the lines come in as radio toasts instead.
//   steps     boat_route, wheel, follow, photo (a viewfinder), wait_until, buy, dive, zap, arcade, and the outdoor
//             tiles / dance on the Sunbowl stage. Each handler: begin(A, s), update(A, s, dt) -> 'done' | fail reason
//   perks     save.perks; what they change is read by the system concerned through game.story.perk(id)
import * as THREE from 'three';
import { box, cyl, merge, PI, clamp, damp, timeU, reducedMotion, unseen } from '../core/util.js';
import { LANDMARKS, FOLLOW_PATHS, CAST, STORY_LINE, SIDE_JOBS, COUNTER_LINES_ACT2, BARK_AFTER, PERKS } from './story.js';
import { PALISADE_COUNTER_LINES, PALISADE_BARK_AFTER } from './palisadeStory.js';
import { TIDEWELL_COUNTER_LINES, TIDEWELL_BARK_AFTER, TIDEWELL_AMBIENT_LINES } from './tidewellStory.js';
import { tidewellOfferOpen } from './cityWeek.js';
import { DAWN_HOUR } from './tidewell.js';
import { TIDEWELL } from '../world/tidewell.js';
import { CAST_ROW } from '../actors/blocky.js';
import { addLook, makeCastNPC, OY as ROOM_Y } from './interiors.js';
import { readTime } from './cutscene.js';
import { CAKE_RUN, createCakeDelivery } from './cakeRun.js';
import { BUSY } from './playerState.js';
import { WL, bedAt } from '../world/sea.js';
import { BOARD as WHEEL_BOARD, TICKET_SPOT } from '../world/pier.js';

const $ = (id) => document.getElementById(id);
const lam = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const nightAt = (hour) => hour >= 21 || hour < 5.5;
// which speakers' Act II lines a place's counter gets (story2.js COUNTER_LINES_ACT2, BARK_AFTER)
const BARK_SPEAKERS = { bar: ['DEE', 'BEEP'], mart: ['GUS'], club: ['KILO', 'GLITZ'], wear: ['MIMI'], arms: ['ZIZI'], diner: ['DOT'], arcade: ['TOKEN'],
  motel: ['HAZEL'], mall: ['KIKI'], bait: ['RUDY'], boats: ['MARISOL'], lounge: ['BIRDIE'], spire: ['LEO'], barber: ['DOLLY'], realty: ['BRENDA'],
  estates: ['VAUGHN'], boutique: ['CORALINE'], skybar: ['JUNE'], drivein: ['MILO'], observatory: ['ROXY'], carmen: ['CARMEN'],
  twYard: ['KIT'], twMarket: ['PIKE'], twCourt: ['NELL'] };
const TIDEWELL_STAFF = [
  ['twYard', 'KIT', 'RUDY', '#a46e4a', '#488079', '#34434c', '#43312a'],
  ['twMarket', 'PIKE', 'DOLLY', '#8c5b43', '#ca6852', '#47354d', '#2c2330'],
  ['twCourt', 'NELL', 'HAZEL', '#dfaa82', '#c9a663', '#3b4b60', '#67402a'],
];
// the stage at the Sunbowl: NX x NZ light tiles of T metres round its middle
const STAGE = { x: -790, z: -100, NX: 6, NZ: 4, T: 2.4 };
const PINK_TEAL = [['#ff5fa8', '#ffd8ee'], ['#27e8d8', '#d8fff8'], ['#ff8ad0', '#fff0fa'], ['#5ff0e8', '#e8fffc']];

// a landmark name (or Act I's [x, z]) -> { x, z, y, s, via, name }
export function spot(p) {
  if (Array.isArray(p)) return { x: p[0], z: p[1], y: p[2] || 0, s: 'foot', via: null, name: null };
  const L = LANDMARKS[p];
  if (!L) throw new Error('unknown landmark: ' + p);
  return { x: L.at[0], z: L.at[1], y: L.y || 0, s: L.s || 'foot', via: L.via || null, name: p };
}
// how close counts: rings on the water and in the air are wide; Act I's rings keep their sizes (drop 2.8, route 3.4)
export const ringR = (p, kind) => (p.s === 'air' || p.s === 'water' ? 7 : kind === 'drop' ? 2.8 : 3.4);
export const ringY = (p) => (p.s === 'air' ? 8 : p.s === 'water' ? 4 : 3);

export function createJobs2(game, scene, hooks) {
  const { L, player, hud, audio, env, save, camera, vehicles } = game;
  if (!Array.isArray(save.side)) save.side = [];
  if (!Array.isArray(save.perks)) save.perks = [];
  const fx = () => game.fx;
  const stats = { scenes: 0, radio: 0, photos: 0, zaps: 0, dives: 0, loans: 0, follows: 0, perks: 0 };
  const done = (id) => { const i = STORY_LINE.findIndex((m) => m.id === id); return i >= 0 ? save.story > i : save.side.includes(id); };
  const perk = (id) => save.perks.includes(id);
  const act2 = () => save.story >= 4;
  const sideEligible = (m) => act2() && !save.side.includes(m.id) && (!m.after || done(m.after));

  // ---- props -----------------------------------------------------------------------------------------------
  const P = {};
  const add = (o) => { o.visible = false; scene.add(o); return o; };
  const mesh = (parts) => new THREE.Mesh(merge(parts), lam());
  function textTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // a little target box that can be zapped (the latches) or a palm that can be popped
  const targets = [];
  function target(x, y, z, r, obj) { const q = { x, y, z, r, alive: true, obj, hit: () => { stats.zaps++; if (obj) { obj.scale.set(1, 0.18, 1); obj.position.y -= 0.0; } audio.pickup(); } }; targets.push(q); return q; }
  const build = {
    // the dock gate between the legs of crane 2, three red magnetic latches, BEEP-86 shut in behind it
    gate() {
      const g = new THREE.Group(), x0 = -988.6, x1 = -981.4, z = 139.3;
      const parts = [box(0.2, 3, 0.2, x0, 1.5, z, '#5a6070'), box(0.2, 3, 0.2, x1, 1.5, z, '#5a6070'), box(x1 - x0, 0.15, 0.15, (x0 + x1) / 2, 2.95, z, '#5a6070'), box(x1 - x0, 0.15, 0.15, (x0 + x1) / 2, 0.15, z, '#5a6070')];
      for (let x = x0 + 0.5; x < x1; x += 0.5) parts.push(box(0.04, 2.8, 0.04, x, 1.5, z, '#8a90a0'));
      for (let y = 0.6; y < 2.9; y += 0.6) parts.push(box(x1 - x0, 0.04, 0.04, (x0 + x1) / 2, y, z, '#8a90a0'));
      parts.push(box(2.6, 0.5, 0.05, (x0 + x1) / 2, 2.4, z - 0.05, '#ffd447'));
      g.add(mesh(parts));
      P.latches = [-987, -985, -983].map((x) => { const m = new THREE.Mesh(merge([box(0.42, 0.42, 0.3, 0, 0, 0, '#e0213f'), box(0.2, 0.08, 0.32, 0, 0.12, 0, '#ffe14a')]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#600010' })); m.position.set(x, 1.4, z - 0.15); g.add(m); return m; });
      return add(g);
    },
    beep() { const n = makeCastNPC('BEEP'); n.g.position.set(-985, 0, 143.5); n.g.rotation.y = PI; Object.assign(n, { yaw: PI, home: PI }); add(n.g); P.beepN = n; return n.g; },
    // Marty's relay dishes: a mast with a dish on each of the three roofs the chopper buzzes
    dishes() {
      const g = new THREE.Group(), dish = (x, y, z) => [cyl(0.08, 0.08, 3, 6, x, y + 1.5, z, '#c9c0d8'), cyl(1.4, 0.3, 0.5, 12, x, y + 3.2, z, '#f6f1e7', 0.9), box(0.3, 0.3, 0.3, x, y + 3.2, z, '#ff2bd1')];
      g.add(mesh([...dish(-598, 22.6, 27), ...dish(-655, 96.6, -2), ...dish(-510, 92.6, -110)]));
      return add(g);
    },
    repeater() {
      const p = spot('PIRATE REPEATER DISH');
      const dish = mesh([cyl(0.08, 0.08, 1.3, 6, 0, -0.65, 0, '#c9c0d8'),
        cyl(1.1, 0.25, 0.46, 12, 0, 0, 0, '#f6f1e7', 0.9), box(0.24, 0.26, 0.24, 0, 0.38, 0, '#ff2bd1')]);
      dish.position.set(p.x, p.y, p.z);
      return add(dish);
    },
    pennyWhistle() {
      const p = spot('TIDEWELL HULL NAME');
      const tex = textTex(256, 64, (c, w, h) => {
        c.fillStyle = '#315d53'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#f5dfac'; c.font = 'italic bold 31px serif'; c.textAlign = 'center';
        c.fillText('Penny Whistle', w / 2, 42);
        c.fillStyle = '#cd9060'; c.beginPath(); c.arc(158, 18, 4, 0, PI * 2); c.fill();
      });
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.345), new THREE.MeshBasicMaterial({ map: tex }));
      plate.position.set(p.x, p.y, p.z);
      plate.rotation.y = PI;
      return add(plate);
    },
    // the GLITZWALK banner across the Sunbowl field (it faces east, towards Glasswater's helipad)
    banner() {
      const g = new THREE.Group(), x = -806, z = -100;
      g.add(mesh([box(0.25, 9, 0.25, x, 4.5, z - 11.5, '#c9c0d8'), box(0.25, 9, 0.25, x, 4.5, z + 11.5, '#c9c0d8')]));
      const tex = textTex(1024, 256, (c, W, H) => {
        const gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#6a3fb8'); gr.addColorStop(1, '#ff2bd1'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
        c.strokeStyle = '#ffe14a'; c.lineWidth = 10; c.strokeRect(8, 8, W - 16, H - 16);
        c.fillStyle = '#ffe14a'; c.font = 'bold 96px sans-serif'; c.textAlign = 'center'; c.fillText('GLITZWALK LIVE', W / 2, 118);
        c.fillStyle = '#ffffff'; c.font = 'bold 44px sans-serif'; c.fillText('REPLACING OLD TOWN PIER THIS FALL?!', W / 2, 200);
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(23, 5.6), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
      m.position.set(x + 0.15, 6.2, z); m.rotation.y = PI / 2; g.add(m);
      return add(g);
    },
    // the stage on the Sunbowl field: a dark deck of light tiles, two light towers, Kilowatt's decks and Vex's camera
    stage() {
      const g = new THREE.Group(), { x, z, NX, NZ, T } = STAGE, W = NX * T, D = NZ * T;
      const parts = [box(W + 1.2, 0.18, D + 1.2, x, 0.09, z, '#22203a')];
      for (const s of [-1, 1]) parts.push(box(0.4, 7, 0.4, x + s * (W / 2 + 2), 3.5, z - D / 2 - 1, '#c9c0d8'), box(1.6, 0.8, 0.6, x + s * (W / 2 + 2), 7.2, z - D / 2 - 1, '#ffe14a'));
      parts.push(box(2.2, 1, 0.8, x + 3.5, 0.5, z + D / 2 + 2.2, '#3a1d8a'), box(2.3, 0.06, 0.9, x + 3.5, 1.02, z + D / 2 + 2.2, '#18f0ff'));
      parts.push(box(0.6, 0.45, 0.8, x - 5.5, 1.6, z + D / 2 + 3, '#1b1830'), cyl(0.2, 0.24, 0.3, 10, x - 5.5, 1.6, z + D / 2 + 2.45, '#7fe0ff', PI / 2), box(0.06, 1.4, 0.06, x - 5.5, 0.7, z + D / 2 + 3, '#c9c0d8'));
      g.add(mesh(parts));
      // the tiles: one instanced mesh, each lit by its instance colour
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(T - 0.12, 0.06, T - 0.12), new THREE.MeshBasicMaterial({ color: '#ffffff' }), NX * NZ);
      const m4 = new THREE.Matrix4();
      for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { m4.makeTranslation(x - W / 2 + T / 2 + i * T, 0.21, z - D / 2 + T / 2 + j * T); im.setMatrixAt(i * NZ + j, m4); im.setColorAt(i * NZ + j, new THREE.Color('#2a2150')); }
      g.add(im); P.tiles = im;
      return add(g);
    },
    // Marty's prop barge in the bay: a flat hull, speaker stacks, glitter
    barge() {
      const g = new THREE.Group(), x = -327, z = 246, y = WL;
      g.add(mesh([box(16, 1.4, 6, x, y + 0.2, z, '#3a2a5a'), box(16.2, 0.12, 6.2, x, y + 0.95, z, '#ff2bd1'), box(2.2, 3.2, 2, x + 3, y + 2.6, z - 1.2, '#1b1830'), box(2.2, 3.2, 2, x + 3, y + 2.6, z + 1.4, '#1b1830'),
        cyl(0.7, 0.7, 0.1, 14, x + 1.85, y + 3.2, z - 1.2, '#c9c0d8', 0, PI / 2), cyl(0.7, 0.7, 0.1, 14, x + 1.85, y + 3.2, z + 1.4, '#c9c0d8', 0, PI / 2), box(4, 2.4, 0.1, x - 3, y + 2.2, z + 2.9, '#ffe14a')]));
      return add(g);
    },
    // the Coral Queen's brass bell on the reef, 3.3 m down off Coral Beach
    bell() {
      const p = LANDMARKS['CORAL BEACH REEF'].at, y = bedAt(p[0], p[1]);
      const g = new THREE.Group();
      g.add(new THREE.Mesh(merge([cyl(0.28, 0.55, 0.75, 14, p[0], y + 0.45, p[1], '#d8a838'), cyl(0.12, 0.12, 0.25, 8, p[0], y + 0.95, p[1], '#d8a838'), box(1.6, 0.2, 1.2, p[0] + 0.6, y + 0.1, p[1] + 0.3, '#7a5a4a')]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#403010' })));
      return add(g);
    },
    // Brenda's five inflatable palms round the volleyball court
    palms() {
      const g = new THREE.Group();
      P.palmT = [[-52.5, 96], [-52.5, 109], [-27.5, 96], [-27.5, 109], [-40, 112]].map(([x, z]) => {
        const m = new THREE.Mesh(merge([cyl(0.5, 0.6, 0.35, 10, 0, 0.18, 0, '#ff8fc4'), cyl(0.16, 0.22, 2.6, 8, 0, 1.6, 0, '#c8945e'), ...[0, 1, 2, 3].map((k) => box(1.6, 0.12, 0.5, Math.cos(k * PI / 2) * 0.8, 2.95, Math.sin(k * PI / 2) * 0.8, '#5ad86a', 0, -k * PI / 2, -0.35))]), lam());
        m.position.set(x, 0, z); g.add(m);
        return m;
      });
      return add(g);
    },
    // Moonlite's FAMILY VACANCY pylon by the door (part of the motel from now on), and Marmalade dangling off its wire
    pylon() {
      const p = LANDMARKS['MOONLITE SIGN'].at, g = new THREE.Group();
      g.add(mesh([box(0.3, 5, 0.3, p[0], 2.5, p[1], '#5a6070'), box(0.9, 0.3, 0.9, p[0], 0.15, p[1], '#5a6070')]));
      const tex = textTex(512, 256, (c, W, H) => {
        c.fillStyle = '#1b1830'; c.fillRect(0, 0, W, H); c.strokeStyle = '#ff8fc4'; c.lineWidth = 8; c.strokeRect(6, 6, W - 12, H - 12);
        c.font = 'bold 84px sans-serif'; c.textAlign = 'center';
        const word = (w, y, lit) => { let xx = W / 2 - c.measureText(w).width / 2; for (const ch of w) { const on = lit.includes(ch); c.fillStyle = on ? '#ff5fa8' : '#5a3a5a'; c.textAlign = 'left'; c.fillText(ch, xx, y); xx += c.measureText(ch).width; } };
        word('FAMILY', 110, 'FAMILY'); word('VACANCY', 215, 'VACANCY');
      });
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.2, 4.4), [new THREE.MeshBasicMaterial({ map: tex }), new THREE.MeshBasicMaterial({ map: tex }), lam(), lam(), lam(), lam()]);
      s.position.set(p[0], 6.2, p[1]); g.add(s);
      g.visible = true; scene.add(g);
      L.props.circle(p[0], p[1], 0.35, 5); L.props.build && L.props.build();
      return g;
    },
    // a ginger blocky cat hanging by her paws from a pretzel bag on the sign wire
    dangle() {
      const p = LANDMARKS['MOONLITE SIGN'].at, x = p[0] + 0.5, z = p[1] + 1.8, y = 4.25, O = '#e8873a';
      const g = new THREE.Group();
      g.add(mesh([box(0.02, 0.9, 0.02, x, y + 0.7, z, '#22203a'), box(0.36, 0.42, 0.22, x, y + 0.5, z, '#f2e0c0'), box(0.37, 0.08, 0.23, x, y + 0.45, z, '#ff8a3d'),
        box(0.3, 0.42, 0.26, x, y - 0.05, z, O), box(0.3, 0.26, 0.26, x, y - 0.38, z, O), box(0.07, 0.1, 0.06, x - 0.09, y - 0.2, z + 0.14, '#7ee05a'), box(0.07, 0.1, 0.06, x + 0.09, y - 0.2, z + 0.14, '#7ee05a'),
        box(0.08, 0.1, 0.08, x - 0.1, y - 0.06 + 0.18, z, O), box(0.07, 0.3, 0.07, x - 0.1, y + 0.25, z, O), box(0.07, 0.3, 0.07, x + 0.1, y + 0.25, z, O), box(0.06, 0.5, 0.06, x, y - 0.6, z - 0.12, O, 0.3)]));
      P.dangleAt = { x, y: y - 0.2, z };
      return add(g);
    },
    // Leo's ledger pages, fluttering at the route's rings
    pages() {
      const g = new THREE.Group(), geo = new THREE.PlaneGeometry(0.5, 0.7), mat = new THREE.MeshBasicMaterial({ color: '#ffe9a0', side: THREE.DoubleSide });
      P.pageM = ['SOLSTICE LOWER LEDGE', 'GLASSWATER ATRIUM ROOF', 'TRADEWIND OVERPASS', 'SOLSTICE FORECOURT'].map((n) => { const s = spot(n), m = new THREE.Mesh(geo, mat); m.position.set(s.x, s.y + 1.6, s.z); g.add(m); return m; });
      return add(g);
    },
    // Vex's camera rig by the terrace's east rail
    rig() {
      const s = spot("VEX'S CAMERA RIG"), x = s.x + 1.8, z = s.z - 1.2, y = s.y;
      return add(new THREE.Group().add(mesh([box(0.05, 1.4, 0.05, x - 0.3, y + 0.7, z, '#c9c0d8', 0, 0, 0.2), box(0.05, 1.4, 0.05, x + 0.3, y + 0.7, z, '#c9c0d8', 0, 0, -0.2), box(0.05, 1.4, 0.05, x, y + 0.7, z + 0.3, '#c9c0d8', 0.2),
        box(0.7, 0.55, 1.0, x, y + 1.6, z, '#1b1830'), cyl(0.22, 0.26, 0.4, 12, x, y + 1.6, z - 0.7, '#22203a', PI / 2), cyl(0.3, 0.3, 0.1, 14, x - 0.38, y + 1.95, z + 0.1, '#ff3a4e', 0, PI / 2), box(0.5, 0.06, 0.6, x, y + 0.05, z, '#ff2bd1')])));
    },
    // Zizi's fireworks barge out in the bay
    fwbarge() {
      const s = spot('FIREWORKS BARGE DECK'), x = s.x, z = s.z + 6, y = WL;
      const parts = [box(12, 1.2, 5, x, y + 0.1, z, '#3a3a4a'), box(12.2, 0.1, 5.2, x, y + 0.75, z, '#ffd447')];
      for (let i = 0; i < 10; i++) parts.push(cyl(0.18, 0.18, 1.2, 8, x - 4.5 + i, y + 1.3, z + (i % 2 ? 1 : -1), i % 2 ? '#ff5fa8' : '#27e8d8'));
      return add(new THREE.Group().add(mesh(parts)));
    },
    // the fire escape by Marmalade's window (the shortcut perk): a ladder up the alley wall to the roof
    ladder() {
      const al = game.cat.alley, z = -26, b = L.buildings.find((q) => Math.abs(q.x1 - al.x0) < 1.2 && q.z0 < z && q.z1 > z) || L.buildings.find((q) => Math.abs(q.x0 - al.x1) < 1.2 && q.z0 < z && q.z1 > z);
      if (!b) return add(new THREE.Group());
      const west = Math.abs(b.x1 - al.x0) < 1.2, wx = west ? al.x0 + 0.12 : al.x1 - 0.12, H = b.roofY;
      const parts = [box(0.08, H, 0.08, wx, H / 2, z - 0.3, '#3a3a4a'), box(0.08, H, 0.08, wx, H / 2, z + 0.3, '#3a3a4a')];
      for (let y = 0.4; y < H; y += 0.4) parts.push(box(0.06, 0.05, 0.6, wx, y, z, '#5a5a6a'));
      const g = new THREE.Group(); g.add(mesh(parts)); g.visible = true; scene.add(g);
      game.roofs.addUp({ x: wx + (west ? 0.9 : -0.9), z, r: 1.6, hint: 'climb the fire escape', label: "MARMALADE'S FIRE ESCAPE", when: () => perk('shortcut'),
        to: { x: west ? b.x1 - 1.6 : b.x0 + 1.6, y: b.roofY, z, yaw: west ? -PI / 2 : PI / 2 } });
      return g;
    },
  };
  const prop = (k) => P[k] || (P[k] = build[k]());
  // Glasswater Tower's street door goes up to the helipad (the jobs need the chopper up there)
  {
    const b = L.key.buildings.find((q) => q.name === 'Glasswater Tower');
    if (b && b.door) game.roofs.addUp({ x: b.door.out.x, z: b.door.out.z, r: 1.8, hint: 'stairs up to the helipad', label: 'GLASSWATER TOWER · THE HELIPAD', to: { x: b.door.x - 3, y: b.roofY, z: b.door.z + 3, yaw: PI / 2 } });
  }
  prop('pylon');

  // ---- the new cast out in the world (for the scenes) --------------------------------------------------------
  const npcs = {};
  function npc(key, x, y, z, yaw) {
    const n = npcs[key] || (npcs[key] = (() => { const m = makeCastNPC(key); add(m.g); return m; })());
    n.g.position.set(x, y, z); n.g.rotation.y = yaw; Object.assign(n, { x, y, z, yaw, home: yaw }); n.g.visible = true;
    return n;
  }
  const hideNpc = (key) => { if (npcs[key]) npcs[key].g.visible = false; };

  // what is out in the world for the current job and step (called every frame, cheap)
  let lastKey = '';
  function stageWorld(A) {
    const id = A && !A.odd ? A.m.id : null, si = A ? A.si : -1, key = `${id}|${si}|${save.story}|${perk('rink') ? 1 : 0}|${save.side.length}`;
    if (key === lastKey) return;
    lastKey = key;
    for (const k in P) if (P[k] && P[k].isObject3D && k !== 'pylon' && k !== 'ladder') P[k].visible = false;
    for (const k in npcs) npcs[k].g.visible = false;
    const on = (k) => { const o = prop(k); o.visible = true; return o; };
    if (id === 'tin_heart' && si <= 1) { on('gate'); on('beep'); if (si === 0) for (const m of P.latches) m.scale.set(1, 1, 1); }
    if (id === 'palisade_signal' && (si === 1 || si === 2)) on('repeater');
    if (id === 'velvet_signal' && si === 2) on('dishes');
    const vi = STORY_LINE.findIndex((m) => m.id === 'velvet_signal'), ei = STORY_LINE.findIndex((m) => m.id === 'sunbowl_encore');
    if ((save.story > vi || (id === 'velvet_signal' && si >= 3)) && save.story <= ei && !(id === 'sunbowl_encore' && si >= 3)) on('banner');
    if (id === 'squall_line' && si <= 1) on('barge');
    if (id === 'brass_bell' && si === 1) on('bell');
    if (id === 'spark_test' && si === 1) { on('palms'); for (const m of P.palmT) m.scale.set(1, 1, 1); }
    if (id === 'room_nine' && si === 1) on('dangle');
    if (id === 'starlight_toast' && si === 0) { on('pages'); for (const m of P.pageM) m.visible = true; }
    if (id === 'rooftop_reel' && si <= 1) on('rig');
    if (id === 'sky_bloom') on('fwbarge');
    if ((id === 'sunbowl_encore' && si >= 2) || perk('rink')) on('stage');
    if (perk('shortcut')) prop('ladder');
    // the people
    const T = L.key.buildings.find((q) => q.spire), TY = T ? T.terrace.Y : 113.68;
    if (id === 'rooftop_reel' && si === 0) npc('VEX', -529.4, TY, -21.4, -2.6);
    if (id === 'rooftop_reel' && si === 1) { npc('GLITZ', -505.6, TY, -9.2, 0.9); npc('VEX', -529.4, TY, -21.4, -2.6); }
    if (id === 'sunset_shaker' && si === 2) npc('LEO', -527.6, TY, -18.6, -2.2);
    if (id === 'sunbowl_encore' && si >= 2) { const { x, z } = STAGE; npc('GLITZ', x + 3.6, 0.18, z - 3.4, -0.6); npc('VEX', x - 4.6, 0, z + 7.2, PI - 0.4); npc('KILO', x + 3.5, 0, z + 7.4, PI); npc('BEEP', x - 2.6, 0.18, z + 3.4, PI - 0.3); }
    else if (id === 'cliffside_rush' && si === 0) {
      npc('VEX', 731, 30, -12, 1.8);
      npc('BEEP', 732, 30, -11, 2.5);
    }
    else if (perk('rink')) npc('VEX', STAGE.x - 4.6, 0, STAGE.z + 7.2, PI - 0.4);
  }

  // Reuse face rows and the existing rig so the town only draws the staff it needs.
  for (const [, who, face, skin, top, legs, hair] of TIDEWELL_STAFF) {
    CAST_ROW[who] = CAST_ROW[face];
    addLook(who, {
      skin, top, legs, shoe: '#342e30',
      wear(K, P) {
        P.head.push(K.B(0.31, 0.09, 0.28, 0, 0.34, -0.015, hair, 'hair'),
          K.B(0.3, 0.2, 0.06, 0, 0.24, -0.13, hair, 'hair'));
      },
    });
  }
  const staff = ['drivein', 'observatory', 'carmen'].map(game.places.byKey);
  function counterCast(A, dt) {
    for (const p of staff) {
      const near = !game.inside && Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 55;
      if (!near) hideNpc(p.who);
      else if (!npcs[p.who]?.g.visible) npc(p.who, p.x - p.nx * 2.5, p.y, p.z - p.nz * 2.5, Math.atan2(p.nx, p.nz));
      if (near) game.peds.post(npcs[p.who], dt);
    }
    const s = A?.m.steps[A.si], window = s?.place === 'twWindow';
    for (const [place, who] of TIDEWELL_STAFF) {
      const p = game.places.byKey(who === 'NELL' && window ? 'twWindow' : place);
      const inlet = who === 'KIT' && s?.target === 'TIDEWELL HULL NAME';
      // The repair ring is outside the hatch. Kit works behind the shelf,
      // on the raised yard slab facing the public approach.
      const yard = who === 'KIT' && !inlet;
      const x = inlet ? -526 : p.x + (yard ? 0.75 : 1.65);
      const y = p.y + (yard ? 0.14 : 0);
      const z = inlet ? 367.8 : p.z - p.nz * (yard ? 3.85 : 0.45);
      if (game.inside || Math.hypot(player.pos.x - x, player.pos.z - z) >= 55) hideNpc(who);
      else if (!npcs[who]?.g.visible || npcs[who].x !== x) npc(who, x, y, z, yard ? 0 : -PI / 2);
      if (npcs[who]?.g.visible) game.peds.post(npcs[who], dt);
    }
    const [x, z] = TIDEWELL.anchors.inletHead;
    if (!game.inside && Math.hypot(player.pos.x - x, player.pos.z - z) < 55) prop('pennyWhistle').visible = true;
    else if (P.pennyWhistle) P.pennyWhistle.visible = false;
  }

  const chatter = [
    [TIDEWELL.anchors.inletHead, TIDEWELL_AMBIENT_LINES.inlet],
    [TIDEWELL.anchors.auctionSteps, TIDEWELL_AMBIENT_LINES.steps],
    [TIDEWELL.anchors.southWash, TIDEWELL_AMBIENT_LINES.wash],
  ];
  let lastChatter = null, chatterIndex = 0;
  function tidewellChatter(A) {
    if (A || game.busy || game.inside || game.vehicle || game.swim.wet) return;
    const nearby = chatter.find(([[x, z]]) => Math.hypot(player.pos.x - x, player.pos.z - z) < 5 && player.pos.y < 1);
    if (nearby && nearby !== lastChatter) {
      const lines = nearby[1];
      hud.toast(CAST.SKYE.name, lines[chatterIndex++ % lines.length]);
    }
    lastChatter = nearby;
  }
  for (const [place] of TIDEWELL_STAFF) {
    const menu = game.venues.menu(place);
    menu.greet = () => game.places.bark(place);
  }

  // ---- scenes on the spot -----------------------------------------------------------------------------------
  // an actor for the director: a cast member out in the world (x, z, y relative to the scene's origin)
  const dummy = () => { const o = new THREE.Object3D(); return o; };
  function actorOf(key, O) {
    if (key === 'JUNE' && game.spire && game.spire.june && game.spire.on) return wrap(game.spire.june, O);
    if (key === 'MARMALADE') {
      let at = null;
      if (P.dangle && P.dangle.visible) at = P.dangleAt;
      else if (game.cat) { const s = game.cat.sill; at = { x: s.x, y: s.y, z: s.z }; }
      if (!at || Math.hypot(at.x - O.x, at.z - O.z) > 9) return null;
      const g = dummy(); g.position.set(at.x, at.y, at.z);
      return { key, g, head: dummy(), armL: dummy(), armR: dummy(), x: at.x - O.x, z: at.z - O.z, y: at.y - O.oy - 1.35, yaw: 0, home: 0, talking: false, expr: null, tickFace() {} };
    }
    const n = key === 'BEEP' && P.beep && P.beep.visible ? P.beepN : npcs[key];
    if (n && n.g.visible && Math.hypot(n.g.position.x - O.x, n.g.position.z - O.z) < 14) return wrap(n, O);
    return null;
  }
  function wrap(n, O) {
    return { key: n.key, g: n.g, head: n.head, armL: n.armL, armR: n.armR, x: n.g.position.x - O.x, z: n.g.position.z - O.z, y: n.g.position.y - O.oy, yaw: n.g.rotation.y, home: n.g.rotation.y,
      get talking() { return n.talking; }, set talking(v) { n.talking = v; }, get expr() { return n.expr; }, set expr(v) { n.expr = v; }, tickFace: (dt) => n.tickFace(dt) };
  }
  // radio lines: toasts one after another while you keep going
  const radioQ = []; let radioT = 0;
  function radio(lines) { for (const l of lines) radioQ.push(l); stats.radio++; }
  function radioTick(dt) {
    if ((radioT -= dt) > 0 || !radioQ.length) return;
    const l = radioQ.shift(), c = CAST[l[0]] || { name: l[0] };
    hud.toast(c.name, l[1]); radioT = Math.min(4.5, readTime(l[1]) + 0.6);
    audio.talk((CAST[l[0]] || {}).voice || 1);
  }
  // play a step's talk here: a scene, or radio lines when you can't stand about (at the helm, in the saddle...)
  function talkHere(lines, then) {
    if (!lines || !lines.length) { then(); return; }
    const f = player.pos, busyRide = game.busy === BUSY.RIDE;
    const free = !game.vehicle && !game.inside && !busyRide && player.onGround && !(game.swim && game.swim.wet) && !(game.boats && game.boats.aboard);
    if (!free) { radio(lines); then(); return; }
    const O = { x: f.x, z: f.z, oy: f.y };
    const room = { ox: O.x, oz: O.z, oy: O.oy, me: [0, 0], npc: {}, hx: 60, hz: 60, h: 60, wide: [4.6, 2.6, 5.2, 0, 1.3, 0],
      idle(t, dt) { for (const k in room.npc) room.npc[k].tickFace(dt || 1 / 60); },
      clampCam(p) { if (p.y < 0.5) p.y = 0.5; } };
    for (const k of new Set(lines.map((l) => l[0]))) { if (k === 'SKYE') continue; const a = actorOf(k, O); if (a) room.npc[k] = a; }
    // room for the close-ups: Skye steps back to 2.4 m from whoever is nearest (a cat on a sill, a robot)
    let ks = Object.keys(room.npc);
    if (ks.length) {
      const a = ks.map((k) => room.npc[k]).sort((p, q) => Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z))[0], d = Math.hypot(a.x, a.z);
      if (d < 2.3) {
        const ux = d > 0.05 ? -a.x / d : 1, uz = d > 0.05 ? -a.z / d : 0, sx = a.x + ux * 2.4, sz = a.z + uz * 2.4;
        O.x += sx; O.z += sz; room.ox = O.x; room.oz = O.z;
        for (const k of ks) { room.npc[k].x -= sx; room.npc[k].z -= sz; }
      }
    }
    // the wide shot from the side the people are on
    if (ks.length) { const a = room.npc[ks[0]], ax = a.x / 2, az = a.z / 2, d = Math.hypot(a.x, a.z) || 1, px = -a.z / d, pz = a.x / d; room.wide = [ax + px * 5, 2.4, az + pz * 5, ax, 1.3, az]; }
    if (game.act) game.act.reset();
    player.vel.set(0, 0, 0); player.speed = 0;
    stats.scenes++;
    game.cut.run(game.cut.talkBeats(room, lines), () => { player.pos.set(O.x, O.oy, O.z); then(); }, false);
  }

  // ---- the viewfinder (photo steps): corner marks, a frame in the middle, a steadiness bar --------------------
  let vf = null;
  function viewfinder(on, k = 0, label = '') {
    if (!vf) {
      vf = document.createElement('div'); vf.id = 'vfinder';
      vf.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:6;display:none';
      vf.innerHTML = '<div style="position:absolute;left:12%;right:12%;top:12%;bottom:12%;border:2px solid rgba(255,255,255,.55);border-radius:6px"></div>'
        + '<div class="vfc" style="position:absolute;left:30%;right:30%;top:30%;bottom:30%;border:3px solid #ffe14a;box-shadow:0 0 12px #ffe14a88"></div>'
        + '<div style="position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px;border:2px solid #fff;border-radius:50%"></div>'
        + '<div style="position:absolute;left:14%;top:14%;color:#ff3a4e;font:bold 15px monospace">● REC</div>'
        + '<div class="vfl" style="position:absolute;left:0;right:0;bottom:16%;text-align:center;color:#fff;font:bold 14px monospace;text-shadow:0 0 4px #000"></div>'
        + '<div style="position:absolute;left:35%;right:35%;bottom:12.5%;height:6px;background:rgba(0,0,0,.4)"><div class="vfb" style="height:100%;width:0;background:#ffe14a"></div></div>';
      document.body.appendChild(vf);
    }
    vf.style.display = on ? 'block' : 'none';
    if (!on) return;
    vf.querySelector('.vfb').style.width = (clamp(k, 0, 1) * 100).toFixed(0) + '%';
    vf.querySelector('.vfl').textContent = label;
    vf.querySelector('.vfc').style.borderColor = k > 0 ? '#8dff5a' : '#ffe14a';
  }
  const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
  // is a building (a solid, or a roof over the line) between the camera and the target? 32 samples along the line
  function occluded(c, t) {
    const ty = t.y || 0;
    for (let i = 2; i < 31; i++) {
      const k = i / 32, x = c.x + (t.x - c.x) * k, y = c.y + (ty - c.y) * k, z = c.z + (t.z - c.z) * k;
      if (Math.hypot(x - t.x, z - t.z) < 3) continue;
      for (const b of L.solids) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y < (b.h || 0)) {
        // The screen and its deep rear truss share one box. The target itself can't block the shot.
        if (t.name === 'STARLITE DRIVE-IN SCREEN' && t.x > b.x0 && t.x < b.x1 && t.z > b.z0 && t.z < b.z1) continue;
        return true;
      }
    }
    return false;
  }
  let flashT = 0;

  function cameraShot(A, s) {
    const p = A.at, t = A.tgt, c = camera.position, f = player.pos;
    if (game.vehicle || game.swim.wet || Math.hypot(f.x - p.x, f.z - p.z) >= s.camera || Math.abs(f.y - p.y) >= 1) return 'GET UP TO THE SPOT FIRST';
    if (c.distanceTo(_v.set(t.x, t.y, t.z)) >= s.dist) return 'GET CLOSER';
    camera.updateMatrixWorld();
    _v.project(camera);
    if (_v.z < -1 || _v.z >= 1 || Math.abs(_v.x) >= 0.42 || Math.abs(_v.y) >= 0.42) return 'FRAME IT IN THE YELLOW BOX';
    if (occluded(c, t)) return 'SOMETHING IS IN THE WAY';
    return '';
  }

  // Keep the handheld controls and shutter shared with the album. A story shot
  // only needs the composed subject, even when it earns no album page.
  const park = game.park, parkKey = park.key, parkCamUpdate = park.camUpdate, parkExtraButtons = park.extraButtons;
  park.key = (e) => {
    const A = hooks.active(), s = A?.m.steps[A.si];
    const framed = s?.camera && park.S.scope?.kind === 'cam' && (e.code === 'Space' || e.code === 'Enter') && !cameraShot(A, s);
    const handled = parkKey(e);
    if (framed && handled) {
      park.drop();
      stats.photos++;
      hud.toast('SNAP!', 'GOT THE SHOT');
      hooks.finish();
    }
    return handled;
  };
  park.camUpdate = (dt) => {
    parkCamUpdate(dt);
    const A = hooks.active(), s = A?.m.steps[A.si];
    if (!s?.camera || park.S.scope?.kind !== 'cam') return;
    const why = cameraShot(A, s);
    viewfinder(true, why ? 0 : 1, why || 'SNAP!');
    if (game.input.clicked) park.key({ code: 'Space' });
  };
  park.extraButtons = () => {
    const buttons = parkExtraButtons();
    const A = hooks.active(), s = A?.m.steps[A.si];
    if (s?.camera && !game.busy && !game.inside && !game.vehicle && !game.act.mode && !buttons.some(([key]) => key === 'KeyB')) {
      return [...buttons, ['KeyB', 'CAMERA']];
    }
    return buttons;
  };

  // ---- the follow: Marty's convertible on its path -------------------------------------------------------------
  function storyCar(kind, type, color, x, z, yaw) {
    const c = vehicles.cars.find((k) => k.spare && k.kind === kind && k.off && !k.driven) || vehicles.cars.find((k) => k.spare && k.kind === kind && !k.driven && !k.homeCar && Math.hypot(k.x - player.pos.x, k.z - player.pos.z) > 60);
    if (!c) return null;
    vehicles.setType(c, type, color);
    Object.assign(c, { off: false, x, z, y: 0, yaw, vx: 0, vy: 0, vz: 0, spin: 0, tvx: 0, tvz: 0, air: false, park: { x, z, yaw }, wreck: false, burn: 0, homeCar: 'story' });
    game.damage.repair(c); vehicles.paint(c, color);
    return c;
  }
  function pathCar(F) {
    const [[x, z], [tx, tz]] = F.pts;
    const c = storyCar('car', F.type, F.color, x, z, Math.atan2(tx - x, tz - z));
    if (c && F.height) c.y = c.gy = F.height(x, z);
    return c;
  }
  function releaseCar(c, hide) { if (!c) return; c.homeCar = null; if (hide && !c.driven) c.off = true; }

  // ---- the steps ----------------------------------------------------------------------------------------------
  const tileAt = (x, z) => { const { NX, NZ, T } = STAGE, i = Math.floor((x - STAGE.x + NX * T / 2) / T), j = Math.floor((z - STAGE.z + NZ * T / 2) / T); return i >= 0 && i < NX && j >= 0 && j < NZ ? [i, j] : null; };
  const tileCol = new THREE.Color();
  function litTiles(hot, t) {
    const im = P.tiles; if (!im) return;
    const { NX, NZ } = STAGE, at = tileAt(player.pos.x, player.pos.z);
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const h = hot && hot[0] === i && hot[1] === j, me = at && at[0] === i && at[1] === j;
      tileCol.set(h ? (Math.sin(t * 10) > 0 ? '#ffe14a' : '#ff2bd1') : me ? '#18f0ff' : (i + j + Math.floor(t * 2)) % 3 === 0 ? '#5a2a8a' : '#2a2150');
      im.setColorAt(i * NZ + j, tileCol);
    }
    im.instanceColor.needsUpdate = true;
  }
  function newStageTile(A) {
    const { NX, NZ } = STAGE, at = tileAt(player.pos.x, player.pos.z);
    let i, j, n = 0;
    do { i = Math.floor(Math.random() * NX); j = Math.floor(Math.random() * NZ); n++; }
    while (n < 50 && ((A.tile && Math.abs(i - A.tile[0]) + Math.abs(j - A.tile[1]) < 2) || (at && at[0] === i && at[1] === j)));
    A.tile = [i, j];
  }
  const onStage = (m = 2) => Math.abs(player.pos.x - STAGE.x) < STAGE.NX * STAGE.T / 2 + m && Math.abs(player.pos.z - STAGE.z) < STAGE.NZ * STAGE.T / 2 + m && !game.vehicle;

  const S = {
    cake_delivery: createCakeDelivery(game, scene, spot(CAKE_RUN.steps[0].at), hooks.cakeDone),
    boat_route: {
      begin(A, s) {
        A.pts = s.points.map(spot);
        // (lent once the scene before it is over and you are back on your feet: missions.js update)
        if (s.boat) A.lend = { s, toward: A.pts[0], at: s.from ? spot(s.from) : null };
      },
    },
    // lend the step's craft if you are not on a boat: at the marina (or where the last step ended, on a retry)
    lend(A, s, toward, at) {
      if (game.vehicle && game.vehicle.boat) return;
      if (game.vehicle) game.rules.leaveVehicle();
      const from = at || { x: -812, z: 246 };           // off the tip of the marina pier, open water ahead
      game.boats.loan(s.boat, { x: from.x, z: from.z, yaw: Math.atan2(toward.x - from.x, toward.z - from.z) }); stats.loans++;
    },
    wheel: {
      begin(A) { A.revs = game.pier.state().stats.revs; },
      update(A) { const st = game.pier.state(); if (st.stats.revs > A.revs && !game.pier.riding && game.busy !== BUSY.RIDE) return 'done'; return null; },
      target() { return TICKET_SPOT; },
    },
    follow: {
      begin(A, s) {
        const F = FOLLOW_PATHS[s.target];
        if (A.car) releaseCar(A.car, true);
        A.car = pathCar(F);
        A.arrived = false;
        A.F = F; A.seg = 0; A.d = 0; A.go = false; A.wait = 0; A.close = 0; A.lost = 0; stats.follows++;
      },
      update(A, s, dt) {
        const c = A.car, F = A.F, p = F.pts;
        if (!c || c.off) return 'THE CAR GOT AWAY';
        if (game.vehicle === c) return 'MARTY SPOTTED YOU';
        const f = game.focus(), d = Math.hypot(f.x - c.x, f.z - c.z);
        if (!A.go) { A.wait += dt; c.vx = c.vz = 0; if (d < 70 || A.wait > 45) { A.go = true; hud.toast('HE IS MOVING', `STAY BETWEEN ${s.gap[0]} AND ${s.gap[1]} M BEHIND`); } A.gapTxt = 'IDLING ON THE BOULEVARD'; return null; }
        // drive along the path: slower round the corners
        const a = p[A.seg], b = p[A.seg + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const toEnd = len - A.d, sp = F.speed * (toEnd < 14 || A.d < 8 ? 0.55 : 1);
        A.d += sp * dt;
        if (A.d >= len) { A.d -= len; A.seg++; if (A.seg >= p.length - 1) { A.seg = p.length - 2; A.d = Math.hypot(p[p.length - 1][0] - p[p.length - 2][0], p[p.length - 1][1] - p[p.length - 2][1]); A.arrived = true; } }
        const a2 = p[A.seg], b2 = p[A.seg + 1], l2 = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) || 1, ux = (b2[0] - a2[0]) / l2, uz = (b2[1] - a2[1]) / l2;
        const yaw = Math.atan2(ux, uz);
        Object.assign(c, { x: a2[0] + ux * A.d, z: a2[1] + uz * A.d, y: 0, vx: A.arrived ? 0 : ux * sp, vz: A.arrived ? 0 : uz * sp, vy: 0 });
        if (F.height) c.y = c.gy = F.height(c.x, c.z);
        if (P.repeater?.visible) P.repeater.position.set(c.x, c.y + 3.2, c.z);
        c.yaw += (((yaw - c.yaw + PI * 3) % (PI * 2)) - PI) * (1 - Math.exp(-6 * dt));
        // the gap: too close and he sees you, too far and he is gone
        if (d < s.gap[0]) { A.close += dt; A.gapTxt = 'TOO CLOSE!'; } else A.close = Math.max(0, A.close - dt * 0.5);
        if (d > s.gap[1]) { A.lost += dt; A.gapTxt = 'FALLING BEHIND!'; } else A.lost = Math.max(0, A.lost - dt);
        if (d >= s.gap[0] && d <= s.gap[1]) A.gapTxt = `GAP ${Math.round(d)} M · GOOD`;
        if (A.close > 2.5) return 'MARTY SPOTTED YOU';
        if (A.lost > 6) return 'YOU LOST HIM';
        if (A.arrived && d < s.gap[1]) return 'done';
        return null;
      },
      target(A) { return A.car; },
      end(A, s, retry = false) { releaseCar(A.car, retry); A.car = null; },
    },
    photo: {
      begin(A, s) {
        if (s.target === 'PIRATE REPEATER DISH') {
          const p = spot(s.target);
          prop('repeater').position.set(p.x, p.y, p.z);
          A.photoVan = pathCar(FOLLOW_PATHS[A.m.steps[A.si + 1].target]);
        }
        A.why = s.camera ? 'CAMERA' : null;
        A.hold = 0; A.tgt = spot(s.target); A.at = s.at ? spot(s.at) : null;
        if (s.target === 'MOONLITE SIGN') prop('dangle');
        A.lastQ = camera.quaternion.clone();
      },
      update(A, s, dt) {
        if (s.camera) return null;
        const t = s.target === 'MOONLITE SIGN' && P.dangleAt ? P.dangleAt : A.tgt, f = game.focus(), fy = f.y || 0;
        const dist = Math.hypot(t.x - camera.position.x, (t.y || 0) - camera.position.y, t.z - camera.position.z);
        const placed = !A.at || Math.hypot(f.x - A.at.x, f.z - A.at.z) < 45 && Math.abs(fy - A.at.y) < 20;
        // Use the rendered time and camera eye so a clock transition or orbit cannot bypass the shot conditions.
        const night = !s.night || nightAt(env.tod);
        const c = camera.position;
        const front = !s.front || (c.x - t.x) * s.front[0] + (c.z - t.z) * s.front[1] > 0;
        const on = placed && dist < (s.dist || 60) && !game.inside && !game.busy;
        if (!on) { viewfinder(false); A.hold = 0; A.why = A.at && !placed ? 'GET UP TO THE SPOT FIRST' : 'GET CLOSER'; return null; }
        if (!night || !front) {
          A.hold = 0;
          A.why = !night ? 'WAIT FOR NIGHTFALL' : 'MOVE IN FRONT OF THE SCREEN';
          viewfinder(true, 0, A.why);
          return null;
        }
        _v.set(t.x, t.y || 0, t.z).project(camera);
        const framed = _v.z >= -1 && _v.z < 1 && Math.abs(_v.x) < 0.42 && Math.abs(_v.y) < 0.42, blocked = framed && occluded(c, t);
        _q.copy(camera.quaternion); const turn = A.lastQ.angleTo(_q) / Math.max(dt, 1e-3); A.lastQ.copy(_q);
        const steady = turn < 0.9;
        A.hold = framed && steady && !blocked ? A.hold + dt : Math.max(0, A.hold - dt * 2);
        A.why = blocked ? 'SOMETHING IS IN THE WAY' : framed ? (steady ? 'HOLD IT...' : 'HOLD STILL') : 'FRAME IT IN THE YELLOW BOX';
        viewfinder(true, A.hold / 1.0, A.why);
        if (A.hold >= 1.0) { viewfinder(false); flashT = 0.25; $('fade').style.background = '#fff'; $('fade').classList.add('on'); setTimeout(() => { $('fade').classList.remove('on'); setTimeout(() => { $('fade').style.background = ''; }, 300); }, 120); audio.pickup(); stats.photos++; hud.toast('SNAP!', 'GOT THE SHOT'); return 'done'; }
        return null;
      },
      target(A, s) {
        if (s.camera) return A.at;
        const f = game.focus();
        return A.at && Math.hypot(f.x - A.at.x, f.z - A.at.z) > 45 ? A.at : A.tgt;
      },
      end(A) { viewfinder(false); releaseCar(A.photoVan, true); A.photoVan = null; },
    },
    wait_until: {
      begin(A, s) { A.fw = false; if (s.state === 'FIREWORKS') A.fwStarted = false; },
      update(A, s) {
        const t = env.tod, night = nightAt(t);
        if (s.state === 'DAWN') {
          const p = game.places.byKey(s.place);
          return !game.vehicle && !game.inside && Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 6
            && t >= DAWN_HOUR - 0.35 && t < DAWN_HOUR + 0.9 ? 'done' : null;
        }
        if (s.state === 'NIGHT') return night ? 'done' : null;
        if (s.state === 'STORM NIGHT') { if (!night) return null; env.setWeather('storm', 30); env.w.rain = Math.max(env.w.rain, 0.6); hud.toast('THE SQUALL ROLLS IN', 'RAIN, WIND AND LIGHTNING OVER THE BAY'); return 'done'; }
        if (s.state === 'FIREWORKS') {
          const show = t >= 21 || t < 3.5, F = game.fireworks;
          if (!show) return null;
          if (!F.on && !A.fwStarted) { if (perk('pinkteal') || hooks.job() === 'sky_bloom') F.palette = PINK_TEAL; F.start('story'); A.fwStarted = true; }
          if (F.on && F.state().t > 3) return 'done';
          if (!F.on && A.fwStarted) return 'done';
        }
        return null;
      },
      target(A, s) { return s.place ? game.places.byKey(s.place) : null; },
      label(A, s) { return game.input.touchMode ? '' : ' (N: SKIP TIME)'; },
    },
    buy: {
      begin() {},
      target(A, s) { return null; },
    },
    dive: {
      begin(A, s) { A.p = spot(s.at); prop('bell'); },
      update(A) {
        const p = A.p, d = Math.hypot(player.pos.x - p.x, player.pos.z - p.z), bed = bedAt(p.x, p.z);
        A.depth = d < 12 && game.swim && game.swim.wet ? player.pos.y : null;
        if (!game.vehicle && game.swim && game.swim.wet && d < 3.6 && player.pos.y < Math.max(bed + 1.9, WL - 1.4)) { stats.dives++; hud.toast('GOT IT', 'THE CORAL QUEEN\'S BRASS BELL · NOW SWIM IT BACK'); if (P.bell) P.bell.visible = false; return 'done'; }
        return null;
      },
      target(A) { return A.p; },
    },
    zap: {
      begin(A, s) {
        A.p = spot(s.at); A.t = null; A.armed = false;
        const C = game.combat; C.targets.length = 0; targets.length = 0;
        if (s.at === 'TRADEWIND DOCKS, CONTAINER GATE') { prop('gate'); for (const m of P.latches) { m.scale.set(1, 1, 1); target(m.position.x, 1.4, m.position.z, 0.5, m); } }
        else { prop('palms'); for (const m of P.palmT) { m.scale.set(1, 1, 1); target(m.position.x, 1.7, m.position.z, 1.0, m); } }
        for (const q of targets) C.targets.push(q);
        if (!C.armed()) { C.grant('pop', 60); hud.toast('A LOANER ZAP POPPER', 'ZIZI SLIPPED IT INTO YOUR BAG · CLICK / R TO FIRE'); }
        else if (!game.arms.cur) { const w = ['pop', 'prism', 'arc', 'candle', 'bang'].find((id) => game.arms.owned[id] && game.arms.ammo[id] > 0); if (w) game.combat.set(w); }
        A.left = targets.length;
      },
      update(A, s) {
        const f = game.focus();
        if (!A.armed && Math.hypot(f.x - A.p.x, f.z - A.p.z) < 40) { A.armed = true; A.t = s.time; }
        if (A.armed && A.tStart === undefined) A.tStart = s.time;
        A.left = targets.filter((q) => q.alive).length;
        if (!A.left) return 'done';
        if (!game.combat.armed()) return 'OUT OF AMMO';
        return null;
      },
      label(A, s) { return A.armed ? ` (${s.targets.length - A.left}/${s.targets.length})` : ' · HEAD THERE FIRST'; },
      target(A) { return A.p; },
      end() { game.combat.targets.length = 0; },
    },
    arcade: {
      begin(A) { A.best = 0; },
      update(A, s) {
        const ar = game.venues.arcade;
        if (ar.mode === 'play' && !ar.skin) A.best = Math.max(A.best, Math.floor(ar.score));
        if (game.busy === BUSY.ARCADE && ar.mode === 'play' && !ar.skin && ar.score >= s.targetScore) return 'done';
        return null;
      },
      label(A, s) { return ` · BEST THIS RUN ${A.best}`; },
    },
  };

  // ---- perks -------------------------------------------------------------------------------------------------
  const HOME_OFF = { penthouse: ['penthouse20', 0.2], houseboat: ['homes15', 0.15], villa: ['homes15', 0.15] };
  function applyPerk(id, first) {
    if (id === 'bomber' || id === 'rhinestone') save.gift[id] = true;
    if (id === 'rink') save.gift.chrome = true;
    if (id === 'starlite_jacket') save.gift.starlite = true;
    if (id === 'goldfin') save.vest = 1;
    if (id === 'turbo') game.combat.rateK = 0.8;
    if (id === 'pinkteal') game.fireworks.palette = PINK_TEAL;
    if (id === 'neonflash') { if (first) game.boats.gift('runabout', '#8ffff0'); else game.boats.tint('runabout', '#8ffff0'); }
    if (id === 'flamingoski') { if (first) game.boats.gift('jetski', '#ffb0d8'); else game.boats.tint('jetski', '#ffb0d8'); }
    if (id === 'shortcut') prop('ladder');
  }
  for (const id of save.perks) applyPerk(id, false);

  const api = {
    stats, P, npcs, STAGE, targets, spot, ringR, ringY, done, perk, radio, talkHere, stageWorld, tileAt,
    S, act2,
    hush() { radioQ.length = 0; },
    grant(id) { if (!id || save.perks.includes(id)) return; save.perks.push(id); stats.perks++; applyPerk(id, true); },
    homeDiscount(id) { const h = HOME_OFF[id]; return h && perk(h[0]) ? h[1] : 0; },
    // the side jobs open now (each from its giver's door)
    sideOpen: () => SIDE_JOBS.filter((m) => sideEligible(m) && tidewellOfferOpen(env, m)),
    // Continue restores an accepted job even if its next offer is closed.
    resumeSide: (id) => SIDE_JOBS.find((m) => m.id === id && m.resume && sideEligible(m)),
    // the extra people in a room: hidden unless the scene about to play has them, or they live there now
    dress(room, lines) {
      for (const k in room.npc) {
        const n = room.npc[k]; if (!n.extra) continue;
        n.g.visible = !!(lines && lines.some((l) => l[0] === k)) || (k === 'CORALINE') || (k === 'BEEP' && room.key === 'bar' && done('tin_heart'));
      }
    },
    barkPool(key) {
      const out = [];
      for (const k of BARK_SPEAKERS[key] || []) {
        if (BARK_AFTER[k] && done(BARK_AFTER[k])) for (const l of COUNTER_LINES_ACT2[k]) out.push([k, l]);
        if (PALISADE_BARK_AFTER[k] && done(PALISADE_BARK_AFTER[k])) for (const l of PALISADE_COUNTER_LINES[k]) out.push([k, l]);
        if (TIDEWELL_BARK_AFTER[k] && done(TIDEWELL_BARK_AFTER[k])) for (const l of TIDEWELL_COUNTER_LINES[k]) out.push([k, l]);
      }
      return out;
    },
    // the shop line a buy step adds
    shopExtra(kind, A) {
      const s = A && A.m.steps[A.si];
      if (!s || s.type !== 'buy' || s.place !== kind) return null;
      return { id: 'story_buy', name: s.item, note: s.note || 'For Leo\'s ledger. Just the one.', price: s.price || 25, story: true };
    },
    // the Sunbowl stage as a rink once Act II is done: the tiles light up under you
    tick(dt, A) {
      radioTick(dt);
      stageWorld(A);
      counterCast(A, dt);
      tidewellChatter(A);
      const t = timeU.value;
      if (P.dishes && P.dishes.visible) P.dishes.rotation.y = 0;
      if (P.pages && P.pages.visible) P.pageM.forEach((m, i) => { m.rotation.y = t * 2 + i; m.position.y = spot(['SOLSTICE LOWER LEDGE', 'GLASSWATER ATRIUM ROOF', 'TRADEWIND OVERPASS', 'SOLSTICE FORECOURT'][i]).y + 1.6 + Math.sin(t * 3 + i) * 0.25; });
      if (P.stage && P.stage.visible) { const s = A && A.m.steps[A.si], hot = s && s.type === 'tiles' && s.at ? A.tile : null; litTiles(hot, t); }
      for (const k in npcs) { const n = npcs[k]; if (n.g.visible && Math.hypot(n.g.position.x - player.pos.x, n.g.position.z - player.pos.z) < 40) n.tickFace(dt); }
      // Vex at the rink after the act: a line now and then when you skate past
      if (perk('rink') && npcs.VEX && npcs.VEX.x < 0 && npcs.VEX.g.visible && !game.busy && !game.vehicle) {
        api.vexT = (api.vexT || 0) - dt;
        if (api.vexT <= 0 && Math.hypot(player.pos.x - npcs.VEX.g.position.x, player.pos.z - npcs.VEX.g.position.z) < 5) {
          const lines = done(PALISADE_BARK_AFTER.VEX) ? COUNTER_LINES_ACT2.VEX.concat(PALISADE_COUNTER_LINES.VEX) : COUNTER_LINES_ACT2.VEX;
          hud.toast('VEX NAVARRO', lines[(api.vexN = (api.vexN || 0) + 1) % lines.length]);
          api.vexT = 25;
        }
      }
      // Officer Duarte's loudspeaker when a patrol car rolls by and you are clean
      if (done('sunbowl_encore') && !game.wanted && !game.busy && !game.inside) {
        api.offT = (api.offT || 30) - dt;
        if (api.offT <= 0) {
          api.offT = 45;
          const f = game.focus(), c = game.traffic && game.traffic.police && game.traffic.police.find((q) => !q.off && Math.hypot(q.x - f.x, q.z - f.z) < 22);
          if (c) { const L2 = COUNTER_LINES_ACT2.OFFICER; hud.toast('OFFICER DUARTE', L2[(api.offN = (api.offN || 0) + 1) % L2.length]); }
        }
      }
      if (flashT > 0) flashT -= dt;
    },
    onPat() {
      if (!done(BARK_AFTER.MARMALADE)) return;
      api.patN = (api.patN || 0) + 1;
      if (api.patN % 3 === 1) { const L2 = COUNTER_LINES_ACT2.MARMALADE; hud.toast('MARMALADE', L2[Math.floor(api.patN / 3) % L2.length]); }
    },
    // the outdoor tiles and dance (the Sunbowl stage)
    stageTiles: { begin(A) { prop('stage').visible = true; newStageTile(A); }, update(A, s) { const at = tileAt(player.pos.x, player.pos.z); if (at && !game.vehicle && at[0] === A.tile[0] && at[1] === A.tile[1]) { A.hits++; audio.pickup(); if (A.hits >= s.count) return 'done'; newStageTile(A); } return null; } },
    stageDance: {
      begin(A) {
        prop('stage').visible = true;
        if (game.vehicle) game.rules.leaveVehicle();
        player.pos.set(STAGE.x, 0.18, STAGE.z); player.floor = 0; player.yaw = 0;
        game.act.startDance(true);
        if (env.tod >= 21 || env.tod < 3.5) { const F = game.fireworks; if (!F.on) { if (perk('pinkteal')) F.palette = PINK_TEAL; F.start('story'); } }
      },
      update(A) { if (!onStage(4)) return 'YOU LEFT THE STAGE'; return null; },
    },
    onStage,
    viewfinder,
  };
  return api;
}
