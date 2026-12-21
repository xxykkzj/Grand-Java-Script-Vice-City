"""Protect shadow proxy lifecycle, elevated casters, and the bloom comparison."""
import argparse
import hashlib
import json
import time
from pathlib import Path

from common import ARGS, CHROME, ROOT, run_cases, sync_playwright, wait_world
from viewperf import INIT, SAMPLE, STREET, summarize


# Shadow lifecycles and elevated coverage
INSPECT_JS = """() => {
    const g = __neon, s = g.scene, sh = g.shadows;
    const tiles = [], instProxies = [];
    let tileIndexBytes = 0, instMatrixBytes = 0;
    const seenBuf = new Set();
    s.traverse((o) => {
        if (!o.isMesh || (o.layers.mask & (1 << 7)) === 0) return;
        if (o.isInstancedMesh) {
            instProxies.push({ cap: o.instanceMatrix.count, palisade: o.parent === g.palisadeWorld.group });
            instMatrixBytes += o.instanceMatrix.array.byteLength;
        } else {
            const idx = o.geometry && o.geometry.index;
            const b = idx ? idx.array.byteLength : 0;
            tiles.push({ tris: idx ? idx.count / 3 : 0, bytes: b });
            if (idx && !seenBuf.has(idx.array.buffer)) {
                seenBuf.add(idx.array.buffer);
                tileIndexBytes += b;
            }
        }
    });
    let proxiedSources = 0, doubleCasters = 0;
    s.traverse((o) => {
        if (o.isMesh && o.userData && o.userData.shadowProxied) {
            proxiedSources++;
            if (o.castShadow) doubleCasters++;
        }
    });
    return {
        level: g.quality.level,
        gfx: g.debug.gfx(),
        stats: { ...sh.stats },
        geometries: g.renderer.info.memory.geometries,
        tileCount: tiles.length,
        tileTris: tiles.reduce((a, t) => a + t.tris, 0),
        tileIndexBytes,
        instProxyCount: instProxies.length,
        palms: g.palisadeWorld.stats.palms,
        palmCaps: instProxies.filter(p => p.palisade).map(p => p.cap),
        otherCaps: instProxies.filter(p => !p.palisade).map(p => p.cap).sort((a,b) => a-b),
        instCapTotal: instProxies.reduce((a, p) => a + p.cap, 0),
        instMatrixBytes,
        totalProxyBytes: tileIndexBytes + instMatrixBytes,
        proxiedSources,
        doubleCasters,
    };
}"""

