"""The Lantern Causeway (T-036): the road-polyline primitive and the second link to Sawgrass Key.
Drives the whole causeway both ways and walks it, routes Palisade <-> Sawgrass over it (nav and GPS), takes a boat
through the open Driftwood Bascule and under the Lantern Arch, checks a boat is stopped by the deck elsewhere, that
traffic and a driven car stop at the open bascule, driver calls, jump lights, deck lighting, the silhouette
transition, swim exits, the dolphin patrol, the placement checks and the page errors.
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
    // Let cars already between the arms clear the deck during the warning.
    // Advancing only the boats and bridge freezes a random car across the gap.
    for (let i = 0; i < sec * 30; i++) {
        g.boats.update(1 / 30, ctl);
        g.traffic.update(1 / 30, i / 30);
        g.lantern.update(1 / 30);
        for (const s of g.lantern.debug.state()) states.add(s.id + ':' + s.state);
    }
    const v = g.vehicle || { x: NaN, z: NaN }; return { gone: !g.vehicle, x: +v.x.toFixed(1), z: +v.z.toFixed(1), states: [...states], br: g.lantern.debug.state() }; }"""

SWIM = """() => {
    const g = __neon, d = g.debug, br = g.lantern.debug, sw = g.swim, p = g.player.pos;
    const dt = 1/30, step = (move = 0) => sw.update(dt, {move, strafe:0}, g.cam);
    const drop = (x,z) => { sw.sleep(g.cam); sw.drop(x,z); };
    const ladders = [...br.ladders(), ...d.tidewellLadders()], misses = [], uncovered = [], badDrops = [];
    d.leave();
    drop(40, 425);
    for (let i = 0; i < 180; i++) step();
    const drift = sw.state();
    const dry = br.point(7.5);
    drop(dry.x,dry.z);
    if (br.onLand(p.x,p.z) && p.y < 0) badDrops.push(['landfall', p.y]);
    // Ladder centres sit 0.7 m outside the parapet. Use their unrounded normals
    // to check the exact 40 m boundary on each side of the long offshore runs.
    for (const l of ladders.filter(l => l.s >= 410 && l.s <= 1210)) {
        const x = l.x+l.nx*39.3, z = l.z+l.nz*39.3;
        drop(x,z);
        step();
        if (sw.S.current || Math.hypot(p.x-x,p.z-z)>0.1) badDrops.push([l.s,sw.state()]);
    }
    // Check both sides, including the outside of bends and the approaches to land.
    for (let s = 0; s < br.len(); s += 5) {
        const q = br.point(s);
        for (const lat of [-45,-12,12,45]) {
            const x = q.x-q.uz*lat, z = q.z+q.ux*lat;
            if (d.seaFn(x,z).depth > 0.04 && !ladders.some(l => Math.hypot(l.x-x,l.z-z) <= 150))
                uncovered.push([s,lat]);
        }
    }
    for (const s of [60, br.spans()[0].s, 540, ...br.state().map(b=>b.s), 980, 1440]) {
        const q = br.point(s);
        drop(q.x,q.z);
        const at = br.hit(p.x,p.z);
        for (let i = 0; i < 45; i++) step();
        if (!at || Math.abs(at.lat) < 7 || !sw.wet || br.onLand(p.x,p.z)) badDrops.push([s,at,sw.state()]);
    }
    // Swim from the reported gap to a pier, then approach the other exits head-on.
    const pier = ladders.find(l => Math.abs(l.s-br.state()[0].gates[0]) < 9 && l.nz < 0);
    for (const l of ladders) {
        const distance = l.rail ? 19 : 7;
        if (l === pier) drop(40,425);
        else drop(l.x+l.nx*distance, l.z+l.nz*distance);
        g.cam.yaw = Math.atan2(l.x-p.x,l.z-p.z);
        let under = false;
        for (let i = 0; i < 330 && !sw.S.ladder; i++) {
            step(1);
            under ||= br.onLand(p.x,p.z) && p.y < g.L.surf.at(p.x,p.z,99)-0.1;
        }
        const start = sw.state(), touch = sw.touchButtons().some(([key]) => key === 'KeyE');
        const climbed = sw.interact() && sw.mode === 'climb';
        for (let i = 0; i < 330 && sw.mode === 'climb'; i++) {
            step();
            under ||= br.onLand(p.x,p.z) && p.y < g.L.surf.at(p.x,p.z,99)-0.1;
        }
        step();
        const h = br.hit(p.x,p.z);
        if (!touch || !climbed || under || sw.wet || !g.player.onGround || !br.onLand(p.x,p.z) ||
            Math.abs(g.L.surf.at(p.x,p.z,99)-p.y) > 0.05 ||
            (l.rail && (!h || Math.abs(h.s-l.s)>0.1 || Math.abs(h.lat) < 5 || Math.abs(h.lat) >= 6)))
            misses.push({l,start,under,end:sw.state()});
        else {
            const walk = d.walkOut([[p.x-l.nx,p.z-l.nz,'inland']], {maxT:1});
            if (walk.wetFrames || walk.maxDrop > 0.25 || !walk.out[0].ok) misses.push({l,walk});
        }
    }
    const piers = !!pier && br.state().every(b => b.gates.every(s => ladders.filter(l => Math.abs(l.s-s)<9).length === 2));
    return {drift, misses, uncovered, badDrops, piers, count:ladders.length, key:ladders.filter(l=>!l.rail).length};
}"""

