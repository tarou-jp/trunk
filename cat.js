// 丸まって眠る猫。
//   体は、背骨・頭・脚・しっぽを「距離の場」としてなめらかに溶け合わせ、一枚の面として取り出す（継ぎ目がない）。
//   その上に、短い毛を何層も重ねて生やす。遠くからは毛を省き、体だけを描く。

import * as THREE from 'three';
import { mat, Bag, add } from './kit.js';
import { PI, v3, tube, ballG } from './parts.js';

const { clamp, lerp } = THREE.MathUtils;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ───────── 形のもと

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const capsule = (x, y, z, c) => {
  const px = x - c.ax; const py = y - c.ay; const pz = z - c.az;
  const t = clamp((px * c.dx + py * c.dy + pz * c.dz) / c.l2, 0, 1);
  c.t = t;
  return Math.hypot(px - c.dx * t, py - c.dy * t, pz - c.dz * t) - (c.ra + (c.rb - c.ra) * t);
};
const cap = (a, b, ra, rb = ra) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  return { ax: a[0], ay: a[1], az: a[2], dx: d[0], dy: d[1], dz: d[2], l2: d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9, ra, rb, t: 0 };
};
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const a = (x - cx) / rx; const b = (y - cy) / ry; const c = (z - cz) / rz;
  const k0 = Math.hypot(a, b, c);
  if (k0 < 1e-4) return -Math.min(rx, ry, rz);
  return (k0 * (k0 - 1)) / Math.hypot(a / rx, b / ry, c / rz);
};
// 点と太さの並びを、なめらかな鎖にする
const chain = (pts, n) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => v3(p[0], p[1], p[2])), false, 'centripetal');
  const r = new THREE.CatmullRomCurve3(pts.map((p, i) => v3(i, p[3], 0)), false, 'centripetal');
  const at = (k) => { const p = c.getPoint(k / n); return [[p.x, p.y, p.z], r.getPoint(k / n).y]; };
  return Array.from({ length: n }, (_, k) => { const [a, ra] = at(k); const [b, rb] = at(k + 1); return cap(a, b, ra, rb); });
};

// 背骨：左手前の腰から、奥を回って、右の肩・首へ
const SPINE = chain([[-0.047, 0.026, 0.014, 0.026], [-0.045, 0.031, -0.012, 0.0325], [-0.02, 0.0345, -0.032, 0.036], [0.014, 0.033, -0.03, 0.034], [0.04, 0.029, -0.012, 0.0285], [0.045, 0.028, 0.01, 0.0225], [0.036, 0.029, 0.026, 0.019]], 20);
const TAIL = chain([[-0.062, 0.02, -0.006, 0.011], [-0.0775, 0.0115, 0.014, 0.0105], [-0.071, 0.0095, 0.042, 0.0098], [-0.046, 0.0092, 0.0615, 0.0094], [-0.014, 0.0088, 0.0685, 0.0088], [0.012, 0.0085, 0.067, 0.0072]], 22);
const LEGS = [
  cap([-0.036, 0.0095, 0.041], [-0.006, 0.0075, 0.047], 0.0095, 0.008),     // 後ろ足
  cap([0.062, 0.018, 0.006], [0.066, 0.0095, 0.04], 0.0135, 0.0092),         // 左の前足
  cap([0.066, 0.0095, 0.04], [0.058, 0.0082, 0.062], 0.0092, 0.0086),
  cap([0.05, 0.012, 0.024], [0.032, 0.0085, 0.05], 0.0105, 0.0086),          // 右の前足（あごの下に敷く）
  cap([0.032, 0.0085, 0.05], [0.026, 0.008, 0.0585], 0.0086, 0.0084),
];
const TOES = [];
const toes = (x, y, z, dx, dz, r) => { for (const k of [-1.5, -0.5, 0.5, 1.5]) TOES.push([x + dz * k * r * 1.02 + dx * (Math.abs(k) < 1 ? 0.0018 : 0), y, z - dx * k * r * 1.02 + dz * (Math.abs(k) < 1 ? 0.0018 : 0), r]); };
toes(0.0558, 0.0072, 0.0672, -0.34, 0.94, 0.0042);
toes(0.0235, 0.007, 0.0632, -0.45, 0.89, 0.004);
toes(-0.0005, 0.0066, 0.0482, 0.98, 0.2, 0.0038);

