// 部屋に貼ってある紙や板の絵。ポスター、伝言板、運賃表、時計の文字盤など。

import * as THREE from 'three';
import { paint, fit, cover, mulberry, F_GOTHIC, F_DOT, F_HAND } from './kit.js';

export const shade = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;

// ───────────────────────── 素材の模様

export function woodTex(base, planks, seed) {
  return paint(512, 512, (g, w, h) => {
    const r = mulberry(seed);
    const pw = w / planks;
    for (let i = 0; i < planks; i++) {
      g.fillStyle = shade(base, 0.68 + r() * 0.6);
      g.fillRect(i * pw, 0, pw + 1, h);
      for (let k = 0; k < 26; k++) {
        const x = i * pw + r() * pw;
        const b = (r() - 0.5) * 12;
        g.strokeStyle = r() < 0.75 ? `rgba(20,10,4,${0.05 + r() * 0.17})` : `rgba(255,225,180,${0.03 + r() * 0.07})`;
        g.lineWidth = 0.5 + r() * 1.7;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + b, h * 0.33, x - b, h * 0.66, x, h);
        g.stroke();
      }
      if (r() < 0.45) {
        const x = i * pw + pw * (0.3 + r() * 0.4);
        const y = h * (0.15 + r() * 0.7);
        for (let k = 5; k > 0; k--) {
          g.strokeStyle = `rgba(18,8,3,${0.1 + (5 - k) * 0.05})`;
          g.lineWidth = 1.2;
          g.beginPath();
          g.ellipse(x, y, k * 2.2, k * 4.5, 0, 0, 6.3);
          g.stroke();
        }
      }
      g.fillStyle = 'rgba(8,4,2,0.72)';
      g.fillRect(i * pw, 0, 2, h);
      g.fillStyle = 'rgba(255,230,190,0.07)';
      g.fillRect(i * pw + 2, 0, 1.5, h);
    }
  });
}

export function plasterTex() {
  return paint(1024, 1024, (g, w, h) => {
    const r = mulberry(41);
    g.fillStyle = '#cdbf9d';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = r() * w;
      const y = r() * h;
      const rad = 20 + r() * 120;
      const k = g.createRadialGradient(x, y, 0, x, y, rad);
      const dark = r() < 0.6;
      k.addColorStop(0, dark ? `rgba(92,70,40,${0.03 + r() * 0.06})` : `rgba(255,246,220,${0.03 + r() * 0.06})`);
      k.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = k;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // 雨だれと、すすけ
    for (let i = 0; i < 46; i++) {
      const x = r() * w;
      const len = 80 + r() * 380;
      const k = g.createLinearGradient(0, 0, 0, len);
      k.addColorStop(0, `rgba(70,52,30,${0.05 + r() * 0.1})`);
      k.addColorStop(1, 'rgba(70,52,30,0)');
      g.fillStyle = k;
      g.fillRect(x, 0, 2 + r() * 9, len);
    }
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(60,44,24,${r() * 0.09})` : `rgba(255,250,230,${r() * 0.07})`;
      g.fillRect(r() * w, r() * h, 1.5, 1.5);
    }
    // 天井ぎわはすすけて暗く、腰板のすぐ上もうっすら汚れている
    const top = g.createLinearGradient(0, 0, 0, h);
    top.addColorStop(0, 'rgba(34,24,14,0.62)');
    top.addColorStop(0.16, 'rgba(34,24,14,0.2)');
    top.addColorStop(0.3, 'rgba(34,24,14,0)');
    top.addColorStop(0.58, 'rgba(34,24,14,0)');
    top.addColorStop(0.7, 'rgba(34,24,14,0.2)');
    top.addColorStop(1, 'rgba(34,24,14,0.2)');
    g.fillStyle = top;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(60,44,26,0.28)';
    g.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      let x = r() * w;
      let y = r() * h;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 14; k++) {
        x += (r() - 0.5) * 34;
        y += 8 + r() * 26;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  });
}

// 床。canvas の左右が部屋の左右、上が奥の壁、下が手前
export function floorTex(spots) {
  return paint(1280, 896, (g, w, h) => {
    const r = mulberry(7);
    g.fillStyle = '#7b756b';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const x = r() * w;
      const y = r() * h;
      const rad = 14 + r() * 90;
      const k = g.createRadialGradient(x, y, 0, x, y, rad);
      k.addColorStop(0, r() < 0.55 ? `rgba(40,34,28,${0.04 + r() * 0.08})` : `rgba(220,212,196,${0.03 + r() * 0.06})`);
      k.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = k;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 26000; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(20,18,16,${r() * 0.16})` : `rgba(240,236,224,${r() * 0.1})`;
      g.fillRect(r() * w, r() * h, 1.6, 1.6);
    }
    // 目地
    g.strokeStyle = 'rgba(22,19,16,0.55)';
    g.lineWidth = 2.2;
    for (const u of [0.2, 0.4, 0.6, 0.8]) { g.beginPath(); g.moveTo(u * w, 0); g.lineTo(u * w, h); g.stroke(); }
    for (const v of [0.29, 0.58, 0.86]) { g.beginPath(); g.moveTo(0, v * h); g.lineTo(w, v * h); g.stroke(); }
    // ひび
    g.strokeStyle = 'rgba(18,15,12,0.5)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      let x = r() * w;
      let y = r() * h;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 16; k++) {
        x += (r() - 0.3) * 44;
        y += (r() - 0.5) * 40;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    // 壁ぎわの汚れ
    const e = 70;
    for (const [x0, y0, x1, y1] of [[0, 0, 0, e], [0, h, 0, h - e], [0, 0, e, 0], [w, 0, w - e, 0]]) {
      const k = g.createLinearGradient(x0, y0, x1, y1);
      k.addColorStop(0, 'rgba(20,16,12,0.5)');
      k.addColorStop(1, 'rgba(20,16,12,0)');
      g.fillStyle = k;
      g.fillRect(0, 0, w, h);
    }
    // 濡れたところは色が沈む
    for (const s of spots) {
      const k = g.createRadialGradient(s.u * w, s.v * h, 0, s.u * w, s.v * h, s.r * w);
      k.addColorStop(0, `rgba(26,24,24,${0.42 * s.k})`);
      k.addColorStop(0.7, `rgba(26,24,24,${0.3 * s.k})`);
      k.addColorStop(1, 'rgba(26,24,24,0)');
      g.fillStyle = k;
      g.fillRect(0, 0, w, h);
    }
  });
}

