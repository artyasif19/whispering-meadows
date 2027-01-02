import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('E:/WhisperingMeadowsGodot/assets/audio');
const BGM_DIR = path.join(ROOT, 'bgm');
const SFX_DIR = path.join(ROOT, 'sfx');
fs.mkdirSync(BGM_DIR, { recursive: true });
fs.mkdirSync(SFX_DIR, { recursive: true });

const SR = 44100;

function writeWavStereo(filePath, L, R) {
  const n = L.length;
  const buf = Buffer.allocUnsafe(44 + n * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 4, 40);

  for (let i = 0; i < n; i++) {
    const l = Math.max(-0.98, Math.min(0.98, Math.tanh(L[i])));
    const r = Math.max(-0.98, Math.min(0.98, Math.tanh(R[i])));
    buf.writeInt16LE((l * 32767) | 0, 44 + i * 4);
    buf.writeInt16LE((r * 32767) | 0, 44 + i * 4 + 2);
  }
  fs.writeFileSync(filePath, buf);
}

function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function mixPluck(L, R, midi, startSec, durSec, amp = 0.22, pan = 0) {
  const hz = midiToHz(midi);
  const s0 = Math.max(0, Math.floor(startSec * SR));
  const s1 = Math.min(L.length, Math.floor((startSec + durSec) * SR));
  const lg = amp * Math.cos((pan + 1) * 0.25 * Math.PI);
  const rg = amp * Math.sin((pan + 1) * 0.25 * Math.PI);
  for (let i = s0; i < s1; i++) {
    const t = (i - s0) / SR;
    const att = Math.min(1, t / 0.008);
    const dec = Math.exp(-t * 3.1);
    const ph = 2 * Math.PI * hz * t;
    const body =
      Math.sin(ph) * 0.65 +
      Math.sin(ph * 2) * 0.24 * Math.exp(-t * 4.5) +
      Math.sin(ph * 3) * 0.09 * Math.exp(-t * 7.2) +
      Math.sin(ph * 4) * 0.04 * Math.exp(-t * 10);
    const val = body * att * dec;
    L[i] += val * lg;
    R[i] += val * rg;
  }
}

function mixFlute(L, R, midi, startSec, durSec, amp = 0.14, pan = 0) {
  const hz = midiToHz(midi);
  const s0 = Math.max(0, Math.floor(startSec * SR));
  const s1 = Math.min(L.length, Math.floor((startSec + durSec) * SR));
  const lg = amp * Math.cos((pan + 1) * 0.25 * Math.PI);
  const rg = amp * Math.sin((pan + 1) * 0.25 * Math.PI);
  for (let i = s0; i < s1; i++) {
    const t = (i - s0) / SR;
    const u = t / durSec;
    const env = Math.min(1, t / 0.08) * Math.min(1, (durSec - t) / 0.12);
    const vib = Math.sin(2 * Math.PI * 5.2 * t) * 0.003 * Math.min(1, t * 2);
    const ph = 2 * Math.PI * hz * (1 + vib) * t;
    const sig = (Math.sin(ph) * 0.8 + Math.sin(ph * 2) * 0.15 + Math.sin(ph * 3) * 0.05) * env * (1 - 0.12 * u);
    L[i] += sig * lg;
    R[i] += sig * rg;
  }
}

function mixPad(L, R, midis, startSec, durSec, amp = 0.08) {
  const s0 = Math.max(0, Math.floor(startSec * SR));
  const s1 = Math.min(L.length, Math.floor((startSec + durSec) * SR));
  const atk = Math.min(0.9, durSec * 0.35);
  const rel = Math.min(1.0, durSec * 0.35);
  const freqs = midis.map(midiToHz);
  for (let i = s0; i < s1; i++) {
    const t = (i - s0) / SR;
    const env = Math.min(1, t / atk) * Math.min(1, (durSec - t) / rel);
    let sumL = 0;
    let sumR = 0;
    for (let k = 0; k < freqs.length; k++) {
      const f = freqs[k];
      sumL += Math.sin(2 * Math.PI * f * 0.998 * t) + 0.25 * Math.sin(2 * Math.PI * f * 2 * t);
      sumR += Math.sin(2 * Math.PI * f * 1.002 * t) + 0.25 * Math.sin(2 * Math.PI * f * 2 * t);
    }
    const g = (amp / freqs.length) * env;
    L[i] += sumL * g;
    R[i] += sumR * g;
  }
}

