# B-001 Car flicker: rounds 1-4 handoff
Agent: codex · Branch: agent/codex/B-001-car-flicker · Status: review

Current status: round 4 repairs length normalization; dispatcher validation and the legacy wedge wheel-layout test conflict remain outstanding. See the round-4 section at the end. Earlier measurements are retained below.

Round 1 implementation is ready for dispatcher measurements. No build or browser was run, no dependencies installed, no network used, no commits made, and `dist/` was not changed. Round 2 is required before declaring the visual bug fixed. Evidence images: `docs/collab/briefs/B-001-img/near.png` and `far.png`.

## What changed

- `src/actors/traffic.js`: protect both ends of recycling with the real camera frustum; enable hiding at every local `place()` call; protect density/roster removal; use camera position for fixed-shot population; stamp recycling/retyping at source.
- `src/core/util.js`: optional world-height/body-frustum path in `unseen`; raise `outOfSight`'s distance limit to at least camera far and `420 * VIEW.far`.
- `src/vehicles/vehicles.js`: stamp `setType` and LOD changes, expose actual render geometry/instances to the recorder, widen LOD hysteresis on promotion, centralize everyday geometry construction for later A6 integration.
- `src/vehicles/heroCars.js`: stamp pool release/assignment; widen acquisition and displacement hysteresis without extending the release distance or increasing the pool cap.
- `src/app/debug.js`: opt-in post-draw recorder and start/stop/status/data API; apply `debug.shot` camera pose immediately before the next traffic tick.
- `tests/carflicker.py`: 60-second default, adjustable duration, report-only mode, per-cause counts/events and optional full samples; fresh Low/High pages in three views with normal third-person following and fixed shots; optional detached-focus shots.
- `docs/collab/handoffs/B-001-car-flicker.md`: evidence, individual fixes, verification limits and dispatcher commands.

### Suspect verdicts and evidence

Original line references below mean HEAD `014998dfe00c32ea9d657208dce7fc7d0a832048`. At handoff time `origin/main` is `83bc5cc9fa3d7d5b44e4e94fc199f09abe44d410`; it differs from HEAD only in the board/log, so these source references also describe that baseline. Other references mean the working files.

1. **Recycling/retyping in view — proved as a reachable code defect; occurrence counts need the recorder.** Original `src/core/util.js:250` passes 260 to `unseen`, whose distance shortcut returns true beyond that limit. Districts remain detailed through `420 * VIEW.far` (`src/world/districts.js:31`). Original `src/actors/traffic.js:49` defaults `hide` to false; `:56` checks only the destination, never the old position. The callers at original `:278`, `:280`, `:287` omit `hide`. Even a caller supplying true could remove an on-screen source car. Retyping is explicit in original `:81`. This establishes possible on-screen relocation/type changes, not their frequency or responsibility for the pictured parked car.
2. **Camera versus focus — proved mismatch; disproved as a complete explanation.** Original `src/actors/traffic.js:50` centers candidate distances on the player while `:56` tests the camera. Original `src/app/debug.js:90` only stores a shot; traffic updates at `src/app/loop.js:84` before the shot is applied at `:141`. A remote shot can therefore starve/recycle traffic around a different center and its first tick uses the preceding camera pose. Working `src/actors/traffic.js:49` and `src/app/debug.js:217` address those two paths. Normal following views and parked hero/everyday swaps do not require a detached test camera; this suspect cannot explain the entire report. Compare `shot` and `shot-offset` recordings for actual impact.
3. **Model boundaries — shape mismatch and possible repeated crossings proved; observed rate needs the recorder.** Original `src/vehicles/vehicles.js:139` scales an independently constructed everyday model to hero dimensions; scaling cannot match a different silhouette. The supplied near/far images are consistent with that. Original LOD logic at `:808` switches out at 59/94 m and in at 51/86 m (Low/High). Original `src/vehicles/heroCars.js:89`, `:95`, `:106` releases above 38 m, acquires below 34 m and displaces an incumbent when a newcomer is more than 3 m closer. Alternating distances across both sides permits unlimited switches; there is no time/approach lock. **A stationary car/camera flickering merely at exactly 34 m is disproved by these conditions:** acquisition alone cannot release it again without exceeding 38 m, becoming ineligible, or losing a contested pool slot. Neither wider hysteresis nor code inspection proves the required maximum swap rate. The A6 silhouette correction remains deliberately unwired.

### Individual fixes and expected recorder evidence

