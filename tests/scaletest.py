"""Measure the I-005 low spots on the geometry loaded by the game."""
from smoke import run


MEASURE = r"""() => {
    const {L, scene} = __neon;
    const near = (a, b) => Math.abs(a - b) < .001;

    // Each triangle of a rectangular face spans its full width and height. Index by
    // normal and transverse centre so the probes can find faces in the merged meshes.
    const key = (axis, side, centre) => `${axis}/${side}/${Math.floor(centre)}`;
    const faces = new Map();
    scene.traverse(mesh => {
        const tag = mesh.userData.waterfront;
        if (!tag || !['old', 'key'].includes(tag.district) || tag.batch !== 'solid') return;
        const {index, attributes} = mesh.geometry;
        const positions = attributes.position.array, normals = attributes.normal.array;
        const offset = i => (index ? index.array[i] : i) * 3;
        const count = index?.count ?? attributes.position.count;
        for (let i = 0; i < count; i += 3) {
            const a = offset(i), b = offset(i + 1), c = offset(i + 2);
            for (let axis = 0; axis < 3; axis++) {
                const side = Math.sign(normals[a + axis]);
                if (Math.abs(normals[a + axis]) < .999 || !near(normals[b + axis], side)
                    || !near(normals[c + axis], side)) continue;
                const plane = positions[a + axis];
                if (!near(plane, positions[b + axis]) || !near(plane, positions[c + axis])) continue;
                const across = axis === 2 ? 0 : 2, other = axis === 1 ? 0 : 1;
                const bounds = j => [Math.min(positions[a+j], positions[b+j], positions[c+j]),
                                     Math.max(positions[a+j], positions[b+j], positions[c+j])];
                const [lo, hi] = bounds(across), [bottom, top] = bounds(other);
                const centre = (lo + hi) / 2;
                const id = key(axis, side, centre);
                if (!faces.has(id)) faces.set(id, []);
                faces.get(id).push({plane, centre, width: hi - lo, bottom, top});
            }
        }
    });

    function findFace(axis, side, centre, width, match) {
        const bins = new Set([key(axis, side, centre - .001), key(axis, side, centre + .001)]);
        return [...bins].flatMap(bin => faces.get(bin) || []).find(face =>
            near(face.centre, centre) && near(face.width, width) && match(face));
    }

    const round = y => Number(y.toFixed(3));
    function door(axis, side, centre, plane, width, threshold, surround) {
        if (!Number.isFinite(threshold)) return [null, null];
        const leaf = findFace(axis, side, centre, width, f => near(f.plane, plane) && near(f.bottom, threshold));
        const frame = findFace(axis, side, centre, surround, f => {
            const inset = (plane - f.plane) * side;
            return inset > 0 && inset < .07 && near(f.bottom, threshold);
        });
        return [leaf ? round(leaf.top - threshold) : null, frame ? round(frame.top - threshold) : null];
    }

    function horizontal(side, x, z, w, d, match = () => true) {
        return findFace(1, side, z, d, f => near(f.bottom, x - w / 2)
            && near(f.top, x + w / 2) && match(f.plane))?.plane;
    }

    const oldHuts = L.buildings.filter(b => !L.backRow.includes(b)).map(({door: d, roofY}) =>
        door(2, 1, d.x, d.z + 1.16, 1, roofY, 1.2));
    const keyHuts = L.key.buildings.filter(b => !b.spire).map(({door: d, roofY}) => {
        const dx = d.out.x - d.x, dz = d.out.z - d.z;
        const axis = Math.abs(dx) > Math.abs(dz) ? 0 : 2;
        const side = Math.sign(axis === 0 ? dx : dz) || 1;
        return axis === 0 ? door(0, side, d.z, d.x + side * 1.16, 1, roofY, 1.2)
            : door(2, side, d.x, d.z + side * 1.16, 1, roofY, 1.2);
    });

    const motelLots = L.backRow.filter(b => b.type === 'motel').sort((a, b) => a.cx - b.cx);
    const motel = motelLots.map(({cx, cz, w, d}) => {
        const wing = Math.min(7.2, Math.max(5.2, w * .27));
        const rear = Math.min(8.8, Math.max(5.6, d * .25));
        const start = -d / 2 + rear, span = d - rear - 3.6;
        const rooms = Math.max(2, Math.floor(span / 4.4));
        const court = horizontal(1, cx, cz, w - .2, d - .2);
        const panels = [[], []], pitches = [];
        for (const side of [-1, 1]) {
            const wallX = cx + side * (w / 2 - .1 - wing);
            const gallery = horizontal(1, wallX - side * .675, cz + start + span / 2, 1.35, span + .2);
            pitches.push(round(gallery - court));
            for (const [floor, threshold] of [court, gallery].entries()) {
                for (let i = 0; i < rooms; i++) {
                    const z = cz + start + span * (i + .5) / rooms - .65;
                    panels[floor].push(door(0, -side, z, wallX - side * .1, .95, threshold, 1.13));
                }
            }
        }
        return {panels, pitches};
    });

    const shed = L.backRow.filter(b => b.type === 'garden').map(({cx, cz, w, d}) => {
        const x = cx + w / 2 - 2.6, z = cz - d / 2 + 2.6;
        const ground = horizontal(1, cx, cz, w - .2, d - .2);
        return {door: door(2, 1, x, z + 1.49, 1, ground, 1.2),
                eave: round(horizontal(-1, x, z, 3.65, 3.25) - ground)};
    });

    const canopies = L.key.buildings.filter(b => b.style === 'deco').map(b => {
        const nx = Math.round(Math.sin(b.door.out.yaw)), nz = Math.round(Math.cos(b.door.out.yaw));
        const x = b.cx + nx * (b.w / 2 + 1.8), z = b.cz + nz * (b.d / 2 + 1.8);
        const underside = horizontal(-1, x, z, nx ? 3.4 : 8, nx ? 8 : 3.4);
        return round(underside - L.surf.at(x, z));
    });

    const {houses, fences, trees} = L.key;
    const solids = L.solids.filter(s => s.house);
    const overlaps = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
    const bungalow = houses.find(h => h.id === 'house5' && h.x > -1000);
    const solid = solids.find(s => bungalow && bungalow.x > s.x0 && bungalow.x < s.x1
        && bungalow.z > s.z0 && bungalow.z < s.z1);
    return {oldHuts, keyHuts, motel, shed, canopies, houseCount: houses.length, solidCount: solids.length,
        pairs: solids.flatMap((a, i) => solids.slice(i + 1).filter(b => overlaps(a, b))).length,
        newLotClear: !!solid && !L.solids.some(b => solid !== b && overlaps(solid, b)),
        relocation: bungalow && [bungalow.x, bungalow.z, bungalow.yaw === Math.PI],
        movedDressing: fences.some(f => f.x === -950 && near(f.z, -32.6) && f.gate && f.yaw === Math.PI)
            && trees.some(t => near(t.x, -956.5) && near(t.z, -33.5))
            && !fences.some(f => f.x === -980 && near(f.z, 32.6))
            && !trees.some(t => near(t.x, -973.5) && near(t.z, 33.5))};
}"""


