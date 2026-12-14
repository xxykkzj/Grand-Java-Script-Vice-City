# R-002 Polish walk: what looks unfinished, from a player's eyes

Best done by an agent with a **real GPU browser** (Antigravity on the owner's computer), because SwiftShader hides lighting and bloom. If you only have headless Chrome, say so in the summary.

## Do
- Play the built game (`dist/index.html`, add `?perf` for the overlay) at noon, sunset and night, on Low and High. Walk, drive and boat through:
  - the old town and its beach,
  - the causeway and its span,
  - Solano Key,
  - Sawgrass Key,
  - Starlight Pier,
  - the Spire terrace.
- Note what breaks the illusion:
  - bare or repetitive surfaces, empty edges, seams, floating or sunk props, z-fighting;
  - flat lighting, dead spots at night;
  - places with nothing to do;
  - awkward transitions (pop-in, district swaps, fog walls);
  - things that look out of the 80s neon style.
- For each finding give: where (the x, z from `__neon.player.pos`, or the place name), what, why it matters, a fix idea, and a size (S/M/L).
- At most 8 screenshots, only for the top findings, in `docs/reviews/R-002-img/`.

## Output
`docs/reviews/R-002-<agent>-polish.md`. Start with a summary of at most 15 lines (the top 10 findings, ranked), then the findings by area. End with an empty "Lead's decisions" section. Open a PR. Don't change any code.
