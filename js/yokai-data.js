// 妖怪ジェネレーターの選択肢データ。
// 選択肢を追加・変更するときは、基本的にこのファイルだけを編集します（CLAUDE.md 参照）。
// 各選択肢は ['画面に表示する日本語', 'プロンプトに使う英語'] の組です。
'use strict';

// 画風。造形コンセプトの選択肢の末尾に自動で追加されます。
// en は英語プロンプト、chat と detail は ChatGPT 用の指示文に使います。
const visualStyles = {
  '2Dアニメ': {
    en: '2D anime illustration, expressive linework, cel shading',
    chat: '2Dアニメ風のイラスト表現',
    detail: '線画、セル塗り、画面の色彩',
  },
  '3Dアニメ': {
    en: 'stylized 3D animated film render, sculpted forms, soft volumetric lighting',
    chat: '3Dアニメ風のCG表現',
    detail: '立体的な造形、CGの材質、ライティング',
  },
  'ぬいぐるみ素材': {
    en: 'handcrafted plush toy made of soft fabric, visible stitching, stuffed textile forms',
    chat: '布製のぬいぐるみ風の造形',
    detail: '布地の質感、縫い目、綿の入った柔らかな形状',
  },
};

// 動物・昆虫のモチーフ（A・B 共通）
const animalMotifs = [
  ['狼', 'wolf'],
  ['狐', 'fox'],
  ['牛', 'bull or cow'],
  ['トラ', 'tiger'],
  ['ライオン', 'lion'],
  ['ヒョウ', 'leopard'],
  ['ユキヒョウ', 'snow leopard'],
  ['クマ', 'bear'],
  ['イノシシ', 'wild boar'],
  ['シカ', 'deer'],
  ['ヘラジカ', 'moose'],
  ['バイソン', 'bison'],
  ['馬', 'horse'],
  ['サイ', 'rhinoceros'],
  ['ゾウ', 'elephant'],
  ['カバ', 'hippopotamus'],
  ['ゴリラ', 'gorilla'],
  ['ハイエナ', 'hyena'],
  ['センザンコウ', 'pangolin'],
  ['コウモリ', 'bat'],
  ['鴉', 'raven'],
  ['ワシ', 'eagle'],
  ['フクロウ', 'owl'],
  ['ヒクイドリ', 'cassowary'],
  ['ハシビロコウ', 'shoebill'],
  ['ワニ', 'crocodile'],
  ['コモドオオトカゲ', 'Komodo dragon'],
  ['ヘビ', 'snake'],
  ['カミツキガメ', 'snapping turtle'],
  ['ウーパールーパー', 'axolotl'],
  ['サメ', 'shark'],
  ['シュモクザメ', 'hammerhead shark'],
  ['クジラ', 'whale'],
  ['シャチ', 'orca'],
  ['マンタ', 'manta ray'],
  ['深海魚', 'deep-sea fish'],
  ['チョウチンアンコウ', 'deep-sea anglerfish'],
  ['魚群', 'school of fish'],
  ['クラゲ', 'jellyfish'],
  ['タコ', 'octopus'],
  ['ダイオウイカ', 'giant squid'],
  ['カニ', 'crab'],
  ['オウムガイ', 'nautilus'],
  ['蛾', 'moth'],
  ['カマキリ', 'praying mantis'],
  ['カブトムシ', 'rhinoceros beetle'],
  ['クワガタムシ', 'stag beetle'],
  ['トンボ', 'dragonfly'],
  ['セミ', 'cicada'],
  ['蜂', 'wasp'],
  ['ムカデ', 'centipede'],
  ['クモ', 'spider'],
  ['サソリ', 'scorpion'],
  ['微生物', 'microorganisms'],
];

