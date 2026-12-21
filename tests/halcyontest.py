"""Protect Halcyon’s reclaimed waterfront, causeway span, Act II heights, and distance transitions."""
import argparse
import json
from pathlib import Path

from common import boot, run_cases, sync_playwright
from smoke import run


# Reclaimed waterfront, land and water crossings, and saves
NAVIGATION = """() => {
    const g = __neon, {debug: d, gps, districts, R, peds} = g, checks = [];
    const check = (name, ok, detail) => checks.push([name, ok === true, detail]);
    const direct = (mode, a, b) => {
        const r = gps.test(mode, ...a, ...b);
        check(mode + ' direct ' + a + ' to ' + b,
              r.ok && !r.tail && r.pts === 2 && r.len === r.straight && (r.wet === null || r.wet === 1), r);
    };
    direct('drive', [-485, 57], [-295, 57]);
    direct('walk', [-309, 45], [-471, 45]);
    for (const z of [47, 59]) {
        const r = gps.test('walk', -485, z, -295, z);
        check('walk across the deck via the approaches at z=' + z, r.ok && !r.tail && r.len <= 200 &&
              r.line.slice(1,-1).every(([x,v]) => x <= -450 || (v >= 44 && v <= 62)), r);
    }
    const grids = districts.byName.town;
    for (const [mode, total] of [['drive', 360], ['boat', 2795], ['air', 2801]]) {
        const {x0, z0, cs, w, h, cost} = grids.grid(mode);
        let count = 0, throat = 0;
        for (let j = 0; j < h; j++) {
            const z = z0 + (j + .5) * cs;
            if (Math.abs(z) > 150) continue;
            for (let i = 0; i < w; i++) {
                const x = x0 + (i + .5) * cs;
                if (x <= -480 || x >= -300 || !cost[j * w + i]) continue;
                count++;
                if (z >= 46 && z <= 62) throat++;
            }
        }
        check(mode + ' grid survey', count === total && (mode === 'drive' || throat === 55), {count, throat});
        if (mode !== 'drive') {
            direct(mode, [-390, 80], [-390, 20]);
            direct(mode, [-390, 20], [-390, 80]);
        }
    }
    const nav = gps.navStats();
    check('unchanged navigation allocation',
          Object.values(nav.grids).reduce((a, b) => a + b, 0) === 2849562 && nav.work === 6818040, nav);
    const park = gps.test('air', -776.6, 165, -836.6, 362.5);
    check('marina to park GPS keeps its western approach',
          park.ok && !park.tail && park.len >= 410 && park.len <= 430 &&
          park.line.every(([x]) => x < -640) && park.line.some(([x,z]) => x === -650 && z === 350), park);
    const lanes = R.edges.filter(e => [64, 65].includes(e.id));
    check('unchanged drive lanes', lanes.length === 2 && lanes.every(e => Math.abs(e.len - 258) < .001),
          lanes.map(e => [e.id, e.len]));
    const banks = [
        {id: 'west', gap: [-464, -458], rail: -473, shore: -480, face: -416, step: -448, dir: 1,
         loops: [[[-483,41.4],[-483,39],[-477,39],[-421,39],[-421,10],[-477,10],[-477,39]],
                 [[-483,64.6],[-483,67.5],[-474,67.5],[-422,67.5],[-422,65],[-474,65],[-474,67.5]]]},
        {id: 'east', gap: [-309, -303], rail: -320, shore: -300, face: -364, step: -332, dir: -1,
         loops: [[[-286,41.4],[-292,41.4],[-292,39],[-303,39],[-357,39],[-357,10],[-303,10],[-303,39]],
                 [[-286,65],[-292,65],[-292,67.5],[-316,67.5],[-358,67.5],[-358,65],[-316,65],[-316,67.5]]]},
    ];
    for (const b of banks) {
        const x = (b.gap[0] + b.gap[1]) / 2;
        for (const [outside, edge, inside] of [[43,44,45], [63,62,61]]) {
            direct('walk', [x, outside], [x, inside]);
            const r = gps.test('walk', b.rail, outside, b.rail, inside);
            const legal = r.line.slice(1).every(([vx, vz], i) => {
                const [ux, uz] = r.line[i];
                if (uz === vz || (uz-edge)*(vz-edge) > 0) return true;
                const ix = ux + (vx-ux)*(edge-uz)/(vz-uz);
                return ix < -480 || ix > -300 || banks.some(b => b.gap[0] <= ix && ix <= b.gap[1]);
            });
            check(b.id + ' GPS detours around rail z=' + edge, r.ok && !r.tail && r.pts > 2 && legal, r);
        }
        for (const [i, loop] of b.loops.entries()) {
            const nodes = loop.map(coords => peds.node(...coords));
            const linked = nodes.every((n, j) => n.x === loop[j][0] && n.z === loop[j][1] &&
                (!j || n.adj.some(e => e.to === nodes[j-1] && !e.cross) &&
                       nodes[j-1].adj.some(e => e.to === n && !e.cross)));
            check(b.id + ' pedestrian loop ' + i + ' connects without traffic crossings', linked);
        }
        const depth = (x,z) => d.seaFn(x,z).depth;
        check(b.id + ' new quay, shoulder and south lip are dry',
              depth(b.face-b.dir*2, 40) === 0 && depth(b.face-b.dir*2, 70) === 0 &&
              depth(b.face+b.dir*.1, 40) > 2 && depth(b.face-b.dir*2, 70.1) > 2 &&
              depth(b.step-b.dir*2, 75) === 0 && depth(b.step+b.dir*2, 75) > 2);
    }
    const bed = [[-450, -2.80],[-420,-3.38],[-410,-3.50],[-390,-3.74],[-370,-3.50],[-330,-2.80]];
    check('original bed profile and 3.14 m crown depth',
          bed.every(([x,y]) => [7.98,53,70.02,76.02].every(z => Math.abs(d.seaFn(x,z).bed-y) <= .01)) &&
          d.seaFn(-390,53).depth === 3.14 && d.seaFn(-413.65,53).depth === 0);
    return checks;
}"""


