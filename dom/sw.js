// Офлайн-работа: после первого открытия приложение хранится на устройстве.
const CACHE = "dom@0a3e77de0a";
const FILES = ["./", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "index.html", "js/ai.js", "js/app.js", "js/calc.js", "js/cat.js", "js/conv.js", "js/draw.js", "js/furn.js", "js/model.js", "js/plan.js", "js/style.js", "js/under.js", "js/view3d.js", "js/walls.js", "manifest.webmanifest", "../lib/pdfjs/pdf.min.js", "../lib/pdfjs/pdf.worker.min.js", "../lib/three/three.min.js"];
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
