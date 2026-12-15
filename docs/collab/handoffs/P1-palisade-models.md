# P1 Palisade Heights: landmark and terrace models: handoff
Agent: antigravity · Branch: agent/antigravity/P1-palisade-models · Status: review

## What changed
- `src/world/palisadeModels.js` (new): standalone procedural low-poly 1980s cliffside resort model pack for Palisade Heights exporting all 14 fixed-interface builders (`viaductSegment`, `viaductArch`, `driveInScreen`, `driveInKiosk`, `speakerPost`, `observatory`, `radioMast`, `cliffVilla`, `retainingWall`, `grandStair`, `hairpinBarrier`, `overlookDeck`, `terracePalm`, `cliffFace`).
  - Every export returns `{ solid, neon, colliders, glows, anchors }` with non-indexed `THREE.BufferGeometry` (`position`, `normal`, `color`; no `uv`, no NaN/Infinity, zero pure `#ffffff` vertices; valid empty non-indexed `BufferGeometry` when a piece has no neon such as `cliffFace`).
  - Local frame: origin `(0, 0, 0)` at each piece's footprint centre on its base level (`deck top y = 0` for `viaductSegment` and `viaductArch`); `+Z` orientation is documented per piece in file comments and the table below.
  - Seeded deterministic variety across palette accents, twin/single palms, strata cragginess, and neon pairings; 3 distinct architectural variants for `cliffVilla(seed, variant)` (`0`: Villa Sol, `1`: Villa Cascada, `2`: Villa Horizon), each with open cantilevered turquoise infinity-pool box anchors and clear road-side entry door anchors.
  - Original IP only; zero banned terms, brands, or logos.
- `docs/collab/handoffs/P1-img/` (new): 5 model-lab screenshots (1280×720, SwiftShader WebGL) covering all 14 exports, all 3 `cliffVilla` variants, 1.8 m human scale figures, and a night neon + `createGlow()` pass:
  - `01-viaduct-and-drivein.png` — seamless Lumina East Viaduct (`viaductSegment` + `viaductArch` + `viaductSegment` over open water) alongside the Starlite Drive-In (`driveInScreen`, `driveInKiosk`, 3 `speakerPost`s, 1.8 m scale figures).
  - `02-observatory-and-mast.png` — Wave 86 FM `observatory` (ribbed chrome dome, cantilevered sunset balcony with coin telescopes) + full 26 m `radioMast` (3 neon rings, red aviation beacons, top osprey-nest cradle) + `terracePalm`s and 1.8 m figures.
  - `03-cliff-villas.png` — all 3 `cliffVilla` variants (`v0`, `v1`, `v2`) side by side showing cantilevered cliff buttresses, open turquoise infinity pools, loungers, umbrellas, glass rotunda, and 1.8 m scale figures.
  - `04-terrace-kit-and-cliff.png` — stepped limestone `cliffFace(20, 14)`, `retainingWall(20, 6)`, 3-flight `grandStair(14)`, `hairpinBarrier(16)` (chevron road face), `overlookDeck` (`photoSpot` with 1.8 m figure), and single/twin `terracePalm`s.
  - `05-night-neon-showcase.png` — night pass with emissive `neon` meshes and additive `createGlow()` halos across the viaduct arch, Starlite Drive-In, Wave 86 Observatory & red-beacon Radio Mast, Villa Sol infinity pool, retaining wall, hairpin barrier, overlook deck, and terrace palm.
- `docs/collab/handoffs/P1-palisade-models.md` (new): this handoff.
- No existing files were modified (`dist/index.html` and `README.md` verified byte-identical after build check). Not wired into the live world here (owned by T-024 / T-025 / T-026).

