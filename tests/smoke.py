"""Boot, placement, controls and a complete Fizz Run through the street doors."""
from common import boot, sync_playwright


def run(suite, vw=480, vh=270):
    """Run a check-based callback in a fresh browser at the requested viewport."""
    results = []

    def check(label, actual, expected=True):
        passed = actual == expected
        results.append(passed)
        detail = '' if passed else f' (expected {expected!r}, got {actual!r})'
        print(('PASS ' if passed else 'FAIL ') + label + detail, flush=True)

    with sync_playwright() as p:
        browser, page, errors = boot(p, vw, vh)
        try:
            suite(page, check)
        finally:
            browser.close()
            check('no page errors', errors, [])
            print(f'{sum(results)}/{len(results)} passed')
    if not all(results):
        raise SystemExit(1)


def enter(page, key):
    # Let the street ring start the scene. Skipping runs its remaining callbacks,
    # including the fade and possible walk back outside for a story visit.
    page.evaluate('key => __neon.debug.warp(key)', key)
    page.wait_for_function('__neon.cut.active')
    page.keyboard.press('KeyX')
    page.wait_for_function('!__neon.cut.active')
    page.evaluate("""() => {
        const r = __neon.rules;
        for (let i = 0; r.walking && i < 100; i++) r.update(1/30);
    }""")
    return page.evaluate("""() => {
        const d = __neon.debug, j = d.jobState(), v = d.venue();
        return [v.inside, v.busy, j.job, j.si, j.type, j.story];
    }""")


def smoke(page, check):
    js = page.evaluate
    check('playing on foot', js('__neon.started && !__neon.paused && __neon.mode === "foot"'))
    check('scene drawn', js('__neon.debug.tris() > 0 && !__neon.renderer.getContext().isContextLost()'))
    check('boot diagnostics', js('__neon.debug.mem().total.geometryBytes > 0 && __neon.debug.bootTimes().some(e => e.name === "titleReady" && e.ms > 0)'))
    for probe in ('footprints().bad', 'propsOnRoad()', 'doorCheck()', 'beachCheck()', 'parkedCheck().bad'):
        check(probe, js('__neon.debug.' + probe), [])

    page.keyboard.press('KeyM')
    check('map opens', js('__neon.bigmap.open'))
    page.keyboard.press('Escape')
    check('map closes', js('!__neon.bigmap.open'))
    js('() => { __neon.debug.bike(); }')
    page.keyboard.press('KeyE')
    check('board bike', js('[__neon.mode, __neon.vehicle?.driven]'), ['bike', True])
    page.keyboard.press('KeyE')
    check('dismount', js('[__neon.mode, !!__neon.vehicle]'), ['foot', False])

    # Shop before taking the job. During the job the same door is a pickup.
    check('ordinary mart visit', enter(page, 'mart'), ['mart', None, None, None, None, 0])
    cash = js('__neon.money')
    js('() => { __neon.health = 60; __neon.debug.useAt(); }')
    check('counter opens', js('__neon.places.shop'), 'mart')
    page.keyboard.press('Enter')
    check('drink charges $5 and heals 15', js('[__neon.money, __neon.health]'), [cash - 5, 75])
    page.keyboard.press('Escape')
    js('__neon.debug.exitRoom()')

    check('bar starts Fizz Run', enter(page, 'bar'), [None, None, 'fizz', 0, 'visit', 0])
    check('mart starts timed delivery', enter(page, 'mart'), [None, None, 'fizz', 1, 'drop', 0])
    job = js('__neon.debug.jobState()')
    check('delivery timer running', 0 < job['t'] <= 55)
    check('pier destination', job['mark'][::2], [40, 233])
    js('pos => __neon.debug.foot(...pos)', job['mark'])
    page.wait_for_function('__neon.debug.jobState().si === 2')
    cash = js('__neon.money')
    check('return to bar completes chapter', enter(page, 'bar'), [None, None, None, None, None, 1])
    check('job pays $300', js('__neon.money'), cash + 300)
    check('bar now open for free roam', enter(page, 'bar'), ['bar', None, None, None, None, 1])


if __name__ == '__main__':
    run(smoke)