function mixBell(L, R, midi, startSec, durSec, amp = 0.12, pan = 0) {
  const hz = midiToHz(midi);
  const s0 = Math.max(0, Math.floor(startSec * SR));
  const s1 = Math.min(L.length, Math.floor((startSec + durSec) * SR));
  const lg = amp * Math.cos((pan + 1) * 0.25 * Math.PI);
  const rg = amp * Math.sin((pan + 1) * 0.25 * Math.PI);
  for (let i = s0; i < s1; i++) {
    const t = (i - s0) / SR;
    const env = Math.min(1, t / 0.005) * Math.exp(-t * 2.4);
    const sig =
      (Math.sin(2 * Math.PI * hz * t) * 0.65 +
        Math.sin(2 * Math.PI * hz * 2.0 * t) * 0.25 * Math.exp(-t * 3.5) +
        Math.sin(2 * Math.PI * hz * 3.98 * t) * 0.12 * Math.exp(-t * 6.5)) *
      env;
    L[i] += sig * lg;
    R[i] += sig * rg;
  }
}

function applyLoopCrossfade(L, R, fadeSec = 1.2) {
  const f = Math.min(Math.floor(fadeSec * SR), Math.floor(L.length / 4));
  for (let i = 0; i < f; i++) {
    const t = i / f;
    L[i] *= t;
    R[i] *= t;
    const j = L.length - 1 - i;
    L[j] *= t;
    R[j] *= t;
  }
}

function buildSong(filename, secs, chordProg, melodyNotes, bpm, style) {
  const n = Math.floor(secs * SR);
  const L = new Float64Array(n);
  const R = new Float64Array(n);
  const beatDur = 60 / bpm;
  const barDur = beatDur * 4;
  const numBars = Math.floor(secs / barDur);

  for (let bar = 0; bar < numBars; bar++) {
    const tBar = bar * barDur;
    const chord = chordProg[bar % chordProg.length];
    mixPad(L, R, chord, tBar, barDur + 0.3, style === 'hearth' ? 0.09 : 0.12);

    // Acoustic guitar / harp arpeggio every eighth note
    for (let step = 0; step < 8; step++) {
      const note = chord[(step + (bar % 2)) % chord.length];
      const oct = step % 4 === 0 ? -12 : 0;
      const pan = step % 2 === 0 ? -0.35 : 0.35;
      if (style === 'winter' || style === 'night') {
        mixBell(L, R, note + (step % 4 === 3 ? 12 : 0), tBar + step * (beatDur * 0.5), 1.4, 0.085, pan);
      } else {
        mixPluck(L, R, note + oct, tBar + step * (beatDur * 0.5), 1.15, 0.15, pan);
      }
    }

    // Melody line
    const phrase = melodyNotes[bar % melodyNotes.length];
    for (const [beatOff, midi, lenBeats] of phrase) {
      const tNote = tBar + beatOff * beatDur;
      const dNote = lenBeats * beatDur;
      if (style === 'winter') {
        mixBell(L, R, midi + 12, tNote, dNote * 1.4, 0.13, 0.12);
      } else if (style === 'hearth') {
        mixPluck(L, R, midi, tNote, dNote * 1.2, 0.19, -0.1);
      } else {
        mixFlute(L, R, midi + 12, tNote, dNote, 0.14, 0.12);
      }
    }
  }

  // Optional warm hearth crackle for cottage indoor track
  if (style === 'hearth') {
    let seed = 4242;
    for (let i = 0; i < n; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const r = seed / 4294967296;
      const crackle = r > 0.9994 ? (r - 0.9994) * 320 : 0;
      L[i] += crackle * 0.5;
      R[i] += crackle * 0.4;
    }
  }

  applyLoopCrossfade(L, R, 1.5);
  writeWavStereo(path.join(BGM_DIR, filename), L, R);
  console.log('Generated BGM:', filename);
}

