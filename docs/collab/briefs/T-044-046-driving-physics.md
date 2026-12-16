# T-044 · T-045 · T-046 Driving physics: hills, drawbridge jumps, off the jetties

**The owner's report (2026-12-16):**
- Uphill feels like sliding fast glued to a 3D plane: the slope's angle has no effect. The physics needs updating.
- There's no real gravity, which is most obvious on the new Palisade roads: climbing fast, a car shoots up out of the hill as if pulled out of the ground.
- A raised drawbridge should be a stunt jump, not an invisible wall.
- On the small fishing jetties, a car that tries to drive off is snapped back. Let it fall in, and let the player bail out.

Three tasks, one file area (`src/vehicles/vehicles.js` and its edges). Do them in this order, each in its own PR.

---

## T-044 Vehicle gravity on slopes (do this first)

**What happens today** (`vehicles.js`, the ground step around line 450):
- On the ground the car's height snaps to the surface every frame: `c.y = gh`, accepting any step up to 0.75 m.
- Its vertical speed is remembered as `vyRamp = dy/dt`, clamped to ±30 m/s. When the surface under it changes (`sl !== c.surf`) and the ground drops more than 0.12 m, the car takes off with `vy = vyRamp`.
- So:
  - a fast car on a steep grade "climbs" at up to 30 m/s vertically;
  - at a crest or a surface seam it launches straight up;
  - nothing on the slope slows the car down or speeds it up.

**Wanted:**
1. **Gravity along the slope.** A car loses speed uphill and gains it downhill, roughly `g · sin(grade)` with `g` = 22 (the air value used today), scaled by how much grip and throttle leave room for it. A parked car on a slope stays put (handbrake).
2. **Believable take-offs.** The launch speed comes from the car's real velocity along the surface: `vy = hs · slope` of the surface it's leaving, not the frame-to-frame `dy/dt`. It's capped so a crest at normal road speed gives a small float, not a rocket. Kickers (`surf.kicker`, `game/stunts.js`) keep their designed jumps: measure the stunt jumps before and after, and they must match within 10 %.
3. **Smooth height.** No popping up a 0.75 m step at speed: limit the up-step per frame by speed, or a short suspension damp. Curbs (0.2–0.34 m, the Halcyon median) stay drivable.
4. **The body follows the ground.** Pitch along the grade and roll across it, from the surface normal sampled under the front and rear axles. Today only curved surfaces tilt the car, and only in pitch. Weight transfer is a light touch: the nose dips braking downhill and lifts under throttle uphill.
5. **AI traffic:** keep its feel as it is (it follows lanes), but it must not fly at crests either.

**Tests this touches (R-003 rule):**
- `palisadetest` (the sedan up and down the switchbacks "without sinking/flying/sticking"): must still pass;
- `bridgetest` (the arched Halcyon span);
- `lanterntest` (the Lantern Arch);
- `parktest` and `lagoontest` (ramps, the airboat);
- `waterfronttest`.

Add one check: a sedan at 30 m/s up the steepest Palisade switchback never has `vy > 8` on the ground and never leaves it at the crest.

**Done when:** the tests above pass, plus the new check; the stunt jumps match within 10 %. The handoff has before/after `vy` peaks on three crests: the Palisade switchback top, the Lantern Arch and the Halcyon span.

---

## T-045 Jump the Lantern drawbridges (after T-044)

**Today** (`src/world/links.js` `clampLink`): while a bascule isn't closed, anything between its two gates is pushed back to the gate, so the player hits an invisible wall. AI traffic stops at the stop lines (`bridgeStop`), and that stays.

**Wanted, for the player's vehicle only:**
1. **The leaves are ramps.** While a bascule is opening or open, each leaf is a sloped surface that follows the leaf's angle (A8's `leaves` and `pivot`/`dir` in `lanternModels.js`; the deck profile is in `links.js`). Up to about 25° it's a ramp: you can drive up it and fly the gap, and landing on the far leaf or the far deck works like any landing. Steeper than that, it's a wall: a crash, not a launch.
2. **The barrier arms** (A8's `barriers`) break when you drive through them at speed: they swing away, with a thud and no damage beyond a scratch. They animate up and down with the bridge state, which covers that part of T-042.
3. **Too slow** and you go into the gap: `vehicles/sinking.js` takes over, the car sinks and the player bails out and swims. Make sure the swimmer can get out: T-042's ladders, or at least the existing pull towards shore.
4. **Feedback:** a successful jump counts as a stunt (`game/stunts.js` `onTakeoff`), as a named jump: "DRIFTWOOD LEAP". Add it to the stunt list if there is one, plus a zh string for T-020c.
5. **People on foot** stay held at the barrier as today. Boats are unchanged.

**Tests:**
- `lanterntest`: "a driven car is held at the barrier while the bascule is up" becomes "a driven car at speed jumps the open gap; a slow one drops in and the driver bails". Keep "traffic waits at the stop line" and "drives on across once it is down".
- `bridgetest` is unaffected.

---

## T-046 Off the jetties into the water (independent; can go any time)

**Today:** the main pier's rail and the seawall already give way at speed (`clampToWorld` `w` bits → `edgeHit`), and `vehicles/sinking.js` sinks the car and bails the player out. But several jetties and docks clamp a car back onto the planks, or put it back, instead.

**Wanted:**
1. **List every jetty, dock and pier a car can reach:**
   - the old town's fishing piers (`onAPier`);
   - the Starboard Marina pier;
   - Palisade's South Cove Jetty (`palisade.js` `JETTY`, `clampPalisade`);
   - the Sawgrass docks;
   - Lantern Key's forecourt edge.

   For each, the end and the open sides let a car through into the water: at any speed where there is no rail, and above the main pier's speed where there is one. It then sinks through `sinking.js`, the same path as the main pier.
2. **Find what "resets" the car** (a clamp back onto the deck, or a respawn), and remove it for player vehicles. AI traffic never reaches these jetties anyway.
3. **No people or animals** are ever on the drop path in a way that harms them (AGENTS rule 2). The sinking path already keeps it to the car and the swimmer.

**Tests:** add a check per jetty: a sedan driven off the end at 10 m/s ends up `sink` and the player swimming. `waterfronttest`, `palisadetest` and `parktest` must still pass.

---

**Budget:** these three are logic, not visuals. No extra draw calls; triangles only for the barrier arms, already in A8.
