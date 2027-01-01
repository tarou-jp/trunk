// スクリーンに映る公式の予告編。YouTube の公式プレーヤーを、スクリーンの四隅にぴったり張り付ける。
// 部屋を見ていても、離れてトランクごと眺めていても、スクリーンが見えているあいだは映りつづける。
// 決まりごと：プレーヤーの前に何も重ねない、200px より小さく組まない、見えないところで流さない。
//   部屋で見ているあいだは何にも隠れず、いちばん前に出る。離れているあいだは絵の裏に回り、透かしたスクリーンごしに見える。
//   半分より隠れる角度や、ほかの部屋にいるあいだは止めて待ち、また見えたら続きから流す。

const HOST = 'https://www.youtube-nocookie.com';
const VOLUME = 60;   // 予告編の音量（100 がそのまま）。iPhone と iPad は、サイトからは変えられない決まり

// 幅 w・高さ h の板を、四隅 q（左上・右上・右下・左下、px）へ写す
function warp(w, h, q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2;
  const dy1 = y1 - y2;
  const dx2 = x3 - x2;
  const dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den;
  const k = (dx1 * sy - sx * dy1) / den;
  const m = [
    (x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w,
    (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h,
    0, 0, 1, 0,
    x0, y0, 0, 1,
  ];
  return `matrix3d(${m.map((v) => v.toFixed(9)).join(',')})`;
}

export function createCinema() {
  const host = document.createElement('div');
  host.className = 'cinema';
  document.body.append(host);
  let f = null;
  let ready = false;
  let id = '';          // プレーヤーに入っている一本
  let want = false;     // 映写機が回していて、流したい
  let run = false;      // こちらから再生を頼んである
  let held = false;     // 見ている人が、自分で止めた
  let state = -1;
  let free = false;     // 再生の許し（iPhone は、押した瞬間にしかくれない）
  let hush = 0;
  let shown = false;    // いちどでも映った、または待ちきれず押してもらうことにした
  let since = 0;
  let L = 0;
  let pos = 0;
  let len = 0;
  let quiet = false;    // 見ている人が、プレーヤーで音を消した

  const say = (func, ...args) => { if (f && f.contentWindow) f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), HOST); };
  const paint = () => host.classList.toggle('open', want && run && shown);
  const play = () => {
    run = true;
    since = performance.now();
    clearTimeout(hush);
    hush = 0;
    if (!quiet) say('unMute');   // 自分で消した音は、また映ったときも消したまま
    say('playVideo');
  };

  addEventListener('message', (e) => {
    if (!f || e.source !== f.contentWindow || e.origin !== HOST) return;
    let d;
    try { d = JSON.parse(e.data); } catch (err) { return; }
    if (d.event === 'onReady' || d.event === 'initialDelivery') {
      // 音量は最初に一度だけ。あとは、見ている人がプレーヤーで変えた大きさのまま
      if (!ready) { ready = true; say('setVolume', VOLUME); if (want && run) play(); }
    }
    const s = d.event === 'onStateChange' ? d.info : d.event === 'infoDelivery' && d.info ? d.info.playerState : undefined;
    if (d.event === 'infoDelivery' && d.info) {
      if (typeof d.info.currentTime === 'number') pos = d.info.currentTime;
      if (typeof d.info.duration === 'number') len = d.info.duration;
      // 回しはじめは、許しをもらうために消した音の知らせが遅れて届くので、少し待ってから見る
      if (want && run && performance.now() - since > 800) {
        if (typeof d.info.muted === 'boolean') quiet = d.info.muted;
        if (d.info.volume === 0) quiet = true;
      }
    }
    // 許しをもらうだけの一瞬のはずが、広告などで回りつづけているとき：音は消したまま、止まるまで止める
    if (!(want && run) && !hush && (s === 1 || s === 3)) say('pauseVideo');
    if (typeof s !== 'number' || s === state) return;
    const was = state;
    state = s;
    if (hush) return;
    if (s === 1) { held = false; shown = true; }
    else if (s === 2 && was === 1 && want && run) held = true;
    else if (s === 0 && want && len > 0 && pos > len - 3) c.stop();   // 本編が終わったら、題名の絵に戻る（前に流れた広告の終わりでは、戻らない）
    paint();
  });

  const c = {
    get on() { return want; },
    get id() { return id; },
    get rolling() { return run; },
    get showing() { return host.classList.contains('open'); },
    get live() { return want && state === 1; },
    get loud() { return want && run && !held && !quiet; },   // 予告編の音が出ている（止めた、音を消した、隠れて待っているあいだは false）
    // 部屋に入ったら、先に呼び出しておく（まだ流さない）
    prep(first) {
      if (f || !first) return;
      id = first;
      f = document.createElement('iframe');
      f.src = `${HOST}/embed/${encodeURIComponent(first)}?enablejsapi=1&playsinline=1&rel=0&hl=ja&origin=${encodeURIComponent(location.origin)}`;
      f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.title = '予告編';
      const hello = setInterval(() => {
        if (ready) { clearInterval(hello); return; }
        if (f.contentWindow) f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1 }), HOST);
      }, 250);
      setTimeout(() => clearInterval(hello), 20000);
      host.append(f);
    },
    // ポスターを押した瞬間に呼ぶ：音を消して一瞬だけ回し、許しをもらっておく
    allow() {
      const u = navigator.userActivation;
      if (free || !ready || want || (u && !u.isActive)) return;
      free = true;
      say('mute');
      say('playVideo');
      hush = setTimeout(() => { hush = 0; say('pauseVideo'); say('seekTo', 0, true); }, 300);
    },
    start(next, title) {
      c.prep(next);
      f.title = `${title} 予告編`;
      want = true;
      held = shown = run = quiet = false;
      pos = len = 0;
      if (id !== next) { id = next; say('loadVideoById', next); } else say('seekTo', 0, true);
      play();
    },
    stop() {
      if (!want) return;
      want = run = shown = false;
      say('pauseVideo');
      paint();
      if (c.onend) c.onend();
    },
    // 毎コマ：四隅の場所。見えていないときは null。touch = この眺めでは、プレーヤーをじかに押せる
    place(q, touch) {
      if (!want) return;
      if (!q) {
        if (run) { run = false; say('pauseVideo'); paint(); }
        return;
      }
      const wide = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
      const need = Math.round(Math.max(356, wide));
      if (!L || (touch && need > L * 1.02) || need > L * 1.6) {
        L = need;
        host.style.width = `${L}px`;
        host.style.height = `${(L * 9) / 16}px`;
      }
      host.style.transform = warp(L, (L * 9) / 16, q);
      host.classList.toggle('front', !!touch);
      if (!run) { if (held) { run = true; } else play(); paint(); }
      if (!shown && performance.now() - since > 700) { shown = true; paint(); }   // 広告が先に流れるときも、自動で流せないときも、待たずにプレーヤーを見せる
    },
  };
  addEventListener('resize', () => { L = 0; });
  return c;
}
