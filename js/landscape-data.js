// 空間ロケハン（背景プロンプトジェネレーター）の選択肢データ。
// 選択肢を追加・変更するときは、基本的にこのファイルだけを編集します（CLAUDE.md 参照）。
'use strict';

// 「仕上がり」と「パレット」は分類ごとにまとめて書きます。各分類は [分類名, 選択肢の一覧] で、
// 画面ではプルダウンの中に分類名の見出しが付きます（下の fields ではつなげた一覧として使います）。
// 仕上がりの分類: 写真 / 絵画 / イラスト・手描き / 版画・印刷。パレットの分類: 多色 / 特色・差し色 / 単色。
// 「写真」の分類に入れた仕上がりは、自動的に写真向けの指定（下の photoText）が付きます。
const styleGroups = [
  [
    '写真',
    [
      [
        '写実的',
        'photorealistic, true-to-life materials and natural light falloff',
        '光と素材の質感を写真のように写実的に',
      ],
      [
        'スーパーリアル',
        'ultra-detailed high-resolution photograph, crisp micro-textures and accurate reflections',
        '表面の質感や微細な反射まで精密に写した高精細な写真',
      ],
      [
        'スーパークリア',
        'exceptional clarity and crisp contours within the plane of focus',
        'ピント面の輪郭と質感を澄んだ描写で鮮明に仕上げる',
      ],
      [
        'ローキー',
        'low-key lighting, predominantly dark tones and restrained highlights',
        '暗部を画面の主体とし、ハイライトを小さく抑えるローキー',
      ],
      [
        '硬調モノクロ',
        'hard-contrast black-and-white, deep blacks and bright whites with few midtones',
        '中間調を絞り、深い黒と明るい白を際立たせる硬調モノクロ',
        'mono',
      ],
    ],
  ],
  [
    '絵画',
    [
      ['油絵', 'oil painting, layered pigment and visible brushwork', '重ねた絵具と筆の跡が見える油絵'],
      ['絵画的', 'painterly shapes and expressive brushwork', '筆致と色面を活かした絵画的表現'],
      ['水彩画', 'watercolor, translucent washes and paper grain', '透明なにじみと紙目が見える水彩画'],
      ['日本画', 'Japanese painting, mineral pigment texture on paper', '岩絵具の粒子感と和紙の質感を活かした日本画'],
      [
        '点描',
        'pointillism, countless small dabs of pure color placed side by side that blend optically from a distance',
        '純色の細かな点を並べ、離れて見ると色が混ざり合う点描',
      ],
    ],
  ],
  [
    'イラスト・手描き',
    [
      ['アニメ風', 'anime background art, clean shapes and painted shadows', '形の整理と塗り分けを活かしたアニメ背景'],
      [
        'アメリカンコミック風',
        'American comic-book background with bold ink contours and graphic shadow shapes',
        '太いインク線とくっきりした影で描くアメリカンコミック風',
      ],
      ['POPアート', 'pop art, bold outlines and flat graphic shapes', '輪郭と平らな色面を強調したPOPアート'],
      [
        '幼児絵',
        'young child\'s crayon drawing on paper, wobbly naive outlines, simplified shapes, uneven coloring that strays outside the lines',
        '幼い子どもがクレヨンで描いたような、たどたどしい線と素朴な形、はみ出した塗りの幼児絵',
      ],
      [
        '黒板アート',
        'chalkboard art drawn with colored chalk on a dark green blackboard, dusty chalk strokes and finger-smudged blending',
        '深緑の黒板にカラーチョークで描き、粉っぽい線と指でこすったぼかしを残す黒板アート',
      ],
    ],
  ],
  [
    '版画・印刷',
    [
      ['木版画風', 'woodcut, carved marks and visible ink grain', '彫り跡とインクの粒子が見える木版画風'],
      ['銅版画風', 'etching, finely crosshatched lines and plate tone', '細い交差線と版面の濃淡を活かした銅版画風'],
      [
        'リソグラフ',
        'risograph print with grainy ink, porous paper and slight registration drift',
        'ざらついたインクと紙目、わずかな見当ズレがあるリソグラフ',
      ],
      [
        '活版印刷',
        'letterpress print with debossed ink impressions on thick paper',
        '厚い紙にインクの押し跡を残す活版印刷',
      ],
      [
        'シルクスクリーン',
        'silkscreen print with opaque ink and clean flat color areas',
        '不透明なインクを重ね、すっきりした色面を作るシルクスクリーン',
      ],
      [
        '簡易印刷風',
        'two-pass print texture, halftone dots and slight misregistration',
        '網点とわずかな版ズレのある簡易印刷風',
      ],
      [
        '4色版ズレ',
        'four-color CMYK process print with slightly misregistered plates and colored edge offsets',
        'CMYKの4版をわずかにずらし、輪郭に色版のズレを残す',
        'cmyk',
      ],
      [
        'ダブルトーン',
        'duotone print with two inks layered across highlights and shadows',
        '明部と暗部に2色のインクを重ねるダブルトーン',
        'duotone',
      ],
      [
        '粗いハーフトーン',
        'coarse halftone screen with large dots of varying size that define tonal values',
        '粗い網点の大きさで明暗を作るハーフトーン',
      ],
      ['ドット', 'regular dot pattern with clearly separated individual dots', '独立した粒が見える均一なドット模様'],
    ],
  ],
];

