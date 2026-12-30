/* drawing, buttons, start-up */
let boot = 'load';
/* the open item last touched: whatever opens or closes above it, it stays where the eye is */
let hold = '';
const holdE = () => hold ? [...document.querySelectorAll('details[data-o]')].find(e => e.dataset.o === hold) : null;
const draw = top => {
  const h = document.documentElement; h.lang = lang; h.dir = en() ? 'ltr' : 'rtl';
  const id = document.activeElement?.id;
  const b = !window.HUB_API ? shell(empty(L('الخطوة الناقصة: ضع رابط Apps Script في ملف config.js.', 'One step left: put the Apps Script address in config.js.'))) : D ? (D.role === 'student' ? student() : staff()) : boot === 'load' ? sk('boot') : signIn();
  const h0 = top ? null : holdE(), y0 = h0?.getBoundingClientRect().top;
  const sx = $('gscr')?.scrollLeft, sy = $('side')?.scrollTop; $('app').innerHTML = '<main>' + X(b) + '</main>'; if (sx && $('gscr')) $('gscr').scrollLeft = sx; if (sy && $('side')) $('side').scrollTop = sy;
  if (top) scrollTo(0, 0); else if (id) $(id)?.focus({ preventScroll: true });
  if (h0) { const h1 = holdE(), d = h1 ? h1.getBoundingClientRect().top - y0 : 0; if (Math.abs(d) > 1) scrollBy({ top: d, behavior: 'instant' }) }
  if ($('gbtn')) google_(); if (TR != null) tourDraw();
};
const mergeIn = r => { if (r.student && U.students) U.students = U.students.map(s => s.reg_no === r._key ? r.student : s); Object.keys(r).forEach(k => { if (!['student', '_key'].includes(k)) D[k] = r[k] }) };
const leave = m => { if (UN) clearTimeout(UN.timer); UN = null; toastOff(); $('tour')?.remove(); TR = null; token = null; store.set('token', null); store.set('me', null); D = null; G = null; U.od = null; boot = 'in'; Object.assign(U, { step: 1, d: {}, page: 'home', prev: null, done: '', students: null, sp: null, sid: '', fq: '', seen: null, compare: null, gv: '', rev: null, chg: null, glog: null, open: '', q: '', err: m || '' }); draw(1) };
const failed = x => { if (x.code === 'login' && D) return leave(errT(x)); if (x.code === 'suspended') return leave(errT(x)); toast(errT(x)) };
const saved = () => toast(L('تم الحفظ.', 'Saved.'));
const setD = d => { D = d; bellIn(); if (d.role === 'student') store.set('me', JSON.stringify(d)); else store.set('me', null) };

/* Google's own button. The credential goes straight to our server, which checks it with Google. */
let gsi, client;
const google_ = async () => {
  try {
    client ??= (await api('config')).client; if (!client) throw { code: 'not_ready' };
    gsi ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => { gsi = null; no({ code: 'net' }) }; document.head.append(s) });
    await gsi; const e = $('gbtn'); if (!e) return;
    google.accounts.id.initialize({ client_id: client, callback: signed }); e.textContent = '';
    google.accounts.id.renderButton(e, { theme: 'filled_blue', size: 'large', text: 'continue_with', locale: lang, width: 280 });
  } catch (x) { if ($('gbtn')) $('gbtn').innerHTML = `<div>${X(errT(x.code ? x : { code: 'net' }))} ${B('again', L('حاول مرة أخرى', 'Try again'), '', 'sm')}</div>` }
};
const signed = async r => {
  boot = 'load'; draw();
  try { const x = await api('login', { credential: r.credential }); token = x.token; store.set('token', token); U.err = ''; setD(x.me); push.start().catch(() => { }) } catch (x) { boot = 'in'; U.err = errT(x) }
  boot = 'in'; draw(1); tourMay();
};

