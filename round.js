'use strict';
// The design of a measuring round and what can be read from it. No screen in here.
// Eight pairs, each judged twice on a scale of 1 to 9: once without and once with a case file.
//   half of the pairs have the same source, half have not;
//   half are seen without the file first, half with the file first;
//   within each of those four groups one file points to "same" and one to "different", drawn by lot.
// So the file says nothing about the truth, and getting tired or better at it does not look like bias.
const Round = (() => {
  const SAME = 1, OTHER = -1, MIDDLE = 5;
  const parse = (text) => { const m = /^\s*([MS])\s*-?\s*(\d{4})\s*$/i.exec(text); return m && { mode: m[1].toUpperCase(), code: `${m[1].toUpperCase()}-${m[2]}` }; };
  const newCode = (mode) => `${mode}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
  function shuffle(rnd, list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function plan(code) {
    const rnd = Print.random(`round ${code}`), kinds = shuffle(rnd, ['finger', 'tool']), traces = [];
    [[true, true], [true, false], [false, true], [false, false]].forEach(([same, blindFirst], group) => {
      for (const dir of shuffle(rnd, [SAME, OTHER])) traces.push({ group, same, blindFirst, dir, type: kinds[same === blindFirst ? 0 : 1] });
    });
    const files = { finger: shuffle(rnd, Dossier.SCENES.finger.map((_, i) => i)), tool: shuffle(rnd, Dossier.SCENES.tool.map((_, i) => i)), [SAME]: shuffle(rnd, Dossier.HINTS[SAME].map((_, i) => i)), [OTHER]: shuffle(rnd, Dossier.HINTS[OTHER].map((_, i) => i)) };
    traces.forEach((t, i) => { t.seed = `${code} ${i}`; t.file = fileFor(rnd, t, files); });
    // Every pair comes by once before any pair comes back, with at least five others in between.
    const ids = traces.map((_, i) => i);
    let first, second;
    do first = shuffle(rnd, ids); while (traces[first[0]].type !== 'tool'); // toolmarks are ready at once; the prints are made meanwhile
    do second = shuffle(rnd, ids); while (first.some((t, i) => second.indexOf(t) + 8 - i < 6));
    const trials = [...first.map((t) => ({ t, file: !traces[t].blindFirst })), ...second.map((t) => ({ t, file: traces[t].blindFirst }))];
    const turned = ids.map(() => rnd() < 0.5);
    trials.forEach((q, i) => { q.mirror = turned[q.t] === i < 8; });
    return { code, traces, trials };
  }
  const fileFor = (rnd, t, files) => ({ nr: 1000 + Math.floor(rnd() * 9000), type: t.type, scene: files[t.type].pop(), dir: t.dir, hints: [files[t.dir].pop(), files[t.dir].pop()], order: shuffle(rnd, [0, 1, 2]) });
  // One pair for the step by step exercise.
  function single(code) {
    const rnd = Print.random(`single ${code}`), t = { type: rnd.pick(['finger', 'tool']), same: rnd() < 0.5, dir: rnd.sign(), seed: code };
    const pick = (list) => shuffle(rnd, list.map((_, i) => i));
    t.file = fileFor(rnd, t, { [t.type]: pick(Dossier.SCENES[t.type]), [t.dir]: pick(Dossier.HINTS[t.dir]) });
    return t;
  }

  // answers: one number of 1 to 9 for every trial. moved: steps from the judgement without a file to the one with it, towards what the file suggests.
  function result({ traces, trials }, answers) {
    const rows = traces.map((t) => ({ ...t }));
    trials.forEach((q, i) => { rows[q.t][q.file ? 'withFile' : 'blind'] = answers[i]; });
    for (const r of rows) r.moved = (r.withFile - r.blind) * r.dir;
    // Per group: movement with a "same" file minus movement with a "different" file. A drift that both share drops out.
    const diffs = [0, 1, 2, 3].map((g) => rows.filter((r) => r.group === g).reduce((s, r) => s + r.moved, 0));
    const right = (key, list) => list.filter((r) => (r[key] - MIDDLE) * (r.same ? 1 : -1) > 0).length;
    const wrongWay = rows.filter((r) => r.same !== (r.dir === SAME));
    return { rows, diffs, shift: shift(diffs), blindRight: right('blind', rows), fileRight: right('withFile', rows), wrongBlind: right('blind', wrongWay), wrongFile: right('withFile', wrongWay), wrongWay: wrongWay.length,
      flipped: rows.filter((r) => (r.blind - MIDDLE) * (r.withFile - MIDDLE) < 0).length, loose: rows.reduce((s, r) => s + Math.abs(r.moved), 0) / rows.length };
  }
  const shift = (diffs) => diffs.reduce((a, b) => a + b, 0) / diffs.length / 2;
  // Which file went to which pair was drawn by lot. If files do nothing, every other draw was as likely, and each difference could have had the other sign.
  // Returns the share of all draws with a sum at least as large as this one (exact, one-sided).
  function chance(diffs) {
    let sums = new Map([[0, 1]]);
    for (const d of diffs) { const next = new Map(); for (const [s, n] of sums) for (const v of [s + d, s - d]) next.set(v, (next.get(v) ?? 0) + n / 2); sums = next; }
    const own = diffs.reduce((a, b) => a + b, 0);
    let p = 0;
    for (const [s, n] of sums) if (s >= own) p += n;
    return p;
  }
  return { SAME, OTHER, MIDDLE, parse, newCode, plan, single, result, shift, chance, shuffle };
})();
if (typeof module !== 'undefined') module.exports = Round;
globalThis.Round = Round;
