'use client';
/* Soft ambient sound, made live in the browser with the Web Audio API (no audio files,
   nothing to license):
   - music: slow, warm piano-like chords in A minor with a gentle music-box melody and reverb
   - wind: a faint, breathing hush on the garden wall
   - rain: soft rain in the post office
   To use your own track instead, put it in /public/audio/ and set NEXT_PUBLIC_MUSIC_URL=/audio/your-file.mp3 */

type Place = 'wall' | 'office' | 'window';

const CHORDS = [
  [45, 52, 57, 60, 64], // Am
  [41, 48, 53, 57, 60], // F
  [48, 55, 60, 64, 67], // C
  [43, 50, 55, 59, 62], // G
  [45, 52, 57, 60, 64], // Am
  [40, 47, 52, 55, 59], // Em
  [41, 48, 53, 57, 65], // Fmaj
  [43, 50, 55, 62, 67], // G
];
const MELODY = [69, 72, 74, 76, 79, 81, 84, 76, 72];
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class Ambient {
  ctx: AudioContext | null = null;
  master!: GainNode;
  music!: GainNode;
  wind!: GainNode;
  rain!: GainNode;
  reverb!: ConvolverNode;
  sfx!: GainNode;
  timer: number | null = null;
  step = 0;
  nextTime = 0;
  file: HTMLAudioElement | null = null;
  place: Place = 'wall';
  on = false;

  private noiseBuffer(ctx: AudioContext, seconds = 3) {
    const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  private impulse(ctx: AudioContext, seconds = 4) {
    const len = ctx.sampleRate * seconds;
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    return b;
  }

  private build() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    this.sfx = ctx.createGain();
    this.sfx.gain.value = 0.9;
    this.sfx.connect(ctx.destination);
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.impulse(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    this.reverb.connect(wet).connect(this.master);
    this.music = ctx.createGain();
    this.music.gain.value = 0.9;
    this.music.connect(this.master);
    this.music.connect(this.reverb);

    // Wind: filtered noise that slowly breathes.
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer(ctx, 4);
    windSrc.loop = true;
    const windLp = ctx.createBiquadFilter();
    windLp.type = 'lowpass';
    windLp.frequency.value = 420;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoAmt = ctx.createGain();
    lfoAmt.gain.value = 220;
    lfo.connect(lfoAmt).connect(windLp.frequency);
    this.wind = ctx.createGain();
    this.wind.gain.value = 0;
    windSrc.connect(windLp).connect(this.wind).connect(this.master);
    windSrc.start();
    lfo.start();

    // Rain: brighter, steady hiss with a soft patter.
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.noiseBuffer(ctx, 4);
    rainSrc.loop = true;
    const rainBp = ctx.createBiquadFilter();
    rainBp.type = 'bandpass';
    rainBp.frequency.value = 1400;
    rainBp.Q.value = 0.6;
    const rainHp = ctx.createBiquadFilter();
    rainHp.type = 'highpass';
    rainHp.frequency.value = 500;
    this.rain = ctx.createGain();
    this.rain.gain.value = 0;
    rainSrc.connect(rainBp).connect(rainHp).connect(this.rain).connect(this.master);
    rainSrc.start();
  }

  private tone(midi: number, at: number, dur: number, vol: number, type: OscillatorType, cutoff: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.02);
    g.gain.exponentialRampToValueAtTime(vol * 0.35, at + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    f.connect(g).connect(this.music);
    for (const det of [-4, 4]) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = hz(midi);
      o.detune.value = det;
      o.connect(f);
      o.start(at);
      o.stop(at + dur + 0.1);
    }
  }

  /** Schedules a bar at a time, a little ahead, so timing stays smooth. */
  private schedule = () => {
    const ctx = this.ctx!;
    while (this.nextTime < ctx.currentTime + 1.5) {
      const bar = 6.4;
      const chord = CHORDS[this.step % CHORDS.length];
      // Rolled, piano-like chord
      chord.forEach((n, i) => this.tone(n, this.nextTime + i * 0.12, bar + 1.5, i === 0 ? 0.05 : 0.032, 'triangle', 1100));
      // A few sparse music-box notes
      const notes = 2 + (this.step % 3);
      for (let k = 0; k < notes; k++) {
        if (Math.random() < 0.75) {
          const m = MELODY[Math.floor(Math.random() * MELODY.length)];
          this.tone(m, this.nextTime + 1 + k * (bar / (notes + 1)) + Math.random() * 0.3, 3, 0.022, 'sine', 3000);
        }
      }
      this.nextTime += bar;
      this.step++;
    }
  };

  private applyPlace() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.wind.gain.setTargetAtTime(this.place === 'wall' ? 0.05 : 0, t, 1.2);
    this.rain.gain.setTargetAtTime(this.place === 'window' ? 0.16 : this.place === 'office' ? 0.07 : 0, t, this.place === 'window' ? 0.6 : 1.2);
  }

  /** A candle flaring: a few dry pops and a soft whoosh. */
  crackle() {
    const ctx = this.ctx;
    if (!ctx || !this.on) return;
    const t0 = ctx.currentTime + 0.01;
    const buf = this.noiseBuffer(ctx, 0.6);
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.value = 900;
    lp.Q.value = 0.7;
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0, t0);
    wg.gain.linearRampToValueAtTime(0.12, t0 + 0.05);
    wg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
    whoosh.connect(lp).connect(wg).connect(this.sfx);
    whoosh.start(t0);
    whoosh.stop(t0 + 0.55);
    const pops = 6 + Math.floor(Math.random() * 5);
    for (let i = 0; i < pops; i++) {
      const at = t0 + Math.random() * 0.55;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2500 + Math.random() * 3000;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.18 + Math.random() * 0.2, at + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.02 + Math.random() * 0.03);
      src.connect(hp).connect(g).connect(this.sfx);
      src.start(at, Math.random() * 0.4);
      src.stop(at + 0.06);
    }
  }

  /** A cat being petted: a soft, low, fluttering purr. */
  purr(seconds = 2.4) {
    const ctx = this.ctx;
    if (!ctx || !this.on) return;
    const t0 = ctx.currentTime + 0.02;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx, seconds + 0.5);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 170;
    lp.Q.value = 4;
    const am = ctx.createGain();
    am.gain.value = 0;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 24;
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    const bias = ctx.createConstantSource();
    bias.offset.value = 0.5;
    lfo.connect(depth).connect(am.gain);
    bias.connect(am.gain);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(0.5, t0 + 0.4);
    env.gain.setValueAtTime(0.5, t0 + seconds - 0.6);
    env.gain.linearRampToValueAtTime(0, t0 + seconds);
    src.connect(lp).connect(am).connect(env).connect(this.sfx);
    for (const n of [src, lfo, bias]) {
      n.start(t0);
      n.stop(t0 + seconds + 0.1);
    }
  }

  /** Leaves and petals brushed: a few quick grains of bright, filtered noise. */
  rustle(strength = 0.6) {
    const ctx = this.ctx;
    if (!ctx || !this.on) return;
    const buf = this.noiseBuffer(ctx, 0.5);
    const t0 = ctx.currentTime + 0.01;
    const grains = 5 + Math.round(strength * 5);
    for (let i = 0; i < grains; i++) {
      const at = t0 + Math.random() * 0.28;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2200 + Math.random() * 2600;
      bp.Q.value = 1.2;
      const g = ctx.createGain();
      const peak = (0.05 + Math.random() * 0.07) * strength;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(peak, at + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05 + Math.random() * 0.07);
      src.connect(bp).connect(g).connect(this.sfx);
      src.start(at, Math.random() * 0.3);
      src.stop(at + 0.15);
    }
  }

  /** A firefly flaring up: a tiny glassy shimmer. */
  sparkle() {
    const ctx = this.ctx;
    if (!ctx || !this.on) return;
    const t0 = ctx.currentTime + 0.01;
    const notes = [88, 95, 100].sort(() => Math.random() - 0.5).slice(0, 2);
    notes.forEach((m, i) => {
      const at = t0 + i * 0.07;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.035, at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.9);
      o.connect(g);
      g.connect(this.sfx);
      g.connect(this.reverb);
      o.start(at);
      o.stop(at + 1);
    });
  }

  /** Distant hooves on a wet road for `seconds`, swelling as the carriage passes and fading away. */
  hooves(seconds: number, fromLeft = true) {
    const ctx = this.ctx;
    if (!ctx || !this.on || this.place !== 'window') return;
    const start = ctx.currentTime + 0.05;
    const buf = this.noiseBuffer(ctx, 0.2);
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(fromLeft ? -0.9 : 0.9, start);
    pan.pan.linearRampToValueAtTime(fromLeft ? 0.9 : -0.9, start + seconds);
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.gain.setValueAtTime(0, start);
    bus.gain.linearRampToValueAtTime(0.5, start + seconds * 0.5);
    bus.gain.linearRampToValueAtTime(0, start + seconds);
    bus.connect(pan).connect(this.master);
    bus.connect(this.reverb);
    // a two-beat trot: clip-clop, clip-clop
    const beat = 0.19;
    for (let t = 0; t < seconds; t += beat * 2 + 0.04) {
      for (const [k, f] of [
        [0, 900],
        [beat * 0.55, 700],
      ] as const) {
        const at = start + t + k + Math.random() * 0.015;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = f + Math.random() * 120;
        bp.Q.value = 6;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.9, at + 0.004);
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
        src.connect(bp).connect(g).connect(bus);
        src.start(at);
        src.stop(at + 0.12);
      }
    }
  }

  setPlace(p: Place) {
    this.place = p;
    this.applyPlace();
  }

  async start() {
    if (this.on) return;
    this.on = true;
    if (!this.ctx) {
      this.build();
      const url = process.env.NEXT_PUBLIC_MUSIC_URL;
      if (url) {
        try {
          this.file = new Audio(url);
          this.file.loop = true;
          this.ctx!.createMediaElementSource(this.file).connect(this.music);
        } catch {
          this.file = null;
        }
      }
    }
    const ctx = this.ctx!;
    if (ctx.state === 'suspended') await ctx.resume();
    if (this.file) this.file.play().catch(() => undefined);
    else {
      this.nextTime = ctx.currentTime + 0.2;
      this.schedule();
      this.timer = window.setInterval(this.schedule, 400);
    }
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(0.55, ctx.currentTime, 1.5);
    this.applyPlace();
  }

  stop() {
    if (!this.on || !this.ctx) return;
    this.on = false;
    const ctx = this.ctx;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
    this.file?.pause();
    window.setTimeout(() => {
      if (!this.on) ctx.suspend().catch(() => undefined);
    }, 1500);
  }
}

let instance: Ambient | null = null;
export function ambient() {
  if (!instance) instance = new Ambient();
  return instance;
}

const PREF = 'bc-sound-v1';
export function soundPref(): boolean {
  try {
    return localStorage.getItem(PREF) !== 'off';
  } catch {
    return true;
  }
}
export function setSoundPref(on: boolean) {
  try {
    localStorage.setItem(PREF, on ? 'on' : 'off');
  } catch {}
}
