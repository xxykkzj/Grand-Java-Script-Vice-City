# R-005 · Codex Astra review of the merges after R-004

## Summary
- Reviewed the first-parent range `c7ffe10..7b77528` on main. The checkout at `cead2dc` matches the endpoint in source, tools, tests and workflow. Later coordination notes are labelled separately.
- Fix watercraft recovery first. The new safety check can save a hull inside the new rock boundary and send the skipper straight back there.
- CI leaves two new suites out. The premiere awards the jacket for a daytime photograph through the back of the screen. The English index misses all 74 Palisade dialogue tuples.
- Before construction, move the north channel markers, retire four inland ladders, reserve the spur approach, and separate collision impulses from the cake's continuous acceleration.
- Schema 7 loaded and migrated in local browser checks. All 33 swim exits worked at three simulation rates. All 20 additional geometry comparisons stayed inside +10%.
- Evidence comes from source, handoffs, isolated probes and local Chrome with SwiftShader on the committed builds. No fresh build, hosted run or hardware timing.

## High

### 1. The same obstructed hull position passes sampling, save and recovery · M · codex astra

`src/game/saves.js:200–209,240–255,273–278,329–333`, `src/world/sea.js:103–116`, `src/vehicles/boats.js:175–180,343–354,1078–1085`, `tests/unstuck.py:56–68`

**Browser + source.** At the Key's east wall the new solid boundary extends to x −478.45. A stationary owned Zipfin at (−479, −0.6, −60), yaw −π/2, has 1.43 m of water under its centre. After one second of sampling, a forced save stored x −479 and Get unstuck put it back at −479. The very next 1/30 s of boat physics with zero throttle pushed it to −475.79. At x −477.5 even a centre outside the apron was pushed to −476.96. A control at −476 stayed put. These are injected poses, representative of a stuck craft or a slot from before the waterfront change.

`afloat` tests a single circle against land solids and props. Boat physics uses a row of circles, marine walls, boxes and round obstacles. Continue checks only centre depth and sea bounds. A sample taken in the overlap can overwrite the last clear position. The test moves the boat five metres below a dry road, where the simpler check already works.

Extract a non-mutating hull clearance query from the boat collision code. Use it for sampling, snapshot, fallback and resume, including a validated berth. Test a wet centre with an obstructed bow and an old slot at the new lip. Require no correction on the first stationary tick. Reuse the query for T-037.

## Medium

### 2. CI silently omits the new recovery and story suites · S · codex sol

`.github/workflows/tests.yml:45–98,121–129`, `tests/README.md:21–27`, `tests/unstuck.py:111–112`, `tests/palisadejobs.py:191–192`, `docs/collab/DISPATCHER.md:64–66`

**Source + inventory probe.** #74 landed before #69 and #72. Comparing the matrix with top-level Python scripts after the three documented exclusions gives 28 jobs for 30 checks. A change can break the recovery button or a mission checkpoint with neither suite reporting a failure. Those two suites ran 73 assertions locally. The dispatcher text promises a combined rerun at merge. The later protocol at `docs/COLLAB.md:122–127` (after the review range, `0b2e551`) now relies on the PR evidence except in specific cases.

Add both jobs and make the build compare discovery with the matrix plus named exclusions. Keep dependency flags explicit. Update the sprint instructions to name the person who checks coverage before merge. A new unlisted regression script should fail this inventory check.

### 3. The premiere accepts the back of the screen at noon · M · codex sol

`src/game/palisadeStory.js:43,47,263–265,288–289`, `src/world/palisade.js:32–35`, `src/world/palisadeModels.js:565–571`, `src/game/jobs2.js:347–357,469–482`, `tests/palisadejobs.py:60–70,171–184`

**Browser + source.** Start the last photo step, set noon and aim from (700, 32, −40) at (585, 26.6, 14.62). Holding the frame advanced the photo count. Skipping the conversation recorded `starlite_premiere` and granted the jacket. The screen faces +Z with an opaque housing behind it. Even the southern edge of the 45 m player allowance is at z 5, behind the face. The occlusion exception ignores the screen's own box. Night is checked only at the opening wait, so a player who lingers or advances the clock can reproduce the timing issue. The test freezes time and points the camera directly at the coordinate.

