"""Protect Tidewell Key registration, roads, landings, Lagoon passage, and the bay’s boat loops."""
from base64 import b64encode
from pathlib import Path

from common import ROOT, run_cases
from smoke import run


# Registered district, road joins, landings, and Lagoon access
def pedestrian_crossings(page, check):
    for seam in (1003.5, 1262.5):
        for side in (-1, 1):
            result = page.evaluate("""([seam, side]) => {
                const g = __neon, l = g.lantern.debug, d = g.debug;
                d.leave();
                const points = [-20, -10, 0, 10, 20].map(ds => {
                    const {x, z, ux, uz} = l.point(seam + ds);
                    return [x - uz * 5.05 * side, z + ux * 5.05 * side, ds];
                });
                const [x, z] = points.shift();
                g.places.putOutside(x, z, 0, g.L.surf.at(x, z, 1));
                g.player.onGround = true;
                const walk = d.walkOut(points);
                return walk.wetFrames === 0 && walk.maxDrop < 0.35 &&
                    walk.out.every(p => p.ok) && g.player.onGround || walk;
            }""", [seam, side])
            check(f'pedestrian stays dry across seam {seam}, walkway {side:+d}', result)
    for z in (402.6, 417.4):
        result = page.evaluate("""z => {
            const g = __neon;
            g.places.putOutside(-447, z);
            g.player.onGround = true;
            const walk = g.debug.walkOut([[-433, z]]);
            return walk.out[0].ok && !walk.wetFrames || walk;
        }""", z)
        check(f'cross the marked Market junction at z {z}', result)


def landing_falls(page, check):
    simulate = """([station, side]) => {
        const g = __neon, d = g.debug, l = g.lantern.debug, sw = g.swim, dt = 1/30;
        const bridge = l.spans().find(b => b.id === 'lagoon');
        const leaf = typeof station === 'string';
        const s = leaf ? (station === 'east leaf' ? bridge.s0 + 2 : bridge.s1 - 2) : station;
        if (leaf && l.state().find(b => b.id === 'lagoon').state !== 'open')
            return {error:'Lagoon did not open', bridge:l.state()};
        sw.sleep(g.cam);
        const p = l.point(s), nx = -p.uz * side, nz = p.ux * side;
        const y = leaf ? g.L.surf.at(p.x, p.z, 20) : p.y;
        // Start at the first deep point past the deck/shore edge with the fall's outward velocity.
        // A walker cannot normally step through the parapet; test recovery from the airborne pose.
        let offset = 7.5;
        for (; offset <= 24; offset += .5)
            if (d.seaFn(p.x + nx*offset, p.z + nz*offset).depth > 1.2) break;
        const x = p.x + nx*offset, z = p.z + nz*offset;
        const depth = d.seaFn(x, z).depth;
        if (offset > 24 || (leaf && y < 2)) return {error:'invalid fall fixture', s, y, depth};
        g.places.putOutside(x, z, 0, y);
        g.player.onGround = false;
        g.player.vel.set(nx*2, 0, nz*2);
        g.player.vy = -2;
        sw.update(dt, {move:0, strafe:0}, g.cam);
        if (!sw.wet || sw.mode !== 'swim') return {error:'did not enter water', s, y, depth};
        // The deck cuts off the east quay from the south side of the east approach.
        const candidates = s === 985 && side === -1 ? l.ladders().filter(q => q.s === 945) :
            [...d.tidewellLadders(), ...l.ladders()];
        const distance = q => Math.hypot(q.x - x, q.z - z);
        const exit = candidates.filter(q => !q.rail || q.nx*nx + q.nz*nz > 0.5)
            .sort((a, b) => distance(a) - distance(b))[0];
        const pos = g.player.pos;
        let travelled = 0, maxShore = d.seaFn(x, z).d, current = false, maxStep = 0;
        const update = move => {
            const {x, z} = pos;
            sw.update(dt, {move, strafe:0}, g.cam);
            const delta = Math.hypot(pos.x-x, pos.z-z);
            travelled += delta;
            maxStep = Math.max(maxStep, delta);
            maxShore = Math.max(maxShore, d.seaFn(pos.x, pos.z).d);
            current ||= !!sw.S.current;
        };
        const aim = (tx, tz) => { g.cam.yaw = Math.atan2(tx-pos.x, tz-pos.z); };
        const approach = [exit.x + exit.nx*8, exit.z + exit.nz*8];
        let linedUp = false;
        for (let i = 0; i < 30*52 && sw.wet && !sw.S.ladder; i++) {
            linedUp ||= Math.hypot(pos.x-approach[0], pos.z-approach[1]) < 2;
            if (linedUp) aim(exit.x, exit.z);
            else aim(...approach);
            update(1);
        }
        const prompt = sw.touchButtons().some(([key]) => key === 'KeyE');
        const climbed = sw.interact() && sw.mode === 'climb';
        for (let i = 0; i < 240 && sw.mode === 'climb'; i++) sw.update(dt, {move:0, strafe:0}, g.cam);
        const dry = !sw.wet && g.player.onGround && l.onLand(pos.x, pos.z);
        return prompt && climbed && dry && !current && travelled < 150 && maxShore < 150 && maxStep < 1 ||
            {s, y, x, z, depth, exit, prompt, climbed, dry, current, travelled, maxShore, maxStep, end:sw.state()};
    }"""
    # Sample the wet deck tail at each shore on both sides of the causeway.
    for station in (985, 1282):
        for side in (-1, 1):
            check(f'fall beside landing at s {station}, walkway {side:+d}, reaches a dry exit before current',
                  page.evaluate(simulate, [station, side]))

    page.evaluate("""() => {
        __neon.lantern.debug.ask('lagoon', 25);
        __neon.lantern.debug.tick(10);
    }""")
    for leaf, side in (('east leaf', -1), ('west leaf', 1)):
        check(f'fall off raised Lagoon {leaf} reaches a dry exit before current',
              page.evaluate(simulate, [leaf, side]))
    page.evaluate('__neon.lantern.debug.tick(40)')


