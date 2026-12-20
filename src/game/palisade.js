// Palisade Heights switchback trials and the Starlite Drive-In cinema.
// Best trial times and Drive-In visit counts persist in save.palisade (schema 7).
import * as THREE from 'three';
import { damp, reducedMotion } from '../core/util.js';
import { LANDMARKS, PALISADE, palisadeY } from '../world/palisade.js';

const A = LANDMARKS.t025, N = Math.PI, E = N / 2, S = 0, W = -E;
const gate = (x, z, yaw) => ({ x, z, y: palisadeY(x, z), yaw });
export const TRIAL_LIMIT = 240;

// Finalised Palisade switchback courses (T-025b): start -> ordered checkpoints -> finish.
// Yaw points along the direction of travel in radians (0 = +Z south, PI/2 = +X east, PI = -Z north, -PI/2 = -X west).
export const COURSES = [
  { id: 'hillclimb', mode: 'car', name: 'PALISADE HILL CLIMB', hint: 'Drive north through the white gate, then follow the gold rings.',
    gates: [
      A.hillclimbStart,
      gate(505, 6, N), gate(505, -32, N), gate(505, -68, N),
      gate(522, -88, E),
      gate(540, -64, S), gate(540, -16, S), gate(540, 30, S), gate(540, 71, S),
      gate(562, 88, E), gate(600, 88, E), gate(638, 88, E),
      gate(656, 65, N), gate(656, 18, N), gate(656, -30, N), gate(656, -77, N),
      gate(680, -95, E), gate(712, -95, E),
      A.hillclimbFinish,
    ] },
  { id: 'skate', mode: 'foot', name: 'SWITCHBACK SKATE', hint: 'Skate west through the white gate and race down to the viaduct.',
    gates: [
      A.skateStart,
      gate(692, -66, -2.09), gate(676, -82, -2.36), gate(666, -95, W),
      gate(656, -77, S), gate(656, -30, S), gate(656, 18, S), gate(656, 65, S),
      gate(638, 88, W), gate(600, 88, W), gate(562, 88, W),
      gate(540, 71, N), gate(540, 30, N), gate(540, -16, N), gate(540, -64, N),
      gate(522, -88, W),
      gate(505, -68, S), gate(505, -32, S), gate(505, 6, S), gate(505, 36, S),
      A.skateFinish,
    ] },
];

// Original 1980s Starlite Drive-In looping short reels (painted procedurally on the 26 m screen canvas).
const REEL_LEN = 18;
const REELS = [
  { id: 'neon_drifter', title: 'NEON DRIFTER' },
  { id: 'laser_reef', title: 'LASER REEF' },
  { id: 'synth_squad', title: 'SYNTH SQUAD 86' },
];

function crossed(a, b, g) {
  const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw);
  const before = (a.x - g.x) * fx + (a.z - g.z) * fz, after = (b.x - g.x) * fx + (b.z - g.z) * fz;
  if (before >= 0 || after < 0) return false;
  const k = before / (before - after);
  const dx = a.x - g.x + (b.x - a.x) * k, dz = a.z - g.z + (b.z - a.z) * k;
  return Math.abs(dx * fz - dz * fx) <= 6 && Math.abs(a.y + (b.y - a.y) * k - g.y) < 5;
}