const paletteGroups = [
  [
    '多色',
    [
      ['自然な色', 'natural material colors', '素材本来の色を活かす', '#95aba0', '#41483e'],
      ['パステル', 'pale pastel colors', '淡いパステルカラーを重ねる', '#c6b2cf', '#718a84'],
      ['くすみ色', 'muted greens, brick reds and grays', 'くすんだ緑、レンガ色、グレー', '#a38b72', '#565a4f'],
    ],
  ],
  [
    '特色・差し色',
    [
      [
        'ビビッドな特色風',
        'fluorescent magenta and deep navy spot colors on paper',
        '蛍光ピンクと濃紺の特色風。紙の地色を余白に活かす',
        '#ee509c',
        '#23264e',
      ],
      [
        '朱赤の特色風',
        'vivid vermilion spot color on warm paper',
        '朱赤の特色風。暖かい紙色を残す',
        '#ed664f',
        '#78584e',
      ],
      [
        '差し色１色',
        'muted grayscale with a single vivid amber accent',
        'グレーを基調に、鮮やかな琥珀色を一部だけ使う',
        '#daaa52',
        '#505555',
      ],
    ],
  ],
  [
    '単色',
    [
      ['白黒', 'black-and-white monochrome', '白黒のモノトーン', '#cbcaca', '#323232'],
      ['セピア', 'sepia monochrome', '暖かいセピア単色', '#c2a67a', '#514132'],
      ['青灰色', 'blue-gray monochrome', '冷たい青灰色の単色', '#9baec6', '#3e4b59'],
    ],
  ],
];

