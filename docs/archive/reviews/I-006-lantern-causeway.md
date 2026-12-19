# I-006 The Lantern Causeway

**Summary**
- Area: the road loop Palisade South Cove (505, 136) to Lantern Key (482, 324), the Lantern Arch (388, 367), the Driftwood Bascule (40, 440), the Lagoon Bascule (-650, 360) and the Sawgrass East Gate (-765, 310): 1,588 m of deck. Build of `origin/main` at `771a36b`, plus T-045 jumps, T-046 drop-offs and T-044 slope gravity.
- GPU: NVIDIA GeForce RTX 3060 (real GPU, Chrome headed, 1280x720, `?debug&perf`), 2026-12-19 about 09:40..10:10. 51 fixed cameras per tier at 12:00, 19:00 and 22:00 (road views every 140 m, 5 sea views), 12 close-ups, a jump timing scan of 280 runs, swim and traffic probes. `tests/lanterntest.py` gives 32/33 (the only miss is the known "traffic waits at the stop line" timing race, caught in `warning`).
- Perf overlay: High 72..128 calls, 588k..1.02M triangles, frame 6.0..7.6 ms (the 165 Hz cap, so fps 130..165). Low 66..120 calls, 573k..964k triangles, frame 6..13 ms (median 7.3; the Low run was noisier, other processes may have been on the GPU). Worst view: the Lagoon Bascule seen from the sea, 125 calls and 1.02M triangles; the road views peak at 128 calls near the Key. Nothing near a budget problem.
- Clean: no floating, sunk or clipping prop in 12 close-ups (towers, gantries, diner, lookout, lamps, parapets, arch, East Gate); footprint, road and door checks empty; the whole loop drives and walks both ways; boats pass the open bascule and the arch; traffic queues at the barriers.
- **The jump window:** arrival at the hinge from 0.6 s to 1.9 s after the leaves start to move (about 1.3 s) gives the DRIFTWOOD LEAP at 25 m/s; a clean landing on the far deck needs arrival from 1.0 s to 1.9 s (about 0.9 s, 22 m of road at 25 m/s). At 2.0 s the leaf passes 25 degrees and the car hits a wall (35 hp). Slow cars (9 m/s or less) always drop in and sink. It reads very well on screen, but a driver has no way to ask for the bridge (finding 1).
- Top findings: (1) only a boat can raise a bridge, so the jump cannot be set up in free play, (2) swimmers are shoved 85 m off the deck and have no exit for 1 km, (3) the deck is black at night between lamps, (4) 1 km of identical empty deck, (5) no cue for the jump window.

## Findings (most important first)

