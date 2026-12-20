// Driftwood's two boats share a route with a half-lap offset, including the stop
// at the pier. Holding the route clock keeps both boats at separate viewpoints.
import * as THREE from 'three';
import { angleDelta, box, clamp, damp, merge } from '../core/util.js';
import { DRIFTWOOD_LADDERS } from '../world/driftwood.js';
import { FW, nightOf, showNight } from '../world/fireworks.js';
import { cruiseBoat } from '../vehicles/boatLightModels.js';
import { newPose, sitPose } from './moves.js';

const landing = DRIFTWOOD_LADDERS.find((ladder) => ladder.s === 1);
const DOCK = { x: landing.x - 1.5, z: landing.z };
const FARE = 20, DWELL = 14, SPEED = 5.5;
const berth = { x: landing.x + 4.55, z: landing.z - 9, yaw: Math.PI };
const loop = new THREE.CatmullRomCurve3([
  [berth.x, berth.z], [berth.x, 215], [berth.x, 250], [berth.x, 268],
  [69, 291], [115, 305],
  [199, 281], [208, 335], [155, 384], [64, 381], [-53, 366],
  [-119, 348], [-145, 312], [-120, 267], [-55, 250], [22, 279],
  [43, 310], [berth.x, 289], [berth.x, 267], [berth.x, 245], [berth.x, berth.z],
].map(([x, z]) => new THREE.Vector3(x, 0, z)));
loop.arcLengthDivisions = 800;
const travel = loop.getLength() / SPEED;
const lap = travel + DWELL, half = lap / 2, lookout = DWELL + (half - DWELL) / 2;
const lead = (half + 5) / 60;

// Bake the shared sitting pose into the hull batch. Leave the other benches
// available to the player and keep the crowd attached to the deck in the swell.
function passengers(model, seed) {
  const occupied = [0, 2, 3, 5, 7];
  const tops = ['#ff769f', '#32b6b6', '#ffd478', '#916adb', '#f6e9d6'];
  const skins = ['#a76a48', '#efc3a0', '#73482f', '#c78c61', '#daa579'];
  const o = newPose();
  const people = occupied.flatMap((index, i) => {
    const s = model.seats[index], top = tops[(seed + i) % tops.length], skin = skins[i];
    const hair = i % 2 ? '#30202c' : '#623728', pants = i % 2 ? '#364c6a' : '#423950';
    sitPose(s.y, 0, o, i, true);
    const figure = [
      box(0.43, 0.49, 0.25, 0, 1.18, 0, top),
      box(0.26, 0.28, 0.25, 0, 1.57, 0, skin),
      box(0.28, 0.10, 0.27, 0, 1.73, -0.018, hair),
    ];
    for (const side of [-1, 1]) {
      const arm = side < 0 ? o.aR : o.aL, leg = side < 0 ? o.lR : o.lL;
      figure.push(
        box(0.12, 0.39, 0.13, 0, -0.17, 0, top).rotateX(arm[0]).translate(side * 0.26, 1.38, 0),
        box(0.09, 0.09, 0.10, 0, -0.39, 0, skin).rotateX(arm[0]).translate(side * 0.26, 1.38, 0),
        box(0.17, 0.45, 0.18, 0, -0.21, 0, pants).rotateX(leg[0]).translate(side * 0.11, 0.92, 0),
        box(0.15, 0.39, 0.17, side * 0.11, 0.69, 0.37, pants),
        box(0.17, 0.10, 0.25, side * 0.11, 0.48, 0.42, '#ece5d9'),
      );
    }
    return figure.map((g) => g.rotateY(s.yaw).translate(s.x, s.fy + o.y, s.z));
  });
  model.solid = merge([model.solid, ...people]);
  model.seats = model.seats.filter((_, i) => !occupied.includes(i));
  return occupied.length;
}

// A short original synth loop, played through the game's music bus so it
// follows the same mute, pause and scene ducking as the lounge records.
function partyLoop(ctx) {
  const beat = 60 / 112, rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.round(16 * beat * rate), rate);
  const data = buffer.getChannelData(0);
  const notes = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]];
  for (let step = 0; step < 32; step++) {
    const [root, ...chord] = notes[Math.floor(step / 8)];
    const bass = 440 * 2 ** ((root - 69 + (step % 4 === 3 ? 12 : 0)) / 12);
    const key = 440 * 2 ** ((chord[step % 3] - 69) / 12);
    const first = Math.round(step * beat * rate / 2), last = Math.round((step + 1) * beat * rate / 2);
    for (let i = first; i < last; i++) {
      const t = (i - first) / rate, kick = t + (step % 2) * beat / 2;
      const attack = Math.min(1, t * 250);
      data[i] = attack * (0.40 * Math.sin(2 * Math.PI * bass * t) * Math.exp(-t * 13) +
        0.16 * Math.sin(2 * Math.PI * key * t) * Math.exp(-t * 18)) +
        0.23 * Math.sin(2 * Math.PI * (48 * kick + 2 * (1 - Math.exp(-kick * 35)))) * Math.exp(-kick * 28);
    }
  }
  return buffer;
}

