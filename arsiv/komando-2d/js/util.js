// Küçük yardımcılar: matematik, kayıt, ses
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const Store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem('yekta_' + key);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('yekta_' + key, JSON.stringify(value)); } catch (e) { /* kayıt yoksa sorun değil */ }
  },
};

// Sesler: dosya yok, hepsi WebAudio ile üretiliyor
const SFX = (() => {
  let ac = null, master = null, noiseBuf = null;
  let enabled = Store.get('sound', true);
  let lastShot = 0;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain();
      master.gain.value = 0.32;
      master.connect(ac.destination);
    } catch (e) { ac = null; }
  }

  function tone(freq, dur, type = 'square', vol = 0.25, slideTo = 0, delay = 0) {
    if (!ac || !enabled) return;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol = 0.4, from = 1500, to = 80) {
    if (!ac || !enabled) return;
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ac.currentTime;
    const s = ac.createBufferSource();
    s.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t + dur);
  }

  return {
    init,
    get enabled() { return enabled; },
    set enabled(v) { enabled = v; Store.set('sound', v); },
    shoot(kind) {
      const now = performance.now();
      if (now - lastShot < 50) return;
      lastShot = now;
      if (kind === 'shotgun') { noise(0.18, 0.35, 2500, 200); tone(140, 0.12, 'square', 0.15, 60); }
      else if (kind === 'rocket') { noise(0.35, 0.25, 900, 100); tone(220, 0.3, 'sawtooth', 0.1, 80); }
      else if (kind === 'laser') tone(1400, 0.09, 'sawtooth', 0.12, 500);
      else if (kind === 'smg') tone(520, 0.05, 'square', 0.1, 200);
      else tone(700, 0.07, 'square', 0.14, 220);
    },
    enemyShoot() { tone(300, 0.08, 'triangle', 0.08, 150); },
    hit() { tone(220, 0.05, 'square', 0.08, 120); },
    boom(big) { noise(big ? 0.9 : 0.45, big ? 0.6 : 0.4, big ? 1200 : 1800, 50); tone(big ? 90 : 130, big ? 0.6 : 0.3, 'sine', 0.3, 30); },
    hurt() { tone(180, 0.18, 'sawtooth', 0.2, 70); },
    pickup() { [660, 880, 1320].forEach((f, i) => tone(f, 0.09, 'square', 0.12, 0, i * 0.06)); },
    heal() { [520, 780].forEach((f, i) => tone(f, 0.14, 'sine', 0.2, 0, i * 0.08)); },
    rescue() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, 'triangle', 0.22, 0, i * 0.08)); },
    alarm() { for (let i = 0; i < 3; i++) tone(440, 0.25, 'sawtooth', 0.15, 880, i * 0.32); },
    win() { [523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'square', 0.16, 0, i * 0.13)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'triangle', 0.2, 0, i * 0.2)); },
    click() { tone(900, 0.04, 'square', 0.08); },
  };
})();
