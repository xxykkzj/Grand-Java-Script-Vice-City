"""Protect Old Town lots, shop visits, waterfront collision, and crossing lights."""
import math

from common import boot, run_cases, sync_playwright
from smoke import enter, run


# Back Avenue 2 lots and door interactions
def backrow(page, check):
    js = page.evaluate
    lots = js("""() => {
        const {L, city} = __neon;
        return L.backRow.map(b => {
            const walls = L.solids.filter(s => s.b === b);
            const p = L.venues[b.venue];
            return {type:b.type, open:b.open, x:b.cx, row:b.row, listed:L.buildings.includes(b),
                walls:walls.length, full:walls.some(s => s.x0 <= b.x0+.01 && s.x1 >= b.x1-.01 &&
                    s.z0 <= b.z0+.01 && s.z1 >= b.z1-.01),
                roof:L.surf.list.some(s => s.b === b), service:b.service,
                door:p && p.mark.parent === city.group && b.doors.some(d =>
                    Math.hypot(d.x+p.out*Math.sin(d.yaw)-p.x, d.z+p.out*Math.cos(d.yaw)-p.z) < .001)};
        });
    }""")
    lots.sort(key=lambda b: b['x'])
    check('all original parcels typed', len(lots) == 18 and all(b['row'] == 2 and b['type'] for b in lots))
    check('distinct neighbours', all(a['type'] != b['type'] for a, b in zip(lots, lots[1:])))
    check('building variety', len({b['type'] for b in lots if not b['open']}) >= 6)
    check('one public lot per block', [sum(b['open'] for b in lots if left < b['x'] < left+100)
                                        for left in range(-300, 300, 100)], [1]*6)
    check('open ground has no whole-lot wall, roof or silhouette',
          all(not (b['listed'] or b['full'] or b['roof']) for b in lots if b['open']))
    check('buildings have walls and silhouettes', all(b['listed'] and b['walls'] for b in lots if not b['open']))
    services = [b for b in lots if b.get('service')]
    check('three distinct services', sorted(b['service'] for b in services), ['arcade', 'eat', 'shop'])
    check('rings follow model doors and old-town group', all(b['door'] for b in services))
    check('original back-street venues', js('[__neon.L.venues.barber, __neon.L.venues.villa].map(p=>[p.b.row,Math.round(p.b.cx)])'),
          [[1, -23], [1, -80]])
    for probe in ('footprints().bad', 'propsOnRoad()', 'doorCheck()', 'beachCheck()', 'parkedCheck().bad'):
        check(probe, js('__neon.debug.' + probe), [])

    for key, menu, price, heal in [('back_eat', 'diner', 2, 10), ('back_shop', 'mart', 5, 15),
                                   ('back_arcade', None, 1, 0)]:
        check(key + ' street entry', enter(page, key)[:2], [key, None])
        cash = js('() => { __neon.health = 60; return __neon.money; }')
        js('__neon.debug.useAt()')
        if menu:
            check(key + ' counter', js('[__neon.places.shop, document.getElementById("shopt").textContent === __neon.inside.title]'),
                  [menu, True])
            page.keyboard.press('Enter')
        else:
            check('cabinet starts', js('[__neon.busy, __neon.venues.arcade.mode]'), ['arcade', 'play'])
        check(key + ' payment and health', js('[__neon.money, __neon.health]'), [cash-price, 60+heal])
        page.keyboard.press('Escape')
        js('__neon.debug.exitRoom()')
        check(key + ' own street exit', js("""k => {
            const g = __neon, p = g.L.venues[k], [x,z] = g.places.outside(p);
            return !g.inside && !g.busy && Math.hypot(g.player.pos.x-x, g.player.pos.z-z) < .1;
        }""", key))

    # The original cabinet can be loaded while the new room is still cached.
    check('returning to the rink updates its screen only', js("""() => {
        const g = __neon, d = g.debug;
        d.inside('arcade');
        const original = g.inside.room.arcadeScreen;
        d.inside('back_arcade');
        const rink = g.inside.room.arcadeScreen, a = original.version, b = rink.version;
        g.venues.tick(.2);
        return rink !== original && original.version === a && rink.version > b;
    }"""))


