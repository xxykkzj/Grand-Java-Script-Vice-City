"""Protect Sawgrass wildlife and activities, lagoon navigation, lighting, and stunt rewards."""
import argparse
import json
import math
import os
import sys
import time
from pathlib import Path

from common import ARGS, CHROME, ROOT, boot, probe, reload_fresh_game, run_cases, sync_playwright
from smoke import run


# Park layout, wildlife photography, and the slalom
res=[]
def ok(n,c,e=''):
    res.append((n,bool(c))); print(('PASS ' if c else 'FAIL ')+n, e if isinstance(e,str) else json.dumps(e)[:400], flush=True)


def park_case(_argv):
    with sync_playwright() as p:
        b,pg,errs=boot(p, vw=960, vh=540); J=pg.evaluate; D='__neon.debug'
        J(f"{D}.time(10)")
        ok('checks: propsOnRoad', J(f"{D}.propsOnRoad()")==[], J(f"{D}.propsOnRoad()"))
        ok('checks: footprints', J(f"{D}.footprints().bad")==[], J(f"{D}.footprints().bad"))
        ok('checks: doorCheck', J(f"{D}.doorCheck()")==[], J(f"{D}.doorCheck()"))
        ok('checks: beachCheck (+park)', J(f"{D}.beachCheck()")==[], J(f"{D}.beachCheck()")[:6])
        print('park world', J(f"{D}.parkWorld()"))
        # T-034: inspect the rendered batches as well as placement data, so missing geometry cannot pass.
        stakes=J("""(() => {
        const pw = __neon.parkWorld, stakes = pw.bankStakes || [], a = pw.glow.points.geometry.attributes;
        const body = pw.group.getObjectByName('park-structures'), caps = pw.group.getObjectByName('park-emissive');
        const hasVertex = (mesh, x, y, z, r) => {
            if (!mesh) return false;
            const p = mesh.geometry.attributes.position;
            for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)-x)<r && Math.abs(p.getY(i)-y)<r && Math.abs(p.getZ(i)-z)<r) return true;
            return false;
        };
        const mud = [[-846,412,3.4],[-873,449,3.2],[-912,452,3],[-905,488,3.3],[-831,475,3.1],[-946,444,2.9],[-812,494,3],[-870,418,2.8]];
        const firm = [[-880,472,8,7],[-960,486,7,6]];
        const bad = stakes.filter(s => {
            const b = (s.kind === 'mud' ? mud : firm)[s.bank];
            if (!b) return true;
            const onBank = Math.hypot((s.x-b[0])/b[2], (s.z-b[1])/(b[3] || b[2])) <= 1.01;
            const y = __neon.debug.parkSeaFn(s.x,s.z).bed, i = s.glowIndex;
            return !onBank || y < -0.58 || Math.abs(y-s.y)>0.02 ||
                !hasVertex(body,s.x,s.y-0.05,s.z,0.065) || !hasVertex(caps,s.x,s.y+1.02,s.z,0.115) ||
                Math.abs(a.position.getX(i)-s.x)>0.001 || Math.abs(a.position.getY(i)-s.y-1.02)>0.001 || Math.abs(a.position.getZ(i)-s.z)>0.001 ||
                a.aSize.getX(i)<1 || a.aSize.getX(i)>1.2 || a.aColor.getX(i)<0.4 || a.aColor.getX(i)>0.5 || a.aBase.getX(i)!==0;
        });
        return { count: stakes.length, mud: mud.map((_,i)=>stakes.filter(s=>s.kind==='mud'&&s.bank===i).length),
            firm: firm.map((_,i)=>stakes.filter(s=>s.kind==='firm'&&s.bank===i).length), bad };
    })()""")
        ok('amber stakes mark all eight mudbanks and both firm hummocks', stakes['count']==16 and stakes['mud']==[1]*8 and stakes['firm']==[4]*2, stakes)
        ok('stakes are rooted on banks with rendered caps and dim night halos', stakes['count']==16 and stakes['bad']==[], stakes['bad'])
        # The game caps dt at 50 ms. Sample fixed distances while W is down so a slow
        # renderer can reach the ramp and a fast one cannot overshoot the deck.
        car=J(f"{D}.asType('sedan', -880, 132, 0)"); J(f"{D}.drive(__neon.vehicles.cars[{car}])"); J(f"{D}.camYaw(0)")
        snapshot="""() => {const v=__neon.vehicle;return v&&{x:+v.x.toFixed(1),z:+v.z.toFixed(1),y:+(v.y||0).toFixed(2),sink:!!v.sink,sp:+Math.hypot(v.vx,v.vz).toFixed(1)}}"""
        pos=lambda: J(snapshot)
        stage=[]; deck=[]
        # The flat deck begins at z=150 and the road resumes at z=292 (world/park.js).
        for z0, target in [(132, 152), (205, 220), (274, 294)]:
            J(f"{D}.put(__neon.vehicle, -880, {z0}, 0)")
            pg.keyboard.down('KeyW')
            try:
                samples=J("""async target => {
                const read = """ + snapshot + """, samples = [];
                const deadline = performance.now() + 90000;
                let elapsed = 0;
                do {
                    await new Promise(requestAnimationFrame);
                    const p = read();
                    samples.push(p);
                    if (!p || p.sink || p.z >= target) break;
                    elapsed += __neon.dt;
                } while (elapsed < 4 && performance.now() < deadline);
                return samples;
            }""", target)
            finally:
                pg.keyboard.up('KeyW')
            if z0 == 205: deck=samples
            stage.append(samples[-1])
        ok('car up the abutment onto the deck', stage[0]['z']>=150 and abs(stage[0]['y']-0.6)<0.05 and not stage[0]['sink'], stage[0])
        on = [p for p in deck if p and p['z'] > 207 and abs(p['y']-0.6) < 0.05 and not p['sink']]
        ok('car along the trestle deck', len(on) >= 2 and on[-1]['z']-on[0]['z'] >= 5 and not stage[1]['sink'], on[-1] if on else deck[-3:])
        ok('car down onto the park road', stage[2]['z']>=292 and abs(stage[2]['y'])<0.05 and not stage[2]['sink'], [stage[2], J(f"{D}.parkSeaFn({stage[2]['x']},{stage[2]['z']})")])
        # steering at the rail: the car stays between the guard rails
        J(f"{D}.put(__neon.vehicle, -876.5, 220, 1.2)"); J("(()=>{const v=__neon.vehicle; v.vx=10; v.vz=3;})()"); time.sleep(2)
        q=pos(); ok('the guard rails hold the car', abs(q['x']+880)<3.0 and not q['sink'], q)
        # a car pushed off the hammock onto the marsh is kept on firm ground
        J(f"{D}.put(__neon.vehicle, -905, 386, 0)"); J("(()=>{const v=__neon.vehicle; v.vx=0; v.vz=12;})()"); time.sleep(3)
        q=pos(); ok('cars stay on firm ground in the park', not q['sink'] and J(f"__neon.debug.parkSeaFn({q['x']},{q['z']}).depth")==0, [q, J(f"{D}.parkSeaFn({q['x']},{q['z']})")])
        J(f"{D}.leave()"); time.sleep(0.5)
        # --- the airboat: rent at the outpost dock, open water, the flats, a mudbank, firm ground refused, a ramp hop
        B='__neon.boats.debug'
        r=J(f"{B}.rent(3)"); ok('rent an airboat at the park dock', r and r['on']=='airboat' and r['role']=='rent', r and r['b'])
        J(f"{D}.time(12); __neon.env.setWeather('clear'); Object.assign(__neon.env.w, {{cloud:0,rain:0,fog:0}}); __neon.env.update(0); {B}.sim(1/30)")
        light_day=J(f"{B}.lighting()")
        J(f"{D}.time(22); __neon.env.update(0); {B}.sim(1/30)")
        light_night=J(f"{B}.lighting()")
        dock_rings=[r for r in light_night['rings'] if r['id'] in ('park','parkKayak')]
        ok('dock ring peak color is 0.5', len(dock_rings)==2 and all(0.49<=max(r['color'])<=0.51 for r in dock_rings), dock_rings)
        ok('night airboat halos shrink to 0.95 / 0.95 / 1.10 m', light_night['night']>0.99 and len(light_night['airboats'])>=2 and all(all(abs(x-y)<0.02 for x,y in zip(a['sizes'],[0.95,0.95,1.1])) for a in light_night['airboats']), light_night)
        # a clear noon still carries a little night (env.nightU about 0.04), so the halos follow the same 1 - 0.5 * night rule
        ok('day airboat halos retain their original size', light_day['night']<0.1 and all(all(abs(x-y*(1-0.5*light_day['night']))<0.02 for x,y in zip(a['sizes'],[1.9,1.9,2.2])) for a in light_day['airboats']), light_day)
        # Drive into both real firm islands at review speed and top speed, in daylight and after dark.
        groundings=J("""(() => {
        const B = __neon.boats.debug, v = __neon.vehicle, rows = [], audio = __neon.audio, thud = audio.thud;
        let sounds = 0; audio.thud = (...args) => { sounds++; return thud.apply(audio,args); };
        try {
            for (const hour of [12,22]) for (const speed of [10,31]) for (const [x,z] of [[-880,484],[-960,497]]) {
                __neon.debug.time(hour); __neon.env.update(0); B.put(x,z,Math.PI);
                v.vz = -speed; v.groundCd = 0;
                const hp = v.hp, before = B.state().stats.groundings || 0, s0 = sounds;
                let hit = false;
                for (let i=0;i<90;i++) { B.sim(1/30,1); if ((B.state().stats.groundings || 0)>before) { hit = true; break; } }
                const after = Math.hypot(v.vx,v.vz), contactZ = v.z;
                B.sim(2,1); const heldLoss = hp-v.hp;
                B.sim(2,-1);
                rows.push({hour,speed,x,hit,after,loss:hp-v.hp,heldLoss,sound:sounds>s0,backed:v.z-contactZ,down:!!v.down});
            }
        } finally { audio.thud = thud; }
        return rows;
    })()""")
        ok('eight fast groundings slow to <= 15% with zero damage and a sound', len(groundings)==8 and all(q['hit'] and q['after']<=q['speed']*0.15 and q['loss']<=0 and q['heldLoss']<=0 and q['sound'] and not q['down'] for q in groundings), groundings)
        ok('airboat can reverse clear after grounding', all(q['backed']>2 for q in groundings), groundings)
        J(f"{B}.put(-830, 368, Math.PI/2)"); s1=J(f"{B}.sim(4, 1, 0)"); ok('airboat on open water (fast)', s1['b']['speed']>20, s1['b'])
        wake_night=J(f"{B}.lighting()")
        ok('night airboat wake strength is capped at 0.5 and lamp at 0.4', any(0.3<a['wake']<=0.501 for a in wake_night['airboats']) and 0.39<=wake_night['wakeLamp']<=0.41, wake_night)
        J(f"{D}.time(10); __neon.env.update(0)")
        J(f"{B}.put(-866, 415, 0)"); s2=J(f"{B}.sim(1.5, 1, 0)"); ok('airboat over the marsh flats', s2['b']['z']>418 and not s2['b']['down'], [s2['b'], J(f"{D}.parkSeaFn({s2['b']['x']},{s2['b']['z']})")])
        J(f"{B}.put(-846, 404, 0)"); s3=J(f"{B}.sim(1.2, 0.7, 0)"); ok('airboat slides over mud', s3['b']['y']>-0.45, s3['b'])
        J(f"{B}.put(-900, 398, Math.PI)"); s4=J(f"{B}.sim(3, 1, 0)"); fd=J(f"__neon.boats.debug.state().b"); ok('airboat refuses firm ground', fd['z']>385 and J(f"{D}.parkSeaFn({fd['x']},{fd['z']-3}).depth")>=0, [fd, J("document.getElementById('toast').textContent")])
        J(f"{B}.put(-866, 418, 0)"); s5=J(f"{B}.sim(3, 1, 0)"); ok('airboat jumps a dock ramp', s5['maxAir']>0.4 and s5['stats'].get('rampHops',0)>=1, {'maxAir': s5['maxAir'], 'hops': s5['stats'].get('rampHops'), 'landed': s5['stats'].get('airLandings')})
        # Boat simulation alone never ticks the audio mixer. Sample after a live
        # frame with the airboat still selected, even on a slow software renderer.
        engine=J("""async () => {
        const g = __neon, boat = g.vehicle;
        await new Promise(requestAnimationFrame);
        return boat && boat === g.vehicle && boat.spec.kind === 'airboat' && g.debug.engineState();
    }""")
        ok('airboat engine sound profile', engine and engine['profile']=='airboat', engine)
        fan=J("(()=>{const v=__neon.vehicle;return v&&v.parts&&[+v.fanSpin.toFixed(1), +v.parts.fan.rotation.z.toFixed(2), +v.rudder.toFixed(2)]})()")
        J(f"{B}.sim(0.6, 1, 1)"); fan2=J("(()=>{const v=__neon.vehicle;return v&&v.parts&&[+v.fanSpin.toFixed(1), +v.parts.fan.rotation.z.toFixed(2), +v.rudder.toFixed(2)]})()")
        ok('fan spins, rudders turn', fan2 and fan2[0]>20 and abs(fan2[2])>0.2, [fan, fan2])
        # Drive the fixture positions at 15 m/s in fixed 30 Hz steps, independent of rendering speed.
        run_slalom = """withAlbum => {
        const g = __neon, park = g.park, dt = 1/30;
        const cash = g.money;
        let previous, run;
        for (let i = 0, gate; (gate = park.debug.slalomGate(i)); i++) {
            const [x, z, yaw] = gate;
            for (const offset of [-3, 3]) {
                const px = x + offset * Math.sin(yaw), pz = z + offset * Math.cos(yaw);
                const [fromX, fromZ] = previous || [px, pz];
                const steps = Math.max(1, Math.ceil(Math.hypot(px - fromX, pz - fromZ) / 0.5));
                for (let step = 1; step <= steps; step++) {
                    const f = step / steps;
                    g.boats.debug.put(fromX + (px - fromX)*f, fromZ + (pz - fromZ)*f, yaw);
                    park.update(dt);
                    run ||= park.S.slalom;
                }
                previous = [px, pz];
                if (withAlbum && i === 1) park.debug.key('KeyL');
            }
        }
        return {best: {...g.save.park.best}, missed: run?.missed, finished: !park.S.slalom, award: g.money - cash};
    }"""
        first = J(run_slalom, True)
        best = first['best'].get('slalom', 0)
        ok('slalom finishes without misses and pays the first prize', first['finished'] and
           first.get('missed') == 0 and best > 1 and first['best'].get('last') == best and first['award'] == 500, first)
        J(f"{B}.e()"); time.sleep(0.5)
        # --- Ranger Sunny
        J(f"{D}.time(10)"); J(f"{D}.park.sunny()"); time.sleep(1.2)
        J(f"{D}.park.talk()"); time.sleep(0.6)
        ok('Sunny talks', J(f"{D}.park.state().say"), J(f"{D}.park.state().say"))
        # --- the firewatch tower and its telescope
        J(f"{D}.park.towerFoot()"); time.sleep(0.6); J(f"{D}.park.e()"); time.sleep(2.5)
        st=J(f"{D}.park.state()"); ok('climb the firewatch tower', st['tower'] and st['view']['far']>1.2, {'tower': st['tower'], 'view': st['view'], 'y': J("__neon.player.pos.y")})
        J(f"{D}.park.toScope()"); time.sleep(0.6); m0=J("__neon.money"); J(f"{D}.park.e()"); time.sleep(3)
        st=J(f"{D}.park.state()"); ok('coin telescope zooms the camera', st['scope'] and st['scope']['kind']=='scope' and J("__neon.camera.fov")<40 and abs(m0-J("__neon.money")-1)<0.01, {'scope': st['scope'], 'fov': J("__neon.camera.fov"), 'paid': m0-J("__neon.money")})
        J(f"{D}.park.zoom(6)"); time.sleep(1); print('  scope fov', J("__neon.camera.fov"), 'label', J(f"{D}.park.state().scope"))
        J(f"{D}.park.key('Escape')"); time.sleep(0.5)
        ok('telescope closes', not J(f"{D}.park.state().scope") and not J("__neon.busy"), J(f"{D}.park.state().busy"))
        # --- the wildlife: a gator basking (photograph it for the album), then too close: it slides in and goes under
        J(f"{D}.time(10.5)")
        J("__neon.fauna.animals.filter(a=>a.species==='gator').forEach(a=>{a.st='bask';a.t=0;a.x=a.home.x;a.z=a.home.z;})")
        gi=0
        g0=J("(()=>{const a=__neon.fauna.gatorAt(0);return {x:a.x,z:a.z,st:a.st}})()")
        J(f"{D}.foot({g0['x']-4}, 0, {g0['z']-19})"); time.sleep(2)
        fa=J(f"{D}.fauna()"); ok('gators bask on the mudbanks', sum(1 for g in fa['by']['gator'] if g['st']=='bask')>=5, [g['st'] for g in fa['by']['gator']])
        J(f"{D}.park.key('KeyB')"); time.sleep(1)
        lab=J(f"{D}.park.aim({g0['x']}, -0.3, {g0['z']})"); time.sleep(1.2)
        fr=J(f"{D}.park.frame()"); m0=J("__neon.money")
        ok('the camera recognises an album page', fr['page']=='gator_bask', fr)
        J(f"{D}.park.key('Space')"); time.sleep(1.5)
        st=J(f"{D}.park.state()")
        ok('photograph it for real: page + reward + snapshot', 'gator_bask' in st['park']['album'] and J("__neon.money")>=m0+250 and 'gator_bask' in st['thumbs'], {'album': list(st['park']['album'].keys()), 'cash+': J("__neon.money")-m0, 'thumbs': st['thumbs'], 'toast': J("document.getElementById('toast').textContent")})
        J(f"{D}.park.key('KeyB')"); time.sleep(0.5)
        J(f"{D}.foot({g0['x']}, 0, {g0['z']-6})"); time.sleep(1)
        for _ in range(70):
            st0=J("__neon.fauna.gatorAt(0).st")
            if st0=='under': break
            time.sleep(1)
        ok('the gator slides into the water and submerges', st0=='under' and J("__neon.fauna.stats.slides")>=1, {'st': st0, 'stats': J("__neon.fauna.stats")})
        # spoonbills: walk up to a feeding flock and it bursts into flight
        sb=J("(()=>{const a=__neon.fauna.first('spoonbill');return {x:a.x,z:a.z,st:a.st}})()")
        t0=J("__neon.fauna.stats.takeoffs")
        J(f"{D}.foot({sb['x']+6}, 0, {sb['z']+6})"); time.sleep(4)
        ok('spoonbills take off when approached', J("__neon.fauna.stats.takeoffs")>t0 and any(b['st'] in ('takeoff','fly') for b in J(f"{D}.fauna()")['by']['spoonbill']), {'takeoffs': J("__neon.fauna.stats.takeoffs")-t0, 'sts': [b['st'] for b in J(f"{D}.fauna()")['by']['spoonbill']]})
        # the panther: never by day; at dusk it crosses the clearing, and seen close it melts back into the trees
        ok('no panther by day', J(f"{D}.faunaPanther()")=='not dusk', J(f"{D}.faunaPantherState()"))
        J(f"{D}.time(19.6)"); time.sleep(0.5)
        ok('the panther crosses the clearing at dusk', J(f"{D}.faunaPanther()")=='crossing' and J(f"{D}.faunaPantherState()")['on'], J(f"{D}.faunaPantherState()"))
        ps=J(f"{D}.faunaPantherState()"); J(f"{D}.foot({ps['x']+8}, 0, {ps['z']+8})"); time.sleep(3)
        ok('it retreats when seen close', J(f"{D}.faunaPantherState()")['st'] in ('retreat','hidden') and J("__neon.fauna.stats.pantherFled")>=1, J(f"{D}.faunaPantherState()"))
        # the album screen
        J(f"{D}.park.key('KeyL')"); time.sleep(1)
        ok('the album opens (key)', J("__neon.busy")=='album' and J("!document.getElementById('palbum').hidden"), J("document.querySelector('#palbum .ah').textContent"))
        J(f"{D}.park.key('Escape')"); time.sleep(0.4)
        ok('the album closes', not J("__neon.busy"), J("__neon.busy"))
        J(f"{D}.park.sunny()"); time.sleep(1); J(f"{D}.park.talk()"); time.sleep(0.5)
        ok('Sunny reacts to the new photo', J(f"{D}.park.state().say"), J(f"{D}.park.state().say"))
        # parked cars: the spare pool parks in the park's car park too
        J(f"{D}.foot(-905, 0, 336)"); time.sleep(6)
        pc=J(f"{D}.parkedCheck()"); ok('checks: parkedCheck', pc['bad']==[], pc)
        ok('checks: parkCheck', J(f"{D}.parkCheck()")==[], J(f"{D}.parkCheck()")[:5])
        # --- Sawgrass at night (T-033): boardwalk, lot/picnic, tower, clearing campfire and tunnel markers
        nl=J("""(() => {
        const pw = __neon.parkWorld, nl = pw.nightLamps || {}, pools = pw.poolLamps || [];
        const minD = (x, z) => pools.reduce((b, [px, pz]) => Math.min(b, Math.hypot(x - px, z - pz)), 1e9);
        let bwMax = 0, pathMax = 0;
        const seg = (x0, z0, x1, z1, cb) => {
            const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2));
            for (let i = 0; i <= n; i++) cb(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n);
        };
        for (const s of [[-973.5,312,-941,312],[-973.5,392.5,-941,392.5],[-941,312,-941,392.5],[-973.5,312,-973.5,392.5],[-939.75,340.25,-930.75,340.25],[-974.75,328.25,-983.75,328.25]])
            seg(...s, (x, z) => { bwMax = Math.max(bwMax, minD(x, z)); });
        const trails = [
            [[-900,322],[-908,338],[-916,343],[-930,340.25]],
            [[-916,343],[-912,360],[-896,372]],
            [[-870,380],[-860,381],[-854.4,377]],
            [[-984,328.25],[-992,322],[-998,322]],
            [[-990,324],[-1004,334],[-1012,344],[-1024,352],[-1030,340],[-1020,320],[-1004,312]],
        ];
        const blocked = [];
        const cols = __neon.L.props.cols.filter(o => !o.off && o.y0 === undefined);
        const hitCol = (x, z, m) => cols.find(o => o.c ? Math.hypot(x - o.x, z - o.z) < o.r + m : x > o.x0 - m && x < o.x1 + m && z > o.z0 - m && z < o.z1 + m);
        for (const tr of trails) for (let j = 1; j < tr.length; j++) seg(...tr[j - 1], ...tr[j], (x, z) => {
            pathMax = Math.max(pathMax, minD(x, z));
            const h = hitCol(x, z, 0.35);
            if (h) blocked.push([+x.toFixed(1), +z.toFixed(1)]);
        });
        // tunnel markers stay outside the navigable mangrove (w 9) and spring-run (w 7) channel lanes
        const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0; return Math.hypot(x - ax - dx * t, z - az - dz * t); };
        const polyD = (x, z, pts) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, segD(x, z, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return d; };
        const chM = [[-990,428],[-1022,431],[-1046,427],[-1090,424]], chS = [[-1004,428],[-1005.5,445],[-1004,463]];
        const tunnelBad = (nl.tunnel || []).filter(([x, z]) => polyD(x, z, chM) < 4.5 || polyD(x, z, chS) < 3.5);
        const campSeats = __neon.L.props.seats.filter(s => s.kind === 'log' && Math.hypot(s.x + 1012.5, s.z - 328.5) < 4.5).length;
        return { counts: pw.stats.lamps || {}, bwMax: +bwMax.toFixed(1), pathMax: +pathMax.toFixed(1), blocked, tunnelBad, campSeats };
    })()""")
        cnt=nl['counts']
        ok('night lamps present (boardwalk, lot, picnic, tower, clearing, tunnel)',
           cnt.get('boardwalk',0)>=22 and cnt.get('lot',0)>=9 and cnt.get('picnic',0)>=5 and cnt.get('tower',0)>=7 and cnt.get('clearing',0)>=6 and cnt.get('tunnel',0)>=10, cnt)
        ok('boardwalk and main paths within 14 m of a lamp pool', nl['bwMax']<=14 and nl['pathMax']<=14, {'bwMax': nl['bwMax'], 'pathMax': nl['pathMax']})
        ok('no new props block park paths or tunnel channels', nl['blocked']==[] and nl['tunnelBad']==[], {'blocked': nl['blocked'][:6], 'tunnelBad': nl['tunnelBad']})
        ok('west clearing campfire has log seats', nl['campSeats']>=8, {'campSeats': nl['campSeats']})
        # clearing campfire flames: off by day, lit at night
        J(f"{D}.foot(-1007, 0, 336); __neon.camera.position.set(-1007, 2, 336); {D}.time(12); __neon.env.update(0); __neon.parkWorld.update(__neon.camera, 0)")
        day_fire=J("__neon.parkWorld.campState.fire.lit")
        J(f"__neon.camera.position.set(-1007, 2, 336); {D}.time(22); __neon.env.setWeather('clear'); Object.assign(__neon.env.w, {{cloud:0.1,rain:0,fog:0}}); __neon.env.update(0); __neon.parkWorld.update(__neon.camera, 0)")
        night_fire=J("__neon.parkWorld.campState.fire.lit")
        ok('clearing campfire is night-only', (not day_fire) and bool(night_fire), {'day': day_fire, 'night': night_fire})
        pg.reload(timeout=180000)
        pg.wait_for_function("""window.__neon?.debug && !document.querySelector('#go').disabled &&
        document.querySelector('#go').offsetParent""", timeout=180000)
        J("document.querySelector('#go').click()")
        pg.wait_for_function('__neon.started && __neon.saves.stats.restored', timeout=180000)
        restored = J("__neon.save.park.best")
        ok('Continue retains both slalom records', best > 1 and restored == first['best'], restored)
        J(f"{D}.leave(); {B}.rent(3)")
        repeat = J(run_slalom, False)
        ok('an equal slalom run pays no second first prize',
           best > 1 and repeat == {**first, 'award': 0}, repeat)
        ok('no page errors', not errs, errs[:10])
        print('errors', errs[:10])
        b.close()
    print('SUMMARY', sum(1 for r in res if r[1]), '/', len(res))
    sys.exit(0 if all(passed for _,passed in res) else 1)


