"""Fixed-camera frame gaps. Run after npm run build, on the same machine for both builds.

python3 tests/viewperf.py --out /tmp/before.json
python3 tests/viewperf.py --baseline /tmp/before.json --out /tmp/after.json
Both tiers gate on calls and triangles (at most +10%). JS ms and p50/p95 are advisory
on software and hardware renderers; hardware frame times need owner review before release.
Use --html for a saved build. For a short smoke run use --frames 20 --warmup 10.
--tidewell runs the original tour plus all five shots at three times with Lagoon
down and up, then approaches the middle of the fade from both directions.
Add --check-tw1 to check cumulative geometry against the pre-activation survey.
Use --check-d009 for the LC10 tour and the affected street views' +4 call limit.
Use --halcyon-before with a pre-T-037 HTML for the D-007 comparison.
"""
import argparse
import json
import math
from pathlib import Path
from statistics import median

from common import ARGS, CHROME, ROOT, sync_playwright, wait_world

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

# TW1. Keep these independent of the build under test, including for a parent
# HTML without Tidewell. The last field pins focus even over open water.
TW_CAMERAS = {
    'east': [-320, 3, 430, -440, 4, 410],
    'auction': [-474, 2, 395, -474, 4, 370],
    'lagoon': [-666, 3, 397, -550, 6, 390],
    'south': [-445, 3, 548, -356, 20, 387],
    'tower': [-356, 19.6, 396, -550, 3, 400],
}
TW_TOUR = {}
for state in ('closed', 'open'):
    for sky, hour, weather in [('noon', 12, 'clear'), ('sunset', 19, 'clear'), ('rain', 21, 'rain')]:
        for place, shot in TW_CAMERAS.items():
            name = f'tw-{place}' if (sky, state) == ('noon', 'closed') else f'tw-{place}-{sky}-{state}'
            TW_TOUR[name] = [hour, weather, [shot[0], 0, shot[2]], shot, None, state]
for direction in ('in', 'out'):
    TW_TOUR[f'tw-fade-{direction}'] = [12, 'clear', [-445, 0, 717], [-445, 3, 717, -356, 20, 387],
                                       None, 'closed', direction]
# Keep the original tour and its saved reports compatible unless explicitly requested.
STANDARD = list(VIEWS)
HALCYON_WATER = ('halcyon-north', 'halcyon-south')
for name, z in zip(HALCYON_WATER, (-20, 115)):
    VIEWS[name] = [22, 'clear', [-390, 0, z], [-390, 2, z, -390, 5, 53]]
HALCYON_NEAR = {'bridge', 'key-east', 'crown', 'west-wall', *HALCYON_WATER}

# LC10 measured these after the standard tour and the five closed Lagoon noon shots.
D009_FRONTAGES = {
    'sunburst': [8, 'clear', [-22.501756547950208, 0, -87.05],
                 [-22.501756547950208, 2.5, -87.05, -22.501756547950208, 1, -95.05]],
    'spinwash': [8, 'clear', [20.942326777428388, 0, -72.14999999999999],
                 [20.942326777428388, 2.5, -72.14999999999999, 20.942326777428388, 1, -80.14999999999999]],
    'mirabel': [8, 'clear', [-519, 0, 61.239999999999995],
                [-519, 2.5, 61.239999999999995, -519, 1, 69.24]],
}
# Low / High before living city, from docs/collab/handoffs/LC10-life-accept.md.
D009_BASELINE_CALLS = {'rain': (83, 87), 'tw-auction': (106, 114),
                       'tw-south': (117, 125), 'sunburst': (67, 99)}


def check_d009(report):
    failed = False
    for name, baseline in D009_BASELINE_CALLS.items():
        for level, base in zip(('low', 'high'), baseline):
            key = f'{level}/{name}'
            delta = report['results'][key]['calls'] - base
            limit = min(4, math.floor(base * .10))
            print('FAIL' if delta > limit else 'PASS', key, 'D-009 calls', f'{delta:+g} (max +{limit})')
            failed |= delta > limit
    return failed


