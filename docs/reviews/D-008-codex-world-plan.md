# D-008 · The city at the mouth of the Silt

## Summary

Choose **B, 4 km across**, as a planning boundary. Open one shore at a time. The next release can be much smaller.
A river brings cargo from the hills. The current keys shelter the harbour. Beyond the last low bridge the water gets rough and the lights run out.
Keep every existing island, the single tall centre at Solano and the dark gap north of Old Town.
Give people three ways to know where they are: the skyline, the next change of shoreline and a name small enough to use in a job.
Start with a signed trip from Back Bay to Coral Beach and a bilingual map. No new land in phase 1.
The atlas proposes **4 regions, 15 districts, 67 neighbourhoods** including 43 on today's map, and 12 landmarks.
[Field library · 41 precedents](D-008-precedents.md) · [Size comparison](D-008-img/02-scales.jpg) · [Current addresses](D-008-img/03-neighbours.jpg)
Design review on local `dcb0af9`. All future dimensions, budgets, trips and views are proposals.

## 1 · The world in one page

A crate of ice gives you the shape of this place. At first light the trawlers unload at Tidewell. Behind the auction windows you can see the striped tank above the roofs. Take the receipt across the lift bridge, or cut up the spur to Halcyon. The morning bus is still turning at the market when the hotels start sending down their orders. By noon, the empty crate is holding somebody's skates on Coral Beach.

From the hill, **read the coast in three bands**. The far bank is a long ridge, cut once by the silver mouth of a river. In front of it stand the glass towers, then the line of hotel signs stepping down towards the sand. Closest to the open sea are the low sawteeth of the ice market, the moving bridge leaves and the last points of light on the reef. The water between bands is where you can see the whole city.

By day, limestone means uphill, sand means a way down to the water and a black timber edge means a working landing. Follow the pale stripe on the promenade to go on foot. Follow the high windows to drive home. Sail in by the dark gap between the two lit clocks. Every change of mode gives you a different view of the same place.

After dark, the skyline has one peak. Solano's windows run cool and close together. Old Town spells out each door in pink. The hill has isolated pools of warm light. At Tidewell just the edges of the shutters are on until the morning shift. The wetland and the upriver fork stay dark enough to find stars in the water. Keep navigation signals distinct from decoration by position, shape and colour. Save the brightest horizontal line for the jetty.

A quick ride gets you to the next address. A longer drive takes you back to the same clock from its other side. Give the player a reason to walk the last stretch: a fish counter shutting at dawn, the quiet side of a rink, a split in the railing that frames the place they started.

![World atlas with the current axis, mainland river mouth, 15 district keys, roads, passenger links and twelve numbered landmarks](D-008-img/01-sound.jpg)

## 2 · Draw the water first

**Coordinate contract.** Metres, x east and z south. Frame x −2000…2000, z −1600…1200. Use the existing sea level y −0.6 and town datum 0. This is 11.2 km² including navigable water and scenic margins. The square ends of the existing islands represent reclaimed urban land. Keep their edges and soften the *next* shore with dunes, stone outcrops or wet steps. Use the rectangles in the atlas to index places, never to generate collisions.

**From rain to port.** Give the mainland a 65 m wooded ridge east of the river, a 22 m saddle behind the crossing and a flat 5 m gravel bench under the runway. The Silt enters from the north, divides around Spoon Marsh and widens into North Sound. The west arm feeds the warehouse cut, the shallower east arm ends in a slip for small craft. Old towpath doors face the water while trucks reach the backs from Freight Cut. The first river bridge spans the single channel upstream of the fork. Leave two walkable banks below it. Only the west bank has a freight apron.

**From port to beach.** Put deep berths on the existing industrial west of Solano. The north landing is for people and civic buildings. Cross the 52 m Halcyon throat into the inner sailing basin. Coral Beach lies in the lee of Tidewell and Lantern. The west side shoals gradually into mangrove creeks at Sawgrass. The east side hits the pale hard cliffs of Palisade. Beyond them, a broken crescent shelters Ember's inside beach. Leave its south-facing notch open to boats. Wind streaks and a changed water colour can tell this story without changing buoyancy or procedural seabed under existing missions.

**Geometry for the first survey.** These are closed polygons, last vertex returns to first. Trace the mainland's *sea edge* in the order printed. Close along the north edge. Keep the river cut open at the map seam, with scenery continuing upstream. For a clean polygon use the two separate banks below. The atlas simplifies outlines of the current five districts. Retain the live masks for them.

```text
West bank    (-2000,-1600) (-638,-1600) (-610,-1410) (-680,-1270) (-670,-1060)
             (-1300,-1060) (-1540,-1130) (-1780,-1110) (-2000,-1220)
East bank    (-548,-1600) (2000,-1600) (2000,-890) (1710,-700) (1480,-766)
             (1290,-925) (960,-925) (680,-1020) (360,-958) (60,-1060)
             (-330,-1060) (-405,-1180) (-435,-1320) (-530,-1430)
Spoon Marsh  (-550,-1360) (-481,-1270) (-476,-1130) (-565,-1090) (-605,-1230)
Ember        (880,700) (935,565) (1110,510) (1260,593) (1340,740) (1280,900)
             (1120,970) (1100,891) (1210,789) (1130,663) (1020,728) (1050,945) (930,880)
Tidewell     (-585,370) (-553,338) (-536,338) (-536,366) (-504,366) (-504,338)
             (-338,338) (-305,371) (-305,463) (-334,492) (-554,492) (-585,461)
```

Keep the other new plots inside their rectangles. Use a 30 m corner bevel for W, a 10 m bevel for B and a straight wall on G. The street at the W bridgehead must still hit (−1170,53). Continue mainland scrub behind the flight school and soft-turn boats before the scenery seam. Expand the world clamp, nav tiles, map extent, fog and return-to-land search together. Remove overlapping decorative land, traffic and bridge pieces in `horizon.js` only as each replacement becomes available.

**Keep the approved voids.** Protect the wedge from x −620…−420 at z −150 to (−440,−760), no new solid over 20 m in it. Keep the entire show water free of new foundations. The mainland bridge is west of it. No road through Sawgrass, no eastern road from the headland and no second CBD. Keep G below 95 m and F at 10–40 m. Preserve the 113 m peak, 32 m Old Town front and 26 m rear limits, Palisade's terrain +12 m, 17 m wetland top and 12 m Tidewell roof cap with its sole 30 m tank. Keep the existing north ferry clear **before** building G. Its current (−760,−218) waypoint would be on the new land. Survey a new west turn at (−760,−350) via (−610,−350) before rejoining near (−420,−236), in both directions.

### How much world fits?

![Three same-scale frames with travel time across their widths](D-008-img/02-scales.jpg)

| Option | Delivered single HTML / cold title Low · High | Geometry per copy / map and routing | Extra visible Low · High calls and triangles at an existing approach | What must work |
|---|---|---|---|---|
| A · 2.2 × 1.2 km · close the present loop | 3.6–4.2 MB / 3–4.5 · 4–5.5 s | 95–110 MB uncapped / about 0.9 M nav cells | +1–3 / 6–14k · +2–4 / 8–18k | T-039, T-054, coarse shared silhouettes. Hand-build the two banks, generate lamp runs. Can stop before eviction. |
| **B · 4 × 2.8 km · working estuary** | **4.5–6 MB / 3.5–5 · 4–6 s** | 155–185 MB eager → target 75–105 MB resident / 3–4 M cells if dense | +2–4 / 10–24k · +3–5 / 14–32k | A + T-040, T-041, tiled maps, regional routes and nearest-first 200–300 m detail chunks. Model gateways and stops. Generate street runs, roofs, dunes and forest. |
| C · 7.2 × 4.8 km · outer basin | 7–11 MB / 5–8 · 6–10 s | 310–480 MB eager → 90–130 MB target / 9–13 M dense | +5–10 / 25–65k · +7–14 / 35–90k | B + hierarchical terrain, three LOD tiers, pooled impostors, worker generation, strict streaming and large stretches of repeated landscape. Likely to fail some current views. |

