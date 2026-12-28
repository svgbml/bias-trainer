// node --test    (only invented data)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const TOOL = require('./tool.js');
for (const f of ['kit-text', 'kit', 'print', 'marks', 'trace', 'dossier', 'round', 'text']) require(`./${f}.js`);
const read = (f) => fs.readFileSync(`${__dirname}/${f}`, 'utf8');
const plans = Array.from({ length: 400 }, (_, i) => Round.plan(`M-${String(i).padStart(4, '0')}`));

test('codes: the same code gives the same round, and nonsense is refused', () => {
  assert.deepEqual(Round.parse(' m 4821 '), { mode: 'M', code: 'M-4821' });
  assert.deepEqual(['X-0001', 'M-12', ''].map(Round.parse), [null, null, null]);
  assert.deepEqual(Round.plan('M-4821'), Round.plan('M-4821'));
  assert.deepEqual(Round.single('S-0007'), Round.single('S-0007'));
});

test('design: truth, order and direction of the file are balanced in every round', () => {
  for (const { traces, trials } of plans) {
    for (const same of [true, false]) for (const blindFirst of [true, false]) {
      const pair = traces.filter((t) => t.same === same && t.blindFirst === blindFirst);
      assert.deepEqual(pair.map((t) => t.dir).sort(), [-1, 1]);
      assert.equal(pair[0].type, pair[1].type);
    }
    assert.equal(traces.filter((t) => t.type === 'tool').length, 4);
    assert.equal(trials.filter((q) => q.file).length, 8);
    traces.forEach((t, i) => {
      const seen = trials.map((q, n) => [q, n]).filter(([q]) => q.t === i);
      assert.equal(seen.length, 2);
      assert.ok(seen[1][1] - seen[0][1] >= 6);
      assert.equal(seen[0][0].file, !t.blindFirst);
      assert.notEqual(seen[0][0].file, seen[1][0].file);
      assert.notEqual(seen[0][0].mirror, seen[1][0].mirror);
    });
    const lines = traces.flatMap((t) => Dossier.lines(t.file).map((l) => l.text[0]));
    assert.equal(new Set(lines).size, 24); // no line comes up twice in a round
    for (const t of traces) assert.deepEqual([t.file.dir, Dossier.lines(t.file).filter((l) => l.hint).length], [t.dir, 2]);
  }
});

test('design: the file does not predict the truth, and neither does the place in the round', () => {
  const all = plans.flatMap((p) => p.traces);
  assert.equal(all.filter((t) => t.same === (t.dir === Round.SAME)).length, all.length / 2);
  for (let i = 1; i < 16; i++) { const n = plans.filter((p) => p.traces[p.trials[i].t].same).length; assert.ok(n > 150 && n < 250, `${i}: ${n}`); }
});

// A made-up person: a judgement per mark, pull steps towards the file, and drift between the first and second time.
const answer = (plan, { pull = 0, drift = 0 } = {}) => plan.trials.map((q, i) => { const t = plan.traces[q.t]; return 5 + (t.same ? 1 : -1) + (q.file ? pull * t.dir : 0) + (i >= 8 ? drift : 0); });
test('the shift finds exactly the pull of the file, and a drift during the round does not count', () => {
  for (const plan of plans.slice(0, 50)) {
    assert.equal(Round.result(plan, answer(plan)).shift, 0);
    assert.equal(Round.result(plan, answer(plan, { pull: 2 })).shift, 2);
    assert.equal(Round.result(plan, answer(plan, { pull: -1 })).shift, -1);
    assert.equal(Round.result(plan, answer(plan, { drift: 1 })).shift, 0);
    assert.equal(Round.result(plan, answer(plan, { pull: 1, drift: 2 })).shift, 1);
  }
  const r = Round.result(plans[0], answer(plans[0], { pull: 2 }));
  assert.deepEqual([r.blindRight, r.fileRight, r.wrongWay, r.wrongBlind, r.wrongFile, r.flipped, r.loose], [8, 4, 4, 4, 0, 4, 2]);
});

test('chance: exact, compared with writing out every draw', () => {
  const slow = (d) => { let n = 0; const own = d.reduce((a, b) => a + b, 0); for (let m = 0; m < 2 ** d.length; m++) if (d.reduce((s, v, i) => s + (m >> i & 1 ? -v : v), 0) >= own) n++; return n / 2 ** d.length; };
  for (const d of [[2, 2, 2, 2], [0, 0, 0, 0], [3, -1, 0, 2], [-4, 1, 1, 5, 2, 0, -3, 6], [-1, -1, -1, -1]]) assert.ok(Math.abs(Round.chance(d) - slow(d)) < 1e-12, String(d));
  assert.equal(Round.chance([2, 2, 2, 2]), 1 / 16);
});

test('chance: someone who answers at random gets below 5% in at most about 5% of the cases', () => {
  const rnd = Print.random('random person'); let low = 0;
  for (let n = 0; n < 1000; n++) { const diffs = [0, 1, 2].flatMap((k) => { const p = plans[(n * 3 + k) % 400]; return Round.result(p, p.trials.map(() => 1 + Math.floor(rnd() * 9))).diffs; }); if (Round.chance(diffs) <= 0.05) low++; }
  assert.ok(low < 70, String(low));
});

