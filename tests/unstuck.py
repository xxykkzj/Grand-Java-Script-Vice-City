"""Recover in Palisade and reload a slot written while still below the surface."""
from smoke import run


def unstuck(page, check):
    js = page.evaluate
    page.wait_for_function('!__neon.busy && !__neon.saves.unsafe()')
    cash = js('__neon.money')

    def recover():
        page.locator('#sunstuck').click()
        page.wait_for_function('!__neon.paused && !document.querySelector("#fade").classList.contains("on")')

    # Sample, bury and pause in one turn. The normal movement code must not
    # get a chance to snap the player back before the button is pressed.
    check('buried 5 m below Palisade', js("""() => {
        const g = __neon, d = g.debug;
        d.foot(704, d.ground(704, 78), 78);
        g.player.onGround = true;
        g.saves.tick(1);
        d.foot(766, d.ground(766, 78) - 5, 78);
        g.player.vy = -15;
        g.saves.tick(1);
        document.getElementById('bgear').click();
        return g.paused && d.ground(766, 78) - g.player.pos.y === 5;
    }"""))
    recover()
    standing = """() => {
        const g = __neon, p = g.player, {x, y, z} = p.pos;
        return !g.vehicle && p.onGround && Math.hypot(x - 704, z - 78) < 0.5 &&
            y > 20 && Math.abs(y - g.debug.ground(x, z)) < 0.05 && p.vy === 0;
    }"""
    check('back on foot at the last safe point', js(standing))
    check('buried car saves the safe height for car and rider', js("""() => {
        const g = __neon, d = g.debug, c = d.car(d.asType('sedan', 540, -88));
        d.drive(c);
        c.y = c.gy = d.ground(c.x, c.z);
        g.saves.tick(1);
        c.x = 656; c.z = -95; c.y = c.gy = d.ground(c.x, c.z) - 5;
        c.vy = -12; c.vx = 8;
        d.foot(c.x, c.y, c.z);
        g.saves.tick(1);
        g.touch.openSettings(true);
        if (!d.saveNow()) return false;
        const w = JSON.parse(localStorage.getItem('neon-coast-save-2')).world;
        return [w.vehicle, w.pos].every(p => p && p.x === 540 && p.z === -88 && p.y === d.ground(540, -88));
    }"""))
    recover()
    check('still driving, stopped on the road', js("""() => {
        const g = __neon, c = g.vehicle;
        return c?.driven && c.type === 'sedan' && !c.air && Math.hypot(c.x - 540, c.z + 88) < 0.5 &&
            Math.abs(c.y - g.debug.ground(c.x, c.z)) < 0.05 && Math.hypot(c.vx, c.vy, c.vz) < 0.1;
    }"""))
    check('free on foot and in a car', js('__neon.money'), cash)

    check('boat and skipper return to open water together', js("""() => {
        const g = __neon;
        g.debug.leave();
        g.boats.gift('jetski', '#11ccee');
        g.boats.resumeAboard({id: 'jetski', x: -850, z: 225, yaw: 0, helm: true});
        const b = g.vehicle;
        g.saves.tick(1);
        b.x = 540; b.z = -88; b.y = -5;
        g.saves.tick(1);
        g.saves.unstuck();
        return b === g.vehicle && b.driven && b.x === -850 && b.z === 225 && b.y > -1 &&
            g.player.pos.x === b.x && g.player.pos.z === b.z;
    }"""))
    check('a solid cannot replace the last good point', js("""() => {
        const g = __neon, d = g.debug;
        g.boats.drop();
        d.foot(704, d.ground(704, 78), 78);
        g.player.onGround = true;
        g.saves.tick(1);
        const b = g.L.solids.find(s => s.b);
        d.foot((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2);
        g.saves.tick(1);
        return d.saveNow() && g.saves.world.pos.x === 704;
    }"""))
    check('autosave while buried writes fresh cash and safe coordinates', js("""() => {
        const g = __neon, d = g.debug;
        d.foot(766, d.ground(766, 78) - 5, 78);
        g.player.onGround = false;
        g.money = 12345;
        g.touch.openSettings(true);
        if (!g.saves.attempt('auto', true)) return false;
        const w = JSON.parse(localStorage.getItem('neon-coast-save-2')).world;
        return w.cash === 12345 && !w.vehicle && w.pos.x === 704 && w.pos.z === 78 &&
            w.pos.y === d.ground(704, 78) && g.player.pos.x === 766;
    }"""))
    page.reload(timeout=180000)
    page.wait_for_function("""window.__neon?.debug && !__neon.started &&
        !document.querySelector('#go').disabled && document.querySelector('#go').offsetParent""",
                           timeout=180000)
    js("""() => {
        document.getElementById('go').click();
        __neon.touch.openSettings(true);
    }""")
    page.wait_for_function('__neon.saves.stats.restored')
    check('Continue stands on Palisade ground', js(standing))
    check('Continue restores the fresh snapshot', js('__neon.money'), 12345)
    check('before the first sample, use the nearest road node', js("""() => {
        const g = __neon, d = g.debug;
        d.foot(765, d.ground(765, 78) - 5, 78);
        g.saves.unstuck();
        const {x, y, z} = g.player.pos;
        return x === 766 && z === 78 && y === d.ground(x, z);
    }"""))


if __name__ == '__main__':
    run(unstuck)
