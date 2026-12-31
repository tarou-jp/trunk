// ふたの裏の、引き出し二段。金具のレールに乗っていて、手で引いて開ける（押しても開く）。
// 中には写真が、書類のように縦に立って、左から右へ一列に並んでいる（一段に 20 枚まで）。
// 一枚は、つまんで上へ抜くか、押すと、手元に出てくる。

import * as THREE from 'three';
import { mat, boxG, flatG, Bag, board, mulberry } from './kit.js';
import { paintPolaroid } from './art.js';
import { PI, v3, lathe, plate, tube } from './parts.js';

const sm = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const toward = (v, goal, step) => (v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step));

const DEEP = 0.23;     // たんすの奥行き
const S = 0.2;         // 引き出せる長さ
export const PER = 20;

// 二段ぶんの写真。まだ一枚も無いうちは、見本の絵を 20 枚ずつ入れておく
export function albumOf(content) {
  const own = [0, 1].map((i) => (((content.album || [])[i]) || []).slice(0, PER).map((p) => (typeof p === 'string' ? { photo: p } : p)));
  if (own[0].length || own[1].length) return own;
  const art = ['sea', 'mountain', 'city', 'snow', 'field'];
  return [0, 1].map((d) => Array.from({ length: PER }, (_, i) => ({ photo: '', scenery: art[(i * 2 + d) % 5], seed: 31 + d * 577 + i * 97 })));
}

// 引き手：トランクの持ち手とそろえた、革の帯。両端を真鍮の金具とねじで留める
const STRAP = [[-0.074, 0, 0.0035], [-0.056, 0, 0.0045], [-0.036, -0.0015, 0.0135], [0, -0.0035, 0.0205], [0.036, -0.0015, 0.0135], [0.056, 0, 0.0045], [0.074, 0, 0.0035]].map((p) => v3(...p));

// 写真を自然に詰める。仕切りに何枚かずつ寄りかかり、右の一枚は左の一枚に頭をあずける。残りは隙間のまま
function pack(seed, h, th, walls, sizes) {
  const r = mulberry(seed);
  const out = [];
  sizes.forEach((n, k) => {
    const w = Array.from({ length: n }, (_, i) => (i ? 0.3 + r() * 1.3 : 0.7 + r() * 0.4));
    const total = Math.min(0.98, 0.22 + n * 0.125) / w.reduce((a, b) => a + b, 0);
    let x = walls[k];
    let lean = 0;
    for (let i = 0; i < n; i++) {
      const d = w[i] * total;
      x += (th + h * Math.sin(d)) / Math.cos(lean);     // 頭が、左の一枚の面にちょうど触れるところ
      out.push({ x, lean: lean + d, prev: lean });
      lean += d;
    }
  });
  return out;
}

