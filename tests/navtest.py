"""Check a cold map, first waypoint, retained buffers and cross-mode route parity."""
from common import boot, sync_playwright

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


def check(page):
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


if __name__ == '__main__':
    with sync_playwright() as p:
        browser, page, errors = boot(p, 480, 270)
        try:
            check(page)
            assert not errors, errors
            print('PASS map, routes, buffers and page errors')
        finally:
            browser.close()
