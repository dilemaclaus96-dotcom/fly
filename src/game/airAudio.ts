import type { PlaneId, PlaneSilhouette } from './airCatalog';

export interface AcousticSpec {
  isProp: boolean;
  isTwin: boolean;
  oscType: OscillatorType;
  subType: OscillatorType;
  baseHz: number;
  pitchSpanHz: number;
  boostPitchHz: number;
  subRatio: number;
  whineBaseHz: number;
  whineSpanHz: number;
  whineGain: number;
  tonalGain: number;
  tonalBoostGain: number;
  filterBaseHz: number;
  filterBoostHz: number;
  jetNoiseGain: number;
  jetBoostNoiseGain: number;
  jetCutoffHz: number;
  jetBoostCutoffHz: number;
  rushBaseHz: number;
  rushBoostHz: number;
  rushBaseGain: number;
  rushBoostGain: number;
  propLfoHz: number;
  propLfoDepth: number;
  stereoWidth: number;
}

export function getAcousticSpec(
  planeId: PlaneId,
  silhouette: PlaneSilhouette,
  tierIndex: number
): AcousticSpec {
  switch (planeId) {
    case 'strizh_1':
      // SP-01 Iskra: clean, warm single-core jet turbine roar (zero harsh high-frequency whine/buzz)
      return {
        isProp: false,
        isTwin: false,
        oscType: 'sine',
        subType: 'sine',
        baseHz: 68,
        pitchSpanHz: 38,
        boostPitchHz: 26,
        subRatio: 0.5,
        whineBaseHz: 210,
        whineSpanHz: 110,
        whineGain: 0.012,
        tonalGain: 0.22,
        tonalBoostGain: 0.34,
        filterBaseHz: 280,
        filterBoostHz: 540,
        jetNoiseGain: 0.54,
        jetBoostNoiseGain: 0.96,
        jetCutoffHz: 580,
        jetBoostCutoffHz: 1450,
        rushBaseHz: 620,
        rushBoostHz: 1500,
        rushBaseGain: 0.22,
        rushBoostGain: 0.48,
        propLfoHz: 0,
        propLfoDepth: 0,
        stereoWidth: 0.22,
      };
    case 'korsar_2':
      // CR-02 Korsar-X: deep twin jet turbines with smooth low-mid punch (no fan/buzz)
      return {
        isProp: false,
        isTwin: true,
        oscType: 'sine',
        subType: 'sine',
        baseHz: 56,
        pitchSpanHz: 34,
        boostPitchHz: 24,
        subRatio: 0.506,
        whineBaseHz: 185,
        whineSpanHz: 95,
        whineGain: 0.011,
        tonalGain: 0.28,
        tonalBoostGain: 0.42,
        filterBaseHz: 250,
        filterBoostHz: 490,
        jetNoiseGain: 0.72,
        jetBoostNoiseGain: 1.14,
        jetCutoffHz: 560,
        jetBoostCutoffHz: 1520,
        rushBaseHz: 540,
        rushBoostHz: 1420,
        rushBaseGain: 0.28,
        rushBoostGain: 0.62,
        propLfoHz: 0,
        propLfoDepth: 0,
        stereoWidth: 0.48,
      };
    case 'typhoon_s':
      // TS-03 Typhoon-Sigma: authoritative dual-turbofan thrust roar + smooth low-mid spool
      return {
        isProp: false,
        isTwin: true,
        oscType: 'sine',
        subType: 'sine',
        baseHz: 64,
        pitchSpanHz: 36,
        boostPitchHz: 24,
        subRatio: 0.504,
        whineBaseHz: 200,
        whineSpanHz: 105,
        whineGain: 0.012,
        tonalGain: 0.24,
        tonalBoostGain: 0.38,
        filterBaseHz: 260,
        filterBoostHz: 510,
        jetNoiseGain: 0.64,
        jetBoostNoiseGain: 1.04,
        jetCutoffHz: 580,
        jetBoostCutoffHz: 1550,
        rushBaseHz: 580,
        rushBoostHz: 1480,
        rushBaseGain: 0.25,
        rushBoostGain: 0.54,
        propLfoHz: 0,
        propLfoDepth: 0,
        stereoWidth: 0.38,
      };
    case 'yastreb_m':
      // YZ-04 Hawk Zenith: heavy dual D-30F6 interceptor thunder
      return {
        isProp: false,
        isTwin: true,
        oscType: 'sine',
        subType: 'sine',
        baseHz: 72,
        pitchSpanHz: 44,
        boostPitchHz: 30,
        subRatio: 0.5,
        whineBaseHz: 220,
        whineSpanHz: 115,
        whineGain: 0.013,
        tonalGain: 0.25,
        tonalBoostGain: 0.39,
        filterBaseHz: 270,
        filterBoostHz: 520,
        jetNoiseGain: 0.7,
        jetBoostNoiseGain: 1.1,
        jetCutoffHz: 620,
        jetBoostCutoffHz: 1620,
        rushBaseHz: 610,
        rushBoostHz: 1520,
        rushBaseGain: 0.29,
        rushBoostGain: 0.62,
        propLfoHz: 0,
        propLfoDepth: 0,
        stereoWidth: 0.42,
      };
    case 'valkyrie_gt':
      // VN-05 Valkyrie Nova: sculpted twin forward-swept intake howl + deep thrust
      return {
        isProp: false,
        isTwin: true,
        oscType: 'sine',
        subType: 'sine',
        baseHz: 70,
        pitchSpanHz: 42,
        boostPitchHz: 28,
        subRatio: 0.748,
        whineBaseHz: 215,
        whineSpanHz: 110,
        whineGain: 0.013,
        tonalGain: 0.26,
        tonalBoostGain: 0.4,
        filterBaseHz: 270,
        filterBoostHz: 530,
        jetNoiseGain: 0.74,
        jetBoostNoiseGain: 1.15,
        jetCutoffHz: 640,
        jetBoostCutoffHz: 1650,
        rushBaseHz: 620,
        rushBoostHz: 1560,
        rushBaseGain: 0.31,
        rushBoostGain: 0.66,
        propLfoHz: 0,
        propLfoDepth: 0,
        stereoWidth: 0.46,
      };
    case 'buran_9':
      // BR-06 Buran-9: heavy dual F110 deep-chest roar + forceful shockwave boost
      return {
        isProp: false,
        isTwin: true,
        oscType: 'sine',
        subType: 'sine',
        baseHz: 62,
        pitchSpanHz: 40,
        boostPitchHz: 28,
        subRatio: 0.506,
        whineBaseHz: 205,
        whineSpanHz: 105,
        whineGain: 0.012,
        tonalGain: 0.28,
        tonalBoostGain: 0.43,
        filterBaseHz: 260,
        filterBoostHz: 540,
        jetNoiseGain: 0.78,
        jetBoostNoiseGain: 1.22,
        jetCutoffHz: 610,
        jetBoostCutoffHz: 1680,
        rushBaseHz: 600,
        rushBoostHz: 1540,
        rushBaseGain: 0.33,
        rushBoostGain: 0.70,
        propLfoHz: 0,
        propLfoDepth: 0,
        stereoWidth: 0.48,
      };
    case 'phantom_x':
      // PX-07 Phantom-X: vector-thrust low bass surge + stealth ducted resonance
      return {
        isProp: false,
        isTwin: true,
        oscType: 'sine',
        subType: 'sine',
        baseHz: 65,
        pitchSpanHz: 42,
        boostPitchHz: 30,
        subRatio: 0.496,
        whineBaseHz: 215,
        whineSpanHz: 115,
        whineGain: 0.013,
        tonalGain: 0.29,
        tonalBoostGain: 0.44,
        filterBaseHz: 275,
        filterBoostHz: 560,
        jetNoiseGain: 0.83,
        jetBoostNoiseGain: 1.28,
        jetCutoffHz: 650,
        jetBoostCutoffHz: 1720,
        rushBaseHz: 630,
        rushBoostHz: 1600,
        rushBaseGain: 0.35,
        rushBoostGain: 0.74,
        propLfoHz: 0,
        propLfoDepth: 0,
        stereoWidth: 0.5,
      };
    case 'mirage_v':
      // MV-08 Mirage-V: crisp Mach-2 delta razor rush + piercing turbine authority
      return {
        isProp: false,
        isTwin: false,
        oscType: 'sine',
        subType: 'sine',
        baseHz: 82,
        pitchSpanHz: 50,
        boostPitchHz: 34,
        subRatio: 0.5,
        whineBaseHz: 240,
        whineSpanHz: 130,
        whineGain: 0.014,
        tonalGain: 0.28,
        tonalBoostGain: 0.44,
        filterBaseHz: 300,
        filterBoostHz: 600,
        jetNoiseGain: 0.88,
        jetBoostNoiseGain: 1.34,
        jetCutoffHz: 700,
        jetBoostCutoffHz: 1820,
        rushBaseHz: 680,
        rushBoostHz: 1680,
        rushBaseGain: 0.38,
        rushBoostGain: 0.79,
        propLfoHz: 0,
        propLfoDepth: 0,
        stereoWidth: 0.38,
      };
    case 'thunder_s':
      // GS-09 Thunder Striker: cavernous dual-shrouded over-wing stealth exhaust thunder
      return {
        isProp: false,
        isTwin: true,
        oscType: 'sine',
        subType: 'sine',
        baseHz: 58,
        pitchSpanHz: 38,
        boostPitchHz: 28,
        subRatio: 0.503,
        whineBaseHz: 195,
        whineSpanHz: 105,
        whineGain: 0.013,
        tonalGain: 0.31,
        tonalBoostGain: 0.47,
        filterBaseHz: 270,
        filterBoostHz: 560,
        jetNoiseGain: 0.94,
        jetBoostNoiseGain: 1.42,
        jetCutoffHz: 630,
        jetBoostCutoffHz: 1750,
        rushBaseHz: 610,
        rushBoostHz: 1620,
        rushBaseGain: 0.36,
        rushBoostGain: 0.74,
        propLfoHz: 0,
        propLfoDepth: 0,
        stereoWidth: 0.56,
      };
    case 'sokol_x_gold':
      // SO-10 Sokol Omega: massive stealth flagship bass core + thunderous supersonic afterburner roar (zero harsh screech)
      return {
        isProp: false,
        isTwin: true,
        oscType: 'sine',
        subType: 'sine',
        baseHz: 62,
        pitchSpanHz: 42,
        boostPitchHz: 32,
        subRatio: 0.495,
        whineBaseHz: 210,
        whineSpanHz: 120,
        whineGain: 0.015,
        tonalGain: 0.34,
        tonalBoostGain: 0.52,
        filterBaseHz: 290,
        filterBoostHz: 620,
        jetNoiseGain: 1.0,
        jetBoostNoiseGain: 1.48,
        jetCutoffHz: 680,
        jetBoostCutoffHz: 1850,
        rushBaseHz: 660,
        rushBoostHz: 1740,
        rushBaseGain: 0.40,
        rushBoostGain: 0.78,
        propLfoHz: 0,
        propLfoDepth: 0,
        stereoWidth: 0.64,
      };
    default: {
      const isProp = silhouette === 'prop_single' || silhouette === 'prop_twin';
      const isTwin = silhouette === 'prop_twin' || silhouette !== 'supersonic_needle';
      const h = Math.max(0, Math.min(1, (tierIndex - 3) / 7));
      return {
        isProp,
        isTwin,
        oscType: 'sine',
        subType: isProp ? 'triangle' : 'sine',
        baseHz: isProp ? 48 : 66 + h * 14,
        pitchSpanHz: isProp ? 32 : 42,
        boostPitchHz: isProp ? 18 : 30,
        subRatio: 0.5,
        whineBaseHz: isProp ? 250 : 440 + h * 140,
        whineSpanHz: 320,
        whineGain: isProp ? 0.007 : 0.034 + h * 0.014,
        tonalGain: isProp ? 0.26 : 0.23 + h * 0.1,
        tonalBoostGain: isProp ? 0.4 : 0.37 + h * 0.14,
        filterBaseHz: isProp ? 305 : 305 + h * 65,
        filterBoostHz: isProp ? 500 : 560 + h * 170,
        jetNoiseGain: isProp ? 0.16 : 0.64 + h * 0.36,
        jetBoostNoiseGain: isProp ? 0.28 : 1.04 + h * 0.46,
        jetCutoffHz: isProp ? 360 : 800 + h * 240,
        jetBoostCutoffHz: isProp ? 650 : 2450 + h * 1050,
        rushBaseHz: isProp ? 305 : 800 + h * 200,
        rushBoostHz: isProp ? 550 : 2100 + h * 800,
        rushBaseGain: isProp ? 0.17 : 0.28 + h * 0.15,
        rushBoostGain: isProp ? 0.3 : 0.58 + h * 0.28,
        propLfoHz: isProp ? 12.8 : 0,
        propLfoDepth: isProp ? 0.088 : 0,
        stereoWidth: isTwin ? 0.44 : 0.2,
      };
    }
  }
}

