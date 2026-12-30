// 妖怪ジェネレーターの画面処理とプロンプト組み立て。
// 選択肢データは js/yokai-data.js にあり、このファイルより先に読み込まれます。
'use strict';

const originalFieldCount = 7; // 動物・昆虫より前にある素材項目の数
const toOptions = (pairs) => pairs.map(([ja, en, scene]) => ({ ja, en, scene }));
const definitions = [
  ...materialFields.map(({ label, multiple, options }) => ({
    label,
    multiple,
    options: toOptions(options),
  })),
  { label: '動物・昆虫A', options: toOptions(animalMotifs) },
  { label: '動物・昆虫B', options: toOptions(animalMotifs) },
  { ...shapeField, options: toOptions(shapeField.options) },
];
const shapeIndex = definitions.length - 1;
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
const subFields = ['shapeUse', 'shapeRatio', 'abilityImage'];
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
  ...subFields,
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
  // 項目を置くカテゴリーは、index.html の data-fields に番号で書く
  document.querySelector(`[data-fields~="${i}"]`).append(div);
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
  for (const key of valueFields) {
    $(key).value = settings[key] ?? defaultSettings[key];
    if ($(key).selectedIndex === -1) $(key).value = defaultSettings[key]; // 廃止した選択肢
  }
  for (const key of toggleFields) $(key).checked = settings[key] ?? defaultSettings[key];
  beforeSheet = null;
  if ($('characterSheet').checked) useSheetMidjourney();
}

