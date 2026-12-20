"""Static stream lifetime and recovery. --baseline PATH adds a seeded comparison.

Use --cold-gc with --baseline to compare the retained title heap without starting the tour.
"""
import argparse
import base64
import io
from pathlib import Path

from common import ARGS, CHROME, ROOT, sync_playwright, wait_world
from viewperf import SAMPLE, VIEWS


# Freeze the simulation between samples (including during progressive loading).
# The real browser clock still runs for boot timing and the detail scheduler.
INIT = """(() => {
    let seed = 42, tick = 100000, last = -1;
    // InterleavedBuffer UUIDs consume Math.random during registration. Start
    // the live traffic and particle sequence independently of allocation.
    window.seedTour = () => { seed = 42; };
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const raf = requestAnimationFrame;
    window.requestAnimationFrame = fn => raf(now => {
        const g = window.__neon;
        if (!g || !performance.getEntriesByName('neon:boot:titleReady').length) return fn(now);
        if (!g.started) g.paused = true;
        if (last !== now && !g.paused) tick += 50;
        last = now;
        fn(tick);
    });
})()"""

MEM = """() => {
    const g = __neon, m = g.debug.mem(), boot = {};
    for (const {name, startMs, ms} of g.debug.bootTimes())
        if (['titleReady', 'worldFullyBuilt'].includes(name)) boot[name] = Math.round(startMs + ms);
    let batches = 0, vertices = 0, backup = 0, released = 0, probes = 0, tiles = 0;
    g.scene.traverse(o => {
        if (!o.userData.shadowStatic || o.isInstancedMesh || o.userData.shadowMoving) return;
        const geo = o.geometry, {position, normal, color, aWin} = geo.attributes;
        const district = o.userData.waterfront?.district;
        if (district === 'key' && aWin?.count !== position.count) throw Error('window stream');
        for (const tile of o.userData.shadowTiles || []) {
            if (tile.geometry.attributes.position !== position) throw Error('unshared tile');
            tiles++;
        }
        if (!normal.normalized || !color.normalized) return;
        if (!geo.boundingBox || !Number.isFinite(geo.boundingSphere?.radius)
            || !(position.array instanceof Float32Array)) throw Error('bounds or position');
        if (district === 'old' || district === 'key') {
            if (normal.array?.length !== 3 * position.count) throw Error('frontage probe');
            probes++;
        }
        for (const a of [normal, color]) {
            if (a.count !== position.count || a.data.stride !== 4) throw Error('packed layout');
            if (!a.data.array) released += 4 * a.count;
            backup += a.data.runs?.byteLength || 0;
        }
        batches++;
        vertices += position.count;
    });
    return {...boot, geometry:m.total.geometryBytes, textures:m.total.textureBytes, heap:m.heap?.used,
            batches, vertices, backup, released, probes, tiles};
}"""

SHOT = """async view => {
    const g = __neon;
    g.paused = false;
    const [row] = await (""" + SAMPLE + """)([view, 2, 1]);
    g.paused = true;
    const lists = g.renderer.renderLists.get(g.scene, 0);
    const counts = [...lists.opaque, ...lists.transmissive, ...lists.transparent]
        .filter(({object:o}) => o.userData.shadowStatic && !o.isInstancedMesh && !o.userData.shadowMoving)
        .map(({geometry:b}) => (b.index?.count ?? b.attributes.position.count) / 3).sort();
    g.debug.lum();
    return [row.calls, row.tris, g.renderer.domElement.toDataURL(), counts];
}"""

RESTORE = """async () => {
    const g = __neon, d = g.debug, gl = g.renderer.getContext();
    const frame = () => new Promise(requestAnimationFrame);
    for (const tier of ['low','high']) {
        if (d.gfx(tier).shadows !== (tier === 'high')) throw Error('shadow switch');
        await frame();
    }
    const ext = gl.getExtension('WEBGL_lose_context');
    const event = name => new Promise(resolve => gl.canvas.addEventListener(name, resolve, {once:true}));
    const lost = event('webglcontextlost'), restored = event('webglcontextrestored');
    ext.loseContext();
    await lost;
    await new Promise(resolve => setTimeout(resolve, 150));
    ext.restoreContext();
    await restored;
    await frame();
    const shot = d.lum();
    return !gl.isContextLost() && gl.getError() === gl.NO_ERROR && shot.mean > 0 && shot.calls > 0;
}"""


