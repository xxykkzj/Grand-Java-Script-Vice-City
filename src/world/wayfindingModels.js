/**
 * Neon Coast — Wayfinding Sign Models (D-008 phase 1 · T-072)
 *
 * Reusable procedural low-poly wayfinding signs designed to clamp onto existing
 * street poles (Old Town / Tidewell lamp posts, seawall lamps, crosswalk posts,
 * utility poles) without adding any new solids or colliders.
 *
 * Conventions:
 * - Local origin (0, 0, 0) is the host pole axis at ground level; the sign
 *   mounts at `mountY` (default 2.85–2.90 m, lowest edge >= 2.62 m to clear
 *   the 1.80 m standing / 2.11 m skating courier and AGENTS.md's 2.60 m
 *   canopy standard).
 * - Directions: `dir: 'right'` cantilevers toward +X (tip at +X); `dir: 'left'`
 *   cantilevers toward -X (tip at -X). Both front (+Z) and back (-Z) faces are
 *   detailed and lit for walking-distance legibility at night.
 * - No new solids: every builder returns `colliders: []`.
 * - Pure `#ffffff` is avoided on fixed vertex-colour geometry (warm creams and
 *   ivories are used instead so static merged batches stay repaint-safe).
 * - Street signage stays English uppercase per the owner's naming decision.
 *
 * Export                        | Exact Size (W × H × D m)  | Solid / Neon Tris | Colliders
 * ------------------------------|---------------------------|-------------------|----------
 * doubleNotchArrow (right/left) | 1.055 × 0.387 × 0.260     | 324 / 168         | 0
 * doubleNotchArrow (compact)    | 0.825 × 0.287 × 0.260     | 324 / 168         | 0
 * destinationPanel (right/left) | 1.881 × 0.496 × 0.260     | 348 / 168 (+4 UV) | 0
 */

import * as THREE from 'three';
import { box, cyl, merge, nightU, PI } from '../core/util.js';
import { shaped } from '../vehicles/models.js';

// Mounting & palette constants matching Old Town's existing `#3b3350` street lamp
// poles (cyl(0.07, 0.12, 6.2) -> radius ~0.097 m at y = 2.85 m) and D-008 §3's
// pink double-notch city wayfinding identity.
export const WAYFINDING_MOUNT_Y = 2.9;
export const WAYFINDING_ARROW_Y = 2.85;
export const WAYFINDING_STACK_STEP = 0.54;
export const WAYFINDING_POLE_RADIUS = 0.105;
export const WAYFINDING_ACCENT = '#ff2bd1';

// Phase 1 English destination labels from D-008 §3 (always uppercase on street signs).
export const WAYFINDING_LABELS = Object.freeze([
  'CORAL BEACH',
  'BACK BAY',
  'THE PROMENADE',
  'LUMINA BOULEVARD',
  'DECO ROW',
  'MIDTOWN',
  'DRIFTWOOD PIER',
  'STARLIGHT PIER',
  'HALCYON CAUSEWAY',
  'SOLANO KEY',
  'PALISADE HEIGHTS',
  'SAWGRASS KEY',
  'LANTERN CAUSEWAY',
]);

const POLE_SLATE = '#3b3350';
const STEEL_DK = '#585e72';
const STEEL_LT = '#b8c0ce';
const IRON = '#272336';
const INK = '#1d1630';
const CREAM = '#fbf7f0';
const IVORY = '#fff5e4';
const WARM_LAMP = '#fff0cc';
const TEAL = '#19c9bd';

function normalizeDir(dir) {
  if (dir === -1 || dir === 'left' || dir === 'L' || dir === 'l') return 'left';
  return 'right';
}

export function oppositeDir(dir) {
  return normalizeDir(dir) === 'left' ? 'right' : 'left';
}

function normalizeLabel(label, dir) {
  const fallback = normalizeDir(dir) === 'left' ? 'BACK BAY' : 'CORAL BEACH';
  const raw = typeof label === 'string' && label.trim() ? label.trim() : fallback;
  return raw.replace(/\s+/g, ' ').toUpperCase();
}

