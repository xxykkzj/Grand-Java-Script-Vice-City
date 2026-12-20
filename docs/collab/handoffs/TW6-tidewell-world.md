# TW6 Tidewell offline world

Codex · `agent/codex/TW6-tidewell-world`

## Delivery

- `src/world/tidewellWorld.js` assembles TW2's kit around TW1's plots, streets and shore. `buildTidewell({ scene, L })` first yields the district handle with its 51 registered ground colliders and local elevated surfaces. Later slices build the meshes and verify the registered footprints against the kit.
- `tests/tidewellmodels.py` keeps the model-lab checks and adds an offline build in the game page. It measures both render profiles, checks collision and the road joins, and verifies memory before and after disposal and cancellation.
- `docs/collab/handoffs/TW6-tidewell-world.md` records the integration points and measurements.

The handle supplies `group`, `rect`, `zone`, `silBoxes`, `silFade`, `paintMap`, `setLights` and `dispose`. The court balcony and stairs and the tower gallery are registered in its disposable `surfaces` index. The shoreline mesh leaves the inlet open and puts all seven TW1 ladders on the seaward faces. Main takes the exact half-cell join stations, the Lantern asphalt and markings, and the 1 m to 3 m walkway taper. Market Road and the return loop meet its mitred edges.

The two-channel light map bakes amber street pools and green light from both inlet corners to the three auction shutters. The far box windows are dark on every face. The stepped market roof, open slip and 30 m tank are visible in the district silhouette. The body draw carries emissive faces through a vertex attribute, leaving one draw for the repeated quay molds and one for glows. Far overlap costs one more draw.

## Validation

- `npm.cmd run build` passed. The fresh baseline and candidate each produced 3,302,667 bytes with SHA-256 `97AC9FFB348E7AE07E30CC34D235EE281529F74C51F35AEE2042C65841730E61`. HTML growth was 0 B. The dormant module adds zero calls and triangles to the shipped game on both tiers.
- `python tests/tidewellmodels.py` passed 69/69 in local Chrome with SwiftShader, including 49 kit and lab checks and 20 offline checks. Both profiles restored the renderer inventory from 4 geometries and 1 texture to 0/0. The game page's `debug.mem()` returned to its starting geometry, texture and triangle totals, and the original colliders kept their order.
- `python tests/smoke.py` passed 23/23, including all five placement checks and zero page errors.
- `node --test tests/tidewellframe.mjs` passed 3/3.

The isolated render starts at 0 calls and 0 triangles. Low and High submitted the same geometry in the five TW1 views. High uses an antialiased context in this isolated test.

| Offline view | Low calls / triangles | High calls / triangles |
| --- | ---: | ---: |
| East, auction, Lagoon, south and tower | 3 / 22,715 | 3 / 22,715 |
| 600 m approach | 1 / 672 | 1 / 672 |
| South at half fade | 4 / 23,387 | 4 / 23,387 |

The detailed total consists of 21,505 solid and 1,210 emissive triangles, with 35 glow points and 37 quay instances. The renderer inventory measured 2,297,288 unique geometry bytes, 86,240 light-map bytes and zero navigation growth. In the final Chrome run, registration took 4.20 ms and the full build took 88.80 ms across 815 detail yields, with a longest detail step of 12.10 ms. Main's regular spacing measured 32.97–33.00 m in world space. The worst sample across Main, Market Road and the return loop was 17.24 m from an amber pool.

## For the dispatcher

- The owner requested extending `tests/tidewellmodels.py` in place of the new test named on the board. The handoff is the other delivery file. The build temporarily regenerated README and dist, and both were restored byte for byte.
- TW8 owns registry activation, shared ground and elevated surface queries, signal timing, the deck cut, lamp parity beyond the joins, and the combined camera and retreat benchmark with traffic and wildlife. The district's `surfaces` index is available before any mesh is built. Its gallery has no access path in this wave.
- The isolated run measures the D-006 draw and retained resource budgets. It leaves active scene comparisons against TW1, temporary peak heap, floor-device timings and integrated visual review for activation.
- No open design question blocks the offline handoff.
