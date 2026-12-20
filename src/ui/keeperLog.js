import { localText } from '../i18n/i18n.js';

const KEY = 'neon-keeper-log', LIMIT = 60, PERIOD = 360;
const TYPES = new Set(['weather', 'bridge', 'crossing', 'return', 'swimmer', 'fireworks', 'rainbow']);
const WEATHER_NOTE = {
  clear: { text: 'Clear skies. The bay has its sparkle back.' },
  cloudy: { text: 'Clouds gathering. The sea has gone silver.' },
  rain: { text: 'Rain. Water standing on the Halcyon deck.' },
  storm: { text: 'Thunder out over the bay. A good time to put the kettle on.' },
  fog: { text: 'Fog on the water. The far shore has slipped out of view.' },
};

function summary({ type, subject, cause, count, firstMinute }) {
  const alternate = firstMinute % 2;
  switch (type) {
    case 'weather': return WEATHER_NOTE[subject]?.text;
    case 'bridge':
      if (cause === 'marigold') return count === 1 ? `${subject} lifted for the Marigold.` : `${subject} lifted ${count} times for the Marigold.`;
      if (cause === 'boat') return count === 1 ? `${subject} lifted to let a boat through.` : `${subject} lifted ${count} times for boats.`;
      if (cause === 'driver') return count === 1 ? `${subject} lifted at a driver’s call.` : `${subject} lifted ${count} times at drivers’ calls.`;
      return count === 1 ? `${subject} lifted.` : `${subject} lifted ${count} times.`;
    case 'crossing': return alternate ? 'The Marigold came in from the south bay.' : 'The Marigold sailed in through Driftwood.';
    case 'return': return alternate ? 'The Marigold headed back to the south bay.' : 'The Marigold passed through Driftwood on her way south.';
    case 'swimmer': return count > 1 ? `${count} cars went into the water. Their drivers swam clear.`
      : alternate ? 'A car slipped into the bay. The driver swam clear.' : 'A car took a dip. The driver made it out into the water.';
    case 'fireworks': return alternate ? 'Fireworks over the bay. Gold reflected all the way to shore.' : 'Fireworks over the bay. The water caught every colour.';
    case 'rainbow': return alternate ? 'A rainbow came out over the coast.' : 'A ribbon of colour over the bay as the sky cleared.';
  }
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) return saved.filter((e) => e && TYPES.has(e.type) &&
      Number.isInteger(e.day) && e.day >= 1 && Number.isInteger(e.minute) && e.minute >= 0 && e.minute < 1440 &&
      Number.isInteger(e.firstMinute) && e.firstMinute >= 0 && e.firstMinute <= e.minute &&
      Number.isInteger(e.count) && e.count > 0 && typeof e.subject === 'string' && typeof e.cause === 'string' && summary(e)).slice(0, LIMIT);
  } catch { /* the log still works for this session */ }
  return [];
}