1. **Protect source and destination** (`traffic.js:51`, `:53`, `:60`): a conservative 12 m body sphere at road/car height must miss the real frustum. Passing `Infinity` disables the arbitrary horizontal far cutoff; the camera's actual far plane still bounds the frustum, including boosted district views. This is stricter than the previous 2D building-ray shortcut. Expected: no visible `recycle/retype` type/model transitions, including teleports out of the 400 m recording region.
2. **Enable hiding consistently** (`traffic.js:95`, `:100`, `:254`, `:283`, `:285`, `:292`): all local callers pass true; the default is also true. New traffic starts off until placement succeeds. Density relocation filters hidden source candidates (`:240`); density parking (`:247`) and patrol retirement (`:284`) also check sight. Expected: recycling source counts can still increase while on-screen recycling transitions stay zero. Visibility-only appearance/disappearance is in the frame rows, not counted as a type/model change.
3. **Remove the shared 260 m shortcut** (`util.js:259`): `outOfSight` uses `max(camera.far, 420 * VIEW.far)`. Existing point-only `unseen` callers retain their prior cone policy; traffic explicitly opts into height-aware frustum testing (`util.js:241`). Expected: no distant traffic recycling attributable to that shortcut; other consumers of `outOfSight` still need regression coverage.
4. **Align fixed-camera traffic** (`traffic.js:49`, `:239`; `debug.js:217`): shot views populate around the camera and take effect immediately; normal play retains player-centered population. Expected: remote `shot-offset` views receive traffic, with no on-screen retype attributable to camera/focus separation.
5. **LOD hysteresis** (`vehicles.js:824`): change promotion from 51/86 to 43/78 m; retain demotion at 59/94 m. Expected: fewer `LOD` model transitions when distance varies inside the enlarged band. No promise of a ten-second cooldown.
6. **Hero hysteresis** (`heroCars.js:92`, `:99`, `:110`): acquire below 30 m, retain release above 38 m, require an 8 m challenger advantage instead of 3 m; retain ten slots. Expected: fewer `hero pool` model transitions from small boundary movements or bunching. Close visible swaps remain possible and need round-2 tuning/A6.
7. **A6 seam only**: `everydayGeometry(id, template)` at `src/vehicles/vehicles.js:51` is the one construction function where `HERO[id]` will select `mid(id)` for all 14 types. The instanced sedan calls it at `:117`; the other 13 types call it through the batch loop at `:146`. No `heroCarMid.js` import or call exists yet. During integration, check the sedan's vertex-color/paint material contract and whether the old fit block at `:147` should be bypassed for already matched geometry; the seam alone does not prove material compatibility.

## How to check

### Recorder contract

```js
__neon.debug.carRecordStart({ seconds: 60 });
__neon.debug.carRecordStatus(); // lightweight progress, automatic stop after duration
__neon.debug.carRecordStop();   // summary/events; also supports early manual stop
__neon.debug.carRecordData();   // includes all per-frame rows
```

`src/app/debug.js:19` wraps `gpu.draw` only during recording and restores it on stop. Each frame records cars within 400 m as `[idx, type, modelId, lod, hero, x, z, visibleOnScreen]`. A model ID is the actual batch geometry ID or base sedan/bike ID, not merely `c.model`. It is stable within a run, not a cross-build identifier. Visibility uses transformed geometry spheres, real camera layers/frustum, ancestor visibility, batch visibility and zero-scale hiding; it does not perform building/depth occlusion testing. A transition counts when either adjacent endpoint is on screen, so recycling away cannot evade counting. Transient changes reversed before drawing are not separate visible changes.

Source hooks are `traffic.js:65`, `:86`, `vehicles.js:326`, `:825`, `heroCars.js:81`, `:120`. `counts` groups visible transitions and changed fields by cause. `sourceCounts` includes off-screen mutation notifications too, so is not a flicker count. Multiple causes in a frame are preserved in `events[].sources`; a field is attributed to its last relevant source. Missing tags are explicit `untagged` failures, not guessed causes.

The test fails for any visible type change or two model swaps by the same car less than 10 seconds apart. `--report` disables only that flicker gate; page errors, empty/invalid recordings and untagged changes still fail. Durations/windows use wall time; inspect `gameSeconds`, `frameCount` and `maxFrameGap`, especially with software rendering. Default coverage is 12 recordings (two tiers, three views, follow/shot). Follow uses real W/S input every five seconds with the normal third-person courier camera.

### Dispatcher: prepare an instrumentation-only before build

These commands are for round 2 and were **not executed** in this restricted round. Run in PowerShell at the project root, using existing local dependencies and a locally installed browser/Playwright. If dependencies or browser binaries are absent, report the missing validation rather than installing/downloading under the current constraints. Set `CHROME` to the actual local executable if the existing Playwright browser is unavailable.

The following creates a separate source snapshot inside this project, without changing branches or overwriting working changes. It copies only recorder plumbing/source tags into the baseline, retaining original placement, shot behavior and all original thresholds. The snapshot directory must not already exist. The pinned revision is the `origin/main` observed above; no fetch is needed.

