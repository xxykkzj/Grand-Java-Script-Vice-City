# R-006 · Codex Astra review of the merges after R-005

## Summary

- Reviewed `7b77528..7fe4574` on local `origin/main`, including the 14 integrations #76, #77 and #79–#90. The latest game change is #90 at `2db4380`. No later merge appeared locally.
- Fix Continue for old profiles without a world first. It drops the job count and can refill a spent bankroll on the following load. Finish #82 at the owned berth and in saved GPS pins.
- At 15× clock speed the Marigold jumped 142 m in one frame. A tank on the deck did not stop a requested lift. A stationary rental displaced a restored hull on tick one.
- The helm camera freezes the slalom timer while the boat travels. The same Driftwood launch paid $750–770 across four rates.
- CI discovers all 33 eligible Python scripts. The planned address modules need a runner. The bridge check can pass without traffic and the slalom fixture produces a record the loader rejects.
- Use the later Chinese UI decision, preserve English signs and carry the physical phone limits into the phase gate. D-009 precedes the D-010 island redraw.
- Seven browser suites passed 179/179 assertions. All 16 sampled geometry comparisons passed. The findings below include separate probes outside those assertions.
- Offline review. No live PR inventory, hosted CI, full regression run or device measurements.

## High

### 1. Continue loses jobs and repeats the grant for a profile without a world · S · codex astra

`src/game/saves.js:128,143–167,199–205,422–433`, `src/game/rules.js:22–24`, `src/main.js:215–219,482–485`, `tests/savetest.py:155–197`

**Browser + source.** #90 repairs the motel path. A v1 profile without a motel migrated with seven jobs, no world and the grant flag clear. Continue returned before restoring jobs or consuming the grant. The rules already give the player $150,000. Saving $12,617 on foot then wrote zero jobs and a clear flag. The next Continue restored $150,000. A v6 fixture with 11 jobs and no world reproduced the same loss at $12,000. These are accepted legacy shapes. The test always gives the old profile a motel.

Restore jobs before the early return. On the no-world path mark the starting cash as granted and persist the profile with its job count. Keep the normal start position. Add a no-motel migration and a second reload to `tests/savetest.py`. Require seven jobs and $12,617 after spending, with no extra grant or schema change.

### 2. The map still prints a brand from the boat ID and old pins · S · codex sol

`src/ui/bigmap.js:106–107,273,316,337,354`, `src/vehicles/boatmodels.js:235`, `src/game/gps.js:73–75,115,204`, `src/game/saves.js:141–142`, `tests/i18ntest.py:89–98`

**Browser + source.** After granting the Zipfin and opening the map, the rental labels used WATER SCOOTER but the owned berth printed the internal type in capitals between YOUR and BERTH. The name feeds the card and waypoint. I also saved the old Starboard rental label from #82's parent. Continue in Chinese reproduced that whole English brand label in the map status. The filter migration handles a different field.

Use the model's display name for the berth. Normalise the old generated berth and rental labels at the save boundary, preserving coordinates, objective flag and unrelated labels. Keep boat IDs stable. In `tests/i18ntest.py` and `tests/savetest.py` open the owned card, pin it, load both old label forms and verify the card, status and arrival toast in both locales.

## Medium

### 3. The return timetable teleports the Marigold past her anchorage approach · S · codex sol

`src/vehicles/boats.js:61–62,459–498`, `src/world/environment.js:57,180–191`, `src/main.js:367`, `tests/marigold.py:18–25,48–53`

**Browser + source.** With the deck clear I advanced the clock continuously from 18:00 at the selectable 15× rate, updating boats then the bridge. At 30 Hz the ketch moved from z 427.04 to 285.46 at 22:00, reporting speed zero. At 20, 60 and 120 Hz the discontinuity was 141–142 m too. The crossing has passed the centre but has yet to reach the anchorage. Only boats still south of centre get a continuous turnaround. The other branch resets distance to the scheduled start of the return. The suite jumps straight to 22:00 after waiting for a complete inbound trip.

