// 文字の用意。使う文字だけを抜き出した小さなフォントを取り寄せる（日本語は、丸ごとだと数 MB になる）。
// 3D の部品より先に読み始めて、同時に進める。

import { CONTENT } from './content.js';

const LIST = ['900 40px "Zen Kaku Gothic New"', '500 40px "Zen Kaku Gothic New"', '400 40px "DotGothic16"', '400 40px "Yomogi"'];
const FAMILY = 'family=DotGothic16&family=Yomogi&family=Zen+Kaku+Gothic+New:wght@500;900&display=swap';

// 中身（content.js）の文字と、部品の側で書いている文字。本のあらすじは明朝（機械に入っている書体）なので数えない
const FIXED = '—←−　、。「」』あいおかがきくけこさしすせただっつてでとにのはまめよりるをんィクコスチットドハパフプポラルレロン・ー三井京人仙伝佐使停先児兵再写分券刻前北千取口古台名和員図国地城埼場大奈媛宇宙宮富屋山岐岡岩島崎川市幌広底府度庫当形徳愛戸所手技新旅日映時書服木本札東松板査栃根梨森楽横橋歌止水江沖沢津浜海滋潟熊玉生田甲画盛県真知石示社神福秋経絡緯縄群良茨葉行術表覇言証賀賃連運道那都重野金長閉開阜阪青静音香馬駅高鳥鹿！），．？';
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
const glyphs = [...new Set(ascii + FIXED + JSON.stringify(CONTENT, (k, v) => (k === 'story' ? undefined : v)))].filter((c) => c >= ' ').sort().join('');

const sheet = (href) => new Promise((ok, ng) => {
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = href;
  l.onload = ok;
  l.onerror = ng;
  document.head.append(l);
});
const base = `https://fonts.googleapis.com/css2?${FAMILY}`;
// 文字の種類が多すぎると住所が長くなりすぎるので、そのときは普通に読む
const small = `${base}&text=${encodeURIComponent(glyphs)}`;

export const fontsReady = (small.length < 7500 ? sheet(small).catch(() => sheet(base)) : sheet(base))
  .then(() => Promise.all(LIST.map((f) => document.fonts.load(f, glyphs))))
  .then(() => true, () => true);
