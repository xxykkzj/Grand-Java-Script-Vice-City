"""Check Tidewell's local geometry and render the actual model lab with Chrome."""

import json
import os
from pathlib import Path
import subprocess
import tempfile
from unittest.mock import patch

from common import ARGS, CHROME, ROOT, sync_playwright


MODEL_CHECK = r"""
import * as THREE from 'three';
import * as M from './src/world/tidewellModels.js';
import * as F from './src/world/tidewellFronts.js';
import { mid } from './src/vehicles/heroCarMid.js';

const builders = {
  ...M, shiftHouse: F.shiftHouse, shiftHouse2: () => F.shiftHouse(1),
  shiftHouse3: () => F.shiftHouse(2), shiftHouse4: () => F.shiftHouse(3),
  motorCourt: F.motorCourt, burgerWindow: F.burgerWindow,
  quayLadder: () => M.quay({ ladder: true }), quayRiprap: () => M.quay({ walkWidth: 4, riprap: true }),
};
const kits = Object.fromEntries(Object.entries(builders).map(([key, build]) => [key, build()]));
const report = {checks: [], sizes: {}, pieces: {}, loads: {}};
const check = (name, pass, detail = '') => report.checks.push([name, !!pass, detail]);
const num = Number.isFinite, near = (a, b) => Math.abs(a - b) < 0.001;
const xyz = (p) => p.length === 3 && p.every(num);
const checkAnchor = (a) => Array.isArray(a) && (xyz(a) || a.every(xyz));
const envelope = (kit) => {
  const bounds = new THREE.Box3();
  for (const g of [kit.solid, kit.neon]) {
    if (!g.attributes.position.count) continue;
    g.computeBoundingBox();
    bounds.union(g.boundingBox);
  }
  return bounds;
};

for (const [key, kit] of Object.entries(kits)) {
  const next = builders[key]();
  const contract = ['colliders', 'glows', 'anchors'].every((field) => JSON.stringify(kit[field]) === JSON.stringify(next[field]))
    && kit.colliders.every(({x0, x1, z0, z1, h}) => [x0, x1, z0, z1, h].every(num) && x0 < x1 && z0 < z1 && h > 0)
    && kit.glows.every(([x, y, z, color, size, base]) => [x, y, z, size, base].every(num) && /^#[0-9a-f]{6}$/.test(color) && size > 0 && base >= 0 && base <= 1)
    && Object.keys(kit.anchors).length > 0 && Object.values(kit.anchors).every(checkAnchor);
  const geometry = ['solid', 'neon'].every((field) => {
    const g = kit[field], h = next[field];
    return g instanceof THREE.BufferGeometry && !g.index && !g.attributes.uv
      && ['position', 'normal', 'color'].every((attr) => {
        const a = g.getAttribute(attr), b = h.getAttribute(attr);
        return a?.itemSize === 3 && a.count === g.attributes.position.count && a.count % 3 === 0
          && a.count === b.count && a.array.every((v, i) => num(v) && v === b.array[i]);
      });
  });
  const box = envelope(kit);
  report.sizes[key] = box.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2));
  report.pieces[key] = [kit.solid.attributes.position.count / 3, kit.neon.attributes.position.count / 3, kit.glows.length];
  check(`${key} geometry and local-space contract`, contract && geometry && report.pieces[key][0] > 0,
    `${report.sizes[key].join(' x ')} m`);
  next.solid.dispose();
  next.neon.dispose();
}

const clear = (kit, [x, y, z], radius = 0.25) => kit.colliders.every((b) =>
  y > b.h || x + radius < b.x0 || x - radius > b.x1 || z + radius < b.z0 || z - radius > b.z1);
const ray = (kit, x, y, z, zDir, distance) => new THREE.Raycaster(new THREE.Vector3(x,y,z), new THREE.Vector3(0,0,zDir), 0, distance)
  .intersectObject(new THREE.Mesh(kit.solid, new THREE.MeshBasicMaterial({side: THREE.DoubleSide}))).length;
const {repairYard: yard, fishExchange: exchange, waterTank: tank, motorCourt: court, burgerWindow: kitchen, quayLadder, gateway} = kits;
check('yard fits two 2.6 m wide, 4.1 m high vehicles through the 5 m openings',
  ['bayLeft', 'bayRight'].every((name) => {
    const [x, y, z] = yard.anchors[name];
    return clear(yard, [x, 0, z], 1.3) && !ray(yard, x - 1.3, y + 4.1, 9.48, -1, 1)
      && !ray(yard, x + 1.3, y + 4.99, 9.48, -1, 1) && ray(yard, x, y + 5.01, 9.48, -1, 1) > 0;
  }) && near(report.sizes.repairYard[0], 28) && clear(yard, yard.anchors.counter));
const truck = mid('delivery');
truck.computeBoundingBox();
const truckSize = truck.boundingBox.getSize(new THREE.Vector3());
check('existing delivery van fits each yard bay', truckSize.x < 6.8 && truckSize.y < 5 && truckSize.z < 17.7,
  `${truckSize.toArray().map((v) => v.toFixed(2)).join(' x ')} m`);
truck.dispose();
check('exchange fits 42 m plot and leaves all four service approaches clear',
  near(report.sizes.fishExchange[0], 42) && ['counter','auction1','auction2','auction3'].every((a) => clear(exchange, exchange.anchors[a])));
check('houses fit 21 by 22 m plots and carry 2.15 m doors with 2.4 m surrounds',
  ['shiftHouse','shiftHouse2','shiftHouse3','shiftHouse4'].every((name) => {
    const part = kits[name], [x, y] = part.anchors.frontLeft;
    const [w, h, d] = report.sizes[name];
    return near(w, 17) && h >= 4.75 && h <= 4.81 && d <= 22 && ray(part, x, y + 1.8, 7, -1, 0.22) > 0
      && ray(part, x, y + 2.145, 7, -1, 0.22) > 0 && !ray(part, x, y + 2.155, 7, -1, 0.22)
      && ray(part, x, y + 2.395, 7, -1, 0.285) > 0 && !ray(part, x, y + 2.405, 7, -1, 0.285);
  }));
check('court retains the 10 m breezeway and 3.3 m floor pitch',
  near(report.sizes.motorCourt[0], 90) && clear(court, [0, 0, 0], 4.99)
  && Object.entries(court.anchors).filter(([name]) => name.startsWith('roomDoors')).every(([, doors]) =>
    doors.filter((a) => near(a[1], 3.3)).length === 10 && doors.every((a) => near(a[1], 0) || near(a[1], 3.3)))
  && clear(court, court.anchors.office));
check('tank beacon caps at 30 m and gallery clears the column and lower tank',
  near(envelope(tank).max.y, 30) && near(tank.anchors.gallery[1], 18)
  && ['entry', 'landing', 'gallery', 'return'].every((a) => clear(tank, tank.anchors[a]))
  && !ray(tank, 0, 19.8, 10.6, -1, 8.3));
check('kitchen counter approach and quay ladder stay clear',
  clear(kitchen, kitchen.anchors.counter) && near(quayLadder.anchors.ladder[1], -0.6)
  && quayLadder.colliders.length === 0 && M.quay({ length: 10, walkWidth: 3 }).anchors.walk[2] === -1.5);
check('gate pylons straddle Main at ±9 m', near(gateway.anchors.leftPylon[0], -9)
  && near(gateway.anchors.rightPylon[0], 9) && clear(gateway, gateway.anchors.passage, 8) && clear(gateway, gateway.anchors.warp));
check('only the tank exceeds 12 m above its origin', Object.entries(kits).every(([key, k]) => key === 'waterTank' || envelope(k).max.y <= 12));

// Reserve ninety shore pieces, including ten ladders, above the planned seam and exit count.
const inventory = {repairYard: 1, yardHull: 1, fishExchange: 1, netShed: 2, waterTank: 1,
  shiftHouse: 1, shiftHouse2: 1, shiftHouse3: 1, shiftHouse4: 1, motorCourt: 1, burgerWindow: 1,
  quay: 80, quayLadder: 10, gateway: 2, streetLamp: 24, inletLamp: 2};
report.loads = Object.entries(inventory).reduce(([s,n,g], [key,count]) => {
  const [solid, neon, glows] = report.pieces[key];
  return [s + count*solid, n + count*neon, g + count*glows];
}, [0,0,0]);
const [solid, neon, glows] = report.loads;
check('district model allowance leaves room for fill and streets', solid <= 26000 && neon <= 4000,
  `inventory ceiling ${solid} solid tris / ${neon} neon tris / ${glows} glow points`);
console.log(JSON.stringify(report));
"""


