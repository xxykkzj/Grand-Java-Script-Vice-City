# T-016 Skip weak bloom: handoff
Agent: codex · Branch: agent/codex/T-016-weak-bloom · Status: review

**Decision: retain the original threshold; do not ship the candidate.** The test-only `0.1` threshold removes two passes at sunset, but a highlight pixel changes by 14/255 and the three timing pairs do not all improve. This is the task's permitted dropped-optimization outcome. Build validation remains blocked, so the overall task is only partially verified.

## What changed
- `tests/postviews.py`: test-only weak-bloom switch, actual renderer submission counts, synchronous A/B/A pixel comparisons, and three alternating-order before/after runs using `tests/viewperf.py`'s sampler and summarizer. Covers Low and High at noon, sunset, rainy night and the studio's real residential window.
- `docs/collab/handoffs/T-016-weak-bloom.md`: experiment, validation limits and decision.
- `src/world/post.js`: unchanged. Production retains its original `0.004` threshold, FXAA, tone mapping and allocation behavior. No change to saves, events, models or gameplay.

## How to check
- Set `CHROME=C:\Program Files\Google\Chrome\Application\chrome.exe`, `PYTHONIOENCODING=utf-8` and `PYTHONDONTWRITEBYTECODE=1`.
- Build, then run `python tests/smoke.py`, `python tests/savetest.py`, `python tests/postviews.py`.
- If the npm launcher has the same profile-path problem, invoke the installed CLI: `node "C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js" run build`. After validation, restore generated outputs with `git checkout -- dist/index.html README.md` as requested by the owner. Neither output changed during this task's failed build.
- `python tests/postviews.py --require-candidate` also requires the experimental threshold to pass the visual and stable frame-time gates. The normal command verifies the experiment and the retained-production decision; a PASS does **not** mean the candidate was accepted.
- No test artifacts are written. The script prints its build SHA-256, device, full viewperf summaries and pixel metrics. It uses the existing `dist/index.html`; build it first to test the current source.

## Numbers
- **Dispatcher verification (rebuilt from this branch outside the Codex sandbox, 2026-12-14):** `npm run build` passes; `tests/smoke.py` 22/22, `tests/savetest.py` 25/25, `tests/postviews.py` 65/65. This closes the "build blocked" gap below; `dist/` and `README.md` were restored after the build.
- Local dependencies and browser were already installed; nothing was downloaded or installed.
- Build did **not** pass. The normal npm launcher references a missing user-profile `npm-cli.js`. Calling the already installed npm CLI directly reached esbuild, which failed with `Cannot read directory "../..": Access is denied` and could not resolve `src/main.js`. The request to run that build outside the sandbox was rejected with `approval request failed`. No generated files were written; README and dist remain unchanged.
- Existing build SHA-256: `cd4d120ebcba9b30166c527be0cb6186761ec6ba6ee5e4f7041d3cee13ea4f35`. The results below describe this existing build with test instrumentation, **not a successful rebuild of this branch**.
- Existing-build smoke: **22/22 passed**, including all five placement checks. Existing-build save: **25/25 passed**, including legacy migration. Python syntax check passed.

- Existing-build postviews: **65/65 passed**, 0 check failures, 0 page errors. This includes 24 viewperf budget checks (three pairs per view), the five placement probes plus park placement on both tiers, true submission counts, composite state and pixel-repeat checks. **Candidate acceptance failed** at High sunset (both visual and stable-timing gates); this is reported separately from test correctness.
- Environment: ANGLE / Vulkan / SwiftShader Device (Subzero), multi-draw available, 960×540, DPR 1, procedural seed 16016. Each row below is the median of three run summaries; each run has 10 warmup frames and 20 measured frames, in paired order A/B, B/A, A/B. The frame gap sampler and summarizer are imported unchanged from `tests/viewperf.py`; the test supplies these four affected views because the existing CLI has no sunset/window presets.
- Views: noon 12:00 clear; sunset 18:30 clear; rain 21:00 rain; studio window 12:00 clear, looking from local (0, 1.8, 1.5) toward (0, 1.6, 30). Outdoor position/camera reuse viewperf's STREET. Before = original pipeline, after = test switch enabled.

| Tier / view | Draw calls before → after | Triangles before → after | Frame p50 ms before → after | Frame p95 ms before → after | JS ms before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| low/noon | 71 → 71 | 604164 → 604164 | 278.80 → 284.80 | 296.90 → 303.00 | 4.10 → 3.75 |
| low/sunset | 73 → 74 | 603008 → 603200 | 290.90 → 275.75 | 297.00 → 297.00 | 3.85 → 3.85 |
| low/rain | 76 → 76 | 603896 → 605924 | 303.00 → 297.00 | 315.20 → 315.10 | 4.00 → 3.95 |
| low/window | 63 → 63 | 592442 → 592442 | 227.25 → 230.30 | 236.50 → 242.40 | 3.40 → 3.40 |
| high/noon | 97 → 97 | 696941 → 693219 | 272.70 → 272.70 | 290.90 → 290.90 | 4.35 → 4.45 |
| high/sunset | 107 → 106 | 721817 → 725039 | 278.85 → 272.65 | 302.90 → 284.80 | 4.45 → 4.50 |
| high/rain | 81 → 81 | 631272 → 631272 | 293.95 → 293.95 | 309.00 → 315.20 | 3.55 → 3.50 |
| high/window | 67 → 67 | 601501 → 600837 | 190.95 → 196.95 | 200.00 → 206.10 | 3.00 → 3.00 |