// 床のつや。緑の濃さが「ざらつき」。濡れたところほど黒い
export function floorRough(spots) {
  const t = paint(640, 448, (g, w, h) => {
    const r = mulberry(19);
    g.fillStyle = 'rgb(176,176,176)';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = r() * w;
      const y = r() * h;
      const rad = 12 + r() * 70;
      const k = g.createRadialGradient(x, y, 0, x, y, rad);
      const c = r() < 0.5 ? 110 : 225;
      k.addColorStop(0, `rgba(${c},${c},${c},${0.1 + r() * 0.2})`);
      k.addColorStop(1, `rgba(${c},${c},${c},0)`);
      g.fillStyle = k;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (const s of spots) {
      const k = g.createRadialGradient(s.u * w, s.v * h, 0, s.u * w, s.v * h, s.r * w);
      k.addColorStop(0, `rgba(30,30,30,${0.95 * s.k})`);
      k.addColorStop(0.72, `rgba(30,30,30,${0.8 * s.k})`);
      k.addColorStop(1, 'rgba(30,30,30,0)');
      g.fillStyle = k;
      g.fillRect(0, 0, w, h);
    }
  });
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

// 窓ガラスのくもり
export function frostTex(seed) {
  return paint(256, 320, (g, w, h) => {
    const r = mulberry(seed);
    g.clearRect(0, 0, w, h);
    const k = g.createLinearGradient(0, 0, 0, h);
    k.addColorStop(0, 'rgba(255,255,255,0.16)');
    k.addColorStop(0.4, 'rgba(255,255,255,0.03)');
    k.addColorStop(0.75, 'rgba(255,255,255,0.14)');
    k.addColorStop(1, 'rgba(255,255,255,0.7)');
    g.fillStyle = k;
    g.fillRect(0, 0, w, h);
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) {
      const c = g.createRadialGradient(x, y, 0, x, y, w * 0.62);
      c.addColorStop(0, 'rgba(255,255,255,0.5)');
      c.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = c;
      g.fillRect(0, 0, w, h);
    }
    // しずくが流れた跡
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 9; i++) {
      const x = r() * w;
      const y0 = h * (0.45 + r() * 0.3);
      g.fillStyle = `rgba(0,0,0,${0.35 + r() * 0.4})`;
      g.fillRect(x, y0, 1.5 + r() * 2, h - y0);
    }
    g.globalCompositeOperation = 'source-over';
  });
}

// ───────────────────────── ポスター

function ridge(g, w, h, y0, amp, color, r, k = 1) {
  const a = r() * 6.28;
  const b = r() * 6.28;
  const c = r() * 6.28;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= w; x += 6) {
    const u = x / w;
    g.lineTo(x, y0 - amp * (0.5 + 0.3 * Math.sin(u * 5 * k + a) + 0.15 * Math.sin(u * 11 * k + b) + 0.06 * Math.sin(u * 23 * k + c)));
  }
  g.lineTo(w, h);
  g.closePath();
  g.fill();
}
function sky(g, w, h, stops) {
  const k = g.createLinearGradient(0, 0, 0, h);
  stops.forEach(([o, c]) => k.addColorStop(o, c));
  g.fillStyle = k;
  g.fillRect(0, 0, w, h);
}
function disc(g, x, y, rad, color, halo) {
  if (halo) {
    const k = g.createRadialGradient(x, y, rad * 0.6, x, y, rad * 3.2);
    k.addColorStop(0, halo);
    k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k;
    g.fillRect(x - rad * 4, y - rad * 4, rad * 8, rad * 8);
  }
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, rad, 0, 6.3);
  g.fill();
}

