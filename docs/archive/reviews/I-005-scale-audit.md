# I-005 · Street scale across Neon Coast

**Summary**

1. **Resolve the overlapping corner before enlarging any house.** At (−980,22) a Halcyon bungalow cuts into both neighbours on Mango Grove. Meanwhile two clear rectangles behind the same streets cover 6,960 m². Test moving this house into the surplus land. [Corner](I-005-img/02-corner.jpg) · [Block](I-005-img/03-grove.jpg)
2. **The player really does look as tall as the door.** The assumed 1.80 m courier measures **2.11 m** on skates to the default cap button. All eight house types have a 2.16 m leaf and a 2.40 m surround. The low houses have 3.20 m walls, about 1.52 times her visible height. Their shallow plans and the distance from the player to the wall amplify the effect. [Street view](I-005-img/01-house.jpg)
3. **Start the detail pass with low canopies and short doors.** 55 roof huts have 2.00 m doors, 48 motel room panels measure 2.05 m and the garden shed has a 1.85 m door. The most serious low overhead across the water is the 1.425 m canopy underside on all three Solano deco fronts.
4. **Retain the main street proportions.** Old Town and Solano repeat floors at 3.20 and 3.40 m. Sawgrass needs local headroom checks. Palisade needs decisions on lawn use more than larger villas. Lantern Key already has a good shop reference.

## Reading the measurements

- Review of `c5af4df`, 2026-12-20. Paths below are relative to `src/world/` except where prefixed. Positions are world **(x,z)** in metres. Heights start at local walking level unless a pad or deck is specified. Plans are width × depth, local to the front for rotated models. A roof lip, awning, sign, frame and clear opening are separate measurements. Gross panels include any sill they cover.
- **S** changes one detail or repeated dimension. **M** coordinates a model with its pad, collision, roof access or entry. **L** changes parcels or circulation. **Keep** means no fix. Sizes estimate scope only. The targets for footprints, special uses and kerbs are proposals for D-005.
- **Two rulers.** Use 1.80 m for design. In `src/player/player.js:buildModel`, wheel bottom = 0.96 − 0.44 − 0.47 − 0.052 = −0.002, bare crown = 1.66 + 0.18 + 0.16 = 2.00, cap button = 1.66 + 0.435 + 0.0125 = 2.1075. Applying bone transforms and the world matrix to the idle skinned mesh gave 2.002 m to the head and 2.1095 m through cap slot 47 on both roof and street. Exclude inactive hair slots (`src/actors/blocky.js:blockyMaterial`). Counting those gives a misleading 2.16. [01](I-005-img/01-house.jpg) looks past Skye at x −1016 from x −1008.8 to the door at x −1018.96. The camera magnifies her by 10.16/7.20 ≈ 1.41 relative to that door. The door exceeds her visible height by only 5 cm. Use geometry for ratios.
- Scope is the built exterior streets, accessible roofs and waterfront across four districts and their links. Interior scenes, skyline proxies and unused model exports are outside this survey. Repeated positions are grouped below. I read 36 original blocks plus 18 back parcels (12 built, six open), 20 Key blocks, 16 houses, and the separately placed landmarks and stalls. `src/main.js` appends the 12 closed parcels to `L.buildings` after construction. Counting all 48 again as generic blocks would duplicate those 12.

## Solano Key

### Mango Grove and the north side of Halcyon

Every row uses `key.js:makeKey` for placement, `keyCity.js:buildKey` for scale 8 and `kits.js:kitGeometry` for centring. I decoded the same binary as the build (`tools/bake-models.mjs:bakeModels`). For each indexed vertex, local size is 8 × decoded span. The wall column uses the coloured shell, the envelope includes projections. E is the lowest roof edge, H the overall high point. Width runs along the street. The first ten fronts face ±x, the remaining six face +z. All eight types show a 1.12 × 2.16 pedestrian panel inside 1.60 × 2.40 trim. The extra-wide panel of 5 and 18 is separate.

