// Otis's Neon Yard gameplay: Otis Vane, the three row breaker switches, the sputtering sign
// repair (tap or blaster zap), custom neon signs mounted on owned homes, and the optional
// save.neonYard field (no schema bump).
import { clamp, damp, angleDelta, PI, timeU } from '../core/util.js';
import { CAST_ROW, hairPieces } from '../actors/blocky.js';
import { addLook, makeCastNPC } from './interiors.js';
import { HOMES, HOME_IDS } from './homes.js';
import { LANDMARKS } from '../world/palisade.js';
import { createHomeSignMesh, NEON_YARD } from '../world/neonYard.js';
import { SIGN_SHAPES, SIGN_COLORS, YARD_ROWS } from '../world/neonYardModels.js';

const CUSTOM_PRICE = 250;
const SHAPE_BY_ID = Object.fromEntries(SIGN_SHAPES.map((s) => [s.id, s]));
const COLOR_BY_HEX = Object.fromEntries(SIGN_COLORS.map((c) => [c.hex.toLowerCase(), c]));
const HOME_BY_ID = Object.fromEntries(HOMES.map((h) => [h.id, h]));

// Otis Vane: retired sign-bender with welding goggles pushed up on a silver pompadour,
// denim work shirt, heavy tan leather glass-bender's apron, and brass tongs in the pocket.
const OTIS_LOOK = {
  skin: '#d69e78',
  top: '#4c6d94',
  topPat: 'denim',
  legs: '#2e3244',
  legPat: 'denim',
  cuff: '#3d5878',
  shoe: '#4c3222',
  sole: '#221814',
  belt: '#3a261a',
  shoulder: '#4c6d94',
  wear(K, P) {
    // Heavy leather shop apron over shirt + chest pocket + glowing mini test tube + tongs
    P.body.push(
      K.B(0.36, 0.44, 0.03, 0, 1.12, 0.142, '#a67248', 'leather'),
      K.B(0.14, 0.12, 0.02, -0.06, 1.24, 0.16, '#845634', 'leather'),
      K.B(0.022, 0.12, 0.022, -0.08, 1.32, 0.162, '#18f0ff'),
      K.B(0.018, 0.10, 0.018, -0.03, 1.31, 0.162, '#c89b52'),
      K.B(0.32, 0.03, 0.27, 0, 1.48, 0, '#845634', 'leather'),
    );
    // Silver pompadour swept proudly up + sideburns + brass welding goggles pushed up on forehead
    P.head.push(
      ...hairPieces(K, { w: 0.3, h: 0.31, d: 0.28, y: 0.17 }, '#d6dce6', { slots: ['cap', 'back', 'sideL', 'sideR', 'slick', 'pomp'] }),
      K.B(0.28, 0.11, 0.34, 0, 0.36, 0.05, '#e2e6f0', 'hair', { rx: -0.18 }),
      // Goggle elastic band wrapping the silver hair
      K.B(0.325, 0.04, 0.31, 0, 0.29, -0.01, '#22203a'),
      // Twin brass welding-goggle cups & dark green glass lenses resting on the brow
      K.C(0.056, 0.056, 0.045, 10, -0.072, 0.30, 0.16, '#c89b52', { rx: PI / 2 }),
      K.C(0.056, 0.056, 0.045, 10, 0.072, 0.30, 0.16, '#c89b52', { rx: PI / 2 }),
      K.C(0.042, 0.042, 0.050, 10, -0.072, 0.30, 0.165, '#194a42', { rx: PI / 2 }),
      K.C(0.042, 0.042, 0.050, 10, 0.072, 0.30, 0.165, '#194a42', { rx: PI / 2 }),
      K.B(0.05, 0.02, 0.02, 0, 0.30, 0.165, '#c89b52'),
    );
  },
};

const OTIS_LINES = [
  'Marty Glitz throws out good glass every Tuesday. I haul it here before the crusher gets it.',
  'Half the boulevard still has my bends hanging on it. Neon lasts longer than mayors.',
  'Listen to that sixty-cycle hum. You cannot fake warm gas with plastic.',
  'Own a place on the coast? Pick a shape and a gas colour and I will bend you a sign tonight.',
];

