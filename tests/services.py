"""Exercise scheduled stops and interruptions against the live fleet and lane graph."""
from smoke import run


FIXTURE = """() => {
    const g = __neon, { traffic, vehicles, grid, env } = g;
    const services = traffic.services;
    const results = [];
    function check(label, pass, info) { results.push([label, !!pass, info]); }
    const road = vehicles.cars.find(c => c.traffic && c.kind === 'car');
    const patrol = traffic.police[0];
    const focus = { x: 0, z: 0 };
    const dt = 1 / 30;
    let t = 0, active, obstacle, wave;
    g.focus = () => focus;
    for (const name of ['town', 'key']) {
        const district = g.districts.byName[name];
        if (!district.group.parent) g.scene.add(district.group);
        district.on = true;
        district.group.visible = true;
    }
    for (const c of vehicles.cars) {
        c.off = false;
        c.ai = null;
        c.driven = true;
        c.traffic = false;
    }
    const row = id => services.snapshot().find(p => p.id === id);
    function advance(seconds, until = () => false) {
        for (let i = 0; i < Math.ceil(seconds / dt); i++) {
            grid.clear();
            if (active) grid.add(active);
            if (obstacle) grid.add(obstacle);
            traffic.update(dt, t += dt);
            if (until()) return true;
        }
        return false;
    }
    const bodega = g.L.backRow.find(b => b.type === 'bodega');
    const prism = g.L.places.club.b;
    const fixture = [
        ['delivery', 'delivery', 8, 'sunburst', bodega.cx, -68, -1, 6],
        ['bus', 'bus', 6 + 50/60, 'sunburst', g.L.busStops.find(([x, z]) => z === -77.9 && Math.abs(x + 75) <= 8)[0], -68, -1, 5],
        ['taxi', 'taxi', 21, 'prism', prism.cx, 53, 1, 4],
        ['patrol', 'sedan', 12, 'starboard', -830, 53, 1, 3],
    ];

    function start(spec) {
        if (active) {
            traffic.release(active);
            active.driven = true;
            active.traffic = false;
        }
        if (wave) { Object.assign(wave.ped, wave.original); wave = null; }
        active = null;
        obstacle = null;
        env.tod = 3;
        env.day++;
        g.wanted = 0;
        advance(2);
        const [id, type, hour, site, x, z, dir] = spec;
        const c = active = id === 'patrol' ? patrol : road;
        c.traffic = id !== 'patrol';
        g.debug.repair(c);
        vehicles.setType(c, type);
        Object.assign(focus, { x, z });
        traffic.railNear(c, x - dir * 14, z + dir * 2.3, dir * Math.PI / 2);
        env.tod = hour;
        advance(2, () => row(id).car === c.idx);
        const bay = row(id).bays.find(b => b.site === site);
        if (!bay) return null;
        laneAt(g.R.edges[bay.edge], bay.start - 9);
        if (id === 'taxi') {
            const ped = g.peds.peds.find(p => !p.routine);
            const original = { x: ped.x, z: ped.z, off: ped.off, routine: ped.routine };
            const member = { group: { plan: { kind: 'night' } }, gesture: 'wave', hold: 2 };
            Object.assign(ped, { x: bay.x, z: bay.z + 6, off: false, routine: member });
            wave = { ped, original, member };
        }
        return bay;
    }
    function laneAt(edge, s) {
        // Move the fixture along the real lane graph without running an
        // unrelated recycle or overwriting the service's ownership record.
        Object.assign(active.ai, { edge, inConn: false, next: null, s, speed: 0, bay: null,
            pts: [[edge.x0, edge.z0], [edge.x1, edge.z1]], len: edge.len, cum: [0, edge.len] });
        Object.assign(active, { x: edge.x0 + s * edge.dx, z: edge.z0 + s * edge.dz,
            yaw: Math.atan2(edge.dx, edge.dz), vx: 0, vz: 0 });
    }
    function hold(id, bay) {
        return !!bay && advance(20, () => row(id).held && active.ai.bay?.remaining < 6 &&
            active.ai.speed < 0.05 && Math.hypot(active.x - bay.x, active.z - bay.z) < 0.05);
    }

    for (const spec of fixture) {
        const [id, , , site, , , , dwell] = spec;
        let bay = start(spec);
        check(id + ' dispatches to a checked bay', !!bay && row(id).car === active.idx && row(id).site === site, row(id));
        const prev = row(id).completed;
        const stopped = hold(id, bay);
        const startTime = t;
        const completed = stopped && advance(dwell + 1, () => row(id).completed > prev);
        check(id + ' stops and clears after its timed dwell', completed && t - startTime >= dwell - 0.15 &&
            !row(id).held, row(id));
        if (id === 'taxi') check('taxi accepts one waiting wave', row(id).pickups === 1 && wave?.member.hold === 0, row(id));

        bay = start(spec);
        if (bay) obstacle = { x: bay.x, z: bay.z, y: 0, yaw: active.yaw, len: 4.7, spec: { w: 2.15 } };
        const skipped = row(id).skipped;
        check(id + ' skips the blocked bay', !!bay && advance(15, () => row(id).skipped > skipped) &&
            !row(id).held && row(id).rider === null, row(id));

        bay = start(spec);
        const chased = hold(id, bay);
        const rear = row(id).interruptions.chase || 0;
        g.wanted = 2;
        advance(dt);
        check(id + ' releases a held stop on chase', chased && row(id).car === null &&
            !row(id).held && row(id).rider === null && row(id).interruptions.chase === rear + 1, row(id));
        if (id === 'taxi') check('chase returns the rider timer', wave?.member.hold === 2, row(id));

        bay = start(spec);
        const taken = hold(id, bay);
        const jack = taken && g.rules.startJack(active);
        advance(dt);
        const cleared = !row(id).held && row(id).car === null && row(id).rider === null;
        if (wave) { Object.assign(wave.ped, wave.original); wave = null; }
        if (jack) g.rules.update(1.4);
        check(id + ' releases immediately on player takeover', jack && cleared && !active.ai &&
            active.driven && g.vehicle === active, row(id));
        g.vehicle = null;
        g.busy = null;
        g.mode = 'foot';

        bay = start(spec);
        const bridge = g.lantern.debug.state().find(b => b.id === 'driftwood');
        if (!bay || !bridge) {
            check(id + ' waits for the lift bridge and then continues', false, row(id));
            continue;
        }
        const approach = g.lantern.debug.point(bridge.stops[0] - 16);
        const heading = Math.atan2(approach.ux, approach.uz);
        const probe = { kind: 'car' };
        // railNear needs only the geometry and gives us the actual lane s.
        traffic.railNear(probe, approach.x, approach.z, heading);
        laneAt(probe.ai.edge, probe.ai.s);
        g.lantern.debug.ask(bridge.id, 14);
        const lift = g.lantern.debug.tick(6).find(b => b.id === bridge.id);
        const count = row(id).interruptions.bridge || 0;
        const waited = advance(10, () => row(id).interruptions.bridge > count && active.ai.speed < 0.05);
        const x = active.x, z = active.z;
        advance(2);
        const stays = Math.hypot(active.x - x, active.z - z) < 0.1 && !row(id).held && row(id).rider === null;
        g.lantern.debug.tick(45);
        check(id + ' waits for the lift bridge and then continues', lift.state !== 'closed' && waited && stays &&
            advance(12, () => Math.hypot(active.x - x, active.z - z) > 8), [lift, row(id)]);
    }
    return results;
}"""


def services(page, check):
    for label, ok, info in page.evaluate(FIXTURE):
        check(label if ok else f'{label} ({info})', ok)


if __name__ == '__main__':
    run(services)