SWITCH_AND_LIFECYCLE_JS = """async () => {
    const g = __neon, d = g.debug, sh = g.shadows;
    const frame = () => new Promise(requestAnimationFrame);
    const waitFrames = async (n) => { for (let i = 0; i < n; i++) await frame(); };
    g.env.speed = 0;
    g.env.setWeather('clear');
    Object.assign(g.env.w, { cloud: 0, rain: 0, fog: 0 });
    g.env.wet = 0;
    d.time(10);
    await waitFrames(4);

    // Low should not render shadow maps
    const lowMaps0 = d.gfx().shadowMaps;
    await waitFrames(8);
    const lowMaps1 = d.gfx().shadowMaps;

    // First switch Low -> High
    const t0 = performance.now();
    d.gfx('high');
    const firstSetMs = performance.now() - t0;
    let prev = performance.now(), firstMaxGap = 0;
    const firstGaps = [];
    for (let i = 0; i < 8; i++) {
        await frame();
        const now = performance.now(), gap = now - prev;
        firstGaps.push(+gap.toFixed(1));
        if (gap > firstMaxGap) firstMaxGap = gap;
        prev = now;
    }
    const dayMaps0 = d.gfx().shadowMaps;
    await waitFrames(5);
    const dayMaps1 = d.gfx().shadowMaps;
    const afterFirstHigh = (""" + INSPECT_JS + """)();

    // Night fade-out: shadowMaps must stop incrementing once shadowK reaches 0
    d.time(23);
    for (let i = 0; i < 60 && d.gfx().shadowK > 0; i++) await frame();
    const nightK = d.gfx().shadowK;
    const nightMaps0 = d.gfx().shadowMaps;
    await waitFrames(6);
    const nightMaps1 = d.gfx().shadowMaps;

    // Indoors fade-out during daytime: shadowMaps must stop incrementing once shadowK reaches 0
    d.time(10);
    await waitFrames(6);
    const dayBackMaps0 = d.gfx().shadowMaps;
    await waitFrames(4);
    const dayBackMaps1 = d.gfx().shadowMaps;
    d.inside('bar');
    for (let i = 0; i < 60 && d.gfx().shadowK > 0; i++) await frame();
    const indoorK = d.gfx().shadowK;
    const indoorMaps0 = d.gfx().shadowMaps;
    await waitFrames(6);
    const indoorMaps1 = d.gfx().shadowMaps;

    // Return outdoors cleanly (without triggering a door cutscene), then run 5 switches
    if (g.inside) g.places.exit();
    d.foot(-10, 0, 67);
    d.time(10);
    await waitFrames(4);
    const beforeFiveSwitches = (""" + INSPECT_JS + """)();

    // 5 consecutive High -> Low -> High switches
    const switchSetMs = [];
    let lowAfterSwitchDelta = 0;
    for (let i = 0; i < 5; i++) {
        d.gfx('low');
        await waitFrames(2);
        if (i === 0) {
            const m0 = d.gfx().shadowMaps;
            await waitFrames(4);
            lowAfterSwitchDelta = d.gfx().shadowMaps - m0;
        }
        const s0 = performance.now();
        d.gfx('high');
        switchSetMs.push(+(performance.now() - s0).toFixed(2));
        await waitFrames(2);
    }
    const afterFiveSwitches = (""" + INSPECT_JS + """)();

    return {
        lowDayDelta: lowMaps1 - lowMaps0,
        firstSetMs: +firstSetMs.toFixed(2),
        firstMaxGap: +firstMaxGap.toFixed(1),
        firstGaps,
        dayDelta: dayMaps1 - dayMaps0,
        nightK,
        nightDelta: nightMaps1 - nightMaps0,
        dayBackDelta: dayBackMaps1 - dayBackMaps0,
        indoorK,
        indoorDelta: indoorMaps1 - indoorMaps0,
        lowAfterSwitchDelta,
        switchSetMs,
        afterFirstHigh,
        beforeFiveSwitches,
        afterFiveSwitches,
    };
}"""

