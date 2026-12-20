"""Regression checks for the I-008 Solano and Sawgrass findings."""
import math

from common import boot, sync_playwright


SEAWALL = """() => {
    const g = __neon, p = g.player;
    const yaw = -Math.PI / 2;
    const idle = {move:0, strafe:0, up:false, jump:false, sprint:false, dive:false};
    const z = g.L.key.wallLamps.find(l => l.x === -480 && Math.abs(l.z + 53.15) < 0.1).z;
    function probe(x, y, z, wet) {
        p.vault.reset();
        g.busy = null;
        g.swim.sleep(g.cam);
        g.debug.foot(x, y, z);
        p.yaw = g.cam.yaw = yaw;
        p.onGround = !wet;
        if (wet) for (let i = 0; i < 90; i++) g.swim.update(1 / 60, idle, g.cam);
        return p.vault.probe();
    }
    const blocked = probe(-477.95, -1.74, z, true);
    const blockedVault = probe(-479.4, 1.015, z, false);
    const open = [z - 0.9, -60].map(at => {
        const climb = probe(-477.95, -1.74, at, true);
        const vault = climb && probe(climb.to.x, climb.to.y, climb.to.z, false);
        return [climb?.kind, vault?.kind, vault?.to.x, vault?.water];
    });
    return {blocked: blocked?.kind, blockedVault: blockedVault?.kind, open};
}"""


FERNWOOD = """() => {
    const g = __neon, p = g.player, s = g.L.surf;
    g.swim.sleep(g.cam);
    g.debug.foot(-742, 0, 15);
    p.onGround = true;
    const ctl = {move:1, strafe:0, sprint:false, jump:false};
    const heights = [];
    for (let i = 0; i < 120; i++) {
        p.update(1 / 60, ctl, 0, g.vehicles, g.audio);
        if (p.pos.z > 19 && p.pos.z < 25) heights.push(p.pos.y);
    }
    const owner = g.scene.getObjectsByProperty('isMesh', true)
        .find(o => o.userData.waterfront?.district === 'key').parent;
    const canvas = owner.children.find(o => o.geometry?.type === 'PlaneGeometry'
        && o.material?.map?.image instanceof HTMLCanvasElement).material.map.image;
    const texel = (x, z) => Array.from(canvas.getContext('2d').getImageData(
        (x + 1080) * canvas.width / 600, (z + 150) * canvas.height / 300, 1, 1).data.slice(0, 3));
    return {height: s.at(-742, 22), corner: s.at(-738.2, 25.8),
            minWalk: Math.min(...heights), samples: heights.length,
            paving: texel(-742, -4), path: texel(-742, 2), approach: texel(-763, 2)};
}"""


SUNBOWL = """() => {
    const g = __neon, K = g.L.key, ramp = K.ramps.find(r => r.id === 'sunbowl');
    const {x0, x1, z0, z1} = K.carpark;
    return ['low', 'high'].map(tier => {
        g.debug.gfx(tier);
        g.debug.time(22);
        const light = (x, z) => K.lampMap.sample(x, z);
        let lit = 0, total = 0;
        for (let x = x0; x < x1; x += 2) for (let z = z0; z < z1; z += 2) {
            if (light(x, z) > 0.035) lit++;
            total++;
        }
        const marks = [[ramp.x - 15, ramp.z], [ramp.x, ramp.z], [-955, -103], [-955, -97],
                       [-936, -100], [-913, -100], [x1 - 6, -64]].map(([x, z]) => light(x, z));
        const obstructions = g.L.props.cols.filter(o => o.c && !o.off &&
            o.x > ramp.x - 20 && o.x < ramp.land.x1 && o.z > ramp.land.z0 && o.z < ramp.land.z1);
        return {tier, coverage: lit / total, marks, obstructions: obstructions.length};
    });
}"""


