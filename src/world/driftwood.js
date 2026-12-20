// Driftwood's deck and rail openings are shared by collision, the model and swimming.
export const PIER = { x0: 34, x1: 46, z0: 150, z1: 250 };
export const LADDER_GAP = 1.0;
export const DRIFTWOOD_LADDERS = [
  { x: PIER.x0, z: 175, s: -1, pier: 'a' },
  { x: PIER.x1, z: 200, s: 1, pier: 'a' },
  { x: PIER.x0, z: 227, s: -1, pier: 'a' },
];

export const DRIFTWOOD_SIDES = [-1, 1].map((side) => {
  const x = side < 0 ? PIER.x0 + 0.15 : PIER.x1 - 0.15;
  const gaps = DRIFTWOOD_LADDERS.filter((l) => l.s === side).map((l) => l.z);
  const rails = [];
  let z0 = PIER.z0;
  for (const z of gaps) {
    rails.push([z0, z - LADDER_GAP]);
    z0 = z + LADDER_GAP;
  }
  rails.push([z0, PIER.z1]);
  return { x, side, gaps, rails };
});
