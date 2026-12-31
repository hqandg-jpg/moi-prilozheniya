// Офлайн-работа. Тяжёлые библиотеки лежат в отдельном кэше и заново скачиваются, только когда меняются сами.
const CACHE = "solid@1a7138b1de", LIBS = "solid-libs@14b0e4ac82";
const FILES = ["./", "ai.js", "app.js", "apple-touch-icon.png", "bambu3mf.js", "cad.js", "files.js", "icon-192.png", "icon-512.png", "index.html", "manifest.webmanifest", "sketch.js", "state.js", "view.js"];
const HEAVY = ["vendor/bambu-a1.js", "vendor/cad.js", "vendor/engine.js", "vendor/fonts.js", "vendor/libs.js"];
const put = (n, l) => caches.open(n).then(c => Promise.all(l.map(async f => { if (n === LIBS && await c.match(f)) return; return c.add(new Request(f, { cache: 'reload' })).catch(() => null); })));
self.addEventListener('install', e => { e.waitUntil(Promise.all([put(CACHE, FILES), put(LIBS, HEAVY)]).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^solid(-libs)?@/.test(k) && k !== CACHE && k !== LIBS).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url), scope = new URL(self.registration.scope);
  if (u.origin !== location.origin || !u.pathname.startsWith(scope.pathname)) return;
  const heavy = u.pathname.includes('/vendor/');
  e.respondWith(caches.open(heavy ? LIBS : CACHE).then(async c => {
    const key = r.mode === 'navigate' ? new URL('./', scope).href : r, hit = await c.match(key, { ignoreSearch: true });
    if (hit && heavy) return hit;
    const net = fetch(r).then(res => { if (res && res.ok) c.put(key, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('Нет интернета, а это ещё не сохранено', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
