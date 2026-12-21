"""Protect hero-car geometry, allocation, fleet visibility, and vehicle collision parity."""
import argparse
import json
import math
import subprocess
import sys
from pathlib import Path
from statistics import median

from common import ARGS, CHROME, ROOT as FLEET_ROOT, run_cases, sync_playwright


# Hero-car geometry, mesh pool and built-game integration
ROOT = Path(__file__).resolve().parents[1]

NODE_CHECK = r"""
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {HERO, HERO_N, HERO_R, heroTemplate, createHeroLayer} from './src/vehicles/heroCars.js';
import * as A1 from './src/vehicles/heroCarModels2.js';
import {VTYPES} from './src/vehicles/types.js';
const cases=[], specs={}, templates={};
const run=(name,fn)=>{try{fn();cases.push([name,true,'']);}catch(e){cases.push([name,false,e.message]);}};
const added=['hatch','pickup','suv','van','delivery','icecream','bus','garbage','ambulance'];
run('registry: original five plus nine A1 types; no patrol or metadata',()=>{
  assert.deepEqual(Object.keys(HERO).sort(),['sedan','coupe','muscle','taxi','wedge',...added].sort());
  assert.equal(HERO_N,10);
});
for(const [id,H] of Object.entries(HERO)) {
  const t=templates[id]=heroTemplate(id), bb=t.body.boundingBox;
  specs[id]={hubs:H.wheelAt,length:t.length,width:t.width,min:bb.min.toArray(),max:bb.max.toArray(),
    body:t.body.attributes.position.count,wheel:t.wheel.attributes.position.count,
    painted:Array.from(t.body.attributes.aFlag.array).filter(f=>f===1).length};
  run(id+': finite geometry, paint masks, roof inserts, wheel contact and size',()=>{
    for(const g of [t.body,t.wheel]) {
      assert.equal(g.index,null);
      for(const name of ['position','normal','color','aFlag']) {
        assert.equal(g.attributes[name].count,g.attributes.position.count);
        assert.ok(Array.from(g.attributes[name].array).every(Number.isFinite));
      }
      const {color,aFlag}=g.attributes;
      for(let i=0;i<color.count;i++) assert.equal(aFlag.getX(i),+(color.getX(i)===1 && color.getY(i)===1 && color.getZ(i)===1));
    }
    assert.ok(specs[id].painted>0 && specs[id].painted<specs[id].body);
    t.wheel.computeBoundingBox();
    for(const [,y] of H.wheelAt) assert.ok(Math.abs(t.wheel.boundingBox.min.y+y)<.001);
    if(added.includes(id)) {
      assert.ok(Math.abs(VTYPES[id].len-t.length)<.001);
      assert.ok(Math.abs(VTYPES[id].w-t.width)<.001);
      const body=A1[id].body(),glow=A1[id].glow(),p=glow.attributes.position;
      let top=0;
      for(let i=0;i<p.count;i+=3) if((p.getY(i)+p.getY(i+1)+p.getY(i+2))/3>1.5) top+=3;
      assert.equal(specs[id].body,body.attributes.position.count+top,'roof inserts');
      body.dispose();glow.dispose();
    }
  });
}
const vertices=Object.values(templates).reduce((n,t)=>n+t.body.attributes.position.count+t.wheel.attributes.position.count,0);
const batch=new THREE.BatchedMesh(HERO_N*5,vertices,0,new THREE.MeshBasicMaterial({vertexColors:true}));
const layer=createHeroLayer(batch,templates),eye={x:0,z:0},eligible=c=>!c.off && !c.police;
const matrix=new THREE.Matrix4(),pos=new THREE.Vector3(),color=new THREE.Vector4();
for(const [id,H] of Object.entries(HERO)) run(id+': rolling, front-only steering, paint and release',()=>{
  layer.clear();const c={type:id,x:2,z:3,yaw:0};layer.assign([c],eye,eligible);assert.ok(c.hero);
  const slot=c.hero;
  layer.place(c,new THREE.Matrix4().makeTranslation(2,0,3),new THREE.Color('#36bf8e'),.6,9,1,.1,true);
  assert.ok(c.wheelA>0 && c.steerV>.1);
  assert.ok(Math.abs(batch.getColorAt(slot.body,color).w-.6)<1e-6);
  slot.wheels.forEach((w,k)=>{
    batch.getMatrixAt(w,matrix);pos.setFromMatrixPosition(matrix);
    assert.ok(pos.distanceTo(new THREE.Vector3(H.wheelAt[k][0]+2,H.wheelAt[k][1],H.wheelAt[k][2]+3))<1e-5);
    assert.ok(Math.abs(matrix.elements[6])>.01,'wheel must roll');
    assert.ok(k<2 ? Math.abs(matrix.elements[2])>.1 : Math.abs(matrix.elements[2])<1e-6,'front axle must steer alone');
    batch.getColorAt(w,color);assert.deepEqual(color.toArray().slice(0,3),[1,1,1]);
  });
  c.x=HERO_R+5;layer.assign([c],eye,eligible);assert.equal(c.hero,null);
  assert.ok([slot.body,...slot.wheels].every(i=>!batch.getVisibleAt(i)));
});
run('mixed full pool: each A1 newcomer replaces an incumbent without allocating slots',()=>{
  const types=Object.keys(HERO);
  for(const type of added) {
    layer.clear();
    const cars=Array.from({length:HERO_N},(_,i)=>({type:types[i%types.length],x:28*Math.cos(i*2*Math.PI/HERO_N),z:28*Math.sin(i*2*Math.PI/HERO_N),yaw:0}));
    layer.assign(cars,eye,eligible);assert.equal(layer.stats().used.length,HERO_N);
    const newcomer={type,x:2,z:0,yaw:0};cars.push(newcomer);layer.assign(cars,eye,eligible);
    assert.ok(newcomer.hero);assert.equal(cars.filter(c=>c.hero).length,HERO_N);
    assert.equal(batch.instanceCount,HERO_N*5);
    layer.assign(cars,null,eligible);assert.ok(cars.every(c=>!c.hero));
  }
});
batch.dispose();batch.material.dispose();
console.log(JSON.stringify({cases,specs,cap:HERO_N,r:HERO_R,vertices}));
"""

