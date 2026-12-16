// User Timing entries stay visible in DevTools. One boot per page, no per-frame sampling.
const prefix = 'neon:boot:';

export function begin(name) {
  const id = prefix + name;
  performance.mark(id + ':start');
  return () => {
    performance.mark(id + ':end');
    performance.measure(id, id + ':start', id + ':end');
  };
}

export function timed(name, build) {
  const done = begin(name);
  try { return build(); } finally { done(); }
}

// Split a long synchronous builder at natural boundaries without changing local scopes.
export function phases(builder) {
  let prev = performance.mark(prefix + builder + ':parts');
  return (part) => {
    const id = prefix + builder + '/' + part;
    const end = performance.mark(id + ':end');
    performance.measure(id, prev.name, end.name);
    prev = end;
  };
}

export function bootTimes() {
  return performance.getEntriesByType('measure').filter(e => e.name.startsWith(prefix))
    .map(e => ({ name: e.name.slice(prefix.length), startMs: e.startTime, ms: e.duration }))
    .sort((a, b) => a.startMs - b.startMs);
}
