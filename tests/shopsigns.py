"""Protect shop routing, installed wayfinding signs, and the sign model kit."""
import json
import os
import subprocess
import sys
import tempfile
from collections import Counter
from pathlib import Path
from unittest.mock import patch

from common import ARGS, CHROME, ROOT, run_cases, sync_playwright, wait_world
from smoke import run


# Shop map, nearest routes and illuminated faces
NEAREST = [
    ('NEAREST FIREWORKS', '最近的烟花店', ['arms'], 'arms'),
    ('NEAREST TOY BLASTERS', '最近的玩具冲击枪店', ['arms'], 'arms'),
    ('NEAREST CLOTHES', '最近的服装店', ['wear', 'boutique'], 'boutique'),
    ('NEAREST FOOD', '最近的餐饮点', ['mart', 'diner', 'kiosk', 'candy'], 'kiosk'),
    ('NEAREST HOMES FOR SALE', '最近的房产中介', ['realty', 'estates'], 'estates'),
    ('NEAREST BOAT RENTAL', '最近的船只租赁点', ['marina', 'old', 'marinaAir', 'park', 'parkKayak'], 'old'),
]

SIGNS = {
    'arms': ['FIREWORKS', 'TOY BLASTERS'],
    'wear': ['CLOTHES'], 'boutique': ['CLOTHES', 'UPSTAIRS'],
    'mart': ['FOOD'], 'diner': ['DINER'], 'kiosk': ['FOOD'], 'candy': ['CANDY'],
    'realty': ['HOMES', 'FOR SALE'], 'estates': ['HOMES', 'FOR SALE'],
    'marina': ['WATER SCOOTER', 'RENTALS'], 'old': ['WATER SCOOTER', 'RENTALS'],
    'marinaAir': ['AIRBOAT', 'RENTALS'], 'park': ['AIRBOAT', 'RENTALS'],
    'parkKayak': ['KAYAK', 'RENTALS'],
}

# Render the same frozen view with and without both batches. Project the sign at
# 60 m and count bright changed rows in each text line, clear of the frame.
RENDER = """async ([key, hour]) => {
    const g = __neon, { scene, camera, renderer } = g;
    const site = g.shopSigns.find(s => s.key === key);
    const {x, y, z, w, h, yaw, lines, post} = site.sign;
    const panels = scene.getObjectByName('shop-sign-faces');
    const frames = scene.getObjectByName('shop-sign-frames');
    const source = renderer.domElement, canvas = document.createElement('canvas');
    canvas.width = 960; canvas.height = 540;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    g.env.speed = 0;
    g.debug.time(hour);
    g.env.setWeather('clear');
    const frame = () => new Promise(requestAnimationFrame);
    const distance = 60;
    let best;
    const views = [{ x, z, w, normal: yaw, aim: yaw }];
    if (post === undefined) {
        const offset = w / 2 - 0.20, bx = x + Math.cos(yaw) * offset, bz = z - Math.sin(yaw) * offset;
        for (const side of [-1, 1]) {
            const normal = yaw + side * Math.PI / 2;
            views.push({ x: bx, z: bz, w: 2.7, normal, aim: normal - side * 0.18 });
        }
    } else {
        views.push({ x, z, w, normal: yaw + Math.PI, aim: yaw + Math.PI });
    }
    for (const { x, z, w, normal, aim } of views) {
        const cy = post !== undefined ? 3 : 2.2;
        const run = Math.sqrt(distance ** 2 - (y - cy) ** 2);
        const cam = [x + run * Math.sin(aim), cy, z + run * Math.cos(aim)];
        g.player.pos.set(cam[0], 0.5, cam[2]);
        g.debug.shot([...cam, x, y, z]);
        for (let i = 0; i < 3; i++) await frame();
        const oldReset = renderer.info.autoReset;
        const read = (show) => {
            panels.visible = frames.visible = show;
            renderer.info.autoReset = true;
            renderer.setRenderTarget(null);
            renderer.render(scene, camera);
            ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
            const {calls, triangles} = renderer.info.render;
            return {calls, triangles, data:ctx.getImageData(0, 0, canvas.width, canvas.height).data};
        };
        let before, after;
        try {
            before = read(false);
            after = read(true);
        } finally {
            panels.visible = frames.visible = true;
            renderer.info.autoReset = oldReset;
        }
        const project = (u, v) => {
            const point = camera.position.clone().set(x + Math.cos(normal) * u, y + v, z - Math.sin(normal) * u);
            point.project(camera);
            return [Math.round((point.x + 1) * 480), Math.round((1 - point.y) * 270)];
        };
        const height = project(0, -h / 2)[1] - project(0, h / 2)[1];
        const rows = lines.map((_, i) => {
            const v = lines.length === 1 ? 0 : h * (0.20 - i * 0.39);
            const top = project(0, v + h * 0.145)[1], bottom = project(0, v - h * 0.145)[1];
            const [left, right] = [project(-w * 0.42, v)[0], project(w * 0.42, v)[0]].sort((a, b) => a - b);
            let marked = 0;
            for (let py = top; py <= bottom; py++) {
                let bright = 0;
                for (let px = left; px <= right; px++) {
                    const j = 4 * (py * canvas.width + px);
                    const rgb = after.data, base = before.data;
                    const change = Math.abs(rgb[j] - base[j]) + Math.abs(rgb[j+1] - base[j+1]) + Math.abs(rgb[j+2] - base[j+2]);
                    if (change > 90 && rgb[j] + rgb[j+1] + rgb[j+2] > 370) bright++;
                }
                if (bright >= 2) marked++;
            }
            return marked;
        });
        const result = {height, rows, before:[before.calls, before.triangles], after:[after.calls, after.triangles]};
        if (!best || Math.min(...rows) > Math.min(...best.rows)) best = result;
        if (height >= 18 && Math.min(...rows) >= 5) return result;
    }
    return best;
}"""


