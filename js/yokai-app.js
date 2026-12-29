// 妖怪ジェネレーターの画面処理とプロンプト組み立て。
// 選択肢データは js/yokai-data.js にあり、このファイルより先に読み込まれます。
'use strict';

const originalFieldCount = 7; // 動物・昆虫より前にある素材項目の数
const toOptions = (pairs) => pairs.map(([ja, en]) => ({ ja, en }));
const definitions = [
  ...materialFields.map(({ label, multiple, options }) => ({
    label,
    multiple,
    options: toOptions(options),
  })),
  { label: '動物・昆虫A', options: toOptions(animalMotifs) },
  { label: '動物・昆虫B', options: toOptions(animalMotifs) },
];
// 造形コンセプトの末尾に画風を追加します。
definitions[6].options.push(...Object.entries(visualStyles).map(([ja, { en }]) => ({ ja, en })));
// Both basic attributes may be physical, abstract, or environmental.
const basicUnion = [...definitions[0].options, ...definitions[1].options];
definitions.slice(0, 2).forEach((d) => {
  const seen = new Set(d.options.map((o) => o.ja));
  d.options.push(...basicUnion.filter((o) => !seen.has(o.ja)));
});
const $ = (id) => document.getElementById(id),
  storageKey = 'yokai-generator-history-v1';
const numberFields = ['stylize', 'chaos', 'weird', 'seed', 'stop'];
const turnFields = ['turnaround', 'turnModel', 'turnResolution', 'turnThreat'];
const valueFields = [
  'model',
  'preset',
  'ar',
  ...numberFields,
  'quality',
  'no',
  'background',
  'sheetBackground',
  ...turnFields,
  'bodySize',
  'detailLevel',
  'shot',
  'extra',
];
const toggleFields = ['styleRaw', 'tile', 'useMidjourney', 'characterSheet'];
const defaultSettings = Object.fromEntries([
  ...valueFields.map((key) => [key, $(key).value]),
  ...toggleFields.map((key) => [key, $(key).checked]),
]);

for (const [key, description] of Object.entries(help)) {
  const input = $(key);
  const label = input.parentElement;
  const caption = [...label.childNodes]
    .find((node) => node.nodeType === Node.TEXT_NODE)
    .textContent.trim();
  const wrapper = document.createElement('div');
  wrapper.className = label.className;
  label.before(wrapper);
  label.className = '';
  const heading = document.createElement('div');
  heading.className = 'settings-heading';
  const controlHelp = document.createElement('span');
  controlHelp.className = 'parameter-help';
  controlHelp.innerHTML = '<button type="button" aria-expanded="false">？</button><span></span>';
  const [button, tip] = controlHelp.children;
  tip.id = key + 'Help';
  tip.textContent = description;
  button.setAttribute('aria-label', caption + 'の説明');
  button.setAttribute('aria-controls', tip.id);
  input.setAttribute('aria-describedby', tip.id);
  button.onclick = () =>
    button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') === 'false'));
  button.onkeydown = (event) => {
    if (event.key === 'Escape') button.setAttribute('aria-expanded', 'false');
  };
  if (input.type === 'checkbox') {
    heading.append(label, controlHelp);
    wrapper.append(heading);
  } else {
    label.replaceChildren(caption);
    label.htmlFor = key;
    heading.append(label, controlHelp);
    wrapper.append(heading, input);
  }
}

function validNumber(key, value) {
  const input = $(key);
  return (
    typeof value === 'string' &&
    /^-?\d+$/.test(value) &&
    Number(value) >= Number(input.min) &&
    Number(value) <= Number(input.max)
  );
}

// 生成指示のタブ。キーは index.html の #chatTab / #mjTab / #hfTab の前半と一致させる。
const modes = {
  chat: {
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    note: 'ChatGPTで妖怪の名称・設定・英語プロンプトを生成するための指示文です。パラメーターは付けません。',
  },
  mj: {
    name: 'Midjourney',
    url: 'https://www.midjourney.com/',
    note: '選択項目を定型英語に組み立てた簡易プロンプトです。Midjourney設定のパラメーターを末尾に付けます。',
  },
  hf: {
    name: 'Higgsfield',
    url: 'https://higgsfield.ai/image',
    note: '選択項目を定型英語に組み立てたプロンプトです。パラメーターは付けないので、縦横比などはHiggsfieldの画面で選んでください。',
  },
};
let beforeSheet = null; // 設定シートをオンにする前の Midjourney 設定
let turnSteps = [], // 動画用の欄に出すプロンプト
  turnStep = 0; // そのうち表示中の番号
