// 部屋の灯り。
// 手前からの一様な光で平らに見えていたので、部屋ごとに「主役の灯り」を一つ決めて影を落とし、
// まわりは小さな色つきの灯りで溜まりを作る。
//   三階：丸窓から差す青い星明かり（長い影）＋ 枕元の灯り ＋ ストーブの火
//   二階：机の上の吊り灯り（下へ落ちる光）＋ 床置きの灯り
//   一階：スクリーンの照り返し（客席が逆光になる）＋ ネオンの桃色
// 影の絵は部屋の中でしか使わず、物もほとんど動かないので、数コマに一度だけ描き直す。

import * as THREE from 'three';
import { beamMaterial, glowTexture, mulberry } from './kit.js';

export function buildLights(ctx) {
  const { body, root, lights, lamps, ticks, state, lite } = ctx;
  const { zb, F, C, IX0, stove } = ctx.dims;

  const keys = [];    // 影を落とす灯り
  const extra = [];   // [灯り, 階, 明るさ, ゆらぎ]

  const spot = (floor, color, power, from, to, angle, penumbra, far, shadow = false) => {
    const L = new THREE.SpotLight(color, 0, far, angle, penumbra, 1.6);
    L.position.set(...from);
    L.target.position.set(...to);
    body.add(L, L.target);
    if (shadow && !lite) {
      L.castShadow = true;
      L.shadow.mapSize.set(1024, 1024);
      L.shadow.camera.near = 0.04;
      L.shadow.camera.far = far;
      L.shadow.bias = -0.0012;
      L.shadow.normalBias = 0.004;
      L.shadow.autoUpdate = false;
      L.shadow.needsUpdate = true;
      keys.push(L);
    }
    extra.push([L, floor, power, 0]);
    return L;
  };
  const point = (floor, color, power, x, y, z, far, flick = 0) => {
    const L = new THREE.PointLight(color, 0, far, 2);
    L.position.set(x, y, z);
    body.add(L);
    extra.push([L, floor, power, flick]);
    return L;
  };

  // 三階：天井からの、やわらかい夜の明かり（窓から差し込む光にはしない）
  spot(2, 0x9fb6f0, 1.0, [0.05, C[2] - 0.03, 0.22], [-0.02, F[2], -0.02], 1.05, 1, 1.5, true);
  point(2, 0xffb466, 0.05, -0.04, F[2] + 0.17, zb + 0.09, 0.7);             // 枕元の灯り
  // 二階：吊り灯りは真下の机と床へ
  spot(1, 0xffc98a, 0.62, [-0.236, C[1] - 0.15, 0.1 + (0.4 - 0.31) * 0.6], [-0.236, F[1], 0.16], 1.02, 0.85, 1.1);
  // 一階：スクリーンの照り返し。奥から手前へ、少し下向き
  spot(0, 0x9fb4ff, 0.8, [-0.13, F[0] + 0.4, zb + 0.05], [-0.13, F[0] + 0.02, 0.45], 1.05, 1, 1.4);
  point(0, 0xffa050, 0.07, IX0 + 0.1, F[0] + 0.4, 0.02, 0.8);               // 壁の灯り

  // 部屋ごとのこれまでの灯りは、全体を持ち上げる弱い明かりに下げる。三階のは、ストーブの火にする
  lights[0].userData.k = 0.13;
  lights[1].userData.k = 0.2;
  lights[2].color.set(0xff8a4a);
  lights[2].position.set(stove.x, F[2] + 0.12, stove.z + 0.12);
  lights[2].distance = 0.9;

  // 光の筋：空気の中を通る光そのものを、薄い円すいで見せる
  const UP = new THREE.Vector3(0, 1, 0);
  const shaft = (floor, color, k, from, to, r0, r1) => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, 28, 1, true), beamMaterial(color, k));
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(UP, a.clone().sub(b).normalize());
    m.renderOrder = 3;
    body.add(m);
    lamps[floor].push(m);
    return m;
  };
  shaft(1, 0xffc98a, 0.4, [-0.236, C[1] - 0.15, 0.154], [-0.236, F[1] + 0.125, 0.154], 0.03, 0.2);

  let frame = 0;
  ticks.push((t) => {
    for (const [L, floor, power, flick] of extra) {
      const base = lights[floor];
      const on = base.userData.k > 0 ? Math.min(1, base.intensity / base.userData.k) : 0;
      L.intensity = power * on * state.pw * (1 + flick * Math.sin(t * 9));   // どれも電気の灯り
    }
    if (!keys.length || state.opened <= 0) return;
    // 影の絵そのものは使い回すが、トランクが揺れるので、当てはめる向きだけは毎コマ合わせる
    root.updateMatrixWorld(true);
    frame++;
    keys.forEach((L, i) => {
      L.shadow.updateMatrices(L);
      if (frame % 6 === 0) L.shadow.needsUpdate = true;
    });
  });
}
