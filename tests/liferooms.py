"""Exercise the three walk-in rooms and their visible road hand-offs."""
from smoke import run
from common import wait_world


STOPS = """() => {
    const g = __neon, { traffic, vehicles, peds, grid, env } = g;
    const service = traffic.services, results = [];
    const check = (name, actual, expected = true) => results.push([name, actual, expected]);
    const state = id => service.snapshot().find(p => p.id === id);
    const dt = 1 / 30;
    const car = vehicles.cars.find(c => c.traffic && c.kind === 'car');
    const focus = { x: 0, z: 0 };
    const savedFocus = g.focus;
    const oldCars = vehicles.cars.map(c => ({ c, off: c.off, driven: c.driven, traffic: c.traffic, ai: c.ai }));
    const oldPause = g.paused;
    const oldPeds = peds.peds.map(p => ({ p, off: p.off, x: p.x, z: p.z }));
    let t = 0;
    g.focus = () => focus;
    g.env.speed = 0;
    g.env.setWeather('clear');
    for (const name of ['town', 'key']) {
        const group = g.districts.byName[name].group;
        if (!group.parent) g.scene.add(group);
        group.visible = true;
    }
    for (const c of vehicles.cars) {
        service.release(c, 'fixture');
        // Held fleet slots keep traffic's population pass from spawning a
        // second service vehicle during this fixed-step fixture.
        Object.assign(c, { off: false, driven: true, traffic: false, ai: null });
    }
    for (const p of peds.peds) p.off = true;
    function advance(seconds, predicate = () => false) {
        for (let i = 0; i < Math.ceil(seconds / dt); i++) {
            grid.clear();
            grid.add(car);
            traffic.update(dt, t += dt);
            service.paint();
            if (predicate()) return true;
        }
        return false;
    }
    function stop(id, hour, x, z, dir, site) {
        traffic.release(car);
        env.tod = hour;
        Object.assign(focus, { x: id === 'bus' ? x - 35 : x, z });
        Object.assign(car, { off: false, driven: false, traffic: true, jacking: false });
        g.debug.repair(car);
        vehicles.setType(car, id);
        traffic.railNear(car, x - dir * 14, z + dir * 2.3, dir * Math.PI / 2);
        peds.update(0, t, 0, vehicles.cars);
        advance(2, () => state(id).car === car.idx);
        const bay = state(id).bays.find(b => b.site === site);
        check(id + ' gets the reserved bay', state(id).site === site && state(id).car === car.idx || state(id));
        if (!bay || state(id).site !== site) return null;
        const edge = g.R.edges[bay.edge], s = Math.max(0.6, bay.start - 9);
        Object.assign(car.ai, { edge, inConn: false, next: null, s, speed: 0, bay: null,
            pts: [[edge.x0, edge.z0], [edge.x1, edge.z1]], len: edge.len, cum: [0, edge.len] });
        Object.assign(car, { x: edge.x0 + s * edge.dx, z: edge.z0 + s * edge.dz,
            yaw: Math.atan2(edge.dx, edge.dz), vx: 0, vz: 0 });
        return bay;
    }
    const shelter = g.L.busStops.find(([x, z]) => z === -77.9 && Math.abs(x + 75) <= 8);
    try {
        g.paused = false;
        if (stop('bus', 6 + 50 / 60, shelter[0], -68, -1, 'sunburst')) {
            check('morning bus drops a visible clerk', advance(30, () => state('bus').walking.includes('clerk')));
            check('clerk reaches the bodega door', advance(50, () => service.arrival('clerk')?.site === 'sunburst'));
        }
        if (stop('bus', 7.1, shelter[0], -68, -1, 'sunburst')) {
            const point = g.L.venues.sunburst;
            const bay = state('bus').bays.find(b => b.site === 'sunburst');
            const rider = peds.serviceActor({ x: bay.x - car.len * 0.34 + 2, z: bay.z - car.spec.w / 2 - 1.8 });
            check('bus drops a visible customer', advance(30, () => state('bus').walking.includes('customer')));
            check('a waiting pedestrian boards the bus', !!rider && advance(8, () => state('bus').pickups > 0));
            check('customer reaches the same door as the clerk', advance(50, () => service.arrival('customer')?.site === point.key));
        }
        if (stop('delivery', 7.15, g.L.venues.sunburst.b.cx, -68, -1, 'sunburst')) {
            const visible = advance(40, () => peds.peds.some(p => !p.off && p.serviceWalk?.gesture === 'bag'));
            check('van unloads a courier carrying a parcel', visible || {
                stop: state('delivery'), s: car.ai?.s, position: [car.x, car.z],
            });
            check('delivery reaches the clerk', advance(40, () => service.arrival('delivery')?.site === 'sunburst'));
        }
        const sunburst = g.places.roomOf(g.L.venues.sunburst);
        sunburst.idle(0, dt, true);
        check('bus customer is represented at the clerk’s counter', sunburst.npc.sunburstGuest.g.visible);
        const prism = g.L.places.club.b;
        const taxi = stop('taxi', 21, prism.cx, 53, 1, 'prism');
        if (taxi) {
            const rider = peds.serviceActor({ x: taxi.x + 0.1, z: taxi.z + car.spec.w / 2 + 2.6 });
            const member = { group: { plan: { kind: 'night' } }, gesture: 'wave', hold: 3 };
            if (rider) rider.routine = member;
            try {
                check('available taxi roof insert is lit', state('taxi').occupied, false);
                check('taxi boards the waiting rider and turns the light off',
                    advance(30, () => state('taxi').occupied && state('taxi').pickups === 1));
                check('the same pedestrian slot was used to board', !!rider && rider.off && member.done);
            } finally {
                traffic.release(car);
                if (rider) rider.routine = null;
            }
            check('takeover clears the taxi roof state', state('taxi').occupied, false);
        }
    } finally {
        traffic.release(car);
        for (const { c, ...old } of oldCars) Object.assign(c, old);
        for (const { p, off, x, z } of oldPeds) Object.assign(p, { off, x, z });
        g.focus = savedFocus;
        g.paused = oldPause;
    }
    return results;
}"""


