"""Protect living-city tick order, persistence, weekly notices, offers, and boat schedules."""
import subprocess

from common import ROOT, run_cases, wait_world
from smoke import run


# Street simulation order, jumps, and Continue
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


# City week, Tidewell offers and the Thursday crowd
BUNDLE = """const result = await (await import('esbuild')).build({
    stdin: { contents: `
        export { cityWeek, tidewellOfferOpen } from './src/game/cityWeek.js';
        export { resolveLifeSites, pathSite } from './src/world/lifeSites.js';
    `, resolveDir: process.cwd() },
    bundle: true, write: false, format: 'iife', globalName: 'weekFixture',
});
process.stdout.write(result.outputFiles[0].text);"""


def lifeweek(page, check):
    # The site resolver stays internal. Bundle its public module exports for the
    # fixture so the placement assertions can use the live registered layout.
    bundle = subprocess.run(['node', '--input-type=module', '-e', BUNDLE], cwd=ROOT,
                            capture_output=True, text=True, encoding='utf-8', check=True)
    page.add_script_tag(content=bundle.stdout)
    rows = page.evaluate("""() => {
        const g = __neon, results = [];
        const check = (label, ok) => results.push([label, !!ok]);
        const { cityWeek, tidewellOfferOpen, resolveLifeSites, pathSite } = weekFixture;
        const week = [
            ['towelDay', 6, 8, 'sortSocks'],
            ['crateGuesses', 14, 16, 'warehouseDoor'],
            ['cardSwap', 17, 19, 'lobby'],
            ['firstLight', 5, 7, 'coveredCounter'],
            ['danceStep', 20, 23, 'coveredPairs'],
            ['bigCatch', 18, 20, 'baitDoor'],
            ['tasting', 10, 12, 'canopy'],
        ];
        for (const [i, [id, start, end, cue]] of week.entries()) {
            const day = i + 1;
            const at = (tod, rain = 0, weather = 'clear') => cityWeek({ day, tod, w: { rain }, weather }, true);
            const open = at(start);
            check(id + ' opens and closes on schedule', !at(start - 1/60).window &&
                open.window?.id === id && !at(end).window && open.tomorrow.id === week[day % 7][0]);
            check(id + ' switches to cover in rain', open.windowCue === null &&
                at(start, 0.31, 'rain').windowCue === cue);
            const storm = at(start, 1, 'storm');
            check(id + ' storm rule', i === 0 || i === 2 ? storm.windowCue === cue : storm.window === null);
        }

        const sites = resolveLifeSites(g.L);
        const keys = [['twYard', 'twYard'], ['exchange', 'twMarket'], ['twCourt', 'twCourt'], ['twWindow', 'twWindow']];
        for (const [site, key] of keys) {
            const counter = g.places.byKey(key), { door, regionId, bootName } = sites[site];
            check(key + ' reuses its existing counter', regionId === 'T' && bootName === 'tidewell' &&
                door.x === counter.x && door.z === counter.z && Math.cos(door.yaw) === counter.nz);
        }
        check('four distinct counter positions', new Set(keys.map(([id]) => {
            const { x, z } = sites[id].door;
            return x + '/' + z;
        })).size === keys.length);
        const exchange = sites.exchange;
        check('exchange has separate auction and covered locations', exchange.anchor[1] < exchange.door.z &&
            exchange.coveredCounter.x === exchange.door.x && exchange.coveredCounter.z < exchange.door.z);
        const owner = g.districts.byName.tidewell;
        const group = { parent: owner.group.parent ?? {}, visible: true };
        const entry = { region: owner.region, on: true, group, work: {} };
        const districts = { byName: { tidewell: entry } };
        check('exchange path waits for district detail', pathSite(sites, districts, 'exchange') === null);
        entry.work = null;
        check('exchange path reuses the resolved record', pathSite(sites, districts, 'exchange') === exchange);
        group.visible = false;
        check('exchange path closes when district is hidden', pathSite(sites, districts, 'exchange') === null);

        const slots = Array.from({ length: 24 }, (_, tod) => cityWeek({ day: 4, tod }, true).tidewell.ferry);
        check('ferry has exactly the three LC8 departure hours', slots.filter(h => h !== null).join() === '6,12,18' &&
            slots[6] === 6 && slots[12] === 12 && slots[18] === 18);
        g.save.story = 11;
        g.save.side.push('brass_bell', 'bay_dash');
        for (const [id, giver, start, end] of [
            ['tw_reels', 'bait', 6, 18], ['tw_wake', 'twMarket', 5, 18], ['tw_coat', 'twYard', 6, 18],
        ]) {
            const job = { id, giver };
            check(id + ' is suppressed outside its shift', !tidewellOfferOpen({ tod: start - 1/60 }, job) &&
                tidewellOfferOpen({ tod: start }, job) && !tidewellOfferOpen({ tod: end }, job));
            check(id + ' runs in rain and is suppressed in a storm',
                tidewellOfferOpen({ tod: 9, weather: 'rain' }, job) && !tidewellOfferOpen({ tod: 9, weather: 'storm' }, job));
            const door = g.places.byKey(giver);
            g.places.putOutside(door.x, door.z);
            g.env.tod = start;
            g.env.setWeather('clear');
            const title = g.story.J.sideOpen().find(m => m.id === id)?.title;
            const liveOffer = () => {
                const offered = g.story.J.sideOpen().some(m => m.id === id);
                const counter = !!g.story.onEnter(giver);
                g.bigmap.open_();
                const map = g.bigmap.open && g.bigmap.pois.some(p => p.shape === 'star' &&
                    p.name.endsWith(title) && p.x === door.x + 3 && p.z === door.z - 3);
                g.bigmap.close();
                const gps = g.gps.objective();
                return [offered, counter, map, gps?.x === door.x && gps?.z === door.z];
            };
            const matches = expected => title && liveOffer().every(value => value === expected);
            check(id + ' opens at the counter, on the map and in GPS', matches(true));
            g.env.tod = end;
            check(id + ' closes at the counter, on the map and in GPS', matches(false));
            g.env.tod = start;
            g.env.setWeather('rain');
            check(id + ' is offered on all three surfaces in rain', matches(true));
            g.env.setWeather('storm');
            check(id + ' is withdrawn from all three surfaces in a storm', matches(false));
            g.save.side.push(id);
        }
        const overnight = cityWeek({ day: 4, tod: 24, weather: 'storm' }, true);
        check('First Light desk stays open overnight', overnight.day === 5 && overnight.tidewell.twCourt);
        check('burger window has a breakfast opening and evening close',
            cityWeek({ day: 4, tod: 6 }, true).tidewell.twWindow &&
            !cityWeek({ day: 4, tod: 22 }, true).tidewell.twWindow);

        g.paused = false;
        g.env.day = 4;
        g.env.tod = 6.1;
        g.env.setWeather('rain');
        g.env.w.rain = 0.6;
        g.life.tick(1 / 60);
        g.life.endFrame();
        const live = g.debug.life();
        check('live Thursday clock uses the covered exchange window',
            live.clock?.window?.site === 'exchange' && live.clock.windowCue === 'coveredCounter' &&
            live.notices.today.text.includes('COVERED COUNTER'));

        const routines = g.peds.routines;
        g.places.putOutside(-470, 411);
        // Look away so the real crowd pool can borrow actors and start offscreen.
        g.debug.shot([-470, 3, 411, -470, 3, 450]);
        g.districts.update(g.camera);
        const sample = () => {
            for (let i = 0; i < 40; i++) routines.tick(0.25);
            return routines.snapshot().groups.filter(group => group.site === 'exchange');
        };
        const atGathering = (groups, x, z) => groups.length === 1 && groups[0].members.length === 2 &&
            groups[0].members.every(m => m.arrived && Math.hypot(m.x - x, m.z - z) < 2);
        g.env.setWeather('clear');
        g.env.w.rain = 0;
        check('Thursday bidders gather at the auction steps in clear weather', atGathering(sample(), ...exchange.anchor));
        g.env.setWeather('rain');
        g.env.w.rain = 0.6;
        check('rain moves both bidders to the covered exchange counter',
            atGathering(sample(), exchange.coveredCounter.x, exchange.coveredCounter.z));
        g.env.setWeather('storm');
        check('a storm disperses the exchange gathering', sample().length === 0);
        g.env.setWeather('clear');
        g.env.w.rain = 0;
        g.env.tod = 7;
        check('the Thursday gathering ends at seven', sample().length === 0);
        g.env.day = 5;
        g.env.tod = 6.1;
        check('the exchange gathering only runs on Thursday', sample().length === 0);
        g.debug.shot(null);
        return results;
    }""")
    for label, passed in rows:
        check(label, passed)


# Scheduled trips and holds across two days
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
    run_cases(
        ('clock', lambda _: run(lifeclock)),
        ('week', lambda _: run(lifeweek)),
        ('boats', lambda _: run(lifeboats)),
    )
