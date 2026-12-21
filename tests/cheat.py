"""Protect the cheat console, touch controls, and vehicle-mounted tank impacts."""
import json
from pathlib import Path

from common import run_cases
from smoke import run


# Console and localized feedback
def localized_toasts(page, check):
    cases = [
        ('HEAVYMETAL', 'DISCO TANK DELIVERED', '迪斯科坦克已送达'),
        ('ROTORWASH', 'CHOPPER ON THE DECK', '直升机已就位'),
        ('TWOWHEELS', 'ONE COMET, KEYS IN', 'Comet 跑摩已就位，钥匙插着呢'),
        ('TWOWHEELS', 'NO COMET TO SPARE', '没有空闲的 Comet 跑摩', 'no bike'),
        ('PITSTOP', 'PANEL-BEATEN AND GOOD AS NEW', '钣金修好了，车辆焕然一新', 'tank'),
        ('PITSTOP', 'ROTORS BALANCED, GOOD AS NEW', '旋翼已调平，马上焕然一新', 'heli'),
        ('PITSTOP', 'NOTHING TO FIX AROUND HERE', '附近没有车可修', 'offshore'),
        ('NIGHTSHIFT', 'LIGHTS OUT, NEON ON', '天黑了，霓虹亮了'),
        ('NIGHTSHIFT', 'BACK TO GOLDEN HOUR', '回到金色黄昏'),
        ('STORMFRONT', 'HERE COMES THE RAIN', '大雨来啦'),
        ('STORMFRONT', 'SKIES CLEARING', '天要放晴了'),
        ('CLEARSKIES', 'NOT A CLOUD IN SIGHT', '晴空万里'),
        ('GREYSKIES', 'CLOUDS ROLLING IN', '乌云涌过来了'),
        ('DRIZZLE', 'SLICK STREETS AHEAD', '前方路滑'),
        ('PEASOUP', "CAN'T SEE THE PIER FROM HERE", '雾太浓，连码头都看不见了'),
        ('LOWPROFILE', 'COAST PATROL FORGOT YOUR FACE', '海岸巡逻队已经忘了你长啥样'),
        ('TIPJAR', 'BIG TIPPER: $200,000', '豪爽小费：$200,000'),
        ('MOONBOOTS', 'LOW GRAVITY ON', '低重力已开启'),
        ('MOONBOOTS', 'GRAVITY RESTORED', '重力已恢复'),
        ('NEONRIDE', 'EVERY RIDE HOT PINK', '全城座驾换上亮粉漆'),
        ('NEONRIDE', 'FACTORY PAINT RESTORED', '原厂车漆已恢复'),
        ('SPARKCRATE', 'ZIZI SENDS HER REGARDS: 1-5 OR Q TO PICK', 'Zizi 送来问候：按 1–5 或 Q 切换装备'),
        ('FINSUP', 'THE WATER HERE IS TOO SHALLOW FOR A SHARK', '这里水太浅，鲨鱼游不过来', 'land'),
        ('HIGHTIDE', 'SPLASH. MIND THE CURRENT PAST THE REEF', '扑通！小心礁石外的水流'),
        ('FINSUP', 'SOMETHING IS CIRCLING...', '有东西在打转……', 'offshore'),
        ('REWIND', 'TAPE REWOUND: STORY, WARDROBE, HAIR AND BLASTERS RESET', '录像带已倒回：剧情、衣柜、发型和冲击枪已重置'),
    ]
    check('toast cases cover every executable cheat', {case[0] for case in cases},
          set(page.locator('#codes button').all_text_contents()))
    index = json.loads((Path(__file__).resolve().parents[1] / 'src/i18n/strings.en.json').read_text(encoding='utf8'))
    check('all cheat toast lines are in the English catalogue',
          [en for _, en, _, *_ in cases if not index.get(en, '').startswith('src/cheats/cheats.js:')], [])

    # Freeze simulation while exercising the real handlers and reading the toast they just wrote.
    for lang, title in [('en', 'CHEAT ACTIVATED: '), ('zh', '秘籍已激活：')]:
        actual = page.evaluate("""([lang, cases]) => {
            const g = __neon, { debug: d, env, vehicles } = g;
            const setLang = lang => document.querySelector(`[data-lang=${lang}]`).click();
            const toast = document.querySelector('#toast');
            const read = () => [toast.firstChild?.data, toast.querySelector('small')?.textContent];
            setLang(lang);
            g.paused = true;
            d.foot(-10, 0, 67);
            d.time(12);
            env.setWeather('clear');
            g.player.lowGravity = false;
            vehicles.setNeon(false);
            return cases.map(([code, setup]) => {
                if (setup === 'tank' || setup === 'heli') {
                    const v = setup === 'tank' ? vehicles.tank : vehicles.helis.find(h => h.hi === 0);
                    d.foot(v.x, v.y, v.z);
                }
                if (setup === 'land') d.foot(-10, 0, 67);
                if (setup === 'offshore') d.foot(0, -1.74, 300);
                const bikes = setup === 'no bike' ? vehicles.cars.filter(c => c.kind === 'bike' && !c.driven) : [];
                for (const bike of bikes) bike.driven = true;
                const cash = g.money;
                const accepted = d.cheat(code);
                for (const bike of bikes) bike.driven = false;
                const result = { accepted, rendered: read() };
                if (code === 'TIPJAR') {
                    setLang(lang === 'en' ? 'zh' : 'en');
                    result.switched = read();
                    setLang(lang);
                    result.restored = read();
                    result.cash = g.money - cash;
                }
                return result;
            });
        }""", [lang, [[code, *setup] for code, _, _, *setup in cases]])
        for (code, en, zh, *_), result in zip(cases, actual, strict=True):
            rendered = [title + code, en if lang == 'en' else zh]
            check(f'{lang} {code} toast ({en})', [result['accepted'], result['rendered']], [True, rendered])
            if code == 'TIPJAR':
                switched = ['秘籍已激活：' + code, zh] if lang == 'en' else ['CHEAT ACTIVATED: ' + code, en]
                check(f'{lang} TIPJAR switches both visible lines and keeps one payment',
                      [result['switched'], result['restored'], result['cash']], [switched, rendered, 200000])


