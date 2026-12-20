// Dot's repeatable delivery. Only the current attempt owns the box and its sliding tier.
import * as THREE from 'three';
import { box, cyl, merge } from '../core/util.js';

export const CAKE_RADIUS = 0.16;
const STEP = 1 / 120;
const SLOW = 0.65;
const MAX_SLIDE = 0.55;

export const CAKE_RUN = {
  id: 'cake_run', giver: 'diner', title: 'THE CAKE RUN', blurb: 'MOONLITE MOTOR INN',
  steps: [{ type: 'cake_delivery', at: 'MOONLITE LOT', text: 'Stop in the Moonlite lot and step out.' }],
};
const GET_CAR = { text: 'Take the cake to the Moonlite lot in a road car.' };
const STEP_OUT = { text: 'Step out in the Moonlite lot.' };
const HAZEL_LINES = ['To another year on the coast. This one’s got character.'];

function capSlide(d) {
  const speed = Math.hypot(d.ux, d.uz);
  if (speed > MAX_SLIDE) { d.ux *= MAX_SLIDE / speed; d.uz *= MAX_SLIDE / speed; }
}

// vx/vz samples are local to one physics update. An impact supplies a change in velocity
// at the contact boundary. Spreading it over dt would apply friction and the speed cap
// for different lengths of time at different render rates.
function slideCake(d, dt, yaw, dvx, dvz, hitX, hitZ) {
  if (!(dt > 0)) return;
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  const dx = dvx - hitX, dz = dvz - hitZ;
  const fx = -0.22 * (-cos * dx + sin * dz) / dt;
  const fz = -0.22 * (sin * dx + cos * dz) / dt;
  const staticGrip = Math.hypot(fx, fz) <= 0.90;
  const count = Math.ceil(dt / STEP), h = dt / count;
  const drag = Math.exp(-4 * h);
  for (let i = 0; i < count; i++) {
    if (staticGrip && Math.hypot(d.ux, d.uz) < 0.005) { d.ux = d.uz = 0; break; }
    const wx = d.ux + fx * h, wz = d.uz + fz * h, speed = Math.hypot(wx, wz);
    const next = Math.min(MAX_SLIDE, Math.max(0, speed - SLOW * h) * drag);
    const scale = speed > 0 ? next / speed : 0;
    d.ux = wx * scale; d.uz = wz * scale;
    d.x += d.ux * h; d.z += d.uz * h;
    const r = Math.hypot(d.x, d.z);
    if (r > CAKE_RADIUS) {
      const nx = d.x / r, nz = d.z / r;
      d.x = nx * CAKE_RADIUS; d.z = nz * CAKE_RADIUS;
      const outward = Math.max(0, d.ux * nx + d.uz * nz);
      d.ux -= outward * nx; d.uz -= outward * nz;
    }
  }
  if (hitX || hitZ) {
    d.ux -= 0.22 * (-cos * hitX + sin * hitZ);
    d.uz -= 0.22 * (sin * hitX + cos * hitZ);
    capSlide(d);
  }
}

function scoreCake(d) {
  const q = Math.min(1, Math.hypot(d.x, d.z) / CAKE_RADIUS);
  const title = q <= 0.25 ? 'NEAT AS ICING' : q >= 0.75 ? 'RUINED ICING' : 'A LITTLE LEAN';
  const reward = 300 + Math.round(200 * (1 - q));
  return { title, reward, text: `THE CAKE RUN · +$${reward}` };
}

// The eastern apron leaves the Moonlite wall, stairs and Mango Grove carriageway clear.
const CAKE_SHOT = [-1010.6, 1.85, -126.65, -1014.25, 1.48, -124.85];
const TABLE = { x: -1014.25, z: -124.85 };
const CANDLES = [[-0.074, 0.018], [0.065, 0.046], [0.014, -0.077]];

