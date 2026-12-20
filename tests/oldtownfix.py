"""Fixed-step collision and light-map checks for the Old Town review fixes."""
import math

from common import boot, sync_playwright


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
            for z, throttle in [(-90, 0), (-68, 1), (16, 1), (112, 1)]:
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


if __name__ == '__main__':
    main()
