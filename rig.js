// 屋根の上（煙突・アンテナ・推進器・電池）と、下に垂らした物（縄ばしご・灯り）。

import * as THREE from 'three';
import { add, glow, rboxG, Bag, glowTexture, mat, paint } from './kit.js';
import { PI, v3, lathe, tube, rod, ballG } from './parts.js';


export function buildRig(ctx) {
  const { body, root, B, M, ticks, halo, state, rivets, hit, anchor, decal, audio } = ctx;
  const sfx = (name) => { if (audio) audio.sfx(name); };
  const { W, HT, ZC, zf, stove } = ctx.dims;   // ZC：閉じたときの奥行きのまんなか
  const rv = rivets.get(body);
  const bell = mat(0x2a2d36, { metalness: 0.85, roughness: 0.42, side: THREE.DoubleSide });

  // 噴射の強さ。電池を外すとしぼんで止まり、戻すと咳きこみながら点く
  let thrust = 1;
  let sent = 1;
  ticks.push((t, dt) => {
    const want = state.power === false ? 0 : 1;
    thrust += (want - thrust) * (1 - Math.exp(-dt * (want ? 2.4 : 4.2)));
    if (Math.abs(want - thrust) < 0.004) thrust = want;
    const q = Math.round(thrust * 20) / 20;
    if (q !== sent) { sent = q; if (audio) audio.thrust(q); }
  });
  const burn = (t) => thrust * (thrust < 0.7 && state.power !== false && Math.sin(t * 41) + Math.sin(t * 27) > 0.7 ? 0.35 : 1);
  // 炎：弱いほど短く、噴射口へ引っこむ
  const flameOut = (flame, core, y0, t, k, wave) => {
    const b = burn(t);
    flame.forEach((f, i) => {
      f.sp.visible = b > 0.01;
      f.sp.position.y = y0 + (f.y - y0) * b;
      f.sp.scale.set(f.w * (0.94 + 0.06 * k) * (0.55 + 0.45 * b), Math.max(0.001, f.h * k * (i === 1 ? wave : 1) * b), 1);
      f.sp.material.opacity = f.o * k * b;
    });
    core.visible = b > 0.03;
    core.scale.setScalar(Math.max(0.001, 0.35 + 0.65 * b));
  };

  // ── 煙突：屋根を抜けて、雨よけの笠をかぶる
  const px = stove.x - 0.03;
  const pz = stove.z - 0.03;
  B.put(M.brass, lathe([[0.03, 0], [0.064, 0], [0.066, 0.006], [0.042, 0.02], [0.031, 0.032], [0.026, 0.032]], 18), px, HT, pz);
  B.put(M.iron, lathe([[0.024, 0], [0.024, 0.1], [0.0285, 0.1], [0.0285, 0.113], [0.024, 0.113], [0.024, 0.212], [0.031, 0.212], [0.031, 0.226], [0.021, 0.226]], 16), px, HT + 0.02, pz);
  for (let k = 0; k < 3; k++) {
    const c = Math.cos(k * 2.094 + 0.4);
    const s = Math.sin(k * 2.094 + 0.4);
    B.put(M.iron, rod(v3(px + c * 0.026, HT + 0.24, pz + s * 0.026), v3(px + c * 0.036, HT + 0.288, pz + s * 0.036), 0.003, 0.003, 5));
  }
  B.put(M.iron, lathe([[0, 0.018], [0.05, 0], [0.06, 0], [0.052, 0.009], [0.02, 0.03], [0.006, 0.036], [0, 0.046]], 18), px, HT + 0.284, pz);
  const top = v3(px, HT + 0.3, pz);
  // 煙。進む向きの後ろへ流れる
  const smoke = [];
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xaab6d6, transparent: true, opacity: 0, depthWrite: false }));
    root.add(s);
    smoke.push(s);
  }
  ticks.push((t) => {
    smoke.forEach((s, i) => {
      const p = (t * 0.16 + i / smoke.length) % 1;
      s.position.set(top.x - p * p * 1.5 + Math.sin(t * 0.9 + i * 2) * 0.04 * p, top.y + p * 0.95, top.z + Math.sin(i * 3.1) * 0.12 * p);
      s.scale.setScalar(0.1 + p * 0.62);
      s.material.opacity = Math.sin(p * PI) ** 0.8 * 0.26 * Math.min(1, state.opened * 3);
    });
  });

  // ── アンテナと、ゆっくり回る皿
  const ax = -0.58;
  const az = -0.2;
  B.put(M.brass, lathe([[0, 0], [0.032, 0], [0.032, 0.006], [0.015, 0.015], [0.011, 0.034], [0, 0.034]], 14), ax, HT, az);
  B.put(M.iron, rod(v3(ax, HT + 0.02, az), v3(ax, HT + 0.5, az), 0.0075, 0.003, 6));
  for (const [y, len] of [[0.27, 0.17], [0.335, 0.125], [0.395, 0.085]]) {
    B.put(M.steel, rod(v3(ax - len / 2, HT + y, az), v3(ax + len / 2, HT + y, az), 0.0028, 0.0028, 5));
    for (const e of [-1, 1]) B.put(M.brass, ballG(0.0055, 8), ax + e * len / 2, HT + y, az);
    B.put(M.cream, lathe([[0, -0.008], [0.008, -0.006], [0.01, 0], [0.008, 0.006], [0, 0.008]], 8), ax, HT + y, az);
  }
  for (const [dx, dz] of [[-0.13, 0.13], [0.15, 0.12]]) B.put(M.iron, rod(v3(ax, HT + 0.23, az), v3(ax + dx, HT + 0.004, az + dz), 0.0014, 0.0014, 4));
  const beacon = add(body, ballG(0.012, 8), glow(0xff4030, 2.6), ax, HT + 0.512, az);
  const beaconH = halo(body, 0xff4030, 0.22, 0.6, ax, HT + 0.512, az);
  ticks.push((t) => { const on = t % 1.6 < 0.22 && state.pw > 0.5; beacon.visible = on; beaconH.visible = on; });
  {
    B.put(M.iron, rod(v3(ax, HT + 0.16, az), v3(ax, HT + 0.16, az + 0.12), 0.004, 0.003, 5));
    B.put(M.iron, rod(v3(ax, HT + 0.158, az + 0.12), v3(ax, HT + 0.2, az + 0.12), 0.003, 0.003, 5));
    const spin = new THREE.Group();
    spin.position.set(ax, HT + 0.2, az + 0.12);
    body.add(spin);
    const sb = new Bag();
    const dishM = mat(0xe9e2d0, { roughness: 0.5, side: THREE.DoubleSide });
    sb.put(M.brass, ballG(0.007, 8));
    sb.put(dishM, lathe([[0, 0], [0.016, 0.002], [0.032, 0.009], [0.045, 0.021]], 18), 0, 0.012, 0.004, [1.05, 0, 0]);
    sb.put(M.steel, rod(v3(0, 0.014, 0.006), v3(0, 0.038, 0.047), 0.0015, 0.0015, 4));
    sb.put(M.brass, ballG(0.005, 8), 0, 0.038, 0.047);
    sb.build(spin, { cast: false, receive: false });
    ticks.push((t, dt) => { spin.rotation.y -= dt * 0.7 * state.pw; });
  }

  // ── 推進器：青い噴射で、ゆっくり進んでいる
  for (const s of [-1, 1]) {
    const base = v3(s * 0.62, HT, ZC);
    const pod = v3(s * 1.04, HT + 0.3, ZC);
    B.put(M.brass, lathe([[0, 0], [0.044, 0], [0.044, 0.008], [0.03, 0.017], [0.024, 0.034], [0, 0.034]], 16), base.x, HT, base.z);
    for (let k = 0; k < 4; k++) rv.push([base.x + Math.cos(k * PI / 2 + 0.78) * 0.035, HT + 0.009, base.z + Math.sin(k * PI / 2 + 0.78) * 0.035]);
    B.put(M.brass, tube([v3(base.x, HT + 0.02, ZC), v3(s * 0.655, HT + 0.12, ZC), v3(s * 0.78, HT + 0.225, ZC), v3(s * 0.93, HT + 0.262, ZC), v3(s * 1.03, HT + 0.258, ZC)], (u) => 0.021 - 0.007 * u, { radial: 10, steps: 20 }));
    B.put(M.brass, rod(v3(s * (W / 2 + 0.016), HT - 0.15, ZC), v3(s * 0.85, HT + 0.243, ZC), 0.0095, 0.007, 7));
    B.put(M.brass, rboxG(0.012, 0.074, 0.055, 0.004), s * (W / 2 + 0.006), HT - 0.15, ZC);   // 当て木（上端 1.883）より上の、平らな面に留める
    for (const dy of [-0.025, 0.025]) rv.push([s * (W / 2 + 0.0125), HT - 0.15 + dy, ZC]);
    B.put(M.brass, ballG(0.016, 10), s * 0.85, HT + 0.243, ZC);
    // 本体：上は丸いふた、下は釣り鐘の噴射口
    B.put(M.iron, lathe([[0, -0.05], [0.03, -0.05], [0.041, -0.034], [0.047, -0.008], [0.047, 0.04], [0.041, 0.056], [0.03, 0.064], [0, 0.064]], 18), pod.x, pod.y, pod.z);
    B.put(M.brass, lathe([[0, 0.062], [0.03, 0.062], [0.027, 0.074], [0.016, 0.084], [0, 0.087]], 16), pod.x, pod.y, pod.z);
    for (const y of [-0.008, 0.012, 0.032]) B.put(M.brass, new THREE.TorusGeometry(0.0475, 0.0035, 6, 22), pod.x, pod.y + y, pod.z, [PI / 2, 0, 0]);
    for (let k = 0; k < 6; k++) B.put(M.copper, rod(v3(pod.x + Math.cos(k * 1.047) * 0.043, pod.y - 0.03, pod.z + Math.sin(k * 1.047) * 0.043), v3(pod.x + Math.cos(k * 1.047) * 0.036, pod.y - 0.095, pod.z + Math.sin(k * 1.047) * 0.036), 0.0032, 0.0032, 5));
    B.put(bell, lathe([[0.058, -0.15], [0.054, -0.125], [0.041, -0.085], [0.027, -0.05], [0.022, -0.05], [0.036, -0.085], [0.049, -0.125], [0.053, -0.15], [0.058, -0.15]], 20), pod.x, pod.y, pod.z);
    B.put(M.brass, new THREE.TorusGeometry(0.056, 0.004, 6, 24), pod.x, pod.y - 0.15, pod.z, [PI / 2, 0, 0]);
    const core = add(body, new THREE.CircleGeometry(0.034, 20), glow(0x9fe4ff, 3.2), pod.x, pod.y - 0.1, pod.z);
    core.rotation.x = PI / 2;
    const flame = [];
    for (const [dy, w, h, o] of [[-0.2, 0.15, 0.2, 0.9], [-0.3, 0.12, 0.42, 0.5], [-0.13, 0.26, 0.26, 0.35]]) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0x58b8ff, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.position.set(pod.x, pod.y + dy, pod.z);
      sp.scale.set(w, h, 1);
      body.add(sp);
      flame.push({ sp, w, h, o, y: sp.position.y });
    }
    const c = s < 0 ? 0xff3838 : 0x38ff80;
    const nav = add(body, ballG(0.011, 8), glow(c, 2.4), pod.x + s * 0.056, pod.y + 0.02, pod.z);
    const navH = halo(body, c, 0.18, 0.5, pod.x + s * 0.056, pod.y + 0.02, pod.z);
    ticks.push((t) => {
      const k = 0.86 + 0.09 * Math.sin(t * 23 + s) + 0.05 * Math.sin(t * 7.3 + s * 2);
      flameOut(flame, core, pod.y - 0.1, t, k, 0.9 + 0.2 * Math.sin(t * 1.3 + s));
      const on = (t + (s < 0 ? 0 : 0.8)) % 1.6 < 0.9 && state.pw > 0.5;
      nav.visible = on;
      navH.visible = on;
    });
  }

  // ── 屋根の電池：受け台に寝かせてあり、＋と－の端子から線が屋根の中へ入っている。
  //    つかんで外すと、トランクの電気が消える。受け台へ戻すと、また点く
  {
    const CX = 0;          // 取っ手のうしろ、左右のまんなか
    const CZ = -0.165;
    const CR = 0.056;
    const HOME = v3(CX, HT + 0.012 + CR + 0.004, CZ);
    const AWAY = v3(CX, HT + CR, CZ + 0.136);     // 外したときに置く、受け台のすぐ手前（持ち手との間に、人が立てるだけ空ける）
    // 受け台：鉄の台、真鍮の受け、両端の端子板
    B.put(M.iron, rboxG(0.47, 0.012, 0.15, 0.004), CX, HT + 0.006, CZ);
    for (const e of [-1, 1]) {
      B.put(M.brass, new THREE.TorusGeometry(CR + 0.005, 0.006, 6, 16, PI), CX + e * 0.085, HOME.y, CZ, [0, PI / 2, PI]);
      for (const sz of [-1, 1]) B.put(M.brass, rboxG(0.014, 0.05, 0.012, 0.003), CX + e * 0.085, HT + 0.036, CZ + sz * (CR + 0.005));
    }
    const PXp = CX + 0.196;   // ＋の端子板（電池の頭の突起が当たる）
    const PXm = CX - 0.212;   // －の端子板（ばねで押している）
    for (const x of [PXp, PXm]) {
      B.put(M.brass, rboxG(0.012, 0.118, 0.092, 0.003), x, HT + 0.07, CZ);
      B.put(M.brass, rboxG(0.03, 0.012, 0.092, 0.003), x, HT + 0.017, CZ);
    }
    B.put(M.steel, lathe([[0, 0], [0.022, 0], [0.022, 0.004], [0, 0.005]], 12), PXp - 0.006, HOME.y, CZ, [0, 0, PI / 2]);
    {
      // ばね：端子板から電池の底へ、すぼまりながら巻く
      const pts = [];
      for (let k = 0; k <= 50; k++) {
        const u = k / 50;
        const a = u * PI * 2 * 4.5;
        const r = 0.036 - 0.014 * u;
        pts.push(v3(PXm + 0.006 + u * 0.034, HOME.y + Math.cos(a) * r, CZ + Math.sin(a) * r));
      }
      B.put(M.steel, tube(pts, 0.0034, { radial: 5, steps: 110 }));
    }
    // 端子のねじと、屋根の中へ入っていく線（＋は赤、－は黒）
    for (const [x, m, e] of [[PXp, M.rust, 1], [PXm, M.dark, -1]]) {
      const tx = x + e * 0.008;
      const tz = CZ + 0.03;
      B.put(M.brass, lathe([[0, 0], [0.011, 0], [0.011, 0.005], [0.0065, 0.007], [0.0065, 0.014], [0, 0.015]], 10), tx - e * 0.002, HT + 0.108, tz, [0, 0, -e * PI / 2]);
      B.put(m, tube([v3(tx + e * 0.008, HT + 0.108, tz), v3(tx + e * 0.03, HT + 0.1, tz + 0.006), v3(tx + e * 0.042, HT + 0.05, tz + 0.03), v3(tx + e * 0.04, HT + 0.014, tz + 0.07), v3(tx + e * 0.02, HT + 0.012, tz + 0.105), v3(tx + e * 0.006, HT + 0.006, tz + 0.118), v3(tx + e * 0.004, HT - 0.006, tz + 0.12)], 0.0052, { radial: 7, steps: 40 }));
      B.put(M.brass, new THREE.TorusGeometry(0.0095, 0.0036, 6, 14), tx + e * 0.004, HT + 0.002, tz + 0.12, [PI / 2, 0, 0]);
      B.put(M.iron, lathe([[0, 0], [0.017, 0], [0.017, 0.003], [0, 0.004]], 12), tx + e * 0.004, HT, tz + 0.12);
    }

    // 電池そのもの：赤い胴、鋼の両端、＋の突起
    const cell = new THREE.Group();
    cell.position.copy(HOME);
    body.add(cell);
    const cb = new Bag();
    const along = [0, 0, -PI / 2];   // 軸を x に寝かせる（+y → +x）
    cb.put(M.rust, lathe([[0.05, -0.168], [CR, -0.16], [CR, 0.13], [0.052, 0.142]], 24), 0, 0, 0, along);
    cb.put(M.steel, lathe([[0, -0.172], [0.046, -0.172], [0.05, -0.168], [0.05, -0.166], [0, -0.166]], 24), 0, 0, 0, along);
    cb.put(M.steel, lathe([[0.052, 0.142], [0.05, 0.15], [0.024, 0.153], [0.02, 0.156], [0.02, 0.178], [0.016, 0.182], [0, 0.182]], 24), 0, 0, 0, along);
    cb.put(M.cream, new THREE.CylinderGeometry(CR + 0.0006, CR + 0.0006, 0.07, 28, 1, true), -0.02, 0, 0, along);
    cb.put(M.dark, new THREE.CylinderGeometry(CR + 0.0006, CR + 0.0006, 0.012, 28, 1, true), 0.118, 0, 0, along);
    cb.build(cell, { cast: true, receive: true });
    // ＋と－の印
    const mark = (plus, x) => {
      const t = paint(64, 64, (g) => {
        g.clearRect(0, 0, 64, 64);
        g.fillStyle = '#efe6cf';
        g.fillRect(14, 27, 36, 10);
        if (plus) g.fillRect(27, 14, 10, 36);
      });
      for (const a of [0.75, -0.35]) {
        const m = decal(t, 0.04, 0.04);
        m.position.set(x, Math.sin(a) * (CR + 0.0012), Math.cos(a) * (CR + 0.0012));
        m.rotation.x = -a;
        cell.add(m);
      }
    };
    mark(true, 0.085);
    mark(false, -0.115);
    const grip = add(cell, new THREE.CylinderGeometry(CR + 0.004, CR + 0.004, 0.36, 12).rotateZ(PI / 2), M.dark, 0.005, 0, 0);
    grip.visible = false;
    hit(grip, 'cell', 0, anchor(body, CX, HT + 0.06, CZ + 0.06, 0, 0.5), 1.1);
    grip.userData.nocard = true;

    // つかむ：見ている向きに垂直な面の上を、指についてくる。受け台の近くまで来ると、はまる
    let st = 'in';   // in = 受け台、held = 手、out = 外して屋根に置いてある
    const hand = v3();
    const to = HOME.clone();
    const lay = AWAY.clone();
    const m4 = new THREE.Matrix4();
    const o = v3();
    const d = v3();
    const nrm = v3();
    const p0 = v3();
    const at0 = v3();
    let over = true;
    let roll = 0;
    state.power = true;
    // 宇宙服の人（man.js）が持ち上げて、受け台へ戻す
    ctx.cell = {
      home: HOME, away: AWAY, r: CR,
      get st() { return st; },
      get settled() { return st === 'out' && to.distanceTo(AWAY) < 0.004; },
      take() { st = 'man'; sfx('lift'); },
      carry(p) { hand.copy(p); },
      seat() { st = 'in'; to.copy(HOME); state.power = true; sfx('place'); },
    };
    grip.userData.grab = {
      can: () => st !== 'man',
      start(ray) {
        m4.copy(body.matrixWorld).invert();
        nrm.copy(ray.direction).transformDirection(m4).negate();
        at0.copy(cell.position);
        hand.copy(cell.position);
        st = 'held';
        over = false;
        if (state.power) { state.power = false; sfx('lift'); }
      },
      move(ray) {
        m4.copy(body.matrixWorld).invert();
        o.copy(ray.origin).applyMatrix4(m4);
        d.copy(ray.direction).transformDirection(m4);
        const k = d.dot(nrm);
        if (Math.abs(k) < 1e-4) return;
        hand.copy(o).addScaledVector(d, at0.clone().sub(o).dot(nrm) / k);
        hand.y = Math.max(hand.y, HT + CR + 0.004);
        const was = over;
        over = d.clone().cross(p0.copy(HOME).setY(HOME.y + 0.03).sub(o)).length() < 0.085;   // 指が受け台の上に来ているか
        if (over && !was) sfx('hover');
      },
      end() {
        st = over ? 'in' : 'out';
        if (over) { state.power = true; sfx('place'); } else sfx('place');
        return false;
      },
    };
    ticks.push((t, dt) => {
      if (st === 'man') to.copy(hand);
      const goal = st === 'man' ? hand : st === 'held' ? (over ? v3(HOME.x, HOME.y + 0.03, HOME.z) : hand) : st === 'in' ? HOME : lay;
      if (st === 'out') {   // 受け台や端子をまたいで、手前へ降ろす
        const far = Math.hypot(to.x - AWAY.x, to.z - AWAY.z);
        goal.copy(AWAY).setY(AWAY.y + Math.min(0.15, Math.max(0, far - 0.02) * 1.6));
      }
      to.lerp(goal, 1 - Math.exp(-dt * (st === 'held' ? 24 : 9)));
      cell.position.copy(to);
      // 屋根に置いたときは、少し転がって止まる
      roll += ((st === 'out' ? 0.5 : 0) - roll) * Math.min(1, dt * 5);
      cell.rotation.set(roll, st === 'out' ? 0.06 * roll : 0, 0);
    });
  }

  // ── 底：主推進器。下から覗くと見える
  {
    const ex = 0;
    const ez = ZC;
    B.put(M.brass, lathe([[0.06, -0.018], [0.11, -0.018], [0.142, -0.007], [0.14, 0]], 28), ex, 0, ez);
    for (let k = 0; k < 8; k++) B.put(M.brass, ballG(0.008, 8), ex + Math.cos(k * 0.785) * 0.124, -0.014, ez + Math.sin(k * 0.785) * 0.124);
    B.put(M.iron, lathe([[0, -0.115], [0.05, -0.115], [0.072, -0.095], [0.078, -0.018], [0, -0.018]], 22), ex, 0, ez);
    for (const y of [-0.04, -0.064]) B.put(M.brass, new THREE.TorusGeometry(0.078, 0.004, 6, 26), ex, y, ez, [PI / 2, 0, 0]);
    for (let k = 0; k < 6; k++) {
      const c = Math.cos(k * 1.047 + 0.3);
      const s = Math.sin(k * 1.047 + 0.3);
      B.put(M.copper, tube([v3(ex + c * 0.07, -0.03, ez + s * 0.07), v3(ex + c * 0.086, -0.1, ez + s * 0.086), v3(ex + c * 0.074, -0.17, ez + s * 0.074)], 0.0045, { radial: 6 }));
    }
    B.put(bell, lathe([[0.1, -0.27], [0.094, -0.228], [0.071, -0.155], [0.047, -0.092], [0.038, -0.092], [0.062, -0.155], [0.085, -0.228], [0.091, -0.27], [0.1, -0.27]], 26), ex, 0, ez);
    B.put(M.brass, new THREE.TorusGeometry(0.097, 0.006, 6, 28), ex, -0.27, ez, [PI / 2, 0, 0]);
    const core = add(body, new THREE.CircleGeometry(0.058, 24), glow(0x9fe4ff, 3.2), ex, -0.19, ez);
    core.rotation.x = PI / 2;
    const flame = [];
    for (const [dy, w, h, o] of [[-0.34, 0.24, 0.3, 0.85], [-0.48, 0.19, 0.62, 0.45], [-0.25, 0.4, 0.4, 0.3]]) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0x58b8ff, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.position.set(ex, dy, ez);
      sp.scale.set(w, h, 1);
      body.add(sp);
      flame.push({ sp, w, h, o, y: sp.position.y });
    }
    ticks.push((t) => {
      const k = 0.86 + 0.08 * Math.sin(t * 19) + 0.06 * Math.sin(t * 6.1);
      flameOut(flame, core, -0.19, t, k, 0.9 + 0.2 * Math.sin(t * 1.1));
    });
    // 銘板
    B.put(M.brass, rboxG(0.2, 0.004, 0.09, 0.002), 0.4, -0.002, -0.12);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.put(M.iron, ballG(0.005, 6), 0.4 + sx * 0.088, -0.005, -0.12 + sz * 0.034);
  }
  // ── 下に垂らした灯り（縄ばしごは shaft.js）
  {
    const lan = new THREE.Group();
    lan.position.set(-0.42, 0, ZC);
    body.add(lan);
    const nb = new Bag();
    nb.put(M.brass, lathe([[0, -0.012], [0.012, -0.012], [0.014, -0.004], [0.006, 0], [0, 0]], 8));
    nb.put(M.iron, rod(v3(0, -0.012, 0), v3(0, -0.178, 0), 0.0022, 0.0022, 5));
    nb.put(M.brass, new THREE.TorusGeometry(0.016, 0.003, 5, 14), 0, -0.192, 0);
    nb.put(M.brass, lathe([[0, -0.236], [0.049, -0.241], [0.053, -0.236], [0.033, -0.222], [0.015, -0.213], [0.009, -0.205], [0, -0.205]], 14));
    nb.put(M.brass, lathe([[0, -0.347], [0.037, -0.347], [0.041, -0.339], [0.037, -0.327], [0.025, -0.319], [0, -0.319]], 14));
    for (let k = 0; k < 4; k++) {
      const c = Math.cos(k * PI / 2 + 0.6);
      const s = Math.sin(k * PI / 2 + 0.6);
      nb.put(M.brass, tube([v3(c * 0.045, -0.238, s * 0.045), v3(c * 0.05, -0.28, s * 0.05), v3(c * 0.039, -0.325, s * 0.039)], 0.0022, { radial: 5 }));
    }
    nb.build(lan, { cast: false, receive: false });
    add(lan, lathe([[0.022, -0.32], [0.034, -0.302], [0.0375, -0.28], [0.031, -0.254], [0.022, -0.24]], 14), glow(0xffa850, 2.2));
    halo(lan, 0xff9a40, 0.7, 0.55, 0, -0.28, 0);
    const pl = new THREE.PointLight(0xff9a40, 0.5, 2.4, 2);
    pl.position.y = -0.3;
    lan.add(pl);
    ticks.push((t) => { lan.rotation.z = Math.sin(t * 1.1 + 0.5) * 0.09; lan.rotation.x = Math.sin(t * 0.8) * 0.06; });
  }
}
