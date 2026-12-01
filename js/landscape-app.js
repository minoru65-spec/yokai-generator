// 空間ロケハンの画面処理とプロンプト組み立て。
// 選択肢データは js/landscape-data.js にあり、このファイルより先に読み込まれます。
'use strict';

const locked = new Set();
const select = {};
const alwaysKeep = ['ratio', 'resolution'];
const useSpaces = [0, 2, 3, 4];
const $ = (id) => document.getElementById(id);
let model = 'mid';

function makeLock(key, title) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.lock = key;
  button.textContent = '鍵';
  button.setAttribute('aria-label', title + 'を固定');
  button.setAttribute('aria-pressed', 'false');
  return button;
}

for (const [key, [title, group, options]] of Object.entries(fields)) {
  const field = document.createElement('div');
  const label = document.createElement('label');
  const control = document.createElement('div');
  const input = document.createElement('select');
  label.htmlFor = input.id = key;
  label.textContent = title;
  control.className = 'control';
  if (optionGroups[key]) {
    for (const [group, groupOptions] of optionGroups[key]) {
      const optgroup = document.createElement('optgroup');
      optgroup.label = group;
      for (const [name] of groupOptions) optgroup.append(new Option(name));
      input.append(optgroup);
    }
  } else {
    for (const [name] of options) input.add(new Option(name));
  }
  control.append(input);
  if (!alwaysKeep.includes(key)) control.append(makeLock(key, title));
  field.append(label, control);
  $(group).append(field);
  select[key] = input;
  input.addEventListener('change', () => {
    if (key === 'use' && !locked.has('space'))
      select.space.selectedIndex = useSpaces[input.selectedIndex];
    render();
  });
}
for (const [key, title] of Object.entries({
  style: '画風だけ',
  palette: '色だけ',
  angle: '視点だけ',
  lens: 'レンズだけ',
  time: '時間帯だけ',
  season: '季節だけ',
  nature: '自然要素だけ',
  extras: 'エキストラ人数だけ',
  focus: 'ピントだけ',
})) {
  $('target').add(new Option(title, key));
}
const themeInputs = themes.map(([name]) => {
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.addEventListener('change', render);
  label.append(input, name);
  $('themes').append(label);
  return input;
});

function chosen(key) {
  return fields[key][2][select[key].selectedIndex];
}

function resolveFinish(style, palette, contrast) {
  const notices = [];
  if (style[3] === 'mono') {
    const monochrome = fields.palette[2].find((option) => option[0] === '白黒');
    if (palette !== monochrome) notices.push('硬調モノクロに合わせて白黒を適用');
    if (contrast[0] !== '強め') notices.push('硬調モノクロに合わせて強い明暗差を適用');
    return {
      palette: monochrome,
      paletteEn: '',
      paletteJa: '',
      contrastEn: '',
      contrastJa: '',
      notices,
    };
  }
  if (style[3] === 'cmyk') {
    if (palette[0] !== '自然な色') notices.push('4色版ズレに合わせてCMYKの色再現を適用');
    return {
      palette: fields.palette[2][0],
      paletteEn: '',
      paletteJa: '',
      contrastEn: contrast[1],
      contrastJa: contrast[2],
      notices,
    };
  }
  if (style[3] === 'duotone') {
    const spot = fields.palette[2].find((option) => option[0] === 'ビビッドな特色風');
    if (palette !== spot) notices.push('ダブルトーンに蛍光ピンクと濃紺の2色を適用');
    return {
      palette: spot,
      paletteEn: 'fluorescent magenta and deep navy as the two inks',
      paletteJa: '2色のインクは蛍光ピンクと濃紺',
      contrastEn: contrast[1],
      contrastJa: contrast[2],
      notices,
    };
  }
  return {
    palette,
    paletteEn: palette[1],
    paletteJa: palette[2],
    contrastEn: contrast[1],
    contrastJa: contrast[2],
    notices,
  };
}

