class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.noiseBuffer) {
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  private crowdAmbienceNode: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private lastSpokenAt = 0;

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopCrowdAmbience();
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // ignore
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startCrowdAmbience() {
    if (this.muted || this.crowdAmbienceNode) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    try {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.65;

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.9);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      this.crowdAmbienceNode = { src, gain };
    } catch {
      // ignore
    }
  }

  public stopCrowdAmbience() {
    if (!this.crowdAmbienceNode || !this.ctx) {
      this.crowdAmbienceNode = null;
      return;
    }
    const { src, gain } = this.crowdAmbienceNode;
    this.crowdAmbienceNode = null;
    try {
      const now = this.ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      setTimeout(() => {
        try {
          src.stop();
        } catch {
          // ignore
        }
      }, 280);
    } catch {
      // ignore
    }
  }

  public playKick(power = 0.7) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const startFreq = 130 + power * 55;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.14);

    gain.gain.setValueAtTime(0.28 + power * 0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 600 + power * 400;
      filter.Q.value = 1.2;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.09 + power * 0.1, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.08);
    }
  }

  public playTackle(hard = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const slide = ctx.createBufferSource();
      slide.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(hard ? 920 : 680, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.22);
      filter.Q.value = 0.9;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(hard ? 0.22 : 0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      slide.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      slide.start(now);
      slide.stop(now + 0.25);
    }

    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(hard ? 110 : 88, now);
    thud.frequency.exponentialRampToValueAtTime(34, now + 0.12);
    tGain.gain.setValueAtTime(hard ? 0.25 : 0.15, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    thud.connect(tGain);
    tGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.14);
  }

  public playWhistle(long = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = long ? 0.55 : 0.24;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const masterGain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(2880, now);
    osc2.frequency.setValueAtTime(2940, now);

    lfo.frequency.setValueAtTime(34, now);
    lfoGain.gain.setValueAtTime(75, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(0.11, now + 0.02);
    masterGain.gain.setValueAtTime(0.11, now + duration - 0.05);
    masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.connect(masterGain);
    osc2.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    osc1.stop(now + duration + 0.02);
    osc2.stop(now + duration + 0.02);
    lfo.stop(now + duration + 0.02);
  }

  public playFoulWhistle() {
    this.playWhistle(false);
    window.setTimeout(() => {
      if (!this.muted) this.playWhistle(true);
    }, 240);
  }

  public playCrowdGasp() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(310, now + 0.75);
    filter.Q.value = 0.9;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.9);
  }

  public speakCommentary(text: string, priority = false) {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const now = performance.now();
    if (!priority && now - this.lastSpokenAt < 3400) return;
    try {
      const synth = window.speechSynthesis;
      if (priority) synth.cancel();
      else if (synth.speaking) return;

      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.08;
      utter.pitch = 1.0;
      utter.volume = 0.55;
      this.lastSpokenAt = now;
      synth.speak(utter);
    } catch {
      // Speech API optional across browsers
    }
  }

  public playPostClang() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [390, 620, 980];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.16 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.46);
    });
  }

  public playGoalRoar() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.linearRampToValueAtTime(880, now + 0.4);
    filter.frequency.linearRampToValueAtTime(480, now + 1.9);
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.18);
    gain.gain.setValueAtTime(0.22, now + 0.9);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.95);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 2.0);
  }

  private introNodes: { gain: GainNode; nodes: AudioScheduledSourceNode[] } | null = null;

  public playSave() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.1);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playCinematicIntro() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state === 'suspended') return;
    this.stopIntro();

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.55, now + 0.35);
    master.gain.setValueAtTime(0.55, now + 4.2);
    master.gain.exponentialRampToValueAtTime(0.001, now + 5.1);
    master.connect(ctx.destination);

    const sources: AudioScheduledSourceNode[] = [];

    // 1. Deep stadium atmospheric sub-drone & riser (0s -> 4.8s)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(42, now);
    subOsc.frequency.exponentialRampToValueAtTime(58, now + 2.2);
    subOsc.frequency.exponentialRampToValueAtTime(46, now + 4.8);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.32, now + 0.9);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 4.9);
    subOsc.connect(subGain);
    subGain.connect(master);
    subOsc.start(now);
    subOsc.stop(now + 5.0);
    sources.push(subOsc);

    // 2. Crisp white-neon harmonic shimmer chord
    [220, 329.63, 440].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + 0.35);
      g.gain.setValueAtTime(0.001, now + 0.35);
      g.gain.linearRampToValueAtTime(0.045 / (idx + 1), now + 1.8);
      g.gain.setValueAtTime(0.04 / (idx + 1), now + 3.6);
      g.gain.exponentialRampToValueAtTime(0.001, now + 4.9);
      osc.connect(g);
      g.connect(master);
      osc.start(now + 0.35);
      osc.stop(now + 5.0);
      sources.push(osc);
    });

    // 3. Dramatic stadium crowd swell + impact hit at 2.15s
    if (this.noiseBuffer) {
      const crowd = ctx.createBufferSource();
      crowd.buffer = this.noiseBuffer;
      crowd.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(240, now);
      filter.frequency.linearRampToValueAtTime(760, now + 2.4);
      filter.frequency.linearRampToValueAtTime(420, now + 4.8);
      filter.Q.value = 0.85;

      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.001, now);
      cGain.gain.linearRampToValueAtTime(0.14, now + 1.4);
      cGain.gain.linearRampToValueAtTime(0.24, now + 2.35);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 4.95);

      crowd.connect(filter);
      filter.connect(cGain);
      cGain.connect(master);
      crowd.start(now);
      crowd.stop(now + 5.0);
      sources.push(crowd);
    }

    // 4. Cinematic impact thud synced to AFOOTBALL text reveal (~2.15s)
    const hitOsc = ctx.createOscillator();
    const hitGain = ctx.createGain();
    hitOsc.type = 'sine';
    hitOsc.frequency.setValueAtTime(115, now + 2.15);
    hitOsc.frequency.exponentialRampToValueAtTime(32, now + 2.75);
    hitGain.gain.setValueAtTime(0.001, now + 2.14);
    hitGain.gain.linearRampToValueAtTime(0.45, now + 2.17);
    hitGain.gain.exponentialRampToValueAtTime(0.001, now + 2.95);
    hitOsc.connect(hitGain);
    hitGain.connect(master);
    hitOsc.start(now + 2.14);
    hitOsc.stop(now + 3.0);
    sources.push(hitOsc);

    this.introNodes = { gain: master, nodes: sources };
  }

  public stopIntro() {
    if (!this.introNodes || !this.ctx) return;
    const { gain, nodes } = this.introNodes;
    try {
      const now = this.ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      setTimeout(() => {
        nodes.forEach((n) => {
          try {
            n.stop();
          } catch {
            // already stopped
          }
        });
      }, 220);
    } catch {
      // ignore audio state
    }
    this.introNodes = null;
  }

  private packNodes: { gain: GainNode; nodes: AudioScheduledSourceNode[] } | null = null;

  public stopPackOpeningAudio() {
    if (!this.packNodes || !this.ctx) {
      this.packNodes = null;
      return;
    }
    const { gain, nodes } = this.packNodes;
    this.packNodes = null;
    try {
      const now = this.ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      setTimeout(() => {
        nodes.forEach((n) => {
          try {
            n.stop();
          } catch {
            // ignore
          }
        });
      }, 200);
    } catch {
      // ignore
    }
  }

  public playPackOpeningSequence(rarity: 'common' | 'rare' | 'epic' | 'legendary' | 'iconic' | 'special') {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopPackOpeningAudio();

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.55, now + 0.25);
    master.gain.setValueAtTime(0.55, now + 3.0);
    master.gain.exponentialRampToValueAtTime(0.001, now + 4.0);
    master.connect(ctx.destination);

    const sources: AudioScheduledSourceNode[] = [];

    // 1. Deep stadium tunnel sub-bass riser (0 -> 2.75s)
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(38, now);
    sub.frequency.exponentialRampToValueAtTime(92, now + 2.65);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.32, now + 0.55);
    subGain.gain.linearRampToValueAtTime(0.42, now + 2.55);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 2.85);
    sub.connect(subGain);
    subGain.connect(master);
    sub.start(now);
    sub.stop(now + 2.9);
    sources.push(sub);

    // 2. Blue/Green spinning energy turbine sweep
    const spinOsc = ctx.createOscillator();
    const spinGain = ctx.createGain();
    const spinFilter = ctx.createBiquadFilter();
    spinOsc.type = 'sawtooth';
    spinOsc.frequency.setValueAtTime(110, now + 0.25);
    spinOsc.frequency.exponentialRampToValueAtTime(520, now + 2.65);
    spinFilter.type = 'bandpass';
    spinFilter.frequency.setValueAtTime(320, now + 0.25);
    spinFilter.frequency.exponentialRampToValueAtTime(2200, now + 2.65);
    spinFilter.Q.value = 3.2;
    spinGain.gain.setValueAtTime(0.001, now + 0.25);
    spinGain.gain.linearRampToValueAtTime(0.12, now + 1.1);
    spinGain.gain.linearRampToValueAtTime(0.22, now + 2.55);
    spinGain.gain.exponentialRampToValueAtTime(0.001, now + 2.78);
    spinOsc.connect(spinFilter);
    spinFilter.connect(spinGain);
    spinGain.connect(master);
    spinOsc.start(now + 0.25);
    spinOsc.stop(now + 2.82);
    sources.push(spinOsc);

    // 3. Rhythmic stadium strobe ticks while lights flash
    const strobeTimes = [0.6, 0.95, 1.25, 1.52, 1.76, 1.98, 2.18, 2.36, 2.52];
    strobeTimes.forEach((t, idx) => {
      const pulse = ctx.createOscillator();
      const pGain = ctx.createGain();
      pulse.type = 'triangle';
      pulse.frequency.setValueAtTime(360 + idx * 55, now + t);
      pGain.gain.setValueAtTime(0.001, now + t);
      pGain.gain.linearRampToValueAtTime(0.09, now + t + 0.015);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.14);
      pulse.connect(pGain);
      pGain.connect(master);
      pulse.start(now + t);
      pulse.stop(now + t + 0.16);
      sources.push(pulse);
    });

    // 4. Rising stadium crowd swell
    if (this.noiseBuffer) {
      const crowd = ctx.createBufferSource();
      crowd.buffer = this.noiseBuffer;
      crowd.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(280, now);
      filter.frequency.exponentialRampToValueAtTime(980, now + 2.7);
      filter.Q.value = 0.75;
      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.001, now);
      cGain.gain.linearRampToValueAtTime(0.14, now + 0.9);
      cGain.gain.linearRampToValueAtTime(0.28, now + 2.7);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 3.9);
      crowd.connect(filter);
      filter.connect(cGain);
      cGain.connect(master);
      crowd.start(now);
      crowd.stop(now + 3.95);
      sources.push(crowd);
    }

    // Extra crackle cue at 2.1s for Legendary/Iconic anticipation
    if (rarity === 'legendary' || rarity === 'iconic' || rarity === 'special') {
      const herald = ctx.createOscillator();
      const hGain = ctx.createGain();
      herald.type = 'sine';
      herald.frequency.setValueAtTime(587.33, now + 2.05);
      herald.frequency.exponentialRampToValueAtTime(880, now + 2.68);
      hGain.gain.setValueAtTime(0.001, now + 2.05);
      hGain.gain.linearRampToValueAtTime(0.1, now + 2.35);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + 2.75);
      herald.connect(hGain);
      hGain.connect(master);
      herald.start(now + 2.05);
      herald.stop(now + 2.8);
      sources.push(herald);
    }

    this.packNodes = { gain: master, nodes: sources };
  }

  public playPackRevealExplosion(rarity: 'common' | 'rare' | 'epic' | 'legendary' | 'iconic' | 'special') {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const isHighTier = rarity === 'legendary' || rarity === 'iconic' || rarity === 'special';

    // Impact bass boom
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(isHighTier ? 140 : 115, now);
    boom.frequency.exponentialRampToValueAtTime(28, now + 0.65);
    boomGain.gain.setValueAtTime(0.001, now);
    boomGain.gain.linearRampToValueAtTime(isHighTier ? 0.55 : 0.38, now + 0.02);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    boom.connect(boomGain);
    boomGain.connect(ctx.destination);
    boom.start(now);
    boom.stop(now + 0.75);

    // Rarity chord fanfare
    const chordMap: Record<typeof rarity, number[]> = {
      common: [261.63, 329.63, 392.0],
      rare: [293.66, 369.99, 440.0, 587.33],
      epic: [329.63, 415.3, 493.88, 659.25],
      legendary: [349.23, 440.0, 523.25, 698.46, 880.0],
      iconic: [392.0, 493.88, 587.33, 783.99, 987.77],
      special: [392.0, 493.88, 587.33, 783.99, 987.77],
    };

    chordMap[rarity].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = isHighTier ? 'sawtooth' : 'triangle';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isHighTier ? 2800 : 1800, now);
      filter.frequency.exponentialRampToValueAtTime(750, now + 1.4);

      osc.frequency.setValueAtTime(freq, now + idx * 0.035);
      g.gain.setValueAtTime(0.001, now + idx * 0.035);
      g.gain.linearRampToValueAtTime(0.085 / (1 + idx * 0.25), now + idx * 0.035 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.55);

      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.035);
      osc.stop(now + 1.6);
    });

    // Stadium crowd roar burst
    if (this.noiseBuffer) {
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isHighTier ? 1100 : 750, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 1.4);
      filter.Q.value = 0.65;
      const bGain = ctx.createGain();
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.linearRampToValueAtTime(isHighTier ? 0.26 : 0.16, now + 0.06);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
      burst.connect(filter);
      filter.connect(bGain);
      bGain.connect(ctx.destination);
      burst.start(now);
      burst.stop(now + 1.5);
    }
  }
}

export const soundEngine = new SoundEngine();
