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

  // 6b. Water Splash Sound (falling/entering water splash & bubbles)
  public playWaterSplashSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;

      // 1. Initial Impact Thump & Liquid Displacement
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, time);
      osc.frequency.exponentialRampToValueAtTime(75, time + 0.25);

      oscGain.gain.setValueAtTime(0.65, time);
      oscGain.gain.exponentialRampToValueAtTime(0.01, time + 0.25);

      osc.connect(oscGain);
      oscGain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + 0.25);

      // 2. Water Spray & White Noise Burst
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer();

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, time);
      filter.frequency.exponentialRampToValueAtTime(350, time + 0.35);
      filter.Q.value = 1.8;

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.5, time);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.35);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.ctx.destination);
      noise.start(time);
      noise.stop(time + 0.35);

      // 3. Secondary Water Droplet Bubbles
      for (let i = 0; i < 2; i++) {
        const delay = 0.08 + i * 0.07;
        const bloop = this.ctx.createOscillator();
        const bloopGain = this.ctx.createGain();

        bloop.type = 'sine';
        bloop.frequency.setValueAtTime(650 - i * 120, time + delay);
        bloop.frequency.exponentialRampToValueAtTime(250, time + delay + 0.09);

        bloopGain.gain.setValueAtTime(0.25, time + delay);
        bloopGain.gain.exponentialRampToValueAtTime(0.005, time + delay + 0.09);

        bloop.connect(bloopGain);
        bloopGain.connect(this.ctx.destination);
        bloop.start(time + delay);
        bloop.stop(time + delay + 0.09);
      }
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  // 6c. Ultra-Realistic Proximity-Based Bio-Acoustic Animal Vocalizations
  public playAnimalSound(animalType: number, dist: number): void {
    try {
      this.initCtx();
      if (!this.ctx) return;

      const maxDist = 22.0;
      if (dist > maxDist) return; // Player is too far away to hear!

      const vol = Math.max(0.02, (1.0 - dist / maxDist) * 0.55);
      const time = this.ctx.currentTime;

      if (animalType === 0) {
        // 🐮 COW ("Realistic Deep Moo")
        const osc = this.ctx.createOscillator();
        const sub = this.ctx.createOscillator();
        const filter1 = this.ctx.createBiquadFilter();
        const filter2 = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        sub.type = 'sine';

        // Pitch envelope: F0 vocal fold
        osc.frequency.setValueAtTime(105, time);
        osc.frequency.linearRampToValueAtTime(125, time + 0.35);
        osc.frequency.exponentialRampToValueAtTime(75, time + 0.95);

        sub.frequency.setValueAtTime(52, time);
        sub.frequency.exponentialRampToValueAtTime(38, time + 0.95);

        // Vocal tract formants F1 & F2
        filter1.type = 'bandpass'; filter1.frequency.setValueAtTime(450, time); filter1.Q.value = 2.5;
        filter2.type = 'lowpass'; filter2.frequency.setValueAtTime(850, time);

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(vol, time + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.005, time + 0.95);

        osc.connect(filter1); filter1.connect(filter2); filter2.connect(gain);
        sub.connect(gain); gain.connect(this.ctx.destination);
        osc.start(time); sub.start(time);
        osc.stop(time + 0.95); sub.stop(time + 0.95);
      }
      else if (animalType === 1) {
        // 🐑 SHEEP ("Realistic Baaa Bleat with Tremolo LFO")
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(240, time);
        osc.frequency.linearRampToValueAtTime(270, time + 0.25);
        osc.frequency.exponentialRampToValueAtTime(210, time + 0.7);

        // Vocal fold jitter / bleat tremor (8.5 Hz LFO)
        lfo.frequency.value = 8.5;
        lfoGain.gain.value = 18.0;
        lfo.connect(osc.frequency);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(750, time);
        filter.Q.value = 3.2;

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(vol * 0.85, time + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.005, time + 0.7);

        osc.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
        lfo.start(time); osc.start(time);
        lfo.stop(time + 0.7); osc.stop(time + 0.7);
      }
      else if (animalType === 2) {
        // 🐖 PIG ("Realistic Snort & Oink Grunt")
        // 1. Guttural vocal grunt
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, time);
        osc.frequency.exponentialRampToValueAtTime(380, time + 0.08);
        osc.frequency.exponentialRampToValueAtTime(180, time + 0.22);

        filter.type = 'bandpass'; filter.frequency.value = 550; filter.Q.value = 2.0;

        gain.gain.setValueAtTime(vol * 0.9, time);
        gain.gain.exponentialRampToValueAtTime(0.005, time + 0.22);

        osc.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
        osc.start(time); osc.stop(time + 0.22);

        // 2. Nasal air snort noise
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.createNoiseBuffer();
        const nFilter = this.ctx.createBiquadFilter();
        const nGain = this.ctx.createGain();
        nFilter.type = 'bandpass'; nFilter.frequency.value = 1800; nFilter.Q.value = 3.0;

        nGain.gain.setValueAtTime(vol * 0.4, time);
        nGain.gain.exponentialRampToValueAtTime(0.005, time + 0.15);

        noise.connect(nFilter); nFilter.connect(nGain); nGain.connect(this.ctx.destination);
        noise.start(time); noise.stop(time + 0.15);
      }
      else if (animalType === 3) {
        // 🐔 CHICKEN ("Authentic Cluck & Squawk Impulse")
        for (let i = 0; i < 2; i++) {
          const delay = i * 0.11;
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const gain = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(850, time + delay);
          osc.frequency.exponentialRampToValueAtTime(1650, time + delay + 0.04);
          osc.frequency.exponentialRampToValueAtTime(700, time + delay + 0.09);

          filter.type = 'bandpass'; filter.frequency.value = 1200;

          gain.gain.setValueAtTime(vol * 0.75, time + delay);
          gain.gain.exponentialRampToValueAtTime(0.005, time + delay + 0.09);

          osc.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
          osc.start(time + delay); osc.stop(time + delay + 0.09);
        }
      }
      else if (animalType === 4) {
        // 🦁 LION ("Terrifying Deep Apex Predator Roar")
        const osc = this.ctx.createOscillator();
        const sub = this.ctx.createOscillator();
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.createNoiseBuffer();

        const filter = this.ctx.createBiquadFilter();
        const nFilter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        // Sub-bass throat impact
        sub.type = 'sine';
        sub.frequency.setValueAtTime(45, time);
        sub.frequency.linearRampToValueAtTime(85, time + 0.4);
        sub.frequency.exponentialRampToValueAtTime(35, time + 1.25);

        // Vocal fold roar
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(120, time);
        osc.frequency.linearRampToValueAtTime(240, time + 0.4);
        osc.frequency.exponentialRampToValueAtTime(65, time + 1.25);

        filter.type = 'lowpass'; filter.frequency.setValueAtTime(420, time);
        nFilter.type = 'bandpass'; nFilter.frequency.setValueAtTime(480, time); nFilter.Q.value = 1.2;

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(vol * 1.4, time + 0.25);
        gain.gain.exponentialRampToValueAtTime(0.005, time + 1.25);

        osc.connect(filter); sub.connect(gain); noise.connect(nFilter);
        filter.connect(gain); nFilter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(time); sub.start(time); noise.start(time);
        osc.stop(time + 1.25); sub.stop(time + 1.25); noise.stop(time + 1.25);
      }
      else if (animalType === 5) {
        // 🐻 GRIZZLY BEAR ("Deep Guttural Bear Growl")
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(42, time);
        osc.frequency.linearRampToValueAtTime(85, time + 0.3);
        osc.frequency.exponentialRampToValueAtTime(38, time + 1.0);

        // Throat growl tremolo LFO (22 Hz)
        lfo.frequency.value = 22.0;
        lfoGain.gain.value = 0.5;
        lfo.connect(gain.gain);

        filter.type = 'lowpass'; filter.frequency.setValueAtTime(280, time);

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(vol * 1.3, time + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.005, time + 1.0);

        osc.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
        lfo.start(time); osc.start(time);
        lfo.stop(time + 1.0); osc.stop(time + 1.0);
      }
      else if (animalType === 6) {
        // 🦌 DEER / STAG ("Resonant Woodland Stag Bellow")
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(380, time);
        osc.frequency.linearRampToValueAtTime(440, time + 0.2);
        osc.frequency.exponentialRampToValueAtTime(260, time + 0.65);

        filter.type = 'bandpass'; filter.frequency.setValueAtTime(520, time); filter.Q.value = 2.2;

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(vol * 0.8, time + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.005, time + 0.65);

        osc.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
        osc.start(time); osc.stop(time + 0.65);
      }
      else if (animalType === 7) {
        // 🐕 WOLF / DOG ("Haunting Realistic Wolf Howl")
        const isHowl = Math.random() < 0.65;
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const gain = this.ctx.createGain();

        if (isHowl) {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(350, time);
          osc.frequency.linearRampToValueAtTime(780, time + 0.5);
          osc.frequency.linearRampToValueAtTime(720, time + 1.0);
          osc.frequency.exponentialRampToValueAtTime(410, time + 1.5);

          // Howl vibrato LFO (4.5 Hz)
          lfo.frequency.value = 4.5;
          lfoGain.gain.value = 14.0;
          lfo.connect(osc.frequency);

          gain.gain.setValueAtTime(0.01, time);
          gain.gain.linearRampToValueAtTime(vol * 1.1, time + 0.2);
          gain.gain.exponentialRampToValueAtTime(0.005, time + 1.5);

          osc.connect(gain); gain.connect(this.ctx.destination);
          lfo.start(time); osc.start(time);
          lfo.stop(time + 1.5); osc.stop(time + 1.5);
        } else {
          // Sharp Wolf Bark
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(320, time);
          osc.frequency.exponentialRampToValueAtTime(580, time + 0.06);
          osc.frequency.exponentialRampToValueAtTime(210, time + 0.22);

          const filter = this.ctx.createBiquadFilter();
          filter.type = 'bandpass'; filter.frequency.value = 650;

          gain.gain.setValueAtTime(vol * 1.0, time);
          gain.gain.exponentialRampToValueAtTime(0.005, time + 0.22);

          osc.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
          osc.start(time); osc.stop(time + 0.22);
        }
      }
      else if (animalType === 8) {
        // 🐎 HORSE ("Realistic Whinny & Nostril Snort")
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(550, time);
        osc.frequency.linearRampToValueAtTime(1150, time + 0.3);
        osc.frequency.exponentialRampToValueAtTime(680, time + 0.85);

        // Rapid Whinny Vibrato (28 Hz flutter)
        lfo.frequency.value = 28.0;
        lfoGain.gain.value = 45.0;
        lfo.connect(osc.frequency);

        filter.type = 'bandpass'; filter.frequency.setValueAtTime(950, time);

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(vol * 0.9, time + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.005, time + 0.85);

        osc.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
        lfo.start(time); osc.start(time);
        lfo.stop(time + 0.85); osc.stop(time + 0.85);

        // Nostril Exhale Snort at end
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.createNoiseBuffer();
        const nFilter = this.ctx.createBiquadFilter();
        const nGain = this.ctx.createGain();
        nFilter.type = 'lowpass'; nFilter.frequency.value = 600;

        nGain.gain.setValueAtTime(vol * 0.35, time + 0.6);
        nGain.gain.exponentialRampToValueAtTime(0.005, time + 0.95);

        noise.connect(nFilter); nFilter.connect(nGain); nGain.connect(this.ctx.destination);
        noise.start(time + 0.6); noise.stop(time + 0.95);
      }
      else {
        // 🦅 FLYING EAGLE ("High-Fidelity Soaring Hawk Screech")
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(1450, time);
        osc.frequency.linearRampToValueAtTime(2900, time + 0.15);
        osc.frequency.exponentialRampToValueAtTime(1050, time + 0.45);

        filter.type = 'highpass'; filter.frequency.value = 1000;

        gain.gain.setValueAtTime(0.01, time);
        gain.gain.linearRampToValueAtTime(vol * 0.8, time + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.005, time + 0.45);

        osc.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
        osc.start(time); osc.stop(time + 0.45);
      }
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

  // 19. Space Rocket Blast-Off Thruster Sound
  public playRocketLaunchSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      // Heavy sub-bass booster ignition
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sawtooth';
      sub.frequency.setValueAtTime(35, t);
      sub.frequency.linearRampToValueAtTime(75, t + 0.8);
      sub.frequency.exponentialRampToValueAtTime(40, t + 3.5);

      subGain.gain.setValueAtTime(0.01, t);
      subGain.gain.linearRampToValueAtTime(0.7, t + 0.3);
      subGain.gain.exponentialRampToValueAtTime(0.01, t + 3.5);

      sub.connect(subGain); subGain.connect(this.ctx.destination);
      sub.start(t); sub.stop(t + 3.5);

      // Rocket thruster exhaust noise roar
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer();
      const filter = this.ctx.createBiquadFilter();
      const noiseGain = this.ctx.createGain();

      filter.type = 'lowpass'; filter.frequency.setValueAtTime(450, t);
      filter.frequency.linearRampToValueAtTime(1200, t + 1.2);

      noiseGain.gain.setValueAtTime(0.01, t);
      noiseGain.gain.linearRampToValueAtTime(0.6, t + 0.4);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 3.5);

      noise.connect(filter); filter.connect(noiseGain); noiseGain.connect(this.ctx.destination);
      noise.start(t); noise.stop(t + 3.5);
    } catch (e) {}
  }

  // 20. Space Hyperdrive Warp Sound
  public playWarpSpeedSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(200, t);
      osc.frequency.exponentialRampToValueAtTime(3200, t + 1.2);

      gain.gain.setValueAtTime(0.01, t);
      gain.gain.linearRampToValueAtTime(0.5, t + 0.6);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.4);

      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 1.4);
    } catch (e) {}
  }

  // 21. Alien Plasma Laser Sound
  public playLaserSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1800, t);
      osc.frequency.exponentialRampToValueAtTime(150, t + 0.18);

      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.005, t + 0.18);

      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.18);
    } catch (e) {}
  }

  // 22. Vehicle Nitro Boost Sound
  public playNitroBoostSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      filter.type = 'highpass'; filter.frequency.setValueAtTime(800, t);
      filter.frequency.exponentialRampToValueAtTime(3500, t + 0.6);

      gain.gain.setValueAtTime(0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.6);

      noise.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
      noise.start(t); noise.stop(t + 0.6);
    } catch (e) {}
  }

  // 23. UFO Plasma Beam Hum Sound
  public playUfoBeamSound(): void {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.linearRampToValueAtTime(880, t + 0.4);
      osc.frequency.linearRampToValueAtTime(440, t + 0.8);

      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.8);

      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + 0.8);
    } catch (e) {}
  }
}

export const audio = new AudioManager();
