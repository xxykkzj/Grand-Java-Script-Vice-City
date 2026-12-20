"""District registration, independent of scene order and the address display resolver."""
import json
import subprocess

from common import ROOT
from smoke import run


def regions(page, check):
    # Read the source atlas independently so a stale bundle cannot agree with itself.
    atlas = json.loads(subprocess.check_output([
        'node', '--input-type=module', '-e', """
        import { DISTRICTS, NEIGHBOURHOODS } from './src/world/addresses.js';
        console.log(JSON.stringify(DISTRICTS.map(a => ({
            ...a, children: NEIGHBOURHOODS.filter(n => n.parentId === a.id).map(n => n.id)
        }))));
        """
    ], cwd=ROOT))
    result = page.evaluate("""() => {
        const g = __neon, ds = g.districts, entries = ds.entries;
        const grids = g.gps.navStats().grids;
        const mem = g.debug.mem();
        const rows = entries.map(e => {
            const r = e.region, m = mem.regions[r.district];
            return {
                id: r.id, key: r.district, bounds: r.bounds, anchor: e.map.anchor,
                children: r.neighbourhoods.map(n => n.id),
                ready: !!e.group.parent && !e.steps && !!e.sil.geometry,
                hooks: !!e.zone && !!e.lighting && !!e.grid && !!r.boot &&
                    r.nav.includes('walk') && r.budget.geometryBytes > 0,
                memory: !!m && m.geometryBytes > 0 && m.triangles > 0 && m.calls >= 0,
            };
        });
        const {town, key, park, palisade, lantern} = ds.byName;
        const distances = [town.dist(225, -530), town.dist(225, 640), key.dist(-630, -530),
            park.dist(-465, 350), park.dist(-880, 210), palisade.dist(140, 0), lantern.dist(40, 440)];
        return {rows, distances, inventory: mem.regions, regions: Object.keys(mem.regions), full: g.worldFullyBuilt,
                lazy: JSON.stringify(grids) === JSON.stringify(g.gps.navStats().grids),
                queue: ds.areas.map(e => e.name), order: g.worldBuild.order,
                timings: g.debug.bootTimes().map(t => t.name)};
    }""")
    check('world built', result['full'])
    check('shore, pier, trestle and centreline distances', result['distances'], [380, 380, 380, 300, 0, 320, 0])
    print('Region inventory', json.dumps(result['inventory'], sort_keys=True))
    check('no missing or repeated registrations', sorted(r['id'] for r in result['rows']),
          sorted(a['id'] for a in atlas))
    check('one memory row per key', sorted(result['regions']), sorted(a['district'] for a in atlas))
    check('memory inspection keeps grids lazy', result['lazy'])
    check('progressive detail timings', bool(result['order']) and all(
        name in result['queue'] and 'detail/' + name in result['timings'] for name in result['order']))
    for a in atlas:
        row = next(r for r in result['rows'] if r['id'] == a['id'])
        key = a['district']
        check(key + ' atlas', [row['key'], row['bounds'], row['anchor'], row['children']],
              [key, a['bounds'], a['map']['anchor'], a['children']])
        for prop in ('hooks', 'ready', 'memory'):
            check(key + ' ' + prop, row[prop])

    fade = page.evaluate("""() => {
        const g = __neon, ds = g.districts, entries = ds.entries;
        const old = g.debug.view().far;
        const results = {};
        try {
            g.debug.view(1);
            for (const e of entries) {
                // Sweep exactly the same distances for every shape, including curved links.
                const dist = e.dist, {start, end, show, hide} = e.region.cull;
                const sample = d => {
                    e.dist = () => d;
                    ds.update(g.camera);
                    const sil = e.sil.visible || !!e.overlap?.visible;
                    return [e.group.visible, sil, e.fade.value];
                };
                try {
                    results[e.name] = {margin: hide > show, samples: [sample(hide+1), sample(start-1), sample((start+end)/2),
                        sample((show+hide)/2), sample(hide+1), sample((show+hide)/2)]};
                } finally { e.dist = dist; }
            }
            return {results,
                shader: new Set(entries.map(e => e.sil.material)).size === 1 &&
                    entries.every(e => {
                        e.sil.onBeforeRender();
                        return e.sil.material.uniforms.uFade === e.fade;
                    }),
                independent: new Set(entries.map(e => e.fade)).size === entries.length};
        } finally { g.debug.view(old); ds.update(g.camera); }
    }""")
    check('shared silhouette shader and live fade', fade['shader'])
    check('independent fade uniforms', fade['independent'])
    for name, sweep in fade['results'].items():
        far = [False, True, 1]
        check(name + ' fade and hysteresis', sweep['samples'],
              [far, [True, False, 0], [True, True, .5], [sweep['margin'], True, 1], far, far])


if __name__ == '__main__':
    run(regions)
