"""T-016 bloom experiment, including the permitted decision to keep the original.

Run after npm run build. No files are written. This test-only switch intercepts
the two fullscreen submissions; production post.js remains the control. It never
skips the composite. --require-candidate makes the candidate's visual and timing
gates mandatory (otherwise a rejected candidate must leave production unchanged).
Frame samples and summaries use viewperf.py; timings under SwiftShader are advisory.
"""
import argparse
import hashlib
import json
from pathlib import Path

from common import ARGS, CHROME, ROOT, sync_playwright, wait_world
from viewperf import INIT, SAMPLE, STREET, summarize


INSTALL = """() => {
    const g = __neon, renderer = g.renderer, original = renderer.render;
    const state = window.__postTest = {enabled: false, threshold: .1, submissions: [], skip: false};
    renderer.render = function(scene, camera) {
        const material = scene.children.length === 1 && scene.children[0].material;
        const u = material && material.uniforms;
        const kind = u && u.uThr ? 'bright' : u && u.uGain ? 'composite'
            : material?.fragmentShader?.includes('0.2270270270') ? 'horizontal' : 'scene';
        if (kind === 'bright') {
            const room = g.inside?.room;
            const night = g.debug.nightLight(0, 0).night * (room?.bloomK ?? 1);
            const glare = g.inside ? 0 : g.env.glare;
            state.gain = (.1 + .55 * night) * (1 - .85 * glare);
            state.skip = state.enabled && state.gain <= state.threshold;
        }
        if (state.skip && (kind === 'bright' || kind === 'horizontal')) return;
        if (state.recording) state.submissions.push(kind);
        if (kind !== 'composite') return original.call(this, scene, camera);
        const gain = u.uGain.value;
        if (Math.abs(gain - state.gain) > 1e-9) throw Error('gain formula changed');
        if (state.skip) u.uGain.value = 0;
        state.output = {gain: u.uGain.value, fxaa: u.uFx.value,
            exposure: u.uExp.value, knee: u.uK0.value,
            tone: material.fragmentShader.includes('enc(aces(lin(p)))')};
        try { return original.call(this, scene, camera); }
        finally { u.uGain.value = gain; }
    };
    state.restore = () => { renderer.render = original; };
}"""


# A/B/A are synchronous redraws: no animation, clock or simulation tick between
# them. Reading the default buffer immediately also works without preserveDrawingBuffer.
PIXELS = """() => {
    const g = __neon, s = __postTest, gl = g.renderer.getContext();
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    function capture(enabled) {
        s.enabled = enabled; s.recording = true; s.submissions = [];
        const numbers = g.debug.lum();
        s.recording = false;
        const pixels = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        if (gl.getError() !== gl.NO_ERROR) throw Error('pixel read failed');
        return {numbers, pixels, passes: [...s.submissions], output: {...s.output}};
    }
    const a = capture(false), b = capture(true), repeat = capture(false);
    let sumA = 0, sumB = 0, error = 0, edgeError = 0, edges = 0, max = 0, repeatMax = 0;
    const hist = new Uint32Array(256);
    const luma = (p, i) => .299 * p[i] + .587 * p[i+1] + .114 * p[i+2];
    for (let i = 0; i < a.pixels.length; i += 4) {
        const la = luma(a.pixels, i), lb = luma(b.pixels, i);
        sumA += la; sumB += lb;
        let delta = 0;
        for (let c = 0; c < 3; c++) {
            delta = Math.max(delta, Math.abs(a.pixels[i+c] - b.pixels[i+c]));
            repeatMax = Math.max(repeatMax, Math.abs(a.pixels[i+c] - repeat.pixels[i+c]));
        }
        hist[delta]++; max = Math.max(max, delta); error += Math.abs(la - lb);
        if (i % (w * 4) >= 4 && Math.max(la, luma(a.pixels, i-4)) > 160
            && Math.abs(la - luma(a.pixels, i-4)) > 16) {
            edgeError += Math.abs(la - lb); edges++;
        }
    }
    let n = 0, p99 = 0;
    for (; p99 < 255; p99++) { n += hist[p99]; if (n >= w*h*.99) break; }
    delete a.pixels; delete b.pixels; delete repeat.pixels;
    return {before: a, after: b, repeatMax, meanBefore: sumA/(w*h), meanAfter: sumB/(w*h),
        mae: error/(w*h), p99, max, edgeMae: edges ? edgeError/edges : 0, edges, rawGain: s.gain};
}"""


