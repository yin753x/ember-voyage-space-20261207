// Ember Voyage configuration: every tunable number and every place worth
// reaching in the Ashen Reach star system lives here, in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The world is bigger than one screen; the camera follows the ship.
export const WORLD_W = 2600;
export const WORLD_H = 1800;

export const EXPEDITION_SECONDS = 300; // 5:00 on the clock, then settlement.
export const SHIP_START_FUEL = 100;
export const SHIP_START_HULL = 100;
export const SHIP_START_CREDITS = 40;

export const FUEL_BURN_THRUST = 7.5; // per second of full thrust
export const FUEL_BURN_CRUISE = 3.0; // per second while autopilot flies
export const FUEL_BURN_IDLE = 0.25; // per second just keeping the lights on
export const FUEL_TANK_MAX = 100;
export const HULL_MAX = 100;
export const REFUEL_RATE = 26; // fuel per second while docked
export const REPAIR_RATE = 14; // hull per second while docked
export const REPAIR_COST_PER_POINT = 1; // credits per hull point repaired

export const SCAN_RANGE = 170; // px from a site's edge: scanning works here
export const SCAN_SECONDS = 2.2; // hold the scan to complete a discovery
export const DOCK_RANGE = 120; // px from a station's edge: docking works
export const ASTEROID_HIT_DAMAGE = 9;
export const ASTEROID_HIT_COOLDOWN = 0.8;

export const THRUST_ACCEL = 260; // px/s^2
export const SHIP_MAX_SPEED = 300;
export const SHIP_DRAG = 0.55; // per second, gentle drift decay
export const TURN_RATE = 3.4; // radians per second

// A discovery pays credits once, and discovery count drives the score.
export const SCORE_PER_CREDIT = 1;
export const SCORE_PER_DISCOVERY = 4000;
export const SCORE_PER_SITE_VISITED = 1500;
export const SCORE_SURVIVAL_PER_SECOND = 12;

