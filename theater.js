// 一階：シアタールーム。右の壁にポスターが並び、その下にフィルムの棚。
// ポスターを押すと、その一本のリールが棚から出てくる。それをつかんで左の映写機の軸まで運ぶと、スクリーンに映る。

import * as THREE from 'three';
import { add, mat, glow, rboxG, boxG, flatG, Bag, board, cover, fit, mulberry, beamMaterial, panel, rr, iconBtn, titleWrap, F_GOTHIC, F_DOT } from './kit.js';
import { PI, v3, lathe, tube, rod, ballG, plate, frameG, softBox, extrude } from './parts.js';
import { paintPrint, hasPrint } from './prints.js';
import { slab, mitreG, drapeG, swagG, reelG, puff } from './forms.js';

const shade = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
const sm = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ───────────────────────── スクリーンと、缶のふたの絵

const colorsOf = (film) => film.colors || ['#141a3a', '#ff8a4a'];
const INK = '230,223,204';

// スクリーンに映す一枚：題名、監督と年。poster の画像があれば右に置く
function paintFilmPage(g, w, h, film, img) {
  const c = colorsOf(film);
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, shade(c[0], 1.0)); bg.addColorStop(1, shade(c[0], 0.38));
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  const tx = w * 0.08;
  let tw = w * 0.84;
  if (img) {
    const ph = h * 0.78;
    const pw = ph * 0.7;
    cover(g, img, w * 0.93 - pw, h * 0.11, pw, ph);
    tw = w * 0.89 - pw - tx;
  }
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = c[1];
  g.fillRect(tx, h * 0.3, w * 0.07, h * 0.014);
  g.fillStyle = `rgb(${INK})`;
  fit(g, film.title, tw, h * 0.17, F_GOTHIC, 900);
  g.fillText(film.title, tx, h * 0.46);
  g.fillStyle = `rgba(${INK},0.66)`;
  g.font = `500 ${h * 0.058}px ${F_GOTHIC}`;
  g.fillText([film.by, film.year].filter(Boolean).join('  '), tx, h * 0.61);
}

// 掛けた直後に出る、数えおろしの画
function paintLeader(g, w, h, n, full = h) {
  g.fillStyle = '#211e1a';
  g.fillRect(0, 0, w, full);
  g.strokeStyle = `rgba(${INK},0.45)`;
  g.lineWidth = h * 0.008;
  for (const r of [0.36, 0.3]) { g.beginPath(); g.arc(w / 2, h / 2, h * r, 0, 6.3); g.stroke(); }
  g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  g.fillStyle = `rgba(${INK},0.8)`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `900 ${h * 0.36}px ${F_GOTHIC}`;
  g.fillText(String(n), w / 2, h * 0.52);
  g.textAlign = 'left';
}

// 何も掛かっていないとき：灯りだけが当たっている
function paintBlank(g, w, h) {
  const bg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.62);
  bg.addColorStop(0, '#6a6252'); bg.addColorStop(1, '#2c2821');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
}

// リールのまんなかに貼った丸い札：色と題名
function paintLabel(g, w, film) {
  const c = colorsOf(film);
  const r = w / 2;
  g.clearRect(0, 0, w, w);
  g.fillStyle = '#e4dac2';
  g.beginPath(); g.arc(r, r, r, 0, 6.3); g.fill();
  g.fillStyle = c[0];
  g.beginPath(); g.arc(r, r, r * 0.9, 0, 6.3); g.fill();
  g.strokeStyle = c[1];
  g.lineWidth = w * 0.035;
  g.beginPath(); g.arc(r, r, r * 0.74, 0, 6.3); g.stroke();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#f1ead8';
  const { lines, size } = titleWrap(g, film.title, w * 0.62, w * 0.17);
  lines.forEach((ln, k) => g.fillText(ln, r, r + (k - (lines.length - 1) / 2) * size * 1.12));
  g.textAlign = 'left';
}

// 壁のポスター：色の地に、かんたんな図形と題名。poster の画像があれば、それを貼る
function paintPoster(g, w, h, film, img, i) {
  if (img) { cover(g, img, 0, 0, w, h); return; }   // 本物のポスター。切らずに、まるごと
  const c = colorsOf(film);
  g.fillStyle = '#e4dac2';
  g.fillRect(0, 0, w, h);
  const m = w * 0.055;
  const bg = g.createLinearGradient(0, m, 0, h - m);
  bg.addColorStop(0, shade(c[0], 1.2)); bg.addColorStop(1, shade(c[0], 0.62));
  g.fillStyle = bg;
  g.fillRect(m, m, w - m * 2, h - m * 2);
  if (hasPrint(film.art)) paintPrint(g, film.art, m, m, w - m * 2, h * 0.6 - m, c);
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = '#f1ead8';
  const { lines, size } = titleWrap(g, film.title, w * 0.76, h * 0.095);
  const y0 = h * 0.755 - ((lines.length - 1) / 2) * size * 1.14;
  lines.forEach((ln, j) => g.fillText(ln, w * 0.12, y0 + j * size * 1.14));
  g.fillStyle = 'rgba(241,234,216,0.7)';
  g.font = `500 ${h * 0.045}px ${F_GOTHIC}`;
  g.fillText(film.year || '', w * 0.12, h * 0.905);
}

// ───────────────────────── 部屋

