// Рисунки и позиции. Точки хранятся во времени и цене: {type, pts: [{t, p}], color, width, text}. Позиция: {type: 'pos', side, symbol, t, t2, entry, stop, take}.
{
Object.assign(T.S, {draws: {}, tools: {}, magnet: false, locked: false, hiddenDraws: false});
Object.assign(T.ICONS, {
  cursor: '<path d="M4 3l12 5.5-5 1.8L9 15.5z"/>', trend: '<path d="M4 16L16 4"/><circle cx="4" cy="16" r="1.6"/><circle cx="16" cy="4" r="1.6"/>', ray: '<path d="M4 16L17 3"/><circle cx="4" cy="16" r="1.6"/><circle cx="10" cy="10" r="1.6"/>', hline: '<path d="M2.5 10h15"/><circle cx="10" cy="10" r="1.6"/>', vline: '<path d="M10 2.5v15"/><circle cx="10" cy="10" r="1.6"/>',
  channel: '<path d="M3 12L13 3M7 17L17 8"/>', fib: '<path d="M3 4h14M3 8h14M3 12h14M3 16h14"/>', rect: '<rect x="3" y="5" width="14" height="10" rx="1"/>', ellipse: '<ellipse cx="10" cy="10" rx="7" ry="5"/>', triangle: '<path d="M10 4l7 12H3z"/>', brush: '<path d="M4 16c0-2 1-3 2.5-3S9 14 8 15.5 5 17 4 16zM8.5 12.5L16 4"/>', arrow: '<path d="M4 16L16 4M9 4h7v7"/>',
  text: '<path d="M4 5V4h12v1M10 4v12M8 16h4"/>', note: '<path d="M3 4h14v9H9l-4 3.5V13H3z"/>', ruler: '<path d="M3 13L13 3l4 4L7 17zM6 10l1.5 1.5M8.500 7.500L10 9M11 5l1.500 1.500"/>', magnet: '<path d="M5 4v6a5 5 0 0 0 10 0V4h-3v6a2 2 0 0 1-4 0V4zM5 7h3M12 7h3"/>', lock: '<rect x="4.500" y="9" width="11" height="7.500" rx="1.500"/><path d="M7 9V6.500a3 3 0 0 1 6 0V9"/>', eye: '<path d="M2.500 10S5 5 10 5s7.500 5 7.500 5S15 15 10 15s-7.500-5-7.500-5z"/><circle cx="10" cy="10" r="2.200"/>', undo: '<path d="M7 4L3.500 7.500 7 11M3.500 7.500H12a4.500 4.500 0 0 1 0 9H8"/>', trash: '<path d="M4 6h12M8 6V4h4v2M5.500 6l.8 10.500h7.400L14.500 6"/>',
});
const NAMES = {trend: 'Линия тренда', ray: 'Луч', hline: 'Горизонтальная линия', vline: 'Вертикальная линия', channel: 'Параллельный канал', fib: 'Коррекция Фибоначчи', rect: 'Прямоугольник', ellipse: 'Эллипс', triangle: 'Треугольник', brush: 'Кисть', arrow: 'Стрелка', text: 'Текст', note: 'Заметка', ruler: 'Линейка'};
const GROUPS = [['trend', 'ray', 'hline', 'vline', 'channel'], ['fib'], ['rect', 'ellipse', 'triangle'], ['brush', 'arrow'], ['text', 'note'], ['ruler']], POINTS = {hline: 1, vline: 1, text: 1, note: 1, channel: 3, triangle: 3, brush: 0}, FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618];
const COLORS = ['#2E8BFF', '#00BD7E', '#FF6467', '#F5B83D', '#A46BFF', '#FF8A00', '#9C9C9C'], D = T.draws = {tool: null, item: null, making: null};
const home = symbol => T.test ? T.test.draws ||= [] : (T.S.draws[symbol] ||= []);
T.items = (symbol = chart.symbol) => T.test && symbol === T.test.symbol ? [...home(symbol), ...T.test.orders, ...T.test.open] : home(symbol);
const isOrder = q => !!T.test && T.test.orders.includes(q), isOpen = q => !!T.test && T.test.open.includes(q);
// ---- отмена: снимки списка рисунков ----
let past = []; const snap = () => { past.push([T.test?.id, chart.symbol, JSON.stringify(home(chart.symbol)), T.test ? JSON.stringify(T.test.orders) : null]); if (past.length > 80) past.shift(); };
const undo = () => { const q = past.pop(); if (!q) return; if (q[0] !== T.test?.id || q[1] !== chart.symbol) return undo(); const L = JSON.parse(q[2]); if (T.test) { T.test.draws = L; const O = JSON.parse(q[3]); T.test.orders = O.filter(o => T.test.orders.some(x => x.id === o.id) || !T.test.open.concat(T.test.closed).some(x => x.id === o.id)); } else T.S.draws[chart.symbol] = L; D.item = T.items().find(x => x.id === D.item?.id) || null; done(); };
const done = () => { T.keep(); chart.draw(); T.side?.(); };
const X = (c, t) => c.x(c.indexAt(t)), hex = (color, a) => color + Math.round(a * 255).toString(16).padStart(2, '0');