# bd563d7, SwiftShader 960x540, seed 19, 4 warmup + 6 measured frames.
# Low calls, triangles, High calls, triangles. Medians include live traffic.
TW1_BASELINE = {
    'tw-east': (99, 619582, 107, 668545),
    'tw-auction': (102, 973013, 110, 1021760),
    'tw-lagoon': (109, 994657, 119, 1043334),
    'tw-south': (111.5, 986375, 120, 1034384),
    'tw-tower': (98, 619998, 106, 668961),
    'tw-east-sunset-closed': (100, 621348, 114, 675369),
    'tw-auction-sunset-closed': (105, 973685, 115, 1027358),
    'tw-lagoon-sunset-closed': (110, 997177, 122.5, 1051510),
    'tw-south-sunset-closed': (114, 989792, 125, 1042553),
    'tw-tower-sunset-closed': (101, 623450, 117, 685033),
    'tw-east-rain-closed': (104.5, 627138, 109.5, 642791),
    'tw-auction-rain-closed': (106, 975293, 111, 986786),
    'tw-lagoon-rain-closed': (113, 999290, 120, 1012289),
    'tw-south-rain-closed': (116, 991076, 120, 1001643),
    'tw-tower-rain-closed': (102, 624694, 106, 636431),
    'tw-east-noon-open': (100, 624758, 112, 676357),
    'tw-auction-noon-open': (103, 971430, 115, 1029687),
    'tw-lagoon-noon-open': (109, 995066, 120, 1046395),
    'tw-south-noon-open': (112, 986756, 120, 1035057),
    'tw-tower-noon-open': (98, 621910, 106, 671465),
    'tw-east-sunset-open': (100, 627862, 114, 686405),
    'tw-auction-sunset-open': (103, 971502, 118, 1034813),
    'tw-lagoon-sunset-open': (110, 997278, 126, 1053943),
    'tw-south-sunset-open': (113, 988256, 123, 1040817),
    'tw-tower-sunset-open': (99, 624378, 116, 685733),
    'tw-east-rain-open': (103, 630586, 108, 642195),
    'tw-auction-rain-open': (107, 974322, 111, 985791),
    'tw-lagoon-rain-open': (113, 999146, 119, 1012713),
    'tw-south-rain-open': (116, 990116, 120, 1000767),
    'tw-tower-rain-open': (102, 626886, 106, 639407),
    'tw-fade-in': (76, 329869, 85, 377846),
    'tw-fade-out': (77, 329869, 84, 377966),
}


