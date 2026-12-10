// Sostituisce sound/SoundManager.java + SolomonSound.java.
// Niente file audio: tutti i suoni sono sintetizzati con Web Audio.
// Il browser permette l'audio solo dopo un'interazione: unlock() va chiamato
// al primo tasto premuto.

// Melodia originale in La minore (note MIDI, 0 = pausa), ottavi a 150 BPM
const MELODY = [
  69, 0, 72, 76, 74, 72, 71, 72, 69, 0, 64, 67, 69, 0, 0, 0,
  65, 0, 69, 72, 71, 69, 67, 69, 64, 0, 67, 71, 72, 71, 69, 0,
  69, 0, 72, 76, 79, 77, 76, 74, 72, 0, 74, 76, 77, 76, 74, 72,
  71, 0, 72, 74, 76, 0, 71, 0, 69, 0, 0, 0, 69, 0, 0, 0,
];
const BASS = [45, 45, 52, 45, 41, 41, 48, 41, 43, 43, 50, 43, 40, 40, 47, 40];
const STEP = 60 / 150 / 2;

const midiHz = (n) => 440 * Math.pow(2, (n - 69) / 12);

class SfxEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.musicOn = false;
    this.musicStep = 0;
    this.musicNextTime = 0;
    this.musicTimer = null;
    this.voices = new Map(); // nome -> nodi in riproduzione (per stop())
    this.muted = false;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.35;
      this.musicGain.connect(this.master);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  get ready() { return !!this.ctx && this.ctx.state === 'running'; }

  // Nota singola con inviluppo
  tone(type, freq, start, dur, vol = 0.3, freqEnd = null, out = this.master) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g).connect(out);
    osc.start(start);
    osc.stop(start + dur + 0.02);
    return osc;
  }

  noise(start, dur, vol = 0.3, filterHz = 2000) {
    const ctx = this.ctx;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let k = 0; k < len; k++) data[k] = (Math.random() * 2 - 1) * (1 - k / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filterHz;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(this.master);
    src.start(start);
    return src;
  }

  play(name) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const nodes = [];
    switch (name) {
      case 'create':
        nodes.push(this.tone('triangle', 330, t, 0.18, 0.25, 990));
        nodes.push(this.tone('sine', 660, t + 0.05, 0.15, 0.12, 1320));
        break;
      case 'break':
        nodes.push(this.noise(t, 0.22, 0.35, 3000));
        nodes.push(this.tone('square', 520, t, 0.2, 0.12, 130));
        break;
      case 'bump':
        nodes.push(this.tone('square', 160, t, 0.09, 0.25, 90));
        nodes.push(this.noise(t, 0.06, 0.2, 800));
        break;
      case 'fizzle':
        nodes.push(this.tone('sawtooth', 900, t, 0.12, 0.1, 300));
        break;
      case 'sigil': // stella che vola dal sigillo al portale
        [76, 79, 83, 88, 91, 88, 83, 79, 76, 79, 83, 88].forEach((n, k) => {
          nodes.push(this.tone('sine', midiHz(n + 12), t + k * 0.09, 0.12, 0.12));
        });
        break;
      case 'appear':
        nodes.push(this.noise(t, 0.35, 0.15, 1200));
        nodes.push(this.tone('triangle', 220, t, 0.35, 0.15, 660));
        break;
      case 'death':
        [72, 69, 65, 62, 57, 53].forEach((n, k) => {
          nodes.push(this.tone('square', midiHz(n), t + k * 0.11, 0.13, 0.18));
        });
        break;
      case 'clear':
        [69, 72, 76, 81, 76, 81, 84].forEach((n, k) => {
          nodes.push(this.tone('triangle', midiHz(n), t + k * 0.1, 0.16, 0.22));
        });
        break;
      default:
        return;
    }
    this.voices.set(name, nodes);
  }

  stop(name) {
    const nodes = this.voices.get(name);
    if (!nodes) return;
    for (const n of nodes) {
      try { n.stop(); } catch { /* gia' fermato */ }
    }
    this.voices.delete(name);
  }

  // ---- musica: scheduler con anticipo ----
  startMusic() {
    if (!this.ready || this.musicOn) return;
    this.musicOn = true;
    this.musicStep = 0;
    this.musicNextTime = this.ctx.currentTime + 0.05;
    this.musicTimer = setInterval(() => this.scheduleMusic(), 50);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  isMusicPlaying() { return this.musicOn; }

  scheduleMusic() {
    if (!this.musicOn) return;
    while (this.musicNextTime < this.ctx.currentTime + 0.2) {
      const s = this.musicStep;
      const t = this.musicNextTime;
      const n = MELODY[s % MELODY.length];
      if (n) this.tone('square', midiHz(n), t, STEP * 0.9, 0.09, null, this.musicGain);
      if (s % 4 === 0) {
        const b = BASS[Math.floor(s / 4) % BASS.length];
        this.tone('triangle', midiHz(b), t, STEP * 3.5, 0.22, null, this.musicGain);
      }
      this.musicStep++;
      this.musicNextTime += STEP;
    }
  }
}

export const sfx = new SfxEngine();
