// Sesler: hepsi WebAudio ile üretiliyor, ses dosyası yok
import { Store } from './util.js';

let ac = null, master = null, noiseBuf = null, ambient = null, droneHum = null;
let enabled = Store.get('sound', true);

function ensure() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return !!ac; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = enabled ? 0.5 : 0;
    master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { ac = null; }
  return !!ac;
}

function noise({ dur, vol, from, to, type = 'lowpass', delay = 0, q = 0.7 }) {
  if (!ac) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(t, Math.random()); s.stop(t + dur + 0.05);
}

function tone({ freq, dur, vol, type = 'sine', to = 0, delay = 0 }) {
  if (!ac) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

export const Sound = {
  unlock() { ensure(); },
  get enabled() { return enabled; },
  set enabled(v) {
    enabled = v; Store.set('sound', v);
    if (master) master.gain.value = v ? 0.5 : 0;
  },
  shot() {
    if (!ensure()) return;
    noise({ dur: 0.12, vol: 1.0, from: 6000, to: 800 });
    noise({ dur: 1.6, vol: 0.55, from: 900, to: 60 });
    tone({ freq: 90, dur: 0.35, vol: 0.7, to: 35 });
    noise({ dur: 2.2, vol: 0.12, from: 500, to: 80, delay: 0.25, type: 'bandpass', q: 0.4 });
  },
  bolt() {
    if (!ensure()) return;
    noise({ dur: 0.05, vol: 0.35, from: 4000, to: 2000, type: 'highpass', delay: 0.25 });
    noise({ dur: 0.06, vol: 0.4, from: 3000, to: 1500, type: 'bandpass', delay: 0.55, q: 3 });
    noise({ dur: 0.05, vol: 0.4, from: 5000, to: 2500, type: 'highpass', delay: 0.85 });
  },
  impact(soft) {
    if (!ensure()) return;
    if (soft) noise({ dur: 0.15, vol: 0.4, from: 900, to: 150 });
    else noise({ dur: 0.1, vol: 0.35, from: 5000, to: 1200, type: 'bandpass', q: 2 });
  },
  hitConfirm(head) {
    if (!ensure()) return;
    tone({ freq: head ? 1400 : 1000, dur: 0.08, vol: 0.18, type: 'square' });
    if (head) tone({ freq: 1900, dur: 0.1, vol: 0.15, type: 'square', delay: 0.07 });
  },
  boom() {
    if (!ensure()) return;
    noise({ dur: 2.5, vol: 0.9, from: 1500, to: 40 });
    tone({ freq: 60, dur: 1.2, vol: 0.8, to: 25 });
  },
  whoosh() {
    if (!ensure()) return;
    noise({ dur: 1.2, vol: 0.25, from: 300, to: 2500, type: 'bandpass', q: 1.5 });
  },
  zoom() { if (ensure()) noise({ dur: 0.08, vol: 0.12, from: 2500, to: 1200, type: 'bandpass', q: 4 }); },
  ding(delay = 0) {
    if (!ensure()) return;
    // çelik plakanın metalik çınlaması (uzaktan gecikmeli gelir)
    [[1180, 0.16, 1.1], [2630, 0.07, 0.8], [3910, 0.04, 0.55], [590, 0.05, 0.6]].forEach(([f, v, d]) => tone({ freq: f, dur: d, vol: v, type: 'sine', delay }));
  },
  radio() {
    if (!ensure()) return;
    // telsiz cızırtısı + bip
    noise({ dur: 0.18, vol: 0.08, from: 2500, to: 1800, type: 'bandpass', q: 1.2 });
    tone({ freq: 1400, dur: 0.06, vol: 0.05, type: 'square', delay: 0.16 });
  },
  click() { if (ensure()) tone({ freq: 1200, dur: 0.03, vol: 0.08, type: 'square' }); },
  breath(inhale) { if (ensure()) noise({ dur: inhale ? 0.6 : 0.9, vol: 0.12, from: inhale ? 600 : 900, to: inhale ? 1200 : 300, type: 'bandpass', q: 0.8 }); },
  alarm() { if (!ensure()) return; for (let i = 0; i < 3; i++) tone({ freq: 700, dur: 0.2, vol: 0.12, type: 'sawtooth', to: 500, delay: i * 0.28 }); },
  success() { if (!ensure()) return; [392, 523, 659, 784].forEach((f, i) => tone({ freq: f, dur: 0.35, vol: 0.12, type: 'triangle', delay: i * 0.12 })); },
  fail() { if (!ensure()) return; [392, 311, 262].forEach((f, i) => tone({ freq: f, dur: 0.45, vol: 0.14, type: 'triangle', delay: i * 0.22 })); },

  startAmbient() {
    if (!ensure() || ambient) return;
    const s = ac.createBufferSource();
    s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    const g = ac.createGain(); g.gain.value = 0.07;
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.12;
    const lg = ac.createGain(); lg.gain.value = 0.04;
    lfo.connect(lg); lg.connect(g.gain);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(); lfo.start();
    ambient = { s, lfo };
  },
  stopAmbient() {
    if (!ambient) return;
    try { ambient.s.stop(); ambient.lfo.stop(); } catch (e) { /* zaten durmuş */ }
    ambient = null;
    this.setDroneHum(0);
  },
  // drone vızıltısı: en yakın drone'a göre ses yüksekliği
  setDroneHum(level) {
    if (!ac) return;
    if (!droneHum && level > 0) {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 180;
      const o2 = ac.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 187;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.5;
      const g = ac.createGain(); g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(master);
      o.start(); o2.start();
      droneHum = { o, o2, g };
    }
    if (droneHum) {
      droneHum.g.gain.setTargetAtTime(Math.min(0.12, level * 0.12), ac.currentTime, 0.2);
      if (level <= 0) {
        const h = droneHum; droneHum = null;
        setTimeout(() => { try { h.o.stop(); h.o2.stop(); } catch (e) { /* */ } }, 600);
      }
    }
  },
};
