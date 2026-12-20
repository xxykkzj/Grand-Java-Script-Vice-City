"""Evening traffic, actual keeper's log events, the in-game book and local persistence."""
from smoke import run


def return_timetable(page, check):
    for day, (label, speed, skip) in enumerate((
        ('normal clock after a delayed lift', 1, False),
        ('15x clock', 15, False),
        ('night time skip', 15, True),
    ), start=8):
        trip = page.evaluate("""([day, speed, skip]) => {
            const g = __neon, d = g.debug, env = g.env, br = g.lantern.debug, dt = 1 / 30;
            const boat = g.boats.boats.find(b => b.type === 'marigold');
            const span = br.state()[0], axis = br.point(span.s);
            const north = () => (boat.z - axis.z) * axis.ux - (boat.x - axis.x) * axis.uz;
            const ctl = { throttle: 0, steer: 0 };
            g.camera.position.set(span.x, 8, span.z);
            d.leave(); g.swim.sleep(g.cam); d.day(day); d.time(17);
            for (const car of g.vehicles.cars) {
                const h = !car.off && br.hit(car.x, car.z);
                if (h && Math.abs(h.s - span.s) < 80) car.off = true;
            }
            for (const other of g.boats.boats) if (other !== boat && other.role === 'ai') other.off = true;
            d.foot(span.x, 0, span.z);
            g.boats.update(dt, ctl);
            br.tick(30);
            let deckOccupied = speed === 1;
            const moveOffDeck = () => { d.foot(span.x, 0, span.z - 60); deckOccupied = false; };
            if (!deckOccupied) moveOffDeck();
            d.time(18); env.speed = speed;
            let maxStep = 0, atReturn = null, skipStarted = false, northmost = 0;
            const passages = [];
            for (let i = 0; i < 10000; i++) {
                const { x, z, off } = boat, before = north(), state = br.state()[0].state;
                if (deckOccupied && env.tod >= 21 + 47 / 60) moveOffDeck();
                if (skip && !skipStarted && !off && before > 1) {
                    d.key('KeyN');
                    skipStarted = env.target === 22.5;
                }
                if (env.tod >= 22 && atReturn === null) atReturn = before;
                g.boats.update(dt, ctl);
                if (!off) {
                    maxStep = Math.max(maxStep, Math.hypot(boat.x - x, boat.z - z));
                    const after = north();
                    northmost = Math.max(northmost, after);
                    if (before <= 0 && after > 0) passages.push(['crossing', state]);
                    if (before >= 0 && after < 0) passages.push(['return', state]);
                }
                g.lantern.update(dt);
                // Finish observing the crossing before the next day's timetable takes over.
                if (env.tod >= 22.5) {
                    if (boat.off) break;
                    env.speed = 1;
                }
                env.update(dt);
            }
            const log = d.keeperLog().filter(e => e.day === day && ['crossing', 'return'].includes(e.type));
            return { maxStep, atReturn, skipStarted, northmost, departed: boat.off && env.tod >= 22.5,
                passages, log: log.reverse().map(e => [e.type, e.count]) };
        }""", [day, speed, skip])
        check(f'{label}: return starts during the inbound approach',
              trip['atReturn'] is not None and 0 < trip['atReturn'] < 60 and trip['skipStarted'] == skip)
        check(f"{label}: displacement stays within 10 m/s (max {trip['maxStep']:.3f} m)",
              trip['maxStep'] <= 10 / 30 + 1e-6)
        check(f'{label}: both passages use the open span and are logged once',
              [trip['passages'], trip['log'], trip['departed']],
              [[['crossing', 'open'], ['return', 'open']], [['crossing', 1], ['return', 1]], True])
        check(f'{label}: the stern clears the span before turning', trip['northmost'] >= 32.9)


