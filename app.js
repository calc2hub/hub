/* drawing, buttons, start-up */
let boot = 'load';
const draw = top => {
  const h = document.documentElement; h.lang = lang; h.dir = en() ? 'ltr' : 'rtl';
  const id = document.activeElement?.id;
  const b = !window.HUB_API ? shell(empty(L('الخطوة الناقصة: ضع رابط Apps Script في ملف config.js.', 'One step left: put the Apps Script address in config.js.'))) : D ? (D.role === 'student' ? student() : staff()) : boot === 'load' ? `<p class="load">${L('جار التحميل…', 'Loading…')}</p>` : signIn();
  $('app').innerHTML = '<main>' + X(b) + '</main>';
  const c = document.querySelector('.tabs [aria-current=true]'); if (c) c.parentNode.scrollLeft = c.offsetLeft - c.parentNode.offsetLeft - 60;
  if (top) scrollTo(0, 0); else if (id) $(id)?.focus({ preventScroll: true });
  if ($('gbtn')) google_();
};
const mergeIn = r => { if (r.student && U.students) U.students = U.students.map(s => s.reg_no === r._key ? r.student : s); Object.keys(r).forEach(k => { if (!['student', '_key'].includes(k)) D[k] = r[k] }) };
const leave = m => { token = null; store.set('token', null); store.set('me', null); D = null; boot = 'in'; Object.assign(U, { step: 1, d: {}, students: null, compare: null, open: '', q: '', err: m || '' }); draw(1) };
const failed = x => { if (x.code === 'login' && D) return leave(errT(x)); if (x.code === 'suspended') return leave(errT(x)); toast(errT(x)) };
const saved = () => toast(L('تم الحفظ.', 'Saved.'));
const setD = d => { D = d; if (d.role === 'student') store.set('me', JSON.stringify(d)); else store.set('me', null) };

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
  try { const x = await api('login', { credential: r.credential }); token = x.token; store.set('token', token); U.err = ''; setD(x.me) } catch (x) { boot = 'in'; U.err = errT(x) }
  boot = 'in'; draw(1);
};