| Element and both centres | File:function | Measured wall plan · envelope · E / H | Target | Fix |
|---|---|---|---|---|
| house1 (−1022,−26), (−978,16) | `keyCity.js:buildKey` | 9.6 × 6.4 · 10.40 × 7.33 · 2.96 / 5.90 | Retain 3.2 wall, deepen to 8–10 if freestanding | M |
| house3 (−1022,−12), (−978,30) | `keyCity.js:buildKey` | 12.8 × 6.4 · 13.66 × 7.33 · 2.96 wing, 6.16 main / 9.10 | Keep width, deepen rear only. Just 0.34 left against a 14 m pitch | M |
| house5 (−1022,2), **(−980,22)** | `keyCity.js:buildKey` | L plan within 9.6 × 9.6 · 10.46 square · 2.96 / 5.90 | Plan fits. Second site needs its own parcel | L |
| house7 (−1022,16), (−965,22) | `keyCity.js:buildKey` | 9.6 × 6.4 · 10.40 × 7.33 · 2.96 / 5.90 | 8–10 deep with rear addition | M |
| house9 (−1022,30), (−950,22) | `keyCity.js:buildKey` | 9.6 × 6.4 · 10.40 × 7.33 · 3.02 / 6.67 | 8–10 deep. Preserve split roof | M |
| house12 (−978,−26), (−935,22) | `keyCity.js:buildKey` | 9.6 × 6.4 · 10.40 × 8.05 · 2.61 porch, 6.16 main / 9.10 | Porch OK. 8–10 deep behind it | M |
| house15 (−978,−12), (−920,22) | `keyCity.js:buildKey` | 6.4 × 6.4 · 7.23 × 7.20 · 6.26 / 9.20 | Smallest base, 41 m². Aim 8–10 × 8–10 or pair as narrow homes | M |
| house18 (−978,2), (−905,22) | `keyCity.js:buildKey` | 9.6 × 6.4 · 10.00 × 7.33 · 6.16 / 9.10 | 8–10 deep, retain two 3.2 levels | M |
| All 16 solids | `key.js:makeKey` | 10 × 11 on Grove or 10 × 10.5 on Halcyon, all 6.5 high. 14 wall plans only 6.4 deep. House3 exceeds solid width by 2.8. House15 leaves 3.6 of invisible width | Use actual walls, wings and roof profiles. Align path, gate, tree and porch light | L |

**Corner proof.** Pairwise intersection of the 16 house solids finds two pairs. House5 occupies x −985…−975, z 17…27.5. Its common x span with both east-side neighbours is −983.5…−975. Overlap with house1 is 8.5 × 4 at z 17…21 and with house3 is 8.5 × 2.5 at z 25…27.5. [The roofs meet too](I-005-img/02-corner.jpg). The normal road tests miss this. `keyCity.js:paintKeyGround` also treats x −980 as a Grove driveway because |x+1000| < 30, despite yaw 0. The +z front needs the Halcyon path. A uniform ×1.2 would make house3 **16.4 m wide** and the common leaf **2.59 m** high.

### Glasswater, Halcyon, stadium and working waterfront