const val = (id, z) => v(id, z);
const A = {
  ...askA, ...askWho, ...askPol,
  lang() { lang = en() ? 'ar' : 'en'; store.set('lang', lang); U.err = ''; if (store.get('ep')) push.remember(); draw() },
  tip(x, b) { const p = b.closest('h2').nextElementSibling; p.hidden = !p.hidden; b.setAttribute('aria-expanded', !p.hidden) },
  again() { draw() },
  down(x) { $(x)?.scrollIntoView() },
  async out() { await sendUn(); await flushG(); P.m.clear(); await bellOut(); store.set('bell', null); await push.stop(); window.google?.accounts?.id?.disableAutoSelect?.(); leave() },
  async refresh() { setD(await api('home')); draw() },
  async tab(x) { if (P.m.size) await flushG(); if (x !== 'gr') G = null; U.tab = x; U.mt = ''; U.ctl = null; U.ci = null; U.prev = null; U.rev = null; U.chg = null; U.done = ''; U.err = ''; U.sure = ''; U.open = ''; draw(1); U.asks = null; U.opens = null; U.od = null; U.af = ''; if (x === 'ctl') return A.cload(); if (x === 'ask') return A.aload(); if (x === 'posts') { await A.refresh(); if (office()) { const r = await api('opens'); if (U.tab === 'posts') { U.opens = r; draw() } } return } if (x === 'stu' && !U.students) return A.loadStu(); if (x === 'gr') { await loadG(U.gk); return draw() } if (['dash', 'log', 'home', 'ex', 'bell'].includes(x)) return A.refresh() },
  async loadStu() { const r = await api('students'); U.students = r.students; if (U.tab === 'stu') draw() },
  /* student pages: the phone's back button returns to the tiles */
  page(x) { if (x === 'home') { if (history.state?.p) return history.back(); U.page = 'home' } else { history[history.state?.p ? 'replaceState' : 'pushState']({ p: x }, ''); U.page = x } U.open = ''; U.ak = ''; U.err = ''; U.sure = ''; wipe('q_'); draw(1); if (x === 'ann') bellRead(D.posts.filter(p => p.kind !== 'remind').map(p => p.id)); if (x === 'ask') bellRead(D.notices.filter(n => n.kind === 'answer').map(n => n.id)) },
  async push() { try { if (await push.start(true)) toast(L('تم تفعيل الإشعارات على هذا الجهاز.', 'Notifications are on for this device.')); else toast(L('لم يتم السماح بالإشعارات.', 'Notifications were not allowed.')) } catch (x) { if (x.code) throw x; console.warn(x); toast(L('هذا المتصفح لا يسمح بالإشعارات. جرّب Chrome.', 'This browser would not turn on notifications. Try Chrome.')) } draw() },
  nopush() { store.set('nopush', '1'); draw() },
  /* publishing */
  kind(x) { U.kind = x; U.err = ''; draw() },
  preview() { try { U.prev = { ...formPost(), id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }; U.err = '' } catch (x) { if (!x.say) throw x; U.err = x.say } draw(1) },
  unprev() { U.prev = null; draw() },
  more() { U.done = ''; draw(1) },
  async publish() { const { text, exam, ...q } = U.prev, r = await api('publish', q); mergeIn(r); U.done = q.id; U.prev = null; ['pt', 'pe', 'pu', 'pn', 'pk', 'pl'].forEach(k => delete U.d[k]); draw(1); api('send').catch(() => { }) },
  pedit(x) { U.open = x; wipe('e_'); draw() },
  async psave(id) { const p = D.posts.find(x => x.id === id), i = 'e_' + id; mergeIn(await api('editPost', { id, ar: val(i + '_a', p.ar), en: val(i + '_n', p.en), url: val(i + '_u', p.url).trim() })); U.open = ''; wipe('e_'); draw(); saved() },
  async poff(id) { mergeIn(await api('editPost', { id, off: !D.posts.find(x => x.id === id).off })); draw(); saved() },
  /* exams */
  async exsave(k) { const x = D.exams.find(y => y.key === k), q = { key: k }; if (can('topic')) q.topics = val(k + '_t', x.topics).trim(); if (can('exam')) { q.meeting = val(k + '_m', x.meeting); q.date = val(k + '_d', x.ok ? x.date : onW(x.meetings.find(m => m.id === q.meeting), +x.week)) } mergeIn(await api('saveExam', q)); wipe(k); U.open = ''; draw(); toast(L('تم الحفظ وإبلاغ الطلبة.', 'Saved, and students were told.')); api('send').catch(() => { }) },
  async exback(k) { mergeIn(await api('saveExam', { key: k, topics: null })); wipe(k); draw(); saved(); api('send').catch(() => { }) },
  async fsave() { const f = D.final; mergeIn(await api('saveFinal', { date: val('nf_d', f.date), time: val('nf_t', f.time), place: val('nf_p', f.place) })); wipe('nf_'); draw(); toast(L('تم الحفظ وإبلاغ الطلبة.', 'Saved, and students were told.')); api('send').catch(() => { }) },
  async plsave() { const p = D.plan; mergeIn(await api('savePlan', { auto: !!val('pl_a', p.auto), topics: Object.fromEntries([6, 7, 11, 12].map(w => [w, val('pl_' + w, p.topics[w])])), syllabus: Array.from({ length: 15 }, (_, i) => val('pl_s' + i, p.syllabus[i] || '')) })); wipe('pl_'); draw(); saved() },
  /* Zoom, holidays */
  async zsave(id) { const z = D.zoom.list.find(x => x.id === id) || { day: '2', time: '18:00', who: '', link: '' }, i = 'z_' + (id || 'new'); mergeIn(await api('saveZoom', { id, day: val(i + '_y', z.day), time: val(i + '_t', z.time), who: val(i + '_w', z.who), link: val(i + '_l', z.link).trim() })); wipe(i); U.open = ''; draw(); saved() },
  zdel(id) { return drop({ a: 'saveZoom', q: { id, remove: true }, done: mergeIn, hide() { const l = D.zoom.list; D.zoom.list = l.filter(x => x.id !== id); U.open = ''; return () => { D.zoom.list = l } } }) },
  async zset() { mergeIn(await api('saveZoom', { settings: true, on: !!val('zo_n', D.zoom.on), from: val('zo_f', D.zoom.from) })); wipe('zo_'); draw(); saved() },
  async hadd() { mergeIn(await api('saveHoliday', { date: val('h_d'), name: val('h_n') })); wipe('h_'); draw(); saved() },
  hdel(date) { return drop({ a: 'saveHoliday', q: { date, remove: true }, done: mergeIn, hide: cutD('holidays', x => x.date === date) }) },
  /* marks */
  async gcls(x) { await flushG(); U.gk = x; delete U.d.gcl; await loadG(x); draw(); $('gsec')?.scrollIntoView() },
  async gver(x) { await flushG(); U.gv = x; draw() },
  async gdo(a, q, say) { await flushG(); const r = await api(a, { key: G.key, ...q }); if (['reopenMarks', 'takeBack', 'returnMarks'].includes(a)) api('send').catch(() => { }); gotG(r); U.sure = ''; draw(); toast(say(r)) },
  async gsub(c) {
    const y = 'g' + G.key + ':' + c, n = blankN(c); if (!colRows(c).length) throw { code: 'no_students' };
    if (n && U.sure !== y) { U.sure = y; draw(); return toast(L(`${n} خانة فارغة ستحسب صفرًا. اضغط مرة أخرى للتأكيد.`, `${n} blank boxes will count as 0. Tap again to confirm.`)) }
    U.sure = ''; gotG(await sendG([c])); draw(); toast(L('تم التسليم وقفل العمود. للتعديل اطلب من المنسق إعادة فتحه.', 'Submitted and locked. To change it, ask the coordinator to reopen it.'));
  },
  async gall() {
    const f = filled(E6.filter(colMine)), y = 'all' + G.key;
    if ((f.some(blankN) || lostGrace(f)) && U.sure !== y) { U.sure = y; return draw() }
    U.sure = ''; gotG(await sendG(f)); draw(); toast(L('تم تسليم كل الأعمدة وقفلها. للتعديل اطلب من المنسق إعادة فتحها.', 'All submitted and locked. To change a column, ask the coordinator to reopen it.'));
  },
  gtake(c) { const y = 't' + G.key + ':' + c + '|', n = U.sure.startsWith(y) ? +U.sure.slice(y.length) : 0; return A.gdo('takeBack', { c, drop: n }, () => L('تم السحب، ورجعت آخر درجات مسلّمة.', 'Taken back. The last submitted marks are in place.')).catch(x => { if (x.code !== 'unsent') throw x; U.sure = y + x.info; draw() }) },
  async gret(k) {
    if (!k && U.sure !== 'gret') { U.sure = 'gret'; return draw() }
    const keys = k ? [k] : readyK().filter(x => v('gr_' + x, true)); if (!keys.length) throw { code: 'no_students' };
    await A.gdo('returnMarks', { keys, until: val(k ? 'gu' : 'gua') }, x => L(`رجعت الدرجات، وتم إبلاغ المحاضرين. عدد الفصول: ${x.n}`, `Returned, and the lecturers are told. Classes: ${x.n}`)); wipe('gr_'); wipe('gu'); draw();
  },
  gopen(c) { return A.gdo('reopenMarks', { c }, () => L('تم الفتح وإبلاغ صاحبه. سيظهر في «المتابعة» عندما يسلّم من جديد.', 'Reopened, and its teacher is told. It appears under Overview when it is submitted again.')) },
  glift(r) { return A.gdo('grace', { r }, x => L(`تمت إضافة الدرجات. عدد الطلاب: ${x.n}`, `Marks added. Students: ${x.n}`)) },
  gun(r) { return A.gdo('grace', { r, undo: true }, () => L('تم التراجع.', 'Undone.')) },
  gfix(r) { return A.gdo('closeGap', { r }, x => L(`تم التعديل في نسخة المنسق فقط. عدد الطلاب: ${x.n}`, `Changed in the coordinator copy only. Students: ${x.n}`)) },
  gback(r) { return A.gdo('closeGap', { r, undo: true }, () => L('رجعت درجات المحاضر لهذا الطالب.', 'This student is back to the lecturer’s marks.')) },
  async gappr(x) {
    await flushG(); if (x === 'on' && U.sure !== 'ap' + G.key && leftG().some(Boolean)) { U.sure = 'ap' + G.key; return draw() }
    return A.gappr1(x);
  },
  async grev() { await flushG(); U.rev = (await api('review')).review; wipe('rv_'); draw() },
  grevx() { U.rev = null; draw() },
  async gappall() {
    const l = U.rev.filter(revOn);
    try { await A.gdo('approveAll', { list: l.map(x => ({ key: x.key, mark: x.mark })) }, x => L(`تم اعتماد الكشوف وقفلها. عدد الفصول: ${x.n}`, `Approved and locked. Classes: ${x.n}`)) } finally { U.rev = null; wipe('rv_'); draw() }
  },
  /* the sheet goes into its own block, which is the only thing the printer sees */
  async gprint() { if (P.m.size) await flushG(); paper(printV(), `Calculus II ${G.key.replace(':', ' ')}`) },
  async glvl() { await flushG(); U.lvl = (await api('levels')).levels; U.open = 'glvl'; draw() },
  async glvset(x) { const [college, level] = x.split(':'); await flushG(); const r = await api('setLevel', { key: G.key, college, level: +level }); D.rules = r.rules; gotG(r); U.rev = null; U.open = 'glvl'; draw(); saved() },
  async gchg() { await flushG(); U.chg = (await api('changes')).changes; U.open = 'gchg'; draw() },
  async gchgcopy() { try { await navigator.clipboard.writeText(chgT()); toast(L('تم النسخ.', 'Copied.')) } catch { toast(L('المتصفح منع النسخ.', 'The browser blocked copying.')) } },
  gchgprint() { paper(`<h1>${L('Calculus II: التعديلات للبورتال', 'Calculus II: changes for the portal')}</h1><p>${lt(D.today.split('-').reverse().join('/'))}</p>${chgV()}`, 'Calculus II changes') },
  gappr1(x) { return A.gdo('approve', { on: x === 'on' }, () => x === 'on' ? L('تم اعتماد الكشف وقفله.', 'Approved and locked.') : L('تم إلغاء الاعتماد.', 'Approval cancelled.')) },
  async gadd() { await A.gdo('addStudent', { name: val('gan'), reg_no: val('gai') }, () => L('تمت الإضافة.', 'Added.')); wipe('ga'); U.students = null; U.open = ''; draw() },
  async glog() { U.glog = (await api('marksLog')).marksLog; draw() },
  async gcopy() { await flushG(); try { await navigator.clipboard.writeText(copyG()); toast(L('تم النسخ. الصقه في Excel أو Google Sheets.', 'Copied. Paste it into Excel or Google Sheets.')) } catch { toast(L('المتصفح منع النسخ.', 'The browser blocked copying.')) } },
  async wacopy() { try { await navigator.clipboard.writeText($('wam').textContent); toast(L('تم النسخ.', 'Copied.')) } catch { toast(L('المتصفح منع النسخ.', 'The browser blocked copying.')) } },
  async rsave() { mergeIn(await api('saveRules', rulesQ())); wipe('r_'); draw(); saved() },
  /* registration */
  async regnext() {
    const q = { name: val('rn').trim(), reg_no: val('ri').trim(), college: val('rc', 'eng'), class: val('rl') };
    if (!q.class) { U.err = L('اختر فصلك.', 'Choose your class.'); return draw(1) }
    if (q.class === '?') return A.regok();
    U.look = (await api('look', q)).meetings; U.err = ''; U.step = 2; draw(1);
  },
  regback() { U.step = 1; U.err = ''; draw(1) },
  async regok() {
    try { setD(await api('register', { name: val('rn'), reg_no: val('ri'), college: val('rc', 'eng'), class: val('rl') })); U.err = ''; U.step = 1; if (D.student) toast(L('تم التسجيل.', 'You are registered.')); setTimeout(tourMay, 300) }
    catch (x) { if (['login', 'suspended'].includes(x.code)) throw x; U.err = errT(x); if (!['net', 'busy', 'server'].includes(x.code)) U.step = 1 }
    draw(1);
  },
  async retry() { setD(await api('retry')); U.step = 1; draw(1) },
  /* overview */
  async reqdone(id) { mergeIn(await api('closeRequest', { id })); draw(); saved() },
  async reqmove(id) { if (U.sure !== 'q' + id) { U.sure = 'q' + id; return draw() } U.sure = ''; mergeIn(await api('closeRequest', { id, move: true })); U.students = null; draw(); toast(L('تم النقل. الطالب يدخل الآن من حسابه.', 'Moved. The student can now enter from their account.')) },
  /* classes */
  async cls(x) { const [college, letter] = x.split(':'), on = D.classes.find(c => c.college === college && c.letter === letter).visible !== 'yes'; mergeIn(await api('showClass', { college, letter, on })); draw(); if (on && !D.meetings.some(m => m.college === college && m.type === 'sec' && m.approved === 'yes' && m.classes.split('+').includes(letter))) toast(L(`فصل ${letter} ظهر، لكن ليس له سكشن معتمد.`, `Class ${letter} is visible, but has no approved section.`)) },
  async cadd(c) { mergeIn(await api('addClass', { college: c, letter: val('nc' + c).trim().toUpperCase(), code: val('nk' + c, 'EBA1204'), track: '' })); wipe('nc'); wipe('nk'); draw(); saved() },
  async msave(x) {
    const [i, college] = x.split(':'), old = D.meetings.find(m => m.id === i), o = old || { type: 'sec', teacher: '', day: '0', slot: '0', room: '', classes: '' };
    mergeIn(await api('saveMeeting', { id: old ? i : '', college, type: val(i + '_t', o.type), teacher: val(i + '_w', o.teacher), day: val(i + '_y', o.day), slot: val(i + '_s', o.slot), room: val(i + '_r', o.room), classes: val(i + '_l', o.classes) }));
    wipe(i + '_'); U.mt = ''; draw(); saved();
  },
  mopen(x) { if (U.mt?.startsWith('new')) wipe('new' + U.mt.split(':')[1] + '_'); U.mt = U.mt === x ? '' : x; draw(); $('mform')?.scrollIntoView({ block: 'nearest' }) },
  exopen(k) { U.open = U.open === k ? '' : k; draw(); $('mform')?.scrollIntoView({ block: 'nearest' }) },
  colg(c) { U.col = c; U.mt = ''; U.open = ''; draw() },
  async osave(id) {
    const o = D.other.find(x => x.id === id) || { teacher: '', course: '', day: '0', slot: '0', room: '' }, i = 'o_' + (id || 'new') + '_';
    mergeIn(await api('saveOther', { id, teacher: val(i + 'w', o.teacher), course: val(i + 'c', o.course), day: val(i + 'y', o.day), slot: val(i + 's', o.slot), room: val(i + 'r', o.room) })); wipe(i); U.open = ''; draw(); saved();
  },
  odel(id) { return drop({ a: 'saveOther', q: { id, remove: true }, done: mergeIn, hide: cutD('other', x => x.id === id) }) },
  mdel(id) { if (U.sure !== 'm' + id) { U.sure = 'm' + id; return draw() } U.sure = ''; U.mt = ''; return drop({ a: 'deleteMeeting', q: { id }, done: mergeIn, hide: cutD('meetings', x => x.id === id) }) },
  /* students */
  async ssave(k) {
    const s = U.tab === 'who' ? U.sp.student : U.students.find(x => x.reg_no === k), i = 's' + k + '_';
    const r = await api('saveStudent', { key: k, name: val(i + 'n', s.name), reg_no: val(i + 'i', s.reg_no), email: val(i + 'e', s.email), class: val(i + 'c', s.class), section: val(i + 'x', s.section), flag: val(i + 'f', s.flag) });
    mergeIn({ ...r, _key: k }); wipe(i); U.open = ''; if (U.tab === 'who') { U.sid = r.student.reg_no; U.seen = (U.seen || []).map(x => x === k ? U.sid : x); await A.whoget() } draw(); saved();
  },
  sdel(k) {
    if (U.sure !== 'd' + k) { U.sure = 'd' + k; return draw() } U.sure = '';
    const s = U.tab === 'who' ? U.sp.student : U.students.find(x => x.reg_no === k), c = s.college + ':' + s.class;
    return drop({ text: L(`تم حذف تسجيل ${s.name}.`, `Registration of ${s.name} removed.`), a: 'removeStudent', q: { key: k }, done: r => { D.count = r.count; if (U.students) U.students = U.students.filter(x => x.reg_no !== k) }, hide() {
      const l = U.students, sp = U.sp, who = U.tab === 'who', open = U.open; if (l) U.students = l.filter(x => x.reg_no !== k); D.count[c]--; U.open = ''; if (who) { U.tab = 'find'; U.sp = null }
      return () => { if (l) U.students = l; D.count[c]++; if (who && U.tab === 'find') { U.tab = 'who'; U.sid = k; U.sp = sp; U.open = open } };
    } });
  },
  async smove(k) {
    if (!k && U.sure !== 'mv') { U.sure = 'mv'; return draw() } U.sure = '';
    const r = await api('moveClass', { list: U.compare.diff.filter(x => k ? x.reg_no === k : !x.why).map(x => ({ r: x.reg_no, to: x.to })) });
    U.students = r.students; D.count = r.count; U.compare.diff = r.diff; U.compare.cls -= r.n; U.compare.ok += r.n; draw(); toast(L(`تم النقل. عدد الطلاب: ${r.n}`, `Moved. Students: ${r.n}`)); api('send').catch(() => { });
  },
  /* final exam papers */
  async cload() { U.ctl = (await api('control')).control; draw() },
  ciread() { const s = U.ctl.set, l = U.ci || s.items; return l.map((x, i) => ({ id: x.id, ar: val('ci' + i + '_a', x.ar), en: val('ci' + i + '_e', x.en), url: val('ci' + i + '_u', x.url).trim() })) },
  ciadd() { U.ci = [...A.ciread(), { id: '', ar: '', en: '', url: '' }]; wipe('ci'); draw() },
  cidel(i) { U.ci = A.ciread().filter((x, j) => j !== +i); wipe('ci'); draw() },
  async csave(x) {
    const s = U.ctl.set, tell = x === 'tell', on = !!val('c_on', s.on) || tell;
    const r = await api('saveControl', { on, date: val('c_d', s.date), time: val('c_t', s.time), place: val('c_p', s.place), due: val('c_u', s.due), note: val('c_n', s.note), items: A.ciread(), papers: Object.fromEntries(U.ctl.rows.map(y => [y.key, val('cp_' + y.key, y.papers)])), tell });
    U.ctl = r.control; U.ci = null; ['c_', 'cp_', 'ci'].forEach(wipe); D.ctl.on = U.ctl.set.on; draw(); if (tell) { api('send').catch(() => { }); toast(L(`تم الحفظ وإبلاغ المحاضرين. عددهم: ${r.n}`, `Saved. Lecturers told: ${r.n}`)) } else saved();
  },
  async cstep(key, step, on, more) { try { U.ctl = (await api('paperStep', { key, step, on, ...more })).control; if (D.ctl.left) D.ctl.left = U.ctl.rows.filter(r => doneN(r) < stepsN()).map(r => r.key) } finally { draw() } },
  async cgot(k) { await A.cstep(k, 'got', true, { n: val('cg_' + k) }); wipe('cg_'); draw(); api('send').catch(() => { }) },
  cok(k) { return A.cstep(k, 'ok', !U.ctl.rows.find(r => r.key === k).back_ok) },
  async compare() { const r = await api('compare'); U.students = r.students; U.compare = r.compare; draw() },
  /* accounts, settings */
  async asave(id, b, active) {
    const s = D.staff.find(x => x.id === id) || { name_ar: '', name_en: '', email: '', role: 'ta', until: '', perms: '', active: 'yes' }, i = 'a' + (id || 'new') + '_';
    mergeIn(await api('saveStaff', { id, name_ar: val(i + 'a', s.name_ar), name_en: val(i + 'n', s.name_en), email: val(i + 'e', s.email), role: val(i + 't', s.role), until: val(i + 'u', s.until), active: active ?? s.active === 'yes', perms: permsOf(val(i + 't', s.role)).filter(p => val(i + 'p' + p, permNow({ ...s, id }, val(i + 't', s.role)).includes(p))) }));
    wipe(i); if (!id) U.open = D.staff.at(-1).id; draw(); saved();
  },
  aoff(id, b) { return A.asave(id, b, D.staff.find(x => x.id === id).active !== 'yes') },
  async inv(id) { const s = D.staff.find(x => x.id === id), u = location.origin + location.pathname, t = L(`السلام عليكم ${s.name_ar}، تمت إضافتك على Calculus II Hub. افتح الرابط واضغط «المتابعة بحساب Google» بهذا الإيميل: ${s.email}\n${u}`, `Hello ${s.name_en}, you have been added to Calculus II Hub. Open the link and press “Continue with Google” using this email: ${s.email}\n${u}`); try { await navigator.clipboard.writeText(t); toast(L('تم نسخ الدعوة.', 'Invitation copied.')) } catch { toast(L('المتصفح منع النسخ.', 'The browser blocked copying.')) } },
  async tsave() { mergeIn(await api('saveSettings', { term_start: val('t_s', D.term.start), register_until: val('t_u', D.term.reg_until), ramadan: !!val('t_r', D.term.ramadan), staff_times: !!val('t_w', D.staff_times), tips: Object.fromEntries(['pub', 'ex', 'posts', 'gr'].map(k => [k, val('t_n' + k, D.tips[k])])) })); wipe('t_'); draw(); saved() },
};
const paper = (html, name) => {
  let e = $('pr'); if (!e) { e = document.createElement('div'); e.id = 'pr'; document.body.append(e) }
  e.innerHTML = X(html); const old = document.title; document.title = name; addEventListener('afterprint', () => { document.title = old; e.innerHTML = '' }, { once: true }); print();
};
let working = false;
document.addEventListener('click', async e => {
  hold = e.target.closest?.('details[data-o]')?.dataset.o || '';
  const s = e.target.closest('summary'); if (s) { const d = s.parentNode; if (d.dataset.o === 'prog') { U.prog = d.open ? false : true; return } if (d.dataset.o) { e.preventDefault(); if (/^bn_/.test(d.dataset.o) && !d.open) bellRead([d.dataset.o.slice(3)]); U.open = d.open ? '' : d.dataset.o; U.sure = ''; draw() } return }
  const b = e.target.closest('[data-a]'); if (!b) return; e.preventDefault(); if (working && b.dataset.a !== 'tip') return;
  if (!['reqmove', 'mdel', 'sdel', 'gsub', 'gall', 'gtake', 'gappr', 'gret', 'smove', 'aoffx', 'arev', 'amiss', 'arvo', 'aerase'].includes(b.dataset.a)) U.sure = '';
  return run_(() => A[b.dataset.a](b.dataset.v, b));
});
const run_ = async fn => {
  const r = fn();
  if (r instanceof Promise) { working = true; $('app').classList.add('busy'); try { await r } catch (x) { if (!x?.code) console.error(x); failed(x?.code ? x : { code: 'server' }) } finally { working = false; $('app').classList.remove('busy') } }
};
/* class sheets: Enter moves down, and a column pasted from Excel fills the boxes below */
const below = t => { const l = [...document.querySelectorAll(`#gt [data-g="${t.dataset.g}"]`)]; return l.slice(l.indexOf(t)) };
document.addEventListener('keydown', e => { const t = e.target; if (e.key !== 'Enter' || !t.dataset?.g) return; e.preventDefault(); const n = below(t)[1]; if (n) { n.focus(); n.select() } else t.blur() });
document.addEventListener('paste', e => {
  const t = e.target, c = t.dataset?.g, x = e.clipboardData?.getData('text') || ''; if (!c || !/\n/.test(x.trim())) return; e.preventDefault();
  const f = below(t); let ok = 0, no = 0; x.replace(/\r/g, '').replace(/\n+$/, '').split('\n').forEach((y, j) => { const q = f[j]; if (!q) return no++; const s = G.rows.find(z => z.r === q.dataset.r2); if (putG(s, c, y.split('\t')[0])) no++; else { ok++; q.value = boxV(s, c) } });
  paintG(); toast(L(`تم لصق ${ok}${no ? `، ورُفض ${no}` : ''}. راجع الترتيب مع الأسماء.`, `Pasted ${ok}${no ? `، rejected ${no}` : ''}. Check the order against the names.`));
});
addEventListener('beforeunload', e => { if (P.m.size) e.preventDefault() });
document.addEventListener('input', e => { const t = e.target; if (!t.id || t.dataset.g) return; if (t.dataset.sum) setTimeout(() => { $('csum').textContent = U.ctl.rows.reduce((n, r) => n + (Number(v('cp_' + r.key, r.papers)) || 0), 0) }); if (t.id === 'fq') { U.fq = t.value; $('fl').innerHTML = X(srchL()); return } if (t.id === 'q') { U.q = t.value; $('sl').innerHTML = X(stuList()); return } U.d[t.id] = t.type === 'checkbox' ? t.checked : t.value });
document.addEventListener('change', e => { if (e.target.dataset.off) { const k = e.target.dataset.off; BL.off = e.target.checked ? BL.off.filter(x => x !== k) : [...BL.off, k]; bellSave(); return draw() } if (e.target.dataset.step) { const [k, st, item] = e.target.dataset.step.split('|'), on = e.target.checked; return void (working ? draw() : run_(() => A.cstep(k, st, on, { item }))) } if (e.target.dataset.g) { const t = e.target, s = G.rows.find(x => x.r === t.dataset.r2), m = putG(s, t.dataset.g, t.value); if (m) toast(m); t.value = boxV(s, t.dataset.g); return paintG() } if (e.target.dataset.r === 'gc') { const k = e.target.value; return void run_(() => A.gcls(k)) } if ('r' in e.target.dataset) { const t = e.target; if (t.id === 'rc') delete U.d.rl; if (t.id === 'pm') delete U.d.pd; if (t.dataset.r === 'ex') delete U.d[t.id.replace(/_m$/, '_d')]; if (/^a.*_t$/.test(t.id)) wipe(t.id.replace(/t$/, 'p')); draw() } });

