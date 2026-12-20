# T-087 · CI coverage and runner flakes

Codex · `agent/codex/T-087-ci-checks` · local handoff

## What changed

- `.github/workflows/tests.yml` discovers top-level Python and Node scripts and accepts either stem for manual runs. The build runs selected Node scripts with inherited output and propagates nonzero exits. Node-only runs skip the Python matrix, artifact and Playwright setup. Kept one build, npm and Playwright caches, docs-only exclusions, Python dependency overrides and the 25/30 minute timeouts. Removed the bridge exemption and log grep.
- `tests/README.md` describes discovery, selection, failure handling and the separate traffic and story coverage.
- `tests/bridgetest.py` places an ordinary rail car, isolates its lane and steps traffic for at most 900 ticks. Requires both ramps, the 14 m crown and a completed crossing. Each height must be finite and within 0.15 m of the surface. Driving uses bounded 30 Hz physics. Foot, exit, GPS and resumed driving wait for state. A fresh manual save before driving and rentals replaces the open-ended dependence on whatever unsafe state those left behind. The shared smoke runner checks page errors through reload and fails the process. `midspan.py` already covers the story and stays independent.
- `src/app/debug.js` fixes a timing error in the opt-in recorder. Traffic checks the old camera when recycling. The follow camera then turns before the next draw. The recorder used to join two different cars by pool index when the second came into view. It now checks the new body against the previous frustum for tagged placements and starts a new swap history only when both ends were outside that view. Visible departures, visible arrivals into the old view and untagged changes still count. No gameplay or tolerance change.
- `tests/lanterntest.py` fixes a fixture issue. The synchronous traffic loop bypassed the live neighbour rebuild. A random vehicle ahead could stop the probe well before the gate. The test now repairs a traffic car and rebuilds an isolated lane each tick while retaining the real bridge logic, stop accuracy, speed, two-second hold and crossing checks.
- `tests/parktest.py` fixes a timing assumption. Boat-only ticks skip the main loop's mixer. Wait one live frame, verify the same airboat and read the engine profile once. The previous code could check stale state and print a different sample.

## Local verification

Windows, existing Chrome with SwiftShader and muted audio. Browser suites ran concurrently to stress frame timing. All numbers below are from this worktree.

- `npm run build` passed. `node tools/i18n-extract.mjs --check` passed with 2,518 keys and 142 patterns.
- Ran both embedded Node programs from the workflow offline with local Node 26.13.1. Full selection returned all 33 eligible Python jobs and `addressdata.mjs` (8/8). The Node-only and bridge-only selections matched, an unknown name failed, and a temporary failing assertion discovered as a new .mjs returned exit 1. No `boardtool.mjs` in this checkout.
- `python tests/bridgetest.py` passed twice, 20/20 each. Last crossing sampled east/crown/west 171/41/157, zero height violations. Disabled the rail car in memory and reran the entire suite. With 0/0/0 samples it failed the crossing assertion, 19/20, exit 1. Injecting a height offset in a separate probe populated the bad sample list. `python tests/midspan.py` passed 7/7.
- `python tests/lanterntest.py` passed 54/54. In a separate A/B replay, seeded the neighbour grid with a stationary driver at the lane distance needed to hold the probe at 552.9 m. The previous loop stayed at 552.9 m both up and down. The new loop held at 618.7 m for 116 ticks (line 619.13 m) and reached 845.5 m once closed. This reproduces the symptom, though the original hosted run has no neighbour dump.
- `python tests/parktest.py` passed twice, 49/49 each. Saw the airboat profile on the live mixer after the frame boundary.
- `python tests/carflicker.py` passed 48/48 over all 12 default 60-second views (Low and High). Forced frequent hidden placements while alternating forward and back on the Low causeway follow camera. The old recorder flagged hidden reuse in frames where the camera turned. The new one saw zero type changes over 100 stress ticks with 7,224 recycle/retype hook calls. Replayed four controlled transitions using the same spare car, actual draws, placement hooks and camera shots on both builds. Counts before → after were hidden reuse revealed by a camera turn 1 → 0, visible retype 1 → 1, visible departure 1 → 1, arrival into a stationary view 1 → 1.
- `python tests/viewperf.py --views bridge --warmup 5 --frames 10 --seed 1312` with a baseline built using HEAD's debug module. Low calls 107 → 107 and triangles 634,281 → 634,281. High calls 121 → 121 and triangles 712,614 → 712,614. All four gates +0.00%, under +10%. All six placement lists empty on each tier. Under parallel software rendering High p95 varied from 612 to 1,788 ms, so timing is advisory. Local built HTML 3,280,830 → 3,280,972 bytes (+142). Restored tracked HTML and root README.

## For the dispatcher

- Exclude the untracked `node-compile-cache/` from staging. Local Node generated 398 cache files (1,076,160 bytes) with the temporary directory kept inside this worktree. Automatic approval rejected their cleanup without a detailed reason.
- No hosted runs, installs, push, PR or publication. Please confirm a full hosted run including the blocking bridge, a single Node selection and the negative bridge control on the runner. The local simulations support enabling the gate. Hosted reliability remains unverified.
- T-087's board row omits the two flake fixtures `tests/lanterntest.py` and `tests/parktest.py` plus the shared recorder `src/app/debug.js`. These are the only extra implementation files. The unchanged carflicker thresholds exercise that recorder directly. No board or log edits here.
- The brief references a board tool absent on this branch. Top-level .mjs discovery will include it once present. No changes needed outside this project.