BROWSER_CHECK = r"""({specs,cap,r})=>{
  const g=__neon,v=g.vehicles,results=[];
  const check=(condition,msg)=>{if(!condition) throw Error(msg);};
  const run=(name,fn)=>{try{fn();results.push([name,true,'']);}catch(e){results.push([name,false,e.message]);}};
  const batch=g.scene.children.find(m=>m.isBatchedMesh && m.material.customProgramCacheKey()==='vehicle-kit');
  check(batch,'vehicle batch missing');
  // Bind the actual dent texture without adding a production debug hook.
  const sh={uniforms:{},vertexShader:'#include <begin_vertex>\n#include <color_vertex>',fragmentShader:'#include <opaque_fragment>'};
  batch.material.onBeforeCompile(sh,g.renderer);
  const dents=sh.uniforms.uDentTex.value.image.data;
  const rgba=id=>batch.getColorAt(id,{fromArray:(a,i)=>Array.from(a.slice(i,i+4))});
  const near=(a,b)=>Math.abs(a-b)<1e-4;
  const tick=(dt=0,steer=0)=>v.update(dt,{throttle:0,steer,hand:false},{yaw:0,pitch:0},g.player);
  const origin={x:g.player.pos.x,z:g.player.pos.z},m=g.camera.matrix.clone();
  const candidates=v.cars.filter(c=>c.kind==='car' && !c.police);
  check(candidates.length>=cap+1,'not enough distinct test cars');
  const saved=v.cars.map(c=>({...c,hero:null,off:c.off,ai:c.ai})),savedEye=v.eye,savedFirstPerson=v.firstPerson,savedNeon=v.neon;
  try {
  // One evaluate call: no traffic manager or damage timer interleaves these steps.
  for(const c of v.cars) {c.off=true;c.driven=false;}
  v.firstPerson=false;v.setNeon(false);v.eye={...origin};tick();
  const prepare=(c,id,x,z)=>{
    v.setType(c,id);
    // A rail AI skips physics; test the render/steering state at exact positions.
    Object.assign(c,{off:false,x,z,y:0,yaw:0,tx:0,tz:0,vx:0,vz:0,vy:0,spin:0,driven:false,wheelA:0,steerV:0,ai:{}});
  };
  const c=candidates[0];
  for(const [id,spec] of Object.entries(specs)) {
    v.eye={...origin};prepare(c,id,origin.x+5,origin.z);tick();
    run(id+': gets a close-up and hides its everyday model',()=>{
      check(c.hero && c.hero.type===id,'no matching hero');
      check(batch.getVisibleAt(c.hero.body) && c.hero.wheels.every(i=>batch.getVisibleAt(i)),'hidden hero');
      check(!c.model || !batch.getVisibleAt(c.ki),'duplicate everyday model');
      check(batch.getGeometryRangeAt(batch.getGeometryIdAt(c.hero.body)).vertexCount===spec.body,'wrong body geometry');
    });
    if(!c.hero) {c.off=true;tick();continue;}
    run(id+': default paint, repaint and fixed livery mask',()=>{
      const expected=batch.material.color.clone().set(c.color).toArray();
      check(rgba(c.hero.body).slice(0,3).every((x,i)=>near(x,expected[i])),'default paint');
      if(id==='taxi') check(c.color.toLowerCase()!=='#ffffff','taxi lost yellow');
      v.paint(c,'#36bf8e');tick();
      const painted=batch.material.color.clone().set('#36bf8e').toArray();
      check(rgba(c.hero.body).slice(0,3).every((x,i)=>near(x,painted[i])),'repaint');
      const range=batch.getGeometryRangeAt(batch.getGeometryIdAt(c.hero.body)),flags=batch.geometry.attributes.aFlag;
      let n=0;for(let i=range.vertexStart;i<range.vertexStart+range.vertexCount;i++) n+=flags.getX(i)===1;
      check(n===spec.painted && n<spec.body,'livery/paint mask');
    });
    run(id+': four rolling wheels, only front steering, correct hubs',()=>{
      c.driven=true;c.vz=9;tick(.1,1);check(c.wheelA>0 && c.steerV>.1,'motion state');
      c.hero.wheels.forEach((w,k)=>{
        batch.getMatrixAt(w,m);const e=m.elements,p=spec.hubs[k];
        check(near(e[12],c.x+p[0]) && near(e[13],p[1]) && near(e[14],c.z+p[2]),'hub '+k);
        check(Math.abs(e[6])>.01,'not rolling '+k);
        check(k<2 ? Math.abs(e[2])>.1 : Math.abs(e[2])<1e-6,'steering axle '+k);
        check(rgba(w).slice(0,3).every(x=>near(x,1)),'paint leaked onto wheel');
      });
      const a=c.wheelA;c.vz=-9;tick(.05,-1);check(c.wheelA<a,'reverse rolling');
    });
    c.driven=false;c.vz=0;
    run(id+': dents and charring reach the body, never the wheels',()=>{
      g.damage.hit(c,c.maxHp*.45,'world');tick();
      check(c.dent>0 && near(dents[c.hero.body*4],c.dent),'hero dent');
      check(near(dents[c.hero.body*4+1],Math.max(-spec.min[2],spec.max[2])) && near(dents[c.hero.body*4+2],spec.max[1]),'hero dent dimensions');
      check(c.hero.wheels.every(w=>dents[w*4]===0),'dented wheels');
      check(near(rgba(c.hero.body)[3],1-c.char*.8),'char alpha');
      check(sh.vertexShader.includes('transformed += dentOffset') && sh.vertexShader.includes('texelFetch(uDentTex'),'dent shader hook');
    });
    run(id+': swaps back preserving paint, dents and size; repairs on return',()=>{
      const old=c.hero,color=rgba(old.body);v.eye={x:c.x+r+8,z:c.z};tick();
      check(!c.hero && [old.body,...old.wheels].every(i=>!batch.getVisibleAt(i)),'hero not released');
      if(c.model) {
        check(!c.lod && batch.getVisibleAt(c.ki),'everyday model not restored');
        check(near(dents[c.ki*4],c.dent),'everyday dent');
        check(rgba(c.ki).every((x,i)=>near(x,color[i])),'paint/char changed on swap');
        if(spec.width) {
          const range=batch.getGeometryRangeAt(batch.getGeometryIdAt(c.ki)),p=batch.geometry.attributes.position;
          const lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
          for(let i=range.vertexStart;i<range.vertexStart+range.vertexCount;i++) for(const [k,x] of [p.getX(i),p.getZ(i)].entries()) {lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x);}
          check(near(lo[0],spec.min[0]) && near(hi[0],spec.max[0]) && near(lo[1],spec.min[2]) && near(hi[1],spec.max[2]),'everyday footprint');
          check(Math.abs(c.spec.len-spec.length)<.001 && Math.abs(c.spec.w-spec.width)<.001,'collision size');
        }
      }
      v.eye={...origin};tick();check(c.hero && near(dents[c.hero.body*4],c.dent),'dent lost on return');
      g.damage.repair(c);tick();check(dents[c.hero.body*4]===0 && (!c.model || dents[c.ki*4]===0),'repair left dent');
    });
    run(id+': cockpit hides all five parts; returning restores them',()=>{
      c.driven=true;v.firstPerson=true;tick();const parts=[c.hero.body,...c.hero.wheels];
      check(parts.every(i=>!batch.getVisibleAt(i)) && (!c.model || !batch.getVisibleAt(c.ki)),'cockpit');
      v.firstPerson=false;c.driven=false;tick();check(parts.every(i=>batch.getVisibleAt(i)),'cockpit return');
    });
    c.off=true;tick();
  }
  run('mixed pool cap, closer newcomer and clean slot reuse',()=>{
    const types=Object.keys(specs),ring=candidates.slice(0,cap),newcomer=candidates[cap];v.eye={...origin};
    ring.forEach((car,i)=>prepare(car,types[(i+5)%types.length],origin.x+28*Math.cos(i*2*Math.PI/cap),origin.z+28*Math.sin(i*2*Math.PI/cap)));
    tick();check(v.heroStats().used.length===cap,'pool not full');
    for(const car of ring) g.damage.hit(car,car.maxHp*.45,'world');tick();
    for(const id of Object.keys(specs).filter(id=>specs[id].width)) {
      prepare(newcomer,id,origin.x+2,origin.z+2);tick();
      check(newcomer.hero && v.heroStats().used.length===cap,'closer newcomer '+id);
      check(dents[newcomer.hero.body*4]===0 && near(rgba(newcomer.hero.body)[3],1),'stale slot damage '+id);
    }
    check(v.heroStats().cap===cap && new Set(v.cars.filter(c=>c.hero).map(c=>c.hero.body)).size===cap,'duplicate slots');
    const count=batch.instanceCount;tick();check(batch.instanceCount===count,'per-frame allocation');
    for(const car of ring) car.off=true;newcomer.off=true;tick();check(v.heroStats().used.length===0,'off cars keep slots');
  });
  run('patrol cars stay out even when nearby with an A1 type',()=>{
    const patrol=v.cars.find(car=>car.police);check(patrol,'no patrol car');
    for(const id of ['sedan',...Object.keys(specs).filter(id=>specs[id].width)]) {
      prepare(patrol,id,origin.x+1,origin.z);tick();check(!patrol.hero,'patrol hero '+id);
    }
    patrol.off=true;tick();
  });
  run('missing eye clears the pool',()=>{
    prepare(c,'ambulance',origin.x+2,origin.z);v.eye={...origin};tick();check(c.hero,'setup');
    v.eye=null;tick();check(!c.hero && v.heroStats().used.length===0,'clear');
  });
  return results;
  } finally {
    // Restore the fleet before the next animation frame can see the temporary rail AI records.
    for(const c of v.cars) {c.off=true;c.driven=false;}
    v.firstPerson=false;tick();
    v.cars.forEach((c,i)=>{
      v.setType(c,saved[i].type,saved[i].color);
      Object.assign(c,saved[i],{ki:c.ki,hero:null});v.retint(c);
    });
    v.eye=savedEye;v.firstPerson=savedFirstPerson;v.setNeon(savedNeon);tick();
  }
}"""


