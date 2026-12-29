/* Runs in the background. A notification arrives empty; this asks the server what is new and shows it. */
self.window = self;
importScripts('config.js', 'idb.js');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil((async () => {
  const me = await kv.get('me').catch(() => null) || {}, en = me.lang !== 'ar';
  let n = { id: 'new', text: en ? 'There is something new. Tap to read it.' : 'يوجد جديد. اضغط لقراءته.' };
  if (me.token) try {
    await new Promise(r => setTimeout(r, Math.random() * 4000)); // phones do not all ask in the same second
    const c = new AbortController(); setTimeout(() => c.abort(), 12000);
    const r = await (await fetch(HUB_API, { method: 'POST', body: JSON.stringify({ a: 'news', t: me.token }), signal: c.signal })).json();
    if (r.ok && r.data.id) n = { id: r.data.id, text: (r.data.urgent ? (en ? 'Urgent: ' : 'عاجل: ') : '') + (en ? r.data.en : r.data.ar) };
  } catch { }
  return self.registration.showNotification('Calculus II Hub', { body: n.text, tag: n.id, renotify: true, icon: 'icon-192.png', dir: 'auto' });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus().then(w => w.postMessage('refresh')) : self.clients.openWindow('./'))) });
