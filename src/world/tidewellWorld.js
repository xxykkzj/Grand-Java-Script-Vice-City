// Tidewell district. The registry runs the first slice before any detail is needed.
import * as THREE from 'three';
import { box, glareU, invalidateSolids, merge, timeU, tint } from '../core/util.js';
import { hdr } from '../core/quality.js';
import { batch, mergeSteps } from './detail.js';
import { createGlow } from './glow.js';
import { LANTERN, pointAt } from './links.js';
import { createSurfaces } from './surfaces.js';
import { TIDEWELL as T, tidewellSD, tidewellZone } from './tidewell.js';
import * as M from './tidewellModels.js';
import * as F from './tidewellFronts.js';
import { wetDeckMaterial } from './wetDeck.js';

const ASPHALT = '#353244', WALK = '#cabfa9', FILL = '#777d70', COPING = '#a3a09a';
const AMBER = '#ffc174', GREEN = '#70f6a9';
// Match the cream handrails on the tank kit. The north returns meet the lift shaft.
const GALLERY_RAILS = [
  [-3.7, 6.55, 0.095, 8.7], [3.7, 6.55, 0.095, 8.7],
  [0, 10.84, 7.48, 0.095],
  [-2.9045, 2.26, 1.64, 0.095], [2.9045, 2.26, 1.64, 0.095],
];

function guardedTank() {
  const kit = M.waterTank();
  // Enamel kick rails tie the existing posts into the deck and mark its edge at night.
  const kickRails = GALLERY_RAILS.map(([x, z, w, d]) => box(w, 0.16, d, x, T.anchors.galleryY + 0.08, z, '#508473'));
  return { ...kit, solid: merge([kit.solid, ...kickRails]) };
}

const { main, market, loop } = T.streets;
const { joins } = T.stations;
const [east, junction, west] = main.vertices;
const mainAt = s => { const p = pointAt(LANTERN, s); return [p.x, p.z]; };
const mainZ = x => {
  const g = LANTERN.segs[x >= T.streets.signal.centre[0] ? east : west - 1];
  return g.az + (x - g.ax) * g.uz / g.ux;
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const mid = ([a, b, c, d]) => [(a + b) / 2, (c + d) / 2];
const rectangle = ([a, b, c, d]) => [[a, c], [b, c], [b, d], [a, d]];
const direction = (a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
  return { dx: dx / len, dz: dz / len, len };
};

// The same mitre gives both adjoining strips their shared edge.
function offsets(points, widths, closed = false) {
  return points.map(([x, z], i) => {
    const p = points[i], a = points[i - 1] ?? (closed ? points.at(-1) : p);
    const b = points[i + 1] ?? (closed ? points[0] : p);
    const u = direction(a === p ? p : a, a === p ? b : p);
    const v = direction(b === p ? a : p, b === p ? p : b);
    const k = widths[i] / (1 + u.dx * v.dx + u.dz * v.dz);
    return [x - (u.dz + v.dz) * k, z + (u.dx + v.dx) * k];
  });
}

function strip(points, left, right) {
  const a = offsets(points, left), b = offsets(points, right);
  return [...a, ...b.reverse()];
}

function face(points, y, color) {
  const shape = points.map(([x, z]) => new THREE.Vector2(x, z));
  const positions = [];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(shape, [])) {
    const [p, q, r] = [points[a], points[b], points[c]];
    const cross = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    for (const [x, z] of cross > 0 ? [p, r, q] : [p, q, r]) positions.push(x, y, z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return tint(geo, color);
}

// Small enamel signs use the same emissive batch as the model trim.
const LETTERS = {
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3],
  D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4],
  G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7],
  L: [4, 4, 4, 4, 7], N: [5, 7, 7, 7, 5], O: [2, 5, 5, 5, 2],
  P: [6, 5, 6, 4, 4], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6],
  T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], W: [5, 5, 7, 7, 5],
};
function sign(text, [x, y, z], height, color) {
  const unit = height / 5, positions = [];
  const start = x - (text.length * 4 - 1) * unit / 2;
  for (let i = 0; i < text.length; i++) {
    const glyph = LETTERS[text[i]];
    if (!glyph) continue;
    for (const [row, dots] of glyph.entries()) for (let col = 0; col < 3; col++) {
      if (!(dots & (4 >> col))) continue;
      const left = start + (i * 4 + col) * unit, bottom = y + (1.5 - row) * unit;
      const right = left + unit * 0.93, top = bottom + unit * 0.93;
      positions.push(left, bottom, z, right, bottom, z, right, top, z,
        left, bottom, z, right, top, z, left, top, z);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return tint(geo, color);
}

function clip(points, distance) {
  const result = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const da = distance(a), db = distance(b);
    if (da >= 0) result.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) result.push(mix(a, b, da / (da - db)));
  }
  return result;
}