def scale(page, check):
    result = page.evaluate(MEASURE)
    expected = [2.2, 2.4]
    for group, count in [('oldHuts', 36), ('keyHuts', 19)]:
        check(f'{group}: {count} leaves and surrounds (m)', result[group], [expected] * count)
    check('motel lots', len(result['motel']), 2)
    for i, (motel, count) in enumerate(zip(result['motel'], [14, 10]), start=1):
        check(f'motel {i} floor pitch (m)', motel['pitches'], [3.35, 3.35])
        for floor, panels in enumerate(motel['panels'], start=1):
            check(f'motel {i} floor {floor}: {count} leaves and surrounds (m)', panels, [expected] * count)
    check('shed leaf, surround and eave (m)', result['shed'], [{'door': expected, 'eave': 3}])
    check('three deco canopy undersides (m)', result['canopies'], [3.075] * 3)
    check('16 houses and 16 house solids', [result['houseCount'], result['solidCount']], [16, 16])
    check('no house solid overlaps and new lot clear', [result['pairs'], result['newLotClear']], [0, True])
    check('relocated house faces Stadium Way', result['relocation'], [-950, -22, True])
    check('fence, gate and tree follow the bungalow', result['movedDressing'])
    for probe in ('footprints().bad', 'propsOnRoad()', 'doorCheck()', 'beachCheck()', 'parkedCheck().bad'):
        check(probe, page.evaluate('__neon.debug.' + probe), [])


if __name__ == '__main__':
    run(scale)