function buildAmbience(filename, secs, kind) {
  const n = Math.floor(secs * SR);
  const L = new Float64Array(n);
  const R = new Float64Array(n);
  let lpL = 0;
  let lpR = 0;
  let seed = 1337;
  for (let i = 0; i < n; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const w1 = (seed / 4294967296) * 2 - 1;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const w2 = (seed / 4294967296) * 2 - 1;
    const alpha = kind === 'rain' ? 0.18 : kind === 'river' ? 0.11 : 0.035;
    lpL = lpL + alpha * (w1 - lpL);
    lpR = lpR + alpha * (w2 - lpR);
    const t = i / SR;
    const gust = 0.65 + 0.35 * Math.sin(2 * Math.PI * 0.18 * t);
    const amp = kind === 'rain' ? 0.22 : kind === 'river' ? 0.18 : 0.11;
    L[i] = lpL * amp * gust;
    R[i] = lpR * amp * (1.1 - 0.15 * gust);
  }
  if (kind === 'breeze') {
    for (let s = 2; s < secs - 3; s += 5.5) {
      mixFlute(L, R, 88 + (s % 4) * 2, s, 0.12, 0.06, -0.4);
      mixFlute(L, R, 91 + (s % 3) * 2, s + 0.14, 0.15, 0.06, 0.3);
    }
  }
  applyLoopCrossfade(L, R, 1.5);
  writeWavStereo(path.join(BGM_DIR, filename), L, R);
  console.log('Generated Ambience:', filename);
}

function buildSfx(filename, secs, fn) {
  const n = Math.floor(secs * SR);
  const L = new Float64Array(n);
  const R = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const [vl, vr] = fn(t, i);
    L[i] = vl;
    R[i] = vr ?? vl;
  }
  writeWavStereo(path.join(SFX_DIR, filename), L, R);
  console.log('Generated SFX:', filename);
}

// 1. 6 Full Stereo Music Loops (54-64s each at 44.1 kHz PCM WAV)
buildSong(
  'bgm_title.wav',
  64,
  [
    [55, 59, 62, 67], // Gmaj7
    [52, 55, 59, 64], // Em7
    [48, 52, 55, 60], // Cmaj7
    [50, 54, 57, 62], // D
  ],
  [
    [[0, 62, 1.5], [1.5, 64, 1], [2.5, 67, 1.5]],
    [[0, 66, 1.5], [2, 64, 1], [3, 62, 1]],
    [[0, 60, 1.5], [1.5, 62, 1], [2.5, 64, 1.5]],
    [[0, 62, 2], [2.5, 59, 1.5]],
  ],
  82,
  'title',
);

buildSong(
  'bgm_summer_day.wav',
  64,
  [
    [53, 57, 60, 65], // Fmaj7
    [50, 53, 57, 60], // Dm7
    [46, 50, 53, 58], // Bbmaj7
    [48, 52, 55, 60], // C
  ],
  [
    [[0, 65, 1], [1, 67, 1], [2, 69, 1.5], [3.5, 67, 0.5]],
    [[0, 65, 1.5], [2, 62, 1], [3, 60, 1]],
    [[0, 62, 1.5], [1.5, 65, 1], [2.5, 67, 1.5]],
    [[0, 64, 2], [2.5, 60, 1.5]],
  ],
  96,
  'summer',
);

