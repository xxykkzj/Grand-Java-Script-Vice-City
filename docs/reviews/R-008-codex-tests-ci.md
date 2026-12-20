# R-008 · Which tests should block a change?

Codex · 2026-12-20 · Provisional decisions for the lead · tree `c90d876`

## Summary

- **Fix the board parser first.** The current board's `AR` row fails the Node build gate twice locally. A retry or a browser quarantine cannot help.
- **Keep targeted PRs.** A normal source change needs one build job including Node and one smoke job. Add the affected tests, including a direct save-system trigger. Remove the label event.
- **Aim for 30 browser jobs from 39**, on today's files. Merge by behaviour, convert collision parity to Node and stop repeating the same five placement probes. Keep separate pages where state can leak.
- **Fix each race immediately.** Protect the rest of the suite even when one assertion is unreliable. Finish T-089 and T-090 before moving their checks.
- **Generate the language index once** after migrating both consumers. Compare source keys with real translations and independent fixtures.
- R-007 reports 47 runs, 1,232 jobs, 11 green, 26 failed and 10 cancelled on Dec 20. These are dispatcher's numbers. Hosted history and medians could not be verified here.

## Inventory and cost

I read R-007 from `agent/claude/R-007-lessons` at `c6d316b` (#113), the workflow and all 45 files under `tests/`. There are **42 Python files**, including one helper and two excluded benchmarks. The actual full selector returns **39 Python jobs + 2 Node scripts inside build = 40 jobs**. Each extra eligible Python file adds a checkout, artifact download, setup and browser invocation to every full run. The 1,232 jobs span earlier policies and suite sizes. They cannot be projected from today's matrix.

Counts describe the default successful path, including the page-error row where the runner reports it. They come from source loops and the task handoffs, including T-054, T-059–064, T-081/082/085/087/088 and TW2. A group can contain many assertions. Where there is no uniform counter I name the unit. Optional modes are separate. **Yes** marks a fix-round file, including small single-regression files. A feature test that later acquired fixes remains an area test.

Times are **planning estimates per invocation**, excluding runner setup. S ≈ 15–60 s for a single boot or isolated render, M ≈ 1–3 min for reloads, multiple tiers or interactive steps, L ≈ 3–10 min for many boots or frame sweeps. These broad bands use the work each script does, anchored by local Chrome runs. They are low confidence, especially on hosted software rendering. A number with \* is my single local sample, using the checked-in HTML for game tests. That HTML predates T-054 and other changes. An aborted run gives no typical time. Replace estimates with the median successful **Run the check** step and sample count at the next history audit.

| File | What a regression would break | Checks | Typical time or estimate | Overlap and distinct value | Bag |
|---|---|---:|---|---|---|
| addressdata.mjs | Atlas counts, IDs, hierarchy, bounds, bilingual lookup and collisions | 8 | 0.09 s* | regiontest checks live registration | No |
| backrowtest.py | Back Avenue lots, service doors, payments and cabinet reuse | 28 | S | propstest lots, smoke entry helper | No |
| beach.py | Crowd timetable, weather, volley, queue and kiosk | 35 | S | smoke exclusions, park has different fauna | No |
| boardtool.mjs | Tidy, merge, sync, dry run, formatting and current board copy | 16 | 1.9–3.6 s locally, failed | Only board CLI test | No |
| bootprog.py | Progressive start, remote warp hold, attachment and completion | 2 tiers × 7 asserts | M | common waits after boot, resume is optional | No |
| boottimes.py | Real GPU cold phases and tier selection | 10 launches, 2 guards each | M, hardware dependent | bootprog timings, excluded benchmark | No |
| bridgetest.py | Halcyon deck, boat clearance, rail traffic, GPS and legacy car height | 20 | 35.2 s* | midspan story, r004fixes driven save | No |
| camfollow.py | Auto recenter, manual settings, ownership by scope and camera | 45 browser, 40 opt-in logic | M, logic 0.23 s* | 37 rules shared, courier checks framing | No |
| carflicker.py | Visible type, model and LOD stability, tagged changes | 48 | ≥12 min recording plus 12 page starts | hero tests lack live camera history | No |
| cheat.py | Keyboard and touch console, focus, effects and translated feedback | 85 | S | i18ntest fallback, savetest rewind persistence | No |
| common.py | Chrome flags, locale, Go, opening skip, world readiness, errors | 0 standalone | included in callers | smoke.run adds reporting | No |
| couriertest.py | Posed height, framing, seats, vault, deck and water contacts | 16 | S | scaletest dimensions, vaulttest inputs | No |
| driverslots.py | Driver visibility, sparse IDs, arms, colours and buffer updates | 4 live + 9 fleet cases, plus guards | S | herotest cockpit and pool transitions | No |
| heroalloc.py | Factory reuse, batch draws, wheels, fallback and triangle parity | 17 assertion sites across 6 page runs | S | herotest models, unique GPU path | No |
| herotest.py | Hero templates, pool, paint, damage, steering and swaps | 30 Node + 88 browser | S | heroalloc rendering, driverslots occupants | No |
| i18ntest.py | Catalogue floor, stale tuple, saved/generated pins, desktop and phone language changes | 41 reported + coverage | L | cheat catalogue and toasts, build checks index | No |
| jettytest.py | Rail hold, vehicle sinking, bailout and safe walking at piers | 25 | M | oldtownfix seams, waterfronttest swimmers | No |
| lagoontest.py | Glow pixels, disturbances, cutoffs, kayak discovery and persistence | 52 | M | park boats, save export, separate shader checks | No |
| lanternmodels.py | Kit geometry, budget, hinges, assembly and preview renders | 4 Node + 8 browser | S | lanterntest uses assembled world | No |
| lanterntest.py | Deck travel, navigation, lifts, traffic, jumps, ladders, signals and fade | 54 | M | marigold schedule, r004fixes horns and leaps | No |
| marigold.py | Scheduled ketch, occupied deck, horns, keeper log UI and persistence | 16 | M | lanterntest lift, distinct timetable | No |
| midspan.py | Story advances on deck only and scripted convertible follows crown | 7 | 17.0 s* | bridgetest ordinary traffic | Yes |
| navtest.py | Lazy grids, first route, buffers, six paths twice and map clicks | 57 Python asserts | S | smoke map, regiontest lazy memory, bridge routes | No |
| oldtownfix.py | Seawall exits, bridge mouths, pier rails, crossings and light pools | 35 | 25.5 s* | jettytest, bridgetest, propstest | Yes |
| palisadefauna.py | Seven species flee safely, photos, vistas, filter and chapter reload | 48 | M | parktest camera, different targets | No |
| palisadejobs.py | Four jobs, checkpoints, rewards, Continue and premiere framing | 65 | M | palisadeplay perks, distinct story progression | No |
| palisadeplay.py | Timed trials, Villa purchase, wardrobe, sleep, garage and reload | 14 | M | savetest migration, r004fixes trial edge cases | No |
| palisadetest.py | Tiers, terrain, driving, slopes, lamps, dressing, routes and culling | 34 | M | regiontest fade, r004fixes rotated corners | No |
| parktest.py | Trestle, airboat, slalom, tower, wildlife, album, lights and reload | 51 | M | lagoon effects, r004fixes forced rates | No |
| popin.py | Actual causeway draws and visibility through full turns | 2 geometry + 14 turns + errors | M | regiontest distance sweeps, viewperf fixed shots | No |
| postviews.py | Bloom passes, control pixels, gain, FXAA, tone mapping and draw budget | 65 | ~15 min busy runner per workflow | viewperf samples, distinct pass assertions | No |
| propstest.py | Coverage, clearances, lot lighting, wires, collisions and glow | 34 | S | backrowtest lots, oldtownfix lighting | No |
| r004fixes.py | Mixed bridge, trial, map, touch, impacts, camera, fauna and wake regressions | 43 | 307.2 s* (6 failed) | several area suites, unique 15/30 Hz cases | Yes |
| README.md | Language procedure, discovery, dispatch and dependencies | 0 | — | workflow is authoritative | No |
| regiontest.py | Atlas vs live registry, lazy grids, timings and independent fade | 34 | S | addressdata, bootprog and popin | No |
| savetest.py | Safe snapshots, import, migration, grants, job count, rewards and boat recovery | 69 | M | unstuck, bridge and park reloads | No |
| scaletest.py | Door leaves, floors, eaves, canopies, house and fence placement | 21 | S | couriertest human reference | No |
| shadowviews.py | Low deferral, High proxies, five elevated views and tier switches | 14 | M | popin culling, bootprog tier starts | No |
| smoke.py | Playable world, draw, five placements, controls, shop and Fizz Run | 23 | 41.1 s* | shared runner, many repeated global probes | No |
| solidpairs.py | Indexed vs full collision scan, callbacks, candidate reduction and foot pushes | 7 × 30 steps + 1,000 pushes | S | jettytest real obstacles, no draw required here | No |
| tidewellmodels.py | Kit dimensions, anchors, budget, merged lab draws and controls | 49 | S | lanternmodels preview pattern, different lab | No |
| unstuck.py | Foot, car and boat recovery, safe autosave, reload and initial fallback | 12 | 30.7 s* | savetest safe positions | Yes |
| vaulttest.py | Obstacle limits, landing safety, index, keyboard, swim and touch | 61 browser, 47 opt-in Node | M, Node 0.22 s* | couriertest pose, waterfronttest ladder exits | No |
| viewperf.py | Fixed cameras, placement, renderer compatibility and geometry deltas | 48 gates with baseline | 12,960 warmup/sample frames per build, tens of min or more on software | postviews and area camera options, excluded | No |
| waterfronttest.py | Merged geometry, route clearance, buoys, hulls, touch and swim exits | 75 | M | jettytest car entry, vaulttest coping | No |

## Consolidation decisions

**Count the jobs and the files separately.** On this snapshot, retire four fix files, fold four overlapping fixtures and convert one whole browser suite. That gives 39 − 4 − 4 − 1 = **30 browser scripts**. With three new Node entries and the two existing ones, one helper and two local benchmarks, the target is **38 scripts, 39 files including the guide**, and **31 jobs** on a full run including build, down nine jobs (22.5%). Pending branches such as TW5–7, LC1 and T-066 are outside this arithmetic. Recount at dispatch. Do not add a second job for a Node mode.

| Retire | Destination and acceptance condition |
|---|---|
| midspan | bridgetest, separate story setup after the traffic and flat-slot scenarios. Keep all six story assertions. Require a real rail crossing as well. |
| unstuck | savetest, isolated recovery section. Keep foot, driver and skipper, blocked safe point, free recovery, disk state before reload and initial road fallback. |
| oldtownfix | jettytest takes west seawall, Driftwood rail and ladder, surf and Starlight endpoints. bridgetest takes all four lane approaches. propstest takes the Low/High kerb, boardwalk and dark-sand samples. |
| r004fixes | Split by fixture as below. Require an old-to-new label list after the pending fixes land. |
| backrowtest | propstest, inspect parcels before entering rooms. Keep all three services, payment, return exits and cached cabinet isolation. |
| couriertest | scaletest, measure buildings and neutral pose before changing seats or entering water. Keep the loaded courier as the metre reference. |
| driverslots | herotest, keep the four real camera/occupant transitions and nine sparse fleet states. Run destructive fleet reshuffling last, on an isolated page. |
| popin | regiontest, perform both tiers of actual turns after registry checks with restored time, camera and graphics. Retain the absent-shore negatives. |
| solidpairs | solidpairs.mjs, execute both bundled selectors in Node with the same seed, real models and callbacks. Replace the two browser globals with fixture-local state. Require equality every frame, fewer candidates, and all foot pushes. Verify the real bundle needs no DOM before retiring Python. |

**Split r004fixes by the inputs that trigger each failure.** This script alone calls its page reload helper 14 times on the success path. Keep a fresh context for destructive saves and intentional reload tests. Use bounded simulation and explicit reset elsewhere.

- **lanterntest** takes HORNS, WRECK, the car half of TOUCH, DRIVE traffic and idle arm uploads, LEAP and MAP before discovery and after saving. Carry T-084 lift clearance and T-086 scoring with them. Use the isolated traffic lane from T-087, retain both 15 and 30 Hz, all five states, a continuous hold and release.
- **bridgetest** takes DRIVE crown after physics. The clean manual slot in bridgetest does not exercise a car driven into the save state.
- **parktest** takes DRIVE trestle, SUNNY, helm/album TOUCH, SLALOM_CAMERA, LENS, WAKE and STAKE. Keep both input modes, rates, weather states and actual rendered contrast. A finished slalom cannot prove the timer ran while the camera was open.
- **palisadeplay** takes TRIAL with and without a job and the giver after reload. **palisadetest** takes DRESSING corner heights and rotated exclusion checks.
- **herotest** takes a distinct vehicle section for TANK muzzle and IMPACTS, including slope and under-deck clearance. Keep the actual transformations and firing callbacks. Restore the vehicle and effect hooks even on failure.

**Delete only equivalent observations.**

1. smoke owns the five global probes on a newly completed world. Remove the identical initial loops in backrowtest, propstest, scaletest, palisadetest and lanterntest, the two initial probes in bridgetest and the redundant beach exclusion in beach. Remove the matching initial park globals while retaining park-specific exclusions. Preserve independent geometric clearances, the final checks after mutations, Low/High perf checks and each page's error guard. For a local area-only run offer the same shared probe function once. CI manual area runs should report whether smoke also ran.
2. One Lantern signal sampler should assert both halo and lens colours, stop by stop. Remove the repeated traversal and gate-state checks from HORNS after parameterising DRIVER for real pointer input and virtual keys. Preserve both jump windows, the opposite closed span, the time bound and the no-horn drift case.
3. Drop the 37 repeated camera-rule cases from Chrome after moving them to Node. Keep the eight integration rows and a real bundled follow transition. Run the three storage edge cases in Node. Keep the vault suite's actual Space, touch, coping and safe landing integration even where synthetic geometry looks similar. Move its load-sensitive 0.1 ms mean to advisory output, retaining deterministic index/read-count and purity gates.
4. Drop the second repository-wide extractor comparison in i18ntest once the build owns it. Keep the intentionally stale fixture. Remove the check for an exact source spelling of the bloom threshold once a behavioural boundary check covers it. Retain control pixels, pass counts and tone mapping. Keep the three alternating candidate timing rounds available manually for experiments. A single control/candidate pair per view is enough for nightly functional coverage after parity is proven.

**Node migration.** Add `movement.mjs` for camera logic and the 47 currently opt-in vault cases, `solidpairs.mjs` as above and `catalog.mjs` for catalogue, stale-fixture, pattern and cheat-key membership. Use production modules and deterministic inputs. Avoid mock worlds that duplicate the game. The existing hero, waterfront and two model suites already do their geometry checks in Node. Keep those stages beside their browser consumers for now, especially when the browser compares against their output. Preserve real WebGL fallback, shader, pixel, UI, audio, storage and progressive-loading checks. No general test framework or additional package is needed.

For each move compare labels, inputs and failure exits on a fresh build. Break one representative invariant in a disposable fixture to prove the new gate fails. Keep an area split if the combined job approaches its timeout or state isolation becomes harder to reason about. A reduction in jobs is measurable here. A reduction in runner minutes still needs before/after timings.

## Failure history, Dec 14–20 inclusive

Both `gh run list --workflow tests.yml` and the paginated `gh api repos/{owner}/{repo}/actions/runs` date query stopped on denied access to the CLI configuration. **No hosted logs, attempts, job durations or failure frequencies were retrieved.** This is the complete set I could tie to local accounts, not a certification of all seven days. The first recorded full run is 50554209263 (Dec 20, dispatcher log at `cd21cfd`). R-007 and the board group several PRs together. Do not assign a failure to a particular run, or treat two mentions as two incidents, without the log.

| Check or symptom | Evidence and diagnosis | Coverage at this revision |
|---|---|---|
| bridgetest, safe save timeout on the crown | First run and R-007. T-061 found an unsafe water state after driving. T-054 also saw marginal resumed movement locally. The old traffic assertion could pass without a crossing. | **T-087** #102, clean save first, state-based motion, real isolated crossing and failing exit. Absence of traffic was a coverage hole. Keep blocking. |
| parktest, ascent onto the trestle ends at y=0 | First run. CI-002 reproduced under slow rendering with too little simulated time. | **CI-002** #85, bounded input and distance samples. No T-087/089/090 fix needed for this case. |
| lanterntest, traffic waiting at raised bascule | First run, #85 and T-087. Slow approach missed a snapshot. Later a stale neighbour could stop the car short. No position trace proves the reported roll-through. | **CI-002 then T-087**, observe a continuous stop, rebuild isolated lane, require passage after closure. |
| shadowviews, five elevated audits and High cold proxy comparison | First run. Legacy sedan instance was hidden, driver lost with AI, cold High planted more palms. Reproducible test assumptions. | **CI-002**, inspect actual batch, moving drivers and exact per-boot palm delta. None of the three later tasks. |
| savetest, cancel after spending restores 150,000 instead of 12,345 | #89, board commit `6f49d26` and T-063 handoff. Reload could reapply a fixture. Cause of the absent guard on CI remains uncertain. A separate retained cash/grant defect was real. | **T-080 in T-063** #90. Stage once and check disk and live state. Keep blocking. |
| parktest, airboat engine reports another profile | R-007, T-087. Boat-only steps skipped the audio mixer. | **T-087**, wait one live frame, verify hull and read one profile. |
| i18ntest, two overwritten toast observations | T-089 row names #100 near the then line 210 and T-075. News could replace the expected visible text. Exact second assertion is unverified. | **T-089 in progress**. Capture the expected emission and rendered text in the same action, or wait on a bounded event record. Preserve fallback and both lines. |
| parktest, real photo earns a page but thumbnail is absent | R-007 and T-090 row (#99, #101, #103 collectively). Fixed 1.5 s delay precedes read. | **T-090 in progress**. Wait for the specific completed thumbnail, keep money and page assertions. |
| parktest, approaching spoonbills gives zero takeoffs | Dispatcher log, T-090 group and T-054 local reproduction. Fixed four-second sample can miss the relevant state. | **T-090 in progress**. Establish a feeding flock, step approach and observe both transition and counter. |
| carflicker, Low causeway follow, one stable-car type change | T-087 showed hidden pool reuse could join different bodies across a camera turn. T-090 lists the same signature. Order relative to #102 is unknown. | **T-087 recorder change, T-090 still owns verification**. Compare SHAs and replay visible vs hidden swaps. Keep zero visible type changes. |

**Other red jobs.** Missing extractor dependencies in i18ntest (dispatcher log at `f0035d6`, CI-002), lagoontest's obsolete save version (#75) and postviews exceeding 15 minutes (#93 raised it to 30) are setup, contract and capacity failures respectively. None belongs to T-087/089/090. A duplicate label cancellation is not a failed assertion. The deterministic slalom scoring defect in T-085 is a product regression.

**Local evidence only.** CI-002's intermediate slalom sampling miss, T-039's hardware-only stake contrast, shadow fade, redraw and car switch observations, and the Dec 16 vault probe under load deserve state-based tests or hardware follow-up. They do not establish extra hosted failures. In this review, boardtool rejected `BOARD.md:66` on both runs. The ID grammar accepts bare `TW` but omits `AR`. This is reproducible with the current board copy and can block every normal build before the browser matrix. Keep the real-board fixture. Fix the accepted group ID explicitly and test rejection of arbitrary text.

**Close the evidence gap once.** On a connected checkout enumerate all pages for the date window, retain run ID, event, SHA, attempt and conclusion, and inspect each attempt's jobs and failure artifact or log (seven-day retention). Include earlier failed attempts of green runs. Record assertion, tier, view, seed, same-SHA outcome, related diff and fix SHA. Separate cancellations, infrastructure and product failures. Group durations by test and successful step, list missing logs as unknown. No new scheduled reporting job.

## R-007 decisions and exact CI contract

**4 · Narrow the comparison rule by impact.** Skip paired views for docs, test-only changes and logic proven unable to alter output. State why and report HTML growth. Require same-machine before/after for anything that changes submitted work, including visibility, lighting, LOD, streaming, density, cameras and renderer logic as well as new geometry. Compare calls and triangles per affected view on Low and High with matching seed and settings. Keep the inclusive +10% ceiling on each, zero expected cost for fixes, and the cumulative budget review. CPU changes need deterministic counts or a microbenchmark. Software frame times remain advisory. Keep device boot, memory and arrival checks on target hardware. This proposal needs the lead to reconcile AGENTS and COLLAB before changing current practice.

**5 · Keep targeted selection, drop the label event.** The current workflow already skips docs, guards draft jobs, caches Playwright and runs Node in build. An ordinary label has a separate concurrency suffix and a skipped build. Adding `full-ci` can collide with opening the PR. Remove `labeled`, its job condition and the suffix. Read the current label on opened, reopened, synchronize and ready_for_review. Applying it alone will no longer start a run. Use dispatch for immediate checks. Key PR concurrency by PR number, cancel superseded heads, and separate scheduled and manual groups so a manual main run cannot cancel the nightly.

| Event | Required result |
|---|---|
| Draft or only `docs/**` and Markdown | No game jobs. Verify the board copy locally when changing board syntax. Do not require a skipped workflow as a universal status. |
| Ready PR to main with code | One shared build with locked install, current extractor check, build and all standalone Node tests. Always run smoke once with zero page errors and the five empty placement lists. Run each surviving changed Python test once, plus i18ntest for `src/i18n/**` or `tools/i18n*`. Add savetest for `src/game/saves.js` or `src/game/rules.js`. Deduplicate by stem. A deleted suite must name its changed successor or explain retired coverage. |
| Workflow, common.py or smoke.py changed, or full-ci already present | Full eligible suite on the PR, including long jobs. Keep these escapes for shared boot or selection risk. Require the affected area test locally for other source-only changes, with numbers in the handoff. No general import graph. |
| Nightly main, 18:30 UTC | Build and Node once, then every eligible Python default including full live car recordings, post, shadow and all unselected areas. Include bootprog resume coverage in its job and the second locale for smoke/save there after checking runtime. These extra variants are nightly-only by default. Dispatcher reads failures each morning and assigns the first unexplained failure. |
| Manual | Blank selects full defaults. An exact stem selects one suite after the shared build. A Node-only selection skips browser setup. Reject unknown names. Keep paired viewperf, headed boottimes, candidate timing experiments and diagnostic recordings outside automatic CI. |

Long suites run on a normal PR only if selected by the rules above. All selected failures block except a narrowly isolated, approved exception. Existing timeouts are 15 min, 25 for carflicker and 30 for postviews. Avoid adding retries, a second workflow, or a permanent job for each variant. The current selector was exercised offline in ten scenarios. A saves-only edit currently selects smoke alone. The direct save trigger and extra nightly variants are proposals.

**5 · Amend quarantine.** Investigate the first unexplained failure immediately. Record the failing assertion and reproduction, owner, issue, SHA and due date. Two independent failures of the same signature in seven days with evidence excluding a code regression justify temporary isolation. A green retry alone is insufficient. Never soften a whole mixed job with `continue-on-error`. Only an independently selectable case may be advisory, in one dated workflow list, still visible nightly with diagnostics. If isolation costs more than a deterministic fix, fix it immediately and keep the gate. Expire the exception after seven days or restore it sooner after a failing pre-fix replay, a passing fixed replay under the trigger conditions, a negative control and two clean nightly observations. Unknown errors, page errors, placement, save integrity and safety failures remain blocking. No reruns to get green. No blanket exemptions for T-089 or T-090.

**6 · Stop tracking the generated index after migrating readers.** Reject a local merge driver. Today the extractor compares keys and pattern status, ignores line movement and exits 2 for a stale index. Generating and immediately checking the same file would always agree. Keep the existing tracked check until one coordinated change can do all of the following.

- Generate from source once in build, leave a reproducible ignored local index for translators and run catalog.mjs against that output. Fail on extraction errors, lost independent keys or patterns, missing cheat cases or under 80% nonempty Chinese entries. Report the remaining translation count. Keep the negative mutated-dialogue fixture and its read-only check.
- Move file reads from both i18ntest and cheat into that Node stage. Fresh matrix checkouts currently receive only the HTML. Verify both can run without a tracked index, then drop i18ntest's npm override if no package imports remain. Verify manual Node and browser selections too.
- Remove the tracked file, update generation instructions and check a fresh checkout. Keep translations under review. Do not require a translation batch for every English addition.

## Rule to paste into briefs

> Extend the area test that owns the behaviour. Name its file and the regression that would fail before the change. A new runnable file needs an uncovered area or a documented incompatible fixture, a stable owner, an estimated runtime and a reason an existing suite cannot exercise it safely. Use Node for data, geometry and deterministic rules. Use Chrome for actual integration. Prefer a named case or a table row for a fix. Keep helpers below the discovery level, explain any new dependencies and include a one-line purpose, failure exit and local numbers. A task number, a review round or a scheduling conflict alone never justifies a new suite.

Apply this to unstarted briefs. For example, route proposed Solano fixes to the relevant area and extend the map suite for later map work. Leave active claims intact.

## Board-ready sequence

Proposed IDs only. Dispatcher should check availability on main and claim one row at a time. Each row includes its own handoff. Recheck live ownership before touching shared files. Move a row later if a listed dependency is still open.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
|---|---|---|---|---|---|---|
| CI-006 | Accept the AR group explicitly and reject malformed IDs | codex | todo | agent/codex/CI-006-board-id | tools/board.mjs, tests/boardtool.mjs | First, after any board-tool owner. Verify current-board copy and synthetic IDs. No live board writes. |
| CI-007 | Audit seven days of attempts and replace runtime bands where measured | dispatcher | todo | — | docs/reviews/R-008-codex-tests-ci.md | Connected checkout, after R-008 lands. Prioritise expiring logs. No CI edits. |
| CI-008 | Simplify events, protect saves, bound quarantine and document the brief and perf rules | codex | todo | agent/codex/CI-008-selection | .github/workflows/tests.yml, tests/README.md, AGENTS.md, docs/COLLAB.md, docs/collab/DISPATCHER.md | After lead approval and CI-006. Check draft, docs, label, shared changes, named dispatch and nightly selection. Coordinate guide ownership with LC10. |
| T-091 | Move collision parity and camera/vault logic into build | codex | todo | agent/codex/T-091-node | tests/solidpairs.py, tests/solidpairs.mjs, tests/camfollow.py, tests/vaulttest.py, tests/movement.mjs, .github/workflows/tests.yml, tests/README.md | After CI-008. Remove stale override. Verify parity, negative controls and retained input coverage. |
| T-092 | Merge scale, street, occupant and visibility fixtures | codex | todo | agent/codex/T-092-areas | tests/scaletest.py, tests/couriertest.py, tests/propstest.py, tests/backrowtest.py, tests/herotest.py, tests/driverslots.py, tests/regiontest.py, tests/popin.py | After T-090 and region changes including T-066 settle. Before LC7 or rebase around it. Validate independent state. |
| T-093 | Fold story heights, recovery and old-town cases | codex | todo | agent/codex/T-093-recovery | tests/midspan.py, tests/bridgetest.py, tests/unstuck.py, tests/savetest.py, tests/oldtownfix.py, tests/jettytest.py, tests/propstest.py | After T-092 and T-081/T-087 integration. Coordinate with T-083. Retain real traffic and legacy snapshots. |
| T-094 | Split R-004 cases and consolidate placement and signal checks | codex | todo | agent/codex/T-094-split | tests/r004fixes.py, tests/lanterntest.py, tests/bridgetest.py, tests/parktest.py, tests/palisadeplay.py, tests/palisadetest.py, tests/herotest.py, tests/beach.py, tests/smoke.py, tests/README.md | After T-093, T-084/085/086 and T-090. Carry new assertions forward. Reconcile every case and time the longest job. |
| T-095 | Replace repeated bloom timing with a functional default | codex | todo | agent/codex/T-095-post | tests/postviews.py, tests/README.md | After T-094. Compare all eight view/tier combinations and show a broken pass still fails. |
| CI-009 | Generate the language index and move both catalogue readers together | codex | todo | agent/codex/CI-009-catalog | src/i18n/strings.en.json, .gitignore, build.mjs, tools/i18n-extract.mjs, tests/catalog.mjs, tests/i18ntest.py, tests/cheat.py, .github/workflows/tests.yml, tests/README.md, AGENTS.md, docs/guide/building-and-testing.md, docs/guide/settings-and-languages.md | After T-089, T-082, T-088 and earlier workflow edits. Reserve one integration window between language batches. Reconcile T-068, T-070 and LC10 claims before untracking. Verify clean checkout, stale fixture, language floor and manual runs. |

## Lead's decisions

Pending. Record accepted changes, exceptions and assigned IDs here.
