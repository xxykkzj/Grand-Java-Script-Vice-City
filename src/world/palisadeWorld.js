// Builds Palisade Heights (world/palisade.js has the pure terrain and road data):
//   - the painted three-tier limestone headland mesh (1 draw call, groundMaterial with night lamp map)
//   - the Lumina East Viaduct with its 6.5 m clearance boat arch, switchback retaining walls & hairpin barriers,
//     Starlite Drive-In, Wave 86 FM Observatory & 26 m radio mast, three Cascada Cliffside Villas, Grand Stair,
//     Overlook Decks, Cliff Faces, Summit Helipad and South Cove Jetty (merged into 1 solid + 1 neon draw call)
//   - night glow sprites (1 draw call), swaying terrace palms (1 draw call), signboards (1 draw call)
//   - a 1-draw-call horizon silhouette that world/districts.js dissolves in when far away (lod, 290..350 m).
//
// Uses P1's procedural models from src/world/palisadeModels.js ({ solid, neon, colliders, glows, anchors }).
import { batch, mergeSteps, placeParts } from './detail.js';
import { phases } from '../app/boot.js';
import * as THREE from 'three';
import { LANTERN_LANDFALLS, lanternAbutmentBed } from './links.js';
import { box, cyl, merge, rng, PI, clamp } from '../core/util.js';
import { quality, texScale, hdr } from '../core/quality.js';
import { shaped } from '../vehicles/models.js';
import { groundMaterial, palmMesh } from './city.js';
import { shadowTag, shadowStatic } from './shadows.js';
import { createGlow } from './glow.js';
import { onRoad, footprint } from './layout.js';
import { boards, P as PAINT } from '../game/dress.js';
import { lampPatch } from './lamplight.js';
import * as PM from './palisadeModels.js';
import * as PD from './palisadeModelsDressing.js';
import {
  PALISADE, PALISADE_GRID, VIADUCT, JETTY, JETTY_LADDERS, HELIPAD, LANDMARKS,
  PALISADE_ROAD_RECTS, PALISADE_LAMPS, PALISADE_RAMPS, viaductY, headlandSD, headlandSDWithNoise, palisadeTierY, palisadeY, palisadeBed, createPalisadeFbmGrid,
} from './palisade.js';

// ============================================================================
// Painted terrain texture & lamp light map
// ============================================================================
function paintGround(G) {
  const PXM = 2.0, tk = texScale();
  const CW = Math.round(G.w * PXM * tk), CH = Math.round(G.h * PXM * tk);
  const cv = document.createElement('canvas');
  cv.width = CW; cv.height = CH;
  const g = cv.getContext('2d', { willReadFrequently: true });
  const s = CW / G.w, invS = 1 / s;
  const rows = Math.min(32, CH);
  const img = g.createImageData(CW, rows), d = img.data;

  const fSd1 = createPalisadeFbmGrid(CW, G.x0, invS, G.z0, invS, 0.022, 0, 0);
  const fSd2 = createPalisadeFbmGrid(CW, G.x0, invS, G.z0, invS, 0.065, 4, -3);
  const fN = createPalisadeFbmGrid(CW, G.x0, invS, G.z0, invS, 0.12, 0, 0);
  const fN2 = createPalisadeFbmGrid(CW, G.x0, invS, G.z0, invS, 0.55, 3, -2);

  // High's 1.5 m slope offsets land on pixel centres. Reuse just the padded
  // rows within that stencil, rounding each sample to Float32 as before.
  const step = Math.round(1.5 * s);
  const useTierGrid = Math.abs(1.5 * s - step) < 1e-4 && step >= 1;
  const tierStride = CW + step * 2, tierRows = step * 2 + 1;
  const tierY = useTierGrid ? new Float32Array(tierStride * tierRows) : null;
  function fillTierRow(row) {
    const wz = G.z0 + (row - step) * invS, offset = row % tierRows * tierStride;
    for (let tx = 0; tx < tierStride; tx++) {
      tierY[offset + tx] = palisadeTierY(G.x0 + (tx - step) * invS, wz);
    }
  }
  if (useTierGrid) {
    for (let row = 0; row < tierRows; row++) fillTierRow(row);
  }

  for (let py = 0; py < CH; py++) {
    const wz = G.z0 + py * invS;
    const rSd1 = fSd1.row(py), rSd2 = fSd2.row(py), rN = fN.row(py), rN2 = fN2.row(py);
    const tRow = (py + step) % tierRows * tierStride + step;
    const tPrev = py % tierRows * tierStride + step;
    const tNext = (py + step * 2) % tierRows * tierStride + step;
    const stripeRow = py % rows;
    let o = stripeRow * CW * 4;
    for (let px = 0; px < CW; px++) {
      const wx = G.x0 + px * invS;
      const sd = headlandSDWithNoise(wx, wz, (rSd1[px] - 0.5) * 14 + (rSd2[px] - 0.5) * 4);
      const n = rN[px];
      let r, gg, bb;
      if (sd > 1.2) {
        // Seafloor / bluff submerged limestone
        const t = clamp((sd - 1.2) / 14, 0, 1);
        r = 212 - t * 90 + (n - 0.5) * 18;
        gg = 198 - t * 65 + (n - 0.5) * 16;
        bb = 168 - t * 35 + (n - 0.5) * 12;
      } else {
        const n2 = rN2[px];
        let y, gx, gz;
        if (useTierGrid) {
          const ti = tRow + px;
          y = tierY[ti];
          gx = tierY[ti + step] - tierY[ti - step];
          gz = tierY[tNext + px] - tierY[tPrev + px];
        } else {
          y = palisadeTierY(wx, wz);
          gx = palisadeTierY(wx + 1.5, wz) - palisadeTierY(wx - 1.5, wz);
          gz = palisadeTierY(wx, wz + 1.5) - palisadeTierY(wx, wz - 1.5);
        }
        const slope = Math.sqrt(gx * gx + gz * gz) / 3;
        if (slope > 0.35 || sd > -3.2) {
          // Chalk-white & warm buff stratified limestone cliff
          const band = Math.sin(y * 1.45 + n * 2.5) * 14;
          r = 228 + band + (n2 - 0.5) * 16;
          gg = 216 + band * 0.9 + (n2 - 0.5) * 14;
          bb = 196 + band * 0.75 + (n2 - 0.5) * 12;
        } else {
          // Sun-warmed coastal turf & terraced hillside gardens
          const hi = clamp(y / 30, 0, 1);
          r = 122 + hi * 28 + (n - 0.5) * 34;
          gg = 166 + hi * 14 + (n - 0.5) * 28;
          bb = 104 + hi * 22 + (n2 - 0.5) * 18;
        }
      }
      d[o] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[o + 1] = gg < 0 ? 0 : gg > 255 ? 255 : gg;
      d[o + 2] = bb < 0 ? 0 : bb > 255 ? 255 : bb;
      d[o + 3] = 255;
      o += 4;
    }
    if (stripeRow === rows - 1 || py === CH - 1)
      g.putImageData(img, 0, py - stripeRow, 0, 0, CW, stripeRow + 1);
    if (useTierGrid && py + 1 < CH) fillTierRow(py + tierRows);
  }

  const X = (x) => (x - G.x0) * s, Z = (z) => (z - G.z0) * s;
  const rect = (x0, z0, x1, z1, col) => { g.fillStyle = col; g.fillRect(X(x0), Z(z0), (x1 - x0) * s, (z1 - z0) * s); };

  // Warm travertine plazas: Starlite Drive-In amphitheatre, Wave 86 Summit terrace, Villa gardens
  rect(552, 10, 628, 70, '#5a5268');                               // Drive-In lot
  rect(690, -68, 756, 12, '#e6dac8');                              // Observatory & Helipad summit plaza
  for (const v of LANDMARKS.villas) rect(v.x - 14, v.z - 11, v.x + 16, v.z + 12, '#e8dcc8');

  // Grand Stair limestone paths
  for (const st of LANDMARKS.stairs) rect(st.x0 - 2, st.z - 3.6, st.x1 + 2, st.z + 3.6, '#ece2d2');

  // A9 headland dressing paths & garden aprons (zero draw calls, painted into ground texture)
  // 1. Summit loop interior cross-walks & central terrace court
  rect(733.2, 30.2, 736.8, 69.8, '#e8decb');
  rect(712.2, 48.2, 757.8, 51.8, '#e8decb');
  rect(728, 43, 742, 57, '#ece2d2');
  // 2. West lawn coastal promenade & Belvedere Gazebo apron
  rect(477.7, -58, 480.3, 43.8, '#e8decb');
  rect(474.5, -17, 483.5, -7, '#ece2d2');
  // 4. Tier 2 north garden cross-paths & central square
  rect(548.2, -33.6, 634, -30.4, '#e8decb');
  rect(590.4, -78.8, 593.6, 9.5, '#e8decb');
  rect(584, -38, 600, -26, '#ece2d2');
  // 4b. Villas-to-Grand-Stair promenade (Tier 2 & Tier 3)
  rect(576.5, 122, 579.5, 138, '#e8decb');
  rect(576.5, 128.5, 656, 131.5, '#e8decb');
  rect(630.5, 122, 633.5, 131.5, '#e8decb');
  rect(688, 128.5, 736.5, 131.5, '#e8decb');
  rect(733.5, 120, 736.5, 131.5, '#e8decb');
  // 5. South apron rim promenade & viewing alcove terrace
  rect(481.0, 62.2, 483.6, 128, '#e8decb');
  rect(481.0, 94.7, 496.8, 97.3, '#e8decb');
  rect(474.8, 91.5, 483.6, 100.5, '#ece2d2');
  // 6. Drive-In bus-stop apron
  rect(568, 70, 595, 79.8, '#e8decb');

  // Switchback roads: kerbs, dark asphalt, double-yellow centrelines
  for (const rd of PALISADE_ROAD_RECTS) {
    if (rd.x1 <= 462) continue;                                    // viaduct is its own deck mesh
    rect(rd.x0 - 1.2, rd.z0 - 1.2, rd.x1 + 1.2, rd.z1 + 1.2, '#dfd4c4');
  }
  for (const rd of PALISADE_ROAD_RECTS) {
    if (rd.x1 <= 462) continue;
    rect(rd.x0, rd.z0, rd.x1, rd.z1, '#3b3548');
  }
  const { cove } = LANTERN_LANDFALLS;
  rect(496.8, 141, 513.2, cove.z, '#dfd4c4');
  rect(498, 141, 512, cove.z, '#3b3548');
  // Centre yellow markings
  g.fillStyle = '#ffd35c';
  for (const rd of PALISADE_ROAD_RECTS) {
    if (rd.x1 <= 462) continue;
    const w = rd.x1 - rd.x0, h = rd.z1 - rd.z0;
    if (w > h) {
      const cz = (rd.z0 + rd.z1) / 2;
      g.fillRect(X(rd.x0 + 2), Z(cz - 0.25), (w - 4) * s, 0.5 * s);
    } else {
      const cx = (rd.x0 + rd.x1) / 2;
      g.fillRect(X(cx - 0.25), Z(rd.z0 + 2), 0.5 * s, (h - 4) * s);
    }
  }
  // Drive-In parking bay lines
  g.fillStyle = '#f4eef7';
  for (const b of LANDMARKS.driveIn.bays) {
    g.fillRect(X(b.x - 2.6), Z(b.z - 3.2), 0.25 * s, 6.4 * s);
    g.fillRect(X(b.x + 2.4), Z(b.z - 3.2), 0.25 * s, 6.4 * s);
  }
  // Summit Helipad concrete pad + yellow circle + H
  const H = HELIPAD;
  rect(H.x - H.r, H.z - H.r, H.x + H.r, H.z + H.r, '#4b4658');
  g.strokeStyle = '#ffd447'; g.lineWidth = 0.7 * s;
  g.beginPath(); g.arc(X(H.x), Z(H.z), (H.r - 1.6) * s, 0, PI * 2); g.stroke();
  g.fillStyle = '#ffd447';
  g.fillRect(X(H.x - 2.8), Z(H.z - 3.6), 1.1 * s, 7.2 * s);
  g.fillRect(X(H.x + 1.7), Z(H.z - 3.6), 1.1 * s, 7.2 * s);
  g.fillRect(X(H.x - 2.2), Z(H.z - 0.55), 4.4 * s, 1.1 * s);

  return cv;
}

