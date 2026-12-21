"""Protect district registration, address resolution, and bilingual street navigation."""
import json
import subprocess
import sys
from collections import Counter
from itertools import product
from pathlib import Path

from common import ARGS, CHROME, ROOT, boot, run_cases, sync_playwright, wait_world
from smoke import run


# Addresses before and after progressive loading
# Include cuts on both sides of the legacy seams and all five Tidewell zones.
PROBES = [
    ('Driftwood deck', 40, 200, None, 'old', 'O7', 'Driftwood Pier', '浮木栈桥'),
    ('Starlight deck', 272, 125, None, 'old', 'O8', 'Starlight Pier', '星光栈桥'),
    ('Marina deck', -790, 211, None, 'key', 'K10', 'Starboard Marina', '右舷码头'),
    ('Crystal Springs', -1004, 476, 'water', 'park', 'S6', 'Crystal Springs', '水晶泉'),
    ('Lantern diner', 494, 304, None, 'lantern', 'L1', 'Toll Court', '收费亭广场'),
    ('Halcyon deck', -390, 53, 'deck', 'old', 'O9', 'Halcyon Causeway', '晴湾跨海堤道'),
    ('Halcyon water', -390, 53, 'water', None, None, 'Open Water', '开阔水域'),
    ('Seawall inside', -50, -149.9, None, 'old', 'O1', 'Back Bay', '后湾'),
    ('Seawall outside', -50, -150.1, None, None, None, 'Open Water', '开阔水域'),
    ('Pier start land', 40, 149.9, None, 'old', 'O6', 'Coral Beach', '珊瑚海滩'),
    ('Pier start deck', 40, 150.1, None, 'old', 'O7', 'Driftwood Pier', '浮木栈桥'),
    ('Dockside west', -890.1, 82, None, 'key', 'K9', 'Tradewind Docks', '信风港区'),
    ('Dockside east', -889.9, 82, None, 'key', 'K10', 'Starboard Marina', '右舷码头'),
    ('Headland north', 640, 5.9, None, 'palisade', 'P7', 'Picnic Ledge', '野餐台地'),
    ('Headland south', 640, 6.1, None, 'palisade', 'P8', 'Summit Gardens', '峰顶花园'),
    ('Islet north', 482, 323.9, None, 'lantern', 'L1', 'Toll Court', '收费亭广场'),
    ('Islet south', 482, 324.1, None, 'lantern', 'L2', 'Lookout Point', '望潮角'),
    ('Tidewell yard', -550, 380, None, 'tidewell', 'T1', 'Slipway Reach', '船台湾'),
    ('Tidewell exchange', -474, 368, None, 'tidewell', 'T2', 'Auction Quay', '拍卖码头'),
    ('Tidewell square', -356, 387, None, 'tidewell', 'T3', 'Tank Square', '水塔广场'),
    ('Tidewell housing', -508, 436, None, 'tidewell', 'T4', 'Shift Row', '轮班街'),
    ('Tidewell court', -376, 468, None, 'tidewell', 'T5', 'First Light', '晨光里'),
    ('Tidewell inlet cut', -520, 354, None, None, None, 'Open Water', '开阔水域'),
]


def snapshot(page):
    return page.evaluate("""probes => ({
        full: __neon.worldFullyBuilt,
        tidewellAttached: !!__neon.districts.byName.tidewell.group.parent,
        rows: probes.map(([, x, z, surface]) => ['en', 'zh-CN'].map(lang =>
            __neon.debug.where(x, z, { surface: surface ?? undefined, lang }))),
    })""", PROBES)