LAND = """() => {
    const g = __neon, {debug: d, player: p, vehicles, swim, cam} = g, dt = 1/30, checks = [];
    const check = (name, ok, detail) => checks.push([name, ok === true, detail]);
    const ctl = {move: 1, strafe: 0, sprint: false, jump: false};
    const foot = (x, z) => {
        p.vault.reset(); swim.sleep(cam);
        d.foot(x, g.L.surf.at(x,z), z);
        p.onGround = true;
    };
    const skate = (yaw, frames, until = () => false, each = () => {}) => {
        let top = p.pos.y, dry = true;
        for (let i = 0; i < frames && !until(); i++) {
            if (!swim.update(dt, ctl, cam)) p.update(dt, ctl, yaw, vehicles, g.audio);
            top = Math.max(top, p.pos.y);
            dry &&= !swim.wet;
            each();
        }
        return {x: p.pos.x, z: p.pos.z, top, dry};
    };
    for (const [from, to, z, direction] of [[-295,-485,47,-1], [-485,-295,59,1]]) {
        foot(from, z);
        if (direction < 0) g.story.debugJob('cat_burglar', 2);
        const r = skate(direction * Math.PI / 2, 1500, () => (p.pos.x-to)*direction >= 0,
                        () => { if (direction < 0) g.story.update(dt); });
        check('skate across at z=' + z, r.dry && r.top >= 9.45 && (r.x-to)*direction >= 0, r);
        if (direction < 0) {
            const job = g.story.debugState();
            check('register arch, crown and toll gate checkpoints in motion', job.ri === 3, job);
            g.story.key({code:'Escape'});
        }
    }
    for (const [x, closed] of [[-461,-473], [-306,-320]]) {
        for (const [z, direction] of [[40,1], [65,-1]]) {
            foot(x,z);
            const r = skate(direction > 0 ? 0 : Math.PI, 90, () => rInside(p.pos.z));
            check('flat opening at ' + x + ', ' + z, rInside(r.z) && r.dry, r);
            foot(closed,z);
            const blocked = skate(direction > 0 ? 0 : Math.PI, 65);
            check('closed rail from quay at ' + closed + ', ' + z, !rInside(blocked.z) && blocked.dry, blocked);
        }
    }
    function rInside(z) { return z > 44.5 && z < 61.5; }
    foot(-430, 47);
    const rail = skate(Math.PI, 100);
    check('arch rail holds from the deck', rail.z >= 44 && rail.dry, rail);
    foot(-440, 10.5);
    const wall = skate(Math.PI, 100);
    check('outer rail holds a dry pedestrian', wall.z >= 8 && wall.dry, wall);
    d.foot(-430, 0, 67.5);
    const z = 57.4, c = vehicles.cars[d.asType('sedan', -485, z, Math.PI/2)];
    const other = vehicles.cars.filter(v => v !== c && !v.off);
    for (const v of other) v.off = true;
    try {
        for (const [x, end, direction, cruise] of [[-485,-295,1,Infinity], [-295,-485,-1,9]]) {
            d.put(c,x,z,direction*Math.PI/2); d.repair(c); d.drive(c);
            let top = 0, dry = true;
            for (let i = 0; i < 1500 && (c.x-end)*direction < 0; i++) {
                const throttle = Math.hypot(c.vx,c.vz) < cruise ? 1 : 0;
                vehicles.update(dt, {throttle, steer: 0, hand: false}, cam, p);
                g.sinking.update(dt);
                top = Math.max(top,c.y);
                dry &&= !c.sink && c.z > 44 && c.z < 62 && g.vehicle === c;
            }
            check('drive over crest ' + (cruise === Infinity ? 'at full throttle' : 'at low speed'),
                  dry && top >= 9.45 && (c.x-end)*direction >= 0,
                  [c.x,c.z,top,dry]);
        }
        d.put(c,-390,z,Math.PI/2);
        c.y = c.gy = 9.5; c.air = false;
        d.interact();
        check('step out on the crown', g.mode === 'foot' && Math.abs(p.pos.y-9.5) < .4 && !swim.wet,
              p.pos.toArray());
    } finally {
        d.leave();
        for (const v of other) v.off = false;
    }
    for (const x of [-440,-340]) {
        p.vault.reset(); swim.sleep(cam);
        d.foot(x,-1.74,7.45); p.yaw = 0;
        swim.update(dt,{move:0,strafe:0},cam);
        swim.update(dt,{move:0,strafe:0,jump:true},cam);
        const mantle = p.vault.move?.kind;
        for (let i=0; i<25 && p.vault.active; i++) p.vault.step(dt);
        const coping = p.vault.onCoping() && !swim.wet;
        p.vault.release(false);
        const vault = p.vault.probe();
        if (vault?.kind === 'vault') p.vault.start(vault);
        for (let i=0; i<16 && p.vault.active; i++) p.vault.step(dt);
        check('swim exit at ' + x, mantle === 'mantle' && coping && vault?.kind === 'vault' &&
              p.pos.z > 9.44 && Math.abs(p.pos.y) < .1, [mantle,coping,vault?.kind,p.pos.toArray()]);
    }
    return checks;
}"""


