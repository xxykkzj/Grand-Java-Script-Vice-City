# D-006 Tidewell Key · the working waterfront

Agent: codex (astra) · Branch: `agent/codex/D-006-tidewell-design` · [D-003](../archive/reviews/D-003-claude-growth-plan.md) phase 2.1 and the west spoke of 2.2 · Design only

## Summary

- **Give the causeway one stop worth missing a green light for.** From the east, a striped water tank, a row of rooms with boots drying outside, then a view straight down the ways to a half-painted hull. Turn in for the morning auction. Come back to see the night shift light up the quay.
- Keep the Lantern line and its lane graph. Replace **259 m** of railed deck with Main Street on **4.03 ha** of land. One signal, one north landing reserved for Pylon Spur, one working inlet.
- Keep the **existing** Lagoon lift on the west spoke. Solve its water approach with T-042. Keep the Sawgrass road end where it is.
- Send `sailB` round the south shore. Against the proposed outline, the closest simulated centre pass improves from **9.86 to 30.46 m**. The old turn swings much wider than its waypoints suggest.
- **Scale pending D-005.** One or two storeys, 12 m roof limit, one 30 m tank. Hazel keeps her inn on Solano. Tidewell lets rooms by the shift.
- **Class L, aim for +6 calls and +48k triangles or less** in the busiest view, including wildlife. The measured +10% limit on each metric in each Low and High view wins. No new ownership or save fields.
- Freeze the plan after T-054's registry contract. Start art, story and route work together. Make land, deck cuts and water navigation live together.

## 1. What is here today

Survey of `bc7b421`, in metres. Pairs are (x, z), east and south positive. Station **s** increases westwards here, measured from South Cove. I read the source data with Node, used the link geometry functions and replayed the steering part of `aiStep` in memory. The land and its clearance figures below are design calculations. The only renderer figures are historical ones from [I-006](../archive/reviews/I-006-lantern-causeway.md).

| On the ground now | Position | s | What has to survive |
| --- | --- | ---: | --- |
| South Cove → Driftwood Bascule | (505,136) → (40,440) | 0 → 646.13 | 26 m gap, stunt and T-047's evening crossing |
| Future Seashell turn vicinity | (−100,445) | 786.22 | Keep the separate islet at (−110,482) free |
| Lantern vertices 6, 7, 8 | (−320,430), (−440,410), (−560,400) | 1006.73, 1128.38, 1248.80 | Flat, unsignalled, no side exits |
| Lagoon Bascule | (−650,360) | 1347.29 | 22 m gap, two moving leaves |
| East Gate → actual park road end | (−765,310) → (−880,309) | 1472.69 → 1587.69 | Cars turn back here. The park arch at (−880,300) is 9 m north |

**Today the town is water except for a 12 m deck.** `world/links.js` only tests mainland terrain here against the distant headland and park grid (east limit x −725). `onLinkLand` gives footing on the deck. `clampLink` holds a vehicle inside the rails. `roads.js` creates zero-size unlit nodes along the line from Palisade's p0. `lanternCauseway.js` builds three chunks. The whole town site belongs to the middle one.

**Navigation before fill.** I sampled cell centres strictly inside the proposed polygon using `game/nav.js` origins and spacings. Counts are geometric masks before solids, depth and pathfinding. They give a regression check even if the grids go lazy.

| Mode | Current bounds x / z | Cells inside | What covers them today |
| --- | --- | ---: | --- |
| Drive, 3 m | −1092…840 / −160…462 | 3,604 | 281 in the link road test (4.5 m half-width) |
| Walk, 2 m | −1086…840 / −156…552 | 10,000 | 842 in the deck strip (6 m) |
| Boat and airboat, 4 m each | −1460…1040 / −660…860 | 2,488 each | 307 excluded by the padded deck (8.5 m). The rest need a new land mask |