```powershell
Set-Location 'C:\Users\biand\Documents\gjsvc-B-001'
@'
from pathlib import Path
import subprocess, tarfile
root = Path.cwd()
dst = root / '.b001-before'
assert not dst.exists(), 'Choose a fresh snapshot directory; do not overwrite a prior run'
dst.mkdir()
rev = '83bc5cc9fa3d7d5b44e4e94fc199f09abe44d410'
subprocess.run(['git', '-c', 'safe.directory=' + root.as_posix(), 'archive',
                '--format=tar', '--output=' + str(dst / 'source.tar'), rev], check=True)
with tarfile.open(dst / 'source.tar') as archive:
    for member in archive.getmembers():
        assert (dst / member.name).resolve().is_relative_to(dst.resolve())
        assert not member.issym() and not member.islnk()
    archive.extractall(dst)
def read(path, current=False):
    return ((root if current else dst) / path).read_text(encoding='utf-8')
def write(path, text):
    (dst / path).write_text(text, encoding='utf-8')
def part(text, start, end):
    return text[text.index(start):text.index(end, text.index(start))]
def once(text, old, new):
    assert text.count(old) == 1, old
    return text.replace(old, new, 1)
p = 'src/app/debug.js'
s, current = read(p), read(p, True)
s = "import * as THREE from 'three';\n" + s
s = once(s, '// ctx:', part(current, '// B-001:', '// ctx:') + '// ctx:')
s = once(s, '  const sound = mixer.sound;', '  const sound = mixer.sound;\n  const carRecorder = createCarRecorder(game, gpu);')
s = once(s, '    warp:', part(current, '    carRecordStart:', '    warp:') + '    warp:')
write(p, s)
p = 'src/vehicles/vehicles.js'
s, current = read(p), read(p, True)
s = once(s, 'function setType(c, id, color)', "function setType(c, id, color, cause = 'setType elsewhere')")
s = once(s, '    tintOf(c);\n    return c;', "    tintOf(c);\n    c._carTrace?.(cause, ['type', 'model', 'lod'], 'setType');\n    return c;")
s = once(s, '    retint(c)', part(current, '    // Recorder reads', '    retint(c)') + '    retint(c)')
old = next(line for line in s.splitlines() if 'if (lod !== c.lod)' in line)
new = next(line for line in current.splitlines() if 'if (lod !== c.lod)' in line)
s = once(s, old, new)
write(p, s)
p = 'src/actors/traffic.js'
s, current = read(p), read(p, True)
start, end = '  function retype(c, x)', '  for (let i = 0; i < TRAFFIC; i++)'
s = once(s, part(s, start, end), part(current, start, end))
line = next(line for line in s.splitlines() if 'resetDamage(c); vehicles.retint(c);' in line)
s = once(s, line, line + "\n      c._carTrace?.('recycle/retype', [], 'place');")
write(p, s)
p = 'src/vehicles/heroCars.js'
s, current = read(p), read(p, True)
start, end = '  function release(s)', '  const cand = [];'
s = once(s, part(s, start, end), part(current, start, end))
line = next(line for line in s.splitlines() if 'c.wheelA = c.wheelA || 0;' in line)
s = once(s, line, line + "\n        c._carTrace?.('hero pool', ['hero', 'model'], 'assign');")
write(p, s)
print('Instrumentation-only baseline prepared:', dst, rev)
'@ | python -
if ($LASTEXITCODE -ne 0) { throw 'Baseline preparation failed' }
Push-Location .b001-before
npm run build
Pop-Location
if ($LASTEXITCODE -ne 0) { throw 'Baseline build failed' }
python tests/carflicker.py --html .b001-before/dist/index.html --seconds 60 --report --frames --out .b001-before-cars.json
python tests/carflicker.py --html .b001-before/dist/index.html --seconds 60 --report --modes shot-offset --out .b001-before-offset.json
python tests/viewperf.py --html .b001-before/dist/index.html --seed 1312 --out .b001-before-perf.json
```

### Dispatcher: after build and acceptance checks

Run after the before measurements; these also are **not executed in round 1**. Do not commit the rebuilt output. Use identical browser, viewport, seed and perf settings on both sides. Recorder sampling must be stopped during viewperf.

```powershell
npm run build
if ($LASTEXITCODE -ne 0) { throw 'After build failed' }
python tests/carflicker.py --seconds 60 --frames --out .b001-after-cars.json
python tests/carflicker.py --seconds 60 --modes shot-offset --out .b001-after-offset.json
python tests/smoke.py
python tests/herotest.py
python tests/bridgetest.py
python tests/viewperf.py --seed 1312 --baseline .b001-before-perf.json --out .b001-after-perf.json
@'
from pathlib import Path
before = Path('.b001-before/dist/index.html').stat().st_size
after = Path('dist/index.html').stat().st_size
print({'beforeBytes': before, 'afterBytes': after, 'growthBytes': after-before})
'@ | python -
```

For a short harness check use `python tests/carflicker.py --seconds 5 --tiers low --views old-town --modes follow --report`. This is not the acceptance run. Return the JSON reports, commands/exit codes, per-view calls/triangles ratios and build sizes for round 2. Inspect `events` and `rapidSwaps` for the offending car IDs/causes. Smoke/viewperf check placement; confirm `footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()` and `parkedCheck().bad` are all empty.

## Numbers

- Resumed round-1 checks: `node --check` on all five changed JS files: **5 passed, 0 failed**; `python -m py_compile tests/carflicker.py`: **1 passed, 0 failed**.
- Handoff baseline preparation was checked in memory only: all four instrumented baseline JS sources passed syntax checks, and assertions confirmed original placement/LOD/hero/shot behavior was retained (**5 passed, 0 failed**). No snapshot or build was created. `git diff --check` passed.
- Earlier in this same task, before shutdown: `python tests/herotest.py --node-only`: **30/30 passed** using existing dependencies. Isolated Node recorder/frustum checks: **15/15 passed**, covering source labels, hidden instances, a teleport outside 400 m, rolling windows, baseline capture, stop/restore and restart. These were not browser/game acceptance tests and were not rerun during the documentation-only resumption.
- Runtime validation: filled by the dispatcher in the round-2 section below.

### Round-2 measurements (dispatcher, 2026-12-16)

