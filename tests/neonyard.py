"""Otis's Neon Yard: placement, breaker rows, lamplight pools, coil repair, Otis, custom home signs and save."""
import argparse
from pathlib import Path
from common import boot, sync_playwright


def run_suite(shot_dir=None):
    results = []

    def check(label, actual, expected=True):
        passed = actual == expected
        results.append(passed)
        detail = '' if passed else f' (expected {expected!r}, got {actual!r})'
        print(('PASS ' if passed else 'FAIL ') + label + detail, flush=True)

    w, h = (1280, 720) if shot_dir else (480, 270)
    with sync_playwright() as p:
        browser, page, errors = boot(p, w, h)
        try:
            js = page.evaluate
            if shot_dir:
                Path(shot_dir).mkdir(parents=True, exist_ok=True)
                js("() => { __neon.quality.set('high', false); __neon.adaptive.enabled = false; __neon.adaptive.set(1); }")

            # 1. Placement & initial state
            for probe in ('footprints().bad', 'propsOnRoad()', 'doorCheck()', 'beachCheck()', 'parkedCheck().bad'):
                check(probe, js('__neon.debug.' + probe), [])

            st0 = js('__neon.debug.neonYard()')
            check('yard exists at Tradewind Docks', [st0['center']['x'], st0['center']['z']], [-902, 117])
            check('triangle budget <= 40k', 1000 < st0['tris']['total'] <= 40000)
            check('initial rows all off', st0['rows'], [0, 0, 0])
            check('initial optional save field null', js('__neon.save.neonYard'), None)
            check('save schema version stays 7', js('JSON.parse(__neon.saves.exportFile()).save.v'), 7)

            # Sample ground lamp map under Row 0 (bowling sign at -910, 115.2) before and after Breaker 1
            js("() => { __neon.env.speed = 0; __neon.debug.time(22); }")
            pool_off = js('__neon.L.key.lampMap.sample(-910, 115.2)')

            # 2. Breaker 1 toggle ON -> OFF -> ON + lamplight pool check
            js('__neon.debug.neonYardGo(0)')
            check('breaker 1 hint shown', js('__neon.neonYard.hint()'), ['E', 'flip breaker 1'])
            page.keyboard.press('KeyE')
            check('breaker 1 turns row 0 on', js('__neon.debug.neonYard().rows'), [1, 0, 0])
            pool_on = js('__neon.L.key.lampMap.sample(-910, 115.2)')
            check('lamplight pool lights up under row 0', pool_on > pool_off + 0.15)
            page.keyboard.press('KeyE')
            check('breaker 1 toggles row 0 back off', js('__neon.debug.neonYard().rows'), [0, 0, 0])
            pool_off2 = js('__neon.L.key.lampMap.sample(-910, 115.2)')
            check('lamplight pool turns back off', pool_off2 <= pool_off + 0.02)
            page.keyboard.press('KeyE')

            # 3. Breaker 2 ON + sputtering OPEN 25 HRS coil jump-start
            js('__neon.debug.neonYardGo(1)')
            page.keyboard.press('KeyE')
            check('breaker 2 turns row 1 on', js('__neon.debug.neonYard().rows'), [1, 1, 0])
            js("() => __neon.debug.neonYardGo('sputter')")
            check('sputtering sign registered as blaster target',
                  js('__neon.combat.targets.some(t => t.alive && Math.hypot(t.x - (-909.9), t.z - 120.6) < 0.5)'))
            check('sputtering sign tap hint shown', js('__neon.neonYard.hint()'), ['E', 'tap sputtering neon coil'])
            page.keyboard.press('KeyE')
            check('sputtering sign fixed', js('__neon.debug.neonYard().fixed'), True)

            # 4. Breaker 3 ON -> test-fired state!
            js('__neon.debug.neonYardGo(2)')
            page.keyboard.press('KeyE')
            st3 = js('__neon.debug.neonYard()')
            check('all 3 rows lit & yard test-fired', [st3['rows'], st3['tested']], [[1, 1, 1], True])

            # Step the cascade so all 3 rows settle at full brilliance for visual shots
            js('() => { for (let i = 0; i < 60; i++) __neon.neonYard.update(1 / 30); }')
            check('all 3 row cascades reached 1.0', js('__neon.debug.neonYard().breakers.every(b => b.level >= 0.99)'))

            # 5. Otis Vane + custom home sign menu
            js("() => __neon.debug.neonYardGo('otis')")
            js('() => __neon.neonYard.update(1 / 30)')
            check('Otis visible in yard', js('__neon.debug.neonYard().otis.visible'), True)
            check('Otis talk hint shown', js('__neon.neonYard.hint()'), ['E', 'talk to Otis (custom home signs)'])

            if shot_dir:
                def snap(name, shot, hour=22):
                    js("""async ([shot, hour]) => {
                        __neon.debug.time(hour);
                        __neon.env.wet = 0.7;
                        __neon.debug.shot(shot);
                        for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
                    }""", [shot, hour])
                    page.screenshot(path=str(Path(shot_dir) / name), type='jpeg', quality=88)
                    js('__neon.debug.shot(null)')

                # Shot 1: Wide night view of Otis's Neon Yard from Dockside Road entry arch
                snap('01-neon-yard-night.jpg', [-883, 6.2, 129, -906, 2.0, 114])
                # Shot 2: Close-up of Otis Vane at the glowing bending bench with lit rows behind
                snap('02-otis-workshop-night.jpg', [-901.0, 2.3, 111.5, -907.2, 1.4, 105.0])

            # Open Otis menu before owning any homes -> selecting studio politely declines
            page.keyboard.press('KeyE')
            check('Otis sign menu opens', js('__neon.places.shop'), 'neonyard')
            msg_unowned = js('__neon.places.choose(0)')
            check('unowned home declined politely', 'do not own' in (msg_unowned or ''))
            page.keyboard.press('Escape')

            # Own Seafront Studio 2B & Driftwood Dory, then commission custom signs for free (yard test-fired!)
            cash_before = js('__neon.money')
            js("() => { __neon.debug.own('studio'); __neon.debug.own('houseboat'); }")
            page.keyboard.press('KeyE')
            js('__neon.places.choose(0)')  # Seafront Studio 2B
            js('__neon.places.choose(0)')  # Roller Skate
            js('__neon.places.choose(0)')  # Hot Magenta
            js('__neon.places.choose(1)')  # The Driftwood Dory
            js('__neon.places.choose(1)')  # Flamingo
            js('__neon.places.choose(1)')  # Electric Cyan
            page.keyboard.press('Escape')

            st_signed = js('__neon.debug.neonYard()')
            check('custom signs free after test-firing yard', js('__neon.money'), cash_before)
            check('studio skate magenta mounted',
                  st_signed['signs'].get('studio'), {'shape': 'skate', 'color': '#ff2bd1', 'mounted': True})
            check('houseboat flamingo cyan mounted',
                  st_signed['signs'].get('houseboat'), {'shape': 'flamingo', 'color': '#18f0ff', 'mounted': True})

            if shot_dir:
                # Shot 3: Custom Hot Magenta Roller Skate neon sign glowing on Seafront Studio 2B at night
                studio_pos = js("""() => {
                    const a = __neon.neonYard.homeAnchors.studio;
                    __neon.debug.foot(a.x + 2, 0, a.z + 9);
                    return [a.x, a.y, a.z];
                }""")
                sx, sy, sz = studio_pos
                snap('03-home-sign-studio-night.jpg', [sx + 3.2, sy - 0.8, sz + 8.5, sx, sy + 1.2, sz])

            # 6. Optional save field round-trip & backwards compatibility with saves lacking neonYard
            slot = js("JSON.parse(localStorage.getItem('neon-coast-save-2'))")
            check('save persisted optional neonYard field at v7',
                  [slot['v'], slot['neonYard']['rows'], slot['neonYard']['fixed'], slot['neonYard']['tested'],
                   slot['neonYard']['signs']['studio']],
                  [7, [1, 1, 1], 1, 1, {'shape': 'skate', 'color': '#ff2bd1'}])
            check('legacy v7 save without neonYard parses cleanly', js("""() => {
                const f = JSON.parse(__neon.saves.exportFile());
                delete f.save.neonYard;
                const s = JSON.stringify(f.save);
                let h = 0x811c9dc5;
                for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
                f.sum = h.toString(16).padStart(8, '0');
                const parsed = __neon.saves.parseImport(JSON.stringify(f));
                return !!parsed.slot && parsed.slot.profile.neonYard === null;
            }"""))

            # Reset clears yard & disposes custom home sign meshes cleanly
            js('__neon.neonYard.reset()')
            st_reset = js('__neon.debug.neonYard()')
            check('reset clears rows and unmounts custom home signs',
                  [st_reset['rows'], st_reset['fixed'], st_reset['signs'], js('Object.keys(__neon.neonYard.homeSignMeshes).length')],
                  [[0, 0, 0], False, {}, 0])
        finally:
            browser.close()
            check('no page errors', errors, [])
            print(f'{sum(results)}/{len(results)} passed')
    if not all(results):
        raise SystemExit(1)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--shots', type=str, default=None, help='Optional directory for 1280x720 night screenshots')
    args = ap.parse_args()
    run_suite(args.shots)