WATER = """async () => {
    const g = __neon, {boats, debug: d, story} = g, B = boats.debug, dt = 1/30, checks = [];
    const check = (name, ok, detail) => checks.push([name, ok === true, detail]);
    const idle = {throttle: 0, steer: 0, up: false};
    g.camera.position.set(-390, 2, 53);
    d.time(12);
    g.money = Math.max(g.money, 500);
    for (const site of [0, 2]) {
        const rental = B.rent(site);
        check('rent crossing craft ' + site, rental?.driving, rental?.on);
        if (!rental?.driving) continue;
        for (const [z, dir] of [[84,-1],[18,1]]) {
            B.put(-390,z,dir < 0 ? Math.PI : 0);
            const r = B.sim(5,1);
            check(rental.on + ' through the full strait from z=' + z,
                  (dir < 0 ? r.b.z < 20 : r.b.z > 80) && r.b.hp === rental.b.hp &&
                  !r.b.down && r.minDepth > 2, [r.b,r.minDepth]);
        }
        B.put(-430,85,Math.PI);
        const stop = B.sim(4,1).b;
        const back = B.sim(4,-1).b;
        check(rental.on + ' stops at the south wall and reverses',
              stop.z >= 70 && stop.z < 79 && back.z > stop.z + 3 && !back.down, [stop,back]);
        if (site === 2) {
            // Run the open-water leg to the marsh approach. The GPS probe
            // also verifies the winding route from there to the outpost dock.
            const x = -650, z = 350, b = g.vehicle;
            B.put(-776.6,165,Math.atan2(x+776.6,z-165));
            for (let i=0; i<1800 && !b.down && Math.hypot(x-b.x,z-b.z) > 7; i++)
                boats.update(dt,{throttle:.55,steer:0,up:false});
            check('rented airboat reaches the Sawgrass approach from the marina',
                  !b.down && Math.hypot(x-b.x,z-b.z) <= 7, {x:b.x,z:b.z,hp:b.hp});
        }
        boats.drop();
    }

    boats.gift('motor','#dddddd');
    const yacht = boats.own.motor;
    const clear = (x,z,yaw) => boats.hullClear(yacht.spec,{x,z,yaw},[]);
    const throat = [];
    for (let x=-410; x<=-370; x+=4) for (let z=46; z<=62; z+=4) throat.push(clear(x,z,0));
    check('largest hull clears the full 55-cell throat', throat.every(Boolean), throat.filter(Boolean).length);
    for (const [label,x,z,yaw] of [['west south turn',-430,75,Math.PI],['east south turn',-350,75,Math.PI],
                                    ['west north wall',-440,3,0],['east north wall',-340,3,0]]) {
        const inward = clear(x,z,yaw);
        const parallel = clear(x,z,Math.PI/2);
        check('full yacht sweep at ' + label, !inward && parallel, {inward,parallel});
    }

    story.debugJob('bay_dash',1);
    story.update(dt); // Let the mission lend its water scooter.
    // The loan uses a timed door fade before handing over the helm.
    for (let i=0; i<120 && !g.vehicle?.boat; i++) await new Promise(requestAnimationFrame);
    const start = story.debugState().mark;
    if (start && B.put(start[0],start[2],0)) story.update(dt);
    B.put(-432,89,Math.atan2(12,-7));
    let ri = 0, enteredAt, safe = true;
    for (let i=0; i<360 && g.vehicle?.boat; i++) {
        const b = g.vehicle;
        const angle = Math.atan2((ri >= 2 ? -382 : -420)-b.x, (ri >= 2 ? 94 : 82)-b.z);
        const error = Math.atan2(Math.sin(angle-b.yaw),Math.cos(angle-b.yaw));
        boats.update(dt,{throttle: .55, steer: Math.max(-1,Math.min(1,error*2)), up: false});
        story.update(dt);
        ri = story.debugState().ri;
        if (ri === 2 && !enteredAt) enteredAt = [b.x,b.z];
        safe &&= d.seaFn(b.x,b.z).depth > 0 && !b.down && b.hp === b.maxHp;
        if (ri >= 2 && b.x > -394) break;
    }
    check('regatta collects Pillar 2 from the southwest and turns east', ri === 2 && safe &&
          g.vehicle?.x > -394 && g.vehicle?.z > 70, {ri,safe,enteredAt,end:B.state().b});
    story.key({code:'Escape'});
    boats.drop();

    // Replay every waypoint transition, including the closing leg. A disk that
    // contains the entire hull also bounds any intermediate heading at a turn.
    const land = [[-480,-416,8,70],[-480,-448,70,76],[-364,-300,8,70],[-332,-300,70,76]];
    const fromFill = b => Math.min(...land.map(([a,c,u,v]) =>
        Math.hypot(Math.max(a-b.x,0,b.x-c),Math.max(u-b.z,0,b.z-v))));
    const types = boats.ai.map(b => b.type).sort();
    check('four full ambient boat routes', types.join() === 'ferry,fisher,sailA,sailB', types);
    for (const b of boats.boats) b.off = true;
    g.camera.position.set(0,0,5000);
    for (const b of boats.ai) {
        const {route,spec} = b;
        const radius = Math.hypot(spec.L,spec.B)/2, legs = route.map(() => 0);
        const perimeter = route.reduce((total,[x,z],i) => {
            const [u,v] = route[(i+1)%route.length];
            return total + Math.hypot(u-x,v-z);
        },0);
        const maxSteps = Math.ceil((3*perimeter/spec.speed+120)/dt);
        Object.assign(b,b.home,{off:false,wp:1,vx:0,vz:0,speed:0,yawRate:0});
        let distance = fromFill(b), clearance = distance-radius, depth = Infinity;
        for (let i=0; i<maxSteps && legs.some(n => !n); i++) {
            const {x,z,wp} = b;
            boats.update(dt,idle);
            if (b.wp !== wp) legs[wp]++;
            const next = fromFill(b);
            clearance = Math.min(clearance, Math.min(distance,next)-radius-Math.hypot(b.x-x,b.z-z)/2);
            distance = next;
            // Sweep the oriented footprint at <=2 m spacing as it rounds the waypoints.
            const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
            const l = Math.ceil(spec.L/2), w = Math.ceil(spec.B/2);
            for (let j=0; j<=l; j++) for (let k=0; k<=w; k++) {
                const u = spec.L*(j/l-.5), v = spec.B*(k/w-.5);
                depth = Math.min(depth,d.seaFn(b.x+fx*u+fz*v,b.z+fz*u-fx*v).depth);
            }
        }
        check(b.type + ' lap, hull clearance and draft', legs.every(n => n > 0) &&
              clearance >= 10 && depth >= spec.draft, {legs,clearance,depth,draft:spec.draft});
        b.off = true;
    }
    return checks;
}"""