buildSong(
  'bgm_night_lanterns.wav',
  60,
  [
    [50, 54, 57, 62], // Dmaj7
    [47, 50, 54, 59], // Bm7
    [43, 47, 50, 55], // Gmaj7
    [45, 49, 52, 57], // A
  ],
  [
    [[0, 66, 2], [2.5, 69, 1.5]],
    [[0, 67, 1.5], [2, 66, 2]],
    [[0, 62, 1.5], [2, 64, 2]],
    [[0, 61, 2.5], [3, 57, 1]],
  ],
  74,
  'night',
);

buildSong(
  'bgm_winter_snow.wav',
  60,
  [
    [48, 51, 55, 60], // Cm7
    [44, 48, 51, 56], // Abmaj7
    [46, 50, 53, 58], // Bb
    [43, 46, 50, 55], // Gm7
  ],
  [
    [[0, 67, 1.5], [2, 63, 1], [3, 67, 1]],
    [[0, 68, 2], [2.5, 67, 1.5]],
    [[0, 65, 1.5], [2, 63, 1.5]],
    [[0, 62, 2.5], [3, 60, 1]],
  ],
  78,
  'winter',
);

buildSong(
  'bgm_cottage_hearth.wav',
  54,
  [
    [48, 52, 55, 60], // C
    [45, 48, 52, 57], // Am7
    [41, 45, 48, 53], // F
    [43, 47, 50, 55], // G
  ],
  [
    [[0, 64, 1.5], [1.5, 67, 1], [2.5, 64, 1.5]],
    [[0, 60, 2], [2.5, 62, 1.5]],
    [[0, 65, 1.5], [2, 64, 1.5]],
    [[0, 62, 2.5]],
  ],
  76,
  'hearth',
);

buildSong(
  'bgm_village_square.wav',
  56,
  [
    [55, 59, 62, 67], // G
    [50, 54, 57, 62], // D
    [52, 55, 59, 64], // Em
    [48, 52, 55, 60], // C
  ],
  [
    [[0, 67, 1], [1, 71, 1], [2, 69, 1], [3, 67, 1]],
    [[0, 66, 1.5], [2, 62, 1], [3, 66, 1]],
    [[0, 64, 1.5], [2, 67, 1], [3, 64, 1]],
    [[0, 60, 2], [2, 64, 1.5]],
  ],
  104,
  'summer',
);

// 2. 3 Stereo Ambience Loops
buildAmbience('amb_meadow_breeze.wav', 36, 'breeze');
buildAmbience('amb_rain_storm.wav', 32, 'rain');
buildAmbience('amb_river_brook.wav', 32, 'river');