**Water traffic.** `vehicles/boatmodels.js` has four loops. The ferry stays north (z −278…−214), the fisher west (x −1180…−1122), `sailA` east (western waypoint −250,300). Keep all three. The park slalom ends at (−792,504), its lagoon mouth channel at (−748,360). The current dolphin leg (−725,450) → (−735,340) crosses the western approach. T-042 owns the correction. Keep the story water markers (−470,252) and (−339,246) accessible.

## 2. The town plan

**Draw the shore first.** Use D-003's rectangle x −585…−305, z 338…492 for the region bound. Trace this seawall clockwise, closing back to the first point. The notch is navigable water, open north to Starboard Marina.

```text
(−585,370) (−553,338) (−536,338) (−536,366) (−504,366) (−504,338)
(−338,338) (−305,371) (−305,463) (−334,492) (−554,492) (−585,461)
```

That gives 40,266.5 m² at y 0, water at −0.6. Cut granite on the working edge, timber fenders and green lights at the two inlet corners, riprap below the south walk. Keep a 4 m clear walk round the quay, locally narrowing to 3 m behind the net sheds. The tank should be visible over the roofs from 600 m. From the sea the outline to remember is **two low sawteeth, a missing tooth full of water, then the tank**.

| Place | Footprint or reserve (x / z) | What happens there |
| --- | --- | --- |
| West yard | −570…−542 / 371…389 | Two high tin doors, open repair counter facing south at (−550,392). A striped hull on dry ways at −531…−515 / 371…389 points down the inlet. Leave a path between hull and water. |
| Repair berth | inlet −536…−504 / 338…366 | Flush east wall, ladder at (−504,354), tie up at (−509,354). Keep x −530…−514 clear right through the mouth. Repair the active boat here, with the same action on touch. |
| Fish exchange | −498…−456 / 354…382 | Double sawtooth roof, ice counter on the south face at (−474,385), auction shutters to the north. Two 12 × 8 m net sheds in −497…−461 / 343…351, with a gap down to the quay. |
| North gate | (−400,345) → (−440,410) | Keep 10 m either side of this line free for Market Road and the spur. At first a turning head and a sign to the auction. |
| Tank square | centre (−356,387), 16 × 16 m base | A green enamel tank with a cream tide mark and one amber blink. Enter at (−356,398), step onto a guarded south lookout at y 18. Keep the gallery outside the tank collider. |
| Shift rooms | −550…−466 / 425…447 | Four paired clapboard houses, each 17 × 14 m on a 21 × 22 m plot. Front stoops face Main. Back doors open to the wash lines, then the public waterfront. |
| **First Light Motor Court** | wings −421…−381 and −371…−331 / 461…475 | Ten 4 m bays per floor per wing. A lit breezeway between them leads to the sea. Office at (−401,458), off-road parking to the north, short-stay counter and no purchasable room. |
| Burger window | −344…−328 / 389…401 | A boiler-shaped awning on the east approach. Drive in from the forecourt, collect at (−336,404), leave by the other cut. Keep queuing cars off Main. |

**Hazel stays put.** `world/key.js` places Moonlite Motor Inn at (−1042,−118), 52 × 30 m, two floors on Solano Key. `layout.js` owns `motel` and Room 7. `game/story2.js` separately pins the lot and inn target at (−1012,−129) and the sign at (−1011.5,−101.5). [Cut and Run, Vacancy Sign and Pretzel Express](../../STORY.md) depend on them. Keep the Night Owl rate and those destinations intact. Use `twCourt` here with a wake-at-dawn option for the market.

## 3. How the road comes ashore

**Keep one centreline.** Its shore crossings are s 991.69 (−305,431.02) and 1276.16 (−585,388.89). The gates sit just inland at vertices 6 and 8. Put the east name pylons 9 m either side of the line, with the warp point on the north pavement clear of the pylon. Keep the tower visible from the east gate and the hull visible from the west.

