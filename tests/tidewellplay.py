"""TW9. Use Tidewell's public interactions and check its live wildlife."""
from smoke import run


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
    tap('LIFT UP')
    page.wait_for_function('!__neon.busy && __neon.player.pos.y === 18')
    check('gallery arrival is on the registered deck', js("""() => {
        const g = __neon, p = g.player.pos;
        return [p.toArray(), g.player.onGround, g.L.surf.at(p.x, p.z, 18.2)];
    }"""), [[-356, 18, 396], True, 18])
    tap('LIFT DOWN')
    page.wait_for_function('!__neon.busy && __neon.player.pos.y === 0')
    check('gallery lift returns clear of the upper surface',
          js('[__neon.player.pos.toArray(), __neon.L.surf.at(-356, 399.5)]'),
          [[-356, 0, 399.5], 0])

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


if __name__ == '__main__':
    run(tidewell)