// 頭：前足にあごをのせ、少しかしげる
const HEAD = new THREE.Matrix4().compose(v3(0.036, 0.0325, 0.0385), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0.1, -0.13, 'YXZ')), v3(1, 1, 1));
const HI = HEAD.clone().invert().elements;
const hx = (x, y, z) => HI[0] * x + HI[4] * y + HI[8] * z + HI[12];
const hy = (x, y, z) => HI[1] * x + HI[5] * y + HI[9] * z + HI[13];
const hz = (x, y, z) => HI[2] * x + HI[6] * y + HI[10] * z + HI[14];
const headD = (x, y, z) => {
  const ax = Math.abs(x);
  let d = ell(x, y, z, 0, 0.0015, -0.002, 0.0248, 0.0212, 0.0222);              // 頭の鉢
  d = smin(d, ell(ax, y, z, 0.0115, -0.0062, 0.0055, 0.0125, 0.0105, 0.0125), 0.007);    // ほお
  d = smin(d, ell(x, y, z, 0, -0.0012, 0.0145, 0.0062, 0.0078, 0.0082), 0.008);   // 鼻すじ
  d = smin(d, ell(ax, y, z, 0.0042, -0.0078, 0.0178, 0.0062, 0.005, 0.0062), 0.0032);     // ひげ袋
  d = smin(d, ell(x, y, z, 0, -0.0118, 0.0148, 0.005, 0.004, 0.0052), 0.003);     // あご
  return d;
};

