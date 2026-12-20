// cityWeek owns the day, site and hours. Keep the place and the line separate
// so the board can translate each one alongside a live time range.
export const lifeNotice = byId({
  towelDay: {
    name: 'Spin Cycle',
    dry: { text: 'TOWEL DAY! PROMENADE RUNNERS FINISH AT THE LAUNDRY.' },
    wet: { text: 'RUN RAINED OUT. HELP SORT SOCKS INSIDE.' },
    closed: { text: 'TOWELS FOLDED. SEE YOU NEXT MONDAY!' },
  },
  crateGuesses: {
    name: 'Tradewind Docks',
    dry: { text: 'GUESS THE CRATE! LAST ONE OFF SHIFT ALWAYS GETS IT.' },
    wet: { text: 'GUESS THE CRATE BY THE WAREHOUSE DOOR.' },
    closed: { text: 'CRATE OPENED. WHO GUESSED PICKLES?' },
  },
  cardSwap: {
    name: 'Hotel Mirabel',
    dry: { text: 'POSTCARD SWAP ON THE STEPS. KNOW THAT SKYLINE?' },
    wet: { text: 'POSTCARD SWAP IN THE LOBBY. KEEP THE INK DRY!' },
    closed: { text: 'SWAP OVER. LAST CARD IN THE MAIL!' },
  },
  // The two Thursday rows are alternatives, never consecutive stops.
  spinOpening: {
    name: 'Spin Cycle',
    dry: { text: 'FIRST WASH OF THE DAY! BRING A LONELY SOCK.' },
    wet: { text: 'SORT SOCKS INSIDE WHILE THE FIRST LOAD SPINS.' },
    closed: { text: 'FIRST LOAD DONE. ONE SOCK STILL AT LARGE.' },
  },
  firstLight: {
    name: 'Tidewell Fish Exchange',
    dry: { text: 'FIRST LIGHT WAKE-UP! JOIN THE DOCKHANDS AND BID FOR BREAKFAST.' },
    wet: { text: 'BREAKFAST BIDS AT THE COVERED COUNTER.' },
    closed: { text: 'SOLD! THE DOCKHANDS ARE AT BREAKFAST.' },
  },
  danceStep: {
    name: 'Club Prism',
    dry: { text: 'LEARN THE NEW STEP FROM THE REGULARS IN LINE.' },
    wet: { text: 'DANCE LESSON UNDER COVER. ONE PAIR AT A TIME!' },
    closed: { text: 'LESSON OVER. TAKE THAT STEP TO THE DANCE FLOOR!' },
  },
  bigCatch: {
    name: 'Starboard Marina',
    dry: { text: 'TWO SKIPPERS MIME THEIR BIGGEST CATCH. STAND BACK!' },
    wet: { text: 'TRADE FISH STORIES AT THE BAIT SHOP DOOR.' },
    closed: { text: 'STORY TIME OVER. THE FISH GREW ANOTHER FOOT.' },
  },
  tasting: {
    name: 'Sunburst Bodega & Fuel',
    dry: { text: 'FRUIT TASTING! PICK OUT THE FEATURED CRATE.' },
    wet: { text: 'FRUIT TASTING UNDER THE CANOPY. ONE AT A TIME!' },
    closed: { text: 'TASTING OVER. JUST THE PEELS LEFT!' },
  },
});

// Only the approach hint changes in rain. Match by choice id so translating
// or rearranging the menu cannot change the solution.
export const lifeActivity = byId({
  sunburst: {
    name: 'Sunburst Bodega & Fuel',
    dry: { hint: 'MATCH THE DELIVERY SLIP' },
    wet: { hint: 'TAKE THE SLIP INSIDE BEFORE THE INK RUNS' },
    closed: { hint: 'CLOSED · OPENS AT 07:00' },
    text: 'DELIVERY SLIP · SIX MANGOES FOR THE WINDOW',
    choices: [
      { id: 'limes', label: 'SIX LIMES' },
      { id: 'mangoes', label: 'SIX MANGOES' },
      { id: 'melon', label: 'ONE MELON' },
    ],
    answer: 'mangoes',
    why: 'CHECK THE FRUIT ON THE SLIP AGAIN.',
    passed: 'MANGOES IN THE WINDOW! HERE’S TODAY’S TIP.',
    tip: 'today',
  },
  spinwash: {
    name: 'Spin Cycle',
    dry: { hint: 'START THE WASHER AND PAIR THE SOCKS' },
    wet: { hint: 'START A WASH AND SORT SOCKS OUT OF THE RAIN' },
    closed: { hint: 'CLOSED · OPENS AT 06:00' },
    text: 'ONE PINK SOCK WITH TWO STARS. FIND ITS TWIN!',
    choices: [
      { id: 'blueStars', label: 'BLUE · TWO STARS' },
      { id: 'pinkStripe', label: 'PINK · ONE STRIPE' },
      { id: 'pinkStars', label: 'PINK · TWO STARS' },
    ],
    answer: 'pinkStars',
    why: 'CHECK THE COLOUR AND COUNT THE STARS.',
    passed: 'REUNITED! THE PAIR GOES UP ABOVE THE DRUM.',
  },
  mirabel: {
    name: 'Hotel Mirabel',
    dry: { hint: 'SORT A POSTCARD BY ITS VIEW' },
    wet: { hint: 'DUCK INSIDE AND SORT A POSTCARD' },
    closed: { hint: 'POSTCARD SORTING ON HOLD · LOBBY OPEN 24 HOURS' },
    text: 'A POSTCARD SHOWS SOLSTICE SPIRE. WHICH CUBBY?',
    choices: [
      { id: 'skyline', label: 'GLASSWATER SKYLINE' },
      { id: 'pier', label: 'STARLIGHT PIER' },
      { id: 'marina', label: 'STARBOARD MARINA' },
    ],
    answer: 'skyline',
    why: 'LOOK FOR THE TALLEST TOWER ON THE CARD.',
    passed: 'RIGHT CUBBY! HERE’S THE NEXT GET-TOGETHER.',
    tip: 'next',
  },
});

// Hints can be sampled every frame. Share immutable copy across visits and
// keep selection state in the room. A closed door offers no new puzzle.
function byId(rows) {
  const variants = new Map();
  for (const [id, { name, dry, wet, closed, ...puzzle }] of Object.entries(rows)) {
    if (puzzle.choices) {
      puzzle.choices.forEach(Object.freeze);
      Object.freeze(puzzle.choices);
    }
    variants.set(id, {
      dry: Object.freeze({ name, ...dry, ...puzzle }),
      wet: Object.freeze({ name, ...wet, ...puzzle }),
      closed: Object.freeze({ name, ...closed }),
    });
  }
  return (id, options) => {
    const row = variants.get(id);
    if (!row) return null;
    return options?.closed ? row.closed : options?.wet ? row.wet : row.dry;
  };
}
