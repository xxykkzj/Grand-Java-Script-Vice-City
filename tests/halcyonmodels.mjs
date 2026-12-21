// Protect Halcyon model bounds, colliders, geometry costs and packing.
// D-007 slice 2 model invariants: bounds against HC1 lots & banks, triangle/memory
// limits, I-005 scale checks, aWin contract, and anchor clearances in pure Node.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HALCYON as H, halcyonBankAt, onHalcyon } from '../src/world/halcyon.js';
import { spanY } from '../src/world/causewaySpan.js';
import { neonPools } from '../src/world/neonpools.js';
import {
  HALCYON_BUDGET,
  halcyonTicket, halcyonHotel, halcyonCoffee,
  halcyonGuesthouse, halcyonFlats, halcyonIce,
  halcyonCornerLight,
  buildHalcyonLot, buildHalcyonQuay, buildHalcyonBank, buildHalcyonKit,
} from '../src/world/halcyonModels.js';

const EPS = 1e-4;
const triCount = (g) => (g && g.attributes.position ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0);
const attrBytes = (g) => {
  if (!g) return 0;
  let bytes = g.index ? g.index.array.byteLength : 0;
  for (const attr of Object.values(g.attributes)) bytes += attr.array.byteLength;
  return bytes;
};
const segDistRect = (ax, az, bx, bz, r) => {
  const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
  return Math.hypot(Math.max(0, x0 - r.x1, r.x0 - x1), Math.max(0, z0 - r.z1, r.z0 - z1));
};
const assertNoPureWhite = (g, label) => {
  const col = g.attributes.color;
  for (let i = 0; i < col.count; i++) {
    const r = col.getX(i), gr = col.getY(i), b = col.getZ(i);
    assert.ok(!(r > 0.999 && gr > 0.999 && b > 0.999), `${label} contains pure #ffffff vertex`);
  }
};
const assertAttributes = (g, expectWin, label) => {
  assert.equal(g.index, null, `${label} must be non-indexed`);
  assert.ok(g.attributes.position && g.attributes.normal && g.attributes.color, `${label} missing position/normal/color`);
  assert.equal(g.attributes.uv, undefined, `${label} must not carry uv`);
  if (expectWin) {
    assert.ok(g.attributes.aWin, `${label} must carry aWin for keyCity`);
    assert.equal(g.attributes.aWin.itemSize, 1);
    for (const v of g.attributes.aWin.array) assert.ok(v === 0 || v === 1 || v === 2 || v === 3, `${label} invalid aWin=${v}`);
  } else {
    assert.equal(g.attributes.aWin, undefined, `${label} must not carry aWin`);
  }
};

