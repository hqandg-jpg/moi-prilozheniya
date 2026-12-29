// Офлайн-работа: после первого открытия приложение хранится на устройстве.
const CACHE = "mebel@0fb4363f79";
const FILES = ["./", "wtui.js", "plus.js", "base2.js", "app.js", "apple-touch-icon.png", "data.js", "draw.js", "drill.js", "engine.js", "font.js", "icon-192.png", "icon-512.png", "import.js", "index.html", "manifest.webmanifest", "mount.js", "photo.js", "slope.js", "view3d.js", "wr.js", "wrcat.js", "wrui.js", "../lib/jspdf/jspdf.umd.min.js", "../lib/pdfjs/pdf.min.js", "../lib/pdfjs/pdf.worker.min.js", "../lib/three/OrbitControls.js", "../lib/three/three.min.js"];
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
  if (u.pathname.endsWith('/version.json')) return; // номер версии всегда из сети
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
