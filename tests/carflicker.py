"""Record visible car changes in live play and fixed views, Low and High.

Run against a prepared debug build: python tests/carflicker.py --seconds 60
--report keeps diagnostic counts but does not fail for flicker; harness errors still fail.
--out saves summaries/events; --frames also saves every 400 m per-frame sample.
Durations and the rolling 10 s swap limit use wall time; gameSeconds and frame gaps
are reported too, since software rendering advances the clamped simulation slowly.
--scenario swaps sweeps all 14 parked types across both bands without frame timing.
--scenario fleet steps four game minutes (one old-town, three Solano Key); use
--fleet-baseline before.json to gate the late moving population against a prior build.
"""
import argparse
import json
import math
from pathlib import Path

from common import ARGS, CHROME, ROOT, sync_playwright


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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--seconds', type=float, default=60)
    parser.add_argument('--report', action='store_true')
    parser.add_argument('--frames', action='store_true')
    parser.add_argument('--out', type=Path)
    parser.add_argument('--html', type=Path, default=Path(ROOT) / 'dist/index.html')
    parser.add_argument('--seed', type=int, default=1312)
    parser.add_argument('--scenario', choices=('live', 'swaps', 'fleet'), default='live')
    parser.add_argument('--fleet-baseline', type=Path)
    parser.add_argument('--tiers', nargs='+', choices=('low', 'high'), default=['low', 'high'])
    parser.add_argument('--views', nargs='+', choices=VIEWS, default=list(VIEWS))
    parser.add_argument('--modes', nargs='+', choices=('follow', 'shot', 'shot-offset'), default=['follow', 'shot'])
    args = parser.parse_args()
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


if __name__ == '__main__':
    main()
