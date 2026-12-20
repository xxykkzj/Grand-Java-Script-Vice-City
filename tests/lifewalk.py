"""LC10. Follow Thursday's clock, then visit its stops and doors at fixed hours.

The clock replay never seeks between departures. The walk skips travel between
locations and reserves a clear last approach so random traffic cannot hide a stop.
"""
from pathlib import Path

from common import ARGS, CHROME, ROOT, sync_playwright, wait_world
from liferooms import APPROACH, WALK


# Keep the same clock, districts, crowd pool and boat routes for a whole day.
DAY = """stop => {
    const g = __neon, {env, life, debug, boats, camera, player} = g;
    const results = [], check = (label, ok) => results.push([label, !!ok]);
    const dt = 1/20, idle = {throttle: 0, steer: 0, up: false};
    const fleet = boats.ai.filter(b => ['ferry', 'fisher'].includes(b.type));
    const starts = {ferry: [], fisher: []}, returns = {ferry: 0, fisher: 0};
    const peak = {actors: 0, sites: 0, roles: 0, plans: 0};
    g.paused = false;
    env.speed = 0;
    env.target = null;
    env.setWeather('clear');
    env.w.rain = 0;
    g.grid.clear();
    function aim(x,z,dir=1) {
        player.pos.set(x,0,z);
        camera.position.set(x,2.5,z);
        camera.lookAt(x,1,z + dir*20);
        camera.updateMatrixWorld();
        g.districts.update(camera);
    }
    const tick = () => { life.tick(dt); life.endFrame(); };
    const week = ['towelDay','crateGuesses','cardSwap','firstLight','danceStep','bigCatch','tasting'];
    for (const [i,hour] of [6,14,17,5,20,18,10].entries()) {
        env.day = i+1;
        env.tod = hour;
        tick();
        const c = debug.life().clock;
        check('weekday ' + (i+1) + ' window and next notice', c.window?.id === week[i] &&
            c.tomorrow.id === week[(i+1)%7] && c.tidewell.twCourt);
    }
    const story = g.save.story, side = g.save.side.length;
    g.save.story = 11;
    g.save.side.push('brass_bell','bay_dash');
    for (const [id,open] of [['tw_reels',6],['tw_wake',5],['tw_coat',6]]) {
        const offered = h => { env.tod = h; return g.story.J.sideOpen().some(j => j.id === id); };
        check(id + ' offer follows the counter', !offered(open-1/60) && offered(open) &&
            offered(17.99) && !offered(18));
        g.save.side.push(id);
    }
    g.save.story = story;
    g.save.side.length = side;
    env.day = 11;
    aim(-470,411);
    const seen = new Set(), initial = debug.life().completed;
    const shelter = g.L.busStops.find(([x,z]) => z === -77.9 && Math.abs(x+75)<=8);
    const shop = g.L.venues.sunburst.lifeDoor;
    let clerk, left = false;
    function observe() {
        const {groups,work,borrowed,clock} = debug.life();
        peak.actors = Math.max(peak.actors, borrowed);
        peak.sites = Math.max(peak.sites, new Set(groups.map(q=>q.site)).size);
        peak.roles = Math.max(peak.roles, work.assignments);
        peak.plans = Math.max(peak.plans, work.serviceChecks);
        for (const {kind,members,departing} of groups) {
            const pair = members.length === 2;
            if (kind === 'exchange' && pair && clock.window?.id === 'firstLight') {
                const wet = clock.windowCue === 'coveredCounter';
                const [x,z] = wet ? [-474,382.65] : [-451,350];
                if (members.every(m => m.arrived && Math.hypot(m.x-x,m.z-z)<2))
                    seen.add(wet ? 'covered' : 'steps');
            }
            if (pair && kind === 'shift' && departing && members.every(m=>m.gesture==='point')) seen.add('point');
            if (kind === 'queue' && members.length === 3 && members.every(m=>m.arrived)) seen.add('line');
            if (kind === 'night' && pair && members.some(m=>m.gesture==='wave')) seen.add('wave');
        }
    }
    for (let frame = 299*20; frame < 1440*20; ++frame) {
        env.tod = frame/1200;
        const minute = frame/20;
        if (minute === 315) { env.setWeather('rain'); env.w.rain = .6; }
        if (minute === 330) { env.setWeather('storm'); env.w.rain = 1; }
        if (minute === 340) { env.setWeather('clear'); env.w.rain = 0; }
        if (minute === 360) aim(40,108);
        if (minute === 405) aim(shelter[0],-109,-1);
        if (minute === 600) aim(g.L.places.club.x,79);
        if (minute === 810) aim(-1040,115);
        if (minute === 1200) aim(-62,86);
        if (minute === 1258) aim(-45,-113,-1);
        life.tick(dt);
        const docked = fleet.map(b => b.service.phase === 'berth');
        boats.update(dt,idle);
        g.lantern.update(dt);
        life.endFrame();
        fleet.forEach((b,i) => {
            if (b.service.phase === 'sailing' && docked[i]) starts[b.type].push(Math.floor(env.tod));
            if (!docked[i] && b.service.phase === 'berth' && b.speed === 0 &&
                Math.hypot(b.x-b.home.x,b.z-b.home.z)<.01) returns[b.type]++;
        });
        observe();
        if (minute >= 1258 && minute < 1290) {
            const ped = g.peds.peds.find(p=>!p.off && p.serviceWalk?.kind==='clerkHome');
            if (ped && !clerk) {
                clerk = ped;
                left = minute >= 1260 && Math.hypot(ped.x-shop.x,ped.z-shop.z) < 1;
            }
            if (left && ped === clerk && ped.v > 0 && Math.hypot(ped.x-shop.x,ped.z-shop.z) > 2)
                seen.add('home');
        }
        if (minute === 1270) {
            results.push(...stop(['bus', env.tod, clerk]));
            g.grid.clear();
        }
        const c = life.clock.tidewell;
        if (minute === 305) check('exchange opens before yard and window', c.exchange && !c.twYard && !c.twWindow);
        if (minute === 335) check('storm clears bidders and leaves the public desk',
            !debug.life().roles.exchange && !c.exchange && c.twCourt);
        if (minute === 360) check('morning service and ferry', c.twYard && c.twWindow && c.ferry === 6);
        if (minute === 420) check('07:00 ends bids but keeps the counter open', !life.clock.window && c.exchange);
        if (minute === 1080) check('18:00 closes market and yard', !c.exchange && !c.twYard && c.twWindow);
        if (minute === 1320) check('22:00 leaves the public desk', !c.twWindow && c.twCourt);
    }
    for (const [type,slots] of [['ferry',[6,12,18]],['fisher',[5,15]]])
        check(type+' departures and returns', starts[type].join()===slots.join() && returns[type]===slots.length);
    const {completed} = debug.life();
    for (const kind of ['dawn','chat','shift','night']) check(kind+' completes', completed[kind]>initial[kind]);
    for (const cue of ['steps','covered','line','point','wave']) check('witness '+cue, seen.has(cue));
    check('clerk leaves the shop on foot after closing', seen.has('home'));
    check('crowd and work limits', peak.actors>0 && peak.actors<=12 && peak.sites<=2 &&
        peak.roles>0 && peak.roles<=3 && peak.plans>0 && peak.plans<=5);
    env.day = 18;
    env.tod = 4.99;
    g.places.putOutside(40,108);
    tick();
    return {results,peak,starts,returns};
}"""

