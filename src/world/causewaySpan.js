// The arched middle span of the Halcyon Causeway (T-003). The models and the height profile are in
// world/bridgeModels.js (T-001); this places them in the world and makes them work:
//   - the deck is a surface (world/surfaces.js `curve`), so cars, bikes, the courier and the helicopter ride
//     its hump like any ramp. Taking the crown fast enough throws you into the air: that is meant
//   - traffic on its rails reads spanY/spanSlope (actors/traffic.js)
//   - under the crown, between the two channel piers' fenders, the sea runs through: boats and swimmers
//     pass (world/sea.js depthAt / pushFromSolids, game/nav.js boat grids)
//   - the median is a low curb cars ride over (a raised surface strip); its planters are colliders up on the deck
// Local span x runs 0..120 west to east from SPAN_X0; local z is across the deck, centred on the causeway.
import { SPAN, deckHeight, deckSlope, spanDeck, spanBarriers, spanStructure, spanLamps, spanGlow } from './bridgeModels.js';

export const SPAN_X0 = -450, SPAN_X1 = SPAN_X0 + SPAN.L;       // the middle 120 m of the causeway (x -480..-300)
export const SPAN_Z = 53;                                        // the causeway's centre line (layout.js CAUSEWAY 44..62)
// the open water under the crown: the fenders' inner faces (bridgeModels.js, 36.35 and 83.65 along the span)
export const CHANNEL_X0 = SPAN_X0 + 36.35, CHANNEL_X1 = SPAN_X0 + 83.65;
export const inChannelX = (x, m = 0) => x > CHANNEL_X0 + m && x < CHANNEL_X1 - m;

const onSpan = (x, z) => x > SPAN_X0 && x < SPAN_X1 && Math.abs(z - SPAN_Z) < SPAN.W / 2 + 0.5;
// deck height and its slope along +x at a world point (0 off the span)
export const spanY = (x, z) => (onSpan(x, z) ? deckHeight(x - SPAN_X0) : 0);
export const spanSlope = (x, z) => (onSpan(x, z) ? deckSlope(x - SPAN_X0) : 0);

// geometries in world space: solid (static), neon (emissive) and the lamp halos
export function spanGeometry(S, N, glows) {
  for (const g of [spanDeck(), spanBarriers(), spanStructure(), spanLamps()]) S.push(g.translate(SPAN_X0, 0, SPAN_Z));
  N.push(spanGlow().translate(SPAN_X0, 0, SPAN_Z));
  for (let x = 6; x < SPAN.L; x += 12) for (const s of [-1, 1]) glows.push([SPAN_X0 + x, deckHeight(x) + 6.6, SPAN_Z + s * 8.3, '#ffcf8a', 6.5, 0]);
  for (const x of [34, 86]) for (const s of [-1, 1]) glows.push([SPAN_X0 + x, deckHeight(x) + 14.9, SPAN_Z + s * 10.35, '#ff2a2a', 3.5, 0.2]);
}

// the deck surface, the median curb and its planters, the pylons' footprints
export function registerSpan(surf, props, footprint) {
  surf.curve(SPAN_X0, SPAN_X1, SPAN_Z - SPAN.W / 2, SPAN_Z + SPAN.W / 2, (x) => deckHeight(x - SPAN_X0), 'bridge', { span: true });
  // the median: a 0.34 m curb (bridgeModels.js), low enough for any car to mount and cross (owner, 2026-12-16), so it
  // is a raised surface strip rather than a wall; only its planters (2 m x 0.64 m every 12 m) stop you
  surf.curve(SPAN_X0 + 4.6, SPAN_X1 - 4.6, SPAN_Z - 0.34, SPAN_Z + 0.34, (x) => deckHeight(x - SPAN_X0) + 0.34, 'bridge', { span: true, median: true });
  for (let x = 12; x <= SPAN.L - 12; x += 12) {
    const y = deckHeight(x) + 0.34;
    props.box(SPAN_X0 + x, SPAN_Z, 2.1, 0.7, y + 0.7, 0, y - 0.1).tag = 'median';
  }
  for (const x of [34, 86]) for (const s of [-1, 1]) footprint('span pylon', SPAN_X0 + x, SPAN_Z + s * 10.35, 1.3);
  for (let x = 6; x < SPAN.L; x += 12) for (const s of [-1, 1]) footprint('span lamp', SPAN_X0 + x, SPAN_Z + s * 8.78, 0.1);
}
