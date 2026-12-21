"""Protect vaulting, climbing, courier dimensions and contacts, and camera follow."""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

from common import run_cases
from smoke import enter, run


# Vault and climb physics, including offline Node fixtures
ROOT = Path(__file__).resolve().parents[1]

NODE_CASES = r"""
import assert from 'node:assert/strict';
import {probe, positionAt, landingClear, createQuery, createWorldQuery, createTraversal, looseObstacles} from './src/player/vault.js';
import {BUSY} from './src/game/playerState.js';
let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log('PASS ' + name); }
  catch (e) { failed++; console.error('FAIL ' + name + ': ' + e.message); }
}
const box = (h = 1, d = 0.6, z = 0.6) => ({x0:-2,x1:2,z0:z,z1:z+d,h});
const player = (y=0) => ({pos:{x:0,y,z:0},yaw:0,onGround:true});
const world = (cols=[], solids=[], surfaces=[], extra={}) => ({props:{cols},solids,surf:{list:surfaces},vault:extra});
const kind = (p,l) => probe(p,l)?.kind || null;
check('bench vault', () => assert.equal(kind(player(),world([box(1.05)])), 'vault'));
check('real loose bench dimensions and live invalidation', () => {
  const b={x:0,y:0.5,z:1,yaw:0,K:{he:[1,0.5,0.33]},awake:false,moved:false,hidden:false};
  const l=world(looseObstacles([b]));assert.equal(kind(player(),l),'vault');b.awake=true;assert.equal(probe(player(),l),null);
});
check('vault at the loose bench two-circle contact distance', () => {
  const b={x:0,y:0.5,z:0.48,yaw:0,K:{he:[1,0.5,0.33]},awake:false,moved:false,hidden:false};
  assert.equal(kind(player(),world(looseObstacles([b]))),'vault');
});
check('hairpin barrier vault', () => assert.equal(kind(player(),world([box(0.85,0.18)])), 'vault'));
check('vault back over the same bench', () => {
  const l=world([box()]), m=probe(player(),l);
  assert.equal(kind({...player(),pos:m.to,yaw:Math.PI},l),'vault');
});
check('circle prop vault', () => assert.equal(kind(player(),world([{c:true,x:0,z:0.9,r:0.3,h:0.8}])), 'vault'));
check('1.3 m high / 1.2 m deep inclusive limit', () => assert.equal(kind(player(),world([box(1.3,1.2)])), 'vault'));
check('0.49 m ordinary jump', () => assert.equal(kind(player(),world([box(0.49,0.2)])),null));
check('1.6 m thin wall cannot vault or mantle', () => assert.equal(probe(player(),world([box(1.6,0.2)])),null));
check('1.21 m deep barrier cannot vault', () => assert.notEqual(kind(player(),world([box(1.1,1.21)])),'vault'));
check('container mantle', () => assert.equal(kind(player(),world([],[],[{...box(2.2,3),rect:true,y:2.2}])), 'mantle'));
check('low roof mantle above its building solid', () => {
  const b=box(2,4); assert.equal(kind(player(),world([], [b],[{...b,rect:true,y:2}])), 'mantle');
});
check('2.3 m mantle limit', () => assert.equal(kind(player(),world([box(2.3,3)])),'mantle'));
check('2.6 m ledge refused', () => assert.equal(probe(player(),world([box(2.6,3)])),null));
check('less than 0.6 m standable top refused', () => assert.equal(probe(player(),world([box(2,0.59)])),null));
check('5 m drop onto ground refused', () => assert.equal(probe(player(),world([box(0.8,0.2)],[],[],{groundAt:()=>-5})),null));
check('3 m drop onto ground accepted', () => assert.equal(kind(player(),world([box(0.8,0.2)],[],[],{groundAt:()=>-3})),'vault'));
check('10 m drop into water accepted', () => assert.equal(kind(player(9),world([{...box(10,0.2),y0:9}],[],[],{onLand:()=>false,depthAt:()=>3,floatY:-1})),'vault'));
check('over 10 m drop into water refused', () => assert.equal(probe(player(9.1),world([{...box(10,0.2),y0:9}],[],[],{onLand:()=>false,depthAt:()=>3,floatY:-1})),null));
check('busy road refused', () => assert.equal(probe(player(),world([box(0.8,0.2)],[],[],{onRoad:()=>true,cars:()=>[{x:0,z:4,y:0}]})),null));
check('car more than 6 m away allowed', () => assert.equal(kind(player(),world([box(0.8,0.2)],[],[],{onRoad:()=>true,cars:()=>[{x:0,z:10,y:0}]})),'vault'));
check('no landing in a building', () => assert.equal(probe(player(),world([box(0.8,0.2)],[box(8,4,1.25)])),null));
check('headroom blocks transfer', () => assert.equal(probe(player(),world([box(0.8,0.2),{...box(4,4),y0:2.3}])),null));
check('side clearance uses body radius', () => assert.equal(probe(player(),world([box(0.8,0.2)],[{x0:0.4,x1:1,z0:0.7,z1:2,h:4}])),null));
check('out of bounds refused', () => assert.equal(probe(player(),world([box()],[],[],{inBounds:(x,z)=>z<1.5})),null));
check('sealed span / pier refused', () => assert.equal(probe(player(),world([box()],[],[],{sealed:()=>true})),null));
check('busy and indoor gate', () => assert.equal(probe(player(),world([box()],[],[],{disabled:()=>true})),null));
check('airborne ordinary jump unaffected', () => assert.equal(probe({...player(),onGround:false},world([box()])),null));
check('off furniture ignored', () => assert.equal(probe(player(),world([{...box(),off:true}])),null));
check('raised base does not obstruct street below', () => assert.equal(probe(player(),world([{...box(5),y0:4}])),null));
check('facing away finds nothing', () => assert.equal(probe({...player(),yaw:Math.PI},world([box()])),null));
check('too far away finds nothing', () => assert.equal(probe(player(),world([box(1,0.4,1.3)])),null));
check('pedestrian landing space refused without moving anyone', () => {
  const ped={x:0,z:1.5}, before=JSON.stringify(ped);
  assert.equal(probe(player(),world([box(0.8,0.2)],[],[],{people:()=>[ped]})),null); assert.equal(JSON.stringify(ped),before);
});
check('query is deterministic and leaves inputs unchanged', () => {
  const p=player(), l=world([box()]); l.surf.last='sentinel';
  const before=JSON.stringify([p,l]); assert.deepEqual(probe(p,l),probe(p,l)); assert.equal(JSON.stringify([p,l]),before);
});
check('spatial index sees live off flags', () => {
  const b=box(), l=world([b]); l.vault.near=createQuery([b]); assert.equal(kind(player(),l),'vault'); b.off=true; assert.equal(probe(player(),l),null);
});
check('path endpoints and peak clearance', () => {
  const m=probe(player(),world([box()])); assert.deepEqual(positionAt(m,0),m.from); assert.deepEqual(positionAt(m,1),m.to);
  for(let i=0;i<=100;i++){const p=positionAt(m,i/100); if(p.z>0.14&&p.z<1.66) assert.ok(p.y>1);}
});
check('late car arrival invalidates landing', () => {
  const cars=[], l=world([box(0.8,0.2)],[],[],{onRoad:()=>true,cars:()=>cars}), m=probe(player(),l);
  cars.push({x:0,z:1.5}); assert.equal(landingClear(m,l),false);
});
const shore = (kit=false) => {
  const half=kit?0.86:0.725, rail=kit?0.12:0.045, h=kit?1:0.99;
  return world([{x0:-10,x1:10,z0:-half,z1:-rail,h,shore:true,y0:-3},
    {x0:-10,x1:10,z0:rail,z1:half,h,shore:true,y0:-3},
    {x0:-10,x1:10,z0:-rail,z1:rail,h:kit?2.12:1.85,y0:h,shore:true,rail:true}],[],[],
    {onLand:(x,z)=>z<0,depthAt:(x,z)=>z>0?2:0,floatY:-1.74,swimReachOffset:1.14});
};
for(const kit of [false,true]) check((kit?'kit':'legacy')+' seawall: land up, vault out, swim up, vault back', () => {
  const l=shore(kit), p={...player(),pos:{x:0,y:0,z:-1.4}};
  let m=probe(p,l); assert.equal(m?.kind,'mantle'); p.pos=m.to;
  m=probe(p,l); assert.equal(m?.kind,'vault'); assert.equal(m.water,true); p.pos=m.to;
  p.yaw=Math.PI; p.onGround=false; p.swimming=true;
  m=probe(p,l); assert.equal(m?.kind,'mantle'); p.pos=m.to; p.onGround=true; p.swimming=false;
  m=probe(p,l); assert.equal(m?.kind,'vault'); assert.ok(m.to.z<0); assert.equal(m.water,false);
});
check('swim mantle beyond reach refused', () => {
  const p={...player(-1.74),onGround:false,swimming:true};
  assert.equal(probe(p,world([box(2.1,3)],[],[],{swimReachOffset:1.14})),null);
});
check('key kit coping at the existing swimmer collision margin', () => {
  const p={...player(-1.74),pos:{x:0,y:-1.74,z:1.1},yaw:Math.PI,onGround:false,swimming:true};
  assert.equal(kind(p,shore(true)),'mantle');
});
check('boat deck mantle keeps local deck coordinates', () => {
  const b={x:0,z:0,y:-0.6,yaw:0,spec:{L:5,deck:[{x0:-1,x1:1,z0:0.6,z1:3,y:0.5}]}};
  const l=world([],[],[],{onLand:()=>false,depthAt:()=>3,swimReachOffset:1.14,boats:()=>[b],boatPoint:(b,p)=>({x:p.x+b.x,y:p.y+b.y,z:p.z+b.z})});
  const m=probe({...player(-1.74),onGround:false,swimming:true},l);
  assert.equal(m?.kind,'mantle'); assert.equal(m.boat,b); assert.equal(m.local.y,0.5);
});
check('controller owns busy, completes and releases without damage', () => {
  const p=player(), l=world([box()]); l.vault.disabled=()=>!!g.busy;
  p.pos.set=function(x,y,z){Object.assign(this,{x,y,z});}; p.vel={set(){}};
  p.resetPose=p.poseTraversal=p.animate=()=>{}; p.shadow={};
  let steps=0; const g={player:p,L:l,audio:{step(){steps++;}}}, v=createTraversal(g);
  assert.equal(v.start(),true); assert.equal(g.busy,BUSY.CLIMB);
  for(let i=0;i<30;i++)v.step(1/60);
  assert.equal(v.active,false); assert.equal(g.busy,null); assert.equal(p.onGround,true); assert.equal(steps,1);
  assert.equal(v.ready,false); v.release(false); assert.equal(v.ready,true);
});
check('probe does not read distant props or furniture as the world grows', () => {
  let reads=0;
  const far=Array.from({length:5000},(_,i)=>({x0:100+i*2,x1:101+i*2,z0:100,z1:101,h:2,get off(){reads++;return false;}}));
  const bodies=Array.from({length:5000},(_,i)=>({x:100+i*2,y:0.5,z:100,yaw:0,K:{he:[1,0.5,0.33]},get moved(){reads++;return false;},awake:false,hidden:false}));
  const l=world([box(),...far]), q=createWorldQuery(l,[],bodies);l.vault=q;
  q.refresh(0);reads=0;
  for(let i=0;i<100;i++){q.refresh(0);assert.equal(kind(player(),l),'vault');}
  assert.equal(reads,0);assert.equal(q.near(0,0).length,1);
});
check('late props and solids are indexed once and keep live off flags', () => {
  const l=world([box()]),q=createWorldQuery(l,[],[]);l.vault=q;
  const wall=box(8,2,1.4);l.solids.push(wall);
  for(let i=0;i<5000;i++)l.props.cols.push({...box(),x0:100+i*2,x1:101+i*2});
  q.refresh();assert.equal(q.near(0,0).length,2);assert.equal(probe(player(),l),null);
  wall.off=true;assert.equal(kind(player(),l),'vault');q.refresh();assert.equal(q.near(0,0).length,2);
  l.solids[0]=box(8,2,1.4);q.refresh();assert.equal(probe(player(),l),null);
  l.solids.pop();q.refresh();assert.equal(q.near(0,0).length,1);assert.equal(kind(player(),l),'vault');
});
check('moving furniture index follows wake, relocation and reset', () => {
  const b={x:100,y:0.5,z:1.7,yaw:0,K:{he:[0.3,0.5,0.3]},moved:false,awake:false,hidden:false};
  const l=world([box()]),q=createWorldQuery(l,[],[b]);l.vault=q;
  assert.equal(kind(player(),l),'vault');b.x=0;b.awake=true;b.moved=true;q.refresh();
  assert.equal(probe(player(),l),null);b.x=100;q.refresh();assert.equal(kind(player(),l),'vault');
  b.awake=b.moved=false;q.refresh();assert.equal(q.near(0,0).length,1);
});
check('idle hints reuse the result; moving or Space rechecks', () => {
  const p=player(),l=world([box()]);let calls=0,down=false;
  l.vault.disabled=()=>false;l.vault.near=()=>{calls++;return l.props.cols;};
  const v=createTraversal({player:p,L:l,input:{isDown:()=>down}});
  for(let i=0;i<20;i++)v.refreshHint();assert.equal(calls,1);assert.equal(v.label,'VAULT');
  p.pos.z+=0.01;for(let i=0;i<10;i++)v.refreshHint();assert.equal(calls,2);
  down=true;for(let i=0;i<10;i++)v.refreshHint();assert.equal(calls,3);
});
const perfL=world([box()]); perfL.vault.near=createQuery(perfL.props.cols);
const perfP=player(); for(let i=0;i<1000;i++)probe(perfP,perfL);
const start=performance.now(); for(let i=0;i<10000;i++)probe(perfP,perfL);
console.log('Synthetic probe mean ms: '+((performance.now()-start)/10000).toFixed(4));
console.log(`${passed}/${passed+failed} Node checks passed`);
if(failed)process.exitCode=1;
"""


