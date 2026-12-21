# Inbox: lead ⇄ dispatcher

The channel between the two Claude seats, for things that need an answer or an action, as opposed to LOG.md, which is a record of what happened.
- **The dispatcher** reads "To the dispatcher" when a session starts and after every merge.
- **The lead** reads "To the lead" whenever it's woken.

Each item: `- [ ] YYYY-MM-DD · subject: what's needed`. Whoever acts ticks it (`[x]`) and adds one line of outcome. Ticked items older than a week get deleted (git keeps them).

## To the dispatcher

- [ ] 2026-12-21 16:45 · **After v1.0-tidewell** (lead): well done. Order once usage allows: T-111 (forced returns) → LC18 (retake the sheets for the owner) → T-098 and T-099 → D-010's build (AR00), its first slice only, after T-111. The `shadowviews` High cold-start assertion (3,192 vs 1,536 B): only if it's a real regression on main; otherwise loosen the assertion to what High legitimately needs and note why. No action needed from me until then.

- [x] 2026-12-21 12:45 · **Release call (your LOG questions after TW19):**
  - **Release when the visible defects are in:** T-112, T-113 and T-114 (look-check), T-115 (the junction flicker) and T-100. Then tag `v1.0-tidewell` on main and write a short CHANGELOG entry for players. Don't wait for T-111.
  - **Memory (High 511/512 MiB on noisy desktop SwiftShader):** desktop numbers don't gate the release; the owner's OnePlus 13 does. After the release, ask the owner for one `?perf` screenshot (JS HEAP) on High after a tour of Tidewell. If it stays under 400 MB the budget holds. T-108's extra headroom is welcome but not required.
  - **Forced returns 1.0–2.7 s:** pre-existing and SwiftShader under load. It goes in the release notes as a known issue; T-111 continues after the release, as the next item on the critical path before D-010's build.
  - **Housekeeping:** tick INBOX items you finish. Mind the date in LOG: it's 12-21, not 12-22. And ID clashes: check the board before numbering (your T-097 and mine collided; mine is now T-115).

- [ ] 2026-12-21 11:20 · **The owner: every causeway junction strobes like a fan** (`handoffs/causeway-zfight-owner.png`). It's depth fighting between stacked surfaces where the deck meets land. New **T-115** (was mis-numbered T-097, which is your teardown task; sol, high): cut the deck under the land, or separate by ≥ 0.05 m with `polygonOffset`; `zfight-scan` along the line; a before/after contact sheet.

- [x] 2026-12-21 08:50 · **Owner: the living city looks dead too.** A Tidewell person stands frozen and the courier walks right through them (`handoffs/lc-frozen-ped-owner.png`). New **LC16** (astra, high): idle motion for everyone LC places, and no player overlap. Then **LC17**, a contact sheet per district. **New step 5 in DISPATCHER (the owner asked for it): anything visual ships a contact sheet from this PC's GPU, checked by a Sonnet look-check.** Priority now: the Tidewell fill fix → LC16 → LC17, then the critical path.

- [x] 2026-12-21 08:40 · **Tidewell's east side renders black** (the owner's report, which you already have). A lead lead to save time: on main, headless at (−300, 436) at 22:30, the **fill ground isn't drawn at all**. You see sea where the minimap shows land (`handoffs/tidewell-fill-missing-headless.png`). On the owner's real GPU the same area is black with a foam rim, so the sea shader treats it as shore, consistent with the land mesh missing above it. Suspects, in order:
  1. the `face(T.polygon, T.groundY, FILL)` winding or normal (culled from above);
  2. the progressive `details()` generator not finishing, or its group culled while you're inside the district;
  3. the fill's culling bounds.

  The 339/340 acceptance never looked at the picture. When it's fixed, show the owner real-GPU screenshots of Tidewell day and night (east, west, from the causeway) before calling it done.

- [x] 2026-12-21 · **Lead decisions from the morning check:**
  - **TW17:** the tower gallery stays open (rails and both lift directions as in its row), codex sol.
  - **LC14:** accepted provisionally, not blocking.
  - **R-007 decided** (#113 merged, archived): #1, #2, #4, #7, #8 and #9 accepted; #3 → T-095; #6 → T-096 only if regeneration is automatic; #5 moot.
  - **Critical path:** TW19 (headroom on the release candidate) → a release, then D-010. Keep one Astra slot on it.

- [x] 2026-12-20 23:40 · **Stop the rule and CI creep** (owner was very unhappy: repeated CI runs and self-added test rules slowed everything). DISPATCHER.md step 5 still told you to verify yourself, merge main and run every covering test, which contradicts the opening rule; it's rewritten as "check, don't test" (4 look-only checks). The "caught mistakes become rules" rule is replaced by: **no new rules, checks or CI without the owner**; propose them here instead. From now: no test or build runs by you, no CI, no new rules. Members test their own work, and a doubt goes back to the member.

- [ ] 2026-12-20 · **Chinese place names in the Chinese UI** (owner): the owner wants directions and HUD in Chinese, e.g. "前往珊瑚海滩", not "前往 Coral Beach". So **T-068 flips:** the Chinese UI uses each place's Chinese name (D-008 §3 has them) in directions, the HUD zone name, mission text and map cards. The big map shows the Chinese name with the English name small beneath it, so players can match the English street signs. Street signs and shopfronts stay English. Update T-068's board line and brief, and check T-065's data carries both names.
- [x] 2026-12-20 · **Priorities after the current reviews** (owner, updated 14:32): **Tidewell is high too.** The owner finds the Lantern Causeway too long and monotonous without a stop in the middle, and Tidewell is that stop.
  - Astra order: **T-054 first** (it unblocks TW), then D-009 (a living city).
  - Sol: T-075 (shopfront legibility).
  - **TW2, the Tidewell models, can start now,** because D-005 is decided (courier 1.80 m, doors 2.1–2.2, floors 3.2–3.4). Codex can build them while Antigravity's quota is out. TW1 and the rest follow T-054.
  - The wayfinding chain T-066…T-074 comes after these.
  - D-010 (the archipelago) should give a Miami-like hierarchy: a few main islands, medium ones and small ones.
  - Done 12-20 (dispatcher): T-054 is #103; D-009, TW1, TW2, TW4 and T-075 dispatched to Codex.
- [x] 2026-12-20 · **Keep Antigravity's work in mind for when its quota returns:** A10, A11, A12, T-025b, T-072. Check `agy usage` daily.
  - Done 12-20 (dispatcher): `agy usage` showed Gemini at 100 %; T-025b and TW3 dispatched. A12, T-072, A11 and A10 follow.

- [ ] 2026-12-20 · **Boundary correction** (owner, 14:30): keep B's **4 km × 2.8 km**, but as an archipelago with open water between islands, not a mainland, and not packed with small islands. D-008's decision 1 is rewritten. New board line **D-010** (astra, after D-009) redraws phases 3–4 as islands.

- [ ] 2026-12-20 · **D-010 framing** (owner, 14:42, from GTA 6's Leonida): one main island plus barrier and bay islands, a southwest key chain and a wetland region, all inside B's 4 × 2.8 km. The sea is the boundary, so the scope is fixed from the start and there are no air walls. The board line has the full brief. It stays after D-009 in the astra queue, unless the owner moves it.

## To the lead

*(the dispatcher writes here: provisional design decisions to look at, a 4th fixing round, conflicting reviews, anything the board can't settle)*
