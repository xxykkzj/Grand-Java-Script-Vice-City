# D-001 A new district: three concepts for the owner to choose from

The world is the old town, the causeway, Solano Key (Manhattan-like), Sawgrass Key (a national park with a marsh) and the sea between them. The owner wants a new area. Write the concepts only; nobody builds until the owner picks one.

## Each concept (three, clearly different)
- **Fantasy:** one paragraph on the place, and why it fits an original 80s neon coast. Original IP only: no real places, brands or replicas.
- **Map:** where it sits (use `src/world/layout.js` coordinates and the full map, M in game), how you reach it (bridge, ferry, boat-only, air), its size.
- **Landmarks:** 3 to 5, each a sentence a model brief could start from.
- **Things to do:** 3 to 5 activities or jobs that use the existing systems (driving, boats, the shop/save/homes, the album, stunts) plus at most one new system.
- **Night:** what it looks like after dark.
- **Cost:** a rough triangle and draw-call budget, inside the rule of at most +10 % per view, using district culling (`src/world/districts.js`) and a silhouette.
- **Split:** which parts are models and content (Gemini), systems and wiring (Codex), story (Gemini), and the order.

## Output
`docs/reviews/D-001-<agent>-new-district.md`. Start with a summary of at most 15 lines; put the concepts side by side in a table first. End with an empty "Lead's decisions" section. Open a PR. Don't change any code.