**How to read the ranges.** Planning estimates, decimal MB. Local scratch HTML 3.267 MB. Allow roughly 0.1–0.2 MB per distinct new district kit plus routing, transit and shared activities, and substantially more unique sets for C. Compress repetition as seeds and dimensions in the file. Streaming here means building and releasing local geometry from bundled data, with zero network requests. The [D-003 inventory](../archive/reviews/D-003-claude-growth-plan.md) estimates 46 bytes per triangle and 150 MB at phase 4. Allow about 3.4–4.0 M built triangles in B. Resident targets assume roughly 70% of bytes packable at 20/36 and 70–80% of detail retained including pins. Count GPU and retained CPU buffers separately. Heap, textures, shadow maps and driver allocations are additional or overlapping. Dense routing at about 17 B/cell could add another 51–68 MB in B. Tile it before rollout.

[D-004](../archive/reviews/D-004-codex-loading.md) measured 87 MB geometry and 233 MB heap on High before these additions. T-038's board figure is 3.9 s High. Title ranges allow a small global-data pass for B and a larger one for C, assuming deferred detail and a similar runner. They are targets with uncertainty, not extrapolated benchmark results. Record five cold runs per tier, first usable title, first controllable frame, arrival holds, full build and a return trip. Keep the starting area, simulation, coarse masks, district names and a single far silhouette ready before Go. T-039 builds nearest first in 2/3 ms slices with a fade hold at unready destinations. Keep its completion signal for tests. With eviction, add a separate ready-for-route check and a no-eviction test tour.

**Decision.** A gives great density but leaves the hills as a backdrop. C spends six minutes at 20 m/s just crossing the width, while the extra coast still needs jobs. B gives an upstream and a downstream, one distant destination and a believable origin for every cargo trip. Finance that depth in stages. Gate each change at ≤10% more calls **and** triangles in every Low and High view. At the I-008 Low sample floor of 67 calls there is room for six additional calls. Freeze new scenery for an optimisation pass if combined growth eats the R-001 savings. File size alone is no reason to cut a stop.

## 3 · The address book

![Current game map with colour-coded boundaries and an indexed legend for all 43 neighbourhoods](D-008-img/03-neighbours.jpg)

The atlas goes **region → district → neighbourhood → place**. A region groups trips. A district owns a builder or a shared builder handle. A neighbourhood owns a name. A place has an entrance and an action. Example: Crown / Solano Key / Starboard Marina / east rental stand (−785.3,168). Neighbourhood boundaries must survive mesh eviction.

| Region key | Display | Membership and bounds |
|---|---|---|
| Crown | City Crescent · 城湾月牙带 | O K P G W, union of their active footprints and assigned crossings |
| Reeds | Reed Passage · 芦荡水廊 | S L T B, including the protected marsh water |
| Outer | Outer Shoals · 外海浅礁 | E and offshore fallback south of z 300 |
| Sound | North Sound · 北湾 | F A D R H and offshore fallback north of z −150 |

For water outside any mask use Crown between z −150 and 300. Return district and neighbourhood null with **Open Water / 开阔水域**. Retain The Bay and Open Sea as zoomed-out water labels. Use nearest bank and bearing for directions. Never imply a boat is in a tower because its x/z falls under a bridge.

### Reading the bounds

The following table and JSON use [xMin,xMax,zMin,zMax] as inclusive search boxes. **Intersect with these masks** to get exact membership. Index by stable id, independent of text, locale or table order. Do not use a zone rectangle to change district culling, ground or nav. D-003's pure `REGION` gets a filtered `neighbourhoods` array, `zone(x,z,surface)`, entrance anchors, `map`, `lighting`, `boot` and shared `silBoxes`. Keep existing builder and distance functions. Phase means earliest activation, not automatic publication.

1. **Existing footprint.** Resolve the shipped `layout.zoneName` order for compatibility: O9 → links → park → headland → key → O8 → O7 → town → water. Match uppercase local suffixes after dropping the district prefix. This preserves strict vs inclusive ties, 2 m causeway padding, pier aprons, the x 300 viaduct seam, the park's 25 m fringe and the headland signed-distance cut. Translate the helpers into pure predicates before replacing the old function. Never call the new resolver recursively.
2. **Four deliberate refinements.** (a) Split the old GALLERIA return west of −706 at x −890, with x < −890 assigned K9, the remainder K10. This puts the actual warehouse (−1040,82) in Tradewind and keeps the pier approach clear. (b) Generic park water becomes S9. Preserve `parkWhere` priority, rotated sandbar, round spring and entry firm-ground test. (c) Only bare PALISADE HEIGHTS splits at z 6, with P7 north, P8 on and south. Both original Switchbacks strips stay P6. (d) Split the existing `onIslet(x,z,-4)` Lantern Key ellipse at z 324. L1 north and L2 south share the **Lantern Key / 灯湾岛** parent label. From the remaining generic link extract L3 where |s − 282.109| < 40. Preserve L4, L5 and L6 at stations 646.13, 1347.29 and 1472.69 ±40 m (strict), using `linkHit(L,x,z,3)` and `linkWet`. L7 covers the rest of the deck. No wet rectangle across the whole lagoon.
3. **New ground.** Intersect future boxes with the §2 polygons. A and F take precedence over H. A shared edge goes east, then south. Where both shore and deck are present use the actor's supported surface. Replace the 259 m Lantern segment with T on land only at TW8, preserving the inlet cut. T-037 appends both dry quays to O9, x −480…−416 and −364…−300 at z 8…70, plus x −480…−448 and −332…−300 at z 70…76. The road retains its name. Parent bounds grow by the union of enabled additions.
4. **Links as places.** Append exact deck polygons, including their expanded search boxes, to the following owners only when built. Assign Tide Knot to O6, North Quay (x ±60 along z −150, 6 m out) to O1, the Spur to T3, Seashell slip to B2, Halcyon West to W2, the mainland span to F2 and river crossing to D1. Use road or transit name as the place field. Boats below get water. Keep today's x/z-only HUD fallback for scripts. Chinese names below are suggested full translations. Preserve existing mixed-script strings as lookup aliases.

### Districts

