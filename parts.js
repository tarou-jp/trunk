// 造形の道具。ろくろ形、面取りした板、曲線に沿った管、ふくらんだ布、葉、歯車など。

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const PI = Math.PI;
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;
export const Q = { k: 1 };   // 丸みの細かさ（スマホでは粗くする）
const seg = (n, min = 6) => Math.max(min, Math.round(n * Q.k));

// ろくろ形。断面は [半径, 高さ] を下から上へ（内側は上から下へ）
export function lathe(pts, n = 28) {
  return new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(Math.max(p[0], 1e-5), p[1])), seg(n, 8));
}

// 角を丸めた四角
export function rrShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, PI / 2, PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, PI, PI * 1.5, false);
  return s;
}
export function circleShape(r, cx = 0, cy = 0) {
  const s = new THREE.Path();
  s.absarc(cx, cy, r, 0, PI * 2, true);
  return s;
}

// 形を厚み方向（z）へ押し出す。ふちは面取り。z の中心が 0
export function extrude(shape, depth, bevel = 0.003, o = {}) {
  const b = Math.min(bevel, depth / 2 - 1e-4);
  const d = Math.max(depth - b * 2, 2e-4);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: seg(10, 4), ...o,
  });
  g.translate(0, 0, -d / 2);
  return g;
}
// 角丸の板（XY に広がり、厚みは z）
export const plate = (w, h, t, r = 0.006, bevel = 0.002) => extrude(rrShape(w, h, r), t, bevel);

// +z を外向き、+y を上として作った形を、面に取りつける
export function onFace(g, p, n, up) {
  const x = new THREE.Vector3().crossVectors(up, n).normalize();
  const m = new THREE.Matrix4().makeBasis(x, up.clone().normalize(), n.clone().normalize());
  m.setPosition(p);
  g.applyMatrix4(m);
  return g;
}

