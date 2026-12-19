# R-004 · Codex Astra review of the coast merges

## Summary
- Reviewed `22b6bfa~1..c7ffe10` (#56–63), including the intervening hillside vehicle fix. Source and tests match the review worktree.
- Fix lost rewards and underwater cars blocking lifts first. Finish the already assigned T-042 recovery path before calling the jump loop complete.
- The new chapter exposes a real brand through a saved filter ID. The same reward breaks Chinese output.
- T-045 added two local calls against a zero-call brief. The seven standard views cannot establish the affected districts' +10% limits.
- Schema 7 has defaults and a migration path. I found no new damage path to people or wildlife. `EVENTS_ON` remains false at `src/game/events.js:21`.
- W-001 is prose. I-006 supplies acceptance criteria. Drive-In visuals and additional stunts remain T-025b work.
- Evidence combines source, recorded handoffs and isolated in-memory probes. No fresh browser, GPU, placement or build results.

## High

### 1. Reload can permanently lose a first reward · M · codex astra

`src/game/park.js:210,318–328,348–356`, `src/game/palisadeAlbum.js:12,28`, `src/game/stunts.js:54–60`, `src/game/saves.js:175–180,203–205,403–406,423`

The camera holds `BUSY.SCOPE`. A profile write stores the page and badge alongside the previous safe world's cash. Closing the page while still aiming also fails the safe-snapshot check. In a memory-backed slot with 11 Palisade pages and $4,000, the last shot raised live cash to $5,800. Reopening the slot gave all 12 pages, the badge and $4,000. Repeats cannot pay the difference. Driftwood also persists first discovery before adding cash, and its stunt camera can block a fresh snapshot. The older Sawgrass completion path even delays the grant itself by 2.6 seconds.

Commit a one-time award and its cash delta together against the last safe snapshot, without saving an unsafe pose. Delay only the announcement. If a pending-credit field is needed, bump and migrate the schema. Test immediate reload in scope, during the stunt camera and before the completion toast, then retry and check exactly one payout.

### 2. A sunken car can cancel the next lift · S · codex sol

`src/world/lanternCauseway.js:291–302,324–326`, `src/vehicles/sinking.js:27–32,67–69`, `tests/lanterntest.py:345–362`

Deck clearance checks only X/Z and skips only cars marked `off`. A sinking car stays in the fleet until settled, past 40 seconds and unseen. With a settled car at (x = 40, y = −4, z = 440) and a fresh request, 650 steps at 30 Hz produced one warning, one cancellation and zero openings. Marking the same slot off cleared the check. The slow-drop test clears `v.sink` itself and never requests a second lift with the wreck present.

Exclude submerged vehicles from deck occupancy. Retain a control case with a real car on the leaf. After a slow bail, keep the wreck in view and verify that both boat and driver requests work again.

### 3. A missed leap leaves the swimmer outside the recovery corridor · M · codex sol

`src/world/sea.js:20–21,30–39,95–98`, `src/player/swim.js:76,188–198,311–327`, `tests/lanterntest.py:356–362`, `docs/archive/reviews/I-006-lantern-causeway.md:21–22,89`

The current considers four land rectangles and exempts boat shelter. The link is absent. I-006 recorded all 24 deep probes still wet, including a push from z 425 to 355 within a second. The test succeeds on entering swim mode. T-053 makes the failed jump accessible to ordinary drivers.

Keep this in T-042. Use one distance-to-link exception for the current, hard clamp and relevant bounds checks. Register exits with position, outward normal and landing height in `REGION`. Existing pier and jetty lookup assumes an X-facing ladder and the climb targets y = 0. Use the shared climb for angled piers and the Key. Test both sides through a dry landing and a walk away, including touch.

### 4. A saved filter name escapes into player-facing text · S · codex sol

`AGENTS.md:15`, `src/game/palisadeAlbum.js:28`, `src/game/parkAlbum.js:155`, `src/game/park.js:46,342,392,435–438`, `src/game/saves.js:91–92`

The new chapter reuses an older instant-camera brand as its filter ID. Both the reward and the selected-filter label uppercase that ID verbatim. This also advertises a new unlock when the other chapter already awarded the filter.

Give the effect an original display name in both languages and use it everywhere. Accept the existing token as a private legacy alias, including the selected filter, and suppress duplicate unlock copy. Test an old slot and both completion orders.

### 5. The drawbridge exceeds its specific call budget and the standard views miss it · M · antigravity

`docs/collab/briefs/T-044-046-driving-physics.md:80`, `src/world/lanternCauseway.js:234–241,434–439`, `tests/viewperf.py:19–27`, `docs/archive/handoffs/T-045-drawbridge-jumps.md:76–81`, `docs/archive/handoffs/T-053-lantern-play.md:33–41,56–58`

T-045 required zero extra calls. Two arm batches with frustum culling disabled add **+2 calls** while the district draws, with the same arm triangles. T-053 separately reports 13 → 14 objects and 38,208 → 40,632 triangles during overlap before culling. Its measured worst +0.96% calls and +0.35% triangles came from the standard Low/High cameras around town and the older span. These figures neither prove nor disprove a local +10% breach.

Try arm transforms on tagged vertices in the existing solid/neon batches, or have the lead explicitly revise the zero-call target. Gate both tiers on the lifting span, fade midpoint, active trials, dusk flock and night marsh. Keep a separate baseline for each change. A9 did sample local views (+20.2–22.7k Low, +25.1–34.3k High, `docs/archive/handoffs/A9-headland-dressing.md:32–34`). Include baseline counts for each view and report `debug.mem()` and `debug.bootTimes()` as required by `docs/archive/reviews/D-004-codex-loading.md:161`. The tracked HTML grew 3,155,250 → 3,216,960 bytes (+61,710) in range, then to 3,222,165 (+66,915 cumulative) with the integrator's #63 rebuild at `3fac4bd`. These are Git blob sizes.

## Medium

### 6. Sunny can report negative progress · S · codex sol

`src/game/park.js:28,110–119,321,323–326,387–402`, `src/game/saves.js:79–86`

Sunny counts 20 local pages but subtracts missing pages across all 32. The dialogue probe printed **−12/20** on an empty album and **8/20** after all 20 local pages. The new-page toast also counts arbitrary retained IDs, while the album grid counts catalogued pages.

Use a chapter descriptor with pages, label, completion reward and a single progress function. Show Sunny's existing `n / total` and derive combined progress from known IDs. Reuse the same camera and thumbnail store. Test empty, mixed, complete and retired-ID slots.

### 7. The lens can recognise a bird the renderer culled · M · codex sol

`src/actors/palisadeFauna.js:48–52,77–84,114–135`, `src/game/park.js:269–276`, `tests/palisadefauna.py:39–55`

The render loop skips an animal beyond 330 m from its **home**, leaving its tags and position frozen. The camera query tests distance to the **animal** instead. At cycle second 28 the osprey is at (558, 0.3, 190). Moving the camera from (540, 2, 170) to (540, 2, 248) produced zero drawn instances and one sightable diving bird. It is close enough to pass the size test at 12° zoom. This probe checks candidacy, not a rendered photo.

Cull against the flight envelope, then derive sightable subjects from the same live set as the instance upload. Test the boundary from a boat without `seek()`, including disappearance and return. Check real movement away from a threat as well as the state flag at `tests/palisadefauna.py:18–26`.

### 8. Touch binds a bridge request to braking and hides the camera at the helm · S · codex sol

`src/ui/touch.js:129–140,155`, `src/app/loop.js:58,89–91`, `src/world/lanternCauseway.js:404–417`, `src/vehicles/boats.js:1052–1055`, `src/game/park.js:563,583–607`

Pressing DRIFT in range sets the handbrake and requests a lift, even if the driver only wanted to slow down. The isolated touch-edge probe triggered a request. `tests/lanterntest.py:79–81,109–111` calls the bridge directly and skips vehicle input. At the helm the boat controls return before the Palisade camera and album buttons are appended, despite keyboard support.

Expose a contextual horn on `KeyB` and reserve Space for driving. Compose camera actions with the helm controls when eligible. Exercise actual touch buttons with a moving car and a boat at South Cove, including hold and release.

### 9. The Chinese reward parser reads a filter hint as directions · S · codex sol

`src/game/park.js:325–326,342–344`, `src/ui/hud.js:120–122`, `src/i18n/i18n.js:29–39,44–55`, `src/i18n/zh.js:2470`, `src/game/homes.js:63,557`

The full cash/filter/badge string matches the general `{0} {1} IN {2}` directions pattern before the separator fallback. The translated prize begins with the tail of the English album hint. The Villa Sol welcome stays English, while the painted den sign calls `t()` despite the English signage rule in `docs/collab/briefs/T-020-chinese.md:13`. The horn and trial timer translated correctly in the same probe.

Scope directions to navigation, translate reward components and the welcome pattern, and keep world lettering stable. Add rendered-string tests alongside T-043's catalogue check. A complete key inventory misses this failure.

### 10. Hill-climb starts on a through road during another job · M · codex sol

`src/world/palisade.js:59,450–454`, `src/game/palisade.js:84–113`, `src/game/missions.js:53–57,230`, `src/game/saves.js:8,127–134,409–413`, `tests/palisadeplay.py:13–44`

Driving east from x 471 to 473 at z 53 started a trial with `story.active` set and `busy` clear. This is the ordinary entrance from the viaduct. A driver turning south toward the causeway gets a second objective, then a cancellation toast. The test teleports to each gate, so it proves ordering but misses that route. Active runs and jobs are transient. Reload can restore a mid-route pose with neither objective.

Before T-027, agree on activity priority, block starts during active jobs and move the start to an intentional approach or offer an opt-in. Drive through to South Cove, then run the course normally. Reload mid-job and mid-trial and check that the giver is available, no timer survives, and only completed records persist. Preserve the existing migration. Isolated v2–6 fixtures got empty trials and retained album data, and v7 accepted the best time.

### 11. The tank climbs but its shot stays at sea level · S · codex sol

`src/cheats/cheats.js:49–56`, `src/vehicles/vehicles.js:704–708,874–876,906–913,929–935`

Commit `235dd09` places the hull on the hillside. The shell and muzzle puff still start at `2.15 + dy * 4.4`. At y = 30 and elevation 0.1 the probe produced y ≈ 2.59, exactly 30 m too low. Ground impact still uses a flat 0.1 m threshold.

Use the world-space muzzle transform and test the terrain along the shot, preserving clearance under bridges. Compare flat ground, the terrace and the summit against a prop. Keep people and animals outside damage queries.

### 12. Villa Sol and bridge simulation depend on completed scenery · L · codex astra

`src/main.js:159–167,221–224,259–264`, `src/game/homes.js:106–141`, `src/game/places.js:22–33,400–408`, `src/game/saves.js:314–326`, `src/world/palisadeWorld.js:292–315,536`, `src/world/lanternCauseway.js:148–164,341–343,430–446`

This is a T-039 integration risk under deferred construction. Home setup reads a built mesh anchor, registers the venue after the normal door list is captured, duplicates entry logic and replaces `walkOut` using exact coordinates. Resume needs that venue immediately. Bridge spans on the shared link object retain pivots, signal buffers and barriers. Reattaching also wraps the previous horn handler again.

Follow `docs/archive/reviews/D-004-codex-loading.md:93–108`. Register immutable doors, exits, colliders and route data before Go. Let the normal place flow accept entrance and exit heights. Keep live bridge state independent of optional visuals. Attach once, unsubscribe on detach and hold arrival, clocks and autosave until the destination is ready. Test Continue inside Villa Sol, a remote tour, a warp during loading and two attachments with one horn response.

### 13. Light pools, lens selection and fades have separate district implementations · L · codex astra

`src/world/parkWorld.js:143–153,705–710`, `src/world/palisadeWorld.js:193–209,840–851,959–978`, `src/world/lanternCauseway.js:31–81,145–154,424–439`, `src/world/lamplight.js:31–34,62–77`

Three bakers encode the same radial stops. Lantern patches the wet material separately, while the shared actor sampler knows only three maps and defaults an unknown registration to Old Town. A lit road alone cannot establish matching light on a passing car. Two fade implementations duplicate the dither math. Signal discovery guesses purpose from exact red floats and height, and the test requires exactly `8 * 36 + 8` samples (`tests/lanterntest.py:83–92,111`). A recolour or different lens mesh can disable the cue.

For T-054 follow `docs/archive/reviews/D-003-claude-growth-plan.md:185–205`. Register bounds, distance, silhouette policy, map layers, labels, land and exit queries, nav extents, budgets and debug counts once per region. Share falloff, deck-relative sampling and fade helpers while retaining selectable texture formats and hysteresis. Have models return named signal ranges and halo handles into the existing glow batch. Compare visible signals, marine colours and deck/vehicle contrast in clear night, rain and fog on both tiers.

### 14. The ninth stunt has no map entry · S · codex sol

`src/game/stunts.js:11,17,23–31,74–81`, `src/world/links.js:459`, `src/ui/bigmap.js:125–131`, `docs/collab/briefs/T-044-046-driving-physics.md:51`

Driftwood adds one to the total but lives outside `L.ramps`, the list used for map markers and FOUND labels. A player can clear every listed ramp and still be one short. Register a discovery descriptor tied to the span ID and derive the total and map from the same list. Keep physical surfaces separate. Check the marker before and after a saved jump, and keep Lagoon out of the count.

## Low

### 15. Repeated wildlife and barrier work scales with the frame rate · M · codex sol

`src/actors/parkfauna.js:44–73`, `src/actors/palisadeFauna.js:6–37,76,95,112–132`, `src/game/park.js:269,282`, `src/world/lanternCauseway.js:354,378–387,425`, `src/vehicles/vehicles.js:851`

The new rig repeats the pivot shader, including unrelated species branches. Each step replaces action and tag arrays. Each viewfinder frame re-sorts a static catalogue. Both bridges rewrite all arm matrices and flag the same buffers even when closed. The fleet accessor allocates a filtered array per active scan.

Share the rig material with a tuck option, mutate fixed action storage, pre-index pages and reuse the visible list. Update only dirty arms, flush once after both bridges and scan the fleet once. Measure matrix writes and allocations over a fixed closed/open cycle. Treat any frame-time gain as unmeasured.

### 16. Several regression checks can pass without testing the promised result · M · codex sol

`tests/palisadetest.py:394–418,436–443`, `src/world/palisadeWorld.js:410–430,754–763`, `tests/parktest.py:47–60,74–79,101–103`, `src/vehicles/boats.js:876,894–896,1124–1127`, `tests/lanterntest.py:250–262,343–358`, `tests/bridgetest.py:61–63`

A9 checks an axis-aligned square scaled by radius and compares centres with copied exclusion boxes. Placement uses rotated half-extents. A long prop can intrude despite a clean centre. T-034 checks an emission scalar on **any** airboat, which can be stale, and its day expectation repeats the production formula. Trestle sampling still uses wall time. Lantern samples traffic once after 14 seconds, then freezes traffic while the bridge advances. The separate span wait repeatedly timed out in the recorded runs.

Expose actual footprint bounds and region exclusions. Check corners and overlap. Track the driven boat's fresh wake and visible stake contrast in rain and clear darkness, including reverse after grounding. Use bounded simulation steps with state transitions for traffic, a full-speed bridge clock for one end-to-end leap, and print `unsafe()` on timeout. Consolidate read-only district snapshots behind the debug API (`src/app/debug.js:213–217`), leaving clock controls explicit.

## Lead's decisions

*Decided 2026-12-20 by the lead.* Accepted, all 16: a useful first periodic review.

- **#4 (a real brand in the filter name):** urgent; the dispatcher's fix is in progress (`polaroid` → an original name, with a legacy alias).
- **T-056 (codex astra):** #1, first rewards lost on reload.
- **T-057 (codex sol), one PR with the small fixes:**
  - #2, a sunken car cancels the next lift;
  - #6, Sunny's progress goes negative;
  - #8, touch binds a bridge request to braking;
  - #9, the zh reward parser;
  - #11, the tank's shot stays at sea level;
  - #14, the ninth stunt's map entry.
- **T-058 (codex sol):**
  - #7, the lens recognises a culled bird;
  - #10, the hill-climb starts on a through road during another job;
  - #15, frame-rate-dependent wildlife and barriers;
  - #16, checks that pass without testing the promise. Fix the tests first.
- **Check after T-042 (#68):** #3, the swimmer after a missed leap. Re-probe it, and if it's still outside the corridor, fold it into T-057.
- **A11:** #5, the drawbridge call budget, goes to antigravity with A11. Add a Lagoon Bascule view to viewperf (codex sol, with T-057).
- **T-054:** #12 and #13 (scenery dependencies, duplicated light-pool, lens and fade code) become part of the district kit.