# Lagoon integration and optional profiling
SHOT = [-818, 7, 338, -818, -0.6, 368]
VIEWS = {
    'lagoon-day': [12, 'clear', [-841.6, 1.2, 366], SHOT],
    'lagoon-night': [22, 'clear', [-841.6, 1.2, 366], SHOT],
}

# Advance the real boat simulation and the production park hook together, one fixed step at a time.
PADDLE = """([seconds, throttle]) => {
    const g = __neon;
    for (let i = 0; i < Math.round(seconds * 30); i++) {
        g.boats.debug.sim(1 / 30, throttle, 0);
        g.parkWorld.update(g.camera, 1 / 30);
    }
    return {glow: g.parkWorld.lagoonGlow.state(), boat: g.boats.debug.state(),
            badges: [...g.save.park.badges], toast: document.getElementById('toast').textContent};
}"""

# Same scene, camera, and instant: detaching the effect is the control. Do not compare unrelated frames.
DRAW_DELTA = """() => {
    const g = __neon, r = g.renderer, root = g.parkWorld.lagoonGlow.group, parent = root.parent;
    const target = r.getRenderTarget(), auto = r.info.autoReset, shadows = r.shadowMap.autoUpdate;
    const draw = () => { r.info.reset(); r.render(g.scene, g.camera);
        return {calls: r.info.render.calls, tris: r.info.render.triangles}; };
    try {
        r.setRenderTarget(null); r.info.autoReset = false; r.shadowMap.autoUpdate = false;
        draw(); const withEffect = draw();
        parent.remove(root); const without = draw();
        return {withEffect, without, calls: withEffect.calls - without.calls,
                tris: withEffect.tris - without.tris};
    } finally { parent.add(root); r.setRenderTarget(target); r.info.autoReset = auto; r.shadowMap.autoUpdate = shadows; }
}"""