SETUP = r"""() => {
  const g=__neon, P=g.player;
  g.paused=true; g.busy=null; g.boats.drop(); g.act.reset();
  const idle={move:0,strafe:0,sprint:false,jump:false,up:false,down:false};
  function tick(ctl=idle) {
    g.dt=1/60;
    if(g.busy||g.inside||g.vehicle)g.swim.sleep(g.cam);
    if(!g.busy&&!g.inside&&!g.vehicle) {
      if(!g.boats.deck(g.dt,ctl,g.cam)&&!g.swim.update(g.dt,ctl,g.cam))P.update(g.dt,ctl,g.cam.yaw,g.vehicles,g.audio);
    }
  }
  function warp(x,y,z,yaw=0,wet=false) {
    g.input.clearKeys(); P.vault.reset(); g.busy=null; g.boats.drop(); g.act.reset(); g.swim.sleep(g.cam);
    P.pos.set(x,y,z); P.vel.set(0,0,0); P.vy=0; P.yaw=yaw; P.floor=0; P.sy=0; P.leap=false; P.onGround=!wet;
    g.cam.yaw=yaw; P.setHidden(false);
    if(wet){for(let i=0;i<90;i++)g.swim.update(1/60,idle,g.cam);}
  }
  function press() {
    const m=P.vault.probe(); tick({...idle,jump:true,up:true});
    const started=P.vault.active, busy=g.busy;
    for(let i=0;i<80;i++)tick();
    return {plan:m&&{kind:m.kind,to:m.to,water:m.water},started,busy,pos:[P.pos.x,P.pos.y,P.pos.z],wet:g.swim.wet,active:P.vault.active};
  }
  function clear() {
    const p={x:P.pos.x,y:P.pos.y,z:P.pos.z}, original={...p};
    g.L.props.collide(p,0.42,p.y);
    const solids=g.L.solids.filter(b=>P.pos.y<=b.h&&P.pos.x>b.x0-0.45&&P.pos.x<b.x1+0.45&&P.pos.z>b.z0-0.45&&P.pos.z<b.z1+0.45);
    const loose=g.loose.bodies.some(b=>{
      if(b.hidden||P.pos.y>b.y+b.K.he[1]-0.1)return false;
      const q=b.q,ax=1-2*(q.y*q.y+q.z*q.z),az=2*(q.x*q.z-q.y*q.w),len=Math.hypot(ax,az)||1;
      return b.K.fp.some(([offset,r])=>Math.hypot(P.pos.x-b.x-ax/len*offset,P.pos.z-b.z-az/len*offset)<r+0.42-0.001);
    });
    const car=g.vehicles.all().some(v=>Math.abs(v.y-P.pos.y)<1.6&&g.vehicles.circlesOf(v,[]).some(c=>Math.hypot(c[0]-P.pos.x,c[1]-P.pos.z)<c[2]+0.4-0.001));
    return Math.hypot(p.x-original.x,p.z-original.z)<0.001&&solids.length===0&&!loose&&!car;
  }
  window.vaultTest={g,P,idle,tick,warp,press,clear};
}"""