DRIVER = """() => {
    const g = __neon, d = g.debug, l = g.lantern, br = l.debug, input = g.input, dt = 1 / 30;
    const touch = input.touchMode, hidden = [], runs = [];
    d.leave();
    const car = g.vehicles.cars[d.asType('sedan', 505, 100, 0)];
    car.air = false; car.sink = null; d.drive(car);
    const park = s => { const p = br.point(s); d.put(car, p.x, p.z); };
    const press = code => {
        input.vkey(code, true); l.update(dt); input.vkey(code, false); input.endFrame();
    };
    // Read the actual merged lenses and halos, independent of the bridge's logical state.
    function signals(b) {
        const lights = [];
        l.group.traverse(o => {
            if (!o.isPoints && (!o.material?.isMeshBasicMaterial || o.isInstancedMesh)) return;
            const a = o.geometry.attributes, pos = a.position, rgb = a.aColor || a.color;
            for (let i = 0; i < pos.count; i++) {
                if (pos.getY(i) < 3 || Math.hypot(pos.getX(i) - b.x, pos.getZ(i) - b.z) > 30) continue;
                if (rgb.getX(i) > 0.9 && rgb.getY(i) < 0.05 && rgb.getZ(i) < 0.1) lights.push([rgb, i]);
            }
        });
        return lights;
    }
    try {
        // Stationary background traffic would otherwise block clearOf while only the bridge clock runs.
        for (const c of g.vehicles.cars) {
            if (c === car || c.off) continue;
            const h = br.hit(c.x, c.z);
            if (h && br.state().some(b => Math.abs(h.s - b.s) < 40)) { hidden.push(c); c.off = true; }
        }
        br.tick(40);
        for (const [idx, b] of br.state().entries()) {
            const lights = signals(b);
            park(b.stops[0] - 45);
            press('KeyB');
            const outside = br.state()[idx].state;
            for (const [side, stop] of b.stops.entries()) {
                park(stop); input.touchMode = !!side;
                press('KeyB');  // touch mode has its own HORN button now (R-004 #8): Space is drift/brake only
                let open = false, other = false, closing = false, colors = lights.length === 8 * 36 + 8, phases = new Set();
                let lowering = false, held = false;
                for (let frame = 1; frame <= 600; frame++) {
                    const states = br.state(), st = states[idx], a = st.angleDeg;
                    open ||= st.state === 'open';
                    lowering ||= st.state === 'warning' && st.gate > 0 && st.gate < 1;
                    held ||= st.state === 'open' && st.gate === 1;
                    if (frame === 570) closing = st.state === 'closing' && st.lift > 0;
                    other ||= states[1 - idx].state !== 'closed';
                    // Allow for the debug angle's rounding and the shared 0.14 / 0.44 rad limits.
                    if (a < 7.9 || a > 25.3 || (a > 8.1 && a < 25.1)) {
                        const green = a > 8.1 && a < 25.1;
                        phases.add(green ? st.state : a < 7.9 ? 'low' : 'high');
                        colors &&= lights.every(([rgb, i]) => green ? rgb.getY(i) > 0.8 && rgb.getX(i) < 0.1
                                                                   : rgb.getX(i) > 0.9 && rgb.getY(i) < 0.05);
                    }
                    if (frame < 600) l.update(dt);
                }
                runs.push({ id:b.id, side, outside, open, other, closing, down:br.state()[idx].state, lowering, held,
                            colors, phases:[...phases], lights:lights.length });
                br.tick(4);
                runs.at(-1).raised = br.state()[idx].gate === 0;
            }
        }
        // A waiting boat can still open the bridge itself. The driver must add no request on that frame.
        const b = br.state()[0], before = l.stats.horns;
        park(b.stops[0]);
        g.boats.boats.push({ x:b.x, z:b.z + 20, vx:0, vz:0 });
        try { press('KeyB'); } finally { g.boats.boats.pop(); }
        const st = br.state()[0];
        const priority = l.stats.horns === before && st.request === 0 && st.lift === 0 && st.state === 'warning';
        br.tick(25);
        return { runs, priority };
    } finally {
        input.touchMode = touch;
        for (const c of hidden) c.off = false;
        d.leave();
    }
}"""

