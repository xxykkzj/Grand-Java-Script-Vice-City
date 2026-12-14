// Sawgrass lagoon after dark: bounded additive water pulses and one point cloud for reed motes / jumping fish.
// Lazily built on the first nearby night; no day draws or simulation. Reads boat wakes and swim state only.
import * as THREE from 'three';
import { clamp, rng, timeU, pointScaleU, fogU, reducedMotion } from '../core/util.js';
import { quality } from '../core/quality.js';
import { LAGOON, parkBed } from './park.js';
import { WL } from './sea.js';
import { SUNNY_LINES } from '../game/parkLines.js';

const CAP = 64, LIFE = 4, MOTES = 200, FISH = 3, BADGE = 'Lagoon Afterglow';
const inside = (x, z) => Math.hypot(x - LAGOON.x, z - LAGOON.z) < LAGOON.r && parkBed(x, z) < WL - 0.08;
const night = (h) => h >= 21 || h < 4.5;
const fade = (age) => Math.pow(Math.max(0, 1 - age / LIFE), 2);

function createLagoon(park) {
  const group = new THREE.Group(); group.name = 'lagoon-glow';
  group.position.set(LAGOON.x, WL + 0.065, LAGOON.z); group.visible = false;
  park.group.add(group);
  const clock = { value: 0 }, strength = { value: 0 }, r = rng(7007);
  const uniforms = { uClock: clock, uNight: strength, ...fogU };
  const pulses = Array.from({ length: CAP }, () => ({ born: -LIFE, power: 0, source: '', x: 0, z: 0 }));
  const pulseData = new Float32Array((CAP + 1) * 4);
  const pulseAttr = new THREE.InstancedBufferAttribute(pulseData, 4).setUsage(THREE.DynamicDrawUsage);
  const geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  geo.setAttribute('aPulse', pulseAttr);
  const surface = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide, forceSinglePass: true, fog: false,
    vertexShader: /* glsl */`
      uniform float uClock; attribute vec4 aPulse;
      varying vec2 vQ; varying vec3 vW; varying float vAge, vPower, vMode;
      void main(){
        vQ = position.xz; vAge = max(0.0, uClock - aPulse.x); vPower = aPulse.z; vMode = aPulse.w;
        float radius = aPulse.y + (vMode > 1.5 ? 0.0 : vAge * 0.48);
        if (vMode < 1.5 && vAge >= 4.0) radius = 0.0;
        vec4 w = modelMatrix * instanceMatrix * vec4(position * radius, 1.0);
        vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform float uNight, uClock, uFogNear, uFogFar;
      varying vec2 vQ; varying vec3 vW; varying float vAge, vPower, vMode;
      void main(){
        float shore = length(vW.xz - vec2(${LAGOON.x.toFixed(1)}, ${LAGOON.z.toFixed(1)}));
        float edge = 1.0 - smoothstep(${(LAGOON.r - 1).toFixed(1)}, ${LAGOON.r.toFixed(1)}, shore);
        float d = length(vQ); if (d >= 1.0 || edge <= 0.0) discard;
        float a = pow(1.0 - d * d, 2.0);
        if (vMode > 1.5) a *= 0.8 + 0.2 * sin(vW.x * 1.1 + vW.z * 0.7 + uClock * 0.6);
        else {
          if (vMode > 0.5) a = (1.0 - smoothstep(0.025, 0.12, abs(d - 0.72))) * 0.8 + a * 0.16;
          a *= pow(max(0.0, 1.0 - vAge / 4.0), 2.0);
        }
        float fog = 1.0 - smoothstep(uFogNear, uFogFar, length(cameraPosition - vW));
        gl_FragColor = vec4(0.035, 0.95, 1.65, a * vPower * uNight * edge * fog);
        #include <colorspace_fragment>
      }`,
  }), CAP + 1);
  surface.name = 'lagoon-water-glow'; surface.renderOrder = 3; surface.frustumCulled = false;
  surface.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i <= CAP; i++) { surface.setMatrixAt(i, matrix); pulseData[i * 4] = -LIFE; }
  pulseData.set([0, LAGOON.r, 0.018, 2], 0);
  group.add(surface);

  // Follow the actual reed clumps, including the patchy banks, rather than placing fireflies over open water.
  const reeds = [];
  for (const sp of park.species) if (sp.id !== 'lily') for (let i = 0; i < sp.n; i++) {
    const o = i * 16, x = sp.mats[o + 12], z = sp.mats[o + 14], d = Math.hypot(x - LAGOON.x, z - LAGOON.z);
    if (d > LAGOON.r - 6 && d < LAGOON.r + 10) reeds.push([x, sp.mats[o + 13], z]);
  }
  const positions = new Float32Array((MOTES + FISH) * 3), info = new Float32Array((MOTES + FISH) * 4);
  for (let i = 0; i < MOTES; i++) {
    const a = r() * Math.PI * 2;
    const reed = reeds.length ? reeds[Math.floor(r() * reeds.length)] : [LAGOON.x + Math.cos(a) * 25, WL, LAGOON.z + Math.sin(a) * 25];
    positions.set([reed[0] - LAGOON.x + (r() - 0.5) * 0.8, Math.max(WL, reed[1]) - WL + 1.2 + r() * 1.1, reed[2] - LAGOON.z + (r() - 0.5) * 0.8], i * 3);
    info.set([0.10 + r() * 0.09, a, 0, 1], i * 4);
  }
  const pgeo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  const infoAttr = new THREE.BufferAttribute(info, 4).setUsage(THREE.DynamicDrawUsage);
  pgeo.setAttribute('position', posAttr); pgeo.setAttribute('aInfo', infoAttr);
  const life = new THREE.Points(pgeo, new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uScale: pointScaleU, uMotion: { value: reducedMotion ? 0.25 : 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: /* glsl */`
      uniform float uClock, uScale, uMotion; attribute vec4 aInfo;
      varying vec3 vW; varying float vKind, vAlpha, vAngle;
      void main(){
        vec3 p = position; vKind = aInfo.z; vAngle = aInfo.y; vAlpha = aInfo.w;
        if (vKind < 0.5) {
          p += vec3(sin(uClock * 0.45 + aInfo.y), sin(uClock * 0.7 + aInfo.y) * 0.4, cos(uClock * 0.38 + aInfo.y)) * 0.45 * uMotion;
          vAlpha *= 0.28 + 0.16 * sin(uClock * 1.1 + aInfo.y);
        }
        vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz;
        vec4 mv = viewMatrix * w;
        gl_PointSize = clamp(aInfo.x * uScale / max(0.5, -mv.z), 1.0, 48.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uNight, uFogNear, uFogFar;
      varying vec3 vW; varying float vKind, vAlpha, vAngle;
      void main(){
        if (vAlpha <= 0.0) discard;
        vec2 q = gl_PointCoord * 2.0 - 1.0;
        float a; vec3 col;
        if (vKind > 0.5) {
          q = mat2(cos(vAngle), -sin(vAngle), sin(vAngle), cos(vAngle)) * q;
          float body = dot(q * vec2(1.5, 3.7), q * vec2(1.5, 3.7));
          bool tail = q.x < -0.42 && q.x > -0.95 && abs(q.y) < (-q.x - 0.35) * 0.65;
          if (body > 1.0 && !tail) discard;
          a = 0.8; col = vec3(0.38, 0.75, 0.86);
        } else {
          float d = dot(q, q); if (d >= 1.0) discard;
          a = (1.0 - d) * (1.0 - d); col = vec3(0.12, 0.8, 1.0);
        }
        float fog = 1.0 - smoothstep(uFogNear, uFogFar, length(cameraPosition - vW));
        gl_FragColor = vec4(col, a * vAlpha * uNight * fog);
        #include <colorspace_fragment>
      }`,
  }));
  life.name = 'lagoon-motes-and-fish'; life.renderOrder = 4; life.frustumCulled = false; group.add(life);
  const fish = Array.from({ length: FISH }, (_, i) => ({ wait: 2 + i * 3, t: -1, x: 0, z: 0, yaw: 0 }));
  const stats = { wake: 0, paddle: 0, swim: 0, fish: 0, discoveries: 0 };
  let head = 0, seen = new WeakMap(), swimmer = null, ride = null, distance = 0;

  function emit(x, z, radius, power, mode, source) {
    if (!inside(x, z)) return;
    const i = head; head = (head + 1) % CAP;
    Object.assign(pulses[i], { born: clock.value, power, source, x, z });
    pulseData.set([clock.value, radius, power, mode], (i + 1) * 4);
    matrix.makeTranslation(x - LAGOON.x, 0, z - LAGOON.z); surface.setMatrixAt(i + 1, matrix);
    pulseAttr.needsUpdate = true; surface.instanceMatrix.needsUpdate = true; stats[source]++;
  }

  function discover(game) {
    // Read the live profile: Continue / New Game / Rewind may replace its park object.
    const badges = game.save.park.badges;
    if (badges.includes(BADGE)) return;
    badges.push(BADGE); game.persist(); stats.discoveries++;
    game.hud.toast('RANGER SUNNY · LAGOON AFTERGLOW', SUNNY_LINES.lagoon[0]);
  }

  function movement(game, dt) {
    for (const b of game.boats.boats) {
      if (b.off || b.down || b.air) { seen.delete(b); continue; }
      const prev = seen.get(b), sample = b.wk.last, stroke = Math.floor((b.stroke || 0) / Math.PI);
      // wk.last is the sample written by water.emit(); wakeSample() provides totals, not positions.
      if (sample && sample !== prev?.wake && timeU.value - sample.t < 0.6) {
        emit(sample.x, sample.z, clamp(sample.beam * 0.6, 0.7, 2.2), 0.48, 0, 'wake');
      }
      const speed = Math.hypot(b.vx, b.vz), d = prev ? Math.hypot(b.x - prev.x, b.z - prev.z) : 0;
      const moving = speed > 0.25 && d > 0 && d < Math.max(1, speed * dt * 3);
      if (b.spec.kind === 'kayak' && prev && stroke !== prev.stroke && inside(b.x, b.z)) {
        const side = stroke % 2 ? 1 : -1;
        emit(b.x + Math.cos(b.yaw) * side * 1.15, b.z - Math.sin(b.yaw) * side * 1.15, 0.65, 0.8, 1, 'paddle');
      }
      if (b === game.vehicle && b.spec.kind === 'kayak') {
        if (ride !== b || !moving || !inside(b.x, b.z) || !prev || !inside(prev.x, prev.z)) distance = 0;
        else if ((b.stroke || 0) !== prev.phase) distance += d;
        ride = b;
        if (distance >= 1.5) discover(game);
      }
      seen.set(b, { wake: sample, stroke, phase: b.stroke || 0, x: b.x, z: b.z });
    }
    if (ride !== game.vehicle) { ride = null; distance = 0; }
    const s = game.swim.S, p = game.player.pos;
    if (!game.vehicle && s.wet && s.mode === 'swim' && !s.submerged && inside(p.x, p.z)) {
      if (swimmer) {
        const d = Math.hypot(p.x - swimmer.x, p.z - swimmer.z);
        if (d > Math.max(1, s.speedXZ * dt * 3)) swimmer = null;
        else if (d > 0.001) {
          swimmer.travel += d;
          if (swimmer.travel >= 0.4) { emit(p.x, p.z, 0.8, 0.65, 1, 'swim'); swimmer.travel = 0; }
        }
      }
      if (!swimmer) swimmer = { travel: 0 };
      swimmer.x = p.x; swimmer.z = p.z;
    } else swimmer = null;
  }

  function wildlife(game, dt) {
    const focus = game.focus();
    for (let i = 0; i < FISH; i++) {
      const f = fish[i], n = MOTES + i;
      if (f.t < 0) {
        f.wait -= dt;
        if (f.wait > 0) continue;
        const a = r() * Math.PI * 2, rad = 5 + r() * 10;
        f.x = LAGOON.x + Math.cos(a) * rad; f.z = LAGOON.z + Math.sin(a) * rad; f.yaw = r() * Math.PI * 2;
        if (Math.hypot(f.x - focus.x, f.z - focus.z) < 7 || !inside(f.x, f.z)) { f.wait = 3; continue; }
        f.t = 0; emit(f.x, f.z, 0.5, 0.4, 1, 'fish');
      }
      f.t += dt;
      const k = Math.min(1, f.t / 1.1), x = f.x + Math.sin(f.yaw) * k * 2, z = f.z + Math.cos(f.yaw) * k * 2;
      // Fish slip under the surface when approached; these sprites have no collision or damage path.
      const fled = Math.hypot(x - focus.x, z - focus.z) < 5;
      if (k >= 1 || fled) {
        emit(x, z, 0.6, 0.55, 1, 'fish'); f.t = -1; f.wait = 7 + r() * 7; info[n * 4 + 3] = 0;
      } else {
        positions.set([x - LAGOON.x, 4 * k * (1 - k) * (reducedMotion ? 0.4 : 1.15), z - LAGOON.z], n * 3);
        info.set([0.9, Math.atan2(1 - 2 * k, 1), 1, 1], n * 4);
      }
    }
    posAttr.needsUpdate = true; infoAttr.needsUpdate = true;
  }

  return {
    group, surface, life,
    hide() {
      if (!group.visible) return;
      group.visible = false; surface.visible = life.visible = false; surface.count = 0; strength.value = 0;
      for (let i = 0; i < CAP; i++) { pulses[i].power = 0; pulseData[(i + 1) * 4] = -LIFE; }
      for (let i = 0; i < FISH; i++) { fish[i].t = -1; fish[i].wait = 2 + i * 3; info[(MOTES + i) * 4 + 3] = 0; }
      pulseAttr.needsUpdate = true; seen = new WeakMap(); swimmer = ride = null; distance = 0;
    },
    update(game, dt) {
      group.visible = surface.visible = life.visible = true; surface.count = CAP + 1;
      clock.value += dt;
      const h = game.env.tod, since = h >= 21 ? h - 21 : h + 3;
      strength.value = clamp(Math.min(since / 0.25, (7.5 - since) / 0.25), 0, 1);
      movement(game, dt); wildlife(game, dt);
    },
    // Read-only diagnostics use the same pulse powers / fade as the shader; no synthetic emit or reward hook.
    state() {
      const energy = { wake: 0, paddle: 0, swim: 0, fish: 0 };
      const live = pulses.filter((p) => p.power > 0 && clock.value - p.born < LIFE);
      for (const p of live) energy[p.source] += p.power * fade(clock.value - p.born) * strength.value;
      return { visible: group.visible, motes: MOTES, fish: fish.filter((f) => f.t >= 0).length,
        live: live.length, energy, samples: { ...stats }, strength: strength.value, time: clock.value,
        points: live.map((p) => ({ x: p.x, z: p.z, source: p.source })), badge: BADGE };
    },
  };
}

export function updateLagoonGlow(park, camera, dt) {
  const game = park.game, h = park.env?.tod;
  if (!game?.started || !night(h) || !park.group.visible || game.inside) { park.lagoonGlow?.hide(); return; }
  const near = Math.hypot(camera.position.x - LAGOON.x, camera.position.z - LAGOON.z) < (quality.high ? 150 : 110);
  if (!near) { park.lagoonGlow?.hide(); return; }
  const glow = park.lagoonGlow || (park.lagoonGlow = createLagoon(park));
  glow.update(game, Math.max(0, Math.min(dt, 0.1)));
}
