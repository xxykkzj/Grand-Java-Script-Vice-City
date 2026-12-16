"""Camera follow: --logic runs production camera code in Node without dependencies.
Without flags, run against a prepared debug build using common.py / SwiftShader.
Deterministic camera steps avoid wall-time assumptions on software rendering.
"""
import argparse
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]

SUITE = r"""cam => {
    const rows = [], check = (name, pass) => rows.push([name, !!pass]);
    const focus = {x: 0, y: 0, z: 0}, fx = {shake: 0};
    let input, game, mode, speed, heading, elapsed;
    function reset() {
        cam.setFollow('auto'); cam.yaw = 0; cam.pitch = .2; cam.shoulder = 0;
        while (cam.view.id !== 'third') cam.cycleView();
        input = {dragDX: 0, dragDY: 0, dragging: false, lastDrag: -10};
        game = {started: true}; mode = 'foot'; speed = 4; heading = 0; elapsed = 10;
    }
    function step(dt = 1/60) {
        input.lastDrag = performance.now()/1000 - elapsed;
        cam.update(dt, input, mode, focus, heading, speed, fx, 0, game);
        elapsed = input.dragging || input.dragDX || input.dragDY ? 0 : elapsed + dt;
    }
    function run(seconds) { for (let i = 0; i < Math.round(seconds*60); i++) step(); }
    reset(); input.dragDX = -(2*Math.PI/3)/.0055; input.dragDY = 200; input.dragging = true;
    step(); input.dragDX = input.dragDY = 0; run(2);
    check('held drag preserves yaw and pitch', Math.abs(cam.yaw-2*Math.PI/3)<1e-9 && Math.abs(cam.pitch-1)<1e-9);
    input.dragging = false; run(1.5);
    check('release waits 1.5 seconds', Math.abs(cam.yaw-2*Math.PI/3)<1e-9);
    run(1.5);
    check('120 degree orbit returns within 3 seconds of release (15 degrees)', Math.abs(cam.yaw)<Math.PI/12);
    run(1.5); check('pitch returns slowly toward default', cam.pitch>.2 && cam.pitch<.28);
    reset(); cam.yaw = Math.PI; run(3);
    check('toward the lens does not spin yaw', cam.yaw === Math.PI);
    reset(); cam.yaw = 1; speed = 1.19; run(3);
    check('stationary/slow yaw holds', cam.yaw === 1);
    reset(); cam.yaw = 1; speed = 0; game.boats = {aboard: {boat: {vx: 0, vz: 8}}}; run(3);
    check('standing on a moving deck follows', cam.yaw < .02);
    reset(); cam.yaw = 1; speed = 2; game.swim = {wet: true}; run(3);
    check('swimming follows', cam.yaw < .02);
    reset(); cam.yaw = 1; speed = 13; run(1); const fast = cam.yaw;
    reset(); cam.yaw = 1; run(1); check('sprint/skate catches up faster', fast < cam.yaw);
    for (const view of ['third', 'close', 'first']) {
        reset(); while (cam.view.id !== view) cam.cycleView();
        mode = 'car'; speed = 9; game.vehicle = {vx: 0, vz: -9}; cam.yaw = 1; run(3);
        check(view + ' reverse holds yaw despite unsigned loop speed', cam.yaw === 1);
        game.vehicle.vz = 9; cam.yaw = Math.PI-.02; heading = -Math.PI+.02;
        game.vehicle.vx = Math.sin(heading)*9; game.vehicle.vz = Math.cos(heading)*9;
        const before = cam.yaw; step(.5);
        check(view + ' hard turn crosses wrap without overshoot', cam.yaw>before && cam.yaw<Math.PI+.02);
        cam.setFollow('manual'); cam.yaw = 1; cam.pitch = 1; run(3);
        check(view + ' Manual disables vehicle yaw and pitch', cam.yaw === 1 && cam.pitch === 1);
    }
    reset(); cam.setFollow('manual'); cam.yaw = cam.pitch = 1; run(3);
    check('Manual disables foot yaw and pitch', cam.yaw === 1 && cam.pitch === 1);
    input.dragDX = 10; step(); check('Manual retains drag control', cam.yaw < 1);
    for (const busy of ['scope', 'album', 'cut', 'door', 'stairs', 'ride', 'shop', 'climb']) {
        reset(); game.busy = busy; cam.yaw = cam.pitch = 1; run(3);
        check(busy + ' blocks recenter', cam.yaw === 1 && cam.pitch === 1);
    }
    for (const owner of ['cut', 'cine', 'park', 'spire', 'pier', 'stunts']) {
        reset(); game[owner] = {active: true, camOn: true, cam: true}; cam.yaw = cam.pitch = 1; run(3);
        check(owner + ' owns camera', cam.yaw === 1 && cam.pitch === 1);
    }
    reset(); game.inside = {}; cam.yaw = cam.pitch = 1; run(3);
    check('rooms block recenter', cam.yaw === 1 && cam.pitch === 1);
    reset(); cam.shoulder = .5; cam.yaw = cam.pitch = 1; run(3);
    check('aiming blocks recenter', cam.yaw === 1 && cam.pitch === 1);
    reset(); mode = 'car'; game.combat = {inv: {cur: 'pop'}, armedContext: () => true};
    cam.yaw = cam.pitch = 1; run(3);
    check('vehicle aiming blocks recenter', cam.yaw === 1 && cam.pitch === 1);
    cam.shoulder = 0; cam.setFollow('auto');
    return rows;
}"""


