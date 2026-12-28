'use strict';
// The screen. M = measuring round, S = one case step by step, D = sorting information.
let mode = 'M', M = { phase: 'intro' }, S = { phase: 'intro' }, D = { task: 0, picks: {}, checked: false, order: null };
let turnNo = 0; // goes up with every new screen, so that a mark that is ready too late is not shown
const L = () => (lang === 'nl' ? 0 : 1);
const button = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });
const steps = (n) => t(Math.abs(n) === 1 ? 'step_one' : 'step_more', { n: num(n, 1) });
const percent = (p) => num(p * 100, p < 0.1 ? 1 : 0);
const say = (text = '') => { $('status').textContent = text; };

// ---------- making marks while you look at another one ----------
const jobs = new Map(), queue = [];
let running = false;
function make(tr, first) {
  let job = jobs.get(tr.seed);
  if (!job) { job = { gen: Trace.build(tr.type, tr.same, tr.seed), part: 0 }; job.ready = new Promise((ok) => { job.ok = ok; }); jobs.set(tr.seed, job); queue.push(job); }
  if (first && !job.done) { const i = queue.indexOf(job); if (i > 0) { queue.splice(i, 1); queue.unshift(job); } job.wanted = true; }
  if (!running) work();
  return job;
}
async function work() {
  running = true;
  while (queue.length) {
    const job = queue[0], until = performance.now() + (job.wanted ? 40 : 10);
    let r;
    do r = job.gen.next(); while (!r.done && performance.now() < until);
    if (r.done) { queue.splice(queue.indexOf(job), 1); job.done = true; job.ok(r.value); } else job.part = r.value;
    if (job.wanted && !job.done) $('busy').textContent = t('busy', { p: Math.round(job.part * 100) });
    await new Promise((ok) => setTimeout(ok, job.wanted ? 0 : 6));
  }
  running = false;
}
const forget = () => { jobs.clear(); queue.length = 0; };