| Element and world position | File:function | Measured | Target | Fix |
|---|---|---|---|---|
| **[04 · Mirabel](I-005-img/04-canopy.jpg)** (−519,92), Azure Palms (−519,129), Starboard office (−830,128) | `key.js:makeKey`, `keyCity.js:buildKey` deco branch | 52 × 34, 46 × 22, 24 × 14. Floors 3.4. Canopy centres (−519,73.2), (−519,116.2), (−845.8,128). y = 1.6 ± 0.175. The 2.7 dark panel ends 0.225 out, buried behind a fin reaching 1.4 | Underside ≥2.7, e.g. Old Town's 3.075. Put visible leaf 2.3–2.4 on outer face. Resolve west-side bait shop overlap before moving either | M |
| 19 roof huts, positions below | `keyCity.js:buildKey` → `hut` | 2.2 square, 2.6 wall, 2.8 cap, door 1 × 2.00 | 2.25 leaf, move lamp at 2.25 too | S |
| Moonlite (−1016,−118), Skyline Estates (−615,−30), penthouse (−544.62,−112), marine sales (−818,128), bait (−842,128) · wall anchors | `keyCity.js:buildKey` venue loop | 2.80 glass over 0.12 step, up to 2.68 visible. Bait glass ends 0.11 out, also behind fin | 2.30–2.40 plus transom. Keep ring offsets separate | M |
| Galleria (−630,100), entrance (−630,66.94) | `keyCity.js:buildKey` | 104 × 58, 11 shell for 3 nominal floors (3.67 average), 9.6 atrium, 2.90 glass | Keep tall retail volume. Divide at 2.4 if human scale unclear | S |
| Glasswater towers (−519,−118), (−650,−118), (−519,−12), (−664,−10), offices (−519,−74), (−600,−116), (−604,−10) | `key.js:makeKey`, `keyCity.js:buildKey`, `spire.js:addSpireBody` | Plans 32–64 × 26–40, heights 54–113. Window grid 3.4. Spire lift at (−540,−12) on y 113.68, 5.6 × 6, h 3.6, lintel 2.45 (`spire.js:addSpire`) | Keep 3–3.5 typical, allow lift machinery and trim | Keep |
| Apartments (−630,−72), (−519,26), (−630,27), (−744,88), (−838,88) and seven buildings above | `keyCity.js:buildKey`, `keyscape.js:addKeyscape` | Flats 50–100 × 18–24, balconies 3.4. Pelican Point 22/6 = 3.67 gross, last 5.0 above balcony at 17. Across 12 buildings, 12 revolving entries with 2.4 leaves in 2.6 drums, 175 display bays at ≈10 wide, glazing 2.9 | Read last 1.6 as crown at (−630,27). Keep 3.4 rhythm, 6–12 retail frontage | S |
| Motels (−1042,−118/−74), Sunbowl (−790,−100), pay booth (−856,−64) | `keyCity.js:buildKey` | 52 × 30/20, 3.4 pitch, 2.2 room doors. Stadium 108 × 78 with 6 m corner breaks. Booth 3 × 2.4, eave 2.575 | Ordinary doors 2.1–2.4, booths ≥2.4, keep concourse | Keep |
| Tradewind (−1040,82), (−975,80), houseboat (−760,156) | `keyCity.js:buildKey`, `homefronts.js:houseboat` | Warehouses 54 × 24 and 40 × 20, h 10/9 with 5.4 freight shutters. Cabin 8 × 5.2, h 2.5 | Freight clearance and boat cabin exceptions | Keep |
| Newsstands (−675.61,38), (−614.61,38), (−818.95,68) | `keyscape.js:addKeyscape` → `kiosk` | 2.6 × 1.6, wall 2.5 | ≥2.4 counter booth | Keep |

**Roof hut centres** in `key.js:makeKey` order, excluding the Spire. The panel is 1.12 m from centre toward the street-facing side.

- Glasswater — (−497.2,−133.8), (−537.8,−64.2), (−621.2,−132.8), (−612.8,−132.8), (−672.8,−64.2), (−540.8,33.8), (−625.8,−26.8), (−678.8,−26.8), (−676.8,32.8).
- South and motel — (−541.8,78.2), (−538.8,121.2), (−678.8,74.2), (−765.8,79.2), (−816.2,79.2), (−821.2,124.2), (−1063.8,73.2), (−991.8,73.2), (−1064.8,−129.8), (−1064.8,−80.8).

## Old Town

