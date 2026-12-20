"""TW11. Play the job chain through real counters, route rings and camera controls."""
from common import wait_world
from smoke import enter, run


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

    check('Tidewell jobs are locked before the regatta', available(), [])
    js("() => { __neon.debug.chapter(11); __neon.save.side.push('brass_bell', 'bay_dash'); }")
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
    page.reload(timeout=180000)
    page.wait_for_function("""window.__neon?.debug && !document.querySelector('#go').disabled
                           && document.querySelector('#go').offsetParent""", timeout=180000)
    js("document.querySelector('#go').click()")
    wait_world(page)
    page.wait_for_function("__neon.story.active?.m.id === 'tw_reels'")
    step('Continue restores the active road checkpoint', ids[0], 1, 1)
    check('Continue keeps the next ring and its bonus', [state()['ri'], state()['t'] > 240], [1, True])
    ring(1)
    check('West Gate is the second ring', state()['ri'], 2)
    ring(2)
    skip_scene()
    step('Kit sends Skye to the inlet', ids[0], 2, 2)
    photograph(ids[0], 2, 23)
    visit('twMarket')
    paid(ids[0], cash, 900, ids[:1])
    check('Rudy remembers the auction', js("__neon.story.barkPool('bait').length"), 4)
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
    run(tidewell_story)
