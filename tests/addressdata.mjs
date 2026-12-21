// Protect address data, aliases, street vocabulary and localized names.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  WORLD_BOUNDS, REGIONS, DISTRICTS, NEIGHBOURHOODS, getAddress, findAddressIds,
} from '../src/world/addresses.js';

const entries = [...REGIONS, ...DISTRICTS, ...NEIGHBOURHOODS];

// Keep this roster independent of the registry so reassigned IDs fail even if the totals match.
const roster = [
  ['O', 'old', 'Crown', 'Old Town', [
    'Back Bay', 'Midtown', 'Deco Row', 'Lumina Boulevard', 'The Promenade', 'Coral Beach',
    'Driftwood Pier', 'Starlight Pier', 'Halcyon Causeway',
  ]],
  ['K', 'key', 'Crown', 'Solano Key', [
    'Moonlite', 'Sunbowl', 'Glasswater', 'Mango Grove', 'Fernwood Park', 'Halcyon Avenue',
    'Galleria', 'Hotel Row', 'Tradewind Docks', 'Starboard Marina',
  ]],
  ['P', 'palisade', 'Crown', 'Palisade Heights', [
    'Lumina East Viaduct', 'Wave 86 Summit', 'Starlite Drive-In', 'Cascada Villas',
    'South Cove', 'Switchbacks', 'Picnic Ledge', 'Summit Gardens',
  ]],
  ['S', 'park', 'Reeds', 'Sawgrass Key', [
    'Sawgrass Trestle', 'Park Entrance', 'Cypress Boardwalk', 'Ranger Outpost',
    'Mangrove Channel', 'Crystal Springs', 'Pelican Sandbar', 'Sawgrass Flats', 'Sawgrass Bay',
  ]],
  ['L', 'lantern', 'Reeds', 'Lantern Causeway', [
    'Toll Court', 'Lookout Point', 'Lantern Arch', 'Driftwood Bascule', 'Lagoon Bascule',
    'Sawgrass East Gate', 'Lantern Causeway',
  ]],
];

test('phase 1 counts and district breakdown match §3', () => {
  assert.equal(REGIONS.length, 2);
  assert.equal(DISTRICTS.filter(a => a.phase === 1).length, 5);
  assert.equal(NEIGHBOURHOODS.filter(a => a.phase === 1).length, 43);
  for (const [id, , , , names] of roster) {
    assert.equal(NEIGHBOURHOODS.filter(entry => entry.parentId === id).length, names.length, id);
  }
  assert.deepEqual(entries.filter(a => a.phase === 2).map(a => a.id), ['T', 'T1', 'T2', 'T3', 'T4', 'T5']);
  for (const entry of entries) assert.ok(entry.phase === 1 || entry.phase === 2, entry.id);
});

test('every address ID is unique and directly retrievable', () => {
  assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length);
  for (const entry of entries) assert.equal(getAddress(entry.id), entry);
  assert.equal(getAddress('T1').parentId, 'T');
  assert.equal(getAddress('T6'), undefined);
});

test('atlas IDs and district keys retain their original assignments', () => {
  assert.equal(getAddress('Crown')?.name, 'City Crescent');
  assert.equal(getAddress('Reeds')?.name, 'Reed Passage');
  for (const [id, district, region, name, names] of roster) {
    const entry = getAddress(id);
    assert.equal(entry?.name, name, id);
    assert.equal(entry.district, district, id);
    assert.equal(entry.region, region, id);
    names.forEach((localName, i) => {
      const localId = `${id}${i + 1}`;
      assert.equal(getAddress(localId)?.name, localName, localId);
    });
  }
});

test('every parent exists at the right level and carries the matching keys', () => {
  for (const entry of REGIONS) assert.equal(entry.parentId, null, entry.id);
  for (const entry of DISTRICTS) {
    assert.ok(REGIONS.includes(getAddress(entry.parentId)), entry.id);
    assert.equal(entry.parentId, entry.region, entry.id);
  }
  for (const entry of NEIGHBOURHOODS) {
    const parent = getAddress(entry.parentId);
    assert.ok(DISTRICTS.includes(parent), entry.id);
    assert.equal(entry.parentId, entry.id[0], entry.id);
    assert.equal(entry.district, parent.district, entry.id);
    assert.equal(entry.region, parent.region, entry.id);
    assert.equal(entry.phase, parent.phase, entry.id);
  }
});

const contains = ([xMin, xMax, zMin, zMax], [x, z]) =>
  x >= xMin && x <= xMax && z >= zMin && z <= zMax;

test('every search box is ordered, finite and within the world and its parent', () => {
  assert.deepEqual(WORLD_BOUNDS, [-2000, 2000, -1600, 1200]);
  for (const { id, parentId, bounds } of entries) {
    assert.equal(bounds.length, 4, id);
    assert.ok(bounds.every(Number.isFinite), id);
    const [xMin, xMax, zMin, zMax] = bounds;
    assert.ok(xMin <= xMax && zMin <= zMax, id);
    const parentBounds = parentId === null ? WORLD_BOUNDS : getAddress(parentId).bounds;
    for (const corner of [[xMin, zMin], [xMax, zMax]]) {
      assert.ok(contains(WORLD_BOUNDS, corner), `${id} outside the world`);
      assert.ok(contains(parentBounds, corner), `${id} outside its parent`);
    }
  }
});

test('every map anchor is a finite x/z pair within its own search box', () => {
  for (const { id, bounds, map: { anchor } } of entries) {
    assert.equal(anchor.length, 2, id);
    assert.ok(anchor.every(Number.isFinite), id);
    assert.ok(contains(bounds, anchor), `${id} anchor outside its bounds`);
  }
});

test('English names and Chinese aliases resolve to the same stable IDs', () => {
  for (const { id, name, aliasZh, aliases } of entries) {
    assert.match(aliasZh, /\p{Script=Han}/u, id);
    assert.ok(aliases.includes(aliasZh), id);
    for (const label of [name, ...aliases]) {
      assert.ok(findAddressIds(label).includes(id), `${id} missing from lookup for ${label}`);
    }
  }
  assert.deepEqual(findAddressIds('索拉诺岛'), ['K']);
  assert.equal(getAddress('K').name, 'Solano Key');
  assert.deepEqual(findAddressIds('  HALCYON   跨海堤道  '), ['O9']);
  assert.deepEqual(findAddressIds('潮井岛'), ['T']);
});

test('shared names and aliases retain all matches', () => {
  assert.deepEqual(findAddressIds('Lantern Causeway').sort(), ['L', 'L7']);
  assert.deepEqual(findAddressIds('灯湾长堤').sort(), ['L', 'L7']);
  assert.deepEqual(findAddressIds('Lantern Key').sort(), ['L1', 'L2']);
  assert.deepEqual(findAddressIds('灯湾岛').sort(), ['L1', 'L2']);
});