def check(browser, level, locale, counts, failures):
    page = browser.new_page(viewport={'width': 960, 'height': 540}, locale=locale)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script(f"localStorage.setItem('neon-coast-gfx', '{level}')")
    try:
        page.goto((Path(ROOT) / 'dist/index.html').as_uri() + '?debug')
        page.wait_for_function("window.__neon?.debug && document.getElementById('go').offsetParent !== null",
                               timeout=180000)
        page.evaluate("""async () => {
            const g = __neon;
            g.adaptive.enabled = false;
            g.adaptive.set(1);
            document.getElementById('go').click();
            for (let i = 0; i < 8; i++) { await new Promise(requestAnimationFrame); g.debug.skip(); }
        }""")
        wait_world(page)
        assert page.evaluate('__neon.quality.level') == level
        assert page.locator('html').get_attribute('lang') == ('en' if locale == 'en-US' else 'zh-CN')
        page.evaluate('() => { __neon.player.pos.set(-10, 0, 67); __neon.bigmap.open_(); }')
        signs = page.evaluate('__neon.shopSigns.map(p => [p.key, p.sign.lines])')
        assert dict(signs) == SIGNS and len(signs) == len(SIGNS), signs
        icons = page.evaluate('__neon.bigmap.pois.filter(p => p.shopKey).map(p => [p.shopKey, p.shape, p.glyph])')
        assert {key for key, shape, glyph in icons if shape == 'shop' and glyph} == set(SIGNS), icons
        assert len(icons) == len(SIGNS), icons
        legend = page.locator('#bmleg [data-cat="shop"]')
        assert legend.inner_text() == ('SHOPS' if locale == 'en-US' else '商店')
        legend.click()
        assert legend.get_attribute('aria-pressed') == 'false'
        legend.click()
        assert legend.get_attribute('aria-pressed') == 'true'
        page.keyboard.press('n')
        assert page.evaluate("document.activeElement.id") == 'bmnearest'
        counts['map and English sign copy'] += 1
        for en, zh, group, key in NEAREST:
            page.evaluate("""key => {
                const g = __neon, p = g.shopSigns.find(s => s.key === key);
                g.player.pos.set(p.x + 18, 0, p.z - 10);
            }""", key)
            picker = page.locator('#bmnearest')
            label = en if locale == 'en-US' else zh
            assert label in picker.locator('option').filter(has_text=label).inner_text()
            picker.select_option(value=en)
            status = page.evaluate("""group => {
                const g = __neon, wp = g.gps.wp, at = g.gps.here();
                const dist = p => Math.hypot(p.x - at.x, p.z - at.z);
                const sites = g.shopSigns.filter(s => group.includes(s.key)).sort((a, b) => dist(a) - dist(b));
                return [sites[0].key, wp.x === sites[0].x && wp.z === sites[0].z, wp.label];
            }""", group)
            assert status == [key, True, en], status
            page.evaluate('__neon.bigmap.redraw()')
            display = page.locator('#bmstat').inner_text()
            assert label in display, display
            counts['nearest GPS'] += 1
        page.evaluate('__neon.bigmap.close(); __neon.gps.clear()')
        placement = page.evaluate("""() => {
            const d = __neon.debug;
            return [d.footprints().bad, d.propsOnRoad(), d.doorCheck(), d.beachCheck(), d.parkedCheck().bad];
        }""")
        assert placement == [[]] * 5, placement
        counts['placement'] += 5
        for hour in (12, 23):
            for key in SIGNS:
                sample = page.evaluate(RENDER, [key, hour])
                print(level, locale, hour, key, sample, flush=True)
                if sample['height'] < 18 or min(sample['rows']) < 5:
                    failures.append((level, locale, hour, key, sample))
                    continue
                for before, after, absolute in zip(sample['before'], sample['after'], (3, 40_000)):
                    assert 0 <= after - before <= min(absolute, 0.1 * before), sample
                counts['60 m and budget'] += 1
        assert not errors, errors
        counts['page errors'] += 1
    finally:
        page.close()