def check_resolver(page, check):
    page.wait_for_function("window.__neon?.debug && document.getElementById('go').offsetParent",
                           timeout=180_000)
    before = snapshot(page)
    check('title before remote detail attaches', [before['full'], before['tidewellAttached']], [False, False])

    page.evaluate("() => { document.getElementById('go').click(); __neon.paused = true; }")
    wait_world(page)
    after = snapshot(page)
    check('remote details finished', [after['full'], after['tidewellAttached']], [True, True])

    for (tag, _, _, _, district, local, en, zh), early, late in zip(PROBES, before['rows'], after['rows']):
        for expected, a, b in zip((en, zh), early, late):
            check(f'{tag} · {expected}', (a['district'], a['neighbourhood'], a['name']), (district, local, expected))
            check(f'{tag} · {expected} after detail', {**a, 'ready': True}, b)
    check('readiness belongs to the queried district', [
        before['rows'][5][0]['ready'], before['rows'][19][0]['ready'], after['rows'][19][0]['ready'],
    ], [True, False, True])

    more = page.evaluate("""() => {
        const g = __neon, d = g.debug, p = g.L.places.club;
        const keys = ({ region, district, neighbourhood, street }) => [region, district, neighbourhood, street];
        const outside = d.where(p.x, p.z);
        d.inside('club');
        const inside = d.where();
        const explicit = d.where(40, 200);
        document.querySelector('[data-lang="zh"]').click();
        const translated = d.where();
        const backAvenue = d.where(-50, -68);
        document.querySelector('[data-lang="en"]').click();
        d.exitRoom();
        const exit = d.where();
        const uphill = d.where(-1001, 318, { lang: 'en' }).nearest;
        const tower = d.where(-1000, 318, { lang: 'en' }).nearest;
        const highPhase = d.where(-356, 387, { phase: 99 });
        const oldPhase = d.where(-356, 387, { phase: 1 });
        const bridge = d.where(-390, 53, { surface: 'deck' });
        const below = d.where(-390, 53, { surface: 'water' });
        const boat = g.vehicle;
        g.vehicle = { boat: true, x: -390, y: -0.6, z: 53 };
        const aboard = d.where();
        g.vehicle = boat;
        const main = d.where(-380, 420);
        const market = d.where(-420, 368, { lang: 'zh' });
        return {
            outside: [outside.place, outside.door?.id, outside.door?.m],
            indoor: [keys(outside), keys(inside), inside.place, inside.door?.id, inside.door?.m],
            translated: [translated.districtName, translated.place, translated.door?.name, backAvenue.street],
            explicit: explicit.neighbourhood, exit: [exit.district, exit.door?.id],
            exact: [tower.id, tower.m, tower.bearing], east: [uphill.id, uphill.m, uphill.bearing],
            phase: [highPhase.neighbourhood, highPhase.place, oldPhase.neighbourhood, oldPhase.region],
            bridge: [bridge.street, bridge.place, below.street, below.place, below.door, aboard.surface, aboard.neighbourhood],
            roads: [main.street, market.street],
        };
    }""")
    check('entrance at ground level', more['outside'], ['Club Prism', 'club', 0])
    check('indoor coordinates resolve through the outdoor door', more['indoor'][0], more['indoor'][1])
    check('indoor place and door', more['indoor'][2:], ['Club Prism', 'club', 0])
    check('language switch updates names and streets', more['translated'],
          ['老城区', 'Club Prism 夜店', 'Club Prism 夜店', '后街 2 路'])
    check('explicit coordinates override indoor actor', more['explicit'], 'O7')
    check('outdoor address after exit', more['exit'], ['old', 'club'])
    check('distance and bearing at the anchor', more['exact'], ['firewatch', 0, None])
    check('compass bearing east to the anchor', more['east'], ['firewatch', 1, 90])
    check('phase bounds preserve released Tidewell', more['phase'], ['T3', 'Tidewell Water Tower', None, 'Outer'])
    check('bridge address and boat below it', more['bridge'],
          ['Halcyon Causeway', 'Halcyon Causeway', None, None, None, 'water', None])
    check('Tidewell street names', more['roads'], ['Main Street', '市场路'])


def resolver_case(_argv):
    import sys

    sys.stdout.reconfigure(encoding='utf-8')
    results = []

    def check(tag, actual, expected):
        passed = actual == expected
        results.append(passed)
        detail = '' if passed else f' (expected {expected!r}, got {actual!r})'
        print(f"{'PASS' if passed else 'FAIL'} {tag}{detail}", flush=True)

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=CHROME, headless=True, args=ARGS)
        page = browser.new_page(viewport={'width': 480, 'height': 270}, locale='en-US')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        try:
            page.goto((Path(ROOT) / 'dist/index.html').as_uri() + '?debug')
            check_resolver(page, check)
        finally:
            browser.close()
            check('no page errors', errors, [])
            print(f'{sum(results)}/{len(results)} passed', flush=True)
    raise SystemExit(0 if all(results) else 1)


