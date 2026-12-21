// Protect Tidewell fauna state, reactions and disposal without a renderer.
// Run with node --test tests/tidewellfauna.mjs. The production batches need no renderer here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Vector3 } from 'three';
import { VIEW } from '../src/core/util.js';
import { TIDEWELL, tidewellSD } from '../src/world/tidewell.js';
import { PIVOT_SAMPLES } from '../src/world/tidewellFaunaModels.js';
import { createTidewellFauna } from '../src/actors/tidewellFauna.js';
import { TIDEWELL_ALBUM, TIDEWELL_CHAPTER, TIDEWELL_PHOTO_SPOTS, TIDEWELL_VISTAS, tidewellVistas } from '../src/game/tidewellAlbum.js';

const { anchors, plots, groundY, waterY } = TIDEWELL;
const position = a => [a.x, a.y, a.z];

function fixture(t) {
  const game = {
    started: true, inside: false, vehicle: null,
    player: { pos: new Vector3(0, 0, 0) },
    camera: { position: new Vector3(-452, 2, 358) },
  };
  const world = { group: new Group() }, fauna = createTidewellFauna(game, world);
  t.after(() => fauna.dispose());
  const tick = (seconds, observe = () => {}) => {
    const steps = Math.ceil(seconds * 30);
    for (let i = 0; i < steps; i++) {
      fauna.update(seconds / steps);
      observe();
    }
  };
  const animal = species => fauna.animals.find(a => a.species === species);
  const subject = a => fauna.sightable().find(o => o === a.sighting);
  return { game, world, fauna, tick, animal, subject };
}

test('ten animals use the frame homes and three instanced batches within budget', t => {
  const { fauna, world } = fixture(t);
  const group = species => fauna.animals.filter(a => a.species === species);
  assert.deepEqual(group('pelican').map(a => [a.x, a.z]), anchors.pelicans);
  assert.equal(group('skimmer').length, 4);
  for (const a of group('skimmer')) assert.ok(a.z < anchors.skimmerZ[0] && tidewellSD(a.x, a.z) > 0);
  assert.equal(group('hermitCrab').length, 4);
  for (const a of group('hermitCrab')) assert.ok(Math.hypot(a.x - anchors.crabs[0], a.z - anchors.crabs[1]) < 1.2);
  const batches = world.group.children;
  assert.equal(batches.length, 3);
  assert.deepEqual(batches.map(m => m.count), [2, 4, 4]);
  assert.ok(batches.every(m => m.isInstancedMesh && m.geometry.attributes.aAct.count === m.count));
  assert.equal(batches.reduce((n, m) => n + m.geometry.attributes.position.count / 3 * m.count, 0), 3584);
});

for (const [species, actions] of Object.entries({
  pelican: ['pile', 'preen', 'lift'], skimmer: ['roost', 'skim', 'bank'], hermitCrab: ['wave', 'hide'],
})) {
  test(`${species} repeats its actions and advertises only visible poses`, t => {
    const { animal, tick, subject } = fixture(t);
    const a = animal(species), seen = [];
    let last;
    tick(55, () => {
      const o = subject(a), action = o?.tags[0];
      if (action && action !== last) {
        assert.ok(actions.includes(action));
        assert.equal(o.chapter, 'Tidewell');
        assert.ok([o.x, o.y, o.z].every(Number.isFinite));
        seen.push(action);
      }
      last = action;
    });
    for (const action of actions) assert.ok(seen.filter(s => s === action).length >= 2, action);
  });
}

test('pelican flees north, waits while crowded, returns, then can flee again', t => {
  const { animal, game, tick, subject } = fixture(t);
  const a = animal('pelican');
  const [x, y, z] = a.home;
  game.player.pos.set(x, groundY, z + 1);
  tick(0.5);
  assert.equal(subject(a).tags[0], 'lift');
  assert.ok(a.z < z && a.y > y);
  tick(22, () => assert.ok(a.y > y && a.z < z));
  assert.ok(a.z < z - 18 && tidewellSD(a.x, a.z) > 0);
  game.player.pos.set(0, 0, 0);
  tick(12);
  assert.deepEqual(position(a), a.home);
  assert.equal(a.route, a.loop);
  game.player.pos.set(x, groundY, z + 1);
  tick(0.5);
  assert.ok(a.y > y && a.z < z);
});