function emptyGeometry() {
  const g = new THREE.BufferGeometry();
  for (const attr of ['position', 'normal', 'color']) {
    g.setAttribute(attr, new THREE.Float32BufferAttribute([], 3));
  }
  return g;
}

function piece(solid, neon, glows, anchors, extra = {}) {
  return {
    solid: solid.length ? merge(solid) : emptyGeometry(),
    neon: neon.length ? merge(neon) : emptyGeometry(),
    colliders: [],
    glows,
    anchors,
    ...extra,
  };
}

// Bolted steel wrap collar & twin cantilever straps clamped around an existing pole.
function addPoleClamp(parts, s, mountY, poleRadius, spanH, reachX) {
  const r = poleRadius + 0.014;
  const collarH = Math.min(0.28, spanH * 0.72);
  const strapOff = collarH * 0.4;
  parts.push(
    cyl(r, r, collarH, 8, 0, mountY, 0, POLE_SLATE),
    cyl(r + 0.011, r + 0.011, 0.03, 8, 0, mountY + strapOff, 0, STEEL_DK),
    cyl(r + 0.011, r + 0.011, 0.03, 8, 0, mountY - strapOff, 0, STEEL_DK),
    // Side clamping lug and twin cantilever arms reaching the blade spine
    box(0.056, collarH * 0.88, 0.088, s * (r + 0.018), mountY, 0, IRON),
    box(reachX, 0.04, 0.046, s * (r + reachX * 0.5), mountY + strapOff * 0.75, 0, STEEL_DK),
    box(reachX, 0.04, 0.046, s * (r + reachX * 0.5), mountY - strapOff * 0.75, 0, STEEL_DK),
    // Fastener bolt heads on both faces of the clamp lug
    box(0.022, 0.022, 0.104, s * (r + 0.024), mountY + strapOff * 0.75, 0, STEEL_LT),
    box(0.022, 0.022, 0.104, s * (r + 0.024), mountY - strapOff * 0.75, 0, STEEL_LT),
  );
}

// Angled V-chevron pointing in direction `s` (+1 right, -1 left) on a Z plane.
function addChevron(list, cx, cy, z, s, spanX, halfH, thick, depth, hex) {
  const len = Math.hypot(spanX, halfH) + thick * 0.35;
  const ang = Math.atan2(halfH, spanX);
  list.push(
    box(len, thick, depth, cx, cy + halfH * 0.5, z, hex, 0, 0, -s * ang),
    box(len, thick, depth, cx, cy - halfH * 0.5, z, hex, 0, 0, s * ang),
  );
}

// Angled Deco cream edge caps framing the pointed arrowhead prow.
function addProwEdges(parts, xBase, prowLen, halfH, depth, mountY, s, hex) {
  const tipHalf = halfH * 0.1;
  const drop = halfH - tipHalf;
  const len = Math.hypot(prowLen, drop) + 0.01;
  const ang = Math.atan2(drop, prowLen);
  const cx = s * (xBase + prowLen * 0.5);
  const cy = (halfH + tipHalf) * 0.5;
  parts.push(
    box(len, 0.026, depth, cx, mountY + cy, 0, hex, 0, 0, -s * ang),
    box(len, 0.026, depth, cx, mountY - cy, 0, hex, 0, 0, s * ang),
  );
}

// Stepped double-notch Art Deco tail shoulder (two crisp stepped recesses on top & bottom).
function addDoubleNotchTail(parts, x0, tailLen, halfH, depth, mountY, s) {
  const stepW = tailLen * 0.28;
  const xStep1 = x0 + stepW * 0.5;
  const xStep2 = x0 + tailLen * 0.54;
  const hCore = halfH * 1.16;
  const h1 = halfH * 1.54;
  const h2 = halfH * 1.82;
  parts.push(
    // Inner structural spine bridging the two stepped notches
    box(tailLen + 0.02, hCore, depth, s * (x0 + tailLen * 0.5), mountY, 0, INK),
    // First notch fin + cream edge cap
    box(stepW, h1, depth + 0.004, s * xStep1, mountY, 0, INK),
    box(stepW + 0.008, 0.022, depth + 0.012, s * xStep1, mountY + h1 * 0.5, 0, CREAM),
    box(stepW + 0.008, 0.022, depth + 0.012, s * xStep1, mountY - h1 * 0.5, 0, CREAM),
    // Second notch fin + cream edge cap
    box(stepW, h2, depth + 0.004, s * xStep2, mountY, 0, INK),
    box(stepW + 0.008, 0.022, depth + 0.012, s * xStep2, mountY + h2 * 0.5, 0, CREAM),
    box(stepW + 0.008, 0.022, depth + 0.012, s * xStep2, mountY - h2 * 0.5, 0, CREAM),
    // Teal accent collar bar separating the double-notch tail from the blade field
    box(0.032, halfH * 1.92, depth + 0.01, s * (x0 + tailLen - 0.01), mountY, 0, TEAL),
  );
}

