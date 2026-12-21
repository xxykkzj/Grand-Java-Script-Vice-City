"""Protect Tidewell Key shops, tower, wildlife lifetime, and the three-job story chain."""

from common import run_cases, wait_world
from smoke import enter, run


# Counters, tower, repair, seat, and live wildlife
def tidewell(page, check):
    js = page.evaluate
    page.wait_for_function('!__neon.busy && !__neon.rules.walking')
    js("""() => {
        const g = __neon;
        g.env.speed = 0;
        g.env.target = null;
        g.env.ffRate = null;
    }""")

    def foot(x, y, z):
        js("""([x, y, z]) => {
            const g = __neon;
            g.debug.leave();
            g.act.reset();
            g.debug.foot(x, y, z);
            g.player.floor = y;
            g.player.onGround = true;
            g.cam.snap(g.player.pos);
        }""", [x, y, z])

    def tap(label):
        button = page.locator(f'#tbtns button[aria-label="{label}"]')
        button.wait_for(state='visible', timeout=15000)
        button.evaluate("""el => {
            el.dispatchEvent(new PointerEvent('pointerdown'));
            el.dispatchEvent(new PointerEvent('pointerup'));
        }""")

    foot(-550, 0, 392)
    page.keyboard.press('KeyE')
    check('yard opens and quotes the berth repair', js("""() => [
        __neon.places.shop, document.querySelector('#shopl li').textContent.includes('$75')
    ]"""), ['twYard', True])
    page.keyboard.press('Escape')

    foot(-474, 0, 385)
    js("() => { __neon.health = 55; __neon.touch.setMode('touch'); }")
    cash = js('__neon.money')
    tap('ORDER')
    check('touch opens the fish exchange', js('__neon.places.shop'), 'twMarket')
    page.locator('#shop [data-k="Enter"]').click()
    check('fish plate charges once and uses the shared meal system',
          js('[__neon.money, __neon.health, __neon.venues.stats.meals]'), [cash - 12, 80, 1])
    page.locator('#shop [data-k="Escape"]').click()

    foot(-336, 0, 404)
    check('burger window also takes walk-up orders', js("""() => {
        const g = __neon;
        g.debug.key('KeyE');
        const shop = g.places.shop;
        g.places.closeShop();
        return shop;
    }"""), 'twWindow')
    check('moving car cannot use the burger window', js("""() => {
        const g = __neon, d = g.debug, car = d.car(d.asType('sedan', -336, 405));
        d.drive(car);
        car.vz = 3;
        const blocked = !g.tidewell.eHint();
        car.vz = 0;
        return blocked;
    }"""))
    tap('ORDER')
    check('touch orders from the stopped car', js('[__neon.places.shop, __neon.vehicle?.kind]'), ['twWindow', 'car'])
    page.locator('#shop [data-k="Enter"]').click()
    check('drive-through meal charges once and caps health',
          js('[__neon.money, __neon.health, __neon.venues.stats.meals]'), [cash - 26, 100, 2])
    page.locator('#shop [data-k="Escape"]').click()

    foot(-401, 0, 458)
    js('() => { __neon.env.tod = 22; __neon.env.day = 3; }')
    tap('WAKE-UP CALL')
    check('First Light opens its outdoor desk', js('[__neon.places.shop, __neon.inside]'), ['twCourt', None])
    page.locator('#shop [data-k="Enter"]').click()
    page.wait_for_function('!__neon.busy && __neon.env.tod < 7', timeout=15000)
    check('wake-up call rolls to dawn without using the Moonlite slot',
          js('[__neon.env.tod, __neon.env.day, __neon.money, !!__neon.save.motel]'),
          [6.1, 4, cash - 26, False])

    foot(-356, 0, 399.5)
    for mode in ('touch', 'keys'):
        js('mode => __neon.touch.setMode(mode)', mode)
        for label, y, z in [('LIFT UP', 18, 390), ('LIFT DOWN', 0, 399.5)]:
            if mode == 'touch':
                tap(label)
            else:
                page.keyboard.press('KeyE')
            page.wait_for_function('y => !__neon.busy && __neon.player.pos.y === y', arg=y)
            check(f'{mode} {label} reaches a grounded landing', js("""() => {
                const g = __neon, p = g.player.pos;
                return [p.toArray(), g.player.onGround, g.L.surf.at(p.x, p.z)];
            }"""), [[-356, y, z], True, y])

    # Exercise the normal skater collision at the slowest allowed frame rate.
    for name, x, z, yaw, jump in [
        ('west', -356, 395, -0.5, False), ('east', -356, 395, 0.5, False),
        ('south', -356, 395, 0, False), ('north-west return', -359, 393, 1, False),
        ('north-east return', -353, 393, 1, False),
        ('south-east corner', -357, 393, 0.25, False), ('south on a hop', -356, 395, 0, True),
    ]:
        foot(x, 18, z)
        check(f'gallery guard holds at {name}', js("""([yaw, jump]) => {
            const g = __neon, p = g.player;
            for (let i = 0; i < 24; i++) {
                p.update(0.05, { move: 1, strafe: 0, sprint: true, jump: jump && i === 0 },
                         yaw * Math.PI, g.vehicles, g.audio);
                if (g.L.surf.at(p.pos.x, p.pos.z, 18.2) !== 18 || p.pos.y < 18) return false;
            }
            return p.onGround;
        }""", [yaw, jump]))
    check('gallery guards leave the square underneath clear', js("""() => {
        const {props} = __neon.L;
        return props.collide({ x: -356, z: 397.84 }, 0.42, 0) === 0;
    }"""))
    js("__neon.touch.setMode('touch')")

    foot(-480, 0, 488)
    tap('SIT')
    check('South Wash uses the sitting activity and faces west', js("""() => [
        __neon.act.mode, __neon.act.seat?.kind, __neon.act.seat?.yaw === -Math.PI / 2
    ]"""), ['sit', 'ground', True])
    tap('SUNSET')
    check('touch queues sunset at 19:30', js('__neon.env.target'), 19.5)
    page.keyboard.press('Digit2')
    check('keyboard can switch to night at 22:00', js('__neon.env.target'), 22)
    tap('GET UP')
    page.wait_for_function('__neon.env.target === null && !__neon.act.mode')
    check('standing releases the clock rate', js('__neon.env.ffRate'), None)
    js("() => { __neon.touch.setMode('keys'); }")

    check('berth repairs only the stopped active boat and charges once', js("""() => {
        const g = __neon, {boats, debug: d} = g;
        boats.gift('runabout');
        boats.gift('airboat');
        boats.debug.helm('runabout');
        const boat = g.vehicle, other = boats.own.airboat, cash = g.money;
        boat.hp = 49;
        other.hp = 39;
        boats.debug.put(-525, 354, 0);
        d.key('KeyF');
        const outside = boat.hp === 49 && g.money === cash;
        boats.debug.put(-509, 354, 0);
        boat.vz = 3;
        d.key('KeyF');
        const moving = boat.hp === 49 && g.money === cash;
        boat.vz = 0;
        const touch = boats.touchButtons().some(([key, label]) => key === 'KeyF' && label === 'REPAIR');
        g.money = 1;
        d.key('KeyF');
        const unaffordable = boat.hp === 49 && g.money === 1;
        g.money = cash;
        d.key('KeyF');
        d.key('KeyF');
        const repaired = boat.hp === boat.maxHp && boat.perf === 1 && g.money === cash - 75 &&
            other.hp === 39 && g.vehicle === boat;
        boats.drop();
        return [outside, moving, touch, unaffordable, repaired];
    }"""), [True] * 5)

    life = js("""() => {
        const g = __neon, d = g.debug, town = g.districts.byName.tidewell, tide = g.tidewell;
        const oldFar = d.view().far;
        d.view(1);
        d.foot(-535, 0, 345);
        function look(x, z, dt) {
            g.camera.position.set(x, 5, z);
            g.districts.update(g.camera);
            tide.updateFauna(dt);
        }
        look(-640, 353, 0);
        const first = tide.fauna;
        const counts = Object.fromEntries(['pelican', 'skimmer', 'hermitCrab'].map(species =>
            [species, first.animals.filter(a => a.species === species).length]));
        const pelican = first.animals.find(a => a.species === 'pelican');
        look(-640, 353, 2);
        const fled = pelican.route === pelican.escape && pelican.y > pelican.home[1];
        const time = pelican.time;
        look(-25, 420, 2);
        const sleeping = tide.fauna === first && first.animals.every(a => a.asleep) &&
            pelican.time === time && first.sightable().length === 0;
        const meshes = town.group.children.filter(m => m.geometry?.getAttribute('aAct'));
        let released = 0;
        meshes.forEach(m => m.geometry.addEventListener('dispose', () => released++));
        look(30, 420, 2);
        const despawn = !tide.fauna && released === 3 && meshes.every(m => !m.parent);
        look(-640, 353, 0);
        const respawn = tide.fauna !== first && tide.fauna?.animals.length === 10;
        d.view(oldFar);
        return [counts, fled, sleeping, despawn, respawn];
    }""")
    check('all three TW7 species spawn', life[0], {'pelican': 2, 'skimmer': 4, 'hermitCrab': 4})
    check('pelicans start their existing escape route', life[1])
    check('distant animals sleep without advancing their route', life[2])
    check('departing releases all three batches and re-entry respawns them', life[3:], [True, True])

    foot(-326, 0, 422)
    perf = js("""() => {
        const g = __neon, d = g.debug, town = g.districts.byName.tidewell;
        const old = d.gfx().level, counts = {};
        const views = {
            east: [-320, 3, 430, -440, 4, 410],
            auction: [-474, 2, 395, -474, 4, 370],
            lagoon: [-666, 3, 397, -550, 6, 390],
            south: [-445, 3, 548, -356, 20, 387],
            tower: [-356, 19.6, 396, -550, 3, 400],
        };
        const render = () => {
            g.renderer.info.reset();
            g.renderer.render(g.scene, g.camera);
            return [g.renderer.info.render.calls, g.renderer.info.render.triangles];
        };
        for (const tier of ['low', 'high']) {
            d.gfx(tier);
            counts[tier] = {};
            for (const [name, view] of Object.entries(views)) {
                d.shot(view);
                g.districts.update(g.camera);
                g.tidewell.updateFauna(0);
                const live = town.group.children.filter(m => m.visible && m.geometry?.getAttribute('aAct'));
                const after = render();
                live.forEach(m => { m.visible = false; });
                const before = render();
                live.forEach(m => { m.visible = true; });
                counts[tier][name] = [before, after];
            }
        }
        d.gfx(old);
        d.shot(null);
        return counts;
    }""")
    for tier, views in perf.items():
        for view, (before, after) in views.items():
            print(f'{tier} {view} calls/triangles {before} -> {after}', flush=True)
            check(f'{tier} {view} wildlife within both 10% limits',
                  all(0 < a <= 1.10 * b for b, a in zip(before, after)))


