class ProceduralAudioSynth {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
  }

  private playTone(freq: number, endFreq: number, duration: number, type: OscillatorType, gainVal = 0.08): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playSwing(): void {
    this.playTone(260, 95, 0.14, 'triangle', 0.07);
  }

  public playHit(): void {
    this.playTone(150, 52, 0.12, 'sawtooth', 0.08);
  }

  public playSkillCast(): void {
    this.playTone(340, 680, 0.25, 'sine', 0.09);
    window.setTimeout(() => this.playTone(520, 880, 0.22, 'triangle', 0.06), 60);
  }

  public playJump(): void {
    this.playTone(190, 360, 0.15, 'sine', 0.05);
  }

  public playGather(): void {
    this.playTone(440, 660, 0.16, 'sine', 0.06);
  }

  public playCoin(): void {
    this.playTone(880, 1320, 0.12, 'sine', 0.06);
  }

  public playLevelUp(): void {
    this.playTone(440, 554, 0.18, 'triangle', 0.08);
    window.setTimeout(() => this.playTone(554, 659, 0.18, 'triangle', 0.08), 120);
    window.setTimeout(() => this.playTone(659, 880, 0.3, 'triangle', 0.09), 240);
  }
}

export const audioSynth = new ProceduralAudioSynth();
