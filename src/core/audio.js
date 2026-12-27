// Procedural Web Audio API + Uploadable Custom SFX & Match Result Audio (Winner / Lose / Draw)

export const CUSTOM_AUDIO_SLOTS = [
  { key: 'moveLand',   label: 'Move Landing SFX',   desc: 'Plays when a piece lands on the board', category: 'sfx' },
  { key: 'captureHit', label: 'Capture / Knock SFX', desc: 'Plays on piece capture impact', category: 'sfx' },
  { key: 'checkAlert', label: 'Check Alert SFX',     desc: 'Plays when a King is put in check', category: 'sfx' },
  { key: 'winAudio',   label: 'Winner Audio / Music', desc: 'Plays on Winner popup (Checkmate / Win)', category: 'result' },
  { key: 'loseAudio',  label: 'Lose Audio / Music',   desc: 'Plays on Lose popup (Defeat / Accept Loss)', category: 'result' },
  { key: 'drawAudio',  label: 'Draw Audio / Music',   desc: 'Plays on Draw popup (Stalemate / Draw)', category: 'result' }
];

class SittuyinAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.8;
    // slot -> { url, blob, name, assetPath, audioEl }
    this.customSounds = new Map();
    this.activeResultEl = null;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) this.stopResultAudio();
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (this.activeResultEl) {
      this.activeResultEl.volume = this.volume;
    }
  }

  setCustomSound(slot, file) {
    this.clearCustomSound(slot);
    if (!file) return null;
    const url = URL.createObjectURL(file);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const assetPath = `assets/audio/sfx_${slot}_${safeName}`;
    const rec = { slot, url, blob: file, name: file.name, assetPath };
    this.customSounds.set(slot, rec);
    return rec;
  }

  clearCustomSound(slot) {
    const prev = this.customSounds.get(slot);
    if (prev?.url) URL.revokeObjectURL(prev.url);
    this.customSounds.delete(slot);
  }

  getCustomSoundName(slot) {
    return this.customSounds.get(slot)?.name || null;
  }

  getExportSounds() {
    return Array.from(this.customSounds.values()).map((r) => ({
      key: `sfx_${r.slot}`,
      path: r.assetPath,
      blob: r.blob
    }));
  }

  stopResultAudio() {
    if (this.activeResultEl) {
      try {
        this.activeResultEl.pause();
        this.activeResultEl.currentTime = 0;
      } catch {}
      this.activeResultEl = null;
    }
  }

  playCustomSlot(slot, { intensity = 1.0, isResult = false } = {}) {
    if (this.muted) return true;
    const rec = this.customSounds.get(slot);
    if (!rec) return false;
    try {
      if (isResult) this.stopResultAudio();
      const el = new Audio(rec.url);
      el.volume = Math.max(0, Math.min(1, this.volume * intensity));
      el.play().catch(() => {});
      if (isResult) this.activeResultEl = el;
      return true;
    } catch {
      return false;
    }
  }

  testSlot(slot) {
    const isResult = slot === 'winAudio' || slot === 'loseAudio' || slot === 'drawAudio';
    if (this.playCustomSlot(slot, { intensity: 1.0, isResult })) return;
    if (slot === 'moveLand') this.playMetalOnWoodLand(1.0, 2.0, 0);
    else if (slot === 'captureHit') this.playCaptureImpact(true);
    else if (slot === 'checkAlert') this.playCheck();
    else if (slot === 'winAudio') this.playWinSound();
    else if (slot === 'loseAudio') this.playLoseSound();
    else if (slot === 'drawAudio') this.playDrawSound();
  }

  // Heavy cast-metal sculpture landing on solid Burmese teak wooden board
  playMetalOnWoodLand(intensity = 1.0, weightKg = 2.0, bounceIndex = 0) {
    if (bounceIndex === 0 && this.playCustomSlot('moveLand', { intensity: Math.min(1, intensity) })) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const wNorm = Math.max(0.5, Math.min(2.2, weightKg / 1.8));
    const bounceAtten = bounceIndex === 0 ? 1.0 : Math.pow(0.36, bounceIndex);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.52 * this.volume * intensity * bounceAtten, now);
    master.connect(ctx.destination);

    // 1. Deep teak wooden board body thump (heavy low-mid mass impact)
    const woodThud = ctx.createOscillator();
    const woodGain = ctx.createGain();
    woodThud.type = 'sine';
    const startF = (165 / Math.sqrt(wNorm)) + bounceIndex * 28 + Math.random() * 14;
    woodThud.frequency.setValueAtTime(startF, now);
    woodThud.frequency.exponentialRampToValueAtTime(52 / Math.sqrt(wNorm), now + 0.085);
    woodGain.gain.setValueAtTime(0.95, now);
    woodGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    woodThud.connect(woodGain);
    woodGain.connect(master);
    woodThud.start(now);
    woodThud.stop(now + 0.115);

    // 2. Subtle dense bronze/cast-metal sculpture internal ring (very short, high-mass ping)
    const metalFreqs = [680, 1140, 1790];
    metalFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * (1.04 - 0.06 * wNorm) + bounceIndex * 90, now);
      const amp = (0.14 / (idx + 1)) * (bounceIndex === 0 ? 1.0 : 1.15);
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 0.075 / (idx * 0.4 + 1));
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.085);
    });

    // 3. Tight metallic-base-on-lacquer contact transient
    const bufferSize = Math.floor(ctx.sampleRate * 0.024);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.16));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1750 + bounceIndex * 350, now);
    filter.Q.setValueAtTime(2.6, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.68, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(master);
    noise.start(now);
  }

  // Backward-compatible alias used across setup/moves
  playWoodKnock(intensity = 1.0, weightKg = 1.9, bounceIndex = 0) {
    this.playMetalOnWoodLand(intensity, weightKg, bounceIndex);
  }

  // Heavier capture impact + secondary topple clatter
  playCaptureImpact(withTopple = true) {
    if (this.playCustomSlot('captureHit', { intensity: 1.0 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playMetalOnWoodLand(1.22, 2.5, 0);

    const now = ctx.currentTime;
    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(125, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    tGain.gain.setValueAtTime(0.55 * this.volume, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    thud.connect(tGain);
    tGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.155);

    if (withTopple) {
      setTimeout(() => this.playMetalOnWoodLand(0.52, 1.9, 1), 125);
      setTimeout(() => this.playMetalOnWoodLand(0.28, 1.8, 2), 215);
    }
  }

  // Subtle metallic temple-bell resonance for Check
  playCheck() {
    if (this.playCustomSlot('checkAlert', { intensity: 1.0 })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [587.33, 880, 1174.66];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime((0.18 / (idx + 1)) * this.volume, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.68);
    });
  }

  // Crisp selection tick
  playSelect() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.028);
    g.gain.setValueAtTime(0.16 * this.volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  // Warm chord for victory / promotion
  playFanfare() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      g.gain.setValueAtTime(0.001, now + i * 0.075);
      g.gain.linearRampToValueAtTime(0.16 * this.volume, now + i * 0.075 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.075 + 0.55);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.6);
    });
  }

  playWinSound() {
    if (this.playCustomSlot('winAudio', { intensity: 1.0, isResult: true })) return;
    this.playFanfare();
  }

  playLoseSound() {
    if (this.playCustomSlot('loseAudio', { intensity: 1.0, isResult: true })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392.0, 349.23, 311.13, 261.63].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      g.gain.setValueAtTime(0.001, now + i * 0.14);
      g.gain.linearRampToValueAtTime(0.15 * this.volume, now + i * 0.14 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.14 + 0.55);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.6);
    });
  }

  playDrawSound() {
    if (this.playCustomSlot('drawAudio', { intensity: 1.0, isResult: true })) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440.0, 523.25, 440.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      g.gain.setValueAtTime(0.001, now + i * 0.12);
      g.gain.linearRampToValueAtTime(0.12 * this.volume, now + i * 0.12 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.12 + 0.45);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.5);
    });
  }

  playResultAudio(resultType) {
    if (resultType === 'win') this.playWinSound();
    else if (resultType === 'loss') this.playLoseSound();
    else this.playDrawSound();
  }
}

export const audio = new SittuyinAudio();