// 場所の分類。分類名が空のものは見出しなしで並びます。
// 建造物を足すときは landscape-place-data.js（範囲・グレード）と landscape-prop-data.js（味付けの候補）にも書きます。
const placeGroups = [
  [
    '',
    [
      ['指定なし', ''],
    ],
  ],
  [
    '建造物',
    [
      ['映画館', 'cinema'],
      ['駅', 'railway station'],
      ['ホテル', 'hotel'],
      ['旅館', 'traditional Japanese ryokan inn'],
      ['団地', 'housing estate'],
      ['洋館', 'Western-style mansion'],
      ['工場', 'factory'],
      ['温室', 'glasshouse'],
      ['図書館', 'library'],
      ['学校', 'school grounds and buildings'],
      ['病院', 'hospital'],
      ['スタジオ', 'studio'],
      ['ライブ会場', 'live music venue with a stage and audience area'],
      ['神社・寺', 'Japanese shrine or temple'],
      ['銭湯', 'Japanese public bathhouse'],
    ],
  ],
  [
    'お店・市場',
    [
      ['喫茶店', 'coffee shop'],
      ['食堂・酒場', 'eatery and tavern'],
      ['百貨店', 'department store'],
      ['商店街', 'shopping street'],
      ['高架下の市場', 'market beneath an elevated road'],
    ],
  ],
  [
    '街・交通',
    [
      ['港', 'harbor'],
      ['地下通路', 'underground passage'],
      ['広場', 'public square'],
      ['都会', 'urban cityscape with dense buildings and busy streets'],
      ['交差点', 'street intersection with several converging roads'],
      ['橋の上', 'on top of a bridge, looking along its deck and railings'],
      ['橋の下', 'underneath a bridge, its underside and supports overhead'],
    ],
  ],
  [
    '倉庫・工事現場',
    [
      ['地下倉庫（オープン）', 'bare, desolate open-plan underground storage hall with rows of concrete pillars'],
      ['地下倉庫（個室）', 'small bare underground storage room enclosed by concrete walls and a heavy steel door'],
      ['建設中の高層階（鉄骨むき出し）', 'upper floor of a high-rise under construction, exposed steel beams and open sides high above the city'],
      ['建設中のフロア（窓だけ）', 'empty unfinished floor of a high-rise, bare concrete with nothing but window openings'],
      ['採石場', 'stone quarry with terraced rock faces and gravel tracks'],
    ],
  ],
  [
    '海・水辺',
    [
      ['海岸', 'coastal landscape'],
      ['遠浅の海', 'shallow sea stretching far out over a gently sloping seabed'],
      ['大海原', 'vast open ocean stretching to the horizon'],
      ['無人島', 'uninhabited island'],
      ['崖（海）', 'sheer sea cliff above crashing waves'],
    ],
  ],
  [
    '山・森',
    [
      ['山岳', 'mountain landscape'],
      ['崖（山）', 'sheer mountain cliff face'],
      ['滝', 'waterfall plunging into a rocky pool'],
      ['森', 'forest of tall trees'],
      ['密林', 'dense tropical jungle'],
    ],
  ],
  [
    '田園・公園',
    [
      ['田園風景', 'rural landscape of cultivated fields and farm lanes'],
      ['田舎', 'rural settlement with scattered homes and small roads'],
      ['公園', 'public park with paths, lawns and trees'],
    ],
  ],
  [
    '車内',
    [
      ['車内（車）', 'view from inside a car, with seats and windows'],
      ['車内（電車）', 'interior of a train carriage, with seats and windows'],
      ['車内（バス）', 'interior of a bus, with rows of seats and windows'],
    ],
  ],
];

// カメラアングル（高さと上下の向き）。分類は「水平／見下ろす／見上げる／傾ける」です。
const angleGroups = [
  [
    '水平',
    [
      ['目線の高さ・水平', 'eye-level viewpoint, level camera', '立った人の目線の高さから水平に見る'],
      ['腰の高さ・水平', 'waist-height viewpoint, level camera, visible foreground surface', '腰の高さから水平に見て、足元の面を広く入れる'],
      ['地面すれすれ・水平', 'ground-level viewpoint, level camera, foreground surface enlarged', '地面すれすれから水平に見て、手前の地表を大きく見せる'],
    ],
  ],
  [
    '見下ろす',
    [
      ['目線から少し見下ろす（俯角15°）', 'eye-level viewpoint, camera tilted about 15 degrees downward', '目線の高さから、15度ほど下に向けて見る'],
      ['２階・屋上から（俯角30°）', 'elevated viewpoint from rooftop height, camera tilted about 30 degrees downward', '２階や屋上の高さから、30度ほど見下ろす'],
      ['低空ドローン（俯角45°）', 'low-altitude drone, camera tilted about 45 degrees downward, upper surfaces and facades visible', '屋根より少し上から45度ほど見下ろし、上面と側面を両方見せる'],
      ['高空ドローン（俯角60°）', 'high-altitude drone, camera tilted about 60 degrees downward, surrounding terrain visible', '高空から60度ほど見下ろし、周囲の地形との関係まで見せる'],
      ['真上から俯瞰（90°）', 'straight-down overhead view, plan-like layout', '真上から見下ろし、屋根や道などの配置を平面的に見せる'],
    ],
  ],
  [
    '見上げる',
    [
      ['目線から少し見上げる（仰角15°）', 'eye-level viewpoint, camera tilted about 15 degrees upward', '目線の高さから、15度ほど上に向けて見る'],
      ['地面すれすれから見上げる（仰角30°）', 'ground-level low angle, camera tilted about 30 degrees upward', '地面すれすれから、30度ほど見上げる'],
      ['大きく見上げる（仰角45°）', 'low angle, camera tilted about 45 degrees upward, towering forms', '低い位置から45度ほど見上げ、そびえる形を強調する'],
      ['真下から仰視（90°）', 'camera aimed directly upward, overhead structures dominate', '真下から真上を向き、頭上の構造を画面いっぱいに入れる'],
    ],
  ],
  [
    '傾ける',
    [['ダッチアングル', 'eye-level Dutch angle, horizon tilted about 15 degrees', '目線の高さで、水平線を15度ほど傾ける']],
  ],
];

