"""Protect Palisade Heights shops, four side jobs, hillclimb, and wildlife photography."""
import json
import sys

from common import boot, reload_fresh_game, run_cases, sync_playwright
from smoke import enter, run


# Gate planes and the normal Villa Sol shops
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

    # T-025b: Starlite Drive-In film, E to watch, driveInVisits persistence, stop on drive-away and exit
    js("""() => {
        const g = __neon, d = g.debug;
        const car = d.car(d.asType('sedan', 574, 27, Math.PI));
        car.y = car.gy = 14; car.vx = car.vz = 0;
        d.drive(car);
        g.palisade.update(1 / 30);
    }""")
    check('parked in Drive-In bay offers watch prompt', js('__neon.palisade.driveIn.canWatch'), True)
    page.keyboard.press('KeyE')
    page.wait_for_function('__neon.palisade.watching', timeout=30000)
    check('E starts Drive-In film, increments driveInVisits and persists', js("""() => {
        const g = __neon, before = g.palisade.driveIn.frames;
        for (let i = 0; i < 6; i++) g.palisade.update(1 / 15);
        const slot = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return [g.palisade.watching, g.palisade.driveIn.reel, g.save.palisade.driveInVisits,
                slot?.palisade.driveInVisits, g.palisade.driveIn.frames > before];
    }"""), [True, 'neon_drifter', 1, 1, True])
    page.keyboard.press('Digit2')
    check('number keys switch original Drive-In reels', js('__neon.palisade.driveIn.reel'), 'laser_reef')
    check('driving away stops Drive-In playback', js("""() => {
        const g = __neon, v = g.vehicle;
        let stopped = false;
        for (let i = 0; i < 45; i++) {
            g.vehicles.update(1 / 30, { throttle: 1, steer: 0, hand: false }, g.cam, g.player);
            g.palisade.update(1 / 30);
            if (!g.palisade.watching) stopped = true;
        }
        return [g.palisade.watching, stopped, Math.hypot(v.x - 574, v.z - 27) > 3];
    }"""), [False, True, True])
    js("""() => {
        const g = __neon, v = g.vehicle;
        Object.assign(v, { x: 596, y: 14, gy: 14, z: 53, yaw: Math.PI, vx: 0, vz: 0, vy: 0, air: false });
        g.palisade.update(1 / 30);
    }""")
    page.keyboard.press('KeyE')
    page.wait_for_function('__neon.palisade.watching', timeout=30000)
    check('second Drive-In visit increments count and persists', js("""() => {
        const slot = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return [__neon.save.palisade.driveInVisits, slot?.palisade.driveInVisits];
    }"""), [2, 2])
    page.keyboard.press('KeyE')
    check('E stops playback without trapping player in car', js('[__neon.palisade.watching, !!__neon.vehicle]'), [False, True])
    page.keyboard.press('KeyE')
    check('second E exits car cleanly', js('[__neon.palisade.watching, !__neon.vehicle]'), [False, True])
    # Also verify exiting the car directly while watching stops playback
    js("""() => {
        const g = __neon, d = g.debug;
        const car = d.car(d.asType('sedan', 562, 27, Math.PI));
        car.y = car.gy = 14; car.vx = car.vz = 0;
        d.drive(car);
        g.palisade.update(1 / 30);
    }""")
    page.keyboard.press('KeyE')
    page.wait_for_function('__neon.palisade.watching', timeout=30000)
    check('leaving the vehicle while watching stops Drive-In playback', js("""() => {
        const g = __neon;
        g.debug.leave();
        g.palisade.update(1 / 30);
        return [g.palisade.watching, g.save.palisade.driveInVisits];
    }"""), [False, 3])

    # T-025b: Three Palisade stunt jumps launch cleanly and record unique IDs in save.stunts
    stunt_res = js("""() => {
        const g = __neon, d = g.debug, dt = 1 / 30;
        const ids = [['canyonLeap', 24], ['coveSplash', 22], ['summitKicker', 23]];
        const out = [];
        for (const [id, sp] of ids) {
            d.leave();
            const car = d.car(d.asType('sedan', 505, 53, 0));
            d.drive(car);
            g.stunts.line(id, sp);
            g.stunts.stats.last = null;
            for (let i = 0; i < 240 && !g.stunts.stats.last; i++) {
                g.vehicles.update(dt, { throttle: 1, steer: 0, hand: false }, g.cam, g.player);
                g.sinking.update(dt);
                g.stunts.update(dt);
            }
            out.push({ id, last: g.stunts.stats.last, y: +car.y.toFixed(1), saved: g.save.stunts.includes(id) });
        }
        const slot = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return { out, unique: new Set(g.save.stunts).size === g.save.stunts.length,
                 disk: ids.every(([id]) => slot?.stunts?.includes(id)), total: g.stunts.total };
    }""")
    check('all three Palisade stunt jumps land clean and record unique IDs',
          all(r['last'] and r['last']['clean'] and r['saved'] for r in stunt_res['out'])
          and stunt_res['out'][0]['y'] >= 13.5 and stunt_res['out'][2]['y'] >= 13.5
          and stunt_res['unique'] and stunt_res['disk'] and stunt_res['total'] == 12,
          True)