# Bilingual address walk and directions
# Stops are on the rear walk, west sidewalk/zebras and central boardwalk.
# The approach stops precede their decisions, independently of the pole positions.
STOPS = [
    ("rear walk", -50, -136, "O1"),
    ("central return approach", -15, -136, None),
    ("central return", -8.8, -136, None),
    ("Back Avenue 2 north", -8.8, -85, None),
    ("Back Avenue 2 south", -8.8, -58, None),
    ("Midtown", -8.8, -35, "O2"),
    ("Back Avenue 1 north", -8.8, -19, None),
    ("Back Avenue 1 south", -8.8, 8, None),
    ("Deco Row", -8.8, 22, "O3"),
    ("Lumina north", -8.8, 34, None),
    ("Lumina Boulevard", -8.8, 53, "O4"),
    ("Lumina south", -8.8, 67, None),
    ("promenade", -15, 73, "O5"),
    ("boardwalk", -15, 85, None),
    ("sand", -15, 116, "O6"),
]
NAMES = {
    "O1": ("Back Bay", "后湾"),
    "O2": ("Midtown", "中城区"),
    "O3": ("Deco Row", "装饰艺术街"),
    "O4": ("Lumina Boulevard", "流光大道"),
    "O5": ("The Promenade", "海滨步道"),
    "O6": ("Coral Beach", "珊瑚海滩"),
}
DIRECTIONS = {
    "O1": (
        ("Coral Beach", "central return", "west sidewalk", "Back Avenue 2", "Back Avenue 1",
         "Lumina Boulevard", "The Promenade", "sand"),
        ("珊瑚海滩", "中间的出口", "西侧人行道", "后街二路", "后街一路", "流光大道", "海滨步道", "沙滩"),
    ),
    "O6": (
        ("Back Bay", "central boardwalk", "The Promenade", "west-side crossings",
         "Lumina Boulevard", "Back Avenue 1", "Back Avenue 2", "Turn west", "rear walk"),
        ("后湾", "中央木栈道", "海滨步道", "西侧斑马线", "流光大道", "后街一路", "后街二路", "后侧步道", "向西转"),
    ),
}

BEACH, BAY = "CORAL BEACH", "BACK BAY"
ARROWS = {
    "south": {
        "rear walk": [("return-centre", None, "south")],
        "central return approach": [("return-centre", None, "south")],
        "Back Avenue 2 north": [("back-2-north", BEACH, "south"), ("back-2-south", None, "south")],
        "Back Avenue 1 north": [("back-1-north", BEACH, "south"), ("back-1-south", None, "south")],
        "Lumina north": [("lumina-north", BEACH, "south"), ("lumina-south", None, "south")],
        "Lumina south": [("boardwalk-2", BEACH, "south")],
    },
    "north": {
        "sand": [("beach-return", BAY, "north")],
        "boardwalk": [("boardwalk-2", BAY, "north")],
        "Lumina south": [("lumina-south", BAY, "north"), ("lumina-north", None, "north")],
        "Back Avenue 1 south": [("back-1-south", BAY, "north"), ("back-1-north", None, "north")],
        "Back Avenue 2 south": [("back-2-south", BAY, "north"), ("back-2-north", None, "north")],
        "central return": [("return-centre", BAY, "west")],
    },
}