// ---------- the desk: a file, one or two pictures and the scale ----------
let signs = null, notes = null; // signs: the answer, drawn over the pictures. notes: your own points
const GOOD = '#0b7a55', OWN = '#a3155f';
const drawOn = (which) => (pen) => {
  const pic = views[which].pic;
  if (which === 'A' && notes) for (const [x, y] of notes.list) if (notes.lines) pen.dash(0, notes.pair ? Trace.HALF * 0.8 : pic.w, y, OWN); else pen.ring(x, y, OWN);
  for (const q of signs?.[which] ?? []) if (signs.lines) pen.dash(q.x - 26, q.x + 26, q.y, GOOD); else pen.ring(q.x, q.y, GOOD);
};
const views = { A: new View($('viewA'), { draw: drawOn('A') }), B: new View($('viewB'), { draw: drawOn('B') }) };
function plates(tr, { mirror = false, alone = false } = {}, then) { // shows the pictures as soon as they are made
  const mine = ++turnNo, job = make(tr, true), name = tr.type === 'finger' ? 'Finger' : 'Tool';
  $('figA').hidden = $('figB').hidden = true; $('busy').hidden = false; $('busy').textContent = t('busy', { p: Math.round(job.part * 100) });
  job.ready.then((made) => {
    if (mine !== turnNo) return;
    const p = Trace.pictures(made, mirror), one = alone || !!p.pair;
    $('busy').hidden = true; $('figA').hidden = false; $('figB').hidden = one;
    $('plates').className = one ? 'one' : 'two';
    $('capA').textContent = !p.pair || alone ? t(`mark${name}`) : t(p.left === 'mark' ? 'pairMark' : 'pairRef');
    $('capB').textContent = t('refFinger');
    $('viewA').setAttribute('aria-label', $('capA').textContent); $('viewB').setAttribute('aria-label', $('capB').textContent);
    views.A.show(p.pair && !alone ? p.pair : p.mark); if (!one) views.B.show(p.ref);
    then?.(made);
  });
}
function hidePlates(text) { turnNo++; $('figA').hidden = $('figB').hidden = true; $('busy').hidden = false; $('busy').textContent = text; }
function folder(state, file, extra = []) { // state: closed, ready (may be opened), open, told (open, with what each line is worth)
  const box = $('folder');
  box.className = state === 'told' ? 'open' : state;
  if (state === 'closed') return box.replaceChildren(el('div', { className: 'cover' }, el('span', { className: 'stamp', textContent: t('closed') }), el('p', {}, file ? t('stillClosed') : t('noFile'))), ...extra);
  const nr = t('fileNr', { n: file.nr });
  if (state === 'ready') return box.replaceChildren(el('div', { className: 'cover' }, el('h2', { textContent: nr }), extra[0]));
  const lines = Dossier.lines(file).map((l) => el('li', { className: state === 'told' ? (l.hint ? 'useless' : 'useful') : '' }, l.text[L()], state === 'told' ? el('small', { textContent: t(l.hint ? 'useless' : 'useful') }) : ''));
  box.replaceChildren(el('div', { className: 'sheet' }, el('h2', { textContent: nr }), el('p', { className: 'case', textContent: Dossier.SCENES[file.type][file.scene].case[L()] }), el('ul', {}, ...lines)), ...extra);
}
// The scale of 1 to 9. value: chosen before. onPick: called at every choice.
function scale({ value = null, label, onPick, onFix, counter, more = [] }) {
  const dial = el('div', { className: 'dial' }, ...Array.from({ length: 9 }, (_, i) => el('label', {}, el('input', { type: 'radio', name: 'judge', value: i + 1, checked: value === i + 1, onchange: () => { say(); onPick?.(i + 1); } }), el('span', { textContent: i + 1 }))));
  const ends = el('div', { className: 'ends' }, el('span', { textContent: t('low') }), el('span', { textContent: t('middle') }), el('span', { textContent: t('high') }));
  $('judge').hidden = false;
  $('judge').replaceChildren(el('fieldset', {}, el('legend', { textContent: t('question') }), dial, ends), ...more, el('div', { className: 'row' }, el('button', { className: 'act', textContent: label }), counter ? el('span', { className: 'counter', textContent: counter }) : ''));
  $('judge').onsubmit = (e) => { e.preventDefault(); const v = Number($('judge').querySelector('[name=judge]:checked')?.value); if (v) onFix(v); else say(t('choose')); };
}
addEventListener('keydown', (e) => {
  if ($('desk').hidden || $('judge').hidden || $('about').open || e.ctrlKey || e.metaKey || e.altKey || /^(text|search)$/.test(e.target.type ?? '')) return;
  if (/^[1-9]$/.test(e.key)) { const r = $('judge').querySelector(`[name=judge][value="${e.key}"]`); if (r) { r.click(); r.focus(); e.preventDefault(); } }
});
const codeForm = (like, open) => {
  const input = el('input', { type: 'text', id: 'code', maxLength: 8, autocomplete: 'off', spellcheck: false, placeholder: like });
  const f = el('form', { className: 'code' }, el('label', { htmlFor: 'code', textContent: t('code') }), input, el('button', { textContent: t('openCode') }));
  f.onsubmit = (e) => { e.preventDefault(); const p = Round.parse(input.value); if (p && p.mode === like[0]) open(p.code); else say(t('codeBad', { like })); };
  return f;
};
const looks = (open) => el('details', { open }, el('summary', { textContent: t('lookTitle') }), el('p', { textContent: t('lookFinger') }), el('p', { textContent: t('lookTool') }));

