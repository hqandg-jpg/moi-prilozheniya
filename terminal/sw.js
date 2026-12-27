// Офлайн-работа: после первого открытия приложение хранится на устройстве.
const CACHE = "terminal@914552ab94";
const FILES = ["./", "apple-touch-icon.png", "css/home.css", "css/more.css", "css/theme.css", "data/events.js", "data/sources.js", "data/years.js", "icon-192.png", "icon-512.png", "index.html", "js/agent.js", "js/agent2.js", "js/analysis.js", "js/analysis2.js", "js/app.js", "js/bar.js", "js/bybit.js", "js/calc.js", "js/calc2.js", "js/chart.js", "js/coins.js", "js/core.js", "js/data.js", "js/draw.js", "js/firms.js", "js/flow.js", "js/flow2.js", "js/hist.js", "js/home.js", "js/home2.js", "js/live.js", "js/live2.js", "js/monte.js", "js/monte2.js", "js/news.js", "js/news2.js", "js/replay.js", "js/replay2.js", "js/tests.js", "js/tests2.js", "js/ui.js", "manifest.webmanifest"];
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
  // цены, новости и всё с чужих сайтов — только свежее, мимо хранилища
  if (u.origin !== location.origin || !u.pathname.startsWith(scope.pathname)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const key = r.mode === 'navigate' ? new URL('./', scope).href : r;
    const hit = (await c.match(key, { ignoreSearch: true })) || (r.mode === 'navigate' ? await c.match(new URL('./index.html', scope).href) : null);
    const net = fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(key, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('Нет интернета, а это ещё не сохранено', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
