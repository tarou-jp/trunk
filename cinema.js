// スクリーンに映る公式の予告編。YouTube の公式プレーヤーを、スクリーンとぴったり同じ場所に置く。
// 決まりごと：上に何も重ねない、200px より小さくしない、画面の外では流さない。だから、正面から寄っているあいだだけ出す。

export function createCinema() {
  const host = document.createElement('div');
  host.className = 'cinema';
  document.body.append(host);
  let id = '';
  let key = '';
  return {
    get on() { return !!id; },
    // x, y, w, h：スクリーンの、画面の上での場所
    show(next, title, x, y, w, h) {
      const k = [x, y, w, h].map(Math.round).join();
      if (k !== key) {
        key = k;
        const [a, b, c, d] = k.split(',');
        Object.assign(host.style, { left: `${a}px`, top: `${b}px`, width: `${c}px`, height: `${d}px` });
      }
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
