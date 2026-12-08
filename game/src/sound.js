// VOLTA STORM — sound: every sound is synthesised in the browser with the
// Web Audio interface. No sound files. One job: whistle, kick, roar.

export function createSound() {
  return {
    ctx: null,
    enabled: true,
    ensure() {
      if (!this.ctx) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          this.ctx = new AC();
        } catch {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur, type, gain, when = 0) {
      const ac = this.ensure();
      if (!ac || !this.enabled) return;
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    noise(dur, gain, filterFreq, when = 0) {
      const ac = this.ensure();
      if (!ac || !this.enabled) return;
      const t0 = ac.currentTime + when;
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const g = ac.createGain();
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter).connect(g).connect(ac.destination);
      src.start(t0);
    },
    /** A short whistle: one blast at kickoff, two at full time. */
    whistle(blasts = 1) {
      for (let i = 0; i < blasts; i++) {
        this.tone(2350, 0.28, 'square', 0.06, i * 0.38);
        this.tone(2350, 0.28, 'sine', 0.05, i * 0.38);
      }
    },
    /** A soft thump on a kick. */
    kick() {
      this.tone(150, 0.09, 'sine', 0.22);
      this.noise(0.06, 0.1, 900);
    },
    /** A rising roar on a goal. */
    roar() {
      this.noise(1.6, 0.28, 700);
      this.noise(1.2, 0.18, 1200, 0.15);
      this.tone(220, 0.9, 'sawtooth', 0.04, 0.1);
    },
    /** A click for menu buttons. */
    click() {
      this.tone(880, 0.05, 'sine', 0.08);
    },
  };
}
