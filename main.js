// 宇宙を漂う、旅するエンジニアのトランク。外からぐるっと回して眺める。

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { CONTENT } from './content.js';
import { createAudio, FX, renderTune } from './sound.js';
import { QUALITY } from './kit.js';
import { fontsReady } from './fonts.js';
import { buildSky, MOON } from './sky.js';
import { buildTrunk } from './trunk.js';
import { albumOf } from './chest.js';
import { createRadio } from './radio.js';
import { createCovers } from './covers.js';
import { createCinema } from './cinema.js';

const $ = (id) => document.getElementById(id);
const canvas = $('world');
const card = $('card');
const cardBody = $('card-body');
const boot = $('boot');
const box = $('lightbox');
const boxImg = $('lightbox-img');

const clamp = THREE.MathUtils.clamp;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const trips = CONTENT.trips;
// 紹介するもの四種：一階の映画、二階の技術書、三階のレコードと本
const MEDIA = {
  film: () => CONTENT.films || [],
  music: () => CONTENT.music || [],
  book: () => CONTENT.books || [],
  tech: () => CONTENT.tech || [],
};
document.title = CONTENT.owner.name;

// ───────────────────────── カード。文字が出るのは、物を押したあとだけ

function cardHtml(a) {
  if (a.type === 'trip') {
    const t = trips[a.index];
    return `
      <p class="k">${esc(t.date || '')}</p>
      <h2>${esc(t.name)}</h2>
      ${t.photos.length
    ? `<div class="thumbs">${t.photos.map((src, i) => `<button data-photo="${i}" aria-label="${esc(t.name)} ${i + 1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join('')}</div>`
    : '<p class="note">写真はまだありません</p>'}`;
  }
  if (a.type === 'work') {
    const w = CONTENT.works[a.index];
    const link = w.url && w.url !== '#';
    return `
      <p class="k">${esc(w.year)} — ${esc(w.kind)}</p>
      <h2>${esc(w.title)}</h2>
      ${w.image ? `<img class="shot" src="${esc(w.image)}" alt="">` : ''}
      <p>${esc(w.body)}</p>
      <ul class="tags">${w.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      ${link ? `<a class="go" href="${esc(w.url)}" target="_blank" rel="noopener">↗</a>` : ''}`;
  }
  if (MEDIA[a.type]) {
    const m = MEDIA[a.type]()[a.index];
    const url = m.spotify ? `https://open.spotify.com/track/${m.spotify}` : m.url;
    const link = url && url !== '#';
    return `
      <p class="k">${esc([m.by, m.year].filter(Boolean).join(' — '))}</p>
      <h2>${esc(m.title)}</h2>
      ${a.type === 'music' && !m.spotify ? '<button class="play" data-play aria-label="再生・停止"><i></i></button>' : ''}
      ${m.story ? `<p class="story">${esc(m.story)}</p>` : ''}
      ${m.note ? `<p>${esc(m.note)}</p>` : ''}
      ${link ? `<a class="go" href="${esc(url)}" target="_blank" rel="noopener">↗</a>` : ''}`;
  }
  return '';
}

async function start(step) {
  // 音は、読み込みのあいだに組み立てておく。最初に押されたら（読み込み中でも）、すぐ鳴りだす。
  // スマホは、指を置いたときではなく離したときに、音を出してよくなる
  const audio = createAudio();
  const wake = () => { audio.unlock(); audio.music.warm(CONTENT.music || []); };
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, wake, true);
  audio.prepare();

  const lite = innerWidth < 720 || matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  // 描く細かさ。スマホは画面そのものが細かい（2〜3 倍）ので、上限を高くする。塗る点の総数は、どの画面でも同じくらいに抑える
  const dprFor = () => Math.min(devicePixelRatio || 1, lite ? 2.5 : 1.5, Math.sqrt(2.4e6 / (innerWidth * innerHeight)));
  const DPR_MIN = lite ? 1.6 : 0.9;    // 遅い端末でも、これより粗くはしない
  let dprCut = 0;   // 遅い端末で、さらに下げた分
  let dpr = dprFor();
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;   // 影は毎コマ描き直さない（advance で間引く）
  const SHADOW_EVERY = 3;
  const SHADOW_IDLE = 5;
  let shadowN = 0;
  QUALITY.bevel = !lite;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 1600);
  const CENTER = new THREE.Vector3(-0.35, 1.02, 0.3);

  scene.add(new THREE.HemisphereLight(0x7f95c8, 0x2a1c2e, 0.5));
  // 恒星：左うしろから。輪郭を青く照らし、背中のステッカーに当たる
  const moon = new THREE.DirectionalLight(0xb9ccff, 2.6);
  moon.target.position.copy(CENTER);
  moon.position.copy(CENTER).addScaledVector(MOON, 12);
  moon.castShadow = true;
  moon.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(moon.shadow.camera, { left: -2.8, right: 2.8, top: 2.8, bottom: -2.8, near: 4, far: 24 });
  moon.shadow.camera.updateProjectionMatrix();
  moon.shadow.bias = -0.0004;
  moon.shadow.normalBias = 0.02;
  scene.add(moon, moon.target);
  // 手前からの光。部屋の中の物が、床と奥の壁に影を落とす
  const fill = new THREE.DirectionalLight(0xffd6a8, 1.1);
  fill.position.copy(CENTER).add(new THREE.Vector3(1.9, 2.3, 7.2));
  fill.target.position.copy(CENTER);
  fill.castShadow = true;
  fill.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(fill.shadow.camera, { left: -2.1, right: 1.9, top: 1.9, bottom: -2.1, near: 4, far: 12 });
  fill.shadow.camera.updateProjectionMatrix();
  fill.shadow.bias = -0.0003;
  fill.shadow.normalBias = 0.005;
  scene.add(fill, fill.target);

  // 真鍮に映りこむ夜空
  {
    const es = new THREE.Scene();
    const sg = new THREE.SphereGeometry(50, 32, 16);
    const p = sg.attributes.position;
    const col = new Float32Array(p.count * 3);
    const d = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      d.fromBufferAttribute(p, i).normalize();
      const m = Math.max(d.dot(MOON), 0) ** 8;
      const w = Math.max(d.z * 0.7 + d.x * 0.3, 0) ** 3 * Math.max(0, 1 - Math.abs(d.y)) ;
      const up = Math.max(d.y, 0);
      col.set([0.06 + 0.1 * (1 - up) + m * 1.6 + w * 1.5, 0.09 + 0.13 * (1 - up) + m * 1.9 + w * 0.95, 0.2 + 0.2 * (1 - up) + m * 2.6 + w * 0.45], i * 3);
    }
    sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    es.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(es, 0.04).texture;
    scene.environmentIntensity = 0.7;
    pm.dispose();
  }

  await step('sky');
  const sky = buildSky(scene, { lite });
  await step('trunk');
  const trunk = await buildTrunk(scene, CONTENT, { lite, audio, step });
  const hits = trunk.hits;
  const pickable = [...hits, ...trunk.blockers];

  const composer = new EffectComposer(renderer,
    new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: lite ? 2 : 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.26, 0.5, 1.0);
  composer.addPass(bloom);
  // にじみや光の筋は、色だけに足す。透かしたところ（予告編の映るスクリーン）は、透けたままにする
  const GLOW = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  if (bloom.blendMaterial) Object.assign(bloom.blendMaterial, GLOW);
  scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.blending === THREE.AdditiveBlending) Object.assign(m, GLOW); });
  // 仕上げ：周辺減光とフィルムの粒。色の変換と同じ一回の描画で済ませる
  // 写真（trunk の print）は、不透明度 0.5 を目印に書いてある。そこだけ色づけをせず、元の写真の明るさと色のまま出す
  const RAW = `float raw = (vUv.x > uHole.x && vUv.y > uHole.y && vUv.x < uHole.z && vUv.y < uHole.w) ? 0. : clamp((1. - gl_FragColor.a) * 2., 0., 1.);
      vec3 rawC = clamp(gl_FragColor.rgb, 0., 1.);
      rawC = mix(rawC * 12.92, 1.055 * pow(rawC, vec3(1. / 2.4)) - 0.055, step(0.0031308, rawC));`;
  const FILM = (own) => `{ float hole = (vUv.x > uHole.x && vUv.y > uHole.y && vUv.x < uHole.z && vUv.y < uHole.w) ? clamp(gl_FragColor.a, 0., 1.) : 1.;
      vec2 fd = vUv - 0.5;
      vec3 gc = clamp(gl_FragColor.rgb, 0., 1.);
      gc = mix(gc, gc * gc * (3. - 2. * gc), 0.22);
      gc = mix(vec3(dot(gc, vec3(.299, .587, .114))), gc, 1.08);
      ${own ? 'gc = mix(gc, rawC, raw);' : ''}
      gl_FragColor.rgb = gc * (1. - dot(fd, fd) * 0.5${own ? ' * (1. - raw)' : ''});
      gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uT) * 43758.5453) - 0.5) * 0.025;
      gl_FragColor = vec4(clamp(gl_FragColor.rgb, 0., 1.) * hole, hole); }`;
  const out = new OutputPass();
  const film = { uniforms: { uT: { value: 0 }, uHole: { value: new THREE.Vector4(2, 2, 2, 2) } } };   // uHole：透かしてよい範囲（画面に対する割合）
  {
    const src = out.material.fragmentShader;
    const head = 'uniform sampler2D tDiffuse;';
    const take = 'gl_FragColor = texture2D( tDiffuse, vUv );';
    const end = src.lastIndexOf('}');
    if (src.includes(head) && src.includes(take) && end > 0) {
      out.material.fragmentShader = src.slice(0, end).replace(head, `${head}\nuniform float uT;\nuniform vec4 uHole;`).replace(take, `${take}\n${RAW}`) + FILM(true) + '\n}';
      out.material.uniforms.uT = film.uniforms.uT;
      out.material.uniforms.uHole = film.uniforms.uHole;
      composer.addPass(out);
    } else {
      // 組み込めない版の three.js では、別の一回として足す
      composer.addPass(out);
      const fp = new ShaderPass({
        uniforms: { tDiffuse: { value: null }, uT: film.uniforms.uT, uHole: film.uniforms.uHole },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform sampler2D tDiffuse; uniform float uT; uniform vec4 uHole; varying vec2 vUv;
          void main(){ gl_FragColor = texture2D(tDiffuse, vUv); ${FILM(false)} }`,
      });
      composer.addPass(fp);
    }
  }

  let W = 2;
  let H = 2;
  // 寄った先ごとに、画角を変えられる（機械を手前に大きく、奥のスクリーンも一緒に入れるため）
  const baseFov = () => (portrait() ? 40 : 30);
  let fovGoal = 30;
  const tanH = () => Math.tan(THREE.MathUtils.degToRad(fovGoal / 2));
  const portrait = () => W < 720 && W < H;
  function resize() {
    W = innerWidth;
    H = innerHeight;
    dpr = Math.max(Math.min(DPR_MIN, dprFor()), dprFor() - dprCut);
    renderer.setPixelRatio(dpr);
    composer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    composer.setSize(W, H);
    bloom.setSize(W * dpr * 0.5, H * dpr * 0.5);   // にじみは半分の細かさで足りる
    camera.aspect = W / H;
    fovGoal = baseFov();
    camera.fov = fovGoal;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  // ───────────────────────── カメラ：トランクのまわりを回る

  // th = 水平の角度（0 が正面）、ph = 真上からの角度、zoom = 寄り引き
  const orbit = { th: 0.44, ph: 1.4, zoom: 1, vth: 0 };
  const PH = [0.62, 2.5];   // 真上近くから、底を見上げるところまで
  const ZOOM = [0.5, 1.3];
  const fitR = () => Math.max(1.75 / tanH(), (portrait() ? 1.45 + 0.38 * clamp(trunk.opened(), 0, 1) : 2.1) / (tanH() * camera.aspect));
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  let mode = 'overview';   // 'object'
  let focused = null;
  let cardOpen = false;
  let t = 0;
  let trans = 0;           // 物へ寄る・戻る途中の残り時間
  const goal = { th: 0, ph: 0, r: 0, tgt: new THREE.Vector3() };
  const cur = { th: orbit.th + 1.0, ph: 1.15, r: fitR() * 0.74, tgt: CENTER.clone() };
  const wc = new THREE.Vector3();
  const wn = new THREE.Vector3();
  const SHUT = new THREE.Vector3(0, 0.99, 0);   // 下の縄ばしごにつかまっている人まで入れる
  const INSIDE = new Set(['work', 'film', 'booth', 'posters', 'shelf', 'music', 'deck', 'book', 'tech', 'about', 'map', 'drawer', 'photo', 'tools', 'letter']);
  const SOUND = { trip: 'sticker', work: 'work', film: 'film', contact: 'paper' };

  function setGoal() {
    fovGoal = mode === 'object' && focused.userData.fov ? Math.max(focused.userData.fov, baseFov()) : baseFov();
    if (mode === 'object') {
      const u = focused.userData;
      const v = (portrait() && u.tall) || u;   // 縦長の画面だけの寄り方
      v.anchor.getWorldPosition(wc);
      v.anchor.getWorldDirection(wn);
      goal.th = Math.atan2(wn.x, wn.z);
      goal.ph = clamp(Math.acos(clamp(wn.y, -1, 1)), u.steep || 0.7, 1.9);
      goal.r = v.fit
        ? Math.max(v.fit[1] / 2 / tanH(), v.fit[0] / 2 / (tanH() * camera.aspect))   // 幅と高さの両方が入るところまで
        : Math.max(u.dist / 2 / tanH(), (u.dist * 0.46) / (tanH() * camera.aspect));
      goal.tgt.copy(wc);
      if (cardOpen) {
        // カードに隠れないよう、物を画面の左（縦長なら上）へ寄せる
        if (portrait()) goal.tgt.y -= goal.r * tanH() * 0.3;
        else goal.tgt.add(wn.set(Math.cos(goal.th), 0, -Math.sin(goal.th)).multiplyScalar(goal.r * tanH() * camera.aspect * 0.3));
      } else if (portrait() && u.action.type === 'music') goal.tgt.y -= goal.r * tanH() * 0.24;   // 棚と盤が、手前の電球に隠れない高さから見る
      else if (portrait() && u.low) { goal.r *= 1.24; goal.tgt.y -= goal.r * tanH() * 0.2; }   // 出てきたリールが、下の再生盤に隠れないように
      return;
    }
    goal.th = orbit.th;
    goal.ph = orbit.ph;
    const o = trunk.opened();
    goal.r = fitR() * orbit.zoom;
    goal.tgt.lerpVectors(SHUT, CENTER, o);
  }

  // ───────────────────────── 何を押したら何が起きるか


  function openCard(a, quiet) {
    if (a.type === 'music' && MEDIA.music()[a.index].spotify && !radio.failed) { closeCard(); return; }   // 公式の再生盤に、題名も入っている
    cardBody.innerHTML = cardHtml(a);
    card.scrollTop = 0;
    card.classList.add('open');
    // 紹介が物そのものに出るもの（本は、開いた中に書いてある）は、カードを出さない。読み上げ用に中身は残す
    card.classList.toggle('quiet', !!quiet);
    cardOpen = !card.classList.contains('quiet');
    syncPlay();
  }
  function syncPlay() {
    const pb = cardBody.querySelector('[data-play]');
    if (pb) pb.classList.toggle('on', trunk.deck.play);
  }
  function closeCard() {
    card.classList.remove('open');
    cardOpen = false;
  }
  const kin = (type) => hits.filter((h) => h.userData.action.type === type);
  function syncUi() {
    const type = focused ? focused.userData.action.type : '';
    document.body.classList.toggle('in', mode === 'object');
    const list = type ? kin(type) : [];
  }
  function toOverview() {
    if (mode === 'object') audio.sfx('back');
    closeBox();
    closeCard();
    trunk.select(null);
    if (mode === 'object') {
      // いま見ている向きのまま、引いて全体へ
      orbit.th = cur.th;
      orbit.ph = clamp(cur.ph, ...PH);
      orbit.vth = 0;
      trans = 1.4;
    }
    mode = 'overview';
    focused = null;
    syncUi();
  }
  // 段々に寄る：via を持つ物は、まずその手前の眺め（部屋・棚・ポスターの壁）へ寄ってからでないと選べない
  const within = (v) => { for (let f = focused; f; f = f.userData.via) if (f === v) return true; return false; };
  const gate = (h) => { const v = h.userData.via; return !v || within(v) ? h : gate(v); };
  function lookAt(h) {
    mode = 'object';
    focused = h;
    trans = 1.6;
    trunk.select(h);
    closeCard();
    syncUi();
  }
  // 一段だけ戻る。手前の眺めが無ければ、全体へ
  function back() {
    let v = focused && focused.userData.via;
    while (v && v.userData.anchor === focused.userData.anchor) v = v.userData.via;
    if (!v) { toOverview(); return; }
    audio.sfx('back');
    lookAt(v);
  }
  function stepKin(s) {
    if (!focused) return;
    const list = kin(focused.userData.action.type);
    act(list[(list.indexOf(focused) + s + list.length) % list.length]);
  }
  function act(h) {
    let a = h.userData.action;
    if (a.type === 'lid') {   // 錠前：開け閉め
      if (mode !== 'overview') toOverview();
      setLid(!trunk.isOpen());
      return;
    }
    if (INSIDE.has(a.type) && !trunk.isOpen()) setLid(true);
    h = gate(h);
    a = h.userData.action;
    if (h.userData.next && mode === 'object') h = h.userData.next() || h;   // 映っているスクリーン：その正面へ
    if (a.type === 'film') cinema.allow();   // 押したその場で（iPhone のため。radio.js と同じ）
    if (h.userData.tap && h.userData.tap() !== 'look') {   // 小さなボタン：その場で効く（'look' を返す物は、そのまま寄る）
      audio.sfx('tap');
      return;
    }
    if (a.type === 'deck') {   // プレーヤー：針の上げ下げ。寄っていなければ、掛かっている一枚へ寄る
      trunk.deck.toggle();
      audio.sfx('tap');
      if (focused && focused.userData.action.type === 'music') { syncPlay(); return; }
      h = trunk.find('music', Math.max(0, trunk.deck.want));
      a = h.userData.action;
    } else if (a.type === 'music') {
      trunk.deck.select(a.index);
      const al = MEDIA.music()[a.index];
      if (al.spotify && !(radio.on && trunk.deck.want !== a.index)) radio.load(al.spotify);   // 押したその場で呼ぶ（iPhone は、押した瞬間にしか音の許しをくれない）
    }
    if (focused === h) {
      if (h.userData.poke) { h.userData.poke(rawPt); return; }   // 開いた本をもう一度：押した側の頁をめくる
      if (a.type === 'trip' && trips[a.index].photos.length) { showPhoto(0); return; }
    } else {
      audio.sfx('whoosh');
      if (SOUND[a.type]) audio.sfx(SOUND[a.type], 0.12);
    }
    mode = 'object';
    focused = h;
    trans = 1.6;
    trunk.select(h);
    if (h.userData.nocard) closeCard(); else openCard(a, h.userData.quiet);   // 紹介が画面の中に出る物は、カードを出さない
    syncUi();
  }
  function setLid(v) {
    if (v === trunk.isOpen()) return;
    trunk.setOpen(v);
  }

  // 写真を大きく見る
  let photoN = -1;
  function showPhoto(n) {
    if (!focused || focused.userData.action.type !== 'trip') return;
    const list = trips[focused.userData.action.index].photos;
    if (!list.length) return;
    photoN = ((n % list.length) + list.length) % list.length;
    boxImg.src = list[photoN];
    box.classList.add('open');
  }
  function closeBox() {
    photoN = -1;
    box.classList.remove('open');
  }
  cardBody.addEventListener('click', (e) => {
    const pb = e.target.closest('[data-play]');
    if (pb && focused) {
      trunk.deck.toggle();
      audio.sfx('tap');
      syncPlay();
      return;
    }
    const b = e.target.closest('[data-photo]');
    if (b) showPhoto(Number(b.dataset.photo));
  });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-step]');
    if (b) showPhoto(photoN + Number(b.dataset.step));
    else closeBox();
  });

  // ───────────────────────── ポインタ：ドラッグで回す、つまむ・ホイールで寄る

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const ptrs = new Map();
  const ptr = { x: 0, y: 0, inside: false, moved: false, dragged: false, downX: 0, downY: 0, pinch: 0, at: 0 };
  let hovered = null;
  const labelOf = (h) => {
    const a = h.userData.action;
    if (a.type === 'trip') return `${trips[a.index].name}${trips[a.index].date ? `　${trips[a.index].date}` : ''}`;
    if (a.type === 'work') return CONTENT.works[a.index].title;
    if (MEDIA[a.type]) return MEDIA[a.type]()[a.index].title;
    return a.type === 'contact' ? CONTENT.owner.name : '';
  };

  function pick(x, y) {
    ndc.set((x / W) * 2 - 1, -(y / H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const fs = ray.intersectObjects(pickable, false);
    // マウスで写真の列をなぞるときは、浮きあがった一枚よりも、その下の列を先に見る（隣へ移れるように）
    const f = (!ptr.touch && fs[0] && fs[0].object.userData.action && fs[0].object.userData.action.type === 'photo' && fs.find((q) => q.object.userData.strip && q.object.userData.on())) || fs[0];
    raw = f ? f.object : null;
    rawPt = f ? f.point : null;
    rawUv = f ? f.uv : null;
    if (!raw) return null;
    if (raw.userData.action) return raw;
    return raw.userData.proxy ? raw.userData.proxy(ray.ray) : null;
  }
  let raw = null;   // いちばん手前に当たった物（押せない壁も含む）
  let rawPt = null;
  let rawUv = null;
  let hotUi = null;   // いま指している、画面の中の操作盤
  const uiAt = () => (raw && raw.userData.ui && raw.userData.ui.on() ? raw.userData.ui : null);
  let grab = null;  // つまんで動かしている物（針の腕、本の頁）
  const canGrab = (h) => !!h && !!h.userData.grab && h.userData.grab.can();
  const shutAt = () => !trunk.isOpen() && mode === 'overview' && !!raw;   // 閉じたトランクのどこか
  function setHover(h) {
    if (h === hovered) return;
    if (hovered) hovered.userData.hover = false;
    hovered = h;
    if (h) { h.userData.hover = true; audio.sfx('hover'); }
    canvas.style.cursor = h || shutAt() ? 'pointer' : 'grab';
    if (canGrab(h) && raw === h) canvas.style.cursor = 'grab';
  }

  canvas.addEventListener('pointerdown', (e) => {
    ptr.touch = e.pointerType !== 'mouse';
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    canvas.setPointerCapture(e.pointerId);
    if (ptrs.size === 1) {
      ptr.dragged = false;
      ptr.downX = e.clientX;
      ptr.downY = e.clientY;
      ptr.at = performance.now();
      orbit.vth = 0;
      const h = pick(e.clientX, e.clientY);
      const g = raw && raw.userData.strip ? raw : h;   // 写真の列は、どこに指を置いてもなぞれる
      grab = canGrab(g) && raw === g ? { h: g, on: false } : null;   // つまめるのは、その物をじかに押したときだけ
      if (grab && ptr.touch && g.userData.grab.down) g.userData.grab.down(ray.ray);
    } else if (ptrs.size === 2) {
      if (grab && grab.on) grab.h.userData.grab.end();
      grab = null;
      const [a, b] = [...ptrs.values()];
      ptr.pinch = Math.hypot(a[0] - b[0], a[1] - b[1]);
      ptr.dragged = true;
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    ptr.touch = e.pointerType !== 'mouse';
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    ptr.inside = true;
    ptr.moved = true;
    const last = ptrs.get(e.pointerId);
    if (!last) return;
    const dx = e.clientX - last[0];
    const dy = e.clientY - last[1];
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (ptr.pinch > 0) orbit.zoom = clamp(orbit.zoom * (ptr.pinch / d), ...ZOOM);
      ptr.pinch = d;
      return;
    }
    if (grab) {   // つまめる物の上で押した：視点は回さず、その物を動かす
      if (!ptr.dragged && Math.hypot(e.clientX - ptr.downX, e.clientY - ptr.downY) > 5) ptr.dragged = true;
      if (!ptr.dragged) return;
      ndc.set((e.clientX / W) * 2 - 1, -(e.clientY / H) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (!grab.on) {
        grab.on = true;
        grab.h.userData.grab.start(ray.ray);
        // 寄ったままつかんだ物を、部屋の向こうへ運ぶとき：部屋の眺めまで引く
        const v = grab.h.userData.via;
        if (v && focused && focused.userData.anchor !== v.userData.anchor) lookAt(v);
      }
      grab.h.userData.grab.move(ray.ray);
      canvas.style.cursor = 'grabbing';
      return;
    }
    if (!ptr.dragged && Math.hypot(e.clientX - ptr.downX, e.clientY - ptr.downY) > 6) {
      ptr.dragged = true;
      setHover(null);
      if (mode === 'object') toOverview();   // 寄っているときにつかんだら、その向きから回しはじめる
      canvas.style.cursor = 'grabbing';
    }
    if (!ptr.dragged) return;
    const k = 4.6 / Math.max(W, 700);
    orbit.th -= dx * k;
    orbit.ph = clamp(orbit.ph - dy * k * 0.6, ...PH);
    const now = performance.now();
    orbit.vth = clamp((-dx * k) / Math.max((now - ptr.at) / 1000, 0.008), -3, 3);
    ptr.at = now;
  });
  const up = (e) => {
    const had = ptrs.delete(e.pointerId);
    if (ptrs.size < 2) ptr.pinch = 0;
    if (!had || ptrs.size) return;
    canvas.style.cursor = hovered ? 'pointer' : 'grab';
    if (grab) {
      const gr = grab;
      grab = null;
      if (gr.on) {
        const moved = gr.h.userData.grab.end();
        if (moved && moved.userData) gr.h = moved;   // 列をなぞって選んだ一枚
        if (moved && gr.h !== focused && mode === 'object') {   // 掛け替えた一本が、いま見ている物になる
          if (gr.h.userData.anchor !== focused.userData.anchor) trans = 1.2;
          focused = gr.h;
          trunk.select(gr.h);
          if (gr.h.userData.nocard) closeCard(); else openCard(gr.h.userData.action, gr.h.userData.quiet);
        }
        syncPlay();
        return;
      }
    }
    if (performance.now() - ptr.at > 90) orbit.vth = 0;   // 止めてから離したら、惰性なし
    if (ptr.dragged || e.type === 'pointercancel') return;
    const h = pick(e.clientX, e.clientY);
    const ui = uiAt();
    if (ui && ui.press(rawUv)) { audio.sfx('tap'); return; }   // 画面の中のボタンを押した
    if (h && !h.userData.pass) act(h);   // pass：剥がせるだけの飾り。押したことにしない
    else if (shutAt()) setLid(true);   // 閉じたトランクは、どこを押しても開く
    else if (mode !== 'overview') back();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { ptr.inside = false; setHover(null); if (hotUi) { hotUi.move(null); hotUi = null; } });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (mode !== 'overview') return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) orbit.th += e.deltaX * 0.0022;
    else orbit.zoom = clamp(orbit.zoom * Math.exp(e.deltaY * 0.0012), ...ZOOM);
  }, { passive: false });

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (photoN >= 0) closeBox();
      else if (mode !== 'overview') back();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const s = e.key === 'ArrowRight' ? 1 : -1;
      if (photoN >= 0) showPhoto(photoN + s);
      else if (focused) {
        // 同じ寄りを共有する物（映写台のリールやレバー）は、ひとつの行き先として数える
        const all = hits.filter((h) => !h.userData.pass && !['lid', 'hatch', 'deck', 'cell', 'deco', 'man'].includes(h.userData.action.type) && (h === focused || h.userData.anchor !== focused.userData.anchor));
        act(all[(all.indexOf(focused) + s + all.length) % all.length]);
      } else {
        orbit.th += s * 0.5;
      }
    }
  });
  // マウスや指で押したボタンには、選択の枠を残さない（キーボードで移動したときは残る）
  addEventListener('click', (e) => { if (e.detail > 0) e.target.closest?.('button')?.blur(); });
  $('card-close').addEventListener('click', back);

  // 画面を読み上げで使う人のための、見えないメニュー
  const sr = $('sr');
  const srItem = (label, h) => {
    if (!h) return;
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', () => act(h));
    sr.append(b);
  };
  trips.forEach((tr, i) => srItem(`${tr.name} ${tr.date || ''}`, trunk.find('trip', i)));
  CONTENT.works.forEach((w, i) => srItem(w.title, trunk.find('work', i)));
  srItem('トランクを開ける・閉める', trunk.find('lid'));
  srItem('底のハッチを開ける・閉める', trunk.find('hatch'));
  srItem('宇宙服の人にあいさつする', trunk.find('man'));
  srItem('レコードをかける・止める', trunk.find('deck'));
  for (const [type, name] of [['film', '映画'], ['music', '音楽'], ['book', '本'], ['tech', '技術書']]) {
    MEDIA[type]().forEach((m, i) => srItem(`${name} ${m.title}`, trunk.find(type, i)));
  }
  srItem('日本地図', trunk.find('map'));
  srItem(`パスポート　${(CONTENT.countries || []).map((c) => c.name).join('、')}`, trunk.find('about'));
  albumOf(CONTENT).flat().forEach((p, i) => srItem(`写真　${[p.name, p.date].filter(Boolean).join('　') || i + 1}`, trunk.find('photo', i)));
  srItem(`使っている技術　${CONTENT.owner.skills.join('、')}`, trunk.find('tools'));
  srItem('連絡先', trunk.find('letter'));
  srItem(`${CONTENT.owner.name}　${CONTENT.contact.mail}`, trunk.find('contact'));

  // ───────────────────────── 公式の曲と予告編

  const radioEl = $('radio');
  const radio = createRadio(radioEl);
  const cinema = createCinema();
  radio.set = (id) => { const al = MEDIA.music()[trunk.deck.want]; return !!al && al.spotify === id; };
  {
    const tune = audio.music;
    const own = { preload: tune.preload, start: tune.start, stop: tune.stop };
    tune.preload = (i, al) => {
      if (!al || !al.spotify) { own.preload(i, al); return; }
      if ((radio.on || trunk.deck.play) && trunk.deck.want !== i) { trunk.deck.play = false; radio.stop(); }   // 次の一枚を選んだら、いまの曲は針を上げる
      radio.load(al.spotify);
    };
    tune.start = (i, al, frac, moved) => {
      if (!al || !al.spotify) { own.start(i, al, frac); return; }
      audio.sfx('needle');
      radio.start(al.spotify, frac, moved);
    };
    tune.stop = () => { if (radio.on) { radio.stop(); audio.sfx('lift', 0.1); } else own.stop(); };
    // 再生盤のほうで押しても、針がついてくる
    radio.onplay = () => {
      if (trunk.deck.want >= 0) trunk.deck.play = true;
    };
    radio.onfail = () => { if (focused && focused.userData.action.type === 'music') openCard(focused.userData.action); };
    radio.onpause = () => { trunk.deck.play = false; };
    radio.onend = () => trunk.deck.finish();   // 曲が終わったら盤は表紙へ帰る。radio.on が下りるので、BGM も戻る
  }
  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  const setClass = (el, name, v) => { if (el.classList.contains(name) !== v) el.classList.toggle(name, v); };
  // 本物のジャケット：棚を正面から見ているあいだ、表紙の上にぴったり置く
  const covers = createCovers(MEDIA.music(), (i) => { MEDIA.music()[i].blocked = true; trunk.deck.recs[i].draw(); });
  const toPx = (v, o) => { v.applyMatrix4(o.matrixWorld).project(camera); return [(v.x / 2 + 0.5) * W, (0.5 - v.y / 2) * H]; };
  function jackets(there) {
    if (trunk.isOpen()) {
      covers.load();
      if (trunk.opened() > 0.98) radio.warm(MEDIA.music().map((al) => al.spotify).filter(Boolean));
    }
    if (!there) { covers.update(null); return; }
    const { recs, S, R } = trunk.deck;
    const h = S / 2;
    const discs = recs.filter((r) => r.st === 'held' || (r.p > 0.26 && r.p < 1)).map((r) => {
      const c = toPx(p0.set(0, 0, 0), r.pose);
      const x = toPx(p0.set(R, 0, 0), r.pose);
      const z = toPx(p0.set(0, 0, R), r.pose);
      return [c[0], c[1], Math.hypot(x[0] - c[0], x[1] - c[1]), Math.max(1, Math.hypot(z[0] - c[0], z[1] - c[1]))];
    });
    covers.update(recs.map((r) => {
      const a = toPx(p0.set(-h, h, 0), r.face);
      const b = toPx(p0.set(h, h, 0), r.face);
      const c = toPx(p0.set(-h, -h, 0), r.face);
      const e = toPx(p0.set(h, -h, 0), r.face);
      const s = b[0] - a[0];
      const off = Math.max(Math.abs(b[1] - a[1]), Math.abs(c[0] - a[0]), Math.abs(e[0] - b[0]), Math.abs(c[1] - a[1] - s));
      return off < s * 0.02 ? [a[0] - 0.5, a[1] - 0.5, s + 1] : null;
    }), discs);
  }
  const roll = (f) => { trunk.deck.play = false; cinema.start(f.youtube, f.title); };
  trunk.cinema.go = () => { const f = trunk.cinema.film(); if (f) roll(f); };
  const eyeAt = new THREE.Vector3();
  let loudAt = -1e9;
  let whole = false;   // スクリーンが、どこも隠れずに見えている
  function screenQuad(c) {
    whole = false;
    if (trunk.opened() < 0.98) return null;
    c.screen.parent.worldToLocal(eyeAt.copy(camera.position));
    const seen = c.clear(eyeAt);
    if (seen < (cinema.rolling ? 0.45 : 0.55)) return null;   // 半分より隠れたら、止める
    const [w, h] = c.size;
    const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => toPx(p0.set((x * w) / 2, (y * h) / 2, 0), c.screen));
    const over = (k, max) => Math.max(0, Math.min(max, Math.max(...q.map((p) => p[k]))) - Math.max(0, Math.min(...q.map((p) => p[k])))) / (Math.max(...q.map((p) => p[k])) - Math.min(...q.map((p) => p[k])));
    const inside = over(0, W) * over(1, H);
    whole = seen === 1 && inside > 0.999;
    return inside * seen > (cinema.rolling ? 0.45 : 0.55) ? q : null;
  }
  function officials() {
    // 予告編：スクリーンの四隅に張り付けて映す。手前の物に隠れたり、画面の外へ出たりしたら、止めて待つ
    const c = trunk.cinema;
    const inFilm = mode === 'object' && ['film', 'booth', 'posters'].includes(focused.userData.action.type);
    if (inFilm) cinema.prep(c.first());
    const f = c.film();
    if (c.cue) { c.cue = false; if (f) roll(f); }
    if (cinema.on && (!f || f.youtube !== cinema.id || trunk.deck.play)) cinema.stop();
    c.live = cinema.on;
    if (cinema.on) {
      const q = screenQuad(c);
      cinema.place(q, whole && inFilm && !(grab && grab.on));   // 部屋で見ているときだけ前に出して、プレーヤーをじかに押せるようにする
      if (q) film.uniforms.uHole.value.set(Math.min(q[0][0], q[3][0]) / W - 0.004, 1 - Math.max(q[2][1], q[3][1]) / H - 0.004, Math.max(q[1][0], q[2][0]) / W + 0.004, 1 - Math.min(q[0][1], q[1][1]) / H + 0.004);
    }
    c.hole(cinema.showing);
    if (!cinema.showing) film.uniforms.uHole.value.set(2, 2, 2, 2);

    // 曲：盤を載せてから、細い再生盤を下に出す（載せる前に鳴らせるものは、置かない）
    const d = trunk.deck;
    const a = focused ? focused.userData.action : null;
    const dock = !!a && a.type === 'music';
    const al = MEDIA.music()[dock ? a.index : d.want];
    const show = !!al && !!al.spotify && !radio.failed && !cinema.on && (dock ? a.index === d.want : d.play && trunk.powered());
    setClass(radioEl, 'open', show && radio.ready);
    setClass(radioEl, 'up', cardOpen);
    jackets(dock);
    // 曲か予告編の音が出ているあいだだけ、BGM は黙る。頭出しなどの一瞬の途切れでは戻さない
    const now = performance.now();
    if (radio.on || cinema.loud) loudAt = now;
    audio.duck(now - loudAt < 350);
  }

  // ───────────────────────── 毎フレーム

  const unroot = new THREE.Matrix4();
  // 手で動かしているとき、視点やふたが動いているとき、触ってすぐのあいだは、なめらかに（毎秒 60 コマ）。
  // ただ漂っているだけなら 30 コマに落として、機械を休ませる
  let touched = 0;
  for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown', 'touchmove', 'resize']) addEventListener(ev, () => { touched = performance.now(); }, { capture: true, passive: true });
  const busy = () => t < 4 || trans > 0 || ptrs.size > 0 || Math.abs(orbit.vth) > 0.01 || trunk.moving() || performance.now() - touched < 2500;
  const clock = new THREE.Clock();
  const dirV = new THREE.Vector3();

  function advance(real) {
    const dt = Math.min(real, 0.05);
    t += dt;
    trans = Math.max(0, trans - dt);

    sky.update(t);
    trunk.update(t, dt);
    fill.intensity = 1.1 - 0.62 * clamp(trunk.opened(), 0, 1);   // 開けたら、手前からの光は引いて、部屋の灯りに任せる
    const room = focused ? focused.userData.action.type : '';
    audio.scene(trunk.opened(), ['film', 'booth', 'posters'].includes(room) ? (trunk.powered() ? 'film' : 'still') : room);

    // 手を離すと、少しだけ惰性で回って止まる。触らなければ動かない
    if (mode === 'overview' && !ptrs.size) {
      orbit.th += orbit.vth * dt;
      orbit.vth *= Math.exp(-dt * 3);
    }

    setGoal();
    const slow = t < 2.4 || trans > 0;
    const s = 1 - Math.exp(-dt * (slow ? (t < 2.4 ? 2.2 : 3.2) : 11));
    const dth = wrap(goal.th - cur.th);
    cur.th += dth * s;
    cur.ph += (goal.ph - cur.ph) * s;
    cur.r += (goal.r - cur.r) * s;
    if (Math.abs(camera.fov - fovGoal) > 0.01) { camera.fov += (fovGoal - camera.fov) * s; camera.updateProjectionMatrix(); }
    cur.tgt.lerp(goal.tgt, s);
    // 大きく回りこむあいだは少し離れて、角をかすめない
    const r = cur.r + (trans > 0 ? Math.min(Math.abs(dth), 1.5) * 1.5 : 0);
    camera.position.set(
      cur.tgt.x + r * Math.sin(cur.ph) * Math.sin(cur.th),
      cur.tgt.y + r * Math.cos(cur.ph),
      cur.tgt.z + r * Math.sin(cur.ph) * Math.cos(cur.th),
    );
    camera.lookAt(cur.tgt);
    if (dbgCam) { camera.position.copy(dbgCam.p); camera.lookAt(dbgCam.t); }
    camera.updateMatrixWorld();
    if (grab && grab.on && grab.h.userData.follow && trans > 0) {   // 視点が引いているあいだも、持っている物は指の下に
      ndc.set((ptr.x / W) * 2 - 1, -(ptr.y / H) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      grab.h.userData.grab.move(ray.ray);
    }
    film.uniforms.uT.value = t % 10;
    officials();

    // 目印
    if (ptr.moved && ptr.inside && !ptrs.size) {
      ptr.moved = false;
      const hv = pick(ptr.x, ptr.y);
      setHover(hv && hv.userData.pass ? null : hv);
      // 画面の中のボタン：指しているところを明るくする
      const ui = uiAt();
      if (hotUi && hotUi !== ui) { hotUi.move(null); canvas.style.cursor = hovered ? 'pointer' : 'grab'; }
      hotUi = ui;
      if (ui) canvas.style.cursor = ui.move(rawUv) ? 'pointer' : 'default';
    }
    // 影は間引いて描く。あいだのコマは、トランクの揺れのぶんだけ影をずらして合わせる
    const fresh = shadowN++ % (busy() ? SHADOW_EVERY : SHADOW_IDLE) === 0;
    trunk.root.updateMatrixWorld();
    if (fresh) renderer.shadowMap.needsUpdate = true;
    else {
      unroot.copy(trunk.root.matrixWorld).invert();
      for (const L of [moon, fill]) if (L.userData.base) L.shadow.matrix.multiplyMatrices(L.userData.base, unroot);
    }
    composer.render(dt);
    if (fresh) for (const L of [moon, fill]) (L.userData.base || (L.userData.base = new THREE.Matrix4())).multiplyMatrices(L.shadow.matrix, trunk.root.matrixWorld);
  }

  // 重い端末では解像度を下げる。裏に回って間引かれているコマ（250ms 超）は数えない
  let slowRuns = 0;
  let okN = 0;
  let slowN = 0;
  let last = performance.now();
  function govern() {
    const now = performance.now();
    const d = now - last;
    last = now;
    if (document.hidden || t < 5 || d > 250 || !busy()) return;
    okN++;
    if (d > (lite ? 40 : 28)) slowN++;     // 省電力で 30 コマに抑えられている端末を、遅いと取り違えない
    if (okN < 60) return;
    slowRuns = slowN / okN > 0.5 ? slowRuns + 1 : 0;
    okN = slowN = 0;
    if (slowRuns < 2 || dpr <= DPR_MIN) return;
    slowRuns = 0;
    dprCut += 0.2;
    resize();
  }
  let dbgCam = null;
  let frozen = false;   // 動作確認用：時間を手で進めるあいだ、自動では進めない
  let due = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    // 120 コマの画面でも 60 まで。画面の刻みとずれても落とさないよう、少しゆるめに見る
    const gap = busy() ? 1000 / 60 : 1000 / 30;
    if (now < due - 4) return;
    due = Math.max(due + gap, now + gap * 0.5);
    govern();
    const dt = Math.min(clock.getDelta(), 0.25);
    if (!frozen) advance(dt);
  }
  // 描き方の準備（シェーダーの組み立て）を、見せる前に済ませる
  await step('compile');
  setGoal();
  try {
    renderer.setRenderTarget(composer.renderTarget1);
    renderer.shadowMap.needsUpdate = true;
    const ready = renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    await Promise.race([ready, new Promise((r) => setTimeout(r, 6000))]);
  } catch (err) { console.warn(err); }
  await step('first');
  advance(0);
  clock.getDelta();
  last = performance.now();
  requestAnimationFrame(frame);

  // 動作確認用：?debug を付けると、時間を手で進めたり物を押したり、向きを決めたりできる
  if (location.search.includes('debug')) {
    window.__step = (sec) => { for (let i = 0; i < sec * 30; i++) advance(1 / 30); return { mode, t: +t.toFixed(1), th: +cur.th.toFixed(2) }; };
    window.__dbg = { camera, scene, renderer, composer, trunk, orbit, cur, moon, fill };
    // 好きな位置から見る（引数なしで元に戻す）
    const fov0 = camera.fov;
    window.__cam = (px, py, pz, tx, ty, tz, fov) => {
      dbgCam = px === undefined ? null : { p: new THREE.Vector3(px, py, pz), t: new THREE.Vector3(tx, ty, tz) };
      camera.fov = dbgCam && fov ? fov : fov0;
      camera.updateProjectionMatrix();
      advance(0);
      return 'ok';
    };
    window.__open = (v = true) => trunk.setOpen(v);
    window.__freeze = (v = true) => { frozen = v; };
    window.__time = (v) => { t = v; advance(0); return t; };
    window.__pick = (x, y) => { const h = pick(x, y); return { hit: h ? h.userData.action : null, raw: raw ? (raw.userData.action || 'wall') : null, mode, focused: focused ? focused.userData.action : null }; };
    window.__audio = audio;
    // 音の確認：効果音と曲を画面の外で組み立てて、大きさを測る
    window.__audioTest = async () => {
      const out = {};
      const stat = (b, from = 0) => {
        let peak = 0; let sum = 0; let n = 0;
        for (let c = 0; c < b.numberOfChannels; c++) {
          const d = b.getChannelData(c);
          for (let i = Math.floor(from * b.sampleRate); i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; sum += v * v; n++; }
        }
        return { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / n).toFixed(4) };
      };
      for (const name of Object.keys(FX)) {
        const oc = new OfflineAudioContext(1, 44100 * 5, 44100);
        FX[name][1](oc, oc.destination, 0.05);
        out[name] = stat(await oc.startRendering());
      }
      for (let i = 0; i < 4; i++) {
        const t0 = performance.now();
        const tune = await renderTune(i);
        const d = tune.buffer.getChannelData(0);
        const sr = tune.buffer.sampleRate;
        out[`tune${i}`] = { ...stat(tune.buffer, tune.from), sec: +(tune.to - tune.from).toFixed(2), ms: Math.round(performance.now() - t0), seam: +Math.abs(d[Math.floor(tune.from * sr)] - d[d.length - 1]).toFixed(3) };
      }
      return out;
    };
    window.__act = (type, index) => {
      if (type === 'back') toOverview();
      else act(trunk.find(type, index));
    };
    window.__orbit = (th, ph = orbit.ph, zoom = orbit.zoom) => { Object.assign(orbit, { th, ph, zoom, vth: 0 }); cur.th = th; cur.ph = ph; cur.r = fitR() * zoom; };
  }

  return { redraw() { trunk.redraw(); } };
}

// 読み込み中の画面：トランクが宇宙を飛んでくる。用意ができたら、右上へ飛び去る（形は index.html）。
// 動きは画面の側だけで続くので、ここからは進み具合を渡さない（途中で触ると、iPhone で後ろへ跳び戻る）
const marks = [];
const breath = () => new Promise((r) => { const id = setTimeout(r, 40); requestAnimationFrame(() => setTimeout(() => { clearTimeout(id); r(); })); });
async function step(name) {
  marks.push([name, Math.round(performance.now())]);
  await breath();
}

async function open() {
  // ステッカーや荷札の文字のために、トランクを作る前にフォントを待つ（空は、待つあいだに作る）。遅い回線では待ちきらずに進む
  const fonts = Promise.race([fontsReady, new Promise((r) => setTimeout(() => r(false), 2500))]);
  let inTime = true;
  let app = null;
  try {
    app = await start(async (name) => { if (name === 'trunk') inTime = await fonts; await step(name); });
  } catch (err) {
    console.warn('3D を表示できませんでした:', err);
    document.body.classList.add('no-3d');
  }
  marks.push(['shown', Math.round(performance.now())]);
  if (location.search.includes('debug')) window.__marks = marks;
  boot.classList.add('gone');
  // 回線が遅くてフォントが間に合わなかったときは、届いてから描き直す
  if (!inTime) fontsReady.then(() => app && app.redraw());
}
open();
