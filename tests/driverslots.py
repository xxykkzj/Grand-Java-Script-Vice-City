"""Exercise the actual crowd update with a controlled fleet, including sparse, reordered IDs."""
from common import boot, sync_playwright

# Exercise the camera and player transitions on a real closed car before the controlled fleet.
LIVE = """async () => {
    const g = __neon, d = g.debug, arms = g.scene.getObjectByName('driver-arms');
    const car = d.car(d.asType('sedan', -10, 75, 0));
    const idx = car.idx;
    async function check(label, show) {
        // The camera updates firstPerson after the crowds step, so let that state propagate.
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        let near = 0;
        for (let i = 0; i < arms.count; i++) {
            const a = arms.instanceMatrix.array, j = i * 16;
            if (Math.hypot(a[j+12] - car.x, a[j+14] - car.z) < 1.5) near++;
        }
        if (car.idx !== idx || near !== (show ? 4 : 0)) throw Error(label + ': ' + near);
    }
    d.drive(car);
    await check('driving', true);
    g.cam.cycleView(); g.cam.cycleView();
    await check('cockpit', false);
    g.cam.cycleView();
    await check('third person', true);
    d.leave();
    await check('parked', false);
}"""

CHECK = """() => {
    const g = __neon, arms = g.scene.getObjectByName('driver-arms');
    const capacity = arms.instanceMatrix.count / 4;
    const triangles = (arms.geometry.index || arms.geometry.attributes.position).count / 3;
    const colors = arms.instanceColor, matrix = arms.instanceMatrix.array;
    const fleet = Array.from({length:capacity}, (_, idx) => ({
        idx, kind:'car', type:'sedan', ai:true, hasDriver:true,
        x:idx * 5, y:0, z:0, yaw:0, tx:0, tz:0
    }));
    let frame = 0;
    function check(label, cars, ids) {
        const before = cars.map(c => c.idx);
        g.peds.update(.001, 1, ++frame, cars);
        if (cars.some((c, i) => c.idx !== before[i])) throw Error('renumbered car');
        if (arms.count !== 4 * ids.length) throw Error(label + ': ' + arms.count + ' arms');
        ids.forEach((id, slot) => {
            for (let k = 0; k < 4; k++) {
                const i = slot * 4 + k;
                if (!(Math.abs(matrix[16*i + 12] - id*5) < 2))
                    throw Error(label + ': misplaced segment ' + i);
                for (let j = 0; j < 3; j++) {
                    if (colors.array[3*i+j] !== palette[12*id + 3*(k%2) + j])
                        throw Error(label + ': incorrect sleeve or skin');
                }
            }
        });
    }
    // The dense order gives the original per-car palette before any driver moves.
    g.peds.update(.001, 1, ++frame, fleet);
    const palette = colors.array.slice(), version = colors.version;
    if (!palette.some(v => v > 0)) throw Error('missing colours');
    check('full', fleet, fleet.map(c => c.idx));
    if (colors.version !== version) throw Error('redundant colour upload');
    const last = capacity - 1, a = fleet[2], b = fleet[last], c = fleet[7];
    c.kind = 'bike';
    check('reorder', [b,a,c], [last,2,7]);
    if (colors.version === version) throw Error('missing colour upload');
    b.off = true;
    a.ai = false;
    a.jacking = true;
    check('transition', [b,a,c], [2,7]);
    a.jacking = false;
    a.hasDriver = false;
    a.driven = true;
    check('enter', [b,a,c], [2,7]);
    g.vehicles.firstPerson = true;
    check('first person', [b,a,c], [7]);
    g.vehicles.firstPerson = false;
    a.type = 'coupe';
    check('convertible', [b,a,c], [7]);
    a.type = 'taxi';
    check('change model', [b,a,c], [2,7]);
    g.debug.time(4);
    a.driven = false;
    c.hasDriver = false;
    check('leave at night', [b,a,c], []);
    b.off = false;
    check('reuse after empty', [b,a,c], [last]);
    return {capacity, segments:arms.count, triangles:arms.count*triangles,
            avoided:(capacity*4-arms.count)*triangles};
}"""

if __name__ == '__main__':
    with sync_playwright() as p:
        browser, page, errors = boot(p, 480, 270)
        try:
            page.evaluate(LIVE)
            print(page.evaluate(CHECK))
            page.evaluate('() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
            assert not errors, errors
            print('PASS driver count, placement, IDs, colours, visibility and page errors')
        finally:
            browser.close()
