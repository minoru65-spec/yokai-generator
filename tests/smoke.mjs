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
    fields: [...materialFields.map((f) => [f.label, f.options]), ['動物・昆虫', animalMotifs]],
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
    sheetShot,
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
  check(data.shots.includes(data.sheetShot), '構図: キャラクターシートの選択肢がある');
  check(data.helpMissing.length === 0, '説明: 対応する入力欄がある ' + data.helpMissing.join(','));

  const output = () => page.inputValue('#output');
  const first = await output();
  check(
    !first.includes('基本属性A：') && first.includes('--v 6.1'),
    '初期状態のChatGPT用プロンプト（素材はすべて「指定なし」）',
  );
  await page.click('#mjTab');
  check((await output()).startsWith('An original Japanese yokai'), 'Midjourney簡易版プロンプト');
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
      document.querySelectorAll('#' + key + ' optgroup').length === optionGroups[key].length,
      [...document.getElementById(key).options].every((o, i) => o.text === fields[key][2][i][0]),
    ]),
  );
  for (const [title, count, hasGroups, sameOrder] of groups) {
    check(count > 0 && hasGroups && sameOrder, `${title}: 分類の見出し付きで並ぶ`);
  }
  await page.selectOption('#style', '黒板アート');
  check((await prompt()).includes('chalkboard') && !(await prompt()).includes('--style raw'), '絵の仕上がりでは写真向けの指定が入らない');
  await page.selectOption('#style', '写実的');
  await page.click('[data-palette="白黒"][data-contrast="2"]');
  check((await page.inputValue('#palette')) === '白黒', 'カラープリセットでパレットが変わる');
  let changed = false;
  for (let i = 0; i < 5 && !changed; i++) {
    await page.click('#roll');
    changed = (await prompt()) !== first;
  }
  check(changed, 'おまかせで内容が変わる');
  check(errors.length === 0, 'エラーなし ' + errors.join(' / '));
  await page.close();
}

await browser.close();
console.log(failures ? `\n${failures} 件の確認に失敗しました` : '\nすべて成功');
process.exit(failures ? 1 : 0);