const ART = {
  sea(g, w, h, r) {
    sky(g, w, h, [[0, '#1c3557'], [0.3, '#c9705e'], [0.5, '#ffd39a'], [0.52, '#3e7d94'], [1, '#0e2f44']]);
    disc(g, w * 0.64, h * 0.4, 44, '#fff3d6', 'rgba(255,214,150,0.5)');
    ridge(g, w, h * 0.52, h * 0.5, 46, '#6c7f96', r, 1.4);
    ridge(g, w, h * 0.54, h * 0.53, 74, '#2f4d68', r, 0.8);
    g.fillStyle = '#35748c';
    g.fillRect(0, h * 0.54, w, h);
    const k = g.createLinearGradient(0, h * 0.54, 0, h);
    k.addColorStop(0, 'rgba(255,214,160,0.55)');
    k.addColorStop(0.35, 'rgba(20,60,84,0.2)');
    k.addColorStop(1, 'rgba(8,28,44,0.9)');
    g.fillStyle = k;
    g.fillRect(0, h * 0.54, w, h);
    g.fillStyle = 'rgba(255,236,200,0.75)';
    for (let i = 0; i < 30; i++) {
      const y = h * (0.55 + r() * 0.24);
      const ww = 12 + r() * 70 * ((y / h - 0.54) * 4);
      g.fillRect(w * 0.64 - ww / 2 + (r() - 0.5) * 60, y, ww, 2.5);
    }
    // 連絡船
    g.fillStyle = '#12283a';
    g.beginPath();
    g.moveTo(w * 0.2, h * 0.66); g.lineTo(w * 0.37, h * 0.66); g.lineTo(w * 0.35, h * 0.685); g.lineTo(w * 0.22, h * 0.685);
    g.closePath(); g.fill();
    g.fillRect(w * 0.25, h * 0.642, w * 0.07, h * 0.02);
    g.fillRect(w * 0.285, h * 0.622, w * 0.012, h * 0.022);
    // 坂の町
    ridge(g, w, h, h * 0.86, 120, '#0d2031', r, 0.7);
    for (let i = 0; i < 26; i++) {
      const x = r() * w;
      const y = h * (0.82 + r() * 0.16);
      g.fillStyle = '#081622';
      g.fillRect(x, y, 26 + r() * 30, 16 + r() * 12);
      if (r() < 0.6) { g.fillStyle = '#ffcf7a'; g.fillRect(x + 6, y + 6, 5, 5); }
    }
  },
  mountain(g, w, h, r) {
    sky(g, w, h, [[0, '#2b1424'], [0.4, '#b8443a'], [0.72, '#f3ae68'], [1, '#f7d59a']]);
    disc(g, w * 0.3, h * 0.33, 66, '#ffe9bd', 'rgba(255,190,120,0.4)');
    ridge(g, w, h, h * 0.66, 90, '#93392f', r, 1.1);
    ridge(g, w, h, h * 0.74, 100, '#5d1f27', r, 0.9);
    ridge(g, w, h, h * 0.86, 90, '#2c0f1a', r, 0.7);
    // 五重塔
    const cx = w * 0.7;
    let y = h * 0.82;
    g.fillStyle = '#150710';
    for (let i = 0; i < 5; i++) {
      const ww = 150 - i * 20;
      const bh = 44 - i * 3;
      g.fillRect(cx - ww * 0.24, y - bh, ww * 0.48, bh);
      g.beginPath();
      g.moveTo(cx - ww / 2 - 8, y - bh + 2);
      g.quadraticCurveTo(cx - ww * 0.3, y - bh - 4, cx - ww * 0.22, y - bh - 20);
      g.lineTo(cx + ww * 0.22, y - bh - 20);
      g.quadraticCurveTo(cx + ww * 0.3, y - bh - 4, cx + ww / 2 + 8, y - bh + 2);
      g.closePath();
      g.fill();
      y -= bh + 16;
    }
    g.fillRect(cx - 2.5, y - 70, 5, 80);
    for (let i = 0; i < 5; i++) g.fillRect(cx - 9, y - 18 - i * 10, 18, 3);
    // もみじ
    for (let i = 0; i < 130; i++) {
      const x = r() * w * 0.6;
      const yy = h * (0.02 + r() * r() * 0.3);
      g.fillStyle = ['#e2452f', '#f08a2c', '#c22a2a', '#f5b53d'][(r() * 4) | 0];
      g.beginPath();
      g.arc(x, yy + x * 0.12, 3 + r() * 6, 0, 6.3);
      g.fill();
    }
  },
  snow(g, w, h, r) {
    sky(g, w, h, [[0, '#06122b'], [0.5, '#1c3c74'], [0.8, '#5f86c0'], [1, '#a9c4e8']]);
    disc(g, w * 0.72, h * 0.2, 30, '#f4f8ff', 'rgba(190,214,255,0.35)');
    // 雪をかぶった山
    g.fillStyle = '#e6eefc';
    g.beginPath();
    g.moveTo(-20, h * 0.74); g.lineTo(w * 0.3, h * 0.36); g.lineTo(w * 0.44, h * 0.47); g.lineTo(w * 0.62, h * 0.3); g.lineTo(w + 20, h * 0.7);
    g.lineTo(w + 20, h); g.lineTo(-20, h);
    g.closePath(); g.fill();
    g.fillStyle = '#7f9fd0';
    g.beginPath();
    g.moveTo(w * 0.3, h * 0.36); g.lineTo(w * 0.36, h * 0.56); g.lineTo(w * 0.22, h * 0.76); g.lineTo(w * 0.44, h * 0.47);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(w * 0.62, h * 0.3); g.lineTo(w * 0.7, h * 0.52); g.lineTo(w * 0.58, h * 0.76); g.lineTo(w * 0.86, h * 0.76); g.lineTo(w * 0.8, h * 0.5);
    g.closePath(); g.fill();
    ridge(g, w, h, h * 0.8, 40, '#cfdcf4', r, 0.8);
    // もみの木
    for (let i = 0; i < 16; i++) {
      const x = r() * w;
      const s = 0.6 + r() * 1.1;
      const y = h * (0.86 + r() * 0.1);
      g.fillStyle = i % 3 ? '#0b1b33' : '#12294a';
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.moveTo(x, y - s * (120 - k * 8));
        g.lineTo(x - s * (16 + k * 10), y - s * (78 - k * 26));
        g.lineTo(x + s * (16 + k * 10), y - s * (78 - k * 26));
        g.closePath();
        g.fill();
      }
    }
    g.fillStyle = '#0b1b33';
    g.fillRect(0, h * 0.95, w, h * 0.05);
    for (let i = 0; i < 150; i++) {
      g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.6})`;
      g.beginPath();
      g.arc(r() * w, r() * h, 1 + r() * 2.6, 0, 6.3);
      g.fill();
    }
  },
  // 町の上の丘に立つ塔
  hilltower(g, w, h, r) {
    sky(g, w, h, [[0, '#16204a'], [0.5, '#7a3f74'], [0.8, '#f08a68'], [1, '#ffc98a']]);
    g.fillStyle = '#3c2350';
    g.beginPath(); g.moveTo(0, h * 0.78); g.quadraticCurveTo(w * 0.45, h * 0.66, w * 0.69, h * 0.5); g.quadraticCurveTo(w * 0.85, h * 0.6, w, h * 0.64); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    const x = w * 0.69;
    const u = h * 0.01;
    g.save();
    g.translate(0, h * 0.07);
    g.fillStyle = '#1a1030';
    g.beginPath(); g.moveTo(x - u * 1.7, h * 0.6); g.lineTo(x - u, h * 0.36); g.lineTo(x + u, h * 0.36); g.lineTo(x + u * 1.7, h * 0.6); g.fill();
    g.beginPath(); g.moveTo(x - u * 2, h * 0.37); g.lineTo(x - u * 4.2, h * 0.33); g.lineTo(x - u * 4.2, h * 0.3); g.lineTo(x - u * 3.2, h * 0.28); g.lineTo(x + u * 3.2, h * 0.28); g.lineTo(x + u * 4.2, h * 0.3); g.lineTo(x + u * 4.2, h * 0.33); g.lineTo(x + u * 2, h * 0.37); g.fill();
    g.fillRect(x - u * 1.5, h * 0.24, u * 3, h * 0.05);
    g.fillRect(x - u * 0.45, h * 0.1, u * 0.9, h * 0.15);
    g.fillStyle = '#ffd98a';
    g.fillRect(x - u * 3.9, h * 0.308, u * 7.8, u * 1.1);
    g.restore();
    for (let i = 0; i < 26; i++) {
      const bx = r() * w;
      const bw = w * (0.05 + r() * 0.06);
      const bh = h * (0.06 + r() * 0.14);
      g.fillStyle = i % 2 ? '#150a25' : '#22143a';
      g.fillRect(bx - bw / 2, h * 0.95 - bh, bw, bh + h * 0.05);
      g.fillStyle = 'rgba(255,206,120,0.85)';
      for (let k = 0; k < 7; k++) if (r() < 0.55) g.fillRect(bx - bw * 0.35 + (k % 3) * bw * 0.27, h * 0.95 - bh + h * 0.012 + Math.floor(k / 3) * h * 0.026, bw * 0.12, h * 0.011);
    }
  },
  city(g, w, h, r) {
    sky(g, w, h, [[0, '#170a2c'], [0.45, '#6f1d59'], [0.75, '#e85d6a'], [1, '#ffb27a']]);
    const tower = (cx, base, s, color) => {
      g.fillStyle = color;
      let y = base;
      g.fillRect(cx - 34 * s, y - 90 * s, 68 * s, 90 * s);
      y -= 90 * s;
      for (let i = 0; i < 8; i++) {
        g.beginPath();
        g.moveTo(cx - 26 * s, y); g.lineTo(cx + 26 * s, y); g.lineTo(cx + 34 * s, y - 34 * s); g.lineTo(cx - 34 * s, y - 34 * s);
        g.closePath(); g.fill();
        y -= 34 * s;
      }
      g.fillRect(cx - 14 * s, y - 26 * s, 28 * s, 26 * s);
      g.fillRect(cx - 3 * s, y - 110 * s, 6 * s, 90 * s);
    };
    for (let i = 0; i < 16; i++) {
      const x = r() * w;
      const bh = 60 + r() * 190;
      const bw = 34 + r() * 50;
      g.fillStyle = '#3a1242';
      g.fillRect(x, h * 0.9 - bh, bw, bh);
    }
    tower(w * 0.56, h * 0.9, 1.25, '#0e0618');
    for (let i = 0; i < 18; i++) {
      const x = r() * w;
      const bh = 40 + r() * 150;
      const bw = 30 + r() * 56;
      g.fillStyle = '#150a25';
      g.fillRect(x, h * 0.93 - bh, bw, bh);
      for (let k = 0; k < 16; k++) {
        if (r() < 0.5) continue;
        g.fillStyle = ['#ffd36b', '#ff7ab0', '#7fe0ff'][(r() * 3) | 0];
        g.fillRect(x + 5 + ((k % 4) * (bw - 10)) / 4, h * 0.93 - bh + 8 + Math.floor(k / 4) * 16, 4, 6);
      }
    }
    g.fillStyle = '#0b0514';
    g.fillRect(0, h * 0.93, w, h * 0.07);
    // 提灯
    g.strokeStyle = 'rgba(20,8,20,0.9)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, h * 0.07);
    g.quadraticCurveTo(w * 0.5, h * 0.2, w, h * 0.05);
    g.stroke();
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9;
      const y = h * (0.07 * (1 - u) * (1 - u) + 0.4 * u * (1 - u) + 0.05 * u * u) + 16;
      disc(g, u * w, y, 13, '#ff4b36', 'rgba(255,90,50,0.35)');
    }
  },
  field(g, w, h, r) {
    sky(g, w, h, [[0, '#2c5a86'], [0.55, '#9fd0d8'], [1, '#f3e6a8']]);
    disc(g, w * 0.7, h * 0.26, 40, '#fff6d4', 'rgba(255,240,180,0.4)');
    ridge(g, w, h, h * 0.62, 70, '#5a9a6a', r, 1.2);
    ridge(g, w, h, h * 0.74, 80, '#2f7a4c', r, 0.9);
    ridge(g, w, h, h * 0.9, 90, '#16492f', r, 0.6);
    g.strokeStyle = '#f1e2b0';
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(w * 0.4, h);
    g.quadraticCurveTo(w * 0.7, h * 0.86, w * 0.5, h * 0.74);
    g.stroke();
  },
};

// 旅のポスター。写真があればそれを全面に、無ければ旅先の絵を描く
export function paintPoster(g, w, h, trip, img) {
  if (img) cover(g, img, 0, 0, w, h);
  else (ART[trip.scenery] || ART.field)(g, w, h, mulberry(trip.name.length * 97 + (trip.date || '').length * 13 + trip.name.charCodeAt(0)));
  const k = g.createLinearGradient(0, 0, w * 0.5, 0);
  k.addColorStop(0, img ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.22)');
  k.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = k;
  g.fillRect(0, 0, w, h);
  // 縦書きの地名
  const chars = [...trip.name];
  const size = Math.min(104, (h * 0.62) / chars.length);
  g.font = `900 ${size}px ${F_GOTHIC}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fffaf0';
  g.shadowColor = 'rgba(0,0,0,0.45)';
  g.shadowBlur = 14;
  chars.forEach((c, i) => g.fillText(c, w * 0.16, h * 0.1 + size * (i + 0.5) * 1.04));
  g.shadowBlur = 0;
  g.fillRect(w * 0.16 - 2, h * 0.1 + size * chars.length * 1.04 + 16, 4, 46);
  g.font = `400 26px ${F_DOT}`;
  g.fillText(trip.date || '', w * 0.16, h * 0.1 + size * chars.length * 1.04 + 88);
  g.textAlign = 'left';
  // 紙のふちと、古びた感じ
  g.strokeStyle = 'rgba(255,250,240,0.9)';
  g.lineWidth = 14;
  g.strokeRect(7, 7, w - 14, h - 14);
}