export function createKeeperLog(game, spot) {
  const { env, input, player } = game;
  const entries = load();
  let weather = null, car = null, bailed = false, bailCount = 0, rainbows = 0, shows = 0, page, contents;

  function record(type, subject = '', cause = '') {
    if (!game.started) return;
    const day = env.day || 1, minute = Math.floor(env.tod * 60);
    // A watch groups repeated lifts for the same reason, even with other notes in between.
    const repeat = type === 'bridge' || type === 'swimmer';
    const index = repeat ? entries.findIndex((e) => e.day === day && e.type === type && e.subject === subject && e.cause === cause &&
      e.minute <= minute && Math.floor(e.firstMinute / PERIOD) === Math.floor(minute / PERIOD)) : -1;
    const entry = index < 0 ? { type, subject, cause, day, minute, firstMinute: minute, count: 1 } : entries.splice(index, 1)[0];
    if (index >= 0) { entry.count++; entry.minute = minute; }
    // A restored game can be earlier than its last log entry. Keep recording order.
    entries.unshift(entry);
    if (entries.length > LIMIT) entries.length = LIMIT;
    try { localStorage.setItem(KEY, JSON.stringify(entries)); } catch { /* session only */ }
  }

  function update() {
    if (!game.started) return;
    if (weather !== null && weather !== env.weather && Object.hasOwn(WEATHER_NOTE, env.weather)) record('weather', env.weather);
    weather = env.weather;
    if (bailed && !game.vehicle && game.swim.wet && game.swim.mode === 'swim') record('swimmer');
    // Sinking drops the driver this frame; the swim system takes over on the next one.
    const bails = game.sinking.stats.bailed;
    bailed = bails > bailCount && !!car?.sink && !game.vehicle;
    bailCount = bails;
    car = game.vehicle?.kind === 'car' ? game.vehicle : null;
    if (env.bow.k > 0.02 && env.bow.alt > 2 && env.bow.alt < 41 && env.bow.shown > rainbows) {
      rainbows = env.bow.shown; record('rainbow');
    }
    const count = game.fireworks?.S.stats.shows || 0;
    if (count > shows) { shows = count; record('fireworks'); }
  }

  function near() {
    const p = player.pos;
    return game.started && !game.paused && !game.busy && !game.inside && !game.vehicle && !game.swim.wet &&
      !game.act.mode && !game.boats.aboard && Math.abs(p.y - spot.y) < 1.3 && Math.hypot(p.x - spot.x, p.z - spot.z) < 1.7;
  }

  function makePage() {
    const dialog = document.createElement('dialog');
    dialog.id = 'keeper-log';
    dialog.setAttribute('aria-labelledby', 'keeper-log-title');
    dialog.style.cssText = 'width:min(37rem, calc(100vw - 2rem));box-sizing:border-box;max-height:78dvh;padding:1.25rem;border:1px solid #9c6b4f;border-radius:6px;background:#fff0cd;color:#38271e;font:16px/1.5 Georgia,serif;box-shadow:0 10px 40px #190d10aa';
    const heading = document.createElement('h2');
    heading.id = 'keeper-log-title';
    heading.style.margin = '0 0 .5rem';
    heading.append(localText('KEEPER’S LOG'));
    const close = document.createElement('button');
    close.type = 'button';
    close.style.cssText = 'float:right;padding:.45rem .75rem;border:1px solid #805642;border-radius:4px;background:#593c31;color:#fff0cd;cursor:pointer';
    close.append(localText('CLOSE'));
    contents = document.createElement('ol');
    contents.style.cssText = 'list-style:none;margin:0;padding:0;clear:both';
    dialog.append(close, heading, contents);
    const dismiss = () => { dialog.close(); game.paused = false; input.clearKeys(); };
    close.addEventListener('click', dismiss);
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); dismiss(); });
    window.addEventListener('keydown', (e) => {
      if (!dialog.open) return;
      e.stopImmediatePropagation();
      if (e.code === 'Escape' || e.code === 'KeyE' && !e.repeat) { e.preventDefault(); dismiss(); }
    }, true);
    document.body.append(dialog);
    return dialog;
  }

  function interact() {
    if (!near()) return false;
    page ||= makePage();
    contents.replaceChildren();
    for (const entry of entries) {
      const row = document.createElement('li'), stamp = document.createElement('strong');
      const h = String(Math.floor(entry.minute / 60)).padStart(2, '0'), m = String(entry.minute % 60).padStart(2, '0');
      const clock = `${h}:${m}`;
      stamp.append(localText(`Day ${entry.day} · ${clock}`));
      row.style.cssText = 'border-top:1px solid #ceb391;padding:.45rem 0';
      row.append(stamp, document.createElement('br'), localText(summary(entry)));
      contents.appendChild(row);
    }
    if (!entries.length) {
      const row = document.createElement('li');
      row.append(localText('The keeper hasn’t written anything yet.'));
      contents.appendChild(row);
    }
    input.clearKeys();
    game.paused = true;
    page.showModal();
    return true;
  }

  return { near, interact, record, update, entries: () => entries.map((e) => ({ ...e, text: summary(e) })) };
}