function streets() {
  const { halfWidth: half, walk, asphaltY, kerbY } = main;
  const bends = main.vertices.map(i => LANTERN.vs[i]);
  const stations = [joins[0], ...bends, joins[1]];
  const points = stations.map(mainAt), widths = stations.map(() => half);
  const roads = [strip(points, widths, widths.map(w => -w))], walks = [], markings = [];
  const [jx] = T.streets.signal.centre;
  const roadEdge = (x, side, seg) => {
    const g = LANTERN.segs[seg];
    return g.az + (x - g.ax) * g.uz / g.ux + side * half / -g.ux;
  };
  const miterX = side => offsets(points, points.map(() => side * -half))[2][0];
  const addBranch = (path, width, side) => {
    const w = path.map(() => width / 2);
    const shape = strip(path, w, w.map(n => -n));
    const seam = miterX(side);
    // Clip each side of the Main bend against its own edge, including the
    // skewed openings. Main owns the asphalt right up to that shared line.
    for (const dir of [-1, 1]) {
      const seg = dir > 0 ? east : west - 1;
      const part = clip(clip(shape, ([x]) => dir * (x - seam)),
        ([x, z]) => side * (z - roadEdge(x, side, seg)));
      if (part.length >= 3) roads.push(part);
    }
  };
  // The loop meets Main separately at its east end. Cut the other opening
  // with the same local edge before clipping the first.
  const loopWidth = loop.pts.map(() => loop.width / 2);
  const loopShape = strip(loop.pts, loopWidth, loopWidth.map(w => -w));
  const marketWidth = market.width;
  addBranch(market.pts, marketWidth, -1);
  for (const dir of [-1, 1]) {
    const seg = dir > 0 ? east : west - 1;
    const part = clip(clip(loopShape, ([x]) => dir * (x - miterX(1))),
      ([x, z]) => z - roadEdge(x, 1, seg));
    if (part.length >= 3) roads.push(part);
  }

  for (const [x, z, width] of T.streets.cuts) addBranch([[x, mainZ(x)], [x, z]], width, -1);
  roads.push(...T.streets.aprons.map(rectangle));

  const stationAtX = x => {
    const g = LANTERN.segs[x >= jx ? east : west - 1];
    return g.s0 + (x - g.ax) / g.ux;
  };
  for (const side of [-1, 1]) {
    const openings = side < 0
      ? [[jx, 5.4], ...T.streets.cuts.map(([x, , width]) => [x, width / 2 + 1])]
      : [[jx, 5.4], [loop.yield[0], 5.2]];
    const gaps = openings.map(([x, w]) => [stationAtX(x + w), stationAtX(x - w)]);
    const nodes = [...new Set([...stations, joins[0] + 12, joins[1] - 12, ...gaps.flat()])]
      .filter(s => s >= joins[0] && s <= joins[1]).sort((a, b) => a - b);
    const path = nodes.map(mainAt);
    const outer = nodes.map(s => -side * (half + Math.min(walk, 1 + (walk - 1)
      * Math.min(s - joins[0], joins[1] - s) / 12)));
    const inner = offsets(path, nodes.map(() => -side * half));
    const outerEdge = offsets(path, outer);
    for (let i = 1; i < nodes.length; i++) {
      const s = (nodes[i - 1] + nodes[i]) / 2;
      if (!gaps.some(([a, b]) => s > a && s < b)) {
        walks.push([inner[i - 1], inner[i], outerEdge[i], outerEdge[i - 1]]);
      }
    }
  }

  const mark = (outline, color) => markings.push({ outline, color });
  for (const offset of [-4.82, -0.17, 0.17, 4.82]) {
    const yellow = Math.abs(offset) < 1, width = yellow ? 0.12 : 0.11;
    for (const [a, b] of [[joins[0], bends[1] - 9], [bends[1] + 9, joins[1]]]) {
      const spans = [a, ...bends.filter(s => s > a && s < b), b];
      const line = spans.map(mainAt);
      mark(strip(line, spans.map(() => offset + width / 2), spans.map(() => offset - width / 2)),
        yellow ? '#ffd166' : '#f0eadf');
    }
  }
  const [, jz] = T.streets.signal.centre;
  for (const side of [-1, 1]) {
    const s = LANTERN.vs[junction] + side * 8;
    mark(strip([mainAt(s - 0.12), mainAt(s + 0.12)], [0.35, 0.35], [4.6 * side, 4.6 * side]), '#ded7c5');
    mark(rectangle([jx + (side < 0 ? 0.3 : -3.7), jx + (side < 0 ? 3.7 : -0.3),
      jz + side * 9 - 0.12, jz + side * 9 + 0.12]), '#ded7c5');
    for (let x = jx - 3.5; x < jx + 3.5; x += 1) {
      mark(rectangle([x, x + 0.45, jz + side * 7.4 - 0.6, jz + side * 7.4 + 0.6]), '#ded7c5');
    }
  }
  for (let x = loop.yield[0] - 3.4; x < loop.yield[0] + 3.4; x += 1.1) {
    const z = mainZ(x) + 7.2;
    mark([[x, z], [x + 0.7, z], [x + 0.35, z + 0.65]], '#ded7c5');
  }
  for (const x of [-429, -425, -421, -417, -413, -389, -385, -381, -371, -367, -363]) {
    mark(rectangle([x, x + 0.09, T.streets.parkingZ - 2.4, T.streets.parkingZ + 2.4]), '#ded7c5');
  }
  return { roads, walks, markings, asphaltY, kerbY };
}

