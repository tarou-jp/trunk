// 家具の作り込みに使う形。本、繰形、足つきの幕板、弓なりの板、ひだのある幕、フィルムのリールなど。

import * as THREE from 'three';
import { PI, v3, extrude, tube, rrShape } from './parts.js';

// 四角の列から、面ごとに平らな法線の形を組む（各面は外から見て反時計回り）
function quadsG(quads) {
  const pos = [];
  for (const [a, b, c, d] of quads) pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

// 角丸の板（XY に広がり、厚みは z）。parts.js の plate より面が少ない。小さな鏡板や桟に
export const slab = (w, h, t, r = 0.004, bevel = 0.0015) => extrude(rrShape(w, h, r), t, bevel, { curveSegments: 3, bevelSegments: 1 });

// 四角い台のまわりを一周する繰形。prof は [張り出し, 高さ] を下から上へ。上下はふたをする
// w × d は張り出し 0 のときの大きさ。先細りの角脚にも使える
export function mitreG(w, d, prof) {
  const ring = ([o, y]) => [[-w / 2 - o, y, -d / 2 - o], [w / 2 + o, y, -d / 2 - o], [w / 2 + o, y, d / 2 + o], [-w / 2 - o, y, d / 2 + o]];
  const rs = prof.map(ring);
  const q = [];
  for (let i = 0; i < rs.length - 1; i++) for (let k = 0; k < 4; k++) {
    const n = (k + 1) % 4;
    q.push([rs[i][n], rs[i][k], rs[i + 1][k], rs[i + 1][n]]);
  }
  const a = rs[0];
  const z = rs[rs.length - 1];
  q.push([a[0], a[1], a[2], a[3]], [z[3], z[2], z[1], z[0]]);
  return quadsG(q);
}

// 立てた本。背が z = 0（手前）で、奥へ d。底が y = 0。表紙の内側に、ひとまわり小さい紙の束
// 返すのは { cover, pages, bands }（bands は背の帯。高さの割合で渡す）
export function bookG(w, h, d, bands = []) {
  const t = Math.min(0.0022, w * 0.16);
  const e = Math.min(w * 0.3, 0.0045);   // 背の丸み
  const s = new THREE.Shape();
  s.moveTo(-w / 2, d);
  s.lineTo(-w / 2, e);
  s.absellipse(0, e, w / 2, e, PI, PI * 2, false);
  s.lineTo(w / 2, d);
  s.lineTo(w / 2 - t, d);
  s.lineTo(w / 2 - t, e + t);
  s.lineTo(-w / 2 + t, e + t);
  s.lineTo(-w / 2 + t, d);
  s.closePath();
  const cover = extrude(s, h, 0.0008, { bevelSegments: 1, curveSegments: 3 }).rotateX(-PI / 2).translate(0, h / 2, 0);
  const dz = d - 0.0025 - e - t;
  const pages = new THREE.BoxGeometry(w - t * 2 - 0.0003, h - 0.0045, dz).translate(0, h / 2, -(e + t + dz / 2));
  const o = 0.0007;
  const bs = new THREE.Shape();
  bs.moveTo(-w / 2 - o, e + 0.005);
  bs.lineTo(-w / 2 - o, e);
  bs.absellipse(0, e, w / 2 + o, e + o, PI, PI * 2, false);
  bs.lineTo(w / 2 + o, e + 0.005);
  bs.closePath();
  const band = bands.length ? extrude(bs, 0.0032, 0, { curveSegments: 3 }).rotateX(-PI / 2) : null;
  return { cover, pages, bands: bands.map((f) => band.clone().translate(0, h * f, 0)) };
}

// 下を弓なりにくり抜いた幕板（XY に広がり、厚みは z。底が y = 0）。両端が足になる
export function archBoardG(w, h, t, rise, foot, bevel = 0.002) {
  const s = new THREE.Shape();
  const x0 = -w / 2 + foot;
  const k = Math.min(rise * 1.6, (w - foot * 2) * 0.3);
  s.moveTo(-w / 2, 0);
  s.lineTo(x0, 0);
  s.bezierCurveTo(x0 + k * 0.1, rise * 0.9, x0 + k * 0.5, rise, x0 + k, rise);
  s.lineTo(-x0 - k, rise);
  s.bezierCurveTo(-x0 - k * 0.5, rise, -x0 - k * 0.1, rise * 0.9, -x0, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  s.closePath();
  return extrude(s, t, bevel, { curveSegments: 6 });
}

// 上が山なりの板（寝台の頭板など）。肩は平らで、まんなかが盛りあがる。底が y = 0
export function camelG(w, h, rise, t, bevel = 0.003) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.bezierCurveTo(w * 0.36, h, w * 0.26, h + rise, 0, h + rise);
  s.bezierCurveTo(-w * 0.26, h + rise, -w * 0.36, h, -w / 2, h);
  s.closePath();
  return extrude(s, t, bevel, { curveSegments: 8 });
}

// [z, y] の輪郭を、x 方向の厚み t で押し出す（本棚の側板など）
export function sideG(pts, t, bevel = 0.002) {
  const s = new THREE.Shape();
  pts.forEach((p, i) => {
    if (p.length === 2) s[i ? 'lineTo' : 'moveTo'](p[0], p[1]);
    else s.quadraticCurveTo(p[0], p[1], p[2], p[3]);
  });
  s.closePath();
  return extrude(s, t, bevel, { curveSegments: 6 }).rotateY(-PI / 2);
}

// 引き出しの取っ手（両端を留めて、まんなかが垂れる）
export const bailG = (w, drop, r = 0.0016) => tube([v3(-w / 2, 0, 0), v3(-w / 2, -drop * 0.55, 0.004), v3(0, -drop, 0.006), v3(w / 2, -drop * 0.55, 0.004), v3(w / 2, 0, 0)], r, { radial: 5, steps: 10 });

// 鍵盤の一つ（四角すいの台）
export const keycapG = (wx = 1) => new THREE.CylinderGeometry(0.0047, 0.006, 0.0042, 4, 1).rotateY(PI / 4).scale(wx, 1, 1);

// 束ねた幕。外の端が x = 0、内へ dir（±1）の向きに広がる。底が y = 0、ひだは z
// tie の高さで絞られ、上は幅いっぱい、下はまっすぐ落ちる
export function drapeG(W, H, dir, { pleats = 5, amp = 0.008, tie = 0.42, waist = 0.5, foot = 0.62, nu = 8, nv = 16 } = {}) {
  const NU = pleats * nu;
  const pos = [];
  const uv = [];
  const idx = [];
  const ease = (a) => a * a * (3 - 2 * a);
  for (let j = 0; j <= nv; j++) {
    const v = j / nv;
    const k = v > tie ? waist + (1 - waist) * ease((v - tie) / (1 - tie)) ** 1.4 : waist + (foot - waist) * ease(1 - v / tie);
    const pinch = Math.exp(-(((v - tie) / 0.07) ** 2));   // 紐のところは、ひだが浅くなる
    for (let i = 0; i <= NU; i++) {
      const u = i / NU;
      const a = u * pleats * PI * 2;
      pos.push(dir * u * W * k, v * H, (Math.sin(a) * amp + Math.sin(a * 0.5 + v * 3) * amp * 0.35) * (1 - pinch * 0.6) + pinch * 0.004);
      uv.push(u, v);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < NU; i++) {
    const a = j * (NU + 1) + i;
    const b = a + 1;
    const c = a + NU + 2;
    const d = a + NU + 1;
    if (dir > 0) idx.push(a, b, c, a, c, d);
    else idx.push(a, c, b, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// 上の飾り幕。x に L、上端が y = 0。下の縁は半円が n 個並び、山のまんなかが手前へふくらむ
// 返すのは { cloth, hem }（hem は下の縁をなぞる点の列）
export function swagG(L, n, h0, h1, { amp = 0.012, nu = 10, nv = 5 } = {}) {
  const NU = n * nu;
  const pos = [];
  const uv = [];
  const idx = [];
  const hem = [];
  for (let j = 0; j <= nv; j++) {
    const v = j / nv;
    for (let i = 0; i <= NU; i++) {
      const u = i / NU;
      const q = (u * n) % 1;
      const lobe = i === NU ? 0 : Math.sqrt(Math.max(0, 1 - (q * 2 - 1) ** 2));
      const p = [(u - 0.5) * L, -v * (h0 + h1 * lobe), amp * lobe * v * (0.6 + 0.4 * v) + Math.sin(u * n * PI * 6) * 0.0016 * v];
      pos.push(...p);
      uv.push(u, 1 - v);
      if (j === nv) hem.push(v3(p[0], p[1], p[2] + 0.001));
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < NU; i++) {
    const a = j * (NU + 1) + i;
    const b = a + 1;
    const c = a + NU + 2;
    const d = a + NU + 1;
    idx.push(a, c, b, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return { cloth: g, hem };
}

// フィルムのリールの側板（XY に広がり、厚みは z）。穴が n 個
export function reelG(r, th, n = 5) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, 0, PI * 2, false);
  const hole = (hr, cx, cy) => { const p = new THREE.Path(); p.absarc(cx, cy, hr, 0, PI * 2, true); s.holes.push(p); };
  hole(r * 0.09, 0, 0);
  for (let i = 0; i < n; i++) hole(r * 0.24, Math.cos((i / n) * PI * 2) * r * 0.58, Math.sin((i / n) * PI * 2) * r * 0.58);
  return extrude(s, th, Math.min(0.0006, th / 3), { curveSegments: 22, bevelSegments: 1 });
}

// 上半分だけの丸い山（マウス、スリッパの甲など）。底が y = 0
export const moundG = (s = 12) => new THREE.SphereGeometry(1, s, Math.max(4, s >> 1), 0, PI * 2, 0, PI / 2);

// 座ぶとんのふくらみ。上の面のまんなかが k だけ盛りあがる
export const puff = (w, d, k) => (v, n) => { if (n.y > 0.3) v.y += k * Math.max(0, 1 - (2 * v.x / w) ** 2) * Math.max(0, 1 - (2 * v.z / d) ** 2); };

// 布・革・紙の一枚。左右の幅の中で、下のふち lo(x) と上のふち hi(x) を曲線で決め、面のふくらみを z(x, y) で決める。
// t は厚み（裏へ付く）。face なら表だけ。絵は、外枠いっぱいに貼られる
export function panelG({ x0, x1, lo, hi, z, t = 0.001, nu = 24, nv = 8, r = 0, face = false }) {
  const xs = [];
  for (let i = 0; i <= nu; i++) xs.push(x0 + ((x1 - x0) * i) / nu);
  if (r) for (const a of [0.15, 0.35, 0.6, 1]) { const d = r * (1 - Math.cos((a * PI) / 2)); xs.push(x0 + d, x1 - d); }
  xs.sort((a, b) => a - b);
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const x of xs) { y0 = Math.min(y0, lo(x)); y1 = Math.max(y1, hi(x)); }
  const pos = [];
  const uv = [];
  const idx = [];
  const n = xs.length;
  const grid = (off, flip) => {
    const s = pos.length / 3;
    for (const x of xs) for (let j = 0; j <= nv; j++) {
      const y = lo(x) + ((hi(x) - lo(x)) * j) / nv;
      pos.push(x, y, z(x, y) - off);
      uv.push((x - x0) / (x1 - x0), (y - y0) / (y1 - y0));
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < nv; j++) {
      const a = s + i * (nv + 1) + j;
      const b = a + nv + 1;
      if (flip) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  };
  grid(0, false);
  if (!face) {
    grid(t, true);
    // ふち
    const rim = [];
    for (let i = 0; i < n; i++) rim.push([xs[i], lo(xs[i])]);
    for (let j = 1; j <= nv; j++) rim.push([xs[n - 1], lo(xs[n - 1]) + ((hi(xs[n - 1]) - lo(xs[n - 1])) * j) / nv]);
    for (let i = n - 2; i >= 0; i--) rim.push([xs[i], hi(xs[i])]);
    for (let j = nv - 1; j >= 0; j--) rim.push([xs[0], lo(xs[0]) + ((hi(xs[0]) - lo(xs[0])) * j) / nv]);
    const s = pos.length / 3;
    for (const [x, y] of rim) for (const o of [0, t]) { pos.push(x, y, z(x, y) - o); uv.push((x - x0) / (x1 - x0), (y - y0) / (y1 - y0)); }
    for (let i = 0; i < rim.length - 1; i++) { const a = s + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// 同じ一枚の、もう一つの形（曲がったところ）。mesh.morphTargetInfluences[0] を 0→1 にすると曲がる
export function bendG(o, z2) {
  const g = panelG(o);
  const b = panelG({ ...o, z: z2 });
  g.morphAttributes.position = [b.attributes.position];
  g.morphAttributes.normal = [b.attributes.normal];
  return g;
}
// 角の丸み：ふちからの距離 d のところで、縦をどれだけ詰めるか
export const corner = (d, r) => (d >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)));

// 封蝋。垂れて、まん丸ではない。y = 0 のあたりのぎざぎざで割れる。[上半分, 下半分] を返し、並べると一つに見える（+z が表）
export function waxHalves(R = 0.021, T = 0.0062) {
  const n = 28;   // 半周の分割
  const prof = [[0.93, 0], [1, 0.2], [1.005, 0.45], [0.965, 0.74], [0.89, 0.95], [0.81, 1], [0.74, 0.9], [0.69, 0.66], [0.66, 0.6], [0.5, 0.59], [0.34, 0.59], [0.17, 0.59]];
  const jag = (x) => 0.0013 * Math.sin(x * 520 + 0.7) + 0.0009 * Math.sin(x * 1130 + 2);
  const at = (a, r, h) => {
    const k = r > 0.6 ? 1 + (0.055 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5 + 2.4)) * Math.min(1, (r - 0.6) / 0.2) : 1;
    const x = Math.cos(a) * r * R * k;
    const y = Math.sin(a) * r * R * k;
    return [x, y + jag(x) * Math.exp(-Math.abs(y) / 0.004), h * T];
  };
  const pos = [];
  const N = n * 2;
  for (const [r, h] of prof) for (let i = 0; i < N; i++) pos.push(...at((i / N) * PI * 2, r, h));
  const mid = pos.length / 3;
  pos.push(0, jag(0), 0.59 * T);
  const half = [[], []];
  for (let i = 0; i < N; i++) {
    const to = half[i < n ? 0 : 1];
    const j = (i + 1) % N;
    for (let p = 0; p < prof.length - 1; p++) { const a = p * N + i; const b = p * N + j; to.push(a, b, a + N, b, b + N, a + N); }
    to.push((prof.length - 1) * N + i, (prof.length - 1) * N + j, mid);
  }
  const whole = new THREE.BufferGeometry();
  whole.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  whole.setIndex([...half[0], ...half[1]]);
  whole.computeVertexNormals();
  const nor = whole.attributes.normal;
  return half.map((idx, s) => {
    const p = [];
    const m = [];
    for (const v of idx) { p.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); m.push(nor.getX(v), nor.getY(v), nor.getZ(v)); }
    // 割れ口と、裏
    const dir = s ? 1 : -1;
    const line = [];
    for (let q = 0; q < prof.length; q++) line.push(q * N);
    line.push(mid);
    for (let q = prof.length - 1; q >= 0; q--) line.push(q * N + n);
    const tri = (a, b, c, nx, ny, nz) => { p.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) m.push(nx, ny, nz); };
    const P = (v, z) => [pos[v * 3], pos[v * 3 + 1], z ?? pos[v * 3 + 2]];
    for (let q = 0; q < line.length - 1; q++) {
      const a = P(line[q]);
      const b = P(line[q + 1]);
      const a0 = P(line[q], 0);
      const b0 = P(line[q + 1], 0);
      if (s) { tri(a, a0, b, 0, dir, 0); tri(b, a0, b0, 0, dir, 0); } else { tri(a, b, a0, 0, dir, 0); tri(b, b0, a0, 0, dir, 0); }
    }
    for (let i = s * n; i < s * n + n; i++) tri(P(mid, 0), P((i + 1) % N, 0), P(i, 0), 0, 0, -1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(m, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((p.length / 3) * 2).fill(0), 2));
    return g;
  });
}
