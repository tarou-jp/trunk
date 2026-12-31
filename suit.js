// 宇宙服の形。古い時代の、手縫いの与圧服のつもり：
//   水色の丸い兜に三角の面、肩にのせた厚い当て物、ふくらんだ袖、銀の二重の輪、
//   腰の丸い口とじゃばらの管、片ひざの当て物、つま先が金属の長靴。
// 布は一続きの面として作り、縫い目・しわ・引きつれを、面そのものの凹凸で出す。
// 体の寸法は、腰の高さが原点、背丈がおよそ 1。動かすのは man.js。

import * as THREE from 'three';
import { mat, add, paint, mulberry, F_GOTHIC, Bag, rboxG } from './kit.js';
import { PI, v3, lathe, softBox, tube, onFace, extrude, ballG } from './parts.js';

export const SH = v3(0.124, 0.285, 0);     // 肩
export const HP = v3(0.054, -0.03, 0);     // 股
export const ARM = [0.165, 0.19];          // 上腕、ひじから手のひら
export const LEG = [0.205, 0.205];         // もも、すね（くるぶしまで）
export const SOLE = 0.045;                 // くるぶしから靴底

const { clamp, lerp } = THREE.MathUtils;
const smooth = (a, b, x) => { const p = clamp((x - a) / (b - a), 0, 1); return p * p * (3 - 2 * p); };
const bell = (x, w) => Math.exp(-((x / w) ** 2));
const pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;

// 表 [y, 値, 値…]（y は大きい順）を、なめらかにつないで引く
const table = (tab) => (y) => {
  let i = 0;
  while (i < tab.length - 2 && y < tab[i + 1][0]) i++;
  const a = tab[Math.max(0, i - 1)]; const b = tab[i]; const c = tab[i + 1]; const d = tab[Math.min(tab.length - 1, i + 2)];
  const h = b[0] - c[0];
  const t = clamp((b[0] - y) / h, 0, 1);
  const out = [];
  for (let k = 1; k < b.length; k++) {
    const m0 = ((c[k] - a[k]) / (a[0] - c[0] || 1)) * h;
    const m1 = ((d[k] - b[k]) / (b[0] - d[0] || 1)) * h;
    out.push(((2 * t - 3) * t * t + 1) * b[k] + ((t - 2) * t + 1) * t * m0 + (3 - 2 * t) * t * t * c[k] + (t - 1) * t * t * m1);
  }
  return out;
};

// 一周する面。f(u, a, o) が、輪 u（0〜1）・角度 a の点 o.p と、くぼみ o.d（負 = へこみ）を決める
function skinG(rows, segs, f) {
  const pos = []; const uv = []; const col = []; const idx = [];
  const o = { p: v3(), d: 0, u: 0, v: 0 };
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= segs; j++) {
    const a = ((j % segs) / segs) * PI * 2;
    o.d = 0; o.u = j / segs; o.v = 1 - i / rows;
    f(i / rows, a, o);
    pos.push(o.p.x, o.p.y, o.p.z);
    uv.push(o.u, o.v);
    const c = clamp(1 + o.d * 80, 0.5, 1.07);   // しわの底は暗い
    col.push(c, c * 0.99, c * 0.97);
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < segs; j++) {
    const a = i * (segs + 1) + j;
    const b = a + segs + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const p = v3();
  for (let i = 0; i <= rows; i++) {      // つなぎ目の法線をそろえる
    const a = i * (segs + 1);
    const b = a + segs;
    p.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, p.x, p.y, p.z);
    n.setXYZ(b, p.x, p.y, p.z);
  }
  return g;
}
// 左右を裏返す
function mirror(g) {
  const h = g.clone();
  h.scale(-1, 1, 1);
  const ix = h.index;
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); }
  return h;
}

// ───────────────────────── 上着

const TRUNK = table([
  // y,     半幅,   奥行,  角ばり
  [0.348, 0.056, 0.056, 2.0],
  [0.334, 0.068, 0.064, 2.05],
  [0.312, 0.093, 0.076, 2.2],
  [0.285, 0.109, 0.087, 2.4],
  [0.245, 0.115, 0.096, 2.55],
  [0.19, 0.117, 0.1, 2.6],
  [0.13, 0.116, 0.098, 2.6],
  [0.07, 0.114, 0.095, 2.55],
  [0.01, 0.118, 0.095, 2.5],
  [-0.03, 0.121, 0.097, 2.45],
  [-0.05, 0.122, 0.098, 2.4],
]);
const trunkFold = (y, a) => {
  const c = Math.cos(a);
  const s = Math.abs(Math.sin(a));
  let d = 0;
  // 胸の下の、横に細かく寄せた縫い
  for (let k = 0; k < 4; k++) d -= 0.0032 * bell(y - (0.112 + k * 0.0135 + 0.0014 * Math.sin(a * 4 + k * 2)), 0.0034) * smooth(0.12, 0.45, c);
  // わきから斜めに走る引きつれ
  d += 0.0032 * Math.sin(y * 74 + s * 9 + a * 1.3) * smooth(0.45, 0.95, s) * smooth(0.3, 0.2, y) * smooth(-0.05, 0.02, y);
  // 腹と背のたるみ
  d += 0.0024 * Math.sin(y * 46 + 1.7 * Math.sin(a * 2 + 0.6) + a) * smooth(0.1, 0.05, y) * smooth(-0.045, 0, y);
  d += 0.0016 * Math.sin(a * 5 + y * 26) * smooth(0.33, 0.27, y);
  // 裾の折り返し
  d -= 0.003 * bell(y + 0.032, 0.0035);
  d += 0.0018 * smooth(-0.034, -0.042, y);
  return d;
};
const onTrunk = (y, a, lift, o) => {
  const [w, d, n] = TRUNK(y);
  const e = 2 / n;
  const sx = pw(Math.sin(a), e); const cz = pw(Math.cos(a), e);
  const nx = sx / w; const nz = cz / d;
  const l = Math.hypot(nx, nz) || 1;
  o.set(w * sx + (nx / l) * lift, y, d * cz + (nz / l) * lift);
  return o;
};
const jacketG = (k) => {
  const tail = [[-0.0545, -0.002], [-0.055, -0.009], [-0.03, -0.02]];   // 裾の裏へ
  const main = Math.round(118 * k);
  const rows = main + tail.length;
  return skinG(rows, Math.round(84 * k), (u, a, o) => {
    const i = Math.round(u * rows);
    if (i <= main) {
      const y = lerp(0.348, -0.05, i / main);
      o.d = trunkFold(y, a);
      onTrunk(y, a, o.d, o.p);
    } else {
      const [y, lift] = tail[i - main - 1];
      onTrunk(-0.05, a, lift, o.p).y = y;
      o.d = -0.004;
    }
  });
};

