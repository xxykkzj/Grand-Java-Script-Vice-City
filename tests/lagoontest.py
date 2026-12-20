"""Lagoon integration checks; build first. Optional --viewperf uses viewperf's fixed-camera runner."""
import argparse
import json
from pathlib import Path

from common import boot, sync_playwright, ROOT, ARGS, CHROME


SHOT = [-818, 7, 338, -818, -0.6, 368]
VIEWS = {
    'lagoon-day': [12, 'clear', [-841.6, 1.2, 366], SHOT],
    'lagoon-night': [22, 'clear', [-841.6, 1.2, 366], SHOT],
}

# Advance the real boat simulation and the production park hook together, one fixed step at a time.
PADDLE = """([seconds, throttle]) => {
    const g = __neon;
    for (let i = 0; i < Math.round(seconds * 30); i++) {
        g.boats.debug.sim(1 / 30, throttle, 0);
        g.parkWorld.update(g.camera, 1 / 30);
    }
    return {glow: g.parkWorld.lagoonGlow.state(), boat: g.boats.debug.state(),
            badges: [...g.save.park.badges], toast: document.getElementById('toast').textContent};
}"""

# Same scene, camera, and instant: detaching the effect is the control. Do not compare unrelated frames.
DRAW_DELTA = """() => {
    const g = __neon, r = g.renderer, root = g.parkWorld.lagoonGlow.group, parent = root.parent;
    const target = r.getRenderTarget(), auto = r.info.autoReset, shadows = r.shadowMap.autoUpdate;
    const draw = () => { r.info.reset(); r.render(g.scene, g.camera);
        return {calls: r.info.render.calls, tris: r.info.render.triangles}; };
    try {
        r.setRenderTarget(null); r.info.autoReset = false; r.shadowMap.autoUpdate = false;
        draw(); const withEffect = draw();
        parent.remove(root); const without = draw();
        return {withEffect, without, calls: withEffect.calls - without.calls,
                tris: withEffect.tris - without.tris};
    } finally { parent.add(root); r.setRenderTarget(target); r.info.autoReset = auto; r.shadowMap.autoUpdate = shadows; }
}"""

BRIGHTNESS = """() => {
    const g = __neon, r = g.renderer, surface = g.parkWorld.lagoonGlow.surface;
    const gl = r.getContext(), target = r.getRenderTarget(), count = surface.count;
    const shadows = r.shadowMap.autoUpdate;
    const pixels = () => {
        r.render(g.scene, g.camera);
        const data = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
        gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, data);
        return data;
    };
    try {
        r.setRenderTarget(null); r.shadowMap.autoUpdate = false;
        surface.count = 1; const quiet = pixels();
        surface.count = count; const disturbed = pixels();
        let gain = 0, brighter = 0;
        for (let i = 0; i < quiet.length; i += 4) {
            const d = disturbed[i] + disturbed[i + 1] + disturbed[i + 2] - quiet[i] - quiet[i + 1] - quiet[i + 2];
            gain += d; if (d > 0) brighter++;
        }
        return {gain, brighter};
    } finally { surface.count = count; r.setRenderTarget(target); r.shadowMap.autoUpdate = shadows; }
}"""


