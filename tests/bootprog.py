"""Protect the progressive boot queue and profile cold title startup."""
import argparse
import json
import os
from math import ceil
from pathlib import Path
from statistics import median
from types import SimpleNamespace

from common import ARGS, CHROME, ROOT, run_cases, sync_playwright, wait_world


# Progressive startup and remote Continue
START = """() => {
    const g = __neon, ready = g.worldFullyBuilt;
    const mem = g.debug.mem().total;
    document.getElementById('go').click();
    return {ready, mem, tier: g.quality.level, clock: g.env.tod};
}"""


def launch(p, hardware=False):
    flags = [a for a in ARGS if 'swiftshader' not in a] if hardware else ARGS
    options = dict(headless=True, args=flags)
    if Path(CHROME).exists():
        options['executable_path'] = CHROME
    return p.chromium.launch(**options)


def report(tier, samples):
    # Keep wall time including GC, driver waits and scheduler delays. The
    # functional assertions are portable, the performance target is advisory.
    if not samples:
        return
    budget = 2 if tier == 'high' else 3
    ordered = sorted(samples, key=lambda item: item[1])
    n = len(ordered)
    over = sum(ms > budget for _, ms in ordered)
    print(f'{tier} slices (ms) p50={ordered[ceil(n * .5)-1][1]:.2f} '
          f'p95={ordered[ceil(n * .95)-1][1]:.2f} max={ordered[-1][1]:.2f} '
          f'over {budget} ms={over}/{n}', flush=True)
    print('slowest 20 (run.slice/area/step ms)', ' '.join(
        f'{name}={ms:.2f}' for name, ms in reversed(ordered[-20:])), flush=True)


def run(p, html, tier, timing, paused=False, hardware=False):
    browser = launch(p, hardware)
    try:
        page = browser.new_page(viewport=dict(width=960, height=540), locale='en-US')
        page.set_default_timeout(600000)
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
        if not eager and not paused:
            skip_opening(page)
            if not timing:
                check_warp(page)
        if not eager and paused:
            wait_world(page)
        if not eager:
            page.wait_for_function('__neon.worldFullyBuilt || __neon.worldBuildError')
            assert page.evaluate('__neon.worldFullyBuilt'), page.evaluate('__neon.worldBuildError')
            if timing and not paused:
                assert page.evaluate('t => !__neon.paused && __neon.env.tod !== t', initial['clock'])
        stats = page.evaluate('__neon.worldBuild') or {}
        times = page.evaluate('__neon.debug.bootTimes()')
        def end(name):
            entry = next(t for t in times if t['name'] == name)
            return round(entry['startMs'] + entry['ms'])
        go = end('titleReady')
        full = go if eager else end('worldFullyBuilt')
        assert eager or full > go
        assert not errors, errors
        mem = initial['mem']
        return [go, full, full - go, mem['geometryBytes'], mem['textureBytes']], stats
    finally:
        browser.close()


def skip_opening(page):
    page.evaluate("""async () => {
        const g = __neon;
        for (let i = 0; i < 5; i++) {
            await new Promise(requestAnimationFrame);
            g.debug.skip();
        }
    }""")
    page.wait_for_function('!__neon.cut.active')


