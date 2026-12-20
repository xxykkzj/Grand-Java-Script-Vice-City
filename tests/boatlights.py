"""SwiftShader hull pixels and full-fleet navigation light allocation."""
from smoke import run


def boatlights(page, check):
    js = page.evaluate
    shader_errors = []
    page.on('console', lambda msg: shader_errors.append(msg.text)
            if msg.type == 'error' and 'WebGLProgram' in msg.text else None)
    page.emulate_media(reduced_motion='reduce')
    fleet = js("""() => {
        const g = __neon, fleet = g.boats;
        g.paused = true;
        const ownedTypes = ['jetski', 'runabout', 'sport', 'motor', 'airboat'];
        for (const id of ownedTypes) fleet.gift(id, '#f9edda');
        const before = Object.values(fleet.own).map(b => b.g).sort((a, b) => a - b);
        const loans = ownedTypes.map((id, i) => fleet.loan(id, {x: -70 + 25 * i, z: 360, yaw: 0}));
        fleet.reset();
        fleet.ensureOwned();
        const after = Object.values(fleet.own).map(b => b.g).sort((a, b) => a - b);
        const capacity = g.scene.getObjectByName('boat-halos').geometry.attributes.aSize.count;
        const slots = fleet.boats.map(b => b.g);
        return { owned: before.length, loans: loans.length, capacity,
            unique: new Set(slots).size === slots.length, max: Math.max(...slots),
            reused: before.every((slot, i) => slot === after[i]) };
    }""")
    check('all five owned and loan types keep distinct halo slots',
          fleet['owned'] == fleet['loans'] == 5 and fleet['unique'] and fleet['max'] + 4 < fleet['capacity'])
    check('reset and repurchase reuse the owned hull slots', fleet['reused'])
    page.wait_for_function('!__neon.busy')

    active = js("""() => {
        const g = __neon, fleet = g.boats;
        g.debug.time(21);
        g.camera.position.set(40, 5, 300);
        g.env.setWeather('clear');
        Object.assign(g.env.w, {cloud: 0.12, rain: 0, fog: 0});
        g.env.update(0);
        fleet.update(1/30, { throttle: 0, steer: 0 });
        const halos = g.scene.getObjectByName('boat-halos');
        const a = halos.geometry.attributes.aSize;
        const loan = fleet.loaned, ketch = fleet.boats.find(b => b.type === 'marigold');
        return { player: g.vehicle === loan, last: [0, 1, 2].map(i => a.getX(loan.g + i)),
            cabin: a.getX(ketch.g + 3) };
    }""")
    check('the fifth loan is driven and keeps all three navigation lights',
          active['player'] and all(size > 0 for size in active['last']))
    check('the evening ketch keeps its cabin halo', active['cabin'] > 0)

    js("""() => {
        const g = __neon, fleet = g.boats, camera = g.camera, renderer = g.renderer, scene = g.scene;
        const strips = scene.getObjectByName('boat-strips'), halos = scene.getObjectByName('boat-halos');
        const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        const origin = camera.position.clone();
        const targets = new Map();
        function add(name, b, len, side = 1) { targets.set(name, {b, len, side}); }
        for (const [id, b] of Object.entries(fleet.own)) add('owned ' + id, b, b.len);
        for (const id of ['jetski', 'airboat', 'kayak']) {
            const b = fleet.rentals.find(b => b.type === id);
            add('rental ' + id, b, b.len);
        }
        for (const b of fleet.boats.filter(b => b.role === 'ai')) add('traffic ' + b.type, b, b.len);
        add('player at the helm', fleet.loaned, fleet.loaned.len);
        add('Driftwood cruiser', {x: 24, y: -0.35, z: 176, yaw: 0.4}, 6);
        add('Driftwood sailboat', {x: 58, y: -0.35, z: 196, yaw: -2.6}, 7);
        const marina = g.L.key.marina.boats.at(-1);
        add('Starboard sailboat', {...marina, y: -0.2}, 7 * marina.s);
        const home = g.L.venues.houseboat.b;
        add('houseboat', {x: home.cx, y: 0, z: home.cz, yaw: 0}, 14);

        function place({b, len, side}) {
            const d = Math.max(7, len * 1.15), c = Math.cos(b.yaw), s = Math.sin(b.yaw);
            camera.position.set(b.x + side * c * d - s * d * 0.15, b.y + Math.max(2, d * 0.22),
                                b.z - side * s * d - c * d * 0.15);
            origin.set(b.x, b.y + 0.65, b.z);
            camera.lookAt(origin);
            camera.updateMatrixWorld();
            g.districts.update(camera);
            g.env.update(0);
        }

        function render() {
            renderer.info.reset();
            renderer.render(scene, camera);
            const {calls, triangles} = renderer.info.render;
            return {calls, triangles};
        }

        window.boatLightProbe = {
            targets: [...targets.keys()],
            daylight() {
                g.debug.time(12);
                place(targets.get('owned motor'));
                render();
                return { clock: strips.material.uniforms.uNight.value, strips: strips.visible, halos: halos.visible };
            },
            pixels(name) {
                g.debug.time(21);
                place(targets.get(name));
                // The lighting contribution is measured on the same frozen hull and sea pixels.
                // The sample stays below the masts, and the separate halo pass is disabled.
                const left = Math.floor(w * 0.12), bottom = Math.floor(h * 0.29);
                const width = w - 2 * left, height = Math.ceil(h * 0.42);
                const read = () => {
                    const pixels = new Uint8Array(width * height * 4);
                    gl.readPixels(left, bottom, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
                    return pixels;
                };
                halos.material.visible = false;
                try {
                    strips.layers.disable(0);
                    const before = render(), dark = read();
                    strips.layers.enable(0);
                    const after = render(), lit = read();
                    let brighter = 0;
                    for (let i = 0; i < lit.length; i += 4) {
                        if (Math.max(lit[i] - dark[i], lit[i + 1] - dark[i + 1], lit[i + 2] - dark[i + 2]) >= 20)
                            brighter++;
                    }
                    return {brighter, calls: after.calls - before.calls,
                        tris: after.triangles - before.triangles, before};
                } finally {
                    strips.layers.enable(0);
                    halos.material.visible = true;
                }
            },
        };
    }""")
    check('daytime submits neither the strip mesh nor the glow batch',
          js('boatLightProbe.daylight()'), {'clock': 0, 'strips': False, 'halos': False})
    for name in js('boatLightProbe.targets'):
        sample = js('name => boatLightProbe.pixels(name)', name)
        check(f"{name}: brighter hull pixels ({sample['brighter']})", sample['brighter'] >= 8)
        budget = sample['before']
        check(f"{name}: strip budget ({budget['calls']} + {sample['calls']} calls, "
              f"{budget['triangles']} + {sample['tris']} tris)",
              sample['calls'] == 1 and 0 < sample['tris'] <= budget['triangles'] * 0.10
              and sample['calls'] <= budget['calls'] * 0.10)
    check('no shader errors', shader_errors, [])


if __name__ == '__main__':
    run(boatlights)
