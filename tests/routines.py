"""Protect pedestrian routines, scheduled street service, driver arms, and sparse fleet IDs."""

from common import boot, run_cases, sync_playwright
from smoke import run


# Pedestrian routines and life at street level
FIXTURE = """() => {
    const g = __neon, { peds, camera, env, player, grid, districts } = g;
    const r = peds.routines, snap = () => r.snapshot();
    const results = [], notes = [];
    const check = (name, ok, detail = null) => results.push([name, !!ok, detail]);
    const get = kind => snap().groups.find(group => group.kind === kind);
    const allAt = (group, count, index = 1) =>
        group?.members.length === count && group.members.every(m => m.arrived && m.index === index);
    const blocks = [], limits = { actors: 0, sites: 0, assignments: 0, overTarget: false };
    const dt = 0.125;
    let frame = 0, time = 0;
    g.paused = true;
    // Prevent the ambient turnover from depending on the browser's random seed.
    let seed = 41;
    Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

    function advance(seconds, until = () => false) {
        g.paused = false;
        try {
            for (let i = 0; i < Math.ceil(seconds / dt); i++) {
                grid.clear();
                for (const box of blocks) grid.add(box);
                peds.update(dt, time += dt, frame++, []);
                const s = snap();
                limits.actors = Math.max(limits.actors, s.borrowed);
                limits.sites = Math.max(limits.sites, new Set(s.groups.map(group => group.site)).size);
                limits.assignments = Math.max(limits.assignments, s.assignments);
                limits.overTarget ||= s.borrowed > peds.target;
                if (until()) return true;
            }
            return false;
        } finally {
            g.paused = true;
        }
    }

    function aim(x, z, away) {
        player.pos.set(x, 0, z);
        camera.position.set(x, 2.5, z);
        camera.lookAt(x, 1.5, z + away * 20);
        camera.updateMatrixWorld();
        districts.update(camera);
    }

    function start(hour, x, z, away = 1, day = 10) {
        env.weather = 'clear';
        env.indoor = false;
        env.w.rain = 0.5;
        aim(x, z, away);
        advance(0.5);
        env.day = day;
        env.tod = hour;
        env.w.rain = 0;
    }

    function drawCounts(x, z) {
        const old = g.quality.level, result = {};
        const position = camera.position.clone(), rotation = camera.quaternion.clone();
        camera.position.set(x, 2.5, z + 13);
        camera.lookAt(x, 1, z);
        camera.updateMatrixWorld();
        for (const tier of ['low', 'high']) {
            g.debug.gfx(tier);
            const { calls, tris } = g.debug.lum();
            result[tier] = [calls, tris];
        }
        g.debug.gfx(old);
        camera.position.copy(position);
        camera.quaternion.copy(rotation);
        camera.updateMatrixWorld();
        return result;
    }

    const initial = snap().completed;
    start(6.25, 40, 108);
    const before = drawCounts(40, 68);
    check('dawn warms up a pair', advance(12, () => get('dawn')?.members.every(m => m.gesture === 'stretch')), snap());
    const after = drawCounts(40, 68);
    notes.push({ drawCounts: { before, after } });
    check('fixed view stays within both geometry budgets', ['low', 'high'].every(tier =>
        after[tier].every((n, i) => before[tier][i] > 0 && n <= before[tier][i] * 1.1)), { before, after });
    check('dawn reaches the pier turn', advance(24, () => get('dawn')?.members.every(m => m.z >= 76)), snap());
    check('dawn returns to the start', advance(25, () => snap().completed.dawn > initial.dawn), snap());

    start(13.99, -1040, 115);
    check('two workers reach Tradewind', advance(24, () => allAt(get('shift'), 2, 2)), snap());
    env.tod = 14;
    check('handover points down the quay', advance(3, () => get('shift')?.departing &&
        get('shift').members.every(m => m.gesture === 'point')), snap());
    check('outgoing shift departs before the next crew settles', advance(42, () =>
        snap().completed.shift > initial.shift && get('shift')?.shift === 1 && allAt(get('shift'), 2, 2)), snap());
    env.tod = 21.99;
    advance(0.5);
    check('clock jump resolves the current crew', advance(26, () => allAt(get('shift'), 2, 2)), snap());
    env.tod = 22;
    const closing = snap().completed.shift;
    check('22:00 shift leaves', advance(25, () => snap().completed.shift > closing && !get('shift')), snap());

    const shelter = g.L.busStops.find(([x, z]) => Math.abs(x + 75) <= 8 && z === -77.9);
    start(11, shelter?.[0] ?? -75, -109, -1);
    const formed = advance(22, () => allAt(get('queue'), 3));
    check('three people queue beside the actual shelter', formed && get('queue').site === 'sunburst', snap());
    advance(4);
    check('queue waits for a completed service', get('queue')?.members.map(m => m.mark).join() === '0,1,2', snap());
    const served = r.serve('sunburst');
    check('one signal accepts one customer', served && !r.serve('sunburst'));
    check('remaining customers advance exactly one mark', advance(14, () => allAt(get('queue'), 2)) &&
        get('queue').members.map(m => m.mark).join() === '0,1', snap());
    const second = r.serve('sunburst') && advance(14, () => allAt(get('queue'), 1));
    check('completed queue releases all its marks', second && r.serve('sunburst') &&
        advance(14, () => snap().completed.queue > initial.queue && !get('queue')), snap());

    start(12, g.L.places.club.x, 79);
    check('neighbours begin a conversation', advance(24, () => get('chat')?.members[0].gesture === 'wave'), snap());
    check('the other neighbour answers', advance(4, () => get('chat')?.members[1].gesture === 'wave'), snap());
    check('conversation parts after six seconds', advance(20, () => snap().completed.chat > initial.chat), snap());

    start(23.99, -62, 86);
    check('night pair starts at Prism or the Flamingo', advance(12, () => get('night')?.members.length === 2), snap());
    const ids = get('night')?.members.map(m => m.i).join();
    env.day = 11; env.tod = 0.01;
    advance(0.5);
    check('midnight preserves the starting day and the same pair', !!ids && get('night')?.day === 10 &&
        get('night').members.map(m => m.i).join() === ids, snap());
    check('night pair crosses between venues and departs', advance(35, () => snap().completed.night > initial.night), snap());

    start(6.5, 40, 108);
    advance(28, () => !!get('dawn'));
    const pair = get('dawn')?.members ?? [];
    if (pair.length) peds.scare(pair[0].x, pair[0].z, 0.5);
    check('one scare frees both partners immediately', pair.length === 2 && snap().borrowed === 0 &&
        pair.every(m => !peds.peds[m.i].routine && peds.peds[m.i].flee > 0 &&
            peds.peds[m.i].x === m.x && peds.peds[m.i].z === m.z), snap());

    start(11, shelter?.[0] ?? -75, -109, -1);
    const held = advance(23, () => allAt(get('queue'), 3));
    env.w.rain = 0.31;
    advance(dt);
    check('rain frees the whole queue', held && !get('queue') && snap().borrowed === 0 && !r.serve('sunburst'), snap());
    env.w.rain = 0.2;
    advance(4);
    check('rain hysteresis holds the route closed', snap().wet && snap().borrowed === 0, snap());
    env.w.rain = 0.14;
    check('dry weather reopens the same route', advance(22, () => allAt(get('queue'), 3)), snap());
    const distant = get('queue')?.members ?? [];
    aim(260, -109, 1);
    advance(dt);
    check('distance releases unseen slots and queue marks', distant.length === 3 && !get('queue') &&
        distant.every(m => peds.peds[m.i].off && !peds.peds[m.i].routine), snap());

    start(6.5, 40, 108);
    advance(14, () => !!get('dawn'));
    const runner = get('dawn')?.members[0];
    if (runner) blocks.push({ x: runner.x + 1, z: runner.z, y: 0, yaw: 0, kind: 'car',
        vx: 0, vz: 0, spec: { len: 3, w: 2 } });
    check('blocked route gives up after five seconds', !!runner && advance(12, () => !get('dawn')), snap());
    blocks.length = 0;

    start(21, -62, 86);
    districts.byName.town.group.visible = false;
    advance(6);
    check('hidden district cannot lend slots', snap().borrowed === 0, snap());
    districts.update(camera);
    const resumed = advance(7, () => !!get('night'));
    const during = snap();
    g.arrivalHold = true;
    advance(1);
    g.arrivalHold = false;
    check('arrival hold freezes reservations and actors', resumed &&
        JSON.stringify(snap().groups) === JSON.stringify(during.groups), snap());
    check('borrow and assignment limits', limits.actors > 0 && limits.actors <= 12 && limits.sites <= 2 &&
        limits.assignments <= 3 && !limits.overTarget, limits);
    notes.push(limits);
    return { results, notes };
}"""


