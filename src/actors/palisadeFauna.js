// Palisade wildlife: compact visible instances, pivot animation, no damage or collision registration.
import * as THREE from 'three';
import { palisadeRigs, rigged, PART } from '../world/palisadeFaunaModels.js';
import { dolphin } from '../world/sawgrassModels2.js';
import { LANDMARKS, palisadeY } from '../world/palisade.js';
const GLSL = /* glsl */`
  attribute float aPart; attribute vec3 aPivot; attribute vec4 aAct;
  vec3 rX(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
  vec3 rY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); }
  vec3 rZ(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }
  vec3 animPart(vec3 q, bool nrm){
    float pt = aPart;
    if (pt < 0.5) return q;
    if (pt < 1.5) return rY(q, aAct.x);                                         // tail: sweep
    if (pt < 2.5) return rX(q, aAct.y);                                         // jaw: open
    if (pt < 4.5) {                                                             // wings: fold back, then flap
      float side = pt < 3.5 ? -1.0 : 1.0;
      if (!nrm) { q.x *= 1.0 - 0.32 * aAct.w; q.y -= 0.04 * aAct.w; }
      q = rY(q, side * aAct.w * 1.42);
      return rZ(q, side * aAct.z);
    }
    if (pt < 5.5) return rX(q, aAct.y);                                         // legs: tuck back in flight
    if (pt < 6.5) return rX(q, aAct.x);                                         // neck / bill
    if (pt < 10.5) { float off = (pt < 7.5 || pt > 9.5) ? 0.0 : 3.14159; return rX(q, sin(aAct.z + off) * aAct.w); }   // a cat's stride
    if (pt < 11.5) return rX(q, aAct.x);                                        // the manatee's paddle, the dolphin's flukes
    if (pt < 12.5) return rZ(q, aAct.x);                                        // the fiddler crab's big claw: waving
    return nrm ? q : q * aAct.w;                                                // a hat (the raccoon's stolen one): w = 1 shows it
  }`;
function material() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.customProgramCacheKey = () => 'palisadefauna';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = GLSL + '\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal = animPart(objectNormal, true);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed = aPivot + animPart(position - aPivot, false); if (aAct.y < -1.5 && aPart > 5.5) transformed = vec3(position.x * 0.2, 0.09, position.z * 0.2);');
  };
  return m;
}

