"""Protect Palisade Heights terrain, routes, placement, and recovery below ground."""
import argparse
import json
import os
import sys
from pathlib import Path

from common import ARGS, CHROME, ROOT, boot, run_cases, sync_playwright
from smoke import run


# Viaduct, switchbacks, tiers, and optional profiling
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Palisade internal views for the fixed-camera profiler.
PALISADE_VIEWS = {
    'palisade-viaduct': [12, 'clear', [340, 4.0, 53], [322, 11, 68, 430, 8, 50]],
    'palisade-switchbacks': [16, 'clear', [540, 14, 10], [492, 26, 70, 610, 14, -40]],
    'palisade-summit': [19.2, 'clear', [715, 30, -25], [748, 38, -28, 560, 14, 30]],
}

# Deterministic driving autopilot using real vehicles.update() at 1/30 s steps.
# Drives any vehicle along a list of [x, z] waypoints and checks for sinking, flying, or sticking.
DRIVE_ROUTE = """([type, start, yaw0, waypoints]) => {
    const g = __neon, d = g.debug;
    d.leave();
    const idx = d.asType(type, start[0], start[1], yaw0);
    const v = g.vehicles.cars[idx];
    v.y = g.L.surf.at(start[0], start[1], 99);
    v.gy = v.y;
    d.drive(v);
    const ctl = { move: 0, strafe: 0, sprint: false, jump: false, throttle: 0, steer: 0, hand: false, up: false, down: false };
    const dt = 1 / 30;
    let yMax = v.y, yMin = v.y, airFrames = 0, sunk = false, maxStepY = 0, prevY = v.y;
    const reached = [];
    for (const [wx, wz, tag] of waypoints) {
        let t = 0, ok = false, best = 1e9, still = 0;
        while (t < 45) {
            const dx = wx - v.x, dz = wz - v.z, dist = Math.hypot(dx, dz);
            if (dist < 4.5) { ok = true; break; }
            const want = Math.atan2(dx, dz);
            let da = (want - v.yaw) % (Math.PI * 2);
            if (da > Math.PI) da -= Math.PI * 2;
            if (da < -Math.PI) da += Math.PI * 2;
            const sp = Math.hypot(v.vx, v.vz);
            const sharp = Math.abs(da) > 0.45;
            ctl.steer = Math.max(-1, Math.min(1, da * 2.2));
            const targetSp = sharp ? 7.5 : dist < 14 ? 9.5 : 14.5;
            ctl.throttle = sp < targetSp ? 0.9 : sp > targetSp + 2.5 ? -0.4 : 0.1;
            ctl.hand = false;
            g.vehicles.update(dt, ctl, g.cam, g.player);
            g.sinking.update(dt);
            if (v.air) airFrames++;
            if (v.sink) sunk = true;
            yMax = Math.max(yMax, v.y);
            yMin = Math.min(yMin, v.y);
            maxStepY = Math.max(maxStepY, Math.abs(v.y - prevY));
            prevY = v.y;
            if (dist < best - 0.05) { best = dist; still = 0; }
            else if ((still += dt) > 4.0) break;
            t += dt;
        }
        reached.push({ tag, ok, at: [+v.x.toFixed(1), +v.y.toFixed(2), +v.z.toFixed(1)], t: +t.toFixed(1) });
        if (!ok || sunk) break;
    }
    return {
        ok: reached.every(r => r.ok) && !sunk,
        sunk,
        airFrames,
        yMin: +yMin.toFixed(2),
        yMax: +yMax.toFixed(2),
        maxStepY: +maxStepY.toFixed(2),
        reached,
    };
}"""

UP_WAYPOINTS = [
    [340, 55, 'viaduct-west'],
    [380, 55, 'viaduct-crown'],
    [455, 55, 'viaduct-east'],
    [505, 53, 'tier1-j1'],
    [505, -20, 'ramp1-mid'],
    [505, -88, 'hairpin1-w'],
    [540, -88, 'hairpin1-e'],
    [540, 0, 'tier2-blvd'],
    [540, 88, 'tier2-sw'],
    [656, 88, 'hairpin2'],
    [656, 0, 'ramp2-mid'],
    [656, -95, 'hairpin3'],
    [766, -95, 'summit-ne'],
    [766, 22, 'summit-e'],
]

DOWN_WAYPOINTS = [
    [766, 78, 'summit-se'],
    [704, 78, 'summit-sw'],
    [704, 22, 'summit-w'],
    [766, 22, 'summit-loop-e'],
    [766, -95, 'summit-ne-down'],
    [656, -95, 'hairpin3-down'],
    [656, 0, 'ramp2-down'],
    [656, 88, 'hairpin2-down'],
    [540, 88, 'tier2-sw-down'],
    [540, -88, 'hairpin1-e-down'],
    [505, -88, 'hairpin1-w-down'],
    [505, 53, 'tier1-j1-down'],
    [380, 51, 'viaduct-crown-down'],
    [280, 51, 'old-town-return'],
]


