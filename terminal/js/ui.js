// Экран графика: индикаторы, настройки, часовой пояс, поиск, сравнение, несколько графиков, фото, копия в файл, касания.
{
Object.assign(T.ICONS, {
  wave: '<path d="M3 3v14h14M6 12l3-4 3 3 4-6"/>', up: '<rect x="3.5" y="3.5" width="13" height="13" rx="2"/><path d="M10 13V7M7.5 9.5L10 7l2.5 2.5"/>', down: '<rect x="3.5" y="3.5" width="13" height="13" rx="2"/><path d="M10 7v6M7.5 10.5L10 13l2.5-2.5"/>',
  gear: '<path d="M3 6h7M14 6h3M3 14h3M10 14h7"/><circle cx="12" cy="6" r="2"/><circle cx="8" cy="14" r="2"/>', disk: '<path d="M4 3.5h9l3.5 3.5v9.5h-13V3.5zM7 3.5v4h5v-4M6.5 16.5v-5h7v5"/>',
  photo: '<path d="M3 6.5h3l1.3-2h5.4l1.3 2h3v9.5H3z"/><circle cx="10" cy="11" r="2.8"/>', grid: '<rect x="3" y="4" width="6" height="5" rx="1"/><rect x="11" y="4" width="6" height="5" rx="1"/><rect x="3" y="11" width="6" height="5" rx="1"/><rect x="11" y="11" width="6" height="5" rx="1"/>',
  compare: '<path d="M3 13l4-5 3 3 6-7M3 17l5-3 4 1 5-4"/>', data: '<ellipse cx="10" cy="5" rx="6" ry="2.2"/><path d="M4 5v10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2V5M4 10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2"/>',
});
const S = () => T.S, C = T.core;
Object.assign(T.S, {zone: 'local', look: {grid: false}, compare: null, multi: null, ind: {sessions: true, fractals: false, atr: false, news: true, n: 2, atrN: 14, list: [
  {id: 'asia', name: 'Азия', zone: 'Asia/Tokyo', from: '09:00', to: '18:00', color: '#2E8BFF', on: true}, {id: 'london', name: 'Лондон', zone: 'Europe/London', from: '08:00', to: '17:00', color: '#5B5BFF', on: true}, {id: 'newyork', name: 'Нью-Йорк', zone: 'America/New_York', from: '08:00', to: '17:00', color: '#E5484D', on: true}]}});
T.right = (icon, text, click) => { const b = T.el(`<button class="btn" title="${text}">${T.icon(icon)}</button>`); b.onclick = click; $('top').append(b); return b; };

// ---- меню: закрывается нажатием мимо и Esc, за край не вылезает ----
let menu = null;
const shut = () => { menu?.remove(); menu = null; };
T.menu = (anchor, html, click) => {
  const same = menu?.anchor === anchor; shut(); if (same) return;
  menu = T.el(`<div class="menu" style="max-height:80vh;overflow:auto">${html}</div>`); menu.anchor = anchor; document.body.append(menu);
  const a = anchor.getBoundingClientRect(), m = menu.getBoundingClientRect(), side = a.left < 340 && a.top > 60;
  menu.style.left = Math.max(8, Math.min(innerWidth - m.width - 8, side ? a.right + 6 : a.left)) + 'px'; menu.style.top = Math.max(8, Math.min(innerHeight - m.height - 8, side ? a.top : a.bottom + 6)) + 'px';
  menu.onclick = e => { const b = e.target.closest('button'); if (b) { shut(); click(b.dataset, b); } }; return menu;
};
addEventListener('pointerdown', e => { if (menu && !menu.contains(e.target) && !menu.anchor.contains(e.target)) shut(); }, true);
addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });

// ---- часовой пояс: меняются только подписи ----
const ZONES = [['local', 'Как на компьютере'], ['UTC', 'UTC'], ['America/New_York', 'Нью-Йорк'], ['Europe/London', 'Лондон'], ['Europe/Warsaw', 'Варшава'], ['Europe/Moscow', 'Москва'], ['Asia/Dubai', 'Дубай'], ['Asia/Tokyo', 'Токио']], own = T.clock;
T.clock = t => { const z = T.S.zone; if (!z || z === 'local') return own(t); const d = new Date((t + C.shift(z, t)) * 60000); return {y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay(), h: d.getUTCHours(), m: d.getUTCMinutes()}; };
T.stamp = t => { const c = T.clock(t); return `${c.d} ${T.MONTHS[c.mo]} ${c.y} ${T.two(c.h)}:${T.two(c.m)}`; };

