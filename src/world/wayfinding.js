// D-008 phase 1. Keep both directions of the walk on the west-side zebra crossings.
import * as THREE from 'three';
import { cyl, PI } from '../core/util.js';
import { texScale } from '../core/quality.js';
import { BEACH_ZONES } from './beach.js';
import { DOORS, ROAD_RECTS, ROADS, footprint, inJunction } from './layout.js';
import { destinationPanel, doubleNotchArrow, wayfindingTextMesh, WAYFINDING_STACK_STEP } from './wayfindingModels.js';

const BEACH = 'CORAL BEACH', BAY = 'BACK BAY';
const POST_RADIUS = 0.09;
const PANEL_Y = 3.23; // Clears a signal's pedestrian head, with room below the traffic lights.
const MARK_Y = PANEL_Y + WAYFINDING_STACK_STEP;

const panel = (label, yaw, mountY = PANEL_Y, width = 1.18) => ({ label, yaw, mountY, width });
const mark = (yaw, mountY = MARK_Y, scale = 1) => ({ yaw, mountY, scale });

function routeSites(walks) {
  const sites = [
    { id: 'return-west', x: -92.4, z: -140.9, host: 'lantern', blades: [mark(-PI / 6, 2.76)] },
    { id: 'return-centre', x: -7.6, z: -140.9, host: 'lantern', blades: [
      // Show the full arrow broadside to the rear walk. Keep the return panel above it.
      mark(-5 * PI / 12, 2.98, 1.85),
      panel(BAY, PI, 3.3),
    ] },
  ];
  for (const [id, { z, w }, nearX, nearZ, nearHost] of [
    ['back-2', ROADS.back2, -8, -78.8, 'post'],
    ['back-1', ROADS.back1, -7.3, -14.2, 'mast'],
    ['lumina', ROADS.blvd, -7.3, 39.2, 'mast'],
  ]) {
    sites.push(
      { id: `${id}-north`, x: nearX, z: nearZ, host: nearHost,
        blades: [panel(BEACH, -2 * PI / 3), mark(2 * PI / 3)] },
      // The shorter blade stays behind the kerb while pointing up the west zebra.
      { id: `${id}-south`, x: -11, z: z + w / 2 + 1.3, host: 'mast',
        blades: [
          // At Back Avenue 2 the lamp is only one metre east of the mast.
          panel(BAY, PI * (id === 'back-2' ? 0.77 : 0.23), PANEL_Y, 0.88),
          mark(id === 'lumina' ? -2 * PI / 3 : -PI / 3),
        ] },
    );
  }
  for (const [i, walk] of walks.entries()) {
    const central = walk.x === -15;
    const blades = [panel(BEACH, -2 * PI / 3)];
    if (central) blades.push(panel(BAY, PI / 3, MARK_Y));
    sites.push({ id: `boardwalk-${i + 1}`, x: walk.x + 2.5, z: walk.z0 - 1.75, host: 'post', blades });
    if (central) {
      // The original walk-end light pools around this edge of the sand.
      sites.push({ id: 'beach-return', x: walk.x + 3.1, z: walk.z1 - 1, host: 'post',
        blades: [panel(BAY, 2 * PI / 3)] });
    }
  }
  return sites;
}

const overlaps = (a, b, gap) => a.x1 + gap > b.x0 && a.x0 - gap < b.x1
  && a.z1 + gap > b.z0 && a.z0 - gap < b.z1;
const distance = (a, x, z) => Math.hypot(Math.max(a.x0 - x, x - a.x1, 0), Math.max(a.z0 - z, z - a.z1, 0));

