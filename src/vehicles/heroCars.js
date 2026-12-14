// Close-up hero cars (T-004). The detailed models are in vehicles/heroCarModels.js (T-002): a body without
// wheels, one wheel mesh and the four hub positions. Up close (HERO_R) the nearest HERO_N cars of those types
// swap their usual model for the hero body plus four separate wheels that spin with the road speed and whose
// front pair steers. Further out the usual models stay (stretched to the hero length, so the swap does not
// change the car's size), and past LOD_LOW the stand-ins: the close-ups cost at most HERO_N bodies.
// Everything lives in vehicles.js's BatchedMesh (one call with multi-draw), painted through aFlag like the kit cars.
import * as THREE from 'three';
import { clamp, damp, angleDelta, merge } from '../core/util.js';
import * as HM from './heroCarModels.js';

export const HERO = { sedan: HM.sedan, coupe: HM.coupe, muscle: HM.muscle, taxi: HM.taxi, wedge: HM.wedge };
export const HERO_N = 10, HERO_R = 34;

// pure white takes the instance paint (aFlag 1), as in vehicles/types.js
function flag(g) {
  const c = g.attributes.color.array, n = g.attributes.position.count, f = new Float32Array(n);
  for (let i = 0; i < n; i++) f[i] = c[i * 3] === 1 && c[i * 3 + 1] === 1 && c[i * 3 + 2] === 1 ? 1 : 0;
  g.setAttribute('aFlag', new THREE.BufferAttribute(f, 1));
  return g;
}
// One pair per type per fleet. BatchedMesh copies the attributes, so only its ids need to live on.
export function heroTemplate(id) {
  const body = flag(HERO[id].body()), wheel = flag(HERO[id].wheel());
  body.computeBoundingBox();
  const { min, max } = body.boundingBox;
  return { body, wheel, length: max.z - min.z };
}

// The wedge uses the close-up with fixed wheels at middle distance. merge disposes its inputs.
export function heroWhole(id, template = heroTemplate(id)) {
  const parts = [template.body.clone()];
  for (const [x, y, z] of HERO[id].wheelAt) parts.push(template.wheel.clone().translate(x, y, z));
  return merge(parts);
}

const _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Vector4();
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);

// slots in the batch: a body and four wheels each, handed to the nearest eligible cars
export function createHeroLayer(batch, templates) {
  const bodyG = {}, wheelG = {};
  for (const id in templates) {
    const { body, wheel } = templates[id];
    bodyG[id] = batch.addGeometry(body);
    wheelG[id] = batch.addGeometry(wheel);
    body.dispose(); wheel.dispose();
  }
  const slots = [];
  for (let i = 0; i < HERO_N; i++) {
    const s = { car: null, type: 'sedan', body: batch.addInstance(bodyG.sedan), wheels: [] };
    for (let k = 0; k < 4; k++) s.wheels.push(batch.addInstance(wheelG.sedan));
    hide(s); slots.push(s);
  }
  function hide(s) {
    batch.setMatrixAt(s.body, HIDE); batch.setVisibleAt(s.body, false);
    for (const w of s.wheels) { batch.setMatrixAt(w, HIDE); batch.setVisibleAt(w, false); }
  }
  function release(s) { if (s.car) s.car.hero = null; s.car = null; hide(s); }
  const cand = [];
  return {
    slots,
    // once a frame: who gets a close-up. ok(c) says whether a car may have one at all
    assign(cars, eye, ok) {
      if (!eye) { for (const s of slots) if (s.car) release(s); return; }
      for (const s of slots) {
        const c = s.car;
        if (c && (!ok(c) || c.type !== s.type || (c.x - eye.x) ** 2 + (c.z - eye.z) ** 2 > (HERO_R + 4) ** 2)) release(s);
      }
      cand.length = 0;
      for (const c of cars) {
        if (c.hero || !HERO[c.type] || !ok(c)) continue;
        const d = (c.x - eye.x) ** 2 + (c.z - eye.z) ** 2;
        if (d < HERO_R * HERO_R) cand.push([d, c]);
      }
      if (!cand.length) return;
      cand.sort((a, b) => a[0] - b[0]);
      let k = 0;
      for (const s of slots) {
        if (s.car) continue;
        if (k >= cand.length) break;
        const c = cand[k++][1];
        s.car = c; c.hero = s;
        if (s.type !== c.type) {
          s.type = c.type;
          batch.setGeometryIdAt(s.body, bodyG[c.type]);
          for (const w of s.wheels) batch.setGeometryIdAt(w, wheelG[c.type]);
        }
        c.wheelA = c.wheelA || 0; c.steerV = 0; c.pyaw = c.yaw;
      }
    },
    // draw car c's close-up with its body matrix m4 (from vehicles.js) and its paint; steer is the driver's
    // input (-1..1) when someone holds the wheel, else null (the front wheels follow the turn)
    place(c, m4, paint, alpha, vf, steer, dt, visible) {
      const s = c.hero, H = HERO[c.type];
      batch.setMatrixAt(s.body, m4); batch.setVisibleAt(s.body, visible);
      batch.setColorAt(s.body, _c.set(paint.r, paint.g, paint.b, alpha));
      // the wheels roll with the road speed; the front pair turns with the steering (or with the car's turn rate)
      const r = H.wheelAt[0][1];
      c.wheelA = (c.wheelA + vf * dt / r) % (Math.PI * 2);
      const rate = dt > 0 ? angleDelta(c.pyaw ?? c.yaw, c.yaw) / dt : 0, base = Math.abs(H.wheelAt[0][2] - H.wheelAt[2][2]);
      c.pyaw = c.yaw;
      const want = steer !== null ? steer * 0.45 : clamp(rate * base / Math.max(Math.abs(vf), 2) * Math.sign(vf || 1), -0.5, 0.5);
      c.steerV = damp(c.steerV || 0, want, 10, dt);
      for (let k = 0; k < 4; k++) {
        const [x, y, z] = H.wheelAt[k];
        _e.set(c.wheelA, k < 2 && H.steerFront ? c.steerV : 0, 0);
        _w.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s);
        _m.multiplyMatrices(m4, _w);
        batch.setMatrixAt(s.wheels[k], _m); batch.setVisibleAt(s.wheels[k], visible);
        batch.setColorAt(s.wheels[k], _c.set(1, 1, 1, alpha));
      }
    },
    // nobody gets a close-up (indoors, a cutscene that hides the street)
    clear() { for (const s of slots) if (s.car) release(s); },
    stats() { return { used: slots.filter((s) => s.car).map((s) => s.car.type), cap: HERO_N, r: HERO_R }; },
  };
}
