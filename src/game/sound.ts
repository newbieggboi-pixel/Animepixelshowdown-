import type { RarityType } from './data';

export type BgmMode = 'campaign' | 'boss_raid' | 'off';

type SoundListener = () => void;

class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private currentBgmMode: BgmMode = 'campaign';
  private unlocked = false;
  private listeners = new Set<SoundListener>();
  public muted = false;

  public subscribe(listener: SoundListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  public setMuted(nextMuted: boolean) {
    if (this.muted === nextMuted) return;
    this.muted = nextMuted;
    if (this.bgmGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setTargetAtTime(nextMuted ? 0 : this.getTargetBgmVolume(), now, 0.08);
    }
    this.emit();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.unlockAudio();
      this.playUiClick();
    }
    return this.muted;
  }

  public getBgmMode(): BgmMode {
    return this.currentBgmMode;
  }

  private getTargetBgmVolume(): number {
    if (this.muted || this.currentBgmMode === 'off') return 0;
    return this.currentBgmMode === 'boss_raid' ? 0.042 : 0.032;
  }

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if ((!allowWhenMuted && this.muted) || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.bgmGain && this.ctx) {
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.setValueAtTime(this.getTargetBgmVolume(), this.ctx.currentTime);
      this.bgmGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  // Call on first user pointerdown/keydown so browser autoplay policy unlocks smoothly
  public unlockAudio() {
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    if (!this.unlocked) {
      this.unlocked = true;
      if (this.currentBgmMode !== 'off') {
        this.startBgmLoop();
      }
    } else if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  public setBgmMode(mode: BgmMode) {
    if (this.currentBgmMode === mode && this.bgmTimer !== null) return;
    this.currentBgmMode = mode;
    this.bgmStep = 0;

    if (this.bgmGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      // Smooth crossfade dip then rise into new mode
      this.bgmGain.gain.setTargetAtTime(0.0005, now, 0.06);
      this.bgmGain.gain.setTargetAtTime(this.getTargetBgmVolume(), now + 0.14, 0.14);
    }

    if (mode === 'off') {
      this.stopBgmLoop();
    } else if (this.unlocked) {
      this.startBgmLoop();
    }
    this.emit();
  }

  private stopBgmLoop() {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private startBgmLoop() {
    if (typeof window === 'undefined') return;
    this.stopBgmLoop();
    if (this.currentBgmMode === 'off') return;

    const intervalMs = this.currentBgmMode === 'boss_raid' ? 235 : 410;
    this.bgmTimer = window.setInterval(() => {
      this.playBgmStep();
    }, intervalMs);
  }

  private playBgmStep() {
    if (this.muted || this.currentBgmMode === 'off' || !this.ctx || !this.bgmGain) return;
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const dest = this.bgmGain;
    const now = ctx.currentTime;
    const step = this.bgmStep++;

    if (this.currentBgmMode === 'campaign') {
      // Gentle fantasy harp arpeggio + warm pad (A minor / F major / C major / G major)
      const harpNotes = [
        220.0, 261.63, 329.63, 392.0,
        174.61, 220.0, 261.63, 349.23,
        261.63, 329.63, 392.0, 523.25,
        196.0, 246.94, 293.66, 392.0,
      ];
      const freq = harpNotes[step % harpNotes.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.55, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.6);

      // Warm sustained fantasy pad on every 4th step
      if (step % 4 === 0) {
        const padRoots = [110.0, 87.31, 130.81, 98.0];
        const root = padRoots[Math.floor(step / 4) % padRoots.length];
        const pad = ctx.createOscillator();
        const padGain = ctx.createGain();
        pad.type = 'sine';
        pad.frequency.setValueAtTime(root, now);
        padGain.gain.setValueAtTime(0.001, now);
        padGain.gain.linearRampToValueAtTime(0.42, now + 0.25);
        padGain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
        pad.connect(padGain);
        padGain.connect(dest);
        pad.start(now);
        pad.stop(now + 1.6);
      }
    } else {
      // Boss Raid BGM: Intense rhythmic orchestral bass ostinato + war drum percussion (D minor)
      const bassPattern = [
        73.42, 73.42, 87.31, 73.42,
        110.0, 73.42, 103.83, 87.31,
        73.42, 73.42, 116.54, 110.0,
        98.0, 87.31, 82.41, 73.42,
      ];
      const freq = bassPattern[step % bassPattern.length];
      const bass = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.62, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      bass.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      bass.start(now);
      bass.stop(now + 0.24);

      // Dramatic war-drum pulse on beats 0, 2, 4, 6
      if (step % 2 === 0) {
        const kick = ctx.createOscillator();
        const kickGain = ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(step % 4 === 0 ? 115 : 88, now);
        kick.frequency.exponentialRampToValueAtTime(36, now + 0.14);
        kickGain.gain.setValueAtTime(0.65, now);
        kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        kick.connect(kickGain);
        kickGain.connect(dest);
        kick.start(now);
        kick.stop(now + 0.17);
      }

      // High brass/string tension accent every 4 beats
      if (step % 4 === 0) {
        const highNotes = [293.66, 349.23, 329.63, 277.18];
        const hi = ctx.createOscillator();
        const hiGain = ctx.createGain();
        hi.type = 'triangle';
        hi.frequency.setValueAtTime(highNotes[Math.floor(step / 4) % highNotes.length], now);
        hiGain.gain.setValueAtTime(0.001, now);
        hiGain.gain.linearRampToValueAtTime(0.28, now + 0.03);
        hiGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        hi.connect(hiGain);
        hiGain.connect(dest);
        hi.start(now);
        hi.stop(now + 0.44);
      }
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.05,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  private playAiryWhoosh(ascending: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.18;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.6, now);
    filter.frequency.setValueAtTime(ascending ? 480 : 1450, now);
    filter.frequency.exponentialRampToValueAtTime(ascending ? 1680 : 420, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur);
  }

  // ==================== NEW MODERN UI SFX ====================
  playUiClick() {
    // Crisp crystalline chime + metallic click (920Hz -> 1380Hz)
    this.playTone(920, 1380, 0.055, 'triangle', 0.042, 0);
    this.playTone(1840, 2240, 0.045, 'sine', 0.022, 0.012);
  }

  playModalOpen() {
    // Soft airy glass whoosh + warm gold sparkle
    this.playAiryWhoosh(true);
    this.playTone(440, 659.25, 0.14, 'sine', 0.03, 0.01);
    this.playTone(880, 1318.5, 0.12, 'triangle', 0.02, 0.04);
  }

  playModalClose() {
    this.playAiryWhoosh(false);
    this.playTone(587.33, 392, 0.11, 'sine', 0.026, 0);
  }

  playConfirmChime() {
    // Champagne-harp sparkling arpeggio chord
    this.playTone(523.25, 523.25, 0.16, 'triangle', 0.042, 0);
    this.playTone(659.25, 659.25, 0.18, 'triangle', 0.042, 0.045);
    this.playTone(783.99, 783.99, 0.22, 'sine', 0.045, 0.09);
    this.playTone(1046.5, 1318.5, 0.3, 'sine', 0.036, 0.135);
  }

  playBossWarningHorn() {
    // Deep crimson war horn + dramatic metallic bell
    this.playTone(110, 82.41, 0.55, 'sawtooth', 0.058, 0);
    this.playTone(164.81, 123.47, 0.55, 'sawtooth', 0.042, 0.05);
    this.playTone(440, 220, 0.32, 'triangle', 0.035, 0.12);
  }

  playVictoryFanfare() {
    // Triumphant champagne-gold victory fanfare progression
    this.playTone(523.25, 523.25, 0.14, 'triangle', 0.052, 0);
    this.playTone(659.25, 659.25, 0.14, 'triangle', 0.052, 0.1);
    this.playTone(783.99, 783.99, 0.16, 'triangle', 0.055, 0.2);
    this.playTone(1046.5, 1046.5, 0.42, 'sine', 0.068, 0.31);
    this.playTone(1318.5, 1318.5, 0.44, 'triangle', 0.045, 0.34);
    this.playTone(1567.98, 1567.98, 0.48, 'sine', 0.038, 0.38);
  }

  // ==================== EXISTING COMBAT & GACHA SFX ====================
  playMeleeSlash(isCrit: boolean) {
    if (isCrit) {
      this.playTone(620, 170, 0.12, 'sawtooth', 0.055);
      this.playTone(980, 420, 0.09, 'triangle', 0.04, 0.02);
    } else {
      this.playTone(340, 120, 0.07, 'square', 0.032);
    }
  }

  playRangedShot() {
    this.playTone(680, 260, 0.09, 'triangle', 0.035);
  }

  playHit(isCrit: boolean) {
    this.playMeleeSlash(isCrit);
  }

  playUltimate() {
    this.playTone(190, 620, 0.18, 'sawtooth', 0.06);
    this.playTone(440, 110, 0.34, 'triangle', 0.07, 0.14);
    this.playTone(880, 1380, 0.24, 'square', 0.045, 0.22);
  }

  playWaveBanner(isBoss: boolean) {
    if (isBoss) {
      this.playBossWarningHorn();
    } else {
      this.playTone(440, 660, 0.12, 'triangle', 0.04, 0);
    }
  }

  playWaveClear() {
    this.playTone(523.25, 523.25, 0.1, 'triangle', 0.05, 0);
    this.playTone(659.25, 659.25, 0.1, 'triangle', 0.05, 0.09);
    this.playTone(783.99, 1046.5, 0.22, 'triangle', 0.06, 0.18);
  }

  playSummonCutscene(rarity: RarityType) {
    if (rarity === 'R') {
      this.playTone(392, 523.25, 0.2, 'triangle', 0.045, 0);
      this.playTone(523.25, 659.25, 0.22, 'sine', 0.045, 0.18);
    } else if (rarity === 'SR') {
      this.playTone(330, 587, 0.22, 'sawtooth', 0.045, 0);
      this.playTone(587, 880, 0.25, 'triangle', 0.055, 0.2);
    } else if (rarity === 'SSR') {
      this.playTone(261.63, 523.25, 0.25, 'sawtooth', 0.055, 0);
      this.playTone(523.25, 783.99, 0.25, 'triangle', 0.06, 0.22);
      this.playTone(783.99, 1318.5, 0.4, 'sine', 0.07, 0.45);
    } else {
      // UR Cosmic Prism Fanfare
      this.playTone(220, 440, 0.28, 'sawtooth', 0.06, 0);
      this.playTone(440, 880, 0.3, 'triangle', 0.065, 0.22);
      this.playTone(659.25, 1318.5, 0.35, 'square', 0.05, 0.45);
      this.playTone(1046.5, 2093, 0.5, 'sine', 0.075, 0.72);
    }
  }

  playUpgrade() {
    this.playConfirmChime();
  }

  // Metallic anvil clang SFX when gear gem enhancement fails (no item breakage)
  playEnhanceFail() {
    this.playTone(485, 290, 0.16, 'square', 0.058, 0);
    this.playTone(712, 398, 0.19, 'sawtooth', 0.044, 0.015);
    this.playTone(155, 72, 0.24, 'triangle', 0.068, 0.04);
    this.playTone(328, 218, 0.18, 'square', 0.036, 0.14);
  }

  playEnhanceSuccess() {
    this.playTone(587.33, 587.33, 0.09, 'triangle', 0.05, 0);
    this.playTone(880, 1174.66, 0.18, 'sine', 0.062, 0.08);
    this.playTone(1318.5, 1760, 0.24, 'triangle', 0.042, 0.14);
  }

  playLimitBreak() {
    this.playTone(392, 523.25, 0.14, 'sawtooth', 0.055, 0);
    this.playTone(523.25, 783.99, 0.18, 'triangle', 0.06, 0.11);
    this.playTone(1046.5, 1567.98, 0.36, 'sine', 0.072, 0.24);
  }
}

export const soundFX = new RetroSoundEngine();