// 特殊能力の3つ目は、「特殊能力の全身画像」で描く場面の英語です。
// 素材の項目。並び順は画面の並び順と、プロンプト組み立て時の番号（0〜6）に対応します。
// multiple: true の項目は複数選択になります（選択肢の日本語名に「、」は使えません）。
// 基本属性A と 基本属性B は、互いの選択肢も選べるよう画面側で自動的に統合されます。
const materialFields = [
  {
    label: '基本属性A',
    options: [
      ['能面', 'Noh theater mask'],
      ['人間', 'human'],
      ['老人', 'elderly human'],
      ['騎士', 'medieval knight in full plate armor'],
      ['天使', 'angel'],
      ['影', 'shadow'],
      ['古木', 'ancient tree'],
      ['菌類', 'fungus'],
      ['蔓植物', 'creeping vine'],
      ['岩石', 'rock'],
      ['雲', 'cloud'],
      ['雷', 'lightning'],
      ['機械', 'machine'],
      ['サイボーグ', 'cyborg'],
      ['歯車', 'gears'],
      ['自動販売機', 'vending machine'],
      ['信号機', 'traffic light'],
      ['踏切', 'railroad crossing'],
      ['公衆電話', 'public telephone'],
      ['街灯', 'street lamp'],
      ['鳥居', 'torii gate'],
      ['鏡', 'mirror'],
      ['傘', 'umbrella'],
      ['人形', 'doll'],
      ['時計', 'clock'],
      ['古いテレビ', 'vintage television'],
    ],
  },
  {
    label: '基本属性B',
    options: [
      ['孤独', 'loneliness'],
      ['恐怖', 'fear'],
      ['執念', 'obsession'],
      ['記憶', 'memory'],
      ['怒り', 'rage'],
      ['時間', 'time'],
      ['忘却', 'oblivion'],
      ['嫉妬', 'envy'],
      ['悲哀', 'grief'],
      ['罪悪感', 'guilt'],
      ['喪失', 'loss'],
      ['夢', 'dreams'],
      ['沈黙', 'silence'],
      ['欲望', 'desire'],
      ['無意識', 'the subconscious'],
      ['老い', 'aging'],
      ['虚無', 'emptiness'],
      ['祈り', 'prayer'],
      ['反復', 'repetition'],
      ['幻覚', 'hallucination'],
      ['郷愁', 'nostalgia'],
      ['拒絶', 'rejection'],
      ['絶望', 'despair'],
      ['境界', 'liminality'],
      ['電気', 'electricity'],
      ['磁力', 'magnetism'],
      ['重力', 'gravity'],
      ['霧', 'mist'],
      ['炎', 'fire'],
      ['水流', 'flowing water'],
      ['骨', 'bone'],
      ['錆', 'rust'],
      ['金属疲労', 'metal fatigue'],
      ['根', 'roots'],
      ['羽根', 'feathers'],
    ],
  },
  {
    label: '身体構造',
    options: [
      ['空洞', 'hollow body'],
      ['多関節', 'many articulated joints'],
      ['無数の眼', 'countless eyes'],
      ['左右非対称', 'asymmetrical anatomy'],
      ['浮遊する断片', 'floating body fragments'],
      ['環状骨格', 'ring-shaped skeleton'],
      ['逆関節', 'reverse-jointed limbs'],
      ['関節が蝶番', 'exposed hinges in place of every joint'],
      ['触手状の四肢', 'tentacle-like limbs'],
      ['多層外殻', 'layered exoskeleton'],
      ['分裂した胴体', 'segmented torso'],
      ['顔のない頭部', 'faceless head'],
      ['可変骨格', 'mutable skeleton'],
      ['極端に細長い体', 'extremely elongated body'],
      ['群体構造', 'colonial body plan'],
      ['内臓が発光する半透明体', 'translucent anatomy with glowing internal organs'],
      ['根のような脚', 'root-like legs'],
      ['折り畳み式の身体', 'folding body'],
      ['巨大な単眼', 'single enormous eye'],
      ['頭部と胴体の逆転', 'inverted head and torso'],
      ['空中に連なる輪', 'floating chain of rings'],
      ['大きな翼', 'enormous wings growing from the back'],
      [
        '属性に沿ったマント',
        'long flowing cape whose material, color and motifs match the nature of the creature itself',
      ],
    ],
  },
  {
    label: '材質・質感',
    multiple: true,
    options: [
      ['錆鉄', 'rusted iron'],
      ['陶器', 'ceramic'],
      ['腐木', 'rotting wood'],
      ['透明ガラス', 'clear glass'],
      ['黒曜石', 'obsidian'],
      ['乾燥した皮膚', 'desiccated skin'],
      ['湿った粘膜', 'wet membrane'],
      ['風化した石', 'weathered stone'],
      ['朽ちた布', 'decayed textile'],
      ['青銅', 'oxidized bronze'],
      ['氷晶', 'ice crystals'],
      ['苔', 'moss'],
      ['貝殻', 'seashell'],
      ['炭化した木', 'charred wood'],
      ['半透明樹脂', 'translucent resin'],
      ['液体金属', 'liquid metal'],
      ['古い和紙', 'aged washi paper'],
      ['油膜', 'iridescent oil film'],
      ['砂塵', 'compacted dust'],
      ['真珠層', 'nacre'],
      ['劣化したゴム', 'degraded rubber'],
      ['磨かれた骨', 'polished bone'],
      ['菌糸', 'mycelium'],
      ['ひび割れた岩', 'cracked rock'],
      ['溶岩', 'glowing molten lava'],
      ['溶解質', 'half-dissolved melting matter'],
    ],
  },
  {
    label: '特殊能力',
    options: [
      [
        '再生',
        'regeneration',
        'torn parts of its body knitting back together, with fresh tissue and material growing across the open gaps',
      ],
      [
        '擬態',
        'camouflage',
        'half of its body taking on the exact colors and texture of its surroundings while the other half stays plainly visible',
      ],
      [
        '時間停止',
        'time suspension',
        'dust, droplets and debris hanging frozen in midair around it while it alone is moving',
      ],
      [
        '記憶吸収',
        'memory absorption',
        'faint drifting images of faces and places being pulled into its body as thin glowing strands',
      ],
      [
        '透明化',
        'invisibility',
        'its body fading from solid to fully transparent across its length, with light bending along the vanishing outline',
      ],
      [
        '影の分離',
        'shadow separation',
        'its shadow peeling away and standing up beside it in a different pose',
      ],
      [
        '重力反転',
        'gravity inversion',
        'loose stones, dust and water around it falling upward while it stays firmly planted',
      ],
      [
        '音を奪う',
        'absorbing sound',
        'visible ripples in the air bending inward and dying out at its body, leaving a still, empty zone around it',
      ],
      [
        '物体の風化促進',
        'accelerated weathering',
        'objects within its reach cracking, rusting and crumbling to dust, worst where it touches them',
      ],
      [
        '夢への侵入',
        'dream intrusion',
        'its limbs passing through a rippling veil in the air into a hazy dreamlike scene on the other side',
      ],
      [
        '姿の複製',
        'self replication',
        'several identical copies of itself splitting off from its body, still partly joined to the original',
      ],
      [
        '空間の折り曲げ',
        'spatial distortion',
        'the space around it folding like paper, with straight lines bending and overlapping at sharp creases',
      ],
      [
        '幻影生成',
        'illusion projection',
        'translucent flickering phantoms streaming from its body and surrounding it',
      ],
      [
        '温度吸収',
        'heat absorption',
        'frost spreading outward from its feet as streams of heat haze are drawn into its glowing core',
      ],
      [
        '金属を操る',
        'metal manipulation',
        'metal scraps and bars floating, bending and wrapping around it at its command',
      ],
      [
        '植物を成長させる',
        'accelerated plant growth',
        'roots, vines and flowers bursting out and growing rapidly around it from every point it touches',
      ],
      [
        '磁力操作',
        'magnetic manipulation',
        'iron filings and metal fragments lining up in curved magnetic field lines around its body',
      ],
      [
        '身体の断片化',
        'body fragmentation',
        'its body separating into many floating pieces that still hold the shape of the whole',
      ],
      [
        '光の吸収',
        'light absorption',
        'surrounding light bending into its body and leaving a halo of deep darkness around it',
      ],
      [
        '過去の残像を映す',
        'projection of past events',
        'layered ghostly afterimages of past events playing in the air around it',
      ],
    ],
  },
  {
    label: '出現場所',
    options: [
      ['雪山', 'snow-covered mountain'],
      ['廃校', 'abandoned school'],
      ['地下鉄', 'deserted subway'],
      ['樹海', 'dense forest'],
      ['海底', 'sea floor'],
      ['廃工場', 'abandoned factory'],
      ['山村', 'remote mountain village'],
      ['神社', 'isolated Shinto shrine'],
      ['団地', 'old housing complex'],
      ['港', 'industrial harbor'],
      ['竹林', 'bamboo grove'],
      ['地下道', 'underground passage'],
      ['商店街', 'deserted shopping arcade'],
      ['水没した街', 'flooded town'],
      ['古い病院', 'abandoned hospital'],
      ['高架下', 'under a railway viaduct'],
      ['ダム', 'remote dam'],
      ['深夜の踏切', 'railroad crossing at night'],
      ['霧の田園', 'misty countryside'],
      ['洞窟', 'limestone cave'],
      ['廃墟の遊園地', 'abandoned amusement park'],
      ['屋上', 'urban rooftop'],
    ],
  },
  {
    label: '造形コンセプト',
    options: [
      ['超現実的', 'surreal photorealism'],
      ['生物学的リアル', 'biologically plausible creature design'],
      ['機械有機融合', 'biomechanical fusion'],
      ['民俗ホラー', 'Japanese folk horror'],
      ['異形の美', 'uncanny elegance'],
      ['実在生物の発見記録', 'cryptozoological documentation'],
      ['自然現象の具現化', 'embodied natural phenomenon'],
      ['都市伝説の目撃写真', 'urban legend eyewitness photography'],
      ['静謐な不気味さ', 'quiet uncanny atmosphere'],
      ['古代遺物の生命化', 'living ancient artifact'],
      ['巨大建造物の生命化', 'living monumental architecture'],
      ['極端なミニマリズム', 'extreme minimalist anatomy'],
      ['不穏な神聖さ', 'ominous sacred presence'],
      ['深海生物的進化', 'deep-sea evolutionary anatomy'],
      [
        'ロマネスク',
        'medieval Romanesque sculpture style, stylized solemn figure with bold carved ornament',
      ],
    ],
  },
];

