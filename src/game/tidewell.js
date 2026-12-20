// Everyday services and the lifetime of the local wildlife batches.
import { createTidewellFauna } from '../actors/tidewellFauna.js';
import { clamp, reducedMotion, VIEW } from '../core/util.js';
import { TIDEWELL } from '../world/tidewell.js';
import { BUSY } from './playerState.js';
import { t } from '../i18n/i18n.js';

const { anchors: A, groundY } = TIDEWELL;
const at = ([x, z], y = groundY) => ({ x, y, z });
const near = (p, spot, radius) =>
  Math.abs(p.y - spot.y) < 0.9 && Math.hypot(p.x - spot.x, p.z - spot.z) < radius;
const stopped = (v) => Math.hypot(v.vx, v.vz) < 0.8 && !v.air;

export const TIDEWELL_COUNTERS = {
  twYard: { key: 'twYard', ...at(A.twYard), nz: 1, hint: 'ask about boat repairs', label: 'REPAIRS' },
  twMarket: { key: 'twMarket', ...at(A.twMarket), nz: 1, hint: 'order at the fish exchange', label: 'ORDER' },
  twCourt: {
    key: 'twCourt', ...at(A.twCourt), nz: -1, hint: 'set a wake-up call',
    get label() {
      // Keep the short English button while translating the desk service independently of the job.
      const deskLabel = t('SET WAKE-UP CALL');
      return deskLabel === 'SET WAKE-UP CALL' ? 'WAKE-UP CALL' : deskLabel;
    },
  },
  twWindow: { key: 'twWindow', ...at(A.twBurger), nz: 1, hint: 'order at the burger window', label: 'ORDER' },
};
export const DAWN_HOUR = 6.1;
export const REPAIR_PRICE = 75;
const WINDOW = TIDEWELL_COUNTERS.twWindow;
const COUNTERS = Object.values(TIDEWELL_COUNTERS);
const BERTH = at(A.twBerth, TIDEWELL.waterY);
const TANK_DOOR = at(A.tankDoor);
// The street stop clears the post and the projection of the raised floor.
const STREET_LIFT = { ...TANK_DOOR, z: TANK_DOOR.z + 1.5 };
const SEAT = { ...at(A.southWash), floorY: groundY, yaw: -Math.PI / 2, kind: 'ground' };
const HOURS = { sunset: 19.5, night: 22 };
const WAIT_RATE = (hours) => clamp(hours * 0.55, 0.3, 2.4);