def run_checks(shots_dir=None):
    results = []

    def ok(name, cond, detail=''):
        results.append((name, bool(cond)))
        msg = detail if isinstance(detail, str) else json.dumps(detail, ensure_ascii=False)[:int(os.environ.get('DETAIL', 320))]
        print(('PASS ' if cond else 'FAIL ') + name + (f' {msg}' if msg else ''), flush=True)

    with sync_playwright() as p:
        b, pg, errs = boot(p)
        try:
            J = pg.evaluate
            D = '__neon.debug'
            J(f'{D}.time(12)')

            # 1. Placement & static checks
            for probe in ('footprints().bad', 'propsOnRoad()', 'doorCheck()', 'beachCheck()', 'parkedCheck().bad'):
                v = J(f'{D}.{probe}')
                ok(f'placement {probe}', v == [], v)
            pcheck = J('__neon.palisadeWorld.check()')
            ok('placement palisadeWorld.check()', pcheck == [], pcheck)
            print('STATS', json.dumps(J('__neon.palisadeWorld.stats')), flush=True)

            # 2. Height, sea, and bluff queries
            heights = J("""() => ({
                viaductCrown: +__neon.L.surf.at(380, 53, 99).toFixed(2),
                viaductEast: +__neon.L.surf.at(458, 53, 99).toFixed(2),
                tier1: +__neon.L.surf.at(485, 53, 99).toFixed(2),
                tier2DriveIn: +__neon.L.surf.at(585, 40, 99).toFixed(2),
                tier3Observatory: +__neon.L.surf.at(735, -15, 99).toFixed(2),
                tier3South: +__neon.L.surf.at(735, 78, 99).toFixed(2),
                archSeaDepth: +__neon.debug.seaFn(380, 53).depth,
                headlandDepthT1: +__neon.debug.seaFn(490, 53).depth,
                headlandDepthT2: +__neon.debug.seaFn(585, 40).depth,
                headlandDepthT3: +__neon.debug.seaFn(735, -15).depth,
                jettyWaterDepth: +__neon.debug.seaFn(532, 168).depth,
            })""")
            ok('viaduct crown >= 7.3 m and clear boat channel',
               heights['viaductCrown'] >= 7.3 and heights['archSeaDepth'] > 2.0, heights)
            ok('three tiers at y 0, 14, 28-30 m and dry (depth 0)',
               heights['tier1'] == 0 and abs(heights['tier2DriveIn'] - 14) < 0.1
               and 29.9 <= heights['tier3Observatory'] <= 30.2 and 27.9 <= heights['tier3South'] <= 28.2
               and heights['headlandDepthT1'] == 0 and heights['headlandDepthT2'] == 0
               and heights['headlandDepthT3'] == 0 and heights['jettyWaterDepth'] > 1.2, heights)

            # 3. District culling by distance (300/330 m + 1-call silhouette)
            cull = J("""() => {
                const g = __neon, c = g.camera;
                const probe = (x, y, z) => {
                    c.position.set(x, y, z);
                    g.districts.update(c);
                    return { showD: g.districts.showD, group: g.palisadeWorld.group.visible, sil: g.districts.silD.visible };
                };
                return {
                    street: probe(-10, 2.5, 67),
                    viaduct: probe(380, 10, 53),
                    summit: probe(710, 34, -40),
                    backFar: probe(-10, 2.5, 67),
                };
            }""")
            ok('district hidden + silhouette shown from Old Town street',
               not cull['street']['showD'] and not cull['street']['group'] and cull['street']['sil'], cull['street'])
            ok('district shown + silhouette hidden on viaduct and summit',
               cull['viaduct']['showD'] and cull['viaduct']['group'] and not cull['viaduct']['sil']
               and cull['summit']['showD'] and cull['summit']['group'] and not cull['summit']['sil'], cull)
            ok('district hides cleanly again when moving back far',
               not cull['backFar']['showD'] and cull['backFar']['sil'], cull['backFar'])

            # 4. Car drives from Old Town over viaduct & up switchbacks to summit and back down
            drive_up = J(DRIVE_ROUTE, ['sedan', [275, 55], 1.5708, UP_WAYPOINTS])
            ok('sedan drives Old Town -> viaduct -> switchbacks -> summit without sinking/flying/sticking',
               drive_up['ok'] and drive_up['yMax'] >= 29.5 and drive_up['airFrames'] == 0 and not drive_up['sunk'],
               {k: drive_up[k] for k in ('ok', 'sunk', 'airFrames', 'yMin', 'yMax', 'maxStepY')})

            drive_down = J(DRIVE_ROUTE, ['sedan', [766, 22], 0.0, DOWN_WAYPOINTS])
            ok('sedan drives summit loop -> switchbacks -> viaduct -> Old Town without sinking/flying/sticking',
               drive_down['ok'] and drive_down['yMin'] <= 0.1 and drive_down['airFrames'] == 0 and not drive_down['sunk'],
               {k: drive_down[k] for k in ('ok', 'sunk', 'airFrames', 'yMin', 'yMax', 'maxStepY')})

            # Verify a heavy/long bus also climbs the viaduct and Ramp 1A cleanly
            bus_climb = J(DRIVE_ROUTE, ['bus', [280, 55], 1.5708, UP_WAYPOINTS[:7]])
            ok('bus climbs viaduct and lower switchback hairpin',
               bus_climb['ok'] and bus_climb['yMax'] >= 13.8 and not bus_climb['sunk'],
               {k: bus_climb[k] for k in ('ok', 'sunk', 'airFrames', 'yMax')})

            # 4b. T-044 slope gravity & crest check: 30 m/s sedan up steepest switchback (Ramp 1A),
            # uphill vs downhill speed, parked handbrake, and body pitch/roll on grade.
            slope_res = J("""() => {
                const g = __neon, d = g.debug, V = g.vehicles, dt = 1 / 30;
                const ctl0 = () => ({ move: 0, strafe: 0, sprint: false, jump: false, throttle: 0, steer: 0, hand: false, up: false, down: false });
                const spawn = (x, z, yaw, sp = 0) => {
                    d.leave();
                    const v = V.cars[d.asType('sedan', x, z, yaw)];
                    v.y = v.gy = g.L.surf.at(x, z, 99); v.surf = g.L.surf.last;
                    v.vx = Math.sin(yaw) * sp; v.vz = Math.cos(yaw) * sp;
                    v.vy = 0; v.air = false; v.tx = 0; v.tz = 0; v.tvx = 0; v.tvz = 0; v.spin = 0; v.vyRamp = 0;
                    d.drive(v);
                    return v;
                };
                // Sedan at 30 m/s up Ramp 1A (x = 505, z = 30 -> -88 over crest at z = -75)
                const vc = spawn(505, 30, Math.PI, 30);
                const ctl = ctl0();
                let maxVyG = 0, airFrames = 0, yMax = vc.y, minTx = 0, prevY = vc.y;
                for (let i = 0; i < 120; i++) {
                    const vf = -vc.vz;
                    ctl.throttle = vf < 30 ? 1 : 0;
                    V.update(dt, ctl, g.cam, g.player);
                    const dyDt = (vc.y - prevY) / dt; prevY = vc.y;
                    if (vc.air) airFrames++;
                    else maxVyG = Math.max(maxVyG, vc.vy, vc.vyRamp || 0, dyDt);
                    yMax = Math.max(yMax, vc.y);
                    minTx = Math.min(minTx, vc.tx);
                }
                // Uphill vs downhill speed from rest on Ramp 1A
                const runGrade = (x, z, yaw) => {
                    const v = spawn(x, z, yaw, 0);
                    const c2 = ctl0(); c2.throttle = 1;
                    for (let i = 0; i < 135; i++) V.update(dt, c2, g.cam, g.player);
                    return +Math.hypot(v.vx, v.vz).toFixed(2);
                };
                const upSp = runGrade(505, 38, Math.PI);
                const dnSp = runGrade(505, -70, 0);
                // Parked sedan on Ramp 1A stays put (handbrake)
                d.leave();
                const pv = V.cars[d.asType('sedan', 505, -15, Math.PI)];
                pv.y = pv.gy = g.L.surf.at(505, -15, 99); pv.surf = g.L.surf.last;
                pv.vx = pv.vy = pv.vz = 0; pv.air = false; pv.tx = 0; pv.tz = 0;
                const pz0 = pv.z;
                for (let i = 0; i < 120; i++) V.update(dt, ctl0(), g.cam, g.player);
                const parkDrift = +Math.abs(pv.z - pz0).toFixed(3);
                // Cross-slope roll: car heading east-west across Ramp 1A (z = -15, yaw = PI/2)
                const rv = spawn(505, -15, Math.PI / 2, 0);
                for (let i = 0; i < 30; i++) V.update(dt, ctl0(), g.cam, g.player);
                const crossRoll = +Math.abs(rv.tz).toFixed(3);
                return {
                    maxVyG: +maxVyG.toFixed(2), airFrames, yMax: +yMax.toFixed(2), minTx: +minTx.toFixed(3),
                    upSp, dnSp, parkDrift, crossRoll,
                };
            }""")
            ok('30 m/s sedan up steepest Palisade switchback stays grounded at crest (vy <= 8)',
               slope_res['maxVyG'] <= 8.0 and slope_res['airFrames'] == 0 and slope_res['yMax'] >= 13.8 and slope_res['minTx'] < -0.08,
               slope_res)
            ok('slope gravity slows uphill vs downhill, parks on handbrake, rolls across grade',
               slope_res['dnSp'] - slope_res['upSp'] >= 2.0 and slope_res['parkDrift'] < 0.05 and slope_res['crossRoll'] > 0.05,
               slope_res)

            # 5. Player walks on all three tiers + Grand Stair
            J(f'{D}.leave()')
            walk_res = J("""() => {
                const g = __neon, d = g.debug;
                // Tier 1 + lower Grand Stair climb (y 0 -> 14)
                d.foot(542, 0.05, 137);
                const t1 = d.walkOut([[546, 137, 'stair-bot'], [586, 137, 'stair-top']], { maxT: 20 });
                // Tier 2 Drive-In walk (y 14)
                d.foot(560, 14.05, 40);
                const t2 = d.walkOut([[605, 40, 'drivein-mid']], { maxT: 15 });
                // Tier 3 Summit walk to helipad (y 30)
                d.foot(720, 30.05, -25);
                const t3 = d.walkOut([[735, -15, 'helipad']], { maxT: 15 });
                return {
                    t1ok: t1.out.every(o => o.ok), t1yMax: t1.yMax, t1wet: t1.wetFrames,
                    t2ok: t2.out.every(o => o.ok), t2yMin: t2.yMin, t2yMax: t2.yMax, t2wet: t2.wetFrames,
                    t3ok: t3.out.every(o => o.ok), t3yMin: t3.yMin, t3yMax: t3.yMax, t3wet: t3.wetFrames,
                };
            }""")
            ok('player walks Tier 1 & climbs Grand Stair to Tier 2 dry',
               walk_res['t1ok'] and walk_res['t1yMax'] >= 13.5 and walk_res['t1wet'] == 0, walk_res)
            ok('player walks Tier 2 (y 14) and Tier 3 (y 30) dry',
               walk_res['t2ok'] and abs(walk_res['t2yMin'] - 14) < 0.2 and walk_res['t2wet'] == 0
               and walk_res['t3ok'] and abs(walk_res['t3yMin'] - 30) < 0.2 and walk_res['t3wet'] == 0, walk_res)

            # 5b. T-048: the overlook decks are reachable on foot from the road through their rim gaps (I-004 finding 5)
            ov = J("""() => {
                const g = __neon, d = g.debug, A = g.palisadeWorld.anchors.overlooks, out = {};
                d.leave();
                const legs = { north: [522, -88], west: [686, -95], summit: [766, 45] };
                for (const [id, [sx, sz]] of Object.entries(legs)) {
                    const a = A[id];
                    d.foot(sx, g.L.surf.at(sx, sz, 99) + 0.05, sz);
                    const w = d.walkOut([[a.entry.x, a.entry.z, 'entry'], [a.photoSpot.x, a.photoSpot.z, 'photo']], { maxT: 20 });
                    out[id] = { ok: w.out.every(o => o.ok), at: w.out.map(o => o.at), wet: w.wetFrames };
                }
                return out;
            }""")
            ok('overlook decks reachable on foot from the road (north, west, summit gaps)',
               all(v['ok'] and v['wet'] == 0 for v in ov.values()), ov)
            gap_car = J(DRIVE_ROUTE, ['sedan', [505, -88], 1.5708, [[522, -89, 'hairpin'], [522, -106, 'north-deck']]])
            ok('a car drives through the North Overlook gap to its deck',
               gap_car['ok'] and not gap_car['sunk'], {k: gap_car[k] for k in ('ok', 'sunk', 'reached')})
            J(f'{D}.leave()')

            # 5c. T-048: the Grand Stair walk surface follows the real treads (was up to 1.5 m under them)
            stair = J("""() => {
                const g = __neon, pw = g.palisadeWorld;
                const body = pw.group.children.find(m => m.isMesh && m.material.customProgramCacheKey && m.material.customProgramCacheKey() === 'lamp-lambert');
                const pos = body.geometry.attributes.position, idx = body.geometry.index;
                const n = idx ? idx.count : pos.count, vi = (k) => idx ? idx.getX(k) : k;
                const res = {};
                for (const st of [{ id: 'lower', x0: 546, z: 137 }, { id: 'upper', x0: 656, z: 130 }]) {
                    // up-facing triangles over this flight's tread lane (1.2 m off the centre divider)
                    const zl = st.z + 1.2, tris = [];
                    for (let k = 0; k < n; k += 3) {
                        const a = vi(k), b = vi(k + 1), c = vi(k + 2);
                        const ax = pos.getX(a), az = pos.getZ(a), bx = pos.getX(b), bz = pos.getZ(b), cx = pos.getX(c), cz = pos.getZ(c);
                        if (Math.max(ax, bx, cx) < st.x0 - 1 || Math.min(ax, bx, cx) > st.x0 + 33.5) continue;
                        if (Math.max(az, bz, cz) < zl || Math.min(az, bz, cz) > zl) continue;
                        const ay = pos.getY(a), by = pos.getY(b), cy = pos.getY(c);
                        const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
                        if (ny <= 0) continue;
                        tris.push([ax, ay, az, bx, by, bz, cx, cy, cz]);
                    }
                    let sink = 0, float = 0, worst = null, samples = 0;
                    for (let u = 0.15; u < 32.0; u += 0.2) {
                        const x = st.x0 + u, z = zl;
                        let top = -1e9;
                        for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of tris) {
                            const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
                            const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, l3 = 1 - l1 - l2;
                            if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
                            top = Math.max(top, l1 * ay + l2 * by + l3 * cy);
                        }
                        if (top < -1e8) continue;
                        samples++;
                        const walk = g.L.surf.at(x, z, top + 1.0);
                        if (top - walk > sink) { sink = top - walk; worst = [+x.toFixed(2), +walk.toFixed(2), +top.toFixed(2)]; }
                        float = Math.max(float, walk - top);
                    }
                    res[st.id] = { samples, sink: +sink.toFixed(2), float: +float.toFixed(2), worst };
                }
                return res;
            }""")
            ok('Grand Stair walk surface within 0.35 m under / 0.45 m over the treads (both flights)',
               all(v['samples'] > 120 and v['sink'] <= 0.35 and v['float'] <= 0.45 for v in stair.values()), stair)

            # 5d. T-048: night lamps on the Palisade roads: every 2 m along each lane centre within 14 m of a lamp pool
            lamps = J("""() => {
                const pw = __neon.palisadeWorld, pools = pw.poolLamps;
                const minD = (x, z) => pools.reduce((b, [px, pz]) => Math.min(b, Math.hypot(x - px, z - pz)), 1e9);
                let worst = 0, at = null, full = 0;
                for (const r of pw.roads) {
                    if (r.x1 <= 462) continue;                      // the viaduct has its own deck lamps every 20 m
                    const w = r.x1 - r.x0, h = r.z1 - r.z0, along = w > h, W = along ? h : w, n = Math.ceil(Math.max(w, h) / 2);
                    for (const o of [-W / 4, W / 4]) for (let i = 0; i <= n; i++) {
                        const x = along ? r.x0 + w * i / n : (r.x0 + r.x1) / 2 + o, z = along ? (r.z0 + r.z1) / 2 + o : r.z0 + h * i / n;
                        const d = minD(x, z);
                        if (d > worst) { worst = d; at = [r.name, +x.toFixed(1), +z.toFixed(1)]; }
                    }
                    for (let x = r.x0 + 0.5; x <= r.x1 - 0.5; x += 2) for (let z = r.z0 + 0.5; z <= r.z1 - 0.5; z += 2) full = Math.max(full, minD(x, z));
                }
                // the lamps stand clear of every other collider (barriers, rails, walls, palms, landmarks)
                const cols = __neon.L.props.cols.filter(o => !o.off && o.tag !== 'palisadeLamp');
                const hit = pw.roadLamps.filter(([x, z]) => cols.some(o => o.c ? Math.hypot(x - o.x, z - o.z) < o.r + 0.25 : x > o.x0 - 0.25 && x < o.x1 + 0.25 && z > o.z0 - 0.25 && z < o.z1 + 0.25));
                const soft = pools.filter(p => p[4] === '40,240,235' || p[4] === '120,230,255').map(p => p[3]);
                return { lamps: pw.roadLamps.length, worst: +worst.toFixed(1), at, fullWidth: +full.toFixed(1), hit, soft };
            }""")
            ok('Palisade road lanes within 14 m of a lamp pool at night (2 m probe)', lamps['worst'] <= 14 and lamps['lamps'] >= 90, lamps)
            ok('Palisade lamps clear of other colliders; villa and observatory pools softened (<= 0.6)',
               lamps['hit'] == [] and len(lamps['soft']) == 4 and max(lamps['soft']) <= 0.6, {k: lamps[k] for k in ('hit', 'soft')})

            # 5e. T-048: the far silhouette dissolves in over 290..350 m while the detail is still drawn (no pop)
            fade = J("""() => {
                const g = __neon, c = g.camera, out = {};
                for (const d of [250, 320, 345, 420]) {
                    c.position.set(620, 20, -150 - d);
                    g.districts.update(c);
                    out[d] = { group: g.palisadeWorld.group.visible, sil: g.districts.silD.visible, fade: +g.palisadeWorld.silFade.value.toFixed(2) };
                }
                c.position.set(-10, 2.5, 67); g.districts.update(c);
                return out;
            }""")
            ok('silhouette fades in across 290..350 m with the district still drawn, then replaces it',
               fade['250']['group'] and not fade['250']['sil']
               and fade['320']['group'] and fade['320']['sil'] and 0.1 < fade['320']['fade'] < 0.9
               and fade['345']['group'] and fade['345']['fade'] > fade['320']['fade']
               and not fade['420']['group'] and fade['420']['sil'] and fade['420']['fade'] == 1, fade)

            # 5f. A9: headland dressing props grounded, dry, clear of roads/rims/overlook gaps/lamps/helipad/stairs
            dress = J("""() => {
                const g = __neon, pw = g.palisadeWorld, props = pw.dressing || [];
                const groups = [...new Set(props.map(p => p.group))].sort();
                const badGround = [], badRoad = [], badRim = [], badGap = [], badLamp = [], badHeli = [], badStair = [];
                const gaps = [
                    { name: 'north', x0: 515, x1: 529, z0: -116, z1: -95 },
                    { name: 'west', x0: 679, x1: 693, z0: -116, z1: -101 },
                    { name: 'summit', x0: 773, x1: 796, z0: 36, z1: 54 },
                ];
                const stairs = [
                    { x0: 544, x1: 580, z0: 133, z1: 141 },
                    { x0: 654, x1: 690, z0: 126, z1: 134 },
                ];
                for (const p of props) {
                    const gy = g.L.surf.at(p.x, p.z, 99);
                    if (p.allowSlope) {
                        // sloped aprons: the base must not float over any part of the footprint (<= 0.15 m above its
                        // lowest ground) nor sink deeper than the piece's skirt (<= 1.0 m below it)
                        let lo = 1e9;
                        for (const ax of [-0.7, -0.35, 0, 0.35, 0.7]) for (const az of [-0.7, -0.35, 0, 0.35, 0.7]) lo = Math.min(lo, g.L.surf.at(p.x + ax * p.r, p.z + az * p.r, 99));
                        if (p.y > lo + 0.15 || p.y < lo - 1.0) badGround.push({ ...p, gy, lo });
                    } else if (Math.abs(p.y - gy) > 0.15) {
                        badGround.push({ ...p, gy });
                    } else {
                        // level props: no corner floats (> 0.3 m over the lowest ground) or sinks (> 0.9 m under the highest)
                        let lo = 1e9, hi = -1e9;
                        for (const ax of [-0.7, 0, 0.7]) for (const az of [-0.7, 0, 0.7]) {
                            const y = g.L.surf.at(p.x + ax * p.r, p.z + az * p.r, 99);
                            lo = Math.min(lo, y); hi = Math.max(hi, y);
                        }
                        if (p.y - lo > 0.3 || hi - p.y > 0.9) badGround.push({ ...p, gy, lo, hi });
                    }
                    // Clear of all Palisade road rectangles (with 0.6 m verge clearance)
                    if (pw.roads.some(r => p.x >= r.x0 - 0.6 && p.x <= r.x1 + 0.6 && p.z >= r.z0 - 0.6 && p.z <= r.z1 + 0.6)) {
                        badRoad.push(p);
                    }
                    // Dry & safely inland of the cliff rim drop-off
                    if (g.debug.seaFn(p.x, p.z).depth > 0) badRim.push({ ...p, why: 'wet' });
                    else if (!p.allowSlope) {
                        for (const [dx, dz] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) {
                            if (g.debug.seaFn(p.x + dx, p.z + dz).depth > 0 || g.L.surf.at(p.x + dx, p.z + dz, 99) < p.y - 1.5) {
                                badRim.push({ ...p, why: 'rimDrop', dx, dz });
                                break;
                            }
                        }
                    }
                    // Clear of overlook gaps & decks
                    if (gaps.some(gp => p.x >= gp.x0 && p.x <= gp.x1 && p.z >= gp.z0 && p.z <= gp.z1)) badGap.push(p);
                    // Clear of T-048 lamp poles (>= 3 m, as palms)
                    if (pw.roadLamps.some(([lx, lz]) => Math.hypot(p.x - lx, p.z - lz) < Math.max(3, p.r))) badLamp.push(p);
                    // Clear of Summit Helipad rotor zone (r = 14 m around 735, -15)
                    if (Math.hypot(p.x - 735, p.z + 15) < 14) badHeli.push(p);
                    // Clear of Grand Stair flights
                    if (stairs.some(st => p.x >= st.x0 && p.x <= st.x1 && p.z >= st.z0 && p.z <= st.z1)) badStair.push(p);
                }
                const t = (a) => a.map(p => `${p.kind}@${p.x},${p.z}${p.why ? ':' + p.why : ''}${p.lo !== undefined ? ':y' + p.y + '/lo' + p.lo.toFixed(2) + (p.hi !== undefined ? '/hi' + p.hi.toFixed(2) : '') : ''}`);
                return {
                    count: props.length, groups,
                    badGround: t(badGround), badRoad: t(badRoad), badRim: t(badRim), badGap: t(badGap),
                    badLamp: t(badLamp), badHeli: t(badHeli), badStair: t(badStair),
                };
            }""")
            ok('A9 headland dressing covers all 7 places and sits grounded, dry, clear of roads/rims/gaps/lamps/helipad/stairs',
               dress['count'] >= 80 and len(dress['groups']) == 7
               and dress['badGround'] == [] and dress['badRoad'] == [] and dress['badRim'] == []
               and dress['badGap'] == [] and dress['badLamp'] == [] and dress['badHeli'] == []
               and dress['badStair'] == [], dress)

            # 6. Boat under viaduct arch and stopped by approaches + limestone bluffs
            boat_res = J("""() => {
                const B = __neon.boats.debug;
                __neon.debug.leave();
                B.rent(0);
                // Pass north through the 40 m viaduct boat channel (x = 380)
                B.put(380, 82, Math.PI);
                const archNorth = B.sim(4, 1, 0).b;
                // Pass south back under the arch
                B.put(380, 24, 0);
                const archSouth = B.sim(4, 1, 0).b;
                // Stopped by low viaduct approach (x = 330)
                B.put(330, 82, Math.PI);
                const lowStop = B.sim(3, 1, 0).b;
                // Stopped by Palisade west limestone bluff (driving east toward x = 465, z = 0)
                B.put(440, 0, Math.PI / 2);
                const bluffWest = B.sim(3.5, 1, 0).b;
                // Stopped by Palisade south cliff bluff (driving north toward x = 660, z = 148)
                B.put(660, 178, Math.PI);
                const bluffSouth = B.sim(3.5, 1, 0).b;
                return { archNorth, archSouth, lowStop, bluffWest, bluffSouth };
            }""")
            ok('boat passes under Lumina East Viaduct arch (both directions)',
               boat_res['archNorth']['z'] < 38 and boat_res['archSouth']['z'] > 68, boat_res)
            ok('boat stopped by viaduct approaches and Palisade bluffs',
               boat_res['lowStop']['z'] > 60 and boat_res['bluffWest']['x'] < 468 and boat_res['bluffWest']['speed'] < 2.0
               and boat_res['bluffSouth']['z'] > 146 and boat_res['bluffSouth']['speed'] < 2.0,
               boat_res)

            # 7. Swim exit at South Cove Jetty (+540, +170)
            J('__neon.boats.debug.leave ? __neon.boats.debug.leave() : 0; __neon.debug.leave()')
            J('__neon.debug.foot(533.0, -1.74, 168)')
            pg.wait_for_function('__neon.swim.wet && __neon.swim.state().ladder', timeout=30000)
            touch_climb = J("__neon.swim.touchButtons().some(b => b[0] === 'KeyE')")
            pg.keyboard.press('KeyE')
            pg.wait_for_function("__neon.swim.mode === 'climb'", timeout=30000)
            J("""() => {
                const g = __neon;
                for (let i = 0; i < 120 && g.swim.mode === 'climb'; i++) g.swim.update(1 / 30, {}, g.cam);
            }""")
            jpos = J('[+__neon.player.pos.x.toFixed(2), +__neon.player.pos.y.toFixed(2), +__neon.player.pos.z.toFixed(2), __neon.swim.wet]')
            ok('swim exit at South Cove Jetty climbs onto dry jetty deck',
               touch_climb and not jpos[3] and 534 <= jpos[0] <= 546 and abs(jpos[1]) < 0.35 and abs(jpos[2] - 168) < 1.2,
               jpos)

            # 8. Summit Helipad landing (+735, -15, y = 30)
            heli_res = J("""() => {
                const g = __neon, h = g.vehicles.helis[0];
                h.x = 735; h.z = -15; h.y = 33; h.vx = h.vy = h.vz = 0; h.driven = false;
                for (let i = 0; i < 90; i++) g.vehicles.update(1 / 30, {}, g.cam, g.player);
                return { y: +h.y.toFixed(2), floor: +(h.floor || 0).toFixed(2), sink: !!h.sink };
            }""")
            ok('helicopter lands cleanly on summit helipad (y = 30)',
               abs(heli_res['y'] - 30.04) < 0.25 and not heli_res['sink'], heli_res)

            # 9. GPS route from Old Town to Summit follows roads + HUD zone names + bigmap POIs
            nav_res = J("""() => {
                const g = __neon;
                const driveR = g.gps.test('drive', 0, 53, 745, -95);
                const walkR = g.gps.test('walk', 290, 45, 735, -15);
                const boatR = g.gps.test('boat', 380, 90, 540, 175);
                g.bigmap.open_();
                const pois = g.bigmap.debug().names;
                g.bigmap.close();
                const crossesViaduct = (pts) => {
                    for (let i = 1; i < pts.length; i++) {
                        const [x0, z0] = pts[i - 1], [x1, z1] = pts[i];
                        if ((x0 <= 380 && x1 >= 380) || (x1 <= 380 && x0 >= 380)) {
                            const t = (380 - x0) / ((x1 - x0) || 1);
                            const z = z0 + (z1 - z0) * t;
                            if (Math.abs(z - 53) < 10) return true;
                        }
                    }
                    return false;
                };
                return {
                    driveOk: driveR.ok, driveRoad: driveR.road, driveLen: driveR.len,
                    driveCrossesViaduct: crossesViaduct(driveR.line),
                    walkOk: walkR.ok, boatOk: boatR.ok, boatWet: boatR.wet,
                    zoneViaduct: (g.debug.foot(380, 7.4, 53), g.debug.zone()),
                    zoneSummit: (g.debug.foot(710, 30, -40), g.debug.zone()),
                    zoneDriveIn: (g.debug.foot(585, 14, 40), g.debug.zone()),
                    hasDriveInPoi: pois.includes('STARLITE DRIVE-IN'),
                    hasObsPoi: pois.includes('WAVE 86 FM OBSERVATORY'),
                    hasJettyPoi: pois.includes('SOUTH COVE JETTY'),
                    hasHeliPoi: pois.includes('SUMMIT HELIPAD'),
                };
            }""")
            ok('GPS drive route Old Town -> Summit follows roads over viaduct',
               nav_res['driveOk'] and nav_res['driveRoad'] >= 0.95 and nav_res['driveCrossesViaduct'], nav_res)
            ok('GPS walk route to summit and boat route to South Cove Jetty succeed',
               nav_res['walkOk'] and nav_res['boatOk'] and nav_res['boatWet'] >= 0.95, nav_res)
            ok('HUD zone names and bigmap POIs include Palisade Heights',
               nav_res['zoneViaduct'] == 'LUMINA EAST VIADUCT'
               and 'PALISADE HEIGHTS' in nav_res['zoneSummit']
               and 'PALISADE HEIGHTS' in nav_res['zoneDriveIn']
               and nav_res['hasDriveInPoi'] and nav_res['hasObsPoi']
               and nav_res['hasJettyPoi'] and nav_res['hasHeliPoi'], nav_res)

            # 10. AI traffic on Palisade/viaduct tracks road elevation
            traf_res = J("""() => {
                const g = __neon;
                const edge = g.R.edges.find(e => e.from.x > 490 || e.to.x > 490);
                if (!edge) return { hasEdge: false };
                const c = g.vehicles.cars.find(k => k.traffic && k.ai && !k.off);
                g.traffic.railNear(c, 505, -20, Math.PI);
                for (let i = 0; i < 60; i++) g.traffic.update(1 / 30, i / 30);
                const h = g.L.surf.at(c.x, c.z, 99);
                return { hasEdge: true, x: +c.x.toFixed(1), z: +c.z.toFixed(1), y: +c.y.toFixed(2), h: +h.toFixed(2), diff: +Math.abs(c.y - h).toFixed(2) };
            }""")
            ok('AI traffic routes on Palisade switchbacks at true road elevation',
               traf_res.get('hasEdge') and traf_res['y'] > 2.0 and traf_res['diff'] < 0.35, traf_res)

            # Optional: capture 4 handoff screenshots
            if shots_dir:
                out_dir = Path(shots_dir)
                out_dir.mkdir(parents=True, exist_ok=True)
                shots = [
                    ('viaduct-day.png', 12.0, [360, 7.4, 53], [295, 16, 86, 445, 7, 48]),
                    ('switchbacks.png', 15.5, [545, 14, 15], [478, 34, 88, 635, 15, -35]),
                    ('summit-sunset.png', 19.3, [715, 30, -35], [742, 41, -36, 480, 12, 35]),
                    ('headland-night.png', 22.5, [280, 0, 53], [272, 16, 78, 620, 16, 15]),
                ]
                for fname, hr, ppos, cam in shots:
                    J("""async ([hr, ppos, cam]) => {
                        const g = __neon, frame = () => new Promise(requestAnimationFrame);
                        g.debug.gfx('high'); g.adaptive.enabled = false; g.adaptive.set(1);
                        g.env.speed = 0; g.debug.time(hr);
                        g.env.setWeather('clear'); Object.assign(g.env.w, { cloud: 0.15, rain: 0, fog: 0 });
                        g.debug.foot(...ppos); g.debug.shot(cam);
                        for (let i = 0; i < 6; i++) await frame();
                    }""", [hr, ppos, cam])
                    pg.screenshot(path=str(out_dir / fname))
                    print('SHOT', out_dir / fname, flush=True)

            ok('no page errors', errs == [], errs[:2])
        finally:
            b.close()

    passed = sum(1 for _, c in results if c)
    print(f'{passed}/{len(results)} passed; {len(results) - passed} failed', flush=True)
    return all(c for _, c in results)


