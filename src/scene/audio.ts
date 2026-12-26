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
  let melodyTimer = 0;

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
    // Sparse, gentle music-box / electric-piano melody over near-silence.
    // No drones, no low hum, no noise bed — those read as "嗯嗯嗯" hum rather
    // than music. Synthesised live, no audio files.
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3200;
    lp.Q.value = 0.4;
    lp.connect(out);

    // gentle echo tail
    const delay = c.createDelay(1.2);
    delay.delayTime.value = 0.36;
    const feedback = c.createGain();
    feedback.gain.value = 0.22;
    delay.connect(feedback).connect(delay);
    const wet = c.createGain();
    wet.gain.value = 0.28;
    delay.connect(wet).connect(out);

    // C-major music-box motif (Hz), with the occasional rest at phrase ends.
    const motif = [523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0, 493.88, 523.25, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25, 392.0];
    let noteIdx = 0;
    const playNote = () => {
      if (!ctx) return;
      const f = motif[noteIdx % motif.length];
      noteIdx += 1;
      const t = c.currentTime + 0.03;
      const osc = c.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f;
      const osc2 = c.createOscillator();
      osc2.type = "sine";
      osc2.frequency.value = f * 2.0;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.065, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      const g2 = c.createGain();
      g2.gain.value = 0.14;
      osc.connect(g);
      osc2.connect(g2).connect(g);
      g.connect(lp);
      g.connect(delay);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + 1.8);
      osc2.stop(t + 1.8);
      // ~0.62s between notes, a longer breath every phrase of 8
      melodyTimer = window.setTimeout(playNote, (noteIdx % 8 === 0 ? 1250 : 620));
    };

    melodyTimer = window.setTimeout(playNote, 750);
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
      master.gain.setTargetAtTime(0.48, c.currentTime, 0.18);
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
      window.clearTimeout(melodyTimer);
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
