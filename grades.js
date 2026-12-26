/* marks: class sheets for teachers, and the coordinator's copy. The rules themselves are in rules.js */
const GC = [['w6', 'أسبوع 6', 'Week 6'], ['w7', 'أسبوع 7', 'Week 7'], ['t1', 'مجموع 6 و7', '6 + 7'], ['w11', 'أسبوع 11', 'Week 11'], ['w12', 'أسبوع 12', 'Week 12'], ['t2', 'مجموع 11 و12', '11 + 12'], ['abs_sec', 'غياب السكشن %', 'Section absence %'], ['abs_lec', 'غياب المحاضرة %', 'Lecture absence %'], ['abT', 'الغياب %', 'Absence %'], ['cw', 'أعمال السنة', 'Coursework'], ['fin', 'الفاينال', 'Final'], ['tot', 'المجموع', 'Total'], ['gr', 'التقدير', 'Grade'], ['up', 'الرأفة', 'Grace marks'], ['dif', 'فرق النسبة %', 'Difference %'], ['fix', 'تقليل الفرق', 'Close the gap']];
const cn = c => { const x = GC.find(y => y[0] === c); return x[en() ? 2 : 1] };
const E6 = Marks.COLS, secC = Marks.secCol;
let G = null;                                   // the sheet on screen, as the server sent it
const P = { who: '', key: '', m: new Map() };   // typed but not saved yet: "number|column" → text
let gTimer, gBusy = null, gBad = '';
const sheetCo = () => office();
const keyOf = (s, c) => `${s.col}:${secC(c) ? s.sec || s.cls : s.cls}:${c}`;
const isSub = k => G.state[k] === 'submitted' || G.state[k] === 'again';
const subOf = (s, c) => isSub(keyOf(s, c));
const appr = s => G.state[s.col + ':' + s.cls] === 'approved';
const ver = () => sheetCo() ? U.gv || 'co' : G.lec && G.state[G.key] === 'approved' && U.gv === 'co' ? 'co' : 'le';
const calcS = s => Marks.calc(G.rules, s, ver(), subOf);
const ownG = (s, c) => sheetCo() ? ver() === 'co' && can('gedit') && subOf(s, c) && !appr(s) : ver() === 'le' && can('grade') && !appr(s) && !subOf(s, c) && (secC(c) ? G.sec && (s.sec || s.cls) === gL() : G.lec && s.cls === gL());
const ownA = (s, c) => !sheetCo() && can('grade') && !appr(s) && (c === 'abs_sec' ? G.sec && (s.sec || s.cls) === gL() && !subOf(s, 'w11') : G.lec && s.cls === gL() && !subOf(s, 'w12'));
const gL = () => G.key.split(':')[1], gC = () => G.key.split(':')[0];
const lecOpen = s => !appr(s) && ['w7', 'w12', 'cw', 'fin'].some(c => !subOf(s, c));
const gCols = () => GC.map(x => x[0]).filter(c => sheetCo() ? !c.startsWith('abs_') && (ver() === 'co' || c !== 'fix') : G.lec ? !['dif', 'fix', ...(ver() === 'co' ? ['up'] : [])].includes(c) : secC(c) || c === 'abs_sec' || c === 'abT');
/* names: first, father and family on the sheet; the full name when two students would look the same */
const parts = n => { const o = []; String(n).trim().split(/\s+/).forEach((w, i, a) => { if (i && (/^(عبد|أبو|ابو)$/.test(a[i - 1]) || /^(الدين|الله)$/.test(w))) o[o.length - 1] += ' ' + w; else o.push(w) }); return o };
const n3 = n => { const p = parts(n); return p.length > 3 ? [p[0], p[1], p.at(-1)].join(' ') : n };
const sName = s => G.rows.some(o => o !== s && n3(o.name) === n3(s.name)) ? s.name : n3(s.name);
const lecName = k => { const c = G.classes.find(x => x.college + ':' + x.letter === k); return c?.who ? tn(c.who).replace(/^(Dr|Eng|د|م)\.\s*/, '') : L('بدون محاضر', 'No lecturer') };
const clsT = k => { const [c, l] = k.split(':'); return `${col(c)}، ${L('فصل', 'class')} ${esc(l)}` };
/* cells */
const isC = c => !E6.includes(c), GMAX = c => c === 't1' ? G.rules.max.w6 + G.rules.max.w7 : c === 't2' ? G.rules.max.w11 + G.rules.max.w12 : c === 'tot' ? 100 : G.rules.max[c];
const addT = o => Object.entries(o).map(([k, y]) => `${cn(k)} ${lt('+' + y)}`).join('، ');
const sumO = o => Marks.two(Object.values(o).reduce((a, b) => a + b, 0));
const absT = s => s.abs_sec === '' && s.abs_lec === '' ? null : Marks.two(Number(s.abs_sec) + Number(s.abs_lec));
const big = (c, q) => c === 'dif' && q.dif != null && q.dif > G.rules.gap;
const gapOf = s => Marks.gap(G.rules, s, subOf), graceOf = s => Marks.grace(G.rules, s, ver(), subOf);
const note1 = (t, n) => `<small class="o ${n ? 'n' : ''}">${t}</small>`;
const cell = (s, c, q) => {
  const x = q[c], co = ver() === 'co';
  if (c === 'gr') return x == null ? '–' : lt(x) + (q.paper ? note1(L('الورقة أقل من ', 'Paper below ') + G.rules.pmin[s.col], 1) : Marks.old(s) ? note1(L('لائحة قديمة، راجعها يدويًا', 'Old regulation, check by hand'), 1) : '');
  if (c === 'up') {
    const own = sheetCo() ? co && can('gedit') && can('mercy') && !appr(s) : can('grade') && G.lec && lecOpen(s), u = Marks.has(s.up) ? s.up : co && Marks.has(s.raf) ? s.raf : null;
    if (u) return `<b>${lt('+' + sumO(u))}</b>${note1((u === s.raf ? L('من المنسق: ', 'By coordinator: ') : '') + addT(u))}${own && !sheetCo() ? B('gun', L('تراجع', 'Undo'), s.r, 'sm') : ''}`;
    const l = graceOf(s); if (!l) return '–'; if (co && gapOf(s)?.n > 0) return note1(L('بعد تقليل الفرق', 'After closing the gap'));
    const t = `${lt('+' + l.n)} ${L('ليصل', 'to reach')} ${lt(l.to)}`; return own ? B('glift', t, s.r, 'sm') : note1(t);
  }
  if (c === 'fix') { const ch = Marks.has(s.co), ok = can('gedit') && !appr(s), l = gapOf(s); return (l ? l.n > 0 ? (ok ? B('gfix', lt('+' + l.n), s.r, 'sm') : lt('+' + l.n)) + (l.part ? note1(L('أقصى ما تسمح به 7 و12', 'Most that 7 and 12 allow')) : '') : note1(L('7 و12 مكتملتان', '7 and 12 are full')) : ch ? '' : '–') + (ch && ok ? ' ' + B('gback', L('رجوع للأصل', 'Back to original'), s.r, 'sm') : '') }
  if (c === 'abT') { const a = absT(s); return a == null ? '–' : lt(a + '%') }
  if (c.startsWith('abs_')) return s[c] === '' ? '–' : lt(s[c] + '%');
  return x == null ? '–' : c === 'dif' ? lt((x > 0 ? '+' : '') + x + '%') : lt(x);
};
const plain = (s, c) => Marks.gone(s, c, ver(), subOf) ? (c === 'cw' ? lt(0) : `<span class="dim">${L('غائب', 'Absent')}</span>`) : Marks.val(s, c, ver()) === '' ? '–' : lt(Marks.val(s, c, ver()));
const orig = (s, c) => { const o = sheetCo() && ver() === 'co' && s.co[c]; if (!o) return ''; const l = Marks.le(s, c), z = o.b !== l; return note1(L('المحاضر: ', 'Lecturer: ') + esc(l || L('فارغ', 'blank')) + (z ? L(' (تغيرت)', ' (changed)') : ''), z) };
/* what the box shows: the text waiting to be saved, or the saved value. Teachers edit the raw mark, before grace marks */
const boxV = (s, c) => { const w = P.m.get(s.r + '|' + c); return w !== undefined ? w : E6.includes(c) ? sheetCo() ? Marks.val(s, c, 'co') : s.m[c] : s[c] ?? '' };
const avg = c => { const a = G.rows.map(s => c === 'abT' ? absT(s) : c.startsWith('abs_') ? Marks.num(s[c]) : ['t1', 't2', 'tot', 'dif'].includes(c) ? calcS(s)[c] : E6.includes(c) ? Marks.num(Marks.val(s, c, ver())) : null).filter(x => typeof x === 'number'); return a.length ? lt(Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 + (c === 'dif' || c.startsWith('ab') ? '%' : '')) : '–' };
const bulk = () => {
  const st = G.rows.filter(s => s.cls === gL()), A2 = n => B('glift', L(`تطبيق الرأفة على كل المستحقين (${n})`, `Apply grace marks to all eligible (${n})`), '', 'sm');
  if (!st.length || appr(st[0])) return '';
  if (sheetCo()) { if (ver() !== 'co' || !can('gedit')) return ''; const n = st.filter(s => gapOf(s)?.n > 0).length, q = n || !can('mercy') ? 0 : st.filter(graceOf).length; return (n ? B('gfix', L(`تقليل الفرق لكل المستحقين (${n})`, `Close the gap for all eligible (${n})`), '', 'sm') : '') + (q ? A2(q) : '') }
  if (!can('grade') || !G.lec || !lecOpen(st[0])) return ''; const n = st.filter(graceOf).length; return n ? A2(n) : '';
};
const cntG = k => G.count[k] || [0, 0];
const stT = k => isSub(k) ? L('مسلّم', 'Submitted') : G.state[k] === 'reopened' ? L('أعيد فتحه', 'Reopened') : '';
const progress = () => `<details data-o="prog"${U.prog === false ? '' : ' open'}><summary><b>${L('متابعة الرصد لكل الفصول', 'Progress of all classes')}</b></summary><div><div class="scroll"><table class="gt"><thead><tr><th class="name">${L('الفصل والمحاضر', 'Class and lecturer')}</th>${E6.map(c => `<th>${cn(c)}</th>`).join('')}<th>${L('الكشف', 'Sheet')}</th></tr></thead><tbody>${G.classes.map(x => { const k = x.college + ':' + x.letter; return `<tr><td class="name">${B('gcls', `${col(x.college).split(' (')[0]} ${esc(x.letter)}`, k, 'sm')}<small>${esc(lecName(k))}</small></td>${E6.map(c => { const [a, b] = cntG(k + ':' + c); return `<td>${stT(k + ':' + c) || (a ? lt(a + '/' + b) : '–')}</td>` }).join('')}<td>${G.state[k] === 'approved' ? `<span class="tag y">${L('معتمد', 'Approved')}</span>` : E6.every(c => isSub(k + ':' + c)) ? L('جاهز لك', 'Ready for you') : '–'}</td></tr>` }).join('')}</tbody></table></div></div></details>`;
const segG = o => `<div class="seg" style="margin-bottom:12px">${o.map(([a, b]) => `<button class="${ver() === a ? 'go' : ''}" data-a="gver" data-v="${a}" aria-pressed="${ver() === a}">${b}</button>`).join('')}</div>`;
const flagT = f => FL[f] ? ` (${L(...FL[f])})` : '';
const stLine = () => gBad ? `<b class="bad">${gBad}</b>` : gBusy ? L('جار الحفظ…', 'Saving…') : P.m.size ? L('لم يحفظ بعد', 'Not saved yet') : L('كل الدرجات محفوظة.', 'All marks are saved.');
const gradesV = () => {
  if (!G) return `<p class="load">${L('جار التحميل…', 'Loading…')}</p>`;
  const co = sheetCo(); if (!G.classes.length) return empty(L('لا توجد فصول معتمدة لك بعد.', 'You have no approved classes yet.'));
  const cs = gCols(), k = G.key, ap = G.state[k] === 'approved', mine = co || !can('grade') || ver() === 'co' ? [] : E6.filter(c => cs.includes(c) && (secC(c) ? G.sec : G.lec));
  const inG = (s, c, x = '') => `<input id="g_${s.r}_${c}" data-g="${c}" data-r2="${s.r}" value="${esc(boxV(s, c))}" autocomplete="off" aria-label="${cn2(c)}، ${esc(sName(s))}" ${x}>`;
  return H2(co ? L('الدرجات', 'Grades') : L('كشوف الفصول', 'Class sheets'), L('الدرجات هنا للمدرسين والمنسق فقط، ولا تظهر للطلبة.', 'Marks here are for staff only. Students never see them.')) + (co ? progress() : '') +
    `<div class="nar" id="gsec" style="margin-top:18px">${F(L('الفصل', 'Class'), sel('gcl', G.classes.map(x => [x.college + ':' + x.letter, `${col(x.college)}، ${L('فصل', 'class')} ${x.letter}`]), k, 'data-r="gc"'))}</div>` +
    (co ? `<p style="margin-bottom:12px">${L('المحاضر:', 'Lecturer:')} <b>${esc(lecName(k))}</b></p>` : D.mine.filter(m => m.college === gC() && m.classes.split('+').includes(gL())).sort((a, b) => a.day - b.day).map(m => `<p style="margin-bottom:8px"><b>${mt(m.type)}:</b> ${DAYN(m.day)}، ${tm(m.slot)} (${L('فترة', 'periods')} ${lt(`${m.slot * 2 + 1}-${m.slot * 2 + 2}`)})، ${L('قاعة', 'room')} <bdi>${esc(m.room || L('تحدد لاحقًا', 'TBA'))}</bdi></p>`).join('')) +
    (co ? segG([['co', L('نسخة المنسق', 'Coordinator copy')], ['le', L('نسخة المحاضر (للاطلاع)', 'Lecturer copy (read only)')]]) : G.lec && ap ? segG([['le', L('نسختي', 'My copy')], ['co', L('النسخة المعتمدة', 'Approved copy')]]) : '') +
    (ap && (co || G.lec) ? `<p class="box"><b>${L('كشف معتمد من المنسق.', 'Approved by the coordinator.')}</b> ${co ? L('ألغِ الاعتماد لتعديل الدرجات.', 'Cancel the approval to edit marks.') : L('ارفع «النسخة المعتمدة» على بورتال الدرجات.', 'Upload the “Approved copy” to the grades portal.')}</p>` : '') +
    mine.filter(c => G.state[k + ':' + c] === 'reopened').map(c => `<p class="box"><b>${L(`أعاد المنسق فتح ${cn(c)}.`, `The coordinator reopened ${cn(c)}.`)}</b> ${L('عدّل الدرجات المطلوبة ثم سلّم من جديد.', 'Make the changes, then submit it again.')}</p>`).join('') +
    `<div class="scroll" id="gscr"><table class="gt" id="gt"><thead><tr><th class="name">${L('الطالب', 'Student')}</th>${cs.map(c => `<th>${cn(c)}${E6.includes(c) || ['t1', 't2', 'tot'].includes(c) ? `<br>${L('من', 'out of')} ${GMAX(c)}` : ''}${E6.includes(c) ? `<br>${stT(k + ':' + c) || L('لم يسلّم بعد', 'Not submitted yet')}` : ''}</th>`).join('')}<th>${L('ملاحظات', 'Notes')}</th></tr></thead><tbody>${G.rows.map(s => { const q = calcS(s); return `<tr><td class="name">${esc(sName(s))}<small>${lt(s.r)}${s.sec ? ` ${mt('sec')} ${esc(s.sec)}` : ''}${flagT(s.flag)}</small></td>${cs.map(c => c.startsWith('abs_') && ownA(s, c) ? `<td>${inG(s, c, 'inputmode="decimal"')}</td>` : isC(c) ? `<td class="c ${big(c, q) ? 'hi' : ''}" id="c_${s.r}_${c}">${cell(s, c, q)}</td>` : ownG(s, c) ? `<td>${inG(s, c, c === 'fin' ? '' : 'inputmode="decimal"')}<span id="o_${s.r}_${c}">${orig(s, c)}</span></td>` : `<td id="c_${s.r}_${c}">${plain(s, c)}</td>`).join('')}<td>${can(co ? 'gedit' : 'grade') ? inG(s, 'note', 'class="nt" maxlength="200" dir="auto"') : esc(s.note)}</td></tr>` }).join('') || `<tr><td colspan="${cs.length + 2}">${L('لا يوجد طلاب في هذا الفصل.', 'No students in this class.')}</td></tr>`}</tbody><tfoot><tr><td class="name">${L('المتوسط', 'Average')}</td>${cs.map(c => `<td id="a_${c}">${avg(c)}</td>`).join('')}<td></td></tr></tfoot></table></div>
    <p class="dim" id="gst" role="status">${stLine()}</p><div class="bt" id="bulk">${bulk()}</div>
    <div class="bt">${mine.map(c => { const y = k + ':' + c; if (isSub(y)) return `<span class="tag" style="align-self:center">${cn(c)}: ${L('مسلّم', 'submitted')}</span>`; const n = U.sure.startsWith('g' + y + '|') ? U.sure.split('|')[1] : ''; return B('gsub', n ? c === 'cw' ? L(`${n} خانة فارغة = صفر. اضغط للتأكيد`, `${n} blank = 0. Tap to confirm`) : L(`${n} خانة فارغة = غائب. اضغط للتأكيد`, `${n} blank = absent. Tap to confirm`) : L(`تسليم ${cn(c)}`, `Submit ${cn(c)}`), c, 'go sm') }).join('')}${co && can('gedit') && ver() === 'co' ? B('gappr', ap ? L('إلغاء الاعتماد', 'Cancel approval') : L('اعتماد الكشف وإظهاره للمحاضر', 'Approve and show to the lecturer'), ap ? '' : 'on', ap ? 'sm' : 'sm go') : ''}${B('gcopy', L('نسخ الجدول إلى Excel', 'Copy table for Excel'), '', 'sm')}</div>
    ${co && can('gedit') ? `<h3 style="margin-top:26px">${L('إعادة فتح عمود لصاحبه', 'Reopen a column for its teacher')}</h3><p class="dim">${L('لطالب امتحن بعد التسليم. 6 و11 يرجعان للمعيد، والباقي للمحاضر، ثم يسلّم من جديد.', 'For a student who sat the exam after submission. 6 and 11 go back to the TA, the rest to the lecturer, who submits again.')}</p><div class="bt">${E6.map(c => { const y = k + ':' + c; return B('gopen', cn(c) + (isSub(y) ? '' : G.state[y] === 'reopened' ? L(' (مفتوح)', ' (open)') : L(' (لم يسلّم بعد)', ' (not submitted yet)')), c, 'sm', isSub(y) && !ap ? '' : 'disabled') }).join('')}</div>` : ''}
    ${!ap && can(co ? 'stu' : 'grade') ? `<details data-o="gadd"${U.open === 'gadd' ? ' open' : ''} style="margin-top:20px"><summary><b>${L('إضافة طالب غير مسجل على المنصة', 'Add a student who is not on the hub')}</b></summary><div class="nar">${F(L('الاسم الرباعي', 'Full name (four names)'), inp('gan', '', 'dir="auto" maxlength="90"'))}${F(L('رقم التسجيل', 'Registration number'), inp('gai', '', 'inputmode="numeric"'))}${B('gadd', L('إضافة للفصل', 'Add to class'), '', 'sm')}</div></details>` : ''}
    ${co && can('gedit') ? `<details data-o="glog"${U.open === 'glog' ? ' open' : ''}><summary><b>${L('سجل تعديلات الدرجات', 'Marks log')}</b></summary><div>${U.glog ? U.glog.map(l => `<div class="row"><span>${esc(en() ? l.en : l.ar)}</span><span class="dim">${lt(l.by)}، ${lt(l.at)}</span></div>`).join('') || empty(L('لا يوجد شيء بعد.', 'Nothing yet.')) : B('glog', L('عرض آخر 200 تعديل', 'Show the last 200 changes'), '', 'sm')}</div></details>` : ''}` +
    guide(co ? [['ابدأ عندما يظهر «جاهز لك» أمام الفصل، أي أن كل الأعمدة سلمت.', 'Start when a class shows “Ready for you”: every column has been submitted.'], ['تعديلاتك في «نسخة المنسق» فقط. نسخة المحاضر لا تتغير أبدًا.', 'Your edits stay in the “Coordinator copy”. The lecturer copy never changes.'], ['اللون الأحمر: الفاينال أعلى من الدرجات الفصلية بأكثر من الحد المسموح. «تقليل الفرق» يزود 12 ثم 7.', 'Red means the final is ahead of the term marks by more than the allowed gap. “Close the gap” adds to week 12, then week 7.'], ['تقليل الفرق رأفة إضافية من المنسق. يمكن أن يأخذ الطالب نفسه معها رأفة اللائحة، وتحسب بعد تقليل الفرق.', 'Closing the gap is extra grace from the coordinator. The same student can also get the regular grace marks, worked out after the gap is closed.'], ['امسح خانة عدلتها لترجع لدرجة المحاضر.', 'Clear a box you changed to go back to the lecturer’s mark.'], ['الاعتماد يقفل الكشف ويظهر النسخة النهائية للمحاضر.', 'Approving locks the sheet and shows the final copy to the lecturer.']]
      : G.lec ? [['اكتب درجات 7 و12 وأعمال السنة والفاينال. اترك خانة الغائب فارغة، واكتب I في الفاينال لحالات Incomplete.', 'Enter weeks 7 and 12, coursework and the final. Leave the box blank if absent, and type I in the final for Incomplete.'], ['درجات 6 و11 يكتبها المعيد، وتظهر لك بعد أن يسلّمها.', 'Weeks 6 and 11 are entered by the TA and appear here once the TA submits them.'], ['الغياب للاسترشاد به في درجات أعمال السنة فقط.', 'Absence is only a hint when you decide coursework marks.'], ['الرأفة: يظهر زر عندما يقترب الطالب من التقدير التالي حسب لائحة كليته. تضاف إلى أعمال السنة، ثم 12، ثم 7. استخدمها قبل تسليم آخر عمود.', 'Grace marks: a button appears when a student is close to the next grade under their own college’s rules. They go to coursework, then week 12, then week 7. Use them before you submit your last column.'], ['بعد «تسليم» يقفل العمود. وعندما يعتمد المنسق الكشف تظهر «النسخة المعتمدة»، وهي التي ترفعها على البورتال.', '“Submit” locks the column. When the coordinator approves the sheet, an “Approved copy” appears. That is the one to upload to the portal.']]
      : [['اكتب درجات أسبوع 6 و11 لسكشنك. اترك خانة الغائب فارغة.', 'Enter week 6 and week 11 marks for your section. Leave the box blank if the student was absent.'], ['غياب السكشن: النسبة من بداية الترم حتى الآن. حدّثها كلما سلمت درجات.', 'Section absence: the percentage since the start of term. Update it each time you submit marks.'], ['يمكنك نسخ عمود من Excel ولصقه في أول خانة. تأكد أن ترتيب الأسماء واحد.', 'You can copy a column from Excel and paste it in the first box. Check that the names are in the same order.'], ['درجاتك لا يراها المحاضر أو المنسق إلا بعد «تسليم». وقتها يقفل العمود. للتعديل اطلب من المنسق إعادة فتحه.', 'The lecturer and coordinator do not see your marks here until you press “Submit”. Then the column is locked. To change it, ask the coordinator to reopen it.']]) + (co ? '' : tip('gr'));
};
const cn2 = c => c === 'note' ? L('ملاحظات', 'Notes') : cn(c);
/* repaint numbers without touching the box being typed in */
const paintG = () => {
  if (!$('gt')) return; const cs = gCols();
  G.rows.forEach(s => { const q = calcS(s); cs.forEach(c => { const e = $(`c_${s.r}_${c}`); if (e) { e.innerHTML = X(isC(c) ? cell(s, c, q) : plain(s, c)); if (isC(c)) e.classList.toggle('hi', big(c, q)) } const o = $(`o_${s.r}_${c}`); if (o) o.innerHTML = X(orig(s, c)) }); [...cs, 'note'].forEach(c => { const i = $(`g_${s.r}_${c}`); if (i && i !== document.activeElement) i.value = boxV(s, c) }) });
  cs.forEach(c => { const a = $('a_' + c); if (a) a.innerHTML = X(avg(c)) }); $('bulk').innerHTML = X(bulk()); lineG();
};
const lineG = () => { const e = $('gst'); if (e) e.innerHTML = X(stLine()) };
const gotG = r => { G = r.marks; D.gstate = G.state; if (r.count) D.count = r.count };
/* put a typed mark on the screen's own copy at once, so totals follow; the server's answer replaces it a moment later */
const putG = (s, c, text) => {
  const p = Marks.read(G.rules, c, text); if (p.err) return errT({ code: p.err, info: p.info });
  if (sheetCo() && E6.includes(c)) { const l = Marks.le(s, c); if (Marks.val(s, c, 'co') === p.v) return ''; if (p.v === '' || p.v === l) delete s.co[c]; else s.co[c] = { v: p.v, b: l } }
  else if (E6.includes(c)) { if (s.m[c] === p.v) return ''; s.m[c] = p.v; if (Marks.has(s.up)) { s.up = {}; toast(L('تغيرت الدرجة، فأُلغيت الرأفة لهذا الطالب. راجعها من جديد.', 'The mark changed, so this student’s grace marks were removed. Please check them again.')) } }
  else { if (s[c] === p.v) return ''; s[c] = p.v }
  P.who = D.email; P.key = G.key; P.m.set(s.r + '|' + c, p.v); gBad = ''; clearTimeout(gTimer); gTimer = setTimeout(() => flushG().catch(() => { }), 1500); return '';
};
/* saving runs in the background, one request at a time. A failed connection keeps everything and tries again */
const flushG = async () => {
  clearTimeout(gTimer); while (gBusy) await gBusy.catch(() => { }); if (!P.m.size) return;
  const key = P.key, sent = new Map([...P.m].slice(0, 400)), who = P.who;
  gBusy = api('saveMarks', { key, list: [...sent].map(([k, v]) => { const [r, c] = k.split('|'); return { r, c, v } }) }); lineG();
  try {
    const r = await gBusy; gBad = ''; sent.forEach((v, k) => { if (P.m.get(k) === v) P.m.delete(k) });
    if (G && G.key === key && D && D.email === who) { gotG(r); P.m.forEach((v, k) => { const [n, c] = k.split('|'), s = G.rows.find(x => x.r === n); if (s && !sheetCo()) { if (E6.includes(c)) s.m[c] = v; else s[c] = v } else if (s && E6.includes(c)) s.co[c] = { v, b: Marks.le(s, c) } }) }
  } catch (x) {
    gBad = errT(x);
    if (['net', 'busy', 'server'].includes(x.code)) { gBad += ' ' + L('سنحاول مرة أخرى تلقائيًا. لا تغلق الصفحة.', 'Trying again automatically. Keep this page open.'); gTimer = setTimeout(() => flushG().catch(() => { }), 8000) }
    else if (['login', 'suspended'].includes(x.code)) failed(x);
    else { P.m.clear(); toast(errT(x)); gBusy = null; if (D && U.tab === 'gr') { gotG(await api('marks', { key })); gBad = ''; draw() } }
    throw x;
  } finally { gBusy = null; paintG() }
  if (P.m.size) return flushG();
};
const loadG = async key => { const r = await api('marks', { key: key || '' }); if (P.who !== D.email) P.m.clear(); gotG(r); if (P.m.size && P.key !== G.key) await flushG().catch(() => { }); U.glog = null };
const copyG = () => {
  const cs = gCols().filter(c => c !== 'fix'), T = [[L('رقم التسجيل', 'Registration no.'), L('الاسم', 'Name'), ...cs.map(cn), L('ملاحظات', 'Notes')], ...G.rows.map(s => { const q = calcS(s); return [s.r, s.name, ...cs.map(c => (c === 'up' ? sumO(Marks.has(s.up) ? s.up : ver() === 'co' ? s.raf : {}) : c === 'abT' ? absT(s) : c.startsWith('abs_') ? s[c] : isC(c) ? q[c] : Marks.gone(s, c, ver(), subOf) ? 0 : Marks.val(s, c, ver())) ?? ''), s.note] })];
  return T.map(r => r.map(x => { x = String(x).replace(/\s+/g, ' '); return /^[=+@]/.test(x) || /^-\D/.test(x) ? "'" + x : x }).join('\t')).join('\n');
};
/* late columns: weeks 6 and 7 from week 8, 11 and 12 from week 13 */
const lateMarks = ms => { const out = {}; ms.forEach(m => m.classes.split('+').forEach(l => (m.type === 'sec' ? [['w6', 8], ['w11', 13]] : [['w7', 8], ['w12', 13]]).forEach(([c, w]) => { const k = `${m.college}:${l}`, t = D.gstate?.[k + ':' + c]; if (week() >= w && week() < 20 && D.count[k] && (!t || t === 'reopened')) out[k + ':' + c] = { k, c, who: m.teacher } }))); return Object.values(out) };
const openedMine = () => D.mine.flatMap(m => m.classes.split('+').flatMap(l => (m.type === 'sec' ? ['w6', 'w11'] : ['w7', 'w12', 'cw', 'fin']).map(c => ({ k: m.college + ':' + l, c })))).filter((x, i, a) => D.gstate?.[x.k + ':' + x.c] === 'reopened' && a.findIndex(y => y.k === x.k && y.c === x.c) === i);
const marksTodo = () => {
  if (!D.gstate) return '';
  const a = openedMine().map(x => L('أعاد المنسق فتح ', 'The coordinator reopened ') + cn(x.c) + '، ' + clsT(x.k)), b = lateMarks(D.mine).filter(x => D.gstate[x.k + ':' + x.c] !== 'reopened').map(x => L('درجات لم تسلّم: ', 'Marks not submitted: ') + cn(x.c) + '، ' + clsT(x.k));
  return a.length + b.length ? `<div class="box"><b>${L('مطلوب منك', 'Waiting for you')}</b>${[...a, ...b].map(x => `<p>${x}</p>`).join('')}<div class="bt">${B('tab', L('فتح الكشوف', 'Open class sheets'), 'gr', 'sm')}</div></div>` : '';
};
const marksDash = () => {
  const st = D.gstate || {}, again = Object.keys(st).filter(k => st[k] === 'again'), ready = [...new Set(Object.keys(st).map(k => k.split(':').slice(0, 2).join(':')))].filter(k => st[k] !== 'approved' && E6.every(c => ['submitted', 'again'].includes(st[k + ':' + c]))), nw = w => D.exams.filter(x => !x.ok && x.week >= w), late = D.gstate ? lateMarks(D.meetings.filter(m => m.approved === 'yes')) : [], pend = nw(week());
  return (again.length || ready.length ? `<h3 style="margin:22px 0 8px">${L('الدرجات', 'Marks')}</h3>` + again.map(k => { const p = k.split(':'); return `<div class="row"><b>${L('أعيد التسليم: ', 'Resubmitted: ')}${cn(p[2])}، ${clsT(p.slice(0, 2).join(':'))}</b></div>` }).join('') + ready.map(k => `<div class="row"><b>${L('جاهز لاعتمادك: ', 'Ready for your approval: ')}${clsT(k)}</b></div>`).join('') : '') +
    (late.length || pend.length ? `<h3 style="margin:22px 0 8px">${L('رسالة جاهزة لجروب المدرسين', 'Ready message for the staff group')}</h3><pre class="box" id="wam">${esc(staffMsg(late, pend))}</pre>${B('wacopy', L('نسخ الرسالة', 'Copy message'), '', 'sm')}` : '');
};
const staffMsg = (late, pend) => { const by = {}, un2 = t => { const e = document.createElement('i'); e.innerHTML = X(t); return e.textContent }; pend.forEach(x => (by[x.meetings[0].teacher] ??= []).push(L('موعد امتحان ', 'exam date, ') + un2(audT('g:' + x.group)) + L(' (أسبوع ', ' (week ') + x.week + ')')); late.forEach(x => (by[x.who] ??= []).push(L('تسليم ', 'submit ') + cn(x.c) + un2('، ' + clsT(x.k)))); return L('السادة الزملاء، برجاء استكمال الآتي على Calculus II Hub:', 'Dear colleagues, please complete the following on Calculus II Hub:') + '\n' + Object.entries(by).map(([w, x]) => `- ${tn(w)}: ${x.join('; ')}`).join('\n') };
/* the rules, in Settings */
const rulesV = () => {
  const R = D.rules; if (!R) return ''; const n = (id, z) => inp(id, z, 'inputmode="decimal" dir="ltr" maxlength="6"');
  return `<h2 style="margin-top:34px">${L('توزيع الدرجات', 'Mark distribution')}</h2><div class="two">${E6.map(c => F(cn(c), n('r_m' + c, R.max[c]))).join('')}${F(L('الفرق المسموح لصالح الفاينال %', 'Allowed gap in favour of the final %'), n('r_gap', R.gap))}${F(L('الرأفة: أقصى زيادة للتقدير التالي', 'Grace marks: most to reach the next grade'), n('r_lift', R.lift))}${F(L('الرأفة: أقصى زيادة إلى A+', 'Grace marks: most to reach A+'), n('r_l97', R.lift97))}</div><h3 style="margin:20px 0 6px">${L('لائحة كل كلية', 'Grading rules by college')}</h3>${Object.keys(D.colleges).map(c => `<details data-o="r${c}"${U.open === 'r' + c ? ' open' : ''}><summary><b>${col(c)}</b>: ${L(`النجاح من ${R.scale[c].at(-1)[0]}، والورقة من ${R.pmin[c]}`, `pass from ${R.scale[c].at(-1)[0]}، paper from ${R.pmin[c]}`)}</summary><div><div class="two">${F(L('أقل درجة نجاح في الورقة', 'Lowest passing mark in the paper'), n('r_p' + c, R.pmin[c]))}${F(L('أقصى رأفة للوصول إلى النجاح', 'Most grace marks to reach a pass'), n('r_f' + c, R.plift[c]))}</div><div class="nums">${R.scale[c].map(([x, g], i) => F(`${lt(g)} ${L('من', 'from')}`, n(`r_s${c}${i}`, x))).join('')}</div></div></details>`).join('')}<div class="bt">${B('rsave', L('حفظ توزيع الدرجات واللائحة', 'Save marks and grading rules'), '', 'go')}</div>`;
};
const rulesQ = () => { const R = D.rules, by = f => Object.fromEntries(Object.keys(D.colleges).map(c => [c, f(c)])); return { max: Object.fromEntries(E6.map(c => [c, v('r_m' + c, R.max[c])])), gap: v('r_gap', R.gap), lift: v('r_lift', R.lift), lift97: v('r_l97', R.lift97), pmin: by(c => v('r_p' + c, R.pmin[c])), plift: by(c => v('r_f' + c, R.plift[c])), scale: by(c => R.scale[c].map((x, i) => v(`r_s${c}${i}`, x[0]))) } };