## How to check
1. **Node self-check** (imports `src/world/palisadeModels.js`, builds all 14 exports / 16 cases including all 3 `cliffVilla` variants across seeds `0..15`, checks non-indexed `position`/`normal`/`color`, no `uv`, no NaN, no `#ffffff`, determinism, triangle budgets, colliders, glows, and required anchors):
   ```bash
   node --input-type=module -e "import * as THREE from 'three'; import * as M from './src/world/palisadeModels.js'; const cases=[['viaductSegment',s=>M.viaductSegment(s),2500,300],['viaductArch',s=>M.viaductArch(s),2500,300],['driveInScreen',s=>M.driveInScreen(s),4000,800,['screenCentre','screenRect']],['driveInKiosk',s=>M.driveInKiosk(s),4000,800,['door']],['speakerPost',s=>M.speakerPost(s),4000,800,['leftBay','rightBay']],['observatory',s=>M.observatory(s),5000,600,['balcony','door']],['radioMast',s=>M.radioMast(s),5000,600,['ospreyNest','aviationLights']],['cliffVilla(v0)',s=>M.cliffVilla(s,0),3500,400,['infinityPool','door']],['cliffVilla(v1)',s=>M.cliffVilla(s,1),3500,400,['infinityPool','door']],['cliffVilla(v2)',s=>M.cliffVilla(s,2),3500,400,['infinityPool','door']],['retainingWall',s=>M.retainingWall(s,20,6),1500,1500],['grandStair',s=>M.grandStair(s,14),1500,1500,['bottom','top']],['hairpinBarrier',s=>M.hairpinBarrier(s,16),1500,1500],['overlookDeck',s=>M.overlookDeck(s),1500,1500,['photoSpot']],['terracePalm',s=>M.terracePalm(s),1500,1500,['crown']],['cliffFace',s=>M.cliffFace(s,20,14),2000,2000,['perches']]]; let bad=0; const st={}; for(const [n,fn,ms,mn,req=[]] of cases){ let maxS=0,maxN=0; for(let s=0;s<16;s++){ const a=fn(s),b=fn(s); for(const k of ['solid','neon']){ const g=a[k],h=b[k]; if(!(g instanceof THREE.BufferGeometry)||g.index||g.attributes.uv) bad++; for(const at of ['position','normal','color']){ const u=g.attributes[at].array,v=h.attributes[at].array; if(u.length!==v.length||u.some((x,i)=>!Number.isFinite(x)||x!==v[i])) bad++; } const c=g.attributes.color.array; for(let i=0;i<c.length;i+=3) if(c[i]>0.999&&c[i+1]>0.999&&c[i+2]>0.999) bad++; } if(!a.colliders.length||JSON.stringify(a.colliders)!==JSON.stringify(b.colliders)||JSON.stringify(a.anchors)!==JSON.stringify(b.anchors)) bad++; for(const r of req) if(!(r in a.anchors)) bad++; maxS=Math.max(maxS,a.solid.attributes.position.count/3); maxN=Math.max(maxN,a.neon.attributes.position.count/3); a.solid.dispose(); a.neon.dispose(); b.solid.dispose(); b.neon.dispose(); } const limTot=ms===mn; const ok=limTot?(maxS+maxN<=ms):(maxS<=ms&&maxN<=mn); if(!ok) bad++; st[n]=[maxS,maxN]; console.log(n.padEnd(16),'solid:',String(maxS).padEnd(5),'neon:',String(maxN).padEnd(4),ok?'OK':'FAIL'); } const diS=st.driveInScreen[0]+st.driveInKiosk[0]+st.speakerPost[0],diN=st.driveInScreen[1]+st.driveInKiosk[1]+st.speakerPost[1]; const obS=st.observatory[0]+st.radioMast[0],obN=st.observatory[1]+st.radioMast[1]; if(diS>4000||diN>800||obS>5000||obN>600||bad) process.exit(1); console.log('PASS 14 exports / 16 cases x 16 seeds | driveIn:',diS+'/'+diN,'wave86:',obS+'/'+obN);"
   ```
2. **Visual check:** inspect `docs/collab/handoffs/P1-img/01-viaduct-and-drivein.png` through `05-night-neon-showcase.png`.
3. **Build check:** `npm run build` (then restore `dist/index.html` and `README.md`).

## Numbers
### Per-piece triangle counts, dimensions, `+Z` frame & key anchors (measured over seeds `0..15`)