// ===========================================================================
// 1. REUSABLE DOUBLE-NOTCH ARROW (standard decision marker & compact far-kerb mark)
// ===========================================================================
export function doubleNotchArrow(opts = {}) {
  const dir = normalizeDir(opts.dir ?? opts.direction);
  const s = dir === 'left' ? -1 : 1;
  const compact = !!opts.compact;
  const mountY = opts.mountY ?? WAYFINDING_ARROW_Y;
  const poleRadius = opts.poleRadius ?? WAYFINDING_POLE_RADIUS;
  const accent = opts.accent ?? opts.color ?? WAYFINDING_ACCENT;

  const bladeH = compact ? 0.26 : 0.36;
  const hh = bladeH * 0.5;
  const bladeD = compact ? 0.06 : 0.068;
  const rCollar = poleRadius + 0.014;
  const reachX = 0.065;
  const x0 = rCollar + reachX - 0.01;
  const tailLen = compact ? 0.14 : 0.2;
  const bodyLen = compact ? 0.2 : 0.3;
  const prowLen = compact ? 0.17 : 0.24;

  const xBody0 = x0 + tailLen;
  const xBody1 = xBody0 + bodyLen;
  const xTip = xBody1 + prowLen;

  const solid = [];
  const neon = [];

  addPoleClamp(solid, s, mountY, poleRadius, bladeH, reachX);
  addDoubleNotchTail(solid, x0, tailLen, hh, bladeD, mountY, s);

  // Main Art Deco arrow shaft with cream top/bottom cornice trim rails
  solid.push(
    box(bodyLen + 0.01, bladeH, bladeD, s * (xBody0 + bodyLen * 0.5), mountY, 0, INK),
    box(bodyLen + 0.02, 0.026, bladeD + 0.018, s * (xBody0 + bodyLen * 0.5), mountY + hh - 0.008, 0, CREAM),
    box(bodyLen + 0.02, 0.026, bladeD + 0.018, s * (xBody0 + bodyLen * 0.5), mountY - hh + 0.008, 0, CREAM),
    // Tapered pointed arrowhead prow
    shaped(prowLen, bladeH, bladeD, s * (xBody1 + prowLen * 0.5), mountY, 0, INK, (lx, ly, lz) => [
      lx,
      s * lx > 0 ? ly * 0.1 : ly,
      s * lx > 0 ? lz * 0.55 : lz,
    ]),
  );
  addProwEdges(solid, xBody1, prowLen, hh, bladeD + 0.014, mountY, s, CREAM);

  // Night-legible double-notch neon chevrons & edge pipes on BOTH front (+Z) and back (-Z) faces
  const zNeon = bladeD * 0.5 + 0.01;
  const chevSpan = compact ? 0.095 : 0.13;
  const chevHalfH = compact ? 0.088 : 0.125;
  const chevThick = compact ? 0.028 : 0.036;
  const xChev1 = xBody0 + bodyLen * 0.38;
  const xChev2 = xBody0 + bodyLen * 0.88;
  const xDot = xTip - prowLen * 0.34;
  for (const zSign of [-1, 1]) {
    const z = zSign * zNeon;
    addChevron(neon, s * xChev1, mountY, z, s, chevSpan, chevHalfH, chevThick, 0.016, accent);
    addChevron(neon, s * xChev2, mountY, z, s, chevSpan, chevHalfH, chevThick, 0.016, accent);
    // Crisp luminous tip diamond for immediate directional reading at night
    neon.push(
      box(compact ? 0.044 : 0.056, compact ? 0.044 : 0.056, 0.016, s * xDot, mountY, z, IVORY, 0, 0, PI * 0.25),
      box(bodyLen * 0.94, 0.02, 0.014, s * (xBody0 + bodyLen * 0.5), mountY + hh - 0.026, z, accent),
      box(bodyLen * 0.94, 0.02, 0.014, s * (xBody0 + bodyLen * 0.5), mountY - hh + 0.026, z, accent),
    );
  }

  const midX = (x0 + xTip) * 0.5;
  const glows = [[s * (xBody1 + prowLen * 0.25), mountY, 0, accent, compact ? 1.5 : 1.9, 0.05]];
  const anchors = {
    mount: [0, mountY, 0],
    tip: [s * xTip, mountY, 0],
    front: [s * midX, mountY, zNeon + 0.01],
    back: [s * midX, mountY, -(zNeon + 0.01)],
  };

  return piece(solid, neon, glows, anchors, {
    meta: { kind: compact ? 'doubleNotchMark' : 'doubleNotchArrow', dir, compact, accent, mountY, poleRadius },
  });
}

