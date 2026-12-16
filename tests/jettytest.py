"""T-046: Driving off every jetty, dock and pier into the water (sinking.js bail & swim)."""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import boot, sync_playwright

res = []


def ok(name, cond, detail=''):
    res.append((name, bool(cond)))
    print(
        ('PASS ' if cond else 'FAIL ') + name,
        detail if isinstance(detail, str) else json.dumps(detail)[:400],
        flush=True,
    )


# Drive a sedan from (x, y, z) facing yaw at target speed (m/s) for up to `sec` seconds of game time.
# Uses the real vehicle, sinking and swimming updates (1/30 s fixed steps).
DRIVE_OFF = """([x, y, z, yaw, speed, sec]) => {
    const g = __neon, d = g.debug;
    d.leave();
    g.swim.sleep(g.cam);
    const idx = d.asType('sedan', x, z, yaw);
    const v = g.vehicles.cars[idx];
    v.sink = null;
    v.off = false;
    v.y = y;
    v.vy = 0;
    v.air = false;
    v.surf = null;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    v.vx = fx * speed;
    v.vz = fz * speed;
    d.drive(v);
    g.cam.yaw = yaw;
    const ctl = { throttle: 0, steer: 0, hand: false };
    const swCtl = { move: 0, strafe: 0, sprint: false, down: false, up: false };
    const dt = 1 / 30;
    const steps = Math.round(sec * 30);
    let sunkAt = null, bailed = false, swimFrames = 0;
    for (let i = 0; i < steps; i++) {
        if (g.vehicle === v && !v.sink) {
            // Keep cruising at the requested target speed along yaw so rail-hold vs drop-off is clean.
            const cur = Math.hypot(v.vx, v.vz);
            if (cur > 0.5 && cur < speed) {
                v.vx = fx * speed;
                v.vz = fz * speed;
            }
        }
        g.vehicles.update(dt, ctl, g.cam, g.player);
        g.sinking.update(dt);
        if (v.sink && !sunkAt) {
            sunkAt = { t: +(i * dt).toFixed(2), x: +v.x.toFixed(1), y: +v.y.toFixed(2), z: +v.z.toFixed(1) };
            bailed = g.vehicle !== v;
        }
        if (g.vehicle !== v) {
            g.swim.update(dt, swCtl, g.cam);
            if (g.swim.wet && g.swim.mode === 'swim') swimFrames++;
        }
    }
    const sw = g.swim.state();
    const out = {
        sink: !!v.sink,
        bailed,
        sunkAt,
        car: { x: +v.x.toFixed(1), y: +v.y.toFixed(2), z: +v.z.toFixed(1) },
        swim: { wet: sw.wet, mode: sw.mode, depth: sw.depth, x: sw.x, z: sw.z },
        swimFrames,
    };
    v.sink = null;
    d.leave();
    return out;
}"""


