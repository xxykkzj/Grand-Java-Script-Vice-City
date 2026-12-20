"""Walk D-008 §3 in both directions at noon and at 22:00, in English and Chinese."""
from collections import Counter
from itertools import product
import sys

from common import boot, sync_playwright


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
        "central return": [("return-centre", "return", "west")],
    },
}

# A known failure matches one assertion and its observed result. Fixes must
# produce an XPASS so the dispatcher can remove the corresponding board line.
KNOWN_FAILURES = {
    (12, "south", "rear walk", "return-centre", None): (
        "arrow not visible",
        "D-008 §3 · Make the central-return pink arrow visible at noon from the Back Bay rear-walk pin (−50, −136).",
    ),
    (None, "north", "central return", "return-centre", "return"): (
        "missing west arrow",
        "D-008 §3 · Add a west-pointing Back Bay cue at the central return for walkers arriving from Coral Beach.",
    ),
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
        const blade = site.blades.find(b => label === 'return' ?
            pointsAhead(b) && (!b.label || b.label === 'BACK BAY') : (b.label || null) === label);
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


def run():
    counts = Counter()

    def check(label, actual, expected, detail=None, *, known=None):
        if known and actual == known[0]:
            status = "XFAIL"
            detail = f'"{known[1]}" ({detail or actual})'
        elif actual == expected:
            status = "XPASS" if known else "PASS"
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
                        key = (direction, stop, site, label)
                        check(f"{prefix} {stop} sees {site} ({label or 'pink mark'})",
                              result.get("issue"), None, result.get("detail"),
                              known=KNOWN_FAILURES.get((hour, *key), KNOWN_FAILURES.get((None, *key))))
        finally:
            browser.close()
            check("no page errors", errors, [])
            print(", ".join(f"{counts[key]} {key}" for key in ("PASS", "FAIL", "XFAIL", "XPASS")))
    if counts["FAIL"] or counts["XPASS"]:
        raise SystemExit(1)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    run()