ELEVATION_AUDIT_JS = """async () => {
    const g = __neon, d = g.debug, sh = g.shadows, sun = g.env.sun;
    const frame = () => new Promise(requestAnimationFrame);
    const waitFrames = async (n) => { for (let i = 0; i < n; i++) await frame(); };
    const THREE_M = g.camera.matrixWorldInverse.constructor;
    const THREE_V = g.player.pos.constructor;
    const roundKey = (v) => Math.round(v * 50);

    g.env.speed = 0;
    g.env.setWeather('clear');
    Object.assign(g.env.w, { cloud: 0, rain: 0, fog: 0 });
    g.env.wet = 0;

    // Pair every proxied InstancedMesh with its SHADOW_LAYER stand-in
    const pairs = [];
    g.scene.traverse((o) => {
        if (o.isInstancedMesh && o.userData && o.userData.shadowProxied) {
            const p = o.parent.children.find((c) => c.isInstancedMesh && (c.layers.mask & (1 << 7))
                && c.instanceMatrix.count === o.instanceMatrix.count && c.material === o.material
                && !pairs.some((x) => x.proxy === c));
            if (p) pairs.push({ src: o, proxy: p, moving: !!o.userData.shadowMoving });
        }
    });

    // The sedan casts directly from the vehicle batch. Keep a driver aboard so every
    // view also exercises moving instance culling, even on otherwise empty roofs.
    const cop = g.traffic.police[0];
    const savedAi = cop.ai, savedDriver = cop.hasDriver;
    const placeCop = (x, y, z) => {
        cop.ai = { hold: true }; cop.hasDriver = true; cop.off = false; cop.sink = null;
        cop.x = x; cop.y = y; cop.gy = y; cop.z = z;
        cop.vx = 0; cop.vy = 0; cop.vz = 0; cop.spin = 0; cop.yaw = 0;
    };

    const gw = d.roofOf('Glasswater Tower');
    const sp = d.roofOf('The Solstice Spire');

    const views = [
        {
            name: 'ground_street_8h', hour: 8,
            setup: () => {
                d.foot(-10, 0, 67);
                placeCop(-10, 0, 58);
                d.shot([-10, 3, 72, -10, 1, 56]);
                return [-10, 0, 58];
            },
        },
        {
            name: 'bridge_crown_8h', hour: 8,
            setup: () => {
                d.foot(-390, 9.5, 55);
                placeCop(-394, 9.5, 55);
                d.shot([-384, 13.5, 62, -394, 9.5, 54]);
                return [-394, 9.5, 55];
            },
        },
        {
            name: 'bridge_crown_17h', hour: 17,
            setup: () => {
                d.foot(-390, 9.5, 55);
                placeCop(-394, 9.5, 55);
                d.shot([-384, 13.5, 62, -394, 9.5, 54]);
                return [-394, 9.5, 55];
            },
        },
        {
            name: 'glasswater_roof_8h', hour: 8,
            setup: () => {
                const p = d.onRoof('Glasswater Tower');
                placeCop(gw.x + 3, gw.y, gw.z + 3);
                d.shot([p[0] + 10, p[1] + 5, p[2] + 10, gw.x + 2, gw.y + 1, gw.z + 2]);
                return [gw.x + 3, gw.y, gw.z + 3];
            },
        },
        {
            name: 'spire_roof_17h', hour: 17,
            setup: () => {
                const p = d.onRoof('The Solstice Spire');
                placeCop(sp.x + 3, sp.y, sp.z + 3);
                d.shot([p[0] + 10, p[1] + 5, p[2] + 10, sp.x + 2, sp.y + 1, sp.z + 2]);
                return [sp.x + 3, sp.y, sp.z + 3];
            },
        },
    ];

    const results = [];
    for (const v of views) {
        d.time(v.hour);
        const copPos = v.setup();
        // Wait 21 frames so streettrees.lod (every 20 frames) updates for the new camera spot,
        // then wait for the next natural static shadow proxy refresh.
        await waitFrames(21);
        const r0 = sh.stats.refreshes;
        for (let i = 0; i < 30 && sh.stats.refreshes === r0; i++) await frame();

        const cam = sun.shadow.camera;
        cam.updateMatrixWorld(true);
        const dir = g.env.sunAim.clone().normalize();
        const m = new THREE_M().lookAt(dir, new THREE_V(0, 0, 0), new THREE_V(0, 1, 0));
        const X = new THREE_V().setFromMatrixColumn(m, 0);
        const Y = new THREE_V().setFromMatrixColumn(m, 1);
        const c = sun.target.position.clone();
        const hs = cam.right;

        const { mesh, index } = g.vehicles.carVisual(cop);
        const body = new THREE_M();
        mesh.getMatrixAt(index, body);
        const center = new THREE_V().setFromMatrixPosition(body).applyMatrix4(mesh.matrixWorld);
        const clip = center.clone().project(cam);
        const copCasts = mesh.isBatchedMesh && mesh.parent === g.scene && mesh.visible && mesh.castShadow
            && mesh.layers.test(cam.layers) && mesh.getVisibleAt(index)
            && center.distanceTo(new THREE_V(...copPos)) < 2
            && Math.max(Math.abs(clip.x), Math.abs(clip.y), Math.abs(clip.z)) <= 1;

        let missingMoving = 0, extraMoving = 0, expectedMoving = 0, actualMoving = 0;
        let missingStatic = 0, extraStatic = 0, expectedStatic = 0, actualStatic = 0;
        let driverHits = 0;

        for (const { src, proxy, moving } of pairs) {
            if (!src.visible || !src.parent) continue;
            let vis = true;
            for (let o = src.parent; o; o = o.parent) if (!o.visible) { vis = false; break; }
            if (!vis) continue;
            const gGeo = src.userData.shadowStatic === true ? src.geometry : src.userData.shadowStatic;
            if (!gGeo.boundingSphere) gGeo.computeBoundingSphere();
            const margin = moving ? 4 : 14;
            const r = gGeo.boundingSphere.radius + gGeo.boundingSphere.center.length() + margin;
            const a = src.instanceMatrix.array;
            const b = proxy.instanceMatrix.array;

            const actualKeys = new Map();
            let actualNonZero = 0;
            for (let j = 0; j < proxy.count; j++) {
                const o = j * 16;
                if (b[o] === 0 && b[o + 1] === 0 && b[o + 2] === 0 && b[o + 5] === 0) continue;
                actualNonZero++;
                const pxw = b[o + 12], pyw = b[o + 13], pzw = b[o + 14];
                if (moving && Math.hypot(pxw - copPos[0], pyw - copPos[1], pzw - copPos[2]) < 2.0) driverHits++;
                const k = `${roundKey(pxw)},${roundKey(pyw)},${roundKey(pzw)}`;
                actualKeys.set(k, (actualKeys.get(k) || 0) + 1);
            }

            const expectedKeys = new Map();
            let expCount = 0;
            for (let i = 0; i < src.count; i++) {
                const o = i * 16;
                if (a[o] === 0 && a[o + 1] === 0 && a[o + 2] === 0 && a[o + 5] === 0) continue;
                const dx = a[o + 12] - c.x, dy = a[o + 13] - c.y, dz = a[o + 14] - c.z;
                const px = dx * X.x + dy * X.y + dz * X.z;
                const py = dx * Y.x + dy * Y.y + dz * Y.z;
                if (Math.abs(px) <= hs + r && Math.abs(py) <= hs + r) {
                    expCount++;
                    const k = `${roundKey(a[o + 12])},${roundKey(a[o + 13])},${roundKey(a[o + 14])}`;
                    expectedKeys.set(k, (expectedKeys.get(k) || 0) + 1);
                }
            }

            let miss = 0, extra = 0;
            for (const [k, cnt] of expectedKeys) {
                const got = actualKeys.get(k) || 0;
                if (got < cnt) miss += cnt - got;
            }
            for (const [k, cnt] of actualKeys) {
                const want = expectedKeys.get(k) || 0;
                if (cnt > want) extra += cnt - want;
            }
            if (moving) {
                missingMoving += miss; extraMoving += extra;
                expectedMoving += expCount; actualMoving += actualNonZero;
            } else {
                missingStatic += miss; extraStatic += extra;
                expectedStatic += expCount; actualStatic += actualNonZero;
            }
        }

        // Count static shadow tiles intersecting the shadow camera box
        let tilesVisible = 0;
        g.scene.traverse((o) => {
            if (!o.isMesh || o.isInstancedMesh || (o.layers.mask & (1 << 7)) === 0) return;
            let vis = o.visible;
            for (let p = o.parent; p && vis; p = p.parent) if (!p.visible) vis = false;
            if (!vis || !o.geometry.boundingSphere) return;
            const bs = o.geometry.boundingSphere;
            const sc = bs.center.clone().applyMatrix4(o.matrixWorld);
            const dx = sc.x - c.x, dy = sc.y - c.y, dz = sc.z - c.z;
            const px = dx * X.x + dy * X.y + dz * X.z;
            const py = dx * Y.x + dy * Y.y + dz * Y.z;
            if (Math.abs(px) <= hs + bs.radius && Math.abs(py) <= hs + bs.radius) tilesVisible++;
        });

        results.push({
            name: v.name,
            playerY: +g.player.pos.y.toFixed(2),
            sunTarget: c.toArray().map((n) => +n.toFixed(2)),
            shadowK: +sh.k.toFixed(2),
            tilesVisible,
            copCasts, driverHits,
            moving: { expected: expectedMoving, actual: actualMoving, missing: missingMoving, extra: extraMoving },
            static: { expected: expectedStatic, actual: actualStatic, missing: missingStatic, extra: extraStatic },
            lightingMs: +g.perf.last.lighting.toFixed(2),
            tris: g.renderer.info.render.triangles,
            calls: g.renderer.info.render.calls,
        });
    }

    // Vertical-only elevation jump at identical (x, z) must trigger an immediate static proxy refresh
    d.time(8);
    d.foot(gw.x, 0, gw.z);
    d.shot(null);
    await waitFrames(4);
    const refBefore = sh.stats.refreshes;
    const atGround = new THREE_V(gw.x, 0, gw.z);
    sh.update(g.env.sunAim, atGround, 0, false, 1, 0.016);
    const refAfterGround = sh.stats.refreshes;
    const atRoof = new THREE_V(gw.x, gw.y, gw.z);
    sh.update(g.env.sunAim, atRoof, 0, false, 1, 0.016);
    const refAfterRoof = sh.stats.refreshes;

    cop.ai = savedAi; cop.hasDriver = savedDriver;
    return { views: results, verticalRefreshDelta: refAfterRoof - refAfterGround, refBefore, refAfterGround, refAfterRoof };
}"""


