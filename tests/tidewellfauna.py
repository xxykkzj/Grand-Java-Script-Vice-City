"""TW10. Exercise the live shared camera, album, map pins and rewards."""
import argparse
from functools import partial

from smoke import run


ANIMAL_PAGES = (
    ('tw_pile', 'pelican', 'pile', 12, (-520, 367)),
    ('tw_preen', 'pelican', 'preen', 12, (-520, 367)),
    ('tw_lift', 'pelican', 'lift', 12, (-520, 367)),
    ('tw_skim', 'skimmer', 'skim', 12, (-480, 488)),
    ('tw_bank', 'skimmer', 'bank', 20, (-480, 488)),
    ('tw_roost', 'skimmer', 'roost', 12, (-480, 488)),
    ('tw_wave', 'hermitCrab', 'wave', 12, (-451, 350)),
    ('tw_hide', 'hermitCrab', 'hide', 12, (-451, 350)),
)
VISTA_PAGES = (
    ('tw_hull', 12, (-520, 367), (-520, 3, 370.5)),
    ('tw_sunset', 19.5, (-480, 488), (-550, 2, 488)),
    ('tw_tank', 22, (-376, 457), (-356, 24, 396)),
    ('tw_lift_view', 12, (-581, 403), (-650, 12, 360)),
)
PAGE_IDS = sorted([entry[0] for entry in ANIMAL_PAGES + VISTA_PAGES])


def lagoon_driver(page, check):
    trace = page.evaluate("""() => {
        const g = __neon, d = g.debug, l = g.lantern, br = l.debug, dt = 1 / 30;
        const lagoon = () => br.state().find(b => b.id === 'lagoon');
        const { s, x, z, stops, gates } = lagoon();
        const p = br.point(1306), yaw = Math.atan2(p.ux, p.uz);
        const driver = d.car(d.asType('sedan', p.x, p.z, yaw));
        const queued = g.vehicles.cars.find(c => c.traffic && c.kind === 'car' && !c.off && !c.driven && !c.sink);
        const nearby = g.vehicles.cars.filter(c => c !== driver && c !== queued && !c.off &&
            Math.abs((br.hit(c.x, c.z)?.s ?? Infinity) - s) < 60);
        const boats = g.boats.boats.filter(b => !b.off && Math.hypot(b.x - x, b.z - z) < 95);
        const snap = () => {
            const { state, request } = lagoon();
            return { camera: g.park.camOn, horns: l.stats.horns || 0, request, state };
        };
        const horn = () => {
            // Keep the real keyboard handler and the frame that reads its input in one browser task.
            window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB', key: 'b' }));
            window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyB', key: 'b' }));
            const keydown = snap();
            l.update(dt);
            g.input.endFrame();
            return { keydown, updated: snap() };
        };

        d.drive(driver);
        for (const actor of [...nearby, ...boats]) actor.off = true;
        const canHonk = l.canHonk(), before = snap();
        try {
            const driverHorn = horn();
            let held = null, released = false;
            if (queued) {
                const q = br.point(stops[0] - 8);
                d.repair(queued);
                g.traffic.railNear(queued, q.x - q.uz * 2.2, q.z + q.ux * 2.2, Math.atan2(q.ux, q.uz));
                queued.evtCar = true;
                for (let i = 0; i < 30 * 30 && !released; i++) {
                    g.grid.clear(); g.grid.add(queued);
                    g.traffic.update(dt, i * dt);
                    l.update(dt);
                    const at = br.hit(queued.x, queued.z)?.s, state = lagoon().state;
                    if (state === 'open' && Math.abs(at - stops[0]) < 1 && queued.ai?.speed < 0.3) {
                        held ??= { at, speed: queued.ai.speed };
                    }
                    released = state === 'closed' && at > gates[1];
                }
            }

            const beforeBoat = snap();
            const axis = br.point(s);
            g.boats.boats.push({ x: x - axis.uz * 20, z: z + axis.ux * 20, vx: 0, vz: 0 });
            let boatHorn;
            try { boatHorn = horn().updated; } finally { g.boats.boats.pop(); }
            br.tick(30);
            return { canHonk, before, driverHorn, held, released, beforeBoat, boatHorn };
        } finally {
            if (queued) queued.evtCar = false;
            for (const actor of [...nearby, ...boats]) actor.off = false;
            d.leave();
        }
    }""")
    before, driver = trace['before'], trace['driverHorn']
    keydown, updated = driver['keydown'], driver['updated']
    print('Lagoon before B', before, flush=True)
    print('Lagoon after B, before update', keydown, flush=True)
    print('Lagoon after first update', updated, flush=True)
    check('driver can honk from the Lagoon approach', trace['canHonk'])
    check('wildlife camera stays down when the driver presses B', [keydown['camera'], updated['camera']], [False, False])
    check('the driver horn records one bridge call on update', [keydown['horns'], updated['horns']],
          [before['horns'], before['horns'] + 1])
    check('Lagoon records a driver request on update', [keydown['request'], updated['request'] > 0], [0, True])
    check('Lagoon enters warning on update', [keydown['state'], updated['state']], ['closed', 'warning'])
    check('Lagoon traffic waits at the stop line while the bridge is open', trace['held'] is not None)
    check('Lagoon traffic crosses after the bridge closes', trace['released'])
    before_boat, boat = trace['beforeBoat'], trace['boatHorn']
    print('Lagoon waiting boat', before_boat, boat, flush=True)
    check('a waiting boat starts Lagoon warning without a driver request',
          [before_boat['state'], boat['state'], boat['request'], boat['horns']],
          ['closed', 'warning', 0, before_boat['horns']])