// ───────────────────────── 伝言板・運賃表・札

export function paintMessageBoard(g, w, h, contact) {
  const r = mulberry(5);
  g.fillStyle = '#1d4636';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    const x = r() * w;
    const y = r() * h;
    g.save();
    g.translate(x, y);
    g.rotate((r() - 0.5) * 0.8);
    g.fillStyle = `rgba(230,240,232,${0.012 + r() * 0.03})`;
    g.fillRect(-60 - r() * 90, -8 - r() * 14, 120 + r() * 180, 16 + r() * 28);
    g.restore();
  }
  // 枠の罫線と見出し（白いペンキ）
  g.strokeStyle = 'rgba(236,242,232,0.8)';
  g.lineWidth = 3;
  g.strokeRect(18, 18, w - 36, h - 36);
  g.beginPath();
  g.moveTo(18, 104); g.lineTo(w - 18, 104);
  g.stroke();
  g.fillStyle = 'rgba(240,246,236,0.9)';
  g.textAlign = 'center';
  g.font = `900 52px ${F_GOTHIC}`;
  g.fillText('伝 言 板', w / 2, 63);
  g.lineWidth = 1.5;
  g.strokeStyle = 'rgba(236,242,232,0.35)';
  for (let i = 1; i < 5; i++) {
    const y = 104 + ((h - 122) * i) / 5;
    g.beginPath(); g.moveTo(18, y); g.lineTo(w - 18, y); g.stroke();
  }
  // チョークの書きこみ
  const chalk = (text, x, y, size, color, rot = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.font = `400 ${size}px ${F_HAND}`;
    g.fillStyle = color;
    g.globalAlpha = 0.9;
    g.fillText(text, 0, 0);
    g.restore();
  };
  const rowH = (h - 122) / 5;
  chalk('おたより まってます', w / 2, 104 + rowH * 0.5, 40, '#f2f5ee', -0.02);
  const s = fit(g, contact.mail, w - 80, 40, F_HAND, 400);
  chalk(contact.mail, w / 2, 104 + rowH * 1.5, s, '#ffe88c', 0.012);
  chalk(contact.links.map(([k]) => k).join('  ・  '), w / 2, 104 + rowH * 2.5, 36, '#ffb9c4', -0.012);
  // らくがき：ねこ
  g.strokeStyle = 'rgba(242,245,238,0.85)';
  g.lineWidth = 3.2;
  g.lineCap = 'round';
  const cx = w * 0.76;
  const cy = 104 + rowH * 4.05;
  g.beginPath();
  g.arc(cx, cy, 36, 0.15, Math.PI - 0.15, true);
  g.moveTo(cx - 35, cy - 6); g.lineTo(cx - 34, cy - 44); g.lineTo(cx - 14, cy - 33);
  g.moveTo(cx + 35, cy - 6); g.lineTo(cx + 34, cy - 44); g.lineTo(cx + 14, cy - 33);
  g.moveTo(cx - 35, cy + 6); g.quadraticCurveTo(cx, cy + 40, cx + 35, cy + 6);
  g.moveTo(cx - 15, cy - 6); g.lineTo(cx - 9, cy - 6);
  g.moveTo(cx + 9, cy - 6); g.lineTo(cx + 15, cy - 6);
  g.moveTo(cx - 4, cy + 8); g.lineTo(cx, cy + 12); g.lineTo(cx + 4, cy + 8);
  g.stroke();
  chalk('← ここの駅長', w * 0.36, cy + 4, 30, '#bfe6ff', -0.03);
  // 粉っぽさ
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = `rgba(29,70,54,${0.3 + r() * 0.5})`;
    g.fillRect(r() * w, 104 + r() * (h - 122), 1.6, 1.6);
  }
  g.textAlign = 'left';
}