export function buildTheater(ctx) {
  const { body, B, M, CL, cloth, WARM, ticks, redraws, lamps, lights, sheet, loadImg, anchor, hit, state, content, audio } = ctx;
  const sfx = (name) => { if (audio) audio.sfx(name); };
  const { zb, zf, F, C, IX0, IX1 } = ctx.dims;
  const films = (content.films || []).slice(0, 6);
  const y = F[0];
  const x0 = -0.13;            // スクリーンの中心
  const SW = 0.64;
  const SHh = 0.36;
  const scy = y + 0.31;    // 離れて見たとき、上の床板とソファーの背のあいだに、まるごと見える高さ
  const velvet = cloth(0x8f3b22, { size: 0.02, sheen: 1, bump: 0.3 });
  const velvetD = cloth(0x5e2515, { size: 0.02, sheen: 1, bump: 0.3 });
  const carpet = cloth(0x18233f, { size: 0.016, sheen: 0.15, bump: 0.9 });
  const seat = cloth(0x1f6670, { size: 0.026, sheen: 1 });
  const seatD = cloth(0x174e59, { size: 0.026, sheen: 1 });

  // じゅうたん。右手前の上げ蓋（shaft.js）のところは切り欠いて、真鍮の見切りで囲む
  {
    const xl = IX0 + 0.015;
    const xr = IX1 - 0.015;
    const nx0 = 0.315;
    const nx1 = 0.525;
    const nz = zf - 0.2;
    B.put(carpet, flatG(xr - xl, 0.004, nz + 0.34), 0, y + 0.002, (nz - 0.34) / 2);
    B.put(carpet, flatG(nx0 - xl, 0.004, 0.38 - nz), (nx0 + xl) / 2, y + 0.002, (0.38 + nz) / 2);
    B.put(carpet, flatG(xr - nx1, 0.004, 0.38 - nz), (xr + nx1) / 2, y + 0.002, (0.38 + nz) / 2);
    B.put(M.brass, flatG(nx0 - xl, 0.0044, 0.006), (nx0 + xl) / 2, y + 0.002, 0.378);
    B.put(M.brass, flatG(xr - nx1, 0.0044, 0.006), (xr + nx1) / 2, y + 0.002, 0.378);
    for (const x of [nx0, nx1]) B.put(M.brass, flatG(0.005, 0.0044, 0.381 - nz), x, y + 0.002, (0.381 + nz) / 2);
    B.put(M.brass, flatG(nx1 - nx0, 0.0044, 0.005), (nx0 + nx1) / 2, y + 0.002, nz);
  }

  // ── スクリーンと幕
  {
    const fb = new Bag();
    fb.put(M.dark, frameG(SW + 0.03, SHh + 0.03, 0.016, 0.014, 0.003), x0, scy, zb + 0.006);
    fb.put(M.dark, flatG(SW + 0.03, SHh + 0.03, 0.004), x0, scy, zb + 0.005);
    fb.build(body, { cast: true, receive: true });
    // 束ねた幕（左右）：上は幅いっぱい、紐のところで外へ絞られ、下はまっすぐ落ちる
    const tieY = y + 0.012 + 0.54 * 0.4;
    for (const s of [-1, 1]) {
      const xo = x0 + s * (SW / 2 + 0.125);   // 幕は、いちばん開いた上のほうでも、スクリーンにかからない
      B.put(velvet, drapeG(0.105, 0.54, -s, { pleats: 5, amp: 0.0085, tie: 0.4, waist: 0.5, foot: 0.64 }), xo, y + 0.012, zb + 0.03);
      // 留め紐と房、壁の金具
      B.put(CL.mustard, tube([v3(xo + s * 0.002, tieY + 0.014, zb + 0.012), v3(xo - s * 0.01, tieY + 0.006, zb + 0.044), v3(xo - s * 0.034, tieY - 0.004, zb + 0.047), v3(xo - s * 0.057, tieY + 0.002, zb + 0.034), v3(xo - s * 0.06, tieY + 0.006, zb + 0.018)], 0.0038, { radial: 6, steps: 14 }));
      B.put(CL.mustard, lathe([[0, 0], [0.0075, 0.002], [0.0055, 0.03], [0.0068, 0.036], [0.003, 0.044], [0, 0.044]], 8), xo - s * 0.026, tieY - 0.048, zb + 0.05);
      B.put(M.brass, lathe([[0, 0], [0.009, 0], [0.01, 0.003], [0.004, 0.006], [0.004, 0.012], [0.007, 0.016], [0, 0.018]], 10), xo + s * 0.004, tieY + 0.014, zb + 0.004, [PI / 2, 0, 0]);
    }
    // 上の飾り幕：半円が並び、縁に金の紐。その上に真鍮の竿
    const vw = SW + 0.29;
    B.put(velvetD, boxG(vw, 0.03, 0.026), x0, y + 0.558, zb + 0.02);
    const sw = swagG(vw, 7, 0.022, 0.042, { amp: 0.014 });
    B.put(velvetD, sw.cloth, x0, y + 0.573, zb + 0.036);
    B.put(CL.mustard, tube(sw.hem, 0.003, { radial: 5, steps: 84 }), x0, y + 0.573, zb + 0.036);
    B.put(M.brass, rod(v3(x0 - vw / 2 - 0.012, y + 0.576, zb + 0.036), v3(x0 + vw / 2 + 0.012, y + 0.576, zb + 0.036), 0.0065, 0.0065, 8));
    for (const s of [-1, 1]) {
      B.put(M.brass, lathe([[0, 0], [0.008, 0], [0.008, 0.004], [0.005, 0.007], [0.011, 0.016], [0.009, 0.024], [0.003, 0.03], [0, 0.031]], 10), x0 + s * (vw / 2 + 0.012), y + 0.576, zb + 0.036, [0, 0, -s * PI / 2]);
      B.put(M.brass, rod(v3(x0 + s * (vw / 2 - 0.03), y + 0.576, zb + 0.004), v3(x0 + s * (vw / 2 - 0.03), y + 0.576, zb + 0.036), 0.004, 0.004, 6));
    }
  }
  const sb = board(1024, 576);
  const screen = sheet(sb.t, SW, SHh, { roughness: 1, emissive: 0xffffff, emissiveMap: sb.t, emissiveIntensity: 0.42 });
  screen.position.set(x0, scy, zb + 0.0095);
  screen.receiveShadow = false;
  body.add(screen);
  const imgs = [];
  let seated = films.length ? 0 : -1;   // いま映写機の軸にはまっている一本（-1 = 何も掛かっていない）
  let leader = 0;                       // 回しはじめの、数字が出ているあいだ
  let shownN = 0;
  const drawScreen = () => sb.draw((g, w, h) => {
    if (seated < 0 || reels[seated].rew) paintBlank(g, w, h);
    else if (leader > 0) paintLeader(g, w, h, shownN);
    else paintFilmPage(g, w, h, films[seated]);
  });
  redraws.push(drawScreen);

  // ── 長椅子（スクリーンのほうを向いている）と、脇の小机
  const sofa = { x: x0, z: 0.165 };
  {
    const sx = sofa.x;
    const sz = sofa.z;
    // 台と脚
    B.put(seatD, softBox(0.41, 0.05, 0.172, 0.016, { sx: 6, sy: 2, sz: 4 }), sx, y + 0.052, sz);
    for (const s of [-1, 1]) for (const dz of [-0.066, 0.066]) {
      B.put(M.walnut, lathe([[0, 0], [0.007, 0], [0.0115, 0.008], [0.0115, 0.014], [0.007, 0.022], [0.009, 0.028], [0, 0.028]], 10), sx + s * 0.196, y + 0.004, sz + dz);
    }
    // 背：うしろへ少し倒れ、こちらから見える側には縦の溝が並ぶ
    const arch = (x) => 0.012 * Math.max(0, 1 - (x / 0.2) ** 2);
    const roll = (x) => Math.abs(Math.sin((x / 0.0673) * PI)) ** 0.55;   // 縦の畝：まんなかがふくらみ、縫い目で谷になる
    B.put(seatD, softBox(0.404, 0.132, 0.04, 0.017, { sx: 54, sy: 6, sz: 2, bump: (v, n) => {
      const t = Math.max(0, v.y / 0.066);
      if (n.z > 0.5) v.z += 0.009 * (roll(v.x) - 1) * Math.max(0, 1 - Math.max(0, -v.y / 0.07) ** 4);
      v.y += (arch(v.x) + 0.007 * (roll(v.x) - 1)) * t;
    } }), sx, y + 0.14, sz + 0.082, [0.14, 0, 0]);
    {
      // 背の上のふちに、からし色の玉ぶち
      const pts = [];
      for (let k = 0; k <= 60; k++) { const x = -0.192 + k * (0.384 / 60); pts.push(v3(x, 0.066 + arch(x) + 0.007 * (roll(x) - 1), 0.011)); }
      B.put(CL.mustard, tube(pts, 0.003, { radial: 5, steps: 90 }), sx, y + 0.14, sz + 0.082, [0.14, 0, 0]);
    }
    for (const s of [-1, 1]) {
      // 座ぶとんと、背のふとん
      B.put(seat, softBox(0.178, 0.044, 0.14, 0.017, { sx: 8, sy: 2, sz: 8, bump: puff(0.178, 0.14, 0.008) }), sx + s * 0.09, y + 0.094, sz - 0.014);
      B.put(seat, softBox(0.176, 0.104, 0.04, 0.018, { sx: 8, sy: 6, sz: 2, bump: (v, n) => { if (n.z < -0.3) v.z -= 0.008 * Math.max(0, 1 - (v.x / 0.088) ** 2) * Math.max(0, 1 - (v.y / 0.052) ** 2); } }), sx + s * 0.09, y + 0.154, sz + 0.05, [0.14, 0, 0]);
      // 肘：丸く巻いた形。前後の端にくるみ釦
      B.put(seatD, softBox(0.05, 0.1, 0.188, 0.014, { sx: 2, sy: 4, sz: 6 }), sx + s * 0.211, y + 0.078, sz);
      B.put(seatD, new THREE.CylinderGeometry(0.031, 0.031, 0.19, 16), sx + s * 0.217, y + 0.134, sz, [PI / 2, 0, 0]);
      for (const e of [-1, 1]) {
        B.put(seatD, new THREE.SphereGeometry(0.031, 16, 6, 0, PI * 2, 0, PI / 2), sx + s * 0.217, y + 0.134, sz + e * 0.095, [e * PI / 2, 0, 0], [1, 0.22, 1]);
        B.put(CL.mustard, ballG(0.0058, 8), sx + s * 0.217, y + 0.134, sz + e * 0.1015);
      }
    }
    B.put(CL.mustard, softBox(0.072, 0.066, 0.03, 0.014, { sx: 6, sy: 6, sz: 2, bump: (v) => { v.z += Math.sign(v.z) * 0.007 * Math.max(0, 1 - (v.x / 0.036) ** 2) * Math.max(0, 1 - (v.y / 0.033) ** 2); } }), sx - 0.12, y + 0.15, sz + 0.03, [0.3, 0.2, 0.1]);
    // 小机：挽き物の一本脚に三つ足、ふちの立った天板。ポップコーンと飲み物
    const tx = sx + 0.3;
    const tz = sz - 0.065;   // 座った人の手が届く、肘掛けの前寄り
    B.put(M.walnut, lathe([[0, 0.03], [0.012, 0.03], [0.016, 0.036], [0.008, 0.045], [0.0065, 0.06], [0.0115, 0.076], [0.012, 0.086], [0.007, 0.097], [0.007, 0.103], [0.022, 0.108], [0.05, 0.108], [0.055, 0.113], [0.055, 0.1195], [0.052, 0.1195], [0.051, 0.114], [0, 0.114]], 20), tx, y + 0.004, tz);
    for (let k = 0; k < 3; k++) {
      const c = Math.cos(k * 2.094 + 0.5);
      const sn = Math.sin(k * 2.094 + 0.5);
      B.put(M.walnut, tube([v3(tx + c * 0.006, y + 0.046, tz + sn * 0.006), v3(tx + c * 0.026, y + 0.04, tz + sn * 0.026), v3(tx + c * 0.042, y + 0.02, tz + sn * 0.042), v3(tx + c * 0.047, y + 0.009, tz + sn * 0.047)], (u) => 0.0068 - u * 0.002, { radial: 7, steps: 10 }));
      B.put(M.brass, ballG(0.0058, 8), tx + c * 0.047, y + 0.0085, tz + sn * 0.047);
    }
    const pop = board(128, 64);
    pop.draw((g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#eadfc6' : '#c8633a'; g.fillRect((k * w) / 8, 0, w / 8 + 1, h); } });
    const tub = add(body, new THREE.CylinderGeometry(0.026, 0.019, 0.045, 16, 1, true), new THREE.MeshStandardMaterial({ map: pop.t, roughness: 0.8 }), tx - 0.012, y + 0.141, tz);
    tub.castShadow = true;
    const pr = mulberry(4);
    B.put(M.cream, new THREE.TorusGeometry(0.0262, 0.0016, 4, 18), tx - 0.012, y + 0.1635, tz, [PI / 2, 0, 0]);
    for (let k = 0; k < 26; k++) {
      const a = pr() * 6.28;
      const d = Math.sqrt(pr()) * 0.021;
      const r = 0.0048 + pr() * 0.0026;
      B.put(k % 3 ? M.cream : M.paper, ballG(r, 6), tx - 0.012 + Math.cos(a) * d, y + 0.164 + (1 - (d / 0.021) ** 2) * 0.012 + pr() * 0.003, tz + Math.sin(a) * d, null, [1, 0.85 + pr() * 0.3, 1]);
    }
    // 飲み物：ふたとストロー
    B.put(M.rust, lathe([[0, 0], [0.011, 0], [0.0145, 0.036], [0, 0.036]], 12), tx + 0.026, y + 0.118, tz + 0.012);
    B.put(M.cream, lathe([[0, 0.035], [0.0152, 0.035], [0.0152, 0.038], [0.012, 0.041], [0, 0.041]], 12), tx + 0.026, y + 0.118, tz + 0.012);
    B.put(M.cream, rod(v3(tx + 0.027, y + 0.155, tz + 0.012), v3(tx + 0.034, y + 0.186, tz + 0.014), 0.0016, 0.0016, 5));
  }

  // 通路の足元灯
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const d = add(body, new THREE.CircleGeometry(0.007, 10), glow(WARM, 2.2), s * (IX1 - 0.03), y + 0.0055, -0.12 + k * 0.2);
    d.rotation.x = -PI / 2;
    lamps[0].push(d);
  }

  const clamp = THREE.MathUtils.clamp;
  const UP = v3(0, 1, 0);
  const look = anchor(body, -0.045, y + 0.315, 0.1, 0, 0.13);   // 映写機の奥行きで枠を決める（手前の物が切れないように）。少し上から見て、ソファーの背がスクリーンにかからないようにする
  const station = (m) => { m.userData.fit = [1.36, 0.7]; m.userData.nocard = true; return m; };
  const inRoom = () => !!state.sel && ['film', 'booth', 'posters'].includes(state.sel.userData.action.type);
  const n = films.length;
  const RR = 0.035;   // リールの半径

  // ── 右の壁：映画のポスターが並び、その下にフィルムの棚。
  //    ポスターを押すと、その一本のリールが棚の口から出てきて、棚の上の受けに立つ
  const cols = Math.max(1, Math.ceil(n / 2));
  const KX = 0.458;
  const KW = 0.184;
  const kz = zb + 0.062;
  const KTOP = y + 0.13;
  const slotW = (KW - 0.014) / Math.max(n, 1);
  const PWd = Math.min(0.084, (KW - (cols - 1) * 0.012) / cols);
  const PHt = PWd * 1.5;
  const colX = (i) => KX + ((i % cols) - (cols - 1) / 2) * (PWd + 0.012);
  const rowY = (i) => y + 0.572 - PHt / 2 - Math.floor(i / cols) * (PHt + 0.0125);
  const SLOT = films.map((_, i) => v3(KX + (i - (n - 1) / 2) * slotW, y + 0.081, kz + 0.008));
  const REST = films.map((_, i) => v3(colX(i), KTOP + 0.0045 + RR, kz + 0.02));
  {
    const y0 = y + 0.036;
    const mid = (y0 + KTOP) / 2;
    for (const s of [-1, 1]) for (const dz of [-0.036, 0.036]) {
      B.put(M.walnut, lathe([[0, 0], [0.005, 0], [0.0065, 0.004], [0.0095, 0.026], [0.011, 0.032], [0, 0.032]], 8), KX + s * (KW / 2 - 0.014), y + 0.004, kz + dz);
      B.put(M.brass, lathe([[0, 0], [0.0056, 0], [0.0068, 0.006], [0, 0.006]], 8), KX + s * (KW / 2 - 0.014), y + 0.004, kz + dz);
    }
    B.put(M.walnut, rboxG(KW, 0.008, 0.1, 0.002), KX, y0 + 0.004, kz);
    B.put(M.walnut, rboxG(KW + 0.008, 0.008, 0.106, 0.003), KX, KTOP - 0.004, kz);
    for (const s of [-1, 1]) B.put(M.walnut, boxG(0.007, KTOP - y0 - 0.014, 0.1), KX + s * (KW / 2 - 0.0035), mid, kz);
    B.put(M.dark, boxG(KW - 0.012, KTOP - y0 - 0.014, 0.004), KX, mid, kz - 0.046);
    for (let k = 1; k < n; k++) B.put(M.oak, boxG(0.003, KTOP - y0 - 0.016, 0.094), KX + (k - n / 2) * slotW, mid, kz);
    B.put(M.brass, boxG(KW - 0.014, 0.003, 0.002), KX, KTOP - 0.0095, kz + 0.0505);
    // 棚の上の受け：出てきたリールが立つ溝
    B.put(M.oak, rboxG(KW - 0.02, 0.005, 0.028, 0.002), KX, KTOP + 0.0025, kz + 0.02);
    for (const s of [-1, 1]) B.put(M.brass, ballG(0.004, 8), KX + s * (KW / 2 - 0.014), KTOP + 0.006, kz + 0.02);
  }
  // ポスターの壁：部屋の眺めから、もう一段寄ったところ。棚の上に出てくるリールまで入る
  const near = anchor(body, KX, y + 0.352, zb + 0.03, 0, 0);
  const wall = add(body, flatG(KW + 0.03, 0.58, 0.002), M.dark, KX, y + 0.31, zb + 0.004);
  wall.visible = false;
  const close = (m) => { m.userData.fit = [0.24, 0.49]; m.userData.low = true; m.userData.nocard = true; return m; };
  close(hit(wall, 'posters', 0, near, 1));
  const posters = films.map((film, i) => {
    const pb = board(500, 750);
    const draw = () => pb.draw((g, w, h) => paintPoster(g, w, h, film, imgs[i], i));
    draw();
    redraws.push(draw);
    const m = sheet(pb.t, PWd, PHt, { roughness: 0.75, emissive: 0xffffff, emissiveMap: pb.t, emissiveIntensity: 0.07 });
    m.position.set(colX(i), rowY(i), zb + 0.0075);
    body.add(m);
    B.put(M.walnut, frameG(PWd + 0.011, PHt + 0.011, 0.006, 0.007, 0.0015), colX(i), rowY(i), zb + 0.006);
    close(hit(m, 'film', i, near, 1));
    m.userData.via = wall;
    loadImg(film.poster, (im) => { imgs[i] = im; draw(); });
    return m;
  });
  // ポスターの出どころの札（TMDB の画像を使う条件。ロゴは色も形も変えない）
  if (films.some((f) => /tmdb\.org/.test(f.poster || ''))) {
    const W0 = 0.118;
    const H0 = 0.021;
    const cb = board(708, 126);
    let logo = null;
    const draw = () => cb.draw((g, w, h) => {
      g.fillStyle = '#efe6d0';
      g.fillRect(0, 0, w, h);
      const lw = 150;
      if (logo) { const lh = (lw * logo.height) / logo.width; g.drawImage(logo, 24, (h - lh) / 2, lw, lh); }
      g.fillStyle = '#3a2c22';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.font = `500 23px ${F_GOTHIC}`;
      ['This website uses TMDB and the TMDB APIs but is', 'not endorsed, certified, or otherwise approved', 'by TMDB.'].forEach((t, k) => g.fillText(t, 196, h / 2 + (k - 1) * 31, w - 214));
    });
    draw();
    redraws.push(draw);
    const m = sheet(cb.t, W0, H0, { roughness: 0.8 });
    m.position.set(KX, rowY(n - 1) - PHt / 2 - 0.029, zb + 0.0075);
    body.add(m);
    B.put(M.brass, frameG(W0 + 0.004, H0 + 0.004, 0.003, 0.004, 0.0008), KX, m.position.y, zb + 0.006);
    loadImg('tmdb.svg', (im) => { logo = im; draw(); });
  }

  // ── 映写機：長椅子の左、小さな台の上。スクリーンのまんなかへ向けてある。
  //    こちらを向いた側に、腕が二本。前の腕の軸にフィルムのリールを掛けると、うしろの巻き取りへ送られて映る
  const PXp = -0.565;
  const PZp = 0.12;
  const PHI = Math.atan2(PZp - zb, x0 - PXp);   // 台ごと、この角度だけ回してある
  const TT = 0.13;                              // 台の高さ
  const rig = new THREE.Group();
  rig.position.set(PXp, y, PZp);
  rig.rotation.y = PHI;
  body.add(rig);
  const toBody = (p) => p.clone().applyAxisAngle(UP, PHI).add(rig.position);
  const FS = v3(0.05, TT + 0.152, 0.037);    // 前の軸（掛け替える側）
  const TS = v3(-0.05, TT + 0.142, 0.037);   // うしろの軸（巻き取り）
  const SPIN = toBody(FS);
  const NEAR = toBody(v3(FS.x, FS.y, FS.z + 0.014));
  const flange = reelG(RR, 0.0014, 6);
  // 巻いてあるフィルム。w = 送り終えた割合。面積（＝長さ）が、前のリールからうしろへそのまま移る
  const filmM = mat(0x6e4530, { roughness: 0.38 });
  const RMIN = 0.0095;
  const RMAX = 0.0312;
  const wound = (k) => Math.sqrt(RMIN * RMIN + (RMAX * RMAX - RMIN * RMIN) * k);
  const PLAY = 200;     // 一巻きが送り終わるまでの秒数
  const REWIND = 2.6;   // 巻き戻しにかかる秒数
  const packG = new THREE.CylinderGeometry(1, 1, 0.0084, 40).rotateX(PI / 2);
  const packOn = (grp) => add(grp, packG, filmM);
  const reelInto = (grp, m) => {
    const rb = new Bag();
    rb.put(m, flange, 0, 0, 0.0057);
    rb.put(m, flange, 0, 0, -0.0057);
    rb.put(M.brass, new THREE.CylinderGeometry(0.0072, 0.0072, 0.0132, 12), 0, 0, 0, [PI / 2, 0, 0]);
    rb.build(grp, { cast: true, receive: false });
  };
  let take;
  let takePack;
  let webF;   // 前のリールから歯車まで、まっすぐ張ったフィルム
  let webT;   // 歯車から、うしろのリールまで
  let ribbon;
  let eye;
  let beam;
  {
    const R = new Bag();
    const J = TT;
    // 台：四本脚、下に棚。棚には空き缶が二つ
    R.put(M.oak, rboxG(0.166, 0.01, 0.094, 0.003), 0, TT - 0.005, 0);
    R.put(M.walnut, rboxG(0.15, 0.014, 0.078, 0.002), 0, TT - 0.017, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      R.put(M.walnut, boxG(0.011, TT - 0.024, 0.011), sx * 0.068, (TT - 0.024) / 2 + 0.002, sz * 0.033);
      R.put(M.brass, lathe([[0, 0], [0.0066, 0], [0.0075, 0.005], [0, 0.005]], 8), sx * 0.068, 0.002, sz * 0.033);
    }
    R.put(M.oak, rboxG(0.14, 0.006, 0.07, 0.002), 0, 0.047, 0);
    const can = lathe([[0, 0], [0.03, 0], [0.0315, 0.002], [0.0315, 0.007], [0.0328, 0.008], [0.0328, 0.012], [0.031, 0.0135], [0, 0.0135]], 20);
    R.put(M.steel, can, -0.018, 0.05, 0);
    R.put(M.brass, can, -0.014, 0.0635, 0.003, [0, 0.5, 0]);
    // 映写機：台座、機械の箱、うしろのランプ室
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) R.put(M.rubber, new THREE.CylinderGeometry(0.005, 0.005, 0.004, 10), -0.005 + sx * 0.054, J + 0.002, sz * 0.02);
    R.put(M.iron, rboxG(0.13, 0.008, 0.056, 0.003), -0.005, J + 0.008, 0);
    R.put(M.navy, softBox(0.072, 0.074, 0.05, 0.01, { sx: 3, sy: 3, sz: 2 }), 0.006, J + 0.049, 0);
    R.put(M.iron, softBox(0.046, 0.08, 0.054, 0.008, { sx: 2, sy: 3, sz: 2 }), -0.052, J + 0.052, 0);
    for (let k = 0; k < 5; k++) R.put(M.brass, boxG(0.03, 0.0018, 0.0555), -0.052, J + 0.03 + k * 0.011, 0);
    R.put(M.iron, lathe([[0.011, 0], [0.013, 0.004], [0.013, 0.011], [0.0175, 0.013], [0.0155, 0.018], [0, 0.02]], 12), -0.052, J + 0.092, 0);
    // レンズ：前へ突き出した筒
    R.put(M.iron, rboxG(0.012, 0.034, 0.034, 0.003), 0.044, J + 0.058, 0);
    R.put(M.steel, lathe([[0.009, 0], [0.0125, 0.002], [0.0125, 0.012], [0.0105, 0.014], [0.0105, 0.03], [0.013, 0.033], [0.014, 0.042], [0.0115, 0.042], [0.01, 0.036]], 16), 0.044, J + 0.058, 0, [0, 0, -PI / 2]);
    R.put(M.brass, new THREE.TorusGeometry(0.0128, 0.0018, 5, 18), 0.053, J + 0.058, 0, [0, PI / 2, 0]);
    // 腕と軸
    for (const [P, bx] of [[FS, 0.024], [TS, -0.022]]) {
      R.put(M.steel, rod(v3(bx, J + 0.08, 0.02), v3(P.x, P.y, 0.02), 0.0048, 0.0036, 8));
      R.put(M.iron, new THREE.CylinderGeometry(0.0075, 0.0075, 0.012, 12), P.x, P.y, 0.021, [PI / 2, 0, 0]);
      R.put(M.steel, new THREE.CylinderGeometry(0.0027, 0.0027, 0.026, 8), P.x, P.y, 0.036, [PI / 2, 0, 0]);
      R.put(M.brass, new THREE.CylinderGeometry(0.0062, 0.0062, 0.007, 10), bx, J + 0.08, 0.022, [PI / 2, 0, 0]);
    }
    // こちら側の面：送りの歯車が上下に二つ、まんなかに窓のついた送り口、つまみ、銘板
    for (const dy of [0.074, 0.026]) {
      R.put(M.brass, new THREE.CylinderGeometry(0.0075, 0.0075, 0.009, 14), 0.014, J + dy, 0.0295, [PI / 2, 0, 0]);
      R.put(M.steel, new THREE.CylinderGeometry(0.003, 0.003, 0.011, 8), 0.029, J + dy + (dy > 0.05 ? -0.004 : 0.004), 0.03, [PI / 2, 0, 0]);
    }
    R.put(M.iron, rboxG(0.011, 0.03, 0.012, 0.003), 0.035, J + 0.05, 0.03);
    R.put(M.dark, new THREE.CylinderGeometry(0.008, 0.008, 0.006, 14), -0.012, J + 0.03, 0.028, [PI / 2, 0, 0]);
    R.put(M.brass, new THREE.CylinderGeometry(0.003, 0.003, 0.008, 8), -0.012, J + 0.03, 0.028, [PI / 2, 0, 0]);
    R.put(M.brassFlat, rboxG(0.022, 0.008, 0.0012, 0.0005), -0.01, J + 0.062, 0.0255);
    // 電源の線：うしろから床へ
    R.put(M.dark, tube([v3(-0.074, J + 0.02, 0), v3(-0.09, J + 0.012, 0), v3(-0.097, J - 0.03, -0.004), v3(-0.1, 0.05, -0.012), v3(-0.104, 0.004, -0.03), v3(-0.14, 0.003, -0.05)], 0.0017, { radial: 5, steps: 30 }));
    R.build(rig, { cast: true, receive: true });

    take = new THREE.Group();
    take.position.copy(TS);
    rig.add(take);
    reelInto(take, M.steel);
    takePack = packOn(take);
    // フィルム：前のリールから、歯車と送り口を通って、うしろのリールへ
    ribbon = add(rig, tube([v3(0.0135, J + 0.084, 0), v3(0.024, J + 0.07, 0), v3(0.0345, J + 0.05, 0), v3(0.024, J + 0.03, 0), v3(0.0135, J + 0.0165, 0), v3(0.005, J + 0.022, 0)], 0.0011, { radial: 4, steps: 50 }), filmM);
    ribbon.scale.z = 4;   // 幅のある帯に見せる
    ribbon.position.z = 0.037;
    const webG = new THREE.BoxGeometry(1, 0.0018, 0.0078);
    webF = add(rig, webG, filmM);
    webT = add(rig, webG, filmM);

    // レンズの灯りと、スクリーンへの光の筋（頂点がレンズ、底がスクリーンの四隅）
    eye = add(rig, new THREE.CircleGeometry(0.0105, 14), glow(0xd4ecff, 2.2), 0.0865, J + 0.058, 0);
    eye.rotation.y = PI / 2;
    const A = toBody(v3(0.087, J + 0.058, 0));
    const zs = zb + 0.012;
    const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => v3(x0 + sx * SW / 2, scy + sy * SHh / 2, zs));
    const pos = [];
    const uv = [];
    for (let k = 0; k < 4; k++) {
      const p = cs[k];
      const q = cs[(k + 1) % 4];
      pos.push(A.x, A.y, A.z, p.x, p.y, p.z, q.x, q.y, q.z);
      uv.push(0.5, 1, 0, 0, 1, 0);
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    bg.computeVertexNormals();
    beam = add(body, bg, beamMaterial(0xa8d8ff, 0.03));
    beam.castShadow = false;
    beam.receiveShadow = false;
    beam.frustumCulled = false;
  }

  // ── リール：一本が映画一本。まんなかに、色のついた札
  const m4 = new THREE.Matrix4();
  const o = v3();
  const d = v3();
  const a = v3();
  const b = v3();
  const reels = films.map((film, i) => {
    const grp = new THREE.Group();
    grp.rotation.order = 'YXZ';
    body.add(grp);
    reelInto(grp, i % 2 ? M.brass : M.steel);
    const pack = packOn(grp);
    const lbl = board(160, 160);
    const drawL = () => lbl.draw((gg, w) => paintLabel(gg, w, film));
    drawL();
    redraws.push(drawL);
    const lm = new THREE.MeshStandardMaterial({ map: lbl.t, roughness: 0.7 });
    add(grp, new THREE.CircleGeometry(RR * 0.44, 26), lm, 0, 0, 0.0078);   // 芯の端（0.0066）より手前。同じ高さだとちらつく
    add(grp, new THREE.CircleGeometry(RR * 0.44, 26), lm, 0, 0, -0.0078).rotation.y = PI;
    const shell = add(grp, new THREE.CylinderGeometry(RR, RR, 0.017, 18).rotateX(PI / 2), M.dark);
    shell.visible = false;
    station(hit(shell, 'film', i, look, 1));
    const mounted = i === 0;   // はじめは一本目が掛かっている
    // st：in = 棚の中、out = 棚の上に出ている、held = 手で持っている、on = 映写機に掛かっている
    const c = { grp, shell, pack, w: 0, rew: false, st: mounted ? 'on' : 'in', q: 0, f: mounted ? 1 : 0, free: mounted ? SPIN.clone() : SLOT[i].clone(), hand: v3(), over: false, s: mounted ? 1 : 0, spin: 0, pop: 0 };
    shell.userData.grab = {
      can: () => inRoom() && c.st !== 'in',
      start() { c.st = 'held'; c.over = false; c.hand.copy(grp.position); c.free.copy(grp.position); sfx('sleeve'); },
      move(ray) {
        // 棚の上から映写機へ向かうほど、映写機の奥行きへ寄っていく。軸の近くまで来ると、吸いつく
        m4.copy(body.matrixWorld).invert();
        o.copy(ray.origin).applyMatrix4(m4);
        d.copy(ray.direction).transformDirection(m4);
        a.copy(REST[i]).sub(o);
        b.copy(NEAR).sub(o);
        const la = a.length();
        const lb = b.length();
        a.divideScalar(la);
        b.divideScalar(lb).sub(a);
        const s = clamp((d.dot(b) - a.dot(b)) / b.lengthSq(), 0, 1);
        c.s = s * s * (3 - 2 * s);
        // 途中は長椅子と小机の手前を通す（うしろに隠れないように）
        const FRONT = 0.33;
        const hz = REST[i].z + (FRONT - REST[i].z) * sm(s, 0, 0.2) + (NEAR.z - FRONT) * sm(s, 0.75, 1);
        c.hand.copy(o).addScaledVector(d, d.z < -0.2 ? (hz - o.z) / d.z : la + (lb - la) * c.s);
        c.hand.y = Math.max(c.hand.y, y + RR + 0.01);
        const was = c.over;
        c.over = c.hand.distanceTo(NEAR) < 0.075;
        if (c.over) { c.hand.copy(NEAR); c.s = 1; }
        if (c.over && !was) sfx('hover');
      },
      end() {
        if (c.over) {   // 軸の上で離した：掛かる。前の一本は棚へ帰る
          for (const r of reels) if (r !== c && r.st === 'on') { r.st = 'in'; r.q = 0; }
          c.st = 'on';
          return true;
        }
        for (const r of reels) if (r !== c && r.st === 'out') r.st = 'in';
        c.st = 'out';   // ほかで離した：棚の上の受けへ戻る
        c.q = 1;
        return false;
      },
    };
    return c;
  });
  // ポスターを押した：その一本が棚から出てくる。出ている一本のポスターをもう一度押すと、しまう
  const call = (i, toggle) => {
    const c = reels[i];
    if (c.st === 'in') {
      for (const r of reels) if (r.st === 'out') r.st = 'in';
      c.st = 'out';
      sfx('sleeve');
    } else if (c.st === 'out' && toggle) {
      c.st = 'in';
    }
  };
  posters.forEach((m, i) => { m.userData.poke = () => call(i, true); });

  // スクリーンと映写機は、押すとこの部屋へ寄る
  station(hit(screen, 'booth', 0, look, 1));
  wall.userData.via = screen;
  reels.forEach((c, i) => {
    c.shell.userData.via = screen;
    c.shell.userData.follow = true;
    c.shell.userData.reel = c;
    // 棚のリールをじかに押しても、出し入れできる
    c.shell.userData.tap = () => call(i, true);
  });
  const pbox = add(rig, flatG(0.17, 0.2, 0.1), M.dark, 0, TT + 0.1, 0.005);
  pbox.visible = false;
  station(hit(pbox, 'booth', 1, look, 1));

  // 公式の予告編は、このスクリーンに張り付けて映す（main.js が cinema.js を呼ぶ）
  const showing = () => (seated >= 0 && leader <= 0 && !reels[seated].rew && state.power !== false && films[seated].youtube ? films[seated] : null);
  // 目の位置 e（本体の中の座標）から、スクリーンのどれだけが見えているか（0〜1）。手前の物を箱に見立てて、点ごとに確かめる
  const back = sofa.x;
  const BOXES = [
    [back - 0.207, y + 0.07, sofa.z + 0.055, back + 0.207, y + 0.228, sofa.z + 0.12],        // 背
    [back - 0.25, y, sofa.z - 0.1, back + 0.25, y + 0.168, sofa.z + 0.104],                 // 肘と座
    [back + 0.24, y, sofa.z - 0.125, back + 0.356, y + 0.19, sofa.z - 0.01],                // 小机と飲み物
    [PXp - 0.1, y, PZp - 0.1, PXp + 0.11, y + 0.35, PZp + 0.11],                            // 映写機
    [x0 - SW / 2 - 0.13, y, zb, x0 - SW / 2 - 0.02, y + 0.6, zb + 0.045],                   // 左の幕
    [x0 + SW / 2 + 0.02, y, zb, x0 + SW / 2 + 0.13, y + 0.6, zb + 0.045],                   // 右の幕
    [x0 - SW / 2 - 0.15, y + 0.508, zb, x0 + SW / 2 + 0.15, y + 0.59, zb + 0.055],           // 上の飾り幕
    [0.33, y, 0.2, 0.51, y + 0.7, 0.34],                                                    // 縄ばしご
    [KX - KW / 2 - 0.01, y, zb, KX + KW / 2 + 0.01, y + 0.215, kz + 0.06],                  // フィルムの棚
  ];
  const EDGE = [];
  for (const u of [-0.49, -0.25, 0, 0.25, 0.49]) for (const v of [-0.48, 0, 0.48]) EDGE.push([x0 + u * SW, scy + v * SHh]);
  const sz0 = zb + 0.0095;
  const through = (b, e, px, py) => {
    let lo = 0;
    let hi = 1;
    const p = [px, py, sz0];
    const s = [e.x - px, e.y - py, e.z - sz0];
    for (let k = 0; k < 3; k++) {
      if (Math.abs(s[k]) < 1e-9) { if (p[k] < b[k] || p[k] > b[k + 3]) return false; continue; }
      let n0 = (b[k] - p[k]) / s[k];
      let n1 = (b[k + 3] - p[k]) / s[k];
      if (n0 > n1) [n0, n1] = [n1, n0];
      lo = Math.max(lo, n0);
      hi = Math.min(hi, n1);
      if (lo > hi) return false;
    }
    return true;
  };
  const clear = (e) => {
    if (e.z < zf) return 0;
    let n = 0;
    for (const [px, py] of EDGE) {
      const k = (zf - sz0) / (e.z - sz0);   // 部屋の口を通り抜けるところ
      const mx = px + (e.x - px) * k;
      const my = py + (e.y - py) * k;
      if (mx < IX0 || mx > IX1 || my < y || my > C[0] - 0.014) continue;
      if (!BOXES.some((b) => through(b, e, px, py))) n++;
    }
    return n / EDGE.length;
  };
  state.cinema = { screen, film: showing, size: [SW, SHh], cue: false, live: false, go: null, clear, first: () => (films[Math.max(0, seated)] || {}).youtube };
  // 部屋に寄っているとき、題名の映っているスクリーンを押すと、その場で予告編が流れる
  // 映っているあいだ、スクリーンは透かして、うしろの映像を見せる（手前の物は、ちゃんと手前に来る）
  const pane = new THREE.MeshBasicMaterial({ color: 0x000000, opacity: 0, transparent: false, blending: THREE.NoBlending, toneMapped: false });
  pane.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor = vec4(0.);'); };
  const lit0 = screen.material;
  state.cinema.hole = (v) => { screen.material = v ? pane : lit0; };
  screen.userData.tap = () => (inRoom() && showing() && state.cinema.go && !state.cinema.live ? state.cinema.go() : 'look');
  let handed = false;   // 手で掛け替えた一本（はじめから掛かっている一本は、勝手に流さない）

  if (seated >= 0) drawScreen();
  let run = 0;
  let prevSel = null;
  const pp = v3();
  // 軸 C に半径 r だけ巻いてあるフィルムへ、点 P から接線で張る（side：どちら側に接するか）
  const web = (m, C, r, px, py, side) => {
    const dx = px - C.x;
    const dy = py - C.y;
    const g = Math.atan2(dy, dx) + side * Math.acos(r / Math.hypot(dx, dy));
    const tx = C.x + r * Math.cos(g);
    const ty = C.y + r * Math.sin(g);
    m.position.set((tx + px) / 2, (ty + py) / 2, C.z);
    m.rotation.z = Math.atan2(ty - py, tx - px);
    m.scale.x = Math.hypot(tx - px, ty - py) + 0.001;
  };
  ticks.push((t, dt) => {
    if (state.sel !== prevSel) {
      prevSel = state.sel;
      const k = posters.indexOf(state.sel);
      if (k >= 0) call(k, false);
    }
    const base = lights[0];
    const pw = base.userData.k > 0 ? Math.min(1, base.intensity / base.userData.k) : 0;   // この階の電気
    reels.forEach((c, i) => {
      const g = c.grp;
      // 棚の口から出て、棚の上の受けに立つまでの道
      c.q = clamp(c.q + (c.st === 'out' ? dt / 0.9 : c.st === 'in' ? -dt / 0.7 : 0), 0, 1);
      const s1 = sm(c.q, 0, 0.4);
      const s2 = sm(c.q, 0.3, 0.8);
      const s3 = sm(c.q, 0.72, 1);
      const zFront = kz + 0.05 + RR + 0.012;
      pp.set(
        SLOT[i].x + (REST[i].x - SLOT[i].x) * s2,
        SLOT[i].y + (REST[i].y + 0.02 - SLOT[i].y) * s2 - 0.02 * s3,
        SLOT[i].z + (zFront - SLOT[i].z) * s1 + (REST[i].z - zFront) * s3,
      );
      let yaw = (PI / 2) * (1 - s2);
      let lean = -0.1 * s3;
      // 手で持っている・映写機に掛かっているあいだは、そちらの位置へ
      const freeOn = c.st === 'held' || c.st === 'on';
      c.f = clamp(c.f + (freeOn ? dt / 0.08 : -dt / 0.45), 0, 1);
      if (freeOn) c.free.lerp(c.st === 'held' ? c.hand : SPIN, 1 - Math.exp(-dt * (c.st === 'held' ? 26 : 10)));
      if (c.st === 'on') c.s += (1 - c.s) * Math.min(1, dt * 10);
      if (c.f > 0) {
        const e = c.f * c.f * (3 - 2 * c.f);
        pp.lerp(c.free, e);
        if (!freeOn) pp.y += Math.sin(PI * e) * 0.07;   // 棚へ帰るときは、弧を描く
        yaw += (PHI * c.s - yaw) * e;
        lean *= 1 - e;
      }
      g.position.copy(pp);
      const far = c.free.distanceTo(SPIN);
      if (c.st === 'on' && seated !== i && far < 0.004) {
        // はまった：小さく弾んで、回りだす
        seated = i;
        c.free.copy(SPIN);
        c.pop = 1;
        sfx('place');
        leader = 1.05;
        handed = true;
        shownN = 3;
        sfx('film');
        drawScreen();
      } else if (seated === i && c.st !== 'on') {
        seated = -1;
        leader = 0;
        drawScreen();
      }
      // 掛かっているあいだは送られて細っていき、外すと巻き戻る
      if (seated !== i) { c.w = Math.max(0, c.w - dt / 0.5); c.rew = false; }
      else if (c.rew) {
        c.w = Math.max(0, c.w - (dt / REWIND) * run);
        if (c.w === 0) { c.rew = false; leader = 1.05; shownN = 3; drawScreen(); }
      } else {
        c.w = Math.min(1, c.w + (dt / PLAY) * run);
        if (c.w === 1 && state.cinema.live) c.w = 0.999;   // 予告編を見ているあいだは、巻き戻さない
        if (c.w === 1) { c.rew = true; drawScreen(); }
      }
      const rad = wound(1 - c.w);
      c.pack.scale.set(rad, rad, 1);
      // 流れる速さは同じなので、細いほど速く回る
      if (seated === i) c.spin += dt * run * (c.rew ? -16 : 0.062 / rad);
      else c.spin = Math.atan2(Math.sin(c.spin), Math.cos(c.spin)) * Math.exp(-dt * 6);
      g.rotation.set(lean, yaw, c.spin);
      c.pop *= Math.exp(-dt * 9);
      g.scale.setScalar(1 + (c.st === 'held' ? 0.1 : 0) + Math.sin(c.pop * 6.3) * 0.07 * c.pop);
    });
    posters.forEach((m) => { m.material.emissiveIntensity = (0.07 + m.userData.hot * 0.16) * (0.3 + 0.7 * pw); });
    if (leader > 0 && pw > 0.5) {
      leader -= dt;
      const k = Math.max(1, Math.ceil(leader / 0.35));
      if (leader <= 0 || k !== shownN) { shownN = k; drawScreen(); }
      if (leader <= 0 && handed) { handed = false; state.cinema.cue = true; }
    }
    const on = seated >= 0 && pw > 0.5 ? 1 : 0;
    run += (on - run) * Math.min(1, dt * 3);
    const cur = seated >= 0 ? reels[seated] : null;
    const rew = !!cur && cur.rew;
    const rT = wound(cur ? cur.w : 0);
    takePack.scale.set(rT, rT, 1);
    take.rotation.z += dt * run * (rew ? -16 : 0.062 / rT);
    ribbon.visible = webF.visible = webT.visible = seated >= 0;
    if (cur) {
      web(webF, FS, wound(1 - cur.w), 0.0135, TT + 0.084, -1);
      web(webT, TS, rT, 0.005, TT + 0.022, 1);
    }
    eye.visible = on === 1 && !rew;   // 巻き戻すあいだは、灯りを落とす
    const lit = rew ? 0 : run;
    const sel = inRoom();
    const fl = 0.94 + 0.06 * Math.sin(t * 31) * Math.sin(t * 17.3);
    beam.material.uniforms.uK.value = (sel ? 0.05 : 0.03) * fl * lit;
    lit0.emissiveIntensity = (0.1 + (sel ? 0.58 : 0.36) * fl * lit) * pw;
  });
}
