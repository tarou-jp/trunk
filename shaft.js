// 上り下りの通り道。外から寝室まで、ひと続きでたどれるようにする。
//   外：底のハッチ。床の蓋はふだん閉じている。縄ばしごは、穴の縁からいつも垂れている
//   中：一階から屋根まで一本のはしご。二階と三階の床、屋根には、実際に穴を開けてある（trunk.js）
//   屋根：はしごの真上に蓋。ふだんは閉じていて、中から押し上げて出る（man.js）
// 窓も同じ考え方で、寝室の丸窓は外側の背中にも付ける。

import * as THREE from 'three';
import { add, mat, flatG, boxG, rboxG, Bag } from './kit.js';
import { PI, v3, lathe, rod, ballG, rrShape, extrude } from './parts.js';

// 床の穴（trunk.js と共有）
export const HATCH = { x0: 0.542, x1: 0.679, dz0: 0.028, dz1: 0.165, lx: 0.612, dlz: 0.042 };
export const PORT = { x: -0.2, dy: 0.43 };   // 寝室の丸窓。寝台の上
export const TRAP = { x: 0.42, x0: 0.33, x1: 0.51, z0: 0.215, z1: 0.35 };   // 底の穴。殻と一階の床を、同じ寸法でまっすぐ抜いてある