export function paintFare(g, w, h, owner) {
  g.fillStyle = '#ece6d4';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#17325e';
  g.fillRect(0, 0, w, 46);
  g.fillStyle = '#f4f0e2';
  g.font = `900 26px ${F_GOTHIC}`;
  g.fillText('運 賃 表', 18, 24);
  const skills = owner.skills.slice(0, 8);
  const lines = [['#c8372c', 0], ['#1f6fb5', 1], ['#2a8f5a', 2]];
  const per = Math.ceil(skills.length / lines.length) || 1;
  let n = 0;
  lines.forEach(([color, li]) => {
    const y = 96 + li * 62;
    const mine = skills.slice(li * per, li * per + per);
    if (!mine.length) return;
    g.strokeStyle = color;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(70, 160);
    g.lineTo(130, y);
    g.lineTo(w - 30, y);
    g.stroke();
    mine.forEach((s, i) => {
      const x = 180 + (i * (w - 240)) / Math.max(per - 1, 1) * (per > 1 ? 1 : 0);
      g.fillStyle = '#fff';
      g.strokeStyle = color;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(x, y, 9, 0, 6.3);
      g.fill();
      g.stroke();
      g.fillStyle = '#1c1a16';
      g.textAlign = 'center';
      fit(g, s, 150, 19, F_GOTHIC, 500);
      g.fillText(s, x, y + 26);
      g.fillStyle = '#c8372c';
      g.font = `400 16px ${F_DOT}`;
      g.fillText(String(140 + n * 50), x, y - 20);
      n++;
    });
  });
  g.textAlign = 'center';
  g.fillStyle = '#c8372c';
  g.beginPath();
  g.roundRect(30, 138, 80, 44, 6);
  g.fill();
  g.fillStyle = '#fff';
  g.font = `900 22px ${F_GOTHIC}`;
  g.fillText('当駅', 70, 161);
  g.textAlign = 'left';
}

export function paintPlate(g, w, h, text, bg, fg, weight = 900, pad = 0.14) {
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = fg;
  g.globalAlpha = 0.7;
  g.lineWidth = Math.max(2, h * 0.035);
  g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
  g.globalAlpha = 1;
  g.fillStyle = fg;
  g.textAlign = 'center';
  fit(g, text, w * (1 - pad * 2), h * 0.56, F_GOTHIC, weight);
  g.fillText(text, w / 2, h * 0.53);
  g.textAlign = 'left';
}

// 駅長の机の画面
export function paintCode(g, w, h, seed = 3) {
  const r = mulberry(seed);
  g.fillStyle = '#0a0f1e';
  g.fillRect(0, 0, w, h);
  const colors = ['#7fd6ff', '#ffcf7a', '#c79bff', '#8ff0b0', '#ff8fa3', '#d8deea'];
  const lh = h / 17;
  for (let i = 0; i < 16; i++) {
    const y = lh * (i + 0.8);
    g.fillStyle = 'rgba(140,150,180,0.4)';
    g.fillRect(8, y, 10, lh * 0.28);
    let x = 30 + ((r() * 4) | 0) * 16;
    if (r() < 0.14) continue;
    const n = 1 + ((r() * 5) | 0);
    for (let k = 0; k < n; k++) {
      const ww = 14 + r() * 62;
      g.fillStyle = colors[(r() * colors.length) | 0];
      g.fillRect(x, y, ww, lh * 0.34);
      x += ww + 8;
      if (x > w - 40) break;
    }
  }
}

export function paintClock(g, w) {
  g.fillStyle = '#efe9d8';
  g.beginPath();
  g.arc(w / 2, w / 2, w / 2, 0, 6.3);
  g.fill();
  g.fillStyle = '#1a1814';
  for (let i = 0; i < 60; i++) {
    g.save();
    g.translate(w / 2, w / 2);
    g.rotate((i / 60) * 6.2832);
    if (i % 5 === 0) g.fillRect(-3, -w * 0.46, 6, w * 0.09);
    else g.fillRect(-1, -w * 0.46, 2, w * 0.04);
    g.restore();
  }
  g.font = `900 ${w * 0.13}px ${F_GOTHIC}`;
  g.textAlign = 'center';
  [[12, 0, -1], [3, 1, 0], [6, 0, 1], [9, -1, 0]].forEach(([n, x, y]) => g.fillText(String(n), w / 2 + x * w * 0.29, w / 2 + y * w * 0.29 + 2));
  g.textAlign = 'left';
}

export function paintTimetable(g, w, h) {
  const r = mulberry(77);
  g.fillStyle = '#ebe6d6';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#17325e';
  g.fillRect(0, 0, w, 50);
  g.fillStyle = '#f4f0e2';
  g.font = `900 28px ${F_GOTHIC}`;
  g.fillText('時 刻 表', 20, 27);
  g.strokeStyle = 'rgba(30,30,40,0.5)';
  g.lineWidth = 1.5;
  const rows = 9;
  const rh = (h - 70) / rows;
  for (let i = 0; i <= rows; i++) { g.beginPath(); g.moveTo(16, 60 + i * rh); g.lineTo(w - 16, 60 + i * rh); g.stroke(); }
  for (const x of [16, 76, w / 2, w / 2 + 60, w - 16]) { g.beginPath(); g.moveTo(x, 60); g.lineTo(x, h - 10); g.stroke(); }
  g.font = `400 20px ${F_DOT}`;
  for (let i = 0; i < rows; i++) {
    for (const [x0, base] of [[16, 5], [w / 2, 14]]) {
      g.fillStyle = '#c8372c';
      g.fillText(String(base + i).padStart(2, ' '), x0 + 14, 60 + rh * (i + 0.55));
      g.fillStyle = '#1c1a16';
      const n = 1 + ((r() * 3) | 0);
      for (let k = 0; k < n; k++) g.fillText(String((r() * 60) | 0).padStart(2, '0'), x0 + 76 + k * 46, 60 + rh * (i + 0.55));
    }
  }
}

