"""Palisade's four side jobs. Teleport to objectives, never skip a mission step."""
from smoke import enter, run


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


if __name__ == '__main__':
    run(jobs)