def tidewell(page, check, *, atlas_only=False):
    js = page.evaluate
    press = page.keyboard.press
    page.wait_for_function('!__neon.busy && !__neon.rules.walking')
    js('() => { const e = __neon.env; e.speed = 0; e.target = e.ffRate = null; }')

    def foot(x, z):
        js("""([x, z]) => {
            const g = __neon;
            g.debug.leave();
            g.act.reset();
            g.debug.foot(x, 0, z);
            g.player.floor = 0;
            g.player.onGround = true;
            g.cam.snap(g.player.pos);
            g.camera.position.set(x, 1.58, z);
            g.districts.update(g.camera);
            g.tidewell.updateFauna(0);
        }""", [x, z])

    def tap(label):
        button = page.locator(f'#tbtns button[aria-label="{label}"]')
        button.wait_for(state='visible')
        button.evaluate("""el => {
            el.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch' }));
            el.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch' }));
        }""")

    def aim(point, zoom=12):
        return js("""([point, zoom]) => {
            const park = __neon.park;
            park.debug.zoom(zoom);
            park.debug.aim(...point);
            return park.debug.frame();
        }""", [point, zoom])

    def record(id, cash, award):
        status = js("""id => {
            const g = __neon, entry = g.save.park.album[id];
            return [!!entry, g.money, entry?.w];
        }""", id)
        if status[0]:
            page.wait_for_function('id => __neon.park.debug.state().thumbs.includes(id)', arg=id)
        check(id + ' records its photo, snapshot and cash', status[:2], [True, cash + award])

    if not atlas_only:
        foot(-520, 367)
        page.wait_for_function("Array.from(document.querySelectorAll('#hint kbd'), n => n.textContent).includes('L')")
        check('on-foot HUD offers camera and album',
              js("Array.from(document.querySelectorAll('#hint kbd'), n => n.textContent).filter(k => k === 'B' || k === 'L')"), ['B', 'L'])
        press('KeyL')
        check('the shared album opens at Tidewell', js("""() => [
            document.querySelectorAll('#palbum .ac').length,
            document.querySelector('#palbum .sel').dataset.page,
            document.querySelector('#palbum .sel b').textContent
        ]"""), [44, 'tw_pile', 'TIDEWELL KEY / ???'])
        press('ArrowRight')
        press('ArrowDown')
        check('arrows move one card and then one visible row',
              js("document.querySelector('#palbum .sel').dataset.page"), 'tw_bank')
        for key in ('Escape', 'KeyL', 'Backspace'):
            press(key)
            check(f'{key} closes the album and releases input', js("!__neon.busy && document.querySelector('#palbum').hidden"))
            if key != 'Backspace':
                press('KeyL')

    # Map clicks exercise pin hit testing and the same canonical waypoint used by the GPS.
    foot(-455, 416)
    press('KeyM')
    map_pins = js("""() => {
        const g = __neon, m = g.bigmap;
        m.view.k = 1.55;
        m.redraw();
        return m.pois.filter(p => p.shape === 'camera' && p.x < 0).map(p => {
            const hit = m.tapAt(...m.world2screen(p.x, p.z));
            const match = hit === 'icon' && g.gps.wp?.label === p.name && !document.querySelector('#bmcard').hidden;
            g.gps.clear();
            return [p.name, p.x, p.z, match];
        });
    }""")
    if not atlas_only:
        check('all five Tidewell pins open a card and set their waypoint', map_pins, [
            ['INLET HEAD PHOTO SPOT', -520, 367, True],
            ['AUCTION STEPS PHOTO SPOT', -451, 350, True],
            ['SOUTH WASH PHOTO SPOT', -480, 488, True],
            ['COURT BREEZEWAY PHOTO SPOT', -376, 457, True],
            ['WEST WALL PHOTO SPOT', -581, 403, True],
        ])
    atlas = js("""() => {
        const map = __neon.bigmap, expected = ['潮井岛', 'TIDEWELL KEY'];
        document.querySelector('[data-lang="zh"]').click();
        const ctx = document.querySelector('#bmc').getContext('2d');
        const fill = ctx.fillText, measure = ctx.measureText, labels = [], captionMetrics = [];
        ctx.fillText = function (text, ...rest) { labels.push(text); fill.call(this, text, ...rest); };
        ctx.measureText = function (text) {
            const metrics = measure.call(this, text);
            if (expected.includes(text)) captionMetrics.push({ text, font: this.font, width: metrics.width,
                ascent: metrics.actualBoundingBoxAscent, descent: metrics.actualBoundingBoxDescent });
            return metrics;
        };
        try {
            map.redraw();
            const controls = Object.fromEntries(['bmhead', 'bmleg', 'bmstat', 'bmresults'].flatMap(id => {
                const rect = document.getElementById(id)?.getBoundingClientRect();
                return rect ? [[id, [rect.left, rect.top, rect.right, rect.bottom]]] : [];
            }));
            const point = map.debug().anchors.T;
            return { labels, missing: expected.filter(text => !labels.includes(text)), captionMetrics, controls,
                anchor: point ? map.world2screen(...point) : null };
        } finally {
            ctx.fillText = fill;
            ctx.measureText = measure;
            document.querySelector('[data-lang="en"]').click();
        }
    }""")
    print('Chinese atlas drew', atlas['labels'], flush=True)
    if atlas['missing']:
        print('Chinese atlas layout', {key: atlas[key] for key in ('anchor', 'captionMetrics', 'controls')}, flush=True)
    check('Chinese atlas draws both Tidewell captions (missing lines listed on failure)', atlas['missing'], [])
    press('Escape')
    if atlas_only:
        return

    for id, species, action, hour, ground in ANIMAL_PAGES:
        foot(*ground)
        js('h => __neon.debug.time(h)', hour)
        press('KeyB')
        cash = js('__neon.money')
        # Step existing routes and aim at their live subjects. Keep the shutter in
        # the same task so short poses cannot expire between aim and keydown.
        seen = js("""([id, species, action]) => {
            const g = __neon, fauna = g.tidewell.fauna, camera = g.park.debug;
            camera.zoom(12);
            for (let step = 0; step < 160; step++) {
                fauna.update(0.2);
                for (const o of fauna.sightable()) {
                    if (o.species !== species || !o.tags.includes(action)) continue;
                    camera.aim(o.x, o.y, o.z);
                    if (camera.frame().page !== id) continue;
                    let wrongChapter;
                    if (id === 'tw_pile') {
                        o.chapter = 'Palisade';
                        try { wrongChapter = camera.frame().page; } finally { o.chapter = 'Tidewell'; }
                    }
                    g.debug.key('Space');
                    return { page: id, wrongChapter };
                }
            }
            return camera.frame();
        }""", [id, species, action])
        check(id + ' frames its live behavior', seen['page'], id)
        if id == 'tw_pile':
            check('a pelican tagged for a different chapter cannot fill a Tidewell page', seen.get('wrongChapter'), None)
        record(id, cash, 300)
        press('KeyB')

    for id, hour, ground, target in VISTA_PAGES:
        if id == 'tw_lift_view':
            # Approach on the landward side of the bridge rail and take the shot
            # from the actual end of the walk.
            foot(-558, 413)
            walk = js('point => __neon.debug.walkOut([[-581, 413], point])', ground)
            check('West Wall is reachable on foot from the west gate pavement',
                  True if all(entry['ok'] for entry in walk['out']) and not walk['wetFrames'] else walk)
        else:
            foot(*ground)
        press('KeyB')
        js('h => __neon.debug.time(h)', hour)
        if id == 'tw_sunset':
            cash = js('__neon.money')
            js('__neon.debug.time(12)')
            check('sunset vista cannot be collected by day', aim(target)['page'], None)
            press('Space')
            check('wrong hour pays nothing', js('__neon.money'), cash)
            js('h => __neon.debug.time(h)', hour)
            aim(target)
            # A removable solid intersects only the test shot. Use the ordinary
            # solids grid and the same shutter the player uses.
            blocked = js("""() => {
                const g = __neon;
                g.L.solids.push({ x0: -493, x1: -492, z0: 487, z1: 489, h: 4 });
                try { return g.park.debug.frame().page; } finally { g.L.solids.pop(); }
            }""")
            check('a solid between lens and vista blocks its page', blocked, None)
        if id == 'tw_lift_view':
            check('Opening Time frames with the Lagoon bridge down',
                  js("__neon.lantern.debug.state().find(b => b.id === 'lagoon').state"), 'closed')
            check('Opening Time recognizes the closed bridge', aim(target)['page'], id)
        check(id + ' frames from its pin', aim(target)['page'], id)
        cash = js('__neon.money')
        press('Enter')
        record(id, cash, 1800 if id == 'tw_lift_view' else 300)
        press('Escape')

    check('chapter pays Early Riser once and leaves other prizes independent',
          js('__neon.save.park.badges'), ['Early Riser'])

    lagoon_driver(page, check)
    foot(*VISTA_PAGES[-1][2])
    # Set up the raised-bridge photo separately from the driver and boat checks.
    opened = js("""() => {
        const g = __neon, l = g.lantern.debug;
        const lagoon = () => l.state().find(b => b.id === 'lagoon');
        l.ask('lagoon', 120);
        for (let i = 0; i < 1800 && lagoon().state !== 'open'; i++) {
            g.traffic.update(1 / 30, i / 30);
            l.tick(1 / 30);
        }
        return lagoon();
    }""")
    check('Lagoon lift reaches the open state', opened['state'], 'open')
    press('KeyB')
    cash = js('__neon.money')
    check('the raised Lagoon lift is still a valid repeat',
          aim(VISTA_PAGES[-1][3])['label'], 'OPENING TIME · ALREADY IN THE ALBUM')
    press('Space')
    check('shooting the page again pays nothing', js('__neon.money'), cash)
    press('KeyE')
    check('E lowers the camera and restores the player model',
          js('!__neon.busy && !__neon.park.camOn && __neon.player.model.root.visible'))

    foot(-520, 367)
    js("__neon.touch.setMode('touch')")
    tap('CAMERA')
    check('touch raises the same camera', js('__neon.park.camOn'))
    aim(VISTA_PAGES[0][3])
    photos = js('__neon.park.stats.photos')
    tap('SNAP')
    check('touch snap uses the shared shutter', js('__neon.park.stats.photos'), photos + 1)
    tap('ALBUM')
    check('touch album dismisses the viewfinder',
          js("__neon.busy === 'album' && !__neon.park.camOn && __neon.player.model.root.visible"))
    for id in PAGE_IDS:
        card = page.locator(f'#palbum [data-page="{id}"]')
        card.click()
        check(id + ' opens its collected album card',
              js("""id => {
                  const card = document.querySelector('#palbum .ac.sel.got');
                  return !!card && card.dataset.page === id && card.querySelector('img').src.startsWith('data:image/jpeg') &&
                      document.querySelector('#palbum .an').textContent.length > 0;
              }""", id))
    page.locator('#palbum [data-k="Escape"]').click()
    check('album Close button returns to free roam', js("!__neon.busy && document.querySelector('#palbum').hidden"))
    tap('CAMERA')
    tap('BACK')
    check('touch Back closes the camera', js('!__neon.busy && !__neon.park.camOn'))
    tap('ALBUM')
    js("""() => {
        const g = __neon;
        g.busy = 'door';
        g.park.update(0);
    }""")
    check('an interruption clears the album without taking over the new action',
          js("[document.querySelector('#palbum').hidden, __neon.busy]"), [True, 'door'])
    js("() => { __neon.busy = null; __neon.touch.setMode('keys'); }")
    press('KeyB')
    press('KeyL')
    check('L switches the keyboard camera to the album', js("__neon.busy === 'album' && !__neon.park.camOn"))
    js('__neon.park.drop()')
    check('scene cleanup closes the album and frees controls', js("!__neon.busy && document.querySelector('#palbum').hidden"))

    for species, x, z in [('pelican', -537, 344), ('skimmer', -513, 491.75), ('hermitCrab', -452, 348)]:
        foot(30, 420)
        foot(x, z)
        check(species + ' flees the player and resumes its routine when clear', js("""species => {
            const g = __neon, f = g.tidewell.fauna, health = g.health;
            const animal = f.animals.find(a => a.species === species);
            f.update(0.1);
            const fled = animal.route === animal.escape;
            const p = g.player.pos, z = p.z;
            p.z += species === 'skimmer' ? -15 : 15;
            for (let i = 0; i < 100 && animal.route !== animal.loop; i++) f.update(0.2);
            p.z = z;
            return [fled, animal.route === animal.loop, g.health === health];
        }""", species), [True, True, True])
    foot(-520, 367)

    export = js("""() => {
        const s = __neon.saves, slot = s.parseImport(s.exportCode()).slot;
        return [Object.keys(slot.profile.park.album).sort(), slot.profile.park.badges, slot.world.cash];
    }""")
    check('export contains the complete chapter and earned cash', export, [PAGE_IDS, ['Early Riser'], cash])
    page.reload(timeout=180000)
    page.wait_for_function("window.__neon?.debug && !document.querySelector('#go').disabled && document.querySelector('#go').offsetParent", timeout=180000)
    js("document.querySelector('#go').click()")
    page.wait_for_function('__neon.started && __neon.saves.stats.restored', timeout=180000)
    check('Continue restores all twelve cards, thumbnails and the single completion award',
          js("""() => {
              const g = __neon, p = g.save.park;
              return [Object.keys(p.album).sort(), g.park.debug.state().thumbs.sort(), p.badges, g.money];
          }"""), [PAGE_IDS, PAGE_IDS, ['Early Riser'], cash])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--atlas-only', action='store_true', help='run only the bilingual map caption check')
    args = parser.parse_args()
    run(partial(tidewell, atlas_only=args.atlas_only))
