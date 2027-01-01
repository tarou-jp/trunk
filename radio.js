// レコードの音と、本物のジャケット。Spotify の公式プレーヤー（映像なし・音だけ）を、表紙を選んだときにはじめて呼び出す。
// 音源は配らず、プレーヤーの見た目にも手を加えない。針の上げ下げと、再生・停止がつながる。

export function createRadio(host) {
  const slot = host.firstElementChild;
  let api = null;
  let ctl = null;
  let id = '';          // いま入っている曲
  let ready = false;
  let want = false;     // 針が降りている
  let playing = false;
  let fresh = true;     // この曲をまだ一度も鳴らしていない
  let dur = 0;
  let seekTo = -1;
  let calm = 0;         // 自分で止めた直後の、遅れて届く知らせを聞き流す
  // ready = 選んだ曲のジャケットが出せる
  const r = { failed: false, on: false, onplay: null, onpause: null, get ready() { return ready; } };

  const fail = () => { r.failed = true; if (r.onfail) r.onfail(); };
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
  const go = () => {
    if (seekTo >= 0 && dur) ctl.seek(Math.round((seekTo * dur) / 1000));
    seekTo = -1;
    if (fresh) ctl.play(); else ctl.resume();
  };
  const put = () => { ready = false; fresh = true; playing = false; dur = 0; ctl.loadUri(`spotify:track:${id}`); };

  r.load = async (next) => {
    if (id === next) return;
    id = next;
    if (ctl) { put(); return; }
    let a;
    try { a = await boot(); } catch (err) { fail(); return; }
    if (ctl || r.making) return;
    r.making = true;
    setTimeout(() => { if (!r.seen) fail(); }, 12000);   // 再生盤が遮られている
    const first = id;
    a.createController(slot, { uri: `spotify:track:${first}`, width: '100%', height: 80 }, (c) => {
      ctl = c;
      c.addListener('ready', () => { ready = r.seen = true; r.failed = false; if (want) go(); });
      c.addListener('playback_update', (e) => {
        const d = e.data;
        if (d.duration) dur = d.duration;
        if (!d.isPaused && !d.isBuffering) {
          fresh = false;
          if (!playing && performance.now() > calm) { playing = true; if (r.onplay) r.onplay(); }
        } else if (d.isPaused && playing) {
          playing = false;
          if (r.onpause) r.onpause();
        }
      });
      if (id !== first) put();
    });
  };
  // 針が降りた。moved = 腕を手で動かした（その場所から鳴らす）
  r.start = (next, frac, moved) => {
    want = r.on = true;
    seekTo = moved ? frac : -1;
    r.load(next);
    if (ctl && ready) go();
  };
  r.stop = () => {
    want = r.on = false;
    calm = performance.now() + 700;
    playing = false;
    if (ctl) ctl.pause();
  };
  return r;
}