def old_saves(page, check):
    for kind in ('car', 'boat'):
        fixture = page.evaluate("""kind => {
            const g = __neon, l = g.lantern.debug;
            const p = kind === 'car' ? l.point(1120) : {x:-500, z:354, ux:0, uz:1};
            const {x,z} = p, pos = {x,z,y:0,yaw:Math.atan2(p.ux,p.uz)};
            const world = {cash:43210, health:72, day:4, tod:12, weather:'clear', pos};
            if (kind === 'car') world.vehicle = {...pos, kind:'car', type:'sedan', color:'#2277cc'};
            else world.boat = {...pos, id:'jetski', helm:true};
            // This predates the fill, not the current save schema.
            g.importing = true;
            localStorage.setItem('neon-coast-save-2', JSON.stringify({
                v:7, bankroll:1, story:4, jobs:37, boats:kind === 'boat' ? ['jetski'] : [], world
            }));
            return {...pos, dry:g.debug.seaFn(x,z).depth === 0};
        }""", kind)
        page.reload(timeout=180000)
        page.wait_for_function("""window.__neon?.debug && !document.querySelector('#go').disabled
                               && document.querySelector('#go').offsetParent""", timeout=180000)
        check(f'old {kind} slot offers Continue on newly dry fill',
              [fixture['dry'], page.locator('#go').inner_text().strip()], [True, 'CONTINUE'])
        result = page.evaluate("""([kind, old]) => {
            const g = __neon, d = g.debug;
            document.querySelector('#go').click();
            g.paused = true;
            const v = g.vehicle, w = g.saves.world;
            const status = {restored:g.saves.stats.restored, mode:g.mode, type:v?.type,
                x:v?.x, z:v?.z, yaw:v?.yaw, cash:g.money, jobs:g.stats.jobs};
            if (!v || g.money !== 43210 || g.stats.jobs !== 37 || g.save.story !== 4 ||
                Math.abs(v.yaw - old.yaw) > .001) return status;
            const {x,z} = v, distance = Math.hypot(x-old.x, z-old.z);
            if (kind === 'car') {
                g.vehicles.update(1/30, {throttle:0, steer:0, hand:false}, g.cam, g.player);
                g.sinking.update(1/30);
                return status.restored === 'vehicle' && v.type === 'sedan' && v.color === '#2277cc' &&
                    distance < .01 && d.seaFn(x,z).depth === 0 && !v.sink && !v.air &&
                    Math.hypot(v.x-x, v.z-z) < .01 || status;
            }
            const depth = d.seaFn(x,z).depth;
            const onDisk = JSON.parse(localStorage.getItem('neon-coast-save-2')).world;
            const aligned = [w.boat, w.pos, onDisk.boat, onDisk.pos, g.player.pos]
                .every(p => p?.x === x && p?.z === z);
            g.boats.debug.sim(1/30);
            return status.restored === 'boat' && v.type === 'jetski' && depth > v.spec.draft &&
                distance > 0 && distance < 15 && aligned && v.x === x && v.z === z ||
                {...status, depth, distance, draft:v.spec?.draft, aligned, after:[v.x,v.z]};
        }""", [kind, fixture])
        check(f'Continue restores the old {kind} safely and holds on the first idle tick', result)


