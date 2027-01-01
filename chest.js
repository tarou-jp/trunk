// ふたの裏の、引き出し二段。金具のレールに乗っていて、手で引いて開ける（押しても開く）。
// 中には写真が、書類のように縦に立って、左から右へ一列に並んでいる（一段に 20 枚まで）。
// 列の上をなぞると、そこの一枚が浮きあがって、こちらを向く。それを押すか、そのまま上へ引くと、手元に出てくる。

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

// 写真を、左の壁から順に立てていく。底の木の溝に差してあるので、どれもほとんどまっすぐ。間と傾きは少しずつ違う
function pack(seed, n) {
  const r = mulberry(seed);
  let x = -0.588;
  return Array.from({ length: n }, () => {
    const out = { x, lean: 0.022 + r() * 0.05 };
    x += 0.0215 + r() * 0.0095;
    return out;
  });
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
  const SHOWN = new THREE.Quaternion().setFromEuler(new THREE.Euler(-TILT, 0, 0));
  const filed = (q, lean) => q.setFromEuler(new THREE.Euler(0, PI / 2, lean, 'ZYX'));   // 面は右を向く
  const qa = new THREE.Quaternion();
  const PEEK = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.62, 0.3, 0, 'YXZ'));   // 浮きあがって、こちらを向いたとき
  const qb = new THREE.Quaternion();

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
    // 写真を立てる溝：底の前とうしろに渡した、歯のついた細い木。写真は歯のあいだに差さる
    const seats = pack(17 + index * 40, Math.max(items.length, 1));
    const end = seats[seats.length - 1].x + 0.02;
    for (const z of [-0.046, 0.046]) {
      b.put(M.walnut, flatG(end + 0.6, 0.006, 0.011), (end - 0.6) / 2, FLOOR + 0.003, MIDZ + z);
      seats.forEach((s, i) => {
        const nx = i + 1 < seats.length ? (s.x + seats[i + 1].x) / 2 : s.x + 0.0125;
        b.put(M.walnut, flatG((i + 1 < seats.length ? seats[i + 1].x - s.x : 0.022) - 0.0062, 0.013, 0.011), nx, FLOOR + 0.0125, MIDZ + z);
      });
    }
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
    const d = { p: 0, want: 0, hold: false, cards: [], front, g, mid, y, todo: [], peek: -1, busy: () => d.cards.some((c) => c.k > 0 || c.p > 0.25) };
    drawers.push(d);
    let y0 = 0;
    let p0 = 0;
    Object.assign(front.userData, {
      fit: [1.34, 0.5], steep: 0.52, nocard: true,
      tall: { anchor: anchor(page, CX - 0.22, y + 0.1, 0.29, 0.14, 1.03), fit: [0.88, 0.5] },   // 縦長の画面では、写真の並ぶ左側へ寄る
      poke: () => want(d, d.want ? 0 : 1),
      grab: {
        can: () => inChest() && !d.cards.some((c) => c.k > 0),
        start: (ray) => { d.hold = true; d.peek = -1; y0 = heightAt(ray, DEEP + d.p * S); p0 = d.p; },
        move: (ray) => { d.p = Math.min(1, Math.max(0, p0 + ((y0 - heightAt(ray, DEEP + p0 * S)) * 0.9) / S)); },
        end: () => { d.hold = false; want(d, d.p > (p0 > 0.5 ? 0.75 : 0.25) ? 1 : 0); return d.want === 1; },
      },
    });

    // ── なぞる：引き出しの端から端までが、指を受ける帯。指の下の一枚が浮く。上へ引いて離すと、手元へ
    const PZ = MIDZ + 0.04;
    const spot = (ray) => {      // 指の線が、列の手前寄りの面を横切るところ（たんすの座標）
      ray3.copy(ray).applyMatrix4(inv.copy(page.matrixWorld).invert());
      const f = (PZ + S - ray3.origin.z) / Math.min(ray3.direction.z, -0.12);
      return [ray3.origin.x + ray3.direction.x * f - CX, ray3.origin.y + ray3.direction.y * f];
    };
    const near = (ray) => {      // いちばん近い一枚。列から外れていたら -1
      const x = spot(ray)[0];
      let n = -1;
      let far = 0.045;
      seats.forEach((s, i) => { const q = Math.abs(s.x - 0.006 - x); if (i < items.length && q < far) { far = q; n = i; } });
      return n;
    };
    const ready = () => inChest() && d.p > 0.97;
    let ys = 0;
    const lift1 = (n) => {
      if (n === d.peek) return;
      if (d.peek >= 0) d.cards[d.peek].pull = 0;
      d.peek = n;
      if (n >= 0) sfx('hover');
    };
    const comb = {
      can: ready,
      down: (ray) => { const n = near(ray); if (n >= 0) lift1(n); },
      start: (ray) => { ys = spot(ray)[1]; const n = near(ray); if (n >= 0) lift1(n); },
      move: (ray) => {
        const q = spot(ray)[1] - ys;
        if (d.peek >= 0 && q > 0.05) { d.cards[d.peek].pull = Math.min(0.14, q - 0.05); return; }   // 上へ引いているあいだは、隣へ移らない
        if (d.peek >= 0) d.cards[d.peek].pull = 0;
        const n = near(ray);
        if (n >= 0) lift1(n);
      },
      end: () => {
        const c = d.cards[d.peek];
        if (!c) return false;
        const go = c.pull > 0.07;
        c.pull = 0;
        return go ? c.bx : false;
      },
    };
    const strip = new THREE.Mesh(flatG(1.19, PH, 0.15), M.dark);
    strip.position.set(0, FLOOR + PH / 2, MIDZ);
    strip.visible = false;
    Object.assign(strip.userData, { strip: true, via: front, grab: comb, on: ready, proxy: (ray) => { const n = ready() ? near(ray) : -1; return n < 0 ? null : d.cards[n].bx; } });
    g.add(strip);
    ctx.blockers.push(strip);

    items.forEach((it, i) => {
      const seat = seats[i];
      const x = CX + seat.x;
      const base = v3(x, y + FLOOR + 0.006, MIDZ + Math.sin(i * 7.7 + index) * 0.0045);   // 閉じているときの、下のふち
      const o = new THREE.Group();
      page.add(o);
      const back = new THREE.Mesh(backG, M.paper);
      back.position.set(0, PH / 2, 0);
      back.castShadow = true;
      o.add(back);
      d.todo.push(() => paintCard(o, it));
      const bx = new THREE.Mesh(flatG(PW + 0.01, PH, 0.005), M.dark);
      bx.position.set(0, PH / 2, 0);
      bx.visible = false;
      o.add(bx);
      const c = { k: 0, p: 0, pull: 0, pulled: 0, o, bx };
      const to = v3(CX + (x - CX) * 0.6, y + 0.36, 0.66);
      hit(bx, 'photo', first + i, anchor(page, to.x, to.y, to.z, 0, TILT), 0.3);
      let hov = false;
      Object.assign(bx.userData, { fit: [PW * 1.9, PH * 1.34], nocard: true, via: front, grab: { ...comb, can: () => ready() && c.k === 0 && state.sel !== bx } });
      d.cards.push(c);
      const px = Math.max(-0.53, seat.x);     // 浮いてこちらを向いたときの、横の位置（端の板に当たらない）
      ticks.push((t, dt) => {
        const on = state.sel === bx;
        if (!!bx.userData.hover !== hov) { hov = !!bx.userData.hover; if (d.peek >= 0) lift1(-1); }   // マウスで指しなおしたら、そちらに従う
        const k0 = c.k;
        const p0 = c.p;
        const peek = on || c.k > 0 || (d.want && ready() && (d.peek >= 0 ? d.peek === i : hov));
        c.p = toward(c.p, peek && d.p > 0.97 ? 1 : 0, dt / 0.24);
        c.k = toward(c.k, on && c.p > 0.7 ? 1 : 0, dt / (on ? 0.7 : state.want ? 0.5 : 0.3));
        c.pulled += (c.pull - c.pulled) * Math.min(1, dt * 18);
        if (on && p0 < 0.02 && c.p > 0) sfx('sleeve');
        if (k0 > 0 && c.k === 0) sfx('paper');
        o.visible = d.p > 0.01;
        if (!o.visible) return;
        const u = sm(c.p, 0, 0.72);       // まっすぐ上へ抜ける
        const w = sm(c.p, 0.5, 1);        // こちらを向く
        const e = sm(c.k, 0, 1);          // 手元へ
        const bob = on ? Math.sin(t * 1.2) * 0.002 * e : 0;
        const rise = u * (PH + 0.012) + w * 0.016 + c.pulled;
        const ax = base.x - Math.sin(seat.lean) * rise * (1 - w) + (CX + px - base.x) * w;
        const ay = base.y + rise - 0.0018 * d.p;
        const az = base.z + d.p * S + w * 0.052;
        o.position.set(
          ax + (to.x - ax) * e,
          ay + (to.y - (PH / 2) * Math.cos(TILT) - ay) * e + bob,
          az + (to.z + (PH / 2) * Math.sin(TILT) - az) * e,
        );
        filed(qa, seat.lean);
        if (w > 0) qa.slerp(PEEK, w);
        o.quaternion.copy(e > 0 ? qb.slerpQuaternions(qa, SHOWN, e) : qa);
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
      for (const q of drawers) if (q.front !== state.sel) q.peek = -1;   // 手に取ったら、浮かせておくのは終わり
      last = state.sel;
    }
    if (!state.want) for (const d of drawers) d.want = 0;
    beat += 1;
    drawers.forEach((d, i) => {
      if (!d.want) d.peek = -1;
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