CAMPFIRE = """() => {
    const g = __neon, pw = g.parkWorld, {fire} = pw.campState;
    g.camera.position.set(-1007, 2, 336);
    pw.group.visible = true;
    return [[12, 'clear', 0], [22, 'clear', 0], [22, 'rain', 0.6],
            [22, 'storm', 1], [22, 'clear', 0]].map(([hour, weather, rain]) => {
        g.debug.time(hour);
        g.env.setWeather(weather);
        g.env.w.rain = rain;
        g.env.update(0);
        pw.update(g.camera, 0);
        return [fire.mesh.visible, fire.mesh.material.uniforms.uK.value, pw.campState.embers?.visible ?? false];
    });
}"""


NAVIGATION = """() => {
    const g = __neon, lights = [];
    g.scene.traverse(o => {
        const a = o.geometry?.attributes;
        if (!o.isPoints || !a.aFogReach) return;
        for (let i = 0; i < a.aFogReach.count; i++) {
            const reach = a.aFogReach.getX(i);
            if (reach <= 0) continue;
            const x = a.position.getX(i), z = a.position.getZ(i);
            const green = a.aColor.getY(i) > a.aColor.getX(i);
            const distance = x === -483 ? 250 : 150;
            const t = Math.max(0, Math.min(1, (distance - reach * 0.45) / (reach * 0.55)));
            lights.push({x, z, green, tail: 0.48 * (1 - t * t * (3 - 2 * t))});
        }
    });
    return lights;
}"""


PLACEMENT = """() => {
    const d = __neon.debug;
    return [d.footprints().bad, d.propsOnRoad(), d.doorCheck(), d.beachCheck(),
            d.parkedCheck().bad, d.parkCheck()];
}"""


def main():
    results = []

    def check(name, passed, detail=None):
        results.append(bool(passed))
        print(('PASS ' if passed else 'FAIL ') + name, detail if detail is not None else '', flush=True)

    def run(page, name, js, expected):
        try:
            detail = page.evaluate(js)
            check(name, expected(detail), detail)
        except Exception as error:
            check(name, False, str(error))

    with sync_playwright() as p:
        browser, page, errors = boot(p)
        try:
            page.evaluate('__neon.paused = true')
            run(page, 'seawall post blocks mantle and vault, nearby routes work', SEAWALL,
                lambda r: not r.get('blocked') and not r.get('blockedVault') and
                all(a == 'mantle' and b == 'vault' and x < -480 and not wet for a, b, x, wet in r['open']))
            run(page, 'Fernwood bandstand supports skates, plaza and main path are paved', FERNWOOD,
                lambda r: r['height'] == 0.5 and r['corner'] == 0 and r['samples'] > 10
                and r['minWalk'] >= 0.49 and r['paving'][0] > r['paving'][2]
                and math.dist(r['path'], r['approach']) < 10)
            run(page, 'Sunbowl bays, take-off and booth get night light with a clear jump lane', SUNBOWL,
                lambda rows: all(r['coverage'] > 0.95 and min(r['marks']) > 0.1
                                 and not r['obstructions'] for r in rows))
            run(page, 'Sawgrass flame extinguishes in ordinary rain and relights when clear', CAMPFIRE,
                lambda rows: rows == [[False, 0, False], [True, 1, False], [False, 0, True],
                                      [False, 0, False], [True, 1, False]])
            run(page, 'only the four channel markers and harbour beacon retain coloured fog halos', NAVIGATION,
                lambda rows: len(rows) == 5 and all(0.15 < r['tail'] < 0.5 for r in rows)
                and sorted((round(r['x']), r['z'], r['green']) for r in rows)
                == [(-483, 146, True), (-417, 23, True), (-417, 83, True),
                    (-363, 23, False), (-363, 83, False)])
            run(page, 'placement checks are clean', PLACEMENT, lambda rows: rows == [[]] * 6)
            check('no page errors', not errors, errors)
        finally:
            browser.close()
    print(f'SUMMARY {sum(results)} / {len(results)}', flush=True)
    raise SystemExit(0 if all(results) else 1)


if __name__ == '__main__':
    main()
