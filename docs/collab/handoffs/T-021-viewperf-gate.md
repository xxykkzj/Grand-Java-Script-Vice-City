# T-021 viewperf baseline gate: handoff
Agent: codex · Branch: agent/codex/T-021-viewperf-gate · Status: review

## What changed
- `tests/viewperf.py`: `compare()` gates calls and triangles at an inclusive +10% per view on both Low and High. JS ms and p50/p95 always print INFO. Zero after-counts pass when the baseline is positive. The module description now states this policy. JSON reports, baseline compatibility checks, exported names/signatures and the CLI exit-code mapping are unchanged.
- `docs/collab/handoffs/T-021-viewperf-gate.md`: this handoff and reproducible synthetic checks.
- `tests/README.md` has no viewperf entry in this checkout, so it is unchanged.
- COLLAB section 5 assigns hardware frame-time review to the owner before release; it does not specify an automated hardware timing gate. Hardware therefore uses the same geometry gate and advisory timings.

## How to check
Run the following from the project root in PowerShell. It imports the actual `compare()` and runs each case in a separate Python process using the same `SystemExit(int(compare(...)))` expression as the CLI. It does not launch a browser, install dependencies or access the network. `-B` prevents bytecode files.

```powershell
@'
import copy
import json
import subprocess
import sys

child = '''import json, sys
sys.path.insert(0, "tests")
from viewperf import compare
before, after = json.load(sys.stdin)
raise SystemExit(int(compare(before, after)))
'''

def check(name, gpu, changes, expected_code, expected_lines):
    stats = dict(calls=10000, tris=10000, js=5, p50=20, p95=40)
    before = dict(browser='synthetic', frames=300, warmup=240,
                  views={'street': []},
                  device={tier: {'gpu': gpu} for tier in ('low', 'high')},
                  results={f'{tier}/street': stats.copy() for tier in ('low', 'high')})
    after = copy.deepcopy(before)
    for key, metric, value in changes:
        after['results'][key][metric] = value
    result = subprocess.run([sys.executable, '-B', '-c', child],
                            input=json.dumps([before, after]), text=True, capture_output=True)
    assert result.returncode == expected_code, (name, result.returncode, result.stderr)
    lines = result.stdout.splitlines()
    assert len(lines) == 10, (name, lines)
    for line in expected_lines:
        assert line in lines, (name, line, lines)
    assert any(line.startswith('FAIL ') for line in lines) == bool(expected_code), (name, lines)
    print(f'PASS {name}: exit {result.returncode}; ' + '; '.join(expected_lines))

check('Low +0.5% tris', 'SwiftShader', [('low/street', 'tris', 10050)], 0,
      ['PASS low/street tris +0.50%'])
check('High +11% calls', 'SwiftShader', [('high/street', 'calls', 11100)], 1,
      ['FAIL high/street calls +11.00%'])
check('SwiftShader 30x JS', 'SwiftShader', [('low/street', 'js', 150)], 0,
      ['INFO low/street js +2900.00%'])
timings = [(f'{tier}/street', metric, value * 30)
           for tier in ('low', 'high') for metric, value in [('js', 5), ('p50', 20), ('p95', 40)]]
timing_lines = [f'INFO {tier}/street {metric} +2900.00%'
                for tier in ('low', 'high') for metric in ('js', 'p50', 'p95')]
check('llvmpipe 30x timings', 'llvmpipe', timings, 0, timing_lines)
check('hardware 30x timings', 'synthetic hardware', timings, 0, timing_lines)
check('hardware Low +11% calls', 'synthetic hardware', [('low/street', 'calls', 11100)], 1,
      ['FAIL low/street calls +11.00%'])
boundary = [(f'{tier}/street', metric, 11000)
            for tier in ('low', 'high') for metric in ('calls', 'tris')]
check('both tiers exactly +10%', 'SwiftShader', boundary, 0,
      [f'PASS {key} {metric} +10.00%' for key, metric, _ in boundary])
check('Low just over +10%', 'SwiftShader', [('low/street', 'tris', 11001)], 1,
      ['FAIL low/street tris +10.01%'])
check('High +11% tris', 'SwiftShader', [('high/street', 'tris', 11100)], 1,
      ['FAIL high/street tris +11.00%'])
check('zero after-count', 'SwiftShader', [('low/street', 'tris', 0)], 0,
      ['PASS low/street tris -100.00%'])
print('10 checks passed; 0 failed')
'@ | python -B -
```

## Numbers
- Synthetic inputs: calls/tris 10,000; JS 5 ms; p50 20 ms; p95 40 ms, for Low/High street. The checks above cover +0.5%, +10%, +10.01%, +11%, 30x timings and a zero after-count. Exit 1 in an expected gate-failure case is a successful self-test assertion.
- Synthetic self-test result (Python 3.15.2): **10 passed, 0 failed**. All child-process exit codes matched expectations (0 for pass/advisory-only, 1 for gated failure). Representative output:

  ```text
  PASS Low +0.5% tris: exit 0; PASS low/street tris +0.50%
  PASS High +11% calls: exit 1; FAIL high/street calls +11.00%
  PASS SwiftShader 30x JS: exit 0; INFO low/street js +2900.00%
  10 checks passed; 0 failed
  ```

- `git diff --check`: passed. Working-tree scope check: only the Python file and this handoff changed.
- Runtime performance impact expected: 0 calls / 0 triangles on both tiers because this changes only the Python report comparison, with no game code or sampling changes. This is a code-scope assessment, not a measured before/after result.
- Real before/after views, Low and High: **to be filled by the dispatcher**.

## Not done / risky
- `npm run build` not run: esbuild is blocked in this sandbox, and this task changes Python only. No dependency installation or network validation was attempted.
- Real browser benchmark, game regression and placement checks not run: **to be filled by the dispatcher** against built game reports. Hardware frame-time review remains with the owner before release.
- Comparison still expects compatible, valid reports with positive baseline metrics; zero baseline division behavior is unchanged.
- No commits, pushes, merge requests or publishing. No changes to `dist/`, the board, game code, events or saves.

## Questions for the owner / other agents
- None. The remaining real-run checks are listed above; no delegation was initiated.

## Dispatcher verification (2026-12-15, Windows, Chrome + SwiftShader)
- Real data: the new `compare()` run on this morning's saved full runs. main → T-019b and main → T-022, which the old gate marked FAIL (Low tris +0.1–0.6 %, JS spikes), now give **28 PASS / 0 FAIL / 42 INFO** each, returning False.
- End to end: `viewperf.py --views street --frames 10 --warmup 5 --seed 21` twice (second with `--baseline`): calls/tris PASS on both tiers, timings INFO, exit 0.
- `tests/postviews.py` still imports `INIT`, `SAMPLE`, `STREET`, `summarize` from it.
- Note for review: the bound changed from `0 < ratio` to `0 <= ratio`, so a view whose calls or triangles drop to zero now passes instead of failing. Probably fine (a drop is never over budget), but it would no longer flag a view that stopped drawing.

## Review (filled by the reviewer)
- Pending review.
