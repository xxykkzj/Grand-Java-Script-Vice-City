// Palisade wildlife: compact visible instances, pivot animation, no damage or collision registration.
import * as THREE from 'three';
import { palisadeRigs, rigged, PART } from '../world/palisadeFaunaModels.js';
import { dolphin } from '../world/sawgrassModels2.js';
import { LANDMARKS, palisadeY } from '../world/palisade.js';
import { faunaMaterial } from './parkfauna.js';

export function createPalisadeFauna(scene, game, world) {
  const rigs = palisadeRigs(26), mat = faunaMaterial(true), animals = [], meshes = {};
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
  const batches = Object.values(meshes), subjects = [], candidates = new Map();
  for (const a of animals) {
    const sp = a.species;
    a.reach = ['monarch','tortoise','iguana'].includes(sp) ? 65 : 220;
    candidates.set(a, { a, chapter: 'Palisade', species: sp, tags: a.tags,
      size: sp === 'monarch' || sp === 'swallow' ? 2 : sp === 'tortoise' ? 0.43 : 1.5 });
  }
  const obj = new THREE.Object3D(), stats = { scares: 0 };
  function step(a,dt) {
    a.t += dt; a.pitch = 0;
    const p = game.vehicle || game.player.pos, [hx,hy,hz] = a.home;
    const crowded = game.started && !game.inside && Math.hypot(p.x-a.x,(p.y||0)-a.y,p.z-a.z) < (game.vehicle ? 12 : 5);
    if (crowded && !a.fear) {
      stats.scares++;
      a.away = Math.atan2(a.x-p.x,a.z-p.z);
      a.fear = 5;
    }
    // Refreshing the timer every frame used to pin a fleeing animal three metres away.
    a.fear = Math.max(crowded ? 0.01 : 0, a.fear-dt);
    const t = a.t, u = (t % 40)/40, sp = a.species;
    a.on = sp !== 'swallow' || (game.env.tod >= 18.8 && game.env.tod < 21.2);
    a.act[0]=Math.sin(t*3)*0.12; a.act[1]=0; a.act[2]=Math.sin(t*8)*0.5; a.act[3]=0;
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
      a.act[0]=0; a.act[1]=a.fear?-2:0; a.act[2]=t*2; a.act[3]=a.fear?0:0.25;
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
    if (a.on) a.tags[0] = a.st; else a.tags.length = 0;
  }
  let lastX, lastZ;
  function update(dt) {
    const steps = Math.max(1, Math.ceil(dt * 30));
    subjects.length = 0;
    const cam=game.camera.position, visible=world.group.visible && !game.inside;
    lastX = cam.x; lastZ = cam.z;
    nest.visible=visible && Math.hypot(cam.x-home[0],cam.z-home[2])<180;
    for (const {m,act,list} of batches) {
      let n=0;
      for (const a of list) {
        // A fishing trip spans the whole headland. Advance even beyond the nest's
        // draw radius, then use the live position for both the lens and the mesh.
        if (!visible) continue;
        for (let i=0; i<steps; i++) step(a,dt/steps);
        if (!a.on || a.y < -1.4 || Math.hypot(a.x-cam.x,a.z-cam.z)>a.reach) continue;
        const subject = candidates.get(a);
        subject.x=a.x; subject.z=a.z; subject.y=a.y+(a.species==='tortoise'?0.1:0.2);
        subject.where=a.where;
        subjects.push(subject);
        obj.position.set(a.x,a.y,a.z); obj.rotation.set(a.pitch,a.yaw,0,'YXZ'); obj.updateMatrix();
        m.setMatrixAt(n,obj.matrix); act.setXYZW(n,...a.act); n++;
      }
      m.count=n; m.visible=n>0;
      if(n) { m.instanceMatrix.needsUpdate=true; act.needsUpdate=true; }
    }
  }
  const api={ animals, meshes, stats, update,
    sightable() {
      // A paused aim can move the camera between the actor and lens passes.
      const p = game.camera.position;
      if (p.x !== lastX || p.z !== lastZ) update(0);
      return world.group.visible && !game.inside ? subjects : [];
    },
    state:()=>({animals:animals.map(({species,x,y,z,st,on,fear,tags})=>({species,x,y,z,st,on,fear,tags:[...tags]})),stats:{...stats},drawn:Object.fromEntries(Object.entries(meshes).map(([k,v])=>[k,v.m.count]))}),
    // Deterministic clock control runs the real behaviour, without granting pages or fabricating tags.
    seek(species,t=0) { for(const a of animals) if(a.species===species) { a.t=t; a.fear=0; } update(0); return api.sightable().find(a=>a.species===species); },
  };
  update(0); return api;
}