def boot_tier(browser, html, level, width=480, height=270):
    page = browser.new_page(viewport={'width': width, 'height': height})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script(f"localStorage.setItem('neon-coast-gfx', '{level}')")
    t0 = time.perf_counter()
    page.goto(html.resolve().as_uri() + '?debug&perf')
    page.wait_for_function(
        "window.__neon && window.__neon.debug && !document.getElementById('go').disabled && document.getElementById('go').offsetParent !== null",
        timeout=180000,
    )
    boot_ms = (time.perf_counter() - t0) * 1000
    pre = page.evaluate(INSPECT_JS)
    page.evaluate("document.getElementById('go').click()")
    for _ in range(8):
        page.evaluate("() => new Promise(requestAnimationFrame)")
        try:
            page.evaluate("__neon.debug.skip()")
        except Exception:
            pass
    wait_world(page)  # T-039: inspect the finished world, not the progressive boot
    post = page.evaluate(INSPECT_JS)
    return page, errors, round(boot_ms, 1), pre, post


def shadows_case(argv):
    parser = argparse.ArgumentParser()
    parser.add_argument('--html', type=Path, default=Path(ROOT) / 'dist/index.html')
    parser.add_argument('--json', type=Path, help='optional path to save full JSON metrics')
    args = parser.parse_args(argv)

    passed = 0
    total = 0

    def check(ok, label, detail=''):
        nonlocal passed, total
        total += 1
        if ok:
            passed += 1
        print(f"{'PASS' if ok else 'FAIL'} {label}" + (f" {detail}" if detail else ''), flush=True)

    with sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS, executable_path=CHROME if Path(CHROME).exists() else None)
        try:
            # 1. Low cold start -> first High -> night/indoors -> 5 switches -> elevation audit
            pg_low, errs_low, low_boot_ms, low_pre, low_post = boot_tier(browser, args.html, 'low')
            check(
                low_pre['tileCount'] == 0 and low_pre['instProxyCount'] == 0
                and low_pre['proxiedSources'] == 0 and low_pre['totalProxyBytes'] == 0
                and low_post['tileCount'] == 0 and low_post['instProxyCount'] == 0
                and low_post['totalProxyBytes'] == 0 and low_post['stats'].get('tiles', -1) == 0,
                'Low cold start builds zero shadow proxies',
                f"tiles={low_post['tileCount']} inst={low_post['instProxyCount']} bytes={low_post['totalProxyBytes']} boot_ms={low_boot_ms}",
            )

            life = pg_low.evaluate(SWITCH_AND_LIFECYCLE_JS)
            h1 = life['afterFirstHigh']
            h5_pre = life['beforeFiveSwitches']
            h5 = life['afterFiveSwitches']

            check(life['lowDayDelta'] == 0, 'Low renders zero shadow maps by day', f"delta={life['lowDayDelta']}")
            check(
                h1['tileCount'] > 0 and h1['instProxyCount'] > 0 and h1['proxiedSources'] > 0
                and h1['tileCount'] == h1['stats']['tiles']
                and h1['doubleCasters'] == 0,
                'First Low->High switch builds one complete proxy set without double casting',
                f"tiles={h1['tileCount']} inst={h1['instProxyCount']} sources={h1['proxiedSources']} bytes={h1['totalProxyBytes']} setMs={life['firstSetMs']} maxGap={life['firstMaxGap']}",
            )
            check(
                life['dayDelta'] > 0 and life['dayBackDelta'] > 0,
                'High renders shadow maps during daytime',
                f"dayDelta={life['dayDelta']} resumeDelta={life['dayBackDelta']}",
            )
            check(
                life['nightK'] == 0 and life['nightDelta'] == 0
                and life['indoorK'] == 0 and life['indoorDelta'] == 0,
                'High stops shadow map redraws after fade-out at night and indoors',
                f"nightK={life['nightK']} nightDelta={life['nightDelta']} indoorK={life['indoorK']} indoorDelta={life['indoorDelta']}",
            )
            check(
                h5['tileCount'] == h1['tileCount']
                and h5['instProxyCount'] == h1['instProxyCount']
                and h5['proxiedSources'] == h1['proxiedSources']
                and h5['totalProxyBytes'] == h1['totalProxyBytes']
                and h5['stats']['tiles'] == h1['stats']['tiles']
                and h5['geometries'] == h5_pre['geometries']
                and life['lowAfterSwitchDelta'] == 0,
                'Five High<->Low switches add zero proxies or geometries',
                f"tiles={h5['tileCount']} inst={h5['instProxyCount']} bytes={h5['totalProxyBytes']} geos={h5_pre['geometries']}->{h5['geometries']} setMs={life['switchSetMs']}",
            )

            elev = pg_low.evaluate(ELEVATION_AUDIT_JS)
            for v in elev['views']:
                ok = (
                    v['shadowK'] > 0.5
                    and v['tilesVisible'] > 0
                    and v['copCasts'] and v['driverHits'] >= 1
                    and v['moving']['missing'] == 0 and v['moving']['extra'] == 0
                    and v['static']['missing'] == 0 and v['static']['extra'] == 0
                )
                check(
                    ok,
                    f"Elevated shadow audit {v['name']}",
                    f"y={v['playerY']} tiles={v['tilesVisible']} copCasts={v['copCasts']} driverHits={v['driverHits']} "
                    f"mov={v['moving']['actual']}/{v['moving']['expected']}(-{v['moving']['missing']}/+{v['moving']['extra']}) "
                    f"sta={v['static']['actual']}/{v['static']['expected']}(-{v['static']['missing']}/+{v['static']['extra']}) "
                    f"lighting={v['lightingMs']}ms tris={v['tris']}",
                )

            check(
                elev['verticalRefreshDelta'] >= 1,
                'Vertical elevation jump refreshes static shadow proxies immediately',
                f"refreshes {elev['refAfterGround']}->{elev['refAfterRoof']} (delta={elev['verticalRefreshDelta']})",
            )
            pg_low.close()

            # 2. High cold start (set(true) before tagScene)
            pg_high, errs_high, high_boot_ms, high_pre, high_post = boot_tier(browser, args.html, 'high')
            # Palisade plants more palms at High boot. A later tier switch keeps
            # the original planting. Only those source matrices may change size.
            palm_bytes = (high_post['palms'] - h1['palms']) * 16 * 4
            check(
                high_post['tileCount'] == h1['tileCount']
                and high_post['instProxyCount'] == h1['instProxyCount']
                and high_post['proxiedSources'] == h1['proxiedSources']
                and high_post['tileIndexBytes'] == h1['tileIndexBytes']
                and high_post['otherCaps'] == h1['otherCaps']
                and all(s['palmCaps'] == [s['palms']] for s in (h1, high_post))
                and high_post['totalProxyBytes'] == h1['totalProxyBytes'] + palm_bytes
                and high_post['doubleCasters'] == 0
                and high_post['gfx']['shadowMaps'] > 0,
                'High cold start builds one matching proxy set sized to the source palms',
                f"tiles={high_post['tileCount']} inst={high_post['instProxyCount']} bytes={high_post['totalProxyBytes']} palms={h1['palms']}->{high_post['palms']} maps={high_post['gfx']['shadowMaps']} boot_ms={high_boot_ms}",
            )
            pg_high.close()

            all_errors = errs_low + errs_high
            check(not all_errors, 'No page errors', str(all_errors))

            if args.json:
                args.json.write_text(json.dumps({
                    'html': str(args.html),
                    'passed': passed,
                    'total': total,
                    'low_cold': {'boot_ms': low_boot_ms, 'pre': low_pre, 'post': low_post},
                    'lifecycle': life,
                    'elevation': elev,
                    'high_cold': {'boot_ms': high_boot_ms, 'pre': high_pre, 'post': high_post},
                    'errors': all_errors,
                }, indent=2) + '\n')
        finally:
            browser.close()

    print(f"{passed}/{total} passed", flush=True)
    raise SystemExit(0 if passed == total else 1)