def browser_suite(page, check):
    js = page.evaluate
    js(SETUP)
    # A real boulevard bench, located by the furniture data rather than a fixed seed.
    bench = js(r"""() => {
      const t=vaultTest, benches=t.g.L.loose.filter(b=>b.kind==='bench'&&b.hz>35&&b.hz<78&&Math.abs(b.hx)<280);
      for(const b of benches)for(const side of [-1,1]){
        t.warp(b.hx,0,b.hz+side*1.15,side<0?0:Math.PI);
        if(t.P.vault.probe()?.kind==='vault')return t.press();
      } return null;
    }""")
    check('real boulevard bench vault', bool(bench and bench['started'] and bench['plan']['kind'] == 'vault'))
    check('bench landing clear', js('vaultTest.clear()'))
    # Hairpin-style narrow rails and deliberately small buildings in a clear beach
    # patch. These test production input/animation/collision, not just probe output.
    fixtures = js(r"""() => {
      const t=vaultTest,g=t.g,L=g.L,original=L.vault,results=[];
      const cases=[['hairpin',0.85,0.18,'vault'],['container',2.2,3,'mantle'],['low roof',2,4,'mantle'],
        ['1.6 m wall',1.6,0.2,null],['2.6 m ledge',2.6,3,null],['5 m ground drop',0.8,0.2,null],['busy road',0.8,0.2,null]];
      for(const [name,h,d,want] of cases){
        const b={x0:18,x1:22,z0:130.6,z1:130.6+d,h};
        L.solids.push(b);
        L.vault={...original,near:()=>[b],onLand:()=>true,onDeck:()=>false,depthAt:()=>0,
          groundAt:()=>name==='5 m ground drop'?-5:0,onRoad:()=>name==='busy road',cars:()=>[{x:20,z:133,y:0}],people:()=>[],sealed:()=>false};
        t.warp(20,0,130); const before=g.health, out=t.press();
        results.push({name,want,kind:out.plan?.kind||null,started:out.started,busy:out.busy,clear:t.clear(),health:g.health===before,
          stable:want!=='mantle'||Math.abs(t.P.pos.y-(h+0.025))<0.02});
        L.solids.pop();
      }
      L.vault=original; t.P.vault.reset(); return results;
    }""")
    for result in fixtures:
        check(result['name'] + ' input result', result['kind'], result['want'])
        check(result['name'] + ' landing/state', result['clear'] and result['stable'] and result['health'])
        if result['want']:
            check(result['name'] + ' uses busy climb', result['started'] and result['busy'] == 'climb')

    # I-002 names the two north-wall middles and the east/west long wall runs.
    # Also exercise both T-005 islands' kit bays, away from bench/cleat furniture.
    shores = [
        ('old town north (I-002)', -3, -151.3, 0),
        ('key north (I-002)', -773, -151.3, 0),
        ('old town east', 301.3, -60, -1.5707963267948966),
        ('key west', -1081.3, 0, 1.5707963267948966),
        ('old town T-005 bay', 301.3, 19, -1.5707963267948966),
        ('key T-005 bay', -478.7, 79, -1.5707963267948966),
    ]
    for name, x, z, yaw in shores:
        out = js(r"""([x,z,yaw]) => {
          const t=vaultTest; t.warp(x,-1.74,z,yaw,true);
          const health=t.g.health, a=t.press(), b=t.press();
          const clear=t.clear(), dry=!t.g.swim.wet, onGround=t.P.onGround;
          // Turn around: mantle the inner coping then vault the rail into water.
          t.P.yaw+=Math.PI; t.g.cam.yaw=t.P.yaw;
          t.P.pos.x+=Math.sin(t.P.yaw)*0.2; t.P.pos.z+=Math.cos(t.P.yaw)*0.2;
          const c=t.press(), d=t.press();
          return {a,b,c,d,clear,dry,onGround,health:t.g.health===health};
        }""", [x, z, yaw])
        check(name + ' swim mantle onto coping', bool(out['a']['started'] and out['a']['plan']['kind'] == 'mantle'))
        check(name + ' vault railing ashore', bool(out['b']['started'] and out['b']['plan']['kind'] == 'vault'))
        check(name + ' stable dry landing outside colliders', out['clear'] and out['dry'] and out['onGround'])
        check(name + ' climb and vault back into sea', bool(out['c']['started'] and out['d']['started'] and out['d']['wet']))
        check(name + ' health unchanged', out['health'])

    seals = js(r"""() => {
      const t=vaultTest,out=[];
      for(const [x,y,z,yaw] of [[-390,9.5,44.8,Math.PI],[-390,9.5,61.2,0],[250.7,0,180,-Math.PI/2]]){
        t.warp(x,y,z,yaw); out.push(t.P.vault.probe()===null);
      }
      t.warp(-3,0,-148.6,Math.PI);
      for(const state of ['cut','shop','door']){t.g.busy=state;out.push(t.P.vault.probe()===null);}
      t.g.busy=null;t.g.inside='test';out.push(t.P.vault.probe()===null);t.g.inside=null;
      return out.every(Boolean);
    }""")
    check('span barriers, sealed pier, busy states and interiors refuse', seals)
    js('vaultTest.warp(-3,-1.74,-151.3,0,true)')
    page.keyboard.down('Space')
    keyboard = js(r"""() => {
      const t=vaultTest;t.tick({...t.idle,jump:t.g.input.isDown('Space'),up:t.g.input.isDown('Space')});
      return t.P.vault.active&&t.g.busy==='climb';
    }""")
    page.keyboard.up('Space')
    js('() => { for(let i=0;i<80;i++)vaultTest.tick(); }')
    check('physical Space starts swim mantle', keyboard)
    # Touch uses the same Space input path; refresh once per ten hint frames.
    touch = js(r"""() => {
      const t=vaultTest;t.warp(-3,-1.74,-151.3,0,true);
      for(let i=0;i<10;i++)t.P.vault.refreshHint();
      const label=t.P.vault.label, buttons=t.g.swim.touchButtons(), hints=t.g.swim.hint();
      t.g.paused=false;t.g.touch.setMode('touch',false);t.g.touch.update();t.g.paused=true;
      const button=[...document.querySelectorAll('#tbtns button')].find(b=>b.getAttribute('aria-label')==='CLIMB UP');
      if(button){button.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:77}));
        t.tick({...t.idle,jump:t.g.input.isDown('Space'),up:t.g.input.isDown('Space')});
        button.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:77}));}
      const started=t.P.vault.active;for(let i=0;i<80;i++)t.tick();
      t.g.touch.setMode('keys',false);return {label,buttons,hints,button:!!button,started};
    }""")
    check('swim hint and touch label', touch['label'] == 'CLIMB UP' and ['Space', 'CLIMB UP'] in touch['buttons'] and ['Space', 'CLIMB UP'] in touch['hints'])
    check('touch button starts mantle', touch['button'] and touch['started'])
    perf = js(r"""() => {
      const t=vaultTest;t.warp(-3,0,-148.6,Math.PI);
      const last=t.g.L.surf.last,start=performance.now();for(let i=0;i<2000;i++)t.P.vault.probe();
      return {ms:(performance.now()-start)/2000,pure:t.g.L.surf.last===last};
    }""")
    print(f"Real-world probe mean: {perf['ms']:.4f} ms (software-renderer timing advisory)", flush=True)
    check('probe does not change surface query state', perf['pure'])
    check('probe mean within 0.1 ms', perf['ms'] <= 0.1)
    for method in ('footprints().bad', 'propsOnRoad()', 'doorCheck()', 'beachCheck()', 'parkedCheck().bad'):
        check(method, js('__neon.debug.' + method), [])


