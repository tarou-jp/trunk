// 作品：二階の仕事部屋の、作業台とその脇に置いてある物。作品ごとに、その中身を形にしてある。
// 寄ってから、つかんで回せる。もう一度押すと動く（ロボットがビートに乗る／絵を読み取る／ボタンで無事を知らせる）。

import * as THREE from 'three';
import { add, glow, mat, rboxG, boxG, flatG, Bag, board, paint, mulberry, rr, F_GOTHIC } from './kit.js';
import { PI, v3, lathe, tube, rod, ballG, plate, frameG, softBox } from './parts.js';

const roundRect = (w, h, r) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, -h / 2 + r, r, -PI / 2, 0);
  s.lineTo(w / 2, h / 2 - r); s.absarc(w / 2 - r, h / 2 - r, r, 0, PI / 2);
  s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, h / 2 - r, r, PI / 2, PI);
  s.lineTo(-w / 2, -h / 2 + r); s.absarc(-w / 2 + r, -h / 2 + r, r, PI, PI * 1.5);
  return s;
};

export function buildWorks(ctx) {
  const { content, body, B, M, ticks, anchor, hit, state, audio } = ctx;
  const { F } = ctx.dims;
  const y = F[1];

  // ── 作業台：厚い天板に四本の脚、下に棚板。棚板に木箱と、巻いた図面
  const BX = 0.325;
  const BZ = 0.07;
  const BW = 0.32;
  const BD = 0.15;
  const TOP = y + 0.112;
  {
    B.put(M.oak, rboxG(BW, 0.016, BD, 0.004), BX, TOP - 0.008, BZ);
    B.put(M.walnut, rboxG(BW - 0.03, 0.022, BD - 0.03, 0.003), BX, TOP - 0.027, BZ);   // 幕板
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.put(M.walnut, boxG(0.02, 0.094, 0.02), BX + sx * (BW / 2 - 0.022), y + 0.051, BZ + sz * (BD / 2 - 0.022));
      B.put(M.brass, boxG(0.023, 0.008, 0.023), BX + sx * (BW / 2 - 0.022), y + 0.008, BZ + sz * (BD / 2 - 0.022));
    }
    B.put(M.oak, rboxG(BW - 0.05, 0.008, BD - 0.05, 0.002), BX, y + 0.034, BZ);       // 棚板
    // 棚板の上：木箱と、巻いた図面が三本
    B.put(M.walnut, rboxG(0.07, 0.034, 0.06, 0.003), BX + 0.07, y + 0.055, BZ);
    B.put(M.brass, rboxG(0.02, 0.008, 0.003, 0.001), BX + 0.07, y + 0.058, BZ + 0.031);
    for (let k = 0; k < 3; k++) B.put(k === 1 ? M.cream : M.paper, new THREE.CylinderGeometry(0.008, 0.008, 0.11, 10), BX - 0.07 + (k % 2) * 0.008, y + 0.046 + (k === 2 ? 0.014 : 0), BZ - 0.014 + k * 0.014 - (k === 2 ? 0.007 : 0), [0, 0.1 * (k - 1), PI / 2]);
  }
  // 置き場所：一つめは、じゅうたんの右はしの上、二つめ・三つめは作業台の上
  const SPOT = [
    { x: 0.073, y: y + 0.0081, z: 0.105 + (ctx.dims.zf - 0.31) * 0.6, s: 0.78, r: 0.22 },
    { x: BX - 0.079, y: TOP, z: BZ, s: 0.73, r: 0.16 },
    { x: BX + 0.079, y: TOP, z: BZ, s: 0.73, r: -0.14 },
  ];
  const load = (src) => {
    const t = new THREE.TextureLoader().load(src);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const shell = mat(0x17181c, { roughness: 0.35, metalness: 0.3 });

  // スマホ：角の丸い板に金属のふち、うしろにカメラ。返すのは画面
  const PW = 0.041;
  const PH = 0.0835;
  const phone = (parent, map, px, py, pz, tilt, ry) => {
    // 木の台。(px, py, pz) は、台が載る面の上の位置。背もたれと手前の縁は、スマホと同じ傾きで、背と下の端にぴったり付く
    const stand = new THREE.Group();
    stand.position.set(px, py, pz);
    stand.rotation.y = ry;
    parent.add(stand);
    const lean = new THREE.Group();
    lean.position.y = 0.0074;
    lean.rotation.x = -tilt;
    stand.add(lean);
    const wood = new Bag();
    wood.put(M.walnut, rboxG(0.05, 0.007, 0.034, 0.0022), 0, 0.0035, -0.004);
    wood.build(stand);
    wood.put(M.walnut, rboxG(0.046, 0.0056, 0.0046, 0.0015), 0, -0.0012, 0.0029 + 0.0023);   // 画面の下の端は隠さない
    wood.put(M.walnut, rboxG(0.02, 0.055, 0.0046, 0.0015), 0, 0.0225, -0.0026 - 0.0023);
    wood.build(lean);
    const g = new THREE.Group();
    g.position.y = PH / 2;
    lean.add(g);
    const b = new Bag();
    b.put(M.steel, plate(PW + 0.0012, PH + 0.0012, 0.0042, 0.0066, 0.001), 0, 0, -0.0005);
    b.put(shell, plate(PW, PH, 0.0058, 0.006, 0.0012));
    b.put(shell, plate(0.016, 0.017, 0.0014, 0.004, 0.0005), 0.0095, 0.03, -0.0034);
    for (const [cx, cy] of [[0.0055, 0.034], [0.0055, 0.0262], [0.0132, 0.0301]]) b.put(M.steel, new THREE.TorusGeometry(0.0028, 0.0006, 5, 16), cx, cy, -0.0043);
    b.build(g);
    // 画面は角を丸めた面。絵の端まできちんと届くよう、位置から貼り方を決める
    const w = PW - 0.0032;
    const h = PH - 0.0034;
    const sg = new THREE.ShapeGeometry(roundRect(w, h, 0.0046), 6);
    const p = sg.attributes.position;
    const uv = sg.attributes.uv;
    for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / w + 0.5, p.getY(k) / h + 0.5);
    const face = add(g, sg, new THREE.MeshBasicMaterial({ map, color: 0xc9c9c9 }), 0, 0, 0.0031);
    return { g, face };
  };

  // ── CVERSE：マイクを持ったラッパーのロボット。レコードの上に立っている。帽子と首飾りに、アプリの印（点と線でできた C）
  function rapper({ inv, b, tick }) {
    const white = mat(0xf1efe9, { roughness: 0.5 });
    const metal = mat(0xc3c4c8, { roughness: 0.36, metalness: 0.55 });
    const down = mat(0xa83a2c, { roughness: 0.48 });             // 中綿の入ったベスト
    const denim = mat(0x35507e, { roughness: 0.9 });
    const capM = mat(0x2b2a30, { roughness: 0.8 });
    const gold = mat(0xe0a93c, { roughness: 0.3, metalness: 0.9 });
    const X = [PI / 2, 0, 0];

    // CVERSE のロゴ。形は変えない：元の絵（1170px）から測った、輪の中心と内外の半径、線の両端をそのまま使う。
    // 置くときは、ロゴ全体の外枠の真ん中を (px, py) に合わせる。size は幅。bend は、丸い面に沿わせるときの半径
    const RINGS = [[788.5, 283.5, 58, 81.5], [414, 289.5, 58, 81.5], [236.5, 625, 60, 84.5], [411.5, 921.5, 58, 81.5], [788.5, 921.5, 58, 81.5]];
    const BARS = [[492, 284, 711, 284], [363, 340, 243, 546], [263, 711, 353, 868], [489, 922, 711, 922]];
    const logo = (bag, m, size, px, py, pz, rx = 0, bend = 0) => {
      const U = size / 719;
      const put = (shape) => {
        const g = new THREE.ExtrudeGeometry(shape, { depth: 0.0005, bevelEnabled: false, curveSegments: 40 });
        if (bend) { const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, p.getZ(k) - p.getX(k) ** 2 / (2 * bend)); g.computeVertexNormals(); }
        bag.put(m, g, px, py, pz, [rx, 0, 0]);
      };
      const X0 = (x) => (x - 511) * U;
      const Y0 = (q) => -(q - 602.5) * U;
      for (const [x, q, r0, r1] of RINGS) {
        const o = new THREE.Shape();
        o.absarc(X0(x), Y0(q), r1 * U, 0, PI * 2, false);
        const hole = new THREE.Path();
        hole.absarc(X0(x), Y0(q), r0 * U, 0, PI * 2, true);
        o.holes.push(hole);
        put(o);
      }
      for (const [xa, qa, xb, qb] of BARS) {
        const L = Math.hypot(xb - xa, qb - qa);
        const nx = -(qb - qa) / L * 12.5;
        const nq = (xb - xa) / L * 12.5;
        put(new THREE.Shape([[xa + nx, qa + nq], [xb + nx, qb + nq], [xb - nx, qb - nq], [xa - nx, qa - nq]].map(([x, q]) => new THREE.Vector2(X0(x), Y0(q)))));
      }
    };

    // 足もとのレコード
    b.put(M.dark, lathe([[0, 0], [0.066, 0], [0.067, 0.0014], [0.066, 0.0028], [0, 0.0028]], 64));
    for (let k = 0; k < 7; k++) b.put(shell, new THREE.TorusGeometry(0.03 + k * 0.005, 0.0005, 4, 64), 0, 0.0028, 0, X);
    b.put(M.mustard, lathe([[0, 0.0028], [0.0235, 0.0028], [0.0235, 0.0033], [0, 0.0033]], 40));

    // スニーカー：白い底、つま先へ低くなる甲、舌、ひも、足首の詰めもの
    const Y0 = 0.0032;
    const shoe = (s) => {
      const q = new Bag();
      q.put(white, plate(0.0262, 0.0475, 0.0062, 0.0125, 0.0016), 0, 0.0031, 0.004, [-PI / 2, 0, 0]);
      q.put(M.red, plate(0.0268, 0.0481, 0.0012, 0.0127, 0.0004), 0, 0.0022, 0.004, [-PI / 2, 0, 0]);
      q.put(white, softBox(0.0238, 0.0205, 0.0435, 0.0085, { sx: 10, sy: 6, sz: 14, bump: (v) => {
        const f = Math.max(0, (v.z + 0.004) / 0.0257);       // 前へ行くほど低く
        v.y = -0.01025 + (v.y + 0.01025) * (1 - 0.52 * Math.min(1, f) ** 0.8);
        v.x *= 1 - 0.1 * Math.max(0, -v.z / 0.0217);
      } }), 0, 0.0156, 0.004);
      q.put(M.red, softBox(0.0104, 0.0035, 0.018, 0.0017, { sx: 4, sy: 3, sz: 5 }), 0, 0.0252, 0.0062, [0.42, 0, 0]);
      for (let k = 0; k < 4; k++) q.put(M.cream, tube([v3(-0.0078, 0.0238 - k * 0.0021, 0.0055 + k * 0.0036), v3(0, 0.0274 - k * 0.0019, 0.0062 + k * 0.0036), v3(0.0078, 0.0238 - k * 0.0021, 0.0055 + k * 0.0036)], 0.0009, { radial: 5, steps: 8 }));
      q.put(M.red, new THREE.TorusGeometry(0.0098, 0.0031, 9, 26), 0, 0.0258, -0.0062, X, [1, 1, 1.05]);
      for (const e of [-1, 1]) q.put(M.red, rboxG(0.0012, 0.0085, 0.017, 0.0006), e * 0.0119, 0.014, -0.001, [0.5, 0, 0]);
      const g = new THREE.Group();
      g.position.set(s * 0.0225, Y0, 0.0035);
      g.rotation.y = s * 0.3;
      inv.add(g);
      q.build(g);
    };
    shoe(-1);
    shoe(1);

    // だぶだぶのデニム：裾が足首でたまっている
    const leg = lathe([[0, 0], [0.0125, 0], [0.0158, 0.0022], [0.0152, 0.0052], [0.0136, 0.0074], [0.0165, 0.0104], [0.0156, 0.0138], [0.0146, 0.0156], [0.0168, 0.019], [0.0166, 0.026], [0.0172, 0.034], [0.018, 0.044], [0, 0.048]], 28);
    for (const s of [-1, 1]) {
      b.put(denim, leg, s * 0.0205, Y0 + 0.0235, -0.0005, [0, 0, s * 0.055]);
      b.put(denim, rboxG(0.0125, 0.013, 0.0035, 0.0012), s * 0.0345, Y0 + 0.046, 0.002, [0, s * PI / 2, 0]);   // 横の袋
    }
    b.put(denim, ballG(0.0245, 24), 0, Y0 + 0.0665, 0, null, [1.38, 0.62, 0.9]);

    // ここから上は、ひとまとまりでビートに乗る
    const bodyG = new THREE.Group();
    bodyG.position.y = Y0 + 0.07;
    inv.add(bodyG);
    const t0 = new Bag();
    const ZS = 0.8;
    // ベスト：四段のふくらみ
    const prof = [];
    const base = (f) => 0.0325 + 0.005 * Math.sin(f * 2.1) - 0.0085 * Math.max(0, f - 0.72) / 0.28;
    const ROWS = 4;
    const VH = 0.059;
    for (let k = 0; k < ROWS; k++) for (let j = 0; j < 8; j++) {
      const f = (k + j / 8) / ROWS;
      prof.push([base(f) + 0.0042 * Math.sqrt(Math.sin(PI * j / 8)), f * VH]);
    }
    prof.push([base(1), VH], [0.0165, VH + 0.0048], [0, VH + 0.005]);
    const RY = (yy) => { for (let k = 1; k < prof.length; k++) if (prof[k][1] >= yy) { const [r0, y0] = prof[k - 1]; const [r1, y1] = prof[k]; return r0 + (r1 - r0) * (y1 > y0 ? (yy - y0) / (y1 - y0) : 0); } return 0.016; };
    const skin = (x, yy, up = 0) => { const R = RY(yy) + up; return v3(x, yy, ZS * Math.sqrt(Math.max(0, R * R - x * x))); };
    t0.put(down, lathe([[0, -0.0015], [0.031, -0.0015], ...prof], 52), 0, 0, 0, null, [1, 1, ZS]);
    t0.put(capM, lathe([[0.0305, -0.0065], [0.0335, -0.005], [0.0335, -0.0008], [0.0305, 0.0008]], 44), 0, 0, 0, null, [1, 1, ZS]);
    t0.put(gold, tube(Array.from({ length: 19 }, (_, k) => skin(0, 0.001 + k * 0.003, 0.0006)), 0.0011, { radial: 6, steps: 60 }));
    t0.put(down, new THREE.TorusGeometry(0.0195, 0.0062, 12, 40), 0, VH + 0.0052, -0.0005, X, [1, 1, 0.9]);
    t0.put(metal, lathe([[0.012, 0], [0.013, 0.003], [0.0112, 0.0045], [0.013, 0.006], [0.0112, 0.0075], [0.013, 0.009], [0.0112, 0.0105], [0.0126, 0.013], [0, 0.013]], 26), 0, VH + 0.0035, 0);
    for (const s of [-1, 1]) t0.put(capM, rboxG(0.015, 0.0018, 0.002, 0.0008), s * 0.0195, 0.0185, skin(0.0195, 0.0185).z + 0.0003, [0, s * 0.62, s * 0.5]);
    // 太い金の鎖と、大きな印の首飾り
    const N = 27;
    for (let k = 0; k < N; k++) {
      const f = k / (N - 1);
      const a = (f - 0.5) * 2;
      const x = a * 0.0185 * (1 - 0.1 * a * a) + Math.sin(a * PI) * 0.0024;
      const yy = 0.0275 + 0.0315 * Math.abs(a) ** 1.55;
      const p = skin(x, yy, 0.0016);
      const side = Math.atan2(0.0315 * 1.55 * Math.abs(a) ** 0.55 * Math.sign(a), 0.0185);
      t0.put(gold, new THREE.TorusGeometry(0.0021, 0.00085, 6, 14), p.x, p.y, p.z, [k % 2 ? 0 : 0.9, Math.asin(Math.max(-1, Math.min(1, x / RY(yy)))), side], [1.15, 1, 1]);
    }
    const pz = skin(0, 0.0195).z + 0.0042;
    t0.put(gold, plate(0.0225, 0.0225, 0.0034, 0.0052, 0.0009), 0, 0.0155, pz);
    t0.put(mat(0x3a3940, { roughness: 0.6 }), plate(0.0195, 0.0195, 0.0008, 0.0034, 0.0002), 0, 0.0155, pz + 0.0018);
    logo(t0, white, 0.012, 0, 0.0155, pz + 0.0021);
    t0.build(bodyG);

    // 腕：真鍮の関節、金属の腕。肩を軸に動く
    const SH = 0.047;
    const limb = (s, elbow, wrist, more) => {
      const g = new THREE.Group();
      g.position.set(s * 0.0385, SH, 0);
      bodyG.add(g);
      const q = new Bag();
      q.put(down, ballG(0.0135, 20), 0, 0.0005, 0, null, [1, 1.02, 0.95]);
      q.put(capM, new THREE.TorusGeometry(0.0108, 0.0016, 7, 26), s * 0.0068, -0.0062, 0.001, [PI / 2, s * 0.75, 0]);
      q.put(metal, tube([v3(s * 0.004, -0.004, 0), elbow], (u) => 0.0072 - 0.0012 * u, { radial: 14 }));
      q.put(M.brass, ballG(0.0082, 18), elbow.x, elbow.y, elbow.z);
      const d = wrist.clone().sub(elbow);
      q.put(metal, tube([elbow, elbow.clone().addScaledVector(d, 0.35), elbow.clone().addScaledVector(d, 0.7), wrist], (u) => 0.0062 + 0.002 * Math.sin(u * PI), { radial: 14, steps: 10 }));
      // 手首に時計と腕輪
      const dir = d.clone().normalize();
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), dir));
      for (const u of [0.78, 0.9]) { const c = elbow.clone().addScaledVector(d, u); q.put(u > 0.8 ? gold : capM, new THREE.TorusGeometry(0.0071, 0.0014, 8, 24), c.x, c.y, c.z, [e.x, e.y, e.z]); }
      more(q, wrist, dir);
      q.build(g);
      return g;
    };
    const finger = (q, pts, r = 0.0026) => {
      q.put(metal, tube(pts, r, { radial: 9, steps: 12 }));
      q.put(metal, ballG(r * 1.02, 9), pts[pts.length - 1].x, pts[pts.length - 1].y, pts[pts.length - 1].z);
      q.put(M.brass, ballG(r * 1.16, 9), pts[1].x, pts[1].y, pts[1].z);
    };
    // 右手はマイクを口もとへ
    const armR = limb(-1, v3(-0.0215, -0.0265, 0.0165), v3(0.0035, -0.0035, 0.0425), (q, w) => {
      const c = w.clone().add(v3(0.0055, 0.006, 0.0025));
      const ax = v3(0.5, 0.82, -0.27).normalize();              // マイクの向き（口へ）
      const on = (k) => c.clone().addScaledVector(ax, k);
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), ax));
      const ey = [e.x, e.y, e.z];
      const lay = (m, geo, k) => { const p = on(k); q.put(m, geo, p.x, p.y, p.z, ey); };
      lay(shell, lathe([[0, -0.022], [0.0034, -0.0215], [0.0038, -0.019], [0.0049, 0.008], [0.0062, 0.0112], [0, 0.0112]], 24), 0);
      lay(gold, lathe([[0.006, 0], [0.0079, 0.0006], [0.0079, 0.003], [0.006, 0.0036]], 26), 0.0112);
      lay(metal, lathe([[0.0062, 0], [0.0082, 0.0034], [0.0084, 0.0066], [0.0068, 0.0108], [0.0036, 0.013], [0, 0.0137]], 26), 0.0138);
      for (let k = 0; k < 4; k++) lay(shell, lathe([[0.0081 - (k === 3 ? 0.0014 : 0), 0], [0.0086 - (k === 3 ? 0.0014 : 0), 0.0003], [0.0081 - (k === 3 ? 0.0014 : 0), 0.0006]], 26), 0.0166 + k * 0.0022);
      q.put(metal, softBox(0.0125, 0.0165, 0.0085, 0.004, { sx: 6, sy: 6, sz: 5 }), c.x - 0.0048, c.y - 0.003, c.z - 0.0045, [0.25, 0.3, -0.45]);
      // 握った指：マイクに巻きついている
      const fq = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), ax);
      const fe = new THREE.Euler().setFromQuaternion(fq);
      for (let k = 0; k < 4; k++) {
        const p = on(-0.0115 + k * 0.0049);
        q.put(k % 3 === 1 ? gold : metal, new THREE.TorusGeometry(0.0066, 0.0023, 8, 24), p.x, p.y, p.z, [fe.x, fe.y, fe.z]);
      }
    });
    // 左手は前へ開いて、ことばに合わせて振る
    const armL = limb(1, v3(0.0235, -0.0175, 0.0145), v3(0.0265, 0.0085, 0.0385), (q, w, d) => {
      const up = v3(0, 1, 0).addScaledVector(d, -d.y).normalize();
      const side = d.clone().cross(up).normalize();
      const at = (a, sd, u) => w.clone().addScaledVector(d, a).addScaledVector(side, sd).addScaledVector(up, u);
      const m = new THREE.Matrix4().makeBasis(side, up, d);
      const palm = softBox(0.0155, 0.0066, 0.0145, 0.0032, { sx: 6, sy: 4, sz: 6 });
      palm.applyMatrix4(m);
      const pc = at(0.0085, 0, 0);
      q.put(metal, palm, pc.x, pc.y, pc.z);
      [[-0.0058, -0.0095, 0.019], [-0.0019, -0.0032, 0.022], [0.0021, 0.0034, 0.0212], [0.0059, 0.0098, 0.0178]].forEach(([s0, s1, l]) => finger(q, [at(0.0145, s0, 0), at(0.0145 + l * 0.48, (s0 + s1) / 2, 0.0022), at(0.0145 + l, s1, -0.0008)], 0.00215));
      finger(q, [at(0.004, -0.0072, 0), at(0.0098, -0.0135, 0.0008), at(0.0165, -0.0165, 0)], 0.0024);
    });

    // 頭：角の丸い金属の箱。耳はスピーカー、目はサングラスの中で光る棒、歯は金
    const head = new THREE.Group();
    head.position.y = VH + 0.015;
    bodyG.add(head);
    const h = new Bag();
    const HY = 0.0245;
    h.put(metal, rboxG(0.06, 0.049, 0.051, 0.019), 0, HY, 0);
    for (const s of [-1, 1]) {
      h.put(M.dark, lathe([[0, 0], [0.0135, 0], [0.0142, 0.0012], [0.0142, 0.0058], [0.0125, 0.0078], [0.0105, 0.0078], [0.0098, 0.0062], [0, 0.005]], 32), s * 0.0285, HY - 0.002, -0.001, [0, 0, -s * PI / 2]);
      h.put(gold, new THREE.TorusGeometry(0.0116, 0.0009, 7, 32), s * 0.0364, HY - 0.002, -0.001, [0, PI / 2, 0]);
      h.put(M.steel, ballG(0.0042, 14), s * 0.0332, HY - 0.002, -0.001, null, [0.5, 1, 1]);
    }
    const curve = (g, k) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - p.getX(i) ** 2 * k); g.computeVertexNormals(); return g; };
    // サングラス：顔に沿って反った一枚
    const wide = (w, hh, d, r) => softBox(w, hh, d, r, { sx: 22, sy: 5, sz: 4 });
    h.put(shell, curve(wide(0.0585, 0.0168, 0.0064, 0.003), 5.5), 0, HY + 0.0035, 0.0262);
    h.put(gold, curve(wide(0.0592, 0.0016, 0.0072, 0.0007), 5.5), 0, HY + 0.0122, 0.0262);
    for (const s of [-1, 1]) h.put(shell, rboxG(0.0022, 0.0036, 0.021, 0.0009), s * 0.0302, HY + 0.0085, 0.0095);
    // 口：暗いくぼみに、金の歯
    h.put(M.dark, curve(wide(0.029, 0.0142, 0.0034, 0.0016), 4), 0, HY - 0.0132, 0.0242);
    const jaw = new THREE.Group();
    head.add(jaw);
    const jb = new Bag();
    for (let k = 0; k < 6; k++) {
      const x = -0.0105 + k * 0.0042;
      const z = 0.0262 - x * x * 4;
      h.put(gold, rboxG(0.0037, 0.0042, 0.0018, 0.0007), x, HY - 0.0106, z);
      jb.put(gold, rboxG(0.0037, 0.0038, 0.0018, 0.0007), x, HY - 0.0152, z);
    }
    jb.build(jaw, { cast: false });
    h.build(head);

    // 帽子：つばを斜めにかぶる。正面に印
    const cap = new THREE.Group();
    cap.position.y = HY + 0.0118;
    cap.rotation.set(-0.06, 0.42, 0.03, 'YXZ');
    head.add(cap);
    const c = new Bag();
    const CX = 0.0352;
    const CZ = 0.0332;
    const CH = 0.027;
    const dome = [[CX * 0.985, -0.0015], [CX, 0.0005]];
    for (let k = 1; k <= 12; k++) { const a = (k / 12) * PI / 2; dome.push([CX * Math.cos(a) ** 0.72, 0.002 + CH * Math.sin(a)]); }
    c.put(capM, lathe(dome, 48), 0, 0, 0, null, [1, 1, CZ / CX]);
    for (let k = 0; k < 6; k++) {   // 縫い目
      const a = k * PI / 3;
      c.put(shell, tube(Array.from({ length: 9 }, (_, j) => { const q = (j / 8) * PI / 2 * 0.97; const R = Math.cos(q) ** 0.72; return v3(Math.sin(a) * CX * R * 1.004, 0.0023 + CH * Math.sin(q), Math.cos(a) * CZ * R * 1.004); }), 0.0004, { radial: 4, steps: 16 }));
    }
    c.put(M.red, ballG(0.0029, 12), 0, CH + 0.0022, 0, null, [1, 0.6, 1]);
    const bs = new THREE.Shape();
    bs.absellipse(0, 0, 0.0335, 0.058, PI * 0.06, PI * 0.94, false);
    bs.absellipse(0, 0, 0.0325, 0.0305, PI * 0.9, PI * 0.1, true);
    const brim = new THREE.ExtrudeGeometry(bs, { depth: 0.0014, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0006, bevelSegments: 2, curveSegments: 30 });
    brim.rotateX(PI / 2);
    { const p = brim.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.0016 - p.getX(i) ** 2 * 4.2); brim.computeVertexNormals(); }
    c.put(M.red, brim);
    const fy = 0.0135;
    logo(c, white, 0.0165, 0, fy, CZ * Math.cos(Math.asin((fy - 0.002) / CH)) ** 0.72 + 0.0004, -0.34, CX);
    c.build(cap);

    // サングラスの灯り：待っているあいだは二つの目、鳴っているあいだは音の棒
    const face = board(512, 128);
    let last = '';
    const drawFace = (bars) => {
      const key = bars ? bars.join() : 'eyes';
      if (key === last) return;
      last = key;
      face.draw((g, w, hh) => {
        g.fillStyle = '#131418';
        g.fillRect(0, 0, w, hh);
        if (!bars) {
          g.fillStyle = '#6fd6c5';
          for (const s of [-1, 1]) { const x = w / 2 + s * 112; g.beginPath(); g.moveTo(x - 52, 64 + s * 14 - 15); g.lineTo(x + 52, 64 - s * 14 - 15); g.lineTo(x + 52, 64 - s * 14 + 15); g.lineTo(x - 52, 64 + s * 14 + 15); g.closePath(); g.fill(); }
          return;
        }
        bars.forEach((v, k) => {
          for (let j = 0; j < 3; j++) {
            if (v <= j) continue;
            g.fillStyle = j === 2 ? '#e8603c' : j === 1 ? '#e5b04a' : '#6fd6c5';
            const x = 30 + k * 38.6;
            g.fillRect(x, 58 - j * 19 - 6, 27, 13);
            g.fillRect(x, 70 + j * 19 - 6, 27, 13);
          }
        });
      });
    };
    drawFace(null);
    add(head, curve(new THREE.PlaneGeometry(0.0515, 0.0118, 20, 1), 5.5), new THREE.MeshBasicMaterial({ map: face.t, color: 0xe0e0e0 }), 0, HY + 0.0032, 0.0296);

    // 乗り：首でうなずき、体が沈み、手が前へ出る。止めると、ゆっくり元の立ち姿へ
    let amt = 0;
    let lv = 0;
    let say = 0;
    let pos = 0;
    tick((t, dt) => {
      const on = !!audio && audio.beat.on;
      if (!on && amt < 0.002) { if (amt) { amt = 0; drawFace(null); } else return; }
      amt += ((on ? 1 : 0) - amt) * Math.min(1, dt * 5);
      if (on) pos = audio.beat.pos();
      const now = on ? audio.beat.level() : 0;
      lv += (now - lv) * (now > lv ? 0.7 : Math.min(1, dt * 9));
      const word = on ? audio.beat.word() : 0;
      say += (word - say) * Math.min(1, dt * 26);
      const w4 = (pos / 4) * PI * 2;                       // 一拍で一回り
      const nod = (0.5 + 0.5 * Math.cos(w4)) ** 2 * amt;
      const sway = Math.sin(w4 / 4) * amt;
      bodyG.position.y = Y0 + 0.07 - nod * 0.0026;
      bodyG.rotation.set(nod * 0.05, sway * 0.16, Math.sin(w4 / 2) * 0.045 * amt);
      head.rotation.set(nod * 0.17 - 0.02 * amt, -sway * 0.1, Math.sin(w4 / 2 + 0.5) * 0.05 * amt);
      jaw.position.y = -say * 0.0032;
      armL.rotation.set(-0.16 * amt + nod * 0.3 - say * 0.14, sway * 0.3, Math.sin(w4 / 2) * 0.12 * amt);
      armR.rotation.set(nod * 0.05, 0, 0);
      if (on) drawFace(Array.from({ length: 12 }, (_, k) => Math.max(1, Math.min(3, Math.round(0.6 + lv * 3 * (0.55 + 0.45 * Math.sin(k * 1.9 + Math.floor(pos) * 2.3)) + say * (k > 3 && k < 8 ? 1.1 : 0))))));
      else drawFace(null);
    });
    return {
      fit: [0.2, 0.236], mid: 0.113,
      press() { if (!audio) return; audio.sfx('press'); if (audio.beat.on) audio.beat.stop(); else audio.beat.start(); },
    };
  }

  // ── Artie：赤い壁の小さな美術館。掛かった絵から、塔が浮き出している。手前のスマホで読み取ると、絵のことを話してくれる
  function gallery({ inv, b, tick }) {
    const wall = mat(0x73363b, { roughness: 0.88 });
    const GZ = -0.034;     // 壁の面
    const babel = load('works/babel.jpg');
    const app = load('works/artie-app.jpg');      // 本物のアプリの画面
    const talk = load('works/artie-chat.jpg');
    // 床と壁
    b.put(M.walnut, rboxG(0.196, 0.009, 0.118, 0.003), 0, 0.0045, 0);
    for (let k = 0; k < 7; k++) b.put(k % 2 ? M.oak : M.wood, rboxG(0.0262, 0.003, 0.108, 0.0006), -0.0804 + k * 0.0268, 0.0102, 0.001);
    b.put(wall, rboxG(0.19, 0.172, 0.01, 0.003), 0, 0.094, GZ - 0.005);
    b.put(M.cream, rboxG(0.19, 0.0125, 0.0035, 0.0012), 0, 0.0175, GZ + 0.0012);
    b.put(M.cream, rboxG(0.196, 0.006, 0.016, 0.002), 0, 0.181, GZ - 0.005);
    for (const s of [-1, 1]) b.put(M.walnut, rboxG(0.008, 0.11, 0.02, 0.002), s * 0.066, 0.06, GZ - 0.018);
    // 大きな一枚。塔のところだけ、手前へふくらむ
    const PWD = 0.118;
    const PHT = PWD * 747 / 1024;
    const PX = -0.022;
    const PY = 0.116;
    const rows = [[0, 566, 660], [30, 545, 690], [100, 352, 800], [230, 332, 880], [290, 318, 905], [370, 296, 930], [460, 260, 962], [540, 236, 1000], [640, 226, 1010], [690, 380, 850]];
    const hull = (py) => {
      if (py <= rows[0][0] || py >= 690) return null;
      let k = 0;
      while (rows[k + 1][0] < py) k++;
      const f = (py - rows[k][0]) / (rows[k + 1][0] - rows[k][0]);
      return [rows[k][1] + (rows[k + 1][1] - rows[k][1]) * f, rows[k][2] + (rows[k + 1][2] - rows[k][2]) * f];
    };
    const pg = new THREE.PlaneGeometry(PWD, PHT, 110, 80);
    const pp = pg.attributes.position;
    for (let k = 0; k < pp.count; k++) {
      const px = (pp.getX(k) / PWD + 0.5) * 1178;
      const py = (0.5 - pp.getY(k) / PHT) * 859;
      const e = hull(py);
      if (!e) continue;
      const u = (px - (e[0] + e[1]) / 2) / ((e[1] - e[0]) / 2);
      if (Math.abs(u) >= 1) continue;
      const foot = Math.min(1, (690 - py) / 70);
      pp.setZ(k, Math.sqrt(1 - u * u) * (e[1] - e[0]) / 2 * (PWD / 1178) * 0.52 * foot);
    }
    pg.computeVertexNormals();
    const pic = add(inv, pg, new THREE.MeshStandardMaterial({ map: babel, roughness: 0.72 }), PX, PY, GZ + 0.0035);
    pic.castShadow = true;
    pic.receiveShadow = true;
    b.put(M.brass, frameG(PWD + 0.017, PHT + 0.017, 0.0092, 0.009, 0.002), PX, PY, GZ + 0.0045);
    b.put(M.walnut, frameG(PWD + 0.0035, PHT + 0.0035, 0.0025, 0.0115, 0.001), PX, PY, GZ + 0.0045);
    b.put(M.brass, plate(0.024, 0.0066, 0.0012, 0.0012, 0.0004), PX, 0.0565, GZ + 0.0004);
    // 右に、小さな抽象画が二枚（丸と、八角）
    const daub = (seed, cols) => paint(160, 160, (c, w, h) => {
      const r = mulberry(seed);
      c.fillStyle = cols[0];
      c.fillRect(0, 0, w, h);
      for (let k = 0; k < 90; k++) {
        c.save();
        c.translate(r() * w, r() * h);
        c.rotate((r() - 0.5) * 0.9);
        c.globalAlpha = 0.5 + r() * 0.5;
        c.fillStyle = cols[(r() * cols.length) | 0];
        c.fillRect(-4 - r() * 12, -10 - r() * 20, 8 + r() * 16, 18 + r() * 34);
        c.restore();
      }
    });
    const small = (n, r, px, py, tex) => {
      const turn = n === 8 ? PI / 8 : 0;
      b.put(M.iron, lathe([[r - 0.001, 0], [r + 0.0036, 0], [r + 0.0036, 0.0045], [r + 0.0022, 0.006], [r - 0.001, 0.006], [r - 0.001, 0]], n), px, py, GZ, [PI / 2, n === 8 ? turn : 0, 0]);
      const m = add(inv, new THREE.CircleGeometry(r + 0.0004, n), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), px, py, GZ + 0.0026);
      m.rotation.z = turn;
    };
    small(40, 0.0152, 0.069, 0.151, daub(3, ['#2b5f86', '#dfe3dc', '#e07a35', '#1d3a5c', '#8fb4c4']));
    small(8, 0.0135, 0.069, 0.114, daub(9, ['#d8cdb8', '#b9a37c', '#efe7d8', '#9db1b4', '#c98f86']));
    // 手前の柵：真鍮の柱に、赤い綱
    const post = (px) => {
      b.put(M.brass, lathe([[0, 0], [0.0078, 0], [0.0078, 0.0016], [0.003, 0.0036], [0.0016, 0.006], [0.0016, 0.034], [0.0026, 0.0352], [0.0026, 0.037], [0.0012, 0.038], [0.0028, 0.0408], [0, 0.0436]], 16), px, 0.0117, 0.008);
    };
    for (const px of [-0.084, -0.036, 0.012]) post(px);
    for (const px of [-0.084, -0.036]) {
      const pts = [];
      for (let k = 0; k <= 8; k++) { const f = k / 8; pts.push(v3(px + f * 0.048, 0.046 - Math.sin(f * PI) * 0.0125, 0.008 + 0.0024)); }
      b.put(M.red, tube(pts, 0.0019, { radial: 7, steps: 20 }));
    }

    // スマホ：本物のアプリの画面。押すと、真ん中の丸いボタンが沈んで絵を読み取り、会話の画面になる
    const cam = board(590, 1252);
    let scan = -1;      // 読み取りの進み 0〜1（-1 は待ち）
    let told = false;
    const drawCam = () => cam.draw((c, w, h) => {
      c.fillStyle = '#fcf5d7';
      c.fillRect(0, 0, w, h);
      if (app.image && app.image.width) c.drawImage(app.image, 0, 0, w, h);
      if (scan < 0) return;
      if (scan < 0.2) { c.fillStyle = `rgba(120,80,20,${0.35 * (1 - scan / 0.2)})`; c.beginPath(); c.arc(294, 1056, 42, 0, 6.3); c.fill(); }
      // 絵（y 88〜520）の上に、四隅のかぎと、行き来する光の帯
      const x0 = 34;
      const y0 = 116;
      const y1 = 492;
      c.strokeStyle = '#fff';
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      for (const sx of [0, 1]) for (const sy of [0, 1]) {
        const cx = sx ? w - x0 : x0;
        const cy = sy ? y1 : y0;
        c.beginPath(); c.moveTo(cx, cy + (sy ? -56 : 56)); c.lineTo(cx, cy); c.lineTo(cx + (sx ? -56 : 56), cy); c.stroke();
      }
      const ly = y0 + (y1 - y0) * (0.5 - 0.5 * Math.cos(scan * PI * 3));
      const gr = c.createLinearGradient(0, ly - 46, 0, ly + 46);
      gr.addColorStop(0, 'rgba(217,74,79,0)'); gr.addColorStop(0.5, 'rgba(255,120,118,0.8)'); gr.addColorStop(1, 'rgba(217,74,79,0)');
      c.save();
      c.beginPath(); c.rect(0, 88, w, 432); c.clip();
      c.fillStyle = gr;
      c.fillRect(x0, ly - 46, w - x0 * 2, 92);
      c.restore();
    });
    drawCam();
    const ph = phone(inv, cam.t, 0.063, 0.0117, 0.036, 0.16, -0.22);
    let ready = false;
    tick((t, dt) => {
      if (!ready && app.image && app.image.width) { ready = true; drawCam(); }
      if (scan < 0) return;
      scan += dt / 1.5;
      if (scan >= 1) {
        scan = -1;
        told = true;
        ph.face.material.map = talk;
        if (audio) audio.sfx('told');
        return;
      }
      drawCam();
    });
    return {
      fit: [0.29, 0.29], mid: 0.095,
      press() {
        if (scan >= 0) return;
        if (audio) audio.sfx('press');
        if (told) { told = false; ph.face.material.map = cam.t; drawCam(); } else scan = 0;
      },
    };
  }

  // ── anpi：白い丸ボタンひとつで、家族に無事を知らせる。基板につながっていて、スマホの一覧が緑になる
  function button({ inv, b, tick }) {
    const white = mat(0xf0ece2, { roughness: 0.42 });
    const green = mat(0x0f5b52, { roughness: 0.6 });
    const PY = 0.0115;
    b.put(green, plate(0.19, 0.118, 0.0105, 0.017, 0.003), 0, 0.0055, 0, [-PI / 2, 0, 0]);
    b.put(M.cream, plate(0.178, 0.106, 0.002, 0.012, 0.0008), 0, 0.0108, 0, [-PI / 2, 0, 0]);
    // ボタン：手のひらに収まる、なめらかな楕円の器。真ん中に丸いボタン
    const KX = -0.046;
    const KZ = 0.016;
    const S = [1.22, 1, 0.94];
    b.put(white, lathe([[0, 0], [0.03, 0], [0.0335, 0.0018], [0.0352, 0.0055], [0.0345, 0.0098], [0.031, 0.0138], [0.0235, 0.0172], [0.0156, 0.0186], [0.0136, 0.0183], [0.0128, 0.0168], [0.0126, 0.013]], 48), KX, PY, KZ, null, S);
    b.put(M.steel, new THREE.TorusGeometry(0.0349, 0.0007, 6, 56), KX, PY + 0.0045, KZ, [PI / 2, 0, 0], [S[0] * 1.004, 1, S[2] * 1.004]);
    const key = new THREE.Group();
    key.position.set(KX, PY + 0.0135, KZ);
    inv.add(key);
    const kb = new Bag();
    kb.put(white, lathe([[0, 0], [0.0119, 0], [0.0119, 0.0056], [0.0112, 0.0068], [0.0086, 0.0073], [0, 0.0068]], 36));
    kb.build(key);
    const ringM = glow('#3b3a34', 1);
    const ring = add(inv, new THREE.TorusGeometry(0.0143, 0.0008, 6, 40), ringM, KX, PY + 0.0188, KZ);
    ring.rotation.x = PI / 2;
    ring.scale.set(S[0] * 0.96, S[2], 1);
    // 基板：穴の並んだ白い板に、黒い基板。銀のふた、ピン、USB の線
    const BXX = 0.048;
    const BZZ = 0.026;
    const holes = paint(360, 220, (c, w, h) => {
      c.fillStyle = '#e9e6dd';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#6f6c66';
      for (let j = 0; j < 12; j++) for (let i = 0; i < 26; i++) { if (j === 5 || j === 6) continue; c.fillRect(13 + i * 13.2, 30 + j * 14.4, 5, 5); }
      c.fillStyle = '#c9544a'; c.fillRect(10, 10, w - 20, 2.5);
      c.fillStyle = '#3e6aa8'; c.fillRect(10, h - 13, w - 20, 2.5);
      c.fillStyle = '#d2cec3'; c.fillRect(0, 106, w, 9);
    });
    b.put(white, rboxG(0.072, 0.0076, 0.044, 0.0012), BXX, PY + 0.0042, BZZ);
    const top = add(inv, new THREE.PlaneGeometry(0.0705, 0.0425), new THREE.MeshStandardMaterial({ map: holes, roughness: 0.6 }), BXX, PY + 0.00815, BZZ);
    top.rotation.x = -PI / 2;
    top.receiveShadow = true;
    const ey = PY + 0.0138;
    b.put(shell, rboxG(0.05, 0.0016, 0.026, 0.0006), BXX + 0.002, ey, BZZ);
    b.put(M.steel, rboxG(0.0178, 0.0032, 0.0162, 0.0008), BXX + 0.0125, ey + 0.0022, BZZ);
    b.put(M.brass, flatG(0.0052, 0.0003, 0.0155), BXX + 0.0243, ey + 0.001, BZZ);
    b.put(M.steel, rboxG(0.0062, 0.003, 0.0086, 0.0009), BXX - 0.0222, ey + 0.0021, BZZ);
    b.put(M.dark, rboxG(0.006, 0.0018, 0.006, 0.0004), BXX - 0.0065, ey + 0.0015, BZZ + 0.002, [0, PI / 4, 0]);
    for (const s of [-1, 1]) {
      b.put(M.dark, rboxG(0.048, 0.0034, 0.0026, 0.0004), BXX + 0.002, ey - 0.0024, BZZ + s * 0.0114);
      for (let k = 0; k < 15; k++) b.put(M.brass, flatG(0.0007, 0.0022, 0.0007), BXX - 0.0204 + k * 0.0032, ey + 0.0014, BZZ + s * 0.0114);
      b.put(M.brass, lathe([[0, 0], [0.0011, 0], [0.0011, 0.0011], [0, 0.0011]], 8), BXX - 0.0142, ey + 0.0008, BZZ + s * 0.0062);
    }
    const ledM = glow('#4a1512', 1);
    add(inv, rboxG(0.0022, 0.0013, 0.0014, 0.0003), ledM, BXX - 0.0005, ey + 0.0014, BZZ - 0.0062);
    // ボタンから基板への線（二本）と、USB の線
    const wire = (m, a, z2, up) => b.put(m, tube([v3(KX + 0.036, PY + 0.0045, KZ + a), v3(KX + 0.05, PY + 0.0035, KZ + a * 1.5), v3(BXX - 0.031, PY + 0.016 + up, z2), v3(BXX - 0.027, PY + 0.0165 + up, z2), v3(BXX - 0.0245, PY + 0.008, z2)], 0.0009, { radial: 6, steps: 26 }));
    wire(M.red, 0.002, BZZ + 0.0178, 0.001);
    wire(M.dark, -0.003, BZZ - 0.0178, 0.003);

    // スマホ：発表のときの画面をそのまま。地震の赤い帯と、家族の一覧。物理ボタンの人だけ、まだ白い
    const list = board(590, 1252);
    const UI = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Hiragino Sans", "Noto Sans JP", sans-serif';
    const people = [['筑波花子', 'Cさん'], ['筑波太郎(物理ボタン)', 'Tsukuba_tarou'], ['筑波一郎', 'Aさん'], ['筑波次郎', 'Bさん']];
    const TEAL = '#0c6353';
    const PALE = '#8f9184';
    let safe = false;
    let pop = 0;
    const draw = () => list.draw((c, w, h) => {
      const line = (col, lw, fn) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); fn(); c.stroke(); };
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.fillStyle = '#fefee6';
      c.fillRect(0, 0, w, h);
      // 上の帯：時刻、黒い島、電波と電池
      c.fillStyle = '#000';
      rr(c, 196, 17, 198, 54, 27); c.fill();
      c.fillStyle = '#111';
      c.textAlign = 'center';
      c.font = `600 28px ${UI}`;
      c.fillText('10:42', 88, 45);
      for (let k = 0; k < 4; k++) c.fillRect(440 + k * 7.4, 46 - k * 4.4, 5, 7 + k * 4.4);
      for (const r of [5, 10, 15]) line('#111', 3.4, () => c.arc(488, 52, r - 1.5, -PI * 0.75, -PI * 0.25));
      line('#111', 2, () => c.roundRect ? c.roundRect(511, 35, 32, 18, 5) : c.rect(511, 35, 32, 18));
      c.fillRect(514.5, 38.5, 22, 11);
      c.fillRect(546, 40, 2.5, 7);
      // 題字と、鈴
      c.fillStyle = TEAL;
      c.font = `italic 700 62px ${UI}`;
      c.fillText('anpi', w / 2, 122);
      c.beginPath(); c.moveTo(534, 136); c.quadraticCurveTo(541, 128, 541, 114); c.quadraticCurveTo(541, 101, 552, 99); c.quadraticCurveTo(563, 101, 563, 114); c.quadraticCurveTo(563, 128, 570, 136); c.closePath(); c.fill();
      c.beginPath(); c.arc(552, 138, 6, 0, PI); c.fill();
      c.beginPath(); c.arc(552, 97, 3.5, 0, 6.3); c.fill();
      // 地震の知らせ
      c.fillStyle = '#e60f0b';
      rr(c, 39, 190, 512, 146, 14); c.fill();
      c.textAlign = 'left';
      c.fillStyle = '#fff6ea';
      c.font = `700 44px ${UI}`;
      c.fillText('EARTHQUAKE', 150, 246);
      c.font = `600 24px ${UI}`;
      c.fillText('東京大地震', 152, 291);
      // 家族の一覧
      c.fillStyle = '#dcdec6';
      rr(c, 56, 364, 478, 734, 10); c.fill();
      c.fillStyle = '#16180f';
      c.textAlign = 'center';
      c.font = `700 25px ${UI}`;
      c.fillText('筑波家1', w / 2, 396);
      people.forEach(([name, id], k) => {
        const ok = k !== 1 || safe;
        const g = k === 1 ? pop * 9 : 0;
        const y0 = 426 + k * 133;
        c.fillStyle = ok ? '#12d02c' : '#fefee9';
        rr(c, 101 - g, y0 - g, 388 + g * 2, 119 + g * 2, 14); c.fill();
        line(ok ? '#4fd98c' : '#c9cbb2', 2.5, () => rr(c, 101 - g, y0 - g, 388 + g * 2, 119 + g * 2, 14));
        line('#101a0e', 5.5, () => c.arc(157, y0 + 59, 28, 0, 6.3));
        c.fillStyle = '#101a0e';
        c.beginPath(); c.arc(157, y0 + 50, 9.5, 0, 6.3); c.fill();
        c.beginPath(); c.moveTo(139, y0 + 77); c.quadraticCurveTo(140, y0 + 63, 157, y0 + 63); c.quadraticCurveTo(174, y0 + 63, 175, y0 + 77); c.closePath(); c.fill();
        c.textAlign = 'left';
        c.fillStyle = ok ? '#f4fff0' : '#16180f';
        c.font = `700 25px ${UI}`;
        c.fillText(name, 201, y0 + 43);
        c.fillStyle = ok ? '#c9f7cf' : '#4b4d42';
        c.font = `500 22px ${UI}`;
        c.fillText(id, 201, y0 + 80);
      });
      // 歯車
      line(TEAL, 5, () => c.arc(w / 2, 1026, 17, 0, 6.3));
      for (let k = 0; k < 8; k++) { const a = k * PI / 4; line(TEAL, 6, () => { c.moveTo(w / 2 + Math.cos(a) * 19, 1026 + Math.sin(a) * 19); c.lineTo(w / 2 + Math.cos(a) * 22, 1026 + Math.sin(a) * 22); }); }
      for (let k = 0; k < 3; k++) { const a = k * PI * 2 / 3; line(TEAL, 4, () => { c.moveTo(w / 2, 1026); c.lineTo(w / 2 + Math.cos(a) * 16, 1026 + Math.sin(a) * 16); }); }
      // 下の五つ：読み取り、地図、家（いまここ）、人、握手
      const ny = 1168;
      const head = (x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.3); };
      line(PALE, 5, () => {
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) { c.moveTo(56 + sx * 29, ny + sy * 15); c.lineTo(56 + sx * 29, ny + sy * 28); c.lineTo(56 + sx * 16, ny + sy * 28); }
        head(56, ny - 7, 7);
        c.moveTo(42, ny + 16); c.quadraticCurveTo(43, ny + 5, 56, ny + 5); c.quadraticCurveTo(69, ny + 5, 70, ny + 16); c.closePath();
      });
      line(PALE, 5, () => {
        c.rect(150, ny - 27, 50, 54);
        c.moveTo(175, ny + 12); c.quadraticCurveTo(161, ny - 2, 162, ny - 8); c.arc(175, ny - 8, 13, PI, 0); c.quadraticCurveTo(189, ny - 2, 175, ny + 12);
        head(175, ny - 8, 3);
      });
      line(TEAL, 6, () => {
        c.moveTo(263, ny + 2); c.lineTo(295, ny - 28); c.lineTo(327, ny + 2);
        c.moveTo(272, ny - 4); c.lineTo(272, ny + 27); c.lineTo(287, ny + 27); c.lineTo(287, ny + 8); c.lineTo(303, ny + 8); c.lineTo(303, ny + 27); c.lineTo(318, ny + 27); c.lineTo(318, ny - 4);
      });
      line(PALE, 5, () => {
        head(415, ny - 13, 12);
        c.moveTo(388, ny + 25); c.quadraticCurveTo(389, ny + 7, 415, ny + 7); c.quadraticCurveTo(441, ny + 7, 442, ny + 25); c.closePath();
      });
      line(PALE, 5, () => {
        c.moveTo(535, ny + 27); c.lineTo(509, ny + 1); c.quadraticCurveTo(500, ny - 14, 512, ny - 24); c.quadraticCurveTo(525, ny - 31, 535, ny - 19); c.quadraticCurveTo(545, ny - 31, 558, ny - 24); c.quadraticCurveTo(570, ny - 14, 561, ny + 1); c.closePath();
        c.moveTo(535, ny - 19); c.lineTo(521, ny - 5); c.quadraticCurveTo(527, ny + 4, 536, ny - 5); c.lineTo(553, ny + 9);
        c.moveTo(539, ny + 7); c.lineTo(547, ny + 15);
      });
      c.fillStyle = '#111';
      rr(c, 190, 1230, 210, 7, 3.5); c.fill();
    });
    draw();
    phone(inv, list.t, 0.044, 0.0118, -0.022, 0.2, -0.1);
    let go = -1;       // 押してからの秒
    const OFF = new THREE.Color('#3b3a34');
    const ON = new THREE.Color('#58cf7d');
    const LED0 = new THREE.Color('#4a1512');
    const LED1 = new THREE.Color('#ff4a38');
    let ready = false;
    tick((t, dt) => {
      if (!ready) { ready = true; draw(); }
      if (go < 0) return;
      const was = go;
      go += dt;
      // 押しこまれて戻る → 基板の赤い灯りが点滅 → 一覧の、物理ボタンの人が緑に
      key.position.y = PY + 0.0135 - 0.0026 * Math.max(0, Math.min(1, go / 0.05) - Math.max(0, Math.min(1, (go - 0.16) / 0.14)));
      ledM.color.copy(go < 1 && (go * 7) % 1 < 0.5 ? LED1 : LED0);
      const k = go < 0.9 ? 0 : 1;
      ringM.color.lerpColors(OFF, ON, k);
      if (was < 0.9 && go >= 0.9) { safe = true; if (audio) audio.sfx('safe'); }
      const p = go < 0.9 ? 0 : Math.max(0, 1 - (go - 0.9) / 0.35);
      if (p !== pop || (was < 0.9 && go >= 0.9)) { pop = p; draw(); }
      if (go > 1.6) { go = -1; pop = 0; }
    });
    return {
      fit: [0.29, 0.25], mid: 0.055,
      press() {
        if (go >= 0 && go < 0.9) return;
        if (audio) audio.sfx('press');
        safe = false;
        pop = 0;
        draw();
        go = 0;
      },
    };
  }

  const KINDS = { rapper, gallery, button };
  content.works.slice(0, SPOT.length).forEach((wk, i) => {
    const sp = SPOT[i];
    const inv = new THREE.Group();
    inv.position.set(sp.x, sp.y, sp.z);
    inv.scale.setScalar(sp.s);
    body.add(inv);
    const b = new Bag();
    const moves = [];
    const it = (KINDS[wk.object] || button)({ inv, b, tick: (f) => moves.push(f) });
    b.build(inv, { cast: true, receive: true });
    const box = add(body, flatG(it.fit[0] * 0.78 * sp.s, it.mid * 2 * sp.s, 0.15 * sp.s), M.dark, sp.x, sp.y + it.mid * sp.s, sp.z);
    box.visible = false;
    hit(box, 'work', i, anchor(body, sp.x, sp.y + it.mid * sp.s, sp.z, 0.06, 0.24));
    box.userData.fit = [it.fit[0] * sp.s * 1.3, it.fit[1] * sp.s * 1.25];
    box.userData.poke = it.press;

    // 寄ってから、つかんで左右に引くと、その手で回る。離すと、惰性でしばらく回って止まる
    let rot = sp.r;
    let om = 0;
    let held = false;
    let u0 = 0;
    let rot0 = 0;
    let prev = rot;
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();
    const R = new THREE.Vector3();
    const Q = new THREE.Vector3();
    const plane = new THREE.Plane();
    const uAt = (ray) => (ray.intersectPlane(plane, Q) ? Q.sub(P).dot(R) : null);
    box.userData.grab = {
      can: () => state.sel === box,
      start(ray) {
        inv.getWorldPosition(P);
        N.copy(ray.direction).negate();
        N.y = 0;
        N.normalize();
        plane.setFromNormalAndCoplanarPoint(N, P);
        R.set(N.z, 0, -N.x);
        u0 = uAt(ray) ?? 0;
        rot0 = rot;
        om = 0;
        held = true;
        if (audio) audio.sfx('arm');
      },
      move(ray) {
        const u = uAt(ray);
        if (u !== null) rot = rot0 + (u - u0) / (0.065 * sp.s);
      },
      end() { held = false; },
    };
    ticks.push((t, dt) => {
      if (held) {
        if (dt > 0) om += ((rot - prev) / dt - om) * 0.4;
      } else {
        rot += om * dt;
        om *= Math.exp(-dt * 1.5);
      }
      prev = rot;
      inv.rotation.y = rot;
      moves.forEach((f) => f(t, dt));
    });
  });
}