export function buildChest(ctx, page, P) {
  const { M, ticks, redraws, sheet, loadImg, anchor, hit, blocker, state, content, audio, lite } = ctx;
  const sfx = (name) => { if (audio) audio.sfx(name); };
  const felt = mat(0x235a55, { roughness: 1 });
  const CX = 0.75;
  const YS = [0.4345, 0.2015];

  // ── 外箱：口の空いた棚
  P.put(M.walnut, boxG(1.33, 0.024, DEEP), CX, 0.553, DEEP / 2);
  P.put(M.walnut, boxG(1.33, 0.02, DEEP), CX, 0.085, DEEP / 2);
  P.put(M.walnut, boxG(1.27, 0.02, DEEP - 0.004), CX, 0.318, DEEP / 2 - 0.002);
  for (const e of [-1, 1]) P.put(M.walnut, boxG(0.03, 0.47, DEEP - 0.002), CX + e * 0.65, 0.318, DEEP / 2 - 0.001);
  P.put(M.woodD, flatG(1.28, 0.45, 0.004), CX, 0.318, 0.006);
  blocker(page, 1.33, 0.49, DEEP - 0.01, CX, 0.32, (DEEP - 0.01) / 2);

  // ── レール：棚の側板に留めた溝、そのあいだを滑る中の棒、引き出しの横に留めた棒
  const RL = 0.206;
  const screw = lathe([[0, 0], [0.0042, 0], [0.0036, 0.0011], [0, 0.0015]], 12);
  const channel = (put, m, x, y, z, e, h, len, t) => {   // コの字。口は引き出しの側
    put(m, flatG(t, h, len), x, y, z);
    for (const q of [-1, 1]) put(m, flatG(t * 3, t, len), x - e * t, y + q * (h / 2 - t / 2), z);
  };
  for (const y of YS) for (const e of [-1, 1]) {
    channel((m, ...a) => P.put(m, ...a), M.steel, CX + e * 0.634, y + 0.012, 0.016 + RL / 2, e, 0.034, RL, 0.0016);
    for (const z of [0.05, 0.12, 0.19]) P.put(M.brass, screw, CX + e * 0.6328, y + 0.012, z, [0, 0, e * PI / 2]);
  }

  const strapCurve = new THREE.CatmullRomCurve3(STRAP);
  const strap = tube(STRAP, 0.0105, { radial: 14, steps: 40, wide: v3(0, 1, 0), rx: 1, ry: 0.23 });
  const stitch = new THREE.CapsuleGeometry(0.0007, 0.0042, 2, 6).rotateZ(PI / 2);
  const clasp = plate(0.024, 0.028, 0.0032, 0.005, 0.001);
  const clamp = flatG(0.018, 0.022, 0.0075);

  const ray3 = new THREE.Ray();
  const inv = new THREE.Matrix4();
  // 指の線が、手前の面（z = 一定）を横切る高さ。下へなぞる＝手前へ引く
  const heightAt = (ray, z) => {
    ray3.copy(ray).applyMatrix4(inv.copy(page.matrixWorld).invert());
    const d = Math.min(ray3.direction.z, -0.12);
    return ray3.origin.y + ray3.direction.y * ((z - ray3.origin.z) / d);
  };

  const drawers = [];
  const want = (d, v) => { d.want = v; if (v) for (const q of drawers) if (q !== d) q.want = 0; };   // 片方を開けると、もう片方は閉まる
  const inChest = () => !!state.sel && ['drawer', 'photo'].includes(state.sel.userData.action.type);

  // ── 写真一枚。絵は、要るときに少しずつ描く
  const PW = 0.136;
  const PH = 0.1632;
  const RES = lite ? [300, 360] : [450, 540];
  const backG = plate(PW, PH, 0.0016, 0.002, 0.0004);
  const paintCard = (o, it) => {
    const cap = { name: [it.name, it.date].filter(Boolean).join('　'), date: it.date || '', scenery: it.scenery, seed: it.seed };
    const b = board(...RES);
    let img = null;
    const draw = () => b.draw((g) => paintPolaroid(g, RES[0], RES[1], cap, img));
    draw();
    redraws.push(draw);
    loadImg(it.photo, (im) => { img = im; draw(); });
    const m = sheet(b.t, PW, PH, { roughness: 0.6, emissive: 0xffffff, emissiveMap: b.t, emissiveIntensity: 0.12 });
    m.position.set(0, PH / 2, 0.0012);
    o.add(m);
  };

  const TILT = 0.6;      // 手元で見るときの傾き
  const MIDZ = 0.135;
  const FLOOR = -0.083;
  // 段ごとの、仕切りの右の面の位置と、そこに寄りかかる枚数（合わせて 20）
  const WALLS = [[-0.6, -0.262, -0.02, 0.352], [-0.6, -0.335, 0.03, 0.262]];
  const SIZES = [[6, 3, 7, 4], [4, 7, 3, 6]];
  const SHOWN = new THREE.Quaternion().setFromEuler(new THREE.Euler(-TILT, 0, 0));
  const filed = (q, lean) => q.setFromEuler(new THREE.Euler(0, PI / 2, lean, 'ZYX'));   // 面は右を向く
  const qa = new THREE.Quaternion();
  const board1 = plate(0.17, 0.118, 0.006, 0.01, 0.0015).rotateY(PI / 2);

  // ── 一段つくる
  const drawer = (index, items, first) => {
    const y = YS[index];
    const g = new THREE.Group();
    g.position.set(CX, y, 0);
    page.add(g);
    const b = new Bag();
    const F = DEEP - 0.008;                                   // 前板のまんなか
    b.put(M.oak, plate(1.262, 0.204, 0.016, 0.005, 0.0025), 0, 0, F);
    b.put(M.oak, plate(1.19, 0.138, 0.008, 0.012, 0.003), 0, 0, F + 0.009);
    for (const x of [-0.36, 0.36]) {
      const z = F + 0.0125;
      b.put(M.leather, strap, x, 0, z);
      for (let k = 0; k <= 12; k++) for (const e of [-1, 1]) {
        const q = strapCurve.getPointAt(0.17 + (k / 12) * 0.66);
        const tn = strapCurve.getTangentAt(0.17 + (k / 12) * 0.66);
        b.put(M.thread, stitch, x + q.x, q.y + e * 0.0068, z + q.z + 0.0018, [0, -Math.atan2(tn.z, tn.x), 0]);
      }
      for (const e of [-1, 1]) {
        b.put(M.brass, clamp, x + e * 0.066, 0, z + 0.0035);
        b.put(M.brass, clasp, x + e * 0.066, 0, z + 0.0085);
        b.put(M.brass, screw, x + e * 0.066, 0, z + 0.0099, [PI / 2, 0, 0]);
        b.put(M.dark, flatG(0.0056, 0.0009, 0.0006), x + e * 0.066, 0, z + 0.0114, [0, 0, 0.5 * e + 0.3]);
      }
    }
    // 箱
    const zc = 0.115;
    const L = 0.198;
    for (const e of [-1, 1]) {
      b.put(M.woodD, flatG(0.012, 0.15, L), e * 0.606, -0.02, zc);
      b.put(M.steel, flatG(0.0032, 0.013, RL - 0.012), e * 0.6136, 0.012, zc);   // 横に留めた棒
      for (const z of [0.05, 0.18]) b.put(M.brass, screw, e * 0.615, 0.012, z, [0, 0, -e * PI / 2]);
    }
    b.put(M.woodD, flatG(1.2, 0.008, L), 0, -0.091, zc);
    b.put(M.woodD, flatG(1.2, 0.15, 0.008), 0, -0.02, 0.02);
    b.put(felt, flatG(1.2, 0.004, L - 0.008), 0, FLOOR - 0.002, zc);
    // 立てた仕切り。底に足がついている
    for (const x of WALLS[index].slice(1)) {
      b.put(M.oak, board1, x - 0.0036, FLOOR + 0.0595, zc);
      b.put(M.walnut, flatG(0.022, 0.006, 0.17), x - 0.0036, FLOOR + 0.003, zc);
    }
    const seats = pack(17 + index * 40, PH, 0.0032, WALLS[index].map((x, k) => (k ? x + 0.0076 : x)), SIZES[index]);
    b.build(g, { cast: true, receive: true });
    // 中の棒は、引き出しの半分だけついてくる
    const mid = new THREE.Group();
    mid.position.set(CX, y + 0.012, 0);
    page.add(mid);
    const mb = new Bag();
    for (const e of [-1, 1]) channel((m, ...a) => mb.put(m, ...a), M.steel, e * 0.6255, 0, 0.016 + RL / 2, e, 0.024, RL - 0.004, 0.0016);
    mb.build(mid, { cast: true, receive: true });

    const front = new THREE.Mesh(flatG(1.262, 0.204, 0.056), M.dark);
    front.position.set(0, 0, DEEP + 0.012);
    front.visible = false;
    g.add(front);
    hit(front, 'drawer', index, anchor(page, CX, y + 0.1, 0.29, 0.14, 1.03), 1.4);
    const d = { p: 0, want: 0, hold: false, cards: [], front, g, mid, y, todo: [], busy: () => d.cards.some((c) => c.k > 0) };
    drawers.push(d);
    let y0 = 0;
    let p0 = 0;
    Object.assign(front.userData, {
      fit: [1.34, 0.5], steep: 0.52, nocard: true,
      poke: () => want(d, d.want ? 0 : 1),
      grab: {
        can: () => inChest() && !d.busy(),
        start: (ray) => { d.hold = true; y0 = heightAt(ray, DEEP + d.p * S); p0 = d.p; },
        move: (ray) => { d.p = Math.min(1, Math.max(0, p0 + ((y0 - heightAt(ray, DEEP + p0 * S)) * 0.9) / S)); },
        end: () => { d.hold = false; want(d, d.p > (p0 > 0.5 ? 0.75 : 0.25) ? 1 : 0); return d.want === 1; },
      },
    });

    items.forEach((it, i) => {
      const seat = seats[i];
      const x = CX + seat.x;
      const base = v3(x, y + FLOOR + 0.001, MIDZ + Math.sin(i * 7.7 + index) * 0.0075);   // 閉じているときの、下のふち
      const o = new THREE.Group();
      page.add(o);
      const back = new THREE.Mesh(backG, M.paper);
      back.position.set(0, PH / 2, 0);
      back.castShadow = true;
      o.add(back);
      d.todo.push(() => paintCard(o, it));
      const c = { k: 0, hold: false, o };
      const bx = new THREE.Mesh(flatG(PW + 0.01, PH, 0.005), M.dark);
      bx.position.set(0, PH / 2, 0);
      bx.visible = false;
      o.add(bx);
      const to = v3(CX + (x - CX) * 0.6, y + 0.36, 0.66);
      hit(bx, 'photo', first + i, anchor(page, to.x, to.y, to.z, 0, TILT), 0.3);
      let ys = 0;
      let lift = 0;
      Object.assign(bx.userData, {
        fit: [PW * 1.9, PH * 1.34], nocard: true, via: front,
        grab: {   // つまんで、上へ抜く
          can: () => inChest() && state.sel !== bx && d.p > 0.97 && c.k === 0,
          start: (ray) => { c.hold = true; ys = heightAt(ray, base.z + S); },
          move: (ray) => { c.k = Math.min(0.36, Math.max(0, (heightAt(ray, base.z + S) - ys) * 1.6)); },
          end: () => { c.hold = false; return c.k > 0.14; },
        },
      });
      d.cards.push(c);
      ticks.push((t, dt) => {
        const on = state.sel === bx;
        if (!c.hold) {
          const k0 = c.k;
          if (on ? d.p > 0.97 : true) c.k = toward(c.k, on ? 1 : 0, dt / (on ? 0.95 : state.want ? 0.7 : 0.4));
          if (on && k0 < 0.02 && c.k > 0) sfx('sleeve');
          if (!on && k0 > 0 && c.k === 0) sfx('paper');
        }
        o.visible = d.p > 0.01;
        if (!o.visible) return;
        const a = sm(c.k, 0, 0.42);
        const e = sm(c.k, 0.36, 1);
        lift = Math.max(a * 0.2, c.k === 0 && d.p > 0.97 ? bx.userData.hot * 0.03 : 0);
        const bob = on ? Math.sin(t * 1.2) * 0.002 * e : 0;
        const sz = base.z + d.p * S;
        // 頭を左の一枚の面に沿わせたまま抜く（両隣をこすらない）
        const up = lift * (1 - e);
        const lean = seat.lean + (seat.prev - seat.lean) * Math.min(1, lift / 0.12);
        const bx0 = base.x - PH * (Math.sin(seat.lean) - Math.sin(lean)) - up * Math.sin(seat.prev);
        const by0 = base.y + PH * (Math.cos(seat.lean) - Math.cos(lean)) + up * Math.cos(seat.prev);
        o.position.set(
          bx0 + (to.x - bx0) * e,
          by0 - 0.0018 * d.p + (to.y - (PH / 2) * Math.cos(TILT) - by0) * e + bob,
          sz + (to.z + (PH / 2) * Math.sin(TILT) - sz) * e,
        );
        o.quaternion.slerpQuaternions(filed(qa, lean), SHOWN, e);
      });
    });
  };
  const album = albumOf(content);
  drawer(0, album[0], 0);
  drawer(1, album[1], album[0].length);

  // ── 動き。二段は同時には開かない（片方を開けると、もう片方が閉まる）
  let last = null;
  let beat = 0;
  ticks.push((t, dt) => {
    if (state.sel !== last) {
      const d = drawers.find((q) => q.front === state.sel);
      if (d && !(last && d.cards.length && last.userData.via === d.front)) want(d, 1);
      last = state.sel;
    }
    if (!state.want) for (const d of drawers) d.want = 0;
    beat += 1;
    drawers.forEach((d, i) => {
      // 写真の絵は、トランクが開いているあいだに少しずつ用意する。引かれたら急ぐ
      for (let n = d.p > 0 ? 3 : state.want && beat % 4 === i * 2 ? 1 : 0; n > 0 && d.todo.length; n--) d.todo.shift()();
      const other = drawers[1 - i];
      if (!d.hold) {
        const go = d.want ? (other.busy() ? d.p : 1) : d.busy() ? d.p : 0;
        const p1 = d.p;
        d.p += (go - d.p) * (1 - Math.exp(-dt * (state.want ? 7.5 : 14)));
        if (Math.abs(go - d.p) < 0.004) d.p = go;
        if (p1 === 0 && d.p > 0) sfx('drawerOut');
        if (p1 > 0 && d.p === 0) sfx('drawerIn');
      }
      d.g.position.z = d.p * S;
      d.g.position.y = d.y - 0.0018 * d.p;   // 引くと、がたのぶんだけ下がる
      d.mid.position.z = d.p * S * 0.5;
    });
  });
}
