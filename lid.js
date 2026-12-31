// ふたの裏：日本地図と旅券（travel.js）、道具を差したポケット、引き出し。

import * as THREE from 'three';
import { add, rboxG, flatG, Bag, paint, board, fit, F_GOTHIC } from './kit.js';
import { paintLining } from './art.js';
import { buildTravel } from './travel.js';
import { panelG, corner } from './forms.js';
import { buildChest } from './chest.js';
import { buildLetter } from './letter.js';
import { PI, v3, lathe, tube, rod, plate, extrude, softBox } from './parts.js';

export function buildLid(ctx) {
  const { door, M, WARM, lights, sheet, garland, decal, anchor, hit, redraws, content } = ctx;
  const { W, HT, DD, SH } = ctx.dims;
  const page = new THREE.Group();   // +z が部屋側、x は左（ふたの先）から右（ちょうつがい）へ
  page.position.set(W, 0, DD - SH);
  page.rotation.y = PI;
  door.add(page);
  const P = new Bag();
  const Y = v3(0, 1, 0);
  const dome = (x, y, z, r = 0.012) => P.put(M.brass, lathe([[0, 0], [r, 0], [r, r * 0.2], [r * 0.5, r * 0.5], [0, r * 0.6]], 10), x, y, z, [PI / 2, 0, 0]);

  const lin = sheet(paint(768, 1024, (g, w, h) => paintLining(g, w, h, 'door')), W - SH * 2, HT - SH * 2, { roughness: 0.95 });
  lin.position.set(W / 2, HT / 2, 0.002);
  page.add(lin);
  const pl = new THREE.PointLight(WARM, 0, 2.2, 2);
  pl.position.set(0.75, 1.45, 0.42);
  pl.userData.k = 0.55;
  page.add(pl);
  lights.push(pl);

  // ── 日本地図、お気に入りの写真、旅券
  buildTravel(ctx, page, P);
  garland(page, v3(0.1, 2.0, 0.035), v3(1.4, 2.0, 0.035), 0.09, 11, -1);

  // ── ポケット：ひだのある布と、まっすぐに張った革の口。三か所の鋲で留める
  const NAILS = [0.1, 0.75, 1.4];
  const LIP = 0.914;
  const ease = (v) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
  const clothZ = (x, y) => {
    const edge = ease((x - 0.09) / 0.045) * ease((1.41 - x) / 0.045);
    const up = Math.min(1, Math.max(0, (y - 0.606) / 0.036));
    const rise = 1 - (1 - up) ** 2.4;
    const v = (y - 0.61) / 0.3;
    const near = NAILS.reduce((m, n) => m + Math.exp(-(((x - n) / 0.075) ** 2)), 0);   // 鋲のまわりに、ひだが寄る
    const fold = (0.0036 * Math.sin(x * 23 + 1 + v * 1.4) + 0.0022 * Math.sin(x * 58 + 2 - v * 2) + 0.0028 * Math.sin(x * 9)) * Math.sin(Math.min(1, Math.max(0, v)) * PI) ** 0.7
      + near * 0.0032 * Math.sin(x * 150) * Math.max(0, v) ** 1.6 * (1 - 0.5 * v);
    const held = 1 - 0.7 * Math.exp(-(((y - 0.725) / 0.032) ** 2));                    // 道具の帯が押さえている
    return 0.003 + edge * (0.034 * rise + fold * held);
  };
  P.put(M.linen, panelG({ x0: 0.09, x1: 1.41, lo: (x) => 0.608 + corner(Math.min(x - 0.09, 1.41 - x), 0.02), hi: () => LIP - 0.012, z: clothZ, t: 0.003, nu: 96, nv: 12, r: 0.02 }));
  const bandMid = LIP - 0.025;
  const bandZ = (x, y) => 0.0485 + 0.0042 * (1 - ((y - bandMid) / 0.026) ** 2);
  const cap = (x) => corner(Math.min(x - 0.066, 1.434 - x), 0.014);
  P.put(M.leather, panelG({ x0: 0.066, x1: 1.434, lo: (x) => LIP - 0.05 + cap(x), hi: (x) => LIP - cap(x), z: bandZ, t: 0.009, nu: 8, nv: 6, r: 0.014 }));
  for (let k = 0; k < 64; k++) for (const e of [-1, 1]) {
    const y = bandMid + e * 0.0178;
    P.put(M.thread, new THREE.CapsuleGeometry(0.0015, 0.0092, 2, 8).rotateZ(PI / 2), 0.088 + (k * 1.324) / 63, y, bandZ(0, y) + 0.0003);
  }
  for (const x of NAILS) dome(x, bandMid, bandZ(x, bandMid) - 0.001, 0.012);
  // 道具一本 = 使っている技術ひとつ。足元に、名前を縫いつけた布の札
  {
    const end = (x) => corner(Math.min(x - 0.14, 1.36 - x), 0.015);
    P.put(M.leatherD, panelG({ x0: 0.14, x1: 1.36, lo: (x) => 0.708 + end(x), hi: (x) => 0.742 - end(x), z: (x, y) => 0.056 + 0.0022 * (1 - ((y - 0.725) / 0.018) ** 2), t: 0.007, nu: 8, nv: 5, r: 0.015 }));
  }
  {
    const zt = 0.066;
    const skills = (content.owner.skills || []).slice(0, 8);
    const n = skills.length;
    const gap = Math.min(0.2, 1.2 / Math.max(n, 1));
    const xs = skills.map((_, i) => 0.75 + (i - (n - 1) / 2) * gap);
    const loop = (x, r) => P.put(M.leatherD, tube([v3(x - r - 0.01, 0.725, 0.056), v3(x - r - 0.004, 0.725, zt + r * 0.5), v3(x, 0.725, zt + r + 0.003), v3(x + r + 0.004, 0.725, zt + r * 0.5), v3(x + r + 0.01, 0.725, 0.056)], 0.0042, { radial: 6, steps: 10, wide: Y, rx: 3, ry: 0.5 }));
    // 差した道具は、帯のところを軸に、一本ずつ少し傾いている
    const LEANS = [0.02, -0.025, 0.015, -0.02, 0.022, -0.015, 0.02, -0.015];
    let lean = null;
    const T = { put(m, ...a) { P.put(m, ...a); const l = P.m.get(m); l[l.length - 1].applyMatrix4(lean); } };
    const turned = (pts, n) => new THREE.SplineCurve(pts.map(([px, py]) => new THREE.Vector2(px, py))).getPoints(n).map((q) => [Math.max(0, q.x), q.y]);   // ろくろで挽いた丸み
    // 革細工の道具。どれも、帯の輪を上から通せる形（輪より下は、輪より細い）
    const tools = [
      (x) => {   // 革包丁：先のほうへ少し広がる刃と、平たい木の柄
        const pts = [[-0.0095, 0.752], [-0.0098, 0.728], [-0.0132, 0.688], [-0.0138, 0.676], [0.0138, 0.671], [0.0132, 0.688], [0.0098, 0.728], [0.0095, 0.752]];
        const sh = new THREE.Shape(pts.map(([px, py]) => new THREE.Vector2(px, py)));
        T.put(M.steel, extrude(sh, 0.0022, 0.0004), x, 0, zt - 0.001);
        T.put(M.white, extrude(new THREE.Shape([[-0.0136, 0.6765], [0.0137, 0.6715], [0.0133, 0.6795], [-0.0133, 0.6845]].map(([px, py]) => new THREE.Vector2(px, py))), 0.0006, 0.0001), x, 0, zt + 0.0009);   // 研いだところ
        T.put(M.brass, rboxG(0.0212, 0.009, 0.0095, 0.002), x, 0.7535, zt);
        T.put(M.oak, softBox(0.0205, 0.092, 0.0105, 0.0045), x, 0.803, zt);
        loop(x, 0.0145);
      },
      (x) => {   // 菱目打ち：四本の歯
        T.put(M.steel, rod(v3(x, 0.752, zt), v3(x, 0.838, zt), 0.0062, 0.0062, 20));
        T.put(M.steel, rod(v3(x, 0.838, zt), v3(x, 0.843, zt), 0.0074, 0.0066, 20));
        T.put(M.brass, rod(v3(x, 0.79, zt), v3(x, 0.797, zt), 0.0067, 0.0067, 20));
        const sh = new THREE.Shape([[-0.012, 0.698], [0.012, 0.698], [0.012, 0.737], [0.006, 0.754], [-0.006, 0.754], [-0.012, 0.737]].map(([px, py]) => new THREE.Vector2(px, py)));
        T.put(M.steel, extrude(sh, 0.0062, 0.0008), x, 0, zt - 0.0031);
        for (let k = 0; k < 4; k++) T.put(M.steel, rod(v3(x - 0.0099 + k * 0.0066, 0.67, zt), v3(x - 0.0099 + k * 0.0066, 0.7, zt), 0.0005, 0.0027, 4));
        loop(x, 0.0125);
      },
      (x) => {   // 菱ぎり：手のひらに収まる、丸い木の柄
        T.put(M.oak, lathe([[0, 0], ...turned([[0.0052, 0], [0.0064, 0.012], [0.0088, 0.03], [0.0128, 0.056], [0.0134, 0.07], [0.0112, 0.084], [0.0058, 0.092], [0, 0.0935]], 26)], 32), x, 0.76, zt + 0.003);
        T.put(M.brass, lathe([[0, 0], [0.0042, 0], [0.0056, 0.002], [0.0056, 0.013], [0, 0.013]], 32), x, 0.7485, zt + 0.003);
        T.put(M.steel, rod(v3(x, 0.688, zt + 0.003), v3(x, 0.75, zt + 0.003), 0.0021, 0.0025, 20));
        T.put(M.steel, rod(v3(x, 0.667, zt + 0.003), v3(x, 0.688, zt + 0.003), 0.0003, 0.0028, 4));
        loop(x, 0.006);
      },
      (x) => {   // 木槌
        const z = zt + 0.006;
        const head = lathe([[0, 0], [0.0165, 0], [0.0188, 0.0022], [0.0188, 0.0598], [0.0165, 0.062], [0, 0.062]], 32);
        T.put(M.oak, head, x + 0.031, 0.828, z, [0, 0, PI / 2]);
        for (const e of [-1, 1]) T.put(M.walnut, lathe([[0.0187, 0], [0.0193, 0.0004], [0.0193, 0.0036], [0.0187, 0.004]], 32), x + e * 0.02 + 0.002, 0.828, z, [0, 0, PI / 2]);
        T.put(M.walnut, lathe([[0, 0], [0.0066, 0.0006], [0.0076, 0.004], [0.0072, 0.03], [0.0056, 0.075], [0.0052, 0.145], [0, 0.145]], 32), x, 0.669, z);
        loop(x, 0.0085);
      },
      (x) => {   // 握りばさみ：ばねで開く、糸切り
        T.put(M.steel, tube([v3(x - 0.0088, 0.742, zt), v3(x - 0.0112, 0.79, zt), v3(x - 0.0106, 0.82, zt), v3(x - 0.0083, 0.8335, zt), v3(x - 0.0045, 0.8405, zt), v3(x, 0.8428, zt), v3(x + 0.0045, 0.8405, zt), v3(x + 0.0083, 0.8335, zt), v3(x + 0.0106, 0.82, zt), v3(x + 0.0112, 0.79, zt), v3(x + 0.0088, 0.742, zt)], 0.0022, { radial: 10, steps: 56 }));
        for (const e of [-1, 1]) {
          T.put(M.leatherD, tube([v3(x + e * 0.0101, 0.762, zt), v3(x + e * 0.0112, 0.785, zt), v3(x + e * 0.0108, 0.806, zt)], 0.0033, { radial: 8, steps: 8 }));   // 滑らないように巻いた革
          const sh = new THREE.Shape([[e * 0.0106, 0.748], [e * 0.0102, 0.71], [e * 0.001, 0.669], [-e * 0.0002, 0.669], [e * 0.0022, 0.712], [e * 0.0066, 0.748]].map(([px, py]) => new THREE.Vector2(px, py)));
          T.put(M.steel, extrude(sh, 0.0014, 0.0003), x, 0, zt + e * 0.0011 - 0.0007);
        }
        loop(x, 0.0118);
      },
      (x) => {   // ディバイダー：縫い線を引く
        T.put(M.brass, lathe([[0, 0], [0.0032, 0], [0.0032, 0.006], [0.0044, 0.008], [0.0044, 0.02], [0.0036, 0.022], [0, 0.022]], 32), x, 0.826, zt);
        T.put(M.brass, lathe([[0, 0], [0.0088, 0], [0.0088, 0.0066], [0, 0.0066]], 32), x, 0.82, zt - 0.0033, [PI / 2, 0, 0]);
        for (const e of [-1, 1]) {
          T.put(M.steel, tube([v3(x + e * 0.003, 0.818, zt), v3(x + e * 0.0082, 0.79, zt), v3(x + e * 0.009, 0.745, zt), v3(x + e * 0.0074, 0.7, zt)], 0.0029, { radial: 6, steps: 12 }));
          T.put(M.steel, rod(v3(x + e * 0.0062, 0.668, zt), v3(x + e * 0.0074, 0.702, zt), 0.0004, 0.0027, 6));
        }
        T.put(M.brass, rod(v3(x - 0.0145, 0.772, zt), v3(x + 0.019, 0.772, zt), 0.0014, 0.0014, 6));
        T.put(M.brass, rod(v3(x + 0.0125, 0.772, zt), v3(x + 0.0175, 0.772, zt), 0.0052, 0.0052, 20));   // 開きを決めるねじ
        loop(x, 0.0115);
      },
      (x) => {   // コバ磨き：溝のある、ろくろ挽きの木
        T.put(M.oak, lathe([[0, 0], [0.0052, 0], [0.007, 0.004], [0.007, 0.01], [0.0046, 0.013], [0.0072, 0.016], [0.0072, 0.021], [0.0044, 0.025], [0.0076, 0.029], ...turned([[0.0078, 0.075], [0.0066, 0.084], [0.0094, 0.1], [0.012, 0.128], [0.0115, 0.148], [0.0074, 0.162], [0, 0.166]], 26)], 32), x, 0.67, zt + 0.003);
        for (const h of [0.752, 0.785]) T.put(M.walnut, new THREE.TorusGeometry(h > 0.76 ? 0.0112 : 0.007, 0.0008, 5, 18), x, h, zt + 0.003, [PI / 2, 0, 0]);
        loop(x, 0.009);
      },
      (x) => {   // ハトメ抜き：先が筒になった、丸い穴をあける刃
        T.put(M.steel, lathe([[0.0034, 0.006], [0.0036, 0], [0.0046, 0.004], [0.0052, 0.026], [0.0072, 0.04], [0.0076, 0.088], [0.0062, 0.096], [0.0062, 0.16], [0.0074, 0.164], [0.0072, 0.17], [0, 0.171]], 32), x, 0.669, zt + 0.002);
        T.put(M.dark, rboxG(0.0046, 0.014, 0.004, 0.0015), x, 0.697, zt + 0.0055);   // 抜いた革が出る窓
        for (const h of [0.777, 0.784, 0.791]) T.put(M.brass, new THREE.TorusGeometry(0.0066, 0.001, 5, 16), x, h, zt + 0.002, [PI / 2, 0, 0]);
        loop(x, 0.0085);
      },
    ];
    xs.forEach((x, i) => {
      lean = new THREE.Matrix4().makeTranslation(x, 0.725, 0).multiply(new THREE.Matrix4().makeRotationZ(LEANS[i])).multiply(new THREE.Matrix4().makeTranslation(-x, -0.725, 0));
      tools[i](x);
    });
    // 札
    const TW = Math.min(0.15, gap - 0.012);
    const tb = board(2048, 76);
    const K = 2048 / 1.3;
    const drawT = () => tb.draw((g, w, h) => skills.forEach((s, i) => {
      const tw = TW * K - (i % 3) * 5;
      const th = 50;
      g.save();
      g.translate((xs[i] - 0.1) * K, h / 2);
      g.rotate([0.008, -0.012, 0.006, -0.008, 0.012, -0.009, 0.008, -0.011][i]);
      // 手で裁った布なので、ふちは少しゆがむ
      const e = (k) => 1.6 * Math.sin(i * 5.1 + k * 2.3);
      g.fillStyle = '#efe3c6';
      g.beginPath();
      g.moveTo(-tw / 2 + 5, -th / 2 + e(1));
      g.quadraticCurveTo(0, -th / 2 + e(2) * 1.5, tw / 2 - 5, -th / 2 + e(3));
      g.quadraticCurveTo(tw / 2 + 1, -th / 2 + 1, tw / 2 + e(4), -th / 2 + 7);
      g.quadraticCurveTo(tw / 2 + e(5), 0, tw / 2 - 1, th / 2 - 6);
      g.quadraticCurveTo(tw / 2 - 1, th / 2, tw / 2 - 8, th / 2 + e(6));
      g.quadraticCurveTo(0, th / 2 + e(7) * 1.5, -tw / 2 + 7, th / 2 + e(8));
      g.quadraticCurveTo(-tw / 2 - 1, th / 2 - 1, -tw / 2 + e(9), th / 2 - 8);
      g.quadraticCurveTo(-tw / 2 + e(10), 0, -tw / 2, -th / 2 + 6);
      g.closePath();
      g.fill();
      g.strokeStyle = '#a2683a';
      g.lineWidth = 2.4;
      g.lineCap = 'round';
      for (const q of [-1, 1]) {
        for (let x = -tw / 2 + 9, k = 0; x < tw / 2 - 14; x += 14, k++) { const y = q * (th / 2 - 6) + Math.sin(k * 2.1 + i) * 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y + Math.sin(k * 3.7) * 1.1); g.stroke(); }
        for (let y = -th / 2 + 13; y < th / 2 - 13; y += 13) { g.beginPath(); g.moveTo(q * (tw / 2 - 6), y); g.lineTo(q * (tw / 2 - 6) + Math.sin(y) * 0.9, y + 7); g.stroke(); }
      }
      g.fillStyle = '#2b2016';
      g.textAlign = 'center';
      fit(g, s, tw - 34, 33, F_GOTHIC, 900);
      g.fillText(s, 0, 1);
      g.restore();
    }));
    drawT();
    redraws.push(drawT);
    const labels = decal(tb.t, 1.3, 76 / K, { roughness: 0.9 });
    const ly = 0.641;   // 布の起伏に沿わせる
    labels.geometry = panelG({ x0: 0.1, x1: 1.4, lo: () => ly - 38 / K, hi: () => ly + 38 / K, z: (x, y) => clothZ(x, y) + 0.0024, nu: 72, nv: 2, face: true });
    page.add(labels);
    const zone = add(page, flatG(1.32, 0.24, 0.05), M.dark, 0.75, 0.74, 0.064);
    zone.visible = false;
    hit(zone, 'tools', 0, anchor(page, 0.75, 0.735, 0.07), 1);
    zone.userData.fit = [1.3, 0.36];
    zone.userData.nocard = true;
  }
  // ポケットの封筒
  buildLetter(ctx, page);

  // ── 引き出し
  buildChest(ctx, page, P);
  // 引き出しの上：羅針盤、缶、巻いた海図
  {
    const y = 0.565;
    P.put(M.brass, lathe([[0, 0], [0.032, 0], [0.034, 0.004], [0.034, 0.013], [0.03, 0.016], [0.0275, 0.011], [0, 0.011]], 20), 0.24, y, 0.06);
    P.put(M.paper, new THREE.CircleGeometry(0.0272, 20), 0.24, y + 0.0112, 0.06, [-PI / 2, 0, 0]);
    P.put(M.red, flatG(0.004, 0.001, 0.022), 0.244, y + 0.0125, 0.052, [0, 0.5, 0]);
    P.put(M.navy, flatG(0.004, 0.001, 0.022), 0.236, y + 0.0125, 0.068, [0, 0.5, 0]);
    P.put(M.brass, new THREE.TorusGeometry(0.007, 0.002, 5, 10), 0.24, y + 0.008, 0.02, [PI / 2, 0, 0]);
    P.put(M.teal, rboxG(0.1, 0.034, 0.056, 0.007), 0.44, y + 0.017, 0.055, [0, 0.12, 0]);
    P.put(M.brass, plate(0.04, 0.014, 0.002, 0.002), 0.443, y + 0.018, 0.0835, [0, 0.12, 0]);
    for (const [x, zz, m, len, ry] of [[1.06, 0.045, M.paper, 0.3, 0.04], [1.09, 0.075, M.kraft, 0.26, -0.07]]) {
        P.put(m, new THREE.CylinderGeometry(0.015, 0.015, len, 12), x, y + 0.015, zz, [0, ry, PI / 2]);
      P.put(M.red, new THREE.CylinderGeometry(0.0156, 0.0156, 0.012, 12, 1, true), x, y + 0.015, zz, [0, ry, PI / 2]);
    }
  }

  P.build(page, { cast: true, receive: true });
}