let mode = 'chat',
  favoritesOnly = false,
  history = [];
try {
  const data = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(data)) history = data.filter(validRecord).slice(0, 300);
} catch (e) {}
// 複数選択の項目は、選んだ名前を「、」でつないだ1つの文字列として扱う（履歴の保存形式を変えないため）。
const separator = '、';
const chosenOptions = (d, selected) => {
  const names = d.multiple ? selected.split(separator) : [selected];
  return d.options.filter((o) => names.includes(o.ja));
};
const joinEnglish = (words) =>
  words.length > 1 ? words.slice(0, -1).join(', ') + ' and ' + words.at(-1) : words[0] || '';
const checkboxes = (i) => [...$('f' + i).querySelectorAll('input')];
function getSelected(i) {
  if (!definitions[i].multiple) return $('f' + i).value;
  return checkboxes(i)
    .filter((box) => box.checked)
    .map((box) => box.value)
    .join(separator);
}
function setSelected(i, selected) {
  const names = chosenOptions(definitions[i], selected).map((o) => o.ja);
  if (!definitions[i].multiple) {
    $('f' + i).value = names[0] || '';
    return;
  }
  for (const box of checkboxes(i)) box.checked = names.includes(box.value);
  showSelected(i);
}
function showSelected(i) {
  $('f' + i).querySelector('summary').textContent = getSelected(i) || '指定なし（複数選択できます）';
}
function multiSelect(d, i) {
  const details = document.createElement('details');
  details.className = 'multi';
  const list = document.createElement('div');
  list.className = 'multi-list';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', d.label);
  for (const o of d.options) {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = o.ja;
    label.append(box, ' ' + o.ja);
    list.append(label);
  }
  details.append(document.createElement('summary'), list);
  details.addEventListener('input', () => showSelected(i));
  return details;
}
const fields = $('fields');
definitions.forEach((d, i) => {
  const div = document.createElement('div');
  div.className = 'field';
  const label = document.createElement('div');
  label.className = 'label';
  const title = document.createElement(d.multiple ? 'span' : 'label');
  if (!d.multiple) title.htmlFor = 'f' + i;
  title.textContent = d.label;
  label.append(title);
  const lock = document.createElement('label');
  lock.className = 'lock';
  const check = document.createElement('input');
  check.type = 'checkbox';
  check.id = 'l' + i;
  lock.append(check, ' 固定');
  label.append(lock);
  const sel = d.multiple ? multiSelect(d, i) : document.createElement('select');
  sel.id = 'f' + i;
  if (!d.multiple) {
    sel.add(new Option('指定なし', ''));
    d.options.forEach((o) => sel.add(new Option(o.ja, o.ja)));
  }
  const custom = document.createElement('input');
  custom.type = 'text';
  custom.id = 'c' + i;
  custom.placeholder = '自由入力（任意）';
  custom.setAttribute('aria-label', d.label + ' 自由入力');
  div.append(label, sel, custom);
  (i < originalFieldCount ? fields : $('animalFields')).append(div);
  setSelected(i, ''); // 初期値は「指定なし」
  [sel, custom].forEach((e) => e.addEventListener('input', render));
});
function getState() {
  const settings = Object.fromEntries(valueFields.map((key) => [key, $(key).value.trim()]));
  for (const key of numberFields) {
    const input = $(key);
    settings[key] = input.value !== '' && input.validity.valid ? String(input.valueAsNumber) : '';
  }
  for (const key of toggleFields) settings[key] = $(key).checked;
  return {
    values: definitions.map((d, i) => ({
      selected: getSelected(i),
      custom: $('c' + i).value.trim(),
      locked: $('l' + i).checked,
    })),
    ...settings,
  };
}

function applySettings(settings) {
  beforeSheet = null;
  for (const key of valueFields) $(key).value = settings[key] ?? defaultSettings[key];
  for (const key of toggleFields) $(key).checked = settings[key] ?? defaultSettings[key];
  if ($('shot').selectedIndex === -1) $('shot').value = defaultSettings.shot;
}

