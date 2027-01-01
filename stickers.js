// トランクの背中に貼る、旅先のステッカー。昔の旅行かばんのラベルのように、土地ごとに形も絵も違う
// 絵はすべて 1000×1000 の升目で描く。paintTravel(g, w, h, kind) の kind は content.js の trips の art
import { mulberry, F_GOTHIC } from './kit.js';
import { PREFS } from './japan.js';

const C = { cream: '#f4ecda', ink: '#141f3a', navy: '#233f73', red: '#c23b2a', deep: '#8e2a24', gold: '#eab24a', amber: '#de7f3c', teal: '#1f6468', pine: '#17474e', mist: '#8fb4b0', plum: '#6b5488' };
const P2 = Math.PI * 2;

// ── 小さな道具
const poly = (g, pts, fill) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } };
const disc = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, P2); g.fillStyle = fill; g.fill(); };
const box = (g, x, y, w, h, fill) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
// 点を通るなめらかな線（山の稜線など）。下まで塗る
const ridge = (g, pts, fill, floor = 1000) => {
  g.beginPath();
  g.moveTo(pts[0][0], floor);
  g.lineTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)]; const b = pts[i]; const c = pts[i + 1]; const d = pts[Math.min(pts.length - 1, i + 2)];
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  g.lineTo(pts[pts.length - 1][0], floor);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
};
// 字の間をあけて、まんなかに置く
const spaced = (g, text, x, y, size, gap, fill, weight = 900) => {
  g.font = `${weight} ${size}px ${F_GOTHIC}`;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  const ws = [...text].map((c) => g.measureText(c).width);
  let q = x - (ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1)) / 2;
  g.fillStyle = fill;
  [...text].forEach((c, i) => { g.fillText(c, q, y); q += ws[i] + gap; });
};
// 円に沿って書く。mid は字の並びのまんなかの角度、下側の字は flip で起こす
const around = (g, text, cx, cy, r, mid, size, gap, fill, flip = false) => {
  g.font = `900 ${size}px ${F_GOTHIC}`;
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  const ws = [...text].map((c) => g.measureText(c).width + gap);
  const s = flip ? -1 : 1;
  let a = mid - (s * (ws.reduce((p, q) => p + q, 0))) / 2 / r;
  g.fillStyle = fill;
  [...text].forEach((c, i) => {
    a += (s * ws[i]) / 2 / r;
    g.save();
    g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    g.rotate(a + (s * Math.PI) / 2);
    g.fillText(c, 0, size * 0.04);
    g.restore();
    a += (s * ws[i]) / 2 / r;
  });
};
// 反った瓦屋根。x はまんなか、y は軒の高さ、w は軒の幅の半分、t は棟の幅の半分、h は高さ、u は軒先の反り
const roof = (g, x, y, w, t, h, u, fill, edge) => {
  g.beginPath();
  g.moveTo(x - t, y - h);
  g.lineTo(x + t, y - h);
  g.quadraticCurveTo(x + t + (w - t) * 0.35, y - h * 0.22, x + w, y - u);
  g.quadraticCurveTo(x + w * 0.62, y + u * 0.12, x, y + u * 0.12);
  g.quadraticCurveTo(x - w * 0.62, y + u * 0.12, x - w, y - u);
  g.quadraticCurveTo(x - t - (w - t) * 0.35, y - h * 0.22, x - t, y - h);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (edge) {
    g.beginPath();
    g.moveTo(x - w, y - u);
    g.quadraticCurveTo(x - w * 0.62, y + u * 0.12, x, y + u * 0.12);
    g.quadraticCurveTo(x + w * 0.62, y + u * 0.12, x + w, y - u);
    g.strokeStyle = edge;
    g.lineWidth = Math.max(3, h * 0.1);
    g.stroke();
  }
};
// まんなかから広がる光の帯
const rays = (g, x, y, n, fill, off = 0) => {
  g.fillStyle = fill;
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * P2;
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, 1200, a, a + P2 / n / 2); g.closePath(); g.fill();
  }
};