# Sample visible triangles from the packed production batches. Intersect the
# submerged wall planes away from copings and piers, including both old-shore
# joins and the stepped corners. The count is a conservative strip allocation
# including the reused bay, its trim, and the far boxes.
MESHES = """() => {
    const g = __neon, triangles = [];
    let bytes = 0;
    g.scene.traverse(m => {
        const tag = m.userData.waterfront;
        if (!tag || !['old','key'].includes(tag.district) || !['solid','glow'].includes(tag.batch)) return;
        const geom = m.geometry, p = geom.attributes.position;
        const attrs = Object.values(geom.attributes);
        const plain = attrs.filter(a => !a.isInterleavedBufferAttribute);
        const packed = new Set(attrs.filter(a => a.isInterleavedBufferAttribute));
        const stride = plain.reduce((sum,a) => sum+a.array.BYTES_PER_ELEMENT*a.itemSize,0) +
                       [...packed].reduce((sum,a) => sum+a.data.stride*(a.data.array?.BYTES_PER_ELEMENT ?? 1) +
                                                (a.probe ? a.itemSize*a.probe.BYTES_PER_ELEMENT : 0),0);
        for (let i=0; i<p.count; i+=3) {
            const a=p.getX(i), b=p.getX(i+1), c=p.getX(i+2);
            if (Math.min(a,b,c) < -480.25 || Math.max(a,b,c) > -299.75) continue;
            const u=p.getZ(i), v=p.getZ(i+1), w=p.getZ(i+2);
            if (Math.min(u,v,w) < 7.9 || Math.max(u,v,w) > 76.1) continue;
            bytes += 3*stride + (tag.batch === 'solid' ? 12 : 0);
            if (tag.batch === 'solid') triangles.push([[a,p.getY(i),u],[b,p.getY(i+1),v],[c,p.getY(i+2),w]]);
        }
    });
    const covers = (plane, fixed, s, y) => triangles.some(t => {
        if (t.some(v => Math.abs(v[plane]-fixed) > .015)) return false;
        const axis = 2-plane;
        if (Math.abs((t[1][axis]-t[0][axis])*(t[2][1]-t[0][1]) -
                     (t[2][axis]-t[0][axis])*(t[1][1]-t[0][1])) < 1e-6) return false;
        const cross = (a,b) => (b[axis]-a[axis])*(y-a[1])-(b[1]-a[1])*(s-a[axis]);
        const sides = t.map((a,i) => cross(a,t[(i+1)%3]));
        return sides.every(a => a >= -1e-5) || sides.every(a => a <= 1e-5);
    });
    const runs = [[2,8,-480,-416],[2,8,-364,-300],[2,70,-448,-416],[2,70,-364,-332],
                  [2,76,-480,-448],[2,76,-332,-300],[0,-416,8,41],[0,-364,8,16],
                  [0,-364,32,41],[0,-416,65,70],[0,-364,65,70],[0,-448,70,76],[0,-332,70,76]];
    const gaps = [];
    for (const [plane,fixed,start,end] of runs) for (let s=start+.05; s<end; s+=.4)
        for (const y of [-.81,-1.59,-2.41,-3.79])
            if (!covers(plane,fixed,s,y) && gaps.length < 12) gaps.push([plane,fixed,s,y]);
    const buried = [-479.8,-299.8].filter(x => [12,25,39,65,73].some(z => covers(0,x,z,-1.37)));
    const boxes = g.L.halcyon.old.length + g.L.halcyon.key.length;
    // Each silhouette box adds at most twelve non-indexed triangles in the
    // existing batch. Use the actual silhouette attribute stride.
    const attrs = Object.values(g.districts.byName.town.sil.geometry.attributes);
    const farStride = attrs.reduce((sum,a) => sum+a.array.byteLength/a.count,0);
    return {gaps,buried,boxes,triangles:triangles.length,bytes:bytes+boxes*36*farStride};
}"""