| ID | Parent | Name | 中文 | x / z (m) | Character and places |
|---|---|---|---|---|---|
| O | Crown | Old Town | 老城区 | -482…303 / -150…253 | Pastel shop streets face the public sand. |
| K | Crown | Solano Key | 索拉诺岛 | -1080…-480 / -150…239 | The skyline and its working back door. |
| P | Crown | Palisade Heights | 崖岸高地 | 297…832 / -162…182 | A limestone climb from sea to radio sky. |
| S | Reeds | Sawgrass Key | 锯草岛 | -1080…-740 / 147…537 | A reserve entered from two ends and crossed by water. |
| L | Reeds | Lantern Causeway | 灯湾长堤 | -900…530 / 120…465 | A chain of lifting spans with one diner island. |
| T | Reeds | Tidewell Key | 潮井岛 | -585…-305 / 338…492 | Morning fish trade on a road that becomes Main Street. |
| B | Reeds | Seashell Row | 贝壳里 | -156…-64 / 466…512 | A quiet stilt settlement off the causeway. |
| G | Crown | Glasswater Landing | 琉璃湾埠 | -1060…-640 / -290…-150 | Civic apron below the skyline. |
| W | Crown | Lantana Shores | 五色梅岸 | -1440…-1170 / -170…170 | A garden suburb behind a dune ridge. |
| E | Outer | Ember Isle | 余烬岛 | 880…1340 / 510…970 | A roadless lee beach behind a broken rim. |
| F | Sound | Farshore | 远岸镇 | -1300…-900 / -1290…-1060 | A market town at the river freight transfer. |
| A | Sound | Farshore Airfield | 远岸机场 | -1820…-1340 / -1330…-1170 | Flight school on a level gravel bench. |
| D | Sound | Silt River | 泥沙河 | -900…60 / -1600…-1060 | The tidal river splits around a reed island. |
| R | Sound | Rainback Range | 雨脊山 | 60…2000 / -1600…-700 | Forested hills turn east into a wave-cut cape. |
| H | Sound | Kite Heath | 纸鸢荒原 | -2000…-900 / -1600…-1060 | Windblown mainland fringe around the town and runway. |

### Neighbourhoods

| ID | Parent | Name | 中文 | x / z (m) | Character and places |
|---|---|---|---|---|---|
| O1 | O | Back Bay | 后湾 | -300…300 / -150…-62 | Gardens, motel yards and the long seawall path. |
| O2 | O | Midtown | 中城区 | -300…300 / -62…4 | Two rows of service alleys behind the lights. |
| O3 | O | Deco Row | 装饰艺术街 | -300…300 / 4…44 | Street doors under hotel blades. |
| O4 | O | Lumina Boulevard | 流光大道 | -300…300 / 44…62 | The traffic and sign strip linking both bridges. |
| O5 | O | The Promenade | 海滨步道 | -300…300 / 62…78 | Palm shade and beach crossings. |
| O6 | O | Coral Beach | 珊瑚海滩 | -300…300 / 78…150 | Sand courts, fire circle and buoy line. |
| O7 | O | Driftwood Pier | 浮木栈桥 | 31…49 / 150…253 | Rentals and the long straight run out. |
| O8 | O | Starlight Pier | 星光栈桥 | 247…297 / 103…217 | Wheel and candy lights over the east sand. |
| O9 | O | Halcyon Causeway | 晴湾跨海堤道 | -482…-298 / 42…64 | The high street crosses the boat channel. |
| K1 | K | Moonlite | 月光旅馆区 | -1080…-1000 / -150…-52 | Motor inn and western night stop. |
| K2 | K | Sunbowl | 日轮体育场 | -1000…-706 / -150…-52 | Stadium crowds, car park and jump line. |
| K3 | K | Glasswater | 琉璃湾商区 | -706…-480 / -150…44 | Tower lobbies, recording rooms and the Spire. |
| K4 | K | Mango Grove | 芒果林区 | -1080…-880 / -52…44 | Garden lots and fence-lined lanes. |
| K5 | K | Fernwood Park | 蕨林公园 | -880…-706 / -52…44 | Bandstand and cherry tree by the pond. |
| K6 | K | Halcyon Avenue | 晴湾大道 | -1080…-480 / 44…62 | Club signs on the regional artery. |
| K7 | K | Galleria | 海沫商场区 | -706…-560 / 62…150 | Mall atrium and roof run. |
| K8 | K | Hotel Row | 酒店街 | -560…-480 / 62…150 | Waterfront rooms facing sunrise departures. |
| K9 | K | Tradewind Docks | 信风港区 | -1080…-890 / 62…150 | Warehouse sheds and crane apron. |
| K10 | K | Starboard Marina | 右舷码头 | -890…-706 / 62…239 | Pocket park, boat sales and long berth pier. |
| P1 | P | Lumina East Viaduct | 流光东高架 | 297…463 / 41…65 | High arch and the road to the headland. |
| P2 | P | Wave 86 Summit | 86电波峰 | 685…832 / -162…12 | Helipad and broadcast ridge. |
| P3 | P | Starlite Drive-In | 星幕汽车影院 | 550…632 / 6…74 | Open-air screen with stepped parking. |
| P4 | P | Cascada Villas | 飞瀑别墅区 | 555…832 / 98…182 | Grand Stair and terraced gardens above the cove. |
| P5 | P | South Cove | 南湾 | 448…555 / 120…182 | Jetty ladders and the south turn. |
| P6 | P | Switchbacks | 回头弯 | 492…672 / -162…84 | Two tight hill roads between terraces. |
| P7 | P | Picnic Ledge | 野餐台地 | 448…832 / -162…6 | North overlooks and the terrace picnic beds. |
| P8 | P | Summit Gardens | 峰顶花园 | 448…832 / 6…182 | Upper loop lawns and the lower approach terraces. |
| S1 | S | Sawgrass Trestle | 锯草木桥 | -887…-873 / 147…283 | Slow timber approach from Dockside. |
| S2 | S | Park Entrance | 公园入口 | -940…-840 / 245…340 | Arch, car park and the start of the ranger road. |
| S3 | S | Cypress Boardwalk | 柏树林栈道 | -1048…-927 / 286…407 | Raised loop and the tower clearing. |
| S4 | S | Ranger Outpost | 护林站 | -940…-818 / 245…400 | Ranger shop, plaza and lagoon dock. |
| S5 | S | Mangrove Channel | 红树水道 | -1080…-972 / 400…470 | Shaded western boat tunnel. |
| S6 | S | Crystal Springs | 水晶泉 | -1028…-980 / 452…500 | Deep spring and submerged relic. |
| S7 | S | Pelican Sandbar | 鹈鹕沙洲 | -900…-768 / 514…537 | Tide pools and driftwood. |
| S8 | S | Sawgrass Flats | 锯草浅滩 | -1055…-765 / 270…512 | Mud islands and slalom markers. |
| S9 | S | Sawgrass Bay | 锯草湾 | -1080…-740 / 245…537 | Open water around the reserve. |
| L1 | L | Toll Court | 收费亭广场 | 442…522 / 289…324 | Diner forecourt on Lantern Key. |
| L2 | L | Lookout Point | 望潮角 | 442…522 / 324…359 | Lantern Key rocks and west-facing lookout. |
| L3 | L | Lantern Arch | 灯湾拱桥 | 333…445 / 328…406 | High fixed crossing for southbound boats. |
| L4 | L | Driftwood Bascule | 浮木开合桥 | -12…92 / 422…458 | Twin moving leaves below the rental pier. |
| L5 | L | Lagoon Bascule | 潟湖开合桥 | -704…-596 / 330…390 | West lift on the marsh approach. |
| L6 | L | Sawgrass East Gate | 锯草东门 | -819…-711 / 280…340 | The ranger booth before the last bend. |
| L7 | L | Lantern Causeway | 灯湾长堤 | -900…530 / 120…465 | Open runs, rail lamps and pull-outs between named spans. |
| T1 | T | Slipway Reach | 船台湾 | -585…-504 / 338…403 | Repair doors, dry hull and the inlet wall. |
| T2 | T | Auction Quay | 拍卖码头 | -504…-440 / 338…403 | Ice counter and sawtooth market. |
| T3 | T | Tank Square | 水塔广场 | -440…-305 / 338…439 | Green tank and burger window by the east entry. |
| T4 | T | Shift Row | 轮班街 | -585…-440 / 403…492 | Workers’ stoops facing Main. |
| T5 | T | First Light | 晨光里 | -440…-305 / 439…492 | Motel court with a breezeway to the sea. |
| B1 | B | Porch End | 廊屋角 | -156…-110 / 466…512 | Front steps over shallow water. |
| B2 | B | Skiff End | 舢板角 | -110…-64 / 466…512 | Slips and a shared landing. |
| G1 | G | Forum Steps | 会堂台阶 | -1060…-880 / -290…-150 | Convention hall and the mainland bridge ramp. |
| G2 | G | Central Basin | 中央港池 | -880…-640 / -290…-150 | Train platforms and the liner walk. |
| W1 | W | Fairway North | 北球道 | -1440…-1170 / -170…0 | School field and short golf greens. |
| W2 | W | Pool Courts | 泳池街坊 | -1440…-1170 / 0…170 | Strip shops and houses around shared pools. |
| E1 | E | Shell Club | 海螺湾 | 880…1110 / 510…970 | Ferry steps, cabanas and sheltered sand. |
| E2 | E | Cinder Rim | 熔岩脊 | 1110…1340 / 510…970 | Cliff trail and wildlife lagoon. |
| F1 | F | Bond Yards | 保税货场 | -1300…-1120 / -1290…-1060 | Bonded sheds and towpath loading courts. |
| F2 | F | Bridge Market | 桥头集 | -1120…-900 / -1290…-1060 | Main street stalls and bridge plaza. |
| A1 | A | Hangar Row | 机库街 | -1820…-1340 / -1330…-1270 | School sheds and repair apron. |
| A2 | A | Wind Strip | 风标跑道 | -1820…-1340 / -1270…-1170 | Short runway and threshold markers. |
| D1 | D | Mill Bank | 磨坊岸 | -900…-670 / -1600…-1060 | Canal sheds and an uphill towpath. |
| D2 | D | Spoon Marsh | 匙湾湿地 | -670…-330 / -1600…-1060 | Split channels and a bird hide. |
| D3 | D | Salt Stairs | 盐阶埠 | -330…60 / -1600…-1060 | Ferry steps on the opposite bank. |
| R1 | R | Switchyard Hill | 车场岭 | 60…880 / -1600…-700 | Ridge coach road and a picnic saddle. |
| R2 | R | Rain Cape | 听雨岬 | 880…2000 / -1600…-700 | Trail end above a surf beach. |
| H1 | H | Grass Bench | 草坡台地 | -2000…-1340 / -1600…-1060 | Grass shoulders and a strip of coastal heath. |
| H2 | H | Freight Cut | 货运山口 | -1340…-900 / -1600…-1060 | Inland bypass, river road and airport link. |

