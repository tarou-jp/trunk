// 本。押すと棚から抜け出て、閉じたまま目の前へ来る。もう一度押すと開いて、紹介が紙面に出る。さらに押すと閉じる。
//   好きな本　 ＝ 三階の寝室、寝台の上の桟（表紙を見せて並ぶ）
//   読んだ技術書 ＝ 二階の仕事部屋の本棚の、いちばん上の段（背を見せて並ぶ）
// 頁は勝手にめくれない。

import * as THREE from 'three';
import { add, mat, boxG, flatG, Bag, board, cover, fit, paint, titleWrap, F_GOTHIC } from './kit.js';
import { paintPrint, hasPrint } from './prints.js';
import { PI, v3, lathe, tube, ballG } from './parts.js';

const SERIF = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif';
const sm = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const toward = (v, goal, step) => (v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step));

const BOOK_COLORS = [['#bf4a2a', '#f6e7c4'], ['#1f5a63', '#f2d27a'], ['#e0b23c', '#2a2a36'], ['#2b3566', '#ff9a6a'], ['#2f7f78', '#f3ecdc'], ['#8f3b22', '#f6c9a0'], ['#d9d2c0', '#c8432e']];
const colorsOf = (bk, i) => bk.colors || BOOK_COLORS[i % BOOK_COLORS.length];

// ───────────────────────── 絵