// 曲線に沿った管。r は数か、位置 0〜1 から太さを返す関数。rx, ry で断面を楕円に
// wide を渡すと、断面の rx がその向きに広がる（革ひものような平たい帯に）
export function tube(points, r, { radial = 8, steps = 0, rx = 1, ry = 1, closed = false, caps = true, wide = null } = {}) {
  const pts = points.map((p) => (p.isVector3 ? p : v3(p[0], p[1], p[2])));
  const curve = pts.length === 2 ? new THREE.LineCurve3(pts[0], pts[1]) : new THREE.CatmullRomCurve3(pts, closed, 'centripetal');
  const n = steps || (pts.length === 2 ? 1 : seg(pts.length * 5, 6));
  const R = seg(radial, 5);
  const fr = curve.computeFrenetFrames(n, closed);
  if (wide) {
    for (let i = 0; i <= n; i++) {
      const t = fr.tangents[i];
      fr.normals[i].copy(wide).addScaledVector(t, -t.dot(wide)).normalize();
      fr.binormals[i].crossVectors(t, fr.normals[i]);
    }
  }
  const rad = typeof r === 'function' ? r : () => r;
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const ring = (i, k) => {
    const u = i / n;
    const c = curve.getPointAt(Math.min(u, 1));
    const N = fr.normals[i];
    const B = fr.binormals[i];
    const rr = rad(u) * k;
    for (let j = 0; j <= R; j++) {
      const a = (j / R) * PI * 2;
      const cx = -Math.cos(a);
      const cy = Math.sin(a);
      pos.push(c.x + (N.x * cx * rx + B.x * cy * ry) * rr, c.y + (N.y * cx * rx + B.y * cy * ry) * rr, c.z + (N.z * cx * rx + B.z * cy * ry) * rr);
      const nx = cx / rx;
      const ny = cy / ry;
      const l = Math.hypot(nx, ny);
      nor.push((N.x * nx + B.x * ny) / l, (N.y * nx + B.y * ny) / l, (N.z * nx + B.z * ny) / l);
      uv.push(j / R, u);
    }
  };
  const ends = caps && !closed;
  if (ends) ring(0, 0);
  for (let i = 0; i <= n; i++) ring(i, 1);
  if (ends) ring(n, 0);
  const rows = n + 1 + (ends ? 2 : 0);
  for (let j = 1; j < rows; j++) {
    for (let i = 1; i <= R; i++) {
      const a = (R + 1) * (j - 1) + (i - 1);
      const b = (R + 1) * j + (i - 1);
      const c = (R + 1) * j + i;
      const d = (R + 1) * (j - 1) + i;
      idx.push(a, b, d, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
// まっすぐな棒（太さを両端で変えられる）
export function rod(a, b, r0, r1 = r0, radial = 8) {
  return tube([a, b], (u) => r0 + (r1 - r0) * u, { radial });
}

// 布団や枕のような、角の取れた柔らかい箱。bump(v, n) で起伏をつける
export function softBox(w, h, d, r, { sx = 10, sy = 3, sz = 8, bump = null } = {}) {
  let g = new THREE.BoxGeometry(w, h, d, seg(sx, 3), seg(sy, 2), seg(sz, 3));
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-5);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const q = new THREE.Vector3();
  const n = new THREE.Vector3();
  r = Math.min(r, w / 2, h / 2, d / 2);
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    q.set(clamp(v.x, -w / 2 + r, w / 2 - r), clamp(v.y, -h / 2 + r, h / 2 - r), clamp(v.z, -d / 2 + r, d / 2 - r));
    n.copy(v).sub(q);
    if (n.lengthSq() > 1e-12) { n.normalize(); v.copy(q).addScaledVector(n, r); } else n.set(0, 1, 0);
    uv[i * 2] = v.x / w + 0.5;
    uv[i * 2 + 1] = v.z / d + 0.5;
    if (bump) bump(v, n);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// 葉：付け根が原点、+y へ伸び、先は +z へ反る。中央に折り目
export function leafG(len, wid, { bend = 0.5, fold = 0.35, rows = 5, point = 0.75 } = {}) {
  const pos = [];
  const uv = [];
  const idx = [];
  const nr = seg(rows, 3);
  for (let i = 0; i <= nr; i++) {
    const u = i / nr;
    const hw = (wid / 2) * Math.sin(PI * u ** point) ** 0.85;
    const a = bend * u;
    const y = bend ? (len * Math.sin(a)) / bend : len * u;
    const z = bend ? (len * (1 - Math.cos(a))) / bend : 0;
    for (const s of [-1, 0, 1]) {
      pos.push(s * hw, y, z + Math.abs(s) * hw * fold);
      uv.push(s * 0.5 + 0.5, u);
    }
    if (i < nr) {
      const b = i * 3;
      idx.push(b, b + 1, b + 3, b + 1, b + 4, b + 3, b + 1, b + 2, b + 4, b + 2, b + 5, b + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// 歯車（XY に広がり、厚みは z）
export function gearG(r, teeth, th, { hole = r * 0.16, cut = 0, bevel = 0.0012 } = {}) {
  const s = new THREE.Shape();
  const st = (PI * 2) / teeth;
  const r0 = r * 0.82;
  for (let i = 0; i < teeth; i++) {
    const a = i * st;
    const P = (rr, k) => [Math.cos(a + st * k) * rr, Math.sin(a + st * k) * rr];
    s[i ? 'lineTo' : 'moveTo'](...P(r0, 0));
    s.lineTo(...P(r0, 0.22));
    s.lineTo(...P(r, 0.36));
    s.lineTo(...P(r, 0.64));
    s.lineTo(...P(r0, 0.78));
  }
  s.closePath();
  s.holes.push(circleShape(hole));
  for (let i = 0; i < cut; i++) s.holes.push(circleShape(r * 0.19, Math.cos((i * PI * 2) / cut) * r * 0.48, Math.sin((i * PI * 2) / cut) * r * 0.48));
  return extrude(s, th, bevel, { curveSegments: 6 });
}

// 鋲の頭（+y が上の、平たい半球）
export const domeG = (r, flat = 0.6) => {
  const g = new THREE.SphereGeometry(r, seg(10, 6), 4, 0, PI * 2, 0, PI / 2);
  g.scale(1, flat, 1);
  return g;
};
export const ballG = (r, s = 14) => new THREE.SphereGeometry(r, seg(s, 6), seg(Math.max(6, s - 4), 5));

// ばね
export function springG(r, h, turns, wire) {
  const pts = [];
  const n = turns * 10;
  for (let i = 0; i <= n; i++) pts.push(v3(Math.cos((i / 10) * PI * 2) * r, (i / n) * h, Math.sin((i / 10) * PI * 2) * r));
  return tube(pts, wire, { radial: 5, steps: n });
}

// +y 向きに作った形を、pos から dir の向きへ立てる
export function aim(g, pos, dir) {
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), dir.clone().normalize()));
  g.translate(pos.x, pos.y, pos.z);
  return g;
}

// 額ぶち（四角い穴のあいた板）
export function frameG(w, h, bar, depth, r = 0.004) {
  const s = rrShape(w, h, r);
  const iw = w / 2 - bar;
  const ih = h / 2 - bar;
  const hole = new THREE.Path();
  hole.moveTo(-iw, -ih); hole.lineTo(-iw, ih); hole.lineTo(iw, ih); hole.lineTo(iw, -ih); hole.closePath();
  s.holes.push(hole);
  return extrude(s, depth, Math.min(0.002, depth / 3));
}

// 半分だけ回したろくろ形（引き出しの取っ手など）
export function halfLathe(pts, n = 12) {
  return new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(Math.max(p[0], 1e-5), p[1])), seg(n, 6), 0, PI);
}

// 2 点のあいだに、たるんだ線を張る
export function sagPoints(a, b, sag, n = 8) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const p = a.clone().lerp(b, u);
    p.y -= Math.sin(u * PI) * sag;
    out.push(p);
  }
  return out;
}
