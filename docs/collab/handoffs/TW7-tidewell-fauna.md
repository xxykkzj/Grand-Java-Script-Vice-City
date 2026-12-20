# TW7 · Tidewell wildlife and album

Codex · `agent/codex/TW7-tidewell-fauna`

## Changes

- `src/actors/tidewellFauna.js` adds two pelicans, four skimmers and four hermit crabs. The actors use the TW1 homes and TW3 pose samples. Pelicans lift north, skimmers skim along z 498 and bank out to z 510, and crabs tuck before retreating below the boards. Nearby players and their vehicles interrupt the routes. The animals wait for a quiet spell before returning, resume their cycles and pause outside detail range.
- `src/game/tidewellAlbum.js` adds five pins, eight animal pages, four vistas and the Tidewell chapter rewards. The Vista candidates use the photographer's eye position. Each page pays $300 and the chapter reward is $1,500 plus Early Riser.
- `tests/tidewellfauna.mjs` exercises the actual actor batches and album data without a renderer. The build job discovers standalone `.mjs` tests automatically.
- `docs/collab/handoffs/TW7-tidewell-fauna.md` records local checks and integration points.

## Integration

- TW9 can instantiate `createTidewellFauna(game, world)` after creating the detailed world group. Call `update(dt)` for live simulation and `dispose()` on unload. The actor owns its three dynamic instance batches, geometry and shared material.
- TW10 can merge `fauna.sightable()` and `tidewellVistas(game)` into the shared camera list, then wire `TIDEWELL_CHAPTER` and `TIDEWELL_PHOTO_SPOTS` into the album and map. Animal place tags match the pin IDs. The crab uses TW3's `hermitCrab` species key. The shared camera owns framing, time and obstruction checks. The `Early Riser` badge can guard the completion payout in the existing save data.
- The inlet target sits just north of the hull envelope. Auction Steps is 4 m behind the crab anchor. Keep the western South Wash ray and the upper tank ray from the breezeway clear. The gallery pin is reserved at y 18 and produces no vista candidate. The TW1 tower benchmark camera is independent of the album.

## Local checks

- `node --test tests/tidewellfauna.mjs tests/tidewellframe.mjs` passed 17/17, with 14 TW7 cases and 3 TW1 cases.
- `node tools/i18n-extract.mjs --check` passed 1/1 with 2,544 keys and 142 patterns.
- `npm.cmd run build` passed before and after the offline additions. Both builds were 3,302,667 bytes with SHA-256 `97ac9ffb348e7ae07e30cc34d235ee281529f74c51f35aee2042c65841730e61`. The HTML delta is 0 B and the shipped views have 0 additional calls and 0 additional triangles on both tiers.
- `python -B -u tests/smoke.py` with the installed Chrome and SwiftShader passed 23/23, including all five placement checks and zero page errors.
- The Node batch check counted 3 calls and 3,584 triangles at full local visibility, with 384 for pelicans, 1,584 for skimmers and 1,616 for crabs. That fits the 3 call and 8,000 triangle wildlife allocation for integration.

`python -B -u tests/viewperf.py --views tw-east tw-auction tw-lagoon tw-south tw-tower --seed 19 --warmup 4 --frames 6` completed 10/10 tier and view combinations with Chrome and SwiftShader at 960 × 540. One survey covers the byte-identical baseline and candidate. These are the noon, Lagoon-closed views. Timing is advisory.

| View | Low calls / triangles, before and after | High calls / triangles, before and after | Low JS / p50 / p95 ms | High JS / p50 / p95 ms |
| --- | ---: | ---: | ---: | ---: |
| East | 99.5 / 619,291 | 107 / 659,974 | 5.35 / 515.15 / 599.90 | 6.05 / 321.20 / 418.20 |
| Auction | 103 / 977,341 | 111 / 1,026,616 | 64.00 / 442.40 / 2,036.50 | 6.10 / 360.55 / 1,745.60 |
| Lagoon | 110 / 999,901 | 120 / 1,048,494 | 6.85 / 821.20 / 1,024.30 | 6.95 / 366.65 / 387.90 |
| South | 111 / 991,639 | 119 / 1,039,672 | 4.50 / 769.70 / 788.00 | 5.95 / 339.35 / 387.80 |
| Tower | 98 / 620,274 | 110 / 671,137 | 4.80 / 321.25 / 381.90 | 5.75 / 309.10 / 327.20 |

## For the dispatcher

- TW1 specifies the pile positions and offshore lanes. The local routes provisionally use pile tops at y 1.15, roosts at y 0.10 and z 496 with x at −513, −494, −475 and −456, and gaps within 0.8 m north of the crab homes. Confirm these heights and openings with TW6 geometry when the district is assembled.
- Resolve a reachable Opening Time position with the lead before TW10. If the gallery remains closed, the proposed west-wall eye position starts from ground at (−581, 0, 397), 4 m inside the TW1 shore, facing (−650, 12, 360). Check rails, signs and both bridge states with the built scene before activating a pin. The 12th page needs this decision before chapter completion can be verified in play.
- TW10 owns the 12 live photos, obstruction, time windows, replays, rewards and reload. TW9 owns the lifecycle hook. TW12 owns text extraction after integration.
- Outside the D-006 file claims, this task adds the explicitly requested Node test and this handoff. The build's generated files were temporary.
