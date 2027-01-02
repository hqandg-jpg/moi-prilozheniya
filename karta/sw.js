// Офлайн-работа: после первого открытия приложение хранится на устройстве.
const CACHE = "karta@37cb790890";
const FILES = ["./", "adm/A.json", "adm/B.json", "adm/C.json", "adm/D.json", "adm/E.json", "adm/F.json", "adm/G.json", "adm/H.json", "adm/I.json", "adm/J.json", "adm/K.json", "adm/L.json", "adm/M.json", "adm/N.json", "adm/O.json", "adm/P.json", "adm/Q.json", "adm/R.json", "adm/S.json", "adm/T.json", "adm/U.json", "adm/V.json", "adm/W.json", "adm/Y.json", "adm/Z.json", "app.js", "apple-touch-icon.png", "core.js", "engine.js", "export.js", "icon-192.png", "icon-512.png", "index.html", "manifest.webmanifest", "pdffont.js", "vendor/clipper.js", "vendor/jspdf.umd.min.js", "vendor/three.min.js", "view.js", "worker.js", "world.json"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  const pre = CACHE.split('@')[0] + '@';
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(pre) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const scope = new URL(self.registration.scope);
  const lib = new URL('../lib/', scope).pathname;
  if (u.origin === location.origin && !u.pathname.startsWith(scope.pathname) && !u.pathname.startsWith(lib)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const key = r.mode === 'navigate' ? new URL('./', scope).href : r;
    const hit = (await c.match(key, { ignoreSearch: true })) || (r.mode === 'navigate' ? await c.match(new URL('./index.html', scope).href) : null);
    const net = fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(key, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('Нет интернета, а это ещё не сохранено', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
