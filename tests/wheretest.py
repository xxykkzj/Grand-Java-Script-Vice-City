"""D-008 address probes before and after the progressive detail queue."""
from pathlib import Path

from common import ARGS, CHROME, ROOT, sync_playwright, wait_world


# Include cuts on both sides of the legacy seams and all five Tidewell zones.
PROBES = [
    ('Driftwood deck', 40, 200, None, 'old', 'O7', 'Driftwood Pier', '浮木栈桥'),
    ('Starlight deck', 272, 125, None, 'old', 'O8', 'Starlight Pier', '星光栈桥'),
    ('Marina deck', -790, 211, None, 'key', 'K10', 'Starboard Marina', '右舷码头'),
    ('Crystal Springs', -1004, 476, 'water', 'park', 'S6', 'Crystal Springs', '水晶泉'),
    ('Lantern diner', 494, 304, None, 'lantern', 'L1', 'Toll Court', '收费亭广场'),
    ('Halcyon deck', -390, 53, 'deck', 'old', 'O9', 'Halcyon Causeway', '晴湾跨海堤道'),
    ('Halcyon water', -390, 53, 'water', None, None, 'Open Water', '开阔水域'),
    ('Seawall inside', -50, -149.9, None, 'old', 'O1', 'Back Bay', '后湾'),
    ('Seawall outside', -50, -150.1, None, None, None, 'Open Water', '开阔水域'),
    ('Pier start land', 40, 149.9, None, 'old', 'O6', 'Coral Beach', '珊瑚海滩'),
    ('Pier start deck', 40, 150.1, None, 'old', 'O7', 'Driftwood Pier', '浮木栈桥'),
    ('Dockside west', -890.1, 82, None, 'key', 'K9', 'Tradewind Docks', '信风港区'),
    ('Dockside east', -889.9, 82, None, 'key', 'K10', 'Starboard Marina', '右舷码头'),
    ('Headland north', 640, 5.9, None, 'palisade', 'P7', 'Picnic Ledge', '野餐台地'),
    ('Headland south', 640, 6.1, None, 'palisade', 'P8', 'Summit Gardens', '峰顶花园'),
    ('Islet north', 482, 323.9, None, 'lantern', 'L1', 'Toll Court', '收费亭广场'),
    ('Islet south', 482, 324.1, None, 'lantern', 'L2', 'Lookout Point', '望潮角'),
    ('Tidewell yard', -550, 380, None, 'tidewell', 'T1', 'Slipway Reach', '船台湾'),
    ('Tidewell exchange', -474, 368, None, 'tidewell', 'T2', 'Auction Quay', '拍卖码头'),
    ('Tidewell square', -356, 387, None, 'tidewell', 'T3', 'Tank Square', '水塔广场'),
    ('Tidewell housing', -508, 436, None, 'tidewell', 'T4', 'Shift Row', '轮班街'),
    ('Tidewell court', -376, 468, None, 'tidewell', 'T5', 'First Light', '晨光里'),
    ('Tidewell inlet cut', -520, 354, None, None, None, 'Open Water', '开阔水域'),
]


def snapshot(page):
    return page.evaluate("""probes => ({
        full: __neon.worldFullyBuilt,
        tidewellAttached: !!__neon.districts.byName.tidewell.group.parent,
        rows: probes.map(([, x, z, surface]) => ['en', 'zh-CN'].map(lang =>
            __neon.debug.where(x, z, { surface: surface ?? undefined, lang }))),
    })""", PROBES)