// ===========================================================================
// 2. REUSABLE ENGLISH DESTINATION PANEL (pole-mounted fingerpost + text face)
// ===========================================================================
export function destinationPanel(opts = {}) {
  const dir = normalizeDir(opts.dir ?? opts.direction);
  const s = dir === 'left' ? -1 : 1;
  const label = normalizeLabel(opts.label ?? opts.text, dir);
  const mountY = opts.mountY ?? WAYFINDING_MOUNT_Y;
  const poleRadius = opts.poleRadius ?? WAYFINDING_POLE_RADIUS;
  const accent = opts.accent ?? opts.color ?? WAYFINDING_ACCENT;

  const panelH = 0.48;
  const hh = panelH * 0.5;
  const panelD = 0.072;
  const rCollar = poleRadius + 0.014;
  const reachX = 0.07;
  const x0 = rCollar + reachX - 0.01;
  const tailLen = 0.14;
  const bodyLen = opts.width ?? 1.18;
  const prowLen = 0.24;

  const xBody0 = x0 + tailLen;
  const xBody1 = xBody0 + bodyLen;
  const xTip = xBody1 + prowLen;
  const bodyCx = xBody0 + bodyLen * 0.5;

  const solid = [];
  const neon = [];

  addPoleClamp(solid, s, mountY, poleRadius, panelH, reachX);
  addDoubleNotchTail(solid, x0, tailLen, hh, panelD, mountY, s);

  // Main English destination housing + overhanging coastal cream rain-hood visor lips
  solid.push(
    box(bodyLen + 0.01, panelH, panelD, s * bodyCx, mountY, 0, INK),
    box(bodyLen + 0.04, 0.032, panelD + 0.044, s * bodyCx, mountY + hh - 0.008, 0, CREAM),
    box(bodyLen + 0.04, 0.032, panelD + 0.034, s * bodyCx, mountY - hh + 0.008, 0, CREAM),
    // Recessed side trim bars flanking the text field
    box(0.026, panelH - 0.06, panelD + 0.016, s * (xBody0 + 0.013), mountY, 0, TEAL),
    box(0.026, panelH - 0.06, panelD + 0.016, s * (xBody1 - 0.013), mountY, 0, TEAL),
    // Pointed directional prow at the leading tip
    shaped(prowLen, panelH - 0.04, panelD, s * (xBody1 + prowLen * 0.5), mountY, 0, INK, (lx, ly, lz) => [
      lx,
      s * lx > 0 ? ly * 0.09 : ly,
      s * lx > 0 ? lz * 0.55 : lz,
    ]),
  );
  addProwEdges(solid, xBody1, prowLen, hh - 0.02, panelD + 0.014, mountY, s, CREAM);

  // Night-legible emissive frame, backlit hood strips & glowing double-notch tip on both faces
  const zNeon = panelD * 0.5 + 0.01;
  for (const zSign of [-1, 1]) {
    const z = zSign * zNeon;
    // Glowing pink top/bottom neon tubes framing the destination face
    neon.push(
      box(bodyLen - 0.04, 0.022, 0.014, s * bodyCx, mountY + hh - 0.03, z, accent),
      box(bodyLen - 0.04, 0.022, 0.014, s * bodyCx, mountY - hh + 0.03, z, accent),
      // Warm architectural hood-lamp strip tucked under the overhanging top visor lip
      box(bodyLen - 0.1, 0.016, 0.014, s * bodyCx, mountY + hh - 0.024, zSign * (panelD * 0.5 + 0.018), WARM_LAMP),
    );
    // Twin nested glowing double-notch chevrons embossed onto the pointed prow
    addChevron(neon, s * (xBody1 + 0.055), mountY, z, s, 0.09, 0.135, 0.028, 0.016, accent);
    addChevron(neon, s * (xBody1 + 0.135), mountY, z, s, 0.075, 0.095, 0.026, 0.016, IVORY);
  }

  // Face quad geometry sits cleanly proud of the housing (z = ±0.043 vs housing ±0.036)
  // so there is zero z-fighting at walking or far distance.
  const faceW = bodyLen - 0.06;
  const faceH = panelH - 0.12;
  const faceZ = panelD * 0.5 + 0.007;
  // Place the night halo over the pointed double-notch prow so the English lettering stays razor-sharp.
  const glows = [[s * (xBody1 + prowLen * 0.35), mountY, 0, accent, 2.0, 0.05]];
  const anchors = {
    mount: [0, mountY, 0],
    tip: [s * xTip, mountY, 0],
    frontFace: [s * bodyCx, mountY, faceZ],
    backFace: [s * bodyCx, mountY, -faceZ],
  };

  return piece(solid, neon, glows, anchors, {
    panel: {
      label,
      dir,
      accent,
      width: faceW,
      height: faceH,
      cx: s * bodyCx,
      cy: mountY,
      faceZ,
    },
    meta: { kind: 'destinationPanel', dir, label, accent, mountY, poleRadius },
  });
}

