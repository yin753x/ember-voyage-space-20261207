// The world: builds the Ashen Reach star system from the site list in
// config.js, plus the starfield, the asteroid belt and the drifting dust.
// Nothing here draws; render.js does that from this state.

import { SITES, ASTEROID_COUNT, ASTEROID_BELT, WORLD_W, WORLD_H } from './config.js';
import { makeRng, range } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);

  // Deep-space backdrop: three layers of stars with different parallax.
  const starLayers = [];
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    const count = 90 + layer * 70;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * WORLD_W,
        y: rng() * WORLD_H,
        size: 0.6 + rng() * (0.8 + layer * 0.7),
        twinkle: rng() * Math.PI * 2,
        tint: rng() < 0.12 ? '#ffd9a0' : rng() < 0.24 ? '#a8c8ff' : '#ffffff',
      });
    }
    starLayers.push({ depth: 0.25 + layer * 0.25, stars });
  }

  // A few soft nebula blobs for colour in the dark.
  const nebulae = [];
  const nebulaColors = ['#1e1b4b', '#3b0764', '#082f49', '#431407', '#052e16'];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      radius: range(rng, 180, 380),
      color: nebulaColors[i % nebulaColors.length],
      alpha: range(rng, 0.16, 0.3),
    });
  }

  // Sites: fresh state objects built from the config definitions.
  const sites = SITES.map((def) => ({
    ...def,
    discovered: false,
    visited: false,
    scanned: 0, // 0..1 scan progress; resets when the ship leaves range
    angle: rng() * Math.PI * 2, // slow rotation for the planet's surface
    spin: range(rng, 0.02, 0.09) * (rng() < 0.5 ? -1 : 1),
  }));

  // The asteroid belt: rocks on elliptical orbits around the belt centre.
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    const angle = rng() * Math.PI * 2;
    const spread = range(rng, 0.55, 1);
    asteroids.push({
      x: ASTEROID_BELT.x + Math.cos(angle) * ASTEROID_BELT.rx * spread,
      y: ASTEROID_BELT.y + Math.sin(angle) * ASTEROID_BELT.ry * spread,
      radius: range(rng, 7, 20),
      angle: rng() * Math.PI * 2,
      spin: range(rng, -0.6, 0.6),
      drift: range(rng, 4, 14),
      orbit: angle,
      spread,
      orbitSpeed: range(rng, 0.008, 0.03) * (rng() < 0.5 ? -1 : 1),
      shade: range(rng, 0.35, 0.7),
    });
  }

  // The system's dim red sun, far off the travelled lanes.
  const sun = { x: 1300, y: 900, radius: 150 };

  return { seed, starLayers, nebulae, sites, asteroids, sun };
}

export function siteById(world, id) {
  return world.sites.find((s) => s.id === id);
}

export function totalSites(world) {
  return world.sites.length;
}

export function discoveredCount(world) {
  return world.sites.filter((s) => s.discovered).length;
}

export function visitedCount(world) {
  return world.sites.filter((s) => s.visited).length;
}