export function createTidewell(game, district) {
  const { player, env, hud, audio } = game;
  const { d: world, group, dist } = district;
  const { start, hide } = district.region.cull;
  let fauna = null, wait = null;

  function fadeTo(action) {
    game.busy = BUSY.DOOR;
    game.cut.fade(true);
    setTimeout(() => {
      if (game.busy !== BUSY.DOOR) return;
      action();
      game.busy = null;
      game.cut.fade(false);
    }, reducedMotion ? 180 : 350);
  }

  function wakeAtDawn() {
    fadeTo(() => {
      if (env.tod > DAWN_HOUR) env.day++;
      env.target = env.ffRate = null;
      env.tod = DAWN_HOUR;
      hud.toast('FIRST LIGHT WAKE-UP CALL', '06:06 · THE MARKET IS WAKING UP');
      audio.pickup();
    });
  }

  function lift(up) {
    const dest = up ? world.galleryLift : STREET_LIFT;
    fadeTo(() => {
      game.places.putOutside(dest.x, dest.z, 0, dest.y);
      player.onGround = true;
      player.fallFrom = dest.y;
      hud.toast(up ? 'TIDEWELL WATER TOWER' : 'TANK SQUARE', up ? 'E BY THE LIFT TO RETURN' : 'BACK AT STREET LEVEL');
    });
  }

  const available = () => game.started && !game.busy && !game.inside && !game.cheats?.open;
  const onFoot = () => !game.vehicle && !game.boats.aboard && !game.swim.wet && player.onGround && !game.act.mode;
  const seated = () => game.act.seat === SEAT && game.act.mode === 'sit' && !game.act.rising;
  const seatNear = () => onFoot() && near(player.pos, SEAT, 2);
  function counterNear() {
    const v = game.vehicle;
    if (v) return v.kind === 'car' && stopped(v) && near(v, WINDOW, 4) ? WINDOW : null;
    if (!onFoot()) return null;
    return COUNTERS.find(q => near(player.pos, q, 2.4));
  }
  function liftNear() {
    if (!onFoot() || !world.surfaces) return null;
    if (near(player.pos, world.galleryLift, 2.4)) return 'down';
    return near(player.pos, STREET_LIFT, 2.4) ? 'up' : null;
  }
  function eAction() {
    if (!available()) return null;
    const q = counterNear();
    if (q) return q;
    const direction = liftNear();
    if (!direction) return null;
    return direction === 'up'
      ? { direction, hint: 'take the lift to the gallery', label: 'LIFT UP' }
      : { direction, hint: 'return to Tank Square', label: 'LIFT DOWN' };
  }

  function interact() {
    const action = eAction();
    if (!action) return false;
    if (action.direction) lift(action.direction === 'up');
    else game.places.useTidewellCounter(action);
    return true;
  }

  function repairNear() {
    const v = game.vehicle;
    return available() && v?.boat && !v.down && !v.off && stopped(v) && near(v, BERTH, 3.8);
  }
  function alternate() {
    if (!available()) return false;
    if (repairNear()) {
      hud.toast('TIDEWELL REPAIRS', game.boats.repairActive(REPAIR_PRICE));
      return true;
    }
    if (!seatNear()) return false;
    game.act.sit(SEAT);
    return true;
  }

  function waitFor(which) {
    if (!available() || !seated()) return false;
    env.target = HOURS[which];
    env.ffRate = WAIT_RATE;
    wait = which;
    hud.toast(which === 'sunset' ? 'WAITING FOR THE SUNSET' : 'WAITING FOR THE NIGHT', 'F / E / WASD: GET UP ANY TIME');
    audio.blip(true);
    return true;
  }
  function updateWait() {
    if (!wait) return;
    if (env.target === HOURS[wait] && seated()) return;
    const reached = env.target === null && env.ffRate === WAIT_RATE;
    if (env.ffRate === WAIT_RATE) {
      if (env.target === HOURS[wait]) env.target = null;
      env.ffRate = null;
    }
    if (reached) hud.toast(wait === 'sunset' ? 'SUNSET AT SOUTH WASH' : 'NIGHT AT SOUTH WASH', 'THE VIEW IS ON THE HOUSE');
    wait = null;
  }

  function updateFauna(dt) {
    const eye = game.camera.position;
    const distance = dist(eye.x, eye.z) / VIEW.far;
    // Keep the paused routes across the near edge of the cull. Release their
    // GPU resources once the camera has moved well outside the town.
    if (!group.parent || distance >= hide + 40) {
      if (fauna) { fauna.dispose(); fauna = null; }
      return;
    }
    if (!fauna && game.started && !game.inside && group.visible && !district.steps && distance < start) {
      fauna = createTidewellFauna(game, world);
    }
    fauna?.update(dt);
  }

  return {
    interact, alternate, wakeAtDawn, waitFor, updateWait, updateFauna, repairNear,
    get fauna() { return fauna; },
    eHint() { const action = eAction(); return action ? ['E', action.hint] : null; },
    fHint() { return available() && seatNear() ? ['F', 'sit by the wash'] : null; },
    seatedHint() {
      return seated() ? [['1', 'wait for sunset (19:30)'], ['2', 'wait for night (22:00)'], ['F / E / WASD', 'get up']] : null;
    },
    touchButtons() {
      if (!available()) return null;
      if (seated()) return [['Digit1', 'SUNSET'], ['Digit2', 'NIGHT'], ['KeyF', 'GET UP']];
      const action = eAction();
      const v = game.vehicle;
      if (action && v) return [['Space', 'DRIFT'], ['KeyE', action.label], ['KeyS', 'BRAKE'], ...game.combat.touchButtons()];
      if (!action && !seatNear()) return null;
      const buttons = game.combat.touchButtons();
      return [...buttons.slice(0, 1), ['Space', player.vault?.label || 'JUMP'],
        action ? ['KeyE', action.label] : ['KeyF', 'SIT'], ...buttons.slice(1), ...game.park.extraButtons()];
    },
  };
}