For an uninterrupted change of leg, carry the actual distance through the turn. Clear the open span before reversing inside its buffer. Reserve timetable placement for loads and clock seeks. Replay 15× in `tests/marigold.py` with the camera nearby. Limit displacement to 10 × dt metres plus rounding and require one log entry per actual crossing.

### 4. A requested lift can open under a tank · S · codex sol

`src/world/lanternCauseway.js:325–356,394–400,453–457`, `src/vehicles/vehicles.js:867–882,926–930`, `tests/r004fixes.py:198–213`

**Browser + source.** I cleared nearby cars, drove a tank at (40, 0, 440), requested Driftwood for 18 seconds and advanced the bridge for ten. The tank was still selected at centre and the span reached 74.5°. The special ketch request checks the player on deck, but the final clearance check skips that predicate when driving. Its car array excludes the separately stored tank. The barrier collision pass already handles both.

Include the tank in `clearOf` while it occupies the deck, driven or parked. Preserve the gate allowance for the calling car and the exemptions for submerged wrecks and swimmers. Extend the occupied-deck test in `tests/r004fixes.py` with a boat call at both spans. Require no lift until the tank moves clear.

### 5. A restored boat can overlap a waiting rental · M · codex astra

`src/vehicles/boats.js:194–199,365–375,405–416,921–936,1174–1218`, `src/vehicles/boatmodels.js:317–318`, `tests/savetest.py:251–324`

**Browser + source.** I injected an owned Zipfin at (31.95, 164), yaw 0, beside the Driftwood rental at (31.6, 164). Saving succeeded. After reload I clicked Continue and paused synchronously. The helm was at x 31.95. One zero-input 1/30 s tick moved it to 32.3318. The static clearance query misses the later boat-pair pass. A rental can be away when the slot is made and back at its stand on load. This probe used an injected overlap, with no moving traffic required.

At recovery and boarding, reject overlaps with stationary rentals and other moored craft using the existing hull circles. Exclude the restored boat itself. Pass the same check into the nearby search and keep the repaired slot and player together. In `tests/savetest.py` save with a rental away, reload with it home, then require separation and no first-tick displacement. Keep the rock and passenger cases.

### 6. Raising the camera gives free distance in the slalom · S · codex sol

`src/game/park.js:211–225,493–536,577,603,623,638–648`, `src/vehicles/boats.js:918–920`, `src/ui/touch.js:129–135`, `tests/r004fixes.py:102–106`

**Browser + source.** #84 exposes the camera at the helm on touch. After crossing gate zero I gave the airboat 10 m/s along the course and raised the camera. In 60 updates at 30 Hz it covered 19.70 m. The timer stayed at 0.00 and showed 0.03 after lowering the camera and taking one more step. Cruise continues while the busy check skips both time and gate sampling. On return the detector joins the old point to the new one with a single straight line.

Keep an active run ticking and sampling while the player stays at the helm in camera or album mode. Clear the previous point on departure. Add a two-second camera leg through a ring to `tests/r004fixes.py` using the touch action and keyboard. Require elapsed time and exactly one gate, with no catch-up crossing on close.

### 7. The same Driftwood jump pays different amounts across frame rates · M · codex sol

`src/app/loop.js:31–34,84–91`, `src/vehicles/vehicles.js:484–500,542–554`, `src/game/stunts.js:34–38,50–64,87–96`, `tests/r004fixes.py:109–129,425–435`

**Browser replay.** I used the suite's sedan 34 m before centre at 25 m/s, advanced the bridge identically to 7.4° before each launch, cleared discovery and applied the loop's stunt update and time scaling before vehicle motion. All six runs landed clean. Repeating 20 and 30 Hz reproduced their results.

