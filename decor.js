// 部屋の仕上げ。
//   ・壁と床の境い目、家具の足元に、やわらかい陰りを敷く（灯りが一つずつしか無いので、そのままだと浮いて見える）
//   ・三階：外が見える丸窓、寝台の上で回る惑星の飾り
//   ・二階：机の下の計算機、机の上の耳あて
//   ・一階：壁の灯り

import * as THREE from 'three';
import { PORT } from './shaft.js';
import { add, mat, glow, flatG, rboxG, Bag, paint, mulberry } from './kit.js';
import { PI, v3, lathe, tube, rod, ballG } from './parts.js';

// 四辺形。a-b が濃い辺、d-c が薄い辺
function quad(a, b, c, d) {
  const g = new THREE.BufferGeometry();
  const n = v3().subVectors(b, a).cross(v3().subVectors(d, a)).normalize();
  const P = [a, b, c, a, c, d];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((p) => [p.x, p.y, p.z]), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(P.flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  return g;
}
const fade = (r, g2, b, a0) => paint(8, 64, (g, w, h) => {
  const gr = g.createLinearGradient(0, h, 0, 0);
  gr.addColorStop(0, `rgba(${r},${g2},${b},${a0})`);
  gr.addColorStop(0.35, `rgba(${r},${g2},${b},${a0 * 0.36})`);
  gr.addColorStop(1, `rgba(${r},${g2},${b},0)`);
  g.clearRect(0, 0, w, h);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
});
// 下の真ん中から、扇のように広がって消える光
const cone = (a0) => paint(64, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.translate(w / 2, h);
  g.scale(0.5, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, h * 0.96);
  gr.addColorStop(0, `rgba(255,255,255,${a0})`);
  gr.addColorStop(0.3, `rgba(255,255,255,${a0 * 0.45})`);
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(-w, -h, w * 2, h);
});
const blob = () => paint(64, 64, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(6,4,12,0.62)');
  gr.addColorStop(0.55, 'rgba(6,4,12,0.4)');
  gr.addColorStop(1, 'rgba(6,4,12,0)');
  g.clearRect(0, 0, w, w);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, w);
});

// 丸窓の外：大きな惑星のふちと、星
function paintPort(g, s) {
  const sky = g.createLinearGradient(0, 0, 0, s);
  sky.addColorStop(0, '#060a1e');
  sky.addColorStop(0.6, '#131a44');
  sky.addColorStop(1, '#17335a');
  g.fillStyle = sky;
  g.fillRect(0, 0, s, s);
  const r = mulberry(9);
  for (let k = 0; k < 70; k++) {
    g.fillStyle = `rgba(255,${230 + r() * 25},${200 + r() * 55},${0.35 + r() * 0.65})`;
    const d = r() < 0.12 ? 2.2 : 1.1;
    g.beginPath(); g.arc(r() * s, r() * s * 0.78, d, 0, 6.3); g.fill();
  }
  // 惑星のふち：縞と、青い大気
  const cx = s * 0.28;
  const cy = s * 1.62;
  const R = s * 0.98;
  const halo = g.createRadialGradient(cx, cy, R * 0.97, cx, cy, R * 1.12);
  halo.addColorStop(0, 'rgba(150,170,255,0.75)');
  halo.addColorStop(1, 'rgba(150,170,255,0)');
  g.fillStyle = halo;
  g.beginPath(); g.arc(cx, cy, R * 1.12, 0, 6.3); g.fill();
  g.save();
  g.beginPath(); g.arc(cx, cy, R, 0, 6.3); g.clip();
  ['#d9b48a', '#3f7f86', '#e8d2b0', '#2a5f6a', '#c88a5a'].forEach((c, k) => {
    g.fillStyle = c;
    g.fillRect(0, cy - R + k * s * 0.07, s, s * 0.07 + 1);
  });
  g.restore();
}

