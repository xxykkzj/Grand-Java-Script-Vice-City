# P6 Palisade Heights: story: handoff
Agent: antigravity · Branch: agent/antigravity/P6-palisade-story · Status: review

## What changed
- `src/game/palisadeStory.js` (new, not yet wired into the game):
  - **Cast (`CAST_PALISADE`, `CAST2` shape):** `ROXY` (DJ Roxy, Wave 86 FM Observatory), `MILO` (Starlite Drive-In projectionist & kiosk), and minor walk-on `CARMEN` (Carmen Crest, retired 1970s stunt driver at Cascada Cliffside Villas).
  - **Landmarks (`PALISADE_LANDMARKS`, `LANDMARKS` shape):** 24 landmarks covering the Lumina East Viaduct (`x +300..+460, z 44..62`), South Cove Jetty (`+540, +170`), Observatory Summit Helipad (`+735, -15`), switchback hairpins, Starlite Drive-In, Wave 86 FM Observatory, Cascada Cliffside Villas, and open cove/channel water buoys. Fixed brief coordinates have no flag; 16 headland/buoy points carry `provisional: true` until T-024's final layout lands.
  - **Follow path (`PALISADE_FOLLOW_PATHS`, `FOLLOW_PATHS` shape):** `"GLITZ'S SIGNAL VAN"` (purple `van` descending from Cascada Villas to South Cove Jetty, flagged `provisional: true`).
  - **4 chained caper jobs (`PALISADE_JOBS`, `ACT2_JOBS` / `SIDE_JOBS` shape):**
    1. `palisade_signal` (**DEAD AIR ON THE CLIFF**, giver `club`, `after: 'sunbowl_encore'`, `$1,000` + Wave 86 FM Sunset Preset): crosses the viaduct and switchbacks with Kilowatt's Sunbowl remix, photographs Marty's pirate repeater by Cascada Villas, tails his van to South Cove Jetty, and reports to DJ Roxy at the Observatory.
    2. `reel_runaway` (**REEL RUNAWAY**, giver `drivein`, `after: 'palisade_signal'`, `$1,100` + free Drive-In snacks): grabs Milo's dry-box from Carmen at Villa Sol, rides a jet ski under the Lumina East Viaduct boat arch to catch Reel 2 of *Neon Drifter*, buys a Quartz Cinema Bulb from Zizi (`arms`), and rushes back to the Starlite Drive-In.
    3. `cliffside_rush` (**HAIRPIN EXPRESS**, giver `observatory`, `after: 'reel_runaway'`, `$1,300` + 15% off Villa Sol): meets Vex Navarro and BEEP-86 on the Summit Helipad, flies 4 aerial camera marks, mounts Carmen's tuned stunt scooter, and carves 5 switchback marks down to Villa Sol.
    4. `starlite_premiere` (**STARLITE PREMIERE**, giver `drivein`, `after: 'cliffside_rush'`, `$1,600` + Starlite Premiere Jacket): waits until night, picks up Dee's Starlite Fizz at the Velvet Flamingo (`bar`), runs it across the viaduct to the Drive-In, and snaps the lit 26 m screen from the Observatory Balcony.
  - **Perks & outfit (`PALISADE_PERKS`, `PALISADE_OUTFITS`):** `wave86_sunset`, `drivein_snacks`, `villasol15`, `starlite_jacket` (`STARLITE PREMIERE` bomber; avoids colliding with T-025's Sunset Drifter reward).
  - **Counters, snack menu & radio liners:** `PALISADE_BARKS` (`story.js` `BARKS` shape for `drivein` and `observatory`), `PALISADE_COUNTER_LINES` + `PALISADE_BARK_AFTER` (`story2.js` shape for `ROXY`, `MILO`, `CARMEN`, `KILO`, `BEEP`, `VEX`, `GLITZ`), `DRIVE_IN_MENU` (`story.js` menu shape: Buttered Popcorn, Starlite Slush, Cliffside Nachos, Starlite Fizz), and `WAVE86_RADIO_LINES`.
- `STORY.md`: appended one new section, `## Palisade Heights` (cast table, readable script for all 4 jobs, counter lines, Drive-In kiosk menu, and the text-only **Wave 86 FM: radio theme brief** with mood, tempo, instruments, and 4 original tracks). Existing sections left untouched.
- `dist/index.html` and `README.md` left unchanged.

## How to check
1. Run the Node self-check (verifies `palisadeStory.js` shapes against `story.js` and `story2.js`, step types, cast keys, landmark keys, follow paths, no empty strings, and no weapons):

```bash
node --input-type=module -e "
import * as S1 from './src/game/story.js';
import * as S2 from './src/game/story2.js';
import * as P from './src/game/palisadeStory.js';

const errors = [];
const assert = (cond, msg) => { if (!cond) errors.push(msg); };
const story2Jobs = [...S2.ACT2_JOBS, ...S2.SIDE_JOBS];
const allowedStepTypes = new Set(story2Jobs.flatMap((j) => j.steps.map((s) => s.type)));
const allowedStates = new Set(story2Jobs.flatMap((j) => j.steps.filter((s) => s.state).map((s) => s.state)));
const allowedShots = new Set(['cu', 'ots', 'two', 'wide']);
const allowedActs = new Set(['talk', 'point', 'shrug', 'nod', 'wave', 'think']);
const allowedSurfaces = new Set(['foot', 'roof', 'air', 'water']);
const allCast = { ...S1.CAST, ...P.CAST_PALISADE };
const allLandmarks = { ...S2.LANDMARKS, ...P.PALISADE_LANDMARKS };
const allFollows = { ...S2.FOLLOW_PATHS, ...P.PALISADE_FOLLOW_PATHS };
const allPlaces = new Set([...Object.keys(S1.BARKS), ...Object.keys(P.PALISADE_BARKS), 'penthouse', 'studio', 'villa', 'houseboat']);
const existingJobIds = new Set([...S1.STORY_LINE, ...S2.SIDE_JOBS].map((j) => j.id));
const allJobIds = new Set([...existingJobIds, ...P.PALISADE_JOBS.map((j) => j.id)]);

for (const [k, v] of Object.entries(P.CAST_PALISADE)) {
  assert(!S1.CAST[k] && v.name?.trim() && /^#[0-9a-f]{6}$/i.test(v.color) && v.voice > 0, 'Bad cast: ' + k);
}
for (const [n, L] of Object.entries(P.PALISADE_LANDMARKS)) {
  assert(!S2.LANDMARKS[n] && Array.isArray(L.at) && L.at.length === 2 && L.at.every(Number.isFinite) && allowedSurfaces.has(L.s), 'Bad landmark: ' + n);
}
const checkLines = (lines, ctx) => {
  assert(Array.isArray(lines) && lines.length > 0, 'Empty lines: ' + ctx);
  for (const [spk, text, shot, act] of lines) {
    assert(allCast[spk] && typeof text === 'string' && text.trim().length > 0, 'Bad line: ' + ctx);
    if (shot !== undefined) assert(allowedShots.has(shot), 'Bad shot: ' + ctx);
    if (act !== undefined) assert(allowedActs.has(act), 'Bad act: ' + ctx);
  }
};
for (const j of P.PALISADE_JOBS) {
  assert(!existingJobIds.has(j.id) && allPlaces.has(j.giver) && (j.after === null || allJobIds.has(j.after)), 'Bad job meta: ' + j.id);
  assert(P.PALISADE_PERKS[j.perkId] && !S2.PERKS[j.perkId], 'Bad perk: ' + j.perkId);
  checkLines(j.intro, j.id + '.intro');
  for (const [i, s] of j.steps.entries()) {
    assert(allowedStepTypes.has(s.type) && s.type !== 'zap', 'Bad step type: ' + s.type);
    if (s.place) assert(allPlaces.has(s.place), 'Bad place: ' + s.place);
    if (s.at) assert(allLandmarks[s.at], 'Bad at: ' + s.at);
    if (s.ashore) assert(allLandmarks[s.ashore], 'Bad ashore: ' + s.ashore);
    if (s.to) assert(allLandmarks[s.to], 'Bad to: ' + s.to);
    if (s.points) for (const pt of s.points) assert(allLandmarks[pt], 'Bad point: ' + pt);
    if (s.type === 'photo') assert(allLandmarks[s.target], 'Bad photo target: ' + s.target);
    if (s.type === 'follow') assert(allFollows[s.target], 'Bad follow target: ' + s.target);
    if (s.type === 'wait_until') assert(allowedStates.has(s.state), 'Bad state: ' + s.state);
    if (s.talk) checkLines(s.talk, j.id + '.steps[' + i + '].talk');
  }
}
for (const [pl, [spk, lines]] of Object.entries(P.PALISADE_BARKS)) {
  assert(allCast[spk] && lines.length > 0, 'Bad bark: ' + pl);
}
for (const [spk, lines] of Object.entries(P.PALISADE_COUNTER_LINES)) {
  assert(allCast[spk] && lines.length > 0 && allJobIds.has(P.PALISADE_BARK_AFTER[spk]), 'Bad counter: ' + spk);
}
const walk = (v, p) => {
  if (typeof v === 'string') assert(v.trim().length > 0, 'Empty string: ' + p);
  else if (Array.isArray(v)) v.forEach((x, i) => walk(x, p + '[' + i + ']'));
  else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, p + '.' + k));
};
walk(P, 'palisadeStory');
console.log({ ok: errors.length === 0, errors });
if (errors.length) process.exit(1);
"
```

2. Run `npm run build` and verify zero errors (then restore `dist/index.html` and `README.md`).

## Numbers
- **Node self-check:** PASS (`ok: true`, 0 errors)
  - New cast: 3 (`ROXY`, `MILO`, `CARMEN`)
  - Landmarks: 24 (8 fixed from brief, 16 marked `provisional: true`)
  - Jobs: 4 (`16` steps total; 9 existing `story2.js` step types used: `route`, `photo`, `follow`, `drop`, `boat_route`, `buy`, `mount`, `wait_until`, `visit`; 0 weapon steps)
  - Dialogue lines: 74 (max line length: 87 chars, all under `SCRIPT_BRIEF.md`'s 90-char guideline)
  - Counter bark places: 2 (`drivein`, `observatory`); post-job counter speakers: 7; Drive-In menu items: 4; Wave 86 FM radio liners: 4
- **Build (`npm run build`):** PASS (exit 0; `dist/index.html` 2908.3 KB — 0 KB delta while unwired; standalone esbuild check of `src/game/palisadeStory.js` = 25,502 B raw / 17,072 B minified, 0 errors, 0 warnings).
- **Performance (Low / High):** +0 draw calls / +0 triangles (story data & docs only; unwired until T-027).

## Not done / risky
- Not wired into `src/game/story.js`, `src/game/jobs2.js`, or any world/venue code (by design; T-027 owns wiring).
- 16 landmarks and `PALISADE_FOLLOW_PATHS["GLITZ'S SIGNAL VAN"]` use provisional coordinates inside the brief's bounds (`x +460..+820, z -150..+170`) and must be snapped to T-024's exact switchback road, Drive-In, Observatory, and Villa Sol anchors during T-027.
- In `reel_runaway` step 2 (`boat_route`), `jobs2.js`'s current `S.lend()` defaults to spawning the loaned jet ski off Starboard Marina (`-812, 246`); T-027 should spawn the loaner off `SOUTH COVE JETTY` (`540, 186`) for this job.
- `PALISADE_JOBS[0]` sets `after: 'sunbowl_encore'` to pick up after Act II's finale; T-027 can relax that to `null` (or Act I complete) if the owner prefers Palisade jobs open earlier.

## Questions for the owner / other agents
- **T-024 / T-027:** Please confirm the final place keys (`drivein`, `observatory`) and snap the 16 `provisional: true` landmarks + `GLITZ'S SIGNAL VAN` path points to T-024's final terrain and road spline.
- **T-027:** Should `palisade_signal` stay gated behind `sunbowl_encore` (chronological hook after Act II) or unlock as soon as Act II starts?

## Review (filled by the reviewer)
-
