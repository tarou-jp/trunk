// 音。素材のファイルは使わず、すべてその場で合成する。
//   ・外の音：宇宙の低いうなりと、ときどき鳴る遠い鈴
//   ・物の音：錠、ちょうつがい、本、紙、レコード、針
//   ・レコードの曲：四枚それぞれ別の曲を、最初に掛けたときに組み立てる
//     （content.js の audio にファイルが書いてあれば、そちらを同じ針と回転で鳴らす）
// 最初に画面を押すまでは、ブラウザの決まりで音は出せない。仕組みは読み込み中に組み立てておき、押されたらすぐ鳴らす

const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const noises = new WeakMap();

function noiseBuf(ac) {
  if (!noises.has(ac)) {
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noises.set(ac, b);
  }
  return noises.get(ac);
}
function impulse(ac, sec) {
  const n = Math.floor(ac.sampleRate * sec);
  const b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      lp += ((Math.random() * 2 - 1) * (1 - i / n) ** 2.8 - lp) * 0.32;
      d[i] = lp;
    }
  }
  return b;
}
const decay = (p, t, a, d, g) => {
  p.setValueAtTime(0.0001, t);
  p.linearRampToValueAtTime(g, t + a);
  p.exponentialRampToValueAtTime(0.0001, t + a + d);
};
// 鳴りはじめ → 少し落ちて伸びる → 離す
const hold = (p, t, a, len, g, sus = 0.7, rel = 0.1) => {
  p.setValueAtTime(0.0001, t);
  p.linearRampToValueAtTime(g, t + a);
  p.setTargetAtTime(g * sus, t + a, 0.12);
  p.setTargetAtTime(0.0001, t + len, rel / 3);
};

// ───────────────────────── 音の部品

function tone(ac, out, t, { f, f2 = f, type = 'sine', a = 0.004, d = 0.2, g = 0.1, glide = d }) {
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + glide);
  const e = ac.createGain();
  decay(e.gain, t, a, d, g);
  o.connect(e).connect(out);
  o.start(t);
  o.stop(t + a + d + 0.05);
}
function hiss(ac, out, t, { type = 'bandpass', f = 1000, f2 = f, q = 1, a = 0.008, d = 0.2, g = 0.1 }) {
  const s = ac.createBufferSource();
  s.buffer = noiseBuf(ac);
  s.loop = true;
  const fl = ac.createBiquadFilter();
  fl.type = type;
  fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t);
  if (f2 !== f) fl.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  const e = ac.createGain();
  decay(e.gain, t, a, d, g);
  s.connect(fl).connect(e).connect(out);
  s.start(t, Math.random() * 1.5);
  s.stop(t + a + d + 0.05);
}
function bell(ac, out, t, n, g = 0.06, d = 1.6) {
  const f = midi(n);
  tone(ac, out, t, { f, d, g });
  tone(ac, out, t, { f: f * 2.76, d: d * 0.35, g: g * 0.3, a: 0.002 });
  tone(ac, out, t, { f: f * 5.4, d: d * 0.12, g: g * 0.12, a: 0.002 });
}
// 金具のかちり
function latch(ac, out, t, g = 1) {
  hiss(ac, out, t, { f: 2600, q: 3, a: 0.001, d: 0.045, g: 0.3 * g });
  tone(ac, out, t, { f: 240, f2: 110, type: 'triangle', a: 0.001, d: 0.07, g: 0.22 * g });
  tone(ac, out, t + 0.004, { f: 3300, d: 0.03, a: 0.001, g: 0.05 * g });
}
// ちょうつがいのきしみ
function creak(ac, out, t, d, up) {
  const o = ac.createOscillator();
  o.type = 'sawtooth';
  const f0 = up ? 58 : 98;
  const f1 = up ? 108 : 54;
  o.frequency.setValueAtTime(f0, t);
  for (let k = 1; k <= 10; k++) o.frequency.linearRampToValueAtTime(f0 + ((f1 - f0) * k) / 10 + (Math.random() - 0.5) * 16, t + (d * k) / 10);
  const e = ac.createGain();
  e.gain.setValueAtTime(0.0001, t);
  for (let k = 1; k <= 10; k++) e.gain.linearRampToValueAtTime(0.02 + Math.random() * 0.05, t + (d * (k - 0.5)) / 10);
  e.gain.linearRampToValueAtTime(0.0001, t + d);
  for (const [f, q] of [[1050, 9], [2350, 12], [520, 5]]) {
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f;
    bp.Q.value = q;
    o.connect(bp).connect(e);
  }
  e.connect(out);
  o.start(t);
  o.stop(t + d + 0.05);
}