| Element and world position | File:function | Measured | Target | Fix |
|---|---|---|---|---|
| **[05 · Roof stairs](I-005-img/05-roof.jpg)** ×36, centres below | `layout.js:makeLayout`, `details.js:addDetails` | 2.2 square, eave 2.6, cap 2.8, 1 × 2 door, knob 1.05. Photo at (13,15.64), deck 17.4 | 2.25 leaf, retain handle and access | S |
| Lumina ×18 at z 36, x below | `layout.js:makeLayout`, `city.js:buildCity` | 14.56–30.59 × 20.77–28.39. 5–10 × 3.2 floors, cornice begins h−0.20, canopy underside 3.075. Dark portal 3.2 wide × 2.7 high | Keep shell and lobby surround. Show 2.3–2.4 leaves inside | S |
| Back Ave 1 ×18 at z −14, door x below | `city.js:buildCity`, `details.js:addDetails` | 15.53–29.01 × 29.68–41.19 blocks, 3–8 × 3.2. Display width 6.52–8, default panel 2.6 square. Barber (−28.47,−14) adds 2.5 glass | Keep mixed-use blocks. Split default width into two leaves up to 2.4 high, transom above | S |
| Realty (185.32,36), studio (244.86,36), Paloma (−84.22,−14) | `homefronts.js:buildHomeFronts` | 2.4 glass, 2.3 leaf under 0.4 transom, 2.4 gate bars in 2.6 arch backing. Paloma shares a 19.25 × 29.68 block | Use studio as leaf reference. Paloma has no detached exterior | Keep |
| **[06 · Garden shed](I-005-img/06-shed.jpg)** (−168.47,−111.24) | `backRowModels.js:buildGarden` | 3.2 × 2.8, eave 2.4, cap rises 0.85. Door 1 × 1.85, 0.26 below Skye | 2.15–2.25 leaf, eave ≥2.5 | S |
| Palm Court (−221.13,−101), (270.67,−96.31) | `backRowModels.js:buildMotel` | U plans ≈22.06 × 40.4 and 27.8 × 31.01. 3.35 pitch, roof 6.8, office doors 2.3. Guest panels 0.95 × 2.05 on both wings, 7 and 5 per wing per floor. Upper walk top 3.41 hides 0.035 | 2.25 above finished gallery on both levels | S |
| Marigold Plaza (−151.54,−100.57) | `backRowModels.js:buildShops` | Shell 20.25 × 17.50, 3 bays of 6.75, h 4.8, canopy underside 3.49. Door 2.35, 2.21 above 0.14 kerb. Wall z −104.65 | Retain bays. Reduce setback below | M |
| Spin Cycle (22.37,−101), Sunburst (−22.5,−101) | `backRowModels.js:buildDiner`, `buildBodega` | Diner and laundry each ≈11.92 × 40.8, h 4.5/7.7, doors 2.40/2.35. Store 24.4 × 26.1, h 7.6, door 2.35 | 3.2 upper increments work. Break up long side walls, keep working forecourts | Keep |
| Orchid Hall (−123.61,−101), (119.85,−101), Roller Lagoon (172.89,−97.91) | `backRowModels.js:buildHall`, `buildRink` | Naves 18.8/14.19 × 35.4, h 7.6. Rink 27.4 × 34.21, h 7.4 plus teeth. All doors 2.75 | Tall halls appropriate. Optional 2.4 leaf line at (−125.01,−87.2), (121.07,−87.2), (172.89,−82.2) | S |
| Coral Palm Courts (−76.1,−96.89), (240.34,−101) | `backRowModels.js:buildApartments` | 27.6/17.82 wide across wings. 4/3 × 3.2 plus 0.5 cap. Lobby leaves 2.45 at z −104.77/−112.8 | 2.4 plus trim next time touched | S |
| Bubble Bay (−249.84,−100.48), (52.64,−97.41), parking booths (72.64,−81), (225.23,−81) | `backRowModels.js:buildWash`, `buildParking` | Wash volumes 12.2 × 23/22.83, h 4.8, cashier 2.25. Booths 2.2 × 2.3, h 2.55 | Keep vehicle clearance and ≥2.4 booth eaves | Keep |
| Coral Beach rentals (64,87), Coconut Shack (−92,86) | `beach.js:beachGeometry` | Rental 2.2 × 2, wall 2, tilted awning low edge ≈1.82. Shack 4.4 × 3, eave 2.3 over 0.245 floor, serving lintel bottom 1.89 above sand | Raise rental to ≥2.4 clear. Give shack ≥2.4 above floor and a serving sightline over 2.0 above sand | M |
| Lifeguard huts (−120,100), (150,104), Driftwood end (40,242) | `city.js:buildCity` | Huts 3.4 square, deck 2.3, soffit 4.5, only 2.2 between. End kiosk 6 square × 3.4 | ≥2.5 hut cabin, keep end kiosk | S |
| Starlight tickets (269.9,186.5), games x 252.9 at z 117.5,124.5,131.5, sweets (290.4,126) | `pier.js:pierDetails` | Ticket 1.6 × 1.8, eave 2.4. Games 3 × 5, wall 2.6. Candy awning centre 2.95 | Counter shelters ≥2.4 | Keep |
| Pier rentals (34.7,168.5), (−795.2,160.2), (−785.6,172.5) | `src/vehicles/boats.js:createBoats` | Roof underside 2.4, counter top 1.06 | Shared stand reference | Keep |

