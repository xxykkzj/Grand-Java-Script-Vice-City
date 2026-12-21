// Protect the living city’s bilingual activity lines.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cityWeek } from '../src/game/cityWeek.js';
import { lifeActivity, lifeNotice } from '../src/game/lifeLines.js';

const rainCues = {
  sortSocks: /SOCKS INSIDE/,
  warehouseDoor: /WAREHOUSE DOOR/,
  lobby: /LOBBY/,
  coveredCounter: /COVERED COUNTER/,
  coveredPairs: /UNDER COVER.*PAIR/,
  baitDoor: /BAIT SHOP DOOR/,
  canopy: /CANOPY/,
};

test('today and tomorrow resolve seven notices in either city week', () => {
  for (const ready of [false, true]) {
    const ids = new Set();
    for (let day = 1; day <= 7; day++) {
      const { today, tomorrow } = cityWeek({ day, tod: 12 }, ready);
      ids.add(today.id);
      assert.ok(lifeNotice(tomorrow.id));
      const dry = lifeNotice(today.id);
      const wet = lifeNotice(today.id, { wet: true });
      const closed = lifeNotice(today.id, { closed: true });
      assert.ok(dry.name && dry.name === wet.name && dry.name === closed.name);
      assert.match(wet.text, rainCues[today.rain]);
      assert.ok(dry.text && closed.text);
      assert.equal(new Set([dry.text, wet.text, closed.text]).size, 3);
      assert.equal(lifeNotice(today.id, { wet: true, closed: true }), closed);
    }
    assert.equal(ids.size, 7);
  }
});

test('Wednesday previews only the selected Thursday destination', () => {
  const preview = ready => lifeNotice(cityWeek({ day: 3, tod: 18 }, ready).tomorrow.id);
  assert.equal(preview(false).name, 'Spin Cycle');
  assert.match(preview(false).text, /FIRST WASH/);
  assert.equal(preview(true).name, 'Tidewell Fish Exchange');
  assert.match(preview(true).text, /BID FOR BREAKFAST/);
});

const rooms = [
  ['sunburst', 'tasting', 'mangoes', 'today', /OPENS AT 07:00/],
  ['spinwash', 'towelDay', 'pinkStars', undefined, /OPENS AT 06:00/],
  ['mirabel', 'cardSwap', 'skyline', 'next', /LOBBY OPEN 24 HOURS/],
];

test('each room has three distinct choices and one stable answer in either weather', () => {
  for (const [id, notice, answer, tip] of rooms) {
    const dry = lifeActivity(id);
    const wet = lifeActivity(id, { wet: true });
    assert.equal(dry.name, lifeNotice(notice).name);
    assert.ok(dry.hint && wet.hint && wet.hint !== dry.hint);
    assert.deepEqual(wet, { ...dry, hint: wet.hint });
    assert.ok(dry.text && dry.why && dry.passed);
    assert.equal(dry.tip, tip);
    assert.equal(dry.choices.length, 3);
    for (const key of ['id', 'label']) {
      const values = dry.choices.map(choice => choice[key]);
      assert.ok(values.every(Boolean));
      assert.equal(new Set(values).size, 3);
    }
    assert.equal(dry.answer, answer);
    assert.ok(dry.choices.some(choice => choice.id === answer));
  }
});

test('closed takes priority over rain without cancelling a puzzle already inside', () => {
  for (const [id, , , , hours] of rooms) {
    const open = lifeActivity(id);
    const closed = lifeActivity(id, { closed: true });
    assert.match(closed.hint, hours);
    assert.deepEqual(closed, { name: open.name, hint: closed.hint });
    assert.equal(lifeActivity(id, { wet: true, closed: true }), closed);
    assert.equal(lifeActivity(id), open);
    assert.ok(Object.isFrozen(open) && Object.isFrozen(open.choices));
    assert.ok(open.choices.every(Object.isFrozen));
  }
});

test('missing ids and ids from the other table have no fallback activity or notice', () => {
  for (const id of [undefined, 'unknown', 'constructor']) {
    assert.equal(lifeNotice(id), null);
    assert.equal(lifeActivity(id), null);
  }
  assert.equal(lifeNotice('spinwash'), null);
  assert.equal(lifeActivity('spinOpening'), null);
});
