import type { PlaneSilhouette } from './airCatalog';

interface AcousticSpec {
  oscType: OscillatorType;
  subType: OscillatorType;
  whineType: OscillatorType;
  baseHz: number;
  pitchSpanHz: number;
  boostPitchHz: number;
  subRatio: number;
  whineRatio: number;
  whineGain: number;
  filterBaseHz: number;
  filterBoostHz: number;
  propLfoHz: number;
  propLfoDepth: number;
}

function getAcousticSpec(silhouette: PlaneSilhouette, tierIndex: number): AcousticSpec {
  if (silhouette === 'prop_single') {
    // Tier 1 Yak-3: Rhythmic V12 piston roar + wooden 3-blade prop chop
    return {
      oscType: 'sawtooth',
      subType: 'triangle',
      whineType: 'sine',
      baseHz: 54,
      pitchSpanHz: 58,
      boostPitchHz: 26,
      subRatio: 0.5,
      whineRatio: 2.0,
      whineGain: 0.008,
      filterBaseHz: 310,
      filterBoostHz: 560,
      propLfoHz: 15.5,
      propLfoDepth: 0.018,
    };
  }
  if (silhouette === 'prop_twin') {
    // Tier 2 P-38: Heavy dual-Allison twin-boom beat
    return {
      oscType: 'sawtooth',
      subType: 'square',
      whineType: 'triangle',
      baseHz: 62,
      pitchSpanHz: 64,
      boostPitchHz: 30,
      subRatio: 0.506, // slight detuned twin-engine beating!
      whineRatio: 1.5,
      whineGain: 0.012,
      filterBaseHz: 360,
      filterBoostHz: 640,
      propLfoHz: 19.0,
      propLfoDepth: 0.016,
    };
  }
  if (tierIndex <= 6) {
    // Tiers 3-6 Heavy Interceptor & Flanker Twin-Jets: Crisp turbofan whine + deep burner rumble
    const f = (tierIndex - 3) / 3;
    return {
      oscType: 'sawtooth',
      subType: 'triangle',
      whineType: 'sine',
      baseHz: 86 + f * 14,
      pitchSpanHz: 94 + f * 18,
      boostPitchHz: 48,
      subRatio: 0.5,
      whineRatio: 3.8 + f * 0.4,
      whineGain: 0.022,
      filterBaseHz: 480 + f * 90,
      filterBoostHz: 1120,
      propLfoHz: 0,
      propLfoDepth: 0,
    };
  }
  // Tiers 7-10 Apex Stealth & Hyperjets: Deep low-bypass twin-spool roar + supersonic scream
  const h = (tierIndex - 7) / 3;
  return {
    oscType: 'sawtooth',
    subType: 'sine',
    whineType: 'triangle',
    baseHz: 98 + h * 18,
    pitchSpanHz: 112 + h * 24,
    boostPitchHz: 64,
    subRatio: 0.48,
    whineRatio: 4.6 + h * 0.7,
    whineGain: 0.026,
    filterBaseHz: 560 + h * 140,
    filterBoostHz: 1450,
    propLfoHz: 0,
    propLfoDepth: 0,
  };
}

