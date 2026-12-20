"""Check the shop map, nearest GPS routes and lit 60 m sign faces on Low and High."""
from collections import Counter
from pathlib import Path

from common import ARGS, CHROME, ROOT, sync_playwright, wait_world


NEAREST = [
    ('NEAREST FIREWORKS', '最近的烟花店', ['arms'], 'arms'),
    ('NEAREST TOY BLASTERS', '最近的玩具冲击枪店', ['arms'], 'arms'),
    ('NEAREST CLOTHES', '最近的服装店', ['wear', 'boutique'], 'boutique'),
    ('NEAREST FOOD', '最近的餐饮点', ['mart', 'diner', 'kiosk', 'candy'], 'kiosk'),
    ('NEAREST HOMES FOR SALE', '最近的房产中介', ['realty', 'estates'], 'estates'),
    ('NEAREST BOAT RENTAL', '最近的船只租赁点', ['marina', 'old', 'marinaAir', 'park', 'parkKayak'], 'old'),
]

SIGNS = {
    'arms': ['FIREWORKS', 'TOY BLASTERS'],
    'wear': ['CLOTHES'], 'boutique': ['CLOTHES', 'UPSTAIRS'],
    'mart': ['FOOD'], 'diner': ['DINER'], 'kiosk': ['FOOD'], 'candy': ['CANDY'],
    'realty': ['HOMES', 'FOR SALE'], 'estates': ['HOMES', 'FOR SALE'],
    'marina': ['WATER SCOOTER', 'RENTALS'], 'old': ['WATER SCOOTER', 'RENTALS'],
    'marinaAir': ['AIRBOAT', 'RENTALS'], 'park': ['AIRBOAT', 'RENTALS'],
    'parkKayak': ['KAYAK', 'RENTALS'],
}

# Render the same frozen view with and without both batches. Project the sign at
# 60 m and count bright changed rows in each text line, clear of the frame.
RENDER = """async ([key, hour]) => {
    const g = __neon, { scene, camera, renderer } = g;
    const site = g.shopSigns.find(s => s.key === key);
    const {x, y, z, w, h, yaw, lines, post} = site.sign;
    const panels = scene.getObjectByName('shop-sign-faces');
    const frames = scene.getObjectByName('shop-sign-frames');
    const source = renderer.domElement, canvas = document.createElement('canvas');
    canvas.width = 960; canvas.height = 540;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    g.env.speed = 0;
    g.debug.time(hour);
    g.env.setWeather('clear');
    const frame = () => new Promise(requestAnimationFrame);
    const distance = 60;
    let best;
    const views = [{ x, z, w, normal: yaw, aim: yaw }];
    if (post === undefined) {
        const offset = w / 2 - 0.20, bx = x + Math.cos(yaw) * offset, bz = z - Math.sin(yaw) * offset;
        for (const side of [-1, 1]) {
            const normal = yaw + side * Math.PI / 2;
            views.push({ x: bx, z: bz, w: 2.7, normal, aim: normal - side * 0.18 });
        }
    } else {
        views.push({ x, z, w, normal: yaw + Math.PI, aim: yaw + Math.PI });
    }
    for (const { x, z, w, normal, aim } of views) {
        const cy = post !== undefined ? 3 : 2.2;
        const run = Math.sqrt(distance ** 2 - (y - cy) ** 2);
        const cam = [x + run * Math.sin(aim), cy, z + run * Math.cos(aim)];
        g.player.pos.set(cam[0], 0.5, cam[2]);
        g.debug.shot([...cam, x, y, z]);
        for (let i = 0; i < 3; i++) await frame();
        const oldReset = renderer.info.autoReset;
        const read = (show) => {
            panels.visible = frames.visible = show;
            renderer.info.autoReset = true;
            renderer.setRenderTarget(null);
            renderer.render(scene, camera);
            ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
            const {calls, triangles} = renderer.info.render;
            return {calls, triangles, data:ctx.getImageData(0, 0, canvas.width, canvas.height).data};
        };
        let before, after;
        try {
            before = read(false);
            after = read(true);
        } finally {
            panels.visible = frames.visible = true;
            renderer.info.autoReset = oldReset;
        }
        const project = (u, v) => {
            const point = camera.position.clone().set(x + Math.cos(normal) * u, y + v, z - Math.sin(normal) * u);
            point.project(camera);
            return [Math.round((point.x + 1) * 480), Math.round((1 - point.y) * 270)];
        };
        const height = project(0, -h / 2)[1] - project(0, h / 2)[1];
        const rows = lines.map((_, i) => {
            const v = lines.length === 1 ? 0 : h * (0.20 - i * 0.39);
            const top = project(0, v + h * 0.145)[1], bottom = project(0, v - h * 0.145)[1];
            const [left, right] = [project(-w * 0.42, v)[0], project(w * 0.42, v)[0]].sort((a, b) => a - b);
            let marked = 0;
            for (let py = top; py <= bottom; py++) {
                let bright = 0;
                for (let px = left; px <= right; px++) {
                    const j = 4 * (py * canvas.width + px);
                    const rgb = after.data, base = before.data;
                    const change = Math.abs(rgb[j] - base[j]) + Math.abs(rgb[j+1] - base[j+1]) + Math.abs(rgb[j+2] - base[j+2]);
                    if (change > 90 && rgb[j] + rgb[j+1] + rgb[j+2] > 370) bright++;
                }
                if (bright >= 2) marked++;
            }
            return marked;
        });
        const result = {height, rows, before:[before.calls, before.triangles], after:[after.calls, after.triangles]};
        if (!best || Math.min(...rows) > Math.min(...best.rows)) best = result;
        if (height >= 18 && Math.min(...rows) >= 5) return result;
    }
    return best;
}"""