Choose a reachable front-side lookout, or give the balcony a visible rear-facing premiere sign and change the objective to match. Gate the shot on the intended lighting and face direction. Test noon, the wrong side and a legitimate night shot through the player camera. This needs no film playback.

### 4. The stale-index check cannot see the new spoken lines · S · codex sol

`tools/i18n-extract.mjs:79–83,91–95,123–138`, `src/game/palisadeStory.js:83–89,143–148,200–206,254–260,332–345`, `tests/i18ntest.py:11–26`

**Source + inventory probe.** All 74 distinct speaker tuples in the four jobs are absent from the 2,395-key English index. The dialogue filename filter omits `palisadeStory.js`, and the baseline `PALISADE_BARKS` name also misses the bark rule. Editing Kilowatt's opening line can leave both the committed index and its translation stale while the key comparison still agrees. The handoff's separate translation pass covered extra prose. The defect is the missing ongoing check.

Recognise story modules by tuple shape and register the prefixed bark collections. Regenerate the index and assert at least one intro, one mid-job exchange and one base counter line. Mutate a tuple in a temporary fixture and require exit 2 without a write. Keep the existing distinction between location drift and pattern drift.

### 5. Halcyon's new north buoys would bob inside the proposed quays · S · codex astra

`docs/archive/reviews/D-007-codex-halcyon-knit.md:85–94,114,156–161`, `src/world/waterfront.js:212–220`, `tests/waterfronttest.py:44–46,127–129`

**Browser + plan geometry.** The merged registry puts the north pair at (−416.65, 23) and (−363.35, 23). Each centre lies 0.65 m inside the proposed fill at z 8…70. The south pair at z 83 stays clear. The plan still asks for 47 pieces and two markers. The merged test requires 74 pieces and four markers at fixed coordinates.

Move the north pair north of the z 8 wall with room for the entire model, swell and hull clearance. Preserve the fender corridor. Freeze the revised inventory in T-037 slice 1, add the existing waterfront test to the claims and check the marker bounds against the bank union.

### 6. Tidewell would leave four working ladders on dry Main Street · M · codex sol

`docs/archive/reviews/D-006-codex-tidewell-key.md:65–68,77,166,190`, `src/world/links.js:187–212`, `src/world/lanternCauseway.js:183–196`, `tests/lanterntest.py:99–106,117–145`

**Browser + plan geometry.** The approved dry interval is s 1003.5…1262.5. The live registry contains both sides at 1080 and 1210, around (−392, 418) and (−521, 403). Mesh placement and interaction iterate that list independently of the wet deck cuts. Keeping it unchanged also lets a distance check count an inland exit and makes the head-on swim test start on fill.

Have TW1 define active exits from the final shoreline. In TW8 retire these four, keep the pier pairs, register the new perimeter exits and share the result with drawing, climbing and coverage. Check a wet approach, dry landing and walk away on both sides of each seam.

### 7. An identical collision changes the cake grade with frame rate · S · codex sol

`docs/collab/briefs/CAKE.md:13,17–23,36,45`, `src/vehicles/vehicles.js:919–922`

**Design probe.** I replayed the proposed one-axis equations for two seconds with 1/120 s substeps, starting 3 cm off centre at rest. One 8 m/s velocity loss pushes the disc farther out, followed by no acceleration. Spreading that impulse over the whole frame keeps the speed cap active for different durations. At 30 Hz the final offset was 12.29 cm, classed as ruined ($346). At 60 Hz it was 11.48 cm, a little lean ($356). At 20 and 120 Hz it was 13.09 and 11.02 cm. The 30/60 difference passes the proposed 1 cm tolerance despite changing grade.

Pass impact deltas separately and apply each once at a consistent simulation boundary. Integrate continuous braking and cornering over the substeps. Add collision replays near both grade boundaries and assert grade and pay as well as distance. This is a risk in the approved brief, before implementation.

## Low

### 8. The reserved spur runs through the east lunch counter · S · codex astra

`docs/archive/reviews/D-006-codex-tidewell-key.md:70,190`, `docs/archive/reviews/D-007-codex-halcyon-knit.md:104,118–120,188`