def check_tw1(report):
    failed = False
    for name, row in TW1_BASELINE.items():
        for level, offset in [('low', 0), ('high', 2)]:
            key = f'{level}/{name}'
            for i, (metric, target) in enumerate([('calls', 6), ('tris', 48000)]):
                base = row[offset + i]
                delta = report['results'][key][metric] - base
                limit = min(target, math.floor(base * .10))
                print('FAIL' if delta > limit else 'PASS', key, metric, f'{delta:+g} (max +{limit})')
                failed |= delta > limit
    return failed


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
    const [hour, weather, pos, shot, lift, lagoon, fade] = view;
    const g = __neon, d = g.debug, frame = () => new Promise(requestAnimationFrame);
    const focus = g.focus, br = g.lantern?.debug;
    if (lagoon) {
        if (fade) {
            const far = d.view().far;
            pos[2] = shot[2] = 492 + 225 * far;
            d.shot([shot[0], shot[1], 492 + (fade === 'in' ? 280 : 200) * far, ...shot.slice(3)]);
            await frame();
            await frame();
        }
        const fixed = g.player.pos.clone().set(...pos);
        g.focus = () => fixed;
        const span = () => br.state().find(b => b.id === 'lagoon');
        br.ask('lagoon', lagoon === 'open' ? 3600 : 0);
        // Clear any warning queue before the sample. A frozen car can hold the lift down.
        for (let i = 0; span().state !== lagoon && i < 900; i++) {
            g.traffic.update(1 / 30, i / 30);
            br.tick(1 / 30);
        }
        if (span().state !== lagoon) throw Error('Lagoon did not settle: ' + JSON.stringify(span()));
    }
    g.env.speed = 0;
    d.time(hour);
    g.env.setWeather(weather);
    const rain = weather === 'rain';
    Object.assign(g.env.w, rain ? {cloud:.95, rain:.6, fog:.12} : {cloud:.12, rain:0, fog:0});
    g.env.wet = rain ? 1 : 0;
    g.player.pos.set(...pos);
    d.shot(shot);
    if (lift) {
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
    if (lagoon) {
        g.focus = focus;
        if (br.state().find(b => b.id === 'lagoon').state !== lagoon)
            throw Error('Lagoon moved during sample');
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
        if args.halcyon_before or any(name in TW_TOUR or name in HALCYON_WATER for name in args.views):
            wait_world(page)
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
        if args.halcyon_before:
            print(level, 'world memory', page.evaluate('__neon.debug.mem().total'),
                  'title', page.evaluate("__neon.debug.bootTimes().find(e => e.name === 'titleReady')"), flush=True)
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


def compare(before, after, halcyon=False):
    for field in ('browser', 'device', 'frames', 'warmup', 'views'):
        if before[field] != after[field]:
            raise ValueError(f'incompatible baseline: {field}')
    if list(before['views']) != list(after['views']):
        raise ValueError('incompatible view order')
    failed = False
    for key, stats in after['results'].items():
        for metric in ('calls', 'tris'):
            base = before['results'][key][metric]
            delta = stats[metric] - base
            limit = base * .10
            if halcyon and key.split('/')[1] in HALCYON_NEAR:
                limit = min(limit, 4 if metric == 'calls' else 15000)
            over = delta > limit + 1e-9
            print('FAIL' if over else 'PASS', key, metric, f'{base:g} → {stats[metric]:g}',
                  f'({delta:+g}, max +{limit:g})')
            failed |= over
        for metric in ('p50', 'p95', 'js'):
            base = before['results'][key][metric]
            print('INFO', key, metric, f'{base:.2f} → {stats[metric]:.2f} ms')
    return failed


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--html', type=Path, default=Path(ROOT) / 'dist/index.html')
    parser.add_argument('--frames', type=int)
    parser.add_argument('--warmup', type=int)
    parser.add_argument('--width', type=int, default=960)
    parser.add_argument('--height', type=int, default=540)
    tour = parser.add_mutually_exclusive_group()
    tour.add_argument('--views', nargs='+', choices=[*VIEWS, *TW_TOUR], default=STANDARD)
    tour.add_argument('--tidewell', action='store_true', help='include the full TW1 matrix and fade passes')
    tour.add_argument('--check-d009', action='store_true', help='use LC10 views and cumulative street call limits')
    tour.add_argument('--halcyon-before', type=Path, help='sample pre-T-037 HTML and current build against D-007')
    parser.add_argument('--check-tw1', action='store_true', help='use TW1 settings and cumulative geometry limits')
    parser.add_argument('--seed', type=int, help='seed procedural variation in each fresh page')
    parser.add_argument('--hardware', action='store_true', help='launch without the SwiftShader flags')
    parser.add_argument('--check-fps', action='store_true', help='also check HUD timing on T-008+ builds')
    parser.add_argument('--out', type=Path)
    parser.add_argument('--baseline', type=Path)
    args = parser.parse_args()
    if args.halcyon_before:
        if args.baseline:
            parser.error('--halcyon-before measures its own baseline')
        args.views = STANDARD + list(HALCYON_WATER)
        args.seed = 19 if args.seed is None else args.seed
        args.warmup = 4 if args.warmup is None else args.warmup
        args.frames = 6 if args.frames is None else args.frames
    if args.check_tw1:
        if not args.tidewell or args.hardware or (args.width, args.height) != (960, 540) or (
                args.seed not in (None, 19) or args.frames not in (None, 6) or args.warmup not in (None, 4)):
            parser.error('--check-tw1 requires --tidewell, SwiftShader, 960x540, seed 19, 4 warmup and 6 frames')
        args.seed, args.warmup, args.frames = 19, 4, 6
    if args.check_d009:
        if args.hardware or (args.width, args.height) != (960, 540) or (
                args.seed not in (None, 19) or args.frames not in (None, 6) or args.warmup not in (None, 4)):
            parser.error('--check-d009 requires SwiftShader, 960x540, seed 19, 4 warmup and 6 frames')
        args.seed, args.warmup, args.frames = 19, 4, 6
        VIEWS.update(TW_TOUR)
        VIEWS.update(D009_FRONTAGES)
        args.views = STANDARD + [f'tw-{place}' for place in TW_CAMERAS] + list(D009_FRONTAGES)
    if args.frames is None:
        args.frames = 300
    if args.warmup is None:
        args.warmup = 240
    if args.tidewell or any(name in TW_TOUR for name in args.views):
        VIEWS.update(TW_TOUR)
    if args.tidewell:
        args.views = STANDARD + list(TW_TOUR)
    if min(args.frames, args.width, args.height) <= 0 or args.warmup < 0:
        parser.error('expected positive dimensions and frames, nonnegative warmup')
    baseline = json.loads(args.baseline.read_text()) if args.baseline else None
    with sync_playwright() as p:
        flags = [flag for flag in ARGS if 'swiftshader' not in flag] if args.hardware else ARGS
        browser = p.chromium.launch(args=flags, executable_path=CHROME if Path(CHROME).exists() else None)
        if args.halcyon_before:
            print('Pre-T-037 baseline', flush=True)
            reference = argparse.Namespace(**vars(args))
            reference.html = args.halcyon_before
            baseline = measure(browser, reference)
            print('Current build', flush=True)
        result = measure(browser, args)
        browser.close()
    if args.out:
        args.out.write_text(json.dumps(result, indent=2) + '\n')
    failed = compare(baseline, result, bool(args.halcyon_before)) if baseline is not None else False
    if args.check_tw1:
        failed |= check_tw1(result)
    if args.check_d009:
        failed |= check_d009(result)
    raise SystemExit(int(failed))
