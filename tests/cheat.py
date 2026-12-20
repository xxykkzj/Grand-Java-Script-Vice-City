"""Console input, feedback, buttons and effects in the running game."""
from smoke import run


def cheat(page, check):
    js = page.evaluate
    cmd = page.locator('#cmd')
    cash = js('__neon.money')
    page.keyboard.press('KeyT')
    check('T captures input', js('__neon.cheats.open && __neon.input.typing && !document.querySelector("#console").hidden'))

    def submit(text):
        cmd.fill(text)
        cmd.press('Enter')

    submit('help')
    help_text = page.locator('#log').inner_text()
    check('HELP lists codes and stays open', cmd.is_visible() and 'TIPJAR' in help_text and 'LOWPROFILE' in help_text)
    # T-079 (owner report): after HELP, a click in the long list takes focus off the input; Escape must still close
    page.locator('#log').click()
    page.evaluate('document.activeElement && document.activeElement.blur()')
    check('focus left the input after HELP', js('document.activeElement !== document.querySelector("#cmd")'))
    page.keyboard.press('Escape')
    check('Escape closes the console after HELP, focus elsewhere', js('!__neon.cheats.open && !__neon.input.typing && document.querySelector("#console").hidden'))
    page.keyboard.press('KeyT')
    check('console reopens after that', js('__neon.cheats.open'))
    page.locator('#log').click()
    check('a click in the log puts the cursor back in the input', js('document.activeElement === document.querySelector("#cmd")'))
    submit('UNKNOWN123')
    check('unknown code reports error', 'UNKNOWN CODE' in page.locator('#log .err').last.inner_text())
    check('rejected code leaves console open and cash alone', [cmd.is_visible(), js('__neon.money')], [True, cash])
    submit('  tipJar  ')
    check('trimmed mixed case adds $200,000 once', js('__neon.money'), cash + 200000)
    check('success releases controls', js('!__neon.cheats.open && !__neon.input.typing && document.querySelector("#console").hidden'))
    page.keyboard.press('Backquote')
    cmd.fill('TIPJAR')
    cmd.press('Escape')
    check('Escape cancels the command', [cmd.is_visible(), js('__neon.money')], [False, cash + 200000])

    page.keyboard.press('KeyT')
    # The touch list is hidden in keyboard mode. Exercise the actual button handler.
    page.locator('#codes button', has_text='MOONBOOTS').evaluate('b => b.click()')
    check('code button toggles gravity and closes', js('__neon.player.lowGravity && !__neon.cheats.open'))
    check('second toggle restores gravity', js('__neon.debug.cheat("MOONBOOTS") && !__neon.player.lowGravity'))
    check('blank input ignored', js('__neon.debug.cheat("  ")'), False)
    for code, weather in [('DRIZZLE', 'rain'), ('PEASOUP', 'fog'), ('GREYSKIES', 'cloudy'),
                          ('STORMFRONT', 'storm'), ('STORMFRONT', 'clear'), ('DRIZZLE', 'rain'),
                          ('CLEARSKIES', 'clear')]:
        check(f'{code} sets {weather}', js('c => __neon.debug.cheat(c) && __neon.env.weather', code), weather)

    # T-050: rain has awning drips only; the ground-splash point sprites (they read as rows of arcs) are gone
    check('rain has no ground splashes', js("() => { const g = __neon.env.splash.geometry; return [g.attributes.position.count, !!g.attributes.aKind]; }"), [64, False])

    check('night then dusk', js("""() => {
        const {debug:d, env} = __neon;
        d.time(12);
        return [1, 2].map(() => d.cheat('NIGHTSHIFT') && env.target);
    }"""), [22.5, 19.7])
    check('clear heat', js("""() => {
        const g = __neon;
        g.debug.wanted(3);
        return g.wanted === 3 && g.debug.cheat('LOWPROFILE') && g.wanted === 0;
    }"""))
    check('neon paint toggles both ways', js("""() =>
        [1, 2].map(() => __neon.debug.cheat('NEONRIDE') && __neon.vehicles.neon)
    """), [True, False])
    check('bike delivered nearby', js("""() => {
        const g = __neon, p = g.player.pos;
        g.debug.foot(-10, 0, 67);
        return g.debug.cheat('TWOWHEELS') && g.vehicles.cars.some(c =>
            c.kind === 'bike' && !c.ai && !c.off && Math.hypot(c.x-p.x, c.z-p.z) < 6);
    }"""))
    check('rewind clears progress and keeps cash', js("""() => {
        const g = __neon, d = g.debug;
        d.chapter(2);
        d.own('villa');
        d.cheat('REWIND');
        return [d.chapter(), g.save.homes, g.money];
    }"""), [0, [], cash + 200000])
    js('__neon.debug.cheat("HIGHTIDE")')
    page.wait_for_function('__neon.debug.swim().wet')
    check('swimming offshore', js('__neon.debug.swim().depth > 1'))


if __name__ == '__main__':
    run(cheat)
