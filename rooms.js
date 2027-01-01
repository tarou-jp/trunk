// 本体の中の部屋：二階の仕事部屋と、三階の寝室。（一階のシアタールームは theater.js）

import * as THREE from 'three';
import { add, glow, mat, rboxG, boxG, flatG, Bag, board, paint, mulberry } from './kit.js';
import {
  PI, v3, lathe, tube, rod, ballG, springG, plate, frameG, extrude, softBox, leafG, aim, gearG,
} from './parts.js';
import { slab, mitreG, bookG, archBoardG, camelG, sideG, bailG, keycapG, moundG, puff } from './forms.js';
import { buildWorks } from './works.js';
import { buildCat } from './cat.js';

const DOWN = v3(0, -1, 0);

export function buildRooms(ctx) {
  const { body, B, M, CL, WARM, ticks, lamps, lights, sheet, halo } = ctx;
  const { zb, zf, F, C, HT, stove } = ctx.dims;
  const fz = (zf - 0.31) * 0.6;   // 手前に置く物は、奥行きが増えた分だけ前へ出す

  // 葉を一枚。p から d の向きへ伸び、先は垂れる
  const leafAt = (bag, m, p, d, len, wid, o = {}) => {
    const g = leafG(len, wid, { fold: -0.3, ...o });
    const y = d.clone().normalize();
    let z = DOWN.clone().addScaledVector(y, -y.dot(DOWN));
    if (z.lengthSq() < 1e-6) z = v3(0, 0, 1);
    z.normalize();
    g.applyMatrix4(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(p));
    bag.put(m, g);
  };
  const lampGlow = (floor, color, k, r, x, y, z, size) => {
    const bulb = add(body, ballG(r, 10), glow(color, k), x, y, z);
    lamps[floor].push(bulb, halo(body, color, size, 0.45, x, y, z));
  };
  // 挽き物の脚：下に玉、胴がふくらみ、上で首がくびれる
  const turnedLeg = (h, r = 0.012) => lathe([[0, 0], [r * 0.6, 0], [r * 0.95, h * 0.035], [r * 0.95, h * 0.075], [r * 0.5, h * 0.125], [r * 0.62, h * 0.19], [r, h * 0.56], [r * 1.12, h * 0.74], [r * 0.72, h * 0.83], [r * 1.08, h * 0.885], [r * 1.08, h * 0.945], [r * 0.7, h], [0, h]], 12);
  const bun = (r, h) => lathe([[0, 0], [r * 0.62, 0], [r, h * 0.3], [r, h * 0.55], [r * 0.6, h * 0.85], [r * 0.75, h], [0, h]], 10);
  // 框組の前板：ふちの板に、一段盛りあがった鏡板
  const panelFront = (m, w, h, x, yy, zz, ry = 0) => {
    B.put(m, slab(w, h, 0.008, 0.004, 0.002), x, yy, zz, [0, ry, 0]);
    B.put(m, slab(w - 0.022, h - 0.02, 0.006, 0.003, 0.0022), x + Math.sin(ry) * 0.004, yy, zz + Math.cos(ry) * 0.004, [0, ry, 0]);
  };
  const pot = (r, h) => lathe([[0, 0], [r * 0.7, 0], [r * 0.95, h * 0.84], [r * 1.05, h * 0.84], [r * 1.05, h], [r * 0.86, h], [r * 0.72, h * 0.3], [0, h * 0.3]], 14);

  // 一階はシアタールーム（theater.js）。階をつなぐはしごと床の口は shaft.js
  buildWorks(ctx);

  // ─────────────────────────────── 二階：仕事部屋
  {
    const y = F[1];
    const z = zb + 0.11;
    const top = y + 0.21;
    // 机：角を丸めた天板、左は挽き物の脚、右は框組の引き出し
    B.put(M.oak, plate(0.56, 0.218, 0.018, 0.016, 0.005), -0.36, top - 0.009, z + 0.001, [-PI / 2, 0, 0]);
    B.put(M.walnut, slab(0.536, 0.2, 0.006, 0.01, 0.002), -0.36, top - 0.021, z + 0.001, [-PI / 2, 0, 0]);
    B.put(M.walnut, rboxG(0.14, 0.164, 0.186, 0.006), -0.165, y + 0.106, z);
    B.put(M.walnut, mitreG(0.14, 0.186, [[0.003, 0], [0.003, 0.005], [0, 0.009]]), -0.165, y + 0.02, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.put(M.walnut, bun(0.011, 0.022), -0.165 + sx * 0.052, y, z + sz * 0.074);
    for (let k = 0; k < 3; k++) {
      const dy = y + 0.055 + k * 0.053;
      panelFront(M.oak, 0.122, 0.047, -0.165, dy, z + 0.096);
      B.put(M.brass, bailG(0.034, 0.009), -0.165, dy + 0.005, z + 0.105);
      for (const s of [-1, 1]) B.put(M.brass, ballG(0.0032, 6), -0.165 + s * 0.017, dy + 0.005, z + 0.104);
    }
    for (const sz of [-1, 1]) {
      B.put(M.walnut, turnedLeg(0.158, 0.0125), -0.612, y, z + sz * 0.084);
      B.put(M.walnut, boxG(0.03, 0.034, 0.03), -0.612, y + 0.175, z + sz * 0.084);
    }
    B.put(M.walnut, rod(v3(-0.612, y + 0.036, z - 0.084), v3(-0.612, y + 0.036, z + 0.084), 0.005, 0.005, 7));
    B.put(M.walnut, ballG(0.0085, 8), -0.612, y + 0.036, z, null, [1, 1, 1.5]);
    B.put(M.walnut, archBoardG(0.365, 0.03, 0.012, 0.011, 0.03), -0.4165, y + 0.162, z + 0.086);
    B.put(M.walnut, boxG(0.012, 0.03, 0.14), -0.612, y + 0.177, z);
    B.put(M.walnut, boxG(0.37, 0.09, 0.008), -0.4165, y + 0.147, z - 0.1);
    // 画面：コードが流れていく
    const code = board(256, 160);
    const rr = mulberry(21);
    const cols = ['#7fd0ff', '#ffc680', '#5fc9bd', '#e8845a', '#eadfc6', '#d9a531'];
    const rows = [];
    const newRow = () => {
      const segs = [];
      let x = 26 + ((rr() * 4) | 0) * 14;
      if (rr() > 0.14) for (let k = 0, n = 1 + ((rr() * 4) | 0); k < n && x < 220; k++) { const w = 12 + rr() * 56; segs.push([x, w, cols[(rr() * cols.length) | 0]]); x += w + 7; }
      return segs;
    };
    for (let k = 0; k < 13; k++) rows.push(newRow());
    const drawCode = (blink) => code.draw((g, w, h) => {
      g.fillStyle = '#0a0f1e';
      g.fillRect(0, 0, w, h);
      rows.forEach((segs, k) => {
        const yy = 8 + k * 11.6;
        g.fillStyle = 'rgba(140,150,180,0.4)';
        g.fillRect(6, yy, 9, 4);
        segs.forEach(([x, ww, c]) => { g.fillStyle = c; g.fillRect(x, yy, ww, 5); });
        if (k === rows.length - 1 && blink) { const last = segs[segs.length - 1]; g.fillStyle = '#fff'; g.fillRect(last ? last[0] + last[1] + 4 : 26, yy - 1, 5, 7); }
      });
    });
    drawCode(true);
    let acc = 0;
    let n = 0;
    ticks.push((t, dt) => {
      acc += dt;
      if (acc < 0.22) return;
      acc = 0;
      n++;
      if (n % 3 === 0) { rows.shift(); rows.push(newRow()); }
      drawCode(n % 2 === 0);
    });
    const scrM = new THREE.MeshBasicMaterial({ map: code.t, color: new THREE.Color(1.35, 1.35, 1.35) });
    // 細いふちの画面。うしろは丸くふくらみ、平たい首と角丸の台で立つ
    const monBody = plate(0.204, 0.13, 0.01, 0.007, 0.0025);
    const monBack = softBox(0.15, 0.09, 0.024, 0.011, { sx: 6, sy: 4, sz: 2 });
    const monNeck = tube([v3(0, -0.113, -0.03), v3(0, -0.075, -0.037), v3(0, -0.03, -0.02)], 0.006, { radial: 6, wide: v3(1, 0, 0), rx: 2.3, ry: 0.6 });
    const monFoot = plate(0.092, 0.06, 0.005, 0.016, 0.002).rotateX(-PI / 2);
    for (const [x, ry] of [[-0.47, 0.22], [-0.25, -0.22]]) {
      const g = new THREE.Group();
      g.position.set(x, y + 0.325, z - 0.03);
      g.rotation.y = ry;
      body.add(g);
      const mb = new Bag();
      mb.put(M.dark, monBody, 0, 0.001, 0);
      mb.put(M.dark, monBack, 0, 0, -0.012);
      mb.put(M.dark, rboxG(0.03, 0.03, 0.012, 0.004), 0, -0.03, -0.022);
      mb.put(M.steel, slab(0.02, 0.004, 0.002, 0.001, 0.0005), 0, -0.0585, 0.0052);
      mb.put(M.steel, monNeck);
      mb.put(M.steel, monFoot, 0, -0.1125, -0.026);
      mb.build(g, { cast: true, receive: false });
      const scr = add(g, new THREE.PlaneGeometry(0.196, 0.116), scrM, 0, 0.003, 0.0064);
      lamps[1].push(scr);
    }
    // 鍵盤（一つずつの鍵）、マウス、マグ、帳面
    {
      const kx = -0.38;
      const kz = z + 0.047;
      const tilt = [0.07, 0, 0];
      B.put(M.navy, mitreG(0.14, 0.048, [[0.001, 0], [0.002, 0.002], [0.002, 0.005], [0, 0.0068]]), kx, top, kz, tilt);
      const cap = keycapG();
      for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) {
        if (r === 3 && c > 2 && c < 9) continue;
        const n = r * 13 + c;
        const m = n === 12 || n === 38 ? M.rust : n === 0 ? M.mustard : M.cream;
        B.put(m, cap.clone().translate(-0.0612 + c * 0.0102, 0.0088, -0.0155 + r * 0.0103), kx, top, kz, tilt);
      }
      B.put(M.cream, keycapG(6).translate(-0.0612 + 5.5 * 0.0102, 0.0088, -0.0155 + 3 * 0.0103), kx, top, kz, tilt);
    }
    B.put(M.cream, moundG(12), -0.272, top, z + 0.05, [0, 0.15, 0], [0.0112, 0.0105, 0.0175]);
    B.put(M.dark, new THREE.CylinderGeometry(0.0028, 0.0028, 0.003, 8), -0.2735, top + 0.0088, z + 0.041, [0, 0.15, PI / 2]);
    B.put(M.white, lathe([[0, 0], [0.012, 0], [0.0145, 0.004], [0.0155, 0.032], [0.0135, 0.032], [0.0125, 0.006], [0, 0.006]], 14), -0.575, top, z + 0.04);
    B.put(M.walnut, new THREE.CircleGeometry(0.0132, 12), -0.575, top + 0.027, z + 0.04, [-PI / 2, 0, 0]);
    B.put(M.white, new THREE.TorusGeometry(0.009, 0.0026, 5, 10, PI * 1.1), -0.575 - 0.0145, top + 0.017, z + 0.04, [0, 0, PI * 0.45]);
    {
      const nb = bookG(0.008, 0.068, 0.05);
      const at = [-0.533, top + 0.004, z + 0.086, [0, -PI / 2 + 0.25, PI / 2]];
      B.put(M.navy, nb.cover, ...at);
      B.put(M.cream, nb.pages, ...at);
      B.put(M.mustard, rod(v3(-0.54, top + 0.0105, z + 0.03), v3(-0.493, top + 0.0105, z + 0.068), 0.0022, 0.0022, 6));
      B.put(M.walnut, rod(v3(-0.493, top + 0.0105, z + 0.068), v3(-0.487, top + 0.0105, z + 0.0728), 0.0022, 0.0003, 6));
    }
    // 机の上の小さな鉢
    B.put(M.terra, pot(0.016, 0.026), -0.61, top, z - 0.06);
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4;
      const up = 0.5 + (k % 3) * 0.35;
      leafAt(B, k % 2 ? M.leaf : M.leafD, v3(-0.61, top + 0.022, z - 0.06), v3(Math.cos(a), up, Math.sin(a)), 0.03 + (k % 3) * 0.006, 0.013, { bend: 0.5, rows: 3 });
    }
    // 壁：額に入れた旅先の絵
    const scenery = (seed) => paint(160, 120, (g, w, h) => {
      const r = mulberry(seed);
      const sky = g.createLinearGradient(0, 0, 0, h);
      const pal = [['#1c2a4e', '#e8935a'], ['#2f7f78', '#eadfc6'], ['#18233f', '#c8633a']][seed % 3];
      sky.addColorStop(0, pal[0]); sky.addColorStop(1, pal[1]);
      g.fillStyle = sky; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,245,220,0.9)'; g.beginPath(); g.arc(w * (0.3 + r() * 0.4), h * 0.45, 13, 0, 6.3); g.fill();
      for (let k = 0; k < 3; k++) {
        g.fillStyle = ['#2c3b5a', '#1f2a44', '#141b30'][k];
        g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (0.58 + k * 0.12) - Math.abs(Math.sin(x * 0.03 + r() * 6 + k)) * h * (0.24 - k * 0.07));
        g.lineTo(w, h); g.fill();
      }
    });
    [[-0.5, 0.505, 0.13, 0.098, 4], [-0.35, 0.525, 0.086, 0.112, 8]].forEach(([x, dy, w, h, seed]) => {
      // 額：外に一段高いふち、内に生成りの台紙
      B.put(M.walnut, frameG(w + 0.02, h + 0.02, 0.011, 0.012, 0.003), x, y + dy, zb + 0.008);
      B.put(M.walnut, frameG(w + 0.026, h + 0.026, 0.005, 0.018, 0.005), x, y + dy, zb + 0.009);
      B.put(M.cream, frameG(w + 0.002, h + 0.002, 0.009, 0.003, 0.001), x, y + dy, zb + 0.0085);
      const p = sheet(scenery(seed), w, h, { roughness: 0.6 });
      p.position.set(x, y + dy, zb + 0.006);
      body.add(p);
    });
    // 椅子：曲げ木の殻に座ぶとん。五本脚に双輪の車、肘かけつき
    {
      const ch = new Bag();
      for (let k = 0; k < 5; k++) {
        const c = Math.cos(k * 1.2566 + 0.3);
        const s = Math.sin(k * 1.2566 + 0.3);
        ch.put(M.steel, tube([v3(c * 0.008, 0.036, s * 0.008), v3(c * 0.034, 0.031, s * 0.034), v3(c * 0.064, 0.02, s * 0.064)], (u) => 0.0068 - u * 0.0026, { radial: 6, steps: 6 }));
        ch.put(M.rubber, new THREE.CylinderGeometry(0.0082, 0.0082, 0.011, 10), c * 0.066, 0.0082, s * 0.066, [0, Math.atan2(-c, -s), PI / 2]);
        ch.put(M.steel, ballG(0.0052, 7), c * 0.066, 0.017, s * 0.066);
      }
      ch.put(M.steel, lathe([[0, 0.026], [0.015, 0.026], [0.017, 0.034], [0.011, 0.04], [0.011, 0.068], [0.0125, 0.07], [0.0075, 0.073], [0.0075, 0.104], [0.022, 0.109], [0.022, 0.113], [0, 0.113]], 12));
      ch.put(M.walnut, softBox(0.12, 0.012, 0.114, 0.006, { sx: 8, sy: 1, sz: 8, bump: (v) => { v.y += (v.x * v.x + v.z * v.z * 0.6) * 1.6; } }), 0, 0.119, 0);
      ch.put(CL.rust, softBox(0.108, 0.026, 0.102, 0.012, { sx: 8, sy: 2, sz: 8, bump: (v, nn) => {
        if (nn.y > 0.5) v.y += 0.004 * Math.max(0, 1 - (v.x / 0.054) ** 2) * Math.max(0, 1 - (v.z / 0.051) ** 2);
        if (v.z < -0.028) v.y -= (-0.028 - v.z) * 0.3;
      } }), 0, 0.136, 0);
      // 背：体を包むように曲がり、上は丸い。うしろに曲げ木の当て板
      const wrap = (hh) => (v) => {
        const ty = Math.max(0, v.y - hh * 0.15) / (hh * 0.35);
        v.x *= 1 - 0.24 * ty * ty;
        v.z -= v.x * v.x * 5.5;
      };
      ch.put(CL.rust, softBox(0.116, 0.128, 0.022, 0.011, { sx: 12, sy: 10, sz: 2, bump: wrap(0.128) }), 0, 0.232, 0.05, [0.12, 0, 0]);
      ch.put(M.walnut, softBox(0.09, 0.1, 0.008, 0.004, { sx: 12, sy: 10, sz: 1, bump: wrap(0.1) }), 0, 0.23, 0.0625, [0.12, 0, 0]);
      ch.put(M.iron, tube([v3(0, 0.11, 0.02), v3(0, 0.111, 0.058), v3(0, 0.15, 0.066), v3(0, 0.2, 0.0645)], 0.0045, { radial: 6, wide: v3(1, 0, 0), rx: 2, ry: 0.7 }));
      for (const s of [-1, 1]) {
        ch.put(M.steel, tube([v3(s * 0.05, 0.117, 0.012), v3(s * 0.068, 0.125, 0.014), v3(s * 0.073, 0.16, 0.012), v3(s * 0.072, 0.183, 0.002)], 0.0042, { radial: 6, steps: 10 }));
        ch.put(M.walnut, softBox(0.018, 0.009, 0.072, 0.0045, { sx: 2, sy: 1, sz: 6 }), s * 0.072, 0.188, -0.006);
      }
      const chair = new THREE.Group();
      chair.position.set(-0.36, y, z + 0.2);
      chair.rotation.y = 0.35;
      ch.build(chair, { cast: true, receive: true });
      body.add(chair);
    }
    // 敷物
    {
      const rugM = mat(0xffffff, { roughness: 1, map: paint(256, 128, (g, w, h) => {
        const r = mulberry(61);
        g.fillStyle = '#a84a2c';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#1c2a4e';
        g.fillRect(9, 9, w - 18, h - 18);
        g.fillStyle = '#a84a2c';
        g.fillRect(15, 15, w - 30, h - 30);
        // 帯と、ひし形の並び
        [[30, '#eadfc6'], [44, '#2f7f78'], [w - 39, '#eadfc6'], [w - 53, '#2f7f78']].forEach(([x, c]) => { g.fillStyle = c; g.fillRect(x, 15, 9, h - 30); });
        for (let k = 0; k < 5; k++) {
          const cx = 76 + k * 26;
          [[26, '#d9a531'], [17, '#1c2a4e'], [8, '#eadfc6']].forEach(([q, c]) => {
            g.fillStyle = c;
            g.beginPath(); g.moveTo(cx, h / 2 - q * 1.5); g.lineTo(cx + q * 0.5, h / 2); g.lineTo(cx, h / 2 + q * 1.5); g.lineTo(cx - q * 0.5, h / 2); g.fill();
          });
        }
        for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.08})`; g.fillRect(r() * w, r() * h, 2, 2); }
      }) });
      B.put(rugM, softBox(0.56, 0.008, 0.24, 0.004, { sx: 2, sy: 1, sz: 2 }), -0.145, y + 0.004, 0.16 + fz);
      for (const e of [-1, 1]) for (let k = 0; k < 15; k++) B.put(M.cream, flatG(0.018, 0.002, 0.004), -0.145 + e * 0.288, y + 0.002, 0.16 + fz - 0.112 + k * 0.016);
    }
    // 本棚
    const bx = 0.1;
    const bz = zb + 0.066;
    {
      // 足つきの幕板の上に四段。側板は下をくり抜き、天には繰形をまわす
      const T = [0.052, 0.1547, 0.2573, 0.36];   // 棚板の上の面（いちばん上は技術書の段。books.js）
      const side = sideG([[0.006, 0], [0.032, 0], [0.036, 0.018, 0.052, 0.02], [0.102, 0.02], [0.118, 0.018, 0.122, 0], [0.15, 0], [0.15, 0.47], [0.006, 0.47]], 0.016);
      for (const s of [-1, 1]) B.put(M.walnut, side, bx + s * 0.162, y, zb);
      B.put(M.walnut, archBoardG(0.34, 0.04, 0.01, 0.02, 0.038), bx, y, zb + 0.147);
      B.put(M.woodD, flatG(0.31, 0.43, 0.004), bx, y + 0.255, zb + 0.008);
      for (const t of T) {
        B.put(M.oak, boxG(0.31, 0.012, 0.134), bx, y + t - 0.006, zb + 0.075);
        B.put(M.walnut, slab(0.31, 0.017, 0.006, 0.003, 0.002), bx, y + t - 0.0085, zb + 0.1455);
      }
      B.put(M.oak, boxG(0.31, 0.012, 0.14), bx, y + 0.466, zb + 0.078);
      B.put(M.walnut, mitreG(0.34, 0.13, [[-0.002, 0], [0.002, 0.002], [0.002, 0.006], [0.005, 0.008], [0.01, 0.012], [0.013, 0.013], [0.014, 0.019], [0.012, 0.024]]), bx, y + 0.462, zb + 0.085);
      const br = mulberry(5);
      const spines = [M.rust, M.teal, M.mustard, M.navy, M.cream, M.leather, M.leatherD, M.skin];
      // 本：丸い背、表紙より引っこんだ紙の束、背の帯
      const putBook = (m, w, h, d, x, by, zz, rot = null) => {
        const bk = bookG(w, h, d, w > 0.019 ? [0.18, 0.8] : w > 0.015 ? [0.8] : []);
        B.put(m, bk.cover, x, by, zz, rot);
        B.put(M.paper, bk.pages, x, by, zz, rot);
        const band = m === M.cream || m === M.mustard ? M.navy : M.brass;
        for (const g of bk.bands) B.put(band, g, x, by, zz, rot);
      };
      let prev = null;
      // lean: 最後の一冊は、左の本にもたれる
      const row = (k, x0, x1, lean = false, hmax = 0.084) => {
        let x = x0;
        const by = y + T[k];
        for (;;) {
          const w = 0.0125 + br() * 0.015;
          const h = Math.min(hmax, 0.056 + br() * 0.03);
          const d = 0.068 + br() * 0.014;
          let m = spines[(br() * spines.length) | 0];
          if (m === prev) m = spines[(spines.indexOf(m) + 3) % spines.length];
          prev = m;
          const zz = zb + 0.135 - br() * 0.006;
          if (lean && x + w + 0.045 > x1) {
            const a = 0.2 + br() * 0.08;
            putBook(m, w, h, d, x + (w / 2) * Math.cos(a) + h * Math.sin(a), by + (w / 2) * Math.sin(a), zz, [0, 0, a]);
            break;
          }
          if (x + w > x1) break;
          putBook(m, w, h, d, x + w / 2, by, zz);
          x += w + 0.0012;
        }
      };
      // 横に積んだ本
      const stack = (k, cx, list) => list.reduce((h, [m, len, t, d, yaw]) => {
        putBook(m, t, len, d, cx + len / 2, y + T[k] + h + t / 2, zb + 0.132, [0, yaw, PI / 2]);
        return h + t;
      }, 0);
      row(3, bx + 0.05, bx + 0.15, true, 0.088);   // 左は、読んだ技術書の場所（books.js）
      row(2, bx - 0.15, bx + 0.02, true);
      row(1, bx - 0.055, bx + 0.15);
      row(0, bx - 0.15, bx - 0.01, true);
      // 積んだ本の上に、古い写真機
      const cy = y + T[2] + stack(2, bx + 0.09, [[M.navy, 0.092, 0.016, 0.07, -0.06], [M.cream, 0.082, 0.014, 0.066, 0.08]]);
      B.put(M.dark, rboxG(0.052, 0.03, 0.024, 0.005), bx + 0.088, cy + 0.015, bz + 0.02);
      B.put(M.steel, rboxG(0.054, 0.007, 0.026, 0.003), bx + 0.088, cy + 0.032, bz + 0.02);
      B.put(M.steel, lathe([[0, 0], [0.014, 0], [0.014, 0.01], [0.0125, 0.012], [0.0125, 0.016], [0.0105, 0.018], [0, 0.016]], 14), bx + 0.093, cy + 0.014, bz + 0.032, [PI / 2, 0, 0]);
      B.put(M.navy, new THREE.CircleGeometry(0.009, 12), bx + 0.093, cy + 0.014, bz + 0.0505);
      B.put(M.brass, new THREE.CylinderGeometry(0.004, 0.004, 0.005, 8), bx + 0.073, cy + 0.038, bz + 0.02);
      B.put(M.brass, new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 10), bx + 0.104, cy + 0.037, bz + 0.02);
      // 籠と巻物
      B.put(M.kraft, lathe([[0, 0], [0.038, 0], [0.046, 0.05], [0.0475, 0.054], [0.043, 0.054], [0.036, 0.006], [0, 0.006]], 14), bx + 0.075, y + T[0], bz + 0.02);
      for (const dy of [0.016, 0.032]) B.put(M.rope, new THREE.TorusGeometry(0.0405 + dy * 0.16, 0.0022, 4, 16), bx + 0.075, y + T[0] + dy, bz + 0.02, [PI / 2, 0, 0]);
      for (const [dx, dz, tilt] of [[-0.012, 0.004, 0.15], [0.014, -0.006, -0.2], [0.002, 0.016, 0.05]]) {
        B.put(M.paper, new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8), bx + 0.075 + dx, y + T[0] + 0.045, bz + 0.02 + dz, [tilt, 0, tilt * 0.7]);
      }
      // ふたつきの小箱
      B.put(M.teal, rboxG(0.07, 0.04, 0.07, 0.005), bx - 0.105, y + T[1] + 0.02, bz + 0.03);
      B.put(M.teal, rboxG(0.074, 0.012, 0.074, 0.004), bx - 0.105, y + T[1] + 0.043, bz + 0.03);
      B.put(M.brass, frameG(0.032, 0.016, 0.003, 0.003, 0.002), bx - 0.105, y + T[1] + 0.02, bz + 0.066);
      B.put(M.cream, flatG(0.026, 0.01, 0.001), bx - 0.105, y + T[1] + 0.02, bz + 0.0655);
    }
    // 棚の上：地球儀、おもちゃのロケット、垂れる蔓
    {
      const ty = y + 0.486;
      const gx = bx - 0.085;
      B.put(M.brass, lathe([[0, 0], [0.024, 0], [0.026, 0.004], [0.011, 0.01], [0.0045, 0.014], [0.0045, 0.026], [0, 0.026]], 14), gx, ty, bz);
      B.put(M.brass, new THREE.TorusGeometry(0.047, 0.0026, 5, 26, PI * 1.15), gx, ty + 0.07, bz, [0, 0, -PI * 0.575 + 0.4]);
      const globe = add(body, ballG(0.04, 22), new THREE.MeshStandardMaterial({ roughness: 0.5, map: paint(256, 128, (g, w, h) => {
        g.fillStyle = '#2f7f78'; g.fillRect(0, 0, w, h);
        const r = mulberry(9);
        g.fillStyle = '#d9c59a';
        for (let k = 0; k < 16; k++) { g.beginPath(); g.ellipse(r() * w, 14 + r() * (h - 28), 8 + r() * 22, 5 + r() * 14, r() * 3, 0, 6.3); g.fill(); }
        g.fillStyle = '#c8633a';
        for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(r() * w, 20 + r() * (h - 40), 4 + r() * 9, 3 + r() * 5, r() * 3, 0, 6.3); g.fill(); }
        g.fillStyle = '#eadfc6'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7);
        g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1;
        for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32, h); g.stroke(); }
        for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(0, k * 32); g.lineTo(w, k * 32); g.stroke(); }
      }) }), gx, ty + 0.07, bz);
      globe.rotation.z = 0.4;
      globe.castShadow = true;
      ticks.push((t) => { globe.rotation.y = t * 0.5; });
      const rx = bx + 0.01;
      B.put(M.white, lathe([[0, 0.012], [0.011, 0.012], [0.0145, 0.03], [0.013, 0.06], [0.0105, 0.068], [0, 0.068]], 14), rx, ty, bz);
      B.put(M.red, lathe([[0, 0.066], [0.0112, 0.066], [0.0065, 0.08], [0, 0.088]], 14), rx, ty, bz);
      B.put(M.navy, new THREE.TorusGeometry(0.0046, 0.0016, 5, 10), rx, ty + 0.05, bz + 0.0138);
      for (let k = 0; k < 3; k++) {
        const fs = new THREE.Shape();
        fs.moveTo(0, 0); fs.lineTo(0.016, -0.012); fs.lineTo(0.016, 0); fs.lineTo(0, 0.022); fs.closePath();
        B.put(M.red, extrude(fs, 0.003, 0.0008), rx, ty + 0.012, bz, [0, k * 2.094 + 0.3, 0], null);
      }
      // 蔓の鉢
      const vx = bx + 0.115;
      B.put(M.terra, pot(0.026, 0.038), vx, ty, bz + 0.01);
      const vr = mulberry(41);
      [[0.05, 0.03, -0.2], [0.075, -0.01, -0.33], [0.02, 0.06, -0.14], [-0.03, 0.055, -0.1], [0.06, 0.05, -0.26]].forEach(([dx, dz, drop], k) => {
        const pts = [v3(vx, ty + 0.034, bz + 0.01), v3(vx + dx * 0.5, ty + 0.05, bz + 0.01 + dz * 0.5), v3(vx + dx, ty + 0.01, bz + 0.01 + dz), v3(vx + dx * 1.05, ty + drop * 0.5, bz + 0.012 + dz * 1.1), v3(vx + dx * 1.0, ty + drop, bz + 0.014 + dz * 1.05)];
        B.put(M.leafD, tube(pts, 0.0016, { radial: 4, steps: 14 }));
        const curve = new THREE.CatmullRomCurve3(pts);
        for (let u = 0.12; u < 1; u += 0.11) {
          const p = curve.getPointAt(u);
          const a = vr() * 6.3;
          leafAt(B, (k + Math.round(u * 9)) % 2 ? M.leaf : M.leafD, p, v3(Math.cos(a), 0.1 - vr() * 0.5, Math.abs(Math.sin(a)) + 0.25), 0.024 + vr() * 0.012, 0.02, { bend: 0.5, rows: 3, point: 0.6 });
        }
      });
    }
    // 壁の時計：秒針が動く
    {
      const ck = new THREE.Group();
      ck.position.set(0.45, y + 0.5, zb + 0.004);
      body.add(ck);
      const cb = new Bag();
      cb.put(M.walnut, lathe([[0, 0], [0.054, 0], [0.058, 0.004], [0.058, 0.012], [0.052, 0.017], [0.047, 0.013], [0.047, 0.008], [0, 0.008]], 28), 0, 0, 0, [PI / 2, 0, 0]);
      cb.put(M.brass, new THREE.TorusGeometry(0.0475, 0.0022, 5, 30), 0, 0, 0.013);
      cb.put(M.brass, ballG(0.004, 8), 0, 0, 0.0125);
      cb.build(ck, { cast: true, receive: false });
      const face = sheet(paint(128, 128, (g, w) => {
        g.fillStyle = '#f4eedd'; g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, 6.3); g.fill();
        g.fillStyle = '#2a2420';
        for (let k = 0; k < 12; k++) { g.save(); g.translate(w / 2, w / 2); g.rotate((k * PI) / 6); g.fillRect(-(k % 3 ? 1.5 : 3), -w / 2 + 8, k % 3 ? 3 : 6, k % 3 ? 9 : 15); g.restore(); }
      }), 0.094, 0.094, { roughness: 0.7, alphaTest: 0.5 });
      face.position.z = 0.0086;
      ck.add(face);
      const hand = (len, w, m, a) => { const p = new THREE.Group(); add(p, flatG(w, len, 0.0015), m, 0, len / 2 - 0.005, 0.0105); p.rotation.z = a; ck.add(p); return p; };
      hand(0.026, 0.005, M.dark, -1.0);
      hand(0.038, 0.0035, M.dark, 0.9);
      const sec = hand(0.042, 0.0018, M.red, 0);
      ticks.push((t) => { sec.rotation.z = -Math.floor(t) * (PI / 30); });
    }
    // 吊り下げの灯り
    {
      const x = -0.236;
      const zz = 0.1 + fz;
      const cy = C[1] - 0.026;
      B.put(M.brass, lathe([[0, -0.01], [0.012, -0.01], [0.014, 0], [0, 0]], 10), x, cy, zz);
      B.put(M.dark, rod(v3(x, cy - 0.01, zz), v3(x, cy - 0.105, zz), 0.0022, 0.0022, 5));
      B.put(M.red, lathe([[0.056, -0.014], [0.047, 0.004], [0.021, 0.028], [0.01, 0.034], [0, 0.034], [0, 0.03], [0.0085, 0.03], [0.018, 0.024], [0.043, 0.002], [0.053, -0.014]], 22), x, cy - 0.135, zz);
      B.put(M.brass, lathe([[0, 0], [0.008, 0], [0.008, 0.012], [0, 0.012]], 8), x, cy - 0.106, zz);
      lampGlow(1, WARM, 2.4, 0.015, x, cy - 0.132, zz, 0.26);
    }
    // 床置きの灯り
    {
      const x = -0.64;
      const zz = zb + 0.24;
      B.put(M.brass, lathe([[0, 0], [0.034, 0], [0.036, 0.004], [0.014, 0.012], [0.006, 0.017], [0, 0.017]], 16), x, y, zz);
      B.put(M.brass, rod(v3(x, y + 0.015, zz), v3(x, y + 0.31, zz), 0.0042, 0.0036, 6));
      for (const dy of [0.296, 0.37]) B.put(M.brass, new THREE.TorusGeometry(dy < 0.3 ? 0.0455 : 0.0315, 0.002, 5, 20), x, y + dy, zz, [PI / 2, 0, 0]);
      const shade = add(body, lathe([[0.046, 0], [0.032, 0.075]], 20), mat(0xf6e6c2, { emissive: 0xffb860, emissiveIntensity: 1.3, roughness: 0.9, side: THREE.DoubleSide }), x, y + 0.296, zz);
      lamps[1].push(halo(body, WARM, 0.3, 0.4, x, y + 0.33, zz));
      B.put(M.brass, rod(v3(x + 0.02, y + 0.3, zz + 0.01), v3(x + 0.02, y + 0.255, zz + 0.01), 0.0008, 0.0008, 4));
      B.put(M.brass, ballG(0.0035, 6), x + 0.02, y + 0.252, zz + 0.01);
      ticks.push(() => { shade.material.emissiveIntensity = lights[1].intensity > 0.01 ? 1.3 : 0; });
    }
  }

  // ─────────────────────────────── 三階：寝床とストーブ
  {
    const y = F[2];
    const z = zb + 0.15;
    // 寝台：玉をのせた挽き物の柱、山なりの頭板と足板（どちらも鏡板つき）
    const headPost = lathe([[0, 0], [0.011, 0], [0.0145, 0.006], [0.0145, 0.016], [0.009, 0.025], [0.015, 0.04], [0.015, 0.1], [0.011, 0.108], [0.0165, 0.118], [0.0125, 0.136], [0.0105, 0.2], [0.015, 0.212], [0.015, 0.222], [0.0075, 0.231], [0.0155, 0.247], [0.0125, 0.26], [0, 0.268]], 12);
    const footPost = lathe([[0, 0], [0.011, 0], [0.0145, 0.006], [0.0145, 0.016], [0.009, 0.025], [0.015, 0.04], [0.015, 0.1], [0.011, 0.108], [0.0155, 0.116], [0.0155, 0.126], [0.0075, 0.134], [0.0145, 0.148], [0.0115, 0.16], [0, 0.167]], 12);
    for (const sz of [-1, 1]) {
      B.put(M.walnut, headPost, -0.685, y, z + sz * 0.137);
      B.put(M.walnut, footPost, -0.1, y, z + sz * 0.137);
      B.put(M.walnut, slab(0.57, 0.046, 0.014, 0.006, 0.003), -0.392, y + 0.07, z + sz * 0.137);
    }
    B.put(M.walnut, camelG(0.262, 0.105, 0.058, 0.014), -0.685, y + 0.06, z, [0, PI / 2, 0]);
    B.put(M.oak, camelG(0.212, 0.07, 0.05, 0.006, 0.0025), -0.677, y + 0.08, z, [0, PI / 2, 0]);
    B.put(M.walnut, camelG(0.262, 0.074, 0.03, 0.014), -0.1, y + 0.05, z, [0, PI / 2, 0]);
    B.put(M.oak, camelG(0.212, 0.046, 0.024, 0.006, 0.0025), -0.092, y + 0.064, z, [0, PI / 2, 0]);
    B.put(M.woodD, boxG(0.57, 0.012, 0.262), -0.392, y + 0.062, z);
    B.put(CL.white, softBox(0.56, 0.05, 0.262, 0.018, { sx: 10, sy: 2, sz: 6 }), -0.392, y + 0.098, z);
    const puff = (w, d, k) => (v, n) => { if (n.y > 0.3) v.y += k * Math.max(0, 1 - (2 * v.x / w) ** 2) * Math.max(0, 1 - (2 * v.z / d) ** 2); };
    B.put(CL.cream, softBox(0.11, 0.036, 0.19, 0.017, { sx: 8, sy: 2, sz: 10, bump: puff(0.11, 0.19, 0.016) }), -0.612, y + 0.138, z, [0, 0, 0.1]);
    const wr = mulberry(77);
    const ph = [wr() * 6, wr() * 6, wr() * 6];
    // 毛布の上で、丸まって眠る猫（作りは cat.js）。乗っているところは沈んで、まわりが少し盛りあがる
    const CAT = { x: -0.235, z: z + 0.028, sink: 0.0215 };
    B.put(CL.rust, softBox(0.4, 0.04, 0.292, 0.018, { sx: 44, sy: 2, sz: 32, bump: (v, n) => {
      if (n.y > 0.3) v.y += 0.0045 * Math.sin(v.x * 34 + v.z * 21 + ph[0]) + 0.003 * Math.sin(v.x * 17 - v.z * 46 + ph[1]) + 0.006 * Math.sin(v.x * 9 + ph[2]);
      if (n.y > 0.3) {
        const e = Math.hypot((v.x - (CAT.x + 0.3)) / 0.088, (v.z - (CAT.z - z)) / 0.078);
        v.y = THREE.MathUtils.lerp(CAT.sink - 0.004, v.y, THREE.MathUtils.smoothstep(e, 0.72, 1.25)) + 0.0035 * Math.exp(-(((e - 1.18) / 0.16) ** 2));
      }
    } }), -0.3, y + 0.133, z);
    buildCat(ctx, CAT.x, y + 0.133 + CAT.sink - 0.0045, CAT.z, 0.12);
    B.put(CL.rust, softBox(0.4, 0.075, 0.016, 0.007, { sx: 22, sy: 3, sz: 1, bump: (v) => { v.z += 0.004 * Math.sin(v.x * 40) * (0.5 - v.y * 12); } }), -0.3, y + 0.098, z + 0.146);
    B.put(CL.mustard, softBox(0.062, 0.024, 0.296, 0.011, { sx: 4, sy: 2, sz: 10 }), -0.497, y + 0.15, z);
    // スリッパ：平たい底と、つま先だけの甲
    {
      const toe = new THREE.SphereGeometry(1, 10, 5, 0, PI, 0, PI / 2).scale(0.0122, 0.0118, 0.029).translate(0, 0.002, -0.006);
      const trim = new THREE.TorusGeometry(0.0112, 0.0017, 4, 10, PI).scale(1, 1.04, 1).translate(0, 0.002, -0.006);
      for (const [dx, ry] of [[0, 0.25], [0.034, 0.06]]) {
        B.put(M.kraft, softBox(0.024, 0.005, 0.048, 0.0025, { sx: 3, sy: 1, sz: 4 }), -0.45 + dx, y + 0.0025, z + 0.215, [0, ry, 0]);
        B.put(CL.navy, toe, -0.45 + dx, y + 0.0025, z + 0.215, [0, ry, 0]);
        B.put(M.cream, trim, -0.45 + dx, y + 0.0025, z + 0.215, [0, ry, 0]);
      }
    }
    // 丸い敷物：太い紐を渦に編んだもの
    {
      const cols = [CL.cream, CL.mustard, CL.teal, CL.mustard, CL.rust, CL.cream, CL.navy];
      B.put(CL.mustard, moundG(8), -0.3, y, z + 0.24, null, [0.012, 0.005, 0.012]);
      cols.forEach((m, k) => B.put(m, new THREE.TorusGeometry(0.0155 + k * 0.0125, 0.0068, 5, 30), -0.3, y + 0.0022, z + 0.24, [PI / 2, 0, 0], [1, 1, 0.5]));
    }
    // 足元の小机：先細りの脚、鏡板の引き出し、下に棚。上に灯り
    {
      const cx = -0.02;
      const cz = zb + 0.07;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.put(M.walnut, mitreG(0.0075, 0.0075, [[0, 0], [0.0035, 0.1]]), cx + sx * 0.04, y, cz + sz * 0.04);
      B.put(M.walnut, rboxG(0.092, 0.042, 0.092, 0.004), cx, y + 0.081, cz);
      panelFront(M.oak, 0.076, 0.03, cx, y + 0.081, cz + 0.048);
      B.put(M.brass, lathe([[0, 0], [0.003, 0], [0.0028, 0.004], [0.006, 0.007], [0.0045, 0.011], [0, 0.012]], 10), cx, y + 0.081, cz + 0.055, [PI / 2, 0, 0]);
      B.put(M.oak, plate(0.108, 0.108, 0.01, 0.012, 0.0035), cx, y + 0.105, cz, [-PI / 2, 0, 0]);
      B.put(M.oak, slab(0.088, 0.088, 0.006, 0.005, 0.002), cx, y + 0.03, cz, [-PI / 2, 0, 0]);
      {
        const bk = bookG(0.012, 0.058, 0.044);
        const at = [cx + 0.045, y + 0.116, cz + 0.042, [0, 0.3, PI / 2]];
        B.put(M.navy, bk.cover, ...at);
        B.put(M.paper, bk.pages, ...at);
      }
      B.put(M.brass, lathe([[0, 0], [0.016, 0], [0.017, 0.003], [0.008, 0.006], [0.0045, 0.01], [0.0095, 0.018], [0.0085, 0.023], [0.004, 0.028], [0.004, 0.03], [0, 0.03]], 12), cx - 0.02, y + 0.11, cz - 0.01);
      const sh = add(body, lathe([[0.023, 0], [0.014, 0.032]], 16), mat(0xf6e6c2, { emissive: 0xffb860, emissiveIntensity: 1.4, roughness: 0.9, side: THREE.DoubleSide }), cx - 0.02, y + 0.136, cz - 0.01);
      lamps[2].push(sh, halo(body, 0xffc890, 0.26, 0.45, cx - 0.02, y + 0.15, cz - 0.01));
    }
    // だるまストーブ。煙突は屋根を抜けて外へ
    {
      const sx = stove.x;
      const sz = stove.z;
      B.put(M.iron, lathe([[0, 0], [0.105, 0], [0.105, 0.003], [0, 0.004]], 24), sx, y, sz);
      for (let k = 0; k < 3; k++) {
        const c = Math.cos(k * 2.094 + 0.52);
        const s = Math.sin(k * 2.094 + 0.52);
        B.put(M.iron, tube([v3(sx + c * 0.04, y + 0.05, sz + s * 0.04), v3(sx + c * 0.062, y + 0.03, sz + s * 0.062), v3(sx + c * 0.066, y + 0.006, sz + s * 0.066)], 0.0065, { radial: 6 }));
        B.put(M.iron, ballG(0.0085, 8), sx + c * 0.068, y + 0.008, sz + s * 0.068);
      }
      B.put(M.iron, lathe([[0, 0.034], [0.04, 0.034], [0.058, 0.046], [0.07, 0.086], [0.068, 0.132], [0.056, 0.166], [0.061, 0.171], [0.061, 0.181], [0.03, 0.187], [0, 0.187]], 24), sx, y, sz);
      B.put(M.brass, new THREE.TorusGeometry(0.0705, 0.003, 5, 30), sx, y + 0.09, sz, [PI / 2, 0, 0]);
      B.put(M.brass, new THREE.TorusGeometry(0.058, 0.0028, 5, 28), sx, y + 0.162, sz, [PI / 2, 0, 0]);
      B.put(M.iron, frameG(0.064, 0.058, 0.012, 0.01, 0.012), sx, y + 0.106, sz + 0.07);
      for (const dx of [-0.011, 0, 0.011]) B.put(M.iron, rod(v3(sx + dx, y + 0.086, sz + 0.074), v3(sx + dx, y + 0.126, sz + 0.074), 0.0016, 0.0016, 4));
      // 扉の取っ手はばね。灰受けには空気を加減する歯車
      B.put(M.steel, springG(0.0042, 0.026, 5, 0.0013), sx + 0.042, y + 0.093, sz + 0.079);
      B.put(M.iron, rod(v3(sx + 0.028, y + 0.106, sz + 0.076), v3(sx + 0.042, y + 0.106, sz + 0.079), 0.0022, 0.0022, 5));
      B.put(M.brass, gearG(0.0075, 8, 0.003), sx, y + 0.054, sz + 0.0665);
      for (const dy of [0.088, 0.124]) B.put(M.iron, new THREE.CylinderGeometry(0.004, 0.004, 0.012, 6), sx - 0.034, y + dy, sz + 0.07);
      B.put(M.iron, slab(0.042, 0.014, 0.006, 0.004), sx, y + 0.054, sz + 0.062);
      const fire = add(body, new THREE.PlaneGeometry(0.044, 0.04), glow(0xff7a2a, 2.4), sx, y + 0.106, sz + 0.0685);
      fire.userData.fire = true;   // 火は、電池を外しても消えない
      lamps[2].push(fire);
      ticks.push((t) => {
        const k = 0.8 + 0.2 * Math.sin(t * 9) * Math.sin(t * 5.3);
        fire.material.color.setRGB(2.6 * k, 1.1 * k, 0.32 * k);
        lights[2].userData.k = 0.085 * (0.8 + 0.2 * k);
      });
      B.put(M.iron, rod(v3(sx - 0.03, y + 0.185, sz - 0.03), v3(sx - 0.03, HT + 0.03, sz - 0.03), 0.02, 0.02, 14));
      B.put(M.brass, new THREE.TorusGeometry(0.021, 0.003, 5, 16), sx - 0.03, y + 0.21, sz - 0.03, [PI / 2, 0, 0]);
      // 煙突の継ぎ目と、火加減の弁
      for (const dy of [0.36, 0.51]) B.put(M.iron, new THREE.TorusGeometry(0.0208, 0.0024, 5, 16), sx - 0.03, y + dy, sz - 0.03, [PI / 2, 0, 0]);
      B.put(M.brass, rod(v3(sx - 0.056, y + 0.29, sz - 0.03), v3(sx + 0.002, y + 0.29, sz - 0.03), 0.002, 0.002, 5));
      B.put(M.brass, new THREE.TorusGeometry(0.007, 0.0018, 5, 12), sx + 0.008, y + 0.29, sz - 0.03);
      B.put(M.brass, lathe([[0.021, 0], [0.036, 0.008], [0.036, 0.012], [0.021, 0.012]], 16), sx - 0.03, C[2] - 0.012, sz - 0.03);
      // やかん
      const kx = sx + 0.014;
      const kz = sz + 0.01;
      const ky = y + 0.187;
      B.put(M.copper, lathe([[0, 0], [0.026, 0], [0.034, 0.01], [0.034, 0.026], [0.023, 0.04], [0.011, 0.044], [0, 0.044]], 18), kx, ky, kz);
      B.put(M.dark, ballG(0.0055, 8), kx, ky + 0.048, kz);
      B.put(M.copper, tube([v3(kx + 0.028, ky + 0.018, kz), v3(kx + 0.044, ky + 0.028, kz), v3(kx + 0.056, ky + 0.046, kz)], (u) => 0.0072 - u * 0.0032, { radial: 7 }));
      B.put(M.dark, tube([v3(kx - 0.024, ky + 0.036, kz), v3(kx - 0.02, ky + 0.07, kz), v3(kx, ky + 0.082, kz), v3(kx + 0.02, ky + 0.07, kz), v3(kx + 0.024, ky + 0.036, kz)], 0.003, { radial: 5, steps: 14 }));
      // 薪の籠（はしごの口が手前から見えるよう、右の手前に）
      const bx = 0.61;
      const bz = 0.2 + fz;
      B.put(M.kraft, lathe([[0, 0], [0.04, 0], [0.052, 0.046], [0.054, 0.052], [0.049, 0.052], [0.038, 0.006], [0, 0.006]], 16), bx, y, bz);
      for (const dy of [0.012, 0.026, 0.04]) B.put(M.rope, new THREE.TorusGeometry(0.0415 + dy * 0.26, 0.0024, 4, 18), bx, y + dy, bz, [PI / 2, 0, 0]);
      for (const s of [-1, 1]) B.put(M.rope, tube([v3(bx + s * 0.05, y + 0.046, bz - 0.014), v3(bx + s * 0.064, y + 0.06, bz), v3(bx + s * 0.05, y + 0.046, bz + 0.014)], 0.0028, { radial: 5, steps: 8 }));
      [[-0.015, 0.006, 0.12], [0.016, -0.012, -0.16], [0.004, 0.02, 0.05], [-0.01, -0.018, -0.08]].forEach(([dx, dz, tilt]) => {
        B.put(M.walnut, new THREE.CylinderGeometry(0.0125, 0.0125, 0.095, 8), bx + dx, y + 0.058, bz + dz, [tilt, 0, tilt * 0.8]);
        B.put(M.cream, new THREE.CircleGeometry(0.011, 8), bx + dx - tilt * 0.8 * 0.048, y + 0.1065, bz + dz + tilt * 0.048, [-PI / 2 + tilt, 0, tilt * 0.8]);
      });
    }
    // 大きな鉢植え（右奥のはしごの口を隠さないよう、左の手前に）
    {
      const px = -0.61;
      const pz = 0.2 + fz;
      B.put(M.terra, lathe([[0, 0], [0.05, 0], [0.052, 0.005], [0, 0.006]], 16), px, y, pz);
      B.put(M.terra, pot(0.048, 0.074), px, y + 0.005, pz);
      B.put(M.woodD, new THREE.CircleGeometry(0.04, 14), px, y + 0.07, pz, [-PI / 2, 0, 0]);
      const pr = mulberry(13);
      for (let k = 0; k < 6; k++) {
        const a = k * 1.05 + pr() * 0.5;
        const h = 0.14 + pr() * 0.14;
        const out = 0.03 + pr() * 0.05;
        const pts = [v3(px, y + 0.068, pz), v3(px + Math.cos(a) * out * 0.3, y + 0.07 + h * 0.5, pz + Math.sin(a) * out * 0.3), v3(px + Math.cos(a) * out, y + 0.07 + h, pz + Math.sin(a) * out)];
        B.put(M.leafD, tube(pts, 0.0026, { radial: 5, steps: 8 }));
        const curve = new THREE.CatmullRomCurve3(pts);
        for (let u = 0.45; u <= 1.001; u += 0.18) {
          const p = curve.getPointAt(Math.min(u, 1));
          const la = a + (pr() - 0.5) * 2.6;
          leafAt(B, pr() < 0.5 ? M.leaf : M.leafD, p, v3(Math.cos(la), 0.55 + pr() * 0.5, Math.sin(la)), 0.07 + pr() * 0.035, 0.044 + pr() * 0.014, { bend: 0.75, rows: 5, point: 0.62 });
        }
      }
    }
    // 望遠鏡：開いた口から星を見る
    {
      const tx = 0.46;
      const tz = 0.215 + fz;
      const hub = v3(tx, y + 0.175, tz);
      // 三脚：木の脚に真鍮の石突きと締め輪。まんなかに小物の皿
      for (let k = 0; k < 3; k++) {
        const c = Math.cos(k * 2.094 + 0.5);
        const s = Math.sin(k * 2.094 + 0.5);
        const ft = v3(tx + c * 0.078, y, tz + s * 0.078);
        B.put(M.oak, rod(ft.clone().lerp(hub, 0.1), hub, 0.0042, 0.0068, 7));
        B.put(M.brass, rod(ft, ft.clone().lerp(hub, 0.13), 0.002, 0.0052, 7));
        B.put(M.brass, aim(lathe([[0.0056, -0.005], [0.0072, -0.003], [0.0072, 0.003], [0.0058, 0.005]], 8), ft.clone().lerp(hub, 0.5), hub.clone().sub(ft)));
        B.put(M.brass, rod(ft.clone().lerp(hub, 0.5), v3(tx, y + 0.08, tz), 0.0017, 0.0017, 5));
      }
      B.put(M.brass, lathe([[0, 0], [0.024, 0], [0.027, 0.004], [0.025, 0.004], [0.023, 0.0015], [0, 0.0015]], 14), tx, y + 0.079, tz);
      B.put(M.brass, lathe([[0, -0.014], [0.012, -0.014], [0.0155, -0.004], [0.0155, 0.002], [0.007, 0.008], [0.007, 0.016], [0, 0.016]], 12), hub.x, hub.y, hub.z);
      const dir = v3(0.12, 0.52, 0.845).normalize();
      const pos = v3(hub.x, hub.y + 0.022, hub.z);
      B.put(M.brass, ballG(0.009, 8), pos.x, pos.y, pos.z);
      B.put(M.brass, aim(lathe([[0, -0.078], [0.0075, -0.078], [0.0075, -0.056], [0.0105, -0.056], [0.0105, -0.052], [0.0105, -0.012], [0.0135, -0.012], [0.0135, 0.072], [0.0165, 0.072], [0.0165, 0.104], [0.0145, 0.104], [0.0145, 0.094], [0, 0.094]], 14), pos, dir));
      B.put(M.navy, aim(new THREE.CircleGeometry(0.0144, 14).rotateX(-PI / 2), pos.clone().addScaledVector(dir, 0.0945), dir));
      for (const u of [-0.03, 0.03, 0.062]) B.put(M.steel, aim(new THREE.CylinderGeometry(0.0142, 0.0142, 0.004, 14, 1, true), pos.clone().addScaledVector(dir, u), dir));
      const side = v3(1, 0, 0).cross(dir).normalize();
      B.put(M.brass, aim(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 8), pos.clone().addScaledVector(dir, 0.01).addScaledVector(side, 0.019), dir));
    }
  }
}
