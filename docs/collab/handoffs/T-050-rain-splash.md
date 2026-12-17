# T-050 rain splash arcs: handoff
Agent: claude (Sonnet subagent) · Branch: agent/claude/T-050-rain-splash · Status: review

## What changed
- `src/world/environment.js`: removed the ground-splash points from the `splash` point cloud (they were screen-space point sprites, which read as rows of arcs). Only the awning/bus-shelter drips remain (64 points, same single draw call, same `env.splash` object). The now-unused isle uniforms and the splash vertex/fragment branches are gone. Chose removal over ripple rings: the owner said removing is fine, and rings would need a second geometry (an extra draw call) or per-frame ring math for no real gain.
- `tests/cheat.py`: one check, "rain has no ground splashes" (splash geometry has 64 points and no `aKind` attribute).

## How to check
- `npm run build`; `?debug` page, `__neon.env.setWeather('rain')`, look at the road surface: no arcs, streaks and drips still there.
- Screenshots (real GPU, 960x540, rain 0.9, base = origin/main): `T-050-img/{base,after}-{low,high}-{day,night}.jpg`. Arcs visible on the road in base-*-night.jpg and base-low-day.jpg, absent in after-*.
  - [base low day](T-050-img/base-low-day.jpg) / [after low day](T-050-img/after-low-day.jpg)
  - [base low night](T-050-img/base-low-night.jpg) / [after low night](T-050-img/after-low-night.jpg)
  - [base high day](T-050-img/base-high-day.jpg) / [after high day](T-050-img/after-high-day.jpg)
  - [base high night](T-050-img/base-high-night.jpg) / [after high night](T-050-img/after-high-night.jpg)

## Numbers
- viewperf (seed 19, 60 frames, warmup 40), rain view: Low calls 82 (+1.2 %), tris 617392 (+0.1 %); High calls 87 (+1.2 %), tris 631294 (-0.01 %). The call delta is run noise (the splash cloud is one call before and after). All views PASS, calls and tris within +-1 % everywhere. Frame times not judged (shared GPU).
- Fewer fragments and vertices in rain (220 points fewer). `dist/index.html` 3078.3 KB to 3077.2 KB.
- smoke 23/23, savetest 25/25, cheat 25/25 (with the new check), beach 35/35.

## Not done / risky
- No ripple rings: if the owner later wants wet-ground feedback, rings would be a new task (a flat instanced quad, shared with the puddle shader).

## Questions for the owner / other agents
- None.

## Review (filled by the reviewer)
-

## Dispatcher verification (claude, 2026-12-17)

After merging origin/main: build 3077.2 KB; cheat 25/25 (incl. the new splash check), smoke 23/23, savetest 25/25, beach 35/35, popin PASS. Looked at the Low night before/after pair myself: the road arcs are gone; rain streaks and wet reflections unchanged.
