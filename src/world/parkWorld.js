// Builds Sawgrass Key National Park (world/park.js has the data, world/sawgrassModels.js the models): the painted
// marsh terrain (one heightfield mesh, one canvas), the trestle from Solano Key with its lamps and abutments, the
// park road, car park, entrance arch and plaza, the Ranger Outpost and its dock, the firewatch tower, the cypress
// boardwalk loop, the dock ramps, channel markers, slalom rings, mudbanks, cypress and mangroves (all merged into one
// solid mesh and one glow mesh), the signboards (one atlas), and the marsh plants (sawgrass, cattails, lily pads:
// one InstancedMesh each, only the ones near the camera drawn, fewer on Low, swaying, warm at golden hour), cabbage
// palms, the dawn mist over the flats (one instanced draw, only at dawn) and the water's marsh tint (a small mask the
// ocean shader reads). Everything lives in one group that world/districts.js swaps for a silhouette from afar.
// Colliders, deck surfaces, footprints and boxes for the checks are registered here too.
import { Placement, batch, detailPlan, mergeSteps } from './detail.js';
import { phases } from '../app/boot.js';
import * as THREE from 'three';
import { box, cyl, merge, rng, PI, timeU, VIEW, clamp, fogU } from '../core/util.js';
import { quality, texScale, hdr } from '../core/quality.js';
import { shaped } from '../vehicles/models.js';
import { groundMaterial, palmMesh, smallCopy } from './city.js';
import { shadowTag, shadowStatic } from './shadows.js';
import { createGlow } from './glow.js';
import { footprint, footBox } from './layout.js';
import { linkHit, LANTERN, LANTERN_LANDFALLS, lanternAbutmentBed } from './links.js';
import { boards, P as PAINT } from '../game/dress.js';
import * as SM from './sawgrassModels.js';
import * as SM2 from './sawgrassModels2.js';
import * as SM3 from './sawgrassModels3.js';
import { setLampMap, lampPatch } from './lamplight.js';
import { createBeachFx } from './beach.js';
import {
  PARK, PARK_GRID, BRIDGE, PROAD, CARPARK, PLAZA, ENTRANCE, OUTPOST, SUNNY_AT, TOWER, PICNIC, CLEARING, LAGOON, PARK_DOCK, BW,
  CHANNELS, MUDBANKS, HUMMOCKS, RAMPS, SLALOM, MARKERS, TREES, K, parkBed, parkKind, parkFirmD, fbm, createFbmGrid, polyD, inPark,
  SPRING, SPRING_ROCKS, SPRING_LOGS, RELIC, TUNNELS, alongChannel, SANDBAR, TIDEPOOLS, CRAB_HOLES, BONFIRE, DRIFTWOOD, FAUNA,
} from './park.js';
import { PARK_SIGNS } from '../game/parkLines.js';
import { bedAt } from './sea.js';
import { updateLagoonGlow } from './lagoonGlow.js';

const WL = -0.6;
const local = (o, lx, lz) => { const c = Math.cos(o.yaw || 0), s = Math.sin(o.yaw || 0); return [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; };
// a model geometry placed in the world: yaw about y, then a uniform (or [x, y, z]) scale, then moved
function place(source, x, y, z, yaw = 0, s = 1, pitch = 0) {
  const k = Array.isArray(s) ? s : [s, s, s];
  return new Placement(source, g => {
    g.scale(k[0], k[1], k[2]);
    if (pitch) g.rotateX(pitch);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
  });
}
// Shared prototypes stay in model space across all placements.
const cache = {};
const model = (name, fn) => cache[name] ||= fn();

// ---------------------------------------------------------------- the ground
function farShore({ x0, z0, w, h }) {
  const step = 8, cols = Math.ceil((w - 1) / step) + 1, rows = Math.ceil((h - 1) / step) + 1;
  const positions = [], colors = [], indices = [];
  const grass = new THREE.Color('#6b7a44'), mud = new THREE.Color('#928459'), sand = new THREE.Color('#d5c399');
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = x0 + Math.min(i * step, w - 1), z = z0 + Math.min(j * step, h - 1);
    const y = parkBed(x, z), kind = parkKind(x, z);
    positions.push(x, y, z);
    const color = kind === K.SAND ? sand : y > -0.3 ? grass : mud;
    colors.push(color.r, color.g, color.b);
  }
  // Let the water cover the submerged sides of shore triangles and the channels between hammocks.
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
    if (Math.max(positions[a * 3 + 1], positions[c * 3 + 1], positions[b * 3 + 1]) >= WL) indices.push(a, c, b);
    if (Math.max(positions[b * 3 + 1], positions[c * 3 + 1], positions[d * 3 + 1]) >= WL) indices.push(b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const shore = geo.toNonIndexed();
  geo.dispose();
  return shore;
}

function paintGround(G) {
  const PXM = 2.6, CW = Math.round(G.w * PXM), CH = Math.round(G.h * PXM), tk = texScale();
  const cv = document.createElement('canvas'); cv.width = Math.round(CW * tk); cv.height = Math.round(CH * tk);
  const g = cv.getContext('2d', { willReadFrequently: true });
  const W = cv.width, H = cv.height, s = W / G.w, invS = 1 / s;
  // Keep one stripe of pixels alongside the canvas instead of a second full image.
  const rows = Math.min(32, H);
  const img = g.createImageData(W, rows), d = img.data, bed = G.bed, kind = G.kind;
  const cR = new Int16Array([186, 92, 118, 72, 104, 58, 176, 236, 206]);
  const cG = new Int16Array([168, 102, 150, 64, 86, 70, 164, 228, 214]);
  const cB = new Int16Array([128, 58, 74, 46, 60, 46, 88, 208, 196]);
  const fN = createFbmGrid(W, G.x0, invS, G.z0, invS, 0.18, 0, 0);
  const fN2 = createFbmGrid(W, G.x0, invS, G.z0, invS, 0.9, 3, 0);
  const fDry = createFbmGrid(W, G.x0, invS, G.z0, invS, 0.05, -2, 6);
  const ixTab = new Int32Array(W);
  for (let px = 0; px < W; px++) ixTab[px] = Math.min(G.w - 1, Math.round(px * invS));
  const sbCos = Math.cos(SANDBAR.yaw), sbSin = Math.sin(SANDBAR.yaw), sbInvRx = 1 / SANDBAR.rx, sbInvRz = 1 / SANDBAR.rz;
  const kFirm = K.FIRM, kSea = K.SEA, kSand = K.SAND, kSpring = K.SPRING;
  for (let py = 0; py < H; py++) {
    const z = py * invS, wz = G.z0 + z, j = Math.min(G.h - 1, Math.round(z)), rowO = j * G.w;
    const rN = fN.row(py), rN2 = fN2.row(py), rDry = fDry.row(py);
    const sdz = wz - SANDBAR.z, nearSbZ = sdz > -20 && sdz < 20;
    const stripeRow = py % rows;
    let p = stripeRow * W * 4;
    for (let px = 0; px < W; px++) {
      const o = rowO + ixTab[px], k = kind[o], b = bed[o];
      const n = rN[px], n2 = rN2[px];
      let r = cR[k], gg = cG[k], bb = cB[k];
      if (k === kFirm) {
        const dry = rDry[px] - 0.5;
        r += dry * 70; gg += dry * 30 + (n - 0.5) * 30; bb += (n2 - 0.5) * 16;
      } else if (k === kSea) {
        const t = clamp((-b - 0.6) / 3, 0, 1);
        r += -t * 60 + (n - 0.5) * 20; gg -= t * 46; bb -= t * 26;
        if (nearSbZ) {
          const sdx = G.x0 + px * invS - SANDBAR.x;
          if (sdx > -62 && sdx < 62) {
            const eu = (sdx * sbCos - sdz * sbSin) * sbInvRx, ev = (sdx * sbSin + sdz * sbCos) * sbInvRz;
            const sb = clamp(1.7 - Math.sqrt(eu * eu + ev * ev), 0, 1);
            if (sb > 0) { const f1 = sb * (1 - t); r += f1 * 40; gg += f1 * 44; bb += f1 * 52; }
          }
        }
      } else if (k === kSand) {
        r += (n - 0.5) * 18 + (n2 - 0.5) * 10; gg += (n - 0.5) * 18; bb += (n - 0.5) * 14 - clamp((-b - 0.45) * 60, 0, 30);
      } else if (k === kSpring) {
        const t = clamp((-b - 0.8) / 6, 0, 1);
        r += (n2 - 0.5) * 26 - t * 30; gg += (n2 - 0.5) * 22 - t * 6; bb += (n2 - 0.5) * 16 + t * 8;
      } else {
        r += (n - 0.5) * 30; gg += (n - 0.5) * 28; bb += (n2 - 0.5) * 12;
      }
      d[p] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[p + 1] = gg < 0 ? 0 : gg > 255 ? 255 : gg;
      d[p + 2] = bb < 0 ? 0 : bb > 255 ? 255 : bb;
      d[p + 3] = 255;
      p += 4;
    }
    if (stripeRow === rows - 1 || py === H - 1)
      g.putImageData(img, 0, py - stripeRow, 0, 0, W, stripeRow + 1);
  }
  const X = (x) => (x - G.x0) * s, Z = (z) => (z - G.z0) * s;
  const rect = (x0, z0, x1, z1, col) => { g.fillStyle = col; g.fillRect(X(x0), Z(z0), (x1 - x0) * s, (z1 - z0) * s); };
  const r = rng(77);
  // sandy trails: the car park to the picnic lawn and the boardwalk steps, the plaza to the outpost ramp, the tower
  // hammock from the stairs to the tower and round the clearing
  g.strokeStyle = '#c9b48a'; g.lineCap = 'round'; g.lineJoin = 'round';
  const trail = (pts, w) => { g.lineWidth = w * s; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); };
  trail([[-900, 322], [-908, 338], [-916, 343], [-930, 340.25]], 2.4);
  trail([[-916, 343], [-912, 360], [-896, 372]], 2.2);
  trail([[-870, 380], [-860, 381], [-854.4, 377]], 2.2);
  trail([[-984, 328.25], [-992, 322], [-998, 322]], 2.2);
  trail([[-990, 324], [-1004, 334], [-1012, 344], [-1024, 352], [-1030, 340], [-1020, 320], [-1004, 312]], 1.8);
  // short spur and packed sandy earth hearth for the west clearing campfire circle
  trail([[-1004, 334], [-1012.5, 328.5]], 1.6);
  { const gr = g.createRadialGradient(X(-1012.5), Z(328.5), 0, X(-1012.5), Z(328.5), 4.8 * s); gr.addColorStop(0, 'rgba(176,154,116,.78)'); gr.addColorStop(0.68, 'rgba(182,162,124,.55)'); gr.addColorStop(1, 'rgba(182,162,124,0)'); g.fillStyle = gr; g.fillRect(X(-1017.5), Z(323.5), 10 * s, 10 * s); }
  g.globalAlpha = 0.5; g.strokeStyle = '#a8956c'; trail([[-900, 322], [-908, 338], [-916, 343], [-930, 340.25]], 1); g.globalAlpha = 1;
  // the clearing: a lighter, drier lawn
  { const gr = g.createRadialGradient(X(CLEARING.x), Z(CLEARING.z), 0, X(CLEARING.x), Z(CLEARING.z), CLEARING.r * s); gr.addColorStop(0, 'rgba(196,180,104,.75)'); gr.addColorStop(1, 'rgba(196,180,104,0)'); g.fillStyle = gr; g.fillRect(X(CLEARING.x - CLEARING.r), Z(CLEARING.z - CLEARING.r), CLEARING.r * 2 * s, CLEARING.r * 2 * s); }
  // the road, the plaza and the car park: worn asphalt with a sandy edge, the trestle's abutment
  const ASPH = '#4a4452';
  const { park } = LANTERN_LANDFALLS;
  rect(PROAD.x1 - 1, park.z - LANTERN.hw, park.x, park.z + LANTERN.hw, '#b9a98a');
  rect(PROAD.x1 - 1, park.z - LANTERN.road, park.x, park.z + LANTERN.road, ASPH);
  rect(PROAD.x0 - 0.6, BRIDGE.z1, PROAD.x1 + 0.6, PROAD.z1 + 2, '#b9a98a');
  rect(PROAD.x0, BRIDGE.z1, PROAD.x1, PROAD.z1 + 2, ASPH);
  rect(PLAZA.x0 - 0.6, PLAZA.z0 - 0.6, PLAZA.x1 + 0.6, PLAZA.z1 + 0.6, '#b9a98a'); rect(PLAZA.x0, PLAZA.z0, PLAZA.x1, PLAZA.z1, ASPH);
  rect(CARPARK.x0 - 0.6, CARPARK.z0 - 0.6, CARPARK.x1 + 0.6, CARPARK.z1 + 0.6, '#b9a98a'); rect(CARPARK.x0, CARPARK.z0, CARPARK.x1, CARPARK.z1, ASPH);
  rect(CARPARK.x1, 310, PROAD.x0, 318, ASPH);
  g.globalAlpha = 0.35; for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? '#5e5866' : '#3a3442'; g.fillRect(X(PROAD.x0 - 40 + r() * 80), Z(BRIDGE.z1 + r() * 105), 2, 2); } g.globalAlpha = 1;
  for (let z = BRIDGE.z1 + 2; z < PROAD.z1; z += 8) rect(BRIDGE.x - 0.12, z, BRIDGE.x + 0.12, z + 3, '#f2d36a');
  for (let x = CARPARK.x0 + 2; x < CARPARK.x1 - 1; x += 3.2) for (const [z0, z1] of [[CARPARK.z0 + 1, CARPARK.z0 + 7], [CARPARK.z1 - 7, CARPARK.z1 - 1]]) rect(x, z0, x + 0.16, z1, '#efe8da');
  for (let x = PLAZA.x0 + 3; x < PLAZA.x1 - 3; x += 3.2) rect(x, PLAZA.z1 - 6, x + 0.16, PLAZA.z1 - 1, '#efe8da');
  // the picnic lawn: a brighter mown green
  g.fillStyle = 'rgba(132,178,88,.55)'; g.beginPath(); g.ellipse(X(PICNIC.x - 2), Z(PICNIC.z + 2), 14 * s, 11 * s, 0, 0, 6.3); g.fill();
  // under the boardwalk and round the outpost: the shade of the structures
  g.fillStyle = 'rgba(30,30,20,.25)'; g.fillRect(X(OUTPOST.x - 6.5), Z(OUTPOST.z - 4.5), 13 * s, 9 * s);
  g.fillStyle = 'rgba(30,30,20,.3)'; g.fillRect(X(TOWER.x - 3.5), Z(TOWER.z - 3.5), 7 * s, 7 * s);
  return cv;
}
// the park's lamp light on the ground at night (1 px = 1 m)
function lampMap(G, lamps) {
  const c = document.createElement('canvas'); c.width = G.w; c.height = G.h;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, G.w, G.h); g.globalCompositeOperation = 'lighter';
  for (const [x, z, rad, a] of lamps) {
    const gr = g.createRadialGradient(x - G.x0, z - G.z0, 0, x - G.x0, z - G.z0, rad);
    gr.addColorStop(0, `rgba(255,200,130,${a})`); gr.addColorStop(0.45, `rgba(255,200,130,${a * 0.42})`); gr.addColorStop(1, 'rgba(255,200,130,0)');
    g.fillStyle = gr; g.fillRect(x - G.x0 - rad, z - G.z0 - rad, rad * 2, rad * 2);
  }
  const tex = new THREE.CanvasTexture(c); tex.flipY = false; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  return tex;
}
// the heightfield: 2 m quads over the grid, skipping the deep sea round it
function* groundGeometry(G) {
  const ST = 2, nx = Math.floor((G.w - 1) / ST) + 1, nz = Math.floor((G.h - 1) / ST) + 1;
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
  // Avoid growing a JS array and converting the entire index in a single step.
  const Index = nx * nz > 65535 ? Uint32Array : Uint16Array;
  const indices = new Index((nx - 1) * (nz - 1) * 6);
  const geo = new THREE.BufferGeometry(), normals = new Float32Array(pos.length);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  yield geo;
  let count = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (!i) yield;
    const x = G.x0 + i * ST, z = G.z0 + j * ST, k = j * nx + i;
    const bed = lanternAbutmentBed(LANTERN_LANDFALLS.park, x, z, bedAt(x, z));
    pos[k * 3] = x; pos[k * 3 + 1] = Math.max(bed, -6); pos[k * 3 + 2] = z;
    uv[k * 2] = (i * ST) / (G.w - 1); uv[k * 2 + 1] = 1 - (j * ST) / (G.h - 1);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (!i) yield;
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) < -4.5) continue;
    indices[count++] = a; indices[count++] = c; indices[count++] = b;
    indices[count++] = b; indices[count++] = c; indices[count++] = d;
  }
  const idx = indices.subarray(0, count);
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  yield;
  // Area-weighted normals as in computeVertexNormals, in strips small enough to
  // share a frame with input. The index references the same heightfield grid.
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    if (!(i % 384)) yield 'terrain-faces';
    a.fromArray(pos, idx[i] * 3); b.fromArray(pos, idx[i + 1] * 3); c.fromArray(pos, idx[i + 2] * 3);
    c.sub(b).cross(a.sub(b));
    for (let j = i; j < i + 3; j++) {
      const n = idx[j] * 3;
      normals[n] += c.x; normals[n + 1] += c.y; normals[n + 2] += c.z;
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    if (!(i % 384)) yield 'terrain-normals';
    a.fromArray(normals, i).normalize().toArray(normals, i);
  }
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(G.x0 + G.w / 2, 0, G.z0 + G.h / 2), Math.hypot(G.w, G.h) / 2);
  return geo;
}
// the water's marsh tint for the ocean shader: r = shallow marsh water, g = grass in it, b = a lapping edge
function* waterMask(G) {
  const MW = 256, MH = Math.round(256 * G.h / G.w), data = new Uint8Array(MW * MH * 4);
  const dx = G.w / MW, dz = G.h / MH, fGr = createFbmGrid(MW, G.x0 + dx * 0.5, dx, G.z0 + dz * 0.5, dz, 0.08, 0, 0);
  const sbCos = Math.cos(SANDBAR.yaw), sbSin = Math.sin(SANDBAR.yaw), sbInvRx = 1 / SANDBAR.rx, sbInvRz = 1 / SANDBAR.rz;
  for (let j = 0; j < MH; j++) {
    yield;
    const z = G.z0 + (j + 0.5) * dz, rGr = fGr.row(j);
    const sdz = z - SANDBAR.z, dsZ = z - SPRING.z;
    for (let i = 0; i < MW; i++) {
      if (i && !(i % 64)) yield;
      const x = G.x0 + (i + 0.5) * dx, b = parkBed(x, z), k = parkKind(x, z), dep = Math.max(0, WL - b);
      let sh = 1 - clamp((dep - 0.2) / 1.6, 0, 1), gr = 0;
      if (k === K.SEA) sh *= clamp(1 - (dep - 0.6) / 1.2, 0, 1) * 0.6;
      if (k === K.MARSH || k === K.HUMMOCK || k === K.MUD) gr = clamp(0.55 + (rGr[i] - 0.5) * 1.4, 0.15, 1) * (1 - clamp((dep - 0.25) / 0.5, 0, 1));
      if (k === K.SWAMP) gr = 0.25;
      const edge = dep < 0.18 ? 1 - dep / 0.18 : 0;
      const o = (j * MW + i) * 4;
      const dsX = x - SPRING.x, sdx = x - SANDBAR.x;
      const eu = (sdx * sbCos - sdz * sbSin) * sbInvRx, ev = (sdx * sbSin + sdz * sbCos) * sbInvRz;
      const clear = Math.max(clamp((SPRING.r + 1 - Math.sqrt(dsX * dsX + dsZ * dsZ)) / 2, 0, 1), clamp(1.9 - Math.sqrt(eu * eu + ev * ev), 0, 1) * 0.6);
      if (clear > 0) sh *= 1 - clear;
      data[o] = sh * 255; data[o + 1] = gr * (1 - clear) * 255; data[o + 2] = edge * 255; data[o + 3] = 255 * (1 - clear);
    }
  }
  const t = new THREE.DataTexture(data, MW, MH); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.flipY = false; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- the marsh plants: instanced, near the camera only
function plantMaterial(gold) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'parkplant';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: timeU, uGold: gold });
    sh.vertexShader = 'uniform float uTime, uGold;\n' + sh.vertexShader
      .replace('#include <color_vertex>', `#include <color_vertex>
        // golden hour: the blade tips catch the low sun
        vColor.xyz *= mix(vec3(1.0), vec3(1.32, 1.08, 0.62), uGold * smoothstep(0.2, 1.3, position.y));`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float ph = instanceMatrix[3][0] * 0.37 + instanceMatrix[3][2] * 0.21;
          float sw = smoothstep(0.15, 1.6, position.y) * (0.07 + 0.05 * sin(uTime * 0.31 + ph * 0.1));
          transformed.x += sin(uTime * 1.7 + ph) * sw;
          transformed.z += cos(uTime * 1.3 + ph * 1.3) * sw * 0.7;
        #endif`);
  };
  return shadowTag(m, false, false);
}

