// スクリーンに映る公式の予告編。YouTube の公式プレーヤーを、スクリーンとぴったり同じ場所に置く。
// 決まりごと：上に何も重ねない、200px より小さくしない、画面の外では流さない。だから、正面から寄っているあいだだけ出す。

export function createCinema() {
  const host = document.createElement('div');
  host.className = 'cinema';
  document.body.append(host);
  let id = '';
  let key = '';
  let base = 0;
  let ratio = 0;
  return {
    get on() { return !!id; },
    // x, y, w, h：スクリーンの、画面の上での場所。毎コマ呼ばれ、端数まで合わせてスクリーンから離れない
    show(next, title, x, y, w, h) {
      if (id !== next || Math.abs(w - base) > base * 0.03) {   // 大きさは、出すときと、窓の大きさが変わったときだけ決め直す
        base = Math.round(w);
        ratio = h / w;
        Object.assign(host.style, { width: `${base}px`, height: `${base * ratio}px` });
      }
      const k = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${(w / base).toFixed(5)})`;
      if (k !== key) { key = k; host.style.transform = k; }
      if (id === next) return;
      id = next;
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(next)}?autoplay=1&playsinline=1&rel=0&hl=ja`;
      f.title = title;
      f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      host.replaceChildren(f);
      host.classList.add('open');
    },
    hide() {
      if (!id) return;
      id = '';
      host.classList.remove('open');
      host.replaceChildren();
    },
  };
}
