"""Record visible car changes in live play and fixed views, Low and High.

Run against a prepared debug build: python tests/carflicker.py --seconds 60
--report keeps diagnostic counts but does not fail for flicker; harness errors still fail.
--out saves summaries/events; --frames also saves every 400 m per-frame sample.
Durations and the rolling 10 s swap limit use wall time; gameSeconds and frame gaps
are reported too, since software rendering advances the clamped simulation slowly.
"""
import argparse
import json
import math
from pathlib import Path

from common import ARGS, CHROME, ROOT, sync_playwright


VIEWS = {
    'old-town': ([-10, 0, 67], [-10, 2.5, 67, -14, 1, 51], math.pi / 2),
    'causeway': ([-390, 9.5, 58], [-390, 14, 58, -440, 6, 57], -math.pi / 2),
    'solano-key': ([-485, 0, 57], [-485, 2.5, 57, -390, 9.5, 53], math.pi / 2),
}

PREPARE = """async ({pos, shot, yaw, mode, level}) => {
    const g = __neon, d = g.debug;
    if (g.quality.level !== level) throw Error('wrong startup quality');
    g.adaptive.enabled = false; g.adaptive.set(1);
    document.getElementById('go').click();
    for (let i = 0; i < 12; i++) { await new Promise(requestAnimationFrame); d.skip(); }
    g.env.speed = 0; d.time(18.5); g.env.setWeather('clear');
    Object.assign(g.env.w, {cloud:.12, rain:0, fog:0}); g.env.wet = 0;
    if (g.vehicle || g.inside) throw Error('expected courier outdoors on foot');
    while (g.cam.view.id !== 'third') g.cam.cycleView();
    d.foot(...(mode === 'shot-offset' ? [-10, 0, 67] : pos));
    g.cam.snap(g.player.pos); d.camYaw(yaw);
    d.shot(mode === 'follow' ? null : shot);
    for (let i = 0; i < 30; i++) await new Promise(requestAnimationFrame);
    if (!g.started || g.paused || g.cut.active || document.hidden) throw Error('not in live play');
    if (!d.carRecordStart || !g.vehicles.carVisual) throw Error('recorder/source instrumentation missing');
    return {camera:g.camera.position.toArray(), player:g.player.pos.toArray(), view:g.cam.view.id};
}"""


def measure(browser, args):
    results, checks = {}, []

    def check(label, passed, detail=''):
        checks.append(bool(passed))
        print(('PASS ' if passed else 'FAIL ') + label + (' ' + detail if detail else ''), flush=True)

    for level in args.tiers:
        for name in args.views:
            for mode in args.modes:
                key = f'{level}/{name}/{mode}'
                # Fresh pages prevent previous view/quality/pool/save state contaminating the next run.
                page = browser.new_page(viewport={'width': 960, 'height': 540})
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.add_init_script(f"localStorage.clear(); localStorage.setItem('neon-coast-gfx', '{level}')")
                page.add_init_script("""(() => {
                    let state = %d;
                    Math.random = () => ((state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296);
                })()""" % args.seed)
                try:
                    page.goto(args.html.resolve().as_uri() + '?debug&perf')
                    page.wait_for_function("window.__neon?.debug && !document.getElementById('go').disabled && document.getElementById('go').offsetParent !== null", timeout=180000)
                    pos, shot, yaw = VIEWS[name]
                    setup = page.evaluate(PREPARE, dict(pos=pos, shot=shot, yaw=yaw, mode=mode, level=level))
                    page.evaluate('seconds => __neon.debug.carRecordStart({seconds})', args.seconds)
                    # Real input and the normal follow-camera system. Repeated approaches exercise the bands.
                    if mode == 'follow':
                        held = None
                        for segment in range(math.ceil(args.seconds / 5)):
                            if held:
                                page.keyboard.up(held)
                            held = 'KeyW' if segment % 2 == 0 else 'KeyS'
                            page.keyboard.down(held)
                            target = min(args.seconds, (segment + 1) * 5)
                            page.wait_for_function('t => { const s = __neon.debug.carRecordStatus(); return !s.running || s.elapsed >= t; }', arg=target, timeout=180000)
                        page.keyboard.up(held)
                    else:
                        page.wait_for_function('!__neon.debug.carRecordStatus().running', timeout=int(args.seconds * 1000 + 180000))
                    report = page.evaluate('__neon.debug.carRecordStop()')
                    if args.frames:
                        report['frames'] = page.evaluate('__neon.debug.carRecordData().frames')
                    report['setup'] = setup
                    report['errors'] = errors
                    results[key] = report
                    print(key, json.dumps({k: report[k] for k in ('counts', 'sourceCounts', 'frameCount', 'elapsed', 'gameSeconds', 'visibleSamples', 'maxFrameGap')}, sort_keys=True), flush=True)
                    check(key + ' valid recording', report['frameCount'] >= 2 and report['elapsed'] >= args.seconds and report['visibleSamples'] > 0 and report['invalidFrames'] == 0)
                    check(key + ' tagged changes', report['counts']['untagged']['transitions'] == 0)
                    flicker_ok = report['typeChanges'] == 0 and not report['rapidSwaps']
                    detail = f"type changes={report['typeChanges']}, repeated swaps in rolling 10 s={len(report['rapidSwaps'])}"
                    if args.report:
                        print('REPORT ' + key + ' ' + detail, flush=True)
                    else:
                        check(key + ' stable cars', flicker_ok, detail)
                    check(key + ' no page errors', errors == [], repr(errors) if errors else '')
                except Exception as error:
                    check(key + ' harness', False, str(error))
                    results[key] = {'error': str(error), 'pageErrors': errors}
                finally:
                    page.close()
    print(f'{sum(checks)} passed, {len(checks) - sum(checks)} failed', flush=True)
    return {'seconds': args.seconds, 'seed': args.seed, 'reportOnly': args.report,
            'results': results, 'passed': sum(checks), 'failed': len(checks) - sum(checks)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--seconds', type=float, default=60)
    parser.add_argument('--report', action='store_true')
    parser.add_argument('--frames', action='store_true')
    parser.add_argument('--out', type=Path)
    parser.add_argument('--html', type=Path, default=Path(ROOT) / 'dist/index.html')
    parser.add_argument('--seed', type=int, default=1312)
    parser.add_argument('--tiers', nargs='+', choices=('low', 'high'), default=['low', 'high'])
    parser.add_argument('--views', nargs='+', choices=VIEWS, default=list(VIEWS))
    parser.add_argument('--modes', nargs='+', choices=('follow', 'shot', 'shot-offset'), default=['follow', 'shot'])
    args = parser.parse_args()
    if not math.isfinite(args.seconds) or args.seconds <= 0:
        parser.error('--seconds must be positive and finite')
    if args.frames and not args.out:
        parser.error('--frames requires --out')
    with sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS, executable_path=CHROME if Path(CHROME).exists() else None)
        try:
            report = measure(browser, args)
        finally:
            browser.close()
    if args.out:
        args.out.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    raise SystemExit(int(report['failed'] > 0))


if __name__ == '__main__':
    main()