**Source + plan geometry.** The reserved segment from (−322, 150) to (−318, 53) crosses z 69…74 at x ≈ −318.7…−318.9. The east lunch counter occupies x −330…−306 there, with a 6 m height cap. The plan also keeps the crossing free of turns. Delaying T-037 until after TW8 resolves file ownership but leaves the alignment undecided.

Before freezing the east block, draw the approach width, vertical clearance and connection to Halcyon in the shared plan. Move the counter or revise the reserved alignment if the two cannot coexist.

### 9. Tidewell reuses the diner's speaker ID · S · codex sol

`docs/archive/reviews/D-006-codex-tidewell-key.md:117–127,162`, `docs/collab/briefs/CAKE.md:9`, `src/game/story.js:41,233`, `src/game/jobs2.js:27–29,585–591`

**Source.** TW4 assigns `DOT` to the auctioneer. The diner already uses that key for its host and the cake pickup. Merging a second cast record under the same key can replace the diner's voice and route market lines into the diner. Give the auctioneer a unique ID before translation, or explicitly establish a shared character and separate lines by venue. Check both counters after both stories.

### 10. Rewinding leaves the locked radio preset playing · S · codex sol

`src/game/places.js:127–139`, `src/app/audioMixer.js:39`, `src/game/saves.js:438–445`, `src/cheats/cheats.js:63–67`

**Browser + source.** Switching the preset on at Roxy's counter then calling the profile reset used by REWIND changed the perk list from `[wave86_sunset]` to `[]` while `sunsetCruiser` remained true. The outdoor mixer still selects the alternate theme and the same counter now refuses to toggle it. Clear the transient selection on reset and require the perk when selecting the theme. Check reset and a second unlock in one session.

### 11. The workflow can lose its early catalogue gate and repeat setup costs · S · codex sol

`.github/workflows/tests.yml:23–37,104–125`, `tests/carflicker.py:232–245`

**Source.** #70 made the check available before #74 landed. The compatibility grep treats a missing script or a different spelling of the option as a successful skip, so the build can fan out before a later job catches the problem. Every matrix job installs an unpinned browser driver with the entire workflow as the pip cache dependency. Editing the matrix changes that key even with identical dependencies. The long capture alone schedules twelve one-minute windows per default run.

Call the extractor unconditionally after the build job's install. Pin the Python test dependencies in a small shared file and use it for both the cache key and installation. Retain one job per check and cancellation of superseded runs. Confirm a missing extractor stops fan-out and a failing ordinary test remains blocking.

## What I checked and found fine

- **Browser.** I read the two tracked HTML blobs into a temporary project directory and redirected the test boot URL in memory. Chrome with SwiftShader ran `unstuck` 12/12, `savetest` 29/29, `palisadejobs` 61/61, `palisadeplay` 14/14 and `lagoontest` 52/52. Total 168 passed, zero failed. These include actual button recovery, the legacy motel and v6 upgrades, schema 7 exports, Villa Sol Continue, discovery on disk before export and the side chain across reload.
- **Source.** #75 compares current writes to the exported version while keeping the explicit v6 input. Both share `payload()` at `src/game/saves.js:177–187,460–463`, so that equality tests writer consistency. The separate schema check here observed 7. The four jobs extend side IDs and perks without shifting the main chapter count. No new player-facing brand beyond the #82 work surfaced. I found no new damage path to people or animals. `EVENTS_ON` remains false at `src/game/events.js:21`.
- **Browser probes.** Replayed the swim block at `tests/lanterntest.py:79–146` with loop lengths scaled to 20, 30 and 60 Hz. At (40, 425) six seconds left zero current and no drift at each rate. All 99 ladder approaches, climbs and walks passed. No sampled drop or coverage failures. The block checks touch availability and calls the interaction directly. I did not test physical touch input. The scripted van reached (540, 0, 162) in 59.43–59.47 s at 20/30/60/120 Hz with the test's moving follower. Route gates and camera alignment in the job suite use teleports. Live driving difficulty remains unmeasured.
- **Source and recorded checks.** #71 extends rock facets to the bed, adds lamps and halos and animates marker slices from absolute wave height. The airboat fix was already present, with both directions now checked at both fenders. #68 adds the Lagoon crossing check and diverts the dolphin patrol. I did not rerun the full geometry, boat or wildlife suites.
- **Workflow source.** Pull requests to main and manual runs have read-only contents permission. One build artifact feeds isolated jobs. npm caching is limited to the build and flagged consumers. Explicit Bash keeps pipeline failure status through `tee`, and independent jobs keep running. Only the bridge job tolerates failure as requested. Its log check flags printed failures, though the exemption covers every error in that job. The three documented exclusions have distinct helper, hardware or baseline requirements. Hosted timing and cache hits remain unverified.