// Convenience directional presets for T-073 placement and the model lab
export const doubleNotchArrowRight = (opts = {}) => doubleNotchArrow({ ...opts, dir: 'right' });
export const doubleNotchArrowLeft = (opts = {}) => doubleNotchArrow({ ...opts, dir: 'left' });
export const doubleNotchMarkRight = (opts = {}) => doubleNotchArrow({ ...opts, dir: 'right', compact: true });
export const doubleNotchMarkLeft = (opts = {}) => doubleNotchArrow({ ...opts, dir: 'left', compact: true });
export const destinationPanelRight = (opts = {}) =>
  destinationPanel({ label: 'CORAL BEACH', ...opts, dir: 'right' });
export const destinationPanelLeft = (opts = {}) =>
  destinationPanel({ label: 'BACK BAY', ...opts, dir: 'left' });

// ===========================================================================
// 3. PROCEDURAL ENGLISH SIGN ATLAS & BATCHED FACE MESH (zero external assets)
// ===========================================================================
const CELL_W = 512;
const CELL_H = 160;
const ATLAS_COLS = 2;

function cellUv(index, rows) {
  const col = index % ATLAS_COLS;
  const row = Math.floor(index / ATLAS_COLS);
  const u0 = col / ATLAS_COLS;
  const u1 = (col + 1) / ATLAS_COLS;
  const v1 = 1 - row / rows;
  const v0 = 1 - (row + 1) / rows;
  return [u0, v1, u1, v0];
}

function drawCanvasChevron(ctx, cx, cy, dirSign, w, h, lineWidth, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - dirSign * w * 0.5, cy - h * 0.5);
  ctx.lineTo(cx + dirSign * w * 0.5, cy);
  ctx.lineTo(cx - dirSign * w * 0.5, cy + h * 0.5);
  ctx.stroke();
}

/**
 * Paint a procedural 2D canvas atlas of high-contrast English wayfinding faces.
 * Each entry is `{ label, dir, accent }` (or a plain English string).
 * Returns `{ canvas, rows, cells }` where `cells[i]` is `[u0, v1, u1, v0]`.
 */