1. **A driver cannot raise the bridge, so the DRIFTWOOD LEAP cannot be set up in normal play.**
   - Where: Driftwood Bascule stop lines (59, 439) east and (21, 441) west; the Lagoon Bascule (-640, 364) and (-660, 356).
   - What: `lanternCauseway.js` opens a bascule only for a boat lined up with the gap (`boatsNear`), a boat horn (`onHorn`, the airboat's hop key) or `debug.ask`. No AI boat route comes within 100 m of the causeway (`ROUTES` in `boatmodels.js`, kept clear on purpose), and a car has no horn hook. The player cannot be in a boat and a car at once; a boat left floating by the gap would hold it open, but there is no way from the water onto the deck (finding 2). So in free play the bridges stay shut for a driver and the T-045 stunt is unreachable except with the debug call.
   - Fix: give the driver a call. Cheapest: a car horn within 40 m of a stop line sets `b.req = 8` (the same path `horn()` uses), with a toast "BRIDGE CALLED". Or a call box at each barrier (E to call). Also let an AI boat cross under the Driftwood Bascule every few minutes so the world shows the bridge working.
   - Size: S. Member: codex (`lanternCauseway.js` plus a hook in `vehicles.js` or the input).

2. **Swimmers who fall off the deck are shoved 85 m away and have no exit along about 1 km.**
   - Where: the open water from s 290 to 1250: the arch ramp (x 395, z 372) west to (x -545, z 400), 970 m. Test points on both sides every 60 m. Screenshot: [05](I-006-img/05-swimmer-pushed-from-deck.jpg) (a swimmer 5 s after falling in at the Driftwood gap: the towers are 115 m away, no ladder in sight).
   - What: the deck here is 210..310 m from the island, past `LIMIT_D` (205 m) in `sea.js`. A swimmer dropped at the Driftwood gap (40, 425) is pushed within a second to z 355, then drifts to z 300 (the SAFE_D edge, 140 m from the deck), where "STRONG CURRENT" holds them. There is no ladder or ledge: all 24 probes in the deep part ended in the water, while all 18 probes in the shallow ends (s 40..220 and s 1240..1540) climbed back onto the deck by the ledge. This is exactly the end of the T-045 slow drop (sink, bail, swim): the swimmer cannot get back. The Key itself sits at 154 m, just inside the current, so wading off its south shore (482, 357) triggers the same toast.
   - Fix: T-042's ladders alone will not help, because the push-back moves the swimmer first. Exempt a corridor along the link from `LIMIT_D` and `SAFE_D` (distance to the deck under 40 m), then add the ladders: both sides of both bascule piers (the towers at (59, 439), (21, 441), (-640, 364), (-660, 356)), the arch pier legs and every 150 m. The ladder model exists in `city.js` (pier ladders) and `nearLadder` in `sea.js`.
   - Size: S for the corridor (codex, `sea.js`); M for the ladders (codex for wiring, antigravity only if a new ladder model is wanted).

3. **At night the deck is black between the lamps; the lamps light themselves, not the road.**
   - Where: the whole loop; worst the long runs s 340..630 (x 340..60) and s 700..1250, and Lantern Key. Screenshots: [02](I-006-img/02-night-deck.jpg), [06](I-006-img/06-lantern-key-night.jpg).
   - What: lamps stand every 40 m on alternating sides (about 33 lamps, so 80 m per side) and each gives a glow sprite and no pool on the asphalt. The lamp map reads 0.00 on 307 of 318 deck samples (5 m apart), against 0.08..0.19 on an Old Town street. The courier at s 860 stands on an unlit strip with the nearest lamps as small orange dots 40..80 m off; only the neon edge lines show the way. Cars show a few metres of road. It is readable and moody (the arch gantry and the bascule towers glow well, the Key lighthouse beam is good), but the road surface itself is invisible, and the Key has one lit window for 68 x 60 m.
   - Fix: add lamp-map pools like `PALISADE_LAMPS` (radius about 12, 0.7) at each lamp, or halve the spacing to 20 m with the same model; two lamps by the diner and the lookout on the Key.
   - Size: S. Member: codex (the pool wiring); no new art.

4. **One kilometre of the same deck: nothing to see, nothing to do.**
   - Where: the arch to the Lagoon Bascule (s 337..1336, x 340..-640, z 395..360); also the 530 m from the Lagoon Bascule to the East Gate with only lamps. Screenshot: [02](I-006-img/02-night-deck.jpg) shows the same straight at night.
   - What: a straight 12 m wide deck, a lamp every 40 m, a parapet, sea on both sides, the Old Town skyline far off. No pull-out, kiosk, fishing spot, sign, buoy line, mile marker or boat. The traffic probe shows 4..10 cars on the link on average, so it is not empty of cars; it is empty of places. Driving it at 25 m/s takes 40 s from arch to Lagoon with an identical view throughout.
   - Fix: a small dressing pass: two pull-out bays with a bench and a fishing kiosk (every 300 m), mile markers with the Key and Sawgrass distance, a buoy line and a few moored boats under the span, an AI sailboat crossing under the arch, and gulls on the lamps. One new prop kit in `lanternModels.js`.
   - Size: M..L. Member: antigravity (models, placement list); codex for the AI boat route.

5. **The jump has no cue for when to go.**
   - Where: Driftwood Bascule approach, s 540..633 (x 140..53). Screenshot: [01](I-006-img/01-jump-sequence.jpg).
   - What: the sequence is arms down (1.1 s), 2.5 s of warning, then the leaves rise at 12.4 deg/s. A fast car that reaches the hinge before the leaves move just drives over a flat deck and blocks the opening; one that arrives at 2.0 s or later hits a wall: 35 hp and a dead stop at 25 m/s, against 11..16 hp for a good leap and 2..4 hp for a slow one. Nothing on screen says "now". A player must start the run about 85..110 m before the hinge, at the moment the arms are down.
   - Fix: switch the barrier-tower lamps from red to green while the leaf is in the 8..25 degree band (the lamps and the angle are already in `stepBridge`); optionally a short toast "GO". Also consider a softer wall (hp 20, bounce back) so a late run is a mistake and not a punishment.
   - Size: S. Member: codex.

6. **The bascule towers pop from pale white blocks to striped towers at 300 m.**
   - Where: seen from Driftwood Pier and the beach at (40, 100..150): the swap is at about 295..330 m from the deck. Screenshot: [03](I-006-img/03-silhouette-pop.jpg) (left 310 m, right 290 m).
   - What: beyond 330 m the district draws `silBoxes`: the tower boxes are `#efe6da` (almost white) and the deck is a thin line that disappears at 330 m. At 290 m the full towers (red and navy stripes, lit gantry) appear and the frame gains 7 draw calls and 29k triangles. Same class of pop as I-004 finding 3, smaller.
   - Fix: colour the silhouette towers in the stripe colours (a dark navy base, a red band) and keep the deck line drawn to 450 m; or add a 40 m fade.
   - Size: S. Member: codex (`lanternCauseway.js` `silBoxes`).

7. **A raised leaf is a flat black wall.**
   - Where: both bascules when open, seen from the approach (59, 439) and (-640, 364). Screenshot: [04](I-006-img/04-raised-leaf-barriers.jpg).
   - What: the underside of a lifted leaf (74.5 degrees) is a very dark, flat slab at every hour, with two thin yellow lines, so it reads as a hole in the sky rather than a bridge. At night it is a black rectangle between two lit towers.
   - Fix: hazard chevrons or a lit neon edge on the leaf underside in the model, and a reflector band at the tip.
   - Size: S. Member: antigravity (`lanternModels.js` `bascule`).

8. **The slow-drop and the barrier arms leave the player with no hint.**
   - Where: Driftwood gap (40, 440).
   - What: a car under 8 m/s that rolls onto a rising leaf breaks both arms, drops into the gap, sinks and bails (as designed, tests pass), but the arms stay broken until the bridge has fully closed, so on a second approach during the same opening there is no barrier at all. It is forgiving, but the red barrier-tower lights still say stop.
   - Fix: none required; optional: turn the tower lamps white while arms are broken.
   - Size: S. Member: codex.

## Checked and fine

- Placement: `footprints`, `propsOnRoad`, `doorCheck`, `beachCheck`, `parkedCheck` all empty; 12 close-ups at noon (bascule towers and gantries both sides, Lagoon bascule, East Gate arch and booth, diner, lookout deck, lamps, parapets and joints, arch crown and ramps) show every prop seated, no clipping, no floating. A thin tan seam crosses the road where the cove road meets the deck at (505, 138); cosmetic, one frame.
- Drive and walk: `lanterntest.py` 32/33: the sedan and the bus drive the whole loop both ways (latMax 4.7 m, no air, no sink), the walker crosses it dry over the arch, a car driven at the parapet stays on the deck, the GPS routes Palisade to Sawgrass over the causeway in both modes.
- Boats: a jet ski waiting at the Driftwood Bascule has it lift and passes; with no boat the leaves come down again; a boat is stopped by the deck elsewhere; boats pass under the arch; a horn near the Lagoon Bascule lifts it. I did not film a boat pass, only the test.
- Traffic: a 4 minute simulation with the player at four places gives 4..10 cars on the link on average (up to 16 at once), 12..29 distinct cars per place; they queue at the stop line while a bridge is up and drive on after (the test line that failed is a timing race in the `warning` state, already known from T-046).
- The jump ([screenshot 01](I-006-img/01-jump-sequence.jpg)): from a 1/30 s probe, sedan, E to W, leaves rising from 0 degrees:

| arrival at the hinge after lift starts | 25 m/s | 12 m/s | 9 m/s |
| --- | --- | --- | --- |
| 0..0.5 s (0..6 degrees) | hop, no stunt (7 degrees at take-off) | leap onto the far leaf | drops in, sinks |
| 0.6 s | stunt, lands on the far leaf, 4 hp | leap onto the far leaf | sinks |
| 1.0..1.9 s | stunt clean, lands on far deck at s 669..673, 11..16 hp, air 1.1..1.5 s, apex 5..9 m | far leaf, 4 hp | sinks |
| 2.0 s and later | wall: 35 hp, stops | wall: 9 hp | wall: 4 hp |

  The window in time is about 1.3 s for the stunt and 0.9 s for a deck landing, which at 25 m/s is 22..32 m of road: easy to hit once you know where the leaves are, hard to hit blind. W to E behaved the same in the coarse first scan (both leaves). On screen (screenshot 01) the arms swing away with a visible flick and sparks, the sedan climbs and flies the 2.6 m gap with the lit towers either side and the "DRIFTWOOD LEAP" card slides in on landing; I judge it reads well. The leap on the closing leaf was not measured (my first harness closed too early); T-045 does not claim it. I did not test the chase camera during the jump (my views were fixed cameras).
- Perf: no step bigger than 30k triangles over a 10 m sweep of the approach from Old Town, the swap of the far silhouette is the largest; the 8 barrier arms add 2 instanced calls only near the causeway.
- No page errors in any run.

## Lead's decisions

*Decided 2026-12-19 by the lead.* A sharp pass. The jump timing numbers are exactly what was needed.

1. **Findings 1, 3 and 5, plus the silhouette pop, become T-053** (codex, high), in this order:
   - **a car horn at a bascule's stop line asks the bridge to lift:** the same request path as a boat, with the same 20 s drop, and only when no boat is waiting;
   - **the barrier-tower lamps turn green** while the leaf is in its jump window (8–25°) and red outside it;
   - **lamp pools on the deck:** ≤ 20 m to a pool on the main deck, the T-048 / T-033 standard, +0 calls if they merge;
   - **the silhouette towers fade in** like T-048's Palisade fade.
2. **Finding 2 goes to T-042, now high:** exempt the causeway corridor (about 40 m each side of the deck) from the swim limit first, then add the ladders onto the deck, Lantern Key and both bascule piers. Nobody should be stranded.
3. **Finding 4 and the black leaf become A11** (antigravity): dress the 1 km from the arch to the Lagoon Bascule (two pull-outs with a kiosk or a fishing spot, marker buoys, a lit sign or two), and give the leaf's underside some detail so a raised leaf doesn't read as a flat black wall. Budget ≤ +3 calls and ≤ +40k triangles in any view. An AI sailboat on the route is T-047's *Marigold*, already queued.
