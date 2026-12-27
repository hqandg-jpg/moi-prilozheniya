// Экран: список активов, таймфреймы, тема, сохранение. Новые разделы и кнопки добавляются отдельными файлами.
const $ = id => document.getElementById(id);
T.ICONS = {
  panel: '<rect x="3" y="4" width="14" height="12" rx="2"/><path d="M8 4v12"/>',
  moon: '<path d="M16.5 11.5A7 7 0 1 1 8.5 3.5a5.5 5.5 0 0 0 8 8z"/>',
  sun: '<circle cx="10" cy="10" r="3.2"/><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4"/>',
  end: '<path d="M5 5l5 5-5 5M10.5 5l5 5-5 5"/>',
};
T.icon = name => !T.ICONS[name] ? '' : `<svg class="icon" viewBox="0 0 20 20">${T.ICONS[name]}</svg>`;
$('showAssets').innerHTML = T.icon('panel'); $('toEnd').innerHTML = T.icon('end');

// ---- из чего собираются следующие разделы: кнопка сверху, окно, панель справа, страница ----
T.el = html => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
T.esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);      // чужой текст только через неё
T.button = (icon, text, click) => {
  const b = T.el(`<button class="btn" title="${text}">${T.icon(icon)}<span>${text}</span></button>`); b.onclick = click; $('spacer').before(b); return b;
};
T.window = (title, html, locked) => {                                          // locked — закрывается только своими кнопками
  const box = T.el(`<div class="dim"><div class="window"><header><b>${title}</b>${locked ? '' : '<button class="btn" data-close>✕</button>'}</header><div>${html}</div></div></div>`);
  const close = () => { box.remove(); removeEventListener('keydown', esc); }, esc = e => { if (e.key === 'Escape' && !locked) close(); };
  box.onclick = e => { if (!locked && (e.target === box || e.target.closest('[data-close]'))) close(); };
  addEventListener('keydown', esc); document.body.append(box); return {box, close};
};
T.panel = (title, html = '') => {                                              // T.panel(null) закрывает
  const side = $('side'); side.classList.toggle('hidden', !title);
  if (title) { side.innerHTML = `<header><b>${title}</b><button class="btn">✕</button></header><div>${html}</div>`; side.querySelector('button').onclick = () => T.panel(null); }
  chart.resize(); return side;
};
T.pages = {};                                                                  // разделы: {name, color, open(страница), picture(canvas)}
T.page = (id, p) => { T.pages[id] = p; p.button = T.button(p.icon, p.name, () => T.go(id)); p.button.classList.add('nav'); };
T.go = id => {                                                                 // T.go(null) — обратно к графику
  document.querySelectorAll('.page').forEach(x => x.remove()); T.now = id;
  if (!id) return chart.resize();
  const el = T.el('<div class="page"><div></div></div>'); document.body.append(el); T.pages[id].open(el.firstChild);
};
T.head = name => `<header><button class="btn" onclick="T.go(T.pages.home && T.now !== 'home' ? 'home' : null)">←</button><h1>${name}</h1></header>`;
T.fit = canvas => {                                                            // чёткий canvas по размеру на экране
  const b = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, ctx = canvas.getContext('2d');
  canvas.width = b.width * dpr; canvas.height = b.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return {ctx, w: b.width, h: b.height};
};
T.mini = (canvas, B, from, to) => {                                            // свечи с номера from по to на маленькой картинке
  const {ctx, w, h} = T.fit(canvas), n = to - from + 1, s = w / n; let lo = Infinity, hi = -Infinity;
  for (let i = from; i <= to; i++) { lo = Math.min(lo, B.l[i]); hi = Math.max(hi, B.h[i]); }
  const y = p => 6 + (hi - p) / (hi - lo || 1) * (h - 12);
  for (let i = from; i <= to; i++) {
    const x = (i - from + 0.5) * s, up = B.c[i] >= B.o[i]; ctx.fillStyle = chart.color(up ? 'up' : 'dn');
    ctx.fillRect(x - 0.5, y(B.h[i]), 1, Math.max(1, y(B.l[i]) - y(B.h[i]))); ctx.fillRect(x - s * 0.36, y(Math.max(B.o[i], B.c[i])), s * 0.72, Math.max(1, Math.abs(y(B.o[i]) - y(B.c[i]))));
  }
};

T.S = {symbol: 'EURUSD', tf: 15, theme: 'dark', assets: true, views: {}};      // всё, что сохраняется
const chart = T.chart = new T.Chart($('chart'));
let timer = 0;
T.keep = () => { clearTimeout(timer); timer = setTimeout(() => { T.S.views[T.S.symbol] = chart.view(); T.save('state', T.S); }, 250); };