// ---- цвета графика и сетка ----
const P = T.Chart.prototype, css = {}, candles = P.candles, last = P.last;
P.color = name => { const th = document.body.dataset.theme || 'dark', mine = T.S.look?.[th]?.[name]; return mine || (css[th + name] ||= getComputedStyle(document.body).getPropertyValue('--' + name).trim()); };
P.candles = function (a, z) {
  if (T.S.look.grid) { const {ctx} = this, s = this.step(), H = this.H; ctx.fillStyle = this.color('grid'); for (let p = Math.ceil(this.lo / s) * s; p < this.hi; p += s) ctx.fillRect(0, Math.round(this.y(p)), this.W, 1); const k = Math.max(1, Math.round(90 / this.barW)); for (let i = Math.ceil(a / k) * k; i <= z; i += k) ctx.fillRect(Math.round(this.x(i)), 0, 1, H); }
  candles.call(this, a, z);
};
P.last = function () { last.call(this); this.tags?.forEach(([p, back]) => { const y = this.y(p); if (y > 0 && y < this.H) this.tag(y, T.price(this.symbol, p), back, '#FFFFFF'); }); };

// ---- индикаторы ----
const minute = x => { const [h, m] = x.split(':'); return h * 60 + +m; }, tint = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');
T.sessions = (ctx, c) => {
  const I = T.S.ind, B = c.bars; if (!I.sessions || c.tf > 60) return;
  for (const s of I.list) {
    if (!s.on) continue; const from = minute(s.from), to = minute(s.to), wide = to > from ? to - from : to + 1440 - from; let id = null, a = 0, h = 0, l = 0;
    const put = z => { if (id === null) return; const x = c.x(a) - c.barW / 2, w = (z - a + 1) * c.barW; ctx.fillStyle = tint(s.color, 0.13); ctx.fillRect(x, c.y(h), w, c.y(l) - c.y(h)); };
    const edge = Math.min(B.n - 1, c.to);
    for (let i = Math.max(0, c.from - Math.ceil(wide / c.tf)); i <= edge + Math.ceil(wide / c.tf) && i < B.n; i++) {
      const z = B.t[i] + C.shift(s.zone, B.t[i]) - from, m = ((z % 1440) + 1440) % 1440, now = m < wide ? Math.floor(z / 1440) : null;
      if (now !== id) { put(i - 1); id = now; a = i; h = -Infinity; l = Infinity; if (now === null && i > edge) break; }
      if (now !== null) { h = Math.max(h, B.h[i]); l = Math.min(l, B.l[i]); if (i === B.n - 1) put(i); }
    }
  }
};
T.fractals = (ctx, c) => {
  const {fractals, n} = T.S.ind, B = c.bars; if (!fractals || c.barW < 3) return; const s = Math.min(4, Math.max(2.5, c.barW * 0.35));
  const mark = (x, y, up) => { ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.lineTo(x, y + (up ? -s : s) * 1.3); ctx.fill(); };
  for (let i = Math.max(n, c.from); i <= Math.min(B.n - 1 - n, c.to); i++) {
    let hi = true, lo = true; for (let k = 1; k <= n && (hi || lo); k++) { if (B.h[i - k] >= B.h[i] || B.h[i + k] >= B.h[i]) hi = false; if (B.l[i - k] <= B.l[i] || B.l[i + k] <= B.l[i]) lo = false; }
    if (hi) { ctx.fillStyle = c.color('dn'); mark(c.x(i), c.y(B.h[i]) - 11, false); } if (lo) { ctx.fillStyle = c.color('up'); mark(c.x(i), c.y(B.l[i]) + 11, true); }
  }
};
const atrs = new WeakMap(), atrOf = B => { const n = T.S.ind.atrN; let q = atrs.get(B); if (!q || q.n !== n) atrs.set(B, q = {n, L: C.atr(B, n)}); return q.L; };
const atr = {height: 70, draw(ctx, c, top, h) {
  const L = atrOf(c.bars), pip = T.ASSETS[c.symbol].pip; let lo = Infinity, hi = -Infinity; for (let i = c.from; i <= c.to; i++) if (isFinite(L[i])) { lo = Math.min(lo, L[i]); hi = Math.max(hi, L[i]); }
  ctx.fillStyle = c.color('panel'); ctx.fillRect(0, top, c.W + 76, h); ctx.fillStyle = c.color('line'); ctx.fillRect(0, top, c.W + 76, 1); if (hi < lo) return;
  const y = v => top + 22 + (hi - v) / (hi - lo || 1) * (h - 32); ctx.save(); ctx.beginPath(); ctx.rect(0, top, c.W, h); ctx.clip(); ctx.strokeStyle = c.color('series'); ctx.lineWidth = 1.6; ctx.beginPath(); for (let i = c.from; i <= c.to; i++) if (isFinite(L[i])) ctx.lineTo(c.x(i), y(L[i])); ctx.stroke(); ctx.restore();
  const i = c.mouse?.at === 'plot' ? Math.min(c.bars.n - 1, Math.max(0, Math.round(c.i(c.mouse.x)))) : c.bars.n - 1, f = v => (v / pip).toFixed(1).replace('.', ','); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = c.color('muted'); ctx.fillText(`ATR ${T.S.ind.atrN}  ${isFinite(L[i]) ? f(L[i]) + ' п' : ''}`, 10, top + 11); ctx.fillStyle = c.color('axis'); ctx.fillText(f(hi), c.W + 9, y(hi)); if (y(lo) - y(hi) > 14) ctx.fillText(f(lo), c.W + 9, y(lo));
}};
T.compareLayer = (ctx, c) => {                                                   // второй актив линией: растянут по высоте, в плашке его ход в процентах
  const s = T.S.compare; c.compared = null; if (!s || s === c.symbol || !T.loaded(s).length) return;
  const Q = T.bars(s, c.tf), L = []; let k = 0, a = 0, b = Q.n; const from = c.bars.t[c.from]; while (a < b) { const m = (a + b) >> 1; if (Q.t[m] < from) a = m + 1; else b = m; } k = Math.max(0, a - 1);
  for (let i = c.from; i <= c.to; i++) { while (k < Q.n - 1 && Q.t[k + 1] <= c.bars.t[i]) k++; if (Q.t[k] <= c.bars.t[i]) L.push([i, Q.c[k]]); }
  if (L.length < 2) return; let lo = Infinity, hi = -Infinity; for (const x of L) { lo = Math.min(lo, x[1]); hi = Math.max(hi, x[1]); }
  ctx.strokeStyle = '#F5B83D'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.beginPath(); for (const [i, v] of L) ctx.lineTo(c.x(i), c.H * 0.1 + (hi - v) / (hi - lo || 1) * c.H * 0.8); ctx.stroke(); c.compared = (L.at(-1)[1] / L[0][1] - 1) * 100;
};
chart.layers.push(T.sessions, T.fractals, T.compareLayer);
T.shared = [T.sessions, T.fractals, T.compareLayer];
const strip = T.el('<div class="legend hidden" style="padding:5px 11px;line-height:1.7"></div>'); $('stage').append(strip);
const legends = () => {
  const I = T.S.ind, L = []; if (I.sessions) L.push('Сессии ' + I.list.filter(s => s.on).map(s => `<i style="display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:3px;background:${T.esc(s.color)}"></i>`).join(''));
  if (I.fractals) L.push(`Фракталы ${I.n} / ${I.n}`); if (I.atr) L.push('ATR ' + I.atrN); if (T.S.compare && T.S.compare !== chart.symbol) L.push(`<i style="color:#F5B83D">${T.ASSETS[T.S.compare].name}</i>` + (chart.compared === null || chart.compared === undefined ? '' : ` ${chart.compared < 0 ? '−' : '+'}${Math.abs(chart.compared).toFixed(2)}%`)); if (T.sourceName) L.push('Цена: ' + T.sourceName);
  const html = L.map(x => `<span style="display:block">${x}</span>`).join(''); if (strip.html !== html) strip.innerHTML = strip.html = html; strip.classList.toggle('hidden', !L.length);
};
new ResizeObserver(() => { strip.style.top = $('legend').offsetTop + $('legend').offsetHeight + 5 + 'px'; }).observe($('legend'));
chart.layers.push(legends);
T.apply = () => {                                                                // включённые полосы и слои — на экран
  T.newsOn = T.S.ind.news; const has = chart.panes.includes(atr); if (T.S.ind.atr !== has) chart.panes = T.S.ind.atr ? [atr, ...chart.panes] : chart.panes.filter(p => p !== atr);
  zoneButton.querySelector('span').textContent = ZONES.find(z => z[0] === T.S.zone)?.[1].replace('Как на компьютере', 'Местное') || T.S.zone; chart.draw(); T.side?.();
};
const tick = on => `<i style="width:16px;height:16px;border-radius:5px;border:1.5px solid var(--edge);display:inline-grid;place-items:center;font-size:11px;${on ? 'background:var(--accent);border-color:var(--accent);color:var(--accentfg)' : ''}">${on ? '✓' : ''}</i>`;
const indButton = T.button('wave', 'Индикаторы', () => { const I = T.S.ind; T.menu(indButton, [['sessions', 'Торговые сессии'], ['fractals', 'Фракталы'], ['atr', 'ATR'], ['news', 'Новости']].map(([id, n]) => `<button data-id="${id}">${tick(I[id])}${n}</button>`).join('') + '<button data-id="set">' + T.icon('gear') + 'Настроить</button>', d => { if (d.id === 'set') return indWindow(); I[d.id] = !I[d.id]; T.apply(); T.keep(); }); });
const indWindow = () => {
  const I = T.S.ind, w = T.window('Индикаторы', `<div class="card"><h3>Торговые сессии</h3>${I.list.map((s, i) => `<div class="row" style="gap:8px"><input type="checkbox" data-s="${i}" data-k="on" ${s.on ? 'checked' : ''}><input class="field" style="width:110px" data-s="${i}" data-k="name" value="${T.esc(s.name)}"><input class="field" type="time" style="width:106px" data-s="${i}" data-k="from" value="${s.from}"><input class="field" type="time" style="width:106px" data-s="${i}" data-k="to" value="${s.to}"><input type="color" data-s="${i}" data-k="color" value="${T.esc(s.color)}"></div>`).join('')}<small>Время города сессии: Токио, Лондон, Нью-Йорк</small></div>
    <div class="card" style="margin-top:12px"><label class="row"><span>Фракталы, свечей с каждой стороны</span><input class="field" type="number" min="1" max="20" data-i="n" value="${I.n}"></label><label class="row"><span>ATR, свечей</span><input class="field" type="number" min="2" max="200" data-i="atrN" value="${I.atrN}"></label></div>`);
  w.box.oninput = e => { const d = e.target.dataset, v = e.target.type === 'checkbox' ? e.target.checked : e.target.value; if (d.s && (v || d.k === 'on')) I.list[d.s][d.k] = v; if (d.i && +v >= 1) I[d.i] = Math.round(+v); T.apply(); T.keep(); };
};

