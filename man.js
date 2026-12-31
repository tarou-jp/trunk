// 宇宙服の人。ふだんは縄ばしごに片手と片足でつかまって、外を向いている。
//   電池が外れると：底のハッチが閉じていれば、登って叩いてみる。開かないとわかったら、戻って、開けてと頼む。
//   開けてもらうと、縄ばしご → 一階 → 中のはしご → 屋根の口 → 電池 と進み、電池を持ち上げて受け台へ戻す。
//   済んだら同じ道を戻って、また縄ばしごにつかまる。
// 道のりは一本の数 s で表す。s が決まれば、腰の位置と、どの段・どの床に手足があるかが決まる。

import * as THREE from 'three';
import { mat, add, paint, rr, mulberry, F_GOTHIC, Bag, rboxG } from './kit.js';
import { PI, v3, lathe, softBox } from './parts.js';
import { HATCH, TRAP } from './shaft.js';

const clamp = THREE.MathUtils.clamp;
const smooth = (a, b, x) => { const p = clamp((x - a) / (b - a), 0, 1); return p * p * (3 - 2 * p); };
const mix = (a, b, k) => a + (b - a) * k;

// 体の寸法。腰の高さが原点、背丈がおよそ 1。S 倍して置く
const S = 0.3;
const SH = v3(0.124, 0.285, 0);     // 肩
const HP = v3(0.054, -0.03, 0);     // 股
const ARM = [0.165, 0.19];          // 上腕、ひじから手のひら
const LEG = [0.205, 0.205];         // もも、すね（くるぶしまで）
const SOLE = 0.045;                 // くるぶしから靴底
const STAND = (LEG[0] + LEG[1] + SOLE + 0.03) * S * 0.985;   // 立ったときの、床から腰まで

// ───────────────────────── 形

