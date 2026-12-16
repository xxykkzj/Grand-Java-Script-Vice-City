"""T-029: python tests/vaulttest.py --node (offline), or without --node after build.

The Node cases import the production probe without Three.js or npm dependencies.
Browser cases use common.boot/smoke.run and advance the same movement branches as
app/loop.js while paused, so software rendering cannot hide a short animation.
"""
from pathlib import Path
import subprocess
import sys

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


if __name__ == '__main__':
    if '--node' in sys.argv:
        raise SystemExit(subprocess.run(['node', '--input-type=module'], input=NODE_CASES, text=True, cwd=ROOT).returncode)
    from smoke import run
    run(browser_suite)
