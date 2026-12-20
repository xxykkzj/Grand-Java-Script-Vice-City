// DOM HUD. Top-left: a round minimap that turns with the camera, the place name and the
// current objective. Top-right: cash, health, wanted stars and the clock. Also hints, toast, perf panel.
import { localLabel, localText } from '../i18n/i18n.js';
import { HX, HZ, PIER, CAUSEWAY, KEY, MPIER, APIER } from '../world/layout.js';
import { WEATHER } from '../world/environment.js';
import { PARK, PARK_GRID, BRIDGE, OUTPOST, TOWER, BW, CARPARK, PLAZA, PROAD } from '../world/park.js';
import { PALISADE, PALISADE_GRID, VIADUCT, JETTY, HELIPAD, headlandSD } from '../world/palisade.js';
import { drawLinks } from '../world/links.js';
import { CAKE_RADIUS } from '../game/cakeRun.js';
import { halcyonBankReady, resolveAddress } from '../world/addressZones.js';
import { HALCYON } from '../world/halcyon.js';
import { surfaceAt } from '../world/sea.js';
import { where } from '../world/where.js';

const $ = (id) => document.getElementById(id);

import { perf } from '../app/perf.js';

function cakeMirror() {
  const slot = $('cakemirror'), canvas = $('caketier');
  let ctx, backdrop, px, pz, last = -Infinity;
  function oval(g, x, y, rx, ry, color, line) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (line) { g.strokeStyle = color; g.stroke(); }
    else { g.fillStyle = color; g.fill(); }
  }
  function prepare() {
    ctx = canvas.getContext('2d', { alpha: false });
    backdrop = document.createElement('canvas');
    backdrop.width = canvas.width; backdrop.height = canvas.height;
    const g = backdrop.getContext('2d', { alpha: false });
    g.fillStyle = '#19132a'; g.fillRect(0, 0, 160, 64);
    g.fillStyle = '#40516c'; g.fillRect(18, 4, 124, 30);
    g.strokeStyle = '#7f5078'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(18, 0); g.lineTo(31, 35); g.lineTo(129, 35); g.lineTo(142, 0); g.stroke();
    g.fillStyle = '#302539'; g.fillRect(0, 34, 160, 30);
    oval(g, 80, 50, 43, 12, '#c9976b');
    oval(g, 80, 47, 37, 12, '#ff9eb7');
    oval(g, 80, 42, 31, 12, '#ffd1e0');
    oval(g, 80, 40, 30, 11, '#fff4e1');
    g.lineWidth = 1;
    oval(g, 80, 40, 30, 11, '#774864', true);
    g.strokeStyle = '#774864';
    g.beginPath(); g.moveTo(80, 27); g.lineTo(80, 31); g.moveTo(80, 49); g.lineTo(80, 53); g.stroke();
  }
  return {
    hide() { if (!slot.hidden) slot.hidden = true; },
    update(game, now) {
      const d = game.story?.active?.cake;
      if (!d?.car || d.car !== game.vehicle || game.paused || game.busy || game.cine.active) { this.hide(); return; }
      const x = Math.round(d.x / CAKE_RADIUS * 15), z = Math.round(d.z / CAKE_RADIUS * 6);
      if (!slot.hidden && (now - last < 1000 / 30 || (x === px && z === pz))) return;
      if (!backdrop) prepare();
      px = x; pz = z; last = now;
      ctx.drawImage(backdrop, 0, 0);
      oval(ctx, 80 + x, 40 + z, 14, 5.5, '#a16d46');
      oval(ctx, 80 + x, 37 + z, 12, 5.5, '#ff8faf');
      oval(ctx, 80 + x, 34 + z, 12, 5, '#fff4e1');
      oval(ctx, 80 + x, 34 + z, 3, 1.5, '#a34d75');
      slot.hidden = false;
    },
  };
}

