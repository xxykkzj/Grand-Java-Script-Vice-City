# A3 Asset pack: 80s street props (gaps only): handoff
Agent: antigravity · Branch: agent/antigravity/A3-street-props · Status: review

## What changed
- `src/world/streetPropModels.js` (new): standalone procedural low-poly asset pack exporting 12 original 1980s coastal street props (plus 6 matching `...Glow(seed)` night-emissive companions), `PROPS` metadata array, and `PROP_BY_ID` lookup map. Uses only house helpers (`box`, `cyl`, `merge`, `rng`, `PI`, `shaped`) with flat vertex colours (no textures, no pure `#ffffff` on fixed-colour parts), grounded on `y = 0`, footprint-centred at `(0, 0)`, front facing `+Z`, deterministic per `seed`.
- `docs/collab/handoffs/A3-img/` (new): 4 model-lab screenshots showing all 12 props across multiple seeds, plus a night-glow pass:
  - `01-kerb-props.png` — `parkingMeter` (single & twin), `coastalMailbox` (twin & single), `hydrantVariant` (with & without guard bollards), `crosswalkPost` (walk & dual-head + street blades)
  - `02-neon-shopfront.png` — `outdoorArcade`, `vhsDropBox`, `pedestalPayphone` (twin & single), `iceMerchandiser`
  - `03-cart-skate-cabinet.png` — `streetFoodCart`, `skateboardRail` (flatbar, kinked down-rail, concrete grind curb), `utilityCabinet` (plain & gig-flyer variant)
  - `04-utility-pole-and-night-glow.png` — full `utilityPole` + dusk/night emissive `...Glow()` showcase of all 6 glowing props
- `docs/collab/handoffs/A3-street-props.md` (new): this handoff.
- No existing files were modified (`dist/index.html` and `README.md` were restored unchanged after build verification). Wiring into world builders is left for a separate task.

### Existing props checked & skipped (gap audit)
Before modelling, `src/world/props.js`, `src/world/details.js`, `src/world/streetscape.js`, `src/world/loose.js`, and `src/world/keyscape.js` were audited to avoid duplicating existing assets:

| Existing prop / module | Where drawn | Action |
| --- | --- | --- |
| Collider / seat grid (`createProps`) | `src/world/props.js` | No geometry; checked collider conventions (`circle` / `box`) for `PROPS` metadata |
| Enclosed glass phone booth | `details.js` L247–253, `keyscape.js` L361–368 | **Skipped** enclosed booth; added distinct open post-mounted acoustic-hood `pedestalPayphone` instead |
| Newspaper dispenser box | `loose.js` L72–75 (`details.js` L300, `streetscape.js` L424, `keyscape.js` L378) | **Skipped** |
| Drinks & snacks vending machines (`Coolwave`, `Snaxx 24`) | `loose.js` L91–102 (`details.js` L265–276) | **Skipped**; added distinct horizontal outdoor `iceMerchandiser` freezer chest instead |
| Bus shelter (flat canopy + glass back + bench + stop pole) | `streetscape.js` L382–398, `keyscape.js` L346–359 | **Skipped** |
| Sandwich-board A-frame sign | `loose.js` L103–106 (`details.js` L308–311) | **Skipped** |
| Park bench, cylindrical bin, traffic cone, café table+parasol, café chair, potted plant, raised planter bed, 4-hoop bike rack, crate, beach ball, soda can | `loose.js`, `details.js`, `streetscape.js` | **Skipped** |
| Alley dumpster & bin bags, fire escape, laundry lines, alley string lights, billboards, blade signs, rooftop AC/tanks/aerials/dishes | `details.js`, `streetscape.js` | **Skipped** |
| Ornate 2-globe lamp, street clock, newsstand kiosk, metro stairwell, bike-share dock, steam cover, taxi stand, sidewalk shed, loading bay | `keyscape.js` | **Skipped** |
| Basic 3-part pink/yellow fire hydrant | `loose.js` L81 (`details.js` L234, `keyscape.js` L210) | Added richer coastal cast-iron `hydrantVariant` (bolted flange, steamer + side nozzles, optional striped guard bollards) as explicitly requested by the brief |
| Downtown bare 4-part mailbox & 10-part umbrella cart (Solano Key only) | `keyscape.js` L252–271 (absent in `details.js`/`streetscape.js`) | Added full Old-Town-grade `coastalMailbox` (single/twin arched drop boxes) and `streetFoodCart` (+Glow neon awning, sneeze guard, condiments, wheels) |

