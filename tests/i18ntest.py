"""Protect translation coverage, localized controls and place labels, and locale persistence."""
import argparse
import json
import re
import shutil
import subprocess
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from common import ARGS, CHROME, ROOT, sync_playwright

PALISADE_INTRO = 'Skye! Lumina East Viaduct just dropped its cones—Palisade Heights is open!'


def stale_dialogue():
    with TemporaryDirectory(prefix='.i18n-fixture-', dir=ROOT) as tmp:
        fixture = Path(tmp)
        for folder in ['tools', 'src/game', 'src/i18n']:
            (fixture / folder).mkdir(parents=True)
        extractor = 'tools/i18n-extract.mjs'
        source = 'src/game/palisadeStory.js'
        for file in [extractor, source]:
            shutil.copyfile(Path(ROOT) / file, fixture / file)
        cmd = ['node', extractor]
        subprocess.run(cmd, cwd=fixture, capture_output=True, check=True)
        index = fixture / 'src/i18n/strings.en.json'
        before = index.read_bytes()
        story = fixture / source
        text = story.read_text(encoding='utf8')
        assert PALISADE_INTRO in text
        story.write_text(text.replace(PALISADE_INTRO, 'The viaduct is open, Skye!'), encoding='utf8')
        result = subprocess.run(cmd + ['--check'], cwd=fixture, capture_output=True, encoding='utf8')
        assert result.returncode == 2, result.stderr
        assert 'Missing key: The viaduct is open, Skye!' in result.stderr, result.stderr
        assert f'Extra key: {PALISADE_INTRO}' in result.stderr, result.stderr
        assert index.read_bytes() == before
        print('PASS changed Palisade tuple marks the fixture index stale without rewriting it', flush=True)


# Chinese may lag English by up to 20 % (owner, 12-20), so new content merges without a translation round.
# Missing lines fall back to English in the Chinese UI; the recurring T-020c batches catch up.
ZH_MIN_COVERAGE = float(os.environ.get('ZH_MIN_COVERAGE', '0.80'))


def coverage():
    result = subprocess.run(['node', 'tools/i18n-extract.mjs', '--check'], cwd=ROOT)
    if result.returncode == 2:
        raise SystemExit('strings.en.json is stale: run node tools/i18n-extract.mjs')
    result.check_returncode()
    folder = Path(ROOT) / 'src/i18n'
    index = json.loads((folder / 'strings.en.json').read_text(encoding='utf8'))
    catalog = 'zh.js' if (folder / 'zh.js').exists() else 'starter.js'
    script = f"""
        import assert from 'node:assert/strict';
        import {{ REGIONS, DISTRICTS, NEIGHBOURHOODS }} from '../world/addresses.js';
        import * as m from './{catalog}';
        for (const {{ id, name, aliasZh }} of [...REGIONS, ...DISTRICTS, ...NEIGHBOURHOODS]) {{
            assert.match(name, /[a-z]/i, id);
            assert.match(aliasZh, /\\p{{Script=Han}}/u, id);
        }}
        console.log(JSON.stringify(Object.values(m)[0]));
    """
    table = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script], cwd=folder))
    translated = sum(bool(table.get(k, '').strip()) for k in index)
    print(f'{catalog} coverage {translated}/{len(index)} ({translated / len(index):.1%})', flush=True)
    missing = len(index) - translated
    if missing:
        print(f'NOTE {missing} lines wait for Chinese (T-020c batch); the floor is {ZH_MIN_COVERAGE:.0%}', flush=True)
    assert translated >= ZH_MIN_COVERAGE * len(index), f'Chinese coverage under {ZH_MIN_COVERAGE:.0%}: run a T-020c batch'
    for k in ['ABOARD THE {0}', 'CHECKPOINT {0}/{1}', 'STUNTS FOUND {0}/{1}']:
        assert index[k].endswith('[pattern]'), k
    for k in ['FIZZ RUN', 'PAUSED', 'HAIRSTYLE', 'PLACES', 'Skye! Tell me those wheels are warmed up.']:
        assert k in index, k
    for k in [PALISADE_INTRO, 'Skye on eight wheels! Welcome to thirty meters above the surf, superstar.',
              'Welcome to the Starlite! Clip a speaker to your window and leave the high beams off.']:
        assert index[k].startswith('src/game/palisadeStory.js:'), k
    print('PASS extraction, catalogue coverage and active address display names', flush=True)