def routines(page, check):
    report = page.evaluate(FIXTURE)
    for label, passed, detail in report['results']:
        check(label if passed or detail is None else f'{label}: {detail}', passed)
    for note in report['notes']:
        print(note, flush=True)


# Live driver arms, reordered IDs, and controlled fleets
# Exercise the camera and player transitions on a real closed car before the controlled fleet.
LIVE = """async () => {
    const g = __neon, d = g.debug, arms = g.scene.getObjectByName('driver-arms');
    const car = d.car(d.asType('sedan', -10, 75, 0));
    const idx = car.idx;
    async function check(label, show) {
        // The camera updates firstPerson after the crowds step, so let that state propagate.
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        let near = 0;
        for (let i = 0; i < arms.count; i++) {
            const a = arms.instanceMatrix.array, j = i * 16;
            if (Math.hypot(a[j+12] - car.x, a[j+14] - car.z) < 1.5) near++;
        }
        if (car.idx !== idx || near !== (show ? 4 : 0)) throw Error(label + ': ' + near);
    }
    d.drive(car);
    await check('driving', true);
    g.cam.cycleView(); g.cam.cycleView();
    await check('cockpit', false);
    g.cam.cycleView();
    await check('third person', true);
    d.leave();
    await check('parked', false);
}"""

