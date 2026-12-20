# Tidewell Key · waves 1–6

**Wave 0 is dormant.** [The frame](../../../src/world/tidewell.js) exports
`TIDEWELL`, `TIDEWELL_REGION`, `TIDEWELL_POLYGON` and `tidewellSD(x,z)`.
Use these for offline work. TW8 alone brings the land, deck cut, routes and
district online together, after T-054 and T-042 land. Follow the
[decisions and file split in D-006](../../archive/reviews/D-006-codex-tidewell-key.md)
and the [registry contract](../handoffs/T-054-region-registry.md).
Finish each wave before sharing its files again.

From the east, the enamel tank rises behind boots drying outside the shift rooms.
From the west, look down the ways to the half-painted hull. The morning auction
and the night shift give the same quay two different lives.

## Coordinates and boundaries

Pairs are world metres east and south. Plot arrays give x min/max then z min/max.
`rect` serves distance culling and `region.bounds` serves search. Ground follows
the **clockwise 40,266.5 m² polygon** at y 0. Distance is negative on fill,
zero on the wall and positive in the sea at y −0.6. The slip stays open north,
including x −530…−514 through the mouth. Keep the repair tie at (−509,354)
and the east ladder at (−504,354) clear. Keep story water at (−470,252)
and (−339,246) reachable. Preserve the Seashell turn and both A11 stops east
of town. Leave the Sawgrass road end at (−880,309).

## Wave 1 · independent kits

- **TW2** builds local-metre solids, neon, colliders, glow points and named
  anchors in `tidewellModels.js` and `tidewellFronts.js`. Use the plot envelopes
  and exterior approaches in the frame. Face the repair doors and ice counter
  south, auction shutters north. Keep a path behind the dry hull. Fit two
  12 × 8 m net sheds with a gap, a 4 m quay walk (3 m behind sheds), granite
  working edge, timber fenders, green corners and south riprap. Leave ladder gaps.
  Four 17 × 14 m paired houses face Main on 21 × 22 m plots. Each court wing
  has ten 4 m bays per floor. Keep the centre passage, office path, burger
  queue and both forecourt cuts off the through lanes.
- Check one model beside the 1.80 m courier and one truck in a bay. Use
  2.10–2.20 m door leaves, 2.40 m surrounds, 3.2–3.4 m floor pitch,
  eaves ≥3 m and canopy clearance ≥2.6 m. Sheds 4 m, houses 4.8 m,
  court eaves 6.6 m and sign ≤9 m. Double-height halls have 5 m loading
  doors and 9–11 m ridges. Cap vents and roofs at 12 m. Only the 30 m tank
  breaks that line, with a cream tide stripe and an amber blink. Reserve
  its south gallery and sight line. **No gallery access yet.**
- **TW3** supplies local +Z rigs with pivots and action samples. Reuse two
  brown pelicans (≤1,200 triangles each), add four black skimmers (≤800)
  and four hermit crabs (≤500). One instanced draw per species, vertex
  colours, aPart/aPivot and per-instance aAct.
- **TW4** prepares cast, landmarks, jobs, barks, pass cards and auction
  rhythm in `tidewellStory.js` and STORY.md. Rudy at bait sends the recording
  to Kit Keel at twYard and Dot Pike at twMarket. Reels on Wheels pays $900,
  Wake-Up Call $500 and A Fresh Coat $700. Checkpoint after the dawn wait.
  Leave the parcel for Night Market. Keep mission photos independent of the album.
- **TW5** moves only sailB to `water.sailB` first. In tidewellboats replay all
  four loops, closing legs and player slowdown at 20/30/60 Hz for five laps.
  Check swept hull ≥10 m clear, draft plus margin and no stray lift calls.
  Repeat against built solids and bed at activation. Preserve the dolphin turn.

## Wave 2 · assemble offline

**TW6** supplies a disposable sliced build in `tidewellWorld.js` and checks
in tidewellmodels. Register collision before the first yield, then yield
bounded detail work. Return group, rect, zone, silBoxes, paintMap, setLights
and optional attach(game). Merge static surfaces, instance repeats. From
600 m keep two sawteeth, the inlet gap and the tank legible. Bake amber pools
every 30–35 m, fill bends and seams so no street sample is over 20 m from a
pool. Lead green lamps to the shutters and keep the southern horizon dark.

**TW7** keeps behaviour, sightings and rewards local. Use the frame's homes,
fly pelicans north, bank skimmers out to z 510 and tuck crabs below the boards.
All flee safely, repeat and sleep beyond detail range. Prepare eight actions
(pile/preen/lift, skim/bank/roost, wave/hide) and five pins. Protect the hull
shot from inletHead, crab framing at auctionSteps, sunset at southWash and
night tank from breezeway. The gallery pin at y 18 is reserved. Before TW10
agree a reachable viewpoint for Opening Time with the lead if access still waits.
Keep the tower benchmark independent of that decision.

## Wave 3 · TW8, single activation

1. Add the phase 2 T and T1–T5 address rows and register
   `district('tidewell', 'L', TIDEWELL_REGION.cull, boot)` in region.js.
   Boot imports the builder and returns `ctx.sliced(buildTidewell(ctx))`.
   Arrange the addresses.js claim and registry test updates first. The atlas
   uses 潮井岛 and retains Tidewell 岛 as an alias. Reuse the four lazy grids.
   Install masks before first wet/wetR or nav access. Paint land before streets,
   then names and icons on both maps. Resolve dry Main ahead of open water.
