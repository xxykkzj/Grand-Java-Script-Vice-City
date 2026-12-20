"""D-008 atlas labels in desktop and phone layouts."""
from collections import Counter
from itertools import combinations

from common import boot, sync_playwright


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
                    y - last.lines[0].y === (size + last.lines[0].size) / 2 + 2) {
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
        l1, t1, r1, b1 = a['rect']
        l2, t2, r2, b2 = b['rect']
        if l1 < r2 and l2 < r1 and t1 < b2 and t2 < b1:
            collisions.append([a['lines'][0]['text'], b['lines'][0]['text']])
    return collisions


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

            page.set_viewport_size({'width': 390, 'height': 844})
            page.evaluate("document.querySelector('[data-mode=touch]').click()")
            page.wait_for_function("__neon.input.touchMode && document.getElementById('bmc').width === 390")
            before = page.evaluate('__neon.bigmap.view.k')
            cdp = page.context.new_cdp_session(page)
            cdp.send('Emulation.setTouchEmulationEnabled', {'enabled': True, 'maxTouchPoints': 2})
            bounds = page.locator('#bmin').bounding_box()
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [
                {'x': bounds['x'] + bounds['width'] / 2, 'y': bounds['y'] + bounds['height'] / 2},
            ]})
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            check('phone zoom button responds to touch', page.evaluate('__neon.bigmap.view.k') > before, True)
            exercise(page, check, 'phone')
        finally:
            browser.close()
            check('no page errors', errors, [])
            print(f'{sum(results)}/{len(results)} passed', flush=True)
    if not all(results):
        raise SystemExit(1)


if __name__ == '__main__':
    run()