def logic():
    # Load actual camera/math sources, substituting only rendering/platform dependencies.
    source = (ROOT / 'src/player/camera.js').read_text(encoding='utf-8')
    source = re.sub(r'^import .*?;\n', '', source, flags=re.M).replace('export ', '')
    util = (ROOT / 'src/core/util.js').read_text(encoding='utf-8')
    util = util[util.index('export const PI'):util.index('// Small seeded')].replace('export ', '')
    harness = r"""
        const store = new Map();
        const localStorage = {getItem: k => store.get(k), setItem: (k,v) => store.set(k,v)};
        const reducedMotion = true;
        class Vector3 { constructor(x=0,y=0,z=0) { this.set(x,y,z); } set(x,y,z) {Object.assign(this,{x,y,z}); return this;} }
        const THREE = {Vector3};
        const camera = {position: new Vector3(), fov: 62, lookAt() {}, updateProjectionMatrix() {}};
    """
    tail = r"""
        const make = () => createFollowCamera(camera, []);
        const cam = make(); const rows = suite(cam);
        cam.setFollow('manual'); rows.push(['Manual survives camera recreation', make().follow === 'manual']);
        store.set('neon-camfollow', 'invalid'); rows.push(['invalid storage defaults Auto', make().follow === 'auto']);
        localStorage.getItem = () => {throw Error('unavailable');};
        rows.push(['blocked storage defaults Auto', make().follow === 'auto']);
        console.log(JSON.stringify(rows));
    """
    result = subprocess.run(['node', '--input-type=module'], input=harness+util+source+'\nconst suite = '+SUITE+';'+tail,
                            text=True, capture_output=True, check=True, cwd=ROOT)
    return json.loads(result.stdout)


def browser():
    from common import boot, sync_playwright
    with sync_playwright() as p:
        b, pg, errors = boot(p)
        try:
            rows = pg.evaluate('() => ('+SUITE+')(__neon.cam)')
            pg.evaluate('__neon.touch.openSettings(true)')
            pg.locator('[data-camfollow="manual"]').click()
            rows.append(['settings persists Manual', pg.evaluate("__neon.cam.follow === 'manual' && localStorage.getItem('neon-camfollow') === 'manual'")])
            pg.locator('[data-camfollow="auto"]').focus()
            pg.keyboard.press('Enter')
            rows.append(['keyboard selects Auto', pg.evaluate("__neon.cam.follow === 'auto'")])
            pg.evaluate('__neon.touch.openSettings(false)')
            rows.append(['live loop supplies camera context', pg.evaluate("""async () => {
                const g = __neon, update = g.cam.update; let seen = false;
                g.cam.update = (...args) => { seen ||= args[9] === g; return update(...args); };
                try { for (let i=0; i<4; i++) await new Promise(requestAnimationFrame); }
                finally { g.cam.update = update; }
                return seen;
            }""")])
            # Real owner dispatch: orbit angles must stay unchanged through rendered frames.
            for key, kind in [('KeyB', 'cam'), ('scope', 'scope')]:
                pg.evaluate("__neon.debug.park.key('Escape')")
                if key == 'scope':
                    pg.evaluate('__neon.debug.park.toScope(); __neon.debug.park.e()')
                else:
                    pg.evaluate("__neon.debug.park.key('KeyB')")
                rows.append([kind+' camera opens', pg.evaluate('__neon.debug.park.state().scope?.kind') == kind])
                rows.append([kind+' leaves follow orbit untouched', pg.evaluate("""async () => {
                    const g = __neon; g.cam.yaw = 1; g.cam.pitch = .9;
                    for (let i=0; i<40; i++) await new Promise(requestAnimationFrame);
                    return g.cam.yaw === 1 && g.cam.pitch === .9;
                }""")])
            rows.append(['no page errors', not errors])
            return rows
        finally:
            b.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--logic', action='store_true')
    args = parser.parse_args()
    rows = logic() if args.logic else browser()
    for name, passed in rows:
        print(('PASS ' if passed else 'FAIL ')+name)
    failed = sum(not passed for _, passed in rows)
    print(f'{len(rows)-failed} passed, {failed} failed')
    raise SystemExit(bool(failed))