| Hz | Distance (m) | Height (m) | First payout |
| ---: | ---: | ---: | ---: |
| 20 | 26.8 | 6.7 | $750 |
| 30 | 27.5 | 7.0 | $760 |
| 60 | 27.7 | 7.0 | $760 |
| 120 | 27.9 | 7.3 | $770 |

The fixed $250 discovery increment is correct. The variable portion uses the positions on the frames detecting launch and landing, plus a sampled peak. The existing test advances unscaled steps, checks only a clean crossing and carries FOUND into its second rate. Its forced 1/15 s step also exceeds the live 50 ms cap.

Interpolate the takeoff and landing crossings and track the flight peak for scoring. Keep the pay formula. In `tests/r004fixes.py` replay the same launch with the live clock order at 20/30/60/120 Hz, starting undiscovered each time. Require equal pay and equal saved balances, then verify the repeat loses exactly $250.

### 8. CI will miss the first two address checks · S · codex sol

`.github/workflows/tests.yml:41–73,113–129`, `tests/README.md:21–39`, `docs/collab/BOARD.md:34–35`

**Local selector + source.** #85 selects 33 of 36 Python files, with the three documented exclusions. Selecting `savetest` alone worked. Selecting `addressdata` failed as unknown. Neither planned file is in this tree yet. Even once `tests/addressdata.mjs` and `tests/addressbounds.mjs` land, the selector accepts only Python and the runner always appends `.py`. No other workflow runs them.

Run the two standalone Node checks in the build job after dependency setup as each lands, or register them with an explicit Node runner. Document the convention. Make a failing address assertion stop the build and prove a normal full run still includes all 33 Python jobs. Coordinate with T-064 before editing the workflow.

### 9. The Halcyon traffic check passes on an empty bridge · S · codex astra

`tests/bridgetest.py:5–9,19–35,61–77`, `.github/workflows/tests.yml:49–52,94–95,125–129`, `tests/midspan.py:29–44`

**Source.** After four seconds of wall time the check collects only wrong-height traffic. Zero eligible cars produces the passing empty list. The new story test drives a scripted convertible, leaving ordinary traffic uncovered. The bridge script also prints failures without returning failure and never checks the page error list. CI recognises printed failures but tolerates the whole job because of one slow save wait. This is a remaining gap after #85.

Place a rail car with `traffic.railNear`, advance bounded simulation steps and require samples on both ramps and the crown before checking height. Assert manual save success and page errors, return nonzero on failure and retire the job exemption once the wait is deterministic. Verify that disabling the car fails locally and in CI.

### 10. The language contract still tells the next builder to undo the owner's change · S · codex astra

`docs/archive/reviews/D-008-codex-world-plan.md:9,77,284–286,371,392,404`, `docs/collab/INBOX.md:11`, `docs/collab/BOARD.md:34–39`, `src/i18n/zh.js:344,521`, `src/i18n/i18n.js:29–55`

**Plan + source.** D-008's example mission, label rules and copied T-068 row preserve English place tokens in Chinese. The later instruction at `01d8ef6` flips this. The live T-068 row agrees with the inbox. The current dictionary already translates Back Bay and Coral Beach, including recognised pattern arguments. T-065's row asks for aliases without requiring a Chinese display value. Following the archived acceptance text would reverse the intended UI.

Put a dated supersession note beside D-008 §3 and its copied T-068 row. Carry both display names through `src/world/addresses.js`. In `tests/addressdata.mjs` require both for every active id. In `tests/i18ntest.py` switch languages with an objective and card open. Require 前往珊瑚海滩, Chinese HUD and card names, smaller English under Chinese on the big map and unchanged English street signs.

## Low

### 11. A second loan hull can lose all its navigation lights · S · codex sol

`src/vehicles/boats.js:95–126,709–725,967–968,1026–1035`, `src/vehicles/boatmodels.js:297–324`, `src/world/glow.js:6–15,49–56`

**Browser + source.** Ten rentals, four route boats and the new ketch allocate 15 sets even when the ketch is hidden. Five owned types and two different loan hulls brought the live array to 22. The second loan started at index 84 in a buffer with indices 0–83. Direct typed-array writes lose its lights silently. Inactive test hulls retain their slots. The extra ketch brings the failure forward by one boat.