def run(args):
    results = []

    def check(label, passed):
        results.append(bool(passed))
        print(('PASS ' if passed else 'FAIL ') + label, flush=True)

    html = Path(ROOT) / 'dist/index.html'
    print('BUILD sha256=' + hashlib.sha256(html.read_bytes()).hexdigest(), flush=True)
    print(f'SAMPLES {args.frames} frames, {args.warmup} warmup, 960x540, DPR 1, seed 16016', flush=True)
    visual_ok, timing_ok = True, True
    with sync_playwright() as p:
        browser = p.chromium.launch(args=ARGS, executable_path=CHROME)
        try:
            for level in ('low', 'high'):
                page = browser.new_page(viewport={'width': 960, 'height': 540})
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.add_init_script("""localStorage.setItem('neon-coast-gfx', '%s');
                    let seed = 16016;
                    Math.random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296);
                """ % level)
                page.goto(html.resolve().as_uri() + '?debug&perf')
                page.wait_for_function("window.__neon?.debug && document.getElementById('go').offsetParent !== null",
                                       timeout=180000)
                device = page.evaluate(INIT, level)  # INIT clicks Go
                wait_world(page)  # T-039: compare views of the finished world
                check(level + ' placement', device.pop('checks') == [[]] * 6)
                print('DEVICE', level, json.dumps(device), flush=True)
                page.evaluate(INSTALL)
                views = {'noon': [12, 'clear', *STREET], 'sunset': [18.5, 'clear', *STREET],
                         'rain': [21, 'rain', *STREET], 'window': [12, 'clear', *STREET]}
                for name, view in views.items():
                    key = level + '/' + name
                    if name == 'window':
                        pos, shot = page.evaluate("""() => {
                            const g = __neon, r = g.places.enterRoom('studio', 0, 1.5);
                            if (!r.view || r.view.sky) throw Error('not a residential window');
                            return [[r.ox, -90, r.oz+1.5],
                                [r.ox, -88.2, r.oz+1.5, r.ox, -88.4, r.oz+30]];
                        }""")
                        view = [12, 'clear', pos, shot]
                    # Reverse the order on alternate rounds to expose warmup/order bias.
                    rounds = []
                    for order in ((False, True), (True, False), (False, True)):
                        pair = {}
                        for enabled in order:
                            page.evaluate('v => __postTest.enabled = v', enabled)
                            rows = page.evaluate(SAMPLE, [view, args.warmup, args.frames])
                            pair['after' if enabled else 'before'] = summarize(rows)
                        rounds.append(pair)
                    print('PERF', key, json.dumps(rounds), flush=True)
                    image = page.evaluate(PIXELS)
                    print('PIXELS', key, json.dumps(image), flush=True)
                    a, b = image['before'], image['after']
                    weak = level == 'high' and image['rawGain'] <= .1
                    delta = 2 if weak else 0
                    check(key + ' actual submissions', len(a['passes']) - len(b['passes']) == delta)
                    check(key + ' draw calls and triangles',
                          a['numbers']['calls'] - b['numbers']['calls'] == delta
                          and a['numbers']['tris'] - b['numbers']['tris'] == delta)
                    check(key + ' identical control redraw', image['repeatMax'] == 0)
                    if level == 'high':
                        check(key + ' control has three post passes',
                              a['passes'][-3:] == ['bright', 'horizontal', 'composite'])
                        check(key + ' FXAA and tone mapping retained',
                              b['passes'][-1] == 'composite' and b['output']['fxaa'] == 1
                              and b['output']['tone'] and a['output']['exposure'] == b['output']['exposure']
                              and a['output']['knee'] == b['output']['knee'])
                        check(key + ' composite gain', b['output']['gain'] == (0 if weak else a['output']['gain']))
                    for pair in rounds:
                        # COLLAB's current budget is +10% on both tiers; software timing is advisory.
                        check(key + ' viewperf budget', all(pair['after'][m] <= pair['before'][m] * 1.1
                                                         for m in ('calls', 'tris')))
                    near = image['mae'] <= 1 and image['p99'] <= 2 and image['max'] <= 8 and image['edgeMae'] <= 1
                    stable = all(r['after']['p50'] < r['before']['p50'] for r in rounds) if weak else True
                    visual_ok &= near
                    timing_ok &= stable
                    print('CANDIDATE', key, 'visual=' + str(near), 'stable_faster=' + str(stable), flush=True)
                    if args.require_candidate:
                        check(key + ' candidate nearly invisible', near)
                        check(key + ' candidate stable frame-time gain', stable)
                page.evaluate('__postTest.restore()')
                check(level + ' no page errors', not errors)
                if errors:
                    print(errors)
                page.close()
        finally:
            browser.close()
    # Rejection is an allowed task outcome, not a reason to silently enable an
    # unproven threshold. Guard that decision as well as the experiment itself.
    source = (Path(ROOT) / 'src/world/post.js').read_text(encoding='utf-8')
    check('production keeps original 0.004 threshold', 'if (gain > 0.004)' in source
          and 'u.uGain.value = gain > 0.004 ? gain : 0' in source)
    print('DECISION', 'candidate eligible for hardware review' if visual_ok and timing_ok
          else 'retain original threshold: candidate failed visual or stable timing gate', flush=True)
    print(f'{sum(results)}/{len(results)} passed', flush=True)
    return int(not all(results))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--frames', type=int, default=20)
    parser.add_argument('--warmup', type=int, default=10)
    parser.add_argument('--require-candidate', action='store_true')
    args = parser.parse_args()
    if args.frames <= 0 or args.warmup < 0:
        parser.error('positive frames and nonnegative warmup required')
    try:
        raise SystemExit(run(args))
    except Exception as error:
        print('FAIL experiment aborted:', error, flush=True)
        print('TOTAL incomplete (no acceptance claim)', flush=True)
        raise SystemExit(1)