# Three jobs played through the real counters, routes and camera
DRIVE = """({targets, timed = false}) => {
    const g = __neon, d = g.debug, l = g.lantern.debug, dt = 1/30;
    const lagoon = () => l.state().find(b => b.id === 'lagoon');
    const ctl = {throttle:0, steer:0, hand:false};
    const oldPause = g.paused;
    g.paused = true;
    const hidden = [];
    let elapsed = 0, wait = 0, called = false, open = false, passed = false;
    const rings = [], completed = [];
    let v, marina;
    const report = extra => ({elapsed, wait, open, passed, rings, completed,
        at:v && [v.x,v.z], bridge:lagoon(), marina, ...extra});
    try {
        d.leave();
        // Keep parked scenery and world collision live. Omit moving traffic so the
        // only scheduled obstruction in this replay is the Lagoon lift.
        for (const c of g.vehicles.cars) if (c.traffic && !c.off) { c.off = true; hidden.push(c); }
        const {x,z} = g.player.pos;
        const first = g.gps.test('drive', x, z, ...targets[0]);
        if (!first.ok || first.tail || !first.line[1]) return report({route:first});
        const [nx,nz] = first.line[1];
        v = d.car(d.asType('sedan', x,z,Math.atan2(nx-x,nz-z)));
        v.y = v.gy = g.L.surf.at(v.x, v.z, 99);
        d.drive(v);
        for (const [index, [tx,tz]] of targets.entries()) {
            // Route to each real ring in order. A 2 m finish radius is inside
            // the objective's 3.4 m trigger, even on the last approach.
            const fromMarina = timed && index === 0;
            const route = g.gps.set(tx,tz);
            if (!route.ok || route.tail) return report({route});
            if (fromMarina) {
                g.gps.update(0);
                const line = g.gps.mini.r.pts;
                const office = g.L.venues.boats.b;
                const throughOffice = line.slice(1).some(([ex,ez], i) => {
                    const [sx,sz] = line[i], n = Math.ceil(Math.hypot(ex-sx,ez-sz)*2);
                    for (let j = 0; j <= n; j++) {
                        const f = j / Math.max(1,n);
                        const px = sx + (ex-sx)*f, pz = sz + (ez-sz)*f;
                        if (px > office.x0 && px < office.x1 && pz > office.z0 && pz < office.z1) return true;
                    }
                    return false;
                });
                const {turn} = g.gps.S, {text,chevrons} = g.gps.state();
                const [ex,ez] = line.at(-1);
                marina = {line, throughOffice, turn, text, chevrons, road: first.road,
                    ok: route.mode === 'drive' && !throughOffice && ex === tx && ez === tz &&
                        turn?.right && turn.d < 30 && chevrons > 0};
            }
            const points = g.gps.route.pts.slice(1);
            for (const [px,pz] of points) {
                const last = px === tx && pz === tz;
                let best = Infinity, stalled = 0;
                // Track the two quay corners closely before aiming down the trestle.
                const arrival = last ? 2 : fromMarina ? 1 : 4;
                while (Math.hypot(px-v.x,pz-v.z) > arrival) {
                    const h = l.hit(v.x,v.z);
                    if (timed && h && !called && h.s > lagoon().s + 48 && h.s < lagoon().s + 120) {
                        l.ask('lagoon', 28);
                        called = true;
                    }
                    const b = lagoon();
                    open ||= b.state === 'open';
                    const gap = h ? h.s - b.gates[1] - v.len/2 - 1 : Infinity;
                    const holding = timed && called && !passed && b.gate > .05 && gap < 26;
                    const dist = Math.hypot(px-v.x,pz-v.z), speed = Math.hypot(v.vx,v.vz);
                    if (holding && gap < 3 && speed < .5 && b.lift > .05) wait += dt;
                    if (dist < best - .1 || holding) { best = dist; stalled = 0; }
                    else stalled += dt;
                    if (v.sink || v.wreck || g.vehicle !== v || elapsed > 240 || stalled > 6)
                        return report({stuck:[px,pz], h, speed, sink:!!v.sink});
                    if (timed && h && called && !passed && h.s < b.gates[0]) {
                        if (b.state !== 'closed' || b.broken) return report({crossedEarly:true});
                        passed = true;
                    }
                    const a = Math.atan2(px-v.x,pz-v.z) - v.yaw;
                    const turn = Math.atan2(Math.sin(a), Math.cos(a));
                    const cruise = Math.abs(turn) > .35 ? 5 : dist < 13 ? 7 : 15;
                    const want = holding ? Math.min(cruise, Math.max(0,(gap-1)*.7)) : cruise;
                    ctl.steer = Math.max(-1, Math.min(1, 2.2*turn));
                    ctl.throttle = speed > want + .3 ? -.65 : speed < want ? .85 : 0;
                    g.sinking.update(dt);
                    g.vehicles.update(dt, ctl, g.cam, g.player);
                    g.lantern.update(dt);
                    if (timed) {
                        const active = g.story.active;
                        const {ri, si, t} = active;
                        g.story.update(dt);
                        // At the wheel, Kit's dialogue plays over the radio and
                        // advances immediately, resetting ri for the photo step.
                        if (active.ri > ri || active.si > si) rings.push({index:ri, left:t, elapsed});
                        if (g.busy === 'fail') return report({timedOut:true});
                        if (active.si > si) return report({ok:true});
                    }
                    elapsed += dt;
                }
            }
            completed.push([tx,tz]);
        }
        return report({ok:true});
    } finally {
        g.gps.clear();
        for (const c of hidden) c.off = false;
        g.paused = oldPause;
    }
}"""


