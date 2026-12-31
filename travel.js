// 旅の記録。ふたの裏の、日本地図（行ったところにピン）、お気に入りの一枚、日本の旅券（行った国のスタンプ）。

import * as THREE from 'three';
import { add, mat, boxG, flatG, board, fit, mulberry, F_GOTHIC, F_DOT, F_HAND } from './kit.js';
import { paintPolaroid } from './art.js';
import { PI, v3, rod, tube, ballG, plate, extrude } from './parts.js';
import { panelG, bendG, corner } from './forms.js';
import { PREFS } from './japan.js';

const SERIF = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif';
const sm = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const toward = (v, goal, step) => (v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step));

// ───────────────────────── 日本地図

const MW = 1.08;
const MH = 0.72;
const BOX = { x: 0.812, y: 0.03, w: 0.226, h: 0.172 };   // 沖縄と奄美は、右下の枠の中に置く
// 緯度・経度 → 地図の上の位置（左下が 0）
const at = (lat, lon) => (lat < 30
  ? [0.825 + (lon - 122.9) * 0.0269, 0.037 + (lat - 24) * 0.034]
  : [0.16 + (lon - 128.55) * 0.0336, 0.03 + (lat - 30.1) * 0.0424]);

// 輪郭をほどく
const LAND = PREFS.map(([name, , , , rings]) => ({
  name,
  rings: rings.map((r) => {
    let x = 0;
    let y = 0;
    const out = [];
    for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; out.push([y / 100, x / 100]); }
    return out;
  }).filter((r) => r[0][0] >= 30 || (r[0][0] < 28.8 && r[0][1] < 130.6)),
}));

// 書いてある行き先を、場所に直す。都道府県の名前か、県庁のある町の名前ならそのまま。ほかの町は { name, at: [緯度, 経度] }
export function placesOf(list) {
  const out = [];
  for (const e of list || []) {
    if (e && typeof e === 'object') { if (e.at) out.push({ name: e.name || '', lat: e.at[0], lon: e.at[1] }); continue; }
    const s = String(e).trim();
    const p = PREFS.find(([n, c]) => s === n || s === c || s === `${c}市` || [`${n}県`, `${n}府`, `${n}都`].includes(s));
    if (p) out.push({ name: s, lat: p[2], lon: p[3], pref: p[0] });
    else console.warn(`行き先「${s}」の場所が分かりません。{ name: '${s}', at: [緯度, 経度] } と書いてください`);
  }
  return out.filter((p, i) => out.findIndex((q) => Math.hypot(q.lat - p.lat, q.lon - p.lon) < 0.03) === i);   // 同じ場所は一度だけ
}
// ピンの頭の大きさ。数が増えたら小さくする
const headOf = (n) => (n > 24 ? 0.0056 : n > 9 ? 0.0068 : 0.0098);