def shops_case(_argv):
    counts = Counter()
    failures = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=ARGS, executable_path=CHROME if Path(CHROME).exists() else None)
        for quality, language in [('low', 'en-US'), ('high', 'zh-CN')]:
            check(browser, quality, language, counts, failures)
        browser.close()
    print(f"{sum(counts.values())} passed, {len(failures)} failed", dict(counts))
    assert not failures, failures


# Installed Old Town wayfinding signs
def signs(page, check):
    report = page.evaluate("""() => {
        const { L, debug, scene } = __neon;
        const sites = L.wayfinding || [];
        const meshes = [];
        scene.traverse(o => { if (o.userData.wayfindingFace) meshes.push(o); });
        const at = (a, x, z) => Math.hypot(a.x - x, a.z - z) < 0.01;
        const bounds = s => [...s.blades.map(b => b.bounds), ...(s.post ? [s.post] : [])];
        const onRoad = b => [b.x0, b.x1].some(x => [b.z0, b.z1].some(z => debug.onRoad(x, z, 0.25)));
        return {
            sites: Object.fromEntries(sites.map(s => [s.id, s])),
            roads: sites.filter(s => bounds(s).some(onRoad)).map(s => s.id),
            floats: sites.filter(s => !L.props.cols.some(c => ({
                post: c.c && c.tag === 'wayfinding post' && at(c, s.x, s.z),
                mast: c.c && c.tag === 'mast' && at(c, s.x, s.z),
                lantern: c.tag === 'northEdge:lantern' && at({ x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2 }, s.x, s.z),
            })[s.host])).map(s => s.id),
            walks: L.beach.walks,
            faces: meshes.map(m => [m.geometry.attributes.position.count / 3, m.material.map.isCanvasTexture]),
            pools: Object.fromEntries(sites.map(s => [s.id, debug.nightLight(s.x, s.z).mapValue])),
            posts: debug.footprints().by['wayfinding post'],
        };
    }""")
    sites = report['sites']
    crossings = [('back-2', -74, -62), ('back-1', -10, 2), ('lumina', 44, 62)]
    check('13 sign sites', set(sites), {'return-west', 'return-centre', 'beach-return',
          *(f'{name}-{side}' for name, _, _ in crossings for side in ('north', 'south')),
          *(f'boardwalk-{i}' for i in range(1, 5))})
    for name, site in sites.items():
        check(f'{name} clears walls, roads, doors, props and beach reserves', site['blocked'], None)
    check('no blade or pole overhangs a road', report['roads'], [])
    check('every sign has a physical support', report['floats'], [])
    check('only six new pole footprints', report['posts'], 6)
    check('English panels render both faces in one atlas mesh', report['faces'], [[52, True]])
    check('every blade clears 2.60 m', all(b['bounds']['y0'] >= 2.60 for s in sites.values() for b in s['blades']))

    def blade(site, label):
        return next(b for b in site['blades'] if b.get('label') == label)

    for name, north_kerb, south_kerb in crossings:
        north, south = sites[f'{name}-north'], sites[f'{name}-south']
        check(f'{name} brackets the west zebra',
              north['z'] < north_kerb < south_kerb < south['z']
              and all(abs(s['x'] + 8.8) < 2.5 for s in (north, south)))
        check(f'{name} points to the beach before and after the crossing',
              blade(north, 'CORAL BEACH')['tip'][2] > north['z'] and blade(south, None)['tip'][2] > south['z'])
        check(f'{name} points to Back Bay before and after the reverse crossing',
              blade(south, 'BACK BAY')['tip'][2] < south['z'] and blade(north, None)['tip'][2] < north['z'])

    west, centre = sites['return-west'], sites['return-centre']
    check('west return sends the courier toward the centre', blade(west, None)['tip'][0] > west['x'])
    check('centre return sends the courier down the west pavement', blade(centre, None)['tip'][2] > centre['z'])
    check('centre return directs beach arrivals west to Back Bay', blade(centre, 'BACK BAY')['tip'][0] < centre['x'])
    for i, walk in enumerate(report['walks'], 1):
        site = sites[f'boardwalk-{i}']
        tip = blade(site, 'CORAL BEACH')['tip']
        check(f'boardwalk mouth {i} points toward sand and leaves the entrance clear',
              site['z'] < tip[2] < walk['z0'] and walk['x'] < tip[0] < site['x']
              and site['post']['x0'] > walk['x'] + 1.7)
    end, mouth = sites['beach-return'], sites['boardwalk-2']
    check('sand and centre mouth point back toward the crossing',
          end['z'] > 78 and blade(end, 'BACK BAY')['tip'][2] < end['z']
          and blade(mouth, 'BACK BAY')['tip'][2] < mouth['z'])
    check('both Back Bay returns and the sand return sit in existing pools',
          all(report['pools'][k] > 0.2 for k in ('return-west', 'return-centre', 'beach-return')))