export function paintWayfindingAtlas(entries = [], opts = {}) {
  const list = entries.length ? entries : [{ label: 'CORAL BEACH', dir: 'right', accent: WAYFINDING_ACCENT }];
  const scale = opts.scale ?? 1;
  const rows = Math.max(1, Math.ceil(list.length / ATLAS_COLS));
  const cv = document.createElement('canvas');
  cv.width = Math.round(CELL_W * ATLAS_COLS * scale);
  cv.height = Math.round(CELL_H * rows * scale);
  const g = cv.getContext('2d');
  g.scale(scale, scale);

  g.fillStyle = '#140e24';
  g.fillRect(0, 0, CELL_W * ATLAS_COLS, CELL_H * rows);

  const cells = [];
  list.forEach((raw, i) => {
    const entry = typeof raw === 'string'
      ? { label: raw, dir: 'right', accent: WAYFINDING_ACCENT }
      : {
          label: normalizeLabel(raw.label, raw.dir),
          dir: normalizeDir(raw.dir),
          accent: raw.accent || WAYFINDING_ACCENT,
        };
    const ox = (i % ATLAS_COLS) * CELL_W;
    const oy = Math.floor(i / ATLAS_COLS) * CELL_H;
    const s = entry.dir === 'left' ? -1 : 1;

    g.save();
    g.beginPath();
    g.rect(ox, oy, CELL_W, CELL_H);
    g.clip();
    g.translate(ox, oy);

    // Rich dark plum-indigo enamel backdrop so ivory text pops at noon and at 22:00
    const bg = g.createLinearGradient(0, 0, 0, CELL_H);
    bg.addColorStop(0, '#231942');
    bg.addColorStop(0.5, '#17102c');
    bg.addColorStop(1, '#120c22');
    g.fillStyle = bg;
    g.fillRect(0, 0, CELL_W, CELL_H);

    // Glowing Deco inner rule & corner accents
    g.strokeStyle = entry.accent;
    g.lineWidth = 4;
    g.strokeRect(8, 8, CELL_W - 16, CELL_H - 16);
    g.fillStyle = TEAL;
    g.fillRect(8, 8, 18, 6);
    g.fillRect(CELL_W - 26, 8, 18, 6);
    g.fillRect(8, CELL_H - 14, 18, 6);
    g.fillRect(CELL_W - 26, CELL_H - 14, 18, 6);

    // Leading-edge glowing directional arrow + tail-edge double-notch city emblem
    const arrowX = s > 0 ? CELL_W - 56 : 56;
    const emblemX = s > 0 ? 52 : CELL_W - 52;

    g.shadowColor = entry.accent;
    g.shadowBlur = 10;
    // Tail double-notch mark (two tight nested chevrons echoing the city symbol)
    drawCanvasChevron(g, emblemX - s * 10, CELL_H * 0.5, s, 20, 44, 7, entry.accent);
    drawCanvasChevron(g, emblemX + s * 10, CELL_H * 0.5, s, 20, 44, 7, entry.accent);

    // Leading directional arrow (bold double-stroke chevron pointing to the physical prow)
    drawCanvasChevron(g, arrowX - s * 8, CELL_H * 0.5, s, 26, 56, 9, entry.accent);
    drawCanvasChevron(g, arrowX + s * 6, CELL_H * 0.5, s, 24, 52, 6, '#fffaf0');

    // English uppercase destination text (always left-to-right, auto-fitted inside the safe zone)
    const maxW = CELL_W - 196;
    let px = 62;
    const fontTpl = '800 %px "Arial Narrow", "Trebuchet MS", "Segoe UI", sans-serif';
    g.font = fontTpl.replace('%', px);
    const measured = g.measureText(entry.label).width;
    if (measured > maxW) {
      px = Math.max(28, Math.floor((px * maxW) / measured));
      g.font = fontTpl.replace('%', px);
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.shadowColor = entry.accent;
    g.shadowBlur = 10;
    g.lineWidth = 6;
    g.strokeStyle = '#0c081a';
    g.strokeText(entry.label, CELL_W * 0.5, CELL_H * 0.52);
    g.shadowBlur = 4;
    g.fillStyle = '#fffaf0';
    g.fillText(entry.label, CELL_W * 0.5, CELL_H * 0.52);

    g.restore();
    cells.push(cellUv(i, rows));
  });

  return { canvas: cv, rows, cells };
}

/**
 * Build one UV-mapped non-indexed quad for either the `'front'` (+Z) or
 * `'back'` (-Z) face of a `destinationPanel()` piece. Works in both Node and browser.
 */
export function wayfindingFaceQuad(panel, cell, { x = 0, y = 0, z = 0, yaw = 0, face = 'front' } = {}) {
  const isBack = face === 'back';
  const g = new THREE.PlaneGeometry(panel.width, panel.height).toNonIndexed();
  const uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) {
    uv.setXY(
      k,
      cell[0] + uv.getX(k) * (cell[2] - cell[0]),
      cell[3] + uv.getY(k) * (cell[1] - cell[3]),
    );
  }
  if (isBack) g.rotateY(PI);
  const fz = panel.faceZ ?? panel.z ?? 0.043;
  g.translate(panel.cx, panel.cy, isBack ? -fz : fz);
  if (yaw) g.rotateY(yaw);
  if (x || y || z) g.translate(x, y, z);
  return g;
}