def spawn_to_town(page, check):
    js = page.evaluate
    destination = [-320, 430]
    origin = js('__neon.player.pos.toArray()')
    check('new game starts at the original spawn', [round(origin[0]), round(origin[2])], [-10, 67])
    result = js(DRIVE, {'targets': [destination]})
    check('drive from the new-game spawn to Tidewell East Gate', result if not result.get('ok') else True)
    if not result.get('ok'):
        # Preserve independent door coverage from the gate if the approach fails.
        js('([x,z]) => { __neon.debug.leave(); __neon.places.putOutside(x,z); }', destination)
    else:
        js("""() => {
            const g = __neon, {x,z,yaw} = g.vehicle;
            g.debug.leave();
            g.places.putOutside(x + 2*Math.cos(yaw), z - 2*Math.sin(yaw), yaw);
            g.player.onGround = true;
        }""")
    for place in ('twWindow', 'tank lift', 'twCourt', 'twMarket', 'twYard'):
        walk = js("""place => {
            const g = __neon;
            const p = place === 'tank lift' ? {x:-356,z:398} : g.places.byKey(place);
            const nav = g.gps.set(p.x, p.z);
            const path = g.gps.route.pts.slice(1);
            g.gps.clear();
            if (!nav.ok || nav.tail) return {nav};
            const walk = g.debug.walkOut(path);
            // Arrival and the counter interaction are the contract. A smoothed
            // intermediate GPS waypoint can sit closer to a wall than the courier.
            return walk.out.at(-1)?.ok && !walk.wetFrames || walk;
        }""", place)
        check(f'walk to {place} from the previous Tidewell stop', walk)
        if place == 'tank lift':
            check('the tank door offers the gallery lift on arrival',
                  js('__neon.tidewell.eHint()'), ['E', 'take the lift to the gallery'])
            continue
        page.keyboard.press('KeyE')
        check(f'{place} is usable on arrival', js('__neon.places.shop'), place)
        if js('__neon.places.shop'):
            page.keyboard.press('Escape')