WALK = """({stops, locale, hour, arrows, names}) => {
    const g = __neon, {debug, player, env, camera, renderer, L} = g;
    const dt = 1 / 30;
    const hud = {game: g, env, vehicles: g.vehicles, heading: 0, camYaw: 0, blips: []};
    const ctl = {move: 0, strafe: 0, sprint: false, jump: false};
    let now = performance.now();
    g.paused = true;
    document.querySelector(`[data-lang="${locale}"]`).click();
    debug.gfx('low');
    debug.time(hour);
    env.speed = 0;
    env.setWeather('clear');
    env.update(0);

    // Only the initial spawn is placed. Movement and static collisions below
    // are the regular courier update, at a fixed rate for software rendering.
    const [, x0, z0] = stops[0];
    g.swim.sleep(g.cam);
    debug.foot(x0, L.surf.at(x0, z0), z0);
    player.onGround = true;
    player.leap = false;

    function address() {
        Object.assign(hud, {focus: g.focus(), inVehicle: g.vehicle, heading: player.yaw, camYaw: player.yaw});
        g.hud.update(dt, hud, now);
        return debug.where();
    }

    function card(name) {
        // Open the same search and result card as the keyboard UI. Opening
        // the map needs an unpaused game, so do that within this browser task.
        g.paused = false;
        debug.key('KeyM');
        const opened = g.bigmap.open;
        const search = document.getElementById('bmsearch');
        let title, directions, pin;
        if (opened) {
            search.focus();
            search.value = name;
            search.dispatchEvent(new Event('input', {bubbles: true}));
            search.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', code: 'Enter', bubbles: true}));
            title = document.getElementById('bmcard-title')?.textContent;
            directions = document.getElementById('bmcard-desc')?.textContent;
            pin = g.bigmap.pois.find(p => p.walk && p.name === name);
            debug.key('Escape');
        }
        g.paused = true;
        return {opened, title, directions, pin: pin && [pin.x, pin.z, debug.where(pin.x, pin.z).neighbourhood],
                closed: !g.bigmap.open, noWaypoint: !g.gps.wp};
    }

    function sightline(id, label, direction) {
        const site = L.wayfinding?.find(site => site.id === id);
        if (!site || site.blocked) return {issue: site?.blocked || 'missing site'};
        const axis = {north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0]}[direction];
        const pointsAhead = b => axis[0] * (b.tip[0] - site.x) + axis[1] * (b.tip[2] - site.z) > 0.25;
        const blade = site.blades.find(b => (b.label || null) === label);
        if (!blade || !pointsAhead(blade)) return {issue: 'missing ' + direction + ' arrow'};

        const vector = (x, y, z) => camera.position.clone().set(x, y, z);
        const [tx, ty, tz] = blade.tip;
        const eye = player.pos.clone();
        eye.y += 1.65;
        // Aim from eye height at the blade without moving closer or zooming.
        // Test the rendered pink mark in the narrow area around the arrowhead.
        const centre = vector(site.x, ty, site.z).lerp(vector(tx, ty, tz), 0.72);
        debug.shot([...eye.toArray(), ...centre.toArray()]);
        const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        const project = point => {
            const p = point.project(camera);
            return [(p.x + 1) * w / 2, (p.y + 1) * h / 2];
        };
        const [sx, sy] = project(centre.clone());
        const [tipX] = project(vector(tx, ty, tz));
        const [baseX] = project(vector(site.x, ty, site.z));
        const width = Math.abs(tipX - baseX);
        const radius = Math.max(2, Math.min(18, Math.ceil(width * 0.35)));
        const span = 2 * radius + 1;
        const pixels = new Uint8Array(span * span * 4);
        debug.lum();
        gl.readPixels(Math.round(sx) - radius, Math.round(sy) - radius, span, span,
                      gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        debug.shot(null);
        let pink = 0;
        for (let i = 0; i < pixels.length; i += 4) {
            const r = pixels[i], green = pixels[i + 1], b = pixels[i + 2];
            if (r > 105 && r - green > 35 && b - green > 20) pink++;
        }
        const detail = {eye: eye.toArray().map(n => +n.toFixed(1)), width: +width.toFixed(1), pink};
        return width >= 3 && pink >= 2 ? {detail} : {issue: 'arrow not visible', detail};
    }

    function leg(route, cues) {
        const raw = [], shown = [], cards = [], signs = [];
        let lastHud, blocked = null;
        function sample() {
            const where = address();
            if (!raw.length || raw.at(-1) !== where.neighbourhood) raw.push(where.neighbourhood);
            const name = document.getElementById('zone').textContent;
            if (!shown.length || lastHud !== name) shown.push(name);
            lastHud = name;
            return where;
        }
        function tick(move, yaw) {
            ctl.move = move;
            player.update(dt, ctl, yaw, g.vehicles, g.audio);
            now += dt * 1000;
            return sample();
        }
        for (const [stop, x, z, id] of route) {
            let distance = Math.hypot(x - player.pos.x, z - player.pos.z);
            const steps = Math.ceil((distance / 3 + 3) / dt);
            for (let i = 0; distance > 0.3 && i < steps; i++) {
                const dx = x - player.pos.x, dz = z - player.pos.z;
                tick(Math.min(0.55, distance / 3), Math.atan2(dx, dz));
                distance = Math.hypot(x - player.pos.x, z - player.pos.z);
            }
            if (distance > 0.3 || g.mode !== 'foot' || g.bigmap.open || g.gps.wp) {
                blocked = {stop, pos: player.pos.toArray().map(n => +n.toFixed(1)), mode: g.mode};
                break;
            }
            for (const cue of cues[stop] || []) signs.push([stop, cue[0], cue[1], sightline(...cue)]);
            if (id) {
                // Allow the documented 700 ms hold before comparing a settled HUD.
                let where;
                for (let i = 0; i < 24; i++) where = tick(0, player.yaw);
                // Search by the fixture's English name even in Chinese, so a
                // resolver and map sharing the same wrong name cannot pass.
                cards.push({id, where, hud: lastHud, ...card(names[id][0])});
            }
        }
        return {raw, shown, cards, signs, blocked};
    }

    const light = debug.nightLight(x0, z0).night;
    const south = leg(stops, arrows.south);
    const north = south.blocked ? null : leg([...stops].reverse(), arrows.north);
    // The other marked rear return feeds the walk from the west. Its sightline
    // is a separate viewpoint outside the round trip between the map pins.
    debug.foot(-110, L.surf.at(-110, -136), -136);
    const west = sightline('return-west', null, 'east');
    return {south, north, west, light, hour: env.tod, language: document.documentElement.lang};
}"""