// ── ソウル：丸いラベル。南山の塔と、光化門
function seoul(g) {
  const cx = 500; const cy = 500;
  g.save();
  g.beginPath(); g.arc(cx, cy, 340, 0, P2); g.clip();
  box(g, 0, 0, 1000, 1000, '#d9603a');
  rays(g, 500, 470, 18, '#e5823f', 0.06);
  disc(g, 500, 470, 196, C.gold);
  disc(g, 500, 470, 158, '#f7d98d');
  // 街の影
  const r = mulberry(12);
  for (let x = 150; x < 850; x += 34) {
    const h = 50 + r() * 92 + (Math.abs(x - 500) > 190 ? 36 : 0);
    box(g, x, 640 - h, 31, 300, '#7c3a50');
    for (let k = 0; k < 9; k++) if (r() < 0.45) box(g, x + 6 + (k % 2) * 12, 652 - h + ((k / 2) | 0) * 20, 7, 9, '#f2b765');
  }
  // 南山と、塔
  ridge(g, [[130, 690], [260, 640], [390, 566], [500, 528], [610, 562], [740, 636], [870, 690]], C.pine);
  ridge(g, [[130, 730], [300, 676], [460, 640], [600, 650], [760, 690], [870, 720]], '#10353f');
  poly(g, [[484, 545], [491, 330], [509, 330], [516, 545]], C.ink);
  poly(g, [[462, 548], [470, 512], [530, 512], [538, 548]], C.ink);
  poly(g, [[458, 330], [466, 352], [534, 352], [542, 330]], C.ink);
  box(g, 446, 300, 108, 30, C.cream);
  for (let x = 454; x < 550; x += 16) box(g, x, 306, 9, 18, C.navy);
  box(g, 440, 292, 120, 9, C.ink);
  box(g, 456, 268, 88, 24, C.ink);
  box(g, 464, 274, 72, 9, C.gold);
  box(g, 476, 250, 48, 18, C.ink);
  [[494, 12, 222], [495, 10, 196], [496, 8, 172]].forEach(([x, w, y], i) => box(g, x, y, w, 30, i % 2 ? C.cream : C.red));
  // 門：石の台に三つの口、二重の屋根
  box(g, 288, 726, 424, 130, '#d8c9a8');
  for (let y = 744; y < 860; y += 20) box(g, 288, y, 424, 2.5, '#b09c78');
  for (let k = 0; k < 6; k++) for (let x = 288 + (k % 2) * 27; x < 712; x += 54) box(g, x, 726 + k * 20, 2.5, 20, '#b09c78');
  for (const [x, w] of [[500, 42], [388, 33], [612, 33]]) { g.beginPath(); g.moveTo(x - w, 870); g.lineTo(x - w, 782); g.arc(x, 782, w, Math.PI, 0); g.lineTo(x + w, 870); g.closePath(); g.fillStyle = C.ink; g.fill(); }
  box(g, 322, 686, 356, 42, C.red);
  for (let x = 336; x < 670; x += 33) box(g, x, 690, 20, 34, C.teal);
  box(g, 322, 684, 356, 7, C.gold);
  roof(g, 500, 686, 254, 128, 50, 20, C.ink, C.teal);
  box(g, 376, 606, 248, 34, C.red);
  for (let x = 388; x < 616; x += 33) box(g, x, 610, 20, 27, C.teal);
  box(g, 376, 604, 248, 6, C.gold);
  roof(g, 500, 607, 192, 102, 54, 20, C.ink, C.teal);
  box(g, 394, 546, 212, 9, '#33425f');
  g.restore();
  // 外の輪
  g.lineWidth = 118;
  g.strokeStyle = C.navy;
  g.beginPath(); g.arc(cx, cy, 399, 0, P2); g.stroke();
  g.lineWidth = 7;
  g.strokeStyle = C.gold;
  for (const q of [344, 447]) { g.beginPath(); g.arc(cx, cy, q, 0, P2); g.stroke(); }
  around(g, 'SEOUL', cx, cy, 396, -Math.PI / 2, 96, 34, C.cream);
  around(g, 'ソウル', cx, cy, 396, Math.PI / 2, 74, 16, C.cream, true);
  for (const a of [Math.PI, 0]) {
    g.save(); g.translate(cx + Math.cos(a) * 396, cy + 6); g.fillStyle = C.gold; star(g, 30, 13); g.restore();
  }
}
const star = (g, a, b, n = 5) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const t = -Math.PI / 2 + (i * Math.PI) / n; const q = i % 2 ? b : a; g[i ? 'lineTo' : 'moveTo'](Math.cos(t) * q, Math.sin(t) * q); } g.closePath(); g.fill(); };
const ring = (g) => { g.beginPath(); g.arc(500, 500, 458, 0, P2); };

