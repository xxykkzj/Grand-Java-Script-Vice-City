// The story engine: plays the missions in story.js. One job at a time, made of steps with a
// clear objective each, checkpoints, a timer only on the legs that need one, a pass card with
// the reward and a fail card with retry.
// The main line is STORY_LINE (Act I, then Act II once Last Dance is passed; save.story counts through both);
// Side jobs start from their givers' doors or counters once they are open (save.side keeps the ones done). The new
// step types, Act II's props and cast out in the world, scenes on the spot and the perks are in jobs2.js.
import { STORY_LINE, ACT1_LEN, ODD_JOB, SIDE_JOBS } from './story.js';
import * as THREE from 'three';
import { makeMarker } from './cutscene.js';
import { FLOOR } from './interiors.js';
import { BUSY } from './playerState.js';
import { createJobs2, spot, ringR, ringY } from './jobs2.js';
import { CAKE_RUN } from './cakeRun.js';

const $ = (id) => document.getElementById(id);
const RING_TYPES = new Set(['drop', 'route', 'boat_route']);
const JOB_SESSION = 'neon-coast-tidewell-job';

export function createStory(game, scene) {
  const { L, player, hud, audio, env, vehicles, save } = game;
  const mark = makeMarker(scene, '#ffd166');
  // the objective star: an extruded five-point star turning slowly inside the objective's light pillar
  // (a soft pillar of its own where there is none, e.g. a bike to get on). One mesh, nothing allocated per frame.
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.27 : 0.62; if (i) starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1 }).translate(0, 0, -0.08);
  const star = new THREE.Mesh(starGeo, new THREE.MeshLambertMaterial({ color: '#ffe14a', emissive: '#ffb000', emissiveIntensity: 0.85 }));
  star.visible = false; scene.add(star);
  const pillar = makeMarker(scene, '#ffd166', 1.2, 7);
  const tgt = { x: 0, z: 0, y: 0, own: false, on: false };
  let starT = 0;
  const card = $('card');
  let A = null, jobWait = 0, cardT = 0, pendingFail = null, lastDrop = null;

  const next = () => (save.story < STORY_LINE.length ? STORY_LINE[save.story] : null);
  const step = () => A && A.m.steps[A.si];
  const byKey = (k) => (game.places ? game.places.byKey(k) : L.places[k] || (L.venues && L.venues[k]));
  // the door you walk through for a place (upstairs at the Galleria: the Galleria's)
  const door = (k) => { const p = byKey(k); return p && p.up ? byKey(p.up) : p; };
  // the Club Prism floor games (Act II plays them outdoors on the Sunbowl stage: s.at)
  const onFloor = (s) => !!s && (s.type === 'tiles' || s.type === 'dance') && !s.at;
  const leaveAfter = (m, i) => { const s = m.steps[i], nx = m.steps[i + 1]; return s && s.stay !== undefined ? !s.stay : !onFloor(nx); };
  const hot = (i, j) => { const r = L.places.club.room; if (r) r.floorU.uHot.value.set(i, j); };
  // the job waiting at a door: the main line's next one first, else an open side job
  const jobAt = (key) => { const m = next(); if (m && m.giver === key && (save.story < ACT1_LEN || J.act2())) return m; return J.sideOpen().find((q) => q.giver === key) || null; };

  // Act II's side (game/jobs2.js): made by init() once every system it dresses is up (main.js)
  let J = null;
  let restorePending = true;

  // A tab reload can resume the current Tidewell leg without extending the
  // exported profile or carrying an unfinished job to another tab's save.
  function rememberJob(active = A) {
    try {
      if (!active) sessionStorage.removeItem(JOB_SESSION);
      else if (active.m.resume) {
        const { m, si, cp, ri, t } = active;
        sessionStorage.setItem(JOB_SESSION, JSON.stringify({ id: m.id, si, cp, ri, t }));
      }
    } catch { /* play continues when browser storage is unavailable */ }
  }
  function restoreJob() {
    restorePending = false;
    let stored;
    try { stored = JSON.parse(sessionStorage.getItem(JOB_SESSION)); } catch { return; }
    if (!stored) return;
    const { id, si, cp, ri, t } = stored;
    const m = !A && game.saves.stats.restored && J.sideOpen().find((job) => job.resume && job.id === id);
    const s = m && Number.isInteger(si) && m.steps[si];
    if (!s || !Number.isInteger(cp) || cp < 0 || cp > si || (cp && !m.steps[cp].checkpoint)) {
      rememberJob(null);
      return;
    }
    A = { m, side: true, si, cp };
    begin();
    if (s.type === 'route' && Number.isInteger(ri) && ri > 0 && ri < A.pts.length) {
      A.ri = ri;
      setMark(A.pts[ri]);
    }
    if (s.time && Number.isFinite(t) && t > 0 && t <= s.time + A.ri * s.bonus) A.t = t;
    objective();
  }

  function show(cls, title, text, hold) {
    $('cardt').textContent = title; $('cards').textContent = text; card.className = 'on ' + cls;
    clearTimeout(cardT);
    if (hold) cardT = setTimeout(() => { card.className = ''; }, hold);
  }
  function start(m, odd = false) {
    A = { m, odd, side: SIDE_JOBS.includes(m), si: 0, cp: 0, t: null, ri: 0, hits: 0, tile: null, bike: null };
    if (m.night && !env.isNight()) env.jump('night');
    hud.toast(m.title, m.blurb || '');
    begin();
    if (m.resume) {
      game.persist();
      rememberJob();
    }
  }
  function newTile() {
    const r = game.inside.room, at = r.tileAt(player.pos.x - r.ox, player.pos.z - r.oz);
    let i, j;
    do { i = Math.floor(Math.random() * FLOOR.nx); j = Math.floor(Math.random() * FLOOR.nz); }
    while ((A.tile && Math.abs(i - A.tile[0]) + Math.abs(j - A.tile[1]) < 2) || (at && at[0] === i && at[1] === j));
    A.tile = [i, j]; hot(i, j);
  }
  const H = (s) => J.S[s.type];
  function begin() {
    const s = step();
    Object.assign(A, { t: s.time || null, ri: 0, hits: 0, tile: null, bike: s.scooter ? A.bike : null, pts: null, lend: null });
    mark.visible = false;
    if (s.type === 'drop') { A.pts = [spot(s.at)]; setMark(A.pts[0]); if (s.boat) A.lend = { s, toward: A.pts[0], at: prevEnd() }; }
    else if (s.type === 'route') {
      A.pts = s.points.map(spot); setMark(A.pts[0]);
      if (s.heli && game.vehicle?.kind !== 'heli') {
        // Reuse the roaming helicopter slot. The other one belongs to Glasswater.
        const pad = spot(s.heli);
        vehicles.spawnHeli(pad.x, pad.z, Math.PI, 0, pad.y);
      }
    }
    else if (s.type === 'mount') {
      if (s.vehicle) A.bike = mountVehicle(s);
      else {
        const b = A.bike = vehicles.cars.find((c) => c.kind === 'bike' && c.home === A.m.giver);
        if (b && !b.driven) Object.assign(b, { x: b.hx, z: b.hz, yaw: b.hyaw, y: 0, vx: 0, vy: 0, vz: 0, spin: 0 });
      }
    } else if (s.type === 'tiles') { if (s.at) { J.stageTiles.begin(A, s); A.t = null; } else newTile(); }
    else if (s.type === 'dance') {
      // the dance-off: you dance on the beat to fill the vibe meter before the rival fills his
      if (s.at) J.stageDance.begin(A, s);
      else { const r = game.inside && game.inside.room; if (r) { player.pos.set(r.ox + 0.6, player.floor, r.oz - 1.5); game.act.startDance(true); } }
      A.rivalV = 0; game.act.rival = 0; game.act.vibe = 0;
      hud.toast('DANCE-OFF!', 'HIT 1-8 ON THE BEAT · MIX YOUR MOVES');
    } else if (H(s) && H(s).begin) H(s).begin(A, s);
    if (s.type === 'boat_route') setMark(A.pts[0]);
    objective();
    if (s.type === 'visit' && game.inside && game.inside.key === s.place) game.places.talk({ lines: s.talk || [], leave: leaveAfter(A.m, A.si), done: advance });
  }
  function setMark(p) { mark.position.set(p.x, p.y, p.z); }
  // Kiki's or Carmen's scooter: a story vehicle parked outside the giver's door
  function mountVehicle(s) {
    const p = door(A.m.giver), nx = p.nx ?? 0, nz = p.nz ?? 1, x = p.x + nx * 1.5 + nz * 5, z = p.z + nz * 1.5 - nx * 5;
    let c = vehicles.cars.find((k) => k.homeCar === 'story' && k.kind === 'bike' && !k.off);
    if (!c) c = vehicles.cars.find((k) => k.spare && k.kind === 'bike' && k.off && !k.driven) || vehicles.cars.find((k) => k.spare && k.kind === 'bike' && !k.driven && Math.hypot(k.x - player.pos.x, k.z - player.pos.z) > 40);
    if (!c) return null;
    vehicles.setType(c, 'scooter', '#ffcf3a');
    Object.assign(c, { off: false, x, z, y: p.y || 0, gy: p.y || 0, yaw: Math.atan2(nz, -nx), vx: 0, vy: 0, vz: 0, spin: 0, tvx: 0, tvz: 0, air: false, park: { x, z, yaw: 0 }, wreck: false, burn: 0, homeCar: 'story' });
    game.damage.repair(c); vehicles.paint(c, '#ffcf3a');
    return c;
  }
  function objective() {
    const s = step();
    let text = H(s)?.text?.(A, s) ?? s.text;
    if (s.type === 'route' || s.type === 'boat_route') text += ` (${A.ri}/${s.points.length})`;
    if (s.type === 'boat_route' && !(game.vehicle && game.vehicle.boat)) text += ' · GET ON A BOAT';
    if (s.type === 'tiles') text += ` (${A.hits}/${s.count})`;
    if (s.type === 'dance') text += ` · VIBE ${Math.floor(game.act.vibe)}% · ${s.rivalName} ${Math.floor(A.rivalV || 0)}%`;
    if (s.type === 'follow' && A.gapTxt) text += ` · ${A.gapTxt}`;
    if (s.type === 'photo' && A.why && !game.inside) text += ` · ${A.why}`;
    if (s.type === 'dive' && A.depth !== null && A.depth !== undefined) text += ' · DIVE! (HOLD CTRL / C)';
    if (H(s) && H(s).label) text += H(s).label(A, s);
    // a ring up on a roof: how to get there
    if (A.pts && A.pts[A.ri] && A.pts[A.ri].via && !upThere(A.pts[A.ri])) text += A.pts[A.ri].via === 'spire' ? ' · TAKE THE SPIRE LIFT (E IN THE LOBBY)' : ' · F AT THE TOWER\'S STREET DOOR GOES UP';
    const ms = game.mission || (game.mission = {});
    ms.title = A.m.title; ms.text = text; ms.time = A.t;
  }
  const upThere = (p) => Math.abs((game.focus().y || 0) - p.y) < 8;
  function advance() {
    if (!A || (A.cake && !A.cake.score)) return;
    const s = step();
    if (s.type === 'dance') { game.act.stopDance(); game.act.contest = false; game.act.rival = null; }
    if (H(s) && H(s).end) H(s).end(A, s);
    A.si++;
    if (A.si >= A.m.steps.length) return pass();
    if (step().checkpoint) A.cp = A.si;
    audio.blip(true);
    begin();
    rememberJob();
  }
  // a step that is not a visit is done: its talk (if any) plays here, then the next step
  function finish() {
    const s = step();
    mark.visible = false;
    if (s.type === 'dance') { game.act.stopDance(); game.act.contest = false; game.act.rival = null; }
    if (s.type === 'arcade' && game.busy === BUSY.ARCADE) game.venues.key({ code: 'Escape' });
    if (s.talk && s.type === 'arcade' && game.inside) { game.places.talk({ lines: s.talk, leave: false, done: advance }); return; }
    if (s.talk && !s.ashore) { A.talking = true; J.talkHere(s.talk, () => { if (A) { A.talking = false; advance(); } }); return; }
    // a boat run ending at the shore: hop off into the shallows and wade up the sand (a quick fade)
    if ((s.type === 'drop' || s.type === 'boat_route') && s.ashore) {
      if (s.talk) J.radio(s.talk);
      const to = spot(s.ashore);
      game.busy = BUSY.DOOR; game.cut.fade(true);
      setTimeout(() => { game.boats.drop(); game.boats.endLoan(); game.places.putOutside(to.x, to.z, Math.PI); game.busy = null; setTimeout(() => game.cut.fade(false), 80); hud.toast('ASHORE', 'SHE CAN STAY ON THE SAND · MARISOL WILL FETCH HER'); advance(); }, 380);
      return;
    }
    advance();
  }
  function clear() {
    if (A?.m.resume) rememberJob(null);
    if (A) { const s = step(); if (s && H(s) && H(s).end) H(s).end(A, s); if (A.bike && A.bike.homeCar === 'story') A.bike.homeCar = null; }
    A = null; game.mission = null; mark.visible = false; hot(-1, -1); if (game.act) { game.act.contest = false; game.act.rival = null; }
    if (game.boats && game.boats.endLoan) game.boats.endLoan();
    J.viewfinder(false); game.combat.targets.length = 0;
  }
  function pass() {
    const m = A.m;
    const cake = A.cake?.score;
    const reward = cake?.reward ?? m.reward;
    let extra = '';
    game.money += reward; audio.win();
    if (A.odd) game.stats.jobs++;
    else {
      if (A.side) save.side.push(m.id); else save.story++;
      if (m.unlock) { save.gift[m.unlock] = true; extra += ' · FLAMINGO ROYALE JACKET WAITING AT ZIGZAG THREADS'; }
      if (m.perkId) { J.grant(m.perkId); extra += ' · ' + m.perk.toUpperCase(); }
      if (!A.side && save.story === ACT1_LEN) extra += ' · ACT II UNLOCKED: DEE HAS NEWS';
      else if (!A.side && !next()) extra += ' · THE END OF ACT II (THE SIDE JOBS ARE STILL OPEN)';
    }
    if (cake) game.saves.persistAward(reward);
    else if (!A.odd) game.persist();
    show('pass', cake?.title ?? m.passed, cake?.text ?? `${m.title} · +$${reward.toLocaleString('en-US')}${extra}`, 5200);
    game.places.disarmCounters();
    clear(); jobWait = 3;
  }
  function fail(why) {
    if (!A) return;
    game.busy = BUSY.FAIL; mark.visible = false; hot(-1, -1); J.viewfinder(false);
    if (step() && step().type === 'dance') { game.act.stopDance(); game.act.rival = null; }
    audio.lose();
    show('fail', 'JOB BLOWN', `${why} · ENTER: RETRY FROM THE LAST CHECKPOINT · ESC: WALK AWAY`);
  }
  // where the step before the checkpoint left you (a retry puts you back there)
  function prevEnd(i = A.si) {
    const prev = A.m.steps[i - 1];
    const doorAt = (key) => { const p = door(key), nx = p.nx ?? 0, nz = p.nz ?? 1; return { x: p.x + nx * 3.4, z: p.z + nz * 3.4, y: p.y || 0 }; };
    if (prev?.type === 'wait_until' && prev.place) return doorAt(prev.place);
    if (!prev || prev.type === 'mount' || prev.type === 'wait_until') return doorAt(A.m.giver);
    if (prev.type === 'visit' || prev.type === 'buy' || prev.type === 'arcade') return doorAt(prev.place || 'arcade');
    if (prev.type === 'drop') { const p = spot(prev.at); return p.y > 2 && p.via === 'spire' ? doorAt('spire') : p; }
    if (prev.ashore && prev.from) return spot(prev.ashore);
    if (prev.heli) return doorAt(A.m.giver);
    if (prev.type === 'route' || prev.type === 'boat_route') { const pts = prev.points, p = spot(pts[pts.length - 1]); return p.s === 'air' ? { x: -684.4, z: -118, y: 0 } : p.y > 2 && p.via === 'spire' ? doorAt('spire') : p; }
    if (prev.type === 'wheel') return { x: 272, z: 178, y: 0 };
    if (prev.type === 'follow') return { x: -702, z: 112, y: 0 };
    if (prev.type === 'photo') { const p = spot(prev.at || prev.target); return p.y > 2 && p.s !== 'foot' ? { x: -684.4, z: -118, y: 0 } : p; }
    if (prev.type === 'dive') return { x: -110, z: 140, y: 0 };
    if (prev.type === 'zap') return spot(prev.at);
    if (prev.type === 'tiles' || prev.type === 'dance') return prev.at ? spot(prev.at) : doorAt('club');
    return doorAt(A.m.giver);
  }
  function retry() {
    card.className = ''; game.busy = null;
    J.viewfinder(false);
    const failed = step();
    if (H(failed)?.end) H(failed).end(A, failed, true);
    A.si = A.cp;
    game.rules.leaveVehicle(); game.wanted = 0; game.health = Math.max(game.health, 60);
    if (game.boats) { game.boats.endLoan(); if (game.boats.aboard) game.boats.drop(); }
    const s = step();
    if (onFloor(s)) game.places.warpInside('club');
    else {
      const at = prevEnd();
      game.places.putOutside(at.x, at.z);
      if (at.y > 0.5 || at.s === 'water') { if (at.s === 'water') game.swim.drop(at.x, at.z, 0, 0, 0); else { player.pos.y = at.y; player.floor = at.y; } }
    }
    begin();
    rememberJob();
    hud.toast('TAKE TWO', A.m.title);
  }

  // where the objective is right now: the next job's giver, the place to visit, the drop / checkpoint, the bike
  function objTarget() {
    tgt.on = false; tgt.own = false; tgt.y = 0;
    const put = (x, z, y = 0, own = false) => { tgt.x = x; tgt.z = z; tgt.y = y; tgt.on = true; tgt.own = own; };
    if (!A) { const m = next(); if (m && (save.story < ACT1_LEN || J.act2())) { const p = door(m.giver); if (p) put(p.x, p.z); } return tgt; }
    const s = step();
    if (s.type === 'visit' || s.type === 'buy' || (s.type === 'arcade' && !(game.inside && game.inside.key === 'arcade'))) { const p = door(s.place || 'arcade'); if (p) put(p.x, p.z); }
    else if (RING_TYPES.has(s.type) && A.pts) {
      const p = A.pts[A.ri];
      if (p && p.via && !upThere(p)) {
        if (p.via === 'spire') { const d = door('spire'); put(d.x, d.z); }
        else { const b = L.key.buildings.find((q) => 'stairs:' + q.name === p.via); if (b) put(b.door.out.x, b.door.out.z, 0, true); }
      } else put(mark.position.x, mark.position.z, mark.position.y);
    } else if (s.type === 'mount' && A.bike && !A.bike.driven) put(A.bike.x, A.bike.z, A.bike.y, true);
    else if ((s.type === 'tiles' || s.type === 'dance') && s.at) { const p = spot(s.at); put(p.x, p.z, 0, true); }
    else if (H(s) && H(s).target) { const p = H(s).target(A, s); if (p) put(p.x, p.z, p.y > 2 && (s.type !== 'photo' || p.s === 'foot') ? p.y : 0, true); }
    return tgt;
  }

  const api = {
    get active() { return A; },
    get J() { return J; },
    init() {
      J = createJobs2(game, scene, {
        job: () => (A && !A.odd ? A.m.id : null),
        active: () => A,
        finish,
        cakeDone: (attempt) => { if (A === attempt) advance(); },
      });
      const { importText, resetProfile } = game.saves;
      game.saves.importText = (value) => {
        const result = importText(value);
        if (result.ok) rememberJob(null);
        return result;
      };
      game.saves.resetProfile = () => {
        if (A?.m.resume) clear();
        rememberJob(null);
        resetProfile();
      };
      return api;
    },
    next, start, fail, advance,
    cue: null,
    perk: (id) => !!J && J.perk(id),
    homeDiscount: (id) => (J ? J.homeDiscount(id) : 0),
    barkPool: (key) => (J ? J.barkPool(key) : []),
    onPat: () => J && J.onPat(),
    dress(room) { if (J) J.dress(room, api.cue); },
    // a home's door during a step that visits it (Act II: the penthouse with Vaughn's master fob)
    opens(key) { const s = step(); return !!(A && s && s.type === 'visit' && s.place === key); },
    shopExtra: (kind) => (J ? J.shopExtra(kind, A) : null),
    // the buy step's item paid for at the counter: its scene, then on
    bought(o) { const s = step(); if (!A || !s || s.type !== 'buy') return; hud.toast('BOUGHT: ' + o.name, ''); if (s.talk && game.inside) game.places.talk({ lines: s.talk, leave: s.leave || false, done: advance }); else advance(); },
    lockInside: () => !!A && onFloor(step()) && game.busy !== BUSY.FAIL,
    // walking into a place: is there a scene to play?
    onEnter(key) {
      if (!A) {
        const m = jobAt(key);
        return m ? { lines: m.intro, leave: !onFloor(m.steps[0]) && !(m.steps[0].type === 'visit' && m.steps[0].place === key), done: () => start(m) } : null;
      }
      const s = step();
      return s.type === 'visit' && s.place === key ? { lines: s.talk || [], leave: leaveAfter(A.m, A.si), done: advance } : null;
    },
    // E at Dee's counter: the next story job if it starts here, otherwise a timed odd job
    askDee() {
      if (A) { hud.toast('ONE JOB AT A TIME', game.places.bark('bar')); return; }
      const m = jobAt('bar');
      if (m) { game.places.talk({ lines: m.intro, leave: true, done: () => start(m) }); return; }
      const far = ODD_JOB.drops.filter((d) => d !== lastDrop), t = lastDrop = far[Math.floor(Math.random() * far.length)];
      // (better pay once Act I is done, as before)
      const dist = Math.hypot(t.x - L.bar.x, t.z - L.bar.z), secs = Math.round((dist / 6.2 + 14) / 5) * 5, pay = Math.round((220 + dist) * (save.story < ACT1_LEN ? 1 : 1.5) / 10) * 10;
      game.places.talk({
        lines: ODD_JOB.lines(t, secs, pay), leave: true,
        done: () => start({ title: ODD_JOB.title, blurb: t.tag, giver: 'bar', reward: pay, passed: 'DELIVERED', steps: [{ type: 'drop', at: [t.x, t.z], text: `Deliver the Flamingo Fizz to ${t.tag}`, time: secs, checkpoint: true }] }, true),
      });
    },
    askCake() {
      if (A) { hud.toast('ONE JOB AT A TIME', game.places.bark('diner')); return; }
      if (game.inside?.key !== 'diner') return;
      game.places.talk({
        lines: [
          ['DOT', 'Three tiers for Hazel at the Moonlite. Take the bends like you’re carrying a full cup of coffee.', 'ots', 'point'],
          ['SKYE', 'I’ll give the icing the scenic route.', 'cu', 'nod'],
        ],
        leave: true,
        done: () => { if (!A) start(CAKE_RUN, true); },
      });
    },
    // knocked out or caught mid-job: the fail card comes up once you are back on your feet
    onDown(why) {
      if (!A) return;
      const handle = H(step());
      if (handle?.down) { handle.down(A); return; }
      pendingFail = why; mark.visible = false;
    },
    key(e) {
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') retry();
      else if (e.code === 'Escape') { card.className = ''; game.busy = null; clear(); jobWait = 2; hud.toast('JOB DROPPED', 'IT WILL STILL BE THERE LATER'); }
    },
    update(dt) {
      if (restorePending && !game.busy && !game.arrivalHold) restoreJob();
      jobWait -= dt;
      J.tick(dt, A);
      if (pendingFail && !game.busy) { const w = pendingFail; pendingFail = null; fail(w); return; }
      if (!A || game.busy || A.talking) {
        if (game.busy) mark.visible = false;
        // the arcade step keeps watching the cabinet while you play
        if (A && !A.talking && game.busy === BUSY.ARCADE && step().type === 'arcade' && H(step()).update(A, step(), dt) === 'done') finish();
        return;
      }
      // a craft to lend for this step (Marisol's runabout, the regatta jet ski): now that nothing else is going on
      if (A.lend) { const l = A.lend; A.lend = null; J.S.lend(A, l.s, l.toward, l.at); return; }
      const s = step(), f = game.focus(), fy = f.y || 0;
      const near = (p, kind) => Math.hypot(f.x - p.x, f.z - p.z) < ringR(p, kind) && Math.abs(fy - p.y) < ringY(p);
      if (A.t !== null) { A.t -= dt; if (A.t <= 0) { A.t = 0; objective(); fail(onFloor(s) || s.type === 'dance' || s.type === 'tiles' ? 'THE SONG ENDED' : 'OUT OF TIME'); return; } }
      mark.visible = RING_TYPES.has(s.type) && !game.inside && !!A.pts;
      if (s.type === 'drop') { if (near(A.pts[0], 'drop')) return finish(); }
      else if (s.type === 'route' || s.type === 'boat_route') {
        const p = A.pts[A.ri], boatOk = s.type !== 'boat_route' || (game.vehicle && game.vehicle.boat);
        const rideOk = (!s.heli || game.vehicle?.kind === 'heli') && (!s.scooter || (A.bike && game.vehicle === A.bike));
        if (boatOk && rideOk && near(p, 'route')) {
          A.ri++;
          if (A.ri >= A.pts.length) return finish();
          A.t += s.bonus; setMark(A.pts[A.ri]);
          rememberJob();
          if (s.type === 'route' && A.m.id === 'starlight_toast' && J.P.pageM) J.P.pageM[A.ri - 1].visible = false;
          audio.pickup(); hud.toast(`CHECKPOINT ${A.ri}/${A.pts.length}`, `+${s.bonus} SECONDS`);
        }
      } else if (s.type === 'mount') { if (s.vehicle ? game.vehicle && game.vehicle === A.bike : game.vehicle && game.vehicle.kind === 'bike') return advance(); }
      else if (s.type === 'dance') {
        if (s.at) { const r = J.stageDance.update(A, s); if (r) { fail(r); return; } }
        else { const p = game.inside; if (!p || p.key !== 'club') { fail('YOU LEFT THE FLOOR'); return; } }
        A.rivalV += dt * s.rival; game.act.rival = A.rivalV;
        if (game.act.vibe >= s.target) return s.at ? finish() : advance();
        if (A.rivalV >= 100) { A.rivalV = 100; objective(); fail(s.lose); return; }
      } else if (s.type === 'tiles') {
        // (outdoors the song starts when you step onto the stage)
        if (s.at) { if (A.t === null && J.onStage(0)) A.t = s.time; if (J.stageTiles.update(A, s) === 'done') return finish(); }
        else {
          const p = game.inside, r = p && p.room;
          if (!r || p.key !== 'club') { fail('YOU LEFT THE FLOOR'); return; }
          const at = r.tileAt(player.pos.x - r.ox, player.pos.z - r.oz);
          if (at && at[0] === A.tile[0] && at[1] === A.tile[1]) {
            A.hits++; audio.pickup();
            if (A.hits >= s.count) { hot(-1, -1); return advance(); }
            newTile();
          }
        }
      } else if (H(s) && H(s).update) {
        const r = H(s).update(A, s, dt);
        if (r === 'done') return finish();
        if (r) { fail(r); return; }
        // the zap step's clock starts when you get there
        if (s.type === 'zap' && A.armed && A.t === null && !A.clocked) { A.t = s.time; A.clocked = true; }
      }
      objective();
    },
    // every frame: the star follows the objective; hidden indoors, in scenes and with no objective
    tickStar(dt) {
      const o = objTarget(), show = o.on && !game.inside && game.busy !== BUSY.CUT && game.busy !== BUSY.DOWN;
      star.visible = show; pillar.visible = show && o.own;
      if (!show) return;
      starT += dt;
      star.position.set(o.x, o.y + 2.45 + Math.sin(starT * 1.6) * 0.14, o.z);
      star.rotation.y = starT * 1.1;
      if (o.own) pillar.position.set(o.x, o.y, o.z);
    },
    starState() { const o = objTarget(); return { visible: star.visible, x: +star.position.x.toFixed(1), y: +star.position.y.toFixed(2), z: +star.position.z.toFixed(1), target: o.on ? [+o.x.toFixed(1), +o.z.toFixed(1)] : null, ownPillar: pillar.visible, story: save.story, step: A ? A.si : null, type: A ? step().type : null }; },
    blips(out) {
      if (!A) {
        if (game.inside) return;
        const m = next();
        if (m && (save.story < ACT1_LEN || J.act2())) { const p = door(m.giver); out.push({ x: p.x, z: p.z, color: p.color, big: true, star: true }); }
        // the side jobs: smaller stars at their givers' doors
        for (const q of J.sideOpen()) { if (m && q.giver === m.giver) continue; const p = door(q.giver); if (p) out.push({ x: p.x, z: p.z, color: '#9fe8ff', big: false, star: true, side: true }); }
        return;
      }
      const s = step();
      if (s.type === 'visit' || s.type === 'buy' || s.type === 'arcade') { const p = door(s.place || 'arcade'); out.push({ x: p.x, z: p.z, color: '#ffd166', big: true, diamond: true }); }
      else if (RING_TYPES.has(s.type)) out.push({ x: mark.position.x, z: mark.position.z, color: '#ffd166', big: true, diamond: true });
      else if (s.type === 'mount' && A.bike) out.push({ x: A.bike.x, z: A.bike.z, color: '#ffd166', big: true, diamond: true });
      else { const o = objTarget(); if (o.on) out.push({ x: o.x, z: o.z, color: '#ffd166', big: true, diamond: true }); }
    },
    // ---- automated checks: start a job by id at its first step (or step n), finish the current step
    debugJob(id, n = 0) {
      const m = [...STORY_LINE, ...SIDE_JOBS].find((q) => q.id === id); if (!m) return null;
      if (A) clear();
      J.hush(); card.className = ''; game.busy = null;
      start(m); if (n) api.debugStep(n);
      return api.debugState();
    },
    debugStep(n) { if (!A) return null; A.si = n; A.cp = n; begin(); return api.debugState(); },
    debugFinish() { if (!A) return null; finish(); return api.debugState(); },
    debugRetry() { if (!A) return null; fail('TEST'); retry(); return api.debugState(); },
    debugState() {
      if (!A) return { job: null, story: save.story, side: [...save.side], perks: [...save.perks] };
      const s = step();
      return { job: A.m.id, si: A.si, cp: A.cp, type: s.type, t: A.t === null ? null : +A.t.toFixed(1), ri: A.ri, hits: A.hits, text: game.mission && game.mission.text, story: save.story, side: [...save.side], perks: [...save.perks],
        mark: A.pts ? [+mark.position.x.toFixed(1), +mark.position.y.toFixed(1), +mark.position.z.toFixed(1)] : null, busy: game.busy, talking: !!A.talking, gap: A.gapTxt || null, why: A.why || null, left: A.left ?? null };
    },
  };
  return api;
}
