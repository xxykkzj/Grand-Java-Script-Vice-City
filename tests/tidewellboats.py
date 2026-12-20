"""Replay the bay's four traffic loops against the dormant Tidewell shoreline."""

from base64 import b64encode
from pathlib import Path

from common import ROOT
from smoke import run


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
    run(tidewellboats)
