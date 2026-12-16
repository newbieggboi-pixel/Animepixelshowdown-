import type { RarityType } from './data';

export type BgmTrack = 'normal' | 'boss' | 'infinite' | 'off';
export type BgmMode = BgmTrack | 'campaign' | 'boss_raid';

type SoundListener = () => void;

class WebAudioSoundEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private currentTrack: BgmTrack = 'infinite';
  private unlocked = false;
  private listeners = new Set<SoundListener>();
  private lastUiSfxAt = 0;
  private noiseBuffer: AudioBuffer | null = null;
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
      this.bgmGain.gain.setTargetAtTime(nextMuted ? 0 : this.getTargetBgmVolume(), now, 0.06);
    }
    if (this.sfxGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(nextMuted ? 0 : 1, now, 0.03);
    }
    this.emit();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.unlockAudio();
      this.playButtonClick(true);
    }
    return this.muted;
  }

  public getBgmTrack(): BgmTrack {
    return this.currentTrack;
  }

  public getBgmMode(): BgmTrack {
    return this.currentTrack;
  }

  private normalizeTrack(mode: BgmMode): BgmTrack {
    if (mode === 'campaign') return 'normal';
    if (mode === 'boss_raid') return 'boss';
    return mode;
  }

  private getTargetBgmVolume(): number {
    if (this.muted || this.currentTrack === 'off') return 0;
    if (this.currentTrack === 'boss') return 0.052;
    if (this.currentTrack === 'infinite') return 0.044;
    return 0.04;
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
    if (!this.sfxGain && this.ctx) {
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.muted ? 0 : 1, this.ctx.currentTime);
      this.sfxGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  // Unlock Web Audio cleanly on first user screen tap / keydown (mobile-friendly)
  public unlockAudio() {
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    if (!this.unlocked) {
      this.unlocked = true;
      if (this.currentTrack !== 'off') {
        this.startBgmLoop();
      }
    } else if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  public setBgmTrack(track: BgmTrack) {
    if (this.currentTrack === track && this.bgmTimer !== null) return;
    this.currentTrack = track;
    this.bgmStep = 0;

    if (this.bgmGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      // Smooth crossfade dip then rise into new track
      this.bgmGain.gain.setTargetAtTime(0.0005, now, 0.055);
      this.bgmGain.gain.setTargetAtTime(this.getTargetBgmVolume(), now + 0.13, 0.14);
    }

    if (track === 'off') {
      this.stopBgmLoop();
    } else if (this.unlocked) {
      this.startBgmLoop();
    }
    this.emit();
  }

  public setBgmMode(mode: BgmMode) {
    this.setBgmTrack(this.normalizeTrack(mode));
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
    if (this.currentTrack === 'off') return;

    const intervalMs =
      this.currentTrack === 'boss' ? 168 : this.currentTrack === 'infinite' ? 185 : 215;

    this.bgmTimer = window.setInterval(() => {
      this.playBgmStep();
    }, intervalMs);
  }

  private playBgmNote(
    ctx: AudioContext,
    dest: AudioNode,
    now: number,
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    filterHz?: number
  ) {
    if (freq <= 0) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    if (filterHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterHz, now);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  private playBgmDrum(
    ctx: AudioContext,
    dest: AudioNode,
    now: number,
    kind: 'kick' | 'snare' | 'hihat',
    volume: number
  ) {
    if (kind === 'kick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.12);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = kind === 'hihat' ? 'highpass' : 'bandpass';
    filter.frequency.setValueAtTime(kind === 'hihat' ? 5400 : 1400, now);
    const gain = ctx.createGain();
    const dur = kind === 'hihat' ? 0.045 : 0.11;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  private playBgmStep() {
    if (this.muted || this.currentTrack === 'off' || !this.ctx || !this.bgmGain) return;
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const dest = this.bgmGain;
    const now = ctx.currentTime;
    const step = this.bgmStep++;

    if (this.currentTrack === 'normal') {
      // TRACK 1: Normal Stage BGM — Adventurous retro JRPG chiptune melody loop (C Major / A Minor)
      const leadMelody = [
        523.25, 0, 587.33, 659.25, 783.99, 0, 659.25, 587.33,
        659.25, 0, 523.25, 440.0, 493.88, 0, 392.0, 0,
        440.0, 0, 523.25, 659.25, 587.33, 0, 523.25, 493.88,
        523.25, 659.25, 783.99, 880.0, 783.99, 0, 659.25, 0,
      ];
      const bassLine = [
        130.81, 196.0, 130.81, 196.0, 174.61, 220.0, 174.61, 220.0,
        110.0, 164.81, 110.0, 164.81, 196.0, 246.94, 196.0, 146.83,
        174.61, 220.0, 174.61, 220.0, 146.83, 220.0, 196.0, 246.94,
        130.81, 196.0, 164.81, 220.0, 196.0, 146.83, 130.81, 196.0,
      ];
      const lead = leadMelody[step % leadMelody.length];
      const bass = bassLine[step % bassLine.length];

      if (lead > 0) {
        this.playBgmNote(ctx, dest, now, lead, 0.24, 'square', 0.24, 1850);
      }
      this.playBgmNote(ctx, dest, now, bass, 0.22, 'triangle', 0.42);
      if (step % 4 === 0) {
        this.playBgmDrum(ctx, dest, now, 'kick', 0.34);
      } else if (step % 4 === 2) {
        this.playBgmDrum(ctx, dest, now, 'hihat', 0.14);
      }
      return;
    }

    if (this.currentTrack === 'infinite') {
      // TRACK 2: Infinite Mode BGM — Energetic, upbeat arcade-style loop (G Major / E Minor)
      const arcadeLead = [
        392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 587.33,
        523.25, 659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33,
        659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25, 493.88,
        587.33, 659.25, 783.99, 880.0, 987.77, 880.0, 783.99, 0,
      ];
      const bouncyBass = [
        98.0, 196.0, 146.83, 196.0, 98.0, 196.0, 146.83, 196.0,
        130.81, 261.63, 196.0, 261.63, 146.83, 293.66, 220.0, 293.66,
        164.81, 329.63, 246.94, 329.63, 130.81, 261.63, 196.0, 261.63,
        146.83, 293.66, 220.0, 293.66, 196.0, 146.83, 123.47, 146.83,
      ];
      const lead = arcadeLead[step % arcadeLead.length];
      const bass = bouncyBass[step % bouncyBass.length];

      if (lead > 0) {
        this.playBgmNote(ctx, dest, now, lead, 0.16, 'square', 0.23, 2400);
        // Sparkling octave chime accent on downbeats
        if (step % 4 === 0) {
          this.playBgmNote(ctx, dest, now, lead * 2, 0.12, 'triangle', 0.14);
        }
      }
      this.playBgmNote(ctx, dest, now, bass, 0.16, 'triangle', 0.44);
      if (step % 4 === 0) {
        this.playBgmDrum(ctx, dest, now, 'kick', 0.46);
      } else if (step % 4 === 2) {
        this.playBgmDrum(ctx, dest, now, 'snare', 0.22);
      }
      if (step % 2 === 1) {
        this.playBgmDrum(ctx, dest, now, 'hihat', 0.16);
      }
      return;
    }

    // TRACK 3: Boss Fight BGM — Intense, fast-paced, dramatic battle synth/chiptune loop (D Minor)
    const bossBass = [
      73.42, 73.42, 146.83, 73.42, 87.31, 73.42, 110.0, 87.31,
      73.42, 73.42, 116.54, 110.0, 98.0, 87.31, 82.41, 73.42,
      65.41, 65.41, 130.81, 65.41, 73.42, 82.41, 87.31, 98.0,
      110.0, 110.0, 103.83, 98.0, 87.31, 82.41, 73.42, 110.0,
    ];
    const bossLead = [
      587.33, 0, 587.33, 659.25, 698.46, 0, 659.25, 587.33,
      554.37, 0, 587.33, 698.46, 880.0, 0, 783.99, 698.46,
      659.25, 0, 587.33, 523.25, 587.33, 659.25, 698.46, 783.99,
      880.0, 932.33, 880.0, 783.99, 698.46, 659.25, 587.33, 0,
    ];
    const bassFreq = bossBass[step % bossBass.length];
    const leadFreq = bossLead[step % bossLead.length];

    this.playBgmNote(ctx, dest, now, bassFreq, 0.15, 'sawtooth', 0.45, 420);
    if (leadFreq > 0) {
      this.playBgmNote(ctx, dest, now, leadFreq, 0.16, 'square', 0.25, 2200);
    }
    if (step % 4 === 0 || step % 8 === 6) {
      this.playBgmDrum(ctx, dest, now, 'kick', 0.62);
    }
    if (step % 4 === 2) {
      this.playBgmDrum(ctx, dest, now, 'snare', 0.34);
    }
    if (step % 2 === 1) {
      this.playBgmDrum(ctx, dest, now, 'hihat', 0.18);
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
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration);
  }

  private playAiryWhoosh(ascending: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const dur = 0.16;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.6, now);
    filter.frequency.setValueAtTime(ascending ? 480 : 1450, now);
    filter.frequency.exponentialRampToValueAtTime(ascending ? 1680 : 420, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.048, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur);
  }

  private markUiSfxPlayed(): boolean {
    const nowMs = performance.now();
    if (nowMs - this.lastUiSfxAt < 45) return false;
    this.lastUiSfxAt = nowMs;
    return true;
  }

  // ==================== GLOBAL BUTTON CLICK & UI SFX ====================
  public playButtonClick(force = false) {
    if (!force && !this.markUiSfxPlayed()) return;
    // Crisp, pleasant tactile UI click/blip (880Hz -> 1320Hz + subtle sparkle)
    this.playTone(880, 1320, 0.045, 'triangle', 0.046, 0);
    this.playTone(1760, 2120, 0.038, 'sine', 0.024, 0.01);
  }

  public playUiClick() {
    this.playButtonClick();
  }

  public playModalOpen() {
    this.lastUiSfxAt = performance.now();
    this.playAiryWhoosh(true);
    this.playTone(440, 659.25, 0.13, 'sine', 0.03, 0.01);
    this.playTone(880, 1318.5, 0.11, 'triangle', 0.022, 0.035);
  }

  public playModalClose() {
    this.lastUiSfxAt = performance.now();
    this.playAiryWhoosh(false);
    this.playTone(587.33, 392, 0.1, 'sine', 0.026, 0);
  }

  public playConfirmChime() {
    this.lastUiSfxAt = performance.now();
    this.playTone(523.25, 523.25, 0.15, 'triangle', 0.042, 0);
    this.playTone(659.25, 659.25, 0.17, 'triangle', 0.042, 0.045);
    this.playTone(783.99, 783.99, 0.2, 'sine', 0.045, 0.09);
    this.playTone(1046.5, 1318.5, 0.28, 'sine', 0.036, 0.13);
  }

  public playBossWarningHorn() {
    this.playTone(110, 82.41, 0.55, 'sawtooth', 0.058, 0);
    this.playTone(164.81, 123.47, 0.55, 'sawtooth', 0.042, 0.05);
    this.playTone(440, 220, 0.32, 'triangle', 0.035, 0.12);
  }

  public playVictoryFanfare() {
    this.playTone(523.25, 523.25, 0.14, 'triangle', 0.052, 0);
    this.playTone(659.25, 659.25, 0.14, 'triangle', 0.052, 0.1);
    this.playTone(783.99, 783.99, 0.16, 'triangle', 0.055, 0.2);
    this.playTone(1046.5, 1046.5, 0.42, 'sine', 0.068, 0.31);
    this.playTone(1318.5, 1318.5, 0.44, 'triangle', 0.045, 0.34);
    this.playTone(1567.98, 1567.98, 0.48, 'sine', 0.038, 0.38);
  }

  // ==================== COMBAT & GACHA SFX ====================
  public playMeleeSlash(isCrit: boolean) {
    if (isCrit) {
      this.playTone(620, 170, 0.12, 'sawtooth', 0.055);
      this.playTone(980, 420, 0.09, 'triangle', 0.04, 0.02);
    } else {
      this.playTone(340, 120, 0.07, 'square', 0.032);
    }
  }

  public playRangedShot() {
    this.playTone(680, 260, 0.09, 'triangle', 0.035);
  }

  public playHit(isCrit: boolean) {
    this.playMeleeSlash(isCrit);
  }

  private playFilteredNoise(
    filterType: BiquadFilterType,
    startHz: number,
    endHz: number,
    duration: number,
    volume: number,
    delay = 0,
    qValue = 2.0
  ) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(qValue, now);
    filter.frequency.setValueAtTime(Math.max(40, startHz), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.035, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public playUltimate() {
    this.playTone(190, 620, 0.18, 'sawtooth', 0.06);
    this.playTone(440, 110, 0.34, 'triangle', 0.07, 0.14);
    this.playTone(880, 1380, 0.24, 'square', 0.045, 0.22);
  }

  public playHeroSkillSfx(hero: {
    heroId?: string;
    rarity: RarityType;
    element: string;
    ultimateVfx?: string;
    attackType?: string;
  }) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const id = hero.heroId ?? '';
    const vfx = hero.ultimateVfx ?? '';
    const isStrong = hero.rarity === 'UR' || hero.rarity === 'SECRET';
    const scale = isStrong ? 1.0 : hero.rarity === 'SSR' ? 0.85 : 0.72;

    // 1. Kamehameha / Energy Beam (Goku forms & beam casters)
    if (
      id === 'GoldenWarrior' ||
      id === 'GokuGod' ||
      id === 'GokuUI' ||
      vfx === 'GoldenKamehamehaBeam' ||
      vfx === 'GodKamehamehaUltimate' ||
      vfx === 'AutonomousKamehameha'
    ) {
      // Rising high-frequency ki charge whine (300Hz -> 1400Hz)
      this.playTone(300, 1400, 0.26, 'sine', 0.055 * scale, 0);
      this.playTone(420, 1680, 0.24, 'sawtooth', 0.026 * scale, 0.02);
      // Deep sub-bass explosion (130Hz -> 55Hz) + crackling white-noise beam roar
      this.playTone(135, 52, 0.44, 'sine', 0.095 * scale, 0.2);
      this.playTone(220, 75, 0.36, 'triangle', 0.06 * scale, 0.2);
      this.playFilteredNoise('bandpass', 950, 2400, 0.22, 0.072 * scale, 0.2, 1.4);
      this.playFilteredNoise('lowpass', 1800, 480, 0.34, 0.062 * scale, 0.32, 1.1);
      return;
    }

    // 2. Rasengan / Wind & Lightning (Sasuke, Killua, Falcon, GaleShinobi, Wind/Lightning)
    if (
      id === 'ShadowAvenger' ||
      id === 'GodspeedAssassin' ||
      id === 'FalconSky' ||
      id === 'GaleShinobi' ||
      vfx === 'ChidoriLightningBeam' ||
      vfx === 'GodspeedLightningBeam' ||
      vfx === 'EmeraldDragonTornado' ||
      hero.element === 'Wind'
    ) {
      // Swirling wind-tunnel bandpass noise + spiraling chakra/lightning hum
      this.playFilteredNoise('bandpass', 360, 1950, 0.28, 0.065 * scale, 0, 4.2);
      this.playTone(540, 1280, 0.24, 'triangle', 0.048 * scale, 0.02);
      this.playTone(880, 1760, 0.16, 'sawtooth', 0.028 * scale, 0.06);
      // Heavy impact thud + electrical crackle burst
      this.playTone(145, 45, 0.28, 'sine', 0.088 * scale, 0.18);
      this.playFilteredNoise('highpass', 2200, 900, 0.16, 0.045 * scale, 0.19, 1.6);
      return;
    }

    // 3. Fox / Katana Slash (Lin Yuexin, Jinwoo, Chainsaw, GaleGlacier, Swordsmen/Assassins)
    if (
      id === 'LinYuexin' ||
      id === 'ShadowMonarch' ||
      id === 'ChainsawDevil' ||
      id === 'GaleGlacier' ||
      id === 'BlackSwordsman' ||
      id === 'ThreeBladeSwordsman' ||
      id === 'TempestSamurai' ||
      id === 'VesperMoon' ||
      vfx === 'CrescentLotusSwordDance' ||
      vfx === 'ShadowMonarchSlash' ||
      vfx === 'StarburstSlashWave'
    ) {
      // Sharp metallic blade unsheathe ring (2800Hz resonance)
      this.playTone(2800, 2650, 0.14, 'triangle', 0.045 * scale, 0);
      this.playTone(4180, 3920, 0.12, 'sine', 0.028 * scale, 0.01);
      // Crisp sonic slash whoosh + sub slice punch
      this.playFilteredNoise('bandpass', 2400, 520, 0.2, 0.07 * scale, 0.06, 2.2);
      this.playTone(130, 48, 0.24, 'sine', 0.075 * scale, 0.12);
      if (isStrong) {
        this.playFilteredNoise('bandpass', 3100, 720, 0.18, 0.055, 0.2, 2.5);
      }
      return;
    }

    // 4. Divine / Celestial Light / Geass (Astraea, Lelouch, Aurelia, Elena, Gojo, Rimuru)
    if (
      id === 'AstraeaGoddess' ||
      id === 'LelouchViBritannia' ||
      id === 'AureliaEmpress' ||
      id === 'ElenaSaintess' ||
      id === 'BlindfoldedSorcerer' ||
      id === 'SlimeMonarch' ||
      id === 'TidalSorceress' ||
      id === 'RadiantValkyrie' ||
      vfx === 'CelestialScalesOfJudgment' ||
      vfx === 'AbsoluteGeassSigil' ||
      vfx === 'SolarEclipseCataclysm' ||
      hero.element === 'Light'
    ) {
      // Shimmering angelic major-chord bell chimes + radiant resonant pulse
      this.playTone(523.25, 523.25, 0.34, 'sine', 0.048 * scale, 0);
      this.playTone(659.25, 659.25, 0.36, 'triangle', 0.04 * scale, 0.03);
      this.playTone(783.99, 783.99, 0.38, 'sine', 0.044 * scale, 0.06);
      this.playTone(1046.5, 1318.5, 0.42, 'sine', 0.048 * scale, 0.09);
      this.playTone(1567.98, 2093.0, 0.36, 'triangle', 0.026 * scale, 0.13);
      // Warm resonant pulse
      this.playTone(165, 62, 0.34, 'sine', 0.07 * scale, 0.12);
      this.playFilteredNoise('bandpass', 1400, 3200, 0.22, 0.032 * scale, 0.08, 3.0);
      return;
    }

    // 5. Heavy Smash / Beast Claws (Wolf, Ignis, Sukuna, Luffy, Rengoku, CrimsonBlader, SR Fighters)
    this.playTone(175, 42, 0.3, 'sine', 0.095 * scale, 0.04);
    this.playTone(125, 54, 0.26, 'sawtooth', 0.052 * scale, 0.02);
    this.playFilteredNoise('lowpass', 720, 180, 0.26, 0.078 * scale, 0.04, 1.2);
    if (isStrong) {
      this.playTone(260, 720, 0.16, 'sawtooth', 0.045, 0);
      this.playTone(140, 40, 0.34, 'sine', 0.085, 0.2);
    }
  }

  public playWaveBanner(isBoss: boolean) {
    if (isBoss) {
      this.playBossWarningHorn();
    } else {
      this.playTone(440, 660, 0.12, 'triangle', 0.04, 0);
    }
  }

  public playWaveClear() {
    this.playTone(523.25, 523.25, 0.1, 'triangle', 0.05, 0);
    this.playTone(659.25, 659.25, 0.1, 'triangle', 0.05, 0.09);
    this.playTone(783.99, 1046.5, 0.22, 'triangle', 0.06, 0.18);
  }

  public playSummonCutscene(rarity: RarityType) {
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
      this.playTone(220, 440, 0.28, 'sawtooth', 0.06, 0);
      this.playTone(440, 880, 0.3, 'triangle', 0.065, 0.22);
      this.playTone(659.25, 1318.5, 0.35, 'square', 0.05, 0.45);
      this.playTone(1046.5, 2093, 0.5, 'sine', 0.075, 0.72);
    }
  }

  public playSummonShatter(rarity: RarityType) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Crystalline glass-burst noise sweep
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(4800, now + 0.16);
    filter.Q.setValueAtTime(1.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(
      rarity === 'UR' || rarity === 'SECRET' ? 0.11 : rarity === 'SSR' ? 0.09 : 0.065,
      now + 0.015
    );
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.26);

    // Sub impact thump + sparkling chime
    this.playTone(180, 48, 0.28, 'sine', 0.075, 0);
    if (rarity === 'UR' || rarity === 'SECRET') {
      this.playTone(880, 1760, 0.28, 'triangle', 0.055, 0.02);
      this.playTone(1318.5, 2637, 0.36, 'sine', 0.055, 0.06);
    } else if (rarity === 'SSR') {
      this.playTone(659.25, 1318.5, 0.26, 'triangle', 0.052, 0.02);
      this.playTone(987.77, 1975.5, 0.3, 'sine', 0.048, 0.06);
    } else if (rarity === 'SR') {
      this.playTone(587.33, 1174.66, 0.22, 'triangle', 0.045, 0.02);
    } else {
      this.playTone(440, 880, 0.18, 'sine', 0.038, 0.02);
    }
  }

  public playCardFlipReveal(rarity: RarityType, cardIndex = 0) {
    const pitchLift = 1 + Math.min(cardIndex, 9) * 0.035;
    if (rarity === 'UR' || rarity === 'SECRET') {
      this.playTone(523.25, 1046.5, 0.18, 'triangle', 0.06, 0);
      this.playTone(783.99, 1567.98, 0.24, 'sine', 0.06, 0.05);
      this.playTone(1046.5, 2093, 0.34, 'sine', 0.065, 0.1);
    } else if (rarity === 'SSR') {
      this.playTone(587.33, 880, 0.16, 'triangle', 0.055, 0);
      this.playTone(880, 1318.5, 0.24, 'sine', 0.058, 0.055);
    } else if (rarity === 'SR') {
      this.playTone(493.88 * pitchLift, 739.99 * pitchLift, 0.12, 'triangle', 0.042, 0);
    } else {
      this.playTone(392 * pitchLift, 523.25 * pitchLift, 0.085, 'sine', 0.03, 0);
    }
  }

  public playUpgrade() {
    this.playConfirmChime();
  }

  public playEnhanceFail() {
    this.playTone(485, 290, 0.16, 'square', 0.058, 0);
    this.playTone(712, 398, 0.19, 'sawtooth', 0.044, 0.015);
    this.playTone(155, 72, 0.24, 'triangle', 0.068, 0.04);
    this.playTone(328, 218, 0.18, 'square', 0.036, 0.14);
  }

  public playEnhanceSuccess() {
    this.playTone(587.33, 587.33, 0.09, 'triangle', 0.05, 0);
    this.playTone(880, 1174.66, 0.18, 'sine', 0.062, 0.08);
    this.playTone(1318.5, 1760, 0.24, 'triangle', 0.042, 0.14);
  }

  public playLimitBreak() {
    this.playTone(392, 523.25, 0.14, 'sawtooth', 0.055, 0);
    this.playTone(523.25, 783.99, 0.18, 'triangle', 0.06, 0.11);
    this.playTone(1046.5, 1567.98, 0.36, 'sine', 0.072, 0.24);
  }

  /**
   * Dramatic Anime Diagonal Split-Screen Cut-In SFX:
   * High-frequency rising energy charge sweep -> Deep sub-bass impact gong + metallic shimmer.
   */
  public playAnimeCutInImpact(rarity: RarityType = 'UR') {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const isSecret = rarity === 'SECRET';

    // 1. High-frequency energy charge rising sweep (0.00s -> 0.21s)
    const sweepOsc = ctx.createOscillator();
    const sweepFilter = ctx.createBiquadFilter();
    const sweepGain = ctx.createGain();
    sweepOsc.type = 'sawtooth';
    sweepOsc.frequency.setValueAtTime(340, now);
    sweepOsc.frequency.exponentialRampToValueAtTime(isSecret ? 2680 : 2150, now + 0.19);
    sweepFilter.type = 'bandpass';
    sweepFilter.frequency.setValueAtTime(750, now);
    sweepFilter.frequency.exponentialRampToValueAtTime(4200, now + 0.19);
    sweepFilter.Q.setValueAtTime(2.6, now);
    sweepGain.gain.setValueAtTime(0.001, now);
    sweepGain.gain.linearRampToValueAtTime(0.085, now + 0.15);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    sweepOsc.connect(sweepFilter);
    sweepFilter.connect(sweepGain);
    sweepGain.connect(this.sfxGain);
    sweepOsc.start(now);
    sweepOsc.stop(now + 0.23);

    // High crystalline harmonic whine during charge
    this.playTone(980, isSecret ? 3136 : 2637, 0.19, 'sine', 0.042, 0.01);

    // 2. Deep Sub-Bass Impact Gong + Metallic Ring at t + 0.18s
    const hitAt = now + 0.18;

    // Sub-bass slam (118Hz -> 30Hz)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(isSecret ? 128 : 112, hitAt);
    subOsc.frequency.exponentialRampToValueAtTime(30, hitAt + 0.56);
    subGain.gain.setValueAtTime(0.001, hitAt);
    subGain.gain.linearRampToValueAtTime(0.16, hitAt + 0.015);
    subGain.gain.exponentialRampToValueAtTime(0.001, hitAt + 0.62);
    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);
    subOsc.start(hitAt);
    subOsc.stop(hitAt + 0.65);

    // Resonant metallic gong partials
    const gongFreqs = isSecret ? [196, 293.66, 466.16, 698.46] : [220, 329.63, 523.25, 783.99];
    gongFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, hitAt);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.985, hitAt + 0.68);
      g.gain.setValueAtTime(0.001, hitAt);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.065 : 0.042 / (idx * 0.55 + 1), hitAt + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, hitAt + 0.68);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(hitAt);
      osc.stop(hitAt + 0.72);
    });

    // Crisp filtered noise slash transient at impact
    const sampleCount = Math.floor(ctx.sampleRate * 0.18);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const ch = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sampleCount, 1.8);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'highpass';
    nFilter.frequency.setValueAtTime(900, hitAt);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.09, hitAt);
    nGain.gain.exponentialRampToValueAtTime(0.001, hitAt + 0.17);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(hitAt);
    noise.stop(hitAt + 0.18);
  }
}

export const soundEngine = new WebAudioSoundEngine();
export const soundFX = soundEngine;