export function createCruise(game, make, toWorld) {
  const { player, env, audio, hud, camera } = game;
  const neonMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const gangways = new THREE.BoxGeometry(2.05, 0.09, 1.25);
  const gangwayMat = new THREE.MeshLambertMaterial({ color: '#d0a578' });
  const boats = [0, 1].map((seed) => {
    const model = cruiseBoat(seed);
    const guests = passengers(model, seed);
    // The staircase reaches the top of the aft saloon wall before crossing it.
    // Allow for the foot collision radius at the wall's lower-deck face.
    model.blocks[0].y1 = 4.05;
    const spec = { ...model, name: 'FIREWORKS CRUISE', L: 26, B: 7.4, draft: 1.45, mass: 38, wave: 1, wake: 0.55, speed: SPEED };
    const b = make('cruise', 'cruise', berth, { spec, cruise: true, guests });
    b.mesh.name = 'cruise-hull';
    b.neon = new THREE.Mesh(model.neon, neonMat);
    b.neon.name = 'cruise-neon';
    b.neon.visible = false;
    b.gangway = new THREE.Mesh(gangways, gangwayMat);
    b.gangway.position.set(4.15, 1.08, -9);
    b.gangway.rotation.z = -0.45;
    b.mesh.add(b.neon, b.gangway);
    return b;
  });
  const point = new THREE.Vector3(), tangent = new THREE.Vector3(), forward = new THREE.Vector3();
  const source = { x: 0, y: 0, z: 0 };
  let phase = 0, holding = false, watched = false, sound = null, musicLevel = 0;
  const nearPier = () => !game.inside && player.onGround && player.pos.x < landing.x && Math.abs(player.pos.y) < 0.8 &&
    Math.hypot(player.pos.x - DOCK.x, player.pos.z - DOCK.z) < 2.3;
  const docked = () => boats.find((b) => b.docked);
  const beforeShow = () => {
    const h = env.tod, night = nightOf(env.day, h), fw = game.fireworks;
    if (!showNight(night) || env.weather === 'storm' || !fw) return false;
    if (fw.S.played !== night && h >= FW.start - lead && h < FW.start + FW.window) return true;
    return !!game.boats?.aboard?.boat.cruise && fw.S.seen !== night && fw.S.guaranteed !== night &&
      (h >= FW.start || h < FW.late);
  };

  function position(b, t, dt) {
    const oldX = b.x, oldZ = b.z;
    const u = Math.max(0, (t - DWELL) / travel);
    loop.getPointAt(u, point);
    loop.getTangentAt(u, tangent);
    b.docked = t < DWELL;
    b.x = point.x; b.z = point.z;
    b.vx = dt ? (b.x - oldX) / dt : 0;
    b.vz = dt ? (b.z - oldZ) / dt : 0;
    b.speed = Math.hypot(b.vx, b.vz);
    // Back out past the pier before turning the bow onto the sea leg.
    const backing = Math.PI * clamp(1 - (t - DWELL - 14) / 4, 0, 1);
    const yaw = b.docked ? berth.yaw : holding ? Math.atan2(FW.x - b.x, FW.z - b.z) : Math.atan2(tangent.x, tangent.z) + backing;
    const turn = angleDelta(b.yaw, yaw);
    const step = !dt || b.docked ? turn : damp(0, turn, 2, dt);
    b.yaw += step;
    b.yawRate = dt ? step / dt : 0;
    b.gangway.visible = b.docked;
  }
  boats.forEach((b, i) => position(b, i * half, 0));

  function music() {
    let dx = 0, dz = 0, distance = Infinity;
    if (game.started && !game.inside && audio.musicOn) for (const b of boats) {
      toWorld(b, 0, 5.7, 3.7, source);
      const x = source.x - camera.position.x, z = source.z - camera.position.z;
      const d = Math.hypot(x, source.y - camera.position.y, z);
      if (d < distance) { dx = x; dz = z; distance = d; }
    }
    musicLevel = 0.17 * clamp(1 - distance / 48, 0, 1) ** 2;
    if (!sound && musicLevel > 0) {
      const bus = audio.recordBus();
      if (!bus) return;
      const { ctx, out } = bus, gain = ctx.createGain(), pan = ctx.createStereoPanner();
      const track = ctx.createBufferSource();
      track.buffer = partyLoop(ctx);
      track.loop = true;
      gain.gain.value = 0;
      track.connect(pan); pan.connect(gain); gain.connect(out);
      track.start();
      sound = { ctx, gain, pan };
    }
    if (!sound) return;
    const { ctx, gain, pan } = sound, right = camera.matrixWorld.elements;
    const side = musicLevel ? clamp((dx * right[0] + dz * right[2]) / Math.max(distance, 5), -1, 1) : 0;
    pan.pan.setTargetAtTime(side, ctx.currentTime, 0.25);
    gain.gain.setTargetAtTime(musicLevel, ctx.currentTime, 0.25);
  }

  return {
    boats, dock: DOCK, nearPier, docked,
    get holding() { return holding; },
    get watched() { return watched; },
    get musicLevel() { return musicLevel; },
    step(dt) {
      const hold = game.fireworks?.on || beforeShow();
      const until = (lookout - phase + lap) % half;
      if (!hold || !holding) {
        holding = !!hold && until <= dt;
        phase = (phase + (holding ? until : dt)) % lap;
      }
      boats.forEach((b, i) => position(b, (phase + i * half) % lap, dt));
      music();
    },
    light(level) {
      neonMat.color.setScalar(2.4 * level);
      for (const b of boats) b.neon.visible = level > 0;
    },
    board(b, enter) {
      if (game.money < FARE) { hud.toast('CRUISE TICKET COSTS $20'); audio.blip(false); return; }
      game.money -= FARE;
      enter(b);
      audio.cash();
      game.persist();
      hud.toast('FIREWORKS CRUISE', 'F TO SIT / E FOR THE NEXT STOP');
    },
    watch() {
      const a = game.boats.aboard;
      if (watched || !holding || !a?.boat.cruise || a.ly < 4 || game.busy) return;
      camera.getWorldDirection(forward);
      const dx = FW.x - camera.position.x, dz = FW.z - camera.position.z;
      if ((forward.x * dx + forward.z * dz) / Math.hypot(dx, dz) < 0.65) return;
      watched = true;
      hud.toast('SUNNY', 'LOOK AT THAT. THE WHOLE BAY GOT DRESSED UP.');
    },
  };
}
