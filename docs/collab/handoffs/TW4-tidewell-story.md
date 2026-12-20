# TW4 · Tidewell Key story kit

Codex · `agent/codex/TW4-tidewell-story` · Ready for data review

## What changed

- `src/game/tidewellStory.js` adds the standalone P6 exports for three speakers, ten landmarks, three jobs, six baseline barks, eight gated counter lines and six wildlife observations. The 11 steps and 14 scenes carry 66 dialogue lines. The parcel stays under Kit's counter for the Night Market.
- `STORY.md` adds the cast, script, pass cards, counter and quay lines, and the instrumental brief **Two to the Lad**.
- `src/i18n/strings.en.json` indexes all the new English text.
- `src/i18n/zh.js` adds all 108 Simplified Chinese entries in story order, including the cast, objectives, pass cards and background lines. The three speaker labels keep the existing cast's Latin spelling and capitalization style.
- `docs/collab/handoffs/TW4-tidewell-story.md` records this handoff.

The intended side chain is `bay_dash` → `tw_reels` ($900 at `bait`) → `tw_wake` ($500 at `twMarket`) → `tw_coat` ($700 at `twYard`). The photos use the inlet head and court breezeway at any hour. There are no album prerequisites, new save fields, persistent paint changes, audio assets or runtime imports.

## Round 1 checks · story data

- Local offline `npm run build` before and after passed twice. Both fresh builds were 3,293,539 bytes with identical SHA-256 hashes, growth 0 bytes. I restored the original `dist/index.html` (3,299,225 bytes) and `README.md` and verified both original hashes.
- An in-memory Node check passed 9/9 groups. It checked cast, landmark and job collisions against the current story, order and rewards, steps and destinations, route and photo ranges, the checkpoint following dawn, dialogue tuple shapes and lengths, counter gates, English coverage and agreement with the script. All 109 occurrences map to 108 distinct keys. The wake-up greeting plays twice.
- `node tools/i18n-extract.mjs --check` passed. `python tests/i18ntest.py` failed its full Chinese coverage assertion at 2,544/2,652 (95.9%). All 108 missing keys belong to TW4. The desktop and phone sections did not run. I ran its isolated `stale_dialogue()` fixture separately and it passed.
- I used local Chrome with SwiftShader, 960 × 540, and `python tests/viewperf.py --views lagoon --seed 4 --warmup 10 --frames 20` with a saved baseline. Both tiers passed all six placement checks with no page errors in each run. All four geometry comparisons passed the +10% limit. No view imports the story yet.

| Lagoon | Draw calls | Triangles | JS ms | Frame p50 ms | Frame p95 ms |
| --- | --- | --- | --- | --- | --- |
| Low | 79 → 79 | 625,534 → 625,534 | 5.2 → 21.8 | 6.1 → 6.1 | 12.2 → 6.1 |
| High | 113 → 113 | 721,636 → 721,636 | 7.3 → 11.5 | 6.1 → 6.1 | 6.1 → 6.1 |

The timing samples varied between byte-identical builds. Only calls and triangles gate this software-rendered comparison.

## Round 2 · Simplified Chinese

The owner’s T-068 decision in INBOX takes precedence over the older English-only guidance in D-008. I used **潮井岛** for Tidewell Key as listed in D-008 §3. D-006's TW12 checklist uses the mixed form “Tidewell 岛” without specifying another Chinese name. The new route runs from 锯草岛 along 灯湾长堤 over 潟湖开合桥 to 潮井岛船厂. The local directions use 船台湾, 拍卖码头, 水塔广场 and 晨光里. The three jobs are **轮上追音**, **叫早还是叫价** and **旧船换新装**.

The English source, street signs and shopfronts are unchanged. I used 小铜哨号 for Penny Whistle and kept the reference to the dotted i on the English hull lettering.

### Round 2 checks I ran

- `node tools/i18n-extract.mjs --check` passed with 2,652 keys and 142 patterns. No index edits were needed in round 2.
- `python tests/i18ntest.py` passed with local Chrome and SwiftShader. The round 1 coverage failure is resolved at **2,652/2,652 (100%)**. The stale-index fixture, 1280 × 720 desktop and 390 × 844 touch checks all passed.
- I exercised the bundled translation function in memory. All 108 Tidewell keys returned their intended values, the route kept its `(1/3)` suffix and all six speaker-plus-bark strings translated. A comparison with the original catalogue found zero existing values changed.
- The final offline `npm run build` passed. The fresh HTML grew from 3,293,539 to 3,306,186 bytes (+12,647). I restored the original HTML and README after testing.
- I repeated the same Lagoon benchmark with the translated build. Both tiers passed all six placement checks with no page errors. Against the pre-TW4 baseline, calls and triangles changed by **0%** in all four comparisons, within the +10% limit.

| Lagoon | Draw calls | Triangles | JS ms | Frame p50 ms | Frame p95 ms |
| --- | --- | --- | --- | --- | --- |
| Low | 79 → 79 | 625,534 → 625,534 | 5.2 → 5.3 | 6.1 → 6.1 | 12.2 → 6.2 |
| High | 113 → 113 | 721,636 → 721,636 | 7.3 → 7.6 | 6.1 → 6.1 | 6.1 → 6.1 |

## Open questions for integration

- Can TW9 and TW11 use `twWindow` for the burger window? D-006 gives its location but leaves the key open. Nell Dial works the First Light message desk and meets Skye at the window after clocking out.
- Can TW2 put **Penny Whistle** on the bow? This branch lacks the TW1 anchors and finished solids. TW11 should confirm the planned coordinates, the 240-second road leg with a lift delay, and both camera sight lines in play.

## For the dispatcher

- The two requested files beyond the original story claim are `src/i18n/strings.en.json` (round 1) and `src/i18n/zh.js` (round 2). The extractor added 108 keys, removed 0 and refreshed 119 existing source references. TW12 can review the completed translations. In particular, check 海玻璃游艇行 for Seaglass Marine and 晨光里汽车旅馆 for First Light Motor Court against the final venue list. D-008 §3 names the neighbourhoods but leaves those shop names open.
- D-006 assigns `DOT` to Dot Pike, but the diner already uses it. Use `PIKE` for the auctioneer and keep `DOT` at the diner. Merge Rudy's new lines with their own gate so his earlier lines survive.
- TW11 should append the chain to `SIDE_JOBS`, preserve main-story priority and bind each outdoor visit and giver star to the correct counter for keyboard and touch. The existing wait handler lacks `DAWN`. The checkpoint is on the following window visit because `advance()` records the incoming step. Retry after a wait currently defaults to the giver, so check the court restart location, skip-time controls and reload in TW11.
- Live mission play, the actual hull and tank framing, and the dawn alarm remain unverified until integration. No board, log or runtime changes.