def run(page, check):
    page.wait_for_function("window.__neon?.debug && document.getElementById('go').offsetParent",
                           timeout=180_000)
    before = snapshot(page)
    check('title before remote detail attaches', [before['full'], before['tidewellAttached']], [False, False])

    page.evaluate("() => { document.getElementById('go').click(); __neon.paused = true; }")
    wait_world(page)
    after = snapshot(page)
    check('remote details finished', [after['full'], after['tidewellAttached']], [True, True])

    for (tag, _, _, _, district, local, en, zh), early, late in zip(PROBES, before['rows'], after['rows']):
        for expected, a, b in zip((en, zh), early, late):
            check(f'{tag} · {expected}', (a['district'], a['neighbourhood'], a['name']), (district, local, expected))
            check(f'{tag} · {expected} after detail', {**a, 'ready': True}, b)
    check('readiness belongs to the queried district', [
        before['rows'][5][0]['ready'], before['rows'][19][0]['ready'], after['rows'][19][0]['ready'],
    ], [True, False, True])

    more = page.evaluate("""() => {
        const g = __neon, d = g.debug, p = g.L.places.club;
        const keys = ({ region, district, neighbourhood, street }) => [region, district, neighbourhood, street];
        const outside = d.where(p.x, p.z);
        d.inside('club');
        const inside = d.where();
        const explicit = d.where(40, 200);
        document.querySelector('[data-lang="zh"]').click();
        const translated = d.where();
        const backAvenue = d.where(-50, -68);
        document.querySelector('[data-lang="en"]').click();
        d.exitRoom();
        const exit = d.where();
        const uphill = d.where(-1001, 318, { lang: 'en' }).nearest;
        const tower = d.where(-1000, 318, { lang: 'en' }).nearest;
        const highPhase = d.where(-356, 387, { phase: 99 });
        const oldPhase = d.where(-356, 387, { phase: 1 });
        const bridge = d.where(-390, 53, { surface: 'deck' });
        const below = d.where(-390, 53, { surface: 'water' });
        const boat = g.vehicle;
        g.vehicle = { boat: true, x: -390, y: -0.6, z: 53 };
        const aboard = d.where();
        g.vehicle = boat;
        const main = d.where(-380, 420);
        const market = d.where(-420, 368, { lang: 'zh' });
        return {
            outside: [outside.place, outside.door?.id, outside.door?.m],
            indoor: [keys(outside), keys(inside), inside.place, inside.door?.id, inside.door?.m],
            translated: [translated.districtName, translated.place, translated.door?.name, backAvenue.street],
            explicit: explicit.neighbourhood, exit: [exit.district, exit.door?.id],
            exact: [tower.id, tower.m, tower.bearing], east: [uphill.id, uphill.m, uphill.bearing],
            phase: [highPhase.neighbourhood, highPhase.place, oldPhase.neighbourhood, oldPhase.region],
            bridge: [bridge.street, bridge.place, below.street, below.place, below.door, aboard.surface, aboard.neighbourhood],
            roads: [main.street, market.street],
        };
    }""")
    check('entrance at ground level', more['outside'], ['Club Prism', 'club', 0])
    check('indoor coordinates resolve through the outdoor door', more['indoor'][0], more['indoor'][1])
    check('indoor place and door', more['indoor'][2:], ['Club Prism', 'club', 0])
    check('language switch updates names and streets', more['translated'],
          ['老城区', 'Club Prism 夜店', 'Club Prism 夜店', '后街 2 路'])
    check('explicit coordinates override indoor actor', more['explicit'], 'O7')
    check('outdoor address after exit', more['exit'], ['old', 'club'])
    check('distance and bearing at the anchor', more['exact'], ['firewatch', 0, None])
    check('compass bearing east to the anchor', more['east'], ['firewatch', 1, 90])
    check('phase bounds preserve released Tidewell', more['phase'], ['T3', 'Tidewell Water Tower', None, 'Outer'])
    check('bridge address and boat below it', more['bridge'],
          ['Halcyon Causeway', 'Halcyon Causeway', None, None, None, 'water', None])
    check('Tidewell street names', more['roads'], ['Main Street', '市场路'])


if __name__ == '__main__':
    import sys

    sys.stdout.reconfigure(encoding='utf-8')
    results = []

    def check(tag, actual, expected):
        passed = actual == expected
        results.append(passed)
        detail = '' if passed else f' (expected {expected!r}, got {actual!r})'
        print(f"{'PASS' if passed else 'FAIL'} {tag}{detail}", flush=True)

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=CHROME, headless=True, args=ARGS)
        page = browser.new_page(viewport={'width': 480, 'height': 270}, locale='en-US')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        try:
            page.goto((Path(ROOT) / 'dist/index.html').as_uri() + '?debug')
            run(page, check)
        finally:
            browser.close()
            check('no page errors', errors, [])
            print(f'{sum(results)}/{len(results)} passed', flush=True)
    raise SystemExit(0 if all(results) else 1)