def boat_pins(browser):
    fixtures = [
        ('berth', -794.7, 168, 'YOUR JETSKI · BERTH', 1,
         'YOUR ZIPFIN 2-SEAT · BERTH', '你的 ZIPFIN 2-SEAT · 专属泊位'),
        ('rental', -794.7, 162.2, 'JET SKI RENTAL · STARBOARD MARINA', 0,
         'WATER SCOOTER RENTAL · STARBOARD MARINA', '摩托艇租赁 · 右舷码头'),
    ]
    url = (Path(ROOT) / 'dist/index.html').as_uri() + '?debug'
    failures = []

    def check(label, actual, expected):
        if actual != expected:
            failures.append(label)
            print(f'FAIL {label} (expected {expected!r}, got {actual!r})', flush=True)
        else:
            print(f'PASS {label}', flush=True)

    for locale in ['en-US', 'zh-CN']:
        for kind, x, z, old, obj, english, chinese in fixtures:
            prefix = f'{locale} {kind}'
            expected = chinese if locale == 'zh-CN' else english
            page = browser.new_page(locale=locale, viewport={'width': 960, 'height': 540})
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            js = page.evaluate
            # Start through Continue with a slot written by the old game.
            slot = {'v': 7, 'boats': ['jetski'], 'wp': {'x': x, 'z': z, 'label': old, 'obj': obj}}
            page.add_init_script(f"localStorage.setItem('neon-coast-save-2', {json.dumps(json.dumps(slot))})")
            page.goto(url)
            page.wait_for_function("window.__neon?.debug && document.querySelector('#go').offsetParent",
                                   timeout=180000)
            check(f'{prefix} Continue offered', page.locator('#go').inner_text(),
                  '继续游玩' if locale == 'zh-CN' else 'CONTINUE')
            page.locator('#go').click()
            page.wait_for_function('__neon.started && document.querySelector("#title").hidden')

            def status():
                return page.locator('#bmstat').inner_text()

            def arrive():
                return js('''([x, z]) => {
                    const g = __neon;
                    g.bigmap.close();
                    g.debug.foot(x, 0, z);
                    g.gps.update(0);
                    return document.querySelector('#toast small')?.innerText;
                }''', [x, z])

            check(f'{prefix} restored waypoint and objective flag', js('__neon.save.wp'),
                  {'x': x, 'z': z, 'label': english, 'obj': obj})
            js('__neon.bigmap.open_()')
            check(f'{prefix} restored map status', status().startswith(expected + ' · '), True)
            check(f'{prefix} restored arrival toast', arrive(), expected)

            clicked = js('''([x, z]) => {
                const { bigmap, debug } = __neon;
                debug.foot(x + 30, 0, z);
                bigmap.open_();
                const result = bigmap.tapAt(...bigmap.world2screen(x, z));
                bigmap.redraw();
                return result;
            }''', [x, z])
            check(f'{prefix} opens an icon card', clicked, 'icon')
            check(f'{prefix} generated card', page.locator('#bmcard b').inner_text(), expected)
            check(f'{prefix} generated waypoint', js('__neon.save.wp'),
                  {'x': x, 'z': z, 'label': english, 'obj': 0})
            check(f'{prefix} generated map status', status().startswith(expected + ' · '), True)
            check(f'{prefix} generated arrival toast', arrive(), expected)
            if kind == 'berth':
                other = {'x': x, 'z': z, 'label': 'MEET AT THE BERTH', 'obj': 1}
                check(f'{locale} unrelated waypoint retained', js('''wp => {
                    const { save, gps } = __neon;
                    save.wp = wp;
                    gps.restore();
                    return save.wp;
                }''', other), other)
            check(f'{prefix} no page errors', errors, [])
            page.close()
    assert not failures, failures