// 表紙の図柄。(x, y) を左上に、幅 w・高さ h の中へ描く
function motif(g, x, y, w, h, k, col) {
  g.fillStyle = col;
  g.strokeStyle = col;
  if (k === 0) { g.beginPath(); g.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.42, 0, 6.3); g.fill(); }
  else if (k === 1) { for (let n = 0; n < 5; n++) g.fillRect(x + w * 0.06, y + h * (0.08 + n * 0.19), w * (0.88 - n * 0.15), h * 0.09); }
  else if (k === 2) { g.beginPath(); g.moveTo(x + w * 0.08, y + h * 0.94); g.lineTo(x + w / 2, y + h * 0.06); g.lineTo(x + w * 0.92, y + h * 0.94); g.fill(); }
  else { g.lineWidth = w * 0.07; g.strokeRect(x + w * 0.14, y + h * 0.1, w * 0.72, h * 0.8); }
}
function titleLines(g, title, maxW, size) {
  return titleWrap(g, title, maxW, size).lines;
}
function paintCover(g, w, h, bk, i, img) {
  const c = colorsOf(bk, i);
  if (img) { cover(g, img, 0, 0, w, h); return; }
  g.fillStyle = c[0];
  g.fillRect(0, 0, w, h);
  if (hasPrint(bk.art)) paintPrint(g, bk.art, 0, 0, w, h * 0.55, c);
  else motif(g, w * 0.22, h * 0.12, w * 0.56, h * 0.4, i % 4, c[1]);
  g.fillStyle = hasPrint(bk.art) ? '#f6ead0' : c[1];
  g.textAlign = 'center';
  const own = hasPrint(bk.art);   // 絵のある表紙は、棚のふちに隠れない高さに文字を収める
  const { lines, size } = titleWrap(g, bk.title, w * 0.86, h * 0.095, own ? 2 : 3);
  lines.forEach((t, n) => g.fillText(t, w / 2, h * (own ? 0.7 : 0.74) + (n - (lines.length - 1) / 2) * size * 1.12));
  g.globalAlpha = 0.75;
  fit(g, bk.by || '', w * 0.8, h * 0.048, F_GOTHIC, 500);
  g.fillText(bk.by || '', w / 2, h * (own ? 0.845 : 0.925));
  g.globalAlpha = 1;
  g.textAlign = 'left';
  // 布の折り目（背の近く）
  g.fillStyle = 'rgba(0,0,0,0.16)';
  g.fillRect(w * 0.035, 0, w * 0.012, h);
}
// 日本語の題名は、背に縦書き。英字のつづりと長音・括弧は横に倒す
function spineTate(g, w, h, title) {
  const parts = title.match(/[A-Za-z0-9.+#' -]+|[^]/g);
  const lay = (s) => {
    g.font = `900 ${s}px ${F_GOTHIC}`;
    return parts.map((p) => (/[A-Za-z0-9]/.test(p) ? g.measureText(p).width + s * 0.16 : p === '・' ? s * 0.6 : s * 1.04));
  };
  let s = w * 0.62;
  let ls = lay(s);
  const sum = () => ls.reduce((a, b) => a + b, 0);
  while (sum() > h * 0.8 && s > 8) { s *= 0.97; ls = lay(s); }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let y = h * 0.5 - sum() / 2;
  parts.forEach((p, n) => {
    g.save();
    g.translate(w / 2, y + ls[n] / 2);
    if (/[A-Za-z0-9ー（）「」〜]/.test(p)) g.rotate(Math.PI / 2);
    g.fillText(p, 0, 0);
    g.restore();
    y += ls[n];
  });
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
}
function paintSpine(g, w, h, bk, i) {
  const c = colorsOf(bk, i);
  g.fillStyle = c[0];
  g.fillRect(0, 0, w, h);
  g.fillStyle = c[1];
  g.fillRect(0, h * 0.055, w, h * 0.012);
  g.fillRect(0, h * 0.075, w, h * 0.004);
  g.fillRect(0, h * 0.93, w, h * 0.012);
  if (/[ぁ-んァ-ヶ一-龠]/.test(bk.title)) { spineTate(g, w, h, bk.title); return; }
  g.save();
  g.translate(w / 2, h / 2);
  g.rotate(Math.PI / 2);
  g.textAlign = 'center';
  fit(g, bk.title, h * 0.76, w * 0.56, F_GOTHIC, 900);
  g.fillText(bk.title, 0, w * 0.03);
  g.restore();
  g.textAlign = 'left';
}

// 文を幅に合わせて折る。英単語は途中で切らず、行の頭に句読点を置かない
function wrap(g, text, maxW) {
  const lines = [];
  for (const para of String(text).split('\n')) {
    const tokens = para.match(/[A-Za-z0-9'’\-.,:;!?()#+/]+\s*|\s+|[^]/g) || [];
    let line = '';
    for (const tk of tokens) {
      if (line && g.measureText(line + tk).width > maxW && !'、。，．）」』！？ー'.includes(tk)) {
        lines.push(line.trimEnd());
        line = tk.trimStart();
      } else line += tk;
    }
    lines.push(line);
  }
  return lines;
}
function paperBase(g, w, h, left) {
  g.fillStyle = '#f5edd9';
  g.fillRect(0, 0, w, h);
  // のどの影と、小口のわずかな陰り
  const gut = g.createLinearGradient(left ? w : 0, 0, left ? w * 0.72 : w * 0.28, 0);
  gut.addColorStop(0, 'rgba(70,46,22,0.42)');
  gut.addColorStop(0.3, 'rgba(70,46,22,0.12)');
  gut.addColorStop(1, 'rgba(70,46,22,0)');
  g.fillStyle = gut;
  g.fillRect(0, 0, w, h);
  const edge = g.createLinearGradient(left ? 0 : w, 0, left ? w * 0.06 : w * 0.94, 0);
  edge.addColorStop(0, 'rgba(70,46,22,0.16)');
  edge.addColorStop(1, 'rgba(70,46,22,0)');
  g.fillStyle = edge;
  g.fillRect(0, 0, w, h);
}
// 縦長の画面（スマホ）：本が小さく映るので、扉絵は省き、あらすじを左右の頁に大きな字で流す
const narrow = () => innerHeight > innerWidth;
const NL = 9;    // 左の頁に入る行数（上に題名がある）
const NR = 11;
function storyBig(g, w, h, bk, right) {
  const x = w * (right ? 0.15 : 0.11);
  const mw = w * 0.74;
  let size = h * 0.06;
  let lines;
  for (;;) {
    g.font = `500 ${size}px ${SERIF}`;
    lines = wrap(g, bk.story, mw);
    if (lines.length <= NL + NR || size < h * 0.034) break;
    size *= 0.96;
  }
  g.fillStyle = '#241b12';
  g.textAlign = 'left';
  (right ? lines.slice(NL) : lines.slice(0, NL)).forEach((t, n) => g.fillText(t, x, h * (right ? 0.13 : 0.3) + n * h * 0.075));
}
// 左の頁：扉絵
function paintLeft(g, w, h, bk, i) {
  const c = colorsOf(bk, i);
  paperBase(g, w, h, true);
  if (bk.story && narrow()) {
    g.fillStyle = '#2a2018';
    g.textAlign = 'left';
    fit(g, bk.title, w * 0.74, h * 0.062, SERIF, 700);
    g.fillText(bk.title, w * 0.11, h * 0.13);
    g.fillStyle = '#5b4a38';
    g.font = `500 ${h * 0.036}px ${SERIF}`;
    g.fillText([bk.by, bk.year].filter(Boolean).join('　'), w * 0.11, h * 0.195, w * 0.74);
    storyBig(g, w, h, bk, false);
    return;
  }
  const fx = w * 0.15;
  const fy = h * 0.14;
  const fw = w * 0.66;
  const fh = h * 0.52;
  g.fillStyle = c[0];
  g.fillRect(fx, fy, fw, fh);
  if (hasPrint(bk.art)) paintPrint(g, bk.art, fx, fy, fw, fh, c);
  else motif(g, fx + fw * 0.2, fy + fh * 0.2, fw * 0.6, fh * 0.6, i % 4, c[1]);
  g.strokeStyle = 'rgba(40,28,16,0.55)';
  g.lineWidth = 2;
  g.strokeRect(fx - 12, fy - 12, fw + 24, fh + 24);
  g.fillStyle = '#3a2c1e';
  g.textAlign = 'center';
  g.font = `500 ${h * 0.03}px ${SERIF}`;
  if (bk.story) {   // あらすじの本：題名と書いた人は、絵の下に
    const t = titleWrap(g, bk.title, w * 0.74, h * 0.05, 2);
    t.lines.forEach((ln, n) => g.fillText(ln, fx + fw / 2, fy + fh + h * (0.09 + n * 0.058)));
    g.font = `500 ${h * 0.028}px ${SERIF}`;
    g.fillText([bk.by, bk.year].filter(Boolean).join('　'), fx + fw / 2, fy + fh + h * (0.09 + t.lines.length * 0.058));
  } else if (bk.year) g.fillText(String(bk.year), fx + fw / 2, fy + fh + h * 0.075);
  g.globalAlpha = 0.5;
  g.font = `500 ${h * 0.022}px ${SERIF}`;
  g.fillText(String(2 + i * 2), w * 0.14, h * 0.945);
  g.globalAlpha = 1;
  g.textAlign = 'left';
}
// 右の頁：題名、書いた人、紹介
function paintRight(g, w, h, bk, i) {
  const c = colorsOf(bk, i);
  paperBase(g, w, h, false);
  const x = w * 0.2;
  const mw = w * 0.66;
  let y = h * 0.17;
  if (bk.story && narrow()) { storyBig(g, w, h, bk, true); return; }
  if (bk.story) {
    g.fillStyle = '#2f251b';
    g.font = `500 ${h * 0.034}px ${SERIF}`;
    for (const t of wrap(g, bk.story, mw).slice(0, 14)) { g.fillText(t, x, y); y += h * 0.056; }
    g.globalAlpha = 0.5;
    g.textAlign = 'right';
    g.font = `500 ${h * 0.022}px ${SERIF}`;
    g.fillText(String(3 + i * 2), w * 0.86, h * 0.945);
    g.globalAlpha = 1;
    g.textAlign = 'left';
    return;
  }
  g.fillStyle = '#2a2018';
  const size = h * 0.062;
  const lines = titleLines(g, bk.title, mw, size);
  const lh = parseFloat(g.font.match(/(\d+(\.\d+)?)px/)[1]) * 1.25;
  lines.forEach((t) => { g.fillText(t, x, y); y += lh; });
  y += h * 0.012;
  g.fillStyle = new THREE.Color(c[0]).getHSL({}).l > 0.6 ? '#8a5a2a' : c[0];
  g.fillRect(x, y - h * 0.012, w * 0.11, h * 0.006);
  y += h * 0.04;
  g.fillStyle = '#5b4a38';
  g.font = `500 ${h * 0.031}px ${SERIF}`;
  if (bk.by) { g.fillText(bk.by, x, y); y += h * 0.07; }
  g.fillStyle = '#2f251b';
  g.font = `500 ${h * 0.034}px ${SERIF}`;
  for (const t of wrap(g, bk.note || '', mw).slice(0, 11)) { g.fillText(t, x, y); y += h * 0.056; }
  g.globalAlpha = 0.5;
  g.textAlign = 'right';
  g.font = `500 ${h * 0.022}px ${SERIF}`;
  g.fillText(String(3 + i * 2), w * 0.86, h * 0.945);
  g.globalAlpha = 1;
  g.textAlign = 'left';
}
// 二つめの見開き・左：好きな一節
function paintQuote(g, w, h, bk, i) {
  const c = colorsOf(bk, i);
  paperBase(g, w, h, true);
  const ink = new THREE.Color(c[0]).getHSL({}).l > 0.6 ? '#8a5a2a' : c[0];
  g.fillStyle = ink;
  g.font = `700 ${h * 0.2}px ${SERIF}`;
  g.fillText('\u201C', w * 0.13, h * 0.3);
  g.fillStyle = '#2a2018';
  g.font = `500 ${h * 0.043}px ${SERIF}`;
  let y = h * 0.36;
  for (const t of wrap(g, bk.quote || '', w * 0.64).slice(0, 8)) { g.fillText(t, w * 0.16, y); y += h * 0.074; }
  g.fillStyle = ink;
  g.fillRect(w * 0.16, y, w * 0.11, h * 0.006);
  g.fillStyle = '#3a2c1e';
  g.globalAlpha = 0.5;
  g.textAlign = 'center';
  g.font = `500 ${h * 0.022}px ${SERIF}`;
  g.fillText(String(4 + i * 2), w * 0.14, h * 0.945);
  g.globalAlpha = 1;
  g.textAlign = 'left';
}
// 二つめの見開き・右：番号をふった覚え書き
function paintPoints(g, w, h, bk, i, pts) {
  const c = colorsOf(bk, i);
  paperBase(g, w, h, false);
  const ink = new THREE.Color(c[0]).getHSL({}).l > 0.6 ? '#8a5a2a' : c[0];
  let y = h * 0.2;
  pts.slice(0, 5).forEach((p, n) => {
    g.fillStyle = ink;
    g.font = `700 ${h * 0.05}px ${SERIF}`;
    g.fillText(String(n + 1), w * 0.2, y);
    g.fillStyle = '#2f251b';
    g.font = `500 ${h * 0.034}px ${SERIF}`;
    let yy = y - h * 0.008;
    for (const t of wrap(g, p, w * 0.54).slice(0, 3)) { g.fillText(t, w * 0.31, yy); yy += h * 0.052; }
    y = Math.max(y + h * 0.12, yy + h * 0.045);
  });
  g.fillStyle = '#3a2c1e';
  g.globalAlpha = 0.5;
  g.textAlign = 'right';
  g.font = `500 ${h * 0.022}px ${SERIF}`;
  g.fillText(String(5 + i * 2), w * 0.86, h * 0.945);
  g.globalAlpha = 1;
  g.textAlign = 'left';
}
// めくれていく紙：文字の代わりの薄い線
const linesTex = () => paint(256, 364, (g, w, h) => {
  g.fillStyle = '#f5edd9';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(60,45,30,0.3)';
  for (let n = 0; n < 17; n++) g.fillRect(w * 0.16, h * (0.13 + n * 0.045), w * (n % 6 === 5 ? 0.4 : 0.68), h * 0.011);
});

// ───────────────────────── 置く

export function buildBooks(ctx) {
  const { body, B, M, ticks, redraws, sheet, loadImg, anchor, hit, state, content, audio } = ctx;
  const { zb, F } = ctx.dims;
  const sfx = (name, delay) => audio && audio.sfx(name, delay);
  const fav = (content.books || []).slice(0, 5);
  const tech = (content.tech || []).slice(0, 6);

  // ── 開いた本の中身。一度に開くのは一冊なので、紙面とめくれる紙は全部の本で使い回す
  const PW = 640;
  const PH = 912;
  const pageL = board(PW, PH);
  const pageR = board(PW, PH);
  const pageM = (t) => new THREE.MeshStandardMaterial({ map: t, color: 0x6a6a6a, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.62, roughness: 0.9 });
  const unit = new THREE.PlaneGeometry(1, 1);
  const sheetL = new THREE.Mesh(unit, pageM(pageL.t));
  const sheetR = new THREE.Mesh(unit, pageM(pageR.t));
  const lt = linesTex();
  const flipM = new THREE.MeshStandardMaterial({ map: lt, color: 0x777777, emissive: 0xffffff, emissiveMap: lt, emissiveIntensity: 0.55, roughness: 0.9, side: THREE.DoubleSide });
  const SEG = 12;
  const flips = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, SEG, 1), flipM);
    m.visible = false;
    m.frustumCulled = false;
    return m;
  });
  // 紙を一枚、のどを軸に th だけめくった形にする（0 = 右に寝ている、π = 左に寝ている）。端が先に行き、のど側が遅れてしなる
  function bendPage(m, th, d, h) {
    const p = m.geometry.attributes.position;
    let x = 0;
    let z = 0;
    for (let j = 0; j <= SEG; j++) {
      const u = j / SEG;
      const a = Math.max(0, th - 0.95 * Math.sin(th) * (1 - u));
      if (j) { x += (d / SEG) * Math.cos(a); z += (d / SEG) * Math.sin(a); }
      p.setXYZ(j, x, h / 2, z);
      p.setXYZ(j + SEG + 1, x, -h / 2, z);
    }
    p.needsUpdate = true;
    m.geometry.computeVertexNormals();
  }
  // 手でめくる一枚：表にいまの右頁、裏に次の左頁。同じ形を表裏二枚で描く
  const flipA = board(PW, PH);
  const flipB = board(PW, PH);
  flipB.t.wrapS = THREE.RepeatWrapping;
  flipB.t.repeat.x = -1;
  flipB.t.offset.x = 1;
  const turnG = new THREE.PlaneGeometry(1, 1, SEG, 1);
  const turnF = new THREE.Mesh(turnG, pageM(flipA.t));
  const turnB = new THREE.Mesh(turnG, pageM(flipB.t));
  turnB.material.side = THREE.BackSide;
  for (const m of [turnF, turnB]) { m.visible = false; m.frustumCulled = false; }
  const TH0 = 0.14;
  const TH1 = PI - 0.14;
  const lray = new THREE.Ray();
  const linv = new THREE.Matrix4();
  const lpt = new THREE.Vector3();
  let open = null;   // いま紙面を貸している本

  // 棚ぜんたい：本のうしろに置いた、見えない板。押すと棚へ寄る
  const shelfHit = (i, w, h, x, y, z, fit, at) => {
    const m = add(body, flatG(w, h, 0.002), M.dark, x, y, z);
    m.visible = false;
    hit(m, 'shelf', i, at, 0.5);
    m.userData.fit = fit;
    m.userData.nocard = true;
    return m;
  };

  function makeBook(bk, i, type, { x, y, z, w, h, d, faceOut = false, read, pip }) {
    const c = colorsOf(bk, i);
    const t2 = w / 2;
    const cb = 0.0012;
    const g = new THREE.Group();
    body.add(g);
    const coverM = mat(c[0], { roughness: 0.78 });
    const half = (side) => {
      const grp = new THREE.Group();
      g.add(grp);
      const bag = new Bag();
      bag.put(coverM, boxG(d + 0.0015, h + 0.003, cb), side * (d / 2 + 0.00075), 0, -t2 + cb / 2);
      const pt = t2 - cb - 0.0003;
      bag.put(M.paper, flatG(d - 0.001, h - 0.001, pt), side * (d - 0.001) / 2, 0, -0.0003 - pt / 2);
      bag.build(grp, { cast: true, receive: true });
      return grp;
    };
    const Rh = half(1);
    const Lh = half(-1);
    // 表紙の絵（閉じているとき、こちらを向く面）
    const cbd = board(256, 364);
    let img = null;
    const drawC = () => cbd.draw((gg, ww, hh) => paintCover(gg, ww, hh, bk, i, img));
    drawC();
    redraws.push(drawC);
    loadImg(bk.cover, (im) => { img = im; drawC(); });
    const face = sheet(cbd.t, d + 0.0015, h + 0.003, { roughness: 0.6, emissive: 0xffffff, emissiveMap: cbd.t, emissiveIntensity: 0.1 });
    face.position.set(-(d / 2 + 0.00075), 0, -t2 - 0.0002);
    face.rotation.y = PI;
    Lh.add(face);
    // 背
    const sp = new THREE.Group();
    sp.position.set(0, 0, -t2);
    g.add(sp);
    add(sp, boxG(cb, h + 0.003, w), coverM, -cb / 2, 0, t2).castShadow = true;
    const sbd = board(Math.round((728 * w) / (h + 0.003)), 728);   // 背の縦横の比に合わせる
    const drawS = () => sbd.draw((gg, ww, hh) => paintSpine(gg, ww, hh, bk, i));
    drawS();
    redraws.push(drawS);
    const spine = sheet(sbd.t, w, h + 0.003, { roughness: 0.6, emissive: 0xffffff, emissiveMap: sbd.t, emissiveIntensity: 0.1 });
    spine.position.set(-cb - 0.0002, 0, t2);
    spine.rotation.y = -PI / 2;
    sp.add(spine);
    // 押すところ（閉じた本の箱。開いたら見開きぶんに広げる）
    const box = add(g, flatG(d, h, w), coverM, d / 2, 0, 0);
    box.visible = false;
    hit(box, type, i, read.look, read.dist);
    box.userData.via = read.shelf;   // まず棚へ寄ってから選ぶ
    box.userData.pip = pip;
    box.userData.pipAt = anchor(body, x + (faceOut ? d / 2 : 0), y, z + (faceOut ? 0.01 : 0));
    box.userData.quiet = true;   // 紹介は開いた中に書いてあるので、カードは出さない

    const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(faceOut ? -0.13 : 0, faceOut ? 0 : PI / 2, 0));
    const q1 = new THREE.Quaternion();
    const e1 = new THREE.Euler();
    const p0 = v3(x, y, z);
    const out = faceOut ? v3(0, 0.016, 0.03) : v3(0, 0.003, d + 0.012);
    let k = 0;          // 棚から目の前まで
    let co = 0;         // 開きぐあい
    let wantOpen = false;
    let riffle = -1;   // めくりはじめてからの秒
    let wasC = 0;
    // 見開き。二つめは、好きな一節と覚え書き（どちらも書かれていなければ、一つだけ）
    const pts = (bk.points || []).filter(Boolean);
    const spreads = [{ L: (gg, ww, hh) => paintLeft(gg, ww, hh, bk, i), R: (gg, ww, hh) => paintRight(gg, ww, hh, bk, i) }];
    if (bk.quote || pts.length) spreads.push({ L: (gg, ww, hh) => paintQuote(gg, ww, hh, bk, i), R: (gg, ww, hh) => paintPoints(gg, ww, hh, bk, i, pts) });
    let page = 0;
    let turn = null;   // { dir, to, th, hold, goal }。th：0.14 = 右に寝ている、π−0.14 = 左に寝ている
    const begin = (dir, to = page + dir) => {
      if (turn || k < 1 || open !== g || to < 0 || to >= spreads.length) return false;
      turn = { dir, to, th: dir > 0 ? TH0 : TH1, hold: false, goal: dir > 0 ? TH1 : TH0 };
      if (dir > 0) { flipA.draw(spreads[page].R); flipB.draw(spreads[to].L); pageR.draw(spreads[to].R); }
      else { flipB.draw(spreads[page].L); flipA.draw(spreads[to].R); pageL.draw(spreads[to].L); }
      riffle = 99;
      for (const f of flips) f.visible = false;
      sfx('page');
      return true;
    };
    const land = () => {
      const left = turn.th > PI / 2;
      if (turn.dir > 0) { if (left) { page = turn.to; pageL.draw(spreads[page].L); } else pageR.draw(spreads[page].R); }
      else if (left) pageL.draw(spreads[page].L);
      else { page = turn.to; pageR.draw(spreads[page].R); }
      turn = null;
      turnF.visible = turnB.visible = false;
    };
    // 指の下の、紙面の上の位置（のどが 0、右が +）
    const localX = (ray) => {
      linv.copy(g.matrixWorld).invert();
      lray.copy(ray).applyMatrix4(linv);
      const q = -lray.origin.z / lray.direction.z;
      return q > 0 ? lray.origin.x + lray.direction.x * q : null;
    };
    // 押す：右の頁なら先へ、左の頁なら前へ。最後の頁の先は、はじめへ戻る
    box.userData.poke = () => {
      if (k < 1) return;
      wantOpen = !wantOpen;
    };
    // つまむ：頁の端を持って、好きなところまでめくる。半分を越えて離せば、めくれる
    box.userData.grab = {
      can: () => false,   // 頁はめくらない
      start(ray) {
        const x = localX(ray);
        if (turn || x === null) return;
        if (begin(x < 0 ? -1 : 1)) turn.hold = true;
      },
      move(ray) {
        const x = localX(ray);
        if (!turn || !turn.hold || x === null) return;
        turn.th = Math.min(TH1, Math.max(TH0, Math.acos(Math.min(1, Math.max(-1, x / (d - 0.002))))));
      },
      end() {
        if (!turn || !turn.hold) return;
        turn.hold = false;
        turn.goal = turn.th > PI / 2 ? TH1 : TH0;
      },
    };

    const place = (t, dt) => {
      const on = state.sel === box;
      if (!on) wantOpen = false;
      const was = k;
      // 帰るときは、先に閉じてから棚へ戻る
      co = toward(co, on && wantOpen && k === 1 ? 1 : 0, dt / (on && wantOpen ? 0.65 : 0.4));
      if (on || co < 0.3) k = toward(k, on ? 1 : 0, dt / (on ? 1.0 : 0.8));
      const hot = on ? 0 : box.userData.hot;
      if (k === 0 && was === 0 && co === 0 && hot < 0.002 && place.rest) return;
      place.rest = k === 0 && co === 0 && hot < 0.002;
      if (was === 0 && k > 0) sfx('bookOut');

      const a = sm(k, 0, 0.32);
      const b = sm(k, 0.2, 1);
      const cOpen = sm(co, 0, 1);
      if (wasC < 0.12 && cOpen >= 0.12) sfx('bookOpen');
      if (wasC > 0.45 && cOpen <= 0.45) sfx('bookClose');
      wasC = cOpen;

      // 紙面を借りる・返す
      if (cOpen > 0 && open !== g) {
        open = g;
        page = 0;
        turn = null;
        pageL.draw(spreads[0].L);
        pageR.draw(spreads[0].R);
        sheetL.scale.set(d - 0.001, h - 0.001, 1);
        sheetR.scale.set(d - 0.001, h - 0.001, 1);
        sheetL.position.set(-(d - 0.001) / 2, 0, -0.0001);
        sheetR.position.set((d - 0.001) / 2, 0, -0.0001);
        Lh.add(sheetL);
        Rh.add(sheetR);
        for (const f of flips) g.add(f);
        g.add(turnF, turnB);
        turnF.visible = turnB.visible = false;
      }
      const mine = open === g;
      if (mine) { sheetL.visible = sheetR.visible = cOpen > 0.01; }
      if (mine && cOpen === 0) { open = null; for (const f of flips) f.visible = false; }
      if (mine && turn && !on) land();
      // 手でめくっている一枚
      if (mine && turn) {
        if (!turn.hold) turn.th = toward(turn.th, turn.goal, dt * 4.6);
        bendPage(turnF, turn.th, d - 0.002, h - 0.002);
        turnF.position.z = turnB.position.z = 0.0004;
        turnF.visible = turnB.visible = true;
        if (!turn.hold && turn.th === turn.goal) land();
      }

      // 姿勢：棚 → 少し引き出す → 目の前へ → 開く
      const sc = 1 + (read.scale - 1) * b;
      const s = sc * (1 - cOpen) * (d / 2);          // 閉じているあいだは、本のまんなかを画面のまんなかへ
      const bob = on ? Math.sin(t * 1.3) * 0.004 * b : 0;
      g.position.set(
        p0.x + out.x * (a + hot * 0.5) + (read.pos.x - s - p0.x) * b,
        p0.y + out.y * (a + hot * 0.5) + (read.pos.y + bob - p0.y) * b,
        p0.z + out.z * (a * (1 - b) + hot * 0.4) + (read.pos.z - p0.z) * b + Math.sin(PI * b) * 0.05,
      );
      e1.set(-0.1 + Math.sin(t * 0.9) * 0.02 * b, Math.sin(t * 0.7) * 0.03 * b, 0);
      g.quaternion.copy(q0).slerp(q1.setFromEuler(e1), b);
      g.scale.setScalar(sc);
      const phi = PI - cOpen * (PI - 0.14);
      Lh.rotation.y = phi;
      Rh.rotation.y = -0.14 * cOpen;
      sp.rotation.y = -(PI - phi) / 2;
      sp.position.z = -t2 - 0.0014 * cOpen;
      box.scale.x = cOpen > 0.5 ? 2 : 1;
      box.position.x = cOpen > 0.5 ? 0 : d / 2;
      // 手前に出た本は部屋の灯りで白く飛ぶので、絵そのものの色で見せる
      for (const m of [face.material, spine.material]) { m.color.setScalar(1 - 0.8 * b); m.emissiveIntensity = 0.1 + 0.7 * b; }

      // ぱらぱら
      if (mine && riffle >= 0) {
        if (riffle === 0) sfx('page');
        const before = riffle;
        riffle += dt;
        flips.forEach((f, n) => {
          const at = n * 0.17;
          if (n && before < at && riffle >= at) sfx('page');
          const u = (riffle - at) / 0.62;
          f.visible = u > 0 && u < 1;
          if (!f.visible) return;
          const th = 0.14 + (PI - 0.28) * (u * u * (3 - 2 * u));
          bendPage(f, th, d - 0.002, h - 0.002);
          f.position.z = 0.0003 + n * 0.0001;
        });
        if (riffle > 1.2) riffle = 99;
      }
    };
    ticks.push(place);
    place(0, 0);
    return box;
  }

  // ── 好きな本：寝台の上の桟に、表紙を見せて並べる
  {
    const y = F[2] + 0.365;
    const z = zb + 0.026;
    const n = Math.max(3, fav.length);
    const len = n * 0.079 + 0.03;
    const mid = -0.673 + len / 2;
    B.put(M.walnut, boxG(len, 0.01, 0.05), mid, y - 0.005, z);
    B.put(M.walnut, boxG(len, 0.014, 0.005), mid, y + 0.002, z + 0.0225);
    for (const s of [-1, 1]) {
      const bx = mid + s * (len / 2 - 0.05);
      B.put(M.brass, tube([v3(bx, y - 0.01, z + 0.018), v3(bx, y - 0.04, z + 0.004), v3(bx, y - 0.05, zb + 0.004)], 0.003, { radial: 5 }));
    }
    const read = { pos: v3(-0.4, F[2] + 0.35, zb + 0.36), scale: 2.3, dist: 0.4 };
    read.look = anchor(body, read.pos.x, read.pos.y, read.pos.z, 0, 0.05);
    read.shelf = shelfHit(0, len + 0.02, 0.2, mid, y + 0.06, zb + 0.004, [len + 0.05, 0.2], anchor(body, mid, y + 0.045, z, 0, 0.05));
    fav.forEach((bk, i) => {
      const h = 0.094;
      const d = 0.066;
      makeBook(bk, i, 'book', { x: -0.61 + i * 0.079 - d / 2, y: y + h / 2 + 0.001, z: z - 0.002, w: 0.013, h, d, faceOut: true, read, pip: i === 0 });
    });
  }

  // ── 読んだ技術書：仕事部屋の本棚の、いちばん上の段
  {
    const bx = 0.1;
    const y = F[1] + 0.012 + 3 * 0.116;
    const front = zb + 0.136;
    const read = { pos: v3(0.07, F[1] + 0.34, zb + 0.44), scale: 2.3, dist: 0.4 };
    read.look = anchor(body, read.pos.x, read.pos.y, read.pos.z, 0, 0.05);
    read.shelf = shelfHit(1, 0.34, 0.48, bx, F[1] + 0.245, front - 0.072, [0.42, 0.28], anchor(body, bx, F[1] + 0.365, front, 0, 0.05));
    let x = bx - 0.146;
    tech.forEach((bk, i) => {
      const w = 0.028 + ((i * 2) % 3) * 0.002;
      const h = 0.094 + ((i * 2) % 3) * 0.0015;
      makeBook(bk, i, 'tech', { x: x + w / 2, y: y + h / 2 + 0.001, z: front - ((i * 5) % 3) * 0.003, w, h, d: 0.066, read, pip: i === 0 });
      x += w + 0.0022;
    });
  }
}