test('skimmer skims in the wash, banks offshore from a boat, then roosts again', t => {
  const { animal, game, tick, subject } = fixture(t);
  const a = animal('skimmer');
  tick(8.2);
  assert.equal(subject(a).tags[0], 'skim');
  assert.equal(a.z, anchors.skimmerZ[0]);
  assert.ok(a.y > waterY && a.y < waterY + 0.5);
  game.vehicle = { boat: true, x: a.x, y: waterY, z: a.z + 7 };
  tick(2);
  assert.equal(subject(a).tags[0], 'bank');
  assert.ok(a.z >= anchors.skimmerZ[1] && a.y > 2.9);
  assert.ok(a.x - game.vehicle.x >= 7.9);
  game.vehicle = null;
  tick(10);
  assert.deepEqual(position(a), a.home);
  assert.equal(subject(a).tags[0], 'roost');
});

test('auction pin leaves a wave window and a hidden crab retreats below the boards', t => {
  const { animal, game, world, tick, subject } = fixture(t);
  const a = animal('hermitCrab');
  game.player.pos.set(anchors.auctionSteps[0], groundY, anchors.auctionSteps[1]);
  tick(0.5);
  assert.equal(subject(a).tags[0], 'wave');
  game.player.pos.set(...a.home);
  tick(0.5);
  assert.equal(subject(a).tags[0], 'hide');
  const mesh = world.group.children.find(m => m.count === 4 && m.geometry.attributes.position.count / 3 === 404);
  assert.equal(mesh.geometry.attributes.aAct.getY(0), -2);
  tick(5);
  assert.ok(a.y < groundY - 0.2 && a.z < a.home[2]);
  assert.equal(subject(a), undefined);
  tick(10, () => assert.ok(a.y < groundY - 0.2));
  game.player.pos.set(anchors.auctionSteps[0], groundY, anchors.auctionSteps[1]);
  tick(8);
  assert.deepEqual(position(a), a.home);
  assert.equal(subject(a).tags[0], 'wave');
});

test('a returning bird relaunches if the approach gets crowded again', t => {
  const { animal, game, tick } = fixture(t);
  const a = animal('pelican');
  game.player.pos.set(...a.home);
  tick(0.5);
  game.player.pos.set(0, 0, 0);
  for (let i = 0; i < 120 && !a.route[a.index].returning; i++) tick(0.1);
  assert.ok(a.route[a.index].returning);
  game.player.pos.set(...a.home);
  tick(1);
  assert.equal(a.index, 0);
  assert.equal(a.route, a.escape);
  assert.ok(a.y > a.home[1]);
});

test('detail, district visibility and interiors suspend clocks and remove sightings', t => {
  const { animal, fauna, game, world, tick } = fixture(t);
  const a = animal('pelican');
  tick(0.5);
  const time = a.time, homeCamera = game.camera.position.clone();
  const allAsleep = () => {
    tick(20);
    assert.equal(a.time, time);
    assert.ok(fauna.animals.every(o => o.asleep));
    assert.equal(fauna.sightable().length, 0);
    assert.ok(world.group.children.every(m => m.count === 0 && !m.visible));
  };
  game.camera.position.set(0, 2, 0);
  assert.deepEqual(fauna.sightable(), []);
  allAsleep();
  game.camera.position.copy(homeCamera);
  world.group.visible = false;
  allAsleep();
  world.group.visible = true;
  game.inside = 'room';
  allAsleep();
  game.inside = false;
  assert.ok(fauna.sightable().length > 0);
  assert.equal(a.time, time);
  tick(0.5);
  assert.ok(Math.abs(a.time - 1) < 1e-9);
});