# Bloom experiment and comparison to the original renderer
INSTALL = """() => {
    const g = __neon, renderer = g.renderer, original = renderer.render;
    const state = window.__postTest = {enabled: false, threshold: .1, submissions: [], skip: false};
    renderer.render = function(scene, camera) {
        const material = scene.children.length === 1 && scene.children[0].material;
        const u = material && material.uniforms;
        const kind = u && u.uThr ? 'bright' : u && u.uGain ? 'composite'
            : material?.fragmentShader?.includes('0.2270270270') ? 'horizontal' : 'scene';
        if (kind === 'bright') {
            const room = g.inside?.room;
            const night = g.debug.nightLight(0, 0).night * (room?.bloomK ?? 1);
            const glare = g.inside ? 0 : g.env.glare;
            state.gain = (.1 + .55 * night) * (1 - .85 * glare);
            state.skip = state.enabled && state.gain <= state.threshold;
        }
        if (state.skip && (kind === 'bright' || kind === 'horizontal')) return;
        if (state.recording) state.submissions.push(kind);
        if (kind !== 'composite') return original.call(this, scene, camera);
        const gain = u.uGain.value;
        if (Math.abs(gain - state.gain) > 1e-9) throw Error('gain formula changed');
        if (state.skip) u.uGain.value = 0;
        state.output = {gain: u.uGain.value, fxaa: u.uFx.value,
            exposure: u.uExp.value, knee: u.uK0.value,
            tone: material.fragmentShader.includes('enc(aces(lin(p)))')};
        try { return original.call(this, scene, camera); }
        finally { u.uGain.value = gain; }
    };
    state.restore = () => { renderer.render = original; };
}"""


