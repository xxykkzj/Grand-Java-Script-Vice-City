"""Count hero factories and render the vehicle batch in isolation, with and without multi-draw.

Run with the game's npm dependencies installed. --baseline reports pre-T-010 factory counts.
"""
import argparse
import subprocess
from pathlib import Path
from statistics import median

from common import ARGS, CHROME, ROOT, sync_playwright

# Bundle the real vehicle module so tests can spy on factories without production debug hooks.
BUNDLE = """
import {build} from 'esbuild';
import {bakeModels} from './tools/bake-models.mjs';
const result = await build({
  stdin: {contents: `
    import * as THREE from 'three';
    import {HERO} from './src/vehicles/heroCars.js';
    import {createVehicles} from './src/vehicles/vehicles.js';
    window.testFleet = {THREE, HERO, createVehicles};
  `, resolveDir: process.cwd()},
  bundle: true, write: false, plugins: [{name: 'kits', setup(b) {
    b.onResolve({filter: /^kits:models$/}, () => ({path:'models', namespace:'kits'}));
    b.onLoad({filter: /.*/, namespace:'kits'}, () => ({contents:bakeModels(), loader:'binary'}));
  }}]
});
process.stdout.write(result.outputFiles[0].text);
"""

CHECK = """disable => {
  const {THREE, HERO, createVehicles} = testFleet;
  const check = (ok, msg) => { if (!ok) throw Error(msg); };
  const calls = {};
  for (const [id, model] of Object.entries(HERO)) {
    for (const name of ['body','wheel']) {
      const factory = model[name], key = id + '.' + name;
      calls[key] = 0;
      model[name] = () => { calls[key]++; return factory.call(model); };
    }
  }
  const scene = new THREE.Scene();
  const layout = {solids:[], parking:[], bikes:[], surf:{at:()=>0}, props:{collide:()=>0}};
  const start = performance.now();
  const v = createVehicles(scene, layout, {}, {});
  const ms = performance.now() - start;
  const batch = scene.children.find(m => m.isBatchedMesh);
  // Only measure this batch. The street, other passes and the ordinary sedan have separate draws.
  const stage = new THREE.Scene();
  stage.add(batch);
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2');
  const get = gl.getExtension.bind(gl);
  if (disable) gl.getExtension = name => name === 'WEBGL_multi_draw' ? null : get(name);
  const renderer = new THREE.WebGLRenderer({canvas, context:gl});
  const multi = renderer.extensions.has('WEBGL_multi_draw');
  check(!disable || !multi, 'fallback not forced');
  const camera = new THREE.PerspectiveCamera(60, 2, .1, 100);
  camera.position.set(0, 6, 20);
  camera.lookAt(0, 0, 0);
  v.eye = camera.position;
  const rows = [];
  function draw(n, hidden = 0) {
    v.update(0, {throttle:0, steer:0});
    check(v.heroStats().used.length === n, 'pool ' + n);
    renderer.render(stage, camera);
    const {calls, triangles} = renderer.info.render;
    const visible = (n - hidden) * 5;
    check(calls === (multi && visible ? 1 : visible), 'draws ' + calls + ' for ' + n);
    check((triangles > 0) === !!visible && gl.getError() === gl.NO_ERROR, 'batch render');
    rows.push([n, hidden, calls, triangles]);
  }
  draw(0);
  const types = Object.keys(HERO);
  for (let i = 0; i < 10; i++) {
    v.addCar((i%5 - 2)*3.2, i < 5 ? 0 : -7, 0, v.PAINTS[i%5], {type:types[i%5]});
    if (i === 4) draw(5);
  }
  draw(10);
  const m = new THREE.Matrix4(), p = new THREE.Vector3();
  const size = id => batch.getBoundingBoxAt(batch.getGeometryIdAt(id), new THREE.Box3()).getSize(p).z;
  for (const c of v.cars) {
    const {body, wheels} = c.hero;
    const color = batch.getColorAt(body, new THREE.Color());
    check(color.getHex() === new THREE.Color(c.color).getHex(), 'paint ' + c.type);
    check(c.ki === null || !batch.getVisibleAt(c.ki), 'duplicate everyday car');
    if (c.ki !== null) check(Math.abs(size(c.ki) - size(body)) < .001, 'length ' + c.type);
    wheels.forEach((wheel, k) => {
      const [x,y,z] = HERO[c.type].wheelAt[k];
      batch.getMatrixAt(wheel, m);
      check(p.setFromMatrixPosition(m).distanceTo(new THREE.Vector3(c.x+x,y,c.z+z)) < 1e-5, 'hub');
      batch.getBoundingBoxAt(batch.getGeometryIdAt(wheel), new THREE.Box3()).getCenter(p);
      check(p.length() < .01, 'wheel template shifted');
    });
  }
  const car = v.cars.find(c => c.type === 'wedge');
  // B-001 (lead's decision): the everyday model is A6's mid(id), not a copy of the close-up, so check that it has the
  // close-up's shape (footprint and height within 3 %) instead of matching the fixed wheels vertex for vertex.
  const range = id => batch.getGeometryRangeAt(batch.getGeometryIdAt(id));
  const box = id => batch.getBoundingBoxAt(batch.getGeometryIdAt(id), new THREE.Box3());
  const ev = box(car.ki), cu = box(car.hero.body);
  car.hero.wheels.forEach(id => { const w = box(id), [x, y, z] = HERO.wedge.wheelAt[car.hero.wheels.indexOf(id)]; cu.union(w.translate(new THREE.Vector3(x, y, z))); });
  for (const k of ['x', 'y', 'z']) check(Math.abs((ev.max[k] - ev.min[k]) / (cu.max[k] - cu.min[k]) - 1) < 0.03, 'everyday shape ' + k);
  car.driven = v.firstPerson = true;
  draw(10, 1);
  const parts = [car.hero.body, ...car.hero.wheels];
  check(parts.every(id => !batch.getVisibleAt(id)) && !batch.getVisibleAt(car.ki), 'cockpit');
  v.firstPerson = false;
  draw(10);
  check(parts.every(id => batch.getVisibleAt(id)), 'return from cockpit');
  // Exercise every registered type on the GPU, including types beyond the original five-car row.
  // A single isolated car also keeps a bus's larger footprint from moving neighbouring test cars.
  for (const c of v.cars) { c.off = true; c.driven = false; }
  const solo = v.cars[0];
  Object.assign(solo, {off:false, x:0, z:0});
  for (const id of types) {
    v.setType(solo, id);
    draw(1);
    const body = range(solo.hero.body), wheel = range(solo.hero.wheels[0]);
    check(renderer.info.render.triangles === (body.vertexCount + 4 * wheel.vertexCount) / 3, 'hero triangles ' + id);
    if (solo.model) check(!batch.getVisibleAt(solo.ki), 'duplicate everyday ' + id);
  }
  renderer.dispose();
  return {ms, calls, types, multi, rows};
}"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--baseline', action='store_true')
    args = parser.parse_args()
    js = subprocess.check_output(['node', '--input-type=module', '-e', BUNDLE], cwd=ROOT, text=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS, executable_path=CHROME if Path(CHROME).exists() else None)
        errors = []
        results = []
        for disable in (False, True):
            times = []
            for _ in range(3):
                page = browser.new_page()
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.add_script_tag(content=js)
                result = page.evaluate(CHECK, disable)
                page.close()
                assert not errors, errors
                if not args.baseline:
                    expected = {f'{kind}.{factory}' for kind in result['types'] for factory in ('body', 'wheel')}
                    assert set(result['calls']) == expected and set(result['calls'].values()) == {1}, result
                times.append(result['ms'])
            print('multiDraw', result['multi'], 'createVehicles ms', times, 'median', median(times))
            print('factories', result['calls'], 'used/hidden/calls/tris', result['rows'])
            results.append([row[-1] for row in result['rows']])
        assert results[0] == results[1] and results[0][2] == 2*results[0][1], results
        browser.close()


if __name__ == '__main__':
    main()
