// Act II's new faces (story2.js): Coraline of Velvet Rope Couture and Vex Navarro the director in the same refined
// blocks as the rest of the cast (game/interiors.js makeNPC reads ACT2_LOOKS), and BEEP-86, Marty's former
// camera-bot: a little tripod on three rollers with a big lens for a face, built from a handful of boxes and
// cylinders, with the same pivots a character has (g, head, armL, armR, thighs, shins) so the scenes can stage,
// turn and gesture it like anyone else. Its tally light blinks while it talks.
import * as THREE from 'three';
import { box, cyl, merge, PI } from '../core/util.js';
import { hairPieces, hairStyle } from './blocky.js';

const BLK = '#1b1830', GOLD = '#e8c040';

export const ACT2_LOOKS = {
  // Coraline: a black power suit with gold piping and big shoulders, a silver bob, pearl drops
  CORALINE: { skin: '#e8b48a', top: '#1b1830', legs: '#1b1830', legPat: 'weave', cuff: GOLD, shoe: '#c0103a', shoulder: '#1b1830', belt: GOLD,
    wear(K, P) {
      P.body.push(K.B(0.2, 0.13, 0.31, 0.24, 1.46, 0, BLK, 'seam'), K.B(0.2, 0.13, 0.31, -0.24, 1.46, 0, BLK, 'seam'),
        K.B(0.12, 0.3, 0.02, 0, 1.3, 0.137, '#f7f5ef'), K.B(0.06, 0.3, 0.02, 0.08, 1.31, 0.141, GOLD, 'plain', { rz: -0.2 }), K.B(0.06, 0.3, 0.02, -0.08, 1.31, 0.141, GOLD, 'plain', { rz: 0.2 }),
        K.B(0.03, 0.03, 0.012, 0.05, 1.12, 0.137, GOLD), K.B(0.03, 0.03, 0.012, 0.05, 1.04, 0.137, GOLD));
      P.head.push(...hairPieces(K, { w: 0.3, h: 0.31, d: 0.28, y: 0.17 }, '#d8dce8', { slots: hairStyle('bob').s }),
        K.B(0.02, 0.05, 0.02, 0.165, 0.06, 0.03, '#fff6ec'), K.B(0.02, 0.05, 0.02, -0.165, 0.06, 0.03, '#fff6ec'));
      P.arms((sx) => [K.B(0.14, 0.04, 0.15, 0, -0.44, 0, GOLD, 'rib')]);
    } },
  // Vex Navarro: a purple turtleneck, cream slacks, a red beret over dark curls, a viewfinder on a cord
  VEX: { skin: '#c48a5e', top: '#6a3fb8', topPat: 'knit', legs: '#efe6d2', legPat: 'weave', cuff: '#6a3fb8', shoe: '#22203a', belt: '#3b2a1a',
    wear(K, P) {
      P.body.push(K.B(0.27, 0.1, 0.24, 0, 1.5, 0, '#6a3fb8', 'knit'), K.B(0.012, 0.22, 0.012, 0, 1.33, 0.142, '#22203a'),
        K.B(0.09, 0.07, 0.08, 0, 1.2, 0.17, '#22203a', 'leather'), K.C(0.025, 0.025, 0.05, 8, 0, 1.2, 0.22, '#7fe0ff', { rx: PI / 2 }));
      P.head.push(...hairPieces(K, { w: 0.3, h: 0.31, d: 0.28, y: 0.17 }, '#2a1a12', { slots: hairStyle('curly').s }),
        K.B(0.34, 0.06, 0.32, 0.02, 0.37, 0, '#d0203a', 'knit', { rz: -0.12 }), K.C(0.018, 0.018, 0.04, 6, 0.02, 0.41, 0, '#d0203a'));
    } },
};
// (their faces are rows 20 and 21 of actors/blocky.js CAST_FACES)