**Repeated frontage index**, west to east. Hotel panels project to z 37.25. Values are rounded to 0.01.

- Lumina x = −273.47, −244.70, −220.23, −174.70, −141.98, −117.28, −76.98, −48.47, −21.49, 24.21, 56.70, 82.49, 122.98, 151.10, 178.12, 224.24, 252.86, 277.62.
- Back Ave 1 x = −279.73, −248.36, −220.87, −181.88, −150.24, −121.15, −84.22, −58.84, −28.47, 15.87, 41.47, 71.75, 116.30, 142.44, 171.65, 216.54, 243.79, 272.92.
- Roof hut centres are (x₀+3,z₀+3), door centre another 1.12 toward +z. In the same order as each frontage, respectively
  - (−285,11.76), (−251.94,14.80), (−227.47,11.68), (−187,14.86), (−152.41,16.12), (−121.56,12.87), (−87,13.48), (−56.96,10.61), (−29.98,13.82), (13,15.64), (45.42,14.42), (77.98,16.65), (113,18.23), (142.95,16.17), (169.24,16.12), (213,11.78), (245.49,12.01), (270.24,12.07).
  - (−285,−48.43), (−253.44,−41.98), (−222.53,−48.21), (−187,−51.76), (−155.95,−49.26), (−122.93,−47.30), (−87,−40.68), (−63.75,−47.47), (−33.39,−49.13), (13,−45.62), (36.56,−42.60), (66.93,−46.48), (113,−44.77), (138,−42.04), (166.78,−52.19), (213,−43.82), (238.79,−41.63), (269.46,−47.35).
- Motel panel centres, both floors — x ≈ −221.13 ± 4.98, z = −114.2 + (i+½) × 31.6/7 − 0.65 for i = 0…6. East site x = 270.67 ± 6.66, z ≈ −104.96 + (i+½) × 22.36/5 − 0.65 for i = 0…4.

## Sawgrass Key

| Element and world position | File:function | Measured | Target | Fix |
|---|---|---|---|---|
| [08 · Ranger Outpost](I-005-img/08-outpost.jpg) (−852,366) | `sawgrassModels.js:rangerOutpost`, `parkWorld.js:buildPark` | Cabin 8.4 × 5.2 on 12 × 8 deck at 1.20. Wall top 4.00 gives 2.80. Eave beam underside 3.81 gives 2.61. Front (−852,368.6) and side (−847.8,366) headers at 3.4 leave 2.20 over deck | Keep both openings and ramp. If treated as a regular storey, lift upper wall and roof 0.2–0.4 together | M |
| Firewatch (−1000,318) | `sawgrassModels.js:firewatchTower`, `park.js:TOWER` | 3.2 square cabin on 5.2 catwalk, y 16.70. Soffit 16.5+2.82−0.07 = 19.25, clear 2.55. Window walls, no pedestrian leaf | Fine as lookout. Use 3.0 only if converted to a full room | Keep |
| Rental stand (−842.6,363.3) | `parkWorld.js:buildPark` | 0.9 × 1.4, roof underside 3.45 above world zero, 2.95 above dock | ≥2.4 | Keep |

## Palisade Heights

Positions from `palisade.js:LANDMARKS`. `palisadeWorld.js:buildPalisade` adds 0.65 to Cascada's tier and 0.35 to the other villas. Subtract those pads before comparing the doors.

