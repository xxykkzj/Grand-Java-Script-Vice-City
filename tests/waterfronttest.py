"""Protect waterfront geometry, land and water access, navigation lights, and boat light rendering."""
import argparse
import json
import subprocess
from pathlib import Path

from common import probe, run_cases
from smoke import run


# Waterfront geometry and live integration
ROOT = Path(__file__).resolve().parents[1]

# Kept here so the same geometry check is available in the offline sandbox and to the dispatcher.
GEOMETRY = r"""
import * as THREE from 'three';
import { merge, rng } from './src/core/util.js';
import { makeLayout, clampToWorld, onLand, footprintsOnRoad, propsOnRoad, ROAD_RECTS, PIER, MPIER } from './src/world/layout.js';
import { LADDERS, nearLadder, pushFromSolids, WL, bedAt, depthAt } from './src/world/sea.js';
import { waveAt, shoreDist } from './src/world/waves.js';
import { HALCYON, halcyonShoreDistance } from './src/world/halcyon.js';
import { navGrid, route, waterShare } from './src/game/nav.js';
import { makeRoads } from './src/world/roads.js';
import { createGlow } from './src/world/glow.js';
import { BRIDGE } from './src/world/park.js';
import { CHANNEL_X0, CHANNEL_X1 } from './src/world/causewaySpan.js';
import { BERTHS, RENTAL_SITES, ROUTES } from './src/vehicles/boatmodels.js';
import { addEdges, addCauseway } from './src/world/edges.js';
import { WATERFRONT_RUNS, waterfrontBuilder, addWaterfrontFurniture, outsideBays, waterfrontCuts,
  KEY_WALLS, addKeyEdging, bindChannelMarkers, tagWaterfront } from './src/world/waterfront.js';
const results = [];
const check = (name, pass, detail = '') => results.push([name, !!pass, pass ? '' : detail]);
const L = makeLayout(), previousProps = L.props.cols.slice();
const arrays = { old: [[], []], causeway: [[], []], key: [[], []] };
addEdges(arrays.old[0], [], [], L, arrays.old[1]);
const spanGlows = [], keyGlows = [], lamps = [], rand = rng(5150);
addCauseway(arrays.causeway[0], arrays.causeway[1], spanGlows, [], L);
const withWin = g => { g.setAttribute('aWin', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; };
const w = waterfrontBuilder(L, 'key', ...arrays.key, withWin);
for (const run of KEY_WALLS) {
  const cuts = waterfrontCuts('key', ...run), [along, fixed, lo, hi, gap] = run;
  cuts.forEach(w.wall);
  if (gap) cuts.push({a0:gap[0],a1:gap[1]});
  const parts = outsideBays(lo, hi, cuts);
  addKeyEdging(g=>arrays.key[0].push(withWin(g)), keyGlows, lamps, rand, parts, ...run);
}
addWaterfrontFurniture(w, 'key', keyGlows);
const all = Object.values(L.waterfront).flatMap(s => s.pieces);
check('74 pieces across three owners', all.length === 74, all.length);
check('8 seawalls, 20 rails, 4 channel markers', ['seawallStraight','waterfrontRailing','channelBuoy'].map(m => all.filter(p => p.model === m).length).join() === '8,20,4');
for (const district of ['old','key']) {
  const rocks = arrays[district][0].filter(g => ['IcosahedronGeometry','OctahedronGeometry'].includes(g.type));
  check(district + ': rock count including groynes or lower row', rocks.length === (district==='old'?693:1142),rocks.length);
  check(district + ': every rock reaches its local seabed', rocks.every(g=>{
    const p = g.attributes.position;
    for(let i=0;i<p.count;i++) if(p.getY(i)<=bedAt(p.getX(i),p.getZ(i))) return true;
    return false;
  }),rocks.length);
  check(district + ': all stone vertices inside the solid edge',rocks.every(g=>{
    const a=g.attributes.position;
    for(let i=0;i<a.count;i++) if(!pushFromSolids({x:a.getX(i),z:a.getZ(i)},0.001))return false;
    return true;
  }));
}
check('swimmer and hull clear riprap, coping within 1.2 m swim reach',[
  [299.8,-60,1,0],[-299.8,-60,-1,0],[-3,-149.8,0,-1],[-773,-150.2,0,-1],
  [-1080.2,0,-1,0],[-479.8,79,1,0],[-910,150.2,0,1]
].every(([x,z,nx,nz])=>[0.5,0.85,1.4].every(r=>{
  const p={x:x+nx,z:z+nz};
  if(!pushFromSolids(p,r))return false;
  const d=(p.x-x)*nx+(p.z-z)*nz;
  return d>=1.3+r && (r!==0.5 || d-0.725<=1.2);
})));
const east=HALCYON.banks[1], bay=east.bay;
const modules=all.filter(p=>p.model==='seawallStraight' && p.x===bay.fixed).sort((a,b)=>a.z-b.z);
check('east kit spans 16..32 between both quay ends with the toe inland',
  modules.length===2 && modules[0].bounds[4]===16 && modules[0].bounds[5]===modules[1].bounds[4] &&
  modules[1].bounds[5]===32 && modules.every(p=>p.bounds[0]>=east.faceX && p.bounds[0]<east.faceX+1.2) &&
  [16,32].every(z=>east.walls.some(e=>e.fixed===east.faceX && (e.a0===z || e.a1===z))));
check('both promenade sets face the planned direction', HALCYON.banks.every(b=>b.furniture.every(f=>
  all.some(p=>p.model===f.model && p.x===f.x && p.z===f.z && p.yaw===f.yaw && p.collider))));
check('buried wall seats removed', !L.props.lines.some(l=>l.kind==='wall' && l.x0===HALCYON.oldPropX &&
  l.z0<east.cut.a1 && l.z1>east.cut.a0));
check('no stub wall, coping or rail crosses a walking gap', HALCYON.openings.every(o=>
  arrays.causeway[0].every(g=>{
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    return min.y>2 || max.y<0.05 || min.z>o.z+0.5 || max.z<o.z-0.5 || min.x>=o.x1 || max.x<=o.x0;
  })));
check('old east kit bay is inland and both new quays are dry', depthAt(-299.8,19) === 0 &&
  HALCYON.rects.every(r=>[[r.x0,r.z0],[r.x1,r.z1],[(r.x0+r.x1)/2,(r.z0+r.z1)/2]].every(([x,z])=>
    onLand(x,z) && depthAt(x,z) === 0 && waveAt(x,z,17) === 0)));
check('land and roof heights keep deck priority', HALCYON.banks.every(b=>
  b.slabs.every(r=>L.surf.at((r.x0+r.x1)/2,(r.z0+r.z1)/2,1) === 0)) &&
  HALCYON.lots.every(l=>L.surf.at(l.cx,l.cz) === l.roofY && L.surf.at(l.cx,l.cz,1) === 0) &&
  L.surf.at(-390,53) > 9.5 && Math.abs(depthAt(-390,53) - 3.14) < 1e-6);
check('flat openings clear and closed rails keep both sides apart', HALCYON.openings.every(g=>{
  const n = g.z < 53 ? -1 : 1, x = (g.x0+g.x1)/2;
  return [0.6,1].every(r=>!clampToWorld({x,z:g.z},r,1) &&
    [-1,1].every(side=>{
      const p = {x:g.x0-1,z:g.z+side*n*0.2};
      return clampToWorld(p,r,1) && (p.z-g.z)*side*n > r;
    }));
}));
check('new seawalls attenuate the swell on both banks', HALCYON.banks.every(b=>
  shoreDist(b.faceX + 0.5*b.dir,25) === 0.5 && waveAt(b.faceX + b.dir*6,25,17) === 0));
for(const [mode,total] of [['boat',2795],['air',2801]]) {
  const grid=navGrid(L,mode);
  let wet=0, throat=0;
  for(let j=0;j<grid.h;j++)for(let i=0;i<grid.w;i++) {
    const x=grid.x0+(i+.5)*grid.cs, z=grid.z0+(j+.5)*grid.cs;
    if(x<=-480 || x>=-300 || z< -150 || z>150 || !grid.cost[j*grid.w+i])continue;
    wet++;
    if(z>=46 && z<=62)throat++;
  }
  check(mode+': wet survey cells and open throat', wet===total && throat===55, [wet,throat]);
}
const beam=2.352;
const roads=makeRoads(), drive=navGrid(L,'drive');
let driveCells=0;
for(let j=0;j<drive.h;j++)for(let i=0;i<drive.w;i++) {
  const x=drive.x0+(i+.5)*drive.cs, z=drive.z0+(j+.5)*drive.cs;
  if(x> -480 && x< -300 && z>=-150 && z<=150 && drive.cost[j*drive.w+i])driveCells++;
}
check('drive graph and crossing cells retain the survey counts', roads.nodes.length===65 && roads.edges.length===154 &&
  [64,65].every(i=>roads.edges[i].len===258) && driveCells===360, [roads.nodes.length,roads.edges.length,driveCells]);
check('both water modes still route straight through the crown', ['boat','air'].every(mode=>[80,20].every(z=>{
  const r=route(L,mode,-390,z,-390,100-z);
  return r.ok && !r.tail && Math.abs(r.len-60)<1e-6 && waterShare(r.pts,mode==='air')===1;
})));
check('largest beam clears every throat centre', [-410,-406,-402,-398,-394,-390,-386,-382,-378,-374,-370]
  .every(x=>[46,50,54,58,62].every(z=>!pushFromSolids({x,z},beam))));
check('full-beam circles clear outside corners and stop at both shoulder turns', HALCYON.banks.every(b=>{
  const x=b.faceX-b.dir*10;
  const side={x:b.faceX+b.dir,z:30}, south={x,z:70.4};
  const step={x:b.edges[3].fixed+b.dir,z:74};
  return [side,south,step].every(p=>pushFromSolids(p,beam) && depthAt(p.x,p.z)>0 &&
    !pushFromSolids({...p},beam) && halcyonShoreDistance(p.x,p.z)>=beam-1e-6);
}));
check('lit key walls within 25 m, no lamp in a bay or opening', lamps.length>=44 && KEY_WALLS.every(run=>{
  const [along,fixed,lo,hi,gap]=run, cuts=waterfrontCuts('key',...run);
  if(gap)cuts.push({a0:gap[0],a1:gap[1]});
  const row=lamps.filter(l=>Math.abs((along?l.z:l.x)-fixed)<0.3).map(l=>along?l.x:l.z).filter(a=>a>=lo&&a<=hi);
  for(let a=lo;a<=hi;a++){
    if(cuts.some(c=>a>=c.a0&&a<=c.a1))continue;
    if(!row.some(v=>Math.abs(a-v)<=25))return false;
  }
  return row.every(a=>!cuts.some(c=>a>=c.a0&&a<=c.a1));
}),lamps);
check('harbour beacon has a green halo at its lens',keyGlows.some(([x,y,z,c,r])=>
  x===-483&&z===146&&Math.abs(y-4.05)<0.05&&c==='#3dff8b'&&r>=3));
const runs=[p=>p.z===-147.6,p=>p.z===-147,p=>p.x===-1077,p=>p.x===-483,p=>p.x===297.5,p=>p.x===-297.5,p=>p.z===147];
check('long walls mix furniture and vary adjacent rescue stands',runs.every(onRun=>{
  const row=all.filter(p=>p.collider&&onRun(p)).sort((a,b)=>a.x-b.x||a.z-b.z);
  const rings=row.filter(p=>p.model==='lifebuoyStand');
  return row.some(p=>p.model==='warningSign') && rings.length>0 &&
    rings.every((p,i)=>!i || p.seed!==rings[i-1].seed);
}));
check('no unusable stair geometry', all.every(p => p.model !== 'seawallStairs'));
check('wall cuts retain the trestle opening', JSON.stringify(outsideBays(-1080, -796.2,
  [...WATERFRONT_RUNS.key.filter(r => r.alongX), {a0: -884.3, a1: -875.7}])) ===
  JSON.stringify([[-1080,-1028],[-1020,-884.3],[-875.7,-860],[-852,-796.2]]));
const snapshots = {}, span = new THREE.Group();
span.name = 'Halcyon Causeway';
for (const [district, [S,N]] of Object.entries(arrays)) {
  const solids = merge(S), glow = merge(N), stats = L.waterfront[district];
  check(district + ': non-indexed merge and finite attributes', [solids,glow].every(g => g && !g.index &&
    ['position','normal','color'].every(k => g.attributes[k] && [...g.attributes[k].array].every(Number.isFinite))));
  check(district + ': zero new meshes and bounded triangles', stats.extraMeshes === 0 &&
    stats.solidTris + stats.glowTris <= ({old:10300, causeway:3600, key:14500})[district], stats.solidTris+stats.glowTris);
  const boundsOK = stats.pieces.every(p => {
    const [start,count] = p.solid, attr = solids.attributes.position;
    const b = [Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity];
    for (let i=start; i<start+count; i++) for(let c=0;c<3;c++) {
      const v=attr.array[i*3+c]; b[c*2]=Math.min(b[c*2],v); b[c*2+1]=Math.max(b[c*2+1],v);
    }
    return b.every((v,i)=>Math.abs(v-p.bounds[i])<1e-5) && (!p.glow || p.glow[0]+p.glow[1] <= glow.attributes.position.count);
  });
  check(district + ': recorded ranges contain actual merged models', boundsOK);
  if (district === 'key') check('key: aWin is zero on all inserted solids; absent on glow',
    [...solids.attributes.aWin.array].every(v=>v===0) && !glow.attributes.aWin);
  // Independent builds must reproduce the vertex bytes, including colour and glow, in the browser.
  const hash = (g, range, packed = {}) => {
    let h=2166136261;
    for(const k of ['position','normal','color']) {
      const a=g.attributes[k], scale=packed[k], bytes=scale
        ? Uint8Array.from(a.array.subarray(range[0]*3,(range[0]+range[1])*3),v=>Math.round(v*scale))
        : new Uint8Array(a.array.buffer,a.array.byteOffset+range[0]*a.itemSize*4,range[1]*a.itemSize*4);
      for(const v of bytes) h=Math.imul(h^v,16777619)>>>0;
    }
    return h;
  };
  const heights = (g,[start,count])=>Array.from({length:count},(_,i)=>g.attributes.position.getY(start+i));
  snapshots[district] = stats.pieces.map(p=>({model:p.model,x:p.x,y:p.y,z:p.z,
    solid:hash(solids,p.solid,{color:255,normal:district==='causeway'?127:0}),glow:p.glow ? hash(glow,p.glow) : null,
    rest:p.model==='channelBuoy'?[heights(solids,p.solid),heights(glow,p.glow)]:null}));
  if(district==='causeway') {
    span.add(tagWaterfront(new THREE.Mesh(solids),district,'solid'),tagWaterfront(new THREE.Mesh(glow),district,'glow'));
    const lights=createGlow(span,spanGlows.length);
    spanGlows.forEach(g=>lights.add(...g));
    const tick=bindChannelMarkers(span,stats), markers=stats.pieces.filter(p=>p.model==='channelBuoy');
    check('paired green and red navigation halos north and south',[-5,83].every(z=>
      [CHANNEL_X0-3,CHANNEL_X1+3].every((x,i)=>markers.some(p=>p.z===z&&p.x===x&&
        spanGlows[p.halo][3]===(i?'#ff384c':'#3dff8b')&&spanGlows[p.halo][4]>=3))));
    const base=solids.attributes.position.getY(0);
    let synced=true;
    for(const t of [0,0.5,2,5,9,0]){
      tick(t);
      for(const p of markers){
        const dy=waveAt(p.x,p.z,t), rest=snapshots.causeway[stats.pieces.indexOf(p)].rest;
        const moved=(g,[start],ys)=>ys.every((y,i)=>Math.abs(g.attributes.position.getY(start+i)-y-dy)<1e-5);
        synced &&= moved(solids,p.solid,rest[0]) && moved(glow,p.glow,rest[1]) &&
          Math.abs(lights.points.geometry.attributes.position.getY(p.halo)-p.y-2.85-dy)<1e-5;
      }
    }
    check('body, lens and halo share the now calm water without moving bridge',synced && solids.attributes.position.getY(0)===base &&
      markers.every(p=>waveAt(p.x,p.z,2)===0));
  }
}
check('registered footprints off roads', footprintsOnRoad().length===0, footprintsOnRoad());
check('registered props and seats off roads', propsOnRoad(L).length===0, propsOnRoad(L));
const overlap = (p,b,m=0) => p.bounds[0]<b.x1+m && p.bounds[1]>b.x0-m && p.bounds[4]<b.z1+m && p.bounds[5]>b.z0-m;
check('actual model bounds off carriageways (existing parapet inset retained)', all.every(p=>
  ROAD_RECTS.every(r=>!overlap(p,r)) || (p.model==='waterfrontRailing' && p.x < -300 && p.x > -480 &&
    (p.bounds[5] <= 44.5 || p.bounds[4] >= 61.5))));
check('furniture clear of buildings and existing props', all.filter(p=>p.collider).every(p=>
  L.solids.every(b=>!overlap(p,b)) && previousProps.every(b=>!overlap(p,b.c?
    {x0:b.x-b.r,x1:b.x+b.r,z0:b.z-b.r,z1:b.z+b.r}:b))));
check('six usable bench seats registered', L.props.seats.filter(s=>s.kind==='bench' &&
  all.some(p=>p.model==='waterfrontBench' && Math.hypot(s.x-p.x,s.z-p.z)<1.1)).length===6);
check('pier footprints and stunt landing untouched', all.every(p=>![PIER,MPIER,
  {x0:-812,x1:-768,z0:238,z1:300}].some(b=>overlap(p,b,3))));
check('beach and trestle mouth untouched', all.every(p=>!overlap(p,{x0:-300,x1:300,z0:78,z1:180}) &&
  !overlap(p,{x0:BRIDGE.x-BRIDGE.w/2,x1:BRIDGE.x+BRIDGE.w/2,z0:BRIDGE.z0,z1:BRIDGE.z1},3)));
check('all five swim exits retain a clear approach and landing', LADDERS.length===5 && LADDERS.every(l=>
  nearLadder(l.x+l.s*.95,l.z)===l && all.every(p=>!overlap(p,{x0:l.x-3,x1:l.x+3,z0:l.z-3,z1:l.z+3}))));
check('full bridge channel remains clear', all.every(p=>!overlap(p,{x0:CHANNEL_X0,x1:CHANNEL_X1,z0:20,z1:90})));
check('channel markers sit at waterline', all.filter(p=>p.model==='channelBuoy').every(p=>Math.abs(p.y+.48-WL)<1e-6));
const swimPoints = [];
for(let z=20;z<=90;z+=5)for(const x of [-405,-390,-375]) { const p={x,z};pushFromSolids(p,1,-2);swimPoints.push(p.x===x&&p.z===z); }
check('swimmer/boat collision corridor through bridge unchanged', swimPoints.every(Boolean));
const spots = Object.values(BERTHS).flatMap(b=>[b,b.ring]).concat(RENTAL_SITES.flatMap(s=>[s.ring,...s.slots]));
check('rental and boarding areas clear', spots.every(s=>all.every(p=>!overlap(p,{x0:s.x-4,x1:s.x+4,z0:s.z-4,z1:s.z+4}))));
const distance = (p,a,b) => {
  const dx=b[0]-a[0], dz=b[1]-a[1], t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[1])*dz)/(dx*dx+dz*dz)));
  return Math.hypot(p.x-a[0]-t*dx,p.z-a[1]-t*dz);
};
check('scheduled boat routes retain 20 m clearance', Object.values(ROUTES).every(route=>route.every((a,i)=>
  all.every(p=>distance(p,a,route[(i+1)%route.length])>20))));
console.log(JSON.stringify({results,snapshots,stats:Object.fromEntries(Object.entries(L.waterfront).map(([k,v])=>
  [k,{pieces:v.pieces.length,solidTris:v.solidTris,glowTris:v.glowTris}]))}));
"""