// ── 京都：上が丸い縦長のラベル。鳥居と五重塔、もみじ
const arch = (g) => { g.beginPath(); g.moveTo(190, 958); g.lineTo(190, 352); g.arc(500, 352, 310, Math.PI, 0); g.lineTo(810, 958); g.closePath(); };
function maple(g, x, y, s, a, fill) {
  g.save();
  g.translate(x, y); g.rotate(a); g.scale(s, s);
  g.beginPath();
  // 七つに裂けた葉。裂け目は浅く、先は細い
  const tip = [[-2.25, 0.62], [-1.5, 0.86], [-0.76, 0.98], [0, 1.08], [0.76, 0.98], [1.5, 0.86], [2.25, 0.62]];
  const at = (t, q) => [Math.sin(t) * q, -Math.cos(t) * q];
  g.moveTo(0, 0.16);
  tip.forEach(([t, q], i) => {
    const [x1, y1] = at(t, q);
    const l = at(t - 0.17, q * 0.58); const r = at(t + 0.17, q * 0.58);
    g.lineTo(l[0], l[1]); g.lineTo(x1, y1); g.lineTo(r[0], r[1]);
    if (i < 6) { const m = at((t + tip[i + 1][0]) / 2, 0.33); g.lineTo(m[0], m[1]); }
  });
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = fill;
  g.lineWidth = 0.055;
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.05, 0.4, -0.06, 0.66); g.stroke();
  g.restore();
}
function kyoto(g) {
  box(g, 0, 0, 1000, 1000, '#e9a24a');
  box(g, 0, 300, 1000, 130, '#e48a40');
  box(g, 0, 430, 1000, 120, '#d96d38');
  box(g, 0, 530, 1000, 200, '#c9512f');
  disc(g, 418, 372, 176, C.cream);
  // かすみ
  for (const [x, y, w] of [[190, 430, 190], [300, 458, 250], [560, 292, 250], [620, 320, 190]]) { g.beginPath(); g.roundRect(x, y, w, 20, 10); g.fillStyle = 'rgba(244,236,218,0.55)'; g.fill(); }
  ridge(g, [[180, 600], [290, 560], [420, 588], [560, 540], [700, 566], [830, 530]], '#7f2f36');
  ridge(g, [[180, 650], [320, 612], [470, 640], [640, 600], [830, 630]], '#4f2434');
  // 五重塔
  const X = 648;
  box(g, X - 4, 214, 8, 92, C.ink);
  for (let k = 0; k < 7; k++) box(g, X - 13 + k * 0.6, 232 + k * 9, 26 - k * 1.2, 4, C.ink);
  disc(g, X, 214, 8, C.gold);
  for (let k = 0; k < 5; k++) {
    const y = 348 + k * 66;
    const w = 84 + k * 10;
    box(g, X - w * 0.5, y - 4, w, 46, C.deep);
    for (let q = 0; q < 5; q++) box(g, X - w * 0.5 + (w / 5) * q + 3, y + 8, w / 5 - 6, 20, q % 2 ? '#f0c46a' : C.ink);
    box(g, X - w * 0.62, y + 30, w * 1.24, 7, C.red);
    roof(g, X, y, w, k ? w * 0.5 : 8, k ? 30 : 46, 15, C.ink, '#2c3b5c');
  }
  // 手前の森と石段
  ridge(g, [[180, 690], [260, 668], [340, 690], [430, 674], [560, 694], [700, 672], [830, 690]], '#1d2b33');
  poly(g, [[424, 690], [576, 690], [660, 800], [340, 800]], '#cdb98f');
  for (let k = 0; k < 7; k++) { const y = 694 + k * k * 1.6 + k * 5; box(g, 330, y, 340, 2.5 + k * 0.5, 'rgba(70,40,30,0.55)'); }
  poly(g, [[424, 690], [340, 800], [180, 800], [180, 690]], '#1d2b33');
  poly(g, [[576, 690], [660, 800], [830, 800], [830, 690]], '#1d2b33');
  // 鳥居
  const red = '#d2402b';
  poly(g, [[316, 800], [334, 520], [368, 520], [362, 800]], red);
  poly(g, [[684, 800], [666, 520], [632, 520], [638, 800]], red);
  poly(g, [[316, 800], [334, 520], [343, 520], [330, 800]], C.deep);
  poly(g, [[638, 800], [632, 520], [641, 520], [652, 800]], C.deep);
  box(g, 288, 562, 424, 26, red);
  box(g, 288, 583, 424, 6, C.deep);
  box(g, 480, 510, 40, 56, red);
  box(g, 486, 514, 28, 44, C.ink);
  g.beginPath(); g.moveTo(236, 470); g.quadraticCurveTo(500, 516, 764, 470); g.lineTo(752, 506); g.quadraticCurveTo(500, 542, 248, 506); g.closePath(); g.fillStyle = red; g.fill();
  g.beginPath(); g.moveTo(228, 446); g.quadraticCurveTo(500, 498, 772, 446); g.lineTo(764, 474); g.quadraticCurveTo(500, 520, 236, 474); g.closePath(); g.fillStyle = C.ink; g.fill();
  box(g, 310, 772, 56, 30, C.ink);
  box(g, 634, 772, 56, 30, C.ink);
  // もみじの枝
  g.strokeStyle = '#2b1a22'; g.lineCap = 'round';
  g.lineWidth = 11; g.beginPath(); g.moveTo(180, 250); g.quadraticCurveTo(270, 236, 350, 156); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(262, 226); g.quadraticCurveTo(330, 236, 396, 214); g.stroke();
  [[232, 292, 46, 2.6, C.red], [300, 262, 52, 2.9, C.deep], [350, 236, 44, 2.2, '#dd5a2c'], [408, 232, 50, 1.9, C.red], [286, 184, 50, 0.3, '#dd5a2c'], [340, 130, 52, 0.7, C.red], [398, 142, 42, 1.5, C.deep], [236, 214, 44, -0.6, C.red], [470, 300, 26, 1, C.red], [560, 420, 22, 2.4, C.deep], [262, 404, 24, 0.4, '#dd5a2c']]
    .forEach((l) => maple(g, ...l));
  // 名前
  box(g, 0, 800, 1000, 200, C.ink);
  box(g, 0, 800, 1000, 9, C.gold);
  spaced(g, '京都', 396, 884, 116, 6, C.cream);
  spaced(g, 'KYOTO', 656, 886, 56, 9, C.gold);
}

