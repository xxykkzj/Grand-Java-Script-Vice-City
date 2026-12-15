# T-029 Vault and climb: over low rails, up onto ledges, and back

**Owner's request (2026-12-15):** the courier can vault over some low railings and fences, climb back over them, and reach up and pull onto ledges. Small, satisfying interactivity on foot.

## Behaviour (decided by the lead)
**Vault** (jump key next to a low barrier, facing it):
- **What can be vaulted:** an obstacle **0.5–1.3 m high** and **at most 1.2 m deep**: rails, fences, low walls, hairpin barriers, benches, planters, the seawall rail. The courier goes over in about 0.45 s and lands on the far side.
- **Where you can land:** the landing spot must be walkable ground, a deck, a roof or the sand **at most 3 m below**, or **water**, with a drop of at most 10 m (the seawall and pier rails into the sea are fine).
- **Never:** into a building's solid, onto a carriageway with a car within 6 m, or out of bounds. If any of these applies, the jump stays an ordinary jump.

**Climb up / mantle** (jump key next to a ledge, facing it):
- **What counts as a ledge:** a top edge **1.0–2.3 m above the feet** with at least 0.6 m of standable surface on top: a low roof, a container, a dumpster, a wall top, the seawall from the water, a boat deck from the water.
- **The move:** a reach-and-pull of about 0.7 s, ending standing on top.
- **From the water:** works where there is a ledge. That is "getting back" after vaulting into the sea, so nobody has to hunt for a ladder.

**Climbing back** is the same pair of moves in reverse: there are no special one-way barriers, except the ones the world already seals on purpose (Starlight Pier's rails, the causeway span's barriers above the channel, venue interiors, cutscenes, busy states).

**Feel:**
- A short animation on the blocky courier: a hand plant for the vault, a reach-and-pull for the mantle.
- The camera eases through the move, and you hear a soft footstep thump.
- The hint shows `SPACE · VAULT` or `SPACE · CLIMB UP` when one is available; touch uses the jump button.
- No stamina. No damage, ever.

## Implementation notes
- **A new module, `src/player/vault.js`:** `probe(P, L)` looks 0.4–1.2 m ahead along the facing direction. It uses the props' boxes and circles (`props.js`, which have `h` and `y0`), `L.surf` for tops and decks, `L.solids` for buildings, the land and sea edge (`world/layout.js` `onLand`, `world/sea.js` `depthAt`/`onDeck`) for seawalls, and the `BW_BOXES` for the boardwalk. It returns `{ kind: 'vault' | 'mantle', from, to, apexY }` or null.
- **`player.js`:** where `inp.jump && P.onGround` is handled (around line 227), ask `probe()` first; if it says yes, start the move instead of a jump. Add `BUSY.CLIMB` in `game/playerState.js` while it runs, and keep it out of the pier-leap code path.
- **`swim.js`:** while swimming, the jump key next to a ledge starts a mantle.
- **`hints.js`, `touch.js`:** the hint and the jump button's label.
- **Determinism:** `probe` is pure and is unit-tested in Node with hand-made obstacles.

## Done when
- A new `tests/vaulttest.py` covers:
  - vault a boulevard bench, a hairpin-style barrier and the old town's seawall rail into the sea;
  - mantle back onto the seawall from the water, onto a container and onto a low roof;
  - refuse a 1.6 m wall to vault, a 2.6 m ledge to mantle, a 5 m drop onto ground and a vault onto a busy road;
  - never end inside a collider; on the arched span's barriers, nothing.
- smoke, beach, bridgetest and parktest pass; no new draw calls; at most 0.1 ms of CPU per frame for the probe (run only while the jump key is down, or every 10th frame for the hint).
- The handoff lists every place the lead might want to seal (anything that lets you reach a spot the game never expected).

## Files
New: `src/player/vault.js`, `tests/vaulttest.py`. Changed: `src/player/player.js`, `src/player/swim.js`, `src/game/playerState.js`, `src/app/hints.js`, `src/ui/touch.js`, and the courier animation (`actors/blocky.js` or wherever the player pose lives). Claim them.
