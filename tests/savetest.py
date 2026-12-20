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

    # Seed once in the outgoing document, with the same unload protection as Import.
    # Page init scripts would run again on every subsequent navigation.
    js(r"""() => {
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
        __neon.importing = true;
        localStorage.setItem(key, JSON.stringify(slot));
    }""")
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

    # With no motel there is no world to carry the starting cash. Inspect the
    # profile synchronously before a clean autosave can create a world.
    js("""() => {
        __neon.importing = true;
        localStorage.removeItem('neon-coast-save-2');
        localStorage.setItem('neon-coast-save-1', JSON.stringify({story: 2, jobs: 7}));
    }""")
    page.reload(timeout=180000)
    title()
    check('legacy profile migrates without a motel', js("""() => {
        const s = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return [__neon.saves.stats.migrated, s.v, s.world, s.jobs, s.bankroll];
    }"""), [True, current_version, None, 7, 0])
    check('Continue at start records the grant and jobs before the first snapshot', js("""() => {
        const g = __neon;
        document.querySelector('#go').click();
        const s = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return [g.player.pos.x, g.player.pos.z, g.stats.jobs, g.money, g.save.bankroll,
                s.jobs, s.bankroll, s.world];
    }"""), [-10, 67, 7, 150000, 1, 7, 1, None])
    page.wait_for_function('!__neon.saves.unsafe()')
    check('first foot save keeps jobs and spent balance', js("""() => {
        const g = __neon;
        g.money = 12617;
        const ok = g.saves.manual().ok;
        const s = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return [ok, s.jobs, s.world.cash, s.bankroll];
    }"""), [True, 7, 12617, 1])
    page.reload(timeout=180000)
    title()
    resume()
    check('second Continue keeps jobs without another grant', js("""[
        __neon.saves.stats.restored, __neon.stats.jobs, __neon.money, __neon.save.bankroll
    ]"""), ['foot', 7, 12617, 1])

    # Only this navigation should ever load the old motel save.
    js("""() => {
        __neon.importing = true;
        localStorage.removeItem('neon-coast-save-2');
        localStorage.setItem('neon-coast-save-1', JSON.stringify({
            story: 2, arcade: 1234, motel: {cash: 250, tod: 8}
        }));
    }""")
    page.reload(timeout=180000)
    title()
    check('legacy motel migrated and old slot retired', js("""() => {
        const slot = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return [__neon.saves.stats.migrated, localStorage.getItem('neon-coast-save-1'),
                slot.v, slot.world.cash, slot.world.tod, slot.story, slot.arcade];
    }"""), [True, None, current_version, 250, 8, 2, 1234])
    resume()
    check('old bankroll topped up', js('[__neon.money, __neon.save.bankroll]'), [150000, 1])
    check('a profile-only write keeps the grant with its flag', js("""() => {
        const g = __neon;
        g.debug.wanted(1);
        g.persist();
        g.debug.wanted(0);
        const slot = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return [g.saves.world.cash, slot.world.cash, slot.bankroll];
    }"""), [150000, 150000, 1])
    page.wait_for_function('!__neon.saves.unsafe()')
    check('save after spending', js("""() => {
        __neon.money = 12345;
        const ok = __neon.debug.saveNow();
        const slot = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        return [ok, slot.world.cash, slot.bankroll];
    }"""), [True, 12345, 1])
    page.reload(timeout=180000)
    title()
    check('title loaded the spent balance without another migration',
          js('[__neon.saves.world.cash, __neon.save.bankroll, __neon.saves.stats.migrated]'),
          [12345, 1, False])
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
        # Keep simulation paused until the next fixture moves us off the photo perch.
        js("__neon.park.drop()")

    # An older shoreline let a stationary Zipfin save in the rock apron.
    js("""() => {
        const g = __neon, slot = JSON.parse(g.saves.exportFile()).save;
        const pos = {x: -479, z: -60, yaw: -Math.PI / 2};
        slot.boats = ['jetski'];
        slot.jobs = 37;
        Object.assign(slot.world, {venue: null, vehicle: null, pos: {...pos, y: 0},
            boat: {...pos, id: 'jetski', helm: true}});
        g.importing = true;
        localStorage.setItem('neon-coast-save-2', JSON.stringify(slot));
    }""")
    page.reload(timeout=180000)
    title()
    # The title appears after owned boats are built. Check the loaded fixture before
    # clicking Continue, then observe the hull before any frame can push it out.
    check('title loaded the old shoreline slot and created its boat', js("""() => {
        const g = __neon;
        return [g.saves.world.boat?.id, g.saves.world.boat?.x, g.boats.own.jetski?.off];
    }"""), ['jetski', -479, False])
    restored = js("""() => {
        const g = __neon;
        document.querySelector('#go').click();
        g.paused = true;
        const b = g.vehicle, w = JSON.parse(localStorage.getItem('neon-coast-save-2')).world;
        if (!b) throw Error('Expected a helm on Continue, restored ' + g.saves.stats.restored);
        const {x, z, yaw} = b;
        g.boats.debug.sim(1/30);
        return [g.saves.stats.restored, b.type, x > -476.962 && x < -476.95, z, yaw === -Math.PI/2,
                w.boat.x === x && w.pos.x === x, b.x === x && b.z === z];
    }""")
    check('Continue repairs the slot at the closest clear water and holds on tick one',
          restored, ['boat', 'jetski', True, -60, True, True, True])
    check('shoreline repair preserves the job count on disk',
          js("JSON.parse(localStorage.getItem('neon-coast-save-2')).jobs"), 37)

    check('obstructed berth is checked before the first sample', js("""() => {
        const g = __neon, b = g.vehicle, home = b.home;
        b.home = {x: -479, z: -60, yaw: -Math.PI/2};
        b.x = -477.5;
        g.saves.unstuck();
        b.home = home;
        const {x, z} = b;
        g.boats.debug.sim(1/30);
        return x > -476.962 && x < -476.95 && b.x === x && b.z === z;
    }"""))
    for x in (-479, -477.5):
        check(f'wet centre at {x} cannot replace a clear sample or snapshot', js("""x => {
            const g = __neon, b = g.vehicle;
            g.paused = false;
            Object.assign(b, {x: -476, y: -0.6, z: -60, yaw: -Math.PI/2, vx: 0, vz: 0});
            g.saves.tick(1);
            b.x = x;
            g.saves.tick(1);
            g.paused = true;
            if (b.x !== x || g.boats.debug.state().b.depth < 0.5 || !g.debug.saveNow()) return false;
            const w = JSON.parse(localStorage.getItem('neon-coast-save-2')).world;
            if (b.x !== x || w.boat.x !== -476 || w.pos.x !== -476) return false;
            g.saves.unstuck();
            if (b.x !== -476 || g.player.pos.x !== b.x) return false;
            g.boats.debug.sim(1/30);
            return b.x === -476 && b.z === -60;
        }""", x))

    check('deck passenger resumes on a clear hull with the saved heading', js("""() => {
        const g = __neon, boats = g.boats;
        boats.drop();
        boats.debug.homeAll();
        boats.gift('runabout', '#11ccee');
        const yaw = -Math.PI/2;
        if (!boats.resumeAboard({id: 'runabout', x: -477.5, z: -60, yaw, helm: false})) return false;
        const b = boats.aboard.boat, {x, z} = b;
        if (g.vehicle || b.yaw !== yaw || x < -475.68 || x > -475.66 || z !== -60) return false;
        boats.debug.sim(1/30);
        return b.x === x && b.z === z && g.debug.saveNow() && !g.saves.world.boat.helm;
    }"""))

    # Driftwood's first rental is away when we save, but back at its stand
    # when the fleet is recreated. Both hulls have the same beam and heading.
    check('save beside the empty rental stand', js("""() => {
        const g = __neon, boats = g.boats;
        boats.drop();
        const r = boats.rentals.find(b => b.home.x === 31.6 && b.home.z === 164);
        r.z += 20;
        boats.resumeAboard({id: 'jetski', x: 31.95, z: 164, yaw: 0, helm: true});
        const ok = g.debug.saveNow(), w = g.saves.world;
        return [ok, w.boat.id, w.boat.x, w.boat.z, w.boat.yaw, w.boat.helm];
    }"""), [True, 'jetski', 31.95, 164, 0, True])
    page.reload(timeout=180000)
    title()
    clear, aligned, stable = js("""() => {
        const g = __neon, boats = g.boats;
        document.querySelector('#go').click();
        g.paused = true;
        const b = g.vehicle, {x, z} = b;
        const r = boats.rentals.find(b => b.home.x === 31.6 && b.home.z === 164);
        const w = JSON.parse(localStorage.getItem('neon-coast-save-2')).world;
        const clear = r.x === 31.6 && r.z === 164 && b.type === r.type && b.yaw === r.yaw
            && Math.abs(x - r.x) >= b.spec.B * 0.96 && Math.abs(x - 31.95) < 1 && z === 164;
        const aligned = [w.boat, w.pos, g.player.pos].every(p => p.x === x && p.z === z);
        boats.debug.sim(1/30);
        return [clear, aligned, b.x === x && b.z === z && r.x === 31.6 && r.z === 164];
    }""")
    check('Continue clears the returned rental nearby', clear)
    check('repaired boat, saved position and player agree before tick one', aligned)
    check('neither hull moves on the first idle tick', stable)
    check('moving rental stays in normal physics', js("""() => {
        const boats = __neon.boats, b = __neon.vehicle;
        const r = boats.rentals.find(v => v.home.x === 31.6 && v.home.z === 164);
        r.vx = 2;
        const p = boats.savedSpot({id: b.type, x: 31.95, z: 164, yaw: 0});
        return p.x === 31.95 && p.z === 164;
    }"""))
    js("""() => {
        const g = __neon;
        g.boats.drop();
        g.debug.foot(-10, 0, 67);
        g.paused = false;
    }""")
    for selected in (True, False):
        check(f'REWIND locks the radio then restores selection {selected} on unlock', js("""on => {
            const g = __neon, perk = 'wave86_sunset';
            g.story.J.grant(perk);
            g.sunsetCruiser = on;
            const before = g.sunsetCruiser;
            g.debug.cheat('REWIND');
            const locked = !g.story.perk(perk) && !g.sunsetCruiser;
            g.story.J.grant(perk);
            return before === on && locked && g.sunsetCruiser === on;
        }""", selected))


if __name__ == '__main__':
    run(saves)