function render() {
  const values = Object.fromEntries(Object.keys(fields).map((key) => [key, chosen(key)]));
  const {
    era,
    region,
    place,
    condition,
    time,
    weather,
    season,
    nature,
    extras,
    style,
    palette,
    contrast,
    detail,
    lens,
    angle,
    focus,
    effect,
    light,
    use,
    space,
    ratio,
    resolution,
  } = values;
  const activeThemes = themes.filter((_, index) => themeInputs[index].checked);
  const [partsWide, partsHigh] = ratio[1].split(':').map(Number);
  const longSide = Number(resolution[1]);
  const scale = longSide / Math.max(partsWide, partsHigh);
  const dimensions = Math.round(partsWide * scale) + ' × ' + Math.round(partsHigh * scale);
  const [negativeSpaceEn, negativeSpaceJa] = spaceText[select.use.selectedIndex];
  const scene = [era[0], region[1] && region[0], place[1] && place[0]]
    .filter(Boolean)
    .join(' × ');
  const locationEn =
    place[1] && region[1] ? place[1] + ' in ' + region[1] : place[1] || region[1];
  const hasExtras = select.extras.selectedIndex > 0;
  const vacantWithExtras = hasExtras && condition[1].startsWith('vacant,');
  const conditionEn = vacantWithExtras ? 'quiet setting, traces of recent use' : condition[1];
  const conditionJa = vacantWithExtras ? '使われた痕跡が残る、静かな空間' : condition[2];
  const indoorsInVehicle = place[0].startsWith('車内（');
  const outsideAngle =
    indoorsInVehicle && ['２階・屋上から', '低空ドローン', '高空ドローン'].includes(angle[0]);
  const view = outsideAngle ? fields.angle[2][0] : angle;
  const finish = resolveFinish(style, palette, contrast);
  const notices = finish.notices;
  const monoFringing = style[3] === 'mono' && effect[0] === '周辺の色にじみ';
  if (vacantWithExtras)
    notices.push('エキストラ人数を優先し、空間の状態を「静かな空間」として出力');
  if (outsideAngle) notices.push('車内に合わせて目線の高さを適用');
  if (monoFringing) notices.push('硬調モノクロに合わせて周辺の色にじみを省略');
  const natureEn =
    nature[1] && (indoorsInVehicle ? nature[1] + ' visible through the windows' : nature[1]);
  const natureJa = nature[2] && (indoorsInVehicle ? '車窓の外に' + nature[2] : nature[2]);
  const weatherEn =
    weather[1] && (indoorsInVehicle ? 'outside the vehicle: ' + weather[1] : weather[1]);
  const weatherJa = weather[2] && (indoorsInVehicle ? '車外では、' + weather[2] : weather[2]);
  const detailEn =
    focus === fields.focus[2][0] ? detail[1] : detail[1] + ' within the area in focus';
  const detailJa = focus === fields.focus[2][0] ? detail[2] : 'ピントが合う範囲では、' + detail[2];
  const check = $('prompt-check');
  check.hidden = notices.length === 0;
  check.textContent = notices.length ? 'プロンプトの調整　' + notices.join('。') + '。' : '';
  $('scene').textContent = scene;
  $('summary').textContent =
    [
      season[2],
      conditionJa,
      time[2],
      weatherJa,
      natureJa,
      extras[2],
      ...activeThemes.map((theme) => theme[2]),
    ]
      .filter(Boolean)
      .join('。') + '。';
  $('size').textContent = '仕上げ目標　' + resolution[0] + ' · ' + dimensions + ' px';

  const diagram = $('diagram');
  const reserve = $('reserve');
  diagram.style.aspectRatio = partsWide + '/' + partsHigh;
  diagram.style.width = 'min(100%, ' + (255 * partsWide) / partsHigh + 'px)';
  diagram.style.setProperty('--sky', finish.palette[3]);
  diagram.style.setProperty('--ground', finish.palette[4]);
  diagram.setAttribute(
    'aria-label',
    '構図ガイド、' + ratio[0] + '、' + view[0] + '、余白' + space[0],
  );
  reserve.hidden = !space[3];
  reserve.className = 'reserve ' + space[3];
  reserve.textContent = space[3] ? (select.use.selectedIndex === 0 ? '余白' : use[0]) : '';

  const compositionEn = space[1] ? negativeSpaceEn + ' ' + space[1] : '';
  const compositionJa = space[2]
    ? '画面の' + space[2] + 'に' + negativeSpaceJa + 'を確保してください。'
    : '';
  const extrasEn = hasExtras
    ? extras[1] +
      (space[1] ? ' outside the reserved space' : '') +
      ', environment remains the main subject'
    : extras[1];
  const extrasJa = hasExtras
    ? '背景を主役にし、エキストラは' + (space[2] ? '余白を避けて' : '') + '配置してください。'
    : '';
  const isPhoto = photoStyles.includes(style[0]);
  const english = [
    isPhoto && photoText.lead,
    use[1],
    [locationEn, era[1]].filter(Boolean).join(', '),
    season[1],
    conditionEn,
    time[1],
    weatherEn,
    natureEn,
    ...activeThemes.map((theme) => theme[1]),
    style[1],
    isPhoto && photoText.en,
    finish.paletteEn,
    finish.contrastEn,
    detailEn,
    view[1],
    lens[1],
    focus[1],
    !monoFringing && effect[1],
    light[1],
    compositionEn,
    extrasEn,
    'no legible text, no logos',
  ]
    .filter(Boolean)
    .join(', ');
  const japanese = [
    scene + (isPhoto ? 'のロケハン写真' : 'の背景画像') + 'を作ってください。' + use[2] + '。' + $('summary').textContent,
    '仕上がりは' +
      style[2] +
      '。' +
      [finish.paletteJa, finish.contrastJa, detailJa].filter(Boolean).join('。') +
      '。' +
      (isPhoto ? photoText.ja : ''),
    [view[2], lens[2], focus[2], !monoFringing && effect[2], light[2]].filter(Boolean).join('。') +
      '。',
    compositionJa + extrasJa + '読める文字やロゴは描かないでください。',
    '画面比率は' +
      ratio[1] +
      '。仕上げ時の目標サイズは' +
      dimensions +
      ' px（' +
      resolution[0] +
      '相当）です。',
  ].join('\n\n');
  const midParams = ' --ar ' + ratio[1] + (isPhoto ? ' --style raw --no ' + photoText.no : '');
  $('prompt').value = model === 'mid' ? english + midParams : japanese;
  $('feedback').textContent = '';
}

