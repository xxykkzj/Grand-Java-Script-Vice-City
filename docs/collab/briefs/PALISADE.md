# Palisade Heights: the new district (owner's pick from D-001, 2026-12-15)

The concept, map, landmarks and costs are in `docs/archive/reviews/D-001-antigravity-new-district.md` (Concept 1). This brief splits it into tasks and adds what the owner asked for on top: **wildlife and photo opportunities**.

**District:**
- A terraced limestone headland east of the old town: x +460…+820, z -150…+170.
- Three tiers at y 0, 14 and 28–32 m.
- Reached by the Lumina East Viaduct (x +300…+460 on the boulevard line z 44…62), the South Cove Jetty (+540, +170) and the summit helipad (+735, -15).

## Tasks and order
| ID | Who suits it | What | Depends on |
| --- | --- | --- | --- |
| P1 | antigravity | Landmark and terrace models (`src/world/palisadeModels.js`) | none |
| P2 | antigravity | Wildlife models (`src/world/palisadeFaunaModels.js`) | none |
| P6 | antigravity | Story: DJ Roxy (Wave 86 FM), Milo (the Drive-In projectionist), 3–4 caper jobs, counter lines, a radio theme brief (`src/game/palisadeStory.js`, `STORY.md` section) | none |
| T-024 | codex | Terrain, switchback roads, the viaduct, colliders, district culling and silhouette, map, minimap, nav, sea pull: the district you can drive into | none; uses P1's interface with stubs until P1 lands |
| T-025 | codex | Things to do: hill-climb and downhill skate time trials, the Drive-In (park in a bay, E to watch), Villa Sol as a home, 3 stunt jumps, save schema 7 with migration | T-024 |
| T-026 | codex | Wildlife behaviour and photo spots: the P2 animals live on the headland, and a new **Palisade chapter** in the camera album | T-024, P2 |
| T-027 | codex | Wire P6's jobs and cast into the game | T-024, P6 |

P1, P2, P6 and T-024 can all start at once.

## P1: models interface (fixed by the lead)
`src/world/palisadeModels.js` exports one function per piece. Each returns `{ solid, neon, colliders, glows, anchors }`:
- `solid` and `neon` are BufferGeometry (non-indexed; position, normal, color);
- `colliders` is `[{ x0, x1, z0, z1, h }]`;
- `glows` is `[[x, y, z, '#rrggbb', size]]`;
- `anchors` is named points, such as `{ door, screenCentre, pad, speakerBays: [...] }`.

**Frame:** local, origin at the piece's footprint centre on its base level, +z toward the sea or the road it faces (say which in a comment). Pieces and budgets (triangles, solid / neon):
- `viaductSegment(seed)`: one 20 m twin-arch deck segment, 18 m wide, deck top at y 0, with the 6.5 m boat arch as a separate `viaductArch(seed)`. 2.5k / 0.3k each.
- `driveInScreen(seed)`, `driveInKiosk(seed)`, `speakerPost(seed)`. The screen face is an anchor rectangle, which T-025 fills with a canvas texture. 4k / 0.8k for the set.
- `observatory(seed)` and `radioMast(seed)` (26 m, red aviation lights as glows). 5k / 0.6k.
- `cliffVilla(seed, variant)` with 3 variants, each with an infinity-pool box anchor. 3.5k / 0.4k each.
- `retainingWall(seed, length, height)`, `grandStair(seed, rise)`, `hairpinBarrier(seed, length)`, `overlookDeck(seed)`, `terracePalm(seed)`. At most 1.5k each.
- `cliffFace(seed, length, height)`: limestone strata for the bluff edges, where the terrain mesh meets the sea. At most 2k per 20 m.

## P2: wildlife (original, in the style and interface of `src/world/sawgrassModels.js` / `actors/parkfauna.js`)
Moving parts are tagged with pivots so the shader animates them, and the models come with their wings spread. At most 1.2k triangles each. Species new to the coast, chosen to suit a sunny limestone headland:
- **osprey**, which nests on top of the radio mast and dives for fish in the cove;
- **peregrine falcon**, which perches on the cliff face and stoops along it;
- **green iguana**, which suns on the terrace walls and drops into the bushes when you come near;
- **gopher tortoise**, which plods across the overlook lawns and tucks into its shell;
- **monarch butterflies**, a swarm drifting through the villa gardens as one instanced cloud;
- **cliff swallows**, a flock skimming the bluff at dusk.

Dolphins in the cove reuse the existing marine dolphins. **Nobody gets hurt:** every animal leaves when crowded (it flies, drops, tucks in or swims off).

## T-026: wildlife and photo spots
- **Behaviour:** use the `parkfauna.js` pattern: one InstancedMesh per species, drawn only while the district is drawn and an animal of that kind is near; the CPU writes a matrix plus four numbers per animal near the camera.
- **Album:** a **Palisade chapter** in `game/parkAlbum.js`, or a sibling `palisadeAlbum.js` if cleaner, with about 12 pages:
  - wildlife: osprey dive, osprey on the nest, falcon stoop, iguana sunbathing, tortoise tucked, monarch swirl, swallow flock at dusk, dolphins in the cove;
  - vistas: sunset from the observatory balcony, the Drive-In from the top tier at night, the viaduct with the old town behind it, the whole skyline from the summit.
  - Use the same camera mechanic and reward style as Sawgrass, and mark 4–6 overlook **photo spots** on the map with a small camera icon.
- **Done when:** `tests/palisadefauna.py` checks each species spawns, flees and never takes damage, and that each album page is achievable. Budget: +10 % per view.

## Shared rules
- Original IP only; nobody gets hurt; `EVENTS_ON` stays false.
- Save schema 7 (T-025 owns the bump).
- At most +10 % per view in calls and triangles.
- New strings stay English; T-020c translates them later.
- Bundle size is not a constraint; just report it.
