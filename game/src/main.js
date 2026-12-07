// Ember Voyage — main loop: owns the game state, the phase machine
// (title → playing → settled), scanning, docking, collisions, scoring,
// and the ?shot= scenes. All drawing lives in render.js.

import {
  VIEW_W, VIEW_H, EXPEDITION_SECONDS, SHIP_START_FUEL, SHIP_START_HULL,
  SHIP_START_CREDITS, SCAN_RANGE, SCAN_SECONDS, DOCK_RANGE,
  ASTEROID_HIT_DAMAGE, ASTEROID_HIT_COOLDOWN, REFUEL_RATE, REPAIR_RATE,
  REPAIR_COST_PER_POINT, SCORE_PER_CREDIT, SCORE_PER_DISCOVERY,
  SCORE_PER_SITE_VISITED, SCORE_SURVIVAL_PER_SECOND, rankTitle, ASTEROID_BELT,
} from './config.js';
import { createWorld, discoveredCount, visitedCount, totalSites } from './world.js';
import { createShip, updateShip, setAutopilot, shipSpeed } from './ship.js';
import { createInput } from './input.js';
import { createLog, addLog, elapsedClock } from './log.js';
import { createCamera, updateCamera, render } from './render.js';
import { applyShot } from './shots.js';
import {
  unlockAudio, playScanTick, playDiscovery, playDock, playHit,
  playAlarm, playSettle, playThrustTick,
} from './audio.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 20261207);
// ?time= shortens one expedition (a quick game, and a handy way to
// play-test settlement and restart without waiting the full five minutes).
const expeditionSeconds = Math.max(10, Number(params.get('time') || EXPEDITION_SECONDS));

function sizeCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
sizeCanvas();
window.addEventListener('resize', sizeCanvas);

function newGame() {
  const world = createWorld(seed);
  const ship = createShip(1150, 1000); // between Whisper, Harbor and Verdant: four sites visible at spawn
  const log = createLog();
  const state = {
    phase: 'title',
    fuel: SHIP_START_FUEL,
    hull: SHIP_START_HULL,
    credits: SHIP_START_CREDITS,
    score: 0,
    timeLeft: expeditionSeconds,
    survivedSeconds: 0,
    settleReason: null,
    rankTitle: '',
    ship,
    lowFuelWarned: false,
    lowHullWarned: false,
  };
  return {
    world, ship, log, state,
    camera: createCamera(),
    hoverSite: null,
    phase: 'title',
    started: false,
    shotReady: false,
    time: 0,
    scanSoundAt: 0,
    thrustSoundAt: 0,
  };
}

let game = newGame();
const input = createInput(canvas, () => game.camera);

function announce(text) {
  statusEl.textContent = text;
}

function startExpedition() {
  if (game.phase !== 'title') return;
  game.phase = 'playing';
  game.started = true;
  unlockAudio();
  addLog(game.log, 'T+00:00', '「萤火号」离开灯塔港，远征开始。13 处地点等待勘测。', 'info');
  announce('远征开始。飞向一颗行星或异常点，按住 E 扫描。');
}

function settle(reason) {
  if (game.phase !== 'playing') return;
  game.phase = 'settled';
  game.state.settleReason = reason;
  const discoveries = discoveredCount(game.world);
  game.state.rankTitle = rankTitle(discoveries, totalSites(game.world));
  playSettle();
  addLog(
    game.log,
    elapsedClock(expeditionSeconds, game.state.timeLeft),
    reason === 'all'
      ? '全部地点勘测完毕，远征圆满完成！'
      : reason === 'fuel'
        ? '燃料耗尽，漂流等待救援。'
        : '远征时限已到，返航。',
    'discovery',
  );
  announce(`远征结束。得分 ${Math.round(game.state.score)}，发现 ${discoveries} 处地点，称号 ${game.state.rankTitle}。`);
}

function nearestSite(x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const site of game.world.sites) {
    const d = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (d < bestDist) {
      bestDist = d;
      best = site;
    }
  }
  return best;
}

