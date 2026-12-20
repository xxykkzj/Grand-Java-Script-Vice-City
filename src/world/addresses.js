import { TIDEWELL_REGION } from './tidewell.js';

// D-008 §3 address data. Coordinates are metres, x east and z south.
// Bounds are inclusive search boxes in [xMin, xMax, zMin, zMax] order.
// Map anchors label addresses. Surface masks and reachable entrances belong to the resolver and routing.

export const WORLD_BOUNDS = Object.freeze([-2000, 2000, -1600, 1200]);

function address(id, name, aliasZh, bounds, anchor, links, aliases = []) {
  return Object.freeze({
    id, name, aliasZh, ...links,
    aliases: Object.freeze([aliasZh, ...aliases]),
    bounds: Object.freeze(bounds),
    map: Object.freeze({ anchor: Object.freeze(anchor) }),
  });
}

// District keys are the join with T-054. IDs are the atlas keys and survive name changes.
const districtRows = [
  ['O', 'old', 'Crown', 'Old Town', '老城区', [-482, 303, -150, 253], [0, -100]],
  ['K', 'key', 'Crown', 'Solano Key', '索拉诺岛', [-1080, -480, -150, 239], [-780, -40]],
  ['P', 'palisade', 'Crown', 'Palisade Heights', '崖岸高地', [297, 832, -162, 182], [640, -12], ['Palisade 高地']],
  ['S', 'park', 'Reeds', 'Sawgrass Key', '锯草岛', [-1080, -740, 147, 537], [-910, 430], ['Sawgrass Key National Park', 'Sawgrass Key 国家公园']],
  ['L', 'lantern', 'Reeds', 'Lantern Causeway', '灯湾长堤', [-900, 530, 120, 465], [-214, 437], ['Lantern 跨海堤道']],
];

export const DISTRICTS = Object.freeze([...districtRows.map(
  ([id, district, region, name, aliasZh, bounds, anchor, aliases]) =>
    address(id, name, aliasZh, bounds, anchor, { parentId: region, region, district, phase: 1 }, aliases)
), TIDEWELL_REGION]);

const regionRows = [
  ['Crown', 'City Crescent', '城湾月牙带', [-390, -95]],
  ['Reeds', 'Reed Passage', '芦荡水廊', [-715, 425]],
];

export const REGIONS = Object.freeze(regionRows.map(([id, name, aliasZh, anchor]) => {
  const members = DISTRICTS.filter(district => district.region === id).map(district => district.bounds);
  const bounds = [
    Math.min(...members.map(box => box[0])), Math.max(...members.map(box => box[1])),
    Math.min(...members.map(box => box[2])), Math.max(...members.map(box => box[3])),
  ];
  return address(id, name, aliasZh, bounds, anchor, { parentId: null, phase: 1 });
}));