# LC6/7 reserve the fleet and seed just the last lane segment. Here also inspect
# the parcel and the changing taxi lamp in the scene, independently of counters.
STOP = """([id,hour,clerk]) => {
    const g = __neon, {vehicles, traffic, peds, env, grid} = g, service = traffic.services;
    const state = () => service.snapshot().find(q=>q.id===id);
    const shelter = g.L.busStops.find(([x,z])=>z===-77.9 && Math.abs(x+75)<=8);
    const [site,x,z,dir] = {
        bus: ['sunburst',shelter[0],-68,-1],
        delivery: ['sunburst',g.L.venues.sunburst.b.cx,-68,-1],
        patrol: ['starboard',-830,53,1],
        taxi: ['prism',g.L.places.club.b.cx,53,1],
    }[id];
    const car = id==='patrol' ? traffic.police[0] : vehicles.cars.find(c=>c.traffic && c.kind==='car');
    const old = vehicles.cars.map(c=>[c,c.off,c.driven,c.traffic,c.ai]);
    const crowd = peds.peds.filter(p=>p!==clerk).map(p=>[p,p.off,p.x,p.z]);
    const focus = g.focus, dt = 1/30;
    const taxi = id==='taxi', bus = id==='bus', evening = bus && hour>21;
    // A hidden slot can still have a seated or startled pose. Only a current
    // street walker is eligible to play the waiting passenger.
    const waiting = peds.walkers(0,0,0,Infinity)[0];
    let t = 0, rider = clerk;
    const results = [], check = (label,ok) => results.push([id+' '+label,!!ok]);
    function step() {
        grid.clear();
        grid.add(car);
        traffic.update(dt,t+=dt);
        service.paint();
    }
    try {
        env.tod = hour;
        g.focus = () => ({x:id==='bus'?x-35:x,z});
        for (const name of ['town','key']) {
            const d = g.districts.byName[name];
            if (!d.group.parent) g.scene.add(d.group);
            d.on = d.group.visible = true;
        }
        for (const [c] of old) {
            service.release(c,'fixture');
            Object.assign(c,{off:false,driven:true,traffic:false,ai:null});
        }
        for (const [p] of crowd) p.off = true;
        g.debug.repair(car);
        vehicles.setType(car,id==='patrol'?'sedan':id);
        car.traffic = id!=='patrol';
        traffic.railNear(car,x-dir*14,z+dir*2.3,dir*Math.PI/2);
        peds.update(0,0,0,vehicles.cars);
        for (let i=0;i<90 && state().car!==car.idx;i++) step();
        const q = state(), bay = q.bays.find(b=>b.site===site);
        check('assigned to '+site,bay && q.site===site && q.car===car.idx);
        if (!bay || q.site!==site) return results;
        const edge = g.R.edges[bay.edge], s = Math.max(.6,bay.start-9);
        Object.assign(car.ai,{edge,s,inConn:false,next:null,speed:0,bay:null,
            pts:[[edge.x0,edge.z0],[edge.x1,edge.z1]],len:edge.len,cum:[0,edge.len]});
        Object.assign(car,{x:edge.x0+s*edge.dx,z:edge.z0+s*edge.dz,yaw:Math.atan2(edge.dx,edge.dz),vx:0,vz:0});
        if (taxi || (bus && hour>=7 && !evening)) {
            rider = waiting;
            if (rider) Object.assign(rider,{off:false},taxi ? {x:bay.x+.1,z:bay.z+car.spec.w/2+2.6} :
                {x:bay.x-car.len*.34+2,z:bay.z-car.spec.w/2-1.8});
            if (taxi && rider) rider.routine = {group:{plan:{kind:'night'}},gesture:'wave',hold:3};
        }
        const lamp = hex => g.scene.children.some(o=>o.visible && o.material?.color?.getHex()===hex &&
            Math.hypot(o.position.x-car.x,o.position.z-car.z)<.2);
        const kind = bus ? (hour<7?'clerk':'customer') : id;
        const drop = id==='delivery' || (bus && !evening);
        const torso = g.scene.getObjectByName('crowd-torsos');
        const clothes = ped => [torso.instanceColor, torso.geometry.getAttribute('aColB')]
            .map(color=>color.array.slice(ped.i*3,ped.i*3+3).join()).join('/');
        let still=false,boarding=false,lit=false,dark=false,walking=false,parcel=false,reachedStop=false;
        let morningClothes;
        for (let i=0;i<60*30;i++) {
            step();
            const row = state();
            still ||= row.held && car.ai?.speed<.05 && Math.hypot(car.x-bay.x,car.z-bay.z)<.1;
            boarding ||= !!rider && !rider.off && rider.v>0 && rider.serviceWalk?.kind==='boarding';
            if (taxi) {
                lit ||= !row.occupied && lamp(0xffe49b);
                dark ||= lit && row.occupied && lamp(0x665548);
            }
            const ped = peds.peds.find(p=>!p.off && p.serviceWalk?.kind===kind);
            walking ||= !!ped && ped.v>0;
            if (ped && kind==='clerk') morningClothes = clothes(ped);
            if (evening && rider && rider.serviceWalk?.kind==='clerkHome' &&
                Math.hypot(rider.x-bay.x,rider.z-bay.z)<car.len/2+3) reachedStop = true;
            if (ped && id==='delivery') parcel ||= ped.serviceWalk.gesture==='bag' &&
                g.scene.children.some(o=>o.isMesh && o.visible && o.material.vertexColors &&
                    Math.hypot(o.position.x-ped.x,o.position.z-ped.z)<.5 && o.position.y>.8);
            if (row.completed>q.completed && (!drop || service.arrival(kind)?.day===env.day)) break;
        }
        check('stops and clears',still && state().completed===q.completed+1);
        if (drop) check(kind+' walks to Sunburst',walking && service.arrival(kind)?.site===site &&
            service.arrival(kind).day===env.day);
        if (id==='delivery') check('parcel beside moving courier',parcel);
        if (evening) {
            check('same clerk reaches the stop',reachedStop);
            window.lifewalkEveningClothes = rider && clothes(rider);
        } else if (kind==='clerk') {
            check('morning and evening clerks wear matching colours',morningClothes &&
                morningClothes===window.lifewalkEveningClothes);
        }
        if (taxi || bus && hour>=7) check('same rider walks aboard',boarding && rider.off && state().pickups===q.pickups+1);
        if (taxi) check('roof light dims after pickup',dark);
    } finally {
        traffic.release(car);
        if (rider) rider.routine = null;
        for (const [c,off,driven,traffic,ai] of old) Object.assign(c,{off,driven,traffic,ai});
        for (const [p,off,x,z] of crowd) Object.assign(p,{off,x,z});
        g.focus = focus;
    }
    return results;
}"""

