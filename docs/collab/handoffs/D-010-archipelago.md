# D-010 · Archipelago handoff

Codex · `agent/codex/D-010-archipelago` · local base `6841c81` · ready for design review

## What changed

- [docs/reviews/D-010-codex-archipelago.md](../../reviews/D-010-codex-archipelago.md) proposes P1–P6, a measured text chart, shore polygons, two-way access, life and budgets for 14 island stops, and AR01–18 in place of UP-11…17.
- `docs/collab/handoffs/D-010-archipelago.md` records my checks, limits and decisions to review.

I read the board and both boundary messages. D-008 and D-006 are filed in `docs/archive/reviews/` on this branch. I read their decisions there. I read D-009 at `1035443`, T-054 at `bd563d7` and TW1 at `60f3202` from local branch objects. No branch change or remote lookup.

## My checks

- Offline `npm run build` via npm.cmd **1 passed, 0 failed**. Output 3,293,539 bytes. The integrated working copy was 3,299,225 bytes with Windows line endings. The regenerated files had no normalised diff. I restored both originals from memory and verified their SHA-256 hashes. **Final HTML growth 0 B.**
- `python tests/smoke.py` on that build **23 passed, 0 failed** with the specified Chrome and SwiftShader. No page errors. All five placement lists were empty, including the two `.bad` lists.
- `node --test tests/addressdata.mjs` **8 passed, 0 failed** for the current 5 districts and 43 neighbourhoods.
- In-memory document audit **20 passed, 0 failed** on the final run. Checked chart width and row steps, roster, simple polygons, areas, water share, frame margins, separation, inlets, capital anchors, G channel, live Lantern length, seven distances, sampled route centres against nominal land, island coverage, class caps, phase totals, board fields, dependency order, sections and links. I corrected the checker to distinguish bridge marks from the chart border, read both lines of the TW1 outline with the Unicode minus sign in D-006 and include T's annotated budget row. No test file added.

### My before and after samples

Same restored HTML before and after writing the review. Used the sampler in `tests/viewperf.py` with `tests/common.py`'s `wait_world` before sampling. Chrome, SwiftShader, 960 × 540, seed 19, 4 warm-up and 6 measured frames per view. Each cell gives median calls / triangles. **24 of 24 comparisons within +10%, 0 failed** across six views × two tiers × two metrics. Peak increases were 1 call on a baseline of 75 and 156 triangles on 711,898. These are repeat-run differences on identical runtime bytes.

| View | Low before → after | High before → after |
|---|---|---|
| lagoon | 74 / 724856 → 74 / 724856 | 86 / 773669 → 86 / 773669 |
| cove | 62 / 516172 → 62 / 516172 | 75 / 576281 → 76 / 576281 |
| marsh | 75 / 662418 → 75.5 / 662418 | 80.5 / 748590 → 80 / 748590 |
| street | 75 / 621082 → 76 / 621082 | 109 / 716871 → 108 / 716871 |
| bridge | 107 / 634281 → 107 / 634281 | 121 / 711898 → 121 / 712054 |
| west-wall | 108 / 839539 → 108 / 839539 | 135 / 912754 → 135 / 912910 |

Street median JS was 5.35 → 4.35 ms Low and 6.05 → 4.90 ms High. Software timing is advisory. This was a short sample of existing views. No new geometry, CPU path or changes to saves, controls, events or placement.

## Open questions

- Lead · Confirm G's new 90 m channel and one northern span. Both the existing ferry and D-008's suggested west turn need another route. Keep the old K3 name distinct from the new landing.
- Owner / lead · Confirm a ferry to the airfield, a packet from T to J and private or borrowed boats only to C. These keep the park road where it ends today.
- Integration · Confirm the N tile split and ceilings on the floor phone after the living city and phase 2 tour. A failed return or missing device measurement holds the next shore.

## For the dispatcher

- Review P1–P6 as provisional. Use AR01–18 in sequence after their gates. Expand shared file sets before claiming. Keep the earlier address, Tidewell and living-city work. The new plan supersedes the old river and northern land proposal in place of editing the archived review.
- No board, log, runtime or other tracked edits. The build temporarily rewrote `dist/index.html` and `README.md`. Both were restored byte for byte. The local runner generated an ignored Node compile cache, retained under `node_modules/node-compile-cache-D010/`. No dependencies installed. No commit, push, publication or remote review action.
- No missing design deliverable. Island budgets and passages are proposals. I could not measure the physical phone limits or prove hull, rig, swimmer and landing clearances on unbuilt terrain. Require the P3 and P5 implementation tests. I did not run the full regression matrix or network checks. No files outside this project need changes.