export function* buildPark(scene, L, renderer, ocean) {
  const partDone = phases('buildPark');
  const G = PARK_GRID, P = L.props, surf = L.surf, r = rng(2026);
  const group = new THREE.Group(); group.name = 'park';
  scene.add(group);
  const S = [], N = [], glows = [], poolLamps = [], TRESTLE_POOLS = [];
  const nightLamps = { boardwalk: [], lot: [], picnic: [], tower: [], clearing: [], tunnel: [] };
  const bankStakes = [];
  const stats = { tris: 0, plants: {}, drawn: {} };
  const bx = box, cy = cyl;
  // warm, dim night-only park fixtures (shared solid/neon/glow batches and the ground/character lamp map)
  const bollard = (x, z, cat = 'picnic', rad = 11, a = 0.38) => {
    S.push(place(model('pboll', SM3.parkBollard), x, 0, z));
    N.push(place(model('pbollG', SM3.parkBollardGlow), x, 0, z));
    glows.push([x, 0.87, z, '#ffb048', 1.45, 0]);
    poolLamps.push([x, z, rad, a]);
    P.circle(x, z, 0.16, 1.1); footprint('park bollard', x, z, 0.14);
    nightLamps[cat].push([+x.toFixed(1), +z.toFixed(1)]);
  };
  const tlantern = (x, z, yaw, cat = 'clearing', rad = 11.5, a = 0.36) => {
    S.push(place(model('trlan', SM3.trailLantern), x, 0, z, yaw));
    N.push(place(model('trlanG', SM3.trailLanternGlow), x, 0, z, yaw));
    const hx = x + Math.cos(yaw) * 0.36, hz = z - Math.sin(yaw) * 0.36;
    glows.push([hx, 1.6, hz, '#ffb048', 1.85, 0]);
    poolLamps.push([hx, hz, rad, a]);
    P.circle(x, z, 0.14, 2.1); footprint('park trail lantern', x, z, 0.12);
    nightLamps[cat].push([+hx.toFixed(1), +hz.toFixed(1)]);
  };

  // Paint the shared map once for the trail sign, HUD and ground texture.
  const gc = paintGround(G), map = smallCopy(gc, 256, Math.round(256 * G.h / G.w));
  partDone('ground');
  // ---------------------------------------------------------------- the trestle (Solano Key to the arrival hammock)
  {
    const B = BRIDGE, nSeg = Math.round((B.z1 - B.z0) / B.seg);
    for (let i = 0; i < nSeg; i++) {
      const z = B.z0 + (i + 0.5) * B.seg;
      S.push(place(model('trestle', SM.trestleSegment), B.x, B.y - 1.8, z));
      // the pilings run on down to the bed (the model stops just under the water)
      for (const bz of [-2.5, 2.5]) for (const px of [-3.1, 0, 3.1]) S.push(bx(0.3, 3, 0.3, B.x + px, B.y - 1.8 - 0.6 - 1.5, z + bz, '#3a2716'));
      if (i % 2 === 0) {
        const side = (i / 2) % 2 ? 1 : -1, lx = B.x + side * 3.84, ly = B.y + 0.22;
        S.push(place(model('tlamp', SM.trestleLamp), lx, ly, z, side > 0 ? PI : 0));
        N.push(place(model('tlampG', SM.trestleLampGlow), lx, ly, z, side > 0 ? PI : 0));
        const hx = lx - side * 0.98;
        glows.push([hx, ly + 3.9, z, '#ffcf70', 6, 0]);
        footprint('trestle lamp', lx, z, 0.11);
      }
    }
    // the abutments: concrete ramps up onto the deck at both ends, with kerbs
    const ab = (z0, z1, up) => {
      const len = z1 - z0, mid = (z0 + z1) / 2, t = (z) => (up ? z / len + 0.5 : 0.5 - z / len);
      S.push(shaped(B.w, 1, len, B.x, 0, mid, '#c4beb4', (x, y, z) => [x, y > 0 ? 0.03 + B.y * t(z) : -0.6, z]));
      for (const sx of [-1, 1]) S.push(shaped(0.32, 1, len, B.x + sx * (B.w / 2 - 0.16), 0, mid, '#8c8580', (x, y, z) => [x, y > 0 ? B.y * t(z) + 0.22 : -0.6, z]));
      surf.ramp(B.x, mid, up ? 0 : PI, len, B.w, 0, B.y, 'ramp', { trestle: true });
    };
    ab(B.a0, B.z0, true); ab(B.z1, B.a1, false);
    surf.rect(B.x - B.w / 2, B.x + B.w / 2, B.z0, B.z1, B.y, 'deck', { trestle: true });
    // the guard rails are solid for people on the deck (cars are kept between them by world/layout.js)
    for (const sx of [-1, 1]) P.box(B.x + sx * 3.9, (B.z0 + B.z1) / 2, 0.3, B.z1 - B.z0, B.y + 1.2, 0, B.y - 0.1);
    // a welcome sign at the key end: on its own two legs beside the abutment, off the lanes
    for (const sx of [-1, 1]) { S.push(bx(0.25, 3.6, 0.25, B.x + sx * 5.4, 1.8, 140, '#5c4028')); footprint('sign leg: trestle', B.x + sx * 5.4, 140, 0.13); }
  }

  // ---------------------------------------------------------------- the road furniture: entrance arch, car park, lamps
  {
    // the park entrance: two log pylons either side of the road and a carved crossbeam
    const E = ENTRANCE;
    for (const sx of [-1, 1]) {
      const x = E.x + sx * 5.6;
      S.push(bx(0.9, 6.2, 0.9, x, 3.1, E.z, '#6e4e32'), bx(1.2, 0.5, 1.2, x, 0.25, E.z, '#8a8278'), bx(1.1, 0.3, 1.1, x, 6.3, E.z, '#2a6f63'));
      P.box(x, E.z, 0.9, 0.9, 6.2); footprint('entrance pylon', x, E.z, 0.5);
    }
    S.push(bx(12.6, 0.5, 0.6, E.x, 5.6, E.z, '#4a3220'), bx(10.4, 1.7, 0.36, E.x, 4.6, E.z, '#4a3220'));
    // the car park's wheel stops and a low log rail round it
    for (let x = CARPARK.x0 + 3.6; x < CARPARK.x1 - 1.5; x += 3.2) for (const z of [CARPARK.z0 + 0.7, CARPARK.z1 - 0.7]) S.push(bx(1.6, 0.14, 0.24, x, 0.07, z, '#c9c2b6'));
    for (const [x0, x1, z] of [[CARPARK.x0 - 1, CARPARK.x1, CARPARK.z0 - 1.2], [CARPARK.x0 - 1, CARPARK.x1, CARPARK.z1 + 1.2]]) S.push(bx(x1 - x0, 0.18, 0.18, (x0 + x1) / 2, 0.5, z, '#7a5a3a'));
    for (let z = CARPARK.z0 - 1.2; z <= CARPARK.z1 + 1.2; z += 4) S.push(bx(0.2, 0.6, 0.2, CARPARK.x0 - 1.2, 0.3, z, '#5c4028'));
    S.push(bx(0.18, 0.18, CARPARK.z1 - CARPARK.z0 + 2.4, CARPARK.x0 - 1.2, 0.5, (CARPARK.z0 + CARPARK.z1) / 2, '#7a5a3a'));
    P.box(CARPARK.x0 - 1.2, (CARPARK.z0 + CARPARK.z1) / 2, 0.3, CARPARK.z1 - CARPARK.z0 + 2.4, 0.7);
    // lamps along the park road, on the plaza and in the car park (the trestle's design, on the ground)
    const lamp = (x, z, yaw, rad = 11, a = 0.85, cat = null) => {
      S.push(place(model('tlamp', SM.trestleLamp), x, 0, z, yaw)); N.push(place(model('tlampG', SM.trestleLampGlow), x, 0, z, yaw));
      const hx = x + Math.cos(yaw) * 0.98, hz = z - Math.sin(yaw) * 0.98;
      glows.push([hx, 3.9, hz, '#ffcf70', 6, 0]); poolLamps.push([hx, hz, rad, a]);
      P.circle(x, z, 0.16, 4.3); footprint('park lamp', x, z, 0.12);
      if (cat) nightLamps[cat].push([+hx.toFixed(1), +hz.toFixed(1)]);
    };
    for (let z = 306; z < PROAD.z1; z += 22) { lamp(PROAD.x0 - 1.3, z, 0); lamp(PROAD.x1 + 1.3, z + 11, PI); }
    // plaza: south edge (left, centre, right) and north edge either side of the road so the plaza centre stays lit
    // without placing poles inside the Outpost Plaza road rectangle (z 364..377)
    lamp(PLAZA.x0 + 2, PLAZA.z1 + 1.4, PI / 2, 13, 0.65, 'lot');
    lamp(-881, PLAZA.z1 + 1.4, PI / 2, 13.5, 0.65, 'lot');
    lamp(PLAZA.x1 - 6, PLAZA.z1 + 1.4, PI / 2, 13, 0.65, 'lot');
    lamp(-891, PLAZA.z0 - 1.4, -PI / 2, 13, 0.62, 'lot');
    lamp(-868, PLAZA.z0 - 1.4, -PI / 2, 13, 0.62, 'lot');
    // car park: four perimeter corners plus a curbed double-arm mid-lot island lamp in the 16 m central aisle
    lamp(CARPARK.x0 + 4, CARPARK.z0 - 2, -PI / 2, 13, 0.66, 'lot');
    lamp(CARPARK.x1 - 4, CARPARK.z0 - 2, -PI / 2, 13, 0.66, 'lot');
    lamp(CARPARK.x0 + 4, CARPARK.z1 + 2.1, PI / 2, 13, 0.66, 'lot');
    lamp(CARPARK.x1 - 4, CARPARK.z1 + 2.1, PI / 2, 13, 0.66, 'lot');
    {
      const lx = -907, lz = 315;
      S.push(place(model('lotlamp', SM3.parkLotLamp), lx, 0, lz));
      N.push(place(model('lotlampG', SM3.parkLotLampGlow), lx, 0, lz));
      glows.push([lx - 0.98, 4.02, lz, '#ffcf70', 3.8, 0], [lx + 0.98, 4.02, lz, '#ffcf70', 3.8, 0]);
      poolLamps.push([lx, lz, 14, 0.64]);
      const isl = P.box(lx, lz, 1.48, 1.48, 4.3); isl.tag = 'lot-island';
      footprint('car park island lamp', lx, lz, 0.75);
      nightLamps.lot.push([lx, lz]);
    }
    for (let z = BRIDGE.z0 + 5; z < BRIDGE.z1; z += 20) poolLamps.push([BRIDGE.x, z, 9, 0.7]);
    // (the deck's own pools, under each lamp head, for the character / structure map only)
    for (let i = 0; i < Math.round((BRIDGE.z1 - BRIDGE.z0) / BRIDGE.seg); i += 2) { const side = (i / 2) % 2 ? 1 : -1; TRESTLE_POOLS.push([BRIDGE.x + side * 2.86, BRIDGE.z0 + (i + 0.5) * BRIDGE.seg, 8, 0.8]); }
  }

  // ---------------------------------------------------------------- the Ranger Outpost and its dock
  const O = OUTPOST, oyaw = O.yaw;
  {
    S.push(place(model('outpost', SM.rangerOutpost), O.x, 0, O.z, oyaw));
    N.push(place(model('outpostG', SM.outpostGlow), O.x, 0, O.z, oyaw));
    // inside: Sunny's counter, a map on the back wall, a shelf of field guides, a radio, a stuffed (toy) gator
    const add = (g, lx, ly, lz) => { const [x, z] = local(O, lx, lz); g.rotateY(oyaw); g.translate(x, ly, z); S.push(g); };
    const ct = SUNNY_AT.counter;
    add(box(2.6, 1.02, 0.55, 0, 0, 0, '#8c6946'), ct.lx, 1.2 + 0.51, ct.lz); add(box(2.8, 0.08, 0.7, 0, 0, 0, '#c9a46a'), ct.lx, 2.25, ct.lz);
    add(box(2.6, 0.12, 0.05, 0, 0, 0, '#2a6f63'), ct.lx, 1.95, ct.lz + 0.28);
    add(box(2.4, 1.3, 0.06, 0, 0, 0, '#d9c49a'), -1.6, 2.7, -2.45); add(box(2.2, 1.1, 0.07, 0, 0, 0, '#6cae7a'), -1.6, 2.7, -2.44);
    add(box(0.9, 0.5, 0.07, 0, 0, 0, '#3b8fb5'), -1.9, 2.75, -2.43); add(box(0.3, 0.3, 0.08, 0, 0, 0, '#ff8a3d'), -1.1, 2.55, -2.42);
    add(box(1.6, 1.6, 0.4, 0, 0, 0, '#6b4d32'), 2.6, 2.0, -2.3);
    for (let i = 0; i < 6; i++) add(box(0.14, 0.32, 0.26, 0, 0, 0, ['#2a6f63', '#d97706', '#be185d', '#1e3a5f', '#eab308', '#7c5a3c'][i]), 2.05 + i * 0.2, 2.42, -2.25);
    add(box(0.4, 0.24, 0.2, 0, 0, 0, '#3f474e'), -0.6, 2.4, -0.45); add(box(0.04, 0.4, 0.04, 0, 0, 0, '#cbd5e1'), -0.72, 2.65, -0.45);
    add(box(0.9, 0.18, 0.3, 0, 0, 0, '#3d6b38'), 1.2, 2.33, -0.45);
    // the rental stand on the dock
    const st = PARK_DOCK.stand;
    S.push(bx(0.9, 1.0, 1.4, st.x, 0.5 + 0.5, st.z, '#2a6f63'), bx(1.0, 0.06, 1.5, st.x, 1.53, st.z, '#f1ece1'), bx(0.06, 2.0, 0.06, st.x, 2.5, st.z - 0.65, '#cbd5e1'), bx(0.06, 2.0, 0.06, st.x, 2.5, st.z + 0.65, '#cbd5e1'), bx(1.3, 0.1, 1.8, st.x, 3.5, st.z, '#f59e0b'));
    // colliders: under the floor (people on the ground walk round it), the walls and porch rails (for people on
    // the floor), the counter; the floor, the ramp, the dock steps and the dock are surfaces
    const lbox = (lx0, lx1, lz0, lz1, h, y0) => { const [x, z] = local(O, (lx0 + lx1) / 2, (lz0 + lz1) / 2); const a = Math.abs(Math.round(Math.sin(oyaw))) === 1; P.box(x, z, a ? lz1 - lz0 : lx1 - lx0, a ? lx1 - lx0 : lz1 - lz0, h, 0, y0); };
    lbox(-6.1, 6.1, -4.1, 4.1, 0.8);     // (lower than the ramps' last step, so they are not walled off at the porch edge)
    for (const [a, b, c, d] of [[-4.3, -0.75, 2.5, 2.7], [0.75, 4.3, 2.5, 2.7], [-4.3, 4.3, -2.7, -2.5], [-4.3, -4.1, -2.6, 2.6], [4.1, 4.3, -2.6, -0.65], [4.1, 4.3, 0.65, 2.6],
      [-5.95, -3.45, 3.8, 3.96], [-1.35, 5.95, 3.8, 3.96], [-5.95, 5.95, -3.96, -3.8], [-5.96, -5.8, -3.9, 3.9], [5.8, 5.96, -3.9, -0.8], [5.8, 5.96, 0.8, 3.9]]) lbox(a, b, c, d, 4, 1.15);
    lbox(ct.lx - 1.4, ct.lx + 1.4, ct.lz - 0.3, ct.lz + 0.3, 2.3, 1.15);
    const fl = local(O, 0, 0); surf.rect(fl[0] - 6, fl[0] + 6, fl[1] - 4, fl[1] + 4, O.floor, 'deck', { outpost: true });
    { const [x, z] = local(O, -2.4, 5.7); surf.ramp(x, z, oyaw + PI, 3.4, 2.0, 0, O.floor, 'ramp', { outpost: true }); }
    { const [x, z] = local(O, 6.55, 0); surf.ramp(x, z, oyaw - PI / 2, 1.3, 1.5, 0.5, O.floor, 'ramp', { outpost: true }); }
    { const [x, z] = local(O, 8.1, 0); surf.rect(x - 2.1, x + 2.1, z - 1.8, z + 1.8, 0.5, 'deck', { dock: true }); }
    footBox('outpost', fl[0] - 6.1, fl[0] + 10.3, fl[1] - 4.1, fl[1] + 7.5);
    // porch lamps and the windows at night, light on the ground round it
    for (const [lx, lz] of [[-1.05, 2.86], [1.05, 2.86], [4.46, 0.92]]) { const [x, z] = local(O, lx, lz); glows.push([x, 3.38, z, '#ffd166', 4.2, 0]); poolLamps.push([x, z + 1.5, 7, 0.75]); }
    { const [x, z] = local(O, 0, 0); poolLamps.push([x, z, 10, 0.4]); }
  }

  // ---------------------------------------------------------------- the firewatch tower
  {
    const T = TOWER;
    S.push(place(model('tower', SM.firewatchTower), T.x, 0, T.z));
    N.push(place(model('towerG', SM.firewatchTowerGlow), T.x, 0, T.z));
    glows.push([T.x, T.H + 5.42, T.z, '#ff2438', 3.5, 0.25], [T.x, T.H + 1.9, T.z, '#ffe082', 6, 0]);
    P.box(T.x, T.z, 5.6, 5.6, T.H - 0.1);
    surf.rect(T.x - 2.6, T.x + 2.6, T.z - 2.6, T.z + 2.6, T.deck, 'deck', { tower: true });
    footBox('firewatch tower', T.x - 3, T.x + 3, T.z - 3, T.z + 3);
    // tower stair landing lanterns, catwalk lantern, base posts and approach trail light
    const landings = [[1.1, 3.38, -1.1], [1.1, 6.68, 1.1], [-1.1, 9.98, 1.1], [-1.1, 13.28, -1.1], [-2.52, T.H + 1.26, 2.52]];
    for (const [lx, ly, lz] of landings) {
      S.push(place(model('bwlan', SM3.boardwalkLantern), T.x + lx, ly, T.z + lz));
      N.push(place(model('bwlanG', SM3.boardwalkLanternGlow), T.x + lx, ly, T.z + lz));
      glows.push([T.x + lx, ly + 0.31, T.z + lz, '#ffb44e', 1.8, 0]);
      nightLamps.tower.push([+(T.x + lx).toFixed(1), +(T.z + lz).toFixed(1)]);
    }
    tlantern(T.x + 3.6, T.z + 3.4, -0.8, 'tower', 11, 0.4);
    tlantern(T.x - 3.6, T.z - 3.4, 2.3, 'tower', 11, 0.36);
    tlantern(-992.2, 324.4, -2.1, 'tower', 11, 0.38);
    poolLamps.push([T.x, T.z, 9, 0.32]);
  }

  // ---------------------------------------------------------------- the cypress boardwalk loop
  const rails = [];          // [x0, z0, x1, z1] railing lines (for the herons and the colliders)
  {
    const y0 = 0;
    const seg = (x, z, yaw, open = 0) => {
      if (!open) { S.push(place(model('bw', SM.boardwalkSegment), x, y0, z, yaw)); return; }
      // a segment open on one side (where a spur joins): the model without that side's rails and posts
      const parts = [box(0.16, 0.2, 6, -0.95, 1.06, 0, '#6b4d32'), box(0.16, 0.2, 6, 0.95, 1.06, 0, '#6b4d32'), box(0.1, 0.09, 6, -1.2, 2.18, 0, '#8f6c47'), box(0.08, 0.08, 6, -1.2, 1.68, 0, '#8f6c47')];
      for (let i = 0; i < 8; i++) parts.push(box(2.5, 0.09, 0.68, 0, 1.16, -2.625 + i * 0.75, i % 2 ? '#9c7852' : '#8a6845'));
      for (const bz of [-1.5, 1.5]) { for (const sx of [-1.02, 1.02]) parts.push(box(0.18, 1.5, 0.18, sx, 0.35, bz, '#6b4d32')); parts.push(box(0.12, 1.1, 0.12, -1.2, 1.72, bz, '#6b4d32')); }
      // ... but only the spur's 2.5 m is open: rails and posts close the rest of that side
      for (const zc of [-2.125, 2.125]) { parts.push(box(0.1, 0.09, 1.75, 1.2, 2.18, zc, '#8f6c47'), box(0.08, 0.08, 1.75, 1.2, 1.68, zc, '#8f6c47')); }
      for (const bz of [-3, -1.25, 1.25, 3]) parts.push(box(0.12, 1.1, 0.12, 1.2, 1.72, bz, '#6b4d32'));
      S.push(place(merge(parts), x, y0, z, yaw + (open > 0 ? 0 : PI)));
    };
    const deck = (x0, x1, z0, z1) => { surf.rect(x0, x1, z0, z1, BW.y, 'deck', { boardwalk: true }); P.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0.9); };
    const rail = (x0, z0, x1, z1) => { rails.push([x0, z0, x1, z1]); const len = Math.hypot(x1 - x0, z1 - z0); P.box((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.16, Math.abs(z1 - z0) + 0.16, 3.4, 0, 1.15); void len; };
    for (const run of BW.runs) {
      const L0 = run.a0, L1 = run.a0 + run.n * BW.S;
      for (let k = 0; k < run.n; k++) {
        const a = run.a0 + (k + 0.5) * BW.S;
        const open = run.gap === k ? run.side : 0;
        if (run.along === 'z') seg(run.x, a, 0, open); else seg(a, run.z, PI / 2);
      }
      if (run.along === 'z') {
        deck(run.x - 1.25, run.x + 1.25, L0, L1);
        for (const s of [-1, 1]) {
          if (run.gap !== undefined && s === run.side) {
            const g0 = run.a0 + run.gap * BW.S, g1 = g0 + BW.S, gm = (g0 + g1) / 2, xr = run.x + s * 1.2;
            rail(xr, L0, xr, gm - 1.25); rail(xr, gm + 1.25, xr, L1);      // (only the spur's 2.5 m stays open)
          }
          else rail(run.x + s * 1.2, L0, run.x + s * 1.2, L1);
        }
      } else { deck(L0, L1, run.z - 1.25, run.z + 1.25); for (const s of [-1, 1]) rail(L0, run.z + s * 1.2, L1, run.z + s * 1.2); }
    }
    const cornerYaw = [-PI / 2, PI, PI / 2, 0];
    BW.corners.forEach(([x, z], i) => {
      S.push(place(model('bwc', SM.boardwalkCorner), x, y0, z, cornerYaw[i]));
      deck(x - 1.25, x + 1.25, z - 1.25, z + 1.25);
      const ox = i === 0 || i === 3 ? -1 : 1, oz = i < 2 ? -1 : 1;
      rail(x + ox * 1.2, z - 1.25, x + ox * 1.2, z + 1.25); rail(x - 1.25, z + oz * 1.2, x + 1.25, z + oz * 1.2);
    });
    for (const sp of BW.spurs) {
      const cx = sp.x0 + sp.dir * 3;
      S.push(place(model('bw', SM.boardwalkSegment), cx, y0, sp.z, PI / 2));
      deck(Math.min(sp.x0, sp.x0 + sp.dir * 6), Math.max(sp.x0, sp.x0 + sp.dir * 6), sp.z - 1.25, sp.z + 1.25);
      const sx = sp.x0 + sp.dir * 7.5;
      S.push(place(model('bws', SM.boardwalkStairs), sx, y0, sp.z, sp.dir > 0 ? PI / 2 : -PI / 2));
      surf.ramp(sx, sp.z, sp.dir > 0 ? -PI / 2 : PI / 2, 3, 2.4, 0, BW.y, 'ramp', { boardwalk: true });
      for (const s of [-1, 1]) { rail(sp.x0, sp.z + s * 1.2, sp.x0 + sp.dir * 6, sp.z + s * 1.2); P.box(sx, sp.z + s * 1.2, 3, 0.16, 3.4, 0, 0.3); }
      footBox('boardwalk stairs', Math.min(sp.x0, sx + sp.dir * 1.5), Math.max(sp.x0, sx + sp.dir * 1.5), sp.z - 1.3, sp.z + 1.3);
    }
    // warm, dim rail-post lanterns every 12 m around the 226 m loop, on both spurs and at both stair feet
    const bwLantern = (x, z) => {
      S.push(place(model('bwlan', SM3.boardwalkLantern), x, 2.22, z));
      N.push(place(model('bwlanG', SM3.boardwalkLanternGlow), x, 2.22, z));
      glows.push([x, 2.53, z, '#ffa940', 1.65, 0]);
      poolLamps.push([x, z, 7.5, 0.42]);
      nightLamps.boardwalk.push([+x.toFixed(1), +z.toFixed(1)]);
    };
    for (const run of BW.runs) {
      for (let k = 0; k < run.n; k += 2) {
        const a = run.a0 + (k + 0.5) * BW.S;
        const p = a + (run.along === 'z' ? (run.x === BW.xE ? -1.5 : 1.5) : (run.z === BW.zN ? 1.5 : -1.5));
        let s = (k / 2) % 2 ? 1 : -1;
        // on the gap segment, keep the lantern on the closed opposite rail so it never floats over the spur opening
        if (run.gap === k) s = -run.side;
        if (run.along === 'z') bwLantern(run.x + s * 1.2, p); else bwLantern(p, run.z + s * 1.2);
      }
    }
    for (const sp of BW.spurs) bwLantern(sp.x0 + sp.dir * 4.5, sp.z - sp.dir * 1.2);
    tlantern(-929.4, 342.4, -2.1, 'boardwalk', 11, 0.4);
    tlantern(-985.2, 326.0, 2.1, 'boardwalk', 11, 0.4);
  }

  // ---------------------------------------------------------------- the picnic area (phase 2: Gemini's picnicTable and
  // parkBin; the bins' lids are their own instanced mesh, lifted by the raccoons: actors/parkfauna.js)
  const bins = [...PICNIC.bins.map(([x, z]) => ({ x, z, yaw: 0 })), { x: OUTPOST.x - 8.6, z: OUTPOST.z + 6.4, yaw: 0 }];
  {
    const table = (x, z, yaw) => {
      S.push(place(model('ptable', SM2.picnicTable), x, 0, z, yaw + PI / 2));
      P.box(x, z, 2.0, 1.6, 0.8, yaw); P.seat(x + Math.sin(yaw) * 0.6, z + Math.cos(yaw) * 0.6, yaw + PI, 0.45, 'bench');
    };
    for (const [x, z, yaw] of PICNIC.tables) table(x, z, yaw);
    for (const b of bins) { S.push(place(model('pbin', SM2.parkBin.body), b.x, 0, b.z, b.yaw)); P.circle(b.x, b.z, 0.4, 1); }
    // a grill and a little shelter roof over the middle table
    S.push(bx(0.5, 0.9, 0.5, PICNIC.x + 6, 0.45, PICNIC.z - 6, '#3f474e'), bx(0.7, 0.1, 0.5, PICNIC.x + 6, 0.95, PICNIC.z - 6, '#24292e'));
    P.box(PICNIC.x + 6, PICNIC.z - 6, 0.6, 0.6, 1);
    // two old pilings off the outpost dock: the pelicans' lookout posts
    for (const [x, z] of FAUNA.pelicanPilings) { const by = parkBed(x, z); S.push(cy(0.2, 0.24, 1.45 - by, 7, x, (1.45 + by) / 2, z, '#5c4028'), cy(0.22, 0.22, 0.06, 7, x, 1.46, z, '#e8e2d4')); }
    // warm low bollards across the picnic lawn, the lawn to the boardwalk spur, the trail map and the outpost path
    for (const [bx0, bz0, rad, a] of [
      [-913.5, 350.5, 11.5, 0.4], [-921.5, 354.5, 11.5, 0.4],
      [-917.5, 340.5, 11, 0.38], [-904.5, 336.0, 11, 0.38],
      [-905.5, 365.5, 11, 0.38], [-926.0, 370.0, 10.5, 0.35], [-859.0, 379.5, 10.5, 0.38],
    ]) bollard(bx0, bz0, 'picnic', rad, a);
  }

  // ---------------------------------------------------------------- the west clearing campfire place (outside the r 13
  // panther clearing so dusk crossings and parkWorld.check() stay clean, inside the sandy loop trail)
  const CAMPFIRE = { x: -1012.5, z: 328.5 };
  const campEmberPart = place(model('cfringG', SM3.campfireGlow), CAMPFIRE.x, 0, CAMPFIRE.z);
  {
    S.push(place(model('cfring', SM3.campfireRing), CAMPFIRE.x, 0, CAMPFIRE.z));
    P.circle(CAMPFIRE.x, CAMPFIRE.z, 1.05, 0.55);
    poolLamps.push([CAMPFIRE.x, CAMPFIRE.z, 13.5, 0.62]);
    nightLamps.clearing.push([CAMPFIRE.x, CAMPFIRE.z]);
    // four split-log benches around the fire ring, each a two-person seat looking at the flames
    for (const [dx, dz, yaw] of [[0, -2.75, 0], [2.75, 0, -PI / 2], [0, 2.75, PI], [-2.75, 0, PI / 2]]) {
      const x = CAMPFIRE.x + dx, z = CAMPFIRE.z + dz;
      S.push(place(model('clbench', SM3.campLogBench), x, 0, z, yaw));
      P.box(x, z, 2.1, 0.46, 0.52, yaw);
      const face = Math.atan2(-dx, -dz);
      for (const o of [-0.52, 0.52]) P.seat(x + (dz ? o : 0) + Math.sin(face) * 0.06, z + (dx ? o : 0) + Math.cos(face) * 0.06, face, 0.48, 'log');
    }
    // firewood rack & chopping stump beside the camp, plus a ranger bench overlooking the panther clearing
    S.push(place(model('fwstack', SM3.firewoodStack), -1016.0, 0, 324.6, 0.35));
    P.box(-1016.0, 324.6, 2.1, 0.7, 0.9, 0.35);
    {
      const rx = -1005.2, rz = 332.8, ryaw = -0.25;
      S.push(place(model('rbench', SM3.rangerBench), rx, 0, rz, ryaw));
      P.box(rx, rz, 1.9, 0.7, 0.9, ryaw);
      for (const o of [-0.45, 0.45]) P.seat(rx + Math.cos(ryaw) * o, rz - Math.sin(ryaw) * o, ryaw, 0.48, 'bench');
    }
    // rustic fallen cypress log and weathered stumps around the meadow rim (all >= 14 m from CLEARING)
    S.push(place(model('flog', SM3.fallenLog), -1024.8, 0, 343.0, 0.55));
    P.box(-1024.8, 343.0, 0.85, 3.2, 0.65, 0.55);
    for (const [sx, sz, syaw] of [[-1021.0, 336.0, 0.4], [-999.2, 355.0, 1.8], [-1018.8, 357.5, 2.6], [-1006.8, 322.2, 0.9]]) {
      S.push(place(model('tstump', SM3.treeStump), sx, 0, sz, syaw));
      P.circle(sx, sz, 0.36, 0.55);
    }
    // warm dim trail lanterns framing the camp, loop trail and clearing rim
    for (const [lx, lz, lyaw, rad, a] of [
      [-1017.2, 332.2, -0.3, 11, 0.36], [-1001.2, 333.2, -2.5, 11, 0.35],
      [-1027.2, 346.5, 0.1, 11.5, 0.36], [-1015.0, 359.5, 1.3, 11.5, 0.36],
      [-998.0, 353.5, 2.6, 11.5, 0.36], [-1020.5, 317.5, -1.2, 11, 0.34],
      [-1008.2, 310.5, -1.6, 11, 0.34],
    ]) tlantern(lx, lz, lyaw, 'clearing', rad, a);
  }
  const lidMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const lids = new THREE.InstancedMesh(SM2.parkBin.lid(), lidMat, bins.length);
  lids.frustumCulled = false; group.add(lids);
  const lidA = bins.map(() => 0);
  function setLid(i, a) {
    const b = bins[i]; if (!b) return;
    lidA[i] = a;
    const m4 = new THREE.Matrix4().makeRotationY(b.yaw).multiply(new THREE.Matrix4().makeRotationX(-a)), at = SM2.parkBin.lidAt;
    m4.setPosition(b.x + at[0] * Math.cos(b.yaw) + at[2] * Math.sin(b.yaw), at[1], b.z - at[0] * Math.sin(b.yaw) + at[2] * Math.cos(b.yaw));
    lids.setMatrixAt(i, m4); lids.instanceMatrix.needsUpdate = true;
  }
  bins.forEach((b, i) => setLid(i, 0));

  // ---------------------------------------------------------------- on the water: dock ramps, markers, mudbanks, slalom posts
  {
    for (const rp of RAMPS) {
      S.push(place(model('ramp', SM.dockRamp), rp.x, WL - 0.05, rp.z, rp.yaw));
      rp.y0 = WL; rp.y1 = WL + rp.h;
    }
    for (const m of MARKERS) {
      const y = parkBed(m.x, m.z);
      S.push(bx(0.22, 2.4 - y, 0.22, m.x, (2.4 + y) / 2 - 0.6, m.z, '#5c4028'));
      if (m.red) S.push(shaped(0.7, 0.7, 0.08, m.x, 2.2, m.z, '#e0303a', (x, yy, z) => [x * (yy > 0 ? 0.05 : 1), yy, z]));
      else S.push(bx(0.6, 0.6, 0.08, m.x, 2.2, m.z, '#2fae5a'));
      N.push(bx(0.12, 0.12, 0.12, m.x, 2.62, m.z, m.red ? '#ff3040' : '#30ff70'));
      glows.push([m.x, 2.65, m.z, m.red ? '#ff3a4a' : '#3aff7a', 2.2, 0.15]);
    }
    // mangrove tunnels & spring run: low warm piling lanterns along the bank edges (outside the navigable lanes)
    for (const [chId, t, side] of [
      ['mangrove', 2, -1], ['mangrove', 14, -1], ['mangrove', 23, 1], ['mangrove', 34, -1],
      ['mangrove', 45, 1], ['mangrove', 56, -1], ['mangrove', 66, 1],
      ['springrun', 6, 1], ['springrun', 14, -1], ['springrun', 23, 1], ['springrun', 28, -1],
    ]) {
      const ch = CHANNELS.find((c) => c.id === chId), a = alongChannel(chId, t);
      if (!ch || !a) continue;
      const off = ch.w / 2 + 0.45, mx = a.x + a.uz * side * off, mz = a.z - a.ux * side * off, yaw = Math.atan2(a.ux, a.uz);
      S.push(place(model('chlan', SM3.channelLanternPost), mx, WL, mz, yaw));
      N.push(place(model('chlanG', SM3.channelLanternPostGlow), mx, WL, mz, yaw));
      glows.push([mx, WL + 1.49, mz, '#ffa23c', 1.85, 0]);
      poolLamps.push([mx, mz, 7, 0.36]);
      nightLamps.tunnel.push([+mx.toFixed(1), +mz.toFixed(1)]);
    }
    for (const [x, z, rad] of MUDBANKS) S.push(place(model('mud', SM.mudbank), x, WL - 0.33, z, r() * 6.28, [rad / 3, 1, rad / 3]));
    // Amber caps mark dry edges without lighting the marsh or adding collision obstacles.
    // All geometry and halos join the existing batches; four sides make the firm islands readable on approach.
    const stake = (x, z, kind, bank) => {
      const y = parkBed(x, z), glowIndex = glows.length;
      S.push(bx(0.12, 1.15, 0.12, x, y + 0.525, z, '#69563c'));
      N.push(bx(0.22, 0.22, 0.22, x, y + 1.02, z, '#b88a40'));
      glows.push([x, y + 1.02, z, new THREE.Color('#ffba55').multiplyScalar(0.45), 1.15, 0]);
      bankStakes.push({ x, y, z, kind, bank, glowIndex });
    };
    MUDBANKS.forEach(([x, z, rad], i) => stake(x, z - rad * 0.45, 'mud', i));
    HUMMOCKS.forEach(([cx, cz, rx, rz], i) => {
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let k = 1;
        // Stay inside the actual noisy firm contour, not the ideal ellipse or a channel.
        while (k > 0.2 && parkFirmD(cx + dx * rx * k, cz + dz * rz * k) > -0.6) k -= 0.05;
        stake(cx + dx * rx * k, cz + dz * rz * k, 'firm', i);
      }
    });
    // the slalom gates: a post each side of every ring (the rings themselves are their own mesh, lit by the course)
    SLALOM.pts.forEach(([x, z], i) => {
      const [nx, nz] = SLALOM.pts[Math.min(i + 1, SLALOM.pts.length - 1)], [px, pz] = SLALOM.pts[Math.max(i - 1, 0)], ux = nx - px, uz = nz - pz, ul = Math.hypot(ux, uz) || 1;
      SLALOM.pts[i].yaw = Math.atan2(ux / ul, uz / ul);
      for (const s of [-1, 1]) { const qx = x + (uz / ul) * s * (SLALOM.r + 0.2), qz = z - (ux / ul) * s * (SLALOM.r + 0.2); S.push(bx(0.22, 4.4, 0.22, qx, 0.6, qz, i === 0 || i === SLALOM.pts.length - 1 ? '#f2f0ea' : '#f59e0b')); }
    });
  }
  // the rings: one instanced torus, coloured by the course state (game/park.js paints them)
  const ringGeo = new THREE.TorusGeometry(SLALOM.r, 0.16, 6, 28);
  const rings = new THREE.InstancedMesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), SLALOM.pts.length);
  {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), e = new THREE.Euler();
    SLALOM.pts.forEach(([x, z, yaw], i) => { rings.setMatrixAt(i, m4.compose(v.set(x, SLALOM.y + WL + 0.4, z), q.setFromEuler(e.set(0, SLALOM.pts[i].yaw, 0)), one)); rings.setColorAt(i, new THREE.Color(i === 0 ? '#ffffff' : '#ffb347')); void yaw; });
    rings.frustumCulled = false; group.add(rings);
  }

  partDone('structures');
  // ---------------------------------------------------------------- trees: cypress, mangroves (merged), cabbage palms
  for (const t of TREES.cypress) S.push(place(model(t.b ? 'cypB' : 'cypA', t.b ? SM.cypressB : SM.cypressA), t.x, Math.min(0, parkBed(t.x, t.z)) - 0.1, t.z, t.yaw, t.s));
  for (const t of TREES.mangroves) S.push(place(model(t.b ? 'manB' : 'manA', t.b ? SM.mangroveClumpB : SM.mangroveClump), t.x, Math.max(WL - 0.5, Math.min(0, parkBed(t.x, t.z))), t.z, t.yaw, t.s));
  for (const t of TREES.cypress) if (parkBed(t.x, t.z) > -0.3) P.circle(t.x, t.z, 0.6 * t.s, 9);
  const palms = [];
  {
    const pr = rng(515);
    for (let i = 0; i < 400 && palms.length < 26; i++) {
      const hamm = pr() < 0.6, x = hamm ? -935 + pr() * 90 : -1036 + pr() * 58, z = hamm ? 280 + pr() * 110 : 292 + pr() * 80;
      const f = parkFirmD(x, z);
      if (f > -1.2 || f < -9) continue;                                   // along the hammocks' edges
      if (x > PROAD.x0 - 4 && x < PROAD.x1 + 4) continue;
      if (x > CARPARK.x0 - 3 && x < CARPARK.x1 + 3 && z > CARPARK.z0 - 3 && z < CARPARK.z1 + 3) continue;
      if (x > PLAZA.x0 - 3 && x < PLAZA.x1 + 3 && z > PLAZA.z0 - 3 && z < PLAZA.z1 + 5) continue;
      if (Math.hypot(x - O.x, z - O.z) < 12 || Math.hypot(x - TOWER.x, z - TOWER.z) < 7 || Math.hypot(x - CLEARING.x, z - CLEARING.z) < CLEARING.r + 2 || Math.hypot(x - PICNIC.x, z - PICNIC.z) < 12) continue;
      if (palms.some((p) => Math.hypot(p.x - x, p.z - z) < 6) || TREES.cypress.some((c) => Math.hypot(c.x - x, c.z - z) < 5)) continue;
      if (Math.abs(x - ENTRANCE.x) < 9 && Math.abs(z - ENTRANCE.z) < 4) continue;
      if (linkHit(LANTERN, x, z, 3)) continue;                              // (the Lantern Causeway's road, world/links.js)
      palms.push({ x, z, s: 0.75 + pr() * 0.35, yaw: pr() * 6.28 });
    }
    for (const p of palms) P.circle(p.x, p.z, 0.3 * p.s, 8);
  }
  const palmM = palms.length ? palmMesh(palms) : null;
  if (palmM) group.add(palmM);

  // ---------------------------------------------------------------- signboards (one atlas): the entrance, the outpost, trail signs
  const Bd = boards(1024);
  {
    const sign = (w, h, x, y, z, yaw, title, body, col = '#f1e3c0', ink = '#3a2a18') => Bd.add(w, h, x, y, z, yaw, (c, W, H) => {
      PAINT.fill(c, W, H, col); PAINT.frame(c, W, H, '#5c4028', Math.max(3, H * 0.05));
      if (title) PAINT.text(c, title, W / 2, body ? H * 0.24 : H / 2, H * (body ? 0.2 : 0.46), ink, { max: W * 0.9, font: 'Georgia, serif' });
      if (body) wrap(c, body, W / 2, title ? H * 0.58 : H / 2, W * 0.86, H * (title ? 0.14 : 0.18), ink);
    });
    // the entrance crossbeam: both faces
    for (const [zo, yaw] of [[-0.19, PI], [0.19, 0]]) Bd.add(10, 1.5, ENTRANCE.x, 4.6, ENTRANCE.z + zo, yaw, (c, W, H) => {
      PAINT.fill(c, W, H, '#3b2a18'); PAINT.frame(c, W, H, '#c9a46a', 4);
      PAINT.text(c, 'SAWGRASS KEY', W / 2, H * 0.4, H * 0.42, '#f6e7c1', { font: 'Georgia, serif', max: W * 0.9 });
      PAINT.text(c, 'NATIONAL PARK', W / 2, H * 0.78, H * 0.22, '#7fd8a0', { max: W * 0.9 });
    });
    // the outpost's carved board
    { const [x, z] = local(O, 0, 4.29); Bd.add(3.9, 0.7, x, 4.28, z, oyaw, (c, W, H) => { PAINT.fill(c, W, H, '#d6b483'); PAINT.text(c, 'RANGER OUTPOST', W / 2, H * 0.52, H * 0.5, '#4a3220', { font: 'Georgia, serif', max: W * 0.92 }); }); }
    // the airboat rental board on the dock stand
    { const st = PARK_DOCK.stand; Bd.add(1.3, 0.5, st.x - 0.52, 1.25, st.z, -PI / 2, (c, W, H) => { PAINT.fill(c, W, H, '#1f5a50'); PAINT.text(c, 'AIRBOATS', W / 2, H * 0.36, H * 0.34, '#ffd166', { max: W * 0.9 }); PAINT.text(c, '$40 A RIDE', W / 2, H * 0.76, H * 0.24, '#f1ece1', { max: W * 0.9 }); }); }
    // the trestle's welcome board at the key end
    Bd.add(10, 1.2, BRIDGE.x, 3.2, 140.15, 0, (c, W, H) => { PAINT.fill(c, W, H, '#2a6f63'); PAINT.frame(c, W, H, '#f1ece1', 4); PAINT.text(c, 'SAWGRASS TRESTLE · NATIONAL PARK AHEAD', W / 2, H / 2, H * 0.36, '#f6e7c1', { max: W * 0.92 }); });
    S.push(bx(10.4, 1.4, 0.2, BRIDGE.x, 3.2, 140, '#5c4028'));
    // trail signs: PARK_SIGNS (game/parkLines.js) painted on Gemini's parkSign boards round the park, each where it
    // means something (the manatee and tunnel signs at the tunnels, the spring's at the spring, the sandbar's out there)
    const spots = [[-890, 296, PI / 2], [-995.5, 457.5, PI], [-930, 336, PI / 2], [-888, 334, PI / 2], [-985.5, 421.5, PI / 2 + 0.3], [-1000, 494.5, PI],
      [-843.5, 534, 0.3], [-912, 341, -PI / 2], [-994, 314, 0], [-1018, 330, -PI / 2], [-866, 382, 0], [-845, 377, PI]];
    const list = Array.isArray(PARK_SIGNS) ? PARK_SIGNS : [];
    list.slice(0, spots.length).forEach((txt, i) => {
      const [x, z, yaw] = spots[i], wet = parkFirmD(x, z) > 0.6, y = wet ? Math.max(WL + 0.12, parkBed(x, z)) : 0;
      S.push(place(model('psign', SM2.parkSign), x, y, z, yaw));
      if (wet && parkBed(x, z) < y - 0.05) for (const sx of [-0.62, 0.62]) S.push(place(box(0.12, y - parkBed(x, z) + 0.2, 0.12, sx, -(y - parkBed(x, z)) / 2, 0, '#4a3220'), x, y, z, yaw));
      sign(1.3, 0.58, x + Math.sin(yaw) * 0.085, y + 1.25, z + Math.cos(yaw) * 0.085, yaw, '', String(txt || '').slice(0, 80));
      if (!wet) { P.box(x, z, 1.8, 0.4, 2, yaw); footprint('sign leg: park sign', x, z, 0.9); }
    });
    // the trailhead map board by the car park: the park's own map painted on it, with the places named
    {
      const tx = -897, tz = 336.2, tyaw = PI;
      S.push(place(model('pmap', SM2.trailMapBoard), tx, 0, tz, tyaw));
      Bd.add(1.84, 1.12, tx + Math.sin(tyaw) * 0.11, 1.48, tz + Math.cos(tyaw) * 0.11, tyaw, (c, W, H) => {
        PAINT.fill(c, W, H, '#e3d2b0');
        const pad = H * 0.16, mw = W - pad * 0.6, mh = H - pad * 1.5;
        c.drawImage(map, pad * 0.3, pad * 1.2, mw, mh);
        PAINT.text(c, 'SAWGRASS KEY · TRAILS & WATERWAYS', W / 2, pad * 0.6, pad * 0.62, '#3a2a18', { max: W * 0.94, font: 'Georgia, serif' });
        const mx = (x) => pad * 0.3 + (x - G.x0) / G.w * mw, mz = (z) => pad * 1.2 + (z - G.z0) / G.h * mh;
        const tag = (x, z, t, col = '#2a6f63') => { c.fillStyle = col; c.beginPath(); c.arc(mx(x), mz(z), H * 0.018, 0, 6.3); c.fill(); PAINT.text(c, t, mx(x), mz(z) - H * 0.04, H * 0.045, '#1b1208', { max: W * 0.3 }); };
        tag(OUTPOST.x, OUTPOST.z, 'OUTPOST', '#d97706'); tag(TOWER.x, TOWER.z, 'TOWER', '#d97706'); tag((BW.xE + BW.xW) / 2, BW.zN + 10, 'BOARDWALK');
        tag(SPRING.x, SPRING.z, 'CRYSTAL SPRINGS', '#1aa6b8'); tag(-1030, 431, 'MANGROVE TUNNELS'); tag(SANDBAR.x, SANDBAR.z, 'PELICAN SANDBAR', '#c9a46a'); tag(-870, 455, 'SAWGRASS FLATS');
        tag(tx, tz, 'YOU ARE HERE', '#e0303a');
      });
      P.box(tx, tz, 2.7, 1.0, 2.6, tyaw); footprint('sign leg: trail map', tx, tz, 1.3);
    }
  }
  const signMesh = Bd.mesh();
  if (signMesh) group.add(signMesh);

  // All collisions (including the lagoon) must precede the shared spatial index.
  for (const pc of SPRING_ROCKS.pieces) if (pc.id === 'ledge') P.circle(pc.x - Math.sin(pc.yaw) * 0.9, pc.z - Math.cos(pc.yaw) * 0.9, 2.2, 2.2);
  for (const [x, z] of TIDEPOOLS) P.circle(x, z, 1.9, 0.4);
  // ---------------------------------------------------------------- the far-away silhouette (world/districts.js)
  const silBoxes = [[TOWER.x - 2.5, TOWER.x + 2.5, TOWER.z - 2.5, TOWER.z + 2.5, 21, '#6e4e32', 0], [O.x - 6, O.x + 6, O.z - 4, O.z + 4, 5.2, '#b88b5a', 0], [BRIDGE.x - 4, BRIDGE.x + 4, BRIDGE.z0, BRIDGE.z1, 2.6, '#5c4028', 0],
    [BW.xW - 6, BW.xE + 4, BW.zN - 6, BW.zS + 6, 8.5, '#587d3a', 0], [-1030, -990, 300, 360, 8, '#587d3a', 0], [-1060, -990, 418, 440, 4.5, '#2e6b38', 0]];
  const api = {
    group, rings, rails, stats, silBoxes, silTerrain: () => farShore(G), bins, setLid, lidA, nightLamps, poolLamps, bankStakes,
    groundCanvas: map, update() {}, setLights() {},
    // the park's own placement check (debug.beachCheck adds it): nothing growing or standing where it must not
    //   the road, the plaza and the car park; the slalom rings and the dock ramps' run-ups; the airboat dock and its
    //   rental slots; the boardwalk's deck; the panther's clearing; in front of Sunny's counter
    check() {
      const bad = [], zones = [
        { what: 'park road', x0: PROAD.x0, x1: PROAD.x1, z0: BRIDGE.z1, z1: PROAD.z1 },
        { what: 'plaza', x0: PLAZA.x0, x1: PLAZA.x1, z0: PLAZA.z0, z1: PLAZA.z1 }, { what: 'car park', x0: CARPARK.x0, x1: CARPARK.x1, z0: CARPARK.z0, z1: CARPARK.z1 },
        ...BW.runs.map((rn) => (rn.along === 'z' ? { what: 'boardwalk', x0: rn.x - 1.3, x1: rn.x + 1.3, z0: BW.zN, z1: BW.zS } : { what: 'boardwalk', x0: BW.xW, x1: BW.xE, z0: rn.z - 1.3, z1: rn.z + 1.3 })),
      ];
      const circles = [...SLALOM.pts.map(([x, z]) => ({ what: 'slalom ring', x, z, r: 5 })), ...PARK_DOCK.slots.map((s) => ({ what: 'airboat slot', x: s.x, z: s.z, r: 3.5 })), { what: 'panther clearing', x: CLEARING.x, z: CLEARING.z, r: CLEARING.r - 1 }];
      const inZone = (x, z, r) => zones.find((q) => x + r > q.x0 && x - r < q.x1 && z + r > q.z0 && z - r < q.z1) || circles.find((c) => Math.hypot(x - c.x, z - c.z) < c.r + r);
      const ramp = (x, z) => RAMPS.find((rp) => { const dx = x - rp.x, dz = z - rp.z, a = dx * Math.sin(rp.yaw) + dz * Math.cos(rp.yaw), b = dx * Math.cos(rp.yaw) - dz * Math.sin(rp.yaw); return Math.abs(b) < 2.2 && a > -16 && a < 18; });
      const test = (what, x, z, r) => { const q = inZone(x, z, r); if (q) bad.push({ what, x: +x.toFixed(1), z: +z.toFixed(1), zone: q.what }); else if (ramp(x, z)) bad.push({ what, x: +x.toFixed(1), z: +z.toFixed(1), zone: 'ramp run-up' }); };
      for (const sp of api.species || []) for (let i = 0; i < sp.n; i++) test(sp.id, sp.mats[i * 16 + 12], sp.mats[i * 16 + 14], 0.3);
      for (const s of bankStakes) test('bank stake', s.x, s.z, 0.12);
      for (const t of [...TREES.cypress, ...TREES.mangroves]) test('tree', t.x, t.z, 1.0);
      for (const p of palms) test('palm', p.x, p.z, 0.5);
      for (const o of P.cols) { const x = o.c ? o.x : (o.x0 + o.x1) / 2, z = o.c ? o.z : (o.z0 + o.z1) / 2; if (!inPark(x, z, 10) || o.y0 !== undefined || o.tag === 'lot-island' || (o.c ? o.r : 0) > 3) continue; if ((o.c && o.r < 1) || (!o.c && o.x1 - o.x0 < 3 && o.z1 - o.z0 < 3)) { const q = circles.find((c) => Math.hypot(x - c.x, z - c.z) < c.r) || zones.find((zz) => zz.what !== 'boardwalk' && x > zz.x0 && x < zz.x1 && z > zz.z0 && z < zz.z1); if (q) bad.push({ what: 'prop', x: +x.toFixed(1), z: +z.toFixed(1), zone: q.what }); } }
      return bad;
    },
  };
  partDone('treesSigns');

  // ---------------------------------------------------------------- the ground and the water's tint
  const gtex = new THREE.CanvasTexture(gc); gtex.colorSpace = THREE.SRGBColorSpace; gtex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const lampTex = lampMap(G, poolLamps);
  // the same pools for people, cars and the park's own structures (the trestle deck, the porch): one more map for
  // world/lamplight.js, covering the trestle from Solano Key's shore too
  { const LG = { x0: G.x0, z0: BRIDGE.z0 - 14, w: G.w, h: G.z0 + G.h - (BRIDGE.z0 - 14) };
    const t = lampMap(LG, [...poolLamps, ...TRESTLE_POOLS]); setLampMap('park', t, LG.x0, LG.z0, LG.w, LG.h); }
  const terrain = groundGeometry(G), groundGeo = terrain.next().value;
  const ground = new THREE.Mesh(groundGeo, groundMaterial(gtex, lampTex, G.x0, G.z0, G.w, G.h, false));
  Object.assign(ground.material, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  ground.frustumCulled = false; group.add(ground);
  // ---------------------------------------------------------------- the meshes
  const bodyMat = shadowTag(new THREE.MeshLambertMaterial({ vertexColors: true }), true, true);
  bodyMat.customProgramCacheKey = () => 'lamp-lambert';
  bodyMat.onBeforeCompile = (sh) => lampPatch(sh);          // the lamp pools at night (world/lamplight.js: the park's map)
  const body = shadowStatic(new THREE.Mesh(batch(S, true), bodyMat));   // casts through tiles (world/shadows.js)
  body.name = 'park-structures'; body.frustumCulled = false; group.add(body);
  const neonMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const neon = new THREE.Mesh(batch(N, true), neonMat); neon.name = 'park-emissive'; neon.frustumCulled = false; group.add(neon);
  // Register the lagoon layouts so their shaders can compile with the title.
  const lagoon = detailPlan();
  const glow = createGlow(group, glows.length + 6);
  for (const gw of glows) glow.add(gw[0], gw[1], gw[2], gw[3], gw[4], gw[5]);
  const campEmbers = new THREE.Mesh(batch([campEmberPart]),
    new THREE.MeshBasicMaterial({ vertexColors: true, color: '#a86d4e' }));
  campEmbers.visible = false;
  group.add(campEmbers);
  const campFire = createBeachFx(group, { fire: CAMPFIRE });
  campFire.mesh.position.y = 0.08;
  const campFg = glow.add(CAMPFIRE.x, 0.72, CAMPFIRE.z, '#ff9438', 0.01, 0);
  const campState = { fire: campFire, embers: campEmbers, fg: campFg, lit: -1, pos: CAMPFIRE };
  glow.commit();

  partDone('materials');
  // ================================================================ phase 2: the mangrove tunnels, Crystal Springs, Pelican Sandbar
  // Three groups of their own, each drawn only within reach of the camera (the park's own view never pays for them
  // from the outpost or the trestle); the spring's water is a clear disc of its own (the ocean leaves a hole for it).
  const P2 = { tunnels: null, spring: null, sandbar: null };
  const rockMat = shadowTag(new THREE.MeshLambertMaterial({ vertexColors: true }), true, true);
  rockMat.customProgramCacheKey = () => 'lamp-lambert';
  rockMat.onBeforeCompile = (sh) => lampPatch(sh);          // tunnel arches catch the warm channel-lantern pools at night
  // ---- the mangrove tunnels: mangroveArch tiles every 6 m, and a dappled shade on the water under them
  {
    const g = new THREE.Group(); g.name = 'park-tunnels'; group.add(g);
    const T = [], strips = [];
    for (const tn of TUNNELS) {
      for (let t = tn.t0; t <= tn.t1 + 0.01; t += 6) {
        const a = alongChannel(tn.ch, t), yaw = Math.atan2(a.ux, a.uz);
        T.push(place(model('march', SM2.mangroveArch), a.x, WL + 0.05, a.z, yaw, [tn.sx, 1, 1]));
      }
      const w = CHANNELS.find((c) => c.id === tn.ch).w + 3;
      for (let t = tn.t0 - 4; t < tn.t1 + 4; t += 2) {
        const a = alongChannel(tn.ch, t), b = alongChannel(tn.ch, t + 2), nx = a.uz, nz = -a.ux, mx = b.uz, mz = -b.ux;
        strips.push(a.x + nx * w / 2, a.z + nz * w / 2, a.x - nx * w / 2, a.z - nz * w / 2, b.x + mx * w / 2, b.z + mz * w / 2, b.x - mx * w / 2, b.z - mz * w / 2);
      }
    }
    const arches = shadowStatic(new THREE.Mesh(lagoon.merge(T, 'tunnel'), rockMat)); arches.name = 'tunnel-arches'; g.add(arches);
    stats.tunnelTris = Math.round(arches.geometry.attributes.position.count / 3);
    // the dapples: a multiply-blended strip on the water, dark with drifting sun flecks by day, just shade by night
    const n = strips.length / 8, pos = new Float32Array(n * 6 * 3); let o = 0;
    for (let i = 0; i < n; i++) {
      const q = strips.slice(i * 8, i * 8 + 8), v = [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[2], q[3]], [q[6], q[7]], [q[4], q[5]]];
      for (const [x, z] of v) { pos[o++] = x; pos[o++] = WL + 0.03; pos[o++] = z; }
    }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); dg.computeBoundingSphere();
    const dU = { uT: timeU, uDay: { value: 1 } };
    const dapple = new THREE.Mesh(dg, new THREE.ShaderMaterial({
      uniforms: dU, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.MultiplyBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */`
        uniform float uT, uDay; varying vec2 vP;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        void main(){
          vec2 p = vP * 0.55 + vec2(sin(uT * 0.13), cos(uT * 0.11)) * 0.6;
          vec2 c = floor(p), f = fract(p) - 0.5;
          float r = 0.12 + 0.22 * h(c), d = length(f + (vec2(h(c + 1.7), h(c + 3.1)) - 0.5) * 0.4);
          float fleck = smoothstep(r, r * 0.4, d) * step(0.45, h(c + 9.0)) * (0.75 + 0.25 * sin(uT * 1.7 + h(c) * 6.0));
          vec3 k = vec3(0.5, 0.56, 0.5) + vec3(0.62, 0.58, 0.42) * fleck * uDay;
          gl_FragColor = vec4(mix(vec3(0.7), k, 0.35 + 0.65 * uDay), 1.0);
        }`,
    }));
    dapple.renderOrder = 2; g.add(dapple);
    // the run's banks get a few more mangrove clumps (seen from afar the tunnel reads as a green line)
    P2.tunnels = { g, dU, c: { x: -1020, z: 440 }, r: 75 };
  }
  // ---- Crystal Springs: the rocks, logs and the relic chest; the sandy limestone floor with caustics; the clear water
  {
    const g = new THREE.Group(); g.name = 'park-spring'; group.add(g);
    const R = [];
    for (const pc of SPRING_ROCKS.pieces) R.push(place(model('sr-' + pc.id, SM2.springRocks[pc.id]), pc.x, pc.y, pc.z, pc.yaw, pc.s));
    for (const [x, z, yaw] of SPRING_LOGS) R.push(place(model('slog', SM2.sunkenLog), x, parkBed(x, z) - 0.05, z, yaw, 1, 0.05));
    R.push(place(model('schest', SM2.springRelicChest), RELIC.x, parkBed(RELIC.x, RELIC.z) - 0.04, RELIC.z, RELIC.yaw));
    const rocks = new THREE.Mesh(lagoon.merge(R, 'spring'), rockMat); rocks.name = 'spring-rocks'; g.add(rocks);
    stats.springTris = Math.round(rocks.geometry.attributes.position.count / 3);
    // the floor: a radial grid on the bowl, pale limestone sand lit by moving caustics (by day)
    const NR = 14, NA = 36, fp = [], fc = [], fi = [], col = new THREE.Color(), pale = new THREE.Color('#e6eedf'), deep = new THREE.Color('#2f9aa6');
    for (let i = 0; i <= NR; i++) for (let j = 0; j < NA; j++) {
      const rr = (SPRING.r + 0.6) * (i / NR), an = j / NA * PI * 2, x = SPRING.x + Math.sin(an) * rr, z = SPRING.z + Math.cos(an) * rr, y = parkBed(x, z) + 0.05;
      fp.push(x, y, z); col.copy(pale).lerp(deep, clamp((-y - 0.9) / 4.5, 0, 1)).multiplyScalar(0.92 + 0.08 * fbm(x * 0.7, z * 0.7)); fc.push(col.r, col.g, col.b);
    }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * NA + j, b = i * NA + (j + 1) % NA, c = a + NA, d = b + NA; fi.push(a, c, b, b, c, d); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); fg.setIndex(fi); fg.computeVertexNormals(); fg.computeBoundingSphere();
    const cU = { uT: timeU, uCaus: { value: 1 } };
    const floorMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    floorMat.customProgramCacheKey = () => 'park-springfloor';
    floorMat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, cU);
      sh.vertexShader = 'varying vec3 vSW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vSW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform float uT, uCaus; varying vec3 vSW;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          vec2 a = vSW.xz * 0.9 + vec2(uT * 0.21, uT * 0.14);
          float v = sin(a.x * 2.1 + sin(a.y * 1.7 + uT * 0.6)) * sin(a.y * 2.3 + sin(a.x * 1.3 - uT * 0.5));
          vec2 b = vSW.xz * 1.6 - vec2(uT * 0.16, -uT * 0.19);
          float w = sin(b.x * 1.9 + sin(b.y * 2.1 - uT * 0.7)) * sin(b.y * 1.6 + sin(b.x * 1.4 + uT * 0.4));
          float c = pow(1.0 - abs(v + w) * 0.5, 6.0);
          totalEmissiveRadiance += vec3(0.55, 0.85, 0.8) * c * uCaus * exp(${(WL).toFixed(2)} * 0.0 + (vSW.y - ${WL.toFixed(2)}) * 0.07);
        }`);
    };
    const floor = new THREE.Mesh(fg, floorMat); floor.name = 'spring-floor'; floor.receiveShadow = false; g.add(floor);
    // the water: a clear turquoise disc where the ocean leaves a hole (world/sky.js uSpr): fresnel, a glint, ripples
    const wU = { uT: timeU, uSky: { value: new THREE.Color('#9fd6ff') }, uSun: { value: new THREE.Vector3(0.3, 0.8, 0.2) }, uLit: { value: 1 }, ...fogU };
    const water = new THREE.Mesh(new THREE.CircleGeometry(SPRING.r + 1.2, 40).rotateX(-PI / 2).translate(SPRING.x, WL, SPRING.z), new THREE.ShaderMaterial({
      uniforms: wU, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */`
        uniform float uT, uLit; uniform vec3 uSky, uSun, uFogColor; uniform float uFogNear, uFogFar; varying vec3 vW;
        void main(){
          vec2 p = vW.xz;
          vec3 N = normalize(vec3(sin(p.x * 1.3 + uT * 1.1) * 0.05 + sin(p.y * 2.1 - uT * 1.4) * 0.03, 1.0, cos(p.y * 1.2 + uT * 0.9) * 0.05 + sin(p.x * 1.9 + uT) * 0.03));
          vec3 V = normalize(cameraPosition - vW);
          if (cameraPosition.y < vW.y) { gl_FragColor = vec4(vec3(0.55, 0.9, 0.95) * uLit, 0.35); return; }
          float fres = pow(1.0 - max(dot(V, N), 0.0), 3.0);
          float spec = pow(max(dot(reflect(-V, N), normalize(uSun)), 0.0), 80.0);
          vec3 c = mix(vec3(0.12, 0.62, 0.66) * uLit, uSky, fres * 0.8) + vec3(1.0, 0.95, 0.8) * spec * 1.2 * uLit;
          float a = clamp(0.28 + fres * 0.6 + spec, 0.0, 0.96);
          float fg = smoothstep(uFogNear, uFogFar, length(cameraPosition - vW));
          gl_FragColor = vec4(mix(c, uFogColor, fg), mix(a, 1.0, fg));
          #include <colorspace_fragment>
        }`,
    }));
    water.renderOrder = 1; water.name = 'spring-water'; g.add(water);
    P2.spring = { g, cU, wU, c: { x: SPRING.x, z: SPRING.z }, r: 30 };
  }
  // ---- Pelican Sandbar: tidal pools, crab holes, driftwood, a bonfire ring (lit from sunset)
  {
    const g = new THREE.Group(); g.name = 'park-sandbar'; group.add(g);
    const Sb = [];
    for (const [x, z] of TIDEPOOLS) { const y = parkBed(x, z) - 0.02; Sb.push(place(model('tpr', SM2.tidePool.rocks), x, y, z, (x * 7) % 6.28), place(model('tpw', SM2.tidePool.water), x, y - 0.02, z, 0)); }
    for (const [x, z] of CRAB_HOLES) Sb.push(cy(0.075, 0.09, 0.03, 6, x, parkBed(x, z) + 0.005, z, '#5a4a36'));
    for (const [x, z, yaw, len] of DRIFTWOOD) { const y = parkBed(x, z); Sb.push(place(cy(0.17, 0.22, len, 6, 0, 0, 0, '#b8a68e', PI / 2), x, y + 0.14, z, yaw), place(cy(0.06, 0.08, 0.9, 5, 0, 0, 0, '#a8967e', 0.4, 1.1), x + Math.sin(yaw) * len * 0.3, y + 0.3, z + Math.cos(yaw) * len * 0.3, yaw)); }
    { const { x, z } = BONFIRE, y = parkBed(x, z);
      for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; Sb.push(box(0.34, 0.24, 0.28, x + Math.cos(a) * 0.75, y + 0.12, z + Math.sin(a) * 0.75, i % 2 ? '#8a8478' : '#a8a092', 0, -a)); }
      Sb.push(cy(0.62, 0.62, 0.04, 12, x, y + 0.02, z, '#3a3034'));
      for (const a of [0.3, 1.9, 3.4]) Sb.push(box(0.12, 0.12, 0.9, x, y + 0.12, z, '#5a3a24', 0.25, a)); }
    const sand = new THREE.Mesh(lagoon.merge(Sb, 'sand'), rockMat); sand.name = 'sandbar-props'; g.add(sand);
    stats.sandbarTris = Math.round(sand.geometry.attributes.position.count / 3);
    const fire = createBeachFx(g, { fire: { x: BONFIRE.x, z: BONFIRE.z } });
    fire.mesh.position.y = parkBed(BONFIRE.x, BONFIRE.z) + 0.08;
    const fg = glow.add(BONFIRE.x, parkBed(BONFIRE.x, BONFIRE.z) + 0.7, BONFIRE.z, '#ff9a3a', 0.01, 0); glow.commit();
    P2.sandbar = { g, fire, fg, lit: -1, c: { x: SANDBAR.x, z: SANDBAR.z }, r: 40 };
  }
  // what is near enough to draw (High reaches further); called from update()
  function phase2(cam, env) {
    const cx = cam.position.x, cz = cam.position.z, far = (quality.high ? 1 : 0.8) * Math.min(VIEW.far, 1.6);
    const reach = (o, d) => { const on = Math.hypot(cx - o.c.x, cz - o.c.z) - o.r < d * far; o.g.visible = on; return on; };
    const h = env ? env.tod : 12, day = clamp(Math.min((h - 6) / 1.5, (19.2 - h) / 1.5), 0, 1) * (1 - (env && env.w ? env.w.cloud * 0.6 : 0));
    if (reach(P2.tunnels, 100)) P2.tunnels.dU.uDay.value = day;
    const sp = reach(P2.spring, 110);
    P2.spring.cU.uCaus.value = day * 0.9;
    if (sp && env && env.cur) { const w = P2.spring.wU; if (env.cur.sky) w.uSky.value.copy(env.cur.sky); w.uLit.value = 0.25 + 0.75 * clamp(Math.min((h - 5.5) / 2, (20 - h) / 2), 0, 1); }
    if (ocean && ocean.uniforms.uSpr) { ocean.uniforms.uSpr.value.set(SPRING.x, SPRING.z, SPRING.r + 0.8, sp ? 1 : 0); if (ocean.hole) ocean.hole(sp); }
    if (reach(P2.sandbar, 110)) {
      // the bonfire: lit from sunset to dawn, out in the rain
      const rain = env && env.w ? env.w.rain || 0 : 0, k = (h > 18.1 || h < 5.6 ? 1 : 0) * (1 - Math.min(1, rain * 1.5));
      P2.sandbar.fire.mesh.material.uniforms.uK.value = k; P2.sandbar.fire.mesh.visible = k > 0.02;
      if (Math.abs(k - P2.sandbar.lit) > 0.01) { P2.sandbar.lit = k; glow.set(P2.sandbar.fg, BONFIRE.x, parkBed(BONFIRE.x, BONFIRE.z) + 0.7, BONFIRE.z, '#ff9a3a', k * 3.2, k * 0.8); glow.commit(); }
    } else P2.sandbar.fire.mesh.visible = false;
  }

  partDone('lagoon');
  // ---------------------------------------------------------------- the marsh plants
  const goldU = { value: 0 };
  const pmat = plantMaterial(goldU);
  const CHUNK = 32, CNX = Math.ceil(G.w / CHUNK), CNZ = Math.ceil(G.h / CHUNK);
  const species = [
    { id: 'sawA', make: SM.sawgrassClump, n: 0, max: 4200 },
    { id: 'sawB', make: SM.sawgrassClumpB, n: 0, max: 4200 },
    { id: 'cattail', make: SM.cattails, n: 0, max: 1300 },
    { id: 'lily', make: SM.lilyPads, n: 0, max: 700 },
  ];
  for (const sp of species) {
    // Compile the instanced variant with the other park materials. The
    // placement pass below sizes the instance buffer to the actual population.
    sp.geo = sp.make();
    sp.mesh = new THREE.InstancedMesh(sp.geo, pmat, 0);
    sp.mesh.frustumCulled = false;
    group.add(sp.mesh);
  }

  // ---------------------------------------------------------------- dawn mist over the flats
  const MIST_N = quality.high ? 26 : 12;
  const mistU = { uMist: { value: 0 }, uMistC: { value: new THREE.Color('#e8eef2') }, uTime: timeU };
  const mistMat = new THREE.ShaderMaterial({
    uniforms: mistU, transparent: true, depthWrite: false, fog: false,
    vertexShader: /* glsl */`
      uniform float uTime; varying vec2 vUv; varying float vA;
      void main(){
        vUv = uv;
        vec3 c = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float sz = length(instanceMatrix[0].xyz);
        c.x += sin(uTime * 0.05 + c.z * 0.1) * 6.0; c.z += cos(uTime * 0.04 + c.x * 0.1) * 4.0;
        vec4 mv = viewMatrix * vec4(c, 1.0);
        mv.xy += position.xy * vec2(sz, sz * 0.32);
        vA = smoothstep(4.0, 30.0, -mv.z) * (1.0 - smoothstep(260.0, 420.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uMist; uniform vec3 uMistC; varying vec2 vUv; varying float vA;
      void main(){
        vec2 p = vUv - 0.5; float a = max(0.0, 1.0 - length(p * vec2(1.0, 1.6)) * 2.0);
        gl_FragColor = vec4(uMistC, a * a * uMist * vA * 0.3);
      }`,
  });
  const mist = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mistMat, MIST_N);
  {
    const m4 = new THREE.Matrix4(), mr = rng(4404);
    for (let i = 0; i < MIST_N; i++) {
      let x, z;
      for (let t = 0; t < 20; t++) { x = PARK.x0 + 20 + mr() * (PARK.x1 - PARK.x0 - 40); z = PARK.z0 + 90 + mr() * (PARK.z1 - PARK.z0 - 100); if (parkKind(x, z) !== K.FIRM && parkKind(x, z) !== K.SEA) break; }
      const sz = 26 + mr() * 30; m4.makeScale(sz, sz, sz); m4.setPosition(x, WL + 0.9 + mr() * 0.9, z); mist.setMatrixAt(i, m4);
    }
  }
  mist.frustumCulled = false; mist.visible = false; mist.renderOrder = 3; group.add(mist);

  yield api;
  yield 'body';
  yield* mergeSteps(S, body.geometry);
  yield 'neon';
  yield* mergeSteps(N, neon.geometry);
  stats.tris = Math.round((body.geometry.attributes.position.count + neon.geometry.attributes.position.count) / 3);
  yield 'terrain';
  yield* terrain;
  stats.groundTris = groundGeo.index.count / 3;
  // the ocean's marsh tint (world/sky.js reads it inside the park's rectangle)
  yield 'mask';
  if (ocean && ocean.uniforms.uPMask) { ocean.uniforms.uPMask.value = yield* waterMask(G); ocean.uniforms.uPMaskR.value.set(G.x0, G.z0, G.w, G.h); }
  yield* lagoon.build();
  for (const sp of species) {
    yield 'plants';
    sp.mats = new Float64Array(sp.max * 16); sp.chunks = Array.from({ length: CNX * CNZ }, () => []);
  }
  {
    const pr = rng(8080), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    // Reuse fixed exclusion zones for all candidate cells. Keep the seeded
    // placement order and the same strict edge tests across yields.
    const circles = [
      ...SLALOM.pts.map(([x, z]) => ({ x, z, r2: 49 })),
      { ...PARK_DOCK.ring, r2: 81 },
      ...PARK_DOCK.slots.map(({ x, z }) => ({ x, z, r2: 25 })),
      ...MUDBANKS.map(([x, z, r]) => ({ x, z, r2: (r * 0.9) ** 2 })),
    ];
    const ramps = RAMPS.map(r => ({ x: r.x, z: r.z, sin: Math.sin(r.yaw), cos: Math.cos(r.yaw) }));
    const keepClear = (x, z) => {
      for (const c of circles) {
        const dx = x - c.x, dz = z - c.z;
        if (dx * dx + dz * dz < c.r2) return true;
      }
      for (const rp of ramps) {
        const dx = x - rp.x, dz = z - rp.z, a = dx * rp.sin + dz * rp.cos;
        if (a > -22 && a < 30 && Math.abs(dx * rp.cos - dz * rp.sin) < 4) return true;
      }
      if (x > BW.xW - 2.5 && x < BW.xE + 2.5 && z > BW.zN - 2.5 && z < BW.zS + 2.5 && !(x > BW.xW + 2.5 && x < BW.xE - 2.5 && z > BW.zN + 2.5 && z < BW.zS - 2.5)) return true;
      for (const sp of BW.spurs) if (Math.abs(z - sp.z) < 2.5 && (x - sp.x0) * sp.dir > -2 && (x - sp.x0) * sp.dir < 11) return true;
      if (linkHit(LANTERN, x, z, 1.5)) return true;                         // nothing grows through the causeway's deck
      return false;
    };
    const add = (sp, x, y, z, s, yaw) => {
      if (sp.n >= sp.max) return;
      const c = Math.floor((x - G.x0) / CHUNK) + Math.floor((z - G.z0) / CHUNK) * CNX;
      sp.chunks[c].push(sp.n);
      m4.compose(v.set(x, y, z), q.setFromAxisAngle(UP, yaw), s3.set(s, s * (0.85 + pr() * 0.4), s));
      for (let k = 0; k < 16; k++) sp.mats[sp.n * 16 + k] = m4.elements[k];
      sp.n++;
    };
    let cell = 0;
    for (let z = PARK.z0; z < PARK.z1; z += 1.45) for (let x = PARK.x0; x < PARK.x1; x += 1.45) {
      if (!(cell++ % 24)) yield 'scatter';
      const jx = x + (pr() - 0.5) * 1.3, jz = z + (pr() - 0.5) * 1.3, k = parkKind(jx, jz), b = parkBed(jx, jz);
      if (k === K.SEA || k === K.FIRM) {
        // cattails along the firm banks
        if (k === K.FIRM && parkFirmD(jx, jz) > -1.5 && b < -0.05 && pr() < 0.1 && !keepClear(jx, jz)) add(species[2], jx, b, jz, 0.9 + pr() * 0.4, pr() * 6.28);
        continue;
      }
      if (keepClear(jx, jz)) continue;
      const patch = fbm(jx * 0.07 + 17, jz * 0.07 - 5), dep = WL - b;
      if ((k === K.MARSH || k === K.HUMMOCK) && dep < 0.42) {
        const p = 0.12 + clamp((patch - 0.38) * 1.6, 0, 0.55);
        if (pr() < p) add(pr() < 0.5 ? species[0] : species[1], jx, b, jz, 0.85 + pr() * 0.5, pr() * 6.28);
        else if (pr() < 0.025) add(species[2], jx, b, jz, 0.9 + pr() * 0.4, pr() * 6.28);
      } else if (k === K.MUD) {
        if (pr() < 0.18) add(species[2], jx, b, jz, 0.85 + pr() * 0.4, pr() * 6.28);
        else if (pr() < 0.12) add(species[0], jx, b, jz, 0.8 + pr() * 0.4, pr() * 6.28);
      } else if (k === K.SWAMP) {
        if (pr() < 0.06) add(species[3], jx, WL + 0.005, jz, 0.9 + pr() * 0.6, pr() * 6.28);
        else if (pr() < 0.035) add(species[2], jx, b, jz, 0.9 + pr() * 0.3, pr() * 6.28);
      } else if (k === K.CHANNEL) {
        // lily pads in the quiet water near the banks (not in the slalom's way)
        let dc = 1e9; for (const c of CHANNELS) if (c.id !== 'main' && c.id !== 'loop') dc = Math.min(dc, polyD(jx, jz, c.pts) - c.w / 2);
        if (dc > -2.6 && pr() < 0.16) add(species[3], jx, WL + 0.005, jz, 0.8 + pr() * 0.5, pr() * 6.28);
      }
      if (Math.hypot(jx - LAGOON.x, jz - LAGOON.z) > LAGOON.r - 4 && Math.hypot(jx - LAGOON.x, jz - LAGOON.z) < LAGOON.r && pr() < 0.1) add(species[3], jx, WL + 0.005, jz, 0.9 + pr() * 0.4, pr() * 6.28);
    }
  }
  for (const sp of species) {
    yield 'instances';
    sp.mats = sp.mats.subarray(0, sp.n * 16);
    stats.plants[sp.id] = sp.n;
    const matrices = new Float32Array(Math.max(1, sp.n) * 16);
    sp.mesh.instanceMatrix = new THREE.InstancedBufferAttribute(matrices, 16).setUsage(THREE.DynamicDrawUsage);
  }
  let lodT = 0, lodX = 1e9, lodZ = 1e9, lodYaw = 0;
  const _fd = new THREE.Vector3();
  function plantLod(cam, force) {
    const cx = cam.position.x, cz = cam.position.z;
    // which way the camera looks (flat): chunks well behind it are left out, refreshed when it turns
    let fx = 0, fz = 0, cosH = -2;
    if (cam.getWorldDirection) {
      cam.getWorldDirection(_fd); const l = Math.hypot(_fd.x, _fd.z);
      if (l > 0.2) { fx = _fd.x / l; fz = _fd.z / l; const hf = Math.atan(Math.tan((cam.fov || 60) * Math.PI / 360) * (cam.aspect || 1.8)); cosH = Math.cos(Math.min(Math.PI, hf + 0.55)); }
    }
    const yaw = Math.atan2(fx, fz), turned = Math.abs(Math.atan2(Math.sin(yaw - lodYaw), Math.cos(yaw - lodYaw))) > 0.3;
    if (!force && (lodT -= 1) > 0 && Math.hypot(cx - lodX, cz - lodZ) < 6 && !turned) return;
    lodT = 18; lodX = cx; lodZ = cz; lodYaw = yaw;
    const R = (quality.high ? 104 : 62) * Math.min(VIEW.far, 1.6), R2 = R * R, thin = quality.high ? 1 : 2;
    const ci0 = Math.max(0, Math.floor((cx - R - G.x0) / CHUNK)), ci1 = Math.min(CNX - 1, Math.floor((cx + R - G.x0) / CHUNK));
    const cj0 = Math.max(0, Math.floor((cz - R - G.z0) / CHUNK)), cj1 = Math.min(CNZ - 1, Math.floor((cz + R - G.z0) / CHUNK));
    for (const sp of species) {
      const dst = sp.mesh.instanceMatrix.array, src = sp.mats;
      let n = 0;
      if (group.visible) for (let cj = cj0; cj <= cj1; cj++) for (let ci = ci0; ci <= ci1; ci++) {
        // off to the side or behind the view (with a chunk's worth of margin): skip the whole chunk
        if (cosH > -1.5) {
          const kx = G.x0 + (ci + 0.5) * CHUNK - cx, kz = G.z0 + (cj + 0.5) * CHUNK - cz, kd = Math.hypot(kx, kz);
          if (kd > CHUNK * 1.2 && (kx * fx + kz * fz) / kd < cosH) continue;
        }
        for (const id of sp.chunks[cj * CNX + ci]) {
          if (thin > 1 && id % thin && sp.id !== 'lily') continue;
          const o = id * 16, dx = src[o + 12] - cx, dz = src[o + 14] - cz;
          if (dx * dx + dz * dz > R2) continue;
          for (let k = 0; k < 16; k++) dst[n * 16 + k] = src[o + k];
          n++;
        }
      }
      sp.mesh.count = n; sp.mesh.visible = n > 0; sp.mesh.instanceMatrix.needsUpdate = true;
      stats.drawn[sp.id] = n;
    }
  }
  quality.on(() => { lodT = 0; plantLod({ position: { x: lodX, z: lodZ } }, true); });

  partDone('plantsMist');

  // ---------------------------------------------------------------- per frame
  let lastGold = -1;
  function update(cam, dt) {
    updateLagoonGlow(api, cam, dt);
    if (!group.visible) { if (species[0].mesh.count) plantLod(cam, true); if (ocean && ocean.uniforms.uSpr) { ocean.uniforms.uSpr.value.w = 0; if (ocean.hole) ocean.hole(false); } return; }
    const env = api.env; if (!env) return;
    plantLod(cam, false);
    phase2(cam, env);
    const h = env.tod;
    const campNearAtNight = (h > 18.1 || h < 5.6)
      && Math.hypot(cam.position.x - CAMPFIRE.x, cam.position.z - CAMPFIRE.z) < (quality.high ? 145 : 110);
    const cRain = env.w ? env.w.rain || 0 : 0;
    const ck = campNearAtNight ? 1 - clamp(cRain / 0.6, 0, 1) : 0;
    campState.fire.mesh.material.uniforms.uK.value = ck;
    campState.fire.mesh.visible = ck > 0.02;
    // Ordinary rain leaves low embers in the ring. Heavy rain douses those too.
    campEmbers.visible = campNearAtNight && !campState.fire.mesh.visible && cRain <= 0.65;
    if (Math.abs(ck - campState.lit) > 0.01) {
      campState.lit = ck;
      glow.set(campState.fg, CAMPFIRE.x, 0.72, CAMPFIRE.z, '#ff8e30', ck * 3.4, ck * 0.4);
      glow.commit();
    }
    // golden hour on the grass (evening and morning), the dawn mist (05:00 to 08:30, thinner with wind and rain)
    const gold = Math.max(clamp(1 - Math.abs(h - 18.6) / 1.3, 0, 1), clamp(1 - Math.abs(h - 6.6) / 0.9, 0, 1) * 0.7) * (1 - (env.w ? env.w.rain || 0 : 0));
    if (Math.abs(gold - lastGold) > 0.01) { goldU.value = gold; lastGold = gold; }
    const m = clamp(1 - Math.abs(h - 6.4) / 2.0, 0, 1) * (1 - (env.w ? (env.w.rain || 0) * 0.8 : 0)) + (env.weather === 'fog' ? 0.6 : 0);
    mistU.uMist.value = clamp(m, 0, 1); mist.visible = mistU.uMist.value > 0.02;
    if (mist.visible && env.cur && env.cur.fog) mistU.uMistC.value.copy(env.cur.fog).lerp(new THREE.Color('#ffffff'), 0.55);
    void dt;
  }
  yield 'lod';
  plantLod({ position: { x: OUTPOST.x, z: OUTPOST.z } }, true);


  stats.lamps = Object.fromEntries(Object.entries(nightLamps).map(([k, v]) => [k, v.length]));
  yield;
  Object.assign(api, {
    glow, species, P2, campState, lampTex, update, lod: plantLod,
    setLights(neonK) { neonMat.color.setScalar((0.45 + neonK * 0.95) * (1 + hdr.neon * neonK * 0.6)); },
  });
  return api;
}

// wrap text into lines that fit `w` on a board, centred on (x, y)
function wrap(c, s, x, y, w, size, col) {
  c.font = `700 ${size}px Trebuchet MS, Verdana, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col;
  const words = String(s).split(/\s+/), lines = [];
  let cur = '';
  for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (c.measureText(t).width > w && cur) { lines.push(cur); cur = wd; } else cur = t; }
  if (cur) lines.push(cur);
  const lh = size * 1.15, y0 = y - (lines.length - 1) * lh / 2;
  lines.slice(0, 5).forEach((l, i) => c.fillText(l, x, y0 + i * lh, w));
}