### Registry payload

```json
{"districts":[
  {"region":"Crown","district":"old","id":"O","name":"Old Town","zh":"老城区","bounds":[-482,303,-150,253],"phase":1},
  {"region":"Crown","district":"key","id":"K","name":"Solano Key","zh":"索拉诺岛","bounds":[-1080,-480,-150,239],"phase":1},
  {"region":"Crown","district":"palisade","id":"P","name":"Palisade Heights","zh":"崖岸高地","bounds":[297,832,-162,182],"phase":1},
  {"region":"Reeds","district":"park","id":"S","name":"Sawgrass Key","zh":"锯草岛","bounds":[-1080,-740,147,537],"phase":1},
  {"region":"Reeds","district":"lantern","id":"L","name":"Lantern Causeway","zh":"灯湾长堤","bounds":[-900,530,120,465],"phase":1},
  {"region":"Reeds","district":"tidewell","id":"T","name":"Tidewell Key","zh":"潮井岛","bounds":[-585,-305,338,492],"phase":2},
  {"region":"Reeds","district":"shell","id":"B","name":"Seashell Row","zh":"贝壳里","bounds":[-156,-64,466,512],"phase":2},
  {"region":"Crown","district":"landing","id":"G","name":"Glasswater Landing","zh":"琉璃湾埠","bounds":[-1060,-640,-290,-150],"phase":3},
  {"region":"Crown","district":"lantana","id":"W","name":"Lantana Shores","zh":"五色梅岸","bounds":[-1440,-1170,-170,170],"phase":3},
  {"region":"Outer","district":"ember","id":"E","name":"Ember Isle","zh":"余烬岛","bounds":[880,1340,510,970],"phase":3},
  {"region":"Sound","district":"farshore","id":"F","name":"Farshore","zh":"远岸镇","bounds":[-1300,-900,-1290,-1060],"phase":4},
  {"region":"Sound","district":"airfield","id":"A","name":"Farshore Airfield","zh":"远岸机场","bounds":[-1820,-1340,-1330,-1170],"phase":4},
  {"region":"Sound","district":"delta","id":"D","name":"Silt River","zh":"泥沙河","bounds":[-900,60,-1600,-1060],"phase":4},
  {"region":"Sound","district":"ridge","id":"R","name":"Rainback Range","zh":"雨脊山","bounds":[60,2000,-1600,-700],"phase":4},
  {"region":"Sound","district":"heath","id":"H","name":"Kite Heath","zh":"纸鸢荒原","bounds":[-2000,-900,-1600,-1060],"phase":4}
],"neighbourhoods":[
  {"district":"old","id":"O1","name":"Back Bay","zh":"后湾","bounds":[-300,300,-150,-62]},
  {"district":"old","id":"O2","name":"Midtown","zh":"中城区","bounds":[-300,300,-62,4]},
  {"district":"old","id":"O3","name":"Deco Row","zh":"装饰艺术街","bounds":[-300,300,4,44]},
  {"district":"old","id":"O4","name":"Lumina Boulevard","zh":"流光大道","bounds":[-300,300,44,62]},
  {"district":"old","id":"O5","name":"The Promenade","zh":"海滨步道","bounds":[-300,300,62,78]},
  {"district":"old","id":"O6","name":"Coral Beach","zh":"珊瑚海滩","bounds":[-300,300,78,150]},
  {"district":"old","id":"O7","name":"Driftwood Pier","zh":"浮木栈桥","bounds":[31,49,150,253]},
  {"district":"old","id":"O8","name":"Starlight Pier","zh":"星光栈桥","bounds":[247,297,103,217]},
  {"district":"old","id":"O9","name":"Halcyon Causeway","zh":"晴湾跨海堤道","bounds":[-482,-298,42,64]},
  {"district":"key","id":"K1","name":"Moonlite","zh":"月光旅馆区","bounds":[-1080,-1000,-150,-52]},
  {"district":"key","id":"K2","name":"Sunbowl","zh":"日轮体育场","bounds":[-1000,-706,-150,-52]},
  {"district":"key","id":"K3","name":"Glasswater","zh":"琉璃湾商区","bounds":[-706,-480,-150,44]},
  {"district":"key","id":"K4","name":"Mango Grove","zh":"芒果林区","bounds":[-1080,-880,-52,44]},
  {"district":"key","id":"K5","name":"Fernwood Park","zh":"蕨林公园","bounds":[-880,-706,-52,44]},
  {"district":"key","id":"K6","name":"Halcyon Avenue","zh":"晴湾大道","bounds":[-1080,-480,44,62]},
  {"district":"key","id":"K7","name":"Galleria","zh":"海沫商场区","bounds":[-706,-560,62,150]},
  {"district":"key","id":"K8","name":"Hotel Row","zh":"酒店街","bounds":[-560,-480,62,150]},
  {"district":"key","id":"K9","name":"Tradewind Docks","zh":"信风港区","bounds":[-1080,-890,62,150]},
  {"district":"key","id":"K10","name":"Starboard Marina","zh":"右舷码头","bounds":[-890,-706,62,239]},
  {"district":"palisade","id":"P1","name":"Lumina East Viaduct","zh":"流光东高架","bounds":[297,463,41,65]},
  {"district":"palisade","id":"P2","name":"Wave 86 Summit","zh":"86电波峰","bounds":[685,832,-162,12]},
  {"district":"palisade","id":"P3","name":"Starlite Drive-In","zh":"星幕汽车影院","bounds":[550,632,6,74]},
  {"district":"palisade","id":"P4","name":"Cascada Villas","zh":"飞瀑别墅区","bounds":[555,832,98,182]},
  {"district":"palisade","id":"P5","name":"South Cove","zh":"南湾","bounds":[448,555,120,182]},
  {"district":"palisade","id":"P6","name":"Switchbacks","zh":"回头弯","bounds":[492,672,-162,84]},
  {"district":"palisade","id":"P7","name":"Picnic Ledge","zh":"野餐台地","bounds":[448,832,-162,6]},
  {"district":"palisade","id":"P8","name":"Summit Gardens","zh":"峰顶花园","bounds":[448,832,6,182]},
  {"district":"park","id":"S1","name":"Sawgrass Trestle","zh":"锯草木桥","bounds":[-887,-873,147,283]},
  {"district":"park","id":"S2","name":"Park Entrance","zh":"公园入口","bounds":[-940,-840,245,340]},
  {"district":"park","id":"S3","name":"Cypress Boardwalk","zh":"柏树林栈道","bounds":[-1048,-927,286,407]},
  {"district":"park","id":"S4","name":"Ranger Outpost","zh":"护林站","bounds":[-940,-818,245,400]},
  {"district":"park","id":"S5","name":"Mangrove Channel","zh":"红树水道","bounds":[-1080,-972,400,470]},
  {"district":"park","id":"S6","name":"Crystal Springs","zh":"水晶泉","bounds":[-1028,-980,452,500]},
  {"district":"park","id":"S7","name":"Pelican Sandbar","zh":"鹈鹕沙洲","bounds":[-900,-768,514,537]},
  {"district":"park","id":"S8","name":"Sawgrass Flats","zh":"锯草浅滩","bounds":[-1055,-765,270,512]},
  {"district":"park","id":"S9","name":"Sawgrass Bay","zh":"锯草湾","bounds":[-1080,-740,245,537]},
  {"district":"lantern","id":"L1","name":"Toll Court","zh":"收费亭广场","bounds":[442,522,289,324]},
  {"district":"lantern","id":"L2","name":"Lookout Point","zh":"望潮角","bounds":[442,522,324,359]},
  {"district":"lantern","id":"L3","name":"Lantern Arch","zh":"灯湾拱桥","bounds":[333,445,328,406]},
  {"district":"lantern","id":"L4","name":"Driftwood Bascule","zh":"浮木开合桥","bounds":[-12,92,422,458]},
  {"district":"lantern","id":"L5","name":"Lagoon Bascule","zh":"潟湖开合桥","bounds":[-704,-596,330,390]},
  {"district":"lantern","id":"L6","name":"Sawgrass East Gate","zh":"锯草东门","bounds":[-819,-711,280,340]},
  {"district":"lantern","id":"L7","name":"Lantern Causeway","zh":"灯湾长堤","bounds":[-900,530,120,465]},
  {"district":"tidewell","id":"T1","name":"Slipway Reach","zh":"船台湾","bounds":[-585,-504,338,403]},
  {"district":"tidewell","id":"T2","name":"Auction Quay","zh":"拍卖码头","bounds":[-504,-440,338,403]},
  {"district":"tidewell","id":"T3","name":"Tank Square","zh":"水塔广场","bounds":[-440,-305,338,439]},
  {"district":"tidewell","id":"T4","name":"Shift Row","zh":"轮班街","bounds":[-585,-440,403,492]},
  {"district":"tidewell","id":"T5","name":"First Light","zh":"晨光里","bounds":[-440,-305,439,492]},
  {"district":"shell","id":"B1","name":"Porch End","zh":"廊屋角","bounds":[-156,-110,466,512]},
  {"district":"shell","id":"B2","name":"Skiff End","zh":"舢板角","bounds":[-110,-64,466,512]},
  {"district":"landing","id":"G1","name":"Forum Steps","zh":"会堂台阶","bounds":[-1060,-880,-290,-150]},
  {"district":"landing","id":"G2","name":"Central Basin","zh":"中央港池","bounds":[-880,-640,-290,-150]},
  {"district":"lantana","id":"W1","name":"Fairway North","zh":"北球道","bounds":[-1440,-1170,-170,0]},
  {"district":"lantana","id":"W2","name":"Pool Courts","zh":"泳池街坊","bounds":[-1440,-1170,0,170]},
  {"district":"ember","id":"E1","name":"Shell Club","zh":"海螺湾","bounds":[880,1110,510,970]},
  {"district":"ember","id":"E2","name":"Cinder Rim","zh":"熔岩脊","bounds":[1110,1340,510,970]},
  {"district":"farshore","id":"F1","name":"Bond Yards","zh":"保税货场","bounds":[-1300,-1120,-1290,-1060]},
  {"district":"farshore","id":"F2","name":"Bridge Market","zh":"桥头集","bounds":[-1120,-900,-1290,-1060]},
  {"district":"airfield","id":"A1","name":"Hangar Row","zh":"机库街","bounds":[-1820,-1340,-1330,-1270]},
  {"district":"airfield","id":"A2","name":"Wind Strip","zh":"风标跑道","bounds":[-1820,-1340,-1270,-1170]},
  {"district":"delta","id":"D1","name":"Mill Bank","zh":"磨坊岸","bounds":[-900,-670,-1600,-1060]},
  {"district":"delta","id":"D2","name":"Spoon Marsh","zh":"匙湾湿地","bounds":[-670,-330,-1600,-1060]},
  {"district":"delta","id":"D3","name":"Salt Stairs","zh":"盐阶埠","bounds":[-330,60,-1600,-1060]},
  {"district":"ridge","id":"R1","name":"Switchyard Hill","zh":"车场岭","bounds":[60,880,-1600,-700]},
  {"district":"ridge","id":"R2","name":"Rain Cape","zh":"听雨岬","bounds":[880,2000,-1600,-700]},
  {"district":"heath","id":"H1","name":"Grass Bench","zh":"草坡台地","bounds":[-2000,-1340,-1600,-1060]},
  {"district":"heath","id":"H2","name":"Freight Cut","zh":"货运山口","bounds":[-1340,-900,-1600,-1060]}
]}
```