function lampMap(G, pools) {
  const c = document.createElement('canvas');
  c.width = G.w; c.height = G.h;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, G.w, G.h);
  g.globalCompositeOperation = 'lighter';
  for (const [x, z, rad, a, rgb = '255,198,130'] of pools) {
    const gr = g.createRadialGradient(x - G.x0, z - G.z0, 0, x - G.x0, z - G.z0, rad);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.45, `rgba(${rgb},${a * 0.42})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - G.x0 - rad, z - G.z0 - rad, rad * 2, rad * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.flipY = false; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  return tex;
}

// Three-tier heightfield mesh (3 m grid, skips deep outer sea quads)
function groundGeometry(G) {
  const ST = 3;
  const nx = Math.floor(G.w / ST) + 1, nz = Math.floor(G.h / ST) + 1;
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), idx = [];
  for (let j = 0; j < nz; j++) {
    const z = G.z0 + j * ST;
    for (let i = 0; i < nx; i++) {
      const x = G.x0 + i * ST, k = j * nx + i;
      pos[k * 3] = x;
      pos[k * 3 + 1] = Math.max(lanternAbutmentBed(LANTERN_LANDFALLS.cove, x, z, palisadeBed(x, z)), -5.0);
      pos[k * 3 + 2] = z;
      uv[k * 2] = (i * ST) / G.w;
      uv[k * 2 + 1] = 1 - (j * ST) / G.h;
    }
  }
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) < -3.4) continue;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(G.x0 + G.w / 2, 14, G.z0 + G.h / 2), Math.hypot(G.w, G.h) * 0.6);
  return geo;
}

// palisadeModels.js C.neonPool: the two underwater glows of each villa's infinity pool
const POOL_GLOW = '#3ef6ff';

// ============================================================================
// Main district builder
// ============================================================================
export function* buildPalisade(scene, L, renderer) {
  const partDone = phases('buildPalisade');
  const G = PALISADE_GRID, P = L.props;
  const group = new THREE.Group();
  group.name = 'palisade';
  scene.add(group);

  const S = [], N = [], glows = [], poolLamps = [], roadLamps = [], dressing = [];
  const anchors = {
    driveIn: { bays: [] },
    observatory: null,
    mast: null,
    villas: {},
    overlooks: {},
    helipad: { ...HELIPAD },
    jetty: { x: 540, y: 0, z: 170 },
    t025: LANDMARKS.t025,
  };
  const stats = { tris: 0, groundTris: 0, palms: 0, pieces: 0 };

  // Helper: place a P1-interface piece { solid, neon, colliders, glows, anchors } into world space
  function placePiece(piece, x, y, z, yaw = 0, opts = {}) {
    stats.pieces++;
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const toW = (lx, ly, lz) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];

    placeParts(S, piece.solid, x, y, z, yaw);
    placeParts(N, piece.neon, x, y, z, yaw);
    for (const gw of piece.glows || []) {
      const [wx, wy, wz] = toW(gw[0], gw[1], gw[2]);
      glows.push([wx, wy, wz, gw[3], gw[4], gw[5] || 0]);
    }
    if (!opts.noCollide) {
      for (const c of piece.colliders || []) {
        // Compute world AABB for the rotated local box
        const pts = [[c.x0, c.z0], [c.x1, c.z0], [c.x1, c.z1], [c.x0, c.z1]].map(([lx, lz]) => toW(lx, 0, lz));
        const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]));
        const z0 = Math.min(...pts.map((p) => p[2])), z1 = Math.max(...pts.map((p) => p[2]));
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
        if (opts.solid) {
          L.solids.push({ x0, x1, z0, z1, h: y + c.h, palisade: true });
        } else if (!onRoad(cx, cz, Math.min(w, d) * 0.5 - 0.05)) {
          P.box(cx, cz, w, d, y + c.h, 0, y - 0.2).tag = opts.tag || 'palisade';
        }
      }
    }
    // Transform named anchors to world space for T-025 / T-026
    const outA = {};
    for (const [k, v] of Object.entries(piece.anchors || {})) {
      if (Array.isArray(v) && v.length === 3 && typeof v[0] === 'number') {
        const [wx, wy, wz] = toW(v[0], v[1], v[2]);
        outA[k] = { x: +wx.toFixed(2), y: +wy.toFixed(2), z: +wz.toFixed(2), yaw };
      } else if (Array.isArray(v) && v.length > 0 && Array.isArray(v[0]) && v[0].length === 3) {
        outA[k] = v.map((pt) => {
          const [wx, wy, wz] = toW(pt[0], pt[1], pt[2]);
          return { x: +wx.toFixed(2), y: +wy.toFixed(2), z: +wz.toFixed(2), yaw };
        });
      } else if (v && typeof v === 'object' && 'x0' in v && 'z0' in v) {
        const p0 = toW(v.x0, v.y0 ?? v.y ?? 0, v.z0), p1 = toW(v.x1, v.y1 ?? v.y ?? 0, v.z1);
        outA[k] = {
          x0: +Math.min(p0[0], p1[0]).toFixed(2), x1: +Math.max(p0[0], p1[0]).toFixed(2),
          z0: +Math.min(p0[2], p1[2]).toFixed(2), z1: +Math.max(p0[2], p1[2]).toFixed(2),
          y: +(y + (v.waterY ?? v.y ?? 0)).toFixed(2),
        };
      } else {
        outA[k] = v;
      }
    }
    return outA;
  }

  // ---- 1. Lumina East Viaduct (x 300..460, z 44..62)
  {
    const V = VIADUCT;
    // Place P1's 40 m boat-clearance centre arch at crown (x = 380, y = 7.38, z = 53; soffit 6.50 m above y = 0)
    placePiece(PM.viaductArch(0), 380, V.rise, V.z, 0, { noCollide: true });
    // Ground viaductArch piers (which reach y = 7.38 - 9.5 = -2.12) cleanly into the -3.6 m seabed
    for (const sx of [-18.4, 18.4]) {
      S.push(box(3.4, 2.8, 20.2, 380 + sx, -3.4, V.z, '#9e9588'));
    }

    // Place P1's 20 m twin-arch segments on the two flat abutments (x = 300..320 and 440..460)
    placePiece(PM.viaductSegment(0), 310, 0, V.z, 0, { noCollide: true });
    placePiece(PM.viaductSegment(1), 450, 0, V.z, 0, { noCollide: true });

    // Smooth slope-following ramp deck matching P1's viaductSegment/viaductArch profile strictly on the
    // two 40 m ramps (320..360 and 400..440) so there is zero z-fighting over the P1 deck slabs.
    const deckStrip = (x0, x1, yOff, h, z, w, hex) => {
      const dx = x1 - x0, mx = (x0 + x1) / 2, y0 = viaductY(x0) + yOff, y1 = viaductY(x1) + yOff;
      return shaped(dx, h, w, mx, 0, z, hex, (lx, ly, lz) => [lx, ly + (lx < 0 ? y0 : y1), lz]);
    };
    const ST = 10;
    for (let x = V.x0; x < V.x1; x += ST) {
      const x1 = x + ST;
      if ((x >= 320 && x < 360) || (x >= 400 && x < 440)) {
        // Asphalt carriageway & concrete box-girder belly matching P1
        S.push(deckStrip(x, x1, -0.19, 0.38, V.z, 18.0, '#41404a'));
        S.push(deckStrip(x, x1, -0.70, 0.68, V.z, 16.6, '#b8aea0'));
        // Double yellow centre line & outer white lane edges matching P1 offsets (±0.22, ±6.55)
        S.push(deckStrip(x, x1, 0.015, 0.03, V.z - 0.22, 0.14, '#ffd452'));
        S.push(deckStrip(x, x1, 0.015, 0.03, V.z + 0.22, 0.14, '#ffd452'));
        S.push(deckStrip(x, x1, 0.015, 0.03, V.z - 6.55, 0.14, '#f2ede6'));
        S.push(deckStrip(x, x1, 0.015, 0.03, V.z + 6.55, 0.14, '#f2ede6'));
        // Raised sidewalks, parapets & outer neon fascia matching P1
        for (const s of [-1, 1]) {
          S.push(deckStrip(x, x1, 0.10, 0.24, V.z + s * 7.9, 2.2, '#f7f1e7'));
          S.push(deckStrip(x, x1, 0.63, 0.82, V.z + s * 8.68, 0.46, '#f3ebdf'));
          S.push(deckStrip(x, x1, 1.08, 0.12, V.z + s * 8.72, 0.44, '#f7f1e7'));
          S.push(deckStrip(x, x1, -0.42, 0.22, V.z + s * 8.98, 0.14, '#27c7b8'));
          N.push(deckStrip(x, x1, -0.18, 0.12, V.z + s * 9.06, 0.12, s < 0 ? '#1ef0ff' : '#ff46b8'));
        }
        // Piers down to sea bed & lamp posts along the ramps
        if (x % 20 === 0) {
          const ym = viaductY(x + 5);
          for (const sz of [V.z - 6.8, V.z, V.z + 6.8]) {
            S.push(box(1.5, ym + 6.5, 1.8, x + 5, (ym - 6.5) / 2 - 0.4, sz, '#b8aea0'));
          }
          for (const s of [-1, 1]) {
            const lz = V.z + s * 8.65;
            S.push(cyl(0.08, 0.11, 4.9, 6, x + 5, ym + 2.7, lz, '#1a7a78'));
            S.push(box(0.12, 0.12, 1.0, x + 5, ym + 5.1, lz - s * 0.45, '#1a7a78'));
            N.push(box(0.28, 0.22, 0.28, x + 5, ym + 4.95, lz - s * 0.85, '#ffbe66'));
            glows.push([x + 5, ym + 4.9, lz - s * 0.85, '#ffbe66', 5.5, 0]);
            footprint('viaduct lamp', x + 5, lz, 0.08);
          }
        }
      }
      // Solid parapet colliders strictly outside the carriageway (z = 44.15 & z = 61.85; road rect is 44.8..61.2)
      const hi = Math.max(viaductY(x), viaductY(x1)), lo = Math.min(viaductY(x), viaductY(x1));
      P.box(x + ST / 2, V.z0 + 0.2, ST, 0.4, hi + 1.3, 0, lo - 0.3).tag = 'viaduct';
      P.box(x + ST / 2, V.z1 - 0.2, ST, 0.4, hi + 1.3, 0, lo - 0.3).tag = 'viaduct';
    }
    // Welcome gateway arch at the Palisade end of the viaduct (x = 458)
    for (const sz of [V.z0 - 0.7, V.z1 + 0.7]) {
      S.push(box(1.6, 13.5, 1.6, 458, 6.75, sz, '#f2e8da'));
      S.push(box(2.0, 0.6, 2.0, 458, 13.7, sz, '#ff4fa3'));
      N.push(box(2.1, 0.2, 2.1, 458, 13.1, sz, '#18f0ff'));
      glows.push([458, 14.2, sz, '#ff2bd1', 7, 0.1]);
      footprint('viaduct gate', 458, sz, 0.75);
    }
    S.push(box(1.1, 1.2, V.w + 2.8, 458, 12.8, V.z, '#f2e8da'));
    N.push(box(0.16, 0.16, V.w + 2.8, 457.4, 12.3, V.z, '#18f0ff'));
  }

  // ---- 2. Retaining walls along the terraced cliffs (between Tier 1/2 and Tier 2/3)
  // P1 retainingWall: +Z faces outward/downhill -> yaw = -PI/2 faces west (-X) toward the lower terrace.
  // A9: break the 100 m repeats at selected bays (Wall 1: z = -26, 14; Wall 2: z = -34, 26) with
  // architectural limestone step sections flanked by shorter wall runs, plus terraced planters.
  // Lowest walkable ground under a footprint (hx by hz half-extents, rotated by yaw): props that sit on the sloped
  // wall aprons take this as their base so no corner floats; the skirt/footing of the piece buries the rest.
  const groundMin = (x, z, hx, hz, yaw = 0) => {
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    let lo = Infinity;
    for (const ax of [-1, -0.5, 0, 0.5, 1]) for (const az of [-1, -0.5, 0, 0.5, 1]) {
      const lx = ax * hx, lz = az * hz;
      lo = Math.min(lo, L.surf.at(x + lx * cs + lz * sn, z - lx * sn + lz * cs, 99));
    }
    return lo;
  };
  const placeDress = (groupId, kind, piece, x, z, yaw = 0, opts = {}) => {
    const y = opts.y !== undefined ? opts.y : palisadeY(x, z);
    // Capture asymmetric local bounds before placePiece rotates and translates the meshes.
    const box = new THREE.Box3();
    // Planned channels hold local parts, while an empty channel is a geometry.
    for (const geo of [piece.solid, piece.neon].flat()) {
      if (!geo?.attributes.position?.count) continue;
      geo.computeBoundingBox();
      box.union(geo.boundingBox);
    }
    const bounds = { x0: box.min.x, x1: box.max.x, z0: box.min.z, z1: box.max.z };
    const out = placePiece(piece, x, y, z, yaw, { tag: opts.tag || 'palisadeDress', ...opts });
    dressing.push({
      group: groupId,
      kind,
      x, y, z, yaw, bounds,
      r: opts.r || 1.6,
      allowSlope: !!opts.allowSlope,
      allowRim: !!opts.allowRim,
    });
    return out;
  };
  for (let z = -66; z <= 38; z += 20) {
    const wy = palisadeTierY(518, z);
    const h = Math.max(2.5, 14 - wy);
    if (z === -26 || z === 14) {
      const sy = Math.min(wy, groundMin(522, z, 3.2, 3.0, -PI / 2));
      placePiece(PM.retainingWall(z - 6, 6.8, Math.max(2.5, 14 - palisadeTierY(518, z - 6.6))), 522, palisadeTierY(518, z - 6.6), z - 6.6, -PI / 2, { tag: 'retaining' });
      placePiece(PM.retainingWall(z + 6, 6.8, Math.max(2.5, 14 - palisadeTierY(518, z + 6.6))), 522, palisadeTierY(518, z + 6.6), z + 6.6, -PI / 2, { tag: 'retaining' });
      placeDress('retainingBreaks', 'stepSection', PD.stepSection(z, Math.min(12, 14 - sy), 6.4), 522, z, -PI / 2, { y: sy, tag: 'retaining', r: 3.4, allowSlope: true });
    } else {
      placePiece(PM.retainingWall(z, 20, h), 522, wy, z, -PI / 2, { tag: 'retaining' });
    }
  }
  for (let z = -74; z <= 70; z += 20) {
    const wy = palisadeTierY(667, z);
    const topY = palisadeTierY(680, z);
    const h = Math.max(2.5, topY - wy);
    if (z === -34 || z === 26) {
      const sy = Math.min(wy, groundMin(673, z, 3.2, 3.0, -PI / 2));
      placePiece(PM.retainingWall(z + 44, 6.8, Math.max(2.5, palisadeTierY(680, z - 6.6) - palisadeTierY(667, z - 6.6))), 673, palisadeTierY(667, z - 6.6), z - 6.6, -PI / 2, { tag: 'retaining' });
      placePiece(PM.retainingWall(z + 56, 6.8, Math.max(2.5, palisadeTierY(680, z + 6.6) - palisadeTierY(667, z + 6.6))), 673, palisadeTierY(667, z + 6.6), z + 6.6, -PI / 2, { tag: 'retaining' });
      placeDress('retainingBreaks', 'stepSection', PD.stepSection(z + 70, Math.min(12, topY - sy), 6.4), 673, z, -PI / 2, { y: sy, tag: 'retaining', r: 3.4, allowSlope: true });
    } else {
      placePiece(PM.retainingWall(z + 50, 20, Math.max(2.5, 30 - wy)), 673, wy, z, -PI / 2, { tag: 'retaining' });
    }
  }

  // ---- 3. Hairpin safety barriers (outer edges of curves and switchback drop-offs, strictly outside road rects)
  // P1 hairpinBarrier: +Z faces OUTWARD over cliff/sea; -Z chevrons & neon face oncoming road traffic.
  // [x, z, length, yaw, seed]: each overlook deck gets a 6 m gap in front of its open (-Z) side so the photo spots
  // are reachable on foot and by car (I-004 finding 5, T-048); split runs keep their original seed (same colours).
  const barriers = [
    // Hairpin 1 north rim (z = -97.6, flat y = 14, outward = north -Z -> yaw = PI), x 498..546, gap 519..525
    [508.5, -97.6, 21, PI, 0], [535.5, -97.6, 21, PI, 0],
    // Hairpin 2 south-east rim (x = 664.8, flat y = 14, outward = east +X -> yaw = PI/2)
    [664.8, 86, 18, PI / 2, 1],
    // Hairpin 3 north rim (z = -103.6, flat y = 30, outward = north -Z -> yaw = PI), x 664..700, gap 683..689
    [673.5, -103.6, 19, PI, 2], [694.5, -103.6, 11, PI, 2], [744, -103.6, 36, PI, 3],
    // Summit East outer cliff rim (x = 774.8, outward = east +X -> yaw = PI/2), z 37..73, gap 42..48
    [774.8, -55, 36, PI / 2, 4], [774.8, -10, 36, PI / 2, 5], [774.8, 39.5, 5, PI / 2, 6], [774.8, 60.5, 25, PI / 2, 6],
    // Summit South cliff rim (z = 86.6, flat y = 28, outward = south +Z -> yaw = 0)
    [735, 86.6, 36, 0, 7],
  ];
  for (const [bx, bz, blen, byaw, seed] of barriers) {
    const by = palisadeY(bx, bz);
    placePiece(PM.hairpinBarrier(seed, blen), bx, by, bz, byaw, { tag: 'barrier' });
  }
  // A pair of amber-capped bollards frames the path from the North and South Summit gaps to their decks, 1.6 m
  // past the rim (Sunset Bluff's deck starts 1 m behind its rim, so its own globe lamps frame that gap)
  for (const [gx, gz, ax, az] of [[522, -99.2, 1, 0], [776.4, 45, 0, 1]]) {
    for (const s of [-1, 1]) {
      const bx = gx + ax * s * 3.35, bz = gz + az * s * 3.35, by = palisadeY(bx, bz);
      S.push(cyl(0.16, 0.2, 0.95, 6, bx, by + 0.475, bz, '#efe5d6'));
      N.push(cyl(0.17, 0.17, 0.16, 6, bx, by + 1.03, bz, '#ffb347'));
      glows.push([bx, by + 1.1, bz, '#ffb347', 2.2, 0]);
      P.circle(bx, bz, 0.2, by + 1.1, by - 0.2).tag = 'barrier';
    }
  }
  // Slope-hugging Deco safety guardrail along climbing Ramp 1A (x = 496.4, z = -72..36) so nothing floats on the grade
  for (let z = -72; z < 36; z += 12) {
    const z1 = z + 12, zm = z + 6, y0 = palisadeY(496.4, z), y1 = palisadeY(496.4, z1);
    const rampRail = (h, w, yOff, xOff, hex) =>
      shaped(w, h, 12, 496.4 + xOff, 0, zm, hex, (lx, ly, lz) => [lx, ly + yOff + (lz < 0 ? y0 : y1), lz]);
    S.push(rampRail(0.95, 0.56, 0.48, 0, '#f3ebdf'));
    S.push(rampRail(0.14, 0.64, 1.0, 0, '#27c7b8'));
    N.push(rampRail(0.12, 0.1, 0.78, 0.34, '#1ef0ff'));
    P.box(496.4, zm, 0.6, 12, Math.max(y0, y1) + 1.15, 0, Math.min(y0, y1) - 0.25).tag = 'barrier';
  }

  partDone('viaductWalls');
  // ---- 4. Landmarks (real P1 models from src/world/palisadeModels.js)
  // Starlite Drive-In (Tier 2, y = 14)
  {
    const D = LANDMARKS.driveIn;
    anchors.driveIn.screen = placePiece(PM.driveInScreen(1), D.screen.x, D.screen.y, D.screen.z, D.screen.yaw, { solid: true });
    anchors.driveIn.kiosk = placePiece(PM.driveInKiosk(2), D.kiosk.x, D.kiosk.y, D.kiosk.z, D.kiosk.yaw, { solid: true });
    D.bays.forEach((b, i) => {
      const a = placePiece(PM.speakerPost(i), b.x - 2.6, b.y, b.z, b.yaw, { tag: 'speaker' });
      anchors.driveIn.bays.push({ x: b.x, y: b.y, z: b.z, yaw: b.yaw, post: a });
    });
    poolLamps.push([D.screen.x, D.screen.z + 10, 26, 0.7, '120,210,255']);
    poolLamps.push([D.kiosk.x, D.kiosk.z - 5, 16, 0.75, '255,140,210']);
  }
  // Wave 86 FM Observatory & 26 m Radio Mast (Tier 3, y = 30)
  {
    const O = LANDMARKS.observatory, M = LANDMARKS.mast;
    anchors.observatory = placePiece(PM.observatory(3), O.x, O.y, O.z, O.yaw, { solid: true });
    anchors.mast = placePiece(PM.radioMast(4), M.x, M.y, M.z, -PI / 2, { solid: true });
    // (soft: at 0.8 the summit plaza read as a flat white-blue disc at night; I-004 finding 7)
    poolLamps.push([O.x - 10, O.z, 18, 0.55, '120,230,255']);
    poolLamps.push([HELIPAD.x, HELIPAD.z, 15, 0.65, '255,215,110']);
  }
  // Cascada Cliffside Villas (3 P1 variants: 0 = Villa Sol, 1 = Villa Cascada, 2 = Villa Horizon)
  // Elevated slightly on limestone terrace pads so recessed infinity pools (waterY -0.12 / -0.42) sit cleanly above turf.
  for (const v of LANDMARKS.villas) {
    const padH = v.variant === 1 ? 0.65 : 0.35;
    if (v.variant === 1) {
      // Ground Villa Cascada's upper deck & north entry steps cleanly onto Tier 2
      S.push(box(17.2, 0.4, 10.4, v.x, v.y + 0.05, v.z - 1.6, '#d9cbb4'));
      S.push(box(3.8, 0.55, 2.2, v.x - 0.2, v.y + 0.275, v.z - 6.0, '#efe5d6'));
    }
    const g0 = glows.length;
    anchors.villas[v.id] = placePiece(PM.cliffVilla(10 + v.variant, v.variant), v.x, v.y + padH, v.z, v.yaw, { solid: true });
    // Softer pool light (I-004 finding 7): the teal lawn disc drops from 0.85 to 0.6, and on High (bloom) the two
    // underwater glows shrink by a third so they no longer bloom into two big blobs
    if (quality.high) for (let i = g0; i < glows.length; i++) if (glows[i][3] === POOL_GLOW) glows[i][4] *= 2 / 3;
    poolLamps.push([v.x, v.z + 7, 14, 0.6, '40,240,235']);
    poolLamps.push([v.x, v.z - 8, 12, 0.65, '255,205,140']);
  }
  // Grand Stair (two coastal flights connecting Cove -> Tier 2 -> Tier 3)
  // P1 grandStair ascends toward -Z (+Z downhill); yaw = -PI/2 climbs east (+X) from st.x0 to st.x1 (32.1 m).
  for (let i = 0; i < LANDMARKS.stairs.length; i++) {
    const st = LANDMARKS.stairs[i];
    placePiece(PM.grandStair(i, st.y1 - st.y0), (st.x0 + st.x1) / 2, st.y0, st.z, -PI / 2, { tag: 'stair' });
  }
  // Overlook Decks (P1 +Z faces sea / vista)
  for (let i = 0; i < LANDMARKS.overlooks.length; i++) {
    const ov = LANDMARKS.overlooks[i];
    anchors.overlooks[ov.id] = placePiece(PM.overlookDeck(i), ov.x, ov.y, ov.z, ov.yaw, { tag: 'overlook' });
    poolLamps.push([ov.x, ov.z, 12, 0.7, '255,195,130']);
  }
  // Palisade stunt ramps (T-025b): merged into the district solid/neon meshes (+0 draw calls)
  PALISADE_RAMPS.forEach((rp, i) => {
    placePiece(PM.stuntRamp(i + 1, rp.len, rp.w, rp.h), rp.x, rp.base, rp.z, rp.yaw, { noCollide: true });
    poolLamps.push([rp.x, rp.z, 11, 0.55, '255,110,190']);
  });
  // Curated hero P1 terracePalm planters framing landmarks (remaining hillside palms stay 1-call instanced)
  const heroPalms = [
    [564, 65, PI], [606, 65, PI],
    [724, -46, PI / 2], [724, -34, PI / 2],
    [619, 102, 0], [645, 102, 0],
    [514, -102, PI], [780, 36, PI / 2],
  ];
  heroPalms.forEach(([px, pz, pyaw], i) => {
    if (!onRoad(px, pz, 1.2)) {
      placePiece(PM.terracePalm(i + 1), px, palisadeY(px, pz), pz, pyaw, { tag: 'terracePalm' });
    }
  });
  // Limestone cliffFace accents around outer tall bluffs (P1 y = 0 at waterline with wet skirt to -2.2, +Z seaward)
  const cliffs = [
    [590, -142, PI, 28, 15], [720, -142, PI, 28, 28],
    [810, -40, PI / 2, 28, 28], [810, 60, PI / 2, 28, 26],
    [620, 148, 0, 28, 14], [735, 148, 0, 28, 26],
  ];
  cliffs.forEach(([cx, cz, cyaw, clen, ch], i) => {
    placePiece(PM.cliffFace(i, clen, ch), cx, -0.35, cz, cyaw, { noCollide: true });
  });

  // ---- 5. South Cove Jetty (x 534..546, z 140..176, y = 0, with two swim exit ladders at z = 168)
  {
    const J = JETTY, jx = (J.x0 + J.x1) / 2, jlen = J.z1 - J.z0, jzc = (J.z0 + J.z1) / 2;
    S.push(box(J.x1 - J.x0, 0.45, jlen, jx, -0.225, jzc, '#b98a5e'));
    for (let z = J.z0 + 2; z < J.z1; z += 3.5) S.push(box(J.x1 - J.x0 - 0.4, 0.02, 0.16, jx, 0.012, z, '#93683f'));
    // Pilings down to the cove seabed
    for (let z = J.z0 + 4; z <= J.z1 - 1; z += 7.5) {
      for (const sx of [J.x0 + 0.5, J.x1 - 0.5]) S.push(cyl(0.28, 0.3, 5.2, 6, sx, -2.5, z, '#5e4028'));
    }
    // Bollards & warm jetty lamps
    for (const z of [J.z0 + 10, J.z1 - 3]) {
      for (const sx of [J.x0 + 0.4, J.x1 - 0.4]) {
        S.push(cyl(0.08, 0.1, 3.6, 6, sx, 1.8, z, '#3b3350'), box(0.4, 0.18, 0.4, sx, 3.65, z, '#fff2c8'));
        glows.push([sx, 3.5, z, '#ffcf8a', 5.5, 0]);
        P.circle(sx, z, 0.16, 3.8).tag = 'jetty';
      }
    }
    // Swim exit ladders at JETTY_LADDERS (x = 534 & 546, z = 168)
    for (const l of JETTY_LADDERS) {
      const sx = l.x + l.s * 0.22, hx = l.x - l.s * 0.35;
      for (const o of [-0.3, 0.3]) {
        S.push(box(0.07, 3.8, 0.07, sx, -0.7, l.z + o, '#cfd6dd'));
        S.push(box(0.07, 0.07, 0.07, sx, 1.2, l.z + o, '#cfd6dd'), box(0.45, 0.06, 0.07, hx + l.s * 0.1, 1.22, l.z + o, '#cfd6dd'));
      }
      for (let y = -2.4; y < 1.1; y += 0.33) S.push(box(0.05, 0.05, 0.6, sx, y, l.z, '#b7c0c9'));
      glows.push([sx, 1.3, l.z, '#18f0ff', 3.2, 0]);
    }
    N.push(box(J.x1 - J.x0, 0.1, 0.1, jx, 0.06, J.z1 - 0.1, '#18f0ff'));
    poolLamps.push([jx, jzc, 16, 0.7, '255,205,130']);
  }

  // ---- 6. Helipad corner lights & switchback street lamps (strictly off ROAD_RECTS)
  {
    const H = HELIPAD;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const lx = H.x + sx * (H.r - 0.6), lz = H.z + sz * (H.r - 0.6);
      S.push(box(0.4, 0.3, 0.4, lx, H.y + 0.15, lz, '#3b3350'));
      N.push(box(0.28, 0.18, 0.28, lx, H.y + 0.36, lz, '#ffd447'));
      glows.push([lx, H.y + 0.5, lz, '#ffd447', 4.5, 0.15]);
    }
    const lamp = (x, z, yaw) => {
      if (onRoad(x, z, 0.45)) return;
      const y = palisadeY(x, z);
      S.push(cyl(0.07, 0.11, 5.6, 6, x, y + 2.8, z, '#3b3350'));
      S.push(box(0.1, 0.1, 1.3, x + Math.sin(yaw) * 0.55, y + 5.55, z + Math.cos(yaw) * 0.55, '#3b3350'));
      const hx = x + Math.sin(yaw) * 1.15, hz = z + Math.cos(yaw) * 1.15;
      glows.push([hx, y + 5.35, hz, '#ffcf8a', 6.0, 0]);
      poolLamps.push([hx, hz, 12, 0.75]);
      P.circle(x, z, 0.18, y + 5.8, y - 0.2).tag = 'palisadeLamp';
      footprint('palisade lamp', x, z, 0.14);
      roadLamps.push([x, z]);
    };
    // T-024's six ladders plus T-048's fill on the dark roads (palisade.js PALISADE_LAMPS): all merged into the
    // district's one solid mesh, one glow cloud and the ground's lamp map, so they add no draw call
    for (const [x, z, yaw] of PALISADE_LAMPS) lamp(x, z, yaw);
  }

  partDone('landmarks');
  // ---- 6b. A9 Headland dressing pass (7 areas, merged into body/neon/glows -> +0 main draw calls)
  {
    // 1. Summit loop interior (x 711..759, z 29..71): terrace gardens, low hedges in blocks, picnic/viewing court
    const slBeds = [[722, 38.5], [747, 38.5], [722, 60.5], [747, 60.5]];
    slBeds.forEach(([x, z], i) => placeDress('summitLoop', 'gardenBed', PD.gardenBed(11 + i, 5.6, 3.4), x, z, 0, { r: 3.0 }));
    const slHedges = [
      [722, 33.5, 7.5, 0], [747, 33.5, 7.5, 0],
      [722, 65.5, 7.5, 0], [747, 65.5, 7.5, 0],
      [716.2, 41.0, 6.2, PI / 2], [716.2, 59.0, 6.2, PI / 2],
      [753.2, 41.0, 6.2, PI / 2], [753.2, 59.0, 6.2, PI / 2],
    ];
    slHedges.forEach(([x, z, len, yaw], i) => placeDress('summitLoop', 'hedgeBlock', PD.hedgeBlock(101 + i, len, 1.05, 1.25), x, z, yaw, { r: len * 0.45 }));
    placeDress('summitLoop', 'picnicSet', PD.picnicSet(111), 731.5, 46.2, 0, { r: 2.0 });
    placeDress('summitLoop', 'picnicSet', PD.picnicSet(112), 738.5, 53.8, PI, { r: 2.0 });
    placeDress('summitLoop', 'parkBench', PD.parkBench(113), 739.5, 46.2, -PI / 4, { r: 1.3 });
    placeDress('summitLoop', 'parkBench', PD.parkBench(114), 730.5, 53.8, 3 * PI / 4, { r: 1.3 });
    placeDress('summitLoop', 'planter', PD.planter(115, 1), 730.5, 34.0, 0, { r: 1.3 });
    placeDress('summitLoop', 'planter', PD.planter(116, 1), 739.5, 65.0, 0, { r: 1.3 });
    poolLamps.push([735, 50, 14, 0.45, '255,210,150']);

    // 2. West lawn (x 462..533, z -80..45): Belvedere Gazebo, coastal promenade, hedges, garden beds, benches
    placeDress('westLawn', 'gazebo', PD.gazebo(201), 479.0, -12.0, 0, { r: 4.2 });
    const wlHedges = [
      [483.0, -36.0, 7.0], [483.0, -23.0, 6.0], [483.0, 2.0, 6.5], [483.0, 18.0, 7.0],
    ];
    wlHedges.forEach(([x, z, len], i) => placeDress('westLawn', 'hedgeBlock', PD.hedgeBlock(210 + i, len, 1.15, 1.25), x, z, PI / 2, { r: len * 0.45 }));
    placeDress('westLawn', 'gardenBed', PD.gardenBed(221, 3.8, 2.4), 475.8, -32.0, PI / 2, { r: 2.2 });
    placeDress('westLawn', 'gardenBed', PD.gardenBed(222, 3.8, 2.4), 476.0, 10.0, PI / 2, { r: 2.2 });
    for (const [i, z] of [-44.0, -22.5, 1.5, 24.0].entries()) {
      placeDress('westLawn', 'parkBench', PD.parkBench(230 + i), 476.4, z, -PI / 2, { r: 1.3 });
    }
    placeDress('westLawn', 'planter', PD.planter(241, 1), 475.2, 31.5, 0, { r: 1.3 });
    placeDress('westLawn', 'planter', PD.planter(242, 1), 482.8, 31.5, 0, { r: 1.3 });
    placeDress('westLawn', 'planter', PD.planter(243, 1), 479.0, -52.0, 0, { r: 1.3 });
    poolLamps.push([479, -12, 13, 0.50, '255,205,140']);

    // 3. East strip beyond the summit (x 776..820, z -90..90): rock outcrops & coastal scrub (overlook z 36..54 clear)
    const eastRocks = [
      [792, -80, 1.25, 0.4], [786, -68, 0.95, 1.8], [796, -54, 1.40, 2.5], [789, -40, 1.05, 0.9],
      [793, -32, 0.85, 2.9], [797, -26, 1.35, 3.8], [786, -13, 0.90, 5.1], [795, -2, 1.30, 1.2],
      [789, 12, 1.00, 4.4], [796, 24, 1.20, 2.1],
      [794, 59, 1.25, 0.7], [787, 68, 0.95, 3.2], [796, 77, 1.35, 5.0], [787, 84, 1.05, 1.6],
    ];
    eastRocks.forEach(([x, z, sc, yaw], i) => {
      placeDress('eastStrip', 'rockOutcrop', PD.rockOutcrop(301 + i, sc), x, z, yaw, { r: 2.0 * sc, allowRim: true });
    });
    const eastScrubs = [
      [783, -82], [796, -73], [783, -60], [792, -47], [784, -34], [791, -22], [797, -11], [783, -5],
      [791, 4], [797, 15], [784, 22], [790, 29], [782, 31],
      [783, 58], [791, 64], [797, 68], [783, 76], [792, 82], [784, 87], [795, -62], [782, -44], [795, -36],
    ];
    eastScrubs.forEach(([x, z], i) => {
      placeDress('eastStrip', 'coastalScrub', PD.coastalScrub(330 + i), x, z, (i * 1.37) % (PI * 2), { r: 1.2, allowRim: true });
    });
    placeDress('eastStrip', 'parkBench', PD.parkBench(361), 782.5, -48.0, PI / 2, { r: 1.3 });
    placeDress('eastStrip', 'parkBench', PD.parkBench(362), 782.5, 65.0, PI / 2, { r: 1.3 });

    // 4. Tier 2 north (x 545..650, z -80..30): garden blocks, hedges, picnic square, benches + villas-to-stair walk
    const t2Beds = [[574, -50], [610, -50], [574, -14], [610, -14]];
    t2Beds.forEach(([x, z], i) => placeDress('tier2North', 'gardenBed', PD.gardenBed(401 + i, 6.2, 3.6), x, z, 0, { r: 3.3 }));
    const t2Hedges = [
      [564, -39, 8.0], [620, -39, 8.0], [564, -25, 8.0], [620, -25, 8.0],
      [574, -64, 7.5], [610, -64, 7.5],
    ];
    t2Hedges.forEach(([x, z, len], i) => placeDress('tier2North', 'hedgeBlock', PD.hedgeBlock(410 + i, len, 1.15, 1.3), x, z, 0, { r: len * 0.45 }));
    placeDress('tier2North', 'picnicSet', PD.picnicSet(421), 586.5, -32.0, 0, { r: 2.0 });
    placeDress('tier2North', 'picnicSet', PD.picnicSet(422), 597.5, -32.0, PI, { r: 2.0 });
    const t2Benches = [[583, -50, -PI / 2], [601, -50, PI / 2], [583, -14, -PI / 2], [601, -14, PI / 2]];
    t2Benches.forEach(([x, z, yaw], i) => placeDress('tier2North', 'parkBench', PD.parkBench(430 + i), x, z, yaw, { r: 1.3 }));
    placeDress('tier2North', 'planter', PD.planter(441, 0), 574, 4.5, 0, { r: 2.0 });
    placeDress('tier2North', 'planter', PD.planter(442, 0), 610, 4.5, 0, { r: 2.0 });
    poolLamps.push([592, -32, 16, 0.45, '255,210,150']);

    // 4b. Villas-to-Grand-Stair promenade dressing (Tier 2 y=14 & Tier 3 y=28)
    placeDress('tier2North', 'planter', PD.planter(451, 0), 594, 126.2, 0, { r: 2.0 });
    placeDress('tier2North', 'planter', PD.planter(452, 0), 620, 126.2, 0, { r: 2.0 });
    placeDress('tier2North', 'planter', PD.planter(453, 1), 644, 126.2, 0, { r: 1.3 });
    placeDress('tier2North', 'parkBench', PD.parkBench(454), 605, 132.5, 0, { r: 1.3 });
    placeDress('tier2North', 'parkBench', PD.parkBench(455), 642, 133.0, 0, { r: 1.3 });
    placeDress('tier2North', 'hedgeBlock', PD.hedgeBlock(456, 6.5, 1.15, 1.25), 606, 114, PI / 2, { r: 3.2 });
    placeDress('tier2North', 'planter', PD.planter(457, 0), 702, 126.2, 0, { r: 2.0 });
    placeDress('tier2North', 'parkBench', PD.parkBench(458), 714, 132.5, 0, { r: 1.3 });
    placeDress('tier2North', 'planter', PD.planter(459, 1), 724, 126.2, 0, { r: 1.3 });

    // 5. South apron (x 462..540, z 60..140): rim viewing spot, planters, hedges, benches
    placeDress('southApron', 'viewingSpot', PD.viewingSpot(501), 477.5, 96.0, -PI / 2, { r: 3.4 });
    placeDress('southApron', 'planter', PD.planter(511, 0), 486.0, 74.0, PI / 2, { r: 2.0 });
    placeDress('southApron', 'planter', PD.planter(512, 1), 486.0, 88.0, 0, { r: 1.3 });
    placeDress('southApron', 'planter', PD.planter(513, 1), 486.0, 104.0, 0, { r: 1.3 });
    placeDress('southApron', 'planter', PD.planter(514, 0), 486.0, 118.0, PI / 2, { r: 2.0 });
    placeDress('southApron', 'planter', PD.planter(515, 0), 526.0, 124.0, 0, { r: 2.0 });
    placeDress('southApron', 'hedgeBlock', PD.hedgeBlock(521, 6.0, 1.1, 1.25), 492.5, 80.5, PI / 2, { r: 3.0 });
    placeDress('southApron', 'hedgeBlock', PD.hedgeBlock(522, 6.0, 1.1, 1.25), 492.5, 108.0, PI / 2, { r: 3.0 });
    placeDress('southApron', 'parkBench', PD.parkBench(531), 478.0, 76.0, -PI / 2, { r: 1.3 });
    placeDress('southApron', 'parkBench', PD.parkBench(532), 478.0, 118.0, -PI / 2, { r: 1.3 });
    poolLamps.push([478, 96, 13, 0.50, '255,205,140']);

    // 6. Drive-In & Summit bus shelters and benches (helipad rotor zone kept clear)
    placeDress('transitStops', 'busShelter', PD.busShelter(601), 577.0, 76.2, 0, { r: 3.0 });
    placeDress('transitStops', 'parkBench', PD.parkBench(602), 584.5, 75.6, 0, { r: 1.3 });
    placeDress('transitStops', 'parkBench', PD.parkBench(603), 590.0, 75.6, 0, { r: 1.3 });
    placeDress('transitStops', 'parkBench', PD.parkBench(604), 600.0, 66.0, PI, { r: 1.3 });
    placeDress('transitStops', 'planter', PD.planter(605, 1), 570.5, 75.5, 0, { r: 1.3 });
    placeDress('transitStops', 'planter', PD.planter(606, 1), 604.0, 74.0, 0, { r: 1.3 });
    poolLamps.push([577, 77, 11, 0.48, '255,210,145']);

    placeDress('transitStops', 'busShelter', PD.busShelter(611), 734.0, 9.6, 0, { r: 3.0 });
    placeDress('transitStops', 'parkBench', PD.parkBench(612), 726.0, 9.8, 0, { r: 1.3 });
    placeDress('transitStops', 'parkBench', PD.parkBench(613), 741.5, 9.8, 0, { r: 1.3 });
    placeDress('transitStops', 'parkBench', PD.parkBench(614), 693.5, -24.0, -PI / 2, { r: 1.3 });
    placeDress('transitStops', 'parkBench', PD.parkBench(615), 693.5, -10.0, -PI / 2, { r: 1.3 });
    placeDress('transitStops', 'planter', PD.planter(616, 1), 718.0, 9.2, 0, { r: 1.3 });
    placeDress('transitStops', 'planter', PD.planter(617, 1), 744.5, 10.2, 0, { r: 1.3 });
    poolLamps.push([734, 10.5, 11, 0.48, '255,210,145']);

    // 7. Retaining-wall planters & west-embankment step breaks (step bays at Wall 1 & Wall 2 placed in section 2).
    // Toe planters sit on the sloped apron (y = lowest ground under the footprint, skirt buries the rest);
    // the crest planters stand on the flat Tier 2 lawn behind the wall coping (x >= 528.5, y = 14).
    for (const [i, z] of [-54, -40, -8].entries()) {
      placeDress('retainingBreaks', 'planter', PD.planter(701 + i, 2), 519.9, z, -PI / 2, { y: groundMin(519.9, z, 2.2, 0.95, -PI / 2) - 0.08, r: 2.3, allowSlope: true });
    }
    for (const [i, z] of [-46, -6, 24].entries()) {
      placeDress('retainingBreaks', 'planter', PD.planter(711 + i, 0), 530.0, z, -PI / 2, { y: 14, r: 2.0 });
    }
    for (const [i, z] of [-54, -14, 6].entries()) {
      placeDress('retainingBreaks', 'planter', PD.planter(721 + i, 2), 670.8, z, -PI / 2, { y: groundMin(670.8, z, 2.2, 0.95, -PI / 2) - 0.08, r: 2.3, allowSlope: true });
    }
    placeDress('retainingBreaks', 'stepSection', PD.stepSection(731, 3.2, 5.2), 486.8, -20.0, -PI / 2, { y: groundMin(486.8, -20.0, 2.6, 2.4, -PI / 2), r: 2.8, allowSlope: true });
    placeDress('retainingBreaks', 'stepSection', PD.stepSection(732, 2.4, 5.2), 486.8, 6.0, -PI / 2, { y: groundMin(486.8, 6.0, 2.6, 2.4, -PI / 2), r: 2.8, allowSlope: true });
  }

  // ---- 7. Swaying coastal palms (1 InstancedMesh draw call; thinned on Low)
  const palms = [];
  {
    const pr = rng(8624);
    const maxP = quality.high ? 58 : 34;
    const spots = [
      // Tier 1 coastal entry & cove
      [476, 36], [476, 70], [488, 22], [488, 84], [490, 120], [520, 118],
      // Tier 2 Drive-In perimeter & villa gardens
      [554, -4], [585, -2], [616, -2], [634, 18], [634, 62], [556, 72], [615, 74],
      [562, 108], [602, 110], [612, 126], [648, 106], [568, -68], [595, -80], [620, -60],
      // Tier 3 Summit Observatory & Cliff Villas
      [690, -76], [718, -78], [748, -74], [692, -16], [748, 6], [690, 48], [724, 48], [748, 48],
      [712, 102], [756, 102], [782, -20], [784, 15], [784, 72], [722, -24],
    ];
    for (const [x, z] of spots) {
      if (palms.length >= maxP) break;
      if (headlandSD(x, z) > -4 || onRoad(x, z, 1.4)) continue;
      if (heroPalms.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 5)) continue;
      if (roadLamps.some(([lx, lz]) => Math.hypot(lx - x, lz - z) < 3)) continue;
      const y = palisadeY(x, z);
      palms.push({ x, y, z, s: 0.8 + pr() * 0.35, yaw: pr() * PI * 2 });
    }
    // Extra scenic hillside palms on High
    for (let i = 0; i < 160 && palms.length < maxP; i++) {
      const x = 472 + pr() * 324, z = -126 + pr() * 256;
      if (headlandSD(x, z) > -6 || onRoad(x, z, 2.2)) continue;
      if (heroPalms.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 6)) continue;
      if (x > 550 && x < 632 && z > 6 && z < 74) continue;         // Drive-In sightline
      if (Math.hypot(x - HELIPAD.x, z - HELIPAD.z) < 16) continue; // Helipad rotor clear
      if (Math.hypot(x - LANDMARKS.observatory.x, z - LANDMARKS.observatory.z) < 16) continue;
      if (LANDMARKS.villas.some((v) => Math.hypot(x - v.x, z - v.z) < 16)) continue;
      if (palms.some((p) => Math.hypot(p.x - x, p.z - z) < 9)) continue;
      if (roadLamps.some(([lx, lz]) => Math.hypot(lx - x, lz - z) < 3)) continue;
      if (dressing.some((dp) => Math.hypot(dp.x - x, dp.z - z) < dp.r + 2.8)) continue;
      if (PALISADE_RAMPS.some((rp) => rp.clear && x > rp.clear.x0 - 2.5 && x < rp.clear.x1 + 2.5 && z > rp.clear.z0 - 2.5 && z < rp.clear.z1 + 2.5)) continue;
      const gx = palisadeTierY(x + 1, z) - palisadeTierY(x - 1, z);
      const gz = palisadeTierY(x, z + 1) - palisadeTierY(x, z - 1);
      if (Math.hypot(gx, gz) > 0.65) continue;
      palms.push({ x, y: palisadeY(x, z), z, s: 0.78 + pr() * 0.4, yaw: pr() * PI * 2 });
    }
    for (const p of palms) {
      P.circle(p.x, p.z, 0.3 * p.s, p.y + 8, p.y - 0.2).tag = 'palisadePalm';
    }
    stats.palms = palms.length;
  }
  // The distant hull and the final ground share the same sampled elevations.
  const groundGeo = groundGeometry(G);
  // One painting serves the map from frame one and the detailed ground later.
  const gc = paintGround(G);

  // ---- 10. 1-draw-call distant silhouette: [x0, x1, z0, z1, h, hex, win, y0] boxes for the viaduct, gate, landmarks
  // and jetty (world/horizon.js builds them), plus the hull terrain below that fadeSil merges in. Every part
  // encloses the detailed geometry it stands for, so while it dissolves in (lod) the real district shows through
  // it instead of the real cliffs standing in front of a half-faded box.
  const silBoxes = [];
  // Lumina East Viaduct: 10 m steps over the deck and parapets (the arch stays solid, as before)
  for (let x = VIADUCT.x0; x < VIADUCT.x1; x += 10) {
    const top = Math.max(viaductY(x), viaductY(x + 10), viaductY(Math.min(x + 5, VIADUCT.x1))) + 1.3;
    silBoxes.push([x, x + 10, VIADUCT.z0 - 0.4, VIADUCT.z1 + 0.4, top + 0.6, '#d8cab8', 0, -0.6]);
  }
  // Welcome gateway (two 14.3 m pylons and the sign beam)
  for (const sz of [VIADUCT.z0 - 0.7, VIADUCT.z1 + 0.7]) silBoxes.push([457.1, 458.9, sz - 0.9, sz + 0.9, 14.4, '#f2e8da', 0, 0]);
  silBoxes.push([457.2, 459, VIADUCT.z0 - 1.6, VIADUCT.z1 + 1.6, 1.4, '#f2e8da', 0, 12.1]);
  silBoxes.push(
    // Landmarks at true elevations
    [568, 602, 8, 16, 25, '#f6efe4', 1, 14],               // Starlite Drive-In screen (and its frame)
    [700, 720, -50, -30, 15, '#f6efe4', 1, 30],            // Wave 86 Observatory
    [720, 724, -58, -54, 26, '#ff6a8a', 0, 30],            // Wave 86 Radio Mast (reaching y = 56 m)
    [570, 590, 104, 120, 9, '#f7c5d0', 1, 14],             // Cascada Villa 0
    [622, 644, 104, 120, 9, '#b8eedc', 1, 14],             // Villa Sol
    [724, 746, 102, 118, 9, '#dfd0f7', 1, 28],             // Summit Villa
    [534, 546, 140, 176, 1.2, '#b98a5e', 0, 0],            // South Cove Jetty
  );
  // Hull terrain: a 9 m grid over the ground mesh's own 3 m vertices; each hull vertex takes the highest ground
  // vertex in the four 9 m cells around it (+0.5 m), so the hull is never under the real terrain or the cliff faces
  // on its rim. Turf on the flat tops, limestone strata on the slopes, wet rock at the waterline.
  const silHull = (() => {
    const gp = groundGeo.attributes.position.array, gnx = Math.floor(G.w / 3) + 1, gnz = Math.floor(G.h / 3) + 1;
    const NX = Math.floor((gnx - 1) / 3), NZ = Math.floor((gnz - 1) / 3), cell = new Float32Array(NX * NZ);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      let m = -9;
      for (let b = 0; b <= 3; b++) for (let a = 0; a <= 3; a++) m = Math.max(m, gp[((j * 3 + b) * gnx + i * 3 + a) * 3 + 1]);
      cell[j * NX + i] = m;
    }
    const VX = NX + 1, VZ = NZ + 1, vh = new Float32Array(VX * VZ);
    for (let j = 0; j < VZ; j++) for (let i = 0; i < VX; i++) {
      let m = -9;
      for (const [ci, cj] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) if (ci >= 0 && cj >= 0 && ci < NX && cj < NZ) m = Math.max(m, cell[cj * NX + ci]);
      vh[j * VX + i] = m > -0.5 ? m + 0.5 : -1.6;
    }
    const turf = new THREE.Color('#8ea36e'), turfHi = new THREE.Color('#9eb17f'), rock = new THREE.Color('#9a8d79'),
      chalk = new THREE.Color('#d2c6b0'), wet = new THREE.Color('#7d7466'), c = new THREE.Color();
    const pos = [], col = [];
    const vert = (i, j) => {
      const h = vh[j * VX + i];
      let sl = 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ii = i + di, jj = j + dj;
        if (ii >= 0 && jj >= 0 && ii < VX && jj < VZ) sl = Math.max(sl, Math.abs(h - vh[jj * VX + ii]) / 9);
      }
      if (h < 1) c.copy(wet);
      else if (sl < 0.3) c.copy(turf).lerp(turfHi, clamp(h / 30, 0, 1));
      else c.copy(rock).lerp(chalk, clamp(h / 30, 0, 1));
      pos.push(G.x0 + i * 9, h, G.z0 + j * 9); col.push(c.r, c.g, c.b);
    };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = vh[j * VX + i], b = vh[j * VX + i + 1], d = vh[(j + 1) * VX + i], e = vh[(j + 1) * VX + i + 1];
      if (Math.max(a, b, d, e) < -1) continue;                  // open sea
      vert(i, j); vert(i, j + 1); vert(i + 1, j); vert(i + 1, j); vert(i, j + 1); vert(i + 1, j + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const n = pos.length / 3;
    g.setAttribute('aWin', new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute('aMove', new THREE.BufferAttribute(new Float32Array(n), 1));
    return g;
  })();

  // Far LOD, called by world/districts.js with the camera's distance to the PALISADE rectangle (/ VIEW.far):
  // the detailed group stays drawn out to SIL_HIDE, and the silhouette dissolves in from SIL_IN to SIL_OUT with an
  // ordered 4x4 dither in its own copy of the horizon material (no blending, so no sorting against the sea), and
  // is fully opaque before the detail is dropped. Before T-048 both swapped in one frame at 300/330 m.
  const SIL_IN = 290, SIL_OUT = 350, SIL_HIDE = 360;
  const fadeU = { value: 1 };
  let shown = false;

  const api = {
    group,
    groundCanvas: gc,
    silBoxes,
    anchors,
    stats,
    poolLamps,
    roadLamps,
    dressing,
    exclusions: [
      ...LANDMARKS.stairs.map(s => ({ name: s.id, x0: s.x0-2, x1: s.x1+2, z0: s.z-4, z1: s.z+4 })),
      ...LANDMARKS.overlooks.map(o => {
        const east = o.id === 'summit';
        return { name: o.id, x0: o.x-(east ? 13 : 7), x1: o.x+(east ? 10 : 7),
          z0: o.z-(east ? 9 : 8), z1: o.z+(east ? 9 : o.id === 'north' ? 13 : 7) };
      }),
    ],
    roads: PALISADE_ROAD_RECTS,
    silFade: fadeU,
    // give the silhouette mesh (horizon.silhouette(silBoxes)) a dithered copy of the shared material, sharing its
    // uniform objects so the haze, sun and night windows still follow the horizon's updates
    fadeSil(sil) {
      const base = sil.material, at = base.fragmentShader.indexOf('void main(){');
      if (at < 0) return sil;
      const m = base.clone();
      m.uniforms = { ...base.uniforms, uFade: fadeU };
      sil.geometry = merge([sil.geometry, silHull]);
      m.fragmentShader = base.fragmentShader.slice(0, at) + `uniform float uFade;
      float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
      void main(){
        if (bayer2(gl_FragCoord.xy * 0.5) * 0.25 + bayer2(gl_FragCoord.xy) >= uFade) discard;` + base.fragmentShader.slice(at + 12);
      sil.material = m;
      return sil;
    },
    lod(d, sil) {
      const t = clamp((d - SIL_IN) / (SIL_OUT - SIL_IN), 0, 1);
      fadeU.value = t * t * (3 - 2 * t);
      shown = shown ? d < SIL_HIDE + 5 : d < SIL_HIDE - 5;
      group.visible = shown;
      sil.visible = fadeU.value > 0.001;
      return shown;
    },
    setLights() {},
    check() {
      const bad = [];
      for (const p of palms) if (onRoad(p.x, p.z, 0.4)) bad.push({ what: 'palisade palm', x: p.x, z: p.z });
      return bad;
    },
  };

  const palmM = palms.length ? palmMesh(palms) : null;
  if (palmM) group.add(palmM);

  // ---- 8. Signboards (1 draw call via boards() atlas)
  const Bd = boards(512);
  {
    Bd.add(11.5, 1.5, 457.3, 12.8, VIADUCT.z, -PI / 2, (c, W, H) => {
      PAINT.fill(c, W, H, '#1d1630'); PAINT.frame(c, W, H, '#18f0ff', 4);
      PAINT.text(c, 'PALISADE HEIGHTS', W / 2, H * 0.42, H * 0.44, '#ff7ac8', { max: W * 0.92 });
      PAINT.text(c, 'LUMINA EAST VIADUCT · SWITCHBACKS AHEAD', W / 2, H * 0.78, H * 0.22, '#ffe14a', { max: W * 0.92 });
    });
    Bd.add(8.4, 1.4, LANDMARKS.driveIn.screen.x, 14 + 2.6, LANDMARKS.driveIn.screen.z + 1.25, 0, (c, W, H) => {
      PAINT.fill(c, W, H, '#1d1630'); PAINT.frame(c, W, H, '#ff2bd1', 4);
      PAINT.text(c, 'STARLITE DRIVE-IN', W / 2, H * 0.52, H * 0.48, '#18f0ff', { max: W * 0.92 });
    });
    Bd.add(5.2, 1.0, LANDMARKS.observatory.x + 9.45, 30 + 5.3, LANDMARKS.observatory.z, PI / 2, (c, W, H) => {
      PAINT.fill(c, W, H, '#1d1630'); PAINT.frame(c, W, H, '#ffe14a', 4);
      PAINT.text(c, 'WAVE 86 FM · SUMMIT', W / 2, H * 0.52, H * 0.46, '#ff8a6b', { max: W * 0.92 });
    });
  }
  const signMesh = Bd.mesh();
  if (signMesh) group.add(signMesh);

  partDone('palmsSigns');
  // ---- 9. Final merged district meshes & terrain
  const gtex = new THREE.CanvasTexture(gc);
  gtex.colorSpace = THREE.SRGBColorSpace;
  gtex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const lampTex = lampMap(G, poolLamps);


  const ground = new THREE.Mesh(groundGeo, groundMaterial(gtex, lampTex, G.x0, G.z0, G.w, G.h, false));
  Object.assign(ground.material, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  ground.frustumCulled = false;
  group.add(ground);
  stats.groundTris = Math.round(groundGeo.index.count / 3);

  partDone('ground');
  const bodyMat = shadowTag(new THREE.MeshLambertMaterial({ vertexColors: true }), true, true);
  bodyMat.customProgramCacheKey = () => 'lamp-lambert';
  bodyMat.onBeforeCompile = (sh) => lampPatch(sh);
  const body = shadowStatic(new THREE.Mesh(batch(S, true), bodyMat));
  body.frustumCulled = false;
  group.add(body);

  const neonMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const neon = new THREE.Mesh(batch(N, true), neonMat);
  neon.frustumCulled = false;
  group.add(neon);

  const glow = createGlow(group, glows.length + 4);
  for (const gw of glows) glow.add(gw[0], gw[1], gw[2], gw[3], gw[4], gw[5] || 0);
  glow.commit();

  yield api;
  yield 'body';
  yield* mergeSteps(S, body.geometry);
  yield 'neon';
  yield* mergeSteps(N, neon.geometry);
  stats.tris = Math.round((body.geometry.attributes.position.count + neon.geometry.attributes.position.count) / 3);

  partDone('merge');
  api.setLights = neonK => neonMat.color.setScalar((0.5 + neonK * 0.9) * (1 + hdr.neon * neonK));
  return api;
}