// 塗装のはげた鉄板。下とふちから錆が上がってきている
export function paintMetal(base, seed = 1) {
  const t = paint(512, 512, (g, w, h) => {
    const r = mulberry(seed);
    g.fillStyle = shade(base, 1);
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {   // 刷毛目と色むら
      g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${0.015 + r() * 0.035})` : `rgba(0,0,0,${0.02 + r() * 0.05})`;
      g.fillRect(r() * w, 0, 2 + r() * 26, h);
    }
    const blot = (x, y, rad, rgb, a) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${rgb},${a})`);
      gr.addColorStop(0.6, `rgba(${rgb},${a * 0.5})`);
      gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    };
    for (let i = 0; i < 70; i++) {   // 錆：下ほど多い
      const y = h * (1 - r() * r() * 0.9);
      blot(r() * w, y, 8 + r() * 44, `${110 + r() * 50},${52 + r() * 28},${18 + r() * 10}`, 0.35 + r() * 0.45);
    }
    for (let i = 0; i < 26; i++) blot(r() < 0.5 ? r() * 26 : w - r() * 26, r() * h, 10 + r() * 30, '96,48,20', 0.5);
    for (let i = 0; i < 40; i++) {   // 錆の流れ
      const x = r() * w;
      const y = r() * h * 0.8;
      const len = 30 + r() * 160;
      const gr = g.createLinearGradient(0, y, 0, y + len);
      gr.addColorStop(0, `rgba(120,60,22,${0.2 + r() * 0.35})`);
      gr.addColorStop(1, 'rgba(120,60,22,0)');
      g.fillStyle = gr;
      g.fillRect(x, y, 2 + r() * 7, len);
    }
    for (let i = 0; i < 120; i++) {  // 欠け
      const x = r() * w;
      const y = r() * h;
      const s = 1 + r() * 5;
      g.fillStyle = 'rgba(52,30,16,0.75)';
      g.fillRect(x, y, s * (1 + r() * 2), s);
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(x, y - 1, s * (1 + r()), 1);
    }
    const edge = g.createRadialGradient(w / 2, h / 2, w * 0.36, w / 2, h / 2, w * 0.74);
    edge.addColorStop(0, 'rgba(20,16,10,0)');
    edge.addColorStop(1, 'rgba(20,16,10,0.55)');
    g.fillStyle = edge;
    g.fillRect(0, 0, w, h);
  });
  return t;
}

// ───────────────────────── トランクに貼ってあるもの、入っているもの

const seedOf = (trip) => trip.seed ?? trip.name.length * 97 + (trip.date || '').length * 13 + trip.name.charCodeAt(0);

function shapePath(g, kind, cx, cy, r) {
  g.beginPath();
  if (kind === 'circle') g.arc(cx, cy, r, 0, Math.PI * 2);
  else if (kind === 'oval') g.ellipse(cx, cy, r, r * 0.76, 0, 0, Math.PI * 2);
  else if (kind === 'shield') {
    g.moveTo(cx - r * 0.84, cy - r * 0.92);
    g.lineTo(cx + r * 0.84, cy - r * 0.92);
    g.lineTo(cx + r * 0.84, cy + r * 0.2);
    g.quadraticCurveTo(cx + r * 0.8, cy + r * 0.82, cx, cy + r);
    g.quadraticCurveTo(cx - r * 0.8, cy + r * 0.82, cx - r * 0.84, cy + r * 0.2);
    g.closePath();
  } else if (kind === 'hex') {
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + (i * Math.PI) / 3;
      g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    g.closePath();
  } else g.roundRect(cx - r * 0.94, cy - r * 0.74, r * 1.88, r * 1.48, r * 0.12);
}
export const STICKER_SHAPES = ['circle', 'rect', 'shield', 'oval', 'hex'];

// 旅先のステッカー。写真があればそれを、無ければ旅先の絵を、形に切り抜いて貼る
export function paintSticker(g, w, h, trip, img, kind) {
  g.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h / 2;
  const r = w * 0.47;
  g.fillStyle = '#f4ecda';
  shapePath(g, kind, cx, cy, r);
  g.fill();
  g.save();
  shapePath(g, kind, cx, cy, r * 0.925);
  g.clip();
  if (img) cover(g, img, 0, 0, w, h);
  else (ART[trip.scenery] || ART.field)(g, w, h, mulberry(seedOf(trip)));
  // 地名の帯
  const by = cy + r * (kind === 'rect' || kind === 'oval' ? 0.2 : 0.26);
  const bh = r * 0.4;
  g.fillStyle = '#f4ecda';
  g.fillRect(0, by, w, bh);
  g.fillStyle = '#c23b2a';
  g.fillRect(0, by + bh, w, r * 0.045);
  g.fillRect(0, by - r * 0.045, w, r * 0.045);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#1a2440';
  fit(g, trip.name, r * 1.25, bh * 0.74, F_GOTHIC, 900);
  g.fillText(trip.name, cx, by + bh * 0.54);
  if (trip.date) {
    g.font = `400 ${r * 0.13}px ${F_DOT}`;
    const tw = g.measureText(trip.date).width + r * 0.14;
    g.fillStyle = 'rgba(16,22,44,0.82)';
    g.beginPath();
    g.roundRect(cx - tw / 2, cy - r * 0.7, tw, r * 0.2, r * 0.1);
    g.fill();
    g.fillStyle = '#f4ecda';
    g.fillText(trip.date, cx, cy - r * 0.59);
  }
  // 擦れ
  const rr = mulberry(seedOf(trip) + 5);
  g.strokeStyle = 'rgba(244,236,218,0.35)';
  for (let i = 0; i < 26; i++) {
    g.lineWidth = 0.6 + rr() * 1.6;
    const x = rr() * w;
    const y = rr() * h;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rr() - 0.5) * 60, y + (rr() - 0.5) * 16);
    g.stroke();
  }
  g.restore();
  g.textAlign = 'left';
}

