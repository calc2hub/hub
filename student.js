/* student screens: registration, waiting, home */
const shell = b => `<div class="w pg nar"><div class="hd" style="justify-content:space-between;margin-bottom:22px"><b dir="ltr">Calculus II Hub</b>${langB()}</div>${b}</div>`;
const outB = () => `<p class="dim" style="margin-top:26px">${lt(D.email)} ${B('out', L('خروج', 'Sign out'), '', 'sm')}</p>`;

const signIn = () => shell(`<h1>${L('كل ما يخص Calculus II في مكان واحد', 'Everything for Calculus II in one place')}</h1><p style="margin:12px 0 18px">${L('ادخل بحساب Google. الطلبة يسجلون مرة واحدة، حتى لو لم يكتمل تسجيلهم على السيستم.', 'Sign in with your Google account. Students register once, even if their official registration is not finished.')}</p><p class="err" role="alert">${U.err}</p><div id="gbtn"></div><p class="dim" style="margin-top:18px">${L('نحفظ إيميلك واسمك ورقم تسجيلك وفصلك فقط، ولا يراها إلا فريق المقرر.', 'We keep only your email, name, registration number and class. Only the course team can see them.')}</p>`);

const meetRows = ms => ms.length ? [...ms].sort((a, b) => a.day - b.day || a.slot - b.slot).map(m => `<div class="row"><h3>${mt(m.type)}</h3><span>${DAYN(m.day)}، ${tm(m.slot)}</span><span class="dim">${esc(m.teacher[en() ? 1 : 0])}، ${L('قاعة', 'room')} <bdi>${esc(m.room || L('تحدد لاحقًا', 'TBA'))}</bdi></span></div>`).join('') : `<div class="row">${L('المواعيد لم تحدد بعد.', 'Times are not set yet.')}</div>`;

const register = () => {
  const p = D.pending;
  if (p) return shell(`<h1 style="font-size:26px;margin-bottom:12px">${L('طلبك عند المنسق', 'Your request is with the coordinator')}</h1><p style="margin-bottom:14px">${p.kind === 'taken' ? L(`رقم التسجيل ${esc(p.reg_no)} مسجل من حساب آخر. إذا كتبته خطأ ارجع وعدّله. وإذا كان رقمك فعلًا، سيراجعه المنسق وينقله إلى حسابك.`, `Registration number ${esc(p.reg_no)} is already registered from another account. If you mistyped it, go back and correct it. If it really is yours, the coordinator will check and move it to your account.`) : L('فصلك غير موجود في القائمة. سيراجعه المنسق، ثم ادخل هنا مرة أخرى وأكمل التسجيل.', 'Your class is not on the list. The coordinator will check it. Then come back here to finish registering.')}</p><div class="bt">${B('refresh', L('تحديث', 'Refresh'), '', 'go')}${B('retry', L('تعديل البيانات', 'Change my details'))}</div>${outB()}`);
  if (!D.open) return shell(`<h1 style="font-size:26px;margin-bottom:12px">${L('انتهى وقت التسجيل', 'Registration is closed')}</h1><p>${L('تواصل مع المعيد أو المحاضر لإضافتك.', 'Speak to your TA or lecturer to be added.')}</p>${outB()}`);
  if (U.step === 2) return shell(`<h1 style="font-size:26px;margin-bottom:12px">${L('هل هذا فصلك؟', 'Is this your class?')}</h1><div class="box"><b>${esc(v('rn'))}</b><p>${L('رقم التسجيل', 'Registration no.')} ${lt(v('ri'))}</p><p>${col(v('rc', 'eng'))}، ${L('فصل', 'class')} ${esc(v('rl'))}</p></div>${meetRows(U.look || [])}<p style="margin:14px 0"><b>${L('لن تستطيع تغيير الفصل بعد التأكيد.', 'You cannot change your class after confirming.')}</b></p><p class="err" role="alert">${U.err}</p><div class="bt">${B('regok', L('نعم، تأكيد', 'Yes, confirm'), '', 'go')}${B('regback', L('رجوع للتعديل', 'Go back'))}</div>`);
  const c = v('rc', 'eng');
  return shell(`<h1 style="font-size:26px;margin-bottom:16px">${L('بياناتك', 'Your details')}</h1><p class="err" role="alert">${U.err}</p>` +
    F(L('الاسم الرباعي', 'Full name (four names)'), inp('rn', '', 'autocomplete="off" maxlength="90" dir="auto"'), L('كما هو مكتوب في السيستم.', 'As written on the official system.')) + F(L('رقم التسجيل', 'Registration number'), inp('ri', '', 'inputmode="numeric" autocomplete="off" maxlength="14"')) +
    F(L('الكلية', 'College'), sel('rc', Object.keys(D.colleges).map(k => [k, col(k)]), 'eng', 'data-r="1"')) +
    F(L('الفصل', 'Class'), sel('rl', [['', L('اختر فصلك', 'Choose your class')], ...D.classes.filter(x => x.college === c).map(x => [x.letter, x.letter + (x.code && x.code !== 'EBA1204' ? ` (${x.code})` : '')]), ['?', L('فصلي غير موجود في القائمة', 'My class is not listed')]], '')) +
    B('regnext', L('متابعة', 'Continue'), '', 'go') + outB());
};

const student = () => {
  const s = D.student; if (!s) return register();
  const w = week();
  return `<section class="hero"><div class="w"><div class="top"><b dir="ltr">Calculus II Hub</b>${langB()}</div><h1>${L('فصل', 'Class')} ${esc(s.class)}، ${col(s.college)}</h1><p>${esc(s.name)}</p><div class="bar" role="img" aria-label="${weekText()}"><i style="width:${Math.max(0, Math.min(100, w / 15 * 100))}%"></i></div><div class="wk"><span>${weekText()}</span></div></div></section>
  <div class="w pg nar"><h2>${L('محاضراتي وسكشني', 'My timetable')}</h2>${D.term.ramadan ? `<p class="dim">${L('مواعيد رمضان', 'Ramadan times')}</p>` : ''}${meetRows(D.meetings)}
  <h2 style="margin-top:28px">${L('بياناتي', 'My details')}</h2><div class="box"><p>${L('رقم التسجيل', 'Registration no.')} ${lt(s.reg_no)} <span class="tag ${s.confirmed ? '' : 'y'}">${s.confirmed ? L('مؤكد', 'Confirmed') : L('مبدئي', 'Provisional')}</span></p><p class="dim">${s.confirmed ? L('تمت المراجعة مع السيستم.', 'Checked against the official list.') : L('تتم المراجعة مع السيستم في الأسبوع السادس.', 'Checked against the official list in week six.')} ${L('الفصل مقفول بعد التسجيل. لو فيه خطأ، أبلغ المعيد.', 'Your class is locked after registration. If something is wrong, tell your TA.')}</p></div>${outB()}</div>`;
};