def check_warp(page):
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
                y > 0.5 && Math.abs(p.y - y) < 0.01];
    }""")
    assert arrival == [None, True, True, True, True, True], arrival
    wait_world(page)
    print('warp and deck OK', flush=True)


def check_resume(p, html, hardware=False):
    browser = launch(p, hardware)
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
                             hardware=args.hardware, check_fps=False)
    init = viewperf.INIT
    marker = '    const gl ='
    assert init.count(marker) == 1
    browser = launch(p, args.hardware)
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


def progressive_case(argv):
    parser = argparse.ArgumentParser()
    parser.add_argument('--html', type=Path, default=Path(ROOT) / 'dist/index.html')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--viewperf', action='store_true', help='wait for all areas in the short viewperf run')
    parser.add_argument('--baseline', type=Path)
    parser.add_argument('--out', type=Path)
    mode.add_argument('--times', action='store_true')
    mode.add_argument('--resume', action='store_true', help='exercise both choices from a remote save')
    parser.add_argument('--paused', action='store_true', help='pause simulation after Go during timing runs')
    parser.add_argument('--hardware', action='store_true', help='launch without the software graphics flags')
    args = parser.parse_args(argv)
    with sync_playwright() as p:
        if args.viewperf:
            check_views(p, args)
        elif args.resume:
            check_resume(p, args.html, args.hardware)
        else:
            results = {}
            for tier in ('low', 'high'):
                rows, samples = [], []
                results[tier] = []
                for i in range(1, 6 if args.times else 2):
                    row, stats = run(p, args.html, tier, args.times, args.times and args.paused, args.hardware)
                    print(tier, i, 'Go ms, full ms, fill ms, title geometry B, texture B', *row, flush=True)
                    rows.append(row)
                    results[tier].append(dict(times=row, stats=stats))
                    for j, (area, phase, ms, _) in enumerate(stats.get('trace', []), 1):
                        samples.append((f'{i}.{j}/{area}/{phase}', ms))
                if args.times:
                    print(tier, 'median', *map(median, zip(*rows)), flush=True)
                report(tier, samples)
            if args.out:
                args.out.write_text(json.dumps(results) + '\n', encoding='utf-8')


# Cold title timing profile
TIMING_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
GPU_ARGS = ["--ignore-gpu-blocklist", "--enable-gpu"]

PROBE = """() => {
    const g = window.__neon;
    const gl = g.renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
        tier: g.quality.level,
        gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null,
        parallelCompile: !!(g.renderer.compileAsync && g.renderer.extensions.has('KHR_parallel_shader_compile')),
        times: g.debug.bootTimes(),
    };
}"""


def run_once(playwright, chrome_path, html_path, tier, width, height, seed):
    kw = {"headless": False, "args": GPU_ARGS}
    if chrome_path and Path(chrome_path).exists():
        kw["executable_path"] = str(chrome_path)
    browser = playwright.chromium.launch(**kw)
    errors = []
    try:
        page = browser.new_page(viewport={"width": width, "height": height})
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.add_init_script(f"localStorage.setItem('neon-coast-gfx', '{tier}')")
        if seed is not None:
            page.add_init_script(
                """(() => {
                    let s = %d;
                    Math.random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
                })()"""
                % seed
            )
        page.goto(html_path.resolve().as_uri() + "?debug&perf")
        page.wait_for_function(
            "window.__neon?.debug && document.getElementById('go')?.offsetParent !== null",
            timeout=180000,
        )
        data = page.evaluate(PROBE)
        if data["tier"] != tier:
            raise RuntimeError(f"expected tier {tier}, got {data['tier']}")
        if errors:
            raise RuntimeError(f"page errors: {errors}")
        return data
    finally:
        browser.close()


def summarize_runs(runs):
    order = []
    seen = set()
    by_name = {}
    nav_to_title = []
    boot_to_title = []
    nav_to_entry = []
    for r in runs:
        tr = next((e for e in r["times"] if e["name"] == "titleReady"), None)
        if tr:
            nav_to_entry.append(tr["startMs"])
            boot_to_title.append(tr["ms"])
            nav_to_title.append(tr["startMs"] + tr["ms"])
        for e in r["times"]:
            name = e["name"]
            if name not in seen:
                seen.add(name)
                order.append(name)
            by_name.setdefault(name, []).append(e["ms"])

    def stat(vals):
        return {
            "median": round(median(vals), 2),
            "min": round(min(vals), 2),
            "max": round(max(vals), 2),
            "values": [round(v, 2) for v in vals],
        }

    phases = {}
    if nav_to_entry:
        phases["navToBootEntry"] = stat(nav_to_entry)
    if boot_to_title:
        phases["bootToTitle"] = stat(boot_to_title)
    if nav_to_title:
        phases["navToTitle"] = stat(nav_to_title)
    for name in order:
        phases[name] = stat(by_name[name])
    return {
        "gpu": runs[0]["gpu"],
        "parallelCompile": runs[0]["parallelCompile"],
        "runs": len(runs),
        "phases": phases,
    }


def fmt_stat(s):
    if not s:
        return "—"
    return f"{s['median']:.1f} ({s['min']:.1f}–{s['max']:.1f})"


def print_table(report, baseline=None, top_only=False):
    key_phases = [
        "navToBootEntry",
        "bootToTitle",
        "navToTitle",
        "progress6",
        "progress20",
        "buildGround",
        "progress38",
        "buildCity",
        "progress50",
        "buildKey",
        "buildAds",
        "progress56",
        "buildPark",
        "buildPark/ground",
        "buildPalisade",
        "buildPalisade/ground",
        "buildLantern",
        "progress62",
        "createVehicles",
        "progress76",
        "createHud",
        "gpu.lighting",
        "progress84",
        "progress92",
        "gpu.tagScene",
        "progress96",
        "compileAsync",
        "compile",
        "gpu.draw",
        "progress100",
    ]
    for tier, info in report["tiers"].items():
        print(f"\n=== {tier.upper()} ({info['runs']} cold runs, GPU: {info['gpu']}, parallelCompile: {info['parallelCompile']}) ===")
        phases = info["phases"]
        base_phases = baseline["tiers"][tier]["phases"] if baseline and tier in baseline["tiers"] else None
        names = key_phases if top_only else list(
            dict.fromkeys(key_phases + list(phases.keys()) + (list(base_phases.keys()) if base_phases else []))
        )
        if base_phases:
            print(f"{'Phase':<28} {'Before med (range) ms':>24} {'After med (range) ms':>24} {'Delta ms':>11}")
            print("-" * 92)
            for name in names:
                if name not in phases and name not in base_phases:
                    continue
                b = base_phases.get(name)
                a = phases.get(name)
                delta = f"{a['median'] - b['median']:+.1f}" if (a and b) else "—"
                print(f"{name:<28} {fmt_stat(b):>24} {fmt_stat(a):>24} {delta:>11}")
        else:
            print(f"{'Phase':<28} {'Median (min–max) ms':>24}")
            print("-" * 54)
            for name in names:
                if name not in phases:
                    continue
                print(f"{name:<28} {fmt_stat(phases[name]):>24}")


def timings_case(argv):
    parser = argparse.ArgumentParser()
    parser.add_argument("--html", type=Path, default=TIMING_ROOT / "dist" / "index.html")
    parser.add_argument("--runs", type=int, default=5)
    parser.add_argument("--tiers", nargs="+", choices=("low", "high"), default=["low", "high"])
    parser.add_argument("--width", type=int, default=960)
    parser.add_argument("--height", type=int, default=540)
    parser.add_argument("--seed", type=int, default=None)
    parser.add_argument("--chrome", type=str, default=os.environ.get("CHROME", DEFAULT_CHROME))
    parser.add_argument("--out", type=Path)
    parser.add_argument("--baseline", type=Path)
    parser.add_argument("--all", action="store_true", help="Print every recorded phase, not just key phases")
    args = parser.parse_args(argv)

    baseline = json.loads(args.baseline.read_text(encoding="utf-8")) if args.baseline else None
    report = {
        "html": str(args.html),
        "chrome": args.chrome,
        "viewport": [args.width, args.height],
        "runs": args.runs,
        "tiers": {},
    }
    with sync_playwright() as p:
        for tier in args.tiers:
            runs = []
            for i in range(args.runs):
                res = run_once(p, args.chrome, args.html, tier, args.width, args.height, args.seed)
                tr = next(e for e in res["times"] if e["name"] == "titleReady")
                print(
                    f"[{tier} run {i + 1}/{args.runs}] navToTitle={tr['startMs'] + tr['ms']:.1f}ms "
                    f"bootToTitle={tr['ms']:.1f}ms",
                    flush=True,
                )
                runs.append(res)
            report["tiers"][tier] = summarize_runs(runs)

    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")

    print_table(report, baseline=baseline, top_only=not args.all)


if __name__ == '__main__':
    run_cases(
        ('progressive', progressive_case),
        ('timings', timings_case),
        default_options='progressive',
    )