(async () => {
  /* a student opening the page again sees the last copy at once, while the fresh one loads */
  try { const m = JSON.parse(store.get('me')); if (token && m?.student && m.posts && m.asks) { D = m; bellIn() } } catch { }
  if (!token) boot = 'in';
  draw();
  if (token && window.HUB_API) try { setD(await api('home')); draw(); tourMay(); push.start().catch(() => { }) } catch (x) { if (['login', 'suspended'].includes(x.code)) leave(x.code === 'suspended' ? errT(x) : ''); else if (!D) { $('app').innerHTML = `<main><div class="load"><p>${errT(x)}</p><div class="bt" style="justify-content:center">${B('reload', L('حاول مرة أخرى', 'Try again'), '', 'go')}</div></div></main>` } else toast(errT(x)) }
})();
A.reload = () => location.reload();
addEventListener('popstate', () => { if (D?.role === 'student' && U.page !== 'home') { U.page = 'home'; U.open = ''; draw(1) } });
/* fresh news when the person comes back to the page */
let last = Date.now();
const again = () => { if (token && D && D.role !== 'student' && !working) { last = Date.now(); api('home').then(d => { if (D && D.role === d.role) { D.notices = d.notices; if (d.askN !== undefined) D.askN = d.askN; if ($('bell')) $('bell').innerHTML = bellI() } }).catch(() => { }); return } if (token && D?.role === 'student' && D.student && !working) { last = Date.now(); api('home').then(d => { if (D) { setD(d); draw() } }).catch(() => { }) } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 120000) again() });
navigator.serviceWorker?.addEventListener('message', again);