def in_order(text, phrases):
    index = 0
    for phrase in phrases:
        index = text.find(phrase, index)
        if index < 0:
            return False
        index += len(phrase)
    return True


def check_walk():
    counts = Counter()

    def check(label, actual, expected, detail=None):
        if actual == expected:
            status = "PASS"
        else:
            status = "FAIL"
            detail = f"expected {expected!r}, got {actual!r}" + (f" ({detail})" if detail else "")
        counts[status] += 1
        print(f"{status} {label}" + (f" — {detail}" if detail and status != "PASS" else ""), flush=True)

    with sync_playwright() as p:
        browser, page, errors = boot(p)
        try:
            for locale, hour in product(("en", "zh"), (12, 22)):
                tag = f"{locale} {hour:02}:00"
                report = page.evaluate(WALK, {
                    "stops": STOPS, "locale": locale, "hour": hour, "arrows": ARROWS, "names": NAMES,
                })
                check(f"{tag} locale, clock and lighting",
                      (report["language"].split("-")[0], report["hour"], report["light"] > 0.5),
                      (locale, hour, hour == 22))
                check(f"{tag} western feeder sees return-west (pink mark)",
                      report["west"].get("issue"), None, report["west"].get("detail"))
                for direction in ("south", "north"):
                    leg = report[direction]
                    prefix = f"{tag} {direction}"
                    if leg is None:
                        check(f"{prefix} return started from the sand", False, True)
                        continue
                    ids = list(NAMES) if direction == "south" else list(reversed(NAMES))
                    lang = int(locale == "zh")
                    hud_names = [NAMES[id][lang] if lang else NAMES[id][lang].upper() for id in ids]
                    check(f"{prefix} walked the route without the map or waypoint", leg["blocked"], None)
                    check(f"{prefix} address order", leg["raw"], ids)
                    check(f"{prefix} HUD order", leg["shown"], hud_names)
                    for entry in leg["cards"]:
                        id = entry["id"]
                        name = NAMES[id][lang]
                        hud_name = name if lang else name.upper()
                        where = entry["where"]
                        check(f"{prefix} {id} resolver and settled HUD",
                              [where["neighbourhood"], where["name"], entry["hud"]], [id, name, hud_name])
                        check(f"{prefix} {id} map card agrees with the current address",
                              [entry.get("title"), entry["opened"], entry["closed"], entry["noWaypoint"]],
                              [where["name"], True, True, True])
                        if id in DIRECTIONS:
                            description = entry.get("directions") or ""
                            pin = STOPS[0] if id == "O1" else STOPS[-1]
                            check(f"{prefix} {id} endpoint pin and ordered directions",
                                  [entry.get("pin"), in_order(description, DIRECTIONS[id][lang])],
                                  [[pin[1], pin[2], id], True], description)
                    for stop, site, label, result in leg["signs"]:
                        check(f"{prefix} {stop} sees {site} ({label or 'pink mark'})",
                              result.get("issue"), None, result.get("detail"))
        finally:
            browser.close()
            check("no page errors", errors, [])
            print(f'{counts["PASS"]} PASS, {counts["FAIL"]} FAIL')
    if counts["FAIL"]:
        raise SystemExit(1)