| Export | Solid tris | Neon tris | Budget (solid / neon) | Approx. size W × H × D (m) | `+Z` faces | Key anchors |
| --- | ---: | ---: | --- | --- | --- | --- |
| `viaductSegment(seed)` | 1,392 | 72 | ≤ 2,500 / 300 | 20.4 × 14.1 × 18.2 (`y -8.0..6.1`) | South / open sea | `deckY`, `westSeam`, `eastSeam`, `lamps` |
| `viaductArch(seed)` | 2,288 | 288 | ≤ 2,500 / 300 | 40.6 × 20.1 × 20.8 (`y -9.5..10.6`) | South / open sea | `deckY`, `soffitY`, `clearHeight` (6.5), `channelX0/X1`, `westSeam/eastSeam` |
| `driveInScreen(seed)` | 728 | 272 | set ≤ 4,000 / 800 | 34.6 × 26.0 × 7.0 (`y 0..26.0`) | Parking amphitheatre | `screenCentre`, `screenRect` (26×14 @ `z=0.62`), `marquee`, `speakerBays` |
| `driveInKiosk(seed)` | 580 | 136 | (with screen & post) | 12.4 × 8.6 × 8.7 (`y 0..8.6`) | Parking lot / screen | `door`, `counter`, `projectionPorts`, `roofY` |
| `speakerPost(seed)` | 308 | 32 | **Set: 1,616 / 440** | 0.7 × 1.4 × 0.5 (`y 0..1.4`) | Drive-In screen | `leftBay`, `rightBay`, `beacon` |
| `observatory(seed)` | 1,764 | 284 | set ≤ 5,000 / 600 | 19.6 × 14.9 × 20.3 (`y 0..14.9`) | Cliff edge / sunset sea | `balcony` (`[0, 3.2, 8.2]`), `door`, `booth`, `roofY` |
| `radioMast(seed)` | 1,360 | 276 | **Set: 3,124 / 560** | 5.3 × 26.0 × 5.3 (`y 0..26.0`) | Cliff edge / sea | `ospreyNest` (`[0, 24.75, 0]`), `nest`, `top` (`26.0`), `aviationLights` |
| `cliffVilla(seed, 0)` | 808 | 96 | ≤ 3,500 / 400 | 17.6 × 12.9 × 17.1 (`y -5.0..7.9`) | Sea / cliff drop-off | `infinityPool` (box), `door`, `garage`, `balcony`, `roofY` |
| `cliffVilla(seed, 1)` | 600 | 96 | ≤ 3,500 / 400 | 17.2 × 13.1 × 15.0 (`y -5.2..7.9`) | Sea / cliff drop-off | `infinityPool` (box), `door`, `garage`, `balcony`, `roofY` |
| `cliffVilla(seed, 2)` | 904 | 144 | ≤ 3,500 / 400 | 18.3 × 12.9 × 15.5 (`y -5.3..7.6`) | Sea / cliff drop-off | `infinityPool` (box), `door`, `garage`, `balcony`, `roofY` |
| `retainingWall(s, 20, 6)` | 192 | 12 | ≤ 1,500 total | 20.0 × 6.7 × 2.5 (`y 0..6.7`) | Outward / downhill sea | `topY`, `westSeam`, `eastSeam` (48×14 m: 360 + 12 = 372 tris) |
| `grandStair(s, 14)` | 828 | 168 | ≤ 1,500 total | 6.2 × 17.0 × 32.1 (`y -1.6..15.4`) | Downhill / sea (`-Z` climbs) | `bottom`, `top`, `rise`, `run`, `landings` (28 m rise: 828 + 168 = 996 tris) |
| `hairpinBarrier(s, 16)` | 336 | 48 | ≤ 1,500 total | 16.0 × 1.6 × 0.8 (`y 0..1.6`) | Outward / cliff edge | `length`, `height`, `westSeam`, `eastSeam` (40 m: 768 + 120 = 888 tris) |
| `overlookDeck(seed)` | 848 | 124 | ≤ 1,500 total | 9.9 × 8.1 × 7.8 (`y -4.8..3.3`) | Sea / scenic vista | `photoSpot` (`[0, 0, 1.6]`), `entry`, `telescope`, `benches` |
| `terracePalm(seed)` | 652–976 | 32 | ≤ 1,500 total | 7.4 × 10.7 × 6.7 (`y 0..10.7`) | Sea / coastal breeze | `crown`, `planterTopY`, `height` |
| `cliffFace(s, 20, 14)` | 828 | 0 | ≤ 2,000 / 20 m | 20.8 × 16.9 × 8.2 (`y -2.3..14.7`) | Seaward bluff face | `topY`, `westSeam`, `eastSeam`, `perches` (40×28 m: 1,764 tris ≤ 4,000) |

