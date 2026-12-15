"""A3 street-prop pack wiring: district counts, placement, static colliders and night glows."""
from collections import Counter

from smoke import run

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
        let badSprites = 0;
        for (const p of glowing) {
            const pts = p.district === 'oldTown' ? oldPts : keyPts;
            if (!pts || p.glowIdx >= pts.geometry.attributes.aBase.count) { badSprites++; continue; }
            const base = pts.geometry.attributes.aBase.getX(p.glowIdx);
            const size = pts.geometry.attributes.aSize.getX(p.glowIdx);
            if (base !== 0 || !(size > 0)) badSprites++;
        }
        return { count: glowing.length, ids, allHaveTris, badSprites };
    }""")
    check('all glowing prop types have merged glow geometry & sprites',
          set(glow_meta['ids']) == GLOW_IDS and glow_meta['allHaveTris'] and glow_meta['badSprites'] == 0)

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


if __name__ == '__main__':
    run(propstest)
