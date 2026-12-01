// render.js — everything EMBER DRIFT shows: the starfield, the ship, orbs,
// mines, gravity wells, particles, the HUD (score top-centre, lives top-left,
// wave top-right), and the title / game-over screens. Drawing only.

import { ARENA_W, ARENA_H } from './world.js';

const TAU = Math.PI * 2;

/** Draw one frame of `world` onto `ctx`. */
export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackdrop(ctx, world);
  for (const well of world.wells) drawWell(ctx, well, world.time);
  for (const orb of world.orbs) drawOrb(ctx, orb);
  for (const mine of world.mines) drawMine(ctx, mine);
  if (world.mode !== 'gameover') drawShip(ctx, world);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  ctx.restore();

  drawHud(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 80, 40, ${world.flash * 0.35})`;
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  }
  if (world.banner) drawBanner(ctx, world);
  if (world.mode === 'title') drawTitle(ctx, world);
  if (world.mode === 'gameover') drawGameOver(ctx, world);
  if (world.mode === 'paused') drawPaused(ctx);
  if (world.mode === 'dying' && world.lives > 0) drawDeathNote(ctx, world);
}

function drawBackdrop(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, ARENA_H);
  g.addColorStop(0, '#12082b');
  g.addColorStop(0.55, '#0a0618');
  g.addColorStop(1, '#160a24');
  ctx.fillStyle = g;
  ctx.fillRect(-20, -20, ARENA_W + 40, ARENA_H + 40);

  // Two soft nebula glows, fixed in the sky so the field feels deep.
  nebula(ctx, 190, 150, 260, 'rgba(120, 40, 200, 0.20)');
  nebula(ctx, 780, 470, 300, 'rgba(255, 90, 20, 0.12)');
  nebula(ctx, 700, 120, 200, 'rgba(30, 120, 220, 0.12)');

  for (const star of world.stars) {
    const a = 0.35 + 0.4 * Math.abs(Math.sin(star.twinkle));
    ctx.globalAlpha = a * (0.5 + star.layer * 0.25);
    ctx.fillStyle = star.layer === 2 ? '#ffe9c4' : '#cdbfff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function nebula(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawShip(ctx, world) {
  const ship = world.ship;
  if (world.mode === 'dying') return;
  if (ship.invuln > 0 && Math.floor(world.time * 12) % 2 === 0) return; // blink while safe
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // Glow.
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  g.addColorStop(0, 'rgba(255, 180, 60, 0.55)');
  g.addColorStop(1, 'rgba(255, 180, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, TAU);
  ctx.fill();
  // Spark-ship: a dart with ember-orange hull and a hot core.
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fillStyle = '#ffb347';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#fff3d6';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(2, 0, 4, 0, TAU);
  ctx.fillStyle = '#fff3d6';
  ctx.fill();
  ctx.restore();
}

function drawOrb(ctx, orb) {
  const pulse = 1 + 0.18 * Math.sin(orb.phase);
  const r = 11 * pulse;
  const g = ctx.createRadialGradient(orb.x, orb.y, 1, orb.x, orb.y, r * 2.4);
  g.addColorStop(0, 'rgba(255, 220, 120, 0.9)');
  g.addColorStop(0.4, `hsla(${orb.hue}, 100%, 60%, 0.55)`);
  g.addColorStop(1, 'rgba(255, 120, 20, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, r * 2.4, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, r * 0.55, 0, TAU);
  ctx.fillStyle = '#fff8e0';
  ctx.fill();
}

function drawMine(ctx, mine) {
  const danger = 0.55 + 0.45 * Math.sin(mine.pulse);
  ctx.save();
  ctx.translate(mine.x, mine.y);
  // Warning halo: the eye should find the nearest threat first.
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  g.addColorStop(0, `rgba(255, 40, 60, ${0.34 * danger})`);
  g.addColorStop(1, 'rgba(255, 40, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, TAU);
  ctx.fill();
  // Spiked void mine.
  ctx.rotate(mine.angle);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const a2 = ((i + 0.5) / 8) * TAU;
    ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
    ctx.lineTo(Math.cos(a2) * 15, Math.sin(a2) * 15);
  }
  ctx.closePath();
  ctx.fillStyle = '#1a0b16';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ff2e4d';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, TAU);
  ctx.fillStyle = `rgba(255, 46, 77, ${0.65 + 0.35 * danger})`;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, TAU);
  ctx.fillStyle = '#ffd7de';
  ctx.fill();
  ctx.restore();
}

function drawWell(ctx, well, time) {
  ctx.save();
  ctx.translate(well.x, well.y);
  // Slingshot ring: fly inside it, fast, and the multiplier climbs.
  ctx.beginPath();
  ctx.arc(0, 0, 130, 0, TAU);
  ctx.setLineDash([10, 14]);
  ctx.lineDashOffset = -time * 26;
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(201, 139, 255, 0.4)';
  ctx.stroke();
  ctx.setLineDash([]);
  // Swirling core.
  for (let ring = 0; ring < 3; ring++) {
    ctx.beginPath();
    ctx.arc(0, 0, well.r - ring * 7, 0, TAU);
    ctx.lineWidth = 3;
    ctx.strokeStyle = ring === 0 ? '#e6c8ff' : 'rgba(150, 70, 255, 0.7)';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, TAU);
  ctx.fillStyle = '#0a0218';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#c98bff';
  ctx.stroke();
  // Orbiting sparks show the pull direction.
  for (let i = 0; i < 3; i++) {
    const a = time * well.spin + (i / 3) * TAU;
    const r = 52 + i * 16;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 3, 0, TAU);
    ctx.fillStyle = '#d9aaff';
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = '800 18px "Segoe UI", Arial, sans-serif';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- HUD

function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = 'rgba(5, 2, 14, 0.72)';
  ctx.fillRect(0, 0, ARENA_W, 48);
  ctx.fillStyle = '#ff7a1a';
  ctx.fillRect(0, 48, ARENA_W, 2);

  // Lives: little spark-ships, top-left.
  ctx.textAlign = 'left';
  ctx.font = '800 13px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#b9a8d8';
  ctx.fillText('LIVES', 16, 20);
  for (let i = 0; i < 3; i++) {
    const x = 24 + i * 26;
    const y = 36;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-5, -6);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fillStyle = i < world.lives ? '#ffb347' : 'rgba(120, 100, 140, 0.35)';
    ctx.fill();
    ctx.restore();
  }

  // Score: big, top-centre.
  ctx.textAlign = 'center';
  ctx.font = '800 15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#b9a8d8';
  ctx.fillText('SCORE', ARENA_W / 2, 19);
  ctx.font = '800 26px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(String(world.score).padStart(6, '0'), ARENA_W / 2, 43);

  // Wave: top-right.
  ctx.textAlign = 'right';
  ctx.font = '800 15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#b9a8d8';
  ctx.fillText('WAVE', ARENA_W - 16, 19);
  ctx.font = '800 26px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#c98bff';
  ctx.fillText(String(world.wave), ARENA_W - 16, 43);

  // Bottom bar: risk meter (left), wave progress (centre), multiplier (right).
  ctx.fillStyle = 'rgba(5, 2, 14, 0.72)';
  ctx.fillRect(0, ARENA_H - 34, ARENA_W, 34);
  ctx.fillStyle = '#ff7a1a';
  ctx.fillRect(0, ARENA_H - 34, ARENA_W, 2);

  ctx.textAlign = 'left';
  ctx.font = '800 12px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = world.overdrive > 0 ? '#7dffb0' : '#b9a8d8';
  ctx.fillText(world.overdrive > 0 ? `OVERDRIVE ${Math.ceil(world.overdrive)}s` : 'RISK', 16, ARENA_H - 13);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(70, ARENA_H - 24, 130, 12);
  ctx.fillStyle = world.overdrive > 0 ? '#7dffb0' : '#ff4d6d';
  ctx.fillRect(70, ARENA_H - 24, 130 * (world.overdrive > 0 ? 1 : world.risk / 100), 12);

  ctx.textAlign = 'center';
  ctx.font = '800 13px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#b9a8d8';
  ctx.fillText(`EMBERS  ${world.waveCollected} / ${world.target}`, ARENA_W / 2, ARENA_H - 12);

  ctx.textAlign = 'right';
  ctx.font = '800 16px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = world.multiplier > 1 ? '#ffd27d' : '#b9a8d8';
  ctx.fillText(`MULT x${world.multiplier}`, ARENA_W - 16, ARENA_H - 11);
}

function drawBanner(ctx, world) {
  const b = world.banner;
  const alpha = b.t < 0.2 ? b.t / 0.2 : b.t > b.life - 0.4 ? (b.life - b.t) / 0.4 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.textAlign = 'center';
  ctx.font = '800 44px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.shadowColor = 'rgba(255, 140, 0, 0.8)';
  ctx.shadowBlur = 22;
  ctx.fillText(b.text, ARENA_W / 2, 250);
  ctx.shadowBlur = 0;
  ctx.font = '600 18px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(b.sub, ARENA_W / 2, 282);
  ctx.restore();
}

function drawDeathNote(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = '800 26px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ff5b6e';
  ctx.shadowColor = 'rgba(255, 40, 60, 0.8)';
  ctx.shadowBlur = 16;
  ctx.fillText(world.deathReason, ARENA_W / 2, 300);
  ctx.shadowBlur = 0;
  if (world.lives > 0) {
    ctx.font = '600 17px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText(`— ${world.lives} ${world.lives === 1 ? 'life' : 'lives'} left —`, ARENA_W / 2, 330);
  }
}

// ---------------------------------------------------------------- screens

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(5, 2, 14, 0.78)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ff7a1a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5, 2, 14, 0.55)';
  ctx.fillRect(0, 48, ARENA_W, ARENA_H - 82);
  ctx.textAlign = 'center';

  ctx.font = '800 64px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.shadowColor = 'rgba(255, 140, 0, 0.9)';
  ctx.shadowBlur = 30;
  ctx.fillText('EMBER DRIFT', ARENA_W / 2, 190);
  ctx.shadowBlur = 0;

  ctx.font = '600 20px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#e8dcff';
  ctx.fillText('Pilot a spark-ship through a collapsing starfield.', ARENA_W / 2, 232);

  panel(ctx, ARENA_W / 2 - 330, 262, 660, 148);
  ctx.font = '600 17px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffd27d';
  ctx.fillText('◆  Collect ember orbs to score — clear the wave to advance', ARENA_W / 2, 296);
  ctx.fillStyle = '#c98bff';
  ctx.fillText('◆  Slingshot fast past a gravity well to raise your multiplier', ARENA_W / 2, 324);
  ctx.fillStyle = '#ff5b6e';
  ctx.fillText('◆  Skim a void mine to charge RISK — touch one and you burn', ARENA_W / 2, 352);
  ctx.fillStyle = '#b9a8d8';
  ctx.fillText('WASD / arrows to thrust · hold mouse to steer · 3 lives', ARENA_W / 2, 384);

  const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.font = '800 24px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', ARENA_W / 2, 470);
  ctx.globalAlpha = 1;

  if (world.best > 0) {
    ctx.font = '600 16px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#b9a8d8';
    ctx.fillText(`BEST SCORE  ${String(world.best).padStart(6, '0')}`, ARENA_W / 2, 508);
  }
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(5, 2, 14, 0.66)';
  ctx.fillRect(0, 48, ARENA_W, ARENA_H - 82);
  ctx.textAlign = 'center';

  ctx.font = '800 58px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ff5b6e';
  ctx.shadowColor = 'rgba(255, 40, 60, 0.9)';
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', ARENA_W / 2, 200);
  ctx.shadowBlur = 0;

  ctx.font = '600 18px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffd7de';
  ctx.fillText(world.deathReason || 'THE DRIFT CLAIMS ANOTHER SPARK', ARENA_W / 2, 236);

  panel(ctx, ARENA_W / 2 - 260, 268, 520, 150);
  ctx.font = '800 15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#b9a8d8';
  ctx.fillText('FINAL SCORE', ARENA_W / 2, 296);
  ctx.font = '800 44px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(String(world.score).padStart(6, '0'), ARENA_W / 2, 344);
  ctx.font = '600 17px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#e8dcff';
  ctx.fillText(`WAVE ${world.wave}  ·  ${world.orbsCollected} embers collected`, ARENA_W / 2, 386);

  const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.font = '800 24px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS R TO FLY AGAIN', ARENA_W / 2, 480);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 2, 14, 0.6)';
  ctx.fillRect(0, 48, ARENA_W, ARENA_H - 82);
  ctx.textAlign = 'center';
  ctx.font = '800 44px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('PAUSED', ARENA_W / 2, 300);
  ctx.font = '600 18px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#b9a8d8';
  ctx.fillText('Press P to keep drifting', ARENA_W / 2, 336);
}