test('Low detail range scales with the view and wakes without advancing the clock', t => {
  const { animal, fauna, game } = fixture(t);
  const a = animal('pelican'), far = VIEW.far;
  t.after(() => { VIEW.far = far; });
  game.camera.position.set(a.x - 190, 2, a.z);
  VIEW.far = 0.7;
  assert.ok(!fauna.sightable().includes(a.sighting));
  assert.equal(a.asleep, true);
  VIEW.far = 1;
  assert.ok(fauna.sightable().includes(a.sighting));
  assert.equal(a.time, 0);
});

test('dispose clears all batches and releases geometry, instances and shared material once', t => {
  const { fauna, world } = fixture(t);
  let disposals = 0;
  const count = () => { disposals++; };
  for (const m of world.group.children) { m.addEventListener('dispose', count); m.geometry.addEventListener('dispose', count); }
  world.group.children[0].material.addEventListener('dispose', count);
  fauna.dispose();
  fauna.dispose();
  fauna.update(1);
  assert.equal(disposals, 7);
  assert.deepEqual(world.group.children, []);
  assert.deepEqual(fauna.sightable(), []);
});

test('five pins match the frame and the gallery is reserved at y 18', () => {
  assert.deepEqual(TIDEWELL_PHOTO_SPOTS.map(p => [p.id, p.x, p.y, p.z, !!p.reserved]), [
    ['inletHead', -520, 0, 367, false],
    ['auctionSteps', -451, 0, 350, false], ['southWash', -480, 0, 488, false],
    ['breezeway', -376, 0, 457, false], ['gallery', -356, 18, 396, true],
  ]);
  assert.equal(anchors.auctionSteps[1] - anchors.crabs[1], 4);
  const hull = TIDEWELL_VISTAS.find(v => v.spot === 'inletHead');
  assert.ok(hull.z > anchors.inletHead[1] && hull.z < plots.hull[2]);
  const tank = TIDEWELL_VISTAS.find(v => v.spot === 'breezeway');
  assert.ok(tank.z > plots.tank[3]);
});

test('eight model actions and four vistas have distinct Tidewell pages and rewards', () => {
  assert.equal(TIDEWELL_CHAPTER.pages, TIDEWELL_ALBUM);
  assert.deepEqual(TIDEWELL_CHAPTER.reward, { cash: 1500, badge: 'Early Riser' });
  assert.equal(new Set(TIDEWELL_ALBUM.map(e => e.id)).size, 12);
  const vistaTime = { inletHead: 'any', southWash: 'sunset', breezeway: 'night', gallery: 'any' };
  for (const e of TIDEWELL_ALBUM) {
    assert.match(e.id, /^tw_/);
    assert.equal(e.chapter, 'Tidewell');
    assert.deepEqual(e.reward, { cash: 300 });
    assert.ok(e.title && e.hint && e.note);
    if (e.action === 'view') {
      assert.ok(TIDEWELL_VISTAS.some(v => v.spot === e.where && v.species === e.subject));
      assert.equal(e.when, vistaTime[e.where]);
    } else {
      assert.equal(e.when, PIVOT_SAMPLES[e.subject].actions[e.action].time);
    }
  }
  assert.equal(new Set(TIDEWELL_ALBUM.map(e => `${e.subject}.${e.action}`)).size, 12);
});

test('vista candidates require the correct approach and eye height, including the reserved gallery', () => {
  const p = new Vector3(), game = { camera: { position: p } };
  for (const pin of TIDEWELL_PHOTO_SPOTS) {
    const expected = TIDEWELL_VISTAS.find(v => v.spot === pin.id);
    p.set(pin.x, pin.y + 1.6, pin.z);
    assert.deepEqual(tidewellVistas(game), expected && !pin.reserved ? [{ ...expected, chapter: 'Tidewell', where: pin.id, tags: ['view'] }] : []);
    p.y += 3;
    assert.deepEqual(tidewellVistas(game), []);
  }
  p.set(-520, 1.6, 370.6);
  assert.deepEqual(tidewellVistas(game), []);
});