// 光源の種類（分類つき）。4番目は年代の条件で、まるっと生成で使います。
const lightGroups = [
  ['', [['指定なし', '', '']]],
  [
    '自然の光',
    [
      ['太陽の光', 'natural sunlight as the main light source', '太陽の光を主な光源にする'],
      ['木漏れ日', 'dappled sunlight filtering through leaves', '葉の間から木漏れ日がこぼれる'],
      ['差し込む光の筋', 'shafts of light streaming in through openings', '開口部から光の筋が差し込む'],
      ['月明かり', 'cool moonlight', '青白い月明かりで照らす'],
      ['焚き火', 'warm flickering campfire light', '焚き火の揺らめく暖かい光で照らす'],
    ],
  ],
  [
    '炎・ランプ',
    [
      ['ろうそく', 'warm candlelight', 'ろうそくの暖かい光で照らす'],
      ['オイルランプ', 'glowing oil lamps', 'オイルランプの柔らかな光で照らす'],
      ['ガス灯', 'soft greenish gaslight', 'ガス灯のやや緑がかった光で照らす', 'e2-3'],
    ],
  ],
  [
    '電灯',
    [
      ['裸電球', 'warm tungsten light from bare bulbs', '裸電球の暖かい光で照らす', 'e3-'],
      ['蛍光灯', 'cold, slightly greenish fluorescent tube lighting', '蛍光灯の冷たく少し緑がかった光で照らす', 'e4-'],
      ['ナトリウム灯', 'orange sodium-vapor street lighting', 'オレンジ色のナトリウム灯で照らす', 'e4-7'],
      ['LED（白）', 'crisp cool-white LED lighting', '白く澄んだLEDの光で照らす', 'e7-'],
      ['間接照明', 'soft indirect lighting bouncing off walls and ceiling', '壁や天井に反射させた柔らかい間接照明で照らす', 'e4-'],
      ['懐中電灯', 'narrow flashlight beam cutting through darkness', '懐中電灯の細い光が暗がりを照らす', 'e3-'],
      ['スポットライト', 'dramatic spotlight beam', '舞台のようなスポットライトを当てる', 'e3-'],
    ],
  ],
  [
    '色のある光',
    [
      ['ネオン', 'colorful neon glow', 'カラフルなネオンの光で照らす', 'e3-'],
      ['看板・画面の光', 'glow from illuminated signs and screens', '看板や画面の光がぼんやり照らす', 'e6-'],
      ['赤い非常灯', 'dim red emergency lighting', '薄暗い赤い非常灯で照らす', 'e4-'],
      ['ブラックライト', 'ultraviolet black light glow', 'ブラックライトの紫色の光で照らす', 'e5-'],
      ['車のヘッドライト', 'headlight beams sweeping across the scene', '車のヘッドライトの光が差す', 'e3-'],
    ],
  ],
];