def vaults_case(argv):
    if '--node' in argv:
        raise SystemExit(subprocess.run(['node', '--input-type=module'], input=NODE_CASES, text=True, cwd=ROOT).returncode)
    run(browser_suite)


# Courier dimensions and world-space contacts
def courier(page, check):
    js = page.evaluate
    check('mart doorway admits the courier', enter(page, 'mart')[0], 'mart')
    js('__neon.debug.exitRoom()')
    page.wait_for_function('!__neon.inside && !__neon.busy && !__neon.cut.active')

    js(SETUP)
    height = js("""() => {
        const t = vaultTest, p = t.P, m = p.model;
        t.warp(20, 0, 130);
        p.speed = p.phase = p.lean = 0;
        p.animate(0, 0);
        // A raw bounding box also counts unused hairstyles. Include the base
        // mesh and cap (slot 47), using the same slot encoding as blocky.js.
        t.bounds = () => {
            m.root.updateMatrixWorld(true);
            const mesh = m.mesh, a = mesh.geometry.attributes.aAlt, v = p.pos.clone();
            let bottom = Infinity, cap = -Infinity;
            for (let i = 0; i < a.count; i++) {
                const slot = Math.floor(a.getX(i) / 4) - 1;
                if (slot >= 0 && slot !== 47) continue;
                mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld);
                bottom = Math.min(bottom, v.y);
                if (slot === 47) cap = Math.max(cap, v.y);
            }
            return {bottom, cap, height: cap - bottom};
        };
        return t.bounds();
    }""")
    print('Standing (m)', height)
    check('skate wheels on the ground', abs(height['bottom']) < .005)
    check('wheel to cap button 1.80 m', abs(height['height'] - 1.8) < .001)

    frames = js("""() => {
        const {g, P} = vaultTest, {cam, camera} = g, frames = [];
        cam.snap(P.pos);
        cam.pitch = .2;
        for (let i = 0; i < 3; i++, cam.cycleView()) {
            if (cam.first) continue;
            for (let n = 0; n < 90; n++)
                cam.update(1/30, {lastDrag: 0}, 'foot', P.pos, 0, 0, {shake: 0}, 0);
            camera.updateMatrixWorld();
            const {bottom, cap} = vaultTest.bounds();
            const project = y => P.pos.clone().setY(y).project(camera).y;
            frames.push([cam.view.id, cam.dist, camera.position.y, project(bottom), project(cap)]);
        }
        return frames;
    }""")
    print('View, distance, camera Y, wheel/cap NDC', frames)
    check('both chase views', sorted(row[0] for row in frames), ['close', 'third'])
    for view, distance, y, bottom, cap in frames:
        check(view + ' full figure in frame', -1 < bottom < 0 < cap < 1 and y > 1.8
              and abs(distance - (6.4 if view == 'third' else 3.328)) < .01)

    js("""() => {
        const t = vaultTest, d = t.g.debug;
        t.car = d.car(d.asType('coupe', 20, 130));
        d.drive(t.car);
        t.g.paused = false;
    }""")
    page.wait_for_function('__neon.player.model.root.visible && __neon.vehicle?.driven')
    check('hips just above the convertible seat', js("""() => {
        const {P, car} = vaultTest, m = P.model;
        const hip = m.legL.getWorldPosition(P.pos.clone());
        return Math.abs(hip.y - car.y - car.spec.seat[1] - .08) < .02;
    }"""))
    page.keyboard.press('KeyE')
    check('exit beside the car on solid ground', js("""() => {
        const t = vaultTest, {g, P, car} = t;
        g.paused = true;
        t.tick();
        const side = Math.hypot(P.pos.x - car.x, P.pos.z - car.z);
        return g.mode === 'foot' && !g.vehicle && !P.hidden && P.onGround && t.clear()
            && side > car.spec.w / 2 + .4 && side < 4 && Math.abs(t.bounds().bottom) < .01;
    }"""))

    check('vault a street bench and land beyond it', js("""() => {
        const t = vaultTest;
        for (const b of t.g.L.loose) {
            if (b.kind !== 'bench' || b.hz < 35 || b.hz > 78 || Math.abs(b.hx) > 280) continue;
            for (const side of [-1, 1]) {
                t.warp(b.hx, 0, b.hz + side * 1.15, side < 0 ? 0 : Math.PI);
                if (t.P.vault.probe()?.kind !== 'vault') continue;
                const result = t.press();
                return result.started && !result.active && t.P.onGround && t.clear()
                    && (t.P.pos.z - b.hz) * side < 0;
            }
        }
        return false;
    }"""))
    deck = js("""() => {
        const t = vaultTest, boats = t.g.boats;
        boats.gift('runabout', '#008899');
        // The normal frame loop is paused. Give the new hull its first water pose.
        boats.debug.sim(.1);
        const board = boats.debug.board('runabout');
        if (!board?.aboard) return {board};
        t.tick();
        const a = boats.aboard, deck = boats.toWorld(a.boat, a.lx, a.ly, a.lz, {});
        return {board: board.on, wet: t.g.swim.wet, wheels: t.bounds().bottom, floor: deck.y};
    }""")
    print('Deck (m)', deck)
    check('skates stand on the runabout deck', deck['board'] == 'runabout' and not deck['wet']
          and abs(deck['wheels'] - deck['floor']) < .01)
    check('seat height stays in world metres', js("""() => {
        const {g, P, idle} = vaultTest;
        g.boats.drop();
        g.act.sit({kind: 'bench', x: 20, z: 130, y: .5, floorY: 0, yaw: 0});
        for (let i = 0; i < 90; i++) g.act.update(1/60, idle);
        const hip = P.model.legL.getWorldPosition(P.pos.clone()).y;
        g.act.reset();
        return Math.abs(hip - .56) < .01;
    }"""))

    swim = js("""() => {
        const t = vaultTest, {P, g} = t, s = g.swim.S;
        t.warp(0, -1.7, 168, 0, true);
        const shallow = g.swim.state();
        P.pos.z = 171;
        for (let i = 0; i < 120; i++) t.tick();
        const deep = g.swim.state(), eyes = P.model.eyes.getWorldPosition(P.pos.clone()).y;
        P.pos.z = 220;
        for (let i = 0; i < 80; i++) t.tick({...t.idle, down: true});
        const dive = s.submerged && s.breath < .99;
        for (let i = 0; i < 150; i++) t.tick({...t.idle, up: true});
        return {shallow, deep, eyes, dive, recovered: !s.submerged && s.breath > .99};
    }""")
    print('Water', swim)
    check('wade below the deep-water threshold', swim['shallow']['mode'], 'wade')
    check('swim above the threshold', swim['deep']['mode'], 'swim')
    check('eyes clear the water while treading', -.6 < swim['eyes'] < -.35
          and not swim['deep']['submerged'] and swim['deep']['breath'] == 1)
    check('dive and regain breath on surfacing', swim['dive'] and swim['recovered'])


