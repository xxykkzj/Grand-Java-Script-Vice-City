"""Two days on the life clock, then isolated holds on the real bed and bascule."""
from smoke import run


REPLAY = """() => {
    const g = __neon, {boats, life, env, lantern, debug} = g;
    const dt = 1 / 20, ctl = {throttle: 0, steer: 0, up: false};
    const fleet = boats.ai.filter(b => b.type === 'ferry' || b.type === 'fisher');
    const fisher = fleet.find(b => b.type === 'fisher');
    const ferry = fleet.find(b => b.type === 'ferry');
    const results = [], check = (name, ok) => results.push([name, !!ok]);
    const atHome = b => Math.hypot(b.x - b.home.x, b.z - b.home.z) < 1e-5 &&
        b.speed === 0 && b.wp === 1 && Math.cos(b.yaw - b.home.yaw) > 0.99999;
    const spans = () => lantern.debug.state();
    const horns = () => lantern.stats.horns || 0;
    const tick = (day, hour) => {
        env.day = day;
        env.tod = hour;
        life.tick(dt);
        boats.update(dt, ctl);
        lantern.update(dt);
        life.endFrame();
    };
    debug.leave();
    g.swim.sleep(g.cam);
    g.paused = false;
    env.target = null;
    g.camera.position.set(0, 0, 5000);
    const start = g.player.pos.clone();
    const calls = horns();
    const data = {};
    for (const b of fleet) {
        data[b.type] = {starts: [], returns: [], legs: b.route.map(() => 0),
            depth: Infinity, safe: true, still: true, speed: 0, ready: true};
    }
    // Inspect the keel and both edges at <= 2 m intervals. Also bound the
    // travel of any corner between samples, including the turn at the berth.
    function measure(b, row, prev) {
        const {x, z, yaw, wp, phase} = prev, {L, B, speed} = b.spec;
        const dist = Math.hypot(b.x - x, b.z - z);
        const turn = Math.abs(Math.sin((yaw - b.yaw) / 2)) * Math.hypot(L, B);
        row.safe &&= dist <= speed * dt + 1e-7 && dist + turn <= 0.45;
        row.speed = Math.max(row.speed, b.speed);
        if (wp !== b.wp) row.legs[wp]++;
        if (phase !== 'sailing' && b.service.phase === 'sailing') {
            row.starts.push([env.day, Math.floor(env.tod)]);
            row.ready &&= Math.hypot(x - b.home.x, z - b.home.z) < 1e-5;
        }
        if (phase === 'sailing' && b.service.phase === 'berth') {
            row.returns.push([env.day, +env.tod.toFixed(3)]);
            row.ready &&= atHome(b);
        }
        if (b.service.phase !== 'sailing') row.still &&= atHome(b);
        if (!dist && !turn && isFinite(row.depth)) return;
        const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
        const nl = Math.ceil(L / 4), nw = Math.ceil(B / 4);
        for (let i = -nl; i <= nl; ++i) for (let j = -nw; j <= nw; ++j) {
            const u = i * L / (2 * nl), v = j * B / (2 * nw);
            row.depth = Math.min(row.depth, debug.seaFn(b.x + fx*u + fz*v, b.z + fz*u - fx*v).depth);
        }
    }
    let held = true, retried = false;
    for (let i = 0; i < 48 * 1200; ++i) {
        const day = 10 + Math.floor(i / 28800), hour = (i % 28800) / 1200;
        if (i === 6000) {
            const {x, z, yaw} = fisher.home;
            g.player.pos.set(x + 14 * Math.sin(yaw), -0.6, z + 14 * Math.cos(yaw));
        }
        if (i === 6080) g.player.pos.copy(start);
        const before = fleet.map(b => ({x:b.x, z:b.z, yaw:b.yaw, wp:b.wp, phase:b.service.phase}));
        tick(day, hour);
        fleet.forEach((b, k) => measure(b, data[b.type], before[k]));
        if (i >= 6000 && i < 6080) held &&= fisher.service.phase === 'waiting' && atHome(fisher);
        if (i === 6100) retried = fisher.speed > 0;
    }
    check('player holds departure for four seconds', held);
    check('departure retries when clear', retried);
    check('normal routes make no horn calls', horns() === calls);
    for (const b of fleet) {
        const row = data[b.type], hours = b === ferry ? [6, 12, 18] : [5, 15];
        const expected = [10, 11].flatMap(day => hours.map(h => [day, h]));
        check(b.type + ' departure slots', JSON.stringify(row.starts) === JSON.stringify(expected));
        check(b.type + ' one circuit per slot', row.legs.every(n => n === expected.length));
        check(b.type + ' back before next slot and home by midnight', row.returns.length === expected.length &&
            row.returns.every(([d,h],i) => d === expected[i][0] && h > expected[i][1] &&
                h < (hours[(i % hours.length) + 1] || 24)) && atHome(b));
        check(b.type + ' waits at home facing outbound', row.ready && row.still);
        check(b.type + ' continuous sweep and speed cap', row.safe && row.speed <= b.spec.speed + 1e-7);
        check(b.type + ' depth across hull', row.depth >= b.spec.draft + 0.2);
    }

    tick(12, 4.99);
    env.target = 13;
    tick(12, 5);
    tick(12, 6);
    env.target = null;
    tick(12, 13);
    check('no missed sailings on fast forward', fleet.every(b => atHome(b) && b.service.phase === 'berth'));
    tick(12, 15.25);
    check('late seek skips the departure', fisher.service.phase === 'berth' && atHome(fisher));

    // The native routes miss both leaves. Move the departure to a real
    // approach and let the ordinary horn and deck-clearance logic run.
    const span = lantern.debug.spans().find(b => b.id === 'driftwood');
    const state = () => spans().find(b => b.id === span.id).state;
    const point = d => [span.x + d * span.uz, span.z - d * span.ux];
    const [x, z] = point(-29), yaw = Math.atan2(span.uz, -span.ux);
    const route = fisher.route;
    fisher.route = [[x,z], point(85), point(110)];
    Object.assign(fisher, {x,z,yaw});
    const beforeHorn = horns();
    let stationary = true, opening = false, crossed = false, depth = Infinity;
    for (let i = 0; i < 650; i++) {
        const leaf = state();
        tick(13, 5 + i / 1200);
        if (leaf !== 'open' && !crossed) stationary &&= fisher.x === x && fisher.z === z && fisher.speed === 0;
        opening ||= leaf === 'opening';
        const across = (fisher.x - span.x) * span.uz - (fisher.z - span.z) * span.ux;
        if (across > 16) { crossed = leaf === 'open'; break; }
        for (const u of [-5.5, 0, 5.5]) for (const v of [-1.8, 0, 1.8])
            depth = Math.min(depth, debug.seaFn(fisher.x + span.uz*u - span.ux*v,
                fisher.z - span.ux*u - span.uz*v).depth);
    }
    check('one normal horn request', horns() === beforeHorn + 1);
    check('holds through warning and lift', stationary && opening);
    check('clears open span in deep water', crossed && depth >= fisher.spec.draft + 0.2);
    fisher.route = route;
    fisher.off = true;

    // The centre is afloat but the bow reaches the shallow north shelf.
    Object.assign(ferry, {x:-760, z:-166, yaw:0});
    tick(13, 6);
    check('shallow bow holds a deep keel', debug.seaFn(-760,-166).depth > 1.6 &&
        debug.seaFn(-760,-155).depth < 1.6 && ferry.service.phase === 'waiting' && ferry.speed === 0);
    Object.assign(ferry, ferry.home);
    for (let i = 1; i <= 20; i++) tick(13, 6 + i / 1200);
    check('safe depth releases the same slot', ferry.service.phase === 'sailing' && ferry.speed > 0);
    g.paused = true;
    return {data, results};
}"""


def lifeboats(page, check):
    replay = page.evaluate(REPLAY)
    for name, row in replay['data'].items():
        print(name, row, flush=True)
    for name, ok in replay['results']:
        check(name, ok)


if __name__ == '__main__':
    run(lifeboats)