function shore() {
  const rim = T.polygon, inner = offsets(rim, rim.map(() => 4), true);
  const pieces = [], walks = [];
  for (const [i, a] of rim.entries()) {
    const j = (i + 1) % rim.length, b = rim[j], { dx, dz, len } = direction(a, b);
    const nets = a[1] === T.rect.z0 && b[1] === T.rect.z0 && a[0] === T.plots.slip[1];
    const south = i >= 8 && i <= 10, yaw = Math.atan2(dz, -dx);
    const exits = T.water.ladders.map(([x, z]) => [(x - a[0]) * dx + (z - a[1]) * dz,
      -(x - a[0]) * dz + (z - a[1]) * dx])
      .filter(([s, across]) => s > 0 && s < len && Math.abs(across) < 0.0001).map(([s]) => s);
    const edgeAt = s => mix(a, b, s / len);
    let cursor = 0;
    function place(length, ladder) {
      const [x, z] = edgeAt(cursor + length / 2);
      pieces.push({ x, z, yaw, length, ladder, riprap: south });
      cursor += length;
    }
    function run(end) {
      while (end - cursor >= 12) place(12, false);
      if (end - cursor > 0.0001) place(end - cursor, false);
    }
    for (const exit of exits) {
      run(exit - 1.2);
      place(2.4, true);
    }
    run(len);
    // A strip with exact corner mitres owns the top. Seawall models sit below
    // it so their square ends can overlap under the coping.
    if (nets) {
      const start = -497 - a[0], end = -461 - a[0];
      const edge = [a, edgeAt(start - 1), edgeAt(start), edgeAt(end), edgeAt(end + 1), b];
      const inset = [inner[i], [edge[1][0], a[1] + 4], [edge[2][0], a[1] + 3],
        [edge[3][0], a[1] + 3], [edge[4][0], a[1] + 4], inner[j]];
      walks.push([...edge, ...inset.reverse()]);
    } else walks.push([a, b, inner[j], inner[i]]);
  }
  // Keep the wall below the landfall, and stop the coping at the slab edges.
  let coping = walks;
  for (const [i, s] of joins.entries()) {
    const p = pointAt(LANTERN, s);
    const along = ([x, z]) => ((x - p.x) * p.ux + (z - p.z) * p.uz) * (i === 0 ? -1 : 1);
    const across = ([x, z]) => (z - p.z) * p.ux - (x - p.x) * p.uz;
    const slabEdge = LANTERN.hw + 0.5;
    coping = coping.flatMap(walk => {
      if (!walk.some(v => along(v) > 0) || !walk.some(v => across(v) < slabEdge) ||
          !walk.some(v => across(v) > -slabEdge)) return [walk];
      const seaward = clip(walk, along);
      return [clip(walk, v => -along(v)), clip(seaward, v => across(v) - slabEdge),
        clip(seaward, v => -across(v) - slabEdge)].filter(points => points.length >= 3);
    });
  }
  return { pieces, walks: coping };
}