/**
 * Shared emissive-capable material for wayfinding destination faces.
 * Stays sunlit and readable by day and boosts emissively via `nightU` at night.
 */
export function wayfindingFaceMaterial(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshLambertMaterial({ map: tex });
  mat.customProgramCacheKey = () => 'wayfinding-panel-face';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = nightU;
    sh.fragmentShader =
      'uniform float uNight;\n' +
      sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * (0.42 + 0.78 * uNight);',
      );
  };
  return { material: mat, texture: tex };
}

/**
 * Build ONE batched Mesh containing the front & back English text faces for any
 * list of placed `destinationPanel()` descriptors:
 * `placements`: array of `{ panel, x?, y?, z?, yaw?, doubleSided? }`.
 *
 * On the front (+Z) face the painted arrow matches `panel.dir`; on the back (-Z)
 * face the painted arrow flips to `oppositeDir(panel.dir)` so both sides read
 * left-to-right English while pointing toward the same physical arrowhead tip.
 */
export function wayfindingTextMesh(placements, opts = {}) {
  if (!placements || !placements.length) return null;
  const entries = [];
  const keyToIdx = new Map();
  const faceJobs = [];

  const intern = (label, dir, accent) => {
    const k = `${label}|${dir}|${accent}`;
    let idx = keyToIdx.get(k);
    if (idx === undefined) {
      idx = entries.length;
      keyToIdx.set(k, idx);
      entries.push({ label, dir, accent });
    }
    return idx;
  };

  for (const item of placements) {
    const wrapped = item && typeof item === 'object' && 'panel' in item;
    const p = wrapped ? item.panel : item;
    const x = wrapped ? (item.x ?? 0) : 0;
    const y = wrapped ? (item.y ?? 0) : 0;
    const z = wrapped ? (item.z ?? 0) : 0;
    const yaw = wrapped ? (item.yaw ?? 0) : 0;
    const doubleSided = wrapped ? item.doubleSided !== false : true;

    const frontIdx = intern(p.label, p.dir, p.accent);
    faceJobs.push({ p, idx: frontIdx, x, y, z, yaw, face: 'front' });
    if (doubleSided) {
      const backIdx = intern(p.label, oppositeDir(p.dir), p.accent);
      faceJobs.push({ p, idx: backIdx, x, y, z, yaw, face: 'back' });
    }
  }

  const atlas = paintWayfindingAtlas(entries, opts);
  const quads = faceJobs.map((job) =>
    wayfindingFaceQuad(job.p, atlas.cells[job.idx], {
      x: job.x, y: job.y, z: job.z, yaw: job.yaw, face: job.face,
    }),
  );
  const geometry = merge(quads);
  const { material, texture } = wayfindingFaceMaterial(atlas.canvas);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData.wayfindingFace = true;
  return {
    mesh,
    geometry,
    material,
    texture,
    entries,
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