| Element and world position | File:function | Measured | Target | Fix |
|---|---|---|---|---|
| Starlite (585,66) on y 14 | `palisadeModels.js:driveInKiosk` | Lower 10.4 × 5.4 × 3.35, side door 2.2 at (590.22,66.6). Projection box 5.8 × 3.8, wall **2.25**, roof underside 6.05 minus base 3.825 gives **2.225** | ≥2.5 clear booth, 3 if occupied as regular storey. Move ports, trim and 6.3 collider together | M |
| Horizon (735,110) | `palisadeModels.js:cliffVilla` variant 2 | 16.4 × 6.2 rear and Ø9.6 rotunda h 3.7. Upper 7.8 × 5.2 solarium only **2.75**. Entry 2.6 surround, 2.2 inserts | Move 0.25 from lower to upper volume for 3.45/3.0. Keep glass | M |
| Cascada (580,112) | `palisadeModels.js:cliffVilla` variant 1 | 7.4 × 8.2 wing, 6.6/2 = 3.3. Pavilion 7.6 square × 3.7, atrium 4.4. Portal 2.7 at (579.8,107.28), recessed between wings | Keep tall pavilion. Articulate 2.35 leaf and check visibility past wings | S |
| [09 · Sol](I-005-img/09-sol.jpg) (632,112) | `palisadeModels.js:cliffVilla` variant 0 | 15.2 × 8.6 lower h 3.5, 10.6 × 7.8 upper h 3.3, begins at 4.0 after slab. Door 2.55 with 2.1 inserts at (633.2,106.38), portico underside 3.10 | Keep wall heights. Read 0.5 as horizontal band and 2.55 as surround | Keep |
| Wave 86 (710,−40), west gazebo (479,−12) | `palisadeModels.js:observatory`, `palisadeModelsDressing.js:gazebo` | Ø13.5 studio drum 5.5 above 1.2 plinth, 2.7 surround and 2.35 panes. Gazebo column ring Ø6.5, capitals at 3.68 | Studio volume and open shelter exceptions | Keep |

## Lantern Key and crossings

| Element and world position | File:function | Measured | Target | Fix |
|---|---|---|---|---|
| [10 · Diner](I-005-img/10-diner.jpg) (494,304) | `lanternModels.js:tollPlazaDiner` | 12 × 8, wall top 4.195. West door (489.96,299.6), leaf 2.38 in 2.62 frame | Retail reference, retain separate trim | Keep |
| East Gate on (−765,310), booth ≈(−774.25,316.23) | `lanternModels.js:eastGate`, `lanternCauseway.js:buildLantern` | 3.1 square, eave y 2.95 over platform 0.16 | ≥2.4 clear | Keep |
| Driftwood and Lagoon control boxes | `lanternModels.js:bascule`, `lanternCauseway.js:buildLantern` | 2.58 × 2.62, glass 2.4. Trim leaves 11.58−9.37 = 2.21 visible | Sealed operator cabs. If occupied, restore ≥2.4 between bands | S |
| Light (500,334), annex (506,337) | `horizon.js:createHorizon` | 26 shaft and 3 lantern, 5 × 4 utility block top 3.5. No modelled door | Navigation landmark | Keep |

Control box centres rounded to 0.1, rotating local (±7.7, ±(gap/2+2)) by the mean approach heading — Driftwood (54.5,431.5), (24.6,433.2), (55.4,446.8), (25.5,448.5), Lagoon (−635.0,358.2), (−658.8,347.7), (−641.2,372.3), (−665.0,361.8). Halcyon, the East Viaduct and Sawgrass trestle are transport decks without house or shop plots.

## Empty lots and props

These are street-facing opportunities and residual spaces, ranked by likely benefit. Rectangles use **x range × z range**. I intersected candidate rectangles with 242 layout solids and 2,209 prop colliders (box bounds, centres for circles), then checked plans, trees, parking and access. “Clear” describes this pass. It does not certify terrain, navigation or space for foundations. Padding is an assessment of the prop's function.