// 特長的形状。体のつくり（身体構造）ではなく、体に取り入れる形そのものを選びます（複数選択）。
// ほかの項目にあるものは入れません（歯車は基本属性、輪は身体構造）。英語は「with distinctive …」に続く名詞です。
const shapeField = {
  label: '特長的形状',
  multiple: true,
  options: [
    ['球', 'spheres'],
    ['円', 'flat circular discs'],
    ['三角', 'triangles'],
    ['四角', 'squares'],
    ['多角形', 'faceted polygons'],
    ['針', 'long needles'],
    ['ばね', 'coil springs'],
    ['円柱', 'cylinders'],
    ['円錐', 'cones'],
    ['立方体', 'cubes'],
    ['ピラミッド形', 'pyramids'],
    ['渦巻き', 'flat spirals'],
    ['波形', 'wavy ridges'],
    ['格子', 'lattice grids'],
    ['星形', 'star shapes'],
    ['十字', 'cross shapes'],
  ],
};
// 特長的形状の割合。キーは index.html の #shapeRatio の value と一致させます。[日本語, 英語]
const shapeRatios = {
  10: ['約10%', 'as small accents on about 10% of the body'],
  30: ['約30%', 'covering about 30% of the body'],
  50: ['約50%', 'covering about half of the body'],
  70: ['約70%', 'dominating about 70% of the body'],
  90: ['約90%', 'forming almost the whole body, about 90%'],
};