BRIGHTNESS = """() => {
    const g = __neon, r = g.renderer, surface = g.parkWorld.lagoonGlow.surface;
    const gl = r.getContext(), target = r.getRenderTarget(), count = surface.count;
    const shadows = r.shadowMap.autoUpdate;
    const pixels = () => {
        r.render(g.scene, g.camera);
        const data = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
        gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, data);
        return data;
    };
    try {
        r.setRenderTarget(null); r.shadowMap.autoUpdate = false;
        surface.count = 1; const quiet = pixels();
        surface.count = count; const disturbed = pixels();
        let gain = 0, brighter = 0;
        for (let i = 0; i < quiet.length; i += 4) {
            const d = disturbed[i] + disturbed[i + 1] + disturbed[i + 2] - quiet[i] - quiet[i + 1] - quiet[i + 2];
            gain += d; if (d > 0) brighter++;
        }
        return {gain, brighter};
    } finally { surface.count = count; r.setRenderTarget(target); r.shadowMap.autoUpdate = shadows; }
}"""


def checks():
    results = []

    def ok(name, condition, detail=None):
        results.append(bool(condition))
        print(('PASS ' if condition else 'FAIL ') + name,
              '' if detail is None else json.dumps(detail, ensure_ascii=False)[:600], flush=True)

    with sync_playwright() as p:
        for tier in ('low', 'high'):
            browser = None
            try:
                browser, page, errors = boot(p)
                page.on('console', lambda msg: errors.append(msg.text)
                        if msg.type == 'error' and any(s in msg.text for s in
                        ('Shader Error', 'VALIDATE_STATUS', 'GL_INVALID_OPERATION')) else None)
                js = page.evaluate
                label = lambda name: f'{tier}: {name}'
                js("""([tier, shot]) => {
                    const g = __neon; g.debug.gfx(tier); g.adaptive.enabled = false;
                    g.env.speed = 0; g.debug.time(22); g.debug.foot(-841.6, 1.2, 366);
                    g.debug.shot(shot); g.camera.position.set(...shot.slice(0, 3));
                    g.camera.lookAt(...shot.slice(3));
                }""", [tier, SHOT])
                page.wait_for_function('__neon.parkWorld.lagoonGlow?.state().visible', timeout=180000)
                js('__neon.paused = true')
                state = lambda: js('__neon.parkWorld.lagoonGlow.state()')
                current_version = js('JSON.parse(__neon.saves.exportFile()).save.v')

                def hour(h):
                    return js("""h => { const g = __neon; g.debug.time(h); g.env.update(0);
                        g.parkWorld.update(g.camera, 0); return g.parkWorld.lagoonGlow.state(); }""", h)

                ok(label('night effect reached through the frame loop'), state()['visible'])
                ok(label('200 reed motes in one Points draw'), js("""(() => {
                    const q = __neon.parkWorld.lagoonGlow;
                    return q.state().motes === 200 && q.life.isPoints && q.group.children.length === 2;
                })()"""))
                day = hour(12)
                ok(label('day hides and clears the layer'), not day['visible'] and day['live'] == 0)
                delta = js(DRAW_DELTA)
                ok(label('day adds zero draw calls and triangles'), delta['calls'] == 0 and delta['tris'] == 0, delta)
                rented = js("""(() => { const g = __neon;
                    const site = g.boats.rentals.find(b => b.type === 'kayak').site;
                    g.boats.debug.rent(site); return g.vehicle?.spec.kind === 'kayak'; })()""")
                ok(label('rent a real park kayak'), rented)
                if not rented:
                    raise RuntimeError('kayak rental did not board')
                js('__neon.boats.debug.put(-830, 368, Math.PI / 2)')
                before = state()['samples']
                day_run = js(PADDLE, [3, 1])
                ok(label('day paddling emits no glow or discovery'), day_run['glow']['samples'] == before
                   and day_run['glow']['badge'] not in day_run['badges'], day_run['glow'])
                js('__neon.boats.debug.put(-830, 368, Math.PI / 2)')
                night = hour(22)
                run = js(PADDLE, [3, 1])
                glow = run['glow']
                ok(label('kayak travels through lagoon'), run['boat']['b']['x'] > -828, run['boat']['b'])
                ok(label('real wakes brighten the lagoon'), glow['samples']['wake'] > night['samples']['wake']
                   and glow['energy']['wake'] > night['energy']['wake'], glow['energy'])
                ok(label('paddle strokes add luminous ripples'), glow['samples']['paddle'] > night['samples']['paddle']
                   and glow['energy']['paddle'] > 0, glow['energy'])
                brightness = js(BRIGHTNESS)
                ok(label('wake pulses brighten rendered pixels'), brightness['gain'] > 0
                   and brightness['brighter'] > 0, brightness)
                ok(label('first night paddle earns Sunny line and badge'), glow['badge'] in run['badges']
                   and glow['samples']['discoveries'] == 1 and 'TINY WATER LIGHTS' in run['toast'], run['toast'])
                again = js(PADDLE, [0.5, 1])
                ok(label('discovery is awarded once'), again['glow']['samples']['discoveries'] == 1
                   and again['badges'].count(glow['badge']) == 1)
                saved = js("""(() => { const s = __neon.saves;
                    // Capture the discovery write before exporting can trigger another save.
                    const disk = JSON.parse(localStorage.getItem('neon-coast-save-2'));
                    const code = s.exportCode(), parsed = s.parseImport(code);
                    return {badges: parsed.slot.profile.park.badges, disk: disk.park.badges, version: disk.v}; })()""")
                ok(label('current schema preserves discovery on disk and import'), saved['version'] == current_version
                   and glow['badge'] in saved['badges'] and glow['badge'] in saved['disk'], saved)
                js("__neon.save.park = __neon.saves.parseImport(__neon.saves.exportCode()).slot.profile.park")
                restored = js(PADDLE, [0.5, 1])['glow']
                ok(label('restored profile prevents another discovery'), restored['samples']['discoveries'] == 1)
                delta = js(DRAW_DELTA)
                ok(label('night effect is two draws, at most 130 triangles'), delta['calls'] == 2
                   and 0 < delta['tris'] <= 130, delta)
                ok(label('no dependency on debug global'), js("""(() => {
                    const g = __neon; delete window.__neon;
                    try { g.parkWorld.update(g.camera, 1 / 30); return g.parkWorld.lagoonGlow.state().visible; }
                    finally { window.__neon = g; }
                })()"""))
                js('__neon.boats.debug.put(-775, 368, Math.PI / 2)')
                outside_before = state()['samples']
                outside = js(PADDLE, [5, 0.6])['glow']
                ok(label('sea beyond lagoon receives no wake or paddle glow'), all(
                    outside['samples'][k] == outside_before[k] for k in ('wake', 'paddle')))
                ok(label('recent disturbance fades completely after four seconds'),
                   outside['energy']['wake'] == 0 and outside['energy']['paddle'] == 0, outside['energy'])
                ok(label('fish jump and leave ripples'), outside['samples']['fish'] > 0, outside['samples'])

                swim = js("""() => {
                    const g = __neon; g.boats.drop(); g.swim.drop(-818, 370);
                    g.cam.yaw = Math.PI / 2; g.cam.pitch = 0.2;
                    const ctl = {move: 1, strafe: 0, sprint: false, down: false, up: false};
                    for (let i = 0; i < 120; i++) {
                        g.swim.update(1 / 30, ctl, g.cam); g.parkWorld.update(g.camera, 1 / 30);
                    }
                    return {swim: g.swim.state(), glow: g.parkWorld.lagoonGlow.state()};
                }""")
                ok(label('moving surface swimmer excites the water'), swim['glow']['samples']['swim'] > 0
                   and swim['glow']['energy']['swim'] > 0, swim)
                ok(label('all disturbance centres stay in the lagoon'), all(
                    (q['x'] + 818) ** 2 + (q['z'] - 368) ** 2 < 24 ** 2 for q in swim['glow']['points']))
                ok(label('evening boundary is hidden'), not hour(20.99)['visible'])
                ok(label('late night remains visible'), hour(4.25)['visible'])
                ok(label('dawn boundary clears the effect'), not hour(4.5)['visible'] and state()['live'] == 0)
                hour(22)
                far = js("""(() => { const g = __neon; g.camera.position.set(0, 7, 0);
                    g.parkWorld.update(g.camera, 1 / 30); return g.parkWorld.lagoonGlow.state(); })()""")
                ok(label('far camera culls and clears lagoon'), not far['visible'] and far['live'] == 0)
                ok(label('no page or shader errors'), not errors, errors)
            except Exception as exc:
                ok(f'{tier}: test execution', False, str(exc))
            finally:
                if browser:
                    browser.close()
    print('SUMMARY', sum(results), '/', len(results), flush=True)
    return int(not all(results))