Setup: base = origin/main c30d35c (differs from the branch base 014998d only in board/log) with only the recorder plumbing and source tags copied in (placement, LOD, hero and shot behaviour original). Software rendering (SwiftShader), so each 60 s wall-clock recording covers only about 6-12 s of game time (100-250 frames): the "on-screen" counts below are real but small samples, and the hero pool in particular is barely exercised. Same seed 1312, same viewport. Commands:  and  (the normal gated run has the same counts as ; the gate was on for the after run). Cells are visible transitions "N (t=type, m=model, l=LOD flag, h=hero flag changes)".

Totals over the 12 recordings (3 views x Low/High x follow/shot):

| Cause | Before | After |
| --- | --- | --- |
| recycle/retype | 71 transitions, 70 on-screen type changes | 0 |
| LOD | 52 transitions (model/LOD only, no type change) | 2 (high/old-town follow: cars 70 and 50, one swap each) |
| hero pool | 0 | 0 |
| setType elsewhere | 0 | 0 |
| untagged | 0 | 0 |
| on-screen type changes | 70 | 0 |
| rapid swaps (same car twice within 10 s) | 0 | 0 |

Where it was happening before: Solano Key (15-17 type changes per recording, Low and High, follow and shot), causeway (2-3, Low follow/shot, High follow), old town 0. After: 0 type changes and 0 recycle/retype in every view, tier and mode. Source-level recycling still happens off screen (e.g. causeway 24-30  source events per recording, unchanged), only on-screen transitions went away. Solano Key after has no source events at all (see risk below).

Per recording (before -> after):