// 体を作る部品を、溶かし合わせる順に並べる：[距離, 組, 組の中でのなじみ, 名前]
// 組 0 = 胴、1 = 脚、2 = しっぽ、3 = 頭
const PARTS = [
  ...SPINE.map((c, i) => ({ d: (x, y, z) => capsule(x, y, z, c), g: 0, k: 0.006, name: 'spine', c, i, n: SPINE.length })),
  { d: (x, y, z) => ell(x, y, z, -0.041, 0.0235, 0.024, 0.0275, 0.0225, 0.0225), g: 0, k: 0.0055, name: 'haunch' },   // もも
  { d: (x, y, z) => ell(x, y, z, 0.058, 0.025, 0.003, 0.0165, 0.021, 0.02), g: 0, k: 0.012, name: 'spine', c: SPINE[15], i: 15.6, n: 20 },   // 肩
  ...LEGS.map((c) => ({ d: (x, y, z) => capsule(x, y, z, c), g: 1, k: 0.003, name: 'leg', c })),
  ...TOES.map((t) => ({ d: (x, y, z) => Math.hypot(x - t[0], y - t[1], z - t[2]) - t[3], g: 1, k: 0.0016, name: 'leg' })),
  ...TAIL.map((c, i) => ({ d: (x, y, z) => capsule(x, y, z, c), g: 2, k: 0.002, name: 'tail', c, i, n: TAIL.length })),
  { d: (x, y, z) => headD(hx(x, y, z), hy(x, y, z), hz(x, y, z)), g: 3, k: 0.0045, name: 'head' },
];
let use = PARTS;    // いま調べている場所に効く部品だけ
const near = { part: null, t: 0, c: null };    // いちばん近い部品
const G = [1, 1, 1, 1];
const field = (x, y, z, tell) => {
  G[0] = G[1] = G[2] = G[3] = 1;
  let nd = 1; let who = null; let wt = 0;
  for (let i = 0; i < use.length; i++) {
    const p = use[i];
    const e = p.d(x, y, z);
    if (tell && e < nd) { nd = e; who = p; wt = p.c ? p.c.t : 0; }
    G[p.g] = G[p.g] === 1 ? e : smin(G[p.g], e, p.k);
  }
  let d = smin(G[0], G[1], 0.0045);
  if (G[2] < 1) d = smin(d, G[2], lerp(0.0022, 0.012, ss(-0.055, -0.078, x) * ss(0.03, 0.005, z)));
  d = smin(d, G[3], 0.0045);
  d = -smin(-d, y - 0.0006, 0.003);       // 敷物に触れる底は、平らにつぶれる
  if (tell) { near.part = who.name; near.c = who.c || null; near.t = who.n ? (Math.floor(who.i) === who.i ? (who.i + wt) / who.n : who.i / who.n) : wt; }
  return d;
};
// 点 (x,y,z) から半径 r の中に効く部品だけに絞る
const focus = (x, y, z, r) => {
  let m = 1;
  const e = PARTS.map((p) => { const q = p.d(x, y, z); if (q < m) m = q; return q; });
  use = PARTS.filter((p, i) => e[i] < m + r * 2 + 0.014);
};
// 場から面を取り出す。面の近くの升だけを調べる
function surface(cell) {
  const lo = [-0.096, -0.004, -0.076];
  const n = [Math.ceil(0.188 / cell / 6) * 6, Math.ceil(0.082 / cell / 6) * 6, Math.ceil(0.158 / cell / 6) * 6];
  const w = [n[0] + 1, n[1] + 1, n[2] + 1];
  const val = new Float32Array(w[0] * w[1] * w[2]).fill(1);
  const id = (i, j, k) => i + w[0] * (j + w[1] * k);
  const S = 6;
  const reachR = cell * S * 0.9 + 0.003;
  const live = [];
  const R = cell * S * 0.87;
  for (let k = 0; k < n[2]; k += S) for (let j = 0; j < n[1]; j += S) for (let i = 0; i < n[0]; i += S) {
    const c = field(lo[0] + (i + S / 2) * cell, lo[1] + (j + S / 2) * cell, lo[2] + (k + S / 2) * cell);
    if (Math.abs(c) > reachR) { if (c < 0) for (let c2 = 0; c2 <= S; c2++) for (let b = 0; b <= S; b++) for (let a = 0; a <= S; a++) { const q = id(i + a, j + b, k + c2); if (val[q] === 1) val[q] = -1; } continue; }
    live.push([i, j, k]);
  }
  for (const [i, j, k] of live) {
    focus(lo[0] + (i + S / 2) * cell, lo[1] + (j + S / 2) * cell, lo[2] + (k + S / 2) * cell, R);
    for (let c = 0; c <= S; c++) for (let b = 0; b <= S; b++) for (let a = 0; a <= S; a++) {
      const q = id(i + a, j + b, k + c);
      if (Math.abs(val[q]) === 1) val[q] = field(lo[0] + (i + a) * cell, lo[1] + (j + b) * cell, lo[2] + (k + c) * cell);
    }
  }
  use = PARTS;
  // 升目の値をなめらかに読む（向きと陰は、ここから求める）
  const read = (x, y, z) => {
    const fx = clamp((x - lo[0]) / cell, 0, n[0] - 0.001); const fy = clamp((y - lo[1]) / cell, 0, n[1] - 0.001); const fz = clamp((z - lo[2]) / cell, 0, n[2] - 0.001);
    const i = Math.floor(fx); const j = Math.floor(fy); const k = Math.floor(fz);
    const u = fx - i; const v = fy - j; const t = fz - k;
    const q = id(i, j, k); const X = 1; const Y = w[0]; const Z = w[0] * w[1];
    const m = (a, b, h) => a + (b - a) * h;
    return m(m(m(val[q], val[q + X], u), m(val[q + Y], val[q + X + Y], u), v), m(m(val[q + Z], val[q + X + Z], u), m(val[q + Y + Z], val[q + X + Y + Z], u), v), t);
  };
  const vert = new Int32Array(val.length).fill(-1);
  const pos = [];
  const zone = [];     // 頂点の属する区画（効く部品を絞るのに使う）
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const c8 = new Float32Array(8);
  for (const [bi, bj, bk] of live) { const v0 = pos.length / 3; for (let c = 0; c < S; c++) for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) {
    const i = bi + a; const j = bj + b; const k = bk + c;
    let m = 0;
    for (let q = 0; q < 8; q++) { c8[q] = val[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (c8[q] < 0) m++; }
    if (m === 0 || m === 8) continue;
    let sx = 0; let sy = 0; let sz = 0; let cnt = 0;
    for (const [p, q] of EDGES) if ((c8[p] < 0) !== (c8[q] < 0)) {
      const t = c8[p] / (c8[p] - c8[q]);
      sx += (p & 1) + t * ((q & 1) - (p & 1));
      sy += ((p >> 1) & 1) + t * (((q >> 1) & 1) - ((p >> 1) & 1));
      sz += (p >> 2) + t * ((q >> 2) - (p >> 2));
      cnt++;
    }
    vert[id(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (i + sx / cnt) * cell, lo[1] + (j + sy / cnt) * cell, lo[2] + (k + sz / cnt) * cell);
  } if (pos.length / 3 > v0) zone.push([v0, pos.length / 3, lo[0] + (bi + S / 2) * cell, lo[1] + (bj + S / 2) * cell, lo[2] + (bk + S / 2) * cell, R]); }
  const idx = [];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (const [bi, bj, bk] of live) for (let c = 0; c < S; c++) for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) {
    const i = bi + a; const j = bj + b; const k = bk + c;
    if (!i || !j || !k) continue;
    const v0 = val[id(i, j, k)] < 0;
    if (v0 !== val[id(i + 1, j, k)] < 0) quad(vert[id(i, j - 1, k - 1)], vert[id(i, j, k - 1)], vert[id(i, j, k)], vert[id(i, j - 1, k)], !v0);
    if (v0 !== val[id(i, j + 1, k)] < 0) quad(vert[id(i - 1, j, k - 1)], vert[id(i - 1, j, k)], vert[id(i, j, k)], vert[id(i, j, k - 1)], !v0);
    if (v0 !== val[id(i, j, k + 1)] < 0) quad(vert[id(i - 1, j - 1, k)], vert[id(i, j - 1, k)], vert[id(i, j, k)], vert[id(i - 1, j, k)], !v0);
  }
  return { pos, idx, read, zone };
}

