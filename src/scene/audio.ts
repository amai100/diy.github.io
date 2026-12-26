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
  let unlockHandler: ((ev: Event) => void) | null = null;

  function startPlayback(): void {
    const c = ensure();
    if (!c || !master) return;
    void c.resume();
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.setTargetAtTime(0.48, c.currentTime, 0.2);
  }

  function disarmUnlock(): void {
    if (!unlockHandler) return;
    window.removeEventListener("pointerdown", unlockHandler, true);
    window.removeEventListener("keydown", unlockHandler, true);
    window.removeEventListener("touchstart", unlockHandler, true);
    unlockHandler = null;
  }

  // Browsers forbid autoplay: build/resume the AudioContext on the first real
  // gesture instead of at load (that also avoids a console warning).
  function armUnlock(): void {
    if (unlockHandler) return;
    unlockHandler = (ev: Event) => {
      const target = ev.target as Element | null;
      // Let the sound button's own click decide (a first click there mutes).
      if (target && target.closest && target.closest('[data-action="sound-toggle"]')) return;
      disarmUnlock();
      if (enabled) startPlayback();
    };
    window.addEventListener("pointerdown", unlockHandler, true);
    window.addEventListener("keydown", unlockHandler, true);
    window.addEventListener("touchstart", unlockHandler, true);
  }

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
    delay.delayTime.value = 0.52;
    const feedback = c.createGain();
    feedback.gain.value = 0.28;
    delay.connect(feedback).connect(delay);
    const wet = c.createGain();
    wet.gain.value = 0.34;
    delay.connect(wet).connect(out);

    // Improvised, lonely late-night music-box: A-minor pentatonic random walk,
    // long silences, notes that hang (1.8–4.4 s), occasional high lonely note
    // and a soft low root that fades away. Nothing repeats on a fixed cycle.
    const scale = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const highLonely = [880.0, 1046.5, 783.99];
    const roots = [110.0, 130.81, 146.83, 164.81, 98.0];
    let lastIdx = 5;
    let step = 0;
    let nextLowIn = 7 + Math.floor(Math.random() * 5);
    const lowNote = (freq: number, t: number) => {
      const osc = c.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.045, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      osc.connect(g);
      g.connect(lp);
      g.connect(delay);
      osc.start(t);
      osc.stop(t + 2.7);
    };
    const playNote = () => {
      if (!ctx) return;
      step += 1;
      // long, uneven silences — the gaps are part of the loneliness
      if (Math.random() < 0.34) {
        melodyTimer = window.setTimeout(playNote, 1300 + Math.random() * 3200);
        return;
      }
      let f: number;
      let level = 0.052 + Math.random() * 0.022;
      let tail = 1.9 + Math.random() * 1.5;
      const roll = Math.random();
      if (roll < 0.14) {
        // a single high note floating far away
        f = highLonely[Math.floor(Math.random() * highLonely.length)];
        level *= 0.72;
        tail += 0.9;
      } else {
        // gentle random walk: steps of ±1/±2, occasionally a leap
        const delta = Math.random() < 0.62 ? (Math.random() < 0.5 ? -1 : 1) : Math.random() < 0.5 ? -2 : 2;
        const jump = Math.random() < 0.12 ? (Math.random() < 0.5 ? -3 : 3) : 0;
        let idx = Math.max(0, Math.min(scale.length - 1, lastIdx + delta + jump));
        if (idx === lastIdx) idx = Math.max(0, Math.min(scale.length - 1, idx + (idx === 0 ? 1 : -1)));
        lastIdx = idx;
        f = scale[idx];
      }
      const t = c.currentTime + 0.03;
      const osc = c.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f;
      const osc2 = c.createOscillator();
      osc2.type = "sine";
      osc2.frequency.value = f * 2.0;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(level, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + tail);
      const g2 = c.createGain();
      g2.gain.value = 0.14;
      osc.connect(g);
      osc2.connect(g2).connect(g);
      g.connect(lp);
      g.connect(delay);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + tail + 0.1);
      osc2.stop(t + tail + 0.1);
      nextLowIn -= 1;
      if (nextLowIn <= 0) {
        lowNote(roots[Math.floor(Math.random() * roots.length)], t);
        nextLowIn = 7 + Math.floor(Math.random() * 6);
      }
      // rhythm: short clusters, then long hangs and breaths
      const r = Math.random();
      const gap = r < 0.3 ? 620 + Math.random() * 260 : r < 0.62 ? 1250 + Math.random() * 900 : 2300 + Math.random() * 2300;
      melodyTimer = window.setTimeout(playNote, gap);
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
      const activated = (navigator as unknown as { userActivation?: { hasBeenActive?: boolean } }).userActivation?.hasBeenActive === true;
      let policyAllowed = false;
      try {
        const navPolicy = navigator as unknown as { getAutoplayPolicy?: (type: string) => string };
        policyAllowed = typeof navPolicy.getAutoplayPolicy === "function" && navPolicy.getAutoplayPolicy("audiocontext") === "allowed";
      } catch {
        policyAllowed = false;
      }
      if (activated || policyAllowed) {
        disarmUnlock();
        startPlayback();
      } else {
        armUnlock();
      }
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
      disarmUnlock();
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
