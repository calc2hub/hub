/* undo after a delete, light or dark, and the short tour on the first visit */

/* A deleted thing leaves the screen at once, but the server is told only when the time for Undo is over, when anything else
   is sent, or when the page is left. So Undo never has to rebuild a record, and no delete is lost or done out of order. */
let UN = null, unP = null;
const drop = o => {
  const go = () => { o.back = o.hide(); UN = o; o.timer = setTimeout(sendUn, 7000); draw(); toast(o.text || L('تم الحذف.', 'Deleted.'), B('undo', L('تراجع', 'Undo'), '', 'sm')) };
  const p = sendUn(); return p ? p.then(go) : go();
};
/* gives back a promise only when there is something to wait for */
const sendUn = leaving => {
  const o = UN; if (!o) return unP; UN = null; clearTimeout(o.timer); toastOff(); if (!o.a) return unP;
  const p = ask(o.a, o.q, leaving === true).then(r => { if (D && o.done) o.done(r) }).catch(x => { if (!D) return; o.back(); draw(); failed(x.code ? x : { code: 'server' }) }).finally(() => { if (unP === p) unP = null });
  return unP = p;
};
/* takes one item out of a list of D, and knows how to put it back in its place */
const cutD = (k, f) => () => { const i = D[k].findIndex(f), x = D[k][i]; D[k] = D[k].filter(y => y !== x); return () => { if (i >= 0 && !D[k].some(f)) D[k] = [...D[k].slice(0, i), x, ...D[k].slice(i)] } };
document.addEventListener('visibilitychange', () => { if (document.hidden) sendUn(true) });
addEventListener('pagehide', () => sendUn(true));

/* light, dark, or as the device is set */
const THM = () => [['', L('تلقائي', 'Auto')], ['light', L('فاتح', 'Light')], ['dark', L('داكن', 'Dark')]];
const themeB = () => { const c = store.get('theme') || ''; return `<span class="thm" role="group" aria-label="${L('شكل الموقع', 'Appearance')}">${THM().map(([k, t]) => `<button data-a="theme" data-v="${k}" class="sm" aria-pressed="${c === k}">${t}</button>`).join('')}</span>` };