CULLING = """() => {
    const g = __neon, {town,key} = g.districts.byName, {far} = g.debug.view();
    return [[town,-300,-1],[key,-480,1]].map(([e,shore,dir]) => {
        const rows = [];
        for (const distance of [200,350,370,390,425,410,385,370,350,200]) {
            g.districts.update({position:{x:shore+dir*distance*far,z:53}});
            rows.push([e.group.visible, e.sil.visible || !!e.overlap?.visible, e.fade.value]);
        }
        const boxes = g.L.halcyon[e.region.district];
        const foundation = boxes.filter(b => b[7] === -4);
        return {name:e.name, rows, boxes:boxes.length, foundation};
    });
}"""


SHOT = """async ([quality, hour, weather, shot]) => {
    const g = __neon, d = g.debug;
    g.paused = false;
    g.adaptive.enabled = false;
    d.gfx(quality);
    g.env.speed = 0;
    d.time(hour);
    g.env.setWeather(weather);
    const rain = weather === 'rain';
    Object.assign(g.env.w, rain ? {cloud:.95,rain:.6,fog:.12} : {cloud:.12,rain:0,fog:0});
    g.env.wet = rain ? 1 : 0;
    d.foot(shot[0],0,shot[2]);
    d.shot(shot);
    for (let i=0; i<5; i++) await new Promise(requestAnimationFrame);
    const {town,key} = g.districts.byName;
    return {level:g.quality.level, intact:!g.renderer.getContext().isContextLost(),
            draws:d.drawCalls(), triangles:d.tris(), active:[town.on,key.on], hour:g.env.tod, rain:g.env.w.rain};
}"""


def rows(page, check, probe):
    for label, passed, detail in page.evaluate(probe):
        check(label, True if passed else detail if detail is not None else False)


def reload_slot(page, slot):
    # Install the fixture after the outgoing page's pagehide save.
    page.evaluate("slot => sessionStorage.setItem('hc6-next-slot', JSON.stringify(slot))", slot)
    page.reload(timeout=180000)
    page.wait_for_function("""window.__neon?.debug && !__neon.started &&
        !document.querySelector('#go').disabled && document.querySelector('#go').offsetParent""", timeout=180000)
    return page.evaluate("""() => {
        const g = __neon;
        g.paused = true;
        document.getElementById('go').click();
        const v = g.vehicle, p = g.player.pos;
        const safe = v?.boat && g.boats.hullClear(v.spec,v);
        const pose = v ? [v.x,v.y,v.z,v.yaw] : p.toArray();
        if (v?.boat) g.boats.debug.sim(1/30);
        return {where:g.saves.stats.restored, pose, safe, stays:!!v && v.x === pose[0] && v.z === pose[2]};
    }""")


