"""Protect pier and jetty bail-outs, moving cruise decks, ticketing, stops, and the fireworks hold."""
import json
import math
import os
import sys

from common import boot, run_cases, sync_playwright
from smoke import run


# Water entry and swimming from every jetty, dock, and pier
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


def water_entry_case(_argv):
    main()


# Driftwood cruise tickets, docks, decks and fireworks
def cruisetest(page, check):
    js = page.evaluate
    setup = js("""() => {
        const g = __neon, fleet = g.boats, cruise = fleet.debug.cruise;
        g.paused = true;
        g.env.setWeather('clear', 10000);
        g.env.day = 1;
        g.debug.time(12);
        const still = { throttle: 0, steer: 0, move: 0, strafe: 0, jump: false };
        const step = (dt, controls = still) => {
            fleet.deck(dt, controls, g.cam);
            fleet.update(dt, still);
        };
        const waitForDock = () => {
            for (let i = 0; !cruise.docked() && i < 800; i++) step(0.2);
            return cruise.docked();
        };
        const b = waitForDock();
        const { x, z } = cruise.dock;
        g.debug.foot(x, 0, z);
        g.player.onGround = true;
        g.money = 19;
        g.debug.key('KeyE');
        const denied = !fleet.aboard && g.money === 19;
        g.money = 100;
        g.debug.key('KeyE');
        const boarded = fleet.aboard?.boat === b && g.money === 80 && !g.vehicle;
        const touch = fleet.touchButtons().some(([key]) => key === 'KeyE');
        window.cruiseTest = { g, fleet, cruise, b, step, still, waitForDock };
        return { denied, boarded, touch, fleet: cruise.boats.length,
            guests: cruise.boats.every(boat => boat.guests > 0), saved: fleet.snapshot() };
    }""")
    check('two staffed cruise boats', setup['fleet'] == 2 and setup['guests'])
    check('insufficient fare leaves cash and position unchanged', setup['denied'])
    check('E boards at the gangway and charges exactly $20', setup['boarded'])
    check('touch offers the same exit action and the ticket is transient',
          setup['touch'] and setup['saved'] is None)
    if not setup['boarded']:
        return

    ride = js("""() => {
        const { g, fleet, cruise, b, step, still } = cruiseTest;
        // Use the normal deck movement from the gangway via the aft staircase.
        function walk(x, z) {
            for (let i = 0; i < 240; i++) {
                const a = fleet.aboard, dx = x - a.lx, dz = z - a.lz, d = Math.hypot(dx, dz);
                if (d < 0.11) break;
                g.cam.yaw = b.yaw;
                const k = Math.min(1, d) / d;
                step(1/30, { ...still, move: dz * k, strafe: -dx * k });
            }
        }
        walk(2.2, -11.65);
        walk(-2.2, -11.65);
        walk(-2.2, -6.5);
        walk(-2.2, -1);
        g.debug.key('KeyF');
        const seated = fleet.seatedView();
        const { x, z } = b.home;
        const other = cruise.boats.find(c => c !== b);
        let safe = true, separated = true, left = false, returned = false, maxDrift = 0;
        for (let i = 0; i < 1500 && !returned; i++) {
            step(0.2);
            left ||= !b.docked;
            returned = left && b.docked;
            if (i % 5 === 0) {
                safe &&= cruise.boats.every(c => fleet.hullClear(c.spec, c));
                separated &&= Math.hypot(b.x - other.x, b.z - other.z) > 26;
            }
            maxDrift = Math.max(maxDrift, Math.hypot(g.player.pos.x - b.x, g.player.pos.z - b.z));
        }
        return { seated, safe, separated, returned, maxDrift,
            sameBerth: Math.hypot(b.x - x, b.z - z) < 12, aboard: fleet.aboard?.boat === b };
    }""")
    check('the staircase reaches a working upper-deck seat', ride['seated'])
    check('both hulls clear fixed obstacles and each other through a full loop', ride['safe'] and ride['separated'])
    check('the seat rides the whole loop back to Driftwood',
          ride['returned'] and ride['sameBerth'] and ride['aboard'] and ride['maxDrift'] < 10)

    show = js("""() => {
        const { g, fleet, cruise, b, step } = cruiseTest;
        g.env.day = 2;
        g.debug.time(18);
        g.debug.key('Digit2');
        const target = g.env.target;
        for (let i = 0; i < 1000 && !(g.fireworks.on && g.env.target === null); i++) {
            g.env.update(0.15);
            step(0.15);
            g.fireworks.update(0.15);
        }
        const started = g.fireworks.on, held = cruise.holding;
        const at = cruise.boats.map(c => [c.x, c.z]);
        const { x, z } = g.fireworks.FW;
        g.camera.position.copy(g.player.pos);
        g.camera.position.y += 1.5;
        g.camera.lookAt(x, 160, z);
        let lines = 0;
        const toast = g.hud.toast;
        g.hud.toast = (...args) => {
            if (args[0] === 'SUNNY') lines++;
            return toast(...args);
        };
        try {
            for (let i = 0; i < 40; i++) { step(0.2); g.fireworks.update(0.2); }
        } finally {
            g.hud.toast = toast;
        }
        const attended = cruise.watched && lines === 1;
        const musicNear = cruise.musicLevel;
        g.camera.position.set(900, 10, 900);
        step(0.2);
        const silentAway = cruise.musicLevel === 0;
        const stationary = cruise.boats.every((c, i) => Math.hypot(c.x - at[i][0], c.z - at[i][1]) < 0.01);
        const facing = cruise.boats.every(c => {
            const dx = x - c.x, dz = z - c.z;
            return (dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw)) / Math.hypot(dx, dz) > 0.97;
        });
        return { target, reached: g.env.target === null, started, held, stationary, facing,
            attended, musicNear, silentAway };
    }""")
    check('Digit2 skips to night from the cruise seat', show['target'] == 22 and show['reached'])
    check('both boats hold offshore and point toward the actual fireworks',
          show['started'] and show['held'] and show['stationary'] and show['facing'])
    check('watching from the upper deck shows the Sunny line once', show['attended'])
    check('onboard music attenuates to silence away from the boats',
          0 < show['musicNear'] <= 0.17 and show['silentAway'])

    perf = js("""() => {
        const { g, cruise, b, step } = cruiseTest;
        const counts = () => {
            g.renderer.info.reset();
            g.renderer.render(g.scene, g.camera);
            const { calls, triangles } = g.renderer.info.render;
            return [calls, triangles];
        };
        const probe = (level, hour, shot) => {
            g.debug.gfx(level);
            g.debug.time(hour);
            g.env.update(0);
            g.debug.shot(shot);
            g.districts.update(g.camera);
            step(1/30);
            const after = counts();
            const visible = cruise.boats.map(c => c.mesh.visible);
            const lit = cruise.boats.some(c => c.neon.visible);
            cruise.boats.forEach(c => { c.mesh.visible = false; });
            const before = counts();
            cruise.boats.forEach((c, i) => { c.mesh.visible = visible[i]; });
            return { before, after, lit };
        };
        const shot = [b.x + 20, 9, b.z + 24, b.x, 4, b.z];
        return ['low', 'high'].map(level => [level, probe(level, 12, shot), probe(level, 22, shot)]);
    }""")
    for level, day, night in perf:
        check(f'{level} night-only neon', not day['lit'] and night['lit'])
        for scene, sample in [('day viewing stop', day), ('night viewing stop', night)]:
            before, after = sample['before'], sample['after']
            print(f'{level} {scene}: calls {before[0]} -> {after[0]}, triangles {before[1]} -> {after[1]}')
            check(f'{level} {scene} within 10% geometry budget',
                  all(a <= b * 1.1 for b, a in zip(before, after)))

    exit_state = js("""() => {
        const { g, fleet, cruise, b, step } = cruiseTest;
        g.debug.key('KeyE');
        const requested = fleet.aboard?.exitRequested && fleet.aboard.boat === b;
        g.fireworks.seek(82);
        g.fireworks.update(0.2);
        for (let i = 0; fleet.aboard && i < 1000; i++) step(0.2);
        const { x, z } = cruise.dock;
        return { requested, released: !cruise.holding, departed: !fleet.aboard && !g.act.mode,
            pier: Math.hypot(g.player.pos.x - x, g.player.pos.z - z) < 0.5, cash: g.money };
    }""")
    check('E queues an exit while seated and away from the pier', exit_state['requested'])
    check('after the finale the boats resume and let the player off at the next pier stop',
          exit_state['released'] and exit_state['departed'] and exit_state['pier'])
    check('a whole ride costs only one fare', exit_state['cash'], 80)


if __name__ == '__main__':
    run_cases(
        ('water-entry', water_entry_case),
        ('cruise', lambda _: run(cruisetest)),
    )
