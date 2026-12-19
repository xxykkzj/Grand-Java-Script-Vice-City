"""Progressive boot regression, or five fresh browser launches per tier with --times."""
import argparse
import json
from types import SimpleNamespace
from pathlib import Path
from statistics import median

from common import ARGS, CHROME, ROOT, sync_playwright, wait_world

START = """() => {
    const g = __neon, ready = g.worldFullyBuilt;
    const mem = g.debug.mem().total;
    document.getElementById('go').click();
    return {ready, mem, tier: g.quality.level};
}"""


def launch(p):
    options = dict(headless=True, args=ARGS)
    if Path(CHROME).exists():
        options['executable_path'] = CHROME
    return p.chromium.launch(**options)


def run(p, html, tier, timing, paused=False):
    browser = launch(p)
    try:
        page = browser.new_page(viewport=dict(width=960, height=540), locale='en-US')
        page.set_default_timeout(180000)
        errors = []
        page.on('pageerror', lambda e: errors.append(e.stack or str(e)))
        page.add_init_script(f"""(() => {{
            localStorage.setItem('neon-coast-gfx', '{tier}');
            let s = 19;
            Math.random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
        }})()""")
        page.goto(html.resolve().as_uri() + '?debug&perf')
        page.wait_for_function("window.__neon?.debug && document.getElementById('go').offsetParent")
        initial = page.evaluate(START)
        assert initial['tier'] == tier
        eager = initial.get('ready') is None
        if not timing:
            assert initial.get('ready') is False, initial
            check_warp(page)
        if not eager and paused:
            wait_world(page)
        if not eager:
            page.wait_for_function('__neon.worldFullyBuilt || __neon.worldBuildError')
            assert page.evaluate('__neon.worldFullyBuilt'), page.evaluate('__neon.worldBuildError')
        if timing and not eager:
            print(page.evaluate('__neon.worldBuild'), flush=True)
        times = page.evaluate('__neon.debug.bootTimes()')
        def end(name):
            entry = next(t for t in times if t['name'] == name)
            return round(entry['startMs'] + entry['ms'])
        go = end('titleReady')
        full = go if eager else end('worldFullyBuilt')
        assert eager or full > go
        assert not errors, errors
        mem = initial['mem']
        return [go, full, mem['geometryBytes'], mem['textureBytes']]
    finally:
        browser.close()


def check_warp(page):
    page.evaluate("""async () => {
        const g = __neon;
        for (let i = 0; i < 5; i++) {
            await new Promise(requestAnimationFrame);
            g.debug.skip();
        }
    }""")
    page.wait_for_function('!__neon.cut.active')
    # A raised deck makes a false positive on the default y=0 floor impossible.
    page.evaluate("""() => {
        const g = __neon;
        if (g.parkWorld.group.parent || g.worldFullyBuilt) throw Error('park already attached');
        g.debug.foot(-880, 0.6, 210);
    }""")
    page.wait_for_function('__neon.arrivalHold || __neon.worldBuildError')
    held = page.evaluate("""async () => {
        const g = __neon, clock = g.env.tod;
        await new Promise(requestAnimationFrame);
        return [!!g.arrivalHold, g.input.enabled, g.env.tod === clock, g.worldBuildError];
    }""")
    assert held == [True, False, True, None], held
    page.wait_for_function('!__neon.arrivalHold || __neon.worldBuildError')
    arrival = page.evaluate("""async () => {
        const g = __neon;
        await new Promise(requestAnimationFrame);
        const p = g.player.pos, y = g.L.surf.at(p.x, p.z, p.y + 0.6);
        return [g.worldBuildError, g.input.enabled, g.parkWorld.group.visible,
                g.player.onGround, Math.abs(p.x + 880) < 1 && Math.abs(p.z - 210) < 1,
                y > 0.5 && Math.abs(p.y - y) < 0.01, g.worldBuild];
    }""")
    assert arrival[:-1] == [None, True, True, True, True, True], arrival
    wait_world(page)
    print('warp and deck OK', page.evaluate('__neon.worldBuild'), flush=True)