2. Keep the Lantern line and graph IDs. At each integer station require **all**
   lateral samples −6, 0, +6 to have distance <−5 m for Tidewell. Preserve
   other shore rules. Raw dry 998…1268 becomes 1004…1262 after ±6 m wet
   dilation. Cut **1003.5…1262.5** from plain deck, bents, caps 6–8, rails,
   lamps and far boxes. Leave short deck tails across the actual shoreline
   at 991.69 and 1276.16. Each seam has one surface owner. Match asphalt
   +0.02, kerbs +0.16, paint, reflections and lamp parity. Mitre bends,
   taper walks from 1 to 3 m. Pylons ±9 m at v6, warp on the north walk.
3. Wet clamp wins, then local ground before the strait and Solano fallbacks.
   Scope the strait placement shortcut to its span. Share the shore with
   land, bed, zero depth on fill, shore push, swim and both boat grids.
   Count real decks only. Preserve Main's ±2.2 m lanes and 5 m half-road.
   Signal v7 on the existing 30 s cycle, 8 m half-extents, four stop bars
   and two crossings. Route 8 m Market Road north then diagonally to the
   turning head. Keep ±10 m clear along both chord and bend. Hold the last
   7 m and spur for D-007/T-037. Split the eastern edge for the yielding
   return loop. Keep the yard cut, market loading and z 457 bays off Main.
   Include diagonal GPS strips and short walks to counters. No drive extension
   south of z 462.
4. Preserve [T-042](../../archive/handoffs/T-042-swim-exits.md). The two sides
   at s 1080 and 1210 land inside fill. Retire these four together from the
   ladder mesh and climb query at the cut. Keep the other 29, including both
   sides at Lagoon s 1325.29 and 1369.29. Add the seven wall exits in
   `water.ladders`. Keep 40 m shelter beyond each parapet. Test drops on both
   sides of both joins and at open leaves, touch climbs, dry landings and
   exits before the 150/205 m current limits. Coordinate lanterntest coverage.
5. Keep the west gate to park run clear of bays, signals and kiosks. The
   driver call starts at 1282.29, first stop at 1322.29. Preserve both
   hinges, gates, horn, boat priority, breakaway arms and 8–25° cue.
   Only Driftwood awards the stunt. Follow the existing 18 m park mouth
   to (−748,360). The connecting bends in `water.approach` are a reservation.
   The existing crossing test launches at (−662,387) along (0.406,−0.914).
   Keep 3.5 m off each hinge for a 15 m throat. GPS can plan open, actual
   passage requires lift >0.92. TW1 sampled 1.638 m near (−743.2,363),
   below the 1.7 m centre target. Check draft margin with the channel owner.
   TW8 verifies both directions in an airboat and runabout without moving
   the lift or reshaping the park. Include sedan, bus, crossings, queue release
   after warning, old deck saves and safe relocation of boat saves in fill.

## Waves 4–6 · play and acceptance

- **TW9** wires outdoor counters, active boat repair, food, public dawn alarm
  at First Light, sunset seat and fauna lifecycle. No persistent paint,
  ownership or new save fields. Hazel's rate, Room 7 and inn targets stay
  on Solano. Offer keyboard and touch at every stop.
- **TW10** integrates maps, hints, B/L on foot, touch and the Tidewell chapter.
  Preserve the driver horn. Use distinct tw_ IDs, $300 per page and $1,500
  plus Early Riser once for completion. Verify all 12 through the camera,
  time, obstruction, wrong chapter, escapes, repeats and export/reload.
- **TW11** wires TW4 after T-027 and bay_dash. Keep main indices stable,
  register jobs where the save cleaner reads them and exercise routes,
  visits, photographs, restart and reload.
- **TW12** extracts English, reviews Chinese, updates README and test index
  and writes the acceptance audit. Run smoke, beach, cheat, savetest, parktest,
  regiontest, navtest, lanterntest, palisadefauna, i18ntest and all TW checks.
  Check both locales and input schemes, no page errors, clean placement arrays,
  unchanged saves and events disabled.

## Performance gate

Run `node --test tests/tidewellframe.mjs` and
`python tests/viewperf.py --tidewell --seed 19 --warmup 4 --frames 6 --out before.json`.
Repeat on the candidate with `--out after.json --baseline before.json`.
Add `--check-tw1` to the candidate command to apply the frozen Tidewell limits too.
Compare each change and the cumulative phase to the
[TW1 measurements](../handoffs/TW1-tidewell-frame.md). Include traffic,
weather, signals, wildlife and silhouette overlap. On **each** tier and view
cap growth independently at the smaller of floor(10% of baseline) and
6 calls / 48,000 triangles. Allocate 1/32k solid, 2/4k neon and glows,
3/8k wildlife and 0/4k shared fixtures. Count any separate far draw.
Start the fade at 210 m, finish at 240 m, show at 240 and hide at 270,
scaled by VIEW.far. Check bridge, crown and west-wall on retreat.

Target 6 MB unique geometry, ≤0.25 MB new light maps and zero new grid
cells. Class L ceilings are 10 calls, 160k triangles, 9 MB and 200 ms
desktop build. Record HTML delta, debug.mem() at boot and after touring,
debug.bootTimes(), temporary peaks and cumulative R-001 headroom. Verify
on the floor device at ≤512 MiB peak, ≤8 s to title and ≤1 s arrival hold.