function stageCake(scene, d) {
  const gold = '#d89c62', cream = '#fff1db', rose = '#ff8fb3';
  const fixed = [box(1.2, 0.08, 1.06, 0, 0.88, 0, '#257c7c')];
  for (const x of [-0.5, 0.5]) for (const z of [-0.43, 0.43]) fixed.push(box(0.07, 0.84, 0.07, x, 0.42, z, '#24555e'));
  fixed.push(cyl(0.42, 0.38, 0.036, 20, 0, 0.938, 0, '#ffd17c'));
  fixed.push(cyl(0.36, 0.37, 0.16, 20, 0, 1.036, 0, cream), cyl(0.367, 0.367, 0.032, 20, 0, 0.998, 0, rose));
  fixed.push(cyl(0.30, 0.31, 0.146, 20, 0, 1.189, 0, '#ffd2e1'), cyl(0.308, 0.307, 0.028, 20, 0, 1.15, 0, cream));
  const sliding = [cyl(0.135, 0.137, 0.014, 16, 0, 1.269, 0, gold), cyl(0.119, 0.124, 0.116, 16, 0, 1.334, 0, cream)];
  CANDLES.forEach(([x, z], i) => {
    sliding.push(cyl(0.011, 0.011, 0.078, 6, x, 1.431, z, ['#ff71ac', '#4ac9b8', '#b295fa'][i]));
    sliding.push(cyl(0, 0.016, 0.036, 6, x, 1.485, z, '#ffd364'));
  });
  const group = new THREE.Group();
  group.name = 'cake-run-table';
  group.position.set(TABLE.x, 0, TABLE.z);
  const base = new THREE.Mesh(merge(fixed), new THREE.MeshLambertMaterial({ vertexColors: true }));
  const top = new THREE.Mesh(merge(sliding), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#533527' }));
  // The tray faces east. Its local right/forward axes match the mirror and disc solver.
  group.rotation.y = Math.PI / 2;
  top.position.set(-d.x, 0, d.z);
  group.add(base, top);
  scene.add(group);
  return group;
}

export function createCakeDelivery(game, scene, target, finish) {
  const { vehicles, player, cut, camera, audio } = game;
  const postcard = document.getElementById('cakephoto');
  const print = document.getElementById('cakeprint');
  const view = document.getElementById('gl');
  let capture = 0;
  function closePostcard() {
    cancelAnimationFrame(capture);
    postcard.hidden = print.hidden = true;
    print.width = print.height = 1;
  }
  function openPostcard() {
    postcard.hidden = false;
    audio.shutter();
    // The loop queues its next draw before advancing the director. Copy that frame
    // before compositing clears the WebGL drawing buffer.
    capture = requestAnimationFrame(() => {
      if (postcard.hidden) return;
      print.hidden = false;
      const r = print.getBoundingClientRect(), v = view.getBoundingClientRect();
      if (!r.width || !r.height || !v.width || !v.height) { print.hidden = true; return; }
      const scale = Math.min(1, 800 / Math.max(r.width, r.height));
      print.width = Math.max(1, Math.round(r.width * scale));
      print.height = Math.max(1, Math.round(r.height * scale));
      const sx = view.width / v.width, sy = view.height / v.height;
      print.getContext('2d').drawImage(view, (r.left - v.left) * sx, (r.top - v.top) * sy,
        r.width * sx, r.height * sy, 0, 0, print.width, print.height);
    });
  }
  const inLot = (x, y, z) => Math.abs(y) < 0.45 && x >= -1014 && x <= -1006 &&
    (x - target.x) ** 2 + (z - target.z) ** 2 <= 25;
  const roadCar = (c) => c?.kind === 'car' && !c.off && !c.wreck && !c.sink;
  const stopped = (c) => roadCar(c) && !c.air && inLot(c.x, c.y, c.z) && Math.hypot(c.vx, c.vz) < 1;
  function unload(d) {
    d.car = null; d.parked = false; d.ux = d.uz = 0;
  }

  function photo(A, d) {
    unload(d);
    d.score = scoreCake(d);
    vehicles.roadMotion = null;
    d.table = stageCake(scene, d);
    const [x, y, z, tx, ty, tz] = CAKE_SHOT;
    const frame = () => {
      camera.position.set(x, y, z);
      camera.lookAt(tx, ty, tz);
      cut.setFov(25);
    };
    // Hazel speaks from beside the camera. The last beat holds a fixed postcard composition.
    const room = { ox: player.pos.x, oz: player.pos.z, oy: player.pos.y, me: [0, 0], npc: {}, idle() {}, clampCam() {} };
    room.wide = [x - room.ox, y, z - room.oz, tx - room.ox, ty, tz - room.oz];
    const [toast] = cut.talkBeats(room, [['HAZEL', HAZEL_LINES[0]]]);
    const speak = toast.tick;
    toast.tick = (k, dt, t) => { speak(k, dt, t); frame(); };
    cut.run([toast, {
      dur: 2,
      start() { frame(); },
      tick() {
        // The director can run start callbacks while skipping remaining beats.
        if (postcard.hidden) openPostcard();
      },
      end: closePostcard,
    }], () => finish(A), false);
  }

  return {
    begin(A) {
      const d = A.cake = { x: 0, z: 0, ux: 0, uz: 0, car: null, parked: false, table: null, score: null };
      const watcher = d.watcher = {
        car() {
          const c = game.vehicle;
          if (game.busy || game.cine.active || !c?.driven || !roadCar(c)) return null;
          if (d.car !== c) { unload(d); d.car = c; }
          return c;
        },
        sample(dt, yaw, dx, dz, hitX, hitZ) { slideCake(d, dt, yaw, dx, dz, hitX, hitZ); },
      };
      vehicles.roadMotion = watcher;
    },
    update(A) {
      const d = A.cake;
      if (game.vehicle && roadCar(game.vehicle)) {
        if (d.car !== game.vehicle) { unload(d); d.car = game.vehicle; }
        d.parked = stopped(d.car);
      } else {
        const c = d.car, p = player.pos;
        const delivered = d.parked && stopped(c) && !game.vehicle && !game.inside &&
          !game.swim.wet && !game.boats.aboard && player.onGround && inLot(p.x, p.y, p.z) &&
          Math.hypot(p.x - c.x, p.z - c.z) < c.radius + 2.5;
        unload(d);
        if (delivered) photo(A, d);
      }
    },
    text(A) {
      return A.cake.parked ? STEP_OUT.text : A.cake.car ? CAKE_RUN.steps[0].text : GET_CAR.text;
    },
    target(A) { return A.cake.score ? null : target; },
    down(A) { unload(A.cake); },
    end(A) {
      const d = A.cake;
      unload(d);
      if (vehicles.roadMotion === d.watcher) vehicles.roadMotion = null;
      closePostcard();
      if (d.table) {
        scene.remove(d.table);
        for (const mesh of d.table.children) { mesh.geometry.dispose(); mesh.material.dispose(); }
        d.table = null;
      }
    },
  };
}
