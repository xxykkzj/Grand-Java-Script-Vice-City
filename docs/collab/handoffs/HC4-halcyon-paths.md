# HC4 Halcyon navigation, paths and maps

Codex · `agent/codex/HC4-halcyon-paths` · Ready for integration

## Changes

- `src/game/nav.js` uses HC1's openings, lots and exposed outline for walk routing. Grid links and route smoothing share the same barriers. GPS endpoint snapping respects those barriers. Boat and airboat routes keep a conservative 3 m margin around the new land. The existing drive grid and road graph keep their inputs.
- `src/actors/peds.js` joins each bank's two paths to the existing town sidewalk nodes and welds each loop's repeated junction. Each link runs both ways and uses the existing crowd pool.
- `src/ui/hud.js` paints both banks and their lots under the road and joins the shore outlines on the static minimap layer. The existing HUD zone display uses the new address coverage.
- `src/ui/bigmap.js` shares the minimap land layer, outlines lots in detail and shows nearby copies of the existing zone captions in close views. The registered search anchors and causeway label retain their positions.
- `src/world/addressZones.js` assigns K3/K8 and O3/O5 on the dry banks, preserves O9 on deck and keeps water beneath the arch separate. Region queries include the new Solano land. Consumers use the dry-land predicate at each planned swim-exit approach to detect HC3.

## Verification

- `npm.cmd run build` passed locally. PowerShell blocked `npm.ps1` before it could start the build. The rebuilt HTML is 3,597,818 bytes, up 144 bytes against the checkout. With line endings normalized the increase is 5,904 bytes. The original HTML and README were restored byte for byte.
- With the specified Chrome, `navtest` passed its single grouped result, including 12 route executions and 9,667,602 bytes in retained grid and search buffers. `bigmaptest` passed 70/70, `wheretest` 107/107 and `smoke` 23/23. All five smoke placement probes were empty and all four checks reported zero page errors. Each ran once in sequence.
- Low and High each add 0 WebGL geometry, draw calls and triangles by construction in this branch. The maps use existing 2D canvases and the crowd uses its existing meshes. View performance was not run because HC4 adds no geometry or models. Crowd placement and submitted instance counts with the new land active belong to the integrated measurements.

## Checks for either land state

Run this probe in the page console after opening the full map in a fresh game. It uses water depth at the two swim-exit approaches as an independent indication of whether the land has arrived. The route and path probes depend on that state. The causeway and waterway probes run in both states.