// 袖・ズボン：輪切りを重ねた筒。骨二本で、ひじ・ひざをなめらかに曲げる
function limbG(prof, L1, side, bend, rings = 46, segs = 20) {
  const curve = new THREE.CatmullRomCurve3(prof.map(([r, y]) => v3(r, y, 0)), false, 'centripetal');
  const y0 = prof[0][1];
  const y1 = prof[prof.length - 1][1];
  const pos = []; const nor = []; const uv = []; const si = []; const sw = []; const idx = [];
  for (let i = 0; i <= rings; i++) {
    const p = curve.getPoint(i / rings);
    const d = curve.getTangent(i / rings);
    const w = smooth(-L1 + bend, -L1 - bend, p.y);
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * PI * 2;
      const r = Math.max(p.x, 1e-4);
      pos.push(Math.sin(a) * r, p.y, Math.cos(a) * r);
      const l = Math.hypot(d.x, d.y) || 1;
      nor.push((Math.sin(a) * -d.y) / l, d.x / l, (Math.cos(a) * -d.y) / l);
      uv.push(side > 0 ? j / segs : 1 - j / segs, 1 - (y0 - p.y) / (y0 - y1));
      si.push(0, 1, 0, 0);
      sw.push(1 - w, w, 0, 0);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a = i * (segs + 1) + j;
    const b = a + segs + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return g;
}

// 大きな襟：首の後ろで立ち上がり、肩の上へ翼のように広がって、前は開いている
function collarG(n = 44, m = 14) {
  const A = 2.62;
  const pos = []; const idx = [];
  const p = v3();
  for (let i = 0; i <= n; i++) {
    const a = mix(-A, A, i / n);          // 0 = 首の後ろ
    const k = Math.abs(a) / A;
    const end = Math.sqrt(Math.max(0, 1 - Math.max(0, (k - 0.8) / 0.2) ** 2));   // 先は丸く終わる
    const back = Math.max(0, Math.cos(a)) ** 1.4;
    const inR = 0.083;
    const wide = 0.128 - 0.062 * back;
    const yi = 0.338 + 0.035 * back;
    const yo = 0.318 + 0.118 * back - 0.018 * smooth(0.55, 1, k);
    const midR = inR + wide / 2;
    const midY = (yi + yo) / 2;
    const dr = (wide / 2) * end;
    const dy = ((yo - yi) / 2) * end;
    const len = Math.hypot(wide / 2, (yo - yi) / 2);
    const nr = -((yo - yi) / 2) / len;
    const ny = (wide / 2) / len;
    const th = 0.0155 * Math.max(end, 0.05);
    for (let j = 0; j <= m; j++) {
      const b = (j / m) * PI * 2;
      const c = Math.sign(Math.cos(b)) * Math.abs(Math.cos(b)) ** 0.7;   // 平たい、ふちの丸い断面
      const s = Math.sign(Math.sin(b)) * Math.abs(Math.sin(b)) ** 0.8;
      const bulge = 0.010 * (1 - c * c);
      const r = midR + dr * c + nr * th * s;
      p.set(Math.sin(a) * r * 1.02, midY + dy * c + ny * (th * s + bulge), -Math.cos(a) * r * 0.86);
      pos.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = i * (m + 1) + j;
    const b = a + m + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // つなぎ目の法線をそろえる
  const nn = g.attributes.normal;
  for (let i = 0; i <= n; i++) {
    const a = i * (m + 1);
    const b = a + m;
    p.set(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)).normalize();
    nn.setXYZ(a, p.x, p.y, p.z);
    nn.setXYZ(b, p.x, p.y, p.z);
  }
  return g;
}

// 面：上のふちは水平に横まで回り、下へいくほど狭くなる、くさびの形
function visorG(R, n = 30, m = 12) {
  const pos = []; const idx = [];
  for (let i = 0; i <= m + 2; i++) {
    const v = clamp((i - 1) / m, 0, 1);
    const el = mix(0.24, -0.82, v);
    const half = mix(1.42, 0.5, v ** 0.9);
    for (let j = 0; j <= n + 2; j++) {
      const u = clamp((j - 1) / n, 0, 1);
      const rim = i === 0 || i === m + 2 || j === 0 || j === n + 2;
      const az = mix(-half, half, u);
      const r = R * (rim ? 0.985 : 1.022);
      pos.push(Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r);
    }
  }
  const w = n + 3;
  for (let i = 0; i < m + 2; i++) for (let j = 0; j < n + 2; j++) {
    const a = i * w + j;
    idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const SUIT = '#c6baa0';
const BLUE = '#2a9cc0';
const BAND = '#7f93a0';

// 生地：生成りに、使いこんだむら。外側に青い線、先に灰青の輪
function suitTex(stripe, bands) {
  return paint(256, 512, (g, w, h) => {
    g.fillStyle = SUIT;
    g.fillRect(0, 0, w, h);
    const r = mulberry(stripe * 100 + bands.length);
    for (let k = 0; k < 90; k++) {
      const x = r() * w;
      const y = r() * h;
      const s = 14 + r() * 46;
      const dark = r() < 0.6;
      for (const wx of [x - w, x, x + w]) {   // 左右のふちで、むらが切れないように
        const c = g.createRadialGradient(wx, y, 0, wx, y, s);
        c.addColorStop(0, dark ? 'rgba(120,104,76,0.10)' : 'rgba(255,252,240,0.14)');
        c.addColorStop(1, dark ? 'rgba(120,104,76,0)' : 'rgba(255,252,240,0)');
        g.fillStyle = c;
        g.fillRect(wx - s, y - s, s * 2, s * 2);
      }
    }
    if (stripe) {
      g.fillStyle = BLUE;
      g.fillRect(w * 0.25 - 13, 0, 26, h * stripe);
    }
    for (const [a, b] of bands) {
      g.fillStyle = BAND;
      g.fillRect(0, h * a, w, h * (b - a));
      g.fillStyle = 'rgba(30,40,50,0.45)';
      g.fillRect(0, h * a, w, 3);
      g.fillRect(0, h * b - 3, w, 3);
      g.fillRect(0, h * ((a + b) / 2) - 2, w, 4);
    }
  });
}

export function buildMan(ctx) {
  const { body, M, cloth, ticks, hit, anchor, audio, cell, hatch, roof, rope, ladder } = ctx;
  const { F, HT, zb } = ctx.dims;
  const sfx = (n) => { if (audio) audio.sfx(n); };

  // ── 素材
  const weave = (m, u, v) => { m.normalMap = m.normalMap.clone(); m.normalMap.repeat.set(u, v); m.normalMap.needsUpdate = true; return m; };
  const plain = weave(cloth(0xffffff, { map: suitTex(0, []), sheen: 0.35, bump: 0.3 }), 18, 16);
  const armM = weave(cloth(0xffffff, { map: suitTex(0.86, [[0.885, 0.985]]), sheen: 0.35, bump: 0.3 }), 12, 18);
  const legM = weave(cloth(0xffffff, { map: suitTex(0.5, [[0.86, 0.965]]), sheen: 0.35, bump: 0.3 }), 12, 22);
  const collarM = mat(0xe9e6da, { roughness: 0.7 });
  const helmM = mat(0x2fa3c4, { roughness: 0.42, metalness: 0.05 });
  const visorM = mat(0x0b0e14, { roughness: 0.14, metalness: 0.55, envMapIntensity: 1.6 });
  const bandM = mat(0x7f93a0, { roughness: 0.42, metalness: 0.35 });
  const packM = mat(0x9fb2d2, { roughness: 0.55 });
  const gloveM = mat(0x23272d, { roughness: 0.75 });
  const bootM = mat(0xb9ab8d, { roughness: 0.8 });
  const redM = mat(0xd8432e, { roughness: 0.65 });

  // ── 体
  const man = new THREE.Group();
  man.scale.setScalar(S);
  body.add(man);
  const part = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = add(parent, geo, m, x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
  {
    // 上着：裾はズボンにかぶさり、腰に三本のうね、胸はふくらむ
    const rib = (y, r) => [[r, y - 0.011], [r + 0.0065, y], [r, y + 0.011]];
    const jk = lathe([[0.09, -0.046], [0.108, -0.05], [0.117, -0.043], [0.118, -0.026], [0.107, 0.022], ...rib(0.046, 0.102), ...rib(0.07, 0.102), ...rib(0.094, 0.104), [0.114, 0.13], [0.125, 0.18], [0.128, 0.225], [0.119, 0.272], [0.095, 0.312], [0.066, 0.335], [0.05, 0.342]], 40);
    jk.scale(1, 1, 0.74);
    part(man, jk, plain);
    const pel = lathe([[0, -0.088], [0.04, -0.086], [0.076, -0.072], [0.1, -0.04], [0.104, 0], [0.08, 0.02]], 32);
    pel.scale(1, 1, 0.76);
    part(man, pel, plain);
    part(man, collarG(), collarM);
    part(man, lathe([[0.056, 0.335], [0.073, 0.335], [0.076, 0.341], [0.073, 0.347], [0.076, 0.353], [0.073, 0.36], [0.056, 0.362]], 30), bandM);
    // 背中の荷：角の取れた、縦長の丸み
    part(man, softBox(0.17, 0.25, 0.082, 0.04, { sx: 12, sy: 12, sz: 6 }), packM, 0, 0.17, -0.112);
    const pb = new Bag();
    for (const s of [-1, 1]) pb.put(bandM, rboxG(0.012, 0.22, 0.014, 0.004), s * 0.05, 0.17, -0.149);
    pb.put(bandM, lathe([[0, 0], [0.018, 0], [0.018, 0.01], [0.012, 0.016], [0, 0.016]], 16), 0, 0.292, -0.112);
    // 左胸の、赤い三本の垂れ
    pb.put(redM, rboxG(0.07, 0.016, 0.014, 0.004), 0.05, 0.252, 0.0865, [-0.16, 0.34, 0]);
    [-1, 0, 1].forEach((k) => pb.put(redM, rboxG(0.0195, 0.06, 0.009, 0.0035), 0.05 + k * 0.0225, 0.222 - (k === 0 ? 0.004 : 0), 0.0935 - k * 0.008 - (k === 1 ? 0.002 : 0), [0.03, 0.34, k * 0.06]));
    pb.build(man, { cast: true, receive: true });
  }
  // 頭：青い丸いヘルメットに、黒いくさび形の面
  const head = new THREE.Group();
  head.position.set(0, 0.36, 0.004);
  man.add(head);
  const helm = part(head, new THREE.SphereGeometry(0.103, 40, 28).scale(1, 0.95, 1.03), helmM, 0, 0.078, 0);
  part(head, visorG(0.103).scale(1, 0.95, 1.03), visorM, 0, 0.078, 0);
  part(head, new THREE.TorusGeometry(0.06, 0.007, 8, 34).rotateX(PI / 2), bandM, 0, -0.004, 0);
  for (const s of [-1, 1]) part(head, lathe([[0, 0], [0.02, 0], [0.02, 0.004], [0.013, 0.009], [0, 0.009]], 18).rotateZ(-s * PI / 2), bandM, s * 0.099, 0.052, -0.024);

  // 手足
  const makeLimb = (side, arm) => {
    const L1 = arm ? ARM[0] : LEG[0];
    const prof = arm
      ? [[0.002, 0.052], [0.034, 0.046], [0.052, 0.022], [0.06, -0.02], [0.066, -0.075], [0.0645, -0.13], [0.061, -L1], [0.0625, -L1 - 0.035], [0.057, -L1 - 0.072], [0.0425, -L1 - 0.1], [0.036, -L1 - 0.112], [0.04, -L1 - 0.117], [0.04, -L1 - 0.126], [0.0365, -L1 - 0.1285], [0.04, -L1 - 0.131], [0.04, -L1 - 0.14], [0.034, -L1 - 0.143], [0.02, -L1 - 0.144]]
      : [[0.002, 0.03], [0.045, 0.026], [0.064, 0], [0.0695, -0.05], [0.0645, -0.13], [0.059, -L1 + 0.01], [0.064, -L1 - 0.006], [0.059, -L1 - 0.021], [0.0645, -L1 - 0.037], [0.0585, -L1 - 0.053], [0.0635, -L1 - 0.069], [0.057, -L1 - 0.086], [0.053, -L1 - 0.12], [0.0565, -L1 - 0.128], [0.0565, -L1 - 0.14], [0.0525, -L1 - 0.144], [0.0565, -L1 - 0.148], [0.0565, -L1 - 0.16], [0.05, -L1 - 0.166], [0.047, -L1 - 0.2]];
    const m = new THREE.SkinnedMesh(limbG(prof, L1, side, arm ? 0.055 : 0.05, arm ? 54 : 64), arm ? armM : legM);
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
  for (const a of arms) {   // 黒い手袋
    const h = new Bag();
    h.put(gloveM, softBox(0.05, 0.074, 0.034, 0.016, { sx: 6, sy: 7, sz: 4 }), 0, -ARM[1] - 0.004, 0.003);
    h.put(gloveM, lathe([[0, -0.17], [0.026, -0.17], [0.029, -0.15], [0.031, -0.128], [0, -0.128]], 18));   // 手首
    h.put(gloveM, new THREE.CapsuleGeometry(0.0115, 0.026, 4, 10), -a.side * 0.026, -ARM[1] + 0.006, 0.014, [0, 0, -a.side * 0.5]);
    h.build(a.b1, { cast: true, receive: true });
  }
  for (const l of legs) {   // 靴
    l.foot = new THREE.Group();
    man.add(l.foot);
    const f = new Bag();
    f.put(bootM, softBox(0.078, 0.062, 0.142, 0.028, { sx: 8, sy: 6, sz: 12, bump: (v) => { if (v.y > 0) v.y -= 0.022 * smooth(-0.01, 0.07, v.z); } }), 0, -0.008, 0.024);
    f.put(gloveM, softBox(0.083, 0.014, 0.15, 0.007, { sx: 8, sy: 2, sz: 12 }), 0, -SOLE + 0.007, 0.024);
    f.build(l.foot, { cast: true, receive: true });
  }

  // 二本の骨で、付け根 a から先 b へ届かせる。pole = ひじ・ひざの向き
  const d = v3(); const perp = v3(); const el = v3(); const end = v3(); const ax = v3(); const ay = v3(); const az = v3();
  const m4 = new THREE.Matrix4();
  const aim = (bone, from, dir) => {
    ay.copy(dir).negate();
    az.crossVectors(ax, ay);
    bone.position.copy(from);
    bone.quaternion.setFromRotationMatrix(m4.makeBasis(ax, ay, az));
  };
  const reach = (limb, target, pole) => {
    d.copy(target).sub(limb.root);
    const len = clamp(d.length(), 0.09, (limb.L1 + limb.L2) * 0.998);
    d.normalize();
    perp.copy(pole).addScaledVector(d, -pole.dot(d));
    if (perp.lengthSq() < 1e-5) perp.set(0, 0, limb.arm ? -1 : 1).addScaledVector(d, -d.z * (limb.arm ? -1 : 1));
    perp.normalize();
    const c = clamp((limb.L1 ** 2 + len ** 2 - limb.L2 ** 2) / (2 * limb.L1 * len), -1, 1);
    el.copy(limb.root).addScaledVector(d, limb.L1 * c).addScaledVector(perp, limb.L1 * Math.sqrt(1 - c * c));
    end.copy(limb.root).addScaledVector(d, len);
    ax.crossVectors(d, perp).multiplyScalar(limb.arm ? 1 : -1).normalize();
    aim(limb.b0, limb.root, perp.copy(el).sub(limb.root).normalize());
    aim(limb.b1, el, perp.copy(end).sub(el).normalize());
    if (limb.foot) limb.foot.position.copy(end);
  };

  // ───────────────────────── 道のり

  const ANK = SOLE * S;
  const RUNG = 0.008;   // 段の太さの半分
  const lads = {
    rope: { x: rope.x, z: rope.z, y0: rope.y0 - (rope.n - 1) * rope.gap, n: rope.n, gap: rope.gap, edge: [F[0] + 0.02, TRAP.z0 - 0.009], floor: null },
    in: { x: ladder.x, z: ladder.z, y0: ladder.y0, n: ladder.n, gap: ladder.gap, edge: [HT + 0.024, zb + HATCH.dz0 - 0.008], floor: F[0] },
  };
  const OFFZ = 0.05;    // はしごの面から腰まで
  const IDLE_Y = -0.365 - rope.gap;
  const curve = (...p) => new THREE.CatmullRomCurve3(p.map((q) => v3(...q)), false, 'centripetal');
  const f0 = F[0] + 0.004;   // じゅうたんの上
  const ropeTop = 0.05;
  const inTop = HT - 0.055;
  const segs = [
    { kind: 'climb', lad: lads.rope, from: IDLE_Y, to: ropeTop, speed: 0.17 },
    { kind: 'mantle', lad: lads.rope, h: ropeTop, speed: 0.13, yaw: [PI, PI], floor: f0,
      path: curve([rope.x, ropeTop, rope.z + OFFZ], [rope.x, f0 + 0.075, rope.z + 0.045], [rope.x, f0 + 0.115, 0.215], [rope.x, f0 + STAND, 0.15]),
      plant: [v3(rope.x - 0.022, 0, 0.172), v3(rope.x + 0.022, 0, 0.15)] },
    { kind: 'walk', speed: 0.19, floor: f0, path: curve([rope.x, f0 + STAND, 0.15], [0.5, f0 + STAND, 0.03], [0.592, f0 + STAND, -0.1], [ladder.x, f0 + STAND, -0.2]) },
    { kind: 'climb', lad: lads.in, from: f0 + STAND, to: inTop, speed: 0.27, z0: -0.2 },
    { kind: 'mantle', lad: lads.in, h: inTop, speed: 0.13, yaw: [PI, PI * 1.5], floor: HT,
      path: curve([ladder.x, inTop, ladder.z + OFFZ], [ladder.x, HT + 0.03, ladder.z + OFFZ], [ladder.x - 0.02, HT + 0.085, -0.255], [0.5, HT + STAND, -0.235]),
      plant: [v3(0.508, 0, -0.212), v3(0.494, 0, -0.258)] },
    { kind: 'walk', speed: 0.19, floor: HT, narrow: true, path: curve([0.5, HT + STAND, -0.235], [0.46, HT + STAND, -0.12], [0.34, HT + STAND, -0.005], [0.17, HT + STAND, 0.045], [0, HT + STAND, 0.06]) },
  ];
  let total = 0;
  for (const g of segs) {
    g.len = g.path ? g.path.getLength() : g.to - g.from;
    g.at = total;
    total += g.len;
  }
  const END = total;
  const INSIDE = segs[2].at;    // 一階の床に立ったところ
  const KNOCK = -0.125 - IDLE_Y;    // 頭がハッチのすぐ下。手が届く
  const WAIT = rope.gap * 2;        // 頼むときに待つところ。叩いた高さから二、三段だけ下
  const LIDS = segs[3].at + segs[3].len - 0.17;   // 屋根の蓋を押し上げはじめる高さ
  const segAt = (s) => { let k = segs.length - 1; while (k > 0 && s < segs[k].at) k--; return segs[k]; };

  // いまの姿勢（目標）。手は手のひら、足はくるぶしの位置。どれもトランクの本体の座標
  const pose = () => ({ hip: v3(), yaw: 0, lean: 0, roll: 0, hand: [v3(), v3()], foot: [v3(), v3()], toe: [0, 0], pole: [v3(), v3()], knee: [v3(), v3()] });
  const P = pose();
  const Q2 = pose();
  const near = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  // 体の横・前へずらした位置
  const off = (out, p, yaw, x, y, z) => out.set(p.x + x * Math.cos(yaw) + z * Math.sin(yaw), p.y + y, p.z - x * Math.sin(yaw) + z * Math.cos(yaw));
  const A = v3(); const B = v3();

  const rungAt = (out, L, k, i, foot) => {
    const s = i ? 1 : -1;   // はしごに向かうと、左手は −x
    if (k > L.n - 1 && !foot) return out.set(L.x + s * 0.04, L.edge[0], L.edge[1]);
    if (k < 0 && L.floor !== null && foot) return out.set(L.x + s * 0.022, L.floor + ANK + 0.004, L.z + 0.085);
    const y = L.y0 + clamp(k, 0, L.n - 1) * L.gap;
    return foot ? out.set(L.x + s * 0.02, y + RUNG + ANK, L.z + 0.024) : out.set(L.x + s * 0.026, y, L.z + 0.006);
  };
  const steps = [0, 0, 0, 0];
  const mark = (j, k) => { if (steps[j] !== k) { steps[j] = k; if (Math.abs(vel) > 0.03) sfx('step'); } };
  // はしご：手足は一段おきの段を順につかむ。つかんでいるあいだは動かない
  const climb = (o, L, h, sound) => {
    for (let j = 0; j < 4; j++) {
      const i = j % 2;
      const foot = j > 1;
      const par = foot ? 1 - i : i;
      const u = (h + (foot ? -0.042 : 0.152) - L.y0) / (2 * L.gap) - par / 2;
      const k = Math.floor(u);
      const e = smooth(0.56, 1, u - k);
      rungAt(A, L, 2 * k + par, i, foot);
      rungAt(B, L, 2 * k + 2 + par, i, foot);
      const q = (foot ? o.foot : o.hand)[i].lerpVectors(A, B, e);
      q.z += Math.sin(PI * e) * (foot ? 0.014 : 0.018);
      if (sound) mark(j, k);
    }
    o.yaw = PI;
    o.lean = 0.06;
    o.roll = Math.sin(((h - L.y0) / (2 * L.gap)) * PI * 2) * 0.05;
    o.toe[0] = o.toe[1] = 0;
    for (const i of [0, 1]) {
      const s = i ? -1 : 1;
      o.pole[i].set(s * 0.45, -1, -0.25);
      o.knee[i].set(s * 0.75, 0.1, 0.7);
    }
  };
  const relax = (o, i, sw) => {
    off(o.hand[i], o.hip, o.yaw, (i ? -1 : 1) * 0.172 * S, -0.035 * S, (0.035 + sw) * S);
    o.pole[i].set((i ? -1 : 1) * 0.25, -0.1, -1);
  };
  const STRIDE = 0.13;
  const SHY = 0.05;
  let shy = 0;        // 1 = 電池は受け台にある（手前が空いている）
  // 歩き：足は床の一点に着いたまま、体が前へ進む
  const walk = (o, g, x, dir) => {
    g.path.getPointAt(clamp(x / g.len, 0, 1), o.hip);
    const tan = g.path.getTangentAt(clamp(x / g.len, 0, 1), A);
    const fw = Math.atan2(tan.x, tan.z);
    const u0 = x / STRIDE;
    for (const i of [0, 1]) {
      const u = u0 + i / 2;
      const k = Math.floor(u);
      const e = smooth(0.5, 1, u - k);
      const at = clamp((k + e - i / 2) * STRIDE + STRIDE * 0.28, 0, g.len) / g.len;
      g.path.getPointAt(at, B);
      const tn = g.path.getTangentAt(at);
      const s = (i ? -1 : 1) * dir * 0.0215;
      o.foot[i].set(B.x + tn.z * s, g.floor + ANK + Math.sin(PI * e) * 0.016, B.z - tn.x * s);
      mark(2 + i, k);
    }
    o.yaw = dir > 0 ? fw : fw + PI;
    const move = clamp(Math.abs(vel) / 0.12, 0, 1);
    // 屋根の奥：電池と持ち手の隙間は体の幅より狭いので、電池のほうを向いて、小刻みに横へ進む
    const nar = g.narrow ? smooth(g.len - 0.36, g.len - 0.24, x) : 0;
    const sd = nar * (1 - shy);
    if (sd > 0) {
      const ux = x / 0.05;
      for (const i of [0, 1]) {
        const u = ux + i / 2;
        const k = Math.floor(u);
        const e = smooth(0.4, 1, u - k);
        g.path.getPointAt(clamp((k + e - i / 2) * 0.05 + 0.0125, 0, g.len) / g.len, B);
        o.foot[i].lerp(A.set(B.x + (i ? 1 : -1) * 0.026, g.floor + ANK + Math.sin(PI * e) * 0.01, B.z), sd);
      }
      o.yaw = near(o.yaw, PI, sd);
    }
    // 電池を戻したあとは、空いたところを通って、持ち手から離れて帰る
    const dz = -SHY * nar * shy;
    o.hip.z += dz;
    o.foot[0].z += dz;
    o.foot[1].z += dz;
    o.hip.y -= 0.0035 * (0.5 + 0.5 * Math.cos(u0 * PI * 4)) * move;
    o.lean = 0.07 * move;
    o.roll = Math.sin(u0 * PI * 2) * 0.03 * move;
    for (const i of [0, 1]) {
      relax(o, i, Math.sin(u0 * PI * 2) * 0.075 * (i ? 1 : -1) * dir * move * (1 - nar * 0.8));
      if (nar > 0) o.pole[i].lerp(B.set((i ? -1 : 1) * Math.abs(Math.cos(o.yaw)), -0.3, -0.2), sd);
      o.knee[i].set((i ? -1 : 1) * 0.12, 0, 1);
    }
  };
  // 穴のふちを越えて床に上がる：手でふちを押し、左足、右足の順にのせる
  const mantle = (o, g, u) => {
    climb(o, g.lad, Math.min(g.path.getPointAt(u, o.hip).y, g.h + 0.055), false);
    g.path.getPointAt(u, o.hip);
    o.yaw = mix(g.yaw[0], g.yaw[1], smooth(0.35, 0.95, u));
    o.lean = 0.62 * Math.sin(PI * clamp(u * 1.1, 0, 1));
    for (const i of [0, 1]) {
      const on = smooth(i ? 0.5 : 0.16, i ? 0.82 : 0.44, u);
      A.set(g.plant[i].x, g.floor + ANK, g.plant[i].z);
      o.foot[i].lerp(A, on).y += Math.sin(PI * on) * 0.03;
      A.copy(o.hand[i]);
      const pole = B.copy(o.pole[i]).clone();
      relax(o, i, 0);
      const free = smooth(0.42, 0.72, u);
      o.hand[i].lerpVectors(A, o.hand[i], free);
      o.pole[i].lerpVectors(pole, o.pole[i], free);
      o.knee[i].lerp(A.set((i ? -1 : 1) * 0.12, 0, 1), on);
    }
  };

  // 縄ばしごの脇につかまって、外を向く
  const HOLD = -0.014 - 8 * rope.gap;
  const idle = (o, t, up) => {   // up = いつもの場所から、何段ぶん上でつかまるか
    const IDLE = IDLE_Y + up;
    const dr = Math.sin(t * 0.8) * 0.004;
    o.hip.set(rope.x + 0.105 + dr, IDLE + Math.sin(t * 1.1) * 0.003, rope.z + 0.045);
    o.yaw = 0.42 + Math.sin(t * 0.5) * 0.05;
    o.lean = 0;
    o.roll = -0.13 + Math.sin(t * 0.8) * 0.02;
    // 右手は縄、右足は段
    o.hand[1].set(rope.x + 0.062, IDLE + 0.148, rope.z + 0.004);
    o.pole[1].set(-0.7, -1, -0.2);
    o.foot[1].set(rope.x + 0.05, HOLD + up + RUNG + ANK, rope.z + 0.012);
    o.knee[1].set(-0.35, 0, 1);
    o.toe[1] = 0;
    // 左足はぶらり
    off(o.foot[0], o.hip, o.yaw, 0.086 * S, (-0.392 + 0.012 * Math.sin(t * 1.3)) * S, (0.03 + 0.05 * Math.sin(t * 1.3)) * S);
    o.knee[0].set(0.2, 0, 1);
    o.toe[0] = 0.5 + 0.12 * Math.sin(t * 1.3 + 0.6);
    // 左手：ふだんは下げている。手を振る、ハッチを指さす
    relax(o, 0, 0.03 + 0.02 * Math.sin(t * 0.9));
    if (wave > 0.001) {
      off(A, o.hip, o.yaw, (0.262 + 0.052 * Math.sin(t * 9)) * S, (0.51 - 0.012 * Math.abs(Math.sin(t * 9))) * S, 0.05 * S);
      o.hand[0].lerp(A, wave);
      o.pole[0].lerp(B.set(0.5, -1, -0.1), wave);
    }
    if (point > 0.001) {
      off(A, o.hip, o.yaw, 0.15 * S, (0.6 + 0.025 * Math.max(0, Math.sin(t * 5))) * S, 0.12 * S);
      o.hand[0].lerp(A, point);
      o.pole[0].lerp(B.set(1, -0.5, 0.2), point);
    }
  };

  // 電池を持ち上げて戻す。k = 経った秒
  const T = [0.9, 1.7, 2.9, 3.7, 4.4, 5.4];
  const Z0 = 0.06;
  const GO = cell.home.z - cell.away.z;   // 受け台までの、前後の距離
  const held = v3();
  const lift = (o, k, seated) => {
    const down = smooth(0, T[0], k) * (1 - smooth(T[0], T[1], k)) ;
    const low = smooth(T[2], T[3], k) * (1 - smooth(T[3], T[4], k));
    const fwd = smooth(T[1], T[2], k) * (1 - smooth(T[4], T[5], k));
    const up = smooth(T[0], T[1], k) * (1 - smooth(T[2], T[3], k));
    const back = SHY * (seated ? 1 : 0) * smooth(T[4], T[5], k);   // 戻したあとは、少し手前で止まる
    o.hip.set(0, HT + STAND - 0.066 * down - 0.036 * low - 0.012 * up, Z0 + GO * fwd - back);
    o.yaw = PI;
    o.lean = 0.95 * down + 0.62 * low - 0.16 * up;
    o.roll = 0;
    // 電池は、手に付いて動く
    held.set(0, mix(cell.away.y, cell.home.y, fwd) + 0.112 * up, cell.away.z + GO * smooth(T[1], T[2], k));
    if (k > T[2]) held.y = cell.home.y + 0.112 * up;
    const grip = smooth(0, 0.6, k) * (1 - smooth(T[3] + 0.08, T[4], k));
    for (const i of [0, 1]) {
      const s = i ? 1 : -1;
      relax(o, i, 0);
      o.pole[i].set((i ? -1 : 1), -0.3, -0.2);
      A.set(s * 0.066, held.y - 0.016 - 0.012 * up, (seated ? cell.home.z : held.z) + 0.055 - 0.012 * up);
      o.hand[i].lerp(A, grip);
      o.pole[i].lerp(B.set((i ? -1 : 1) * 0.8, -0.8, -0.3), grip);
      o.knee[i].set((i ? -1 : 1) * 0.55, 0, 1);
      // 小刻みに三歩
      const u = (fwd * -GO) / 0.11 + i / 2;
      const n = Math.floor(u);
      const e = smooth(0.45, 1, u - n);
      const z = Z0 - back - clamp((n + e - i / 2) * 0.11 + 0.012, 0, -GO);
      o.foot[i].set(s * 0.026, HT + ANK + Math.sin(PI * e) * 0.012 * (fwd > 0.001 && fwd < 0.999 ? 1 : 0), z);
      o.toe[i] = 0;
    }
  };

  // ───────────────────────── 吹き出し

  const bubbleTex = (lines, w, h) => [1, -1].map((side) => paint(w, h, (g) => {
    const m = 14;
    const bh = h - 58;
    const tx = side > 0 ? 70 : w - 70;
    g.beginPath();
    rr(g, m, m, w - m * 2, bh - m, 54);
    g.lineJoin = 'round';
    g.lineWidth = 18;
    g.strokeStyle = '#1c2a4e';
    const tail = () => { g.beginPath(); g.moveTo(tx - 4 * side, bh - 26); g.quadraticCurveTo(tx + 4 * side, h - 30, tx - 46 * side, h - 14); g.quadraticCurveTo(tx + 40 * side, h - 20, tx + 58 * side, bh - 26); };
    g.stroke();
    tail(); g.stroke();
    g.fillStyle = '#f6efdf';
    g.beginPath(); rr(g, m, m, w - m * 2, bh - m, 54); g.fill();
    tail(); g.fill();
    g.fillStyle = '#1c2a4e';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `900 84px ${F_GOTHIC}`;
    lines.forEach((ln, i) => g.fillText(ln, w / 2, m + (bh - m) / 2 + 4 + (i - (lines.length - 1) / 2) * 98));
  }));
  const SAY = {
    hi: { w: 300, h: 232, lines: ['Hi!'] },
    ask: { w: 660, h: 330, lines: ['Could you open', 'the hatch?'] },
  };
  for (const k of Object.keys(SAY)) {
    const b = SAY[k];
    b.tex = bubbleTex(b.lines, b.w, b.h);
    ctx.redraws.push(() => { b.tex = bubbleTex(b.lines, b.w, b.h); shown = ''; });
  }
  let shown = '';
  const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false }));
  bubble.renderOrder = 50;
  bubble.visible = false;
  ctx.root.parent.add(bubble);
  let say = '';
  let sayT = 0;      // 残り時間
  let pop = 0;
  const speak = (k, sec) => {
    if (say !== k || sayT <= 0) { pop = Math.min(pop, 0.35); sfx('voice'); }
    say = k;
    sayT = sec;
  };
  // 見ている人の位置（前のコマのもの）
  const eye = { p: v3(0, 1, 6), r: v3(1, 0, 0), u: v3(0, 1, 0), tan: 0.27, m: new THREE.Matrix4() };
  helm.frustumCulled = false;
  helm.onBeforeRender = (r, sc, cam) => {
    if (!cam.isPerspectiveCamera) return;
    eye.p.setFromMatrixPosition(cam.matrixWorld);
    eye.r.setFromMatrixColumn(cam.matrixWorld, 0);
    eye.u.setFromMatrixColumn(cam.matrixWorld, 1);
    eye.tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    eye.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  };

  // ───────────────────────── 気持ちと動き

  let s = 0;
  let vel = 0;
  let work = 0;       // 電池の作業の、経った秒
  let hang = 1;       // 1 = つかまって外を向いている
  let wave = 0;
  let waveT = 0;
  let point = 0;
  let lost = 0;       // 電池が外れてからの秒
  let tried = false;  // ハッチを叩いてみて、開かないとわかった
  let rap = 0;        // 叩いている、経った秒
  let hello = false;
  let nag = 0;
  const cur = pose();
  let first = true;
  const look = { y: 0, x: 0 };
  const wp = v3(); const wq = new THREE.Quaternion(); const inv = new THREE.Matrix4(); const e3 = new THREE.Euler();
  const greet = () => { waveT = 2.6; speak('hi', 3); };

  // 押すと、そばへ寄って、手を振って挨拶する。頼みごとの最中なら、もう一度頼む
  const box = add(man, new THREE.BoxGeometry(0.44, 1.02, 0.4), M.dark, 0, 0.03, 0);
  box.visible = false;
  hit(box, 'man', 0, anchor(body, rope.x + 0.17, IDLE_Y + 0.03, rope.z + 0.045, 0.42, 0.05), 0.5);
  box.userData.nocard = true;
  box.userData.tap = () => { if (asking()) speak('ask', 6); else if (hang > 0.9 && !need()) { greet(); return 'look'; } else sfx('voice'); return ''; };

  const need = () => cell.st !== 'in';
  const opened = () => hatch.lid > 0.96;
  const atDoor = () => s <= INSIDE + 1e-4 && s >= INSIDE - 1e-4;
  const asking = () => tried && !opened() && ((s === WAIT && need() && hang > 0.75) || (atDoor() && !need() && !work && rap === 0));
  const RAPS = [0.45, 0.72, 0.99, 1.95, 2.2];   // とんとんとん……とんとん
  const RAP_END = 3.1;
  // 叩く手の、面からの離れ（0 = 当たっている）
  const gap = (k) => { let m = 1; for (const r of RAPS) m = Math.min(m, Math.abs(k - r) / 0.11); return smooth(0, 1, m); };


  ticks.push((t, dt) => {
    // ── どこへ向かうか
    shy = clamp(shy + (cell.st === 'in' ? dt : -dt) / 0.6, 0, 1);
    lost = need() ? lost + (cell.st === 'out' ? dt : 0) : 0;
    let goal = s;
    if (work > 0) goal = END;
    else if (cell.st === 'out' && lost > 0.7) goal = END;
    else if (cell.st === 'in') goal = 0;
    if (opened()) { tried = false; rap = 0; }
    if (goal > s && s <= KNOCK + 1e-4 && !opened()) goal = tried ? WAIT : KNOCK;          // 閉じている：叩けるところまで
    if (goal < INSIDE && s >= INSIDE - 1e-4 && !opened()) goal = INSIDE;               // 中から外へも同じ
    if (goal !== s && (s === 0 || s === WAIT) && hang > 0.02) goal = s;                                  // つかまる手を、まだ替えていない
    const away = cell.st === 'out' && lost > 0.7 && !(tried && !opened());
    hatch.lock = hatch.lid > 0.5 && s > KNOCK + 0.012 && (s < INSIDE - 1e-3 || (s < INSIDE + 0.03 && goal > s));
    if (hatch.lock) hatch.open = true;     // 通っているあいだは、閉められない
    // ハッチを叩く
    const under = Math.abs(s - KNOCK) < 1e-4 && away;
    const above = atDoor() && !need() && !work;
    if (!opened() && !tried && (under || above)) {
      const was = rap;
      rap += dt;
      for (const r of RAPS) if (was < r && rap >= r) { sfx('knock'); hatch.jolt = 1; }
      if (rap >= RAP_END) { rap = 0; tried = true; }
    } else if (!above && !under) rap = 0;

    let g = segAt(s);
    const err = Math.abs(Math.atan2(Math.sin(P.yaw - cur.yaw), Math.cos(P.yaw - cur.yaw)));
    let want = Math.sign(goal - s) * g.speed * Math.min(1, Math.abs(goal - s) / 0.05 + 0.12);
    want *= 1 - smooth(0.35, 1.1, err);    // 向きが変わるあいだは、足を止める
    if (roof.k < 0.85 && s > LIDS && s < segs[4].at + 0.06) want *= want > 0 ? 0 : 1;   // 蓋が起きるのを待つ
    vel += (want - vel) * Math.min(1, dt * 8);
    const s1 = s + vel * dt;
    s = (goal - s) * (goal - s1) <= 0 ? goal : clamp(s1, 0, END);
    if (s === goal) vel *= 1 - Math.min(1, dt * 8);
    roof.open = s > LIDS;
    g = segAt(s);

    // 屋根で電池を持ち上げる
    if (s === END && (work > 0 || (cell.settled && Math.abs(err) < 0.15))) {
      const was = work;
      if (cell.st === 'held' && work < T[0]) work = Math.max(0, work - dt * 2);
      else work += dt;
      if (was < T[0] && work >= T[0]) { if (cell.st === 'out') cell.take(); else work = 0; }
      if (was < T[3] && work >= T[3] && cell.st === 'man') cell.seat();
      if (work >= T[5]) work = 0;
    }

    // ── 姿勢の目標
    const ready = (s === 0 && !away) || (s === WAIT && tried && !opened() && need());
    hang = clamp(hang + (ready ? dt : -dt) / 0.7, 0, 1);
    const dirW = goal < s || (goal === s && g.kind === 'walk' && !need()) ? -1 : 1;
    if (work > 0 || (s === END && need())) lift(P, work, cell.st === 'in');
    else if (g.kind === 'climb') {
      const h = g.from + (s - g.at);
      climb(P, g.lad, h, true);
      P.hip.set(g.lad.x, h, g.lad.z + OFFZ);
      if (g.z0) P.hip.z = mix(g.z0, P.hip.z, smooth(0, 0.07, s - g.at));
    } else if (g.kind === 'mantle') mantle(P, g, clamp((s - g.at) / g.len, 0, 1));
    else walk(P, g, s - g.at, dirW);
    if (rap > 0) {
      const k = smooth(0, 0.35, rap) * (1 - smooth(RAP_END - 0.4, RAP_END, rap));
      const q = gap(rap);
      if (s < INSIDE - 0.01) {   // 下から：左手で叩く
        P.hand[0].lerp(A.set(rope.x - 0.03, F[0] - 0.009 - 0.03 * q, rope.z + 0.058), k);
        P.pole[0].lerp(B.set(0.8, -0.6, -0.4), k);
      } else {                   // 上から：かがんで叩く
        P.yaw = 0;
        P.hip.y -= 0.06 * k;
        P.lean = 0.9 * k;
        P.hand[1].lerp(A.set(rope.x - 0.022, F[0] + 0.034 + 0.03 * q, 0.252), k);
        P.pole[1].lerp(B.set(-0.8, 0.3, -0.6), k);
      }
    } else if (asking() && atDoor()) P.yaw = 0.5;    // 一階で待つときは、こちらを向く
    if (hang > 0) {
      idle(Q2, t, s);
      const k = smooth(0, 1, hang);
      P.hip.lerp(Q2.hip, k);
      P.yaw = near(Q2.yaw, P.yaw, 1 - k);
      P.lean = mix(P.lean, Q2.lean, k);
      P.roll = mix(P.roll, Q2.roll, k);
      for (const i of [0, 1]) {
        P.hand[i].lerp(Q2.hand[i], k);
        P.foot[i].lerp(Q2.foot[i], k);
        P.pole[i].lerp(Q2.pole[i], k);
        P.knee[i].lerp(Q2.knee[i], k);
        P.toe[i] = mix(P.toe[i], Q2.toe[i], k);
      }
    }

    // ── いまの体を、目標へなめらかに寄せる
    const f = first ? 1 : 1 - Math.exp(-dt * 13);
    const fs = first ? 1 : 1 - Math.exp(-dt * 9);
    cur.hip.lerp(P.hip, f);
    cur.yaw = first ? P.yaw : near(cur.yaw, P.yaw, 1 - Math.exp(-dt * 5.5));
    cur.lean += (P.lean - cur.lean) * fs;
    cur.roll += (P.roll - cur.roll) * fs;
    for (const i of [0, 1]) {
      cur.hand[i].lerp(P.hand[i], first ? 1 : 1 - Math.exp(-dt * 16));
      cur.foot[i].lerp(P.foot[i], first ? 1 : 1 - Math.exp(-dt * 16));
      cur.pole[i].lerp(P.pole[i], f);
      cur.knee[i].lerp(P.knee[i], f);
      cur.toe[i] += (P.toe[i] - cur.toe[i]) * f;
    }
    first = false;
    if (cell.st === 'man') cell.carry(held);

    // 縄ばしごの揺れに乗せる
    const swayW = clamp((rope.knot.y - cur.hip.y) / 0.12, 0, 1);
    const sway = (p) => { if (p.y < rope.knot.y) p.sub(rope.knot).applyEuler(rope.group.rotation).add(rope.knot); return p; };
    man.position.copy(sway(wp.copy(cur.hip)));
    man.quaternion.setFromEuler(e3.set(cur.lean, cur.yaw, cur.roll, 'YXZ'));
    if (swayW > 0) man.quaternion.premultiply(wq.setFromEuler(e3.set(rope.group.rotation.x * swayW, 0, rope.group.rotation.z * swayW)));
    man.updateMatrix();
    inv.copy(man.matrix).invert();
    for (const i of [0, 1]) {
      reach(arms[i], sway(wp.copy(cur.hand[i])).applyMatrix4(inv), cur.pole[i]);
      reach(legs[i], sway(wp.copy(cur.foot[i])).applyMatrix4(inv), cur.knee[i]);
      legs[i].foot.rotation.set(-cur.lean + cur.toe[i], 0, -cur.roll);
    }

    // ── 顔の向き：待っているときは、見ている人のほう。頼むときは、ときどきハッチを見上げる
    man.updateWorldMatrix(true, false);
    const ask = asking();
    let ly = 0;
    let lx = rap > 0 ? (s < INSIDE - 0.01 ? -0.6 : 0.4) : work > 0 ? 0.35 : g.kind === 'climb' && hang < 0.5 ? -0.3 : 0;
    if (hang > 0.5 || ask) {
      if (ask && t % 4.2 < 1.3) { ly = hang > 0.5 ? -0.7 : 0.5; lx = hang > 0.5 ? -0.75 : 0.5; }
      else {
        wp.copy(eye.p).applyMatrix4(inv.copy(man.matrixWorld).invert()).sub(head.position);
        ly = clamp(Math.atan2(wp.x, wp.z), -1.15, 1.15);
        lx = clamp(-Math.atan2(wp.y, Math.hypot(wp.x, wp.z)), -0.5, 0.45);
      }
    }
    look.y += (ly - look.y) * Math.min(1, dt * 5);
    look.x += (lx - look.x) * Math.min(1, dt * 5);
    head.rotation.set(look.x, look.y, 0, 'YXZ');

    // ── ことば
    if (!hello && t > 2.2) { hello = true; if (!need()) greet(); }
    waveT = Math.max(0, waveT - dt);
    wave += ((waveT > 0 && !ask ? 1 : 0) - wave) * Math.min(1, dt * 7);
    point += ((ask && s === WAIT ? 1 : 0) - point) * Math.min(1, dt * 7);
    if (ask) {
      nag -= dt;
      if (nag <= 0) { speak('ask', 6.5); nag = 9; }
    } else {
      nag = 0;
      if (say === 'ask') sayT = Math.min(sayT, 0.15);
    }
    if (say === 'hi' && need()) sayT = Math.min(sayT, 0.15);
    sayT = Math.max(0, sayT - dt);
    pop = clamp(pop + (sayT > 0 ? dt / 0.28 : -dt / 0.16), 0, 1);
    bubble.visible = pop > 0.01 && !!say;
    if (bubble.visible) {
      const b = SAY[say];
      head.updateWorldMatrix(false, false);
      wp.set(0, 0.205, 0).applyMatrix4(head.matrixWorld);
      const dist = Math.max(0.3, wp.distanceTo(eye.p));
      const px = (dist * eye.tan * 2 * 0.0262) / 84;    // 画面の高さに対して、いつも同じ大きさの字
      A.copy(wp).applyMatrix4(eye.m);
      const side = A.x > 0.55 ? -1 : 1;                 // 右の端では、左へ出す
      const key = say + side;
      if (key !== shown) { shown = key; bubble.material.map = b.tex[side > 0 ? 0 : 1]; bubble.material.needsUpdate = true; }
      const k = pop < 1 ? 1 - (1 - pop) ** 2 * Math.cos(pop * 5) : 1;
      bubble.center.set(side > 0 ? 24 / b.w : 1 - 24 / b.w, 14 / b.h);
      bubble.scale.set(b.w * px * k, b.h * px * k, 1);
      bubble.position.copy(wp).addScaledVector(eye.r, side * 0.034).addScaledVector(eye.u, 0.012);
    }
  });

  ctx.man = { get tried() { return tried; }, get rap() { return rap; }, KNOCK, cur, cell, hatch, roof, get s() { return s; }, get work() { return work; }, END, INSIDE, get say() { return pop > 0.5 ? say : ''; }, segs };
}