def performance(args):
    # Reuse viewperf unchanged, with the same two lagoon views available for both saved builds.
    import viewperf
    viewperf.VIEWS.update(VIEWS)
    args.views = list(VIEWS)
    args.check_fps = False
    args.hardware = False
    with sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS, executable_path=CHROME if Path(CHROME).exists() else None)
        try:
            report = viewperf.measure(browser, args)
        finally:
            browser.close()
    if args.out:
        args.out.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    failed = False
    if args.baseline:
        before = json.loads(args.baseline.read_text(encoding='utf-8'))
        for key in ('browser', 'device', 'frames', 'warmup', 'views'):
            if before[key] != report[key]:
                raise ValueError(f'incompatible baseline: {key}')
        for view, row in report['results'].items():
            for metric in ('calls', 'tris'):
                base = before['results'][view][metric]
                limit = 1 if view.endswith('-day') else 1.1
                passed = row[metric] <= base * limit + 1e-9
                print('PASS' if passed else 'FAIL', view, metric, base, '->', row[metric], flush=True)
                failed |= not passed
            print('INFO', view, 'JS/frame timings advisory; see JSON report', flush=True)
    return int(failed)


def lagoon_case(argv):
    parser = argparse.ArgumentParser()
    parser.add_argument('--viewperf', action='store_true')
    parser.add_argument('--html', type=Path, default=Path(ROOT) / 'dist/index.html')
    parser.add_argument('--out', type=Path)
    parser.add_argument('--baseline', type=Path)
    parser.add_argument('--frames', type=int, default=300)
    parser.add_argument('--warmup', type=int, default=240)
    parser.add_argument('--width', type=int, default=960)
    parser.add_argument('--height', type=int, default=540)
    parser.add_argument('--seed', type=int, default=7007)
    arguments = parser.parse_args(argv)
    if min(arguments.frames, arguments.width, arguments.height) <= 0 or arguments.warmup < 0:
        parser.error('expected positive dimensions and frames, nonnegative warmup')
    raise SystemExit(performance(arguments) if arguments.viewperf else checks())


