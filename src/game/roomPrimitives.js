// Room-building primitives shared by the rooms (game/homerooms.js, game/penthouse.js, game/venuerooms.js,
// game/interiors.js): the room palette, light pools and light cones for the bake (disc / cone), the TV screen and its
// canvas, glass, steam and water, framed pictures on boards, walls with gaps, tiled or planked floors, a sofa, a bed,
// a floor lamp. Everything is built in the room's own frame (y = 0 at the floor) and merged by game/interiors.js.
import * as THREE from 'three';
import { box, cyl, merge, PI, rng } from '../core/util.js';
import { pbox, shadeHex } from './dress.js';

export const BLK = '#22203a', GOLD = '#ffd166', CHROME = '#d9d6e6', CREAM = '#fff6ec';
export const disc = (x, y, z, r, hex, k, axis, f) => ({ disc: [x, y, z, r, hex, k, axis, f] });
export const cone = (x, y, z, rt, rb, h, hex, k) => ({ cone: [x, y, z, rt, rb, h, hex, k] });

// one TV picture for whichever home you are in (game/homes.js paints it)
export const TV = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 176; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.userData.keep = true; return { cv, ctx: cv.getContext('2d'), tex }; })();
export function screen(w, h, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#1a1826', fog: false, toneMapped: false }));
  m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 2;
  m.userData.on = (on) => { m.material.map = on ? TV.tex : null; m.material.color.set(on ? '#ffffff' : '#1a1826'); m.material.needsUpdate = true; };
  return m;
}
// a glass pane (the town shows through it, faintly tinted)
export function glass(list) {
  const m = new THREE.Mesh(merge(list), new THREE.MeshBasicMaterial({ color: '#cfefff', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.renderOrder = 4;
  return m;
}
export const pane = (w, h, x, y, z, ry = 0) => { const q = new THREE.PlaneGeometry(w, h); q.rotateY(ry); q.translate(x, y, z); return q; };
// steam from a shower or a bath: soft points rising and spreading, shown while it runs (on(k), 0..1)
export function steam(x, y, z, w = 0.9, n = 46) {
  const r = rng(Math.round(x * 31 + z * 7 + 99)), pos = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * w; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = (r() - 0.5) * w; ph[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aP', new THREE.BufferAttribute(ph, 1));
  const U = { uT: { value: 0 }, uK: { value: 0 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'attribute float aP; uniform float uT; varying float vA; void main(){ float k = fract(aP + uT * 0.22); vec3 p = position * (0.6 + k * 1.4); p.y = k * 2.1; p.x += sin(uT * 1.3 + aP * 20.0) * 0.12 * k; vA = sin(k * 3.1416); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (40.0 + 90.0 * k) / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(1.0, 0.98, 0.96, (0.5 - d) * vA * uK * 0.75); }',
  }));
  m.position.set(x, y, z); m.frustumCulled = false; m.visible = false; m.renderOrder = 5;
  m.userData.U = U;
  m.userData.on = (k) => { U.uK.value = k; m.visible = k > 0.01; };
  return m;
}
// animated water (the villa's pool, the penthouse's hot tub)
export function water(w, d, x, y, z, deep, shallow) {
  const U = { uT: { value: 0 }, uA: { value: new THREE.Color(deep) }, uB: { value: new THREE.Color(shallow) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 1, 1).rotateX(-PI / 2), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform vec3 uA, uB; varying vec2 vP;
      void main(){ float c = sin(vP.x * 3.1 + uT * 1.7) * sin(vP.y * 2.7 - uT * 1.3) + sin((vP.x + vP.y) * 4.3 + uT * 2.1) * 0.5;
        float l = smoothstep(0.75, 1.35, c); vec3 col = mix(uA, uB, 0.5 + 0.25 * c) + vec3(0.55, 0.8, 0.9) * l * 0.45;
        gl_FragColor = vec4(col, 0.72); }`,
  }));
  m.position.set(x, y, z); m.renderOrder = 3;
  m.userData.U = U;
  return m;
}
// a framed picture painted on a board
export function picture(g, B, x, y, z, ry, w, h, frame, draw) {
  const nx = Math.sin(ry), nz = Math.cos(ry), across = Math.abs(nz) > 0.5;
  g.push(box(across ? w + 0.1 : 0.04, h + 0.1, across ? 0.04 : w + 0.1, x - nx * 0.01, y, z - nz * 0.01, frame));
  B.add(w, h, x + nx * 0.015, y, z + nz * 0.015, ry, draw);
}
// walls: along x at z (with gaps [[a, b], ...] in x) or along z at x
export function wallX(g, z, x0, x1, y0, y1, hex, gaps = [], t = 0.2) {
  let a = x0;
  for (const [g0, g1, gy0 = y0, gy1 = y1] of [...gaps, [x1, x1]]) {
    if (g0 > a + 0.01) g.push(pbox(g0 - a, y1 - y0, t, (a + g0) / 2, (y0 + y1) / 2, z, hex));
    if (g1 > g0 && gy0 > y0 + 0.01) g.push(pbox(g1 - g0, gy0 - y0, t, (g0 + g1) / 2, (y0 + gy0) / 2, z, hex));
    if (g1 > g0 && gy1 < y1 - 0.01) g.push(pbox(g1 - g0, y1 - gy1, t, (g0 + g1) / 2, (gy1 + y1) / 2, z, hex));
    a = g1;
  }
}
export function wallZ(g, x, z0, z1, y0, y1, hex, gaps = [], t = 0.2) {
  let a = z0;
  for (const [g0, g1, gy0 = y0, gy1 = y1] of [...gaps, [z1, z1]]) {
    if (g0 > a + 0.01) g.push(pbox(t, y1 - y0, g0 - a, x, (y0 + y1) / 2, (a + g0) / 2, hex));
    if (g1 > g0 && gy0 > y0 + 0.01) g.push(pbox(t, gy0 - y0, g1 - g0, x, (y0 + gy0) / 2, (g0 + g1) / 2, hex));
    if (g1 > g0 && gy1 < y1 - 0.01) g.push(pbox(t, y1 - gy1, g1 - g0, x, (gy1 + y1) / 2, (g0 + g1) / 2, hex));
    a = g1;
  }
}
// a floor of tiles (a, b alternate) or planks (b = null) between x0..x1, z0..z1 at height y
export function floor(g, x0, x1, z0, z1, y, a, b, s = 1) {
  if (!b) { for (let z = z0; z < z1 - 0.01; z += 0.3) g.push(box(x1 - x0, 0.1, Math.min(0.29, z1 - z), (x0 + x1) / 2, y - 0.05, z + 0.15, ((z - z0) / 0.3 | 0) % 3 === 1 ? shadeHex(a, 0.93) : a)); return; }
  for (let x = x0; x < x1 - 0.01; x += s) for (let z = z0; z < z1 - 0.01; z += s) {
    const w = Math.min(s, x1 - x), d = Math.min(s, z1 - z);
    g.push(box(w, 0.1, d, x + w / 2, y - 0.05, z + d / 2, (Math.round(x / s) + Math.round(z / s)) % 2 ? a : b));
  }
}
// a sofa (back towards -z before turning by ry) of width w at (x, z)
export function sofa(g, w, x, z, ry, col, cush) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const add = (ww, hh, dd, lx, y, lz, hex) => { const [px, pz] = at(lx, lz); g.push(box(ww, hh, dd, px, y, pz, hex, 0, ry)); };
  add(w, 0.42, 0.9, 0, 0.21, 0, col); add(w - 0.3, 0.14, 0.72, 0, 0.47, 0.08, cush); add(w, 0.5, 0.22, 0, 0.62, -0.38, col);
  add(0.18, 0.62, 0.9, -w / 2 + 0.09, 0.31, 0, col); add(0.18, 0.62, 0.9, w / 2 - 0.09, 0.31, 0, col);
  for (let i = 0; i < 2; i++) add(0.38, 0.32, 0.12, -w / 4 + i * w / 2, 0.68, -0.25, cush);
}
// a bed (head towards -z before turning): frame, mattress, cover, pillows
export function bed(g, w, l, x, z, ry, frame, cover, pillow = CREAM) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const add = (ww, hh, dd, lx, y, lz, hex) => { const [px, pz] = at(lx, lz); g.push(box(ww, hh, dd, px, y, pz, hex, 0, ry)); };
  add(w + 0.1, 0.3, l + 0.1, 0, 0.2, 0, frame); add(w, 0.2, l, 0, 0.45, 0, '#fbf7f0'); add(w + 0.04, 0.1, l * 0.66, 0, 0.58, l * 0.17, cover);
  add(w + 0.1, 1.0, 0.1, 0, 0.6, -l / 2 - 0.05, frame);
  if (w > 1.2) { add(w * 0.42, 0.14, 0.38, -w * 0.24, 0.62, -l / 2 + 0.3, pillow); add(w * 0.42, 0.14, 0.38, w * 0.24, 0.62, -l / 2 + 0.3, pillow); } else add(w * 0.8, 0.14, 0.38, 0, 0.62, -l / 2 + 0.3, pillow);
}
export const lamp = (g, x, z, h, shade, pools, hiP) => { g.push(cyl(0.2, 0.24, 0.05, 10, x, 0.025, z, BLK), cyl(0.025, 0.025, h, 6, x, h / 2, z, GOLD), cyl(0.16, 0.3, 0.36, 12, x, h + 0.1, z, shade)); pools.push(disc(x, 0.012, z, 1.3, '#ffd9a0', 0.4)); if (hiP) hiP.push(cone(x, h - 0.05, z, 0.28, 0.9, h - 0.1, '#ffe8c0', 0.3)); };
