# T-035 The third-person camera eases back behind you

**Owner's request (2026-12-16):** the chase camera should drift back behind the courier on its own, at a sensible speed and after a sensible pause, so players rarely need to steer the view by hand.

## Today (`src/player/camera.js` ~36–42)
- **Vehicles:** cars, bikes, boats and the helicopter already ease back after 1.2 s without a drag, above 3 m/s.
- **First person** eases back after 0.8 s.
- **On foot, swimming and on a board, nothing happens:** the view stays wherever it was dragged.

## Do
- **On foot** (walk, sprint, skate), **swimming**, and **standing on a moving deck:**
  - When the mouse/touch drag has been idle for about **1.5 s**, the player is moving (≥ 1.2 m/s) and the move isn't mostly toward the camera, ease the yaw back behind the heading.
  - Use a gentle rate (about 1.5/s), rising with speed (sprinting and skating faster).
  - **Never fight the player:** any drag resets the timer. Don't recenter while walking straight at the camera (moonwalking toward the lens should not spin the view); wait until the turn is under about 120°.
- **Pitch:** after the same idle, ease the pitch back to the view's default slowly (about 0.8/s), so a camera dragged to look at the sky comes back down.
- **Vehicles:**
  - When reversing (speed < −3), don't swing to face the tail; hold the yaw.
  - After a hard turn, the catch-up should not overshoot.
  - Keep today's rates unless a test shows a problem.
- **Off and on:** a setting in the existing settings menu, "Camera follow: Auto / Manual" (default Auto), stored in `localStorage` (`neon-camfollow`), not in saves.
- **No recentering during:**
  - cutscenes, rooms (`roomcam.js`) and the Spire, pier or rooftop cameras;
  - aiming or using the scope (`BUSY.SCOPE`);
  - photo mode or the album camera, and BUSY states that own the camera.

## Done when
- A new `tests/camfollow.py` covers:
  - drag the view 120° on foot, walk, and the yaw returns behind within 3 s, with no recentering while still dragging;
  - walking toward the camera doesn't spin it;
  - pitch comes back;
  - car reversing holds the yaw;
  - the Manual setting disables all of it;
  - the scope and photo cameras are untouched.
- smoke passes; there is no cost per frame worth measuring.

## Files
`src/player/camera.js`, the settings UI (`src/ui/hud.js` or wherever the settings menu lives), `tests/camfollow.py` (new). New strings stay English (T-020c translates later).