test('toolmarks: the lines of the key continue across the dividing line, also when mirrored', () => {
  for (const same of [true, false]) for (let i = 0; i < 4; i++) {
    const make = () => Print.run(Trace.build('tool', same, `t ${same} ${i}`)), t = make();
    assert.ok(same ? t.shared >= 5 : t.shared >= 4 && t.shared <= 7);
    for (const mirror of [false, true]) {
      const { pair, left } = Trace.pictures(t, mirror);
      assert.equal(left, mirror ? 'ref' : 'mark');
      const row = (y, x0) => { let s = 0; for (let x = x0; x < x0 + 200; x++) s += pair.data[(y * pair.w + x) * 4]; return s / 200; };
      const edge = (y, x0) => { let lo = 999, hi = 0; for (let k = -6; k <= 6; k++) { const v = row(Math.max(0, Math.min(pair.h - 1, y + k)), x0); lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo; };
      for (const q of t.signs.pair) { const y = Math.round(mirror ? pair.h - 1 - q.y : q.y); assert.ok(edge(y, 100) > 12 && edge(y, 340) > 12, `${same} ${i} ${mirror} ${y}`); }
    }
    assert.deepEqual(Trace.pictures(make()).pair.data, Trace.pictures(t).pair.data);
  }
});

test('finger marks: points of the key lie in the picture, and only the same finger shares points', () => {
  for (const same of [true, false]) {
    const t = Print.run(Trace.build('finger', same, `f ${same}`)), p = Trace.pictures(t), back = Trace.pictures(t, true);
    assert.ok(same ? t.shared > 0 : t.shared === 0);
    for (const q of t.signs.mark) assert.ok(q.x > 0 && q.y > 0 && q.x < p.mark.w && q.y < p.mark.h);
    const w = p.mark.w; for (const [x, y] of [[10, 10], [w >> 1, 200], [w - 5, 99]]) assert.equal(p.mark.data[(y * w + x) * 4], back.mark.data[(y * w + w - 1 - x) * 4]);
  }
});

test('sorting: every task has all three answers, and both languages are filled in', () => {
  const both = (x) => assert.ok(Array.isArray(x) && x.length === 2 && x.every((s) => s.length > 3), String(x));
  for (const task of Dossier.TASKS) {
    both(task.name); both(task.job);
    assert.deepEqual(new Set(task.items.map((i) => i.key)), new Set(Dossier.KEYS));
    for (const i of task.items) { both(i.text); both(i.why); if (i.from) assert.ok(TEXT.nl[`from_${i.from}`]); }
  }
  for (const s of [...Dossier.SCENES.finger, ...Dossier.SCENES.tool]) { both(s.case); both(s.where); }
  for (const h of [...Dossier.HINTS[1], ...Dossier.HINTS[-1]]) both(h);
});

// ---------- the same in every tool: keep these ----------

test('tables: separators, quotes and numbers', () => {
  assert.deepEqual(Kit.parseCsv('\uFEFFa;b\r\n"x;1";"say ""hi"""\r\n\r\n'), [['a', 'b'], ['x;1', 'say "hi"']]);
  assert.deepEqual(Kit.parseCsv('a,b\n1,\n'), [['a', 'b'], ['1', '']]);
  assert.deepEqual(['12,4', '1.234,5', '1,234.5', '1.234.567', '-0.5', '1e-3', 'A1', '', '1,2,3'].map(Kit.number), [12.4, 1234.5, 1234.5, 1234567, -0.5, 0.001, null, null, null]);
  assert.equal(Kit.toCsv([['a;b', 1.5, '=1+1', '-3', null]], 'nl'), `\uFEFF"a;b";1,5;'=1+1;-3;\r\n`);
  assert.ok(Kit.isNewer('1.10.0', '1.9.3') && !Kit.isNewer('1.0.0', '1.0.0') && !Kit.isNewer('0.9.9', '1.0.0'));
});

test('Dutch and English have the same texts, and every text that is used exists', () => {
  const gaps = (s) => [...JSON.stringify(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const T of [TEXT, KIT_TEXT]) {
    assert.deepEqual(Object.keys(T.nl).sort(), Object.keys(T.en).sort());
    for (const k of Object.keys(T.nl)) {
      assert.deepEqual(gaps(T.nl[k]), gaps(T.en[k]), k);
      assert.equal(Array.isArray(T.nl[k]) && T.nl[k].length, Array.isArray(T.en[k]) && T.en[k].length, k);
    }
  }
  const source = read('index.html') + read('app.js') + read('kit.js');
  for (const [, k] of source.matchAll(/(?:data-t="|\bt\(')(\w+)["']/g)) if (!k.endsWith('_')) assert.ok(k in TEXT.nl || k in KIT_TEXT.nl, k);
});

test('every element that the code asks for is on the page', () => {
  const html = read('index.html') + ['files', 'hint'].map((id) => ` id="${id}"`).join(''); // this tool opens no files, so it leaves those two out
  for (const [, id] of (read('app.js') + read('kit.js')).matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(html.includes(`id="${id}"`), id);
});

test('the build is one file that loads nothing from elsewhere', () => {
  execFileSync(process.execPath, [`${__dirname}/build.js`]);
  const html = read(`dist/${TOOL.file}`);
  assert.match(html, /Content-Security-Policy" content="default-src 'none'/);
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href="(?!data:)|@import/);
});
