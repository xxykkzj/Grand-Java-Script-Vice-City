"""Driftwood tickets, moving decks, pier stops and the fireworks viewing hold."""
from smoke import run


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
    run(cruisetest)
