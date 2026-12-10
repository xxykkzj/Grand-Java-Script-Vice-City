# Neon Coast: brief for the arched causeway span and hero car models

Paste this whole file to Gemini, together with `docs/MODEL_BRIEF.md`, which has the model conventions, helpers and house style. Gemini writes **two self-contained JavaScript files that only build geometry and math**. Claude wires them into the game: collisions, driving height, boats, GPS, the map and tests. **Don't edit any other file.** Commit both files to a branch, for example `bridge-cars`.

## Part 1: `src/world/bridgeModels.js` (the Halcyon Causeway's new arched span)

### Context (real numbers from the game)

- The causeway is a straight road bridge running along **x** from **x = -480** (Solano Key's seawall) to **x = -300** (the old town's seawall): 180 m long. It spans **z = 44 to 62**, so it is 18 m wide from parapet to parapet, with 2 lanes each way and a parapet wall on both sides.
- Its deck is flat at about **y = 0.9** (the islands' street level). The sea is at **y = 0**.
- Today boats can't pass under it. We want a **raised arch in the middle** that boats can pass under, plus a few details.

### What to deliver

```js
// Units: metres. The span runs along local +X from x = 0 to x = L, centred on z = 0 (width W across Z).
// y = 0 is the flat causeway deck level at both ends.

export const SPAN = { L: 120, W: 18, RISE: 9.5, FLAT: 14 };
// L    = the whole arched section (it replaces the middle 120 m of the 180 m causeway)
// RISE = the deck height above the flat ends at the crown (boats need ~8.5 m of clearance under the deck)
// FLAT = a short level crown section in the middle (metres)

// The ONE function both the mesh and the game use for the road height. It must be smooth (no kinks).
// Use a cosine/eased profile, not linear ramps. 0 at x = 0 and x = L, RISE across the flat crown.
export function deckHeight(x) { /* … */ }

// The slope (dy/dx) at x, analytic, for car pitch and the camera.
export function deckSlope(x) { /* … */ }

// Geometry (vertex-coloured, same helpers and style as MODEL_BRIEF.md):
export function spanDeck() { /* the road surface following deckHeight, built from ~40 strips along X:
   asphalt colour '#2a2a33', lane markings (white dashes, double yellow centre) as slightly raised thin strips. */ }
export function spanBarriers() { /* concrete Jersey barriers along both edges, following deckHeight,
   plus a central low median with small planters. Segmented ~2 m pieces, chamfered profile, '#cfcac0'. */ }
export function spanStructure() { /* what makes it a bridge: a shallow concrete box girder or two arched
   steel ribs under the deck, piers at both ends of the boat channel standing on the sea bed (y = -6 to
   the deck), fender blocks at the piers' waterline, and art-deco pylons (one pair at each end of the
   arch, ~14 m tall, stepped, with neon fins) that make the span a landmark. Must leave a clear boat
   channel at least 40 m wide and 8.5 m high under the crown. */ }
export function spanLamps() { /* ornate double-arm street lamps every 12 m on both sides, following deckHeight */ }
export function spanGlow() { /* emissive parts only: lamp heads, pylon neon fins, red aircraft lights on
   the pylon tops, small blue nav lights marking the boat channel at the waterline */ }

// The boat channel under the span, in span-local coordinates, so Claude can open the water route:
export const CHANNEL = { x0: …, x1: …, clearance: … };
```

- **Triangle budget:** at most 12,000 for all five geometry functions combined.
- **Fit:** both ends of the deck must meet the flat causeway (y = 0, slope 0) exactly, so the seam is invisible.
- **Style:** 80s art-deco and Miami-style concrete bridge, pastel concrete, chunky and readable. No real bridge copied.

## Part 2: `src/vehicles/heroCarModels.js` (better-looking cars, close up)

Today's cars are simple box shapes, with the wheels merged into the body (see `carGeometry()` in `src/vehicles/models.js`, abridged in MODEL_BRIEF.md). We want more detailed versions for the player's car and the nearest traffic. Far-away cars keep the old cheap ones.

```js
// Each car: { body(), wheel(), wheelAt: [[x, y, z] × 4], steerFront: true, glow(), lights: { head: [[x,y,z],…], tail: [[x,y,z],…] } }
// body(): everything except the wheels. White '#ffffff' = paint (the game repaints it per car).
//         Real wheel arches (cut-outs or flared arches), bevelled/chamfered edges, a recessed windscreen and
//         side windows (dark glass '#18202e'), door lines, bumpers, mirrors, a grille, exhaust tips.
// wheel(): ONE wheel (tyre + rim + hub), its axle along X, centred at the origin, so the game can spin
//          and steer it.
// glow(): emissive parts: headlight lenses (white), tail-light bars (red), indicators (amber).
export const sedan = { … };      // the everyday 80s 4-door
export const coupe = { … };      // the convertible (open top, two seats, a sunken cockpit)
export const wedge = { … };      // an ORIGINAL 80s wedge supercar: low, sharp nose, pop-up lights
export const muscle = { … };     // a long-bonnet muscle car
export const taxi = { … };       // a boxy 80s taxi (no real livery or logos)
```

- **Triangle budget:** body ≤ 3,500 and wheel ≤ 300 for each car.
- **Sizes:** match today's cars (about 4.4 m long and 1.9 m wide for the sedan; others in proportion).
- **Originality:** no copying real car models or logos. "80s-inspired" is fine; a recognisable replica (for example of a famous Italian supercar) is not.

## Rules (both parts)

- **Code:** no external files, textures or network calls, and only the helpers from `MODEL_BRIEF.md`.
- **Header comment:** start each file with a table of every export, its size in metres and its triangle count.
- **Gemini can't run the game:** if something is ambiguous, pick the clearer, chunkier option. Claude will render every model in the model lab, check the budgets, and fit them into the world.
