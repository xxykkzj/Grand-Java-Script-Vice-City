"""After npm run build, check actual causeway draws and group switches over full camera turns."""
from common import boot, sync_playwright

# The trestle and pier exercise opposite cases where a whole shore is absent.
VIEWS = {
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
                for name, pos in VIEWS.items():
                    result = page.evaluate(TURN, pos)
                    print(level, name, result, flush=True)
                    if result['toggles'] or (name == 'trestle' and result['town']) or (name == 'pier' and result['key']):
                        raise AssertionError((name, result))
            if errors:
                raise AssertionError(errors)
            print('PASS causeway draws, hysteresis and 360° turns')
        finally:
            browser.close()


if __name__ == '__main__':
    main()
