"""Hero geometry/pool checks in Node, then integration against the built game.

--node-only needs the existing npm dependencies, no build or browser.
Browser checks step the fleet synchronously: traffic, spare reuse and software
renderer frame rates cannot change which car a check is inspecting.
"""
import json
import subprocess
import sys
from pathlib import Path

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


def main():
    data = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', NODE_CHECK], cwd=ROOT, text=True))
    results = data['cases']
    if '--node-only' not in sys.argv:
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


if __name__ == '__main__':
    sys.exit(main())