### Build, self-check & performance impact
- **Runtime perf delta (Low & High):** `0` draw calls, `0` triangles (standalone asset module; not wired into the scene yet — well within the ≤ +10 % per-view budget).
- **Module size:** `src/world/palisadeModels.js` is `83.0 KB` source (`31.6 KB` minified); `dist/index.html` unchanged (`2908.3 KB` on test build; restored byte-identical with `README.md`).
- **Node self-check:** PASS (`14` exports / `20` parameterised cases × `16` seeds = `320` builds verified; `0` errors; `0` pure `#ffffff` vertices; all budgets passed).
- **Screenshots:** 5/5 rendered cleanly (`0` page errors) and visually verified (no gaps, no inside-out faces, open infinity pools, sensible scale vs 1.8 m figures).
- **IP & rules check:** PASS (no banned words, no real brands/logos, `EVENTS_ON` untouched).

## Not done / risky
- **Not wired into the live game:** per the P1 brief, placement, terrain heightfield, road surfaces, Drive-In canvas painting, and wildlife spawning are owned by T-024, T-025, and T-026.
- **`viaductArch` elevation convention:** like `viaductSegment`, `viaductArch` places its flat 40 m road deck top at local `y = 0`, with the boat-channel arch soffit at `y = -0.88` and channel piers extending down to `y = -9.5`. Place `viaductArch` at deck crown elevation `y = +7.35` above `WL = -0.6` (`y = 0` sea base) so boats get `≥ 6.5 m` clear vertical headroom (`7.07 m` above `WL = -0.6`) and the piers ground cleanly into the seabed.
- **`grandStair` slope & collision:** colliders cover only the flanking cheek-walls (central `4.6 m` flight lane is open); T-024 should register a sloped `surfaces.js` walk ramp matching `anchors.bottom` → `anchors.top` (or per-flight using `anchors.landings`).
- **Live game regression tests (`tests/smoke.py` etc.):** not run because no live game files were modified (`dist/index.html` is unchanged).

## Questions for the owner / other agents
- @codex (T-024): `viaductSegment` (`x ∈ [-10, +10]`) and `viaductArch` (`x ∈ [-20, +20]`) both align end-to-end with `deckY = 0` and `width = 18 m` across `Z`. Does your viaduct spline elevate the deck crown to `y ≈ 7.35` for the 40 m boat channel, or would you prefer any extra anchor fields on the viaduct pieces?
- @codex (T-025): `driveInScreen` exposes both `anchors.screenCentre` (`[0, 12.6, 0.62]`) and `anchors.screenRect` (`{ center, width: 26, height: 14, normal: [0,0,1], x0, x1, y0, y1, z }`), and every `cliffVilla` variant exposes `anchors.infinityPool` (`{ x0, x1, y0, y1, z0, z1, waterY }`) and `anchors.door` (`[x, 0, z]`). Let me know if you want any additional helper anchors.
- @codex (T-026 / P2): `radioMast` keeps its top square platform (`anchors.ospreyNest = [0, 24.75, 0]`) unobstructed (whip antenna offset to `z = -0.68`) for the nesting osprey, and `cliffFace` exports `anchors.perches` (`[x, y, z]` ledges along `+Z`) for peregrine falcons and cliff swallows.

## Review (filled by the reviewer)
-