BROWSER_GEOMETRY = r"""expected => {
    const g=__neon, rows=[], check=(n,c,d='')=>rows.push([n,!!c,c?'':d]), meshes={};
    g.scene.traverse(o=>{const t=o.userData.waterfront;if(t)(meshes[t.district+':'+t.batch]||=[]).push(o);});
    const hash=(geo,range,rest,dy)=>{
        let h=2166136261;
        for(const k of ['position','normal','color']){
            const a=geo.attributes[k];
            if(!a || range[0]+range[1]>a.count) return null;
            // Both towns keep the float normal probe. Check the actual GPU
            // representation for packed colours and the causeway's normals.
            const scale=a.isInterleavedBufferAttribute && (k==='color'?255:k==='normal' && !a.probe?127:0);
            let bytes=scale
                ? Uint8Array.from({length:range[1]*3},(_,i)=>Math.round(a[['getX','getY','getZ'][i%3]](range[0]+Math.floor(i/3))*scale))
                : new Uint8Array(a.array.buffer,a.array.byteOffset+range[0]*a.itemSize*4,range[1]*a.itemSize*4);
            // Verify every animated height before restoring the rest pose in a private copy for the byte check.
            if(k==='position' && rest){
                bytes=bytes.slice();
                const xyz=new Float32Array(bytes.buffer);
                for(let i=0;i<rest.length;i++){
                    if(Math.abs(xyz[3*i+1]-rest[i]-dy)>1e-5)return null;
                    xyz[3*i+1]=rest[i];
                }
            }
            for(const v of bytes)h=Math.imul(h^v,16777619)>>>0;
        }
        return h;
    };
    check('six existing merged solid/glow batches',Object.keys(meshes).length===6 && Object.values(meshes).every(a=>a.length===1));
    for(const district of ['old','causeway','key']){
        const s=meshes[district+':solid']?.[0], n=meshes[district+':glow']?.[0], stats=g.L.waterfront?.[district];
        check(district+': wired to owning batches',!!s && !!n && s.parent===n.parent && !!stats);
        if(!s || !n || !stats)continue;
        check(district+': one material, no extra geometry groups', !Array.isArray(s.material) && !Array.isArray(n.material) &&
            s.geometry.groups.length===0 && n.geometry.groups.length===0 && stats.extraMeshes===0);
        check(district+': all placed vertices and colours match Node geometry',stats.pieces.length===expected[district].length &&
            stats.pieces.every((p,i)=>{
                const e=expected[district][i];
                const dy=e.rest?s.parent.children.find(o=>o.isPoints&&o.geometry.attributes.aSize)
                    .geometry.attributes.position.getY(p.halo)-p.y-2.85:0;
                return Number.isFinite(dy) && Math.abs(dy)<=0.51 && p.model===e.model && p.x===e.x && p.y===e.y && p.z===e.z &&
                    hash(s.geometry,p.solid,e.rest?.[0],dy)===e.solid &&
                    (p.glow ? hash(n.geometry,p.glow,e.rest?.[1],dy) : null)===e.glow;}));
        if(district==='key')check('key aWin: all waterfront vertices are plain solids',stats.pieces.every(p=>{
            const a=s.geometry.attributes.aWin;if(!a)return false;
            for(let i=p.solid[0];i<p.solid[0]+p.solid[1];i++)if(a.getX(i)!==0)return false;return true;
        }));
    }
    const old=meshes['old:solid']?.[0], key=meshes['key:solid']?.[0], bridge=meshes['causeway:solid']?.[0];
    for(const [district,body] of [['old',old],['key',key]]) {
        const a=body?.geometry.attributes, p=a?.position;
        const lots=g.L.solids.filter(s=>s.halcyon && (s.x0 < -390 ? 'key' : 'old')===district);
        const roofs=new Set();
        let quay=false;
        for(let i=0;p && i<p.count;i++) {
            const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
            if(x<=-480 || x>=-300 || z<8 || z>76)continue;
            if(Math.abs(y-1.03)<0.001 && Math.abs(x-(district==='key'?-416:-364))<1.5)quay=true;
            if(y<3.9)continue;
            for(const l of lots)if(x>=l.x0 && x<=l.x1 && z>=l.z0 && z<=l.z1 && Math.abs(y-l.h-.05)<.001)roofs.add(l.halcyon);
        }
        check(district+': three lot roofs and quay in T-040 packed parent', roofs.size===3 && quay &&
            a.color.normalized && a.normal.normalized && a.color.isInterleavedBufferAttribute && a.normal.isInterleavedBufferAttribute,
            [Array.from(roofs),quay]);
    }
    check('three distinct owners; causeway stays outside district LOD',old && key && bridge &&
        old.parent!==key.parent && key.parent!==bridge.parent && old.parent!==bridge.parent && bridge.parent.name==='Halcyon Causeway');
    const furniture=Object.values(g.L.waterfront||{}).flatMap(s=>s.pieces).filter(p=>p.collider);
    const overlap=(p,b)=>p.bounds[0]<b.x1 && p.bounds[1]>b.x0 && p.bounds[4]<b.z1 && p.bounds[5]>b.z0;
    check('furniture clear after all district builders run',furniture.length===41 && furniture.every(p=>
        g.L.solids.every(b=>!overlap(p,b)) && g.L.props.cols.filter(c=>c.tag!=='waterfront' && !c.off &&
            (c.y0===undefined || c.y0<p.bounds[3])).every(c=>!overlap(p,c.c?
                {x0:c.x-c.r,x1:c.x+c.r,z0:c.z-c.r,z1:c.z+c.r}:c))));
    check('all furniture has a collider',g.L.props.cols.filter(c=>c.tag==='waterfront').length===furniture.length);
    return rows;
}"""