// ── つくば：筑波山から上がるロケット。宇宙飛行の記念章のかたち。名前のリボンが、両脇へはみ出す
const hexa = (g) => {
  const p = Array.from({ length: 6 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 3; return [500 + Math.cos(a) * 448, 478 + Math.sin(a) * 448]; });
  g.beginPath();
  p.forEach((a, i) => { const b = p[(i + 1) % 6]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!i) g.moveTo(m[0], m[1]); const c = p[(i + 2) % 6]; g.arcTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2, 70); });
  g.closePath();
};
const ribbon = (g) => {
  g.beginPath();
  g.moveTo(40, 622); g.quadraticCurveTo(500, 722, 960, 622); g.lineTo(926, 696); g.lineTo(960, 770); g.quadraticCurveTo(500, 870, 40, 770); g.lineTo(74, 696); g.closePath();
};
function tsukuba(g) {
  g.save();
  hexa(g); g.clip();
  box(g, 0, 0, 1000, 1000, C.ink);
  disc(g, 500, 690, 560, '#1b2d55');
  disc(g, 500, 690, 430, '#28467c');
  disc(g, 500, 690, 310, '#3d6a94');
  const r = mulberry(5);
  for (let i = 0; i < 80; i++) { const y = 40 + r() * 420; disc(g, 110 + r() * 780, y, 1.6 + r() * 3.2, `rgba(244,236,218,${0.45 + r() * 0.55})`); }
  g.fillStyle = C.gold;
  for (const [x, y, s] of [[262, 268, 20], [716, 196, 16], [318, 410, 13]]) { g.save(); g.translate(x, y); star(g, s, s * 0.26, 4); g.restore(); }
  // 山：女体山と男体山、ふたつの頂
  ridge(g, [[60, 690], [200, 640], [320, 566], [404, 498], [452, 522], [500, 536], [556, 512], [610, 470], [690, 548], [800, 630], [940, 690]], C.teal);
  // 日の当たる面
  g.save();
  g.beginPath(); g.moveTo(404, 498); g.lineTo(440, 570); g.lineTo(420, 640); g.lineTo(470, 760); g.lineTo(60, 760); g.lineTo(200, 640); g.lineTo(320, 566); g.closePath(); g.clip();
  ridge(g, [[60, 690], [200, 640], [320, 566], [404, 498], [452, 522], [500, 536]], '#3d8a82');
  g.restore();
  g.save();
  g.beginPath(); g.moveTo(610, 470); g.lineTo(630, 560); g.lineTo(604, 640); g.lineTo(640, 760); g.lineTo(500, 760); g.lineTo(520, 600); g.lineTo(556, 512); g.closePath(); g.clip();
  ridge(g, [[452, 522], [500, 536], [556, 512], [610, 470], [690, 548]], '#3d8a82');
  g.restore();
  ridge(g, [[60, 740], [240, 690], [420, 716], [600, 684], [780, 712], [940, 680]], C.pine);
  // 噴煙の道すじ
  g.beginPath(); g.moveTo(244, 760); g.bezierCurveTo(330, 640, 420, 470, 566, 322); g.lineTo(604, 352); g.bezierCurveTo(480, 520, 420, 640, 400, 760); g.closePath(); g.fillStyle = C.cream; g.fill();
  g.beginPath(); g.moveTo(306, 760); g.bezierCurveTo(380, 640, 450, 490, 576, 330); g.lineTo(594, 344); g.bezierCurveTo(480, 500, 404, 640, 372, 760); g.closePath(); g.fillStyle = C.gold; g.fill();
  for (const [x, y, s] of [[236, 690, 56], [300, 662, 52], [366, 684, 58], [432, 678, 48], [186, 712, 44]]) disc(g, x, y, s, C.cream);
  g.restore();
  // ロケット
  g.save();
  g.translate(632, 278); g.rotate(0.68); g.scale(1.14, 1.14);
  poly(g, [[-20, 96], [0, 168], [20, 96]], C.amber);
  poly(g, [[-11, 96], [0, 138], [11, 96]], '#f7d98d');
  for (const e of [-1, 1]) {
    g.beginPath(); g.moveTo(e * 30, 92); g.lineTo(e * 30, -4); g.quadraticCurveTo(e * 40, -38, e * 50, -4); g.lineTo(e * 50, 92); g.closePath(); g.fillStyle = C.red; g.fill();
    poly(g, [[e * 32, 92], [e * 48, 92], [e * 52, 106], [e * 28, 106]], '#39445c');
  }
  g.beginPath(); g.moveTo(-30, 88); g.lineTo(-30, -84); g.bezierCurveTo(-30, -128, -12, -156, 0, -170); g.bezierCurveTo(12, -156, 30, -128, 30, -84); g.lineTo(30, 88); g.closePath(); g.fillStyle = C.cream; g.fill();
  g.beginPath(); g.moveTo(30, 88); g.lineTo(30, -84); g.bezierCurveTo(30, -128, 12, -156, 0, -170); g.bezierCurveTo(10, -140, 12, -110, 12, -84); g.lineTo(12, 88); g.closePath(); g.fillStyle = '#cdbf9f'; g.fill();
  g.beginPath(); g.moveTo(-26, -112); g.bezierCurveTo(-18, -142, -8, -160, 0, -170); g.bezierCurveTo(8, -160, 18, -142, 26, -112); g.closePath(); g.fillStyle = C.red; g.fill();
  box(g, -30, 40, 60, 14, C.red);
  box(g, -30, 60, 60, 5, C.red);
  disc(g, 0, -62, 15, C.gold); disc(g, 0, -62, 10, C.navy);
  poly(g, [[-22, 88], [22, 88], [27, 104], [-27, 104]], '#39445c');
  g.restore();
  // まわる軌道
  g.save(); hexa(g); g.clip();
  g.strokeStyle = C.gold; g.lineWidth = 7;
  g.beginPath(); g.ellipse(500, 430, 430, 128, -0.34, 2.72, 5.06); g.stroke();
  g.beginPath(); g.ellipse(500, 430, 430, 128, -0.34, 5.72, 6.9); g.stroke();
  g.restore();
  g.save(); hexa(g); g.strokeStyle = C.red; g.lineWidth = 20; g.stroke(); g.restore();
  // リボン
  ribbon(g); g.fillStyle = C.red; g.fill();
  poly(g, [[40, 622], [74, 696], [40, 770], [128, 788], [128, 641]], C.deep);
  poly(g, [[960, 622], [926, 696], [960, 770], [872, 788], [872, 641]], C.deep);
  around(g, 'TSUKUBA', 500, -1488, 2242, Math.PI / 2, 112, 16, C.cream, true);
  // 下の先に、日本語の名前
  spaced(g, 'つくば', 500, 858, 50, 8, C.gold);
}