test('six building envelopes stay strictly inside HC1 lot footprints, roofY and maxY', () => {
  const named = {
    ticket: halcyonTicket, hotel: halcyonHotel, coffee: halcyonCoffee,
    guesthouse: halcyonGuesthouse, flats: halcyonFlats, ice: halcyonIce,
  };
  for (const lot of H.lots) {
    const built = buildHalcyonLot(lot);
    const viaNamed = named[lot.id](lot);
    assert.equal(triCount(built.solid), triCount(viaNamed.solid), `${lot.id} named vs dispatch solid tris`);
    assert.equal(triCount(built.neon), triCount(viaNamed.neon), `${lot.id} named vs dispatch neon tris`);

    const west = built.district === 'key';
    assertAttributes(built.solid, west, `${lot.id}.solid`);
    assertAttributes(built.neon, false, `${lot.id}.neon`);
    assertNoPureWhite(built.solid, `${lot.id}.solid`);

    // Every solid & neon vertex stays strictly inside the frozen lot rectangle and [0, maxY].
    for (const [tag, g] of [['solid', built.solid], ['neon', built.neon]]) {
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
        assert.ok(Number.isFinite(vx) && Number.isFinite(vy) && Number.isFinite(vz), `${lot.id}.${tag} non-finite vertex`);
        assert.ok(vx >= lot.x0 - EPS && vx <= lot.x1 + EPS, `${lot.id}.${tag} x=${vx} outside [${lot.x0}, ${lot.x1}]`);
        assert.ok(vz >= lot.z0 - EPS && vz <= lot.z1 + EPS, `${lot.id}.${tag} z=${vz} outside [${lot.z0}, ${lot.z1}]`);
        assert.ok(vy >= -EPS && vy <= lot.maxY + EPS, `${lot.id}.${tag} y=${vy} outside [0, ${lot.maxY}]`);
      }
    }
    assert.ok(built.bounds.y1 >= lot.roofY - EPS, `${lot.id} does not reach roofY=${lot.roofY}`);
    assert.ok(built.bounds.y1 <= lot.maxY + EPS, `${lot.id} exceeds maxY=${lot.maxY}`);

    // Flat landing roof zone at lot.roofY is inside the lot and unobstructed above roofY.
    const rf = built.anchors.roof;
    assert.equal(rf.y, lot.roofY);
    assert.ok(rf.x0 >= lot.x0 && rf.x1 <= lot.x1 && rf.z0 >= lot.z0 && rf.z1 <= lot.z1);
    assert.ok(rf.x1 - rf.x0 >= 6 && rf.z1 - rf.z0 >= 2.2, `${lot.id} landing zone too small`);
    const pos = built.solid.attributes.position;
    for (let i = 0; i < pos.count; i += 3) {
      const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
      const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
      const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      if (cy > lot.roofY + 0.08 && cx > rf.x0 && cx < rf.x1 && cz > rf.z0 && cz < rf.z1) {
        assert.fail(`${lot.id} rooftop obstacle at (${cx.toFixed(2)}, ${cy.toFixed(2)}, ${cz.toFixed(2)}) inside landing rect`);
      }
    }

    // I-005 door scale & dry walk approach.
    assert.ok(built.anchors.doors.length >= 1, `${lot.id} missing door anchor`);
    for (const d of built.anchors.doors) {
      assert.ok(d.height >= 2.10 && d.height <= 2.20, `${lot.id} door height ${d.height} outside 2.10..2.20`);
      assert.equal(d.y, 0);
      assert.ok(onHalcyon(d.outX, d.outZ), `${lot.id} door approach (${d.outX}, ${d.outZ}) not on Halcyon`);
      assert.ok(
        d.outZ < lot.z0 || d.outZ > lot.z1 || d.outX < lot.x0 || d.outX > lot.x1,
        `${lot.id} door approach inside lot`,
      );
      if (lot.frontZ > 0) assert.ok(d.outZ > lot.z1, `${lot.id} frontZ=+1 door must open south`);
      else assert.ok(d.outZ < lot.z0, `${lot.id} frontZ=-1 door must open north`);
    }

    // Local-mode ({ world: false }) centres at origin with matching triangle counts.
    const local = buildHalcyonLot(lot, { world: false });
    assert.equal(triCount(local.solid), triCount(built.solid));
    assert.ok(local.bounds.x0 >= -lot.w / 2 - EPS && local.bounds.x1 <= lot.w / 2 + EPS);
    assert.ok(local.bounds.z0 >= -lot.d / 2 - EPS && local.bounds.z1 <= lot.d / 2 + EPS);

    for (const obj of [built, viaNamed, local]) { obj.solid.dispose(); obj.neon.dispose(); }
  }

  // Key tall towers carry non-zero aWin on their upper shafts for keyCity's window shader.
  for (const id of ['ticket', 'hotel']) {
    const b = buildHalcyonLot(id);
    const aWin = b.solid.attributes.aWin.array;
    assert.ok(aWin.some((v) => v >= 1), `${id} should have non-zero aWin faces`);
    b.solid.dispose(); b.neon.dispose();
  }
});

