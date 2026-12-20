"""Exercise the shared schedule through real frames and a saved Continue."""
from common import wait_world
from smoke import run


STREET = """async restored => {
    const g = __neon, { debug: d, traffic, vehicles, env, peds } = g;
    const frame = () => new Promise(requestAnimationFrame);
    const results = [], check = (name, ok) => results.push([name, !!ok]);
    const [x] = g.L.busStops.find(([x, z]) => Math.abs(x + 75) <= 8 && z === -77.9);
    const unique = a => new Set(a).size === a.length;
    const ids = s => s.groups.flatMap(group => group.members.map(m => m.i));
    const oneLine = s => s.roles.queue === 3 && s.groups.filter(group =>
        group.kind === 'queue' && group.site === 'sunburst' && group.day === 7).length === 1;
    if (restored) {
        check('Continue restores the saved interval', g.saves.stats.restored &&
            env.day === 7 && env.tod === 11 && Math.abs(g.player.pos.x - x) < 20);
    } else {
        d.day(7);
        d.time(11);
        d.foot(x + 14, 0, -77.9);
    }
    env.speed = 0;
    env.setWeather('clear');
    env.w.rain = 0;
    // Keep the shelter behind the camera so all three marks can be borrowed.
    d.shot([x, 2.5, -109, x, 1.5, -129]);
    const bus = vehicles.cars.find(c => c.traffic && c.kind === 'car' && !c.roadService);
    vehicles.setType(bus, 'bus');
    traffic.railNear(bus, x + 30, -70.3, -Math.PI / 2);

    let before, ordered = true, single = true, ownership = true;
    let frames = 0, assignments = 0, checks = 0;
    const drive = traffic.update;
    traffic.update = function(dt, t) {
        const s = d.life();
        if (dt > 0) {
            ordered &&= s.ticks === before + 1 && s.clock.day === env.day &&
                Math.abs(s.clock.hour - env.tod) < 1e-8;
            frames++;
        }
        const crew = JSON.stringify(s.groups);
        drive.call(this, dt, t);
        // No second scheduler may move the queue in the later crowd pass.
        g.afterDraw = () => {
            const end = d.life();
            single &&= s.ticks === end.ticks && crew === JSON.stringify(end.groups) &&
                s.work.assignments === end.work.assignments;
            const cars = vehicles.cars.filter(c => c.roadService);
            const roster = peds.peds.filter(p => p.routine);
            ownership &&= unique(ids(end)) && unique(end.groups.map(a => a.site + '/' + a.kind)) &&
                end.borrowed === roster.length && ids(end).length === roster.length &&
                roster.every(p => ids(end).includes(p.i)) && unique(cars.map(c => c.roadService.id)) &&
                cars.length === end.active && cars.every(c => end.stops[c.roadService.id].car === c.idx);
            assignments = Math.max(assignments, end.work.assignments);
            checks = Math.max(checks, end.work.serviceChecks);
        };
    };
    async function step() {
        before = g.life.ticks;
        await frame();
        return d.life();
    }
    async function until(predicate) {
        for (let i = 0; i < 120; i++) if (predicate(await step())) return true;
        return false;
    }
    g.paused = false;
    const ready = await until(s => oneLine(s) && s.stops.bus.car !== null);
    check('one Sunburst queue and a working bus', ready);
    const live = await step();
    check('Sunday window and notices', live.clock?.window?.id === 'tasting' &&
        live.clock.tomorrow.id === 'towelDay' && live.notices.today.text && live.notices.tomorrow.text);
    check('stop counters match the fleet', live.active === 1 && live.stops.bus.site === 'sunburst' &&
        live.held === +live.stops.bus.held && live.served === live.stops.bus.completed);
    if (!restored) {
        const frozen = JSON.stringify(live);
        g.paused = true;
        await step();
        await step();
        check('pause freezes clock, crew and stops', JSON.stringify(d.life()) === frozen);
        g.paused = false;
        const guard = g.progressive.guard;
        g.arrivalHold = 'town';
        g.progressive.guard = () => true;
        await step();
        g.progressive.guard = guard;
        g.arrivalHold = null;
        check('arrival hold freezes the same sample', JSON.stringify(d.life()) === frozen);
        const resume = await step();
        check('resume keeps the same crew', resume.ticks === live.ticks + 1 &&
            ids(resume).join() === ids(live).join() && resume.stops.bus.car === live.stops.bus.car);
        check('save while crew is active', d.saveNow() && g.saves.world.day === 7 && g.saves.world.tod === 11);
    } else {
        d.time(15);
        const jump = await step();
        check('same-shift jump drops the old trip', jump.jumps === live.jumps + 1 &&
            jump.stops.bus.car === null && jump.clock.window === null && jump.served === live.served);
        env.target = 3;
        const skipping = await step();
        check('fast-forward suspends new work', skipping.skipping && !skipping.active &&
            !skipping.work.assignments && !skipping.work.serviceChecks);
        const quiet = await until(s => !s.skipping && !s.borrowed && !s.active);
        const dawn = d.life();
        check('midnight resolves once without replay', quiet && dawn.jumps === jump.jumps + 1 &&
            dawn.clock.day === 8 && Math.abs(dawn.clock.hour - 3) < 1e-8 && dawn.served === live.served &&
            JSON.stringify(dawn.completed) === JSON.stringify(live.completed));
    }
    g.paused = true;
    traffic.update = drive;
    check('one new clock sample before each traffic pass', frames > 0 && ordered);
    check('crowd pass never advances the crew twice', single);
    check('unique slots and service owners throughout', ownership);
    check('work within per-frame limits', checks === 4 && assignments === 3);
    return { results, frames, assignments, checks };
}"""


def lifeclock(page, check):
    for restored in (False, True):
        if restored:
            page.reload()
            page.wait_for_function("""window.__neon?.debug && !document.querySelector('#go').disabled &&
                document.querySelector('#go').offsetParent""", timeout=180000)
            check('title has no inherited crew or tick', page.evaluate("""() => {
                const s = __neon.debug.life();
                return [s.ticks, s.clock, s.borrowed, s.active];
            }"""), [0, None, 0, 0])
            page.evaluate("""() => {
                __neon.paused = true;
                document.querySelector('#go').click();
                __neon.env.speed = 0;
            }""")
            wait_world(page)
        sample = page.evaluate(STREET, restored)
        for label, passed in sample.pop('results'):
            check(('reload ' if restored else '') + label, passed)
        print(sample, flush=True)


if __name__ == '__main__':
    run(lifeclock)