def hero_models_case(argv):
    data = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', NODE_CHECK], cwd=ROOT, text=True))
    results = data['cases']
    if '--node-only' not in argv:
        from common import boot, sync_playwright
        with sync_playwright() as p:
            browser, page, errors = boot(p, 1100, 560)
            try:
                results.extend(page.evaluate(BROWSER_CHECK, data))
                results.append(['no page errors', not errors, str(errors[:3])])
            finally:
                browser.close()
    for name, passed, detail in results:
        print(('PASS ' if passed else 'FAIL ') + name, detail, flush=True)
    passed = sum(passed for _, passed, _ in results)
    print(f'{passed}/{len(results)} passed')
    return 0 if passed == len(results) else 1


# Vehicle factory allocation with and without multi-draw
# Bundle the real vehicle module so tests can spy on factories without production debug hooks.
ALLOCATION_BUNDLE = """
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

ALLOCATION_CHECK = """disable => {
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
  // Keep the fleet scene's render callback, which creates and updates the
  // production fallback. Hide the unrelated meshes it created at startup.
  for (const mesh of scene.children) if (mesh !== batch) mesh.visible = false;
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
    renderer.render(scene, camera);
    const {calls, triangles} = renderer.info.render;
    const visible = (n - hidden) * 5;
    check(calls === (visible ? 1 : 0), 'draws ' + calls + ' for ' + n);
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


def allocation_case(argv):
    parser = argparse.ArgumentParser()
    parser.add_argument('--baseline', action='store_true')
    args = parser.parse_args(argv)
    js = subprocess.check_output(['node', '--input-type=module', '-e', ALLOCATION_BUNDLE], cwd=FLEET_ROOT, text=True)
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
                result = page.evaluate(ALLOCATION_CHECK, disable)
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


# Live and fixed car visibility on Low and High
VIEWS = {
    'old-town': ([-10, 0, 67], [-10, 2.5, 67, -14, 1, 51], math.pi / 2),
    'causeway': ([-390, 9.5, 58], [-390, 14, 58, -440, 6, 57], -math.pi / 2),
    'solano-key': ([-485, 0, 57], [-485, 2.5, 57, -390, 9.5, 53], math.pi / 2),
}

PREPARE = """async ({pos, shot, yaw, mode, level}) => {
    const g = __neon, d = g.debug;
    if (g.quality.level !== level) throw Error('wrong startup quality');
    g.adaptive.enabled = false; g.adaptive.set(1);
    document.getElementById('go').click();
    for (let i = 0; i < 12; i++) { await new Promise(requestAnimationFrame); d.skip(); }
    g.env.speed = 0; d.time(18.5); g.env.setWeather('clear');
    Object.assign(g.env.w, {cloud:.12, rain:0, fog:0}); g.env.wet = 0;
    if (g.vehicle || g.inside) throw Error('expected courier outdoors on foot');
    while (g.cam.view.id !== 'third') g.cam.cycleView();
    d.foot(...(mode === 'shot-offset' ? [-10, 0, 67] : pos));
    g.cam.snap(g.player.pos); d.camYaw(yaw);
    d.shot(mode === 'follow' ? null : shot);
    for (let i = 0; i < 30; i++) await new Promise(requestAnimationFrame);
    if (!g.started || g.paused || g.cut.active || document.hidden) throw Error('not in live play');
    if (!d.carRecordStart || !g.vehicles.carVisual) throw Error('recorder/source instrumentation missing');
    return {camera:g.camera.position.toArray(), player:g.player.pos.toArray(), view:g.cam.view.id};
}"""

# Disposable page, one synchronous evaluate: no traffic or rAF can interleave the fixed-distance sweep.
SWAPS = """() => {
    const g = __neon, v = g.vehicles, results = [];
    const ids = ['sedan','coupe','wedge','muscle','taxi','hatch','pickup','suv','van','delivery','icecream','bus','garbage','ambulance'];
    const c = v.cars.find(c => c.kind === 'car' && !c.police);
    for (const car of v.cars) { car.off = true; car.driven = false; }
    v.firstPerson = false; v.eye = g.camera.position;
    const tick = () => v.update(0, {throttle:0,steer:0,hand:false}, g.cam, g.player);
    tick();
    const R = g.quality.high ? 90 : 55;
    const at = distance => {
        g.debug.shot([c.x, 2.5, c.z + distance, c.x, 1, c.z]); tick();
        const visual = v.carVisual(c);
        return {distance, model:visual.model, hero:!!c.hero, lod:!!c.lod, type:c.type};
    };
    const bounds = () => {
        const {mesh,parts} = v.carVisual(c);
        mesh.geometry.computeBoundingBox();
        const box = mesh.geometry.boundingBox.clone().makeEmpty(), tmp = box.clone(), matrix = g.camera.matrix.clone();
        for (const index of parts) {
            mesh.getBoundingBoxAt(mesh.getGeometryIdAt(index), tmp);
            mesh.getMatrixAt(index, matrix); box.union(tmp.applyMatrix4(matrix));
        }
        return {min:box.min.toArray(), max:box.max.toArray()};
    };
    const transitions = rows => rows.slice(1).reduce((n,r,i) => {
        n.hero += +(r.hero !== rows[i].hero); n.lod += +(r.lod !== rows[i].lod);
        n.model += +(r.model !== rows[i].model); return n;
    }, {hero:0,lod:0,model:0});
    for (const id of ids) {
        c.off = true; tick(); v.setType(c,id,'#36bf8e');
        Object.assign(c,{off:false,x:-10,z:67,y:0,yaw:0,tx:0,tz:0,vx:0,vz:0,vy:0,air:false,ai:null,dent:.3});
        const sources = []; c._carTrace = (cause,fields,detail) => sources.push({cause,fields,detail});
        const inward = [], outward = [];
        for (let d=R+20; d>=5; d--) inward.push(at(d));
        const heroBox = bounds();
        for (let d=5; d<=R+20; d++) outward.push(at(d));
        // Re-enter mid distance from far: cross the LOD promotion band but not hero acquisition.
        at(40); const midBox = bounds(), visual = v.carVisual(c), mesh = visual.mesh;
        const range = mesh.getGeometryRangeAt(mesh.getGeometryIdAt(visual.index));
        const {color,aFlag} = mesh.geometry.attributes;
        let paint = 0, maskOK = true;
        for (let i=range.vertexStart; i<range.vertexStart+range.vertexCount; i++) {
            const white = +(color.getX(i)===1 && color.getY(i)===1 && color.getZ(i)===1);
            paint += white; maskOK &&= aFlag.getX(i)===white;
        }
        const shader={uniforms:{},vertexShader:'#include <begin_vertex>\\n#include <color_vertex>',fragmentShader:'#include <opaque_fragment>'};
        mesh.material.onBeforeCompile(shader,g.renderer);
        const dents=shader.uniforms.uDentTex.value.image.data;
        const rgba=index=>mesh.getColorAt(index,{fromArray:(a,i)=>Array.from(a.slice(i,i+4))});
        const midPaint=rgba(visual.index), expected=mesh.material.color.clone().set(c.color).toArray();
        const midDent=dents[visual.index*4]; at(5); const heroDent=dents[c.hero.body*4], heroPaint=rgba(c.hero.body);
        const paintOK=expected.every((x,i)=>Math.abs(midPaint[i]-x)<1e-5 && Math.abs(heroPaint[i]-x)<1e-5);
        const hover = [];
        // Test both history states, around nominal HERO_R and the nominal LOD threshold.
        for (const [initial, boundary] of [[5,34],[45,34],[40,R],[R+20,R]]) {
            at(initial); const rows=[at(boundary)];
            for (let i=0;i<80;i++) rows.push(at(boundary+(i%2 ? .5 : -.5)));
            hover.push(transitions(rows));
        }
        const bboxError=Math.max(...[0,1,2].map(i => Math.abs((midBox.max[i]-midBox.min[i])/(heroBox.max[i]-heroBox.min[i])-1)));
        const a=transitions(inward), b=transitions(outward);
        const stable=[a,b].every(n=>n.hero===1 && n.lod===1 && n.model===2) && hover.every(n=>n.model===0 && n.hero===0 && n.lod===0);
        const ok=stable && [...inward,...outward].every(r=>r.type===id) && bboxError<=.02 && maskOK && paintOK && paint>0 && paint<range.vertexCount && Math.abs(midDent-.3)<1e-5 && Math.abs(heroDent-.3)<1e-5;
        results.push({id,ok,inward:a,outward:b,hover,bboxError,midBox,heroBox,paint,maskOK,paintOK,midDent,heroDent,sources,rows:[...inward,...outward]});
        delete c._carTrace;
    }
    return {results,passed:results.filter(r=>r.ok).length,failed:results.filter(r=>!r.ok).length};
}"""

# Fixed GAME time avoids the 6-12 game seconds covered by a 60 s software-renderer recording.
FLEET = """() => {
    const g=__neon, v=g.vehicles, fleet=v.cars.filter(c=>c.traffic), samples=[];
    let recycled=0;
    for (const c of fleet) c._carTrace=(cause,fields,detail)=>{if(detail==='place') recycled++;};
    const views=[[-10,0,67,-14,1,51],[-485,0,57,-390,9.5,53],[-485,0,57,-600,1,53]];
    for(let frame=0;frame<=240*30;frame++) {
        const t=frame/30, phase=t<60?0:t<150?1:2;
        if(frame===0 || frame===60*30 || frame===150*30) {
            const p=views[phase]; g.debug.foot(p[0],p[1],p[2]);
            g.debug.shot([p[0],p[1]+2.5,p[2],p[3],p[4],p[5]]);
        }
        g.grid.clear(); for(const c of v.cars) if(!c.off) g.grid.add(c);
        g.traffic.update(1/30,t);
        v.update(1/30,{throttle:0,steer:0,hand:false},g.cam,g.player);
        if(frame%150===0) {
            const near=fleet.filter(c=>!c.off && c.ai && Math.hypot(c.x-g.player.pos.x,c.z-g.player.pos.z)<=300);
            samples.push({t,phase,near:near.length,moving:near.filter(c=>Math.hypot(c.vx,c.vz)>.5).length,active:fleet.filter(c=>!c.off&&c.ai).length,recycled});
        }
    }
    // Controlled probes AFTER population sampling, so forced relocation cannot improve the population score.
    const c=fleet.find(c=>!c.off && c.ai && !c.driven), dir=g.player.pos.clone();
    g.camera.getWorldDirection(dir); dir.y=0; dir.normalize();
    Object.assign(c,{x:g.camera.position.x+dir.x*100,z:g.camera.position.z+dir.z*100,y:0});
    const visibleRejected=!g.traffic.place(c,80,true);
    Object.assign(c,{x:g.camera.position.x-dir.x*500,z:g.camera.position.z-dir.z*500,y:0});
    let hiddenRecycled=false;
    for(let i=0;i<100 && !hiddenRecycled;i++) hiddenRecycled=g.traffic.place(c,80,true);
    for(const c of fleet) delete c._carTrace;
    const mean=rows=>rows.reduce((n,r)=>n+r.moving,0)/rows.length;
    const early=mean(samples.filter(r=>r.t>=90&&r.t<150)), late=mean(samples.filter(r=>r.t>=180));
    return {samples,visibleRejected,hiddenRecycled,early,late,recycled,
        ok:visibleRejected&&hiddenRecycled&&early>=2&&late>=Math.max(2,early*.5)};
}"""


def measure(browser, args):
    results, checks = {}, []

    def check(label, passed, detail=''):
        checks.append(bool(passed))
        print(('PASS ' if passed else 'FAIL ') + label + (' ' + detail if detail else ''), flush=True)

    for level in args.tiers:
        for name in args.views:
            for mode in args.modes:
                key = f'{level}/{name}/{mode}'
                # Fresh pages prevent previous view/quality/pool/save state contaminating the next run.
                page = browser.new_page(viewport={'width': 960, 'height': 540})
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.add_init_script(f"localStorage.clear(); localStorage.setItem('neon-coast-gfx', '{level}')")
                page.add_init_script("""(() => {
                    let state = %d;
                    Math.random = () => ((state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296);
                })()""" % args.seed)
                try:
                    page.goto(args.html.resolve().as_uri() + '?debug&perf')
                    page.wait_for_function("window.__neon?.debug && !document.getElementById('go').disabled && document.getElementById('go').offsetParent !== null", timeout=180000)
                    pos, shot, yaw = VIEWS[name]
                    setup = page.evaluate(PREPARE, dict(pos=pos, shot=shot, yaw=yaw, mode=mode, level=level))
                    if args.scenario != 'live':
                        page.set_default_timeout(300000)
                        report = page.evaluate(SWAPS if args.scenario == 'swaps' else FLEET)
                        results[key] = report
                        if not args.report:
                            check(key + ' ' + args.scenario, report['failed'] == 0 if args.scenario == 'swaps' else report['ok'], json.dumps(report) if args.scenario == 'swaps' and report['failed'] else '')
                        if args.scenario == 'fleet' and args.fleet_baseline:
                            baseline = json.loads(args.fleet_baseline.read_text(encoding='utf-8'))
                            if baseline['seed'] != args.seed or baseline.get('scenario') != 'fleet':
                                raise ValueError('incompatible fleet baseline seed/scenario')
                            old = baseline['results'][key]
                            check(key + ' moving fleet vs baseline', report['late'] >= old['late'] * .75,
                                  f"before={old['late']:.2f} after={report['late']:.2f}")
                        check(key + ' no page errors', errors == [], repr(errors) if errors else '')
                        print(key, args.scenario, json.dumps(report), flush=True)
                        continue
                    page.evaluate('seconds => __neon.debug.carRecordStart({seconds})', args.seconds)
                    # Real input and the normal follow-camera system. Repeated approaches exercise the bands.
                    if mode == 'follow':
                        held = None
                        for segment in range(math.ceil(args.seconds / 5)):
                            if held:
                                page.keyboard.up(held)
                            held = 'KeyW' if segment % 2 == 0 else 'KeyS'
                            page.keyboard.down(held)
                            target = min(args.seconds, (segment + 1) * 5)
                            page.wait_for_function('t => { const s = __neon.debug.carRecordStatus(); return !s.running || s.elapsed >= t; }', arg=target, timeout=180000)
                        page.keyboard.up(held)
                    else:
                        page.wait_for_function('!__neon.debug.carRecordStatus().running', timeout=int(args.seconds * 1000 + 180000))
                    report = page.evaluate('__neon.debug.carRecordStop()')
                    if args.frames:
                        report['frames'] = page.evaluate('__neon.debug.carRecordData().frames')
                    report['setup'] = setup
                    report['errors'] = errors
                    results[key] = report
                    print(key, json.dumps({k: report[k] for k in ('counts', 'sourceCounts', 'frameCount', 'elapsed', 'gameSeconds', 'visibleSamples', 'maxFrameGap')}, sort_keys=True), flush=True)
                    check(key + ' valid recording', report['frameCount'] >= 2 and report['elapsed'] >= args.seconds and report['visibleSamples'] > 0 and report['invalidFrames'] == 0)
                    check(key + ' tagged changes', report['counts']['untagged']['transitions'] == 0)
                    flicker_ok = report['typeChanges'] == 0 and not report['rapidSwaps']
                    detail = f"type changes={report['typeChanges']}, repeated swaps in rolling 10 s={len(report['rapidSwaps'])}"
                    if args.report:
                        print('REPORT ' + key + ' ' + detail, flush=True)
                    else:
                        check(key + ' stable cars', flicker_ok, detail)
                    check(key + ' no page errors', errors == [], repr(errors) if errors else '')
                except Exception as error:
                    check(key + ' harness', False, str(error))
                    results[key] = {'error': str(error), 'pageErrors': errors}
                finally:
                    page.close()
    print(f'{sum(checks)} passed, {len(checks) - sum(checks)} failed', flush=True)
    return {'seconds': args.seconds, 'seed': args.seed, 'scenario': args.scenario, 'reportOnly': args.report,
            'results': results, 'passed': sum(checks), 'failed': len(checks) - sum(checks)}


def visibility_case(argv):
    parser = argparse.ArgumentParser()
    parser.add_argument('--seconds', type=float, default=60)
    parser.add_argument('--report', action='store_true')
    parser.add_argument('--frames', action='store_true')
    parser.add_argument('--out', type=Path)
    parser.add_argument('--html', type=Path, default=Path(FLEET_ROOT) / 'dist/index.html')
    parser.add_argument('--seed', type=int, default=1312)
    parser.add_argument('--scenario', choices=('live', 'swaps', 'fleet'), default='live')
    parser.add_argument('--fleet-baseline', type=Path)
    parser.add_argument('--tiers', nargs='+', choices=('low', 'high'), default=['low', 'high'])
    parser.add_argument('--views', nargs='+', choices=VIEWS, default=list(VIEWS))
    parser.add_argument('--modes', nargs='+', choices=('follow', 'shot', 'shot-offset'), default=['follow', 'shot'])
    args = parser.parse_args(argv)
    if args.scenario != 'live':
        args.views = ['solano-key']
        args.modes = ['shot']
    if not math.isfinite(args.seconds) or args.seconds <= 0:
        parser.error('--seconds must be positive and finite')
    if args.frames and not args.out:
        parser.error('--frames requires --out')
    with sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS, executable_path=CHROME if Path(CHROME).exists() else None)
        try:
            report = measure(browser, args)
        finally:
            browser.close()
    if args.out:
        args.out.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    raise SystemExit(int(report['failed'] > 0))


# Ordered full-scan comparison for vehicle contacts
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


def collision_case(_argv):
    js = subprocess.check_output(['node', '--input-type=module', '-e', BUNDLE], cwd=FLEET_ROOT, text=True)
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


if __name__ == '__main__':
    run_cases(
        ('hero-models', hero_models_case),
        ('allocation', allocation_case),
        ('visibility', visibility_case),
        ('collision', collision_case),
        default_options='hero-models',
    )