1. **Decide dry ground once.** Use signed distance to the polygon, negative inside, including the notch. In `wetTable` keep the existing tests for other shores. For Tidewell require **all three** samples at lat −6, 0, +6 to be more than 5 m inland. The existing any-sample shortcut would drop a rail early at the oblique west landing. At 1 m steps this passes s 998…1268. The existing ±6 m dilation of wet samples leaves s **1004…1262** dry, with half-cell joins at **1003.5 and 1262.5**. Make this data available before first use of `wet`, `wetR` and the four nav caches.
2. **Cut the model too.** `buildLantern` cuts plain runs at arches and lifts only. Subtract that dry interval before placing deck segments, bents, bend caps at 6–8, lamp posts and far lamp boxes. End the parapets cleanly. Preserve lamp parity elsewhere. Match the existing asphalt top +0.02, kerb +0.16 and paint height, mitre the bends and taper the 1 m walks to 3 m. One owner per surface, including the short wet tails on land. Preserve wet reflections and lamp coverage at both seams.
3. **Give the town the edges.** Keep `onLinkRoad`, lane offsets ±2.2 m and half-road 5 m. After a non-null wet clamp takes priority, dispatch local ground in `clampToWorld` before the Halcyon strait and Solano fallbacks. Otherwise an unrailed walker at x −440 can snap north to z 44…62. Likewise scope the strait shortcut in `footprintsOnRoad` to the actual span so it tests Tidewell props. Give dry Main its own zone before OPEN WATER. Paint shore, streets, labels and icons in that order on both maps.
4. **One traffic light.** Reuse vertex 7, give it real junction extents (start at 8 m half-extents), four stop bars and two marked crossings. Reuse the 30 s cycle and signal batches. Run Market Road straight north to (−440,384), then bend to (−400,352) and the reserved gate. Reserve the whole bent alignment too. This keeps the incoming edge vertical for `roads.js`'s horizontal test. Give the turning head room inland, hold the final 7 m for 2.2. Reserve the earlier plan's spur via (−360,250), (−322,150) to (−318,53) for coordination with D-007.
5. **A way back without reversing.** South from the light to (−440,450), east to (−360,450), north to Main at (−360,423.33). Split the graph edge here without renumbering the link vertices. Give this return a yield line. Local streets are 8 m wide. Turn into the court bays at z 457 from this loop. Keep parking out of the breezeway and office approach. Give the yard a kerb cut at x −540 and a loading bay south of the exchange. GPS uses the local road strips including the diagonal, with short walk tails to counters. Through traffic stays on Main, pedestrians use stoops, crossings and the quay. No drive cells needed south of z 462.

**The west spoke, phase 2.2.** Keep the 339 m from west gate to park road, including the working lift. The first stop is s 1322.29, about 60 m beyond the dry join. The driver call starts at s 1282.29. Keep the whole run from the west gate free of bays, signals and A11 kiosks. Retain gates 1330.29 / 1364.29, hinges 1336.29 / 1358.29 and far stop 1372.29. Keep the horn, boat priority, breakaway arms, green 8–25° cue and Driftwood-only stunt award. I-006's stop-line coordinates near the hinges are unsuitable for placing traffic.

**Approach by water.** From the lagoon mouth follow (−748,360) → (−700,390) → (−666,397) → (−650,360) → (−634,323), then turn east in the basin to the yard. This brings a boat across the deck nearly square. Reserve 18 m along the approach, narrowing to **15 m** through the raised leaves (3.5 m excluded at each end). Aim for ≥1.7 m depth on the centre track. Reconcile with T-042's surveyed channel first. GPS may plan with `always` open. Actual passage waits for lift >0.92. Keep the approach clear of moorings, test an airboat and runabout both ways and check the dolphin turn separately. No extra bridge or park road.

**Water and exits.** Use the same perimeter for `onLand`, `islandDist`, `nearestLand`, bed, depth, shore push and both boat grids. The inlet must stay wet all the way in. Return zero depth on fill even where the rocky shelf profile would give water. Count only real decks in `onDeck`. Fit ladder gaps on both inlet walls, at (−462,338), (−305,405), (−376,492), (−520,492) and (−585,432). Keep T-042's pier exits and swim corridor. Probe falls either side of each join, and at the open lift. A swimmer must reach a ladder before the 150/205 m current limits intervene.