def landing_crossings(page, check):
    simulate = """([type, dir]) => {
        const g = __neon, d = g.debug, l = g.lantern.debug, dt = 1/30;
        d.leave();
        // The bus round trip also exercises the Palisade approach and Lantern Key parapets.
        const full = type === 'bus';
        const [east, west] = full ? [4, l.len() - 4] : [945, 1305];
        const start = dir > 0 ? east : west, end = dir > 0 ? west : east;
        const p = l.point(start), yaw = Math.atan2(dir*p.ux, dir*p.uz);
        const v = d.car(d.asType(type, p.x, p.z, yaw));
        v.y = v.gy = g.L.surf.at(p.x, p.z, 99);
        d.drive(v);
        const ctl = {hand:false, throttle:0, steer:0};
        let best = 0, stalled = 0, hit;
        for (let i = 0; i < 30 * 210; i++) {
            hit = l.hit(v.x, v.z);
            if (!hit || !l.onLand(v.x, v.z) || v.sink || g.vehicle !== v) break;
            if ((hit.s - end)*dir >= -2) return true;
            const progress = (hit.s - start)*dir;
            if (progress > best + 0.1) { best = progress; stalled = 0; }
            else if (++stalled > 30 * 6) break;
            const q = l.point(Math.max(east, Math.min(west, hit.s + dir*10)));
            const a = Math.atan2(q.x-v.x, q.z-v.z) - v.yaw;
            const turn = Math.atan2(Math.sin(a), Math.cos(a));
            const speed = Math.hypot(v.vx, v.vz), target = Math.abs(turn) > 0.3 ? 7.5 : 13;
            ctl.steer = Math.max(-1, Math.min(1, 2.2*turn));
            ctl.throttle = speed < target ? .9 : speed > target + 2 ? -.4 : .1;
            g.vehicles.update(dt, ctl, g.cam, g.player);
            g.sinking.update(dt);
        }
        return {hit, x:v.x, z:v.z, sink:!!v.sink, stalled, speed:Math.hypot(v.vx,v.vz)};
    }"""
    for kind in ('sedan', 'bus'):
        for direction, name in ((1, 'Palisade to Sawgrass'), (-1, 'Sawgrass to Palisade')):
            check(f'{kind} across both Tidewell landings ({name})',
                  page.evaluate(simulate, [kind, direction]))