def crossing(page, check):
    js = page.evaluate
    trip = js("""() => {
        const g = __neon, d = g.debug, br = g.lantern.debug, dt = 1 / 30;
        d.leave(); g.swim.sleep(g.cam); d.day(7); d.time(18);
        const boat = g.boats.boats.find(b => b.type === 'marigold');
        const span = br.state()[0];
        const car = g.vehicles.cars.find(c => c.traffic && c.ai && !c.off) || g.vehicles.cars.find(c => c.traffic);
        for (const c of g.vehicles.cars) {
            const h = !c.off && br.hit(c.x, c.z);
            if (h && Math.abs(h.s - span.s) < 80) c.off = true;
        }
        d.foot(span.x, 0, span.z);
        const step = (i, drive = true) => {
            if (drive) g.traffic.update(dt, 100 + i * dt);
            g.boats.update(dt, g.ctl || { throttle: 0, steer: 0 });
            g.lantern.update(dt);
            g.env.tod += dt / 60;
        };
        for (let i = 0; i < 14 * 30; i++) step(i, false);
        const blocked = br.state()[0].state === 'closed' && boat.z > span.z;
        const p = br.point(span.s - 85);
        d.foot(p.x, 0, p.z - 30);
        g.traffic.railNear(car, p.x - p.uz * 2.2, p.z + p.ux * 2.2, Math.atan2(p.ux, p.uz));
        car.evtCar = true;
        const states = new Set(), horn = g.audio.horn, bell = g.audio.beatHit;
        let held = null, horns = 0, bells = 0, crossedOpen = false;
        g.audio.horn = () => { horns++; };
        g.audio.beatHit = () => { bells++; };
        try {
            for (let i = 0; i < 52 * 30; i++) {
                const before = boat.z;
                step(i);
                const state = br.state()[0].state, h = br.hit(car.x, car.z);
                states.add(state);
                if (before >= span.z && boat.z < span.z) crossedOpen = state === 'open';
                if (h && state === 'open' && car.ai?.speed < 0.35 && Math.abs(h.s - span.stops[0]) < 1.5) held = h.s;
            }
        } finally { g.audio.horn = horn; g.audio.beatHit = bell; car.evtCar = false; }
        const at = br.hit(car.x, car.z);
        const end = { x: boat.x, z: boat.z, speed: boat.speed, off: boat.off };
        const first = d.keeperLog().filter(e => e.day === 7);
        const resumed = (at?.s ?? 0) > span.gates[1] && br.state()[0].state === 'closed';
        d.foot(0, 0, -50);
        g.camera.position.set(0, 5, -50);
        d.time(22);
        for (let i = 0; i < 54 * 30; i++) step(i);
        const returned = d.keeperLog().some(e => e.day === 7 && e.type === 'return');
        return { blocked, states: [...states], held, resumed, crossedOpen, horns, bells, end,
            departed: boat.off, returned,
            lift: first.find(e => e.type === 'bridge' && e.cause === 'marigold'),
            entry: first.find(e => e.type === 'crossing') };
    }""")
    check('occupied deck delays the ketch', trip['blocked'])
    check('Driftwood opens for the ketch and closes again', set(trip['states']) == {'warning', 'opening', 'open', 'closing', 'closed'} and trip['crossedOpen'])
    check('traffic stops at the line and drives through after the lift', trip['held'] is not None and trip['resumed'])
    check('one double horn cue and one bell', [trip['horns'], trip['bells']], [2, 1])
    check('ketch anchors off the pier', not trip['end']['off'] and 270 < trip['end']['z'] < 310 and trip['end']['speed'] == 0)
    # The deliberate occupied-deck delay and clearing traffic can extend the 18:30 service window.
    lift, entry = trip['lift'], trip['entry']
    if lift and entry and 1080 <= lift['minute'] <= entry['minute'] < 1125:
        check('evening lift and passage have a time and day', True)
    else:
        check('evening lift and passage have a time and day', [lift, entry], 'a lift followed by a passage before 18:45')
    check('return passage happens out of sight after 22:00', trip['returned'] and trip['departed'])

    events = js("""() => {
        const g = __neon, d = g.debug, dt = 1 / 30;
        const tick = () => g.lantern.update(dt);
        d.time(16); g.env.setWeather('clear'); tick(); g.env.setWeather('rain'); tick();
        const car = g.vehicles.cars[d.asType('sedan', 40, 380, 0)];
        d.drive(car); tick(); g.sinking.update(dt); tick();
        g.swim.update(dt, { move: 0, strafe: 0 }, g.cam); tick();
        d.leave(); g.swim.sleep(g.cam);
        g.env.setWeather('clear'); Object.assign(g.env.w, { cloud: 0.12, rain: 0, fog: 0 });
        d.rainbow(17.75); g.env.speed = 0;
        for (let i = 0; i < 30; i++) g.env.update(dt);
        tick();
        d.fireworks(); tick(); g.fireworks.stop();
        const br = g.lantern.debug, lagoon = br.state()[1];
        for (const c of g.vehicles.cars) {
            const h = !c.off && br.hit(c.x, c.z);
            if (h && Math.abs(h.s - lagoon.s) < 25) c.off = true;
        }
        for (let i = 0; i < 2; i++) { g.boats.onHorn(lagoon); br.tick(28); }
        const log = d.keeperLog();
        log[0].text = 'edited copy';
        return { isolated: d.keeperLog()[0].text !== 'edited copy',
            types: log.filter(e => e.day === 7).map(e => [e.type, e.subject]),
            lifts: log.filter(e => e.day === 7 && e.type === 'bridge' && e.subject === 'LAGOON BASCULE').map(e => [e.cause, e.count]),
            latest: [log[0].subject, log[0].count] };
    }""")
    event_types = (['weather', 'rain'], ['swimmer', ''], ['rainbow', ''], ['fireworks', ''])
    check('rain, a real car bailout, rainbow and fireworks are recorded', [e for e in event_types if e not in events['types']], [])
    check('repeated boat calls in the same watch collapse into one entry', events['lifts'], [['boat', 2]])
    check('debug returns newest first and copies the data', events['isolated'] and events['latest'] == ['LAGOON BASCULE', 2])

    js("""() => {
        const g = __neon, d = g.debug;
        d.foot(462 + 1.75 * Math.cos(-1.18) + 1.30 * Math.sin(-1.18), 0,
            342 - 1.75 * Math.sin(-1.18) + 1.30 * Math.cos(-1.18));
    }""")
    check('touch exposes the log interaction', js('__neon.boats.touchButtons()'), [['KeyE', 'READ LOG']])
    page.keyboard.press('KeyE')
    check('E opens the book with the latest entry first', js("""() => {
        const page = document.querySelector('#keeper-log'), row = page?.querySelector('li');
        if (!page?.open) return false;
        return document.documentElement.lang === 'zh-CN' ? row.textContent.includes('泻湖') && row.textContent.includes('2 次')
            : row.textContent.includes(__neon.debug.keeperLog()[0].text);
    }"""))
    page.keyboard.press('Escape')
    check('Escape closes the book', js("!document.querySelector('#keeper-log').open && !__neon.paused"))
    js("__neon.input.vkey('KeyE', true); __neon.input.vkey('KeyE', false)")
    check('virtual E and the Close button work on the book', page.locator('#keeper-log').is_visible())
    page.locator('#keeper-log button').click()
    return_timetable(page, check)
    before = js('__neon.debug.keeperLog()')
    page.reload()
    page.wait_for_function('window.__neon?.debug', timeout=180000)
    check('the same log is available after reload', js('__neon.debug.keeperLog()'), before)


if __name__ == '__main__':
    run(crossing)
