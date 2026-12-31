// 作品：二階の仕事部屋の、作業台とその脇に置いてある発明品。寄ってから、つかんで手で回せる。

import * as THREE from 'three';
import { add, glow, mat, rboxG, boxG, flatG, Bag, paint, mulberry } from './kit.js';
import { PI, v3, lathe, tube, rod, ballG, gearG, springG, plate, frameG } from './parts.js';

export function buildWorks(ctx) {
  const { content, body, B, M, ticks, anchor, hit, state, audio } = ctx;
  const { F } = ctx.dims;
  const y = F[1];

  // ── 作業台：厚い天板に四本の脚、下に棚板。左の角に万力、天板には道具と巻いた図面
  const BX = 0.415;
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
    // 万力：天板の左手前の角に噛ませてある
    const vx = BX - BW / 2 + 0.03;
    const vz = BZ + BD / 2 - 0.012;
    B.put(M.iron, rboxG(0.034, 0.018, 0.03, 0.004), vx, TOP + 0.009, vz - 0.004);
    B.put(M.iron, rboxG(0.036, 0.022, 0.007, 0.002), vx, TOP + 0.029, vz - 0.014);
    B.put(M.iron, rboxG(0.036, 0.022, 0.007, 0.002), vx, TOP + 0.029, vz + 0.004);
    B.put(M.steel, rod(v3(vx, TOP + 0.016, vz - 0.016), v3(vx, TOP + 0.016, vz + 0.03), 0.0032, 0.0032, 6));
    B.put(M.steel, rod(v3(vx - 0.016, TOP + 0.016, vz + 0.028), v3(vx + 0.016, TOP + 0.016, vz + 0.028), 0.002, 0.002, 5));
    for (const s of [-1, 1]) B.put(M.brass, ballG(0.0032, 6), vx + s * 0.016, TOP + 0.016, vz + 0.028);
    // ねじ回しと、スパナ
    const dz = BZ + BD / 2 - 0.024;
    B.put(M.rust, lathe([[0, 0], [0.004, 0.002], [0.005, 0.016], [0.0035, 0.03], [0, 0.031]], 8), BX + 0.012, TOP + 0.005, dz, [0, 0.5, PI / 2]);
    B.put(M.steel, rod(v3(BX + 0.012, TOP + 0.005, dz), v3(BX + 0.05, TOP + 0.005, dz - 0.021), 0.0014, 0.0012, 5));
    B.put(M.steel, rboxG(0.05, 0.003, 0.007, 0.001), BX - 0.03, TOP + 0.0015, dz + 0.006, [0, -0.35, 0]);
    B.put(M.steel, new THREE.TorusGeometry(0.006, 0.0022, 4, 10, PI * 1.5), BX - 0.056, TOP + 0.002, dz - 0.003, [PI / 2, 0, 0.5]);
  }
  // 置き場所：一つめは床（作業台の左）、二つめ・三つめは作業台の上、四つめは右の床
  const SPOT = [
    { x: 0.14, y: y + 0.004, z: 0.2, s: 0.92, r: 0.5 },
    { x: BX - 0.075, y: TOP, z: BZ - 0.012, s: 0.8, r: -0.3 },
    { x: BX + 0.09, y: TOP, z: BZ - 0.016, s: 0.8, r: -0.5 },
    { x: 0.63, y: y + 0.004, z: 0.24, s: 0.8, r: -0.7 },
  ];
  const works = content.works.slice(0, 4);
  works.forEach((wk, i) => {
    const c1 = wk.colors?.[0] || '#e8503a';
    const c2 = wk.colors?.[1] || '#ffd166';
    const sp = SPOT[i];
    const inv = new THREE.Group();
    inv.position.set(sp.x, sp.y, sp.z);
    inv.scale.setScalar(sp.s);
    body.add(inv);
    const b = new Bag();
    const mc = mat(c1, { roughness: 0.42, metalness: 0.15 });
    const spin = [];
    const lit = (g, k, px, py, pz) => add(inv, g, glow(c2, k), px, py, pz);
    const kind = i % 3;
    if (kind === 0) {
      // 小さなロボット
      for (const s of [-1, 1]) {
        b.put(M.iron, lathe([[0, 0], [0.021, 0], [0.023, 0.006], [0.015, 0.016], [0, 0.018]], 12), s * 0.03, 0, 0.004);
        b.put(M.steel, springG(0.0085, 0.032, 4, 0.0024), s * 0.03, 0.015, 0);
      }
      b.put(mc, lathe([[0, 0.045], [0.034, 0.045], [0.05, 0.056], [0.056, 0.085], [0.054, 0.118], [0.044, 0.134], [0, 0.134]], 22));
      b.put(M.brass, new THREE.TorusGeometry(0.0555, 0.0038, 6, 26), 0, 0.083, 0, [PI / 2, 0, 0]);
      b.put(M.cream, plate(0.052, 0.036, 0.008, 0.007), 0, 0.108, 0.052);
      b.put(M.dark, plate(0.036, 0.007, 0.002, 0.002, 0.0005), 0, 0.099, 0.0565);
      lit(ballG(0.0052, 8), 2.4, -0.015, 0.114, 0.0565);
      add(inv, ballG(0.0052, 8), glow(0xffa040, 2.0), 0, 0.114, 0.0565);
      b.put(M.steel, ballG(0.0052, 8), 0.015, 0.114, 0.0565);
      b.put(M.steel, lathe([[0, 0.134], [0.018, 0.134], [0.021, 0.139], [0.016, 0.142], [0.021, 0.146], [0.016, 0.15], [0, 0.15]], 12));
      b.put(mat(0xb9b2a2, { roughness: 0.6 }), rboxG(0.106, 0.073, 0.086, 0.03), 0, 0.186, 0);
      b.put(M.dark, plate(0.08, 0.036, 0.006, 0.015), 0, 0.188, 0.0415);
      for (const s of [-1, 1]) {
        const eye = lit(new THREE.CircleGeometry(0.0095, 16), 2.6, s * 0.018, 0.19, 0.0452);
        spin.push((t) => { eye.scale.y = (t * 0.37 + i) % 1 > 0.95 ? 0.12 : 1; });
        b.put(M.brass, lathe([[0, 0], [0.017, 0], [0.017, 0.006], [0.009, 0.013], [0, 0.013]], 12), s * 0.053, 0.186, 0, [0, 0, -s * PI / 2]);
      }
      b.put(M.steel, springG(0.0042, 0.03, 5, 0.0013), 0.022, 0.222, 0);
      lit(ballG(0.0085, 10), 2.6, 0.022, 0.261, 0);
      b.put(M.steel, rod(v3(-0.026, 0.222, 0), v3(-0.032, 0.25, 0), 0.0015, 0.0015, 4));
      b.put(M.red, ballG(0.0052, 8), -0.032, 0.252, 0);
      // 腕：左は下ろし、右は手を振る
      const arm = (s, elbow, hand) => {
        const sh = v3(s * 0.058, 0.116, 0);
        b.put(M.brass, ballG(0.0115, 10), sh.x, sh.y, sh.z);
        b.put(mc, rod(sh, elbow, 0.0075, 0.0068, 7));
        b.put(M.steel, ballG(0.0085, 8), elbow.x, elbow.y, elbow.z);
        b.put(M.cream, rod(elbow, hand, 0.0068, 0.0062, 7));
        const d = hand.clone().sub(elbow).normalize();
        const side = v3(0, 0, 1).cross(d).normalize();
        for (const e of [-1, 1]) {
          b.put(M.iron, tube([hand, hand.clone().addScaledVector(d, 0.009).addScaledVector(side, e * 0.009), hand.clone().addScaledVector(d, 0.022).addScaledVector(side, e * 0.004)], 0.003, { radial: 5 }));
        }
      };
      arm(-1, v3(-0.08, 0.084, 0.012), v3(-0.084, 0.054, 0.034));
      arm(1, v3(0.088, 0.128, 0.012), v3(0.104, 0.164, 0.018));
      b.put(M.iron, rboxG(0.052, 0.052, 0.022, 0.008), 0, 0.094, -0.056);
      b.put(M.copper, tube([v3(0.014, 0.115, -0.064), v3(0.014, 0.135, -0.07), v3(0.02, 0.15, -0.072)], 0.004, { radial: 6 }));
    } else if (kind === 1) {
      // 輪をまとった星の模型
      b.put(M.brass, lathe([[0, 0], [0.041, 0], [0.043, 0.006], [0.031, 0.012], [0.012, 0.02], [0.0085, 0.04], [0.0135, 0.046], [0.0085, 0.052], [0.0065, 0.07], [0, 0.07]], 20));
      b.put(M.brass, new THREE.TorusGeometry(0.068, 0.003, 6, 30, PI * 1.2), 0, 0.137, 0, [0, 0, -PI * 0.6]);
      for (const e of [-1, 1]) b.put(M.brass, ballG(0.006, 8), -Math.sin(0.4) * 0.068 * e, 0.137 + Math.cos(0.4) * 0.068 * e, 0);
      const tex = paint(256, 128, (g, w, h) => {
        const r = mulberry(i * 5 + 2);
        const col = new THREE.Color(c1);
        for (let yy = 0; yy < h; yy += 2) {
          const k = 0.78 + 0.3 * Math.sin(yy * 0.19 + Math.sin(yy * 0.07) * 2) + (r() - 0.5) * 0.08;
          g.fillStyle = `#${col.clone().multiplyScalar(k).getHexString()}`;
          g.fillRect(0, yy, w, 2);
        }
        g.fillStyle = 'rgba(255,255,255,0.22)';
        for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(r() * w, 20 + r() * (h - 40), 8 + r() * 22, 2 + r() * 4, 0, 0, 6.3); g.fill(); }
      });
      const planet = add(inv, ballG(0.05, 26), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }), 0, 0.137, 0);
      planet.rotation.z = 0.4;
      planet.castShadow = true;
      const rings = new THREE.Group();
      rings.position.y = 0.137;
      rings.rotation.x = 1.15;
      inv.add(rings);
      add(rings, new THREE.TorusGeometry(0.088, 0.0055, 8, 44), glow(c2, 1.0));
      add(rings, new THREE.RingGeometry(0.066, 0.08, 44), new THREE.MeshStandardMaterial({ color: c2, emissive: c2, emissiveIntensity: 0.35, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.5, depthWrite: false }));
      const orbit = new THREE.Group();
      orbit.position.y = 0.137;
      orbit.rotation.z = -0.25;
      inv.add(orbit);
      const ob = new Bag();
      ob.put(M.brass, rod(v3(0, 0, 0), v3(0.112, 0, 0), 0.0018, 0.0018, 4));
      ob.put(M.cream, ballG(0.012, 12), 0.112, 0, 0);
      ob.put(M.brass, rod(v3(0, 0, 0), v3(-0.1, 0.03, 0.03), 0.0018, 0.0018, 4));
      ob.put(M.red, ballG(0.008, 10), -0.1, 0.03, 0.03);
      ob.build(orbit, { cast: false, receive: false });
      spin.push((t) => { rings.rotation.z = t * 1.4; planet.rotation.y = t * 0.6; orbit.rotation.y = -t * 0.9; });
    } else {
      // 歯車の機械
      b.put(mc, rboxG(0.142, 0.062, 0.1, 0.014), 0, 0.045, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.put(M.brass, lathe([[0, 0], [0.012, 0], [0.014, 0.006], [0.008, 0.016], [0, 0.016]], 10), sx * 0.052, 0, sz * 0.034);
      b.put(M.brass, rboxG(0.148, 0.007, 0.106, 0.003), 0, 0.0785, 0);
      b.put(M.brass, plate(0.052, 0.02, 0.003, 0.004), -0.032, 0.04, 0.0512);
      b.put(M.brass, lathe([[0, 0], [0.018, 0], [0.02, 0.004], [0.018, 0.009], [0, 0.007]], 16), 0.04, 0.045, 0.05, [PI / 2, 0, 0]);
      b.put(M.cream, new THREE.CircleGeometry(0.015, 16), 0.04, 0.045, 0.0592);
      const needle = add(inv, flatG(0.0022, 0.014, 0.001), M.red, 0.04, 0.045, 0.0602);
      needle.geometry.translate(0, 0.005, 0);
      // 歯車と、それを支える板
      b.put(M.iron, plate(0.15, 0.1, 0.007, 0.03), 0, 0.132, 0.016);
      const gear = (r, teeth, m, px, py, cut) => {
        const g = add(inv, gearG(r, teeth, 0.011, { cut }), m, px, py, 0.034);
        g.castShadow = true;
        b.put(M.steel, rod(v3(px, py, 0.012), v3(px, py, 0.046), 0.005, 0.005, 8), 0, 0, 0, [0, 0, 0]);
        b.put(M.brass, ballG(0.0065, 8), px, py, 0.046);
        return g;
      };
      const g1 = gear(0.042, 14, M.brass, 0.008, 0.132, 5);
      const g2 = gear(0.027, 9, M.steel, -0.047, 0.102, 0);
      const g3 = gear(0.021, 7, M.copper, 0.058, 0.158, 0);
      spin.push((t) => {
        g1.rotation.z = t * 1.1;
        g2.rotation.z = -t * 1.1 * (14 / 9) + 0.2;
        g3.rotation.z = -t * 1.1 * 2 + 0.1;
        needle.rotation.z = Math.sin(t * 2.3) * 0.5 + Math.sin(t * 7) * 0.08;
      });
      // 真空管と、銅の管
      b.put(M.brass, lathe([[0, 0], [0.014, 0], [0.014, 0.012], [0.01, 0.016], [0, 0.016]], 12), -0.042, 0.082, -0.026);
      b.put(M.glass, lathe([[0.009, 0], [0.013, 0.01], [0.02, 0.028], [0.02, 0.044], [0.012, 0.056], [0, 0.06]], 14), -0.042, 0.098, -0.026);
      lit(ballG(0.007, 8), 2.6, -0.042, 0.128, -0.026);
      b.put(M.steel, rod(v3(-0.042, 0.098, -0.026), v3(-0.042, 0.122, -0.026), 0.0015, 0.0015, 4));
      b.put(M.copper, tube([v3(0.05, 0.08, -0.03), v3(0.05, 0.15, -0.03), v3(0.054, 0.176, -0.03), v3(0.07, 0.19, -0.03)], 0.0062, { radial: 7 }));
      b.put(M.copper, lathe([[0.006, 0], [0.012, 0.012], [0.01, 0.012], [0.004, 0]], 10), 0.07, 0.19, -0.03, [0, 0, -0.9]);
      b.put(M.steel, rod(v3(0.071, 0.05, 0), v3(0.088, 0.05, 0), 0.004, 0.004, 6));
      b.put(M.steel, rod(v3(0.086, 0.05, 0), v3(0.086, 0.076, 0.004), 0.0032, 0.0032, 6));
      b.put(M.walnut, lathe([[0, 0], [0.005, 0], [0.0065, 0.008], [0.005, 0.018], [0, 0.018]], 8), 0.086, 0.076, 0.004, [0, 0, -PI / 2]);
    }
    b.build(inv, { cast: true, receive: true });
    const box = add(body, flatG(0.24 * sp.s, 0.3 * sp.s, 0.24 * sp.s), M.dark, sp.x, sp.y + 0.14 * sp.s, sp.z);
    box.visible = false;
    hit(box, 'work', i, anchor(body, sp.x, sp.y + 0.13 * sp.s, sp.z, 0.12, 0.2), 0.52 * sp.s + 0.1);

    // 寄ってから、つかんで左右に引くと、その手で回る。離すと、惰性でしばらく回って止まる
    let rot = sp.r;
    let om = 0;
    let held = false;
    let u0 = 0;
    let rot0 = 0;
    let prev = rot;
    let mech = i * 3;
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
      mech += dt * (1 + Math.min(6, Math.abs(om)) * 0.8);   // 回すと、中の仕掛けも速く動く
      inv.rotation.y = rot;
      inv.scale.setScalar(sp.s * (1 + box.userData.hot * 0.03));
      spin.forEach((f) => f(mech));
    });
  });
}
