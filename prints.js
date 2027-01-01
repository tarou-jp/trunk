// 刷りものの絵柄。映画のポスター、本の表紙、レコードの表紙に使う、このサイトのために描いた絵。
// 本物のポスターや表紙は使わない（権利があるので）。content.js の art に名前を書いて選ぶ。

import * as THREE from 'three';
import { mulberry } from './kit.js';

const shade = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
const mix = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
const disc = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); };
const fall = (g, w, h, a, b) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, a); k.addColorStop(1, b); g.fillStyle = k; g.fillRect(0, 0, w, h); };
const stars = (g, w, h, seed, n, col = '#f4ead2') => { const r = mulberry(seed); for (let i = 0; i < n; i++) { g.globalAlpha = 0.25 + r() * 0.6; disc(g, r() * w, r() * h, w * (0.002 + r() * 0.004), col); } g.globalAlpha = 1; };

const ART = {
  // 砂の丘と、ひとりの影
  dunes(g, w, h, c) {
    fall(g, w, h, mix(c[1], '#fff2d8', 0.35), c[1]);
    disc(g, w * 0.68, h * 0.3, w * 0.13, '#fff4dc');
    [[0.56, 0.05, 1.1, 0.4], [0.68, 0.06, 0.8, 2.1], [0.82, 0.05, 1.3, 4.0]].forEach(([y, a, f, p], k) => {
      g.fillStyle = mix(c[1], c[0], 0.38 + k * 0.3);
      g.beginPath(); g.moveTo(0, h);
      for (let i = 0; i <= 40; i++) g.lineTo((w * i) / 40, h * (y + a * Math.sin((i / 40) * 6.28 * f + p)));
      g.lineTo(w, h); g.fill();
    });
    const x = w * 0.3;
    const y = h * 0.69;
    const s = h * 0.075;
    g.fillStyle = 'rgba(30,12,6,0.35)';
    g.beginPath(); g.moveTo(x - s * 0.1, y + s * 0.5); g.lineTo(x + s * 0.2, y + s * 0.5); g.lineTo(x - s * 2.3, y + s * 1.25); g.lineTo(x - s * 2.6, y + s * 1.15); g.fill();
    g.fillStyle = '#fff4dc';
    g.beginPath(); g.roundRect(x - s * 0.24, y - s * 0.32, s * 0.48, s * 0.55, s * 0.12); g.fill();
    g.fillRect(x - s * 0.2, y + s * 0.15, s * 0.16, s * 0.38);
    g.fillRect(x + s * 0.05, y + s * 0.15, s * 0.16, s * 0.38);
    disc(g, x, y - s * 0.5, s * 0.24, '#fff4dc');
    disc(g, x + s * 0.06, y - s * 0.5, s * 0.14, c[0]);
  },
  // 上から降る、光の筋
  rain(g, w, h, c) {
    fall(g, w, h, shade(c[0], 0.7), c[0]);
    const r = mulberry(31);
    const n = 15;
    const cw = w / n;
    for (let i = 0; i < n; i++) {
      const end = h * (0.3 + r() * 0.68);
      const len = h * (0.25 + r() * 0.55);
      const u = cw * 0.62;
      for (let y = end, k = 0; y > end - len && y > -u; y -= u * 1.32, k++) {
        const a = Math.max(0.05, 1 - (end - y) / len);
        g.globalAlpha = k === 0 ? 1 : a * 0.85;
        g.fillStyle = k === 0 ? '#eafff0' : c[1];
        const bits = (r() * 15 + 1) | 0;
        for (let b = 0; b < 4; b++) if (bits & (1 << b)) g.fillRect(cw * (i + 0.19) + (b % 2) * u * 0.52, y + (b >> 1) * u * 0.5, u * 0.42, u * 0.4);
      }
    }
    g.globalAlpha = 1;
  },
  // 光の輪に囲まれた、黒い丸
  ring(g, w, h, c) {
    fall(g, w, h, shade(c[0], 0.6), c[0]);
    stars(g, w, h, 8, 46);
    const x = w / 2;
    const y = h * 0.47;
    const r = w * 0.17;
    const glow = g.createRadialGradient(x, y, r, x, y, r * 2.7);
    glow.addColorStop(0, `${c[1]}88`); glow.addColorStop(1, `${c[1]}00`);
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.save(); g.translate(x, y); g.rotate(-0.16);
    const disk = (from, to) => { for (let k = 0; k < 9; k++) { g.strokeStyle = mix('#fff6de', c[1], k / 8); g.globalAlpha = 1 - k * 0.09; g.lineWidth = r * 0.055; g.beginPath(); g.ellipse(0, 0, r * (1.35 + k * 0.13), r * (0.2 + k * 0.026), 0, from, to); g.stroke(); } g.globalAlpha = 1; };
    disk(Math.PI, Math.PI * 2);
    disc(g, 0, 0, r * 1.12, mix('#fff6de', c[1], 0.25));
    disc(g, 0, 0, r, '#05060a');
    disk(0, Math.PI);
    g.restore();
    disc(g, w * 0.2, h * 0.84, w * 0.012, '#fff6de');
  },
  // 恒星から惑星へのびる、一すじの光と、小さな船
  beam(g, w, h, c) {
    fall(g, w, h, shade(c[0], 0.55), c[0]);
    stars(g, w, h, 21, 40);
    for (let k = 4; k >= 0; k--) { g.globalAlpha = k ? 0.13 : 1; disc(g, 0, h * 1.02, w * (0.42 + k * 0.07), k ? c[1] : mix(c[1], '#fff2c8', 0.35)); }
    g.globalAlpha = 1;
    const P = (u) => [w * (0.3 + 0.47 * u), h * (0.76 - 0.52 * u - 0.17 * Math.sin(u * Math.PI))];
    g.strokeStyle = '#ff5a4a';
    for (const [lw, a] of [[0.03, 0.2], [0.009, 1]]) { g.lineWidth = w * lw; g.globalAlpha = a; g.beginPath(); for (let k = 0; k <= 30; k++) g.lineTo(...P(k / 30)); g.stroke(); }
    g.globalAlpha = 1;
    disc(g, w * 0.78, h * 0.23, w * 0.072, '#9fd8c4');
    disc(g, w * 0.8, h * 0.245, w * 0.072, 'rgba(8,20,30,0.35)');
    g.save(); g.translate(w * 0.7, h * 0.66); g.rotate(-0.75);
    g.fillStyle = '#f4ead2';
    g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.055, -w * 0.02); g.lineTo(-w * 0.06, -w * 0.02); g.lineTo(-w * 0.06, w * 0.02); g.lineTo(w * 0.055, w * 0.02); g.fill();
    g.fillRect(-w * 0.052, -w * 0.045, w * 0.05, w * 0.09);
    g.fillStyle = c[1]; g.fillRect(-w * 0.078, -w * 0.014, w * 0.018, w * 0.028);
    g.restore();
  },
  // 赤い星の上の、ひとつの芽
  sprout(g, w, h, c) {
    fall(g, w, h, shade(c[0], 0.42), shade(c[0], 0.8));
    stars(g, w, h, 5, 34);
    disc(g, w / 2, h * 1.18, w * 0.78, c[1]);
    [[0.3, 0.78, 0.05], [0.7, 0.86, 0.07], [0.44, 0.93, 0.035]].forEach(([x, y, r]) => { g.fillStyle = shade(c[1], 0.72); g.beginPath(); g.ellipse(w * x, h * y, w * r, w * r * 0.4, 0, 0, 6.3); g.fill(); });
    const x = w / 2;
    const y = h * 0.665;
    g.strokeStyle = '#7fa35a'; g.lineWidth = w * 0.022; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - w * 0.02, h * 0.52, x + w * 0.01, h * 0.38); g.stroke();
    for (const [s, yy, l] of [[-1, 0.5, 0.2], [1, 0.42, 0.24]]) {
      g.fillStyle = s < 0 ? '#7fa35a' : '#9cbf6a';
      g.beginPath(); g.moveTo(x, h * yy); g.quadraticCurveTo(x + s * w * l * 0.3, h * yy - w * 0.17, x + s * w * l, h * yy - w * 0.12); g.quadraticCurveTo(x + s * w * l * 0.75, h * yy + w * 0.03, x, h * yy); g.fill();
    }
  },
  // ふたつの星の波紋が、まんなかで出会う
  twin(g, w, h, c) {
    fall(g, w, h, c[0], shade(c[0], 0.6));
    g.lineWidth = w * 0.006;
    [[0.27, 0.36, '#ffd98a'], [0.74, 0.64, '#8fe0cf']].forEach(([x, y, col], i) => {
      g.strokeStyle = col;
      for (let k = 1; k < 13; k++) { g.globalAlpha = 0.85 - k * 0.06; g.beginPath(); g.arc(w * x, h * y, w * (0.07 + k * 0.042), 0, 6.3); g.stroke(); }
      g.globalAlpha = 1;
      disc(g, w * x, h * y, w * (i ? 0.06 : 0.075), i ? col : c[1]);
    });
  },
  // 夕日と、水を張った田と、しめ縄
  field(g, w, h, c) {
    fall(g, w, h * 0.62, shade(c[0], 0.8), c[1]);
    disc(g, w / 2, h * 0.55, w * 0.25, '#ffe2a8');
    g.fillStyle = shade(c[0], 0.5); g.beginPath(); g.moveTo(0, h * 0.62); g.lineTo(0, h * 0.54); g.quadraticCurveTo(w * 0.2, h * 0.47, w * 0.36, h * 0.6); g.quadraticCurveTo(w * 0.7, h * 0.52, w, h * 0.5); g.lineTo(w, h * 0.62); g.fill();
    g.save(); g.beginPath(); g.rect(0, h * 0.62, w, h); g.clip();
    fall(g, w, h, c[1], shade(c[0], 0.7));
    g.fillStyle = 'rgba(255,226,168,0.55)'; for (let k = 0; k < 6; k++) g.fillRect(w * (0.5 - 0.2 + k * 0.022), h * (0.645 + k * 0.055), w * (0.4 - k * 0.044), h * 0.013);
    g.strokeStyle = shade(c[0], 0.4); g.lineWidth = w * 0.012;
    for (const x of [-1.5, -0.7, -0.22, 0.22, 0.7, 1.5]) { g.beginPath(); g.moveTo(w * (0.5 + x * 0.22), h * 0.62); g.lineTo(w * (0.5 + x), h); g.stroke(); }
    g.restore();
    const Y = (u) => h * (0.11 + 0.09 * Math.sin(u * Math.PI));
    g.strokeStyle = '#ead9ae'; g.lineWidth = w * 0.035; g.beginPath(); for (let k = 0; k <= 24; k++) g.lineTo((w * k) / 24, Y(k / 24)); g.stroke();
    g.strokeStyle = '#a98f58'; g.lineWidth = w * 0.007; for (let k = 0; k < 24; k++) { const x = (w * (k + 0.2)) / 24; g.beginPath(); g.moveTo(x, Y(k / 24) + w * 0.016); g.lineTo(x + w * 0.025, Y(k / 24) - w * 0.016); g.stroke(); }
    g.fillStyle = '#fbf5e6';
    for (const u of [0.22, 0.5, 0.78]) { const s = w * 0.05; for (let k = 0; k < 3; k++) g.fillRect(w * u - s * 0.5 + (k % 2) * s * 0.55, Y(u) + w * 0.018 + k * s * 0.8, s * 0.75, s * 0.85); }
  },
  // 迷路のまんなかの花
  maze(g, w, h, c) {
    fall(g, w, h, c[0], c[0]);
    const x = w / 2;
    const y = h / 2;
    const u = Math.min(w, h) * 0.072;
    g.strokeStyle = c[1]; g.lineWidth = u * 0.3; g.lineCap = 'square';
    for (let k = 2; k < 7; k++) {
      const s = u * k;
      const gap = (k * 5) % 4;
      const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let e = 0; e < 4; e++) {
        const a = cs[e];
        const b = cs[(e + 1) % 4];
        const L = (p, q) => { g.beginPath(); g.moveTo(x + s * (a[0] + (b[0] - a[0]) * p), y + s * (a[1] + (b[1] - a[1]) * p)); g.lineTo(x + s * (a[0] + (b[0] - a[0]) * q), y + s * (a[1] + (b[1] - a[1]) * q)); g.stroke(); };
        if (e === gap) { const m = 0.3 + ((k * 7) % 5) * 0.1; L(0, m - 0.5 / k); L(m + 0.5 / k, 1); } else L(0, 1);
        if (e === (gap + 2) % 4 && k < 6) { const p = 0.35 + ((k * 3) % 4) * 0.1; const q = [x + s * (a[0] + (b[0] - a[0]) * p), y + s * (a[1] + (b[1] - a[1]) * p)]; g.beginPath(); g.moveTo(...q); g.lineTo(q[0] + (e % 2 ? (e === 1 ? u : -u) : 0), q[1] + (e % 2 ? 0 : e === 0 ? -u : u)); g.stroke(); }
      }
    }
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; disc(g, x + Math.cos(a) * u * 0.62, y + Math.sin(a) * u * 0.62, u * 0.42, '#fff6e2'); }
    disc(g, x, y, u * 0.38, '#e8a93a');
  },

  // ── 技術書の表紙
  // 下から積みあげる、積み木の家
  blocks(g, w, h, c) {
    fall(g, w, h, shade(c[0], 0.62), c[0]);
    const u = Math.min(w * 0.115, h * 0.135);
    const gx = w / 2;
    const gy = h * 0.9;
    g.fillStyle = shade(c[0], 0.5); g.fillRect(0, gy, w, h);
    const box = (x, y, bw, col) => {
      const X = gx + x * u; const Y = gy - (y + 1) * u; const W = bw * u; const e = u * 0.06;
      g.fillStyle = col; g.fillRect(X + e, Y + e, W - e * 2, u - e);
      g.fillStyle = mix(col, '#ffffff', 0.25); g.fillRect(X + e, Y + e, W - e * 2, u * 0.13);
      g.fillStyle = shade(col, 0.7); g.fillRect(X + W - e - u * 0.12, Y + e, u * 0.12, u - e);
    };
    const A = c[1]; const B = '#d8583a'; const C = '#4f9c93'; const D = '#f3e4c4';
    [[-3, 0, 2, C], [-1, 0, 1, D], [1, 0, 2, B], [-3, 1, 1, A], [-2, 1, 2, B], [1, 1, 1, D], [2, 1, 1, C], [-3, 2, 2, D], [-1, 2, 1, C], [0, 2, 3, A]].forEach((b) => box(...b));
    // 戸口
    g.fillStyle = shade(c[0], 0.45); g.beginPath(); g.arc(gx + u * 0.5, gy - u * 1.35, u * 0.34, Math.PI, 0); g.lineTo(gx + u * 0.84, gy); g.lineTo(gx + u * 0.16, gy); g.fill();
    // 屋根。いま、さいごの一つが降りてくる
    g.fillStyle = B; g.beginPath(); g.moveTo(gx - u * 3.2, gy - u * 3.02); g.lineTo(gx - u * 0.9, gy - u * 4.3); g.lineTo(gx + u * 0.9, gy - u * 4.3); g.lineTo(gx + u * 3.2, gy - u * 3.02); g.fill();
    g.save(); g.translate(gx + u * 1.6, gy - u * 5.35); g.rotate(0.2); g.translate(-gx, -gy); box(-0.5, -0.5, 1, A); g.restore();
  },
  // 一つの入口から、いくつもの箱へ枝分かれする線
  network(g, w, h, c) {
    fall(g, w, h, shade(c[0], 0.8), c[0]);
    const X = (v) => w * v;
    const rows = [[0.14, [0.5]], [0.38, [0.5]], [0.62, [0.17, 0.39, 0.61, 0.83]], [0.86, [0.28, 0.72]]];
    g.strokeStyle = mix(c[1], c[0], 0.35); g.lineWidth = w * 0.011; g.lineJoin = 'round';
    const link = (x0, y0, x1, y1) => { const m = (y0 + y1) / 2; g.beginPath(); g.moveTo(X(x0), h * y0); g.lineTo(X(x0), h * m); g.lineTo(X(x1), h * m); g.lineTo(X(x1), h * y1); g.stroke(); };
    link(0.5, 0.14, 0.5, 0.38);
    rows[2][1].forEach((x, i) => { link(0.5, 0.38, x, 0.62); link(x, 0.62, rows[3][1][i >> 1], 0.86); });
    const r = h * 0.062;
    disc(g, X(0.5), h * 0.14, r * 1.05, '#fff3dc');
    g.fillStyle = c[1]; g.beginPath(); g.moveTo(X(0.5), h * 0.38 - r * 1.5); g.lineTo(X(0.5) + r * 1.7, h * 0.38); g.lineTo(X(0.5), h * 0.38 + r * 1.5); g.lineTo(X(0.5) - r * 1.7, h * 0.38); g.fill();
    rows[2][1].forEach((x, i) => {
      const s = r * 1.15;
      g.fillStyle = ['#4f9c93', '#e8a03c', '#4f9c93', '#e0704a'][i]; g.fillRect(X(x) - s, h * 0.62 - s, s * 2, s * 2);
      g.fillStyle = 'rgba(40,16,10,0.55)'; for (let k = 0; k < 3; k++) g.fillRect(X(x) - s * 0.66, h * 0.62 - s * 0.58 + k * s * 0.48, s * 0.9, s * 0.17);
      disc(g, X(x) + s * 0.6, h * 0.62 - s * 0.5, s * 0.14, '#fff3dc');
    });
    rows[3][1].forEach((x) => {
      const rx = r * 1.5; const ry = r * 0.5; const y = h * 0.86;
      g.fillStyle = shade(c[1], 0.82); g.beginPath(); g.ellipse(X(x), y + r * 0.9, rx, ry, 0, 0, Math.PI); g.lineTo(X(x) - rx, y - r * 0.9); g.lineTo(X(x) + rx, y - r * 0.9); g.fill();
      g.strokeStyle = shade(c[1], 0.55); g.lineWidth = w * 0.008; g.beginPath(); g.ellipse(X(x), y, rx, ry, 0, 0, Math.PI); g.stroke();
      g.fillStyle = '#fff3dc'; g.beginPath(); g.ellipse(X(x), y - r * 0.9, rx, ry, 0, 0, 6.3); g.fill();
    });
  },
  // のびあがるばねの先に、二枚の葉
  coil(g, w, h, c) {
    fall(g, w, h, shade(c[0], 0.7), c[0]);
    disc(g, w / 2, h * 0.47, Math.min(w, h) * 0.4, mix(c[0], c[1], 0.22));
    g.fillStyle = shade(c[0], 0.5); g.fillRect(0, h * 0.9, w, h);
    const x = w / 2; const R = Math.min(w, h) * 0.15; const y0 = h * 0.87; const y1 = h * 0.4; const n = 6;
    const P = (t) => [x + Math.cos(t * n * 6.283) * R * (1 - t * 0.25), y0 + (y1 - y0) * t + Math.sin(t * n * 6.283) * R * 0.3];
    g.lineCap = 'round';
    for (const back of [true, false]) for (let k = 0; k < n * 24; k++) {
      const t = k / (n * 24); if ((Math.sin(t * n * 6.283) < 0) !== back) continue;
      g.strokeStyle = back ? shade(c[1], 0.5) : '#e8a03c'; g.lineWidth = R * (back ? 0.19 : 0.24);
      g.beginPath(); g.moveTo(...P(t)); g.lineTo(...P(t + 1 / (n * 24))); g.stroke();
    }
    g.fillStyle = '#d8583a'; g.beginPath(); g.roundRect(x - R * 1.35, y0 - R * 0.05, R * 2.7, R * 0.4, R * 0.12); g.fill();
    const [ex, ey] = P(1);
    g.strokeStyle = '#9cbf6a'; g.lineWidth = R * 0.2; g.beginPath(); g.moveTo(ex, ey); g.quadraticCurveTo(ex, ey - R * 0.5, x, ey - R * 0.95); g.stroke();
    for (const [s, l, col] of [[-1, 1.5, '#7fa35a'], [1, 1.8, '#a9cc76']]) { const q = R * l; const yy = ey - R * 0.95; g.fillStyle = col; g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + s * q * 0.15, yy - q * 0.8, x + s * q, yy - q * 0.62); g.quadraticCurveTo(x + s * q * 0.85, yy + q * 0.1, x, yy); g.fill(); }
  },

  // ── レコードの表紙
  // 満ちた月と、潮
  tide(g, w, h, c) {
    fall(g, w, h, shade(c[0], 0.75), mix(c[0], c[1], 0.4));
    for (let k = 3; k >= 0; k--) { g.globalAlpha = k ? 0.1 : 1; disc(g, w / 2, h * 0.4, w * (0.23 + k * 0.05), k ? c[1] : '#fff0cc'); }
    g.globalAlpha = 1;
    for (let k = 0; k < 7; k++) {
      g.fillStyle = mix(c[1], shade(c[0], 0.6), k / 6);
      g.beginPath(); g.moveTo(0, h);
      for (let i = 0; i <= 40; i++) g.lineTo((w * i) / 40, h * (0.56 + k * 0.068 + 0.016 * Math.sin((i / 40) * 6.28 * (1.5 + k * 0.2) + k * 1.7)));
      g.lineTo(w, h); g.fill();
    }
  },
  // 葉と花の、上から見た庭
  petals(g, w, h, c) {
    fall(g, w, h, c[0], shade(c[0], 0.75));
    const r = mulberry(12);
    for (let k = 0; k < 34; k++) {
      g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6.28);
      g.fillStyle = shade(c[0], 0.6 + r() * 1.3); const s = w * (0.07 + r() * 0.08);
      g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.6, s, 0); g.quadraticCurveTo(0, s * 0.6, -s, 0); g.fill(); g.restore();
    }
    [[0.36, 0.38, 0.2, c[1]], [0.71, 0.62, 0.155, '#fff0dc'], [0.27, 0.77, 0.115, '#f0b040'], [0.76, 0.22, 0.1, '#e8705a']].forEach(([x, y, s, col], i) => {
      for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 7; k++) {
        const a = (k / 7) * 6.283 + ring * 0.45 + i;
        g.save(); g.translate(w * x, h * y); g.rotate(a); g.fillStyle = ring ? mix(col, '#ffffff', 0.22) : shade(col, 0.86);
        const l = w * s * (ring ? 0.68 : 1); g.beginPath(); g.ellipse(l * 0.55, 0, l * 0.5, l * 0.27, 0, 0, 6.3); g.fill(); g.restore();
      }
      disc(g, w * x, h * y, w * s * 0.2, i === 2 ? '#8a4a1e' : '#f0b040');
    });
  },
  // 回って広がる、布のひだ
  swirl(g, w, h, c) {
    fall(g, w, h, c[0], c[0]);
    const n = 26;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283;
      g.fillStyle = k % 2 ? c[1] : mix(c[1], c[0], 0.42);
      g.beginPath(); g.moveTo(w * 0.5, h * 0.47);
      for (let i = 0; i <= 14; i++) { const u = i / 14; g.lineTo(w * 0.5 + Math.cos(a + u * 1.5) * u * w * 0.44, h * 0.47 + Math.sin(a + u * 1.5) * u * w * 0.44); }
      for (let i = 14; i >= 0; i--) { const u = i / 14; const b = a + 6.283 / n; g.lineTo(w * 0.5 + Math.cos(b + u * 1.5) * u * w * (0.44 + (i === 14 ? 0.022 : 0)), h * 0.47 + Math.sin(b + u * 1.5) * u * w * 0.44); }
      g.fill();
    }
    disc(g, w * 0.5, h * 0.47, w * 0.06, c[0]);
    disc(g, w * 0.5, h * 0.47, w * 0.035, '#fff0dc');
  },
  // 走る道の、曲がりぎわ
  lanes(g, w, h, c) {
    fall(g, w, h, c[0], shade(c[0], 0.85));
    const x = w * 1.02;
    const y = h * 1.02;
    disc(g, x, y, w * 1.08, c[1]);
    g.strokeStyle = '#fff3e0'; g.lineWidth = w * 0.013;
    for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x, y, w * (1.06 - k * 0.13), 0, 6.3); g.stroke(); }
    disc(g, x, y, w * 0.4, mix(c[0], '#7fae7a', 0.55));
    // いま走りぬけた一本
    for (let k = 0; k < 16; k++) { g.strokeStyle = '#ffd35a'; g.globalAlpha = (k + 1) / 16; g.lineWidth = w * 0.05; g.beginPath(); g.arc(x, y, w * 0.865, 3.3 + k * 0.045, 3.3 + (k + 1) * 0.045 + 0.004); g.stroke(); }
    g.globalAlpha = 1;
    disc(g, x + Math.cos(4.03) * w * 0.865, y + Math.sin(4.03) * w * 0.865, w * 0.042, '#fff8e8');
  },
  // はじける光と、二本の線
  burst(g, w, h, c) {
    fall(g, w, h, c[1], c[1]);
    const x = w * 0.5;
    const y = h * 0.66;
    for (let k = 0; k < 18; k += 1) { if (k % 2) continue; const a = (k / 18) * 6.283; g.fillStyle = mix(c[1], '#ffffff', 0.35); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * w * 1.5, y + Math.sin(a) * w * 1.5); g.lineTo(x + Math.cos(a + 0.349) * w * 1.5, y + Math.sin(a + 0.349) * w * 1.5); g.fill(); }
    g.fillStyle = c[0];
    for (let i = 0; i < 17; i++) for (let j = 0; j < 17; j++) { const px = (w * (i + (j % 2) * 0.5)) / 16; const py = (h * j) / 16; const d = Math.hypot(px - x, py - y) / w; const r = w * Math.max(0, (d - 0.42) * 0.055); if (r > 0.4) { g.beginPath(); g.arc(px, py, Math.min(r, w * 0.028), 0, 6.3); g.fill(); } }
    g.lineCap = 'round';
    for (const [col, lw] of [[c[0], 0.17], ['#fff6e2', 0.105]]) { g.strokeStyle = col; g.lineWidth = w * lw; g.beginPath(); g.moveTo(x, y); g.lineTo(w * 0.31, h * 0.2); g.moveTo(x, y); g.lineTo(w * 0.69, h * 0.2); g.stroke(); }
  },
};

export const hasPrint = (name) => !!ART[name];
export function paintPrint(g, name, x, y, w, h, colors) {
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.translate(x, y);
  ART[name](g, w, h, colors);
  g.restore();
}
