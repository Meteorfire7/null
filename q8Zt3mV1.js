const C = 'n';
const S = self.registration.scope;
const M = /<meta name="b" content="([A-Za-z0-9_-]{64})\.(\d+)">/;
const R = /^[A-Za-z0-9_-]{64}$/;
let busy = null;
let last = 0;
const sync = async () => {
  const c = await caches.open(C);
  const r = await fetch(S, { cache: 'reload' });
  if (!r.ok) throw 0;
  const t = await r.clone().text();
  const m = M.exec(t);
  if (!m) throw 0;
  const old = await c.match(S, { ignoreSearch: true });
  if (old && (await old.text()) === t) return false;
  const bu = S + m[1];
  if (!(await c.match(bu))) {
    const b = await fetch(bu);
    if (!b.ok) throw 0;
    await c.put(bu, b);
    const v = await c.match(bu);
    if ((await v.arrayBuffer()).byteLength !== +m[2]) {
      await c.delete(bu);
      throw 0;
    }
  }
  await c.put(S, r);
  for (const k of await c.keys()) if (k.url !== S && k.url !== bu) await c.delete(k);
  return !!old;
};
const tell = async () => {
  for (const w of await self.clients.matchAll({ type: 'window' })) w.postMessage('nuovo');
};
const check = () => {
  if (busy || Date.now() - last < 1e4) return busy || Promise.resolve();
  busy = sync()
    .then((n) => { last = Date.now(); return n && tell(); })
    .catch(() => {})
    .then(() => { busy = null; });
  return busy;
};
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(sync().catch(() => {}));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', (e) => {
  const q = e.request;
  if (q.method !== 'GET' || !q.url.startsWith(S)) return;
  if (q.mode === 'navigate') {
    e.respondWith(
      caches.match(S, { ignoreSearch: true }).then((m) => {
        if (!m) return fetch(q);
        e.waitUntil(check());
        return m;
      })
    );
  } else if (R.test(q.url.slice(S.length))) {
    e.respondWith(caches.match(q.url).then((m) => m || fetch(q)));
  }
});
self.addEventListener('message', (e) => {
  if (e.data === 'wipe') e.waitUntil(caches.delete(C).then(() => self.registration.unregister()));
});
