// Screenshot scenes: deterministic staged states so each ?shot= view shows
// the game at its best — a real render of the game's own code, just with a
// pre-arranged ship, log and clock. Played games never call these.

import { elapsedClock, addLog } from './log.js';
import { siteById } from './world.js';

function discoverForShot(game, id, clockText) {
  const site = siteById(game.world, id);
  if (!site) return;
  site.discovered = true;
  site.visited = true;
  game.state.credits += site.credits;
  game.state.score += site.credits + 4000 + 1500;
  addLog(game.log, clockText, `发现 ${site.name}（${site.epithet}）：${site.find}`, 'discovery');
}

export function applyShot(game, name) {
  const { world, ship, state, log } = game;
  if (name === 'start') {
    game.phase = 'title';
    game.shotReady = true;
    return;
  }

  game.phase = 'playing';
  game.started = true;

  if (name === 'play') {
    // Mid-expedition: the ship cruises past the lava world Pyre toward the
    // forest planet, with four discoveries already in the log.
    ship.x = 620;
    ship.y = 500;
    ship.vx = 90;
    ship.vy = 20;
    ship.heading = -0.5;
    ship.thrusting = true;
    state.fuel = 78;
    state.hull = 92;
    state.timeLeft = 212;
    discoverForShot(game, 'pyre', 'T+00:41');
    discoverForShot(game, 'whisper', 'T+01:08');
    discoverForShot(game, 'harbor', 'T+01:26');
    discoverForShot(game, 'quartz', 'T+01:47');
    addLog(log, 'T+01:52', '航向 青荫 Verdant：雨林星球，扫描信号强烈。', 'info');
  } else if (name === 'mid') {
    // Deep in the belt: the ship threads asteroids near the relay station,
    // the log showing the anomaly finds.
    ship.x = 2050;
    ship.y = 520;
    ship.vx = -60;
    ship.vy = 60;
    ship.heading = 2.2;
    ship.thrusting = true;
    state.fuel = 54;
    state.hull = 71;
    state.timeLeft = 128;
    discoverForShot(game, 'glacier', 'T+00:58');
    discoverForShot(game, 'relay', 'T+01:44');
    discoverForShot(game, 'veil', 'T+02:12');
    discoverForShot(game, 'ember', 'T+02:31');
    discoverForShot(game, 'dune', 'T+02:49');
    addLog(log, 'T+02:52', '警告：船体 71%，小行星带撞击，前往灯塔港维修。', 'danger');
    addLog(log, 'T+02:55', '航向 灯塔港 Harbor：补给空间站，燃料与维修。', 'info');
  } else if (name === 'end') {
    // Settlement: a full survey, all thirteen sites found.
    ship.x = 1300;
    ship.y = 900;
    state.fuel = 41;
    state.hull = 88;
    state.timeLeft = 0;
    for (const site of world.sites) {
      site.discovered = true;
      site.visited = true;
    }
    state.credits = 40 + world.sites.reduce((sum, s) => sum + s.credits, 0);
    state.score = 87400;
    state.rankTitle = '星系制图大师';
    state.settleReason = 'all';
    game.phase = 'settled';
    addLog(log, 'T+04:58', '发现 方舟 Ark（远古遗迹）：方舟日志：+250 信用点。', 'discovery');
    addLog(log, 'T+04:59', '全部 13 处地点勘测完毕，远征圆满完成！', 'discovery');
  } else {
    return;
  }

  // Let the camera settle on the ship before the screenshot is taken.
  game.camera.x = Math.max(-60, Math.min(2600 - 1280 + 60, ship.x - 640));
  game.camera.y = Math.max(-60, Math.min(1800 - 720 + 60, ship.y - 360));
  game.shotReady = true;
}

export function shotNames() {
  return ['start', 'play', 'mid', 'end'];
}
