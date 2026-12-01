// world.js — EMBER DRIFT's rules: the ship, ember orbs, gravity wells,
// void mines, waves, risk and scoring. Pure game logic: no drawing here.

export const ARENA_W = 960;
export const ARENA_H = 640;

const SHIP_R = 13;
const ORB_R = 11;
const MINE_R = 20;
const WELL_RING = 130;
const THRUST = 1500;
const MAX_SPEED = 520;
const NEAR_MISS_R = 88;

const rand = (min, max) => min + Math.random() * (max - min);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

/** How many orbs clear wave n. */
export function waveTarget(wave) {
  return 5 + wave * 2;
}

/** A fresh world: title screen, ship parked at the centre. */
export function createWorld() {
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 42; i++) {
      stars.push({
        x: Math.random() * ARENA_W,
        y: Math.random() * ARENA_H,
        layer,
        size: layer === 0 ? 1 : layer === 1 ? 1.6 : 2.4,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
  }
  const world = {
    mode: 'title', // title | playing | dying | gameover | paused
    modeBeforePause: 'playing',
    time: 0,
    score: 0,
    best: 0,
    lives: 3,
    wave: 1,
    multiplier: 1,
    multTimer: 0,
    risk: 0,
    overdrive: 0,
    orbsCollected: 0,
    waveCollected: 0,
    target: waveTarget(1),
    ship: { x: ARENA_W / 2, y: ARENA_H / 2, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 0 },
    orbs: [],
    mines: [],
    wells: [],
    particles: [],
    floaters: [],
    stars,
    banner: null, // { text, sub, t }
    deathReason: '',
    dyingTimer: 0,
    shake: 0,
    flash: 0,
  };
  seedField(world);
  return world;
}

function seedField(world) {
  world.orbs = [];
  world.mines = [];
  world.wells = [];
  for (let i = 0; i < 7; i++) spawnOrb(world);
  spawnWaveHazards(world, 1);
}

/** Mines and wells for a wave, kept clear of the ship's spawn point. */
function spawnWaveHazards(world, wave) {
  const mineCount = Math.min(3 + wave * 2, 16);
  const wellCount = Math.min(2 + Math.floor(wave / 2), 4);
  while (world.mines.length < mineCount) {
    const x = rand(50, ARENA_W - 50);
    const y = rand(70, ARENA_H - 50);
    if (dist(x, y, ARENA_W / 2, ARENA_H / 2) < 190) continue;
    world.mines.push({
      x, y,
      vx: rand(-26, 26), vy: rand(-22, 22),
      spin: rand(-1.2, 1.2), angle: rand(0, Math.PI * 2),
      pulse: rand(0, Math.PI * 2),
    });
  }
  while (world.wells.length < wellCount) {
    const x = rand(120, ARENA_W - 120);
    const y = rand(130, ARENA_H - 120);
    if (dist(x, y, ARENA_W / 2, ARENA_H / 2) < 210) continue;
    if (world.wells.some((w) => dist(x, y, w.x, w.y) < 260)) continue;
    world.wells.push({ x, y, r: rand(26, 34), spin: rand(0.6, 1.4), slingReady: true, slingCooldown: 0 });
  }
}

function spawnOrb(world) {
  world.orbs.push({
    x: rand(40, ARENA_W - 40),
    y: rand(70, ARENA_H - 40),
    vx: rand(-12, 12),
    vy: rand(-10, 10),
    phase: rand(0, Math.PI * 2),
    hue: rand(18, 42),
  });
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, t: 0, life: 1.1 });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = rand(speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      t: 0, life: rand(0.4, 0.9),
      size: rand(2, 5), color,
    });
  }
}

/** Start a brand-new run from the title or game-over screen. */
export function startRun(world) {
  world.score = 0;
  world.lives = 3;
  world.wave = 1;
  world.multiplier = 1;
  world.multTimer = 0;
  world.risk = 0;
  world.overdrive = 0;
  world.orbsCollected = 0;
  world.waveCollected = 0;
  world.target = waveTarget(1);
  world.ship = { x: ARENA_W / 2, y: ARENA_H / 2, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 2 };
  world.deathReason = '';
  world.banner = { text: 'WAVE 1', sub: `collect ${world.target} embers`, t: 0, life: 2 };
  world.floaters = [];
  world.particles = [];
  seedField(world);
  world.mode = 'playing';
}