### The sailboat seen from the washing lines

| `ROUTES.sailB`, closed back to first | Waypoints |
| --- | --- |
| Current | (−630,282) → (−520,318) → (−405,318) → (−520,290) |
| Proposed | (−550,530) → (−320,530) → (−285,564) → (−320,598) → (−550,598) → (−585,564) |

The 9 × 2.9 m boat draws 0.5 m. At 3.6 m/s and a 0.12 rad/s turn cap its minimum steady turn radius is 30 m. It advances waypoints at 25 m. Five laps from rest **each at 20, 30 and 60 Hz**, first-leg heading, no player ahead, gave these bounds across runs.

- Today the turn near (−556,329) brings the centre within 9.86 m of the proposed north-west corner. Even the existing deck comes within 24.46 m of the centre, measured to its 6 m edge.
- South loop centres stay in x −579.3…−290.7, z 522.4…605.6. Minimum shore distance 30.46 m, **over 25.7 m after a 4.73 m hull radius**. Deck edge ≥95.4 m away. `seaPull.over` stays below −34 m against the 640 m capsule, inside the −12 m boat-grid cutoff. No change to sea limits. No new solids south of the walk.
- This tests steering against the outline. Before acceptance replay all four loops against actual solids and bathymetry, including slowdown behind a player and the closing leg. Require ≥10 m hull clearance, depth above draft with margin and no unintended lift calls. The south loop leaves the future spur and the two mission markers alone.

## 4. Scale, night and cost

**Provisional until I-005 and D-005.** The board has the audit to do and the standard blocked. Use a 1.8 m courier, 2.25 m doors, 3.3 m floor pitch and 0.16 m kerbs. Houses have one storey and 4.8 m ridges, net sheds 4 m. Two-storey court eaves at 6.6 m, roof and sign ≤9 m. Give the market and yard one double-height 6.6 m hall each, 5 m loading doors, 9–11 m ridges. Everything including vents ≤12 m except the **30 m** tower including beacon. Check the courier in the doorway and a truck in the bay before repeating a model. Hold production models for the scale decision.

**Night belongs to the next shift.** Sodium amber pools every 30–35 m on streets, infill at bends and joins so no road sample is over 20 m from a pool. Green fishing lights run from the inlet to the auction shutters. Use baked pools, lit windows, one glow batch and neon only on the gates, venues and tank. Reuse the far lights. A dark south horizon keeps Solano the brightest cluster.

**Two different limits.** D-003 class L permits 10 calls, 160k triangles, 9 MB unique geometry and 200 ms desktop build. I-006 measured Low 66–120 calls / 573–964k triangles and High 72–128 / 588–1,020k on the earlier loop. At those minima even **+7 calls** fails Low. These are sizing references, never a substitute for the same camera on the parent build.

| Increment at peak visibility | Calls | Triangles |
| --- | ---: | ---: |
| One merged solid including shore, road, quay and all buildings | 1 | 32,000 |
| Emissive geometry including lettering, one glow set | 2 | 4,000 |
| Three nearby species, instanced separately | 3 | 8,000 |
| Shared signal, props, far boxes and transition allowance | 0 extra | 4,000 |
| **Target, counting overlap** | **6** | **48,000** |