// The star system: each site is a place with its own colour, size, shape,
// glyph and story. Planets pay ore credits; stations refuel and repair;
// anomalies pay big survey bonuses and unlock a hint about the next site.
export const SITES = [
  {
    id: 'pyre',
    kind: 'planet',
    name: '焰心 Pyre',
    epithet: '熔岩世界',
    x: 420, y: 330, radius: 64,
    color: '#ff5a2a', dark: '#7a1e05', accent: '#ffb347',
    glyph: '▲', shape: 'lava',
    blurb: '地表裂缝里流淌着熔岩河，磁场读数像心跳一样规律。',
    find: '采集到 120 信用点的耐热矿石，熔岩河下传来空洞的回响。',
    credits: 120,
  },
  {
    id: 'glacier',
    kind: 'planet',
    name: '霜镜 Glacier',
    epithet: '冰封海洋',
    x: 2050, y: 300, radius: 58,
    color: '#7fd4ff', dark: '#0d3a5c', accent: '#e8fbff',
    glyph: '◆', shape: 'ice',
    blurb: '整颗星球是一面冰镜，冰层下有缓慢移动的暖流。',
    find: '冰芯样本值 110 信用点，暖流里检测到有机分子链。',
    credits: 110,
  },
  {
    id: 'verdant',
    kind: 'planet',
    name: '青荫 Verdant',
    epithet: '雨林星球',
    x: 760, y: 1290, radius: 70,
    color: '#4ade80', dark: '#14532d', accent: '#bbf7d0',
    glyph: '✿', shape: 'forest',
    blurb: '从轨道上看是一整块翡翠，云层下是无边无际的雨林。',
    find: '孢子样本值 140 信用点，雨林深处有一座天然环形山湖。',
    credits: 140,
  },
  {
    id: 'dune',
    kind: 'planet',
    name: '流沙 Dune',
    epithet: '沙漠行星',
    x: 2150, y: 1330, radius: 56,
    color: '#f2c14e', dark: '#7c4a03', accent: '#fde68a',
    glyph: '≋', shape: 'desert',
    blurb: '沙丘像海浪一样缓慢移动，风暴每隔几小时就重塑地貌。',
    find: '风化金属残片值 100 信用点，沙丘下埋着古代着陆舱。',
    credits: 100,
  },
  {
    id: 'quartz',
    kind: 'planet',
    name: '晶簇 Quartz',
    epithet: '水晶星球',
    x: 1300, y: 220, radius: 48,
    color: '#c084fc', dark: '#4c1d95', accent: '#f5d0fe',
    glyph: '⬡', shape: 'crystal',
    blurb: '整颗星球长满了巨型水晶，折射出七色的极光。',
    find: '谐振水晶值 160 信用点，水晶阵列会跟着引擎声共鸣。',
    credits: 160,
  },
  {
    id: 'tempest',
    kind: 'planet',
    name: '风暴 Tempest',
    epithet: '气态巨行星',
    x: 1290, y: 1560, radius: 92,
    color: '#f97316', dark: '#7c2d12', accent: '#fed7aa',
    glyph: '◉', shape: 'gas',
    blurb: '比木星还大的气态巨行星，大红斑里藏着持续百年的风暴眼。',
    find: '风暴眼采样值 150 信用点，气流里漂浮着金属氢微粒。',
    credits: 150,
  },
  {
    id: 'hollow',
    kind: 'planet',
    name: '空巢 Hollow',
    epithet: '破碎卫星',
    x: 330, y: 1010, radius: 40,
    color: '#a8a29e', dark: '#44403c', accent: '#e7e5e4',
    glyph: '☾', shape: 'moon',
    blurb: '一颗被撞碎又重新聚拢的卫星，环带里全是古老的碎片。',
    find: '碎片中拼出一块星图值 130 信用点，指向一片未标注的星区。',
    credits: 130,
  },
  {
    id: 'ember',
    kind: 'planet',
    name: '余烬 Ember',
    epithet: '垂死恒星的行星',
    x: 1700, y: 830, radius: 52,
    color: '#fb7185', dark: '#881337', accent: '#fecdd3',
    glyph: '✦', shape: 'ember',
    blurb: '绕着一颗红巨星残骸运转，夜空永远是暗红色的余晖。',
    find: '恒星残骸样本值 170 信用点，余晖里有一段重复的信号。',
    credits: 170,
  },
  {
    id: 'harbor',
    kind: 'station',
    name: '灯塔港 Harbor',
    epithet: '补给空间站',
    x: 1300, y: 900, radius: 46,
    color: '#38bdf8', dark: '#0c4a6e', accent: '#bae6fd',
    glyph: '⌂', shape: 'station',
    blurb: '星系唯一的补给站，停靠可补充燃料、修复船体。',
    find: '停靠灯塔港：燃料补满，船体修复，站长送来一份星图更新。',
    credits: 0,
  },
  {
    id: 'relay',
    kind: 'station',
    name: '中继站 Relay',
    epithet: '深空通讯站',
    x: 2350, y: 760, radius: 38,
    color: '#2dd4bf', dark: '#134e4a', accent: '#99f6e4',
    glyph: '⌖', shape: 'station',
    blurb: '一座无人值守的中继站，天线指向银河系中心。',
    find: '下载到 90 信用点的导航数据，信号里夹着一段求救录音。',
    credits: 90,
  },
  {
    id: 'whisper',
    kind: 'anomaly',
    name: '低语 Whisper',
    epithet: '异常信号源',
    x: 1050, y: 780, radius: 34,
    color: '#e879f9', dark: '#701a75', accent: '#fae8ff',
    glyph: '?', shape: 'anomaly',
    blurb: '一段没有来源的低语信号，频率每天都在缓慢漂移。',
    find: '破译低语信号：+200 信用点，它在重复一组星系坐标。',
    credits: 200,
  },
  {
    id: 'veil',
    kind: 'anomaly',
    name: '面纱 Veil',
    epithet: '引力异常区',
    x: 1900, y: 1180, radius: 36,
    color: '#818cf8', dark: '#312e81', accent: '#e0e7ff',
    glyph: '◎', shape: 'anomaly',
    blurb: '一片光线都会弯曲的区域，星光在这里绕了个弯。',
    find: '测绘引力透镜：+220 信用点，透镜后藏着一颗看不见的行星。',
    credits: 220,
  },
  {
    id: 'ark',
    kind: 'anomaly',
    name: '方舟 Ark',
    epithet: '远古遗迹',
    x: 620, y: 1560, radius: 40,
    color: '#fbbf24', dark: '#78350f', accent: '#fef3c7',
    glyph: '⧉', shape: 'anomaly',
    blurb: '一艘漂流了不知多少个世纪的远古方舟，舱门向所有人敞开。',
    find: '方舟日志：+250 信用点，它来自一个已经熄灭的文明。',
    credits: 250,
  },
];

// The asteroid belt: drifting rocks that dent the hull on contact.
export const ASTEROID_COUNT = 38;
export const ASTEROID_BELT = { x: 950, y: 920, rx: 560, ry: 380 };

// Rank titles for the settlement screen, by discoveries made.
export function rankTitle(discoveries, total) {
  const ratio = discoveries / total;
  if (ratio >= 1) return '星系制图大师';
  if (ratio >= 0.75) return '资深星际领航员';
  if (ratio >= 0.5) return '合格的深空探索者';
  if (ratio >= 0.25) return '见习勘探员';
  return '初出茅庐的飞行员';
}
