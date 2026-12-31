// ─────────────────────────────────────────
// 中身はすべてここ。書き換えるとトランクに反映されます。
// ─────────────────────────────────────────

export const CONTENT = {
  // 横の取っ手の名札を押したときの自己紹介。
  // name の頭文字はふたの表に金文字で入り、kana と name は荷札に手書きされます。
  owner: {
    kana: 'いとひさ',
    name: 'Hideki Itohisa',
    role: 'Engineer',
    about: ['ここに自己紹介を書きます。'],
    // skills 1 つ = ふたの裏の革細工の道具 1 本（8 つまで）。名前が布の札になります
    skills: ['TypeScript', 'React', 'Node.js', 'Go', 'AWS', 'Three.js'],
  },

  // 旅先 1 つ = トランクの背中のステッカー 1 枚（8 枚まで）
  // photos: photos フォルダに画像を置いて 'photos/onomichi-1.jpg' のように書く。
  //   1 枚目がステッカーの絵になります。引き出しに入れる写真は、下の album に書く。
  // scenery は写真がまだ無いときに描く絵: 'sea' / 'mountain' / 'snow' / 'city' / 'field'
  trips: [
    { name: '尾道', date: '2025.05', scenery: 'sea', photos: [] },
    { name: '京都', date: '2024.11', scenery: 'mountain', photos: [] },
    { name: '札幌', date: '2024.02', scenery: 'snow', photos: [] },
    { name: '台北', date: '2023.09', scenery: 'city', photos: [] },
  ],

  // 行ったことがある日本の場所。ふたの裏の日本地図にピンが刺さり、その都道府県に色がつきます。
  // 都道府県の名前か、県庁のある町の名前なら、名前だけで書けます。ほかの町は { name, at: [緯度, 経度] }
  visited: [
    { name: '尾道', at: [34.41, 133.2] },
    '京都',
    '札幌',
  ],

  // 地図に貼る写真は、お気に入りの 1 か所だけ。photo に 'photos/onomichi-1.jpg' のように書く。
  // place は visited に書いた名前。scenery は写真がまだ無いときに描く絵
  favorite: { place: '尾道', photo: '', scenery: 'sea' },

  // 行ったことがある国 1 つ = パスポートのスタンプ 1 個（16 個まで）。en は大きく押される英語の国名
  countries: [
    { name: '台湾', en: 'TAIWAN', city: 'TAIPEI', date: '2023.09' },
    { name: '見本', en: 'SAMPLE A', city: 'CITY', date: '2022.05' },
    { name: '見本', en: 'SAMPLE B', city: 'CITY', date: '2019.12' },
    { name: '見本', en: 'SAMPLE C', city: 'CITY', date: '2018.03' },
  ],

  // ふたの裏の引き出しに入る写真。上の段と下の段に、20 枚ずつまで。photos フォルダに画像を置いて、
  //   'photos/a.jpg'　または　{ photo: 'photos/a.jpg', name: '尾道', date: '2025.05' }（写真の下に手書きされます）
  // のように書く。左から順に並び、足りないぶんは空いたままになります。
  // どちらの段も空のあいだは、見本の絵が 20 枚ずつ入ります。
  album: [
    [],   // 上の段
    [],   // 下の段
  ],

  // 作品 1 つ = 二階の仕事部屋に並ぶ発明品 1 つ（4 つまで）。押すと浮きあがって回ります。
  // image を書くと（'works/one.png' など）カードにその画像が出ます。
  // colors は発明品の色と、光の色
  works: [
    { title: 'Untitled One', year: '2026', kind: 'Web', body: 'ここに作品の説明。', tags: ['TypeScript', 'React', 'WebGL'], url: '#', image: '', colors: ['#e8503a', '#ffd166'] },
    { title: 'Untitled Two', year: '2025', kind: 'Backend', body: 'ここに作品の説明。', tags: ['Go', 'PostgreSQL'], url: '#', image: '', colors: ['#2f7f78', '#7fd0ff'] },
    { title: 'Untitled Three', year: '2024', kind: 'Tool', body: 'ここに作品の説明。', tags: ['Rust'], url: '#', image: '', colors: ['#e0a52a', '#fff0b0'] },
  ],

  // 好きな映画 1 本 = 一階のシアタールームのポスター 1 枚（6 枚まで）。押すとスクリーンに掛かります。
  // poster に画像を書くと（'films/one.jpg' など）その絵になります。無ければ art の絵を描きます。
  // art: 'planet' / 'slab' / 'rocket' / 'city' / 'lens'　colors は地の色と、差し色
  films: [
    { title: 'FILM ONE', year: '1968', by: '監督の名前', note: 'ここに、この映画の好きなところを書きます。', url: '#', poster: '', art: 'slab', colors: ['#151a3c', '#ffb050'] },
    { title: 'FILM TWO', year: '1982', by: '監督の名前', note: 'ここに、この映画の好きなところを書きます。', url: '#', poster: '', art: 'city', colors: ['#16263f', '#ff8a4a'] },
    { title: 'FILM THREE', year: '2014', by: '監督の名前', note: 'ここに、この映画の好きなところを書きます。', url: '#', poster: '', art: 'planet', colors: ['#0f2a3a', '#e8c27a'] },
    { title: 'FILM FOUR', year: '2021', by: '監督の名前', note: 'ここに、この映画の好きなところを書きます。', url: '#', poster: '', art: 'rocket', colors: ['#3a1414', '#ff7a3a'] },
  ],

  // 読んだ技術書 1 冊 = 二階の仕事部屋の本棚の、いちばん上の段の 1 冊（6 冊まで）。押すと引き出して表紙を見せます。
  // cover に画像を書くと（'books/one.jpg' など）その表紙になります。colors は地の色と、文字の色（無くても可）
  tech: [
    { title: 'TECH BOOK ONE', by: '著者の名前', year: '', note: 'ここに、この本から得たものを書きます。', quote: 'ここに、残った一文を書きます。', points: ['ここに、一つめ。', 'ここに、二つめ。', 'ここに、三つめ。'], url: '#', cover: '' },
    { title: 'TECH BOOK TWO', by: '著者の名前', year: '', note: 'ここに、この本から得たものを書きます。', quote: 'ここに、残った一文を書きます。', points: ['ここに、一つめ。', 'ここに、二つめ。', 'ここに、三つめ。'], url: '#', cover: '' },
    { title: 'TECH BOOK THREE', by: '著者の名前', year: '', note: 'ここに、この本から得たものを書きます。', quote: 'ここに、残った一文を書きます。', points: ['ここに、一つめ。', 'ここに、二つめ。', 'ここに、三つめ。'], url: '#', cover: '' },
    { title: 'TECH BOOK FOUR', by: '著者の名前', year: '', note: 'ここに、この本から得たものを書きます。', quote: 'ここに、残った一文を書きます。', points: ['ここに、一つめ。', 'ここに、二つめ。', 'ここに、三つめ。'], url: '#', cover: '' },
    { title: 'TECH BOOK FIVE', by: '著者の名前', year: '', note: 'ここに、この本から得たものを書きます。', quote: 'ここに、残った一文を書きます。', points: ['ここに、一つめ。', 'ここに、二つめ。', 'ここに、三つめ。'], url: '#', cover: '' },
  ],

  // 好きな本 1 冊 = 三階の寝室、寝台の上の棚の 1 冊（5 冊まで）
  books: [
    { title: 'BOOK ONE', by: '著者の名前', year: '', note: 'ここに、この本の好きなところを書きます。', quote: 'ここに、好きな一節を書きます。', points: ['ここに、一つめ。', 'ここに、二つめ。', 'ここに、三つめ。'], url: '#', cover: '' },
    { title: 'BOOK TWO', by: '著者の名前', year: '', note: 'ここに、この本の好きなところを書きます。', quote: 'ここに、好きな一節を書きます。', points: ['ここに、一つめ。', 'ここに、二つめ。', 'ここに、三つめ。'], url: '#', cover: '' },
    { title: 'BOOK THREE', by: '著者の名前', year: '', note: 'ここに、この本の好きなところを書きます。', quote: 'ここに、好きな一節を書きます。', points: ['ここに、一つめ。', 'ここに、二つめ。', 'ここに、三つめ。'], url: '#', cover: '' },
    { title: 'BOOK FOUR', by: '著者の名前', year: '', note: 'ここに、この本の好きなところを書きます。', quote: 'ここに、好きな一節を書きます。', points: ['ここに、一つめ。', 'ここに、二つめ。', 'ここに、三つめ。'], url: '#', cover: '' },
  ],

  // 好きな音楽 1 枚 = 三階の寝室の桟に立てかけたレコード 1 枚（4 枚まで）。押すとプレーヤーで鳴ります。
  // audio に音のファイルを書くと（'music/one.mp3' など）それが鳴ります。書くまでは、盤ごとに違う、この頁のために作った曲が鳴ります。
  // cover に画像を書くと（'music/one.jpg' など）その表紙になります。url は聴ける場所へのリンク。
  music: [
    { title: 'ALBUM ONE', by: 'アーティストの名前', year: '1977', note: 'ここに、このアルバムの好きなところを書きます。', url: '#', audio: '', cover: '', colors: ['#1d2a52', '#ff7a59'] },
    { title: 'ALBUM TWO', by: 'アーティストの名前', year: '1997', note: 'ここに、このアルバムの好きなところを書きます。', url: '#', audio: '', cover: '', colors: ['#0f3d3a', '#f2d27a'] },
    { title: 'ALBUM THREE', by: 'アーティストの名前', year: '2013', note: 'ここに、このアルバムの好きなところを書きます。', url: '#', audio: '', cover: '', colors: ['#eadfc6', '#c8633a'] },
    { title: 'ALBUM FOUR', by: 'アーティストの名前', year: '2022', note: 'ここに、このアルバムの好きなところを書きます。', url: '#', audio: '', cover: '', colors: ['#3a2410', '#f09a3a'] },
  ],

  // 荷札と、ふたの裏の封筒の手紙に書いてある連絡先。'#' のままのリンクは、押しても開きません
  contact: {
    mail: 'hello@example.com',
    links: [
      ['GitHub', '#'],
      ['X', '#'],
    ],
  },
};
