"""Check T-072 wayfinding sign models (geometry, scale, English text) and Model Lab rendering."""

import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from unittest.mock import patch

from common import ARGS, CHROME, ROOT, sync_playwright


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


def main():
    shot_dir = None
    if '--shots' in sys.argv:
        i = sys.argv.index('--shots')
        shot_dir = Path(sys.argv[i + 1]) if i + 1 < len(sys.argv) else Path(ROOT, 'scratch-wayfinding')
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
    main()
