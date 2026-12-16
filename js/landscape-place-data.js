// 空間ロケハンの建造物データ（外観・エントランス・内観、グレード）。
// landscape-data.js の「場所」と同じ日本語名をキーにします。ここにある場所だけ、画面に「グレード」「見せる範囲」「具体的な場所」が出ます。
//
// 「条件」は空白区切りの短い記号です（このファイルと landscape-prop-data.js で共通）。書かなければ制限なし。
//   e3-     年代が 3 以降   e-3 は 3 以前、e2-5 は 2〜5
//           0古代 1中世 2=19世紀 3=1920年代 4=1950年代 5=1970年代 6=1990年代 7現代 8近未来 9遠未来
//   r日本|東アジア   そのエリアだけ      s春|夏   その季節だけ
//   g1      高級だけ   g12 は高級と標準、g23 は標準と質素（1高級 2標準 3質素）
//   in / out   屋内だけ / 屋外だけ（味付け用）
//   tight 狭い裏方の場所（グレードの素材や広さを付けない）   hall 屋内寄りの入口（屋内の味付けも使える）
//   indoor 屋内の場所（建造物以外）   semi 屋内と屋外の中間（建造物以外）
//   nowin 窓がない   open 外気に開いた場所   atrium 上階から見下ろせる吹き抜け（具体的な場所用）
'use strict';

const viewText = {
  外観: ['exterior of', '外観'],
  エントランス: ['entrance of', 'エントランス'],
  内観: ['interior of', '内観'],
};

// まるっと生成で、年代とエリアに合う場所を選ぶための条件。polar は極地でも選べる場所。
const placeRules = {
  指定なし: 'polar',
  映画館: 'e3-',
  駅: 'e2-',
  商店街: 'e2-',
  港: 'polar',
  高架下の市場: 'e4-',
  ホテル: 'e2-',
  団地: 'e4-',
  工場: 'e2-',
  温室: 'e2-',
  地下通路: 'e3-',
  海岸: 'polar',
  山岳: 'polar',
  図書館: 'e1-',
  スタジオ: 'e3-',
  都会: 'e3-',
  交差点: 'e3-',
  学校: 'e2-',
  '車内（車）': 'e3-',
  '車内（電車）': 'e2-',
  '車内（バス）': 'e3-',
  ライブ会場: 'e4-',
  喫茶店: 'e3-',
  '食堂・酒場': 'e1-',
  百貨店: 'e2-',
  旅館: 'e2- r日本',
  銭湯: 'e2- r日本',
  病院: 'e2-',
  '神社・寺': 'e1- r日本',
  洋館: 'e2-',
  橋の上: 'e1-',
  橋の下: 'e1-',
  '地下倉庫（オープン）': 'e3- indoor nowin',
  '地下倉庫（個室）': 'e3- indoor nowin',
  '建設中の高層階（鉄骨むき出し）': 'e4- semi',
  '建設中のフロア（窓だけ）': 'e4- indoor',
  採石場: 'e2-',
  遠浅の海: '',
  大海原: 'polar',
  無人島: '',
  '崖（海）': 'polar',
  '崖（山）': 'polar',
  滝: '',
  森: '',
  密林: 'r東南アジア|南アジア|アフリカ|中南米|オセアニア',
  公園: 'e2-',
};