def cheat(page, check):
    js = page.evaluate
    cmd = page.locator('#cmd')
    cash = js('__neon.money')
    page.keyboard.press('KeyT')
    check('T captures input', js('__neon.cheats.open && __neon.input.typing && !document.querySelector("#console").hidden'))

    def submit(text):
        cmd.fill(text)
        cmd.press('Enter')

    submit('help')
    help_text = page.locator('#log').inner_text()
    check('HELP lists codes and stays open', cmd.is_visible() and 'TIPJAR' in help_text and 'LOWPROFILE' in help_text)
    # T-079 (owner report): after HELP, a click in the long list takes focus off the input; Escape must still close
    page.locator('#log').click()
    page.evaluate('document.activeElement && document.activeElement.blur()')
    check('focus left the input after HELP', js('document.activeElement !== document.querySelector("#cmd")'))
    page.keyboard.press('Escape')
    check('Escape closes the console after HELP, focus elsewhere', js('!__neon.cheats.open && !__neon.input.typing && document.querySelector("#console").hidden'))
    page.keyboard.press('KeyT')
    check('console reopens after that', js('__neon.cheats.open'))
    page.locator('#log').click()
    check('a click in the log puts the cursor back in the input', js('document.activeElement === document.querySelector("#cmd")'))
    submit('UNKNOWN123')
    check('unknown code reports error', 'UNKNOWN CODE' in page.locator('#log .err').last.inner_text())
    check('rejected code leaves console open and cash alone', [cmd.is_visible(), js('__neon.money')], [True, cash])
    submit('  tipJar  ')
    check('trimmed mixed case adds $200,000 once', js('__neon.money'), cash + 200000)
    check('success releases controls', js('!__neon.cheats.open && !__neon.input.typing && document.querySelector("#console").hidden'))
    page.keyboard.press('Backquote')
    cmd.fill('TIPJAR')
    cmd.press('Escape')
    check('Escape cancels the command', [cmd.is_visible(), js('__neon.money')], [False, cash + 200000])

    page.keyboard.press('KeyT')
    # The touch list is hidden in keyboard mode. Exercise the actual button handler.
    page.locator('#codes button', has_text='MOONBOOTS').evaluate('b => b.click()')
    check('code button toggles gravity and closes', js('__neon.player.lowGravity && !__neon.cheats.open'))
    check('second toggle restores gravity', js('__neon.debug.cheat("MOONBOOTS") && !__neon.player.lowGravity'))
    check('blank input ignored', js('__neon.debug.cheat("  ")'), False)
    for code, weather in [('DRIZZLE', 'rain'), ('PEASOUP', 'fog'), ('GREYSKIES', 'cloudy'),
                          ('STORMFRONT', 'storm'), ('STORMFRONT', 'clear'), ('DRIZZLE', 'rain'),
                          ('CLEARSKIES', 'clear')]:
        check(f'{code} sets {weather}', js('c => __neon.debug.cheat(c) && __neon.env.weather', code), weather)

    # T-050: rain has awning drips only; the ground-splash point sprites (they read as rows of arcs) are gone
    check('rain has no ground splashes', js("() => { const g = __neon.env.splash.geometry; return [g.attributes.position.count, !!g.attributes.aKind]; }"), [64, False])

    check('night then dusk', js("""() => {
        const {debug:d, env} = __neon;
        d.time(12);
        return [1, 2].map(() => d.cheat('NIGHTSHIFT') && env.target);
    }"""), [22.5, 19.7])
    check('clear heat', js("""() => {
        const g = __neon;
        g.debug.wanted(3);
        return g.wanted === 3 && g.debug.cheat('LOWPROFILE') && g.wanted === 0;
    }"""))
    check('neon paint toggles both ways', js("""() =>
        [1, 2].map(() => __neon.debug.cheat('NEONRIDE') && __neon.vehicles.neon)
    """), [True, False])
    check('bike delivered nearby', js("""() => {
        const g = __neon, p = g.player.pos;
        g.debug.foot(-10, 0, 67);
        return g.debug.cheat('TWOWHEELS') && g.vehicles.cars.some(c =>
            c.kind === 'bike' && !c.ai && !c.off && Math.hypot(c.x-p.x, c.z-p.z) < 6);
    }"""))
    check('rewind clears progress and keeps cash', js("""() => {
        const g = __neon, d = g.debug;
        d.chapter(2);
        d.own('villa');
        d.cheat('REWIND');
        return [d.chapter(), g.save.homes, g.money];
    }"""), [0, [], cash + 200000])
    js('__neon.debug.cheat("HIGHTIDE")')
    page.wait_for_function('__neon.debug.swim().wet')
    check('swimming offshore', js('__neon.debug.swim().depth > 1'))
    localized_toasts(page, check)


