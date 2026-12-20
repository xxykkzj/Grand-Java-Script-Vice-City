# LC1 · City week and life sites

Codex · agent/codex/LC1-city-week · ready for review

## Changes

- `src/game/cityWeek.js` samples the existing environment clock. It supplies today's and tomorrow's notices, the active gathering, rain cues and a half-open shift helper.
- `src/world/lifeSites.js` resolves eight sites from the atlas and registered layout. The path lookup checks the owning district's live detail and visibility.
- `tests/cityweek.mjs` exercises all seven days, both Thursdays, overnight ownership, jumps, repeat samples and progressive availability.
- `docs/collab/handoffs/LC1-city-week.md` records the interface and my checks.

## Integration

LC5 can keep one `resolveLifeSites(game.L)` result per world after registration. The list uses atlas IDs O and K. Each resolved site carries its boot name, including old → town. Call `pathSite(sites, game.districts, id)` for a current path request. A missing, hidden, detached or unfinished owner returns null. Clearing steps alone is too early during shadow and buffer work. No grid or scene traversal is needed.

The two back-row entrances use the ordinary door, leaving the diner's venue door alone. A missing shelter gives a null stop. Prism and the Flamingo use the same door markers as main. The Solano thresholds follow keyCity's facade offsets. Recheck those offsets if the models change. The promenade anchor locates the neighbourhood only. LC2 owns safe approach points, crossings and route checks.

Sample `cityWeek(game.env)` on simulation ticks. Keep the last sample on pause or arrival hold. The result has a one-based day, Monday-zero weekday, fractional hour, today, tomorrow and window (current gathering or null). `shiftDay(clock, 20, 1)` returns the starting day or null. No elapsed-time queue, save fields or loop changes. LC4 can key text by notice id and rain cue. The optional second argument enables the future First Light row independently of camera visibility.

## My checks

- `node tests/cityweek.mjs` passed 7/7. A development run caught a stale wall coordinate during the door-offset change. The final checks use a numeric tolerance for projected coordinates.
- `node tests/addressdata.mjs` passed 8/8.
- `npm run build` passed before and after, including a final rebuild after the offset adjustment. Local output 3,302,639 → 3,302,639 bytes (+0), identical SHA-256. The checked-in HTML started at 3,299,225 bytes. The 3,414-byte rebuild difference was already present before LC1.
- `python tests/viewperf.py --seed 19 --views street --warmup 10 --frames 20` with local Chrome and SwiftShader, 960 × 540. All six placement arrays empty per tier in both runs. Four of four geometry comparisons under +10%. No affected runtime views yet. The two samples measure the same bundle.
- Local Playwright probe passed with zero page errors. I bundled the site module in memory and loaded it into a test page using common.boot with wait_for_world disabled. All eight sites resolved, including actual stops at x −75 and 65. Five Old Town sites were active and Mirabel was gated while Solano was detached. Moving the player and camera to Solano enabled Mirabel with the same site object. The final probe also checked all three Solano thresholds.

| Street median | Calls | Triangles | JS ms | Frame p50 ms |
| --- | ---: | ---: | ---: | ---: |
| Low | 75 → 75 | 623,778 → 623,778 | 5.40 → 4.70 | 372.75 → 297.00 |
| High | 108 → 108 | 721,517 → 721,671 | 6.15 → 6.20 | 348.45 → 324.35 |

## Open question

P4 specifies a 06:00 fallback opening but no separate end. I kept Thursday's 07:00 close. LC9 can switch to the 05:00–07:00 exchange once the site exists.

## For the dispatcher

- No outstanding LC1 blocker. No dependency installation or network access needed. No phone measurements or full regression sweep. Runtime scheduling, suppression and physical routes stay with later waves.
- The build rewrote dist/index.html and README.md temporarily. I restored the original bytes and removed the temporary local runtime cache. No other files outside the claim remain changed. Board and log untouched.
- The brief leaves the fallback duration open as noted above. No other misses.
