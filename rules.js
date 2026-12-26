/* Marks: the grading rules. The web page and the server run this same file, so they can never disagree.
   A row is one student: { r: number, cls, sec, m: marks, up: lecturer's grace marks, co: coordinator's changes, raf: coordinator's grace marks }.
   sub(row, col) says whether the column was submitted. Version 'le' is the lecturer's copy, 'co' the coordinator's. */
const Marks = (() => {
  const COLS = ['w6', 'w7', 'w11', 'w12', 'cw', 'fin'], TERM = COLS.slice(0, 5);
  const letters = n => n.map((x, i) => [x, ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-'][i]]);
  const LONG = letters([97, 93, 89, 84, 80, 76, 73, 70, 67, 64, 60]), CS = [[96, 'A+'], [92, 'A'], [88, 'A-'], [84, 'B+'], [80, 'B'], [76, 'B-'], [72, 'C+'], [68, 'C'], [64, 'C-'], [60, 'D+'], [55, 'D'], [50, 'D-']];
  const DEFAULT = { max: { w6: 10, w7: 20, w11: 5, w12: 15, cw: 10, fin: 40 }, gap: 10, lift: 2, lift97: 1, scale: { eng: LONG, cs: CS, mar: LONG }, pmin: { eng: 16, cs: 12, mar: 16 }, plift: { eng: 5, cs: 5, mar: 5 } };
  const cut = (x, k) => x == null ? null : Math.round((x + 1e-9) * k) / k, two = x => cut(x, 100);
  const num = x => x == null || x === '' || x === 'I' ? null : Number(x);
  const secCol = c => c === 'w6' || c === 'w11';
  const le = (s, c) => { const x = s.m[c] || '', u = s.up && s.up[c]; return u && x !== '' ? String(two(num(x) + u)) : x; };
  const val = (s, c, w) => w === 'co' && s.co && s.co[c] ? s.co[c].v : le(s, c);
  /* a blank counts as absent (0) once its column is submitted; before that it is simply missing */
  const gone = (s, c, w, sub) => val(s, c, w) === '' && sub(s, c);
  const calc = (R, s, w, sub) => {
    const v = {}; COLS.forEach(c => { v[c] = gone(s, c, w, sub) ? 0 : num(val(s, c, w)); });
    const sum = k => k.some(c => v[c] == null) ? null : two(k.reduce((n, c) => n + v[c], 0));
    const se = sum(TERM), sm = TERM.reduce((n, c) => n + R.max[c], 0), tot = val(s, 'fin', w) === 'I' ? 'I' : sum(COLS), paper = v.fin != null && v.fin < R.pmin[s.col];
    return { t1: sum(['w6', 'w7']), t2: sum(['w11', 'w12']), tot, se, fi: v.fin, paper, dif: se == null || v.fin == null ? null : cut(v.fin / R.max.fin * 100 - se / sm * 100, 10),
      gr: tot == null ? null : tot === 'I' ? 'I' : paper ? 'F' : (R.scale[s.col].find(x => tot >= x[0]) || [0, 'F'])[1] };
  };
  const spread = (R, s, n, cols, w) => { const o = {}; cols.forEach(c => { const x = val(s, c, w); if (n <= 0 || x === '') return; const k = two(Math.min(n, R.max[c] - num(x))); if (k > 0) { o[c] = k; n = two(n - k); } }); return { o, left: n }; };
  /* students of an older regulation are left to the coordinator's own judgement */
  const old = s => Number(s.r.slice(0, 4)) < ({ cs: 2210, eng: 1610, mar: 1611 })[s.col];
  const has = o => !!o && Object.keys(o).length > 0;
  const grace = (R, s, w, sub) => {
    const q = calc(R, s, w, sub), t = q.tot;
    if (typeof t !== 'number' || has(s.up) || (w === 'co' && has(s.raf)) || q.paper || old(s)) return null;
    const sc = R.scale[s.col], b = sc.slice().reverse().find(x => x[0] > t); if (!b) return null;
    const n = two(b[0] - t); if (n > (b === sc[sc.length - 1] ? R.plift[s.col] : b === sc[0] ? R.lift97 : R.lift)) return null;
    const p = spread(R, s, n, ['cw', 'w12', 'w7'], w); return p.left > 0 ? null : { n, to: b[1], o: p.o };
  };
  const gap = (R, s, sub) => {
    const q = calc(R, s, 'co', sub); if (q.dif == null || q.dif <= R.gap) return null;
    const sm = TERM.reduce((n, c) => n + R.max[c], 0), need = Math.ceil(((q.fi / R.max.fin * 100 - R.gap) / 100 * sm - q.se) * 2 - 1e-6) / 2, p = spread(R, s, need, ['w12', 'w7'], 'co');
    return { n: two(need - Math.max(0, p.left)), o: p.o, part: p.left > 0 };
  };
  /* what someone typed: { v } or { err, info } */
  const read = (R, c, text) => {
    let x = String(text == null ? '' : text).trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,]/g, '.');
    if (c === 'note') return { v: String(text == null ? '' : text).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200) };
    const ab = c === 'abs_sec' || c === 'abs_lec'; if (ab) x = x.replace(/\s*%$/, '');
    if (x === '') return { v: '' };
    if (c === 'fin' && /^i$/i.test(x)) return { v: 'I' };
    if (!/^\d{1,3}(\.\d{1,2})?$/.test(x)) return { err: 'mark' };
    if (Number(x) > (ab ? 100 : R.max[c])) return { err: 'mark_max', info: String(ab ? 100 : R.max[c]) };
    return { v: String(Number(x)) };
  };
  return { COLS, TERM, DEFAULT, two, num, secCol, le, val, gone, calc, old, has, grace, gap, read };
})();
