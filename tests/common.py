"""Boot isolated Chrome fixtures and run the selected cases in a browser suite."""
import argparse
import os
import sys
import time
import traceback

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
# --mute-audio: the tests often run on the owner's PC, so no music or engine sounds out of the speakers (the audio
# graph still runs, so the sound checks still see it)
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio']


def sync_playwright():
    # Node-only modes can load their suites without Playwright installed.
    from playwright.sync_api import sync_playwright as playwright
    return playwright()

def wait_world(pg):
    # Avoid rendering hundreds of identical software frames while waiting. The
    # same per-frame work queue runs when paused, with simulation time frozen.
    paused = pg.evaluate('() => { const g = __neon, old = g.paused; g.paused = true; return old; }')
    try:
        pg.wait_for_function('__neon.worldFullyBuilt || __neon.worldBuildError', timeout=180000)
        error = pg.evaluate('__neon.worldBuildError')
        if error:
            raise AssertionError('District build failed: ' + error)
    finally:
        pg.evaluate('value => { __neon.paused = value; }', paused)


def boot(p, vw=960, vh=540, query='debug', wait_for_world=True):
    kw = {'args': ARGS, 'headless': True}
    if os.path.exists(CHROME): kw['executable_path'] = CHROME
    b = p.chromium.launch(**kw)
    pg = b.new_page(viewport={'width': vw, 'height': vh}, locale=os.environ.get('NEON_LOCALE', 'en-US'))
    errs = []
    pg.on('pageerror', lambda e: errs.append((e.stack or str(e)) if os.environ.get('ERR_STACK') else str(e)))
    pg.goto('file://' + os.path.join(ROOT, 'dist', 'index.html') + '?' + query)
    pg.wait_for_function('window.__neon && window.__neon.debug', timeout=180000)
    pg.wait_for_function("!document.getElementById('go').disabled && document.getElementById('go').offsetParent !== null", timeout=180000)
    pg.evaluate("document.getElementById('go').click()")
    for _ in range(6):
        time.sleep(0.5)
        try: pg.evaluate('__neon.debug.skip()')
        except Exception: pass
    if wait_for_world:
        wait_world(pg)
    return b, pg, errs


def run_cases(*cases, default_options=None):
    """Run every case in turn, keeping failures from hiding subsequent results."""
    cases = dict(cases)
    parser = argparse.ArgumentParser()
    parser.add_argument('--case', choices=cases, help='run one case and pass it any remaining options')
    argv = sys.argv[1:]
    if argv:
        if argv[0] == '--case':
            name = parser.parse_args(argv[:2]).case
            options = argv[2:]
        elif argv[0].startswith('--case='):
            name = parser.parse_args(argv[:1]).case
            options = argv[1:]
        elif default_options and argv[0] not in ('-h', '--help'):
            name, options = default_options, argv
        else:
            parser.parse_args(argv)
            return
        print(f'== {name} ==', flush=True)
        raise SystemExit(cases[name](options))

    failed = []
    for name, case in cases.items():
        print(f'== {name} ==', flush=True)
        try:
            if case([]):
                failed.append(name)
        except SystemExit as error:
            if error.code:
                failed.append(name)
                if not isinstance(error.code, int):
                    print(error.code, file=sys.stderr, flush=True)
        except Exception:
            failed.append(name)
            traceback.print_exc()

    print(f'Suite cases: {len(cases) - len(failed)} passed, {len(failed)} failed', flush=True)
    if failed:
        raise SystemExit('Failed cases: ' + ', '.join(failed))


def reload_fresh_game(page):
    """Reload the persisted slot and wait for its progressive district build."""
    page.reload(timeout=180000)
    page.wait_for_function("window.__neon?.debug && document.querySelector('#go').offsetParent", timeout=180000)
    page.evaluate("document.querySelector('#go').click()")
    page.wait_for_function('__neon.started', timeout=180000)
    page.evaluate("() => { for(let i=0;i<8;i++) __neon.debug.skip(); }")
    wait_world(page)


def probe(page, check, name, script, expected):
    """Report a failed probe and keep checking the remaining fixtures."""
    try:
        detail = page.evaluate(script)
        check(name, True if expected(detail) else detail)
    except Exception as error:
        check(name, str(error))