def walk_case(_argv):
    sys.stdout.reconfigure(encoding="utf-8")
    check_walk()


# Address seam and HUD clock
def zonehud(page, check):
    samples = page.evaluate("""() => {
        const game = __neon, debug = game.debug;
        const zone = document.getElementById('zone');
        const st = { game, env: game.env, vehicles: game.vehicles, heading: 0, camYaw: 0, blips: [] };
        // Step the real HUD against a frozen world so slow software frames cannot mask jitter.
        game.paused = true;
        let now = performance.now();
        function tick(ms, x, z) {
            if (x !== undefined) debug.foot(x, 1, z);
            st.focus = game.focus();
            st.inVehicle = game.vehicle;
            game.hud.update(0, st, now += ms);
            const raw = debug.where();
            return [raw.neighbourhood, raw.name, zone.textContent];
        }
        const first = tick(0, -50, -70);
        const jitter = Array.from({length: 20}, (_, i) => tick(100, -50, i % 2 ? -62.1 : -61.9));
        const candidate = tick(100, -50, -61.9);
        const early = tick(699);
        const settled = tick(1);

        const shallow = tick(16, -50, -65.9);
        document.querySelector('[data-lang="zh"]').click();
        const chinesePending = [debug.where().name, zone.textContent];
        const deep = tick(16, -50, -66);
        document.querySelector('[data-lang="en"]').click();
        const english = zone.textContent;

        const pier = tick(16, 40, 200);
        const pierEdge = tick(16, 49.1, 200);
        const deck = tick(16, -390, 53);
        game.vehicle = { boat: true, x: -390, y: -0.6, z: 53 };
        const below = tick(16);
        document.querySelector('[data-lang="zh"]').click();
        const chineseWater = [debug.where().name, zone.textContent];
        game.vehicle = null;
        return { first, jitter, candidate, early, settled, shallow, chinesePending,
            deep, english, pier, pierEdge, deck, below, chineseWater };
    }""")

    check('HUD starts from the resolver', samples['first'], ['O1', 'Back Bay', 'BACK BAY'])
    check('debug alternates on each side of the seam', [s[0] for s in samples['jitter']], ['O2', 'O1'] * 10)
    check('HUD holds through two seconds of jitter', [s[2] for s in samples['jitter']], ['BACK BAY'] * 20)
    check('shallow crossing starts a fresh timer', samples['candidate'], ['O2', 'Midtown', 'BACK BAY'])
    check('699 ms of continuous membership holds the old name', samples['early'], ['O2', 'Midtown', 'BACK BAY'])
    check('700 ms of continuous membership switches the HUD', samples['settled'], ['O2', 'Midtown', 'MIDTOWN'])
    check('3.9 m into the other side still holds the old name', samples['shallow'], ['O1', 'Back Bay', 'MIDTOWN'])
    check('language switch translates the displayed name while paused', samples['chinesePending'], ['后湾', '中城区'])
    check('reaching 4 m switches immediately in Chinese', samples['deep'], ['O1', '后湾', '后湾'])
    check('switching back to English restores the HUD casing', samples['english'], 'BACK BAY')
    check('pier uses the resolver name', samples['pier'], ['O7', 'Driftwood Pier', 'DRIFTWOOD PIER'])
    check('dry edge of a deck holds its name across the water seam', samples['pierEdge'], [None, 'Open Water', 'DRIFTWOOD PIER'])
    check('causeway deck uses the crossing name', samples['deck'], ['O9', 'Halcyon Causeway', 'HALCYON CAUSEWAY'])
    check('boat at the same x/z sees water', samples['below'], [None, 'Open Water', 'OPEN WATER'])
    check('open water uses its Chinese alias', samples['chineseWater'], ['开阔水域', '开阔水域'])


def hud_case(_argv):

    sys.stdout.reconfigure(encoding='utf-8')
    run(zonehud)