Size the glow batch for the base fleet and one owned and one test hull per sale type, four points each. Reuse freed slots if resetting the fleet. In `tests/marigold.py` allocate all five of each, draw the last at night and check its three navigation light sizes and the ketch cabin light.

### 12. The new slalom fixture earns cash for a record the loader discards · S · codex sol

`tests/parktest.py:126–140`, `src/app/loop.js:31–34`, `src/game/park.js:505–535`, `src/game/saves.js:93`

**Browser replay + source.** The test teleports to either side of each of nine gates one frame apart and accepts any positive time. Replaying those 18 positions with one park update each at 30 Hz paid $500 and wrote 0.53 s for best and last. Parsing the exported file returned an empty best table. The loader requires more than one second. This is a synthetic test defect. I found no evidence that a normally driven run finishes that quickly.

Advance a bounded amount of game time between gates in `tests/parktest.py`. Assert no misses, best and last through Continue, the first $500 once and no second first prize on an equal run. Keep the loader's plausibility filter.

### 13. The new tip toast switches languages halfway through · S · codex sol

`src/cheats/cheats.js:84,117–121`, `src/ui/hud.js:121–132`, `src/i18n/zh.js:2496`, `tools/i18n-extract.mjs:57–66`, `tests/cheat.py:32–34`

**Browser + catalogue.** Under zh-CN the heading translated and the second line remained “BIG TIPPER: $200,000”. The extractor sees the heading pattern. The subline comes from a handler return via a variable and is absent from the index. The cash assertion correctly verifies one payment.

Give the tip result an extractable text entry and a Chinese translation. Refresh `src/i18n/strings.en.json`. In `tests/i18ntest.py` execute TIPJAR in Chinese and require a translated subline with the same amount. Keep the code token unchanged.

## What I checked and found fine

- **Browser.** Local Chrome with SwiftShader at 480 × 270 on the source build ran `smoke` 23/23, `savetest` 57/57, `marigold` 16/16, `midspan` 7/7, `cheat` 29/29, `r004fixes` 35/35 and `unstuck` 12/12. Total 179 passed, zero failed. No page errors in those runs. The separate injected probes above are outside this total.
- **Story and saves.** #79 uses the deck height for both the midspan checkpoint and convertible. Under-deck rejection passed. #84 retained unsafe first awards across reload. #90 stages each legacy fixture once, repairs the east wall, retains the motel grant with its flag and locks the selected radio theme during REWIND until re-unlock. #89 closed after HELP with focus elsewhere. Schema 7 and the old filter alias still work. `EVENTS_ON` remains false at `src/game/events.js:21`.
- **Plan and code.** Parsed all 15 districts and 67 neighbourhoods. Compared the existing x/z zone labels with the phase 1 search boxes on a one-metre grid, including the proposed K9/K10, P7/P8 and L1/L2 cuts. No sampled label exceeded its box. The generic Lantern run was checked as L7. The arch station is 282.109 m after rounding. The O1–O6 walk order and six §3 location probes agree with today's parent labels. The warehouse at (−1040, 82) still says Galleria, as anticipated by T-066. Surface-aware water below a deck remains future work.
- **Decisions.** #80/#81/#83 feed T-054, T-059–T-062 and A12. The later D-008 override at lines 383–393 and board lines 44–45 keep the 4 × 2.8 km boundary, existing coordinates, open water and free Tide Knot promenade. Treat the earlier mainland geometry as superseded for phases 3–4. Today's `seaPull` at `src/world/layout.js:428–441` still describes the current islands. Expanding it awaits the redraw.
- **CI.** Recovery, Palisade jobs and all three new Python suites are selected. The extractor dependency is flagged. Local `node tools/i18n-extract.mjs --check` passed with 2,434 keys and 142 patterns. The existing T-064 work covers the broader catalogue and setup concerns from #86.