## Performance evidence

**Browser.** Same machine, seed 5, SwiftShader, 480 × 270, separate startup per tier, five warm-up and five sampled frames. I used the measurement functions in `tests/viewperf.py:30–75,118–163` with five extra cameras. Each cell gives median calls / triangles before → after. The baseline is the integrator's #63 rebuild at `3fac4bd`, avoiding an unrelated rebuild in the comparison with `7b77528`.

| Eye → target, hour | Low | High |
| --- | ---: | ---: |
| Buoys (−390,1.4,100) → (−390,1,23), 22 rain | 83 / 817530 → 82 / 829926 | 89 / 839132 → 89 / 856568 |
| Quay (−473,1,−110) → (−485,1,12), 22 | 99 / 836660 → 99 / 854016 | 104 / 867709 → 105 / 885485 |
| Driftwood (40,1,425) → (40,1,441), 12 | 60 / 423952 → 60 / 429880 | 68 / 471745 → 67 / 477673 |
| Drive-In (556,17,40) → (575,15,21), 22 | 65 / 498370 → 64 / 499300 | 70 / 513493 → 69 / 514423 |
| Jetty (540,2,170) → (540,2,130), 12 | 68 / 728374 → 66 / 735518 | 80 / 784735 → 78 / 791879 |

All 20 comparisons passed. Largest increases were **+0.96% calls** at the High quay and **+2.08% triangles** at the High buoys. Footprint errors, road props, doors, beach and parked-car errors were empty in both builds on both tiers. These short samples measure the combined change with normal crowd variation. They cannot isolate each PR or establish hardware frame times.

**Recorded handoffs.** Under `docs/archive/handoffs/`, T-042 reports maxima of +2.33% calls and +0.74% triangles including four local views. T-030's dispatcher reports +0.96% and +2.29% on the standard set. T-051 reports +3.57% and +0.47%. T-027's own three extra counter views peak at +2.99% and +0.36%. No reported geometry breach. The tracked HTML went from 3,216,960 bytes at `c7ffe10` to 3,266,113 at the endpoint (+49,153), or +43,948 after the #63 rebuild. This report adds zero game bytes, calls or triangles.

**Limits.** The project dependencies were absent. I did not install packages, rebuild, rerun the pinned extractor, run the complete regression set or contact the hosted runner.

## For the dispatcher

R-005 has the correct claim at `docs/collab/BOARD.md:54` in `cead2dc`. The CI-001 and T-025a-fix entries at lines 52 and 55 still show review despite merges #74 and #75. Reconcile them on the next board pass. Coordinate the matrix additions with the workflow's current owner. The local tracking ref advanced during review. Scope stayed fixed at `7b77528`.

## Lead's decisions

*Decided 2026-12-20 by the lead.*
- **T-063** (codex astra): #1, unstuck saving a hull inside the rock boundary, plus #7, the radio preset after a rewind.
- **T-064** (codex sol):
  - #3, the Drive-In premiere accepting a noon photo of the back of the screen;
  - #4, `i18n-extract --check` missing the Palisade dialogue lines;
  - the workflow's repeated setup.
- **#2:** done by CI-002 (#85).
- **#6:** goes into the T-052 brief before step 2. The cake's collision grade has to be frame-rate independent.
- **#5 (design conflicts between D-006 and D-007):** resolved in TW1, the Tidewell frame slice, before any building. The buoys, the ladders on dry Main Street, the spur through the lunch counter and the reused diner speaker ID go on its checklist.