| Priority and place | Bounds and evidence | What to retain or reclaim |
|---|---|---|
| 1 · [Mango Grove](I-005-img/03-grove.jpg) | −1072…−1030 × −34…38 (3,024 m²) and −970…−888 × −34…14 (3,936 m²). Zero solid or prop hits, Key trees, palms or parking points inside either. `keyCity.js:paintKeyGround` paints continuous lawns. | **Bare.** Fences and 16 garden trees line the fronts. They do not fill the interior. Test a Stadium Way frontage on the east lawn for the displaced corner house. Leave a west coastal strip and private gardens. |
| 2 · [Sunset Billboard Lot](I-005-img/07-billboard.jpg) | −58.2…−39.0 × −123…−79, about 844 m². `backRowModels.js:buildVacant` and `streetscape.js:addStreetscape`. | **Deliberately vacant.** Sign and fence identify it. Sawhorse, scrub and payphone (−49.6,−84) dress empty space. If the sign moves to a roof, this is the cleanest Old Town infill site. Preserve the one-open-parcel-per-block rule in `backRow.js:planBackRow` or replace that use elsewhere. |
| 3 · Marigold frontage | −161.87…−141.22 × −104.65…−79. A 25.65 m apron plus 5 to the road edge. Shop occupies only 17.5/43.15 of parcel depth. | Keep 2.4 walk, 4.8 marked stalls, sign, approaches and turning space. About 17 m from stripe ends to lot edge. Test moving the shops forward 8–10 m. The ice box is incidental. Move the venue and roof anchors too. |
| 4 · Palisade north terrace | 550…640 × −70…−12, 5,220 m². No layout buildings. `palisadeWorld.js:buildPalisade` places four beds, six hedges, two picnic sets and four benches in this rectangle. | **Partial padding.** Keep the picnic centre near (592,−32). Edge hedges at x 564/620 and the repeated beds at x 574/610 can yield to frontage. Keep the screen (585,14), both rows of cars and their sightlines. |
| 5 · Villa gap and summit | 590…616 × 102…124, 572 m² between Cascada and Sol. Summit loop 711…759 × 29…71, 2,016 m². | **Gap padding** is one palm (602,110) and hedge (606,114). Extend gardens or wings here before changing floors. Summit has 18 dressing placements including picnic seats. Corner beds and hedges are optional, keep views, road and helipad access. |
| 6 · Starboard approach | −799…−770 × 74…100, 754 m², zero solid or prop hits. Pocket park directly west at −812…−800 × 70.5…97 (`keyscape.js:addKeyscape`). | **Open approach.** Preserve a direct path to the pier on x −790. Consider only the east edge for a storefront. Trees and seating serve the park. |
| 7 · Back Bay parking | 70.54…90 × −123…−79 and 210…227.33 × −121.77…−79. Booth, raised barrier and marked aisles. No `L.parking` points within either or Marigold. | **Painted use.** Food carts (86.2,−80.2), (213.8,−80.2) are removable dressing. Verify driving and parking use before taking stalls. Keep the throat clear. |
| 8 · North rear strip | z −137…−124 behind all six blocks at x −288…−210, −190…−110, −90…−10, 10…90, 110…190, 210…288. Six 13 m strips clear in the collider check. | **Rear buffer.** Extend selected rear wings, leave side streets open. The 24 four-metre alleys in rows 0 and 1 are circulation. Each row already uses 428 of 476 m of block frontage. |

**Keep open by default**

- Old Town — park (−277.71,−101), garden (−177.93,−96.42), court (142.75,−96.46), motel pools, wash lanes and pump islands all have identifiable uses. Beach south of the promenade has sightlines, sport, swim and launch zones in `beach.js:planBeach` and `layout.js:A_RAMPS`.
- Solano — Sunbowl parking (−985…−852 × −140…−60) is sparsely seeded with nine lot points, but has a kicker and landing area. Protect Fernwood (−868…−712 × −34…38), quay operations (−1072…−892 × 100…150), the overpass approach around x −925 and marina berths.
- Palisade — west lawn (462…533 × −80…45) and south apron (462…540 × 60…140) include roads and slopes. The repeated planters at (475.2,31.5), (482.8,31.5) and hedges at (492.5,80.5/108) are expendable. Keep gazebo, overlooks, stair approaches, South Cove and east cliff scrub. The 135 dressing placements across seven groups postdate the earlier inspection's sparse layout.
- Sawgrass — 30 × 30 parking at (−907,315), 35 × 18 plaza at (−879.5,373), picnic lawn around (−915,352), clearing radius 13 at (−1010,346), wetlands and boardwalk edges serve arrivals, wildlife or water access. No convincing filler lots. Lantern's 8 × 19 roadside pad at x 478…486, z 297…316 serves the diner. Preserve turning room and the lookout.

## Proposed single scale standard for D-005