def tidewell(page, check):
    boot = page.evaluate("""() => {
        const g = __neon, ds = g.districts, e = ds.byName.tidewell, d = g.debug;
        const timing = d.bootTimes().filter(t => /tidewell/i.test(t.name));
        const n = g.R.at(-440, 410), turn = g.R.at(-360, 430 - 40 / 6);
        return {
            once: ds.entries.filter(a => a.region.id === 'T').length === 1 &&
                ds.areas.includes(e) && !e.steps && e.group.parent === g.scene &&
                timing.filter(t => t.name === 'registerTidewell').length === 1 &&
                g.worldBuild.order.filter(k => k === e.name).length <= 1,
            hooks: !!e.map.paint && !!e.lighting && e.region.zone(-474, 385) === 'T2' &&
                e.region.zone(-520, 354) === null && !!e.grid,
            levels: [d.ground(-401, 462), d.ground(-356, 396)],
            light: n.light && n.heads.length === 4 && n.ins.filter(e => e.h).length === 2 &&
                turn.exits.length === 3 && turn.exits.some(e => e.to === n),
            timing, memory: d.mem().regions.tidewell
        };
    }""")
    print(boot, flush=True)
    check('single registry boot and completed detail', boot['once'])
    check('map, lighting, atlas and grids', boot['hooks'])
    check('court and gallery reach shared surface queries', boot['levels'], [3.3, 18])
    check('four signal heads and a three-way return', boot['light'])
    check('district geometry fits class L', 0 < boot['memory']['geometryBytes'] <= 9000000)

    far = page.evaluate("""async () => {
        const g = __neon, d = g.debug, e = g.districts.byName.tidewell;
        const old = d.view().far;
        try {
            d.view(1);
            d.shot([-170, 16, 82, -356, 22, 387]);
            for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
            e.sil.geometry.computeBoundingBox();
            const list = g.renderer.renderLists.get(g.scene, 0);
            return !e.group.visible && e.sil.visible && e.fade.value === 1 &&
                e.sil.geometry.boundingBox.max.y >= 29.99 &&
                [...list.opaque, ...list.transparent].some(item => item.object === e.sil);
        } finally { d.shot(null); d.view(old); }
    }""")
    check('mainland camera submits the distant tank silhouette without detail', far)

    joins = page.evaluate("""() => {
        const g = __neon, l = g.lantern.debug;
        g.paused = true;
        return [1003, 1004, 1262, 1263].map(s => l.wet(s));
    }""")
    check('wet clamp ends at the two surveyed seams', joins, [True, False, False, True])

    landing_crossings(page, check)
    pedestrian_crossings(page, check)

    nav = page.evaluate("""() => {
        const g = __neon, t = g.gps.test;
        g.debug.leave();
        return [t('drive', -270, 433, -606, 380), t('drive', -400, 352, -389, 450),
            t('walk', -550, 392, -401, 458)];
    }""")
    for name, route in zip(['Main', 'Market bend to return', 'yard to court'], nav):
        check('GPS ' + name, route['ok'] and not route['tail'] and route['len'] < 450)

    swim = page.evaluate("""() => {
        const g = __neon, sw = g.swim, p = g.player.pos, bad = [];
        const step = move => sw.update(1/30, {move, strafe:0}, g.cam);
        const quays = g.debug.tidewellLadders();
        const lagoon = g.lantern.debug.state().find(b => b.id === 'lagoon');
        const landings = g.lantern.debug.ladders().filter(l =>
            lagoon.gates.some(s => Math.abs(Math.abs(l.s - s) - 5) < .1));
        for (const l of [...quays, ...landings]) {
            sw.sleep(g.cam);
            sw.drop(l.x + l.nx*7, l.z + l.nz*7);
            g.cam.yaw = Math.atan2(-l.nx, -l.nz);
            for (let i = 0; i < 240 && !sw.S.ladder; i++) step(1);
            const touch = sw.touchButtons().some(([k]) => k === 'KeyE');
            const climbed = sw.interact() && sw.mode === 'climb';
            for (let i = 0; i < 240 && sw.mode === 'climb'; i++) step(0);
            step(0);
            if (!touch || !climbed || sw.wet || !g.player.onGround || !g.lantern.debug.onLand(p.x, p.z)
                || (p.x-l.x)*l.nx + (p.z-l.z)*l.nz >= 0) bad.push([l, sw.state()]);
        }
        return {quays:[quays.length, bad.filter(([l]) => !l.rail)],
            lagoon:[landings.length, bad.filter(([l]) => l.rail)]};
    }""")
    check('swim, touch prompt and climb onto all seven quays', swim['quays'], [7, []])
    check('swim, touch prompt and climb onto all four Lagoon exits', swim['lagoon'], [4, []])

    landing_falls(page, check)

    lagoon = page.evaluate("""() => {
        const g = __neon, l = g.lantern.debug, sea = g.debug.seaFn;
        const closed = sea(-650,360).depth;
        l.ask('lagoon', 120);
        for (let i = 0; i < 900 && l.state()[1].state !== 'open'; i++) {
            g.traffic.update(1/30, i/30);
            l.tick(1/30);
        }
        const track = [[-748,360],[-700,390],[-666,397],[-650,360],[-634,323]];
        let depth = Infinity;
        for (let j = 1; j < track.length; j++) {
            const [x,z] = track[j-1], [u,v] = track[j];
            for (let i = 0; i <= 200; i++)
                depth = Math.min(depth, sea(x+(u-x)*i/200, z+(v-z)*i/200).depth);
        }
        const routes = ['boat', 'air'].map(mode => g.gps.test(mode,-666,397,-520,354));
        const crossings = [];
        for (const id of ['runabout','airboat']) {
            g.boats.gift(id);
            g.boats.debug.helm(id);
            for (const dir of [1,-1]) {
                g.boats.debug.put(-650-12*dir,360+27*dir,Math.atan2(12*dir,-27*dir));
                for (let i=0; i<300 && g.vehicle && (360-g.vehicle.z)*dir < 16; i++)
                    g.boats.update(1/30, {throttle:.65,steer:0,up:false,move:0,strafe:0});
                crossings.push(!!g.vehicle && (360-g.vehicle.z)*dir >= 16);
            }
            g.boats.drop();
            g.boats.debug.homeAll();
        }
        return {closed, depth, routes, crossings, inlet:sea(-520,362).depth, fill:sea(-540,354).depth};
    }""")
    print(lagoon, flush=True)
    check('closed lift excludes boats', lagoon['closed'], 0)
    check('open Lagoon minimum at 804 track samples', lagoon['depth'] >= 1.7)
    check('wet slip and dry wall', lagoon['inlet'] > 1 and lagoon['fill'] == 0)
    check('both water grids route through the lift to the inlet',
          all(r['ok'] and not r['tail'] and r['len'] < 260 for r in lagoon['routes']))
    check('runabout and airboat cross both ways', lagoon['crossings'], [True] * 4)


    berth = page.evaluate("""() => {
        const g = __neon, boats = g.boats, dt = 1/30;
        const target = [-509,354], start = [-666,397];
        const nav = g.gps.test('boat', ...start, ...target);
        if (!nav.ok || nav.tail || nav.wet !== 1) return {nav};
        boats.debug.helm('runabout');
        // Leave room for the runabout's swept hull at the two inlet corners.
        const points = [[-642,354], [-542,329], [-523,330], [-520,348], target];
        boats.debug.put(...start, Math.atan2(points[0][0]-start[0],points[0][1]-start[1]));
        const v = g.vehicle;
        const ctl = {throttle:0,steer:0,move:0,strafe:0,up:false};
        for (const [x,z] of points) {
            const final = x === target[0] && z === target[1];
            let ticks = 0;
            while (Math.hypot(x-v.x,z-v.z) > (final ? 1.8 : 4)) {
                if (g.vehicle !== v || ++ticks > 30*45) return {nav, stuck:[x,z], at:[v.x,v.z]};
                const a = Math.atan2(x-v.x,z-v.z) - v.yaw;
                ctl.steer = Math.max(-1,Math.min(1,2*Math.atan2(Math.sin(a),Math.cos(a))));
                ctl.throttle = Math.hypot(v.vx,v.vz) < (final ? 2 : 4) ? .55 : 0;
                boats.update(dt,ctl);
            }
        }
        ctl.steer = ctl.throttle = 0;
        for (let i = 0; i < 120; i++) boats.update(dt,ctl);
        return g.tidewell.repairNear() || {nav, at:[v.x,v.z], speed:Math.hypot(v.vx,v.vz)};
    }""")
    check('route to the repair berth and tie up after crossing Lagoon', berth)

    old_saves(page, check)