def shoreline_case(argv):
    parser = argparse.ArgumentParser()
    parser.add_argument('--geometry', action='store_true')
    args = parser.parse_args(argv)
    results = []

    def check(name, passed, detail=''):
        results.append(bool(passed))
        print(('PASS ' if passed else 'FAIL ') + name + (f': {detail}' if detail else ''), flush=True)

    try:
        proc = subprocess.run(['node', '--input-type=module'], input=GEOMETRY, text=True,
                              capture_output=True, cwd=ROOT, encoding='utf-8', check=True)
        data = json.loads(proc.stdout)
        for row in data['results']:
            check(*row)
        print('Geometry triangles (not viewperf): ' + json.dumps(data['stats']), flush=True)
        if not args.geometry:
            from common import boot, sync_playwright
            with sync_playwright() as p:
                browser, page, errors = boot(p)
                try:
                    for row in page.evaluate(BROWSER_GEOMETRY, data['snapshots']):
                        check(*row)
                    for probe in ('footprints().bad', 'propsOnRoad()', 'doorCheck()', 'beachCheck()', 'parkedCheck().bad'):
                        found = page.evaluate('__neon.debug.' + probe)
                        check('runtime ' + probe, found == [], found if found else '')
                    exits = page.evaluate("""() => {
                        const g=__neon, p=g.player, step=1/30, still={move:0,strafe:0};
                        return [-440,-340].map(x=>{
                            p.vault.reset();
                            g.debug.foot(x,-1.74,7.45); p.yaw=0;
                            g.swim.update(step,still,g.cam);
                            g.swim.update(step,{...still,jump:true},g.cam);
                            const climb=p.vault.move?.kind;
                            for(let i=0;i<25 && p.vault.active;i++)p.vault.step(step);
                            const coping=p.vault.onCoping() && !g.swim.wet;
                            p.vault.release(false);
                            const vault=p.vault.probe();
                            if(vault?.kind==='vault')p.vault.start(vault);
                            for(let i=0;i<16 && p.vault.active;i++)p.vault.step(step);
                            return {x,climb,coping,kind:vault?.kind,z:p.pos.z,y:p.pos.y};
                        });
                    }""")
                    for exit in exits:
                        check(f'swim mantles onto coping and vaults inland at {exit["x"]}',
                              exit.get('climb') == 'mantle' and exit['coping'] and exit.get('kind') == 'vault'
                              and exit['z'] > 9.44 and abs(exit['y']) < 0.1, exit)
                    recoveries = page.evaluate("""() => {
                        const g=__neon, boats=g.boats;
                        g.debug.leave();
                        boats.gift('motor','#dddddd');
                        const results=[[-439,26,0],[-430,75,Math.PI]].map(([x,z,yaw])=>{
                            const w={id:'motor',x,z,yaw,helm:true};
                            const b=boats.own.motor, clear=boats.hullClear(b.spec,w);
                            const depth=g.debug.seaFn(x,z).depth;
                            const loaded=boats.resumeAboard(w), fixed=[b.x,b.z,b.yaw];
                            const safe=boats.hullClear(b.spec,b);
                            boats.debug.sim(1/30);
                            const holds=b.x===fixed[0] && b.z===fixed[1];
                            boats.drop(); boats.debug.homeAll();
                            return {depth,clear,loaded,safe,holds,fixed,yaw};
                        });
                        return results;
                    }""")
                    for i, recovery in enumerate(recoveries):
                        check(('old save within the new lot', 'old save with only the bow across the shore')[i],
                              (recovery['depth'] > 0) == bool(i) and not recovery['clear'] and recovery['loaded']
                              and recovery['safe'] and recovery['holds'] and recovery['fixed'][2] == recovery['yaw'],
                              recovery)
                    # Existing boat simulation: both directions through the full channel.
                    page.evaluate('__neon.debug.leave()')
                    page.evaluate('__neon.boats.debug.rent(0)')
                    for x, z, yaw, south in [(-390, 80, 3.141592653589793, False), (-390, 25, 0, True)]:
                        page.evaluate('a=>__neon.boats.debug.put(...a)', [x, z, yaw])
                        state = page.evaluate('__neon.boats.debug.sim(4,1,0)')
                        check('boat through channel ' + ('south' if south else 'north'),
                              state['b']['z'] > 65 if south else state['b']['z'] < 40, state['b'])
                    # I-002 east fender and its mirror, both ways at cruising speed.
                    passes = page.evaluate("""() => {
                        const g=__neon, d=g.boats.debug, rows=[];
                        // Return the ski at the pontoon so the next interaction rents the airboat.
                        d.put(-802.7,161,0);
                        d.e();
                        if(d.rent(2)?.on!=='airboat') throw Error('airboat rental failed');
                        for(const x of [-369,-411])for(const dir of [1,-1]){
                            d.put(x,53-dir*40,dir>0?0:Math.PI);
                            const hp=g.vehicle.hp;
                            g.vehicle.vz=dir*30;
                            const s=d.sim(2.8,1);
                            rows.push([x,dir,hp,s.b]);
                        }
                        d.put(-776.6,165,0);
                        d.e();
                        return rows;
                    }""")
                    for x, direction, hp, b in passes:
                        check(f'airboat fender x={x} direction={direction}', b and hp > 0 and
                              b['hp'] == hp and not b['down'] and abs(b['x']-x) < 0.1 and
                              (b['z']-53)*direction > 30, b)
                    # Check the actual E interaction at each original ladder, not just its registry.
                    page.evaluate('__neon.debug.leave()')
                    for x, z, side in [(34,175,-1),(46,200,1),(34,227,-1),(-784,196,1),(-796,214,-1)]:
                        page.evaluate('a=>__neon.debug.foot(...a)', [x+side*1.1, -1.74, z])
                        page.wait_for_function('__neon.swim.wet && __neon.swim.state().ladder', timeout=30000)
                        check(f'touch climb available {x},{z}', page.evaluate("__neon.swim.touchButtons().some(b=>b[0]==='KeyE')"))
                        page.keyboard.press('KeyE')
                        page.wait_for_function("__neon.swim.mode==='climb'", timeout=30000)
                        # Advance the existing climb deterministically on slow software renderers.
                        page.evaluate("""() => {
                            const g=__neon;
                            for(let i=0;i<100 && g.swim.mode==='climb';i++)g.swim.update(1/30,{},g.cam);
                        }""")
                        pos = page.evaluate('[__neon.player.pos.x,__neon.player.pos.y,__neon.player.pos.z]')
                        check(f'swim exit {x},{z}', not page.evaluate('__neon.swim.wet') and
                              abs(pos[0]-(x-side*1.35))<1 and abs(pos[1])<.4 and abs(pos[2]-z)<1, pos)
                    check('no page errors', errors == [], errors if errors else '')
                finally:
                    browser.close()
    except Exception as exc:
        detail = exc.stderr if isinstance(exc, subprocess.CalledProcessError) else str(exc)
        check('test execution', False, detail)
    print(f'{sum(results)}/{len(results)} passed; {len(results)-sum(results)} failed', flush=True)
    raise SystemExit(0 if all(results) else 1)