// 「体の大きさ」の英語表記。index.html の #bodySize の選択肢と同じ順番に並べます（先頭は「指定なし」）。
const bodyScales = [
  '',
  'fingertip-sized, about 1–5 cm',
  'palm-sized, about 10–20 cm',
  'small, about 30–60 cm',
  'medium-sized, about 1 m',
  'human-sized, about 1.5–2 m',
  'large, about 3–5 m',
  'giant, about 10–30 m',
  'colossal, roughly 100 m or more',
];
// 「出現場所の背景」。キーは index.html の #background の value と一致させます。[日本語, 英語]
const backgrounds = {
  none: ['背景なし', 'isolated subject with no scenery or backdrop'],
  white: ['無地の白い背景', 'plain solid white background'],
  blue: ['無地の青い背景', 'plain solid blue background'],
  red: ['無地の赤い背景', 'plain solid red background'],
  yellow: ['無地の黄色い背景', 'plain solid yellow background'],
  black: ['無地の黒い背景', 'plain solid black background'],
};
// 廃止した構図。これを使った履歴を復元するときは「キャラクター設定シート」に置き換えます。
const retiredSheetShots = ['正面・側面の設定資料風', '背景なしのキャラクターシート'];

// 「キャラクター設定シート」ボタンで1枚に並べる絵。[日本語, 英語]
const sheetViews = {
  body: [
    ['全身・正面', 'full-body front view'],
    ['全身・横', 'full-body side profile view'],
    ['全身・背中', 'full-body back view'],
  ],
  face: [
    ['顔・正面', 'face front view'],
    ['顔・斜め前', 'face three-quarter view'],
    ['顔・横', 'face side profile view'],
  ],
  threat: ['顔・正面（威嚇の表情）', 'face front view with a threatening expression'],
};
// 設定シートの威嚇の表情（「威嚇の表情」が空欄のとき）。[日本語, 英語]
const sheetThreat = [
  '眉を下げ、目を見開いてにらみ、口を大きく開けて牙をむく',
  'brow pulled low, wide glaring eyes, upper lip peeled back, jaw open to bare teeth and fangs',
];
// 設定シートとは別に作る「特殊能力の全身画像」の縦横比。
const abilityRatio = '3:4';
// 設定シートの背景。キーは index.html の #sheetBackground の value と一致させます。[日本語, 英語]
const sheetBackgrounds = {
  studio: [
    '白いホリゾント（床と壁の境目がない白い背景）のスタジオ',
    'seamless white cyclorama studio with no visible seam between floor and wall, faint contact shadows',
  ],
  cellar: [
    '年季の入った何もない地下倉庫の一角',
    'the corner of an old weathered underground storage cellar, completely empty, aged stained bare walls and worn floor, the same corner behind every view',
  ],
  none: ['背景なし', 'isolated figures with no scenery, no floor and no backdrop'],
};
// 設定シートをオンにしたときの Midjourney 設定。横長にし、絵ごとのばらつきを抑えます。
const sheetMidjourney = { preset: '', ar: '16:9', chaos: '0', weird: '0' };

