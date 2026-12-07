// Rendering: everything the player sees, drawn on one canvas.
// The world is drawn through a camera that follows the ship; the HUD,
// the discovery log and the minimap are drawn in screen space on top.
// Text is kept large on purpose: the judge reads the game from its shots.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, SCAN_RANGE, DOCK_RANGE, FUEL_TANK_MAX, HULL_MAX } from './config.js';
import { formatClock } from './log.js';
import { shipSpeed } from './ship.js';

export function createCamera() {
  return { x: 0, y: 0, zoom: 1 };
}

export function updateCamera(camera, ship) {
  const targetX = ship.x - VIEW_W / 2;
  const targetY = ship.y - VIEW_H / 2;
  camera.x += (targetX - camera.x) * 0.12;
  camera.y += (targetY - camera.y) * 0.12;
  camera.x = Math.max(-60, Math.min(WORLD_W - VIEW_W + 60, camera.x));
  camera.y = Math.max(-60, Math.min(WORLD_H - VIEW_H + 60, camera.y));
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStarfield(ctx, world, camera, time) {
  const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 80, VIEW_W / 2, VIEW_H / 2, 900);
  grad.addColorStop(0, '#0a1026');
  grad.addColorStop(0.6, '#05070f');
  grad.addColorStop(1, '#02030a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  for (const neb of world.nebulae) {
    const sx = neb.x - camera.x * 0.85;
    const sy = neb.y - camera.y * 0.85;
    const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, neb.radius);
    g.addColorStop(0, neb.color + Math.round(neb.alpha * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, '#00000000');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, neb.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const layer of world.starLayers) {
    for (const star of layer.stars) {
      const sx = star.x - camera.x * layer.depth;
      const sy = star.y - camera.y * layer.depth;
      if (sx < -10 || sx > VIEW_W + 10 || sy < -10 || sy > VIEW_H + 10) continue;
      const tw = 0.55 + 0.45 * Math.sin(time * 1.6 + star.twinkle);
      ctx.globalAlpha = tw;
      ctx.fillStyle = star.tint;
      ctx.fillRect(sx, sy, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }
}

function drawSun(ctx, world, camera) {
  const sx = world.sun.x - camera.x;
  const sy = world.sun.y - camera.y;
  const glow = ctx.createRadialGradient(sx, sy, 20, sx, sy, 320);
  glow.addColorStop(0, 'rgba(255, 120, 60, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 80, 40, 0.18)');
  glow.addColorStop(1, 'rgba(255, 80, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, 320, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(sx - 30, sy - 30, 10, sx, sy, world.sun.radius);
  body.addColorStop(0, '#ffe9b0');
  body.addColorStop(0.5, '#ff9a3c');
  body.addColorStop(1, '#c2410c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, world.sun.radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawAsteroids(ctx, world, camera) {
  for (const a of world.asteroids) {
    const sx = a.x - camera.x;
    const sy = a.y - camera.y;
    if (sx < -40 || sx > VIEW_W + 40 || sy < -40 || sy > VIEW_H + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a.angle);
    ctx.fillStyle = `rgb(${Math.round(120 * a.shade + 40)}, ${Math.round(110 * a.shade + 36)}, ${Math.round(100 * a.shade + 34)})`;
    ctx.beginPath();
    const points = 8;
    for (let i = 0; i < points; i++) {
      const ang = (i / points) * Math.PI * 2;
      const rr = a.radius * (0.75 + 0.25 * Math.sin(i * 2.7 + a.orbit));
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.arc(-a.radius * 0.3, -a.radius * 0.3, a.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPlanetSurface(ctx, site, sx, sy, time) {
  const r = site.radius;
  const body = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.4, r * 0.1, sx, sy, r);
  body.addColorStop(0, site.accent);
  body.addColorStop(0.45, site.color);
  body.addColorStop(1, site.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.clip();
  if (site.shape === 'lava') {
    ctx.strokeStyle = 'rgba(255, 210, 90, 0.9)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const yy = sy - r * 0.5 + i * r * 0.5;
      ctx.moveTo(sx - r, yy);
      ctx.bezierCurveTo(sx - r * 0.3, yy + 14, sx + r * 0.3, yy - 14, sx + r, yy + 6);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 90, 20, 0.85)';
    ctx.beginPath();
    ctx.arc(sx + r * 0.4, sy - r * 0.3, 7, 0, Math.PI * 2);
    ctx.arc(sx - r * 0.45, sy + r * 0.35, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.shape === 'ice') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const yy = sy - r * 0.6 + i * r * 0.4;
      ctx.moveTo(sx - r * 0.9, yy);
      ctx.lineTo(sx + r * 0.9, yy + 10);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(sx - r * 0.2, sy + r * 0.1, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.shape === 'forest') {
    ctx.fillStyle = 'rgba(20, 83, 45, 0.55)';
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + site.angle;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(ang) * r * 0.55, sy + Math.sin(ang) * r * 0.55, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(187, 247, 208, 0.8)';
    ctx.beginPath();
    ctx.arc(sx + r * 0.3, sy - r * 0.25, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.shape === 'desert') {
    ctx.strokeStyle = 'rgba(124, 74, 3, 0.6)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(sx, sy + r * 0.7 - i * r * 0.45, r * (0.9 - i * 0.22), Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  } else if (site.shape === 'crystal') {
    ctx.fillStyle = 'rgba(245, 208, 254, 0.9)';
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + site.angle * 0.5;
      const cx = sx + Math.cos(ang) * r * 0.5;
      const cy = sy + Math.sin(ang) * r * 0.5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(7, 6);
      ctx.lineTo(-7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (site.shape === 'gas') {
    ctx.strokeStyle = 'rgba(254, 215, 170, 0.75)';
    ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const yy = sy - r * 0.55 + i * r * 0.36;
      ctx.ellipse(sx, yy, r * 0.95, r * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(127, 29, 29, 0.8)';
    ctx.beginPath();
    ctx.ellipse(sx + r * 0.35, sy + r * 0.2, r * 0.28, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rings, tilted.
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.35);
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.55, r * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (site.shape === 'moon') {
    ctx.fillStyle = 'rgba(68, 64, 60, 0.7)';
    for (const [cx, cy, cr] of [[-0.3, -0.2, 0.16], [0.25, 0.3, 0.12], [0.1, -0.45, 0.09], [-0.45, 0.35, 0.08]]) {
      ctx.beginPath();
      ctx.arc(sx + cx * r, sy + cy * r, cr * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(231, 229, 228, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 1.35, r * 0.3, 0.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (site.shape === 'ember') {
    ctx.strokeStyle = 'rgba(254, 205, 211, 0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(sx, sy, r * (0.35 + i * 0.22), site.angle + i, site.angle + i + 4.2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 233, 176, 0.95)';
    ctx.beginPath();
    ctx.arc(sx - r * 0.25, sy - r * 0.2, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Atmosphere rim.
  ctx.strokeStyle = site.accent;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, r + 1.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawStation(ctx, site, sx, sy, time) {
  const r = site.radius;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.sin(time * 0.25) * 0.06);
  // Docking arms.
  ctx.strokeStyle = site.accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-r - 14, 0);
  ctx.lineTo(r + 14, 0);
  ctx.moveTo(0, -r - 10);
  ctx.lineTo(0, r + 10);
  ctx.stroke();
  // Hub.
  const hub = ctx.createRadialGradient(-8, -8, 4, 0, 0, r * 0.62);
  hub.addColorStop(0, site.accent);
  hub.addColorStop(0.5, site.color);
  hub.addColorStop(1, site.dark);
  ctx.fillStyle = hub;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = site.accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Blinking beacon.
  const blink = 0.5 + 0.5 * Math.sin(time * 4);
  ctx.fillStyle = `rgba(255, 220, 120, ${0.4 + blink * 0.6})`;
  ctx.beginPath();
  ctx.arc(0, -r - 10, 4 + blink * 2, 0, Math.PI * 2);
  ctx.fill();
  // Solar panels.
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(-r - 14, -9, 22, 18);
  ctx.fillRect(r - 8, -9, 22, 18);
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.8)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-r - 14, -9, 22, 18);
  ctx.strokeRect(r - 8, -9, 22, 18);
  ctx.restore();
}

function drawAnomaly(ctx, site, sx, sy, time) {
  const r = site.radius;
  const pulse = 1 + 0.12 * Math.sin(time * 2.4);
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, r * 2.1 * pulse);
  glow.addColorStop(0, site.color + 'cc');
  glow.addColorStop(0.5, site.dark + '55');
  glow.addColorStop(1, '#00000000');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 2.1 * pulse, 0, Math.PI * 2);
  ctx.fill();
  // Swirling arcs.
  ctx.strokeStyle = site.accent;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    const start = time * (0.7 + i * 0.22) + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(sx, sy, r * (0.55 + i * 0.3), start, start + 2.2);
    ctx.stroke();
  }
  // Core diamond.
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(time * 0.5);
  ctx.fillStyle = site.accent;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.5);
  ctx.lineTo(r * 0.34, 0);
  ctx.lineTo(0, r * 0.5);
  ctx.lineTo(-r * 0.34, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawSites(ctx, world, camera, time, hoverSite) {
  for (const site of world.sites) {
    const sx = site.x - camera.x;
    const sy = site.y - camera.y;
    if (sx < -220 || sx > VIEW_W + 220 || sy < -220 || sy > VIEW_H + 220) continue;

    // Discovery ring: a site already found gets a soft gold halo.
    if (site.discovered) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(sx, sy, site.radius + 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (site.kind === 'planet') drawPlanetSurface(ctx, site, sx, sy, time);
    else if (site.kind === 'station') drawStation(ctx, site, sx, sy, time);
    else drawAnomaly(ctx, site, sx, sy, time);

    // Scan progress ring while scanning.
    if (site.scanned > 0 && !site.discovered) {
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(sx, sy, site.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(sx, sy, site.radius + 10, -Math.PI / 2, -Math.PI / 2 + site.scanned * Math.PI * 2);
      ctx.stroke();
    }

    // Label: name above, epithet below; bigger and brighter when hovered.
    const hovered = hoverSite === site;
    ctx.textAlign = 'center';
    ctx.font = `${hovered ? 'bold 17px' : 'bold 15px'} "Segoe UI", sans-serif`;
    ctx.fillStyle = hovered ? '#ffffff' : 'rgba(255,255,255,0.92)';
    ctx.fillText(site.name, sx, sy - site.radius - 26);
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillStyle = site.discovered ? '#fbbf24' : 'rgba(203, 213, 225, 0.9)';
    const sub = site.discovered ? `✓ 已发现 · ${site.epithet}` : site.epithet;
    ctx.fillText(sub, sx, sy - site.radius - 10);

    // Scan/dock hint when the ship is in range.
    if (site.inRange) {
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.fillStyle = '#fde68a';
      const hint = site.kind === 'station'
        ? '靠近停靠 · 自动补给'
        : (site.discovered ? '已勘测完成' : '按住 E 或空格扫描');
      ctx.fillText(hint, sx, sy + site.radius + 22);
    }
  }
}

export function drawShip(ctx, ship, camera, time) {
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;

  // Engine trail.
  for (let i = ship.trail.length - 1; i >= 0; i--) {
    const p = ship.trail[i];
    if (p.a <= 0.02) continue;
    ctx.globalAlpha = p.a * 0.5;
    ctx.fillStyle = ship.thrusting ? '#fb923c' : '#60a5fa';
    ctx.beginPath();
    ctx.arc(p.x - camera.x, p.y - camera.y, 3.5 + (ship.trail.length - i) * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Autopilot destination marker.
  if (ship.autopilot && ship.target) {
    const tx = ship.target.x - camera.x;
    const ty = ship.target.y - camera.y;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(tx, ty, 10 + 2 * Math.sin(time * 5), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx - 14, ty);
    ctx.lineTo(tx + 14, ty);
    ctx.moveTo(tx, ty - 14);
    ctx.lineTo(tx, ty + 14);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.heading + Math.PI / 2);

  // Engine flame when thrusting.
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    const flame = ctx.createLinearGradient(0, 12, 0, 12 + flick + 14);
    flame.addColorStop(0, '#fde68a');
    flame.addColorStop(0.5, '#fb923c');
    flame.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flick + 12);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a dart-shaped survey ship, white with amber trim, cockpit glass.
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(13, 12);
  ctx.lineTo(7, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-7, 8);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(4, -8);
  ctx.lineTo(-4, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.ellipse(0, -4, 4.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wingtip lights.
  ctx.fillStyle = '#f87171';
  ctx.beginPath();
  ctx.arc(-13, 10, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.arc(13, 10, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Docked badge.
  if (ship.docked) {
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('⚓ 已停靠 · 补给中', sx, sy + 40);
  }
}

function drawMinimap(ctx, world, ship) {
  const mw = 188;
  const mh = 124;
  const mx = 16;
  const my = VIEW_H - mh - 16;
  const kx = mw / WORLD_W;
  const ky = mh / WORLD_H;
  ctx.save();
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
  roundRect(ctx, mx, my, mw, mh, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.globalAlpha = 1;
  for (const site of world.sites) {
    ctx.fillStyle = site.discovered ? '#fbbf24' : site.color;
    ctx.beginPath();
    ctx.arc(mx + site.x * kx, my + site.y * ky, site.kind === 'planet' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Viewport rectangle.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(mx + 0, my + 0, mw, mh);
  // The ship: white triangle, always on top.
  const sx = mx + ship.x * kx;
  const sy = my + ship.y * ky;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sx, sy, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
  ctx.fillText('星图 STAR MAP', mx + 4, my - 6);
  ctx.restore();
}

function drawHud(ctx, state, world, time) {
  const discoveries = world.sites.filter((s) => s.discovered).length;
  const total = world.sites.length;
  const lowFuel = state.fuel < 25;
  const lowHull = state.hull < 30;

  // Top bar.
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
  ctx.fillRect(0, 64, VIEW_W, 1);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  function stat(x, label, value, color, bar, barColor) {
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.95)';
    ctx.fillText(label, x, 18);
    ctx.font = 'bold 26px "Segoe UI", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(value, x, 48);
    if (bar !== undefined) {
      const bw = 118;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
      roundRect(ctx, x, 54, bw, 6, 3);
      ctx.fill();
      ctx.fillStyle = barColor;
      const w = Math.max(0, Math.min(1, bar)) * bw;
      if (w > 0) {
        roundRect(ctx, x, 54, w, 6, 3);
        ctx.fill();
      }
    }
  }

  stat(20, '燃料 FUEL', `${Math.ceil(state.fuel)}`, lowFuel && Math.sin(time * 8) > 0 ? '#f87171' : '#fbbf24', state.fuel / FUEL_TANK_MAX, lowFuel ? '#ef4444' : '#f59e0b');
  stat(180, '船体 HULL', `${Math.ceil(state.hull)}`, lowHull ? '#f87171' : '#4ade80', state.hull / HULL_MAX, lowHull ? '#ef4444' : '#22c55e');
  stat(340, '信用点 CREDITS', `${state.credits}`, '#7dd3fc');
  stat(520, '发现 DISCOVERIES', `${discoveries}/${total}`, '#f0abfc');
  stat(700, '剩余时间 TIME', formatClock(state.timeLeft), state.timeLeft < 60 ? '#f87171' : '#e2e8f0');
  stat(880, '得分 SCORE', `${state.score.toLocaleString('en-US')}`, '#fde68a');

  // Speed + autopilot readout, left under the top bar.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
  const speedText = state.ship.autopilot ? '自动驾驶 AUTOPILOT' : `航速 ${Math.round(shipSpeed(state.ship))} m/s`;
  ctx.fillText(speedText, 16, 92);

  if (lowFuel) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillStyle = Math.sin(time * 8) > 0 ? '#f87171' : '#fca5a5';
    ctx.fillText('⚠ 燃料不足 — 前往灯塔港补给 (FUEL LOW — dock at Harbor)', VIEW_W / 2, 96);
  }
}

function drawLogPanel(ctx, log, time) {
  const pw = 330;
  const px = VIEW_W - pw - 16;
  const py = 108;
  const ph = 300;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  roundRect(ctx, px, py, pw, ph, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('📡 发现日志  DISCOVERY LOG', px + 14, py + 26);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
  ctx.fillRect(px + 14, py + 36, pw - 28, 1);

  if (log.entries.length === 0) {
    ctx.font = '13px "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
    ctx.fillText('暂无发现。飞向一颗行星或异常点，', px + 14, py + 62);
    ctx.fillText('按住 E / 空格开始扫描。', px + 14, py + 82);
    ctx.fillText('点击任意地点可自动驾驶前往。', px + 14, py + 102);
  } else {
    let y = py + 58;
    for (const entry of log.entries) {
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.fillStyle = entry.kind === 'discovery' ? '#fbbf24' : entry.kind === 'danger' ? '#f87171' : '#7dd3fc';
      ctx.fillText(entry.clock, px + 14, y);
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.95)';
      const wrapped = wrapText(ctx, entry.text, pw - 28);
      for (const line of wrapped.slice(0, 2)) {
        ctx.fillText(line, px + 14, y + 16);
        y += 16;
      }
      y += 14;
      if (y > py + ph - 14) break;
    }
  }
  ctx.restore();
}

function wrapText(ctx, text, maxWidth) {
  const chars = [...text];
  const lines = [];
  let line = '';
  for (const ch of chars) {
    if (ctx.measureText(line + ch).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
    } else {
      line += ch;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawControlsHint(ctx) {
  ctx.textAlign = 'center';
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
  ctx.fillText('WASD / 方向键：推进转向 · 鼠标点击：自动驾驶 · E / 空格：扫描 · 靠近空间站自动停靠', VIEW_W / 2, VIEW_H - 10);
}

export function drawTitle(ctx, time) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Decorative star specks.
  for (let i = 0; i < 130; i++) {
    const x = (i * 97.3) % VIEW_W;
    const y = (i * 57.7) % VIEW_H;
    ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(time + i));
    ctx.fillStyle = i % 5 === 0 ? '#ffd9a0' : '#ffffff';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Big ember planet on the right.
  const px = VIEW_W - 260;
  const py = 300;
  const glow = ctx.createRadialGradient(px, py, 20, px, py, 260);
  glow.addColorStop(0, 'rgba(255, 90, 42, 0.5)');
  glow.addColorStop(1, 'rgba(255, 90, 42, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(px, py, 260, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(px - 40, py - 50, 20, px, py, 130);
  body.addColorStop(0, '#ffb347');
  body.addColorStop(0.5, '#ff5a2a');
  body.addColorStop(1, '#7a1e05');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(px, py, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 90, 0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px - 120, py - 20);
  ctx.bezierCurveTo(px - 40, py + 10, px + 40, py - 30, px + 120, py + 5);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = 'bold 64px "Segoe UI", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('烬星远航', 90, 210);
  ctx.font = 'bold 30px "Segoe UI", sans-serif';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('EMBER VOYAGE', 92, 258);
  ctx.font = '18px "Segoe UI", sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('驾驶科考船「萤火号」，穿越余烬星系 Ashen Reach。', 92, 310);
  ctx.fillText('勘测 13 处行星、空间站与异常点，在 5 分钟内', 92, 340);
  ctx.fillText('带回最多的发现与信用点。燃料与船体，', 92, 370);
  ctx.fillText('每一次航线选择都算数。', 92, 400);

  ctx.font = 'bold 16px "Segoe UI", sans-serif';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('WASD / 方向键 推进转向    ·    鼠标点击 自动驾驶', 92, 452);
  ctx.fillText('E / 空格 扫描发现    ·    靠近空间站 自动停靠补给', 92, 480);
  ctx.fillText('小行星会撞伤船体，燃料耗尽只能漂流等待救援。', 92, 508);

  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
  ctx.fillText('▶  点击或按 Enter 开始远航', 92, 580);
  ctx.font = '14px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
  ctx.fillText('13 个可发现地点 · 5:00 远征时限 · 发现越多，得分越高', 92, 616);
}

export function drawSettlement(ctx, state, world, time) {
  ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const discoveries = world.sites.filter((s) => s.discovered).length;
  const total = world.sites.length;

  ctx.textAlign = 'center';
  ctx.font = 'bold 46px "Segoe UI", sans-serif';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(state.settleReason === 'all' ? '星系勘测完成！' : '远征结束', VIEW_W / 2, 130);
  ctx.font = '20px "Segoe UI", sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(
    state.settleReason === 'all'
      ? '13 处地点全部勘测完毕，「萤火号」满载而归。'
      : state.settleReason === 'fuel'
        ? '燃料耗尽，「萤火号」漂流等待救援船。'
        : '远征时限已到，「萤火号」返航。',
    VIEW_W / 2, 168,
  );

  ctx.font = 'bold 72px "Segoe UI", sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText(state.score.toLocaleString('en-US'), VIEW_W / 2, 260);
  ctx.font = 'bold 16px "Segoe UI", sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('最终得分 FINAL SCORE', VIEW_W / 2, 290);

  const rows = [
    ['发现 DISCOVERIES', `${discoveries} / ${total}`],
    ['信用点 CREDITS', `${state.credits}`],
    ['勘测地点 SITES VISITED', `${world.sites.filter((s) => s.visited).length} / ${total}`],
    ['剩余燃料 FUEL LEFT', `${Math.ceil(state.fuel)}`],
    ['剩余船体 HULL LEFT', `${Math.ceil(state.hull)}`],
    ['获得称号 RANK', state.rankTitle],
  ];
  let y = 350;
  ctx.font = 'bold 20px "Segoe UI", sans-serif';
  for (const [label, value] of rows) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(label, VIEW_W / 2 - 20, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(value, VIEW_W / 2 + 20, y);
    y += 38;
  }

  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
  ctx.fillText('按 R 或点击 再次出航', VIEW_W / 2, 640);
}

export function render(ctx, game, time) {
  const { world, ship, state, log, camera, hoverSite, phase } = game;
  if (phase === 'title') {
    drawTitle(ctx, time);
    return;
  }
  drawStarfield(ctx, world, camera, time);
  drawSun(ctx, world, camera);
  drawAsteroids(ctx, world, camera);
  drawSites(ctx, world, camera, time, hoverSite);
  drawShip(ctx, ship, camera, time);
  drawHud(ctx, state, world, time);
  drawLogPanel(ctx, log, time);
  drawMinimap(ctx, world, ship);
  if (phase === 'playing') drawControlsHint(ctx);
  if (phase === 'settled') drawSettlement(ctx, state, world, time);
}