# Subtract within one JS task. Hidden rooms still count, and the inventory
# deduplicates buffers and texture images shared with the rest of the scene.
CACHE = """() => {
    const g = __neon;
    const rooms = ['sunburst','spinwash','mirabel'].map(k=>g.places.byKey(k).room.group);
    const size = () => {
        const m = g.debug.mem().total;
        return m.geometryBytes+m.textureBytes;
    };
    const full = size();
    const own = rooms.map(r=>{
        g.scene.remove(r);
        try { return full-size(); } finally { g.scene.add(r); }
    });
    g.scene.remove(...rooms);
    try { return [...own,full-size()]; } finally { g.scene.add(...rooms); }
}"""


def walk(page, touch, zh, check):
    def action(code):
        if not touch:
            page.keyboard.press(code)
        elif code in ('KeyX', 'KeyE'):
            page.locator('#tbtns button').filter(has=page.locator('small', has_text=code[-1])).tap()
        else:
            page.locator(f'#shopb [data-k="{code}"]').tap()

    def stop(kind, hour):
        for row in page.evaluate(STOP, [kind, hour]):
            check(*row)

    def door(key, hour, opened):
        page.evaluate(APPROACH, [key, hour])
        page.wait_for_function("""k => {
            const p = __neon.places.byKey(k);
            return !__neon.arrivalHold && __neon.debug.life().clock.hour === __neon.env.tod &&
                !!__neon.places.lifeHint();
        }""", arg=key)
        sign, mark, hint = page.evaluate("""k=>{
            const p = __neon.places.byKey(k);
            return [p.sign.rotation.y === p.lifeDoor.yaw,p.mark.visible,__neon.places.lifeHint()[1]];
        }""", key)
        check(f'{key} at {hour} sign and ring', sign == mark == opened)
        if not opened:
            check(key+' next opening', ('07:00' if key == 'sunburst' else '06:00') in hint)

    def visit(key, hour, answer, prop, label, tip):
        door(key, hour, True)
        if touch:
            # Use the actual left stick and on-screen actions, even for skipping the entry.
            session = page.context.new_cdp_session(page)
            for event, y in [('touchStart', 265), ('touchMove', 203)]:
                session.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints': [{'x': 90, 'y': y}]})
        else:
            page.keyboard.down('KeyW')
        try:
            page.wait_for_function('__neon.cut.active')
        finally:
            if touch:
                session.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
                session.detach()
            else:
                page.keyboard.up('KeyW')
        action('KeyX')
        page.wait_for_function('!__neon.cut.active && !!__neon.inside')
        check(key+' enters', page.evaluate('__neon.inside.key') == key)
        if key == 'sunburst':
            check('bus guest at the counter', page.evaluate('__neon.inside.room.npc.sunburstGuest.g.visible'))
        spot = page.evaluate('() => { const u=__neon.inside.room.uses[0]; return [u.x,u.z]; }')
        check(key+' walk to counter', page.evaluate(WALK, spot))
        action('KeyE')
        choices = page.locator('#shopl li b').all_text_contents()
        check(key+' localized choices '+str(choices), len(choices)==3 and choices[answer]==label)
        if key == 'spinwash':
            check('washer running', page.evaluate('__neon.inside.room.lifeVisit.washing'))
            page.evaluate('__neon.debug.time(22)')
        if touch:
            if answer:
                page.locator('#shopl li').nth(answer).tap()
        else:
            for _ in range(answer):
                page.keyboard.press('ArrowDown')
        action('Enter')
        check(key+' solved and displayed', page.evaluate("""id=>{
            const r=__neon.inside.room;
            return r.lifeVisit.solved && r.activityProps[id].visible;
        }""", prop))
        message = page.locator('#shopf').text_content()
        check(key+' localized result '+message, tip in message)
        action('Escape')
        if key == 'sunburst':
            check('walk to board', page.evaluate(WALK, [3.45, .65]))
            action('KeyE')
            rows = page.locator('#shopl li').all_text_contents()
            check('Thursday and Friday notices '+str(rows), len(rows)==2 and
                  ('潮井鱼市' if zh else 'Tidewell Fish Exchange') in rows[0] and '05:00–07:00' in rows[0] and
                  ('学个新舞步' if zh else 'LEARN THE NEW STEP') in rows[1] and '20:00–23:00' in rows[1])
            action('Escape')
        page.evaluate(WALK, page.evaluate('__neon.inside.room.exit'))
        page.wait_for_function('!__neon.inside && !__neon.busy')
        page.evaluate("""() => {
            const r = __neon.rules;
            for (let i=0; r.walking && i<100; i++) r.update(1/30);
        }""")
        page.wait_for_function('!__neon.rules.walking')
        check(key+' street exit', page.evaluate('__neon.camera.layers.mask===1'))

    check('locale and controls', page.evaluate('[document.documentElement.lang,__neon.input.touchMode]')
          == ['zh-CN' if zh else 'en', touch])
    report = page.evaluate(f'() => ({DAY})({STOP})')
    for row in report.pop('results'):
        check(*row)
    print(report)
    door('spinwash', 5.99, False)
    door('spinwash', 6, True)
    stop('bus', 6+50/60)
    door('sunburst', 6.99, False)
    door('sunburst', 7, True)
    stop('bus', 7.1)
    stop('delivery', 7.15)
    visit('sunburst', 7.2, 1, 'produceDisplay', '六个芒果' if zh else 'SIX MANGOES',
          '潮井鱼市 · 05:00–07:00 · 成交！' if zh else 'Tidewell Fish Exchange · 05:00–07:00 · SOLD!')
    stop('patrol', 12)
    stop('taxi', 20)
    door('sunburst', 21, False)
    visit('spinwash', 21.99, 2, 'pinnedSocks', '粉色 · 两颗星' if zh else 'PINK · TWO STARS',
          '配成一双' if zh else 'REUNITED!')
    door('spinwash', 22, False)
    visit('mirabel', 23, 0, 'sortedCard', '琉璃湾商区天际线' if zh else 'GLASSWATER SKYLINE',
          'Club Prism 夜店 · 20:00–23:00 · 跟排队' if zh else 'Club Prism · 20:00–23:00 · LEARN')
    sizes = page.evaluate(CACHE)
    print('unique room bytes and total', sizes)
    for key, size, cap in zip(['sunburst', 'spinwash', 'mirabel', 'cache'], sizes, [1.25, 1.75, 2, 5]):
        check(key+' inventory', 0 < size <= cap*2**20)


