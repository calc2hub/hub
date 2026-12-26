/* a small box in the browser that both the page and the notification worker can open */
const box = (mode, run) => new Promise((ok, no) => { const o = indexedDB.open('hub', 1); o.onupgradeneeded = () => o.result.createObjectStore('kv'); o.onerror = () => no(o.error); o.onsuccess = () => { const t = o.result.transaction('kv', mode), r = run(t.objectStore('kv')); t.oncomplete = () => { ok(r.result); o.result.close() }; t.onerror = () => no(t.error) } });
const kv = { get: k => box('readonly', s => s.get(k)), set: (k, v) => box('readwrite', s => s.put(v, k)) };
