# The Halcyon Causeway's arched span (T-003): driving over it, traffic on it, boats under it, the checks.
import time, sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
res = []
def ok(n, c, e=''):
    res.append((n, bool(c))); print(('PASS ' if c else 'FAIL ') + n, e if isinstance(e, str) else json.dumps(e)[:400], flush=True)
with sync_playwright() as p:
    b, pg, errs = boot(p); J = pg.evaluate; D = '__neon.debug'
    J(f"{D}.time(12)")
    ok('checks: footprints', J(f"{D}.footprints().bad") == [], J(f"{D}.footprints().bad"))
    ok('checks: propsOnRoad', J(f"{D}.propsOnRoad()") == [], J(f"{D}.propsOnRoad()"))
    ok('deck height on the crown', abs(J("__neon.L.surf.at(-390, 50)") - 9.5) < 0.01, J("__neon.L.surf.at(-390, 50)"))
    ok('flat stubs at 0', J("__neon.L.surf.at(-470, 50)") == 0 and J("__neon.L.surf.at(-310, 50)") == 0)
    ok('sea under the crown', J(f"{D}.seaFn(-390, 53).depth") > 2, J(f"{D}.seaFn(-390, 53)"))
    ok('no sea under the stubs', J(f"{D}.seaFn(-470, 53).depth") == 0 and J(f"{D}.seaFn(-430, 53).depth") == 0)
    pos = lambda: J("(()=>{const v=__neon.vehicle;return v&&{x:+v.x.toFixed(1),z:+v.z.toFixed(1),y:+(v.y||0).toFixed(2),air:!!v.air,sink:!!v.sink,sp:+Math.hypot(v.vx,v.vz).toFixed(1)}})()")
    # drive east to west across the span (lane z 57.4 heading -x: yaw -pi/2)
    car = J(f"{D}.asType('sedan', -335, 57.4, -Math.PI/2)"); J(f"{D}.drive(__neon.vehicles.cars[{car}])")
    track = []
    pg.keyboard.down('KeyW')
    for _ in range(40):
        time.sleep(0.5); q = pos(); track.append(q)
    pg.keyboard.up('KeyW')
    top = max(t['y'] for t in track)
    ok('car climbs over the span', top > 5 and any(t['x'] < -400 for t in track), {'top': top, 'last': track[-1]})
    ok('car never sinks and stays on the deck', not any(t['sink'] for t in track) and all(44 < t['z'] < 62 for t in track), track[-1])
    # on foot: walk up onto the crown
    J(f"{D}.leave()"); time.sleep(0.4)
    J("(()=>{const P=__neon.player.pos; P.set(-395, 9.6, 50);})()"); time.sleep(1.5)
    py = J("+__neon.player.pos.y.toFixed(2)"); ok('courier stands on the crown, dry', abs(py - 9.5) < 0.3 and not J("!!__neon.player.swimming"), py)
    # traffic: any rail car over the span sits on the deck
    J(f"{D}.time(18)"); time.sleep(4)
    bad = J("(()=>{const r=[];for(const c of __neon.vehicles.cars){if(!c.ai||c.off||c.driven)continue;if(c.x>-449&&c.x<-331&&Math.abs(c.z-53)<9){const h=__neon.L.surf.at(c.x,c.z,99);if(Math.abs((c.y||0)-h)>0.15)r.push([+c.x.toFixed(1),+(c.y||0).toFixed(2),+h.toFixed(2)]);}}return r;})()")
    ok('traffic follows the deck', bad == [], bad)
    # a boat through the channel, north to south
    B = '__neon.boats.debug'
    r = J(f"{B}.rent(0)")
    J(f"{B}.put(-390, 80, Math.PI)"); s = J(f"{B}.sim(4, 1, 0)")
    ok('boat passes under the crown', s['b']['z'] < 40, s['b'])
    J(f"{B}.put(-430, 80, Math.PI)"); s = J(f"{B}.sim(4, 1, 0)")
    ok('boat stopped by the low span', s['b']['z'] > 60, s['b'])
    # --- review fixes (PR #10): stepping out on the deck, the airboat channel, uphill GPS arrows, an old flat-road save
    J(f"{B}.leave ? {B}.leave() : 0"); J(f"{D}.leave()"); time.sleep(0.3)
    car = J(f"{D}.asType('sedan', -390, 57.4, Math.PI/2)"); J(f"{D}.drive(__neon.vehicles.cars[{car}])"); time.sleep(1.2)
    pg.keyboard.press('KeyE'); time.sleep(1.0)
    ex = J("[__neon.mode, +__neon.player.pos.x.toFixed(1), +__neon.player.pos.y.toFixed(2), +__neon.player.pos.z.toFixed(1), !!__neon.player.swimming]")
    time.sleep(0.6); ex[4] = J('__neon.swim.wet')
    ok('step out of a car on the crown onto the deck', ex[0] == 'foot' and abs(ex[2] - 9.5) < 0.4 and not ex[4], ex)
    J(f"{D}.leave()"); r = J(f"{B}.rent(2)")
    J(f"{B}.put(-390, 80, Math.PI)"); s = J(f"{B}.sim(4, 1, 0)")
    ok('airboat passes under the crown', s['b']['z'] < 40, [r and r.get('on'), s['b']])
    J(f"{D}.leave()"); car = J(f"{D}.asType('sedan', -450, 57, Math.PI/2)"); J(f"{D}.drive(__neon.vehicles.cars[{car}])"); time.sleep(0.6)
    J("__neon.gps.set(-310, 57)"); time.sleep(1.5)
    chev = J("""(()=>{let m=null;__neon.scene.traverse(o=>{if(o.name==='gps-chevrons')m=o;});if(!m)return null;const a=m.instanceMatrix.array,r=[];
      for(let i=0;i<m.count;i++){const x=a[i*16+12],y=a[i*16+13],z=a[i*16+14];r.push(+(y-__neon.L.surf.at(x,z,99)).toFixed(2));}return r;})()""")
    ok('GPS arrows ride the span', chev is not None and len(chev) > 3 and all(abs(d) < 0.3 for d in chev), chev)
    J("__neon.gps.clear()")
    ok("no page errors", errs == [], errs[:1])
    # an old save made on the flat causeway: the car sits at y 0 where the deck is now 9.5 m up
    J(f"{D}.leave()"); car = J(f"{D}.asType('sedan', -390, 57.4, Math.PI/2)"); J(f"{D}.drive(__neon.vehicles.cars[{car}])"); time.sleep(0.8)
    pg.wait_for_function('!__neon.saves.unsafe()', timeout=60000)
    J("__neon.saves.manual()")
    slot = J("(()=>{const s=JSON.parse(localStorage.getItem('neon-coast-save-2')); s.world.vehicle.y=0; s.world.vehicle.x=-390; s.world.vehicle.z=57.4; return JSON.stringify(s);})()")
    # seed it after the outgoing page's last save, before the next load (as savetest does)
    pg.add_init_script("(() => { if (sessionStorage.getItem('span-seeded')) return; sessionStorage.setItem('span-seeded', '1'); localStorage.setItem('neon-coast-save-2', %s); })()" % json.dumps(slot))
    pg.reload(timeout=180000)
    pg.wait_for_function("window.__neon && __neon.debug && !__neon.started && !document.querySelector('#go').disabled && document.querySelector('#go').offsetParent", timeout=180000)
    J("document.querySelector('#go').click()")
    pg.wait_for_function('__neon.started && __neon.saves.stats.restored', timeout=180000)
    lv = J("(()=>{const v=__neon.vehicle;return v&&[+v.x.toFixed(1),+(v.y||0).toFixed(2)]})()")
    ok('an old flat-road save puts the car on the deck', lv and abs(lv[1] - 9.5) < 0.3, lv)
    pg.keyboard.down('KeyW'); time.sleep(3); pg.keyboard.up('KeyW')
    lv2 = J("[+__neon.vehicle.x.toFixed(1), +(__neon.vehicle.y||0).toFixed(2)]")
    ok('and it drives on', lv2[0] > lv[0] + 1, lv2)
    b.close()
print('%d/%d passed' % (sum(1 for _, c in res if c), len(res)))