def main():
    model = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-'], input=MODEL_CHECK, text=True, encoding='utf-8', cwd=ROOT,
    ))
    results = []

    def check(name, passed, detail=''):
        results.append(bool(passed))
        print(f'{"PASS" if passed else "FAIL"} {name}' + (f' ({detail})' if detail else ''), flush=True)

    for row in model['checks']:
        check(*row)

    with tempfile.TemporaryDirectory(prefix='tidewell-lab-', dir=ROOT) as directory:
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
            check('model lab registers both kits without builder errors',
                  'rangerOutpost' in lab and set(model['pieces']) <= lab.keys() and all(isinstance(t, int) for t in lab.values()))

            def draw(names, quality, batch=False):
                return page.evaluate('([names, quality, batch]) => {\n'
                                     '  __show(names, {quality, batch, night: true}); return __draw;\n'
                                     '}', [names, quality, batch])

            names = list(model['pieces'])
            for name, (solid, neon, glow) in model['pieces'].items():
                expected_calls = 1 + bool(neon) + bool(glow)
                low, high = [draw([name], tier) for tier in ('low', 'high')]
                check(f'{name} draws on Low and High', all(
                    (d['calls'], d['triangles'], d['points']) == (expected_calls, solid + neon, glow) for d in (low, high)
                ), f'Low {low["calls"]}/{low["triangles"]}, High {high["calls"]}/{high["triangles"]}, {glow} points')

            for tier in ('low', 'high'):
                before, after = draw([], tier, batch=True), draw(names, tier, batch=True)
                expected = sum(s + n for s, n, _ in model['pieces'].values())
                ok = (before['calls'], before['triangles']) == (0, 0) and (after['calls'], after['triangles']) == (3, expected)
                check(f'{tier} merged solid, emissive geometry and glow batch', ok,
                      f'{before["calls"]}/{before["triangles"]} -> {after["calls"]}/{after["triangles"]}')
            page.locator('select[name=model]').select_option('waterTank')
            page.get_by_label('Rear view').check()
            check('lab controls redraw the selected model',
                  page.locator('output').inner_text() == f'3 calls · {lab["waterTank"]} triangles')
            check('no browser page errors', not errors, ' / '.join(errors))
            browser.close()

    print(f'{sum(results)}/{len(results)} passed')
    if not all(results):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