const neighbourhoodRows = {
  old: [
    ['O1', 'Back Bay', '后湾', [-300, 300, -150, -62], [-50, -136]],
    ['O2', 'Midtown', '中城区', [-300, 300, -62, 4], [-150, -36]],
    ['O3', 'Deco Row', '装饰艺术街', [-300, 300, 4, 44], [-150, 22]],
    ['O4', 'Lumina Boulevard', '流光大道', [-300, 300, 44, 62], [-150, 53], ['Lumina 大道']],
    ['O5', 'The Promenade', '海滨步道', [-300, 300, 62, 78], [-150, 70]],
    ['O6', 'Coral Beach', '珊瑚海滩', [-300, 300, 78, 150], [-60, 118]],
    ['O7', 'Driftwood Pier', '浮木栈桥', [31, 49, 150, 253], [40, 200]],
    ['O8', 'Starlight Pier', '星光栈桥', [247, 297, 103, 217], [272, 125]],
    ['O9', 'Halcyon Causeway', '晴湾跨海堤道', [-482, -298, 42, 64], [-390, 53], ['Halcyon 跨海堤道']],
  ],
  key: [
    ['K1', 'Moonlite', '月光旅馆区', [-1080, -1000, -150, -52], [-1042, -96], ['Moonlite 旅馆区']],
    ['K2', 'Sunbowl', '日轮体育场', [-1000, -706, -150, -52], [-790, -100], ['Sunbowl 体育场']],
    ['K3', 'Glasswater', '琉璃湾商区', [-706, -480, -150, 44], [-600, -80], ['Glasswater 商区']],
    ['K4', 'Mango Grove', '芒果林区', [-1080, -880, -52, 44], [-1000, -20]],
    ['K5', 'Fernwood Park', '蕨林公园', [-880, -706, -52, 44], [-800, 10], ['Fernwood 公园']],
    ['K6', 'Halcyon Avenue', '晴湾大道', [-1080, -480, 44, 62], [-640, 53], ['Halcyon 大道']],
    ['K7', 'Galleria', '海沫商场区', [-706, -560, 62, 150], [-650, 90]],
    ['K8', 'Hotel Row', '酒店街', [-560, -480, 62, 150], [-520, 100]],
    ['K9', 'Tradewind Docks', '信风港区', [-1080, -890, 62, 150], [-1040, 82], ['Tradewind 港区']],
    ['K10', 'Starboard Marina', '右舷码头', [-890, -706, 62, 239], [-790, 211], ['Starboard 码头']],
  ],
  palisade: [
    ['P1', 'Lumina East Viaduct', '流光东高架', [297, 463, 41, 65], [380, 53], ['Lumina 东高架桥']],
    ['P2', 'Wave 86 Summit', '86电波峰', [685, 832, -162, 12], [715, -48], ['Wave 86 山顶']],
    ['P3', 'Starlite Drive-In', '星幕汽车影院', [550, 632, 6, 74], [585, 40], ['Starlite 汽车影院']],
    ['P4', 'Cascada Villas', '飞瀑别墅区', [555, 832, 98, 182], [645, 118], ['Cascada 别墅区']],
    ['P5', 'South Cove', '南湾', [448, 555, 120, 182], [540, 162]],
    ['P6', 'Switchbacks', '回头弯', [492, 672, -162, 84], [506, 18], ['盘山发卡弯']],
    ['P7', 'Picnic Ledge', '野餐台地', [448, 832, -162, 6], [630, -35]],
    ['P8', 'Summit Gardens', '峰顶花园', [448, 832, 6, 182], [620, 79]],
  ],
  park: [
    ['S1', 'Sawgrass Trestle', '锯草木桥', [-887, -873, 147, 283], [-880, 220], ['Sawgrass 木桥']],
    ['S2', 'Park Entrance', '公园入口', [-940, -840, 245, 340], [-880, 300], ['Sawgrass Key · 公园入口']],
    ['S3', 'Cypress Boardwalk', '柏树林栈道', [-1048, -927, 286, 407], [-956, 352], ['柏木栈道']],
    ['S4', 'Ranger Outpost', '护林站', [-940, -818, 245, 400], [-852, 366]],
    ['S5', 'Mangrove Channel', '红树水道', [-1080, -972, 400, 470], [-1040, 420], ['红树林水道']],
    ['S6', 'Crystal Springs', '水晶泉', [-1028, -980, 452, 500], [-1004, 476]],
    ['S7', 'Pelican Sandbar', '鹈鹕沙洲', [-900, -768, 514, 537], [-834, 531]],
    ['S8', 'Sawgrass Flats', '锯草浅滩', [-1055, -765, 270, 512], [-880, 470]],
    ['S9', 'Sawgrass Bay', '锯草湾', [-1080, -740, 245, 537], [-750, 485]],
  ],
  lantern: [
    // Lantern Key is the shared islet label for L1 and L2 within Lantern Causeway.
    ['L1', 'Toll Court', '收费亭广场', [442, 522, 289, 324], [494, 304], ['Lantern Key', '灯湾岛']],
    ['L2', 'Lookout Point', '望潮角', [442, 522, 324, 359], [480, 340], ['Lantern Key', '灯湾岛']],
    ['L3', 'Lantern Arch', '灯湾拱桥', [333, 445, 328, 406], [388.54, 366.88]],
    ['L4', 'Driftwood Bascule', '浮木开合桥', [-12, 92, 422, 458], [40, 440]],
    ['L5', 'Lagoon Bascule', '潟湖开合桥', [-704, -596, 330, 390], [-650, 360], ['泻湖开合桥']],
    ['L6', 'Sawgrass East Gate', '锯草东门', [-819, -711, 280, 340], [-765, 310], ['Sawgrass 东门', 'Sawgrass Key · East Gate']],
    ['L7', 'Lantern Causeway', '灯湾长堤', [-900, 530, 120, 465], [-214, 437], ['Lantern 跨海堤道']],
  ],
};

export const NEIGHBOURHOODS = Object.freeze(DISTRICTS.flatMap(({ id: parentId, region, district, phase }) =>
  district === TIDEWELL_REGION.district ? TIDEWELL_REGION.neighbourhoods :
  neighbourhoodRows[district].map(([id, name, aliasZh, bounds, anchor, aliases]) =>
    address(id, name, aliasZh, bounds, anchor, { parentId, region, district, phase }, aliases))
));

const addresses = [...REGIONS, ...DISTRICTS, ...NEIGHBOURHOODS];
const byId = new Map(addresses.map(entry => [entry.id, entry]));

export function getAddress(id) {
  return byId.get(id);
}

const nameKey = text => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

// A name can refer to more than one address. Consumers can use the IDs to present a choice.
export function findAddressIds(nameOrAlias) {
  const key = nameKey(nameOrAlias);
  return addresses.filter(({ name, aliases }) =>
    nameKey(name) === key || aliases.some(alias => nameKey(alias) === key)
  ).map(({ id }) => id);
}