# Wayfinding geometry, scale, text, and Model Lab
MODEL_CHECK = r"""
import * as THREE from 'three';
import * as W from './src/world/wayfindingModels.js';

const builders = {
  doubleNotchArrowRight: () => W.doubleNotchArrowRight(),
  doubleNotchArrowLeft: () => W.doubleNotchArrowLeft(),
  doubleNotchMarkRight: () => W.doubleNotchMarkRight(),
  doubleNotchMarkLeft: () => W.doubleNotchMarkLeft(),
  destinationPanelRight: () => W.destinationPanelRight(),
  destinationPanelLeft: () => W.destinationPanelLeft(),
};
const kits = Object.fromEntries(Object.entries(builders).map(([key, build]) => [key, build()]));
const report = { checks: [], sizes: {}, pieces: {}, ranges: {} };
const check = (name, pass, detail = '') => report.checks.push([name, !!pass, detail]);
const num = Number.isFinite;
const near = (a, b, eps = 0.001) => Math.abs(a - b) < eps;
const xyz = (p) => Array.isArray(p) && p.length === 3 && p.every(num);

const envelope = (kit) => {
  const bounds = new THREE.Box3();
  for (const g of [kit.solid, kit.neon]) {
    if (!g.attributes.position.count) continue;
    g.computeBoundingBox();
    bounds.union(g.boundingBox);
  }
  return bounds;
};

const hasPureWhite = (g) => {
  const col = g.attributes.color.array;
  for (let i = 0; i < col.length; i += 3) {
    if (col[i] > 0.999 && col[i + 1] > 0.999 && col[i + 2] > 0.999) return true;
  }
  return false;
};

for (const [key, kit] of Object.entries(kits)) {
  const next = builders[key]();
  const noSolids = Array.isArray(kit.colliders) && kit.colliders.length === 0;
  const glowsOk = Array.isArray(kit.glows) && kit.glows.length > 0 && kit.glows.every(
    ([x, y, z, color, size, base]) =>
      [x, y, z, size, base].every(num) && /^#[0-9a-f]{6}$/i.test(color) && size > 0 && base >= 0 && base <= 1,
  );
  const anchorsOk = Object.keys(kit.anchors).length >= 4 && Object.values(kit.anchors).every(xyz);
  const detMeta = JSON.stringify([kit.colliders, kit.glows, kit.anchors]) === JSON.stringify([next.colliders, next.glows, next.anchors]);
  const geomOk = ['solid', 'neon'].every((field) => {
    const g = kit[field], h = next[field];
    return g instanceof THREE.BufferGeometry && !g.index && !g.attributes.uv && !hasPureWhite(g)
      && ['position', 'normal', 'color'].every((attr) => {
        const a = g.getAttribute(attr), b = h.getAttribute(attr);
        return a?.itemSize === 3 && a.count === g.attributes.position.count && a.count % 3 === 0
          && a.count === b.count && a.array.every((v, i) => num(v) && v === b.array[i]);
      });
  });

  const box = envelope(kit);
  const size = box.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(3));
  const faceTris = kit.panel ? 4 : 0;
  const solidTris = kit.solid.attributes.position.count / 3;
  const neonTris = kit.neon.attributes.position.count / 3;
  report.sizes[key] = size;
  report.pieces[key] = [solidTris, neonTris, faceTris, kit.glows.length];
  report.ranges[key] = {
    x: [+box.min.x.toFixed(3), +box.max.x.toFixed(3)],
    y: [+box.min.y.toFixed(3), +box.max.y.toFixed(3)],
    z: [+box.min.z.toFixed(3), +box.max.z.toFixed(3)],
  };

  check(`${key} geometry, no-solids contract & determinism`,
    noSolids && glowsOk && anchorsOk && detMeta && geomOk && solidTris > 0 && neonTris > 0,
    `${size.join(' x ')} m, ${solidTris}/${neonTris} solid/neon tris`);

  // Clearance: bottom must stay >= 2.60 m (clears 1.80 m courier, 2.11 m on skates, 2.60 m canopy standard)
  check(`${key} clears 2.60 m pedestrian/canopy standard`, box.min.y >= 2.6,
    `y=[${box.min.y.toFixed(3)}..${box.max.y.toFixed(3)}] m`);

  // Collar wraps existing street pole radius (~0.097 m on Old Town lamp posts at y = 2.85 m)
  check(`${key} collar encloses existing street pole axis`,
    box.min.x <= -0.105 && box.max.x >= 0.105 && box.min.z <= -0.105 && box.max.z >= 0.105,
    `x=[${box.min.x.toFixed(3)}..${box.max.x.toFixed(3)}] z=[${box.min.z.toFixed(3)}..${box.max.z.toFixed(3)}]`);

  next.solid.dispose();
  next.neon.dispose();
}

// Left/right directional mirroring
check('doubleNotchArrow left/right mirror cleanly',
  kits.doubleNotchArrowRight.anchors.tip[0] > 0.85
  && near(kits.doubleNotchArrowLeft.anchors.tip[0], -kits.doubleNotchArrowRight.anchors.tip[0])
  && JSON.stringify(report.pieces.doubleNotchArrowLeft) === JSON.stringify(report.pieces.doubleNotchArrowRight),
  `tip x = ±${kits.doubleNotchArrowRight.anchors.tip[0].toFixed(3)} m`);

check('doubleNotchMark left/right mirror cleanly and stay smaller than full arrow',
  kits.doubleNotchMarkRight.anchors.tip[0] > 0.55
  && kits.doubleNotchMarkRight.anchors.tip[0] < kits.doubleNotchArrowRight.anchors.tip[0]
  && near(kits.doubleNotchMarkLeft.anchors.tip[0], -kits.doubleNotchMarkRight.anchors.tip[0]),
  `mark tip x = ±${kits.doubleNotchMarkRight.anchors.tip[0].toFixed(3)} m`);

check('destinationPanel left/right mirror cleanly with English labels',
  kits.destinationPanelRight.anchors.tip[0] > 1.5
  && near(kits.destinationPanelLeft.anchors.tip[0], -kits.destinationPanelRight.anchors.tip[0])
  && kits.destinationPanelRight.panel.label === 'CORAL BEACH'
  && kits.destinationPanelLeft.panel.label === 'BACK BAY'
  && JSON.stringify(report.pieces.destinationPanelLeft) === JSON.stringify(report.pieces.destinationPanelRight),
  `tip x = ±${kits.destinationPanelRight.anchors.tip[0].toFixed(3)} m`);

// Stacked sign clearance on the same pole
const lower = W.destinationPanel({ dir: 'right', label: 'CORAL BEACH', mountY: W.WAYFINDING_MOUNT_Y });
const upper = W.destinationPanel({ dir: 'left', label: 'BACK BAY', mountY: W.WAYFINDING_MOUNT_Y + W.WAYFINDING_STACK_STEP });
const lowBox = envelope(lower), highBox = envelope(upper);
check('stacked destination panels clear each other on one pole', highBox.min.y > lowBox.max.y + 0.02,
  `lower top ${lowBox.max.y.toFixed(3)} m < upper bottom ${highBox.min.y.toFixed(3)} m`);
lower.solid.dispose(); lower.neon.dispose(); upper.solid.dispose(); upper.neon.dispose();

// Face quad geometry sits proud of housing (zero z-fighting) with opposing normals
const p = kits.destinationPanelRight.panel;
const qFront = W.wayfindingFaceQuad(p, [0, 1, 0.5, 0.5], { face: 'front' });
const qBack = W.wayfindingFaceQuad(p, [0.5, 1, 1, 0.5], { face: 'back' });
qFront.computeBoundingBox();
qBack.computeBoundingBox();
check('destination face quads sit proud of housing with opposing normals',
  near(qFront.boundingBox.min.z, p.faceZ) && near(qFront.boundingBox.max.z, p.faceZ)
  && near(qBack.boundingBox.min.z, -p.faceZ) && near(qBack.boundingBox.max.z, -p.faceZ)
  && p.faceZ >= 0.042 && !('z' in p)
  && qFront.attributes.normal.getZ(0) > 0.99 && qBack.attributes.normal.getZ(0) < -0.99
  && W.oppositeDir('right') === 'left' && W.oppositeDir('left') === 'right',
  `face z = ±${p.faceZ.toFixed(3)} m`);
qFront.dispose(); qBack.dispose();

// English-only uppercase street-sign labels
const asciiUpper = /^[A-Z0-9 .&-]+$/;
check('all WAYFINDING_LABELS are uppercase English strings',
  W.WAYFINDING_LABELS.length >= 10
  && W.WAYFINDING_LABELS.includes('CORAL BEACH')
  && W.WAYFINDING_LABELS.includes('BACK BAY')
  && W.WAYFINDING_LABELS.every((s) => asciiUpper.test(s)),
  `${W.WAYFINDING_LABELS.length} labels`);

// Triangle budget sanity: 20 street signs merged stay very light
const sample20Solid = 10 * report.pieces.doubleNotchArrowRight[0] + 10 * report.pieces.destinationPanelRight[0];
const sample20Neon = 10 * report.pieces.doubleNotchArrowRight[1] + 10 * report.pieces.destinationPanelRight[1];
check('20-sign corridor stays well under triangle budget', sample20Solid + sample20Neon <= 12000,
  `20 signs = ${sample20Solid} solid + ${sample20Neon} neon = ${sample20Solid + sample20Neon} tris`);

for (const kit of Object.values(kits)) {
  kit.solid.dispose();
  kit.neon.dispose();
}
console.log(JSON.stringify(report));
"""


