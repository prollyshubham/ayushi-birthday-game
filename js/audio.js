// Tiny synthesised sound effects (no audio files needed).
const SFX = (() => {
  let ctx = null;
  let on = true;
  try { on = localStorage.getItem('synth.sound') !== 'off'; } catch (e) {}

  function ac() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.15, when = 0, slide = 0) {
    const a = ac(); if (!a || !on) return;
    const t0 = a.currentTime + when;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol = 0.08, hp = 1200) {
    const a = ac(); if (!a || !on) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = a.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(a.destination); src.start();
  }
  return {
    unlock: ac,
    get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem('synth.sound', on ? 'on' : 'off'); } catch (e) {} return on; },
    play(name) {
      switch (name) {
        case 'start': noise(0.35, 0.06, 2500); break;
        case 'ready': tone(880, 0.12, 'triangle', 0.12); tone(1320, 0.16, 'triangle', 0.1, 0.1); break;
        case 'pick': tone(660, 0.08, 'square', 0.06); break;
        case 'paid': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, 'square', 0.06, i * 0.06)); break;
        case 'angry': tone(220, 0.35, 'sawtooth', 0.08, 0, -90); break;
        case 'burn': noise(0.5, 0.1, 400); tone(160, 0.3, 'sawtooth', 0.05); break;
        case 'trash': noise(0.15, 0.08, 800); break;
        case 'wrong': tone(200, 0.12, 'square', 0.07); tone(160, 0.15, 'square', 0.07, 0.1); break;
        case 'arrive': tone(988, 0.08, 'sine', 0.1); tone(1318, 0.1, 'sine', 0.08, 0.08); break;
        case 'refill': tone(400, 0.25, 'sine', 0.07, 0, 300); break;
        case 'wander': tone(330, 0.1, 'triangle', 0.1); tone(392, 0.1, 'triangle', 0.1, 0.1); tone(330, 0.15, 'triangle', 0.1, 0.2); break;
        case 'end': [784, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.1, i * 0.15)); break;
        case 'tap': tone(500, 0.04, 'sine', 0.05); break;
      }
    },
  };
})();
