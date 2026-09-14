// Synthetic audio generator using Web Audio API (No external sound files required)

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

/**
 * Sparkling ascending chime when teacher rewards +1 star / point
 */
export function playStarChime() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime + index * 0.08);

    gain.gain.setValueAtTime(0.001, ctx.currentTime + index * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + index * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + index * 0.08 + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime + index * 0.08);
    osc.stop(ctx.currentTime + index * 0.08 + 0.36);
  });
}

/**
 * Rapid tick sound during random student picker
 */
export function playRollTick() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(800 + Math.random() * 200, ctx.currentTime);

  gain.gain.setValueAtTime(0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.05);
}

/**
 * Victory fanfare when a student is selected by the random calling wheel
 */
export function playWinnerFanfare() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const chords = [
    { freq: 440.0, time: 0 },       // A4
    { freq: 554.37, time: 0.12 },   // C#5
    { freq: 659.25, time: 0.24 },   // E5
    { freq: 880.0, time: 0.36 },    // A5 (long)
  ];

  chords.forEach((item, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(item.freq, ctx.currentTime + item.time);

    const dur = index === chords.length - 1 ? 0.6 : 0.18;
    gain.gain.setValueAtTime(0.01, ctx.currentTime + item.time);
    gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + item.time + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + item.time + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime + item.time);
    osc.stop(ctx.currentTime + item.time + dur + 0.01);
  });
}

/**
 * Gentle double-beep for attendance change or reminder
 */
export function playSoftBeep() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(600, ctx.currentTime);

  gain.gain.setValueAtTime(0.1, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.09);
}
