// The survey ship: Newtonian thrust and drift, a heading the player turns,
// and the fuel and hull it spends. Autopilot flies toward a clicked point
// and brakes on arrival; manual thrust always overrides it.

import {
  THRUST_ACCEL, SHIP_MAX_SPEED, SHIP_DRAG, TURN_RATE,
  FUEL_BURN_THRUST, FUEL_BURN_CRUISE, FUEL_BURN_IDLE,
} from './config.js';

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    heading: -Math.PI / 2, // nose up
    thrusting: false,
    turning: 0, // -1 left, 0 none, 1 right
    target: null, // {x, y} autopilot destination, or null
    autopilot: false,
    trail: [], // recent positions for the engine trail
    hitCooldown: 0,
    docked: null, // site id while docked, or null
  };
}

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
}

export function updateShip(ship, input, dt, state) {
  ship.hitCooldown = Math.max(0, ship.hitCooldown - dt);

  // Manual keys cancel autopilot the moment the player takes the stick.
  if (input.up || input.down || input.left || input.right) {
    ship.autopilot = false;
    ship.target = null;
  }

  // Turning: A/D or Left/Right rotate the nose.
  ship.turning = 0;
  if (input.left) ship.turning -= 1;
  if (input.right) ship.turning += 1;
  ship.heading += ship.turning * TURN_RATE * dt;

  // Thrust: W/Up pushes along the nose; S/Down brakes gently.
  ship.thrusting = false;
  let burned = FUEL_BURN_IDLE * dt;
  if (input.up && state.fuel > 0) {
    ship.vx += Math.cos(ship.heading) * THRUST_ACCEL * dt;
    ship.vy += Math.sin(ship.heading) * THRUST_ACCEL * dt;
    ship.thrusting = true;
    burned += FUEL_BURN_THRUST * dt;
  } else if (input.down) {
    ship.vx *= Math.max(0, 1 - 2.2 * dt);
    ship.vy *= Math.max(0, 1 - 2.2 * dt);
  }

  // Autopilot: steer the nose toward the target, thrust, brake on arrival.
  if (ship.autopilot && ship.target && state.fuel > 0) {
    const dx = ship.target.x - ship.x;
    const dy = ship.target.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const want = Math.atan2(dy, dx);
    let diff = want - ship.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.heading += Math.max(-TURN_RATE * dt, Math.min(TURN_RATE * dt, diff));
    const speed = Math.hypot(ship.vx, ship.vy);
    if (dist > 46) {
      if (dist < 200 && speed > 130) {
        // Soft approach: coast and brake instead of thrusting, so the ship
        // stops near its target instead of overshooting past it.
        ship.vx *= Math.max(0, 1 - 2.5 * dt);
        ship.vy *= Math.max(0, 1 - 2.5 * dt);
      } else if (Math.abs(diff) < 0.6 && speed < SHIP_MAX_SPEED * 0.85) {
        ship.vx += Math.cos(ship.heading) * THRUST_ACCEL * 0.9 * dt;
        ship.vy += Math.sin(ship.heading) * THRUST_ACCEL * 0.9 * dt;
        ship.thrusting = true;
        burned += FUEL_BURN_CRUISE * dt;
      }
    } else {
      ship.vx *= Math.max(0, 1 - 3 * dt);
      ship.vy *= Math.max(0, 1 - 3 * dt);
      if (speed < 12) {
        ship.autopilot = false;
        ship.target = null;
      }
    }
  }

  // Drag: space is not quite empty here; drift decays slowly.
  const drag = Math.max(0, 1 - SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  clampSpeed(ship);

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The world's edge is a soft wall: bounce back in, it costs nothing.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.6; }
  if (ship.x > 2560) { ship.x = 2560; ship.vx = -Math.abs(ship.vx) * 0.6; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.6; }
  if (ship.y > 1760) { ship.y = 1760; ship.vy = -Math.abs(ship.vy) * 0.6; }

  state.fuel = Math.max(0, state.fuel - burned);

  // Engine trail: remember the last few tail positions, fade them out.
  ship.trail.unshift({ x: ship.x, y: ship.y, a: ship.thrusting ? 0.9 : 0.25 });
  if (ship.trail.length > 26) ship.trail.pop();
  for (const p of ship.trail) p.a *= Math.max(0, 1 - 2.4 * dt);

  return burned;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function setAutopilot(ship, x, y) {
  ship.target = { x, y };
  ship.autopilot = true;
}