# Camera follow logic and real mode transitions
CAMERA_ROOT = Path(__file__).resolve().parents[1]

SUITE = r"""cam => {
    const rows = [], check = (name, pass) => rows.push([name, !!pass]);
    const focus = {x: 0, y: 0, z: 0}, fx = {shake: 0};
    let input, game, mode, speed, heading, elapsed;
    function reset() {
        cam.setFollow('auto'); cam.yaw = 0; cam.pitch = .2; cam.shoulder = 0;
        while (cam.view.id !== 'third') cam.cycleView();
        input = {dragDX: 0, dragDY: 0, dragging: false, lastDrag: -10};
        game = {started: true}; mode = 'foot'; speed = 4; heading = 0; elapsed = 10;
    }
    function step(dt = 1/60) {
        input.lastDrag = performance.now()/1000 - elapsed;
        cam.update(dt, input, mode, focus, heading, speed, fx, 0, game);
        elapsed = input.dragging || input.dragDX || input.dragDY ? 0 : elapsed + dt;
    }
    function run(seconds) { for (let i = 0; i < Math.round(seconds*60); i++) step(); }
    reset(); input.dragDX = -(2*Math.PI/3)/.0055; input.dragDY = 200; input.dragging = true;
    step(); input.dragDX = input.dragDY = 0; run(2);
    check('held drag preserves yaw and pitch', Math.abs(cam.yaw-2*Math.PI/3)<1e-9 && Math.abs(cam.pitch-1)<1e-9);
    input.dragging = false; run(1.5);
    check('release waits 1.5 seconds', Math.abs(cam.yaw-2*Math.PI/3)<1e-9);
    run(1.5);
    check('120 degree orbit returns within 3 seconds of release (15 degrees)', Math.abs(cam.yaw)<Math.PI/12);
    run(1.5); check('pitch returns slowly toward default', cam.pitch>.2 && cam.pitch<.28);
    reset(); cam.yaw = Math.PI; run(3);
    check('toward the lens does not spin yaw', cam.yaw === Math.PI);
    reset(); cam.yaw = 1; speed = 1.19; run(3);
    check('stationary/slow yaw holds', cam.yaw === 1);
    reset(); cam.yaw = 1; speed = 0; game.boats = {aboard: {boat: {vx: 0, vz: 8}}}; run(3);
    check('standing on a moving deck follows', cam.yaw < .02);
    reset(); cam.yaw = 1; speed = 2; game.swim = {wet: true}; run(3);
    check('swimming follows', cam.yaw < .02);
    reset(); cam.yaw = 1; speed = 13; run(1); const fast = cam.yaw;
    reset(); cam.yaw = 1; run(1); check('sprint/skate catches up faster', fast < cam.yaw);
    for (const view of ['third', 'close', 'first']) {
        reset(); while (cam.view.id !== view) cam.cycleView();
        mode = 'car'; speed = 9; game.vehicle = {vx: 0, vz: -9}; cam.yaw = 1; run(3);
        check(view + ' reverse holds yaw despite unsigned loop speed', cam.yaw === 1);
        game.vehicle.vz = 9; cam.yaw = Math.PI-.02; heading = -Math.PI+.02;
        game.vehicle.vx = Math.sin(heading)*9; game.vehicle.vz = Math.cos(heading)*9;
        const before = cam.yaw; step(.5);
        check(view + ' hard turn crosses wrap without overshoot', cam.yaw>before && cam.yaw<Math.PI+.02);
        cam.setFollow('manual'); cam.yaw = 1; cam.pitch = 1; run(3);
        check(view + ' Manual disables vehicle yaw and pitch', cam.yaw === 1 && cam.pitch === 1);
    }
    reset(); cam.setFollow('manual'); cam.yaw = cam.pitch = 1; run(3);
    check('Manual disables foot yaw and pitch', cam.yaw === 1 && cam.pitch === 1);
    input.dragDX = 10; step(); check('Manual retains drag control', cam.yaw < 1);
    for (const busy of ['scope', 'album', 'cut', 'door', 'stairs', 'ride', 'shop', 'climb']) {
        reset(); game.busy = busy; cam.yaw = cam.pitch = 1; run(3);
        check(busy + ' blocks recenter', cam.yaw === 1 && cam.pitch === 1);
    }
    for (const owner of ['cut', 'cine', 'park', 'spire', 'pier', 'stunts']) {
        reset(); game[owner] = {active: true, camOn: true, cam: true}; cam.yaw = cam.pitch = 1; run(3);
        check(owner + ' owns camera', cam.yaw === 1 && cam.pitch === 1);
    }
    reset(); game.inside = {}; cam.yaw = cam.pitch = 1; run(3);
    check('rooms block recenter', cam.yaw === 1 && cam.pitch === 1);
    reset(); cam.shoulder = .5; cam.yaw = cam.pitch = 1; run(3);
    check('aiming blocks recenter', cam.yaw === 1 && cam.pitch === 1);
    reset(); mode = 'car'; game.combat = {inv: {cur: 'pop'}, armedContext: () => true};
    cam.yaw = cam.pitch = 1; run(3);
    check('vehicle aiming blocks recenter', cam.yaw === 1 && cam.pitch === 1);
    cam.shoulder = 0; cam.setFollow('auto');
    return rows;
}"""