function farBoxes() {
  const boxes = [];
  const add = (plot, h, color, y = 0) => boxes.push([...plot, h, color, 0, y]);
  const { yard, market, tank, rooms, court, nets, burger } = T.plots;
  // Three separate fill runs north of the slip head keep navigable water in
  // the far silhouette. The chamfered ends are stepped at the same resolution.
  for (let i = 0; i < 10; i++) {
    const z = 338 + i * 3.2;
    const x0 = -553 - i * 3.2, x1 = -338 + i * 3.2;
    if (z < 366) {
      add([x0, -536, z, Math.min(z + 3.2, 366)], 0.6, WALK, -0.6);
      add([-504, x1, z, Math.min(z + 3.2, 366)], 0.6, WALK, -0.6);
    }
    if (z + 3.2 > 366) add([x0, x1, Math.max(z, 366), z + 3.2], 0.6, WALK, -0.6);
  }
  add([-585, -305, 370, 463], 0.6, WALK, -0.6);
  for (let z = 463; z < 492; z += 3) {
    add([-585 + (z - 461), -305 - (z - 463), z, Math.min(z + 3, 492)], 0.6, WALK, -0.6);
  }
  add(yard, 6.6, '#bca882');
  add([yard[0], yard[1], yard[2], yard[2] + 5], 3.3, '#526e72', 6.6);
  add(market, 6.6, '#b1bdb2');
  for (const z of [market[2], market[2] + 14]) {
    for (let step = 0; step < 4; step++) {
      add([market[0], market[1], z, z + 14 - step * 3.3], 0.8, '#526e72', 6.6 + step * 0.8);
    }
  }
  for (const x of [nets[0] + 6, nets[1] - 6]) add([x - 6, x + 6, nets[2], nets[3]], 4, '#715443');
  for (let i = 0; i < 4; i++) {
    const x = rooms[0] + (i + 0.5) * 21;
    add([x - 8.5, x + 8.5, 429, 443], 4.8, '#6f7778');
  }
  for (const wing of court) add(wing, 7.18, '#8a8980');
  add(burger, 3.8, '#ad624a');
  const [x, z] = mid(tank);
  add([x - 2.1, x + 2.1, z - 2.1, z + 2.1], 22, '#395b54');
  for (const [y, h, color] of [[22, 3.1, '#508473'], [25.1, 0.72, '#ede0c4'], [25.82, 2.5, '#508473']]) {
    add([x - 7.55, x + 7.55, z - 7.55, z + 7.55], h, color, y);
  }
  add([x - 0.42, x + 0.42, z - 0.42, z + 0.42], 1.68, '#715443', 28.32);
  return boxes;
}

function lightPlan(roads) {
  const pools = [], posts = [];
  const add = (x, z, color = AMBER, radius = 22, strength = 0.72) => pools.push({ x, z, color, radius, strength });
  const streetPost = (x, z, dx, dz, side, offset, movableForSpur = false) => {
    const px = x - side * dz * offset, pz = z + side * dx * offset;
    posts.push({ x: px, z: pz, yaw: Math.atan2(x - px, z - pz), movableForSpur });
  };
  let side = 1;
  for (let s = joins[0] + 14; s < joins[1]; s += 33) {
    const p = pointAt(LANTERN, s);
    add(p.x, p.z);
    streetPost(p.x, p.z, p.ux, p.uz, side, 6.6);
    side *= -1;
  }
  for (const s of [...joins, ...main.vertices.map(i => LANTERN.vs[i])]) {
    const [x, z] = mainAt(s);
    if (!pools.some(p => Math.hypot(p.x - x, p.z - z) < 8)) add(x, z, AMBER, 20, 0.46);
  }
  for (const street of [market, loop]) {
    const { pts } = street;
    // Keep Market's curb lighting until T-037 can relocate fixtures along the chosen spur.
    const movableForSpur = street === market;
    let travelled = 0, next = 17;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], { dx, dz, len } = direction(a, b);
      while (next < travelled + len) {
        const [x, z] = mix(a, b, (next - travelled) / len);
        add(x, z);
        if (next + 5 < travelled + len) streetPost(x, z, dx, dz, 1, 5.1, movableForSpur);
        next += 33;
      }
      travelled += len;
      if (!pools.some(p => Math.hypot(p.x - b[0], p.z - b[1]) < 9)) add(...b, AMBER, 20, 0.5);
    }
  }
  // Short paved cuts share the street lighting. Check their full width too.
  for (const [x, z] of roads.flat()) {
    if (pools.every(p => Math.hypot(p.x - x, p.z - z) > 18)) add(x, z, AMBER, 21, 0.46);
  }
  const green = [[-537.4, 340], [-502.6, 340], [-500, 350.5], [-477, 352.6], [-452, 352.6]];
  const shutters = [-490, -477, -464].map(x => [x, T.plots.market[2] - 1]);
  for (const p of [...green, ...shutters]) add(...p, GREEN, 8, 0.62);
  return { pools, posts, green };
}

function* bakePools(texture, pools) {
  const { x0, z0 } = T.rect;
  const { data, width, height } = texture.image;
  for (const { x, z, radius, strength, color } of pools) {
    const cx = x - x0, cz = z - z0;
    const channel = color === AMBER ? 0 : 1;
    const nearShore = tidewellSD(x, z) > -radius;
    for (let row = Math.max(0, Math.floor(cz - radius)); row < Math.min(height, cz + radius); row++) {
      for (let col = Math.max(0, Math.floor(cx - radius)); col < Math.min(width, cx + radius); col++) {
        const d = Math.hypot(col + 0.5 - cx, row + 0.5 - cz) / radius;
        if (d >= 1 || (nearShore && tidewellSD(x0 + col + 0.5, z0 + row + 0.5) > 0)) continue;
        // The low tail keeps the road readable between the brighter cores.
        const i = (row * width + col) * 2 + channel;
        data[i] = Math.min(255, data[i] + Math.round(255 * strength * (1 - d) * (1 - d * 0.55)));
      }
    }
    yield 'lamp pools';
  }
  texture.needsUpdate = true;
}

