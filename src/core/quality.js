// Graphics quality (Low / High), remembered per device. One switch for the new effects: the night bloom,
// the neon light pools on the street, the shoreline foam and the night moths and fireflies.
// High on desktop, Low on touch devices (phones and tablets) until the player chooses.
const KEY = 'neon-coast-gfx';
const listeners = new Set();
const owned = new WeakMap();
let owner;
const touchDevice = () => {
  try { return matchMedia('(pointer: coarse)').matches || (('ontouchstart' in window || navigator.maxTouchPoints > 0) && !matchMedia('(any-pointer: fine)').matches); } catch (e) { return false; }
};
let level = 'high';
try { const s = localStorage.getItem(KEY); level = s === 'low' || s === 'high' ? s : (touchDevice() ? 'low' : 'high'); } catch (e) { level = touchDevice() ? 'low' : 'high'; }

// big CanvasTextures are drawn at half size on Low graphics and touch devices (decided when the world is built)
export const texScale = () => (level === 'low' || touchDevice() ? 0.5 : 1);

// High draws into an HDR target with a tone curve (world/post.js): the neon tubes may then shine past 1.0 at
// night (more bloom, white-hot cores) without clipping. app/renderer.js sets it; city.js / keyCity.js setLights read it.
export const hdr = { neon: 0 };

export const quality = {
  get level() { return level; },
  get high() { return level === 'high'; },
  set(l, persist = true) {
    if (l !== 'low' && l !== 'high') return level;
    level = l;
    if (persist) { try { localStorage.setItem(KEY, l); } catch (e) { /* private mode */ } }
    for (const f of listeners) f(level);
    return level;
  },
  // Scope only synchronous construction. A progressive builder gives ownership
  // back between slices so unrelated registrations remain global.
  scoped(group, build) {
    const previous = owner;
    owner = group;
    try { return build(); } finally { owner = previous; }
  },
  on(f) {
    listeners.add(f);
    if (owner) {
      if (!owned.has(owner)) owned.set(owner, new Set());
      owned.get(owner).add(f);
    }
  },
  unregister(group) {
    for (const f of owned.get(group) || []) listeners.delete(f);
  },
  rebind(group) {
    for (const f of owned.get(group) || []) {
      if (listeners.has(f)) continue;
      listeners.add(f);
      f(level); // The tier may have changed while the district was absent.
    }
  },
  get listenerCount() { return listeners.size; },
};