// Validate the optional save.neonYard payload (used here and mirrored in game/saves.js).
export function cleanNeonYardState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rows = [0, 0, 0];
  if (Array.isArray(raw.rows)) {
    for (let i = 0; i < 3; i++) rows[i] = raw.rows[i] ? 1 : 0;
  }
  const fixed = raw.fixed ? 1 : 0;
  const tested = raw.tested ? 1 : 0;
  const signs = {};
  if (raw.signs && typeof raw.signs === 'object' && !Array.isArray(raw.signs)) {
    for (const id of HOME_IDS) {
      const e = raw.signs[id];
      if (!e || typeof e !== 'object') continue;
      if (typeof e.shape === 'string' && SHAPE_BY_ID[e.shape] && typeof e.color === 'string' && /^#[0-9a-f]{6}$/i.test(e.color)) {
        signs[id] = { shape: e.shape, color: e.color.toLowerCase() };
      }
    }
  }
  return { rows, fixed, tested, signs };
}

export function createNeonYard(game) {
  const { player, hud, audio, save, L, camera, fx } = game;
  const W = L.key.neonYard;
  const keyGroup = game.districts?.byName?.key?.group || game.scene;
  const oldGroup = game.city?.group || game.scene;
  const palisadeGroup = game.palisadeWorld?.group || game.scene;

  // ---- 1. Build Otis Vane (1 draw call, culled outside 140 m)
  CAST_ROW.OTIS = CAST_ROW.LEO;
  addLook('OTIS', OTIS_LOOK);
  const otis = makeCastNPC('OTIS');
  const OA = W.anchors.otis;
  otis.g.position.set(OA.x, OA.y, OA.z);
  otis.g.rotation.y = OA.yaw;
  keyGroup.add(otis.g);

  // ---- 2. Custom home sign exterior anchors (mounted visibly on roof / balcony / deck)
  const homeAnchors = {};
  {
    const V = L.venues;
    if (V.studio?.b) {
      const b = V.studio.b;
      // Shift slightly inward from the building's west corner so both mounting brackets seat cleanly on the facade.
      homeAnchors.studio = { group: oldGroup, x: b.cx + V.studio.along + 0.95, y: 4.55, z: b.z1 + 0.52, yaw: 0 };
    }
    if (V.villa?.b) {
      const b = V.villa.b;
      homeAnchors.villa = { group: oldGroup, x: b.cx + V.villa.along, y: 4.25, z: b.z1 + 0.52, yaw: 0 };
    }
    if (V.houseboat?.b) {
      const b = V.houseboat.b;
      // Parent to the exterior houseboat mesh so it hides automatically when you step inside.
      const host = game.fronts?.boat || keyGroup;
      homeAnchors.houseboat = { group: host, x: b.cx - 1.0, y: 2.68, z: b.cz - 2.15, yaw: PI };
    }
    if (V.penthouse?.b) {
      const b = V.penthouse.b;
      homeAnchors.penthouse = { group: keyGroup, x: b.x0 - 0.55, y: 5.05, z: b.cz + 6.0, yaw: -PI / 2 };
    }
    const sol = LANDMARKS.villas.find((v) => v.id === 'villaSol');
    if (sol) {
      homeAnchors.villasol = { group: palisadeGroup, x: sol.x + 2.2, y: sol.y + 0.35 + 7.89, z: sol.z - 4.9, yaw: PI };
    }
  }

  const homeSignMeshes = {};
  function removeHomeSignMesh(homeId) {
    const old = homeSignMeshes[homeId];
    if (!old) return;
    if (old.parent) old.parent.remove(old);
    old.geometry.dispose();
    delete homeSignMeshes[homeId];
  }
  function mountHomeSignMesh(homeId, shapeId, hexColor) {
    removeHomeSignMesh(homeId);
    const a = homeAnchors[homeId];
    if (!a || !SHAPE_BY_ID[shapeId]) return null;
    const mesh = createHomeSignMesh(shapeId, hexColor);
    mesh.position.set(a.x, a.y, a.z);
    mesh.rotation.y = a.yaw;
    a.group.add(mesh);
    homeSignMeshes[homeId] = mesh;
    return mesh;
  }

  // ---- 3. Optional save state (save.neonYard stays null until first use)
  const stats = { flips: 0, fixed: 0, talks: 0, signsBuilt: 0 };
  const S = { talkT: 0, lineN: 0, tested: false };

  function ensureSave() {
    if (!save.neonYard || typeof save.neonYard !== 'object') {
      save.neonYard = { rows: W.rows, fixed: W.fixed ? 1 : 0, tested: S.tested ? 1 : 0, signs: {} };
    }
    return save.neonYard;
  }

  // Register the sputtering OPEN 25 HRS arrow as a harmless blaster target when Row 2 is lit.
  const spA = W.anchors.sputter;
  const zapTarget = {
    x: spA.x,
    y: spA.y,
    z: spA.z,
    r: 1.85,
    alive: false,
    hit() { repairSputter('zap'); },
  };
  if (game.combat?.targets) game.combat.targets.push(zapTarget);

  function syncZapTarget() {
    zapTarget.alive = !!(W.rows[1] && !W.fixed);
  }

  function repairSputter(how = 'tap') {
    if (W.fixed) return false;
    W.setFixed(true);
    syncZapTarget();
    stats.fixed++;
    const st = ensureSave();
    st.fixed = 1;
    game.persist();
    fx?.sparks?.(spA.x, spA.y, spA.z, 18, '#ffe14a');
    if (how === 'tap') audio.knock?.(0.9);
    audio.pickup?.();
    audio.tvTone?.(880, 0.25, 0.03);
    hud.toast('OPEN 25 HRS · COIL JUMP-STARTED!', 'STEADY NEON HUM · OTIS GIVES YOU A NOD');
    S.talkT = 2.5;
    return true;
  }

  function syncFromSave() {
    const raw = cleanNeonYardState(save.neonYard);
    for (const id of Object.keys(homeSignMeshes)) removeHomeSignMesh(id);
    if (!raw) {
      for (let i = 0; i < 3; i++) W.setRow(i, false, true);
      W.setFixed(false);
      S.tested = false;
      syncZapTarget();
      return;
    }
    for (let i = 0; i < 3; i++) W.setRow(i, !!raw.rows[i], true);
    W.setFixed(!!raw.fixed);
    S.tested = !!raw.tested || raw.rows.every(Boolean);
    syncZapTarget();
    for (const [homeId, spec] of Object.entries(raw.signs)) {
      if (save.homes.includes(homeId)) mountHomeSignMesh(homeId, spec.shape, spec.color);
    }
  }

  // ---- 4. Breaker switches & proximity queries
  const able = () => game.started && !game.vehicle && !game.inside && !game.busy
    && !(game.swim && game.swim.wet) && !game.act?.mode && !(game.eat && game.eat.active) && player.pos.y < 1.2;

  function nearBreaker() {
    if (!able()) return null;
    let best = null, bd = 2.3;
    for (const b of W.anchors.breakers) {
      const d = Math.hypot(player.pos.x - b.x, player.pos.z - b.z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  function nearSputter() {
    if (!able() || !W.rows[1] || W.fixed) return false;
    return Math.hypot(player.pos.x - spA.x, player.pos.z - spA.z) < 2.8;
  }

  function nearOtis() {
    if (!able()) return false;
    return Math.hypot(player.pos.x - OA.x, player.pos.z - OA.z) < 2.9;
  }

  function flipBreaker(row) {
    const next = W.toggleRow(row);
    if (next === null) return false;
    stats.flips++;
    const st = ensureSave();
    st.rows = W.rows;
    syncZapTarget();
    audio.knock?.(0.85);
    if (next) {
      // Warm transformer hum + staggered glass tube wake-up chime
      audio.tvTone?.(120, 0.55, 0.032);
      setTimeout(() => audio.tvTone?.(523.25 + row * 65, 0.16, 0.022), 120);
      setTimeout(() => audio.tvTone?.(659.25 + row * 65, 0.20, 0.022), 360);
      setTimeout(() => audio.tvTone?.(783.99 + row * 65, 0.24, 0.022), 620);
    } else {
      audio.tvTone?.(95, 0.18, 0.025);
    }

    const litCount = W.rows.filter(Boolean).length;
    const rowMeta = YARD_ROWS[row];
    if (next && litCount === 3 && !S.tested) {
      S.tested = true;
      st.tested = 1;
      S.talkT = 3.5;
      audio.pickup?.();
      hud.toast('YARD TEST-FIRED · ALL 3 ROWS LIT!', 'OTIS: “THAT IS 1986 RIGHT THERE! STEP UP FOR A FREE CUSTOM HOME SIGN”');
    } else if (next) {
      hud.toast(`${rowMeta.name} · ON`, `${litCount}/3 BREAKER ROWS LIT${row === 1 && !W.fixed ? ' · THE ARROW SIGN IS SPUTTERING (E OR ZAP)' : ''}`);
    } else {
      hud.toast(`${rowMeta.name} · OFF`, `${litCount}/3 BREAKER ROWS LIT`);
    }
    game.persist();
    return true;
  }

  // ---- 5. Otis's custom home-sign menu (reuses places.openShop('neonyard'))
  let menuMode = 'home', pickHome = null, pickShape = null, menuSel = null;
  const signPrice = () => (S.tested ? 0 : CUSTOM_PRICE);
  const currentSignOf = (homeId) => save.neonYard?.signs?.[homeId] || null;
  const signTagOf = (homeId) => {
    if (!save.homes.includes(homeId)) return 'FOR SALE';
    const cur = currentSignOf(homeId);
    if (!cur) return 'NO SIGN';
    const sh = SHAPE_BY_ID[cur.shape]?.name || cur.shape.toUpperCase();
    const cl = COLOR_BY_HEX[cur.color.toLowerCase()]?.name || cur.color.toUpperCase();
    return `${sh} · ${cl}`;
  };

  function setCustomSign(homeId, shapeId, hexColor) {
    if (!save.homes.includes(homeId)) return { ok: false, msg: 'OTIS: “Buy the place first, kid — I will keep the torch warm.”' };
    if (!shapeId) {
      removeHomeSignMesh(homeId);
      const st = ensureSave();
      delete st.signs[homeId];
      game.persist();
      audio.blip?.(true);
      hud.toast('CUSTOM SIGN REMOVED', `${HOME_BY_ID[homeId].name} · TRANSFORMER CAPPED`);
      return { ok: true, msg: `OTIS: “Took it down clean. Come back when you want a fresh bend.”` };
    }
    const price = signPrice();
    if (price > 0 && game.money < price) {
      audio.blip?.(false);
      return { ok: false, msg: `NOT ENOUGH CASH: A CUSTOM SIGN IS $${price} (OR TEST-FIRE ALL 3 BREAKERS FOR FREE)` };
    }
    if (price > 0) {
      game.money -= price;
      audio.cash?.();
    }
    const color = hexColor.toLowerCase();
    const st = ensureSave();
    st.signs[homeId] = { shape: shapeId, color };
    mountHomeSignMesh(homeId, shapeId, color);
    stats.signsBuilt++;
    S.talkT = 3.0;
    audio.pickup?.();
    game.persist();
    const hName = HOME_BY_ID[homeId].name;
    const sName = SHAPE_BY_ID[shapeId].name;
    const cName = COLOR_BY_HEX[color]?.name || color.toUpperCase();
    hud.toast(`CUSTOM NEON MOUNTED · ${hName}`, `${sName} IN ${cName} · LOOK UP OUTSIDE YOUR HOME`);
    return { ok: true, msg: `OTIS: “Mounted that ${sName.toLowerCase()} on ${hName}. Look up at night!”` };
  }

  const otisMenu = {
    get title() {
      if (menuMode === 'home') return "OTIS'S NEON YARD · CUSTOM HOME SIGNS";
      if (menuMode === 'shape') return `PICK A SHAPE · ${pickHome.name}`;
      return `PICK TUBE COLOUR · ${SHAPE_BY_ID[pickShape].name}`;
    },
    get label() { return menuMode === 'color' ? 'BEND SIGN' : 'CHOOSE'; },
    get mode() { return menuMode; },
    open() { menuMode = 'home'; pickHome = null; pickShape = null; menuSel = 0; },
    close() { menuMode = 'home'; pickHome = null; pickShape = null; },
    greet() {
      const lit = W.rows.filter(Boolean).length;
      if (S.tested) return `OTIS: “All three rows singing! Pick any home you own — custom neon is on the house.”`;
      if (save.homes.length === 0) return `OTIS: “${OTIS_LINES[S.lineN++ % OTIS_LINES.length]}”`;
      return `OTIS: “${lit}/3 breaker rows lit. Flip all three for a free bend, or commission one now for $${CUSTOM_PRICE}.”`;
    },
    items() {
      if (menuMode === 'home') {
        return HOMES.map((h) => ({
          name: h.name,
          note: save.homes.includes(h.id)
            ? `${h.district} · ${S.tested ? 'FREE CUSTOM BEND' : '$' + CUSTOM_PRICE + ' (FREE ONCE ALL 3 BREAKERS ARE LIT)'}`
            : `${h.district} · Buy at ${h.agency === 'realty' ? 'Coral Keys Realty' : 'Skyline Estates'} first.`,
          tag: signTagOf(h.id),
          home: h,
        }));
      }
      if (menuMode === 'shape') {
        const list = SIGN_SHAPES.map((s) => ({
          name: s.name,
          note: s.note,
          tag: currentSignOf(pickHome.id)?.shape === s.id ? 'MOUNTED' : (S.tested ? 'FREE' : '$' + CUSTOM_PRICE),
          shape: s.id,
        }));
        if (currentSignOf(pickHome.id)) {
          list.push({ name: 'REMOVE SIGN', note: 'Take down the custom sign from this home.', tag: 'CLEAR', act: 'remove' });
        }
        list.push({ name: 'BACK', note: 'Choose another home.', tag: '', act: 'back' });
        return list;
      }
      const list = SIGN_COLORS.map((c) => ({
        name: c.name,
        note: c.note,
        tag: S.tested ? 'FREE' : '$' + CUSTOM_PRICE,
        color: c.hex,
      }));
      list.push({ name: 'BACK', note: 'Choose another shape.', tag: '', act: 'back' });
      return list;
    },
    pick(o) {
      if (menuMode === 'home') {
        if (!save.homes.includes(o.home.id)) {
          audio.blip?.(false);
          return `OTIS: “You do not own ${o.home.name} yet. Check ${o.home.agency === 'realty' ? 'Coral Keys Realty' : 'Skyline Estates'}!”`;
        }
        pickHome = o.home; menuMode = 'shape'; menuSel = 0; audio.blip?.(true);
        return `OTIS: “Good roofline on ${pickHome.name}. What shape are we bending?”`;
      }
      if (menuMode === 'shape') {
        if (o.act === 'back') { menuMode = 'home'; menuSel = HOMES.indexOf(pickHome); return ''; }
        if (o.act === 'remove') {
          const r = setCustomSign(pickHome.id, null, null);
          menuMode = 'home'; menuSel = HOMES.indexOf(pickHome);
          return r.msg;
        }
        pickShape = o.shape; menuMode = 'color'; menuSel = 0; audio.blip?.(true);
        return `OTIS: “${SHAPE_BY_ID[pickShape].name} — now pick your gas colour.”`;
      }
      if (o.act === 'back') { menuMode = 'shape'; menuSel = SIGN_SHAPES.findIndex((s) => s.id === pickShape); return ''; }
      const r = setCustomSign(pickHome.id, pickShape, o.color);
      if (r.ok) { menuMode = 'home'; menuSel = HOMES.indexOf(pickHome); }
      return r.msg;
    },
    takeSel() { const k = menuSel; menuSel = null; return k; },
    back() {
      if (menuMode === 'color') { menuSel = SIGN_SHAPES.findIndex((s) => s.id === pickShape); menuMode = 'shape'; return true; }
      if (menuMode === 'shape') { menuSel = HOMES.indexOf(pickHome); menuMode = 'home'; return true; }
      return false;
    },
  };

  function talkOtis() {
    stats.talks++;
    S.talkT = 3.2;
    player.yaw = Math.atan2(OA.x - player.pos.x, OA.z - player.pos.z);
    game.places.openShop('neonyard');
    return true;
  }

  // ---- 6. Frame update & interactions
  function update(dt) {
    W.stepCascade(dt);
    // Distance cull Otis so distant views spend 0 draw calls on him.
    const camD = Math.hypot(camera.position.x - OA.x, camera.position.z - OA.z);
    otis.g.visible = keyGroup.visible && camD < 140;
    if (otis.g.visible && !game.paused && !game.arrivalHold) {
      if (S.talkT > 0) S.talkT = Math.max(0, S.talkT - dt);
      const talking = S.talkT > 0 || game.places?.shop === 'neonyard';
      if (camD < 35) {
        const t = timeU.value, seed = OA.x + OA.z * 0.7;
        const gesture = talking || Math.sin(t * 0.85 + seed) > 0.52;
        const pose = game.peds.idlePose(seed, gesture, false);
        const pd = Math.hypot(player.pos.x - OA.x, player.pos.z - OA.z);
        const wantYaw = pd < 10 ? clamp(angleDelta(OA.yaw, Math.atan2(player.pos.x - OA.x, player.pos.z - OA.z)), -0.85, 0.85) : 0;
        const look = pd < 10 ? wantYaw + pose.look * (talking ? 1.4 : 0.55) : pose.look;
        otis.g.rotation.z = damp(otis.g.rotation.z, pose.lean * 0.85, 6, dt);
        otis.g.rotation.y = damp(otis.g.rotation.y, OA.yaw + pose.lean * 1.15, 4, dt);
        otis.g.position.y = OA.y + Math.sin(t * 1.5) * 0.006;
        otis.head.rotation.y = damp(otis.head.rotation.y, clamp(look, -0.95, 0.95), 5, dt);
        otis.head.rotation.x = damp(otis.head.rotation.x, pose.nod, 6, dt);
        otis.head.rotation.z = damp(otis.head.rotation.z, -pose.lean, 6, dt);
        otis.armL.rotation.x = damp(otis.armL.rotation.x, gesture ? pose.arm : -0.18 + pose.arm, 6, dt);
        otis.armL.rotation.z = damp(otis.armL.rotation.z, 0.14 + pose.lean, 6, dt);
        otis.armR.rotation.x = damp(otis.armR.rotation.x, talking ? -0.78 - 0.32 * Math.cos(t * 2.7 + seed) : -0.22 + Math.sin(t * 1.15 + seed) * 0.14 + pose.lean * 0.5, 6, dt);
        otis.armR.rotation.z = damp(otis.armR.rotation.z, -0.14 - pose.lean, 6, dt);
      }
      otis.talking = talking;
      otis.tickFace(dt);
    }
  }

  function interact() {
    const b = nearBreaker();
    if (b) return flipBreaker(b.row);
    if (nearSputter()) return repairSputter('tap');
    if (nearOtis()) return talkOtis();
    return false;
  }

  function hint() {
    const b = nearBreaker();
    if (b) return ['E', W.rows[b.row] ? `switch off breaker ${b.row + 1}` : `flip breaker ${b.row + 1}`];
    if (nearSputter()) return ['E', 'tap sputtering neon coil'];
    if (nearOtis()) return ['E', 'talk to Otis (custom home signs)'];
    return null;
  }

  function touchLabel() {
    const b = nearBreaker();
    if (b) return W.rows[b.row] ? 'SWITCH OFF' : 'BREAKER';
    if (nearSputter()) return 'TAP COIL';
    if (nearOtis()) return 'OTIS';
    return null;
  }

  function warp(spot = 'entry') {
    const p = spot === 'otis' ? W.anchors.otisTalk
      : spot === 'sputter' ? { x: spA.x, z: spA.z + 2.0 }
      : typeof spot === 'number' && W.anchors.breakers[spot] ? { x: W.anchors.breakers[spot].standX, z: W.anchors.breakers[spot].standZ }
      : W.anchors.entry;
    player.pos.set(p.x, 0, p.z);
    player.vel.set(0, 0, 0);
    player.vy = 0;
    player.floor = 0;
    player.onGround = true;
    player.yaw = spot === 'otis' ? Math.atan2(OA.x - p.x, OA.z - p.z) : -PI / 2;
    camera.position.set(p.x, 2.2, p.z + 3.5);
    game.cam?.snap?.(player.pos);
    game.districts?.update?.(camera);
    update(0.016);
    return [p.x, p.z];
  }

  // Restore any saved state immediately on creation.
  syncFromSave();

  return {
    NEON_YARD,
    YARD_ROWS,
    SIGN_SHAPES,
    SIGN_COLORS,
    otis,
    stats,
    homeAnchors,
    homeSignMeshes,
    menu: (kind) => (kind === 'neonyard' ? otisMenu : null),
    interact,
    hint,
    touchLabel,
    update,
    flipBreaker,
    repairSputter,
    setCustomSign,
    syncFromSave,
    reset() {
      save.neonYard = null;
      syncFromSave();
    },
    warp,
    state() {
      return {
        center: W.anchors.center,
        otis: { x: OA.x, z: OA.z, visible: otis.g.visible },
        breakers: W.anchors.breakers.map((b) => ({ row: b.row, on: !!W.rows[b.row], level: +W.levels[b.row].toFixed(2), x: b.x, z: b.z })),
        rows: W.rows,
        fixed: W.fixed,
        tested: S.tested,
        signs: Object.fromEntries(Object.entries(save.neonYard?.signs || {}).map(([k, v]) => [k, { ...v, mounted: !!homeSignMeshes[k] }])),
        tris: W.tris,
        stats: { ...stats },
      };
    },
  };
}
