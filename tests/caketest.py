"""The diner-to-Moonlite delivery, including contact replay at 30 and 120 simulation fps."""
import re

from common import boot, sync_playwright


SETUP = """() => {
    const g = __neon, d = g.debug;
    const ctl = {throttle: 0, steer: 0, hand: false};
    const disc = () => g.story.active.cake;
    const offsets = () => [disc().x, disc().z, disc().ux, disc().uz];
    const reset = () => Object.assign(disc(), {x: 0, z: 0, ux: 0, uz: 0});
    const tick = (dt = 1 / 60) => g.story.update(dt);
    const step = (dt, controls = ctl) => g.vehicles.update(dt, controls, g.cam, g.player);
    const selectCar = (type, x, z, yaw = 0) => {
        const c = d.car(d.asType(type, x, z, yaw));
        g.damage.repair(c);
        Object.assign(c, {ai: null, air: false, sink: null, gy: 0, surf: null});
        return c;
    };
    const drive = (type = 'sedan', x = -1012, z = -128, yaw = 0) => {
        const old = g.vehicle;
        if (old) { d.leave(); old.off = true; }
        const c = selectCar(type, x, z, yaw);
        d.drive(c);
        tick();
        return c;
    };
    const stop = () => {
        const c = g.vehicle;
        Object.assign(c, {x: -1012.8, z: -128, vx: 0, vz: 0, yaw: 0, y: 0, gy: 0, air: false});
        g.player.onGround = true;
        tick();
        return disc().parked;
    };
    const useCounter = () => {
        d.inside('diner');
        const r = g.inside.room, u = (r.uses || [r.use])[0];
        g.player.pos.set(r.ox + u.x, g.player.floor, r.oz + u.z);
        g.touch.update();
    };
    const finishPickup = () => {
        for (let i = 0; i < 120 && g.busy; i++) g.rules.update(1 / 30);
        tick();
    };
    const stage = () => {
        const a = disc(), [base, top] = a.table.children;
        const geo = top.geometry.getAttribute('position');
        const tips = [];
        for (let i = 0; i < geo.count; i++) {
            if (geo.getY(i) < 1.5029) continue;
            const p = g.player.pos.clone().set(geo.getX(i), geo.getY(i), geo.getZ(i));
            top.localToWorld(p);
            if (!tips.some(t => Math.hypot(t[0] - p.x, t[1] - p.z) < 1e-5)) tips.push([p.x, p.z]);
        }
        const triangles = [base, top].reduce((n, m) => n + m.geometry.getAttribute('position').count / 3, 0);
        return {offset: [a.x, a.z], origin: [a.table.position.x, a.table.position.z],
                tips, triangles, score: a.score, watcher: !!g.vehicles.roadMotion,
                paved: g.L.surf.at(a.table.position.x, a.table.position.z, .45) === 0,
                offLane: !d.onRoad(a.table.position.x, a.table.position.z, 0.6),
                clear: !g.L.solids.some(b => a.table.position.x + .6 > b.x0 && a.table.position.x - .6 < b.x1
                    && a.table.position.z + .53 > b.z0 && a.table.position.z - .53 < b.z1)};
    };
    window.cakeTest = {d, g, drive, disc, offsets, reset, stop, selectCar, step, tick, useCounter, finishPickup, stage};
    return {story: g.save.story, side: [...g.save.side], perks: [...g.save.perks], jobs: g.stats.jobs};
}"""

SMOOTH = """() => {
    const {disc, reset, offsets} = cakeTest;
    function sample(hz, seconds, run) {
        const dt = 1 / hz;
        for (let i = 0; i < Math.round(hz * seconds); i++) run(dt, i);
    }
    reset();
    let cake = disc(), send = (...args) => cake.watcher.sample(...args);
    sample(60, 1, dt => send(dt, .9, 0, 0, 0, 0));
    const cruise = offsets();
    sample(60, .25, dt => send(dt, 0, 0, -12 * dt, 0, 0));
    const brake = offsets();
    reset();
    function turn(hz, sign, seconds) {
        sample(hz, seconds, (dt, i) => {
            const a = sign * .8 * i * dt, b = sign * .8 * (i + 1) * dt;
            send(dt, b, 18 * (Math.sin(b) - Math.sin(a)), 18 * (Math.cos(b) - Math.cos(a)), 0, 0);
        });
    }
    turn(60, 1, 1);
    const rim = offsets();
    turn(60, -1, .3);
    const correct = offsets();
    sample(60, 2, dt => send(dt, 0, 0, 0, 0, 0));
    const settled = offsets();
    sample(60, 2, dt => send(dt, Math.PI, 0, 0, 0, 0));
    const still = offsets();
    const replay = [30, 60, 120].map(hz => {
        reset(); turn(hz, 1, .33); turn(hz, -1, .17);
        sample(hz, .75, dt => send(dt, 0, 0, 0, 0, 0));
        return offsets();
    });
    reset();
    return {cruise, brake, rim, correct, settled, still, replay};
}"""

