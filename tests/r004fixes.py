"""R-004. Simulate in bounded game time, including a forced 15 Hz step."""
from smoke import run
from common import wait_world


DRIVE = """hz => {
    const g = __neon, d = g.debug, br = g.lantern.debug, dt = 1/hz;
    const ctl = {throttle:1, steer:0, hand:false};
    const tick = () => { g.vehicles.update(dt,ctl,g.cam,g.player); g.sinking.update(dt); };
    d.leave();
    const v = d.car(d.asType('sedan',-880,132,0));
    d.drive(v);
    let up = false, deck = false;
    for (let i=0; i<12*hz && v.z<280 && !v.sink; i++) {
        tick();
        if (v.z>139 && v.z<160 && v.y>0.05) up = true;
        if (v.z>207 && v.z<230 && Math.abs(v.y-.6)<.05) deck = true;
    }
    const trestle = up && deck && !v.sink && v.z>=280;
    const end=[v.z,v.y];
    d.put(v,-390,57.4,Math.PI/2);
    tick();
    for(let i=1;i<3*hz && g.saves.unsafe();i++) tick();
    const reason=g.saves.unsafe();
    const crown=!reason && Math.abs(v.y-9.5)<.3 && g.saves.manual().ok;

    d.leave();
    const b = br.state()[0], p = br.point(b.s-120);
    d.foot(p.x,0,p.z-30);
    const c = g.vehicles.cars.find(k=>k.traffic && k.ai && !k.off) || g.vehicles.cars.find(k=>k.traffic);
    g.traffic.railNear(c,p.x-p.uz*2.2,p.z+p.ux*2.2,Math.atan2(p.ux,p.uz));
    c.evtCar = true;
    br.ask(b.id,18);
    let held = 0, moving = false, crossed = false, early = false, lifted = false, closed = false;
    const states = new Set();
    for (let i=0; i<50*hz && !crossed; i++) {
        g.traffic.update(dt,100+i*dt);
        g.lantern.update(dt);
        const h = br.hit(c.x,c.z), st = br.state()[0];
        states.add(st.state);
        if (!h || c.off || !c.ai) break;
        moving ||= c.ai.speed>3;
        lifted ||= st.state==='open';
        closed ||= lifted && st.state==='closed';
        if (!closed && h.s>b.gates[0]) early = true;
        if (st.state==='open' && h.s<b.gates[0]-2 && h.s>b.gates[0]-20 && c.ai.speed<.3) held+=dt;
        crossed = closed && h.s>b.gates[1]+5;
    }
    c.evtCar = false;
    const traffic = moving && !early && held>=1 && crossed && states.size===5;
    const arms = g.lantern.group.children.filter(m=>m.isInstancedMesh && !m.frustumCulled);
    br.tick(6,dt);
    const versions = arms.map(m=>m.instanceMatrix.version);
    br.tick(1,dt);
    const idle = arms.length>=2 && arms.every((m,i)=>m.instanceMatrix.version===versions[i]);
    return {trestle,crown,traffic,idle,detail:[...end,reason,held,crossed,[...states],
        arms.map((m,i)=>m.instanceMatrix.version-versions[i]),d.saveState().unsafe]};
}"""

LENS = """hz => {
    const g=__neon, f=g.palisadeFauna, B=g.boats.debug, dt=1/hz;
    g.debug.leave(); B.rent(0); B.put(540,170,0);
    g.palisadeWorld.group.visible=true;
    g.camera.position.set(540,2,170);
    const a=f.animals.find(a=>a.species==='osprey'), act=a.act, tags=a.tags;
    for(let i=0;i<41*hz && Math.abs(a.t%40-28)>dt/2;i++) f.update(dt);
    const live = z => {
        B.put(540,z,0); g.camera.position.set(540,2,z); f.update(dt);
        return [f.meshes.osprey.m.count, f.sightable().filter(o=>o.a===a).length];
    };
    const boundary=[live(248),live(510),live(248)];
    const diving = a.st==='dive';
    const ig=f.animals.find(a=>a.species==='iguana');
    g.camera.position.set(522,16,16);
    B.put(521,10,0); g.vehicle.y=14;
    const distance=()=>Math.hypot(ig.x-521,ig.z-10);
    f.update(dt);
    const start=distance();
    for(let i=0;i<hz;i++) f.update(dt);
    return {boundary, diving, escape:distance()>start+1, reuse:a.act===act && a.tags===tags};
}"""