T.open = async (symbol, tf = T.S.tf) => {
  const S = T.S, other = symbol !== S.symbol;
  if (chart.bars.n) S.views[S.symbol] = chart.view();
  const view = other || !chart.bars.n ? S.views[symbol] || {barW: 9, end: true, auto: true} : undefined;
  S.symbol = symbol; S.tf = tf; draw();
  const years = T.years(symbol);
  try {
    if (years.length && !T.loaded(symbol).length) await T.load(symbol, years[years.length - 1]);
    // сохранённое место бывает в прошлых годах, а на дне и неделе нужна вся история
    while (T.earlier(symbol) && (tf >= 1440 || (view && !view.end && view.time < T.bars(symbol, tf).t[0]))) await T.load(symbol, T.earlier(symbol));
  } catch (e) { console.error(e); }
  if (S.symbol !== symbol || S.tf !== tf) return;                              // пока грузилось, выбрали другое
  chart.show(symbol, tf, view); draw(); T.keep();
};
chart.onNeedPast = async () => {                                               // дошли до левого края — прошлый год
  const symbol = chart.symbol, year = T.earlier(symbol);
  if (!year || chart.busy) return;
  chart.busy = true;
  try { await T.load(symbol, year); } finally { chart.busy = false; }
  if (chart.symbol === symbol) chart.refresh();
};
chart.onChange = () => { T.keep(); $('auto').classList.toggle('on', chart.auto); $('toEnd').classList.toggle('hidden', chart.atEnd || !chart.bars.n); legend(); };

function legend() {
  const {bars: B, mouse: m} = chart, i = m && m.at === 'plot' ? Math.min(B.n - 1, Math.max(0, Math.round(chart.i(m.x)))) : B.n - 1, f = p => T.price(chart.symbol, p);
  const name = `<b>${T.ASSETS[T.S.symbol].name} · ${T.TF.find(x => x[0] === T.S.tf)[1]}</b>`;
  if (!B.n) return $('legend').innerHTML = name + '<span>Нет истории</span>';
  const move = (B.c[i] / B.o[i] - 1) * 100;
  $('legend').innerHTML = `${name}<span>откр ${f(B.o[i])}  макс ${f(B.h[i])}  мин ${f(B.l[i])}  закр ${f(B.c[i])} <i class="${move < 0 ? 'neg' : 'pos'}">${(move < 0 ? '−' : '+') + Math.abs(move).toFixed(2)}%</i></span>`;
}
const draw = T.draw = () => {
  const S = T.S;
  document.body.dataset.theme = S.theme; $('theme').innerHTML = T.icon(S.theme === 'dark' ? 'moon' : 'sun'); $('assets').classList.toggle('hidden', !S.assets);
  $('timeframes').innerHTML = T.TF.map(([m, name]) => `<button data-tf="${m}" class="${m === S.tf ? 'on' : ''}">${name}</button>`).join('');
  let group = '', html = '<h3>Активы</h3>';
  for (const s in T.ASSETS) {
    const A = T.ASSETS[s], B = T.loaded(s).length ? T.bars(s, 5) : null;
    if (A.group !== group) html += `<h4>${group = A.group}</h4>`;
    let price = T.years(s).length ? '…' : 'Нет истории', move = '';
    if (B) {                                                                   // изменение считается от открытия дня
      const n = B.n - 1, day = T.start(s, 1440, B.t[n]); let k = n; while (k > 0 && B.t[k - 1] >= day) k--;
      const d = (B.c[n] / B.o[k] - 1) * 100; price = T.price(s, B.c[n]);
      move = `<em class="${d < 0 ? 'neg' : 'pos'}">${(d < 0 ? '−' : '+') + Math.abs(d).toFixed(2)}%</em>`;
    }
    html += `<button class="asset ${s === S.symbol ? 'on' : ''}" data-symbol="${s}"><b>${A.name}</b><span>${price}</span>${move}</button>`;
  }
  $('assets').innerHTML = html; legend(); chart.draw();
};
$('timeframes').onclick = e => { const b = e.target.closest('[data-tf]'); if (b) T.open(T.S.symbol, +b.dataset.tf); };
$('assets').onclick = e => { const b = e.target.closest('[data-symbol]'); if (b) T.open(b.dataset.symbol); };
$('showAssets').onclick = () => { T.S.assets = !T.S.assets; draw(); T.keep(); };
$('theme').onclick = () => { T.S.theme = T.S.theme === 'dark' ? 'light' : 'dark'; draw(); T.keep(); };
$('toEnd').onclick = () => chart.toEnd();
$('auto').onclick = () => { chart.auto = !chart.auto; chart.changed(); };
$('chart').addEventListener('pointermove', legend); $('chart').addEventListener('pointerleave', legend);

(async () => {
  Object.assign(T.S, await T.read('state').catch(() => null));
  await T.open(T.S.symbol, T.S.tf);
  for (const s in T.ASSETS) if (T.years(s).length) { await T.load(s, T.years(s).at(-1)).catch(console.error); draw(); }      // цены в списке
})();
