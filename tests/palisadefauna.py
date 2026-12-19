import json, sys
from common import boot, sync_playwright

results = []
def check(name, value):
    results.append(bool(value))
    print(('PASS ' if value else 'FAIL ') + name, flush=True)

with sync_playwright() as p:
    browser, page, errors = boot(p)
    J = page.evaluate
    # Pause the render loop; deterministic steps still use the production behaviour and camera.
    J('''() => { const g=__neon; g.paused=true; g.busy=null; g.vehicle=null;
      g.inside=null; g.player.pos.set(540,0,170); g.camera.position.set(540,3,170);
      g.palisadeWorld.group.visible=true; g.env.tod=19.2; g.palisadeFauna.update(0); }''')
    for sp in ['osprey','falcon','iguana','tortoise','monarch','swallow','dolphin']:
        result = J('''sp => { const g=__neon, f=g.palisadeFauna;
          g.player.pos.set(0,0,0); f.seek(sp,0);
          const a=f.animals.find(a=>a.species===sp), count=f.animals.length;
          g.camera.position.set(a.x,a.y+3,a.z+8); g.player.pos.set(a.x,a.y,a.z);
          f.update(0.1); const escaped=a.fear>0 && ['flee','drop','tucked','swimOff'].includes(a.st);
          // Shoot through the subject with the production target query (no forced vehicle target).
          g.combat.giveAll(); g.combat.set(Object.values(g.combat.BYID).find(w=>w.kind==='beam').id); g.camera.lookAt(a.x,a.y,a.z);
          const fired=g.combat.fireAt(null);
          const safe=fired && !('health' in a) && !('hp' in a) && f.animals.length===count;
          return {spawn:!!a,escaped,safe}; }''', sp)
        for k, v in result.items(): check(sp + ' ' + k, v)
    # Each fixture selects a natural cycle time; no page grant or artificial action tags.
    shots = [
        ('dive','osprey',26,12,(540,0,170)),
        ('nest','osprey',0,12,(706,30,-63)),
        ('stoop','falcon',16,12,(522,14,-108)),
        ('sun','iguana',0,12,(534,14,10)),
        ('tuck','tortoise',0,12,(680,30,-108)),
        ('swirl','monarch',0,12,(612,14,121)),
        ('flock','swallow',0,19.2,(522,14,-108)),
        ('pod','dolphin',0,12,(540,0,170)),
    ]
    for ident, sp, t, hour, pos in shots:
        result = J('''q => { const g=__neon, f=g.palisadeFauna, d=g.park.debug;
          g.park.drop(); g.busy=null; g.env.tod=q.hour; g.player.pos.set(0,0,0);
          f.seek(q.sp,q.t); const a=f.animals.find(a=>a.species===q.sp);
          if(q.sp==='tortoise') {g.player.pos.set(a.x,a.y,a.z); g.camera.position.copy(g.player.pos); f.update(0.01);}
          g.player.pos.set(...q.pos); g.player.vel.set(0,0,0); g.swim.wet=false;
          d.key('KeyB'); d.zoom(12); d.aim(a.x,a.y+0.2,a.z);
          // Zoom is damped from 62 degrees; a paused loop must still advance the lens.
          // The distant falcon is too small after only aim()'s single 1/30 s update.
          if(q.id==='stoop') for(let i=0;i<30;i++) g.park.camUpdate(1/30);
          const framed=d.frame().page, fov=g.camera.fov;
          const before=g.money; d.snap(); const after=g.money; d.snap();
          return {got:!!g.save.park.album['pal_'+q.id],once:g.money===after && after>before,framed,fov};
        }''', {'id': ident, 'sp': sp, 't': t, 'hour': hour, 'pos': pos})
        check('page '+ident, result['got']); check('reward once '+ident, result['once'])
        if ident == 'stoop':
            check('stoop framed at normal camera zoom', result['framed'] == 'pal_stoop' and 12 <= result['fov'] < 12.01)
    vistas = [
        ('sunset',18.5,(701.8,33.2,-40),(300,32,-40)),
        ('cinema',22,(686,30,-108),(585,22,14)),
        ('bridge',12,(522,14,-108),(380,8,53)),
        ('skyline',12,(786,29,45),(400,45,20)),
    ]
    def shoot_vista(vista):
        ident, hour, pos, aim = vista
        return J('''q => {const g=__neon,d=g.park.debug; g.park.drop();g.busy=null;
          g.env.tod=q.hour;g.player.pos.set(...q.pos);d.key('KeyB');d.zoom(30);d.aim(...q.aim);
          d.snap();return !!g.save.park.album['pal_'+q.id];}''', dict(id=ident,hour=hour,pos=pos,aim=aim))
    for vista in vistas:
        check('vista '+vista[0], shoot_vista(vista))
    check('chapter badge', J("__neon.save.park.badges.includes('Palisade Naturalist')"))
    check('chapter unlocks and announces Instant', J("""() =>
        __neon.save.park.filters.includes('instant') &&
        document.querySelector('#toast small').textContent.includes('PHOTO FILTER: INSTANT (F IN THE ALBUM)')
    """))
    # Retake the last page with the filter already unlocked, as after the Sawgrass reward.
    J("""() => {
        const park = __neon.save.park;
        delete park.album.pal_skyline;
        park.badges.splice(park.badges.indexOf('Palisade Naturalist'), 1);
    }""")
    check('chapter can finish with Instant already unlocked', shoot_vista(vistas[-1]))
    check('chapter still pays and skips duplicate filter copy', J("""() => {
        const park = __neon.save.park, prize = document.querySelector('#toast small').textContent;
        return park.filters.filter(id => id === 'instant').length === 1 &&
            park.badges.includes('Palisade Naturalist') && prize === '+$1,500 · BADGE: PALISADE NATURALIST';
    }"""))
    J('__neon.persist()')
    page.reload(); page.wait_for_function('window.__neon && window.__neon.debug', timeout=180000)
    check('chapter survives reload', J("Object.keys(__neon.save.park.album).filter(k=>k.startsWith('pal_')).length===12"))
    check('no page errors', not errors)
    browser.close()
print(f'{sum(results)} passed, {len(results)-sum(results)} failed')
sys.exit(0 if all(results) else 1)