// noun: 範囲を選んだときの英語名。
// grades: 高級・標準・質素の順に [日本語名, 英語名, 日本語の素材, 英語の素材]。
// views: 範囲ごとの [日本語名, 英語, 条件]。
const buildings = {
  映画館: {
    noun: 'cinema',
    grades: [
      ['宮殿風の大劇場', 'palatial grand movie palace', '金箔の漆喰装飾と深紅のベルベット', 'gilded plasterwork and deep red velvet'],
      ['街の映画館', 'neighborhood cinema', '塗装壁と布張りの椅子', 'painted walls and fabric seats'],
      ['場末の小さな映画小屋', 'tiny backstreet picture house', '板壁と不揃いの木の椅子', 'plank walls and mismatched wooden seats'],
    ],
    views: {
      外観: [
        ['正面の大庇', 'street facade with a broad marquee canopy'],
        ['裏通り側', 'rear alley side with a fire escape and service door'],
      ],
      エントランス: [
        ['切符売り場', 'ticket booth beside the entrance'],
        ['ガラス扉', 'row of glass entrance doors with blank poster frames'],
      ],
      内観: [
        ['ロビー', 'cinema lobby with a carpeted floor'],
        ['売店', 'concession counter in the lobby', 'nowin'],
        ['客席', 'auditorium with rows of seats facing a blank screen', 'nowin'],
        ['映写室', 'cramped projection booth with a film projector', 'nowin tight'],
      ],
    },
  },
  駅: {
    noun: 'railway station',
    grades: [
      ['大理石の中央駅', 'monumental central railway station', '大理石の柱とガラスの大屋根', 'marble columns and a great glass roof'],
      ['地方都市の駅', 'provincial railway station', 'タイル張りの床と塗装した鉄骨', 'tiled floors and painted steel'],
      ['木造の小さな駅', 'tiny wooden rural railway station', '素朴な板壁と木のベンチ', 'plain plank walls and a wooden bench'],
    ],
    views: {
      外観: [
        ['駅舎の正面', 'front of the station building'],
        ['線路側', 'trackside view of the station building and rails'],
      ],
      エントランス: [
        ['改札口', 'ticket gate at the station entrance'],
        ['駅前の車寄せ', 'forecourt and canopy in front of the station', 'g12'],
      ],
      内観: [
        ['待合室', 'waiting room with benches'],
        ['コンコース', 'station concourse beneath a high roof', 'g12 atrium'],
        ['ホーム', 'railway platform beside the tracks', 'open'],
        ['駅長室', "stationmaster's office with a desk and wall clock"],
      ],
    },
  },
  ホテル: {
    noun: 'hotel',
    grades: [
      ['格式ある大ホテル', 'distinguished grand hotel', '大理石と彫刻を施した木の羽目板', 'marble floors and carved wood paneling'],
      ['ビジネスホテル', 'ordinary mid-range hotel', 'タイルの床と塗装壁、揃いの椅子', 'tiled floors, painted walls and matching upholstered chairs'],
      ['安宿', 'humble budget inn', 'むき出しの板床と不揃いの椅子', 'bare floorboards and mismatched chairs'],
    ],
    views: {
      外観: [
        ['正面', 'front facade with rows of windows'],
        ['中庭側', 'courtyard side with overlooking windows'],
        ['屋上', 'hotel rooftop with parapets and water tank'],
      ],
      エントランス: [
        ['回転扉', 'revolving door at the entrance', 'e3- g12'],
        ['木の大扉', 'heavy wooden double doors'],
        ['車寄せ', 'porte-cochere with a covered driveway', 'g12'],
      ],
      内観: [
        ['ロビー', 'hotel lobby with seating', 'atrium'],
        ['フロント', 'reception desk with a wall of room keys'],
        ['客室', 'guest room with a bed and a window'],
        ['廊下', 'long corridor of guest room doors', 'nowin'],
        ['ラウンジ', 'hotel lounge with low tables', 'g12'],
        ['大階段', 'sweeping grand staircase', 'g1 atrium'],
      ],
    },
  },
  団地: {
    outer: true,
    noun: 'housing estate block',
    grades: [
      ['高級集合住宅', 'upscale apartment complex', '石張りの壁と手入れされた植栽', 'stone cladding and landscaped planting'],
      ['一般的な団地', 'ordinary housing estate block', '塗装コンクリートと鉄の手すり', 'painted concrete and steel railings'],
      ['狭く簡素な住棟', 'cramped bare-bones housing block', '打ち放しのモルタルとトタン', 'raw mortar and corrugated metal'],
    ],
    views: {
      外観: [
        ['棟の正面', 'front of the residential block'],
        ['ベランダ側', 'balcony side with rows of railings and laundry poles'],
        ['給水塔', 'water tower rising beside the blocks'],
      ],
      エントランス: [
        ['階段口', 'stairwell entrance at ground level'],
        ['集合ポスト', 'wall of communal mailboxes at the entrance'],
      ],
      内観: [
        ['階段室', 'concrete stairwell with small windows'],
        ['廊下', 'shared access corridor with apartment doors'],
        ['台所', 'compact apartment kitchen', 'tight'],
        ['和室', 'small tatami room with sliding doors', 'r日本'],
        ['居間', 'modest apartment living room'],
        ['集会所', 'community meeting room with folding chairs'],
      ],
    },
  },
  工場: {
    noun: 'factory',
    grades: [
      ['意匠を凝らした大工場', 'architecturally ambitious landmark factory', '装飾レンガと大きな鉄窓', 'decorative brickwork and vast steel-framed windows'],
      ['一般的な工場', 'ordinary factory', '塗装鉄骨とコンクリート床', 'painted steel frames and concrete floors'],
      ['家族経営の町工場', 'tiny family-run workshop factory', 'トタン壁と油の染みた木床', 'corrugated metal walls and oil-stained wooden floors'],
    ],
    views: {
      外観: [
        ['煙突と屋根', 'chimney and sawtooth roofline'],
        ['搬入口側', 'loading bay side with large shutters'],
      ],
      エントランス: [
        ['正門', 'main factory gate', 'g12'],
        ['守衛所', 'gatehouse beside the entrance', 'g12'],
        ['引き戸の入口', 'heavy sliding workshop door'],
      ],
      内観: [
        ['作業場', 'workshop floor with rows of machines', 'atrium'],
        ['機械室', 'machine room packed with pipes and gauges', 'nowin tight'],
        ['倉庫', 'storeroom with stacked crates'],
        ['事務所', 'small factory office with desks'],
        ['食堂', "workers' canteen with long tables", 'g12'],
      ],
    },
  },
  温室: {
    outer: true,
    noun: 'glasshouse',
    grades: [
      ['宮殿の大温室', 'palace conservatory', '鋳鉄の装飾と曲面ガラス', 'ornamental cast iron and curved glass'],
      ['植物園の温室', 'botanical garden glasshouse', '塗装鉄骨と砂利の通路', 'painted steel and gravel paths'],
      ['農家の小さな温室', 'small farm greenhouse', '木枠と継ぎはぎのガラス', 'timber frames and patched glass panes'],
    ],
    views: {
      外観: [
        ['ガラスの全景', 'full view of the glass structure'],
        ['ドーム屋根', 'glass dome roof against the sky', 'g12'],
      ],
      エントランス: [
        ['鉄枠の扉', 'iron-framed glass doors', 'g12'],
        ['木枠の扉', 'simple timber-framed glass door', 'g23'],
        ['前室', 'small glazed vestibule', 'g12 hall'],
      ],
      内観: [
        ['中央通路', 'central path between planting beds'],
        ['池', 'indoor pond beneath the glass roof', 'g12'],
        ['育苗室', 'propagation room with trays of seedlings'],
        ['空中回廊', 'iron gallery walkway above the plants', 'g12 atrium'],
      ],
    },
  },
  図書館: {
    noun: 'library',
    grades: [
      ['列柱と天井画の大図書館', 'magnificent historic library', '彫刻入りのオーク書架と天井画', 'carved oak bookcases and a painted ceiling'],
      ['市立図書館', 'municipal library', '揃いの木製書架とリノリウム床', 'uniform wooden shelving and plain flooring'],
      ['一室だけの図書室', 'modest one-room library', '手作りの棚と板床', 'homemade shelves and bare floorboards'],
    ],
    views: {
      外観: [
        ['正面', 'front facade of the library'],
        ['庭側', 'garden side with tall reading-room windows', 'g12'],
      ],
      エントランス: [
        ['大扉', 'tall double doors', 'g12'],
        ['石段', 'stone steps leading to the door'],
      ],
      内観: [
        ['閲覧室', 'reading room with long tables'],
        ['書庫', 'narrow book stacks', 'nowin tight'],
        ['受付', 'librarian desk with card drawers'],
        ['らせん階段', 'spiral staircase between book galleries', 'g12 atrium'],
      ],
    },
  },
  スタジオ: {
    noun: 'production studio',
    grades: [
      ['大型の映画スタジオ', 'major film studio', '巨大な防音壁と本格的な照明設備', 'vast soundproof walls and professional rigging'],
      ['貸しスタジオ', 'ordinary rental studio', '白い塗装壁と平らな床', 'white painted walls and a smooth floor'],
      ['倉庫を改装した一室', 'makeshift studio in a converted storeroom', 'むき出しのレンガと継ぎはぎの布', 'bare brick and patched cloth'],
    ],
    views: {
      外観: [
        ['倉庫風の外壁', 'warehouse-like outer wall'],
        ['搬入口', 'loading door for scenery'],
      ],
      エントランス: [
        ['受付', 'small reception at the entrance', 'g12'],
        ['防音扉', 'heavy soundproof door'],
      ],
      内観: [
        ['撮影室', 'shooting space with a seamless backdrop', 'nowin'],
        ['控室', 'dressing room with a lit mirror', 'nowin'],
        ['調整室', 'control room with a mixing desk', 'nowin g12'],
        ['小道具庫', 'prop storage room with crowded shelves', 'nowin'],
      ],
    },
  },
  学校: {
    noun: 'school building',
    grades: [
      ['石造りの名門校', 'prestigious stone-built academy', '石のアーチと濃い色の木の羽目板', 'stone arches and dark wood paneling'],
      ['一般的な校舎', 'ordinary school building', '塗装コンクリートと木製の机', 'painted concrete and wooden desks'],
      ['木造の分校', 'tiny wooden village school', '素朴な板壁ときしむ板床', 'plain plank walls and creaking floorboards'],
    ],
    views: {
      外観: [
        ['校舎の正面', 'front of the school building'],
        ['校庭側', 'schoolyard side of the building'],
        ['渡り廊下', 'covered walkway between school buildings', 'g12'],
      ],
      エントランス: [
        ['校門', 'school gate'],
        ['昇降口', 'school entrance hall with shoe lockers', 'r日本|東アジア e4- hall'],
        ['玄関扉', 'school front doors and steps'],
      ],
      内観: [
        ['教室', 'classroom with rows of desks and a blank blackboard'],
        ['廊下', 'school corridor lined with windows'],
        ['音楽室', 'music room with a piano', 'g12'],
        ['理科室', 'science laboratory with glassware and benches', 'g12'],
        ['体育館', 'school gymnasium with a wooden floor', 'e3- g12 atrium'],
      ],
    },
  },
  ライブ会場: {
    noun: 'live music venue',
    grades: [
      ['豪華なコンサートホール', 'lavish concert hall', '曲線の木質パネルと上質な客席', 'sculpted timber panels and plush seating'],
      ['中規模ホール', 'mid-sized music hall', '黒い塗装壁と可動式の座席', 'black painted walls and movable seating'],
      ['地下の小さなライブハウス', 'tiny basement music club', 'むき出しの配管と傷だらけの床', 'exposed pipes and a scuffed floor'],
    ],
    views: {
      外観: [
        ['正面', 'front of the venue'],
        ['楽屋口側', 'stage door side in a back alley'],
      ],
      エントランス: [
        ['入場口', 'audience entrance with a small box office'],
        ['地下への階段', 'steep stairs leading down to the venue', 'g23'],
      ],
      内観: [
        ['客席', 'audience area facing the stage', 'nowin'],
        ['ステージ上', 'on the stage looking out to the empty hall', 'nowin'],
        ['舞台袖', 'backstage wing with ropes and cables', 'nowin'],
        ['楽屋', 'dressing room with mirrors', 'nowin'],
        ['バーカウンター', 'bar counter at the back of the venue', 'nowin'],
      ],
    },
  },
  商店街: {
    outer: true,
    noun: 'shopping street',
    grades: [
      ['ガラス屋根の高級アーケード', 'luxurious glass-roofed shopping arcade', 'モザイク床と真鍮枠の飾り窓', 'mosaic floors and brass-framed shop windows'],
      ['地元の商店街', 'ordinary local shopping street', '日除けとタイルの店先', 'awnings and tiled shopfronts'],
      ['路地の小店の並び', 'humble alley of tiny shops', '板戸とトタン屋根', 'plank shutters and corrugated roofs'],
    ],
    views: {
      外観: [
        ['通りの全景', 'full view along the shopping street'],
        ['路地裏', 'back alley behind the shops'],
      ],
      エントランス: [
        ['通りの入口', 'gateway at the head of the shopping street'],
        ['店先', 'threshold of a small shopfront'],
      ],
      内観: [
        ['アーケード内', 'covered arcade passage', 'g12 atrium'],
        ['喫茶店の店内', 'inside a small coffee shop on the street', 'e3-'],
        ['駄菓子屋の店内', 'inside a tiny penny-candy shop', 'r日本 e3- g23'],
        ['八百屋の店内', 'inside a greengrocer with crates of produce'],
        ['雑貨店の店内', 'inside a general store with packed shelves'],
      ],
    },
  },
  高架下の市場: {
    outer: true,
    noun: 'market beneath an elevated road',
    grades: [
      ['改装された食の市場', 'stylishly renovated food market beneath an elevated road', '磨かれた木のカウンターと真鍮の照明', 'fine timber counters and brass fixtures'],
      ['一般的な高架下の市場', 'ordinary market beneath an elevated road', 'コンクリート柱と簡素な売り台', 'concrete pillars and plain stalls'],
      ['露店が並ぶ市場', 'makeshift street-stall market beneath an elevated road', 'ビニール幕と廃材の台', 'plastic sheeting and salvaged-wood counters'],
    ],
    views: {
      外観: [['高架と屋台の全景', 'full view of the overpass and the stalls beneath it']],
      エントランス: [['市場の入口', 'entrance to the market between concrete pillars']],
      内観: [
        ['屋台の通路', 'narrow aisle between market stalls', 'nowin'],
        ['食堂の店内', 'inside a small eatery under the overpass', 'nowin'],
        ['仕込み場', 'cramped food preparation area', 'nowin tight'],
      ],
    },
  },
  地下通路: {
    outer: true,
    noun: 'underground passage',
    grades: [
      ['装飾タイルの大通路', 'grand decorated underground passage', '艶のある装飾タイルとアーチ天井', 'glazed ornamental tiles and vaulted ceilings'],
      ['駅の連絡通路', 'ordinary underground connecting passage', '白いタイルと手すり', 'white tiles and steel handrails'],
      ['配管が見える細い通路', 'narrow utilitarian underground passage', '打ち放しのコンクリートと露出配管', 'raw concrete and exposed pipes'],
    ],
    views: {
      エントランス: [['地上の階段口', 'street-level stairway leading underground']],
      内観: [
        ['通路', 'long straight underground corridor', 'nowin'],
        ['分岐点', 'underground junction where passages split', 'nowin'],
        ['地下の売店', 'small kiosk in the underground passage', 'nowin'],
      ],
    },
  },
  港: {
    outer: true,
    noun: 'harbor',
    grades: [
      ['豪華客船の桟橋', 'elegant ocean-liner terminal harbor', '石張りの岸壁と優美な待合棟', 'stone-faced quays and a graceful terminal'],
      ['貨物港', 'ordinary cargo harbor', 'コンクリート岸壁と鉄の倉庫', 'concrete quays and steel warehouses'],
      ['小さな漁港', 'small humble fishing harbor', '木の桟橋とトタンの小屋', 'wooden jetties and corrugated sheds'],
    ],
    views: {
      外観: [
        ['倉庫街', 'row of harbor warehouses'],
        ['桟橋', 'pier extending over the water'],
      ],
      エントランス: [['倉庫の大扉', 'massive warehouse doors at the quay']],
      内観: [
        ['倉庫内', 'inside a harbor warehouse with stacked cargo'],
        ['待合所', 'passenger waiting room overlooking the harbor'],
        ['魚市場', 'covered fish market hall', 'open'],
      ],
    },
  },
  喫茶店: {
    noun: 'coffee shop',
    grades: [
      ['重厚な純喫茶', 'opulent old-style coffee house', '濃い色の銘木とベルベットの椅子', 'dark hardwood and velvet chairs'],
      ['街の喫茶店', 'neighborhood coffee shop', '合板のテーブルと布張りの椅子', 'simple laminate tables and upholstered chairs'],
      ['数席だけの小さな喫茶店', 'tiny coffee shop with only a few seats', '古材のカウンターと丸椅子', 'salvaged-wood counter and plain stools'],
    ],
    views: {
      外観: [
        ['通り側', 'street side of the coffee shop'],
        ['窓辺', 'coffee shop window seen from the street'],
      ],
      エントランス: [
        ['木の扉', 'wooden door with a small glass pane'],
        ['食品見本棚', 'display case of food replicas by the door', 'r日本 g12'],
      ],
      内観: [
        ['カウンター', 'coffee counter with stools'],
        ['ボックス席', 'booth seating by the window', 'g12'],
        ['厨房', 'compact coffee shop kitchen', 'nowin tight'],
      ],
    },
  },
  '食堂・酒場': {
    noun: 'eatery and tavern',
    grades: [
      ['格式ある料理店', 'exclusive fine restaurant', '銘木の卓と上質な布', 'fine hardwood tables and quality linens'],
      ['大衆食堂', 'ordinary popular eatery', '丈夫な木の卓と揃いの椅子', 'sturdy wooden tables and matching chairs'],
      ['小さな立ち飲み屋', 'tiny standing-only tavern', '酒樽の卓と土間', 'barrel tables and a packed-earth floor'],
    ],
    views: {
      外観: [
        ['店先', 'front of the eatery'],
        ['路地側', 'alley side of the eatery with a kitchen vent'],
      ],
      エントランス: [
        ['暖簾', 'doorway with a plain cloth noren curtain', 'r日本'],
        ['引き戸', 'wooden sliding door', 'r日本|東アジア'],
        ['木の扉', 'weathered wooden tavern door', 'g23'],
        ['玄関口', 'welcoming lamplit doorway'],
      ],
      内観: [
        ['カウンター', 'serving counter facing the kitchen'],
        ['座敷', 'raised tatami dining area with low tables', 'r日本 g12'],
        ['食卓席', 'dining area with tables', 'g12'],
        ['厨房', 'busy kitchen with hanging pots', 'tight'],
      ],
    },
  },
  百貨店: {
    noun: 'department store',
    grades: [
      ['吹き抜けの老舗百貨店', 'grand historic department store', '大理石の柱と真鍮の手すり', 'marble columns and brass railings'],
      ['地方の百貨店', 'provincial department store', 'タイル床と標準的な陳列棚', 'tiled floors and standard display counters'],
      ['小さなよろず屋', 'small humble general store', '木箱の陳列と板床', 'crate displays and bare floorboards'],
    ],
    views: {
      外観: [
        ['正面', 'front facade of the store'],
        ['ショーウィンドウ', 'display windows along the street'],
      ],
      エントランス: [
        ['大扉', 'imposing main doors', 'g12'],
        ['風除室', 'glazed entrance vestibule', 'g12 e3- hall'],
        ['開け放した店口', 'open shopfront with goods at the door', 'g3'],
      ],
      内観: [
        ['吹き抜け', 'multi-storey atrium ringed by galleries', 'g1 atrium'],
        ['売場', 'sales floor with display counters'],
        ['階段', 'wide staircase between sales floors', 'g12'],
        ['屋上遊園', 'rooftop amusement area with small rides', 'r日本 e3-7 g12 open'],
      ],
    },
  },
  旅館: {
    noun: 'traditional Japanese ryokan inn',
    grades: [
      ['庭園付きの老舗旅館', 'prestigious old ryokan inn with a garden', '銘木の柱と漆塗りの建具', 'rare timber pillars and lacquered fittings'],
      ['温泉街の旅館', 'ordinary hot-spring ryokan inn', '畳と障子、漆喰の壁', 'tatami, paper screens and plaster walls'],
      ['素朴な湯治宿', 'humble rustic lodging inn', '煤けた梁と素朴な板床', 'smoke-darkened beams and plain floorboards'],
    ],
    views: {
      外観: [
        ['木造の正面', 'wooden front of the inn'],
        ['庭側', 'garden side of the inn', 'g12'],
      ],
      エントランス: [
        ['玄関', 'inn entrance with a stone threshold'],
        ['上がり框', 'raised wooden entry step with slippers', 'hall'],
      ],
      内観: [
        ['帳場', 'old reception counter'],
        ['客室', 'tatami guest room with a low table'],
        ['縁側', 'wooden veranda open to the outside', 'open'],
        ['大広間', 'large tatami banquet hall', 'g12'],
      ],
    },
  },
  銭湯: {
    noun: 'Japanese public bathhouse',
    grades: [
      ['宮造りの大浴場', 'temple-roofed grand Japanese bathhouse', '格天井と色鮮やかなタイル', 'coffered ceilings and vivid tilework'],
      ['街の銭湯', 'neighborhood Japanese bathhouse', '白いタイルと木のロッカー', 'white tiles and wooden lockers'],
      ['小さな共同浴場', 'tiny communal Japanese bathhouse', '石の湯船と板壁', 'a stone tub and plank walls'],
    ],
    views: {
      外観: [
        ['正面', 'front of the bathhouse'],
        ['煙突側', 'rear side with a tall chimney', 'g12'],
      ],
      エントランス: [
        ['下足場', 'entry area with wooden shoe lockers', 'hall'],
        ['暖簾', 'doorway with plain cloth noren curtains'],
      ],
      内観: [
        ['番台', 'raised attendant booth', 'g12'],
        ['脱衣所', 'empty changing room with baskets and a scale'],
        ['浴室', 'empty tiled bathing hall with steaming tubs'],
      ],
    },
  },
  病院: {
    noun: 'hospital',
    grades: [
      ['ホテルのような私立病院', 'luxurious private hospital', '石の床と温かな木の壁', 'stone floors and warm wood walls'],
      ['総合病院', 'ordinary general hospital', '白い塗装壁と樹脂の床', 'white painted walls and smooth flooring'],
      ['村の診療所', 'modest village clinic', '板張りの壁と古い木の長椅子', 'plank walls and an old wooden bench'],
    ],
    views: {
      外観: [
        ['正面', 'front of the hospital'],
        ['中庭側', 'courtyard side with rows of ward windows', 'g12'],
      ],
      エントランス: [
        ['車寄せ', 'covered drop-off at the entrance', 'g12'],
        ['玄関', 'front doors of the hospital'],
      ],
      内観: [
        ['受付', 'reception counter'],
        ['待合室', 'waiting room with benches'],
        ['病室', 'patient room with an empty bed by the window'],
        ['廊下', 'long hospital corridor'],
        ['手術室', 'empty operating room beneath a surgical lamp', 'nowin g12 e3-'],
      ],
    },
  },
  '神社・寺': {
    outer: true,
    noun: 'Japanese shrine or temple',
    grades: [
      ['極彩色の大社寺', 'magnificent major Japanese shrine or temple', '極彩色の彫刻と金箔', 'vividly painted carvings and gold leaf'],
      ['町の社寺', 'local Japanese shrine or temple', '白木の柱と瓦屋根', 'plain timber pillars and a tiled roof'],
      ['小さな祠', 'tiny wayside Japanese shrine', '苔むした石と素朴な板屋根', 'mossy stone and a simple board roof'],
    ],
    views: {
      外観: [
        ['境内', 'sacred precinct grounds'],
        ['参道', 'stone approach path lined with trees'],
      ],
      エントランス: [
        ['鳥居', 'torii gate at the entrance'],
        ['山門', 'wooden temple gate', 'g12'],
      ],
      内観: [
        ['拝殿', 'shrine worship hall', 'g12'],
        ['本堂', 'temple main hall with an altar', 'g12'],
        ['回廊', 'roofed wooden corridor around the courtyard', 'g12 open'],
        ['お堂の中', 'dim single-room hall with a small altar', 'g3 nowin tight'],
      ],
    },
  },
  洋館: {
    noun: 'Western-style mansion',
    grades: [
      ['貴族の大邸宅', 'aristocratic grand mansion', '大理石の暖炉と彫刻入りの木壁', 'marble fireplaces and carved wood walls'],
      ['郊外の洋館', 'suburban Western-style house', '板張りの床と柄の壁紙', 'wooden floors and patterned wallpaper'],
      ['小さな木造洋館', 'small plain wooden Western-style house', '下見板と素朴な漆喰', 'clapboard and plain plaster'],
    ],
    views: {
      外観: [
        ['正面', 'front of the house'],
        ['庭園側', 'garden side of the house'],
      ],
      エントランス: [
        ['門扉', 'wrought-iron gate', 'g12'],
        ['玄関ポーチ', 'front porch and door'],
      ],
      内観: [
        ['玄関ホール', 'entrance hall with a staircase', 'g12 atrium'],
        ['書斎', 'study with bookshelves and a desk'],
        ['食堂', 'dining room with a long table', 'g12'],
        ['寝室', 'bedroom with a tall window'],
        ['屋根裏', 'dusty attic with a small window', 'tight'],
      ],
    },
  },
};