// ───────────────────────── 袖・ズボン（骨二本で曲げる）

const SLEEVE = table([[0.058, 0.004], [0.052, 0.034], [0.03, 0.062], [-0.015, 0.0765], [-0.075, 0.081], [-0.14, 0.0775], [-0.2, 0.0715], [-0.24, 0.062], [-0.258, 0.0515], [-0.27, 0.0445], [-0.285, 0.041], [-0.3, 0.04]]);
const sleeveFold = (y, a, s) => {
  const inn = Math.cos(a);          // 1 = ひじの内側
  let d = 0;
  for (const [y0, k, w] of [[-0.128, 0.0055, 0.007], [-0.152, 0.008, 0.008], [-0.178, 0.0085, 0.008], [-0.204, 0.0055, 0.007]]) {
    d -= k * bell(y - y0 - 0.007 * Math.sin(a * 2 + y0 * 90 + s), w) * smooth(-0.35, 0.8, inn);
  }
  d += 0.0028 * Math.sin(y * 62 + 2 * Math.sin(a * 2 + s * 1.4) + s) * smooth(0.03, -0.03, y);
  d += 0.0019 * Math.sin(a * 3 + y * 34 + s * 2);
  d -= 0.003 * bell(y + 0.088, 0.0034);                                  // 上腕の横の縫い目
  d += 0.0024 * Math.sin(a * 13 + s) * smooth(-0.225, -0.25, y) * smooth(-0.272, -0.255, y);         // 輪に寄せたひだ
  return d;
};
const PANTS = table([[0.03, 0.004], [0.026, 0.048], [0.004, 0.068], [-0.045, 0.0745], [-0.11, 0.0715], [-0.17, 0.067], [-0.225, 0.0645], [-0.28, 0.0615], [-0.306, 0.0585], [-0.322, 0.0515], [-0.345, 0.047], [-0.366, 0.045]]);
const pantsFold = (y, a, s) => {
  const front = Math.cos(a);        // 1 = ひざの側
  let d = 0;
  for (const [y0, k] of [[-0.182, 0.0055], [-0.205, 0.0075], [-0.23, 0.0055]]) d -= k * bell(y - y0 - 0.006 * Math.sin(a * 2 + s), 0.0075) * smooth(0.2, -0.8, front);
  // すねの、横に重なる細かいしわ
  d += 0.0042 * Math.sin((y * PI * 2) / 0.0185 + 1.6 * Math.sin(a + s) + 0.8 * Math.sin(a * 3)) * smooth(-0.232, -0.256, y) * smooth(-0.325, -0.31, y);
  // 足の付け根から外へ流れるしわ
  d += 0.0028 * Math.sin(y * 52 - Math.abs(Math.sin(a / 2)) * 7 + s) * smooth(-0.21, -0.1, y);
  d += 0.0017 * Math.sin(a * 3 + y * 28 + s * 3);
  return d;
};
function limbG(R, fold, L1, side, bend, rows, segs) {
  const y0 = 0.058; const top = R === PANTS ? 0.03 : y0; const bot = R === PANTS ? -0.366 : -0.3;
  const g = skinG(rows, segs, (u, a, o) => {
    const y = lerp(top, bot, u ** 1.04);
    o.d = fold(y, a, side) * smooth(top, top - 0.03, y);
    const r = R(y)[0] + o.d;
    o.p.set(Math.sin(a) * r, y, Math.cos(a) * r);
    if (side < 0) o.u = 1 - o.u;      // 外側の線が、どちらの手足でも外を向くように
    o.v = 1 - (top - y) / (top - bot);
  });
  const p = g.attributes.position;
  const si = []; const sw = [];
  for (let i = 0; i < p.count; i++) { const w = smooth(-L1 + bend, -L1 - bend, p.getY(i)); si.push(0, 1, 0, 0); sw.push(1 - w, w, 0, 0); }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return g;
}

// ───────────────────────── 兜

const HR = [0.103, 0.101, 0.108];
const onHelm = (az, el, lift, o) => {
  const x = Math.sin(az) * Math.cos(el); const y = Math.sin(el); const z = Math.cos(az) * Math.cos(el);
  const l = Math.hypot(x / HR[0], y / HR[1], z / HR[2]);
  return o.set(x * HR[0] + (x / HR[0] / l) * lift, y * HR[1] + (y / HR[1] / l) * lift, z * HR[2] + (z / HR[2] / l) * lift);
};
// 面の輪郭：上のふちが広く、下で一点に集まる三角。角は丸い
const EDGE = (() => {
  const A = [[-1.02, 0.44], [1.02, 0.44], [0, -0.74]];
  const s = new THREE.Path();
  const at = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  s.moveTo(...at(A[0], A[1], 0.1));
  s.quadraticCurveTo(0, 0.62, ...at(A[0], A[1], 0.9));
  s.quadraticCurveTo(...A[1], ...at(A[1], A[2], 0.13));
  s.quadraticCurveTo(0.62, -0.2, ...at(A[1], A[2], 0.9));
  s.quadraticCurveTo(...A[2], ...at(A[2], A[0], 0.1));
  s.quadraticCurveTo(-0.62, -0.2, ...at(A[2], A[0], 0.87));
  s.quadraticCurveTo(...A[0], ...at(A[0], A[1], 0.1));
  return s;
})();
const faceG = (rings, N) => {        // rings: [輪郭に対する大きさ, 浮き]。外から内へ
  const pts = EDGE.getSpacedPoints(N);
  const g = skinG(rings.length - 1, N, (u, a, o) => {
    const [k, lift] = rings[Math.round(u * (rings.length - 1))];
    const q = pts[Math.round((a / (PI * 2)) * N) % N];
    const az = q.x * k; const el = 0.1 + (q.y - 0.1) * k;
    onHelm(az, el, lift, o.p);
    o.u = az / 2.4 + 0.5; o.v = (el + 0.8) / 1.45;
  });
  return g;
};

