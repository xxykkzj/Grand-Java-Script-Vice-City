"""Cold-boot phase timings on real GPU Chrome (T-038).

Runs N fresh browser launches per quality tier (Low and High) against dist/index.html,
reads __neon.debug.bootTimes() once the title screen's Go button is visible, and reports
median and min-max range per phase.

Usage:
  python tests/boottimes.py --out before.json
  python tests/boottimes.py --baseline before.json --out after.json
"""
import argparse
import json
import os
from pathlib import Path
from statistics import median

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--html", type=Path, default=ROOT / "dist" / "index.html")
    parser.add_argument("--runs", type=int, default=5)
    parser.add_argument("--tiers", nargs="+", choices=("low", "high"), default=["low", "high"])
    parser.add_argument("--width", type=int, default=960)
    parser.add_argument("--height", type=int, default=540)
    parser.add_argument("--seed", type=int, default=None)
    parser.add_argument("--chrome", type=str, default=os.environ.get("CHROME", DEFAULT_CHROME))
    parser.add_argument("--out", type=Path)
    parser.add_argument("--baseline", type=Path)
    parser.add_argument("--all", action="store_true", help="Print every recorded phase, not just key phases")
    args = parser.parse_args()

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


if __name__ == "__main__":
    main()