// ---- чем закончилась позиция: по минутам, обе цены в одной минуте — стоп ----
const kept = new WeakMap();
T.outcome = q => {
  const Y = T.loaded(q.symbol), M = T.store[q.symbol]?.[Y.at(-1)], key = [q.t, q.entry, q.stop, q.take, T.cut, Y.length, M?.n, M?.c[M.n - 1]].join(), old = kept.get(q); if (old?.key === key) return old;
  const r = {key, state: 'ждёт входа'}; let prev; kept.set(q, r);
  for (const y of Y) { const m = T.store[q.symbol][y]; if (m.t[m.n - 1] < q.t) continue; let a = 0, b = m.n; while (a < b) { const k = (a + b) >> 1; if (m.t[k] < q.t) a = k + 1; else b = k; }
    for (; a < m.n && m.t[a] < T.cut; a++) { const x = {t: m.t[a], o: m.o[a], h: m.h[a], l: m.l[a]}; if (r.from === undefined) { if (T.core.reached(q, x, prev)) { r.from = x.t; r.state = 'открыта'; } prev = m.c[a]; continue; } const h = T.core.hit(q, x); if (h) { r.to = x.t; r.hit = h; r.state = h === 'stop' ? 'сработал стоп' : 'сработал тейк'; return r; } } }
  return r;
};

