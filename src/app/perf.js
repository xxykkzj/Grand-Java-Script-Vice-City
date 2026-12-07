// The frame-time breakdown (the P panel, also F3 or ?perf in the URL): how many milliseconds of JavaScript each
// system of the frame loop (app/loop.js SYSTEMS) and the draw call submission take, smoothed, plus the real frame
// interval. Off by default: while it is off the loop does not even read the clock per system.
//
// The GPU's own time cannot be read from a web page in most browsers (the timer query extension is disabled), so the
// panel shows the frame interval next to the JavaScript total: when the interval is much longer than the JavaScript,
// the GPU (pixels, shadow map, post passes) is the limit and lowering Graphics / Resolution helps; when they are close,
// the CPU is the limit.
export const perf = {
  on: false,
  ms: {},          // system name -> smoothed ms
  last: {},        // system name -> this frame's ms (the automated benchmark reads it)
  js: 0, draw: 0, interval: 16.7,
  t0: 0,
  begin() { this.t0 = performance.now(); },
  // one system finished: name, and the time it started
  add(name, t) {
    const now = performance.now(), d = now - t;
    this.last[name] = d;
    this.ms[name] = this.ms[name] === undefined ? d : this.ms[name] + (d - this.ms[name]) * 0.08;
    return now;
  },
  end(raw) {
    const d = performance.now() - this.t0;
    this.last.total = d;
    this.js += (d - this.js) * 0.08;
    this.interval += (raw * 1000 - this.interval) * 0.08;
  },
};
try { if (/[?&]perf\b/.test(location.search)) perf.on = true; } catch (e) { /* no location */ }