// 効果音。[通り道, 鳴らし方]。通り道 ui = 手元、in = トランクの中（ふたを閉めるとこもる）
export const FX = {
  hover: ['ui', (ac, o, t) => tone(ac, o, t, { f: 1500, f2: 2100, d: 0.05, g: 0.04 })],
  tap: ['ui', (ac, o, t) => {
    tone(ac, o, t, { f: 520, f2: 880, type: 'triangle', d: 0.11, g: 0.07 });
    hiss(ac, o, t, { f: 3200, d: 0.04, g: 0.025 });
  }],
  press: ['in', (ac, o, t) => {   // ばねの入ったボタン：沈んで、戻る
    hiss(ac, o, t, { f: 1700, q: 1.6, a: 0.001, d: 0.022, g: 0.32 });
    tone(ac, o, t, { f: 210, f2: 130, a: 0.001, d: 0.05, g: 0.2 });
    hiss(ac, o, t + 0.13, { f: 2600, q: 1.8, a: 0.001, d: 0.016, g: 0.16 });
  }],
  told: ['in', (ac, o, t) => [76, 81].forEach((n, k) => bell(ac, o, t + k * 0.09, n, 0.06, 0.7))],
  safe: ['in', (ac, o, t) => [69, 73, 76].forEach((n, k) => bell(ac, o, t + k * 0.1, n, 0.07, 1.1))],
  whoosh: ['ui', (ac, o, t) => hiss(ac, o, t, { f: 240, f2: 1700, q: 0.8, a: 0.22, d: 0.4, g: 0.2 })],
  back: ['ui', (ac, o, t) => hiss(ac, o, t, { f: 1700, f2: 220, q: 0.8, a: 0.12, d: 0.5, g: 0.18 })],
  unlatch: ['ui', (ac, o, t) => latch(ac, o, t, 0.8)],
  latch: ['ui', (ac, o, t) => latch(ac, o, t, 1)],
  open: ['ui', (ac, o, t) => {
    creak(ac, o, t + 0.05, 1.9, true);
    hiss(ac, o, t, { type: 'lowpass', f: 380, f2: 90, a: 0.5, d: 1.4, g: 0.12 });
    // 下の階から順に灯りが点く
    [[1.5, 72], [1.95, 76], [2.4, 79]].forEach(([dt, n]) => bell(ac, o, t + dt, n, 0.05, 1.8));
  }],
  close: ['ui', (ac, o, t) => {
    creak(ac, o, t + 0.1, 1.9, false);
    tone(ac, o, t + 2.05, { f: 120, f2: 44, a: 0.002, d: 0.32, g: 0.5 });
    hiss(ac, o, t + 2.05, { type: 'lowpass', f: 500, a: 0.002, d: 0.14, g: 0.3 });
  }],
  wax: ['ui', (ac, o, t) => { hiss(ac, o, t, { f: 3200, f2: 1500, q: 2.2, a: 0.001, d: 0.028, g: 0.34 }); hiss(ac, o, t + 0.022, { f: 2300, f2: 900, q: 1.8, a: 0.001, d: 0.045, g: 0.2 }); }],   // 封蝋が割れる
  paper: ['ui', (ac, o, t) => hiss(ac, o, t, { f: 2000, f2: 3800, q: 1.2, a: 0.02, d: 0.13, g: 0.18 })],
  sticker: ['ui', (ac, o, t) => {
    hiss(ac, o, t, { f: 3500, f2: 1500, q: 2, a: 0.004, d: 0.09, g: 0.16 });
    tone(ac, o, t + 0.05, { f: 700, f2: 1050, d: 0.12, g: 0.07 });
  }],
  work: ['in', (ac, o, t) => [[0, 76], [0.09, 81], [0.18, 85], [0.3, 88]].forEach(([dt, n]) => bell(ac, o, t + dt, n, 0.04, 0.9))],
  film: ['in', (ac, o, t) => {
    tone(ac, o, t, { f: 1300, d: 0.012, a: 0.001, g: 0.08 });
    tone(ac, o, t + 0.02, { f: 170, f2: 90, type: 'triangle', a: 0.001, d: 0.09, g: 0.25 });
    tone(ac, o, t + 0.08, { f: 55, f2: 82, a: 0.25, d: 1.2, g: 0.16 });
    tone(ac, o, t + 0.08, { f: 110, f2: 164, a: 0.3, d: 1.0, g: 0.06 });
    hiss(ac, o, t + 0.05, { f: 900, f2: 2600, q: 1.5, a: 0.3, d: 0.7, g: 0.02 });
  }],
  bookOut: ['in', (ac, o, t) => hiss(ac, o, t, { f: 1900, f2: 650, q: 1.4, a: 0.03, d: 0.24, g: 0.24 })],
  bookOpen: ['in', (ac, o, t) => {
    tone(ac, o, t, { f: 150, f2: 85, type: 'triangle', a: 0.002, d: 0.07, g: 0.12 });
    hiss(ac, o, t, { type: 'highpass', f: 2400, a: 0.004, d: 0.09, g: 0.05 });
  }],
  page: ['in', (ac, o, t) => {
    hiss(ac, o, t, { f: 2600, f2: 5600, q: 1.1, a: 0.03, d: 0.15, g: 0.22 });
    hiss(ac, o, t + 0.16, { f: 4200, q: 2, a: 0.002, d: 0.03, g: 0.14 });
  }],
  bookClose: ['in', (ac, o, t) => {
    tone(ac, o, t, { f: 130, f2: 58, a: 0.002, d: 0.13, g: 0.28 });
    hiss(ac, o, t, { type: 'lowpass', f: 900, a: 0.002, d: 0.06, g: 0.12 });
  }],
  drawerOut: ['in', (ac, o, t) => {
    hiss(ac, o, t, { type: 'lowpass', f: 420, f2: 900, a: 0.05, d: 0.32, g: 0.3 });
    tone(ac, o, t + 0.3, { f: 150, f2: 90, type: 'triangle', a: 0.002, d: 0.07, g: 0.16 });
  }],
  drawerIn: ['in', (ac, o, t) => {
    tone(ac, o, t, { f: 140, f2: 62, a: 0.002, d: 0.12, g: 0.3 });
    hiss(ac, o, t, { type: 'lowpass', f: 700, a: 0.002, d: 0.07, g: 0.2 });
  }],
  // 宇宙服の人：無線ごしの短い声と、段を踏む音
  voice: ['ui', (ac, o, t) => {
    hiss(ac, o, t, { f: 2400, q: 1.5, a: 0.002, d: 0.03, g: 0.05 });
    [[0.04, 330, 410, 0.09], [0.15, 390, 300, 0.12]].forEach(([dt, f, f2, d]) => {
      tone(ac, o, t + dt, { f, f2, type: 'triangle', a: 0.012, d, g: 0.09 });
      tone(ac, o, t + dt, { f: f * 2.02, f2: f2 * 2.02, a: 0.012, d: d * 0.8, g: 0.035 });
    });
    hiss(ac, o, t + 0.3, { f: 2000, q: 1.5, a: 0.002, d: 0.035, g: 0.035 });
  }],
  knock: ['ui', (ac, o, t) => {
    tone(ac, o, t, { f: 210, f2: 120, type: 'triangle', a: 0.001, d: 0.09, g: 0.3 });
    tone(ac, o, t, { f: 640, f2: 420, a: 0.001, d: 0.035, g: 0.1 });
    hiss(ac, o, t, { f: 1500, q: 1.4, a: 0.001, d: 0.025, g: 0.12 });
  }],
  step: ['in', (ac, o, t) => {
    tone(ac, o, t, { f: 190, f2: 120, type: 'triangle', a: 0.002, d: 0.045, g: 0.05 });
    hiss(ac, o, t, { type: 'lowpass', f: 900, a: 0.002, d: 0.04, g: 0.035 });
  }],
  sleeve: ['in', (ac, o, t) => hiss(ac, o, t, { f: 2700, f2: 850, q: 1.6, a: 0.05, d: 0.32, g: 0.22 })],
  place: ['in', (ac, o, t) => {
    tone(ac, o, t, { f: 230, f2: 130, type: 'triangle', a: 0.002, d: 0.06, g: 0.14 });
    hiss(ac, o, t, { f: 3000, q: 2, a: 0.001, d: 0.02, g: 0.05 });
  }],
  arm: ['in', (ac, o, t) => {
    tone(ac, o, t, { f: 2100, d: 0.012, a: 0.001, g: 0.05 });
    tone(ac, o, t + 0.01, { f: 420, f2: 300, type: 'triangle', a: 0.001, d: 0.04, g: 0.08 });
  }],
  needle: ['in', (ac, o, t) => {
    tone(ac, o, t, { f: 95, f2: 48, a: 0.002, d: 0.16, g: 0.32 });
    hiss(ac, o, t, { type: 'highpass', f: 3000, a: 0.001, d: 0.03, g: 0.1 });
    for (let k = 0; k < 6; k++) hiss(ac, o, t + 0.05 + Math.random() * 0.5, { type: 'highpass', f: 4000, a: 0.0005, d: 0.006, g: 0.08 + Math.random() * 0.1 });
  }],
  lift: ['in', (ac, o, t) => {
    hiss(ac, o, t, { type: 'highpass', f: 3500, a: 0.001, d: 0.025, g: 0.1 });
    tone(ac, o, t + 0.01, { f: 300, f2: 200, type: 'triangle', a: 0.001, d: 0.04, g: 0.06 });
  }],
};

