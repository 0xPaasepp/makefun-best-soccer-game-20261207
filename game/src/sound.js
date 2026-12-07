// Synthesised sound, no audio files: a kick thump, a referee whistle, a
// crowd cheer and a UI click, all built with the Web Audio API. Nothing here
// runs until the first user gesture, and M mutes everything.

export function createSound() {
  let ctx = null;
  let muted = false;
  let cheerNodes = [];

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }

  function tone(freq, dur, type, gain, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    try {
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g).connect(c.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Audio is decoration; a failure never stops the game.
    }
  }

  function noise(dur, gain, filterFreq) {
    const c = ensure();
    if (!c || muted) return;
    try {
      const t = c.currentTime;
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      filter.Q.value = 0.6;
      const g = c.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter).connect(g).connect(c.destination);
      src.start(t);
    } catch {
      // See above.
    }
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (muted) {
        for (const n of cheerNodes) {
          try { n.stop(); } catch { /* already stopped */ }
        }
        cheerNodes = [];
      }
      return muted;
    },
    click() {
      tone(660, 0.07, 'triangle', 0.12);
    },
    kick(power = 1) {
      tone(150, 0.12, 'sine', 0.35 * power, 55);
      noise(0.08, 0.18 * power, 900);
    },
    bounce() {
      tone(220, 0.05, 'sine', 0.1, 140);
    },
    whistle(blasts = 1) {
      const c = ensure();
      if (!c || muted) return;
      for (let b = 0; b < blasts; b++) {
        const start = b * 0.35;
        setTimeout(() => tone(2350, 0.28, 'square', 0.06), start * 1000);
      }
    },
    cheer() {
      const c = ensure();
      if (!c || muted) return;
      try {
        const t = c.currentTime;
        const len = Math.floor(c.sampleRate * 1.6);
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.min(1, i / (len * 0.15)) * (1 - i / len);
        const src = c.createBufferSource();
        src.buffer = buf;
        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1100;
        filter.Q.value = 0.4;
        const g = c.createGain();
        g.gain.setValueAtTime(0.28, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
        src.connect(filter).connect(g).connect(c.destination);
        src.start(t);
        cheerNodes.push(src);
        src.onended = () => { cheerNodes = cheerNodes.filter((n) => n !== src); };
      } catch {
        // Decoration only.
      }
    },
  };
}