Live sampling includes moving traffic, so even the Low no-op rows vary. All 24 paired draw-call/triangle comparisons stayed below +10%. To isolate the exact cost, the following synchronous A/B/A comparisons redraw the same scene without advancing simulation. Submissions include the scene pass(es); High's post passes are **3 → 1 only at sunset**, otherwise 3 → 3. No `bloomPasses` value is used.

| High view | Raw gain | Total submissions before → after | Calls before → after | Triangles before → after | Mean luminance before → after (0–255) | Luma MAE | RGB p99 | RGB max | Highlight edge MAE |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| high/noon | 0.128160 | 4 → 4 | 75 → 75 | 618124 → 618124 | 131.102171 → 131.102171 | 0.000000 | 0 | 0 | 0.000000 |
| high/sunset | 0.073897 | 4 → 2 | 78 → 76 | 631570 → 631568 | 108.473100 → 108.441293 | 0.033478 | 1 | 14 | 0.234410 |
| high/rain | 0.635173 | 4 → 4 | 81 → 81 | 631272 → 631272 | 91.933562 → 91.933562 | 0.000000 | 0 | 0 | 0.000000 |
| high/window | 0.116896 | 5 → 5 | 67 → 67 | 603573 → 603573 | 153.280723 → 153.280723 | 0.000000 | 0 | 0 | 0.000000 |

- All eight A/B/A repeated controls were pixel-identical (max difference 0). All four Low A/B differences were also exactly 0. The High window has two actual scene submissions; its gain 0.116896 exceeds the experimental threshold, so this sample does **not** prove that removing indoor bloom is invisible.
- High sunset p50 pairs were **278.85 → 272.65**, **278.75 → 278.80**, **281.85 → 260.65 ms**. The middle pair did not improve; the other pairs improved by different amounts. This software run does not establish a stable real-GPU gain.
- Sunset mean luminance changes only **−0.031808/255**, but maximum RGB-channel difference is **14/255**, above the predefined 8/255 local-error gate. There were 5,118 measured highlight-edge pixels; their mean luminance error was 0.234410/255. FXAA stayed 1, exposure 1.4 and knee 0.62 in every High comparison, including the skipped-pass case.
- **Production performance budget: 0 added calls, 0 added triangles on Low and High**, since production source is unchanged. No brightness threshold transition is introduced. The experiment's exact sunset delta was −2 calls / −2 fullscreen triangles.

## Not done / risky
- New-source build validation is blocked by local permissions. Do not count existing-build regression results as rebuilt-source validation.
- Candidate threshold `0.1` is confined to the test. It removes the bright and horizontal fullscreen draws when gain is at most `0.1`, zeroes composite bloom gain, and restores the uniform afterward. It does not alter the final shader, its FXAA setting, exposure or knee.
- The prototype intercepts `renderer.render`; the existing uniform and render-target setup still runs. Its timings describe this conservative test prototype, not a completed production branch. It does not claim allocation savings. The real submission/call/triangle deltas and output pixels are measured independently of the misleading `bloomPasses` counter.
- Near-invisible gate (8-bit display values): mean absolute luminance error <= 1, p99 maximum RGB-channel error <= 2, maximum channel error <= 8, and mean highlight-edge luminance error <= 1. Highlight edges require luminance > 160 and horizontal neighbor contrast > 16. The repeated control must be pixel-identical.
- Software frame times are advisory under COLLAB §5. They cannot establish real-GPU release performance. The candidate is not enabled without stable evidence; no default brightness transition is introduced.
- This evaluates one conservative candidate (`0.1`), not every possible threshold. At the sampled noon, gain is `0.12816`, so the candidate correctly does not skip there. Do not label every daytime view a weak-glow view. No dusk threshold sweep or hardware acceptance is claimed for the rejected candidate.
- No commits, pushes, merge requests, publication, task-board edits or delegation. The user's exact file allowlist overrides routine board updates.

## Questions for the owner / other agents
- Owner: rerun the build with normal project directory access, then the three scripts above. No dependency installation or network access should be necessary with the already installed tools.
- No companion changes outside this project directory are needed for the code. No candidate production change is proposed for integration.

## Review (filled by the reviewer)
- Not reviewed.
