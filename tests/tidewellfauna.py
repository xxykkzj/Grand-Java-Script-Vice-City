"""TW10. Exercise the live shared camera, album, map pins and rewards."""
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


def tidewell(page, check):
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
    check('all five Tidewell pins open a card and set their waypoint', map_pins, [
        ['INLET HEAD PHOTO SPOT', -520, 367, True],
        ['AUCTION STEPS PHOTO SPOT', -451, 350, True],
        ['SOUTH WASH PHOTO SPOT', -480, 488, True],
        ['COURT BREEZEWAY PHOTO SPOT', -376, 457, True],
        ['WEST WALL PHOTO SPOT', -581, 403, True],
    ])
    labels = js("""() => {
        document.querySelector('[data-lang="zh"]').click();
        const ctx = document.querySelector('#bmc').getContext('2d');
        const fill = ctx.fillText, labels = [];
        ctx.fillText = function (text, ...rest) { labels.push(text); fill.call(this, text, ...rest); };
        try { __neon.bigmap.redraw(); } finally { ctx.fillText = fill; }
        document.querySelector('[data-lang="en"]').click();
        return labels;
    }""")
    check('Chinese atlas draws Tidewell Key and its English sign name',
          '潮井岛' in labels and 'TIDEWELL KEY' in labels, True)
    press('Escape')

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

    if js("""() => {
        const g = __neon, p = g.lantern.debug.point(1306);
        g.debug.drive(g.debug.car(g.debug.asType('sedan', p.x, p.z, Math.atan2(p.ux, p.uz))));
        return g.lantern.canHonk();
    }"""):
        press('KeyB')
        check('the driver horn still calls the Lagoon bridge',
              js("!__neon.park.camOn && __neon.lantern.debug.state().some(b => b.id === 'lagoon' && b.state !== 'closed')"))
    else:
        check('driver can honk from the Lagoon approach', False)
    foot(*VISTA_PAGES[-1][2])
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
    run(tidewell)