function setState(s) {
  const values = s.values.slice();
  if (values.length === originalFieldCount) {
    for (let i = 0; i < 2; i++) {
      const v = values[i];
      const isAnimal = definitions[originalFieldCount + i].options.some(
        (option) => option.ja === v.selected,
      );
      const moveAnimal = isAnimal && !v.custom;
      values.push(moveAnimal ? { ...v } : { selected: '', custom: '', locked: false });
      if (isAnimal) values[i] = { ...v, selected: '', locked: !!v.custom && v.locked };
    }
  }
  definitions.forEach((d, i) => {
    const v = values[i];
    setSelected(i, v.selected);
    $('c' + i).value = v.custom;
    $('l' + i).checked = !!v.locked;
  });
  applySettings(
    retiredSheetShots.includes(s.shot) && !s.characterSheet
      ? { ...s, characterSheet: true, sheetBackground: 'none' }
      : s,
  );
  render();
}

function versionSettings(s) {
  const model = models[s.model];
  return {
    quality: model.quality.includes(s.quality),
    stop: model.stop,
    seed: s.weird === '' || s.weird === '0',
    no: !/(^|\s)--/.test(s.no),
    raw: model.raw,
  };
}

function params(s) {
  if (!s.useMidjourney) return '';
  const allowed = versionSettings(s);
  return [
    '--ar ' + s.ar,
    s.stylize !== '' && '--stylize ' + s.stylize,
    s.chaos !== '' && '--chaos ' + s.chaos,
    s.weird !== '' && '--weird ' + s.weird,
    allowed.quality && '--quality ' + s.quality,
    allowed.seed && s.seed !== '' && '--seed ' + s.seed,
    allowed.stop && s.stop !== '' && '--stop ' + s.stop,
    allowed.no && s.no && '--no ' + s.no,
    s.styleRaw && allowed.raw,
    s.tile && !s.characterSheet && '--tile',
    models[s.model].flag,
  ]
    .filter(Boolean)
    .join(' ');
}

function showSettingsWarnings(s) {
  const model = models[s.model];
  const allowed = versionSettings(s);
  const messages = [];
  $('stop').disabled = !allowed.stop;
  for (const key of numberFields) {
    const input = $(key);
    const invalid = !input.validity.valid && (key !== 'stop' || allowed.stop);
    input.setAttribute('aria-invalid', String(invalid));
    if (invalid)
      messages.push(key + ' は ' + input.min + '〜' + input.max + ' の整数を入力してください。');
  }
  $('quality').disabled = model.quality.length === 0;
  for (const option of $('quality').options) {
    option.disabled = !model.quality.includes(option.value);
    option.hidden = option.disabled && model.quality.length > 0 && option.value !== s.quality;
  }
  const qualityInvalid = !$('quality').disabled && !allowed.quality;
  $('quality').setAttribute('aria-invalid', String(qualityInvalid));
  if (qualityInvalid)
    messages.push('Qualityは ' + model.quality.join('、') + ' から選んでください。');
  if (s.stop !== '' && !allowed.stop) messages.push('Stopは' + model.name + 'の出力から省略します。');
  if (s.seed !== '' && !allowed.seed)
    messages.push(
      'Weirdが有効なためSeedを省略します。Seedを使う場合はWeirdを0または空欄にしてください。',
    );
  $('no').setAttribute('aria-invalid', String(!allowed.no));
  if (!allowed.no)
    messages.push('Noには除外語だけを入力してください。-- で始まる指定があるため省略します。');
  const warning = $('settingsWarning');
  warning.textContent = messages.join(' ');
  warning.hidden = !s.useMidjourney || messages.length === 0;
  $('settings').disabled = !s.useMidjourney;
}

const usesTurnaround = (s) => s.characterSheet && s.turnaround === 'on';