## Performance evidence

**Browser.** Compared the tracked R-005 endpoint with a local build of `7fe4574` using `tests/viewperf.py`, seed 5, SwiftShader, 480 × 270, separate tier starts, five warm-up and five sampled frames. Each cell gives median calls / triangles before → after. The anchorage camera looks from (40, 3, 245) to (52, 2, 285) at 19:00. The other three are standard views.

| View | Low | High |
| --- | ---: | ---: |
| Anchorage | 74 / 708580 → 74 / 703648 | 95 / 823192 → 95 / 812500 |
| Driftwood | 61 / 628878 → 61 / 628914 | 69 / 676671 → 69 / 676707 |
| Cove | 62 / 516136 → 62 / 516172 | 76 / 576245 → 76 / 576281 |
| Crown | 99 / 851748 → 99 / 852016 | 113 / 927489 → 113 / 927889 |

All 16 comparisons passed the +10% budget. Maximum increases were 0% calls and 0.04% triangles. Footprints, road props, doors, beach, parked and park checks returned empty lists on both builds and tiers. The short samples include crowd variation. They measure the combined range. Software timings cannot establish the phone gate.

Tracked HTML grew from 3,266,113 to 3,278,344 bytes (+12,231). The local source build measured 3,280,475 bytes including checkout line endings. This review adds zero game bytes, draw calls or triangles.

## Lead's decisions

*Recommendations for the dispatcher, 2026-12-20. Each remains open to lead review.*

1. **(provisional)** Accept #1 first. Extend T-080 to the no-world branch and require two loads.
2. **(provisional)** Accept #2 before the next release. Cover generated and restored names together.
3. **(provisional)** Accept #3 before the final ketch model. Preserve continuity through the return hour.
4. **(provisional)** Accept #4. Check the tank at the clearance decision for every lift source.
5. **(provisional)** Accept #5 for stationary occupancy only. Keep moving encounters in normal physics.
6. **(provisional)** Accept #6. Keep camera access and charge the full simulated course time.
7. **(provisional)** Accept #7. Limit the change to jump measurement and scoring. Coordinate vehicle edits with T-061 and T-052.
8. **(provisional)** Accept #8 alongside T-065 and T-066. Check the workflow owner before dispatch.
9. **(provisional)** Accept #9. Make traffic presence mandatory and promote the stabilised check to blocking.
10. **(provisional)** Accept #10 into T-065/T-068 acceptance before the map and HUD consume the data.
11. **(provisional)** Accept #11 with the fleet lighting work. Retain one glow batch.
12. **(provisional)** Accept #12 as a fixture change. Preserve the save validation threshold.
13. **(provisional)** Accept #13 in the next translation pass. Check the live toast alongside the catalogue.

## For the dispatcher

The R-006 claim at `docs/collab/BOARD.md:33` matches this file. Reconcile T-063 and T-080 at lines 29, 31 and 57–59 with #90. The last tracked rebuild at `181c250` covers #89. Verify the integrator rebuild includes #90 before release. For #76's claim check, the #77 squash also brought back T-042 and T-053 handoffs. They left the active folder again in `69b69f4`. Check stacked diffs for archived files before merging.

Keep T-054 ahead of TW1 and let TW2 proceed under the scale decision. Attach the phase 2 stop to the tour checklist. Record peak tab memory ≤512 MiB, navigation to title ≤8 s and longest arrival hold ≤1 s on the A15/4 GB floor. `tests/boottimes.py:73–81` distinguishes navigation from boot. Neither this run nor geometry totals certify that device.

Local first-parent history includes the #77 and #84 squash integrations recorded in `docs/collab/LOG.md:12`. The offline boundary left `gh pr list --state merged --base main --limit 40` and newer remote merges unverified. Reconcile against the live list and check for commits beyond `7fe4574`. No board, log, game or tracked build changes accompany this report.