export function buildDecor(ctx) {
  const { body, B, M, CL, ticks, lamps, halo, state } = ctx;
  const { IX0, IX1, zb, zf, F, C } = ctx.dims;
  // 部屋の中の薄い陰りは、中が見えない所（外側の横・裏・上下）からは描かない。真横から見ると、外板ごしに線になって出るため
  const inner = (m) => {
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
        vec3 eyeIn = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
        if (eyeIn.z < ${zf.toFixed(4)} && (abs(eyeIn.x) > ${IX1.toFixed(4)} || eyeIn.y < ${F[0].toFixed(4)} || eyeIn.y > ${C[2].toFixed(4)} || eyeIn.z < ${zb.toFixed(4)})) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`);
    };
    ticks.push(() => { m.visible = state.opened > 0.01; });
    return m;
  };

  // ── 陰り：壁の下と上、隅、床の壁ぎわ（傾きに応じて浮かせると、真横から見たとき外板を突き抜けて線になる。浮かせる量は一定にする）
  {
    const bag = new Bag();
    const dark = inner(new THREE.MeshBasicMaterial({ map: fade(8, 6, 16, 0.5), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 }));
    const e = 0.004;
    const h = 0.11;
    F.forEach((y0, i) => {
      const y1 = C[i];
      const zw = zb + e;
      const put = (a, b, c, d) => bag.put(dark, quad(v3(...a), v3(...b), v3(...c), v3(...d)));
      // 奥の壁
      put([IX0, y0, zw], [IX1, y0, zw], [IX1, y0 + h, zw], [IX0, y0 + h, zw]);
      put([IX0, y1, zw], [IX1, y1, zw], [IX1, y1 - h, zw], [IX0, y1 - h, zw]);
      put([IX0, y0, zw], [IX0, y1, zw], [IX0 + h, y1, zw], [IX0 + h, y0, zw]);
      put([IX1, y0, zw], [IX1, y1, zw], [IX1 - h, y1, zw], [IX1 - h, y0, zw]);
      // 左右の壁
      for (const [x, s] of [[IX0 + e, 1], [IX1 - e, -1]]) {
        put([x, y0, zb], [x, y0, zf], [x, y0 + h, zf], [x, y0 + h, zb]);
        put([x, y1, zb], [x, y1, zf], [x, y1 - h, zf], [x, y1 - h, zb]);
        put([x, y0, zb], [x, y1, zb], [x, y1, zb + h], [x, y0, zb + h]);
        // 床の壁ぎわ
        const yf = y0 + 0.0016 + (i ? 0 : 0.005);
        put([x - s * e, yf, zb], [x - s * e, yf, zf], [x - s * e + s * h, yf, zf], [x - s * e + s * h, yf, zb]);
      }
      const yf = y0 + 0.0016 + (i ? 0 : 0.005);
      put([IX0, yf, zb], [IX1, yf, zb], [IX1, yf, zb + h], [IX0, yf, zb + h]);
    });
    bag.build(body, { cast: false, receive: false }).forEach((m) => { m.renderOrder = 1; });

    // 家具の足元
    const spot = inner(new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 }));
    const under = (i, x, z, w, d) => {
      const y = F[i] + 0.002 + (i ? 0 : 0.005);
      bag.put(spot, quad(v3(x - w / 2, y, z + d / 2), v3(x + w / 2, y, z + d / 2), v3(x + w / 2, y, z - d / 2), v3(x - w / 2, y, z - d / 2)));
    };
    under(2, -0.392, zb + 0.15, 0.7, 0.4);     // 寝台
    under(2, 0.17, zb + 0.075, 0.36, 0.24);    // レコードの棚
    under(2, 0.4, zb + 0.15, 0.3, 0.3);        // ストーブ
    under(2, -0.02, zb + 0.07, 0.17, 0.17);    // 木箱
    under(1, -0.36, zb + 0.11, 0.66, 0.34);    // 机
    under(1, 0.1, zb + 0.07, 0.38, 0.22);      // 本棚
    under(1, -0.3, zb + 0.3, 0.2, 0.2);        // 椅子
    under(0, -0.13, 0.165, 0.52, 0.3);          // 長椅子
    under(0, 0.44, zb + 0.08, 0.27, 0.2);      // 低い棚
    under(0, -0.565, 0.12, 0.24, 0.2);         // 映写機の台
    bag.build(body, { cast: false, receive: false }).forEach((m) => { m.renderOrder = 1; });
  }

  // 壁をなでる灯りの色（足し合わせ）
  const wash = (color, a0 = 0.5) => new THREE.MeshBasicMaterial({ map: fade(255, 255, 255, a0), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

  // ── 三階：丸窓。寝台の上、枕から外が見える
  {
    const cx = PORT.x;
    const cy = F[2] + PORT.dy;
    const win = add(body, new THREE.CircleGeometry(0.07, 44), new THREE.MeshBasicMaterial({ map: paint(256, 256, paintPort), color: new THREE.Color(1.25, 1.25, 1.35) }), cx, cy, zb + 0.008);
    win.renderOrder = 2;
    B.put(M.brass, lathe([[0.066, 0], [0.087, 0], [0.089, 0.004], [0.083, 0.013], [0.072, 0.013], [0.066, 0.006]], 44), cx, cy, zb + 0.003, [PI / 2, 0, 0]);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * PI * 2 + 0.3;
      B.put(M.brass, ballG(0.0042, 8), cx + Math.cos(a) * 0.0785, cy + Math.sin(a) * 0.0785, zb + 0.0165);
    }
    B.put(M.brass, rod(v3(cx - 0.068, cy, zb + 0.012), v3(cx + 0.068, cy, zb + 0.012), 0.0022, 0.0022, 6));
    B.put(M.brass, rod(v3(cx, cy - 0.068, zb + 0.012), v3(cx, cy + 0.068, zb + 0.012), 0.0022, 0.0022, 6));
    // 留め金と、ちょうつがい
    B.put(M.brass, rboxG(0.014, 0.02, 0.008, 0.002), cx + 0.094, cy, zb + 0.008);
    for (const dy of [-0.035, 0.035]) B.put(M.brass, rboxG(0.012, 0.016, 0.008, 0.002), cx - 0.094, cy + dy, zb + 0.008);
    halo(body, 0x8fa4ff, 0.42, 0.22, cx, cy, zb + 0.04);
  }

  // ── 三階：寝台の上で、ゆっくり回る惑星の飾り
  {
    const hub = new THREE.Group();
    hub.position.set(-0.42, C[2] - 0.004, zb + 0.2);
    body.add(hub);
    const hb = new Bag();
    hb.put(M.brass, lathe([[0, 0], [0.008, 0], [0.006, -0.006], [0, -0.008]], 10));
    hb.put(M.thread, rod(v3(0, -0.006, 0), v3(0, -0.052, 0), 0.0006, 0.0006, 4));
    hb.put(M.brass, ballG(0.004, 8), 0, -0.054, 0);
    hb.build(hub, { cast: false, receive: false });
    const sun = add(hub, ballG(0.014, 14), mat(0xffd27a, { emissive: 0xffa640, emissiveIntensity: 0.9, roughness: 0.6 }), 0, -0.105, 0);
    add(hub, new THREE.CylinderGeometry(0.0005, 0.0005, 0.04, 4), M.thread, 0, -0.074, 0);
    lamps[2].push(sun);
    const arm = (len, y, bodies) => {
      const g = new THREE.Group();
      g.position.y = y;
      hub.add(g);
      const bag = new Bag();
      bag.put(M.brass, rod(v3(-len, 0, 0), v3(len, 0, 0), 0.0009, 0.0009, 5));
      bodies.forEach(([side, drop, r, m, ring]) => {
        const x = side * len;
        bag.put(M.thread, rod(v3(x, 0, 0), v3(x, -drop + r, 0), 0.0005, 0.0005, 4));
        bag.put(m, ballG(r, 12), x, -drop, 0);
        if (ring) bag.put(M.brass, new THREE.TorusGeometry(r * 1.65, r * 0.12, 4, 22), x, -drop, 0, [PI / 2 - 0.4, 0, 0.2], [1, 1, 0.3]);
      });
      bag.build(g, { cast: true, receive: false });
      return g;
    };
    const a1 = arm(0.085, -0.054, [[-1, 0.05, 0.0115, M.teal, false], [1, 0.075, 0.009, M.rust, true]]);
    const a2 = arm(0.055, -0.062, [[-1, 0.085, 0.0075, M.red, false], [1, 0.04, 0.0095, M.cream, false]]);
    const a3 = arm(0.11, -0.046, [[-1, 0.03, 0.0065, M.navy, false], [1, 0.06, 0.0125, M.mustard, true]]);
    ticks.push((t) => {
      a1.rotation.y = t * 0.24;
      a2.rotation.y = -t * 0.36 + 1;
      a3.rotation.y = t * 0.15 + 2;
      hub.rotation.z = Math.sin(t * 0.5) * 0.02;
    });
  }

  // ── 二階：机の下の計算機と、机の上の耳あて
  {
    const y = F[1];
    const px = -0.515;
    const pz = zb + 0.1;
    B.put(M.dark, rboxG(0.072, 0.15, 0.17, 0.006), px, y + 0.079, pz);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.put(M.rubber, new THREE.CylinderGeometry(0.006, 0.006, 0.005, 8), px + sx * 0.026, y + 0.0025, pz + sz * 0.07);
    B.put(M.iron, flatG(0.06, 0.138, 0.002), px, y + 0.079, pz + 0.0855);
    const fanM = glow(0x7fd0ff, 1.9);
    for (const dy of [0.045, 0.1]) {
      lamps[1].push(add(body, new THREE.TorusGeometry(0.02, 0.0022, 6, 28), fanM, px, y + dy, pz + 0.0875));
      B.put(M.dark, new THREE.CylinderGeometry(0.006, 0.006, 0.003, 10), px, y + dy, pz + 0.087, [PI / 2, 0, 0]);
      for (let k = 0; k < 3; k++) B.put(M.dark, flatG(0.034, 0.0022, 0.0012), px, y + dy, pz + 0.0868, [0, 0, k * 1.047]);
    }
    lamps[1].push(add(body, flatG(0.012, 0.003, 0.001), glow(0xffffff, 1.6), px + 0.018, y + 0.14, pz + 0.087));
    lamps[1].push(halo(body, 0x7fd0ff, 0.22, 0.3, px, y + 0.075, pz + 0.1));
    // 耳あて：引き出しの上の台に掛けてある
    const hx = -0.125;
    const hz = zb + 0.075;
    const top = y + 0.21;
    B.put(M.walnut, lathe([[0, 0], [0.022, 0], [0.022, 0.004], [0.006, 0.008], [0.004, 0.082], [0, 0.082]], 14), hx, top, hz);
    B.put(M.walnut, rboxG(0.034, 0.008, 0.012, 0.003), hx, top + 0.084, hz);
    B.put(M.dark, tube([v3(hx - 0.03, top + 0.05, hz), v3(hx - 0.031, top + 0.075, hz), v3(hx - 0.016, top + 0.092, hz), v3(hx, top + 0.094, hz), v3(hx + 0.016, top + 0.092, hz), v3(hx + 0.031, top + 0.075, hz), v3(hx + 0.03, top + 0.05, hz)], 0.003, { radial: 6, steps: 22, rx: 0.7, ry: 1.8 }));
    for (const s of [-1, 1]) {
      B.put(M.dark, new THREE.CylinderGeometry(0.016, 0.016, 0.01, 16), hx + s * 0.031, top + 0.042, hz, [0, 0, PI / 2]);
      B.put(M.teal, new THREE.TorusGeometry(0.0125, 0.0042, 6, 16), hx + s * 0.025, top + 0.042, hz, [0, PI / 2, 0]);
      B.put(M.brass, new THREE.CylinderGeometry(0.008, 0.008, 0.0012, 12), hx + s * 0.0366, top + 0.042, hz, [0, 0, PI / 2]);
    }
  }

  // ── 一階：壁の灯り
  {
    const y = F[0];
    const x = IX0 + 0.012;
    const cy = y + 0.4;
    const cz = 0.02;
    // 壁の灯り：真鍮の皿から、上へ光がのびる
    const washM = new THREE.MeshBasicMaterial({ map: cone(0.42), color: 0xffa560, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const bag = new Bag();
    for (const z of [-0.24, 0.3]) {
      const sy = y + 0.36;
      B.put(M.brass, lathe([[0, 0], [0.006, 0], [0.03, 0.022], [0.032, 0.03], [0.028, 0.03], [0.006, 0.006], [0, 0.006]], 16), IX0 + 0.03, sy, z);
      B.put(M.brass, rod(v3(IX0 + 0.004, sy + 0.006, z), v3(IX0 + 0.03, sy + 0.004, z), 0.004, 0.004, 6));
      lamps[0].push(add(body, new THREE.CircleGeometry(0.027, 16).rotateX(-PI / 2), glow(0xffd9a0, 1.7), IX0 + 0.03, sy + 0.027, z));
      lamps[0].push(halo(body, 0xffb060, 0.3, 0.4, IX0 + 0.04, sy + 0.05, z));
      bag.put(washM, quad(v3(IX0 + 0.0095, sy + 0.022, z - 0.11), v3(IX0 + 0.0095, sy + 0.022, z + 0.11), v3(IX0 + 0.0095, sy + 0.27, z + 0.11), v3(IX0 + 0.0095, sy + 0.27, z - 0.11)));
    }
    lamps[0].push(...bag.build(body, { cast: false, receive: false }));
  }
}