function bodyMaterial(texture, night, fade, level) {
  const mat = wetDeckMaterial('tidewell', null);
  mat.tidePools = texture;
  const wet = mat.onBeforeCompile;
  const { x0, z0 } = T.rect;
  const { width, height } = texture.image;
  mat.onBeforeCompile = sh => {
    wet(sh);
    // The district lighting callback's third argument is glass colour. Glare is a shared scalar.
    Object.assign(sh.uniforms, { uTidePools: { value: texture }, uTideNight: night, uTideGlare: glareU, uTideNeon: level });
    // Pools and wet reflections need world coordinates even for the shared quay.
    sh.vertexShader = 'attribute float aTideEmissive; varying float vTideEmissive;\n' +
      sh.vertexShader.replace('vWD = (modelMatrix * vec4(transformed, 1.0)).xyz;', `
      vec4 tidePosition = vec4(transformed, 1.0);
      #ifdef USE_BATCHING
        tidePosition = batchingMatrix * tidePosition;
      #elif defined(USE_INSTANCING)
        tidePosition = instanceMatrix * tidePosition;
      #endif
      vWD = (modelMatrix * tidePosition).xyz;
      vTideEmissive = aTideEmissive;`);
    sh.fragmentShader = 'uniform sampler2D uTidePools; uniform float uTideNight, uTideGlare, uTideNeon;\n' +
      'varying float vTideEmissive;\n' +
      sh.fragmentShader.replace('#include <opaque_fragment>', `
        if (uTideNight > 0.001 && vWD.y > -0.08 && vWD.y < 3.0) {
          vec2 uvPool = (vWD.xz - vec2(${x0}.0, ${z0}.0)) / vec2(${width}.0, ${height}.0);
          vec2 light = texture2D(uTidePools, uvPool).rg * uTideNight * (1.0 - 0.85 * uTideGlare);
          outgoingLight += diffuseColor.rgb * (vec3(1.0, 0.78, 0.51) * light.r
            + vec3(0.32, 1.0, 0.57) * light.g) * (1.7 - max(0.0, vWD.y) * 0.37);
        }
        outgoingLight = mix(outgoingLight, vColor.rgb * uTideNeon, vTideEmissive);
        #include <opaque_fragment>`);
  };
  dissolve(mat, fade);
  return mat;
}

function dissolve(mat, fade) {
  const compile = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, renderer) => {
    compile.call(mat, sh, renderer);
    sh.uniforms.uTideFade = fade;
    sh.fragmentShader = 'uniform float uTideFade;\n' + sh.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/, `
      float tideBayer(vec2 p) { p = floor(p); return fract(dot(p, vec2(0.5, p.y * 0.75))); }
      void main() {
        float t = tideBayer(gl_FragCoord.xy) + 0.25 * tideBayer(gl_FragCoord.xy * 0.5) + 0.03125;
        if (t - 0.03125 < uTideFade) discard;
      `);
  };
}

// TW2 local footprints, in kit order. Detail checks them against the model
// so changes to a doorway cannot silently change the visual clearance only.
const FOOTPRINTS = {
  yard: [[-14, 14, -9, -8.74, 6.6], [-14, -13.74, -8.74, 8.74, 6.6], [13.74, 14, -8.74, 8.74, 6.6],
    ...[[-14, -11.3], [-4.5, -2.7], [4.1, 4.3], [7.7, 14]].map(([a, b]) => [a, b, 8.74, 9, 5.14]),
    [4.19, 7.81, 8.68, 9.36, 1.19]],
  hull: [[-2.83, 2.83, -8.6, 5.3, 3.02], [-2.35, 2.35, 5.3, 8.6, 2.56]],
  exchange: [[-21, 21, -14.05, 13.82, 9.91], [-0.775, 6.775, 13.82, 14.42, 1.14]],
  shed: [[-6, 6, -4, 4.06, 4]],
  tank: [[-2.1, 2.1, -2.1, 2.25, 20.4], [-1.17, -0.83, 10.365, 10.675, 1.23],
    ...[-4.7, 4.7].flatMap(x => [-4.7, 4.7].map(z => [x - 0.59, x + 0.59, z - 0.59, z + 0.59, 22.18]))],
  house: [[-8.23, 8.23, -6.72, 6.72, 4.8]],
  court: [[-45, -5, -7, 4.69, 7.18], [5, 45, -7, 4.69, 7.18], [21.3, 28.7, 4.69, 5.46, 0.9]],
  burger: [[-8, 8, -6, 5.65, 3.78], [-3.9, 3.9, 5.65, 6.38, 1.08]],
  gate: [-9, 9].map(x => [x - 0.71, x + 0.71, -0.64, 0.64, 5]),
  'street lamp': [[-0.25, 0.25, -0.25, 0.25, 5.7]],
  'inlet lamp': [[-0.21, 0.21, -0.21, 0.21, 1.645]],
};