def main():
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS, executable_path=CHROME if Path(CHROME).exists() else None)
        for locale in ['en-US', 'zh-CN']:
            for touch in [False, True]:
                mode = 'touch' if touch else 'keys'
                print(locale, mode, flush=True)
                page = browser.new_page(viewport={'width': 640, 'height': 360}, locale=locale, has_touch=touch)
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))

                def check(label, passed):
                    results.append(passed)
                    print('PASS' if passed else 'FAIL', label, flush=True)

                try:
                    page.add_init_script(f"localStorage.setItem('neon-controls','{mode}')")
                    page.goto((Path(ROOT)/'dist/index.html').as_uri()+'?debug')
                    page.wait_for_function('window.__neon?.debug && !document.querySelector("#go").disabled && '
                                           'document.querySelector("#go").offsetParent', timeout=180000)
                    start = page.locator('#go')
                    start.tap() if touch else start.click()
                    page.evaluate("""async () => {
                        for(let i=0;i<8;i++) { await new Promise(requestAnimationFrame); __neon.debug.skip(); }
                    }""")
                    wait_world(page)
                    walk(page, touch, locale=='zh-CN', check)
                except Exception as e:
                    check(f'{locale} {mode} interrupted: {e}', False)
                    print(page.evaluate("""() => {
                        const g = window.__neon;
                        return [g?.env?.tod,g?.busy,g?.inside?.key,g?.player?.pos?.toArray(),
                            document.querySelector('#tbtns')?.innerText,document.querySelector('#shop')?.innerText];
                    }"""))
                finally:
                    page.close()
                    check('no page errors '+str(errors), not errors)
        browser.close()
    print(f'{sum(results)}/{len(results)} passed')
    if not all(results):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
