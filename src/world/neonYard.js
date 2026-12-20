// Otis's Neon Yard: world placement on the east edge of Tradewind Docks (Solano Key),
// 1 merged solid mesh + 1 merged neon mesh, live lamplight.js ground/character pools,
// and the breaker-switch cascade controller.
import * as THREE from 'three';
import { clamp, nightU, timeU, reducedMotion } from '../core/util.js';
import { hdr } from '../core/quality.js';
import { KEY } from './key.js';
import { footBox } from './layout.js';
import { lampPatch } from './lamplight.js';
import { shadowTag, shadowStatic } from './shadows.js';
import { buildNeonYardGeometry, buildHomeSignGeometry, YARD_ROWS } from './neonYardModels.js';

// Tradewind Docks east lot: clear of Overpass Gap (x <= -917.5), Dockside Road (x >= -886),
// Dockside lamps (x = -887.6), Halcyon Ave palms (z = 66.2), and south quay bollards (z = 148.6).
export const NEON_YARD = {
  cx: -902,
  cz: 117,
  x0: -914,
  x1: -890,
  z0: 100,
  z1: 134,
};

let sharedHomeSignMat = null;
const homeNeonScaleU = { value: 1.0 };

export function homeSignMaterial() {
  if (sharedHomeSignMat) return sharedHomeSignMat;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.customProgramCacheKey = () => 'custom-home-sign';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uNeonScale = homeNeonScaleU;
    lampPatch(sh);
    sh.vertexShader = 'attribute float aGlow; varying float vGlow;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vGlow = aGlow;',
    );
    sh.fragmentShader = 'uniform float uNeonScale; varying float vGlow;\n' + sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      if (vGlow > 0.5) {
        totalEmissiveRadiance += diffuseColor.rgb * uNeonScale * (0.9 + 0.35 * uNight);
      }`,
    );
  };
  sharedHomeSignMat = mat;
  return mat;
}

export function createHomeSignMesh(shapeId, hexColor) {
  const geo = buildHomeSignGeometry(shapeId, hexColor);
  const mesh = new THREE.Mesh(geo, homeSignMaterial());
  mesh.name = 'custom-home-sign-' + shapeId;
  return mesh;
}

// Build Otis's Neon Yard into Solano Key's group (1 solid mesh + 1 neon mesh) and hook its
// switchable neon pools into Solano Key's lamplight.js ground/character lamp map.
export function buildNeonYard({ L, K, group }) {
  const { cx, cz } = NEON_YARD;
  const built = buildNeonYardGeometry();

  // ---- 1. Colliders & footprint checks (must stay 100% clear of carriageways)
  for (const c of built.colliders) {
    const wx = cx + c.x, wz = cz + c.z;
    const col = L.props.box(wx, wz, c.w, c.d, c.h, 0);
    col.tag = 'neonYard:' + c.tag;
    footBox('neon yard: ' + c.tag, wx - c.w / 2, wx + c.w / 2, wz - c.d / 2, wz + c.d / 2);
  }

  // ---- 2. Solid mesh (Lambert + lampPatch so A-frames & shelter catch the neon pools)
  const solidMat = shadowTag(new THREE.MeshLambertMaterial({ vertexColors: true }), true, true);
  solidMat.customProgramCacheKey = () => 'neon-yard-solid';
  solidMat.onBeforeCompile = (sh) => { lampPatch(sh); };
  const solidMesh = shadowStatic(new THREE.Mesh(built.solid, solidMat));
  solidMesh.position.set(cx, 0, cz);
  solidMesh.name = 'neon-yard-solid';
  group.add(solidMesh);

  // ---- 3. Neon mesh (1 draw call; per-vertex aSig = [row, sig] drives cascade & sputter)
  const rowTarget = [0, 0, 0];
  const rowLevel = [0, 0, 0];
  let sputterFixed = false;

  const U = {
    uRow: { value: new THREE.Vector3(0, 0, 0) },
    uRowOn: { value: new THREE.Vector3(0, 0, 0) },
    uFixed: { value: 0 },
    uNeonScale: { value: 1.0 },
    uNight: nightU,
    uTime: timeU,
    uCalm: { value: reducedMotion ? 1 : 0 },
  };
  const neonMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  neonMat.customProgramCacheKey = () => 'neon-yard-neon';
  neonMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec2 aSig; varying vec2 vSig;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vSig = aSig;',
    );
    sh.fragmentShader = 'uniform vec3 uRow, uRowOn; uniform float uFixed, uNeonScale, uNight, uTime, uCalm; varying vec2 vSig;\n'
      + sh.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float rowId = vSig.x;
          float sigId = vSig.y;
          float lit = 1.0;
          bool pilotOff = false;
          if (rowId > -0.5) {
            float r = rowId < 0.5 ? uRow.x : (rowId < 1.5 ? uRow.y : uRow.z);
            float rOn = rowId < 0.5 ? uRowOn.x : (rowId < 1.5 ? uRowOn.y : uRowOn.z);
            if (sigId < -0.5) {
              lit = rOn;
              pilotOff = rOn < 0.5;
            } else {
              float sIdx = sigId > 8.5 ? 0.0 : sigId;
              float localOn = smoothstep(sIdx * 0.28, sIdx * 0.28 + 0.24, r);
              if (uCalm < 0.5 && localOn > 0.02 && localOn < 0.96) {
                float fl = step(0.32, fract(sin(uTime * 44.0 + sIdx * 9.7 + rowId * 3.1) * 43758.5453));
                localOn *= (0.45 + 0.55 * fl);
              }
              if (sigId > 8.5 && uFixed < 0.5 && localOn > 0.4) {
                float sp = sin(uTime * 11.3) * sin(uTime * 23.1) * sin(uTime * 5.7);
                localOn *= uCalm > 0.5 ? 0.55 : mix(0.20, 1.0, step(-0.06, sp));
              }
              lit = localOn;
            }
          }
          vec3 offCol = pilotOff ? vec3(0.45, 0.20, 0.08) : (diffuseColor.rgb * 0.24 + vec3(0.06, 0.06, 0.09));
          vec3 onCol = diffuseColor.rgb * uNeonScale * (1.02 + 0.16 * uNight);
          diffuseColor.rgb = mix(offCol, onCol, clamp(lit, 0.0, 1.0));
        }`,
      );
  };
  const neonMesh = new THREE.Mesh(built.neon, neonMat);
  neonMesh.position.set(cx, 0, cz);
  neonMesh.name = 'neon-yard-neon';
  group.add(neonMesh);

  // ---- 4. Live lamplight.js pools painted into Solano Key's lamp map (Low & High, 0 extra calls)
  const worldPools = built.pools.map((p) => ({ ...p, wx: cx + p.x, wz: cz + p.z }));
  let lampRepaint = () => {};
  if (K.lampMap && K.lampMap.tex && K.lampMap.tex.image && !K.lampMap._neonYardWrapped) {
    const baseRepaint = K.lampMap.repaint.bind(K.lampMap);
    const canvas = K.lampMap.tex.image;
    const ctx = canvas.getContext('2d');
    const drawPool = (wx, wz, rad, a, rgb) => {
      const px = wx - KEY.x0, pz = wz - KEY.z0;
      const gr = ctx.createRadialGradient(px, pz, 0, px, pz, rad);
      gr.addColorStop(0, `rgba(${rgb},${a})`);
      gr.addColorStop(0.45, `rgba(${rgb},${a * 0.44})`);
      gr.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = gr;
      ctx.fillRect(px - rad, pz - rad, rad * 2, rad * 2);
    };
    K.lampMap.repaint = () => {
      baseRepaint();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of worldPools) {
        if (p.row < 0 || rowTarget[p.row]) {
          drawPool(p.wx, p.wz, p.r, p.a, p.rgb);
        }
      }
      ctx.restore();
      K.lampMap.tex.needsUpdate = true;
    };
    K.lampMap._neonYardWrapped = true;
    lampRepaint = () => K.lampMap.repaint();
    lampRepaint();
  }

  // ---- 5. World-space anchors for game/neonYard.js
  const anchors = {
    center: { x: cx, z: cz },
    otis: { x: cx + built.anchors.otis.x, y: built.anchors.otis.y, z: cz + built.anchors.otis.z, yaw: built.anchors.otis.yaw },
    otisTalk: { x: cx + built.anchors.otisTalk.x, z: cz + built.anchors.otisTalk.z },
    breakers: built.anchors.breakers.map((b) => ({
      row: b.row,
      name: b.name,
      x: cx + b.x,
      z: cz + b.z,
      standX: cx + b.standX,
      standZ: cz + b.standZ,
    })),
    sputter: {
      x: cx + built.anchors.sputter.x,
      y: built.anchors.sputter.y,
      z: cz + built.anchors.sputter.z,
      kind: built.anchors.sputter.kind,
    },
    entry: { x: cx + built.anchors.entry.x, z: cz + built.anchors.entry.z },
  };

  function setRow(row, on, instant = false) {
    if (row < 0 || row > 2) return false;
    const v = on ? 1 : 0;
    const changed = rowTarget[row] !== v;
    rowTarget[row] = v;
    if (instant) rowLevel[row] = v;
    U.uRowOn.value.set(rowTarget[0], rowTarget[1], rowTarget[2]);
    U.uRow.value.set(rowLevel[0], rowLevel[1], rowLevel[2]);
    if (changed || instant) lampRepaint();
    return changed;
  }

  function toggleRow(row) {
    if (row < 0 || row > 2) return null;
    const next = !rowTarget[row];
    setRow(row, next, false);
    return next;
  }

  function setFixed(on) {
    sputterFixed = !!on;
    U.uFixed.value = sputterFixed ? 1 : 0;
  }

  function stepCascade(dt) {
    const rate = reducedMotion ? 8.0 : 1.15;
    let dirty = false;
    for (let i = 0; i < 3; i++) {
      const target = rowTarget[i];
      if (rowLevel[i] !== target) {
        const dir = target > rowLevel[i] ? 1 : -1;
        rowLevel[i] = clamp(rowLevel[i] + dir * dt * (dir > 0 ? rate : rate * 2.6), 0, 1);
        dirty = true;
      }
    }
    if (dirty) U.uRow.value.set(rowLevel[0], rowLevel[1], rowLevel[2]);
  }

  return {
    NEON_YARD,
    YARD_ROWS,
    solidMesh,
    neonMesh,
    anchors,
    tris: built.tris,
    pools: worldPools,
    get rows() { return rowTarget.slice(); },
    get levels() { return rowLevel.slice(); },
    get fixed() { return sputterFixed; },
    setRow,
    toggleRow,
    setFixed,
    stepCascade,
    repaintPools: lampRepaint,
    update() {},
    setLights(neonK) {
      const s = (0.55 + neonK * 0.9) * (1 + hdr.neon * neonK);
      U.uNeonScale.value = s;
      homeNeonScaleU.value = s;
    },
  };
}