const nose = (g) => { g.save(); g.translate(632, 278); g.rotate(0.68); g.scale(1.14, 1.14); g.beginPath(); g.moveTo(-30, 60); g.lineTo(-30, -84); g.bezierCurveTo(-30, -128, -12, -156, 0, -170); g.bezierCurveTo(12, -156, 30, -128, 30, -84); g.lineTo(30, 60); g.closePath(); g.restore(); };

// ── 北海道：島のかたちそのもの。羊蹄山と、花の畑
const HOKKAIDO = (() => {
  const rings = PREFS.find((p) => p[0] === '北海道')[4].map((r) => { let x = 0; let y = 0; const o = []; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; o.push([x * 0.73, -y]); } return o; });
  const big = rings.sort((a, b) => b.length - a.length)[0];
  const xs = big.map((p) => p[0]); const ys = big.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = 920 / Math.max(x1 - x0, y1 - y0);
  return big.map(([x, y]) => [500 + (x - (x0 + x1) / 2) * k, 500 + (y - (y0 + y1) / 2) * k]);
})();
const island = (g) => {     // 角は、点のまんなかを通る曲線で少し丸める
  g.beginPath();
  HOKKAIDO.forEach((p, i) => { const q = HOKKAIDO[(i + 1) % HOKKAIDO.length]; const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!i) g.moveTo(m[0], m[1]); else g.quadraticCurveTo(p[0], p[1], m[0], m[1]); });
  const [p, q] = HOKKAIDO;
  g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
  g.closePath();
};
function flake(g, x, y, s, fill) {
  g.save(); g.translate(x, y); g.strokeStyle = fill; g.lineWidth = s * 0.11; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    g.rotate(P2 / 6);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -s);
    for (const q of [0.42, 0.7]) { g.moveTo(0, -s * q); g.lineTo(-s * 0.22, -s * (q + 0.2)); g.moveTo(0, -s * q); g.lineTo(s * 0.22, -s * (q + 0.2)); }
    g.stroke();
  }
  g.restore();
}
function hokkaido(g) {
  box(g, 0, 0, 1000, 1000, C.navy);
  box(g, 0, 300, 1000, 120, '#33619a');
  box(g, 0, 400, 1000, 200, '#5d93ad');
  const r = mulberry(9);
  for (let i = 0; i < 60; i++) disc(g, r() * 1000, 60 + r() * 380, 2 + r() * 4, 'rgba(244,236,218,0.75)');
  ridge(g, [[0, 560], [160, 500], [300, 540], [420, 500], [640, 520], [800, 470], [1000, 540]], '#2f6b82');
  // 羊蹄山：雪の帽子
  ridge(g, [[150, 600], [270, 520], [360, 420], [424, 332], [452, 318], [500, 320], [528, 334], [596, 424], [690, 522], [820, 600]], '#1c3c5c');
  g.beginPath(); g.moveTo(424, 332); g.quadraticCurveTo(438, 318, 452, 318); g.lineTo(500, 320); g.quadraticCurveTo(516, 322, 528, 334); g.lineTo(604, 432); g.lineTo(574, 424); g.lineTo(560, 470); g.lineTo(532, 420); g.lineTo(510, 492); g.lineTo(484, 424); g.lineTo(456, 478); g.lineTo(436, 418); g.lineTo(404, 462); g.lineTo(390, 420); g.lineTo(346, 440); g.closePath(); g.fillStyle = C.cream; g.fill();
  g.beginPath(); g.moveTo(500, 320); g.quadraticCurveTo(516, 322, 528, 334); g.lineTo(604, 432); g.lineTo(574, 424); g.lineTo(560, 470); g.lineTo(532, 420); g.lineTo(520, 456); g.closePath(); g.fillStyle = '#b9cdd0'; g.fill();
  // 林と、畑の畝
  for (let i = 0; i < 46; i++) { const x = 30 + i * 21 + r() * 8; const h = 34 + r() * 30; poly(g, [[x - 11, 592], [x, 592 - h], [x + 11, 592]], i % 3 ? C.pine : '#10353f'); }
  box(g, 0, 590, 1000, 420, '#7f6a9c');
  const rows = [C.plum, '#a58bbd', '#4f7a5c', '#8d74a9', '#5b4676', '#b59ac8', '#476f55'];
  for (let i = -22; i < 22; i++) { g.beginPath(); g.moveTo(480 + i * 15, 590); g.lineTo(480 + (i + 1) * 15, 590); g.lineTo(480 + (i + 1) * 84, 1000); g.lineTo(480 + i * 84, 1000); g.closePath(); g.fillStyle = rows[((i % 7) + 7) % 7]; g.fill(); }
  box(g, 0, 586, 1000, 7, '#10353f');
  flake(g, 560, 200, 40, C.cream); flake(g, 690, 356, 30, C.cream); flake(g, 400, 250, 26, C.cream); flake(g, 820, 420, 24, C.cream);
}
const hokkaidoName = (g) => {
  // 名前は、ふちどりをつけて畑の上に。紙の白いふちも、字のまわりまで広がる
  g.font = `900 150px ${F_GOTHIC}`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = C.cream; g.lineWidth = 78;
  g.strokeText('北海道', 560, 640);
  g.strokeStyle = C.ink; g.lineWidth = 34;
  g.strokeText('北海道', 560, 640);
  g.fillStyle = C.cream;
  g.fillText('北海道', 560, 640);
};

