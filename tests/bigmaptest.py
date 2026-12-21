"""Protect atlas search, place cards, and GPS route and drawing parity."""
from collections import Counter
from itertools import combinations

from common import boot, run_cases, sync_playwright


# Desktop and touch atlas labels, search and cards
def snapshot(page, x, z, k, lang='zh'):
    # Read the canvas calls themselves so a collision or duplicate in the painter fails the check.
    return page.evaluate("""([x, z, k, lang]) => {
        const map = __neon.bigmap;
        document.querySelector(`[data-lang="${lang}"]`).click();
        Object.assign(map.view, { x, z, k });
        const ctx = document.getElementById('bmc').getContext('2d');
        const original = ctx.fillText;
        const labels = [];
        ctx.fillText = function (text, x, y, ...rest) {
            if (this.font.includes('Menlo')) {
                const m = this.measureText(text);
                const size = parseFloat(this.font.match(/([\\d.]+)px/)[1]);
                const rect = [x - m.width / 2 - 1.75, y - m.actualBoundingBoxAscent - 1.75,
                              x + m.width / 2 + 1.75, y + m.actualBoundingBoxDescent + 1.75];
                const last = labels.at(-1);
                const line = { text, x, y, size };
                if (last && last.lines.length === 1 && x === last.lines[0].x && size < last.lines[0].size &&
                    Math.abs(y - last.lines[0].y - ((size + last.lines[0].size) / 2 + 2)) < 0.01) {
                    last.lines.push(line);
                    last.rect[0] = Math.min(last.rect[0], rect[0]);
                    last.rect[2] = Math.max(last.rect[2], rect[2]);
                    last.rect[3] = Math.max(last.rect[3], rect[3]);
                } else {
                    labels.push({ lines: [line], rect });
                }
            }
            original.call(this, text, x, y, ...rest);
        };
        try { map.redraw(); } finally { ctx.fillText = original; }
        return labels;
    }""", [x, z, k, lang])


def captions(labels):
    return Counter(block['lines'][-1]['text'] for block in labels)


def bilingual(labels, english, chinese):
    return any([line['text'] for line in block['lines']] == [chinese, english] and
               block['lines'][0]['size'] > block['lines'][1]['size'] and
               block['lines'][0]['y'] < block['lines'][1]['y'] for block in labels)


def overlaps(labels):
    collisions = []
    places = [block for block in labels if block['lines'][0]['text'] != 'N ▲']
    for a, b in combinations(places, 2):
        if intersects(a['rect'], b['rect']):
            collisions.append([a['lines'][0]['text'], b['lines'][0]['text']])
    return collisions


def intersects(a, b):
    l1, t1, r1, b1 = a
    l2, t2, r2, b2 = b
    return l1 < r2 and l2 < r1 and t1 < b2 and t2 < b1


def tidewell_title(page, check, layout, *, select_pin=False):
    if select_pin:
        page.evaluate("""() => {
            const { bigmap, gps } = __neon;
            Object.assign(bigmap.view, { x: -455, z: 416, k: 1.55 });
            const pin = bigmap.pois.find(p => p.shape === 'camera' && p.x === -581 && p.z === 403);
            bigmap.tapAt(...bigmap.world2screen(pin.x, pin.z));
            gps.clear();
        }""")
    labels = snapshot(page, -455, 416, 1.55)
    check(f'{layout} Tidewell title keeps both lines in one redraw',
          bilingual(labels, 'TIDEWELL KEY', '潮井岛'), True)
    controls = page.evaluate("""() => Array.from(document.querySelectorAll(
        '#bmhead, #bmleg, #bmstat, #bmresults, #bmcard')).flatMap(el => {
        const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
        return width && height ? [[el.id, [left, top, right, bottom]]] : [];
    })""")
    title = [b for b in labels if b['lines'][-1]['text'] == 'TIDEWELL KEY']
    check(f'{layout} Tidewell title appears once and clears the controls',
          [[id for id, rect in controls if intersects(b['rect'], rect)] for b in title], [[]])


