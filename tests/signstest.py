"""Check the D-008 signs as placed in Old Town and rendered by the game."""
from smoke import run


def signs(page, check):
    report = page.evaluate("""() => {
        const { L, debug, scene } = __neon;
        const sites = L.wayfinding || [];
        const meshes = [];
        scene.traverse(o => { if (o.userData.wayfindingFace) meshes.push(o); });
        const at = (a, x, z) => Math.hypot(a.x - x, a.z - z) < 0.01;
        const bounds = s => [...s.blades.map(b => b.bounds), ...(s.post ? [s.post] : [])];
        const onRoad = b => [b.x0, b.x1].some(x => [b.z0, b.z1].some(z => debug.onRoad(x, z, 0.25)));
        return {
            sites: Object.fromEntries(sites.map(s => [s.id, s])),
            roads: sites.filter(s => bounds(s).some(onRoad)).map(s => s.id),
            floats: sites.filter(s => !L.props.cols.some(c => ({
                post: c.c && c.tag === 'wayfinding post' && at(c, s.x, s.z),
                mast: c.c && c.tag === 'mast' && at(c, s.x, s.z),
                lantern: c.tag === 'northEdge:lantern' && at({ x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2 }, s.x, s.z),
            })[s.host])).map(s => s.id),
            walks: L.beach.walks,
            faces: meshes.map(m => [m.geometry.attributes.position.count / 3, m.material.map.isCanvasTexture]),
            pools: Object.fromEntries(sites.map(s => [s.id, debug.nightLight(s.x, s.z).mapValue])),
            posts: debug.footprints().by['wayfinding post'],
        };
    }""")
    sites = report['sites']
    crossings = [('back-2', -74, -62), ('back-1', -10, 2), ('lumina', 44, 62)]
    check('13 sign sites', set(sites), {'return-west', 'return-centre', 'beach-return',
          *(f'{name}-{side}' for name, _, _ in crossings for side in ('north', 'south')),
          *(f'boardwalk-{i}' for i in range(1, 5))})
    for name, site in sites.items():
        check(f'{name} clears walls, roads, doors, props and beach reserves', site['blocked'], None)
    check('no blade or pole overhangs a road', report['roads'], [])
    check('every sign has a physical support', report['floats'], [])
    check('only six new pole footprints', report['posts'], 6)
    check('English panels render both faces in one atlas mesh', report['faces'], [[52, True]])
    check('every blade clears 2.60 m', all(b['bounds']['y0'] >= 2.60 for s in sites.values() for b in s['blades']))

    def blade(site, label):
        return next(b for b in site['blades'] if b.get('label') == label)

    for name, north_kerb, south_kerb in crossings:
        north, south = sites[f'{name}-north'], sites[f'{name}-south']
        check(f'{name} brackets the west zebra',
              north['z'] < north_kerb < south_kerb < south['z']
              and all(abs(s['x'] + 8.8) < 2.5 for s in (north, south)))
        check(f'{name} points to the beach before and after the crossing',
              blade(north, 'CORAL BEACH')['tip'][2] > north['z'] and blade(south, None)['tip'][2] > south['z'])
        check(f'{name} points to Back Bay before and after the reverse crossing',
              blade(south, 'BACK BAY')['tip'][2] < south['z'] and blade(north, None)['tip'][2] < north['z'])

    west, centre = sites['return-west'], sites['return-centre']
    check('west return sends the courier toward the centre', blade(west, None)['tip'][0] > west['x'])
    check('centre return sends the courier down the west pavement', blade(centre, None)['tip'][2] > centre['z'])
    check('centre return directs beach arrivals west to Back Bay', blade(centre, 'BACK BAY')['tip'][0] < centre['x'])
    for i, walk in enumerate(report['walks'], 1):
        site = sites[f'boardwalk-{i}']
        tip = blade(site, 'CORAL BEACH')['tip']
        check(f'boardwalk mouth {i} points toward sand and leaves the entrance clear',
              site['z'] < tip[2] < walk['z0'] and walk['x'] < tip[0] < site['x']
              and site['post']['x0'] > walk['x'] + 1.7)
    end, mouth = sites['beach-return'], sites['boardwalk-2']
    check('sand and centre mouth point back toward the crossing',
          end['z'] > 78 and blade(end, 'BACK BAY')['tip'][2] < end['z']
          and blade(mouth, 'BACK BAY')['tip'][2] < mouth['z'])
    check('both Back Bay returns and the sand return sit in existing pools',
          all(report['pools'][k] > 0.2 for k in ('return-west', 'return-centre', 'beach-return')))


if __name__ == '__main__':
    run(signs)
