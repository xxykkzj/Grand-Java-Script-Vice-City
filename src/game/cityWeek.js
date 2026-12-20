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

// Keep Thursday's closing time but wait for the laundry to open until LC9.
const spinOpening = gathering('spinOpening', 'spinwash', 6, 7, 'sortSocks');

// Half-open game hours. The day owns the shift that starts on it, even
// when a post-midnight sample is the first one we see after a reload.
export function shiftDay({ day, hour }, start, end) {
  if (start <= end) return hour >= start && hour < end ? day : null;
  if (hour >= start) return day;
  return hour < end ? day - 1 : null;
}

// tidewellReady is a content switch, independent of camera and streaming.
export function cityWeek({ day, tod }, tidewellReady = false) {
  const carry = Math.floor(tod / 24);
  day += carry;
  const hour = tod - carry * 24;
  const weekday = (day - 1) % 7;
  const notice = i => i === 3 && !tidewellReady ? spinOpening : CALENDAR[i];
  const today = notice(weekday);
  const tomorrow = notice((weekday + 1) % 7);
  const clock = { day, weekday, hour, today, tomorrow };
  clock.window = shiftDay(clock, today.start, today.end) === day ? today : null;
  return clock;
}
