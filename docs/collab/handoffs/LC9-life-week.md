# LC9 · Tidewell in the city week

Branch `agent/codex/LC9-life-week`. Calendar and site integration complete. Job availability wiring pending.

## Changes

- `src/world/lifeSites.js` resolves Tidewell's four TW9 counters from the existing anchors. The exchange uses the auction steps in dry weather and has a separate point beneath the existing canopy. Paths use the district detail and visibility guard.
- `src/game/cityWeek.js` publishes the Thursday 05:00–07:00 exchange window to the live clock and existing notice boards. The seven windows select their established wet cues. Storms cancel outdoor windows. Monday's sock sorting and Wednesday's lobby swap remain available. Tidewell's daily schedule lists the ferry's 06:00, 12:00 and 18:00 departure hours.
- `tests/lifeweek.py` checks the seven windows and weather rules, four live counter positions, path readiness, ferry slots, the job eligibility predicate and the live Thursday notice.
- `docs/collab/handoffs/LC9-life-week.md` records the schedule choices, verification and remaining integration.

## Schedule choices

The review specifies the Thursday gathering and the ferry slots. For daily job availability I used 05:00–18:00 at the exchange, 06:00–18:00 at the yard, 06:00–22:00 at the burger window and 24-hour access to the First Light desk. The exchange, yard and window support ordinary rain and suspend outdoor job service in storms. Rudy's tape offer follows the yard shift. The calendar accepts the full game environment for the shipped schedule. Bare `{ day, tod }` samples retain LC1's Thursday fallback and can select Tidewell with the existing second argument.

## Verification

- `npm.cmd run build` passed 1/1. The generated HTML was 3,585,233 bytes, compared with 3,587,592 for the checked-in worktree copy. With LF line endings on both sides, 3,581,164 → 3,584,565 bytes (+3,401). The comparison includes any intervening source changes since the checked-in bundle.
- `node --test tests/cityweek.mjs` passed 7/7.
- `python -B -u tests/lifeweek.py` passed 41/41 in Chrome with SwiftShader, including zero page errors.
- `python -B -u tests/smoke.py` passed 23/23 in the same setup with zero page errors. All five placement probes returned empty arrays.
- Schedule and location data add zero meshes, draw submissions or triangles on Low and High. Per-view calls and triangles were unmeasured under the geometry-only rule for `viewperf`.

## Open questions

Confirm the provisional daily counter hours and whether active visits should wait at a closed counter. Any active-visit gate should keep the checkpoint and let the job continue when the venue reopens.

## For the dispatcher

- `tidewellOfferOpen` supplies the tested eligibility rule. Live offers, map stars and GPS still use unfiltered `J.sideOpen()`. Completing this requires a `src/game/jobs2.js` hook for offers and a `src/game/missions.js` change so Continue can find a previously accepted job even outside its offer hours. The TW11 end-to-end fixture uses 23:00 before a market visit and may need its clock setup updated if active visits must wait.
- The Thursday notice and weather cue are live. Physical gathering choreography needs a consumer in `src/actors/routines.js`. The existing actor plans are based on their own shifts, and the existing ferry dispatcher owns its route and retries.
- Verification used installed dependencies and local Chrome. No network verification is pending. The build's generated files are temporary and the original copies are restored.
