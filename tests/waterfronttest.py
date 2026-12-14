"""T-005: merged waterfront geometry, placements and retained water/road access.

python tests/waterfronttest.py --geometry  # Node only; no build, browser or Python packages
python tests/waterfronttest.py             # also checks the built game using common.py
"""
import argparse
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]

# Kept here so the same geometry check is available in the offline sandbox and to the dispatcher.
GEOMETRY = r"""
import * as THREE from 'three';
import { merge } from './src/core/util.js';
import { makeLayout, footprintsOnRoad, propsOnRoad, ROAD_RECTS, PIER, MPIER } from './src/world/layout.js';
import { LADDERS, nearLadder, pushFromSolids, WL } from './src/world/sea.js';
import { BRIDGE } from './src/world/park.js';
import { CHANNEL_X0, CHANNEL_X1 } from './src/world/causewaySpan.js';
import { BERTHS, RENTAL_SITES, ROUTES } from './src/vehicles/boatmodels.js';
import { addEdges, addCauseway } from './src/world/edges.js';
import { WATERFRONT_RUNS, waterfrontBuilder, addWaterfrontFurniture, outsideBays } from './src/world/waterfront.js';
const results = [];
const check = (name, pass, detail = '') => results.push([name, !!pass, pass ? '' : detail]);
const L = makeLayout(), previousProps = L.props.cols.slice();
const arrays = { old: [[], []], causeway: [[], []], key: [[], []] };
addEdges(arrays.old[0], [], [], L, arrays.old[1]);
addCauseway(arrays.causeway[0], arrays.causeway[1], [], [], L);
const withWin = g => { g.setAttribute('aWin', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; };
const w = waterfrontBuilder(L, 'key', ...arrays.key, withWin);
WATERFRONT_RUNS.key.forEach(w.wall);
addWaterfrontFurniture(w, 'key');
const all = Object.values(L.waterfront).flatMap(s => s.pieces);
check('47 A2 pieces across three owners', all.length === 47, all.length);
check('8 seawalls, 20 rails, 2 channel markers', ['seawallStraight','waterfrontRailing','channelBuoy'].map(m => all.filter(p => p.model === m).length).join() === '8,20,2');
check('no unusable stair geometry', all.every(p => p.model !== 'seawallStairs'));
check('wall cuts retain the trestle opening', JSON.stringify(outsideBays(-1080, -796.2,
  [...WATERFRONT_RUNS.key.filter(r => r.alongX), {a0: -884.3, a1: -875.7}])) ===
  JSON.stringify([[-1080,-1028],[-1020,-884.3],[-875.7,-860],[-852,-796.2]]));
const snapshots = {};
for (const [district, [S,N]] of Object.entries(arrays)) {
  const solids = merge(S), glow = merge(N), stats = L.waterfront[district];
  check(district + ': non-indexed merge and finite attributes', [solids,glow].every(g => g && !g.index &&
    ['position','normal','color'].every(k => g.attributes[k] && [...g.attributes[k].array].every(Number.isFinite))));
  check(district + ': zero new meshes and bounded triangles', stats.extraMeshes === 0 &&
    stats.solidTris + stats.glowTris <= ({old:6200, causeway:2300, key:8100})[district], stats);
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
  const hash = (g, range) => {
    let h=2166136261;
    for(const k of ['position','normal','color']) {
      const a=g.attributes[k], bytes=new Uint8Array(a.array.buffer,a.array.byteOffset+range[0]*a.itemSize*4,range[1]*a.itemSize*4);
      for(const v of bytes) h=Math.imul(h^v,16777619)>>>0;
    }
    return h;
  };
  snapshots[district] = stats.pieces.map(p=>({model:p.model,x:p.x,y:p.y,z:p.z,
    solid:hash(solids,p.solid),glow:p.glow ? hash(glow,p.glow) : null}));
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
    const hash=(geo,range)=>{
        let h=2166136261;
        for(const k of ['position','normal','color']){
            const a=geo.attributes[k];
            if(!a || range[0]+range[1]>a.count) return null;
            const bytes=new Uint8Array(a.array.buffer,a.array.byteOffset+range[0]*a.itemSize*4,range[1]*a.itemSize*4);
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
            stats.pieces.every((p,i)=>{const e=expected[district][i];return p.model===e.model && p.x===e.x && p.y===e.y && p.z===e.z &&
                hash(s.geometry,p.solid)===e.solid && (p.glow ? hash(n.geometry,p.glow) : null)===e.glow;}));
        if(district==='key')check('key aWin: all waterfront vertices are plain solids',stats.pieces.every(p=>{
            const a=s.geometry.attributes.aWin;if(!a)return false;
            for(let i=p.solid[0];i<p.solid[0]+p.solid[1];i++)if(a.getX(i)!==0)return false;return true;
        }));
    }
    const old=meshes['old:solid']?.[0], key=meshes['key:solid']?.[0], bridge=meshes['causeway:solid']?.[0];
    check('three distinct owners; causeway stays outside district LOD',old && key && bridge &&
        old.parent!==key.parent && key.parent!==bridge.parent && old.parent!==bridge.parent && bridge.parent.name==='Halcyon Causeway');
    const furniture=Object.values(g.L.waterfront||{}).flatMap(s=>s.pieces).filter(p=>p.collider);
    const overlap=(p,b)=>p.bounds[0]<b.x1 && p.bounds[1]>b.x0 && p.bounds[4]<b.z1 && p.bounds[5]>b.z0;
    check('furniture clear after all district builders run',furniture.length===16 && furniture.every(p=>
        g.L.solids.every(b=>!overlap(p,b)) && g.L.props.cols.filter(c=>c.tag!=='waterfront' && !c.off &&
            (c.y0===undefined || c.y0<p.bounds[3])).every(c=>!overlap(p,c.c?
                {x0:c.x-c.r,x1:c.x+c.r,z0:c.z-c.r,z1:c.z+c.r}:c))));
    check('all furniture has a collider',g.L.props.cols.filter(c=>c.tag==='waterfront').length===furniture.length);
    return rows;
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--geometry', action='store_true')
    args = parser.parse_args()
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
                    # Existing boat simulation: both directions through the full channel.
                    page.evaluate('__neon.debug.leave()')
                    page.evaluate('__neon.boats.debug.rent(0)')
                    for x, z, yaw, south in [(-390, 80, 3.141592653589793, False), (-390, 25, 0, True)]:
                        page.evaluate('a=>__neon.boats.debug.put(...a)', [x, z, yaw])
                        state = page.evaluate('__neon.boats.debug.sim(4,1,0)')
                        check('boat through channel ' + ('south' if south else 'north'),
                              state['b']['z'] > 65 if south else state['b']['z'] < 40, state['b'])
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


if __name__ == '__main__':
    main()