function randomize(key) {
  const control = select[key];
  const offset = 1 + Math.floor(Math.random() * (control.options.length - 1));
  control.selectedIndex = (control.selectedIndex + offset) % control.options.length;
}

function roll(isMix) {
  let changes = 0;
  for (const key of Object.keys(fields)) {
    if (alwaysKeep.includes(key) || locked.has(key) || key === 'space') continue;
    randomize(key);
    changes++;
  }
  if (!locked.has('space')) {
    if (select.use.selectedIndex) select.space.selectedIndex = useSpaces[select.use.selectedIndex];
    else randomize('space');
    changes++;
  }
  if (!locked.has('themes')) {
    const picks = themes.map((_, index) => index);
    const first = isMix
      ? 2 + Math.floor(Math.random() * 2)
      : Math.floor(Math.random() * picks.length);
    picks.splice(first, 1);
    const second = Math.random() < 0.45 ? picks[Math.floor(Math.random() * picks.length)] : -1;
    themeInputs.forEach((input, index) => {
      input.checked = index === first || index === second;
    });
    changes++;
  }
  render();
  $('roll-feedback').textContent = changes
    ? changes + '項目を抽選しました。'
    : '設定がすべて固定されています。';
}

for (const button of document.querySelectorAll('[data-lock]')) {
  button.addEventListener('click', () => {
    const key = button.dataset.lock;
    const pin = !locked.has(key);
    if (pin) locked.add(key);
    else locked.delete(key);
    button.setAttribute('aria-pressed', String(pin));
    button.textContent = pin ? '固定' : '鍵';
    $('roll-feedback').textContent = '';
  });
}
for (const button of document.querySelectorAll('[data-model]')) {
  button.addEventListener('click', () => {
    model = button.dataset.model;
    document
      .querySelectorAll('[data-model]')
      .forEach((tab) => tab.setAttribute('aria-pressed', String(tab === button)));
    render();
  });
}
for (const button of document.querySelectorAll('[data-palette]')) {
  button.addEventListener('click', () => {
    select.palette.selectedIndex = fields.palette[2].findIndex(
      (option) => option[0] === button.dataset.palette,
    );
    select.contrast.selectedIndex = Number(button.dataset.contrast);
    render();
  });
}
$('roll').addEventListener('click', () => roll(false));
$('mix').addEventListener('click', () => roll(true));
$('reroll').addEventListener('click', () => {
  const key = $('target').value;
  if (locked.has(key)) {
    $('roll-feedback').textContent = fields[key][0] + 'は固定されています。';
    return;
  }
  randomize(key);
  render();
  $('roll-feedback').textContent = fields[key][0] + 'を振り直しました。';
});
$('copy').addEventListener('click', async () => {
  const prompt = $('prompt');
  try {
    await navigator.clipboard.writeText(prompt.value);
  } catch {
    prompt.focus();
    prompt.select();
    if (!document.execCommand?.('copy')) {
      $('feedback').textContent = '選択した文章を手動でコピーしてください。';
      return;
    }
  }
  $('feedback').textContent = 'コピーしました。';
});
render();
