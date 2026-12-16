# T-047 The *Marigold* and the keeper's log

**Origin:** the lead's own idea, which the owner liked (2026-12-16): "a world that notices itself". There are no missions and no rewards. These are small things that happen whether anyone watches or not.

## 1. The *Marigold*'s evening crossing
- **The boat.** An old wooden sailing ketch, the *Marigold* (antigravity: one model in the boat style of `vehicles/boatmodels.js`, with a warm cabin light and a little brass bell). Every in-game evening, around 18:00–18:30, she sails up from the south bay, through the Driftwood Bascule gap, into the bay in front of the old town. She anchors off Driftwood Pier until about 22:00, then goes back the same way.
- **The crossing.** The bascule lifts for her through the normal `lantern` logic (a boat lined up with the gap). Traffic waits at the stop lines. Waiting AI drivers tap their horns twice: one short audio cue, not every car. The fishers on the piers turn to look: a head turn only, if the people system allows it cheaply.
- **Out of sight, it still happens.** If the player is far away, she's simply where she should be when they arrive. No crossing is forced while the player is on the bascule (wait a few minutes).
- **Not marked anywhere:** no map pin, no hint, no stunt. You meet her or you don't.
- **She's a boat like any other** (AGENTS rule 2: nobody gets hurt). Ramming her is like ramming any boat, and she sails on. She can't be boarded, and stays that way unless the owner wants it later.

## 2. The keeper's log at Lantern Key
- **Where.** A logbook on a lectern in the lighthouse lookout (A8's `lookout` at Lantern Key). `E` opens it: a paper-style page in the HUD's style, the newest entries first.
- **What it records.** The game writes real events, each with the in-game time and day, for example:
  - weather changes ("14:20 Rain. Water standing on the Halcyon deck.");
  - bascule lifts and what for ("18:05 Driftwood lifted for the *Marigold*.");
  - a car into the water and the driver swimming out (no names, no blame);
  - fireworks nights, the night liner (when it exists), a rainbow, a full moon.

  Gentle wording, one line each, a few pattern templates per event type. All go through `t()` with pattern entries, so T-020c can translate them.
- **Storage.** The last 60 entries go in their own `localStorage` key (`neon-keeper-log`), not in the save. No schema bump. Collapse repeats: "the bridge lifted 3 times this afternoon".
- **For agents too.** `__neon.debug.keeperLog()` returns the entries as data, so tests and any AI agent playing can read what happened while they were away.

## Size and order
- **Low priority:** after the owner's driving reports (T-044 to T-046) and T-038.
- **Split:** antigravity does the *Marigold* model and the lectern and book prop; the wiring goes to codex or a Claude subagent (dispatcher's choice).
- **Budget:** the *Marigold* is one boat (≤ 3 calls, ≤ 6k triangles) and drawn only within the boats' normal range. The log is HUD only.
- **Tests:** one new `tests/keeperlog.py`:
  - force 18:00 and confirm the *Marigold* lifts the bascule and that a log line appears;
  - force rain and confirm a log line appears;
  - confirm the log survives a reload.

  Keep it lean.