function drawFilm(ctx, W, H, reelIdx, t, playing) {
  ctx.save();
  if (!playing) {
    // Idle Starlite marquee bumper: warm 80s sunburst & twinkling stars so the 26 m screen glows on the skyline
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#120a2e'); sky.addColorStop(0.55, '#3b155c'); sky.addColorStop(1, '#ff5f9a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // Radiating sunset beams from behind the horizon
    ctx.save(); ctx.translate(W / 2, H * 0.66);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 0.12;
      ctx.fillStyle = i % 2 ? 'rgba(255,212,71,0.12)' : 'rgba(24,240,255,0.10)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, W * 0.7, a, a + 0.18); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Twinkling stars
    for (let i = 0; i < 18; i++) {
      const sx = ((i * 67 + 19) % (W - 24)) + 12, sy = ((i * 37 + 11) % Math.floor(H * 0.48)) + 8;
      const a = 0.4 + 0.55 * Math.sin(t * 2.4 + i * 1.7);
      ctx.fillStyle = `rgba(255,244,214,${a.toFixed(2)})`;
      ctx.fillRect(sx, sy, 2.5, 2.5);
    }
    // Striped retro sun disc
    ctx.fillStyle = '#ffd447';
    ctx.beginPath(); ctx.arc(W / 2, H * 0.62, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3b155c';
    for (let y = H * 0.56; y < H * 0.80; y += 6) ctx.fillRect(W / 2 - 38, y, 76, 2.2);
    // Horizon dark water & marquee framing
    ctx.fillStyle = '#150d34'; ctx.fillRect(0, H * 0.68, W, H * 0.32);
    ctx.strokeStyle = '#18f0ff'; ctx.lineWidth = 2; ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.strokeStyle = '#ff2bd1'; ctx.lineWidth = 1.5; ctx.strokeRect(15, 15, W - 30, H - 30);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#18f0ff'; ctx.font = 'bold 26px monospace'; ctx.fillText('STARLITE DRIVE-IN', W / 2, 56);
    ctx.fillStyle = '#ffe14a'; ctx.font = 'bold 15px monospace'; ctx.fillText("TONIGHT'S FEATURE · NEON DRIFTER", W / 2, 82);
    ctx.fillStyle = '#f8eef8'; ctx.font = 'bold 12px monospace'; ctx.fillText('PARK IN A SPEAKER BAY · PRESS E TO WATCH', W / 2, H - 26);
    ctx.restore();
    return;
  }

  const bar = 18;
  const top = bar, bot = H - bar, mid = (top + bot) * 0.5;
  if (reelIdx === 0) {
    // REEL 1: NEON DRIFTER — outrun highway chase under a striped coastal sunset
    const g = ctx.createLinearGradient(0, top, 0, mid + 10);
    g.addColorStop(0, '#140b38'); g.addColorStop(0.55, '#6a1b6e'); g.addColorStop(1, '#ff6d8a');
    ctx.fillStyle = g; ctx.fillRect(0, top, W, mid - top + 10);
    // Striped setting sun
    const sx = W * 0.5 + Math.sin(t * 0.35) * 16;
    ctx.fillStyle = '#ffd55a';
    ctx.beginPath(); ctx.arc(sx, mid - 12, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6a1b6e';
    for (let s = 0; s < 5; s++) ctx.fillRect(sx - 36, mid - 10 + s * 6, 72, 2.2);
    // Distant coastal cliffs & palm silhouettes
    ctx.fillStyle = '#1c1038';
    ctx.beginPath(); ctx.moveTo(0, mid + 4); ctx.lineTo(75, mid - 16); ctx.lineTo(135, mid - 4); ctx.lineTo(250, mid - 6); ctx.lineTo(315, mid - 22); ctx.lineTo(W, mid + 4); ctx.closePath(); ctx.fill();
    // Perspective neon highway grid
    ctx.fillStyle = '#160d32'; ctx.fillRect(0, mid + 4, W, bot - mid);
    ctx.strokeStyle = '#18f0ff'; ctx.lineWidth = 1.4;
    for (let i = -7; i <= 7; i++) {
      ctx.beginPath(); ctx.moveTo(W * 0.5 + i * 16, mid + 4); ctx.lineTo(W * 0.5 + i * 68, bot); ctx.stroke();
    }
    const scroll = (t * 2.2) % 1;
    for (let j = 0; j < 7; j++) {
      const k = (j + scroll) / 7, y = mid + 4 + k * k * (bot - mid - 4);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // Asphalt road ribbon & dashed gold centreline
    ctx.fillStyle = '#251e3e';
    ctx.beginPath(); ctx.moveTo(W * 0.44, mid + 4); ctx.lineTo(W * 0.56, mid + 4); ctx.lineTo(W * 0.78, bot); ctx.lineTo(W * 0.22, bot); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 2.5;
    for (let j = 0; j < 5; j++) {
      const k0 = ((j + scroll) / 5), k1 = Math.min(1, k0 + 0.1);
      ctx.beginPath();
      ctx.moveTo(W * 0.5, mid + 4 + k0 * k0 * (bot - mid - 4));
      ctx.lineTo(W * 0.5, mid + 4 + k1 * k1 * (bot - mid - 4));
      ctx.stroke();
    }
    // Weaving 80s wedge sports car silhouette with glowing tail-lights
    const cx = W * 0.5 + Math.sin(t * 1.9) * 34, cy = bot - 26 + Math.sin(t * 9) * 1.2;
    ctx.fillStyle = '#141126';
    ctx.beginPath(); ctx.moveTo(cx - 34, cy + 12); ctx.lineTo(cx - 28, cy - 4); ctx.lineTo(cx - 16, cy - 16); ctx.lineTo(cx + 16, cy - 16); ctx.lineTo(cx + 28, cy - 4); ctx.lineTo(cx + 34, cy + 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5ad8ff'; ctx.fillRect(cx - 14, cy - 13, 28, 7);
    ctx.fillStyle = '#ff2bd1'; ctx.fillRect(cx - 26, cy, 14, 5); ctx.fillRect(cx + 12, cy, 14, 5);
    ctx.fillStyle = '#ffe14a'; ctx.fillRect(cx - 8, cy + 3, 16, 4);
    // Title banner
    ctx.fillStyle = '#ff6ae0'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'left';
    ctx.fillText('NEON DRIFTER', 14, top + 24);
  } else if (reelIdx === 1) {
    // REEL 2: LASER REEF — moonlit cove, leaping neon dolphin, speedboat & lighthouse beam
    const g = ctx.createLinearGradient(0, top, 0, mid + 6);
    g.addColorStop(0, '#09183a'); g.addColorStop(1, '#125478');
    ctx.fillStyle = g; ctx.fillRect(0, top, W, mid - top + 6);
    // Moon & sweeping golden lighthouse beam
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(84, top + 34, 18, 0, Math.PI * 2); ctx.fill();
    const beam = Math.sin(t * 1.1) * 0.25;
    ctx.fillStyle = 'rgba(255,225,74,0.18)';
    ctx.beginPath(); ctx.moveTo(324, mid - 34); ctx.lineTo(324 - 240, mid - 55 + beam * 120); ctx.lineTo(324 - 240, mid - 15 + beam * 120); ctx.closePath(); ctx.fill();
    // Lighthouse silhouette on far reef
    ctx.fillStyle = '#f2ece2'; ctx.fillRect(318, mid - 34, 12, 38);
    ctx.fillStyle = '#ff5470'; ctx.fillRect(318, mid - 24, 12, 8); ctx.fillRect(318, mid - 10, 12, 8);
    ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.arc(324, mid - 36, 5, 0, Math.PI * 2); ctx.fill();
    // Ocean waves
    ctx.fillStyle = '#0d345c'; ctx.fillRect(0, mid + 4, W, bot - mid);
    for (let row = 0; row < 4; row++) {
      ctx.strokeStyle = row % 2 ? '#18f0ff' : '#3ee6c8'; ctx.lineWidth = 2;
      ctx.beginPath();
      const baseY = mid + 14 + row * 17;
      for (let x = 0; x <= W; x += 12) {
        const y = baseY + Math.sin(x * 0.045 + t * (2.6 + row * 0.4) + row) * 4;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Leaping neon dolphin arc
    const phase = (t * 0.7) % 1;
    const dx = 95 + phase * 125, dy = mid + 14 - Math.sin(phase * Math.PI) * 52;
    ctx.save(); ctx.translate(dx, dy); ctx.rotate((phase - 0.5) * 1.4);
    ctx.fillStyle = '#3ef6ff';
    ctx.beginPath(); ctx.ellipse(0, 0, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-26, -7); ctx.lineTo(-24, 7); ctx.closePath(); ctx.fill();
    ctx.restore();
    // Retro speedboat skimming right -> left
    const bx = ((W + 80) - ((t * 58) % (W + 140))), by = bot - 20 + Math.sin(t * 7) * 2;
    ctx.fillStyle = '#f6efe4';
    ctx.beginPath(); ctx.moveTo(bx - 30, by); ctx.lineTo(bx + 26, by); ctx.lineTo(bx + 32, by - 10); ctx.lineTo(bx - 16, by - 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff4fa3'; ctx.fillRect(bx - 22, by - 6, 48, 3);
    ctx.fillStyle = '#18f0ff'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'left';
    ctx.fillText('LASER REEF', 14, top + 24);
  } else {
    // REEL 3: SYNTH SQUAD 86 — skyline equalizer, starburst fireworks & skating trio
    const g = ctx.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, '#180934'); g.addColorStop(0.65, '#3d1666'); g.addColorStop(1, '#1d103c');
    ctx.fillStyle = g; ctx.fillRect(0, top, W, bot - top);
    // Starburst fireworks in the upper sky
    for (let f = 0; f < 2; f++) {
      const p = (t * 0.6 + f * 0.5) % 1;
      const fx = f ? 285 : 105, fy = top + 34 + f * 12, rad = 6 + p * 26;
      ctx.strokeStyle = f ? `rgba(24,240,255,${(1 - p).toFixed(2)})` : `rgba(255,212,71,${(1 - p).toFixed(2)})`;
      ctx.lineWidth = 2;
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(fx + Math.cos(a) * rad * 0.35, fy + Math.sin(a) * rad * 0.35);
        ctx.lineTo(fx + Math.cos(a) * rad, fy + Math.sin(a) * rad);
        ctx.stroke();
      }
    }
    // Skyline equalizer towers pulsing to a synth beat
    for (let i = 0; i < 16; i++) {
      const h = 18 + Math.abs(Math.sin(t * 4.2 + i * 0.7)) * 46;
      ctx.fillStyle = i % 2 ? '#ff2bd1' : '#18f0ff';
      ctx.globalAlpha = 0.65;
      ctx.fillRect(10 + i * 23, mid + 24 - h, 16, h);
    }
    ctx.globalAlpha = 1;
    // Lit neon boardwalk & three gliding skaters
    ctx.fillStyle = '#24164a'; ctx.fillRect(0, mid + 24, W, bot - mid - 24);
    ctx.fillStyle = '#ffe14a'; ctx.fillRect(0, mid + 24, W, 2.5);
    const cols = ['#ff5fa8', '#18f0ff', '#ffe14a'];
    for (let s = 0; s < 3; s++) {
      const sx = ((t * 64 + s * 115) % (W + 40)) - 20;
      const bob = Math.abs(Math.sin(t * 6 + s * 2)) * 5;
      const sy = bot - 16 - bob;
      ctx.fillStyle = cols[s];
      ctx.beginPath(); ctx.arc(sx, sy - 24, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(sx - 5, sy - 18, 10, 14);
      ctx.strokeStyle = cols[s]; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx - 2, sy - 4); ctx.lineTo(sx - 7, sy + 6); ctx.moveTo(sx + 2, sy - 4); ctx.lineTo(sx + 8, sy + 6); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - 9, sy + 6, 5, 3); ctx.fillRect(sx + 5, sy + 6, 5, 3);
    }
    ctx.fillStyle = '#ffe14a'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'left';
    ctx.fillText('SYNTH SQUAD 86', 14, top + 24);
  }

  // Cinema letterbox bars, subtle projector scanlines & reel header
  ctx.fillStyle = '#090612';
  ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = bar; y < H - bar; y += 4) ctx.fillRect(0, y, W, 1);
  ctx.fillStyle = '#ffe14a'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'right';
  ctx.fillText(`STARLITE DRIVE-IN · REEL ${reelIdx + 1}/${REELS.length}`, W - 10, 13);
  ctx.fillStyle = '#c8c4dc'; ctx.textAlign = 'left';
  ctx.fillText('1-3 REELS · E / ESC STOP · DRIVE TO LEAVE', 10, H - 5);
  ctx.restore();
}

export function createPalisade(game) {
  const { group } = game.palisadeWorld;
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(6, 0.16, 5, 24, N), new THREE.MeshBasicMaterial(), 4);
  rings.visible = false;
  group.add(rings);

  // Starlite Drive-In 26 m x 14 m animated cinema screen (1 draw call, 2 tris, culled with Palisade Heights)
  const D = LANDMARKS.driveIn;
  const screenCv = document.createElement('canvas');
  screenCv.width = 384; screenCv.height = 208;
  const screenCtx = screenCv.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenCv);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.generateMipmaps = false;
  screenTex.minFilter = THREE.LinearFilter;
  screenTex.magFilter = THREE.LinearFilter;
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 14),
    new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }),
  );
  const syaw = D.screen.yaw || 0;
  // Offset +0.66 m along the screen's +Z face (0.08 m clear of the off-white backing slab at 0.58 m)
  screenMesh.position.set(
    D.screen.x + Math.sin(syaw) * 0.66,
    D.screen.y + 12.6,
    D.screen.z + Math.cos(syaw) * 0.66,
  );
  screenMesh.rotation.y = syaw;
  group.add(screenMesh);

  const timer = document.createElement('div');
  timer.id = 'palisadeTimer';
  timer.hidden = true;
  timer.style.cssText = 'position:absolute;top:calc(10px + var(--sat));left:50%;transform:translateX(-50%);padding:6px 10px;border:1px solid #ffe14a;border-radius:8px;background:#100923db;color:#ffe14a;font:bold clamp(11px,1.6vw,16px) var(--mono);white-space:nowrap';
  document.getElementById('hud').appendChild(timer);

  const last = new THREE.Vector3(), matrix = new THREE.Matrix4(), color = new THREE.Color();
  const camTarget = new THREE.Vector3(), camLook = new THREE.Vector3(D.screen.x, D.screen.y + 11.8, D.screen.z + 0.66);
  let runner = null, run = null, shown = null, index = -1;

  // Drive-In playback state
  let watch = null;                  // { bay, vehicle, reel, t }
  let dismissedBay = null;           // bay just stopped via E so a second E exits the car instead of looping back in
  let dismissedVehicle = null;
  let screenClock = 0, paintCd = 0, paintedFrames = 0;

  function paintScreen(playing) {
    drawFilm(screenCtx, screenCv.width, screenCv.height, watch ? watch.reel : 0, watch ? watch.t : screenClock, playing);
    screenTex.needsUpdate = true;
    paintedFrames++;
  }
  paintScreen(false);

  function nearestBay(p) {
    let best = null, bd = 4.8;
    for (const b of D.bays) {
      if (Math.abs((p.y || 0) - b.y) > 2.8) continue;
      const d = Math.hypot(p.x - b.x, p.z - b.z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  function bayAvailable() {
    if (game.busy || game.inside || game.story.active || game.swim.wet || run) return null;
    const v = game.vehicle, p = game.focus();
    const bay = nearestBay(p);
    if (!bay || bay === dismissedBay) return null;
    if (v) {
      if ((v.kind !== 'car' && v.kind !== 'bike') || v.wreck || v.sink) return null;
      if (Math.hypot(v.vx, v.vz) > 4.0) return null;
      return bay;
    }
    if (game.vehicles.nearest(game.player.pos)) return null;
    return bay;
  }

  function startWatch(bay) {
    watch = { bay, vehicle: game.vehicle || null, reel: 0, t: 0 };
    dismissedBay = null;
    dismissedVehicle = null;
    if (!game.save.palisade) game.save.palisade = { best: {}, driveInVisits: 0 };
    game.save.palisade.driveInVisits = (game.save.palisade.driveInVisits || 0) + 1;
    game.persist();
    paintCd = 0;
    paintScreen(true);
    game.hud.toast('STARLITE DRIVE-IN', `NOW SHOWING: ${REELS[0].title} · E TO STOP`);
    game.audio.blip(true);
    return true;
  }

  function stopWatch(silent = false) {
    if (!watch) return false;
    dismissedBay = watch.bay;
    dismissedVehicle = game.vehicle || null;
    watch = null;
    paintCd = 0;
    paintScreen(false);
    if (!silent) game.audio.blip(false);
    return true;
  }

  function setReel(idx) {
    if (!watch || idx < 0 || idx >= REELS.length) return false;
    watch.reel = idx;
    watch.t = 0;
    paintCd = 0;
    paintScreen(true);
    game.hud.toast('STARLITE DRIVE-IN', `REEL ${idx + 1}/3 · ${REELS[idx].title}`);
    game.audio.blip(true);
    return true;
  }

  function interact() {
    if (watch) return stopWatch();
    const bay = bayAvailable();
    if (!bay) return false;
    return startWatch(bay);
  }

  function key(e) {
    if (!watch) return false;
    if (e.code === 'Escape') { stopWatch(); return true; }
    const d = /^(Digit|Numpad)([1-3])$/.exec(e.code);
    if (d) { setReel(+d[2] - 1); return true; }
    return false;
  }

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
    watch = dismissedBay = dismissedVehicle = null;
    paintScreen(false);
    show(null, 0);
  }

  function updateDriveIn(dt) {
    const p = game.focus(), v = game.vehicle || null;
    if (dismissedBay && (nearestBay(p) !== dismissedBay || v !== dismissedVehicle)) {
      dismissedBay = null;
      dismissedVehicle = null;
    }
    if (watch) {
      const sp = v ? Math.hypot(v.vx, v.vz) : game.player.speed;
      const dist = Math.hypot(p.x - watch.bay.x, p.z - watch.bay.z);
      const gone = game.busy || game.inside || game.story.active || game.swim.wet
        || v !== watch.vehicle || (v && (v.wreck || v.sink))
        || dist > 5.5 || sp > 3.5;
      if (gone) {
        stopWatch(true);
      } else {
        watch.t += dt;
        if (watch.t >= REEL_LEN) {
          watch.t -= REEL_LEN;
          watch.reel = (watch.reel + 1) % REELS.length;
        }
      }
    }
    if (!group.visible) return;
    screenClock += dt;
    paintCd -= dt;
    if (paintCd <= 0) {
      paintCd = watch ? 1 / 15 : 1 / 3;
      paintScreen(!!watch);
    }
  }

  function update(dt) {
    updateDriveIn(dt);
    const v = game.vehicle, p = game.focus();
    const free = !watch && !game.story.active && !game.inside && !game.busy && !game.act.mode && !game.swim.wet && !v?.wreck && !v?.sink
      && p.x >= PALISADE.x0 - 20 && p.x <= PALISADE.x1 && p.z >= PALISADE.z0 && p.z <= PALISADE.z1;
    if (!free && !runner) return;
    const course = free ? COURSES.find((c) => c.mode === game.mode || (c.mode === 'car' && game.mode === 'bike')) : null;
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

  function camUpdate(dt) {
    if (!watch) return;
    const b = watch.bay, frontRow = b.z < 40;
    camTarget.set(
      b.x * (frontRow ? 0.72 : 0.65) + D.screen.x * (frontRow ? 0.28 : 0.35),
      b.y + (frontRow ? 3.6 : 4.4),
      frontRow ? 35.5 : 46.5,
    );
    const k = reducedMotion ? 18 : 6;
    game.camera.position.set(
      damp(game.camera.position.x, camTarget.x, k, dt),
      damp(game.camera.position.y, camTarget.y, k, dt),
      damp(game.camera.position.z, camTarget.z, k, dt),
    );
    game.camera.lookAt(camLook);
  }

  function hint() {
    if (watch) return [['E / Esc', 'stop watching'], ['1-3', 'switch reel'], ['WASD', 'drive away']];
    return null;
  }

  function eHint() {
    return bayAvailable() ? ['E', 'watch the Drive-In'] : null;
  }

  function touchButtons() {
    if (watch) return [['KeyE', 'STOP'], ['Digit1', 'REEL 1'], ['Digit2', 'REEL 2'], ['Digit3', 'REEL 3']];
    return null;
  }

  return {
    courses: COURSES,
    reels: REELS,
    screen: screenMesh,
    update,
    reset,
    interact,
    key,
    camUpdate,
    hint,
    eHint,
    touchButtons,
    setReel,
    stopWatch,
    get camOn() { return !!watch; },
    get watching() { return !!watch; },
    get canWatch() { return !!bayAvailable(); },
    get trial() { return run; },
    get driveIn() {
      return {
        watching: !!watch,
        reel: watch ? REELS[watch.reel].id : null,
        title: watch ? REELS[watch.reel].title : null,
        bay: watch ? { x: watch.bay.x, y: watch.bay.y, z: watch.bay.z } : null,
        visits: game.save.palisade?.driveInVisits || 0,
        canWatch: !!bayAvailable(),
        frames: paintedFrames,
      };
    },
  };
}