# A/B/A are synchronous redraws: no animation, clock or simulation tick between
# them. Reading the default buffer immediately also works without preserveDrawingBuffer.
PIXELS = """() => {
    const g = __neon, s = __postTest, gl = g.renderer.getContext();
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    function capture(enabled) {
        s.enabled = enabled; s.recording = true; s.submissions = [];
        const numbers = g.debug.lum();
        s.recording = false;
        const pixels = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        if (gl.getError() !== gl.NO_ERROR) throw Error('pixel read failed');
        return {numbers, pixels, passes: [...s.submissions], output: {...s.output}};
    }
    const a = capture(false), b = capture(true), repeat = capture(false);
    let sumA = 0, sumB = 0, error = 0, edgeError = 0, edges = 0, max = 0, repeatMax = 0;
    const hist = new Uint32Array(256);
    const luma = (p, i) => .299 * p[i] + .587 * p[i+1] + .114 * p[i+2];
    for (let i = 0; i < a.pixels.length; i += 4) {
        const la = luma(a.pixels, i), lb = luma(b.pixels, i);
        sumA += la; sumB += lb;
        let delta = 0;
        for (let c = 0; c < 3; c++) {
            delta = Math.max(delta, Math.abs(a.pixels[i+c] - b.pixels[i+c]));
            repeatMax = Math.max(repeatMax, Math.abs(a.pixels[i+c] - repeat.pixels[i+c]));
        }
        hist[delta]++; max = Math.max(max, delta); error += Math.abs(la - lb);
        if (i % (w * 4) >= 4 && Math.max(la, luma(a.pixels, i-4)) > 160
            && Math.abs(la - luma(a.pixels, i-4)) > 16) {
            edgeError += Math.abs(la - lb); edges++;
        }
    }
    let n = 0, p99 = 0;
    for (; p99 < 255; p99++) { n += hist[p99]; if (n >= w*h*.99) break; }
    delete a.pixels; delete b.pixels; delete repeat.pixels;
    return {before: a, after: b, repeatMax, meanBefore: sumA/(w*h), meanAfter: sumB/(w*h),
        mae: error/(w*h), p99, max, edgeMae: edges ? edgeError/edges : 0, edges, rawGain: s.gain};
}"""


