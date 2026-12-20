"""T-059. Measure the posed courier in the built game, then exercise world-space contacts."""
from smoke import enter, run
from vaulttest import SETUP


def courier(page, check):
    js = page.evaluate
    check('mart doorway admits the courier', enter(page, 'mart')[0], 'mart')
    js('__neon.debug.exitRoom()')
    page.wait_for_function('!__neon.inside && !__neon.busy && !__neon.cut.active')

    js(SETUP)
    height = js("""() => {
        const t = vaultTest, p = t.P, m = p.model;
        t.warp(20, 0, 130);
        p.speed = p.phase = p.lean = 0;
        p.animate(0, 0);
        // A raw bounding box also counts unused hairstyles. Include the base
        // mesh and cap (slot 47), using the same slot encoding as blocky.js.
        t.bounds = () => {
            m.root.updateMatrixWorld(true);
            const mesh = m.mesh, a = mesh.geometry.attributes.aAlt, v = p.pos.clone();
            let bottom = Infinity, cap = -Infinity;
            for (let i = 0; i < a.count; i++) {
                const slot = Math.floor(a.getX(i) / 4) - 1;
                if (slot >= 0 && slot !== 47) continue;
                mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld);
                bottom = Math.min(bottom, v.y);
                if (slot === 47) cap = Math.max(cap, v.y);
            }
            return {bottom, cap, height: cap - bottom};
        };
        return t.bounds();
    }""")
    print('Standing (m)', height)
    check('skate wheels on the ground', abs(height['bottom']) < .005)
    check('wheel to cap button 1.80 m', abs(height['height'] - 1.8) < .001)

    frames = js("""() => {
        const {g, P} = vaultTest, {cam, camera} = g, frames = [];
        cam.snap(P.pos);
        cam.pitch = .2;
        for (let i = 0; i < 3; i++, cam.cycleView()) {
            if (cam.first) continue;
            for (let n = 0; n < 90; n++)
                cam.update(1/30, {lastDrag: 0}, 'foot', P.pos, 0, 0, {shake: 0}, 0);
            camera.updateMatrixWorld();
            const {bottom, cap} = vaultTest.bounds();
            const project = y => P.pos.clone().setY(y).project(camera).y;
            frames.push([cam.view.id, cam.dist, camera.position.y, project(bottom), project(cap)]);
        }
        return frames;
    }""")
    print('View, distance, camera Y, wheel/cap NDC', frames)
    check('both chase views', sorted(row[0] for row in frames), ['close', 'third'])
    for view, distance, y, bottom, cap in frames:
        check(view + ' full figure in frame', -1 < bottom < 0 < cap < 1 and y > 1.8
              and abs(distance - (6.4 if view == 'third' else 3.328)) < .01)

    js("""() => {
        const t = vaultTest, d = t.g.debug;
        t.car = d.car(d.asType('coupe', 20, 130));
        d.drive(t.car);
        t.g.paused = false;
    }""")
    page.wait_for_function('__neon.player.model.root.visible && __neon.vehicle?.driven')
    check('hips just above the convertible seat', js("""() => {
        const {P, car} = vaultTest, m = P.model;
        const hip = m.legL.getWorldPosition(P.pos.clone());
        return Math.abs(hip.y - car.y - car.spec.seat[1] - .08) < .02;
    }"""))
    page.keyboard.press('KeyE')
    check('exit beside the car on solid ground', js("""() => {
        const t = vaultTest, {g, P, car} = t;
        g.paused = true;
        t.tick();
        const side = Math.hypot(P.pos.x - car.x, P.pos.z - car.z);
        return g.mode === 'foot' && !g.vehicle && !P.hidden && P.onGround && t.clear()
            && side > car.spec.w / 2 + .4 && side < 4 && Math.abs(t.bounds().bottom) < .01;
    }"""))

    check('vault a street bench and land beyond it', js("""() => {
        const t = vaultTest;
        for (const b of t.g.L.loose) {
            if (b.kind !== 'bench' || b.hz < 35 || b.hz > 78 || Math.abs(b.hx) > 280) continue;
            for (const side of [-1, 1]) {
                t.warp(b.hx, 0, b.hz + side * 1.15, side < 0 ? 0 : Math.PI);
                if (t.P.vault.probe()?.kind !== 'vault') continue;
                const result = t.press();
                return result.started && !result.active && t.P.onGround && t.clear()
                    && (t.P.pos.z - b.hz) * side < 0;
            }
        }
        return false;
    }"""))
    deck = js("""() => {
        const t = vaultTest, boats = t.g.boats;
        boats.gift('runabout', '#008899');
        // The normal frame loop is paused. Give the new hull its first water pose.
        boats.debug.sim(.1);
        const board = boats.debug.board('runabout');
        if (!board?.aboard) return {board};
        t.tick();
        const a = boats.aboard, deck = boats.toWorld(a.boat, a.lx, a.ly, a.lz, {});
        return {board: board.on, wet: t.g.swim.wet, wheels: t.bounds().bottom, floor: deck.y};
    }""")
    print('Deck (m)', deck)
    check('skates stand on the runabout deck', deck['board'] == 'runabout' and not deck['wet']
          and abs(deck['wheels'] - deck['floor']) < .01)
    check('seat height stays in world metres', js("""() => {
        const {g, P, idle} = vaultTest;
        g.boats.drop();
        g.act.sit({kind: 'bench', x: 20, z: 130, y: .5, floorY: 0, yaw: 0});
        for (let i = 0; i < 90; i++) g.act.update(1/60, idle);
        const hip = P.model.legL.getWorldPosition(P.pos.clone()).y;
        g.act.reset();
        return Math.abs(hip - .56) < .01;
    }"""))

    swim = js("""() => {
        const t = vaultTest, {P, g} = t, s = g.swim.S;
        t.warp(0, -1.7, 168, 0, true);
        const shallow = g.swim.state();
        P.pos.z = 171;
        for (let i = 0; i < 120; i++) t.tick();
        const deep = g.swim.state(), eyes = P.model.eyes.getWorldPosition(P.pos.clone()).y;
        P.pos.z = 220;
        for (let i = 0; i < 80; i++) t.tick({...t.idle, down: true});
        const dive = s.submerged && s.breath < .99;
        for (let i = 0; i < 150; i++) t.tick({...t.idle, up: true});
        return {shallow, deep, eyes, dive, recovered: !s.submerged && s.breath > .99};
    }""")
    print('Water', swim)
    check('wade below the deep-water threshold', swim['shallow']['mode'], 'wade')
    check('swim above the threshold', swim['deep']['mode'], 'swim')
    check('eyes clear the water while treading', -.6 < swim['eyes'] < -.35
          and not swim['deep']['submerged'] and swim['deep']['breath'] == 1)
    check('dive and regain breath on surfacing', swim['dive'] and swim['recovered'])


if __name__ == '__main__':
    run(courier)
