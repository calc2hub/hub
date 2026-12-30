/* shared helpers: language, small HTML builders, talking to the server */
const $ = i => document.getElementById(i);
/* X swaps the Arabic comma in our own wording for an English one; esc protects commas that people typed */
const esc = s => String(s ?? '').replace(/[&<>"'،]/g, c => '&#' + c.charCodeAt(0) + ';');
const store = { get: k => { try { return localStorage.getItem('hub_' + k) } catch { return null } }, set: (k, x) => { try { x == null ? localStorage.removeItem('hub_' + k) : localStorage.setItem('hub_' + k, x) } catch { } } };
let lang = store.get('lang') === 'ar' ? 'ar' : 'en', token = store.get('token');
let D = null;          // what the server sent for this person
const U = { tab: '', page: 'home', step: 1, d: {}, open: '', err: '', q: '', sure: '', students: null, compare: null, gv: '', glog: null, kind: 'cancel', prev: null, done: '' };  // what is on screen
const en = () => lang === 'en', L = (ar, e) => en() ? e : ar;

const DAYN = i => [L('السبت', 'Saturday'), L('الأحد', 'Sunday'), L('الاثنين', 'Monday'), L('الثلاثاء', 'Tuesday'), L('الأربعاء', 'Wednesday'), L('الخميس', 'Thursday')][i];
const col = c => (D.colleges[c] || [c, c])[en() ? 1 : 0];
const mt = t => t === 'lec' ? L('محاضرة', 'Lecture') : L('سكشن', 'Section');
const lt = x => `<bdi dir="ltr">${esc(x)}</bdi>`;
const tm = i => `<span class="nw">${lt((D.term.slots[i] || '').replace('-', ' - '))}</span>`;
const un = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c) };
const fd = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => /^\d{4}-\d\d-\d\d$/.test(s) ? un(s).toLocaleDateString(en() ? 'en-GB' : 'ar-EG-u-nu-latn', o) : esc(s);
const week = () => /^\d{4}-/.test(D.term.start) ? Math.floor(Math.round((un(D.today) - un(D.term.start)) / 864e5) / 7) + 1 : 0;
const weekText = () => { const w = week(); return w < 1 ? L('يبدأ الترم ', 'Term starts ') + fd(D.term.start) : w > 17 ? L('انتهى الترم', 'The term is over') : w > 15 ? w === 16 ? L('أسبوع الامتحانات الأول (16)', 'First exam week (week 16)') : L('أسبوع الامتحانات الثاني (17)', 'Second exam week (week 17)') : L(`الأسبوع ${w} من 15`, `Week ${w} of 15`) };

const v = (id, z = '') => U.d[id] ?? z;
const inp = (id, z = '', x = '') => `<input id="${id}" value="${esc(v(id, z))}" ${x}>`;
const sel = (id, opts, z, x = '') => { const c = v(id, z); return `<select id="${id}" ${x}>${opts.map(([a, b]) => `<option value="${esc(a)}"${a == c ? ' selected' : ''}>${esc(X(b))}</option>`).join('')}</select>` };
const F = (l, c, h = '') => `<label class="f"><span>${l}</span>${c}${h ? `<small>${h}</small>` : ''}</label>`;
const B = (a, t, val = '', c = '', x = '') => `<button data-a="${a}" data-v="${esc(val)}" class="${c}" ${x}>${t}</button>`;
const empty = t => `<p class="box mt">${t}</p>`;
const H2 = (t, tip) => `<h2>${t}${tip ? `<button class="q" data-a="tip" aria-expanded="false" aria-label="${L('شرح', 'Help')}: ${t}">?</button>` : ''}</h2>${tip ? `<p class="tipx" hidden>${tip}</p>` : ''}`;
const langB = () => B('lang', en() ? 'العربية' : 'English', '', 'sm', `lang="${en() ? 'ar' : 'en'}"`);
const wipe = p => Object.keys(U.d).forEach(k => k.startsWith(p) && delete U.d[k]);
let tid;
const X = t => en() ? t.replaceAll('،', ',') : t;
const toastOff = () => { clearTimeout(tid); $('toast').className = '' };
const toast = (t, btn = '') => { const e = $('toast'); e.textContent = X(t); if (btn) e.insertAdjacentHTML('beforeend', ' ' + X(btn)); e.className = 'on'; clearTimeout(tid); tid = setTimeout(toastOff, btn ? 7000 : 5000) };
/* the shape of the page while it loads; words appear only when it takes unusually long */
const sk = (kind = 'rows') => `<div class="load sk ${kind}" role="status" aria-label="${L('جار التحميل', 'Loading')}" data-t="${L('الاتصال أبطأ من المعتاد، لحظات…', 'Slower than usual, one moment…')}">${kind === 'boot' ? '<i class="s1"></i><i class="s2"></i>' : ''}${'<i></i>'.repeat(kind === 'table' ? 9 : 5)}</div>`;
const themeIn = () => { const t = store.get('theme'), h = document.documentElement; if (t === 'light' || t === 'dark') h.dataset.theme = t; else delete h.dataset.theme };
themeIn();