def main():
    with sync_playwright() as p:
        b, pg, errs = boot(p, vw=960, vh=540)
        try:
            J = pg.evaluate
            D = '__neon.debug'
            J('__neon.paused = true')

            # 1. Driftwood Pier (Old Town, x 34..46, z 150..250, railed)
            r = J(DRIVE_OFF, [40, 0, 246, 0, 10, 3.5])
            ok('Driftwood Pier end @ 10 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim', r)
            r = J(DRIVE_OFF, [40, 0, 200, -math.pi / 2, 10, 3.5])
            ok('Driftwood Pier west side @ 10 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim', r)
            r = J(DRIVE_OFF, [40, 0, 246, 0, 5, 2.5])
            ok('Driftwood Pier end rail holds car @ 5 m/s',
               not r['sink'] and r['car']['z'] < 250.2, r)

            # 2. Starlight Pier (Old Town, APIER / onAPier, x 250..294, z 106..214, railed)
            r = J(DRIVE_OFF, [272, 0, 208, 0, 10, 3.5])
            ok('Starlight Pier end @ 10 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim', r)
            r = J(DRIVE_OFF, [286, 0, 186, math.pi / 2, 10, 3.5])
            ok('Starlight Pier east side @ 10 m/s sinks and swims (no viaduct snap)',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim' and r['car']['z'] > 160, r)
            r = J(DRIVE_OFF, [272, 0, 208, 0, 5, 2.5])
            ok('Starlight Pier end rail holds car @ 5 m/s',
               not r['sink'] and r['car']['z'] < 214.2, r)
            foot_star = J("""() => {
                const g = __neon; g.debug.leave(); g.swim.sleep(g.cam); g.debug.foot(272, 0, 211);
                const inp = { move: 1, strafe: 0, sprint: true, jump: false };
                const swCtl = { move: 0, strafe: 0, sprint: false, down: false, up: false };
                for (let i = 0; i < 90; i++) {
                    if (!g.swim.update(1 / 30, swCtl, g.cam)) g.player.update(1 / 30, inp, 0, g.vehicles, g.audio);
                }
                return { x: +g.player.pos.x.toFixed(1), z: +g.player.pos.z.toFixed(1), wet: g.swim.wet };
            }""")
            ok('Starlight Pier stays sealed for player on foot',
               not foot_star['wet'] and foot_star['z'] < 214, foot_star)

            # 3. Starboard Marina Pier (Solano Key, MPIER x -796..-784, z 150..236, open end, railed sides)
            r = J(DRIVE_OFF, [-790, 0, 232, 0, 10, 3.5])
            ok('Starboard Marina Pier end @ 10 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim', r)
            r = J(DRIVE_OFF, [-790, 0, 232, 0, 4, 4.0])
            ok('Starboard Marina Pier unrailed end @ 4 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim', r)
            r = J(DRIVE_OFF, [-790, 0, 200, -math.pi / 2, 10, 3.5])
            ok('Starboard Marina Pier west side @ 10 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim', r)

            # 4. Palisade South Cove Jetty (JETTY x 534..546, z 140..176, open end and sides)
            r = J(DRIVE_OFF, [540, 0, 166, 0, 10, 3.5])
            ok('Palisade South Cove Jetty end @ 10 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim' and r['car']['z'] > 176, r)
            r = J(DRIVE_OFF, [540, 0, 171, 0, 4, 4.0])
            ok('Palisade South Cove Jetty unrailed end @ 4 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim' and r['car']['z'] > 176, r)
            r = J(DRIVE_OFF, [540, 0, 160, -math.pi / 2, 10, 3.5])
            ok('Palisade South Cove Jetty west side @ 10 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim' and r['car']['x'] < 534, r)
            r = J(DRIVE_OFF, [540, 0, 160, math.pi / 2, 10, 3.5])
            ok('Palisade South Cove Jetty east side @ 10 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim' and r['car']['x'] > 546, r)

            # 5. Sawgrass Ranger Outpost Dock & Lagoon shore (PARK_DOCK x -846..-841, z 364.2..367.8, y 0.5)
            r = J(DRIVE_OFF, [-844, 0.5, 366, math.pi / 2, 10, 3.5])
            ok('Sawgrass Ranger Outpost Dock end @ 10 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim' and r['car']['x'] > -841, r)
            r = J(DRIVE_OFF, [-844, 0.5, 366, math.pi / 2, 4, 4.0])
            ok('Sawgrass Ranger Outpost Dock unrailed end @ 4 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim' and r['car']['x'] > -841, r)
            r = J(DRIVE_OFF, [-852, 0, 375, math.pi / 2, 10, 4.0])
            ok('Sawgrass Outpost Lagoon shore @ 10 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim', r)
            r = J(DRIVE_OFF, [-905, 0, 386, 0, 12, 3.0])
            ok('Sawgrass marsh hammock still holds cars on firm ground',
               not r['sink'] and J(f"{D}.parkSeaFn({r['car']['x']},{r['car']['z']}).depth") == 0, r)

            # 6. Lantern Key Forecourt & Islet edge (LANTERN_KEY.pad x 478..486, z 297..316, unrailed)
            r = J(DRIVE_OFF, [482, 0, 314, math.pi / 2, 10, 5.5])
            ok('Lantern Key forecourt east @ 10 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim' and r['car']['x'] > 515, r)
            r = J(DRIVE_OFF, [482, 0, 312, 0, 10, 6.0])
            ok('Lantern Key forecourt south @ 10 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swimFrames'] > 0 and r['car']['z'] > 353, r)
            r = J(DRIVE_OFF, [486, 0, 314, math.pi / 2, 4, 10.0])
            ok('Lantern Key forecourt unrailed east @ 4 m/s sinks and swims',
               r['sink'] and r['bailed'] and r['swim']['wet'] and r['swim']['mode'] == 'swim' and r['car']['x'] > 515, r)
            r = J(DRIVE_OFF, [-200, 0, 437, 0, 10, 3.0])
            ok('Lantern Causeway parapet away from Lantern Key holds car',
               not r['sink'] and r['car']['z'] < 445, r)

            # 7. Coral Beach surf slow wade (regression: no sideways teleport to nearest pier past HZ + 12)
            r = J(DRIVE_OFF, [120, 0, 148, 0, 5, 5.0])
            ok('Coral Beach surf @ 5 m/s sinks cleanly without pier teleport',
               r['sink'] and r['bailed'] and abs(r['car']['x'] - 120) < 5, r)

            # 8. Placement checks & errors
            ok('placement checks clean',
               J(f"{D}.footprints().bad") == [] and J(f"{D}.propsOnRoad()") == []
               and J(f"{D}.doorCheck()") == [] and J(f"{D}.beachCheck()") == []
               and J(f"{D}.parkedCheck().bad") == [])
            ok('no page errors', not errs, errs)
        finally:
            b.close()

    passed = sum(1 for _, c in res if c)
    print(f'SUMMARY {passed} / {len(res)}', flush=True)
    raise SystemExit(0 if passed == len(res) else 1)


if __name__ == '__main__':
    main()