// ---- лонг, шорт (сами позиции в draw.js) ----
T.button('up', 'Лонг', () => T.addPosition('long')); T.button('down', 'Шорт', () => T.addPosition('short'));

// ---- сравнение ----
const cmp = T.button('compare', 'Сравнить', () => T.menu(cmp, Object.keys(T.ASSETS).filter(s => s !== chart.symbol && T.years(s).length).map(s => `<button data-s="${s}">${tick(T.S.compare === s)}${T.ASSETS[s].name}</button>`).join('') || '<p style="padding:8px 11px;color:var(--muted)">Нет второго актива с историей</p>', async d => { T.S.compare = T.S.compare === d.s ? null : d.s; T.keep(); if (T.S.compare) await T.need(T.S.compare, chart.bars.t[Math.max(0, chart.from)] || 0); chart.draw(); }));

// ---- несколько графиков: выбранный — настоящий, остальные перерисовываются рядом ----
const wall = T.el('<div class="wallet"></div>'); $('stage').before(wall); wall.append($('stage'));
let others = [];
const SHAPES = {1: '1fr/1fr', 2: '1fr/1fr 1fr', 3: '1fr/1fr 1fr 1fr', 4: '1fr 1fr/1fr 1fr', 6: '1fr 1fr/1fr 1fr 1fr'};
const areaOf = (k, n) => { const cols = SHAPES[n].split('/')[1].split(' ').length; return `${Math.floor(k / cols) + 1}/${k % cols + 1}`; };
const mirror = o => { if (!o.c || !T.loaded(o.symbol).length) return; const c = o.c; c.bars = T.bars(o.symbol, o.tf); if (o.view?.end !== false) c.right = c.bars.n - 1 + c.space; else c.right = c.indexAt(o.view.time) + c.W / 2 / c.barW; c.limit(); c.draw(); o.name.innerHTML = `<b>${T.ASSETS[o.symbol].name} · ${T.TF.find(x => x[0] === o.tf)[1]}</b>${c.bars.n ? `<span>${T.price(o.symbol, c.bars.c[c.bars.n - 1])}</span>` : '<span>Нет истории</span>'}`; };
T.multi = async n => {
  const M = T.S.multi; for (const o of others) o.el.remove(); others = []; if (T.flow || T.test) n = 1; n ||= M?.n || 1;
  if (n === 1) { if (!T.flow && !T.test) T.S.multi = null; wall.style.gridTemplate = SHAPES[1]; $('stage').style.gridArea = ''; $('stage').classList.remove('picked'); T.keep(); return chart.resize(); }
  const cells = M?.cells?.slice(0, n) || [], all = Object.keys(T.ASSETS).filter(s => T.years(s).length); all.sort((a, b) => (b === chart.symbol) - (a === chart.symbol)); while (cells.length < n) cells.push({symbol: all[cells.length % (all.length || 1)] || 'EURUSD', tf: T.S.tf});
  let on = Math.min(M?.on ?? 0, n - 1); if (!M) on = 0; T.S.multi = {n, on, cells}; wall.style.gridTemplate = SHAPES[n]; $('stage').style.gridArea = areaOf(on, n); $('stage').classList.add('picked'); chart.resize();
  for (let k = 0; k < n; k++) {
    if (k === on) continue; const o = {...cells[k], k}; o.el = T.el(`<div class="stage" style="grid-area:${areaOf(k, n)}"><canvas></canvas><div class="legend"></div></div>`); wall.append(o.el); o.name = o.el.querySelector('.legend');
    o.c = new T.Chart(o.el.querySelector('canvas')); o.c.symbol = o.symbol; o.c.tf = o.tf; o.c.layers = T.shared; o.c.barW = o.view?.barW || 7; others.push(o);
    o.c.onChange = () => { o.view = cells[k].view = o.c.view(); T.keep(); }; o.c.onNeedPast = async () => { const y = T.earlier(o.symbol); if (!y || o.wait) return; o.wait = true; try { await T.load(o.symbol, y); } finally { o.wait = false; } o.c.refresh(); };
    o.el.addEventListener('pointerup', async e => { if (e.target !== o.c.canvas || o.moved) return; cells[T.S.multi.on] = {symbol: chart.symbol, tf: chart.tf, view: chart.view()}; T.S.multi.on = k; const v = cells[k].view; if (v) T.S.views[o.symbol] = v; await T.open(o.symbol, o.tf); if (v) chart.show(o.symbol, o.tf, {...chart.view(), ...v}); T.multi(n); });
    o.el.addEventListener('pointerdown', e => { o.moved = false; o.x = e.clientX; }, true); o.el.addEventListener('pointermove', e => { if (e.buttons && Math.abs(e.clientX - o.x) > 5) o.moved = true; }, true);
    T.need(o.symbol, Infinity).then(() => mirror(o)).catch(console.error); mirror(o);
  }
  T.keep();
};
let later = 0; const setCut = T.setCut; T.setCut = t => { setCut(t); clearTimeout(later); later = setTimeout(() => others.forEach(mirror), 30); };
const many = T.button('grid', 'Несколько графиков', () => T.menu(many, [1, 2, 3, 4, 6].map(n => `<button data-n="${n}">${tick((T.S.multi?.n || 1) === n)}${n === 1 ? 'Один график' : n + (n < 5 ? ' графика' : ' графиков')}</button>`).join(''), d => T.multi(+d.n))); many.querySelector('span').remove();

