/* Marks: the grading rules. The web page and the server run this same file, so they can never disagree.
   A row is one student: { r: number, cls, sec, m: marks, up: lecturer's grace marks, co: coordinator's changes, raf: coordinator's grace marks }.
   Extra marks go on the week 7 total (t1 = 6 + 7) and the week 12 total (t2 = 11 + 12), never on one exam: up.t1 is an amount, and co.t1.v is an amount too.
   sub(row, col) says whether the column was submitted. Version 'le' is the lecturer's copy, 'co' the coordinator's. */
const Marks = (() => {
  const COLS = ['w6', 'w7', 'w11', 'w12', 'cw', 'fin'], TERM = COLS.slice(0, 5), SUMS = { t1: ['w6', 'w7'], t2: ['w11', 'w12'] };
  const letters = n => n.map((x, i) => [x, ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-'][i]]);
  const LONG = letters([97, 93, 89, 84, 80, 76, 73, 70, 67, 64, 60]), CS = [[96, 'A+'], [92, 'A'], [88, 'A-'], [84, 'B+'], [80, 'B'], [76, 'B-'], [72, 'C+'], [68, 'C'], [64, 'C-'], [60, 'D+'], [55, 'D'], [50, 'D-']];
  const DEFAULT = { max: { w6: 10, w7: 20, w11: 5, w12: 15, cw: 10, fin: 40 }, gap: 10, lift: 2, lift97: 1, scale: { eng: LONG, cs: CS, mar: LONG }, pmin: { eng: 16, cs: 12, mar: 16 }, plift: { eng: 5, cs: 5, mar: 5 },
    /* closing the gap: three levels [A, how far below the final out of 100 to stop], the level of each college, most marks to reach each grade, highest grade for
       a failing student, from how many marks a raise is listed for review, and the share of raised students (%) up to which lenient, then medium, is suggested */
    levels: [[20, 0], [15, 5], [10, 8]], lv: { eng: 0, cs: 0, mar: 0 }, top: { A: 8, 'A-': 9, 'B+': 10, B: 12, 'B-': 13, 'C+': 14, C: 16, 'C-': 17, 'D+': 18, D: 20, 'D-': 20 }, fmax: 'C-', rev: 15, sug: [5, 15] };
  const cut = (x, k) => x == null ? null : Math.round((x + 1e-9) * k) / k, two = x => cut(x, 100);
  const num = x => x == null || x === '' || x === 'I' ? null : Number(x);
  const secCol = c => c === 'w6' || c === 'w11';
  const le = (s, c) => { const x = s.m[c] || '', u = s.up && s.up[c]; return u && x !== '' ? String(two(num(x) + u)) : x; };
  const val = (s, c, w) => w === 'co' && s.co && s.co[c] ? s.co[c].v : le(s, c);
  /* a blank counts as absent (0) once its column is submitted; before that it is simply missing */
  const gone = (s, c, w, sub) => val(s, c, w) === '' && sub(s, c);
  const cap = (R, c) => SUMS[c] ? SUMS[c].reduce((n, x) => n + R.max[x], 0) : R.max[c];
  /* the total as added up, before the limit; co.t1 or co.t2 can be left out */
  const raw = (s, t, w, sub, skip) => {
    const a = SUMS[t].map(c => gone(s, c, w, sub) ? 0 : num(val(s, c, w))); if (a.some(x => x == null)) return null;
    return a[0] + a[1] + (s.up && s.up[t] || 0) + (w === 'co' && !skip && s.co && s.co[t] ? Number(s.co[t].v) : 0);
  };
  const total = (R, s, t, w, sub, skip) => { const x = raw(s, t, w, sub, skip); return x == null ? null : two(Math.max(0, Math.min(cap(R, t), x))); };
  /* a column or a total, as text */
  const now = (R, s, c, w, sub) => { if (!SUMS[c]) return val(s, c, w); const x = total(R, s, c, w, sub); return x == null ? '' : String(x); };
  /* the coordinator's value for a column or a total; empty, or the same as the lecturer's, means no change */
  const setCo = (R, s, c, v, sub) => {
    const l = now(R, s, c, 'le', sub), drop = () => { delete s.co[c]; if (s.raf && s.raf[c]) s.raf = {}; };
    if (!SUMS[c]) { if (v === '' || v === l) drop(); else s.co[c] = { v, b: l }; }
    else if (v === '' || v === String(total(R, s, c, 'co', sub, true))) drop(); else s.co[c] = { v: String(two(Number(v) - raw(s, c, 'co', sub, true))), b: l };
    if (!has(s.co)) s.raf = {};
  };
  const calc = (R, s, w, sub) => {
    const v = {}; COLS.forEach(c => { v[c] = gone(s, c, w, sub) ? 0 : num(val(s, c, w)); });
    const t1 = total(R, s, 't1', w, sub), t2 = total(R, s, 't2', w, sub), all = l => l.some(x => x == null) ? null : two(l.reduce((n, x) => n + x, 0));
    const se = all([t1, t2, v.cw]), sm = TERM.reduce((n, c) => n + R.max[c], 0), tot = val(s, 'fin', w) === 'I' ? 'I' : all([se, v.fin]), paper = v.fin != null && v.fin < R.pmin[s.col];
    return { t1, t2, tot, se, fi: v.fin, paper, dif: se == null || v.fin == null ? null : cut(v.fin / R.max.fin * 100 - se / sm * 100, 10),
      gr: tot == null ? null : tot === 'I' ? 'I' : paper ? 'F' : (R.scale[s.col].find(x => tot >= x[0]) || [0, 'F'])[1] };
  };
  /* nothing is added where the student sat no exam at all */
  const spread = (R, s, n, cols, w, sub) => { const o = {}; cols.forEach(c => { const x = now(R, s, c, w, sub); if (n <= 0 || x === '' || (SUMS[c] && SUMS[c].every(y => val(s, y, w) === ''))) return; const k = two(Math.min(n, cap(R, c) - num(x))); if (k > 0) { o[c] = k; n = two(n - k); } }); return { o, left: n }; };
  /* students of an older regulation are left to the coordinator's own judgement */
  const old = s => Number(s.r.slice(0, 4)) < ({ cs: 2210, eng: 1610, mar: 1611 })[s.col];
  const has = o => !!o && Object.keys(o).length > 0;
  const add = (R, s, o, sub) => { const z = Object.assign({}, s, { co: Object.assign({}, s.co), raf: Object.assign({}, s.raf) }); Object.keys(o).forEach(c => setCo(R, z, c, String(two(num(now(R, z, c, 'co', sub)) + o[c])), sub)); return z; };
  const grace = (R, s, w, sub) => {
    const q = calc(R, s, w, sub), t = q.tot;
    if (typeof t !== 'number' || has(s.up) || (w === 'co' && has(s.raf)) || q.paper || old(s)) return null;
    const sc = R.scale[s.col], b = sc.slice().reverse().find(x => x[0] > t); if (!b) return null;
    const n = two(b[0] - t); if (n > (b === sc[sc.length - 1] ? R.plift[s.col] : b === sc[0] ? R.lift97 : R.lift)) return null;
    const p = spread(R, s, n, ['cw', 't2', 't1'], w, sub); return p.left > 0 ? null : { n, to: b[1], o: p.o, pass: b === sc[sc.length - 1] };
  };
  /* the marks before the coordinator added anything: corrected exams stay, additions to the totals and grace marks go */
  const base = s => {
    const co = Object.assign({}, s.co), r = s.raf && s.raf.cw; delete co.t1; delete co.t2;
    if (r && co.cw) { const v = String(two(Number(co.cw.v) - r)); if (v === le(s, 'cw')) delete co.cw; else co.cw = Object.assign({}, co.cw, { v }); }
    return Object.assign({}, s, { co, raf: {} });
  };
  /* Closing the gap. x is what the student lacks for the total to equal the final out of 100, and y = A(1 - e^(-x/A)) is the most that may be added.
     The slope at 0 is 1, so nobody is given more than x and nobody overtakes a classmate with the same final and better term marks.
     The student stops at the first mark of the highest grade that y reaches, with the usual grace or grade lift (lift) on top, if that grade is
     within top (most marks for each grade), not above the final out of 100 less the level's margin, and not above fmax for a failing student.
     It always starts from the marks before any addition, so pressing twice, or after a grade lift, never climbs further.
     n is what is still to be added: o on the totals, l the grace or lift part. n = 0 means nothing is added, and why says so.
     all is everything added since the lecturer's marks, and cut says that a limit held back a grade the final would have justified */
  const gap = (R, s, sub, lift, level) => {
    const q = calc(R, s, 'co', sub); if (q.dif == null) return null;
    const far = q.dif > R.gap, none = why => far ? { n: 0, o: {}, l: null, why, all: 0, cut: false } : null; if (q.paper) return none('paper'); if (old(s)) return none('old');
    const s0 = base(s), q0 = calc(R, s0, 'co', sub), t = q0.tot, full = q.fi / R.max.fin * 100, x = full - t; if (x <= 0) return none('same');
    const lv = R.levels[level == null ? R.lv[s.col] || 0 : level], y = lv[0] * (1 - Math.exp(-x / lv[0])), sc = R.scale[s.col], low = sc[sc.length - 1], at = g => sc.findIndex(z => z[1] === g), fail = t < low[0];
    let hit = null;
    sc.some(z => {
      const n = two(z[0] - t); if (n <= 0) return true;
      if (n > (R.top[z[1]] || 0) || z[0] > full - lv[1] + 1e-9 || (fail && at(R.fmax) >= 0 && at(z[1]) < at(R.fmax))) return false;
      const most = lift === false || has(s.up) ? 0 : z === low ? R.plift[s.col] : R.lift; if (n > y + most + 1e-9) return false;
      const k = n <= y ? 0 : Math.min(most, Math.ceil((n - y) * 2 - 1e-9) / 2), p = spread(R, s0, two(n - k), ['t2', 't1'], 'co', sub); if (p.left > 0) return false;
      let l = null; if (k) { const s1 = add(R, s0, p.o, sub), z1 = spread(R, s1, k, ['cw', 't2', 't1'], 'co', sub); if (z1.left > 0) return false; l = { n: k, o: z1.o, to: z[1], pass: z === low }; }
      hit = { to: z[1], at: z[0], o: p.o, l }; return true;
    });
    const all = two(q.tot - t), want = sc.find(z => z[0] <= full - R.gap * .6 + 1e-9), end = Math.max(q.tot, hit ? hit.at : 0), cut = !!want && want[0] > end;
    if (!hit || hit.at <= q.tot) return all > 0 || cut || far ? { n: 0, o: {}, l: null, why: cut ? 'cut' : 'same', all, cut } : null;
    const n = two(hit.at - q.tot), done = { all: two(hit.at - t), cut, to: hit.to, n };
    if (all === 0 && !has(s.raf)) return Object.assign(done, { o: hit.o, l: hit.l });
    // something was added before: only the rest is added now, and a grade lift is never given twice
    const l = hit.l && !has(s.raf) ? hit.l : null, k = l ? Math.min(l.n, n) : 0, p = spread(R, s, two(n - k), ['t2', 't1'], 'co', sub), r = k ? spread(R, add(R, s, p.o, sub), k, ['cw', 't2', 't1'], 'co', sub) : { left: 0 };
    return p.left > 0 || r.left > 0 ? { n: 0, o: {}, l: null, why: 'cut', all, cut: true } : Object.assign(done, { o: p.o, l: k ? { n: k, o: r.o, to: hit.to, pass: l.pass } : null });
  };
  /* what each level would do to a college: grades before, and after with everyone eligible raised */
  const levels = (R, rows, sub, lift) => {
    const none = () => ({ gr: {}, n: 0, most: 0, sum: 0 }), o = { n: 0, before: {}, at: R.levels.map(none) }, up = (g, k) => { g[k] = (g[k] || 0) + 1; };
    rows.forEach(s => {
      const s0 = base(s), q = calc(R, s0, 'co', sub); if (typeof q.tot !== 'number') return; o.n++; up(o.before, q.gr);
      o.at.forEach((a, i) => { const g = gap(R, s0, sub, lift, i), k = g && g.n > 0; up(a.gr, k ? g.to : q.gr); if (k) { a.n++; a.sum = two(a.sum + g.n); a.most = Math.max(a.most, g.n); } });
    });
    const p = o.n ? o.at[0].n / o.n * 100 : 0; o.best = p < R.sug[0] ? 0 : p <= R.sug[1] ? 1 : 2; return o;
  };
  /* what the coordinator's copy changed, in the six numbers the grades portal holds; null when nothing did */
  const PORTAL = ['t1', 't2', 'cw', 'fin', 'tot', 'gr'];
  const diff = (R, s, sub) => { const f = w => { const q = calc(R, s, w, sub); q.cw = gone(s, 'cw', w, sub) ? 0 : val(s, 'cw', w); q.fin = gone(s, 'fin', w, sub) ? 0 : val(s, 'fin', w); return PORTAL.map(c => q[c] == null ? '' : String(q[c])); }, b = f('le'), a = f('co'); return b.join('|') === a.join('|') ? null : { b, a }; };
  /* what to look at before approving a class. near: a few marks below the next grade, and why nothing was added; gap: room to add, or still above the limit;
     look: a limit held the student back, or a lot was added */
  const summary = (R, rows, w, sub, lift) => {
    const o = { n: rows.length, gr: {}, inc: 0, open: 0, near: [], gap: [], look: [] };
    rows.forEach(s => {
      const q = calc(R, s, w, sub), t = q.tot; if (t == null) { o.open++; return; } if (t === 'I') { o.inc++; return; }
      o.gr[q.gr] = (o.gr[q.gr] || 0) + 1;
      const g = gap(R, s, sub, lift), can = w === 'co' && !!g && g.n > 0; if (q.dif > R.gap || can) o.gap.push({ r: s.r, dif: q.dif, n: can ? g.n : 0, to: can ? g.to : '' });
      if (w === 'co' && g && (g.cut || g.all >= R.rev)) o.look.push({ r: s.r, all: g.all, cut: g.cut });
      const b = !q.paper && R.scale[s.col].slice().reverse().find(x => x[0] > t); if (!b) return;
      const n = two(b[0] - t), l = grace(R, s, w, sub); if (n > Math.max(R.lift, l ? l.n : 0)) return;
      o.near.push({ r: s.r, n, to: b[1], why: can ? 'gap' : l ? 'can' : old(s) ? 'old' : has(s.up) || has(s.raf) ? 'had' : 'no' });
    });
    return o;
  };
  /* what someone typed: { v } or { err, info } */
  const read = (R, c, text) => {
    let x = String(text == null ? '' : text).trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,]/g, '.');
    if (c === 'note') return { v: String(text == null ? '' : text).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200) };
    const ab = c === 'abs_sec' || c === 'abs_lec'; if (ab) x = x.replace(/\s*%$/, '');
    if (x === '') return { v: '' };
    if (c === 'fin' && /^i$/i.test(x)) return { v: 'I' };
    if (!/^\d{1,3}(\.\d{1,2})?$/.test(x)) return { err: 'mark' };
    if (Number(x) > (ab ? 100 : cap(R, c))) return { err: 'mark_max', info: String(ab ? 100 : cap(R, c)) };
    return { v: String(Number(x)) };
  };
  return { COLS, TERM, SUMS, DEFAULT, two, num, secCol, cap, now, setCo, summary, le, val, gone, calc, old, has, grace, base, gap, levels, PORTAL, diff, read };
})();