APPROACH = """([key, hour]) => {
    const g = __neon, p = g.places.byKey(key);
    g.env.speed = 0;
    g.debug.time(hour);
    g.places.putOutside(...g.places.outside(p, 2.2), g.places.faceYaw(p) + Math.PI);
    p.armed = true;
}"""

WALK = """([x, z]) => {
    const g = __neon, r = g.inside.room, p = g.player;
    for (let i = 0; i < 180; i++) {
        const dx = r.ox + x - p.pos.x, dz = r.oz + z - p.pos.z;
        if (Math.hypot(dx, dz) < 0.15 || g.busy) break;
        g.cam.yaw = Math.atan2(dx, dz);
        g.places.update(1 / 30, { move: 1, strafe: 0 });
    }
    return Math.hypot(r.ox + x - p.pos.x, r.oz + z - p.pos.z) < 0.3;
}"""


# As in LC10, subtract within one JS task so hidden rooms count and shared
# buffers and textures are only charged when their last group is detached.
CACHE_INVENTORY = """keys => {
    const { scene, places, debug } = __neon;
    const groups = keys.map(key => places.byKey(key).room.group);
    const bytes = () => {
        const { geometryBytes, textureBytes } = debug.mem().total;
        return geometryBytes + textureBytes;
    };
    const full = bytes();
    const unique = detached => {
        scene.remove(...detached);
        try { return full - bytes(); }
        finally { scene.add(...detached); }
    };
    return [...groups.map(group => unique([group])), unique(groups)];
}"""