# Four side jobs
def jobs(page, check):
    page.set_default_timeout(90000)
    js = page.evaluate
    ids = ['palisade_signal', 'reel_runaway', 'cliffside_rush', 'starlite_premiere']
    perks = ['wave86_sunset', 'drivein_snacks', 'villasol15', 'starlite_jacket']

    def available():
        return js('ids => __neon.story.J.sideOpen().map(m => m.id).filter(id => ids.includes(id))', ids)

    def state():
        return js('__neon.debug.jobState()')

    def settle():
        js("""() => {
            const g = __neon;
            if (g.cut.active) g.debug.skip();
            for (let i = 0; g.rules.walking && i < 100; i++) g.rules.update(1/30);
        }""")
        page.wait_for_function('!__neon.busy && !__neon.cut.active')

    def start(i, giver):
        check(ids[i] + ' is the only open Palisade job', available(), [ids[i]])
        money = js('__neon.money')
        enter(page, giver)
        j = state()
        check(giver + ' starts ' + ids[i], [j['job'], j['si'], j['cp']], [ids[i], 0, 0])
        return money

    def step(si, kind, cp=None):
        settle()
        j = state()
        check(f'{kind} checkpoint {si}', [j['si'], j['type'], j['cp']], [si, kind, si if cp is None else cp])

    def paid(i, money, reward):
        settle()
        j = state()
        check(ids[i] + ' complete', [j['job'], j['story'], j['side']], [None, 11, ids[:i + 1]])
        check('payment after expenses', js('__neon.money') - money, reward)
        check('perk ' + perks[i], perks[i] in j['perks'])

    def rings(n):
        # Sample each ring in order in one JS turn, including vertical tolerance.
        got = js("""() => {
            const g = __neon, a = g.story.active, start = a.si, seen = [];
            for (const [i, p] of a.pts.entries()) {
                if (g.vehicle) Object.assign(g.vehicle, {x:p.x, y:p.y, z:p.z});
                else g.debug.foot(p.x, p.y, p.z);
                g.story.update(1/30);
                seen.push(a.si === start ? a.ri : i + 1);
            }
            return seen;
        }""")
        if n > 1:
            check(f'{n} ordered rings', got, list(range(1, n + 1)))

    def photo():
        result = js("""() => {
            const g = __neon, a = g.story.active, p = a.at, t = a.tgt, before = g.story.J.stats.photos;
            g.debug.foot(p.x, p.y, p.z);
            g.camera.position.set(p.x, p.y + 2, p.z);
            g.camera.lookAt(t.x, t.y, t.z);
            g.camera.updateMatrixWorld();
            for (let i = 0; i < 36 && before === g.story.J.stats.photos; i++) g.story.update(1/30);
            return before < g.story.J.stats.photos || a.why;
        }""")
        check('hold a clear frame', result)

    def premiere_frame(hour, z, aim_at_screen):
        return js("""([hour, z, aimAtScreen]) => {
            const g = __neon, a = g.story.active, t = a.tgt, photos = g.story.J.stats.photos;
            g.debug.foot(t.x, a.at.y, z);
            g.debug.time(hour);
            while (!g.cam.first) g.cam.cycleView();
            g.cam.setFollow('manual');
            g.cam.yaw = (z > t.z ? Math.PI : 0) + (aimAtScreen ? 0 : Math.PI / 2);
            for (let i = 0; i < 36 && g.story.active === a && photos === g.story.J.stats.photos; i++) {
                const f = g.focus();
                g.cam.update(1/30, g.input, g.mode, f, g.heading(), 0, g.fx, g.player.phase, g);
                const c = g.camera.position;
                g.cam.pitch = 0.2 - Math.atan2(t.y - c.y, Math.hypot(t.x - c.x, t.z - c.z));
                g.camera.updateMatrixWorld();
                g.story.update(1/30);
            }
            return [g.story.J.stats.photos - photos, g.story.active?.si, a.why];
        }""", [hour, z, aim_at_screen])

    js('__neon.debug.chapter(10)')
    check('locked before the finale', available(), [])
    js('__neon.debug.chapter(11)')
    for place, actor in [('drivein', 'MILO'), ('observatory', 'ROXY'), ('carmen', 'CARMEN')]:
        check(actor + ' at ' + place, js("""([place, actor]) => {
            const g = __neon, p = g.places.byKey(place);
            g.debug.foot(p.x + 6, p.y, p.z);
            g.story.update(0);
            const n = g.story.J.npcs[actor];
            return !!n?.g.visible && n.g.position.distanceTo(g.player.pos) < 10 && n.y === p.y;
        }""", [place, actor]))
    cash = start(0, 'club')
    rings(5)
    step(1, 'photo')
    photo()
    step(2, 'follow')
    check('retry starts on the terrace', js("""() => {
        const g = __neon;
        g.debug.retry();
        return g.player.pos.y === 14 && g.story.active.car.y === 14;
    }"""))
    check('van descends to the jetty', js("""() => {
        const g = __neon, a = g.story.active, c = a.car;
        for (let i = 0; i < 3000 && !a.arrived && !g.busy; i++) {
            g.debug.foot(c.x + 22, c.y, c.z);
            g.story.update(1/30);
        }
        return !!a.arrived && c.type === 'van' && c.y === 0 && c.x === 540;
    }"""))
    step(3, 'drop', 2)
    rings(1)
    paid(0, cash, 1000)

    cash = start(1, 'drivein')
    rings(1)
    settle()
    page.wait_for_function('__neon.vehicle?.boat && !__neon.busy')
    step(1, 'boat_route')
    check('South Cove loan', js("__neon.vehicle.type === 'jetski' && Math.abs(__neon.vehicle.x - 540) < 3"))
    rings(5)
    step(2, 'buy')
    check('ashore at South Cove', js('!__neon.vehicle && __neon.player.pos.z === 170'))
    enter(page, 'arms')
    js("""() => {
        const g = __neon;
        g.places.openShop('arms');
        g.places.choose(document.querySelectorAll('#shopl li').length - 1);
    }""")
    step(3, 'drop')
    js('__neon.debug.retry()')
    check('retry keeps bulb', js('__neon.money'), cash - 40)
    rings(1)
    paid(1, cash, 1060)

    check('delivery leaves the kiosk closed', js('!__neon.places.shop'))
    js('__neon.places.putOutside(-10, 67)')
    page.wait_for_function('!__neon.saves.unsafe()')
    check('save between jobs', js('__neon.saves.manual().ok'))
    page.reload(timeout=180000)
    page.wait_for_function('window.__neon?.debug && !document.querySelector("#go").disabled && document.querySelector("#go").offsetParent', timeout=180000)
    js('document.querySelector("#go").click()')
    check('Continue restored the world', js('!!__neon.saves.stats.restored'))
    check('completed pair survives Continue', state()['side'], ids[:2])
    js("__neon.debug.warp('drivein')")
    page.wait_for_function("__neon.places.shop === 'drivein'")
    check('Milo serves free popcorn', js("""() => {
        const g = __neon, cash = g.money;
        g.health = 60; g.places.choose(0); g.places.closeShop();
        return g.money === cash && g.health === 78;
    }"""))
    cash = start(2, 'observatory')
    rings(1)
    step(1, 'route')
    js("""() => {
        const g = __neon;
        g.debug.foot(737, 30, -15);
        g.debug.interact();
    }""")
    check('board summit helicopter', js('__neon.vehicle?.kind'), 'heli')
    rings(4)
    step(2, 'mount')
    js("""() => {
        const g = __neon;
        g.debug.retry();
        const b = g.story.active.bike;
        g.debug.foot(b.x + 1, b.y, b.z);
        g.debug.interact();
        g.story.update(1/30);
    }""")
    step(3, 'route', 2)
    check('summit scooter', js("__neon.vehicle === __neon.story.active.bike && __neon.vehicle.y > 28"))
    rings(5)
    paid(2, cash, 1300)
    check('Villa Sol discount', js("""() => {
        const h = __neon.homes;
        return h.priceOf(h.menu('listings_realty').items().find(o => o.home.id === 'villasol').home);
    }"""), 23800)
    js("""() => {
        const g = __neon;
        g.debug.leave(); g.debug.time(12); g.env.speed = 0;
    }""")
    cash = start(3, 'drivein')
    step(0, 'wait_until')
    js('__neon.debug.time(22)')
    page.wait_for_function('__neon.story.active.si === 1')
    step(1, 'visit')
    enter(page, 'bar')
    step(2, 'route')
    rings(4)
    step(3, 'photo')
    check('front of screen at noon stays on the photo step',
          premiere_frame(12, 48, True), [0, 3, 'WAIT FOR NIGHTFALL'])
    check('back of screen at night stays on the photo step',
          premiere_frame(22, 10, True), [0, 3, 'MOVE IN FRONT OF THE SCREEN'])
    check('looking away at night stays on the photo step',
          premiere_frame(22, 48, False), [0, 3, 'FRAME IT IN THE YELLOW BOX'])
    check('missed frames leave the jacket locked', js('!!__neon.save.gift.starlite'), False)
    check('night shot of the screen through the player camera', premiere_frame(22, 48, True)[0], 1)
    paid(3, cash, 1600)
    check('jacket at Zigzag', js('__neon.save.gift.starlite'))
    check('no repeats', available(), [])
    js("__neon.debug.warp('observatory')")
    page.wait_for_function('__neon.sunsetCruiser', timeout=15000)
    check('Roxy and Carmen remember', js("__neon.story.barkPool('observatory').length + __neon.story.barkPool('carmen').length"), 5)