// 文字のない、飾りのステッカー
export function paintDeco(g, s, kind) {
  g.clearRect(0, 0, s, s);
  const c = s / 2;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (kind === 'plane') {
    g.fillStyle = '#f4ecda';
    g.beginPath(); g.arc(c, c, s * 0.47, 0, 6.3); g.fill();
    g.fillStyle = '#c23b2a';
    g.beginPath(); g.arc(c, c, s * 0.42, 0, 6.3); g.fill();
    g.save();
    g.translate(c, c);
    g.rotate(-0.6);
    g.fillStyle = '#f4ecda';
    g.beginPath();   // 飛行機
    g.moveTo(s * 0.3, 0); g.lineTo(s * 0.06, -s * 0.045); g.lineTo(-s * 0.06, -s * 0.28); g.lineTo(-s * 0.13, -s * 0.28);
    g.lineTo(-s * 0.07, -s * 0.045); g.lineTo(-s * 0.22, -s * 0.035); g.lineTo(-s * 0.28, -s * 0.12); g.lineTo(-s * 0.32, -s * 0.12);
    g.lineTo(-s * 0.29, 0); g.lineTo(-s * 0.32, s * 0.12); g.lineTo(-s * 0.28, s * 0.12); g.lineTo(-s * 0.22, s * 0.035);
    g.lineTo(-s * 0.07, s * 0.045); g.lineTo(-s * 0.13, s * 0.28); g.lineTo(-s * 0.06, s * 0.28); g.lineTo(s * 0.06, s * 0.045);
    g.closePath(); g.fill();
    g.restore();
  } else if (kind === 'air') {
    g.save();
    g.translate(c, c);
    g.beginPath(); g.roundRect(-s * 0.46, -s * 0.24, s * 0.92, s * 0.48, s * 0.04); g.clip();
    g.fillStyle = '#f4ecda'; g.fillRect(-s, -s, s * 2, s * 2);
    for (let i = -12; i < 12; i++) {
      g.fillStyle = i % 2 ? '#c23b2a' : '#24427c';
      g.beginPath();
      g.moveTo(i * s * 0.1, -s * 0.24); g.lineTo(i * s * 0.1 + s * 0.05, -s * 0.24); g.lineTo(i * s * 0.1 - s * 0.19, s * 0.24); g.lineTo(i * s * 0.1 - s * 0.24, s * 0.24);
      g.fill();
    }
    g.fillStyle = '#f4ecda'; g.fillRect(-s * 0.39, -s * 0.17, s * 0.78, s * 0.34);
    g.fillStyle = '#24427c';
    g.font = `900 ${s * 0.15}px ${F_GOTHIC}`;
    g.fillText('AIR MAIL', 0, s * 0.01);
    g.restore();
  } else if (kind === 'star') {
    g.fillStyle = '#f4ecda';
    g.beginPath(); g.arc(c, c, s * 0.47, 0, 6.3); g.fill();
    g.fillStyle = '#1a2440';
    g.beginPath(); g.arc(c, c, s * 0.42, 0, 6.3); g.fill();
    g.fillStyle = '#f2c14e';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? s * 0.13 : s * 0.31;
      g[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * rr, c + Math.sin(a) * rr);
    }
    g.closePath(); g.fill();
  } else {   // 天地無用
    g.fillStyle = '#f4ecda';
    g.beginPath(); g.roundRect(s * 0.08, s * 0.16, s * 0.84, s * 0.68, s * 0.04); g.fill();
    g.strokeStyle = '#c23b2a'; g.lineWidth = s * 0.025;
    g.strokeRect(s * 0.13, s * 0.21, s * 0.74, s * 0.58);
    g.fillStyle = '#c23b2a';
    for (const x of [0.33, 0.67]) {
      g.beginPath();
      g.moveTo(s * x, s * 0.28); g.lineTo(s * (x + 0.11), s * 0.45); g.lineTo(s * (x + 0.04), s * 0.45); g.lineTo(s * (x + 0.04), s * 0.62);
      g.lineTo(s * (x - 0.04), s * 0.62); g.lineTo(s * (x - 0.04), s * 0.45); g.lineTo(s * (x - 0.11), s * 0.45);
      g.closePath(); g.fill();
    }
    g.fillRect(s * 0.2, s * 0.68, s * 0.6, s * 0.035);
  }
  g.textAlign = 'left';
}

// 荷札。名前と宛先が手書きしてある
export function paintTag(g, w, h, owner, contact) {
  g.fillStyle = '#e2cfa4';
  g.fillRect(0, 0, w, h);
  const r = mulberry(8);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(120,90,40,${0.02 + r() * 0.05})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 3, 1);
  }
  g.strokeStyle = '#b5362a';
  g.lineWidth = w * 0.02;
  g.strokeRect(w * 0.07, h * 0.2, w * 0.86, h * 0.75);
  g.fillStyle = '#b5362a';
  g.beginPath(); g.arc(w / 2, h * 0.1, w * 0.1, 0, 6.3); g.fill();
  g.fillStyle = '#17120c';
  g.beginPath(); g.arc(w / 2, h * 0.1, w * 0.045, 0, 6.3); g.fill();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#b5362a';
  g.font = `400 ${w * 0.075}px ${F_DOT}`;
  g.fillText('NAME', w / 2, h * 0.29);
  g.fillText('MAIL', w / 2, h * 0.62);
  g.fillStyle = '#2a2a3a';
  if (owner.kana) {
    fit(g, owner.kana, w * 0.72, w * 0.2, F_HAND, 400);
    g.fillText(owner.kana, w / 2, h * 0.39);
    fit(g, owner.name, w * 0.74, w * 0.095, F_HAND, 400);
    g.fillText(owner.name, w / 2, h * 0.49);
  } else {
    fit(g, owner.name, w * 0.72, w * 0.2, F_HAND, 400);
    g.fillText(owner.name, w / 2, h * 0.43);
  }
  g.strokeStyle = 'rgba(60,50,40,0.4)';
  g.lineWidth = 2;
  for (const y of [0.545, 0.78, 0.88]) { g.beginPath(); g.moveTo(w * 0.14, h * y); g.lineTo(w * 0.86, h * y); g.stroke(); }
  // 長いアドレスは @ で折る
  const [a, b] = contact.mail.split('@');
  fit(g, `${a}@`, w * 0.72, w * 0.105, F_HAND, 400);
  g.fillText(b ? `${a}@` : a, w / 2, h * 0.725);
  if (b) { fit(g, b, w * 0.72, w * 0.105, F_HAND, 400); g.fillText(b, w / 2, h * 0.83); }
  g.textAlign = 'left';
}

// ふたの裏にテープで留めた写真
export function paintPolaroid(g, w, h, trip, img) {
  g.fillStyle = '#f3efe6';
  g.fillRect(0, 0, w, h);
  const m = w * 0.07;
  g.save();
  g.beginPath(); g.rect(m, m, w - m * 2, w - m * 2); g.clip();
  g.translate(m, m);
  if (img) cover(g, img, 0, 0, w - m * 2, w - m * 2);
  else (ART[trip.scenery] || ART.field)(g, w - m * 2, w - m * 2, mulberry(seedOf(trip)));
  g.restore();
  g.fillStyle = '#3a3a48';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fit(g, trip.name, w * 0.8, (h - w) * 0.62, F_HAND, 400);
  g.fillText(trip.name, w / 2, w + (h - w) * 0.42);
  g.textAlign = 'left';
}

