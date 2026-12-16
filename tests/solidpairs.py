"""Compare vehicle updates step by step against an ordered full scan. Run after npm install."""
from pathlib import Path
import subprocess

from common import ARGS, CHROME, ROOT, sync_playwright

# Substitute just the candidate selector in a test bundle. Both paths execute the real vehicle
# update, including wall response, furniture, vehicle pairs and callbacks. No production toggles.
BUNDLE = r"""
import { build } from 'esbuild';
import { bakeModels } from './tools/bake-models.mjs';
const result = await build({
  stdin: {resolveDir:process.cwd(), contents:`
    import {Scene} from 'three';
    import {createVehicles} from './src/vehicles/vehicles.js';
    import {makeLayout} from './src/world/layout.js';
    import {pushOut, pushOutSolids, rng} from './src/core/util.js';
    window.fixture = {Scene, createVehicles, makeLayout, pushOut, pushOutSolids, rng};
  `},
  bundle:true, write:false, plugins:[{name:'collision-test', setup(b) {
    b.onResolve({filter:/^kits:models$/}, () => ({path:'models',namespace:'kits'}));
    b.onLoad({filter:/.*/,namespace:'kits'}, () => ({contents:bakeModels(),loader:'binary'}));
    b.onResolve({filter:/core\/util\.js$/}, a => {
      if (/[\\/]vehicles[\\/]vehicles\.js$/.test(a.importer)) return {path:'selector',namespace:'checks'};
    });
    b.onLoad({filter:/.*/,namespace:'checks'}, () => ({resolveDir:process.cwd(), contents:`
      export * from './src/core/util.js';
      import {nextSolidIndex as indexed} from './src/core/util.js';
      export function nextSolidIndex(solids, p, r, after = -1) {
        if (window.scan) return after+1 < solids.length ? after+1 : -1;
        return indexed(solids, p, r, after);
      }
    `}));
  }}]
});
process.stdout.write(result.outputFiles[0].text);
"""

CHECK = """() => {
  const {Scene, createVehicles, makeLayout, pushOut, pushOutSolids, rng} = fixture;
  const layout = makeLayout();
  const box = (x0,x1,z0,z1,h=12) => ({x0,x1,z0,z1,h});
  const remote = layout.solids.filter(b => b.x1 < -100 || b.x0 > 100 || b.z0 > 100);
  const cases = [
    ['corner', [box(1,5,-10,10), box(-10,10,2,4)], [['sedan',0,0,9,12,0]]],
    ['long bus', [box(-20,20,5,6)], [['bus',0,0,0,11,0]]],
    // The first push from inside the wide box reaches x=17.5. The next box is in a new cell.
    ['cross cell', [box(6,16.5,-5,5), box(18,22,-5,5)], [['sedan',14,0,-7,0,0]]],
    ['negative cell', [box(-20,-16,-30,30)], [['coupe',-15.1,0,-10,0,0]]],
    ['bridge height', [box(-392,-386,49,60,9.49), box(-392,-388,49,60,9.5)],
      [['sedan',-387,53,-12,0,-Math.PI/2]], 9.5],
    ['pair', [box(-4,-1,-15,15)], [['sedan',0,0,-10,0,0], ['taxi',1.7,0,-14,0,0]]],
    ['city', layout.solids, [['bus',-10,67,3,-19,0], ['coupe',-14,50,0,9,0]]],
  ];
  function run([name, walls, cars, y=0], scan) {
    window.scan = scan;
    Math.random = rng(23);
    let candidates = 0;
    const events = [], steps = [];
    const solids = (name === 'city' ? walls : walls.concat(remote)).map(b => ({
      ...b, get h() { candidates++; return b.h; }
    }));
    const props = {collide(p,r,h,c) {
      events.push(['prop',c.idx,p.x,p.z,r,h]);
      return 0;
    }};
    const audio = {thud: volume => events.push(['thud',volume])};
    const v = createVehicles(new Scene(), {parking:[], bikes:[], solids, props, surf:{at:()=>y}}, {}, audio);
    for (const [type,x,z,vx,vz,yaw] of cars) {
      v.addCar(x,z,yaw,'#ffbbcc',{type,y,vx,vz});
    }
    // Vehicle model UUIDs also consume random numbers. Keep pair spin independent of model builds.
    Math.random = rng(42);
    v.onImpact = (a,k,b) => events.push(['impact',a.idx,k,b?.idx]);
    v.onCollide = (a,b,k) => events.push(['pair',a.idx,b.idx,k]);
    for (let frame = 0; frame < 30; frame++) {
      v.update(1/30, {});
      const state = v.cars.map(c => [c.x,c.y,c.z,c.vx,c.vy,c.vz,c.yaw,c.spin,c.impact]);
      if (!state.flat().every(Number.isFinite)) throw Error(name + ' invalid state');
      steps.push([state,events.splice(0)]);
    }
    return {steps,candidates};
  }
  const totals = {};
  for (const test of cases) {
    const [name] = test, ref = run(test,true), actual = run(test,false);
    ref.steps.forEach((step,i) => {
      if (JSON.stringify(step) !== JSON.stringify(actual.steps[i])) throw Error(name+' frame '+i);
    });
    const callbacks = ref.steps.flatMap(s => s[1]).map(e => e[0]);
    if (name !== 'city' && !callbacks.includes('impact')) throw Error(name+' missed impact');
    if (name === 'pair' && !callbacks.includes('pair')) throw Error('missed pair');
    if (actual.candidates >= ref.candidates) throw Error(name+' no reduction');
    totals[name] = [ref.candidates,actual.candidates];
  }
  // The same selector drives the on-foot two-pass push. Exercise the real town and unbounded boxes.
  const random = rng(42), boxes = [...layout.solids,box(-Infinity,-40,30,36)];
  for (let i=0; i<1000; i++) {
    const b = layout.solids[i % layout.solids.length];
    const p = {x:b.x0 + random()*4-2, z:b.z1 + random()*4-2}, q = {...p};
    for (let n=0; n<2; n++) for (const wall of boxes) pushOut(p,.6,wall);
    pushOutSolids(q,.6,boxes,2);
    if (p.x !== q.x || p.z !== q.z) throw Error('two-pass mismatch ' + i);
  }
  return totals;
}"""

if __name__ == '__main__':
    js = subprocess.check_output(['node', '--input-type=module', '-e', BUNDLE], cwd=ROOT, text=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS, executable_path=CHROME if Path(CHROME).exists() else None)
        page = browser.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.add_script_tag(content=js)
        results = page.evaluate(CHECK)
        browser.close()
        assert not errors, errors
        for name, (before, after) in results.items():
            print('PASS', name, '30 steps, candidates', before, '->', after)
        print('PASS 1000 two-pass pushes, no page errors')