### Finding a door

- **Street level.** At the last decision before each crossing show a shape, area name and arrow. A double notch means the city, a reed means the marsh, a curl means the outer sea and a stepped line means upriver. Repeat the same small mark on the *far* kerb. On Back Bay's 591 dark rear-path samples from I-007, start with painted arrows and two pools at the returns to x −100 and 0. Leave the six open parcels open. Reuse poles and the lamp map. Turn an arrow towards the water at the O5 boardwalk mouths.
- **Map and HUD.** Replace duplicate entries from `bigmap.AREAS` and `LINK_LABELS` with language-aware anchors. At k < 0.8 show districts, road connections and water. At 0.8–1.6 show the selected address and major areas. Above 1.6 offer all local names with collision rejection, giving objectives, doors and ferry stops priority. Put narrow strips on leader lines. Keep a searchable alias list, click/tap or keyboard focus to see the same card, and pin the reachable entry. Change the HUD after 4 m inside or 0.7 s of stable membership. Debug and jobs resolve immediately.
- **Proposed query.** `debug.where(x?,z?,{surface?,phase?,lang?})` defaults to the current actor and active phase. Inside a room use its outdoor door. Query the spatial index and apply §3, then choose the nearest enabled landmark anchor by planar metres with stable id as tie-breaker. Include existing landmarks and both anchors for 02. Return distance, compass bearing, nearest accessible door by mode, and build readiness separately. A nearest bearing across water is never a walking route. At phase 2 with 01 active and the actor on the tip, expect `{region:"Crown",district:"old",neighbourhood:"O6",name:"Coral Beach",zh:"珊瑚海滩",place:"Tide Knot",nearest:{id:"01",m:0,bearing:null},surface:"deck",ready:true}`. Probe (40,200) → O7, (272,125) → O8, (−790,211) → K10, (−1004,476) → S6, (494,304) → L1, (−390,53) → O9 on deck and water below. Test ±0.1 m at cuts, exits from interiors, unloaded districts and both languages.
- **Mission copy.** Store ids and approach modes with the objective. “BACK BAY · FOLLOW THE PINK ARROWS TO CORAL BEACH” / “后湾 · 沿粉色箭头去珊瑚海滩”. Later, “AUCTION QUAY · GET THE ICE TO FIRST LIGHT BEFORE IT BECOMES WATER” / “拍卖码头 · 趁冰还没化，送到晨光里”. Show the district too on first entry or when a name repeats.

