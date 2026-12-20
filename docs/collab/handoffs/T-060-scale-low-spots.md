# T-060 Scale low spots

Branch `agent/codex/T-060-scale-low-spots`

## What changed

- `src/world/details.js` raises the 36 Old Town roof-hut leaves to 2.20 m, adds 2.40 m surrounds and moves the existing fixtures above them.
- `src/world/backRowModels.js` sets all 48 Palm Court guest leaves to 2.20 m and surrounds to 2.40 m from their finished courtyard or gallery. The 3.35 m pitch is retained. The garden shed gets the same door dimensions and a 3.00 m eave above the lawn. Its pitched roof keeps its original shape and moves up by 0.64 m with the walls and collider.
- `src/world/keyCity.js` makes the same leaf, surround and lamp changes on 19 Solano roof huts. The three deco canopy slabs now have 3.075 m clearance with their original width, projection and color. Both hotel portals sit on the visible face of the fin. The Starboard fin has a recess for the existing shop entry, with its neon tube below the canopy. The bungalow driveway meets Stadium Way.
- `src/world/key.js` moves the Halcyon bungalow from (−980, 22) to (−950, −22) on the east Mango Grove lawn. The house faces Stadium Way and carries its collider, gate, tree and porch glow to the new frontage.
- `tests/scaletest.py` measures the loaded mesh faces, uses the rendered courtyard and gallery levels for the motel thresholds, and checks the relocated house solids and dressing.
- `docs/collab/handoffs/T-060-scale-low-spots.md` records the change and verification.

## Verification

The local `main` snapshot used for both performance comparisons and the starting revision were `9655894`. Built both with `npm run build`. The generated HTML grew from 3,279,005 to 3,279,665 bytes (+660 bytes).

All runs used the specified Chrome executable with SwiftShader and existing local dependencies.

| Check | Passed | Failed |
| --- | ---: | ---: |
| `npm run build` on the baseline and the final source | 2 | 0 |
| `python tests/scaletest.py` | 21 | 0 |
| `python tests/smoke.py` | 23 | 0 |
| `python tests/backrowtest.py` | 28 | 0 |
| `python tests/waterfronttest.py` | 75 | 0 |
| `python tests/viewperf.py`, 12 stock views on both tiers | 48 | 0 |
| `viewperf.py` sampler, 8 additional views on both tiers | 32 | 0 |

All five placement probes returned empty lists. The 16 house solids had zero overlapping pairs.

### Performance against main

Median calls and triangles below are baseline to feature. The stock run used 960 x 540, 10 warmup frames and 20 samples per view. The additional views used the same sampler at 768 x 432, 6 warmup frames and 12 samples. Both used seed 60.

#### Stock views

| View | Low calls | Low triangles | High calls | High triangles |
| --- | ---: | ---: | ---: | ---: |
| lagoon | 76 → 75 | 729,896 → 730,184 | 88 → 88 | 784,469 → 784,757 |
| driftwood | 60 → 61 | 628,914 → 629,934 | 68 → 68 | 676,707 → 677,727 |
| cove | 61 → 62 | 516,172 → 516,556 | 75 → 76 | 576,281 → 576,665 |
| marsh | 76 → 75 | 663,890 → 664,178 | 81 → 80 | 750,062 → 750,350 |
| hill | 65 → 65 | 554,120 → 554,120 | 85 → 85 | 671,894 → 671,538 |
| street | 76 → 76 | 621,530 → 624,942 | 109 → 109 | 716,874 → 726,324 |
| bridge | 106 → 106 | 633,836 → 634,124 | 120 → 120 | 712,169 → 712,457 |
| rain | 82 → 83 | 624,562 → 628,074 | 87 → 87 | 639,484 → 641,892 |
| quiet | 78 → 79 | 621,814 → 625,686 | 85 → 85 | 636,496 → 640,752 |
| key-east | 107 → 108 | 866,541 → 868,441 | 139 → 140 | 984,556 → 986,400 |
| crown | 97 → 97 | 846,736 → 848,792 | 111 → 111 | 923,041 → 924,265 |
| west-wall | 107 → 107 | 839,350 → 840,262 | 130 → 127 | 908,980 → 909,122 |

- Low geometry peaks were +1.67% calls and +0.62% triangles. Advisory changes were -21.56% to +17.40% for p50, -19.45% to +43.72% for p95 and -10.23% to +16.67% for JS time.
- High geometry peaks were +1.33% calls and +1.32% triangles. Advisory changes were -34.71% to -4.69% for p50, -63.92% to -14.02% for p95 and -10.85% to +6.45% for JS time.

#### Additional views

| View | Low calls | Low triangles | High calls | High triangles |
| --- | ---: | ---: | ---: | ---: |
| old-roofs | 75 → 75 | 620,140 → 621,244 | 102 → 102 | 826,515 → 828,879 |
| palm-court | 68 → 68 | 772,206 → 773,274 | 95 → 99 | 901,249 → 905,641 |
| garden-shed | 65 → 65 | 809,106 → 810,462 | 90 → 92 | 883,596 → 885,644 |
| solano-roofs | 96 → 96 | 774,461 → 774,797 | 129 → 126 | 887,617 → 886,739 |
| hotel-row | 86 → 86 | 752,671 → 753,091 | 120 → 120 | 871,431 → 872,681 |
| azure-palms | 117 → 117 | 1,031,541 → 1,031,917 | 142 → 142 | 1,138,843 → 1,139,963 |
| starboard | 124 → 124 | 756,242 → 757,058 | 148 → 148 | 849,417 → 849,621 |
| mango-grove | 90 → 90 | 677,955 → 678,375 | 112 → 112 | 768,363 → 768,795 |

- Low geometry peaks were +0.00% calls and +0.18% triangles. Advisory changes were -19.33% to +25.79% for p50, -48.87% to +56.69% for p95 and -9.37% to +19.57% for JS time.
- High geometry peaks were +4.21% calls and +0.49% triangles. Advisory changes were -23.43% to +14.06% for p50, -49.57% to +51.50% for p95 and -16.53% to +9.35% for JS time.

The additional cameras ran at noon in clear weather. Each tuple lists the player position followed by camera position and aim.

```python
views = {
    'old-roofs': ([16, 17.4, 24], [16, 21, 24, 13, 18.6, 16.8]),
    'palm-court': ([270.67, 0, -85], [270.67, 3, -85, 277, 2, -98]),
    'garden-shed': ([-168.5, 0, -103], [-168.5, 2.6, -103, -168.5, 1.6, -111.2]),
    'solano-roofs': ([-539, 24.4, 83], [-539, 28, 83, -541.8, 25.6, 78.2]),
    'hotel-row': ([-516, 0, 65], [-516, 2.5, 65, -519, 2.2, 75]),
    'azure-palms': ([-526, 0, 112], [-526, 2.5, 112, -520, 2.2, 116]),
    'starboard': ([-854, 0, 128], [-854, 2.5, 128, -842, 2.2, 128]),
    'mango-grove': ([-953, 0, -37], [-953, 2.5, -37, -950, 2.2, -22]),
}
```

## For the dispatcher

- The four source files above match the board's per-finding claim. The regression file and this handoff are explicitly requested deliverables. The generated HTML and README are returned to their starting contents after testing.
- No open questions or brief omissions.