CHECK = """() => {
    const g = __neon, arms = g.scene.getObjectByName('driver-arms');
    const capacity = arms.instanceMatrix.count / 4;
    const triangles = (arms.geometry.index || arms.geometry.attributes.position).count / 3;
    const colors = arms.instanceColor, matrix = arms.instanceMatrix.array;
    const fleet = Array.from({length:capacity}, (_, idx) => ({
        idx, kind:'car', type:'sedan', ai:true, hasDriver:true,
        x:idx * 5, y:0, z:0, yaw:0, tx:0, tz:0
    }));
    let frame = 0;
    function check(label, cars, ids) {
        const before = cars.map(c => c.idx);
        g.peds.update(.001, 1, ++frame, cars);
        if (cars.some((c, i) => c.idx !== before[i])) throw Error('renumbered car');
        if (arms.count !== 4 * ids.length) throw Error(label + ': ' + arms.count + ' arms');
        ids.forEach((id, slot) => {
            for (let k = 0; k < 4; k++) {
                const i = slot * 4 + k;
                if (!(Math.abs(matrix[16*i + 12] - id*5) < 2))
                    throw Error(label + ': misplaced segment ' + i);
                for (let j = 0; j < 3; j++) {
                    if (colors.array[3*i+j] !== palette[12*id + 3*(k%2) + j])
                        throw Error(label + ': incorrect sleeve or skin');
                }
            }
        });
    }
    // The dense order gives the original per-car palette before any driver moves.
    g.peds.update(.001, 1, ++frame, fleet);
    const palette = colors.array.slice(), version = colors.version;
    if (!palette.some(v => v > 0)) throw Error('missing colours');
    check('full', fleet, fleet.map(c => c.idx));
    if (colors.version !== version) throw Error('redundant colour upload');
    const last = capacity - 1, a = fleet[2], b = fleet[last], c = fleet[7];
    c.kind = 'bike';
    check('reorder', [b,a,c], [last,2,7]);
    if (colors.version === version) throw Error('missing colour upload');
    b.off = true;
    a.ai = false;
    a.jacking = true;
    check('transition', [b,a,c], [2,7]);
    a.jacking = false;
    a.hasDriver = false;
    a.driven = true;
    check('enter', [b,a,c], [2,7]);
    g.vehicles.firstPerson = true;
    check('first person', [b,a,c], [7]);
    g.vehicles.firstPerson = false;
    a.type = 'coupe';
    check('convertible', [b,a,c], [7]);
    a.type = 'taxi';
    check('change model', [b,a,c], [2,7]);
    g.debug.time(4);
    a.driven = false;
    c.hasDriver = false;
    check('leave at night', [b,a,c], []);
    b.off = false;
    check('reuse after empty', [b,a,c], [last]);
    return {capacity, segments:arms.count, triangles:arms.count*triangles,
            avoided:(capacity*4-arms.count)*triangles};
}"""