```js
(() => {
  const { debug: d, gps, peds, hud, bigmap, districts } = __neon;
  const failures = [];
  let passed = 0;
  const check = (condition, name) => condition ? ++passed : failures.push(name);
  const banks = [
    { id: 'west', district: 'key', swimX: -440, north: [-440, 39, 'K3'], south: [-472, 66, 'K8'],
      lot: [-448, 16, 22, 20], gap: [-464, -458], railX: -430,
      walks: [[[-483, 41.4], [-477, 39]], [[-483, 64.6], [-474, 67.5]]] },
    { id: 'east', district: 'old', swimX: -340, north: [-340, 39, 'O3'], south: [-322, 66, 'O5'],
      lot: [-354, 16, 20, 20], gap: [-309, -303], railX: -350,
      walks: [[[-286, 41.4], [-303, 39]], [[-286, 65], [-316, 67.5]]] },
  ];
  const depth = (x, z) => d.seaFn(x, z).depth;
  const same = (a, b) => String(a) === String(b);
  const direct = (mode, a, b) => {
    const route = gps.test(mode, ...a, ...b);
    return route.ok && !route.tail && same(route.line, [a, b]);
  };
  const crossesOnlyAtGaps = ({ line }, z) => line.slice(1).every(([bx, bz], i) => {
    const [ax, az] = line[i];
    if (az === bz || (az - z) * (bz - z) > 0) return true;
    const x = ax + (bx - ax) * (z - az) / (bz - az);
    return x < -480 || x > -300 || banks.some(({ gap: [a, b] }) => x > a && x < b);
  });
  const { canvas, OX, OZ } = hud.mapBase;
  const base = canvas.getContext('2d');
  const ctx = document.getElementById('bmc').getContext('2d');
  const orig = ctx.fillRect;
  const view = { ...bigmap.view }, fills = [];
  ctx.fillRect = function (...args) { fills.push(args); return orig.apply(this, args); };
  try {
    Object.assign(bigmap.view, { x: -390, z: 53, k: 2.4 });
    bigmap.redraw();
  } finally {
    ctx.fillRect = orig;
    Object.assign(bigmap.view, view);
    bigmap.redraw();
  }

  check(direct('drive', [-310, 57], [-470, 57]), 'drive line');
  check(direct('walk', [-309, 45], [-471, 45]), 'deck walk fixture');
  check(d.where(-390, 53, { surface: 'deck' }).neighbourhood === 'O9', 'deck address');
  check(d.where(-390, 53, { surface: 'water' }).district === null, 'water below deck');
  for (const mode of ['boat', 'air']) {
    const { cost, x0, z0, cs, w } = districts.entries[0].grid(mode);
    let wet = 0;
    for (let x = -410; x <= -370; x += 4) for (let z = 46; z <= 62; z += 4) {
      if (cost[Math.floor((z - z0) / cs) * w + Math.floor((x - x0) / cs)]) wet++;
    }
    check(wet === 55, `${mode} throat`);
    check(direct(mode, [-390, 80], [-390, 20]) && direct(mode, [-390, 20], [-390, 80]), `${mode} crossings`);
  }
  for (const b of banks) {
    const dry = depth(b.swimX, 10) === 0;
    for (const [x, z, zone] of [b.north, b.south]) {
      const address = d.where(x, z), owner = districts.entries.find(e => e.region.district === b.district);
      check(address.neighbourhood === (dry ? zone : null) && owner.region.zone(x, z) === (dry ? zone : null), zone);
    }
    const [lotX, lotZ, w, h] = b.lot;
    const pixel = base.getImageData(OX + lotX + w / 2, OZ + lotZ + h / 2, 1, 1).data;
    check(same(pixel, dry ? [201, 166, 255, 255] : [13, 20, 64, 255]), `${b.id} minimap lot`);
    check(fills.some(args => same(args, b.lot)) === dry, `${b.id} atlas lot`);
    for (const [start, junction] of b.walks) {
      const origin = peds.node(...start), join = peds.node(...junction);
      const linked = dry && join.adj.filter(e => !e.cross && e.to.adj.some(back => back.to === join)).length === 3;
      check(same([origin.x, origin.z], start) &&
        same([join.x, join.z], junction) === dry && linked === dry, `${b.id} welded walk at ${junction}`);
    }
    if (!dry) continue;
    const x = (b.gap[0] + b.gap[1]) / 2;
    for (const [outside, edge, inside] of [[43, 44, 45], [63, 62, 61]]) {
      check(direct('walk', [x, outside], [x, inside]), `${b.id} open parapet at ${edge}`);
      const walk = gps.test('walk', b.railX, outside, b.railX, inside);
      check(walk.ok && !walk.tail && walk.pts > 2 && crossesOnlyAtGaps(walk, edge), `${b.id} closed parapet at ${edge}`);
    }
  }
  if (failures.length) throw Error(`${passed} passed, ${failures.length} failed: ${failures.join(', ')}`);
  return { passed, failures };
})();
```

## For the dispatcher

- HC3 is absent from this branch. The checks above are supplied for the integrated acceptance run. The new land's shore padding, pavement openings, crowd clearance and map captions have not been verified against the live banks. HC5 still needs to cut the old seawalls and build the visible parapet gaps.
- The five source files match the claim. The test files were outside the claim, so the state-aware probes are in this handoff for HC6. The build temporarily wrote the HTML and README and both copies were restored. No dependency installation or network test was needed.
- The atlas search bounds in `src/world/addresses.js` still describe the original town rectangles. The registered zone queries themselves accept the fill. The current maps and `debug.where()` use those IDs and need no bounds change.
