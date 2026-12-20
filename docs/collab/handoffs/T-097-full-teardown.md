# T-097 District teardown and return

Codex · `agent/codex/T-097-full-teardown`

## Changes

- `src/world/shadows.js` removes district sources from the pending set, disposes tile indices and instanced stand-ins, and restores tagged sources for the progressive shadow pass. Sources keep their choice of simplified casting geometry.
- `src/core/quality.js` scopes subscriptions to synchronous construction or a generator slice. Unregister removes callbacks from dispatch. Rebind reapplies the current tier once. Global environment and street tree listeners stay active.
- `src/world/keyCity.js` scopes the two calls that create the steam and cherry callbacks. The shared street tree builder runs outside either scope.
- `src/world/districts.js` leaves an empty group for existing gameplay references, restores the original child order, and reconnects quality and shadows after decoding. It drops the town's callbacks over retired buffers and rebinds the Halcyon landing to its new geometry. Both silhouette registrations remain. Return diagnostics are bounded.
- `src/world/districts.js` also archives Tidewell geometry in both the multi-draw and fallback paths. The original material, fade, light controls and batch layout survive. This avoids repeating simulation or environment registrations.
- `tests/memtest.py` checks cold handles, pending sources, proxy counts, subscription counts, and switching tiers while the Key is detached and after it returns. The total heap and backing storage have separate growth limits.

## Measurements

Local Chrome with SwiftShader and installed dependencies. Tests ran serially. No models or geometry content added. The seeded views are part of memtest. No separate viewperf run.

The initial memtest found two heap failures at a provisional 300,000 B limit. Low grew by 709,620 B and High by 315,228 B. Backing storage grew by 175,012 / 175,056 B. The repeated Tidewell builder registered a wet material each time in the environment light's persistent set. Its two 280 × 154 × 2 B light maps account for 172,480 B per circuit. The fix reuses that registration.

The final `npm run build` passed. Tracked HTML 3,689,367 B to local build 3,684,711 B (−4,656 B, including build and checkout differences). Both HTML and README were restored from local copies and verified by SHA-256.

- `python tests/popin.py` passed all 14 turns, with no visibility toggles. The causeway had 14,764 / 1,076 / 2 solid, neon and sign triangles on both tiers.
- `python tests/smoke.py` passed 23/23, including all five placement checks and no page errors.

`python tests/memtest.py --baseline .t097/baseline.html` passed on the one confirming run. Both tiers passed registration, geometry, tier switching and context restore checks. The baseline was a temporary copy of the tracked HTML. Retained bytes are CDP usedSize plus backingStorageSize after GC.

| Tier | Full | Lap 1 | Lap 2 | Total delta | Backing delta |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low | 127,083,126 | 101,371,058 | 101,678,441 | +307,383 | −1 |
| High | 136,085,794 | 106,147,017 | 106,401,348 | +254,331 | +43 |

The 450,000 B total cap replaces 2,000,000 B and leaves 142,617 B above the larger sample. A separate 32,768 B cap catches a single repeated light map even if GC frees unrelated JS. Total growth was 0.30% / 0.24% of lap one. The remaining JS growth is unattributed. Two laps cannot establish a zero leak rate.

Both lap ends had identical scene geometry / texture bytes within each tier (Low 40,515,880 / 19,281,692 and High 44,306,596 / 40,711,964). Quality listeners went from 5 to 2. Low pending casters went from 27 to 19. High tiles went from 350 to 134 and instance proxies from 20 to 17. All counts recovered at the full return checkpoint on both laps.

The 24 seeded comparisons before eviction gave identical pixels, calls and triangles. Both metrics grew 0% in each view against a +10% budget.

| View | Low before = after, calls / triangles | High before = after, calls / triangles |
| --- | ---: | ---: |
| lagoon | 73 / 650571 | 85 / 705432 |
| driftwood | 59 / 362364 | 67 / 410445 |
| cove | 58 / 435942 | 72 / 496349 |
| marsh | 78 / 668022 | 96 / 803512 |
| hill | 64 / 469084 | 82 / 585491 |
| street | 80 / 662268 | 111 / 762113 |
| bridge | 109 / 562004 | 122 / 638628 |
| rain | 85 / 664476 | 129 / 792636 |
| quiet | 82 / 662556 | 114 / 770860 |
| key-east | 113 / 915004 | 142 / 1032856 |
| crown | 106 / 896222 | 120 / 971196 |
| west-wall | 112 / 888762 | 134 / 958927 |

## For the dispatcher

- The local tracking ref advanced during the task. No fetch, integration, commit or remote operation was performed by this agent.
- The two changed calls in `src/world/keyCity.js` are the only source edits outside the four listed files. Both callbacks register before district registration. Scoping the entire Key build would also disable street trees on the other shore.
- The brief missed the environment material registry and the Halcyon callbacks over retired geometry. Neither module needs modification.
- A cold entry retains simulation state, reversible mesh slots, shared resources, compressed streams and inactive listener recipes for the stable group. Eviction still requires browser compression streams. CDP measures JS and backing storage, excluding driver and native image memory.
- The tests check the first frame after a hold. A jump detected during culling can still draw during the cover's fade-in because `src/app/loop.js` samples loading before culling. Open question for integration — can both draw paths check the live hold after culling? Physical device frame times and arrival latency remain unmeasured.
