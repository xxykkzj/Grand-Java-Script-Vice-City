// The audio mix state: once a frame, what the player is doing becomes the `sound` description audio/audio.js plays
// (the engine and its revs, the boat's rush, skates, rotor, rain and where you hear it, the siren, the scene duck,
// the cat's purr, which theme plays and how loud, the water and waves at home, the club and lounge levels, fire,
// the coughing engine) and the Blue Pelican's record player (audio/music.js) is told whether to play.
// app/loop.js calls update() after everything has moved; debug.js reads `sound`.
import { nightU } from '../core/util.js';
import { THEME_OF } from '../audio/themes.js';
import { BUSY } from '../game/playerState.js';

export function createAudioMixer(game, { underCover, state }) {
  const { audio, music, vehicles, boats, player, cut, act, sea, env, cat, camera, spire, pier, homes, loose, damage } = game;
  const sound = { engine: 0, engineRev: 0, heavy: false, skate: 0, rotor: 0, rain: 0, siren: 0, duck: false, room: 0 };
  // the record player holds while a door fade is on (playerState hook: game.busy is 'door')
  let doorFade = false;
  state.onBusy(BUSY.DOOR, { enter() { doorFade = true; }, exit() { doorFade = false; } });
  function update(dt, v, speed, ctl) {
    state.update();
    sound.engine = v && v.kind !== 'heli' && !(v.boat && v.down) && !(v.spec && v.spec.kind === 'kayak') ? 1 : 0;
    // on the water: the hull rushing through it, the slap and lap of the waves (vehicles/boats.js)
    { const bs = boats.sound; sound.boat = bs.rush; sound.boatAir = bs.air; sound.roadSpeed = v && v.boat ? (v.spec.kind === 'airboat' ? Math.min(1, Math.hypot(v.vx, v.vz) / v.spec.top * 1.15) : 0) : null; }
    sound.heavy = !!v && v.kind === 'tank';
    // each type has its own engine (audio/audio.js ENGINES); the revs run up to its own top speed
    sound.engineProfile = !v ? null : v.kind === 'tank' ? 'tank' : (v.spec && v.spec.sound) || (v.kind === 'bike' ? 'comet' : 'sedan');
    sound.engineRev = v ? Math.min(Math.abs(speed) / (v.kind === 'tank' ? 13 : v.spec ? v.spec.top * (v.kind === 'bike' ? 0.69 : 1) : v.kind === 'bike' ? 40 : 44), 1) * (v.kind === 'bike' ? 1.5 : 1) : 0;
    if (v && v.boat) sound.engineRev = Math.min(1, sound.engineRev * 0.85 + Math.max(0, ctl.throttle) * 0.2 + (v.air ? 0.3 : 0));
    sound.under = sea.under;
    sound.skate = !v && player.onGround && !player.swimming && !cut.active && !act.mode ? Math.min(player.speed / 13.5, 1) : 0;
    sound.rotor = vehicles.heli ? vehicles.heli.spool * (v === vehicles.heli ? 1 : 0.35) : 0;
    // the rain you hear: the outdoor amount even indoors (muffled at the windows), and where you are
    sound.rain = env.w.rain; sound.storm = env.weather === 'storm' ? env.w.bolt : 0;
    sound.rainWhere = game.inside ? 'indoor' : v && v.kind !== 'bike' && !v.boat ? 'car' : !v && underCover(player.pos) ? 'awning' : 'out';
    sound.siren = game.siren || 0; sound.duck = cut.active; sound.purr = cat.purring && !game.inside ? cat.S.purr * Math.max(0, 1 - Math.hypot(camera.position.x - cat.sill.x, camera.position.z - cat.sill.z) / 12) : 0;
    // up on the Solstice Terrace its own theme plays, like an indoor place (it ignores the street music's auto-off)
    sound.room = !game.inside ? (spire.on ? 1 : 0) : game.inside.key === 'club' ? 2 : game.inside.key === 'lounge' ? 3 : 1;
    // Sawgrass Key: its own theme while you are in the park (it comes and goes with the distance, like the pier's)
    const pk = game.park ? game.park.music : 0;
    sound.themeK = !game.inside && !spire.on && pier.music > 0.01 ? pier.music : !game.inside && !spire.on && pk > 0.01 ? pk : 1;
    { const ho = game.inside ? homes.themeFor(game.inside.key) : undefined;
      sound.theme = !game.inside ? (spire.on ? THEME_OF.terrace : pier.music > 0.01 ? 'pier' : pk > 0.01 ? 'park' : game.sunsetCruiser ? 'rooftop' : 'street') : game.busy === BUSY.ARCADE ? 'arcadeGame' : ho !== undefined ? ho : THEME_OF[game.inside.key] || null; }
    sound.marsh = game.park && !game.inside ? game.park.marsh : 0;
    sound.water = homes.water; sound.waves = Math.max(homes.waves, game.inside ? 0 : boats.sound.lap);
    sound.night = nightU.value; sound.wanted = game.wanted;
    music.update(dt, !!game.inside && game.inside.key === 'lounge' && !doorFade && audio.musicOn, game.paused);
    sound.rec = music.rec;
    sound.club = game.inside && game.inside.key === 'club' ? game.inside.room.level.music : 1;
    sound.lounge = game.inside && game.inside.room.inLounge && game.inside.room.inLounge(player.pos.x - game.inside.room.ox) ? 1 : 0;
    sound.hum = game.inside ? 0 : loose.sound.hum; sound.spray = game.inside ? 0 : loose.sound.spray;
    sound.fire = damage.sound.fire; sound.cough = !!(v && v.cut && v.stage >= 2);
    audio.update(sound);
  }
  return { sound, update };
}
