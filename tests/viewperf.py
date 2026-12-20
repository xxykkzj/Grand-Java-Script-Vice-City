"""Fixed-camera frame gaps. Run after npm run build, on the same machine for both builds.

python3 tests/viewperf.py --out /tmp/before.json
python3 tests/viewperf.py --baseline /tmp/before.json --out /tmp/after.json
Both tiers gate on calls and triangles (at most +10%). JS ms and p50/p95 are advisory
on software and hardware renderers; hardware frame times need owner review before release.
Use --html for a saved build. For a short smoke run use --frames 20 --warmup 10.
"""
import argparse
import json
import math
from pathlib import Path
from statistics import median

from common import ARGS, CHROME, ROOT, sync_playwright

# Clock, weather, player and camera. Keep the player near the camera for crowd spawning and LOD.
STREET = [-10, 0, 67], [-10, 2.5, 67, -14, 1, 51]
VIEWS = {
    'lagoon': [12, 'clear', [-650, 0, 324], [-650, 9, 324, -650, 2, 360], 'lagoon'],
    'driftwood': [12, 'clear', [40, 0, 405], [40, 8, 405, 40, 2, 440]],
    'cove': [19, 'clear', [540, 0, 170], [540, 3, 170, 558, 1, 190]],
    'marsh': [22, 'rain', [-830, 0, 368], [-830, 3, 368, -846, 1, 412]],
    'hill': [12, 'clear', [471, 0, 53], [471, 3, 53, 520, 4, 53]],
    'street': [8, 'clear', *STREET],
    'bridge': [12, 'clear', [-390, 9.5, 58], [-390, 14, 58, -440, 6, 57]],
    'rain': [21, 'rain', *STREET],
    'quiet': [4, 'clear', *STREET],
    'key-east': [12, 'clear', [-485, 0, 57], [-485, 2.5, 57, -390, 9.5, 53]],
    'crown': [12, 'clear', [-390, 9.5, 48], [-390, 12, 48, -300, 3, 53]],
    'west-wall': [12, 'clear', [-298, 0, 67], [-298, 2.5, 67, -390, 9.5, 53]],
}

# A separate page per tier is essential: texture sizes are chosen at startup.
INIT = """async level => {
    const g = __neon, d = g.debug;
    if (g.quality.level !== level) throw Error('wrong startup quality');
    g.adaptive.enabled = false;
    g.adaptive.set(1);
    document.getElementById('go').click();
    for (let i = 0; i < 8; i++) {
        await new Promise(requestAnimationFrame);
        d.skip();
    }
    const gl = g.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
            multiDraw: !!gl.getExtension('WEBGL_multi_draw'),
            dpr: g.renderer.getPixelRatio(), size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
            checks: [d.footprints().bad, d.propsOnRoad(), d.doorCheck(), d.beachCheck(),
                     d.parkedCheck().bad, d.parkCheck()]};
}"""

SAMPLE = """async ([view, warmup, frames]) => {
    const [hour, weather, pos, shot, lift] = view;
    const g = __neon, d = g.debug, frame = () => new Promise(requestAnimationFrame);
    g.env.speed = 0;
    d.time(hour);
    g.env.setWeather(weather);
    const rain = weather === 'rain';
    Object.assign(g.env.w, rain ? {cloud:.95, rain:.6, fog:.12} : {cloud:.12, rain:0, fog:0});
    g.env.wet = rain ? 1 : 0;
    g.player.pos.set(...pos);
    d.shot(shot);
    if (lift) {
        const br = g.lantern.debug;
        br.ask(lift, 20);
        const span = br.tick(4).find(b => b.id === lift);
        if (span?.state !== 'opening') throw Error('span did not lift: ' + JSON.stringify(span));
    }
    for (let i = 0; i < warmup; i++) await frame();
    let prev = await frame(), builds = d.gfx().envBuilds;
    const rows = [];
    for (let i = 0; i < frames; i++) {
        const now = await frame(), last = g.perf.last, info = g.renderer.info.render;
        if (!g.started || g.paused || document.hidden || g.cut.active || g.renderer.getContext().isContextLost()
            || g.adaptive.enabled || g.renderer.getPixelRatio() !== 1 || now <= prev || !info.calls)
            throw Error('invalid frame or changed resolution');
        const next = d.gfx().envBuilds;
        rows.push({gap: now - prev, js: last.total, crowds: last.crowds, draw: last.draw,
                   calls: info.calls, tris: info.triangles, rebuild: next !== builds,
                   cars: g.traffic.count(), peds: g.peds.active});
        builds = next;
        prev = now;
    }
    return rows;
}"""


# Run after sampling so the synthetic time series cannot affect performance results.
CHECK_FPS = """async () => {
    const g = __neon, hud = g.hud, update = hud.update;
    const panel = document.getElementById('perf');
    // Two callbacks ensure a complete game tick regardless of rAF registration order.
    const tick = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    let state;
    hud.update = (dt, st, now) => { state = st; update(dt, st, now); };
    await tick();
    hud.update = update;
    const readings = [];
    for (const dt of [.05, .025]) {
        await tick();
        hud.resetFps();
        // Partial pre-pause window must not contribute to the resumed sample.
        update(dt, state, 0);
        update(dt, state, 20);
        g.paused = true;
        await tick();
        g.paused = false;
        panel.textContent = '';
        for (let i = 0; i <= 5; i++) {
            update(dt, state, 5000 + 100 * i);
            if (i < 5 && panel.textContent) throw Error('stale FPS window');
        }
        readings.push(Number(panel.textContent.split(/\\s+/)[1]));
    }
    return readings;
}"""