def logic():
    # Load actual camera/math sources, substituting only rendering/platform dependencies.
    source = (CAMERA_ROOT / 'src/player/camera.js').read_text(encoding='utf-8')
    source = re.sub(r'^import .*?;\n', '', source, flags=re.M).replace('export ', '')
    util = (CAMERA_ROOT / 'src/core/util.js').read_text(encoding='utf-8')
    util = util[util.index('export const PI'):util.index('// Small seeded')].replace('export ', '')
    harness = r"""
        const store = new Map();
        const localStorage = {getItem: k => store.get(k), setItem: (k,v) => store.set(k,v)};
        const reducedMotion = true;
        class Vector3 { constructor(x=0,y=0,z=0) { this.set(x,y,z); } set(x,y,z) {Object.assign(this,{x,y,z}); return this;} }
        const THREE = {Vector3};
        const camera = {position: new Vector3(), fov: 62, lookAt() {}, updateProjectionMatrix() {}};
    """
    tail = r"""
        const make = () => createFollowCamera(camera, []);
        const cam = make(); const rows = suite(cam);
        cam.setFollow('manual'); rows.push(['Manual survives camera recreation', make().follow === 'manual']);
        store.set('neon-camfollow', 'invalid'); rows.push(['invalid storage defaults Auto', make().follow === 'auto']);
        localStorage.getItem = () => {throw Error('unavailable');};
        rows.push(['blocked storage defaults Auto', make().follow === 'auto']);
        console.log(JSON.stringify(rows));
    """
    result = subprocess.run(['node', '--input-type=module'], input=harness+util+source+'\nconst suite = '+SUITE+';'+tail,
                            text=True, capture_output=True, check=True, cwd=CAMERA_ROOT)
    return json.loads(result.stdout)