// 形、絵。over は、切り抜いた上に描くもの
const ART = {
  seoul: { shape: [ring], draw: seoul, line: C.navy },
  kyoto: { shape: [arch], draw: kyoto, line: C.ink },
  tsukuba: { shape: [hexa, ribbon, nose], draw: tsukuba },
  hokkaido: { shape: [island], draw: hokkaido, over: hokkaidoName, line: C.navy },
};
export const TRAVEL = Object.keys(ART);

export function paintTravel(g, w, h, kind) {
  const a = ART[kind];
  g.save();
  g.clearRect(0, 0, w, h);
  g.scale(w / 1000, h / 1000);
  // 白いふちごと切り抜いた紙
  g.lineJoin = 'round';
  g.fillStyle = C.cream;
  g.strokeStyle = C.cream;
  g.lineWidth = 52;
  for (const s of a.shape) { s(g); g.stroke(); g.fill(); }
  g.save();
  if (a.shape.length === 1) { a.shape[0](g); g.clip(); }
  a.draw(g);
  g.restore();
  if (a.line) { g.strokeStyle = a.line; g.lineWidth = 7; a.shape[0](g); g.stroke(); }
  if (a.over) a.over(g);
  // 旅のあと：細かな擦れと、うすい日焼け
  g.globalCompositeOperation = 'source-atop';
  const r = mulberry(kind.length * 31 + 7);
  for (let i = 0; i < 46; i++) {
    g.strokeStyle = `rgba(244,236,218,${0.1 + r() * 0.24})`;
    g.lineWidth = 0.8 + r() * 1.8;
    const x = r() * 1000; const y = r() * 1000; const q = r() * P2; const l = 14 + r() * 60;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(q) * l * 0.5 + 4, y + Math.sin(q) * l * 0.5, x + Math.cos(q) * l, y + Math.sin(q) * l); g.stroke();
  }
  for (let i = 0; i < 420; i++) { g.fillStyle = r() < 0.5 ? 'rgba(244,236,218,0.16)' : 'rgba(40,24,12,0.12)'; const s = 1 + r() * 3; g.fillRect(r() * 1000, r() * 1000, s, s); }
  const sun = g.createLinearGradient(0, 0, 1000, 1000);
  sun.addColorStop(0, 'rgba(255,214,140,0.13)');
  sun.addColorStop(1, 'rgba(60,30,10,0.1)');
  g.fillStyle = sun;
  g.fillRect(0, 0, 1000, 1000);
  g.restore();
  g.textAlign = 'left';
}