// ───────── 毛色：茶白。背と頭は茶のしま、腹・足先・口もとは白

const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const WHITE = lin(0xeee5d5);
const GINGER = lin(0xc98850);
const STRIPE = lin(0x96552c);
const PINK = lin(0xd79a86);
const wob = (x, y, z) => Math.sin(x * 210 + 1.3 + Math.sin(z * 170) * 1.2) * 0.5 + Math.sin(y * 260 + z * 190 + 0.7) * 0.35 + Math.sin((x - z) * 420) * 0.15;
const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const coat = (x, y, z) => {      // near は調べてあるものとする
  const { part, t } = near;
  const n = wob(x, y, z);
  if (part === 'leg') return mix3(WHITE, GINGER, ss(0.016, 0.022, y + n * 0.002));
  if (part === 'tail') {
    const s = ss(0.1, 0.6, Math.sin(t * 40 + n * 0.5));
    return mix3(mix3(GINGER, STRIPE, s * 0.85), WHITE, ss(0.86, 0.9, t + n * 0.012));
  }
  if (part === 'head') {
    const a = hx(x, y, z); const b = hy(x, y, z); const c = hz(x, y, z);
    const ax = Math.abs(a);
    const blaze = 0.0022 + Math.max(0, 0.0125 - b) * 0.42;                 // 額から鼻へ、末広がりの白
    let g = ss(-0.001, 0.0012, ax - blaze + n * 0.0006) * ss(-0.0085, -0.004, b + ax * 0.12 - Math.max(0, c) * 0.05 + n * 0.001);
    if (c < 0.002) g = Math.max(g, ss(-0.009, -0.003, b + n * 0.001) * ss(0.002, -0.004, c));
    const m = ss(0.2, 0.75, Math.cos((ax - 0.0052) * 980)) * ss(0.0065, 0.0105, b);              // 額のしま
    const ch = ss(0.3, 0.8, Math.cos((b + 0.001) * 900 + ax * 160)) * ss(0.0135, 0.0175, ax) * ss(0.017, 0.012, c);   // ほおのしま
    return mix3(WHITE, mix3(GINGER, STRIPE, Math.max(m, ch) * 0.8), g);
  }
  // 胴：いちばん近い背骨の位置で、しまの番号を決める
  let bt = 0; let bd = 9;
  for (let i = 0; i < SPINE.length; i++) { const e = capsule(x, y, z, SPINE[i]); if (e < bd) { bd = e; bt = (i + SPINE[i].t) / SPINE.length; } }
  if (part === 'haunch') bt = 0.02 + (x + 0.07) * 2.2 + (0.05 - y) * 1.2;
  const s = ss(0.12, 0.62, Math.sin(bt * 58 + n * 0.9 + y * 45)) * ss(0.018, 0.034, y + n * 0.002);
  const g = ss(0.0135, 0.018, y + n * 0.0035 - ss(0.72, 0.95, bt) * 0.012);
  return mix3(WHITE, mix3(GINGER, STRIPE, s * 0.85), g);
};

