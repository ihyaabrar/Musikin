import { rng, pick } from './random.js';
import { encodeWav } from './wav.js';

const SR = 22050;
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  majorPent: [0, 2, 4, 7, 9],
  minorPent: [0, 3, 5, 7, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
};
const PROGRESSIONS = [[0, 5, 3, 4], [0, 3, 4, 3], [0, 4, 5, 3], [5, 3, 0, 4]];
const TRANSPOSE = [0, 2, -3, 5, -2];

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const noteAt = (scale, root, degree) => {
  const n = scale.length;
  const oct = Math.floor(degree / n);
  return root + scale[((degree % n) + n) % n] + 12 * oct;
};

function envelope(ctx, t, { a = 0.01, d = 0.3, s = 0, r = 0.2, peak = 0.3, hold = 0 }) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  if (s > 0) {
    g.gain.exponentialRampToValueAtTime(Math.max(peak * s, 0.0002), t + a + d);
    g.gain.setValueAtTime(Math.max(peak * s, 0.0002), t + a + d + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d + hold + r);
  } else {
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  return g;
}

function osc(ctx, type, freq, t, stop, detune = 0) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  o.detune.value = detune;
  o.start(t);
  o.stop(stop);
  return o;
}

const VOICES = {
  keys(ctx, out, f, t, len) {
    const g = envelope(ctx, t, { a: 0.008, d: 1.6, peak: 0.16 });
    osc(ctx, 'triangle', f, t, t + 1.8).connect(g);
    const g2 = envelope(ctx, t, { a: 0.008, d: 0.8, peak: 0.05 });
    osc(ctx, 'sine', f * 2, t, t + 1).connect(g2);
    g.connect(out); g2.connect(out);
  },
  // No per-note filter: a short triangle plus a faster octave reads as a pluck and renders fast.
  pluck(ctx, out, f, t) {
    const g = envelope(ctx, t, { a: 0.004, d: 0.45, peak: 0.16 });
    osc(ctx, 'triangle', f, t, t + 0.5).connect(g);
    const g2 = envelope(ctx, t, { a: 0.002, d: 0.12, peak: 0.06 });
    osc(ctx, 'square', f * 2, t, t + 0.15).connect(g2);
    g.connect(out); g2.connect(out);
  },
  bell(ctx, out, f, t) {
    const g = envelope(ctx, t, { a: 0.003, d: 2.4, peak: 0.1 });
    osc(ctx, 'sine', f, t, t + 2.5).connect(g);
    const g2 = envelope(ctx, t, { a: 0.003, d: 0.9, peak: 0.035 });
    osc(ctx, 'sine', f * 2.76, t, t + 1).connect(g2);
    g.connect(out); g2.connect(out);
  },
  // Kept to one oscillator and no filter: pads overlap a lot and dominate render time.
  pad(ctx, out, f, t, len) {
    const g = envelope(ctx, t, { a: Math.min(1.2, len / 3), d: 0.4, s: 0.8, hold: len * 0.4, r: 1, peak: 0.09 });
    osc(ctx, 'triangle', f, t, t + len + 1.6).connect(g);
    g.connect(out);
  },
};

function noiseBuffer(ctx) {
  const b = ctx.createBuffer(1, SR, SR);
  const d = b.getChannelData(0);
  const r = rng(7);
  for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
  return b;
}

function bus(ctx, out, type, freq) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.connect(out);
  return f;
}

// Noise hits share one filter per sound (a bus) so render cost stays flat.
function hit(ctx, filterBus, noise, t, { decay, peak }) {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const g = envelope(ctx, t, { a: 0.002, d: decay, peak });
  src.connect(g).connect(filterBus);
  src.start(t);
  src.stop(t + decay + 0.05);
}

function kick(ctx, out, t, peak = 0.5) {
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(120, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
  const g = envelope(ctx, t, { a: 0.002, d: 0.3, peak });
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.35);
}

// Renders a generated track to a WAV Blob. Same id, same audio.
export async function renderTrack(track) {
  const { recipe, variant, duration, id } = track;
  const rand = rng(id);
  const ctx = new OfflineAudioContext(1, SR * duration, SR);
  const comp = ctx.createDynamicsCompressor();
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, 0);
  master.gain.exponentialRampToValueAtTime(0.9, 1);
  master.gain.setValueAtTime(0.9, duration - 3);
  master.gain.exponentialRampToValueAtTime(0.0001, duration - 0.05);
  master.connect(comp).connect(ctx.destination);

  const scale = SCALES[recipe.scale];
  const root = recipe.root + TRANSPOSE[variant % TRANSPOSE.length];
  const beat = 60 / (recipe.bpm + (variant - 2) * 3);
  const bar = beat * 4;
  const prog = pick(rand, PROGRESSIONS);
  const voice = VOICES[recipe.voice];
  const noise = recipe.drums ? noiseBuffer(ctx) : null;
  const hats = noise && bus(ctx, master, 'highpass', 7000);
  const brush = noise && bus(ctx, master, 'bandpass', 2500);
  const density = 0.35 + rand() * 0.35;
  let deg = scale.length + Math.floor(rand() * scale.length);

  for (let b = 0; b * bar < duration - 3; b++) {
    const t0 = b * bar;
    const chordDeg = prog[b % prog.length];
    // Pad bed: quiet chord every bar.
    for (const k of [0, 2, 4]) VOICES.pad(ctx, master, hz(noteAt(scale, root - 12, chordDeg + k)), t0, bar);
    // Bass on beats 1 and 3.
    for (const q of [0, 2]) {
      const f = hz(noteAt(scale, root - 24, chordDeg));
      const g = envelope(ctx, t0 + q * beat, { a: 0.01, d: beat * 1.6, peak: 0.16 });
      osc(ctx, 'sine', f, t0 + q * beat, t0 + q * beat + beat * 1.8).connect(g);
      g.connect(master);
    }
    // Melody: random walk on the scale, skipping the first bar so it opens on the bed.
    if (b > 0) {
      for (let s = 0; s < 8; s++) {
        if (rand() > density) continue;
        deg += Math.round((rand() - 0.5) * 4);
        deg = Math.max(scale.length - 2, Math.min(scale.length * 3, deg));
        voice(ctx, master, hz(noteAt(scale, root, deg)), t0 + s * (beat / 2), beat);
      }
    }
    if (noise) {
      for (let q = 0; q < 4; q++) {
        const t = t0 + q * beat;
        if (recipe.drums === 'beat' && q % 2 === 0) kick(ctx, master, t);
        if (recipe.drums === 'soft' && q === 0) kick(ctx, master, t, 0.3);
        if (recipe.drums === 'brush' && q % 2 === 1) hit(ctx, brush, noise, t, { decay: 0.25, peak: 0.08 });
        if (recipe.drums !== 'brush') hit(ctx, hats, noise, t + beat / 2, { decay: 0.05, peak: 0.05 });
      }
    }
  }

  const buffer = await ctx.startRendering();
  return new Blob([encodeWav(buffer.getChannelData(0), SR)], { type: 'audio/wav' });
}
