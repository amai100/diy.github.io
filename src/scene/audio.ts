/**
 * Tiny procedural room tone. Default is muted; WebAudio only starts after the
 * visitor explicitly turns sound on. No audio files, no autoplay.
 */
export interface RoomAudio {
  setEnabled: (on: boolean) => void;
  click: () => void;
  launch: () => void;
  dispose: () => void;
}

export function createRoomAudio(): RoomAudio {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let ambience: GainNode | null = null;
  let enabled = false;
  let built = false;

  function ensure(): AudioContext | null {
    if (ctx) return ctx;
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    ambience = ctx.createGain();
    ambience.gain.value = 1;
    ambience.connect(master);
    buildAmbience(ctx, ambience);
    built = true;
    return ctx;
  }

  function buildAmbience(c: AudioContext, out: GainNode) {
    // Warm low room tone: filtered brown-ish noise.
    const len = Math.floor(c.sampleRate * 4);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.018 * white) / 1.018;
      data[i] = last * 3.2;
    }
    const noise = c.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 260;
    lp.Q.value = 0.4;
    const ng = c.createGain();
    ng.gain.value = 0.32;
    noise.connect(lp).connect(ng).connect(out);
    noise.start();

    // Distant transformer hum: two quiet detuned sines.
    const humGain = c.createGain();
    humGain.gain.value = 0.035;
    humGain.connect(out);
    for (const [freq, gain] of [
      [55, 0.55],
      [82.5, 0.28],
      [110.4, 0.16],
    ] as const) {
      const osc = c.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const g = c.createGain();
      g.gain.value = gain;
      osc.connect(g).connect(humGain);
      osc.start();
    }

    // Slow, soft flicker in the upper partials
    const padGain = c.createGain();
    padGain.gain.value = 0.018;
    padGain.connect(out);
    for (const freq of [220, 330.6, 441.2]) {
      const osc = c.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const g = c.createGain();
      g.gain.value = 0.3;
      const lfo = c.createOscillator();
      lfo.frequency.value = 0.07 + Math.random() * 0.08;
      const lg = c.createGain();
      lg.gain.value = 0.22;
      lfo.connect(lg).connect(g.gain);
      osc.connect(g).connect(padGain);
      osc.start();
      lfo.start();
    }
  }

  function blip(freq: number, dur: number, vol: number, type: OscillatorType = "sine") {
    const c = ensure();
    if (!c || !master || !enabled) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  return {
    setEnabled(on: boolean) {
      enabled = on;
      // Never create an AudioContext just to mute it — that triggers autoplay
      // warnings on first load. Only build it after an explicit user gesture.
      if (!on) {
        if (!ctx || !master) return;
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
        return;
      }
      const c = ensure();
      if (!c || !master) return;
      void c.resume();
      master.gain.cancelScheduledValues(c.currentTime);
      master.gain.setTargetAtTime(0.55, c.currentTime, 0.18);
    },
    click() {
      blip(660, 0.09, 0.045);
      blip(990, 0.06, 0.02);
    },
    launch() {
      const c = ensure();
      if (!c || !master || !enabled) return;
      const t = c.currentTime;
      // soft pop + airy swish
      const osc = c.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(70, t + 0.16);
      const g = c.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + 0.26);

      const len = Math.floor(c.sampleRate * 0.28);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const k = i / len;
        d[i] = (Math.random() * 2 - 1) * (1 - k) * 0.35;
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(900, t);
      bp.frequency.exponentialRampToValueAtTime(420, t + 0.26);
      bp.Q.value = 1.2;
      const ng = c.createGain();
      ng.gain.value = 0.12;
      src.connect(bp).connect(ng).connect(master);
      src.start(t);

      const tick = c.createOscillator();
      tick.type = "square";
      tick.frequency.value = 1200;
      const tg = c.createGain();
      tg.gain.setValueAtTime(0.02, t + 0.02);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      tick.connect(tg).connect(master);
      tick.start(t + 0.02);
      tick.stop(t + 0.09);
    },
    dispose() {
      if (!ctx) return;
      try {
        void ctx.close();
      } catch {
        /* noop */
      }
      ctx = null;
      master = null;
      ambience = null;
      built = false;
    },
  };
}