TOUCH = """() => {
    const g=__neon, d=g.debug, br=g.lantern.debug, input=g.input;
    g.touch.setMode('touch',false);
    const button=label=>document.querySelector('#tbtns [aria-label="'+label+'"]');
    function press(label,code) {
        g.touch.update();
        const el=button(label);
        if(!el) return false;
        const send=type=>el.dispatchEvent(new PointerEvent(type,{pointerId:7,pointerType:'touch',bubbles:true}));
        send('pointerdown');
        const held=input.isDown(code);
        for(let i=0;i<3;i++) {g.lantern.update(1/30); input.endFrame();}
        send('pointerup'); input.endFrame();
        return held && !input.isDown(code);
    }
    const p=br.point(br.state()[0].s-60), car=d.car(d.asType('sedan',p.x,p.z,Math.atan2(p.ux,p.uz)));
    d.drive(car); car.vx=p.ux*12; car.vz=p.uz*12;
    const n=g.lantern.stats.horns||0;
    const drift=press('DRIFT','Space') && !br.state()[0].request;
    const horn=press('HORN','KeyB') && br.state()[0].request>0 && g.lantern.stats.horns===n+1;
    d.leave(); g.boats.debug.rent(0); g.boats.debug.put(540,170,0); g.boats.debug.sim(.1);
    g.touch.update();
    const helm=!!button('REVERSE') && !!button('ALBUM') && press('CAMERA','KeyB') && g.park.camOn;
    const album=press('ALBUM','KeyL') && g.busy==='album';
    return [drift,horn,!!helm,album];
}"""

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

DRESSING = """() => {
    const g=__neon, data=g.debug.palisadePlacement?.();
    if(!data?.props.length || !data.exclusions.length) return ['missing footprints or exclusions'];
    const failures=[];
    for(const p of data.props) {
        const c=Math.cos(p.yaw), s=Math.sin(p.yaw);
        const {x0,x1,z0,z1}=p.bounds;
        const corners=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]].map(([x,z])=>[p.x+c*x+s*z,p.z-s*x+c*z]);
        const heights=corners.map(([x,z])=>g.L.surf.at(x,z,99));
        if(!(x1>x0 && z1>z0) || corners.some(([x,z])=>g.debug.seaFn(x,z).depth>0)
            || p.y-Math.min(...heights)>.3 || (!p.allowSlope && Math.max(...heights)-p.y>.9))
            failures.push([p.kind,p.x,p.z,p.y,heights]);
        for(const r of data.exclusions) {
            const box=[[r.x0,r.z0],[r.x0,r.z1],[r.x1,r.z1],[r.x1,r.z0]];
            const apart=[[1,0],[0,1],[c,-s],[s,c]].some(([u,v])=>{
                const project=([x,z])=>x*u+z*v, a=corners.map(project), b=box.map(project);
                return Math.min(...a)>=Math.max(...b) || Math.min(...b)>=Math.max(...a);
            });
            if(!apart) failures.push([p.kind,p.x,p.z,r.name]);
        }
    }
    return failures;
}"""

TANK = """() => {
    const g=__neon, vs=g.vehicles, puff=g.fx.puff, rows=[];
    g.debug.leave();
    let muzzle;
    g.fx.puff=(x,y,z)=>{muzzle=[x,y,z]};
    try {
        for(const [x,y,z] of [[-10,0,67],[540,14,42],[700,30,-95]]) {
            const t=vs.spawnTank(x,z,0,y);
            t.cool=0; t.recoil=0; t.elev=.1; t.turretYaw=.4;
            vs.update(0,{throttle:0,steer:0},g.cam,g.player);
            t.barrel.geometry.computeBoundingBox();
            const end=t.barrel.localToWorld(t.group.position.clone().set(0,0,t.barrel.geometry.boundingBox.max.z));
            rows.push(vs.fire() && Math.abs(t.y-y)<.1 && end.distanceTo(end.clone().set(...muzzle))<.05);
        }
    } finally {g.fx.puff=puff; vs.removeTank();}
    return rows;
}"""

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