def live_place_names(page):
    js = page.evaluate

    def switch(lang):
        # Invoke the real settings control without closing the open map and card.
        js('lang => document.querySelector(`[data-lang="${lang}"]`).click()', lang)

    def labels():
        return [page.locator(selector).text_content() for selector in
                ('#zone', '#objm', '#objs', '#bmcard b')]

    def signs():
        return js('''() => {
            const { L, shopSigns } = __neon;
            return [L.adSigns.find(sign => sign.name === 'Starboard Marina')?.name,
                shopSigns.find(shop => shop.key === 'arms').sign.lines];
        }''')

    js('''() => {
        __neon.debug.foot(-60, 0, 105);
        __neon.mission = { title: 'Back Bay · Midtown', text: 'GO TO Coral Beach (1/2)' };
    }''')
    switch('en')
    page.wait_for_function('''() => document.querySelector('#zone').textContent === 'CORAL BEACH' &&
        document.querySelector('#objs').textContent === 'GO TO Coral Beach (1/2)' ''')
    clicked = js('''() => {
        const { bigmap } = __neon;
        bigmap.open_();
        return bigmap.tapAt(...bigmap.world2screen(40, 233));
    }''')
    assert clicked == 'icon' and page.locator('#bmcard').is_visible()
    english = ['CORAL BEACH', 'Back Bay · Midtown', 'GO TO Coral Beach (1/2)', 'DRIFTWOOD PIER']
    assert labels() == english, labels()
    assert signs() == ['Starboard Marina', ['FIREWORKS', 'TOY BLASTERS']], signs()
    switch('zh')
    assert page.locator('#bmcard').is_visible()
    assert labels() == ['珊瑚海滩', '后湾 · 中城区', '前往珊瑚海滩 (1/2)', '浮木栈桥'], labels()
    assert signs() == ['Starboard Marina', ['FIREWORKS', 'TOY BLASTERS']], signs()
    assert js('__neon.save.wp.label') == 'DRIFTWOOD PIER'
    switch('en')
    assert labels() == english, labels()
    js('''() => {
        __neon.bigmap.close();
        __neon.gps.clear();
        __neon.mission = null;
    }''')
    switch('zh')
    print('PASS live English → Chinese → English place names with objective and map card open', flush=True)


def tidewell_labels(page):
    js = page.evaluate

    def touch_label(label):
        button = page.locator(f'#tbtns button[aria-label="{label}"] b')
        button.wait_for(state='visible', timeout=30000)
        assert button.inner_text() == label

    def switch(lang):
        js('lang => document.querySelector(`[data-lang="${lang}"]`).click()', lang)

    js('__neon.debug.spireWarp()')
    touch_label('电梯')
    print('PASS the Solstice Terrace lift button still says 电梯', flush=True)

    js('''() => {
        const g = __neon, p = g.places.byKey('twCourt');
        g.places.putOutside(p.x, p.z, 0, p.y);
        g.player.onGround = true;
    }''')
    touch_label('叫早')
    switch('en')
    touch_label('WAKE-UP CALL')
    switch('zh')
    touch_label('叫早')
    print('PASS the First Light desk button uses its own label across language switches', flush=True)

    badge_ids = ['Early Riser', 'Palisade Naturalist', 'outfit:golden_ranger_uniform']
    js('''ids => {
        __neon.save.park.badges.push(...ids);
        __neon.debug.park.key('KeyL');
        document.querySelector('#palbum [data-page="tw_lift"]').click();
    }''', badge_ids)
    details = page.locator('#palbum .ai > span').first
    badges = page.locator('#palbum .ab')
    assert details.inner_text() == '起飞 · 船台湾尽头 · 任意'
    assert badges.text_content() == '★ 早起鸟  ★ 崖岸高地博物家'
    switch('en')
    assert details.inner_text() == 'TAKEOFF · INLET HEAD · ANY'
    assert badges.text_content() == '★ EARLY RISER  ★ PALISADE NATURALIST'
    switch('zh')
    assert details.inner_text() == '起飞 · 船台湾尽头 · 任意'
    assert badges.text_content() == '★ 早起鸟  ★ 崖岸高地博物家'
    assert js('__neon.save.park.badges') == badge_ids
    print('PASS the pelican card says 起飞 and the earned badges translate individually', flush=True)

    js('''document.querySelector('#palbum [data-page="crab_salute"]').click()''')
    assert page.locator('#palbum .ar').inner_text() == '奖励：徽章（观潮者）'
    js("__neon.debug.park.key('Escape')")
    print('PASS the computed badge reward translates both its label and badge name', flush=True)

    js('__neon.debug.foot(-10, 0, 67)')
    job, toast = js('''() => {
        const state = __neon.debug.job('tw_wake');
        return [state?.job, document.querySelector('#toast').firstChild?.textContent];
    }''')
    assert job == 'tw_wake'
    page.wait_for_function("document.querySelector('#objm').textContent === '叫早还是叫价'")
    assert toast == '叫早还是叫价'
    print('PASS the original Tidewell job ID still shows 叫早还是叫价', flush=True)


