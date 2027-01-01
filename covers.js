// 棚のレコードの、本物のジャケット。Spotify が配っている画像を、そのまま使う。
// 画像は切らない・傾けない・色を変えない決まりなので、3D の表紙に貼らず、正面から見ているあいだだけ、表紙とぴったり同じ場所に平らに置く。

export function createCovers(albums, onfail) {
  const box = document.createElement('div');
  box.className = 'covers';
  const list = albums.map((al, i) => {
    if (!al.jacket) return null;
    const el = new Image();
    el.alt = '';
    el.draggable = false;
    el.onload = () => { el.dataset.ok = '1'; };
    el.onerror = () => { if (el.src) onfail(i); };
    box.append(el);
    return { el, src: al.jacket, mask: '' };
  });
  document.getElementById('world').after(box);
  let asked = false;
  return {
    load() {
      if (asked) return;
      asked = true;
      for (const c of list) if (c) c.el.src = c.src;
    },
    // rects[i] = [左, 上, 一辺]（px）。正面でなければ null。discs = 表紙の手前を通っている盤 [x, y, 横の半径, 縦の半径]
    update(rects, discs) {
      list.forEach((c, i) => {
        if (!c) return;
        const r = rects && rects[i];
        c.el.classList.toggle('on', !!r && c.el.dataset.ok === '1');
        if (!r) return;
        const [x, y, s] = r;
        c.el.style.width = c.el.style.height = `${s}px`;
        c.el.style.transform = `translate(${x}px, ${y}px)`;
        const m = discs.filter((d) => d[0] + d[2] > x && d[0] - d[2] < x + s && d[1] + d[3] > y && d[1] - d[3] < y + s)
          .map((d) => `radial-gradient(${d[2].toFixed(1)}px ${d[3].toFixed(1)}px at ${(d[0] - x).toFixed(1)}px ${(d[1] - y).toFixed(1)}px, transparent 98.5%, #000 100%)`).join(', ');
        if (m !== c.mask) { c.mask = m; c.el.style.maskImage = m; c.el.style.maskComposite = 'intersect'; }
      });
    },
  };
}