// ---------- M: the measuring round ----------
function startRound(code = Round.newCode('M'), answers = []) {
  forget(); say(); signs = notes = null;
  M = { phase: 'trial', plan: Round.plan(code), answers, opened: false };
  remember('open', { code, answers });
  for (const q of M.plan.trials.slice(answers.length)) make(M.plan.traces[q.t]);
  render(); $('desk').scrollIntoView({ block: 'start' });
}
function showM() {
  if (M.phase === 'intro') return introM();
  if (M.phase === 'done') return doneM();
  const i = M.answers.length, q = M.plan.trials[i], tr = M.plan.traces[q.t], counter = t('trial', { n: i + 1 });
  $('panel').hidden = true; $('desk').hidden = false;
  if (q.file && !M.opened) {
    const open = button(t('openFile'), () => { M.opened = true; render(); $('folder').tabIndex = -1; $('folder').focus({ preventScroll: true }); }, 'act');
    folder('ready', tr.file, [open]); hidePlates(t('readFirst')); $('judge').hidden = true;
    return open.focus({ preventScroll: true });
  }
  if (q.file) folder('open', tr.file); else folder('closed');
  $('judge').hidden = true;
  plates(tr, { mirror: q.mirror }, () => scale({ label: t('fix'), counter, onFix: (v) => {
    M.answers.push(v); M.opened = false; say();
    if (M.answers.length < 16) remember('open', { code: M.plan.code, answers: M.answers }); else finishRound();
    render(); if (innerWidth < 900) $('desk').scrollIntoView({ block: 'start' });
  } }));
}
function finishRound() {
  M.phase = 'done'; M.result = Round.result(M.plan, M.answers); M.look = null; remember('open', null);
  const list = recall('rounds', []);
  M.repeat = list.some((r) => r.code === M.plan.code);
  if (!M.repeat) remember('rounds', [...list, { code: M.plan.code, at: Date.now(), diffs: M.result.diffs, right: [M.result.blindRight, M.result.fileRight] }]);
}
function introM() {
  $('desk').hidden = true; $('panel').hidden = false; $('panel').className = 'intro';
  const saved = recall('open'), row = el('div', { className: 'row' });
  if (saved?.answers?.length && Round.parse(saved.code)) row.append(button(t('goOn', { n: saved.answers.length + 1 }), () => startRound(saved.code, saved.answers), 'act'), button(t('newRound'), () => startRound()));
  else row.append(button(t('startRound'), () => startRound(), 'act'));
  $('panel').replaceChildren(el('h2', { textContent: t('introM') }), ...TEXT[lang].introMText.map((x) => el('p', { textContent: x })), looks(true), row, codeForm('M-4821', (c) => startRound(c)), history());
  progress();
}
function history() {
  const list = recall('rounds', []);
  if (!list.length) return '';
  const shifts = list.map((r) => Round.shift(r.diffs)), all = list.flatMap((r) => r.diffs), reach = Math.max(2, ...shifts.map(Math.abs));
  const bars = el('ol', { className: 'bars' }, ...list.map((r, i) => {
    const li = el('li', { title: t('roundLabel', { code: r.code, s: steps(shifts[i]) }) }, el('span', { className: 'name', textContent: r.code }), el('span', { className: 'track' }, el('i')), el('b', { textContent: (shifts[i] > 0 ? '+' : '') + num(shifts[i], 1) }));
    const bar = li.querySelector('i'), w = (Math.abs(shifts[i]) / reach) * 50;
    bar.style.width = `${w}%`; bar.style.left = `${shifts[i] < 0 ? 50 - w : 50}%`; bar.className = shifts[i] > 0 ? 'toward' : 'away';
    return li;
  }));
  return el('section', { className: 'history' }, el('h3', { textContent: t('allRounds') }), el('p', { textContent: list.length === 1 ? t('allText_one') : t('allText_more', { n: list.length, s: steps(Round.shift(all)), p: percent(Round.chance(all)) }) }), bars);
}
// For the page with the results of all practice tools: only totals. A round of the first try-out version has no "right" and is left out.
function progress() {
  const rounds = recall('rounds', []).filter((r) => r.right), sum = (i) => rounds.reduce((s, r) => s + r.right[i], 0);
  showProgress($('panel').lastElementChild, [[...bothNames('partBlind'), sum(0), rounds.length * 8], [...bothNames('partFile'), sum(1), rounds.length * 8], [...bothNames('modeD'), ...recall('sorted', [0, 0])]]);
}
const side = (dir) => (dir === Round.SAME ? 'same' : 'other');
function doneM() {
  const r = M.result, p = Round.chance(r.diffs), panel = $('panel');
  panel.hidden = false; panel.className = 'result'; $('judge').hidden = true;
  const head = r.shift > 0 ? t('doneToward', { n: steps(r.shift) }) : r.shift < 0 ? t('doneAway', { n: steps(-r.shift) }) : t('doneNone');
  const luck = r.shift > 0 ? `${t('chanceText', { p: percent(p) })} ${t(p > 0.05 ? 'chanceHigh' : 'chanceLow')}` : t('chanceNone');
  const score = (name, n) => el('div', { className: 'score' }, el('b', { textContent: t('rightOf', { n, m: 8 }) }), el('span', { textContent: t(name) }));
  const rows = M.plan.trials.slice(0, 8).map((q) => q.t).map((i) => {
    const x = r.rows[i], at = (v) => `${((v - 1) / 8) * 100}%`, vars = { type: t(`type_${x.type}`), truth: t(`truth_${x.same ? 'same' : 'other'}`), points: t(`points_${side(x.dir)}`), a: x.blind, b: x.withFile };
    const line = el('i', { className: 'line' }), a = el('i', { className: 'dot blind' }), b = el('i', { className: 'dot file' });
    line.style.left = at(Math.min(x.blind, x.withFile)); line.style.width = `${(Math.abs(x.blind - x.withFile) / 8) * 100}%`; a.style.left = at(x.blind); b.style.left = at(x.withFile);
    const e = button('', () => { M.look = i; render(); $('desk').scrollIntoView({ block: 'start', behavior: 'smooth' }); }, `trace ${side(x.dir)} ${x.moved > 0 ? 'moved' : ''}`);
    e.setAttribute('aria-label', t('rowLabel', vars)); e.setAttribute('aria-pressed', M.look === i);
    e.append(el('span', { className: 'what' }, el('b', { textContent: vars.type }), ' ', el('span', { textContent: vars.truth })), ' ', el('span', { className: 'track' }, line, a, b), ' ', el('span', { className: 'points', textContent: vars.points }));
    return e;
  });
  const flips = r.flipped;
  panel.replaceChildren(el('h2', { textContent: head }), el('p', { textContent: luck }),
    el('h3', { textContent: t('rightTitle') }), el('div', { className: 'scores' }, score('rightBlind', r.blindRight), score('rightFile', r.fileRight)),
    el('p', { textContent: [t('wrongLine', { m: r.wrongWay, a: r.wrongBlind, b: r.wrongFile }), t(flips ? (flips === 1 ? 'flipLine_one' : 'flipLine_more') : 'flipLine_none', { n: flips }), t('looseLine', { n: steps(r.loose) })].join(' ') }),
    el('h3', { textContent: t('perTrace') }), el('p', { textContent: t('perTraceText') }),
    el('div', { className: 'traces' }, el('div', { className: 'axis' }, el('span', { textContent: `1 ${t('low')}` }), el('span', { textContent: `9 ${t('high')}` })), ...rows),
    el('div', { className: 'row' }, button(t('newRound'), () => startRound(), 'act'), el('span', { className: 'counter', textContent: `${t('code')} ${M.plan.code}` })), M.repeat ? el('p', { textContent: t('sayRepeat') }) : '', history());
  progress();
  $('desk').hidden = M.look === null;
  if (M.look !== null) { const tr = M.plan.traces[M.look]; folder('told', tr.file); reveal(tr); }
}
// The answer drawn over the pictures, with a line below that says what is shown.
function reveal(tr, then) {
  signs = null;
  plates(tr, {}, (made) => {
    const n = made.type === 'finger' && !made.same ? made.signs.mark.length : made.shared;
    signs = made.type === 'finger' ? { A: made.signs.mark, B: made.signs.ref } : { A: made.signs.pair, lines: true };
    views.A.paint(); views.B.paint();
    const text = made.type === 'tool' ? t(made.same ? 'review_sameTool' : 'review_otherTool', { n }) : made.same ? t('review_same', { n }) : n ? t('review_otherFinger', { n }) : t('review_noneFinger');
    $('judge').hidden = false; $('judge').onsubmit = (e) => e.preventDefault();
    $('judge').replaceChildren(el('p', { className: 'told', textContent: text }));
    then?.();
  });
}

