# T-065 Phase 1 address data

Codex · `agent/codex/T-065-address-data` · D-008 provisional

## What changed

- `src/world/addresses.js` supplies T-054 with City Crescent and Reed Passage, their five phase 1 districts and 43 neighbourhoods. Each record has a stable ID, English name, lookup aliases, a parent ID, inclusive bounds and a `map.anchor` pair in metres. Neighbourhoods inherit the `district` builder key, region and phase. The standalone module has no game imports and no runtime consumers.
- `tests/addressdata.mjs` locks the atlas ID assignments and checks counts, parent links, world bounds, anchors and alias lookup. `getAddress(id)` returns the record with its English name. `findAddressIds(nameOrAlias)` returns every exact match after case, whitespace and Unicode normalization.
- `docs/collab/handoffs/T-065-address-data.md` records the API, verification and remaining atlas decisions.

## Verification

- `node --test tests/addressdata.mjs` passed 8 of 8 checks. An independent Node comparison matched all 48 district and neighbourhood payload rows to the §3 JSON. All 43 neighbourhood anchors matched the current zone label or the legacy label expected for the planned refinement.
- `npm run build` passed before and after the change. Each fresh build produced 3,278,687 bytes with the same SHA-256, for 0 bytes of task-attributable HTML growth.
- `python -B tests/smoke.py` with the specified Chrome passed 23 of 23 checks, including all five placement checks and zero page errors.
- `python -B tests/viewperf.py --frames 8 --warmup 4 --width 480 --height 270 --views street --seed 65` with the specified Chrome passed both tiers before and after the change. Six placement probes per tier returned empty arrays on both runs. The street view was the sampled view. The identical build confirms the module adds no runtime geometry.

| Street view | Draw calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Low | 75 → 75 | 616,754 → 616,754 |
| High | 106 → 106 | 708,386 → 708,386 |

## §3 questions and assumptions

- The payload omits regions, region rectangles and label anchor coordinates. Phase 1 uses the two regions with active districts. Each region box encloses those districts' boxes, including their existing crossing extents as represented in §3. The water fallback and future regions are left to the resolver. The 4 km × 2.8 km world bounds are the owner's planning frame.
- Existing map labels served as anchors where they fit. Some of the old bridge labels are visually offset from their boxes, so the fixtures use coordinates on the span. The walk start and atlas probe points supplied several others. T-069 can adjust label placement and T-070 can choose reachable pin locations. Label anchors alone give no entrance or routing guarantee.
- §3 calls Lantern Key the shared parent label for L1 and L2, while the payload puts both directly under district `lantern`. Both IDs carry Lantern Key and 灯湾岛 as aliases. The rule for displaying the shared islet label remains open. Lantern Causeway and 灯湾长堤 each match both district L and neighbourhood L7. Consumers need to decide how to present both levels.
- Inclusive boxes share edges and can overlap on water, along shorelines and on decks. T-066 owns membership and precedence. The K9 and K10 boxes both include x = −890, where §3 assigns the old `GALLERIA` return to K10. The live key resolver already assigns docks and marina beyond z 100 and tests Hotel Row before Galleria. Those existing cases need to retain their precedence.

## For the dispatcher

- The build transiently refreshed `dist/index.html` and the music credits in `README.md`. Both were restored to their starting bytes. The two claimed files and this handoff are the deliverables.
- T-054 still needs to supply the registry for T-066 to bind the fixtures and implement surface masks. Live map placement, routing, alias result presentation and the bilingual walk are covered by their follow-up tasks. Dependencies were already available for the local checks.