def exercise(page, check, layout):
    overview = snapshot(page, -200, 210, 0.45)
    names = captions(overview)
    check(f'{layout} overview district and water', [names['OLD TOWN'], names['OPEN SEA']], [1, 1])
    check(f'{layout} overview hides local names', [names['BACK BAY'], names['TANK SQUARE']], [0, 0])
    bridge = snapshot(page, 380, 53, 0.7)
    check(f'{layout} overview connection', bilingual(bridge, 'LUMINA EAST VIADUCT', '流光东高架'), True)

    page.evaluate("__neon.gps.set(-50, -136)")
    low = snapshot(page, -50, -136, 0.79)
    mid = snapshot(page, -50, -136, 0.8)
    check(f'{layout} selected address starts at 0.8',
          [captions(low)['BACK BAY'], captions(mid)['BACK BAY']], [0, 1])
    page.evaluate('__neon.gps.clear()')
    mid_limit = snapshot(page, -356, 387, 1.6)
    tide = snapshot(page, -356, 387, 2.7)
    check(f'{layout} Tidewell neighbourhood starts above 1.6',
          [captions(mid_limit)['TANK SQUARE'], captions(tide)['TANK SQUARE']], [0, 1])
    check(f'{layout} Tidewell keeps both name lines', bilingual(tide, 'TANK SQUARE', '水塔广场'), True)
    check(f'{layout} city district has both name lines', bilingual(overview, 'OLD TOWN', '老城区'), True)

    west = snapshot(page, -1040, 82, 1.4)
    east = snapshot(page, -790, 211, 1.4)
    check(f'{layout} both dock labels use the bilingual layout',
          [bilingual(west, 'TRADEWIND DOCKS', '信风港区'), bilingual(east, 'STARBOARD MARINA', '右舷码头')],
          [True, True])
    lantern = snapshot(page, -214, 437, 1.2)
    drivein = snapshot(page, 585, 40, 2)
    check(f'{layout} shared causeway caption drawn once', captions(lantern)['LANTERN CAUSEWAY'], 1)
    check(f'{layout} shared drive-in caption drawn once', captions(drivein)['STARLITE DRIVE-IN'], 1)
    english = snapshot(page, -1040, 82, 1.4, 'en')
    check(f'{layout} live switch to one English line',
          [len(block['lines']) for block in english if block['lines'][-1]['text'] == 'TRADEWIND DOCKS'], [1])

    # Force competition at one point with a door and the actual objective above a district caption.
    objective = page.evaluate("""() => {
        const { pois } = __neon.bigmap;
        const job = pois.find(p => p.obj);
        const door = pois.find(p => p.key === 'bar');
        return [job, door].map(p => [p.name, p.x, p.z]);
    }""")
    page.evaluate("""() => {
        const { pois } = __neon.bigmap;
        const job = pois.find(p => p.obj), door = pois.find(p => p.key === 'bar');
        Object.assign(job, { x: 0, z: -112 });
        Object.assign(door, { x: 0, z: -110 });
    }""")
    priority = snapshot(page, 0, -100, 2)
    job, door = [entry[0] for entry in objective]
    names = captions(priority)
    check(f'{layout} objective wins contested door and district space',
          [names[job], names[door], names['OLD TOWN']], [1, 0, 0])
    page.evaluate("""name => {
        document.querySelector('#bmleg [data-cat=job]').click();
        __neon.gps.set(0, -110, name);
    }""", door)
    door_names = snapshot(page, 0, -100, 2, 'en')
    check(f'{layout} selected door caption appears with jobs hidden', captions(door_names)[door], 1)
    page.evaluate("""([job, door]) => {
        const { pois } = __neon.bigmap;
        for (const [name, x, z] of [job, door]) Object.assign(pois.find(p => p.name === name), { x, z });
        __neon.gps.clear();
        document.querySelector('#bmleg [data-cat=job]').click();
    }""", objective)
    for tag, view in [('overview', overview), ('mid zoom', mid), ('detailed', drivein),
                      ('Tidewell detail', tide), ('contested', priority)]:
        check(f'{layout} no caption overlap at {tag}', overlaps(view), [])


