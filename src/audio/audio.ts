class AudioManager {
  private ctx: AudioContext | null = null;

  private initCtx(): void {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Create white noise buffer for break/step sounds
  private createNoiseBuffer(): AudioBuffer {
    this.initCtx();
    const bufferSize = this.ctx!.sampleRate * 0.2; // 0.2 seconds
    const buffer = this.ctx!.createBuffer(1, bufferSize, this.ctx!.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // 1. Break Block Sound (crunchy low-frequency noise decay)
  public playBreakSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer();

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(300, time);
      filter.frequency.exponentialRampToValueAtTime(10, time + 0.15);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.3, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.15);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(time);
      noise.stop(time + 0.15);

      // Low frequency thump
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(80, time);
      osc.frequency.exponentialRampToValueAtTime(20, time + 0.12);

      oscGain.gain.setValueAtTime(0.4, time);
      oscGain.gain.exponentialRampToValueAtTime(0.01, time + 0.12);

      osc.connect(oscGain);
      oscGain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 0.12);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  // 2. Place Block Sound (short hollow thump/pop)
  public playPlaceSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, time);
      osc.frequency.exponentialRampToValueAtTime(60, time + 0.08);

      gain.gain.setValueAtTime(0.25, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 0.08);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  // 3. Step Sound (very short soft click)
  public playStepSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer();

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(150, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.08, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(time);
      noise.stop(time + 0.04);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  // 4. Jump Sound (quick sweep up)
  public playJumpSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(120, time);
      osc.frequency.exponentialRampToValueAtTime(240, time + 0.1);

      gain.gain.setValueAtTime(0.12, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 0.1);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  // 5. UI Click Sound (short bright tone)
  public playClickSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, time);
      osc.frequency.setValueAtTime(1200, time + 0.03);

      gain.gain.setValueAtTime(0.1, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.07);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 0.07);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  // 6. Player Hurt Sound (retro low-pitch grunt)
  public playHurtSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, time);
      osc.frequency.linearRampToValueAtTime(70, time + 0.15);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(200, time);

      gain.gain.setValueAtTime(0.35, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.15);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 0.15);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  // 7. Sword swoosh (light filtered noise swing)
  public playSwordSwooshSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const time = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer();

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, time);
      filter.frequency.exponentialRampToValueAtTime(400, time + 0.18);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.25, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.18);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(time);
      noise.stop(time + 0.18);
    } catch (e) {}
  }

  // 8. Mace swoosh (heavy filtered noise swing)
  public playMaceSwooshSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const time = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer();

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(500, time);
      filter.frequency.exponentialRampToValueAtTime(100, time + 0.28);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.45, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.28);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(time);
      noise.stop(time + 0.28);
    } catch (e) {}
  }

  // 9. Pistol Gunshot (crack noise)
  public playPistolFireSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const time = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer();

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.5, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.15);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(time);
      noise.stop(time + 0.15);
    } catch (e) {}
  }

  // 10. AK-47 Fire Sound (rapid punchy burst)
  public playAKFireSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const time = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer();

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.55, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.08);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(time);
      noise.stop(time + 0.08);
    } catch (e) {}
  }

  // 11. Bow shoot (string twang)
  public playBowShootSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const time = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, time);
      osc.frequency.exponentialRampToValueAtTime(80, time + 0.22);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.3, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.22);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 0.22);
    } catch (e) {}
  }

  // 12. RPG launch sound (rocket whoosh)
  public playRPGFireSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const time = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer();

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, time);
      filter.frequency.exponentialRampToValueAtTime(20, time + 0.4);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.45, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.4);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(time);
      noise.stop(time + 0.4);
    } catch (e) {}
  }

  // 13. RPG / Rocket explosion (massive rumble)
  public playExplosionSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const time = this.ctx.currentTime;
      
      const expSize = this.ctx.sampleRate * 0.95; // 0.95 seconds
      const buffer = this.ctx.createBuffer(1, expSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < expSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(150, time);
      filter.frequency.exponentialRampToValueAtTime(10, time + 0.95);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.85, time);
      gain.gain.exponentialRampToValueAtTime(0.005, time + 0.95);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(time);
      noise.stop(time + 0.95);
    } catch (e) {}
  }

  // 13.5 Melee Punch sound (quick low-mid thump)
  public playPunchSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const time = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, time);
      osc.frequency.exponentialRampToValueAtTime(40, time + 0.12);
      gain.gain.setValueAtTime(0.3, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + 0.12);
    } catch (e) {}
  }

  // 14. Level up / Quest Completed Sound (a cheerful major triad arpeggio chime)
  public playQuestSuccessSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const time = this.ctx.currentTime;
      
      const playNote = (freq: number, startOffset: number, duration: number) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startOffset);
        gain.gain.setValueAtTime(0.18, startOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, startOffset + duration);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(startOffset);
        osc.stop(startOffset + duration);
      };

      // Play C major chord arpeggio (C4 - E4 - G4 - C5)
      playNote(261.63, time, 0.4);       // C4
      playNote(329.63, time + 0.12, 0.4);  // E4
      playNote(392.00, time + 0.24, 0.4);  // G4
      playNote(523.25, time + 0.36, 0.6);  // C5
    } catch (e) {}
  }

  // Countdown beep (short high-pitch click for 3-2-1)
  public playCountdownBeep(isFinal: boolean = false): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const freq = isFinal ? 880 : 440;
      const dur  = isFinal ? 0.28 : 0.12;

      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (isFinal) osc.frequency.linearRampToValueAtTime(freq * 1.5, t + dur);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.55, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
    } catch (e) {}
  }

  // Epic battle horn — plays on "BATTLE START!" announcement
  public playBattleStartSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      // --- Deep war drum hit ---
      const noiseLen = this.ctx.sampleRate * 0.4;
      const noiseBuf = this.ctx.createBuffer(1, noiseLen, this.ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) nd[i] = Math.random() * 2 - 1;

      const drumSrc = this.ctx.createBufferSource();
      drumSrc.buffer = noiseBuf;
      const drumFilt = this.ctx.createBiquadFilter();
      drumFilt.type = 'lowpass';
      drumFilt.frequency.setValueAtTime(120, t);
      const drumGain = this.ctx.createGain();
      drumGain.gain.setValueAtTime(1.2, t);
      drumGain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      drumSrc.connect(drumFilt); drumFilt.connect(drumGain); drumGain.connect(this.ctx.destination);
      drumSrc.start(t); drumSrc.stop(t + 0.4);

      // Repeat drum 3x
      for (let hit = 1; hit <= 3; hit++) {
        const ht = t + hit * 0.45;
        const hs = this.ctx.createBufferSource();
        hs.buffer = noiseBuf;
        const hf = this.ctx.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.setValueAtTime(120, ht);
        const hg = this.ctx.createGain(); hg.gain.setValueAtTime(1.2, ht); hg.gain.exponentialRampToValueAtTime(0.001, ht + 0.35);
        hs.connect(hf); hf.connect(hg); hg.connect(this.ctx.destination);
        hs.start(ht); hs.stop(ht + 0.4);
      }

      // --- Rising battle horn ---
      const horn = this.ctx.createOscillator();
      horn.type = 'sawtooth';
      horn.frequency.setValueAtTime(110, t + 0.5);
      horn.frequency.linearRampToValueAtTime(220, t + 1.2);
      horn.frequency.linearRampToValueAtTime(165, t + 1.8);

      const hornGain = this.ctx.createGain();
      hornGain.gain.setValueAtTime(0, t + 0.5);
      hornGain.gain.linearRampToValueAtTime(0.5, t + 0.65);
      hornGain.gain.setValueAtTime(0.5, t + 1.6);
      hornGain.gain.exponentialRampToValueAtTime(0.001, t + 2.2);

      const hornDist = this.ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 256 - 1;
        curve[i] = (Math.PI + 200) * x / (Math.PI + 200 * Math.abs(x));
      }
      hornDist.curve = curve;

      horn.connect(hornDist); hornDist.connect(hornGain); hornGain.connect(this.ctx.destination);
      horn.start(t + 0.5); horn.stop(t + 2.5);

      // --- HIGH PITCH "START!" scream tone ---
      const scream = this.ctx.createOscillator();
      scream.type = 'square';
      scream.frequency.setValueAtTime(660, t + 1.85);
      scream.frequency.linearRampToValueAtTime(880, t + 2.0);

      const screamGain = this.ctx.createGain();
      screamGain.gain.setValueAtTime(0.35, t + 1.85);
      screamGain.gain.exponentialRampToValueAtTime(0.001, t + 2.35);

      scream.connect(screamGain); screamGain.connect(this.ctx.destination);
      scream.start(t + 1.85); scream.stop(t + 2.4);

    } catch (e) {}
  }
}

export const audio = new AudioManager();