// ---- BEEP-86 ------------------------------------------------------------------------------------------------
let beepGeo = null;
function beepParts() {
  if (beepGeo) return beepGeo;
  const T = '#3fd8c8', W = '#f6f1e7', D = '#2a2140';
  // the body (on g): three rollers, three tripod legs, the column, a cassette deck chest with a reel window
  const body = [];
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * PI * 2 + PI / 6, x = Math.sin(a) * 0.34, z = Math.cos(a) * 0.34;
    body.push(cyl(0.07, 0.07, 0.06, 10, x, 0.07, z, D, PI / 2, 0, a), box(0.05, 0.5, 0.05, x * 0.6, 0.34, z * 0.6, '#c9c0d8', -Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45));
  }
  body.push(cyl(0.05, 0.05, 0.4, 8, 0, 0.75, 0, '#c9c0d8'), box(0.42, 0.34, 0.3, 0, 1.08, 0, T), box(0.3, 0.12, 0.02, 0, 1.12, 0.155, D),
    cyl(0.035, 0.035, 0.02, 10, -0.07, 1.12, 0.17, W, PI / 2), cyl(0.035, 0.035, 0.02, 10, 0.07, 1.12, 0.17, W, PI / 2), box(0.36, 0.04, 0.02, 0, 0.96, 0.155, '#ff4fa3'));
  // the head (on its own pivot): a camera box with a big lens, a hood, a red tally light (separate, it blinks)
  const head = [box(0.4, 0.3, 0.34, 0, 0.0, -0.02, W), box(0.42, 0.05, 0.36, 0, 0.17, -0.02, T), cyl(0.12, 0.13, 0.12, 14, 0, 0, 0.2, D, PI / 2),
    cyl(0.085, 0.085, 0.02, 14, 0, 0, 0.27, '#7fe0ff', PI / 2), box(0.06, 0.06, 0.08, 0.15, 0.1, -0.22, D)];
  // the arms: a little boom mic and a light, on shoulder pivots
  const arm = [box(0.05, 0.28, 0.05, 0, -0.14, 0, '#c9c0d8'), box(0.09, 0.07, 0.09, 0, -0.3, 0.02, D)];
  beepGeo = { body: merge(body), head: merge(head), arm: merge(arm) };
  return beepGeo;
}
export function makeBeep(rim) {
  const G = beepParts(), mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (rim) rim(mat);
  const g = new THREE.Group(), pivot = (x, y, z, p = g) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
  g.add(new THREE.Mesh(G.body, mat));
  const head = pivot(0, 1.42, 0), armL = pivot(0.25, 1.18, 0), armR = pivot(-0.25, 1.18, 0), thighs = pivot(0, 0.5, 0), shins = pivot(0, 0, 0, thighs);
  head.add(new THREE.Mesh(G.head, mat));
  armL.add(new THREE.Mesh(G.arm, mat)); armR.add(new THREE.Mesh(G.arm, mat));
  const tally = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3a3a' }));
  tally.position.set(-0.13, 0.12, 0.17); head.add(tally);
  let t = 0;
  const n = { key: 'BEEP', g, head, armL, armR, thighs, shins, x: 0, y: 0, z: 0, yaw: 0, home: 0, seated: false, robot: true,
    talking: false, expr: null,
    // the tally light: steady when quiet, blinking while it talks, a quick flutter when it is nervous (a shrug)
    tickFace(dt) { t += dt; tally.visible = n.talking ? Math.sin(t * 18) > -0.2 : n.expr === 'shrug' ? Math.sin(t * 30) > 0 : true; head.position.y = 1.42 + (n.talking ? Math.sin(t * 9) * 0.015 : 0); },
    sit(st) { Object.assign(n, { seated: true, x: st.x, z: st.z, y: -0.42, yaw: st.yaw }); g.position.set(st.x, st.y - 0.75, st.z); g.rotation.y = st.yaw; if (st.taken !== undefined) st.taken = true; },
    stand() { if (!n.seated) return; const h = n.homeAt || [n.x, n.z, n.yaw, 0]; Object.assign(n, { seated: false, x: h[0], y: h[3] || 0, z: h[1], yaw: h[2] }); g.position.set(n.x, n.y, n.z); g.rotation.y = n.yaw; },
  };
  return n;
}