// 3. 16 Gameplay Sound Effects
const rand = (i) => Math.sin(i * 12.9898) * 43758.5453 - Math.floor(Math.sin(i * 12.9898) * 43758.5453);
buildSfx('sfx_hoe.wav', 0.24, (t, i) => {
  const e = Math.exp(-t * 22);
  const v = (Math.sin(2 * Math.PI * (145 - t * 280) * t) * 0.65 + (rand(i) * 2 - 1) * 0.35) * e * 0.7;
  return [v, v];
});
buildSfx('sfx_plant.wav', 0.26, (t) => {
  const e = Math.exp(-t * 16);
  const f = 320 + t * 520;
  const v = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 1.5 * t)) * e * 0.55;
  return [v, v];
});
buildSfx('sfx_water.wav', 0.42, (t, i) => {
  const e = Math.sin(Math.min(1, t / 0.05) * Math.PI * 0.5) * Math.exp(-t * 6.5);
  const v = ((rand(i) * 2 - 1) * 0.4 + Math.sin(2 * Math.PI * (440 + Math.sin(t * 28) * 90) * t) * 0.25) * e * 0.6;
  return [v, v * 0.92];
});
buildSfx('sfx_harvest.wav', 0.38, (t) => {
  const f1 = t < 0.1 ? 523.25 : t < 0.2 ? 659.25 : 783.99;
  const v = (Math.sin(2 * Math.PI * f1 * t) * 0.6 + Math.sin(2 * Math.PI * f1 * 2 * t) * 0.25) * Math.exp(-t * 8) * 0.55;
  return [v, v];
});
buildSfx('sfx_chop.wav', 0.28, (t, i) => {
  const e = Math.exp(-t * 20);
  const v = (Math.sin(2 * Math.PI * (120 - t * 180) * t) * 0.75 + (rand(i) * 2 - 1) * 0.3) * e * 0.8;
  return [v, v];
});
buildSfx('sfx_mine.wav', 0.36, (t) => {
  const e = Math.exp(-t * 14);
  const v = (Math.sin(2 * Math.PI * 1120 * t) * 0.5 + Math.sin(2 * Math.PI * 1680 * t) * 0.35 + Math.sin(2 * Math.PI * 410 * t) * 0.25) * e * 0.6;
  return [v, v];
});
buildSfx('sfx_door.wav', 0.34, (t) => {
  const e = Math.exp(-t * 11);
  const f = 190 + Math.sin(t * 22) * 35;
  const v = (Math.sin(2 * Math.PI * f * t) * 0.55 + Math.sin(2 * Math.PI * 110 * t) * 0.4) * e * 0.65;
  return [v, v];
});
buildSfx('sfx_coin.wav', 0.35, (t) => {
  const f = t < 0.08 ? 987.77 : 1318.51;
  const e = Math.exp(-t * 10);
  const v = (Math.sin(2 * Math.PI * f * t) * 0.65 + Math.sin(2 * Math.PI * f * 2 * t) * 0.2) * e * 0.55;
  return [v, v];
});
buildSfx('sfx_ui.wav', 0.14, (t) => {
  const v = Math.sin(2 * Math.PI * (640 + t * 800) * t) * Math.exp(-t * 26) * 0.45;
  return [v, v];
});
buildSfx('sfx_cook.wav', 0.5, (t, i) => {
  const e = Math.exp(-t * 5);
  const v = ((rand(i) * 2 - 1) * 0.22 + Math.sin(2 * Math.PI * (520 + t * 320) * t) * 0.4) * e * 0.55;
  return [v, v];
});
buildSfx('sfx_grind.wav', 0.45, (t, i) => {
  const e = Math.min(1, t / 0.05) * Math.exp(-t * 5.5);
  const v = (Math.sin(2 * Math.PI * 95 * t) * 0.5 + (rand(i) * 2 - 1) * 0.35) * e * 0.65;
  return [v, v];
});
buildSfx('sfx_fire.wav', 0.42, (t, i) => {
  const e = Math.sin(Math.min(1, t / 0.06) * Math.PI * 0.5) * Math.exp(-t * 6);
  const v = ((rand(i) * 2 - 1) * 0.45 + Math.sin(2 * Math.PI * 260 * t) * 0.25) * e * 0.6;
  return [v, v];
});
buildSfx('sfx_pet.wav', 0.34, (t) => {
  const f = 440 + Math.sin(t * 24) * 110;
  const v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 9) * 0.5;
  return [v, v];
});
buildSfx('sfx_fish_cast.wav', 0.35, (t) => {
  const f = 620 - t * 900;
  const v = Math.sin(2 * Math.PI * Math.max(180, f) * t) * Math.exp(-t * 9) * 0.55;
  return [v, v];
});
buildSfx('sfx_fish_catch.wav', 0.55, (t) => {
  const note = t < 0.14 ? 523.25 : t < 0.28 ? 659.25 : 1046.5;
  const v = Math.sin(2 * Math.PI * note * t) * Math.exp(-(t % 0.14) * 9) * 0.55;
  return [v, v];
});
buildSfx('sfx_sleep.wav', 0.65, (t) => {
  const v = (Math.sin(2 * Math.PI * 392 * t) * 0.4 + Math.sin(2 * Math.PI * 493.88 * t) * 0.35 + Math.sin(2 * Math.PI * 587.33 * t) * 0.3) * Math.exp(-t * 4.5) * 0.5;
  return [v, v];
});

console.log('ALL WAV AUDIO GENERATED.');
