"""LC9. Check the week and Tidewell's hours against the registered browser world."""
import subprocess

from common import ROOT
from smoke import run


BUNDLE = """const result = await (await import('esbuild')).build({
    stdin: { contents: `
        export { cityWeek, tidewellOfferOpen } from './src/game/cityWeek.js';
        export { resolveLifeSites, pathSite } from './src/world/lifeSites.js';
    `, resolveDir: process.cwd() },
    bundle: true, write: false, format: 'iife', globalName: 'weekFixture',
});
process.stdout.write(result.outputFiles[0].text);"""


def lifeweek(page, check):
    # The site resolver stays internal. Bundle its public module exports for the
    # fixture so the placement assertions can use the live registered layout.
    bundle = subprocess.run(['node', '--input-type=module', '-e', BUNDLE], cwd=ROOT,
                            capture_output=True, text=True, encoding='utf-8', check=True)
    page.add_script_tag(content=bundle.stdout)
    rows = page.evaluate("""() => {
        const g = __neon, results = [];
        const check = (label, ok) => results.push([label, !!ok]);
        const { cityWeek, tidewellOfferOpen, resolveLifeSites, pathSite } = weekFixture;
        const week = [
            ['towelDay', 6, 8, 'sortSocks'],
            ['crateGuesses', 14, 16, 'warehouseDoor'],
            ['cardSwap', 17, 19, 'lobby'],
            ['firstLight', 5, 7, 'coveredCounter'],
            ['danceStep', 20, 23, 'coveredPairs'],
            ['bigCatch', 18, 20, 'baitDoor'],
            ['tasting', 10, 12, 'canopy'],
        ];
        for (const [i, [id, start, end, cue]] of week.entries()) {
            const day = i + 1;
            const at = (tod, rain = 0, weather = 'clear') => cityWeek({ day, tod, w: { rain }, weather }, true);
            const open = at(start);
            check(id + ' opens and closes on schedule', !at(start - 1/60).window &&
                open.window?.id === id && !at(end).window && open.tomorrow.id === week[day % 7][0]);
            check(id + ' switches to cover in rain', open.windowCue === null &&
                at(start, 0.31, 'rain').windowCue === cue);
            const storm = at(start, 1, 'storm');
            check(id + ' storm rule', i === 0 || i === 2 ? storm.windowCue === cue : storm.window === null);
        }

        const sites = resolveLifeSites(g.L);
        const keys = [['twYard', 'twYard'], ['exchange', 'twMarket'], ['twCourt', 'twCourt'], ['twWindow', 'twWindow']];
        for (const [site, key] of keys) {
            const counter = g.places.byKey(key), { door, regionId, bootName } = sites[site];
            check(key + ' reuses its existing counter', regionId === 'T' && bootName === 'tidewell' &&
                door.x === counter.x && door.z === counter.z && Math.cos(door.yaw) === counter.nz);
        }
        check('four distinct counter positions', new Set(keys.map(([id]) => {
            const { x, z } = sites[id].door;
            return x + '/' + z;
        })).size === keys.length);
        const exchange = sites.exchange;
        check('exchange has separate auction and covered locations', exchange.anchor[1] < exchange.door.z &&
            exchange.coveredCounter.x === exchange.door.x && exchange.coveredCounter.z < exchange.door.z);
        const owner = g.districts.byName.tidewell;
        const group = { parent: owner.group.parent ?? {}, visible: true };
        const entry = { region: owner.region, on: true, group, work: {} };
        const districts = { byName: { tidewell: entry } };
        check('exchange path waits for district detail', pathSite(sites, districts, 'exchange') === null);
        entry.work = null;
        check('exchange path reuses the resolved record', pathSite(sites, districts, 'exchange') === exchange);
        group.visible = false;
        check('exchange path closes when district is hidden', pathSite(sites, districts, 'exchange') === null);

        const slots = Array.from({ length: 24 }, (_, tod) => cityWeek({ day: 4, tod }, true).tidewell.ferry);
        check('ferry has exactly the three LC8 departure hours', slots.filter(h => h !== null).join() === '6,12,18' &&
            slots[6] === 6 && slots[12] === 12 && slots[18] === 18);
        for (const [id, giver, start, end] of [
            ['tw_reels', 'bait', 6, 18], ['tw_wake', 'twMarket', 5, 18], ['tw_coat', 'twYard', 6, 18],
        ]) {
            const job = { id, giver };
            check(id + ' is suppressed outside its shift', !tidewellOfferOpen({ tod: start - 1/60 }, job) &&
                tidewellOfferOpen({ tod: start }, job) && !tidewellOfferOpen({ tod: end }, job));
            check(id + ' runs in rain and is suppressed in a storm',
                tidewellOfferOpen({ tod: 9, weather: 'rain' }, job) && !tidewellOfferOpen({ tod: 9, weather: 'storm' }, job));
        }
        const overnight = cityWeek({ day: 4, tod: 24, weather: 'storm' }, true);
        check('First Light desk stays open overnight', overnight.day === 5 && overnight.tidewell.twCourt);
        check('burger window has a breakfast opening and evening close',
            cityWeek({ day: 4, tod: 6 }, true).tidewell.twWindow &&
            !cityWeek({ day: 4, tod: 22 }, true).tidewell.twWindow);

        g.paused = false;
        g.env.day = 4;
        g.env.tod = 6.1;
        g.env.setWeather('rain');
        g.env.w.rain = 0.6;
        g.life.tick(1 / 60);
        g.life.endFrame();
        const live = g.debug.life();
        check('live Thursday clock uses the covered exchange window',
            live.clock?.window?.site === 'exchange' && live.clock.windowCue === 'coveredCounter' &&
            live.notices.today.text.includes('COVERED COUNTER'));
        return results;
    }""")
    for label, passed in rows:
        check(label, passed)


if __name__ == '__main__':
    run(lifeweek)