# Wildlife reactions, photography, album, filter, and badge
results = []
def check(name, value):
    results.append(bool(value))
    print(('PASS ' if value else 'FAIL ') + name, flush=True)


def fauna_case(_argv):
    with sync_playwright() as p:
        browser, page, errors = boot(p)
        J = page.evaluate
        # Pause the render loop; deterministic steps still use the production behaviour and camera.
        J('''() => { const g=__neon; g.paused=true; g.busy=null; g.vehicle=null;
      g.inside=null; g.player.pos.set(540,0,170); g.camera.position.set(540,3,170);
      g.palisadeWorld.group.visible=true; g.env.tod=19.2; g.palisadeFauna.update(0); }''')
        for sp in ['osprey','falcon','iguana','tortoise','monarch','swallow','dolphin']:
            result = J('''sp => { const g=__neon, f=g.palisadeFauna;
          g.player.pos.set(0,0,0); f.seek(sp,0);
          const a=f.animals.find(a=>a.species===sp), count=f.animals.length;
          g.camera.position.set(a.x,a.y+3,a.z+8); g.player.pos.set(a.x,a.y,a.z);
          f.update(0.1); const escaped=a.fear>0 && ['flee','drop','tucked','swimOff'].includes(a.st);
          // Shoot through the subject with the production target query (no forced vehicle target).
          g.combat.giveAll(); g.combat.set(Object.values(g.combat.BYID).find(w=>w.kind==='beam').id); g.camera.lookAt(a.x,a.y,a.z);
          const fired=g.combat.fireAt(null);
          const safe=fired && !('health' in a) && !('hp' in a) && f.animals.length===count;
          return {spawn:!!a,escaped,safe}; }''', sp)
            for k, v in result.items(): check(sp + ' ' + k, v)
        # Each fixture selects a natural cycle time; no page grant or artificial action tags.
        shots = [
            ('dive','osprey',26,12,(540,0,170)),
            ('nest','osprey',0,12,(706,30,-63)),
            ('stoop','falcon',16,12,(522,14,-108)),
            ('sun','iguana',0,12,(534,14,10)),
            ('tuck','tortoise',0,12,(680,30,-108)),
            ('swirl','monarch',0,12,(612,14,121)),
            ('flock','swallow',0,19.2,(522,14,-108)),
            ('pod','dolphin',0,12,(540,0,170)),
        ]
        for ident, sp, t, hour, pos in shots:
            result = J('''q => { const g=__neon, f=g.palisadeFauna, d=g.park.debug;
          g.park.drop(); g.busy=null; g.env.tod=q.hour; g.player.pos.set(0,0,0);
          f.seek(q.sp,q.t); const a=f.animals.find(a=>a.species===q.sp);
          if(q.sp==='tortoise') {g.player.pos.set(a.x,a.y,a.z); g.camera.position.copy(g.player.pos); f.update(0.01);}
          g.player.pos.set(...q.pos); g.player.vel.set(0,0,0); g.swim.wet=false;
          d.key('KeyB'); d.zoom(12); d.aim(a.x,a.y+0.2,a.z);
          // Zoom is damped from 62 degrees; a paused loop must still advance the lens.
          // The distant falcon is too small after only aim()'s single 1/30 s update.
          if(q.id==='stoop') for(let i=0;i<30;i++) g.park.camUpdate(1/30);
          const framed=d.frame().page, fov=g.camera.fov;
          const before=g.money; d.snap(); const after=g.money; d.snap();
          return {got:!!g.save.park.album['pal_'+q.id],once:g.money===after && after>before,framed,fov};
        }''', {'id': ident, 'sp': sp, 't': t, 'hour': hour, 'pos': pos})
            check('page '+ident, result['got']); check('reward once '+ident, result['once'])
            if ident == 'stoop':
                check('stoop framed at normal camera zoom', result['framed'] == 'pal_stoop' and 12 <= result['fov'] < 12.01)
        vistas = [
            ('sunset',18.5,(701.8,33.2,-40),(300,32,-40)),
            ('cinema',22,(686,30,-108),(585,22,14)),
            ('bridge',12,(522,14,-108),(380,8,53)),
            ('skyline',12,(786,29,45),(400,45,20)),
        ]
        def shoot_vista(vista):
            ident, hour, pos, aim = vista
            return J('''q => {const g=__neon,d=g.park.debug; g.park.drop();g.busy=null;
          g.env.tod=q.hour;g.player.pos.set(...q.pos);d.key('KeyB');d.zoom(30);d.aim(...q.aim);
          d.snap();return !!g.save.park.album['pal_'+q.id];}''', dict(id=ident,hour=hour,pos=pos,aim=aim))
        for vista in vistas:
            check('vista '+vista[0], shoot_vista(vista))
        check('chapter badge', J("__neon.save.park.badges.includes('Palisade Naturalist')"))
        check('chapter unlocks and announces Instant', J("""() =>
        __neon.save.park.filters.includes('instant') &&
        document.querySelector('#toast small').textContent.includes('PHOTO FILTER: INSTANT (F IN THE ALBUM)')
    """))
        # Retake the last page with the filter already unlocked, as after the Sawgrass reward.
        J("""() => {
        const park = __neon.save.park;
        delete park.album.pal_skyline;
        park.badges.splice(park.badges.indexOf('Palisade Naturalist'), 1);
    }""")
        check('chapter can finish with Instant already unlocked', shoot_vista(vistas[-1]))
        check('chapter still pays and skips duplicate filter copy', J("""() => {
        const park = __neon.save.park, prize = document.querySelector('#toast small').textContent;
        return park.filters.filter(id => id === 'instant').length === 1 &&
            park.badges.includes('Palisade Naturalist') && prize === '+$1,500 · BADGE: PALISADE NATURALIST';
    }"""))
        J('__neon.persist()')
        page.reload(); page.wait_for_function('window.__neon && window.__neon.debug', timeout=180000)
        check('chapter survives reload', J("Object.keys(__neon.save.park.album).filter(k=>k.startsWith('pal_')).length===12"))
        check('no page errors', not errors)
        browser.close()
    print(f'{sum(results)} passed, {len(results)-sum(results)} failed')
    sys.exit(0 if all(results) else 1)


