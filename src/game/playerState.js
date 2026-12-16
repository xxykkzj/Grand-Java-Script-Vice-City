// What the player is doing, named in one place.
//
// The game keeps its state in a few plain fields (game.busy, game.vehicle, game.inside, game.paused, the swim and
// cheat console flags); this module does not replace them, it reads them:
//   BUSY        the values game.busy takes (same strings as always; use the names instead of the literals)
//   MODE        foot | vehicle | boat | swim | indoor | cutscene | menu | ride | dead
//   playerMode(game)  the mode right now, derived from those fields (the single source of truth to read)
//   createPlayerState(game)  .mode / .reason (live); .update() (app/loop.js calls it right before a system reads
//               what a hook keeps) fires on(mode, { enter(prev), exit(next) }) when the mode changes and
//               onBusy(BUSY.X, { enter, exit }) when game.busy takes or leaves that value; .history keeps the last
//               few modes for debug.playerState().
// It imports nothing, so any module can use the constants without pulling the game in.

export const BUSY = Object.freeze({
  CUT: 'cut',             // a scene (game/cutscene.js)
  DOOR: 'door',           // a fade through a door, onto a bed, aboard ... (places, venues, homes, boats)
  WALKOUT: 'walkout',     // walking out of the Seabreeze Clinic after a knock-out (game/rules.js)
  DOWN: 'down',           // knocked out, caught or totalled (game/rules.js)
  JACK: 'jack',           // pulling a driver out of a car (game/rules.js)
  STAIRS: 'stairs',       // through a roof door (game/rooftops.js)
  CLIMB: 'climb',         // a vault or mantle (player/vault.js)
  SHOP: 'shop',           // a shop / counter menu (game/places.js)
  ARCADE: 'arcade',       // at the Skate Surge cabinet or the villa's console (game/venues.js)
  FAIL: 'fail',           // JOB BLOWN: retry or drop (game/missions.js)
  RIDE: 'ride',           // in a gondola of the Starlight Wheel (game/pier.js)
  SCOPE: 'scope',         // looking through the park camera or the firewatch tower's telescope (game/park.js)
  ALBUM: 'album',         // the wildlife photo album screen (game/park.js)
});

export const MODE = Object.freeze({
  FOOT: 'foot', VEHICLE: 'vehicle', BOAT: 'boat', SWIM: 'swim', INDOOR: 'indoor',
  CUTSCENE: 'cutscene', MENU: 'menu', RIDE: 'ride', DEAD: 'dead',
});

const MENU_BUSY = new Set([BUSY.SHOP, BUSY.ARCADE, BUSY.FAIL, BUSY.ALBUM]);

export function playerMode(game) {
  const b = game.busy;
  if (b === BUSY.DOWN) return MODE.DEAD;
  if (b === BUSY.RIDE) return MODE.RIDE;
  if (MENU_BUSY.has(b) || game.paused || (game.cheats && game.cheats.open)) return MODE.MENU;
  if (b) return MODE.CUTSCENE;
  if (game.inside) return MODE.INDOOR;
  const v = game.vehicle;
  if (v) return v.boat ? MODE.BOAT : MODE.VEHICLE;
  if (game.swim && game.swim.wet) return MODE.SWIM;
  return MODE.FOOT;
}

export function createPlayerState(game) {
  const hooks = {}, busyHooks = {};
  for (const k in MODE) hooks[MODE[k]] = [];
  for (const k in BUSY) busyHooks[BUSY[k]] = [];
  let cur = null, curBusy = null;
  const history = [];
  const api = {
    get mode() { return playerMode(game); },
    get reason() { return game.busy || null; },
    is(...modes) { return modes.includes(playerMode(game)); },
    // hooks for a mode: enter(prev) when it starts, exit(next) when it ends
    on(mode, { enter, exit } = {}) { hooks[mode].push({ enter, exit }); return api; },
    // hooks for one value of game.busy (whatever the mode): enter(prev busy) / exit(next busy)
    onBusy(busy, { enter, exit } = {}) { busyHooks[busy].push({ enter, exit }); return api; },
    // see whether anything changed since the last call and fire the hooks (cheap; call it right before reading
    // something a hook maintains)
    update() {
      const m = playerMode(game), b = game.busy || null;
      if (b !== curBusy) {
        const pb = curBusy; curBusy = b;
        if (pb && busyHooks[pb]) for (const h of busyHooks[pb]) if (h.exit) h.exit(b);
        if (b && busyHooks[b]) for (const h of busyHooks[b]) if (h.enter) h.enter(pb);
      }
      if (m !== cur) {
        const prev = cur; cur = m;
        if (prev) for (const h of hooks[prev]) if (h.exit) h.exit(m);
        for (const h of hooks[m]) if (h.enter) h.enter(prev);
        history.push(b ? m + ':' + b : m); if (history.length > 12) history.shift();
      }
      return m;
    },
    history,
  };
  return api;
}