def offshore_markers(page, check):
    for marker in ('CORAL REEF MARKER', 'PROP BARGE STERN'):
        result = page.evaluate("""name => {
            const g = __neon, d = g.debug, boats = g.boats, dt = 1/30;
            const target = g.story.J.spot(name);
            if (name === 'CORAL REEF MARKER') {
                const start = g.story.J.spot('CHANNEL BUOY 4');
                boats.gift('runabout');
                boats.debug.helm('runabout');
                boats.debug.put(start.x,start.z,Math.atan2(target.x-start.x,target.z-start.z));
            }
            const v = g.vehicle, nav = g.gps.test('boat', v.x,v.z,target.x,target.z);
            const radius = g.story.J.ringR(target,'route');
            let frames = 0, dist;
            for (; frames < 30*35 && g.vehicle === v; frames++) {
                dist = Math.hypot(target.x-v.x,target.z-v.z);
                if (dist < radius && target.s === 'water' && nav.ok && !nav.tail &&
                    nav.wet === 1 && d.seaFn(v.x,v.z).depth > v.spec.draft) return true;
                const a = Math.atan2(target.x-v.x,target.z-v.z) - v.yaw;
                const steer = Math.max(-1,Math.min(1,2*Math.atan2(Math.sin(a),Math.cos(a))));
                boats.update(dt,{throttle:.8,steer,move:0,strafe:0,up:false});
            }
            return {name,nav,target,dist,frames,at:[v.x,v.z]};
        }""", marker)
        check(f'runabout reaches live story landmark {marker} inside its ring', result)
    page.evaluate("""() => {
        const g = __neon, boats = g.boats;
        boats.drop();
        boats.debug.homeAll();
    }""")