// ───────────────────────── 楽器（レコードの曲を組み立てるためのもの）

const band = (ac, dry, wet) => ({
  kick(t, g = 0.85) { tone(ac, dry, t, { f: 150, f2: 42, glide: 0.11, a: 0.002, d: 0.32, g }); },
  snare(t, g = 0.28) {
    hiss(ac, dry, t, { type: 'highpass', f: 1500, a: 0.001, d: 0.17, g });
    tone(ac, dry, t, { f: 205, f2: 150, type: 'triangle', a: 0.001, d: 0.09, g: g * 0.6 });
    hiss(ac, wet, t, { f: 2000, a: 0.001, d: 0.16, g: g * 0.6 });
  },
  rim(t, g = 0.16) {
    tone(ac, dry, t, { f: 880, type: 'triangle', a: 0.001, d: 0.03, g });
    hiss(ac, dry, t, { f: 2600, q: 2, a: 0.001, d: 0.035, g: g * 0.7 });
    hiss(ac, wet, t, { f: 2600, q: 2, a: 0.001, d: 0.05, g: g * 0.5 });
  },
  clap(t, g = 0.2) {
    for (const k of [0, 0.011, 0.024]) hiss(ac, dry, t + k, { f: 1300, q: 1.3, a: 0.001, d: 0.11, g: g * 0.6 });
    hiss(ac, wet, t, { f: 1300, q: 1.3, a: 0.001, d: 0.2, g: g * 0.6 });
  },
  hat(t, g = 0.07, d = 0.04) { hiss(ac, dry, t, { type: 'highpass', f: 7600, a: 0.001, d, g }); },
  bass(t, n, len, g = 0.26) {
    const f = midi(n);
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    const s = ac.createOscillator();
    s.frequency.value = f;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 2;
    lp.frequency.setValueAtTime(750, t);
    lp.frequency.exponentialRampToValueAtTime(190, t + Math.min(len, 0.3));
    const e = ac.createGain();
    hold(e.gain, t, 0.008, len, g, 0.8, 0.08);
    o.connect(lp).connect(e);
    s.connect(e);
    e.connect(dry);
    for (const x of [o, s]) { x.start(t); x.stop(t + len + 0.25); }
  },
  // 電気ピアノのような、丸い鍵盤
  keys(t, n, len, g = 0.08) {
    const f = midi(n);
    const c = ac.createOscillator();
    c.frequency.value = f;
    const m = ac.createOscillator();
    m.frequency.value = f;
    const mi = ac.createGain();
    mi.gain.setValueAtTime(f * 1.5, t);
    mi.gain.exponentialRampToValueAtTime(f * 0.12, t + 0.5);
    m.connect(mi).connect(c.frequency);
    const e = ac.createGain();
    hold(e.gain, t, 0.006, len, g, 0.45, 0.35);
    c.connect(e);
    e.connect(dry);
    e.connect(wet);
    tone(ac, e, t, { f: f * 4, a: 0.001, d: 0.06, g: 0.35 });   // 鍵を叩く芯
    for (const x of [c, m]) { x.start(t); x.stop(t + len + 0.6); }
  },
  pad(t, notes, len, g = 0.03, cut = 900) {
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cut;
    lp.Q.value = 0.7;
    const e = ac.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.linearRampToValueAtTime(g, t + Math.min(0.5, len * 0.4));
    e.gain.setTargetAtTime(0.0001, t + len, 0.25);
    for (const n of notes) for (const det of [-8, 8]) {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = midi(n);
      o.detune.value = det;
      o.connect(lp);
      o.start(t);
      o.stop(t + len + 1.2);
    }
    lp.connect(e);
    e.connect(dry);
    e.connect(wet);
  },
  pluck(t, n, len = 0.2, g = 0.06) {
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = midi(n);
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 3;
    lp.frequency.setValueAtTime(3400, t);
    lp.frequency.exponentialRampToValueAtTime(480, t + 0.16);
    const e = ac.createGain();
    decay(e.gain, t, 0.003, len, g);
    o.connect(lp).connect(e);
    e.connect(dry);
    e.connect(wet);
    o.start(t);
    o.stop(t + len + 0.06);
  },
  bell(t, n, g = 0.05, d = 1.4) { bell(ac, dry, t, n, g, d); bell(ac, wet, t, n, g, d); },
  lead(t, n, len, g = 0.06) {
    const o = ac.createOscillator();
    o.type = 'triangle';
    o.frequency.value = midi(n);
    const v = ac.createOscillator();
    v.frequency.value = 5.4;
    const vg = ac.createGain();
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(9, t + Math.min(len, 0.5));
    v.connect(vg).connect(o.detune);
    const e = ac.createGain();
    hold(e.gain, t, 0.02, len, g, 0.8, 0.2);
    o.connect(e);
    e.connect(dry);
    e.connect(wet);
    for (const x of [o, v]) { x.start(t); x.stop(t + len + 0.5); }
  },
});