def checks():
    results = []

    def ok(name, condition, detail=None):
        results.append(bool(condition))
        print(('PASS ' if condition else 'FAIL ') + name,
              '' if detail is None else json.dumps(detail, ensure_ascii=False)[:600], flush=True)

    with sync_playwright() as p:
        for tier in ('low', 'high'):
            browser = None
            try:
                browser, page, errors = boot(p)
                page.on('console', lambda msg: errors.append(msg.text)
                        if msg.type == 'error' and any(s in msg.text for s in
                        ('Shader Error', 'VALIDATE_STATUS', 'GL_INVALID_OPERATION')) else None)
                js = page.evaluate
                label = lambda name: f'{tier}: {name}'
                js("""([tier, shot]) => {
                    const g = __neon; g.debug.gfx(tier); g.adaptive.enabled = false;
                    g.env.speed = 0; g.debug.time(22); g.debug.foot(-841.6, 1.2, 366);
                    g.debug.shot(shot); g.camera.position.set(...shot.slice(0, 3));
                    g.camera.lookAt(...shot.slice(3));
                }""", [tier, SHOT])
                page.wait_for_function('__neon.parkWorld.lagoonGlow?.state().visible', timeout=180000)
                js('__neon.paused = true')
                state = lambda: js('__neon.parkWorld.lagoonGlow.state()')
                current_version = js('JSON.parse(__neon.saves.exportFile()).save.v')

                def hour(h):
                    return js("""h => { const g = __neon; g.debug.time(h); g.env.update(0);
                        g.parkWorld.update(g.camera, 0); return g.parkWorld.lagoonGlow.state(); }""", h)

                ok(label('night effect reached through the frame loop'), state()['visible'])
                ok(label('200 reed motes in one Points draw'), js("""(() => {
                    const q = __neon.parkWorld.lagoonGlow;
                    return q.state().motes === 200 && q.life.isPoints && q.group.children.length === 2;
                })()"""))
                day = hour(12)
                ok(label('day hides and clears the layer'), not day['visible'] and day['live'] == 0)
                delta = js(DRAW_DELTA)
                ok(label('day adds zero draw calls and triangles'), delta['calls'] == 0 and delta['tris'] == 0, delta)
                rented = js("""(() => { const g = __neon;
                    const site = g.boats.rentals.find(b => b.type === 'kayak').site;
                    g.boats.debug.rent(site); return g.vehicle?.spec.kind === 'kayak'; })()""")
                ok(label('rent a real park kayak'), rented)
                if not rented:
                    raise RuntimeError('kayak rental did not board')
                js('__neon.boats.debug.put(-830, 368, Math.PI / 2)')
                before = state()['samples']
                day_run = js(PADDLE, [3, 1])
                ok(label('day paddling emits no glow or discovery'), day_run['glow']['samples'] == before
                   and day_run['glow']['badge'] not in day_run['badges'], day_run['glow'])
                js('__neon.boats.debug.put(-830, 368, Math.PI / 2)')
                night = hour(22)
                run = js(PADDLE, [3, 1])
                glow = run['glow']
                ok(label('kayak travels through lagoon'), run['boat']['b']['x'] > -828, run['boat']['b'])
                ok(label('real wakes brighten the lagoon'), glow['samples']['wake'] > night['samples']['wake']
                   and glow['energy']['wake'] > night['energy']['wake'], glow['energy'])
                ok(label('paddle strokes add luminous ripples'), glow['samples']['paddle'] > night['samples']['paddle']
                   and glow['energy']['paddle'] > 0, glow['energy'])
                brightness = js(BRIGHTNESS)
                ok(label('wake pulses brighten rendered pixels'), brightness['gain'] > 0
                   and brightness['brighter'] > 0, brightness)
                ok(label('first night paddle earns Sunny line and badge'), glow['badge'] in run['badges']
                   and glow['samples']['discoveries'] == 1 and 'TINY WATER LIGHTS' in run['toast'], run['toast'])
                again = js(PADDLE, [0.5, 1])
                ok(label('discovery is awarded once'), again['glow']['samples']['discoveries'] == 1
                   and again['badges'].count(glow['badge']) == 1)
                saved = js("""(() => { const s = __neon.saves;
                    // Capture the discovery write before exporting can trigger another save.
                    const disk = JSON.parse(localStorage.getItem('neon-coast-save-2'));
                    const code = s.exportCode(), parsed = s.parseImport(code);
                    return {badges: parsed.slot.profile.park.badges, disk: disk.park.badges, version: disk.v}; })()""")
                ok(label('current schema preserves discovery on disk and import'), saved['version'] == current_version
                   and glow['badge'] in saved['badges'] and glow['badge'] in saved['disk'], saved)
                js("__neon.save.park = __neon.saves.parseImport(__neon.saves.exportCode()).slot.profile.park")
                restored = js(PADDLE, [0.5, 1])['glow']
                ok(label('restored profile prevents another discovery'), restored['samples']['discoveries'] == 1)
                delta = js(DRAW_DELTA)
                ok(label('night effect is two draws, at most 130 triangles'), delta['calls'] == 2
                   and 0 < delta['tris'] <= 130, delta)
                ok(label('no dependency on debug global'), js("""(() => {
                    const g = __neon; delete window.__neon;
                    try { g.parkWorld.update(g.camera, 1 / 30); return g.parkWorld.lagoonGlow.state().visible; }
                    finally { window.__neon = g; }
                })()"""))
                js('__neon.boats.debug.put(-775, 368, Math.PI / 2)')
                outside_before = state()['samples']
                outside = js(PADDLE, [5, 0.6])['glow']
                ok(label('sea beyond lagoon receives no wake or paddle glow'), all(
                    outside['samples'][k] == outside_before[k] for k in ('wake', 'paddle')))
                ok(label('recent disturbance fades completely after four seconds'),
                   outside['energy']['wake'] == 0 and outside['energy']['paddle'] == 0, outside['energy'])
                ok(label('fish jump and leave ripples'), outside['samples']['fish'] > 0, outside['samples'])

                swim = js("""() => {
                    const g = __neon; g.boats.drop(); g.swim.drop(-818, 370);
                    g.cam.yaw = Math.PI / 2; g.cam.pitch = 0.2;
                    const ctl = {move: 1, strafe: 0, sprint: false, down: false, up: false};
                    for (let i = 0; i < 120; i++) {
                        g.swim.update(1 / 30, ctl, g.cam); g.parkWorld.update(g.camera, 1 / 30);
                    }
                    return {swim: g.swim.state(), glow: g.parkWorld.lagoonGlow.state()};
                }""")
                ok(label('moving surface swimmer excites the water'), swim['glow']['samples']['swim'] > 0
                   and swim['glow']['energy']['swim'] > 0, swim)
                ok(label('all disturbance centres stay in the lagoon'), all(
                    (q['x'] + 818) ** 2 + (q['z'] - 368) ** 2 < 24 ** 2 for q in swim['glow']['points']))
                ok(label('evening boundary is hidden'), not hour(20.99)['visible'])
                ok(label('late night remains visible'), hour(4.25)['visible'])
                ok(label('dawn boundary clears the effect'), not hour(4.5)['visible'] and state()['live'] == 0)
                hour(22)
                far = js("""(() => { const g = __neon; g.camera.position.set(0, 7, 0);
                    g.parkWorld.update(g.camera, 1 / 30); return g.parkWorld.lagoonGlow.state(); })()""")
                ok(label('far camera culls and clears lagoon'), not far['visible'] and far['live'] == 0)
                ok(label('no page or shader errors'), not errors, errors)
            except Exception as exc:
                ok(f'{tier}: test execution', False, str(exc))
            finally:
                if browser:
                    browser.close()
    print('SUMMARY', sum(results), '/', len(results), flush=True)
    return int(not all(results))