def liferooms(page, check):
    for row in page.evaluate(STOPS):
        check(*row)
    page.evaluate(APPROACH, ['sunburst', 6.8])
    page.wait_for_function("!__neon.places.byKey('sunburst').mark.visible")
    check('closed sign advertises the next opening',
          page.evaluate("__neon.places.lifeHint()[1].includes('07:00')"))
    check('closed sign is flipped', page.evaluate("""() => {
        const p = __neon.places.byKey('sunburst');
        return p.sign.rotation.y === p.lifeDoor.yaw + Math.PI;
    }"""))
    page.keyboard.down('KeyW')
    page.wait_for_function("Math.hypot(__neon.player.pos.x - __neon.L.venues.sunburst.x, "
                           "__neon.player.pos.z - __neon.L.venues.sunburst.z) < 1.3")
    page.keyboard.up('KeyW')
    check('closed ring leaves the courier outside', page.evaluate('!__neon.inside && !__neon.cut.active'))

    locations = [
        ('sunburst', 7.15, [-0.25, -0.78], 1, 'produceDisplay', 21),
        ('spinwash', 9, [0, -2.45], 2, 'pinnedSocks', 22),
        ('mirabel', 23.9, [0, -1.05], 0, 'sortedCard', 0),
    ]
    cached = 'window.lc7FirstRoom'
    for key, hour, counter, answer, prop, close in locations:
        page.evaluate(APPROACH, [key, hour])
        page.keyboard.down('KeyW')
        page.wait_for_function('__neon.cut.active')
        page.keyboard.up('KeyW')
        page.keyboard.press('KeyX')
        page.wait_for_function('!__neon.cut.active && !!__neon.inside')
        check(key + ' enters through the street ring', page.evaluate('__neon.inside.key'), key)
        if key == 'sunburst':
            page.evaluate(f'{cached} = __neon.inside.room')
        check(key + ' counter is reachable on foot', page.evaluate(WALK, counter))
        page.keyboard.press('KeyE')
        check(key + ' opens a three-choice menu', page.locator('#shopl li').count(), 3)
        page.locator('#shopl li').nth((answer + 1) % 3).dblclick()
        check(key + ' offers another try', page.evaluate('!__neon.inside.room.lifeVisit.solved'))
        page.evaluate('(hour) => __neon.debug.time(hour)', close)
        if key == 'spinwash':
            check('washer keeps turning during the activity',
                  page.evaluate('__neon.inside.room.lifeVisit.washing'))
        page.locator('#shopl li').nth(answer).dblclick()
        check(key + ' finishes at the counter after the clock changes',
              page.evaluate('(id) => __neon.inside.room.lifeVisit.solved && '
                            '__neon.inside.room.activityProps[id].visible', prop))
        if key == 'mirabel':
            check('save from the lobby', page.evaluate('__neon.debug.saveNow()'))
        page.keyboard.press('Escape')
        page.evaluate('() => { const r = __neon.inside.room; window.lc7Exit = r.exit; }')
        page.evaluate('(' + WALK + ')(window.lc7Exit)')
        page.wait_for_function('!__neon.inside && !__neon.busy && !__neon.rules.walking')
        check(key + ' exits onto clear land with the street camera', page.evaluate("""key => {
            const g = __neon, p = g.places.byKey(key), [x, z] = g.places.outside(p);
            return Math.hypot(g.player.pos.x - x, g.player.pos.z - z) < 0.8 &&
                !g.L.props.collide(g.player.pos, 0.3, 0.2) && g.camera.layers.mask === 1;
        }""", key))

    keys = [key for key, *_ in locations]
    sizes = page.evaluate(CACHE_INVENTORY, keys)
    for key, size, cap in zip([*keys, 'cache'], sizes, [1.25, 1.75, 2, 5]):
        limit = int(cap * 2**20)
        check(f'{key} cached inventory ({size:,} / {limit:,} bytes)', 0 < size <= limit)

    check('fourth room evicts and releases the first room', page.evaluate("""() => {
        const g = __neon;
        g.places.roomOf(g.places.byKey('diner'));
        return lc7FirstRoom.disposed && !lc7FirstRoom.group.parent && g.places.byKey('sunburst').room === null;
    }"""))
    check('re-entered room has fresh activity state', page.evaluate("""() => {
        const g = __neon;
        g.places.warpInside('sunburst');
        return g.inside.room !== lc7FirstRoom && !g.inside.room.lifeVisit.solved;
    }"""))
    check('save a fresh visit for the reload', page.evaluate('__neon.debug.saveNow()'))
    page.reload()
    page.wait_for_function("""window.__neon?.debug && !document.querySelector('#go').disabled &&
        document.querySelector('#go').offsetParent""", timeout=180000)
    page.evaluate("document.querySelector('#go').click()")
    wait_world(page)
    check('Continue puts the player outside the saved room', page.evaluate("""() => {
        const g = __neon, q = g.places.byKey('sunburst'), [x, z] = g.places.outside(q);
        return !g.inside && g.saves.world.venue === q.key &&
            Math.hypot(g.player.pos.x - x, g.player.pos.z - z) < 0.6;
    }"""))


if __name__ == '__main__':
    run(liferooms)
