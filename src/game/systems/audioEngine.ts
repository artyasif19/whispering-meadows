import { Weather } from '../types';

/**
 * Original procedural Web Audio API soundscape & sound-effects engine.
 * Generates cozy acoustic guitar / piano / flute-like music phrases,
 * soft nature ambience (birds, rain, wind, gentle stream), and tactile SFX.
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private rainNode: AudioBufferSourceNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private musicTimer: number | null = null;
  private birdTimer: number | null = null;
  private melodyStep = 0;

  private musicVolume = 0.45;
  private sfxVolume = 0.65;
  private ambientVolume = 0.4;
  private muted = false;
  private started = false;

  // Warm G-major pentatonic cozy countryside melody
  private readonly chords = [
    [196.0, 246.94, 293.66], // G
    [220.0, 261.63, 329.63], // Am
    [164.81, 246.94, 329.63], // Em
    [146.83, 220.0, 293.66], // D
  ];

  private readonly melody = [
    392.0, 493.88, 587.33, 493.88,
    440.0, 523.25, 440.0, 392.0,
    329.63, 392.0, 493.88, 587.33,
    659.25, 587.33, 493.88, 440.0,
  ];

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.ambientGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.started) {
      this.started = true;
      this.startLoops();
    }
  }

  setVolumes(music: number, sfx: number, ambient: number, muted: boolean) {
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    this.ambientVolume = Math.max(0, Math.min(1, ambient));
    this.muted = muted;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx || !this.musicGain || !this.sfxGain || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(this.muted ? 0 : this.musicVolume * 0.22, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume * 0.35, now, 0.04);
    this.ambientGain.gain.setTargetAtTime(this.muted ? 0 : this.ambientVolume * 0.18, now, 0.15);
  }

  setWeather(weather: Weather) {
    if (!this.ctx || !this.ambientGain) return;
    const wantsAmbient =
      weather === 'Rain' ||
      weather === 'Storm' ||
      weather === 'Windy' ||
      weather === 'Blizzard';
    if (wantsAmbient && !this.rainNode) {
      const length = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.04 * white) / 1.04;
        last = data[i];
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value =
        weather === 'Storm' ? 980 : weather === 'Rain' ? 650 : weather === 'Blizzard' ? 440 : 320;

      source.connect(filter);
      filter.connect(this.ambientGain);
      source.start();
      this.rainNode = source;
      this.ambientFilter = filter;
    } else if (wantsAmbient && this.ambientFilter) {
      this.ambientFilter.frequency.setTargetAtTime(
        weather === 'Storm' ? 980 : weather === 'Rain' ? 650 : weather === 'Blizzard' ? 440 : 320,
        this.ctx.currentTime,
        0.2,
      );
    } else if (!wantsAmbient && this.rainNode) {
      try {
        this.rainNode.stop();
        this.rainNode.disconnect();
      } catch {
        // ignore
      }
      this.rainNode = null;
      this.ambientFilter = null;
    }
  }

  private startLoops() {
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step = this.melodyStep++;

      // Gentle acoustic pluck / piano note every beat
      if (step % 4 === 0) {
        const chord = this.chords[Math.floor(step / 4) % this.chords.length];
        chord.forEach((freq, i) => {
          this.playTone(freq, now + i * 0.08, 1.9, 'triangle', 0.12, this.musicGain!);
        });
      }
      // Soft flute/piano melody note
      if (Math.random() > 0.18) {
        const note = this.melody[step % this.melody.length];
        this.playTone(note, now, 1.15, 'sine', 0.1, this.musicGain!);
      }
    }, 820);

    this.birdTimer = window.setInterval(() => {
      if (!this.ctx || !this.ambientGain || this.muted || this.ctx.state !== 'running') return;
      if (this.rainNode || Math.random() > 0.45) return;
      const now = this.ctx.currentTime;
      const base = 1750 + Math.random() * 650;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(base * 0.96, now + 0.17);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.ambientGain);
      osc.start(now);
      osc.stop(now + 0.24);
    }, 4200);
  }

  private playTone(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    target: AudioNode,
  ) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(target);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playSfx(
    kind:
      | 'step'
      | 'hoe'
      | 'water'
      | 'plant'
      | 'harvest'
      | 'coin'
      | 'ui'
      | 'hover'
      | 'open'
      | 'close'
      | 'pet'
      | 'animal'
      | 'splash'
      | 'catch'
      | 'upgrade'
      | 'sleep'
      | 'door'
      | 'chop'
      | 'mine'
      | 'fire'
      | 'grind'
      | 'honk',
  ) {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    switch (kind) {
      case 'step':
        this.playTone(130 * jitter, now, 0.06, 'sine', 0.06, this.sfxGain);
        break;
      case 'hoe':
        this.playTone(165 * jitter, now, 0.12, 'triangle', 0.22, this.sfxGain);
        this.playTone(95 * jitter, now + 0.04, 0.11, 'sine', 0.15, this.sfxGain);
        break;
      case 'water':
        this.playTone(540 * jitter, now, 0.09, 'sine', 0.12, this.sfxGain);
        this.playTone(720 * jitter, now + 0.05, 0.1, 'sine', 0.1, this.sfxGain);
        this.playTone(620 * jitter, now + 0.11, 0.11, 'sine', 0.09, this.sfxGain);
        break;
      case 'plant':
        this.playTone(340 * jitter, now, 0.08, 'triangle', 0.16, this.sfxGain);
        this.playTone(460 * jitter, now + 0.06, 0.11, 'sine', 0.15, this.sfxGain);
        break;
      case 'harvest':
        this.playTone(523.25 * jitter, now, 0.14, 'triangle', 0.22, this.sfxGain);
        this.playTone(659.25 * jitter, now + 0.07, 0.18, 'sine', 0.22, this.sfxGain);
        this.playTone(783.99 * jitter, now + 0.14, 0.24, 'sine', 0.18, this.sfxGain);
        break;
      case 'coin':
        this.playTone(880, now, 0.09, 'sine', 0.16, this.sfxGain);
        this.playTone(1174.66, now + 0.06, 0.22, 'sine', 0.18, this.sfxGain);
        break;
      case 'ui':
        this.playTone(587 * jitter, now, 0.06, 'triangle', 0.12, this.sfxGain);
        break;
      case 'hover':
        this.playTone(720 * jitter, now, 0.035, 'sine', 0.045, this.sfxGain);
        break;
      case 'open':
        this.playTone(440, now, 0.08, 'sine', 0.11, this.sfxGain);
        this.playTone(587.33, now + 0.04, 0.12, 'triangle', 0.1, this.sfxGain);
        break;
      case 'close':
        this.playTone(523.25, now, 0.07, 'sine', 0.09, this.sfxGain);
        this.playTone(392, now + 0.04, 0.1, 'triangle', 0.08, this.sfxGain);
        break;
      case 'pet':
        this.playTone(480 * jitter, now, 0.12, 'sine', 0.16, this.sfxGain);
        this.playTone(640 * jitter, now + 0.09, 0.18, 'sine', 0.18, this.sfxGain);
        break;
      case 'animal':
        this.playTone(310 * jitter, now, 0.16, 'triangle', 0.16, this.sfxGain);
        this.playTone(260 * jitter, now + 0.08, 0.18, 'triangle', 0.14, this.sfxGain);
        break;
      case 'splash':
        this.playTone(320 * jitter, now, 0.18, 'sine', 0.14, this.sfxGain);
        this.playTone(210 * jitter, now + 0.06, 0.2, 'sine', 0.12, this.sfxGain);
        break;
      case 'catch':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.playTone(f, now + idx * 0.07, 0.26, 'sine', 0.18, this.sfxGain!);
        });
        break;
      case 'upgrade':
        [392.0, 493.88, 587.33, 783.99].forEach((f, idx) => {
          this.playTone(f, now + idx * 0.09, 0.32, 'triangle', 0.22, this.sfxGain!);
        });
        break;
      case 'sleep':
        [392.0, 329.63, 293.66].forEach((f, idx) => {
          this.playTone(f, now + idx * 0.22, 0.55, 'sine', 0.14, this.sfxGain!);
        });
        break;
      case 'door':
        this.playTone(240, now, 0.09, 'triangle', 0.16, this.sfxGain);
        this.playTone(185, now + 0.06, 0.12, 'triangle', 0.14, this.sfxGain);
        break;
      case 'chop':
        this.playTone(145 * jitter, now, 0.09, 'triangle', 0.24, this.sfxGain);
        this.playTone(92 * jitter, now + 0.03, 0.09, 'sine', 0.16, this.sfxGain);
        break;
      case 'mine':
        this.playTone(620 * jitter, now, 0.06, 'triangle', 0.18, this.sfxGain);
        this.playTone(280 * jitter, now + 0.04, 0.1, 'sine', 0.16, this.sfxGain);
        break;
      case 'fire':
        this.playTone(390 * jitter, now, 0.14, 'sine', 0.16, this.sfxGain);
        this.playTone(580 * jitter, now + 0.05, 0.18, 'triangle', 0.14, this.sfxGain);
        break;
      case 'grind':
        this.playTone(180 * jitter, now, 0.14, 'triangle', 0.18, this.sfxGain);
        this.playTone(230 * jitter, now + 0.07, 0.16, 'triangle', 0.16, this.sfxGain);
        break;
      case 'honk':
        this.playTone(349.23, now, 0.09, 'triangle', 0.14, this.sfxGain);
        this.playTone(440, now + 0.08, 0.12, 'triangle', 0.14, this.sfxGain);
        break;
    }
  }

  destroy() {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    if (this.birdTimer) window.clearInterval(this.birdTimer);
    this.rainNode?.stop();
    this.ctx?.close().catch(() => {});
  }
}

export const audioEngine = new AudioEngine();