## How to check
1. **Self-check (imports module, builds every prop across seeds 0–15, verifies non-indexed `position`/`normal`/`color`, determinism, `y = 0` grounding, variant diversity, zero `#ffffff`, and ≤ 800 triangles total):**
   ```bash
   node --input-type=module -e "import * as M from './src/world/streetPropModels.js'; let bad=0; for (const p of M.PROPS) { let minT=1e9,maxT=0,minG=1e9,maxG=0,maxTot=0,minY=1e9,w=0; const hs=new Set(); for (let s=0;s<16;s++) { const g1=M[p.id](s),g2=M[p.id](s); if(g1.index) bad++; const t=g1.attributes.position.count/3; for (const a of ['position','normal','color']) { const u=g1.attributes[a].array,v=g2.attributes[a].array; if(u.length!==v.length||u.some((x,i)=>!Number.isFinite(x)||x!==v[i])) bad++; } const col=g1.attributes.color.array; for(let i=0;i<col.length;i+=3) if(col[i]>0.999&&col[i+1]>0.999&&col[i+2]>0.999) w++; g1.computeBoundingBox(); minY=Math.min(minY,g1.boundingBox.min.y); let gt=0; if(p.glow){const gg1=M[p.glow](s),gg2=M[p.glow](s); gt=gg1.attributes.position.count/3; if(gg1.attributes.position.array.length!==gg2.attributes.position.array.length) bad++; gg1.dispose(); gg2.dispose();} minT=Math.min(minT,t); maxT=Math.max(maxT,t); minG=Math.min(minG,gt); maxG=Math.max(maxG,gt); maxTot=Math.max(maxTot,t+gt); const pos=g1.attributes.position.array; let h=pos.length; for(let i=0;i<pos.length;i+=7) h=(h*31+Math.round(pos[i]*1000)+Math.round(col[i]*100))|0; hs.add(h); g1.dispose(); g2.dispose(); } const ok=maxTot<=800&&minY>=-0.005&&minY<=0.02&&hs.size>=2&&w===0; if(!ok) bad++; console.log(p.id.padEnd(18),'solid:',(minT===maxT?''+minT:minT+'-'+maxT).padEnd(7),'glow:',(minG===maxG?''+minG:minG+'-'+maxG).padEnd(5),'maxTot:',(''+maxTot).padEnd(3),'minY:',minY.toFixed(4),'vars:',hs.size,ok?'OK':'FAIL'); } if(bad) process.exit(1); console.log('PASS',M.PROPS.length,'props');"
   ```
2. **Screenshots:** inspect `docs/collab/handoffs/A3-img/01-kerb-props.png` through `04-utility-pole-and-night-glow.png`.
3. **Build & regression:** `npm run build` followed by `python tests\smoke.py` (then restore `dist/index.html` and `README.md`).

## Numbers
### Per-prop triangle counts, dimensions & purpose (measured over seeds 0–15; budget ≤ 800 total tris)

