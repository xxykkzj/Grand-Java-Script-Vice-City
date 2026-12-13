# Neon Coast: brief for Sawgrass Key content (Ranger Sunny, the photo album, phase-2 models)

> **Status (phase 2 is in the game):** Parts 1 to 3 were delivered and are used as delivered. `parkLines.js` (Part 1) and
> `parkAlbum.js` (Part 2, 20 pages plus `ALBUM_COMPLETE_REWARD`) are read by `game/park.js`; every page can be
> photographed. Two pages need more than subject + action + where + when and the game adds that itself (`NEEDS` in
> `game/park.js`: `gator_heron_ride` wants a heron standing on the gator, `raccoon_hat` the raccoon in Sunny's hat).
> The phase-2 models (Part 3, `sawgrassModels2.js`) are all placed: the mangrove tunnels, Crystal Springs (with
> `springRocks` culled by distance: it is over the per-piece budget in total), Pelican Sandbar, the dolphins, turtles,
> crabs, ibises and mullet (`actors/parkfauna.js`), the park kayak rental, and the signs, map board, picnic tables and
> bins. Part 4 (side jobs) was not delivered and is not needed. See the README's Sawgrass Key section.

Paste this whole file to the writer/modeller (Gemini), together with `docs/MODEL_BRIEF.md` (model conventions) and `docs/SCRIPT_BRIEF.md` (story rules and job format). Deliver each part as its own file on a branch (e.g. `park-content`). The game code is being built separately, so **don't edit any other file**.

## The park in one paragraph

**Sawgrass Key National Park** is a third island next to Solano Key, linked by a low wooden trestle bridge and reachable by boat, helicopter or the new fan-driven **airboat**. It's the 1980s coast's wild side: golden-green sawgrass flats with channels and mudbanks, mangrove tunnels, a raised cypress boardwalk with a firewatch tower and a retro wooden **Ranger Outpost**, a clear turquoise spring, and a white sandbar with tidal pools. Wildlife:
- alligators that slide into the water when startled
- roseate spoonbills and herons
- brown pelicans that dive for fish
- manatees in the mangrove channels
- raccoons raiding picnic bins
- a rare panther seen only at dusk
- dolphins in open water

Everything is friendly: nothing hurts anyone, and the player scaring animals is gently discouraged, while photographing them is rewarded.

## Part 1: Ranger Sunny (file `src/game/parkLines.js`)

Ranger **Sunny** (speaker key `SUNNY`) runs the Ranger Outpost: khaki shorts, oversized aviator shades, a megaphone, deeply protective of the manatees, thrilled whenever Skye photographs wildlife instead of scaring it.

Deliver:

```js
export const SUNNY_LOOK = {
  hair: '…', hairColour: '…', skin: '…', shirt: '…', shorts: '…', hat: '…', extras: '…',
  personality: 'one line',
};

export const SUNNY_LINES = {
  greet:     [ /* 8 short counter lines when Skye walks into the outpost */ ],
  photoGood: [ /* 8 reactions when Skye shows a new album photo */ ],
  scared:    [ /* 6 megaphone lines when Skye scares wildlife (buzzing gators, chasing birds) */ ],
  storm:     [ /* 3 lines during a storm */ ],
  night:     [ /* 3 lines at night (panther hints, glowing lagoon hints) */ ],
  albumDone: [ /* 3 lines when the album is complete */ ],
};
export const PARK_SIGNS = [ /* 10 short signboard texts for the park (trail names, wildlife facts, rules) */ ];
```

## Part 2: The wildlife photo album (file `src/game/parkAlbum.js`)

18–20 entries.

```js
export const ALBUM = [
  {
    id: 'spoonbill_liftoff',
    title: 'Pink Liftoff',                       // ≤ 22 characters
    subject: 'spoonbill',                        // gator | spoonbill | heron | pelican | manatee | panther | raccoon | dolphin | turtle | crab | ibis | fish
    action: 'takeoff',                           // what must be in frame: idle | takeoff | flying | dive | swim | roll | basking | sliding | leaping | feeding | silhouette | group
    where: 'flats',                              // flats | mangroves | boardwalk | spring | sandbar | bay | outpost
    when: 'sunset',                              // any | day | sunrise | sunset | dusk | night | storm | rain
    hint: 'Spoonbills lift off when an airboat passes… slowly.',   // ≤ 70 characters, for the album page
    note: 'A short, fun field-guide fact or joke, 1–2 sentences.',
    reward: { cash: 300 } /* or { outfit: '…' } | { filter: 'vhs' } | { badge: '…' } */,
    rarity: 1,                                   // 1 common … 3 rare
  },
];
```

How the game reads it (game/park.js): any number of entries; `where` and `when` may also be `'any'`; an optional
`ALBUM_COMPLETE_REWARD` (same shape as a page's `reward`, any of the keys together) is paid on top of the Honorary
Ranger badge when the album is full; an outfit reward should be `'ranger'` (Ranger Jacket) or `'safari'` (Safari Shorts), the two park outfits in the game (any other outfit id is kept as a voucher badge until it exists); a `filter` reward tints the album's snapshots (`vhs`, `sepia`, `neon` and `mono` have looks, other names a generic one); a subject or action the park has no animal for yet shows as a silhouette marked "not seen on Sawgrass Key yet".

Include some rare ones: the dusk panther silhouette, a manatee barrel roll, a dolphin leap beside a boat, a pelican dive, a gator with a heron standing on it, the whole spoonbill flock at sunset, and a raccoon with a stolen ranger hat. Rewards should be fun (outfits like a ranger jacket or safari shorts, photo filters such as VHS, sepia and neon, badges); the final reward for a full album is something special.

## Part 3: Phase-2 models (file `src/world/sawgrassModels2.js`, same rules as `MODEL_BRIEF.md`)

1. `mangroveArch`: two mangrove clumps meeting overhead to form a tunnel over a 6 m-wide channel. Tileable along the channel. ≤ 700 tris.
2. `springRocks`: limestone arches and ledges for a ~30 m-wide round spring: 3 pieces (`archA`, `archB`, `ledge`), ≤ 600 tris each.
3. `sunkenLog` (≤ 120) and `springRelicChest` (≤ 200).
4. `tidePool`: a rock ring with a little water disc as its own geometry. ≤ 200.
5. `dolphin`: body / tail / flipper parts with pivots. ≤ 450.
6. `seaTurtle`: body / 4 flippers. ≤ 400.
7. `fiddlerCrab`: tiny, with one big claw. ≤ 120.
8. `ibis`: white body, curved red bill, wings with pivots. ≤ 250.
9. `mulletSchool`: one fish. ≤ 40.
10. `kayak`: with a paddle as a separate part. ≤ 250.
11. `parkSign` and `trailMapBoard`: wooden signboards with a blank face for text. ≤ 150 each.
12. `picnicTable` (≤ 150) and `parkBin` (≤ 100). The bin's lid is separate, for raccoons.

## Part 4 (optional): two park side jobs (file `src/game/parkJobs.js`)

Same format and rules as `SCRIPT_BRIEF.md`. Givers are SUNNY and one new park character. Use the park's places (`flats`, `mangroves`, `boardwalk`, `spring`, `sandbar`, `outpost`) as landmark names.