def check_resume(p, html):
    browser = launch(p)
    try:
        page = browser.new_page(viewport=dict(width=960, height=540), locale='en-US')
        page.set_default_timeout(180000)
        errors = []
        page.on('pageerror', lambda e: errors.append(e.stack or str(e)))
        page.add_init_script("""localStorage.setItem('neon-coast-save-2', JSON.stringify({
            v: 7, at: Date.now(), story: 1, world: {pos: {x: -880, y: 0.6, z: 210}}
        }))""")
        for fresh in (False, True):
            page.goto(html.resolve().as_uri() + '?debug')
            page.wait_for_function("window.__neon?.debug && document.getElementById('go').offsetParent")
            assert page.evaluate("""() => {
                const g = __neon;
                return !!g.parkWorld.group.parent && !g.city.group.parent && g.saves.has;
            }""")
            if fresh:
                page.evaluate("""() => {
                    document.getElementById('newg').click();
                    document.getElementById('newyes').click();
                }""")
                assert page.evaluate("__neon.arrivalHold === 'town' && !__neon.input.enabled")
                page.wait_for_function('!__neon.arrivalHold || __neon.worldBuildError')
                assert page.evaluate("""() => {
                    const g = __neon;
                    return !g.worldBuildError && !!g.city.group.parent && g.input.enabled &&
                           Math.abs(g.player.pos.x + 10) < 1;
                }""")
            else:
                page.evaluate("document.getElementById('title').click()")
                assert page.evaluate("""() => {
                    const g = __neon;
                    return g.started && !g.arrivalHold && g.saves.stats.restored === 'foot' &&
                           Math.abs(g.player.pos.y - 0.6) < 0.01 && g.player.pos.x === -880;
                }""")
            assert not errors, errors
            print('remote title', 'New Game' if fresh else 'Continue', 'OK', flush=True)
    finally:
        browser.close()


def check_views(p, args):
    # viewperf has its own Go and opening skips. Run those unchanged, then wait
    # before the placement checks and the first measured view.
    import viewperf
    config = SimpleNamespace(html=args.html, width=960, height=540, seed=19,
                             frames=20, warmup=10, views=list(viewperf.VIEWS),
                             hardware=False, check_fps=False)
    init = viewperf.INIT
    marker = '    const gl ='
    assert init.count(marker) == 1
    browser = launch(p)
    try:
        viewperf.INIT = init.replace(marker, """    if ('worldFullyBuilt' in g) {
        g.paused = true;
        const until = performance.now() + 180000;
        while (!g.worldFullyBuilt && !g.worldBuildError && performance.now() < until)
            await new Promise(requestAnimationFrame);
        if (!g.worldFullyBuilt) throw Error(g.worldBuildError || 'world build timed out');
        g.paused = false;
    }
""" + marker)
        result = viewperf.measure(browser, config)
    finally:
        viewperf.INIT = init
        browser.close()
    if args.out:
        args.out.write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    if args.baseline and viewperf.compare(json.loads(args.baseline.read_text()), result):
        raise SystemExit(1)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--html', type=Path, default=Path(ROOT) / 'dist/index.html')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--viewperf', action='store_true', help='wait for all areas in the short viewperf run')
    parser.add_argument('--baseline', type=Path)
    parser.add_argument('--out', type=Path)
    mode.add_argument('--times', action='store_true')
    mode.add_argument('--resume', action='store_true', help='exercise both choices from a remote save')
    parser.add_argument('--paused', action='store_true', help='pause simulation after Go during software timing runs')
    args = parser.parse_args()
    with sync_playwright() as p:
        if args.viewperf:
            check_views(p, args)
        elif args.resume:
            check_resume(p, args.html)
        else:
            for tier in ('low', 'high'):
                rows = []
                for i in range(5 if args.times else 1):
                    row = run(p, args.html, tier, args.times, args.times and args.paused)
                    print(tier, i + 1, 'Go ms, full ms, title geometry B, texture B', *row, flush=True)
                    rows.append(row)
                if args.times:
                    print(tier, 'median', *map(median, zip(*rows)), flush=True)
