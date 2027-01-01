// 宇宙を漂って旅をする、エンジニアのトランク。開けると、中に小さな工房がまるごと入っている。
//   旅　　　　　＝ 背中に貼られたステッカー
//   映画　　　　＝ 一階のシアタールーム。ポスターを押すとスクリーンに掛かる
//   作品　　　　＝ 二階の仕事部屋に並んだ発明品。本棚には読んだ技術書
//   音楽と本　　＝ 三階の寝室。レコードは鳴らせて、寝台の上の棚に好きな本
//   プロフィール ＝ ふたのポケットのパスポート
//   連絡先　　　＝ 横の取っ手に下げた荷札
// このファイルは殻・金具・外まわり。部屋は rooms.js、ふたの裏は lid.js、屋根と下は rig.js。

import * as THREE from 'three';
import {
  mat, add, boxG, flatG, rboxG, paint, board, tile, mulberry,
  glowSprite, glowTexture, Bag, noiseCanvas, normalFrom, F_GOTHIC,
} from './kit.js';
import { paintTravel, TRAVEL } from './stickers.js';
import { woodTex, paintDeco, paintTag, paintLining } from './art.js';
import { PI, v3, Q, lathe, rrShape, extrude, plate, tube, ballG, sagPoints } from './parts.js';
import { buildRooms } from './rooms.js';
import { buildLid } from './lid.js';
import { buildRig } from './rig.js';
import { buildMedia } from './media.js';
import { buildDecor } from './decor.js';
import { buildLights } from './light.js';
import { buildShaft, HATCH, TRAP } from './shaft.js';
import { buildMan } from './man.js';
import { buildTheater } from './theater.js';

export const W = 1.5;      // 幅
export const HT = 2.1;     // 高さ
export const BD = 0.8;     // 本体の奥行き
export const DD = 0.32;    // ふたの奥行き
const SH = 0.045;          // 殻の厚み
const OPEN = 2.42;         // ふたの開き（約 139°）
const AX = [v3(1, 0, 0), v3(0, 1, 0), v3(0, 0, 1)];