def drivers_case(_argv):
    with sync_playwright() as p:
        browser, page, errors = boot(p, 480, 270)
        try:
            page.evaluate(LIVE)
            print(page.evaluate(CHECK))
            page.evaluate('() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
            assert not errors, errors
            print('PASS driver count, placement, IDs, colours, visibility and page errors')
        finally:
            browser.close()


# Scheduled service stops and interruptions
SERVICE_FIXTURE = """() => {
    const g = __neon, { traffic, vehicles, grid, env } = g;
    const services = traffic.services;
    const results = [];
    function check(label, pass, info) { results.push([label, !!pass, info]); }
    const road = vehicles.cars.find(c => c.traffic && c.kind === 'car');
    const patrol = traffic.police[0];
    const focus = { x: 0, z: 0 };
    const dt = 1 / 30;
    let t = 0, active, obstacle, wave;
    g.focus = () => focus;
    for (const name of ['town', 'key']) {
        const district = g.districts.byName[name];
        if (!district.group.parent) g.scene.add(district.group);
        district.on = true;
        district.group.visible = true;
    }
    for (const c of vehicles.cars) {
        c.off = false;
        c.ai = null;
        c.driven = true;
        c.traffic = false;
    }
    const row = id => services.snapshot().find(p => p.id === id);
    function advance(seconds, until = () => false) {
        for (let i = 0; i < Math.ceil(seconds / dt); i++) {
            grid.clear();
            if (active) grid.add(active);
            if (obstacle) grid.add(obstacle);
            traffic.update(dt, t += dt);
            if (until()) return true;
        }
        return false;
    }
    const bodega = g.L.backRow.find(b => b.type === 'bodega');
    const prism = g.L.places.club.b;
    const fixture = [
        ['delivery', 'delivery', 8, 'sunburst', bodega.cx, -68, -1, 6],
        ['bus', 'bus', 6 + 50/60, 'sunburst', g.L.busStops.find(([x, z]) => z === -77.9 && Math.abs(x + 75) <= 8)[0], -68, -1, 5],
        ['taxi', 'taxi', 21, 'prism', prism.cx, 53, 1, 4],
        ['patrol', 'sedan', 12, 'starboard', -830, 53, 1, 3],
    ];

    function start(spec) {
        if (active) {
            traffic.release(active);
            active.driven = true;
            active.traffic = false;
        }
        if (wave) { Object.assign(wave.ped, wave.original); wave = null; }
        active = null;
        obstacle = null;
        env.tod = 3;
        env.day++;
        g.wanted = 0;
        advance(2);
        const [id, type, hour, site, x, z, dir] = spec;
        const c = active = id === 'patrol' ? patrol : road;
        c.traffic = id !== 'patrol';
        g.debug.repair(c);
        vehicles.setType(c, type);
        Object.assign(focus, { x, z });
        traffic.railNear(c, x - dir * 14, z + dir * 2.3, dir * Math.PI / 2);
        env.tod = hour;
        advance(2, () => row(id).car === c.idx);
        const bay = row(id).bays.find(b => b.site === site);
        if (!bay) return null;
        laneAt(g.R.edges[bay.edge], bay.start - 9);
        if (id === 'taxi') {
            const ped = g.peds.peds.find(p => !p.routine && g.peds.canBoard(p));
            if (!ped) return bay;
            const original = { x: ped.x, z: ped.z, off: ped.off, routine: ped.routine };
            const member = { group: { plan: { kind: 'night' } }, gesture: 'wave', hold: 2 };
            Object.assign(ped, {
                x: bay.x + 0.1, z: bay.z + c.spec.w / 2 + 2.6, routine: member,
            });
            wave = { ped, original, member };
        }
        return bay;
    }
    function laneAt(edge, s) {
        // Move the fixture along the real lane graph without running an
        // unrelated recycle or overwriting the service's ownership record.
        Object.assign(active.ai, { edge, inConn: false, next: null, s, speed: 0, bay: null,
            pts: [[edge.x0, edge.z0], [edge.x1, edge.z1]], len: edge.len, cum: [0, edge.len] });
        Object.assign(active, { x: edge.x0 + s * edge.dx, z: edge.z0 + s * edge.dz,
            yaw: Math.atan2(edge.dx, edge.dz), vx: 0, vz: 0 });
    }
    function hold(id, bay) {
        return !!bay && advance(20, () => row(id).held && active.ai.bay?.remaining < 6 &&
            active.ai.speed < 0.05 && Math.hypot(active.x - bay.x, active.z - bay.z) < 0.05);
    }

    for (const spec of fixture) {
        const [id, , , site, , , , dwell] = spec;
        let bay = start(spec);
        check(id + ' dispatches to a checked bay', !!bay && row(id).car === active.idx && row(id).site === site, row(id));
        const prev = row(id).completed;
        const stopped = hold(id, bay);
        const startTime = t;
        const completed = stopped && advance(dwell + 1, () => row(id).completed > prev);
        check(id + ' stops and clears after its timed dwell', completed && t - startTime >= dwell - 0.15 &&
            !row(id).held, row(id));
        if (id === 'taxi') check('taxi accepts one waiting wave', row(id).pickups === 1 && wave?.member.hold === 0, row(id));

        bay = start(spec);
        if (bay) obstacle = { x: bay.x, z: bay.z, y: 0, yaw: active.yaw, len: 4.7, spec: { w: 2.15 } };
        const skipped = row(id).skipped;
        check(id + ' skips the blocked bay', !!bay && advance(15, () => row(id).skipped > skipped) &&
            !row(id).held && row(id).rider === null, row(id));

        bay = start(spec);
        const chased = hold(id, bay);
        const rear = row(id).interruptions.chase || 0;
        g.wanted = 2;
        advance(dt);
        check(id + ' releases a held stop on chase', chased && row(id).car === null &&
            !row(id).held && row(id).rider === null && row(id).interruptions.chase === rear + 1, row(id));
        if (id === 'taxi') check('chase returns the rider timer', wave?.member.hold === 2, row(id));

        bay = start(spec);
        const taken = hold(id, bay);
        const jack = taken && g.rules.startJack(active);
        advance(dt);
        const cleared = !row(id).held && row(id).car === null && row(id).rider === null;
        if (wave) { Object.assign(wave.ped, wave.original); wave = null; }
        if (jack) g.rules.update(1.4);
        check(id + ' releases immediately on player takeover', jack && cleared && !active.ai &&
            active.driven && g.vehicle === active, row(id));
        g.vehicle = null;
        g.busy = null;
        g.mode = 'foot';

        bay = start(spec);
        const bridge = g.lantern.debug.state().find(b => b.id === 'driftwood');
        if (!bay || !bridge) {
            check(id + ' waits for the lift bridge and then continues', false, row(id));
            continue;
        }
        const approach = g.lantern.debug.point(bridge.stops[0] - 16);
        const heading = Math.atan2(approach.ux, approach.uz);
        const probe = { kind: 'car' };
        // railNear needs only the geometry and gives us the actual lane s.
        traffic.railNear(probe, approach.x, approach.z, heading);
        laneAt(probe.ai.edge, probe.ai.s);
        g.lantern.debug.ask(bridge.id, 14);
        const lift = g.lantern.debug.tick(6).find(b => b.id === bridge.id);
        const count = row(id).interruptions.bridge || 0;
        const waited = advance(10, () => row(id).interruptions.bridge > count && active.ai.speed < 0.05);
        const x = active.x, z = active.z;
        advance(2);
        const stays = Math.hypot(active.x - x, active.z - z) < 0.1 && !row(id).held && row(id).rider === null;
        g.lantern.debug.tick(45);
        check(id + ' waits for the lift bridge and then continues', lift.state !== 'closed' && waited && stays &&
            advance(12, () => Math.hypot(active.x - x, active.z - z) > 8), [lift, row(id)]);
    }
    return results;
}"""


def services(page, check):
    for label, ok, info in page.evaluate(SERVICE_FIXTURE):
        check(label if ok else f'{label} ({info})', ok)


if __name__ == '__main__':
    run_cases(
        ('crowds', lambda _: run(routines)),
        ('drivers', drivers_case),
        ('services', lambda _: run(services)),
    )