/* every error the server can send, in words */
const ERR = {
  net: ['تعذر الاتصال. تأكد من الإنترنت وحاول مرة أخرى.', 'Could not connect. Check your internet and try again.'],
  server: ['حدث خطأ. حاول مرة أخرى بعد قليل.', 'Something went wrong. Please try again shortly.'],
  busy: ['الضغط كبير الآن. حاول بعد دقيقة.', 'Very busy right now. Try again in a minute.'],
  login: ['انتهت الجلسة. ادخل بحساب Google مرة أخرى.', 'Please sign in with Google again.'],
  not_ready: ['المنصة لم تجهز بعد.', 'The hub is not ready yet.'],
  suspended: ['هذا الحساب موقوف أو انتهت مدته. تواصل مع منسق المقرر.', 'This account is suspended or has expired. Contact the course coordinator.'],
  denied: ['ليس لديك صلاحية لهذا الإجراء.', 'You do not have permission to do this.'],
  staff_account: ['هذا الإيميل لحساب مدرس.', 'This email belongs to a staff account.'],
  closed: ['انتهى وقت التسجيل. تواصل مع المعيد أو المحاضر.', 'Registration is closed. Speak to your TA or lecturer.'],
  name: ['اكتب الاسم بحروف فقط، بدون أرقام أو رموز.', 'Use letters only in the name, no digits or symbols.'],
  name4: ['اكتب الاسم الرباعي كاملًا.', 'Enter all four names.'],
  reg_no: ['رقم التسجيل أرقام فقط، من 6 إلى 12 رقمًا.', 'The registration number is 6 to 12 digits.'],
  letters: ['اكتب الفصل بحروف إنجليزية، مثل T أو T+U.', 'Write classes in English letters, like T or T+U.'],
  no_class: ['هذا الفصل غير موجود: ', 'This class does not exist: '],
  no_teacher: ['اختر المدرس.', 'Choose the teacher.'],
  clash: ['المدرس لديه موعد آخر في نفس الوقت مع: ', 'This teacher is already teaching at that time: '],
  exists: ['موجود بالفعل.', 'It already exists.'],
  taken: ['رقم التسجيل مستخدم لطالب آخر.', 'That registration number belongs to another student.'],
  email: ['اكتب إيميل صحيح.', 'Enter a valid email.'],
  email_used: ['هذا الإيميل مستخدم بالفعل.', 'This email is already in use.'],
  date: ['اختر التاريخ.', 'Choose the date.'],
  link: ['الرابط يجب أن يبدأ بـ https://', 'The link must start with https://'],
  time: ['اختر الساعة.', 'Choose the time.'],
  title: ['اكتب العنوان.', 'Write a title.'],
  empty: ['اكتب النص.', 'Write the text.'],
  topics: ['اكتب المنهج.', 'Write the topics.'],
  reason: ['اكتب السبب.', 'Write the reason.'],
  same: ['لم يتغير شيء.', 'Nothing changed.'],
  past: ['التاريخ مر بالفعل.', 'That date has already passed.'],
  holiday: ['هذا اليوم إجازة: ', 'That day is a holiday: '],
  cancelled: ['هذا الموعد ملغى بالفعل.', 'This class is already cancelled.'],
  gone: ['هذا العنصر تغير أو حُذف. حدّث الصفحة.', 'This item was changed or deleted. Refresh the page.'],
  mark: ['اكتب رقمًا، أو اترك الخانة فارغة للغائب.', 'Type a number, or leave it blank if absent.'],
  mark_max: ['الدرجة أكبر من الحد: ', 'That is more than the maximum, '],
  locked: ['العمود مقفول. اطلب من المنسق إعادة فتحه.', 'This column is locked. Ask the coordinator to reopen it.'],
  approved: ['الكشف معتمد. يجب إلغاء الاعتماد أولًا.', 'The sheet is approved. The approval must be cancelled first.'],
  changed: ['تغيرت درجات بعد فتح القائمة. افتحها من جديد وراجعها.', 'Some marks changed after you opened the list. Open it again and check.'],
  unsent: ['توجد تعديلات لم تسلّم: ', 'There are unsubmitted changes: '],
  blanks: ['توجد خانات فارغة. راجعها ثم سلّم.', 'Some boxes are blank. Check them, then submit.'],
  no_students: ['لا يوجد طلاب.', 'There are no students.'],
  not_submitted: ['لم يسلّم بعد: ', 'Not submitted yet: '],
  scale: ['حدود التقديرات يجب أن تكون تنازلية.', 'The grade limits must go down in order.'],
  sum100: ['مجموع الدرجات يجب أن يكون 100.', 'The marks must add up to 100.'],
  no_lecturer: ['ليس لهذا الفصل محاضر معتمد: ', 'This class has no approved lecturer: '],
  due: ['موعد التسليم قبل موعد الاستلام.', 'The return date is before the collection date.'],
  ctl_order: ['أكد استلام الأوراق أولًا، أو ألغِ الخطوات التالية لها.', 'Confirm receiving the papers first, or untick the later steps.'],
  ctl_done: ['أكد المنسق استلام الأوراق، فلا يمكن التعديل.', 'The coordinator confirmed the return, so this can no longer change.'],
  over: ['لا يمكن: توجد درجات مرصودة أكبر من الحد الجديد. عدد الطلاب: ', 'Not possible: some marks are above the new maximum. Students: '],
  ask_off: ['هذا النوع من الطلبات متوقف حاليًا.', 'This kind of request is switched off for now.'],
  ask_nodate: ['لم يحدد موعد هذا الامتحان بعد.', 'This exam has no date yet.'],
  ask_early: ['يفتح الطلب قبل الامتحان بأسبوع.', 'This opens one week before the exam.'],
  ask_late: ['انتهت مدة الطلب. توجه إلى مكتب المنسق.', 'The time for this request has passed. See the coordinator in the office.'],
  ask_one: ['قدمت طلبًا لهذا الامتحان من قبل. لأي اعتراض توجه إلى مكتب المنسق.', 'You have already sent a request for this exam. For an objection, see the coordinator in the office.'],
  ask_closed: ['المراجعة غير متاحة لهذا الامتحان الآن.', 'Reviews are not open for this exam now.'],
  ask_two: ['استخدمت فرصتيك هذا الترم.', 'You have used both chances this term.'],
  ask_open: ['يوجد طلب مفتوح بالفعل.', 'There is already an open request.'],
  ask_subj: ['اكتب اسم المادتين.', 'Write both subjects.'],
  ask_slots: ['المواعيد الثلاثة يجب أن تكون مختلفة، ومنها موعد هذا الامتحان.', 'The three times must be different, including the time of this exam.'],
  ask_q: ['اكتب رقم السؤال.', 'Write the question number.'],
  ask_agree: ['وافق أولًا على أن الدرجة قد تزيد أو تنقص.', 'First agree that the mark may go up or down.'],
  ask_who: ['لا يوجد طالب بهذا الرقم.', 'No student has this number.'],
  ask_sat: ['للطالب درجة مرصودة في هذا الامتحان. القبول من المنسق فقط.', 'This student already has a mark for this exam. Only the coordinator can accept it.'],
  mk_limit: ['الموعد بعد آخر يوم مسموح: ', 'That is after the last day allowed: '],
  mk_clash: ['للطالب امتحان Calculus II آخر في نفس الوقت: ', 'This student has another Calculus II exam at that time: '],
  mk_open: ['طلاب لهم امتحان بديل لم تُرصد درجته: ', 'Students with a make-up exam that has no mark yet: '],
  no_official: ['الصق الكشف الرسمي أولًا في تبويب Official داخل ملف Google Sheet.', 'First paste the official list into the Official tab of the Google Sheet.'],
};
const errT = x => { const e = ERR[x.code] || ERR.server; return L(...e) + (x.info || '') };

/* The body goes as plain text on purpose: Apps Script cannot answer the extra check browsers send before JSON. */
async function api(a, q = {}) {
  /* a delete still waiting for its Undo goes first, so everything reaches the server in the order it was done */
  if (!['bell', 'opens', 'send', 'config'].includes(a)) await sendUn();
  /* reading is safe to repeat, so a busy moment is retried quietly */
  if (['home', 'config', 'look', 'students', 'student', 'marks', 'marksLog', 'control', 'asks', 'opens', 'bell'].includes(a)) for (let i = 0; i < 3; i++) { try { return await ask(a, q) } catch (x) { if (x.code !== 'net' || !navigator.onLine) throw x } await new Promise(r => setTimeout(r, 700 + Math.random() * 1800)) }
  return ask(a, q);
}
async function ask(a, q, leaving) {
  let r;
  try {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 45000);
    const res = await fetch(window.HUB_API, { method: 'POST', body: JSON.stringify({ a, t: token, ...q }), signal: c.signal, keepalive: !!leaving });
    r = await res.json(); clearTimeout(t);
  } catch { throw { code: 'net' } }
  if (r.ok) return r.data;
  throw { code: r.err, info: r.info };
}