// ---- рисование ----
const tagBox = (ctx, x, y, text, back, c, front = '#FFFFFF') => { const w = ctx.measureText(text).width + 12; x = Math.max(2, Math.min(c.W - w - 2, x - w / 2)); ctx.fillStyle = back; ctx.beginPath(); ctx.roundRect(x, y - 9, w, 18, 4); ctx.fill(); ctx.fillStyle = front; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, x + 6, y + 0.5); };
const pips = (s, a, b) => (Math.abs(a - b) / T.ASSETS[s].pip).toFixed(1);
const position = (ctx, c, q, on) => {
  const open = isOpen(q), a = X(c, q.t), b = X(c, q.t2), e = c.y(q.entry), s = c.y(q.stop), t = c.y(q.take), first = q.firstStop ?? q.stop;
  ctx.fillStyle = 'rgba(240,48,74,.24)'; ctx.fillRect(a, Math.min(e, s), b - a, Math.abs(s - e)); ctx.fillStyle = 'rgba(0,166,126,.26)'; ctx.fillRect(a, Math.min(e, t), b - a, Math.abs(t - e)); ctx.fillStyle = c.color('axis'); ctx.fillRect(a, e - 0.5, b - a, 1);
  if (!T.test) { const r = T.outcome(q); if (r.from !== undefined) { const x1 = X(c, r.from), y2 = c.y(r.hit === 'stop' ? q.stop : r.hit ? q.take : c.bars.c[c.bars.n - 1]), x2 = r.to !== undefined ? X(c, r.to) : c.x(c.bars.n - 1); ctx.strokeStyle = c.color('draw'); ctx.setLineDash([4, 3]); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x1, e); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = c.color('draw'); ctx.beginPath(); ctx.arc(x1, e, 3, 0, 7); ctx.arc(x2, y2, 3, 0, 7); ctx.fill(); } }
  const mid = (a + b) / 2, up = t < e ? -1 : 1, R = Math.abs(q.take - q.entry) / Math.abs(q.entry - first), be = q.stop === q.entry;
  tagBox(ctx, mid, t + up * 11, `Тейк ${T.price(q.symbol, q.take)} · ${pips(q.symbol, q.take, q.entry)} п · ${isFinite(R) ? R.toFixed(2) : '—'}R`, '#00A67E', c); tagBox(ctx, mid, s - up * 11, be ? `Безубыток ${T.price(q.symbol, q.stop)}` : `Стоп ${T.price(q.symbol, q.stop)} · ${pips(q.symbol, q.stop, q.entry)} п`, '#E32942', c);
  if (T.test) tagBox(ctx, Math.max(a + 40, 40), e, open ? 'В сделке' : 'Ордер', '#56647A', c);
  if (on) for (const [x, y, lock] of [[a, t], [a, s], [b, e], [a, e, open]]) if (!lock) grip(ctx, x, y, c);
};
const grip = (ctx, x, y, c) => { ctx.fillStyle = c.color('chart'); ctx.strokeStyle = c.color('accent'); ctx.lineWidth = 1.6; ctx.fillRect(x - 3.5, y - 3.5, 7, 7); ctx.strokeRect(x - 3.5, y - 3.5, 7, 7); };
const rayEnd = (a, b, W) => { const dx = b[0] - a[0], dy = b[1] - a[1]; if (!dx && !dy) return b; const k = 5000 / Math.hypot(dx, dy); return [a[0] + dx * k, a[1] + dy * k]; };
const wrap = q => String(q.text || '').split('\n');
const shape = (ctx, c, q, on) => {
  if (q.type === 'pos') return position(ctx, c, q, on);
  const P = q.pts.map(p => [X(c, p.t), c.y(p.p)]), [a, b, d] = P, line = L => { ctx.beginPath(); L.forEach(p => ctx.lineTo(...p)); ctx.stroke(); }; ctx.strokeStyle = q.color; ctx.fillStyle = hex(q.color, 0.13); ctx.lineWidth = q.width; ctx.lineJoin = ctx.lineCap = 'round'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; const font = ctx.font;
  if (q.type === 'hline') { line([[0, a[1]], [c.W, a[1]]]); ctx.fillStyle = q.color; ctx.textAlign = 'right'; ctx.fillText(T.price(c.symbol, q.pts[0].p), c.W - 6, a[1] - 9); } else if (q.type === 'vline') line([[a[0], 0], [a[0], c.H]]);
  else if (q.type === 'text' || q.type === 'note') { ctx.font = ctx.font.replace(/\d+px/, (q.type === 'text' ? 10 + q.width * 2 : 12) + 'px'); const L = wrap(q), h = q.type === 'text' ? 13 + q.width * 2 : 17, w = Math.max(20, ...L.map(x => ctx.measureText(x).width)); q.type === 'note' && (ctx.fillStyle = c.color('panel'), ctx.lineWidth = 1.4, ctx.beginPath(), ctx.roundRect(a[0] + 8, a[1] - h * L.length - 18, w + 18, h * L.length + 10, 8), ctx.fill(), ctx.stroke(), line([a, [a[0] + 14, a[1] - 8]])); ctx.fillStyle = q.type === 'note' ? c.color('text') : q.color; L.forEach((x, i) => q.type === 'note' ? ctx.fillText(x, a[0] + 17, a[1] - h * (L.length - i) - 4) : ctx.fillText(x, a[0], a[1] + i * h)); q.size = [w, h * L.length]; }
  else if (q.type === 'brush') line(P); else if (!b) line([a, a]); else if (q.type === 'trend') line([a, b]); else if (q.type === 'ray') line([a, rayEnd(a, b)]);
  else if (q.type === 'arrow') { line([a, b]); const g = Math.atan2(b[1] - a[1], b[0] - a[0]), s = 8 + q.width * 2; line([[b[0] - s * Math.cos(g - 0.5), b[1] - s * Math.sin(g - 0.5)], b, [b[0] - s * Math.cos(g + 0.5), b[1] - s * Math.sin(g + 0.5)]]); }
  else if (q.type === 'rect') { ctx.beginPath(); ctx.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]); ctx.fill(); ctx.stroke(); } else if (q.type === 'ellipse') { ctx.beginPath(); ctx.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  else if (q.type === 'triangle') { ctx.beginPath(); P.forEach(p => ctx.lineTo(...p)); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (q.type === 'channel') { line([a, b]); if (d) { const dy = d[1] - (a[1] + (b[1] - a[1]) * ((d[0] - a[0]) / (b[0] - a[0] || 1))), A = [a[0], a[1] + dy], E = [b[0], b[1] + dy]; ctx.beginPath(); [a, b, E, A].forEach(p => ctx.lineTo(...p)); ctx.fill(); line([A, E]); ctx.setLineDash([5, 5]); ctx.lineWidth = 1; line([[a[0], a[1] + dy / 2], [b[0], b[1] + dy / 2]]); ctx.setLineDash([]); } }
  else if (q.type === 'fib') { const [p, r] = q.pts, x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]); ctx.globalAlpha = 0.5; ctx.setLineDash([4, 4]); line([a, b]); ctx.setLineDash([]); ctx.globalAlpha = 1; let was = null; for (const k of FIB) { const v = r.p + (p.p - r.p) * k, y = c.y(v); ctx.strokeStyle = q.color; ctx.lineWidth = q.width; line([[x1, y], [x2, y]]); if (was !== null && k <= 1) { ctx.fillStyle = hex(q.color, 0.05 + 0.05 * (k * 10 % 2)); ctx.fillRect(x1, was, x2 - x1, y - was); } if (was === null || Math.abs(y - was) > 12) { ctx.fillStyle = q.color; ctx.textAlign = x1 > 120 ? 'right' : 'left'; ctx.fillText(`${String(k).replace('.', ',')}  ${T.price(c.symbol, v)}`, x1 > 120 ? x1 - 6 : x2 + 6, y); } was = y; } }
  else if (q.type === 'ruler') { const [p, r] = q.pts, up = r.p >= p.p, color = c.color(up ? 'up' : 'dn'); ctx.fillStyle = hex(color, 0.15); ctx.strokeStyle = color; ctx.beginPath(); ctx.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]); ctx.fill(); line([[(a[0] + b[0]) / 2, a[1]], [(a[0] + b[0]) / 2, b[1]]]); line([[a[0], (a[1] + b[1]) / 2], [b[0], (a[1] + b[1]) / 2]]); const n = Math.round(c.indexAt(r.t) - c.indexAt(p.t)), m = Math.abs(r.t - p.t), sign = up ? '+' : '−'; tagBox(ctx, (a[0] + b[0]) / 2, b[1] + (up ? -14 : 14), `${sign}${pips(c.symbol, p.p, r.p)} п · ${sign}${Math.abs((r.p / p.p - 1) * 100).toFixed(2)} % · ${Math.abs(n)} св. · ${m >= 1440 ? Math.floor(m / 1440) + ' д ' : ''}${Math.floor(m % 1440 / 60)} ч ${Math.round(m % 60)} мин`, color, c, '#0A0A0A'); }
  ctx.font = font; if (on && q.type !== 'brush') P.forEach(p => grip(ctx, ...p, c));
};
T.drawItems = (ctx, c) => {
  c.tags = null; if (T.S.hiddenDraws || !c.bars.n) return; const mine = c === chart || c.photo;
  for (const q of T.items(c.symbol)) { ctx.save(); shape(ctx, c, q, mine && !c.photo && q === D.item); ctx.restore(); }
  if (c === chart) { if (D.making) { ctx.save(); shape(ctx, c, D.making, true); ctx.restore(); } if (D.item?.type === 'pos') c.tags = [[D.item.take, '#00A67E'], [D.item.stop, '#E32942'], [D.item.entry, '#56647A']]; bubble(); }
};
chart.layers.push(T.drawItems); T.shared.push(T.drawItems);

