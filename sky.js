// トランクが漂っている宇宙。頭上に銀河の帯、足もとに縞のある大きな惑星、まわりを岩がゆっくり流れていく。

import * as THREE from 'three';
import { noiseCanvas, mulberry } from './kit.js';

// 恒星のある向き（トランクの左うしろ、高め）。光はここから来る
export const MOON = new THREE.Vector3(-0.56, 0.5, -0.66).normalize();
// 惑星のある向き（正面から見て、トランクの向こうの下）と、見かけの大きさ
const PLANET_DIR = new THREE.Vector3(-0.3, -0.83, -0.47).normalize();
const PLANET_D = 600;
const PLANET_R = PLANET_D * Math.sin(THREE.MathUtils.degToRad(41));

export function buildSky(scene, { lite = false } = {}) {
  const uT = { value: 0 };
  const uSun = { value: MOON };
  const n = new THREE.CanvasTexture(noiseCanvas(lite ? 256 : 512, 7, 6));
  n.wrapS = n.wrapT = THREE.RepeatWrapping;
  n.minFilter = THREE.LinearFilter;   // 経度の継ぎ目に線が出ないよう、縮小用の絵は作らない
  n.generateMipmaps = false;
  const uN = { value: n };

  // ── 星と銀河
  const ax = new THREE.Vector3(0.42, 0.78, -0.46).normalize();
  const e1 = new THREE.Vector3(0, 1, 0).cross(ax).normalize();
  const e2 = ax.clone().cross(e1).normalize();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(300, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: { uT, uSun, uN, uAx: { value: ax }, uE1: { value: e1 }, uE2: { value: e2 } },
      vertexShader: `varying vec3 vD; varying vec3 vW;
        void main(){ vD = position; vW = mat3(modelMatrix) * position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform float uT; uniform vec3 uSun; uniform vec3 uAx; uniform vec3 uE1; uniform vec3 uE2; uniform sampler2D uN;
        varying vec3 vD; varying vec3 vW;
        float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        vec3 stars(vec3 d, float sc, float th, float size, float seed){
          vec3 g = d * sc + seed; vec3 id = floor(g); float r = hash(id);
          vec3 o = vec3(hash(id + 3.1), hash(id + 7.7), hash(id + 11.3)) - 0.5;
          float s = step(th, r) * smoothstep(size, size * 0.12, length(fract(g) - 0.5 - o * 0.5));
          float q = fract(r * 91.7);
          vec3 col = mix(vec3(1.3, 0.92, 0.62), vec3(0.72, 0.86, 1.3), smoothstep(0.12, 0.55, q));
          return col * s * (0.22 + 2.2 * q * q * q) * (0.8 + 0.2 * sin(uT * (1.4 + q * 2.) + r * 80.));
        }
        void main(){
          vec3 d = normalize(vD);
          float lat = dot(d, uAx);
          vec2 uv = vec2(atan(dot(d, uE1), dot(d, uE2)) / 6.2831853, lat * 0.5);
          float n1 = texture2D(uN, uv * vec2(3., 2.) + 0.11).r;
          float n2 = texture2D(uN, uv * vec2(7., 5.) + vec2(0.37, 0.6)).r;
          float n3 = texture2D(uN, uv * vec2(2., 1.5) + vec2(0.7, 0.2)).r;
          float band = exp(-lat * lat * 10.);
          float cloud = smoothstep(0.34, 0.78, n1 * 0.62 + n2 * 0.38);
          float dust = smoothstep(0.46, 0.7, n2 * 0.6 + n3 * 0.4) * exp(-lat * lat * 46.);
          vec3 c = vec3(0.0035, 0.005, 0.013);
          c += vec3(0.15, 0.18, 0.3) * band * (0.2 + cloud) * (1. - dust * 0.85) * 0.42;
          float neb = smoothstep(0.5, 0.86, n3) * (0.25 + band) * (1. - lat * lat);
          c += mix(vec3(0.3, 0.13, 0.05), vec3(0.04, 0.26, 0.32), smoothstep(0.35, 0.7, n1)) * neb * 0.3;
          float dens = 0.55 + band * 1.3 * (1. - dust * 0.6);
          c += stars(d, 60., 0.986, 0.11, 0.) * 2.2;
          c += stars(d, 150., 0.972, 0.16, 13.) * 1.1 * dens;
          c += stars(d, 330., 0.94, 0.26, 31.) * 0.5 * dens;
          float m = max(dot(normalize(vW), uSun), 0.);
          c += vec3(0.5, 0.6, 0.9) * pow(m, 40.) * 0.1 + vec3(0.8, 0.86, 1.) * pow(m, 700.) * 0.9;
          c += vec3(3., 2.9, 2.6) * smoothstep(0.99978, 0.9999, m);
          gl_FragColor = vec4(c, 1.);
        }`,
    }),
  );
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  scene.add(dome);
  const spinAx = new THREE.Vector3(0.3, 1, 0.2).normalize();

  // ── 足もとの惑星：縞のあるガスの星。恒星の側の縁だけが明るい
  const pc = PLANET_DIR.clone().multiplyScalar(PLANET_D);
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_R, lite ? 64 : 128, lite ? 48 : 96),
    new THREE.ShaderMaterial({
      fog: false,
      uniforms: { uT, uSun, uN },
      vertexShader: `varying vec3 vN; varying vec3 vL; varying vec3 vWp;
        void main(){ vL = position; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uT; uniform vec3 uSun; uniform sampler2D uN;
        varying vec3 vN; varying vec3 vL; varying vec3 vWp;
        void main(){
          vec3 p = normalize(vL);
          float lat = asin(clamp(p.y, -1., 1.));
          vec2 uv = vec2(atan(p.z, p.x) / 6.2831853 + uT * 0.0011, lat / 3.14159);
          float t1 = texture2D(uN, uv * vec2(5., 11.)).r;
          float t2 = texture2D(uN, uv * vec2(11., 29.) + vec2(uT * 0.0007, 0.3)).r;
          float y = lat * 6.4 + (t1 - 0.5) * 1.1 + (t2 - 0.5) * 0.35;
          float b = 0.5 + 0.5 * sin(y * 3.1);
          float b2 = 0.5 + 0.5 * sin(y * 7.3 + 1.7);
          vec3 col = mix(vec3(0.05, 0.13, 0.17), vec3(0.52, 0.3, 0.19), smoothstep(0.2, 0.8, b));
          col = mix(col, vec3(0.72, 0.52, 0.36), b2 * b2 * b2 * 0.6);
          col = mix(col, vec3(0.07, 0.15, 0.17), smoothstep(0.56, 0.9, t2) * 0.5);
          col *= 0.6 + 0.7 * t1;
          vec3 N = normalize(vN);
          float day = smoothstep(-0.08, 0.5, dot(N, uSun));
          float fres = pow(1. - max(dot(N, normalize(cameraPosition - vWp)), 0.), 6.);
          vec3 c = col * day * 0.62 + vec3(0.008, 0.006, 0.018) * (0.5 + t1);
          c += vec3(0.3, 0.5, 1.) * fres * (0.03 + day * 0.4);
          gl_FragColor = vec4(c, 1.);
        }`,
    }),
  );
  planet.position.copy(pc);
  planet.rotation.set(0.5, 0.3, 0.42);
  planet.renderOrder = -9;
  planet.frustumCulled = false;
  scene.add(planet);

  // 大気：縁の外にうすく光がにじむ
  const RS = PLANET_R * 1.028;
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(RS, lite ? 64 : 128, lite ? 48 : 96),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uSun, uC: { value: pc }, uR: { value: PLANET_R }, uRs: { value: RS } },
      vertexShader: 'varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 uSun; uniform vec3 uC; uniform float uR; uniform float uRs; varying vec3 vWp;
        void main(){
          vec3 rd = normalize(vWp - cameraPosition);
          vec3 cp = cameraPosition + rd * dot(uC - cameraPosition, rd);   // 視線が星の中心にいちばん近づく点
          float h = (length(cp - uC) - uR) / (uRs - uR);
          float day = smoothstep(-0.4, 0.3, dot(normalize(cp - uC), uSun));
          float a = h > 0. ? pow(1. - clamp(h, 0., 1.), 2.6) : exp(h * 1.6);
          gl_FragColor = vec4(vec3(0.3, 0.52, 1.) * a * (0.04 + day) * 0.6, 1.);
        }`,
    }),
  );
  air.position.copy(pc);
  air.renderOrder = -8;
  air.frustumCulled = false;
  scene.add(air);

  // ── 惑星の小さな月（うしろへ回りこむと見える）
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(13, 40, 28),
    new THREE.ShaderMaterial({
      fog: false,
      uniforms: { uSun, uN },
      vertexShader: 'varying vec3 vN; varying vec3 vL; void main(){ vL = position; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 uSun; uniform sampler2D uN; varying vec3 vN; varying vec3 vL;
        void main(){
          vec3 p = normalize(vL);
          vec2 uv = vec2(atan(p.z, p.x) / 6.2831853, asin(clamp(p.y, -1., 1.)) / 3.14159);
          float a = texture2D(uN, uv * vec2(4., 3.)).r;
          float b = texture2D(uN, uv * vec2(10., 8.) + 0.4).r;
          float sea = smoothstep(0.52, 0.62, a);
          vec3 col = mix(vec3(0.62, 0.6, 0.58), vec3(0.3, 0.3, 0.34), sea) * (0.75 + 0.5 * b);
          float day = smoothstep(-0.05, 0.3, dot(normalize(vN), uSun));
          gl_FragColor = vec4(col * day * 0.9 + vec3(0.006, 0.006, 0.012), 1.);
        }`,
    }),
  );
  moon.position.set(0.64, 0.2, 0.74).normalize().multiplyScalar(520);
  moon.renderOrder = -9;
  scene.add(moon);

  // ── ゆっくり後ろへ流れていく岩（＝トランクは進んでいる）
  const rocks = [];
  {
    const r = mulberry(88);
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    const seen = new Map();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const key = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
      if (!seen.has(key)) seen.set(key, 0.68 + r() * 0.5);
      v.multiplyScalar(seen.get(key));
      p.setXYZ(i, v.x, v.y * 0.8, v.z);
    }
    g.computeVertexNormals();
    const count = lite ? 9 : 16;
    const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x77707c, roughness: 1, flatShading: true }), count);
    im.frustumCulled = false;
    scene.add(im);
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2;
      const d = 11 + r() * 30;
      rocks.push({
        x: (r() * 2 - 1) * 70, y: Math.sin(a) * d * 0.7 + 1, z: Math.cos(a) * d - 4,
        s: 0.25 + r() * r() * 1.5, v: 0.18 + r() * 0.22,
        ax: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), w: 0.05 + r() * 0.16, ph: r() * 6,
      });
    }
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const sc = new THREE.Vector3();
    const pos = new THREE.Vector3();
    rocks.update = (t) => {
      rocks.forEach((k, i) => {
        pos.set(((k.x - t * k.v + 70) % 140 + 140) % 140 - 70, k.y, k.z);
        q.setFromAxisAngle(k.ax, k.ph + t * k.w);
        m4.compose(pos, q, sc.setScalar(k.s));
        im.setMatrixAt(i, m4);
      });
      im.instanceMatrix.needsUpdate = true;
    };
  }

  return {
    update(t) {
      uT.value = t;
      dome.quaternion.setFromAxisAngle(spinAx, t * 0.0035);
      rocks.update(t);
    },
  };
}