/** The ship is destroyed: lose a life, or end the run. */
function destroyShip(world, sound) {
  world.lives -= 1;
  world.deathReason = 'SHATTERED BY A VOID MINE';
  world.shake = 14;
  world.flash = 0.5;
  burst(world, world.ship.x, world.ship.y, '#ffb347', 42, 320);
  burst(world, world.ship.x, world.ship.y, '#ff4d2e', 26, 220);
  burst(world, world.ship.x, world.ship.y, '#ffffff', 12, 420);
  sound.death();
  if (world.lives <= 0) {
    world.mode = 'dying';
    world.dyingTimer = 1.6;
    world.best = Math.max(world.best, world.score);
  } else {
    world.mode = 'dying';
    world.dyingTimer = 1.3;
  }
}

function respawnShip(world) {
  world.ship = { x: ARENA_W / 2, y: ARENA_H / 2, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 2.5 };
  world.mode = 'playing';
}

function clearWave(world, sound) {
  const bonus = 100 * world.wave;
  world.score += bonus;
  sound.waveClear();
  world.banner = {
    text: `WAVE ${world.wave} CLEAR`,
    sub: `bonus +${bonus}  ·  the drift gets faster`,
    t: 0, life: 2.2,
  };
  burst(world, ARENA_W / 2, ARENA_H / 2, '#ffb347', 30, 260);
  world.wave += 1;
  world.waveCollected = 0;
  world.target = waveTarget(world.wave);
  world.multTimer = Math.max(world.multTimer, 2);
  spawnWaveHazards(world, world.wave);
}