// ───────────────────────── 帯・留め具

// 面に沿う平たい帯。path は [点, 面の向き] の並び
const bandG = (path, w, th) => {
  const pos = [];
  const c = path.map(([p, n], i) => {
    const t = (path[i + 1] || path[i])[0].clone().sub((path[i - 1] || path[i])[0]).normalize();
    const b = v3().crossVectors(t, n).normalize().multiplyScalar(w / 2);
    const h = n.clone().multiplyScalar(th);
    return [p.clone().add(b), p.clone().add(b).add(h), p.clone().sub(b).add(h), p.clone().sub(b)];
  });
  const quad = (a, b, d, e) => { for (const q of [a, d, b, b, d, e]) pos.push(q.x, q.y, q.z); };
  for (let i = 0; i < c.length - 1; i++) for (let k = 0; k < 3; k++) quad(c[i][k], c[i][k + 1], c[i + 1][k], c[i + 1][k + 1]);
  quad(c[0][0], c[0][3], c[0][1], c[0][2]);
  const z = c[c.length - 1];
  quad(z[0], z[1], z[3], z[2]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
};

const KHAKI = '#b9ab80';
const AQUA = '#3b9a9c';

export function buildSuit(ctx, man, monogram) {
  const { M, cloth, lite } = ctx;
  const k = lite ? 0.78 : 1;

  // ── 布の絵：使いこんだむら、縫い目、外側の水色の線
  const suitTex = ({ stripe = null, seams = [], cross = [] }, seed) => paint(lite ? 256 : 512, lite ? 512 : 1024, (g, w, h) => {
    const u = w / 256;
    g.fillStyle = KHAKI;
    g.fillRect(0, 0, w, h);
    const r = mulberry(seed);
    for (let i = 0; i < 150; i++) {
      const x = r() * w; const y = r() * h; const s = (10 + r() * 48) * u;
      const dark = r() < 0.58;
      const al = dark ? 0.12 : 0.13;
      for (const wx of [x - w, x, x + w]) {
        const c = g.createRadialGradient(wx, y, 0, wx, y, s);
        const rgb = dark ? '92,80,48' : '240,230,196';
        c.addColorStop(0, `rgba(${rgb},${al})`);
        c.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = c;
        g.fillRect(wx - s, y - s, s * 2, s * 2);
      }
    }
    const seam = (horiz, at, from, to) => {
      const line = (o, lw, c, dash) => {
        g.strokeStyle = c; g.lineWidth = lw * u; g.setLineDash(dash ? [5 * u, 3.4 * u] : []);
        g.beginPath();
        if (horiz) { g.moveTo(from * w, at * h + o * u); g.lineTo(to * w, at * h + o * u); } else { g.moveTo(at * w + o * u, from * h); g.lineTo(at * w + o * u, to * h); }
        g.stroke();
      };
      line(0, 1.6, 'rgba(58,48,26,0.75)');
      line(1.6, 1, 'rgba(255,246,214,0.3)');
      line(-4, 0.9, 'rgba(76,64,36,0.6)', true);
      line(4.4, 0.9, 'rgba(76,64,36,0.6)', true);
      g.setLineDash([]);
    };
    for (const [at, a, b] of seams) seam(false, at, a, b);
    for (const [at, a, b] of cross) seam(true, at, a, b);
    if (stripe) {
      const [cx, half, a, b] = stripe;
      const x = cx * w; const hw = half * w;
      g.fillStyle = AQUA;
      g.fillRect(x - hw, a * h, hw * 2, (b - a) * h);
      const sh = g.createLinearGradient(x - hw, 0, x + hw, 0);
      sh.addColorStop(0, 'rgba(10,40,44,0.45)'); sh.addColorStop(0.18, 'rgba(255,255,255,0.10)'); sh.addColorStop(0.82, 'rgba(255,255,255,0.06)'); sh.addColorStop(1, 'rgba(10,40,44,0.45)');
      g.fillStyle = sh;
      g.fillRect(x - hw, a * h, hw * 2, (b - a) * h);
      g.strokeStyle = 'rgba(214,238,232,0.55)'; g.lineWidth = 0.9 * u; g.setLineDash([5 * u, 3.4 * u]);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * (hw - 3 * u), a * h); g.lineTo(x + s * (hw - 3 * u), b * h); g.stroke(); }
      g.setLineDash([]);
      g.fillStyle = 'rgba(40,34,18,0.7)';
      for (const s of [-1, 1]) g.fillRect(x + s * hw - 0.8 * u, a * h, 1.6 * u, (b - a) * h);
    }
  });

  // ── 素材
  const weave = (m, u, v) => { m.normalMap = m.normalMap.clone(); m.normalMap.repeat.set(u, v); m.normalMap.needsUpdate = true; m.vertexColors = true; return m; };
  const soft = { sheen: 0.25, bump: 0.38 };
  const jackM = weave(cloth(0xffffff, { map: suitTex({ seams: [[0.25, 0.1, 1], [0.75, 0.1, 1], [0.5, 0, 1]], cross: [[0.2, 0.3, 0.7]] }, 11), ...soft }), 22, 14);
  const armM = weave(cloth(0xffffff, { map: suitTex({ stripe: [0.25, 0.052, 0, 0.93], seams: [[0.62, 0, 1]], cross: [[0.408, 0, 1]] }, 23), ...soft }), 15, 13);
  const legM = weave(cloth(0xffffff, { map: suitTex({ stripe: [0.25, 0.04, 0, 0.6], seams: [[0.75, 0, 1]], cross: [[0.62, 0, 1]] }, 37), ...soft }), 14, 13);
  const padM = cloth(0xffffff, { map: paint(256, 512, (g, w, h) => {
    g.fillStyle = '#c4b68b'; g.fillRect(0, 0, w, h);
    const r = mulberry(5);
    for (let i = 0; i < 60; i++) {
      const x = r() * w; const y = r() * h; const s = 20 + r() * 60;
      const c = g.createRadialGradient(x, y, 0, x, y, s);
      c.addColorStop(0, r() < 0.6 ? 'rgba(100,86,52,0.12)' : 'rgba(255,248,224,0.14)'); c.addColorStop(1, 'rgba(120,100,60,0)');
      g.fillStyle = c; g.fillRect(x - s, y - s, s * 2, s * 2);
    }
    g.fillStyle = AQUA; g.fillRect(0, h * 0.43, w, h * 0.14);
    g.fillStyle = 'rgba(40,34,18,0.65)'; g.fillRect(0, h * 0.43, w, 3); g.fillRect(0, h * 0.57 - 3, w, 3);
    // ふちの縫い目
    g.strokeStyle = 'rgba(58,48,26,0.8)'; g.lineWidth = 3; g.strokeRect(w * 0.13, h * 0.058, w * 0.74, h * 0.884);
    g.strokeStyle = 'rgba(76,64,36,0.7)'; g.lineWidth = 2; g.setLineDash([8, 5]); g.strokeRect(w * 0.17, h * 0.076, w * 0.66, h * 0.848); g.setLineDash([]);
  }), ...soft });
  padM.userData = {};       // 絵の向きは、形についている座標に任せる
  weave(padM, 9, 15).vertexColors = false;
  const olive = cloth(0x77704a, { size: 0.05, sheen: 0.2, bump: 0.4 });
  const web = cloth(0x33342c, { size: 0.05, sheen: 0.2, bump: 0.6 });
  const chrome = mat(0xdfe8ea, { roughness: 0.2, metalness: 1, envMapIntensity: 2.4 });
  const gun = mat(0x3a3e40, { roughness: 0.42, metalness: 0.7 });
  const aquaM = mat(0x2f8c90, { roughness: 0.5 });
  const helmM = new THREE.MeshPhysicalMaterial({ color: 0x8fc9b4, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.18 });
  const bezel = mat(0x20292d, { roughness: 0.4, metalness: 0.25 });
  const gloveM = mat(0x2d3034, { roughness: 0.55 });
  const bootM = mat(0x857a48, { roughness: 0.5 });
  const rubber = mat(0x23241f, { roughness: 0.85 });
  const packM = mat(0x8fa7a4, { roughness: 0.55 });
  const orange = mat(0xd4562b, { roughness: 0.6 });

  const part = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = add(parent, geo, m, x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
  const T = (y, a, lift = 0) => {     // 上着の上の点と、その向き
    const p = onTrunk(y, a, lift, v3());
    const du = onTrunk(y, a + 0.02, lift, v3()).sub(onTrunk(y, a - 0.02, lift, v3()));
    const dv = onTrunk(y + 0.004, a, lift, v3()).sub(onTrunk(y - 0.004, a, lift, v3()));
    return [p, v3().crossVectors(du, dv).normalize()];
  };

  // ── 上着・腰
  part(man, jacketG(k), jackM);
  part(man, skinG(Math.round(34 * k), Math.round(48 * k), (u, a, o) => {
    const y = lerp(0.0, -0.105, u);
    const q = Math.sqrt(Math.max(0, 1 - smooth(-0.045, -0.105, y) ** 2 * 0.999));
    o.d = 0.002 * Math.sin(a * 4 + y * 60) - 0.004 * bell(Math.sin(a), 0.07) * (Math.cos(a) > 0 ? 1 : 0.6);   // 前と後ろの、まんなかの縫い目
    o.p.set(Math.sin(a) * (0.112 * q + o.d), y, Math.cos(a) * (0.083 * q + o.d));
  }), jackM);

  const tb = new Bag();
  // 袖ぐり：上着の横に沿う、水色の太い縫い紐
  for (const s of [-1, 1]) {
    const ring = [];
    for (let i = 0; i < 28; i++) {
      const t = (i / 28) * PI * 2;
      const y = 0.252 + 0.075 * Math.sin(t);
      const [w, d, n] = TRUNK(y);
      const z = 0.071 * Math.cos(t);
      ring.push(v3(s * (w * Math.max(0, 1 - Math.abs(z / d) ** n) ** (1 / n) + 0.001), y, z));
    }
    tb.put(aquaM, tube(ring, 0.0052, { closed: true, radial: 7, steps: 60 }));
  }
  // 襟もとの銀の輪
  tb.put(chrome, lathe([[0.056, 0.332], [0.076, 0.332], [0.0785, 0.335], [0.0785, 0.3405], [0.075, 0.3435], [0.0735, 0.345], [0.0765, 0.3475], [0.0785, 0.35], [0.0785, 0.355], [0.075, 0.359], [0.06, 0.361]], 44));
  tb.put(gun, lathe([[0.0738, 0.3425], [0.0752, 0.3445], [0.0738, 0.3465]], 44));

  tb.put(rubber, new THREE.SphereGeometry(0.0645, 32, 10, 0, PI * 2, 0, PI / 2), 0, 0.358, 0.004);     // 兜との隙間をふさぐ、黒い膜

  // 帯と留め金。y を帯の向きに取る
  const buckle = (p, n, dir, w, h) => {
    const at = (g) => tb.put(gun, onFace(g, p, n, dir));
    for (const s of [-1, 1]) {
      at(rboxG(0.0042, h, 0.0062, 0.0015).translate(s * (w / 2 + 0.001), 0, 0.005));
      at(rboxG(w + 0.005, 0.0042, 0.0062, 0.0015).translate(0, s * (h / 2 - 0.002), 0.005));
    }
    at(rboxG(w * 0.78, h * 0.42, 0.006, 0.0018).translate(0, h * 0.02, 0.0055));
  };
  const strap = (m, a, b, w, ends) => {
    const path = [];
    for (let i = 0; i <= 14; i++) path.push(T(lerp(a[1], b[1], i / 14), lerp(a[0], b[0], i / 14), 0.0022));
    tb.put(m, bandG(path, w, 0.0032));
    const [p, n] = path[7];
    const dir = path[9][0].clone().sub(path[5][0]).normalize();
    buckle(p, n, dir, w, w * 1.25);
    // 先を縫いつけた布
    const [q, qn] = path[ends];
    tb.put(olive, onFace(rboxG(w * 1.35, w * 1.3, 0.005, 0.0018), q, qn, dir));
  };
  for (const s of [-1, 1]) {
    strap(web, [s * 0.86, 0.325], [s * 0.42, 0.262], 0.021, 13);
    strap(olive, [s * 1.9, 0.03], [s * 0.62, 0.088], 0.021, 13);
  }

  // 左右の胸にまたがる布の記章：橙の文字。トランクの頭文字と同じもの
  {
    const draw = (g, w, h) => {
      const m = 10; const cut = h * 0.42;
      const trap = (o) => { g.beginPath(); g.moveTo(m + o, m + o); g.lineTo(w - m - o, m + o); g.lineTo(w - m - cut - o * 0.6, h - m - o); g.lineTo(m + cut + o * 0.6, h - m - o); g.closePath(); };
      g.lineJoin = 'round';
      trap(0); g.fillStyle = '#d9b264'; g.fill(); g.strokeStyle = '#d9b264'; g.lineWidth = 12; g.stroke();
      trap(9); g.fillStyle = '#5f5a3a'; g.fill();
      g.save(); trap(9); g.clip();
      const lg = g.createLinearGradient(0, 0, 0, h);
      lg.addColorStop(0, '#f0683a'); lg.addColorStop(1, '#c84322');
      g.font = `900 ${h * 0.92}px ${F_GOTHIC}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 9; g.strokeStyle = '#e6c073';
      g.strokeText(monogram, w / 2, h * 0.5); g.fillStyle = lg; g.fillText(monogram, w / 2, h * 0.5);
      g.restore();
    };
    const badge = mat(0xffffff, { map: paint(512, 208, draw), roughness: 0.7, alphaTest: 0.5 });
    ctx.redraws.push(() => { badge.map = paint(512, 208, draw); badge.needsUpdate = true; });
    const g = new THREE.PlaneGeometry(1, 1, 24, 6);
    const p = g.attributes.position; const q = v3();
    for (let i = 0; i < p.count; i++) {
      onTrunk(0.222 + p.getY(i) * 0.052, p.getX(i) * 1.02, 0.0048, q);
      p.setXYZ(i, q.x, q.y, q.z);
    }
    g.computeVertexNormals();
    const o = add(man, g, badge);
    o.receiveShadow = true;
  }

  // ── 背中の荷：硬い殻に、橙の枠。太い管が襟へ
  {
    const z = -0.123;
    tb.put(packM, softBox(0.176, 0.235, 0.07, 0.032, { sx: 14, sy: 14, sz: 8 }), 0, 0.17, z);
    tb.put(bezel, lathe([[0, 0], [0.05, 0], [0.054, 0.003], [0.054, 0.008], [0.05, 0.011], [0.046, 0.0075], [0, 0.0075]], 36), 0, 0.2, z - 0.033, [-PI / 2, 0, 0]);
    for (let i = -3; i <= 3; i++) tb.put(gun, rboxG(2 * Math.sqrt(0.043 ** 2 - (i * 0.0112) ** 2), 0.0046, 0.006, 0.0018), 0, 0.2 + i * 0.0112, z - 0.0415);
    for (const s of [-1, 1]) {
      tb.put(orange, softBox(0.018, 0.246, 0.078, 0.0085, { sx: 3, sy: 12, sz: 8 }), s * 0.069, 0.17, z);
      tb.put(chrome, lathe([[0, 0], [0.011, 0], [0.011, 0.01], [0.007, 0.014], [0.007, 0.02], [0, 0.02]], 14), s * 0.034, 0.284, z - 0.004);
      tb.put(rubber, tube([v3(s * 0.034, 0.298, z - 0.004), v3(s * 0.034, 0.33, z), v3(s * 0.032, 0.346, z + 0.026), v3(s * 0.028, 0.344, -0.068)], (u) => 0.0072 + 0.0014 * Math.sin(u * 95), { radial: 9, steps: 90 }));
    }
    for (const x of [-0.03, 0, 0.03]) tb.put(gun, lathe([[0, 0], [0.0075, 0], [0.0075, 0.004], [0.005, 0.0065], [0, 0.0065]], 14), x, 0.1, z - 0.034, [-PI / 2, 0, 0]);
  }
  // 首の後ろに立つ、厚い当て物ふたつ
  for (const s of [-1, 1]) {
    const g = softBox(0.074, 0.074, 0.03, 0.0145, { sx: 10, sy: 10, sz: 5, bump: (v) => { v.z += v.x * v.x * 6; } });
    tb.put(padM, g, s * 0.047, 0.368, -0.139, [-0.16, s * 0.34, 0]);
  }
  tb.build(man, { cast: true, receive: true });

  // ── 肩にのせる当て物。腕を上げると、一緒に持ち上がる
  const PIV = v3(0.064, 0.338, 0);
  const padG = softBox(0.094, 0.034, 0.21, 0.012, { sx: 18, sy: 6, sz: 34, bump: (v, n) => {
    const t = clamp(v.x / 0.094 + 0.5, 0, 1);         // 0 = 首、1 = 肩先
    const s = clamp(v.z / 0.21 + 0.5, 0, 1);          // 1 = 前
    const rim = Math.min(t, 1 - t) * 0.094; const rim2 = Math.min(s, 1 - s) * 0.21;
    const e = Math.min(rim, rim2);
    let h = v.y * (0.72 + 0.5 * smooth(0, 0.03, e));
    if (n.y > 0.4) h -= 0.0024 * bell(e - 0.0115, 0.0028);                      // ふちに沿った縫い目
    const a = lerp(2.62, 0.44, s);
    const R = lerp(0.077, 0.19, t);
    const drop = 0.036 * t * t + 0.014 * smooth(0.65, 1, s) + 0.004 * smooth(0.2, 0, s);
    v.set(Math.sin(a) * R * 1.02 - PIV.x, 0.352 - drop + h - PIV.y, Math.cos(a) * R * 0.92);
  } });
  const uvp = padG.attributes.uv;       // 線が当て物を横切るように
  uvp.needsUpdate = true;
  const pads = [1, -1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * PIV.x, PIV.y, 0);
    man.add(g);
    part(g, s > 0 ? padG : mirror(padG), padM);
    return g;
  });

  // ── 頭
  const head = new THREE.Group();
  head.position.set(0, 0.36, 0.004);
  man.add(head);
  const CY = 0.077;
  const q = v3();
  const helm = part(head, skinG(Math.round(44 * k), Math.round(64 * k), (u, a, o) => { onHelm(a, lerp(PI / 2 - 0.001, -0.98, u), 0, o.p); }), helmM, 0, CY, 0);
  helm.geometry.deleteAttribute('color');
  part(head, faceG([[1.27, -0.0015], [1.25, 0.004], [1.2, 0.0068], [1.09, 0.0068], [1.05, 0.0056], [1.02, 0.0025], [1.0, 0.0005]], 108), bezel, 0, CY, 0);
  {
    const sky = paint(256, 160, (g, w, h) => {      // 面に映りこむ、よその空
      const c = g.createLinearGradient(0, 0, w * 0.25, h);
      c.addColorStop(0, '#3f6d8c'); c.addColorStop(0.35, '#1c3850'); c.addColorStop(0.7, '#0b1622'); c.addColorStop(1, '#05090f');
      g.fillStyle = c; g.fillRect(0, 0, w, h);
      const r = mulberry(3);
      for (let i = 0; i < 26; i++) {
        const x = w * (0.1 + r() * 0.8); const y = h * (0.12 + r() * 0.3) + (x - w / 2) * 0.12; const s = 10 + r() * 30;
        const m = g.createRadialGradient(x, y, 0, x, y, s);
        m.addColorStop(0, 'rgba(190,222,236,0.13)'); m.addColorStop(1, 'rgba(190,222,236,0)');
        g.fillStyle = m; g.save(); g.translate(0, y); g.scale(1, 0.4); g.translate(0, -y); g.fillRect(x - s, y - s, s * 2, s * 2); g.restore();
      }
    });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x060a10, roughness: 0.1, metalness: 0.2, envMapIntensity: 1.8, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0xffffff, emissiveMap: sky, emissiveIntensity: 0.42 });
    part(head, faceG([[1.03, 0.0016], [0.9, 0.0022], [0.75, 0.0027], [0.6, 0.003], [0.45, 0.0032], [0.3, 0.0033], [0.15, 0.0034], [0.001, 0.0034]], 108), glass, 0, CY, 0);
  }
  {
    const hb = new Bag();
    // 耳から耳へ渡る継ぎ目と、額の細い溝
    const arc = (az, e0, e1, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const e = lerp(e0, e1, i / n); return onHelm(e > PI / 2 ? az + PI : az, e > PI / 2 ? PI - e : e, 0.0002, v3()).setY(onHelm(az, e, 0.0002, q).y + CY); });
    hb.put(bezel, tube(arc(PI / 2, 0.24, PI - 0.24, 44), 0.0013, { radial: 6, steps: 70 }));
    for (const [e, w] of [[0.86, 0.34], [0.94, 0.24]]) hb.put(bezel, tube(Array.from({ length: 13 }, (_, i) => { const x = lerp(-w, w, i / 12); return onHelm(x, e - x * x * 0.5, 0.0004, v3()).setY(onHelm(x, e - x * x * 0.5, 0.0004, q).y + CY); }), 0.0017, { radial: 6, steps: 24 }));
    // 兜の裾
    hb.put(helmM, lathe([[0.052, -0.006], [0.064, -0.0065], [0.0685, -0.003], [0.0685, 0.002], [0.063, 0.006], [0.058, 0.008]], 44));
    hb.put(bezel, lathe([[0.0665, 0.0025], [0.0695, 0.004], [0.0655, 0.0075]], 44));
    // 耳のつまみ
    for (const s of [-1, 1]) {
      const r = [0, 0, -s * PI / 2];
      hb.put(helmM, lathe([[0.02, -0.008], [0.031, -0.006], [0.031, 0.001], [0.028, 0.004], [0, 0.004]], 32), s * 0.0995, 0.07, -0.012, r);
      hb.put(bezel, lathe([[0, 0], [0.0245, 0], [0.0245, 0.011], [0.022, 0.0145], [0.0165, 0.0145], [0.0155, 0.012], [0.009, 0.012], [0.0085, 0.016], [0, 0.017]], 32), s * 0.1005, 0.07, -0.012, r);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * PI * 2;
        hb.put(gun, rboxG(0.0105, 0.0048, 0.0048, 0.0014), s * 0.1068, 0.07 + Math.sin(a) * 0.0246, -0.012 + Math.cos(a) * 0.0246, [-a, 0, 0]);
      }
    }
    hb.put(gun, lathe([[0, 0], [0.014, 0], [0.014, 0.004], [0.01, 0.006], [0, 0.006]], 20), 0, 0.05, -0.1035, [-PI / 2 - 0.2, 0, 0]);
    hb.build(head, { cast: true, receive: true });
  }

  // ── 手足
  const makeLimb = (side, arm) => {
    const L1 = arm ? ARM[0] : LEG[0];
    const m = new THREE.SkinnedMesh(limbG(arm ? SLEEVE : PANTS, arm ? sleeveFold : pantsFold, L1, side, arm ? 0.05 : 0.046, Math.round((arm ? 96 : 116) * k), Math.round(44 * k)), arm ? armM : legM);
    const b0 = new THREE.Bone();
    const b1 = new THREE.Bone();
    man.add(b0, b1, m);
    m.bind(new THREE.Skeleton([b0, b1], [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(0, L1, 0)]), new THREE.Matrix4());
    m.frustumCulled = false;
    m.castShadow = true;
    m.receiveShadow = true;
    return { side, arm, b0, b1, L1, L2: arm ? ARM[1] : LEG[1], root: v3(side * (arm ? SH.x : HP.x), arm ? SH.y : HP.y, 0) };
  };
  const arms = [makeLimb(1, true), makeLimb(-1, true)];    // 0 = その人の左
  const legs = [makeLimb(1, false), makeLimb(-1, false)];

  // 銀の二重の輪：間に溝、合わせ目に留め具
  const cuff = (bag, r, y, h) => {
    const one = (y0) => lathe([[r - 0.012, y0 - h], [r - 0.002, y0 - h], [r, y0 - h + 0.002], [r, y0 - 0.002], [r - 0.002, y0], [r - 0.012, y0]], 40);
    bag.put(chrome, one(y));
    bag.put(gun, lathe([[r - 0.004, y - h - 0.003], [r - 0.004, y - h]], 40));
    bag.put(chrome, one(y - h - 0.0025));
    for (const a of [0.5, 2.6, 4.7]) bag.put(gun, rboxG(0.011, h * 1.5, 0.004, 0.0012), Math.sin(a) * (r + 0.0005), y - h - 0.001, Math.cos(a) * (r + 0.0005), [0, a, 0]);
    bag.put(orange, ballG(0.0032, 8), Math.sin(1.35) * r, y - h * 0.5, Math.cos(1.35) * r);
  };
  // その先の、しぼった黒い布
  const ruffle = (bag, r, y0, y1) => bag.put(web, skinG(8, 60, (u, a, o) => { const w = 0.0022 * Math.sin(a * 20) * Math.sin(u * PI) + 0.004 * Math.sin(u * PI); o.p.set(Math.sin(a) * (r - 0.006 * u + w), lerp(y0, y1, u), Math.cos(a) * (r - 0.006 * u + w)); }));

  for (const a of arms) {
    const cb = new Bag();
    cuff(cb, 0.0525, -0.1, 0.0165);
    ruffle(cb, 0.043, -0.134, -0.152);
    cb.build(a.b1, { cast: true, receive: true });
    // 手袋。握った手と、開いた手
    a.hand = new THREE.Group();
    a.b1.add(a.hand);
    const s = a.side;
    const make = (grip) => {
      const g = new THREE.Group();
      const h = new Bag();
      h.put(gloveM, lathe([[0.024, -0.166], [0.0275, -0.158], [0.0325, -0.148], [0.034, -0.136], [0.03, -0.134]], 22));
      const seam = (v, n) => { if (Math.abs(n.z) > 0.5) v.z += 0.0012 * Math.sin(v.x * 500) * smooth(0.0, -0.02, v.y); };
      const F = [[-1.5, 0.94], [-0.5, 1.06], [0.5, 1], [1.5, 0.84]];       // 人さし指から小指。親指は体の内側
      if (grip) {
        h.put(gloveM, softBox(0.053, 0.056, 0.027, 0.0125, { sx: 9, sy: 9, sz: 5, bump: seam }), 0, -0.18, 0.027, [-0.42, 0, 0]);
        for (const [i, l] of F) {
          const pts = [];
          for (let j = 0; j <= 6; j++) { const f = lerp(0.35, 0.35 + 2.55 * l, j / 6); pts.push(v3(s * i * 0.0129, -0.19 - Math.sin(f) * 0.0345, Math.cos(f) * 0.0345)); }
          h.put(gloveM, tube(pts, (u) => 0.0074 * (1 - 0.14 * u) * (u > 0.93 ? 0.72 : 1) + 0.0006 * Math.cos(u * PI * 6), { radial: 9, steps: 22 }));
          h.put(gloveM, ballG(0.0056, 8), pts[6].x, pts[6].y, pts[6].z);
          h.put(gloveM, ballG(0.0084, 9), pts[0].x, pts[0].y + 0.001, pts[0].z + 0.002);
        }
        const th = [v3(-s * 0.02, -0.166, 0.026), v3(-s * 0.031, -0.167, 0.012), v3(-s * 0.029, -0.166, -0.006), v3(-s * 0.02, -0.168, -0.02)];
        h.put(gloveM, tube(th, (u) => 0.0092 - 0.002 * u, { radial: 9, steps: 16 }));
        h.put(gloveM, ballG(0.0072, 8), th[3].x, th[3].y, th[3].z);
      } else {
        h.put(gloveM, softBox(0.053, 0.056, 0.025, 0.0118, { sx: 9, sy: 9, sz: 5, bump: seam }), 0, -0.181, 0.001);
        for (const [i, l] of F) {
          const x = s * i * 0.0129;
          const e = s * i * 0.0036;
          const pts = [v3(x, -0.2, 0.001), v3(x + e, -0.2 - 0.022 * l, -0.0005), v3(x + e * 1.9, -0.2 - 0.041 * l, -0.005), v3(x + e * 2.5, -0.2 - 0.056 * l, -0.013)];
          h.put(gloveM, tube(pts, (u) => 0.0075 * (1 - 0.16 * u) + 0.0006 * Math.cos(u * PI * 6), { radial: 9, steps: 18 }));
          h.put(gloveM, ballG(0.0063, 8), pts[3].x, pts[3].y, pts[3].z);
        }
        const th = [v3(-s * 0.019, -0.168, -0.002), v3(-s * 0.033, -0.18, -0.008), v3(-s * 0.041, -0.197, -0.013), v3(-s * 0.044, -0.209, -0.017)];
        h.put(gloveM, tube(th, (u) => 0.0094 - 0.0024 * u, { radial: 9, steps: 16 }));
        h.put(gloveM, ballG(0.007, 8), th[3].x, th[3].y, th[3].z);
      }
      h.build(g, { cast: true, receive: true });
      a.hand.add(g);
      return g;
    };
    a.gripG = make(true);
    a.openG = make(false);
    a.openG.visible = false;
  }

  // ── 長靴
  const LAST = [[-0.052, 0.006, 0.012], [-0.048, 0.022, 0.034], [-0.036, 0.0335, 0.052], [-0.01, 0.0385, 0.06], [0.018, 0.0385, 0.049], [0.045, 0.041, 0.034], [0.07, 0.0415, 0.027], [0.092, 0.034, 0.0205], [0.105, 0.019, 0.013], [0.11, 0.005, 0.005]];
  const last = (() => { const f = table(LAST.map(([z, w, h]) => [-z, w, h])); return (z) => f(-z); })();
  const bootG = (z0, z1, off, rows) => skinG(rows + 2, 40, (u, a, o) => {
    const i = Math.round(u * (rows + 2));
    const cap = i === 0 || i === rows + 2;
    const z = lerp(z0, z1, clamp((i - 1) / rows, 0, 1));
    const [w, h] = last(z);
    const kk = cap ? 0.02 : 1;
    const crease = cap ? 0 : 0.0018 * Math.sin(z * 260) * smooth(0.02, 0.035, z) * smooth(0.066, 0.055, z) * Math.max(0, Math.cos(a));
    const c = Math.cos(a);
    o.p.set(pw(Math.sin(a), 0.74) * (w + off) * kk, -0.014 + (c > 0 ? c ** 0.9 * (h + off + crease) : -((-c) ** 0.5) * 0.021) * kk, z + off * 1.4 * smooth(0.08, 0.11, z));
  });
  const soleG = (() => {
    const s = new THREE.Shape();
    const n = 26;
    for (let i = 0; i <= n; i++) { const z = lerp(-0.052, 0.11, i / n); const w = last(z)[0] + 0.0035; if (i) s.lineTo(w, z); else s.moveTo(w, z); }
    for (let i = n; i >= 0; i--) { const z = lerp(-0.052, 0.11, i / n); s.lineTo(-last(z)[0] - 0.0035, z); }
    return extrude(s, 0.0125, 0.002).rotateX(PI / 2);
  })();
  for (const l of legs) {
    const rb = new Bag();
    cuff(rb, 0.0575, -0.118, 0.0175);
    ruffle(rb, 0.0505, -0.153, -0.172);
    l.foot = new THREE.Group();
    man.add(l.foot);
    const f = new Bag();
    f.put(bootM, bootG(-0.052, 0.11, 0, 40));
    f.put(bootM, skinG(16, 40, (u, a, o) => {
      const y = lerp(0.058, -0.01, u);
      const r = lerp(0.0435, 0.0375, smooth(0.05, 0.0, y)) + 0.0016 * Math.sin(y * 230 + Math.sin(a) * 1.5) * smooth(0.055, 0.04, y) + (u < 0.1 ? 0.0022 : 0);
      o.p.set(Math.sin(a) * r, y, Math.cos(a) * r * 1.06 - 0.007 * u);
    }));
    f.put(chrome, bootG(0.068, 0.11, 0.0024, 16));
    f.put(gun, bootG(0.0655, 0.0688, 0.0032, 3));
    f.put(rubber, soleG, 0, -SOLE + 0.0092, 0);
    for (let i = 0; i < 7; i++) { const z = -0.038 + i * 0.021; if (i !== 3) f.put(rubber, rboxG(last(z)[0] * 1.8, 0.005, 0.011, 0.0015), 0, -SOLE + 0.0025, z); }
    if (l.side < 0) {                       // 片方の靴だけ、帯を巻いている
      f.put(web, bootG(0.004, 0.0185, 0.003, 4));
      f.put(web, bootG(0.036, 0.0485, 0.003, 4));
      f.put(web, lathe([[0.041, 0.022], [0.0465, 0.022], [0.0475, 0.024], [0.0475, 0.034], [0.0465, 0.036], [0.041, 0.036]], 32).scale(1, 1, 1.07).translate(0, 0, -0.003));
      for (const [y, z] of [[0.012, 0.0115], [0.0, 0.0425]]) f.put(gun, rboxG(0.005, 0.017, 0.017, 0.0015), -0.0425, y - 0.006, z);
      f.put(gun, rboxG(0.005, 0.018, 0.016, 0.0015), -0.0475, 0.029, -0.003);
    }
    f.build(l.foot, { cast: true, receive: true });

    if (l.side < 0) {
      // ひざ当て：厚い布に、面取りした水色の板
      rb.put(olive, softBox(0.082, 0.088, 0.026, 0.012, { sx: 10, sy: 10, sz: 4, bump: (v) => { v.z -= v.x * v.x * 6.5 + Math.max(0, -v.y) * 0.1; } }), 0, -0.02, 0.0625);
      const sh = new THREE.Shape([[-0.031, 0.02], [0.031, 0.02], [0.033, 0.002], [0.013, -0.03], [-0.013, -0.03], [-0.033, 0.002]].map(([x, y]) => new THREE.Vector2(x, y)));
      const g = extrude(sh, 0.012, 0.0045, { bevelSegments: 1 });
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - Math.abs(p.getX(i)) * 0.26);
      g.computeVertexNormals();
      rb.put(aquaM, g, 0, -0.018, 0.0795, [0.05, 0, 0]);
      for (const [x, y] of [[-0.023, 0.011], [0.023, 0.011], [0, -0.022]]) rb.put(chrome, ballG(0.0032, 8), x, y - 0.018, 0.0855 - Math.abs(x) * 0.26);
      const ub = new Bag();
      ub.put(olive, lathe([[0.066, -0.158], [0.0735, -0.158], [0.0748, -0.156], [0.0748, -0.14], [0.0735, -0.138], [0.066, -0.138]], 40));
      ub.build(l.b0, { cast: true, receive: true });
    } else {
      // 腰の丸い口と、そこから後ろへ回るじゃばらの管
      const hp = new Bag();
      const at = (a, y, r) => v3(Math.sin(a) * r, y, Math.cos(a) * r);
      const n = at(0.62, 0, 1);
      const c = at(0.62, -0.058, 0.0725);
      const up = v3(0, 1, 0);
      const face = (m, g) => hp.put(m, onFace(g, c, n, up));
      const turn = (pts, nn = 36) => lathe(pts, nn).rotateX(PI / 2);
      face(olive, turn([[0, -0.006], [0.038, -0.006], [0.0395, -0.001], [0.036, 0.003], [0, 0.004]]));
      face(rubber, turn([[0, 0], [0.0305, 0], [0.0305, 0.009], [0.0275, 0.0125], [0.0235, 0.0125], [0.0225, 0.0105], [0.0195, 0.0105], [0.0185, 0.013], [0.0155, 0.0135], [0.0145, 0.011], [0, 0.011]]));
      for (let i = 0; i < 7; i++) { const a = (i / 6) * PI * 2; const r = i ? 0.0088 : 0; face(gun, new THREE.CylinderGeometry(0.0026, 0.0026, 0.004, 8).rotateX(PI / 2).translate(Math.cos(a) * r, Math.sin(a) * r, 0.012)); }
      const p0 = c.clone().addScaledVector(n, 0.0085).add(v3(0, -0.024, 0));
      hp.put(rubber, lathe([[0, 0], [0.0125, 0], [0.0125, 0.014], [0, 0.014]], 16), p0.x, p0.y - 0.014, p0.z);
      const hose = [p0.clone().add(v3(0, -0.008, 0)), p0.clone().add(v3(0.002, -0.042, 0.002)), at(1.1, -0.158, 0.1), at(1.75, -0.158, 0.103), at(2.3, -0.125, 0.099), at(2.55, -0.088, 0.088), at(2.6, -0.07, 0.068)];
      hp.put(rubber, tube(hose, (u) => 0.0092 + 0.0018 * Math.sin(u * 250), { radial: 10, steps: lite ? 130 : 200 }));
      const e = hose[6]; const en = at(2.6, 0, 1);
      hp.put(gun, onFace(turn([[0, 0], [0.015, 0], [0.015, 0.008], [0.0118, 0.011], [0, 0.011]], 20), e, en, up));
      hp.build(l.b0, { cast: true, receive: true });
    }
    rb.build(l.b1, { cast: true, receive: true });
  }

  return { head, helm, arms, legs, pads };
}