const val = (id, z) => v(id, z);
const A = {
  lang() { lang = en() ? 'ar' : 'en'; store.set('lang', lang); U.err = ''; draw() },
  tip(x, b) { const p = b.closest('h2').nextElementSibling; p.hidden = !p.hidden; b.setAttribute('aria-expanded', !p.hidden) },
  again() { draw() },
  out() { window.google?.accounts?.id?.disableAutoSelect?.(); leave() },
  async refresh() { setD(await api('home')); draw() },
  tab(x) { U.tab = x; U.sure = ''; U.open = ''; draw(1); if (x === 'stu' && !U.students) return A.loadStu(); if (['dash', 'log', 'home'].includes(x)) return A.refresh() },
  async loadStu() { const r = await api('students'); U.students = r.students; if (U.tab === 'stu') draw() },
  /* registration */
  async regnext() {
    const q = { name: val('rn').trim(), reg_no: val('ri').trim(), college: val('rc', 'eng'), class: val('rl') };
    if (!q.class) { U.err = L('اختر فصلك.', 'Choose your class.'); return draw(1) }
    if (q.class === '?') return A.regok();
    U.look = (await api('look', q)).meetings; U.err = ''; U.step = 2; draw(1);
  },
  regback() { U.step = 1; U.err = ''; draw(1) },
  async regok() {
    try { setD(await api('register', { name: val('rn'), reg_no: val('ri'), college: val('rc', 'eng'), class: val('rl') })); U.err = ''; U.step = 1; if (D.student) toast(L('تم التسجيل.', 'You are registered.')) }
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
    wipe(i + '_'); U.open = ''; draw(); saved();
  },
  async mdel(id) { if (U.sure !== 'm' + id) { U.sure = 'm' + id; U.open = id; return draw() } U.sure = ''; mergeIn(await api('deleteMeeting', { id })); draw(); toast(L('تم الحذف.', 'Deleted.')) },
  /* students */
  async ssave(k) {
    const s = U.students.find(x => x.reg_no === k), i = 's' + k + '_';
    const r = await api('saveStudent', { key: k, name: val(i + 'n', s.name), reg_no: val(i + 'i', s.reg_no), email: val(i + 'e', s.email), class: val(i + 'c', s.class), section: val(i + 'x', s.section), flag: val(i + 'f', s.flag) });
    mergeIn({ ...r, _key: k }); wipe(i); U.open = ''; draw(); saved();
  },
  async sdel(k) { if (U.sure !== 'd' + k) { U.sure = 'd' + k; return draw() } U.sure = ''; const r = await api('removeStudent', { key: k }); D.count = r.count; U.students = U.students.filter(s => s.reg_no !== k); draw(); toast(L('تم الحذف، ويستطيع الطالب التسجيل من جديد.', 'Removed. The student can register again.')) },
  async compare() { const r = await api('compare'); U.students = r.students; U.compare = r.compare; draw() },
  /* accounts, settings */
  async asave(id, b, active) {
    const s = D.staff.find(x => x.id === id) || { name_ar: '', name_en: '', email: '', role: 'ta', until: '', perms: '', active: 'yes' }, i = 'a' + (id || 'new') + '_';
    mergeIn(await api('saveStaff', { id, name_ar: val(i + 'a', s.name_ar), name_en: val(i + 'n', s.name_en), email: val(i + 'e', s.email), role: val(i + 't', s.role), until: val(i + 'u', s.until), active: active ?? s.active === 'yes', perms: ['cls', 'stu'].filter(p => val(i + 'p' + p, s.perms.split(',').includes(p))) }));
    wipe(i); if (!id) U.open = D.staff.at(-1).id; draw(); saved();
  },
  aoff(id, b) { return A.asave(id, b, D.staff.find(x => x.id === id).active !== 'yes') },
  async inv(id) { const s = D.staff.find(x => x.id === id), u = location.origin + location.pathname, t = L(`السلام عليكم ${s.name_ar}، تمت إضافتك على Calculus II Hub. افتح الرابط واضغط «المتابعة بحساب Google» بهذا الإيميل: ${s.email}\n${u}`, `Hello ${s.name_en}, you have been added to Calculus II Hub. Open the link and press “Continue with Google” using this email: ${s.email}\n${u}`); try { await navigator.clipboard.writeText(t); toast(L('تم نسخ الدعوة.', 'Invitation copied.')) } catch { toast(L('المتصفح منع النسخ.', 'The browser blocked copying.')) } },
  async tsave() { mergeIn(await api('saveSettings', { term_start: val('t_s', D.term.start), register_until: val('t_u', D.term.reg_until), ramadan: !!val('t_r', D.term.ramadan) })); wipe('t_'); draw(); saved() },
};
let working = false;
document.addEventListener('click', async e => {
  const s = e.target.closest('summary'); if (s) { const d = s.parentNode; if (d.dataset.o) { e.preventDefault(); U.open = d.open ? '' : d.dataset.o; U.sure = ''; draw() } return }
  const b = e.target.closest('[data-a]'); if (!b) return; e.preventDefault(); if (working && b.dataset.a !== 'tip') return;
  if (!['reqmove', 'mdel', 'sdel'].includes(b.dataset.a)) U.sure = '';
  const r = A[b.dataset.a](b.dataset.v, b);
  if (r instanceof Promise) { working = true; $('app').classList.add('busy'); try { await r } catch (x) { if (!x?.code) console.error(x); failed(x?.code ? x : { code: 'server' }) } finally { working = false; $('app').classList.remove('busy') } }
});
document.addEventListener('input', e => { const t = e.target; if (!t.id) return; if (t.id === 'q') { U.q = t.value; $('sl').innerHTML = X(stuList()); return } U.d[t.id] = t.type === 'checkbox' ? t.checked : t.value });
document.addEventListener('change', e => { if ('r' in e.target.dataset) { if (e.target.id === 'rc') delete U.d.rl; draw() } });

(async () => {
  /* a student opening the page again sees the last copy at once, while the fresh one loads */
  try { const m = JSON.parse(store.get('me')); if (token && m?.student) D = m } catch { }
  if (!token) boot = 'in';
  draw();
  if (token && window.HUB_API) try { setD(await api('home')); draw() } catch (x) { if (['login', 'suspended'].includes(x.code)) leave(x.code === 'suspended' ? errT(x) : ''); else if (!D) { $('app').innerHTML = `<main><div class="load"><p>${errT(x)}</p><div class="bt" style="justify-content:center">${B('reload', L('حاول مرة أخرى', 'Try again'), '', 'go')}</div></div></main>` } else toast(errT(x)) }
})();
A.reload = () => location.reload();