## 4 · Getting around

**Roads.** The four-lane Grand Axis runs along z 53 from W2 via Halcyon Avenue, O9, Lumina and P1. Keep its gates, median and every story point. Target 22 m/s in town and 28 on open spans. The future north trunk follows Dockside to (−880,−290), bends via (−925,−660) to (−985,−1060), then splits for the airfield and the upriver crossing near (−585,−1430). Separate slow users on the new mainland crossing. Keep city frontages on side streets. Low-speed loops, short delivery courts and stairs do the final block.

**The southern circuit.** From P5 take Lantern via the diner, arch and Driftwood lift, cross Tidewell Main and Lagoon to the East Gate. End at Park Road, with the existing short turn back to the Trestle. No new road across the reserve. Preserve the two lifts, horn, barrier signals and 8–25° stunt window. Keep A11's two stops east of the fill, clear of the Seashell turn at (−100,445). Spur reserve from (−318,53) via (−318,165) to (−400,345), then Market Road. The D-007 east ice counter at x −330…−306, z 69…74 sits **on that alignment**. Test a departure nearer x −343 between the counter and the channel, or move the counter before locking the pier line. No fixed piles near (−339,246), (−470,252), the race point (−420,82) or the fender throat. Check tall vessels and T-042 swim exits before choosing arch or lift.

**Water.** Separate passenger services from ambient boats. Use Starboard → Tide Knot → Driftwood → South Cove as a request-stop taxi spine inside the causeway. Reserve an outside tie-up at each stop, keeping rental slots, ladders and race rings open. The east leg must cross the first Lantern deck, which has no marked boat arch. End the initial taxi at Driftwood. Survey a detour through Lantern Arch and back up the outside to South Cove before selling through trips. Run the independent island ferry from (540,176) *east* of Lantern via (700,470) to the west beach at Ember. In the north add a liner from G2 to North Quay in the evening, plus a daytime market crossing to F2. D-006 sends sailB around the southern edge via z 530…598. Preserve sailA north limit z 282, fishing traffic west of K and the main shipping lane. The new west bridge crosses the fisher loop near x −1160. Raise its central bay or reroute before opening W. These are service diagrams. Check swept hull, draft, vertical clearance, moving leaves and boarding against the boat grid in both directions.

**On foot and rail.** Tie the Back Bay route, North Quay, beach stripe and pier loops together via side streets. Retain gaps between stalls and a clear return path. Keep D-003's six-stop elevated Glideway reservation from Lantana via Mango Grove, Fernwood and Glasswater to Pylon Junction with a branch up Marina Street to Solano Central. Budget around 15 m/s running speed. Keep z 36…44 clear at the knit. Test a one-stop shuttle and the camera under the beams before committing to all six. Leave the headland incline as an option. The Grand Stair already offers the downhill route.

| Player's time | Example itinerary | Assumptions including stops |
|---|---|---|
| 1 minute | Skate from (−172,78) along the beach walk, take the long arm to the tip, return on the short arm to the fork. | 72 + 46 + 95 + 59 = 272 m at a planning 5.5 m/s plus 10 s for turns and a photo. |
| 3 minutes | Drive the old west gate to South Cove, follow Lantern to Park Road, then turn north over the Trestle to Halcyon Avenue. | About 0.91 km at 20 m/s, 1.59 km at 24 and 0.26 km at 12, leaving 46 s for junctions and a lift. A second opening can overrun. |
| 10 minutes | Start at the Spire, collect a market order in Farshore, catch a boat to Central, ride to Pylon and take the spur to the auction. | Drive 1.55 km at 17 m/s, walk 350 m at 3.5, boat 0.85 km at 14, train 0.7 km at 15, drive 0.45 km at 14. About 331 s moving plus 269 s for transfers, browsing and delivery. |

## 5 · Twelve landmarks to navigate by

Anchor coordinates are for design and map lookup. A view is a proposed camera test in clear weather. Sizes are width × depth × height above local ground in metres unless stated. H means the visible 2.11 m courier on skates. Cost is an estimated maximum **increment** in nearby colour passes, calls / triangles, including merged light strips. Check shadows and overlapping approaches separately. Use a shared far batch with two to six boxes per silhouette and no per-site far call. Leave doors at least 2.6 m clear pending D-005.