- At 36 B per vertex, even 48k unindexed triangles once each cost 5.184 MB before rig attributes. Aim ≤6 MB unique geometry, roughly another 6 MB on GPU, ≤0.25 MB new light-map data, no building textures. Retained nav growth **0 cells** with current bounds (3 B per cell and one shared 20 B per largest-grid cell). Record heap and temporary build peaks separately.
- Start at 240/270 m from the region rectangle, fade over the last 30 m. Check `VIEW.far` on both tiers. Bridge, crown and west-wall are only 280, 290 and about 271 m away. Cap the effective cutoff if needed. Fold the tank, roofline and seawall into the shared silhouette. Today's `districts.extra` creates a separate mesh. Count any extra call until T-054 actually batches it. Cull fauna before the fade. Keep pure data and collision ready ahead of T-039's sliced detail build.
- Measure all existing `tests/viewperf.py` views plus eye → target at the east gate (−320,3,430) → (−440,4,410), auction (−474,2,395) → (−474,4,370), off Lagoon (−666,3,397) → (−550,6,390), south sea (−445,3,548) → (−356,20,387) and tower (−356,19.6,396) → (−550,3,400). Freeze focus at eye x,z, use noon, sunset and rainy night, closed/open bridge and both directions of the fade. Capture **before** activation.
- Per view and tier allow at most the smaller of the target and **floor(0.10 × that view's baseline)** separately for calls and triangles. Count new visible traffic and effects too. If tight, cull distant animals, split visibility by shore and reduce detail, then retest. Gate each change and phase total. Review cumulative R-001 savings with the lead. Report `debug.mem()` at boot and after visiting all districts, `debug.bootTimes()`, and HTML delta. This review changes the 3,228,537-byte bundle by **0 B**.

## 5. Reasons to stop

### Story kit · the auction tape

Rudy's old friend **Kit Keel** (`KIT`, `twYard`) paints boats by ear. **Dot Pike** (`DOT`, `twMarket`) calls the auction at double speed. The court doubles as the night shift's message desk. Use the [Palisade P6](../collab/briefs/PALISADE.md) data pattern with cast, landmarks from the plan, giver stars at the counters, jobs, pass cards, barks before and after, and a short theme brief. Open the local arc after Rudy and Marisol's `bay_dash`. Keep the main beat first in a side chain so existing story indices survive.

| Beat and giver | Steps in play | Pay and pass card |
| --- | --- | --- |
| **A · Reels on Wheels** · Rudy at `bait` | Pick up Kit's old launch recording → follow the road to the yard → photograph the hull name from the inlet head → play the tape at the market. It's Dot auctioning Rudy's first boat to Rudy. | $900 · SOLD TO THE CAPTAIN |
| **B · Wake-Up Call** · Dot | Take the auction cassette to the court desk → wait for dawn → bring the right tape back via the burger window. Checkpoint after the wait. The guests have been waking to bids for ice. | $500 · GOING ONCE, SLEEPING TWICE |
| **C · A Fresh Coat** · Kit | Collect the colour card at the market → photograph the green tide mark from the court → visit Kit to unveil the painted hull. Leave a parcel for the phase 2.3 Night Market. | $700 · SHIPSHAPE IN SEA GREEN |

Kit at the counter — “Pick a colour. If you say ocean blue, point to the bit you mean.”

Dot after the job — “I sold three alarm clocks before I found the volume knob.”

Theme — brushed snare, hollow tub bass and two struck bottles answering the auction cadence. Leave space for Rudy's bell. No liner, ownership, permanent repaint or new radio system required. Keep mission photographs independent of album completion. Bind each visit to its own reachable outdoor counter and offer keyboard and touch actions.

### Wildlife kit · three small casts

Follow P2's local +Z rigs, named pivots, spread wings, vertex colours and `aPart` / `aPivot`. One instanced draw per nearby species, matrix plus `aAct` per animal. Suspend simulation beyond the detailed district. Keep the eight behaviours below repeatable without a mission.

| Rig and maximum live count | Home and escape | Album actions and time |
| --- | --- | --- |
| 2 brown pelicans, reuse Sawgrass rig ≤1,200 tris each | Green piles at (−535,344) and (−505,344). Rise north over the inlet when crowded, return after a quiet spell. | `pile` any, `preen` day, `lift` any |
| 4 black skimmers, ≤800 each | Run parallel to the wash lines at z 498. Bank out to z 510 away from boats, settle on the outer rocks. | `skim` day, `bank` dusk, `roost` any |
| 4 hermit crabs, ≤500 each | Shells by the market's east steps (−451,346). Wave a claw, tuck and retreat into gaps under the boards. | `wave` day, `hide` any |

**T-026 pattern.** Five camera pins, eight animal pages above and four views below. Give sightings chapter `Tidewell`, distinct `tw_` IDs and place tags. Use the existing zoom, framing, obstruction, time, thumbnail and reward checks. Aim points for sights sit just in front of solids. Keep the sight lines clear of rail posts and signs.

| Pin (x,z), ground unless shown | Shot |
| --- | --- |
| Inlet head (−520,367) | **On the Ways** · face south to the hull bow (−520,3,370.5), any time. Turn north for the pilings. |
| Auction steps (−451,350) | Crabs below the shutters. Leave 4 m for the photographer to back away. |
| South wash (−480,488) | **Last Load** · look west along the waterfront to (−550,2,488) at sunset. Wait-for-sunset/night seat, skimmers offshore. |
| Court breezeway (−376,457) | **Night Shift** · look north-east to the tank at (−356,24,396) at night. |
| Tower gallery (−356,396), y 18 | **Opening Time** · look west towards the Lagoon towers (−650,12,360), any time, either leaf state. |

Use `game/park.js`'s actual chapter filter, calendar and per-chapter reward logic. Generalise the hard-coded Palisade caption, controls and map hint. B / L and matching touch buttons on foot, preserve the driver horn. Pay $300 per new page, then $1,500 and **Early Riser** once. Keep the other chapters' prizes independent. The planned 20 + 12 + 12 pages fit the 80-entry album reader. Register the new jobs in the same `SIDE_JOBS` list that the save cleaner reads. Keep schema 7 unchanged on this base. Any later persistent berth or paint choice needs its own version bump and migration.

## 6. Board slices in landing order

Suggested IDs. S is a focused change, M one feature, L a cross-system integration. Paths under `src/` unless rooted at `docs/`, `tests/` or the repository root. Within a wave file claims are disjoint. Finish the preceding wave before sharing files again. Resolve T-039 and T-054 first, take T-042's landing and channel data, and book the Lantern files clear of A11 and T-047. The board currently calls the future registry `region.js`. Follow its landed name.

| Wave / ID | Size · member | Files claimed | Delivery |
| --- | --- | --- | --- |
| 0 · TW1 | M · codex astra | `world/tidewell.js`, `docs/collab/briefs/TIDEWELL.md`, `tests/viewperf.py` | Freeze pure REGION, polygon, signed distance, stations, streets, anchors, budgets and cameras. Capture baselines. No activation. |
| 1 · TW2 | L · antigravity | `world/tidewellModels.js`, `world/tidewellFronts.js` | Yard, exchange, tank, houses, court, window, quay, gateway and lamp kit after D-005. Return solid, neon, colliders, glows and named anchors in local metres. |
| 1 · TW3 | S · antigravity | `world/tidewellFaunaModels.js` | Reuse pelican, supply two new rigs and pivot samples. |
| 1 · TW4 | M · codex astra | `game/tidewellStory.js`, `STORY.md` | P6-style cast, three jobs, landmarks, lines and theme brief. Data only. |
| 1 · TW5 | S · codex sol | `vehicles/boatmodels.js`, `tests/tidewellboats.py` | Move sailB first. Test the swept hull and the other routes against TW1. |
| 2 · TW6 | M · codex sol | `world/tidewellWorld.js`, `tests/tidewellmodels.py` | Build and dispose the town off-line, merge static geometry, publish colliders, fixtures and silhouette. Match TW1's joins. |
| 2 · TW7 | M · codex sol | `actors/tidewellFauna.js`, `game/tidewellAlbum.js` | Behaviour, sightings, pin and page data, chapter rewards. No shared hooks yet. |
| 3 · TW8 | L · codex sol | `world/region.js`, `world/links.js`, `world/lanternCauseway.js`, `world/layout.js`, `world/sea.js`, `world/roads.js`, `game/nav.js`, `player/swim.js`, `app/debug.js`, `tests/tidewelltest.py` | Activate once through T-054. Cut deck, apply land, sea and road masks, connect lanes and light, verify both landings, Lagoon and swim exits. Use registry map and boot hooks. |
| 4 · TW9 | M · codex sol | `game/tidewell.js`, `game/places.js`, `game/venues.js`, `vehicles/boats.js`, `main.js`, `app/loop.js`, `app/hints.js`, `tests/tidewellplay.py` | Counters, repair, food, wake time, gallery return, seat and wildlife lifecycle. |
| 5 · TW10 | M · codex sol | `game/park.js`, `ui/bigmap.js`, `ui/hud.js`, `tests/tidewellfauna.py` | Wire camera and album, maps, names and touch. Test all pages and escapes. |
| 5 · TW11 | M · codex sol | `game/story.js`, `game/story2.js`, `game/jobs2.js`, `game/missions.js`, `tests/tidewellstory.py` | Wire TW4 after T-027. Verify visits, photos, restart and reload. |
| 6 · TW12 | M · codex astra | `i18n/zh.js`, `README.md`, `tests/README.md`, `docs/reviews/TW12-tidewell-acceptance.md` | Extract and review strings including Tidewell 岛, publish the local test list and audit the integrated district against TW1. |

**Acceptance for the lead**

- Build, boot without page errors, warp to the east pavement, probe signed distance on the slip, inside the inlet and outside both joins. `debug.footprints()`, `propsOnRoad()`, `doorCheck()`, `beachCheck()` and `parkedCheck().bad` all return `[]`.
- Run smoke, beach, cheat, savetest, parktest, navtest, lanterntest, palisadefauna and the new tests. Check driving from spawn, bus and sedan both directions, pedestrian crossing, walk to each door, boat GPS to the berth and queue release **after** warning. Check an old vehicle save on the former deck and a boat save under the fill returns to safe water.
- Every animal flees without damage. Test all 12 shots through the camera, wrong hour, wrong chapter, obstruction, repeat rewards, export and reload. Check both control schemes and both locales with i18ntest, smoke and savetest. Keep `EVENTS_ON = false`. Attach the §4 comparisons before phase 2.2.

## 7. Risks and questions

1. **Owner · How much of the yard opens on day one?** Recommend repair plus the story hull. A persistent paint shop needs a separate ownership decision. Is the working gallery worth the extra access and collision tests?
2. **Lead · Who finishes the lift?** Prefer T-042's channel and exits with TW8 verifying both. Keep A11's two stops east of the fill, outside the Seashell junction reserve. Resolve the north spur's bridge clearance and alignment with D-007 before fixing its piers.
3. **Owner · Is First Light the right stop for dawn?** Recommend a public alarm clock here and Hazel's night rate on Solano. Confirm the provisional dimensions after I-005 and D-005.
4. **Lead · Registry and cost.** Confirm that T-054 exposes map, lighting, boot and shared silhouette hooks. If any are missing, extend the claims before TW8. Recheck the far views after A11. Cut detail first if their remaining allowance is smaller.

## Lead's decisions

*Decided 2026-12-20 by the lead; the owner can overrule 1 and 3.* Accepted: a thorough plan. Main Street on the Lantern line, 4 ha of fill, sailB moved round the south (30 m clearance), and 12 slices in waves with disjoint files.

1. **Day one in the yard** (owner's question): the doc's recommendation stands provisionally. Repairs plus the story hull; no persistent paint shop. The working gallery waits.
2. **Who finishes the lift** (lead): T-042 owns the water approach, the channel and the swim exits for both bascules. TW8 verifies them and only cuts the deck. A11 keeps its two stops east of the fill, outside the Seashell junction reserve. The north spur's clearance waits for D-007's T-037 plan.
3. **First Light as the dawn stop** (owner's question): accepted provisionally. A public alarm clock here; Hazel's night rate stays on Solano.
4. **Registry** (lead): T-054 must expose map, lighting, boot and shared silhouette hooks; its board line now says so. TW8 starts only after T-054 and T-042 merge.
5. **Scale:** production models (TW2) wait for D-005, so **I-005 (the scale audit) moves up** in the queue. The provisional sizes in §5 stand for planning.
6. **Board:** one TW line tracks the build: the waves as written, codex sol for wiring, astra for the frame and acceptance, antigravity for models.