// On either approach the neighbouring shore can still be in detail range but
// entirely behind the camera. Bound fixed bases once, allowing full rotation
// for tipped lamps, palms and hinged lids, plus room for wind sway.
function boundShoreInstances(city, park) {
  const restore = [];
  const bases = new THREE.Box3(), matrix = new THREE.Matrix4(), point = new THREE.Vector3();
  for (const mesh of [...city.group.children, ...park.group.children]) {
    if (!mesh.isInstancedMesh || mesh.frustumCulled || !mesh.count) continue;
    // Exclude the changing marsh plant lists, mist and flying gulls. Only
    // the town windows use a scalar seed with fixed instance transforms.
    if (mesh.instanceMatrix.usage !== THREE.StaticDrawUsage) continue;
    const geo = mesh.geometry;
    if (mesh !== park.rings && !mesh.material.isMeshLambertMaterial &&
        !(mesh.parent === city.group && geo.attributes.aSeed?.itemSize === 1)) continue;
    const previous = mesh.boundingSphere;
    bases.makeEmpty();
    let scale = 0;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      bases.expandByPoint(point.setFromMatrixPosition(matrix));
      scale = Math.max(scale, matrix.getMaxScaleOnAxis());
    }
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    const { center, radius } = geo.boundingSphere;
    mesh.boundingSphere = bases.getBoundingSphere(new THREE.Sphere());
    mesh.boundingSphere.radius += scale * (center.length() + radius + 1);
    mesh.frustumCulled = true;
    restore.push(() => {
      mesh.frustumCulled = false;
      mesh.boundingSphere = previous;
    });
  }
  return () => { for (const reset of restore) reset(); };
}