function updatePlaying(dt) {
  const { world, ship, state, log } = game;

  state.timeLeft -= dt;
  state.survivedSeconds += dt;
  state.score += SCORE_SURVIVAL_PER_SECOND * dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    settle('time');
    return;
  }

  // Click: fly to the clicked point, or to a site when one was clicked.
  if (input.clicked) {
    const click = input.clicked;
    input.clicked = null;
    unlockAudio();
    const site = nearestSite(click.x, click.y, 120);
    if (site) {
      const dx = click.x - site.x;
      const dy = click.y - site.y;
      const d = Math.hypot(dx, dy) || 1;
      const stop = site.radius + 44; // park just outside the site, in scan range
      setAutopilot(ship, site.x + (dx / d) * stop, site.y + (dy / d) * stop);
      addLog(log, elapsedClock(expeditionSeconds, state.timeLeft), `航向 ${site.name}（${site.epithet}）。`, 'info');
    } else {
      setAutopilot(ship, click.x, click.y);
    }
  }

  updateShip(ship, input, dt, state);

  if (ship.thrusting && game.time - game.thrustSoundAt > 0.35) {
    game.thrustSoundAt = game.time;
    playThrustTick();
  }

  // Asteroids drift on their slow orbits; a hit dents the hull and shoves
  // the ship out of the rock, but never reverses it: the ship keeps flying.
  // A docked ship sits inside the station's shields and cannot be hit.
  for (const a of world.asteroids) {
    a.orbit += a.orbitSpeed * dt;
    a.angle += a.spin * dt;
    a.x = ASTEROID_BELT.x + Math.cos(a.orbit) * ASTEROID_BELT.rx * a.spread;
    a.y = ASTEROID_BELT.y + Math.sin(a.orbit) * ASTEROID_BELT.ry * a.spread;
    if (ship.docked) continue;
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.radius + 14 && ship.hitCooldown <= 0) {
      ship.hitCooldown = ASTEROID_HIT_COOLDOWN;
      state.hull = Math.max(0, state.hull - ASTEROID_HIT_DAMAGE);
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.x = a.x + (a.radius + 16) * nx;
      ship.y = a.y + (a.radius + 16) * ny;
      ship.vx = nx * 60 + ship.vx * 0.3;
      ship.vy = ny * 60 + ship.vy * 0.3;
      playHit();
      addLog(log, elapsedClock(expeditionSeconds, state.timeLeft), `小行星撞击！船体 -${ASTEROID_HIT_DAMAGE}，当前 ${Math.ceil(state.hull)}。`, 'danger');
      announce(`小行星撞击，船体 ${Math.ceil(state.hull)}。`);
      if (state.hull <= 0) {
        settle('hull');
        return;
      }
    }
  }

  // Planets spin slowly.
  for (const site of world.sites) site.angle += site.spin * dt;

  // Range checks: what the ship can scan or dock at right now.
  let inRangeSite = null;
  for (const site of world.sites) {
    const d = Math.hypot(site.x - ship.x, site.y - ship.y) - site.radius;
    site.inRange = site.kind === 'station' ? d < DOCK_RANGE : d < SCAN_RANGE;
    if (site.inRange) inRangeSite = site;
  }

  // Hover: what the mouse points at, for the label highlight.
  game.hoverSite = nearestSite(input.worldX, input.worldY, 90);

  // Scanning: hold E/Space near an undiscovered planet or anomaly.
  const scanTarget = inRangeSite && inRangeSite.kind !== 'station' && !inRangeSite.discovered ? inRangeSite : null;
  if (scanTarget && input.scanHeld) {
    scanTarget.scanned += dt / SCAN_SECONDS;
    if (game.time - game.scanSoundAt > 0.28) {
      game.scanSoundAt = game.time;
      playScanTick(scanTarget.scanned);
    }
    if (scanTarget.scanned >= 1) {
      scanTarget.discovered = true;
      scanTarget.visited = true;
      scanTarget.scanned = 0;
      state.credits += scanTarget.credits;
      state.score += SCORE_PER_DISCOVERY + SCORE_PER_SITE_VISITED + scanTarget.credits * SCORE_PER_CREDIT;
      playDiscovery();
      addLog(
        log,
        elapsedClock(expeditionSeconds, state.timeLeft),
        `发现 ${scanTarget.name}（${scanTarget.epithet}）：${scanTarget.find}`,
        'discovery',
      );
      announce(`发现 ${scanTarget.name}，获得 ${scanTarget.credits} 信用点。`);
      if (discoveredCount(world) >= totalSites(world)) {
        settle('all');
        return;
      }
    }
  } else {
    for (const site of world.sites) {
      if (site !== scanTarget && !site.discovered) site.scanned = Math.max(0, site.scanned - dt * 1.5);
    }
  }

  // Stations: flying close and slow docks automatically; a fast fly-by
  // does not dock, so a route past a station is never interrupted.
  // Docking refuels and repairs.
  const station = inRangeSite && inRangeSite.kind === 'station' && shipSpeed(ship) < 130 ? inRangeSite : null;
  if (station) {
    if (ship.docked !== station.id) {
      ship.docked = station.id;
      playDock();
      if (station.id === 'harbor') {
        addLog(log, elapsedClock(expeditionSeconds, state.timeLeft), '停靠灯塔港：燃料补给与船体维修进行中。', 'info');
      } else {
        station.discovered = true;
        station.visited = true;
        state.credits += station.credits;
        state.score += SCORE_PER_DISCOVERY + SCORE_PER_SITE_VISITED + station.credits * SCORE_PER_CREDIT;
        playDiscovery();
        addLog(log, elapsedClock(expeditionSeconds, state.timeLeft), `发现 ${station.name}（${station.epithet}）：${station.find}`, 'discovery');
      }
    }
    station.visited = true;
    const before = state.fuel;
    state.fuel = Math.min(100, state.fuel + REFUEL_RATE * dt);
    if (state.hull < 100 && state.credits > 0) {
      const want = Math.min(REPAIR_RATE * dt, 100 - state.hull);
      const afford = Math.min(want, state.credits / REPAIR_COST_PER_POINT);
      state.hull += afford;
      state.credits -= afford * REPAIR_COST_PER_POINT;
    }
    if (before < 99.5 && state.fuel >= 99.5 && state.hull >= 99.5) {
      addLog(log, elapsedClock(expeditionSeconds, state.timeLeft), `${station.name}补给完成：燃料与船体已满。`, 'info');
    }
  } else {
    ship.docked = null;
  }

  // Mark plain fly-bys as visited (no score until scanned, except stations).
  for (const site of world.sites) {
    if (site.inRange && site.kind === 'planet') site.visited = true;
  }

  // Warnings, once each, when fuel or hull run low.
  if (state.fuel < 25 && !state.lowFuelWarned) {
    state.lowFuelWarned = true;
    playAlarm();
    addLog(log, elapsedClock(expeditionSeconds, state.timeLeft), '警告：燃料低于 25%，前往灯塔港补给！', 'danger');
  }
  if (state.hull < 30 && !state.lowHullWarned) {
    state.lowHullWarned = true;
    playAlarm();
    addLog(log, elapsedClock(expeditionSeconds, state.timeLeft), '警告：船体低于 30%，前往空间站维修！', 'danger');
  }
  if (state.fuel <= 0) {
    settle('fuel');
    return;
  }

  updateCamera(game.camera, ship);
}