# Fernwood paving, Sunbowl illumination, and rain at the campfire
FERNWOOD = """() => {
    const g = __neon, p = g.player, s = g.L.surf;
    g.swim.sleep(g.cam);
    g.debug.foot(-742, 0, 15);
    p.onGround = true;
    const ctl = {move:1, strafe:0, sprint:false, jump:false};
    const heights = [];
    for (let i = 0; i < 120; i++) {
        p.update(1 / 60, ctl, 0, g.vehicles, g.audio);
        if (p.pos.z > 19 && p.pos.z < 25) heights.push(p.pos.y);
    }
    const owner = g.scene.getObjectsByProperty('isMesh', true)
        .find(o => o.userData.waterfront?.district === 'key').parent;
    const canvas = owner.children.find(o => o.geometry?.type === 'PlaneGeometry'
        && o.material?.map?.image instanceof HTMLCanvasElement).material.map.image;
    const texel = (x, z) => Array.from(canvas.getContext('2d').getImageData(
        (x + 1080) * canvas.width / 600, (z + 150) * canvas.height / 300, 1, 1).data.slice(0, 3));
    return {height: s.at(-742, 22), corner: s.at(-738.2, 25.8),
            minWalk: Math.min(...heights), samples: heights.length,
            paving: texel(-742, -4), path: texel(-742, 2), approach: texel(-763, 2)};
}"""