def tidewell_story(page, check):
    page.set_default_timeout(30000)
    js = page.evaluate
    key = page.keyboard.press
    ids = ['tw_reels', 'tw_wake', 'tw_coat']
    prerequisite = ['brass_bell', 'bay_dash']

    def state():
        return js('__neon.debug.jobState()')

    def available():
        return js('ids => __neon.story.J.sideOpen().map(m => m.id).filter(id => ids.includes(id))', ids)

    def step(label, job, index, checkpoint):
        page.wait_for_function('!__neon.busy && !__neon.rules.walking')
        s = state()
        check(label, [s.get('job'), s.get('si'), s.get('cp')], [job, index, checkpoint])

    def foot(x, y, z):
        js("""([x, y, z]) => {
            const g = __neon;
            g.debug.leave();
            g.places.putOutside(x, z, 0, y);
            g.player.onGround = true;
        }""", [x, y, z])

    def at_counter(place):
        foot(*js("""place => {
            const p = __neon.places.byKey(place);
            return [p.x, p.y, p.z];
        }""", place))

    def tap(label):
        button = page.locator(f'#tbtns button[aria-label="{label}"]')
        button.wait_for(state='visible')
        button.evaluate("""el => {
            el.dispatchEvent(new PointerEvent('pointerdown'));
            el.dispatchEvent(new PointerEvent('pointerup'));
        }""")
        # Virtual buttons keep short taps held through the end of the frame.
        page.wait_for_function("!__neon.input.isDown('KeyE', 'KeyB', 'Space')")

    def skip_scene():
        page.wait_for_function('__neon.cut.active')
        js('__neon.debug.skip()')
        page.wait_for_function('!__neon.busy')

    def visit(place, touch=None):
        at_counter(place)
        tap(touch) if touch else key('KeyE')
        skip_scene()

    def paid(ident, cash, reward, done):
        s = state()
        check(f'{ident} pays once and keeps the main chapter',
              [s['job'], s['story'], s['side'], js('__neon.money') - cash],
              [None, 11, prerequisite + done, reward])

    def ring(index):
        foot(*js('i => { const p = __neon.story.active.pts[i]; return [p.x, p.y, p.z]; }', index))
        js('__neon.story.update(0)')

    def photograph(job, index, hour, touch=False):
        js('h => { __neon.env.speed = 0; __neon.debug.time(h); }', hour)
        at, target = js("""() => {
            const {at, tgt} = __neon.story.active;
            return [[at.x, at.y, at.z], [tgt.x, tgt.y, tgt.z]];
        }""")
        pages = js('Object.keys(__neon.save.park.album)')
        before = js('__neon.park.stats.photos')
        foot(*at)
        tap('CAMERA') if touch else key('KeyB')
        check(f'{job} opens handheld camera', js('__neon.park.S.scope?.kind'), 'cam')
        js('([x, y, z]) => __neon.park.debug.aim(x, y, z)', [at[0] + 10, 2, at[2]])
        tap('SNAP') if touch else key('Space')
        check(f'{job} off-target snap keeps the objective',
              [state().get('si'), js('__neon.park.stats.photos') - before], [index, 1])
        js('point => __neon.park.debug.aim(...point)', target)
        tap('SNAP') if touch else key('Space')
        check(f'{job} uses the shared shutter', js('__neon.park.stats.photos') - before, 2)
        skip_scene()
        step(f'{job} framed shot completes the photo step', job, index + 1, index)
        check(f'{job} lowers the camera', js('__neon.park.camOn'), False)
        check(f'{job} requires no album page', js('Object.keys(__neon.save.park.album)'), pages)

    spawn_to_town(page, check)
    offshore_markers(page, check)
    check('Tidewell jobs are locked before the regatta', available(), [])
    js("""() => {
        const g = __neon;
        g.debug.chapter(11);
        g.save.side.push('brass_bell', 'bay_dash');
        g.env.speed = 0;
        g.env.setWeather('clear');
        g.debug.time(12);
    }""")
    check('the regatta unlocks Rudy first', available(), ids[:1])
    cash = js('__neon.money')
    enter(page, 'bait')
    step('Rudy introduces the launch tape', ids[0], 0, 0)
    enter(page, 'boats')
    step('Marisol starts the road leg', ids[0], 1, 1)
    check('road leg starts with a 240-second budget', 237 < state()['t'] <= 240)
    js('__neon.story.update(__neon.story.active.t + 1)')
    check('elapsed timer shows the fail card', js('__neon.busy'), 'fail')
    key('Enter')
    step('Enter retries the road leg from Marisol', ids[0], 1, 1)
    check('road retry rewinds the route', state()['ri'], 0)
    ring(0)
    check('Sawgrass ring records progress before reload', state()['ri'], 1)
    js('() => { __neon.debug.time(23); __neon.persist(); }')
    page.reload(timeout=180000)
    page.wait_for_function("""window.__neon?.debug && !document.querySelector('#go').disabled
                           && document.querySelector('#go').offsetParent""", timeout=180000)
    js("document.querySelector('#go').click()")
    wait_world(page)
    page.wait_for_function("__neon.story.active?.m.id === 'tw_reels'")
    step('Continue restores the active road checkpoint after hours', ids[0], 1, 1)
    check('Continue restores outside the offer window', [available(), js('__neon.env.tod >= 18')], [[], True])
    check('Continue keeps the next ring and its bonus', [state()['ri'], state()['t'] > 240], [1, True])
    js('__neon.story.update(__neon.story.active.t + 1)')
    key('Enter')
    step('retry after Continue starts the full drive at Marisol again', ids[0], 1, 1)
    targets = js('__neon.story.active.pts.map(p => [p.x,p.z])')
    road = js(DRIVE, {'targets': targets, 'timed': True})
    print('Timed road leg', road, flush=True)
    marina = road.get('marina') or {}
    check('Marisol checkpoint GPS line and guidance follow the quay around the office',
          True if marina.get('ok') else road)
    check('the raised Lagoon lift holds the sedan before releasing the road leg',
          road['open'] and road['wait'] >= 2 and road['passed'])
    check('drive all three road rings with time to spare after the lift delay',
          [r['index'] for r in road['rings']] == [0, 1, 2]
          and all(r['left'] > 0 for r in road['rings']) and road['elapsed'] < 240)
    if state()['si'] == 1 and not js('__neon.cut.active'):
        # Keep the independent photo and counter checks runnable when driving fails.
        if js("__neon.busy === 'fail'"):
            key('Enter')
            step('retry restores the road checkpoint after the drive failure', ids[0], 1, 1)
        for index in range(state()['ri'], 3):
            ring(index)
    if js('__neon.cut.active'):
        skip_scene()
    step('Kit sends Skye to the inlet', ids[0], 2, 2)
    photograph(ids[0], 2, 23)
    visit('twMarket')
    paid(ids[0], cash, 900, ids[:1])
    check('Rudy remembers the auction', js("__neon.story.barkPool('bait').length"), 4)
    check('the completed late visit leaves the next offer closed', available(), [])
    js('__neon.debug.time(12)')
    check('Dot Pike is the next giver', available(), ids[1:2])

    cash = js('__neon.money')
    visit('twMarket')
    step('Dot Pike sends Skye to First Light', ids[1], 0, 0)
    visit('twCourt')
    step('Nell arms the wake-up test at First Light', ids[1], 1, 0)
    check('dawn objective points to the actual desk', js('__neon.story.starState().target'), [-401, 458])
    foot(-376, 0, 457)
    js('__neon.debug.time(6.1); __neon.story.update(0)')
    check('dawn away from the desk keeps the wait active', state()['si'], 1)
    js('__neon.debug.time(12)')
    at_counter('twCourt')
    key('KeyE')
    check('First Light offers the town wake-up call', js('__neon.places.shop'), 'twCourt')
    key('Enter')
    skip_scene()
    step('the alarm advances to the burger window checkpoint', ids[1], 2, 2)
    js("__neon.story.fail('OUT OF TIME')")
    key('Enter')
    step('restart skips the completed dawn wait', ids[1], 2, 2)
    check('restart puts Skye outside First Light', js("""() => {
        const g = __neon, p = g.places.byKey('twCourt'), f = g.player.pos;
        return Math.hypot(f.x - p.x, f.z - p.z) < 5;
    }"""))
    js("__neon.touch.setMode('touch')")
    visit('twWindow', 'ORDER')
    step('Nell finds the launch tape at the window', ids[1], 3, 2)
    visit('twMarket', 'ORDER')
    paid(ids[1], cash, 500, ids[:2])
    check('the fish exchange and court each gain two memories',
          js("['twMarket','twCourt'].map(k => __neon.story.barkPool(k).length)"), [2, 2])
    check('Kit is the final giver', available(), ids[2:])

    cash = js('__neon.money')
    visit('twYard', 'REPAIRS')
    visit('twMarket', 'ORDER')
    step('the colour card points to the breezeway', ids[2], 1, 1)
    photograph(ids[2], 1, 12, touch=True)
    visit('twYard', 'REPAIRS')
    paid(ids[2], cash, 700, ids)
    check('closed chain offers no repeat reward', available(), [])
    check('Kit remembers the paint', js("__neon.story.barkPool('twYard').length"), 2)
    at_counter('twYard')
    tap('REPAIRS')
    check('the yard returns to its regular service', js('__neon.places.shop'), 'twYard')
    key('Escape')

    perf = js("""() => {
        const g = __neon, d = g.debug, old = d.gfx().level;
        const views = {
            yard: [-550, 3, 397, -544, 3, 379],
            inlet: [-520, 2, 367, -523, 2.24, 372.17],
            exchange: [-474, 3, 394, -474, 3, 378],
            court: [-401, 3, 450, -401, 3, 465],
        };
        function render() {
            g.renderer.info.reset();
            g.renderer.render(g.scene, g.camera);
            return [g.renderer.info.render.calls, g.renderer.info.render.triangles];
        }
        const rows = [];
        for (const tier of ['low', 'high']) {
            d.gfx(tier);
            for (const [name, view] of Object.entries(views)) {
                g.places.putOutside(view[0], view[2]);
                g.story.update(0);
                d.shot(view);
                g.districts.update(g.camera);
                const {npcs, P} = g.story.J;
                const added = [npcs.KIT?.g, npcs.PIKE?.g, npcs.NELL?.g, P.pennyWhistle].filter(o => o?.visible);
                const after = render();
                added.forEach(o => { o.visible = false; });
                const before = render();
                added.forEach(o => { o.visible = true; });
                rows.push([tier, name, before, after]);
            }
        }
        d.gfx(old);
        d.shot(null);
        return rows;
    }""")
    for tier, view, before, after in perf:
        print(f'{tier} {view} calls/triangles {before} -> {after}', flush=True)
        check(f'{tier} {view} geometry within both 10% limits',
              all(b <= a <= 1.10 * b for b, a in zip(before, after)) and before != after)


if __name__ == '__main__':
    run_cases(
        ('town', lambda _: run(tidewell)),
        ('story', lambda _: run(tidewell_story)),
    )