WRECK = """() => {
    const g=__neon, d=g.debug, br=g.lantern.debug, dt=1/30, b=br.state()[0];
    d.leave();
    d.foot(40,0,404);
    for(const c of g.vehicles.cars) {
        const h=br.hit(c.x,c.z);
        if(h && Math.abs(h.s-b.s)<80) c.off=true;
    }
    const p=br.point(b.s-60), driver=d.car(d.asType('sedan',p.x,p.z,Math.atan2(p.ux,p.uz)));
    d.drive(driver);
    const v=d.car(d.asType('sedan',b.x,b.z,0));
    d.leave(); d.foot(40,0,404);
    br.ask(b.id,12);
    br.tick(5);
    const blocked=br.state()[0].state==='warning';
    d.put(v,p.x,p.z-3,0);
    br.tick(7);
    const raised=br.state()[0].state==='open';
    // Drop a slow car into the open channel. Keep simulating the wreck in view.
    d.put(v,b.x,b.z,0); d.drive(v);
    Object.assign(v,{y:.4,vz:1,vy:-2,air:true});
    g.camera.position.set(b.x,4,b.z-12);
    function tick(sec) {
        for(let i=0;i<30*sec;i++) { g.sinking.update(dt); g.lantern.update(dt); }
        return br.state()[0].state;
    }
    tick(1);
    for(let i=0;i<60;i++) g.swim.update(dt,{move:0,strafe:0},g.cam);
    // The bed here is deep. Keep the camera close through settlement and cleanup age.
    const down=tick(150);
    const bailed=g.swim.wet && g.vehicle!==v && v.sink?.settled;
    g.swim.sleep(g.cam); d.foot(40,0,404);
    g.boats.onHorn({x:b.x,z:b.z+35});
    const boat=tick(10);
    tick(25);
    d.drive(driver);
    g.input.vkey('KeyB',true); g.lantern.update(dt); g.input.endFrame(); g.input.vkey('KeyB',false);
    const requested=br.state()[0].request>0, car=tick(10);
    return [blocked,raised,!!bailed,down,boat,requested,car,!!v.sink && !v.off];
}"""