// ---- маленькая панель у выделенного рисунка ----
const small = T.el('<div class="bubble hidden"></div>'); $('stage').append(small); let shown = '';
const bounds = q => { if (q.type === 'pos') { const Y = [q.entry, q.stop, q.take].map(p => chart.y(p)); return [X(chart, q.t), Math.min(...Y) - 22, X(chart, q.t2)]; } const P = q.pts.map(p => [X(chart, p.t), chart.y(p.p)]); if (q.type === 'hline') return [chart.W / 2, P[0][1], chart.W / 2]; if (q.type === 'vline') return [P[0][0], 60, P[0][0]]; const lift = q.type === 'note' ? q.size?.[1] + 18 : 0; return [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])) - lift, Math.max(...P.map(p => p[0]))]; };
const bubble = () => {
  const q = D.item, key = q ? [q.id, q.color, q.width, isOpen(q)].join() : ''; small.classList.toggle('hidden', !q || !!D.drag || !T.items().includes(q)); if (!q) return shown = '';
  if (key !== shown) { shown = key; const b = (a, i, t) => `<button class="btn" data-a="${a}" title="${t}">${T.icon(i)}</button>`; small.innerHTML = q.type === 'pos' ? b('edit', 'gear', 'Числа') + (isOpen(q) ? '' : b('del', 'trash', 'Удалить')) : `<input type="color" value="${q.color}" title="Цвет" style="width:30px"><button class="btn" data-a="wide" title="Толщина">${q.width} px</button>` + b('edit', 'gear', 'Точные цены') + b('del', 'trash', 'Удалить'); }
  const [l, t, r] = bounds(q); small.style.left = Math.max(4, Math.min(chart.W - 190, (l + r) / 2 - 60)) + 'px'; small.style.top = Math.max(4, Math.min(chart.H - 44, t - 48)) + 'px';
};
small.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a, q = D.item; if (!a || !q) return; if (a === 'del') T.removeItem(q); if (a === 'edit') edit(q); if (a === 'wide') { snap(); q.width = q.width % 4 + 1; done(); } };
small.oninput = e => { snap(); D.item.color = e.target.value; T.S.pen = e.target.value; done(); };
T.removeItem = q => { if (isOpen(q) || !T.items().includes(q)) return; snap(); if (isOrder(q)) T.test.orders = T.test.orders.filter(x => x !== q); else { const L = home(chart.symbol); L.splice(L.indexOf(q), 1); } if (D.item === q) { D.item = null; if (T.sideItem) T.panel(null); } done(); };
const edit = q => {
  if (q.type === 'pos') return T.openPosition(q); const word = q.type === 'text' || q.type === 'note';
  const w = T.window(NAMES[q.type], (word ? `<textarea class="field" data-text style="width:320px;max-width:100%;height:90px;padding:10px">${T.esc(q.text || '')}</textarea>` : '') + (q.type === 'brush' ? '' : q.pts.map((p, i) => `<label class="row"><span>${q.type === 'vline' ? 'Время' : 'Цена' + (q.pts.length > 1 ? ' ' + (i + 1) : '')}</span>${q.type === 'vline' ? T.stamp(Math.round(p.t)) : `<input class="field" data-i="${i}" value="${T.price(chart.symbol, p.p)}">`}</label>`).join('')) + '<button class="main" style="margin-top:12px" data-ok>Готово</button>');
  let first = true; w.box.oninput = e => { if (first) { snap(); first = false; } const i = e.target.dataset.i, v = parseFloat(e.target.value.replace(',', '.')); if (i !== undefined && v > 0) q.pts[i].p = v; if ('text' in e.target.dataset) q.text = e.target.value; done(); }; w.box.querySelector('[data-ok]').onclick = w.close; w.box.querySelector('textarea')?.focus();
};