// グレード共通の室内の特徴 [日本語, 英語]。照明は電灯の前後の年代で変わります。
const gradeSpace = [
  ['ゆとりのある高い天井', 'spacious high-ceilinged interior'],
  ['一般的な広さ', 'moderately sized interior'],
  ['低い天井の手狭な空間で、飾りはほとんどない', 'compact low-ceilinged interior with little decoration'],
];
// 外観とエントランスで使う外装の特徴。outer: true の場所では grades の素材をそのまま使います。
const gradeExterior = [
  ['手の込んだ装飾と上質な外装', 'elaborate ornament and fine exterior finishes'],
  ['標準的な外装', 'ordinary exterior finishes'],
  ['飾りのない質素な外装', 'plain unadorned exterior finishes'],
];
const gradeLight = {
  electric: [
    ['装飾照明を重ねた明かり', 'layered decorative lamps'],
    ['簡素な天井灯', 'plain ceiling lights'],
    ['裸電球ひとつの明かり', 'a single bare light bulb'],
  ],
  flame: [
    ['たくさんの燭台とランプの明かり', 'abundant candelabra and oil lamps'],
    ['いくつかのオイルランプの明かり', 'a few oil lamps'],
    ['小さな灯火ひとつの明かり', 'a single small oil lamp'],
  ],
};
// 高級のときに、年代とエリアに合わせて足す様式 [条件, 日本語, 英語]。上から順に最初に合ったものを使います。
const gradeStyles = [
  ['e3-3 rヨーロッパ|北米|中南米|オセアニア', 'アール・デコの装飾', 'Art Deco ornament'],
  ['e2-2 rヨーロッパ|北米|中南米|オセアニア', '19世紀の古典様式の装飾', 'ornate nineteenth-century classical detailing'],
  ['e-1 rヨーロッパ', '石彫とタペストリー', 'carved stone and tapestries'],
  ['e3-3 r日本', '大正期の和洋折衷の装飾', 'Taisho-era blend of Japanese and Western ornament'],
  ['e4-5 rヨーロッパ|北米|日本', 'ミッドセンチュリーの意匠', 'mid-century modern design accents'],
  ['r中東|中央アジア', '幾何学模様のタイル', 'intricate geometric tilework'],
  ['r南アジア', '石の透かし彫り', 'carved stone lattice screens'],
  ['r東アジア|東南アジア', '漆と木彫の装飾', 'lacquer and carved wood ornament'],
];
// 様式がなじまないので、上の様式を足さない場所。
const plainStyleBuildings = ['旅館', '銭湯', '神社・寺', '温室', '港', '高架下の市場'];