export function buildShaft(ctx) {
  const { body, B, M, lamps, ticks, hit, audio } = ctx;
  const sfx = (name) => { if (audio) audio.sfx(name); };
  const { zb, F, C, HT } = ctx.dims;
  const { x0, x1, lx } = HATCH;
  const z0 = zb + HATCH.dz0;
  const z1 = zb + HATCH.dz1;
  const lz = zb + HATCH.dlz;

  const GAP = 0.0705;   // 段の間隔。縄ばしごも同じ

  // ── はしご：一階の床から、屋根の口のすぐ下まで
  {
    const top = HT - 0.012;
    for (const s of [-1, 1]) {
      B.put(M.walnut, boxG(0.017, top - F[0], 0.017), lx + s * 0.048, (F[0] + top) / 2, lz);
      B.put(M.brass, lathe([[0, 0], [0.0115, 0], [0.0115, 0.004], [0.007, 0.008], [0, 0.009]], 10), lx + s * 0.048, top, lz);
      B.put(M.brass, lathe([[0.012, 0], [0.012, 0.012], [0.0098, 0.016], [0, 0.016]], 10), lx + s * 0.048, F[0], lz);
    }
    const rungs = [];
    for (let y = F[0] + 0.062; y < top - 0.02; y += GAP) {
      rungs.push(y);
      B.put(M.oak, rod(v3(lx - 0.048, y, lz), v3(lx + 0.048, y, lz), 0.0062, 0.0062, 8));
    }
    ctx.ladder = { x: lx, z: lz, y0: rungs[0], n: rungs.length, gap: GAP };
    // 壁に留める金具
    for (const y of [F[0] + 0.33, F[1] + 0.33, F[2] + 0.1, F[2] + 0.5]) for (const s of [-1, 1]) {
      B.put(M.brass, rod(v3(lx + s * 0.048, y, lz), v3(lx + s * 0.048, y, zb + 0.004), 0.0035, 0.0035, 6));
    }
  }

  // 起こした上げ蓋。左（right なら右）の縁の蝶番で立っている
  const raisedLid = (px0, py0, pz0, w, d, right = false) => {
    const g = new THREE.Group();
    g.position.set(px0, py0, pz0);
    g.rotation.z = right ? -0.2 : 0.2;
    if (right) g.scale.x = -1;
    body.add(g);
    const lid = (m, geo, px, py, pz, rot) => {
      const o = add(g, geo, m, px, py, pz);
      if (rot) o.rotation.set(...rot);
      o.castShadow = true;
      return o;
    };
    lid(M.oak, rboxG(0.009, w - 0.004, d - 0.004, 0.003), 0, w / 2, 0);
    for (const yy of [0.024, w - 0.024]) lid(M.walnut, boxG(0.006, 0.014, d - 0.022), 0.007, yy, 0);
    lid(M.brass, new THREE.TorusGeometry(0.011, 0.0022, 6, 16), -0.0125, w * 0.55, 0, [0, PI / 2, 0.5]);
    lid(M.brass, boxG(0.004, 0.008, 0.012), -0.008, w * 0.55 + 0.011, 0);
    for (const s of [-1, 1]) lid(M.brass, rboxG(0.006, 0.016, 0.022, 0.002), 0.006, 0.004, s * (d / 2 - 0.024));
    return g;
  };

  // ── 二階・三階の床の穴：縁の枠と、起こした上げ蓋
  for (const i of [1, 2]) {
    const y = F[i];
    const w = x1 - x0;
    const d = z1 - z0;
    B.put(M.walnut, boxG(0.012, 0.012, d + 0.012), x0 - 0.006, y + 0.006, (z0 + z1) / 2 + 0.006);
    B.put(M.walnut, boxG(w + 0.006, 0.012, 0.012), (x0 + x1) / 2, y + 0.006, z1 + 0.006);
    // 穴の内側：床板の切り口を暗い木で縁取る
    B.put(M.woodD, flatG(0.004, 0.03, d), x0 + 0.002, y - 0.015, (z0 + z1) / 2);
    B.put(M.woodD, flatG(w, 0.03, 0.004), (x0 + x1) / 2, y - 0.015, z1 - 0.002);
    // 上げ蓋：左の縁の蝶番で、起こして開けてある（穴とはしごが手前から見えるように）
    raisedLid(x0 - 0.014, y + 0.014, (z0 + z1) / 2, w, d);
  }

  // ── 底のハッチ：一階の床から外まで抜けた穴に、床の上げ蓋が付いている
  {
    const q = TRAP;
    const y = F[0];
    const w = q.x1 - q.x0;
    const d = q.z1 - q.z0;
    const cz = (q.z0 + q.z1) / 2;
    // 床の縁の枠
    for (const s of [-1, 1]) {
      B.put(M.walnut, boxG(0.012, 0.012, d + 0.024), q.x + s * (w / 2 + 0.006), y + 0.006, cz);
      B.put(M.walnut, boxG(w, 0.012, 0.012), q.x, y + 0.006, cz + s * (d / 2 + 0.006));
    }
    // 穴の内側：殻と床板の切り口を、板で張る
    const h = y + 0.004;
    for (const s of [-1, 1]) {
      B.put(M.walnut, flatG(0.004, h, d), q.x + s * (w / 2 - 0.002), h / 2 - 0.003, cz);
      B.put(M.walnut, flatG(w, h, 0.004), q.x, h / 2 - 0.003, cz + s * (d / 2 - 0.002));
    }
    // 外側の真鍮の枠
    const e = 0.022;
    const shape = rrShape(w + e * 2, d + e * 2, 0.02);
    shape.holes.push(new THREE.Path(rrShape(w - 0.004, d - 0.004, 0.006).getPoints(6).reverse()));
    B.put(M.brass, extrude(shape, 0.012, 0.002), q.x, -0.006, cz, [PI / 2, 0, 0]);
    for (const sx of [-1, 1]) for (const k of [-1, 0, 1]) {
      B.put(M.brass, ballG(0.0052, 8), q.x + sx * (w / 2 + 0.011), -0.0125, cz + k * (d / 2 + 0.006));
      if (k) B.put(M.brass, ballG(0.0052, 8), q.x + sx * w * 0.2, -0.0125, cz + k * (d / 2 + 0.011));
    }

    // 床の上げ蓋：右の縁の蝶番で起きる
    const LW = w + 0.022;
    const top = raisedLid(q.x1 + 0.014, y + 0.0175, cz, LW, d + 0.016, true);

    // 縄ばしご：蓋の下、穴の奥の壁の輪に結んである。蓋の開け閉めに関係なく、いつも垂れている
    const KNOT = v3(q.x, y - 0.013, q.z0 + 0.004);
    const g = new THREE.Group();
    g.position.copy(KNOT);
    body.add(g);
    {
      const rope = new Bag();
      const N = 14;
      const first = 0.058;
      const HZ = 0.024;           // 壁からの離れ
      for (const s of [-1, 1]) {
        const x = s * 0.06;
        B.put(M.brass, new THREE.TorusGeometry(0.0085, 0.0026, 6, 14), q.x + x, KNOT.y, KNOT.z + 0.006, [0, PI / 2, 0]);
        rope.put(M.rope, ballG(0.0075, 8), x, 0, 0.008);
        rope.put(M.rope, rod(v3(x, 0, 0.008), v3(x, -first, HZ), 0.0046, 0.0046, 7));
        rope.put(M.rope, rod(v3(x, -first, HZ), v3(x, -first - GAP * (N - 1) - 0.03, HZ), 0.0046, 0.0046, 7));
        for (let k = 0; k < N; k++) rope.put(M.rope, ballG(0.0085, 8), x, -first - k * GAP, HZ);
      }
      for (let k = 0; k < N; k++) rope.put(M.walnut, new THREE.CylinderGeometry(0.0078, 0.0078, 0.152, 10), 0, -first - k * GAP, HZ, [0, 0, PI / 2]);
      rope.build(g, { cast: true, receive: true });
      // 登る人（man.js）は、この揺れに合わせて動く。k 段めの高さ = y0 - k * gap
      ctx.rope = { group: g, knot: KNOT, x: q.x, z: KNOT.z + HZ, y0: KNOT.y - first, n: N, gap: GAP };
    }

    // 動き：上げ蓋が起きる・寝る
    const hatch = { open: false, held: false, lid: 0, lock: false, jolt: 0 };   // lock：人が通っているあいだは閉まらない
    ctx.hatch = hatch;
    const ease = (p) => p * p * (3 - 2 * p);
    const toggle = (v) => {
      if (v === hatch.open || (!v && hatch.lock)) return;
      hatch.open = v;
      sfx(v ? 'unlatch' : 'sleeve');
    };
    ticks.push((t, dt) => {
      const h = hatch;
      const was = h.lid;
      if (!h.held) h.lid = Math.min(1, Math.max(0, h.lid + (h.open ? dt : -dt) / 0.5));
      if (was > 0 && h.lid === 0) sfx('place');
      h.jolt *= Math.exp(-dt * 22);   // 下から叩かれて、がたつく
      top.rotation.z = PI / 2 - (PI / 2 + 0.2) * ease(h.lid) - 0.035 * h.jolt * (1 - h.lid);
      g.rotation.z = Math.sin(t * 0.9) * 0.04;
      g.rotation.x = Math.sin(t * 0.7 + 1) * 0.045;
    });

    // 触れるところ：上げ蓋と、床の穴。押すと開け閉め、上げ蓋はつまんで起こせる
    const touch = (parent, geo, px, py, pz) => {
      const m = add(parent, geo, M.dark, px, py, pz);
      m.visible = false;
      hit(m, 'hatch', 0, null, 0.5);
      m.userData.tap = () => toggle(!hatch.open);
      return m;
    };
    const lidHit = touch(top, flatG(0.045, LW, d + 0.02), 0, LW / 2, 0);
    touch(body, flatG(w, y + 0.026, d), q.x, (y - 0.002) / 2, cz);   // 穴まるごと。下からのぞいて押しても開く
    const inv = new THREE.Matrix4();
    const o3 = v3();
    const d3 = v3();
    lidHit.userData.grab = {
      can: () => true,
      start() { hatch.held = true; },
      move(ray) {
        // 蝶番のまわりの、指の角度に蓋を合わせる
        inv.copy(body.matrixWorld).invert();
        o3.copy(ray.origin).applyMatrix4(inv);
        d3.copy(ray.direction).transformDirection(inv);
        if (Math.abs(d3.z) < 0.05) return;
        o3.addScaledVector(d3, (cz - o3.z) / d3.z);
        const dx = o3.x - top.position.x;
        const dy = o3.y - top.position.y;
        const ang = dy <= 0 ? (dx < 0 ? 0 : PI / 2 + 0.2) : Math.atan2(dy, -dx);   // 0 = 寝ている
        const f = Math.min(1, Math.max(0, ang / (PI / 2 + 0.2)));
        hatch.lid = hatch.lock ? 1 : 0.5 - Math.sin(Math.asin(1 - 2 * f) / 3);
        toggle(hatch.lid > 0.45);
      },
      end() { hatch.held = false; return false; },
    };
  }

  // ── 屋根の口：はしごの真上。縁の枠と、右の縁の蝶番で起きる蓋
  {
    const w = x1 - x0;
    const d = z1 - z0;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    for (const s of [-1, 1]) {
      B.put(M.brassFlat, boxG(0.012, 0.018, d + 0.024), cx + s * (w / 2 + 0.006), HT + 0.007, cz);
      B.put(M.brassFlat, boxG(w, 0.018, 0.012), cx, HT + 0.007, cz + s * (d / 2 + 0.006));
      // 穴の内側：屋根の切り口を、板で張る
      const h = HT - C[2] + 0.004;
      B.put(M.walnut, flatG(0.004, h, d), cx + s * (w / 2 - 0.002), C[2] + h / 2 - 0.002, cz);
      B.put(M.walnut, flatG(w, h, 0.004), cx, C[2] + h / 2 - 0.002, cz + s * (d / 2 - 0.002));
    }
    const lid = new THREE.Group();
    lid.position.set(x1 + 0.006, HT + 0.017, cz);
    body.add(lid);
    const lb = new Bag();
    const lw = w + 0.018;
    lb.put(M.leatherD, rboxG(lw, 0.009, d + 0.02, 0.003), -lw / 2 + 0.006, 0.0055, 0);
    lb.put(M.walnut, boxG(lw - 0.03, 0.006, d - 0.012), -lw / 2 + 0.003, -0.001, 0);
    for (const s of [-1, 1]) {
      lb.put(M.brass, rboxG(lw, 0.006, 0.014, 0.002), -lw / 2 + 0.006, 0.0115, s * (d / 2 - 0.02));
      lb.put(M.brass, new THREE.CylinderGeometry(0.0062, 0.0062, 0.026, 12).rotateX(PI / 2), 0.004, 0.006, s * (d / 2 - 0.02));
      for (const k of [0.25, 0.78]) lb.put(M.brass, ballG(0.0042, 8), -lw * k, 0.0145, s * (d / 2 - 0.02));
    }
    lb.put(M.brass, new THREE.TorusGeometry(0.013, 0.0024, 6, 20).rotateX(PI / 2), -lw + 0.034, 0.0125, 0);
    lb.put(M.brass, boxG(0.007, 0.006, 0.012), -lw + 0.047, 0.0125, 0);
    lb.build(lid, { cast: true, receive: true });
    const roof = { open: false, k: 0 };
    ctx.roof = roof;
    ticks.push((t, dt) => {
      const was = roof.k;
      roof.k = Math.min(1, Math.max(0, roof.k + (roof.open ? dt : -dt) / 0.55));
      if (roof.k === was) return;
      if (was === 0) sfx('unlatch');
      if (roof.k === 0) sfx('place');
      const e = roof.k * roof.k * (3 - 2 * roof.k);
      lid.rotation.z = -1.78 * e;
    });
  }

  // ── 寝室の丸窓の外側（背中）。中の灯りが点くと、ここも灯る
  {
    const cx = PORT.x;
    const cy = F[2] + PORT.dy;
    const zo = zb - 0.045;   // 殻の外面
    B.put(M.brass, lathe([[0.066, 0], [0.092, 0], [0.095, 0.005], [0.088, 0.016], [0.074, 0.016], [0.066, 0.008]], 44), cx, cy, zo, [-PI / 2, 0, 0]);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * PI * 2 + 0.3;
      B.put(M.brass, ballG(0.0045, 8), cx + Math.cos(a) * 0.083, cy + Math.sin(a) * 0.083, zo - 0.017);
    }
    B.put(M.brass, rod(v3(cx - 0.068, cy, zo - 0.011), v3(cx + 0.068, cy, zo - 0.011), 0.0024, 0.0024, 6));
    B.put(M.brass, rod(v3(cx, cy - 0.068, zo - 0.011), v3(cx, cy + 0.068, zo - 0.011), 0.0024, 0.0024, 6));
    const dark = add(body, new THREE.CircleGeometry(0.068, 40), mat(0x0c1420, { roughness: 0.15, metalness: 0.4 }), cx, cy, zo - 0.004);
    dark.rotation.y = PI;
    const lit = add(body, new THREE.CircleGeometry(0.066, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 0.72, 0.4) }), cx, cy, zo - 0.006);
    lit.rotation.y = PI;
    lamps[2].push(lit);
  }
}
