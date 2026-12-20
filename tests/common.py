# Shared boot for the headless checks: Chrome with SwiftShader (no GPU needed), the built dist/index.html
# with the debug API, a new game started and its opening scene skipped. Usage: see tests/README.md.
import os, time
from playwright.sync_api import sync_playwright  # noqa: F401  (re-exported for the scripts)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
# --mute-audio: the tests often run on the owner's PC, so no music or engine sounds out of the speakers (the audio
# graph still runs, so the sound checks still see it)
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio']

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
