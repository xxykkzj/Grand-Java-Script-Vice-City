"""T-012 shadow proxy deferral and elevated shadow coverage checks.

Verifies:
  - Low cold start builds zero tile or instanced shadow proxies (zero proxy TypedArray bytes) and draws zero shadow maps.
  - First Low -> High switch builds exactly one set of proxies; shadow maps update by day and stop at night / indoors.
  - Five consecutive High <-> Low switches add no proxies, geometries or proxy bytes.
  - High cold start (set(true) before tagScene) builds the same proxies sized for its source meshes.
  - Ground, bridge crown and tall rooftops (Glasswater Tower, The Solstice Spire) have zero missing or mis-culled
    instanced shadow casters vs full 3D light-space bounds, include the patrol body and its driver's moving proxies,
    cover static bridge/roof tiles, and trigger static proxy refreshes on vertical elevation jumps.
"""
import argparse
import json
import time
from pathlib import Path

from common import ARGS, CHROME, ROOT, sync_playwright, wait_world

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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--html', type=Path, default=Path(ROOT) / 'dist/index.html')
    parser.add_argument('--json', type=Path, help='optional path to save full JSON metrics')
    args = parser.parse_args()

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


if __name__ == '__main__':
    main()
