// 好きな音楽。三階の寝室。
//   壁の桟に立てかけた表紙を押すと、盤が表紙の口から上へ抜け出る（勝手には鳴らない）。
//   その盤をつかんでプレーヤーの皿まで運ぶと、腕が動いて針が降り、曲が始まる。
//   皿の盤をつかんで外すと止まる。別の盤を載せると、前の一枚は自分の表紙へ帰る。
//   プレーヤーを押すと、針の上げ下げ。
// （本は books.js）

import * as THREE from 'three';
import { add, mat, rboxG, boxG, flatG, Bag, board, cover, fit, mulberry, paint, F_GOTHIC } from './kit.js';
import { PI, v3, lathe, tube, rod, ballG, plate } from './parts.js';
import { buildBooks } from './books.js';
import { paintPrint, hasPrint } from './prints.js';

const shade = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
const sm = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const toward = (v, goal, step) => (v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step));

// ───────────────────────── レコードの表紙

const SLEEVE_ART = [
  // 重なる半円
  (g, s, c) => {
    for (let k = 6; k >= 1; k--) {
      g.fillStyle = k % 2 ? c[1] : shade(c[1], 0.45);
      g.beginPath(); g.arc(s / 2, s * 0.72, s * 0.085 * k, Math.PI, Math.PI * 2); g.fill();
    }
    g.fillStyle = shade(c[0], 0.5);
    g.fillRect(0, s * 0.72, s, s * 0.28);
  },
  // だんだん大きくなる点
  (g, s, c) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const d = Math.hypot(x - 5.2, y - 2.4);
      g.fillStyle = d < 2.2 ? '#fff3d0' : c[1];
      g.beginPath(); g.arc(s * (0.12 + x * 0.108), s * (0.12 + y * 0.108), s * Math.max(0.006, 0.046 - d * 0.0062), 0, 6.3); g.fill();
    }
  },
  // 透ける円が三つ
  (g, s, c) => {
    g.globalCompositeOperation = 'screen';
    [[0.4, 0.4, c[1]], [0.62, 0.48, '#3fb8c8'], [0.48, 0.64, '#f0c040']].forEach(([x, y, col]) => {
      g.fillStyle = col;
      g.beginPath(); g.arc(s * x, s * y, s * 0.24, 0, 6.3); g.fill();
    });
    g.globalCompositeOperation = 'source-over';
  },
  // 色の帯と、小さな月
  (g, s, c) => {
    const cols = [c[1], shade(c[1], 0.7), '#f0c890', shade(c[0], 1.8), shade(c[1], 0.45)];
    cols.forEach((col, k) => { g.fillStyle = col; g.fillRect(0, s * (0.46 + k * 0.11), s, s * 0.11 + 1); });
    g.fillStyle = '#fff6e0';
    g.beginPath(); g.arc(s * 0.7, s * 0.26, s * 0.085, 0, 6.3); g.fill();
  },
  // ななめの線
  (g, s, c) => {
    g.strokeStyle = c[1];
    g.lineWidth = s * 0.035;
    for (let k = -6; k < 12; k++) { g.beginPath(); g.moveTo(k * s * 0.12, s); g.lineTo(k * s * 0.12 + s * 0.6, 0); g.stroke(); }
    g.fillStyle = c[0];
    g.beginPath(); g.arc(s / 2, s / 2, s * 0.2, 0, 6.3); g.fill();
    g.fillStyle = '#fff3d0';
    g.beginPath(); g.arc(s / 2, s / 2, s * 0.11, 0, 6.3); g.fill();
  },
];

export function paintSleeve(g, s, album, i, img) {
  const c = album.colors || ['#22264a', '#ff7a59'];
  if (album.jacket && !album.blocked) {   // 本物のジャケットは covers.js が重ねる。ここは、遠目に見える紙の色だけ
    g.fillStyle = album.paper;
    g.fillRect(0, 0, s, s);
    return;
  }
  if (img) { cover(g, img, 0, 0, s, s); return; }
  g.fillStyle = c[0];
  g.fillRect(0, 0, s, s);
  if (hasPrint(album.art)) paintPrint(g, album.art, 0, 0, s, s, c);
  else SLEEVE_ART[i % SLEEVE_ART.length](g, s, c);
  // 長年出し入れした輪の跡と、角のすれ
  g.strokeStyle = 'rgba(255,255,255,0.07)';
  g.lineWidth = s * 0.012;
  g.beginPath(); g.arc(s / 2, s / 2, s * 0.44, 0, 6.3); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.14)';
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, s - 3, s - 3);
}

