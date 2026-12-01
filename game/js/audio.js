// audio.js — all of EMBER DRIFT's sound, synthesized live with WebAudio.
// No audio files: every blip, sweep and boom is an oscillator or a noise
// buffer built at runtime, so the game loads nothing over the network.

/** Build a SoundBank. It stays silent until unlock() runs on a user gesture. */
export function createSoundBank() {
  let ctx = null;
  let master = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 0.4);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return true;
    } catch {
      return false;
    }
  }

  /** Call from a key/click handler so the browser allows sound. */
  function unlock() {
    if (ensure() && ctx.state === 'suspended') void ctx.resume();
  }

  function tone(freqStart, freqEnd, duration, type, volume, when = 0) {
    if (!ensure() || muted || !ctx || !master) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noise(duration, volume, filterFreq) {
    if (!ensure() || muted || !ctx || !master || !noiseBuffer) return;
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() { return muted; },
    /** Ember orb collected; pitch climbs with the slingshot multiplier. */
    collect(multiplier) {
      const base = 620 + multiplier * 90;
      tone(base, base * 1.6, 0.12, 'sine', 0.5);
      tone(base * 2, base * 2.4, 0.08, 'triangle', 0.18, 0.03);
    },
    /** Risk meter filled: a bright two-note chime. */
    overdriveReady() {
      tone(880, 880, 0.1, 'square', 0.16);
      tone(1320, 1320, 0.16, 'square', 0.16, 0.09);
    },
    /** Slingshot around a gravity well: a rising whoosh. */
    sling(multiplier) {
      tone(220 + multiplier * 60, 900 + multiplier * 120, 0.28, 'sawtooth', 0.2);
    },
    /** Ship destroyed: a low boom. */
    death() {
      noise(0.5, 0.7, 900);
      tone(220, 40, 0.5, 'sawtooth', 0.45);
    },
    /** Wave cleared: a three-note fanfare. */
    waveClear() {
      [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.3, i * 0.09));
    },
    /** UI click / launch. */
    blip() {
      tone(440, 660, 0.07, 'square', 0.18);
    },
  };
}
