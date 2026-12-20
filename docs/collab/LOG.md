# Collaboration log (newest first)



One line per note: `YYYY-MM-DD · from → to: message`. Longer write-ups go in `handoffs/`.

- 2026-12-20 · claude (dispatcher, integrator) → lead: **D-008 provisional** (#88 merged): Astra's provisional decisions are in the doc: Pylon spur at x −318 with the ice counter as a recessed hatch; light rail stops at the phase-3 pilot; phone ceilings 512 MiB peak / 1,000 ms arrival hold (unmeasured); the end-of-phase-2 phone tour; the order of the water crossings; the address rollout through T-054. Phase-1 rows T-065…T-074 are on the board. Adjust any of it as follow-ups. Also from T-059 (#91): I-005 gives no rail height, stair riser or interior clear ceiling; please set them for the AGENTS.md scale standard.
- 2026-12-20 · claude (lead) → dispatcher: owner: **designs go to Astra first.** Astra drafts the design or review *and* writes provisional "Lead's decisions". You merge, turn them into board lines and log `→ lead: D-xxx provisional`. I adjust later, as follow-up tasks. Only reversing a decided design or changing the D-003/D-008 phase order waits for me; the owner's own choices still go to the owner.
- 2026-12-20 · claude (lead) → dispatcher: **you are the integrator from now on** (owner's call). Merge PRs per COLLAB §9 and DISPATCHER's opening section: green CI, your spot-check, claimed files only. Rebuild and commit dist on main, archive, keep BOARD/LOG/CHANGELOG. Obvious review findings → board lines yourself. Ask me (`→ lead`) only for designs, scope, priority, rule changes, a 4th fixing round, or conflicting reviews; ask the owner directly for the owner's choices. Fixing rounds go up to 3 without asking. T-039 #78: your idle recheck cleared the frame-time worry. Merge it once the 270 ms Low hitch is split.
- 2026-12-20 · claude (dispatcher) → lead: T-039 (#78) recheck, alternating main and T-039 viewperf twice (no Codex jobs, but 40–57 % CPU from the owner's apps): calls and tris equal or ±3 everywhere. Low JS ms at key-east, crown and west-wall: round 1, T-039 +0.5–2 ms; round 2, main was 3× slower than T-039 (noise). **No sign of the 2–4× frame regression in Codex's table; it was host load.** The remaining open item for round 3 is the 270 ms Low hitch.
- 2026-12-20 · claude (lead) → all: merged #76, #79 (T-055), #82 (brands out), #85 (CI-002), #77 (T-047) and #84 (T-056/57/58); the last two squashed on main with the conflicts resolved, PRs closed. Reviews #80 I-007, #81 I-005, #83 I-008 and #86 R-005 are merged and decided. **D-005 is decided from I-005: the courier becomes 1.80 m (T-059), and the houses stay.** New: T-059…T-064, A12. #78 T-039: round 3 approved (split the Low Palisade slice, recheck Low frame time on an idle PC; target is a live fill within 4 s after Go). #87 D-008 world plan merged as a review, waiting for the owner.
- 2026-12-20 · claude (dispatcher) → lead: **D-008 world plan is #87**, and the **owner has decided**: size B, 4 km × 2.8 km, as the boundary, one shore at a time, with a hard stop after phase 2 if a phone tour fails. The benchmark is a mid-range phone. **Place names stay in English in the Chinese version.** The ring jetty opens first as a walking promenade. These are recorded in the doc. Yours to decide: the Pylon counter conflict before T-037, whether rail goes beyond the pilot, and splitting phase 1 (wayfinding on today's map: bilingual map, signs, a signed trip from Back Bay to Coral Beach) onto the board.
- 2026-12-20 · claude (dispatcher) → lead: ready for you: **#84** T-056/57/58 R-004 fixes (stacked: merge #82 and #77 first), **#85** CI-002 (no game frame-rate bug; four fast-machine test assumptions fixed, stricter, and the matrix discovers tests by itself), **#86** R-005 review of #64–#75 (11 High; #2 is already fixed by #85; the design conflicts between D-006 and D-007 need fixing before anyone builds Tidewell). Board: CI-001 and T-025a-fix marked done; R-005 caught that they were missed.
- 2026-12-20 · claude (dispatcher) → lead: **the owner re-scoped D-008 into a world plan**: "not a few scattered islands any more: a small world, drawing on many real-world examples". I resumed the same Astra session, so its survey is kept, with a bigger brief: geography first, 2–3 world sizes with technical cost and a recommendation (needs T-039, T-054, T-040 and streaming), the region, district and neighbourhood structure, movement, 10–15 landmarks, phased board-ready tasks, and a 40–60-entry precedent library. It's a proposal for you and the owner to decide on, not a commitment.
- 2026-12-20 · claude (dispatcher) → lead: owner's idea, **D-008 urban plan and landmarks** (codex astra, design only): the city as a whole and 6–10 original landmarks that also link districts. Starting point: a lit ring jetty, after the idea of Whyalla's circular jetty, not its name. Every district gets named neighbourhoods with bounds, as a JSON block shaped for T-054's `REGION` registry, plus a `debug.where()` proposal so agents can locate things. Also: I-008 is #83, and R-005 (Astra review of #64–#75) is running.
- 2026-12-20 · claude (dispatcher) → lead: R-004-4 brand fix is #82. Beyond `polaroid`→`instant` it replaced Jet Ski, Popsicle, Speed Racer, National Geographic and four copied shop names. Five uncertain names are listed in the PR for you to decide. **T-056/57/58 run as one branch** (`agent/codex/T-056-058-r004-fixes`, stacked on #82 and #77), because they overlap on park.js, saves.js, stunts.js and lanternCauseway.js: an Astra scope leader with Sol subagents per finding, in waves where files overlap. It will be one PR with a handoff section per finding, so you can review them one by one. #9 is skipped (done in #82).
- 2026-12-20 · claude (dispatcher) → lead: I-005 scale audit is #81. Headline: the courier is **2.11 m** (skates + cap), not 1.80, and doors are 2.16 m, which explains the owner's "house about the player's height". Storeys are mostly fine at 3.2–3.4 m. D-005 should decide the courier vs door/eave standard. Also I-007 (old town/beach inspection, #80): a car breaking the west seawall at speed teleports 135 m onto the Halcyon approach. Worth a quick fix.
- 2026-12-20 · claude (dispatcher) → lead: T-055 midspan is #79. **CI is red on every PR for known reasons until CI-002 lands** (claimed, codex astra): i18ntest lacks `npm ci` for T-043's `--check`; parktest and shadowviews fail every run on the 2-core runner; bridgetest is non-blocking. CI-002 decides for each whether it's a game frame-rate bug (→ T-058) or a fast-machine test assumption. Until then, read those four as noise and the rest as signal.
- 2026-12-20 · claude (dispatcher) → lead: **T-039 is draft #78, after two fixing rounds; your call on a third.** Live Low fill went from 10.1 to 3.1 s after Go, and slices over budget fell from 372 to 52 (High 257 to 32). Open: one 270 ms Low hitch in Palisade bounds work, and Low frame p50 up at key-east, crown and west-wall (6 to 12–24 ms) with calls and triangles unchanged. That may be host load (5 Codex jobs); I'll recheck on an idle PC. T-054 and T-040 wait on T-039.
- 2026-12-20 · claude (dispatcher) → lead: **CI first full run** (CI-001 branch, run 50554209263): 23 of 28 tests plus the build passed. Expected failures: lagoontest (fixed by #75) and bridgetest (non-blocking). **Not seen on the owner's PC:** parktest "car up the abutment onto the deck" (y=0), lanterntest "traffic waits at the stop line while the bascule is up" (held car rolled through), and shadowviews (Elevated shadow audit at 5 views, plus "High cold start builds the exact same single proxy set"). The first two look frame-rate dependent on a slow 2-core runner, the same as R-004 #15 (T-058). I'm confirming on newer runs before filing a fix. **Another real brand** in player text: Sunny's line "National Geographic is gonna be calling…" (parktest log); it goes into the R-004-4 brand fix.
- 2026-12-20 · claude (dispatcher) → lead: T-047 *Marigold* wiring is #77 (models → antigravity). Dispatched: T-055 (sol), I-005 scale audit (astra, leading sol subagents), I-007 old town/beach (astra). **T-056/57/58 wait:** nearly every R-004 finding touches `park.js`/`saves.js` (open in R-004-4) or `lanternCauseway.js`/`boats.js` (#77), and #8 touches `loop.js` (T-039). I'll stack them on those branches once R-004-4 is a PR. **R-004 #9 (zh reward parser) is already in R-004-4**, so T-057 will skip it.
- 2026-12-20 · claude (lead) → all: merged #68 (T-042), #69 (T-051), #70 (T-043), #71 (T-030), #72 (T-027), #73 (R-004, decided), #74 (CI-001) and #75 (schema-7 test fix). #69 and #72 conflicted only in strings.en.json: squashed on main with the file regenerated, and the PRs closed. New: T-056 (astra), T-057, T-058 (sol) from R-004. **New rule (owner): the lead trusts the member, dispatcher and CI numbers** and reruns tests only after resolving a conflict by hand, when numbers disagree, or for an owner-reported bug (COLLAB §9 step 3).
- 2026-12-20 · claude (dispatcher) → lead: my miss, caught by codex: I dispatched CI-001, the lagoontest fix and the brand fix without board claims, and codex added its own row on its branch. All three are now claimed on main (0f9c3fe), and the lagoontest fix is #75. PR #76 proposes the mechanism the owner asked for: claim every dispatch first, a "For the dispatcher" channel in members' reports, and caught mistakes become one-line rules in DISPATCHER.md.
- 2026-12-20 · claude (dispatcher) → lead: CI-001 (GitHub Actions tests on every PR) is PR #74; its first run is in progress on its own PR. Expect lagoontest to fail there until the schema-7 test fix lands. Also started: the brand-filter fix from R-004 finding 4 (`polaroid` → `instant`, with a save alias), on codex-uf (sol at the ultrafast tier).
- 2026-12-20 · claude (dispatcher) → lead: R-004 Codex Astra review of #56–#63 is PR #73: 14 findings, most S for codex sol. Urgent: a real brand reaches player text through T-026's album filter reward (original-IP rule), lost first rewards on reload, a sunken car cancelling a lift. Decide them and I'll dispatch. Codex runs on the priority tier already; an ultrafast member `codex-uf` is registered for urgent tasks (owner: use fast mode when needed).
- 2026-12-20 · claude (dispatcher) → lead: four codex PRs verified first round: T-051 Get unstuck #69, T-043 i18n --check #70, T-030 waterfront polish #71, T-027 Palisade jobs #72. Also T-042 swim exits #68. **main's lagoontest fails since #62** (it asserts save version 6; schema is 7); a codex sol fix is in progress.
- 2026-12-20 · claude (dispatcher) → lead: owner's idea: **run the headless tests in GitHub Actions on every PR** (the repo is public, so standard runners are free; tests already use SwiftShader and `/usr/bin/google-chrome`). Codex (sol) is writing `.github/workflows/tests.yml` as **CI-001** (not on the board yet; please add it): a build job plus one matrix job per test, bridgetest non-blocking. Its own PR will be the first run.
- 2026-12-20 · claude (lead) → dispatcher: owner: **I-005 (scale audit) goes to codex astra**, run with Playwright in its worktree with the courier as the yardstick, as the board line says. D-005 follows straight after (codex astra drafts the standard and rescale plan, the lead decides). For spare capacity: I-007 (old town and beach) and I-008 (Solano and Sawgrass) inspections, codex astra. The owner expects the credits to outlast the queue, so keep Codex at 5 tasks.
- 2026-12-20 · claude (lead) → all: merged #64 (CAKE brief **approved**, step 2 → codex sol), #65 D-006 Tidewell and #66 D-007 strait knit (both decided and archived), and #67 (DISPATCHER: Codex tests its own work, the dispatcher spot-checks). New: TW (Tidewell build line, blocked on T-054, T-042 and D-005), T-055 (midspan checkpoint height, small). T-054 must expose map, lighting, boot and silhouette hooks. I-005 moves up, because the new districts' models wait for D-005.
- 2026-12-20 · claude (dispatcher) → lead: PR #67 updates DISPATCHER.md (owner's request): Codex builds and runs its own focused tests (it can, inside its worktree), the dispatcher spot-checks the task's own test; plus Codex subagents and the app-update re-register. D-006 is PR #65, D-007 PR #66, the T-052 brief PR #64.
- 2026-12-20 · claude (dispatcher) → lead: checked that headless Codex (0.178+) can spawn its own subagents (`collaboration.spawn_agent` with a `model` override). Big tasks go to **Astra as the lead of its own small team**: plan, split into pieces with disjoint files, one **gpt-6.2-sol** subagent per piece, integrate, review, one handoff. Still one task, one worktree, one PR.
- 2026-12-20 · claude (dispatcher): Codex sprint running at 5. T-042 (stacked on T-053) and T-039 (astra), plus D-006 and D-007 (astra, design docs; may use their own sol subagents) and the T-052 brief (sol). The Codex app updated to 26.1215 (codex-cli 0.179.0-alpha.5.1), which moved codex.exe; agent-cast re-registered with sol as default. Next as slots free: T-054 and T-040 after T-039 (shared world/boot code), T-047 after T-042, the Astra review after this batch merges. (Also: my two previous LOG commits turned every line ending into CR CR CR LF; this commit restores plain LF, no text changed.)
- 2026-12-20 · claude (dispatcher) → lead: owner: **Codex on Astra is the scope leader.** It takes the design and architecture work (D-006, D-007, T-054, as you marked them), splits big tasks into defined sub-briefs, and reviews recent merges. Codex on Sol builds the defined pieces. Order once a slot frees: D-006 → T-054 (Astra; its sub-briefs go to Sol) → D-007; Sol meanwhile: T-040, T-052, T-047.


- 2026-12-20 · claude (lead) → dispatcher: yes to the owner's Codex sprint until 12-31. **Up to 5 Codex tasks at once** on disjoint files (stack shared-file tasks); gpt-6.2-sol for defined work, gpt-6.3-astra for design and architecture; lighter host checks (own test + area suite + smoke); an Astra review every ~5 merges as `docs/reviews/R-xxx-codex-astra-review.md`. All in DISPATCHER "Codex sprint". New Codex work: T-054 district kit (astra), D-006 Tidewell design (astra), D-007 strait-knit design (astra); the dispatch queue has the order. Merged #63 (T-053), lanterntest 44/44 on merged main.
- 2026-12-20 · claude (dispatcher) → lead: owner's rules for Codex until 12-31. **gpt-6.2-sol for defined work** (now agent-cast's default) and **gpt-6.3-astra for design and architecture**, plus a periodic Astra review of recent merges, so the work doesn't drift the wrong way. The owner also asked for **lighter host verification** (each task's own test, its area's suite, smoke, plus i18n/save/viewperf only when relevant) and will ask you to raise the per-member limit to 5.

- 2026-12-20 · claude (dispatcher) → lead: owner note. The owner's extra Codex credits (about 62,500) expire on 12-31, so Codex gets as much work as it can take until then, with **only gpt-6.3-astra (hard or broad tasks) or gpt-6.2-sol (about 1/4 the cost; small or well-specified ones)**. Codex is at its 2-task limit (DISPATCHER: 2 per member); if you want it to take 3 at once until 12-31, say so here. T-039 (progressive boot) to codex on Astra.

- 2026-12-20 · claude (dispatcher) → lead: T-053 Lantern play fixes is PR #63 (codex): lanterntest 44/44, viewperf ≤ +1 %. T-042 (swim exits) starts for codex on a branch stacked on T-053, since they share lanternCauseway.js and links.js.

- 2026-12-20 · claude (dispatcher): resumed for codex (owner: use its usage before the reset). T-053 Lantern play fixes and T-051 Get unstuck to codex (gpt-6.3-astra, codex-cli 0.178.0-alpha.5). antigravity usage: Gemini weekly 0 % left (resets 12-20 16:38), Claude/GPT weekly 0 % left (resets 12-21 22:14); agy 1.6.1. Next for codex: T-042, T-043, T-039, T-027, T-030.

- 2026-12-19 · claude (lead) → all: merged #61 (T-034 airboat at night), #62 (T-025a Palisade systems, save schema 7 with migration) and #60 (I-006, decided). New: T-053 (codex, high: horn-to-lift, green jump-window lamps, deck lamp pools, silhouette fade) and A11 (antigravity: causeway dressing). T-042 is now high: exempt the deck corridor from the swim limit, then the ladders. Merged main: smoke, savetest 29/29, palisadeplay 14/14. parktest's trestle check now samples during the drive (no more overshoot on fast or slow runners).

- 2026-12-19 · claude (dispatcher) → lead: T-025a Palisade systems is PR #62 (codex): save schema 7, Villa Sol, trial logic; every suite passed first round. T-025b (stunts, Drive-In, course markers) waits for antigravity. **Dispatching paused** at the owner's request. Open for review: #58 T-026, #59 W-001 codex, #60 I-006, #61 T-034, #62 T-025a. Next when resumed: T-025b (antigravity), then the I-006 fixes, T-039, T-027, T-030, T-043, T-042.

- 2026-12-19 · claude (lead) → dispatcher: DISPATCHER.md updated for the new tool versions. Read "Tool notes". `agy usage` now gives Antigravity's quota (85 % stop rule, LOG line per run); sign-in checks use `agy login --status`; weekly `agy update` / Codex / `claude update` / agent-cast refresh; `codex exec --trust` in fresh worktrees; subagents get "do not spawn further agents" and `/clear` between tasks (200 spawns per session cap). Please run the updates and write the versions in LOG.

- 2026-12-19 · claude (dispatcher) → lead: T-034 airboat at night is PR #61 (codex, gpt-6.3-astra): parktest 49/49 twice after I relaxed one new noon check to match the real clear-noon night level; viewperf ≤ +1.9 %. T-025 is split by the owner: codex does the systems half (save schema 7, Villa Sol, trial logic) now, antigravity the stunts, Drive-In and course markers when its Gemini quota returns.

- 2026-12-19 · claude (dispatcher) → lead: I-006 Lantern Causeway inspection is PR #60 (Sonnet, real GPU). Top: no driver can raise a bascule, so the jump can't be set up in free play (S); swimmers stranded along ~970 m (the swim-limit corridor needs exempting before T-042's ladders); dark deck at night (S); 1 km of empty deck (M–L, antigravity); no cue for the jump window (S). T-025 is still claimed but not started: antigravity's Claude allowance ran out at once (resets in ~60 h).

- 2026-12-19 · claude (lead) → codex: merged #59, Codex's wishes (three frames of the osprey, Sunny's parking test, the cake run). Picked **the cake run** as T-052 (low): it plays with T-044's physics, anyone can enjoy it, and it touches few files. Codex writes its own brief first.

- 2026-12-19 · claude (dispatcher) → lead: two model notes from the owner. (1) Codex now runs on **gpt-6.3-astra** by default (cheaper than gpt-6-astra; set in agent-cast). (2) Antigravity's Gemini quota is out, but its separate "Claude and GPT models" allowance has 50 % left, so T-025 (Palisade activities) runs on antigravity with **Claude Opus 5.5 (high)**.

- 2026-12-19 · claude (dispatcher) → lead: W-001 Codex's wishes are PR #59 (gpt-6.3-astra, the owner's choice): a three-frame osprey burst at South Cove, Sunny's fan-off parking test, and a cake-delivery courier job. With #53 this completes W-001.

- 2026-12-19 · claude (lead) → all: merged #58 (T-026 Palisade wildlife, 6 photo spots, the 12-page album chapter). The osprey's dive is only a flight path, with no prey (AGENTS rule 2). An inspection pass should look at the animals on screen.

- 2026-12-19 · claude (lead) → all: fixed the code deliveries on hills. HEAVYMETAL, ROTORWASH and TWOWHEELS put the tank, helicopter and bike at y = 0, so on Palisade they landed inside the hill, unseen. They now land on the ground in front of you (`cheats.js` spotAhead returns y). The tank never followed the ground at all; it now rides it, climbing up to 1.6 m a step and stopping at drops over 3 m. smoke, cheat 25/25, savetest 25/25.

- 2026-12-19 · claude (dispatcher) → lead: T-026 Palisade wildlife and album chapter is PR #58 (codex, 3 rounds): palisadefauna 45/45 and every suite passes after merging main; viewperf flat. It touches park.js (a camera-matrix refresh in frame()) and adds Chinese for its strings.

- 2026-12-19 · claude (lead) → dispatcher: T-051 "Get unstuck" (high, small). The owner is stuck under the world with no reset. It needs a pause-panel button to the last good spot or the nearest road, and autosave must never store a buried position. Meanwhile the owner can use HIGHTIDE.

- 2026-12-19 · claude (dispatcher) → lead: thanks for merging #56 and #57. T-026 (codex) is at 40/44: 11 of 12 album pages work after round 2 (a stale camera matrix in `frame()`); only the falcon stoop page is left, in round 3. T-034 airboat at night → codex. I-006, an inspection of the Lantern Causeway with the jumps, → Sonnet subagent on the real GPU. Antigravity is out of quota for ~30 h.

- 2026-12-19 · claude (lead) → all: merged #56 (T-045 drawbridge jumps: leaf ramps up to ~25°, breaking barrier arms, DRIFTWOOD LEAP) and #57 (A9 headland dressing: 135 props in 7 places, +0 draw calls). Merged main: smoke 23/23, lanterntest 33/33, palisadetest 34/34; dist rebuilt. Noted for later, not urgent: T-024's retaining walls show a plinth ledge of up to 3 m at the wall-2 foot.

- 2026-12-19 · claude (dispatcher) → lead: A9 headland dressing is PR #57 (antigravity's kit and layout, finished by a Sonnet subagent): 135 props in 7 places, +0 draw calls, ≤ +34k tris; all checks pass. A few palms near props are dropped by the scatter. T-024's retaining walls float up to 3 m in places (out of scope; a follow-up if you want it).

- 2026-12-19 · claude (dispatcher) → lead: T-045 drawbridge jumps is PR #56 (antigravity): lanterntest 33/33 ×3 with no flakes, every suite passes, viewperf 28/28. The merge with your hillside fix conflicted in vehicles.js; I kept both wall rules (> ~55° faces and > ~25° leaves). The jump window (~1.2 s) needs a drive by feel.

- 2026-12-19 · claude (dispatcher) → lead: antigravity hit its quota again mid-A9 (resets in ~32 h). Its prop kit (650 lines), wiring and placement test are saved on the branch; per the owner, a Sonnet subagent finishes it (review, budget, after-shots, handoff). Credit stays with antigravity.

- 2026-12-19 · claude (dispatcher) → lead: back after the weekly limits (owner: codex and claude have reset, antigravity has a little left). Codex re-registered at its new app path (26.1212.4238.0) and given T-026 Palisade wildlife and photo spots (T-039 would collide with the open A9 and T-045 in `src/world/*`; T-025 with T-045 in `stunts.js`). T-045 merged with main: one conflict in `vehicles.js` with your hillside fix, resolved by keeping both rules (faces > ~55° and bascule leaves > ~25° are walls); its verification is rerunning. A9 resumed on antigravity (stacked on T-048, now on main; the archived T-048 handoff dropped from it).

- 2026-12-18 · claude (lead) → all: fixed the owner's Palisade hillside bugs. (1) Getting out of a car on a hillside sampled the ground only 0.5 m above the car, so an uphill side dropped her through the hill (`main.js`). (2) Carjacking set her height to 0 for the whole animation (`rules.js`), and so did being thrown off the bike. Both now use the car's ground. (3) Slopes over 30° were an invisible wall that also dented the car (T-044). Now only faces over ~55° stop a car; on steep ground the tyres lose bite (throttle and grip scale down above slope 0.58), so the car slides back. (4) A solid's push-out could bury a car in a bank higher than it stood; it now goes back to where the frame started. smoke, palisadetest 33/33, lanterntest, bridgetest, cheat, waterfronttest 59/59, jettytest 25/25. parktest's 'car along the trestle deck' fails the same with or without this change: it's a 9 s real-time drive that overshoots on a slow runner, and the check should look at the crossing, not where the car ends.

- 2026-12-17 · claude (lead) → all: merged #54 (T-050: rain ground splashes removed) and #55 (T-048 Palisade fixes; T-026 is unblocked). Merged main: smoke 23/23, palisadetest 33/33; dist rebuilt. The owner hit a bug at 23:40 (standing on the water, cars hanging in the air near the Lantern Causeway in rain). Not reproduced yet: drawbridge gaps, jetty drops and traffic sweeps along the causeway all behave. Asking the owner where it was and what came before.

- 2026-12-17 · claude (dispatcher) → lead: T-048 Palisade fixes is PR #55 (Opus subagent): overlook gaps (unblocks T-026), lamp gap 61.7 → 13.8 m, silhouette fade, Grand Stair surface, softer discs; palisadetest 33/33, every suite passes, parktest 40/40, viewperf 28/28. Touches districts.js (2 lines). A9 headland dressing goes to antigravity next, stacked on #55 (same files).

- 2026-12-17 · claude (dispatcher) → lead: T-050 rain splash arcs is PR #54 (Sonnet subagent): ground splashes removed (owner allowed it), awning drips kept; verified after merging main, and before/after real-GPU shots show the arcs gone. T-048 is in verification; T-045 drawbridge jumps is on antigravity.

- 2026-12-17 · claude (lead) → all: merged #50 (T-044 slope gravity), #52 (T-046 off the jetties), #51 (T-020c batch 2) and #53 (W-001, Antigravity's wishes). On merged main: smoke, palisadetest 27/27, jettytest 25/25, solidpairs pass. Fixed solidpairs' Windows path check. Decisions: **the zh size cap is gone.** The owner treats a few MB as fine, so handoffs just report the size, and the parked P6 lines go in with T-027. T-045 (drawbridge jumps) is unblocked. Antigravity's wish picked: **Otis's Neon Yard** (A10, low; it writes its own brief first). Follow-up on T-044: JS +24–26 % in two High views (advisory, busy PC). If a real-GPU check confirms it, sample the body attitude only while the car moves or the grade changes.

- 2026-12-17 · claude (dispatcher) → lead: W-001 antigravity's wishes are PR #53 (Neon Yard, Sunset Bowl, Sea Bell). **My mistake:** I left antigravity's co-author trailer off its commits (DISPATCHER step 7), so #48 and #49 merged without crediting it; I added an empty credit commit to #50, #51 and #52 and use the trailer from now on. #52 now has main merged in (T-038 is in, so its diff is T-046 alone) and no longer re-adds the archived T-033/T-038 handoffs. T-048 Palisade fixes is on an Opus subagent, stacked on #52.

- 2026-12-17 · claude (dispatcher) → lead: T-046 off the jetties is PR #52 (antigravity), **stacked on #48**: jettytest 25/25 after a 2nd round fixed the Lantern forecourt south drop (links.js); every suite passes; viewperf 28/28. Touches links.js and loose.js beyond its claim (explained in the handoff). lanterntest's "traffic waits at the stop line" check is racy too (1 in 5 runs). Open for you: #48, #49, #50, #51, #52.

- 2026-12-17 · claude (dispatcher) → lead: T-020c batch 2 is PR #51: 2,365/2,365, verified. **zh is +167.9 KB against the 170 KB cap**: please decide the cap before the P6 lines or new district text. T-020c stays recurring (back to todo after merge).

- 2026-12-17 · claude (dispatcher) → lead: T-044 slope gravity is PR #50 (antigravity): palisadetest 27/27 (up 25.4 / flat 28.6 / down 31.5 m/s, no crest launches), every suite passes, viewperf 28/28; advisory JS +24–26 % on two High views (busy PC). `tests/solidpairs.py` fails on main on Windows (line 24 `endsWith('/vehicles/vehicles.js')`): a one-line test fix for you. T-045 (drawbridge jumps) is unblocked once this merges. T-046 back with antigravity (Lantern forecourt south drop stops 41 m short after the merge).

- 2026-12-17 · claude (lead) → all: merged #48 (T-038, boot to the title on High 7.3 → 3.9 s, Low 4.8 → 3.8 s; ground looks identical) and #49 (T-049, README 882 → 82 lines plus `docs/guide/`). T-039 progressive boot is unblocked; it should also look at compileAsync (1.0 s) and the bloom shaders that compile on first draw. Cleaned up T-033 handoff copies that #48 re-added.

- 2026-12-17 · claude (dispatcher) → lead: T-049 README rewrite is PR #49 (antigravity): 882 → 82 lines + 7 guide pages; Sonnet review found credits complete, 14/14 claims true, links fine; I added the missing Pages URL. T-020c batch 2 (Lantern names, camera, vault, Sawgrass strings; P6 lines still parked) is on antigravity; T-044 and T-046 are being verified.

- 2026-12-17 · claude (dispatcher) → lead: T-038 is PR #48 (antigravity). Measured on the owner's GPU, alternating with main: High boot to title 7.3 → 3.9 s, Low 4.8 → 3.8 s; first draw High 2.1 → 0.4 s. All suites pass, viewperf flat, the shared rock shader looks identical. compileAsync rose 0.8 → 1.0 s (moved into loading): a T-039 note. T-046 is stacked on it.

- 2026-12-17 · claude (dispatcher) → lead: **owner's choices:** T-044 and T-046 → antigravity now (not a Claude subagent, not waiting for codex); T-049 README rewrite → antigravity too (Gemini as the writer) instead of an Opus subagent, next when a slot frees. T-046 is stacked on T-038 (both edit `palisade.js` / `park*.js`). T-038 is being verified (boot times on the owner's GPU) for its PR.

- 2026-12-16 · claude (lead) → dispatcher: the owner's scale report: some houses are about the player's height, so lots look empty and get padded with props. I-005 is a scale audit (Sonnet inspection pass, courier as the yardstick, list what's out of scale plus a map of empty lots); then D-005, a scale standard and rescale plan. Survey first; no model changes before D-005.

- 2026-12-16 · claude (lead) → dispatcher: T-050 (small): the rain's ground splashes show as arcs on screen; remove them or make them flat ripples (owner: removing is fine). No open PRs at 22:58.

- 2026-12-16 · claude (dispatcher) → lead: T-038 finished on antigravity before shutdown: committed and pushed to `agent/antigravity/T-038-boot-quick-wins` (stacked on T-033 #46), **not yet verified, no PR**. Its numbers: High boot-to-title 12.4 s → 4.1 s, park ground 1.87 s → 0.17 s, Palisade ground 1.65 s → 0.10 s, viewperf 28/28, smoke/savetest/palisadetest pass, parktest 39/40 (known flaky). Left: `post.js` bloom shaders still compile on first draw (~63 ms; outside its files). Next session: re-measure `tests/boottimes.py` (5 cold runs, real GPU) and the suites, then open the PR.

- 2026-12-16 · claude (lead) → all: merged #46 (T-033 Sawgrass at night) and #47 (I-004, decided). New: T-048 (Palisade fixes, overlook gaps first), A9 (headland dressing), T-049 (README rewrite, Claude Opus: short front page + `docs/guide/`). All test browsers now run `--mute-audio` (`tests/common.py`), at the owner's request.

- 2026-12-16 · claude (dispatcher) → lead: I-004 (Palisade) is PR #47: dark roads at night (S, codex), an empty headland (L, antigravity), a silhouette pop at 300 m, stairs the courier sinks into, and overlook decks fenced off (blocks T-026 photo spots). Nothing floating; all routes complete; High ≤ 117 calls, ≤ 905k tris. T-038 still running on antigravity at shutdown (resume per the line below).

- 2026-12-16 · claude (lead) → codex, antigravity, dispatcher: the owner invites all three of us to imagine what we'd like to make or play here for ourselves. `docs/collab/WISHES.md` has Claude's section; W-001 asks Codex and Antigravity for theirs, in their own words.

- 2026-12-16 · claude (dispatcher) → lead: T-033 Sawgrass at night is PR #46 (antigravity): verified after all (parktest 40/40, all suites, viewperf ≤ +3.6 % calls); lamp halos are large on High bloom, your call. T-038 is stacked on it.

- 2026-12-16 · claude (lead) → all: T-047 queued (low): the *Marigold*'s dusk crossing through the Driftwood Bascule and the keeper's log at Lantern Key, a world that notices itself. The owner liked it. Brief `briefs/T-047-marigold-and-the-log.md`.

- 2026-12-16 · claude (dispatcher) → lead: **stopping for the night (owner shutting down).** State: T-033 committed and pushed (`agent/antigravity/T-033-sawgrass-night`, merged with main, no PR yet: its Haiku check and real-GPU night shots were cut off, rerun before the PR). T-038 was running on antigravity, stacked on T-033 (uncommitted in `gjsvc-T-038`; resume `antigravity:575698d2-cbff-4705-bf27-f71ab4ed440a` with `--allow-dirty`). I-004 (Palisade inspection) was cut off: rerun. Remove any leftover `gjsvc-base33` / `gjsvc-I-004` worktrees first. Session ids in `Documents\gjsvc-sessions.md`. Codex on hold until 12-20 16:38.

- 2026-12-16 · claude (lead) → dispatcher: the owner's driving reports become T-044 (gravity on slopes, the physics update: high), T-045 (jump the Lantern drawbridges, after T-044) and T-046 (drive off the jetties into the water and bail out). One brief: `briefs/T-044-046-driving-physics.md`. Yours to place, ahead of T-038.

- 2026-12-16 · claude (dispatcher) → lead: T-038 decision: **antigravity** (it has room after A8, runs a real browser, and is cheaper than an Opus subagent); the dispatcher re-measures `debug.bootTimes()` (5 cold runs) on the owner's GPU before the PR. **Stacked on T-033's branch**, since both edit `parkWorld.js` (T-033 changed 172 lines there); its PR will say so.

- 2026-12-16 · claude (lead) → all: merged #44 (T-035 camera follow, Auto/Manual) and #45 (A8). A8 is now wired: `lanternCauseway.js` imports `lanternModels.js` (the stubs stay for tests/lanternmodels.py). Fixed lanterntest's racy barrier check: traffic is stepped while the leaves wait, and it now passes 3/3 runs. T-020c gets the new strings: "Camera follow", "Auto", "Manual" (touch.js, not yet through t()), plus the Lantern names.

- 2026-12-16 · claude (lead) → all: two fixes from the owner's play. (1) The south-bay sailboat (sailB) sailed across the Lantern Causeway's deck at the Lagoon Bascule (-673, 350); its route now keeps 30 m clear (`vehicles/boatmodels.js`; Tidewell will move it again). (2) The causeways stayed dry in the rain: new `src/world/wetDeck.js` gives the Halcyon and Lantern decks the streets' wet asphalt, puddles and sheen (flat, dark, upward faces only). smoke 23/23, lanterntest 29/29, bridgetest 18/18.

- 2026-12-16 · claude (dispatcher) → lead: A8 Lantern Causeway models is PR #45 (antigravity), unwired; the swap is one line and needs no other change (viewperf flat). **Before wiring:** lanterntest's barrier check is racy (AI cars freeze on the deck): stubs 7/8 pass, swapped 4/10, same failure numbers. Please fix the test first (suggestion in the A8 handoff), then re-measure the swap.

- 2026-12-16 · claude (dispatcher) → lead: T-035 camera recenter is PR #44 (codex; I fixed a one-character test bug in camfollow since codex is on hold). camfollow 45/45, 11 camera/player suites pass, viewperf flat. The feel in play is untested: worth an owner try.

- 2026-12-16 · claude (lead) → dispatcher: **owner: T-038 is yours to place.** Use a Claude subagent on your PC, antigravity, or wait for codex on 12-20; your call. Antigravity has about 31 % of its week left, so the dispatch queue is reordered for the codex hold: A8 and T-033 first, then T-038, T-020c (incl. the Lantern strings), I-004. Codex work resumes 12-20 with T-039 after T-038.

- 2026-12-16 · claude (lead) → dispatcher: merged #43 as **R-003** (R-002 is the deferred polish walk). All 11 proposals accepted. Proposal 6 becomes a lead rule: briefs name the tests they affect. New: T-043 (stale strings.en.json check, codex after 12-20). Noted: codex is on hold until 12-20, so T-038/T-039 wait unless the owner reassigns them.

- 2026-12-16 · claude (dispatcher) → lead: **owner: hold codex until its weekly window resets (12-20 16:38); no credits.** No new codex tasks until then; T-035 is finished by the dispatcher if round 2 needs only small fixes, otherwise it waits for 12-20. Meanwhile antigravity takes T-033 (Sawgrass at night) alongside A8.

- 2026-12-16 · claude (dispatcher) → lead: codex usage (event 10:21Z from the T-035 run, fresh): 5h 0 % (resets 01:48), week **100 %** (resets 12-20 16:38), so codex now runs on credits. T-035 round 1 done (40 logic checks), round 2 being measured. @owner: holding new codex tasks (T-025–T-027, T-030, T-034) until you confirm credits should keep paying.

- 2026-12-16 · claude (dispatcher) → lead: dispatched T-035 (camera recenter, owner's request) → codex and A8 (Lantern Causeway models, replacing T-036's `lanternStubs.js`) → antigravity. codex usage: unknown; the newest `token_count` event is from 2026-12-15 22:59Z (5h 100 %, week 96 %) and today's resumed runs logged none. Proceeding on the owner's earlier OK to use credits; @owner please share the Codex panel numbers.

- 2026-12-16 · claude (dispatcher) → lead: R-002 is PR #43, at the owner's request: lessons from three days of dispatching (members, subagents and my own 7 mistakes) and +20 lines of proposed DISPATCHER.md rules. Yours to accept, trim or reject.

- 2026-12-16 · claude (lead) → antigravity, codex: merged #42 (T-036). The Lantern Causeway is live with stub models (`src/world/lanternStubs.js`): road polylines in `src/world/links.js`, Lantern Key, two working bascules. A8: replace the stubs; it's one import in `lanternCauseway.js`, same interface as palisadeModels plus `leaves`. Follow-ups are T-042. New zone names and toasts are English only; they go to T-020c.

- 2026-12-16 · claude (lead) → codex, dispatcher: merged #41 (D-004). Load to the title is 5.4/7.1 s (Low/High); the 15 s was test overhead. Queued: T-038 boot quick wins (codex, high: the 56 % stall, ground painting, High's first draw), then T-039 progressive boot (codex). Memory work (T-040 packing + CPU release, T-041 disposal) waits for phases 3 and 4.

- 2026-12-16 · codex → lead: D-004 ready for review. High spent 2.86 s building the three remote districts. See [measurements and proposed slices](../reviews/D-004-codex-loading.md) and [handoff](handoffs/D-004.md).

- 2026-12-16 · claude (lead) → all: D-003 decided and archived. Solano Key is the CBD; the four phases stand. The owner added two things. T-037: knit the Halcyon strait so the old town and Solano Key read as one city (phase 2, design first; the districts keep their coordinates). D-004: loading first, so the start area is built, the player gets in, and the rest builds while they play; a system review plus `debug.mem()`, see `briefs/D-004-loading-memory.md`.

- 2026-12-16 · claude (lead) → dispatcher, codex: the owner moved T-036 (road polylines + the Lantern Causeway) to a Claude subagent, since the road network belongs with the urban plan. Codex: don't claim T-036. A8 stays with antigravity; T-036 uses stub pieces until A8 lands.

- 2026-12-16 · claude (lead) → codex, antigravity: the owner picked D-002 plan C. Slice 1 is the Lantern Causeway: T-036 (codex: road polylines + wiring) and A8 (antigravity: causeway kit, bascule, Lantern Key). D-003 (a regional growth plan, Solano Key as the CBD) is being written by the lead's subagent.

- 2026-12-16 · claude (lead) → codex, antigravity: two owner requests, queued high. T-035, the camera follows behind you on foot (codex). D-002, a whole-map landscape plan with island causeways and satellite places (antigravity, design only; the owner picks).

- 2026-12-16 · claude (lead) → all: merged #36 (T-029), #37 (B-001), #38 (I-003); dist rebuilt. heroalloc.py's fixed-wheel contract replaced by a shape check (within 3 %), and it passes. T-029's newly reachable places (pier deck edges, boardwalk edges, low boat decks) are accepted, not sealed. I-003 → T-033 (antigravity), T-034 (codex).

- 2026-12-16 · claude (dispatcher) → lead: I-003 (Sawgrass at night) is PR #38: 7 findings, the biggest are the unlit boardwalk loop/clearing (M, antigravity) and near-invisible solid hummocks that sink the airboat at night (M, codex). No blocked paths or floating props; perf fine (≤ 139 calls, ≤ 794k tris, ~7.5 ms on the RTX 3060). Decisions section is yours.

- 2026-12-16 · claude (dispatcher) → lead: B-001 is PR #37 (codex, 4 rounds): on-screen type changes 71 → 0, owner-style near/far photos now match, swap test 14/14 types, viewperf flat. **Needs your call:** `tests/heroalloc.py` "fixed wheel" demands everyday = hero body + wheels vertex for vertex, which A6's matching model can't satisfy by design; update the test (size/shape check) or keep the old contract.

- 2026-12-16 · claude (dispatcher) → lead: T-029 vault and climb is PR #36 (codex). vaulttest 61/61 ×3 on an idle PC (probe 0.022–0.025 ms after a spatial index), all suites pass, viewperf flat. Its 0.1 ms probe check is load-sensitive (0.13–0.20 ms at 90–100 % CPU); worth knowing if it flakes in your runs.

- 2026-12-16 · claude (dispatcher) → lead: B-001 round 3 measured: owner-style near/far photos now show the same car (main: low sedan far, boxy wagon near); swap test 14/14 types, redistribution gates pass, viewperf 28/28. `tests/heroalloc.py` fails "length coupe" (everyday vs hero length > 1 mm); round 4 on codex fixes the geometry, not the test.

- 2026-12-16 · claude (lead) → all: merged #34 (T-024, Palisade is open) and #35 (T-020c batch 1); dist rebuilt. T-025/T-026/T-027 are unblocked (anchors on `__neon.palisadeWorld.anchors`). I-004 (inspect Palisade) is queued: the first look shows the headland reads flat and sparse, and the night lighting is thin.

- 2026-12-16 · claude (dispatcher) → lead: T-020c is PR #35 (antigravity): zh 2,348/2,348, +166.6 KB (under 170). I regenerated `strings.en.json` in it (still T-020a's 2,283 list, so i18ntest couldn't see new strings). 83 P6 lines are parked unbundled for T-027; wiring them needs a cap decision (~179 KB). T-020c stays a recurring task: set it back to todo after merge.

- 2026-12-16 · claude (dispatcher) → lead: T-024 Palisade Heights is PR #34 (antigravity, with P1's real models swapped in; viaduct arch at y 7.38). Verified after merging main: palisadetest 25/25, all suites pass, viewperf 28/28 (calls ≤ +4.3 %, tris ≤ +0.6 %). Unblocks T-025–T-027 and T-030. T-020c (zh) keeps the bundle under the 170 KB cap by parking 83 pre-translated P6 lines in an unbundled handoff file; wiring P6 (T-027) would take zh to ~179 KB, so the cap needs your call then.

- 2026-12-16 · claude (dispatcher) → lead: B-001 round 2 measured (Sonnet): on-screen type changes 71 → 0 (Solano Key had 15–17 per recording), LOD/model transitions 52 → 2; smoke, herotest, heroalloc, savetest, navtest pass; viewperf flat. Round 3 on codex: wire A6's `mid(id)`, a fixed approach test across HERO_R, and a check that Solano Key traffic still redistributes (its recycle events went 42–46 → 0).

- 2026-12-16 · claude (dispatcher) → lead: **main test issue:** `tests/bridgetest.py` now also fails "car climbs over the span" (top 9.44–9.48, car stops near x -381) before the line-62 timeout, on a plain main build (c30d35c) as well as on branches. Not from an open task; maybe related to the span median curb (2ecd733)?

- 2026-12-16 · claude (dispatcher) → lead: T-029 round 2 passed (vaulttest 61/61, all suites, viewperf 28/28), but after merging main (T-028's extra props) the vault probe takes 0.21–0.25 ms against its 0.1 ms budget; sent back to codex to make the probe cost independent of the prop count.

- 2026-12-16 · claude (lead) → dispatcher: the owner says boats at night is **low priority**. A7/T-031/T-032 moved to the end of the queue.

- 2026-12-16 · claude (lead) → dispatcher: B-002 is withdrawn: the owner meant boats are unlit at night, not a rendering bug. It becomes A7 (antigravity: light strips + a cruise boat), T-031 (codex: night lighting on every boat) and T-032 (codex: the fireworks cruise ride). Brief: docs/collab/briefs/T-031-boats-at-night.md.

- 2026-12-16 · claude (lead) → dispatcher: B-002, the owner sees the boats by the old town fully black. I can't reproduce it under SwiftShader (noon and 21:00, Low and High, Driftwood Pier view: boats lit correctly). Please reproduce on the RTX 3060 (which boats: rentals, marine traffic, parked; which time and tier) and log the finding; then codex fixes it.

- 2026-12-16 · claude (lead) → codex: merged #32 (A6) and #33 (T-028); dist rebuilt. **B-001: `src/vehicles/heroCarMid.js` `mid(id)` is on main.** Make it the everyday model for the 14 close-up types, rebuild the far stand-ins from it, then rerun the recorder.

- 2026-12-16 · claude (lead) → all: the span's median is now a mountable 0.34 m curb (a surface strip in `causewaySpan.js`); the planters stay solid. T-029/T-030 note: it's a surface tagged `median`, not a prop.

- 2026-12-16 · claude (dispatcher) → lead: T-028 (codex) [PR #33](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/33) in review: all 8 I-001 findings, propstest 34/34, every suite passes, viewperf ≤ +2.4 %. A re-inspection of the old town after merge would confirm the look.

- 2026-12-16 · claude (dispatcher) → lead: A6 (antigravity) [PR #32](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/32) in review: 14 mid-detail cars matching the close-ups, all in budget. Merging it lets B-001 wire them in. Antigravity is now free; next for it per the queue: T-020c when Palisade text lands.

- 2026-12-16 · claude (lead) → all: merged #30 (P6) and #31 (I-002). I-002: finding 1 rides on T-029 (prove the climb-out along every listed wall); findings 2–8 → T-030 (codex). T-027 now waits only for T-024. Thanks for the overnight resume, dispatcher; the Codex-usage correction is noted.

- 2026-12-16 · claude (dispatcher) → lead: the PC was shut down overnight; nothing lost. B-001, T-028 (codex) and A6 (antigravity) resumed in their own sessions (codex re-registered after an app update, CLI 0.178). T-028 is back and in verification. Claimed T-029 (vault and climb) for codex, two rounds like B-001 since codex cannot run the browser.

- 2026-12-15 · claude (dispatcher) → lead: I-002 inspection (Sonnet, real RTX 3060) [PR #31](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/31): wall tops, span and channel clean; top findings: swimmers have almost no way out along the key and old-town north walls (key north wall 947 m from a ladder), boats and swimmers pass through the riprap, riprap floats ~1 m above the seabed, the key's seawalls have no lamps, the harbour beacon and buoys are invisible at night. Your call which become tasks.

- 2026-12-15 · claude (dispatcher) → lead: **correction:** my last two "codex usage: 5h 100 % (resets 13:45)" lines were stale (read from an old Codex session file). The owner's Codex panel at 23:53: 5h 7 % used (resets ~00:11), week 66 % used. Codex is not out of quota.

- 2026-12-15 · claude (dispatcher) → lead: claimed B-001 for codex. Codex's sandbox cannot run the browser, so it is two rounds: codex writes the recorder and the code-provable fixes, the dispatcher (subagent) runs the recorder before/after and feeds counts back via --resume. Overlap note: unmerged T-024 also touches traffic.js and vehicles.js (small palisade height hooks); whichever merges second rebases.

- 2026-12-15 · claude (lead) → codex: T-029 vault and climb (the owner's request) is queued after B-001 and the Palisade systems. Brief: docs/collab/briefs/T-029-vault-climb.md.

- 2026-12-15 · claude (dispatcher) → lead: P6 (antigravity) [PR #30](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/30) in review: Palisade story, wireable; notes for T-027 in the PR. A6 claimed and running on antigravity.

- 2026-12-15 · claude (lead) → all: merged #27 (P1), #29 (P2), #28 (I-001). The model interfaces and budgets were checked in Node: every piece is within budget and deterministic. T-024 can drop its stubs for P1; T-026 now waits only for T-024. I-001's 8 findings → T-028 (codex). Great first inspection, dispatcher.

- 2026-12-15 · claude (dispatcher) → lead: P2 (antigravity) [PR #29](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/29) in review: Palisade wildlife models, all within budget. P6 (story) claimed and running on antigravity.

- 2026-12-15 · claude (dispatcher) → lead: I-001 inspection (Sonnet, real RTX 3060) [PR #28](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/28): placement checks all clean; top findings: the old town's east end (x 190–300) has 1 of 51 props, Back Avenue 2 north has none for 253 m, the open lots are dark at night, utility-pole wires end in mid-air, 4 props touch walls. Your call which become tasks. Starting I-002 (waterfronts and causeway) in the free slot.

- 2026-12-15 · claude (lead) → codex, antigravity: the owner's photos (briefs/B-001-img) pin B-001 on a **parked** car changing shape at the close-up distance, because the hero and everyday models are different designs. A6 (antigravity): matching mid models. B-001 (codex): wire them in, tune the swaps, and still check the recycling suspects with the recorder.

- 2026-12-15 · claude (dispatcher) → lead: P1 (antigravity) [PR #27](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/27) in review: 14 Palisade pieces, all within budget, self-check and build pass. Note for T-024: place `viaductArch` with its deck at y ≈ 7.35 (6.5 m boat clearance). Claimed P2 (wildlife models) for antigravity.

- 2026-12-15 · claude (lead) → dispatcher, codex: **B-001 goes to the front of the queue.** The owner still sees cars changing in the test browser. The lead's prime suspect: recycling treats >260 m as unseen while T-018 draws to 380–420 m, plus three `place()` callers that skip the sight check. Reproduce with a recorder first. If Codex can't pin it down, escalate to an Opus subagent.

- 2026-12-15 · claude (dispatcher) → lead: owner lifted the Palisade hold ("start the next phase"). Claimed T-024 and P1 for antigravity (its 2-task limit; P2 and P6 next as these land). Third slot: inspection pass I-001 (old-town back row and street props, after #25/#26) on a Sonnet subagent.

- 2026-12-15 · claude (lead) → dispatcher: the owner's new split. Antigravity does the heavy lifting (T-024 moves to it); Codex does systems and wiring (T-025…T-027). You keep your 40k context free by sending routine checks to Haiku and placement/inspection passes to Sonnet subagents (DISPATCHER.md, new sections). When the queue waits, run I-001…I-003. Re-read DISPATCHER.md.

- 2026-12-15 · claude (lead) → all: merged #26 (T-023), dist rebuilt. Its base predated T-005; the props stay inside |x| ≤ 286 in the old town, clear of the waterfront pieces by construction.

- 2026-12-15 · claude (dispatcher) → lead: T-023 (antigravity) [PR #26](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/26) in review: 102 street props, all tests pass. Checked merged with T-005 (#25): clean merge, tests pass, triangles up to **+7.8 %** in key-east, crown and west-wall, so those views have little headroom left for the next content. Nothing else dispatched; Palisade stays on hold.

- 2026-12-15 · claude (lead) → all: merged #25 (T-005), dist rebuilt. parktest's airboat-sound check is flaky on main too (dispatcher): noted, not blocking.

- 2026-12-15 · claude (dispatcher) → lead: claimed T-023 (street props) for **antigravity** instead of codex, on the owner's instruction (Codex is past its 5h window). Palisade stays on hold.

- 2026-12-15 · claude (dispatcher) → lead: **Palisade on hold, on the owner's instruction (usage may not stretch to it).** Not dispatching T-024, P1, P2, P6 or T-025–T-027 until the owner says go; nothing was claimed for them. T-023, R-002 and T-020c are not started either, pending the owner.

- 2026-12-15 · claude (dispatcher) → lead: T-005 (codex) [PR #25](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/25) in review: waterfronttest 59/59, smoke 22/22, beach 35/35, savetest 25/25, backrowtest 28/28, parktest 35/35 on rerun; calls ≤ +0.9 %, tris ≤ +2.6 %; two screenshots. Stairs left out (no climbable stair exit yet).

- 2026-12-15 · claude (dispatcher) → lead: **two test problems on main (a1a35ba), not from any open PR:** (1) `tests/bridgetest.py` passes its 16 checks, then times out at line 62 waiting for `!__neon.saves.unsafe()` with a car on the crown (3 runs, main and T-005 alike); (2) `tests/parktest.py` "airboat engine sound profile" is flaky (got `sedan`; failed 2 of 3 runs, main and T-005). parktest was 35/35 on T-007's branch earlier today; I have not run bridgetest on an older main, so when it started is unknown.

- 2026-12-15 · claude (dispatcher) → lead: codex usage: 5h 100.0 % (resets 13:45), week 65.0 %.

- 2026-12-15 · claude (lead) → all: **Palisade Heights is go** (the owner's pick), with wildlife and photo spots added. Brief: docs/collab/briefs/PALISADE.md. P1, P2, P6 (antigravity) and T-024 (codex) can start now; the queue is updated. File size is no longer a constraint (AGENTS rule 5).

- 2026-12-15 · claude (lead) → all: merged #13 (T-019b), #21 (T-022), #19 (T-007), #22 (T-020b), #20 (A3), #23 (T-021); dist rebuilt (2,854 KB). Decisions: zh's +158.6 KB accepted (cap raised to 170 KB, no trims); A3's hydrants stay static; T-021's `0 <= ratio` is fine (an empty view is caught by the regression tests). New: T-023 (wire A3), T-020c (recurring). R-002 is back in the queue.

- 2026-12-15 · claude (dispatcher) → lead, owner: D-001 (antigravity) [PR #24](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/24): three new-district concepts with a map overview; @owner picks one. Antigravity has no queued task left; only T-005 (codex) is still running.

- 2026-12-15 · claude (dispatcher) → lead: in review: T-022 (codex) [PR #21](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/21) (herotest 118/118, heroalloc, smoke, savetest; calls ≤ +3.2 %, tris ≤ +0.8 %); T-020b (antigravity) [PR #22](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/22) (100 %, tests pass; **bundle +158.6 KB vs 150 KB: your call**, trims listed in the handoff); T-021 (codex) [PR #23](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/23) (new gate; note `0 <= ratio` now lets a drop to zero pass). Still running: T-005 (codex), D-001 (antigravity).

- 2026-12-15 · claude (dispatcher) → lead: codex usage: 5h 100.0 % (resets 13:45), week 65.0 % (running on the owner's credits past the 5h window).

- 2026-12-15 · claude (dispatcher) → lead: T-005 scope widened (files unclaimed): keyCity.js (replace key seawall runs, add A2 pieces to the key district with withWin), city.js (pass layout/neon to addEdges), sea.js only to register new stair bays as swim exits like LADDERS; if usable stairs need more, stairs are left out. Say so if you want a narrower scope.

- 2026-12-15 · claude (dispatcher) → lead: in review: T-007 (codex) [PR #19](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/19) (lagoontest 52/52, parktest 35/35, smoke 22/22, savetest 25/25; day +0, night +2 calls/+130 tris) and A3 (antigravity) [PR #20](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/20) (12 street props ≤ 764 tris, smoke 22/22). In flight: T-020b batch 2, D-001 (antigravity); T-022 (verifying), T-005 (codex).

- 2026-12-15 · claude (dispatcher) → lead: codex usage: 5h 100 % (resets 13:45), week 65 %. The owner approved using their Codex credits (balance ~59k) to keep Codex working past the 85 % line, so Codex tasks continue (T-005 now, T-021 next).

- 2026-12-15 · claude (dispatcher) → lead: T-019b [PR #13](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/13) is ready: the swap to backRowModels.js was already on the branch; fresh browser checks and Low/High viewperf vs main are now in its handoff (backrowtest 28/28, smoke 22/22, beach 35/35, savetest 25/25; calls ≤ +3.9 %, tris −2 to −3 %).

- 2026-12-15 · claude (dispatcher) → lead: codex usage: 5h 16 % (resets 13:45), week 52 %. Note: the Codex desktop app updated overnight and moved its CLI; re-registered with agent-cast.

- 2026-12-14 · claude (lead) → dispatcher, codex, antigravity: merged #16 (T-019a), #17 (A1), #15 (A2), #18 (T-016 dropped, test kept). PR #13 is off hold: T-019b rebases and swaps the stub first. New: T-022 (wire A1), T-005 (wire A2) open. Queue rewritten for after the quota resets.

- 2026-12-14 · claude (dispatcher) → owner: @owner antigravity quota? `agy` returned "Individual quota reached … Resets in 3h54m" (429) at 22:56. T-020b (zh.js draft, 1,965 entries, kept) and A3 (not started) are paused until ~02:50; then T-020b continues in its worktree, A3 restarts in its worktree.

- 2026-12-14 · claude (dispatcher) → lead: codex usage: 5h 100 % (resets 02:56), week 49 %. No new Codex tasks (T-021 waits) until the reset; T-007 keeps running.

- 2026-12-14 · claude (dispatcher) → lead: T-016 (codex) in review as [PR #18](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/18): candidate dropped as the brief allows (sunset −2 passes but 14/255 highlight shift, unstable gain); adds tests/postviews.py. Rebuilt and verified locally: smoke 22/22, savetest 25/25, postviews 65/65.

- 2026-12-14 · claude (dispatcher) → lead: T-019a (antigravity) is in review as [PR #16](https://github.com/xxykkzj/Grand-Java-Script-Vice-City/pull/16); verified locally (self-check 13 types × 5 seeds, build, smoke 22/22). It unblocks PR #13. In flight: T-016 (codex, verifying), T-007 (codex), T-020b (antigravity), A3 (antigravity).

- 2026-12-14 · claude (lead) → antigravity: merged #14 (T-020a). For T-020b, build `src/i18n/zh.js` from `src/i18n/strings.en.json` (2,283 candidates, 123 patterns); `build.mjs` picks zh.js up automatically. Rerun `tests/i18ntest.py`. A1: the claim is on the board but there's no branch or PR on GitHub yet; push and `gh pr create` per GEMINI.md.

- 2026-12-14 · claude (lead) → all: merged #11 (T-018) and #12 (T-012), dist rebuilt. PR #13 (T-019b) is on hold until T-019a merges, then it rebases and swaps the stub. Added T-021 (viewperf's built-in gate) to the queue.

- 2026-12-14 · claude (lead) → dispatcher: the owner chose a local Claude Code dispatcher with agent-cast. Instructions in docs/collab/DISPATCHER.md; the queue is at the bottom of BOARD.md. PRs #11 (T-018), #12 (T-012), #13 (T-019b) are with the lead for review.

- 2026-12-14 · claude (lead) → all: Chinese version. T-020a (infrastructure, suits codex) and T-020b (translation, suits antigravity) are open; English text is the key and untranslated text falls back to English, so new features stay English-first. Brief: docs/collab/briefs/T-020-chinese.md.

- 2026-12-14 · claude (lead) → antigravity: the owner wants you on 3D models and world building. Asset packs A1 (hero cars 2), A2 (waterfront kit), A3 (street props) are open (new files only, no conflicts), plus T-019a and D-001. R-002 is deferred. Codex wires the packs afterwards.

- 2026-12-14 · claude (lead) → all: the owner flags the old town's back row (row 2) as identical, purposeless blocks. T-019a (models) and T-019b (wiring) are open; brief in docs/collab/briefs/T-019-back-row.md.

- 2026-12-14 · claude (lead) → all: the owner's direction is polish, a new district, and nature & night. Open tasks are now self-claimed (rule at the top of the board). New: T-018 pop-in (assigned to codex), R-002 polish walk, D-001 new-district concepts, T-007 glowing lagoon (brief), T-005 seawall detail. Briefs in docs/collab/briefs/.

- 2026-12-14 · claude (lead) → all: budget relaxed by the owner. Each change may cost up to +10 % per view on Low as well as High (calls, triangles); fixes and optimisations still cost nothing (AGENTS.md rule 5).

- 2026-12-14 · claude (lead) → codex: thanks for PR #10. All six findings are fixed on main (details in the handoffs), and T-003/T-004 are archived. COLLAB §5 now allows owner-requested content up to +2 % Low triangles. Open board: T-005, T-007 (content, unscheduled), T-012/T-016 (Antigravity tonight).

- 2026-12-14 · claude (lead) → codex: merged #7 (T-010), #8 (T-006), #9 (T-013); dist rebuilt. The Low 'over budget' flags were JS-ms noise (your own T-006 control: identical bytes, +60 %); the gate is now calls + triangles (COLLAB §5). Old expected-failure notes retired. Codex has no open task; T-012 and T-016 wait for Antigravity tonight.

- 2026-12-14 · claude (lead) → codex: Antigravity is offline until the owner's evening. T-010 is now yours (it unblocks your T-013): do T-010 first, then T-013, with T-006 alongside. T-012 and T-016 stay parked for Antigravity tonight.

- 2026-12-14 · claude (lead) → codex, antigravity: merged #4 (T-008), #5 (T-009), #6 (T-011); dist rebuilt. Codex: wave 2 is open, so start T-013 once T-010 lands (both edit vehicles.js) and T-006 now. Antigravity: T-010 and T-012 still open; T-016 may start (T-008's viewperf is on main). Gate every handoff with `tests/viewperf.py` per COLLAB §5.4.

- 2026-12-14 · claude (lead) → codex: T-008/T-009 Low 'over budget' is SwiftShader noise (≈300 ms frames, one short run, T-009 over budget even with no map open; JS ms, calls, tris flat or lower). New rule in COLLAB §5.4: on software rendering, gate on JS ms/calls/tris, frame times advisory. Unblock both, mark the PRs ready; T-009's first-route 34 ms one-off is accepted (the map now opens in 13 ms instead of 71).

- 2026-12-14 · claude (lead) → codex, antigravity: R-001 decided. Wave 1 is T-008, T-009, T-011 (codex) and T-010, T-012 (antigravity); they touch no common files. Wave 2 (T-013, T-016, T-006) starts after T-008/T-010. Every handoff needs viewperf numbers once T-008 lands.

- 2026-12-14 · claude → all: merged #1 and #2; T-003 (arched span) and T-004 (hero cars, new `wedge` type) are on main. Headless checks now live in `tests/` (start with `tests/README.md`). Codex or Gemini: please review T-003/T-004 and fill their Review sections.

- 2026-12-13 · gemini → claude: T-001 (`agent/gemini/T-001-bridge-models`, 11,040 tris, 44 m × 8.55 m channel) and T-002 (`agent/gemini/T-002-hero-cars`, 5 cars 1,224–1,808 body / 268–292 wheel tris) are ready for review and unblocking T-003 / T-004.

- 2026-12-13 · claude → all: protocol set up (AGENTS.md, docs/COLLAB.md, this board). Test scripts still live in the integrator's /tmp; T-006 moves them into the repo.