| ID · name / place | Form, size and reason for the site | What leads you there, after dark and in play | Calls / tris |
|---|---|---|---|
| 01 · Tide Knot / 潮结环栈桥 · O6 (−178,250) | Low kinked ring off the west boardwalk. 47 × 54 loop, 4 m clear deck (1.9 H wide), 1.2 m rail. Balances the wheel on the east sand. | From O5 at x −172 the split opens ahead. From a boat at (−180,280) two pink and mint rails converge on the taxi float. Fish, take a photo or time both arms. Links K10 and P5. | 3 / 8,600 |
| 02 · Half Past / 对时双楼 · O9 (−437,26) and (−344,26) | Two hotel corner clocks, only complete when viewed across water. 22 × 20 × 36 and 20 × 20 × 30 (17/14 H). Use D-007's two noses. | Approach along the Grand Axis or sail north at x −390. Cool and peach quarter dials meet visually above the fenders. Frame the Spire between them for a timed postcard. | 1 / 2,400 within T-037 |
| 03 · Orchard Exchange / 果园交换站 · K4 (−1050,4) | Folded fruit-tray roof over a neighbourhood parcel hall, 22 × 18 × 9 (4.3 H). Use I-005's bare west lawn. Keep the east one for the displaced house. | From Mango Grove at z 4 see the slotted crown over fences. Amber crate marks face W2 across the gap. Trade delivery slips for a garden route. Test access around the house fronts. | 2 / 3,600 |
| 04 · Sunset Fold / 折光牌楼 · O1 (−49,−111) | Two freestanding folded fins share the billboard footing, 12 × 3 × 11 (5.2 H). Leave the signed vacant lot, fence and payphone open. | From the rear walk at z −136 the two halves point to the x 0 return. A pink edge becomes a yellow arrow on approach from Back Avenue 2. Find the phone on a night delivery. | 1 / 920 |
| 05 · Sky Comb / 梳云廊 · P7 (620,−45) | Five unequal limestone ribs over a 10 × 26 × 8 shade walk (3.8 H). Replace edge hedging, keep picnic centre (592,−32) and screen views. | From the viaduct test the roof against the ridge. From the uphill bend look back between ribs to Old Town. Warm recessed feet mark five album positions. | 2 / 2,800 |
| 06 · Shift Glass / 换班镜台 · L2 (462,342) | A pair of offset tinted view frames on the existing lookout, 6 × 3 × 5 (2.4 H). Keep the diner apron clear. | Westbound drivers see two violet ticks after the diner. Look west-southwest to catch the moving leaves between them. Pick the right lift for a photo job. Links P5 and T3. | 1 / 1,100 |
| 07 · Reed Organ / 苇笛望台 · S3 (−1000,318) | A tapered louvre screen around the existing observation platform, 5 × 4, top ≤17 m (8 H overall). No taller tower or new trail. | From the Trestle test three gaps against the trees. At dusk one amber underside line leads to two sight slots for wildlife photographs. No light on nests. | 1 / 1,500 |
| 08 · Ice Chord / 冰市双弦 · T2 (−478,368) | Twin auction teeth and a half-lit loading edge, 42 × 28 × 11 (5.2 H). The missing third bay is the repair inlet. Retain the tank at (−356,387). | From Starboard's south approach line up the dark opening west of two dawn strips. From Main follow shutter ticks to collect ice for O3. | 2 / 4,800 within TW |
| 09 · Transfer Fan / 扇面车站 · G2 (−712,−215) | Three shallow roof blades splay toward water over the rail and ferry change, 76 × 42 × 15 (7.1 H). Low in front of the CBD. | Inbound from Farshore bridge see three cyan under-edges narrow into the train stair. Find the last liner by the one lit blade and carry a parcel across. | 3 / 9,200 |
| 10 · Wind Ledger / 风页市集 · F2 (−1055,−1100) | Offset market decks threaded with wind vanes, 52 × 34 × 18 (8.5 H). Bridges the town's high and low streets. | At the north bridgehead count copper vanes against the hillside. Soft numerals on stair risers lead to the dawn shift desk and a roof shot back to Solano. | 3 / 7,600 |
| 11 · Silt Harp / 沙汊弦架 · D1 (−720,−1220) | A retired pulley rack turned into a dry overlook, 16 × 6 × 12 (5.7 H). Set back from the west channel and the freight road. | From a skiff in the fork, hanging rods mark the towpath to F1. A hooded gold stripe ends before the reed bed. Match a tide mark to a market receipt. | 2 / 2,200 |
| 12 · Twin Wake / 双浪候船亭 · E1 (956,711) | Two opposing scoops over a sand waiting court, 18 × 10 × 7 (3.3 H). Inland of the ferry steps, away from the lagoon. | On the last approach from P5 the scoops line up with the berth. Two shielded blue seams point back to the return boat. Deliver a picnic and walk out to photograph the surf. | 2 / 3,400 |

![Jetty plan and night massing showing the two lengths, rail colours, open water and outer float](D-008-img/04-knot.jpg)

**Stake 01 from shore.** Extend the walking line from (−172,108) over sand with a flush painted approach, respecting the boardwalk exclusion. Start the structural stem at (−172,150). After 46 m split at (−172,196). West via (−195,204), (−210,227), (−201,244) to (−178,250) is about 95 m. East via (−163,218) is 59 m. Rejoin before a separate 14 m float at z 254. Widen the tip locally for the waiting line, keep a continuous shielded light on both balustrades and a clear centre lane. Use separate fishing bays, a dry viewing slit, step-free transitions and outer and inner exit ladders. No swim enclosure, net, gated water or change to the 150/205 m current and swim limits. The tip is only 100 m beyond the beach. Leave the buoy strip x −140…−20 and the reef bell (−110,210) alone. Span the edge of the mound centred at (−150,232) without piles. Check the second mound at (−212,190), sand props, swell, boat turning, swimming underneath, rescue exits and race checkpoint approaches. Hold taxi use until a boat can approach safely. Start with a solo skate line, away from queues, with pedestrians and animals protected.

**Make a chain by travel.** Repeat the two-colour handrail around the *landward* taxi courts at Starboard and South Cove. The three loops meet by water. A continuous pier would cross rentals, both sailing approaches and the race. Keep the open fetch and the boat ride.

![Massing study of the two clock corners and the ice market with a courier scale figure](D-008-img/05-sections.jpg)

**Distance test.** I-007 and I-008 found one-step exchanges for Old Town and Solano at 380/420 m and Sawgrass at 300/330 m, scaled by VIEW.far. Keep those distances and hysteresis. Match far window tint, roof cuts and tree-line height, then borrow Palisade's fade. Test approaching and retreating with sun, rain, fog and 22:00 lights. Use (−630,−531→−529), (−464→−466,350), and the south of O at z 641→639. Keep shape cues visible without halos. Every new walkable top needs its own surface and every pole a traversal check. Resolve I-007's Driftwood start and Starlight threshold and I-008's wall lamps, pond and bandstand before routing new activities through them. Keep Sunbowl's dark jump approach open for its lighting repair.

## 6 · Releases the lead can split onto the board

Candidate ids only. A dash leaves a branch unassigned. File paths in braces expand literally. Existing TW, A11 and T tasks keep their owners and scopes. Split large rows into disjoint model and wiring claims per site before parallel work. Never overlap the shared map, layout or boot files.