// 盤の表：溝と、まんなかの紙
function paintDisc(g, s, album) {
  const c = album.colors || ['#22264a', '#ff7a59'];
  const h = s / 2;
  g.fillStyle = '#09090c';
  g.fillRect(0, 0, s, s);
  // 溝。曲の切れ目だけ黒く抜ける
  const r = mulberry(album.title.length * 7 + 3);
  for (let rr = h * 0.42; rr < h * 0.97; rr += 1.6) {
    g.strokeStyle = `rgba(255,255,255,${0.025 + r() * 0.05})`;
    g.lineWidth = 0.8;
    g.beginPath(); g.arc(h, h, rr, 0, 6.3); g.stroke();
  }
  for (const k of [0.56, 0.68, 0.79, 0.9]) {
    g.strokeStyle = 'rgba(0,0,0,0.75)';
    g.lineWidth = 2.4;
    g.beginPath(); g.arc(h, h, h * k, 0, 6.3); g.stroke();
  }
  // 紙
  g.fillStyle = c[1];
  g.beginPath(); g.arc(h, h, h * 0.385, 0, 6.3); g.fill();
  g.fillStyle = c[0];
  g.beginPath(); g.arc(h, h, h * 0.385, Math.PI * 0.08, Math.PI * 0.92); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.3)';
  g.lineWidth = 1.5;
  g.beginPath(); g.arc(h, h, h * 0.33, 0, 6.3); g.stroke();
  g.fillStyle = c[0];
  g.textAlign = 'center';
  fit(g, album.title, h * 0.56, h * 0.11, F_GOTHIC, 900);
  g.fillText(album.title, h, h * 0.8);
  g.fillStyle = c[1];
  fit(g, album.by || '', h * 0.5, h * 0.07, F_GOTHIC, 500);
  g.fillText(album.by || '', h, h * 1.17);
  fit(g, '33 rpm', h * 0.3, h * 0.07, F_GOTHIC, 900);
  g.fillText('33 rpm', h, h * 1.28);
  g.textAlign = 'left';
  g.fillStyle = '#050506';
  g.beginPath(); g.arc(h, h, h * 0.035, 0, 6.3); g.fill();
}

// 回っても動かない、盤の照り
function shineTex() {
  return paint(256, 256, (g, s) => {
    const h = s / 2;
    g.clearRect(0, 0, s, s);
    for (let a = 0; a < 360; a += 1.5) {
      const d1 = Math.abs(((a - 35 + 540) % 360) - 180);
      const d2 = Math.abs(((a - 215 + 540) % 360) - 180);
      const k = Math.max(0, 1 - d1 / 26) ** 2 * 0.9 + Math.max(0, 1 - d2 / 20) ** 2 * 0.5;
      if (k < 0.01) continue;
      g.fillStyle = `rgba(255,244,226,${k})`;
      g.beginPath();
      g.moveTo(h, h);
      g.arc(h, h, h * 0.985, (a * Math.PI) / 180, ((a + 1.7) * Math.PI) / 180);
      g.fill();
    }
    // 紙のところは照らさない
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(h, h, h * 0.4, 0, 6.3); g.fill();
    g.globalCompositeOperation = 'source-over';
  });
}

// ───────────────────────── 置く

export function buildMedia(ctx) {
  buildBooks(ctx);
  buildRecords(ctx);
}

