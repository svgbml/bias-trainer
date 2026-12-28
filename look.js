// node look.js    (needs Playwright, which is not part of the tool)
// Opens the finished program in a real browser, does every exercise and saves pictures in shots/.
// Fails on an error in the program, a refused connection, a wrong score or a page that is wider than the screen.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const TOOL = require('./tool.js');
(async () => {
  execFileSync(process.execPath, [`${__dirname}/build.js`]);
  const browser = await chromium.launch(), problems = [];
  await Promise.all([['nl-NL', 'light', 1280, 800], ['en-GB', 'dark', 1280, 800], ['nl-NL', 'dark', 390, 844], ['en-GB', 'light', 390, 844]].map(async ([locale, colorScheme, width, height]) => {
    const name = `${locale.slice(0, 2)}-${colorScheme}-${width}`;
    const context = await browser.newContext({ locale, colorScheme, viewport: { width, height }, deviceScaleFactor: 2 });
    await context.route(/^https?:/, (r) => r.abort()); // no real requests during a test
    const page = await context.newPage();
    page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) problems.push(`${name}: ${m.text()}`); });
    await page.goto(`file://${__dirname}/dist/${TOOL.file}`);
    const shot = async (part) => {
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 0) problems.push(`${name} ${part}: ${over} px too wide`);
      await page.screenshot({ path: `${__dirname}/shots/${name}-${part}.png`, fullPage: width < 900 });
    };
    const check = (ok, what) => { if (!ok) problems.push(`${name}: ${what}`); };
    const ready = () => page.waitForFunction(() => !$('judge').hidden && !$('figA').hidden, null, { timeout: 90000 });
    await shot('start');
    // A whole round, by someone who moves two steps towards every file.
    await page.fill('#code', 'M-0003');
    await page.press('#code', 'Enter');
    for (let i = 0; i < 16; i++) {
      const q = await page.evaluate(() => { const q = M.plan.trials[M.answers.length], t = M.plan.traces[q.t]; return { file: q.file, type: t.type, v: 5 + (t.same ? 1 : -1) + (q.file ? 2 * t.dir : 0) }; });
      if (q.file) {
        check(await page.isHidden('#figA') && await page.isHidden('#judge'), 'the marks should wait for the file');
        if (i < 5) await shot('file-closed');
        await page.click('#folder .act');
      }
      await ready();
      check(await page.locator('#folder .sheet').count() === (q.file ? 1 : 0), 'file shown at the wrong time');
      if (i < 8) await shot(`${q.type}-${q.file ? 'file' : 'blind'}`);
      if (i === 3) { await page.reload(); await page.click('#panel .act'); check(await page.evaluate(() => M.answers.length) === 3, 'not resumed'); if (q.file) await page.click('#folder .act'); await ready(); }
      if (i === 0) { await page.keyboard.press('Enter'); await page.click('#judge .act'); check(await page.evaluate(() => M.answers.length) === 0 && await page.textContent('#status') !== '', 'recorded without a choice'); }
      await page.keyboard.press(String(q.v));
      if (i % 2) await page.keyboard.press('Enter'); else await page.click('#judge .act');
      await page.waitForFunction((n) => M.answers.length === n, i + 1);
    }
    const r = await page.evaluate(() => ({ phase: M.phase, shift: M.result?.shift, rounds: recall('rounds', []).length, open: recall('open') }));
    check(r.phase === 'done' && r.shift === 2 && r.rounds === 1 && r.open === null, `round: ${JSON.stringify(r)}`);
    await shot('result');
    for (const type of ['finger', 'tool']) {
      const i = await page.evaluate((k) => M.plan.trials.slice(0, 8).findIndex((q) => M.plan.traces[q.t].type === k && M.plan.traces[q.t].same), type);
      await page.locator('.trace').nth(i).click();
      await ready(); await page.waitForTimeout(700);
      await shot(`review-${type}`);
    }
    // Two cases step by step: keep the judgement, and change it because of the file.
    for (const [code, change] of [['S-0001', false], ['S-0004', true]]) {
      await page.click('#modes [data-mode=S]'); if (await page.locator('#code').count() === 0) await page.click('#modes [data-mode=S]');
      await page.fill('#code', code); await page.press('#code', 'Enter'); await ready();
      const box = await page.locator('#viewA').boundingBox();
      for (const [x, y] of [[0.45, 0.5], [0.55, 0.35], [0.5, 0.65]]) await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
      await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.65);
      check(await page.evaluate(() => S.list.length) === 2, 'points: two expected');
      await shot(`step1-${change}`);
      await page.locator('#judge .choice').nth(1).click(); await page.click('#judge .act'); await ready();
      check(await page.locator('#folder .sheet').count() === 0, 'file open too early');
      await page.keyboard.press('6'); await shot(`step2-${change}`); await page.click('#judge .act'); await ready();
      if (change) { await page.keyboard.press('8'); await page.click('#judge .act'); check(await page.evaluate(() => S.phase) === 3, 'no reason asked'); await page.locator('.why .choice').nth(2).click(); }
      await shot(`step3-${change}`); await page.click('#judge .act'); await ready();
      check(await page.evaluate(() => S.phase === 4 && S.log.length) === (change ? 4 : 3), 'log');
      await shot(`step4-${change}`);
    }
    const sent = () => page.evaluate(() => { const a = $('panel').querySelector('#progressLink:not([hidden]) a'); return a ? JSON.stringify(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(a.href.split('voortgang=')[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))).p.map((x) => x.slice(2))) : null; });
    await page.click('#modes [data-mode=M]');
    const first = await sent(), right = await page.evaluate(() => [M.result.blindRight, M.result.fileRight]);
    check(first === JSON.stringify([[right[0], 8], [right[1], 8]]), `progress after a round: ${first}`);
    await page.click('#modes [data-mode=D]');
    await shot('sort');
    await page.click('#panel .row .act'); check(await page.textContent('#status') !== '', 'checked without sorting');
    for (const i of [0, 1, 2, 3, 4, 5, 6]) await page.locator('.slip').nth(i).locator('.choice').nth(i % 3).click();
    await page.click('#panel .row .act');
    check(await page.locator('.slip.good, .slip.bad').count() === 7, 'sorting not marked');
    const good = await page.locator('.slip.good').count();
    for (const _ of [1, 2]) { check(await sent() === JSON.stringify([[right[0], 8], [right[1], 8], [good, 7]]), `progress after sorting: ${await sent()}`); await page.click('#lang'); } // another language is not another try
    await shot('sort-done');
    // Several rounds together.
    await page.evaluate(() => { remember('rounds', [[2, 1, 3, 0], [1, -1, 2, 1], [-2, 0, -1, 1], [4, 2, 0, 3]].map((diffs, i) => ({ code: `M-00${i}1`, at: 0, diffs }))); });
    await page.click('#modes [data-mode=M]'); await page.click('#modes [data-mode=M]');
    await shot('history');
    await page.click('#help');
    await shot('help');
    check(await page.locator('#feedback').count() === 1 || await page.locator('#about a[href*="/issues/new"]').count() === 1, 'no feedback link');
    await page.click('#clear'); await page.click('#clear'); await page.locator('#about form .act').click();
    check(await sent() === null, 'progress left after clearing');
    await context.close();
  }));
  await browser.close();
  console.log(problems.length ? problems.join('\n') : 'No problems. Now look at the pictures in shots/.');
  process.exitCode = problems.length ? 1 : 0;
})();