function blockage(L, bounds, support) {
  if (ROAD_RECTS.some(r => overlaps(bounds, r, 0.25))) return 'road';
  if (L.solids.some(s => s.h + 0.1 > bounds.y0 && overlaps(bounds, s, 0.35))) return 'wall';
  if (DOORS.some(d => distance(bounds, d.x, d.z) < 3)
    || [...Object.values(L.venues), ...Object.values(L.places)].some(d => distance(bounds, d.x, d.z) < 2.5)) return 'door';
  if (L.props.cols.some(c => c !== support && !c.off && c.h > bounds.y0 && (c.y0 || 0) < bounds.y1
    && (c.c ? distance(bounds, c.x, c.z) < c.r + 0.15 : overlaps(bounds, c, 0.15)))) return 'prop';
  if (bounds.y0 === 0 && L.loose.some(p => distance(bounds, p.hx, p.hz) < (p.r || 0.4) + 0.25)) return 'loose prop';
  if (BEACH_ZONES.some(zone => overlaps(bounds, zone, 0.15))) return 'beach clearance';
  return null;
}

export function addWayfinding(L, solid, neon, glows) {
  const faces = [];
  L.wayfinding = [];
  for (const { blades, ...site } of routeSites(L.beach.walks)) {
    const { x, z, host } = site;
    const support = host === 'lantern' && L.props.cols.find(c => c.tag === 'northEdge:lantern'
      && Math.abs((c.x0 + c.x1) / 2 - x) < 0.01 && Math.abs((c.z0 + c.z1) / 2 - z) < 0.01);
    const parts = blades.map(({ yaw, label, mountY, width, scale = 1 }) => {
      const opts = { label, mountY: mountY / scale, width, compact: scale === 1,
        poleRadius: host === 'post' ? POST_RADIUS : undefined };
      const piece = label ? destinationPanel(opts) : doubleNotchArrow(opts);
      const bounds = new THREE.Box3();
      for (const geo of [piece.solid, piece.neon]) {
        geo.scale(scale, scale, 1).rotateY(yaw).translate(x, 0, z);
        geo.computeBoundingBox();
        bounds.union(geo.boundingBox);
      }
      const [tx, ty, tz] = piece.anchors.tip;
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const tip = [x + c * tx * scale + s * tz, ty * scale, z - s * tx * scale + c * tz];
      return { piece, yaw, scale, label, tip, bounds: {
        x0: bounds.min.x, x1: bounds.max.x, y0: bounds.min.y, y1: bounds.max.y,
        z0: bounds.min.z, z1: bounds.max.z,
      } };
    });
    const top = Math.max(...blades.map(b => b.mountY)) + 0.2;
    const post = host === 'post' ? { x0: x - POST_RADIUS, x1: x + POST_RADIUS,
      z0: z - POST_RADIUS, z1: z + POST_RADIUS, y0: 0, y1: top } : null;
    const blocked = (host === 'lantern' && !support ? 'missing lantern' : null)
      || (post && inJunction(x, z, POST_RADIUS + 0.35) ? 'junction' : null)
      || (post && blockage(L, post, support)) || parts.map(p => blockage(L, p.bounds, support)).find(Boolean);
    L.wayfinding.push({ ...site, post, blocked: blocked || null, blades: parts.map(({ label, tip, bounds }) => ({ label, tip, bounds })) });
    if (blocked) {
      for (const { piece } of parts) { piece.solid.dispose(); piece.neon.dispose(); }
      continue;
    }
    if (post) {
      solid.push(cyl(POST_RADIUS, POST_RADIUS, top, 8, x, top / 2, z, '#3b3350'));
      L.props.circle(x, z, POST_RADIUS, top).tag = 'wayfinding post';
      footprint('wayfinding post', x, z, POST_RADIUS);
    }
    for (const { piece, yaw, scale } of parts) {
      solid.push(piece.solid);
      neon.push(piece.neon);
      if (piece.panel) faces.push({ panel: piece.panel, x, z, yaw });
      const c = Math.cos(yaw), s = Math.sin(yaw);
      // These small glows use the shared sprite batch. The existing lamps supply the ground spill.
      for (const [gx, gy, gz, color, size, alpha] of piece.glows) {
        glows.push([x + c * gx * scale + s * gz, gy * scale, z - s * gx * scale + c * gz, color, size, alpha]);
      }
    }
  }
  return faces;
}

export function wayfindingFaces(placements) {
  return wayfindingTextMesh(placements, { scale: texScale() })?.mesh;
}
