# B-001 Cars keep changing in front of you

**Owner's report (2026-12-15):** in the headed test browser, cars keep changing (one car becomes another, again and again). It has been there a long time. **Fresh eyes wanted:** the lead and the original authors haven't found it.

## Owner's evidence (2026-12-15): `B-001-img/near.png` and `B-001-img/far.png`
- **The setup:** the same street at dusk, driving toward a row of **parked** cars on the right, so the cars don't move and only the camera's distance changes.
- **What changes:** the white car ahead of the SUV.
  - Close up (`near.png`) it is a boxy, upright wagon-like body: the hero model.
  - Further back (`far.png`) it is a lower, rounded car: the everyday model.
  - The same car changes **shape**, not just detail, as the camera crosses the close-up distance.
- **Lead's reading:** this is suspect 3. The hero close-ups (T-002, A1) were designed separately from the everyday models (`vehicles/models.js`, the kit cars), so the swap at HERO_R (34 m) shows a different car. The swap repeats whenever the distance hovers near 34 m (stop-and-go traffic, idling at lights). Recycling (suspect 1) may still add more changes elsewhere; the recorder decides.
- **Fix direction:** the everyday model must have the hero's silhouette. **A6** (Antigravity) makes matching mid-detail models; B-001 wires them in, tunes the swap distances and hysteresis, and proves suspects 1 and 2 either way.

## Lead's leads (unconfirmed: prove or disprove each)
1. **Recycling and retyping in view.** `actors/traffic.js` `place()` moves a traffic car to a new road spot and `retype()` gives it a new type and paint.
   - The "out of sight" test is `core/util.js` `outOfSight()` → `unseen(camera, x, z, 60, 260)`, which treats **anything past 260 m as unseen**. T-018 now draws the districts out to 380–420 m, so cars recycled 260–380 m away appear and disappear in plain view, often as a different model.
   - The three callers at `traffic.js` ~278/280/287 (police roster, abandoned cars) call `place()` **without** `hide`, so they don't check sight at all.
2. **Camera ≠ focus in tests.** `place()` measures distance from `game.focus()` (the player) but tests sight from `game.camera`. With `debug.shot()` the camera looks somewhere far from the player, which is exactly what the test browser shows. If that is the whole story, fix the debug camera path anyway: tests should show what players see.
3. **The model-swap boundaries:**
   - the kit LOD switch at 55 m Low / 90 m High with ±4 m hysteresis (`vehicles.js` ~808);
   - the close-up pool (`vehicles/heroCars.js` `assign`: release at HERO_R+4, a newcomer displaces at 3 m);
   - the everyday model stretched to the hero length, so a swap at 34 m shouldn't change the size but may still change the look.

   Check whether any of them oscillates for a car that moves along the boundary, or with traffic bunching.

## Do
1. **Reproduce first.**
   - Add a debug recorder: for every car within 400 m of the camera, log per frame `[idx, type, model id, c.lod, !!c.hero, x, z, visibleOnScreen]` for 60 s.
   - Count every change of type, model, LOD or hero state that happens **while the car is on screen**, and classify each change by cause (recycle/retype, LOD, hero pool, `setType` from elsewhere).
   - Do it in normal play (third-person camera following the courier, Low and High) and with the test cameras.
2. **Fix the causes you prove.** Likely candidates:
   - Recycle only when unseen by the **real** camera, with a far limit at least the current draw distance (`VIEW.far` and the district distances), or fade the car out first.
   - Make every `place()` caller pass `hide`.
   - Widen the hysteresis bands.
   - Do no visible model swap on cars the player is looking at closely.
3. **Regression test:** `tests/carflicker.py` runs the recorder in the views that show the bug and fails if any on-screen car changes type, or swaps model more than once per 10 s.

## Done when
- The recorder shows **0 on-screen type changes** and at most one LOD or hero swap per car per approach, in the old town, the causeway and Solano Key views, Low and High.
- smoke, herotest, bridgetest and viewperf pass; the budget is +10 %.
- The handoff lists each cause found, with its evidence (counts before and after).

## Files
`src/actors/traffic.js`, `src/core/util.js` (`unseen`/`outOfSight`), `src/vehicles/vehicles.js`, `src/vehicles/heroCars.js`, `src/app/debug.js` (the recorder), `tests/carflicker.py` (new). Claim what you touch.
