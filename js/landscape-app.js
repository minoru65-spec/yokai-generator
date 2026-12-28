// 空間ロケハンの画面処理とプロンプト組み立て。
// 選択肢データ（landscape-data.js、landscape-place-data.js、landscape-prop-data.js）は、このファイルより先に読み込まれます。
'use strict';

const locked = new Set();
const select = {};
const alwaysKeep = ['ratio', 'resolution'];
const useSpaces = [0, 2, 3, 4];
const $ = (id) => document.getElementById(id);
const allFields = { ...fields, ...stillFields };
const NONE = '指定なし';
let model = 'mid';
let mode = 'scene';
let variants = [];
let variantIndex = 0;

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const chance = (rate) => Math.random() < rate;

// ---- 条件（データの記号）の判定 ----
const eraNames = ['古代', '中世', '19世紀', '1920年代', '1950年代', '1970年代', '1990年代', '現代', '近未来', '遠未来'];
const words = (text) => (text || '').split(' ').filter(Boolean);
const has = (rule, word) => words(rule).includes(word);

// context: { era, region, season, snow, grade, inside, area }。inside は true 屋内 / false 屋外 / null どちらも可。
function fits(rule, context) {
  const rank = eraNames.indexOf(context.era);
  return words(rule).every((word) => {
    const era = word.match(/^e(\d?)-(\d?)$/);
    if (era) return rank < 0 || (rank >= Number(era[1] || 0) && rank <= Number(era[2] || 9));
    if (word === 'in') return context.inside !== false;
    if (word === 'out') return context.inside !== true;
    if (/^g\d+$/.test(word)) return !context.grade || word.includes(context.grade);
    const names = word.slice(1).split('|');
    if (word === 'r極地') return context.region === '極地';
    if (word[0] === 'r') return [NONE, '架空地域'].includes(context.region) || names.includes(context.region);
    if (/^s[春夏秋冬]/.test(word)) {
      if (context.snow && !names.includes('冬')) return false;
      return !context.season || context.season === NONE || names.includes(context.season);
    }
    if (/^a[^a-z]/.test(word)) return !context.area || context.area === NONE || names.includes(context.area);
    return true;
  });
}

// ---- 入力欄 ----
function makeLock(key, title) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.lock = key;
  button.textContent = '鍵';
  button.setAttribute('aria-label', title + 'を固定');
  button.setAttribute('aria-pressed', 'false');
  return button;
}

function addOptions(input, groups) {
  for (const [name, options] of groups) {
    let parent = input;
    if (name) {
      parent = document.createElement('optgroup');
      parent.label = name;
      input.append(parent);
    }
    for (const [option] of options) parent.append(new Option(option));
  }
}

const propList = Object.entries(props).flatMap(([category, list]) =>
  list.map(([ja, noun, rule, plural]) => ({ ja, noun, rule: rule || '', plural: plural || noun + 's', category })),
);
const propByName = new Map(propList.map((item) => [item.ja, item]));
const motifGroups = [
  ...Object.entries(motifs),
  ['アイテム', props['アイテム'].filter((item) => !has(item[2], 'big'))],
  ['小物・置物', props['小物・置物'].filter((item) => !has(item[2], 'big'))],
  ['植物', props['植物'].filter((item) => has(item[2], 'pot'))],
];
const motifList = motifGroups.flatMap(([, list]) => list);
stillFields.smain[2] = motifList;
for (const key of ['ssub1', 'ssub2', 'ssub3']) stillFields[key][2] = [['なし', ''], ...motifList];

// ---- 空間の状態（複数選択） ----
// 同時に選ぶと矛盾する組み合わせ。片方を選ぶと、もう片方は自動で外れます。
const conditionClash = [
  ['整った空間', '廃墟'],
  ['整った空間', '老朽化'],
  ['整った空間', '水没'],
  ['整った空間', '植物に覆われた'],
  ['整った空間', '炎上'],
  ['炎上', '水没'],
  ['炎上', '植物に覆われた'],
  ['炎上', '雲海'],
  ['水没', '雲海'],
];
const clashes = (a, b) => conditionClash.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
let conditionInputs = [];
const conditionList = () => fields.condition[2].filter((_, index) => conditionInputs[index].checked);
const conditionNames = () => conditionList().map(([name]) => name);
function setConditions(names) {
  fields.condition[2].forEach(([name], index) => {
    conditionInputs[index].checked = names.includes(name);
  });
}
// 候補から1つ、ときどき矛盾しないもう1つを選びます。
function pickConditions(pool) {
  const first = pick(pool);
  if (!first) return [];
  const more = pool.filter((name) => name !== first && name !== '整った空間' && !clashes(name, first));
  return first !== '整った空間' && more.length && chance(0.3) ? [first, pick(more)] : [first];
}