def keyboard_cards(page, check):
    search = page.locator('#bmsearch')
    results = page.locator('#bmresults button')
    card = page.locator('#bmcard')
    active = lambda: page.evaluate('document.activeElement.id')
    waypoint = lambda: page.evaluate('__neon.gps.wp')

    page.keyboard.press('Tab')
    check('Tab reaches search and leaves the map open', [active(), page.evaluate('__neon.bigmap.open')],
          ['bmsearch', True])
    check('both walk endpoints are listed without a query', results.all_text_contents()[:2],
          ['Back Bay', 'Coral Beach'])
    page.keyboard.type('sawgrass key national park')
    check('English alias resolves to the district', results.first.inner_text(), 'Sawgrass Key')
    page.keyboard.press('ArrowDown')
    check('focused result previews its card without setting a waypoint', [card.locator('b').inner_text(), waypoint()],
          ['Sawgrass Key', None])
    page.keyboard.press('ArrowUp')
    check('ArrowUp goes back to the query', active(), 'bmsearch')

    for query, expected in [('Ｌｕｍｉｎａ  大道', 'Lumina Boulevard'), ('泻湖开合桥', 'Lagoon Bascule'),
                            ('水塔汉堡', 'TANK BURGER'), ('市场路', 'Market Road')]:
        search.fill(query)
        check(f'alias {query} resolves in English UI', results.first.inner_text(), expected)
    search.fill('灯湾岛')
    check('a shared alias keeps both registered destinations', sorted(results.all_text_contents()),
          ['Lookout Point', 'Toll Court'])
    search.fill('Ember Isle')
    check('future districts are excluded from search', page.locator('#bmresults').inner_text(), 'NO MAP MATCHES')

    view = page.evaluate('__neon.bigmap.view')
    search.fill('BACK BA')
    page.keyboard.press('KeyY')
    page.keyboard.press('ArrowLeft')
    check('typing and caret movement leave map controls alone',
          [search.input_value().lower(), page.evaluate('__neon.bigmap.view'), waypoint()], ['back bay', view, None])
    page.keyboard.press('ArrowDown')
    check('exact walk result outranks longer names', card.locator('b').inner_text(), 'Back Bay')
    check('Back Bay gives the coastbound crossings in order',
          'Back Avenue 2, Back Avenue 1 and Lumina Boulevard' in card.locator('span').inner_text(), True)
    page.keyboard.press('Enter')
    check('Enter moves focus to the card waypoint button', active(), 'bmcard-pin')
    page.keyboard.press('Space')
    check('keyboard waypoint uses the Back Bay rear walk', waypoint(),
          {'x': -50, 'z': -136, 'label': 'Back Bay', 'kind': 'pin'})
    check('GPS finds an on-foot approach to Back Bay',
          page.evaluate('(({mode, ok}) => [mode, ok])(__neon.gps.state())'), ['walk', True])
    page.evaluate("document.querySelector('[data-lang=zh]').click()")
    check('open card, directions and pin button switch to Chinese',
          [card.locator('b').inner_text(), '粉色箭头前往珊瑚海滩' in card.locator('span').inner_text(),
           card.locator('button').inner_text()], ['后湾', True, '清除导航点'])
    page.keyboard.press('Enter')
    check('keyboard clears the waypoint and preserves focus', [waypoint(), active()], [None, 'bmcard-pin'])
    search.fill('水塔广场')
    page.keyboard.press('Enter')
    page.keyboard.press('Enter')
    check('area waypoint clears ground-level buildings near its caption anchor', page.evaluate('''() => {
        const { L, gps } = __neon;
        const { x, z, label } = gps.wp;
        return [label, Math.hypot(x + 356, z - 387) < 32,
            L.solids.some(b => (b.y0 || 0) <= 1 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)];
    }'''), ['Tank Square', True, False])
    page.keyboard.press('Enter')
    page.keyboard.press('Escape')
    check('Escape closes the map from the card', page.evaluate('__neon.bigmap.open'), False)
    page.keyboard.press('KeyM')
    page.wait_for_function('__neon.bigmap.open')