/**
 * Generates warm pink-ish stereo noise buffer (1/f spectrum) with independent L/R decorrelation
 * so jet afterburners, gunfire, and stereo fireworks sound enveloping & three-dimensional!
 */
function createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const len = Math.max(128, Math.floor(ctx.sampleRate * seconds));
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.135;
      b6 = white * 0.115926;
    }
  }
  return buf;
}

/**
 * Generates decorrelated stereo deep brown noise buffer for heavy 3D jet thrust rumble.
 */
function createBrownNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const len = Math.max(128, Math.floor(ctx.sampleRate * seconds));
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.028 * white) / 1.028;
      out[i] = last * 2.85;
    }
  }
  return buf;
}

function createWhiteNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const len = Math.max(128, Math.floor(ctx.sampleRate * seconds));
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      out[i] = (Math.random() * 2 - 1) * 0.72;
    }
  }
  return buf;
}

function createStereoPanner(ctx: AudioContext, pan: number): AudioNode {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    return p;
  }
  return ctx.createGain();
}

function makeWarmSaturationCurve(drive = 1.9): Float32Array<ArrayBuffer> {
  const n = 512;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  const norm = Math.tanh(drive);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * drive) / norm;
  }
  return curve;
}

export class AirAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private pinkLoopBuf: AudioBuffer | null = null;
  private brownLoopBuf: AudioBuffer | null = null;
  private whiteLoopBuf: AudioBuffer | null = null;

  private enginePanNode: StereoPannerNode | null = null;
  private jetSidePanNode: StereoPannerNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineWhineOsc: OscillatorNode | null = null;
  private engineWhineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private jetRoarNode: AudioBufferSourceNode | null = null;
  private jetRoarFilter: BiquadFilterNode | null = null;
  private jetRoarGain: GainNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private windNode: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;

  private userMuted = false;
  private musicMuted = false;
  private adMuted = false;
  private platformMuted = false;
  private engineRunning = false;
  private planeId: PlaneId = 'strizh_1';
  private silhouette: PlaneSilhouette = 'prop_single';
  private tierIndex = 1;

  private get muted(): boolean {
    return this.userMuted || this.adMuted || this.platformMuted;
  }

  private get musicEffectivelyMuted(): boolean {
    return this.musicMuted || this.adMuted || this.platformMuted;
  }

  private get allAudioMuted(): boolean {
    return this.adMuted || this.platformMuted || (this.userMuted && this.musicMuted);
  }

  public isEffectivelyMuted(): boolean {
    return this.muted;
  }

  public isMusicMuted(): boolean {
    return this.musicEffectivelyMuted;
  }

  private applyEffectiveMute(): void {
    const sfxOff = this.muted;
    const musicOff = this.musicEffectivelyMuted;
    const allOff = this.allAudioMuted;
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.cancelScheduledValues(now);
        if (sfxOff) {
          this.masterGain.gain.setValueAtTime(0, now);
        } else {
          this.masterGain.gain.setTargetAtTime(0.96, now, 0.03);
        }
      }
      if (this.musicGain) {
        this.musicGain.gain.cancelScheduledValues(now);
        if (musicOff) {
          this.musicGain.gain.setValueAtTime(0, now);
        } else {
          this.musicGain.gain.setTargetAtTime(0.96, now, 0.03);
        }
      }
      if (allOff && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      } else if (!allOff && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
  }

  public setMuted(muted: boolean): void {
    this.userMuted = muted;
    this.applyEffectiveMute();
  }

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    this.applyEffectiveMute();
  }

  public setAdMuted(muted: boolean): void {
    this.adMuted = muted;
    this.applyEffectiveMute();
  }

  public setPlatformMuted(muted: boolean): void {
    this.platformMuted = muted;
    this.applyEffectiveMute();
  }

  public setAircraftProfile(
    planeId: PlaneId,
    silhouette: PlaneSilhouette,
    tierIndex: number
  ): void {
    this.planeId = planeId;
    this.silhouette = silhouette;
    this.tierIndex = Math.max(1, Math.min(10, tierIndex));
    if (!this.ctx || !this.engineRunning) return;

    const spec = getAcousticSpec(this.planeId, this.silhouette, this.tierIndex);
    const now = this.ctx.currentTime;
    if (this.engineOsc) this.engineOsc.type = spec.oscType;
    if (this.engineSubOsc) this.engineSubOsc.type = spec.subType;
    if (this.engineWhineGain) {
      this.engineWhineGain.gain.setTargetAtTime(spec.whineGain, now, 0.06);
    }
    if (this.engineGain) {
      this.engineGain.gain.setTargetAtTime(spec.tonalGain, now, 0.06);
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
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -5.5;
      this.compressor.knee.value = 12;
      this.compressor.ratio.value = 2.2;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.96;
      this.masterGain.connect(this.compressor);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEffectivelyMuted ? 0 : 0.96;
      this.musicGain.connect(this.compressor);

      this.compressor.connect(this.ctx.destination);

      this.pinkLoopBuf = createPinkNoiseBuffer(this.ctx, 2.8);
      this.brownLoopBuf = createBrownNoiseBuffer(this.ctx, 2.8);
      this.whiteLoopBuf = createWhiteNoiseBuffer(this.ctx, 2.8);
    }
    if (this.allAudioMuted) {
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public startEngine(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.engineRunning || !this.pinkLoopBuf || !this.brownLoopBuf) return;
    this.engineRunning = true;

    const spec = getAcousticSpec(this.planeId, this.silhouette, this.tierIndex);

    const engPan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (engPan) {
      engPan.pan.value = 0;
      engPan.connect(this.masterGain);
    }
    const sidePan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (sidePan) {
      sidePan.pan.value = 0;
      sidePan.connect(this.masterGain);
    }
    const mainBus: AudioNode = engPan ?? this.masterGain;
    const altBus: AudioNode = sidePan ?? mainBus;

    // 1. Punchy Warm Crank / Turbine Core (soft tanh warmth on pure sine/sub — bold punch, ZERO harsh buzzing!)
    const engGain = ctx.createGain();
    engGain.gain.value = spec.tonalGain;

    const engWarmShaper = ctx.createWaveShaper();
    engWarmShaper.curve = makeWarmSaturationCurve(spec.isProp ? 2.15 : 1.85);
    engWarmShaper.oversample = '2x';

    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = spec.filterBaseHz;
    engFilter.Q.value = spec.isProp ? 1.1 : 0.82;

    const osc = ctx.createOscillator();
    osc.type = spec.oscType;
    osc.frequency.value = spec.baseHz;
    osc.connect(engWarmShaper);

    const sub = ctx.createOscillator();
    sub.type = spec.subType;
    sub.frequency.value = spec.baseHz * spec.subRatio;
    sub.connect(engWarmShaper);

    engWarmShaper.connect(engFilter);

    const whineGain = ctx.createGain();
    whineGain.gain.value = spec.whineGain;
    const whineOsc = ctx.createOscillator();
    whineOsc.type = 'sine';
    whineOsc.frequency.value = spec.whineBaseHz;
    whineOsc.connect(whineGain);
    whineGain.connect(mainBus);

    engFilter.connect(engGain);
    engGain.connect(mainBus);
    if (spec.isTwin) {
      engGain.connect(altBus);
    }
    osc.start();
    sub.start();
    whineOsc.start();

    // 2. Primary Deep 3D Stereo Exhaust Thrust Roar
    const jetNode = ctx.createBufferSource();
    jetNode.buffer = this.brownLoopBuf;
    jetNode.loop = true;

    const jetFilter = ctx.createBiquadFilter();
    jetFilter.type = 'lowpass';
    jetFilter.frequency.value = spec.jetCutoffHz;
    jetFilter.Q.value = spec.isProp ? 0.95 : 1.05;

    const jetGain = ctx.createGain();
    jetGain.gain.value = spec.jetNoiseGain;

    jetNode.connect(jetFilter);
    jetFilter.connect(jetGain);
    jetGain.connect(mainBus);
    jetGain.connect(altBus);
    jetNode.start();

    // 3. Swept Exhaust Jet-Wash / Rhythmic Propeller Chop Layer
    const wind = ctx.createBufferSource();
    wind.buffer = this.pinkLoopBuf;
    wind.loop = true;

    const wFilter = ctx.createBiquadFilter();
    wFilter.type = 'bandpass';
    wFilter.frequency.value = spec.rushBaseHz;
    wFilter.Q.value = spec.isProp ? 1.45 : 0.72;

    const wGain = ctx.createGain();
    wGain.gain.value = spec.rushBaseGain;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = Math.max(1, spec.propLfoHz);
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = spec.propLfoDepth;
    lfo.connect(lfoGain);
    lfoGain.connect(wGain.gain);
    lfo.start();

    wind.connect(wFilter);
    wFilter.connect(wGain);
    wGain.connect(mainBus);
    wGain.connect(altBus);
    wind.start();

    this.enginePanNode = engPan;
    this.jetSidePanNode = sidePan;
    this.engineOsc = osc;
    this.engineSubOsc = sub;
    this.engineWhineOsc = whineOsc;
    this.engineWhineGain = whineGain;
    this.engineFilter = engFilter;
    this.engineGain = engGain;
    this.jetRoarNode = jetNode;
    this.jetRoarFilter = jetFilter;
    this.jetRoarGain = jetGain;
    this.lfoOsc = lfo;
    this.lfoGain = lfoGain;
    this.windNode = wind;
    this.windFilter = wFilter;
    this.windGain = wGain;
  }

  public updateEngine(
    speedRatio: number,
    boosting: boolean,
    slowMo = false,
    bankPan = 0
  ): void {
    if (!this.ctx || !this.engineRunning || !this.engineOsc || !this.engineSubOsc) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0.2, Math.min(2.2, speedRatio));
    const slowScale = slowMo ? 0.56 : 1.0;
    const spec = getAcousticSpec(this.planeId, this.silhouette, this.tierIndex);

    // 3D stereo image shifts naturally as pilot banks & carves through the canyon/sky
    const panNorm = Math.max(-0.52, Math.min(0.52, bankPan));
    if (this.enginePanNode) {
      this.enginePanNode.pan.setTargetAtTime(panNorm * 0.55, now, 0.08);
    }
    if (this.jetSidePanNode) {
      this.jetSidePanNode.pan.setTargetAtTime(-panNorm * spec.stereoWidth, now, 0.08);
    }

    const baseHz =
      (spec.baseHz + clamped * spec.pitchSpanHz + (boosting ? spec.boostPitchHz : 0)) * slowScale;
    this.engineOsc.frequency.setTargetAtTime(baseHz, now, 0.08);
    this.engineSubOsc.frequency.setTargetAtTime(baseHz * spec.subRatio, now, 0.08);

    if (this.engineWhineOsc && this.engineWhineGain) {
      const whineHz =
        (spec.whineBaseHz + clamped * spec.whineSpanHz + (boosting ? 145 : 0)) * slowScale;
      this.engineWhineOsc.frequency.setTargetAtTime(whineHz, now, 0.09);
      this.engineWhineGain.gain.setTargetAtTime(
        spec.whineGain * (boosting ? 1.55 : 0.72 + clamped * 0.28),
        now,
        0.09
      );
    }
    if (this.engineFilter && this.engineGain) {
      this.engineFilter.frequency.setTargetAtTime(
        (boosting ? spec.filterBoostHz : spec.filterBaseHz + clamped * 58) * slowScale,
        now,
        0.08
      );
      this.engineGain.gain.setTargetAtTime(
        boosting ? spec.tonalBoostGain : spec.tonalGain + clamped * 0.032,
        now,
        0.08
      );
    }
    if (this.jetRoarFilter && this.jetRoarGain) {
      this.jetRoarFilter.frequency.setTargetAtTime(
        (boosting ? spec.jetBoostCutoffHz : spec.jetCutoffHz + clamped * 380) * slowScale,
        now,
        0.08
      );
      this.jetRoarGain.gain.setTargetAtTime(
        boosting ? spec.jetBoostNoiseGain : spec.jetNoiseGain + clamped * 0.12,
        now,
        0.07
      );
    }
    if (this.lfoOsc && spec.propLfoHz > 0) {
      this.lfoOsc.frequency.setTargetAtTime(
        (spec.propLfoHz + clamped * 4.8 + (boosting ? 3.5 : 0)) * slowScale,
        now,
        0.08
      );
    }
    if (this.windFilter && this.windGain) {
      this.windFilter.frequency.setTargetAtTime(
        (boosting ? spec.rushBoostHz : spec.rushBaseHz + clamped * 380) * slowScale,
        now,
        0.08
      );
      this.windGain.gain.setTargetAtTime(
        boosting ? spec.rushBoostGain : spec.rushBaseGain + clamped * 0.06,
        now,
        0.08
      );
    }
  }

  public stopEngine(): void {
    if (!this.engineRunning) return;
    this.engineRunning = false;
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      this.engineWhineOsc?.stop();
      this.jetRoarNode?.stop();
      this.lfoOsc?.stop();
      this.windNode?.stop();
    } catch {
      // ignore
    }
    this.enginePanNode = null;
    this.jetSidePanNode = null;
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineWhineOsc = null;
    this.engineWhineGain = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.jetRoarNode = null;
    this.jetRoarFilter = null;
    this.jetRoarGain = null;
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
    [1320, 1760].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.048;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.06);
    });
  }

  public playMissileLaunch(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.pinkLoopBuf) return;
    const now = ctx.currentTime;
    const dur = 0.72;

    const pop = ctx.createOscillator();
    const pg = ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(195, now);
    pop.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    pg.gain.setValueAtTime(0.32, now);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    pop.connect(pg);
    pg.connect(this.masterGain);
    pop.start(now);
    pop.stop(now + 0.15);

    const noise = ctx.createBufferSource();
    noise.buffer = this.pinkLoopBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, now);
    bp.frequency.exponentialRampToValueAtTime(3200, now + 0.14);
    bp.frequency.exponentialRampToValueAtTime(460, now + dur);
    bp.Q.value = 0.85;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.01, now);
    ng.gain.linearRampToValueAtTime(0.46, now + 0.045);
    ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now, Math.random() * 1.2, dur + 0.05);
  }

  public playExplosion(cinematicSlowMo = false, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.pinkLoopBuf || !this.brownLoopBuf) return;
    const now = ctx.currentTime;
    const dur = cinematicSlowMo ? 1.38 : 0.72;
    const out = createStereoPanner(ctx, pan);
    out.connect(this.masterGain);

    // 1. Crisp high-energy warhead detonation crack (eliminates dull/muffled attack!)
    if (this.whiteLoopBuf) {
      const crack = ctx.createBufferSource();
      crack.buffer = this.whiteLoopBuf;
      const crackHp = ctx.createBiquadFilter();
      crackHp.type = 'highpass';
      crackHp.frequency.setValueAtTime(1450, now);
      const crackGain = ctx.createGain();
      crackGain.gain.setValueAtTime(0.001, now);
      crackGain.gain.linearRampToValueAtTime(cinematicSlowMo ? 0.44 : 0.34, now + 0.0025);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      crack.connect(crackHp);
      crackHp.connect(crackGain);
      crackGain.connect(out);
      crack.start(now, Math.random() * 1.4, 0.16);
    }

    // 2. Tight punchy detonation pressure kick
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(cinematicSlowMo ? 122 : 145, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + dur * 0.58);
    sg.gain.setValueAtTime(0.42, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.62);
    sub.connect(sg);
    sg.connect(out);
    sub.start(now);
    sub.stop(now + dur * 0.65);

    // 3. Mid-low explosion roar
    const rumble = ctx.createBufferSource();
    rumble.buffer = this.brownLoopBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cinematicSlowMo ? 920 : 1280, now);
    lp.frequency.exponentialRampToValueAtTime(135, now + dur);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.46, now);
    rg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    rumble.connect(lp);
    lp.connect(rg);
    rg.connect(out);
    rumble.start(now, Math.random() * 0.8, dur + 0.05);

    // 4. Fiery shrapnel & crisp debris scatter
    const debris = ctx.createBufferSource();
    debris.buffer = this.pinkLoopBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2650, now);
    hp.frequency.exponentialRampToValueAtTime(540, now + dur * 0.68);
    hp.Q.value = 0.75;
    const dg = ctx.createGain();
    dg.gain.setValueAtTime(0.36, now);
    dg.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.65);
    debris.connect(hp);
    hp.connect(dg);
    dg.connect(out);
    debris.start(now, Math.random() * 1.1, dur * 0.7);
  }

  /**
   * Crisp 3D metallic armor-penetration impact (sharp titanium crunch & bright sparks — zero muffled thud!):
   */
  public playArmorHit(armorRemaining: boolean, pan = 0, heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.pinkLoopBuf || !this.brownLoopBuf) return;
    const now = ctx.currentTime;
    const out = createStereoPanner(ctx, pan);
    out.connect(this.masterGain);

    // 1. Crisp kinetic / plasma shield impact crack (no tinny metallic oscillators!)
    if (this.whiteLoopBuf) {
      const snap = ctx.createBufferSource();
      snap.buffer = this.whiteLoopBuf;
      const snapBp = ctx.createBiquadFilter();
      snapBp.type = 'bandpass';
      snapBp.frequency.setValueAtTime(armorRemaining ? 1650 : 1200, now);
      snapBp.frequency.exponentialRampToValueAtTime(340, now + 0.085);
      snapBp.Q.value = 0.85;
      const snapGain = ctx.createGain();
      snapGain.gain.setValueAtTime(0.001, now);
      snapGain.gain.linearRampToValueAtTime(heavy ? 0.36 : 0.25, now + 0.002);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.11 : 0.08));
      snap.connect(snapBp);
      snapBp.connect(snapGain);
      snapGain.connect(out);
      snap.start(now, Math.random() * 1.4, 0.12);
    }

    // 2. Broadband energy/hull blast crunch
    const crunch = ctx.createBufferSource();
    crunch.buffer = this.pinkLoopBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(armorRemaining ? 1850 : 1350, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.17);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.001, now);
    cg.gain.linearRampToValueAtTime(heavy ? 0.42 : 0.30, now + 0.003);
    cg.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.21 : 0.14));
    crunch.connect(lp);
    lp.connect(cg);
    cg.connect(out);
    crunch.start(now, Math.random() * 1.2, 0.23);

    // 3. Hull-conducted kinetic sub-thump
    const punch = ctx.createOscillator();
    const pg = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(heavy ? 128 : 112, now);
    punch.frequency.exponentialRampToValueAtTime(36, now + (heavy ? 0.16 : 0.11));
    pg.gain.setValueAtTime(0.001, now);
    pg.gain.linearRampToValueAtTime(heavy ? 0.42 : 0.28, now + 0.004);
    pg.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.19 : 0.13));
    punch.connect(pg);
    pg.connect(out);
    punch.start(now);
    punch.stop(now + 0.21);
  }

  /**
   * Authentic, visceral, cinematic close-range enemy missile impact on the player's craft
   * (zero tinny metal-plate clanging — pure concussive warhead blast + subtle spatial echo):
   * - Layer 1: Deep hull-conducted sub-bass concussive warhead shockwave (118 Hz -> 28 Hz)
   * - Layer 2: Saturated broadband explosive detonation roar & fiery rupture (warm lowpass sweep)
   * - Layer 3: Brief crisp blast transient crack (non-metallic broadband shockfront)
   * - Layer 4: Subtle filtered multi-tap stereo echo tail simulating cockpit/hull spatial resonance
   */
  public playIncomingMissileImpact(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.pinkLoopBuf || !this.brownLoopBuf) return;
    const now = ctx.currentTime;

    // Master impact bus -> dry stereo panner + subtle warm filtered stereo echo send
    const impactBus = ctx.createGain();
    impactBus.gain.setValueAtTime(1.0, now);

    const dryOut = createStereoPanner(ctx, pan);
    impactBus.connect(dryOut);
    dryOut.connect(this.masterGain);

    // Subtle spatial echo taps (warm low-passed reflections that decay cleanly without metallic ringing)
    const echoTaps: Array<{ delay: number; gain: number; cutoff: number; tapPan: number }> = [
      { delay: 0.135, gain: 0.24, cutoff: 880, tapPan: Math.max(-0.85, Math.min(0.85, -pan * 0.55 - 0.24)) },
      { delay: 0.285, gain: 0.135, cutoff: 600, tapPan: Math.max(-0.85, Math.min(0.85, pan * 0.45 + 0.22)) },
      { delay: 0.455, gain: 0.068, cutoff: 420, tapPan: Math.max(-0.85, Math.min(0.85, -pan * 0.3)) },
    ];
    for (const tap of echoTaps) {
      const del = ctx.createDelay(0.6);
      del.delayTime.setValueAtTime(tap.delay, now);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(tap.cutoff, now);
      lp.Q.value = 0.55;
      const g = ctx.createGain();
      g.gain.setValueAtTime(tap.gain, now);
      const p = createStereoPanner(ctx, tap.tapPan);
      impactBus.connect(del);
      del.connect(lp);
      lp.connect(g);
      g.connect(p);
      p.connect(this.masterGain);
    }

    const shaper = ctx.createWaveShaper();
    shaper.curve = makeWarmSaturationCurve(2.25);
    shaper.oversample = '2x';
    shaper.connect(impactBus);

    // Layer 1: Deep concussive warhead shockwave thump conducted through the craft structure
    const subBoom = ctx.createOscillator();
    const subGain = ctx.createGain();
    subBoom.type = 'sine';
    subBoom.frequency.setValueAtTime(118, now);
    subBoom.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    subBoom.frequency.exponentialRampToValueAtTime(26, now + 0.38);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.68, now + 0.005);
    subGain.gain.exponentialRampToValueAtTime(0.18, now + 0.18);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    subBoom.connect(subGain);
    subGain.connect(shaper);
    subBoom.start(now);
    subBoom.stop(now + 0.46);

    // Layer 2: Heavy brown-noise explosive pressure wave & chest-rattling rumble
    const pressureWave = ctx.createBufferSource();
    pressureWave.buffer = this.brownLoopBuf;
    const pwLp = ctx.createBiquadFilter();
    pwLp.type = 'lowpass';
    pwLp.frequency.setValueAtTime(420, now);
    pwLp.frequency.exponentialRampToValueAtTime(95, now + 0.48);
    pwLp.Q.value = 0.9;
    const pwGain = ctx.createGain();
    pwGain.gain.setValueAtTime(0.001, now);
    pwGain.gain.linearRampToValueAtTime(0.66, now + 0.006);
    pwGain.gain.exponentialRampToValueAtTime(0.16, now + 0.24);
    pwGain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
    pressureWave.connect(pwLp);
    pwLp.connect(pwGain);
    pwGain.connect(shaper);
    pressureWave.start(now, Math.random() * 1.1, 0.56);

    // Layer 3: Broadband warhead blast roar (pink noise sweeping cleanly from explosive crack into warm fire tail)
    const blastRoar = ctx.createBufferSource();
    blastRoar.buffer = this.pinkLoopBuf;
    const roarLp = ctx.createBiquadFilter();
    roarLp.type = 'lowpass';
    roarLp.frequency.setValueAtTime(2850, now);
    roarLp.frequency.exponentialRampToValueAtTime(640, now + 0.14);
    roarLp.frequency.exponentialRampToValueAtTime(210, now + 0.46);
    roarLp.Q.value = 0.7;
    const roarGain = ctx.createGain();
    roarGain.gain.setValueAtTime(0.001, now);
    roarGain.gain.linearRampToValueAtTime(0.54, now + 0.003);
    roarGain.gain.exponentialRampToValueAtTime(0.14, now + 0.17);
    roarGain.gain.exponentialRampToValueAtTime(0.001, now + 0.50);
    blastRoar.connect(roarLp);
    roarLp.connect(roarGain);
    roarGain.connect(shaper);
    blastRoar.start(now, Math.random() * 1.3, 0.52);

    // Layer 4: Tight, non-metallic initial detonation shockfront crack (18ms crisp snap)
    if (this.whiteLoopBuf) {
      const shockCrack = ctx.createBufferSource();
      shockCrack.buffer = this.whiteLoopBuf;
      const crackBp = ctx.createBiquadFilter();
      crackBp.type = 'bandpass';
      crackBp.frequency.setValueAtTime(1450, now);
      crackBp.frequency.exponentialRampToValueAtTime(420, now + 0.065);
      crackBp.Q.value = 0.65;
      const crackGain = ctx.createGain();
      crackGain.gain.setValueAtTime(0.001, now);
      crackGain.gain.linearRampToValueAtTime(0.42, now + 0.0015);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      shockCrack.connect(crackBp);
      crackBp.connect(crackGain);
      crackGain.connect(shaper);
      shockCrack.start(now, Math.random() * 1.4, 0.09);
    }

    // Layer 5: Subtle brief low-end structural shudder (organic composite groan, zero metallic ping)
    const shudder = ctx.createOscillator();
    const shudLp = ctx.createBiquadFilter();
    const shudGain = ctx.createGain();
    shudder.type = 'triangle';
    shudder.frequency.setValueAtTime(176, now);
    shudder.frequency.exponentialRampToValueAtTime(58, now + 0.16);
    shudLp.type = 'lowpass';
    shudLp.frequency.setValueAtTime(320, now);
    shudGain.gain.setValueAtTime(0.001, now);
    shudGain.gain.linearRampToValueAtTime(0.22, now + 0.008);
    shudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    shudder.connect(shudLp);
    shudLp.connect(shudGain);
    shudGain.connect(impactBus);
    shudder.start(now);
    shudder.stop(now + 0.21);
  }

  /**
   * 3D stereo-panned kinetic penetration feedback when the player strikes or destroys a rival aircraft.
   */
  public playRivalHitImpact(pan = 0, distNorm = 0.4, isKill = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.pinkLoopBuf) return;
    const now = ctx.currentTime;
    const atten = Math.max(0.32, Math.min(1.0, 1.0 - distNorm * 0.55));
    const out = createStereoPanner(ctx, pan);
    out.connect(this.masterGain);

    // Metallic armor punch crunch
    const crunch = ctx.createBufferSource();
    crunch.buffer = this.pinkLoopBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isKill ? 2100 : 1800, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    bp.Q.value = 1.4;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.001, now);
    cg.gain.linearRampToValueAtTime(0.34 * atten, now + 0.003);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    crunch.connect(bp);
    bp.connect(cg);
    cg.connect(out);
    crunch.start(now, Math.random() * 1.1, 0.18);

    // Crisp confirmation metallic tick (harmonic metallic transient, clean even in combat!)
    const ring = ctx.createOscillator();
    const rg = ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(isKill ? 1560 : 1180, now);
    ring.frequency.exponentialRampToValueAtTime(isKill ? 880 : 620, now + 0.085);
    rg.gain.setValueAtTime(0.11 * atten, now);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    ring.connect(rg);
    rg.connect(out);
    ring.start(now);
    ring.stop(now + 0.105);
  }

  public playRingPass(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.pinkLoopBuf) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.pinkLoopBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(2100, now + 0.16);
    bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.22, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now, Math.random() * 1.2, 0.26);

    [659.25, 987.77].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playThermalUpdraft(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.pinkLoopBuf) return;
    const now = ctx.currentTime;

    const wind = ctx.createBufferSource();
    wind.buffer = this.pinkLoopBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(260, now);
    bp.frequency.exponentialRampToValueAtTime(1650, now + 0.34);
    bp.Q.value = 1.1;
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.01, now);
    wg.gain.linearRampToValueAtTime(0.32, now + 0.08);
    wg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    wind.connect(bp);
    bp.connect(wg);
    wg.connect(this.masterGain);
    wind.start(now, Math.random() * 1.1, 0.44);

    const liftOsc = ctx.createOscillator();
    const lg = ctx.createGain();
    liftOsc.type = 'triangle';
    liftOsc.frequency.setValueAtTime(220, now);
    liftOsc.frequency.exponentialRampToValueAtTime(523.25, now + 0.28);
    lg.gain.setValueAtTime(0.11, now);
    lg.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    liftOsc.connect(lg);
    lg.connect(this.masterGain);
    liftOsc.start(now);
    liftOsc.stop(now + 0.34);
  }

  public playConvoySkim(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.brownLoopBuf) return;
    const now = ctx.currentTime;

    // Thrilling close-deck Doppler swoosh + bright flys bonus chord
    const swoosh = ctx.createBufferSource();
    swoosh.buffer = this.brownLoopBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(1800, now);
    lp.frequency.exponentialRampToValueAtTime(320, now + 0.24);
    lp.Q.value = 1.2;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.01, now);
    sg.gain.linearRampToValueAtTime(0.38, now + 0.03);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    swoosh.connect(lp);
    lp.connect(sg);
    sg.connect(this.masterGain);
    swoosh.start(now, Math.random() * 0.9, 0.30);

    [783.99, 1046.5, 1318.5].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.095, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playLaserClear(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;

    [880, 1174.66].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.035;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.085, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playAfterburnerIgnite(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.brownLoopBuf || !this.pinkLoopBuf) return;
    const now = ctx.currentTime;

    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(125, now);
    thump.frequency.exponentialRampToValueAtTime(34, now + 0.28);
    tg.gain.setValueAtTime(0.38, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    thump.connect(tg);
    tg.connect(this.masterGain);
    thump.start(now);
    thump.stop(now + 0.34);

    const roar = ctx.createBufferSource();
    roar.buffer = this.brownLoopBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(280, now);
    lp.frequency.exponentialRampToValueAtTime(2400, now + 0.22);
    lp.frequency.exponentialRampToValueAtTime(680, now + 0.62);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.04, now);
    rg.gain.linearRampToValueAtTime(0.55, now + 0.08);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.64);
    roar.connect(lp);
    lp.connect(rg);
    rg.connect(this.masterGain);
    roar.start(now, Math.random() * 0.8, 0.66);

    const air = ctx.createBufferSource();
    air.buffer = this.pinkLoopBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(700, now);
    bp.frequency.exponentialRampToValueAtTime(3400, now + 0.28);
    const ag = ctx.createGain();
    ag.gain.setValueAtTime(0.18, now);
    ag.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    air.connect(bp);
    bp.connect(ag);
    ag.connect(this.masterGain);
    air.start(now, Math.random() * 0.9, 0.45);
  }

  public playCountdownPip(finalGo: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    if (finalGo) {
      this.playAfterburnerIgnite();
    }
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(finalGo ? 880 : 440, now);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (finalGo ? 0.34 : 0.16));
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (finalGo ? 0.35 : 0.18));
  }

  public playPurchaseFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || this.musicEffectivelyMuted) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(g);
      g.connect(this.musicGain!);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public playFinishFanfare(won: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || this.musicEffectivelyMuted) return;
    const now = ctx.currentTime;
    const chord = won ? [523.25, 659.25, 783.99, 1046.5] : [330, 293.66, 220];
    chord.forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g);
      g.connect(this.musicGain!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  /**
   * Crisp sci-fi orbital turret plasma pulse bolt ("тюф-тюф-тюф!") with stereo pan.
   */
  public playTurretPulsePew(panHint?: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const pan = panHint !== undefined ? Math.max(-0.85, Math.min(0.85, panHint)) : 0;
    const panner = createStereoPanner(ctx, pan);
    panner.connect(this.masterGain);

    // Primary descending plasma chirp ("тюф!")
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const startFreq = 920 + Math.random() * 140;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.095);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, now);
    bp.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.19, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(panner);
    osc.start(now);
    osc.stop(now + 0.12);

    // Crisp harmonic snap
    const snap = ctx.createOscillator();
    snap.type = 'sawtooth';
    snap.frequency.setValueAtTime(startFreq * 1.5, now);
    snap.frequency.exponentialRampToValueAtTime(340, now + 0.055);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.06, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    snap.connect(sg);
    sg.connect(panner);
    snap.start(now);
    snap.stop(now + 0.065);
  }

  /**
   * Crisp sci-fi orbital turret twin-laser blaster firing sound (restored classic laser sound across all maps):
   * - Clean high-energy laser bolt sweep + harmonic plasma snap + tight chest punch + subtle 46ms spatial slapback
   */
  public playTurretLaserShot(panHint = 0, distNorm = 0.2): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const atten = Math.max(0.24, Math.min(1.0, 1.0 - distNorm * 0.62));
    const pan = Math.max(-0.88, Math.min(0.88, panHint));
    const panner = createStereoPanner(ctx, pan);
    panner.connect(this.masterGain);

    const jitter = 0.94 + Math.random() * 0.12;

    // 1. Classic crisp sci-fi laser bolt frequency sweep (high-energy plasma discharge)
    const beamOsc = ctx.createOscillator();
    beamOsc.type = 'sawtooth';
    beamOsc.frequency.setValueAtTime(1680 * jitter, now);
    beamOsc.frequency.exponentialRampToValueAtTime(215 * jitter, now + 0.145);

    const beamBp = ctx.createBiquadFilter();
    beamBp.type = 'bandpass';
    beamBp.frequency.setValueAtTime(2150 * jitter, now);
    beamBp.frequency.exponentialRampToValueAtTime(420 * jitter, now + 0.145);
    beamBp.Q.value = 2.2;

    const beamGain = ctx.createGain();
    beamGain.gain.setValueAtTime(0.001, now);
    beamGain.gain.linearRampToValueAtTime(0.24 * atten, now + 0.004);
    beamGain.gain.exponentialRampToValueAtTime(0.001, now + 0.165);

    beamOsc.connect(beamBp);
    beamBp.connect(beamGain);
    beamGain.connect(panner);
    beamOsc.start(now);
    beamOsc.stop(now + 0.175);

    // 2. Crisp crystalline harmonic laser sizzle overtone
    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(3120 * jitter, now);
    overtone.frequency.exponentialRampToValueAtTime(640 * jitter, now + 0.085);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.001, now);
    overtoneGain.gain.linearRampToValueAtTime(0.11 * atten, now + 0.003);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    overtone.connect(overtoneGain);
    overtoneGain.connect(panner);
    overtone.start(now);
    overtone.stop(now + 0.105);

    // 3. Tight laser capacitor discharge punch
    const punch = ctx.createOscillator();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(240 * jitter, now);
    punch.frequency.exponentialRampToValueAtTime(58, now + 0.095);
    const punchGain = ctx.createGain();
    punchGain.gain.setValueAtTime(0.001, now);
    punchGain.gain.linearRampToValueAtTime(0.17 * atten, now + 0.003);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    punch.connect(punchGain);
    punchGain.connect(panner);
    punch.start(now);
    punch.stop(now + 0.12);

    // 4. Subtle spatial slapback tail (+46ms)
    const echoOsc = ctx.createOscillator();
    echoOsc.type = 'sawtooth';
    echoOsc.frequency.setValueAtTime(480 * jitter, now + 0.046);
    echoOsc.frequency.exponentialRampToValueAtTime(115 * jitter, now + 0.175);
    const echoLp = ctx.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.setValueAtTime(980, now + 0.046);
    const echoGain = ctx.createGain();
    echoGain.gain.setValueAtTime(0.001, now + 0.046);
    echoGain.gain.linearRampToValueAtTime(0.055 * atten, now + 0.055);
    echoGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    echoOsc.connect(echoLp);
    echoLp.connect(echoGain);
    echoGain.connect(panner);
    echoOsc.start(now + 0.046);
    echoOsc.stop(now + 0.22);
  }

  /**
   * Urgent alarm sting when a rival intercepts the cargo, or bright lock-on triad when player recaptures it.
   */
  public playCargoInterceptAlert(stolenByRival: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = stolenByRival ? [740, 520, 680, 460] : [587.33, 880, 1174.66];
    notes.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = stolenByRival ? 'sawtooth' : 'triangle';
      const t = now + idx * (stolenByRival ? 0.075 : 0.055);
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(stolenByRival ? 0.14 : 0.16, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  /**
   * Melancholic, atmospheric deep-space minor-key defeat music played when the
   * player misses 1st place at the portal or crashes.
   */
  public playSadDefeatMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || this.musicEffectivelyMuted) return;
    const now = ctx.currentTime;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1250, now);
    lp.frequency.exponentialRampToValueAtTime(480, now + 4.4);
    lp.connect(this.musicGain);

    // Lush slow D-minor-9th space pad swell
    const padFreqs = [146.83, 220.0, 261.63, 329.63]; // D3, A3, C4, E4
    for (const hz of padFreqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(0.065, now + 0.85);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 4.5);
      osc.connect(g);
      g.connect(lp);
      osc.start(now);
      osc.stop(now + 4.6);
    }

    // Gentle wistful descending piano-like sine/triangle notes
    const melody = [
      { hz: 523.25, delay: 0.15, dur: 1.05 }, // C5
      { hz: 440.0, delay: 0.78, dur: 1.15 },  // A4
      { hz: 349.23, delay: 1.48, dur: 1.25 }, // F4
      { hz: 329.63, delay: 2.22, dur: 1.35 }, // E4
      { hz: 293.66, delay: 2.95, dur: 1.65 }, // D4
    ];
    for (const note of melody) {
      const t = now + note.delay;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.hz, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0008, t + note.dur);
      osc.connect(g);
      g.connect(lp);
      osc.start(t);
      osc.stop(t + note.dur + 0.05);
    }
  }

  /**
   * Authentic multi-stage open-sky aerial pyrotechnic shell detonation:
   * 1. Soft rising shell whoosh
   * 2. Crisp pyrotechnic black-powder burst snap + open-sky low chest thump
   * 3. Stereo sky slapback echo
   * 4. Cascading chrysanthemum / willow glitter crackles across L/R field
   */
  public playFireworkBurst(panHint?: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.pinkLoopBuf || !this.brownLoopBuf) return;
    const now = ctx.currentTime;
    const pan = panHint !== undefined ? Math.max(-0.9, Math.min(0.9, panHint)) : (Math.random() - 0.5) * 1.4;
    const panner = createStereoPanner(ctx, pan);
    panner.connect(this.masterGain);

    // 1. Subtle high-altitude shell tear burst ("FSHHH-PAH!")
    const mortarBoom = ctx.createBufferSource();
    mortarBoom.buffer = this.brownLoopBuf;
    const mLp = ctx.createBiquadFilter();
    mLp.type = 'lowpass';
    mLp.frequency.setValueAtTime(260 + Math.random() * 140, now);
    mLp.frequency.exponentialRampToValueAtTime(48, now + 0.34);
    const mGain = ctx.createGain();
    mGain.gain.setValueAtTime(0.001, now);
    mGain.gain.linearRampToValueAtTime(0.36, now + 0.006);
    mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    mortarBoom.connect(mLp);
    mLp.connect(mGain);
    mGain.connect(panner);
    mortarBoom.start(now, Math.random() * 0.7, 0.38);

    // 2. Crisp pyrotechnic flash crack
    const crackSnap = ctx.createBufferSource();
    crackSnap.buffer = this.pinkLoopBuf;
    const crackBp = ctx.createBiquadFilter();
    crackBp.type = 'bandpass';
    crackBp.frequency.setValueAtTime(2400 + Math.random() * 800, now);
    crackBp.frequency.exponentialRampToValueAtTime(750, now + 0.16);
    crackBp.Q.value = 0.7;
    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.001, now);
    crackGain.gain.linearRampToValueAtTime(0.55, now + 0.002);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    crackSnap.connect(crackBp);
    crackBp.connect(crackGain);
    crackGain.connect(panner);
    crackSnap.start(now, Math.random() * 1.1, 0.19);

    // 3. Open-sky valley reverberation slapback
    [0.095, 0.21].forEach((delay, eIdx) => {
      const et = now + delay;
      const echo = ctx.createBufferSource();
      echo.buffer = this.pinkLoopBuf!;
      const echoBp = ctx.createBiquadFilter();
      echoBp.type = 'bandpass';
      echoBp.frequency.value = eIdx === 0 ? 1150 : 780;
      echoBp.Q.value = 0.85;
      const eg = ctx.createGain();
      eg.gain.setValueAtTime(0.001, et);
      eg.gain.linearRampToValueAtTime(eIdx === 0 ? 0.19 : 0.10, et + 0.008);
      eg.gain.exponentialRampToValueAtTime(0.001, et + 0.28);
      const ePan = createStereoPanner(ctx, -pan * 0.6);
      echo.connect(echoBp);
      echoBp.connect(eg);
      eg.connect(ePan);
      ePan.connect(this.masterGain!);
      echo.start(et, Math.random() * 1.3, 0.30);
    });

    // 4. Stereo cascading starlight crackle tail
    const popCount = 24 + Math.floor(Math.random() * 10);
    for (let k = 0; k < popCount; k++) {
      const pt = now + 0.06 + Math.pow(Math.random(), 0.72) * 1.05;
      const popPan = createStereoPanner(ctx, pan * 0.45 + (Math.random() - 0.5) * 1.3);
      popPan.connect(this.masterGain);

      const spark = ctx.createBufferSource();
      spark.buffer = this.pinkLoopBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3200 + Math.random() * 3600;
      const cg = ctx.createGain();
      const peak = 0.09 + Math.random() * 0.14;
      const cdur = 0.012 + Math.random() * 0.025;
      cg.gain.setValueAtTime(0.001, pt);
      cg.gain.linearRampToValueAtTime(peak, pt + 0.0015);
      cg.gain.exponentialRampToValueAtTime(0.001, pt + cdur);
      spark.connect(hp);
      hp.connect(cg);
      cg.connect(popPan);
      spark.start(pt, Math.random() * 1.8, cdur + 0.01);
    }
  }

  /**
   * 3D stereo Doppler jet-squadron airshow flypast.
   */
  public playAirshowFlyby(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.brownLoopBuf || !this.pinkLoopBuf) return;
    const now = ctx.currentTime;
    const dur = 2.15;
    const dir = Math.random() > 0.5 ? 1 : -1;

    const panner =
      typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(-0.92 * dir, now);
      panner.pan.linearRampToValueAtTime(0.92 * dir, now + dur);
      panner.connect(this.masterGain);
    }
    const out: AudioNode = panner ?? this.masterGain;

    const roar = ctx.createBufferSource();
    roar.buffer = this.brownLoopBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.exponentialRampToValueAtTime(3200, now + dur * 0.42);
    lp.frequency.exponentialRampToValueAtTime(280, now + dur);
    lp.Q.value = 1.2;
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.01, now);
    rg.gain.linearRampToValueAtTime(0.56, now + dur * 0.42);
    rg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    roar.connect(lp);
    lp.connect(rg);
    rg.connect(out);
    roar.start(now, Math.random() * 0.5, dur + 0.05);

    const air = ctx.createBufferSource();
    air.buffer = this.pinkLoopBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(1950, now);
    bp.frequency.exponentialRampToValueAtTime(3600, now + dur * 0.36);
    bp.frequency.exponentialRampToValueAtTime(360, now + dur);
    const ag = ctx.createGain();
    ag.gain.setValueAtTime(0.001, now);
    ag.gain.linearRampToValueAtTime(0.32, now + dur * 0.4);
    ag.gain.exponentialRampToValueAtTime(0.001, now + dur);
    air.connect(bp);
    bp.connect(ag);
    ag.connect(out);
    air.start(now, Math.random() * 0.6, dur + 0.05);

    const whine = ctx.createOscillator();
    const wg = ctx.createGain();
    whine.type = 'sine';
    whine.frequency.setValueAtTime(860, now);
    whine.frequency.exponentialRampToValueAtTime(980, now + dur * 0.34);
    whine.frequency.exponentialRampToValueAtTime(240, now + dur);
    wg.gain.setValueAtTime(0.001, now);
    wg.gain.linearRampToValueAtTime(0.032, now + dur * 0.4);
    wg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    whine.connect(wg);
    wg.connect(out);
    whine.start(now);
    whine.stop(now + dur + 0.05);
  }

  /**
   * Bold, cocky jet-racing victory anthem (identical for 1st, 2nd, and 3rd podium places):
   * Tight punchy kick + gate-snare + crash cymbal, saturated power-chord riff stabs,
   * and a swaggering pitch-bending lead solo!
   */
  public playVictoryMelody(_placement: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || this.musicEffectivelyMuted || !this.pinkLoopBuf) return;
    const now = ctx.currentTime + 0.03;

    // Gentle saturation curve for punchy power-chords & lead without harsh digital fizz
    const driveCurve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 255 - 1;
      driveCurve[i] = Math.tanh(x * 2.6);
    }

    const playKick = (t: number, vol = 0.42) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(46, t + 0.11);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(this.musicGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    };

    const playSnare = (t: number, vol = 0.26) => {
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(215, t);
      body.frequency.exponentialRampToValueAtTime(118, t + 0.08);
      bg.gain.setValueAtTime(vol * 0.72, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      body.connect(bg);
      bg.connect(this.musicGain!);
      body.start(t);
      body.stop(t + 0.16);

      const noise = ctx.createBufferSource();
      noise.buffer = this.pinkLoopBuf!;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2100, t);
      bp.Q.value = 0.75;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(vol, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.musicGain!);
      noise.start(t, Math.random() * 0.8, 0.22);
    };

    const playCrash = (t: number, vol = 0.22, dur = 0.95) => {
      const noise = ctx.createBufferSource();
      noise.buffer = this.pinkLoopBuf!;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(3400, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      noise.connect(hp);
      hp.connect(g);
      g.connect(this.musicGain!);
      noise.start(t, Math.random() * 0.9, dur + 0.05);
    };

    const playPowerChord = (rootHz: number, start: number, dur: number, vol = 0.14) => {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2600, start);
      lp.frequency.exponentialRampToValueAtTime(1150, start + dur);
      const shaper = ctx.createWaveShaper();
      shaper.curve = driveCurve;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(vol, start + 0.014);
      g.gain.setValueAtTime(vol * 0.84, start + Math.max(0.03, dur * 0.72));
      g.gain.exponentialRampToValueAtTime(0.001, start + dur + 0.06);

      lp.connect(shaper);
      shaper.connect(g);
      g.connect(this.musicGain!);

      [1, 1.498, 2].forEach((ratio, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(rootHz * ratio, start);
        const og = ctx.createGain();
        og.gain.value = idx === 0 ? 0.62 : 0.45;
        osc.connect(og);
        og.connect(lp);
        osc.start(start);
        osc.stop(start + dur + 0.08);
      });
    };

    const playCockyLead = (
      fromHz: number,
      toHz: number,
      start: number,
      dur: number,
      pan = 0,
      vol = 0.15
    ) => {
      const out = createStereoPanner(ctx, pan);
      out.connect(this.musicGain!);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3400, start);
      lp.frequency.exponentialRampToValueAtTime(1800, start + dur);

      const shaper = ctx.createWaveShaper();
      shaper.curve = driveCurve;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(vol, start + 0.018);
      g.gain.setValueAtTime(vol * 0.86, start + Math.max(0.04, dur * 0.74));
      g.gain.exponentialRampToValueAtTime(0.001, start + dur + 0.07);

      const o1 = ctx.createOscillator();
      o1.type = 'sawtooth';
      o1.frequency.setValueAtTime(fromHz, start);
      if (Math.abs(toHz - fromHz) > 1) {
        o1.frequency.exponentialRampToValueAtTime(toHz, start + Math.min(0.075, dur * 0.4));
      }
      const o2 = ctx.createOscillator();
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(fromHz * 1.003, start);
      if (Math.abs(toHz - fromHz) > 1) {
        o2.frequency.exponentialRampToValueAtTime(toHz * 1.003, start + Math.min(0.075, dur * 0.4));
      }

      o1.connect(lp);
      o2.connect(lp);
      lp.connect(shaper);
      shaper.connect(g);
      g.connect(out);
      o1.start(start);
      o2.start(start);
      o1.stop(start + dur + 0.09);
      o2.stop(start + dur + 0.09);
    };

    // ~138 BPM (16th step ~ 0.108s, 8th = 0.217s, beat = 0.435s)
    const s = 0.108;

    // Driving championship rock beat + crash cymbals
    playCrash(now, 0.24, 1.0);
    [0, 3, 4, 8, 11, 12, 16, 19, 20, 24, 26, 28].forEach((step) => playKick(now + step * s));
    [4, 12, 18, 20, 28, 30].forEach((step) => playSnare(now + step * s));
    playCrash(now + 16 * s, 0.2, 0.8);
    playCrash(now + 28 * s, 0.28, 1.35);

    // Aggressive syncopated power-chord stabs: E2 -> G2 -> A2 -> B2 -> D3 -> E3 SLAM!
    const chords: Array<[number, number, number]> = [
      [82.41, 0 * s, 3.5 * s],   // E2 stab
      [82.41, 4 * s, 3.2 * s],   // E2
      [98.0, 8 * s, 3.4 * s],    // G2
      [110.0, 12 * s, 3.4 * s],  // A2
      [82.41, 16 * s, 3.5 * s],  // E2
      [123.47, 20 * s, 3.2 * s], // B2
      [146.83, 24 * s, 3.2 * s], // D3
      [164.81, 28 * s, 10.5 * s], // E3 CHAMPION SUSTAIN!
    ];
    for (const [hz, tOff, dur] of chords) {
      playPowerChord(hz, now + tOff, dur, 0.145);
    }

    // Swaggering rock/racing lead solo sliding into championship high note
    const solo: Array<[number, number, number, number, number]> = [
      [329.63, 329.63, 0 * s, 2.6 * s, -0.18],   // E4
      [392.0, 440.0, 3 * s, 2.4 * s, 0.15],      // G4 -> A4 bend!
      [493.88, 493.88, 6 * s, 2.4 * s, -0.12],   // B4
      [440.0, 392.0, 9 * s, 2.5 * s, 0.16],      // A4 -> G4
      [329.63, 329.63, 12 * s, 3.4 * s, 0],      // E4 punch
      [493.88, 587.33, 16 * s, 2.8 * s, -0.16],  // B4 -> D5 swagger!
      [659.25, 659.25, 20 * s, 2.8 * s, 0.16],   // E5
      [587.33, 659.25, 24 * s, 2.6 * s, -0.1],   // D5 -> E5
      [783.99, 659.25, 28 * s, 10.2 * s, 0],     // G5 -> E5 CHAMPION SCREAM!
    ];
    for (const [fromHz, toHz, tOff, dur, pan] of solo) {
      playCockyLead(fromHz, toHz, now + tOff, dur, pan, 0.135);
      // Stereo octave power harmony on the final slam
      if (tOff >= 24 * s) {
        playCockyLead(fromHz * 0.5, toHz * 0.5, now + tOff, dur, -0.35, 0.085);
      }
    }
  }

  public playCoinPickup(combo = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const pitchBoost = Math.pow(1.045, Math.min(8, Math.max(0, combo)));
    const freqs = [987.77 * pitchBoost, 1479.98 * pitchBoost, 1975.53 * pitchBoost];
    freqs.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.028;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(idx === 0 ? 0.14 : idx === 1 ? 0.095 : 0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  public playMissilePickup(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.pinkLoopBuf) return;
    const now = ctx.currentTime;

    const clunk = ctx.createBufferSource();
    clunk.buffer = this.pinkLoopBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(680, now);
    bp.Q.value = 3.2;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.24, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    clunk.connect(bp);
    bp.connect(cg);
    cg.connect(this.masterGain);
    clunk.start(now, Math.random() * 1.1, 0.08);

    [440, 659.25, 880].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + 0.045 + idx * 0.048;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playKillConfirm(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const out = createStereoPanner(ctx, pan);
    out.connect(this.masterGain);

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    sg.gain.setValueAtTime(0.26, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    sub.connect(sg);
    sg.connect(out);
    sub.start(now);
    sub.stop(now + 0.28);

    [587.33, 880, 1174.66].forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + 0.045 + idx * 0.042;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public playArmorBreak(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.pinkLoopBuf) return;
    const now = ctx.currentTime;
    const out = createStereoPanner(ctx, pan);
    out.connect(this.masterGain);

    const burst = ctx.createBufferSource();
    burst.buffer = this.pinkLoopBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, now);
    bp.frequency.exponentialRampToValueAtTime(280, now + 0.36);
    bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.42, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
    burst.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    burst.start(now, Math.random() * 0.9, 0.44);

    const drop = ctx.createOscillator();
    const dg = ctx.createGain();
    drop.type = 'triangle';
    drop.frequency.setValueAtTime(260, now);
    drop.frequency.exponentialRampToValueAtTime(48, now + 0.34);
    dg.gain.setValueAtTime(0.28, now);
    dg.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    drop.connect(dg);
    dg.connect(out);
    drop.start(now);
    drop.stop(now + 0.40);
  }

  public playMissionComplete(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    melody.forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.068;
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.46);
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


type InterfaceSoundKind =
  | 'click'
  | 'navigate'
  | 'select'
  | 'selectPlane'
  | 'selectMap'
  | 'confirm';

let interfaceAudioContext: AudioContext | null = null;
let interfaceNoiseBuffer: AudioBuffer | null = null;

function getInterfaceNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (interfaceNoiseBuffer && interfaceNoiseBuffer.sampleRate === ctx.sampleRate) {
    return interfaceNoiseBuffer;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.14));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Soft pink-tinted noise (less harsh hiss, smoother studio air texture)
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.14;
  }
  interfaceNoiseBuffer = buffer;
  return buffer;
}

