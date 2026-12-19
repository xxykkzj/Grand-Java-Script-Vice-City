"""T-025a. Cross the real gate planes and use Villa Sol through the normal shops."""
from smoke import run


# Sample just before and just after each gate in one JS turn. No browser frame can
# advance the clock between samples, even on a slow software renderer.
TRIAL = """id => {
    const g = __neon, d = g.debug, a = g.palisade;
    const {gates, mode} = a.courses.find(c => c.id === id);
    const timer = document.getElementById('palisadeTimer');
    d.leave();
    if (mode === 'car') d.drive(d.car(d.asType('sedan', 455, 53, Math.PI / 2)));
    function sample(i, offset, dt) {
        const {x, y, z, yaw} = gates[i];
        const px = x + offset * Math.sin(yaw), pz = z + offset * Math.cos(yaw);
        if (g.vehicle) Object.assign(g.vehicle, {x: px, y, gy: y, z: pz, yaw});
        else d.foot(px, y, pz);
        a.update(dt);
    }
    function cross(i, dt) {
        sample(i, -1, dt);
        sample(i, 1, dt);
    }
    a.reset();
    sample(0, 1, 0.1);
    sample(0, -1, 0.1);
    const reverse = !a.trial;
    cross(0, 0.1);
    const started = a.trial?.course.id === id && a.trial.next === 1 && !timer.hidden;
    sample(0, 2, 0.5);
    const timed = a.trial?.time === 0.5 && timer.textContent.includes('0.50');
    // Leaving the course before the next checkpoint must never award a finish.
    cross(gates.length - 1, 0.1);
    const skipped = g.save.palisade.best[id] === undefined;
    a.reset();
    const times = [];
    let ordered = true;
    for (const dt of [0.5, 1, 0.25]) {
        cross(0, dt);
        for (let i = 1; i < gates.length; i++) {
            if (a.trial?.next !== i) ordered = false;
            cross(i, dt);
        }
        const slot = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        times.push(slot?.palisade.best[id]);
    }
    const legs = gates.length - 1;
    d.leave();
    return [reverse, started, timed, skipped, ordered, !a.trial && timer.hidden,
            times[0] === legs, times[1] === legs, times[2] === legs / 2];
}"""


def palisade(page, check):
    js = page.evaluate
    page.wait_for_function('!__neon.busy && !__neon.saves.unsafe()')
    current_version = js('JSON.parse(__neon.saves.exportFile()).save.v')
    for trial in ('hillclimb', 'skate'):
        result = js(TRIAL, trial)
        check(trial + ' direction, start, timer, no shortcut', result[:4], [True] * 4)
        check(trial + ' ordered gates and finish', result[4:6], [True, True])
        check(trial + ' saved best, slower retry, faster retry', result[6:], [True] * 3)

    check('Villa Sol listed at both offices, discounted once, keys issued', js("""() => {
        const g = __neon, d = g.debug, before = g.money;
        d.inside('realty');
        d.useKind('listings');
        const list = g.homes.menu('listings_realty');
        const i = list.items().findIndex(o => o.home.id === 'villasol');
        const h = list.items()[i].home, price = g.homes.priceOf(h);
        const other = g.homes.menu('listings_estates').items().some(o => o.home === h);
        g.story.J.grant('villasol15');
        d.choose(i);
        d.choose(1);
        d.choose(1);
        g.places.closeShop();
        d.exitRoom();
        return [other, price, before - g.money, g.save.homes, g.homes.stats.bought];
    }"""), [True, 28000, 23800, ['villasol'], 1])

    check('private bay stores a car on the terrace', js("""() => {
        const g = __neon, d = g.debug;
        const b = g.homes.HOMES.find(h => h.id === 'villasol').bay;
        const car = d.car(d.asType('sedan', b.x, b.z, b.yaw));
        car.y = car.gy = b.y;
        d.drive(car);
        g.homes.update(1/30);
        d.leave();
        d.foot(b.x + 2.5, b.y, b.z);
        g.homes.update(1/30);
        return [g.save.garage.villasol?.type, car.homeCar, car.y];
    }"""), ['sedan', 'villasol', 14])

    js("""() => {
        const g = __neon, door = g.places.byKey('villasol');
        g.debug.foot(door.x, door.y, door.z);
    }""")
    page.wait_for_function("__neon.inside?.key === 'villasol' && !__neon.busy", timeout=90000)
    check('wardrobe changes into an owned outfit', js("""() => {
        const g = __neon;
        g.save.owned.push('sunset');
        g.debug.useKind('wardrobe');
        const kind = g.places.shop;
        g.debug.choose(g.homes.menu(kind).items().findIndex(o => o.id === 'sunset'));
        g.places.closeShop();
        return [kind, g.save.outfit];
    }"""), ['wardrobe', 'sunset'])
    check('bed opens sleep menu', js("""() => {
        const g = __neon;
        g.env.speed = 0;
        g.env.tod = 21;
        g.health = 60;
        g.debug.useKind('bed');
        const menu = g.places.shop;
        g.debug.choose(0);
        return menu;
    }"""), 'homesleep')
    page.wait_for_function('__neon.homes.stats.sleeps === 1 && !__neon.busy', timeout=90000)
    check('sleep saves at home and keeps both records', js("""() => {
        const s = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return [s.v, s.lastHome, s.world.venue, s.world.tod, s.world.health,
                s.garage.villasol.type, Object.keys(s.palisade.best).sort()];
    }"""), [current_version, 'villasol', 'villasol', 8, 85, 'sedan', ['hillclimb', 'skate']])

    page.reload(timeout=180000)
    page.wait_for_function("""window.__neon?.debug && !document.querySelector('#go').disabled &&
        document.querySelector('#go').offsetParent""", timeout=180000)
    js("document.querySelector('#go').click()")
    page.wait_for_function("__neon.saves.stats.restored && __neon.homes.stats.restored", timeout=90000)
    check('Continue wakes indoors with keys, outfit, perk and parked car', js("""() => {
        const g = __neon, car = g.vehicles.cars.find(c => c.homeCar === 'villasol');
        return [g.saves.stats.restored, g.homes.owned('villasol'), g.save.outfit,
                g.save.perks.includes('villasol15'), car?.type, car?.y];
    }"""), ['home:villasol', True, 'sunset', True, 'sedan', 14])
    js("() => __neon.places.stepTo(0, __neon.inside.room.hz - 1.1)")
    page.wait_for_function('!__neon.inside && !__neon.busy', timeout=90000)
    check('walking out stays on the terrace', js('__neon.player.pos.y'), 14)


if __name__ == '__main__':
    run(palisade)
