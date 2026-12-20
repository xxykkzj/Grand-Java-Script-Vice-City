"""Halcyon Causeway heights in the Act II story."""
from smoke import run


def midspan(page, check):
    route = page.evaluate("""() => {
        const g = __neon, { debug: d, story } = g;
        d.chapter(4);
        d.job('cat_burglar', 2);
        if (g.cut.active) d.skip();
        const a = story.active, arch = a.pts[0];
        d.foot(arch.x, g.L.surf.at(arch.x, arch.z), arch.z);
        story.update(0);
        const atArch = a.ri;
        const x = -390, z = 47, deckY = g.L.surf.at(x, z);
        const mark = d.jobState().mark;
        d.foot(x, 0, z);
        story.update(0);
        const belowDeck = a.ri;
        d.foot(x, deckY, z);
        story.update(0);
        return { atArch, mark, deckY, belowDeck, onDeck: a.ri };
    }""")
    check('the approach advances to midspan', route['atArch'], 1)
    check('the midspan marker sits on the deck', route['mark'], [-390, route['deckY'], 47])
    check('under the deck does not count', route['belowDeck'], 1)
    check('on the deck advances to the toll gate', route['onDeck'] - route['belowDeck'], 1)

    car = page.evaluate("""() => {
        const g = __neon, { debug: d, story } = g;
        d.chapter(7);
        d.job('ferris_focus', 1);
        if (g.cut.active) d.skip();
        const a = story.active, c = a.car;
        for (let i = 0; i < 1500 && c.x > -390 && !g.busy; i++) {
            const x = c.x + 24;
            d.foot(x, g.L.surf.at(x, c.z), c.z);
            story.update(0.05);
        }
        return { x: c.x, y: c.y, deckY: g.L.surf.at(c.x, c.z) };
    }""")
    check('the convertible reaches midspan', -391 < car['x'] <= -390)
    check('the convertible rides on the deck', car['y'], car['deckY'])


if __name__ == '__main__':
    run(midspan)
