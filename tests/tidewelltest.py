"""TW8 live game. Exercise the registered district, its two landings and the Lagoon."""
from smoke import run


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

    for direction in (1, -1):
        drive = page.evaluate("""dir => {
            const g = __neon, d = g.debug, l = g.lantern.debug;
            d.leave();
            const start = dir > 0 ? 945 : 1305, p = l.point(start);
            const v = g.vehicles.cars[d.asType('sedan', p.x, p.z, Math.atan2(dir*p.ux, dir*p.uz))];
            d.drive(v);
            const ctl = {hand:false, up:false, down:false, move:0, strafe:0, sprint:false, jump:false};
            for (let i = 0; i < 1500; i++) {
                const h = l.hit(v.x, v.z);
                if (!h || !l.onLand(v.x, v.z) || v.sink || g.vehicle !== v) break;
                if ((h.s - start)*dir >= 355) return true;
                const q = l.point(h.s + dir*12);
                const a = Math.atan2(q.x-v.x, q.z-v.z) - v.yaw;
                ctl.steer = Math.max(-1, Math.min(1, 2.2*Math.atan2(Math.sin(a), Math.cos(a))));
                ctl.throttle = Math.hypot(v.vx, v.vz) < 13 ? .9 : .1;
                g.vehicles.update(1/30, ctl, g.cam, g.player);
                g.sinking.update(1/30);
            }
            return [v.x, v.z, !!v.sink];
        }""", direction)
        check('sedan across both landings ' + ('westbound' if direction == 1 else 'eastbound'), drive)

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
        const exits = g.debug.tidewellLadders();
        for (const l of exits) {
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
        return [exits.length, bad];
    }""")
    check('swim, touch prompt and climb onto all seven quays', swim, [7, []])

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


if __name__ == '__main__':
    run(tidewell)