for (const [key, [title, group, options]] of Object.entries(allFields)) {
  const field = document.createElement('div');
  if (key === 'condition') {
    const caption = document.createElement('div');
    const control = document.createElement('div');
    const checks = document.createElement('div');
    caption.className = 'caption';
    caption.id = 'condition-label';
    caption.textContent = title + '（複数選べます）';
    control.className = 'control';
    checks.className = 'checks';
    checks.id = 'condition';
    checks.setAttribute('role', 'group');
    checks.setAttribute('aria-labelledby', 'condition-label');
    conditionInputs = options.map(([name]) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.value = name;
      input.addEventListener('change', () => {
        if (input.checked) {
          conditionInputs.forEach((other) => {
            if (clashes(other.value, name)) other.checked = false;
          });
        }
        update();
      });
      label.append(input, name);
      checks.append(label);
      return input;
    });
    control.append(checks, makeLock(key, title));
    field.className = 'wide';
    field.append(caption, control);
    $(group).append(field);
    continue;
  }
  const label = document.createElement('label');
  const control = document.createElement('div');
  const input = document.createElement('select');
  label.htmlFor = input.id = key;
  label.textContent = title;
  control.className = 'control';
  if (key === 'smain') addOptions(input, motifGroups);
  else if (key.startsWith('ssub')) addOptions(input, [['', [['なし']]], ...motifGroups]);
  else addOptions(input, optionGroups[key] || [['', options]]);
  control.append(input);
  if (!alwaysKeep.includes(key)) control.append(makeLock(key, title));
  field.append(label, control);
  if (['use', 'space'].includes(key)) field.dataset.sceneOnly = '';
  $(group).append(field);
  select[key] = input;
  input.addEventListener('change', () => {
    if (key === 'use' && !isLocked('space')) select.space.selectedIndex = useSpaces[input.selectedIndex];
    if (key.startsWith('ssub') && input.selectedIndex && chosen('sarrange')[0] === '中央に1点') setValue('sarrange', '三角構図');
    if (key === 'smain') $('still-free').value = '';
    update();
  });
}
for (const [key, title] of Object.entries({
  grade: 'グレードだけ',
  view: '見せる範囲だけ',
  area: '具体的な場所だけ',
  style: '画風だけ',
  palette: '色だけ',
  angle: 'カメラアングルだけ',
  facing: '見る方向だけ',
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
  return allFields[key][2][select[key].selectedIndex];
}

function setValue(key, name) {
  const index = allFields[key][2].findIndex((option) => option[0] === name);
  if (index >= 0) select[key].selectedIndex = index;
}

// 「具体的な場所」を固定したら、その前提になる場所と範囲も固定したものとして扱います。
function isLocked(key) {
  if (locked.has(key)) return true;
  if (['place', 'view'].includes(key) && locked.has('area') && chosen('area')[1]) return true;
  return false;
}

// ---- 場所に合わせた選択肢の入れ替え ----
const isVehicle = (place) => place.startsWith('車内（');

function baseContext() {
  const place = chosen('place')[0];
  return {
    era: chosen('era')[0],
    region: chosen('region')[0],
    season: chosen('season')[0],
    snow: chosen('weather')[0] === '降雪',
    grade: buildings[place] ? chosen('grade')[1] : '',
  };
}

function areasOf(place, view, context) {
  return (buildings[place]?.views[view] || []).filter((area) => fits(area[2], context));
}

function insideOf(place, view, area) {
  if (isVehicle(place)) return true;
  if (!buildings[place]) {
    if (has(placeRules[place], 'indoor')) return true;
    return place === NONE || has(placeRules[place], 'semi') ? null : false;
  }
  if (view === '内観') return has(area[2], 'open') ? null : true;
  if (view === 'エントランス') return has(area[2], 'hall') ? null : false;
  return view === '外観' ? false : null;
}

function replaceOptions(key, options) {
  const current = chosen(key)?.[0];
  fields[key][2] = options;
  select[key].replaceChildren(...options.map(([name]) => new Option(name)));
  select[key].selectedIndex = Math.max(0, options.findIndex((option) => option[0] === current));
}

function refreshPlace() {
  const place = chosen('place')[0];
  const building = buildings[place];
  replaceOptions('view', [[NONE, ''], ...Object.keys(building?.views || {}).map((view) => [view, view])]);
  const view = chosen('view')[0];
  const options = areasOf(place, view, baseContext());
  const current = chosen('area');
  const all = building?.views[view] || [];
  if (locked.has('area') && all.includes(current) && !options.includes(current)) options.push(current);
  replaceOptions('area', [[NONE, ''], ...options]);
  for (const key of ['grade', 'view', 'area']) select[key].closest('.control').parentElement.hidden = !building;
  select.area.closest('.control').parentElement.hidden = !building || !chosen('view')[1];
}

// ---- 味付け ----
const propRows = {};
for (const category of Object.keys(props)) {
  const row = document.createElement('div');
  const line = document.createElement('div');
  const modeInput = document.createElement('select');
  const itemInput = document.createElement('select');
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  const grid = document.createElement('div');
  const caption = document.createElement('div');
  row.className = 'prop';
  line.className = 'prop-row';
  caption.className = 'caption';
  caption.textContent = category;
  modeInput.setAttribute('aria-label', category + 'の決め方');
  itemInput.setAttribute('aria-label', category);
  for (const [value, text] of [['none', 'なし'], ['auto', 'まるっと'], ['self', '自分で選ぶ']]) {
    modeInput.add(new Option(text, value));
  }
  const keys = ['count', 'position', { 動物: 'motion', 植物: 'growth' }[category] || 'state', 'presence'];
  const extra = {};
  grid.className = 'grid';
  for (const key of keys) {
    const cell = document.createElement('div');
    const label = document.createElement('label');
    const input = document.createElement('select');
    input.id = label.htmlFor = 'prop-' + Object.keys(props).indexOf(category) + '-' + key;
    label.textContent = propDetails[key][0];
    for (const [name] of propDetails[key][1]) input.add(new Option(name));
    input.addEventListener('change', render);
    cell.append(label, input);
    grid.append(cell);
    extra[key] = input;
  }
  summary.textContent = '細かく設定';
  details.append(summary, grid);
  line.append(modeInput, itemInput, makeLock('prop:' + category, category));
  row.append(caption, line, details);
  // 建造物は場所と一緒に決めるものなので、「舞台」に置きます。
  $(category === '建造物' ? 'structure' : 'props').append(row);
  propRows[category] = { modeInput, itemInput, details, extra, item: null };
  modeInput.addEventListener('change', () => {
    const state = propRows[category];
    state.mixed = false;
    if (modeInput.value === 'auto') state.item = null;
    if (modeInput.value === 'self' && !state.item) state.item = suitable(category)[0] || propList.find((item) => item.category === category);
    update();
  });
  itemInput.addEventListener('change', () => {
    propRows[category].item = propByName.get(itemInput.value) || null;
    update();
  });
}

function propContext() {
  const area = chosen('area');
  return {
    ...baseContext(),
    area: area[0],
    inside: insideOf(chosen('place')[0], chosen('view')[0], area),
  };
}

const deadConditions = ['廃墟', '水没', '炎上'];
function suitable(category) {
  const context = propContext();
  const conditions = conditionNames();
  const dead = conditions.some((name) => deadConditions.includes(name));
  const tight = has(chosen('area')[2], 'tight');
  const living = category === '動物' || category === '植物';
  const place = chosen('place')[0];
  const noWindow = has(chosen('area')[2], 'nowin') || has(placeRules[place], 'nowin');
  return words((category === '建造物' ? placeStructures : placeProps)[place])
    .map((name) => propByName.get(name))
    .filter((item) => item.category === category && fits(item.rule, context))
    .filter((item) => !(living && context.region === '極地' && !has(item.rule, 'r極地')))
    .filter((item) => !(dead && has(item.rule, 'fresh')))
    .filter((item) => !(noWindow && has(item.rule, 'win')))
    .filter((item) => !(tight && ['建造物', '設置物'].includes(category) && !/(^| )a[^a-z]/.test(item.rule)))
    .filter(() => !(conditions.includes('炎上') && living))
    .filter(() => !(conditions.includes('水没') && ['アイテム', '小物・置物'].includes(category)));
}

function refreshProps() {
  for (const [category, state] of Object.entries(propRows)) {
    const options = suitable(category);
    const way = state.modeInput.value;
    if (way === 'none') state.item = null;
    // 固定した味付けは、場所が変わっても入れ替えません。
    if (way === 'auto' && !state.mixed && !options.includes(state.item) && !(locked.has('prop:' + category) && state.item)) {
      state.item = pick(options) || null;
    }
    const groups = [['この場所に合う', options.map((item) => [item.ja])]];
    const rest = propList.filter((item) => item.category === category && !options.includes(item));
    if ($('all-props').checked) groups.push(['そのほか', rest.map((item) => [item.ja])]);
    else if (state.item && !options.includes(state.item)) groups.push(['選択中', [[state.item.ja]]]);
    state.itemInput.replaceChildren();
    if (!state.item) state.itemInput.add(new Option(way === 'auto' ? '合う候補なし' : '—', ''));
    addOptions(state.itemInput, groups.filter(([, list]) => list.length));
    state.itemInput.value = state.item ? state.item.ja : '';
    state.itemInput.disabled = way !== 'self';
    state.details.hidden = way === 'none';
  }
}

// ---- ごみ・汚れ・ダメージ ----
const damageInputs = {};
for (const [key, [title, options]] of Object.entries(damageLevels)) {
  const cell = document.createElement('div');
  const label = document.createElement('label');
  const input = document.createElement('select');
  input.id = label.htmlFor = 'damage-' + key;
  label.textContent = title;
  for (const [name] of options) input.add(new Option(name));
  input.addEventListener('change', render);
  cell.append(label, input);
  $('damage-levels').append(cell);
  damageInputs[key] = input;
}
const damageChecks = new Map();
for (const [title, place] of [['屋外', 'out'], ['屋内', 'in'], ['屋外・屋内どちらでも', '']]) {
  const caption = document.createElement('div');
  const group = document.createElement('div');
  caption.className = 'caption';
  caption.textContent = title;
  group.className = 'checks';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'ごみ・汚れ・ダメージ ' + title);
  for (const [name, , rule] of damages) {
    const side = words(rule).find((word) => word === 'in' || word === 'out') || '';
    if (side !== place) continue;
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.addEventListener('change', update);
    label.append(input, name);
    group.append(label);
    damageChecks.set(name, input);
  }
  $('damage-items').append(caption, group);
}
let damagePicked = [];
let damageKey = '';

// おまかせの強さと割合。空間の状態から決めます。
function autoDamageLevels() {
  const names = conditionNames();
  if (names.some((name) => ['廃墟', '炎上'].includes(name))) return ['強い', '全体に'];
  if (names.some((name) => ['老朽化', '水没', '植物に覆われた'].includes(name))) return ['中くらい', 'ところどころ'];
  if (names.includes('整った空間')) return ['弱い', '一部だけ'];
  return ['弱い', 'ところどころ'];
}

function damageLevel(key) {
  const options = damageLevels[key][1];
  const index = damageInputs[key].selectedIndex;
  if (index > 0) return options[index];
  const name = autoDamageLevels()[key === 'strength' ? 0 : 1];
  return options.find((option) => option[0] === name);
}

function refreshDamage(force) {
  const mode = $('damage-mode').value;
  const context = propContext();
  // 商店街などの屋外中心の場所で範囲を決めていないときは、屋外の候補から選びます。
  if (context.inside === null && buildings[chosen('place')[0]]?.outer && !chosen('view')[1]) context.inside = false;
  const candidates = damages.filter(([, , rule]) => fits(rule, context));
  const key = [context.inside, context.era, chosen('place')[0], chosen('view')[0], chosen('area')[0]].join('|');
  if (mode === 'auto') {
    const stale = key !== damageKey || !damagePicked.length || damagePicked.some((item) => !candidates.includes(item));
    if (force || (stale && !(locked.has('damage') && damagePicked.length))) {
      const pool = [...candidates].sort(() => Math.random() - 0.5);
      damagePicked = pool.slice(0, 2 + Math.floor(Math.random() * 3));
    }
  } else if (mode === 'self') {
    damagePicked = damages.filter(([name]) => damageChecks.get(name).checked);
  } else damagePicked = [];
  damageKey = key;
  $('damage-items').hidden = mode !== 'self';
  $('damage-levels').hidden = mode === 'none';
  $('damage-reroll').hidden = mode !== 'auto';
  const [strength, ratio] = [damageLevel('strength'), damageLevel('ratio')];
  $('damage-note').textContent =
    mode === 'none'
      ? '場面に合うごみ・汚れ・傷みを、強さと割合を決めて加えられます。'
      : damagePicked.length
        ? (mode === 'auto' ? '場面に合わせて選びました：' : '選択中：') +
          damagePicked.map(([name]) => name).join('、') +
          '（強さ：' + strength[0] + '、割合：' + ratio[0] + '）'
        : '下の候補から選んでください。';
}

function chooseDamage() {
  if (locked.has('damage')) return;
  const worn = conditionNames().some((name) => ['廃墟', '老朽化', '植物に覆われた', '水没', '炎上'].includes(name));
  $('damage-mode').value = worn || chance(0.15) ? 'auto' : 'none';
  for (const input of Object.values(damageInputs)) input.selectedIndex = 0;
  damagePicked = [];
}

// inside が true / false のときは、屋内・屋外に合わない物を外します（建物一式の連作用）。
function describeDamage(inside) {
  const items = damagePicked.filter(
    ([, , rule]) => inside === undefined || fits(words(rule).filter((word) => ['in', 'out'].includes(word)).join(' '), { inside }),
  );
  if (!items.length) return null;
  const strength = damageLevel('strength');
  const ratio = damageLevel('ratio');
  return {
    en: 'signs of litter, grime and wear, ' + strength[1] + ', ' + ratio[1] + ': ' + items.map(([, en]) => en).join(', '),
    ja:
      'ごみ・汚れ・ダメージとして' +
      items.map(([name]) => name).join('、') +
      'を加える（強さは' + strength[0] + '、割合は' + ratio[0] + '）',
  };
}

function withArticle(noun) {
  if (/^(hour|[aio]|e(?!u)|u(?!ni|s))/i.test(noun)) return 'an ' + noun;
  return 'a ' + noun;
}

function nounPhrase(item, adjective, count) {
  const front = adjective ? adjective + ' ' : '';
  if (has(item.rule, 'mass')) return front + item.noun + (count === 'many' ? ' in abundance' : '');
  if (count === 'few') return 'two or three ' + front + item.plural;
  if (count === 'many') return 'many ' + front + item.plural;
  return (count === 'one' ? 'one ' + front + item.noun : withArticle(front + item.noun));
}

// 自由入力は「日本語 / English」と書くと、形式に合わせて使い分けます。
function freeText(id) {
  const value = $(id).value.trim();
  if (!value) return null;
  const [ja, en] = value.split(/\s*[\/／]\s*/);
  return { ja: ja || en, en: en || ja, needsEnglish: !en && /[^\x00-\x7f]/.test(ja) };
}

function describeProps(space, inside, notices, onlyChosen) {
  const list = [];
  for (const [category, state] of Object.entries(propRows)) {
    const { item, extra } = state;
    if (!item || (onlyChosen && state.modeInput.value !== 'self')) continue;
    if (inside !== undefined && !fits(words(item.rule).filter((word) => ['in', 'out'].includes(word)).join(' '), { inside })) continue;
    const value = (key) => (extra[key] ? propDetails[key][1][extra[key].selectedIndex] : ['', '']);
    const count = value('count');
    const state2 = value('state');
    let position = value('position');
    let motion = value('motion');
    if (position[1] && position[0] === space) {
      notices.push('余白と重なるため、' + item.ja + 'の位置指定を省略');
      position = ['', ''];
    }
    if (motion[0] === '飛ぶ' && !has(item.rule, 'fly')) {
      notices.push(item.ja + 'は飛べないため、動きの指定を省略');
      motion = ['', ''];
    }
    const growth = value('growth');
    const presence = value('presence');
    const notes = [
      count[1] && '数は' + count[0].replace('つ', ''),
      position[1] && position[0],
      state2[1] && state2[0],
      motion[1] && motion[0],
      growth[1] && growth[0],
      presence[1] && presence[0],
    ].filter(Boolean);
    list.push({
      en: [nounPhrase(item, state2[1], count[1]), motion[1], growth[1], position[1], presence[1]].filter(Boolean).join(' '),
      ja: item.ja + (notes.length ? '（' + notes.join('・') + '）' : ''),
    });
  }
  const free = freeText('prop-free');
  if (free) {
    list.push(free);
    if (free.needsEnglish && model === 'mid') notices.push('自由入力は「日本語 / English」と書くとMidjourneyで安定します');
  }
  if (list.length > 3) notices.push('味付けが' + list.length + '点あります。多いと一部が反映されないことがあります');
  return list;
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

// ---- 風景・建物のプロンプト ----
function gradeText(place, view, area, conditions, context) {
  const building = buildings[place];
  if (!building || !context.grade) return [];
  const level = Number(context.grade) - 1;
  const tight = has(area[2], 'tight');
  const outside = view === '外観' || view === 'エントランス';
  const list = [];
  if (!tight) {
    list.push(outside && !building.outer ? gradeExterior[level] : building.grades[level].slice(2));
    const style = gradeStyles.find(
      ([rule]) => ![NONE, '架空地域'].includes(context.region) && eraNames.includes(context.era) && fits(rule, context),
    );
    if (level === 0 && style && !plainStyleBuildings.includes(place)) list.push(style.slice(1));
  }
  const ruined = conditions.includes('廃墟');
  const result = list.map(([ja, en]) => (ruined ? ['かつての' + ja + 'の名残', 'remnants of ' + en] : [ja, en]));
  if (view === '内観' && !has(area[2], 'open')) {
    if (!tight) result.push(gradeSpace[level]);
    if (!conditions.some((name) => ['廃墟', '水没', '植物に覆われた', '炎上'].includes(name))) {
      const rank = eraNames.indexOf(context.era);
      result.push(gradeLight[rank >= 0 && rank <= 2 ? 'flame' : 'electric'][level]);
    }
  }
  return result;
}

function buildScene(viewName, area, series) {
  const values = Object.fromEntries(Object.keys(fields).filter((key) => key !== 'condition').map((key) => [key, chosen(key)]));
  const { era, region, place, time, weather, season, nature, extras, style, palette, contrast } = values;
  const { lsource, detail, lens, angle, facing, focus, effect, light, use, space, ratio, resolution } = values;
  const building = buildings[place[0]];
  const context = baseContext();
  const view = building && viewText[viewName] ? viewName : '';
  const activeThemes = themes.filter((_, index) => themeInputs[index].checked);
  const dimensions = outputSize(ratio, resolution);
  const [negativeSpaceEn, negativeSpaceJa] = spaceText[select.use.selectedIndex];
  const gradeInfo = building && context.grade ? building.grades[Number(context.grade) - 1] : null;
  const placeJa = gradeInfo ? gradeInfo[0] : place[1] && place[0];
  const scene = [era[0], region[1] && region[0], placeJa, view, area[1] && area[0]].filter(Boolean).join(' × ');
  let placeEn = gradeInfo ? gradeInfo[1] : place[1];
  if (view) placeEn = viewText[view][0] + ' ' + withArticle(gradeInfo ? gradeInfo[1] : building.noun);
  else if (gradeInfo) placeEn = withArticle(placeEn);
  // 英語名に Japanese が入る場所では「in Japan」を重ねません。
  const regionEn = region[0] === '日本' && /Japanese/.test(placeEn) ? '' : region[1];
  const locationEn = [area[1], placeEn && regionEn ? placeEn + ' in ' + regionEn : placeEn || regionEn].filter(Boolean).join(', ');

  const finish = resolveFinish(style, palette, contrast);
  const notices = finish.notices;
  const hasExtras = select.extras.selectedIndex > 0;
  const conditions = conditionList();
  const vacantWithExtras = hasExtras && conditions.some((option) => option[1].startsWith('vacant,'));
  const inVehicle = isVehicle(place[0]);
  const indoorPlace = !building && has(placeRules[place[0]], 'indoor');
  const inRoom = (view === '内観' && !has(area[2], 'open')) || indoorPlace;
  const noWindow = inRoom && (has(area[2], 'nowin') || has(placeRules[place[0]], 'nowin'));
  const conditionParts = [];
  for (const [name, en, ja] of conditions) {
    if (hasExtras && name === '無人') conditionParts.push(['quiet setting, traces of recent use', '使われた痕跡が残る、静かな空間']);
    else if (inRoom && name === '雲海') {
      if (noWindow) notices.push('窓のない場所のため、雲海を省略');
      else conditionParts.push(['a sea of clouds outside the windows', '窓の外に雲海が広がる']);
    } else conditionParts.push([en, ja]);
  }
  const conditionEn = conditionParts.map(([en]) => en).join(', ');
  const conditionJa = conditionParts.map(([, ja]) => ja).join('。');
  let viewpoint = angle;
  if ((inVehicle || inRoom) && ['２階・屋上から（俯角30°）', '低空ドローン（俯角45°）', '高空ドローン（俯角60°）'].includes(angle[0])) {
    if (has(area[2], 'atrium') && angle[0] === '２階・屋上から（俯角30°）') {
      viewpoint = ['上階から', 'view looking down from an upper gallery', '上の階から室内を見下ろす'];
      notices.push('室内に合わせて、上の階から見下ろす視点を適用');
    } else {
      viewpoint = fields.angle[2][0];
      notices.push((inVehicle ? '車内' : '室内') + 'に合わせて目線の高さを適用');
    }
  }
  // 真上・真下を向くアングルでは、主役を見る方向は決められないので省きます。
  let facingUsed = facing;
  if (facing[1] && ['真上から俯瞰（90°）', '真下から仰視（90°）'].includes(viewpoint[0])) {
    facingUsed = fields.facing[2][0];
    notices.push(viewpoint[0] + 'のため、見る方向を省略');
  }
  const monoFringing = style[3] === 'mono' && effect[0] === '周辺の色にじみ';
  if (vacantWithExtras) notices.push('エキストラ人数を優先し、空間の状態を「静かな空間」として出力');
  if (monoFringing) notices.push('硬調モノクロに合わせて周辺の色にじみを省略');
  if (noWindow && (weather[1] || nature[1])) notices.push('窓のない場所のため、天候と自然要素を省略');
  const through = (text, en) => {
    if (!text || noWindow) return '';
    if (inVehicle) return en === 'nature' ? text + ' visible through the windows' : 'outside the vehicle: ' + text;
    if (inRoom) return en === 'nature' ? text + ' visible through the windows' : 'outside the windows: ' + text;
    return text;
  };
  const throughJa = (text, kind) => {
    if (!text || noWindow) return '';
    if (inVehicle) return (kind === 'nature' ? '車窓の外に' : '車外では、') + text;
    if (inRoom) return (kind === 'nature' ? '窓の外に' : '窓の外では、') + text;
    return text;
  };
  const deep = ['全体にピント', 'パンフォーカス'].includes(focus[0]);
  const detailEn = deep ? detail[1] : detail[1] + ' within the area in focus';
  const detailJa = deep ? detail[2] : 'ピントが合う範囲では、' + detail[2];
  const grades = gradeText(place[0], view, area, conditions.map(([name]) => name), context);
  const short = $('short').checked;
  const inside = series ? insideOf(place[0], view, area) : undefined;
  const flavors = describeProps(space[0], inside, notices, short);
  const damage = describeDamage(series ? insideOf(place[0], view, area) : undefined);
  const flavorEn = [...flavors.map((item) => item.en), damage?.en];
  const flavorJa = [flavors.length && flavors.map((item) => item.ja).join('、') + 'を場面になじませて配置する', damage?.ja]
    .filter(Boolean)
    .join('。');
  const summary =
    [
      season[2],
      grades.length && grades.map(([ja]) => ja).join('、'),
      conditionJa,
      !noWindow && time[2],
      throughJa(weather[2]),
      throughJa(nature[2], 'nature'),
      flavorJa,
      extras[2],
      ...activeThemes.map((theme) => theme[2]),
    ]
      .filter(Boolean)
      .join('。') + '。';

  const compositionEn = space[1] ? negativeSpaceEn + ' ' + space[1] : '';
  const compositionJa = space[2] ? '画面の' + space[2] + 'に' + negativeSpaceJa + 'を確保してください。' : '';
  const extrasEn = hasExtras
    ? extras[1] + (space[1] ? ' outside the reserved space' : '') + ', environment remains the main subject'
    : extras[1];
  const extrasJa = hasExtras ? '背景を主役にし、エキストラは' + (space[2] ? '余白を避けて' : '') + '配置してください。' : '';
  const isPhoto = photoStyles.includes(style[0]);
  const locationLine = [locationEn, era[1]].filter(Boolean).join(', ');
  const ending = 'no legible text, no logos';
  const english = (
    short
      ? [
          isPhoto && photoText.lead,
          locationLine,
          style[0] !== '写実的' && style[1],
          palette[0] !== '自然な色' && finish.paletteEn,
          ...flavorEn,
          'fitting details, props and atmosphere',
          compositionEn,
          extrasEn,
          ending,
        ]
      : [
          isPhoto && photoText.lead,
          use[1],
          locationLine,
          ...grades.map(([, en]) => en),
          season[1],
          conditionEn,
          !noWindow && time[1],
          through(weather[1]),
          through(nature[1], 'nature'),
          ...flavorEn,
          ...activeThemes.map((theme) => theme[1]),
          style[1],
          isPhoto && photoText.en,
          finish.paletteEn,
          finish.contrastEn,
          detailEn,
          viewpoint[1],
          facingUsed[1],
          lens[1],
          focus[1],
          !monoFringing && effect[1],
          light[1],
          lsource[1],
          compositionEn,
          extrasEn,
          ending,
        ]
  )
    .filter(Boolean)
    .join(', ');
  const opening = scene + (isPhoto ? 'のロケハン写真' : 'の背景画像') + 'を作ってください。';
  const seriesJa = series
    ? '同じ建物を写した連作の「' + view + '」です。前の画像がある場合は参照し、建物の素材・色・様式をそろえてください。'
    : '';
  const sizeJa = '画面比率は' + ratio[1] + '。仕上げ時の目標サイズは' + dimensions + ' px（' + resolution[0] + '相当）です。';
  const japanese = (
    short
      ? [
          opening + seriesJa,
          '仕上がりは' + style[2] + '。' + (palette[0] !== '自然な色' && finish.paletteJa ? finish.paletteJa + '。' : ''),
          (flavorJa ? flavorJa + '。' : '') + 'そのほかの小物、光、雰囲気は、場所に合うように自由に決めてください。',
          extras[2] + '。' + compositionJa + extrasJa + '読める文字やロゴは描かないでください。',
          sizeJa,
        ]
      : [
          opening + seriesJa + use[2] + '。' + summary,
          '仕上がりは' +
            style[2] +
            '。' +
            [finish.paletteJa, finish.contrastJa, detailJa].filter(Boolean).join('。') +
            '。' +
            (isPhoto ? photoText.ja : ''),
          [viewpoint[2], facingUsed[2], lens[2], focus[2], !monoFringing && effect[2], light[2], lsource[2]].filter(Boolean).join('。') + '。',
          compositionJa + extrasJa + '読める文字やロゴは描かないでください。',
          sizeJa,
        ]
  ).join('\n\n');
  return { name: view, mid: english + midParams(ratio, isPhoto), gpt: japanese, scene, summary, notices, finish, viewpoint };
}

// ---- 静物のプロンプト ----
function buildStill(monochrome) {
  const value = Object.fromEntries(Object.keys(allFields).filter((key) => key !== 'condition').map((key) => [key, chosen(key)]));
  const { style, contrast, detail, ratio, resolution } = value;
  const palette = monochrome ? fields.palette[2].find((option) => option[0] === '白黒') : value.palette;
  const finish = resolveFinish(style, palette, contrast);
  const notices = finish.notices;
  const free = freeText('still-free');
  if (free?.needsEnglish && model === 'mid') notices.push('自由入力は「日本語 / English」と書くとMidjourneyで安定します');
  const toItem = ([ja, noun, rule, plural]) => ({ ja, noun, rule: rule || '', plural: plural || noun + 's' });
  const subs = [];
  for (const key of ['ssub1', 'ssub2', 'ssub3']) {
    const option = value[key];
    if (!option[1]) continue;
    if ((!free && option[0] === value.smain[0]) || subs.some((item) => item.ja === option[0])) {
      notices.push('同じモチーフの重複を省略');
    } else subs.push(toItem(option));
  }
  const mainJa = (value.sstate[1] ? value.sstate[0] : '') + (free ? free.ja : value.smain[0]);
  const mainEn = free
    ? [value.sstate[1], free.en].filter(Boolean).join(' ')
    : nounPhrase(toItem(value.smain), value.sstate[1], 'one');
  const names = [mainJa, ...subs.map((item) => item.ja)];
  const subjects = [mainEn, ...subs.map((item) => nounPhrase(item, '', 'one'))];
  let arrange = value.sarrange;
  if (!subs.length && arrange[0] !== '中央に1点') {
    arrange = stillFields.sarrange[2][0];
    notices.push('1点だけなので、中央に据える構図を適用');
  }
  const isPhoto = photoStyles.includes(style[0]);
  const short = $('short').checked;
  const details = ['sgrade', 'ssurface', 'sback'].map((key) => value[key]);
  const camera = ['sshot', 'sfacing', 'slight', 'ssource', 'sshadow', 'sfocus'].map((key) => value[key]).filter((option) => option[1]);
  const subjectEn = subjects.length > 1 ? subjects.slice(0, -1).join(', ') + ' and ' + subjects.at(-1) : subjects[0];
  const inScene = value.spurpose[0] === '空間アイテム';
  const only = inScene
    ? (subs.length ? 'these objects' : 'a single object') + ' as the clear focus'
    : subs.length
      ? 'only these objects'
      : 'a single isolated subject';
  const lead = isPhoto ? 'still life photograph of ' : 'still life artwork of ';
  const ending = ['no people', 'no legible text', 'no logos'];
  const english = (
    short
      ? [
          lead + subjectEn,
          value.spurpose[1],
          style[0] !== '写実的' && style[1],
          palette[0] !== '自然な色' && finish.paletteEn,
          'simple fitting setting and lighting',
          ...ending,
        ]
      : [
          lead + subjectEn,
          only,
          value.spurpose[1],
          details[0][1],
          arrange[1],
          details[1][1],
          details[2][1],
          ...camera.map((option) => option[1]),
          !inScene && 'uncluttered negative space',
          style[1],
          isPhoto && photoText.en,
          finish.paletteEn,
          finish.contrastEn,
          detail[1],
          ...ending,
        ]
  )
    .filter(Boolean)
    .join(', ');
  const summary = [value.spurpose[2], details[0][2], arrange[2], details[1][2], details[2][2]].filter(Boolean).join('。') + '。';
  const opening = names.join('、') + 'の静物' + (isPhoto ? '写真' : '画') + 'を作ってください。';
  const endingJa =
    (inScene ? '主役の物を目立たせ、周りの物は控えめにしてください。人物、' : '指定した物以外、人物、') + '読める文字、ロゴは描かないでください。';
  const sizeJa = '画面比率は' + ratio[1] + '。仕上げ時の目標サイズは' + outputSize(ratio, resolution) + ' px（' + resolution[0] + '相当）です。';
  const finishJa = '仕上がりは' + style[2] + '。' + [finish.paletteJa, finish.contrastJa, detail[2]].filter(Boolean).join('。') + '。';
  const japanese = (
    short
      ? [
          opening + (value.spurpose[2] ? value.spurpose[2] + '。' : ''),
          '仕上がりは' + style[2] + '。' + (palette[0] !== '自然な色' && finish.paletteJa ? finish.paletteJa + '。' : ''),
          '置き方と光は、モチーフに合うようにシンプルに決めてください。' + endingJa,
          sizeJa,
        ]
      : [
          opening + summary,
          camera.map((option) => option[2]).join('。') + (inScene ? '。' : '。周りに余白を取ってください。'),
          finishJa + (isPhoto ? photoText.ja.replace('ロケハンで実際に撮影した写真', '実際に撮影した静物写真') : ''),
          endingJa,
          sizeJa,
        ]
  ).join('\n\n');
  return {
    name: monochrome ? '白黒版' : 'カラー',
    mid: english + midParams(ratio, isPhoto),
    gpt: japanese,
    scene: names.join(' × '),
    summary,
    notices,
    finish,
    viewpoint: value.sshot,
  };
}

function outputSize(ratio, resolution) {
  const [wide, high] = ratio[1].split(':').map(Number);
  const scale = Number(resolution[1]) / Math.max(wide, high);
  return Math.round(wide * scale) + ' × ' + Math.round(high * scale);
}

function midParams(ratio, isPhoto) {
  return ' --ar ' + ratio[1] + (isPhoto ? ' --style raw --no ' + photoText.no : '');
}

// ---- 表示 ----
function buildVariants() {
  if (mode === 'still') {
    const color = buildStill(false);
    const special = ['mono', 'cmyk', 'duotone'].includes(chosen('style')[3]);
    const drawing = chosen('spurpose')[0] === 'デッサン用の見本';
    return drawing && !special && chosen('palette')[0] !== '白黒' ? [color, buildStill(true)] : [color];
  }
  const place = chosen('place')[0];
  const view = chosen('view')[0];
  if (!buildings[place] || !$('series').checked) return [buildScene(view, chosen('area'), false)];
  return Object.keys(buildings[place].views).map((name) => {
    const area = name === view && chosen('area')[1] ? chosen('area') : areasOf(place, name, baseContext())[0];
    return buildScene(name, area || [NONE, ''], true);
  });
}

function render() {
  variants = buildVariants();
  variantIndex = Math.min(variantIndex, variants.length - 1);
  const current = variants[variantIndex];
  const still = mode === 'still';
  const ratio = chosen('ratio');
  const resolution = chosen('resolution');
  const space = chosen('space');
  const [partsWide, partsHigh] = ratio[1].split(':').map(Number);
  const check = $('prompt-check');
  const notices = [...new Set(current.notices)];
  check.hidden = notices.length === 0;
  check.textContent = notices.length ? 'プロンプトの調整　' + notices.join('。') + '。' : '';
  $('result-title').textContent = still ? '静物' : 'ロケーション';
  $('scene').textContent = current.scene;
  $('summary').textContent = current.summary;
  $('size').textContent = '仕上げ目標　' + resolution[0] + ' · ' + outputSize(ratio, resolution) + ' px';

  const diagram = $('diagram');
  const reserve = $('reserve');
  diagram.style.aspectRatio = partsWide + '/' + partsHigh;
  diagram.style.width = 'min(100%, ' + (255 * partsWide) / partsHigh + 'px)';
  diagram.style.setProperty('--sky', current.finish.palette[3]);
  diagram.style.setProperty('--ground', current.finish.palette[4]);
  diagram.setAttribute(
    'aria-label',
    '構図ガイド、' + ratio[0] + '、' + current.viewpoint[0] + (still ? '、中央にモチーフ' : '、余白' + space[0]),
  );
  const side = still ? 'center' : space[3];
  reserve.hidden = !side;
  reserve.className = 'reserve ' + side;
  reserve.textContent = still ? 'モチーフ' : side ? (select.use.selectedIndex === 0 ? '余白' : chosen('use')[0]) : '';

  const several = variants.length > 1;
  $('series-label').hidden = still || !buildings[chosen('place')[0]];
  $('variants').hidden = $('copy-all').hidden = $('variant-note').hidden = !several;
  $('copy-all').textContent = variants.length + '枚分をコピー';
  $('variant-note').textContent = still
    ? '別々に生成すると配置が変わります。同じ配置で明暗を見るには、カラー画像を白黒に変換してください。'
    : '1枚目の画像を参照画像にすると、同じ建物に見えやすくなります。';
  $('variants').replaceChildren(
    ...(several ? variants : []).map((variant, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = variant.name;
      button.setAttribute('aria-pressed', String(index === variantIndex));
      button.addEventListener('click', () => {
        variantIndex = index;
        render();
        $('variants').children[index]?.focus();
      });
      return button;
    }),
  );
  $('prompt').value = current[model];
  $('feedback').textContent = '';

  const drawing = still && chosen('spurpose')[0] === 'デッサン用の見本';
  $('assignment-box').hidden = !drawing;
  if (drawing) {
    const [time, task] = ['3時間', '形を正しく取り、明暗と質感の違いを描き分ける'];
    $('assignment').textContent =
      'モチーフ：' + current.scene.replaceAll(' × ', '、') + '。制作時間：' + time + '。用具：B3画用紙、鉛筆。課題：' + task + '。';
  }
}

function update() {
  refreshPlace();
  refreshProps();
  refreshDamage();
  render();
}

function setMode(next) {
  mode = next;
  variantIndex = 0;
  for (const element of document.querySelectorAll('[data-scene-only]')) element.hidden = mode !== 'scene';
  for (const element of document.querySelectorAll('[data-still-only]')) element.hidden = mode !== 'still';
  for (const button of document.querySelectorAll('[data-mode]')) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  }
  update();
}

// ---- まるっと生成 ----
// 固定されていない項目だけ、候補（配列）から1つ選んで設定します。同じ名前を複数書くと選ばれやすくなります。
function choose(key, names) {
  if (!isLocked(key) && names.length) setValue(key, pick(names));
}
const namesOf = (key) => allFields[key][2].map((option) => option[0]);

const busyPlaces = ['駅', '商店街', '港', '高架下の市場', '広場', '都会', '交差点', '百貨店', '食堂・酒場', '公園', '橋の上'];
const ruralPlaces = ['海岸', '山岳', '田園風景', '田舎', '遠浅の海', '大海原', '無人島', '崖（海）', '崖（山）', '滝', '森', '密林'];
const hotRegions = ['東南アジア', '南アジア', '中東', 'アフリカ'];

function choosePlace(scope) {
  const gradeLocked = isLocked('grade') && chosen('grade')[1];
  const viewLocked = isLocked('view') && chosen('view')[1];
  const areaLocked = locked.has('area') && chosen('area')[1] ? chosen('area') : null;
  const list = (key, skip) => (isLocked(key) ? [chosen(key)[0]] : namesOf(key).filter((name) => !skip.includes(name)));
  const grades = isLocked('grade') ? [chosen('grade')] : fields.grade[2].slice(1);
  const combos = [];
  for (const era of list('era', [])) {
    for (const region of list('region', [NONE])) {
      for (const place of list('place', [NONE])) {
        const context = { era, region };
        const building = buildings[place];
        if (scope === 'building' && !building) continue;
        if ((gradeLocked || viewLocked) && !building) continue;
        if (viewLocked && !building.views[chosen('view')[0]]) continue;
        if (!fits(placeRules[place], context)) continue;
        if (region === '極地' && !has(placeRules[place], 'polar')) continue;
        for (const grade of building ? grades : [grades[0]]) {
          if (areaLocked && !fits(areaLocked[2], { ...context, grade: grade[1] })) continue;
          combos.push({ era, region, place, grade: grade[0] });
        }
      }
    }
  }
  if (!combos.length) return false;
  // 場所を先に選び、年代やエリアの候補が多い場所に偏らないようにします。
  const place = pick([...new Set(combos.map((combo) => combo.place))]);
  const candidates = combos.filter((item) => item.place === place);
  // 未来や架空の設定は控えめに出します。
  const rare = (item) => ['近未来', '遠未来', '年代不明'].includes(item.era) || item.region === '架空地域';
  const usual = candidates.filter((item) => !rare(item));
  const combo = pick(usual.length && chance(0.85) ? usual : candidates);
  for (const key of ['era', 'region', 'place', 'grade']) {
    if (!isLocked(key)) setValue(key, combo[key]);
  }
  return true;
}

function chooseFinish(photoRate, dark) {
  const free = !isLocked('palette') && !isLocked('contrast');
  const plain = (name) => free || !['mono', 'cmyk', 'duotone'].includes(fields.style[2].find((option) => option[0] === name)[3]);
  const photos = ['写実的', '写実的', '写実的', 'スーパーリアル', 'スーパークリア', '硬調モノクロ', ...(dark ? ['ローキー', 'ローキー'] : [])];
  const artworks = namesOf('style').filter((name) => !photoStyles.includes(name));
  choose('style', (chance(photoRate) ? photos : artworks).filter(plain));
  const style = chosen('style');
  const printed = styleGroups.find(([name]) => name === '版画・印刷')[1].includes(style);
  if (style[3] === 'mono') {
    choose('palette', ['白黒']);
    choose('contrast', ['強め']);
  } else {
    if (style[3] === 'cmyk') choose('palette', ['自然な色']);
    else if (style[3] === 'duotone') choose('palette', ['ビビッドな特色風']);
    else if (photoStyles.includes(style[0])) choose('palette', ['自然な色', '自然な色', '自然な色', '自然な色', 'くすみ色', 'セピア', '白黒']);
    else if (printed) choose('palette', namesOf('palette'));
    else choose('palette', ['自然な色', '自然な色', 'パステル', 'くすみ色']);
    choose('contrast', ['標準', '標準', '柔らかい']);
  }
  choose('detail', ['標準', '細密']);
}

function chooseProps() {
  const open = Object.entries(propRows).filter(
    ([category, state]) => !locked.has('prop:' + category) && state.modeInput.value !== 'self',
  );
  for (const [, state] of open) {
    state.modeInput.value = 'none';
    state.item = null;
    state.mixed = false;
    for (const input of Object.values(state.extra)) input.selectedIndex = 0;
  }
  const kept = Object.values(propRows).filter((state) => state.item).length;
  const usable = open.filter(([category]) => suitable(category).length);
  let rest = Math.max(0, pick([0, 1, 2, 2, 3, 3]) - kept);
  while (rest-- > 0 && usable.length) {
    const [[category, state]] = usable.splice(Math.floor(Math.random() * usable.length), 1);
    state.modeInput.value = 'auto';
    state.item = pick(suitable(category));
  }
  chooseDamage();
}

function wholeScene(scope) {
  if (!choosePlace(scope)) return false;
  refreshPlace();
  const place = chosen('place')[0];
  const building = buildings[place];
  if (building) {
    choose('view', Object.keys(building.views).filter((view) => areasOf(place, view, baseContext()).length));
    refreshPlace();
    choose('area', namesOf('area').slice(1));
  }
  const area = chosen('area');
  const { era, region } = baseContext();
  const inside = insideOf(place, chosen('view')[0], area);
  const room = inside === true;
  const polar = region === '極地';
  const rural = ruralPlaces.includes(place);

  // 天候と季節。雪は冬か極地だけにし、暑い地域では選びません。
  const seasonLocked = isLocked('season') ? chosen('season')[0] : '';
  const weathers = ['晴れ', '晴れ', '曇り', '霧'];
  if (!polar) weathers.push('雨上がり', '雨');
  if (polar || (place !== '密林' && !hotRegions.includes(region) && (!seasonLocked || ['冬', NONE].includes(seasonLocked)))) weathers.push('降雪');
  const noWin = has(area[2], 'nowin') || has(placeRules[place], 'nowin');
  choose('weather', noWin ? [NONE] : weathers);
  const snow = chosen('weather')[0] === '降雪';
  choose('season', snow ? ['冬'] : hotRegions.includes(region) ? ['春', '夏', '秋'] : ['春', '夏', '秋', '冬']);
  choose('time', namesOf('time').slice(1));

  // 人物と空間の状態
  const conditionLocked = isLocked('condition') ? conditionNames() : [];
  const quiet = conditionLocked.some((name) => ['無人', '廃墟', '炎上', '水没', '植物に覆われた'].includes(name));
  const crowd = busyPlaces.includes(place) && !quiet && chance(0.35);
  choose('extras', crowd ? ['1人', '2人', '3〜5人'] : ['なし（0人）']);
  const conditions = ['整った空間', '整った空間', '整った空間', '老朽化'];
  if (!select.extras.selectedIndex) {
    conditions.push('無人', '緊張感');
    if (!rural && !isVehicle(place)) conditions.push('廃墟');
    if (!rural && !isVehicle(place) && !polar) conditions.push('植物に覆われた');
    if (['山岳', '崖（山）'].includes(place)) conditions.push('雲海', '雲海');
    if (rural || (building && chosen('grade')[0] === '高級')) conditions.push('壮大');
  }
  if (!isLocked('condition')) setConditions(pickConditions(rural ? conditions.filter((name) => name !== '老朽化') : conditions));

  // 自然要素
  const cold = polar || (chosen('season')[0] === '冬' && !hotRegions.includes(region));
  const natures = {
    海岸: ['海'],
    港: ['海'],
    山岳: ['山', cold ? '雪山' : '滝', '川'],
    田園風景: [NONE, '山', '川'],
    田舎: [NONE, '山', '川'],
    旅館: [NONE, '山', '川'],
    遠浅の海: ['海'],
    大海原: ['海'],
    無人島: ['海'],
    '崖（海）': ['海'],
    '崖（山）': ['山', cold ? '雪山' : '川'],
    滝: ['滝'],
    森: [NONE, '川', '滝'],
    密林: [NONE, '川', '滝'],
    公園: [NONE],
    橋の上: [NONE, '川', '海'],
    橋の下: ['川', NONE],
  };
  choose('nature', room ? [NONE] : natures[place] || [NONE]);

  if (!locked.has('themes')) {
    const moods = ['静謐', '夢のような', '不穏'];
    if (building) moods.push('退廃的');
    if (['1990年代', '現代', '近未来', '遠未来'].includes(era) && !rural) moods.push('サイバーパンク', 'サイバーパンク');
    const mood = chance(0.35) ? pick(moods) : '';
    themeInputs.forEach((input, index) => {
      input.checked = themes[index][0] === mood;
    });
  }

  const night = ['深夜', '薄暮'].includes(chosen('time')[0]);
  chooseFinish(0.65, night);
  choose('lens', room ? ['24–28mm 広角', '24–28mm 広角', '35mm 準広角'] : ['24–28mm 広角', '35mm 準広角', '50mm 標準', '85–135mm 中望遠']);
  choose(
    'angle',
    room || inside === null
      ? ['目線の高さ・水平', '目線の高さ・水平', '腰の高さ・水平', '目線から少し見上げる（仰角15°）']
      : ['目線の高さ・水平', '目線の高さ・水平', '目線から少し見下ろす（俯角15°）', '地面すれすれから見上げる（仰角30°）', '２階・屋上から（俯角30°）', '低空ドローン（俯角45°）'],
  );
  choose('facing', [NONE, NONE, NONE, '正面', '斜め前']);
  choose('focus', ['全体にピント', '全体にピント', '全体にピント', '手前をぼかす']);
  choose('effect', ['なし', 'なし', 'なし', '周辺減光']);
  const soft = ['曇り', '霧', '雨', '降雪'].includes(chosen('weather')[0]) && !night;
  choose('light', soft ? ['拡散光'] : noWin ? ['上から', '拡散光'] : ['左から', '右から', '逆光', '拡散光']);
  // 光源。多くは指定なしにし、時間帯と屋内外に合うものをときどき選びます。
  const lightOk = (name) => fits(fields.lsource[2].find((option) => option[0] === name)[3] || '', { era });
  const sources = [NONE, NONE, NONE];
  if (night) sources.push(...(room ? ['裸電球', '蛍光灯', 'ろうそく'] : ['月明かり', 'ナトリウム灯', 'ネオン', 'ガス灯']));
  else if (room) sources.push(...(noWin ? ['裸電球', '蛍光灯', '懐中電灯'] : ['差し込む光の筋', '裸電球', '間接照明']));
  else sources.push(...(['森', '密林', '公園'].includes(place) ? ['木漏れ日'] : ['太陽の光']));
  choose('lsource', sources.filter(lightOk));
  choose('use', ['背景単体']);
  if (!isLocked('space')) select.space.selectedIndex = useSpaces[select.use.selectedIndex];
  chooseProps();
  return true;
}

function wholeStill() {
  const free = isLocked('smain') ? freeText('still-free') : null;
  if (!free) $('still-free').value = '';
  const main = chosen('smain')[0];
  const sets = stillSets.map(words).filter((set) => !isLocked('smain') || (!free && set.includes(main)));
  const set = pick(sets) || [];
  choose('smain', set);
  const rest = set.filter((name) => name !== chosen('smain')[0]).sort(() => Math.random() - 0.5);
  const count = pick([0, 0, 1, 2, 2]);
  ['ssub1', 'ssub2', 'ssub3'].forEach((key, index) => choose(key, [index < count && rest[index] ? rest[index] : 'なし']));
  const several = ['ssub1', 'ssub2', 'ssub3'].some((key) => select[key].selectedIndex);
  choose('spurpose', ['作品・素材', '作品・素材', '空間アイテム']);
  const inScene = chosen('spurpose')[0] === '空間アイテム';
  choose('sstate', [NONE]);
  choose('sgrade', [NONE]);
  choose('sarrange', several ? ['三角構図', '三角構図', '横一列'] : ['中央に1点']);
  choose('ssurface', inScene ? ['木の机', '窓台', '古い棚', '床', '店のカウンター'] : ['白い台', 'グレーの台', '木の机', '石', '布', '和紙']);
  choose('sback', inScene ? ['部屋の中', '店の中', '窓辺', '屋外'] : ['無地のグレー', '無地の白', '黒', 'グラデーション', '土壁', '窓辺']);
  const window = chosen('sback')[0] === '窓辺';
  choose('slight', window ? ['窓からの光'] : ['左上から1灯', '右上から1灯', '拡散光', '窓からの光']);
  choose('ssource', [NONE, NONE, NONE, 'ろうそく', '裸電球', '太陽の光']);
  choose('sshadow', chosen('slight')[0] === '拡散光' ? ['柔らかい影'] : ['柔らかい影', '柔らかい影', '長く伸びる影']);
  choose('sshot', ['斜め上から', '斜め上から', '正面']);
  choose('sfacing', [NONE, NONE, '正面', '斜め前']);
  choose('sfocus', ['全体にピント', '全体にピント', '主役だけにピント']);
  chooseFinish(0.65, false);
  return true;
}

function whole() {
  const scope = $('scope').value;
  const keys = [...locked];
  const ownLock = (data) => keys.some((key) => Object.hasOwn(data, key) && !['style', 'palette', 'contrast', 'detail'].includes(key));
  const sceneLock = ownLock(fields) || locked.has('themes') || keys.some((key) => key.startsWith('prop:'));
  let still = scope === 'still';
  if (scope === 'all') {
    // 固定した項目があるときは、それが使われるモードにとどまります。
    if (mode === 'scene' && sceneLock) still = false;
    else if (mode === 'still' && ownLock(stillFields)) still = true;
    else still = chance(0.25);
  }
  let done = true;
  if (scope === 'props') {
    refreshPlace();
    chooseProps();
  } else done = still ? wholeStill() : wholeScene(scope);
  setMode(still ? 'still' : 'scene');
  $('roll-feedback').textContent = done
    ? 'まるっと決めました。'
    : '固定した項目に合う組み合わせがありません。年代・エリア・場所などの鍵を1つ外してください。';
}

// ---- ランダム（相性を考えない抽選） ----
function randomize(key) {
  const control = select[key];
  const offset = 1 + Math.floor(Math.random() * (control.options.length - 1));
  control.selectedIndex = (control.selectedIndex + offset) % control.options.length;
}

function roll(isMix) {
  let changes = 0;
  const still = mode === 'still';
  const keys = still ? [...Object.keys(stillFields), 'style', 'palette', 'contrast', 'detail'] : Object.keys(fields);
  for (const key of keys) {
    if (alwaysKeep.includes(key) || isLocked(key) || key === 'space') continue;
    if (key === 'condition') {
      setConditions(chance(0.2) ? [] : pickConditions(namesOf('condition')));
      changes++;
      continue;
    }
    randomize(key);
    if (['era', 'region', 'place', 'grade', 'view'].includes(key)) refreshPlace();
    changes++;
  }
  if (still) {
    if (!isLocked('smain')) $('still-free').value = '';
  } else {
    if (!isLocked('space')) {
      if (select.use.selectedIndex) select.space.selectedIndex = useSpaces[select.use.selectedIndex];
      else randomize('space');
      changes++;
    }
    if (!locked.has('themes')) {
      const picks = themes.map((_, index) => index);
      const first = isMix ? 2 + Math.floor(Math.random() * 2) : Math.floor(Math.random() * picks.length);
      picks.splice(first, 1);
      const second = chance(0.45) ? pick(picks) : -1;
      themeInputs.forEach((input, index) => {
        input.checked = index === first || index === second;
      });
      changes++;
    }
    chooseProps();
    // 異世界ミックスでは、年代や場所に合わない物もあえて混ぜます。
    if (isMix) {
      for (const [category, state] of Object.entries(propRows)) {
        if (state.modeInput.value !== 'auto' || locked.has('prop:' + category)) continue;
        state.mixed = true;
        state.item = pick(propList.filter((item) => item.category === category));
      }
    }
  }
  update();
  $('roll-feedback').textContent = changes ? changes + '項目を抽選しました。' : '設定がすべて固定されています。';
}

// ---- 操作 ----
// 静物の使い方。1点だけの素材は脇役を外し、空間アイテムは脇役を残して場面の中に置きます。
$('simple').addEventListener('click', () => {
  for (const key of ['ssub1', 'ssub2', 'ssub3']) setValue(key, 'なし');
  const settings = { spurpose: '切り抜き素材', sarrange: '中央に1点', ssurface: '白い台', sback: '無地の白', slight: '拡散光', sshadow: '柔らかい影', sshot: '斜め上から', sfocus: '全体にピント' };
  for (const [key, name] of Object.entries(settings)) setValue(key, name);
  update();
});
$('in-scene').addEventListener('click', () => {
  const several = ['ssub1', 'ssub2', 'ssub3'].some((key) => select[key].selectedIndex);
  const settings = {
    spurpose: '空間アイテム',
    sarrange: several ? '三角構図' : '中央に1点',
    ssurface: '木の机',
    sback: '部屋の中',
    slight: '窓からの光',
    sshadow: '柔らかい影',
    sshot: '斜め上から',
    sfocus: '主役だけにピント',
  };
  for (const [key, name] of Object.entries(settings)) setValue(key, name);
  update();
});
for (const button of document.querySelectorAll('[data-mode]')) {
  button.addEventListener('click', () => setMode(button.dataset.mode));
}
for (const id of ['short', 'series']) $(id).addEventListener('change', render);
$('all-props').addEventListener('change', update);
$('damage-mode').addEventListener('change', () => {
  if ($('damage-mode').value === 'self') {
    for (const [name, input] of damageChecks) input.checked = damagePicked.some(([picked]) => picked === name);
  }
  update();
});
$('damage-reroll').addEventListener('click', () => {
  refreshDamage(true);
  render();
});
$('prop-free').addEventListener('input', render);
$('still-free').addEventListener('input', () => {
  render();
});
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
$('whole').addEventListener('click', whole);
$('to-result').addEventListener('click', () => $('result').scrollIntoView());
$('roll').addEventListener('click', () => roll(false));
$('mix').addEventListener('click', () => roll(true));
$('reroll').addEventListener('click', () => {
  const key = $('target').value;
  if (isLocked(key)) {
    $('roll-feedback').textContent = fields[key][0] + 'は固定されています。';
    return;
  }
  if (['grade', 'view', 'area'].includes(key) && !buildings[chosen('place')[0]]) {
    $('roll-feedback').textContent = '建造物を選ぶと' + fields[key][0] + 'を振り直せます。';
    return;
  }
  if (key === 'area' && !chosen('view')[1]) {
    $('roll-feedback').textContent = '先に「見せる範囲」を選んでください。';
    return;
  }
  randomize(key);
  update();
  $('roll-feedback').textContent = fields[key][0] + 'を振り直しました。';
});
async function copyText(text, source) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const prompt = $('prompt');
    const shown = prompt.value;
    prompt.value = text;
    prompt.focus();
    prompt.select();
    const copied = document.execCommand?.('copy');
    if (!copied) {
      $('feedback').textContent = '選択した文章を手動でコピーしてください。';
      return;
    }
    prompt.value = shown;
    source.focus();
  }
  $('feedback').textContent = 'コピーしました。';
}
$('copy').addEventListener('click', (event) => copyText($('prompt').value, event.currentTarget));
$('copy-all').addEventListener('click', (event) =>
  copyText(variants.map((variant) => '【' + variant.name + '】\n' + variant[model]).join('\n\n'), event.currentTarget),
);
$('copy-assignment').addEventListener('click', (event) => copyText($('assignment').textContent, event.currentTarget));
setMode('scene');