// ---- столбец инструментов ----
const icon = (id, i, t, on, more) => `<button class="tool ${on ? 'on' : ''} ${more ? 'many' : ''}" data-t="${id}" title="${t}">${T.icon(i)}</button>`;
const bar = () => { const S = T.S; $('tools').innerHTML = icon('cursor', 'cursor', 'Курсор', !D.tool) + '<hr>' + GROUPS.map((g, k) => { const x = g.includes(D.tool) ? D.tool : S.tools[k] || g[0]; return icon('g' + k, x, NAMES[x], D.tool === x, g.length > 1); }).join('') + '<hr>' + icon('magnet', 'magnet', 'Магнит', S.magnet) + icon('lock', 'lock', 'Замок: рисунки не двигаются', S.locked) + icon('eye', 'eye', 'Спрятать рисунки', S.hiddenDraws) + icon('undo', 'undo', 'Отменить') + icon('trash', 'trash', 'Удалить все рисунки'); };
const pickTool = x => { D.tool = x; D.making = null; D.item = null; if (x) T.S.hiddenDraws = false; bar(); chart.draw(); };
$('tools').onclick = e => {
  const b = e.target.closest('[data-t]'), t = b?.dataset.t; if (!t) return;
  if (t[0] === 'g' && t.length === 2) { const g = GROUPS[t[1]], x = T.S.tools[t[1]] || g[0]; pickTool(x); if (g.length > 1) T.menu($('tools').querySelector(`[data-t="${t}"]`), g.map(q => `<button data-q="${q}">${T.icon(q)}${NAMES[q]}</button>`).join(''), d => { T.S.tools[t[1]] = d.q; T.keep(); pickTool(d.q); }); return; }
  if (t === 'cursor') return pickTool(null); if (t === 'undo') return undo();
  if (t === 'trash') { if (!home(chart.symbol).length) return; const w = T.window('Удалить все рисунки?', '<button class="main" data-yes>Удалить</button>'); w.box.querySelector('[data-yes]').onclick = () => { snap(); home(chart.symbol).length = 0; D.item = null; w.close(); done(); }; return; }
  const k = {magnet: 'magnet', lock: 'locked', eye: 'hiddenDraws'}[t]; T.S[k] = !T.S[k]; if (T.S.hiddenDraws) D.item = null; bar(); done();
};