# Full-fleet allocation and rendered boat light pixels
def boatlights(page, check):
    js = page.evaluate
    shader_errors = []
    page.on('console', lambda msg: shader_errors.append(msg.text)
            if msg.type == 'error' and 'WebGLProgram' in msg.text else None)
    page.emulate_media(reduced_motion='reduce')
    fleet = js("""() => {
        const g = __neon, fleet = g.boats;
        g.paused = true;
        const ownedTypes = ['jetski', 'runabout', 'sport', 'motor', 'airboat'];
        for (const id of ownedTypes) fleet.gift(id, '#f9edda');
        const before = Object.values(fleet.own).map(b => b.g).sort((a, b) => a - b);
        const loans = ownedTypes.map((id, i) => fleet.loan(id, {x: -70 + 25 * i, z: 360, yaw: 0}));
        fleet.reset();
        fleet.ensureOwned();
        const after = Object.values(fleet.own).map(b => b.g).sort((a, b) => a - b);
        const capacity = g.scene.getObjectByName('boat-halos').geometry.attributes.aSize.count;
        const slots = fleet.boats.map(b => b.g);
        return { owned: before.length, loans: loans.length, capacity,
            unique: new Set(slots).size === slots.length, max: Math.max(...slots),
            reused: before.every((slot, i) => slot === after[i]) };
    }""")
    check('all five owned and loan types keep distinct halo slots',
          fleet['owned'] == fleet['loans'] == 5 and fleet['unique'] and fleet['max'] + 4 < fleet['capacity'])
    check('reset and repurchase reuse the owned hull slots', fleet['reused'])
    page.wait_for_function('!__neon.busy')

    active = js("""() => {
        const g = __neon, fleet = g.boats;
        g.debug.time(21);
        g.camera.position.set(40, 5, 300);
        g.env.setWeather('clear');
        Object.assign(g.env.w, {cloud: 0.12, rain: 0, fog: 0});
        g.env.update(0);
        fleet.update(1/30, { throttle: 0, steer: 0 });
        const halos = g.scene.getObjectByName('boat-halos');
        const a = halos.geometry.attributes.aSize;
        const loan = fleet.loaned, ketch = fleet.boats.find(b => b.type === 'marigold');
        return { player: g.vehicle === loan, last: [0, 1, 2].map(i => a.getX(loan.g + i)),
            cabin: a.getX(ketch.g + 3) };
    }""")
    check('the fifth loan is driven and keeps all three navigation lights',
          active['player'] and all(size > 0 for size in active['last']))
    check('the evening ketch keeps its cabin halo', active['cabin'] > 0)

    js("""() => {
        const g = __neon, fleet = g.boats, camera = g.camera, renderer = g.renderer, scene = g.scene;
        const strips = scene.getObjectByName('boat-strips'), halos = scene.getObjectByName('boat-halos');
        const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        const origin = camera.position.clone();
        const targets = new Map();
        function add(name, b, len, side = 1) { targets.set(name, {b, len, side}); }
        for (const [id, b] of Object.entries(fleet.own)) add('owned ' + id, b, b.len);
        for (const id of ['jetski', 'airboat', 'kayak']) {
            const b = fleet.rentals.find(b => b.type === id);
            add('rental ' + id, b, b.len);
        }
        for (const b of fleet.boats.filter(b => b.role === 'ai')) add('traffic ' + b.type, b, b.len);
        add('player at the helm', fleet.loaned, fleet.loaned.len);
        add('Driftwood cruiser', {x: 24, y: -0.35, z: 176, yaw: 0.4}, 6);
        add('Driftwood sailboat', {x: 58, y: -0.35, z: 196, yaw: -2.6}, 7);
        const marina = g.L.key.marina.boats.at(-1);
        add('Starboard sailboat', {...marina, y: -0.2}, 7 * marina.s);
        const home = g.L.venues.houseboat.b;
        add('houseboat', {x: home.cx, y: 0, z: home.cz, yaw: 0}, 14);

        function place({b, len, side}) {
            const d = Math.max(7, len * 1.15), c = Math.cos(b.yaw), s = Math.sin(b.yaw);
            camera.position.set(b.x + side * c * d - s * d * 0.15, b.y + Math.max(2, d * 0.22),
                                b.z - side * s * d - c * d * 0.15);
            origin.set(b.x, b.y + 0.65, b.z);
            camera.lookAt(origin);
            camera.updateMatrixWorld();
            g.districts.update(camera);
            g.env.update(0);
        }

        function render() {
            renderer.info.reset();
            renderer.render(scene, camera);
            const {calls, triangles} = renderer.info.render;
            return {calls, triangles};
        }

        window.boatLightProbe = {
            targets: [...targets.keys()],
            daylight() {
                g.debug.time(12);
                place(targets.get('owned motor'));
                render();
                return { clock: strips.material.uniforms.uNight.value, strips: strips.visible, halos: halos.visible };
            },
            pixels(name) {
                g.debug.time(21);
                place(targets.get(name));
                // The lighting contribution is measured on the same frozen hull and sea pixels.
                // The sample stays below the masts, and the separate halo pass is disabled.
                const left = Math.floor(w * 0.12), bottom = Math.floor(h * 0.29);
                const width = w - 2 * left, height = Math.ceil(h * 0.42);
                const read = () => {
                    const pixels = new Uint8Array(width * height * 4);
                    gl.readPixels(left, bottom, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
                    return pixels;
                };
                halos.material.visible = false;
                try {
                    strips.layers.disable(0);
                    const before = render(), dark = read();
                    strips.layers.enable(0);
                    const after = render(), lit = read();
                    let brighter = 0;
                    for (let i = 0; i < lit.length; i += 4) {
                        if (Math.max(lit[i] - dark[i], lit[i + 1] - dark[i + 1], lit[i + 2] - dark[i + 2]) >= 20)
                            brighter++;
                    }
                    return {brighter, calls: after.calls - before.calls,
                        tris: after.triangles - before.triangles, before};
                } finally {
                    strips.layers.enable(0);
                    halos.material.visible = true;
                }
            },
        };
    }""")
    check('daytime submits neither the strip mesh nor the glow batch',
          js('boatLightProbe.daylight()'), {'clock': 0, 'strips': False, 'halos': False})
    for name in js('boatLightProbe.targets'):
        sample = js('name => boatLightProbe.pixels(name)', name)
        check(f"{name}: brighter hull pixels ({sample['brighter']})", sample['brighter'] >= 8)
        budget = sample['before']
        check(f"{name}: strip budget ({budget['calls']} + {sample['calls']} calls, "
              f"{budget['triangles']} + {sample['tris']} tris)",
              sample['calls'] == 1 and 0 < sample['tris'] <= budget['triangles'] * 0.10
              and sample['calls'] <= budget['calls'] * 0.10)
    check('no shader errors', shader_errors, [])


