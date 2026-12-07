// Sound: tiny synthesized blips from the Web Audio API, no audio files.
// Everything is created lazily on the first user gesture, so a silent
// screenshot run never trips over autoplay rules.

let ctx = null;
let muted = false;

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

export function unlockAudio() {
  const ac = audio();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

function tone(freq, duration, type, gainValue, slideTo) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + duration);
    gain.gain.setValueAtTime(gainValue || 0.06, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration + 0.02);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

export function playThrustTick() {
  tone(90, 0.08, 'sawtooth', 0.015);
}

export function playScanTick(progress) {
  tone(520 + progress * 420, 0.07, 'sine', 0.04);
}

export function playDiscovery() {
  tone(523, 0.14, 'sine', 0.07);
  setTimeout(() => tone(659, 0.16, 'sine', 0.07), 90);
  setTimeout(() => tone(784, 0.26, 'sine', 0.08), 190);
}

export function playDock() {
  tone(392, 0.12, 'triangle', 0.06);
  setTimeout(() => tone(523, 0.2, 'triangle', 0.06), 110);
}

export function playHit() {
  tone(140, 0.18, 'square', 0.07, 60);
}

export function playAlarm() {
  tone(880, 0.12, 'square', 0.045);
  setTimeout(() => tone(660, 0.12, 'square', 0.045), 140);
}

export function playSettle() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((n, i) => setTimeout(() => tone(n, 0.3, 'sine', 0.07), i * 130));
}

export function setMuted(value) {
  muted = value;
}
