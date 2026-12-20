# The Halcyon Causeway's arched span (T-003): driving over it, traffic on it, boats under it, the checks.
import json
from smoke import run


TRAFFIC = """() => {
    const g = __neon, samples = {east:0, crown:0, west:0}, bad = [];
    const c = g.vehicles.cars.find(v => v.traffic && v.kind === 'car' && !v.driven && !v.sink);
    if (!c) return {samples, bad, crossed:false};
    g.debug.repair(c);
    g.traffic.railNear(c, -329, 57.4, -Math.PI / 2);
    // Isolate one ordinary lane follower from queues and fleet parking.
    c.evtCar = true;
    for (let i = 0; i < 30 * 30 && c.x > -450; i++) {
        g.grid.clear(); g.grid.add(c);
        g.traffic.update(1 / 30, i / 30);
        if (!c.ai || c.off || c.driven || Math.abs(c.z - 53) >= 9) break;
        if (c.x >= -330 || c.x <= -450) continue;
        const h = g.L.surf.at(c.x, c.z, 99);
        samples[c.x > -383 ? 'east' : c.x < -397 ? 'west' : 'crown']++;
        if ((!Number.isFinite(c.y - h) || Math.abs(c.y - h) > 0.15) && bad.length < 5) bad.push([c.x, c.y, h]);
    }
    c.evtCar = false;
    return {samples, bad, crossed:!!c.ai && !c.off && !c.driven && c.x <= -450, x:c.x};
}"""