# Solano seawall clearance and navigation fog halos
SEAWALL = """() => {
    const g = __neon, p = g.player;
    const yaw = -Math.PI / 2;
    const idle = {move:0, strafe:0, up:false, jump:false, sprint:false, dive:false};
    // The shorter exposed wall now spaces this lamp at z=-51.25.
    const z = g.L.key.wallLamps.find(l => l.x === -480 && Math.abs(l.z + 51.25) < 0.1).z;
    function probe(x, y, z, wet) {
        p.vault.reset();
        g.busy = null;
        g.swim.sleep(g.cam);
        g.debug.foot(x, y, z);
        p.yaw = g.cam.yaw = yaw;
        p.onGround = !wet;
        if (wet) for (let i = 0; i < 90; i++) g.swim.update(1 / 60, idle, g.cam);
        return p.vault.probe();
    }
    const blocked = probe(-477.95, -1.74, z, true);
    const blockedVault = probe(-479.4, 1.015, z, false);
    const open = [z - 0.9, -60].map(at => {
        const climb = probe(-477.95, -1.74, at, true);
        const vault = climb && probe(climb.to.x, climb.to.y, climb.to.z, false);
        return [climb?.kind, vault?.kind, vault?.to.x, vault?.water];
    });
    return {blocked: blocked?.kind, blockedVault: blockedVault?.kind, open};
}"""