// 設定シートと矛盾するため、オンの間はグレー表示にして使わない項目。
const sheetConflicts = {
  fields: ['出現場所'], // 素材の項目名
  options: { 造形コンセプト: ['都市伝説の目撃写真'] }, // 項目の中の一部の選択肢
  settings: ['background', 'shot', 'tile', ...Object.keys(sheetMidjourney)], // index.html の入力欄の id
};

// 基本属性から「動物・昆虫」に移した選択肢。古い履歴を復元するときに移し替えます。
const movedToAnimals = ['微生物'];
// 廃止した動画モデル。これを使った履歴は、初期値のモデルで復元します。
const retiredTurnModels = ['midjourney'];
// Higgsfield用の動画「360°ターンアラウンド」。
const turnaround = {
  seconds: 10,
  ratio: '3:4',
  url: 'https://higgsfield.ai/ai/video',
  // 動画モデル。キーは index.html の #turnModel の value と一致させます。
  // resolutions は選べる画質、silent は画面で音声をオフにできるか（2026-12-29 に Higgsfield のモデル一覧で確認）。
  models: {
    happywan: { name: 'HappyWAN', resolutions: ['480p', '720p'], silent: true },
    seedance: { name: 'Seedance 2.0 Mini', resolutions: ['480p', '720p'], silent: true },
    muse: { name: 'Muse Video 2.0', resolutions: ['720p'], silent: false },
  },
  // 1周した後の威嚇の表情（「威嚇の表情」が空欄のとき）
  threat:
    'the brow drops hard and the eyes lock onto the lens in a wide unblinking glare, pupils tightening; the nostrils flare, the upper lip peels back and the jaw opens wide to bare teeth, fangs and gums; the skin around the nose and eyes creases, the neck tendons strain, the shoulders rise and the head pushes slightly toward the camera; it holds this menacing snarl, trembling with tension, until the last frame. If the creature lacks any of these features, show the same threat through its own anatomy',
};