TANK_LIFT = """() => {
    const g = __neon, d = g.debug, br = g.lantern.debug, spans = br.state(), rows = [];
    d.leave(); d.foot(-10, 0, 67);
    for (const c of g.vehicles.cars) {
        const h = br.hit(c.x, c.z);
        if (h && spans.some(b => Math.abs(h.s - b.s) < 80)) c.off = true;
    }
    for (const boat of g.boats.boats) boat.off = true;
    const boat = {type: 'ski', off: true, vx: 0, vz: 0};
    g.boats.boats.push(boat);

    for (const [index, b] of spans.entries()) {
        const deck = br.point(b.s), gate = br.point(b.gates[0] - 1), exit = br.point(b.stops[1] + 8);
        Object.assign(boat, {x: deck.x - 25 * deck.uz, z: deck.z + 25 * deck.ux});
        for (const source of ['approaching boat', 'boat horn', 'driver horn', 'timed request']) {
            br.tick(40);
            if (source === 'timed request') {
                // Arrive after the warning begins and stay past the request timer.
                br.ask(b.id, 3);
                br.tick(1);
            }
            const tank = g.vehicles.spawnTank(deck.x, deck.z, Math.atan2(deck.ux, deck.uz), deck.y);
            if (source === 'approaching boat') boat.off = false;
            if (source === 'boat horn') {
                d.drive(tank);
                g.boats.onHorn(boat);
            }
            let driver;
            if (source === 'driver horn') {
                driver = d.car(d.asType('sedan', gate.x, gate.z, Math.atan2(gate.ux, gate.uz)));
                d.drive(driver);
                g.input.vkey('KeyB', true);
                g.lantern.update(1 / 30);
                g.input.endFrame();
                g.input.vkey('KeyB', false);
            }
            const blocked = br.tick(5)[index];
            d.put(tank, exit.x, exit.z);
            const clear = br.tick(7)[index];
            rows.push([b.id, source, blocked.state, blocked.lift, clear.state, clear.lift]);
            boat.off = true;
            d.leave(); d.foot(-10, 0, 67);
            if (driver) driver.off = true;
            g.vehicles.removeTank();
        }
    }
    g.boats.boats.pop();
    return rows;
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

TRIAL = """job => {
    const g=__neon, d=g.debug, a=g.palisade, dt=1/30;
    d.leave();
    const v=d.car(d.asType('sedan',465,53,Math.PI/2));
    d.drive(v);
    if(job) d.job('fizz',1);
    const route=[[494,53],[505,62],[505,115]];
    let accidental=false;
    for(const [x,z] of route) {
        for(let i=0;i<300 && Math.hypot(x-v.x,z-v.z)>4;i++) {
            const turn=Math.atan2(x-v.x,z-v.z)-v.yaw;
            const steer=Math.max(-1,Math.min(1,Math.atan2(Math.sin(turn),Math.cos(turn))*2));
            const throttle=Math.hypot(v.vx,v.vz)<9?1:0;
            g.vehicles.update(dt,{throttle,steer,hand:false},g.cam,g.player);
            a.update(dt); accidental ||= !!a.trial;
        }
    }
    const cove=Math.hypot(v.x-505,v.z-115)<6;
    d.put(v,505,51,Math.PI);
    for(let i=0;i<90 && v.z>32;i++) {
        g.vehicles.update(dt,{throttle:1,steer:0,hand:false},g.cam,g.player);
        a.update(dt);
    }
    const active=!!a.trial;
    g.persist();
    return [cove,accidental,v.z<40,!!g.story.active,active];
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

HORNS = """() => {
    const g=__neon, d=g.debug, br=g.lantern.debug, rows=[], spans=br.state();
    g.touch.setMode('touch',false);
    for(const c of g.vehicles.cars) {
        const h=br.hit(c.x,c.z);
        if(h && spans.some(b=>Math.abs(h.s-b.s)<50)) c.off=true;
    }
    const car=d.car(d.asType('sedan',505,100,0));
    d.drive(car);
    for(const [index,b] of spans.entries()) {
        // Observe both the near geometry and the halo batch without fixing a vertex count.
        const lights=[];
        g.lantern.group.traverse(m=>{
            if(!m.isPoints && (!m.material?.isMeshBasicMaterial || m.isInstancedMesh)) return;
            const a=m.geometry.attributes, pos=a.position, rgb=a.aColor || a.color;
            for(let i=0;i<pos.count;i++) {
                if(pos.getY(i)>3 && Math.hypot(pos.getX(i)-b.x,pos.getZ(i)-b.z)<30 &&
                   rgb.getX(i)>.9 && rgb.getY(i)<.05 && rgb.getZ(i)<.1) lights.push([rgb,i,!!m.isPoints]);
            }
        });
        for(const stop of b.stops) {
            const p=br.point(stop);
            d.put(car,p.x,p.z); g.touch.update();
            const el=document.querySelector('#tbtns [aria-label="HORN"]');
            if(!el) {rows.push(false); continue;}
            for(const type of ['pointerdown','pointerup']) el.dispatchEvent(new PointerEvent(type,{pointerId:9,pointerType:'touch'}));
            let lowered=false,held=false,raised=false,valid=true, last;
            const green=new Set();
            for(let i=0;i<720;i++) {
                g.lantern.update(1/30); g.input.endFrame();
                const states=br.state(), st=last=states[index];
                if(states[1-index].state!=='closed') valid=false;
                lowered ||= st.state==='warning' && st.gate>0 && st.gate<1;
                held ||= st.state==='open' && st.gate===1;
                raised ||= held && st.state==='closed' && st.gate===0;
                if(st.angleDeg>8.1 && st.angleDeg<25.1) {
                    green.add(st.state);
                    valid &&= lights.every(([c,j])=>c.getY(j)>.8 && c.getX(j)<.1);
                } else if(st.angleDeg<7.9 || st.angleDeg>25.3) {
                    valid &&= lights.every(([c,j])=>c.getX(j)>.9 && c.getY(j)<.05);
                }
            }
            rows.push(valid && lights.some(l=>l[2]) && lights.some(l=>!l[2]) &&
                lowered && held && raised && last.state==='closed' && green.has('opening') && green.has('closing'));
        }
    }
    d.leave(); g.touch.setMode('keys',false);
    return rows;
}"""

IMPACTS = """() => {
    const g=__neon, vs=g.vehicles, ctl={throttle:0,steer:0}, old=vs.onBoom;
    const rows=[];
    let hit;
    vs.onBoom=(x,y,z)=>{hit=[x,y,z]};
    function shoot(x,y,z,yaw) {
        hit=null;
        const t=vs.spawnTank(x,z,yaw,y);
        Object.assign(t,{elev:.02,turretYaw:0,cool:0,recoil:0});
        if(!vs.fire()) throw Error('no shell');
        for(let i=0;i<120 && !hit;i++) vs.update(1/30,ctl,g.cam,g.player);
        return hit;
    }
    try {
        // A short target in the same lane at three elevations. Only the normal
        // solid query can intercept the shell at this range.
        for(const [x,y,z] of [[-10,0,67],[540,14,42],[700,30,-95]]) {
            const block={x0:x-1,x1:x+1,z0:z+10,z1:z+12,h:y+4};
            g.L.solids.push(block);
            try {
                const q=shoot(x,y,z,0);
                rows.push(!!q && q[2]>block.z0 && q[2]<block.z1 && q[1]>y+2);
            } finally {g.L.solids.pop();}
        }
        const slope=shoot(505,0,43,Math.PI);
        rows.push(!!slope && slope[1]>1 && Math.abs(g.L.surf.at(slope[0],slope[2])-slope[1])<.3);
        const under=shoot(-390,0,81,Math.PI);
        rows.push(!!under && under[2]<45);
    } finally {vs.onBoom=old; vs.removeTank();}
    return rows;
}"""

def fixes(page, check):
    js = page.evaluate

    def reset():
        page.reload(timeout=180000)
        page.wait_for_function("window.__neon?.debug && document.querySelector('#go').offsetParent", timeout=180000)
        js("document.querySelector('#go').click()")
        page.wait_for_function('__neon.started', timeout=180000)
        js("() => { for(let i=0;i<8;i++) __neon.debug.skip(); }")
        wait_world(page)  # T-039: a reload starts a fresh progressive boot

    check('touch horn, barriers and signal windows at all four stops', js(HORNS), [True]*4)
    check('map before discovery', js(MAP), [12,12,40,440,False])
    check('Sunny counts only local pages', js(SUNNY),
          [f'WILDLIFE ALBUM · {n} / 20' for n in (0,0,1,20)])
    check('deck control, slow bail, boat and driver reopen with wreck present',
          js(WRECK), [True,True,True,'closed','open',True,'open',True])
    for job in (True, False):
        reset()
        check(f'cove through route and uphill start (job={job})', js(TRIAL, job),
              [True,False,True,job,not job])
        reset()
        check('giver returns without a timer or unfinished record', js("""() => {
            const g=__neon;
            return !g.story.active && !!g.story.next() && !!g.debug.star().target &&
                !g.palisade.trial && document.querySelector('#palisadeTimer').hidden &&
                !g.save.palisade.best.hillclimb;
        }"""))
    reset()
    check('rotated dressing footprints and region exclusions', js(DRESSING), [])
    check('muzzle matches barrel on street, terrace and summit', js(TANK), [True]*3)
    check('touch drift, horn, helm camera and album', js(TOUCH), [True]*4)
    for touch in (True, False):
        reset()
        mode = 'touch' if touch else 'keyboard'
        slalom = js(SLALOM_CAMERA, touch)
        print(f'{mode} slalom camera', slalom)
        check(f'{mode} camera opens and the boat cruises', slalom['opened'] and slalom['distance'] > 10)
        check(f'{mode} camera charges two seconds and counts one ring',
              [slalom['before'], slalom['during']], [{'t': 0.03, 'next': 1}, {'t': 2.03, 'next': 2}])
        check(f'{mode} camera closes without a catch-up crossing', slalom['after'], {'t': 2.07, 'next': 2})
        check(f'{mode} departure clears the run and the previous position',
              [slalom['cancelled'], slalom['noNewRun']], [True, True])
    reset()
    check('street, terrace, summit targets, slope impact and deck clearance', js(IMPACTS), [True]*5)
    for hz in (30, 15):
        reset()
        result = js(DRIVE, hz)
        print(hz, 'Hz drive', result['detail'])
        for key in ('trestle','crown','traffic','idle'):
            check(f'{hz} Hz {key}', result[key])
        reset()
        lens = js(LENS, hz)
        check(f'{hz} Hz boat lens matches visible dive, disappearance and return',
              [lens['diving'], lens['boundary']], [True, [[1,1],[0,0],[1,1]]])
        for key in ('escape','reuse'):
            check(f'{hz} Hz wildlife {key}', lens[key])
        reset()
        check(f'fresh wake and reverse after grounding (rain={hz==15})', js(WAKE, hz==15), [True]*4)
        cap, surround, rain, hour = js(STAKE)
        print('stake amber contrast', cap, surround, rain, hour)
        check('visible amber stake at night', cap > surround+25 and hour>=21 and (rain>.5)==(hz==15))

    payouts, balances = [], []
    for hz in (20, 30, 60, 120):
        reset()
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
    reset()
    check('map after saved jump', js(MAP), [12,12,40,440,True])
    reset()
    for span, source, *states in js(TANK_LIFT):
        check(f'{span} {source} waits for the tank to clear', states, ['warning', 0, 'open', 1])


if __name__ == '__main__':
    run(fixes)