def browser():
    from common import boot, sync_playwright
    with sync_playwright() as p:
        b, pg, errors = boot(p)
        try:
            rows = pg.evaluate('() => ('+SUITE+')(__neon.cam)')
            pg.evaluate('__neon.touch.openSettings(true)')
            pg.locator('[data-camfollow="manual"]').click()
            rows.append(['settings persists Manual', pg.evaluate("__neon.cam.follow === 'manual' && localStorage.getItem('neon-camfollow') === 'manual'")])
            pg.locator('[data-camfollow="auto"]').focus()
            pg.keyboard.press('Enter')
            rows.append(['keyboard selects Auto', pg.evaluate("__neon.cam.follow === 'auto'")])
            pg.evaluate('__neon.touch.openSettings(false)')
            rows.append(['live loop supplies camera context', pg.evaluate("""async () => {
                const g = __neon, update = g.cam.update; let seen = false;
                g.cam.update = (...args) => { seen ||= args[8] === g; return update(...args); };
                try { for (let i=0; i<4; i++) await new Promise(requestAnimationFrame); }
                finally { g.cam.update = update; }
                return seen;
            }""")])
            # Real owner dispatch: orbit angles must stay unchanged through rendered frames.
            for key, kind in [('KeyB', 'cam'), ('scope', 'scope')]:
                pg.evaluate("__neon.debug.park.key('Escape')")
                if key == 'scope':
                    pg.evaluate('__neon.debug.park.toScope(); __neon.debug.park.e()')
                else:
                    pg.evaluate("__neon.debug.park.key('KeyB')")
                rows.append([kind+' camera opens', pg.evaluate('__neon.debug.park.state().scope?.kind') == kind])
                rows.append([kind+' leaves follow orbit untouched', pg.evaluate("""async () => {
                    const g = __neon; g.cam.yaw = 1; g.cam.pitch = .9;
                    for (let i=0; i<40; i++) await new Promise(requestAnimationFrame);
                    return g.cam.yaw === 1 && g.cam.pitch === .9;
                }""")])
            rows.append(['no page errors', not errors])
            return rows
        finally:
            b.close()


def camera_case(argv):
    parser = argparse.ArgumentParser()
    parser.add_argument('--logic', action='store_true')
    args = parser.parse_args(argv)
    rows = logic() if args.logic else browser()
    for name, passed in rows:
        print(('PASS ' if passed else 'FAIL ')+name)
    failed = sum(not passed for _, passed in rows)
    print(f'{len(rows)-failed} passed, {failed} failed')
    raise SystemExit(bool(failed))


if __name__ == '__main__':
    run_cases(
        ('vaults', vaults_case),
        ('courier', lambda _: run(courier)),
        ('camera', camera_case),
        default_options='vaults',
    )