function paintJapan(g, w, h, places) {
  const S = w / MW;
  const X = (lat, lon) => { const [x, y] = at(lat, lon); return [x * S, h - y * S]; };
  const r = mulberry(11);
  // 日に焼けた紙
  g.fillStyle = '#e6d6b4';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const x = r() * w;
    const y = r() * h;
    const rad = (0.04 + r() * 0.12) * w;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${r() < 0.5 ? '150,110,60' : '255,246,220'},${0.05 + r() * 0.08})`);
    gr.addColorStop(1, 'rgba(150,110,60,0)');
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // 緯線と経線
  g.strokeStyle = 'rgba(70,90,110,0.2)';
  g.lineWidth = w * 0.0009;
  g.beginPath();
  for (let lon = 124; lon < 158; lon += 2) { const x = X(35, lon)[0]; if (x > 0 && x < w) { g.moveTo(x, 0); g.lineTo(x, h); } }
  for (let lat = 30; lat < 48; lat += 2) { const y = X(lat, 135)[1]; g.moveTo(0, y); g.lineTo(w, y); }
  g.stroke();
  // 沖縄の枠
  g.fillStyle = 'rgba(240,228,200,0.75)';
  g.fillRect(BOX.x * S, h - (BOX.y + BOX.h) * S, BOX.w * S, BOX.h * S);

  const shapes = LAND.map((p) => {
    const path = new Path2D();
    for (const ring of p.rings) { ring.forEach(([la, lo], i) => path[i ? 'lineTo' : 'moveTo'](...X(la, lo))); path.closePath(); }
    return { name: p.name, path, rings: p.rings };
  });
  // 行った都道府県
  const been = new Set();
  for (const p of places) {
    if (p.pref) { been.add(p.pref); continue; }
    const [x, y] = X(p.lat, p.lon);
    let hit = shapes.find((s) => g.isPointInPath(s.path, x, y));
    if (!hit) {   // 海ぎわの町は、いちばん近い岸のある県
      let best = 1e9;
      for (const s of shapes) for (const ring of s.rings) for (const [la, lo] of ring) {
        const d = (la - p.lat) ** 2 + ((lo - p.lon) * 0.8) ** 2;
        if (d < best) { best = d; hit = s; }
      }
    }
    been.add(hit.name);
  }
  g.lineJoin = 'round';
  // 岸のまわりの浅瀬
  for (const [lw, c] of [[0.022, 'rgba(110,150,160,0.16)'], [0.012, 'rgba(110,150,160,0.2)']]) {
    g.strokeStyle = c;
    g.lineWidth = w * lw;
    for (const s of shapes) g.stroke(s.path);
  }
  g.strokeStyle = '#5b5434';
  g.lineWidth = w * 0.0036;
  for (const s of shapes) g.stroke(s.path);
  for (const s of shapes) { g.fillStyle = been.has(s.name) ? '#cf8a5c' : '#bcc08e'; g.fill(s.path); }
  g.strokeStyle = 'rgba(80,74,44,0.5)';
  g.lineWidth = w * 0.0009;
  for (const s of shapes) g.stroke(s.path);
  // 琵琶湖
  g.beginPath();
  [[35.51, 136.12], [35.48, 136.2], [35.38, 136.27], [35.28, 136.24], [35.2, 136.1], [35.1, 135.99], [34.98, 135.9], [35.08, 135.91], [35.17, 135.95], [35.28, 136.02], [35.4, 136.04]].forEach(([la, lo], i) => g[i ? 'lineTo' : 'moveTo'](...X(la, lo)));
  g.closePath();
  g.fillStyle = '#a9b9b4';
  g.fill();
  g.strokeStyle = 'rgba(80,74,44,0.6)';
  g.stroke();
  g.strokeStyle = 'rgba(90,70,40,0.6)';
  g.lineWidth = w * 0.0018;
  g.strokeRect(BOX.x * S, h - (BOX.y + BOX.h) * S, BOX.w * S, BOX.h * S);

  // 地名は、ピンの横に手書き。ほかのピンや地名と重ならない所を、近い順に探す。どうしても空かなければ書かない
  const many = places.length > 9;
  const size = w * (many ? 0.0152 : 0.0215);
  const gap = (headOf(places.length) / MW) * w * 1.25 + size * 0.18;
  g.font = `400 ${size}px ${F_HAND}`;
  g.textBaseline = 'middle';
  const dots = places.map((p) => { const [x, y] = X(p.lat, p.lon); const q = gap * 0.8; return [x - q, y - q * 1.3, x + q, y + q * 0.8]; });
  const used = [];
  const over = (b, u) => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1];
  places.forEach((p, i) => {
    const [x, y] = X(p.lat, p.lon);
    const tw = g.measureText(p.name).width;
    let box = null;
    for (const far of [0, 0.7, 1.4, 2.2, 3]) {
      const d = gap + far * size;
      for (const a of [0, 180, 90, -90, 40, -40, 140, -140, 65, 115, -65, -115]) {
        const c = Math.cos((a * PI) / 180);
        const e = Math.sin((a * PI) / 180);
        const cx = x + c * (d + tw / 2);
        const cy = y + e * (d + size * 0.55);
        const b = [cx - tw / 2, cy - size * 0.55, cx + tw / 2, cy + size * 0.55];
        if (used.some((u) => over(b, u)) || dots.some((u, k) => k !== i && over(b, u))) continue;
        box = b;
        break;
      }
      if (box) break;
    }
    if (!box) return;
    used.push(box);
    const ty = (box[1] + box[3]) / 2;
    const mx = Math.min(box[2], Math.max(box[0], x));
    if (Math.hypot(mx - x, ty - y) > gap + size * 1.1) {   // 離れた地名には、細い引き出し線
      g.strokeStyle = 'rgba(51,40,26,0.6)';
      g.lineWidth = size * 0.05;
      g.beginPath(); g.moveTo(x, y); g.lineTo(mx, ty + (ty < y ? 1 : -1) * size * 0.45); g.stroke();
    }
    g.lineWidth = size * 0.28;
    g.strokeStyle = 'rgba(244,234,208,0.85)';
    g.strokeText(p.name, box[0], ty);
    g.fillStyle = '#33281a';
    g.fillText(p.name, box[0], ty);
  });

  // 方位
  g.save();
  g.translate(w * 0.655, h * 0.84);
  g.strokeStyle = '#5a4a30';
  g.fillStyle = '#5a4a30';
  g.lineWidth = w * 0.0016;
  const cr = w * 0.026;
  g.beginPath(); g.arc(0, 0, cr, 0, 6.3); g.stroke();
  for (let i = 0; i < 4; i++) {
    g.beginPath(); g.moveTo(0, -cr * 1.4); g.lineTo(cr * 0.2, 0); g.lineTo(-cr * 0.2, 0); g.closePath();
    g[i === 0 ? 'fill' : 'stroke']();
    g.rotate(PI / 2);
  }
  g.restore();
  g.strokeStyle = 'rgba(90,70,40,0.6)';
  g.lineWidth = w * 0.005;
  g.strokeRect(w * 0.009, w * 0.009, w * 0.982, h - w * 0.018);
}

// ───────────────────────── 旅券の絵

// 表紙：えんじの布に、金の箔押し
function paintCover(g, w, h) {
  g.fillStyle = '#641c28';
  g.fillRect(0, 0, w, h);
  const r = mulberry(4);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,220,210' : '0,0,0'},${0.02 + r() * 0.05})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
  const gold = '#dcb868';
  g.fillStyle = gold;
  g.strokeStyle = gold;
  g.textAlign = 'center';
  const spaced = (t, y, size, gap, weight = 700) => {
    g.font = `${weight} ${size}px ${SERIF}`;
    const ch = [...t];
    ch.forEach((c, i) => g.fillText(c, w / 2 + (i - (ch.length - 1) / 2) * gap, y));
  };
  spaced('日本国旅券', h * 0.155, w * 0.105, w * 0.135);
  // 十六弁の菊
  g.save();
  g.translate(w / 2, h * 0.45);
  const R = w * 0.215;
  for (const [n, off, k] of [[16, PI / 16, 1], [16, 0, 0.955]]) {
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate((i / n) * PI * 2 + off);
      const hw = Math.tan(PI / 16) * R * 0.83 * k;
      g.beginPath();
      g.moveTo(0, -R * 0.12);
      g.lineTo(-hw, -R * 0.83 * k);
      g.arc(0, -R * 0.83 * k, hw, PI, 0);
      g.closePath();
      g.fillStyle = gold;
      g.fill();
      g.strokeStyle = '#641c28';
      g.lineWidth = w * 0.0065;
      g.stroke();
      g.restore();
    }
  }
  g.beginPath(); g.arc(0, 0, R * 0.17, 0, 6.3); g.fillStyle = gold; g.fill(); g.stroke();
  g.restore();
  g.fillStyle = gold;
  g.strokeStyle = gold;
  spaced('JAPAN', h * 0.705, w * 0.085, w * 0.105);
  spaced('PASSPORT', h * 0.785, w * 0.085, w * 0.092);
  // IC 旅券のしるし
  g.lineWidth = w * 0.011;
  const cy = h * 0.895;
  g.strokeRect(w * 0.435, cy - w * 0.038, w * 0.13, w * 0.076);
  g.beginPath(); g.arc(w / 2, cy, w * 0.02, 0, 6.3); g.stroke();
  g.beginPath(); g.moveTo(w * 0.435, cy); g.lineTo(w * 0.48, cy); g.moveTo(w * 0.52, cy); g.lineTo(w * 0.565, cy); g.stroke();
  const e = g.createLinearGradient(0, 0, w * 0.09, 0);
  e.addColorStop(0, 'rgba(0,0,0,0.45)');
  e.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = e;
  g.fillRect(0, 0, w * 0.09, h);
}

// 入国のスタンプ。かすれたインクで、国ごとに形と色が違う
const INKS = ['#21407f', '#a3302a', '#2c6b4d', '#5b3a7c', '#30303c', '#955a1c'];
function stamp(g, x, y, size, c, i) {
  const W = Math.round(size * 1.5);
  const H = Math.round(size * 1.2);
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const s = cv.getContext('2d');
  s.translate(W / 2, H / 2);
  s.fillStyle = s.strokeStyle = INKS[(i * 5 + 0) % INKS.length];
  s.textAlign = 'center';
  s.textBaseline = 'middle';
  s.lineJoin = 'round';
  const kind = i % 5;
  const frame = (k) => {
    const a = size * 0.66 * k;
    const b = size * 0.42 * k;
    s.beginPath();
    if (kind === 0) s.roundRect(-a, -b, a * 2, b * 2, size * 0.07);
    else if (kind === 1) s.arc(0, 0, size * 0.52 * k, 0, 6.3);
    else if (kind === 2) [[-a, 0], [-a * 0.68, -b * 1.1], [a * 0.68, -b * 1.1], [a, 0], [a * 0.68, b * 1.1], [-a * 0.68, b * 1.1]].forEach((p, n) => s[n ? 'lineTo' : 'moveTo'](...p));
    else if (kind === 3) s.ellipse(0, 0, a, b * 1.12, 0, 0, 6.3);
    else { const q = size * 0.13; [[-a + q, -b], [a - q, -b], [a, -b + q], [a, b - q], [a - q, b], [-a + q, b], [-a, b - q], [-a, -b + q]].forEach((p, n) => s[n ? 'lineTo' : 'moveTo'](...p)); }
    s.closePath();
  };
  s.lineWidth = size * 0.028;
  frame(1); s.stroke();
  s.lineWidth = size * 0.011;
  frame(0.91); s.stroke();
  const mw = size * (kind === 1 ? 0.78 : 0.94);
  fit(s, c.en || c.name, mw, size * 0.2, F_GOTHIC, 900);
  s.fillText(c.en || c.name, 0, -size * 0.1);
  fit(s, c.name, mw * 0.6, size * 0.115, F_GOTHIC, 900);
  s.fillText(c.name, 0, -size * 0.27);
  // 日付
  s.fillRect(-mw * 0.42, size * 0.028, mw * 0.84, size * 0.012);
  s.fillRect(-mw * 0.42, size * 0.185, mw * 0.84, size * 0.012);
  fit(s, c.date || '', mw * 0.8, size * 0.135, F_DOT, 400);
  s.fillText(c.date || '', 0, size * 0.112);
  // 町と、着陸する飛行機
  fit(s, c.city || '', mw * 0.5, size * 0.09, F_GOTHIC, 900);
  const cw = c.city ? s.measureText(c.city).width : 0;
  s.fillText(c.city || '', size * 0.07, size * 0.275);
  s.save();
  s.translate(-cw / 2 - size * 0.02, size * 0.272);
  s.rotate(0.35);
  s.scale(size * 0.055, size * 0.055);
  s.beginPath();
  [[1.1, 0], [0.8, -0.16], [0.25, -0.16], [-0.35, -0.95], [-0.6, -0.95], [-0.25, -0.16], [-0.75, -0.13], [-1, -0.45], [-1.15, -0.45], [-1, 0], [-1.15, 0.45], [-1, 0.45], [-0.75, 0.13], [-0.25, 0.16], [-0.6, 0.95], [-0.35, 0.95], [0.25, 0.16], [0.8, 0.16]].forEach((p, n) => s[n ? 'lineTo' : 'moveTo'](...p));
  s.closePath();
  s.fill();
  s.restore();
  // かすれ
  const r = mulberry(70 + i * 13);
  s.globalCompositeOperation = 'destination-out';
  // 押し方のむら：片側のインクがうすい
  const a0 = r() * 6.28;
  const fade = s.createLinearGradient(Math.cos(a0) * size * 0.6, Math.sin(a0) * size * 0.6, -Math.cos(a0) * size * 0.6, -Math.sin(a0) * size * 0.6);
  fade.addColorStop(0, 'rgba(0,0,0,0.55)');
  fade.addColorStop(0.45, 'rgba(0,0,0,0.08)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  s.fillStyle = fade;
  s.fillRect(-W / 2, -H / 2, W, H);
  s.fillStyle = '#000';
  for (let n = 0; n < 2600; n++) {
    s.globalAlpha = 0.2 + r() * 0.55;
    s.beginPath(); s.arc((r() - 0.5) * W, (r() - 0.5) * H, size * (0.001 + r() * r() * 0.007), 0, 6.3); s.fill();
  }
  g.save();
  g.translate(x, y);
  g.rotate((r() - 0.5) * 0.42);
  g.globalAlpha = 0.86;
  g.globalCompositeOperation = 'multiply';
  g.drawImage(cv, -W / 2, -H / 2);
  g.restore();
}

// 査証の頁：細かい地紋に、うすい富士
function paintVisa(g, w, h, left, list, from, no) {
  g.fillStyle = '#f8ecd6';
  g.fillRect(0, 0, w, h);
  g.lineWidth = w * 0.0011;
  for (const [c, n, amp, f, ph] of [['rgba(196,120,120,0.3)', 54, 0.016, 5, 0], ['rgba(90,140,150,0.26)', 54, 0.02, 4, 1.7]]) {
    g.strokeStyle = c;
    g.beginPath();
    for (let k = -2; k < n + 2; k++) {
      for (let i = 0; i <= 60; i++) {
        const x = (i / 60) * w;
        const y = (k / n) * h + Math.sin((i / 60) * f * PI + ph + k * 0.24) * amp * h;
        g[i ? 'lineTo' : 'moveTo'](x, y);
      }
    }
    g.stroke();
  }
  // 富士は、見開きのまんなかにまたがる
  g.save();
  g.translate(left ? w : 0, h * 0.74);
  g.beginPath();
  const S = w * 0.95;
  g.moveTo(-S, 0);
  g.bezierCurveTo(-S * 0.5, -S * 0.1, -S * 0.26, -S * 0.36, -S * 0.12, -S * 0.52);
  g.lineTo(-S * 0.05, -S * 0.505); g.lineTo(S * 0.02, -S * 0.525); g.lineTo(S * 0.08, -S * 0.5); g.lineTo(S * 0.13, -S * 0.515);
  g.bezierCurveTo(S * 0.28, -S * 0.34, S * 0.5, -S * 0.1, S, 0);
  g.closePath();
  const m = g.createLinearGradient(0, -S * 0.52, 0, 0);
  m.addColorStop(0, 'rgba(120,140,170,0.26)');
  m.addColorStop(1, 'rgba(120,140,170,0)');
  g.fillStyle = m;
  g.fill();
  g.restore();
  g.fillStyle = 'rgba(110,50,55,0.8)';
  g.textAlign = 'center';
  g.font = `700 ${w * 0.036}px ${SERIF}`;
  g.fillText('査　証　　VISAS', w / 2, h * 0.052);
  g.textAlign = left ? 'left' : 'right';
  g.fillText(String(no), left ? w * 0.07 : w * 0.93, h * 0.955);
  g.textAlign = 'left';
  // スタンプ。少ないうちは大きく互い違いに、増えたら二列に詰める
  const m2 = list.length;
  const two = m2 > 3;
  const rows = two ? Math.ceil(m2 / 2) : Math.max(2, m2);
  const size = Math.min(two ? w * 0.355 : w * 0.5, (h * 0.8) / rows / 0.98);
  list.forEach((c, k) => {
    const row = two ? k >> 1 : k;
    const col = two ? k & 1 : (k + (left ? 0 : 1)) & 1;
    const x = two ? w * (0.27 + col * 0.46) : w * (0.41 + col * 0.18);
    const y = h * (0.1 + (0.82 * (row + 0.5)) / rows) + (two ? (col - 0.5) * h * 0.03 : 0);
    stamp(g, x, y, size, c, from + k);
  });
  // のどの影
  const gut = g.createLinearGradient(left ? w : 0, 0, left ? w * 0.78 : w * 0.22, 0);
  gut.addColorStop(0, 'rgba(70,46,32,0.4)');
  gut.addColorStop(0.35, 'rgba(70,46,32,0.1)');
  gut.addColorStop(1, 'rgba(70,46,32,0)');
  g.fillStyle = gut;
  g.fillRect(0, 0, w, h);
}

// ───────────────────────── 置く

export function buildTravel(ctx, page, P) {
  const { M, ticks, redraws, sheet, loadImg, anchor, hit, state, content, audio } = ctx;
  const sfx = (name) => { if (audio) audio.sfx(name); };

  // ── 日本地図。上下の桟に挟んで掛けてある
  const CX = 0.75;
  const CY = 1.5;
  const places = placesOf(content.visited);
  P.put(M.paper, boxG(MW + 0.01, MH + 0.01, 0.004), CX, CY, 0.0045);
  const mb = board(1944, 1296);
  const drawM = () => mb.draw((g, w, h) => paintJapan(g, w, h, places));
  drawM();
  redraws.push(drawM);
  const map = sheet(mb.t, MW, MH, { roughness: 0.9 });
  map.position.set(CX, CY, 0.0072);
  page.add(map);
  hit(map, 'map', 0, anchor(page, CX, CY, 0.02), 0.9);
  map.userData.fit = [1.2, 0.82];
  map.userData.nocard = true;
  for (const sy of [-1, 1]) {
    P.put(M.walnut, plate(1.13, 0.024, 0.014, 0.007, 0.004), CX, CY + sy * 0.366, 0.012);
    for (const sx of [-1, 1]) P.put(M.brass, ballG(0.011, 8), CX + sx * 0.57, CY + sy * 0.366, 0.012);
  }
  const onMap = (lat, lon) => { const [x, y] = at(lat, lon); return [CX - MW / 2 + x, CY - MH / 2 + y]; };
  const pin = (m, x, y, z0, r = 0.0098) => {
    P.put(M.steel, rod(v3(x, y, z0), v3(x, y + 0.003, z0 + 0.02), 0.0009, 0.0013, 5));
    P.put(m, ballG(r, 14), x, y + 0.004, z0 + 0.026);
  };
  for (const p of places) pin(M.red, ...onMap(p.lat, p.lon), 0.006, headOf(places.length));

  // ── 写真は、お気に入りの一か所だけ。そこのピンから赤い糸を引いて、海の上に留める
  const fav = content.favorite;
  const spot = fav && (places.find((p) => p.name === fav.place) || placesOf([fav.at ? { name: fav.place, at: fav.at } : fav.place])[0]);
  if (spot) {
    const [px, py] = onMap(spot.lat, spot.lon);
    const west = spot.lon < 138.4 || spot.lat > 41.2;   // 近いほうの海へ
    const x = CX - MW / 2 + (west ? 0.185 : 0.865);
    const y = CY - MH / 2 + (west ? 0.5 : 0.36);
    const rz = west ? 0.06 : -0.05;
    const pw = 0.22;
    const ph = 0.264;
    const b = board(600, 720);
    let img = null;
    const trip = { name: fav.place, date: fav.date || '', scenery: fav.scenery };
    const draw = () => b.draw((g) => paintPolaroid(g, 600, 720, trip, img));
    draw();
    redraws.push(draw);
    loadImg(fav.photo, (im) => { img = im; draw(); });
    P.put(M.paper, plate(pw, ph, 0.003, 0.004, 0.0008), x, y, 0.0105, [0, 0, rz]);
    const m = sheet(b.t, pw, ph, { roughness: 0.6 });
    m.position.set(x, y, 0.0124);
    m.rotation.z = rz;
    page.add(m);
    const tx = x - Math.sin(rz) * (ph / 2 - 0.009);
    const ty = y + Math.cos(rz) * (ph / 2 - 0.009);
    pin(M.brass, tx, ty, 0.012);
    // 糸：ピンの首に結び、もう片方は写真の裏に留めてある
    const a = v3(px, py + 0.003, 0.021);
    const c = v3(x + (west ? 0.03 : -0.03), y - ph / 2 + 0.012, 0.0083);
    const sag = a.distanceTo(c) * 0.05;
    const pts = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(a.clone().lerp(c, u).add(v3(0, -4 * sag * u * (1 - u), 0))); }
    P.put(M.red, tube(pts, 0.0012, { radial: 5, steps: 30 }));
    P.put(M.red, new THREE.TorusGeometry(0.0021, 0.0012, 5, 10), a.x, a.y, a.z);
  }

  // ── 旅券。ポケットに差してあり、押すと閉じたまま出てくる。もう一度押すと開く
  {
    const PW = 0.262;
    const PH = 0.37;
    const TC = 0.0026;   // 表紙の厚み
    const TP = 0.0062;   // 紙の束（片側）
    const T = TC + TP;
    const half = (w, h, r, s) => {   // のどは四角く、小口の角だけ丸い
      const q = new THREE.Shape();
      const p = [[0, -h / 2], [w - r, -h / 2], [w, -h / 2, w, -h / 2 + r], [w, h / 2 - r], [w, h / 2, w - r, h / 2], [0, h / 2]];
      p.forEach((v, i) => { if (v.length === 4) q.quadraticCurveTo(s * v[0], v[1], s * v[2], v[3]); else q[i ? 'lineTo' : 'moveTo'](s * v[0], v[1]); });
      q.closePath();
      return q;
    };
    const leaf = (tex, w, h, r, s, o = {}, flip = false) => {
      const geo = new THREE.ShapeGeometry(half(w, h, r, s), 8);
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i) / w + (s < 0 ? 1 : 0);
        uv.setXY(i, flip ? 1 - u : u, pos.getY(i) / h + 0.5);
      }
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, ...o }));
      m.receiveShadow = true;
      return m;
    };
    const coverM = mat(0x641c28, { roughness: 0.68 });
    const o = new THREE.Group();    // 冊子の下のふち。ここを軸に倒すので、うしろの壁へもぐらない
    const g = new THREE.Group();    // のど
    page.add(o);
    o.add(g);
    g.position.y = PH / 2;
    const edgeM = mat(0xdccfae, { roughness: 0.95 });
    const bends = [];
    // 頁一枚。のどは四角く、小口の角だけ丸い
    const sheetG = (w, h, s, z0, o = {}) => {
      const hh = (x) => h / 2 - corner(w - Math.abs(x), 0.013);
      const swell = (x) => { const u = Math.abs(x) / w; return 0.0125 * (1 - Math.exp(-u / 0.075)) * (1 - u) ** 1.25; };
      return bendG({ x0: s < 0 ? -w : 0, x1: s < 0 ? 0 : w, lo: (x) => -hh(x), hi: hh, z: () => z0, nu: 26, nv: 1, r: 0.013, ...o }, (x) => z0 + swell(x) * (1 + z0 / (TP * 1.4)));
    };
    const side = (s) => {
      const grp = new THREE.Group();
      g.add(grp);
      const cv = add(grp, extrude(half(PW, PH, 0.014, s), TC, 0.0007), coverM, 0, 0, -TP - TC / 2);
      // 紙の束：ふちに一枚ずつの重なりが見える。開くと、のどへ向かって丸く落ちこむ
      const N = 6;
      const pp = new THREE.Group();
      grp.add(pp);
      for (let i = 0; i < N; i++) {
        const w = PW - 0.005 - (i % 2) * 0.0007 - ((i * 7) % 5) * 0.00022;
        const h = PH - 0.0085 - (i % 3) * 0.0005;
        const z0 = -(TP / N) * (N - 1 - i);
        const m = new THREE.Mesh(sheetG(w, h, s, z0, { t: TP / N - 0.00022 }), i % 2 ? M.paper : edgeM);
        bends.push(m);
        m.castShadow = i === N - 1;
        m.receiveShadow = true;
        pp.add(m);
      }
      cv.castShadow = true;
      return grp;
    };
    const Rh = side(1);
    const Lh = side(-1);
    const cb = board(720, 1016);
    const drawC = () => cb.draw(paintCover);
    drawC();
    redraws.push(drawC);
    const face = leaf(cb.t, PW - 0.001, PH - 0.001, 0.014, -1, { roughness: 0.55, side: THREE.BackSide, emissive: 0xffffff, emissiveMap: cb.t, emissiveIntensity: 0.12 }, true);
    face.position.z = -T - 0.0003;
    Lh.add(face);
    const spine = new THREE.Group();
    spine.position.z = -T;
    g.add(spine);
    const back = add(spine, panelG({ x0: 0, x1: T * 2, lo: () => -PH / 2 + 0.0006, hi: () => PH / 2 - 0.0006, z: (x) => 0.0004 + 0.0042 * Math.max(0, Math.sin((PI * x) / (T * 2))) ** 0.8, t: 0.002, nu: 14, nv: 1 }), coverM);   // 丸い背
    back.rotation.y = -PI / 2;
    back.castShadow = true;

    // 見開き
    const list = (content.countries || []).slice(0, 16);
    const cut = Math.ceil(list.length / 2);
    const ink = { color: 0xa89c88, emissive: 0xfff0dc, emissiveIntensity: 0.5 };
    const pages = [-1, 1].map((s) => {
      const b = board(1000, 1386);
      const draw = () => b.draw((gg, w, h) => paintVisa(gg, w, h, s < 0, s < 0 ? list.slice(0, cut) : list.slice(cut), s < 0 ? 0 : cut, s < 0 ? 8 : 9));
      draw();
      redraws.push(draw);
      const m = new THREE.Mesh(sheetG(PW - 0.005, PH - 0.0085, s, 0, { face: true }), new THREE.MeshStandardMaterial({ map: b.t, roughness: 0.85, ...ink, emissiveMap: b.t }));
      m.receiveShadow = true;
      m.position.z = 0.0004;
      bends.push(m);
      m.visible = false;
      (s < 0 ? Lh : Rh).add(m);
      return m;
    });

    const box = add(g, flatG(PW, PH, T * 2 + 0.008), coverM, PW / 2, 0, 0);
    box.visible = false;
    const to = v3(0.66, 1.42, 0.42);
    hit(box, 'about', 0, anchor(page, to.x, to.y, to.z), 0.6);
    box.userData.fit = [0.64, 0.45];
    box.userData.nocard = true;
    let k = 0;       // ポケットから目の前まで
    let co = 0;      // 開きぐあい
    let want = false;
    let was = 0;
    let bent = 0;
    box.userData.poke = () => { if (k === 1) want = !want; };
    ticks.push((t, dt) => {
      const on = state.sel === box;
      if (!on) want = false;
      co = toward(co, on && want && k === 1 ? 1 : 0, dt / (on && want ? 0.8 : 0.45));
      const k0 = k;
      if (on || co === 0) k = toward(k, on ? 1 : 0, dt / (on ? 1.15 : 0.95));
      if (k0 === 0 && k > 0) sfx('bookOut');
      const c = sm(co, 0, 1);
      if (was < 0.12 && c >= 0.12) sfx('bookOpen');
      if (was > 0.45 && c <= 0.45) sfx('bookClose');
      was = c;
      // まず上へ抜き、先を手前へ倒しながらポケットの口を越える。それから目の前へ
      const a = sm(k, 0, 0.44);
      const b = sm(k, 0.4, 1);
      const peek = k === 0 ? box.userData.hot * 0.015 : 0;
      const bob = on ? Math.sin(t * 1.2) * 0.003 * b : 0;
      o.position.set(
        0.4 + (to.x - 0.4) * b,
        0.915 - PH / 2 + peek + a * 0.3 + (to.y - 1.215) * b + bob,
        0.0165 + 0.006 * sm(k, 0, 0.08) + (to.z - 0.0225) * b,
      );
      const hold = b * (1 - c);   // 閉じているあいだは少し斜めに持って、紙の厚みを見せる
      o.rotation.set(0.32 * a * (1 - b) - 0.1 * hold, -0.4 * hold, 0.055 * (1 - a) + 0.02 * hold);
      g.position.x = -(PW / 2) * (1 - c);
      const phi = PI - c * (PI - 0.1);
      Lh.rotation.y = phi;
      Rh.rotation.y = -0.1 * c;
      spine.rotation.y = -(PI - phi) / 2;
      box.scale.x = c > 0.5 ? 2 : 1;
      box.position.x = c > 0.5 ? 0 : PW / 2;
      for (const m of pages) m.visible = c > 0.01;
      if (c !== bent) { bent = c; for (const m of bends) m.morphTargetInfluences[0] = c; }
    });
  }
}