/* the tour: three cards, each pointing at the real button. Remembered on this device, for each kind of account */
let TR = null;
const at = v => [...document.querySelectorAll(v)].find(e => e.getClientRects().length && e.offsetWidth);
const TOUR = () => D.role === 'student' ? [
  [L('كل ما يخصك في الرئيسية', 'Home has what you need'), L('موعد محاضرتك أو سكشنك القادم، وأقرب امتحان، وآخر الإعلانات.', 'Your next lecture or section, your next exam, and the latest news.'), '[data-a=page][data-v=home]'],
  [L('الجرس يخبرك بالجديد', 'The bell tells you what is new'), L('أي إعلان أو تغيير في امتحان يظهر هنا. فعّل الإشعارات ليصلك حتى والموقع مغلق.', 'Every announcement and exam change appears here. Turn on notifications to get them even when the site is closed.'), '#bell'],
  D.asks && Object.values(D.asks.on).some(Boolean) ? [L('طلباتك من هنا', 'Send requests here'), L('عذر عن امتحان أو مراجعة درجة أو تصحيح بيانات، وتتابع الرد في نفس الصفحة.', 'An exam excuse, a mark review or a correction. The answer appears on the same page.'), '[data-a=page][data-v=ask]'] : [L('مواعيد امتحاناتك', 'Your exam dates'), L('كل امتحان بموعده وقاعته ومنهجه، ويمكنك إضافته إلى تقويمك.', 'Every exam with its date, room and topics. You can add it to your calendar.'), '[data-a=page][data-v=ex]']
] : D.role === 'co' ? [
  [L('ابدأ من المتابعة', 'Start from Overview'), L('ما ينتظرك اليوم في قائمة واحدة، وأمام كل بند زر يفتح صفحته.', 'What waits for you today, in one list. Each line has a button that opens its page.'), '[data-a=tab][data-v=dash]'],
  [L('ابحث عن أي طالب', 'Find any student'), L('اكتب جزءًا من الاسم أو الرقم لترى درجاته وطلباته ومواعيده في صفحة واحدة.', 'Type part of a name or number to see marks, requests and times on one page.'), '#srch'],
  [L('انشر للطلبة', 'Post to students'), L('إعلان أو ملف أو إلغاء موعد، مع معاينة قبل الإرسال.', 'An announcement, a file or a cancelled class, with a preview before it is sent.'), '[data-a=tab][data-v=pub]']
] : [
  D.role === 'as' ? [L('كل صفحاتك في القائمة', 'Your pages are in the menu'), L('تظهر لك الصفحات التي أعطاك المنسق صلاحيتها.', 'You see the pages the coordinator gave you access to.'), '.side [data-a=tab], .low [data-a=tab]'] : [L('ابدأ من الرئيسية', 'Start from Home'), L('موعدك القادم، والمطلوب منك، وتعليمات المنسق.', 'Your next class, what you need to do, and the coordinator’s instructions.'), '[data-a=tab][data-v=home]'],
  can('pub') || can('file') ? [L('انشر لطلبتك', 'Post to your students'), L('ألغِ موعدًا أو أضف ملفًا أو إعلانًا، ويصل لطلبتك مباشرة.', 'Cancel a class, or add a file or an announcement. Your students get it directly.'), '[data-a=tab][data-v=pub]'] : 0,
  D.role !== 'as' && can('grade') ? [L('الدرجات', 'Marks'), L('اكتب الدرجات وتُحفظ وحدها، ثم سلّم العمود عندما تنتهي.', 'Type the marks and they save by themselves. Submit a column when it is finished.'), '[data-a=tab][data-v=gr]'] : 0,
  [L('الجرس يخبرك بالجديد', 'The bell tells you what is new'), L('طلبات الطلبة وتنبيهات المنسق تظهر هنا.', 'Student requests and messages from the coordinator appear here.'), '#bell']
].filter(Boolean).slice(0, 3);
const tourKey = () => 'tour_' + (D.role === 'student' ? 'student' : D.role === 'co' ? 'co' : 'staff');
const tourDraw = () => {
  const e = $('tour'); if (!e || TR == null || !D) return; const l = TOUR(), x = l[TR], t = at(x[2]), r = t?.getBoundingClientRect(), seen = r && r.bottom > 0 && r.top < innerHeight, low = seen && r.top > innerHeight / 2, side = seen && innerWidth >= 960 && r.width < 260 && (r.right < 260 || r.left > innerWidth - 260);
  e.innerHTML = X(`${seen ? `<i class="ring" style="left:${r.left - 5}px;top:${r.top - 5}px;width:${r.width + 10}px;height:${r.height + 10}px"></i>` : '<i class="ring no"></i>'}<div class="tc" style="${side ? `top:${Math.min(r.top, innerHeight - 270)}px;${r.right < 260 ? 'left:272px;right:auto' : 'right:272px;left:auto'};width:380px;margin:0` : low ? `bottom:${innerHeight - r.top + 18}px` : seen ? `top:${r.bottom + 18}px` : 'top:30%'}"><span class="dim">${L(`${TR + 1} من ${l.length}`, `${TR + 1} of ${l.length}`)}</span><h2 id="trh">${x[0]}</h2><p>${x[1]}</p><div class="bt">${B('tnext', TR < l.length - 1 ? L('التالي', 'Next') : L('ابدأ', 'Start'), '', 'go', 'id="tnx"')}${TR < l.length - 1 ? B('tend', L('تخطي', 'Skip'), '', '') : ''}</div></div>`);
  $('tnx').focus();
};
const tourOn = () => {
  if ($('tour') || !D) return; TR = 0; scrollTo(0, 0); const e = document.createElement('dialog'); e.id = 'tour'; e.setAttribute('aria-labelledby', 'trh'); document.body.append(e);
  e.addEventListener('close', () => { e.remove(); TR = null; if (D) store.set(tourKey(), '1') }); e.showModal(); tourDraw();
};
/* only on the first page, and only once somebody is really in */
const tourMay = () => { if (D && !store.get(tourKey()) && (D.role === 'student' ? D.student && U.page === 'home' : D.role === 'as' || ['', 'home', 'dash'].includes(U.tab))) tourOn() };
addEventListener('resize', tourDraw);

const askPol = {
  undo() { const o = UN; if (!o) return; UN = null; clearTimeout(o.timer); o.back(); draw(); toast(L('تم التراجع، ولم يُحذف شيء.', 'Undone. Nothing was deleted.')) },
  theme(k) { store.set('theme', k || null); themeIn(); draw() },
  tour() { if (D.role === 'student') { if (U.page !== 'home') { U.page = 'home'; draw(1) } } else { U.tab = ''; draw(1) } tourOn() },
  tnext() { if (TR < TOUR().length - 1) { TR++; tourDraw() } else $('tour').close() },
  tend() { $('tour').close() }
};
