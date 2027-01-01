// 形と絵を作るための小道具。モデルファイルは使わず、すべてコードで組む。

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const F_GOTHIC = '"Zen Kaku Gothic New"';
export const F_DOT = '"DotGothic16"';
export const F_HAND = '"Yomogi"';

export const mat = (color, o = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
export const glow = (color, k = 1) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k > 1 ? 1 + (k - 1) * 0.3 : k) });   // 光る物は、にじみ出すぎない明るさに抑える

export function add(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
// 午後の太陽が進む向き（左のホーム側から、奥へ少し振って差しこむ）
export const SUN = new THREE.Vector3(0.74, -0.643, 0.198).normalize();
export const QUALITY = { bevel: true };
export const flatG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// 箱の角はほんの少し落とす。角に光が乗って、積み木に見えなくなる
export const boxG = (w, h, d) => {
  const m = Math.min(w, h, d);
  if (!QUALITY.bevel || m < 0.016) return flatG(w, h, d);
  return new RoundedBoxGeometry(w, h, d, 1, Math.min(0.013, m * 0.26));
};
export const rboxG = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, r);
export const cylG = (rt, rb, h, s = 20) => new THREE.CylinderGeometry(rt, rb, h, s);

function texture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// 一度だけ描く絵
export function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.textBaseline = 'middle';
  draw(g, w, h);
  return texture(c);
}

// 何度も描き替える絵（発車標・列車の窓）
export function board(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const t = texture(c);
  return {
    c, g, t, w, h,
    draw(fn) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.shadowBlur = 0;
      g.clearRect(0, 0, w, h);
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      fn(g, w, h);
      t.needsUpdate = true;
    },
  };
}

export function fit(g, text, maxW, size, font, weight = 500) {
  let s = size;
  g.font = `${weight} ${s}px ${font}`;
  while (g.measureText(text).width > maxW && s > 8) {
    s -= 2;
    g.font = `${weight} ${s}px ${font}`;
  }
  return s;
}

export function tile(tex, rx, ry) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  return tex;
}

// 画像を枠いっぱいに、縦横比を保って敷く
export function cover(g, img, x, y, w, h) {
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s;
  const sh = h / s;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ぼんやりした光の玉（灯りのにじみ用）
let glowTex = null;
export function glowTexture() {
  if (!glowTex) {
    glowTex = paint(128, 128, (g) => {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.25, 'rgba(255,255,255,0.35)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    });
  }
  return glowTex;
}
export function glowSprite(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  s.scale.setScalar(size);
  return s;
}

// 置いた場所の寸法どおりに模様を敷く（箱の大きさで木目が伸び縮みしないように）
export function worldUV(geo, size) {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i) / size, p.getZ(i) / size);
    else if (ax >= az) uv.setXY(i, p.getZ(i) / size, p.getY(i) / size);
    else uv.setXY(i, p.getX(i) / size, p.getY(i) / size);
  }
  uv.needsUpdate = true;
}

// 同じ素材の形をひとつにまとめて置く（描画の回数を減らす）
export class Bag {
  constructor() { this.m = new Map(); }
  put(material, geo, x = 0, y = 0, z = 0, rot = null, scale = null) {
    // 頂点の使いまわし（index）は残す。ばらすと、計算する点が三〜五倍に増える
    const g = geo.clone();
    if (!g.index) {
      const n = g.attributes.position.count;
      const ix = new Uint32Array(n);
      for (let i = 0; i < n; i++) ix[i] = i;
      g.setIndex(new THREE.BufferAttribute(ix, 1));
    }
    g.clearGroups();
    if (scale) g.scale(scale[0], scale[1], scale[2]);
    if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], rot[3] || 'XYZ')));
    g.translate(x, y, z);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    if (!this.m.has(material)) this.m.set(material, []);
    this.m.get(material).push(g);
    return this;
  }
  // inner（入れ物と、中かどうかの見分け方）を渡すと、中に収まる部品だけを別にまとめる
  build(parent, { cast = true, receive = true, inner = null } = {}) {
    const out = [];
    const jobs = [];
    for (const [material, list] of this.m) {
      if (!inner) { jobs.push([material, list, parent]); continue; }
      const is = list.map((g) => { g.computeBoundingBox(); return inner.has(g.boundingBox); });
      const a = list.filter((_, i) => !is[i]);
      const b = list.filter((_, i) => is[i]);
      if (a.length) jobs.push([material, a, parent]);
      if (b.length) jobs.push([material, b, inner.group]);
    }
    for (const [material, list, home] of jobs) {
      const geo = mergeGeometries(list, false);
      if (material.userData.uv) worldUV(geo, material.userData.uv);
      const mesh = new THREE.Mesh(geo, material);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      home.add(mesh);
      out.push(mesh);
    }
    this.m.clear();
    return out;
  }
}

