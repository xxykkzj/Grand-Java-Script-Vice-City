# The close-up hero cars (T-004): who gets one, wheels that roll and steer, the swap back further out.
import time, sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
res = []
def ok(n, c, e=''):
    res.append((n, bool(c))); print(('PASS ' if c else 'FAIL ') + n, e if isinstance(e, str) else json.dumps(e)[:400], flush=True)
shot = '--shot' in sys.argv
with sync_playwright() as p:
    b, pg, errs = boot(p, 1100, 560); J = pg.evaluate; D = '__neon.debug'
    J(f"{D}.time(18.6)")
    px, pz = J("[__neon.player.pos.x, __neon.player.pos.z]")
    # a showroom row in the open by the player: the five types side by side
    ids = []
    for i, t in enumerate(['sedan', 'coupe', 'wedge', 'muscle', 'taxi']):
        ids.append(J(f"{D}.asType('{t}', {px} + {i * 3.2 - 6.4}, {pz} + 8, 2.6)"))
    time.sleep(1.5)
    st = J("__neon.vehicles.heroStats()")
    ok('close-ups handed out', all(t in st['used'] for t in ['sedan', 'coupe', 'wedge', 'muscle', 'taxi']), st)
    ok('taxi keeps its yellow', J(f"__neon.vehicles.cars[{ids[4]}].color").lower() != '#ffffff', J(f"__neon.vehicles.cars[{ids[4]}].color"))
    if shot:
        J(f"{D}.shot([{px} + 4, 2.2, {pz} + 1.5, {px}, 0.7, {pz} + 8])"); time.sleep(3)
        pg.screenshot(path='/tmp/hero_row.png'); J(f"{D}.shot(null)")
    # drive the wedge: the wheels turn over and the front pair steers
    J(f"{D}.drive(__neon.vehicles.cars[{ids[2]}])")
    a0 = J("__neon.vehicle.wheelA")
    pg.keyboard.down('KeyW'); pg.keyboard.down('KeyA'); time.sleep(2); 
    q = J("({a: __neon.vehicle.wheelA, s: __neon.vehicle.steerV, h: !!__neon.vehicle.hero, sp: Math.hypot(__neon.vehicle.vx, __neon.vehicle.vz)})")
    pg.keyboard.up('KeyA'); pg.keyboard.up('KeyW')
    ok('wheels roll and steer', q['h'] and q['a'] != a0 and abs(q['s']) > 0.1 and q['sp'] > 2, q)
    # far away: no close-up
    J(f"{D}.leave()"); J(f"{D}.put(__neon.vehicles.cars[{ids[0]}], {px} + 200, {pz}, 0)"); time.sleep(1)
    ok('a car far away loses its close-up', not J(f"!!__neon.vehicles.cars[{ids[0]}].hero"))
    # a full pool: a car that comes close takes the farthest close-up (PR #10 review)
    eye = J("[__neon.vehicles.eye.x, __neon.vehicles.eye.z]")
    ring = [J(f"{D}.asType('sedan', {eye[0]} + 28*Math.cos({k}*0.6283), {eye[1]} + 28*Math.sin({k}*0.6283), 0)") for k in range(10)]
    w = J(f"{D}.asType('wedge', {eye[0]} + 60, {eye[1]}, 0)"); time.sleep(1)
    J(f"{D}.put(__neon.vehicles.cars[{w}], __neon.vehicles.eye.x + 2.5, __neon.vehicles.eye.z + 2.5, 0)"); time.sleep(1)
    ok('a close newcomer gets a close-up from a full pool', J(f"!!__neon.vehicles.cars[{w}].hero"), J("__neon.vehicles.heroStats()"))
    ok('no page errors', errs == [], errs[:3])
    b.close()
print('%d/%d passed' % (sum(1 for _, c in res if c), len(res)))