def gps_prompts(page):
    turns = [
        (60, -60, 10, '立即向左稍转'),
        (60, 60, 10, '立即向右稍转'),
        (0, -60, 10, '立即向左转弯'),
        (0, 60, 10, '立即向右转弯'),
        (60, -60, 80, '80 米后向左稍转'),
        (60, 60, 80, '80 米后向右稍转'),
        (0, -60, 80, '80 米后向左转弯'),
        (0, 60, 80, '80 米后向右转弯'),
    ]

    def route(distance, *, turn=None, tail=0, mode='walk', ok=True):
        return page.evaluate('''({ distance, turn, tail, mode, ok }) => {
            const game = __neon, { gps, vehicle } = game;
            const { x, y, z } = gps.here();
            const corner = x + distance;
            const pts = [[x, z], [corner, z]], cum = [0, distance];
            if (turn) {
                pts.push([corner + turn[0], z + turn[1]]);
                cum.push(distance + Math.hypot(...turn));
            }
            const [endX, endZ] = pts[pts.length - 1];
            const target = [endX + tail, endZ];
            if (mode !== 'walk') game.vehicle = { x, y, z, kind: mode === 'fly' ? 'heli' : 'car' };
            try {
                if (mode === 'fly') {
                    // Exercise the real direct route, which stores its distance in the tail.
                    gps.set(...target);
                } else {
                    // Use fixed legs for ground routes so road layout cannot change a fixture.
                    Object.assign(gps.S, {
                        wp: { x: target[0], z: target[1], kind: 'pin' },
                        r: { pts, tail: tail ? target : null, ok }, cum, mode, seg: 1, uiT: 0,
                    });
                }
                gps.update(0);
                return ['#gpsi', '#gpsd'].map(selector => document.querySelector(selector).textContent);
            } finally {
                gps.clear();
                game.vehicle = vehicle;
            }
        }''', dict(distance=distance, turn=turn, tail=tail, mode=mode, ok=ok))

    for forward, side, distance, expected in turns:
        prompt, _ = route(distance, turn=[forward, side])
        assert prompt == expected, (expected, prompt)
        print(f'PASS GPS banner {expected}', flush=True)

    for options, expected in [
        (dict(distance=480), ['继续直行 480 米', '480 米 · 1 分钟']),
        (dict(distance=1260), ['继续直行 1.3 公里', '1.3 公里 · 3 分钟']),
        (dict(distance=480, mode='fly'), ['继续飞行 480 米', '480 米 · 不到 1 分钟']),
        (dict(distance=1960, mode='fly'), ['继续飞行 2.0 公里', '2.0 公里 · 1 分钟']),
        (dict(distance=30), ['即将到达', '30 米 · 不到 1 分钟']),
        (dict(distance=20, tail=60, mode='drive'), ['离开车道 · 前方请步行', '80 米 · 不到 1 分钟']),
        (dict(distance=20, tail=60), ['直行，离开步道', '80 米 · 不到 1 分钟']),
        (dict(distance=20, tail=60, ok=False),
         ['直行，离开步道', '80 米 · 不到 1 分钟 · 无可用路线，直线导航']),
    ]:
        actual = route(**options)
        assert actual == expected, (expected, actual)
        print(f'PASS GPS banner and details {expected}', flush=True)

    toasts = page.evaluate('''() => {
        const game = __neon, { gps, mission, story } = game;
        const { x, z } = gps.here();
        const { starState, J } = story;
        const { sideOpen } = J;
        const toast = document.querySelector('#toast');
        const read = () => [toast.firstChild.textContent, toast.querySelector('small').textContent];
        try {
            story.starState = () => ({ target: null });
            J.sideOpen = () => [];
            gps.toObjective();
            const noObjective = read();

            story.starState = () => ({ target: [x + 80, z] });
            game.mission = null;
            gps.toObjective();
            const objective = read();

            story.starState = () => ({ target: null });
            J.sideOpen = () => [{ giver: 'mart', title: 'FIZZ RUN' }];
            gps.toObjective();
            const sideJob = read();

            gps.set(x, z);
            gps.update(0);
            return [noObjective, objective, sideJob, read()];
        } finally {
            gps.clear();
            story.starState = starState;
            J.sideOpen = sideOpen;
            game.mission = mission;
        }
    }''')
    for actual, expected in zip(toasts, [
        ['目前没有进行中的目标', '按 M 打开地图并点选任意地点设置导航'],
        ['导航已设定', '当前目标'],
        ['导航已设定', '支线委托 · 汽水急送'],
        ['已抵达目的地', '路径点'],
    ], strict=True):
        assert actual == expected, (expected, actual)
        print(f'PASS GPS toast {expected}', flush=True)