def summarize(rows):
    gaps = sorted(row['gap'] for row in rows)
    result = {key: median(row[key] for row in rows)
              for key in ('calls', 'tris', 'js', 'crowds', 'draw', 'cars', 'peds')}
    result.update(p50=median(gaps), p95=gaps[math.ceil(.95 * len(rows)) - 1],
                  rebuilds=[i for i, row in enumerate(rows) if row['rebuild']])
    return result


def measure(browser, args):
    report = {'browser': browser.version, 'frames': args.frames, 'warmup': args.warmup,
              'views': {name: VIEWS[name] for name in args.views}, 'device': {}, 'results': {}}
    for level in ('low', 'high'):
        page = browser.new_page(viewport={'width': args.width, 'height': args.height})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.add_init_script(f"localStorage.setItem('neon-coast-gfx', '{level}')")
        if args.seed is not None:
            # Match procedural choices across builds without altering the browser's frame clock.
            page.add_init_script('''(() => {
                let state = %d;
                Math.random = () => ((state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296);
            })()''' % args.seed)
        page.goto(args.html.resolve().as_uri() + '?debug&perf')
        page.wait_for_function("window.__neon?.debug && document.getElementById('go').offsetParent !== null",
                               timeout=180000)
        device = page.evaluate(INIT, level)
        checks = device.pop('checks')
        if checks != [[]] * 6 or errors:
            raise RuntimeError((checks, errors))
        if not device['gpu']:
            if args.hardware:
                raise RuntimeError('cannot identify renderer for hardware comparison')
            device['gpu'] = 'SwiftShader (requested)'
        if args.seed is not None:
            device['seed'] = args.seed
        report['device'][level] = device
        print(level, device, 'placement OK', flush=True)
        for name in args.views:
            key = f'{level}/{name}'
            rows = page.evaluate(SAMPLE, [VIEWS[name], args.warmup, args.frames])
            if errors:
                raise RuntimeError(errors)
            stats = report['results'][key] = summarize(rows)
            print(key, ' '.join(f'{k}={v:.2f}' if isinstance(v, float) else f'{k}={v}'
                                for k, v in stats.items()), flush=True)
        if args.check_fps:
            fps = page.evaluate(CHECK_FPS)
            print('100 ms gaps (normal, half speed):', fps)
            if fps != [10, 10]:
                raise RuntimeError('incorrect FPS')
        if errors:
            raise RuntimeError(errors)
        page.close()
    return report


def compare(before, after):
    for field in ('browser', 'device', 'frames', 'warmup', 'views'):
        if before[field] != after[field]:
            raise ValueError(f'incompatible baseline: {field}')
    if list(before['views']) != list(after['views']):
        raise ValueError('incompatible view order')
    failed = False
    for key, stats in after['results'].items():
        # COLLAB section 5 gives both tiers the same geometry budget; timings are advisory.
        limit = 1.1
        gates = ('calls', 'tris')
        for metric in ('p50', 'p95', 'js', 'calls', 'tris'):
            ratio = stats[metric] / before['results'][key][metric]
            if metric not in gates:
                print('INFO', key, metric, f'{ratio - 1:+.2%}')
                continue
            # Allow floating-point dust at the inclusive +10% boundary.
            over = not (0 <= ratio <= limit or math.isclose(ratio, limit, rel_tol=1e-9))
            print('FAIL' if over else 'PASS', key, metric, f'{ratio - 1:+.2%}')
            failed |= over
    return failed


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--html', type=Path, default=Path(ROOT) / 'dist/index.html')
    parser.add_argument('--frames', type=int, default=300)
    parser.add_argument('--warmup', type=int, default=240)
    parser.add_argument('--width', type=int, default=960)
    parser.add_argument('--height', type=int, default=540)
    parser.add_argument('--views', nargs='+', choices=VIEWS, default=list(VIEWS))
    parser.add_argument('--seed', type=int, help='seed procedural variation in each fresh page')
    parser.add_argument('--hardware', action='store_true', help='launch without the SwiftShader flags')
    parser.add_argument('--check-fps', action='store_true', help='also check HUD timing on T-008+ builds')
    parser.add_argument('--out', type=Path)
    parser.add_argument('--baseline', type=Path)
    args = parser.parse_args()
    if min(args.frames, args.width, args.height) <= 0 or args.warmup < 0:
        parser.error('expected positive dimensions and frames, nonnegative warmup')
    baseline = json.loads(args.baseline.read_text()) if args.baseline else None
    with sync_playwright() as p:
        flags = [flag for flag in ARGS if 'swiftshader' not in flag] if args.hardware else ARGS
        browser = p.chromium.launch(args=flags, executable_path=CHROME if Path(CHROME).exists() else None)
        result = measure(browser, args)
        browser.close()
    if args.out:
        args.out.write_text(json.dumps(result, indent=2) + '\n')
    if baseline is not None:
        raise SystemExit(int(compare(baseline, result)))