def saves(page, check, seed):
    # Pre-fill positions in the same supported slot schema. The two boat
    # fixtures distinguish a dry centre from a wet centre with a stranded bow.
    for x, z, yaw, boat in [(-484,39,0,False),(-296,39,0,False),(-390,57.4,1.57,False),
                            (-439,26,0,True),(-430,75,3.141592653589793,True)]:
        pos = dict(x=x,y=0,z=z,yaw=yaw)
        world = dict(seed['world'], pos=pos, boat=None, vehicle=None)
        slot = dict(seed, world=world)
        if boat:
            world['boat'] = dict(id='motor',x=x,z=z,yaw=yaw,helm=True)
            slot['boats'] = ['motor']
        elif x == -390:
            world['vehicle'] = dict(pos,kind='car',type='sedan')
        r = reload_slot(page, slot)
        rx, height, rz = r['pose'][:3]
        if boat:
            passed = r['where'] == 'boat' and r['safe'] and r['stays'] and abs(r['pose'][3]-yaw) < .01
            passed &= .02 < abs(rx-x)+abs(rz-z) < 40
        else:
            deck = x == -390
            passed = r['where'] == ('vehicle' if deck else 'foot') and abs(rx-x)+abs(rz-z) < .2
            passed &= abs(height-(9.5 if deck else 0)) < .2
        check(f'pre-fill save at ({x}, {z})', True if passed else r)


def halcyon(page, check, shots):
    J = page.evaluate
    page.add_init_script("""(() => {
        const slot = sessionStorage.getItem('hc6-next-slot');
        if (!slot) return;
        sessionStorage.removeItem('hc6-next-slot');
        localStorage.setItem('neon-coast-save-2', slot);
    })()""")
    J('__neon.paused = true')
    cold = J("""({memory:__neon.debug.mem().total,boot:__neon.debug.bootTimes()
        .filter(e => ['titleReady','worldFullyBuilt','buildCity/edges','buildKey/street'].includes(e.name))})""")
    print('Initial diagnostics', json.dumps(cold), flush=True)
    for probe in ('footprints().bad','propsOnRoad()','doorCheck()','beachCheck()','parkedCheck().bad'):
        check(probe, J('__neon.debug.' + probe), [])
    slots = J("""() => {
        const g = __neon, snapshots = [];
        for (const [x,z] of [[-440,10],[-340,10]]) {
            g.debug.foot(x,0,z); g.player.onGround = true;
            const r = g.saves.manual();
            snapshots.push({r,slot:r.ok && JSON.parse(localStorage.getItem('neon-coast-save-2'))});
        }
        return snapshots;
    }""")
    for x, saved in zip((-440,-340),slots):
        check(f'write a slot on new land at {x}', bool(saved['slot']))
    rows(page, check, NAVIGATION)
    mesh = J(MESHES)
    check('submerged retaining faces have continuous coverage', mesh['gaps'], [])
    check('old shoreline faces removed at the joins', mesh['buried'], [])
    check('two silhouettes stay within 144 triangles', 0 < mesh['boxes']*12 <= 144)
    check('waterfront strip stays within 2 MB of geometry', True if 0 < mesh['bytes'] <= 2000000 else mesh)
    print('Waterfront mesh', json.dumps(mesh), flush=True)
    expected = [[True,False],[True,False],[True,True],[True,True],[False,True],
                [False,True],[False,True],[True,True],[True,False],[True,False]]
    for quality in ('low','high'):
        J('level => __neon.debug.gfx(level)', quality)
        for result in J(CULLING):
            status = [row[:2] for row in result['rows']]
            check(f'{quality}/{result["name"]} detail and silhouette handover', status, expected)
            check(f'{quality}/{result["name"]} quay silhouette reaches below water', len(result['foundation']), 2)
        for hour, weather in [(12,'clear'),(22,'rain')]:
            for side, z in [('north',-20),('south',115)]:
                r = J(SHOT,[quality,hour,weather,[-390,2,z,-390,5,53]])
                passed = (r['level'] == quality and r['intact'] and all(r['active']) and
                          r['draws'] > 0 and r['triangles'] > 0 and r['hour'] == hour and
                          (r['rain'] > .1) == (weather == 'rain'))
                check(f'{quality} {weather} approach from {side} renders both banks', True if passed else r)
                if shots:
                    page.screenshot(path=shots/f'{quality}-{weather}-{side}.png', timeout=60000)
        if shots:
            J(SHOT,[quality,12,'clear',[-410,-1.3,11,-416,-2.5,16]])
            page.screenshot(path=shots/f'{quality}-submerged.png', timeout=60000)
        J('__neon.paused = true')
    J("""() => { const g=__neon; g.debug.shot(null); g.swim.sleep(g.cam);
        g.debug.foot(-295,0,47); g.player.vault.reset(); }""")
    rows(page, check, LAND)
    traffic = J(TRAFFIC)
    check('ordinary traffic follows both ramps and the crown',
          True if traffic['crossed'] and not traffic['bad'] and min(traffic['samples'].values()) > 0 else traffic)
    rows(page, check, WATER)
    print('After visits', json.dumps(J('__neon.debug.mem().total')), flush=True)
    for x, saved in zip((-440,-340),slots):
        if saved['slot']:
            r = reload_slot(page,saved['slot'])
            passed = r['where'] == 'foot' and max(abs(a-b) for a,b in zip(r['pose'],[x,0,10])) < .2
            check(f'resume on new land at {x}', True if passed else r)
    seed = next((saved['slot'] for saved in slots if saved['slot']), None)
    if seed:
        saves(page,check,seed)