// Midjourney設定を設定シート用に切り替え、オフにしたときに戻す値を覚えておく
function useSheetMidjourney() {
  const keys = Object.keys(sheetMidjourney);
  const already = keys.every((key) => $(key).value === sheetMidjourney[key]);
  beforeSheet = Object.fromEntries(
    keys.map((key) => [key, already ? defaultSettings[key] : $(key).value]),
  );
  for (const key of keys) $(key).value = sheetMidjourney[key];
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
  // 「動物・昆虫」に移した選択肢は、空いている動物・昆虫の欄へ。空きがなければ自由入力に残す
  for (let i = 0; i < 2; i++) {
    const v = values[i];
    if (!movedToAnimals.includes(v.selected)) continue;
    const free = [originalFieldCount, originalFieldCount + 1].find(
      (n) => !values[n].selected && !values[n].custom,
    );
    if (v.custom) values[i] = { ...v, selected: '' };
    else if (free === undefined) values[i] = { ...v, selected: '', custom: v.selected };
    else {
      values[free] = { ...v };
      values[i] = { selected: '', custom: '', locked: false };
    }
  }
  definitions.forEach((d, i) => {
    const v = values[i] || { selected: '', custom: '' }; // 項目が増える前の履歴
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

// 360°ターンアラウンド動画の英語プロンプト。
// 妖怪の見た目・背景・照明は参照画像の設定シートに任せ、動画の動きだけを書く（設定シートの文章と重ねない）。
function turnaroundPrompt(s) {
  return [
    `A ${turnaround.seconds}-second vertical ${turnaround.ratio} turnaround video. The attached character reference sheet is the only source for the creature's design, background and lighting; keep them unchanged from every angle. Show the creature alone, never the sheet layout.`,
    'It stands on a round white motorized turntable. Locked-off camera with the whole body and the turntable always in frame; no cuts, no zoom.',
    '0-7 seconds: starting from the front, the turntable makes exactly one smooth 360-degree rotation at constant speed. The creature holds a neutral stance with a calm face and does not step or turn by itself; only heavy, ragged breathing moves it, its chest and shoulders heaving.',
    '7-8 seconds: the turntable stops with the creature facing the camera again, still breathing heavily.',
    `8-10 seconds: its face shifts into the threatening expression shown on the sheet: ${s.turnThreat || turnaround.threat}.`,
    'Silent video: no voice, no music, no sound effects.',
  ].join('\n');
}

const usesAbilityImage = (s) => s.characterSheet && s.abilityImage === 'on';

// 「特殊能力の全身画像」の英語プロンプト。見た目・画風・背景は参照画像の設定シートに任せ、能力の場面だけを書く。
function abilityPrompt(s) {
  const index = definitions.findIndex((d) => d.label === '特殊能力');
  const { custom, selected } = s.values[index];
  const ability = definitions[index].options.find((o) => o.ja === selected);
  const scene = custom
    ? custom
    : ability
      ? `${ability.en}. Show ${ability.scene}`
      : 'the one power its design most clearly suggests';
  return [
    `One single vertical ${abilityRatio} full-body image. The attached character reference sheet is the only source for the creature's design, art style and background; keep them unchanged and never reproduce the sheet layout.`,
    `The creature is using its special ability at full power: ${scene}.`,
    'Make the ability understandable at a glance: a dynamic pose that fits it, the body parts that produce it visibly at work, and clear effects on the space around the body.',
    'Keep the creature in frame from head to toe, with extra room for the effects. No text.',
  ].join('\n');
}

// 設定シートがオンの間は使わない素材か（項目全体、または選んだ選択肢だけ）
const conflictingField = (d) => sheetConflicts.fields.includes(d.label);
const conflictingOption = (d, name) => !!sheetConflicts.options[d.label]?.includes(name);

function prompts(s) {
  const values = s.values.map((v, i) => {
    const d = definitions[i];
    const unused =
      (i === shapeIndex && s.shapeUse !== 'on') ||
      (s.characterSheet &&
        (conflictingField(d) || (!v.custom && conflictingOption(d, v.selected))));
    if (unused) return { ja: '', en: '' };
    return {
      ja: v.custom || v.selected,
      en: v.custom || joinEnglish(chosenOptions(d, v.selected).map((o) => o.en)),
    };
  });
  const fullSheet = s.characterSheet; // 「キャラクター設定シート」ボタン。構図と通常の背景より優先する
  const background = fullSheet
    ? sheetBackgrounds[s.sheetBackground]
    : backgrounds[s.background] || null;
  const parameterText = params(s);
  const scale =
    bodyScales[[...$('bodySize').options].findIndex((option) => option.value === s.bodySize)];
  const animalNames = values
    .slice(originalFieldCount, shapeIndex)
    .map((value) => value.en)
    .filter(Boolean);
  const shapeRatio = shapeRatios[s.shapeRatio];
  const shapes = values[shapeIndex].en;
  const entries = values
    .map((v, i) =>
      v.ja
        ? `${definitions[i].label}：${v.ja}${i === shapeIndex ? `（体の${shapeRatio[0]}に使う）` : ''}`
        : '',
    )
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
  const viewCount = sheetViews.body.length + sheetViews.face.length + 1;
  if (fullSheet)
    shot = [
      `wide landscape sheet of ${viewCount} separate views of the same single creature`,
      'top row: ' + sheetViews.body.map(([, en]) => en).join(', '),
      'bottom row: ' + sheetViews.face.map(([, en]) => en).join(', '),
      `last in the bottom row: ${sheetViews.threat[1]} (${s.turnThreat || sheetThreat[1]})`,
      'identical anatomy, proportions, colors and materials in every view',
      'full-body views at the same scale from head to toe',
      'neutral upright pose, neutral expression in every other view, eye-level camera with minimal perspective distortion',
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
      ? `同じ妖怪1体を、横長の1枚に次の${viewCount}つの絵で並べたキャラクター設定シートにする。\n・上段：${viewNames(sheetViews.body)}（同じ縮尺で、頭から足先まで入れる）\n・下段：${viewNames([...sheetViews.face, sheetViews.threat])}（細部が分かる大きさ）\n・すべての絵で体の形、比率、色、材質を一致させる。\n・威嚇の表情：${s.turnThreat || sheetThreat[0]}。ほかの絵は無表情にする。\n・自然な直立姿勢、目線の高さのカメラ、均一な照明にする。\n・絵どうしを重ねたり、端で切ったりしない。小物と文字は描かない。`
      : '',
    background
      ? '画像の背景：' +
        background[0] +
        (fullSheet
          ? '。ほかの風景は描かない。'
          : '。風景は描かず、出現場所は設定の説明だけに使う。')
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
  const creature = `${values[0].en || 'an unknown entity'}${values[1].en ? ' fused with the visual embodiment of ' + values[1].en : ''}${animalNames.length ? ', with anatomy inspired by ' + animalNames.join(' and ') : ''}${scale ? ', ' + scale : ''}${values[2].en ? ', ' + values[2].en : ''}${values[3].en ? ', formed from ' + values[3].en : ''}${shapes ? `, with distinctive ${shapes} ${shapeRatio[1]}` : ''}${values[4].en ? ', anatomy visibly adapted for ' + values[4].en : ''}${!background && values[5].en ? ', encountered in a ' + values[5].en : ''}${values[6].en ? ', ' + values[6].en : ''}, coherent unfamiliar anatomy, distinctive silhouette`;
  const extra = s.extra ? ', ' + s.extra : '';
  const base = `${fullSheet ? 'Character reference sheet of one original Japanese yokai' : 'An original Japanese yokai'}, ${creature}, ${visualDetails}${extra}`;
  return {
    chat: `以下のイメージワードを融合させ、${design}創造してください。既存の妖怪や怪獣の安易な模倣は避け、単なるパーツの寄せ集めではなく、形態・素材・能力・生態が必然性を持って結び付く設計にしてください。\n\n${entries.join('\n')}\n${s.bodySize ? '体の大きさ：' + s.bodySize + '\n' : ''}構図：${fullSheet ? 'キャラクター設定シート（全身3方向、顔3方向、威嚇の表情）' : background && shotIndex === 0 ? '全身像' : s.shot}\n${imageNotes.length ? imageNotes.join('\n') + '\n' : ''}${s.extra ? '追加指示：' + s.extra + '\n' : ''}\n【出力形式】\n1. 妖怪の名称（読み方・由来）\n2. 身体構造・体格・特徴的シルエット\n3. 材質・表面のディテール・色彩\n4. 生態・行動・能力の仕組み・弱点\n5. 出現環境・伝承・目撃時の状況\n6. 画像生成AI用英語プロンプト（1段落、${imageDetails}、構図を明記。画像内の文字は不要）\n7. 英語プロンプトの日本語訳\n\n英語プロンプトには --ar などのパラメーターを付けないでください。`,
    hf: base,
    ability: usesAbilityImage(s) ? abilityPrompt(s) : '',
    turn: usesTurnaround(s) ? turnaroundPrompt(s) : '',
    mj: base + (parameterText ? ' ' + parameterText : ''),
  };
}
function showPromptWarnings(s) {
  const messages = [];
  const sheet = s.characterSheet;
  const isolated = sheet || !!s.background;
  const place = s.values[5];
  if (!sheet && isolated && (place.custom || place.selected))
    messages.push('背景指定を優先します。出現場所は画像に描きません。');
  const shape = s.values[shapeIndex];
  if (s.shapeUse === 'on' && !shape.custom && !shape.selected)
    messages.push('特長的形状が「あり」ですが、形が選ばれていません。');
  const ability = s.values[definitions.findIndex((d) => d.label === '特殊能力')];
  if (usesAbilityImage(s) && !ability.custom && !ability.selected)
    messages.push('特殊能力が指定なしのため、全身画像の能力は画像生成AIに任せます。');
  const freeText = [
    s.extra,
    ...s.values
      .filter((value, i) => !(sheet && conflictingField(definitions[i])))
      .map((value) => value.custom),
  ];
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
  $('sheetState').textContent = on ? 'オン' : 'オフ';
  // 矛盾する項目をグレー表示にして、操作できないようにする
  for (const id of sheetConflicts.settings) {
    $(id).disabled = on;
    $(id).closest('.settings > *').classList.toggle('conflict', on);
  }
  definitions.forEach((d, i) => {
    if (conflictingField(d)) {
      const field = $('f' + i).closest('.field');
      field.classList.toggle('conflict', on);
      for (const input of field.querySelectorAll('select, input')) input.disabled = on;
    } else if (sheetConflicts.options[d.label]) {
      for (const option of $('f' + i).options)
        option.disabled = on && conflictingOption(d, option.value);
      $('f' + i).classList.toggle('conflict', on && conflictingOption(d, getSelected(i)));
    }
  });
}
// 選んだモデルが対応しない画質は選べないようにする
function showTurnSettings() {
  const model = turnaround.models[$('turnModel').value];
  for (const option of $('turnResolution').options)
    option.disabled = !model.resolutions.includes(option.value);
  if (!model.resolutions.includes($('turnResolution').value))
    $('turnResolution').value = model.resolutions[0];
  $('turnSettings').hidden = $('turnaround').value !== 'on';
  $('turnNote').textContent =
    `Higgsfieldの画面で選ぶ設定：${model.name}／${$('turnResolution').value}／${turnaround.seconds}秒／${turnaround.ratio}／` +
    (model.silent
      ? '音声オフ。'
      : '音声オフの設定は確認できていないため、音が付いたら書き出し後に消してください。') +
    '上のプロンプトで作った設定シートの画像を、参照画像（Reference）として付けてください。';
}
// 01〜06 の素材・設定のカテゴリー
const folds = [...document.querySelectorAll('.folds .fold')];
// カテゴリーを閉じていても分かるように、選んだ内容を見出しに出す
function showPicked(s) {
  const picked = (fold) => {
    if (fold.id === 'foldMidjourney') {
      if (!s.useMidjourney) return ['使用しない'];
      return [$('settingsWarning').hidden ? '' : '要確認', models[s.model].name, s.ar];
    }
    if (fold.id === 'foldSheet' && !s.characterSheet) return ['オフ'];
    const names = definitions.map((d, i) => {
      const input = $('f' + i);
      if (!fold.contains(input) || input.closest('.conflict')) return '';
      if (i === shapeIndex && s.shapeUse !== 'on') return '';
      return s.values[i].custom || s.values[i].selected;
    });
    const settings = valueFields.map((key) => {
      const input = $(key);
      if (!fold.contains(input) || input.disabled || input.closest('[hidden]')) return '';
      if (input.value === defaultSettings[key] || key === 'shapeUse') return '';
      if (key === 'abilityImage') return '特殊能力の全身画像';
      if (key === 'turnaround') return '360°ターンアラウンド';
      return input.options ? input.selectedOptions[0].text : input.value.trim();
    });
    return [fold.id === 'foldSheet' ? 'オン' : '', ...names, ...settings];
  };
  for (const fold of folds)
    fold.querySelector('.picked').textContent = picked(fold).filter(Boolean).join('・');
  $('foldSheet').classList.toggle('on', s.characterSheet);
}
function render() {
  showTurnSettings();
  const state = getState();
  showSheetSettings(state.characterSheet);
  showSettingsWarnings(state);
  showPromptWarnings(state);
  showPicked(state);
  const p = prompts(state);
  $('output').value = p[mode];
  $('turnOutput').value = p.turn;
  $('turnBox').hidden = !p.turn;
  $('abilityOutput').value = p.ability;
  $('abilityBox').hidden = !p.ability;
  $('sheetHeading').hidden = !p.turn && !p.ability;
  $('shapeDetails').hidden = state.shapeUse !== 'on';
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
    [originalFieldCount, shapeIndex, definitions.length].includes(s.values.length) &&
    s.values.every((v) => v && typeof v.selected === 'string' && typeof v.custom === 'string') &&
    [
      'background',
      'sheetBackground',
      'turnaround',
      'turnModel',
      'turnResolution',
      ...subFields,
      'bodySize',
      'detailLevel',
    ].every(
      (key) =>
        s[key] === undefined ||
        [...$(key).options].some((option) => option.value === s[key]) ||
        (key === 'turnModel' && retiredTurnModels.includes(s[key])),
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
    [...r.state.values.slice(0, 2), ...r.state.values.slice(originalFieldCount, shapeIndex)]
      .map((v) => v.custom || v.selected)
      .filter(Boolean)
      .join(' × ') || '未設定'
  );
}
function showHistory() {
  const box = $('history');
  box.replaceChildren();
  $('foldHistory').querySelector('.picked').textContent = history.length + '件';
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
  const sheet = $('characterSheet').checked;
  definitions.forEach((d, i) => {
    if (i === shapeIndex && $('shapeUse').value !== 'on') return;
    if (!$('l' + i).checked && !(sheet && conflictingField(d))) {
      const options = d.options.filter((o) => !(sheet && conflictingOption(d, o.ja)));
      const pick = () => options[Math.floor(Math.random() * options.length)].ja;
      // 複数選択の項目は1〜2個を選ぶ
      setSelected(i, d.multiple && Math.random() < 0.5 ? pick() + separator + pick() : pick());
      $('c' + i).value = '';
    }
  });
  render();
  notice('新しい組み合わせを作成しました。');
};
$('sheetNote').textContent =
  [...sheetViews.body, ...sheetViews.face, sheetViews.threat].map(([ja]) => ja).join('／') +
  ' を1枚に並べます。グレーの項目は設定シートと矛盾するため使いません。Midjourney設定は横長（16:9）・Chaos 0・Weird 0に固定します。オフにすると元に戻ります。';
$('sheetButton').onclick = () => {
  const on = !$('characterSheet').checked;
  if (on) useSheetMidjourney();
  else {
    for (const [key, value] of Object.entries(beforeSheet)) $(key).value = value;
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
        ...Object.fromEntries([...turnFields, ...subFields].map((name) => [name, $(name).value])),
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
        ...subFields,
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
$('abilityCopy').onclick = () => copyFrom('abilityOutput', 'abilityNotice');
$('openTurn').href = turnaround.url;
$('download').onclick = () =>
  file('yokai-prompt.txt', '\ufeff' + $('output').value, 'text/plain;charset=utf-8');
$('turnDownload').onclick = () =>
  file('yokai-turnaround.txt', '\ufeff' + $('turnOutput').value, 'text/plain;charset=utf-8');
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
const allOpen = () => folds.every((fold) => fold.open);
$('foldAll').onclick = () => {
  const open = !allOpen();
  for (const fold of folds) fold.open = open;
};
for (const fold of folds)
  fold.addEventListener('toggle', () => {
    $('foldAll').textContent = allOpen() ? 'すべて閉じる' : 'すべて開く';
  });
render();
showHistory();