const ZONE_STABLE_MS = 700;
// Probe just inside a 4 m circle so a point exactly 4 m in can clear a strict seam.
const ZONE_PROBE_R = 4 - 1e-6;
const ZONE_PROBES = Array.from({ length: 8 }, (_, i) => {
  const angle = i * Math.PI / 4;
  return [ZONE_PROBE_R * Math.cos(angle), ZONE_PROBE_R * Math.sin(angle)];
});

export function createHud(L, groundCanvas, renderer, keyCanvas, parkCanvas, palisadeCanvas) {
  const el = {};
  for (const id of ['hud', 'time', 'phase', 'wx', 'zone', 'hint', 'toast', 'perf', 'map', 'money', 'cash', 'hpfill', 'stars', 'obj', 'objt', 'objs', 'objm']) el[id] = $(id);
  const starEls = [...el.stars.children];
  const mirror = cakeMirror();
  // breath meter (swimming): ten bubbles, plus a thin stamina line
  const bEl = $('breath'), bubs = [...$('bubbles').children], stamEl = $('stamfill');
  let bOn = false, bKey = '';
  function breath(sw) {
    const on = !!sw && ((sw.S.wet && sw.S.mode !== 'wade') || sw.S.breath < 0.995);
    if (on !== bOn) { bOn = on; bEl.hidden = !on; bKey = ''; }
    if (!on) return;
    const n = Math.ceil(sw.S.breath * 10 - 0.001), st = Math.round(sw.S.stamina * 20), low = sw.S.breath < 0.3, key = n + '|' + st + '|' + low;
    if (key === bKey) return;
    bKey = key;
    bubs.forEach((b, i) => b.classList.toggle('off', i >= n));
    stamEl.style.transform = `scaleX(${(st / 20).toFixed(2)})`;
    bEl.classList.toggle('low', low);
    localLabel(bEl, 'Breath ' + Math.round(sw.S.breath * 100) + ' percent');
  }

  // static minimap layer: 1 px per world unit, painted once; all four districts and their bridges
  const PAD = 110, OX = PAD - KEY.x0, OZ = PAD + HZ, MW = PALISADE.x1 - KEY.x0 + PAD * 2, MH = HZ + PARK.z1 + PAD * 2;   // (down to Sawgrass Key, east to Palisade Heights)
  const base = document.createElement('canvas');
  base.width = MW; base.height = MH;
  const b = base.getContext('2d');
  b.fillStyle = '#0d1440'; b.fillRect(0, 0, MW, MH);
  b.globalAlpha = 0.55; b.drawImage(groundCanvas, OX - HX, OZ - HZ, HX * 2, HZ * 2);
  if (keyCanvas) b.drawImage(keyCanvas, OX + KEY.x0, OZ + KEY.z0, KEY.x1 - KEY.x0, KEY.z1 - KEY.z0);
  b.globalAlpha = 1;
  b.fillStyle = 'rgba(20,8,48,.35)'; b.fillRect(OX - HX, OZ - HZ, HX * 2, HZ * 2); b.fillRect(OX + KEY.x0, OZ + KEY.z0, KEY.x1 - KEY.x0, KEY.z1 - KEY.z0);
  const halcyonBanks = HALCYON.banks.filter(halcyonBankReady);
  b.fillStyle = '#48405e';
  for (const bank of halcyonBanks) for (const r of [bank.main, bank.shoulder]) b.fillRect(OX + r.x0, OZ + r.z0, r.x1 - r.x0, r.z1 - r.z0);
  b.strokeStyle = 'rgba(233,216,196,.7)'; b.lineWidth = 1.5;
  b.beginPath();
  for (const bank of halcyonBanks) for (const e of bank.edges) {
    if (e.alongX) { b.moveTo(OX + e.a0, OZ + e.fixed); b.lineTo(OX + e.a1, OZ + e.fixed); }
    else { b.moveTo(OX + e.fixed, OZ + e.a0); b.lineTo(OX + e.fixed, OZ + e.a1); }
  }
  b.stroke();
  b.fillStyle = '#b98a5e'; b.fillRect(OX + PIER.x0, OZ + PIER.z0, PIER.x1 - PIER.x0, PIER.z1 - PIER.z0); b.fillRect(OX + MPIER.x0, OZ + MPIER.z0, MPIER.x1 - MPIER.x0, MPIER.z1 - MPIER.z0); b.fillRect(OX + APIER.x0, OZ + APIER.z0, APIER.x1 - APIER.x0, APIER.z1 - APIER.z0);
  b.fillStyle = '#3b3548'; b.fillRect(OX + CAUSEWAY.x0, OZ + CAUSEWAY.z0, -HX - CAUSEWAY.x0, CAUSEWAY.z1 - CAUSEWAY.z0);
  // Sawgrass Key: its painted marsh (land and the marsh water under it), the trestle, the road, the outpost, the
  // tower and the boardwalk loop
  if (parkCanvas) {
    const G = PARK_GRID;
    b.globalAlpha = 0.8; b.drawImage(parkCanvas, OX + G.x0, OZ + G.z0, G.w, G.h); b.globalAlpha = 1;
    // the deep water round it back to the sea's colour (the canvas paints the shelf as sand)
    const bed = G.bed;
    b.fillStyle = '#0d1440';
    for (let j = 0; j < G.h; j += 2) for (let i = 0; i < G.w; i += 2) if (bed[j * G.w + i] < -1.3) b.fillRect(OX + G.x0 + i, OZ + G.z0 + j, 2, 2);
    b.fillStyle = 'rgba(40,110,150,.55)';
    for (let j = 0; j < G.h; j += 2) for (let i = 0; i < G.w; i += 2) { const v = bed[j * G.w + i]; if (v < -0.62 && v >= -1.3) b.fillRect(OX + G.x0 + i, OZ + G.z0 + j, 2, 2); }
    b.fillStyle = '#8a6a48'; b.fillRect(OX + BRIDGE.x - BRIDGE.w / 2, OZ + BRIDGE.z0, BRIDGE.w, BRIDGE.z1 - BRIDGE.z0);
    b.fillStyle = '#3b3548'; b.fillRect(OX + PROAD.x0, OZ + PROAD.z0, PROAD.x1 - PROAD.x0, PROAD.z1 - PROAD.z0); b.fillRect(OX + PLAZA.x0, OZ + PLAZA.z0, PLAZA.x1 - PLAZA.x0, PLAZA.z1 - PLAZA.z0); b.fillRect(OX + CARPARK.x0, OZ + CARPARK.z0, CARPARK.x1 - CARPARK.x0, CARPARK.z1 - CARPARK.z0);
    b.strokeStyle = '#d9b382'; b.lineWidth = 2.5; b.strokeRect(OX + BW.xW, OZ + BW.zN, BW.xE - BW.xW, BW.zS - BW.zN);
    for (const sp of BW.spurs) { b.beginPath(); b.moveTo(OX + sp.x0, OZ + sp.z); b.lineTo(OX + sp.x0 + sp.dir * 9, OZ + sp.z); b.stroke(); }
    b.fillStyle = '#ffd166'; b.fillRect(OX + OUTPOST.x - 6, OZ + OUTPOST.z - 4, 12, 8);
    b.fillStyle = '#ff7a5a'; b.fillRect(OX + TOWER.x - 3, OZ + TOWER.z - 3, 6, 6);
  }
  // Palisade Heights: painted terraced headland, Lumina East Viaduct, South Cove Jetty and Summit Helipad
  if (palisadeCanvas) {
    const G = PALISADE_GRID;
    b.globalAlpha = 0.85; b.drawImage(palisadeCanvas, OX + G.x0, OZ + G.z0, G.w, G.h); b.globalAlpha = 1;
    // Restore deep sea outside the headland bluffs
    b.fillStyle = '#0d1440';
    for (let j = 0; j < G.h; j += 2) for (let i = 0; i < G.w; i += 2) {
      if (headlandSD(G.x0 + i, G.z0 + j) > 1.2) b.fillRect(OX + G.x0 + i, OZ + G.z0 + j, 2, 2);
    }
    b.fillStyle = '#3b3548'; b.fillRect(OX + VIADUCT.x0, OZ + VIADUCT.z0, VIADUCT.x1 - VIADUCT.x0, VIADUCT.z1 - VIADUCT.z0);
    b.fillStyle = '#b98a5e'; b.fillRect(OX + JETTY.x0, OZ + JETTY.z0, JETTY.x1 - JETTY.x0, JETTY.z1 - JETTY.z0);
    b.fillStyle = '#ffd447'; b.beginPath(); b.arc(OX + HELIPAD.x, OZ + HELIPAD.z, 5, 0, 6.3); b.fill();
  }
  // the road polylines: the Lantern Causeway, Lantern Key and its drawbridges (world/links.js)
  drawLinks(b, OX, OZ);
  b.strokeStyle = 'rgba(233,216,196,.7)'; b.lineWidth = 1.5;
  const townCoast = (id, x0, x1, z0, z1) => {
    const bank = halcyonBanks.find(bank => bank.district === id);
    if (!bank) { b.strokeRect(OX + x0, OZ + z0, x1 - x0, z1 - z0); return; }
    // Trace the town perimeter from one end of the join to the other.
    const x = OX + bank.shoreX, back = OX + (bank.dir > 0 ? x0 : x1);
    b.beginPath(); b.moveTo(x, OZ + bank.cut.a0);
    b.lineTo(x, OZ + z0); b.lineTo(back, OZ + z0);
    b.lineTo(back, OZ + z1); b.lineTo(x, OZ + z1);
    b.lineTo(x, OZ + bank.cut.a1); b.stroke();
  };
  townCoast('old', -HX - 0.5, HX + 0.5, -HZ - 0.5, HZ + 0.5);
  townCoast('key', KEY.x0 - 0.5, KEY.x1 + 0.5, KEY.z0 - 0.5, KEY.z1 + 0.5);
  b.fillStyle = '#c9a6ff';
  for (const bank of halcyonBanks) for (const lot of bank.lots) b.fillRect(OX + lot.x0, OZ + lot.z0, lot.w, lot.d);
  for (const s of L.buildings) {
    b.fillStyle = s.bar ? '#ff2bd1' : s.hotel ? '#ff7ac8' : '#c9a6ff';
    b.fillRect(OX + s.x0, OZ + s.z0, s.w, s.d);
  }
  if (L.key) {
    for (const s of L.key.buildings) { b.fillStyle = s.style === 'tower' ? '#7fd8ff' : s.style === 'warehouse' ? '#a8a0b8' : s.hotel ? '#ff7ac8' : '#c9a6ff'; b.fillRect(OX + s.x0, OZ + s.z0, s.w, s.d); }
    const st = L.key.stadium;
    b.strokeStyle = '#ffe14a'; b.lineWidth = 6; b.strokeRect(OX + st.x0 + 5, OZ + st.z0 + 5, st.w - 10, st.d - 10);
    b.fillStyle = '#ffd447'; for (const s of L.key.buildings) if (s.pad) { b.beginPath(); b.arc(OX + s.pad.x, OZ + s.pad.z, 4, 0, 6.3); b.fill(); }
    b.fillStyle = '#e0a0a0'; for (const h of L.key.houses) b.fillRect(OX + h.x - 4.5, OZ + h.z - 4, 9, 8);
  }
  // stunt ramps: small orange arrows
  for (const rp of L.ramps || []) {
    b.save(); b.translate(OX + rp.x, OZ + rp.z); b.rotate(-rp.yaw); b.fillStyle = '#ff8a3d';
    b.beginPath(); b.moveTo(-4, -4); b.lineTo(0, 6); b.lineTo(4, -4); b.closePath(); b.fill(); b.restore();
  }
  // the minimap is drawn in a fixed 312-unit space; the canvas backing store follows its CSS size
  // times the device pixel ratio (re-read on every resize), so it stays sharp at any window size
  const g = el.map.getContext('2d');
  const R = 156, SCALE = 1.5, VIEW = R / SCALE - 9;
  let mk = 1;
  const fitMap = () => {
    const css = el.map.clientWidth || 156;
    const px = Math.round(Math.min(640, Math.max(160, css * Math.min(window.devicePixelRatio || 1, 2))));
    if (el.map.width !== px) { el.map.width = el.map.height = px; }
    mk = px / (R * 2);
  };
  fitMap();
  // touch mode: only hints that match an on-screen button (E, F, the door) are worth showing
  const TOUCH_KEY = { E: 'E', F: 'F', 'F / E / WASD': 'F', 'F / WASD': 'F', '1-8': '1-8', Door: 'DOOR' };
  const PHOTO_TOUCH_KEY = { B: 'CAMERA', L: 'ALBUM', 'L / Esc / Backspace': 'CLOSE', 'B / Esc': 'BACK', 'E / Esc': 'BACK' };

  let toastT = 0, lastHint = '', lastClock = '', mapFrame = 0, pageKB = 0, perfOn = false;
  let fpsStart = null, frames = 0;
  let shown = -1, lastHp = -1, lastStars = -1, lastObj = '', tick = 0;
  let lastMembership, currentZone, shownZone, pendingZone, pendingSince, renderedZone;

  function updateZone(game, focus, now) {
    // Use the same entrance and water rules as the actor lookup. The cheap membership
    // query keeps where()'s door and landmark scans off the steady-state HUD path.
    const room = game.inside;
    const entrance = room?.up ? game.places.byKey(room.up) : room;
    const { x, y, z } = entrance || focus;
    const wet = !entrance && (game.vehicle?.boat || game.swim.wet || y <= surfaceAt());
    const surface = wet ? 'water' : undefined;
    const { neighbourhood } = resolveAddress(x, z, surface);
    if (!currentZone || neighbourhood !== lastMembership) {
      lastMembership = neighbourhood;
      currentZone = where(game, undefined, undefined, { lang: 'en' });
    }

    if (!shownZone) shownZone = currentZone;
    if (currentZone.neighbourhood === shownZone.neighbourhood) {
      pendingZone = null;
    } else {
      if (pendingZone !== currentZone) {
        pendingZone = currentZone;
        pendingSince = now;
      }
      if (now - pendingSince >= ZONE_STABLE_MS || ZONE_PROBES.every(([dx, dz]) =>
        resolveAddress(x + dx, z + dz, surface).neighbourhood === currentZone.neighbourhood)) {
        shownZone = currentZone;
        pendingZone = null;
      }
    }

    const zone = game.spire.on ? null : shownZone;
    if (renderedZone === zone) return;
    renderedZone = zone;
    // Keep the source name on the node so a language switch repaints even while paused.
    el.zone.replaceChildren(localText(zone ? zone.name.toUpperCase() : 'SOLSTICE TERRACE'));
  }

  const hud = {
    // the painted ground layer (1 px a metre) and its origin, for the full-screen map (ui/bigmap.js)
    mapBase: { canvas: base, OX, OZ, halcyonBanks },
    show() { el.hud.hidden = false; fitMap(); },
    resize() { fitMap(); lastHint = ''; },
    touch: false,
    toast(title, sub = '') {
      el.toast.replaceChildren(localText(title));
      if (sub) {
        const s = document.createElement('small');
        // Translate reward parts on their own so a pattern can't capture the whole list.
        const parts = Array.isArray(sub) ? sub : [sub];
        for (const [i, part] of parts.entries()) {
          if (i) s.append(' · ');
          s.append(localText(part));
        }
        el.toast.appendChild(s);
      }
      el.toast.classList.add('on');
      clearTimeout(toastT);
      toastT = setTimeout(() => el.toast.classList.remove('on'), 2800);
    },
    // hints: array of [key, text]
    setHint(items) {
      if (hud.touch) items = items.flatMap(([key, action]) => {
        const button = PHOTO_TOUCH_KEY[key];
        if (button) return [[button, '']];
        return TOUCH_KEY[key] ? [[TOUCH_KEY[key], action]] : [];
      });
      const key = items.map((i) => i.join(':')).join('|') + hud.touch;
      if (key === lastHint) return;
      lastHint = key;
      el.hint.textContent = '';
      for (const [k, text] of items) {
        const s = document.createElement('span'), kb = document.createElement('kbd');
        if (hud.touch && !text) kb.append(localText(k)); else kb.textContent = k;
        s.append(kb, localText(text)); el.hint.appendChild(s);
      }
    },
    resetFps() { fpsStart = null; frames = 0; mirror.hide(); },
    togglePerf(on = !perfOn) {
      hud.resetFps();
      perfOn = on; el.perf.hidden = !perfOn; perf.on = perfOn;
      if (perfOn && !pageKB) { pageKB = document.documentElement.outerHTML.length / 1024; el.perf.textContent = 'MEASURING…'; }
    },
    // st: { env, focus, heading, camYaw, vehicles, inVehicle, game, counts: [cars, peds], blips: [{x, z, color, big, ring}] }
    update(dt, st, now) {
      const { env, focus, game } = st;
      mirror.update(game, now);
      const h = Math.floor(env.tod), m = Math.floor((env.tod - h) * 60);
      const clock = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
      if (clock !== lastClock) {
        lastClock = clock; el.time.textContent = clock; el.phase.textContent = env.phase;
        el.wx.textContent = WEATHER[env.weather].label;
      }
      updateZone(game, focus, now);
      breath(game.swim);
      // cash rolls towards its real value like a tape counter
      if (shown < 0) shown = game.money;
      if (shown !== game.money) {
        const d = game.money - shown, stepN = Math.max(1, Math.ceil(Math.abs(d) * Math.min(1, dt * 6)));
        el.cash.className = 'chip ' + (d > 0 ? 'up' : 'dn');
        shown += Math.sign(d) * Math.min(Math.abs(d), stepN);
        el.money.textContent = shown.toLocaleString('en-US');
        if ((tick += dt) > 0.06) { tick = 0; game.audio.cash(); }
        if (shown === game.money) el.cash.className = 'chip';
      } else if (!el.money.textContent || el.money.textContent === '0') el.money.textContent = shown.toLocaleString('en-US');
      const hp = Math.round(game.health);
      if (hp !== lastHp) { lastHp = hp; el.hpfill.style.transform = `scaleX(${Math.max(0, hp) / 100})`; }
      const sk = game.wanted * 2 + (game.cooling ? 1 : 0);
      if (sk !== lastStars) {
        lastStars = sk;
        starEls.forEach((s, i) => s.classList.toggle('on', i < game.wanted));
        el.stars.classList.toggle('cool', game.cooling);
        localLabel(el.stars, 'Wanted level ' + game.wanted);
      }
      const ms = game.mission;
      const timed = ms && ms.time != null;
      const obj = ms ? (timed ? Math.ceil(ms.time) : '') + '|' + ms.text + '|' + ms.title : '';
      if (obj !== lastObj) {
        lastObj = obj; el.obj.hidden = !ms;
        if (ms) {
          const s = timed ? Math.max(0, Math.ceil(ms.time)) : 0;
          el.objm.replaceChildren(localText(ms.title));
          el.objt.hidden = !timed;
          el.objt.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
          el.objs.replaceChildren(localText(ms.text)); el.obj.classList.toggle('late', timed && s <= 10);
        }
      }

      // Count intervals between live rAF timestamps. Simulation dt is capped and can run in slow motion.
      if (perfOn) {
        if (fpsStart === null) fpsStart = now;
        else frames++;
        if (now - fpsStart >= 500) {
          const fps = 1000 * frames / (now - fpsStart);
          fpsStart = now; frames = 0;
          const i = renderer.info.render;
          el.perf.textContent =
            `FPS         ${fps.toFixed(0)}\nDRAW CALLS  ${i.calls}\nTRIANGLES   ${(i.triangles / 1000).toFixed(1)}k\n` +
            `RES SCALE   ${st.res || ''}\nGRAPHICS    ${st.gfx || ''}\n` +
            `AI CARS     ${st.counts[0]} (TARGET ${st.counts[2]})\nPEDESTRIANS ${st.counts[1]} (TARGET ${st.counts[3]})\nANIMALS     ${st.counts[4]}\n` +
            `GEOMETRIES  ${renderer.info.memory.geometries}\nTEXTURES    ${renderer.info.memory.textures}\n` +
            // load time and JS heap, so a phone can report them without a console (heap: Chromium only)
            perfBoot() +
            `PAGE SIZE   ${pageKB.toFixed(0)} KB (1 file)\nDISTRICTS   ${st.districts || ''}\n` +
            // app/perf.js: JavaScript per frame, the frame interval, and the costliest systems of the loop
            `FRAME       ${perf.interval.toFixed(1)} ms (JS ${perf.js.toFixed(1)} ms)\n` +
            Object.entries(perf.ms).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `  ${k.toUpperCase().padEnd(10)}${v.toFixed(2)} ms`).join('\n') +
            (st.gpuNote ? `\n${st.gpuNote}` : '');
        }
      }
      // minimap, redrawn every third frame; "up" is where the camera looks
      if (++mapFrame % 3 !== 0) return;
      const rot = st.camYaw + Math.PI, cs = Math.cos(rot), sn = Math.sin(rot);
      g.setTransform(mk, 0, 0, mk, 0, 0);
      g.clearRect(0, 0, R * 2, R * 2);
      g.save();
      g.beginPath(); g.arc(R, R, R, 0, 6.2832); g.clip();
      g.translate(R, R); g.rotate(rot); g.scale(SCALE, SCALE); g.translate(-(focus.x + OX), -(focus.z + OZ));
      g.drawImage(base, 0, 0);
      // the GPS route (game/gps.js): a glowing line, the off-road leg dashed
      const GR = st.gps && st.gps.mini;
      if (GR) {
        const pts = GR.r.pts;
        g.save(); g.translate(OX, OZ);
        g.lineJoin = 'round'; g.lineCap = 'round';
        g.strokeStyle = 'rgba(255,63,208,.45)'; g.lineWidth = 7;
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke();
        g.strokeStyle = '#ff6ae0'; g.lineWidth = 3; g.stroke();
        if (GR.r.tail) { const l = pts[pts.length - 1]; g.setLineDash([5, 4]); g.lineWidth = 2.5; g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(GR.r.tail[0], GR.r.tail[1]); g.stroke(); g.setLineDash([]); }
        g.restore();
      }
      const flash = (performance.now() / 250) % 2 < 1;
      const dots = hud.dots || (hud.dots = { police: 0, traffic: 0, other: 0, vacantSkipped: 0 });
      dots.police = dots.traffic = dots.other = dots.vacantSkipped = 0;
      for (const v of st.vehicles.all()) {
        if (v === st.inVehicle || v.sink) continue;
        // vacant parked cars and bikes aren't drawn (too many dots); moving traffic, the patrol and the
        // helicopters / tank are
        if (!v.ai && !v.police && (v.kind === 'car' || v.kind === 'bike')) { dots.vacantSkipped++; continue; }
        if (v.police) dots.police++; else if (v.ai) dots.traffic++; else dots.other++;
        let s = 4;
        if (v.police) { g.fillStyle = v.ai && v.ai.siren ? (flash ? '#ff2a3a' : '#3a7aff') : '#9fd8ff'; s = 6; }
        else if (v.kind === 'car') { g.fillStyle = v.ai ? 'rgba(255,225,74,.6)' : '#ffe14a'; s = (v.ai ? 3 : 4) * (v.len > 6 ? 1.6 : v.len > 4.6 ? 1.25 : 1); }
        else if (v.kind === 'bike') { g.fillStyle = v.ai ? 'rgba(255,140,220,.7)' : '#ff8ad0'; s = 3; }
        else { g.fillStyle = v.kind === 'tank' ? '#8dff5a' : '#27e8ff'; s = 7; }
        g.fillRect(v.x + OX - s / 2, v.z + OZ - s / 2, s, s);
      }
      g.restore();
      // blips are clamped to the rim so far-off places still point the way
      const pulse = 1 + Math.sin(performance.now() / 180) * 0.18;
      for (const p of st.blips) {
        let dx = p.x - focus.x, dz = p.z - focus.z;
        const d = Math.hypot(dx, dz);
        if (d > VIEW) { if (p.near) continue; dx *= VIEW / d; dz *= VIEW / d; }
        if (p.blink && !flash) continue;                          // street events blink
        const x = R + (dx * cs - dz * sn) * SCALE, y = R + (dx * sn + dz * cs) * SCALE, r = (p.big ? 7 : 4) * (p.big ? pulse : 1);
        g.fillStyle = p.color; g.strokeStyle = '#0a0518'; g.lineWidth = 2.5;
        g.beginPath();
        if (p.diamond) { g.moveTo(x, y - r - 2); g.lineTo(x + r + 2, y); g.lineTo(x, y + r + 2); g.lineTo(x - r - 2, y); g.closePath(); }
        else if (p.sq) g.rect(x - 4, y - 4, 8, 8);
        else if (p.anchor) { g.moveTo(x - 1.2, y - 7); g.lineTo(x + 1.2, y - 7); g.lineTo(x + 1.2, y - 4); g.lineTo(x + 4, y - 4); g.lineTo(x + 4, y - 2.5); g.lineTo(x + 1.2, y - 2.5); g.lineTo(x + 1.2, y + 4); g.lineTo(x + 5, y + 1); g.lineTo(x + 7, y + 2.5); g.lineTo(x, y + 7.5); g.lineTo(x - 7, y + 2.5); g.lineTo(x - 5, y + 1); g.lineTo(x - 1.2, y + 4); g.lineTo(x - 1.2, y - 2.5); g.lineTo(x - 4, y - 2.5); g.lineTo(x - 4, y - 4); g.lineTo(x - 1.2, y - 4); g.closePath(); }
        else if (p.house) { g.moveTo(x, y - 7); g.lineTo(x + 7, y - 1); g.lineTo(x + 5, y - 1); g.lineTo(x + 5, y + 6); g.lineTo(x - 5, y + 6); g.lineTo(x - 5, y - 1); g.lineTo(x - 7, y - 1); g.closePath(); }
        else if (p.pin) { g.moveTo(x, y + 6); g.lineTo(x - 5.5, y - 3); g.arc(x, y - 6, 6, Math.PI * 0.8, Math.PI * 0.2); g.closePath(); }
        else if (p.star) { for (let k = 0; k < 10; k++) { const a = k * 0.6283 - 1.5708, q = k % 2 ? r * 0.55 : r + 3; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
        else g.arc(x, y, r, 0, 6.2832);
        g.stroke(); g.fill();
      }
      // north marker rides the rim
      const nx = R + sn * (R - 13), ny = R - cs * (R - 13);
      g.fillStyle = '#0a0518'; g.beginPath(); g.arc(nx, ny, 10, 0, 6.2832); g.fill();
      g.strokeStyle = '#27e8ff'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#27e8ff'; g.font = '700 13px ui-monospace,Menlo,Consolas,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('N', nx, ny + 1);
      // player arrow
      g.translate(R, R); g.rotate(rot + Math.PI - st.heading);
      g.fillStyle = '#fff'; g.strokeStyle = '#0a0518'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.stroke(); g.fill();
    },
  };
  return hud;
}

// 'LOAD  3.9 s to title' from app/boot.js's marks, and 'JS HEAP  230 MB' where the browser reports it
function perfBoot() {
  let out = '';
  // (the end mark's time counts from the page request, so it includes downloading and parsing the file)
  try { const m = performance.getEntriesByName('neon:boot:titleReady:end')[0]; if (m) out += `LOAD        ${(m.startTime / 1000).toFixed(1)} s to title\n`; } catch (e) { /* no timing */ }
  const mem = performance.memory;
  if (mem && mem.usedJSHeapSize) out += `JS HEAP     ${(mem.usedJSHeapSize / 1048576).toFixed(0)} MB\n`;
  return out;
}