// 分類つきの項目と分類の一覧。画面でプルダウンに見出しを付けるのに使います。
const optionGroups = { place: placeGroups, angle: angleGroups, lsource: lightGroups, style: styleGroups, palette: paletteGroups };

// 各項目は [画面の見出し, 表示するパネル, 選択肢の一覧] です。
// 選択肢の先頭が初期値です。各選択肢は [日本語の表示名, 英語プロンプト, 日本語の説明, ...補足] の並びです。
// パネルは landscape/index.html の id（frame / setting / finish / color / camera / layout）と対応します。
const fields = {
  era: [
    '年代',
    'setting',
    [
      ['1970年代', '1970s'],
      ['古代', 'ancient era'],
      ['中世', 'medieval era'],
      ['19世紀', '19th century'],
      ['1920年代', '1920s'],
      ['1950年代', '1950s'],
      ['1990年代', '1990s'],
      ['現代', 'present day'],
      ['近未来', 'near future'],
      ['遠未来', 'distant future'],
      ['年代不明', 'ambiguous era'],
    ],
  ],
  region: [
    'エリア',
    'setting',
    [
      ['指定なし', ''],
      ['ヨーロッパ', 'Europe'],
      ['日本', 'Japan'],
      ['東アジア', 'East Asia'],
      ['東南アジア', 'Southeast Asia'],
      ['南アジア', 'South Asia'],
      ['中央アジア', 'Central Asia'],
      ['中東', 'Middle East'],
      ['アフリカ', 'Africa'],
      ['北米', 'North America'],
      ['中南米', 'Latin America'],
      ['オセアニア', 'Oceania'],
      ['極地', 'polar region'],
      ['架空地域', 'imaginary region'],
    ],
  ],
  place: ['場所', 'setting', placeGroups.flatMap(([, options]) => options)],
  grade: [
    'グレード',
    'setting',
    [
      ['指定なし', ''],
      ['高級', '1'],
      ['標準', '2'],
      ['質素', '3'],
    ],
  ],
  // 「見せる範囲」と「具体的な場所」の中身は、選んだ場所に合わせて landscape-place-data.js から入れ替わります。
  view: ['見せる範囲', 'setting', [['指定なし', '']]],
  area: ['具体的な場所', 'setting', [['指定なし', '']]],
  // 空間の状態はチェックボックスで複数選べます（何も選ばなければ指定なし）。
  condition: [
    '空間の状態',
    'setting',
    [
      [
        '廃墟',
        'abandoned ruins, peeling paint and eroded surfaces',
        '風化した素材や剥がれた塗装に廃墟の時間の経過が見える',
      ],
      ['整った空間', 'intact well-kept setting', '素材と輪郭がすっきり見える整った空間'],
      ['無人', 'vacant, signs of recent use', '使われた痕跡が残る無人の空間'],
      ['老朽化', 'weathered and worn, visible traces of repairs', '修繕の跡と表面の傷みが見える'],
      [
        '水没',
        'partially submerged, still water reflecting the surroundings',
        '浅く水没し、水面に周囲が映る',
      ],
      ['植物に覆われた', 'overgrown with vegetation', '隙間から植物が伸び、周囲を覆う'],
      [
        '壮大',
        'grand monumental scale, sweeping sense of vastness',
        '見上げるほどのスケールで、壮大な広がりがある',
      ],
      [
        '炎上',
        'engulfed in flames, billowing smoke and glowing embers',
        '炎が燃え上がり、立ちのぼる煙と火の粉が舞う',
      ],
      [
        '雲海',
        'above a sea of clouds, rolling cloud layers filling the distance',
        '眼下に雲海が広がり、遠景を雲の層が埋める',
      ],
      [
        '緊張感',
        'tense charged stillness, stark shadows and a sense of imminent change',
        '張りつめた静けさと鋭い影に、何かが起こりそうな緊張感がある',
      ],
    ],
  ],
  time: [
    '時間帯',
    'setting',
    [
      ['指定なし', '', ''],
      ['夕方', 'late afternoon', '夕方の光が落ちる'],
      ['明け方', 'dawn', '明け方の薄明かりが広がる'],
      ['朝', 'morning', '朝の光が差す'],
      ['昼', 'midday', '昼の光がまわる'],
      ['薄暮', 'blue hour', '薄暮の青みが広がる'],
      ['深夜', 'deep night, available practical lighting', '深夜のわずかな光が残る'],
    ],
  ],
  weather: [
    '天候',
    'setting',
    [
      ['指定なし', '', ''],
      ['雨上がり', 'after the rain, wet surfaces', '雨上がりの濡れた面に光が反射する'],
      ['晴れ', 'clear skies', '澄んだ空の下に広がる'],
      ['曇り', 'overcast sky', '曇天の均一な光に包まれる'],
      ['霧', 'low drifting mist', '低く漂う霧が奥行きを分ける'],
      ['降雪', 'light snowfall', '細かい雪が舞う'],
      ['雨', 'rain, ripples on exposed surfaces', '雨が当たる場所に波紋が広がる'],
    ],
  ],
  season: [
    '季節',
    'setting',
    [
      ['指定なし', '', ''],
      ['春', 'spring', '春の景色'],
      ['夏', 'summer', '夏の景色'],
      ['秋', 'autumn', '秋の景色'],
      ['冬', 'winter', '冬の景色'],
    ],
  ],
  nature: [
    '自然要素',
    'setting',
    [
      ['指定なし', '', ''],
      ['海', 'ocean with an open horizon', '水平線まで広がる海を入れる'],
      ['山', 'mountain ridges', '山の稜線を入れる'],
      ['雪山', 'snow-covered mountains', '雪に覆われた山を入れる'],
      ['川', 'river winding through the landscape', '風景の中を流れる川を入れる'],
      ['滝', 'waterfall cascading over rock', '岩肌を流れ落ちる滝を入れる'],
    ],
  ],
  extras: [
    'エキストラ人数',
    'setting',
    [
      ['なし（0人）', 'no people', '人物は描かない'],
      ['1人', 'one background extra', '背景にエキストラを1人入れる'],
      ['2人', 'two background extras', '背景にエキストラを2人入れる'],
      ['3〜5人', 'three to five background extras', '背景にエキストラを3〜5人入れる'],
      ['6〜10人', 'six to ten background extras', '背景にエキストラを6〜10人入れる'],
      ['11〜30人', 'eleven to thirty background extras', '背景にエキストラを11〜30人入れる'],
      [
        '大勢（31人以上）',
        'a crowd of at least thirty-one background extras',
        '背景に31人以上のエキストラを入れる',
      ],
    ],
  ],
  style: ['仕上がり', 'finish', styleGroups.flatMap(([, options]) => options)],
  palette: ['パレット', 'color', paletteGroups.flatMap(([, options]) => options)],
  contrast: [
    'コントラスト',
    'color',
    [
      ['標準', 'balanced tonal contrast', '明暗差は標準'],
      ['柔らかい', 'soft tonal transitions, gentle contrast', '明暗をなだらかにつなぎ、柔らかく'],
      [
        '強め',
        'strong contrast, defined shadows and highlights',
        '影とハイライトをくっきり分け、コントラストを強く',
      ],
    ],
  ],
  detail: [
    '描き込み',
    'finish',
    [
      ['標準', 'selectively detailed', '見せ場に描き込みを集める'],
      ['少なめ', 'simplified forms, large quiet areas', '形を単純にし、余白を広く取る'],
      ['細密', 'fine detail across surfaces and surroundings', '素材と周辺の細部まで描き込む'],
    ],
  ],
  lens: [
    'レンズ',
    'camera',
    [
      [
        '24–28mm 広角',
        '24–28mm wide angle, broad foreground and visible surroundings',
        '24〜28mm相当の広角で、手前と周囲の環境を広く見せる',
      ],
      [
        '14–16mm 超広角',
        '14–16mm ultra wide, expansive foreground and exaggerated near-to-far scale',
        '14〜16mm相当の超広角で、手前を広く取り、遠近差を強調する',
      ],
      [
        '35mm 準広角',
        '35mm moderate wide angle, context with restrained perspective',
        '35mm相当で、遠近の誇張を抑えながら場所の広がりを見せる',
      ],
      [
        '50mm 標準',
        '50mm normal lens, natural perspective and concentrated framing',
        '50mm相当で、自然な遠近感と整理された画角にする',
      ],
      [
        '85–135mm 中望遠',
        '85–135mm telephoto framing from farther away, layered distant planes',
        '85〜135mm相当で、離れた地点から前後の物を重ねて見せる',
      ],
      [
        '魚眼',
        'fisheye with pronounced curved lines near frame edges',
        '魚眼で、画面の端に近い直線を大きく湾曲させる',
      ],
      [
        'シフトレンズ',
        'shift lens, corrected geometry and straight verticals where visible',
        'シフトレンズで、画面に現れる建物の垂直線を整える',
      ],
    ],
  ],
  // カメラの高さと向き（上下の角度）をまとめた項目。中身は上の angleGroups にあります。
  angle: ['カメラアングル', 'camera', angleGroups.flatMap(([, options]) => options)],
  // 主役（建物や場所、静物のモチーフ）を、どの方向から見るか。
  facing: [
    '見る方向',
    'camera',
    [
      ['指定なし', '', ''],
      ['正面', 'straight-on front view of the main subject', '主役を正面から見る'],
      ['斜め前', 'three-quarter front view of the main subject, about 45 degrees off its front', '主役を斜め前（正面から45度ほど）から見る'],
      ['横', 'side view of the main subject, seen in profile', '主役を真横から見る'],
      ['斜め後ろ', 'three-quarter rear view of the main subject', '主役を斜め後ろから見る'],
      ['背面', 'rear view of the main subject, seen from behind', '主役を背面（後ろ側）から見る'],
    ],
  ],
  focus: [
    'ピント',
    'camera',
    [
      ['全体にピント', 'deep focus throughout', '手前から奥までくっきり見せる'],
      ['手前をぼかす', 'soft foreground, sharp midground', '手前をぼかして中景にピントを合わせる'],
      [
        '奥をぼかす',
        'sharp foreground, soft distant background',
        '手前にピントを合わせて奥をぼかす',
      ],
      [
        'ティルト',
        'tilted plane of focus, a narrow oblique band stays sharp with selective blur on both sides',
        'ピント面を傾け、斜めに通る帯だけを鮮明にして、その両側をぼかす',
      ],
      [
        'パンフォーカス',
        'pan focus, everything from the nearest foreground to the far distance tack sharp, small aperture',
        'パンフォーカスで、すぐ手前から遠景までをすべて鮮明に写す',
      ],
      [
        'ソフトフォーカス',
        'soft focus lens effect, gentle glow blooming around highlights while shapes stay recognizable',
        'ソフトフォーカスで、形は保ったままハイライトににじむような柔らかい光をまとわせる',
      ],
    ],
  ],
  effect: [
    'レンズ効果',
    'camera',
    [
      ['なし', '', ''],
      [
        '横に伸びるフレア',
        'subtle horizontal lens flare from luminous highlights',
        '明るい光源から横に細いフレアを伸ばす',
      ],
      [
        '周辺の色にじみ',
        'subtle color fringing near frame edges',
        '周辺にわずかな色にじみを入れる',
      ],
      ['周辺減光', 'subtle vignette', '四隅をわずかに暗くする'],
    ],
  ],
  light: [
    '光の方向',
    'camera',
    [
      ['左から', 'light from frame left', '光は画面左から'],
      ['右から', 'light from frame right', '光は画面右から'],
      ['逆光', 'backlight', '奥から逆光を当てる'],
      ['上から', 'overhead light', '光は上から'],
      ['拡散光', 'soft diffuse lighting', '全体を柔らかな拡散光で照らす'],
    ],
  ],
  // 光源の種類。分類は lightGroups にあります。光の方向と組み合わせて使います。
  lsource: ['光源', 'camera', lightGroups.flatMap(([, options]) => options)],
  use: [
    '用途',
    'layout',
    [
      ['背景単体', 'standalone background scene', '背景単体の作品として構成する'],
      ['人物合成', 'background plate for adding a person', '人物を後から合成するための背景'],
      ['商品合成', 'background plate for product compositing', '商品を後から合成するための背景'],
      ['文字入れ', 'background for a title overlay', '文字を後から重ねるための背景'],
    ],
  ],
  space: [
    '余白の位置',
    'layout',
    [
      ['指定なし', '', '', ''],
      ['左', 'on the left', '左', 'left'],
      ['右', 'on the right', '右', 'right'],
      ['中央', 'in the center', '中央', 'center'],
      ['上', 'at the top', '上', 'top'],
      ['下', 'at the bottom', '下', 'bottom'],
    ],
  ],
  ratio: [
    '画面比率',
    'frame',
    [
      ['横長 16:9', '16:9'],
      ['縦長 9:16', '9:16'],
      ['正方形 1:1', '1:1'],
      ['横長 4:3', '4:3'],
      ['縦長 3:4', '3:4'],
    ],
  ],
  resolution: [
    '目標サイズ',
    'frame',
    [
      ['4K', '3840'],
      ['8K', '7680'],
    ],
  ],
};
const themes = [
  ['静謐', 'quiet atmosphere and still forms', '静けさが伝わる落ち着いた空間'],
  [
    '退廃的',
    'decadent atmosphere, faded ornament and traces of former splendor',
    '色褪せた装飾とかつての華やかさが残る',
  ],
  [
    'サイバーパンク',
    'cyberpunk retrofit, exposed electronics and luminous signage',
    '既存の建物や地形に露出した電子機器や発光看板が加わる',
  ],
  [
    '異空間',
    'surreal spatial discontinuities, structures connect at impossible angles',
    '通路や建築がありえない角度でつながる',
  ],
  [
    '夢のような',
    'dreamlike haze and soft spatial transitions',
    '霞と柔らかな境界が夢のように広がる',
  ],
  [
    '不穏',
    'unsettling stillness, looming shapes in the distance',
    '遠くに迫る形と不穏な静けさがある',
  ],
];

