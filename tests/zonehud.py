"""Drive the HUD clock at an address seam while debug.where() stays immediate."""
from smoke import run


def zonehud(page, check):
    samples = page.evaluate("""() => {
        const game = __neon, debug = game.debug;
        const zone = document.getElementById('zone');
        const st = { game, env: game.env, vehicles: game.vehicles, heading: 0, camYaw: 0, blips: [] };
        // Step the real HUD against a frozen world so slow software frames cannot mask jitter.
        game.paused = true;
        let now = performance.now();
        function tick(ms, x, z) {
            if (x !== undefined) debug.foot(x, 1, z);
            st.focus = game.focus();
            st.inVehicle = game.vehicle;
            game.hud.update(0, st, now += ms);
            const raw = debug.where();
            return [raw.neighbourhood, raw.name, zone.textContent];
        }
        const first = tick(0, -50, -70);
        const jitter = Array.from({length: 20}, (_, i) => tick(100, -50, i % 2 ? -62.1 : -61.9));
        const candidate = tick(100, -50, -61.9);
        const early = tick(699);
        const settled = tick(1);

        const shallow = tick(16, -50, -65.9);
        document.querySelector('[data-lang="zh"]').click();
        const chinesePending = [debug.where().name, zone.textContent];
        const deep = tick(16, -50, -66);
        document.querySelector('[data-lang="en"]').click();
        const english = zone.textContent;

        const pier = tick(16, 40, 200);
        const pierEdge = tick(16, 49.1, 200);
        const deck = tick(16, -390, 53);
        game.vehicle = { boat: true, x: -390, y: -0.6, z: 53 };
        const below = tick(16);
        document.querySelector('[data-lang="zh"]').click();
        const chineseWater = [debug.where().name, zone.textContent];
        game.vehicle = null;
        return { first, jitter, candidate, early, settled, shallow, chinesePending,
            deep, english, pier, pierEdge, deck, below, chineseWater };
    }""")

    check('HUD starts from the resolver', samples['first'], ['O1', 'Back Bay', 'BACK BAY'])
    check('debug alternates on each side of the seam', [s[0] for s in samples['jitter']], ['O2', 'O1'] * 10)
    check('HUD holds through two seconds of jitter', [s[2] for s in samples['jitter']], ['BACK BAY'] * 20)
    check('shallow crossing starts a fresh timer', samples['candidate'], ['O2', 'Midtown', 'BACK BAY'])
    check('699 ms of continuous membership holds the old name', samples['early'], ['O2', 'Midtown', 'BACK BAY'])
    check('700 ms of continuous membership switches the HUD', samples['settled'], ['O2', 'Midtown', 'MIDTOWN'])
    check('3.9 m into the other side still holds the old name', samples['shallow'], ['O1', 'Back Bay', 'MIDTOWN'])
    check('language switch translates the displayed name while paused', samples['chinesePending'], ['后湾', '中城区'])
    check('reaching 4 m switches immediately in Chinese', samples['deep'], ['O1', '后湾', '后湾'])
    check('switching back to English restores the HUD casing', samples['english'], 'BACK BAY')
    check('pier uses the resolver name', samples['pier'], ['O7', 'Driftwood Pier', 'DRIFTWOOD PIER'])
    check('dry edge of a deck holds its name across the water seam', samples['pierEdge'], [None, 'Open Water', 'DRIFTWOOD PIER'])
    check('causeway deck uses the crossing name', samples['deck'], ['O9', 'Halcyon Causeway', 'HALCYON CAUSEWAY'])
    check('boat at the same x/z sees water', samples['below'], [None, 'Open Water', 'OPEN WATER'])
    check('open water uses its Chinese alias', samples['chineseWater'], ['开阔水域', '开阔水域'])


if __name__ == '__main__':
    import sys

    sys.stdout.reconfigure(encoding='utf-8')
    run(zonehud)
