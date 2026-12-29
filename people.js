/* the coordinator's quick search, and one page for each student */
/* Arabic names are typed in many ways: hamza, taa marbuta, alef maqsura, marks and Arabic digits never matter */
const norm = x => String(x || '').toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/(^|\s)عبد\s+/g, '$1عبد').replace(/\s+/g, ' ').trim();
const srchS = q => {
  const n = norm(q), w = n.split(' ').filter(Boolean); if (!w.length) return U.students || [];
  const rank = s => { const a = norm(s.name); return s.reg_no === n || a === n ? 0 : s.reg_no.startsWith(n) || a.startsWith(n) ? 1 : w.every(x => (' ' + a).includes(' ' + x)) ? 2 : 3 };
  return (U.students || []).filter(s => { const t = norm(s.name) + ' ' + s.reg_no + ' ' + String(s.email).toLowerCase(); return w.every(x => t.includes(x)) }).map((s, i) => [rank(s), i, s]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
};
const srchB = () => D.role !== 'co' ? '' : `<button data-a="find" class="sm srch" id="srch" aria-label="${L('بحث عن طالب', 'Find a student')}"><svg class="ic" viewBox="0 0 26 26" aria-hidden="true"><path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM18 18l5 5"/></svg><span>${L('بحث عن طالب', 'Find a student')}</span></button>`;
const whoR = s => `<button data-a="who" data-v="${esc(s.reg_no)}"><span><b>${esc(s.name)}</b><small>${lt(s.reg_no)}، ${cs1(s.college)} ${esc(s.class)}${s.section ? `، ${mt('sec')} ${esc(s.section)}` : ''}</small></span>${FL[s.flag] ? `<span class="tag y">${L(...FL[s.flag])}</span>` : ''}</button>`;
const srchL = () => {
  if (!U.students) return sk();
  if (!norm(U.fq)) { const r = (U.seen || []).map(k => U.students.find(s => s.reg_no === k)).filter(Boolean); return r.length ? `<div class="ml"><h2>${L('فتحتهم الآن', 'Opened just now')}</h2>${r.map(whoR).join('')}</div>` : `<p class="dim">${L(`اكتب جزءًا من الاسم أو رقم التسجيل. عدد الطلاب: ${U.students.length}`, `Type part of a name or a registration number. Students: ${U.students.length}`)}</p>` }
  const l = srchS(U.fq);
  return l.length ? `<p class="dim" style="margin-bottom:8px">${L('النتائج:', 'Matches:')} ${l.length}${l.length > 30 ? L('، يظهر أول 30', ', showing the first 30') : ''}</p><div class="ml">${l.slice(0, 30).map(whoR).join('')}</div>` : empty(L('لا يوجد طالب مسجل بهذا الاسم أو الرقم.', 'No registered student has this name or number.'));
};
const srchV = () => `<div class="nar"><h2>${L('بحث عن طالب', 'Find a student')}</h2><input id="fq" type="search" autocomplete="off" dir="auto" enterkeyhint="search" aria-label="${L('الاسم أو رقم التسجيل أو الإيميل', 'Name, registration number or email')}" placeholder="${L('الاسم أو رقم التسجيل أو الإيميل', 'Name, registration number or email')}" value="${esc(U.fq || '')}"><div id="fl" aria-live="polite">${srchL()}</div></div>`;

/* the marks, first as the lecturer submitted them, then as the coordinator left them */
const whoMarks = ({ rules: R, state, row: s }) => {
  const st = c => state[`${s.col}:${secC(c) ? s.sec || s.cls : s.cls}:${c}`], wait = c => !!s.ex?.[c] && !s.m[c], sub = (x, c) => ['submitted', 'again'].includes(st(c)) && !wait(c);
  const q = { le: Marks.calc(R, s, 'le', sub), co: Marks.calc(R, s, 'co', sub) }, sums = { t1: 1, t2: 1, tot: 1, gr: 1 };
  const one = (c, w) => sums[c] ? q[w][c] == null ? '–' : lt(q[w][c]) : wait(c) ? exNote(s, c) : Marks.val(s, c, w) !== '' ? lt(Marks.val(s, c, w)) : sub(s, c) ? c === 'cw' ? lt(0) : `<span class="dim">${L('غائب', 'Absent')}</span>` : `<span class="dim">${st(c) ? L('مفتوح للتعديل', 'Open for changes') : L('لم يسلّم', 'Not submitted')}</span>`;
  const row = c => { const a = one(c, 'le'), b = one(c, 'co'), m = c === 'gr' ? '' : c === 'tot' ? 100 : Marks.cap(R, c); return `<tr class="${sums[c] ? 'sum' : ''}"><th scope="row">${cn(c)}${m ? ` <small class="dim">${lt('/ ' + m)}</small>` : ''}</th><td>${a}</td><td class="${a !== b ? 'chg' : ''}">${b}</td></tr>` };
  const notes = [q.co.paper ? L(`ورقة الفاينال أقل من ${R.pmin[s.col]}، فالنتيجة راسب.`, `The final paper is below ${R.pmin[s.col]}, so the result is a fail.`) : '', Marks.old(s) ? L('لائحة قديمة: التقدير يحتاج مراجعتك.', 'Older regulation: please check the grade yourself.') : '', Marks.has(s.up) ? `${L('درجات أضافها المحاضر:', 'Marks added by the lecturer:')} ${addT(s.up)}` : '', Marks.has(s.raf) ? `${L('رأفة أو رفع تقدير منك:', 'Grace or grade lift from you:')} ${addT(s.raf)}` : '', s.note ? `${L('ملاحظة:', 'Note:')} <bdi>${esc(s.note)}</bdi>` : ''].filter(Boolean);
  return `<div class="scroll"><table class="wm"><thead><tr><th>${L('الدرجة', 'Mark')}</th><th>${L('المحاضر والمعيد', 'Lecturer and TA')}</th><th>${L('نسختك', 'Your copy')}</th></tr></thead><tbody>${['w6', 'w7', 't1', 'w11', 'w12', 't2', 'cw', 'fin', 'tot', 'gr'].map(row).join('')}</tbody></table></div><p style="margin-top:10px">${L('الغياب:', 'Absence:')} ${mt('sec')} ${s.abs_sec === '' ? '–' : lt(s.abs_sec + '%')}، ${mt('lec')} ${s.abs_lec === '' ? '–' : lt(s.abs_lec + '%')}</p>${notes.map(x => `<p class="dim">${x}</p>`).join('')}`;
};
const whoAsk = a => { const t = stA(a); return `<div class="row"><div class="hd"><b>${L(...KA[a.kind])}${a.week ? '، ' + wkT(a.week) : ''}</b><span class="tag ${t[0]}">${t[1]}</span></div><span>${infoT(a, U.sp.types)}</span>${a.status === 'done' && a.date ? `<span>${L('الامتحان البديل:', 'Make-up exam:')} ${fd(a.date)}، ${tm(a.slot)}، ${room(a.room)}</span>` : ''}${a.status === 'done' && a.res ? `<span>${L(...RES[a.res])}${a.old !== undefined && a.old !== a.new ? ` (${lt(`${a.old || '–'} → ${a.new || '–'}`)})` : ''}</span>` : ''}${whyT(a) ? `<span>${whyT(a)}</span>` : ''}<span class="dim">${lt(a.at)}</span></div>` };
const whoV = () => {
  const p = U.sp, back = `<div class="bt" style="margin-bottom:10px">${B('find', L('رجوع للبحث', 'Back to search'), 'keep', 'sm')}</div>`;
  if (!p || p.student.reg_no !== U.sid) return back + sk();
  const s = p.student, k = s.college + ':' + s.class, seen = p.posts.filter(x => x.read).length, o = 'wh' + s.reg_no;
  return back + `<h1 class="pt"><bdi>${esc(s.name)}</bdi></h1><p class="wl">${lt(s.reg_no)}، ${clsT(k)}${s.section ? `، ${mt('sec')} ${esc(s.section)}` : ''}</p>
  <div class="bt" style="margin:8px 0 22px">${FL[s.flag] ? `<span class="tag y">${L(...FL[s.flag])}</span>` : ''}<span class="tag ${s.status && s.status !== 'ok' ? 'r' : ''}">${L(...ST[s.status] || ST[''])}</span>${p.marks?.state[k] === 'approved' ? `<span class="tag">${L('الكشف معتمد', 'Sheet approved')}</span>` : ''}</div>
  <div class="cols"><div><section><div class="h2r"><h2>${L('الدرجات', 'Marks')}</h2>${p.marks ? B('whogr', L('فتح كشف الفصل', 'Open class sheet'), k, 'lnk') : ''}</div>${p.marks ? whoMarks(p.marks) : empty(L('ملف الدرجات غير جاهز بعد.', 'The marks file is not ready yet.'))}</section>
  <section><div class="h2r"><h2>${L('الطلبات', 'Requests')}</h2>${p.asks.length ? B('tab', L('صفحة الطلبات', 'Requests page'), 'ask', 'lnk') : ''}</div>${p.asks.map(whoAsk).join('') || empty(L('لم يرسل أي طلب.', 'No requests sent.'))}</section></div>
  <div><section><h2>${L('الفصل والمواعيد', 'Class and times')}</h2>${p.meetings.map(m => `<div class="row"><b>${mt(m.type)}، ${esc(L(m.teacher[0], m.teacher[1])) || '–'}</b><span>${DAYN(m.day)}، ${tm(m.slot)}، ${room(m.room)}</span></div>`).join('') || empty(L('المواعيد لم تحدد بعد', 'Times are not set yet'))}</section>
  <section><h2>${L('الامتحانات', 'Exams')}</h2>${p.exams.map(x => `<div class="row"><b>${wkT(x.week)} (${mt(x.type)})${x.mk ? ` <span class="tag y">${L('بديل', 'Make-up')}</span>` : ''}</b><span>${x.ok ? `${fd(x.date)}، ${tm(x.slot)}، ${room(x.room)}` : L('الموعد لم يحدد بعد', 'Date not set yet')}</span></div>`).join('') || empty(L('لا توجد امتحانات بعد.', 'No exams yet.'))}</section>
  <section><h2>${L('التواصل', 'Contact')}</h2><div class="row"><span>${s.email ? lt(s.email) : L('أضافه مدرس، ولم يدخل بحسابه بعد.', 'Added by a teacher, and has not signed in yet.')}</span><span class="dim">${L('سجّل', 'Registered')} ${lt(s.registered_at) || '–'}</span>${s.email ? `<span class="dim">${p.push ? L('إشعارات الجهاز مفعلة.', 'Device notifications are on.') : L('إشعارات الجهاز غير مفعلة.', 'Device notifications are off.')}</span>` : ''}</div>${s.email && p.posts.length ? `<details data-o="${esc(o)}p"${U.open === o + 'p' ? ' open' : ''}><summary><b>${L(`فتح ${seen} من ${p.posts.length} إعلان`, `Opened ${seen} of ${p.posts.length} announcements`)}</b></summary><div>${p.posts.slice(0, 15).map(x => `<div class="row"><span class="cut">${esc(ptxt(x))}</span><span class="dim">${whenB(x.at)}، ${x.read ? L('فتحه', 'opened') : L('لم يفتحه', 'not opened')}</span></div>`).join('')}</div></details>` : ''}</section>
  <section><h2>${L('بيانات التسجيل', 'Registration details')}</h2><details data-o="${esc(o)}e"${U.open === o + 'e' ? ' open' : ''}><summary><b>${L('تعديل البيانات أو الفصل', 'Change details or class')}</b></summary><div>${U.open === o + 'e' ? stuF(s) : ''}</div></details></section></div></div>`;
};
const askWho = {
  /* the list is fetched quietly each time, so someone who registered a minute ago is found too */
  async find(x) {
    if (D.role !== 'co') return; if (P.m.size) await flushG();
    if (x !== 'keep') U.fq = ''; G = null; U.tab = 'find'; U.open = ''; U.err = ''; U.sure = ''; draw(1); $('fq')?.focus();
    api('students').then(r => { if (!D) return; U.students = r.students; if (U.tab === 'find' && $('fl')) $('fl').innerHTML = X(srchL()) }).catch(failed);
  },
  async who(k) {
    if (P.m.size) await flushG(); G = null; U.tab = 'who'; U.sid = k; U.sp = null; U.open = ''; U.sure = ''; draw(1); await A.whoget();
    U.seen = [k, ...(U.seen || []).filter(x => x !== k)].slice(0, 6);
  },
  async whoget() { const k = U.sid, r = await api('student', { key: k }); if (!D || U.sid !== k) return; U.sp = r; if (U.students && !U.students.some(s => s.reg_no === k)) U.students.push(r.student); if (U.tab === 'who') draw() },
  whogr(k) { U.gk = k; return A.tab('gr') }
};
document.addEventListener('keydown', e => {
  if (D?.role !== 'co' || working) return; const t = e.target;
  if (t.id === 'fq' && e.key === 'Enter') { e.preventDefault(); const f = norm(U.fq) && U.students && srchS(U.fq)[0]; if (f) run_(() => A.who(f.reg_no)); return }
  if (e.code === 'Slash' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !t.closest?.('input,textarea,select')) { e.preventDefault(); run_(() => A.find()) }
});