// ───────────────────────── 曲。どれも 8 小節をくり返す。cut は盤ごとの音のこもり具合

const TUNES = [
  // 0：ゆるいソウル。電気ピアノと跳ねるベース
  {
    bpm: 92, cut: 7000,
    bar(k, b, at) {
      const [root, ch] = [[38, [53, 57, 60, 64]], [43, [53, 57, 59, 64]], [36, [52, 55, 59, 62]], [45, [55, 61, 65, 69]]][b % 4];
      for (const n of ch) { k.keys(at(0), n, 1.3 * at.beat, 0.07); k.keys(at(2.5), n, 1.1 * at.beat, 0.055); }
      [[0, 0, 0.9], [1.5, 12, 0.4], [2.5, 0, 0.4], [3, 7, 0.45], [3.5, 10, 0.4]].forEach(([p, d, l]) => k.bass(at(p), root + d, l * at.beat));
      k.kick(at(0)); k.kick(at(2.5), 0.7);
      k.snare(at(1)); k.snare(at(3));
      for (let p = 0; p < 4; p += 0.5) k.hat(at(p), p % 1 ? 0.075 : 0.045);
      if (b % 2) k.hat(at(3.5), 0.08, 0.22);
      const tune = [
        [[0.5, 69, 0.5], [1, 72, 0.5], [1.5, 74, 1.6]],
        [[0, 76, 0.8], [1, 74, 0.5], [1.5, 71, 1.6]],
        [[0.5, 67, 0.5], [1, 71, 0.5], [1.5, 74, 0.5], [2, 76, 1.6]],
        [[0, 73, 0.5], [0.5, 76, 0.5], [1, 79, 2.2]],
      ];
      if (b >= 4) tune[b - 4].forEach(([p, n, l]) => k.lead(at(p), n, l * at.beat, 0.055));
    },
  },
  // 1：夜更けの、遅くて重い拍。長い和音と鈴
  {
    bpm: 76, cut: 5600,
    bar(k, b, at) {
      const [root, ch] = [[45, [57, 60, 64, 71]], [45, [57, 60, 64, 67]], [41, [53, 57, 60, 64]], [40, [52, 55, 59, 62]]][b % 4];
      k.pad(at(0), ch, 4 * at.beat, 0.03, 800);
      k.bass(at(0), root, 2.4 * at.beat, 0.3);
      k.bass(at(2.75), root, 1 * at.beat, 0.26);
      k.kick(at(0)); k.kick(at(2.75), 0.75);
      k.snare(at(2), 0.34);
      [0.5, 1, 1.5, 3, 3.5].forEach((p) => k.hat(at(p), 0.04));
      if (b % 2) [3.25, 3.75].forEach((p) => k.hat(at(p), 0.03));
      const tune = [[[0, 76], [1.5, 72]], [[0, 69], [2, 71]], [[0, 72], [1.5, 69]], [[0, 67], [2, 64]]][b % 4];
      tune.forEach(([p, n]) => k.bell(at(p), n + (b >= 4 ? 12 : 0), 0.045, 2));
      if (b >= 4 && b % 2) k.bell(at(3), 79, 0.03, 1.5);
    },
  },
  // 2：明るいシンセ。刻む分散和音と四つ打ち
  {
    bpm: 116, cut: 10000,
    bar(k, b, at) {
      const [root, ch] = [[41, [53, 57, 60]], [43, [55, 59, 62]], [45, [57, 60, 64]], [40, [52, 55, 59]]][b % 4];
      k.pad(at(0), ch.map((n) => n + 12), 4 * at.beat, 0.02, 1500);
      const arp = [ch[0], ch[1], ch[2], ch[0] + 12, ch[2], ch[1], ch[0] + 12, ch[2] + 12];
      for (let s = 0; s < 16; s++) k.pluck(at(s * 0.25), arp[s % 8] + 12, 0.2, s % 4 === 0 ? 0.06 : 0.04);
      for (let p = 0; p < 4; p++) {
        k.kick(at(p), 0.8);
        k.hat(at(p + 0.5), 0.07, 0.09);
        k.bass(at(p), root, 0.4 * at.beat, 0.22);
        k.bass(at(p + 0.5), root + 12, 0.35 * at.beat, 0.16);
      }
      k.clap(at(1)); k.clap(at(3));
      const tune = [
        [[0, 72, 1], [1, 76, 1], [2, 77, 2]],
        [[0, 79, 1.5], [1.5, 77, 0.5], [2, 74, 2]],
        [[0, 76, 1], [1, 72, 1], [2, 69, 2]],
        [[0, 71, 1], [1, 74, 1], [2, 76, 2]],
      ];
      if (b >= 4) tune[b - 4].forEach(([p, n, l]) => k.lead(at(p), n + 12, l * at.beat, 0.04));
    },
  },
  // 3：こもった鍵盤と、もたった拍
  {
    bpm: 80, cut: 3600, swing: 0.13,
    bar(k, b, at) {
      const [root, ch] = [[41, [53, 57, 60, 64]], [40, [52, 55, 59, 62]], [38, [50, 53, 57, 60]], [36, [48, 52, 55, 59]]][b % 4];
      for (const n of ch) { k.keys(at(0), n, 1.8 * at.beat, 0.075); k.keys(at(2.5), n, 1.2 * at.beat, 0.05); }
      k.bass(at(0), root + 12, 1.3 * at.beat, 0.24);
      k.bass(at(2.5), root + 12, 1 * at.beat, 0.2);
      k.kick(at(0)); k.kick(at(1.5), 0.6); k.kick(at(2.5), 0.75);
      k.rim(at(1)); k.rim(at(3));
      for (let p = 0; p < 4; p += 0.5) k.hat(at(p), p % 1 ? 0.05 : 0.03);
      const tune = [
        [[0, 76], [1, 72], [2.5, 69]],
        [[0, 74], [1.5, 71], [3, 67]],
        [[0, 72], [1, 69], [2.5, 65]],
        [[0, 71], [2, 67], [3, 64]],
      ][b % 4];
      tune.forEach(([p, n], i) => { if (b < 4 || i !== 1) k.keys(at(p), n + 12, 1.2 * at.beat, 0.06); });
    },
  },
];