CONTACT = """(hz) => {
    const {g, d, disc, offsets, reset, selectCar, step, tick} = cakeTest;
    d.leave(); tick(); reset();
    const c = selectCar('sedan', 104, 57.4, Math.PI / 2);
    d.drive(c);
    const other = selectCar('sedan', 107.1, 57.4, Math.PI / 2);
    const peers = g.vehicles.cars.filter(v => v !== c && v !== other && !v.off);
    for (const v of peers) v.off = true;
    const dt = 1 / hz;
    let hit = null;
    const watcher = disc().watcher, sample = watcher.sample;
    watcher.sample = (...args) => {
        if (Math.hypot(args[4], args[5]) > 0.01) hit = args.slice(4);
        sample(...args);
    };
    // The other sedan reaches the parked courier with the same contact speed at both rates.
    other.vx = -3.4 * Math.exp(2.4 * dt);
    const probes = [];
    const collide = g.vehicles.onCollide;
    g.vehicles.onCollide = (a, b, impulse) => {
        if ((a === c && b === other) || (a === other && b === c)) probes.push(impulse);
        collide(a, b, impulse);
    };
    const before = [g.busy, c.idx, other.idx, c.driven, g.vehicles.roadMotion === watcher];
    step(dt);
    g.vehicles.onCollide = collide;
    const kick = offsets();
    const after = [c.x, c.z, c.vx, other.x, other.z, other.vx];
    other.off = true;
    c.vx = c.vz = 0;
    for (let i = 0; i < hz; i++) step(dt);
    watcher.sample = sample;
    for (const v of peers) v.off = false;
    return {hit, kick, before, after, probes, offset: offsets(), speed: Math.hypot(c.vx, c.vz)};
}"""