# Tank aim and impacts at different elevations
TANK = """() => {
    const g=__neon, vs=g.vehicles, puff=g.fx.puff, rows=[];
    g.debug.leave();
    let muzzle;
    g.fx.puff=(x,y,z)=>{muzzle=[x,y,z]};
    try {
        for(const [x,y,z] of [[-10,0,67],[540,14,42],[700,30,-95]]) {
            const t=vs.spawnTank(x,z,0,y);
            t.cool=0; t.recoil=0; t.elev=.1; t.turretYaw=.4;
            vs.update(0,{throttle:0,steer:0},g.cam,g.player);
            t.barrel.geometry.computeBoundingBox();
            const end=t.barrel.localToWorld(t.group.position.clone().set(0,0,t.barrel.geometry.boundingBox.max.z));
            rows.push(vs.fire() && Math.abs(t.y-y)<.1 && end.distanceTo(end.clone().set(...muzzle))<.05);
        }
    } finally {g.fx.puff=puff; vs.removeTank();}
    return rows;
}"""

IMPACTS = """() => {
    const g=__neon, vs=g.vehicles, ctl={throttle:0,steer:0}, old=vs.onBoom;
    const rows=[];
    let hit;
    vs.onBoom=(x,y,z)=>{hit=[x,y,z]};
    function shoot(x,y,z,yaw) {
        hit=null;
        const t=vs.spawnTank(x,z,yaw,y);
        Object.assign(t,{elev:.02,turretYaw:0,cool:0,recoil:0});
        if(!vs.fire()) throw Error('no shell');
        for(let i=0;i<120 && !hit;i++) vs.update(1/30,ctl,g.cam,g.player);
        return hit;
    }
    try {
        // A short target in the same lane at three elevations. Only the normal
        // solid query can intercept the shell at this range.
        for(const [x,y,z] of [[-10,0,67],[540,14,42],[700,30,-95]]) {
            const block={x0:x-1,x1:x+1,z0:z+10,z1:z+12,h:y+4};
            g.L.solids.push(block);
            try {
                const q=shoot(x,y,z,0);
                rows.push(!!q && q[2]>block.z0 && q[2]<block.z1 && q[1]>y+2);
            } finally {g.L.solids.pop();}
        }
        const slope=shoot(505,0,43,Math.PI);
        rows.push(!!slope && slope[1]>1 && Math.abs(g.L.surf.at(slope[0],slope[2])-slope[1])<.3);
        const under=shoot(-390,0,81,Math.PI);
        rows.push(!!under && under[2]<45);
    } finally {vs.onBoom=old; vs.removeTank();}
    return rows;
}"""


def tank_collision(page, check):
    js = page.evaluate
    check('muzzle matches barrel on street, terrace and summit', js(TANK), [True]*3)
    check('street, terrace, summit targets, slope impact and deck clearance', js(IMPACTS), [True]*5)


if __name__ == '__main__':
    run_cases(
        ('console', lambda _: run(cheat)),
        ('tank-collision', lambda _: run(tank_collision)),
    )
