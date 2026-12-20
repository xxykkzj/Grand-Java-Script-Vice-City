// Palisade Heights switchback trials. Only the best completed time survives a reload.
import * as THREE from 'three';
import { LANDMARKS, PALISADE, palisadeY } from '../world/palisade.js';

const A = LANDMARKS.t025, N = Math.PI, E = N / 2, S = 0, W = -E;
const gate = (x, z, yaw) => ({ x, z, y: palisadeY(x, z), yaw });
export const TRIAL_LIMIT = 240;
// T-025b: provisional placements. Each list runs start → ordered checkpoints → finish.
// Change just these points (yaw in the direction of travel). Keep the save IDs stable.
export const COURSES = [
  { id: 'hillclimb', mode: 'car', name: 'PALISADE HILL CLIMB', hint: 'Drive north through the white gate, then follow the gold rings.',
    gates: [
      A.hillclimbStart,
      gate(505, 31, N), gate(505, -20, N), gate(505, -68, N), gate(522, -88, E),
      gate(540, -64, S), gate(540, -8, S), gate(540, 42, S), gate(540, 71, S),
      gate(562, 88, E), gate(610, 88, E), gate(638, 88, E),
      gate(656, 65, N), gate(656, 18, N), gate(656, -28, N), gate(656, -77, N), gate(682, -95, E),
      A.hillclimbFinish,
    ] },
  { id: 'skate', mode: 'foot', name: 'SWITCHBACK SKATE', hint: 'Skate west through the white gate and race down to the viaduct.',
    gates: [
      A.skateStart,
      gate(685, -77, N), gate(669, -95, W),
      gate(656, -77, S), gate(656, -28, S), gate(656, 18, S), gate(656, 65, S),
      gate(638, 88, W), gate(610, 88, W), gate(562, 88, W),
      gate(540, 71, N), gate(540, 42, N), gate(540, -8, N), gate(540, -64, N),
      gate(522, -88, W), gate(505, -68, S), gate(505, -20, S), gate(505, 31, S),
      A.skateFinish,
    ] },
];

function crossed(a, b, g) {
  const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw);
  const before = (a.x - g.x) * fx + (a.z - g.z) * fz, after = (b.x - g.x) * fx + (b.z - g.z) * fz;
  if (before >= 0 || after < 0) return false;
  const k = before / (before - after);
  const dx = a.x - g.x + (b.x - a.x) * k, dz = a.z - g.z + (b.z - a.z) * k;
  return Math.abs(dx * fz - dz * fx) <= 6 && Math.abs(a.y + (b.y - a.y) * k - g.y) < 5;
}

export function createPalisade(game) {
  const { group } = game.palisadeWorld;
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(6, 0.16, 5, 24, N), new THREE.MeshBasicMaterial(), 4);
  rings.visible = false;
  group.add(rings);
  const timer = document.createElement('div');
  timer.id = 'palisadeTimer';
  timer.hidden = true;
  timer.style.cssText = 'position:absolute;top:calc(10px + var(--sat));left:50%;transform:translateX(-50%);padding:6px 10px;border:1px solid #ffe14a;border-radius:8px;background:#100923db;color:#ffe14a;font:bold clamp(11px,1.6vw,16px) var(--mono);white-space:nowrap';
  document.getElementById('hud').appendChild(timer);
  const last = new THREE.Vector3(), matrix = new THREE.Matrix4(), color = new THREE.Color();
  let runner = null, run = null, shown = null, index = -1;
  function show(course, next) {
    if (course === shown && next === index) return;
    shown = course; index = next;
    timer.hidden = next === 0;
    rings.visible = !!course;
    if (!course) return;
    const gates = course.gates, end = gates.length - 1;
    rings.count = 0;
    for (let i = next; i <= end; i++) {
      if (i !== end && i > next + (next ? 2 : 0)) continue;
      const g = gates[i];
      matrix.makeRotationY(g.yaw).setPosition(g.x, g.y, g.z);
      rings.setMatrixAt(rings.count, matrix);
      rings.setColorAt(rings.count++, color.set(!i || i === end ? '#ffffff' : i === next ? '#ffe14a' : '#ff864c'));
    }
    rings.instanceMatrix.needsUpdate = rings.instanceColor.needsUpdate = true;
    rings.computeBoundingSphere();
  }
  function finish() {
    const { id, name } = run.course, best = game.save.palisade.best;
    const time = +run.time.toFixed(2), faster = !best[id] || time < best[id];
    if (faster) { best[id] = time; game.persist(); }
    game.hud.toast(name, faster ? `NEW BEST · ${time.toFixed(2)} S` : `FINISH ${time.toFixed(2)} S · BEST ${best[id].toFixed(2)} S`);
    game.audio.pickup();
    run = null;
  }
  function reset() {
    run = runner = null;
    show(null, 0);
  }
  function update(dt) {
    const v = game.vehicle, p = game.focus();
    const free = !game.story.active && !game.inside && !game.busy && !game.act.mode && !game.swim.wet && !v?.wreck && !v?.sink
      && p.x >= PALISADE.x0 - 20 && p.x <= PALISADE.x1 && p.z >= PALISADE.z0 && p.z <= PALISADE.z1;
    if (!free && !runner) return;
    const course = free ? COURSES.find((c) => c.mode === game.mode) : null;
    if (run && (run.course !== course || runner !== p)) {
      run = null;
      game.hud.toast('TRIAL OFF', 'RETURN TO THE WHITE GATE');
    }
    if (course) {
      const gates = course.gates;
      if (run) {
        run.time += dt;
        const g = gates[run.next];
        const from = gates[run.next - 1], leg = Math.hypot(from.x - g.x, from.z - g.z);
        if (run.time > TRIAL_LIMIT || Math.hypot(p.x - g.x, p.z - g.z) > leg + 45) {
          game.hud.toast('TRIAL OFF', 'RETURN TO THE WHITE GATE');
          run = null;
        } else if (crossed(last, p, g)) {
          if (++run.next === gates.length) finish();
          else game.audio.blip(true);
        }
      } else if (runner === p && crossed(last, p, gates[0])) {
        run = { course, next: 1, time: 0 };
        const best = game.save.palisade.best[course.id];
        game.hud.toast(course.name, best ? `GO! · BEST ${best.toFixed(2)} S` : 'GO! · FOLLOW THE GOLD RINGS');
        game.audio.blip(true);
      }
      const target = gates[run?.next || 0];
      game.rules.blips.push({ x: target.x, z: target.z, color: run ? '#ffe14a' : '#ffffff', diamond: true, near: !run });
      last.copy(p);
    }
    runner = course ? p : null;
    show(course, run?.next || 0);
    if (run) timer.textContent = `${run.time.toFixed(2)} S · GATE ${run.next}/${course.gates.length - 1}`;
  }
  return { courses: COURSES, update, reset, get trial() { return run; } };
}