export function createPalisadeFauna(scene, game, world) {
  const rigs = palisadeRigs(26), mat = material(), animals = [], meshes = {};
  const d = dolphin;
  rigs.dolphin = rigged([[d.body(), PART.BODY], [d.tail(), PART.TAILP, d.tailAt], [d.flipperLeft(), PART.WING_L, d.flipperLeftAt], [d.flipperRight(), PART.WING_R, d.flipperRightAt]]);
  // The nest is static; the tucked pose retracts tagged head and legs into the same shell instance.
  rigs.tortoiseTucked.dispose(); delete rigs.tortoiseTucked;
  const nest = new THREE.InstancedMesh(rigs.ospreyNest, mat, 1);
  rigs.ospreyNest.setAttribute('aAct', new THREE.InstancedBufferAttribute(new Float32Array(4), 4));
  const mast = LANDMARKS.mast, home = [mast.x, mast.y + mast.h, mast.z];
  nest.setMatrixAt(0, new THREE.Matrix4().makeTranslation(...home)); world.group.add(nest);
  delete rigs.ospreyNest;
  const add = (species, x, y, z, where, phase = 0) => animals.push({ species, x, y, z, home: [x,y,z], where, phase, t: phase, fear: 0, st: 'idle', tags: [], yaw: 0, pitch: 0, act: [0,0,0,0], on: true });
  add('osprey', ...home, 'mast');
  add('falcon', 520, 8, -141, 'bluff');
  for (let i=0;i<3;i++) add('iguana', 522, 14.15, 10+i*5, 'terrace', i*2);
  for (let i=0;i<3;i++) add('tortoise', 680+i*2, palisadeY(680+i*2,-112), -112, 'lawn', i);
  for (let i=0;i<20;i++) add('monarch', 612, 16, 115, 'garden', i*0.7);
  for (let i=0;i<8;i++) add('swallow', 528+i, 21, -126, 'bluff', i*0.8);
  for (let i=0;i<3;i++) add('dolphin', 558+i*4, -0.75, 190+i*3, 'cove', i);
  for (const [sp, geo] of Object.entries(rigs)) {
    const list = animals.filter(a => a.species === sp);
    const act = new THREE.InstancedBufferAttribute(new Float32Array(list.length*4),4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aAct', act);
    const m = new THREE.InstancedMesh(geo,mat,list.length);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.visible = false;
    world.group.add(m); meshes[sp] = { m, act, list };
  }
  const obj = new THREE.Object3D(), stats = { scares: 0 };
  function step(a,dt) {
    a.t += dt; a.pitch = 0;
    const p = game.vehicle || game.player.pos, [hx,hy,hz] = a.home;
    const crowded = game.started && !game.inside && Math.hypot(p.x-a.x,(p.y||0)-a.y,p.z-a.z) < (game.vehicle ? 12 : 5);
    if (crowded) { if (!a.fear) stats.scares++; a.fear = 5; a.away = Math.atan2(a.x-p.x,a.z-p.z); }
    else a.fear = Math.max(0,a.fear-dt);
    const t = a.t, u = (t % 40)/40, sp = a.species;
    a.on = sp !== 'swallow' || (game.env.tod >= 18.8 && game.env.tod < 21.2);
    a.act = [Math.sin(t*3)*0.12,0,Math.sin(t*8)*0.5,0];
    if (sp === 'osprey') {
      if (u < 0.4) { a.x=hx; a.y=hy+0.41; a.z=hz; a.st='nest'; a.where='mast'; a.act[3]=1; }
      else {
        // A continuous out-and-back fishing trip; the low middle segment is the photo window.
        const v=(u-0.4)/0.6, k=Math.sin(v*Math.PI);
        a.x=hx+(558-hx)*k; a.z=hz+(190-hz)*k; a.y=hy+(0.3-hy)*k;
        a.st=v>0.36 && v<0.52 ? 'dive':'flying'; a.where=k>0.85?'cove':'mast';
        a.yaw=Math.atan2(558-hx,190-hz)+(v>0.5?Math.PI:0); a.pitch=a.st==='dive'?0.8:0;
      }
    } else if (sp === 'falcon') {
      const v=t%24;
      a.st=v<10?'perch':'stoop'; a.x=hx+(v<10?0:Math.sin((v-10)/14*Math.PI)*35);
      a.z=hz-(v<10?0:Math.sin((v-10)/14*Math.PI)*8); a.y=hy+(v<10?0:Math.sin((v-10)/14*Math.PI)*-3); a.act[3]=1; a.yaw=Math.PI/2;
    } else if (sp === 'iguana') {
      a.x=hx; a.y=hy; a.z=hz; a.st='sunbathing'; a.act[2]=0; a.act[3]=0;
    } else if (sp === 'tortoise') {
      a.st=a.fear?'tucked':'plod';
      if (!a.fear) { a.x=hx+Math.sin(t*0.04)*1.5; a.y=palisadeY(a.x,a.z); }
      a.act=[0,a.fear?-2:0,t*2,a.fear?0:0.25];
    } else if (sp === 'monarch' || sp === 'swallow') {
      a.st=sp==='monarch'?'swirl':'flock'; const r=sp==='monarch'?3:14;
      a.x=hx+Math.sin(t*0.7)*r; a.z=hz+Math.cos(t*0.7)*r*0.3; a.y=hy+Math.sin(t*1.1)*0.7;
      a.yaw=t*0.7+Math.PI/2; a.act[2]=Math.sin(t*19)*0.8;
    } else {
      a.st='swim'; a.x=hx+Math.sin(t*0.15)*8; a.z=hz+Math.cos(t*0.15)*5;
      a.y=-0.7+Math.sin(t*2)*0.12; a.yaw=t*0.15+Math.PI/2;
    }
    if (a.fear && sp!=='tortoise') {
      a.st=sp==='iguana'?'drop':sp==='dolphin'?'swimOff':'flee';
      // Escape continues away from the threat, then returns on the normal cycle.
      const k=5-a.fear;
      a.x+=Math.sin(a.away)* (3+k*2); a.z+=Math.cos(a.away)*(3+k*2);
      a.y+=sp==='iguana'?-Math.min(1.5,0.4+k):sp==='dolphin'?-1.5:3+k;
      a.act[3]=0;
    }
    a.tags = a.on ? [a.st] : [];
  }
  function update(dt) {
    const cam=game.camera.position, visible=world.group.visible && !game.inside;
    nest.visible=visible && Math.hypot(cam.x-home[0],cam.z-home[2])<180;
    for (const {m,act,list} of Object.values(meshes)) {
      let n=0;
      for (const a of list) {
        if (!visible || Math.hypot(a.home[0]-cam.x,a.home[2]-cam.z)>330) continue;
        step(a,dt);
        const reach=['monarch','tortoise','iguana'].includes(a.species)?65:220;
        if (!a.on || a.y < -1.4 || Math.hypot(a.x-cam.x,a.z-cam.z)>reach) continue;
        obj.position.set(a.x,a.y,a.z); obj.rotation.set(a.pitch,a.yaw,0,'YXZ'); obj.updateMatrix();
        m.setMatrixAt(n,obj.matrix); act.setXYZW(n,...a.act); n++;
      }
      m.count=n; m.visible=n>0;
      if(n) { m.instanceMatrix.needsUpdate=true; act.needsUpdate=true; }
    }
  }
  const api={ animals, meshes, stats, update,
    sightable:()=>world.group.visible ? animals.filter(a=>a.on && a.tags.length && a.y>-1.4 && Math.hypot(a.x-game.camera.position.x,a.z-game.camera.position.z)<(['monarch','tortoise','iguana'].includes(a.species)?65:220)).map(a=>({a,chapter:'Palisade',species:a.species,x:a.x,y:a.y+(a.species==='tortoise'?0.1:0.2),z:a.z,tags:a.tags,where:a.where,size:a.species==='monarch'?2:a.species==='swallow'?2:a.species==='tortoise'?0.43:1.5})) : [],
    state:()=>({animals:animals.map(({species,x,y,z,st,on,fear,tags})=>({species,x,y,z,st,on,fear,tags})),stats:{...stats},drawn:Object.fromEntries(Object.entries(meshes).map(([k,v])=>[k,v.m.count]))}),
    // Deterministic clock control runs the real behaviour, without granting pages or fabricating tags.
    seek(species,t=0) { for(const a of animals) if(a.species===species) { a.t=t; a.fear=0; step(a,0); } return api.sightable().find(a=>a.species===species); },
  };
  update(0); return api;
}