def tap(page, cdp, locator):
    bounds = locator.bounding_box()
    touch_at(cdp, bounds['x'] + bounds['width'] / 2, bounds['y'] + bounds['height'] / 2)


def touch_at(cdp, x, y):
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})


def touch_cards(page, cdp, check):
    page.evaluate("document.querySelector('[data-lang=zh]').click()")
    tap(page, cdp, page.locator('#bmsearch'))
    page.locator('#bmsearch').fill('珊瑚海滩')
    tap(page, cdp, page.get_by_role('button', name='珊瑚海滩', exact=True))
    check('touching a Chinese search result opens the return card',
          page.locator('#bmcard b').inner_text(), '珊瑚海滩')
    check('the return card shows the translated directions',
          '沿后湾路牌向北' in page.locator('#bmcard span').inner_text(), True)
    tap(page, cdp, page.locator('#bmcard-pin'))
    check('the card touch action pins the sand end of the central boardwalk',
          page.evaluate('__neon.gps.wp'), {'x': -15, 'z': 116, 'label': 'Coral Beach', 'kind': 'pin'})
    check('GPS finds an on-foot approach to Coral Beach',
          page.evaluate('(({mode, ok}) => [mode, ok])(__neon.gps.state())'), ['walk', True])
    tap(page, cdp, page.locator('#bmcard-pin'))
    x, y = page.evaluate('__neon.bigmap.world2screen(-15, 116)')
    touch_at(cdp, x, y)
    check('the beach marker itself is touchable and sets the same waypoint',
          [page.locator('#bmcard b').inner_text(), page.evaluate('__neon.gps.wp?.z')], ['珊瑚海滩', 116])


def run():
    results = []

    def check(label, actual, expected):
        passed = actual == expected
        results.append(passed)
        detail = '' if passed else f' (expected {expected!r}, got {actual!r})'
        print(('PASS ' if passed else 'FAIL ') + label + detail, flush=True)

    with sync_playwright() as p:
        browser, page, errors = boot(p, 1280, 720, wait_for_world=False)
        try:
            page.keyboard.press('KeyM')
            page.wait_for_function('__neon.bigmap.open')
            anchors = page.evaluate("""() => {
                const { bigmap, districts } = __neon;
                const anchors = bigmap.debug().anchors;
                return {
                    missing: districts.entries.flatMap(({ region }) => [region, ...region.neighbourhoods])
                        .filter(a => String(anchors[a.id]) !== String(a.map.anchor)).map(a => a.id),
                    docks: [anchors.K9, anchors.K10],
                };
            }""")
            check('all active address IDs use their registered anchors', anchors['missing'], [])
            check('K9 warehouse and K10 berth coordinates', anchors['docks'], [[-1040, 82], [-790, 211]])
            exercise(page, check, 'desktop')
            keyboard_cards(page, check)
            tidewell_title(page, check, 'desktop')

            page.set_viewport_size({'width': 390, 'height': 844})
            page.evaluate("document.querySelector('[data-mode=touch]').click()")
            page.wait_for_function("__neon.input.touchMode && document.getElementById('bmc').width === 390")
            before = page.evaluate('__neon.bigmap.view.k')
            cdp = page.context.new_cdp_session(page)
            cdp.send('Emulation.setTouchEmulationEnabled', {'enabled': True, 'maxTouchPoints': 2})
            tap(page, cdp, page.locator('#bmin'))
            check('phone zoom button responds to touch', page.evaluate('__neon.bigmap.view.k') > before, True)
            exercise(page, check, 'phone')
            touch_cards(page, cdp, check)

            page.set_viewport_size({'width': 480, 'height': 270})
            page.wait_for_function("document.getElementById('bmc').width === 480")
            page.keyboard.press('Escape')
            page.keyboard.press('KeyM')
            page.wait_for_function('__neon.bigmap.open')
            tidewell_title(page, check, 'landscape phone', select_pin=True)
        finally:
            browser.close()
            check('no page errors', errors, [])
            print(f'{sum(results)}/{len(results)} passed', flush=True)
    if not all(results):
        raise SystemExit(1)


