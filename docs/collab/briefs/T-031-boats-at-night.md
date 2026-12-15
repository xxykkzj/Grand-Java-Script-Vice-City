# Boats at night: light strips, lit cabins and a fireworks cruise

**Owner's report (2026-12-16):** at night the boats off the old town are black shapes. They should glow: light strips on the boats, and pleasure cruises off the far side of the old town, looking back at the fireworks and the skyline.

## Today
- **Player and rental boats** (`src/vehicles/boats.js` ~920): only three navigation halos plus one deck halo on boats over 8 m (`createGlow`). Hull, rails and cabin stay unlit, so the boat reads as a silhouette.
- **Ambient boats** (`src/actors/marine.js`): no night lighting at all, as far as the lead can tell; check.
- **The fireworks** (`world/fireworks.js`, created in `main.js` ~194) go off over the bay every third night.

## A7 (antigravity, models): light strips and a cruise boat
- **New file `src/vehicles/boatLightModels.js`.**
- **`strips(id)` per boat type** in `boats.js` (and per marine type in `marine.js`): emissive geometry (non-indexed, position/normal/color) that sits exactly on that boat's hull: the sheer-line neon strip, rail lights, cabin window panes, the underwater glow under the hull for the motor yacht and the party boats, a masthead string on sailboats.
  - Original 80s colour schemes (pink, cyan, amber), chosen by a `seed`.
  - **Budget:** at most 400 triangles per boat.
- **`cruiseBoat(seed)`:** an original two-deck **harbour cruise boat** about 26 m long.
  - Open upper deck with benches, a covered lower saloon, a small DJ booth, festoon lights between two masts.
  - Returns `{ solid, neon, deck, seats, lights }`, in the frame and style of `boats.js` (+z forward, the waterline at y 0).
  - **Budget:** at most 6k solid and 1.2k neon triangles.

## T-031 (codex, wiring): every boat glows at night
- From dusk to dawn (the same clock as the street lamps), show each boat's strips in the neon material. That includes the player's boat, rentals, moored boats and the `marine.js` traffic.
- Each strip is one merged emissive mesh per boat type, instanced. **No per-boat draw calls:** at most +3 calls in total.
- Add soft colour halos (the existing `createGlow`) where a strip is brightest, and a faint reflection streak on the water under big boats if it is cheap.
- **Done when:** a new `tests/boatlights.py` checks that by day nothing extra is drawn; at night every visible boat has lit strips (sample the screen colour at the hull, under SwiftShader); the budget is +10 % per view.

## T-032 (codex, after A7 and T-031): the fireworks cruise
- **The route:** 2 cruise boats run a slow loop off the far (sea) side of the old town. They are timed so that on fireworks nights they hold position facing the bay, with the skyline and the fireworks in view.
- **A ride:** board at Driftwood Pier for a $20 ticket (E at the gangway), sit on deck (the existing seat system), and press E again to get off at the next stop. Skip-time-to-night works on board as it does for the motor yacht.
- **Ambient:** passengers on deck (seated blocky people) and party music from the boat when you're near (the existing audio mixer, positional, quiet).
- An album or Sunny-style line the first time you watch the fireworks from the cruise.
- **Done when:** a new `tests/cruisetest.py` covers boarding, riding a loop, the fireworks-night hold and getting off. Save compatibility: no schema change, unless the ticket stub is saved.