/** One simulation step while playing. `input` is the frame's poll() snapshot. */
export function updateWorld(world, input, dt, sound) {
  world.time += dt;
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.4);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
  if (world.banner) {
    world.banner.t += dt;
    if (world.banner.t >= world.banner.life) world.banner = null;
  }
  updateParticles(world, dt);

  if (world.mode === 'dying') {
    world.dyingTimer -= dt;
    if (world.dyingTimer <= 0) {
      if (world.lives <= 0) world.mode = 'gameover';
      else respawnShip(world);
    }
    return;
  }
  if (world.mode !== 'playing') return;

  const ship = world.ship;

  // --- steering: keys, or hold the mouse to thrust toward the cursor ---
  let tx = 0;
  let ty = 0;
  if (input.thrust) {
    tx = input.thrust.x;
    ty = input.thrust.y;
  } else if (input.mouse.down && input.mouse.inside) {
    const dx = input.mouse.x - ship.x;
    const dy = input.mouse.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      tx = dx / d;
      ty = dy / d;
    }
  }
  if (tx !== 0 || ty !== 0) {
    ship.vx += tx * THRUST * dt;
    ship.vy += ty * THRUST * dt;
    ship.angle = Math.atan2(ty, tx);
    if (Math.random() < 0.6) {
      world.particles.push({
        x: ship.x - Math.cos(ship.angle) * 14,
        y: ship.y - Math.sin(ship.angle) * 14,
        vx: -Math.cos(ship.angle) * 90 + rand(-20, 20),
        vy: -Math.sin(ship.angle) * 90 + rand(-20, 20),
        t: 0, life: 0.35, size: rand(2, 4), color: '#ff9a3d',
      });
    }
  }

  // --- gravity wells pull the ship; a fast pass slingshots the multiplier ---
  for (const well of world.wells) {
    const dx = well.x - ship.x;
    const dy = well.y - ship.y;
    const d = Math.max(40, Math.hypot(dx, dy));
    const pull = clamp(42000 / d - 120, 0, 1100);
    ship.vx += (dx / d) * pull * dt;
    ship.vy += (dy / d) * pull * dt;
    well.slingCooldown = Math.max(0, well.slingCooldown - dt);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (d < WELL_RING && speed > 320 && well.slingCooldown <= 0) {
      well.slingCooldown = 2.5;
      if (world.multiplier < 5) {
        world.multiplier += 1;
        world.multTimer = 4;
        addFloater(world, ship.x, ship.y - 26, `SLINGSHOT x${world.multiplier}!`, '#c98bff');
        sound.sling(world.multiplier);
        burst(world, ship.x, ship.y, '#c98bff', 14, 200);
      } else {
        world.score += 25;
        addFloater(world, ship.x, ship.y - 26, '+25 SLING', '#c98bff');
      }
    }
  }

  // --- drag, speed cap, arena walls (soft bounce) ---
  const drag = Math.exp(-0.45 * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < SHIP_R + 4) { ship.x = SHIP_R + 4; ship.vx = Math.abs(ship.vx) * 0.7; }
  if (ship.x > ARENA_W - SHIP_R - 4) { ship.x = ARENA_W - SHIP_R - 4; ship.vx = -Math.abs(ship.vx) * 0.7; }
  if (ship.y < 56) { ship.y = 56; ship.vy = Math.abs(ship.vy) * 0.7; }
  if (ship.y > ARENA_H - SHIP_R - 4) { ship.y = ARENA_H - SHIP_R - 4; ship.vy = -Math.abs(ship.vy) * 0.7; }

  if (ship.invuln > 0) ship.invuln -= dt;
  if (world.multTimer > 0) {
    world.multTimer -= dt;
    if (world.multTimer <= 0) world.multiplier = 1;
  }
  if (world.overdrive > 0) world.overdrive -= dt;

  // --- ember orbs: drift, collect, keep the field stocked ---
  for (let i = world.orbs.length - 1; i >= 0; i--) {
    const orb = world.orbs[i];
    orb.phase += dt * 3;
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    if (orb.x < 20 || orb.x > ARENA_W - 20) orb.vx *= -1;
    if (orb.y < 60 || orb.y > ARENA_H - 20) orb.vy *= -1;
    if (dist(ship.x, ship.y, orb.x, orb.y) < SHIP_R + ORB_R + 4) {
      const value = 10 * world.multiplier * (world.overdrive > 0 ? 5 : 1);
      world.score += value;
      world.orbsCollected += 1;
      world.waveCollected += 1;
      addFloater(world, orb.x, orb.y - 16, `+${value}`, world.overdrive > 0 ? '#7dffb0' : '#ffd27d');
      burst(world, orb.x, orb.y, '#ffcf5e', 10, 140);
      sound.collect(world.multiplier);
      world.orbs.splice(i, 1);
      if (world.waveCollected >= world.target) {
        clearWave(world, sound);
      }
    }
  }
  while (world.orbs.length < 7) spawnOrb(world);

  // --- void mines: drift, near-miss charges risk, touch destroys ---
  for (const mine of world.mines) {
    mine.angle += mine.spin * dt;
    mine.pulse += dt * 4;
    mine.x += mine.vx * dt;
    mine.y += mine.vy * dt;
    if (mine.x < MINE_R + 4 || mine.x > ARENA_W - MINE_R - 4) mine.vx *= -1;
    if (mine.y < 60 || mine.y > ARENA_H - MINE_R - 4) mine.vy *= -1;
    const d = dist(ship.x, ship.y, mine.x, mine.y);
    if (ship.invuln <= 0 && d < SHIP_R + MINE_R - 2) {
      destroyShip(world, sound);
      return;
    }
    if (ship.invuln <= 0 && d < NEAR_MISS_R && world.overdrive <= 0) {
      world.risk = Math.min(100, world.risk + 42 * dt);
      if (world.risk >= 100) {
        world.risk = 0;
        world.overdrive = 6;
        addFloater(world, ship.x, ship.y - 30, 'OVERDRIVE! ORBS x5', '#7dffb0');
        sound.overdriveReady();
      }
    }
  }

  // --- starfield parallax follows the ship's drift ---
  for (const star of world.stars) {
    star.twinkle += dt * 2;
    star.x -= ship.vx * dt * 0.02 * (star.layer + 1);
    star.y -= ship.vy * dt * 0.02 * (star.layer + 1);
    if (star.x < 0) star.x += ARENA_W;
    if (star.x > ARENA_W) star.x -= ARENA_W;
    if (star.y < 0) star.y += ARENA_H;
    if (star.y > ARENA_H) star.y -= ARENA_H;
  }
}

function updateParticles(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-2 * dt);
    p.vy *= Math.exp(-2 * dt);
    if (p.t >= p.life) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.t += dt;
    f.y -= 34 * dt;
    if (f.t >= f.life) world.floaters.splice(i, 1);
  }
}