# Cold map, first waypoint and route parity
# Rounded polylines and surface shares from the pre-change navigator.
CASES = [
    ('drive', [-310, 57, -470, 57], [[-310, 57], [-470, 57]], 1, None),
    ('walk', [-309, 45, -471, 45], [[-309, 45], [-471, 45]], 1, None),
    ('boat', [-390, 80, -390, 20], [[-390, 80], [-390, 20]], .27, 1),
    ('air', [-830, 368, -840, 440], [[-830, 368], [-840, 440]], 0, 1),
    ('drive', [-310, 57, -390, -40], [[-310, 57], [-391, 46]], 1, None),
    ('walk', [-10, 67, -40, -55],
     [[-10, 67], [-25, 45], [-33, 35], [-35, -9], [-37, -19], [-40, -55]], .25, None),
]

# Measure synchronous event dispatch through the canvas draw, excluding browser presentation.
OPEN = """async () => {
    const {gps, bigmap} = __neon, ctx = document.getElementById('bmc').getContext('2d');
    const draw = ctx.drawImage;
    let drawn = false;
    ctx.drawImage = function (...args) { drawn = true; return draw.apply(this, args); };
    const start = performance.now();
    dispatchEvent(new KeyboardEvent('keydown', {code:'KeyM'}));
    const openMs = performance.now() - start;
    dispatchEvent(new KeyboardEvent('keyup', {code:'KeyM'}));
    ctx.drawImage = draw;
    if (!bigmap.open || !drawn) throw Error('no initial map draw');
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const initial = gps.navStats?.();
    const t = performance.now();
    const first = gps.set(-40, -55, 'TEST');
    bigmap.redraw();
    const routeMs = performance.now() - t;
    if (!first.ok || !document.getElementById('bmstat').textContent.includes('TEST'))
        throw Error('first walking route missing');
    gps.clear();
    return {openMs, routeMs, searchMs:first.ms, initial, after:gps.navStats?.()};
}"""


def check_gps(page):
    timing = page.evaluate(OPEN)
    print('M to canvas and first waypoint to redraw (ms)', timing)
    assert timing['initial'] == {'grids': {}, 'work': 0}
    assert list(timing['after']['grids']) == ['walk']
    assert page.evaluate("__neon.gps.test('fly',0,0,1,1).ok")
    assert page.evaluate('__neon.gps.navStats()') == timing['after']
    modes = {'walk'}
    for mode, coords, line, road, wet in CASES + CASES[::-1]:
        result = page.evaluate('args => __neon.gps.test(...args)', [mode, *coords])
        print(mode, coords, result['ms'], 'ms')
        assert result['ok'] and result['line'] == line, result
        assert result['road'] == road and result['wet'] == wet, result
        assert result['tail'] == (coords[-2:] == [-390, -40]), result
        modes.add(mode)
        stats = page.evaluate('__neon.gps.navStats()')
        assert set(stats['grids']) == modes and stats['work'] == timing['after']['work']
    missing = page.evaluate("__neon.gps.test('drive',-1000,-600,0,0)")
    assert not missing['ok'] and missing['tail'] and missing['why'] == 'no grid near you'
    total = sum(stats['grids'].values()) + stats['work']
    print('retained bytes', stats, total, 'grid builds (ms)', page.evaluate('__neon.gps.gridMs()'))
    assert 0 < stats['work'] < total <= 13.2 * 1024**2
    page.evaluate('__neon.bigmap.close()')
    page.locator('#mapwrap').evaluate('el => el.click()')
    assert page.evaluate('__neon.bigmap.open && !__neon.gps.wp')
    assert page.evaluate('__neon.gps.navStats()') == stats


def gps_case(_argv):
    with sync_playwright() as p:
        browser, page, errors = boot(p, 480, 270)
        try:
            check_gps(page)
            assert not errors, errors
            print('PASS map, routes, buffers and page errors')
        finally:
            browser.close()


if __name__ == '__main__':
    run_cases(
        ('atlas', lambda _: run()),
        ('gps', gps_case),
    )