test('quay, retaining walls, cheek walls and corner lights stay inland and clear of channel & paths', () => {
  for (const bank of H.banks) {
    const quay = buildHalcyonQuay(bank);
    const west = bank.district === 'key';
    assertAttributes(quay.solid, west, `${bank.id}.quay.solid`);
    assertAttributes(quay.neon, false, `${bank.id}.quay.neon`);
    assertNoPureWhite(quay.solid, `${bank.id}.quay.solid`);

    // Every vertex stays inside the bank's union (main U shoulder) and never projects into the 52 m channel.
    for (const [tag, g] of [['solid', quay.solid], ['neon', quay.neon]]) {
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
        const insideMain = vx >= bank.main.x0 - EPS && vx <= bank.main.x1 + EPS && vz >= bank.main.z0 - EPS && vz <= bank.main.z1 + EPS;
        const insideShoulder = vx >= bank.shoulder.x0 - EPS && vx <= bank.shoulder.x1 + EPS && vz >= bank.shoulder.z0 - EPS && vz <= bank.shoulder.z1 + EPS;
        assert.ok(insideMain || insideShoulder, `${bank.id}.${tag} vertex (${vx.toFixed(2)}, ${vy.toFixed(2)}, ${vz.toFixed(2)}) outside bank`);
        assert.ok(vx <= -416 + EPS || vx >= -364 - EPS, `${bank.id}.${tag} protrudes into 52 m channel at x=${vx}`);
        assert.ok(vy >= H.wallBottomY - EPS, `${bank.id}.${tag} below wallBottomY=${H.wallBottomY}`);
        // Under the rising span deck (44..62), cheek geometry never pokes above spanY.
        if (vz > H.deck.z0 + 0.02 && vz < H.deck.z1 - 0.02) {
          assert.ok(vy <= spanY(vx, 53) + 0.02, `${bank.id}.${tag} cheek pokes above spanY at x=${vx}, y=${vy}`);
        }
      }
    }

    // Retaining walls reach wallBottomY (-4) and cheeks match HC1 cheek spans.
    assert.ok(Math.abs(quay.bounds.y0 - H.wallBottomY) < 0.01, `${bank.id} wall base y0=${quay.bounds.y0} != -4`);
    assert.equal(quay.anchors.quayEnds.length, bank.walls.length);
    assert.equal(quay.anchors.cheekEnds.length, bank.cheeks.length);
    assert.equal(quay.anchors.openings.length, bank.openings.length);

    // Corner lights stand inland on coping, clear of lots, 2 m pedestrian walks, swim-up and pylons.
    assert.equal(quay.anchors.lightPoints.length, 4);
    for (const lp of quay.anchors.lightPoints) {
      assert.equal(halcyonBankAt(lp.x, lp.z), bank, `${lp.id} outside bank`);
      const foot = { x0: lp.x - 0.28, x1: lp.x + 0.28, z0: lp.z - 0.28, z1: lp.z + 0.28 };
      for (const lot of bank.lots) {
        assert.ok(segDistRect(lot.x0, lot.z0, lot.x1, lot.z1, foot) >= 0.5, `${lp.id} clips lot ${lot.id}`);
      }
      for (const path of [bank.paths.north, bank.paths.south]) {
        for (let i = 1; i < path.length; i++) {
          const d = segDistRect(path[i - 1][0], path[i - 1][1], path[i][0], path[i][1], foot);
          assert.ok(d >= H.pathWidth / 2, `${lp.id} encroaches on pedestrian path (gap=${d.toFixed(2)} m)`);
        }
      }
      assert.ok(Math.hypot(lp.x - bank.swim[0], lp.z - bank.swim[1]) >= 4, `${lp.id} too close to swim-up`);
      for (const pz of [42.65, 63.35]) {
        assert.ok(Math.hypot(lp.x - bank.faceX, lp.z - pz) >= 4, `${lp.id} too close to bridge pylon`);
      }
    }

    quay.solid.dispose(); quay.neon.dispose();
  }

  // Standalone cornerLight builds cleanly for both banks.
  for (const bank of ['west', 'east']) {
    const l = halcyonCornerLight({ bank });
    assert.ok(triCount(l.solid) > 0 && triCount(l.neon) > 0);
    assertNoPureWhite(l.solid, `cornerLight.${bank}`);
    assert.equal(l.glows.length, 2);
    assert.equal(l.pools.length, 1);
    l.solid.dispose(); l.neon.dispose();
  }
});