| view / tier / mode | recycle/retype before -> after | LOD before -> after | hero pool before -> after | setType elsewhere | untagged | type changes | rapid swaps | game s | frames |
|---|---|---|---|---|---|---|---|---|---|
| low/old-town/follow | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 -> 0 | 0 -> 0 | 0 -> 0 | 6.4 -> 6.7 | 130 -> 136 |
| low/old-town/shot | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 -> 0 | 0 -> 0 | 0 -> 0 | 6.5 -> 7.0 | 131 -> 141 |
| low/causeway/follow | 2 (t2/m1/l1/h0) -> 0 (t0/m0/l0/h0) | 1 (t0/m1/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 -> 0 | 2 -> 0 | 0 -> 0 | 9.0 -> 12.1 | 183 -> 245 |
| low/causeway/shot | 3 (t3/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 3 (t0/m3/l1/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 -> 0 | 3 -> 0 | 0 -> 0 | 9.2 -> 12.4 | 186 -> 250 |
| low/solano-key/follow | 17 (t17/m6/l1/h0) -> 0 (t0/m0/l0/h0) | 11 (t0/m11/l2/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 -> 0 | 17 -> 0 | 0 -> 0 | 6.4 -> 7.4 | 129 -> 149 |
| low/solano-key/shot | 16 (t16/m4/l1/h0) -> 0 (t0/m0/l0/h0) | 12 (t0/m12/l4/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 -> 0 | 16 -> 0 | 0 -> 0 | 5.6 -> 7.2 | 113 -> 146 |
| high/old-town/follow | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 1 (t0/m1/l1/h0) -> 2 (t0/m2/l2/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 -> 0 | 0 -> 0 | 0 -> 0 | 7.9 -> 8.8 | 159 -> 178 |
| high/old-town/shot | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 2 (t0/m2/l2/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 -> 0 | 0 -> 0 | 0 -> 0 | 8.7 -> 9.1 | 177 -> 185 |
| high/causeway/follow | 2 (t2/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 2 (t0/m2/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 -> 0 | 2 -> 0 | 0 -> 0 | 9.4 -> 9.7 | 190 -> 196 |
| high/causeway/shot | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 -> 0 | 0 -> 0 | 0 -> 0 | 7.4 -> 6.8 | 150 -> 137 |
| high/solano-key/follow | 16 (t15/m5/l1/h0) -> 0 (t0/m0/l0/h0) | 11 (t0/m11/l2/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 -> 0 | 15 -> 0 | 0 -> 0 | 8.8 -> 7.0 | 178 -> 142 |
| high/solano-key/shot | 15 (t15/m6/l1/h0) -> 0 (t0/m0/l0/h0) | 9 (t0/m9/l2/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 (t0/m0/l0/h0) -> 0 (t0/m0/l0/h0) | 0 -> 0 | 15 -> 0 | 0 -> 0 | 6.7 -> 6.6 | 136 -> 133 |

Detached-focus `shot-offset` was not run (not required by the brief; the shot mode already uses a remote camera).

| Measurement | Before / after |
| --- | --- |
| Old-town calls and triangles, Low and High | viewperf `street`: Low calls +0.00%, tris -0.08%; High calls +0.00%, tris -1.20% |
| Causeway calls and triangles, Low and High | viewperf `bridge`: Low +0.00% / -0.06%; High +0.00% / -0.06% |
| Solano Key calls and triangles, Low and High | viewperf `key-east`: Low +0.00% / +0.10%; High +0.00% / +0.18% |
| Other viewperf views, Low and High | rain: Low 0.00/+0.25, High 0.00/+0.39; quiet: Low 0.00/+0.14, High 0.00/+1.61; crown: Low 0.00/+0.09, High -3.51/-0.22; west-wall: Low 0.00/+0.13, High -2.33/-0.25 (calls %/tris %) |
| viewperf summary | 14 PASS, 0 FAIL (7 views x 2 tiers, budget +10%). Worst calls: +0.00%. Worst tris: +1.61% (high/quiet). Commands: `python tests/viewperf.py --html <origin/main dist> --frames 60 --warmup 40 --seed 19 --out base.json`, then the branch build with `--baseline base.json`. Timing p50/p95/js lines are INFO only and noisy (other builds were running on the machine): e.g. high/key-east p50 +52%, low/street p50 -27%; not a measurement of this change. |
| smoke | 22/22 passed |
| herotest (full) | 118/118 passed |
| heroalloc | exit 0 (ran to completion, no failure lines) |
| savetest | 25/25 passed |
| navtest | passed |
| bridgetest | first run: timed out at line 62 after 16 passes (same as the known main failure); retry: 18/18 passed, exit 0. So it is flaky on this machine, not made worse by the branch. |
| dist/index.html bytes and growth | branch build 2913.1 KB vs origin/main 2908.3 KB (about +4.8 KB, +0.17%), dist restored afterwards (`git checkout -- dist/index.html README.md`) |

Done-when check: 0 on-screen type changes met in all 12 recordings. "At most one LOD/hero swap per car per approach" is met in this sample (0 rapid swaps; the 2 LOD swaps are on different cars) but the sample is only 6-12 game seconds per recording and the hero-pool/close-up swap (the owner's near/far pictures) was never triggered, so it is not proven. The hero/everyday silhouette mismatch is still unfixed (A6  not wired).

Risk to check: Solano Key after has zero recycle/LOD/hero source events in any of 4 recordings (before 42-46 recycle events), which suggests the frustum-only protection leaves the fleet frozen there (population may stop redistributing while a large part of the road network is in view). Check traffic density/fleet distribution after a longer run.

Budget: **at most +10% calls and triangles per view on both tiers**, with fixes intended to cost nothing. No geometry, instances or draw paths were added; hero cap and maximum detailed distances remain unchanged. Delayed promotion should reduce detail work, but source protection and different population/pool membership can change visible counts and geometry mix. Therefore neither zero cost nor the +10% gate is proven until measured. Debug recording has CPU/memory cost while enabled; it is off during performance comparisons. File size growth is reported, not a reason to remove content.

## Not done / risky

- No game reproduction, build, full regression/placement checks, browser counts or performance measurements in this sandbox. The new browser test itself remains unverified in-browser.
- A6 `mid(id)` wiring and visual silhouette parity are intentionally deferred. The current change does not guarantee zero visible close model swaps or one swap per approach. Repeated crossings and full-pool competition can still fail the strict rolling ten-second gate.
- Software rendering can advance much less simulation time than the wall-time sample. Sparse frame data must not be treated as proof of real-hardware stability; repeat on the owner's normal renderer as appropriate in round 2.
- Conservative frustum-only recycling can postpone fleet redistribution or retirement when much of the road network remains visible. Verify population as well as transition counts in detached shots.
- Source attribution records drawn-frame changes, not subframe intermediate models. Occluded geometry inside the frustum is conservatively counted as on-screen.
- T-024 height hooks remain a merge consideration: update `hiddenAt`'s destination height calculation alongside its eventual `place()` road-height hooks. No Palisade code was introduced here.
- Saves, event enablement, damage behavior and `dist/` were not edited. No directory-outside changes are required for this round.

## Questions for the owner / other agents

- No approval question. Dispatcher measurements and A6 availability are the pending inputs for round 2; no assistant was delegated work during this run.

## Review (filled by the reviewer)

- Reviewer: pending · findings: dispatcher measurements are above; review of the code itself is still pending.


## Round 3: A6 integration and deterministic coverage

Agent: codex ? Status: review. No commit, build, browser, network or dependency installation in this round. Round-2 results above remain unchanged: 71 recycle transitions (70 actual type changes) became zero; 52 LOD transitions became two; hero transitions were never exercised. This round does not claim new runtime passes.

### Changes

- `src/vehicles/vehicles.js`: `everydayGeometry` now selects `mid(id)` for all 14 hero types and adds `aFlag` from exactly-white vertices. Sedan joins the existing batch (including its new far proxy), so paint masks, instance colour, charring, dent texture and cockpit hiding use the same path as other cars. Base sedan/glass instances are zero-scaled for these batched cars. No additional batch or hero slots. A6 height is retained; A1 template width/length are normalized to retain the existing footprint contract (the SUV nose is 6 mm shorter). Head/tail glow coordinates use the hero light table at all distances. All 14 far proxies are rebuilt with `proxyGeometry(id, midGeometry)` as required by A6's Afterwards section. Hero allocation/acquisition/release thresholds are unchanged from round 2 (nominal HERO_R 34, acquire below 30, release above 38).
- `tests/carflicker.py`: `--scenario swaps` exercises all 14 types on fresh Low/High pages; `--scenario fleet` measures fixed game-time redistribution and supports `--fleet-baseline` comparisons. Default live recordings remain available. Scenario `--report` prints outcomes without gating scenario assertions; page/harness errors still fail.
- This handoff: round-3 commands, limits and pending measurements. No changes to A6 assets, traffic placement logic, saves or events.

### Deterministic swap scenario

A disposable page isolates one stationary, undriven parked car, with all other cars off. One synchronous evaluation moves the real shot camera by one metre at a time from beyond the LOD band to 5 m and back. It steps the existing vehicle renderer with zero simulation dt, eliminating timing, traffic and pool contention. Each inward/outward leg must have exactly one hero transition and exactly one LOD transition, with no type change. That means two model changes over the entire long leg, one per distinct boundary, not a repeated switch at either boundary. Eighty alternating half-metre offsets around nominal HERO_R and nominal LOD distance test both prior states; no model/LOD/hero changes are allowed during each hover.

The scenario compares actual rendered mid and hero body-plus-wheels bounding-box dimensions within A6's 2% allowance, checks mixed paint/fixed-colour flags and actual instance paint across the swap, and verifies the 0.3 dent value in both instance texture slots. It returns distance/state rows and source notifications, including nonzero hero transitions. Bounding boxes establish proportions, not visual silhouette identity; inspect the owner's near/far view and A6 renders too. Lights now share the same coordinates by construction; visual glow alignment still needs the dispatcher. Existing full herotest remains required.

### Solano Key redistribution scenario

The normal traffic and vehicle systems run at 1/30 s for 240 game seconds with rebuilt neighbour grids and the same seeded random stream. First minute: old town; next 90 s: Key east-facing view; last 90 s: same Key position looking west. Every five game seconds the report records active fleet, nearby fleet within 300 m, moving nearby cars (speed >0.5 m/s) and successful place notifications. This is a deterministic subsystem soak, not a full rendered four-minute play session.

After sampling, controlled probes require an on-screen source at 100 m to reject relocation and an unseen source 500 m behind the camera to find a hidden destination (up to 100 placement attempts). Probes cannot inflate the recorded population. The internal gate requires at least two moving cars in the settled Key windows and a late average at least half the earlier Key average. The baseline gate is stricter: late moving population must remain at least 75% of the prior build. This tolerance handles seeded paths diverging after different placement decisions; inspect the full time series rather than treating a ratio alone as proof. No speculative relaxation of visibility protection was made before these measurements.

### Exact dispatcher commands (round 3 only; not run here)

Run from the project root with existing dependencies/browser. First preserve the currently built round-2 page **only if it is confirmed to correspond to round 2**, otherwise build committed HEAD `d44daad58e00656be055177cdbf20004cdf55d21` in a separate project-local snapshot. Do not label a stale page as a baseline. The current test script can run the fleet scenario against that earlier page; it already exposes the needed APIs. The pre-fix instrumentation-only build from rounds 1-2 may additionally be measured with `--report` to compare original population.

```powershell
# Copy only a confirmed round-2 build, before rebuilding these working changes.
Copy-Item -LiteralPath dist/index.html -Destination .b001-r2.html
python tests/carflicker.py --scenario fleet --html .b001-r2.html --report --out .b001-r3-fleet-before.json
python tests/viewperf.py --html .b001-r2.html --frames 60 --warmup 40 --seed 19 --out .b001-r3-perf-before.json
# Round 3 build: dispatcher only; do not commit dist or generated files.
npm run build
python tests/carflicker.py --scenario swaps --out .b001-r3-swaps.json
python tests/carflicker.py --scenario fleet --fleet-baseline .b001-r3-fleet-before.json --out .b001-r3-fleet-after.json
python tests/carflicker.py --seconds 60 --frames --out .b001-r3-live.json
python tests/smoke.py
python tests/herotest.py
python tests/heroalloc.py
python tests/savetest.py
python tests/navtest.py
python tests/bridgetest.py
python tests/viewperf.py --frames 60 --warmup 40 --seed 19 --baseline .b001-r3-perf-before.json --out .b001-r3-perf-after.json
python -c "from pathlib import Path; a=Path('.b001-r2.html').stat().st_size; b=Path('dist/index.html').stat().st_size; print(dict(before=a,after=b,growth=b-a))"
```

If the confirmed round-2 HTML is unavailable, prepare the source snapshot without modifying this working tree:

```powershell
git -c safe.directory=C:/Users/biand/Documents/gjsvc-B-001 archive --format=tar --output=.b001-r2-source.tar d44daad58e00656be055177cdbf20004cdf55d21
# Use a new, absent directory; do not overwrite any prior snapshot.
New-Item -ItemType Directory -Path .b001-r2-source -ErrorAction Stop
tar -xf .b001-r2-source.tar -C .b001-r2-source
Push-Location .b001-r2-source
npm run build
Pop-Location
Copy-Item -LiteralPath .b001-r2-source/dist/index.html -Destination .b001-r2.html
```

### Round-3 validation and risks

- Initial geometry/paint/batch check: 14/14 passed (max original dimension difference 1.316%, garbage). A stricter legacy footprint check then found the SUV nose 6 mm short; the integration now normalizes both footprint axes. Triangle budgets: bus 860 and garbage 896 within their documented 1,000 exception; others <=700.
- Final local checks: five vehicle/traffic/util/debug JS files passed `node --check`; Python compilation passed; both embedded scenario JS functions passed Node syntax checks. After the footprint correction, all 14 geometry/paint/proxy/batch/legacy-footprint cases passed (0 failures). `git diff --check` passed. Browser scenarios are authored, not claimed passing.
- Round-3 measurements (dispatcher, 2026-12-16). Baselines: round-2 build = committed HEAD d44daad built in a separate worktree (recorder present, no instrumentation needed); viewperf baseline = current origin/main 4275e51 (uninstrumented). Both worktrees removed afterwards. Software rendering (SwiftShader), same seeds as round 2.
  - Deterministic swaps (`--scenario swaps`, Low and High, 14 types each): 14/14 passed on both tiers (one hero and one LOD transition per leg, no type change, 80 hover steps at both boundaries with 0 changes, paint/dent preserved). Max mid-vs-hero bounding-box difference 1.32% (limit 2%).
  - Fleet redistribution (`--scenario fleet`, 240 game seconds): internal gates passed on both tiers (visible source rejected, hidden destination found). Late moving population (Key, last 90 s): Low 27.62 before (round 2) / 27.62 after; High 28.85 before / 26.69 after (92.5%, gate 75%). Recycles in 240 s: Low 54 -> 61, High 60 -> 58. Caveat: in the first Key window (80-150 s) the nearby fleet is thin both before and after (3-10 cars within 300 m, e.g. Low 7 before / 3-5 after, High 6-7 before / 9-10 after) and refills only in the last window; this thinness exists in the round-2 build too.
  - Live recordings, 12 (3 views x Low/High x follow/shot), 48/48 checks: on-screen type changes 0 (round 2: 0, original: 70), recycle/retype 0 (0, 71), LOD 2 (2, 52), hero pool 0 (0, 0), setType elsewhere 0, untagged 0, rapid swaps 0. Game seconds per recording 4-11, so hero swaps are still not exercised there; the deterministic scenario covers them.
  - Regressions on the round-3 build: smoke 22/22 pass, herotest pass, savetest pass, navtest pass, propstest pass, parktest pass. FAIL: `heroalloc` exits 1, deterministically on a retry, with "length coupe" (tests/heroalloc.py:86 requires the everyday geometry length to equal the hero body length within 1 mm; the A6 mid coupe, after Codex's width/length normalisation, differs by more). It stops at the first failure so other types were not reported. bridgetest: the same timeout at line 62 after 16 passes on the first run and the retry (no "car climbs over the span" line seen here, only the page timeout), unchanged from main.
  - viewperf (60 frames, warmup 40, seed 19, branch vs current origin/main): 28 PASS, 0 FAIL. Worst calls +2.86% (high/street); other calls: high/bridge +1.71%, low/bridge +0.97%, high/key-east -2.17%, high/west-wall -3.08%. Worst tris +0.59% (high/quiet); street -0.20% Low / -0.90% High, bridge +0.02% / +0.06%, key-east +0.19% / +0.10%. Timing lines are INFO only and noisy. dist/index.html: branch 3,009,889 bytes vs origin/main 2,983,140 (+26,749, +0.9%).
  - Owner-style proof: parked white hatch (everyday type `hatch`, '#f4f4f4') ahead of a parked SUV, dusk 18:30, high tier, old-town street, camera 41 m away ("far", just outside the close-up distance, hero=false) and 26 m ("near", hero=true), crops of the full frame at 3x device scale. Images in `docs/collab/handoffs/B-001-img/`: `origin-main-far.jpg`, `origin-main-near.jpg`, `b001-far.jpg`, `b001-near.jpg`. On origin/main the far car is a low rounded sedan and the near car a boxy wagon (the owner's bug). On the B-001 build the far car is the same boxy wagon with the same roof line, tail lamps and proportions as near. The scene is staged (stationary cars, shot camera), not the owner's driving camera, and only the `hatch` type was photographed.
- Budget remains <=+10% calls and triangles per view, both tiers; round-2 +1.61% does not establish the A6 integration budget. Mid geometry differs from the prior everyday models; sedan now has a far proxy. Compare uninstrumented viewperf runs with the recorder stopped.
- If population or visual checks fail, return the JSON and per-type/per-phase failures for adjustment. No directory-outside changes are required; missing local dependencies/browser would leave runtime validation outstanding.


## Round 4: normalize every mid model's length

Agent: codex ? Branch: agent/codex/B-001-car-flicker ? Status: review

The round-3 dispatcher results and images above are preserved. This round fixes the reported length failure in production code; it does **not** claim a passing full heroalloc run. No build/browser, installation, network, commit or dist change was performed.

### Cause and fix

`src/vehicles/vehicles.js`, `everydayGeometry`: round 3 guarded the entire normalization block with `template.width`. `heroTemplate` deliberately supplies width only for the nine A1 types; the original sedan/coupe/muscle/taxi/wedge templates have a length but null width. Consequently the coupe bypassed length normalization, although `tests/heroalloc.py:86` compares the batched everyday geometry length to the hero body with a strict 1 mm tolerance.

The block now runs for every supplied template. All 14 types scale Z to `template.length` and align their Z origin to the hero body. X retains the previous policy: normalize when width metadata exists, otherwise keep A6's already-matched width and origin. Y is untouched: the everyday mesh includes tyres at road level, whereas the hero body alone starts above the road. Fitting mid height to that tyre-less body would distort the model and break the whole-car shape match. Paint attributes, triangle/instance counts, near/far thresholds, hero geometry and wheel hubs are unchanged. Far proxies still derive from the normalized everyday model.

### Local verification

Using the existing local Node/Three dependencies, evaluated the actual `everydayGeometry` function from the source, built all 14 models/templates and inserted their geometries into a real `THREE.BatchedMesh`. Repeated heroalloc's batched bounding-box length comparison, checked the optional A1 width, the whole-car 2% shape bound, tyre ground contact, per-vertex white-paint flags, triangle budgets and switching the batch instance to the regenerated proxy: **14 passed, 0 failed**.

| Type | Mid length = hero body length (metres, rounded) |
| --- | ---: |
| sedan | 4.585000038 |
| coupe | 4.494999886 |
| muscle | 5.129999876 |
| taxi | 4.699999809 |
| wedge | 4.669999838 |
| hatch | 4.233999968 |
| pickup | 4.592999935 |
| suv | 4.475000143 |
| van | 4.394000053 |
| delivery | 4.764000177 |
| icecream | 5.513999939 |
| bus | 11.073999882 |
| garbage | 5.163999796 |
| ambulance | 4.834000111 |

Maximum absolute dimension errors over all 14, using Float32 geometry bounds:

| Reference | X width | Y height | Z length |
| --- | ---: | ---: | ---: |
| Hero body alone | 0 m | 0.300000031 m | 0 m |
| Hero body plus four wheels | 0 m | 0.039999962 m | 0 m |
| Body plus wheels, relative | 0% | 1.315788240% | 0% |

The height maximum is garbage; the body-only number includes its missing tyre-to-road span and is not a heroalloc height requirement. The whole-car comparison is the deterministic swap scenario's shape check and remains below 2%.

`node --check src/vehicles/vehicles.js`: **1 passed, 0 failed**. `python -m py_compile tests/carflicker.py`: **1 passed, 0 failed**. `git diff --check`: passed. No test file was modified.

### Additional failure found by reading the entire lead-owned test

After the length loop, `tests/heroalloc.py` has a separate wedge `fixed wheel` assertion. It assumes the everyday geometry is the old full hero body followed by four exact copies of the full rolling-wheel vertex array. A6 intentionally replaces that geometry with simplified merged wheels and a simplified body. Measured sizes: mid wedge **2,076 vertices**, hero body **4,032**, each hero wheel **840**; the assumed old layout requires **7,392** vertices. Its first fixed-wheel index already lies beyond the mid geometry range. Bounding-box scaling cannot make this vertex-layout assertion valid.

That assertion was left untouched as instructed, and the wedge was not reverted to a full-detail model or given artificial padding to satisfy it. Thus the reported `length coupe` defect is fixed, but a full heroalloc pass remains blocked by this separate test/A6 contract conflict. The lead needs to resolve which wheel representation that check is intended to require. The unchanged near wheel templates, hubs, factory count and GPU draw checks still require dispatcher execution; no GPU result is inferred from the Node geometry checks.

### Dispatcher commands and pending results

Use the same local dependencies/browser and the round-3 comparison settings. Save a **confirmed** round-3 HTML before rebuilding if a direct performance/size comparison is wanted. Commands below are for the dispatcher only:

```powershell
Copy-Item -LiteralPath dist/index.html -Destination .b001-r3-confirmed.html
python tests/viewperf.py --html .b001-r3-confirmed.html --frames 60 --warmup 40 --seed 19 --out .b001-r4-perf-before.json
npm run build
python tests/heroalloc.py
python tests/carflicker.py --scenario swaps --out .b001-r4-swaps.json
python tests/herotest.py
python tests/smoke.py
python tests/viewperf.py --frames 60 --warmup 40 --seed 19 --baseline .b001-r4-perf-before.json --out .b001-r4-perf-after.json
python -c "from pathlib import Path; a=Path('.b001-r3-confirmed.html').stat().st_size; b=Path('dist/index.html').stat().st_size; print(dict(before=a,after=b,growth=b-a))"
```

Capture each command's result separately: the expected later heroalloc contract failure must not prevent the swap checks running. Do not use an unconfirmed/stale HTML as the baseline, or commit generated output.

Build, heroalloc GPU checks, deterministic swaps on Low/High, herotest/smoke, per-view calls/triangles and dist growth: see "Dispatcher verification, round 4" below. Geometry and instance counts are unchanged, so this normalization is intended to cost nothing; the <=+10% per-view budget remains and has not been newly measured. Runtime hover/swap behavior is not claimed revalidated here. No changes outside the project are required. The outstanding lead decision is the incompatible legacy fixed-wheel assertion, not the repaired length tolerance.

## Dispatcher verification, round 4 (claude, 2026-12-16)

- `carflicker.py --scenario swaps`: 4 passed, 0 failed (Low and High, all 14 types: one hero and one LOD change per leg, none while hovering). smoke 22/22, savetest 25/25, herotest 118/118.
- `heroalloc.py` still fails: "fixed wheel" (line 105) requires the everyday (`car.ki`) geometry to be the hero body plus the hero wheels vertex for vertex. B-001 replaces it with A6's `mid(id)` on purpose (that is the owner's near/far fix), so no geometry change can pass this check. **Lead's decision:** update heroalloc to check the everyday model's size and shape against the hero (e.g. bbox within A6's 2 %), or keep the old contract and drop the near/far fix.
- Round 4 only rescales the mid models (length/width exact, height ≤ 0.04 m), so round 3's viewperf (28/28, calls ≤ +2.9 %, tris ≤ +0.6 %) stands.