def run(args):
    results = []

    def check(label, passed):
        results.append(bool(passed))
        print(('PASS ' if passed else 'FAIL ') + label, flush=True)

    html = Path(ROOT) / 'dist/index.html'
    print('BUILD sha256=' + hashlib.sha256(html.read_bytes()).hexdigest(), flush=True)
    print(f'SAMPLES {args.frames} frames, {args.warmup} warmup, 960x540, DPR 1, seed 16016', flush=True)
    visual_ok, timing_ok = True, True
    with sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS, executable_path=CHROME)
        try:
            for level in ('low', 'high'):
                page = browser.new_page(viewport={'width': 960, 'height': 540})
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.add_init_script("""localStorage.setItem('neon-coast-gfx', '%s');
                    let seed = 16016;
                    Math.random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296);
                """ % level)
                page.goto(html.resolve().as_uri() + '?debug&perf')
                page.wait_for_function("window.__neon?.debug && document.getElementById('go').offsetParent !== null",
                                       timeout=180000)
                device = page.evaluate(INIT, level)  # INIT clicks Go
                wait_world(page)  # T-039: compare views of the finished world
                check(level + ' placement', device.pop('checks') == [[]] * 6)
                print('DEVICE', level, json.dumps(device), flush=True)
                page.evaluate(INSTALL)
                views = {'noon': [12, 'clear', *STREET], 'sunset': [18.5, 'clear', *STREET],
                         'rain': [21, 'rain', *STREET], 'window': [12, 'clear', *STREET]}
                for name, view in views.items():
                    key = level + '/' + name
                    if name == 'window':
                        pos, shot = page.evaluate("""() => {
                            const g = __neon, r = g.places.enterRoom('studio', 0, 1.5);
                            if (!r.view || r.view.sky) throw Error('not a residential window');
                            return [[r.ox, -90, r.oz+1.5],
                                [r.ox, -88.2, r.oz+1.5, r.ox, -88.4, r.oz+30]];
                        }""")
                        view = [12, 'clear', pos, shot]
                    # Reverse the order on alternate rounds to expose warmup/order bias.
                    rounds = []
                    for order in ((False, True), (True, False), (False, True)):
                        pair = {}
                        for enabled in order:
                            page.evaluate('v => __postTest.enabled = v', enabled)
                            rows = page.evaluate(SAMPLE, [view, args.warmup, args.frames])
                            pair['after' if enabled else 'before'] = summarize(rows)
                        rounds.append(pair)
                    print('PERF', key, json.dumps(rounds), flush=True)
                    image = page.evaluate(PIXELS)
                    print('PIXELS', key, json.dumps(image), flush=True)
                    a, b = image['before'], image['after']
                    weak = level == 'high' and image['rawGain'] <= .1
                    delta = 2 if weak else 0
                    check(key + ' actual submissions', len(a['passes']) - len(b['passes']) == delta)
                    check(key + ' draw calls and triangles',
                          a['numbers']['calls'] - b['numbers']['calls'] == delta
                          and a['numbers']['tris'] - b['numbers']['tris'] == delta)
                    check(key + ' identical control redraw', image['repeatMax'] == 0)
                    if level == 'high':
                        check(key + ' control has three post passes',
                              a['passes'][-3:] == ['bright', 'horizontal', 'composite'])
                        check(key + ' FXAA and tone mapping retained',
                              b['passes'][-1] == 'composite' and b['output']['fxaa'] == 1
                              and b['output']['tone'] and a['output']['exposure'] == b['output']['exposure']
                              and a['output']['knee'] == b['output']['knee'])
                        check(key + ' composite gain', b['output']['gain'] == (0 if weak else a['output']['gain']))
                    for pair in rounds:
                        # COLLAB's current budget is +10% on both tiers; software timing is advisory.
                        check(key + ' viewperf budget', all(pair['after'][m] <= pair['before'][m] * 1.1
                                                         for m in ('calls', 'tris')))
                    near = image['mae'] <= 1 and image['p99'] <= 2 and image['max'] <= 8 and image['edgeMae'] <= 1
                    stable = all(r['after']['p50'] < r['before']['p50'] for r in rounds) if weak else True
                    visual_ok &= near
                    timing_ok &= stable
                    print('CANDIDATE', key, 'visual=' + str(near), 'stable_faster=' + str(stable), flush=True)
                    if args.require_candidate:
                        check(key + ' candidate nearly invisible', near)
                        check(key + ' candidate stable frame-time gain', stable)
                page.evaluate('__postTest.restore()')
                check(level + ' no page errors', not errors)
                if errors:
                    print(errors)
                page.close()
        finally:
            browser.close()
    # Rejection is an allowed task outcome, not a reason to silently enable an
    # unproven threshold. Guard that decision as well as the experiment itself.
    source = (Path(ROOT) / 'src/world/post.js').read_text(encoding='utf-8')
    check('production keeps original 0.004 threshold', 'if (gain > 0.004)' in source
          and 'u.uGain.value = gain > 0.004 ? gain : 0' in source)
    print('DECISION', 'candidate eligible for hardware review' if visual_ok and timing_ok
          else 'retain original threshold: candidate failed visual or stable timing gate', flush=True)
    print(f'{sum(results)}/{len(results)} passed', flush=True)
    return int(not all(results))


def bloom_case(argv):
    parser = argparse.ArgumentParser()
    parser.add_argument('--frames', type=int, default=20)
    parser.add_argument('--warmup', type=int, default=10)
    parser.add_argument('--require-candidate', action='store_true')
    args = parser.parse_args(argv)
    if args.frames <= 0 or args.warmup < 0:
        parser.error('positive frames and nonnegative warmup required')
    try:
        raise SystemExit(run(args))
    except Exception as error:
        print('FAIL experiment aborted:', error, flush=True)
        print('TOTAL incomplete (no acceptance claim)', flush=True)
        raise SystemExit(1)


if __name__ == '__main__':
    run_cases(
        ('shadows', shadows_case),
        ('bloom', bloom_case),
        default_options='shadows',
    )
