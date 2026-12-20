// LC3 kits use the usual room camera, collision, lighting and eviction.
import * as THREE from 'three';
import { merge, PI, timeU } from '../core/util.js';
import {
  LIFE_ROOM_CAPS, LIFE_SCALE, sunburstRoom, spinwashRoom, mirabelRoom,
  lifeBoardsMesh, openClosedSign, openClosedTextMesh,
} from '../world/lifeModels.js';
import { cityWeek } from './cityWeek.js';
import { lifeActivity, lifeNotice } from './lifeLines.js';

const kits = { sunburst: sunburstRoom, spinwash: spinwashRoom, mirabel: mirabelRoom };
export const sunburstClose = LIFE_ROOM_CAPS.sunburst.hours[1];
export const sunburstClerk = { skin: '#c98d62', top: '#228981', legs: '#23354b', hair: '#34252e' };
export const sunburstCustomer = { skin: '#a56b51', top: '#ef8f53', legs: '#405687', hair: '#34252e' };

export function lifeDoorOpen(key, hour) {
  const [start, end] = LIFE_ROOM_CAPS[key].hours;
  return hour >= start && hour < end;
}

export function lifeDoorLine(game, place) {
  return lifeActivity(place.key, {
    wet: game.env.w.rain > 0.30,
    closed: !lifeDoorOpen(place.key, game.env.tod),
  });
}

export function lifeDoorSigns(places) {
  const sign = openClosedSign({ mountY: 0 });
  const body = merge([sign.solid, sign.neon]);
  const material = new THREE.MeshBasicMaterial({ vertexColors: true });
  const face = openClosedTextMesh([sign.panel]).mesh;
  for (const place of places) {
    const { x, z, yaw } = place.lifeDoor;
    const g = place.sign = new THREE.Group();
    g.add(new THREE.Mesh(body, material), face.clone());
    g.position.set(x + place.nx * 0.13 - place.nz * 0.62, LIFE_SCALE.signMountY,
      z + place.nz * 0.13 + place.nx * 0.62);
    g.rotation.y = yaw;
    place.mark.parent.add(g);
  }
}

export function buildLifeRoom(room, place) {
  const { solid, neon, boards, props, cast, ...kit } = kits[place.key]();
  Object.assign(room, kit, { geo: [solid, neon], cast: { [place.key]: cast.CLERK } });
  // Baked counter lighting leaves room for the guest and the produce display
  // within the market room's draw budget.
  if (place.key === 'sunburst') { room.pools = []; room.hiPools = []; }
  const board = lifeBoardsMesh(boards, { unlit: true });
  room.extras.push(board.mesh);
  room.activityProps = {};
  for (const [id, prop] of Object.entries(props)) {
    const mesh = room.activityProps[id] = new THREE.Mesh(prop.geometry, room.mat);
    mesh.position.set(...prop.at);
    mesh.visible = id === 'spinDrum';
    room.extras.push(mesh);
  }
  const clerk = cast.CLERK;
  for (const u of room.uses) {
    u.clerk = place.key;
    if (u.kind.endsWith('_board')) u.look = (kit.anchors.noticeBoard || kit.anchors.noticeEasel).filter((_, i) => i !== 1);
    if (u.kind === 'spinwash_washer') u.look = [0, kit.anchors.heroWasher[2]];
    if (u.kind === 'sunburst_crates') u.look = [-3.6, 0.85];
    if (u.look) u.cam = [0, 2, 1.25];
  }
  if (place.key === 'sunburst') room.cast.sunburstGuest = [1.7, -0.65, -2.5];
  room.idle = (t, dt, still) => {
    const visit = room.lifeVisit;
    const drum = room.activityProps.spinDrum;
    if (!still && drum && visit?.washing) drum.rotation.z -= dt * 5;
    if (room.npc.sunburstGuest) {
      const served = room.game.traffic.services.arrival('customer');
      room.npc.sunburstGuest.g.visible = !!served && served.day === room.game.env.day &&
        room.game.env.tod >= served.hour && room.game.env.tod < served.hour + 0.5;
    }
    const n = room.npc[place.key];
    if (n) {
      n.talking = !!visit && t < visit.reacting;
      n.armL.rotation.x = n.talking && !still ? -0.85 + 0.22 * Math.sin(t * 7) : 0;
      n.g.rotation.y = clerk[2];
    }
  };
}

export function beginLifeVisit(game, place) {
  const room = place.room;
  room.lifeVisit = {
    activity: lifeActivity(place.key, { wet: game.env.w.rain > 0.30 }),
    solved: false, washing: false, reacting: 0, menus: new Map(),
  };
  for (const [id, mesh] of Object.entries(room.activityProps)) {
    mesh.visible = id === 'spinDrum';
    mesh.rotation.z = 0;
  }
}

const noticeHours = row => `${String(row.start).padStart(2, '0')}:00–${String(row.end).padStart(2, '0')}:00`;
const noticeText = (row, wet, closed) => {
  const line = lifeNotice(row.id, { wet, closed });
  return { name: line.name, note: `${noticeHours(row)} · ${line.text}` };
};

export function lifeRoomMenu(game, kind) {
  const room = game.inside?.room, visit = room?.lifeVisit;
  if (!visit) return null;
  if (visit.menus.has(kind)) return visit.menus.get(kind);
  if (!room.uses.some(u => u.kind === kind)) return null;
  const { activity } = visit;
  const title = activity.name, wet = game.env.w.rain > 0.30;
  const clock = cityWeek(game.env);
  const today = noticeText(clock.today, wet, clock.hour >= clock.today.end);
  const tomorrow = noticeText(clock.tomorrow, wet, false);
  if (kind.endsWith('_board')) {
    const board = {
      title, label: 'READ', greet: () => '',
      items: () => [{ ...today, tag: 'TODAY' }, { ...tomorrow, tag: 'TOMORROW' }],
      pick: item => item.note,
    };
    visit.menus.set(kind, board);
    return board;
  }
  const tip = activity.tip === 'today' ? today : activity.tip === 'next'
    ? (clock.hour < clock.today.end ? today : tomorrow) : null;
  const success = tip ? `${activity.passed} ${tip.name} · ${tip.note}` : activity.passed;
  const choices = activity.choices.map(choice => ({ id: choice.id, name: choice.label, note: '' }));
  const menu = {
    title, label: 'MATCH',
    open() { if (room.activityProps.spinDrum && !visit.solved) visit.washing = true; },
    greet: () => visit.solved ? success : activity.text,
    items: () => choices,
    pick(item) {
      if (visit.solved) return success;
      const correct = item.id === activity.answer;
      game.audio.blip(correct);
      visit.reacting = timeU.value + 2.2;
      if (!correct) return activity.why;
      visit.solved = true;
      visit.washing = false;
      for (const mesh of Object.values(room.activityProps)) mesh.visible = true;
      return success;
    },
  };
  visit.menus.set(kind, menu);
  return menu;
}

export function updateLifeSign(place, open) {
  place.sign.rotation.y = place.lifeDoor.yaw + (open ? 0 : PI);
}