function playAirSweep(
  ctx: AudioContext,
  start: number,
  startFreq: number,
  endFreq: number,
  gainPeak: number,
  duration: number
): void {
  const src = ctx.createBufferSource();
  src.buffer = getInterfaceNoiseBuffer(ctx);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(startFreq, start);
  hp.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
  hp.Q.setValueAtTime(0.7, start);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(9500, start);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + Math.min(0.012, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  src.connect(hp);
  hp.connect(lp);
  lp.connect(gain);
  gain.connect(ctx.destination);
  src.start(start);
  src.stop(start + duration + 0.01);
}

function playSilkySineVoice(
  ctx: AudioContext,
  start: number,
  freq: number,
  gainPeak: number,
  attack: number,
  release: number,
  dest: AudioNode,
  detuneCents = 0
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, start);
  if (detuneCents !== 0) osc.detune.setValueAtTime(detuneCents, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + release);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(start);
  osc.stop(start + attack + release + 0.015);
}

/** Studio-grade futuristic synthesised UI cues; zero metallic ringing or watery pitch-bends. */
export function playInterfaceSound(kind: InterfaceSoundKind = 'click'): void {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return;
  try {
    interfaceAudioContext ??= new AudioContext();
    const ctx = interfaceAudioContext;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;

    if (kind === 'selectMap') {
      // Sleek futuristic "фусьп" holographic air-swipe: soft rising bandpass noise swoosh + subtle glassy slipstream tone
      const src = ctx.createBufferSource();
      src.buffer = getInterfaceNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.5, now);
      bp.frequency.setValueAtTime(820, now);
      bp.frequency.exponentialRampToValueAtTime(5600, now + 0.055);
      bp.frequency.exponentialRampToValueAtTime(2800, now + 0.125);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(420, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.11, now + 0.018);
      nGain.gain.exponentialRampToValueAtTime(0.028, now + 0.068);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.135);
      src.connect(bp);
      bp.connect(hp);
      hp.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.145);

      // Subtle airy glass tail glint underneath the swoosh (no metallic ring)
      const osc = ctx.createOscillator();
      const oFilter = ctx.createBiquadFilter();
      const oGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.052);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.115);
      oFilter.type = 'lowpass';
      oFilter.frequency.setValueAtTime(2400, now);
      oGain.gain.setValueAtTime(0.0001, now);
      oGain.gain.linearRampToValueAtTime(0.032, now + 0.014);
      oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(oFilter);
      oFilter.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
      return;
    }

    if (kind === 'selectPlane' || kind === 'select') {
      // AAA sci-fi holographic shipbay lock-in: airy energy sweep + warm crystalline pure-sine chord + subtle spatial tail
      playAirSweep(ctx, now, 1800, 6400, 0.036, 0.095);

      const masterFilter = ctx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.Q.setValueAtTime(0.7, now); // flat Butterworth — zero metallic resonance
      masterFilter.frequency.setValueAtTime(2200, now);
      masterFilter.frequency.exponentialRampToValueAtTime(6200, now + 0.065);
      masterFilter.connect(ctx.destination);

      // Gentle warm sub-air floor (no percussive thump)
      playSilkySineVoice(ctx, now, 164.81, 0.024, 0.012, 0.11, masterFilter);

      // Lush futuristic open suspended harmonic chord (E5 + B5 + F#6 + B6 shimmer, slight chorus detune)
      playSilkySineVoice(ctx, now, 659.25, 0.026, 0.007, 0.165, masterFilter, -3);
      playSilkySineVoice(ctx, now, 659.25, 0.022, 0.009, 0.175, masterFilter, 4);
      playSilkySineVoice(ctx, now + 0.012, 987.77, 0.024, 0.008, 0.185, masterFilter, 2);
      playSilkySineVoice(ctx, now + 0.026, 1479.98, 0.016, 0.01, 0.21, masterFilter, -2);
      playSilkySineVoice(ctx, now + 0.038, 1975.53, 0.009, 0.012, 0.22, masterFilter, 3);

      // Soft studio reflection tap for depth
      playSilkySineVoice(ctx, now + 0.055, 987.77, 0.009, 0.01, 0.16, masterFilter, -4);
      playSilkySineVoice(ctx, now + 0.068, 1479.98, 0.007, 0.012, 0.17, masterFilter, 5);
      return;
    }

    if (kind === 'click') {
      // Soft precision matte-glass click
      playAirSweep(ctx, now, 3200, 5600, 0.038, 0.013);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1420, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.013);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.028, now + 0.0018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.026);
      return;
    }

    // navigate & confirm: clean silky sci-fi glass chimes
    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.Q.setValueAtTime(0.7, now);
    masterFilter.frequency.setValueAtTime(4800, now);
    masterFilter.connect(ctx.destination);

    playAirSweep(ctx, now, 2400, 5800, 0.022, 0.06);
    const notes = kind === 'confirm' ? [523.25, 783.99, 1046.5, 1567.98] : [587.33, 880];
    notes.forEach((frequency, index) => {
      const start = now + index * (kind === 'confirm' ? 0.032 : 0.022);
      playSilkySineVoice(
        ctx,
        start,
        frequency,
        kind === 'confirm' ? 0.025 : 0.022,
        0.006,
        kind === 'confirm' ? 0.19 : 0.115,
        masterFilter
      );
    });
  } catch {
    // Audio is optional; a blocked or unavailable context must never break menu input.
  }
}
