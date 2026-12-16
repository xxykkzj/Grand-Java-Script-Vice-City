"""The Lantern Causeway (T-036): the road-polyline primitive and the second link to Sawgrass Key.
Drives the whole causeway both ways and walks it, routes Palisade <-> Sawgrass over it (nav and GPS), takes a boat
through the open Driftwood Bascule and under the Lantern Arch, checks a boat is stopped by the deck elsewhere, that
traffic and a driven car stop at the open bascule, the placement checks and the page errors.
    python3 tests/lanterntest.py        (after npm run build)"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import boot, sync_playwright

res = []
def ok(n, c, e=''):
    res.append((n, bool(c))); print(('PASS ' if c else 'FAIL ') + n, e if isinstance(e, str) else json.dumps(e)[:500], flush=True)

# The deterministic autopilot of tests/palisadetest.py (real vehicles.update at 1/30 s), plus: how far the car ever
# was from the deck's centreline while it was over the water, and whether it ever stood off dry footing.
DRIVE = """([type, start, yaw0, waypoints]) => {
    const g = __neon, d = g.debug, lk = g.lantern.debug;
    d.leave();
    const idx = d.asType(type, start[0], start[1], yaw0), v = g.vehicles.cars[idx];
    v.y = v.gy = g.L.surf.at(start[0], start[1], 99);
    d.drive(v);
    const ctl = { move: 0, strafe: 0, sprint: false, jump: false, throttle: 0, steer: 0, hand: false, up: false, down: false }, dt = 1 / 30;
    let yMax = v.y, airFrames = 0, sunk = false, wetFrames = 0, latMax = 0;
    const reached = [];
    for (const [wx, wz, tag] of waypoints) {
        let t = 0, okp = false, best = 1e9, still = 0;
        while (t < 45) {
            const dx = wx - v.x, dz = wz - v.z, dist = Math.hypot(dx, dz);
            if (dist < 5) { okp = true; break; }
            let da = (Math.atan2(dx, dz) - v.yaw) % (Math.PI * 2);
            if (da > Math.PI) da -= Math.PI * 2;
            if (da < -Math.PI) da += Math.PI * 2;
            const sp = Math.hypot(v.vx, v.vz), sharp = Math.abs(da) > 0.45;
            ctl.steer = Math.max(-1, Math.min(1, da * 2.2));
            const want = sharp ? 7.5 : dist < 14 ? 9.5 : 16;
            ctl.throttle = sp < want ? 0.9 : sp > want + 2.5 ? -0.4 : 0.1;
            g.vehicles.update(dt, ctl, g.cam, g.player);
            g.sinking.update(dt);
            if (v.air) airFrames++;
            if (v.sink) sunk = true;
            if (!lk.onLand(v.x, v.z)) wetFrames++;
            const h = lk.hit(v.x, v.z);
            if (h && lk.wet(h.s)) latMax = Math.max(latMax, Math.abs(h.lat));
            yMax = Math.max(yMax, v.y);
            if (dist < best - 0.05) { best = dist; still = 0; } else if ((still += dt) > 4) break;
            t += dt;
        }
        reached.push({ tag, ok: okp, at: [+v.x.toFixed(1), +v.y.toFixed(2), +v.z.toFixed(1)], t: +t.toFixed(1) });
        if (!okp || sunk) break;
    }
    return { ok: reached.every(r => r.ok) && !sunk, sunk, airFrames, wetFrames, latMax: +latMax.toFixed(2), yMax: +yMax.toFixed(2), last: reached[reached.length - 1], n: reached.length };
}"""

# waypoints along the centreline every `step` m (the autopilot heads for each in turn)
ALONG = """(step) => { const C = __neon.lantern.debug, n = Math.floor(C.len() / step), out = [];
    for (let i = 0; i <= n; i++) { const p = C.point(Math.min(C.len() - 2, 2 + i * step)); out.push([+p.x.toFixed(1), +p.z.toFixed(1), 's' + Math.round(i * step)]); }
    return out; }"""

# does a polyline pass within 30 m of a point
NEAR_LINE = """const passes = (line, x0, z0) => line.some(([x, z], i) => { if (!i) return Math.hypot(x - x0, z - z0) < 30;
    const [ax, az] = line[i - 1], dx = x - ax, dz = z - az, l2 = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((x0 - ax) * dx + (z0 - az) * dz) / l2));
    return Math.hypot(ax + dx * k - x0, az + dz * k - z0) < 30; });"""

# a boat at (x, z) heading yaw (x null: where she is) for sec seconds at a throttle, the bridges ticking with her
BOAT = """([x, z, yaw, sec, thr]) => { const g = __neon, B = g.boats.debug;
    if (x !== null) { B.put(x, z, yaw); try { g.debug.repair(g.vehicle); } catch (e) {} }
    const ctl = { throttle: thr, steer: 0, up: false, move: 0, strafe: 0, jump: false, sprint: false }, states = new Set();
    for (let i = 0; i < sec * 30; i++) { g.boats.update(1 / 30, ctl); g.lantern.update(1 / 30); for (const s of g.lantern.debug.state()) states.add(s.id + ':' + s.state); }
    const v = g.vehicle || { x: NaN, z: NaN }; return { gone: !g.vehicle, x: +v.x.toFixed(1), z: +v.z.toFixed(1), states: [...states], br: g.lantern.debug.state() }; }"""

with sync_playwright() as p:
    b, pg, errs = boot(p); J = pg.evaluate; D = '__neon.debug'
    J(f"{D}.time(12)")

    # ---- the placement checks
    for k, expr in [('footprints', 'footprints().bad'), ('propsOnRoad', 'propsOnRoad()'), ('doorCheck', 'doorCheck()'), ('beachCheck', 'beachCheck()'), ('parkedCheck', 'parkedCheck().bad')]:
        r = J(f"{D}.{expr}"); ok('checks: ' + k, r == [], r)

    # ---- the data: the deck, the arch, the islet, the water round it, the names
    spans = {s['id']: s for s in J("__neon.lantern.debug.spans()")}
    a = spans['arch']
    crown = J(f"__neon.L.surf.at({a['x']}, {a['z']}, 99)")
    ok('the arch crown is 7.4 m up, the flat deck at 0', abs(crown - 7.4) < 0.05 and J("__neon.L.surf.at(-200, 437, 99)") == 0, crown)
    sea = J(f"[{D}.seaFn({a['x']}, {a['z']}), {D}.seaFn(-200, 437), {D}.seaFn(-200, 460), {D}.seaFn(482, 324)]")
    ok('sea under the arch, none under the deck or on Lantern Key', sea[0]['depth'] > 2 and sea[1]['depth'] == 0 and sea[2]['depth'] > 2 and sea[3]['depth'] == 0, sea)
    zones = J("""(() => { const d = __neon.debug, z = (x, q) => (d.foot(x, 0, q), d.zone()); return [z(-200, 437), z(482, 324), z(40, 440), z(-765, 310)]; })()""")
    ok('zone names', zones == ['LANTERN CAUSEWAY', 'LANTERN KEY', 'DRIFTWOOD BASCULE', 'SAWGRASS KEY · EAST GATE'], zones)

    # ---- drive it both ways
    way = J(ALONG, 50)
    wp = [[505, 125, 'south-cove']] + way + [[-878, 330, 'park-road']]
    r = J(DRIVE, ['sedan', [505, 80], 0.0, wp])
    ok('sedan drives Palisade -> Lantern Key -> arch -> bascules -> East Gate -> park road', r['ok'] and r['yMax'] > 7 and r['wetFrames'] == 0 and r['latMax'] < 6, r)
    back = [[x, z, t] for x, z, t in reversed(way)] + [[505, 100, 'south-cove-road']]
    r = J(DRIVE, ['sedan', [-880, 340], math.pi, [[-878, 312, 'park-road']] + back])
    ok('sedan drives back Sawgrass -> Palisade', r['ok'] and r['yMax'] > 7 and r['wetFrames'] == 0 and r['latMax'] < 6, r)
    r = J(DRIVE, ['bus', [505, 80], 0.0, wp[:12]])
    ok('a bus takes Lantern Key and the arch', r['ok'] and r['yMax'] > 7 and not r['sunk'], r)
    side = J("""(() => { const g = __neon, d = g.debug; d.leave(); const v = g.vehicles.cars[d.asType('sedan', -200, 437, 0)]; d.drive(v);
        const ctl = { throttle: 1, steer: 0, hand: false };
        for (let i = 0; i < 150; i++) { g.vehicles.update(1 / 30, ctl, g.cam, g.player); g.sinking.update(1 / 30); }
        return { x: +v.x.toFixed(1), z: +v.z.toFixed(1), sink: !!v.sink }; })()""")
    ok('a car driven at the parapet stays on the deck', not side['sink'] and side['z'] < 445, side)

    # ---- walk it (the real walking rules, 1/30 s steps): South Cove to the park road, round Lantern Key, at the parapet
    J(f"{D}.leave()")
    w = J("""(pts) => { const d = __neon.debug; d.foot(505, 0, 130); return d.walkOut(pts, { maxT: 60, sprint: true }); }""", [[505, 136, 'cove']] + way + [[-878, 312, 'park-road']])
    ok('walk the whole causeway dry, over the arch', all(o['ok'] for o in w['out']) and w['wetFrames'] == 0 and w['yMax'] > 7 and w['yMin'] > -0.1,
       {k: w[k] for k in ('yMin', 'yMax', 'wetFrames', 'frames')} | {'bad': [o for o in w['out'] if not o['ok']][:2]})
    w = J("""() => { const d = __neon.debug; d.foot(476, 0, 300); return d.walkOut([[470, 334, 'west'], [480, 342, 'lookout'], [492, 318, 'diner-front']], { maxT: 20 }); }""")
    ok('walk round Lantern Key to the lookout and the diner', all(o['ok'] for o in w['out']) and w['wetFrames'] == 0, w['out'])
    w = J("""() => { const d = __neon.debug; d.foot(-200, 0, 437); return d.walkOut([[-200, 452, 'over-the-side']], { maxT: 6, blind: true }); }""")
    ok('the parapet stops a walker', w['wetFrames'] == 0 and w['out'][0]['at'][2] < 443.5 and w['yMin'] > -0.1, w['out'])

    # ---- nav and GPS: Palisade <-> Sawgrass by the causeway
    nav = J("() => { const t = __neon.gps.test; " + NEAR_LINE + """
        const a = t('drive', 585, 40, -852, 372), b = t('drive', -852, 372, 585, 40), w = t('walk', 505, 120, -878, 330), bt = t('boat', 40, 480, 40, 300);
        return { a: [a.ok, a.len, a.road, passes(a.line, 40, 440), passes(a.line, -650, 360)], b: [b.ok, b.len, b.road, passes(b.line, 40, 440)],
                 w: [w.ok, w.len, passes(w.line, 40, 440), w.tail], boat: [bt.ok, bt.wet, passes(bt.line, 40, 440)] }; }""")
    ok('nav: drive Drive-In -> Ranger Outpost over the causeway', nav['a'][0] and nav['a'][3] and nav['a'][4] and nav['a'][2] >= 0.95 and nav['a'][1] < 2150, nav)
    ok('nav: drive back, walk it, a boat through the bascule', nav['b'][0] and nav['b'][3] and nav['w'][0] and nav['w'][2] and not nav['w'][3] and nav['boat'][0] and nav['boat'][2] and nav['boat'][1] >= 0.85, nav)
    gps = J("() => { const g = __neon, d = g.debug; " + NEAR_LINE + """ d.leave(); const v = g.vehicles.cars[d.asType('sedan', 505, 100, 0)]; d.drive(v);
        g.gps.set(-852, 372); const r = g.gps.route; const crosses = !!r && passes(r.pts, 40, 440);
        const mini = !!g.gps.mini; g.gps.clear(); return { ok: !!r && r.ok, crosses, mode: r && r.mode, mini }; }""")
    ok('GPS in a car on South Cove Road routes to Sawgrass over the causeway', gps['ok'] and gps['crosses'] and gps['mode'] == 'drive' and gps['mini'], gps)

    # ---- boats: through the open bascule, under the arch, stopped by the deck elsewhere, a horn
    J(f"{D}.leave()")
    rent = J("__neon.boats.debug.rent(0)")
    ok('rent a jet ski for the boat checks', bool(rent) and rent.get('driving'), rent and rent.get('on'))
    r0 = J(BOAT, [40, 468, math.pi, 12, 0.0])
    r1 = J(BOAT, [None, 0, 0, 8, 0.5])
    ok('a boat waiting at the Driftwood Bascule: it lifts, the boat passes', r1['z'] < 425 and 'driftwood:open' in r0['states'] + r1['states'], [r0['br'][0], r1['z'], r1['gone']])
    r2 = J(BOAT, [40, 380, 0, 40, 0.0])
    ok('with no boat near it comes down again', r2['br'][0]['state'] == 'closed' and r2['br'][0]['lift'] == 0, r2['br'])
    r3 = J(BOAT, [-200, 470, math.pi, 8, 0.45])
    ok('a boat is stopped by the deck away from the openings', r3['z'] > 443.5 and not r3['gone'], r3)
    nx, nz = a['uz'], -a['ux']          # across the arch
    r4 = J(BOAT, [a['x'] + nx * 35, a['z'] + nz * 35, math.atan2(-nx, -nz), 10, 0.8])
    cross = (r4['x'] - a['x']) * nx + (r4['z'] - a['z']) * nz
    ok('a boat passes under the Lantern Arch', cross < -10, [r4['x'], r4['z'], round(cross, 1)])
    horn = J("""() => { const g = __neon; g.boats.onHorn({ x: -650, z: 330 }); g.lantern.debug.tick(12); return g.lantern.debug.state()[1]; }""")
    ok('a horn near the Lagoon Bascule lifts it', horn['state'] in ('open', 'opening') and horn['lift'] > 0.5, horn)
    J("__neon.lantern.debug.tick(30)")

    # ---- the cars stop at the open bridge
    J(f"{D}.leave()")
    tr = J("""() => { const g = __neon, br = g.lantern.debug, bz = br.state()[0];
        const c = g.vehicles.cars.find(k => k.traffic && k.ai && !k.off) || g.vehicles.cars.find(k => k.traffic);
        const p = br.point(bz.s - 120); g.debug.foot(p.x, 0, p.z - 30);
        g.traffic.railNear(c, p.x - p.uz * 2.2, p.z + p.ux * 2.2, Math.atan2(p.ux, p.uz)); c.evtCar = true;   // (so the fleet does not park it mid-check)
        br.ask('driftwood', 15);
        let sAt = 0;
        for (let i = 0; i < 30 * 14; i++) { g.traffic.update(1 / 30, 100 + i / 30); g.lantern.update(1 / 30); const h = br.hit(c.x, c.z); if (h) sAt = h.s; }
        const held = { s: +sAt.toFixed(1), state: br.state()[0].state, speed: +(c.ai ? c.ai.speed : -1).toFixed(2), gate: bz.gates[0] };
        br.tick(40);
        for (let i = 0; i < 30 * 20; i++) { g.traffic.update(1 / 30, 200 + i / 30); g.lantern.update(1 / 30); const h = br.hit(c.x, c.z); if (h) sAt = h.s; }
        c.evtCar = false; return { held, after: { s: +sAt.toFixed(1), state: br.state()[0].state } }; }""")
    ok('traffic waits at the stop line while the bascule is up', tr['held']['state'] in ('open', 'opening') and tr['held']['s'] < tr['held']['gate'] - 2 and 0 <= tr['held']['speed'] < 0.3, tr)
    ok('and drives on across once it is down', tr['after']['s'] > tr['held']['gate'] + 30, tr)
    pc = J("""() => { const g = __neon, d = g.debug, br = g.lantern.debug, bz = br.state()[0]; const p = br.point(bz.s - 60);
        const v = g.vehicles.cars[d.asType('sedan', p.x, p.z, Math.atan2(p.ux, p.uz))]; d.drive(v); br.ask('driftwood', 20);
        // let the traffic already on the leaves drive off before they lift (br.tick alone froze them there, A8 handoff)
        for (let i = 0; i < 30 * 12; i++) { g.traffic.update(1 / 30, 300 + i / 30); g.lantern.update(1 / 30); }
        const ctl = { throttle: 1, steer: 0, hand: false }; let sMax = 0;
        for (let i = 0; i < 30 * 8; i++) { g.vehicles.update(1 / 30, ctl, g.cam, g.player); g.sinking.update(1 / 30); const h = br.hit(v.x, v.z); if (h) sMax = Math.max(sMax, h.s); }
        const r = { sMax: +sMax.toFixed(1), gate: bz.gates[0], state: br.state()[0].state, sink: !!v.sink }; br.tick(40); return r; }""")
    ok('a driven car is held at the barrier while the bascule is up', pc['state'] == 'open' and pc['sMax'] < pc['gate'] + 0.5 and not pc['sink'], pc)

    ok('checks still clean after the run', J(f"{D}.footprints().bad") == [] and J(f"{D}.propsOnRoad()") == [])
    ok('no page errors', errs == [], errs[:2])
    b.close()
print('%d/%d passed' % (sum(1 for _, c in res if c), len(res)))
sys.exit(0 if all(c for _, c in res) else 1)
