"""Drive the street crowd against the live layout with a fixed simulation clock."""
from smoke import run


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


if __name__ == '__main__':
    run(routines)