def check(browser, phone, shots):
    w, h = (390, 844) if phone else (1280, 720)
    page = browser.new_page(viewport={'width': w, 'height': h}, has_touch=phone,
                            locale='zh-TW' if phone else 'en-AU')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    js = page.evaluate
    page.set_default_timeout(90000)

    def click(selector):
        page.locator(selector).click()

    def assert_chinese(text, selector):
        assert re.search('[一-鿿]', text), (selector, text)

    def chinese(selector):
        assert_chinese(page.locator(selector).inner_text(), selector)

    def show_toast(title, sub=''):
        # Read the rendered toast before a later game frame can replace it.
        return js('''([title, sub]) => {
            __neon.hud.toast(title, sub);
            const toast = document.querySelector('#toast');
            return [toast.innerText, toast.textContent, toast.querySelector('small')?.innerText];
        }''', [title, sub])

    def fits(selector):
        bad = page.locator(selector).evaluate_all("""els => els.filter(el => {
            const r = el.getBoundingClientRect();
            return r.width && (r.left < -1 || r.right > innerWidth + 1 ||
                el.scrollWidth > el.clientWidth + 2 ||
                (getComputedStyle(el).overflowY === 'hidden' && el.scrollHeight > el.clientHeight + 2));
        }).map(el => [el.id || el.className, el.scrollWidth, el.clientWidth])""")
        assert not bad, (w, bad)

    def shot(name):
        if shots:
            shots.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=shots / ('T-020a-' + name + '.jpg'), quality=86)

    page.goto((Path(ROOT) / 'dist/index.html').as_uri() + '?debug')
    page.wait_for_function("window.__neon?.debug && document.querySelector('#go').offsetParent", timeout=180000)
    assert js('document.documentElement.lang') == ('zh-CN' if phone else 'en')
    if phone:
        chinese('#go')
        chinese('#tkeys')
        fits('#title, #title .card, #ctlpick, #go, #tkeys')
        shot('phone')
    else:
        assert page.locator('#go').inner_text() == 'CLICK TO START'
    click('#go')
    page.wait_for_function('__neon.started && document.querySelector("#title").hidden')
    click('#bgear')
    click('[data-lang=en]')
    assert page.locator('#settings h3').inner_text() == 'PAUSED'
    click('[data-lang=zh]')
    assert js("localStorage.getItem('neon-lang')") == 'zh'
    assert js("document.querySelector('[data-lang=zh]').ariaPressed") == 'true'
    for selector in ['#settings h3', '#sresume', '#stuntc', '#hp span', '#keys']:
        chinese(selector)
    fits('#settings, #settings .panel, #settings button')
    click('#sresume')
    toast, _, _ = show_toast('ABOARD THE PLACES', 'CHECKPOINT 7/12')
    assert_chinese(toast, '#toast')
    assert 'PLACES' not in toast and '7' in toast and '12' in toast, toast
    toast, _, _ = show_toast('NOT ENOUGH CASH: PLACES IS $1,234')
    assert_chinese(toast, '#toast')
    assert '$1,234' in toast, toast
    _, raw, _ = show_toast('FUTURE ENGLISH KEY 987', '$1,234 / 09:30')
    assert raw == 'FUTURE ENGLISH KEY 987$1,234 / 09:30'
    _, _, sub = show_toast('PALISADE CHAPTER COMPLETE', [
        '+$1,500', 'PHOTO FILTER: INSTANT (F IN THE ALBUM)', 'BADGE: PALISADE NATURALIST'
    ])
    assert sub == (
        '+$1,500 · 照片滤镜：即显（在图鉴中按 F 切换） · 徽章：崖岸高地博物家'
    )
    toast, _, sub = show_toast('TURN LEFT IN 80 M', 'KEEP THIS IN THE ALBUM')
    assert '80 米后向左转弯' in toast, toast
    assert sub == 'KEEP THIS IN THE ALBUM'
    if not phone:
        gps_prompts(page)
    click('#bmap')
    page.wait_for_function('__neon.bigmap.open')
    chinese('#bmhead')
    chinese('#bmleg [data-cat=place]')
    fits('#bmhead, #bmleg, #bmstat')
    click('#bmx')

    for menu, selector in [('mart', '#shopl li:first-child span'), ('salon', '#shopl li:first-child b'),
                           ('listings_realty', '#shopt')]:
        js('kind => __neon.places.openShop(kind)', menu)
        chinese(selector)
        fits('#shop, #shopl, #shopf')
        js('__neon.places.closeShop()')

    if not phone:
        live_place_names(page)

    # First conversation: the visible typed span, not the hidden remainder.
    js("__neon.debug.warp('bar')")
    page.wait_for_function(r"/[\u4e00-\u9fff]/.test(document.querySelector('#sub .txt span')?.textContent)")
    fits('#sub')
    js('__neon.debug.skip()')
    page.wait_for_function('!__neon.cut.active')
    page.wait_for_function('!__neon.rules.walking && !__neon.busy && !__neon.inside')
    js('__neon.debug.foot(-10, 0, 67)')
    for job in ['fizz', 'paper', 'cold']:
        toast = js('''id => {
            __neon.debug.job(id);
            return document.querySelector('#toast').firstChild?.textContent;
        }''', job)
        assert toast, job
        page.wait_for_function("title => document.querySelector('#objm').textContent === title", arg=toast)
        chinese('#objm')
        chinese('#objs')
        fits('#obj, #hint, #toast')
        if job == 'paper':
            assert re.search(r'\d+/\d+', page.locator('#objs').inner_text())
            if not phone:
                page.wait_for_timeout(350)
                shot('desktop')

    js("""() => {
        const g = __neon, d = g.debug;
        d.time(10); g.env.setWeather('clear'); g.env.w.rain = 0;
        d.park.sunny(); d.park.talk();
    }""")
    chinese('#psay span')
    fits('#psay')
    js("""() => {
        const { park } = __neon.save;
        park.filters.push('instant');
        park.filter = 'instant';
        __neon.debug.park.key('KeyL');
    }""")
    chinese('#palbum .ah b')
    assert page.locator('#palbum .af').inner_text() == '滤镜：即显 (F)'
    assert js("""() => {
        const count = document.querySelectorAll('#palbum .ac').length;
        for (let i = 0; i < count; i++) {
            if (document.querySelector('#palbum .ar').textContent === '奖励：滤镜（即显）') return true;
            __neon.debug.park.key('ArrowRight');
        }
        return false;
    }""")
    fits('#palbum, #palbum .ah')
    js("__neon.debug.park.key('Escape')")
    if phone:
        tidewell_labels(page)
    click('#bgear')
    click('[data-lang=en]')
    assert page.locator('#objm').inner_text() == ('WAKE-UP CALL' if phone else 'COLD FEET')
    assert page.locator('#bmleg [data-cat=place]').text_content() == 'PLACES'
    if not phone:
        click('[data-lang=zh]')
    page.reload()
    page.wait_for_selector('#go', timeout=180000)
    assert js('document.documentElement.lang') == ('en' if phone else 'zh-CN')
    assert not errors, errors
    page.close()
    print(f'PASS {w}x{h} title, switch, HUD, fallback, patterns, map, shops, subtitles, jobs, ranger, album, persistence', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--shots', type=Path)
    args = parser.parse_args()
    coverage()
    stale_dialogue()
    with sync_playwright() as p:
        b = p.chromium.launch(args=ARGS, executable_path=CHROME if Path(CHROME).exists() else None)
        try:
            boat_pins(b)
            for mobile in [False, True]:
                check(b, mobile, args.shots)
        finally:
            b.close()