function buildRecords(ctx) {
  const { body, B, M, ticks, redraws, sheet, loadImg, anchor, hit, halo, state, content, audio } = ctx;
  const { zb, F } = ctx.dims;
  const albums = (content.music || []).slice(0, 5);
  const official = albums.length > 0 && albums.every((al) => al.spotify);   // 公式プレーヤーで鳴る（回転数は変えられない）
  const sfx = (name, delay) => audio && audio.sfx(name, delay);

  const y = F[2];
  const cx = 0.17;   // 低い棚の中心
  const lx = 0.145;  // 壁の桟の中心
  const z = zb + 0.075;
  const top = y + 0.165;
  const R = 0.039;   // 盤の半径
  const S = 0.082;   // 表紙の一辺

  // ── 低い棚
  B.put(M.walnut, rboxG(0.27, 0.014, 0.134, 0.004), cx, top - 0.007, z);
  B.put(M.walnut, boxG(0.26, 0.012, 0.13), cx, y + 0.046, z);
  for (const e of [-1, 0.02, 1]) B.put(M.walnut, boxG(0.012, 0.107, 0.126), cx + e * 0.124, y + 0.1055, z);
  B.put(M.woodD, flatG(0.25, 0.107, 0.004), cx, y + 0.1055, z - 0.061);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    B.put(M.walnut, lathe([[0, 0], [0.005, 0], [0.009, 0.04], [0, 0.04]], 8), cx + sx * 0.108, y, z + sz * 0.045);
    B.put(M.brass, lathe([[0, 0], [0.0056, 0], [0.0062, 0.006], [0, 0.006]], 8), cx + sx * 0.108, y, z + sz * 0.045);
  }
  // 左：背を見せて並ぶレコード。何枚かは少し手前に飛び出している
  {
    const r = mulberry(19);
    const cols = [M.red, M.navy, M.mustard, M.cream, M.teal, M.rust, M.dark, M.greenD, M.white];
    let x = cx - 0.115;
    while (x < cx - 0.012) {
      const w = 0.003 + r() * 0.0035;
      const out = r() < 0.2 ? 0.008 : 0;
      B.put(cols[(r() * cols.length) | 0], boxG(w, 0.088 + r() * 0.006, 0.09), x + w / 2, y + 0.052 + 0.047, z + 0.004 + out, [0, 0, (r() - 0.5) * 0.05]);
      x += w + 0.0012;
    }
  }
  // 右：すだれの引き戸
  B.put(M.oak, plate(0.108, 0.1, 0.008, 0.005, 0.002), cx + 0.064, y + 0.1055, z + 0.058);
  for (let k = 0; k < 8; k++) B.put(M.walnut, flatG(0.004, 0.086, 0.003), cx + 0.02 + k * 0.011, y + 0.1055, z + 0.0635);
  B.put(M.brass, ballG(0.006, 8), cx + 0.108, y + 0.1055, z + 0.066);

  // ── プレーヤー
  const px = cx - 0.05;
  const dk = top + 0.024;                             // 天板の高さ
  const pc = v3(px - 0.022, dk + 0.0105, z + 0.002);  // 盤が載るところ（ゴムの上）
  B.put(M.walnut, rboxG(0.156, 0.02, 0.122, 0.007), px, top + 0.012, z);
  B.put(M.dark, rboxG(0.148, 0.004, 0.114, 0.0018), px, dk - 0.0012, z);
  B.put(M.brass, rboxG(0.151, 0.0016, 0.117, 0.0008), px, dk - 0.0036, z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    B.put(M.rubber, new THREE.CylinderGeometry(0.0075, 0.0085, 0.005, 12), px + sx * 0.06, top + 0.0025, z + sz * 0.045);
    B.put(M.steel, new THREE.CylinderGeometry(0.009, 0.009, 0.0012, 12), px + sx * 0.06, top + 0.0056, z + sz * 0.045);
  }
  // 回る皿：縁の点々とゴムの敷物ごと回す
  const plat = new THREE.Group();
  plat.position.set(pc.x, dk, pc.z);
  body.add(plat);
  {
    const pb = new Bag();
    pb.put(M.steel, lathe([[0, 0], [0.0455, 0], [0.0465, 0.001], [0.0465, 0.0078], [0.0455, 0.0088], [0, 0.0088]], 40));
    for (let k = 0; k < 44; k++) {
      const a = (k / 44) * PI * 2;
      pb.put(M.dark, flatG(0.0012, 0.0022, 0.0006), Math.cos(a) * 0.0466, 0.0036 + (k % 2) * 0.0028, Math.sin(a) * 0.0466, [0, -a + PI / 2, 0]);
    }
    pb.put(M.rubber, lathe([[0.004, 0.0088], [0.044, 0.0088], [0.044, 0.0102], [0.04, 0.0105], [0.036, 0.0101], [0.03, 0.0105], [0.024, 0.0101], [0.018, 0.0105], [0.004, 0.0105]], 36));
    pb.put(M.steel, lathe([[0, 0.0088], [0.0017, 0.0088], [0.0017, 0.0148], [0.0008, 0.0162], [0, 0.0162]], 8));
    pb.build(plat, { cast: true, receive: true });
  }
  // 操作まわり：回転数のボタン、速さのつまみ、45 回転用の輪
  // 回転数のボタン（33 / 45）。選んだほうの上に、小さな灯りが点く
  const speedLamps = [];
  const speedHits = [];
  [[px - 0.064, 1], [px - 0.05, 1.35]].forEach(([bx, v], n) => {
    B.put(M.steel, rboxG(0.011, 0.003, 0.007, 0.001), bx, dk + 0.0012, z + 0.05);
    const m = mat(0x10140f, { emissive: 0x7dffa0, emissiveIntensity: 0 });
    add(body, flatG(0.0036, 0.0008, 0.0016), m, bx, dk + 0.0006, z + 0.0435);
    speedLamps.push([m, v]);
    const b = add(body, flatG(0.0135, 0.014, 0.014), M.dark, bx, dk + 0.0085, z + 0.051);
    b.visible = false;
    if (official) return;
    hit(b, 'deck', 1 + n, null, 0.5);
    speedHits.push(b);
    b.userData.pip = false;
    b.userData.tap = () => { deck.speed = v; if (audio) audio.music.rate(v); };
  });
  B.put(M.iron, flatG(0.004, 0.0012, 0.034), px + 0.066, dk + 0.0004, z + 0.03);
  B.put(M.steel, rboxG(0.009, 0.004, 0.006, 0.001), px + 0.066, dk + 0.002, z + 0.036);
  B.put(M.steel, lathe([[0.004, 0], [0.0095, 0], [0.0095, 0.003], [0.008, 0.004], [0.004, 0.004]], 16), px + 0.03, dk, z - 0.047);
  // 始動のボタン：回っているあいだ赤く灯る
  B.put(M.steel, lathe([[0, 0], [0.0068, 0], [0.0068, 0.002], [0, 0.002]], 16), px - 0.03, dk, z + 0.05);
  const lampM = mat(0x2a0806, { emissive: 0xff3a22, emissiveIntensity: 0 });
  add(body, new THREE.CylinderGeometry(0.0048, 0.0048, 0.0018, 16), lampM, px - 0.03, dk + 0.0026, z + 0.05);
  const lampH = halo(body, 0xff4a30, 0.05, 0, px - 0.03, dk + 0.006, z + 0.05);
  // 音の大きさで灯る、小さな窓の列
  const leds = [];
  B.put(M.iron, rboxG(0.05, 0.007, 0.002, 0.0008), px + 0.012, top + 0.012, z + 0.0615);
  for (let k = 0; k < 7; k++) {
    const m = mat(0x0c0d0c, { emissive: k < 4 ? 0x58ff88 : k < 6 ? 0xffc23a : 0xff4530, emissiveIntensity: 0 });
    add(body, flatG(0.0042, 0.0036, 0.0008), m, px - 0.006 + k * 0.006, top + 0.012, z + 0.0627);
    leds.push(m);
  }
  // 奥に立てて開けてある、透明のふた
  {
    const hood = new THREE.Group();
    hood.position.set(px, dk + 0.002, z - 0.058);
    hood.rotation.x = -0.09;
    body.add(hood);
    const hb = new Bag();
    const pane = mat(0xe4f1f6, { roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false });
    const w = 0.154;
    const d = 0.118;
    const rim = 0.028;
    hb.put(pane, flatG(w, d, 0.0016), 0, d / 2, 0);
    hb.put(M.glass, flatG(w, 0.0016, rim), 0, d - 0.0008, rim / 2);
    hb.put(M.glass, flatG(w, 0.0016, rim), 0, 0.0008, rim / 2);
    for (const sx of [-1, 1]) hb.put(M.glass, flatG(0.0016, d, rim), sx * (w / 2 - 0.0008), d / 2, rim / 2);
    hb.build(hood, { cast: false, receive: false });
    for (const sx of [-1, 1]) B.put(M.steel, rboxG(0.012, 0.008, 0.006, 0.0015), px + sx * 0.05, dk + 0.003, z - 0.056);
  }

  // ── 腕。yaw が横の振り、pitch が上げ下げ
  const piv = v3(px + 0.054, dk, z - 0.036);
  const PIVOT_H = 0.0215;
  const TIP = [-0.0075, -0.0085, 0.0775];              // 針先（腕の中での位置）
  B.put(M.steel, lathe([[0, 0], [0.012, 0], [0.012, 0.003], [0.0085, 0.005], [0.0085, 0.013], [0.006, 0.0165], [0, 0.0165]], 20), piv.x, piv.y, piv.z);
  B.put(M.brass, new THREE.TorusGeometry(0.0088, 0.0009, 5, 20), piv.x, piv.y + 0.0075, piv.z, [PI / 2, 0, 0]);
  B.put(M.dark, lathe([[0, 0], [0.0042, 0], [0.0042, 0.006], [0.003, 0.0075], [0, 0.0075]], 12), piv.x + 0.014, piv.y, piv.z + 0.012);   // 針圧のつまみ
  // 腕を休ませる台
  const restA = 0.16;
  {
    const rx = piv.x + Math.sin(restA) * 0.05;
    const rz = piv.z + Math.cos(restA) * 0.05;
    B.put(M.steel, lathe([[0, 0], [0.004, 0], [0.004, 0.002], [0.0018, 0.003], [0.0018, 0.016], [0, 0.016]], 10), rx, dk, rz);
    B.put(M.dark, rboxG(0.009, 0.0035, 0.005, 0.001), rx, dk + 0.0172, rz, [0, restA, 0]);
  }
  const yaw = new THREE.Group();
  yaw.position.set(piv.x, piv.y + PIVOT_H, piv.z);
  body.add(yaw);
  const pitch = new THREE.Group();
  yaw.add(pitch);
  {
    const ab = new Bag();
    ab.put(M.steel, ballG(0.0048, 10));
    // 管はゆるい S 字。先は盤の中心へ少し内に振る
    ab.put(M.steel, tube([v3(0, 0, -0.012), v3(0, 0, 0.012), v3(0.0035, 0, 0.036), v3(0.0028, -0.0004, 0.054), v3(-0.0035, -0.001, 0.068)], 0.0016, { radial: 7, steps: 20 }));
    ab.put(M.dark, rboxG(0.0075, 0.0022, 0.0155, 0.0008), -0.0052, -0.0016, 0.0735, [0, -0.38, 0]);   // 先の板
    ab.put(M.steel, tube([v3(-0.0005, -0.001, 0.07), v3(0.0035, 0.0004, 0.0745), v3(0.0052, 0.0026, 0.0765)], 0.0007, { radial: 5 }));   // 指かけ
    ab.put(M.cream, rboxG(0.0058, 0.0038, 0.0085, 0.0008), -0.006, -0.0044, 0.0745, [0, -0.38, 0]);   // 針の箱
    ab.put(M.red, flatG(0.0012, 0.0014, 0.003), -0.0073, -0.0066, 0.0775, [0, -0.38, 0]);
    ab.put(M.steel, new THREE.CylinderGeometry(0.0003, 0.0001, 0.0022, 4), TIP[0], TIP[1] + 0.0011, TIP[2]);
    // 後ろの重り
    ab.put(M.steel, new THREE.CylinderGeometry(0.0062, 0.0062, 0.012, 16), 0, 0, -0.0185, [PI / 2, 0, 0]);
    ab.put(M.brass, new THREE.CylinderGeometry(0.0064, 0.0064, 0.0022, 16), 0, 0, -0.0125, [PI / 2, 0, 0]);
    ab.put(M.dark, new THREE.CylinderGeometry(0.003, 0.003, 0.004, 10), 0, 0, -0.0262, [PI / 2, 0, 0]);
    ab.build(pitch, { cast: true, receive: false });
  }
  // 針先が盤の中心から r のところへ来る角度
  const angleFor = (r) => {
    for (let a = 0.2; a > -1.7; a -= 0.002) {
      const nx = piv.x + TIP[0] * Math.cos(a) + TIP[2] * Math.sin(a);
      const nz = piv.z - TIP[0] * Math.sin(a) + TIP[2] * Math.cos(a);
      if (Math.hypot(nx - pc.x, nz - pc.z) <= r) return a;
    }
    return -0.7;
  };
  const A_OUT = angleFor(R - 0.003);
  const A_IN = angleFor(0.019);
  const DROP = Math.atan2(dk + PIVOT_H + TIP[1] - (pc.y + 0.0016), TIP[2]);   // 針が盤に触れるまで下げる角度

  // ── スピーカー。音に合わせて、振動板が前後する
  const sx0 = cx + 0.098;
  const sy0 = top + 0.052;
  const sz0 = z - 0.012;
  B.put(M.walnut, rboxG(0.066, 0.104, 0.064, 0.007), sx0, sy0, sz0);
  B.put(M.dark, plate(0.056, 0.094, 0.003, 0.005, 0.001), sx0, sy0, sz0 + 0.0315);
  B.put(M.brass, flatG(0.012, 0.003, 0.0006), sx0, sy0 - 0.041, sz0 + 0.0352);
  const coneM = mat(0x2a2c31, { roughness: 0.85, side: THREE.DoubleSide });
  const cones = [];
  for (const [dy, r] of [[-0.016, 0.02], [0.027, 0.0095]]) {
    B.put(M.steel, new THREE.TorusGeometry(r + 0.002, 0.0012, 6, 24), sx0, sy0 + dy, sz0 + 0.0352);
    const cone = new THREE.Group();
    cone.position.set(sx0, sy0 + dy, sz0 + 0.0352);
    body.add(cone);
    const cb = new Bag();
    cb.put(coneM, lathe([[r * 0.3, -0.005], [r, 0], [r + 0.0012, 0], [r * 0.32, -0.0062]], 22), 0, 0, 0, [PI / 2, 0, 0]);
    cb.put(M.cream, ballG(r * 0.32, 10), 0, 0, -0.0052, null, [1, 1, 0.55]);
    cb.build(cone, { cast: false, receive: false });
    cones.push(cone);
  }

  // ── 壁の桟
  const ly = y + 0.385;
  const lz = zb + 0.02;
  const gapX = Math.min(0.094, (0.42 - S) / Math.max(1, albums.length - 1));   // 隣と重ねない
  const lw = (albums.length - 1) * gapX + S + 0.036;
  B.put(M.walnut, boxG(lw, 0.008, 0.034), lx, ly - 0.004, lz);   // 手前に縁は立てない（表紙の下が隠れる）
  B.put(M.walnut, boxG(lw, 0.012, 0.005), lx, ly - 0.006, lz + 0.0155);
  for (const e of [-1, 1]) B.put(M.brass, rod(v3(lx + e * 0.15, ly - 0.008, lz + 0.01), v3(lx + e * 0.15, ly - 0.04, zb + 0.004), 0.003, 0.003, 5));

  // ── 表紙と盤
  const LEAN = -0.2;   // look と同じ傾き。寄ったとき、表紙が画面とぴったり平行になる
  const look = anchor(body, cx - 0.022, y + 0.315, zb + 0.07, 0, 0.2);
  const OUT_P = 0.25;   // 口から抜け出て、まだ表紙のうしろにある
  const shine = shineTex();
  const topG = new THREE.CircleGeometry(R - 0.0003, 48).rotateX(-PI / 2);
  const vinylM = mat(0x0b0b0e, { roughness: 0.24, metalness: 0.35 });
  const vinylG = lathe([[0.0016, 0], [R, 0], [R, 0.0011], [0.017, 0.0016], [0.0016, 0.0016]], 44);
  const recs = albums.map((album, i) => {
    const x = lx + (i - (albums.length - 1) / 2) * gapX;
    const g = new THREE.Group();
    body.add(g);
    const back = add(g, boxG(S, S, 0.0035), M.kraft, 0, S / 2, 0);
    back.castShadow = true;
    const b = board(256, 256);
    let img = null;
    const draw = () => b.draw((gg, w) => paintSleeve(gg, w, album, i, img));
    draw();
    redraws.push(draw);
    loadImg(album.cover, (im) => { img = im; draw(); });
    const face = sheet(b.t, S, S, { roughness: 0.5, emissive: 0xffffff, emissiveMap: b.t, emissiveIntensity: 0.12 });
    face.position.set(0, S / 2, 0.0019);
    g.add(face);
    hit(back, 'music', i, look, 0.5);
    back.userData.pip = i === 0;
    back.userData.pipAt = anchor(body, x, ly + S / 2, zb + 0.03);
    // 盤
    const pose = new THREE.Group();
    body.add(pose);
    const spin = new THREE.Group();
    pose.add(spin);
    add(spin, vinylG, vinylM).castShadow = true;
    const lb = board(256, 256);
    const drawL = () => lb.draw((gg, w) => paintDisc(gg, w, album));
    drawL();
    redraws.push(drawL);
    add(spin, topG, new THREE.MeshStandardMaterial({ map: lb.t, roughness: 0.34, metalness: 0.25 }), 0, 0.00175, 0);
    const glint = add(pose, topG, new THREE.MeshBasicMaterial({ map: shine, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 0.0021, 0);
    // 盤をつかむところ
    const grip = add(pose, new THREE.CylinderGeometry(R, R, 0.004, 20), M.dark, 0, 0.001, 0);
    grip.visible = false;
    hit(grip, 'music', i, look, 0.5);
    // st：in = 表紙の中、out = 口から抜け出ている、held = 手で持っている、on = 皿の上
    return { album, x, draw, g, back, face, pose, spin, glint, grip, k: 0, p: 0, st: 'in', f: 0, w: 0, flat: 0, over: false, hand: v3() };
  });

  // プレーヤーそのものも押せる（針の上げ下げ）
  const deckHit = add(body, flatG(0.156, 0.022, 0.122), M.dark, px, dk - 0.01, z);
  deckHit.visible = false;
  hit(deckHit, 'deck', 0, look, 0.5);
  deckHit.userData.pip = false;
  for (const b of speedHits) b.userData.anchor = look;

  // ── 動き。want = 掛けたい盤、play = 針を降ろしたいか、needle = いま針が降りているか
  const deck = {
    want: -1,
    play: false,
    needle: false,
    hand: false,   // 腕を手でつまんでいるあいだ
    moved: false,  // 腕を手で動かしてから、まだ鳴らしていない
    get pos() { return (A_OUT - arm.a) / (A_OUT - A_IN); },   // 針の位置（0 = 外周、1 = 内周。負なら盤の外）
    speed: 1,
    // 表紙を押した：その盤が口から抜け出る。出ている盤の表紙をもう一度押すと、しまう
    select(i) {
      const r = recs[i];
      const same = !!state.sel && state.sel.userData.action.type === 'music' && state.sel.userData.action.index === i;
      if (r.st === 'in') {
        for (const o of recs) if (o.st === 'out') o.st = 'in';
        r.st = 'out';
        if (audio) audio.music.preload(i, albums[i]);
      } else if (r.st === 'out' && same) {
        r.st = 'in';
      }
    },
    toggle() { if (this.want >= 0) this.play = !this.play; },
    // 曲が終わった：腕が戻り、盤は自分の表紙へ帰る
    finish() {
      const r = recs[this.want];
      this.want = -1;
      this.play = false;
      if (r && r.st === 'on') r.st = 'in';
    },
    // 皿に載せて、針を降ろす
    put(i, p = 0) {
      recs.forEach((q) => { if (q.st === 'on') q.st = 'in'; });
      recs[i].st = 'on';
      recs[i].p = p;
      this.want = i;
      this.play = true;
      arm.dropA = A_OUT;
      if (audio) audio.music.preload(i, albums[i]);
    },
  };
  deck.recs = recs;
  deck.S = S;
  deck.R = R;
  state.deck = deck;
  const arm = { a: restA, up: 0, dropA: A_OUT };

  // 盤をつかんで運ぶ：表紙の上から皿の上まで、指についてくる。皿の上まで来ると吸いつき、そこで離すと載る
  {
    const OVER = v3(pc.x, pc.y + 0.05, pc.z);
    const m4 = new THREE.Matrix4();
    const o = v3();
    const d = v3();
    const a = v3();
    const b = v3();
    recs.forEach((r, i) => {
      const OUT = v3(r.x, ly + S / 2 + 0.064, lz + 0.01);
      r.grip.userData.grab = {
        can: () => !!state.sel && state.sel.userData.action.type === 'music' && r.st !== 'in',
        start() {
          if (r.st === 'on') { deck.want = -1; deck.play = false; }
          r.st = 'held';
          r.over = false;
          r.hand.copy(r.pose.position);
          sfx('sleeve');
        },
        move(ray) {
          m4.copy(body.matrixWorld).invert();
          o.copy(ray.origin).applyMatrix4(m4);
          d.copy(ray.direction).transformDirection(m4);
          a.copy(OUT).sub(o);
          b.copy(OVER).sub(o);
          const la = a.length();
          const lb = b.length();
          a.divideScalar(la);
          b.divideScalar(lb).sub(a);
          const s = Math.min(1, Math.max(0, (d.dot(b) - a.dot(b)) / b.lengthSq()));
          r.hand.copy(o).addScaledVector(d, la + (lb - la) * s * s * (3 - 2 * s));
          r.hand.y = Math.max(r.hand.y, pc.y + 0.012);
          const was = r.over;
          r.over = r.hand.distanceTo(OVER) < 0.05;
          if (r.over) r.hand.copy(OVER);
          if (r.over && !was) sfx('hover');
        },
        end() {
          if (r.over) {   // 皿の上で離した：載って、鳴りはじめる
            deck.put(i, 0.8);
            return true;
          }
          r.st = 'out';   // ほかで離した：表紙の上へ戻る
          r.p = OUT_P;
          return false;
        },
      };
    });
  }

  // 腕をつまんで動かす：指の下に針先が来る角度を求め、離したところへ針を降ろす
  const armHit = add(yaw, flatG(0.03, 0.03, 0.11), M.dark, -0.002, -0.004, 0.036);
  armHit.visible = false;
  hit(armHit, 'deck', 0, look, 0.5);
  armHit.userData.pip = false;
  {
    const inv = new THREE.Matrix4();
    const lr = new THREE.Ray();
    const B0 = Math.atan2(TIP[0], TIP[2]);
    let off = 0;
    const angleAt = (ray) => {
      inv.copy(body.matrixWorld).invert();
      lr.copy(ray).applyMatrix4(inv);
      const k = (pc.y + 0.004 - lr.origin.y) / lr.direction.y;
      if (!(k > 0)) return null;
      return Math.atan2(lr.origin.x + lr.direction.x * k - piv.x, lr.origin.z + lr.direction.z * k - piv.z) - B0;
    };
    armHit.userData.grab = {
      can: () => !!state.sel && state.sel.userData.action.type === 'music',
      start(ray) { const a = angleAt(ray); off = a === null ? 0 : arm.a - a; deck.hand = true; sfx('arm'); },
      move(ray) { const a = angleAt(ray); if (a !== null) arm.a = Math.max(A_IN, Math.min(restA, a + off)); },
      end() {
        deck.hand = false;
        const cur = recs[deck.want];
        if (cur && cur.p === 1 && arm.a <= A_OUT + 0.04) {   // 盤の上で離した：そこから鳴る
          arm.dropA = Math.max(A_IN, Math.min(A_OUT, arm.a));
          arm.a = arm.dropA;
          deck.moved = true;
          deck.play = true;
        } else {
          deck.play = false;
        }
      },
    };
  }
  let rpm = 0;
  let turn = 0;
  let level = 0;
  let onAt = 0;
  ticks.push((t, dt) => {
    const parked = Math.abs(arm.a - restA) < 0.01;
    const cur = recs[deck.want];
    const othersHome = recs.every((r, i) => i === deck.want || r.p < 0.6);
    const live = state.power !== false;   // 屋根の電池が外れているあいだは回らない。針は上がって待つ
    const go = live && !!cur && cur.p === 1 && othersHome && deck.play;

    // 盤：腕がよけているあいだだけ動く。先の一枚が帰ってから、次の一枚が出る
    recs.forEach((r) => {
      const was = r.p;
      // 皿へ降りるのは、腕がよけて、前の一枚が離れてから。それまでは少し上で待つ
      const clear = parked && recs.every((q) => q === r || q.p < 0.6);
      if (r.st === 'on') {
        if (clear) r.p = toward(r.p, 1, dt / 0.85);
      } else if (r.st !== 'held') {
        const goal = r.st === 'out' ? OUT_P : 0;
        if (r.p <= 0.8 || parked) r.p = toward(r.p, goal, dt / (goal > r.p ? 0.85 : 0.6));
      }
      r.w = toward(r.w, r.st === 'on' && !clear && r.p < 1 ? 1 : 0, dt / 0.2);
      r.f = toward(r.f, r.st === 'held' ? 1 : 0, dt / (r.st === 'held' ? 0.07 : 0.22));
      if (was === 0 && r.p > 0) sfx('sleeve');
      if (was < 1 && r.p === 1) sfx('place');
      if (was > 0.12 && r.p <= 0.12 && r.st === 'in') sfx('sleeve');
    });

    // 腕：上げる → 振る → 降ろす。掛かっているあいだは、溝に沿ってゆっくり内へ
    const wasUp = arm.up;
    if (deck.hand) {
      arm.up = toward(arm.up, 1, dt / 0.12);   // つままれている：角度は指が決める
    } else if (deck.needle && go) {
      arm.a = Math.max(A_IN, arm.a + ((A_IN - A_OUT) / 240) * deck.speed * dt);
    } else {
      const swing = go ? arm.dropA : restA;
      if (Math.abs(arm.a - swing) > 0.002) {
        arm.up = toward(arm.up, 1, dt / 0.18);
        if (arm.up > 0.95) arm.a = toward(arm.a, swing, dt * 2.6);
      } else {
        arm.a = swing;
        arm.up = toward(arm.up, 0, dt / 0.3);
      }
    }
    if (wasUp === 0 && arm.up > 0 && !deck.hand) sfx('arm');
    if (go && !deck.hand && !deck.needle && arm.up === 0 && arm.a === arm.dropA) {
      deck.needle = true;
      onAt = t;
      if (audio) audio.music.start(deck.want, albums[deck.want], (A_OUT - arm.dropA) / (A_OUT - A_IN), deck.moved);
      deck.moved = false;
    } else if (deck.needle && (!go || arm.up > 0.2)) {
      deck.needle = false;
      if (!deck.hand) arm.dropA = Math.max(A_IN, Math.min(A_OUT, arm.a));   // 止めたところから、また掛けられる
      if (audio) audio.music.stop();
    }
    state.playing = deck.needle;

    // 皿：針を降ろすつもりになったら回りはじめ、やめたら惰性で止まる
    const spinning = go || (live && deck.hand && !!cur && cur.p === 1);
    rpm += ((spinning ? deck.speed : 0) - rpm) * Math.min(1, dt * (spinning ? 3 : 1.3));
    speedLamps.forEach(([m, v]) => { m.emissiveIntensity = v === deck.speed ? 2.2 * state.pw : 0; });
    turn += dt * 3.49 * rpm;
    plat.rotation.y = -turn;
    lampM.emissiveIntensity = Math.min(1, rpm) * 2.2;
    lampH.material.opacity = Math.min(1, rpm) * 0.5;

    // 音の大きさで、振動板と窓の列が動く
    level += ((official ? (deck.needle ? 0.2 : 0) : (audio && audio.level()) || 0) - level) * Math.min(1, dt * 18);
    cones.forEach((c, i) => {
      c.position.z = sz0 + 0.0352 + level * (i ? 0.0012 : 0.0036);
      c.scale.setScalar(1 + level * (i ? 0.03 : 0.07));
    });
    leds.forEach((m, i) => { m.emissiveIntensity = level * 7.5 > i + 0.4 ? 2.4 : 0; });

    const wob = deck.needle ? Math.sin(turn) : 0;   // 盤のわずかな反りに、針が揺れる
    yaw.rotation.y = arm.a + wob * 0.004;
    pitch.rotation.x = DROP * (1 - arm.up) - 0.1 * arm.up - Math.abs(wob) * 0.004;

    recs.forEach((r, i) => {
      // 表紙：選ぶと桟から一歩前へ出て、まっすぐ立つ
      const pick = r.st !== 'in' || r.p > 0.02 ? 1 : r.back.userData.hot * 0.55;
      r.k += (pick - r.k) * Math.min(1, dt * 6);
      const a = LEAN;
      r.g.position.set(r.x, ly, lz + 0.011);   // 表紙は動かない。選ぶと、盤だけが出てくる
      r.g.rotation.x = a;
      r.face.material.emissiveIntensity = 0.12 + r.k * 0.15;
      // 盤：表紙の口から上へ抜け、弧を描いて皿の上へ。寝かせて、降ろす
      const s1 = sm(r.p, 0, OUT_P);
      const s2 = sm(r.p, 0.26, 0.86);
      const s3 = sm(r.p, 0.8, 1);
      const up = S / 2 + 0.006 + 0.058 * s1;   // 題名の紙が見えるところまで抜け出る
      const ay = r.g.position.y + up * Math.cos(a);
      const az = r.g.position.z + up * Math.sin(a) - 0.001;
      const arc = Math.sin(PI * s2);
      r.pose.position.set(
        r.x + (pc.x - r.x) * s2,
        ay + (pc.y + 0.05 - ay) * s2 + arc * 0.015 - 0.05 * s3 + 0.05 * r.w,
        az + (pc.z - az) * s2 + arc * 0.06,
      );
      let rx = (PI / 2 + a) * (1 - s2);
      if (r.f > 0) {
        // 手で持っているあいだ：指の位置へ。皿に近いほど寝かせる
        if (r.st === 'held') r.flat += (sm(1 - Math.hypot(r.hand.x - pc.x, r.hand.z - pc.z) / 0.16, 0, 1) - r.flat) * Math.min(1, dt * 14);
        r.pose.position.lerp(r.hand, r.f);
        rx += ((PI / 2) * (1 - r.flat) - rx) * r.f;
      }
      r.pose.rotation.x = rx;
      r.spin.rotation.y = r.p === 1 ? -turn : 0;
      r.glint.material.opacity = 0.55 * s2;
    });
  });
}