def check(browser, level, locale, counts, failures):
    page = browser.new_page(viewport={'width': 960, 'height': 540}, locale=locale)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script(f"localStorage.setItem('neon-coast-gfx', '{level}')")
    try:
        page.goto((Path(ROOT) / 'dist/index.html').as_uri() + '?debug')
        page.wait_for_function("window.__neon?.debug && document.getElementById('go').offsetParent !== null",
                               timeout=180000)
        page.evaluate("""async () => {
            const g = __neon;
            g.adaptive.enabled = false;
            g.adaptive.set(1);
            document.getElementById('go').click();
            for (let i = 0; i < 8; i++) { await new Promise(requestAnimationFrame); g.debug.skip(); }
        }""")
        wait_world(page)
        assert page.evaluate('__neon.quality.level') == level
        assert page.locator('html').get_attribute('lang') == ('en' if locale == 'en-US' else 'zh-CN')
        page.evaluate('() => { __neon.player.pos.set(-10, 0, 67); __neon.bigmap.open_(); }')
        signs = page.evaluate('__neon.shopSigns.map(p => [p.key, p.sign.lines])')
        assert dict(signs) == SIGNS and len(signs) == len(SIGNS), signs
        icons = page.evaluate('__neon.bigmap.pois.filter(p => p.shopKey).map(p => [p.shopKey, p.shape, p.glyph])')
        assert {key for key, shape, glyph in icons if shape == 'shop' and glyph} == set(SIGNS), icons
        assert len(icons) == len(SIGNS), icons
        legend = page.locator('#bmleg [data-cat="shop"]')
        assert legend.inner_text() == ('SHOPS' if locale == 'en-US' else '商店')
        legend.click()
        assert legend.get_attribute('aria-pressed') == 'false'
        legend.click()
        assert legend.get_attribute('aria-pressed') == 'true'
        page.keyboard.press('n')
        assert page.evaluate("document.activeElement.id") == 'bmnearest'
        counts['map and English sign copy'] += 1
        for en, zh, group, key in NEAREST:
            page.evaluate("""key => {
                const g = __neon, p = g.shopSigns.find(s => s.key === key);
                g.player.pos.set(p.x + 18, 0, p.z - 10);
            }""", key)
            picker = page.locator('#bmnearest')
            label = en if locale == 'en-US' else zh
            assert label in picker.locator('option').filter(has_text=label).inner_text()
            picker.select_option(value=en)
            status = page.evaluate("""group => {
                const g = __neon, wp = g.gps.wp, at = g.gps.here();
                const dist = p => Math.hypot(p.x - at.x, p.z - at.z);
                const sites = g.shopSigns.filter(s => group.includes(s.key)).sort((a, b) => dist(a) - dist(b));
                return [sites[0].key, wp.x === sites[0].x && wp.z === sites[0].z, wp.label];
            }""", group)
            assert status == [key, True, en], status
            page.evaluate('__neon.bigmap.redraw()')
            display = page.locator('#bmstat').inner_text()
            assert label in display, display
            counts['nearest GPS'] += 1
        page.evaluate('__neon.bigmap.close(); __neon.gps.clear()')
        placement = page.evaluate("""() => {
            const d = __neon.debug;
            return [d.footprints().bad, d.propsOnRoad(), d.doorCheck(), d.beachCheck(), d.parkedCheck().bad];
        }""")
        assert placement == [[]] * 5, placement
        counts['placement'] += 5
        for hour in (12, 23):
            for key in SIGNS:
                sample = page.evaluate(RENDER, [key, hour])
                print(level, locale, hour, key, sample, flush=True)
                if sample['height'] < 18 or min(sample['rows']) < 5:
                    failures.append((level, locale, hour, key, sample))
                    continue
                for before, after, absolute in zip(sample['before'], sample['after'], (3, 40_000)):
                    assert 0 <= after - before <= min(absolute, 0.1 * before), sample
                counts['60 m and budget'] += 1
        assert not errors, errors
        counts['page errors'] += 1
    finally:
        page.close()


if __name__ == '__main__':
    counts = Counter()
    failures = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=ARGS, executable_path=CHROME if Path(CHROME).exists() else None)
        for quality, language in [('low', 'en-US'), ('high', 'zh-CN')]:
            check(browser, quality, language, counts, failures)
        browser.close()
    print(f"{sum(counts.values())} passed, {len(failures)} failed", dict(counts))
    assert not failures, failures