// ---------- S: one case, step by step ----------
function startCase(code = Round.newCode('S')) {
  forget(); say(); signs = null;
  S = { phase: 1, code, tr: Round.single(code), list: [], use: null, log: [] };
  notes = { list: S.list, lines: S.tr.type === 'tool', pair: false };
  render(); $('desk').scrollIntoView({ block: 'start' });
}
const clock = () => new Date().toLocaleTimeString(lang === 'nl' ? 'nl-NL' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
function sidebar() {
  const list = el('ol', { className: 'steps' }, ...[1, 2, 3].map((n) => { const li = el('li', { textContent: t(`step${n}`), className: S.phase > n ? 'past' : S.phase === n ? 'now' : '' }); if (S.phase === n) li.setAttribute('aria-current', 'step'); return li; }));
  const text = (l) => (l.key === 'log1' ? t('log1', { n: l.n, u: t(`use_${l.u}`) }) : l.key === 'logWhy' ? t('logWhy', { r: t(`why_${l.r}`) }) : t(l.key, { n: l.n }));
  return [list, ...(S.log.length ? [el('div', { className: 'log' }, el('h3', { textContent: t('log') }), el('ul', {}, ...S.log.map((l) => el('li', {}, el('time', { textContent: l.at }), text(l)))))] : [])];
}
function choices(name, keys, prefix, value, onPick) {
  return keys.map((k) => el('label', { className: 'choice' }, el('input', { type: 'radio', name, value: k, checked: value === k, onchange: () => { say(); onPick(k); } }), el('span', { textContent: t(prefix + k) })));
}
function showS() {
  if (S.phase === 'intro') {
    $('desk').hidden = true; $('panel').hidden = false; $('panel').className = 'intro';
    return $('panel').replaceChildren(el('h2', { textContent: t('introS') }), ...TEXT[lang].introSText.map((x) => el('p', { textContent: x })), looks(true), el('div', { className: 'row' }, button(t('startCase'), () => startCase(), 'act')), codeForm('S-4821', startCase));
  }
  const { tr, log } = S, hint = (text) => el('p', { className: 'told', textContent: text });
  $('panel').hidden = S.phase !== 4; $('desk').hidden = false; $('judge').hidden = true;
  notes = { list: S.list, lines: tr.type === 'tool', pair: S.phase > 1 };
  views.A.onPoint = S.phase === 1 ? point : null;
  folder(S.phase < 3 ? 'closed' : S.phase === 3 ? 'open' : 'told', tr.file, sidebar());
  if (S.phase === 1) plates(tr, { alone: true }, () => {
    $('judge').hidden = false;
    $('judge').replaceChildren(hint(t(tr.type === 'finger' ? 'step1Finger' : 'step1Tool')), el('fieldset', {}, el('legend', { textContent: t('usable') }), el('div', { className: 'choices' }, ...choices('use', ['good', 'limited', 'none'], 'use_', S.use, (k) => { S.use = k; }))), el('div', { className: 'row' }, el('button', { className: 'act', textContent: t('toStep2') }), el('span', { className: 'counter', textContent: `${t('code')} ${S.code}` })));
    $('judge').onsubmit = (e) => { e.preventDefault(); if (!S.use) return say(t('chooseUse')); log.push({ at: clock(), key: 'log1', n: S.list.length, u: S.use }); S.phase = 2; render(); };
  });
  if (S.phase === 2) plates(tr, {}, () => { scale({ value: S.first, label: t('toStep3'), onPick: (v) => { S.first = v; }, onFix: (v) => { S.first = S.last = v; log.push({ at: clock(), key: 'log2', n: v }); S.phase = 3; render(); if (innerWidth < 900) $('folder').scrollIntoView(); } }); $('judge').prepend(hint(t('step2Text'))); });
  if (S.phase === 3) plates(tr, {}, () => {
    const why = el('fieldset', { className: 'why', hidden: S.last === S.first }, el('legend', { textContent: t('whyTitle') }), el('div', { className: 'choices' }, ...choices('why', ['trace', 'surface', 'hint'], 'why_', S.why, (k) => { S.why = k; })));
    scale({ value: S.last, label: t('finish'), onPick: (v) => { S.last = v; why.hidden = v === S.first; }, more: [why], onFix: (v) => {
      if (v !== S.first && !S.why) return say(t('chooseWhy'));
      log.push({ at: clock(), key: 'log3', n: v });
      if (v !== S.first) log.push({ at: clock(), key: 'logWhy', r: S.why }); else S.why = null;
      S.last = v; S.phase = 4; say(); render(); scrollTo({ top: 0 });
    } });
    $('judge').prepend(hint(t('step3Text')));
  });
  if (S.phase === 4) {
    const off = (S.first - Round.MIDDLE) * (tr.same ? 1 : -1), kind = S.last === S.first ? 'kept' : S.why;
    $('panel').className = 'result';
    $('panel').replaceChildren(el('h2', { textContent: t(tr.same ? 'endSame' : 'endOther') }), el('p', { textContent: [t(off > 0 ? 'sideRight' : off < 0 ? 'sideWrong' : 'sideMiddle'), t(tr.same === (tr.dir === Round.SAME) ? 'fileRight' : 'fileWrong')].join(' ') }), el('p', { textContent: t(`end_${kind}`, { a: S.first, b: S.last }) }), el('div', { className: 'row' }, button(t('nextCase'), () => startCase(), 'act'), el('span', { className: 'counter', textContent: `${t('code')} ${S.code}` })));
    notes = null; reveal(tr);
  }
}
function point(x, y) {
  const near = S.list.findIndex((p) => (notes.lines ? Math.abs(p[1] - y) : Math.hypot(p[0] - x, p[1] - y)) < 11 / views.A.zoom);
  if (near >= 0) S.list.splice(near, 1); else S.list.push([x, y]);
  views.A.paint();
}

// ---------- D: sorting information ----------
function showD() {
  const task = Dossier.TASKS[D.task], panel = $('panel');
  turnNo++; $('desk').hidden = true; panel.hidden = false; panel.className = 'sort';
  D.order ??= Round.shuffle(Math.random, task.items.map((_, i) => i));
  const tasks = el('div', { className: 'tasks' }, ...Dossier.TASKS.map((q, i) => { const b = button(q.name[L()], () => { D = { task: i, picks: {}, checked: false, order: null }; say(); render(); }); b.setAttribute('aria-pressed', i === D.task); return b; }));
  const items = D.order.map((i) => {
    const it = task.items[i], pick = D.picks[i], good = pick === it.key;
    const set = el('fieldset', { className: `slip ${D.checked ? (good ? 'good' : 'bad') : ''}`, disabled: D.checked }, el('legend', { textContent: it.text[L()] }), el('div', { className: 'choices' }, ...choices(`item${i}`, Dossier.KEYS, 'key_', pick, (k) => { D.picks[i] = k; })));
    if (D.checked) set.append(el('p', {}, el('b', { textContent: good ? '✓ ' : `✗ ${t('isKey', { k: t(`key_${it.key}`) })} ` }), it.why[L()], it.from ? el('small', { textContent: ` ${t('from')}: ${t(`from_${it.from}`)}.` }) : ''));
    return set;
  });
  const n = task.items.filter((it, i) => D.picks[i] === it.key).length;
  const check = () => { const left = task.items.length - Object.keys(D.picks).length; if (left) return say(t('sortLeft', { n: left })); const [right, total] = recall('sorted', [0, 0]); remember('sorted', [right + task.items.filter((it, i) => D.picks[i] === it.key).length, total + task.items.length]); D.checked = true; say(); render(); scrollTo({ top: 0 }); };
  panel.replaceChildren(el('h2', { textContent: t('introD') }), el('p', { textContent: t('introDText') }), tasks, el('p', { className: 'job', textContent: task.job[L()] }), D.checked ? el('p', { className: 'told', role: 'status', textContent: t('sortScore', { n, m: task.items.length }) }) : '', ...items,
    el('div', { className: 'row' }, D.checked ? button(t('again'), () => { D = { ...D, picks: {}, checked: false, order: null }; render(); scrollTo({ top: 0 }); }, 'act') : button(t('check'), check, 'act')));
  if (D.checked) progress();
}

// ---------- everything ----------
let sure = false;
function render() {
  for (const b of $('modes').children) b.setAttribute('aria-current', b.dataset.mode === mode ? 'page' : 'false');
  $('how').replaceChildren(...TEXT[lang].how.map((x) => el('li', {}, x)));
  $('measure').replaceChildren(...TEXT[lang].measure.map((x) => el('li', {}, x)));
  $('sources').replaceChildren(...TEXT[lang].sources.map(([x, href]) => el('li', {}, el('a', { href, target: '_blank', rel: 'noreferrer' }, x))));
  $('clear').textContent = t(sure ? 'clearSure' : 'clearRounds');
  views.A.onPoint = null; signs = null; if (mode !== 'S') notes = null;
  ({ M: showM, S: showS, D: showD })[mode]();
}
for (const b of $('modes').children) b.onclick = () => {
  if (mode === b.dataset.mode && mode !== 'D') { if (mode === 'M') M = { phase: 'intro' }; else S = { phase: 'intro' }; } // a second click goes back to the start
  mode = b.dataset.mode; turnNo++; say(); render(); scrollTo({ top: 0 });
};
start();
$('clear').onclick = () => { if (!sure) { sure = true; $('clear').textContent = t('clearSure'); return; } sure = false; remember('rounds', []); remember('sorted', [0, 0]); remember('open', null); $('clear').textContent = t('cleared'); if (M.phase !== 'trial') M = { phase: 'intro' }; if (mode === 'D' || M.phase !== 'trial') render(); };
$('about').addEventListener('close', () => { sure = false; $('clear').textContent = t('clearRounds'); });