export class AirAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineWhineOsc: OscillatorNode | null = null;
  private engineWhineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private windNode: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private muted = false;
  private engineRunning = false;
  private silhouette: PlaneSilhouette = 'prop_single';
  private tierIndex = 1;

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.36, this.ctx.currentTime, 0.04);
    }
  }

  public setAircraftProfile(silhouette: PlaneSilhouette, tierIndex: number): void {
    this.silhouette = silhouette;
    this.tierIndex = Math.max(1, Math.min(10, tierIndex));
    if (!this.ctx || !this.engineRunning) return;

    const spec = getAcousticSpec(this.silhouette, this.tierIndex);
    const now = this.ctx.currentTime;
    if (this.engineOsc) this.engineOsc.type = spec.oscType;
    if (this.engineSubOsc) this.engineSubOsc.type = spec.subType;
    if (this.engineWhineOsc) this.engineWhineOsc.type = spec.whineType;
    if (this.engineWhineGain) {
      this.engineWhineGain.gain.setTargetAtTime(spec.whineGain, now, 0.06);
    }
    if (this.lfoOsc && this.lfoGain) {
      this.lfoOsc.frequency.setTargetAtTime(Math.max(1, spec.propLfoHz), now, 0.06);
      this.lfoGain.gain.setTargetAtTime(spec.propLfoDepth, now, 0.06);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.36;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public startEngine(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.engineRunning) return;
    this.engineRunning = true;

    const spec = getAcousticSpec(this.silhouette, this.tierIndex);
    const engGain = ctx.createGain();
    engGain.gain.value = 0.06;

    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = spec.filterBaseHz;
    engFilter.Q.value = 1.1;

    const osc = ctx.createOscillator();
    osc.type = spec.oscType;
    osc.frequency.value = spec.baseHz;
    osc.connect(engFilter);

    const sub = ctx.createOscillator();
    sub.type = spec.subType;
    sub.frequency.value = spec.baseHz * spec.subRatio;
    sub.connect(engFilter);

    const whineGain = ctx.createGain();
    whineGain.gain.value = spec.whineGain;
    const whineOsc = ctx.createOscillator();
    whineOsc.type = spec.whineType;
    whineOsc.frequency.value = spec.baseHz * spec.whineRatio;
    whineOsc.connect(whineGain);
    whineGain.connect(engGain);

    // Propeller chop LFO (active on prop planes, 0 depth on jets)
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = Math.max(1, spec.propLfoHz);
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = spec.propLfoDepth;
    lfo.connect(lfoGain);
    lfoGain.connect(engGain.gain);
    lfo.start();

    engFilter.connect(engGain);
    engGain.connect(this.masterGain);
    osc.start();
    sub.start();
    whineOsc.start();

    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const wind = ctx.createBufferSource();
    wind.buffer = buf;
    wind.loop = true;

    const wFilter = ctx.createBiquadFilter();
    wFilter.type = 'bandpass';
    wFilter.frequency.value = 640;
    wFilter.Q.value = 0.85;

    const wGain = ctx.createGain();
    wGain.gain.value = 0.025;

    wind.connect(wFilter);
    wFilter.connect(wGain);
    wGain.connect(this.masterGain);
    wind.start();

    this.engineOsc = osc;
    this.engineSubOsc = sub;
    this.engineWhineOsc = whineOsc;
    this.engineWhineGain = whineGain;
    this.engineFilter = engFilter;
    this.engineGain = engGain;
    this.lfoOsc = lfo;
    this.lfoGain = lfoGain;
    this.windNode = wind;
    this.windFilter = wFilter;
    this.windGain = wGain;
  }

  public updateEngine(speedRatio: number, boosting: boolean, slowMo = false): void {
    if (!this.ctx || !this.engineRunning || !this.engineOsc || !this.engineSubOsc) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0.2, Math.min(2.2, speedRatio));
    const slowScale = slowMo ? 0.55 : 1.0;
    const spec = getAcousticSpec(this.silhouette, this.tierIndex);

    const baseHz =
      (spec.baseHz + clamped * spec.pitchSpanHz + (boosting ? spec.boostPitchHz : 0)) * slowScale;
    this.engineOsc.frequency.setTargetAtTime(baseHz, now, 0.08);
    this.engineSubOsc.frequency.setTargetAtTime(baseHz * spec.subRatio, now, 0.08);
    if (this.engineWhineOsc) {
      this.engineWhineOsc.frequency.setTargetAtTime(
        baseHz * spec.whineRatio * (boosting ? 1.16 : 1.0),
        now,
        0.08
      );
    }
    if (this.engineWhineGain) {
      this.engineWhineGain.gain.setTargetAtTime(
        spec.whineGain * (boosting ? 1.65 : 1.0),
        now,
        0.08
      );
    }
    if (this.engineFilter) {
      this.engineFilter.frequency.setTargetAtTime(
        (boosting ? spec.filterBoostHz : spec.filterBaseHz + clamped * 220) * slowScale,
        now,
        0.09
      );
    }
    if (this.engineGain) {
      this.engineGain.gain.setTargetAtTime(boosting ? 0.11 : 0.058, now, 0.08);
    }
    if (this.lfoOsc && spec.propLfoHz > 0) {
      this.lfoOsc.frequency.setTargetAtTime(
        (spec.propLfoHz + clamped * 7.5 + (boosting ? 5 : 0)) * slowScale,
        now,
        0.09
      );
    }
    if (this.windFilter && this.windGain) {
      this.windFilter.frequency.setTargetAtTime(
        (boosting ? 1750 : 520 + clamped * 440) * slowScale,
        now,
        0.09
      );
      this.windGain.gain.setTargetAtTime(boosting ? 0.105 : 0.028 + clamped * 0.018, now, 0.09);
    }
  }

  public stopEngine(): void {
    if (!this.engineRunning) return;
    this.engineRunning = false;
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      this.engineWhineOsc?.stop();
      this.lfoOsc?.stop();
      this.windNode?.stop();
    } catch {
      // ignore
    }
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineWhineOsc = null;
    this.engineWhineGain = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.lfoOsc = null;
    this.lfoGain = null;
    this.windNode = null;
    this.windFilter = null;
    this.windGain = null;
  }

  public playTargetLock(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    [1180, 1580].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.055);
    });
  }

  public playGunShot(fastTier = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(fastTier ? 360 : 260, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.055);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playMissileLaunch(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;

    // Rocket ignition whoosh noise
    const dur = 0.52;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 0.7);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(950, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + 0.18);
    bp.frequency.exponentialRampToValueAtTime(420, now + dur);
    bp.Q.value = 1.2;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);

    // Booster tonal tail
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.2);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.46);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  public playExplosion(cinematicSlowMo = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const dur = cinematicSlowMo ? 1.05 : 0.46;

    // Deep punchy sub-bass boom
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(cinematicSlowMo ? 128 : 148, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + dur);
    sg.gain.setValueAtTime(0.42, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + dur + 0.02);

    // Filtered explosion crackle noise
    const bufLen = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(cinematicSlowMo ? 780 : 1450, now);
    filt.frequency.exponentialRampToValueAtTime(120, now + dur);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filt);
    filt.connect(ng);
    ng.connect(this.masterGain);
    src.start(now);
  }

  public playArmorHit(armorRemaining: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = armorRemaining ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(armorRemaining ? 540 : 195, now);
    osc.frequency.exponentialRampToValueAtTime(armorRemaining ? 185 : 68, now + 0.13);
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playRingPass(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    [587.33, 880].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  public playAfterburnerIgnite(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(88, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.25);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);

    // Burner ignition burst noise
    const dur = 0.28;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(420, now);
    filt.frequency.exponentialRampToValueAtTime(1600, now + dur);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.22, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filt);
    filt.connect(ng);
    ng.connect(this.masterGain);
    src.start(now);
  }

  public playCountdownPip(finalGo: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(finalGo ? 880 : 440, now);
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (finalGo ? 0.34 : 0.16));
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (finalGo ? 0.35 : 0.17));
  }

  public playPurchaseFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  public playFinishFanfare(won: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const chord = won ? [523.25, 659.25, 783.99, 1046.5] : [330, 293.66, 220];
    chord.forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public dispose(): void {
    this.stopEngine();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