# Old Town road exits, railings, crossing and boardwalk lights
DRIVE = """([x, z, yaw, speed, sec, throttle, cruise]) => {
    const g = __neon, d = g.debug;
    d.leave();
    g.swim.sleep(g.cam);
    const v = g.vehicles.cars[d.asType('sedan', x, z, yaw)];
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    Object.assign(v, {sink: null, y: g.L.surf.at(x, z), air: false, surf: null,
                      vx: fx * speed, vz: fz * speed});
    d.drive(v);
    const ctl = {throttle, steer: 0, hand: false};
    let maxZStep = 0, maxZDrift = 0, bailed = false;
    for (let i = 0; i < Math.round(sec * 30); i++) {
        const prevZ = v.z, sp = Math.hypot(v.vx, v.vz);
        if (cruise && !v.sink && sp > 0.5 && sp < speed) {
            v.vx = fx * speed;
            v.vz = fz * speed;
        }
        g.vehicles.update(1 / 30, ctl, g.cam, g.player);
        g.sinking.update(1 / 30);
        maxZStep = Math.max(maxZStep, Math.abs(v.z - prevZ));
        maxZDrift = Math.max(maxZDrift, Math.abs(v.z - z));
        if (v.sink && g.vehicle !== v) bailed = true;
    }
    const out = {x: v.x, z: v.z, sink: !!v.sink, bailed, maxZStep, maxZDrift};
    d.leave();
    v.sink = null;
    v.off = true;
    return out;
}"""

WALK = """([x, z, yaw]) => {
    const g = __neon;
    g.swim.sleep(g.cam);
    g.debug.foot(x, g.L.surf.at(x, z), z);
    g.player.onGround = true;
    g.player.leap = false;
    const ctl = {move: 1, strafe: 0, sprint: false, jump: false};
    for (let i = 0; i < 60; i++) g.player.update(1 / 30, ctl, yaw, g.vehicles, g.audio);
    return {x: g.player.pos.x, z: g.player.pos.z};
}"""

ENTRANCE_RAILS = """() => {
    const mesh = __neon.scene.getObjectsByProperty('isMesh', true).find(m =>
        m.userData.waterfront?.district === 'old' && m.userData.waterfront.batch === 'solid');
    const vertices = mesh.geometry.getAttribute('position');
    // The top bar on each return reaches the inner face of its collision box.
    const ends = [false, false];
    for (let i = 0; i < vertices.count; i++) {
        if (Math.abs(vertices.getY(i) - 1.16) > 0.002 || Math.abs(vertices.getZ(i) - 106.06) > 0.002) continue;
        if (Math.abs(vertices.getX(i) - 268.4) < 0.002) ends[0] = true;
        if (Math.abs(vertices.getX(i) - 275.6) < 0.002) ends[1] = true;
    }
    return ends;
}"""

LIGHTS = """(tier) => {
    const d = __neon.debug;
    d.gfx(tier);
    d.time(22);
    const light = (x, z) => d.nightLight(x, z).mapValue;
    return {
        crossings: [-200, 0, 200].map(x => [-10, -4, 2].map(z => light(x, z))),
        walkEnds: [[-172, 108], [-15, 114], [182, 110]].map(([x, z]) => light(x, z)),
        openSand: [-120, 30, 145].map(x => light(x, 113)),
    };
}"""


