// The on-screen key hints (ui/hud.js setHint), picked every frame from what you are doing: a menu, the arcade, the
// Starlight Wheel, a scene or a failed job, indoors, aboard, swimming, sitting or dancing, on the Solstice Terrace,
// on foot (what E would do here), or the vehicle you are in. app/loop.js calls update(v) once the game has started.
import { BUSY } from '../game/playerState.js';

export function createHints(game) {
  const { hud, places, venues, pier, boats, swim, act, spire, vehicles, player, combat, cat } = game;
  function update(v) {
    player.vault?.refreshHint();
    const jumpHint = player.vault?.label || 'jump';
    const ph = game.park && game.park.hint();
    if (ph) { hud.setHint(ph); return; }
    const dh = game.palisade && game.palisade.hint();
    if (dh) { hud.setHint(dh); return; }
    if (game.busy === BUSY.SHOP) hud.setHint(places.hint());
    else if (game.busy === BUSY.ARCADE) hud.setHint(venues.hint());
    else if (game.busy === BUSY.RIDE) hud.setHint(pier.hint());
    else if (game.busy) hud.setHint(game.busy === BUSY.CUT ? [['Space / Enter', 'next line'], ['X', 'skip scene']] : game.busy === BUSY.FAIL ? [['Enter', 'retry from checkpoint'], ['Esc', 'walk away']] : []);
    else if (game.inside) hud.setHint(places.hint());
    else if (boats.hint()) hud.setHint(boats.hint());
    else if (!v && swim.wet) hud.setHint(swim.hint());
    else if (!v && act.mode) hud.setHint(game.tidewell.seatedHint() || act.hint());
    else if (!v && spire.on) hud.setHint(spire.hint());
    else if (!v) {
      const n = vehicles.nearest(player.pos), f = game.tidewell.fHint() || act.fHint(), wh = combat.hints(), pu = pier.nearUse(), ch = cat.hint() || (game.cherry && game.cherry.hint()) || (game.neonYard && game.neonYard.hint()) || (game.palisade && game.palisade.eHint()) || game.tidewell.eHint(), ph = pu ? [['E', pu.hint]] : ch ? [ch] : [];
      const pk = game.park ? game.park.parkKeys() : [];
      const door = places.lifeHint();
      if (door) ph.push(door);
      hud.setHint(n && !pu && !ch ? [['E', n.ai ? `take the ${n.label} (heat!)` : n.kind === 'bike' ? `ride the ${n.label}` : `enter the ${n.label}`], ...(f ? [f] : []), ...wh, ...pk, ...(player.vault?.label ? [['Space', jumpHint]] : []), ['M', 'map'], ['V', 'camera view'], ['~ / T', 'cheat console']]
        : [...ph, ...(f ? [f] : []), ...wh, ...pk, ['WASD', 'skate'], ['Shift', 'sprint'], ['Space', jumpHint], ['Drag', 'look'], ['M', 'map'], ['V', 'camera view'], ['~ / T', 'cheat console']]);
    } else if (v.kind === 'car') hud.setHint([game.palisade?.eHint() || game.tidewell.eHint() || ['E', 'exit ' + (v.label || 'car')], ['WASD', 'drive'], ['Space', 'handbrake'], ...combat.hints(), ['M', 'map'], ['V', 'camera view']]);
    else if (v.kind === 'bike') hud.setHint([game.palisade?.eHint() || ['E', 'get off'], ['W', 'throttle (wheelie from low speed)'], ['A D', 'lean'], ['S', 'brake'], ...combat.hints(), ['V', 'camera view']]);
    else if (v.kind === 'tank') hud.setHint([['E', 'exit tank'], ['WASD', 'drive'], ['Drag', 'aim turret'], ['Click / F', 'fire'], ['V', 'camera view']]);
    else hud.setHint([['W S', 'forward / back'], ['A D', 'yaw'], ['Space', 'up'], ['C / Ctrl', 'down'], ['E', v.y - (v.floor || 0) > 0.6 ? 'land to exit' : 'exit helicopter'], ['V', 'camera view']]);
  }
  return { update };
}