// 8 小節と、その余韻ぶんを組み立てる。はみ出した余韻を頭に重ねて、継ぎ目なくくり返せる一周にする
// 一小節ぶん音を並べるたびに画面へ手を返すので、組み立てのあいだも絵は止まらない
const breathe = () => new Promise((done) => { const c = new MessageChannel(); c.port1.onmessage = () => done(); c.port2.postMessage(0); });
export async function renderTune(i, sampleRate = 44100) {
  const tune = TUNES[i % TUNES.length];
  const beat = 60 / tune.bpm;
  const loop = 32 * beat;
  const n = Math.round(sampleRate * loop);
  const oc = new OfflineAudioContext(2, n + Math.ceil(sampleRate * 2.4), sampleRate);
  const out = oc.createDynamicsCompressor();
  out.threshold.value = -16;
  out.ratio.value = 3;
  out.attack.value = 0.01;
  out.release.value = 0.2;
  const level = oc.createGain();
  level.gain.value = 0.62;
  out.connect(level).connect(oc.destination);
  const dry = oc.createGain();
  dry.connect(out);
  const wet = oc.createGain();
  wet.gain.value = 0.22;
  const rv = oc.createConvolver();
  rv.buffer = impulse(oc, 1.7);
  wet.connect(rv).connect(out);
  const k = band(oc, dry, wet);
  for (let b = 0; b < 8; b++) {
    const at = (p) => (b * 4 + p + (tune.swing && (p * 2) % 2 === 1 ? tune.swing : 0)) * beat + 0.02;
    at.beat = beat;
    tune.bar(k, b, at);
    await breathe();
  }
  return oc.startRendering().then((full) => {
    const buffer = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate });
    for (let c = 0; c < 2; c++) {
      const src = full.getChannelData(c);
      const d = buffer.getChannelData(c);
      d.set(src.subarray(0, n));
      for (let j = n; j < src.length; j++) d[j - n] += src[j];
    }
    return { buffer, from: 0, to: n / sampleRate, cut: tune.cut };
  });
}

// ───────────────────────── 鳴らす側