SUNBOWL = """() => {
    const g = __neon, K = g.L.key, ramp = K.ramps.find(r => r.id === 'sunbowl');
    const {x0, x1, z0, z1} = K.carpark;
    return ['low', 'high'].map(tier => {
        g.debug.gfx(tier);
        g.debug.time(22);
        const light = (x, z) => K.lampMap.sample(x, z);
        let lit = 0, total = 0;
        for (let x = x0; x < x1; x += 2) for (let z = z0; z < z1; z += 2) {
            if (light(x, z) > 0.035) lit++;
            total++;
        }
        const marks = [[ramp.x - 15, ramp.z], [ramp.x, ramp.z], [-955, -103], [-955, -97],
                       [-936, -100], [-913, -100], [x1 - 6, -64]].map(([x, z]) => light(x, z));
        const obstructions = g.L.props.cols.filter(o => o.c && !o.off &&
            o.x > ramp.x - 20 && o.x < ramp.land.x1 && o.z > ramp.land.z0 && o.z < ramp.land.z1);
        return {tier, coverage: lit / total, marks, obstructions: obstructions.length};
    });
}"""

CAMPFIRE = """() => {
    const g = __neon, pw = g.parkWorld, {fire} = pw.campState;
    g.camera.position.set(-1007, 2, 336);
    pw.group.visible = true;
    return [[12, 'clear', 0], [22, 'clear', 0], [22, 'rain', 0.6],
            [22, 'storm', 1], [22, 'clear', 0]].map(([hour, weather, rain]) => {
        g.debug.time(hour);
        g.env.setWeather(weather);
        g.env.w.rain = rain;
        g.env.update(0);
        pw.update(g.camera, 0);
        return [fire.mesh.visible, fire.mesh.material.uniforms.uK.value, pw.campState.embers?.visible ?? false];
    });
}"""


