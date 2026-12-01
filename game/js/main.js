// main.js — EMBER DRIFT boot and frame loop.
// One job: own the state machine (title → playing → dying → game over),
// run the fixed-step loop, and hand input, world and rendering to each other.

import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { createWorld, startRun, updateWorld, ARENA_W, ARENA_H } from './world.js';
import { drawWorld } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const world = createWorld();
const input = createInput(canvas);
const sound = createSoundBank();

// The playtest harness (and curious players) can read live state here.
// Screenshots and playtests drive the real game through this handle.
window.__ember = { world, startRun: () => startRun(world) };
window.__shotReady = true;

let last = performance.now();
let paused = false;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;

  const snap = input.poll();
  sound.unlock();

  if (snap.mute) {
    const muted = sound.toggleMute();
    world.banner = { text: muted ? 'SOUND OFF' : 'SOUND ON', sub: '', t: 0, life: 1 };
  }

  if (world.mode === 'title') {
    world.time += dt;
    if (snap.space || snap.enter || snap.click) {
      sound.blip();
      startRun(world);
    }
  } else if (world.mode === 'gameover') {
    world.time += dt;
    if (snap.restart || snap.space || snap.enter || snap.click) {
      sound.blip();
      startRun(world);
    }
  } else if (snap.pause) {
    paused = !paused;
    world.mode = paused ? 'paused' : world.modeBeforePause;
    if (!paused) world.modeBeforePause = 'playing';
  } else if (world.mode === 'paused') {
    // Frozen: the frame still draws, nothing simulates.
  } else {
    if (snap.restart) {
      sound.blip();
      startRun(world);
    } else {
      if (world.mode === 'playing') world.modeBeforePause = 'playing';
      updateWorld(world, snap, dt, sound);
    }
  }

  drawWorld(ctx, world);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Keep the canvas at its 960x640 game units, 1:1 with the backing store,
// so mouse coordinates, drawing and screenshots all agree.
canvas.width = ARENA_W;
canvas.height = ARENA_H;
ctx.imageSmoothingEnabled = true;