NAVIGATION = """() => {
    const g = __neon, lights = [];
    g.scene.traverse(o => {
        const a = o.geometry?.attributes;
        if (!o.isPoints || !a.aFogReach) return;
        for (let i = 0; i < a.aFogReach.count; i++) {
            const reach = a.aFogReach.getX(i);
            if (reach <= 0) continue;
            const x = a.position.getX(i), z = a.position.getZ(i);
            const green = a.aColor.getY(i) > a.aColor.getX(i);
            const distance = x === -483 ? 250 : 150;
            const t = Math.max(0, Math.min(1, (distance - reach * 0.45) / (reach * 0.55)));
            lights.push({x, z, green, tail: 0.48 * (1 - t * t * (3 - 2 * t))});
        }
    });
    return lights;
}"""


def solano_waterfront(page, check):
    page.evaluate('__neon.paused = true')
    probe(page, check, 'seawall post blocks mantle and vault, nearby routes work', SEAWALL,
        lambda r: not r.get('blocked') and not r.get('blockedVault') and
        all(a == 'mantle' and b == 'vault' and x < -480 and not wet for a, b, x, wet in r['open']))
    # The reclaimed quay moved the north pair to z=-5.
    probe(page, check, 'only the four channel markers and harbour beacon retain coloured fog halos', NAVIGATION,
        lambda rows: len(rows) == 5 and all(0.15 < r['tail'] < 0.5 for r in rows)
        and sorted((round(r['x']), r['z'], r['green']) for r in rows)
          == [(-483, 146, True), (-417, -5, True), (-417, 83, True),
              (-363, -5, False), (-363, 83, False)])


if __name__ == '__main__':
    run_cases(
        ('shoreline', shoreline_case),
        ('boat-lights', lambda _: run(boatlights)),
        ('solano-waterfront', lambda _: run(solano_waterfront, vw=960, vh=540)),
        default_options='shoreline',
    )