// 写真として仕上げる「仕上がり」の表示名（仕上がりの「写真」の分類から作ります）。これらを選ぶと、ロケハン写真としての指定を加え、
// 絵画やCGに寄らないようにします（Midjourney では --style raw と --no を付けます）。
const photoStyles = styleGroups.find(([group]) => group === '写真')[1].map(([name]) => name);
const photoText = {
  lead: 'location scouting photograph',
  en: 'shot on a full-frame digital camera, realistic exposure and dynamic range, natural color grading, subtle sensor grain',
  no: 'painting, illustration, brushstrokes, drawing, CGI, 3D render',
  ja: 'ロケハンで実際に撮影した写真として仕上げてください。フルサイズのデジタルカメラで撮ったような自然な露出と色、わずかな粒状感にし、絵画・イラスト・CGのような質感は避けてください。',
};

// 「用途」ごとに確保する余白の文言 [英語, 日本語]。
const spaceText = [
  ['quiet negative space', '細部を抑えた余白'],
  [
    'unobstructed space with visible floor for a full-body figure',
    '全身の人物を配置できる、足元まで見える余白',
  ],
  [
    'clear stable surface and uncluttered surroundings for a product',
    '商品を置ける安定した面とすっきりした余白',
  ],
  [
    'uncluttered low-detail space for legible title placement',
    'タイトルを読みやすく載せられる、細部を抑えた余白',
  ],
];
