// 動作確認テスト。両ページをブラウザで開き、エラーなく動くか・データに不備がないかを確かめます。
// 実行方法: node tests/smoke.mjs   （Playwright が必要です。CLAUDE.md 参照）
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pageUrl = (file) => pathToFileURL(path.join(root, file)).href;

let failures = 0;
const check = (ok, message) => {
  console.log((ok ? '  ✓ ' : '  ✗ ') + message);
  if (!ok) failures++;
};

const browser = await chromium.launch();

async function open(file) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  await page.goto(pageUrl(file));
  return { page, errors };
}

// ---- 妖怪ジェネレーター ----
console.log('妖怪ジェネレーター (index.html)');
{
  const { page, errors } = await open('index.html');
  const data = await page.evaluate(() => ({
    fields: [...materialFields.map((f) => [f.label, f.options]), ['動物・昆虫', animalMotifs], [shapeField.label, shapeField.options]],
    bodySizeCount: document.getElementById('bodySize').options.length,
    bodyScaleCount: bodyScales.length,
    backgroundKeys: Object.keys(backgrounds),
    backgroundValues: [...document.getElementById('background').options]
      .map((o) => o.value)
      .filter(Boolean),
    modelKeys: Object.keys(models),
    modelValues: [...document.getElementById('model').options].map((o) => o.value),
    presetKeys: Object.keys(presets),
    presetValues: [...document.getElementById('preset').options]
      .map((o) => o.value)
      .filter(Boolean),
    shots: [...document.getElementById('shot').options].map((o) => o.value),
    retiredSheetShots,
    helpMissing: Object.keys(help).filter((id) => !document.getElementById(id)),
  }));
  for (const [label, options] of data.fields) {
    const bad = options.filter(
      (o) => o.length < 2 || o.slice(0, 2).some((s) => typeof s !== 'string' || !s.trim()),
    );
    check(bad.length === 0, `${label}: 日本語と英語がそろっている`);
    const names = options.map((o) => o[0]);
    check(new Set(names).size === names.length, `${label}: 日本語名が重複していない`);
  }
  check(data.bodySizeCount === data.bodyScaleCount, '体の大きさ: 選択肢と英語表記の数が一致');
  check(
    data.backgroundValues.every((v) => data.backgroundKeys.includes(v)),
    '背景: 選択肢がすべてデータにある',
  );
  check(
    data.modelValues.every((v) => data.modelKeys.includes(v)),
    'モデル: 選択肢がすべてデータにある',
  );
  check(
    data.presetValues.every((v) => data.presetKeys.includes(v)),
    'プリセット: 選択肢がすべてデータにある',
  );
  check(
    data.shots.length === 4 && !data.shots.some((shot) => data.retiredSheetShots.includes(shot)),
    '構図: 設定シートと重なる選択肢がない',
  );
  check(data.helpMissing.length === 0, '説明: 対応する入力欄がある ' + data.helpMissing.join(','));

  // カテゴリーの開閉
  const folds = await page.evaluate(() => {
    const open = [...document.querySelectorAll('.fold')].filter((fold) => fold.open).map((fold) => fold.id).join();
    const placed = definitions.every((d, i) => document.querySelectorAll('#f' + i).length === 1 && $('f' + i).closest('.fold'));
    const saved = getState();
    $('reset').onclick();
    const empty = $('foldBasic').querySelector('.picked').textContent === '';
    setSelected(0, 'サイボーグ');
    setSelected(5, '雪山');
    setSelected(shapeIndex, '球');
    $('bodySize').value = $('bodySize').options[1].value;
    render();
    const text = (id) => $(id).querySelector('.picked').textContent;
    const names = text('foldBasic') === 'サイボーグ' && text('foldPower') === '雪山' && text('foldBody') === $('bodySize').value && text('foldSheet') === 'オフ' && text('foldMidjourney') === 'V6.1・9:16';
    $('sheetButton').onclick();
    const sheet = text('foldSheet') === 'オン' && text('foldPower') === '';
    $('stylize').value = '-1';
    render();
    const warned = text('foldMidjourney').startsWith('要確認');
    $('reset').onclick();
    setState(saved);
    return { open, placed, empty, names, sheet, warned };
  });
  check(folds.open === 'foldBasic,foldOutput', 'カテゴリー: 最初は01と生成指示だけ開いている');
  check(folds.placed, 'カテゴリー: すべての素材がどこかに1つずつある');
  check(folds.empty && folds.names && folds.sheet && folds.warned, 'カテゴリー: 選んだ内容と要確認が見出しに出る');
  await page.click('#foldBody > summary');
  check(await page.isVisible('#f2'), 'カテゴリー: 見出しをクリックすると開く');
  await page.click('#foldAll');
  check((await page.isVisible('#model')) && (await page.isVisible('#sheetButton')), 'カテゴリー: すべて開く');
  await page.waitForFunction(() => document.getElementById('foldAll').textContent === 'すべて閉じる');
  await page.click('#foldAll');
  check(!(await page.isVisible('#f0')) && (await page.isVisible('#output')), 'カテゴリー: すべて閉じても生成指示は残る');
  // 以降の確認のため、すべて開いておく
  await page.evaluate(() => document.querySelectorAll('.fold').forEach((fold) => (fold.open = true)));

  const output = () => page.inputValue('#output');
  const first = await output();
  check(
    !first.includes('基本属性A：') && !first.includes('--v'),
    '初期状態のChatGPT用プロンプト（素材はすべて「指定なし」、パラメーターなし）',
  );
  await page.click('#hfTab');
  const hf = await output();
  check(
    hf.startsWith('An original Japanese yokai') && !hf.includes('--'),
    'Higgsfield用プロンプト（パラメーターなし）',
  );
  check((await page.getAttribute('#openChat', 'href')).includes('higgsfield.ai'), 'Higgsfieldを開くリンク');
  await page.click('#mjTab');
  check(
    (await output()).startsWith('An original Japanese yokai') && (await output()).includes('--v 6.1'),
    'Midjourney簡易版プロンプト（パラメーター付き）',
  );

  // Midjourneyモデルごとのバージョン指定と、使えないパラメーターの省略
  await page.fill('#stop', '50');
  for (const [value, flag] of [['7', '--v 7'], ['8.1', '--v 8.1'], ['8.2', '--v 8.2'], ['9', '--v 9'], ['niji8', '--niji 8']]) {
    await page.selectOption('#model', value);
    const text = await output();
    check(
      text.endsWith(' ' + flag) && (text.match(/--(v|niji) /g) || []).length === 1 && !text.includes('--stop') && text.includes('--quality') === (value === '7'),
      `モデル: ${flag} が付き、使えないパラメーターは付かない`,
    );
  }
  check(await page.isDisabled('#quality') && (await page.textContent('#settingsWarning')).includes('niji 8'), 'モデル: niji 8ではQualityを選べず、Stopの省略を知らせる');
  check(
    await page.evaluate(() => {
      const saved = getState();
      const valid = validRecord({ id: 'm', date: new Date().toISOString(), favorite: false, state: saved });
      $('reset').onclick();
      setState(saved);
      return valid && getState().model === 'niji8';
    }),
    'モデル: 履歴に保存・復元できる',
  );
  await page.selectOption('#model', '6.1');
  await page.fill('#stop', '');

  // 材質・質感の複数選択
  await page.click('#f3 summary');
  for (const name of ['ひび割れた岩', '溶岩', '溶解質']) await page.check(`#f3 input[value="${name}"]`);
  check(
    (await output()).includes('formed from cracked rock, glowing molten lava and half-dissolved melting matter'),
    '材質・質感: 複数選択が英語プロンプトに入る',
  );
  await page.click('#chatTab');
  check((await output()).includes('材質・質感：ひび割れた岩、溶岩、溶解質'), '材質・質感: 複数選択がChatGPT用に入る');
  await page.click('#mjTab');
  const materials = await page.evaluate(() => {
    const saved = getState();
    $('reset').onclick();
    const cleared = getState().values[3].selected === '';
    setState(saved);
    const restored = getState().values[3].selected === 'ひび割れた岩、溶岩、溶解質';
    saved.values[3].selected = '錆鉄'; // 1つだけ選べたころの履歴
    setState(saved);
    const old = getState().values[3].selected === '錆鉄' && $('output').value.includes('formed from rusted iron,');
    $('l3').checked = true;
    for (let i = 0; i < 20; i++) $('random').onclick();
    const locked = getState().values[3].selected === '錆鉄';
    $('l3').checked = false;
    let most = 0;
    for (let i = 0; i < 60; i++) {
      $('random').onclick();
      most = Math.max(most, getState().values[3].selected.split('、').length);
    }
    $('reset').onclick();
    return {
      cleared,
      restored,
      old,
      locked,
      random: most === 2,
      names: materialFields.filter((f) => f.multiple).every((f) => f.options.every(([ja]) => !ja.includes('、'))),
    };
  });
  check(materials.cleared && materials.restored, '材質・質感: 複数選択を消去・復元できる');
  check(materials.old, '材質・質感: 1つだけ選んだ以前の履歴も復元できる');
  check(materials.locked && materials.random, '材質・質感: 固定が効き、ランダムでは1〜2個を選ぶ');
  const styleText = await page.evaluate(() => {
    setSelected(6, '2Dアニメ');
    render();
    const ok = $('output').value.includes(visualStyles['2Dアニメ'].en);
    $('reset').onclick();
    return ok;
  });
  check(styleText, '造形コンセプト: 画風の英語がそのまま入る');
  check(materials.names, '複数選択の項目: 日本語名に「、」がない');

  // 特長的形状
  const shape = await page.evaluate(() => {
    const others = definitions.filter((d) => d.label !== shapeField.label).flatMap((d) => d.options);
    const overlap = shapeField.options.filter(([ja, en]) => others.some((o) => o.ja === ja || o.en === en)).map(([ja]) => ja);
    const ratios = [...$('shapeRatio').options].map((o) => o.value).join() === Object.keys(shapeRatios).join();
    const saved = getState();
    setSelected(shapeIndex, '球、針');
    render();
    const off = !/spheres|特長的形状/.test(Object.values(prompts(getState())).join()) && $('shapeDetails').hidden;
    $('random').onclick();
    const keep = getSelected(shapeIndex) === '球、針';
    $('shapeUse').value = 'on';
    $('shapeRatio').value = '70';
    render();
    const p = prompts(getState());
    const on = p.mj.includes('with distinctive spheres and long needles dominating about 70% of the body') && p.chat.includes('特長的形状：球、針（体の約70%に使う）');
    let random = true;
    for (let i = 0; i < 30; i++) {
      $('random').onclick();
      if (!getSelected(shapeIndex)) random = false;
    }
    setState(saved);
    return { overlap, ratios, off, keep, on, random };
  });
  check(shape.overlap.length === 0, '特長的形状: ほかの項目と重複しない ' + shape.overlap.join('、'));
  check(shape.ratios, '特長的形状: 割合の選択肢がデータと一致');
  check(shape.off && shape.keep, '特長的形状: 「なし」ならプロンプトにもランダムにも使わない');
  check(shape.on && shape.random, '特長的形状: 「あり」なら形と割合が入り、ランダムでも選ばれる');
  // 微生物を基本属性から動物・昆虫へ移した後の、古い履歴
  const moved = await page.evaluate(() => {
    const saved = getState();
    const blank = () => ({ selected: '', custom: '', locked: false });
    const restore = (length, set) => {
      const values = Array.from({ length }, blank);
      for (const [i, name] of set) values[i].selected = name;
      const state = { ...saved, values };
      const ok = validRecord({ id: 'm', date: new Date().toISOString(), favorite: false, state });
      setState(state);
      return ok && getState().values.map((v) => v.custom || v.selected);
    };
    const nine = restore(9, [[1, '微生物'], [7, '狼']]);
    const full = restore(9, [[1, '微生物'], [7, '狼'], [8, '狐']]);
    const seven = restore(7, [[0, '微生物']]);
    setState(saved);
    return !nine[1] && nine[8] === '微生物' && full[1] === '微生物' && full[8] === '狐' && !seven[0] && seven[7] === '微生物' &&
      !definitions[0].options.some((o) => o.ja === '微生物');
  });
  check(moved, '微生物: 動物・昆虫に移り、以前の履歴も復元できる');

  // キャラクター設定シート
  const beforeSheet = await output();
  await page.click('#sheetButton');
  const sheetOptions = await page.evaluate(() => ({
    values: [...document.getElementById('sheetBackground').options].map((o) => o.value),
    keys: Object.keys(sheetBackgrounds),
  }));
  check(
    sheetOptions.values.length === 3 && sheetOptions.values.join() === sheetOptions.keys.join(),
    '設定シート: 背景は3択でデータと一致',
  );
  check(
    (await page.isVisible('#sheetBackground')) && (await page.isDisabled('#background')),
    '設定シート: 専用の背景だけを選べる',
  );
  const conflict = await page.evaluate(() => {
    const ids = [...sheetConflicts.settings, 'f5', 'c5', 'l5'];
    const labels = definitions.map((d) => d.label);
    const names =
      sheetConflicts.fields.every((name) => labels.includes(name)) &&
      Object.entries(sheetConflicts.options).every(([name, list]) =>
        list.every((ja) => definitions[labels.indexOf(name)].options.some((o) => o.ja === ja)),
      );
    const gray = ids.every((id) => $(id).disabled && $(id).closest('.conflict'));
    const saved = getState();
    setSelected(5, '雪山');
    setSelected(6, '都市伝説の目撃写真');
    render();
    const text = Object.values(prompts(getState())).join();
    const unused = !/雪山|snow-covered|目撃写真|eyewitness/.test(text) && $('f6').classList.contains('conflict');
    let random = true;
    for (let i = 0; i < 100; i++) {
      $('random').onclick();
      if (getSelected(5) !== '雪山' || getSelected(6) === '都市伝説の目撃写真') random = false;
    }
    setState(saved);
    $('sheetButton').onclick();
    const back = ids.every((id) => !$(id).disabled && !$(id).closest('.conflict'));
    $('sheetButton').onclick();
    return { names, gray, unused, random, back };
  });
  check(conflict.names, '設定シート: 矛盾する項目の名前がデータにある');
  check(conflict.gray && conflict.back, '設定シート: 矛盾する項目はオンの間だけグレーになる');
  check(conflict.unused, '設定シート: 矛盾する項目はプロンプトに入らない');
  check(conflict.random, '設定シート: ランダムでは矛盾する項目を変えない・選ばない');
  check((await page.textContent('#sheetState')) === 'オン', '設定シート: ボタンにオンと表示される');
  const sheetMj = await output();
  check(
    ['full-body front view', 'full-body side profile view', 'full-body back view', 'face front view', 'face side profile view', 'sheet of 7 separate views', 'threatening expression (brow pulled low', 'white cyclorama', '--ar 16:9'].every((text) => sheetMj.includes(text)),
    '設定シート: 全身と顔の各方向、スタジオ背景、横長の指定が入る',
  );
  await page.selectOption('#sheetBackground', 'cellar');
  check((await output()).includes('underground storage cellar'), '設定シート: 地下倉庫の背景');
  await page.selectOption('#sheetBackground', 'none');
  await page.click('#chatTab');
  const sheetChat = await output();
  check(
    ['次の7つの絵', '全身・背中', '顔・横', '顔・正面（威嚇の表情）', '画像の背景：背景なし'].every((text) => sheetChat.includes(text)) && !sheetChat.includes('--ar 16'),
    '設定シート: ChatGPT用の指示文',
  );
  // 特殊能力の全身画像
  check(!(await page.isVisible('#abilityBox')), '特殊能力の全身画像: 初期値は「生成しない」');
  await page.selectOption('#abilityImage', 'on');
  const ability = await page.evaluate(() => {
    const field = materialFields.find((f) => f.label === '特殊能力');
    const every = field.options.every(([ja, en, scene]) => {
      setSelected(4, ja);
      render();
      return scene && $('abilityOutput').value.includes(`${en}. Show ${scene}.`);
    });
    definitions.forEach((d, i) => setSelected(i, d.options[0].ja));
    $('shapeUse').value = 'on';
    render();
    const p = prompts(getState());
    const overlap = p.hf.split(/, |: /).filter((phrase) => p.ability.includes(phrase));
    const saved = getState();
    const valid = validRecord({ id: 'a', date: new Date().toISOString(), favorite: false, state: saved });
    $('reset').onclick();
    const hidden = $('abilityBox').hidden;
    setState(saved);
    const restored = valid && hidden && !$('abilityBox').hidden && JSON.stringify(getState()) === JSON.stringify(saved);
    $('c4').value = '涙を刃に変える';
    render();
    const custom = $('abilityOutput').value.includes('涙を刃に変える') && !$('abilityOutput').value.includes('Show ');
    $('c4').value = '';
    definitions.forEach((d, i) => setSelected(i, ''));
    $('shapeUse').value = $('abilityImage').value = '';
    render();
    return { every, overlap, restored, custom };
  });
  check(ability.every, '特殊能力の全身画像: すべての能力に場面の英語がある');
  check(ability.overlap.length === 0, '特殊能力の全身画像: 設定シートの文章と重複しない ' + ability.overlap.join(' / '));
  check(ability.custom, '特殊能力の全身画像: 自由入力の能力を使う');
  check(ability.restored, '特殊能力の全身画像・特長的形状: 設定を保存・復元できる');
  // 360°ターンアラウンド
  check(!(await page.isVisible('#turnSettings')) && !(await page.isVisible('#turnBox')), 'ターンアラウンド: 初期値は「使用しない」');
  await page.click('#hfTab');
  const sheetHf = await output();
  await page.selectOption('#turnaround', 'on');
  const turnOutput = () => page.inputValue('#turnOutput');
  const turn = await turnOutput();
  check(
    ['10-second vertical 3:4', 'white motorized turntable', '360-degree rotation', 'ragged breathing', 'bare teeth', 'Silent video'].every((text) => turn.includes(text)) && !turn.includes('--'),
    'ターンアラウンド: 動画の指示文が専用の欄に出る',
  );
  const overlap = await page.evaluate(() => {
    definitions.forEach((d, i) => setSelected(i, d.options[0].ja));
    $('extra').value = 'extra test phrase';
    render();
    const p = prompts(getState());
    const found = p.hf.split(/, |: /).filter((phrase) => p.turn.includes(phrase));
    definitions.forEach((d, i) => setSelected(i, ''));
    $('extra').value = '';
    render();
    return found;
  });
  check(overlap.length === 0, 'ターンアラウンド: 設定シートの文章と重複しない ' + overlap.join(' / '));
  check((await output()) === sheetHf, 'ターンアラウンド: 設定シート用のプロンプトは別の欄に残る');
  await page.click('#chatTab');
  check((await turnOutput()) === turn, 'ターンアラウンド: タブを変えても動画の欄は同じ');
  const copied = await page.evaluate(async () => {
    const texts = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text) => texts.push(text) },
    });
    await $('turnCopy').onclick();
    await $('copy').onclick();
    return texts[0] === $('turnOutput').value && texts[1] === $('output').value && $('turnNotice').textContent === 'コピーしました。';
  });
  check(copied, 'ターンアラウンド: 画像用と動画用を別々にコピーできる');
  await page.selectOption('#turnResolution', '480p');
  await page.selectOption('#turnModel', 'muse');
  check(
    (await page.inputValue('#turnResolution')) === '720p' && (await page.textContent('#turnNote')).includes('Muse Video 2.0／720p／10秒／3:4'),
    'ターンアラウンド: Museでは720pだけになる',
  );
  await page.fill('#turnThreat', '舌を垂らしてにらむ');
  check(
    (await turnOutput()).includes('舌を垂らしてにらむ') && !(await turnOutput()).includes('bare teeth'),
    'ターンアラウンド: 威嚇の表情を自由に書ける',
  );
  check((await output()).includes('威嚇の表情：舌を垂らしてにらむ'), '設定シート: 威嚇の表情は動画と同じ内容になる');
  const turnData = await page.evaluate(() => {
    const values = (id) => [...document.getElementById(id).options].map((o) => o.value).join();
    const saved = getState();
    const valid = validRecord({ id: 't', date: new Date().toISOString(), favorite: false, state: saved });
    $('reset').onclick();
    const cleared = getState().turnaround === '' && getState().turnThreat === '';
    setState(saved);
    return {
      keys:
        values('turnModel') === Object.keys(turnaround.models).join(),
      restored: valid && cleared && getState().turnModel === 'muse' && getState().turnaround === 'on',
    };
  });
  check(turnData.keys, 'ターンアラウンド: モデルがデータと一致');
  check(turnData.restored, 'ターンアラウンド: 設定を保存・復元できる');
  await page.selectOption('#turnaround', '');
  check(!(await page.isVisible('#turnBox')), 'ターンアラウンド: 使用しないと動画の欄が消える');
  // 後の確認のために初期状態の設定シートへ戻す
  await page.click('#reset');
  await page.click('#sheetButton');
  await page.selectOption('#sheetBackground', 'none');
  await page.click('#save');
  await page.click('#sheetButton');
  await page.click('#mjTab');
  check((await output()) === beforeSheet, '設定シート: オフで元のプロンプトに戻る');
  await page.click('#history button:text-is("復元")');
  check(
    (await page.getAttribute('#sheetButton', 'aria-pressed')) === 'true' &&
      (await page.inputValue('#sheetBackground')) === 'none',
    '設定シート: 履歴から復元できる',
  );
  const retiredModel = await page.evaluate(() => {
    const state = { ...getState(), turnaround: 'on', turnModel: 'midjourney', ar: '9:16' };
    const valid = validRecord({ id: 'old', date: new Date().toISOString(), favorite: false, state });
    setState(state);
    return valid && getState().turnModel === 'happywan' && getState().ar === '16:9';
  });
  check(retiredModel, 'ターンアラウンド: 廃止したMidjourneyの履歴も復元できる');
  await page.click('#reset');
  check((await output()) === beforeSheet, '設定シート: 初期設定に戻すとオフになる');
  // 設定シート追加前に保存した履歴も読める
  const oldRecord = await page.evaluate(() => {
    const state = getState();
    delete state.characterSheet;
    delete state.sheetBackground;
    for (const key of [...turnFields, ...subFields]) delete state[key];
    state.values.pop(); // 特長的形状を追加する前の履歴
    return validRecord({ id: 'old', date: new Date().toISOString(), favorite: false, state });
  });
  check(oldRecord, '以前の形式の履歴も読める');
  const retired = await page.evaluate(() =>
    retiredSheetShots.every((shot) => {
      const state = { ...getState(), shot, characterSheet: undefined, sheetBackground: undefined };
      const valid = validRecord({ id: 'old', date: new Date().toISOString(), favorite: false, state });
      setState(state);
      return valid && getState().characterSheet && getState().sheetBackground === 'none';
    }),
  );
  check(retired, '廃止した構図の履歴は設定シートとして復元する');
  await page.click('#reset');
  await page.evaluate(() => {
    history = [];
    persist();
    showHistory();
  });

  let changed = false;
  for (let i = 0; i < 5 && !changed; i++) {
    await page.click('#random');
    changed = (await output()) !== first;
  }
  check(changed, 'ランダムで組み合わせが変わる');
  await page.click('#save');
  check((await page.locator('#history .record').count()) === 1, '履歴に保存できる');
  await page.reload();
  check((await page.locator('#history .record').count()) === 1, '再読み込み後も履歴が残る');
  check(errors.length === 0, 'エラーなし ' + errors.join(' / '));
  await page.close();
}