def main():
    results = []

    def check(name, passed, detail=None):
        results.append(bool(passed))
        print(('PASS ' if passed else 'FAIL ') + name, '' if detail is None else detail, flush=True)

    with sync_playwright() as p:
        browser, page, errors = boot(p)
        try:
            evaluate = page.evaluate
            evaluate('__neon.paused = true')
            west = -math.pi / 2
            east = math.pi / 2
            # At z=16 the old wall is now inside the Halcyon fill. Sample
            # the remaining exposed wall just north of the new quay.
            for z, throttle in [(-90, 0), (-68, 1), (4, 1), (112, 1)]:
                r = evaluate(DRIVE, [-290, z, west, 26, 3, throttle, False])
                check(f'west seawall z={z}: continuous exit, sink and bail',
                      r['x'] < -300.5 and r['sink'] and r['bailed']
                      and r['maxZStep'] < 0.5 and r['maxZDrift'] < 1, r)
            r = evaluate(DRIVE, [-290, -90, west, 12, 2, 0, True])
            check('west seawall holds at 12 m/s',
                  r['x'] > -300 and not r['sink'] and r['maxZDrift'] < 1, r)
            for x, z, yaw, target in [(-290, 57.4, west, -309), (-310, 48.6, east, -291),
                                      (-491, 48.6, east, -470), (-470, 57.4, west, -489)]:
                r = evaluate(DRIVE, [x, z, yaw, 12, 2.6, 0, True])
                check(f'Halcyon mouth from x={x}: keeps its lane',
                      (r['x'] - target) * math.sin(yaw) > 0 and not r['sink']
                      and r['maxZDrift'] < 1, r)

            for z, yaw in [(156, west), (159, east)]:
                r = evaluate(DRIVE, [40, z, yaw, 5, 3.5, 0, True])
                check(f'Driftwood first rail z={z}: holds the sedan',
                      34 < r['x'] < 46 and abs(r['z'] - z) < 0.5, r)
                r = evaluate(WALK, [40, z, yaw])
                check(f'Driftwood first rail z={z}: holds the courier',
                      34 < r['x'] < 46 and abs(r['z'] - z) < 0.5, r)
            r = evaluate(DRIVE, [40, 156, west, 10, 2, 0, True])
            check('Driftwood first rail still allows a fast exit', r['x'] < 33, r)
            r = evaluate(WALK, [37, 175, west])
            check('Driftwood ladder opening remains open', r['x'] < 34, r)
            r = evaluate(WALK, [30, 148, 0])
            check('Driftwood rail leaves surf approach alone', abs(r['x'] - 30) < 0.1 and r['z'] > 155, r)

            r = evaluate(ENTRANCE_RAILS)
            check('both Starlight returns reach their collision endpoints', r == [True, True], r)
            for z, yaw in [(101, 0), (112, math.pi)]:
                for x in (268.1, 269.9, 272, 274.1, 275.9):
                    r = evaluate(WALK, [x, z, yaw])
                    blocked = x in (268.1, 275.9)
                    if z < 106:
                        passed = 105 < r['z'] < 106 if blocked else r['z'] > 111
                    else:
                        passed = 106 < r['z'] < 108 if blocked else r['z'] < 101
                    check(f'Starlight from z={z} at x={x}', passed and abs(r['x'] - x) < 0.25, r)

            for tier in ('low', 'high'):
                r = evaluate(LIGHTS, tier)
                check(f'{tier}: each crossing lights both kerbs and the centreline',
                      all(v > 0.03 for crossing in r['crossings'] for v in crossing), r['crossings'])
                check(f'{tier}: all three boardwalk ends have a warm pool',
                      all(v > 0.08 for v in r['walkEnds']), r['walkEnds'])
                check(f'{tier}: open sand between walks stays dark', r['openSand'] == [0, 0, 0], r['openSand'])
            checks = evaluate("""() => {
                const d = __neon.debug;
                return [d.footprints().bad, d.propsOnRoad(), d.doorCheck(), d.beachCheck(), d.parkedCheck().bad];
            }""")
            check('all five placement checks clean', checks == [[]] * 5, checks)
            check('no page errors', not errors, errors)
        finally:
            browser.close()
    print(f'SUMMARY {sum(results)} / {len(results)}', flush=True)
    raise SystemExit(0 if all(results) else 1)


def streets_case(_argv):
    main()


if __name__ == '__main__':
    run_cases(
        ('back-row', lambda _: run(backrow)),
        ('streets', streets_case),
    )