test('D-007 §4 triangle ceilings, 2 MB CPU memory cap, silhouette cap and neonPools compatibility', () => {
  let totalTris = 0;
  let totalBytes = 0;
  const breakdown = [];

  for (const bank of H.banks) {
    const quay = buildHalcyonQuay(bank);
    const quayTris = triCount(quay.solid) + triCount(quay.neon);
    assert.ok(quayTris <= HALCYON_BUDGET.bankQuayTris, `${bank.id} quay tris ${quayTris} > ${HALCYON_BUDGET.bankQuayTris}`);

    let bldTris = 0;
    for (const lot of bank.lots) {
      const built = buildHalcyonLot(lot);
      const t = triCount(built.solid) + triCount(built.neon);
      bldTris += t;
      breakdown.push(`${lot.id}:${t}`);
      built.solid.dispose(); built.neon.dispose();
    }
    assert.ok(bldTris <= HALCYON_BUDGET.bankBuildingsTris, `${bank.id} buildings tris ${bldTris} > ${HALCYON_BUDGET.bankBuildingsTris}`);
    quay.solid.dispose(); quay.neon.dispose();

    const full = buildHalcyonBank(bank);
    const bankTris = triCount(full.solid) + triCount(full.neon);
    assert.equal(bankTris, quayTris + bldTris, `${bank.id} composed tris match sum of parts`);
    assert.ok(full.silBoxes.length <= HALCYON_BUDGET.maxSilhouetteBoxesPerBank, `${bank.id} silhouette boxes ${full.silBoxes.length} > 6`);

    // Every glow tuple is valid for createGlow & neonPools.
    for (const g of full.glows) {
      assert.equal(g.length, 6, `${bank.id} glow tuple must have 6 entries`);
      assert.ok(Number.isFinite(g[0]) && Number.isFinite(g[1]) && Number.isFinite(g[2]));
      assert.match(String(g[3]), /^#[0-9a-f]{6}$/i);
    }
    const np = neonPools(full.glows);
    assert.ok(np.length >= 4, `${bank.id} should produce neon pools (${np.length})`);
    assert.ok(full.pools.length >= 6, `${bank.id} should expose lamp pools (${full.pools.length})`);

    totalTris += bankTris;
    totalBytes += attrBytes(full.solid) + attrBytes(full.neon);
    breakdown.push(`${bank.id}-quay:${quayTris}`);
    full.solid.dispose(); full.neon.dispose();
  }

  // Leave >= 1,000 tris combined for transitions/overhead under the 15,000 near-view ceiling (D-007 §4).
  assert.ok(totalTris <= HALCYON_BUDGET.totalTris - 1000, `combined tris ${totalTris} > 14000 (${breakdown.join(', ')})`);
  // Account for 12 silhouette boxes (~144 tris * 3 * 36 B = ~15.5 KB) inside the 2 MB CPU memory cap.
  const silBytes = 12 * 12 * 3 * 36;
  assert.ok(totalBytes + silBytes <= HALCYON_BUDGET.maxGeometryBytes, `CPU geometry bytes ${totalBytes + silBytes} > 2 MB`);

  // Composer builds both banks consistently.
  const kit = buildHalcyonKit();
  assert.equal(kit.banks.length, 2);
  assert.equal(
    triCount(kit.west.solid) + triCount(kit.west.neon) + triCount(kit.east.solid) + triCount(kit.east.neon),
    totalTris,
  );
  kit.west.solid.dispose(); kit.west.neon.dispose();
  kit.east.solid.dispose(); kit.east.neon.dispose();
});
