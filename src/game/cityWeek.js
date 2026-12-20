// The environment owns time. A sample has no history, so sleep, fast-forward
// and loading a save all cost the same as an ordinary tick.
function gathering(id, site, start, end, rain) {
  return Object.freeze({ id, site, start, end, rain });
}

// Monday first. IDs double as notice keys, with a separate wet-weather cue.
export const CALENDAR = Object.freeze([
  gathering('towelDay', 'spinwash', 6, 8, 'sortSocks'),
  gathering('crateGuesses', 'tradewind', 14, 16, 'warehouseDoor'),
  gathering('cardSwap', 'mirabel', 17, 19, 'lobby'),
  gathering('firstLight', 'exchange', 5, 7, 'coveredCounter'),
  gathering('danceStep', 'prism', 20, 23, 'coveredPairs'),
  gathering('bigCatch', 'starboard', 18, 20, 'baitDoor'),
  gathering('tasting', 'sunburst', 10, 12, 'canopy'),
]);

// Layouts without Tidewell still have a Thursday notice.
const spinOpening = gathering('spinOpening', 'spinwash', 6, 7, 'sortSocks');
const stormShelters = new Set(['sortSocks', 'lobby']);

// The public desk stays staffed overnight. The outside counters can work in
// ordinary rain, including breakfast bids under the exchange cover.
const tidewellHours = {
  twYard: { start: 6, end: 18, outdoors: true },
  twMarket: { start: 5, end: 18, outdoors: true },
  twCourt: { start: 0, end: 24 },
  twWindow: { start: 6, end: 22, outdoors: true },
};
const ferryDepartures = [6, 12, 18];

export function tidewellServiceOpen({ tod, weather }, place) {
  const hours = tidewellHours[place];
  if (!hours) return true;
  const hour = tod - Math.floor(tod / 24) * 24;
  return hour >= hours.start && hour < hours.end && !(hours.outdoors && weather === 'storm');
}

export function tidewellOfferOpen(env, job) {
  // Rudy introduces the tape at his own counter. Kit's shift determines
  // whether the Tidewell yard job is on offer there.
  return tidewellServiceOpen(env, job.id === 'tw_reels' ? 'twYard' : job.giver);
}

// Half-open game hours. The day owns the shift that starts on it, even
// when a post-midnight sample is the first one we see after a reload.
export function shiftDay({ day, hour }, start, end) {
  if (start <= end) return hour >= start && hour < end ? day : null;
  if (hour >= start) return day;
  return hour < end ? day - 1 : null;
}

// The full environment uses the shipped timetable. Bare clock samples keep
// LC1's fallback unless the caller explicitly opts into Tidewell.
export function cityWeek(env, tidewellReady = env.w != null) {
  let { day, tod } = env;
  const carry = Math.floor(tod / 24);
  day += carry;
  const hour = tod - carry * 24;
  const weekday = (day - 1) % 7;
  const notice = i => i === 3 && !tidewellReady ? spinOpening : CALENDAR[i];
  const today = notice(weekday);
  const tomorrow = notice((weekday + 1) % 7);
  const storm = env.weather === 'storm';
  const wet = storm || env.w?.rain > 0.30;
  const clock = { day, weekday, hour, today, tomorrow, wet };
  const inWindow = shiftDay(clock, today.start, today.end) === day;
  clock.window = inWindow && (!storm || stormShelters.has(today.rain)) ? today : null;
  clock.windowCue = wet && clock.window ? clock.window.rain : null;
  if (tidewellReady) {
    clock.tidewell = {
      twYard: tidewellServiceOpen(env, 'twYard'),
      exchange: tidewellServiceOpen(env, 'twMarket'),
      twCourt: tidewellServiceOpen(env, 'twCourt'),
      twWindow: tidewellServiceOpen(env, 'twWindow'),
      // LC8 can defer a sailing within the hour when the route is blocked.
      ferry: ferryDepartures.find(start => hour >= start && hour < start + 1) ?? null,
    };
  }
  return clock;
}