# Ambient traffic loops and draft margins
REPLAY = """async ({frame, type, hz, yieldToPlayer}) => {
    const {TIDEWELL, tidewellSD} = await import(frame);
    const g = __neon, b = g.boats.ai.find(boat => boat.type === type);
    const dt = 1 / hz, laps = 5, draftMargin = 0.2;
    const ctl = {throttle: 0, steer: 0, up: false};

    g.paused = true;
    g.debug.leave();
    g.swim.sleep(g.cam);
    g.debug.time(12); // The scheduled ketch is covered by its own test.
    g.camera.position.set(0, 0, 5000); // Keep visual wake effects out of the replay.
    for (const boat of g.boats.boats) boat.off = true;
    g.lantern.debug.tick(40);
    const {warning = 0, horns = 0} = g.lantern.stats;

    const route = b.route;
    Object.assign(b, b.home, {wp: 1, vx: 0, vz: 0, yawRate: 0, speed: 0, off: false});
    const playerBoat = {boat: true, spec: g.boats.rentals[0].spec, speed: 0, vx: 0, vz: 0};
    const radius = Math.hypot(b.spec.L, b.spec.B) / 2;
    const lengthSteps = 2 * Math.ceil(b.spec.L / 4);
    const beamSteps = 2 * Math.ceil(b.spec.B / 4);
    const legs = route.map(() => 0);
    const perimeter = route.reduce((sum, [x, z], i) => {
        const [nx, nz] = route[(i + 1) % route.length];
        return sum + Math.hypot(nx - x, nz - z);
    }, 0);
    const limit = Math.ceil(hz * laps * (3 * perimeter / b.spec.speed + 120));

    // TODO(TW8): Recheck the sweep against the built solids and activated Tidewell bed.
    let depth = Infinity;
    const sampleDepth = () => {
        const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
        // Sample the oriented hull footprint (including the keel) at <= 2 m spacing.
        for (let l = 0; l <= lengthSteps; l++) for (let w = 0; w <= beamSteps; w++) {
            const u = b.spec.L * (l / lengthSteps - 0.5);
            const v = b.spec.B * (w / beamSteps - 0.5);
            depth = Math.min(depth, g.debug.seaFn(b.x + fx * u + fz * v, b.z + fz * u - fx * v).depth);
        }
    };
    let shore = tidewellSD(b.x, b.z), clearance = shore - radius;
    let remaining = 0, slowed = 0;
    sampleDepth();
    for (let step = 0; step < limit && legs[0] < laps; step++) {
        const {x, z, yaw, wp} = b;
        if (remaining) {
            // Keep a helm target ahead without adding a second hull or bridge caller.
            playerBoat.x = x + Math.sin(yaw) * b.spec.L * 1.5;
            playerBoat.z = z + Math.cos(yaw) * b.spec.L * 1.5;
        }
        g.vehicle = remaining ? playerBoat : null;
        g.boats.update(dt, ctl);
        g.lantern.update(dt);
        if (remaining && --remaining === 0 && b.speed <= b.spec.speed * 0.4) slowed++;
        if (b.wp !== wp) {
            legs[wp]++;
            if (yieldToPlayer && b.wp === 0) remaining = 6 * hz;
        }

        // A circumscribed disk covers turns. Every point of the centre segment
        // lies within half a step of an endpoint, bounding the continuous sweep.
        const nextShore = tidewellSD(b.x, b.z);
        const stepReach = Math.hypot(b.x - x, b.z - z) / 2;
        clearance = Math.min(clearance, Math.min(shore, nextShore) - radius - stepReach);
        shore = nextShore;
        sampleDepth();
    }
    g.vehicle = null;
    return {
        routeMatches: type !== 'sailB' || JSON.stringify(route) === JSON.stringify(TIDEWELL.water.sailB),
        legs, slowed, clearance, depth, requiredDepth: b.spec.draft + draftMargin,
        warnings: (g.lantern.stats.warning || 0) - warning,
        horns: (g.lantern.stats.horns || 0) - horns,
    };
}"""