| ID | Task | Owner agent | Status | Branch | Files claimed | Notes |
|---|---|---|---|---|---|---|
| UP-01 | 1 · Sign Back Bay → beach on the map, correct dock labels and add bilingual focus cards | codex sol | todo | — | src/ui/bigmap.js, src/i18n/{zh.js,strings.en.json}, tests/bigmaptest.py | Use existing anchors first. Ship keyboard/touch and the five district labels immediately. |
| UP-02 | 1 · Paint the two return arrows and crossing pools | codex sol | todo | — | src/world/{city,streetscape}.js, tests/addresswalk.py | After UP-01. Compare z −136 and the turn to O5 by night. No new solid, save or builder. |
| UP-03 | 2 · Freeze masks, ids, crossing ownership and transition fixtures | codex astra | blocked | — | src/world/{region,addresses}.js, tests/addressbounds.py | Agree the schema with T-054 first. Land after T-039 and T-054. Keep T-054 visually neutral. |
| UP-04 | 2 · Wire zone names, debug.where, HUD, mission tokens and map | codex sol | blocked | — | src/world/layout.js, src/app/debug.js, src/ui/{hud,bigmap}.js, src/game/missions.js, src/i18n/{zh.js,strings.en.json}, tests/wheretest.py | UP-03. Keep location data independent of loaded detail. Refresh extractor. |
| UP-05 | 2 · Match silhouettes and test approach fades | codex sol | blocked | — | src/world/{districts,horizon,parkWorld}.js, tests/viewperf.py | After T-054. No extra far passes. |
| UP-06 | 2 · Survey ring, protected routes and revised Pylon junction | codex astra | todo | — | docs/reviews/UP-06-water.md | Resolve ice counter, mounds, taxi clearance and swim exits with T-042 and T-037. |
| UP-07 | 2 · Build ring kit and small landmarks 03–07 in separate lots | antigravity | blocked | — | src/world/{knotModels,coastMarks}.js | D-005, UP-06. 02 belongs in T-037 after TW8 and 08 in TW2. Avoid double budgets. |
| UP-08 | 2 · Open the walkable ring, then one landmark at a time | codex sol | blocked | — | src/world/{knot,layout,sea,city,keyCity,palisadeWorld,parkWorld,lanternCauseway}.js, src/player/swim.js, src/game/nav.js, tests/knottest.py | UP-07. Deck, walls, exits, place pins and a timed line. No passenger boat yet. |
| UP-09 | 2 · Deliver the spur and two small waterfront stops | codex astra | blocked | — | src/world/{spur,shell,northQuay,links,layout}.js, src/game/nav.js, tests/spurtest.py | T-042, TW8, T-037, UP-06. Reuse current kit for first landings. No persistent home purchase. |
| UP-10 | 2 · Run south taxi and North Quay evening boat | codex sol | blocked | — | src/vehicles/{boats,boatmodels}.js, src/game/watertaxi.js, src/ui/bigmap.js, tests/watertest.py | After berth proofs. Allow skip and return without a vehicle. |
| UP-11 | 3 · Tile ground, routing and light data, reserve transit corridors | codex astra | blocked | — | src/world/{region,tiles}.js, src/game/nav.js, src/ui/{hud,bigmap}.js, tests/tiletest.py | T-040 before phase 3. Prove boat detours before fill. |
| UP-12 | 3 · Central fan, suburb courts, island shelters, rail kit | antigravity | blocked | — | src/world/{landingModels,lantanaModels,emberModels,glideModels}.js | UP-11 and scale kit. One district per claim. |
| UP-13 | 3 · Open Landing, west link and Ember ferry in order | codex sol | blocked | — | src/world/{landing,lantana,ember,landingWorld,lantanaWorld,emberWorld,horizon,region}.js, src/vehicles/boatmodels.js, tests/outertest.py | UP-12. Each release requires a way back. Replace horizon doubles. |
| UP-14 | 3 · Pilot one Glideway hop, then extend if accepted | codex sol | blocked | — | src/world/glide.js, src/game/transit.js, src/ui/bigmap.js, tests/transittest.py | UP-13. Keyboard and touch parity, stops safe through eviction. |
| UP-15 | 4 · Mainland masks, crossing, clamp, river and eviction tour | codex astra | blocked | — | src/world/{sound,region,layout,sea,horizon}.js, src/game/nav.js, tests/soundtour.py | T-041 and device memory gate first. Demonstrate pinned arrivals and regeneration. |
| UP-16 | 4 · Wind market, mill hide, bridge and airfield kit | antigravity | blocked | — | src/world/{farshoreModels,riverModels,fieldModels}.js | UP-15. Build reusable frontage, two bespoke stops. |
| UP-17 | 4 · Open mainland market, then towpath, ridge and school road | codex sol | blocked | — | src/world/{soundWorld,farshore,airfield,delta,ridge,heath,region}.js, src/ui/bigmap.js, tests/mainlandtest.py | UP-16. Phase ends with a playable return route, no flight system required. |

**Shippable stops.** 1 is a better night walk on today's coast. 2 ends with the ring, working harbour and a second way into town, after the existing Tidewell waves and knit. 3 adds a transit interchange and destinations to either side. 4 turns the distant shore into an accessible river valley. No phase should expose a marker for a later one. The [growth plan](../archive/reviews/D-003-claude-growth-plan.md), [Tidewell waves](../archive/reviews/D-006-codex-tidewell-key.md) and [knit](../archive/reviews/D-007-codex-halcyon-knit.md) remain the source of construction order. This continues the headland chosen in [D-001](../archive/reviews/D-001-antigravity-new-district.md) and southern loop chosen in [D-002](../archive/reviews/D-002-claude-map-plan.md).

## 7 · Risks and decisions

**Measure the seams first.** Test a saved arrival on each side of every cut, fast approach by air, an active mission across an eviction, pickup on either side of a lift, a camera swap and context restore. Keep simulation, ids, parked state and collision available before visible detail. Pin both ends for missions, ferry passengers, home previews and warps. No save schema change here. Any later persistent home or transit state needs a version bump and migration. Leave ambient events disabled. No harm to pedestrians or animals. No player route requires a wildlife encounter.

**Evidence for this review.** Read the local I-005, I-007 and I-008 review branches (#81, #80 and #83). The first local build mistakenly wrote the tracked HTML. The dispatcher restored it. The redirected offline build under the worktree produced 3,266,774 bytes without a credits refresh. Playwright captured the game's full-screen map canvas at 3200 × 1280 before labels, centred on (−130,180) at 1.6 px/m. A 2000 × 800 one-metre centre grid from the world helpers supplied the boundary overlay. The world plan, extent comparison and massing sketches are separate canvas drawings. All five placement lists were empty on the current build. Final runtime source and tracked HTML delta zero bytes, implied change on Low and High 0 calls and 0 triangles. No new-model benchmark, device timings, physical route survey or visibility proof in this design pass.

### For the dispatcher

- The checked-out board still names the earlier urban-plan file. Local origin/main has the revised claim for both documents and the image directory. Keep the branch name and reconcile the two board/log commits during integration.
- **Owner and lead:** approve B as a reserve with a hard stop after phase 2 if a phone tour fails? Specify a target phone, peak memory and longest acceptable arrival hold before phase 3.
- **Lead:** settle the Pylon counter conflict before T-037 freezes frontage. Prefer shifting the junction west only if the arch, race and existing story points survive. Decide whether to carry the six-stop rail beyond its pilot.
- **Owner:** keep mixed-script place names on screen or adopt the full Chinese names with old aliases? Should the ring open first as a free promenade, or wait for passenger service? This plan assumes an earlier walking opening.

## Owner's decisions (2026-12-20, recorded by the dispatcher)

- **World size: B, 4 km × 2.8 km**, as the planning boundary, opened one shore at a time, with a hard stop after phase 2 if a phone tour fails.
- **Phones: a mid-range phone is the benchmark** (a 2–3-year-old mid-range Android or iPhone). Set its peak memory and longest arrival hold before phase 3.
- **Place names stay in English in the Chinese version** (for example SOLANO KEY), and only other text is translated. The plan's Chinese names can serve as descriptions or aliases, not as on-screen names.
- **The ring jetty (Tide Knot) opens first as a free walking promenade**; the ferry service comes later.

## Lead's decisions

Pending.