def run_viewperf(frames=30, warmup=15, seed=1986):
    import viewperf as vp
    orig_views = vp.VIEWS
    vp.VIEWS = PALISADE_VIEWS
    args = argparse.Namespace(
        html=Path(ROOT) / 'dist/index.html', frames=frames, warmup=warmup,
        width=960, height=540, views=list(PALISADE_VIEWS), seed=seed,
        hardware=False, check_fps=False, out=None, baseline=None,
    )
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=ARGS, executable_path=CHROME if Path(CHROME).exists() else None)
            report = vp.measure(browser, args)
            browser.close()
        return report
    finally:
        vp.VIEWS = orig_views


def terrain_case(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument('--viewperf', action='store_true', help='measure calls/tris inside Palisade (Low & High)')
    ap.add_argument('--frames', type=int, default=30)
    ap.add_argument('--warmup', type=int, default=15)
    ap.add_argument('--seed', type=int, default=1986)
    ap.add_argument('--shots', type=str, help='optional directory to save 4 handoff screenshots')
    args = ap.parse_args(argv)
    if args.viewperf:
        run_viewperf(args.frames, args.warmup, args.seed)
    else:
        raise SystemExit(0 if run_checks(args.shots) else 1)


# Recovery from below the surface, including a persisted slot
def unstuck(page, check):
    js = page.evaluate
    page.wait_for_function('!__neon.busy && !__neon.saves.unsafe()')
    cash = js('__neon.money')

    def recover():
        page.locator('#sunstuck').click()
        page.wait_for_function('!__neon.paused && !document.querySelector("#fade").classList.contains("on")')

    # Sample, bury and pause in one turn. The normal movement code must not
    # get a chance to snap the player back before the button is pressed.
    check('buried 5 m below Palisade', js("""() => {
        const g = __neon, d = g.debug;
        d.foot(704, d.ground(704, 78), 78);
        g.player.onGround = true;
        g.saves.tick(1);
        d.foot(766, d.ground(766, 78) - 5, 78);
        g.player.vy = -15;
        g.saves.tick(1);
        document.getElementById('bgear').click();
        return g.paused && d.ground(766, 78) - g.player.pos.y === 5;
    }"""))
    recover()
    standing = """() => {
        const g = __neon, p = g.player, {x, y, z} = p.pos;
        return !g.vehicle && p.onGround && Math.hypot(x - 704, z - 78) < 0.5 &&
            y > 20 && Math.abs(y - g.debug.ground(x, z)) < 0.05 && p.vy === 0;
    }"""
    check('back on foot at the last safe point', js(standing))
    check('buried car saves the safe height for car and rider', js("""() => {
        const g = __neon, d = g.debug, c = d.car(d.asType('sedan', 540, -88));
        d.drive(c);
        c.y = c.gy = d.ground(c.x, c.z);
        g.saves.tick(1);
        c.x = 656; c.z = -95; c.y = c.gy = d.ground(c.x, c.z) - 5;
        c.vy = -12; c.vx = 8;
        d.foot(c.x, c.y, c.z);
        g.saves.tick(1);
        g.touch.openSettings(true);
        if (!d.saveNow()) return false;
        const w = JSON.parse(localStorage.getItem('neon-coast-save-2')).world;
        return [w.vehicle, w.pos].every(p => p && p.x === 540 && p.z === -88 && p.y === d.ground(540, -88));
    }"""))
    recover()
    check('still driving, stopped on the road', js("""() => {
        const g = __neon, c = g.vehicle;
        return c?.driven && c.type === 'sedan' && !c.air && Math.hypot(c.x - 540, c.z + 88) < 0.5 &&
            Math.abs(c.y - g.debug.ground(c.x, c.z)) < 0.05 && Math.hypot(c.vx, c.vy, c.vz) < 0.1;
    }"""))
    check('free on foot and in a car', js('__neon.money'), cash)

    check('boat and skipper return to open water together', js("""() => {
        const g = __neon;
        g.debug.leave();
        g.boats.gift('jetski', '#11ccee');
        g.boats.resumeAboard({id: 'jetski', x: -850, z: 225, yaw: 0, helm: true});
        const b = g.vehicle;
        g.saves.tick(1);
        b.x = 540; b.z = -88; b.y = -5;
        g.saves.tick(1);
        g.saves.unstuck();
        return b === g.vehicle && b.driven && b.x === -850 && b.z === 225 && b.y > -1 &&
            g.player.pos.x === b.x && g.player.pos.z === b.z;
    }"""))
    check('a solid cannot replace the last good point', js("""() => {
        const g = __neon, d = g.debug;
        g.boats.drop();
        d.foot(704, d.ground(704, 78), 78);
        g.player.onGround = true;
        g.saves.tick(1);
        const b = g.L.solids.find(s => s.b);
        d.foot((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2);
        g.saves.tick(1);
        return d.saveNow() && g.saves.world.pos.x === 704;
    }"""))
    check('autosave while buried writes fresh cash and safe coordinates', js("""() => {
        const g = __neon, d = g.debug;
        d.foot(766, d.ground(766, 78) - 5, 78);
        g.player.onGround = false;
        g.money = 12345;
        g.touch.openSettings(true);
        if (!g.saves.attempt('auto', true)) return false;
        const w = JSON.parse(localStorage.getItem('neon-coast-save-2')).world;
        return w.cash === 12345 && !w.vehicle && w.pos.x === 704 && w.pos.z === 78 &&
            w.pos.y === d.ground(704, 78) && g.player.pos.x === 766;
    }"""))
    page.reload(timeout=180000)
    page.wait_for_function("""window.__neon?.debug && !__neon.started &&
        !document.querySelector('#go').disabled && document.querySelector('#go').offsetParent""",
                           timeout=180000)
    js("""() => {
        document.getElementById('go').click();
        __neon.touch.openSettings(true);
    }""")
    page.wait_for_function('__neon.saves.stats.restored')
    check('Continue stands on Palisade ground', js(standing))
    check('Continue restores the fresh snapshot', js('__neon.money'), 12345)
    check('before the first sample, use the nearest road node', js("""() => {
        const g = __neon, d = g.debug;
        d.foot(765, d.ground(765, 78) - 5, 78);
        g.saves.unstuck();
        const {x, y, z} = g.player.pos;
        return x === 766 && z === 78 && y === d.ground(x, z);
    }"""))


# Rotated fixture footprints and regional exclusions
DRESSING = """() => {
    const g=__neon, data=g.debug.palisadePlacement?.();
    if(!data?.props.length || !data.exclusions.length) return ['missing footprints or exclusions'];
    const failures=[];
    for(const p of data.props) {
        const c=Math.cos(p.yaw), s=Math.sin(p.yaw);
        const {x0,x1,z0,z1}=p.bounds;
        const corners=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]].map(([x,z])=>[p.x+c*x+s*z,p.z-s*x+c*z]);
        const heights=corners.map(([x,z])=>g.L.surf.at(x,z,99));
        if(!(x1>x0 && z1>z0) || corners.some(([x,z])=>g.debug.seaFn(x,z).depth>0)
            || p.y-Math.min(...heights)>.3 || (!p.allowSlope && Math.max(...heights)-p.y>.9))
            failures.push([p.kind,p.x,p.z,p.y,heights]);
        for(const r of data.exclusions) {
            const box=[[r.x0,r.z0],[r.x0,r.z1],[r.x1,r.z1],[r.x1,r.z0]];
            const apart=[[1,0],[0,1],[c,-s],[s,c]].some(([u,v])=>{
                const project=([x,z])=>x*u+z*v, a=corners.map(project), b=box.map(project);
                return Math.min(...a)>=Math.max(...b) || Math.min(...b)>=Math.max(...a);
            });
            if(!apart) failures.push([p.kind,p.x,p.z,r.name]);
        }
    }
    return failures;
}"""


def dressing_exclusions(page, check):
    js = page.evaluate
    check('rotated dressing footprints and region exclusions', js(DRESSING), [])


if __name__ == '__main__':
    run_cases(
        ('terrain', terrain_case),
        ('recovery', lambda _: run(unstuck)),
        ('dressing-exclusions', lambda _: run(dressing_exclusions)),
        default_options='terrain',
    )