// ---- фото: без кнопок и перекрестия ----
const shot = async (w, h) => {
  const box = T.el(`<div style="position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px"><canvas></canvas></div>`); document.body.append(box); const dpr = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio');
  try { Object.defineProperty(window, 'devicePixelRatio', {value: 1, configurable: true}); const c = new T.Chart(box.firstChild); Object.assign(c, {layers: chart.layers.filter(f => f !== legends), panes: chart.panes, onNeedPast() {}}); c.symbol = chart.symbol; c.tf = chart.tf; c.bars = chart.bars; const k = w > h ? 1.5 : 1.6; c.barW = chart.barW * k; c.right = chart.right; c.auto = chart.auto; c.lo = chart.lo; c.hi = chart.hi; c.photo = true;
    c.paint(); const x = c.ctx; x.fillStyle = c.color('text'); x.font = '700 24px -apple-system,"Segoe UI",sans-serif'; x.textAlign = 'left'; x.fillText(`${T.ASSETS[c.symbol].name} · ${T.TF.find(q => q[0] === c.tf)[1]}`, 24, 34); return await new Promise(ok => c.canvas.toBlob(ok, 'image/png')); } finally { if (dpr) Object.defineProperty(window, 'devicePixelRatio', dpr); box.remove(); }
};
T.download = async (blob, name) => {
  if (matchMedia('(pointer: coarse)').matches) { const file = new File([blob], name, {type: blob.type}); if (navigator.canShare?.({files: [file]})) try { return await navigator.share({files: [file]}); } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('theme').remove(); const theme = T.el('<button class="btn" id="theme" title="Тема"></button>'); $('top').append(theme); theme.onclick = () => { T.S.theme = T.S.theme === 'dark' ? 'light' : 'dark'; T.draw(); T.multi(); T.keep(); };
const look = T.right('gear', 'Настройки графика', () => {
  const th = T.S.theme, L = T.S.look, now = id => { const x = T.S.look[th]?.[id] || chart.color(id); return /^#[0-9a-f]{6}$/i.test(x) ? x : '#000000'; };
  const w = T.window('Настройки графика', `${[['candle-up', 'Растущая свеча'], ['candle-dn', 'Падающая свеча'], ['chart', 'Фон']].map(([id, n]) => `<label class="row" style="min-width:300px"><span>${n}</span><input type="color" data-c="${id}" value="${now(id)}"></label>`).join('')}<label class="row"><span>Сетка</span><input type="checkbox" ${L.grid ? 'checked' : ''}></label><button class="second" data-reset>Вернуть цвета темы</button>`);
  w.box.oninput = e => { if (e.target.dataset.c) (L[th] ||= {})[e.target.dataset.c] = e.target.value; else L.grid = e.target.checked; chart.draw(); T.multi(); T.keep(); }; w.box.querySelector('[data-reset]').onclick = () => { delete L[th]; w.close(); chart.draw(); T.keep(); };
});
const cam = T.right('photo', 'Фото графика', () => T.menu(cam, [['0', 'Как на экране'], ['1920x1080', '1920 × 1080'], ['1080x1920', '1080 × 1920']].map(([v, n]) => `<button data-v="${v}">${n}</button>`).join(''), async d => { const b = $('stage').getBoundingClientRect(), [w, h] = d.v === '0' ? [Math.round(b.width), Math.round(b.height)] : d.v.split('x').map(Number); T.download(await shot(w, h), `${chart.symbol}-${w}x${h}.png`); }));
T.shot = shot;
const disk = T.right('disk', 'Сохранение', () => T.menu(disk, '<button data-a="save">Сохранить копию в файл</button><button data-a="open">Открыть из файла</button>', d => {
  if (d.a === 'save') return T.download(new Blob([JSON.stringify({terminal: 1, state: T.S})], {type: 'application/json'}), 'terminal-copy.json');
  const f = T.el('<input type="file" accept=".json">'); f.onchange = async () => { try { const q = JSON.parse(await f.files[0].text()); if (q.terminal !== 1 || typeof q.state !== 'object') throw 0; q.state.live = false; T.keep = () => {}; await T.save('state', q.state); location.reload(); } catch (e) { T.window('Не открылось', '<p>Это не копия терминала</p>'); } }; f.click();
}));
T.right('data', 'Данные', () => T.dataWindow());
const zoneButton = T.el('<button class="btn" title="Часовой пояс"><span style="display:inline"></span></button>'); $('top').append(zoneButton); zoneButton.onclick = () => T.menu(zoneButton, ZONES.map(([z, n]) => `<button data-z="${z}">${tick(T.S.zone === z)}${n}</button>`).join(''), d => { T.S.zone = d.z; T.apply(); T.draw(); others.forEach(mirror); T.keep(); });

// ---- поиск, живые цены и источник в списке активов ----
const search = T.el('<div style="padding:8px 12px 0"><input class="field" style="width:100%" placeholder="Поиск актива"><button class="second" style="width:100%;margin-top:8px;padding:8px">+ Любая пара Bybit</button></div>'), input = search.firstChild; search.lastChild.onclick = () => T.pickCoin(); T.livePrice = {};
const dress = () => {
  const list = $('assets'), focus = document.activeElement === input, q = input.value.trim().toLowerCase(); if (search.parentNode !== list) { list.querySelector('h3')?.after(search); if (focus) input.focus(); }
  let shown = false, head = null; for (const x of [...list.children]) {
    if (x.tagName === 'H4') { if (head) head.hidden = !shown; head = x; shown = false; }
    if (x.dataset?.symbol) { const s = x.dataset.symbol, A = T.ASSETS[s], ok = !A.off && (!q || (A.name + s + A.group).toLowerCase().includes(q)); x.style.display = ok ? '' : 'none'; if (ok) shown = true; const L = T.livePrice[s]; if (L && T.cut === Infinity && T.S.live) { x.querySelector('span').textContent = T.price(s, L.price); x.title = 'Живая цена: ' + L.name; if (L.move !== undefined) { let m = x.querySelector('em'); if (!m) x.append(m = document.createElement('em')); m.className = L.move < 0 ? 'neg' : 'pos'; m.textContent = (L.move < 0 ? '−' : '+') + Math.abs(L.move).toFixed(2) + '%'; } } else if (A.bybit && !T.loaded(s).length && !T.years(s).length) x.querySelector('span').textContent = 'онлайн'; }
  } if (head) head.hidden = !shown;
};
const eye = new MutationObserver(() => { dress(); eye.takeRecords(); }); eye.observe($('assets'), {childList: true}); T.dress = () => { dress(); eye.takeRecords(); }; input.oninput = T.dress;

$('assets').addEventListener('click', e => { if (innerWidth <= 800 && e.target.closest('[data-symbol]')) { T.S.assets = false; T.draw(); } });

// ---- нет истории — подсказка, где её взять ----
const empty = T.el('<div class="card hidden" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;width:min(360px,86%);z-index:3"><h3>Нет истории</h3><p style="color:var(--muted);margin-bottom:14px">Загрузите архивы histdata.com или свечи биткоина с Binance</p><button class="main">Загрузить данные</button></div>'); $('stage').append(empty); empty.querySelector('button').onclick = () => T.dataWindow();

// ---- два пальца: масштаб; первый палец отпускает график ----
const fingers = new Map(); let pinch = null;
$('stage').addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || e.target !== chart.canvas) return; fingers.set(e.pointerId, e.clientX); if (fingers.size === 2) { chart.canvas.dispatchEvent(new PointerEvent('pointercancel')); const [a, b] = [...fingers.values()]; pinch = {gap: Math.max(20, Math.abs(a - b)), barW: chart.barW, x: (a + b) / 2 - chart.canvas.getBoundingClientRect().left}; pinch.i = chart.i(pinch.x); } if (fingers.size > 1) e.stopPropagation(); }, true);
$('stage').addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, e.clientX); if (!pinch) return; e.stopPropagation(); const [a, b] = [...fingers.values()]; chart.barW = Math.min(260, Math.max(0.6, pinch.barW * Math.max(20, Math.abs(a - b)) / pinch.gap)); chart.right = pinch.i + (chart.W - ((a + b) / 2 - chart.canvas.getBoundingClientRect().left)) / chart.barW; chart.changed(); }, true);
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { fingers.delete(e.pointerId); if (fingers.size < 2) pinch = null; }, true);

const open = T.open; let begun = false;
T.open = async (s, tf) => {
  if (T.test && s !== T.test.symbol) return; await open(s, tf); empty.classList.toggle('hidden', !!chart.bars.n);
  if (!begun) { begun = true; if (innerWidth < 800 && T.S.phone === undefined) { T.S.phone = true; T.S.assets = false; T.draw(); } T.apply(); if (T.S.multi) T.multi(); if (T.S.compare) T.need(T.S.compare, chart.bars.t[Math.max(0, chart.from || 0)] || 0).then(() => chart.draw()).catch(() => {}); }
};
}
