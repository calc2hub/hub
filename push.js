/* turning notifications on and off for this phone or computer */
const push = {
  can: () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
  iphone: () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  installed: () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  on: () => push.can() && Notification.permission === 'granted' && !!store.get('ep'),
  key: s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)),
  remember: () => kv.set('me', { token, lang }).catch(() => { }),
  async start(ask) {
    if (!D.push || !push.can()) return false;
    if (Notification.permission !== 'granted' && !(ask && await Notification.requestPermission() === 'granted')) return false;
    await push.remember(); await navigator.serviceWorker.register('sw.js'); const reg = await navigator.serviceWorker.ready;
    let s = await reg.pushManager.getSubscription();
    if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: push.key(D.push) });
    if (store.get('ep') !== s.endpoint + D.email) { await api('device', { endpoint: s.endpoint }); store.set('ep', s.endpoint + D.email) }
    return true;
  },
  async stop() {
    store.set('ep', null); kv.set('me', null).catch(() => { });
    try { const s = await (await navigator.serviceWorker?.getRegistration())?.pushManager.getSubscription(); if (s) { await api('device', { endpoint: s.endpoint, remove: true }).catch(() => { }); await s.unsubscribe() } } catch { }
  },
  card() {
    if (!D.push || push.on() || store.get('nopush')) return '';
    const later = B('nopush', L('لاحقًا', 'Later'), '', 'sm');
    if (push.can()) return Notification.permission === 'denied' ? `<div class="box"><b>${L('الإشعارات مقفولة', 'Notifications are blocked')}</b><p>${L('اسمح بها من إعدادات المتصفح لهذا الموقع.', 'Allow them for this site in your browser settings.')}</p><div class="bt">${later}</div></div>` : `<div class="box"><b>${L('فعّل الإشعارات', 'Turn on notifications')}</b><p>${['ta', 'le'].includes(D.role) ? L('لتعرف فورًا عندما يُفتح عمود درجات لك أو يُسحب منك. بدونها يصلك إيميل.', 'Know at once when a marks column is reopened for you or taken back. Without them you get an email.') : L('لتصلك الإلغاءات ومواعيد الامتحانات فورًا.', 'Get cancellations and exam dates at once.')}</p><div class="bt">${B('push', L('تفعيل', 'Turn on'), '', 'go sm')}${later}</div></div>`;
    return push.iphone() && !push.installed() ? `<div class="box"><b>${L('الإشعارات على iPhone', 'Notifications on iPhone')}</b><p>${L('من Safari اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية». افتح التطبيق من هناك وادخل، ثم فعّل الإشعارات.', 'In Safari press Share, then “Add to Home Screen”. Open the app from there, sign in, and turn on notifications.')}</p><div class="bt">${later}</div></div>` : '';
  },
};
