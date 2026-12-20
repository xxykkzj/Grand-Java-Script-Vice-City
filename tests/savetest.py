"""Exercise the browser save slot, import, Continue and legacy migration."""
from smoke import run


def saves(page, check):
    js = page.evaluate

    def title():
        page.wait_for_function("""window.__neon?.debug && !__neon.started &&
            !document.querySelector('#go').disabled && document.querySelector('#go').offsetParent""",
                               timeout=180000)
        label = page.locator('#go').inner_text().strip()
        if js("document.documentElement.lang.startsWith('zh')"):
            check('Continue offered in Chinese', '继续' in label)
        else:
            check('Continue offered', label, 'CONTINUE')

    def resume():
        js("document.querySelector('#go').click()")
        page.wait_for_function('__neon.started && __neon.saves.stats.restored')

    page.wait_for_function('!__neon.debug.saveState().unsafe')
    current_version = js('JSON.parse(__neon.saves.exportFile()).save.v')
    check('new game bankroll', js('__neon.money'), 150000)
    check('save available', js('__neon.saves.storage'))
    check('manual save on foot', js("""() => {
        const g = __neon;
        g.money = 43210;
        g.health = 72;
        g.debug.chapter(1);
        g.debug.day(4);
        g.debug.time(9.5);
        g.env.speed = 0;
        g.env.setWeather('rain');
        return g.saves.manual().ok;
    }"""))
    slot = js("JSON.parse(localStorage.getItem('neon-coast-save-2'))")
    check('current schema and chapter', [slot['v'], slot['story']], [current_version, 1])
    check('world snapshot', [slot['world'][k] for k in ('cash', 'health', 'day', 'tod', 'weather')],
          [43210, 72, 4, 9.5, 'rain'])
    check('summary shows saved cash and clock', js('__neon.saves.summary().startsWith("$43,210 · 09:30")'))

    # With heat, even a forced save must fail. Profile writes can still persist
    # the new purchase without replacing the last safe world snapshot.
    blocked, profile = js("""() => {
        const g = __neon, d = g.debug, s = g.saves;
        const blocked = [];
        g.money = 999;
        d.wanted(2);
        blocked.push(d.saveNow(), s.stats.lastWhy, s.manual().ok);
        d.own('villa');
        g.persist();
        const profile = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        d.wanted(0);
        g.player.onGround = false;
        blocked.push(d.saveNow(), s.stats.lastWhy);
        g.player.onGround = true;
        g.health = 0;
        blocked.push(d.saveNow(), s.stats.lastWhy);
        g.health = 72;
        g.money = 43210;
        return [blocked, profile];
    }""")
    check('heat, airborne and down block saves', blocked, [False, 'heat', False, False, 'airborne', False, 'down'])
    check('profile written under heat', profile['homes'], ['villa'])
    check('last safe snapshot retained', profile['world'], slot['world'])

    # Export a real vehicle and replace the live slot before importing it.
    code, file_text, color = js("""() => {
        const g = __neon, d = g.debug;
        const car = d.car(d.asType('sedan', -10, 67, 0));
        d.drive(car);
        return [g.saves.exportCode(), g.saves.exportFile(), car.color];
    }""")
    check('export tag', code.startswith('NEONCOAST2.'))
    check('code and JSON agree', js("""([code, file]) => {
        const s = __neon.saves, a = s.parseImport(code), b = s.parseImport(file);
        return !!a.slot && !!b.slot && JSON.stringify(a.slot) === JSON.stringify(b.slot)
            && a.slot.world.vehicle?.type === 'sedan';
    }""", [code, file_text]))
    damaged = code[:-1] + ('1' if code[-1] == '0' else '0')
    check('bad checksum rejected without writing', js("""bad => {
        const key = 'neon-coast-save-2', before = localStorage.getItem(key);
        const r = __neon.saves.importText(bad);
        return !!r.error?.includes('CHECKSUM') && localStorage.getItem(key) === before;
    }""", damaged))
    check('pagehide flushes new cash', js("""() => {
        __neon.money = 321;
        dispatchEvent(new Event('pagehide'));
        return JSON.parse(localStorage.getItem('neon-coast-save-2')).world.cash;
    }"""), 321)
    with page.expect_navigation(timeout=180000):
        js("""code => {
            document.querySelector('#simport').click();
            document.querySelector('#savecode').value = code;
            document.querySelector('#sload').click();
        }""", code)
    title()
    check('import replaced the later save', '$43,210' in page.locator('#sumry').inner_text())
    resume()
    check('Continue restores car and paint', js("""[__neon.saves.stats.restored, __neon.mode,
        __neon.vehicle?.type, __neon.vehicle?.color]"""), ['vehicle', 'car', 'sedan', color])
    check('Continue restores world and profile', js("""[__neon.money, __neon.health, __neon.env.day,
        __neon.env.weather, __neon.save.story, __neon.save.homes]"""), [43210, 72, 4, 'rain', 1, ['villa']])

    # Load a real v6 slot, then verify the next write upgrades it in place.
    page.add_init_script(r"""(() => {
        if (sessionStorage.getItem('six-seeded')) return;
        sessionStorage.setItem('six-seeded', '1');
        const key = 'neon-coast-save-2', slot = JSON.parse(localStorage.getItem(key));
        slot.v = 6;
        delete slot.palisade;
        slot.park.best.slalom = 47.25;
        const legacyFilter = 'pola\u0072oid';
        Object.assign(slot.park, {
            filter: legacyFilter, filters: ['sepia', legacyFilter, 'instant', 'neon'],
            badges: ['Palisade Naturalist'], rents: 4,
            album: {
                heron_flight: {d: 3, h: 6.25, w: 'flats', f: legacyFilter},
                gator_bask: {d: 2, h: 10.5, w: 'banks', f: 'sepia'}
            }
        });
        localStorage.setItem(key, JSON.stringify(slot));
    })()""")
    page.reload(timeout=180000)
    title()
    check('schema 6 loads with empty trials and visits', js('__neon.save.palisade'),
          {'best': {}, 'driveInVisits': 0})
    park = js('__neon.save.park')
    check('legacy filter loads selected and unlocked once', [park['filter'], park['filters']],
          ['instant', ['sepia', 'instant', 'neon']])
    check('album filter metadata migrates and other progress stays intact',
          [park['album'], park['badges'], park['rents']], [
              {'heron_flight': {'d': 3, 'h': 6.25, 'w': 'flats', 'f': 'instant'},
               'gator_bask': {'d': 2, 'h': 10.5, 'w': 'banks', 'f': 'sepia'}},
              ['Palisade Naturalist'], 4])
    resume()
    check('schema upgrade retains old records, home and car', js("""() => {
        __neon.saves.write();
        const s = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return [s.v, s.palisade.best, s.park.best.slalom, s.homes, s.world.vehicle.type];
    }"""), [current_version, {}, 47.25, ['villa'], 'sedan'])
    check('legacy filter is rewritten with the new ID', js("""() => {
        const {park} = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return [park.filter, park.filters, park.album.heron_flight.f];
    }"""), ['instant', ['sepia', 'instant', 'neon'], 'instant'])
    check('export keeps cinema visits and unique stunt IDs', js("""() => {
        const g = __neon;
        g.save.palisade.driveInVisits = 3;
        g.save.stunts.push('driftwood', 'driftwood');
        const { profile } = g.saves.parseImport(g.saves.exportFile()).slot;
        return [profile.palisade.driveInVisits, profile.stunts];
    }"""), [3, ['driftwood']])

    # Seed after the outgoing page's final save, before the next game's load().
    # Only the first reload gets the legacy fixture.
    page.add_init_script("""(() => {
        if (sessionStorage.getItem('legacy-seeded')) return;
        sessionStorage.setItem('legacy-seeded', '1');
        localStorage.removeItem('neon-coast-save-2');
        localStorage.setItem('neon-coast-save-1', JSON.stringify({
            story: 2, arcade: 1234, motel: {cash: 250, tod: 8}
        }));
    })()""")
    page.reload(timeout=180000)
    title()
    check('legacy motel migrated and old slot retired', js("""() => {
        const slot = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return [__neon.saves.stats.migrated, localStorage.getItem('neon-coast-save-1'),
                slot.v, slot.world.cash, slot.world.tod, slot.story, slot.arcade];
    }"""), [True, None, current_version, 250, 8, 2, 1234])
    resume()
    check('old bankroll topped up', js('[__neon.money, __neon.save.bankroll]'), [150000, 1])
    page.wait_for_function('!__neon.saves.unsafe()')
    check('save after spending', js('() => { __neon.money = 12345; return __neon.debug.saveNow(); }'))
    page.reload(timeout=180000)
    title()
    js("document.querySelector('#newg').click()")
    check('new game needs confirmation', page.locator('#newconf').is_visible())
    js("document.querySelector('#newno').click()")
    resume()
    check('cancel keeps progress, no second top-up', js('[__neon.money, __neon.save.story, __neon.save.arcade]'),
          [12345, 2, 1234])

    # Stop simulation before the shutter/landing. Even pagehide must keep the safe
    # pose and unrelated cash, while persisting the first award in the same slot.
    award = """([kind,first]) => {
        const g=__neon, d=g.debug, p=d.park, save=g.save;
        g.paused=true;
        if(first) {
            d.foot(-10,0,67);
            g.money=4000;
            if(!d.saveNow()) throw Error(g.saves.unsafe());
            g.money+=71;
        }
        const before=g.money;
        if(kind==='jump') {
            const r=g.L.ramps[0], v=d.car(d.asType('sedan',r.x,r.z,r.yaw));
            d.drive(v);
            g.vehicles.onTakeoff(v,{stunt:r},30);
            v.x=(r.land.x0+r.land.x1)/2; v.z=(r.land.z0+r.land.z1)/2;
            g.vehicles.onLand(v,0,null,0);
        } else {
            const saw=kind==='saw';
            const ids=saw ? 'spoonbill_liftoff gator_slide heron_stalk pelican_perch ibis_probe crab_salute mullet_flash turtle_glide raccoon_raid manatee_cruise heron_flight crab_crowd pelican_dive manatee_roll dolphin_leap gator_heron_ride spoonbill_sunset raccoon_hat panther_dusk'
                : 'dive nest stoop sun tuck swirl flock pod sunset cinema bridge';
            if(first) for(const id of ids.split(' ')) save.park.album[saw?id:'pal_'+id]={d:1,h:12};
            d.time(10.5);
            const a=g.fauna.gatorAt(0);
            if(saw) {
                Object.assign(a,{st:'bask',t:0,x:a.home.x,z:a.home.z});
                d.foot(a.x-4,0,a.z-19); g.fauna.update(1/30);
            } else d.foot(786,29,45);
            p.key('KeyB'); p.zoom(30);
            if(saw) p.aim(a.x,-.3,a.z); else p.aim(400,45,20);
            p.snap();
        }
        const slot=JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return [g.money-before,slot.world.cash,!!g.saves.unsafe(),slot.world.vehicle,
                kind==='jump' ? slot.stunts.includes(g.L.ramps[0].id) :
                slot.park.badges.includes(kind==='saw'?'Honorary Ranger':'Palisade Naturalist')];
    }"""
    for kind, amount in [('pal', 1800), ('saw', 2750), ('jump', None)]:
        result = js(award, [kind, True])
        if amount is None:
            amount = result[0]
            check('first landing earned a bonus', amount > 250)
        check(kind + ' immediate award while unsafe', result, [amount, 4000+amount, True, None, True])
        page.reload(timeout=180000)
        title()
        resume()
        check(kind + ' survives reload', js('__neon.money'), 4000+amount)
        retry = js(award, [kind, False])
        check(kind + ' retry excludes first bonus', retry[0], amount-250 if kind=='jump' else 0)
        js("() => { __neon.park.drop(); __neon.paused=false; }")


if __name__ == '__main__':
    run(saves)