// 毛の流れ：鼻先から後ろへ、背骨に沿って尾の先へ
const flow = (x, y, z, out) => {
  const { part, c } = near;
  if (part === 'head') { out.set(hx(x, y, z) * 26, hy(x, y, z) * 14 + 0.1, -0.75).transformDirection(HEAD); return out; }
  if (part === 'tail' && c) return out.set(c.dx, c.dy, c.dz).normalize();
  if (part === 'leg' && c) return out.set(c.dx, c.dy, c.dz).normalize();
  if (part === 'haunch') return out.set(-0.3, -0.7, 0.5).normalize();
  if (c) return out.set(-c.dx, -c.dy, -c.dz).normalize().add(v3(0, -0.55, 0)).normalize();
  return out.set(0, -1, 0);
};

// 耳：根もとが丸く前へ巻いた、薄い三角
function earG(side) {
  const U = 12; const Vn = 12;
  const pos = []; const nor = []; const col = []; const fur = []; const idx = [];
  const m = HEAD.clone().multiply(new THREE.Matrix4().compose(v3(side * 0.0132, 0.0128, -0.0015), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, side * 0.42, -side * 0.34, 'YXZ')), v3(1, 1, 1)));
  const P = (u, v, back) => {
    const w = 0.0098 * (1 - v ** 1.7) ** 0.85 + 0.0004;
    const cup = 0.0052 * (1 - v * 0.75);
    const th = back ? 0.0015 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - v * 0.6) + 0.0002 : 0;
    return v3(u * w + side * v * v * 0.0016, v * 0.0212 - 0.004, cup * u * u - 0.0034 * (1 - v) - v * v * 0.0008 - th);
  };
  for (const back of [0, 1]) {
    const base = pos.length / 3;
    for (let j = 0; j <= Vn; j++) for (let i = 0; i <= U; i++) {
      const u = (i / U) * 2 - 1; const v = j / Vn;
      const p = P(u, v, back);
      const du = P(Math.min(1, u + 0.02), v, back).sub(P(Math.max(-1, u - 0.02), v, back));
      const dv = P(u, Math.min(1, v + 0.02), back).sub(P(u, Math.max(0, v - 0.02), back));
      const n = du.cross(dv).normalize().multiplyScalar(back ? -1 : 1).transformDirection(m);
      p.applyMatrix4(m);
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      const edge = Math.max(ss(0.62, 0.95, Math.abs(u)), ss(0.72, 0.95, v));
      const c = back ? mix3(GINGER, STRIPE, 0.25 + v * 0.5) : mix3(mix3(PINK, [PINK[0] * 0.6, PINK[1] * 0.5, PINK[2] * 0.5], 1 - v), GINGER, edge);
      col.push(...c);
      fur.push(back ? 0.45 : edge * 0.4);
    }
    for (let j = 0; j < Vn; j++) for (let i = 0; i < U; i++) {
      const a = base + j * (U + 1) + i; const b = a + U + 1;
      if (back) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const up = v3(0, 1, 0).transformDirection(m);
  return { pos, nor, col, fur, idx, up };
}

export function buildCat(ctx, x, y, z, turn = 0) {
  const { body, ticks, lite, M } = ctx;
  const cat = new THREE.Group();
  cat.position.set(x, y, z);
  cat.rotation.y = turn;
  body.add(cat);

  // 頭の座標 (a,b) から、正面の表面の点を拾う
  const p = v3();
  const face = (a, b, lift = 0) => {
    let c = 0.045;
    for (let k = 0; k < 60; k++) {
      p.set(a, b, c).applyMatrix4(HEAD);
      const d = field(p.x, p.y, p.z);
      if (d < 0.00005) break;
      c -= d * 0.8;
    }
    return v3(a, b, c + lift).applyMatrix4(HEAD);
  };
  const bare = [];      // 毛を短くする所（目・鼻・口）
  const f = new Bag();
  const line = mat(0x33221b, { roughness: 0.6 });
  const nose = mat(0xc9786a, { roughness: 0.45 });
  for (const s of [-1, 1]) {
    // 閉じた目：下へふくらむ、ゆるい弧
    const eye = [];
    for (let k = 0; k <= 8; k++) { const u = k / 8; eye.push(face(s * lerp(0.0062, 0.0148, u), lerp(0.0008, 0.0022, u) - Math.sin(u * PI) * 0.0023, 0.0004)); }
    bare.push(...eye.map((q) => [q, 0.0022]));
    f.put(line, tube(eye, (u) => 0.00022 + 0.0005 * Math.sin(clamp(u, 0, 1) * PI) ** 0.6, { radial: 6, steps: 18 }));
    // 口
    const mouth = [face(0, -0.0084, 0.0002), face(s * 0.0012, -0.0101, 0.0002), face(s * 0.0032, -0.0112, 0.0002), face(s * 0.0056, -0.0104, 0.0002)];
    bare.push(...mouth.map((q) => [q, 0.0014]));
    f.put(line, tube(mouth, (u) => 0.00034 * (1 - u * 0.6), { radial: 5, steps: 10 }));
    // ひげ
    for (let k = 0; k < 3; k++) {
      const a = face(s * (0.0058 + k * 0.0006), -0.0066 - k * 0.0014);
      const d1 = v3(s * 0.9, 0.12 - k * 0.2, 0.42).transformDirection(HEAD);
      const d2 = v3(s * 1, -0.12 - k * 0.16, 0.05).transformDirection(HEAD);
      f.put(M.whisker || (M.whisker = mat(0xf6f0e4, { roughness: 0.5 })), tube([a, a.clone().addScaledVector(d1, 0.008), a.clone().addScaledVector(d1, 0.014).addScaledVector(d2, 0.008)], (u) => 0.00026 * (1 - u * 0.75), { radial: 4, steps: 8 }));
    }
  }
  {
    const q = face(0, -0.0046, -0.0002);
    bare.push([q, 0.0034]);
    const g = ballG(1, 12);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * 0.0027 * (0.68 + 0.42 * a.getY(i)), a.getY(i) * 0.0017, a.getZ(i) * 0.0014);
    g.computeVertexNormals();
    g.applyMatrix4(new THREE.Matrix4().extractRotation(HEAD).setPosition(q));
    f.put(nose, g);
    f.put(line, tube([face(0, -0.0062, 0.0002), face(0, -0.0074, 0.0002), face(0, -0.0086, 0.0002)], 0.0003, { radial: 5, steps: 6 }));
  }
  f.build(cat, { cast: false, receive: true });

  // ── 体の面と、頂点ごとの色・毛の長さ・毛の流れ・陰
  const { pos, idx, read, zone } = surface(lite ? 0.003 : 0.0025);
  const nor = []; const col = []; const fur = []; const comb = []; const rise = [];
  const n = v3(); const c = v3();
  const H = 0.0015;
  for (const [v0, v1, zx, zy, zz, zr] of zone) { focus(zx, zy, zz, zr); for (let i = v0 * 3; i < v1 * 3; i += 3) {
    const px = pos[i]; const py = pos[i + 1]; const pz = pos[i + 2];
    n.set(read(px + H, py, pz) - read(px - H, py, pz), read(px, py + H, pz) - read(px, py - H, pz), read(px, py, pz + H) - read(px, py, pz - H)).normalize();
    field(px, py, pz, true);
    const part = near.part;
    nor.push(n.x, n.y, n.z);
    let ao = 0;
    for (const h of [0.002, 0.005, 0.01, 0.018]) ao += clamp(read(px + n.x * h, py + n.y * h, pz + n.z * h) / h, 0, 1);
    ao = 0.42 + 0.58 * ss(0.15, 0.92, ao / 4);
    const k = coat(px, py, pz);
    col.push(k[0] * ao, k[1] * ao ** 1.15, k[2] * ao ** 1.25);
    flow(px, py, pz, c);
    c.addScaledVector(n, -c.dot(n));
    comb.push(c.x, c.y, c.z);
    let L = part === 'head' ? 0.5 : part === 'leg' ? 0.4 : part === 'tail' ? 1.05 : 1;
    for (const [q, r] of bare) L *= 0.12 + 0.88 * ss(r * 0.5, r * 1.5, Math.hypot(q.x - px, q.y - py, q.z - pz));
    fur.push(L * ss(0.0008, 0.004, py));
    rise.push(part === 'spine' ? ss(0.01, 0.05, py) * Math.exp(-(((px - 0.012) / 0.045) ** 2)) : 0);
  } }
  use = PARTS;
  for (const s of [-1, 1]) {
    const e = earG(s);
    const b = pos.length / 3;
    pos.push(...e.pos); nor.push(...e.nor); col.push(...e.col); fur.push(...e.fur);
    for (let i = 0; i < e.pos.length / 3; i++) { comb.push(e.up.x, e.up.y, e.up.z); rise.push(0); }
    for (const q of e.idx) idx.push(q + b);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aFur', new THREE.Float32BufferAttribute(fur, 1));
  g.setAttribute('aRise', new THREE.Float32BufferAttribute(rise, 1));
  g.setAttribute('aComb', new THREE.Float32BufferAttribute(comb, 3));

  // ── 毛：同じ面を少しずつ外へふくらませて重ね、毛の切り口だけを残す
  const LAYERS = 13;
  const uni = { uBreath: { value: 0 }, uFar: { value: 1 }, uLayers: { value: LAYERS } };
  const hair = (shell) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.45 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uni);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>
          attribute float aFur; attribute float aRise; attribute vec3 aComb;
          uniform float uBreath; uniform float uLayers; varying vec3 vRoot; varying float vH; varying float vFur;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vRoot = position; vFur = aFur;
          vH = ${shell ? `(float(gl_InstanceID) + 1.0) / uLayers` : '0.0'};
          transformed += normal * aRise * uBreath;
          transformed += normalize(normal + aComb * (0.35 + 1.15 * vH)) * (0.0036 * aFur * vH);`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform float uFar; varying vec3 vRoot; varying float vH; varying float vFur;
          vec3 h33(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }`)
        // 向きの決まらない点（細い先など）が、画面全体のにじみを壊さないように
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          if (!(dot(normal, normal) > 0.5)) normal = vec3(0.0, 0.0, 1.0);`)
        .replace('#include <opaque_fragment>', `if (any(isnan(outgoingLight)) || any(isinf(outgoingLight))) outgoingLight = diffuseColor.rgb * 0.3;
          #include <opaque_fragment>`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          ${shell ? `
          vec3 q = (vRoot + 0.5) * 1150.0;
          vec3 id = floor(q);
          vec3 r = h33(id);
          float tall = 0.45 + 0.55 * r.x;
          float d = length(fract(q) - 0.5 - (r - 0.5) * 0.35);
          if (vFur < 0.03 || vH > tall || d > 0.62 * (1.0 - 0.8 * vH / tall)) discard;
          diffuseColor.rgb *= mix(0.62, 1.16, vH) * (0.88 + 0.24 * r.z);` : `
          diffuseColor.rgb *= mix(mix(1.0, 0.66, clamp(vFur * 3.0, 0.0, 1.0)), 1.0, uFar);`}`);
    };
    m.customProgramCacheKey = () => `cat-${shell}`;
    return m;
  };
  const skin = add(cat, g, hair(false));
  skin.castShadow = true;
  skin.receiveShadow = true;
  const coatM = new THREE.InstancedMesh(g, hair(true), LAYERS);
  const I = new THREE.Matrix4();
  for (let k = 0; k < LAYERS; k++) coatM.setMatrixAt(k, I);
  coatM.receiveShadow = true;
  coatM.frustumCulled = false;
  coatM.raycast = () => {};
  coatM.visible = false;
  cat.add(coatM);

  // 画面の中で大きく見えているときだけ、毛を生やす
  const w = v3(); const e = v3();
  let big = 0;
  skin.onBeforeRender = (r, sc, cam) => {
    if (!cam.isPerspectiveCamera) return;
    w.setFromMatrixPosition(skin.matrixWorld);
    e.setFromMatrixPosition(cam.matrixWorld);
    big = 0.16 / (w.distanceTo(e) * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 2);   // 画面の高さに占める割合
  };
  ticks.push((t) => {
    uni.uBreath.value = (Math.sin(t * 1.5) * 0.5 + 0.5) * 0.0026;     // 寝息
    const k = ss(0.06, 0.13, big);
    coatM.visible = k > 0;
    coatM.count = uni.uLayers.value = Math.round(lerp(4, LAYERS, ss(0.2, 0.6, big)));   // 小さく見えるときは、層も少なくてよい
    uni.uFar.value = 1 - k;
  });
  return cat;
}