def sawgrass_fixtures(page, check):
    page.evaluate('__neon.paused = true')
    probe(page, check, 'Fernwood bandstand supports skates, plaza and main path are paved', FERNWOOD,
        lambda r: r['height'] == 0.5 and r['corner'] == 0 and r['samples'] > 10
        and r['minWalk'] >= 0.49 and r['paving'][0] > r['paving'][2]
        and math.dist(r['path'], r['approach']) < 10)
    probe(page, check, 'Sunbowl bays, take-off and booth get night light with a clear jump lane', SUNBOWL,
        lambda rows: all(r['coverage'] > 0.95 and min(r['marks']) > 0.1
                         and not r['obstructions'] for r in rows))
    probe(page, check, 'Sawgrass flame extinguishes in ordinary rain and relights when clear', CAMPFIRE,
        lambda rows: rows == [[False, 0, False], [True, 1, False], [False, 0, True],
                              [False, 0, False], [True, 1, False]])


# Camera and album overlays during the boat slalom
SLALOM_CAMERA = """touch => {
    const g = __neon, boats = g.boats, park = g.park, dt = 1/30;
    const ctl = {throttle: 0, steer: 0, up: false};
    const state = () => park.debug.state().slalom;
    function place(gate, offset) {
        const [x, z, yaw] = park.debug.slalomGate(gate);
        boats.debug.put(x + offset*Math.sin(yaw), z + offset*Math.cos(yaw), yaw);
        park.update(dt);
        return yaw;
    }
    function key(code) {
        for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, {code}));
        g.input.endFrame();
    }
    function cameraButton() {
        g.touch.update();
        const button = document.querySelector('#tbtns [aria-label="CAMERA"]');
        if (button) {
            for (const type of ['pointerdown', 'pointerup']) {
                button.dispatchEvent(new PointerEvent(type, {pointerId: 7, pointerType: 'touch'}));
            }
        }
        g.input.endFrame();
    }

    g.debug.leave();
    boats.debug.rent(3);
    g.touch.setMode(touch ? 'touch' : 'keys', false);
    place(0, -3);
    place(0, 3);
    const yaw = place(1, -10), before = state(), v = g.vehicle;
    const start = [v.x, v.z];
    Object.assign(v, {vx: 10*Math.sin(yaw), vz: 10*Math.cos(yaw), speed: 10});
    if (touch) cameraButton(); else key('KeyB');
    const opened = park.camOn;
    for (let i = 0; i < 60; i++) {
        boats.update(dt, ctl);
        park.update(dt);
    }
    const during = state(), distance = Math.hypot(v.x - start[0], v.z - start[1]);
    key('Escape');
    boats.update(dt, ctl);
    park.update(dt);
    const after = state();

    // Leaving while a view is open must also clear the previous position.
    place(0, -3);
    key('KeyL');
    g.debug.leave();
    park.update(dt);
    const cancelled = !state();
    key('Escape');
    g.vehicle = v;
    place(0, 3);
    return {opened, distance, before, during, after, cancelled, noNewRun: !state()};
}"""


def slalom_camera(page, check):
    js = page.evaluate
    for touch in (True, False):
        reload_fresh_game(page)
        mode = 'touch' if touch else 'keyboard'
        slalom = js(SLALOM_CAMERA, touch)
        print(f'{mode} slalom camera', slalom)
        check(f'{mode} camera opens and the boat cruises', slalom['opened'] and slalom['distance'] > 10)
        check(f'{mode} camera charges two seconds and counts one ring',
              [slalom['before'], slalom['during']], [{'t': 0.03, 'next': 1}, {'t': 2.03, 'next': 2}])
        check(f'{mode} camera closes without a catch-up crossing', slalom['after'], {'t': 2.07, 'next': 2})
        check(f'{mode} departure clears the run and the previous position',
              [slalom['cancelled'], slalom['noNewRun']], [True, True])


# Airboat wake, grounding reversal, and amber bank stakes
WAKE = """rain => {
    const g=__neon, B=g.boats.debug;
    g.debug.leave(); B.rent(3);
    const v=g.vehicle;
    g.debug.time(12); g.env.setWeather('clear'); g.env.update(0); B.sim(1/30);
    const sizes=B.lighting().airboats.find(b=>b.driven)?.sizes;
    const day=!!sizes && sizes[0]>1.8 && sizes[0]<=1.91 && sizes[1]>1.8 && sizes[1]<=1.91 &&
        sizes[2]>2.08 && sizes[2]<=2.21;
    g.debug.time(22); g.env.setWeather(rain?'rain':'clear');
    Object.assign(g.env.w,{rain:rain?.65:0,cloud:rain?.95:0,fog:rain?.12:0}); g.env.update(0);
    g.camera.position.set(-830,3,368);
    B.put(-830,368,Math.PI/2); B.sim(4,1);
    const fast=v.wk.last;
    B.put(-880,484,Math.PI);
    const before=B.state().stats.groundings||0;
    B.sim(3,1);
    const contact=v.z, old=v.wk.last;
    B.sim(2,-1);
    const back=v.wk.last;
    return [day, !!(fast && fast.str>.3 && fast.str<=.501), B.state().stats.groundings>before,
        !!(back && back!==old && back!==fast && back.t>fast.t && back.str>0 && back.str<=.501 && v.z>contact+2)];
}"""

