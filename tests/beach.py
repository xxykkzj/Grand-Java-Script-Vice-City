"""Coral Beach timetable, weather, ball games and Coconut Shack."""
from collections import Counter

from smoke import run


# Expected occupants, independent of the game's plan and reported totals.
CROWDS = {
    'morning': dict(vendor=1, jog=4, dog=2, yoga=5, surf=3),
    'day': dict(vendor=1, sun=8, swim=4, volley=4, frisbee=2, paddle=2, kids=3, queue=3),
    'sunset': dict(vendor=1, watch=7, couple=4, photo=2, jog=1),
    'night': dict(fire=5, walk=2),
    'rain': dict(vendor=1, walk=1, jog=1),
    'storm': {},
}


def beach(page, check):
    js = page.evaluate
    check('exclusion zones clear', js('__neon.debug.beachCheck()'), [])
    check('palms on the sand', js('__neon.debug.beachPalms() > 0'))

    def settle(hour, period, open_now, weather='clear'):
        state, people, kiosk = js("""([hour, weather]) => {
            const {debug:d, env, peds} = __neon;
            env.speed = 0;
            d.time(hour);
            env.setWeather(weather);
            env.w.rain = weather === 'storm' ? 1 : weather === 'rain' ? .6 : 0;
            return [d.beachSettle(), d.beachPeople(), peds.beach.kioskOpen()];
        }""", [hour, weather])
        label = f'{hour}:00 {weather}'
        expected = CROWDS[period]
        check(label + ' period and kiosk', [state['period'], kiosk], [period, open_now])
        check(label + ' crowd', dict(Counter(p['type'] for p in people)), expected)
        check(label + ' settled', [state['there'], state['on'], state['leaving']],
              [expected, sum(expected.values()), 0])

    settle(6, 'morning', False)
    settle(7, 'morning', True)
    settle(10, 'day', True)
    # Advance only the crowd at fixed steps so a full service cycle does not
    # require hundreds of software-rendered frames.
    delta = js("""() => {
        const b = __neon.peds.beach, before = b.state();
        for (let i = 0; i < 390; i++) b.update(1/30, i/30, i, () => {});
        const after = b.state();
        return ['hits', 'overNet', 'served'].map(k => after[k] - before[k]);
    }""")
    check('volley hits and returns', delta[0] >= 2 and delta[1] >= 1)
    check('queue serves a customer', delta[2] >= 1)
    js("""() => {
        const g = __neon, k = g.L.beach.kioskSpot;
        g.debug.foot(k.x, 0, k.z);
        g.health = 65;
    }""")
    page.keyboard.press('KeyF')
    check('open Coconut Shack', js('__neon.places.shop'), 'kiosk')
    cash = js('__neon.money')
    page.keyboard.press('Enter')
    check('smoothie costs $6 and heals 20', js('[__neon.money, __neon.health]'), [cash - 6, 85])
    page.keyboard.press('Escape')
    settle(17, 'sunset', True)
    settle(20, 'night', False)
    settle(23, 'night', False)
    page.wait_for_function('__neon.debug.beach().fire')
    check('night fire extinguished by storm', js("""async () => {
        const {env, debug:d} = __neon;
        env.setWeather('storm');
        env.w.rain = 1;
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        return !d.beach().fire;
    }"""))
    settle(12, 'storm', False, 'storm')
    settle(12, 'rain', True, 'rain')
    settle(12, 'day', True)


if __name__ == '__main__':
    run(beach)
