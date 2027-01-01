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
    skills: ['TypeScript', 'Swift', 'Java', 'Python', 'GCP', 'AWS'],
  },

  // 旅先 1 つ = トランクの背中のステッカー 1 枚（8 枚まで）
  // photos: photos フォルダに画像を置いて 'photos/onomichi-1.jpg' のように書く。
  //   1 枚目がステッカーの絵になります。引き出しに入れる写真は、下の album に書く。
  // scenery は写真がまだ無いときに描く絵: 'sea' / 'mountain' / 'snow' / 'city' / 'field' / 'hilltower'
  trips: [
    { name: 'フィリピン', date: '2007', scenery: 'sea', photos: [] },
    { name: '京都', date: '', scenery: 'mountain', photos: [] },
    { name: '北海道', date: '', scenery: 'snow', photos: [] },
    { name: '韓国', date: '2025', scenery: 'hilltower', photos: [] },
  ],

  // 行ったことがある日本の場所。ふたの裏の日本地図で、その都道府県に色がつきます（ピンは、下の favorite の 1 か所だけ）。
  // 都道府県か、県庁のある町の名前なら、名前だけで書けます。ほかの町は { name, at: [緯度, 経度] }
  visited: [
    '北海道', '福島', '茨城', '千葉', '東京', '神奈川', '山梨', '長野', '静岡', '愛知', '三重', '滋賀', '京都', '大阪', '兵庫',
  ],

  // 地図に貼る写真は、お気に入りの 1 か所だけ。photo に 'photos/onomichi-1.jpg' のように書く。
  // place は visited に書いた名前。scenery は写真がまだ無いときに描く絵
  favorite: { place: '京都', photo: '', scenery: 'mountain' },

  // 行ったことがある国 1 つ = パスポートのスタンプ 1 個（16 個まで）。en は大きく押される英語の国名
  countries: [
    { name: 'フィリピン', en: 'PHILIPPINES', city: '', date: '2007' },
    { name: '韓国', en: 'KOREA', city: '', date: '2025' },
  ],

  // ふたの裏の引き出しに入る写真。上の段と下の段に、20 枚ずつまで。photos フォルダに画像を置いて、
  //   'photos/a.jpg'　または　{ photo: 'photos/a.jpg', name: '尾道', date: '2025.05' }（写真の下に手書きされます）
  // のように書く。左から順に並び、足りないぶんは空いたままになります。
  // どちらの段も空のあいだは、見本の絵が 20 枚ずつ入ります。
  album: [
    [],   // 上の段
    [],   // 下の段
  ],

  // 作品 1 つ = 二階の仕事部屋に置いてある物 1 つ（3 つまで）。寄ってから、つかんで回せて、もう一度押すと動きます。
  // object は置いてある物の形: 'rapper'（マイクを持ったロボット）/ 'gallery'（小さな美術館）/ 'button'（白いボタンと基板）（works.js）。
  // image は、カードに出る画像
  works: [
    {
      object: 'rapper', title: 'CVERSE', year: '2024', kind: 'App', url: 'https://gosh-hiphop.com/', image: 'works/cverse.jpg', tags: ['iOS', 'Android'],
      body: '日本のHIPHOPのためのアプリ。毎日のリリースやMV、全国のイベントがひとつにまとまっていて、曲のレビューやプレイリストを通して、ヘッズどうしがつながれます。',
    },
    {
      object: 'gallery', title: 'Artie', year: '2024', kind: 'Web', url: 'https://tsukuba-cojt.github.io/results/2024autumn/Artie/', image: 'works/artie.jpg', tags: ['Nuxt.js', 'Prisma', 'Supabase', 'Google Cloud AutoML'],
      body: 'ひとりで美術館を回る人のための、友達みたいな鑑賞のおとも。気になった絵をカメラで読み取ると、Artieちゃんがその絵のことを話してくれます。質問したり、感想を言い合ったりもできます。',
    },
    {
      object: 'button', title: 'anpi', year: '2024', kind: 'App + Hardware', url: 'https://hacku.yahoo.co.jp/hacku2024_tokyo/', image: 'works/anpi.jpg', tags: ['Swift', 'Python', 'Node.js', 'AWS Lambda', 'Arduino'],
      body: '災害のとき、家族の無事をまとめて確かめられるアプリ。開くだけで、自分の無事が伝わります。スマホを使わないおじいちゃんやおばあちゃんは、置いてあるボタンを押すだけ。Open Hack U 2024 TOKYO 優秀賞。',
    },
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

  // 読んだ技術書 1 冊 = 二階の仕事部屋の本棚の、いちばん上の段の 1 冊（5 冊まで）。開くと、左の頁に題名、右の頁に中身の紹介（story、170 字くらいまで）。
  // art: 'blocks' / 'network' / 'coil'
  tech: [
    { title: 'ドメイン駆動設計入門', by: '成瀬允宣', year: '2020', art: 'blocks', colors: ['#2b3566', '#f0a84a'], story: '業務の知識を、そのままコードの形にするドメイン駆動設計。値オブジェクトやエンティティといった小さな部品から一つずつ組みあげ、リポジトリ、アプリケーションサービス、集約、仕様へと進む。エヴァンスの原典に挑む前に、下から積みあげて土台をつくる入門書。' },
    { title: 'システム設計の面接試験', by: 'アレックス・シュウ', year: '2023', art: 'network', colors: ['#7a2f20', '#f6d79a'], story: '小さなサーバーを、数百万人が使う規模まで育てるには。ざっくりとした見積もりと設計の進め方から入り、URL短縮、通知、チャット、ニュースフィード、YouTubeといったおなじみの仕組みを、一つずつ設計していく。決まった答えのない問いに、筋道を立てるための本。' },
    { title: 'プロになるためのSpring入門', by: '土岐孝平', year: '2023', art: 'coil', colors: ['#1f5f55', '#f2d9a0'], story: 'JavaのフレームワークSpringを、ゼロから順に学ぶ。基本編で、DIコンテナ、データベース、トランザクション、Web、RESTまで手を動かし、詳細編では、例外や伝播、そして自動テストにたっぷりと頁を割く。なんとなく動いていたものを、わかって使えるようにする本。' },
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