// 切符や封筒など、ポケットから覗く紙もの
export function paintPaper(g, w, h, kind) {
  if (kind === 'mail') {
    g.fillStyle = '#f1e9d6';
    g.fillRect(0, 0, w, h);
    const s = w / 16;
    for (let i = -2; i < 40; i++) {
      g.fillStyle = i % 2 ? '#c23b2a' : '#24427c';
      for (const y of [0, h - s * 0.8]) {
        g.beginPath(); g.moveTo(i * s, y); g.lineTo(i * s + s * 0.6, y); g.lineTo(i * s + s * 0.2, y + s * 0.8); g.lineTo(i * s - s * 0.4, y + s * 0.8); g.fill();
      }
    }
    g.fillStyle = '#b5362a';
    g.fillRect(w * 0.76, h * 0.2, w * 0.16, h * 0.3);
    g.strokeStyle = 'rgba(40,40,60,0.5)';
    g.lineWidth = 3;
    for (const y of [0.5, 0.62, 0.74]) { g.beginPath(); g.moveTo(w * 0.16, h * y); g.lineTo(w * 0.6, h * y); g.stroke(); }
    return;
  }
  g.fillStyle = kind === 'ticket2' ? '#f0d9a0' : '#eee6d2';
  g.fillRect(0, 0, w, h);
  g.fillStyle = kind === 'ticket2' ? '#2c6a5e' : '#24427c';
  g.fillRect(0, 0, w, h * 0.22);
  g.fillStyle = 'rgba(30,30,50,0.75)';
  for (let i = 0; i < 5; i++) g.fillRect(w * 0.1, h * (0.32 + i * 0.1), w * (0.3 + ((i * 37) % 40) / 100), h * 0.035);
  for (let i = 0; i < 26; i++) g.fillRect(w * 0.12 + i * w * 0.028, h * 0.84, w * (i % 3 ? 0.008 : 0.016), h * 0.1);
  g.strokeStyle = 'rgba(30,30,50,0.4)';
  g.setLineDash([6, 6]);
  g.beginPath(); g.moveTo(w * 0.78, 0); g.lineTo(w * 0.78, h); g.stroke();
  g.setLineDash([]);
}

// 部屋ごとの壁紙。四隅を暗くして、小さな部屋の奥行きを出す
export function paintLining(g, w, h, kind, plain = false) {
  const r = mulberry(kind.length * 31);
  if (kind === 'theater') {
    g.fillStyle = '#13222f';
    g.fillRect(0, 0, w, h);
    // 布張りの壁板と、金の細い枠
    for (let x = 6; x < w; x += 92) {
      g.fillStyle = 'rgba(255,255,255,0.035)';
      g.fillRect(x, h * 0.07, 80, h * 0.66);
      g.strokeStyle = 'rgba(214,170,90,0.3)';
      g.lineWidth = 2;
      g.strokeRect(x + 6, h * 0.07 + 6, 68, h * 0.66 - 12);
    }
    g.fillStyle = '#0c1720';
    g.fillRect(0, h * 0.78, w, h * 0.22);
    g.fillStyle = 'rgba(214,170,90,0.55)';
    g.fillRect(0, h * 0.775, w, 3);
  } else if (kind === 'workshop') {
    g.fillStyle = '#2c4a52';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(10,20,26,0.55)';
    for (let y = 14; y < h; y += 22) for (let x = 14; x < w; x += 22) { g.beginPath(); g.arc(x, y, 2.6, 0, 6.3); g.fill(); }
    // 壁に掛けた道具の影絵
    g.strokeStyle = '#d7c9a4';
    g.fillStyle = '#d7c9a4';
    g.lineCap = 'round';
    const tool = (x, y, k) => {
      g.save(); g.translate(x, y);
      if (k === 0) { g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 78); g.stroke(); g.lineWidth = 7; g.beginPath(); g.arc(0, -12, 13, 0.9, 5.4); g.stroke(); }
      else if (k === 1) { g.lineWidth = 7; g.beginPath(); g.moveTo(0, 8); g.lineTo(0, 84); g.stroke(); g.fillRect(-22, -12, 44, 22); }
      else if (k === 2) { g.lineWidth = 6; g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, 62); g.moveTo(6, 0); g.lineTo(0, 62); g.stroke(); g.beginPath(); g.arc(-8, -8, 8, 0, 6.3); g.arc(8, -8, 8, 0, 6.3); g.stroke(); }
      else { g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 50); g.stroke(); g.fillRect(-5, 50, 10, 34); }
      g.restore();
    };
    if (!plain) [0, 1, 2, 3, 0, 3].forEach((k, i) => tool(w * (0.07 + i * 0.052), h * 0.22 + (i % 2) * 8, k));
  } else if (kind === 'study') {
    // トランクの外皮と同じ深い青緑に、真鍮色の細い筋
    g.fillStyle = '#2b5b58';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      g.fillStyle = 'rgba(8,30,32,0.26)';
      g.fillRect(x, 0, 14, h);
      g.fillStyle = 'rgba(222,178,96,0.3)';
      g.fillRect(x + 20, 0, 2, h);
    }
    g.fillStyle = '#5a3a22';
    g.fillRect(0, h * 0.7, w, h * 0.3);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = 0; x < w; x += 64) g.fillRect(x, h * 0.7, 3, h * 0.3);
    g.fillStyle = '#3c2616';
    g.fillRect(0, h * 0.69, w, h * 0.03);
  } else if (kind === 'loft') {
    g.fillStyle = '#34446a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,230,170,0.5)';
    for (let i = 0; i < 150; i++) {
      const x = r() * w;
      const y = r() * h;
      const s = 1 + r() * 2.4;
      g.beginPath(); g.arc(x, y, s, 0, 6.3); g.fill();
    }
    g.strokeStyle = 'rgba(255,230,170,0.5)';
    g.lineWidth = 3;
    if (!plain) { g.beginPath(); g.arc(w * 0.16, h * 0.32, 26, 0.6, 3.9); g.stroke(); }
  } else {   // ふたの裏：菱形にキルティングした布
    g.fillStyle = '#d9c7a2';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(110,80,40,0.28)';
    g.lineWidth = 2;
    const s = 46;
    for (let i = -h; i < w + h; i += s) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i - h, h); g.stroke();
    }
    g.fillStyle = 'rgba(120,80,40,0.5)';
    for (let y = 0; y <= h; y += s / 2) for (let x = (y / (s / 2)) % 2 ? s / 2 : 0; x <= w; x += s) { g.beginPath(); g.arc(x, y, 3, 0, 6.3); g.fill(); }
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(0,0,0,${0.015 + r() * 0.03})`;
    g.fillRect(r() * w, r() * h, 30 + r() * 120, 20 + r() * 80);
  }
  // 四隅と天井ぎわの陰
  const v = g.createRadialGradient(w / 2, h * 0.55, h * 0.3, w / 2, h * 0.55, w * 0.62);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.5)');
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  const top = g.createLinearGradient(0, 0, 0, h * 0.3);
  top.addColorStop(0, 'rgba(0,0,0,0.42)');
  top.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = top;
  g.fillRect(0, 0, w, h * 0.3);
  const bot = g.createLinearGradient(0, h, 0, h * 0.86);
  bot.addColorStop(0, 'rgba(0,0,0,0.4)');
  bot.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = bot;
  g.fillRect(0, h * 0.86, w, h * 0.14);
}
