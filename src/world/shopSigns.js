// Shared destinations for the street signs, map markers and nearest-shop routes.
import * as THREE from 'three';
import { box, merge, PI, VIEW } from '../core/util.js';
import { boards, P } from '../game/dress.js';
import { RENTAL_SITES, rentalLabel, siteType, siteFee } from '../vehicles/boatmodels.js';
import { KIOSK, KIOSK_SPOT } from './beach.js';
import { CANDY, CANDY_SPOT } from './pier.js';
import { footBox } from './layout.js';

const TYPES = {
  sparks: { color: '#63eaff', glyph: '✷' },
  clothes: { color: '#ffb166', glyph: 'T' },
  food: { color: '#ffe178', glyph: 'F' },
  sale: { color: '#9de4ff', glyph: '⌂' },
  rental: { color: '#7ffbd8', glyph: '⚓' },
};

const SIGN_DETAIL_RANGE = 350;

export function buildShopSigns(L, scene) {
  const sites = [];
  function add(key, type, name, at, sign, lines, extra) {
    sites.push({ key, type, name, x: at.x, z: at.z, ...TYPES[type], sign: { ...sign, lines }, ...extra });
  }
  function facade(key, type, lines, ahead = 1.35) {
    const p = L.places[key] || L.venues[key];
    const door = p.up ? L.venues[p.up] : p;
    const { nx = 0, nz = 1, out = 5.2 } = door;
    // Put the lettering over the public entrance and in front of the older fascia.
    add(key, type, p.name, door, {
      x: door.x - nx * (out - ahead), z: door.z - nz * (out - ahead),
      y: 5.75, yaw: Math.atan2(nx, nz), w: 5.4, h: 3.1,
    }, lines);
  }
  facade('arms', 'sparks', ['FIREWORKS', 'TOY BLASTERS']);
  facade('wear', 'clothes', ['CLOTHES']);
  facade('boutique', 'clothes', ['CLOTHES', 'UPSTAIRS'], 4.35); // In front of the projecting glass atrium.
  facade('mart', 'food', ['FOOD']);
  facade('diner', 'food', ['DINER']);
  facade('realty', 'sale', ['HOMES', 'FOR SALE']);
  facade('estates', 'sale', ['HOMES', 'FOR SALE']);
  add('kiosk', 'food', KIOSK.name, KIOSK_SPOT, {
    x: KIOSK.x, z: KIOSK.z + 1.96, y: 4.25, yaw: 0, w: 3.8, h: 2.7, post: 2.6,
  }, ['FOOD']);
  add('candy', 'food', 'SUGAR TIDE CANDY', CANDY_SPOT, {
    x: CANDY.x - 1.4, z: CANDY.z, y: 4.6, yaw: -PI / 2, w: 3.35, h: 2.7, post: 2.8,
  }, ['CANDY']);

  for (const s of RENTAL_SITES) {
    const kind = siteType(s);
    const craft = kind === 'airboat' ? 'AIRBOAT' : kind === 'kayak' ? 'KAYAK' : 'WATER SCOOTER';
    const side = s.id === 'old' || s.id === 'marina' ? 1 : -1;
    const anchor = s.stand || { x: s.ring.x + 0.55, z: s.ring.z + 0.2 };
    add(s.id, 'rental', rentalLabel(s), s.ring, {
      ...anchor, y: s.built ? 4.45 : 4.15, yaw: side * PI / 2,
      w: 3.3, h: 2.8, post: s.stand ? (s.built ? 2.6 : 2.15) : 0.5,
    }, [craft, 'RENTALS'], { fee: siteFee(s) });
  }

  const faces = boards(1024), frames = [], bounds = [];
  for (const { sign: { x, y, z, w, h, yaw, post, lines }, color } of sites) {
    const firstFrame = frames.length;
    const nx = Math.sin(yaw), nz = Math.cos(yaw);
    const paint = (c, W, H) => {
      P.fill(c, W, H, '#19132e');
      P.frame(c, W, H, color, 3);
      lines.forEach((line, i) => P.text(c, line, W / 2, H * (lines.length === 1 ? 0.5 : 0.30 + i * 0.39),
        H * (lines.length === 1 ? 0.56 : 0.40), i ? '#fff4e4' : color, { max: W * 0.92 }));
    };
    // Dock signs are read both from the walkway and from the water.
    faces.add(w, h, x + nx * 0.10, y, z + nz * 0.10, yaw, paint, 40);
    if (post !== undefined) faces.add(w, h, x - nx * 0.10, y, z - nz * 0.10, yaw + PI, paint, 40);
    frames.push(box(w + 0.10, h + 0.10, 0.18, x, y, z, color, 0, yaw));
    if (post !== undefined) {
      const top = y - h / 2;
      if (top > post) frames.push(box(0.14, top - post + 0.08, 0.14, x, (top + post) / 2, z, '#37304a'));
      if (post < 1) footBox('shop sign post', x - 0.07, x + 0.07, z - 0.07, z + 0.07);
    } else {
      // A return across the fascia lets travellers read the sign along the street.
      const bx = x + nz * (w / 2 - 0.20), bz = z - nx * (w / 2 - 0.20);
      for (const side of [-1, 1]) {
        faces.add(2.7, h, bx + nz * 0.10 * side, y, bz - nx * 0.10 * side,
          yaw + side * PI / 2, paint, 40);
      }
      frames.push(box(2.8, h + 0.10, 0.18, bx, y, bz, color, 0, yaw + PI / 2));
    }
    const boundsAtSign = new THREE.Box3();
    for (let i = firstFrame; i < frames.length; i++) {
      frames[i].computeBoundingBox();
      boundsAtSign.union(frames[i].boundingBox);
    }
    // Lettering sits 1 cm in front of the frame. Include it in the frustum test.
    bounds.push(boundsAtSign.expandByScalar(0.02));
  }
  const panels = faces.mesh();
  panels.name = 'shop-sign-faces';
  panels.material.transparent = false;
  panels.material.toneMapped = false;
  const backing = new THREE.Mesh(merge(frames), new THREE.MeshBasicMaterial({ vertexColors: true }));
  backing.name = 'shop-sign-frames';
  const signs = new THREE.Group();
  signs.add(panels, backing);
  scene.add(signs);

  // The island-wide batches can intersect the frustum even when every sign is
  // off screen or beyond street detail range. Keep both batches intact when needed.
  const frustum = new THREE.Frustum(), projection = new THREE.Matrix4(), eye = new THREE.Vector3();
  const beforeRender = scene.onBeforeRender;
  scene.onBeforeRender = function (renderer, world, camera, target) {
    beforeRender.call(this, renderer, world, camera, target);
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    eye.setFromMatrixPosition(camera.matrixWorld);
    const range = SIGN_DETAIL_RANGE * VIEW.far;
    signs.visible = bounds.some(b => frustum.intersectsBox(b) && b.distanceToPoint(eye) <= range);
  };
  return sites;
}
