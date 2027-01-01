// ─────────────────────────────────────────
// 中身はすべてここ。書き換えるとトランクに反映されます。
// ─────────────────────────────────────────

export const CONTENT = {
  // 名前。
  // name は荷札・手紙・ページの題名に、initials はふたの表の金文字と、宇宙服の胸の記章に入ります。
  owner: {
    kana: '',   // 書くと、荷札で名前の上に大きく出ます
    name: 'tarou jp',
    initials: ['H', 'I'],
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

  // 好きな映画 1 本 = 一階のシアタールームのポスター 1 枚（6 枚まで）。映写機に掛けると、スクリーンで公式の予告編が流れます。
  // youtube は、配給会社の公式チャンネルにある予告編の番号（アドレスの v= のうしろ）。
  // poster は、壁に掛かるポスター（TMDB の画像）。届かないときは art の絵になります。使うかぎり、壁の下の TMDB の札は外さないでください（利用の条件）。
  // art は、このサイトのために描いた絵の名前: 'dunes' / 'rain' / 'ring' / 'beam'（prints.js）。colors は地の色と、差し色
  films: [
    { title: 'オデッセイ', year: '2015', by: 'リドリー・スコット', youtube: 'GLt2yShFGXg', poster: 'https://image.tmdb.org/t/p/w500/zb8ExBIjEbXDfjmXoFQHXVIaf2v.jpg', art: 'dunes', colors: ['#5a1f10', '#e0793a'] },
    { title: 'マトリックス', year: '1999', by: 'ラナ＆リリー・ウォシャウスキー', youtube: 'nUEQNVV3Gfs', poster: 'https://image.tmdb.org/t/p/w500/tlSn7UnfH2LxrBRwfTLs3JSYOTO.jpg', art: 'rain', colors: ['#07160f', '#4fd07a'] },
    { title: 'インターステラー', year: '2014', by: 'クリストファー・ノーラン', youtube: 'hCW9ouUHAbM', poster: 'https://image.tmdb.org/t/p/w500/auQjFBfCWSL6DpQhWVCZ6wFtDm6.jpg', art: 'ring', colors: ['#0f1c30', '#f0a850'] },
    { title: 'プロジェクト・ヘイル・メアリー', year: '2026', by: 'フィル・ロード＆クリストファー・ミラー', youtube: 'skrl5yRfnb0', poster: 'https://image.tmdb.org/t/p/w500/laVssxUceGPReVeLM6GVVDwXBF3.jpg', art: 'beam', colors: ['#123848', '#ffb03a'] },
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

  // 好きな本 1 冊 = 三階の寝室、寝台の上の棚の 1 冊（5 冊まで）。開くと、左の頁に題名、右の頁にあらすじ（story、170 字くらいまで）。
  // art: 'sprout' / 'twin' / 'field' / 'maze'
  books: [
    { title: '火星の人', by: 'アンディ・ウィアー', year: '2011', art: 'sprout', colors: ['#3a1a2a', '#c8522c'], story: '三度めの有人火星探査が、激しい砂嵐で中止になった。事故で死んだと思われたマーク・ワトニーは、ただひとり、火星に取り残される。通信は途絶え、次の船が来るのは四年後。残された道具と食料、植物学と工学の知識、それに減らず口だけを頼りに、生きのびるための計算がはじまる。' },
    { title: 'プロジェクト・ヘイル・メアリー', by: 'アンディ・ウィアー', year: '2021', art: 'twin', colors: ['#14324a', '#ffb03a'], story: '見知らぬ部屋で目を覚ました男は、自分の名前も思い出せない。そばには、息絶えた二人の乗組員。やがて彼は、ここが宇宙船の中で、地球から遠く離れていることに気づく。太陽の光を奪う謎の現象から、人類を救う。その望みを託された、たったひとりの科学者の物語。' },
    { title: '新世界より', by: '貴志祐介', year: '2008', art: 'field', colors: ['#5a2440', '#e8804a'], story: '千年後の日本。人々は、念じるだけで物を動かす力「呪力」を手にし、しめ縄に囲まれた小さな町で、おだやかに暮らしていた。ある夏、子どもたちは禁じられた場所まで足をのばし、隠されてきた歴史を知ってしまう。その日から、守られていたはずの世界が、静かにほころびはじめる。' },
    { title: 'アルジャーノンに花束を', by: 'ダニエル・キイス', year: '1966', art: 'maze', colors: ['#2f6a62', '#f2d9a0'], story: '三十二歳のチャーリイは、幼い子どもほどの知能のまま、パン屋で働いていた。かしこくなりたいと願う彼は、白ねずみのアルジャーノンと同じ脳の手術を受ける。知能はみるみる伸び、見えていなかったものが見えてくる。本人のつづる経過報告だけで語られる物語。' },
  ],

  // 好きな音楽 1 曲 = 三階の寝室の桟に立てかけたレコード 1 枚（5 枚まで）。プレーヤーに載せると、Spotify の公式プレーヤーで鳴ります（映像なし）。
  // spotify は曲の番号（open.spotify.com/track/ のうしろ）。
  // jacket は公式のジャケット画像（Spotify の oEmbed が返す場所）。paper は遠目の表紙の色。art は画像が届かないときの絵。
  // art: 'tide' / 'petals' / 'swirl' / 'lanes' / 'burst'
  music: [
    { title: 'ガーデン', by: '藤井 風', year: '2022', spotify: '5U4PgFWzfzY7VEg9Ck4ziF', art: 'petals', colors: ['#7a2a1c', '#f5a36b'], paper: '#f3a07a',
      jacket: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02af62b027ee85ae2e2f7c9702' },
    { title: '踊り子', by: 'Vaundy', year: '2021', spotify: '4xk70Qur2QeRmWIzWPC63V', art: 'swirl', colors: ['#1f2b28', '#c8281f'], paper: '#7c2a24',
      jacket: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e027535e19e3d6c39514160db60' },
    { title: 'らしさ', by: 'Official髭男dism', year: '2025', spotify: '2TRxremVZ0t2JVu5OFxbiA', art: 'lanes', colors: ['#173f86', '#e6edf4'], paper: '#cfdbe8',
      jacket: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02f4de317fc33b8b30a48b579d' },
    { title: 'ピースサイン', by: '米津玄師', year: '2017', spotify: '6QpWIlT6WqmwSYpR9Tjb13', art: 'burst', colors: ['#b8322c', '#f1efe8'], paper: '#ecebe6',
      jacket: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e0294c728fad78f58f37b3a9390' },
  ],

  // ふたの裏の封筒に入っている手紙。1 行ずつ。ps は追伸。最後に名前が入ります
  letter: {
    lines: ['Thank you for visiting my site!', 'Feel free to play around with everything!'],
    ps: "Whatever you do, don't take out the battery.",
  },

  // 荷札に手書きされるメールアドレス
  contact: { mail: 'hi.im.tarou@gmail.com' },
};
