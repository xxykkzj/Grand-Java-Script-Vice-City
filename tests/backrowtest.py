"""Back Avenue 2 lots, district membership and a real purchase or game at each new door."""
from smoke import enter, run


def backrow(page, check):
    js = page.evaluate
    lots = js("""() => {
        const {L, city} = __neon;
        return L.backRow.map(b => {
            const walls = L.solids.filter(s => s.b === b);
            const p = L.venues[b.venue];
            return {type:b.type, open:b.open, x:b.cx, row:b.row, listed:L.buildings.includes(b),
                walls:walls.length, full:walls.some(s => s.x0 <= b.x0+.01 && s.x1 >= b.x1-.01 &&
                    s.z0 <= b.z0+.01 && s.z1 >= b.z1-.01),
                roof:L.surf.list.some(s => s.b === b), service:b.service,
                door:p && p.mark.parent === city.group && b.doors.some(d =>
                    Math.hypot(d.x+p.out*Math.sin(d.yaw)-p.x, d.z+p.out*Math.cos(d.yaw)-p.z) < .001)};
        });
    }""")
    lots.sort(key=lambda b: b['x'])
    check('all original parcels typed', len(lots) == 18 and all(b['row'] == 2 and b['type'] for b in lots))
    check('distinct neighbours', all(a['type'] != b['type'] for a, b in zip(lots, lots[1:])))
    check('building variety', len({b['type'] for b in lots if not b['open']}) >= 6)
    check('one public lot per block', [sum(b['open'] for b in lots if left < b['x'] < left+100)
                                        for left in range(-300, 300, 100)], [1]*6)
    check('open ground has no whole-lot wall, roof or silhouette',
          all(not (b['listed'] or b['full'] or b['roof']) for b in lots if b['open']))
    check('buildings have walls and silhouettes', all(b['listed'] and b['walls'] for b in lots if not b['open']))
    services = [b for b in lots if b.get('service')]
    check('three distinct services', sorted(b['service'] for b in services), ['arcade', 'eat', 'shop'])
    check('rings follow model doors and old-town group', all(b['door'] for b in services))
    check('original back-street venues', js('[__neon.L.venues.barber, __neon.L.venues.villa].map(p=>[p.b.row,Math.round(p.b.cx)])'),
          [[1, -23], [1, -80]])
    for probe in ('footprints().bad', 'propsOnRoad()', 'doorCheck()', 'beachCheck()', 'parkedCheck().bad'):
        check(probe, js('__neon.debug.' + probe), [])

    for key, menu, price, heal in [('back_eat', 'diner', 2, 10), ('back_shop', 'mart', 5, 15),
                                   ('back_arcade', None, 1, 0)]:
        check(key + ' street entry', enter(page, key)[:2], [key, None])
        cash = js('() => { __neon.health = 60; return __neon.money; }')
        js('__neon.debug.useAt()')
        if menu:
            check(key + ' counter', js('[__neon.places.shop, document.getElementById("shopt").textContent === __neon.inside.title]'),
                  [menu, True])
            page.keyboard.press('Enter')
        else:
            check('cabinet starts', js('[__neon.busy, __neon.venues.arcade.mode]'), ['arcade', 'play'])
        check(key + ' payment and health', js('[__neon.money, __neon.health]'), [cash-price, 60+heal])
        page.keyboard.press('Escape')
        js('__neon.debug.exitRoom()')
        check(key + ' own street exit', js("""k => {
            const g = __neon, p = g.L.venues[k], [x,z] = g.places.outside(p);
            return !g.inside && !g.busy && Math.hypot(g.player.pos.x-x, g.player.pos.z-z) < .1;
        }""", key))

    # The original cabinet can be loaded while the new room is still cached.
    check('returning to the rink updates its screen only', js("""() => {
        const g = __neon, d = g.debug;
        d.inside('arcade');
        const original = g.inside.room.arcadeScreen;
        d.inside('back_arcade');
        const rink = g.inside.room.arcadeScreen, a = original.version, b = rink.version;
        g.venues.tick(.2);
        return rink !== original && original.version === a && rink.version > b;
    }"""))


if __name__ == '__main__':
    run(backrow)