function update(dt) {
  game.time += dt;

  // Mouse position in world coordinates, for hover and clicks.
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / rect.width;
  const scaleY = VIEW_H / rect.height;
  input.worldX = (input.mouseX * scaleX) + game.camera.x;
  input.worldY = (input.mouseY * scaleY) + game.camera.y;

  if (game.phase === 'title') {
    if (input.anyKey || input.clicked) {
      input.anyKey = false;
      input.clicked = null;
      startExpedition();
    }
    return;
  }
  if (game.phase === 'playing') {
    updatePlaying(dt);
    return;
  }
  if (game.phase === 'settled') {
    if (input.anyKey) {
      input.anyKey = false;
      input.clicked = null;
      game = newGame();
      game.phase = 'playing';
      game.started = true;
      addLog(game.log, 'T+00:00', '「萤火号」再次出航，新的远征开始。', 'info');
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) update(dt);
  render(ctx, game, game.time);
  if (shotName && !game.shotReady) {
    // Screenshot scenes render one settled frame, then signal readiness.
    applyShot(game, shotName);
    render(ctx, game, game.time + 0.4);
  }
  if (!window.__shotReady && game.shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}

// Keyboard restart on the settlement screen (R), handled here so the
// title/playing flow in update() stays the only place input is consumed.
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR' && game.phase === 'settled') {
    input.anyKey = true;
  }
});

// A read-only snapshot for play-testing and debugging: the phase, the
// ship, the resources and the log, nothing writable.
window.__ember = {
  snapshot() {
    return {
      phase: game.phase,
      x: Math.round(game.ship.x),
      y: Math.round(game.ship.y),
      vx: Math.round(game.ship.vx),
      vy: Math.round(game.ship.vy),
      autopilot: game.ship.autopilot,
      target: game.ship.target ? { x: Math.round(game.ship.target.x), y: Math.round(game.ship.target.y) } : null,
      cameraX: Math.round(game.camera.x),
      cameraY: Math.round(game.camera.y),
      fuel: Math.round(game.state.fuel),
      hull: Math.round(game.state.hull),
      credits: Math.round(game.state.credits),
      score: Math.round(game.state.score),
      timeLeft: Math.round(game.state.timeLeft),
      discoveries: discoveredCount(game.world),
      sites: game.world.sites.map((s) => ({ id: s.id, x: s.x, y: s.y, discovered: s.discovered })),
      log: game.log.entries.map((e) => e.text),
    };
  },
};

if (shotName) {
  // Screenshot mode: freeze the simulation, stage the scene, signal ready.
  game.shotReady = false;
}
requestAnimationFrame(frame);