def tidewellboats(page, check):
    # Load the pure frame into the browser alongside the already bundled game.
    frame = Path(ROOT, 'src/world/tidewell.js').read_bytes()
    frame_url = 'data:text/javascript;base64,' + b64encode(frame).decode('ascii')
    types = page.evaluate('__neon.boats.ai.map(b => b.type)')
    check('four traffic loops', sorted(types), ['ferry', 'fisher', 'sailA', 'sailB'])
    for boat_type in types:
        for hz in (20, 30, 60):
            for yield_to_player in (False, True):
                row = page.evaluate(REPLAY, dict(
                    frame=frame_url, type=boat_type, hz=hz, yieldToPlayer=yield_to_player,
                ))
                scenario = 'player ahead on closing leg' if yield_to_player else 'clear run'
                label = f'{boat_type} at {hz} Hz ({scenario})'
                complete = bool(row['legs']) and all(legs == 5 for legs in row['legs'])
                passed = (
                    row['routeMatches'] and complete
                    and row['slowed'] == (5 if yield_to_player else 0)
                    and row['clearance'] >= 10 and row['depth'] >= row['requiredDepth']
                    and row['warnings'] == row['horns'] == 0
                )
                print(f"{label}: {row['clearance']:.2f} m hull clearance, "
                      f"{row['depth']:.2f} m depth (need {row['requiredDepth']:.2f} m)", flush=True)
                check(label, True if passed else row)


if __name__ == '__main__':
    run_cases(
        ('landings', lambda _: run(tidewell)),
        ('boat-loops', lambda _: run(tidewellboats)),
    )
