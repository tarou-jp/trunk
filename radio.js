// レコードの音。Spotify の公式プレーヤー（映像なし・音だけ）を、一曲にひとつずつ用意しておく。
// 音源は配らず、プレーヤーの見た目にも手を加えない。針の上げ下げと、再生・停止がつながる。
//
// 曲ごとに分けているのは iPhone のため：音は「押した」瞬間にしか出しはじめられず、盤を引きずって離しても、押したことにならない。
// そこで、表紙を押した瞬間にその曲へ一度だけ再生の許しをもらい（すぐ止めるので聞こえない）、盤が載ったときに鳴らす。
// 許しは読み込み直すと消えるので、ひとつのプレーヤーで曲を入れ替えるのではだめ。

const UA = navigator.userAgent;
const SHY = /AppleWebKit/.test(UA) && !/Chrome\/|Chromium|Android/.test(UA);   // Safari と、iPhone・iPad のすべてのブラウザ

export function createRadio(host) {
  const tracks = new Map();
  let api = null;
  let now = null;       // いま選んでいる曲
  let want = false;     // 針が降りている
  let calm = 0;         // 自分で止めた直後の、遅れて届く知らせを聞き流す
  let late = 0;
  // ready = 選んだ曲の再生盤が出せる
  const r = { failed: false, on: false, onplay: null, onpause: null, get ready() { return !!now && now.ready; } };

  const fail = () => { if (r.failed) return; r.failed = true; if (r.onfail) r.onfail(); };
  const boot = () => {
    api = api || new Promise((ok, ng) => {
      window.onSpotifyIframeApiReady = ok;
      const s = document.createElement('script');
      s.src = 'https://open.spotify.com/embed/iframe-api/v1';
      s.async = true;
      s.onerror = ng;
      document.body.append(s);
      setTimeout(ng, 15000);
    });
    return api;
  };

  // 一曲ぶんのプレーヤーを作る。ready になったら（または時間切れで）終わる
  const make = (id) => {
    if (tracks.has(id)) return tracks.get(id).made;
    const k = { id, ctl: null, ready: false, playing: false, busy: false, fresh: true, dur: 0, seekTo: -1, free: false, box: document.createElement('div') };
    const slot = document.createElement('div');
    k.box.append(slot);
    host.append(k.box);
    tracks.set(id, k);
    k.made = boot().then((a) => new Promise((done) => {
      setTimeout(() => { if (![...tracks.values()].some((q) => q.ready)) fail(); done(); }, 12000);   // 再生盤が遮られている
      a.createController(slot, { uri: `spotify:track:${id}`, width: '100%', height: 80 }, (c) => {
        k.ctl = c;
        c.addListener('ready', () => {
          k.ready = true;
          r.failed = false;
          if (k === now) { if (want) go(); else allow(k); }
          done();
        });
        c.addListener('playback_update', (e) => {
          const d = e.data;
          if (d.duration) k.dur = d.duration;
          k.busy = !d.isPaused;
          if (k.hush) { if (!d.isPaused) c.pause(); return; }   // 許しをもらうための、音にしない再生
          if (!d.isPaused && !d.isBuffering) {
            k.fresh = false;
            if (!k.playing && performance.now() > calm) {
              for (const q of tracks.values()) if (q !== k && q.playing) { q.playing = false; q.ctl.pause(); }
              k.playing = true;
              now = k;
              show();
              if (r.onplay) r.onplay();
            }
          } else if (d.isPaused && k.playing) {
            k.playing = false;
            if (k === now && r.onpause) r.onpause();
          }
        });
      });
    }), fail);
    return k.made;
  };
  const show = () => { for (const q of tracks.values()) q.box.classList.toggle('now', q === now); };

  // 押された瞬間なら、この曲の再生の許しをもらっておく
  function allow(k) {
    const u = navigator.userActivation;
    if (!SHY || k.free || !k.ready || want || (u && !u.isActive)) return;
    k.free = k.hush = true;
    k.ctl.play();
    setTimeout(() => k.ctl.pause(), 90);
    clearTimeout(k.t);
    k.t = setTimeout(() => { k.hush = false; }, 900);
  }
  function go() {
    const k = now;
    clearTimeout(k.t);
    k.hush = false;
    if (k.seekTo >= 0 && k.dur) k.ctl.seek(Math.round((k.seekTo * k.dur) / 1000));
    k.seekTo = -1;
    if (k.fresh) k.ctl.play(); else k.ctl.resume();
    // ブラウザに断られて鳴らなかったら、針を戻す。再生盤を押せば、そこから鳴る
    clearTimeout(late);
    late = setTimeout(() => { if (want && now === k && !k.playing && !k.busy && r.onpause) r.onpause(); }, 5000);
  }

  // トランクが開いたら、一曲ずつ順に用意する
  r.warm = async (ids) => {
    if (r.warmed) return;
    r.warmed = true;
    for (const id of ids) { await make(id); if (r.failed) return; }
  };
  // 表紙を選んだ
  r.load = (id) => {
    make(id);
    now = tracks.get(id);
    show();
    allow(now);
  };
  // 針が降りた。moved = 腕を手で動かした（その場所から鳴らす）
  r.start = (id, frac, moved) => {
    want = r.on = true;
    r.load(id);
    now.seekTo = moved ? frac : -1;
    if (now.ready) go();
  };
  r.stop = () => {
    want = r.on = false;
    calm = performance.now() + 700;
    clearTimeout(late);
    for (const q of tracks.values()) if (q.ctl && (q.playing || q.busy || q === now)) { q.playing = false; q.ctl.pause(); }
  };
  return r;
}