# Free-roam and story approaches to the hillclimb
TRIAL_APPROACH = """job => {
    const g=__neon, d=g.debug, a=g.palisade, dt=1/30;
    d.leave();
    const v=d.car(d.asType('sedan',465,53,Math.PI/2));
    d.drive(v);
    if(job) d.job('fizz',1);
    const route=[[494,53],[505,62],[505,115]];
    let accidental=false;
    for(const [x,z] of route) {
        for(let i=0;i<300 && Math.hypot(x-v.x,z-v.z)>4;i++) {
            const turn=Math.atan2(x-v.x,z-v.z)-v.yaw;
            const steer=Math.max(-1,Math.min(1,Math.atan2(Math.sin(turn),Math.cos(turn))*2));
            const throttle=Math.hypot(v.vx,v.vz)<9?1:0;
            g.vehicles.update(dt,{throttle,steer,hand:false},g.cam,g.player);
            a.update(dt); accidental ||= !!a.trial;
        }
    }
    const cove=Math.hypot(v.x-505,v.z-115)<6;
    d.put(v,505,51,Math.PI);
    for(let i=0;i<90 && v.z>32;i++) {
        g.vehicles.update(dt,{throttle:1,steer:0,hand:false},g.cam,g.player);
        a.update(dt);
    }
    const active=!!a.trial;
    g.persist();
    return [cove,accidental,v.z<40,!!g.story.active,active];
}"""