// ---- 空間ロケハン ----
console.log('空間ロケハン (landscape/index.html)');
{
  const { page, errors } = await open('landscape/index.html');
  const data = await page.evaluate(() =>
    Object.entries(fields).map(([key, [title, , options]]) => [title || key, options]),
  );
  for (const [title, options] of data) {
    const bad = options.filter((o) => typeof o[0] !== 'string' || !o[0].trim());
    check(bad.length === 0, `${title}: 表示名がある`);
    const names = options.map((o) => o[0]);
    check(new Set(names).size === names.length, `${title}: 表示名が重複していない`);
  }
  const prompt = () => page.locator('textarea').first().inputValue();
  const first = await prompt();
  check(first.length > 50, 'プロンプトが表示される');
  const missingPhoto = await page.evaluate(() =>
    photoStyles.filter((name) => !fields.style[2].some((o) => o[0] === name)),
  );
  check(missingPhoto.length === 0, '写真の仕上がりが選択肢にある ' + missingPhoto.join(' / '));
  check(first.includes('--style raw'), '初期値（写実的）で写真向けの指定が入る');
  const groups = await page.evaluate(() =>
    Object.keys(optionGroups).map((key) => [
      fields[key][0],
      fields[key][2].length,
      document.querySelectorAll('#' + key + ' optgroup').length === optionGroups[key].filter(([name]) => name).length,
      [...document.getElementById(key).options].every((o, i) => o.text === fields[key][2][i][0]),
    ]),
  );
  for (const [title, count, hasGroups, sameOrder] of groups) {
    check(count > 0 && hasGroups && sameOrder, `${title}: 分類の見出し付きで並ぶ`);
  }
  const folds = await page.evaluate(() => [...document.querySelectorAll('details.fold')].map((d) => d.open));
  check(folds.length >= 7 && folds.every((open) => !open), '各項目は最初は閉じている');
  check(!(await page.isVisible('#style')), '閉じた項目の中身は見えない');
  await page.click('summary:has-text("画風とカラー")');
  check(await page.isVisible('#style'), '▶ をクリックすると項目が開く');
  await page.selectOption('#style', '黒板アート');
  check((await prompt()).includes('chalkboard') && !(await prompt()).includes('--style raw'), '絵の仕上がりでは写真向けの指定が入らない');
  await page.selectOption('#style', '写実的');
  await page.click('[data-palette="白黒"][data-contrast="2"]');
  check((await page.inputValue('#palette')) === '白黒', 'カラープリセットでパレットが変わる');
  let changed = false;
  await page.click('summary:text("意外な組み合わせ")');
  for (let i = 0; i < 5 && !changed; i++) {
    await page.click('#roll');
    changed = (await prompt()) !== first;
  }
  check(changed, 'ランダムで内容が変わる');

  // 建造物・味付け・静物のデータ
  const problems = await page.evaluate(() => {
    const list = [];
    const places = fields.place[2].map((o) => o[0]);
    const known = /^(e\d?-\d?|r.+|s[春夏秋冬|]+|a[^a-z].*|g[123]+|in|out|mass|fly|fresh|big|pot|nowin|win|open|atrium|tight|hall|polar)$/;
    const rule = (name, text) => words(text).forEach((w) => known.test(w) || list.push(name + ' の条件 ' + w));
    const regions = fields.region[2].map((o) => o[0]);
    const areaNames = new Set();
    for (const [place, b] of Object.entries(buildings)) {
      if (!places.includes(place)) list.push('場所にない建造物 ' + place);
      if (b.grades.length !== 3 || b.grades.some((g) => g.length !== 4)) list.push(place + ' のグレード');
      for (const [view, areas] of Object.entries(b.views)) {
        if (!viewText[view]) list.push(place + ' の範囲 ' + view);
        for (const [name, en, text] of areas) {
          areaNames.add(name);
          if (!en) list.push(place + ' ' + name);
          rule(place + ' ' + name, text);
        }
        for (const grade of ['1', '2', '3']) {
          if (!areas.some((a) => fits(a[2], { era: '現代', region: '日本', grade }))) list.push(place + ' ' + view + ' グレード' + grade + ' に候補がない');
        }
      }
    }
    for (const place of places) if (!placeProps[place]) list.push('味付けの候補がない ' + place);
    for (const [place, text] of Object.entries(placeProps)) {
      for (const name of words(text)) if (!propByName.has(name)) list.push(place + ' の味付け ' + name);
    }
    for (const place of places) {
      const names = words(placeStructures[place]);
      if (names.length < 5) list.push('建造物の候補が少ない ' + place);
      if (new Set(names).size !== names.length) list.push('建造物の候補が重複 ' + place);
      for (const name of names) if (propByName.get(name)?.category !== '建造物') list.push(place + ' の建造物 ' + name);
    }
    for (const place of Object.keys(placeStructures)) if (!places.includes(place)) list.push('場所にない建造物の候補 ' + place);
    if (propByName.size !== propList.length) list.push('味付けの名前が重複');
    const used = new Set([...Object.values(placeProps), ...Object.values(placeStructures)].flatMap(words));
    for (const item of propList) {
      rule(item.ja, item.rule);
      if (!used.has(item.ja)) list.push('どの場所にも出ない味付け ' + item.ja);
      for (const w of words(item.rule)) {
        if (w[0] === 'r') w.slice(1).split('|').forEach((n) => regions.includes(n) || list.push(item.ja + ' のエリア ' + n));
        if (/^a[^a-z]/.test(w)) w.slice(1).split('|').forEach((n) => areaNames.has(n) || list.push(item.ja + ' の場所 ' + n));
      }
    }
    const motifNames = motifList.map((m) => m[0]);
    if (new Set(motifNames).size !== motifNames.length) list.push('モチーフの名前が重複');
    const wanted = stillSets.flatMap(words);
    for (const name of wanted) if (!motifNames.includes(name)) list.push('モチーフにない ' + name);
    return list;
  });
  check(problems.length === 0, '建造物・味付け・静物のデータに不備がない ' + problems.join(' / '));

  // まるっと生成を繰り返し、矛盾した組み合わせが出ないことを確かめる
  const clashes = await page.evaluate(() => {
    const bad = new Set();
    const seen = new Set();
    for (const scope of ['scene', 'building', 'still', 'all', 'props']) {
      $('scope').value = scope;
      for (let i = 0; i < 400; i++) {
        whole();
        if (!$('prompt').value || /undefined|null|false|, ,/.test($('prompt').value)) bad.add('出力が不正: ' + $('prompt').value);
        for (const n of variants[0].notices) bad.add(scope + ': ' + n);
        if (mode !== 'scene') continue;
        const place = chosen('place')[0];
        seen.add(place);
        const context = propContext();
        if (!fits(placeRules[place], context)) bad.add('場所 ' + place + ' ' + context.era + ' ' + context.region);
        if (scope === 'building' && !buildings[place]) bad.add('建造物以外 ' + place);
        if (context.snow && context.season !== '冬') bad.add('冬以外の雪');
        for (const state of Object.values(propRows)) {
          if (state.item && !fits(state.item.rule, context)) bad.add('味付け ' + state.item.ja + ' @ ' + place);
        }
      }
    }
    for (const [name] of fields.place[2].slice(1)) if (!seen.has(name)) bad.add('一度も出ない場所 ' + name);
    return [...bad].slice(0, 8);
  });
  check(clashes.length === 0, 'まるっと生成で矛盾が出ない ' + clashes.join(' / '));

  // 固定した項目を守る
  await page.reload();
  const kept = await page.evaluate(() => {
    setValue('place', 'ホテル');
    setValue('grade', '高級');
    update();
    setValue('view', '内観');
    update();
    setValue('area', 'ロビー');
    for (const key of ['grade', 'area']) document.querySelector('[data-lock="' + key + '"]').click();
    for (let i = 0; i < 200; i++) {
      (i % 4 ? whole : roll)();
      if (mode !== 'scene' || chosen('place')[0] !== 'ホテル' || chosen('grade')[0] !== '高級' || chosen('area')[0] !== 'ロビー') return false;
    }
    return true;
  });
  check(kept, '鍵で固定した場所・グレードを守る');
  const defaults = await page.evaluate(() => {
    return Object.entries(fields)
      .filter(([, [, , options]]) => options.some((o) => o[0] === '指定なし'))
      .filter(([key]) => !['view', 'area'].includes(key))
      .map(([key, [title, , options]]) => [title, options[0][0]]);
  });
  const notDefault = defaults.filter(([, name]) => name !== '指定なし').map(([title]) => title);
  check(notDefault.length === 0, '「指定なし」がある項目は指定なしが初期値 ' + notDefault.join(' / '));
  await page.check('#series');
  check((await page.locator('#variants button').count()) === 3, '建物一式で3枚分のプロンプトが出る');
  await page.uncheck('#series');

  // 空間の状態・カメラアングル・見る方向・ピント
  const extra = await page.evaluate(() => {
    setValue('place', '指定なし');
    update();
    setConditions(['廃墟', '植物に覆われた']);
    update();
    const multi = $('prompt').value.includes('abandoned ruins') && $('prompt').value.includes('overgrown');
    const box = [...document.querySelectorAll('#condition input')];
    box.find((input) => input.value === '整った空間').click();
    const clash = conditionNames().join() === '整った空間';
    setConditions([]);
    setValue('angle', '２階・屋上から（俯角30°）');
    setValue('facing', '斜め前');
    render();
    const angle = $('prompt').value.includes('30 degrees downward') && $('prompt').value.includes('three-quarter front view');
    setValue('angle', '真上から俯瞰（90°）');
    render();
    const skipped = !$('prompt').value.includes('three-quarter front view');
    setValue('focus', 'ソフトフォーカス');
    render();
    const soft = $('prompt').value.includes('soft focus');
    return { multi, clash, angle, skipped, soft, frame: document.querySelector('#frame #ratio') !== null, noTilt: !fields.tilt };
  });
  check(extra.multi, '空間の状態を複数選べる（廃墟＋植物に覆われた）');
  check(extra.clash, '矛盾する状態は自動で外れる');
  check(extra.angle, 'カメラアングル（角度つき）と見る方向がプロンプトに入る');
  check(extra.skipped, '真上から俯瞰では見る方向を省く');
  check(extra.soft, 'ピントにソフトフォーカスがある');
  check(extra.frame, '画面比率は独立した項目にある');
  check(extra.noTilt, 'カメラの角度はカメラアングルにまとめた');

  // 新しい場所
  const places = await page.evaluate(() => {
    setValue('place', '地下倉庫（個室）');
    setValue('weather', '雨');
    update();
    const cellar = propContext().inside === true && !$('prompt').value.includes('ripples');
    const groups = placeGroups.map(([name]) => name);
    setValue('weather', '指定なし');
    setValue('place', '指定なし');
    update();
    return { cellar, groups: ['倉庫・工事現場', '海・水辺', '山・森', '田園・公園'].every((name) => groups.includes(name)) };
  });
  const neon = await page.evaluate(() => {
    setValue('lsource', 'ネオン');
    render();
    const ok = $('prompt').value.includes('colorful neon glow') && document.querySelectorAll('#lsource optgroup').length === 4;
    setValue('lsource', '指定なし');
    render();
    return ok;
  });
  check(neon, '光源を分類つきで選べる');
  check(places.cellar, '地下倉庫は屋内として扱い、天候を入れない');
  check(places.groups, '場所の分類（倉庫・工事現場／海・水辺／山・森／田園・公園）がある');

  // 場所ごとの建造物
  const structure = await page.evaluate(() => {
    const row = propRows['建造物'];
    const names = () => [...row.itemInput.options].map((o) => o.text);
    setValue('era', '現代');
    setValue('region', '指定なし');
    setValue('place', '広場');
    update();
    row.modeInput.value = 'self';
    row.modeInput.dispatchEvent(new Event('change'));
    // 前の確認のランダム生成で選ばれた建造物が残ることがあるので、時計台を選び直す
    row.itemInput.value = [...row.itemInput.options].find((o) => o.text === '時計台').value;
    row.itemInput.dispatchEvent(new Event('change'));
    const clock = row.item?.ja === '時計台' && $('prompt').value.includes('clock tower');
    const many = names().length >= 15 && names().includes('凱旋門');
    row.modeInput.value = 'auto';
    row.modeInput.dispatchEvent(new Event('change'));
    setValue('place', '海岸');
    update();
    const follows = names().includes('灯台') && !names().includes('凱旋門') && names().includes(row.item.ja);
    setValue('place', '映画館');
    update();
    setValue('view', '内観');
    update();
    setValue('area', '映写室');
    update();
    const noWindow = !suitable('建造物').some((item) => has(item.rule, 'win') || has(item.rule, 'out'));
    row.modeInput.value = 'none';
    row.modeInput.dispatchEvent(new Event('change'));
    setValue('view', '指定なし');
    setValue('place', '指定なし');
    update();
    return { clock, many, follows, noWindow, place: $('setting').parentElement.contains(row.itemInput) };
  });
  check(structure.clock, '広場で建造物に時計台を選べる');
  check(structure.many && structure.follows, '建造物の候補が場所ごとに変わる');
  check(structure.noWindow, '窓のない部屋に窓や屋外の建造物を出さない');
  check(structure.place, '建造物は「舞台」にある');

  // ごみ・汚れ・ダメージ
  const dirt = await page.evaluate(() => {
    setValue('place', '喫茶店');
    update();
    setValue('view', '内観');
    update();
    setConditions(['廃墟']);
    $('damage-mode').value = 'auto';
    update();
    const inside = damagePicked.every(([, , rule]) => !words(rule).includes('out'));
    const strong = $('prompt').value.includes('heavy, pronounced') && $('prompt').value.includes('throughout the entire scene');
    $('damage-mode').value = 'self';
    $('damage-mode').dispatchEvent(new Event('change'));
    for (const input of damageChecks.values()) input.checked = false;
    damageChecks.get('蜘蛛の巣').checked = true;
    $('damage-strength').selectedIndex = 1;
    update();
    const chosenOne = $('prompt').value.includes('cobwebs in the corners') && $('prompt').value.includes('faint, subtle');
    damageChecks.get('ガラスの拭き汚れ').checked = true;
    $('damage-ratio').value = 'さりげなく';
    update();
    const subtle = $('prompt').value.includes('wipe marks') && $('prompt').value.includes('noticed only on a closer look');
    $('damage-mode').value = 'none';
    setConditions([]);
    setValue('view', '指定なし');
    update();
    return { inside, strong, chosenOne, subtle, off: !$('prompt').value.includes('signs of litter') };
  });
  check(dirt.inside, 'おまかせのごみ・汚れは内観では屋内の候補だけ');
  check(dirt.strong, '廃墟ではおまかせで強く全体に');
  check(dirt.chosenOne, 'ごみ・汚れを自分で選び、強さを変えられる');
  check(dirt.subtle, 'ガラスの拭き汚れと「さりげなく」を選べる');
  check(dirt.off, 'なしにするとごみ・汚れは入らない');

  // 静物とデッサン
  await page.click('[data-mode="still"]');
  await page.click('summary:has-text("モチーフ")');
  await page.click('#simple');
  check((await prompt()).includes('a single isolated subject'), 'シンプルな静物のプロンプト');
  await page.click('#in-scene');
  check((await prompt()).includes('environmental still life') && (await prompt()).includes('lived-in room'), '空間アイテムの静物');
  check((await page.locator('#drawing').count()) === 0, 'デッサン用プリセットはない');
  await page.click('summary:has-text("置き方")');
  await page.evaluate(() => {
    setValue('style', '写実的');
    setValue('palette', '自然な色');
  });
  await page.selectOption('#spurpose', 'デッサン用の見本');
  check((await page.textContent('#assignment')).includes('課題'), '目的をデッサン用の見本にすると課題文が出る');
  check((await page.locator('#variants button').count()) === 2, 'カラーと白黒版が出る');
  await page.fill('#still-free', '青い陶器の鳥 / blue ceramic bird');
  check((await prompt()).includes('blue ceramic bird') && !(await prompt()).includes('青い'), '自由入力の英語を使う');
  check(errors.length === 0, 'エラーなし ' + errors.join(' / '));
  await page.close();
}

await browser.close();
console.log(failures ? `\n${failures} 件の確認に失敗しました` : '\nすべて成功');
process.exit(failures ? 1 : 0);