# District registration and layout order
def regions(page, check):
    # Read the source atlas independently so a stale bundle cannot agree with itself.
    atlas = json.loads(subprocess.check_output([
        'node', '--input-type=module', '-e', """
        import { DISTRICTS, NEIGHBOURHOODS } from './src/world/addresses.js';
        console.log(JSON.stringify(DISTRICTS.map(a => ({
            ...a, children: NEIGHBOURHOODS.filter(n => n.parentId === a.id).map(n => n.id)
        }))));
        """
    ], cwd=ROOT))
    result = page.evaluate("""() => {
        const g = __neon, ds = g.districts, entries = ds.entries;
        const grids = g.gps.navStats().grids;
        const mem = g.debug.mem();
        const rows = entries.map(e => {
            const r = e.region, m = mem.regions[r.district];
            return {
                id: r.id, key: r.district, bounds: r.bounds, anchor: e.map.anchor,
                children: r.neighbourhoods.map(n => n.id),
                ready: !!e.group.parent && !e.steps && !!e.sil.geometry,
                hooks: !!e.zone && !!e.lighting && !!e.grid && !!r.boot &&
                    r.nav.includes('walk') && r.budget.geometryBytes > 0,
                memory: !!m && m.geometryBytes > 0 && m.triangles > 0 && m.calls >= 0,
            };
        });
        const {town, key, park, palisade, lantern} = ds.byName;
        const distances = [town.dist(225, -530), town.dist(225, 640), key.dist(-630, -530),
            park.dist(-465, 350), park.dist(-880, 210), palisade.dist(140, 0), lantern.dist(40, 440)];
        return {rows, distances, inventory: mem.regions, regions: Object.keys(mem.regions), full: g.worldFullyBuilt,
                lazy: JSON.stringify(grids) === JSON.stringify(g.gps.navStats().grids),
                queue: ds.areas.map(e => e.name), order: g.worldBuild.order,
                timings: g.debug.bootTimes().map(t => t.name)};
    }""")
    check('world built', result['full'])
    check('shore, pier, trestle and centreline distances', result['distances'], [380, 380, 380, 300, 0, 320, 0])
    print('Region inventory', json.dumps(result['inventory'], sort_keys=True))
    check('no missing or repeated registrations', sorted(r['id'] for r in result['rows']),
          sorted(a['id'] for a in atlas))
    check('one memory row per key', sorted(result['regions']), sorted(a['district'] for a in atlas))
    check('memory inspection keeps grids lazy', result['lazy'])
    check('progressive detail timings', bool(result['order']) and all(
        name in result['queue'] and 'detail/' + name in result['timings'] for name in result['order']))
    for a in atlas:
        row = next(r for r in result['rows'] if r['id'] == a['id'])
        key = a['district']
        check(key + ' atlas', [row['key'], row['bounds'], row['anchor'], row['children']],
              [key, a['bounds'], a['map']['anchor'], a['children']])
        for prop in ('hooks', 'ready', 'memory'):
            check(key + ' ' + prop, row[prop])

    fade = page.evaluate("""() => {
        const g = __neon, ds = g.districts, entries = ds.entries;
        const old = g.debug.view().far;
        const results = {};
        try {
            g.debug.view(1);
            for (const e of entries) {
                // Sweep exactly the same distances for every shape, including curved links.
                const dist = e.dist, {start, end, show, hide} = e.region.cull;
                const sample = d => {
                    e.dist = () => d;
                    ds.update(g.camera);
                    const sil = e.sil.visible || !!e.overlap?.visible;
                    return [e.group.visible, sil, e.fade.value];
                };
                try {
                    results[e.name] = {margin: hide > show, samples: [sample(hide+1), sample(start-1), sample((start+end)/2),
                        sample((show+hide)/2), sample(hide+1), sample((show+hide)/2)]};
                } finally { e.dist = dist; }
            }
            return {results,
                shader: new Set(entries.map(e => e.sil.material)).size === 1 &&
                    entries.every(e => {
                        e.sil.onBeforeRender();
                        return e.sil.material.uniforms.uFade === e.fade;
                    }),
                independent: new Set(entries.map(e => e.fade)).size === entries.length};
        } finally { g.debug.view(old); ds.update(g.camera); }
    }""")
    check('shared silhouette shader and live fade', fade['shader'])
    check('independent fade uniforms', fade['independent'])
    for name, sweep in fade['results'].items():
        far = [False, True, 1]
        check(name + ' fade and hysteresis', sweep['samples'],
              [far, [True, False, 0], [True, True, .5], [sweep['margin'], True, 1], far, far])


if __name__ == '__main__':
    run_cases(
        ('resolver', resolver_case),
        ('walk', walk_case),
        ('hud', hud_case),
        ('regions', lambda _: run(regions)),
    )