def main():
    results = []

    def check(name, passed, detail=None):
        results.append(bool(passed))
        print(('PASS ' if passed else 'FAIL ') + name, '' if detail is None else detail, flush=True)

    with sync_playwright() as p:
        browser, page, errors = boot(p)
        try:
            run = page.evaluate
            history = run(SETUP)
            counter = page.locator('#shopl li').filter(has_text=re.compile('TAKE THE CAKE RUN|接下蛋糕配送'))
            mirror = page.locator('#cakemirror')

            def touch_button(label, deliver=False):
                button = page.locator('#tbtns button').filter(has_text=re.compile(label))
                return button.evaluate("""(b, deliver) => {
                    // Keep the stop, touch exit, and delivery check in one frame.
                    const parked = deliver && cakeTest.stop();
                    const touch = {bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 1};
                    b.dispatchEvent(new PointerEvent('pointerdown', touch));
                    b.dispatchEvent(new PointerEvent('pointerup', touch));
                    if (deliver) cakeTest.tick();
                    return parked;
                }""", deliver)

            def pickup(touch=False):
                run('cakeTest.useCounter()')
                if touch:
                    touch_button('USE|互动')
                    counter.click()
                    counter.click()
                else:
                    page.keyboard.press('e')
                    page.keyboard.press('ArrowUp')
                    page.keyboard.press('Enter')
                page.wait_for_function('__neon.cut.active')
                page.keyboard.press('x')
                page.wait_for_function('__neon.story.active?.m.id === "cake_run"')
                run('cakeTest.finishPickup()')
                page.wait_for_function('!__neon.busy')

            def exit_at_lot(touch=False):
                if touch:
                    run('__neon.touch.update()')
                    parked = touch_button('EXIT|离开', deliver=True)
                else:
                    parked = run('cakeTest.stop()')
                    page.keyboard.press('e')
                    run('cakeTest.tick()')
                check('stopped inside the Moonlite target', parked)
                page.wait_for_function('__neon.cut.active')

            def settle_and_check(title, payout, method='skip', touch=False):
                money = run('__neon.money')
                exit_at_lot(touch)
                stage = run('cakeTest.stage()')
                x, z = stage['offset']
                ox, oz = stage['origin']
                expected = sorted((ox + z + cz, oz + x - cx) for cx, cz in
                                  [(-.074, .018), (.065, .046), (.014, -.077)])
                tips = sorted(tuple(tip) for tip in stage['tips'])
                check('three candle tips follow the frozen tier', len(tips) == 3 and
                      all(abs(a - b) < 1e-5 for tip, at in zip(tips, expected) for a, b in zip(tip, at)),
                      stage)
                check('temporary meshes fit the budget and stay off the lane', stage['triangles'] <= 800 and
                      stage['paved'] and stage['clear'] and stage['offLane'] and not stage['watcher'])
                check('no payout during the scene; mirror hidden', run('__neon.money') == money and not mirror.is_visible())
                if method == 'watch':
                    frame = run("""() => {
                        const g = __neon, frame = document.getElementById('cakephoto');
                        let shutters = 0, held = 0, first, fixed = true;
                        const shutter = g.audio.shutter;
                        g.audio.shutter = () => { shutters++; shutter(); };
                        for (let i = 0; i < 600 && g.cut.active; i++) {
                            g.cut.update(1 / 60);
                            if (frame.hidden) continue;
                            const view = [...g.camera.position, ...g.camera.quaternion];
                            if (!first) first = view;
                            fixed &&= view.every((x, j) => x === first[j]);
                            held += 1 / 60;
                        }
                        g.audio.shutter = shutter;
                        return {shutters, held, fixed};
                    }""")
                    check('postcard holds the shot for about two seconds with one shutter',
                          frame['shutters'] == 1 and frame['fixed'] and 1.95 <= frame['held'] <= 2.05, frame)
                elif touch:
                    run("""() => {
                        const g = __neon;
                        for (let i = 0; i < 600 && document.getElementById('cakephoto').hidden; i++) g.cut.update(1 / 60);
                    }""")
                    page.wait_for_function('!document.getElementById("cakeprint").hidden')
                    check('reduced-motion postcard freezes a rendered image', run("""() => {
                        const pic = document.querySelector('#cakeprint');
                        const ctx = pic.getContext('2d');
                        const pixels = [0.2, 0.4, 0.6, 0.8].map(x =>
                            [...ctx.getImageData(Math.floor(pic.width * x), Math.floor(pic.height * .5), 1, 1).data].join(','));
                        return new Set(pixels).size > 1;
                    }"""))
                    run('__neon.touch.update()')
                    touch_button('SKIP|跳过')
                else:
                    page.keyboard.press('x')
                page.wait_for_function('!__neon.cut.active')
                check('grade and cash settle once', stage['score']['reward'] == payout and
                      run('__neon.money') == money + payout and
                      page.locator('#cardt').text_content() == title and
                      f'${payout}' in page.locator('#cards').text_content(),
                      [stage['score'], page.locator('#card').inner_text()])
                clean = run("""() => {
                    const {g, tick} = cakeTest;
                    g.cut.skip(); tick();
                    return [g.money, g.story.active, !!g.vehicles.roadMotion,
                            !!g.scene.getObjectByName('cake-run-table'), !document.getElementById('cakephoto').hidden];
                }""")
                check('settlement detaches watcher, postcard and meshes', clean == [money + payout, None, False, False, False])
                check('cash is written through the current save format', run("""() =>
                    JSON.parse(localStorage.getItem('neon-coast-save-2')).world.cash === __neon.money
                """))
                return stage['offset'], stage['score']

            pickup()
            check('real diner pickup, Moonlite star and no timer', run(
                """() => [__neon.story.debugState().type, __neon.story.debugState().t,
                           __neon.story.starState().target, __neon.inside]""") ==
                  ['cake_delivery', None, [-1012, -129], None])
            check('walker has no mirror or payout', not mirror.is_visible() and run("""() => {
                const {g, d, tick} = cakeTest, cash = g.money;
                d.foot(-1012, 0, -128); tick();
                return g.money === cash && !g.cut.active;
            }"""))
            run("cakeTest.drive('sedan', 104, 57.4, Math.PI / 2).idx")
            mirror.wait_for(state='visible')
            run('__neon.paused = true')
            mirror.wait_for(state='hidden')
            check('mirror shown in the car and hidden on pause', not mirror.is_visible())
            run('__neon.paused = false')
            smooth = run(SMOOTH)
            check('cruise and turning in place leave the tier still', smooth['cruise'] == [0, 0, 0, 0] and
                  smooth['still'] == smooth['settled'])
            check('braking moves the tier toward the near edge', smooth['brake'][1] > 0, smooth['brake'])
            check('constant-speed turn reaches rim; a corrective turn moves the tier back and settles',
                  abs(smooth['rim'][0] - .16) < .001 and abs(smooth['correct'][0]) < .14 and
                  smooth['settled'][2:] == [0, 0], smooth)
            check('smooth replay at 30, 60 and 120 fps agrees within 1 cm',
                  max(abs(a - b) for offset in smooth['replay'] for a, b in zip(offset, smooth['replay'][0])) < .01,
                  smooth['replay'])

            collisions = []
            for hz in (30, 120):
                if hz == 120:
                    pickup()
                contact = run(CONTACT, hz)
                check(f'{hz} fps vehicle contact reaches the tier as an impulse',
                      contact['probes'] and contact['hit'] and abs(contact['hit'][0]) > 1 and contact['kick'][3] > .3, contact)
                collisions.append(settle_and_check('A LITTLE LEAN', 416))
            check('30 and 120 fps vehicle collisions settle to the same grade and payout',
                  collisions[0][1] == collisions[1][1] and
                  max(abs(a - b) for a, b in zip(collisions[0][0], collisions[1][0])) < 1e-5, collisions)

            pickup()
            run('cakeTest.drive().idx')
            check('driving through the target and exiting fast pay nothing', run("""() => {
                const {g, d, tick} = cakeTest, cash = g.money;
                g.vehicle.vz = 4; tick();
                if (g.cut.active) return false;
                d.key('KeyE'); tick();
                return !g.cut.active && g.money === cash && !g.story.active.cake.parked;
            }"""))
            run('cakeTest.drive().idx')
            settle_and_check('NEAT AS ICING', 500, 'watch')

            page.set_viewport_size({'width': 390, 'height': 844})
            page.emulate_media(reduced_motion='reduce')
            run("""() => {
                document.querySelector('[data-lang="zh"]').click();
                __neon.touch.setMode('touch', false);
            }""")
            pickup(touch=True)
            check('reaccepting starts centered and stationary', run('cakeTest.offsets()') == [0, 0, 0, 0])
            wreck = run("""() => {
                const {g, drive, disc, offsets, stop} = cakeTest;
                const c = drive('delivery');
                for (let i = 0; i < 120; i++) disc().watcher.sample(1 / 120, 0, 0, -.15, 0, 0);
                stop();
                g.damage.explode(c);
                return {offset: offsets(), parked: disc().parked};
            }""")
            check('totalled preserves rim position, zeros slide and clears stop', wreck['offset'][1] == .16 and
                  wreck['offset'][2:] == [0, 0] and not wreck['parked'], wreck)
            page.wait_for_function('__neon.busy === "walkout"', timeout=15000)
            run('cakeTest.finishPickup()')
            check('respawn keeps the mission and rim offset', run('cakeTest.offsets()') == wreck['offset'])
            run("cakeTest.drive('sedan', -1009, -118).idx")
            mirror.wait_for(state='visible')
            check('portrait touch replacement shows the translated mirror and needs a new stop', run("""() => {
                const {disc, offsets} = cakeTest;
                const box = document.getElementById('cakemirror').getBoundingClientRect();
                const buttons = document.getElementById('tbtns').getBoundingClientRect();
                const objective = document.getElementById('obj').getBoundingClientRect();
                return !disc().parked && offsets()[1] === .16 && box.bottom < buttons.top &&
                       box.left > objective.right && document.querySelector('#cakemirror figcaption').textContent === '蛋糕后视镜';
            }"""))
            settle_and_check('糖霜乱了', 300, touch=True)
            after = run("""() => {
                const {g, d} = cakeTest;
                return {story: g.save.story, side: [...g.save.side], perks: [...g.save.perks], jobs: g.stats.jobs,
                        placement: [d.footprints().bad, d.propsOnRoad(), d.doorCheck(), d.beachCheck(), d.parkedCheck().bad]};
            }""")
            check('repeatable stats advance without changing story, side jobs or perks',
                  after == {**history, 'jobs': history['jobs'] + 4, 'placement': [[]] * 5}, after)
            check('all five placement checks are clean', after['placement'] == [[]] * 5, after['placement'])
            check('no page errors', not errors, errors)
        finally:
            browser.close()
    print(f'SUMMARY {sum(results)} / {len(results)}', flush=True)
    raise SystemExit(0 if all(results) else 1)


if __name__ == '__main__':
    main()