// ---- нажатия ----
const dist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
const handles = q => { if (q.type !== 'pos') return q.type === 'brush' ? [] : q.pts.map((p, i) => [X(chart, p.t), chart.y(p.p), i]); const a = X(chart, q.t), b = X(chart, q.t2); return [[a, chart.y(q.take), 'take'], [a, chart.y(q.stop), 'stop'], [b, chart.y(q.entry), 't2']]; };
const grab = (m, r) => {                                                         // что под пальцем: [рисунок, ручка | 'all']
  const L = T.items(), list = D.item && L.includes(D.item) ? [D.item, ...[...L].reverse()] : [...L].reverse(), p = [m.x, m.y];
  if (D.item && L.includes(D.item)) { const h = handles(D.item).map(h => [Math.hypot(h[0] - p[0], h[1] - p[1]), h[2]]).sort((a, b) => a[0] - b[0])[0]; if (h && h[0] < r + 4) return [D.item, h[1]]; }
  for (const q of list) {
    if (q.type === 'pos') { const a = X(chart, q.t), b = X(chart, q.t2), t = chart.y(q.take), s = chart.y(q.stop); if (p[0] < a - r || p[0] > b + r) continue; if (Math.abs(p[1] - t) < r && p[0] <= b) return [q, 'take']; if (Math.abs(p[1] - s) < r && p[0] <= b) return [q, 'stop']; if (Math.abs(p[0] - b) < r && p[1] > Math.min(s, t) && p[1] < Math.max(s, t)) return [q, 't2']; if (p[1] > Math.min(s, t) && p[1] < Math.max(s, t)) return [q, 'all']; continue; }
    const P = q.pts.map(x => [X(chart, x.t), chart.y(x.p)]), [a, b, d] = P; let near = Infinity;
    if (q.type === 'hline') near = Math.abs(p[1] - a[1]); else if (q.type === 'vline') near = Math.abs(p[0] - a[0]); else if (q.type === 'text') near = p[0] > a[0] - 4 && p[0] < a[0] + (q.size?.[0] || 40) + 4 && p[1] > a[1] - 12 && p[1] < a[1] + (q.size?.[1] || 14) ? 0 : Infinity; else if (q.type === 'note') near = p[0] > a[0] - 6 && p[0] < a[0] + (q.size?.[0] || 40) + 28 && p[1] > a[1] - (q.size?.[1] || 14) - 20 && p[1] < a[1] + 6 ? 0 : Infinity;
    else if (q.type === 'ray') near = dist(p, a, rayEnd(a, b)); else if (q.type === 'fib') { for (const k of FIB) { const y = chart.y(q.pts[1].p + (q.pts[0].p - q.pts[1].p) * k); near = Math.min(near, dist(p, [a[0], y], [b[0], y])); } }
    else if (q.type === 'rect' || q.type === 'ruler') near = Math.min(dist(p, a, [b[0], a[1]]), dist(p, [b[0], a[1]], b), dist(p, b, [a[0], b[1]]), dist(p, [a[0], b[1]], a)); else if (q.type === 'ellipse') { const rx = Math.abs(b[0] - a[0]) / 2 || 1, ry = Math.abs(b[1] - a[1]) / 2 || 1; near = Math.abs(Math.hypot((p[0] - (a[0] + b[0]) / 2) / rx, (p[1] - (a[1] + b[1]) / 2) / ry) - 1) * Math.min(rx, ry); }
    else { for (let i = 1; i < P.length - (q.type === 'channel' ? 1 : 0); i++) near = Math.min(near, dist(p, P[i - 1], P[i])); if (q.type === 'triangle') near = Math.min(near, dist(p, d, a)); if (q.type === 'channel' && d) { const dy = d[1] - (a[1] + (b[1] - a[1]) * ((d[0] - a[0]) / (b[0] - a[0] || 1))); near = Math.min(near, dist(p, [a[0], a[1] + dy], [b[0], b[1] + dy])); } }
    if (near < r) return [q, 'all'];
  }
  return null;
};
const place = (m, e, from) => {                                                  // точка под мышью: ровный угол и магнит
  let {x, y} = m; if (e.shiftKey && from) { const a = X(chart, from.t), b = chart.y(from.p), d = Math.hypot(x - a, y - b), g = Math.round(Math.atan2(y - b, x - a) / (Math.PI / 4)) * Math.PI / 4; x = a + d * Math.cos(g); y = b + d * Math.sin(g); }
  let i = chart.i(x), p = chart.p(y); if (T.S.magnet) { const k = Math.round(i), B = chart.bars; if (k >= 0 && k < B.n) { const q = ['o', 'h', 'l', 'c'].map(z => B[z][k]).sort((a, b) => Math.abs(chart.y(a) - y) - Math.abs(chart.y(b) - y))[0]; if (Math.abs(chart.y(q) - y) < 26) { p = q; i = k; } } } return {t: chart.timeAt(i), p};
};
const stage = $('stage'), other = e => e.target !== chart.canvas || e.button || !chart.bars.n || T.agent?.pick || T.replay?.picking || T.picking; let tap = [0, null];
const round = p => +p.toFixed(T.ASSETS[chart.symbol].digits), finish = () => { const q = D.making; D.making = null; if (q.type !== 'brush') q.pts.forEach(p => p.p = round(p.p)); snap(); home(chart.symbol).push(q); D.item = q; D.tool = null; bar(); done(); if (q.type === 'text' || q.type === 'note') edit(q); };
stage.addEventListener('pointerdown', e => {
  if (other(e)) return; const m = chart.zone(e); if (m.at !== 'plot' || m.y > chart.H) return; const r = e.pointerType === 'touch' ? 14 : 6;
  if (D.tool) {
    e.stopPropagation(); chart.canvas.setPointerCapture?.(e.pointerId); const need = POINTS[D.tool] ?? 2, q = D.making;
    if (!q) { const p = place(m, e); D.making = {id: Date.now() + Math.random(), type: D.tool, pts: need === 1 || !need ? [p] : [p, {...p}], color: T.S.pen || COLORS[0], width: 2, ...(need === 1 && D.tool !== 'hline' && D.tool !== 'vline' ? {text: 'Текст'} : {})}; D.from = m; D.step = 1; if (need === 1) finish(); }
    else { D.from = m; D.second = true; q.pts[q.pts.length - 1] = place(m, e, q.pts.at(-2)); } chart.draw(); return;
  }
  const g = T.S.hiddenDraws ? null : grab(m, r), now = Date.now(); if (g && tap[1] === g[0] && now - tap[0] < 380) { e.stopPropagation(); tap = [0, null]; return edit(g[0]); } tap = [now, g?.[0] || null];
  if (!g) { if (D.item) { D.item = null; chart.draw(); } return; }
  e.stopPropagation(); chart.canvas.setPointerCapture?.(e.pointerId); D.item = g[0]; if (!T.S.locked) D.drag = {q: g[0], part: g[1], m, i: chart.i(m.x), p: chart.p(m.y), was: JSON.parse(JSON.stringify(g[0])), moved: false}; chart.draw(); T.side?.();
}, true);
stage.addEventListener('pointermove', e => {
  if (T.agent?.pick || T.replay?.picking || T.picking) return; const m = chart.zone(e);
  if (D.making) { e.stopPropagation(); chart.mouse = m; const q = D.making; if (q.type === 'brush') { if (e.buttons) q.pts.push(place(m, {})); } else q.pts[q.pts.length - 1] = place(m, e, q.pts.at(-2)); return chart.draw(); }
  const d = D.drag; if (!d) { if (!e.buttons && e.target === chart.canvas && m.at === 'plot') setTimeout(() => { if (D.tool) chart.canvas.style.cursor = 'crosshair'; else if (!T.S.hiddenDraws && grab(m, 6)) chart.canvas.style.cursor = T.S.locked ? 'pointer' : 'move'; }); return; }
  e.stopPropagation(); chart.mouse = m; if (!d.moved) { if (Math.hypot(m.x - d.m.x, m.y - d.m.y) < 3) return; d.moved = true; snap(); }
  const q = d.q, w = d.was, di = chart.i(m.x) - d.i, dp = chart.p(m.y) - d.p, shift = t => chart.timeAt(chart.indexAt(t) + di), pip = T.ASSETS[chart.symbol].pip;
  if (q.type === 'pos') {
    const way = q.side === 'long' ? 1 : -1, open = isOpen(q); let p = round(place(m, {}).p);
    if (d.part === 'take') q.take = way * (p - q.entry) > pip ? p : round(q.entry + way * pip); else if (d.part === 'stop') { if (open) { const price = chart.bars.c[chart.bars.n - 1]; if (way * (price - p) > 0 && way * (q.take - p) > pip) q.stop = p; } else q.stop = way * (q.entry - p) > pip ? p : round(q.entry - way * pip); }
    else if (d.part === 't2') q.t2 = Math.max(q.t + chart.tf * 2, chart.timeAt(chart.i(m.x))); else if (!open) { for (const k of ['entry', 'stop', 'take']) q[k] = round(w[k] + dp); if (!isOrder(q)) { q.t = shift(w.t); q.t2 = shift(w.t2); } }
  } else if (d.part === 'all') q.pts = w.pts.map(x => ({t: shift(x.t), p: x.p + dp})); else q.pts[d.part] = place(m, e, q.pts[d.part ? d.part - 1 : 1]);
  chart.draw(); T.side?.();
}, true);
const up = e => {
  if (D.drag) { e.stopPropagation(); const moved = D.drag.moved; D.drag = null; if (moved) done(); else chart.draw(); return; }
  const q = D.making; if (!q || e.target !== chart.canvas) return; e.stopPropagation(); const m = chart.zone(e), need = POINTS[q.type] ?? 2; if (q.type === 'brush') return q.pts.length > 2 ? finish() : (D.making = null, chart.draw());
  const far = Math.hypot(m.x - D.from.x, m.y - D.from.y) > 8; if (!D.second && !far) return; D.second = false; if (q.pts.length < need) { q.pts.push({...q.pts.at(-1)}); return chart.draw(); } finish();
};
stage.addEventListener('pointerup', up, true); stage.addEventListener('pointercancel', () => { D.drag = null; if (D.making?.type === 'brush') D.making = null; }, true);
addEventListener('keydown', e => {
  if (e.target.matches?.('input, textarea, select') || document.querySelector('.dim, .page')) return;
  if (e.key === 'Escape') { if (D.making) { D.making = null; D.second = false; chart.draw(); } else if (D.tool) pickTool(null); else if (D.item) { D.item = null; chart.draw(); } }
  if ((e.key === 'Delete' || e.key === 'Backspace') && D.item) { e.preventDefault(); T.removeItem(D.item); }
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.code === 'KeyZ') { e.preventDefault(); undo(); }
});