def performance(args):
    # Reuse viewperf unchanged, with the same two lagoon views available for both saved builds.
    import viewperf
    viewperf.VIEWS.update(VIEWS)
    args.views = list(VIEWS)
    args.check_fps = False
    args.hardware = False
    with sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS, executable_path=CHROME if Path(CHROME).exists() else None)
        try:
            report = viewperf.measure(browser, args)
        finally:
            browser.close()
    if args.out:
        args.out.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    failed = False
    if args.baseline:
        before = json.loads(args.baseline.read_text(encoding='utf-8'))
        for key in ('browser', 'device', 'frames', 'warmup', 'views'):
            if before[key] != report[key]:
                raise ValueError(f'incompatible baseline: {key}')
        for view, row in report['results'].items():
            for metric in ('calls', 'tris'):
                base = before['results'][view][metric]
                limit = 1 if view.endswith('-day') else 1.1
                passed = row[metric] <= base * limit + 1e-9
                print('PASS' if passed else 'FAIL', view, metric, base, '->', row[metric], flush=True)
                failed |= not passed
            print('INFO', view, 'JS/frame timings advisory; see JSON report', flush=True)
    return int(failed)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--viewperf', action='store_true')
    parser.add_argument('--html', type=Path, default=Path(ROOT) / 'dist/index.html')
    parser.add_argument('--out', type=Path)
    parser.add_argument('--baseline', type=Path)
    parser.add_argument('--frames', type=int, default=300)
    parser.add_argument('--warmup', type=int, default=240)
    parser.add_argument('--width', type=int, default=960)
    parser.add_argument('--height', type=int, default=540)
    parser.add_argument('--seed', type=int, default=7007)
    arguments = parser.parse_args()
    if min(arguments.frames, arguments.width, arguments.height) <= 0 or arguments.warmup < 0:
        parser.error('expected positive dimensions and frames, nonnegative warmup')
    raise SystemExit(performance(arguments) if arguments.viewperf else checks())
