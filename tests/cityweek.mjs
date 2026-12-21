// Protect the offline city-week schedules, offers and site resolution.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cityWeek, shiftDay } from '../src/game/cityWeek.js';
import { resolveLifeSites, pathSite } from '../src/world/lifeSites.js';
import { REGION } from '../src/world/region.js';

const week = [
  ['towelDay', 'spinwash', 6, 8, 'sortSocks'],
  ['crateGuesses', 'tradewind', 14, 16, 'warehouseDoor'],
  ['cardSwap', 'mirabel', 17, 19, 'lobby'],
  ['spinOpening', 'spinwash', 6, 7, 'sortSocks'],
  ['danceStep', 'prism', 20, 23, 'coveredPairs'],
  ['bigCatch', 'starboard', 18, 20, 'baitDoor'],
  ['tasting', 'sunburst', 10, 12, 'canopy'],
];

test('Monday through Sunday, opening inclusive and closing exclusive', () => {
  for (const [weekday, [id, site, start, end, rain]] of week.entries()) {
    const day = weekday + 1;
    const at = tod => cityWeek({ day, tod });
    const sample = at(start);
    assert.equal(sample.weekday, weekday);
    assert.equal(sample.hour, start);
    assert.deepEqual(sample.today, { id, site, start, end, rain });
    assert.equal(sample.tomorrow.id, week[day % 7][0]);
    assert.equal(at(start - 1 / 60).window, null);
    assert.equal(sample.window, sample.today);
    assert.equal(at(end - 1 / 60).window, sample.today);
    assert.equal(at(end).window, null);
  }
});

test('Thursday switch updates both notices without any district state', () => {
  const thu = cityWeek({ day: 4, tod: 5 }, true);
  assert.deepEqual(thu.window, { id: 'firstLight', site: 'exchange', start: 5, end: 7, rain: 'coveredCounter' });
  assert.equal(cityWeek({ day: 3, tod: 21 }, true).tomorrow, thu.window);
  assert.equal(cityWeek({ day: 4, tod: 5 }).window, null);
  assert.equal(cityWeek({ day: 4, tod: 7 }, true).window, null);
});

test('Sunday midnight rolls to Monday but the night shift belongs to Sunday', () => {
  const night = clock => shiftDay(clock, 20, 1);
  const midnight = cityWeek({ day: 7, tod: 24 });
  assert.deepEqual(midnight, cityWeek({ day: 8, tod: 0 }));
  assert.equal(midnight.weekday, 0);
  assert.equal(night(cityWeek({ day: 7, tod: 20 })), 7);
  assert.equal(night(midnight), 7);
  assert.equal(night(cityWeek({ day: 8, tod: 1 })), null);
  assert.equal(shiftDay(midnight, 0, 24), 8);
});

test('jump samples only the destination and a frozen or restored clock repeats it', () => {
  const env = { day: 1, tod: 6.5 };
  const before = cityWeek(env);
  env.day = 13;
  env.tod = 19.75;
  const after = cityWeek(env);
  assert.equal(after.window.id, 'bigCatch');
  assert.equal(after.hour, 19.75);
  assert.deepEqual(cityWeek(env), after);
  assert.deepEqual(cityWeek({ day: 1, tod: 12 * 24 + 19.75 }), after);
  assert.deepEqual(cityWeek({ day: 1, tod: 6.5 }), before);
});

function layout() {
  const hotel = { name: 'Hotel Mirabel', cx: -519, cz: 92, w: 52, d: 34,
    door: { x: -540, z: 78, out: { x: -519, z: 72.6, yaw: Math.PI } } };
  return {
    backRow: [
      { type: 'diner', doors: [{ kind: 'venue', x: 21, z: -83, yaw: 0 }, { kind: 'door', x: 24, z: -83, yaw: 0 }] },
      { type: 'bodega', doors: [{ kind: 'door', x: -22, z: -102, yaw: 0 }] },
    ],
    busStops: [[-75, 6.1, Math.PI], [69, -77.9, 0], [-83, -77.9, 0]],
    places: { club: { b: { cx: 60, z1: 40 } }, bar: { b: { cx: -40, z1: 39 } } },
    buildings: [{ ...hotel, cx: 90 }],
    key: { buildings: [hotel,
      { ...hotel, name: 'Tradewind Docks', cx: -1040, cz: 82, d: 24 },
      { name: 'Starboard Marina', cx: -830, cz: 128, w: 24, d: 14, door: { out: { yaw: -Math.PI / 2 } } },
    ] },
  };
}

function district(id) {
  return { region: REGION.find(r => r.id === id), on: true, group: { parent: {}, visible: true } };
}

test('site IDs match the week and use the owning district and street face', () => {
  const s = resolveLifeSites(layout());
  for (const [, id] of week) assert.equal(s[id].id, id);
  assert.equal(s.spinwash.regionId, 'O');
  assert.equal(s.spinwash.bootName, 'town');
  assert.equal(s.spinwash.door.x, 24);
  assert.equal(s.spinwash.stop.x, 69);
  assert.equal(s.sunburst.stop.x, -83);
  assert.equal(s.prism.door.z, 40);
  assert.equal(s.flamingo.door.x, -40);
  assert.equal(s.promenade.regionId, 'O');
  assert.equal(s.mirabel.regionId, 'K');
  assert.equal(s.mirabel.door.x, -519);
  assert.equal(s.mirabel.door.yaw, Math.PI);
  assert.ok(Math.abs(s.mirabel.door.z - 73.54) < 1e-9);
  assert.ok(Math.abs(s.starboard.door.x + 842.35) < 1e-9);
  assert.ok(Math.abs(s.tradewind.door.z - 69.92) < 1e-9);
});

test('progressive detail gates paths without rescanning or waiting for other districts', () => {
  const L = layout(), sites = resolveLifeSites(L);
  const town = district('O'), key = district('K');
  const districts = { byName: { town, key } };
  const hotel = () => pathSite(sites, districts, 'mirabel');
  key.group.parent = null;
  key.steps = {};
  assert.equal(hotel(), null);
  assert.equal(cityWeek({ day: 3, tod: 18 }).window.site, 'mirabel');
  assert.equal(pathSite(sites, districts, 'sunburst'), sites.sunburst);
  key.steps = null;
  key.work = {};
  assert.equal(hotel(), null);
  key.work = null;
  assert.equal(hotel(), null);
  key.group.parent = {};
  L.key.buildings.length = L.backRow.length = L.busStops.length = 0;
  assert.equal(hotel(), sites.mirabel);
  assert.equal(pathSite(sites, districts, 'sunburst').stop.x, -83);
  key.on = false;
  assert.equal(hotel(), null);
  key.on = true;
  key.group.visible = false;
  assert.equal(hotel(), null);
  key.group.visible = true;
  assert.equal(hotel(), sites.mirabel);
  districts.byName.key = town;
  assert.equal(hotel(), null);
  delete districts.byName.key;
  assert.equal(hotel(), null);
});

test('missing door skips a site and a missing stop leaves a foot approach', () => {
  const L = layout();
  L.busStops.pop();
  L.backRow[0].doors.pop();
  delete L.key;
  const sites = resolveLifeSites(L);
  const districts = { byName: { town: district('O') } };
  assert.equal(pathSite(sites, districts, 'spinwash'), null);
  assert.equal(pathSite(sites, districts, 'mirabel'), null);
  assert.equal(pathSite(sites, districts, 'sunburst').stop, null);
  assert.equal(pathSite(sites, null, 'sunburst'), null);
});