// ---- поставить позицию одним нажатием ----
T.addPosition = (side, v = {}) => {
  const B = chart.bars; if (!B.n) return; const end = chart.atEnd || T.test, i = end ? B.n - 1 : Math.min(B.n - 1, Math.max(0, Math.round(chart.right - chart.W / chart.barW * 0.45))), way = side === 'long' ? 1 : -1, gap = Math.max((chart.hi - chart.lo) * 0.09, T.ASSETS[chart.symbol].pip * 2), entry = v.entry ?? B.c[i];
  // вход ищется со следующей минуты после закрытия свечи, на которой стоит позиция
  const t = T.test ? T.cut : Math.min(chart.timeAt(i + 1), T.cut === Infinity ? Infinity : T.cut), q = {id: Date.now(), type: 'pos', side, symbol: chart.symbol, t, t2: chart.timeAt(chart.indexAt(t) + Math.max(8, Math.min(40, 150 / chart.barW))), entry: round(entry), stop: round(v.stop ?? entry - way * gap), take: round(v.take ?? entry + way * gap * 2)};
  snap(); T.S.hiddenDraws = false; if (T.test) T.test.orders.push(q); else home(chart.symbol).push(q); D.item = q; D.tool = null; bar(); if (end && chart.right < chart.indexAt(q.t2)) { chart.right = chart.indexAt(q.t2) + 2; chart.changed(); } done(); return q;
};
const open = T.open; T.open = async (s, tf) => { if (s !== chart.symbol) { D.item = D.making = null; if (T.sideItem) T.panel(null); } await open(s, tf); bar(); }; bar();
}