| Measure | Proposed rule |
|---|---|
| Reference | One world unit = 1 m. Keep a 1.80 design figure and the actual default courier in the same plane for reviews. Decide on the character once before changing all the buildings. Lock gameplay dimensions separately. |
| Floors and eaves | Default 3.2 floor to floor, allowed 3.0–3.5. One-storey wall plate 3.2, low roof edge about 3.0, two-storey plate 6.4. Retail ground 3.5–4.5 where a fascia needs it. Explicit exceptions for halls, freight bays and lookout cabs. |
| Doors and shelter | Ordinary leaf 1.0–1.2 wide × 2.30 high, range 2.1–2.4. With current cap use ≥2.25 clear above finished threshold. Add transoms above. Public canopy ≥2.7 clear, occupied booth ≥2.4. Measure the lowest edge. |
| Lots | Detached default 10 × 9 on a 14–16 × 24–30 plot, allow 8–13 × 8–12 and at least 2 between neighbouring roof edges. Front garden 4–7 beyond footway. Shops 6–10 wide × 10–18 deep per bay on 18–26 deep plots. Mixed-use blocks can span several bays. Reserve deeper vehicle courts explicitly. |
| Kerb and street | Keep painted 0.30 kerb bands, zero collision step (`textures.js:paintGround`, `keyCity.js:paintKeyGround`). If modelled, 0.12–0.15 rise with flush crossings and entrances. Keep 2 m clear on footways and 4 m in working alleys. Preserve the current 12 m side streets and 18 m boulevards for the first comparison. |

**Suggested order.** Decide the player reference, fix the low canopy and repeated panels, then trial one corner relocation and one retail setback. Recheck solids, roof surfaces, door rings, exits, GPS, traffic, parking, prop clearance and saved positions for each change. Keep existing keys. Each future slice needs its own ≤10% calls and triangles check per view on both presets.

## Checks and limits

- Local offline build with installed dependencies. A temporary copy of the build driver redirected HTML into this worktree's scratch directory and skipped the credits writer. Output 3,266,774 bytes. Chrome with SwiftShader, Playwright, `?debug&perf`, noon, 1440 × 810, HUD hidden. 28 captures including repeat framings, ten retained. No page errors. Five placement probes clean before and after — `footprints().bad`, `propsOnRoad()`, `doorCheck()`, `beachCheck()`, `parkedCheck().bad`. The separate 120-pair house check found the two overlaps above.
- Samples from `debug.drawCalls()` / `debug.tris()` at fixed cameras. House 01 Low 70 / 688,133 and High 99 / 789,273. Sol 09 Low 66 / 549,066 and High 82 / 618,214. Review changes only Markdown and JPGs. Same game inputs before and after, so attributable growth is 0 calls, 0 triangles and 0 HTML bytes by construction. No second performance run or hardware timing claim.
- Photographs confirm selected cases. Other measurements come from generator dimensions and runtime placement. A low panel can be decorative. No inference of a blocked interaction from height alone. No full regression or navigation run.

## For the dispatcher

I-005 is present and assigned. The checkout is two commits behind the local `origin/main` reference (`e74b71f`). The diff is confined to the board and collaboration log. No source drift in that comparison. Flag the courier reference and corner intersection for D-005 before any global scaling decision.

## Lead's decisions

*Decided 2026-12-20 by the lead. This is also D-005's standard.*

1. **Fix the courier, not the houses.** The courier is re-proportioned to **1.80 m** to the top of the cap on skates (the model is scaled; she was 2.11 m). That's **T-059** (codex astra, M). It has to re-verify everything tied to her height: the camera, vault and climb reach (T-029), swim depth, car seats and exit, the boat deck, the doorway checks, photos and the album.
2. **The standard** (it goes into AGENTS.md when T-059 lands):
   - courier 1.80 m;
   - door leaf 2.10–2.20 m (surround 2.40 m);
   - floor pitch 3.2–3.4 m;
   - kerb 0.16 m;
   - one-storey eaves ≥ 3.0 m;
   - canopy underside ≥ 2.6 m.
   New models are checked against it before they repeat.
3. **T-060** (codex sol, S/M):
   - the low spots: 55 roof-hut doors at 2.00 m, 48 motel panels at 2.05 m, the 1.85 m shed door, the 1.425 m Solano deco canopies;
   - move the overlapping Halcyon bungalow at (−980, 22) onto the clear Mango Grove plots.
4. **Empty plots:** the per-district tables feed Tidewell (TW2) and later dressing tasks. No rescale of the main streets.