LIGHTING = """() => {
    const g = __neon, l = g.lantern, br = l.debug, pools = l.poolLamps;
    let worst = 0;
    for (let i = 0; i <= Math.ceil(br.len()); i++) {
        const p = br.point(Math.min(i, br.len()));
        for (const lat of [-6, 0, 6]) {
            const x = p.x - lat * p.uz, z = p.z + lat * p.ux;
            worst = Math.max(worst, Math.min(...pools.map(([px, pz]) => Math.hypot(x - px, z - pz))));
        }
    }
    const sil = g.districts.extra.find(e => e.d === l).sil;
    const blend = l.group.children.find(o => o.geometry === sil.geometry);
    const fade = [];
    let overlap = true;
    try {
        for (let z = 190; z >= 100; z--) {
            g.districts.update({ position:{ x:40, z } });
            const f = l.silFade.value;
            fade.push(f);
            overlap &&= l.group.visible === (f < 1) && sil.visible === (f === 1)
                && blend?.visible === (f > 0 && f < 1);
        }
    } finally { g.districts.update(g.camera); }
    return { pools:pools.length, worst, overlap, fade };
}"""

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
    horn = J("""() => {
        const g = __neon;
        g.boats.onHorn({ x: -650, z: 330 });
        for (let i = 0; i < 12 * 30; i++) {
            g.traffic.update(1 / 30, 80 + i / 30);
            g.lantern.update(1 / 30);
        }
        return g.lantern.debug.state()[1];
    }""")
    ok('a horn near the Lagoon Bascule lifts it', horn['state'] in ('open', 'opening') and horn['lift'] > 0.5, horn)
    lagoon = J(BOAT, [-662, 387, math.atan2(0.406, -0.914), 8, 0.5])
    ok('a boat crosses the open Lagoon channel', not lagoon['gone'] and lagoon['z'] < 347, lagoon)
    J("__neon.lantern.debug.tick(30)")

    # ---- the cars stop at the open bridge
    J(f"{D}.leave()")
    tr = J("""() => { const g = __neon, br = g.lantern.debug, bz = br.state()[0];
        const c = g.vehicles.cars.find(k => k.traffic && k.kind === 'car' && !k.driven && !k.sink);
        const p = br.point(bz.s - 120); g.debug.foot(p.x, 0, p.z - 30);
        g.vehicles.setType(c, 'bus');
        g.debug.repair(c);
        g.traffic.railNear(c, p.x - p.uz * 2.2, p.z + p.ux * 2.2, Math.atan2(p.ux, p.uz)); c.evtCar = true;   // (so the fleet does not park it mid-check)
        // This synchronous run skips the loop's neighbour pass. Give the lead car
        // an empty lane, or a queued car from the last live frame can stop it early.
        const tick = t => {
            g.grid.clear(); g.grid.add(c);
            g.traffic.update(1 / 30, t); g.lantern.update(1 / 30);
        };
        // railNear randomises cruise by vehicle type. Even a slow bus must reach
        // the line, stay stopped for two seconds and never roll through the gate.
        br.ask('driftwood', 26);
        const stop = bz.stops[0], gate = bz.gates[0], cruise = c.ai.cruise;
        // LC6 uses the sedan's centre as the stop station. On this straight
        // approach, compare the bus's nose with the sedan's nose at that station.
        const frontTarget = stop + g.vehicles.VTYPES.sedan.len / 2;
        let sAt = 0, frontS = 0, stopped = 0;
        for (let i = 0; i < 30 * 25; i++) {
            tick(100 + i / 30);
            const h = br.hit(c.x, c.z);
            if (!h || !c.ai || c.off) { stopped = 0; break; }
            sAt = h.s;
            frontS = sAt + c.len / 2;
            if (frontS >= gate - 2) { stopped = 0; break; }
            const up = ['open', 'opening'].includes(br.state()[0].state);
            const waiting = up && Math.abs(frontS - frontTarget) < 1 && c.ai.speed >= 0 && c.ai.speed < 0.3;
            if (!waiting && stopped) { stopped = 0; break; }
            if (waiting) stopped++;
            if (i + 1 >= 30 * 14 && stopped >= 60) break;
        }
        const held = { s: +sAt.toFixed(1), frontS, frontTarget, state: br.state()[0].state,
                       speed: +(c.ai ? c.ai.speed : -1).toFixed(2), gate, stop, cruise, stopped };
        br.tick(40);
        for (let i = 0; i < 30 * 20; i++) { tick(200 + i / 30); const h = br.hit(c.x, c.z); if (h) sAt = h.s; }
        c.evtCar = false; return { held, after: { s: +sAt.toFixed(1), state: br.state()[0].state } }; }""")
    ok('the bus waits at the stop line while the bascule is up', tr['held']['stopped'] >= 60 and tr['held']['state'] in ('open', 'opening') and tr['held']['frontS'] < tr['held']['gate'] - 2 and 0 <= tr['held']['speed'] < 0.3, tr)
    ok('and drives on across once it is down', tr['after']['state'] == 'closed' and tr['after']['s'] > tr['held']['gate'] + 30, tr)
    # ---- T-045: jump the opening drawbridge, break the barriers, slow drop & bail, steep leaf wall, walker held
    jump = J("""() => {
        const g = __neon, d = g.debug, br = g.lantern.debug, dt = 1 / 30;
        const wasPaused = g.paused; g.paused = true;
        d.leave(); g.swim.sleep(g.cam); br.tick(40);
        // keep stray AI traffic off the bascule so clearOf(b) opens cleanly
        const b0 = br.state()[0], s0 = b0.s - 13, s1 = b0.s + 13;
        for (const c of g.vehicles.cars) {
            if (c.off) continue;
            const h = br.hit(c.x, c.z);
            if (h && h.s > b0.gates[0] - 40 && h.s < b0.gates[1] + 40) c.off = true;
        }
        br.ask('driftwood', 20);
        for (let i = 0; i < 30 * 6; i++) {
            g.lantern.update(dt);
            const st = br.state()[0];
            if (st.state === 'opening' && st.lift >= 0.10) break;
        }
        const p = br.point(b0.s - 34), yaw = Math.atan2(p.ux, p.uz);
        const v = g.vehicles.cars[d.asType('sedan', p.x, p.z, yaw)];
        v.y = v.gy = 0; v.vx = p.ux * 25; v.vz = p.uz * 25; v.air = false; v.surf = null; v.sink = null;
        d.drive(v);
        const hp0 = v.hp, ctl = { throttle: 1, steer: 0, hand: false };
        let takeoff = null, airT = 0, apex = 0, sMax = 0, landed = null;
        for (let i = 0; i < 30 * 4; i++) {
            const wasAir = !!v.air, prevSp = Math.hypot(v.vx, v.vz);
            g.vehicles.update(dt, ctl, g.cam, g.player);
            g.sinking.update(dt);
            g.lantern.update(dt);
            g.stunts.update(dt);
            const h = br.hit(v.x, v.z);
            if (h) sMax = Math.max(sMax, h.s);
            if (!wasAir && v.air && !takeoff) {
                const st = br.state()[0];
                takeoff = { speed: +prevSp.toFixed(1), vy: +v.vy.toFixed(2), angleDeg: st.angleDeg, y: +v.y.toFixed(2), s: h ? +h.s.toFixed(1) : null };
            }
            if (v.air) { airT += dt; apex = Math.max(apex, v.y); }
            else if (takeoff && !landed) { landed = { s: h ? +h.s.toFixed(1) : null, y: +v.y.toFixed(2), t: +(i * dt).toFixed(2) }; }
        }
        const stAfter = br.state()[0], stLast = g.stunts.stats.last;
        const out = {
            takeoff, landed, airT: +airT.toFixed(2), apex: +apex.toFixed(2), sMax: +sMax.toFixed(1), s1: +s1.toFixed(1),
            sink: !!v.sink, hpLost: +(hp0 - v.hp).toFixed(1), broken: stAfter.broken,
            stunt: stLast, saved: g.save.stunts.includes('driftwood'),
            card: document.getElementById('airn')?.textContent || '',
        };
        br.tick(40); d.leave(); g.paused = wasPaused;
        return out;
    }""")
    ok('fast car breaks barrier and clears the opening Driftwood Bascule',
       bool(jump['takeoff']) and bool(jump['landed']) and jump['sMax'] > jump['s1'] + 2 and not jump['sink'] and jump['broken'] >= 1, jump)
    ok('DRIFTWOOD LEAP stunt fires and records in save',
       bool(jump['stunt']) and jump['stunt']['id'] == 'driftwood' and jump['stunt']['clean'] and jump['saved'] and jump['card'] == 'DRIFTWOOD LEAP', jump)

    slow = J("""() => {
        const g = __neon, d = g.debug, br = g.lantern.debug, dt = 1 / 30;
        const wasPaused = g.paused; g.paused = true;
        d.leave(); g.swim.sleep(g.cam); br.tick(40);
        const b0 = br.state()[0], s0 = b0.s - 13;
        for (const c of g.vehicles.cars) {
            if (c.off) continue;
            const h = br.hit(c.x, c.z);
            if (h && h.s > b0.gates[0] - 40 && h.s < b0.gates[1] + 40) c.off = true;
        }
        br.ask('driftwood', 25);
        for (let i = 0; i < 30 * 6; i++) {
            g.lantern.update(dt);
            const st = br.state()[0];
            if (st.state === 'opening' && st.lift >= 0.30) break;
        }
        const p = br.point(s0 - 8), yaw = Math.atan2(p.ux, p.uz);
        const v = g.vehicles.cars[d.asType('sedan', p.x, p.z, yaw)];
        v.y = v.gy = 0; v.vx = p.ux * 5.2; v.vz = p.uz * 5.2; v.air = false; v.surf = null; v.sink = null;
        d.drive(v); g.cam.yaw = yaw;
        const ctl = { throttle: 0, steer: 0, hand: false };
        const swCtl = { move: 0, strafe: 0, sprint: false, down: false, up: false };
        let bailed = false, swimFrames = 0, broken = 0;
        for (let i = 0; i < 30 * 7; i++) {
            if (g.vehicle === v && !v.sink && !v.air) {
                const sp = Math.hypot(v.vx, v.vz);
                if (sp < 5.0 || sp > 5.4) { v.vx = p.ux * 5.2; v.vz = p.uz * 5.2; }
            }
            g.vehicles.update(dt, ctl, g.cam, g.player);
            g.sinking.update(dt);
            // keep the leaves right at ~24 deg so we test the slow drop across the ramped gap
            g.lantern.update(0.0001);
            broken = Math.max(broken, br.state()[0].broken);
            if (v.sink && g.vehicle !== v) bailed = true;
            if (g.vehicle !== v) {
                g.swim.update(dt, swCtl, g.cam);
                if (g.swim.wet && g.swim.mode === 'swim') swimFrames++;
            }
        }
        const sw = g.swim.state();
        const out = { sink: !!v.sink, bailed, swimFrames, broken, angleDeg: br.state()[0].angleDeg, swim: { wet: sw.wet, mode: sw.mode, depth: sw.depth } };
        v.sink = null; br.tick(40); d.leave(); g.swim.sleep(g.cam); g.paused = wasPaused;
        return out;
    }""")
    ok('slow car breaks barrier, drops into the gap, sinks and driver bails to swim',
       slow['sink'] and slow['bailed'] and slow['swim']['wet'] and slow['swimFrames'] > 0 and slow['broken'] >= 1, slow)

    wall = J("""() => {
        const g = __neon, d = g.debug, br = g.lantern.debug, dt = 1 / 30;
        const wasPaused = g.paused; g.paused = true;
        d.leave(); g.swim.sleep(g.cam); br.tick(40);
        const b0 = br.state()[0], s0 = b0.s - 13;
        for (const c of g.vehicles.cars) {
            if (c.off) continue;
            const h = br.hit(c.x, c.z);
            if (h && h.s > b0.gates[0] - 40 && h.s < b0.gates[1] + 40) c.off = true;
        }
        br.ask('driftwood', 25);
        for (let i = 0; i < 30 * 15; i++) {
            g.lantern.update(dt);
            if (br.state()[0].state === 'open') break;
        }
        const p = br.point(b0.s - 40), yaw = Math.atan2(p.ux, p.uz);
        const v = g.vehicles.cars[d.asType('sedan', p.x, p.z, yaw)];
        v.y = v.gy = 0; v.vx = p.ux * 22; v.vz = p.uz * 22; v.air = false; v.surf = null; v.sink = null;
        d.drive(v);
        const hp0 = v.hp, ctl = { throttle: 1, steer: 0, hand: false };
        let sMax = 0, yMax = 0;
        for (let i = 0; i < 30 * 3; i++) {
            g.vehicles.update(dt, ctl, g.cam, g.player);
            g.sinking.update(dt);
            g.lantern.update(dt);
            const h = br.hit(v.x, v.z);
            if (h) sMax = Math.max(sMax, h.s);
            yMax = Math.max(yMax, v.y);
        }
        // also check a walker stays held at the barrier while the bascule is up
        d.leave();
        const pw = br.point(b0.gates[0] - 4), pf = br.point(b0.s);
        d.foot(pw.x, 0, pw.z);
        const wk = d.walkOut([[pf.x, pf.z, 'into-gap']], { maxT: 3, blind: true });
        const wh = br.hit(wk.out[0].at[0], wk.out[0].at[2]);
        const out = {
            state: br.state()[0].state, angleDeg: br.state()[0].angleDeg, broken: br.state()[0].broken,
            sMax: +sMax.toFixed(1), s0: +s0.toFixed(1), yMax: +yMax.toFixed(2), hpLost: +(hp0 - v.hp).toFixed(1), sink: !!v.sink,
            walkerS: wh ? +wh.s.toFixed(1) : null, gate: b0.gates[0], walkerWet: wk.wetFrames,
        };
        br.tick(40); g.paused = wasPaused;
        return out;
    }""")
    ok('fully raised bascule (>25 deg) is a wall crash, not a launch',
       wall['state'] == 'open' and wall['broken'] >= 1 and wall['sMax'] < wall['s0'] + 1.5 and wall['yMax'] < 1.0 and wall['hpLost'] > 5 and not wall['sink'], wall)
    ok('people on foot stay held at the barrier while the bascule is up',
       wall['walkerS'] is not None and wall['walkerS'] < wall['gate'] + 0.5 and wall['walkerWet'] == 0, wall)

    driver = J(DRIVER)
    for r in driver['runs']:
        tag = f"{r['id']} stop {r['side'] + 1}"
        ok(tag + ' arms lower, hold and rise', r['lowering'] and r['held'] and r['raised'], r)
        ok(tag + ' horn lifts just this bridge and it is down by 20 s',
           r['outside'] == 'closed' and r['open'] and not r['other'] and r['closing'] and r['down'] == 'closed', r)
        ok(tag + ' tower and gate lights green only in both jump windows',
           r['colors'] and set(r['phases']) == {'low', 'opening', 'high', 'closing'}, r)
    ok('a waiting boat keeps priority with no driver request', driver['priority'])
    swim = J(SWIM)
    drift = swim['drift']
    ok('Driftwood drop stays in sheltered water for six seconds',
       drift['wet'] and not drift['current'] and math.hypot(drift['x']-40, drift['z']-425) < 1, drift)
    ok('all sampled water within 150 m of an exit', not swim['uncovered'], swim['uncovered'][:5])
    ok('drops clear the deck, arch and closed leaves', not swim['badDrops'], swim['badDrops'])
    ok('swim to each ladder and climb onto a dry walkway or the Key',
       swim['piers'] and swim['key'] and not swim['misses'], [swim['count'], swim['misses'][:3]])
    patrol = J("""() => {
        const g = __neon, br = g.lantern.debug, pod = g.fauna.pod;
        let east = -Infinity;
        for (let i = 0; i < 2700; i++) {
            g.fauna.update(0.1);
            for (const m of pod.members) {
                if (br.hit(m.x,m.z)) return {collision:[m.x,m.z]};
                east = Math.max(east,m.x);
            }
        }
        return {east};
    }""")
    ok('park dolphins turn along the deck without crossing it', patrol.get('east', -999) > -710, patrol)
    light = J(LIGHTING)
    ok('both edges and centre of the deck are within 20 m of a pool', light['pools'] and light['worst'] <= 20,
       [light['pools'], light['worst']])
    fade = light['fade']
    ok('silhouette overlaps detail and fades smoothly over the approach',
       light['overlap'] and fade[0] == 0 and fade[-1] == 1 and all(0 <= b - a < 0.05 for a, b in zip(fade, fade[1:])), fade[::10])
    ok('checks still clean after the run', J(f"{D}.footprints().bad") == [] and J(f"{D}.propsOnRoad()") == [])
    ok('no page errors', errs == [], errs[:2])
    b.close()
print('%d/%d passed' % (sum(1 for _, c in res if c), len(res)))
sys.exit(0 if all(c for _, c in res) else 1)