def trial_approach(page, check):
    js = page.evaluate
    for job in (True, False):
        reload_fresh_game(page)
        check(f'cove through route and uphill start (job={job})', js(TRIAL_APPROACH, job),
              [True,False,True,job,not job])
        reload_fresh_game(page)
        check('giver returns without a timer or unfinished record', js("""() => {
            const g=__neon;
            return !g.story.active && !!g.story.next() && !!g.debug.star().target &&
                !g.palisade.trial && document.querySelector('#palisadeTimer').hidden &&
                !g.save.palisade.best.hillclimb;
        }"""))


# Low-rate wildlife visibility, escape, and allocation reuse
LENS = """hz => {
    const g=__neon, f=g.palisadeFauna, B=g.boats.debug, dt=1/hz;
    g.debug.leave(); B.rent(0); B.put(540,170,0);
    g.palisadeWorld.group.visible=true;
    g.camera.position.set(540,2,170);
    const a=f.animals.find(a=>a.species==='osprey'), act=a.act, tags=a.tags;
    for(let i=0;i<41*hz && Math.abs(a.t%40-28)>dt/2;i++) f.update(dt);
    const live = z => {
        B.put(540,z,0); g.camera.position.set(540,2,z); f.update(dt);
        return [f.meshes.osprey.m.count, f.sightable().filter(o=>o.a===a).length];
    };
    const boundary=[live(248),live(510),live(248)];
    const diving = a.st==='dive';
    const ig=f.animals.find(a=>a.species==='iguana');
    g.camera.position.set(522,16,16);
    B.put(521,10,0); g.vehicle.y=14;
    const distance=()=>Math.hypot(ig.x-521,ig.z-10);
    f.update(dt);
    const start=distance();
    for(let i=0;i<hz;i++) f.update(dt);
    return {boundary, diving, escape:distance()>start+1, reuse:a.act===act && a.tags===tags};
}"""


def wildlife_lens(page, check):
    js = page.evaluate
    for hz in (30, 15):
        reload_fresh_game(page)
        lens = js(LENS, hz)
        check(f'{hz} Hz boat lens matches visible dive, disappearance and return',
              [lens['diving'], lens['boundary']], [True, [[1,1],[0,0],[1,1]]])
        for key in ('escape','reuse'):
            check(f'{hz} Hz wildlife {key}', lens[key])


if __name__ == '__main__':
    run_cases(
        ('activities', lambda _: run(palisade)),
        ('jobs', lambda _: run(jobs)),
        ('fauna', fauna_case),
        ('trial-approach', lambda _: run(trial_approach)),
        ('wildlife-lens', lambda _: run(wildlife_lens)),
    )