// Nearby saves can finish detail before attach runs, so registration selects the mesh path.
export function* buildTidewell({ scene, L, multiDraw = false }) {
  const group = new THREE.Group();
  group.name = 'tidewell';
  const { anchors: A, plots: P, rect } = T;
  const road = streets(), quay = shore();
  const { pools, posts, green } = lightPlan(road.roads);
  const solids = [], pieces = [], glows = [], owned = new Set();
  let surfaces = createSurfaces();
  const night = { value: 0 }, silFade = { value: 0 }, level = { value: 0.5 };
  const solid = [], emissive = [];
  let disposed = false, glow, blink = -1, restoreBounds;

  const own = r => {
    if (!owned.has(r)) {
      owned.add(r);
      r.addEventListener('dispose', () => owned.delete(r));
    }
    return r;
  };
  function place(factory, x, z, yaw, y, tag, flags) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const world = ([u, v, w]) => [x + u * c + w * s, y + v, z - u * s + w * c];
    for (const [x0, x1, z0, z1, h] of FOOTPRINTS[tag]) {
      const corners = rectangle([x0, x1, z0, z1]).map(([u, w]) => world([u, 0, w]));
      const xs = corners.map(p => p[0]), zs = corners.map(p => p[2]);
      solids.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs),
        h: y + h, tidewell: true, tag, ...flags });
    }
    pieces.push({ factory, x, y, z, yaw, tag, world });
    return world;
  }

  place(M.repairYard, ...mid(P.yard), 0, 0, 'yard');
  place(M.yardHull, ...mid(P.hull), Math.PI, 0, 'hull');
  place(M.fishExchange, ...mid(P.market), 0, 0, 'exchange');
  for (const x of [P.nets[0] + 6, P.nets[1] - 6]) place(M.netShed, x, mid(P.nets)[1], 0, 0, 'shed');
  place(guardedTank, ...A.tank, 0, 0, 'tank');
  for (let i = 0; i < 4; i++) place(() => F.shiftHouse(i), P.rooms[0] + (i + 0.5) * 21, mid(P.rooms)[1], Math.PI, 0, 'house');
  const courtAt = place(F.motorCourt, A.breezeway[0], mid(P.court[0])[1], Math.PI, 0, 'court');
  place(F.burgerWindow, ...mid(P.burger), 0, 0, 'burger');
  for (const [i, anchor] of [[east, A.eastGate], [west, A.westGate]]) {
    const p = pointAt(LANTERN, LANTERN.vs[i]);
    place(M.gateway, ...anchor, Math.atan2(p.ux, p.uz), 0, 'gate');
  }
  for (const { x, z, yaw, movableForSpur } of posts) {
    if (solids.some(b => x + 0.4 > b.x0 && x - 0.4 < b.x1 && z + 0.4 > b.z0 && z - 0.4 < b.z1)) continue;
    place(M.streetLamp, x, z, yaw, 0.16, 'street lamp', { movableForSpur });
  }
  for (const [x, z] of green) place(M.inletLamp, x, z, 0, 0, 'inlet lamp');

  surfaces.rect(A.tank[0] - 3.8, A.tank[0] + 3.8, A.tank[1] + 2.1, A.tank[1] + 11, A.galleryY, 'gallery');
  // Use elevated props so the guards stop a skater or a normal hop while the square stays open below.
  const galleryGuards = L.props ? GALLERY_RAILS.map(([x, z, w, d]) => {
    const rail = L.props.box(A.tank[0] + x, A.tank[1] + z, w, d, A.galleryY + 1.6, 0, A.galleryY);
    return Object.assign(rail, { rail: true, noTraverse: true });
  }) : [];
  for (const [i, side] of [1, -1].entries()) {
    const [x0, x1] = P.court[i];
    const y = 3.3, run = 5.32, sign = -side;
    const [top, , z] = courtAt([side * 43.8, y, 7.9]);
    const x = top - sign * run, end = top + sign * 1.2;
    surfaces.rect(x0, x1, P.court[i][2] + 0.005, P.court[i][2] + 2.555, y, 'balcony');
    surfaces.rect(Math.min(top, end), Math.max(top, end), z - 0.91, z + 0.91, y, 'landing');
    surfaces.ramp(x + sign * run / 2, z, sign * Math.PI / 2, run, 1.64, 0, y, 'stairs');
  }
  // Register walkable levels before the first detail slice, including on resume.
  const levels = [];
  if (L.surf) for (const s of surfaces.list) {
    levels.push(s.rect ? L.surf.rect(s.x0, s.x1, s.z0, s.z1, s.y, s.tag)
      : L.surf.ramp(s.x, s.z, s.yaw, s.len, s.w, s.y0, s.y1, s.tag));
  }
  L.solids.push(...solids);
  invalidateSolids(L.solids);
  scene.add(group);

  const api = {
    group, rect, silBoxes: farBoxes(), silFade, pools, name: 'tidewell',
    galleryLift: { x: A.tank[0], y: A.galleryY, z: A.tank[1] + 3 },
    attach({ city, parkWorld }) {
      restoreBounds = boundShoreInstances(city, parkWorld);
    },
    get surfaces() { return surfaces; },
    zone(x, z) {
      return tidewellZone(x, z)?.name ?? null;
    },
    paintMap(ctx) {
      function paint(points, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(...points[0]);
        for (const p of points.slice(1)) ctx.lineTo(...p);
        ctx.closePath();
        ctx.fill();
      }
      paint(T.polygon, FILL);
      for (const p of road.walks) paint(p, WALK);
      for (const p of road.roads) paint(p, ASPHALT);
    },
    setLights(neonK, lampK = neonK) {
      night.value = lampK;
      level.value = (0.5 + neonK * 0.9) * (1 + hdr.neon * neonK);
      if (glow && blink >= 0) {
        const g = glows[blink];
        const size = timeU.value % 2.4 < 0.34 ? g[4] : 0;
        if (glow.points.geometry.attributes.aSize.getX(blink) !== size) {
          glow.set(blink, g[0], g[1], g[2], null, size, g[5]);
          glow.points.geometry.attributes.aSize.needsUpdate = true;
        }
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      restoreBounds?.();
      group.removeFromParent();
      for (const resource of owned) resource.dispose();
      owned.clear();
      group.clear();
      const registered = new Set(solids);
      for (let i = L.solids.length - 1; i >= 0; i--) if (registered.has(L.solids[i])) L.solids.splice(i, 1);
      invalidateSolids(L.solids);
      for (const rail of galleryGuards) L.props.cols.splice(L.props.cols.indexOf(rail), 1);
      if (galleryGuards.length) L.props.build();
      for (const s of levels) s.off = true;
      surfaces = null;
      for (const list of [solids, pieces, solid, emissive, glows]) list.length = 0;
      glow = null;
    },
  };

  function* details() {
    const add = (points, y, color) => solid.push(own(face(points, y, color)));
    const fill = own(face(T.polygon, T.groundY - 0.075, FILL));
    for (const points of quay.walks) add(points, 0.003, COPING);
    yield 'shore fill';
    for (const points of road.roads) add(points, road.asphaltY, ASPHALT);
    for (const points of road.walks) add(points, road.kerbY, WALK);
    yield 'streets';
    for (const { outline, color } of road.markings) add(outline, 0.034, color);
    yield 'road markings';

    const labels = {
      yard: [['sign', 'REPAIRS', 0.48, AMBER]],
      exchange: [['sign', 'ICE', 0.58, GREEN]],
      court: [['sign', 'FIRST LIGHT', 0.51, AMBER]],
      burger: [['sign', 'BURGERS', 0.50, AMBER]],
      gate: [['leftSign', 'TIDE', 0.34, GREEN], ['rightSign', 'WELL', 0.34, GREEN]],
    };
    for (const { factory, x, y, z, yaw, tag, world } of pieces) {
      const kit = factory(), bounds = FOOTPRINTS[tag];
      own(kit.solid);
      own(kit.neon);
      if (kit.colliders.length !== bounds.length || kit.colliders.some(({x0, x1, z0, z1, h}, i) =>
        [x0, x1, z0, z1, h].some((v, j) => Math.abs(v - bounds[i][j]) > 0.0001))) {
        throw new Error(`Tidewell ${tag} footprint differs from the model`);
      }
      for (const [geo, list] of [[kit.solid, solid], [kit.neon, emissive]]) {
        if (geo.attributes.position.count) list.push(geo.rotateY(yaw).translate(x, y, z));
        else geo.dispose();
      }
      for (const [u, v, w, color, size, base] of kit.glows) {
        if (tag === 'tank') blink = glows.length;
        glows.push([...world([u, v, w]), color, size, base]);
      }
      for (const [key, text, height, color] of labels[tag] ?? []) {
        const [sx, sy, sz] = kit.anchors[key];
        emissive.push(own(sign(text, [sx, sy, sz + 0.014], height, color).rotateY(yaw).translate(x, y, z)));
      }
      yield 'model placement';
    }
    pieces.length = 0;
    const repeat = [], quayKit = M.quay({ length: 12 });
    own(quayKit.solid);
    quayKit.neon.dispose();
    for (const { x, z, yaw, length, ladder, riprap } of quay.pieces) {
      if (length === 12 && !ladder && !riprap) repeat.push([x, z, yaw]);
      else {
        const kit = M.quay({ length, ladder, riprap });
        solid.push(own(kit.solid.rotateY(yaw).translate(x, -0.05, z)));
        kit.neon.dispose();
      }
      yield 'quay';
    }

    const width = rect.x1 - rect.x0, height = rect.z1 - rect.z0;
    const texture = own(new THREE.DataTexture(new Uint8Array(width * height * 2), width, height, THREE.RGFormat));
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    yield* bakePools(texture, pools);
    const mat = own(bodyMaterial(texture, night, silFade, level));
    const fillMat = own(bodyMaterial(texture, night, silFade, level));
    Object.assign(fillMat, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    fill.setAttribute('aTideEmissive', new THREE.BufferAttribute(new Float32Array(fill.attributes.position.count), 1));
    group.add(new THREE.Mesh(fill, fillMat));
    // The same material handles the quay, buildings, signs and fixture faces.
    for (const geo of [...solid, quayKit.solid, ...emissive]) {
      const mask = new Float32Array(geo.attributes.position.count);
      if (emissive.includes(geo)) mask.fill(1);
      geo.setAttribute('aTideEmissive', new THREE.BufferAttribute(mask, 1));
    }
    solid.push(...emissive);
    emissive.length = 0;
    const matrix = new THREE.Matrix4();
    if (multiDraw) {
      // Keep each model's bounds so a street-level view can skip whole blocks
      // behind the camera. The repeated lengths share a single vertex range.
      const vertices = solid.reduce((n, geo) => n + geo.attributes.position.count,
        quayKit.solid.attributes.position.count);
      const mesh = own(new THREE.BatchedMesh(solid.length + repeat.length, vertices, 0, mat));
      mesh.sortObjects = false;
      for (const geo of solid) {
        geo.computeBoundingSphere();
        mesh.addInstance(mesh.addGeometry(geo));
        geo.dispose();
        yield 'batch detail';
      }
      solid.length = 0;
      const quayId = mesh.addGeometry(quayKit.solid);
      quayKit.solid.dispose();
      for (const [x, z, yaw] of repeat) {
        mesh.setMatrixAt(mesh.addInstance(quayId), matrix.makeRotationY(yaw).setPosition(x, -0.05, z));
      }
      mesh.computeBoundingSphere();
      group.add(mesh);
    } else {
      // Without multi-draw a batch would issue one call per visible part.
      const body = own(batch(solid));
      yield* mergeSteps(solid, body);
      const instances = own(new THREE.InstancedMesh(quayKit.solid, mat, repeat.length));
      for (const [i, [x, z, yaw]] of repeat.entries()) {
        instances.setMatrixAt(i, matrix.makeRotationY(yaw).setPosition(x, -0.05, z));
      }
      instances.computeBoundingSphere();
      group.add(new THREE.Mesh(body, mat), instances);
    }
    glow = createGlow(group, glows.length);
    own(glow.points.geometry);
    own(glow.points.material);
    glow.points.material.uniforms.uNight = night;
    dissolve(glow.points.material, silFade);
    for (const g of glows) glow.add(...g);
    glow.commit();
  }

  let complete = false;
  try {
    yield api;
    const detail = details();
    while (!disposed) {
      const step = detail.next();
      if (step.done) {
        complete = true;
        return api;
      }
      yield step.value;
    }
    detail.return();
    return api;
  } finally {
    // A cancelled queue owns the same cleanup as explicit offline disposal.
    if (!disposed && !complete) api.dispose();
  }
}