// step：組み立ての区切りごとに呼ばれる（読み込み中の画面が、そこで進む）
export async function buildTrunk(scene, content, { lite = false, audio = null, step = async () => {} } = {}) {
  Q.k = lite ? 0.7 : 1;
  const root = new THREE.Group();
  const body = new THREE.Group();
  const door = new THREE.Group();
  // ふたの軸は、閉じた境目のすぐ外。蝶番の筒がここに来るので、開けても閉じても境目のまんなかに見える
  const HP = 0.017;
  const hinge = new THREE.Group();
  hinge.position.set(-W / 2 - HP, 0, BD / 2);
  door.position.x = HP;
  hinge.add(door);
  root.add(body, hinge);
  const ZC = DD / 2;   // 閉じたときの、奥行きのまんなか（本体とふたを合わせて）
  scene.add(root);

  const hits = [];
  const blockers = [];
  const ticks = [];
  const redraws = [];
  const state = { sel: null, opened: 0, want: 0, k: 0, playing: false, power: true, pw: 1 };   // want: 開けたいか、k: 開き具合の進み
  const B = new Bag();   // 本体
  const D = new Bag();   // ふた
  const rivets = new Map([[body, []], [door, []]]);
  const stitches = new Map([[body, []], [door, []]]);

  const withUV = (m, size) => { m.userData.uv = size; return m; };
  const V2 = (a) => new THREE.Vector2(a, a);
  const grain = (seed, k) => tile(normalFrom(noiseCanvas(128, seed, 5), k), 1, 1);
  const patina = tile(new THREE.CanvasTexture(noiseCanvas(128, 12, 4)), 1, 1);
  const leatherN = grain(7, 2.6);
  // 継ぎ目のない木目
  const grainTex = (base, seed) => tile(paint(256, 256, (g, w, h) => {
    const r = mulberry(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 70; k++) {
      const x = r() * w;
      const b = (r() - 0.5) * 14;
      g.strokeStyle = r() < 0.7 ? `rgba(30,14,4,${0.05 + r() * 0.14})` : `rgba(255,230,190,${0.04 + r() * 0.08})`;
      g.lineWidth = 0.6 + r() * 1.8;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + b, h * 0.33, x - b, h * 0.66, x, h);
      g.stroke();
    }
  }), 1, 1);
  const M = {
    skin: withUV(mat(0x1c4a47, { roughness: 0.86, normalMap: grain(4, 3), normalScale: V2(0.45) }), 0.24),
    leather: withUV(mat(0xa2683a, { roughness: 0.5, normalMap: leatherN, normalScale: V2(0.3) }), 0.1),
    leatherD: withUV(mat(0x54341d, { roughness: 0.58, normalMap: leatherN, normalScale: V2(0.3) }), 0.1),
    brass: withUV(mat(0xdcab4c, { metalness: 1, roughness: 0.62, roughnessMap: patina }), 0.17),
    brassFlat: mat(0xd2a148, { metalness: 1, roughness: 0.82 }),   // 平たい板は、光をまともに返しすぎないように
    copper: mat(0xc9743a, { metalness: 1, roughness: 0.32 }),
    steel: mat(0xb9bec6, { metalness: 0.95, roughness: 0.34 }),
    iron: mat(0x24272c, { metalness: 0.65, roughness: 0.45 }),
    wood: withUV(mat(0xffffff, { map: tile(woodTex(0xb58352, 6, 3), 1, 1), roughness: 0.6, envMapIntensity: 0.3, normalMap: grain(15, 1.4), normalScale: V2(0.22) }), 0.42),
    oak: withUV(mat(0xffffff, { map: grainTex('#b9854f', 11), roughness: 0.58 }), 0.16),
    walnut: withUV(mat(0xffffff, { map: grainTex('#6b4429', 17), roughness: 0.55 }), 0.16),
    woodD: mat(0x5f4028, { roughness: 0.7 }),
    cream: mat(0xeadfc6, { roughness: 0.9 }),
    paper: mat(0xf3ecdb, { roughness: 0.85 }),
    linen: withUV(mat(0xbfa678, { roughness: 0.95, normalMap: grain(21, 4), normalScale: V2(0.5) }), 0.07),
    white: mat(0xf2efe8, { roughness: 0.55 }),
    red: mat(0xb8472c, { roughness: 0.5 }),
    rust: mat(0xc8633a, { roughness: 0.85 }),
    navy: mat(0x1c2a4e, { roughness: 0.7 }),
    teal: mat(0x2f7f78, { roughness: 0.6 }),
    mustard: mat(0xcf9b3a, { roughness: 0.7 }),
    green: mat(0x3d8c74, { roughness: 0.8 }),
    greenD: mat(0x24614f, { roughness: 0.8 }),
    leaf: mat(0x4f9d55, { roughness: 0.85, side: THREE.DoubleSide }),
    leafD: mat(0x2f6f3f, { roughness: 0.85, side: THREE.DoubleSide }),
    terra: mat(0xb5613c, { roughness: 0.8 }),
    dark: mat(0x15171c, { roughness: 0.5 }),
    rubber: mat(0x1b1c20, { roughness: 0.9 }),
    rope: mat(0xc7ae84, { roughness: 0.9 }),
    kraft: mat(0xd9c59a, { roughness: 0.9 }),
    glass: mat(0xcfe6f2, { roughness: 0.08, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false }),
    thread: mat(0xe9dcb8, { roughness: 0.9 }),
  };
  const WARM = 0xffc680;

  // 布：織り目の凹凸と、斜めから見たときに縁が明るくなる毛羽。毛布、ソファ、カーテン、じゅうたんに
  const weave = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, 64, 64);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const over = (i + j) % 2 === 0;
      const gr = over ? g.createLinearGradient(i * 8, 0, i * 8 + 8, 0) : g.createLinearGradient(0, j * 8, 0, j * 8 + 8);
      gr.addColorStop(0, '#222');
      gr.addColorStop(0.5, over ? '#fff' : '#aaa');
      gr.addColorStop(1, '#222');
      g.fillStyle = gr;
      g.fillRect(i * 8, j * 8, 8, 8);
    }
    return tile(normalFrom(c, 2.2), 1, 1);
  })();
  const cloth = (hex, o = {}) => {
    const { size = 0.03, sheen = 0.9, bump = 0.55, ...rest } = o;
    const c = new THREE.Color(hex);
    const m = new THREE.MeshPhysicalMaterial({
      color: hex, roughness: 0.95, metalness: 0, normalMap: weave, normalScale: V2(bump),
      sheen, sheenRoughness: 0.55, sheenColor: c.clone().lerp(new THREE.Color(0xffffff), 0.3), envMapIntensity: 0.3, ...rest,
    });
    return withUV(m, size);
  };
  const CL = {
    rust: cloth(0xc8633a), mustard: cloth(0xcf9b3a), cream: cloth(0xeadfc6, { sheen: 0.5 }), white: cloth(0xf2efe8, { sheen: 0.4, bump: 0.35 }),
    navy: cloth(0x1c2a4e), teal: cloth(0x2f7f78),
  };

  const sfx = (name) => { if (audio) audio.sfx(name); };
  // 絵を貼った板
  const sheet = (tex, w, h, o = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, ...o }));
    m.receiveShadow = true;
    return m;
  };
  // 写真：部屋の暗い照明を受けず、元の明るさと色のまま見せる。不透明度 0.5 は、仕上げの色づけ（main の FILM）に「ここは写真」と伝える目印。
  // 屋根の電池を外したときだけは、ほかと一緒に暗くなる
  const lit = { value: 1 };
  const photo = (tex, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
    m.material.onBeforeCompile = (s) => {
      s.uniforms.uLit = lit;
      s.fragmentShader = `uniform float uLit;\n${s.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor = vec4(outgoingLight * uLit, 0.5);')}`;
    };
    return m;
  };
  // 切り抜きのある絵（ステッカーなど）
  const decal = (tex, w, h, o = {}) => sheet(tex, w, h, {
    alphaTest: 0.5, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o,
  });
  const loadImg = (src, done, fail) => {
    if (!src) return;
    const img = new Image();
    if (/^https?:/.test(src)) img.crossOrigin = 'anonymous';
    img.onload = () => done(img);
    if (fail) img.onerror = fail;
    img.src = src;
  };
  // 押せる物の、正面の位置と向き（+z が見る側）
  const anchor = (parent, x, y, z, ry = 0, tilt = 0) => {
    const a = new THREE.Object3D();
    a.position.set(x, y, z);
    a.rotation.set(-tilt, ry, 0, 'YXZ');
    parent.add(a);
    return a;
  };
  const hit = (mesh, type, index, a, dist) => {
    mesh.userData = { action: { type, index }, anchor: a, dist, hot: 0 };
    hits.push(mesh);
    return mesh;
  };
  const blocker = (parent, w, h, d, x, y, z) => {
    const m = add(parent, flatG(w, h, d), M.dark, x, y, z);
    m.visible = false;
    blockers.push(m);
  };
  const halo = (parent, color, size, opacity, x, y, z) => {
    const s = glowSprite(color, size, opacity * 0.4);
    s.position.set(x, y, z);
    parent.add(s);
    return s;
  };
  // 縫い目をひと針。a = 進む向き、f = 面の向き（0:x 1:y 2:z）
  const stitchLine = (parent, a, f, from, to, fix) => {
    const list = stitches.get(parent);
    for (let t = from; t <= to; t += 0.021) {
      const p = [fix[0], fix[1], fix[2]];
      p[a] = t;
      list.push([p, a, f]);
    }
  };

  // ───────────────────────── 殻

  // 角金具の葉：角から二方向へ伸びる、先の丸い腕
  // eu, ev：角の外へ出る分。口の側は、向かいの金具と重ならないように引っこめる
  // sharp：内側の角を丸めない（すぐ脇に穴があるところ）
  const leafShape = (Lu, Lv, wd, eu, ev, sharp = false) => {
    const s = new THREE.Shape();
    s.moveTo(-eu, -ev);
    s.lineTo(Lu - 0.012, -ev);
    s.quadraticCurveTo(Lu + 0.01, wd * 0.5, Lu - 0.012, wd);
    if (sharp) s.lineTo(wd, wd);
    if (sharp) s.lineTo(wd, Lv - 0.012);
    else s.quadraticCurveTo(wd * 1.05, wd * 1.05, wd, Lv - 0.012);
    s.quadraticCurveTo(wd * 0.5, Lv + 0.01, -eu, Lv - 0.012);
    s.closePath();
    return s;
  };

  // 四角い穴を空けた板：穴のまわりを四枚で囲む
  const holed = (bag, material, xa, xb, za, zc, y, th, q) => {
    const put = (a, b, c, d) => bag.put(material, flatG(b - a, th, d - c), (a + b) / 2, y, (c + d) / 2);
    put(xa, q.x0, za, zc);
    put(q.x1, xb, za, zc);
    put(q.x0, q.x1, za, q.z0);
    put(q.x0, q.x1, q.z1, zc);
  };

  // open: +1 = z1 側が口、-1 = z0 側が口。hole = 底に空ける穴
  function shell(bag, parent, x0, x1, y0, y1, z0, z1, open, hole = null, roof = null) {
    const lo = [x0, y0, z0];
    const hi = [x1, y1, z1];
    const w = x1 - x0;
    const h = y1 - y0;
    const d = z1 - z0;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const cz = (z0 + z1) / 2;
    const zc = open > 0 ? z0 : z1;   // 閉じた面
    const zo = open > 0 ? z1 : z0;   // 口
    const sc = -open;                // 閉じた面の側（z の符号）
    const rv = rivets.get(parent);
    bag.put(M.skin, flatG(w, h, SH), cx, cy, zc + open * SH / 2);
    for (const x of [x0 + SH / 2, x1 - SH / 2]) bag.put(M.skin, flatG(SH, h, d - 0.006), x, cy, cz - open * 0.003);   // 口は、革のふちの奥で止める
    for (const y of [y0 + SH / 2, y1 - SH / 2]) {
      const q = y < cy ? hole : roof;
      if (q) holed(bag, M.skin, x0 + SH, x1 - SH, z0, z1 - 0.006, y, SH, q);
      else bag.put(M.skin, flatG(w - SH * 2, SH, d - 0.006), cx, y, cz - open * 0.003);
    }
    blocker(parent, w, h, SH, cx, cy, zc + open * SH / 2);
    for (const x of [x0 + SH / 2, x1 - SH / 2]) blocker(parent, SH, h, d, x, cy, cz);
    for (const y of [y0 + SH / 2, y1 - SH / 2]) blocker(parent, w, SH, d, cx, y, cz);

    // 革の縁取り
    const E = 0.075;
    const P = 0.007;
    const o = E / 2 - P;
    // 角を包む L 字の帯（中の部屋へはみ出さない厚みにする）
    const ctr = [cx, cy, cz];
    const angle = (a, sb, sc2, len, mid) => {
      const b = (a + 1) % 3;
      const c = (a + 2) % 3;
      let u = AX[b].clone().multiplyScalar(-sb);
      let v = AX[c].clone().multiplyScalar(-sc2);
      if (u.clone().cross(v).dot(AX[a]) < 0) [u, v] = [v, u];
      const s = new THREE.Shape();
      const th = 0.032;
      const r = 0.016;
      s.moveTo(r - P, -P); s.lineTo(E - P - 0.004, -P); s.quadraticCurveTo(E - P, -P, E - P, 0.004 - P); s.lineTo(E - P, th - P); s.lineTo(th - P, th - P); s.lineTo(th - P, E - P);
      s.lineTo(0.004 - P, E - P); s.quadraticCurveTo(-P, E - P, -P, E - P - 0.004); s.lineTo(-P, r - P); s.quadraticCurveTo(-P, -P, r - P, -P);
      const g = extrude(s, len, 0.003);
      const pos = [0, 0, 0];
      pos[a] = mid;
      pos[b] = sb < 0 ? lo[b] : hi[b];
      pos[c] = sc2 < 0 ? lo[c] : hi[c];
      g.applyMatrix4(new THREE.Matrix4().makeBasis(u, v, AX[a]).setPosition(pos[0], pos[1], pos[2]));
      bag.put(M.leather, g);
    };
    for (const sy of [-1, 1]) angle(0, sy, sc, w + P * 2, ctr[0]);          // x に沿う辺（b = y, c = z）
    for (const sx of [-1, 1]) angle(1, sc, sx, h + P * 2, ctr[1]);          // y に沿う辺（b = z, c = x）
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) angle(2, sx, sy, d - 0.02, ctr[2]);   // 奥行きの辺（b = x, c = y）
    // 口のふち
    const R = 0.052;
    const ro = R / 2 - 0.004;
    for (const y of [y0 + ro, y1 - ro]) bag.put(M.leatherD, rboxG(w + 0.008, R, 0.03, 0.008), cx, y, zo - open * 0.0165);
    for (const x of [x0 + ro, x1 - ro]) bag.put(M.leatherD, rboxG(R, h + 0.008, 0.03, 0.008), x, cy, zo - open * 0.0165);

    // 真鍮の角金具：丸い角当てと、三方へ伸びる葉
    const arm = [w, h, d].map((e) => Math.min(0.19, e * 0.42));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const s = [sx, sy, sz];
      const corner = v3(sx < 0 ? x0 : x1, sy < 0 ? y0 : y1, sz < 0 ? z0 : z1);
      const closed = sz === sc;
      if (closed) bag.put(M.brassFlat, rboxG(0.06, 0.06, 0.06, 0.02), corner.x - sx * 0.014, corner.y - sy * 0.014, corner.z - sz * 0.014);   // 板の厚み（SH）の中に収め、部屋へ出さない
      else bag.put(M.brass, rboxG(0.062, 0.062, 0.05, 0.016), corner.x - sx * 0.0145, corner.y - sy * 0.0145, corner.z - sz * 0.027);   // 葉の面（0.013）より高くする。同じ高さだとちらつく
      for (const a of [0, 1, 2]) {
        if (a === 2 && !closed) continue;
        let b = (a + 1) % 3;
        let c = (a + 2) % 3;
        const n = AX[a].clone().multiplyScalar(s[a]);
        let u = AX[b].clone().multiplyScalar(-s[b]);
        let v = AX[c].clone().multiplyScalar(-s[c]);
        if (u.clone().cross(v).dot(n) < 0) { [u, v] = [v, u]; [b, c] = [c, b]; }
        const g = extrude(leafShape(arm[b], arm[c], E - 0.004, b === 2 && !closed ? -0.0015 : 0.004, c === 2 && !closed ? -0.0015 : 0.004, !!roof && a === 1 && sx > 0 && sy > 0 && closed), 0.006, 0.0018);
        const m4 = new THREE.Matrix4().makeBasis(u, v, n);
        m4.setPosition(corner.clone().addScaledVector(n, P + 0.003));
        g.applyMatrix4(m4);
        bag.put(M.brassFlat, g);
        const mid = E / 2 - 0.004;
        for (const [pu, pv] of [[arm[b] - 0.03, mid], [mid, arm[c] - 0.03], [arm[b] * 0.52, mid], [mid, arm[c] * 0.52]]) {
          const p = corner.clone().addScaledVector(u, pu).addScaledVector(v, pv).addScaledVector(n, P + 0.006);
          rv.push([p.x, p.y, p.z]);
        }
      }
    }
    // 鋲
    const run = (a, f) => {
      const from = lo[a] + arm[a] + 0.03;
      const to = hi[a] - arm[a] - 0.03;
      const n = Math.max(1, Math.round((to - from) / 0.15));
      const out = [];
      for (let i = 0; i <= n; i++) out.push(from + ((to - from) * i) / n);
      return to > from ? out.map(f) : [];
    };
    run(0, (x) => {
      for (const y of [y0 + o, y1 - o]) rv.push([x, y, zc - open * P]);
      for (const y of [y0 - P, y1 + P]) rv.push([x, y, zc + open * o]);
    });
    run(1, (y) => {
      for (const x of [x0 + o, x1 - o]) rv.push([x, y, zc - open * P]);
      for (const x of [x0 - P, x1 + P]) rv.push([x, y, zc + open * o]);
    });
    run(2, (z) => {
      for (const y of [y0 + o, y1 - o]) for (const x of [x0 - P, x1 + P]) rv.push([x, y, z]);
      for (const x of [x0 + o, x1 - o]) for (const y of [y0 - P, y1 + P]) rv.push([x, y, z]);
    });
    // 縁取りの縫い目
    for (const a of [0, 1, 2]) {
      const b = (a + 1) % 3;
      const c = (a + 2) % 3;
      for (const sb of [-1, 1]) for (const sc2 of [-1, 1]) {
        const s = [0, 0, 0];
        s[b] = sb;
        s[c] = sc2;
        if (a !== 2 && s[2] !== sc) continue;
        for (const [f, q] of [[b, c], [c, b]]) {
          const fix = [0, 0, 0];
          fix[f] = (s[f] < 0 ? lo[f] : hi[f]) + s[f] * (P + 0.0008);
          fix[q] = (s[q] < 0 ? lo[q] : hi[q]) - s[q] * 0.059;
          stitchLine(parent, a, f, lo[a] + arm[a] + 0.012, hi[a] - arm[a] - 0.012, fix);
        }
      }
    }
  }
  const ROOF = { x0: HATCH.x0, x1: HATCH.x1, z0: -BD / 2 + SH + HATCH.dz0, z1: -BD / 2 + SH + HATCH.dz1 };
  shell(B, body, -W / 2, W / 2, 0, HT, -BD / 2, BD / 2, 1, TRAP, ROOF);   // 底には縄ばしごで出入りする穴、屋根にははしごの出口
  shell(D, door, 0, W, 0, HT, 0, DD, -1);
  const P7 = 0.007;
  // 合わせ目の実（さね）：本体のふちから出た革の舌が、ふたのふちの中へ入る。閉めると、すき間が残らない
  for (const y of [0.0225, HT - 0.0225]) B.put(M.leatherD, flatG(W - 0.036, 0.013, 0.022), 0, y, BD / 2);
  for (const x of [-W / 2 + 0.0225, W / 2 - 0.0225]) B.put(M.leatherD, flatG(0.013, HT - 0.036, 0.022), x, HT / 2, BD / 2);

  // 木の当て木（両端は真鍮で留める）
  const slat = (len) => extrude(rrShape(len, 0.054, 0.012), 0.015, 0.0055);
  for (const y of [0.5, 1.85]) {
    for (const s of [-1, 1]) {
      B.put(M.walnut, slat(BD - 0.27), s * (W / 2 + 0.0075), y, 0, [0, PI / 2, 0]);
      for (const e of [-1, 1]) {
        B.put(M.brass, rboxG(0.02, 0.066, 0.036, 0.006), s * (W / 2 + 0.009), y, e * (BD / 2 - 0.15));
        rivets.get(body).push([s * (W / 2 + 0.02), y, e * (BD / 2 - 0.15)]);
      }
    }
    D.put(M.walnut, slat(W - 0.2), W / 2, y, DD + 0.0075);
    for (const e of [-1, 1]) {
      D.put(M.brass, rboxG(0.036, 0.066, 0.02, 0.006), W / 2 + e * (W / 2 - 0.115), y, DD + 0.009);
      rivets.get(door).push([W / 2 + e * (W / 2 - 0.115), y, DD + 0.02]);
    }
  }

  // ちょうつがい：筒と、本体・ふたへ伸びる羽根
  const knuckle = lathe([[0, -0.086], [0.011, -0.086], [0.02, -0.076], [0.02, -0.031], [0.0165, -0.029], [0.0165, -0.026], [0.02, -0.024], [0.02, 0.024], [0.0165, 0.026], [0.0165, 0.029], [0.02, 0.031], [0.02, 0.076], [0.011, 0.086], [0, 0.086]], 14);
  const hingeLeaf = plate(0.1, 0.14, 0.006, 0.016, 0.0018);
  // 境目をふさぐ革の背
  B.put(M.leatherD, new THREE.CylinderGeometry(0.0125, 0.0125, HT - 0.04, 12), -W / 2 - HP, HT / 2, BD / 2);
  for (const y of [0.37, 1.05, 1.73]) {   // 当て木の金具と重ならない高さ
    B.put(M.brass, knuckle, -W / 2 - HP, y, BD / 2);
    for (const e of [-1, 1]) B.put(M.brass, ballG(0.011, 10), -W / 2 - HP, y + e * 0.092, BD / 2);
    B.put(M.brass, hingeLeaf, -W / 2 - P7 - 0.003, y, BD / 2 - 0.062, [0, -PI / 2, 0]);
    D.put(M.brass, hingeLeaf, -P7 - 0.003, y, 0.062, [0, -PI / 2, 0]);
    for (const dy of [-0.045, 0, 0.045]) for (const dz of [-0.02, 0.022]) {
      rivets.get(body).push([-W / 2 - P7 - 0.006, y + dy, BD / 2 - 0.062 + dz]);
      rivets.get(door).push([-P7 - 0.006, y + dy, 0.062 + dz]);
    }
  }
  // 留め金（パッチン錠）。ふたの側にレバーがあり、輪はそのレバーの途中に付いている。
  //   閉：輪が本体の鉤に掛かり、倒したレバーが引き締めている。輪の引く線がレバーの軸より下を通るので、勝手には起きない
  //   開：レバーを起こすと輪が鉤の先へ送り出されてゆるみ、鉤を越えて外へ跳ね上がる。最後は、ふたの側へ寝る
  // 寸法は、x = 面からの高さ、z = 境目からの距離（ふたの側が＋）
  const smooth = (a, b, v) => { const p = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1); return p * p * (3 - 2 * p); };
  // p = 0 で掛かっている、1 で外れている。ふたの開け閉めに合わせて動く
  const clasps = [];
  const AXLE = { x: 0.016, z: 0.045 };   // レバーの軸
  const ARM = 0.022;                     // 軸から輪の付け根まで
  const TILT = 0.12;
  const REACH = 0.1363;                  // 輪の長さ
  const BAR = 0.0125;                    // 掛かっているときの、輪の先の高さ
  const latchPlate = plate(0.08, 0.13, 0.007, 0.018, 0.002);
  const leverPlate = plate(0.108, 0.13, 0.007, 0.018, 0.002);
  for (const [i, y] of [[0, 1.5], [1, 0.62]]) {
    // 本体の側：台座と鉤。爪は境目と反対へ返してある
    const x = W / 2;
    const z = BD / 2;
    B.put(M.brass, latchPlate, x + 0.0035, y, z - 0.078, [0, PI / 2, 0]);
    for (const dy of [-0.049, 0.049]) for (const dz of [-0.024, 0.024]) rivets.get(body).push([x + 0.0075, y + dy, z - 0.078 + dz]);
    B.put(M.brass, rboxG(0.022, 0.03, 0.0125, 0.003), x + 0.015, y, z - 0.0582);
    B.put(M.brass, rboxG(0.007, 0.034, 0.028, 0.003), x + 0.0225, y, z - 0.0655);
    // ふたの側：台座と、軸を受ける二枚の耳
    D.put(M.brass, leverPlate, W + 0.0035, y, 0.086, [0, PI / 2, 0]);
    for (const dy of [-0.049, 0.049]) for (const dz of [-0.038, 0.038]) rivets.get(door).push([W + 0.0075, y + dy, 0.086 + dz]);
    for (const s of [-1, 1]) {
      D.put(M.brass, new THREE.CylinderGeometry(0.0088, 0.0088, 0.005, 16), W + AXLE.x, y + s * 0.0165, AXLE.z);
      D.put(M.brass, flatG(0.014, 0.005, 0.0176), W + AXLE.x - 0.007, y + s * 0.0165, AXLE.z);
    }
    // レバー
    const lever = new THREE.Group();
    lever.position.set(W + AXLE.x, y, AXLE.z);
    door.add(lever);
    const lb = new Bag();
    lb.put(M.brass, new THREE.CylinderGeometry(0.0072, 0.0072, 0.027, 14));
    lb.put(M.brass, rboxG(0.006, 0.026, 0.03, 0.002), 0.0055, 0, 0.01);
    lb.put(M.brass, extrude(rrShape(0.058, 0.037, 0.009), 0.006, 0.0018), 0.0065, 0, 0.041, [0, PI / 2, 0]);
    lb.put(M.brass, new THREE.CylinderGeometry(0.0048, 0.0048, 0.024, 10), 0.0085, 0, 0.069);      // 指を掛ける返し
    const px = -ARM * Math.sin(TILT);
    const pz = ARM * Math.cos(TILT);
    for (const s of [-1, 1]) lb.put(M.brass, rboxG(0.014, 0.005, 0.013, 0.002), 0.0012, s * 0.0135, pz);
    lb.put(M.brass, new THREE.CylinderGeometry(0.0042, 0.0042, 0.061, 12), px, 0, pz);
    lb.build(lever, { cast: true, receive: true });
    // 輪
    const bail = new THREE.Group();
    door.add(bail);
    const bb = new Bag();
    const r = REACH;
    bb.put(M.brass, tube([v3(0, 0.0265, 0.002), v3(0, 0.0265, -r * 0.3), v3(0, 0.0265, -r * 0.6), v3(0, 0.0262, -r + 0.016), v3(0, 0.022, -r + 0.004), v3(0, 0.014, -r), v3(0, 0, -r), v3(0, -0.014, -r), v3(0, -0.022, -r + 0.004), v3(0, -0.0262, -r + 0.016), v3(0, -0.0265, -r * 0.6), v3(0, -0.0265, -r * 0.3), v3(0, -0.0265, 0.002)], 0.0042, { radial: 8, steps: 64 }));
    for (const s of [-1, 1]) bb.put(M.brass, ballG(0.0062, 10), 0, s * 0.0265, 0);
    bb.build(bail, { cast: true, receive: true });
    const hooked = (a) => Math.asin((BAR - AXLE.x - ARM * Math.sin(a - TILT)) / REACH);   // 先が鉤の下にあるときの、輪の傾き
    clasps.push({
      set(p) {
        const UP = 2.6;
        const a = UP * (smooth(0, 0.42, p) - smooth(0.62, 1, p));
        const b = p <= 0.42 ? hooked(a) : THREE.MathUtils.lerp(hooked(UP), PI + 0.02, smooth(0.42, 1, p));
        lever.rotation.y = a;
        bail.position.set(W + AXLE.x + ARM * Math.sin(a - TILT), y, AXLE.z + ARM * Math.cos(a - TILT));
        bail.rotation.y = -b;
      },
    });
  }
  // 錠前（押すと開け閉めする）：ふたの側の掛け板が錠の表にかぶさり、裏の輪が錠の口へまっすぐ入って留まる
  {
    const x = W / 2;
    const Y = 1.06;
    const zl = BD / 2 - 0.09;
    const lk = add(body, flatG(0.05, 0.2, 0.17), M.dark, x + 0.03, Y, zl);
    lk.visible = false;
    hit(lk, 'lid', 0, anchor(body, x + 0.03, Y, zl, PI / 2), 1);
    B.put(M.brass, plate(0.118, 0.15, 0.005, 0.03, 0.002), x + 0.0025, Y, zl, [0, PI / 2, 0]);
    B.put(M.brass, rboxG(0.024, 0.116, 0.104, 0.007), x + 0.0115, Y, zl);
    for (const dy of [-0.066, 0.066]) rivets.get(body).push([x + 0.005, Y + dy, zl]);
    const zk = zl - 0.025;   // 鍵穴
    B.put(M.brass, lathe([[0.0095, 0], [0.018, 0], [0.0205, 0.003], [0.0175, 0.006], [0.0095, 0.0045]], 22), x + 0.023, Y, zk, [0, 0, -PI / 2]);
    B.put(M.dark, rboxG(0.004, 0.0135, 0.0048, 0.001), x + 0.0225, Y - 0.004, zk);
    B.put(M.dark, new THREE.CylinderGeometry(0.0046, 0.0046, 0.004, 14).rotateZ(PI / 2), x + 0.0225, Y + 0.004, zk);
    B.put(M.dark, rboxG(0.002, 0.03, 0.013, 0.0009), x + 0.0232, Y, BD / 2 - 0.066);   // 掛け板の輪が入る口
    D.put(M.brass, latchPlate, W + 0.0035, Y, 0.078, [0, PI / 2, 0]);
    for (const dy of [-0.049, 0.049]) for (const dz of [-0.024, 0.024]) rivets.get(door).push([W + 0.0075, Y + dy, 0.078 + dz]);
    const HX = 0.0275;
    for (const s of [-1, 1]) {
      D.put(M.brass, new THREE.CylinderGeometry(0.0078, 0.0078, 0.011, 16), W + HX, Y + s * 0.0275, 0.05);
      D.put(M.brass, flatG(0.026, 0.011, 0.0156), W + HX - 0.013, Y + s * 0.0275, 0.05);
    }
    const hasp = new THREE.Group();
    hasp.position.set(W + HX, Y, 0.05);
    door.add(hasp);
    const hb = new Bag();
    hb.put(M.brass, new THREE.CylinderGeometry(0.0074, 0.0074, 0.043, 16));
    hb.put(M.brass, extrude(rrShape(0.138, 0.042, 0.012), 0.0055, 0.0018), 0.0002, 0, -0.067, [0, PI / 2, 0]);
    hb.put(M.brass, ballG(0.0075, 12), 0.003, 0, -0.116);
    hb.put(M.brass, tube([v3(0, 0.009, -0.116), v3(-0.012, 0.009, -0.116), v3(-0.0165, 0, -0.116), v3(-0.012, -0.009, -0.116), v3(0, -0.009, -0.116)], 0.0032, { radial: 6, steps: 18 }));
    hb.build(hasp, { cast: true, receive: true });
    const TURN = PI + 0.08;
    clasps.push({ set(p) { hasp.rotation.y = -TURN * smooth(0, 1, p); } });
  }
  // 足
  const foot = lathe([[0, -0.036], [0.02, -0.036], [0.033, -0.028], [0.04, -0.013], [0.04, -0.005], [0.047, 0], [0, 0]], 16);
  for (const x of [-0.6, 0.6]) for (const z of [-(BD / 2 - 0.14), BD / 2 - 0.14]) B.put(M.brass, foot, x, 0, z);   // 角金具の内側の丸みに収まる位置
  for (const x of [0.28, 1.22]) D.put(M.brass, foot, x, 0, DD / 2);

  // 取っ手：台座に立てた二枚の耳に軸を通し、革の帯の端をその軸に巻いて、鋲で留める
  const handle = (o, along, up) => {
    const L = 0.175;   // まんなかから軸まで
    const PY = 0.034;  // 軸の高さ
    const side = along.clone().cross(up);
    const m = new THREE.Matrix4().makeBasis(along, up, side).setPosition(o);
    const put = (material, geo, x = 0, y = 0, z = 0, rot = null) => {
      const g = geo.clone();
      if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
      B.put(material, g.translate(x, y, z).applyMatrix4(m));
    };
    const ear = new THREE.Shape();
    ear.moveTo(-0.03, 0); ear.lineTo(0.03, 0); ear.quadraticCurveTo(0.017, 0.008, 0.017, PY);
    ear.absarc(0, PY, 0.017, 0, PI, false);
    ear.quadraticCurveTo(-0.017, 0.008, -0.03, 0);
    const earG = extrude(ear, 0.009, 0.002);
    const baseG = rboxG(0.1, 0.009, 0.112, 0.0035);
    const pin = new THREE.CylinderGeometry(0.0062, 0.0062, 0.086, 12);
    const curl = new THREE.CylinderGeometry(0.0158, 0.0158, 0.056, 20);
    for (const e of [-1, 1]) {
      put(M.brass, baseG, e * L, 0.0045, 0);
      for (const s of [-1, 1]) {
        put(M.brass, earG, e * L, 0.008, s * 0.035);
        put(M.brass, ballG(0.0095, 10), e * L, 0.008 + PY, s * 0.043);
        for (const dx of [-0.037, 0.037]) rivets.get(body).push(v3(e * L + dx, 0.008, s * 0.043).applyMatrix4(m).toArray());
      }
      put(M.brass, pin, e * L, 0.008 + PY, 0, [PI / 2, 0, 0]);
      put(M.leather, curl, e * L, 0.008 + PY, 0, [PI / 2, 0, 0]);
      for (const s of [-1, 1]) put(M.brass, ballG(0.0058, 8), e * 0.146, 0.0795, s * 0.013);
    }
    const strap = [[-L, 0.048], [-0.158, 0.06], [-0.125, 0.081], [-0.07, 0.099], [0, 0.105], [0.07, 0.099], [0.125, 0.081], [0.158, 0.06], [L, 0.048]].map(([x, y]) => v3(x, y, 0));
    put(M.leather, tube(strap, (u) => 0.0162 + 0.0085 * Math.sin(PI * u) ** 2, { radial: 12, steps: 34, wide: AX[2], rx: 1.7, ry: 0.62 }));
  };
  handle(v3(0, HT, ZC), v3(1, 0, 0), v3(0, 1, 0));
  handle(v3(W / 2, HT / 2, ZC), v3(0, -1, 0), v3(1, 0, 0));   // 横の取っ手は、縦も奥行きもまんなか

  // ───────────────────────── ステッカーを剥がす
  // つまんだところから指のほうへ、丸まりながらめくれ上がる。途中で離せば、貼りつき直る。
  // 全部はがれると指についてきて、離すと、引いた向きへ宇宙を漂っていき、消える（読み込み直すと、また貼ってある）
  const peelable = (m, size, front) => {
    const SEG = 20;
    const geo = new THREE.PlaneGeometry(size, size, SEG, SEG);
    m.geometry = geo;
    m.frustumCulled = false;
    // 裏：糊の面。同じ形で、生成りの色
    const backT = paint(256, 256, (g) => {
      g.drawImage(front, 0, 0, 256, 256);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#e9e2d1';
      g.fillRect(0, 0, 256, 256);
    });
    const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: backT, alphaTest: 0.5, roughness: 0.85, side: THREE.BackSide }));
    back.frustumCulled = false;
    m.add(back);
    const pos = geo.attributes.position;
    const base = pos.array.slice();
    const from = pos.array.slice();
    const st = { mode: 'flat', gx: 0, gy: 0, dx: 1, dy: 0, L: 0, lift: 0, curl: 0, blend: 1, p: m.position.clone(), v: v3(), axis: v3(), age: 0 };
    const R = size * 0.11;   // めくれる丸みの半径
    const TM = 2.5;          // ここまで巻いたら、あとはまっすぐ立ち上がる
    const ex = v3(1, 0, 0).applyQuaternion(m.quaternion);
    const ey = v3(0, 1, 0).applyQuaternion(m.quaternion);
    const ez = v3(0, 0, 1).applyQuaternion(m.quaternion);
    const done = () => { pos.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); };
    // めくれている形。全部がめくれ線の向こうへ行ったら true（はがれた）
    const peel = () => {
      const { gx, gy, dx, dy } = st;
      const r = Math.min(R, st.L * 0.25);
      const a = (st.L + 2.6 * r) / 1.8;   // つまんだ点が、ちょうど指の下へ来るめくれ線の位置
      const fx = gx + dx * a;
      const fy = gy + dy * a;
      let off = r > 1e-5;
      for (let k = 0; k < pos.count; k++) {
        const bx = base[k * 3];
        const by = base[k * 3 + 1];
        const t = (bx - fx) * dx + (by - fy) * dy;
        if (t >= 0 || r <= 1e-5) { pos.setXYZ(k, bx, by, 0); if (t >= 0) off = false; continue; }
        const s = -t;
        const th = s / r;
        let tn;
        let z;
        if (th <= TM) { tn = -r * Math.sin(th); z = r * (1 - Math.cos(th)); }
        else { const e = s - r * TM; tn = -r * Math.sin(TM) - e * Math.cos(TM); z = r * (1 - Math.cos(TM)) + e * Math.sin(TM); }
        pos.setXYZ(k, bx + dx * (tn - t), by + dy * (tn - t), z);
      }
      done();
      return off;
    };
    // はがれて手にある形：つまんだ点から離れるほど、ゆるく反る。はがれた瞬間の形から、なめらかに移る
    const loose = () => {
      const { gx, gy, dx, dy } = st;
      const e = st.blend * st.blend * (3 - 2 * st.blend);
      for (let k = 0; k < pos.count; k++) {
        const bx = base[k * 3];
        const by = base[k * 3 + 1];
        const u = (bx - gx) * dx + (by - gy) * dy;
        const z = st.curl * u * u;
        pos.setXYZ(k, from[k * 3] + (bx - from[k * 3]) * e, from[k * 3 + 1] + (by - from[k * 3 + 1]) * e, from[k * 3 + 2] + (z - from[k * 3 + 2]) * e);
      }
      done();
    };
    const inv = new THREE.Matrix4();
    const lr = new THREE.Ray();
    const tmp = { x: 0, y: 0 };
    const at = (ray) => {
      m.updateMatrixWorld();
      inv.copy(m.matrixWorld).invert();
      lr.copy(ray).applyMatrix4(inv);
      const k = -lr.origin.z / lr.direction.z;
      if (!(k > 0)) return false;
      tmp.x = lr.origin.x + lr.direction.x * k;
      tmp.y = lr.origin.y + lr.direction.y * k;
      return true;
    };
    const cl = THREE.MathUtils.clamp;
    m.userData.grab = {
      can: () => st.mode === 'flat' || st.mode === 'unpeel',
      start(ray) {
        if (!at(ray)) return;
        st.gx = cl(tmp.x, -size / 2, size / 2);
        st.gy = cl(tmp.y, -size / 2, size / 2);
        st.L = 0;
        st.mode = 'peel';
        sfx('paper');
      },
      move(ray) {
        if (!at(ray)) return;
        if (st.mode === 'peel') {
          const vx = tmp.x - st.gx;
          const vy = tmp.y - st.gy;
          const L = Math.hypot(vx, vy);
          if (L > 0.004) { st.dx = vx / L; st.dy = vy / L; }
          st.L = L;
          if (peel()) {   // 全部はがれた
            st.mode = 'free';
            st.blend = 0;
            from.set(pos.array);
            sfx('sticker');
          }
        }
        if (st.mode === 'free') {
          const mx = tmp.x - st.gx;
          const my = tmp.y - st.gy;
          st.p.addScaledVector(ex, mx).addScaledVector(ey, my);
          st.v.x += mx * 6;   // 手の勢い（tick で減っていく）
          st.v.y += my * 6;
        }
      },
      end() {
        if (st.mode === 'peel') st.mode = 'unpeel';
        else if (st.mode === 'free') {
          st.mode = 'gone';
          m.raycast = () => {};   // もうつかめない
          // 引いた向きと手の勢いに、面から離れる向きを少し足して流れだす
          const q = m.getWorldQuaternion(new THREE.Quaternion());
          const side = v3(st.dx, st.dy, 0).multiplyScalar(0.24).add(st.v.clampLength(0, 0.26));
          st.v.copy(side).setZ(0.2).applyQuaternion(q);
          st.v.y += 0.06;
          st.axis.set(-st.dy, st.dx, 0.35).normalize();
          scene.attach(m);
          sfx('whoosh');
        }
        return false;
      },
    };
    ticks.push((t, dt) => {
      if (st.mode === 'flat' || st.mode === 'peel') return;
      if (st.mode === 'unpeel') {
        st.L = Math.max(0, st.L - dt * size * 5);
        peel();
        if (st.L === 0) st.mode = 'flat';
        return;
      }
      if (st.mode === 'gone') {
        // ひらひらと反りながら回り、だんだん速く遠ざかる
        st.age += dt;
        st.blend = Math.min(1, st.blend + dt / 0.22);
        st.curl = (0.32 / size) * (1 + 0.7 * Math.sin(st.age * 3.1));
        loose();
        m.position.addScaledVector(st.v, dt * (1 + st.age * 0.3));
        m.rotateOnAxis(st.axis, dt * 1.5);
        m.scale.setScalar(Math.max(0.001, 1 - Math.max(0, st.age - 4) / 2));
        if (st.age >= 6) { st.mode = 'flat'; m.visible = false; scene.remove(m); }
        return;
      }
      st.v.multiplyScalar(Math.exp(-dt * 8));
      st.blend = Math.min(1, st.blend + dt / 0.22);
      st.lift += (size * 0.1 - st.lift) * Math.min(1, dt * 11);
      st.curl += (0.32 / size - st.curl) * Math.min(1, dt * 8);
      loose();
      m.position.copy(st.p).addScaledVector(ez, st.lift);
    });
  };

  // ───────────────────────── 背中のステッカー（旅）

  const trips = content.trips.filter((q) => TRAVEL.includes(q.art)).slice(0, 4);
  // 貼る場所 [x, y, 傾き, 大きさ]。うしろから見ると x は左右が逆
  const SLOT = { seoul: [-0.335, 1.385, -0.07, 0.62], kyoto: [0.35, 1.53, 0.08, 0.8], tsukuba: [-0.34, 0.715, 0.05, 0.62], hokkaido: [0.305, 0.74, -0.06, 0.68] };
  trips.forEach((trip, i) => {
    const [x, y, rot, SS] = SLOT[trip.art];
    const b = board(1024, 1024);
    const draw = () => b.draw((g) => paintTravel(g, 1024, 1024, trip.art));
    draw();
    redraws.push(draw);
    const m = decal(b.t, SS, SS);
    m.position.set(x, y, -BD / 2 - 0.004);
    m.rotation.set(0, PI, rot);
    body.add(m);
    const an = anchor(body, x, y, -BD / 2 - 0.004, PI);
    hit(m, 'trip', i, an, SS * 1.75);
    m.userData.pass = true;   // 剥がせるだけ。押しても寄らない
    peelable(m, SS, b.c);
  });
  // 飾りのステッカー
  let decoN = 0;
  const deco = (kind, parent, s, x, y, z, ry, rz) => {
    const tex = paint(256, 256, (g) => paintDeco(g, 256, kind));
    const m = decal(tex, s, s);
    m.position.set(x, y, z);
    m.rotation.set(0, ry, rz);
    parent.add(m);
    // 飾りのステッカーも剥がせる。押しても寄らない（pass：押したことにしない）
    hit(m, 'deco', decoN++, null, 0.5);
    m.userData.pass = true;
    peelable(m, s, tex.image);
  };
  deco('plane', body, 0.27, W / 2 + 0.003, 1.42, -0.15, PI / 2, 0.2);
  deco('air', body, 0.34, W / 2 + 0.003, 0.26, 0.02, PI / 2, -0.08);
  deco('up', body, 0.26, -0.48, 0.3, -BD / 2 - 0.003, PI, -0.06);
  deco('star', door, 0.27, 0.75, 1.0, DD + 0.003, 0, 0.15);
  deco('up', door, 0.32, 0.72, 0.3, DD + 0.003, 0, -0.07);
  deco('plane', door, 0.2, 0.9, 1.32, DD + 0.003, 0, -0.3);

  // ふたの表：革のベルトと尾錠、金の頭文字
  {
    const buckle = (() => {
      const s = rrShape(0.118, 0.09, 0.02);
      const hole = new THREE.Path();
      const r = rrShape(0.08, 0.052, 0.012).getPoints(6).reverse();
      hole.setFromPoints(r);
      s.holes.push(hole);
      return extrude(s, 0.012, 0.003);
    })();
    for (const x of [0.36, 1.14]) {
      D.put(M.leather, plate(0.076, HT - 0.1, 0.017, 0.01, 0.004), x, HT / 2, DD + 0.0085);
      for (const e of [-1, 1]) {
        stitchLine(door, 1, 2, 0.09, 1.16, [x + e * 0.03, 0, DD + 0.0178]);
        stitchLine(door, 1, 2, 1.36, HT - 0.09, [x + e * 0.03, 0, DD + 0.0178]);
      }
      D.put(M.brass, buckle, x, 1.25, DD + 0.022);
      D.put(M.brass, tube([v3(x - 0.045, 1.25, DD + 0.023), v3(x + 0.045, 1.25, DD + 0.023)], 0.004, { radial: 6 }));
      D.put(M.brass, tube([v3(x, 1.25, DD + 0.027), v3(x, 1.222, DD + 0.03), v3(x, 1.2, DD + 0.024)], (u) => 0.0038 - u * 0.0015, { radial: 6 }));
      for (const dy of [0.075, -0.085]) D.put(M.leatherD, plate(0.09, 0.022, 0.006, 0.005, 0.002), x, 1.25 + dy, DD + 0.02);
      for (let k = 0; k < 4; k++) D.put(M.dark, new THREE.CircleGeometry(0.0045, 10), x, 1.14 - k * 0.032, DD + 0.0175);
    }
    const ini = content.owner.initials.join('.');
    const b = board(512, 256);
    const draw = () => b.draw((g) => {
      g.fillStyle = '#f0c868';
      g.textAlign = 'center';
      g.font = `900 170px ${F_GOTHIC}`;
      g.fillText(`${ini}.`, 256, 132);
    });
    draw();
    redraws.push(draw);
    const m = decal(b.t, 0.56, 0.28, { metalness: 0.5, roughness: 0.4, emissive: 0x6a4a10 });
    m.position.set(0.75, 1.63, DD + 0.002);
    door.add(m);
  }

  // ───────────────────────── 荷札（連絡先）

  {
    const g = new THREE.Group();
    g.position.set(W / 2 + 0.105, HT / 2, ZC);   // 取っ手のまんなか
    body.add(g);
    const tb = new Bag();
    // 取っ手に結んだ麻ひも
    const TX = 0.021;   // 札は、帯の外側に下がる
    const loop = [];
    for (let k = 0; k < 20; k++) { const a = (k / 20) * PI * 2; loop.push(v3(Math.cos(a) * 0.0172, Math.sin(a * 2) * 0.0015, Math.sin(a) * 0.0445)); }
    tb.put(M.rope, tube(loop, 0.003, { radial: 6, steps: 48, closed: true }));
    tb.put(M.rope, tube(loop, 0.003, { radial: 6, steps: 48, closed: true }), 0, -0.0062, 0);
    tb.put(M.rope, ballG(0.0072, 8), TX - 0.001, -0.004, 0);
    tb.put(M.rope, tube([v3(TX, -0.006, 0.002), v3(TX + 0.003, -0.07, 0.006), v3(TX + 0.0055, -0.146, 0.001)], 0.0026, { radial: 5 }));
    tb.put(M.rope, tube([v3(TX, -0.006, -0.002), v3(TX - 0.001, -0.07, -0.006), v3(TX - 0.005, -0.146, -0.001)], 0.0026, { radial: 5 }));
    tb.put(M.brass, new THREE.TorusGeometry(0.0125, 0.004, 6, 16), TX + 0.0035, -0.151, 0, [0, PI / 2, 0]);
    tb.build(g, { cast: true, receive: false });
    // 上の角を落とした札
    const s = new THREE.Shape();
    const [hw, hh, cut] = [0.1075, 0.18, 0.04];
    s.moveTo(-hw, -hh); s.lineTo(hw, -hh); s.lineTo(hw, hh - cut); s.lineTo(hw - cut, hh); s.lineTo(-hw + cut, hh); s.lineTo(-hw, hh - cut); s.closePath();
    const cg = extrude(s, 0.007, 0.0015);
    cg.rotateY(PI / 2);
    const card = add(g, cg, M.kraft, TX, -0.3, 0);
    card.castShadow = true;
    const b = board(360, 600);
    const draw = () => b.draw((gg) => {
      paintTag(gg, 360, 600, content.owner, content.contact);
      gg.globalCompositeOperation = 'destination-out';   // 札の角に合わせて絵も落とす
      gg.beginPath(); gg.moveTo(0, 0); gg.lineTo(67, 0); gg.lineTo(0, 67); gg.fill();
      gg.beginPath(); gg.moveTo(360, 0); gg.lineTo(293, 0); gg.lineTo(360, 67); gg.fill();
      gg.globalCompositeOperation = 'source-over';
    });
    draw();
    redraws.push(draw);
    const face = sheet(b.t, 0.215, 0.36, { alphaTest: 0.5 });
    face.position.set(TX + 0.0042, -0.3, 0);
    face.rotation.y = PI / 2;
    g.add(face);
    hit(card, 'contact', 0, anchor(body, W / 2 + 0.126, HT / 2 - 0.3, ZC, PI / 2), 0.78);
    card.userData.fit = [0.38, 0.58];
    card.userData.nocard = true;   // 名前もメールも札に書いてあるので、カードは出さない
    ticks.push((t) => { g.rotation.x = Math.sin(t * 1.3) * 0.07 + Math.sin(t * 2.9) * 0.02 * (1 + card.userData.hot * 3); });
  }

  // ───────────────────────── 本体の中：三階建ての小さな家

  const IX0 = -W / 2 + SH;
  const IX1 = W / 2 - SH;
  const zb = -BD / 2 + SH;   // 奥の壁
  const zf = BD / 2;         // 手前の口
  const IW = IX1 - IX0;
  const ID = zf - zb;
  const zm = (zb + zf) / 2;
  const F = [SH + 0.012, 0.72, 1.39];      // 各階の床
  const C = [0.69, 1.36, HT - SH - 0.012]; // 各階の天井
  const lamps = [[], [], []];              // 階ごとの灯り（開いたあと、下から順に点く）
  const lights = [];

  holed(B, M.wood, -IW / 2, IW / 2, zb, zf, SH + 0.006, 0.012, TRAP);
  holed(B, M.wood, -IW / 2, IW / 2, zb, zf, HT - SH - 0.006, 0.012, ROOF);
  for (const i of [1, 2]) {
    // 床板。右奥は、はしごの通る穴を空けて張る
    const za = zm - (ID - 0.004) / 2;
    const zc = zm + (ID - 0.004) / 2;
    const slab = (xa, xb, z0, z1) => B.put(M.wood, flatG(xb - xa, 0.03, z1 - z0), (xa + xb) / 2, F[i] - 0.015, (z0 + z1) / 2);
    slab(-IW / 2, HATCH.x0, za, zc);
    slab(HATCH.x0, IW / 2, zb + HATCH.dz1, zc);
    slab(HATCH.x0, IW / 2, za, zb + HATCH.dz0);
    slab(HATCH.x1, IW / 2, zb + HATCH.dz0, zb + HATCH.dz1);
    B.put(M.walnut, extrude(rrShape(IW, 0.05, 0.008), 0.024, 0.005), 0, F[i] - 0.022, zf - 0.013);
  }
  ['theater', 'study', 'loft'].forEach((kind, i) => {
    const h = C[i] - F[i];
    const back = sheet(paint(1024, Math.round((1024 * h) / IW), (g, w, hh) => paintLining(g, w, hh, kind)), IW, h, { roughness: 0.95 });
    back.position.set(0, F[i] + h / 2, zb + 0.002);
    body.add(back);
    const sideT = paint(512, Math.round((512 * h) / ID), (g, w, hh) => paintLining(g, w, hh, kind, true));
    for (const s of [-1, 1]) {
      const m = sheet(sideT, ID, h, { roughness: 0.95 });
      m.position.set(s * (IW / 2 - 0.002), F[i] + h / 2, zm);
      m.rotation.y = -s * PI / 2;
      body.add(m);
    }
    // 巾木と、天井の梁
    B.put(M.walnut, boxG(IW - 0.004, 0.026, 0.008), 0, F[i] + 0.013, zb + 0.006);
    for (const s of [-1, 1]) B.put(M.walnut, boxG(0.008, 0.026, ID - 0.01), s * (IW / 2 - 0.006), F[i] + 0.013, zm);
    for (const x of [-0.47, 0, 0.47]) B.put(M.walnut, boxG(0.03, 0.026, ID - 0.02), x, C[i] - 0.013, zm);
    const L = new THREE.PointLight([0xa8c4ff, WARM, 0xffb98a][i], 0, 1.5, 2);
    L.position.set(i === 0 ? 0.1 : -0.1, C[i] - 0.16, 0.12);
    L.userData.k = [0.2, 0.5, 0.36][i];
    body.add(L);
    lights.push(L);
  });

  // 電飾：小さな球がまたたく
  const garlands = [];
  const garland = (parent, a, b, sag, n, floor) => {
    const pts = sagPoints(a, b, sag, n * 2);
    const bag = new Bag();
    bag.put(M.dark, tube(pts, 0.0024, { radial: 5, steps: n * 4, caps: false }));
    const pos = pts.filter((_, i) => i % 2 === 1);
    for (const p of pos) bag.put(M.dark, new THREE.CylinderGeometry(0.004, 0.005, 0.009, 6), p.x, p.y - 0.004, p.z);
    bag.build(parent, { cast: false, receive: false });
    const bulb = ballG(0.0105, 8);
    bulb.scale(1, 1.25, 1);
    const im = new THREE.InstancedMesh(bulb, new THREE.MeshBasicMaterial(), pos.length);
    const m4 = new THREE.Matrix4();
    pos.forEach((p, i) => { im.setMatrixAt(i, m4.makeTranslation(p.x, p.y - 0.018, p.z)); im.setColorAt(i, new THREE.Color(1, 1, 1)); });
    parent.add(im);
    garlands.push({ im, n: pos.length, floor });
  };
  garland(body, v3(IX0 + 0.02, C[2] - 0.03, zf - 0.03), v3(IX1 - 0.02, C[2] - 0.03, zf - 0.03), 0.07, 13, 2);
  {
    const tints = [[1.2, 0.8, 0.36], [1.25, 0.64, 0.3], [0.6, 0.95, 1.25], [1.25, 1.0, 0.58]];
    const c = new THREE.Color();
    ticks.push((t) => {
      for (const g of garlands) {
        const on = (g.floor < 0 ? state.opened > 0.3 : lights[g.floor].intensity > 0.01) && state.pw > 0.5;
        for (let i = 0; i < g.n; i++) {
          const k = on ? 0.55 + 0.45 * Math.sin(t * 2.2 + i * 1.9) : 0.04;
          const q = tints[i % tints.length];
          g.im.setColorAt(i, c.setRGB(q[0] * k, q[1] * k, q[2] * k));
        }
        g.im.instanceColor.needsUpdate = true;
      }
    });
  }

  const ctx = {
    content, lite, audio, root, body, door, B, D, M, CL, cloth, WARM, state, hits, blockers, ticks, redraws, lamps, lights, rivets,
    sheet, photo, decal, loadImg, anchor, hit, blocker, halo, garland, stitchLine, trips,
    dims: { W, HT, BD, DD, ZC, SH, IX0, IX1, zb, zf, zm, IW, ID, F, C, P: P7, stove: { x: 0.4, z: zb + 0.15 } },
  };
  await step('rooms');
  buildRooms(ctx);
  await step('theater');
  buildTheater(ctx);
  await step('media');
  buildMedia(ctx);
  await step('decor');
  buildDecor(ctx);
  await step('shaft');
  buildShaft(ctx);
  await step('lights');
  buildLights(ctx);
  await step('lid');
  buildLid(ctx);
  await step('rig');
  buildRig(ctx);
  await step('man');
  buildMan(ctx);

  // 閉じているあいだは外から見えない物（部屋とふたの裏）を、別の入れ物に分けておく。閉じたら描かない
  const insides = [
    [body, B, new THREE.Box3(v3(IX0 - 0.012, SH + 0.0115, zb - 0.002), v3(IX1 + 0.012, HT - SH - 0.0115, zf + 0.02))],     // 床と天井の板は、底の穴と屋根の出口から見えるので残す
    [door, D, new THREE.Box3(v3(SH - 0.002, SH - 0.002, -0.06), v3(W - SH + 0.002, HT - SH + 0.002, DD - SH + 0.002))],
  ];
  // 閉じていても中がのぞける所。ここに掛かる物は、いつも描く：底のハッチ、屋根の出口
  const holes = [
    new THREE.Box3(v3(TRAP.x0 - 0.05, 0, TRAP.z0 - 0.05), v3(TRAP.x1 + 0.05, SH + 0.09, TRAP.z1 + 0.05)),
    new THREE.Box3(v3(HATCH.x0 - 0.05, HT - SH - 0.09, zb), v3(HATCH.x1 + 0.05, HT, zb + HATCH.dz1 + 0.05)),
  ];
  const hidden = [];
  {
    root.updateMatrixWorld(true);
    const bb = new THREE.Box3();
    const inv = new THREE.Matrix4();
    const bin = (parent) => {
      const group = new THREE.Group();
      // 描かないあいだは、位置の計算もしない
      const calc = group.updateMatrixWorld;
      group.updateMatrixWorld = function up(force) { if (this.visible) calc.call(this, force); };
      hidden.push(group);
      return group;
    };
    for (const [home, bag, room] of insides) {
      inv.copy(home.matrixWorld).invert();
      const has = (b) => room.containsBox(b) && !(home === body && holes.some((h) => h.intersectsBox(b)));
      // まるごと中にある物は入れ物へ。ふたの裏は、灯りの付いた組の中身も見て分ける
      const sort = (parent, depth) => {
        const group = bin(parent);
        for (const o of [...parent.children]) {
          let lit = false;
          o.traverse((q) => { if (q.isLight) lit = true; });
          bb.setFromObject(o);
          if (bb.isEmpty() || o.isLight || o.userData.roams) continue;     // roams：中と外を行き来する物（宇宙服の人）
          if (!lit && has(bb.applyMatrix4(inv))) group.add(o);     // 灯りは分けない。数が変わると、描き方の組み立て直しになって引っかかる
          else if (home === door && o.type === 'Group' && o.children.length > 1 && depth < 2) sort(o, depth + 1);
        }
        if (depth === 0) bag.build(parent, { cast: true, receive: true, inner: { group, has } });
        if (group.children.length) parent.add(group);
      };
      sort(home, 0);
    }
  }
  let drawn = 0;   // 最初の何コマかは中も描いて、絵や形を先に機械へ送っておく（開けた瞬間に引っかからない）

  // 鋲と縫い目は、同じ形をまとめて置く
  const m4 = new THREE.Matrix4();
  for (const [parent, pts] of rivets) {
    const im = new THREE.InstancedMesh(ballG(0.0115, 8), M.brass, pts.length);
    pts.forEach((p, i) => im.setMatrixAt(i, m4.makeTranslation(p[0], p[1], p[2])));
    parent.add(im);
  }
  for (const [parent, list] of stitches) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0125, 0.0028, 0.0016), M.thread, list.length);
    list.forEach(([p, a, f], i) => {
      const o = 3 - a - f;
      const y = AX[o].clone();
      if (AX[a].clone().cross(y).dot(AX[f]) < 0) y.negate();
      m4.makeBasis(AX[a], y, AX[f]).setPosition(p[0], p[1], p[2]);
      im.setMatrixAt(i, m4);
    });
    parent.add(im);
  }

  // まわりを漂う光の粒
  {
    const n = lite ? 40 : 90;
    const r = mulberry(31);
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = r() * PI * 2;
      const d = 1.6 + r() * 3.4;
      p.set([Math.cos(a) * d - 0.4, -0.6 + r() * 3.6, Math.sin(a) * d + 0.3], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTexture(), color: 0xffd9a0, size: 0.05, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(pts);
    ticks.push((t) => { pts.rotation.y = -t * 0.035; pts.position.y = Math.sin(t * 0.3) * 0.15; });
  }

  // ───────────────────────── 動き

  const pin = { p: 0, open: false };   // 留め金は三つとも同時に動く。p = 0 で掛かっている、1 で外れている
  let sway = 1;
  function update(t, dt) {
    // 開けると、ふたが開いて下の階から灯りが点いていく。閉めると、上から消えてふたが戻る
    // 留め金が外れてから、ふたが動く。閉めるときは、ふたが合わさってから掛かる
    // 輪と掛け板が離れたら、寝きるのを待たずにふたが動きだす。閉めるときは、ふたが合わさってから掛かる
    const p0 = pin.p;
    pin.p = THREE.MathUtils.clamp(pin.p + (pin.open ? dt : -dt) / 0.55, 0, 1);
    if (p0 < 0.3 && pin.p >= 0.3) sfx('unlatch');
    if (p0 > 0 && pin.p === 0) sfx('latch');
    for (const c of clasps) c.set(pin.p);
    const allOff = pin.p >= 0.66;
    const k0 = state.k;
    if (!state.want || allOff) state.k = THREE.MathUtils.clamp(state.k + (state.want ? dt / 2.8 : -dt / 2.2), 0, 1);
    if (k0 === 0 && state.k > 0) sfx('open');
    if (k0 > 0 && state.k === 0) pin.open = false;
    const u = state.k;
    const e = u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2;
    state.opened = e + (state.want ? Math.sin(u * PI) * 0.02 * u : 0);
    hinge.rotation.y = -OPEN * state.opened;
    state.pw += ((state.power === false ? 0 : 1) - state.pw) * Math.min(1, dt * 9);
    lit.value = 0.08 + 0.92 * state.pw;
    const pw = state.pw > 0.3 && state.pw < 0.9 && (t * 30) % 2 < 1 ? state.pw * 0.4 : state.pw;   // 点き消えの一瞬、ちらつく
    lights.forEach((L, i) => {
      const at = i < 3 ? 0.4 + i * 0.15 : 0.36;
      let on = THREE.MathUtils.clamp((u - at) / 0.14, 0, 1);
      if (state.want && on > 0 && on < 0.4 && (t * 40) % 2 < 1) on *= 0.3;   // 点きはじめのちらつき
      // 屋根の電池を外すと、電気は消える。三階の元の灯りはストーブの火なので、消えない
      L.intensity = L.userData.k * on * (i === 2 ? 1 : pw);
      if (i < 3) for (const o of lamps[i]) o.visible = on > 0 && (pw > 0.03 || !!o.userData.fire);
    });
    // ゆっくり浮き沈みする
    const cin = state.sel && state.sel.userData.action.type === 'music';   // ジャケットを見ているあいだは、傾かずに水平を保つ
    sway += ((cin ? 0 : 1) - sway) * Math.min(1, dt * 3.5);
    if (cin && sway < 0.002) sway = 0;
    root.position.y = Math.sin(t * 0.7) * 0.04 * sway;
    root.rotation.z = Math.sin(t * 0.45) * 0.012 * sway;
    root.rotation.x = Math.sin(t * 0.37 + 1) * 0.01 * sway;
    for (const h of hits) h.userData.hot += ((h.userData.hover ? 1 : 0) - h.userData.hot) * Math.min(1, dt * 8);
    for (const f of ticks) f(t, dt);
    const show = drawn < 3 || state.k > 0 || !!state.want || ctx.hatch.lid > 0.001 || ctx.roof.k > 0;
    if (drawn < 3) drawn++;
    for (const g of hidden) g.visible = show;
  }
  update(0, 0);

  return {
    root, hits, blockers,
    find: (type, index = 0) => hits.find((h) => h.userData.action.type === type && h.userData.action.index === index),
    select(h) { state.sel = h; },
    // ふたごと開け閉めする。留め金は三つとも一緒に外れる
    setOpen(v) {
      if (state.want === (v ? 1 : 0)) return;
      state.want = v ? 1 : 0;
      if (v) pin.open = true;
      else if (state.k === 0) pin.open = false;
      else sfx('close');
    },
    isOpen: () => state.want === 1,
    moving: () => state.k > 0 && state.k < 1,   // ふたが動いている途中
    powered: () => state.power !== false,
    opened: () => state.opened,
    get deck() { return state.deck; },
    get cinema() { return state.cinema; },
    man: ctx.man,
    redraw() { redraws.forEach((f) => f()); },
    update,
  };
}