export function createAudio() {
  let ac = null;
  let master; let ui; let inside; let lid; let verb; let musicBus; let analyser; let fire; let whirr; let chimes;
  let muted = false;
  try { muted = localStorage.getItem('trunk-mute') === '1'; } catch (err) { /* 保存できない環境 */ }
  const scene = { open: 0, room: '' };
  const tunes = new Map();
  let warmed = false;
  const music = { rate: 1, src: null, wow: null, crackle: null, gain: null, lp: null, on: false, token: 0 };
  let nextChime = 0;
  let wave = null;
  let lv = 0;
  let woke = -1e9;   // 最後に許しを求めた時刻

  function init() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.9;
    const limit = ac.createDynamicsCompressor();
    limit.threshold.value = -8;
    limit.ratio.value = 8;
    master.connect(limit).connect(ac.destination);
    verb = ac.createConvolver();
    verb.buffer = impulse(ac, 2.6);
    const vg = ac.createGain();
    vg.gain.value = 0.5;
    verb.connect(vg).connect(master);
    ui = ac.createGain();
    ui.connect(master);
    const uiSend = ac.createGain();
    uiSend.gain.value = 0.25;
    ui.connect(uiSend).connect(verb);
    // トランクの中の音は、ふたを閉めるとこもって小さくなる
    lid = ac.createBiquadFilter();
    lid.type = 'lowpass';
    lid.frequency.value = 420;
    inside = ac.createGain();
    inside.gain.value = 0.5;
    inside.connect(lid).connect(master);
    const inSend = ac.createGain();
    inSend.gain.value = 0.12;
    lid.connect(inSend).connect(verb);

    // 外：低いうなり
    const drone = ac.createGain();
    drone.gain.value = 0.055;
    const dlp = ac.createBiquadFilter();
    dlp.type = 'lowpass';
    dlp.frequency.value = 170;
    for (const [f, type] of [[55, 'sawtooth'], [55.45, 'sawtooth'], [82.5, 'sine'], [110.3, 'sine']]) {
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.connect(dlp);
      o.start();
    }
    const sway = ac.createOscillator();
    sway.frequency.value = 0.07;
    const swayG = ac.createGain();
    swayG.gain.value = 55;
    sway.connect(swayG).connect(dlp.frequency);
    sway.start();
    dlp.connect(drone).connect(master);
    drone.connect(uiSend);
    // 外：推進器の息
    const air = ac.createBufferSource();
    air.buffer = noiseBuf(ac);
    air.loop = true;
    const alp = ac.createBiquadFilter();
    alp.type = 'bandpass';
    alp.frequency.value = 260;
    alp.Q.value = 0.5;
    const ag = ac.createGain();
    ag.gain.value = JET * push;
    jetG = ag.gain;
    air.connect(alp).connect(ag).connect(master);
    // 小さなスピーカーでも聞こえる高さの、噴き出す音。わずかにゆらぐ
    const jet = ac.createBiquadFilter();
    jet.type = 'bandpass';
    jet.frequency.value = 750;
    jet.Q.value = 0.6;
    const jg = ac.createGain();
    jg.gain.value = 0.5;
    const flick = ac.createOscillator();
    flick.frequency.value = 0.31;
    const fg = ac.createGain();
    fg.gain.value = 0.1;
    flick.connect(fg).connect(jg.gain);
    flick.start();
    air.connect(jet).connect(jg).connect(ag);
    air.start();
    chimes = ac.createGain();
    chimes.connect(master);
    const chSend = ac.createGain();
    chSend.gain.value = 0.9;
    chimes.connect(chSend).connect(verb);

    // 中：ストーブのぱちぱち、映写機の回る音
    fire = ac.createGain();
    fire.gain.value = 0;
    fire.connect(inside);
    whirr = ac.createGain();
    whirr.gain.value = 0;
    const ws = ac.createBufferSource();
    ws.buffer = noiseBuf(ac);
    ws.loop = true;
    const wf = ac.createBiquadFilter();
    wf.type = 'bandpass';
    wf.frequency.value = 1100;
    wf.Q.value = 2.5;
    const chop = ac.createGain();
    chop.gain.value = 0.6;
    const cl = ac.createOscillator();
    cl.type = 'square';
    cl.frequency.value = 24;
    const cg = ac.createGain();
    cg.gain.value = 0.4;
    cl.connect(cg).connect(chop.gain);
    cl.start();
    ws.connect(wf).connect(chop).connect(whirr).connect(inside);
    ws.start();

    // レコード
    music.lp = ac.createBiquadFilter();
    music.lp.type = 'lowpass';
    music.lp.frequency.value = 7000;
    music.gain = ac.createGain();
    music.gain.gain.value = 0;
    musicBus = ac.createGain();
    musicBus.gain.value = 0.85;
    music.lp.connect(music.gain).connect(musicBus).connect(inside);
    analyser = ac.createAnalyser();
    analyser.fftSize = 512;
    music.gain.connect(analyser);
    wave = new Uint8Array(analyser.fftSize);
    // 針のぱちぱち
    const cb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const cd = cb.getChannelData(0);
    for (let i = 0; i < cd.length; i++) cd[i] = (Math.random() * 2 - 1) * (Math.random() < 0.0006 ? 0.7 : 0.012);
    music.crackle = ac.createGain();
    music.crackle.gain.value = 0;
    const cs = ac.createBufferSource();
    cs.buffer = cb;
    cs.loop = true;
    const chp = ac.createBiquadFilter();
    chp.type = 'highpass';
    chp.frequency.value = 900;
    cs.connect(chp).connect(music.crackle).connect(musicBus);
    cs.start();

    applyScene(0);
    setInterval(tick, 400);
    ac.addEventListener('statechange', tick);   // 動きだしたら、最初の鈴を待たせない
    const mind = () => { if (document.hidden) ac.suspend(); else ac.resume(); };
    document.addEventListener('visibilitychange', mind);
    if (document.hidden) mind();
  }

  const JET = 0.065;  // 推進器の音の大きさ
  let push = 1;       // 推進器の強さ 0〜1
  let jetG = null;
  let ducked = false;
  function applyScene(tc = 0.25) {
    if (!ac) return;
    const now = ac.currentTime;
    const o = scene.open;
    lid.frequency.setTargetAtTime(420 * (16000 / 420) ** o, now, tc);
    inside.gain.setTargetAtTime(0.45 + 0.55 * o, now, tc);
    fire.gain.setTargetAtTime(o > 0.5 ? 0.5 : 0, now, 0.5);
    whirr.gain.setTargetAtTime(scene.room === 'film' ? 0.05 : 0, now, 0.4);
  }
  // ときどきやること：遠い鈴、薪のはぜる音
  function tick() {
    if (!ac || ac.state !== 'running') return;
    const now = ac.currentTime;
    if (!music.on && now > nextChime) {
      const scale = [57, 60, 62, 64, 67, 69, 72, 74, 76];
      bell(ac, chimes, now + 0.05, scale[(Math.random() * scale.length) | 0] + 12, 0.014 + Math.random() * 0.012, 3);
      if (Math.random() < 0.35) bell(ac, chimes, now + 0.4 + Math.random() * 0.5, scale[(Math.random() * scale.length) | 0], 0.014, 3);
      nextChime = now + 3 + Math.random() * 5;
    }
    if (scene.open > 0.5) {
      const n = (Math.random() * 3) | 0;
      for (let k = 0; k < n; k++) hiss(ac, fire, now + Math.random() * 0.4, { f: 1400 + Math.random() * 2600, q: 2, a: 0.001, d: 0.01 + Math.random() * 0.03, g: 0.03 + Math.random() * 0.06 });
    }
  }

  function load(i, album) {
    if (!tunes.has(i)) {
      // 出力が 96kHz の機械だと組み立てに十秒近くかかるので、曲は 32kHz で作る（レコードの音なので十分）
      const synth = () => renderTune(i, Math.min(ac.sampleRate, 32000));
      const p = album && album.audio
        ? fetch(album.audio).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((buffer) => ({ buffer, from: 0, to: buffer.duration, cut: 9000 })).catch(synth)
        : synth();
      tunes.set(i, p);
      p.catch(() => tunes.delete(i));
    }
    return tunes.get(i);
  }
  function halt(at) {
    const s = music.src;
    if (!s) return;
    music.src = null;
    try { s.stop(at); } catch (err) { /* まだ鳴りはじめていない */ }
    if (music.wow) { try { music.wow.stop(at); } catch (err) { /* 同上 */ } music.wow = null; }
  }

  // ロボットのビート：ゆれた 88 拍の太鼓と低音。少し先の分まで、そのつど並べる（曲は使わず、ここで作る）
  const beat = { on: false, step: 0, next: 0, timer: 0, hits: [], words: [], out: null };
  // ロボットの声：のこぎり波を、母音の響き三つに通す。ことばにはならない、機械の語り
  const VOWEL = { a: [760, 1250, 2500], i: [310, 2150, 2950], u: [340, 950, 2300], e: [500, 1850, 2550], o: [480, 880, 2400] };
  // [どの十六分で, 母音, 音の高さ, 長さ（十六分いくつ分）]。二小節でひと回り
  const FLOW = [[0, 'e', 45, 1.5], [2, 'o', 45, 0.8], [3, 'a', 48, 0.9], [4, 'i', 45, 1.6], [6, 'a', 45, 0.8], [7, 'a', 43, 0.8], [8, 'o', 45, 1.5], [10, 'u', 45, 0.8], [11, 'e', 48, 0.8], [12, 'a', 50, 2.2],
    [17, 'a', 45, 0.8], [18, 'i', 45, 0.8], [19, 'o', 45, 0.8], [20, 'a', 48, 1.6], [22, 'e', 45, 1.4], [24, 'o', 43, 0.8], [25, 'u', 45, 0.8], [26, 'a', 45, 1.6], [28, 'o', 41, 2.6]];
  function syllable(o, t, v, n, d) {
    const f = 440 * 2 ** ((n - 69) / 12);
    const s = ac.createOscillator();
    s.type = 'sawtooth';
    s.frequency.setValueAtTime(f * 1.05, t);
    s.frequency.exponentialRampToValueAtTime(f * 0.95, t + d);
    const e = ac.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.linearRampToValueAtTime(1, t + 0.014);
    e.gain.setValueAtTime(0.85, t + d * 0.65);
    e.gain.linearRampToValueAtTime(0.0001, t + d);
    VOWEL[v].forEach((fq, k) => {
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = fq;
      bp.Q.value = [6, 9, 10][k];
      const g = ac.createGain();
      g.gain.value = [0.6, 0.36, 0.16][k];
      s.connect(bp).connect(g).connect(e);
    });
    e.connect(o);
    hiss(ac, o, t, { f: 3600, q: 1, a: 0.001, d: 0.02, g: 0.07 });   // 子音の代わり
    s.start(t);
    s.stop(t + d + 0.03);
    beat.words.push([t, t + d]);
  }
  const KICK = [1, 0, 0, 0, 0, 0, 0, 0.7, 0, 0, 1, 0, 0, 0, 0, 0];
  const SNARE = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0.25];
  const BASS = [33, 0, 0, 0, 0, 0, 0, 33, 0, 0, 36, 0, 0, 0, 31, 0];
  function beatRun() {
    if (!ac || !beat.on) return;
    const now = ac.currentTime;
    if (beat.next < now - 0.3) beat.next = now + 0.05;   // 裏に回っていたあとは、仕切り直す
    const d16 = 60 / 88 / 4;
    while (beat.next < now + 0.3) {
      const k = beat.step % 16;
      const t = beat.next + (k % 2 ? d16 * 0.24 : 0);
      const o = beat.out;
      if (KICK[k]) { tone(ac, o, t, { f: 125, f2: 42, a: 0.002, d: 0.2, g: 0.75 * KICK[k] }); beat.hits.push([t, KICK[k]]); }
      if (SNARE[k]) {
        hiss(ac, o, t, { f: 1900, q: 0.7, a: 0.001, d: 0.13, g: 0.5 * SNARE[k] });
        tone(ac, o, t, { f: 210, f2: 150, type: 'triangle', a: 0.001, d: 0.09, g: 0.28 * SNARE[k] });
        beat.hits.push([t, 0.75 * SNARE[k]]);
      }
      if (k % 2 === 0) { hiss(ac, o, t, { type: 'highpass', f: 7200, q: 0.7, a: 0.001, d: k === 14 ? 0.12 : 0.03, g: k % 4 ? 0.1 : 0.15 }); beat.hits.push([t, 0.28]); }
      if (BASS[k]) tone(ac, o, t, { f: 440 * 2 ** ((BASS[k] + 12 - 69) / 12), type: 'triangle', a: 0.006, d: 0.3, g: 0.34 });
      if (k === 0 && beat.step % 32 === 0) [57, 60, 64, 67].forEach((n) => tone(ac, o, t, { f: 440 * 2 ** ((n + 12 - 69) / 12), a: 0.01, d: 1.5, g: 0.045 }));
      if (k === 0 && beat.step % 32 === 16) [53, 57, 60, 64].forEach((n) => tone(ac, o, t, { f: 440 * 2 ** ((n + 12 - 69) / 12), a: 0.01, d: 1.5, g: 0.045 }));
      if (beat.step >= 32) for (const [at, v, n, len] of FLOW) if (at === beat.step % 32) syllable(o, t, v, n, len * d16 * 0.9);   // 二小節ビートだけ、そこから語りだす
      beat.step++;
      beat.next += d16;
    }
  }

  return {
    beat: {
      get on() { return beat.on; },
      start() {
        if (!ac || beat.on) return;
        beat.on = true;
        beat.step = 0;
        beat.hits.length = 0;
        beat.words.length = 0;
        beat.next = ac.currentTime + 0.18;
        beat.out = ac.createGain();
        beat.out.gain.value = 0.8;
        beat.out.connect(inside);
        beatRun();
        beat.timer = setInterval(beatRun, 90);
      },
      stop() {
        if (!beat.on) return;
        beat.on = false;
        clearInterval(beat.timer);
        const o = beat.out;
        o.gain.setTargetAtTime(0, ac.currentTime, 0.03);
        setTimeout(() => o.disconnect(), 400);
      },
      // いま何拍目か（十六分を 1 と数える。途中の半端も）
      pos() { return ac ? Math.max(0, beat.step - (beat.next - ac.currentTime) / (60 / 88 / 4)) : 0; },
      // 声が出ているか（0 か 1）。口の動きに使う
      word() {
        const now = ac.currentTime;
        while (beat.words.length && beat.words[0][1] < now - 0.1) beat.words.shift();
        return beat.words.some(([t, e]) => now >= t && now < e - 0.03) ? 1 : 0;
      },
      // いまの大きさ（0〜1）。サングラスの灯りに使う
      level() {
        if (!ac || !beat.on) return 0;
        const now = ac.currentTime;
        while (beat.hits.length > 40) beat.hits.shift();
        let v = 0;
        for (const [t, g] of beat.hits) { const d = now - t; if (d >= 0 && d < 0.6) v = Math.max(v, g * Math.exp(-d * 7)); }
        return v;
      },
    },
    get muted() { return muted; },
    get ready() { return !!ac && ac.state === 'running'; },
    get debug() { return { state: ac && ac.state, time: ac && +ac.currentTime.toFixed(2), src: !!music.src, on: music.on, rate: ac && ac.sampleRate }; },
    // 読み込み中に呼ぶ。組み立てるだけで、許しが出るまでは鳴らない
    prepare() { try { if (!ac) init(); } catch (err) { ac = null; } },
    // 押されるたびに呼ぶ
    unlock() {
      try {
        if (!ac) init();
        if (ac.state !== 'running') { woke = performance.now(); ac.resume(); }
      } catch (err) {
        ac = null;
      }
    },
    setMuted(v) {
      muted = !!v;
      try { localStorage.setItem('trunk-mute', muted ? '1' : '0'); } catch (err) { /* 保存できない環境 */ }
      if (ac) master.gain.setTargetAtTime(muted || ducked ? 0 : 0.9, ac.currentTime, 0.04);
    },
    // 公式の曲や予告編が鳴っているあいだは、こちらの音を引っ込める（混ぜない）
    duck(v) {
      if (v === ducked) return;
      ducked = v;
      if (v) this.beat.stop();   // 本物の曲や予告編が始まったら、ロボットも止める
      if (ac) master.gain.setTargetAtTime(muted || ducked ? 0 : 0.9, ac.currentTime + (v ? 0.12 : 0), 0.12);
    },
    sfx(name, delay = 0) {
      if (!ac || !FX[name]) return;
      const [route, play] = FX[name];
      const go = () => play(ac, route === 'in' ? inside : ui, ac.currentTime + 0.01 + delay);
      if (ac.state === 'running') { go(); return; }
      // いま許しをもらったところなら、動きだすのを待って鳴らす（最初のひと押しの音を落とさない）
      const at = performance.now();
      if (at - woke < 400) ac.resume().then(() => { if (performance.now() - at < 500) go(); }, () => {});
    },
    thrust(v) { push = v; if (jetG) jetG.setTargetAtTime(JET * v, ac.currentTime, 0.08); },
    // open: ふたの開き具合 0〜1、room: いま寄っている物の種類
    scene(open, room) {
      const o = Math.round(open * 20) / 20;
      if (o === scene.open && room === scene.room) return;
      scene.open = o;
      scene.room = room;
      applyScene();
    },
    music: {
      get on() { return music.on; },
      preload(i, album) { if (ac) load(i, album); },
      // 押されるより前に、曲を順に組み立てておく（音源ファイルのある盤は、選ばれるまで読まない）
      warm(list) {
        if (!ac || warmed) return;
        warmed = true;
        (async () => {
          for (let i = 0; i < list.length; i++) {
            if (list[i] && (list[i].audio || list[i].spotify)) continue;
            try { await load(i, list[i]); } catch (err) { /* 作れなければ、選ばれたときにもう一度 */ }
          }
        })();
      },
      // 針が降りた：ぱちっと鳴って、回転が上がりながら曲が始まる
      start(i, album, frac = 0) {
        if (!ac) return;
        const token = ++music.token;
        music.on = true;
        FX.needle[1](ac, inside, ac.currentTime + 0.01);
        music.crackle.gain.setTargetAtTime(0.5, ac.currentTime, 0.1);
        load(i, album).then((tune) => {
          if (token !== music.token || !music.on) return;
          const now = ac.currentTime + 0.02;
          halt(now);
          const s = ac.createBufferSource();
          s.buffer = tune.buffer;
          s.loop = true;
          s.loopStart = tune.from;
          s.loopEnd = tune.to;
          s.playbackRate.setValueAtTime(0.55 * music.rate, now);
          s.playbackRate.linearRampToValueAtTime(music.rate, now + 0.5);
          const wow = ac.createOscillator();
          wow.frequency.value = 0.55;
          const wg = ac.createGain();
          wg.gain.value = 0.0025;
          wow.connect(wg).connect(s.playbackRate);
          wow.start(now);
          music.lp.frequency.setValueAtTime(tune.cut, now);
          music.gain.gain.cancelScheduledValues(now);
          music.gain.gain.setValueAtTime(0.0001, now);
          music.gain.gain.linearRampToValueAtTime(1, now + 0.25);
          s.connect(music.lp);
          s.start(now, tune.from + Math.min(0.98, Math.max(0, frac)) * (tune.to - tune.from));
          music.src = s;
          music.wow = wow;
        }, () => { music.on = false; });
      },
      // 回転数を変える（33 → 45 で、速く高くなる）
      rate(v) {
        music.rate = v;
        if (!ac || !music.src) return;
        const r = music.src.playbackRate;
        r.cancelScheduledValues(ac.currentTime);
        r.setTargetAtTime(v, ac.currentTime, 0.18);
      },
      // 針が上がった：回転が落ちるように音程が下がって止まる
      stop() {
        if (!ac || !music.on) return;
        music.on = false;
        music.token++;
        const now = ac.currentTime;
        FX.lift[1](ac, inside, now + 0.01);
        music.crackle.gain.setTargetAtTime(0, now, 0.05);
        if (music.src) {
          const r = music.src.playbackRate;
          r.cancelScheduledValues(now);
          r.setValueAtTime(music.rate, now);
          r.linearRampToValueAtTime(0.35 * music.rate, now + 0.45);
          music.gain.gain.cancelScheduledValues(now);
          music.gain.gain.setValueAtTime(1, now);
          music.gain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
          halt(now + 0.5);
        }
      },
    },
    // いま鳴っている曲の大きさ（0〜1）。スピーカーや針の動きに使う
    level() {
      if (!ac || !music.on || !music.src) { lv *= 0.9; return lv; }
      analyser.getByteTimeDomainData(wave);
      let sum = 0;
      for (let i = 0; i < wave.length; i++) { const v = (wave[i] - 128) / 128; sum += v * v; }
      const now = Math.min(1, Math.sqrt(sum / wave.length) * 4.5);
      lv += (now - lv) * (now > lv ? 0.6 : 0.12);
      return lv;
    },
  };
}
