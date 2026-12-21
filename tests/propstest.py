"""Protect street fixture placement and lighting, and built-world dimension standards."""
from collections import Counter

from common import run_cases
from smoke import run


# Street fixtures and night lighting
ALL_IDS = {
    'parkingMeter',
    'outdoorArcade',
    'streetFoodCart',
    'utilityPole',
    'skateboardRail',
    'coastalMailbox',
    'hydrantVariant',
    'pedestalPayphone',
    'vhsDropBox',
    'utilityCabinet',
    'iceMerchandiser',
    'crosswalkPost',
}
GLOW_IDS = {
    'outdoorArcade',
    'streetFoodCart',
    'pedestalPayphone',
    'vhsDropBox',
    'utilityCabinet',
    'iceMerchandiser',
    'crosswalkPost',
}


def propstest(page, check):
    js = page.evaluate
    props = js('() => __neon.L.streetProps || []')
    old_counts = Counter(p['id'] for p in props if p['district'] == 'oldTown')
    key_counts = Counter(p['id'] for p in props if p['district'] == 'key')
    check('old town props placed', sum(old_counts.values()) >= 36)
    check('solano key props placed', sum(key_counts.values()) >= 36)
    check('all 12 prop types in old town', set(old_counts) == ALL_IDS)
    check('all 12 prop types on solano key', set(key_counts) == ALL_IDS)

    old = [p for p in props if p['district'] == 'oldTown']
    east = [p for p in old if 190 <= p['x'] <= 300]
    check('east third has at least 9 props', len(east) >= 9)
    check('east third covers both back avenues, boulevard and promenade',
          all(any(lo <= p['z'] <= hi for p in east)
              for lo, hi in [(-80, -59), (-14, 7), (37, 44), (62, 69)]))
    frontage = sorted(p['x'] for p in old if -136 <= p['x'] <= 117 and -79 <= p['z'] <= -74)
    check('Back Avenue 2 north frontage has at least 6 props', len(frontage) >= 6)
    frontage_edges = [-136] + frontage + [117]
    check('Back Avenue 2 no frontage gap exceeds 65 m',
          max(b - a for a, b in zip(frontage_edges, frontage_edges[1:])) <= 65)

    # Compare actual model bounds against solids and other furniture, excluding only the prop's own collider.
    # This catches deep ice-chest backs, wide feet, plinths and fences missed by centre-only probes.
    shape_check = js("""() => {
        const L = __neon.L, props = L.streetProps || [], bad = [];
        const overlap = (a, b, gap = 0) => a.x1 + gap > b.x0 + 0.001 && a.x0 - gap < b.x1 - 0.001
            && a.z1 + gap > b.z0 + 0.001 && a.z0 - gap < b.z1 - 0.001;
        const circle = (b, x, z, r) => Math.hypot(x - Math.max(b.x0, Math.min(x, b.x1)),
            z - Math.max(b.z0, Math.min(z, b.z1))) < r - 0.001;
        for (const p of props) {
            const b = p.bounds;
            if (!b || !Object.values(b).every(Number.isFinite)) { bad.push([p.id, 'bounds']); continue; }
            for (const s of L.solids) {
                const gap = 0.25 + (s.b && !s.b.type ? (s.b.row === undefined ? 0.3 : 0.25) : 0);
                if (overlap(b, s, gap)) bad.push([p.id, p.x, p.z, 'wall', s.b?.name]);
            }
            for (const c of L.props.cols) {
                const cx = c.c ? c.x : (c.x0 + c.x1) / 2, cz = c.c ? c.z : (c.z0 + c.z1) / 2;
                if (c.tag === 'streetProp:' + p.id && Math.hypot(cx - p.x, cz - p.z) < 0.02) continue;
                if (c.off || (c.y0 || 0) >= p.height || c.h <= 0.1) continue;
                if (c.c ? circle(b, cx, cz, c.r) : overlap(b, c)) bad.push([p.id, p.x, p.z, 'collider', c.tag]);
            }
            for (const q of L.loose || []) if (circle(b, q.hx, q.hz, q.r || 0.4)) bad.push([p.id, 'loose', q.kind]);
        }
        for (let i = 0; i < props.length; i++) for (let j = i + 1; j < props.length; j++) {
            if (props[i].bounds && props[j].bounds && overlap(props[i].bounds, props[j].bounds)) bad.push([props[i].id, props[j].id, 'prop pair']);
        }
        return bad;
    }""")
    check('all prop shapes clear walls, plinths, fences and furniture', shape_check, [])

    lots = js("""() => {
        const L = __neon.L, props = L.streetProps || [];
        return L.backRow.filter(b => b.open).map(b => ({type: b.type,
            lamp: L.lamps.some(l => l.x > b.x0 && l.x < b.x1 && Math.abs(l.z - b.z1) <= 3
                && l.col?.tag === 'lamp' && l.col.i === L.lamps.indexOf(l) && l.gi >= 0),
            glowing: props.some(p => p.glow && p.x > b.x0 && p.x < b.x1 && p.z > b.z1 - 8 && p.z < b.z1 + 4),
            pool: L.lamps.filter(l => l.polishLot && l.x > b.x0 && l.x < b.x1).map(l =>
                L.lampMap.sample(l.x + Math.sin(l.yaw) * 1.45, l.z + Math.cos(l.yaw) * 1.45)),
            rails: props.filter(p => p.id === 'skateboardRail' && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1).length
        }));
    }""")
    check('all open lot types included', {'park', 'vacant', 'court', 'garden', 'parking'} <= {b['type'] for b in lots})
    check('every open lot has a registered frontage lamp', [b['type'] for b in lots if not b['lamp']], [])
    check('every open lot has glowing dressing', [b['type'] for b in lots if not b['glowing']], [])
    check('lot lamps contribute to ground lighting',
          all(b['pool'] and max(b['pool']) > 0.1 for b in lots))
    check('garden and vacant lot have no skate rails', all(b['rails'] == 0 for b in lots if b['type'] in ('garden', 'vacant')))
    check('court has a skate rail', any(b['type'] == 'court' and b['rails'] >= 1 for b in lots))
    check('both promenade rails retained', sum(p['id'] == 'skateboardRail' and 65 <= p['z'] <= 69 for p in old) >= 2)
    check('diner has nearby mailbox, payphone and plaza rail', js("""() => {
        const L = __neon.L, b = L.backRow.find(b => b.service === 'eat');
        return !!b && ['coastalMailbox', 'pedestalPayphone', 'skateboardRail'].every(id =>
            L.streetProps.some(p => p.id === id && p.x > b.x0 - 5 && p.x < b.x1 + 5 && Math.abs(p.z - b.z1) < 6));
    }"""))

    wires = js("""() => {
        const L = __neon.L, wires = L.streetWires || [], poles = L.streetProps.filter(p => p.id === 'utilityPole');
        const bad = [];
        for (const w of wires) {
            for (const [which, point] of [['from', w.points[0]], ['to', w.points[w.points.length - 1]]]) {
                const p = poles.find(p => p.district === w.district && Math.hypot(p.x - w[which][0], p.z - w[which][1]) < 0.01);
                if (!p || Math.hypot(point[0] - p.x - Math.sin(p.yaw) * 0.14, point[1] - 8.11,
                    point[2] - p.z - Math.cos(p.yaw) * 0.14) > 0.02) bad.push([which, point]);
            }
            if (w.points.length !== 7 || w.tris !== 72 || Math.min(...w.points.map(p => p[1])) < 7
                || w.points[3][1] >= w.points[0][1]) bad.push(['sag', w]);
        }
        const old = poles.filter(p => p.district === 'oldTown').sort((a, b) => a.x - b.x);
        return {bad, oldSpans: wires.filter(w => w.district === 'oldTown').length,
            keySpans: wires.filter(w => w.district === 'key').length, oldPoles: old.length,
            gaps: old.slice(1).map((p, i) => Math.round(p.x - old[i].x))};
    }""")
    check('wire spans join actual pole tops with sag and road clearance', wires['bad'], [])
    check('old-town pole chain and key street both connected',
          wires['oldPoles'] >= 4 and wires['oldSpans'] == wires['oldPoles'] - 1 and wires['keySpans'] >= 2)
    check('pole spacing is no longer uniform', len(set(wires['gaps'])) >= 3)

    # Reuse all existing placement checks: none on roads, doorways, crossings, beaches or parking slots.
    for probe in ('footprints().bad', 'propsOnRoad()', 'doorCheck()', 'beachCheck()', 'parkedCheck().bad'):
        check(probe, js('__neon.debug.' + probe), [])
    on_road = js("""() => (__neon.L.streetProps || []).filter(p => __neon.debug.onRoad(p.x, p.z, 0.15)).length""")
    check('no placed prop on carriageway', on_road, 0)

    # Colliders registered from PROPS metadata; hydrantVariant stays static (no shear-off / loose entry).
    col_check = js("""() => {
        const g = __neon, cols = g.L.props.cols, props = g.L.streetProps || [];
        let missing = 0, wrongShape = 0, looseHydrantVariant = 0;
        for (const p of props) {
            const c = cols.find(o => o.tag === 'streetProp:' + p.id
                && (o.c ? Math.hypot(o.x - p.x, o.z - p.z) < 0.05
                        : Math.hypot((o.x0 + o.x1) / 2 - p.x, (o.z0 + o.z1) / 2 - p.z) < 0.05));
            if (!c) { missing++; continue; }
            if ((p.collider === 'circle') !== !!c.c) wrongShape++;
            if (p.id === 'hydrantVariant' && g.L.loose.some(b => Math.hypot(b.hx - p.x, b.hz - p.z) < 0.1)) looseHydrantVariant++;
        }
        return { missing, wrongShape, looseHydrantVariant };
    }""")
    check('all prop colliders registered cleanly', col_check, {'missing': 0, 'wrongShape': 0, 'looseHydrantVariant': 0})

    # Walk into a placed parkingMeter and a placed hydrantVariant and verify the courier gets stopped.
    def walk_into(prop_id):
        return js("""(id) => {
            const g = __neon, d = g.debug;
            const candidates = (g.L.streetProps || []).filter(p => p.district === 'oldTown' && p.id === id);
            for (const p of candidates) {
                for (const [dx, dz] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) {
                    const sx = p.x + dx * 2.0, sz = p.z + dz * 2.0;
                    if (d.onRoad(sx, sz, 0.45)) continue;
                    // Check midpoint is free of other solids so we hit the target prop itself.
                    const mx = p.x + dx * 1.1, mz = p.z + dz * 1.1;
                    if (g.L.solids.some(s => sx > s.x0 - 0.5 && sx < s.x1 + 0.5 && sz > s.z0 - 0.5 && sz < s.z1 + 0.5)) continue;
                    if (g.L.solids.some(s => mx > s.x0 - 0.5 && mx < s.x1 + 0.5 && mz > s.z0 - 0.5 && mz < s.z1 + 0.5)) continue;
                    d.foot(sx, 0, sz);
                    const res = d.walkOut([[p.x, p.z, id]], { maxT: 3.5 });
                    const [ax, , az] = res.out[0].at;
                    const startD = Math.hypot(sx - p.x, sz - p.z);
                    const endD = Math.hypot(ax - p.x, az - p.z);
                    return { ok: res.out[0].ok, moved: startD - endD, endD: +endD.toFixed(2), prop: [p.x, p.z] };
                }
            }
            return null;
        }""", prop_id)

    meter_hit = walk_into('parkingMeter')
    check('walking into parkingMeter is stopped',
          meter_hit is not None and not meter_hit['ok'] and meter_hit['moved'] > 0.5 and 0.45 <= meter_hit['endD'] <= 1.2)
    hydrant_hit = walk_into('hydrantVariant')
    check('walking into hydrantVariant is stopped',
          hydrant_hit is not None and not hydrant_hit['ok'] and hydrant_hit['moved'] > 0.5 and 0.55 <= hydrant_hit['endD'] <= 1.2)

    # Night glows: merged ...Glow geometry + night-only glow sprites visible at 22:00 and hidden at 12:00.
    glow_meta = js("""() => {
        const g = __neon, props = g.L.streetProps || [];
        const glowing = props.filter(p => p.glow);
        const ids = [...new Set(glowing.map(p => p.id))];
        const allHaveTris = glowing.every(p => p.glowTris > 0 && p.glowIdx >= 0);
        const findGlowPoints = (grp) => grp && grp.children.find(c => c.isPoints && c.material?.uniforms?.uNight && c.geometry?.attributes?.aBase);
        const keyGrp = g.scene.children.find(c => c.isGroup && c !== g.city.group && c !== g.parkWorld?.group && c.name !== 'Halcyon Causeway' && findGlowPoints(c));
        const oldPts = findGlowPoints(g.city.group), keyPts = findGlowPoints(keyGrp);
        let badSprites = 0, brightCrosswalks = 0;
        for (const p of glowing) {
            const pts = p.district === 'oldTown' ? oldPts : keyPts;
            if (!pts || p.glowIdx >= pts.geometry.attributes.aBase.count) { badSprites++; continue; }
            const base = pts.geometry.attributes.aBase.getX(p.glowIdx);
            const size = pts.geometry.attributes.aSize.getX(p.glowIdx);
            if (base !== 0 || !(size > 0)) badSprites++;
            if (p.id === 'crosswalkPost' && Math.abs(size - 1.4) > 0.001) brightCrosswalks++;
        }
        return { count: glowing.length, ids, allHaveTris, badSprites, brightCrosswalks };
    }""")
    check('all glowing prop types have merged glow geometry & sprites',
          set(glow_meta['ids']) == GLOW_IDS and glow_meta['allHaveTris'] and glow_meta['badSprites'] == 0)
    check('crosswalk sprites use the softer 1.4 size', glow_meta['brightCrosswalks'], 0)

    def sample_hour(hour):
        return js("""async (h) => {
            const g = __neon, frame = () => new Promise(requestAnimationFrame);
            g.env.speed = 0;
            g.debug.time(h);
            g.env.setWeather('clear');
            Object.assign(g.env.w, { cloud: 0.12, rain: 0, fog: 0 });
            for (let i = 0; i < 4; i++) await frame();
            const findGlow = (grp) => grp && grp.children.find(c => c.isPoints && c.material?.uniforms?.uNight && c.geometry?.attributes?.aBase);
            const findNeon = (grp) => grp && grp.children.find(c => c.isMesh && c.material?.isMeshBasicMaterial && c.material.vertexColors);
            const keyGrp = g.scene.children.find(c => c.isGroup && c !== g.city.group && c !== g.parkWorld?.group && c.name !== 'Halcyon Causeway' && findGlow(c));
            const oldG = findGlow(g.city.group), keyG = findGlow(keyGrp);
            const oldN = findNeon(g.city.group), keyN = findNeon(keyGrp);
            return {
                oldNight: +oldG.material.uniforms.uNight.value.toFixed(3),
                keyNight: +keyG.material.uniforms.uNight.value.toFixed(3),
                oldNeon: +oldN.material.color.r.toFixed(3),
                keyNeon: +keyN.material.color.r.toFixed(3),
            };
        }""", hour)

    noon = sample_hour(12)
    night = sample_hour(22)
    check('glows hidden / dimmed at 12:00',
          noon['oldNight'] < 0.08 and noon['keyNight'] < 0.08 and noon['oldNeon'] < 0.75 and noon['keyNeon'] < 0.75)
    check('glows visible / bright at 22:00',
          night['oldNight'] > 0.95 and night['keyNight'] > 0.95
          and night['oldNeon'] >= 1.35 and night['keyNeon'] >= 1.35
          and night['oldNeon'] > noon['oldNeon'] * 2.0)


# World geometry and scale standards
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
    run_cases(
        ('props', lambda _: run(propstest)),
        ('dimensions', lambda _: run(scale)),
    )