// 灯りの下にうっすら見える光の円すい（上が頂点）
export function beamMaterial(color, k = 0.16) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color(color) }, uK: { value: k } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uC; uniform float uK; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float rim = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0., 1.), 1.7);
        float a = pow(clamp(vUv.y, 0., 1.), 1.8) * rim * uK; gl_FragColor = vec4(uC * a, 1.); }`,
  });
}

// くり返し敷ける、もやもやした濃淡（汚れ・苔・雲の元）
export function noiseCanvas(size = 256, seed = 1, octaves = 4) {
  const r = mulberry(seed);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const acc = new Float32Array(size * size);
  let amp = 1;
  let tot = 0;
  for (let o = 0; o < octaves; o++) {
    const n = 4 << o;
    const grid = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) grid[i] = r();
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * n;
      const y0 = Math.floor(fy);
      const ty = fy - y0;
      const sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * n;
        const x0 = Math.floor(fx);
        const tx = fx - x0;
        const sx = tx * tx * (3 - 2 * tx);
        const a = grid[(y0 % n) * n + (x0 % n)];
        const b = grid[(y0 % n) * n + ((x0 + 1) % n)];
        const cc = grid[((y0 + 1) % n) * n + (x0 % n)];
        const d = grid[((y0 + 1) % n) * n + ((x0 + 1) % n)];
        acc[y * size + x] += (a + (b - a) * sx + (cc - a) * sy + (a - b - cc + d) * sx * sy) * amp;
      }
    }
    tot += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < size * size; i++) {
    const v = Math.max(0, Math.min(255, (acc[i] / tot) * 255));
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// 明るさを高さとみなして、でこぼこ（法線）の絵にする
export function normalFrom(canvas, strength = 2) {
  const w = canvas.width;
  const h = canvas.height;
  const src = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const g = out.getContext('2d');
  const img = g.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const i = (y * w + x) * 4;
      img.data[i] = (-dx * l * 0.5 + 0.5) * 255;
      img.data[i + 1] = (dy * l * 0.5 + 0.5) * 255;
      img.data[i + 2] = (l * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(out);
  t.anisotropy = 8;
  return t;
}

// ───────────────────────── 画面の中の操作盤
// 絵を描くついでに、押せる場所を登録する。光線が当たった uv で、どのボタンかを決める
export function panel(w, h, paint) {
  const b = board(w, h);
  let hot = null;
  let btns = [];
  const ui = { btn(id, x, y, bw, bh, fn) { btns.push({ id, x, y, w: bw, h: bh, fn }); return hot === id; } };
  const redraw = () => { btns = []; b.draw((g) => paint(g, w, h, ui)); };
  const find = (uv) => {
    if (!uv) return null;
    const x = uv.x * w;
    const y = (1 - uv.y) * h;
    for (let i = btns.length - 1; i >= 0; i--) { const q = btns[i]; if (x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) return q; }
    return null;
  };
  return {
    t: b.t,
    redraw,
    move(uv) { const q = find(uv); const id = q ? q.id : null; if (id !== hot) { hot = id; redraw(); } return !!q; },
    press(uv) { const q = find(uv); if (!q) return false; q.fn(); redraw(); return true; },
  };
}

// 角の丸い四角の道筋
export function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// 丸いボタンに、線で描いた矢印（'l' 左、'r' 右、'go' 右上）
export function iconBtn(g, cx, cy, r, kind, hot, ink = '230,223,204') {
  g.fillStyle = `rgba(${ink},${hot ? 0.26 : 0.1})`;
  g.beginPath(); g.arc(cx, cy, r, 0, 6.3); g.fill();
  g.strokeStyle = `rgba(${ink},${hot ? 1 : 0.75})`;
  g.lineWidth = r * 0.16;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const a = r * 0.36;
  g.beginPath();
  if (kind === 'go') { g.moveTo(cx - a, cy + a); g.lineTo(cx + a, cy - a); g.moveTo(cx - a * 0.3, cy - a); g.lineTo(cx + a, cy - a); g.lineTo(cx + a, cy + a * 0.3); } else {
    const s = kind === 'l' ? -1 : 1;
    g.moveTo(cx - s * a * 0.45, cy - a); g.lineTo(cx + s * a * 0.55, cy); g.lineTo(cx - s * a * 0.45, cy + a);
  }
  g.stroke();
}

// 幅に合わせて折り返す（日本語は字ごと、英語は語ごと）
export function wrap(g, text, maxW) {
  const out = [];
  let line = '';
  for (const tok of String(text).match(/[\x21-\x7e]+\s*|\s+|[^\x00-\x7e]/g) || []) {
    if (line && g.measureText(line + tok).width > maxW) { out.push(line.trimEnd()); line = tok.trimStart(); } else line += tok;
  }
  if (line.trim()) out.push(line.trimEnd());
  return out;
}

// 題名を、ことばの切れ目で折る（中黒・空白・ひらがなのうしろ）。max 行に収まるまで、字を小さくする
export function titleWrap(g, title, maxW, size, max = 3, font = F_GOTHIC) {
  const parts = String(title).match(/[^・\sぁ-ん]*[ぁ-ん]*[・\s]?/g).filter(Boolean);
  for (let s = size; ; s *= 0.95) {
    g.font = `900 ${s}px ${font}`;
    const lines = [];
    for (const p of parts) {
      const n = lines.length - 1;
      if (n >= 0 && g.measureText((lines[n] + p).trimEnd()).width <= maxW) lines[n] += p; else lines.push(p);
    }
    if (s < 8 || (lines.length <= max && lines.every((t) => g.measureText(t.trimEnd()).width <= maxW))) return { lines: lines.map((t) => t.trimEnd()), size: s };
  }
}