def models_case(argv):
    shot_dir = None
    if '--shots' in argv:
        i = argv.index('--shots')
        shot_dir = Path(argv[i + 1]) if i + 1 < len(argv) else Path(ROOT, 'scratch-wayfinding')
        shot_dir.mkdir(parents=True, exist_ok=True)

    model = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-'], input=MODEL_CHECK, text=True, encoding='utf-8', cwd=ROOT,
    ))
    results = []

    def check(name, passed, detail=''):
        results.append(bool(passed))
        print(f'{"PASS" if passed else "FAIL"} {name}' + (f' ({detail})' if detail else ''), flush=True)

    for row in model['checks']:
        check(*row)

    with tempfile.TemporaryDirectory(prefix='wayfinding-lab-', dir=ROOT) as directory:
        page_file = Path(directory, 'index.html')
        subprocess.run(['node', 'tools/model-lab/build.mjs', str(page_file)], check=True, cwd=ROOT)
        with patch.dict(os.environ, {'TEMP': directory, 'TMP': directory}), sync_playwright() as p:
            browser = p.chromium.launch(executable_path=CHROME, args=ARGS, headless=True)
            page = browser.new_page(viewport={'width': 1280, 'height': 720})
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(page_file.as_uri())
            page.wait_for_function('window.__draw')
            lab = dict((name, tris) for name, tris, *_ in page.evaluate('window.__report'))

            names = list(model['pieces'])
            check('model lab registers wayfinding kit alongside Sawgrass and Tidewell without errors',
                  'rangerOutpost' in lab and 'waterTank' in lab
                  and set(names) <= lab.keys()
                  and all(isinstance(t, int) for t in lab.values()),
                  f'{len(names)} wayfinding items registered')

            def draw(item_names, quality='high', batch=False, night=False, rear=False):
                return page.evaluate(
                    '([names, opts]) => { __show(names, opts); return __draw; }',
                    [item_names, {'quality': quality, 'batch': batch, 'night': night, 'rear': rear}],
                )

            def bright_pixels():
                return page.evaluate("""() => {
                  const gl = document.querySelector('canvas');
                  const c = document.createElement('canvas');
                  c.width = 320; c.height = 180;
                  const g = c.getContext('2d');
                  g.drawImage(gl, 0, 0, 320, 180);
                  const d = g.getImageData(0, 0, 320, 180).data;
                  let pink = 0, bright = 0;
                  for (let i = 0; i < d.length; i += 4) {
                    const r = d[i], gr = d[i + 1], b = d[i + 2];
                    if (r > 180 && b > 140 && gr < 160) pink++;
                    if (r > 170 && gr > 165 && b > 150) bright++;
                  }
                  return { pink, bright };
                }""")

            for name, (solid, neon, face, glow) in model['pieces'].items():
                expected_calls = 1 + bool(neon) + bool(face) + bool(glow)
                expected_tris = solid + neon + face
                low = draw([name], quality='low', night=True)
                high = draw([name], quality='high', night=True)
                check(f'{name} draws on Low and High',
                      all((d['calls'], d['triangles'], d['points']) == (expected_calls, expected_tris, glow) for d in (low, high)),
                      f'Low {low["calls"]}/{low["triangles"]}, High {high["calls"]}/{high["triangles"]}, {glow} glow')

            for tier in ('low', 'high'):
                before = draw([], quality=tier, batch=True, night=True)
                after = draw(names, quality=tier, batch=True, night=True)
                expected_tris = sum(s + n + f for s, n, f, _ in model['pieces'].values())
                ok = (before['calls'], before['triangles']) == (0, 0) and (after['calls'], after['triangles']) == (4, expected_tris)
                check(f'{tier} batched wayfinding kit merges into 4 calls (solid+neon+text+glow)', ok,
                      f'{before["calls"]}/{before["triangles"]} -> {after["calls"]}/{after["triangles"]}')

            # Verify night readability on BOTH front and rear faces for both arrow and panel
            for target in ('doubleNotchArrowRight', 'destinationPanelRight', 'destinationPanelLeft'):
                min_bright = 120 if target.startswith('destinationPanel') else 15
                for rear in (False, True):
                    draw([target], quality='high', night=True, rear=rear)
                    px = bright_pixels()
                    side = 'rear' if rear else 'front'
                    check(f'{target} {side} face is visibly lit at night',
                          px['pink'] >= 20 and px['bright'] >= min_bright,
                          f'pink={px["pink"]} px, bright={px["bright"]} px')

            # Lab dropdown controls select the Wayfinding kit and individual directional signs
            page.locator('select[name=model]').select_option('all-wayfinding')
            page.get_by_label('Night').check()
            if shot_dir:
                page.screenshot(path=str(shot_dir / '01-wayfinding-kit-night.png'))
            page.get_by_label('Night').uncheck()
            if shot_dir:
                page.screenshot(path=str(shot_dir / '02-wayfinding-kit-day.png'))

            page.locator('select[name=model]').select_option('destinationPanelRight')
            page.get_by_label('Night').check()
            page.get_by_label('Rear view').uncheck()
            if shot_dir:
                page.screenshot(path=str(shot_dir / '03-panel-right-front-night.png'))
            page.get_by_label('Rear view').check()
            if shot_dir:
                page.screenshot(path=str(shot_dir / '04-panel-right-rear-night.png'))
            out_text = page.locator('output').inner_text()
            check('lab controls redraw selected wayfinding panel cleanly',
                  out_text == f'4 calls · {lab["destinationPanelRight"]} triangles', out_text)

            page.locator('select[name=model]').select_option('doubleNotchArrowLeft')
            page.get_by_label('Rear view').uncheck()
            if shot_dir:
                page.screenshot(path=str(shot_dir / '05-arrow-left-front-night.png'))

            check('no browser page errors', not errors, ' / '.join(errors))
            browser.close()

    print(f'{sum(results)}/{len(results)} passed')
    if not all(results):
        raise SystemExit(1)


if __name__ == '__main__':
    run_cases(
        ('shops', shops_case),
        ('placement', lambda _: run(signs)),
        ('models', models_case),
    )