def waterfront_case(argv):
    parser = argparse.ArgumentParser()
    parser.add_argument('--shots', type=Path, help='capture the water approaches and the submerged west wall')
    args = parser.parse_args(argv)
    if args.shots:
        args.shots.mkdir(parents=True, exist_ok=True)
    run(lambda page, check: halcyon(page, check, args.shots))


# Bridge driving, boat clearance, traffic, and flat-road save migration
# The Halcyon Causeway's arched span (T-003): driving over it, traffic on it, boats under it, the checks.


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


# Act II bridge heights
def midspan(page, check):
    route = page.evaluate("""() => {
        const g = __neon, { debug: d, story } = g;
        d.chapter(4);
        d.job('cat_burglar', 2);
        if (g.cut.active) d.skip();
        const a = story.active, arch = a.pts[0];
        d.foot(arch.x, g.L.surf.at(arch.x, arch.z), arch.z);
        story.update(0);
        const atArch = a.ri;
        const x = -390, z = 47, deckY = g.L.surf.at(x, z);
        const mark = d.jobState().mark;
        d.foot(x, 0, z);
        story.update(0);
        const belowDeck = a.ri;
        d.foot(x, deckY, z);
        story.update(0);
        return { atArch, mark, deckY, belowDeck, onDeck: a.ri };
    }""")
    check('the approach advances to midspan', route['atArch'], 1)
    check('the midspan marker sits on the deck', route['mark'], [-390, route['deckY'], 47])
    check('under the deck does not count', route['belowDeck'], 1)
    check('on the deck advances to the toll gate', route['onDeck'] - route['belowDeck'], 1)

    car = page.evaluate("""() => {
        const g = __neon, { debug: d, story } = g;
        d.chapter(7);
        d.job('ferris_focus', 1);
        if (g.cut.active) d.skip();
        const a = story.active, c = a.car;
        for (let i = 0; i < 1500 && c.x > -390 && !g.busy; i++) {
            const x = c.x + 24;
            d.foot(x, g.L.surf.at(x, c.z), c.z);
            story.update(0.05);
        }
        return { x: c.x, y: c.y, deckY: g.L.surf.at(c.x, c.z) };
    }""")
    check('the convertible reaches midspan', -391 < car['x'] <= -390)
    check('the convertible rides on the deck', car['y'], car['deckY'])


# Causeway draw and district transitions
# The trestle and pier exercise opposite cases where a whole shore is absent.
TRANSITION_VIEWS = {
    'key-east': [-485, 2.5, 57],
    'crown': [-390, 12, 48],
    'west-wall': [-298, 2.5, 67],
    'trestle': [-880, 3, 215],
    'pier': [272, 3, 160],
    'spire': None,  # use the real terrace height
    'inland-key': [-740, 3, 53],
}

CHECK = """() => {
    const g = __neon, d = g.districts, bridge = g.scene.getObjectByName('Halcyon Causeway');
    if (bridge?.parent !== g.scene) throw Error('causeway is not independent of both districts');
    const body = bridge.children.find(o => o.userData.shadowStatic);
    body.geometry.computeBoundingBox();
    const {min, max} = body.geometry.boundingBox;
    if (min.x > -480 || max.x < -300 || max.y < 14 || min.y > -5 ||
        !body.receiveShadow || !(body.castShadow || body.userData.shadowProxied))
        throw Error('incomplete causeway or missing shadows');
    if (g.city.blinkers.length !== 2 || !bridge.children.some(o => o.isPoints && o.geometry.attributes.position.count >= 30))
        throw Error('missing blinkers or halos');

    // Walk across each switch in both directions, including a reversal inside the dead band.
    g.debug.view(1, 1);
    for (const [id, show, hide, point] of [
        ['A', 380, 420, r => [-300-r, 53]],
        ['B', 380, 420, r => [-480+r, 53]],
        ['C', 300, 330, r => [-880, 150-r]],
    ]) {
        for (const [r, on] of [[hide+1,false], [show+1,false], [show-1,true], [hide-1,true], [hide+1,false]]) {
            const [x,z] = point(r);
            d.update({position:{x,z}});
            if (d['show'+id] !== on || d['sil'+id].visible === on || !bridge.visible)
                throw Error('bad district handover ' + id + ' at ' + r);
        }
    }
    return bridge.children.filter(o => o.isMesh && o.layers.test(g.camera.layers))
        .map(o => (o.geometry.index || o.geometry.attributes.position).count / 3);
}"""