STAKE = """() => {
    const g=__neon, cam=g.camera, r=g.renderer, s=g.parkWorld.bankStakes.find(p=>p.kind==='mud');
    cam.position.set(s.x,s.y+2,s.z-6);
    cam.lookAt(s.x,s.y+1.02,s.z);
    g.districts.update(cam); g.parkWorld.update(cam,1/30);
    r.render(g.scene,cam);
    const gl=r.getContext(), rgb=new Uint8Array(4*21*21);
    gl.readPixels(Math.floor(gl.drawingBufferWidth/2)-10,Math.floor(gl.drawingBufferHeight/2)-10,21,21,gl.RGBA,gl.UNSIGNED_BYTE,rgb);
    let cap=0, surround=0, n=0, m=0;
    for(let i=0;i<441;i++){
        const radius=Math.hypot(i%21-10,Math.floor(i/21)-10);
        const amber=rgb[4*i]-rgb[4*i+2];
        if(radius<=2){ cap+=amber; n++; }
        if(radius>=9){ surround+=amber; m++; }
    }
    return [cap/n,surround/m,g.env.w.rain,g.env.tod];
}"""


def lagoon_weather(page, check):
    js = page.evaluate
    for rain in (False, True):
        reload_fresh_game(page)
        check(f'fresh wake and reverse after grounding (rain={rain})', js(WAKE, rain), [True]*4)
        cap, surround, actual_rain, hour = js(STAKE)
        print('stake amber contrast', cap, surround, actual_rain, hour)
        check('visible amber stake at night', cap > surround+25 and hour>=21 and (actual_rain > .5) == rain)


# Sunny’s local album and Driftwood Leap discovery and rewards
LEAP = """hz => {
    const g=__neon, d=g.debug, br=g.lantern.debug, b=br.state()[0], raw=Math.min(1/hz,.05);
    const initialCash=10000, key='neon-coast-save-2';
    d.leave(); d.foot(-10,0,67);
    g.player.onGround=true;
    g.save.stunts=g.save.stunts.filter(id=>id!==b.id);
    g.money=initialCash;
    const seeded=g.saves.manual().ok;
    d.foot(40,0,400);
    for(const c of g.vehicles.cars) {
        const h=br.hit(c.x,c.z);
        if(h && Math.abs(h.s-b.s)<80) c.off=true;
    }
    function jump() {
        br.ask(b.id,20);
        // A fixed run-up to the starting angle keeps the initial bridge state identical.
        for(let i=0;i<180 && br.state()[0].lift<.1;i++) g.lantern.update(1/30);
        const p=br.point(b.s-34), v=d.car(d.asType('sedan',p.x,p.z,Math.atan2(p.ux,p.uz)));
        d.repair(v); d.drive(v);
        Object.assign(v,{vx:p.ux*25,vz:p.uz*25,air:false,surf:null,gx:0,gz:0});
        const before=g.money, previous=g.stunts.stats.last;
        let air=false, landed=false;
        for(let i=0;i<6*hz;i++) {
            g.stunts.update(raw);
            const dt=raw*g.stunts.scale*(g.slow || 1);
            g.sinking.update(dt);
            g.vehicles.update(dt,{throttle:1,steer:0,hand:false},g.cam,g.player);
            g.lantern.update(dt);
            air ||= v.air;
            if(air && !v.air) { landed=true; break; }
        }
        const st=br.state()[0], last=g.stunts.stats.last;
        return {ok:!!(landed && !v.sink && st.broken && st.lift>.25 && last!==previous && last?.clean &&
            last.id===b.id && br.hit(v.x,v.z)?.s>b.s+13),last,delta:g.money-before};
    }
    const first=jump(), saved=JSON.parse(localStorage.getItem(key));
    let repeat=null;
    if(hz===30) {
        const v=g.vehicle;
        d.leave(); v.off=true; d.foot(40,0,400);
        g.stunts.update(6);
        br.tick(45);
        repeat=jump();
    }
    return {first,repeat,seeded,initialCash,savedCash:saved?.world?.cash ?? null,
        discoveries:saved?.stunts.filter(id=>id===b.id).length ?? 0};
}"""

SUNNY = """() => {
    const g=__neon, p=g.park.debug, old=setTimeout, toast=g.hud.toast, seen=[];
    const album=g.save.park.album;
    g.debug.leave(); p.sunny();
    try {
        window.setTimeout=(cb,t)=>t===2200 ? cb() : old(cb,t);
        g.hud.toast=title=>seen.push(title);
        p.talk();
        album.retired={}; album.pal_skyline={}; p.talk();
        album.gator_bask={}; p.talk();
        for(const id of 'spoonbill_liftoff gator_slide heron_stalk pelican_perch ibis_probe crab_salute mullet_flash turtle_glide raccoon_raid manatee_cruise heron_flight crab_crowd pelican_dive manatee_roll dolphin_leap gator_heron_ride spoonbill_sunset raccoon_hat panther_dusk'.split(' ')) album[id]={};
        p.talk();
    } finally {window.setTimeout=old; g.hud.toast=toast;}
    return seen;
}"""

MAP = """() => {
    const g=__neon, m=g.bigmap;
    m.open_();
    const ramps=m.pois.filter(p=>p.cat==='stunt' && p.shape==='tri');
    const leap=ramps.find(p=>p.name==='DRIFTWOOD LEAP');
    m.close();
    return [ramps.length,g.stunts.total,leap?.x,leap?.z,!!leap?.desc.includes('FOUND')];
}"""


def album_and_leap(page, check):
    js = page.evaluate
    check('map before discovery', js(MAP), [12,12,40,440,False])
    check('Sunny counts only local pages', js(SUNNY),
          [f'WILDLIFE ALBUM · {n} / 20' for n in (0,0,1,20)])
    payouts, balances = [], []
    for hz in (20, 30, 60, 120):
        reload_fresh_game(page)
        result = js(LEAP, hz)
        print(hz, 'Hz leap', result, flush=True)
        first = result['first']
        cash = first['last'].get('cash') if first['last'] else None
        balance = result['savedCash']
        payouts.append(cash)
        balances.append(balance)
        check(f'{hz} Hz real-time leap', first['ok'])
        check(f'{hz} Hz first leap credits live cash and persists the discovery',
              result['seeded'] and cash is not None and cash > 250 and first['delta'] == cash
              and balance == result['initialCash'] + cash and result['discoveries'] == 1)
        if result['repeat']:
            repeat = result['repeat']
            check('repeat leap pays exactly $250 less', repeat['ok'] and cash is not None
                  and repeat['last'].get('cash') == repeat['delta'] == cash - 250)
    check('same payout at 20, 30, 60 and 120 Hz', len(set(payouts)), 1)
    check('same saved balance at 20, 30, 60 and 120 Hz', len(set(balances)), 1)
    reload_fresh_game(page)
    check('map after saved jump', js(MAP), [12,12,40,440,True])


if __name__ == '__main__':
    run_cases(
        ('park', park_case),
        ('lagoon', lagoon_case),
        ('sawgrass-fixtures', lambda _: run(sawgrass_fixtures, vw=960, vh=540)),
        ('slalom-camera', lambda _: run(slalom_camera)),
        ('lagoon-weather', lambda _: run(lagoon_weather)),
        ('album-and-leap', lambda _: run(album_and_leap)),
    )