def compare(before, after):
    from PIL import Image, ImageChops, ImageStat

    def pixels(url):
        return Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB')

    delta = ImageChops.difference(pixels(before[2]), pixels(after[2]))
    avg = sum(ImageStat.Stat(delta).mean) / 3
    channels = delta.split()
    peak = ImageChops.lighter(ImageChops.lighter(*channels[:2]), channels[2])
    large = sum(peak.histogram()[9:]) / (delta.width * delta.height)
    print('before', *before[:2], 'after', *after[:2], 'static', after[3],
          f'MAE {avg:.4f}, >8 {large:.4%}', flush=True)
    # Strict equality for the actual static draws. The full scene includes
    # live crowds and particles, so use the same per-view gate as viewperf.
    return (before[3] == after[3] and all(after[i] <= 1.1 * before[i] for i in (0, 1))
            and avg < 1 and large < .005)


def open_title(browser, html, level):
    page = browser.new_page(viewport=dict(width=960, height=540))
    page.set_default_timeout(180000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script(f"localStorage.setItem('neon-coast-gfx','{level}');" + INIT)
    page.goto(html.resolve().as_uri() + '?debug&perf')
    page.wait_for_function("window.__neon?.debug && document.getElementById('go').offsetParent")
    return page, errors


def cold_gc(browser, html, level):
    page, errors = open_title(browser, html, level)
    try:
        cdp = page.context.new_cdp_session(page)
        before, after = page.evaluate("""() => {
            const before = performance.memory.usedJSHeapSize;
            gc();
            return [before, performance.memory.usedJSHeapSize];
        }""")
        retained = cdp.send('Runtime.getHeapUsage')
        assert not errors, errors
        assert page.evaluate('!__neon.started && !__neon.worldFullyBuilt')
        print(level, html.name, 'cold', dict(beforeGc=before, afterGc=after, **retained), flush=True)
        return after
    finally:
        page.close()


def tour(browser, html, level, packed, reference=None):
    page, errors = open_title(browser, html, level)
    cold = page.evaluate(MEM)
    print(level, html.name, 'cold', cold, flush=True)
    page.evaluate("""() => {
        const g = __neon;
        seedTour();
        g.paused = true;
        g.audio.start = () => {};
        g.adaptive.enabled = false;
        g.adaptive.set(1);
        document.getElementById('go').click();
    }""")
    wait_world(page)
    page.evaluate("""async () => {
        const g = __neon;
        seedTour();
        g.paused = false;
        for (let i = 0; i < 8; i++) { await new Promise(requestAnimationFrame); g.debug.skip(); }
        g.paused = true;
    }""")
    shots, failures = {}, []
    for name, view in VIEWS.items():
        shot = page.evaluate(SHOT, view)
        if reference:
            print(level, name, end=' ')
            if not compare(reference[name], shot):
                failures.append(name)
        elif not packed:
            shots[name] = shot
    end = page.evaluate(MEM)
    print(level, html.name, 'tour', end, flush=True)
    if packed:
        if (end['batches'] < 6 or end['probes'] != 2 or end['released'] != end['vertices'] * 8
                or end['released'] <= end['backup']):
            failures.append('packing/release')
        if not page.evaluate(RESTORE):
            failures.append('restore')
        restored = page.evaluate(MEM)
        print(level, 'restored', restored, flush=True)
        if not restored['tiles'] or not restored['released']:
            failures.append('shadow tiles/re-upload')
    page.close()
    return shots, failures + errors


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--baseline', type=Path)
    parser.add_argument('--cold-gc', action='store_true', help='sample each title once before and after gc()')
    args = parser.parse_args()
    if args.cold_gc and args.baseline is None:
        parser.error('--cold-gc requires --baseline')
    failed = []
    with sync_playwright() as p:
        flags = ARGS + ['--enable-precise-memory-info']
        if args.cold_gc:
            flags.append('--js-flags=--expose-gc')
        browser = p.chromium.launch(args=flags,
                                    executable_path=CHROME if Path(CHROME).exists() else None)
        current = Path(ROOT) / 'dist/index.html'
        for level in ('low', 'high'):
            if args.cold_gc:
                before = cold_gc(browser, args.baseline, level)
                after = cold_gc(browser, current, level)
                print(level, 'retained title heap delta', after - before, 'bytes', flush=True)
                if after > before:
                    failed.append(f'{level}/cold heap +{after - before} bytes')
                continue
            reference = None
            if args.baseline:
                reference, errors = tour(browser, args.baseline, level, False)
                failed.extend(errors)
            _, errors = tour(browser, current, level, True, reference)
            failed.extend(f'{level}/{e}' for e in errors)
        browser.close()
    assert not failed, failed
    print('PASS both tiers')