TURN = """async pos => {
    const g = __neon, d = g.districts, bridge = g.scene.getObjectByName('Halcyon Causeway');
    const t = g.L.key.buildings.find(b => b.spire).terrace;
    const [x,y,z] = pos || [t.X + 22, t.Y + 2, t.Z];
    // From the crown, look along the deck so that the gateway sign is also in the frustum.
    const targetX = x === -390 ? -312 : -390;
    const angle = Math.atan2(53-z, targetX-x), distance = Math.hypot(53-z, targetX-x);
    const frame = () => new Promise(resolve => { g.afterDraw = resolve; });
    // The pier updates before the camera. Let a cut settle before measuring yaw alone.
    g.debug.shot([x,y,z, targetX,9.5,53]);
    await frame();
    const groups = () => ({
        causeway: bridge.visible, town: g.city.group.visible, key: d.showB, park: g.parkWorld.group.visible,
        townSkyline: d.silA.visible, keySkyline: d.silB.visible, parkSkyline: d.silC.visible,
        wheel: g.pier.fx.root.visible, carousel: g.pier.fx.root.visible && g.pier.fx.horses.parent.visible,
        ...Object.fromEntries(Object.entries(g.parkWorld.P2).map(([k,o]) => [k, d.showC && o.g.visible])),
        ...Object.fromEntries(g.L.streetTreeMeshes.meshes.map((m,i) => ['trees'+i, m.visible])),
    });
    // Check the view camera only. Being in the scene or in a shadow pass is insufficient.
    const drawn = new Set(), saved = new Map(), toggles = [];
    for (const o of bridge.children) {
        if (!o.layers.test(g.camera.layers)) continue;
        saved.set(o, o.onAfterRender);
        o.onAfterRender = (_, scene, camera) => { if (camera === g.camera) drawn.add(o); };
    }
    let previous, hits = 0;
    try {
        for (let deg = 0; deg <= 360; deg += 30) {
            const a = angle + deg * Math.PI / 180;
            drawn.clear();
            g.debug.shot([x,y,z, x + Math.cos(a)*distance, 9.5, z + Math.sin(a)*distance]);
            await frame();
            if (!bridge.visible || g.renderer.getContext().isContextLost()) throw Error('bridge or context lost');
            if (deg % 360 === 0 && drawn.size !== saved.size) throw Error('missing bridge draw at ' + deg);
            if ([...drawn].some(o => o.userData.shadowStatic)) hits++;
            const state = groups();
            if (previous) for (const k in state) if (previous[k] !== state[k]) toggles.push([deg,k,state[k]]);
            previous = state;
        }
    } finally {
        for (const [o,fn] of saved) o.onAfterRender = fn;
    }
    return {hits, toggles, town:previous.town, key:previous.key, park:previous.park};
}"""


def main():
    with sync_playwright() as p:
        browser, page, errors = boot(p, 480, 270)
        page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
        try:
            page.evaluate("() => { __neon.env.speed = 0; __neon.debug.time(12); }")
            for level in ('low', 'high'):
                page.evaluate('level => __neon.debug.gfx(level)', level)
                counts = page.evaluate(CHECK)
                if len(counts) != 3 or sum(counts) < 11000:
                    raise AssertionError(counts)
                print(level, 'solid/neon/sign triangles', counts, flush=True)
                for name, pos in TRANSITION_VIEWS.items():
                    result = page.evaluate(TURN, pos)
                    print(level, name, result, flush=True)
                    if result['toggles'] or (name == 'trestle' and result['town']) or (name == 'pier' and result['key']):
                        raise AssertionError((name, result))
            if errors:
                raise AssertionError(errors)
            print('PASS causeway draws, hysteresis and 360° turns')
        finally:
            browser.close()


def transitions_case(_argv):
    main()


if __name__ == '__main__':
    run_cases(
        ('waterfront', waterfront_case),
        ('span', lambda _: run(bridge)),
        ('act-two', lambda _: run(midspan)),
        ('transitions', transitions_case),
        default_options='waterfront',
    )