// Midjourney のモデルごとに使えるパラメーター（公式ドキュメントの Version / Legacy Features / Raw / Weird に基づく）。
// キーは index.html の #model の value と一致させます。name は画面の表示名、flag は末尾に付けるバージョン指定。
// V9・niji 8 は 2026-12-29 に公式ドキュメントで確認（niji 8 は V8 系の対応表に準じる）。
const models = {
  6.1: { name: 'V6.1', flag: '--v 6.1', quality: ['0.5', '1', '2'], stop: true, raw: '--style raw' },
  7: { name: 'V7', flag: '--v 7', quality: ['1', '2', '4'], stop: false, raw: '--raw' },
  8.1: { name: 'V8.1', flag: '--v 8.1', quality: [], stop: false, raw: '--raw' },
  8.2: { name: 'V8.2', flag: '--v 8.2', quality: [], stop: false, raw: '--raw' },
  9: { name: 'V9', flag: '--v 9', quality: [], stop: false, raw: '--raw' },
  niji8: { name: 'niji 8', flag: '--niji 8', quality: [], stop: false, raw: '--raw' },
};
// Midjourney設定のプリセット。キーは index.html の #preset の value と一致させます。
const presets = {
  realistic: {
    ar: '4:5',
    stylize: '100',
    chaos: '5',
    weird: '0',
    quality: '2',
    styleRaw: true,
    no: 'text, logo',
  },
  unusual: { ar: '2:3', stylize: '350', chaos: '35', weird: '650', quality: '1', no: 'text, logo' },
  experimental: { ar: '16:9', stylize: '750', chaos: '80', weird: '1800', quality: '1' },
  guide: {
    ar: '3:2',
    stylize: '75',
    chaos: '0',
    weird: '0',
    quality: '2',
    styleRaw: true,
    no: 'text, logo',
  },
  standing: {
    ar: '9:16',
    stylize: '150',
    chaos: '5',
    weird: '0',
    quality: '1',
    styleRaw: true,
    no: 'text, logo',
    shot: '全身像・環境込み',
  },
};
// 各設定の「？」ボタンに表示する説明。キーは index.html の入力欄の id です。
const help = {
  model: '対応するパラメーターが変わります。例：V6.1ではStopを使えます。niji 8はアニメ・イラスト向けのモデルです。',
  preset:
    '用途に合わせて撮影・生成設定をまとめて変更します。例：図鑑用は演出とばらつきを抑えます。',
  ar: '画像の横と縦の比率です。例：全身立ち絵は9:16。',
  stylize: '作風の強さを0〜1000で調整します。例：75で控えめに。',
  chaos: '候補のばらつきを0〜100で調整します。例：5で構図をそろえやすくします。',
  weird: '奇抜さを0〜3000で調整します。例：650で異形を強調します。',
  quality: '生成に使う処理量を指定します。例：V6.1の2。V8.1・V8.2・V9・niji 8では設定できません。',
  seed: '生成の出発点を0〜4294967295の整数で指定します。例：42。Weirdは0または空欄にしてください。',
  stop: '生成を途中で止める割合です。例：V6.1の65で65%で停止します。',
  no: '画像から除外したいものをカンマで区切ります。例：text, logo, extra limbs。',
  styleRaw: 'モデルの自動演出を抑えます。例：写実写真風にしたいときはオン。',
  tile: '端がつながる繰り返し模様を作ります。例：和柄の背景素材ならオン。',
  background: '画像の背景を指定します。例：黒で無地の黒背景。出現場所は妖怪の設定に残ります。',
  sheetBackground: '設定シートの背景です。例：地下倉庫なら、すべての絵の後ろに同じ一角を描きます。',
  abilityImage:
    '特殊能力を使っている瞬間の全身画像の指示文を、設定シート用とは別の欄に出します。例：重力反転なら、周りの石や水が上へ落ちていく場面。',
  shapeUse:
    '球や針など、体に取り入れる目立つ形を加えます。例：「あり」で針を選ぶと、針の形が目立つ妖怪になります。',
  shapeRatio:
    '体のどのくらいを特長的形状にするかの目安です。例：10%はワンポイント、90%はほぼ全身。画像では多少ずれます。',
  turnaround:
    '設定シートの妖怪が回転台で1周する動画の指示文を、設定シート用とは別の欄に出します。例：「使用する」で3:4・10秒・音なしの動画。',
  turnModel: 'Higgsfieldで使う動画モデルです。例：Muse Video 2.0は720pだけに対応します。',
  turnResolution: '動画の画質です。例：試し撮りは480p、仕上げは720p。',
  turnThreat:
    '設定シートの威嚇の顔と、動画で1周した後の表情に使います。例：口を耳まで裂き、舌を垂らしてにらむ。空欄なら標準の威嚇を使います。',
  bodySize: '妖怪の実際の体格を指定します。例：手のひらサイズ（約10〜20 cm）。',
  detailLevel:
    '描写の精細さの目安です。例：8K相当の細部描写。画像のピクセル数は生成サービス側で調整してください。',
  shot: '被写体の見せ方を指定します。例：目撃写真なら「遠景・目撃写真風」。',
};