| Export (+ Glow) | Solid tris | Glow tris | Max total | Max size W × H × D (m) | What it is for |
| --- | ---: | ---: | ---: | --- | --- |
| `parkingMeter` | 300–532 | — | 532 | 0.50 × 1.44 × 0.23 | Single or twin-head 80s coin parking meter for parallel-parking kerbs |
| `outdoorArcade` + `outdoorArcadeGlow` | 420–564 | 84 | 648 | 0.79 × 1.88 × 0.87 | Upright 80s storefront arcade cabinet (1P/2P) for shaded shopfronts, diners, and boardwalks |
| `streetFoodCart` + `streetFoodCartGlow` | 628 | 72 | 700 | 1.93 × 2.48 × 1.18 | Coastal neon street-food pushcart (hot dogs / tacos / shave ice) for promenade, plazas, and parks |
| `utilityPole` | 544–764 | — | 764 | 4.42 × 8.55 × 0.54 | Timber utility/phone pole with crossarms, insulators, optional transformer, and sagging wires along ±X |
| `skateboardRail` | 140–276 | — | 276 | 2.65 × 0.52 × 0.53 | Street skate flatbar, kinked down-rail, or waxed concrete grind curb with coping for plazas & lots |
| `coastalMailbox` | 256–512 | — | 512 | 1.11 × 1.29 × 0.56 | Arched-hood freestanding street postal drop box (single coastal/express or paired twin box) |
| `hydrantVariant` | 396–652 | — | 652 | 1.05 × 0.93 × 0.50 | Detailed cast-iron coastal twin-nozzle hydrant with bolted flange & optional striped guard bollards |
| `pedestalPayphone` + `pedestalPayphoneGlow` | 188–388 | 36–72 | 460 | 1.18 × 2.18 × 0.61 | Open cantilevered acoustic-hood pedestal payphone (single or twin) for bodegas, motels, and fuel stops |
| `vhsDropBox` + `vhsDropBoxGlow` | 256 | 36 | 292 | 0.98 × 1.56 × 0.83 | Curbside 80s VHS tape return bin with twin-reel cassette relief & neon roof fin for video shops |
| `utilityCabinet` + `utilityCabinetGlow` | 268–304 | 36 | 340 | 1.30 × 1.68 × 0.74 | Signal/telecom NEMA cabinet on concrete pad with louver vents, kWh meter, status LED, and flyer variant |
| `iceMerchandiser` + `iceMerchandiserGlow` | 180–216 | 36 | 252 | 1.71 × 1.61 × 0.90 | Frosty sloped-lid outdoor bagged-ice chest with backlit glacier header for marts, motels, and marinas |
| `crosswalkPost` + `crosswalkPostGlow` | 308–476 | 24–60 | 536 | 0.78 × 3.01 × 0.78 | Kerbside pedestrian push-button & hooded walk/stop signal post (single or 90° dual) with optional street blades |

### Build, smoke & performance impact
- **Runtime perf delta:** `0` draw calls, `0` triangles on Low and High (standalone asset module; not wired into the live city yet — well within the ≤ +10 % budget).
- **`npm run build`:** PASS (`dist/index.html` 2621.2 KB; `dist/index.html` and `README.md` restored afterwards).
- **`tests/smoke.py`:** PASS (`22/22 passed`, `0` page errors; `footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()`, `parkedCheck().bad` all `[]`).
- **Self-check:** PASS (`12/12` props across 16 seeds each; max total 764 tris ≤ 800; `minY = 0.0000`; `0` pure `#ffffff` vertices; deterministic).

## Not done / risky
- **Not wired into the world:** per the A3 brief, placement, colliders, night glow sprites, and `L.loose` integration are a separate follow-up task.
- **`utilityPole` wire spans:** overhead wires extend ±2.2 m along local X (`4.42 m` total width) as modular catenary stubs; if the wiring task spaces poles further apart (e.g. 16–24 m), it can either bridge the gap with straight span segments between the crossarm insulator coordinates (`y = 8.11` / `7.24`, `z = 0.14`) or use the pole geometry as-is for alley/short-span runs.
- **`crosswalkPost` corner dual-head:** the secondary signal faces `+X` (`rotY = PI / 2`) for left-corner mounting; mirror/rotate by `PI / 2` when wiring onto opposite intersection corners.

## Questions for the owner / other agents
- @claude / @codex: When wiring A3 into `details.js` / `streetscape.js` / `keyscape.js`, every glowing prop exposes a matching `...Glow(seed)` companion so solid parts merge into `S` and emissive parts merge into `N` with zero extra draw calls. Should `hydrantVariant` also get a `loose.js` shear-off entry or remain static with its guard bollards?

## Review (filled by the reviewer)
-
