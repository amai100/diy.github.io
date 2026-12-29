/**
 * Portal sound toggle.
 *
 * The public pages share the same generated, sparse music-box ambience as the
 * 3D workshop. Nothing is downloaded: it is synthesised with WebAudio after an
 * explicit user gesture. The preference is shared with the 3D app through
 * localStorage ("workshop_sound": "on" | "off").
 */
(() => {
  "use strict";

  const KEY = "workshop_sound";
  const button = document.querySelector("[data-sound-toggle]");
  if (!button) return;

  const iconNode = button.querySelector("[data-sound-icon]");
  const labelNode = button.querySelector("[data-sound-label]");
  const isEn = document.documentElement.lang === "en";

  const svg = (body) =>
    `<svg class="icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
  const ICON_ON = svg(
    '<path d="M3.5 7.8h2.8L10 4.6v10.8L6.3 12.2H3.5z"/><path d="M12.8 7.2a4 4 0 010 5.6"/><path d="M15 5.1a7.2 7.2 0 010 9.8"/>',
  );
  const ICON_OFF = svg(
    '<path d="M3.5 7.8h2.8L10 4.6v10.8L6.3 12.2H3.5z"/><path d="M13.2 7.6l4 4.8"/><path d="M17.2 7.6l-4 4.8"/>',
  );
  const copy = isEn
    ? {
        on: "Sound: on",
        off: "Sound: off",
        mute: "Mute ambient sound",
        unmute: "Turn ambient sound on",
      }
    : {
        on: "声音：开",
        off: "声音：关",
        mute: "关闭环境声音",
        unmute: "打开环境声音",
      };

  let soundOn = true;
  try {
    soundOn = window.localStorage.getItem(KEY) !== "off";
  } catch {
    /* localStorage may be disabled; sound defaults to on */
  }

  let ctx = null;
  let master = null;
  let audioOn = false;
  let melodyTimer = 0;
  let unlockHandler = null;

  function disarmUnlock() {
    if (!unlockHandler) return;
    window.removeEventListener("pointerdown", unlockHandler, true);
    window.removeEventListener("keydown", unlockHandler, true);
    window.removeEventListener("touchstart", unlockHandler, true);
    unlockHandler = null;
  }

  // Browsers block autoplay. Arm a one-time gesture listener; let the sound
  // button's own click decide what happens instead of starting then muting.
  function armUnlock() {
    if (unlockHandler) return;
    unlockHandler = (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target && target.closest('[data-sound-toggle], [data-action="sound-toggle"]')) return;
      disarmUnlock();
      if (audioOn) startPlayback();
    };
    window.addEventListener("pointerdown", unlockHandler, true);
    window.addEventListener("keydown", unlockHandler, true);
    window.addEventListener("touchstart", unlockHandler, true);
  }

  function ensure() {
    if (ctx) return ctx;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const ambience = ctx.createGain();
    ambience.gain.value = 1;
    ambience.connect(master);
    buildAmbience(ctx, ambience);
    return ctx;
  }

  function startPlayback() {
    const current = ensure();
    if (!current || !master) return;
    void current.resume();
    master.gain.cancelScheduledValues(current.currentTime);
    master.gain.setTargetAtTime(0.48, current.currentTime, 0.2);
  }

  function buildAmbience(c, out) {
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3200;
    lp.Q.value = 0.4;
    lp.connect(out);

    const delay = c.createDelay(1.2);
    delay.delayTime.value = 0.52;
    const feedback = c.createGain();
    feedback.gain.value = 0.28;
    delay.connect(feedback).connect(delay);
    const wet = c.createGain();
    wet.gain.value = 0.34;
    delay.connect(wet).connect(out);

    const scale = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const highLonely = [880.0, 1046.5, 783.99];
    const roots = [110.0, 130.81, 146.83, 164.81, 98.0];
    let lastIdx = 5;
    let nextLowIn = 7 + Math.floor(Math.random() * 5);

    const lowNote = (freq, t) => {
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
      if (Math.random() < 0.34) {
        melodyTimer = window.setTimeout(playNote, 1300 + Math.random() * 3200);
        return;
      }
      let freq;
      let level = 0.052 + Math.random() * 0.022;
      let tail = 1.9 + Math.random() * 1.5;
      const roll = Math.random();
      if (roll < 0.14) {
        freq = highLonely[Math.floor(Math.random() * highLonely.length)];
        level *= 0.72;
        tail += 0.9;
      } else {
        const delta = Math.random() < 0.62 ? (Math.random() < 0.5 ? -1 : 1) : Math.random() < 0.5 ? -2 : 2;
        const jump = Math.random() < 0.12 ? (Math.random() < 0.5 ? -3 : 3) : 0;
        let idx = Math.max(0, Math.min(scale.length - 1, lastIdx + delta + jump));
        if (idx === lastIdx) idx = Math.max(0, Math.min(scale.length - 1, idx + (idx === 0 ? 1 : -1)));
        lastIdx = idx;
        freq = scale[idx];
      }
      const t = c.currentTime + 0.03;
      const osc = c.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const osc2 = c.createOscillator();
      osc2.type = "sine";
      osc2.frequency.value = freq * 2;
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
      const r = Math.random();
      const gap = r < 0.3 ? 620 + Math.random() * 260 : r < 0.62 ? 1250 + Math.random() * 900 : 2300 + Math.random() * 2300;
      melodyTimer = window.setTimeout(playNote, gap);
    };

    melodyTimer = window.setTimeout(playNote, 750);
  }

  function setAudioEnabled(on) {
    audioOn = on;
    // Never build an AudioContext just to mute it: that triggers autoplay
    // warnings on first load. Only create it after an explicit user gesture.
    if (!on) {
      if (!ctx || !master) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      return;
    }
    const activated = navigator.userActivation?.hasBeenActive === true;
    let policyAllowed = false;
    try {
      policyAllowed = typeof navigator.getAutoplayPolicy === "function" && navigator.getAutoplayPolicy("audiocontext") === "allowed";
    } catch {
      policyAllowed = false;
    }
    if (activated || policyAllowed) {
      disarmUnlock();
      startPlayback();
    } else {
      armUnlock();
    }
  }

  function render() {
    button.setAttribute("aria-pressed", String(soundOn));
    button.setAttribute("aria-label", soundOn ? copy.mute : copy.unmute);
    if (iconNode) iconNode.innerHTML = soundOn ? ICON_ON : ICON_OFF;
    if (labelNode) labelNode.textContent = soundOn ? copy.on : copy.off;
    button.classList.toggle("is-off", !soundOn);
  }

  button.addEventListener("click", () => {
    soundOn = !soundOn;
    try {
      window.localStorage.setItem(KEY, soundOn ? "on" : "off");
    } catch {
      /* ignore unavailable storage */
    }
    render();
    setAudioEnabled(soundOn);
  });

  window.addEventListener("pagehide", () => {
    disarmUnlock();
    window.clearTimeout(melodyTimer);
    if (ctx) {
      try {
        void ctx.close();
      } catch {
        /* noop */
      }
      ctx = null;
      master = null;
    }
  });

  // Small read-only hook for automated checks (mirrors the 3D debug hook).
  window.__portalSoundDebug = {
    get preference() {
      return soundOn ? "on" : "off";
    },
    get audioCreated() {
      return Boolean(ctx);
    },
    get audioState() {
      return ctx ? ctx.state : "none";
    },
  };

  render();
  setAudioEnabled(soundOn);
})();
