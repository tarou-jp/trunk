// ポケットの封筒。押すと抜けて裏を見せ、もう一度押すと、ふたが開いて手紙が出てくる。

import * as THREE from 'three';
import { mat, add, flatG, board, fit, paint, F_HAND } from './kit.js';
import { paintPaper } from './art.js';
import { v3, PI } from './parts.js';
import { panelG, bendG, corner, waxHalves } from './forms.js';

const sm = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const toward = (v, goal, step) => (v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step));

export function buildLetter(ctx, page) {
  const { M, ticks, redraws, sheet, anchor, hit, blockers, state, content, audio } = ctx;
  const sfx = (name) => { if (audio) audio.sfx(name); };
  const EW = 0.34;
  const EH = 0.235;
  const bulge = (x, y) => 0.0062 * Math.max(0, Math.cos((PI * x) / EW)) ** 0.8 * Math.max(0, Math.cos((PI * y) / EH)) ** 0.8;   // 手紙が入っているぶんのふくらみ
  const near = (x) => corner(EW / 2 - Math.abs(x), 0.007);
  const vee = (x) => { const u = Math.min(1, Math.abs(x) / (EW / 2)); const f = (v) => Math.sqrt(v * v + 0.012); return ((f(u) - f(0)) / (f(1) - f(0))) ** 0.94; };   // 先の丸い、ゆるく反った斜めの線
  const paperM = mat(0xe6d6b4, { roughness: 0.88, emissive: 0xf0d8a8, emissiveIntensity: 0.34 });
  const inside = mat(0x2f7f78, { roughness: 0.9 });

  const o = new THREE.Group();   // 下のふち
  const g = new THREE.Group();   // まんなか。+z が、ふたのある裏側
  g.position.y = EH / 2;
  o.add(g);
  page.add(o);
  const whole = { x0: -EW / 2, x1: EW / 2, lo: (x) => -EH / 2 + near(x), hi: (x) => EH / 2 - near(x), nu: 18, nv: 10, r: 0.007 };
  const front = new THREE.Group();   // 宛名の側（-z を向く）
  front.rotation.y = PI;
  g.add(front);
  add(front, panelG({ ...whole, z: (x, y) => 0.0032 + bulge(x, y) * 0.5, t: 0.0012 }), paperM).castShadow = true;
  add(g, panelG({ ...whole, z: (x, y) => -0.0016 - bulge(x, y) * 0.5, face: true }), inside);
  const face = sheet(paint(1024, 708, (c, w, h) => paintPaper(c, w, h, 'mail')), EW, EH, { roughness: 0.85 });
  face.geometry = panelG({ ...whole, z: (x, y) => 0.0035 + bulge(x, y) * 0.5, face: true });
  front.add(face);
  add(g, panelG({ ...whole, hi: (x) => Math.min(EH / 2 - near(x), -0.012 + (EH / 2 + 0.012) * vee(x)), z: (x, y) => 0.0034 + bulge(x, y), t: 0.0012, nu: 40 }), paperM).castShadow = true;
  // ふた。表の紙の上のふちで折れている
  const flap = new THREE.Group();
  flap.position.set(0, EH / 2, 0.00115);
  g.add(flap);
  const flapZ = (x, y) => 0.00415 + bulge(x, EH / 2 + y);
  const flapLo = (x) => -0.147 * (1 - vee(x)) - 0.003;
  const flapO = { x0: -EW / 2, x1: EW / 2, hi: (x) => 0.0022 - near(x) * 0.6, nu: 34, nv: 8, r: 0.007 };
  add(flap, panelG({ ...flapO, lo: flapLo, z: flapZ, t: 0.0012 }), paperM).castShadow = true;
  // ふたのふちが落とす、細い影
  const shade = new THREE.MeshBasicMaterial({ color: 0x4a3018, transparent: true, opacity: 0.16, depthWrite: false });
  for (const d of [0.0012, 0.0026]) add(flap, panelG({ ...flapO, lo: (x) => flapLo(x) - d * (1 - Math.abs(x) / (EW / 2)) ** 0.3, z: (x, y) => flapZ(x, y) - 0.0011, face: true }), shade);
  // 封蝋：ふたの先と本体にまたがって留めている。開けると割れて、半分がふたに、半分が本体に残る
  const SEAL = -0.1522;
  const waxZ = 0.0034 + bulge(0, EH / 2 + SEAL) - 0.0006;   // 本体の紙の上
  const [w0, w1] = waxHalves();
  const waxUp = add(flap, w0, M.red, 0, SEAL, waxZ - flap.position.z);
  const waxLow = add(g, w1, M.red, 0, EH / 2 + SEAL, waxZ);
  waxUp.castShadow = waxLow.castShadow = true;
  let broken = false;   // 一度割れたら、もう元には戻らない
  const snap = () => {
    broken = true;
    waxUp.position.x += 0.0006;
    waxUp.position.y += 0.0011;
    waxUp.rotation.z = 0.05;
    waxLow.position.y -= 0.0006;
    waxLow.rotation.z = -0.03;
  };

  // 手紙
  const LW = 0.3;
  const LH = 0.2;
  const words = content.letter;
  const b = board(1200, 800);
  const draw = () => b.draw((q, w, h) => {
    q.fillStyle = '#fbf5e6';
    q.fillRect(0, 0, w, h);
    const x = w * 0.09;
    const body = 0.115;                       // 一行の高さ
    q.fillStyle = '#2a2a3a';
    const size = Math.min(...words.lines.map((ln) => fit(q, ln, w * 0.82, h * 0.088, F_HAND, 400)));   // どの行も同じ大きさの字
    q.font = `400 ${size}px ${F_HAND}`;
    words.lines.forEach((ln, i) => q.fillText(ln, x, h * (0.14 + body * i)));
    if (words.ps) {
      const y = h * (0.14 + body * words.lines.length + 0.075);
      const s = fit(q, `P.S.  ${words.ps}`, w * 0.82, size, F_HAND, 400);
      q.fillStyle = '#b5362a';
      q.font = `400 ${s}px ${F_HAND}`;
      q.fillText('P.S.', x, y);
      q.fillText(words.ps, x + q.measureText('P.S.  ').width, y);
    }
    q.fillStyle = '#2a2a3a';
    fit(q, content.owner.name, w * 0.6, h * 0.115, F_HAND, 400);
    q.fillText(content.owner.name, x, h * 0.84);
  });
  draw();
  redraws.push(draw);
  const L = new THREE.Group();
  g.add(L);
  // 三つに折ってあった紙。封筒から出ると、折り目が立つ
  const plain = { x0: -LW / 2, x1: LW / 2, lo: (x) => -LH / 2 + corner(LW / 2 - Math.abs(x), 0.003), hi: (x) => LH / 2 - corner(LW / 2 - Math.abs(x), 0.003), nu: 4, nv: 30, r: 0.003 };
  const crease = (x, y) => 0.0048 * Math.abs(Math.sin(3 * PI * (y / LH + 0.5))) ** 0.8 + 0.002 * Math.cos((PI * x) / LW);
  const lb = add(L, bendG({ ...plain, z: () => 0, t: 0.0008 }, crease), M.paper);
  lb.castShadow = true;
  const lm = sheet(b.t, LW, LH, { roughness: 0.85, color: 0xa89c88, emissive: 0xfff0dc, emissiveMap: b.t, emissiveIntensity: 0.52 });
  lm.geometry = bendG({ ...plain, z: () => 0.0003, face: true }, (x, y) => crease(x, y) + 0.0003);
  lm.updateMorphTargets();
  L.add(lm);

  // ── 押せる所
  const to = v3(0.88, 1.33, 0.44);
  const box = add(g, flatG(EW, EH, 0.026), M.dark);
  box.visible = false;
  hit(box, 'letter', 0, anchor(page, to.x, to.y + 0.02, to.z + 0.05), 0.5);
  let k = 0;
  let co = 0;
  let want = false;
  Object.assign(box.userData, { fit: [ctx.lite ? 0.43 : 0.62, 0.52], nocard: true, poke: () => { if (k === 1) want = !want; } });
  lm.userData = { proxy: () => box };
  blockers.push(lm);

  const REST = v3(1.2, 0.848, 0.017);
  let c0 = 0;
  ticks.push((t, dt) => {
    const on = state.sel === box;
    if (!on) want = false;
    co = toward(co, on && want && k === 1 ? 1 : 0, dt / (on && want ? 1.35 : 0.8));
    const k0 = k;
    if (on || co === 0) k = toward(k, on ? 1 : 0, dt / (on ? 1.15 : 0.95));
    if (k0 === 0 && k > 0) sfx('sleeve');
    if (c0 === 0 && co > 0) { if (!broken) { snap(); sfx('wax'); } sfx('paper'); }
    if (c0 < 0.42 && co >= 0.42) sfx('page');
    c0 = co;
    const a = sm(k, 0, 0.44);
    const e = sm(k, 0.4, 1);
    const peek = k === 0 ? box.userData.hot * 0.015 : 0;
    o.position.set(REST.x + (to.x - REST.x) * e, REST.y + peek + a * 0.2 + (to.y - EH / 2 - REST.y - 0.2) * e + (on ? Math.sin(t * 1.2) * 0.003 * e : 0), REST.z + (to.z - REST.z) * e);
    o.rotation.set(0.32 * a * (1 - e), 0, 0.045 * (1 - a));
    g.rotation.y = PI * (1 - sm(k, 0.55, 1));
    const ajar = broken ? 0.13 * sm(k, 0.6, 1) : 0;   // 封が切れているので、手に取るとふたが少し浮く
    flap.rotation.x = -(ajar + (3.4 - ajar) * sm(co, 0, 0.4));
    const r = sm(co, 0.34, 0.68);
    const f = sm(co, 0.64, 0.84);
    const d = sm(co, 0.76, 1);
    lb.morphTargetInfluences[0] = lm.morphTargetInfluences[0] = r;
    L.position.set(0, -0.014 + r * 0.225 - d * 0.19, f * 0.075);
  });
}