def bridge(pg, check):
    J = pg.evaluate
    D = '__neon.debug'

    def ok(label, passed, detail=''):
        if not passed:
            print(label, detail)
        check(label, bool(passed))

    J(f"{D}.time(12)")
    check('checks: footprints', J(f"{D}.footprints().bad"), [])
    check('checks: propsOnRoad', J(f"{D}.propsOnRoad()"), [])
    ok('deck height on the crown', abs(J("__neon.L.surf.at(-390, 50)") - 9.5) < 0.01, J("__neon.L.surf.at(-390, 50)"))
    ok('flat stubs at 0', J("__neon.L.surf.at(-470, 50)") == 0 and J("__neon.L.surf.at(-310, 50)") == 0)
    ok('sea under the crown', J(f"{D}.seaFn(-390, 53).depth") > 2, J(f"{D}.seaFn(-390, 53)"))
    ok('no sea under the stubs', J(f"{D}.seaFn(-470, 53).depth") == 0 and J(f"{D}.seaFn(-430, 53).depth") == 0)
    # Capture a clean slot before any driving, stunt or rental state can block saving.
    saved = J("""() => {
        const g = __neon, d = g.debug;
        const c = g.vehicles.cars[d.asType('sedan', -390, 57.4, Math.PI/2)];
        c.y = c.gy = g.L.surf.at(c.x, c.z);
        d.drive(c);
        const result = g.saves.manual();
        const unsafe = g.saves.unsafe();
        d.leave();
        if (!result.ok) return {result, unsafe};
        const slot = JSON.parse(localStorage.getItem('neon-coast-save-2'));
        slot.world.vehicle.y = 0;
        return {result, slot:JSON.stringify(slot)};
    }""")
    ok('manual save on the crown', saved['result']['ok'], saved.get('unsafe'))
    # Step real physics at 30 Hz, independent of software renderer throughput.
    drive = J("""() => {
        const g = __neon, d = g.debug, ctl = {throttle:1, steer:0, hand:false};
        const c = g.vehicles.cars[d.asType('sedan', -335, 57.4, -Math.PI/2)];
        d.drive(c);
        const others = g.vehicles.cars.filter(v => v !== c && !v.off && v.x > -470 && v.x < -320 && Math.abs(v.z-53)<10);
        for (const v of others) v.off = true;
        let top = 0, dry = true;
        for (let i = 0; i < 600 && c.x > -450; i++) {
            g.vehicles.update(1/30, ctl, g.cam, g.player);
            g.sinking.update(1/30);
            top = Math.max(top, c.y);
            dry &&= !c.sink && c.z > 44 && c.z < 62 && g.vehicle === c;
        }
        for (const v of others) v.off = false;
        d.leave();
        return {top, dry, x:c.x, z:c.z};
    }""")
    ok('car climbs over the span', drive['top'] > 5 and drive['x'] <= -450, drive)
    ok('car never sinks and stays on the deck', drive['dry'], drive)
    # on foot: walk up onto the crown
    J(f"{D}.foot(-395, 9.6, 50)")
    pg.wait_for_function('__neon.player.onGround && __neon.player.pos.y < 9.6')
    py = J("+__neon.player.pos.y.toFixed(2)"); ok('courier stands on the crown, dry', abs(py - 9.5) < 0.3 and not J("__neon.swim.wet"), py)
    # a boat through the channel, north to south
    B = '__neon.boats.debug'
    r = J(f"{B}.rent(0)")
    J(f"{B}.put(-390, 80, Math.PI)"); s = J(f"{B}.sim(4, 1, 0)")
    ok('boat passes under the crown', s['b']['z'] < 40, s['b'])
    J(f"{B}.put(-430, 80, Math.PI)"); s = J(f"{B}.sim(4, 1, 0)")
    ok('boat stopped by the low span', s['b']['z'] > 60, s['b'])
    # --- review fixes (PR #10): stepping out on the deck, the airboat channel, uphill GPS arrows, an old flat-road save
    J(f"{B}.leave ? {B}.leave() : 0"); J(f"{D}.leave()")
    car = J(f"{D}.asType('sedan', -390, 57.4, Math.PI/2)"); J(f"{D}.drive(__neon.vehicles.cars[{car}])")
    pg.wait_for_function('__neon.vehicle.y > 9 && !__neon.vehicle.air && !__neon.busy')
    pg.keyboard.press('KeyE')
    pg.wait_for_function("__neon.mode === 'foot' && __neon.player.onGround")
    ex = J("[__neon.mode, +__neon.player.pos.x.toFixed(1), +__neon.player.pos.y.toFixed(2), +__neon.player.pos.z.toFixed(1), __neon.swim.wet]")
    ok('step out of a car on the crown onto the deck', ex[0] == 'foot' and abs(ex[2] - 9.5) < 0.4 and not ex[4], ex)
    J(f"{D}.leave()"); r = J(f"{B}.rent(2)")
    J(f"{B}.put(-390, 80, Math.PI)"); s = J(f"{B}.sim(4, 1, 0)")
    ok('airboat passes under the crown', s['b']['z'] < 40, [r and r.get('on'), s['b']])
    J(f"{D}.leave()"); car = J(f"{D}.asType('sedan', -450, 57, Math.PI/2)"); J(f"{D}.drive(__neon.vehicles.cars[{car}])")
    J("__neon.gps.set(-310, 57)")
    pg.wait_for_function("__neon.scene.getObjectByName('gps-chevrons')?.count > 3")
    chev = J("""(()=>{let m=null;__neon.scene.traverse(o=>{if(o.name==='gps-chevrons')m=o;});if(!m)return null;const a=m.instanceMatrix.array,r=[];
      for(let i=0;i<m.count;i++){const x=a[i*16+12],y=a[i*16+13],z=a[i*16+14];r.push(+(y-__neon.L.surf.at(x,z,99)).toFixed(2));}return r;})()""")
    ok('GPS arrows ride the span', chev is not None and len(chev) > 3 and all(abs(d) < 0.3 for d in chev), chev)
    J("__neon.gps.clear()")
    J(f"{D}.leave(); {D}.time(18)")
    traffic = J(TRAFFIC)
    print('Rail crossing', traffic)
    ok('traffic crosses both ramps and crown', traffic['crossed'] and min(traffic['samples'].values()) > 0, traffic)
    check('traffic follows the deck', traffic['bad'], [])
    # an old save made on the flat causeway: the car sits at y 0 where the deck is now 9.5 m up
    if not saved['result']['ok']:
        return
    slot = saved['slot']
    # seed it after the outgoing page's last save, before the next load (as savetest does)
    pg.add_init_script("(() => { if (sessionStorage.getItem('span-seeded')) return; sessionStorage.setItem('span-seeded', '1'); localStorage.setItem('neon-coast-save-2', %s); })()" % json.dumps(slot))
    pg.reload(timeout=180000)
    pg.wait_for_function("window.__neon && __neon.debug && !__neon.started && !document.querySelector('#go').disabled && document.querySelector('#go').offsetParent", timeout=180000)
    J("document.querySelector('#go').click()")
    pg.wait_for_function('__neon.started && __neon.saves.stats.restored', timeout=180000)
    lv = J("(()=>{const v=__neon.vehicle;return v&&[+v.x.toFixed(1),+(v.y||0).toFixed(2)]})()")
    ok('an old flat-road save puts the car on the deck', lv and abs(lv[0] + 390) < 1 and abs(lv[1] - 9.5) < 0.3, lv)
    if not lv:
        return
    pg.keyboard.down('KeyW')
    pg.wait_for_function('x => __neon.vehicle.x > x + 1.1', arg=lv[0])
    pg.keyboard.up('KeyW')
    lv2 = J("[+__neon.vehicle.x.toFixed(1), +(__neon.vehicle.y||0).toFixed(2)]")
    ok('and it drives on', lv2[0] > lv[0] + 1, lv2)


if __name__ == '__main__':
    run(bridge)
