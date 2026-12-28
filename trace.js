'use strict';
// Makes one pair to compare: a finger mark with a reference print, or a toolmark with a test mark. No screen in here.
// The marks are small and worn on purpose: a file can only pull at a judgement when the trace itself leaves room for doubt.
const Trace = (() => {
  const { W, H, SCALE, MM } = Print, HALF = 320; // HALF: pixels of each toolmark next to the dividing line

  function* finger(same, seed) {
    const rnd = Print.random(`trace ${seed}`), pattern = rnd.pick(Print.PATTERNS), wide = rnd.between(56, 68), size = [wide, wide * rnd.between(1.05, 1.25)];
    const own = yield* part(Print.finger(pattern, seed), 0, same ? 0.85 : 0.45);
    const other = same ? own : yield* part(Print.finger(pattern, `${seed} other`, seed), 0.45, 0.9);
    // The part of the finger that touched: a place with some points to compare, but not many.
    const goal = rnd.between(6, 9), good = own.minutiae.filter((m) => !m.close);
    let centre = null, best = Infinity;
    for (let n = 0; n < 60; n++) {
      const [x, y] = [rnd.between(105, 215), rnd.between(120, 290)];
      const off = Math.abs(good.filter((m) => Math.hypot((m.x - x) / size[0], (m.y - y) / size[1]) < 0.85).length - goal);
      if (off < best) { best = off; centre = [x, y]; }
    }
    const mark = yield* Print.impression(own, `${seed} mark`, { kind: 'mark', level: 2, centre, size, turn: rnd.between(-0.25, 0.25) });
    const ref = yield* Print.impression(other, `${seed} ref`, { level: 2, turn: rnd.between(-0.06, 0.06) });
    const usable = mark.key.filter((m) => m.sure), shared = [];
    if (same) for (const m of usable) { const r = ref.key.find((o) => o.sure && o.fx === m.fx && o.fy === m.fy); if (r) shared.push([m, r]); }
    const reach = [size[0] * 1.35, size[1] * 1.35], x0 = Math.max(0, Math.round((W / 2 - reach[0]) * SCALE)), y0 = Math.max(0, Math.round((H / 2 - reach[1]) * SCALE));
    const crop = { x: x0, y: y0, w: Math.round(2 * reach[0] * SCALE), h: Math.min(mark.h - y0, Math.round(2 * reach[1] * SCALE)) };
    const at = (m, c = { x: 0, y: 0 }) => ({ x: m.x * SCALE - c.x, y: m.y * SCALE - c.y });
    return { type: 'finger', same, mark, ref, crop, usable: usable.length, shared: shared.length,
      signs: { mark: (same ? shared.map((p) => p[0]) : usable).map((m) => at(m, crop)), ref: shared.map((p) => at(p[1])) } };
  }

  function tryTool(rnd, same) {
    const { lines, wear, compare, best } = Marks, width = rnd.pick([1.9, 2.4, 2.9]), blade = lines(rnd, 0, width, { gap: 0.09, least: 0.05, coarse: 0.12 });
    const part = rnd.between(0.85, 1.2), from = rnd.between(0, width - part), to = from + part;
    const a = wear(rnd, blade, from, to, { keep: 0.7, extra: 2, jitter: 0.004 });
    const b = wear(rnd, same ? blade : lines(rnd, 0, width, { gap: 0.09, least: 0.05, coarse: 0.12 }), 0, width, { keep: 0.88, extra: 0.6 });
    const key = same ? compare(a, b, 0, [from, to]) : best(a, b, 1.2), n = key.pairs.length;
    return (same ? n >= 5 && n <= 8 && key.longest >= 2 && key.longest <= 5 : n >= 4 && n <= 7 && !key.met) && { a, b, from, to, width, key };
  }
  function* tool(same, seed) {
    let r, n = 0;
    do r = tryTool(Marks.random(`${seed} ${n++}`), same); while (!r);
    const { px, H: rows } = Marks.STRIP, offA = (Marks.STRIP.mm - r.from - r.to) / 2, offB = offA + r.key.shift; // already lined up as well as possible
    yield 0.2;
    const a = Marks.strip(`${seed} a`, { lines: r.a, offset: offA, from: r.from, to: r.to, sharp: [false, false], rough: 0.42 });
    yield 0.6;
    const b = Marks.strip(`${seed} b`, { lines: r.b, offset: offB, from: 0, to: r.width, sharp: [true, true], rough: 0.08 });
    const y0 = Math.max(0, Math.round((offA + r.from - 0.22) * px)), y1 = Math.min(rows, Math.round((offA + r.to + 0.22) * px));
    return { type: 'tool', same, a, b, y0, y1, usable: r.a.length, shared: r.key.pairs.length, signs: { mark: [], ref: [], pair: r.key.pairs.map((p) => ({ x: HALF, y: (offA + p.x) * px - y0 })) } };
  }
  function* part(gen, from, to) { let r; while (!(r = gen.next()).done) yield from + (to - from) * r.value; return r.value; }

  // ---------- pictures ----------
  const POWDER = [[24, 26, 31], [236, 238, 239]], INK = [[24, 27, 58], [255, 255, 255]];
  function paint(p, [dark, light], c, mirror) {
    const data = new Uint8ClampedArray(c.w * c.h * 4);
    for (let y = 0, o = 0; y < c.h; y++) for (let x = 0; x < c.w; x++, o += 4) {
      const v = p.gray[(c.y + y) * p.w + c.x + (mirror ? c.w - 1 - x : x)] / 255;
      for (let k = 0; k < 3; k++) data[o + k] = dark[k] + (light[k] - dark[k]) * v;
      data[o + 3] = 255;
    }
    return { data, w: c.w, h: c.h, mm: MM * SCALE };
  }
  // The height map is turned over before the light falls on it, so that a mirrored mark is lit like any other.
  function metal(t, side, mirror) { // side(x) gives [map, column]
    const w = 2 * HALF, h = t.y1 - t.y0, map = { W: w, H: h, h: new Float32Array(w * h) }, data = new Uint8ClampedArray(w * h * 4);
    for (let x = 0; x < w; x++) { const [m, col] = side(mirror ? w - 1 - x : x); for (let y = 0; y < h; y++) map.h[y * w + x] = m.h[(t.y0 + (mirror ? h - 1 - y : y)) * m.W + col]; }
    Marks.light(map, Math.PI / 2, data, Marks.steel);
    return { data, w, h, mm: Marks.STRIP.px };
  }
  // mark: the trace alone. ref or pair: what to compare it with. mirror hides that a pair comes back.
  function pictures(t, mirror = false) {
    if (t.type === 'finger') return { mark: paint(t.mark, POWDER, t.crop, mirror), ref: paint(t.ref, INK, { x: 0, y: 0, w: t.ref.w, h: t.ref.h }, mirror) };
    const pair = metal(t, (x) => (x < HALF ? [t.a, x + 440] : [t.b, x - HALF]), mirror);
    for (let y = 0; y < pair.h; y++) for (let x = HALF - 1; x <= HALF; x++) pair.data.set([20, 24, 24, 255], (y * pair.w + x) * 4);
    return { mark: metal(t, (x) => [t.a, x + 440], mirror), pair, left: mirror ? 'ref' : 'mark' };
  }
  const build = (type, same, seed) => (type === 'finger' ? finger : tool)(same, seed);
  return { build, pictures, HALF };
})();
if (typeof module !== 'undefined') module.exports = Trace;
globalThis.Trace = Trace;