// 360°ターンアラウンド動画の英語プロンプト。[見出し, 本文] の並びで、Midjourney だけ3つに分かれる。
function turnaroundSteps(s, creature, details) {
  return s.turnModel === 'midjourney'
    ? midjourneyTurnaround(s, creature, details)
    : [['動画', turnaroundPrompt(s, creature, details)]];
}
function midjourneyTurnaround(s, creature, details) {
  const { spin, face } = turnaround.midjourney;
  const fine = s.detailLevel ? `, ${s.detailLevel}-level fine detail` : '';
  const withParams = (text, parameters) =>
    text + (s.useMidjourney && parameters ? ' ' + parameters : '');
  return [
    [
      '1. 開始画像',
      withParams(
        `Full-body front view of one original Japanese yokai, ${creature}, ${details}${fine}, standing on a round white motorized turntable, facing the camera, neutral upright pose, neutral expression, the whole creature and the turntable in frame from head to toe, centered, eye-level camera, ${turnaround.backgrounds[s.sheetBackground]}, a single creature, no props, no text`,
        params({ ...s, ar: turnaround.ratio }),
      ),
    ],
    [
      '2. 1周（5秒）',
      withParams(
        'The round white turntable carries the creature through exactly one smooth full 360-degree rotation at constant speed, front, side, back, other side, and front again. The creature holds a neutral upright pose and neutral expression and does not step or turn by itself; its chest and shoulders heave with heavy, ragged breathing. Static locked-off camera, full body and turntable always in frame, no zoom, no cuts, unchanged anatomy and lighting',
        spin,
      ),
    ],
    [
      '3. 威嚇（延長4秒）',
      withParams(
        `The turntable has stopped and the creature faces the camera, still breathing heavily. Its face shifts into a threatening expression: ${s.turnThreat || turnaround.threat}. Static locked-off camera, full body in frame, no zoom, no cuts, unchanged anatomy and lighting`,
        face,
      ),
    ],
  ];
}
function turnaroundPrompt(s, creature, details) {
  const fine = s.detailLevel ? `, ${s.detailLevel}-level fine detail` : '';
  return [
    `A ${turnaround.seconds}-second vertical ${turnaround.ratio} character turnaround video of one original Japanese yokai, ${creature}, ${details}${fine}.`,
    'Match the attached character reference sheet exactly in anatomy, proportions, colors and materials; show only one creature, never the sheet layout.',
    `Setting: ${turnaround.backgrounds[s.sheetBackground]}. The creature stands on a round white motorized turntable.`,
    'Camera: locked-off eye-level full-body shot, the whole creature and the turntable stay in frame from head to toe, no cuts, no zoom, no camera movement.',
    '0-7 seconds: starting from the front view, the turntable makes exactly one smooth full 360-degree rotation at constant speed, showing the front, side, back and other side. The creature keeps a neutral upright pose and neutral expression and does not step or turn by itself; only its heavy, ragged breathing moves it, the chest and shoulders heaving visibly.',
    '7-8 seconds: the turntable stops with the creature facing the camera again, still breathing heavily.',
    `8-10 seconds: its face shifts into a threatening expression: ${s.turnThreat || turnaround.threat}.`,
    'The anatomy stays identical from every angle. Silent video: no voice, no music, no sound effects. No text, no props, no other characters.',
  ].join('\n');
}

function prompts(s) {
  const values = s.values.map((v, i) => ({
    ja: v.custom || v.selected,
    en: v.custom || joinEnglish(chosenOptions(definitions[i], v.selected).map((o) => o.en)),
  }));
  const fullSheet = s.characterSheet; // 「キャラクター設定シート」ボタン。構図と通常の背景より優先する
  const background = fullSheet
    ? sheetBackgrounds[s.sheetBackground]
    : backgrounds[s.background] || null;
  const parameterText = params(s);
  const scale =
    bodyScales[[...$('bodySize').options].findIndex((option) => option.value === s.bodySize)];
  const animalNames = values
    .slice(originalFieldCount)
    .map((value) => value.en)
    .filter(Boolean);
  const entries = values
    .map((v, i) => (v.ja ? `${definitions[i].label}：${v.ja}` : ''))
    .filter(Boolean);
  const shots = [
    'full-body environmental portrait',
    'extreme close-up of the head',
    'dramatic low-angle view conveying enormous scale',
    'distant eyewitness photograph',
  ];
  const style = Object.hasOwn(visualStyles, values[6].ja) ? visualStyles[values[6].ja] : null;
  const shotIndex = [...$('shot').options].findIndex((o) => o.value === s.shot);
  let shot = shots[shotIndex] || shots[0];
  if (fullSheet)
    shot = [
      'wide landscape sheet of six separate views of the same single creature',
      'top row: ' + sheetViews.body.map(([, en]) => en).join(', '),
      'bottom row: ' + sheetViews.face.map(([, en]) => en).join(', '),
      'identical anatomy, proportions, colors and materials in every view',
      'full-body views at the same scale from head to toe',
      'neutral upright pose, neutral expression, eye-level camera with minimal perspective distortion',
      'evenly spaced without overlap or cropping, no props, no text',
    ].join(', ');
  else if (background && shotIndex === 0) shot = 'full-body portrait';
  else if (background && shotIndex === 2) shot = 'dramatic low-angle view';
  else if ((background || style) && shotIndex === 3) shot = 'distant viewpoint, eyewitness framing';
  const design = style
    ? '独創的な妖怪を1体、' + style.chat + 'で'
    : '独創的でスーパーリアルな妖怪を1体';
  const imageDetails = style
    ? style.chat + '、' + style.detail
    : '超写実的な実写表現、物理的な質感、' + (fullSheet ? '均一な照明' : '自然な照明');
  const styleDetails = style
    ? 'intricate surface detail'
    : 'hyperreal live-action photography, physically convincing materials, intricate surface detail' +
      (fullSheet ? '' : ', natural cinematic lighting');
  const viewNames = (views) => views.map(([ja]) => ja).join('、');
  const imageNotes = [
    fullSheet
      ? `同じ妖怪1体を、横長の1枚に次の6つの絵で並べたキャラクター設定シートにする。\n・上段：${viewNames(sheetViews.body)}（同じ縮尺で、頭から足先まで入れる）\n・下段：${viewNames(sheetViews.face)}（細部が分かる大きさ）\n・すべての絵で体の形、比率、色、材質を一致させる。\n・自然な直立姿勢、無表情、目線の高さのカメラ、均一な照明にする。\n・絵どうしを重ねたり、端で切ったりしない。小物と文字は描かない。`
      : '',
    background
      ? '画像の背景：' +
        background[0] +
        (fullSheet ? '。ほかの風景は描かず、' : '。風景は描かず、') +
        '出現場所は設定の説明だけに使う。'
      : '',
    s.detailLevel ? '描写の精細さ：' + s.detailLevel + '相当の細部を描写する。' : '',
  ].filter(Boolean);
  const visualDetails = [
    styleDetails,
    background ? '' : 'atmospheric environmental depth',
    shot,
    background?.[1],
    fullSheet ? 'even neutral lighting across all views' : '',
    s.detailLevel ? s.detailLevel + '-level fine detail' : '',
  ]
    .filter(Boolean)
    .join(', ');
  // Midjourney簡易版とHiggsfield用で共通の英語本文。パラメーターはMidjourney簡易版にだけ付ける。
  const creature = `${values[0].en || 'an unknown entity'}${values[1].en ? ' fused with the visual embodiment of ' + values[1].en : ''}${animalNames.length ? ', with anatomy inspired by ' + animalNames.join(' and ') : ''}${scale ? ', ' + scale : ''}${values[2].en ? ', ' + values[2].en : ''}${values[3].en ? ', formed from ' + values[3].en : ''}${values[4].en ? ', anatomy visibly adapted for ' + values[4].en : ''}${!background && values[5].en ? ', encountered in a ' + values[5].en : ''}${values[6].en ? ', ' + values[6].en : ''}, coherent unfamiliar anatomy, distinctive silhouette`;
  const extra = s.extra ? ', ' + s.extra : '';
  const base = `${fullSheet ? 'Character reference sheet of one original Japanese yokai' : 'An original Japanese yokai'}, ${creature}, ${visualDetails}${extra}`;
  return {
    chat: `以下のイメージワードを融合させ、${design}創造してください。既存の妖怪や怪獣の安易な模倣は避け、単なるパーツの寄せ集めではなく、形態・素材・能力・生態が必然性を持って結び付く設計にしてください。\n\n${entries.join('\n')}\n${s.bodySize ? '体の大きさ：' + s.bodySize + '\n' : ''}構図：${fullSheet ? 'キャラクター設定シート（全身3方向と顔3方向）' : background && shotIndex === 0 ? '全身像' : s.shot}\n${imageNotes.length ? imageNotes.join('\n') + '\n' : ''}${s.extra ? '追加指示：' + s.extra + '\n' : ''}\n【出力形式】\n1. 妖怪の名称（読み方・由来）\n2. 身体構造・体格・特徴的シルエット\n3. 材質・表面のディテール・色彩\n4. 生態・行動・能力の仕組み・弱点\n5. 出現環境・伝承・目撃時の状況\n6. 画像生成AI用英語プロンプト（1段落、${imageDetails}、構図を明記。画像内の文字は不要）\n7. 英語プロンプトの日本語訳\n\n英語プロンプトには --ar などのパラメーターを付けないでください。`,
    hf: base,
    turn: usesTurnaround(s) ? turnaroundSteps(s, creature, styleDetails + extra) : [],
    mj: base + (parameterText ? ' ' + parameterText : ''),
  };
}
function showPromptWarnings(s) {
  const messages = [];
  const sheet = s.characterSheet;
  const isolated = sheet || !!s.background;
  const place = s.values[5];
  if (isolated && (place.custom || place.selected))
    messages.push('背景指定を優先します。出現場所は画像に描きません。');
  if (mode === 'mj' && sheet && s.useMidjourney && s.tile)
    messages.push('キャラクター設定シートを優先するため、Tileを省略します。');
  const freeText = [s.extra, ...s.values.map((value) => value.custom)];
  if (
    isolated &&
    freeText.some((value) =>
      /背景.{0,12}(描く|入れる|追加|にする)|(?:forest|city|mountain|landscape|scenery) background|background (?:with|of)/i.test(
        value,
      ),
    )
  ) {
    messages.push('自由入力の背景指定が、選択した背景と競合していないか確認してください。');
  }
  if (freeText.some((value) => /(^|\s)--[a-z]/i.test(value))) {
    messages.push(
      '自由入力にMidjourneyのパラメーターらしき記述があります。設定欄との重複や競合を確認してください。',
    );
  }
  const warning = $('promptWarnings');
  warning.textContent = messages.join(' ');
  warning.hidden = messages.length === 0;
}
function showSheetSettings(on) {
  $('sheetButton').setAttribute('aria-pressed', String(on));
  $('sheetSettings').hidden = !on;
  $('normalBackground').hidden = on;
  $('shot').disabled = on;
}
// 選んだモデルが対応しない画質は選べないようにする
function showTurnSettings() {
  const model = turnaround.models[$('turnModel').value];
  for (const option of $('turnResolution').options)
    option.disabled = !model.resolutions.includes(option.value);
  if (!model.resolutions.includes($('turnResolution').value))
    $('turnResolution').value = model.resolutions[0];
  $('turnSettings').hidden = $('turnaround').value !== 'on';
  const midjourney = $('turnModel').value === 'midjourney';
  $('openTurn').href = midjourney ? turnaround.midjourney.url : turnaround.url;
  $('openTurn').textContent = midjourney ? 'Midjourneyを開く ↗' : 'Higgsfieldの動画を開く ↗';
  if (midjourney) {
    $('turnNote').textContent =
      `①設定シートの画像を参照に付けて、3:4の開始画像を作る。②その画像を開始フレーム（Start frame）にして、${turnaround.midjourney.sizes[$('turnResolution').value]}で5秒の動画を作る。③文章を変えられる延長（Extend Manual）で4秒足す。合計9秒です（Midjourneyは5秒＋4秒ずつのため10秒ちょうどにはできません）。縦横比は開始画像で決まり、音は付きません。HD（720p）はStandard以上のプランで使えます。`;
    return;
  }
  $('turnNote').textContent =
    `Higgsfieldの画面で選ぶ設定：${model.name}／${$('turnResolution').value}／${turnaround.seconds}秒／${turnaround.ratio}／` +
    (model.silent
      ? '音声オフ。'
      : '音声オフの設定は確認できていないため、音が付いたら書き出し後に消してください。') +
    '上のプロンプトで作った設定シートの画像を、参照画像（Reference）として付けてください。';
}
function showTurnOutput(steps) {
  turnSteps = steps;
  if (!steps[turnStep]) turnStep = 0;
  $('turnBox').hidden = $('sheetHeading').hidden = !steps.length;
  $('turnOutput').value = steps[turnStep]?.[1] || '';
  $('turnSteps').hidden = steps.length < 2;
  $('turnSteps').replaceChildren(
    ...steps.map(([name], i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = name;
      button.setAttribute('aria-selected', String(i === turnStep));
      button.onclick = () => {
        turnStep = i;
        showTurnOutput(turnSteps);
        $('turnSteps').children[i].focus();
      };
      return button;
    }),
  );
}
function render() {
  showTurnSettings();
  const state = getState();
  showSheetSettings(state.characterSheet);
  showSettingsWarnings(state);
  showPromptWarnings(state);
  const p = prompts(state);
  $('output').value = p[mode];
  showTurnOutput(p.turn);
  const info = modes[mode];
  for (const key of Object.keys(modes))
    $(key + 'Tab').setAttribute('aria-selected', String(mode === key));
  $('modeNote').textContent = info.note;
  $('openChat').href = info.url;
  $('openChat').textContent = info.name + 'を開く ↗';
}
function notice(msg, id = 'notice') {
  $(id).textContent = msg;
}
function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(history));
    return true;
  } catch (e) {
    notice('ブラウザに保存できません。ブラウザの保存設定を確認してください。');
    return false;
  }
}
function validRecord(r) {
  const s = r?.state;
  return (
    typeof r?.id === 'string' &&
    typeof r.date === 'string' &&
    typeof r.favorite === 'boolean' &&
    s &&
    Array.isArray(s.values) &&
    [originalFieldCount, definitions.length].includes(s.values.length) &&
    s.values.every((v) => v && typeof v.selected === 'string' && typeof v.custom === 'string') &&
    [
      'background',
      'sheetBackground',
      'turnaround',
      'turnModel',
      'turnResolution',
      'bodySize',
      'detailLevel',
    ].every(
      (key) =>
        s[key] === undefined || [...$(key).options].some((option) => option.value === s[key]),
    ) &&
    ['shot', 'extra'].every((key) => typeof s[key] === 'string') &&
    (s.turnThreat === undefined || typeof s.turnThreat === 'string') &&
    [...$('ar').options].some((option) => option.value === s.ar) &&
    (s.model === undefined || (typeof s.model === 'string' && Object.hasOwn(models, s.model))) &&
    (s.preset === undefined || s.preset === '' || Object.hasOwn(presets, s.preset)) &&
    ['stylize', 'chaos'].every((key) => s[key] === '' || validNumber(key, s[key])) &&
    (s.weird === undefined || s.weird === '' || validNumber('weird', s.weird)) &&
    (s.quality === undefined ||
      [...$('quality').options].some((option) => option.value === s.quality)) &&
    ['seed', 'stop'].every(
      (key) => s[key] === undefined || s[key] === '' || validNumber(key, s[key]),
    ) &&
    (s.no === undefined || typeof s.no === 'string') &&
    toggleFields.every((key) => s[key] === undefined || typeof s[key] === 'boolean')
  );
}
function recordTitle(r) {
  return (
    [...r.state.values.slice(0, 2), ...r.state.values.slice(originalFieldCount)]
      .map((v) => v.custom || v.selected)
      .filter(Boolean)
      .join(' × ') || '未設定'
  );
}
function showHistory() {
  const box = $('history');
  box.replaceChildren();
  const rows = history.filter((r) => !favoritesOnly || r.favorite);
  if (!rows.length) {
    box.textContent = favoritesOnly
      ? 'お気に入りはまだありません。'
      : '保存した組み合わせはまだありません。';
    return;
  }
  rows.forEach((r) => {
    const row = document.createElement('div');
    row.className = 'record';
    const info = document.createElement('div');
    const b = document.createElement('b');
    b.textContent = recordTitle(r);
    const small = document.createElement('small');
    small.textContent = new Date(r.date).toLocaleString('ja-JP');
    info.append(b, small);
    const actions = document.createElement('div');
    actions.className = 'actions';
    const button = (t, fn) => {
      const el = document.createElement('button');
      el.textContent = t;
      el.onclick = fn;
      return el;
    };
    actions.append(
      button(r.favorite ? '★ お気に入り' : '☆ お気に入り', () => {
        r.favorite = !r.favorite;
        persist();
        showHistory();
      }),
      button('復元', () => {
        setState(r.state);
        notice('履歴から復元しました。');
        window.scrollTo(0, 0);
      }),
      button('削除', () => {
        if (confirm('この履歴を削除しますか？')) {
          history = history.filter((x) => x.id !== r.id);
          persist();
          showHistory();
        }
      }),
    );
    row.append(info, actions);
    box.append(row);
  });
}
function file(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('random').onclick = () => {
  definitions.forEach((d, i) => {
    if (!$('l' + i).checked) {
      const pick = () => d.options[Math.floor(Math.random() * d.options.length)].ja;
      // 複数選択の項目は1〜2個を選ぶ
      setSelected(i, d.multiple && Math.random() < 0.5 ? pick() + separator + pick() : pick());
      $('c' + i).value = '';
    }
  });
  render();
  notice('新しい組み合わせを作成しました。');
};
$('sheetNote').textContent =
  [...sheetViews.body, ...sheetViews.face].map(([ja]) => ja).join('／') +
  ' を1枚に並べます。オンの間は「構図」を使わず、Midjourney設定は横長（16:9）・Chaos 0・Weird 0に切り替えます。もう一度押すと元に戻ります。';
$('sheetButton').onclick = () => {
  const on = !$('characterSheet').checked;
  const keys = Object.keys(sheetMidjourney);
  if (on) {
    beforeSheet = Object.fromEntries(keys.map((key) => [key, $(key).value]));
    for (const key of keys) $(key).value = sheetMidjourney[key];
  } else {
    // オンの間に手で変えた設定があれば、そのまま残す
    if (beforeSheet && keys.every((key) => $(key).value === sheetMidjourney[key]))
      for (const key of keys) $(key).value = beforeSheet[key];
    beforeSheet = null;
  }
  $('characterSheet').checked = on;
  render();
  notice(on ? 'キャラクター設定シートをオンにしました。' : 'キャラクター設定シートをオフにしました。');
};
$('reset').onclick = () => {
  definitions.forEach((d, i) => {
    setSelected(i, '');
    $('c' + i).value = '';
    $('l' + i).checked = false;
  });
  applySettings(defaultSettings);
  render();
  notice('初期設定に戻しました。');
};
for (const key of [...valueFields, ...toggleFields]) {
  $(key).addEventListener('input', () => {
    if (key === 'preset' && $('preset').value) {
      applySettings({
        ...presets[$('preset').value],
        model: $('model').value,
        preset: $('preset').value,
        background: $('background').value,
        characterSheet: $('characterSheet').checked,
        sheetBackground: $('sheetBackground').value,
        ...Object.fromEntries(turnFields.map((name) => [name, $(name).value])),
        useMidjourney: $('useMidjourney').checked,
        bodySize: $('bodySize').value,
        detailLevel: $('detailLevel').value,
        extra: $('extra').value,
      });
    } else if (
      ![
        'model',
        'preset',
        'background',
        'sheetBackground',
        ...turnFields,
        'bodySize',
        'detailLevel',
        'extra',
        'useMidjourney',
      ].includes(key)
    ) {
      $('preset').value = '';
    }
    render();
  });
}
for (const key of Object.keys(modes)) {
  $(key + 'Tab').onclick = () => {
    mode = key;
    render();
  };
}
async function copyFrom(id, noticeId) {
  const manual = 'Ctrl+C（MacはCommand+C）でコピーしてください。';
  try {
    await navigator.clipboard.writeText($(id).value);
    notice('コピーしました。', noticeId);
  } catch (e) {
    $(id).select();
    try {
      notice(document.execCommand('copy') ? 'コピーしました。' : manual, noticeId);
    } catch (e) {
      notice(manual, noticeId);
    }
  }
}
$('copy').onclick = () => copyFrom('output', 'notice');
$('turnCopy').onclick = () => copyFrom('turnOutput', 'turnNotice');
$('download').onclick = () =>
  file('yokai-prompt.txt', '\ufeff' + $('output').value, 'text/plain;charset=utf-8');
$('turnDownload').onclick = () =>
  file(
    'yokai-turnaround.txt',
    '\ufeff' +
      (turnSteps.length > 1
        ? turnSteps.map(([name, text]) => `【${name}】\n${text}`).join('\n\n')
        : $('turnOutput').value),
    'text/plain;charset=utf-8',
  );
$('save').onclick = () => {
  if (history.length >= 300) {
    notice('履歴上限300件です。不要な履歴を削除してください。');
    return;
  }
  history.unshift({
    id: Date.now() + '-' + Math.random().toString(36).slice(2),
    date: new Date().toISOString(),
    favorite: false,
    state: getState(),
  });
  if (persist()) notice('履歴に保存しました。');
  showHistory();
};
$('filter').onclick = () => {
  favoritesOnly = !favoritesOnly;
  $('filter').textContent = favoritesOnly ? 'すべて表示' : 'お気に入りのみ表示';
  showHistory();
};
render();
showHistory();
