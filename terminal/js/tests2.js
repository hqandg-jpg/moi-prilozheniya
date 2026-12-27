// Бэктест: ход времени, ордера, сделки, статистика. Сам счёт сделок — в core.js, одна функция на шаги, прыжки и любой таймфрейм.
{
const C = T.core, pip = s => T.ASSETS[s].pip, $$ = x => T.money(x), sign = x => (x < 0 ? '−' : '+') + $$(Math.abs(x)), ru = (x, n = 2) => x.toFixed(n).replace('.', ',').replace('-', '−');
T.ICONS.goto = '<path d="M4 10h11M11 5.500L15.500 10 11 14.500"/>';
T.test = null; T.balance = C.balance; T.balances = C.balances;
const fix = t => { t.pip = pip(t.symbol); t.contract = +t.contract || T.costs(t.symbol).contract; t.draws ||= []; return t; };
// открытая сделка или ордер при заданном риске
T.tradePreview = q => {
  const t = T.test, d = q.risk ? q : C.enter(t, q, 1, 0), left = q.risk ? q.left : 1, a = C.money(t, d, d.stop, left), b = C.money(t, d, d.take, left), first = Math.abs(d.entry - d.firstStop) / t.pip; if (!(first > 0)) return {error: 'Стоп стоит на цене входа'};
  return {size: d.size * left, loss: -a.result, win: b.result, stopPips: Math.abs(d.entry - d.stop) / t.pip, takePips: Math.abs(d.take - d.entry) / t.pip, ratio: Math.abs(d.take - d.entry) / Math.abs(d.entry - d.firstStop), sum: C.notional(t.symbol, d.size * left, d.entry, t.contract)};
};
T.tradeMoney = (o, risk) => { const d = C.enter(T.test, o, risk, 0), a = C.money(T.test, d, o.stop), b = C.money(T.test, d, o.take); return {loss: a.result, win: b.result, costs: a.fee + a.slip}; };

// ---- ход времени: каждая минута проходит через один и тот же счёт ----
let busy = false, timer = 0, speed = 1, step = 0;
const each = function* (s, from, to) { for (const y of T.loaded(s)) { const m = T.store[s][y]; if (m.t[m.n - 1] < from) continue; let a = 0, b = m.n; while (a < b) { const k = (a + b) >> 1; if (m.t[k] < from) a = k + 1; else b = k; } for (; a < m.n && m.t[a] < to; a++) yield {t: m.t[a], o: m.o[a], h: m.h[a], l: m.l[a], c: m.c[a]}; } };
const before = (s, t) => { const p = T.prev(s, t); if (p === null) return undefined; for (const m of each(s, p, p + 1)) return m.c; };
const show = t => { const X = T.test; X.t = t; T.setCut(t); for (const q of [...X.orders, ...X.open]) if (q.t2 < t) q.t2 = t; chart.bars = T.bars(chart.symbol, chart.tf); const last = chart.bars.n - 1; if (last > chart.right - 3 || last < chart.right - chart.W / chart.barW) chart.right = last + chart.space; chart.changed(); T.draw(); T.side?.(); paint(); T.keep(); };
const go = async to => {
  const X = T.test; if (!X || busy) return; busy = true; to = Math.min(to, X.to);
  try {
    let prev = before(X.symbol, X.t);
    for (const m of each(X.symbol, X.t, to)) {
      for (const d of [...X.open]) { const h = m.t > d.openedAt && C.hit(d, m); if (h) { C.leave(X, d, d[h], m.t, h === 'stop' ? 'стоп' : 'тейк'); X.open = X.open.filter(x => x !== d); if (T.draws.item === d) T.draws.item = null; } }
      const L = X.orders.filter(o => m.t >= o.t && C.reached(o, m, prev));
      if (L.length) { pause(); show(m.t + 1); for (const o of L) { const risk = await T.confirmEntry(o); if (T.test !== X) return; X.orders = X.orders.filter(x => x !== o); if (T.draws.item === o) T.draws.item = null; if (risk) { const d = {...C.enter(X, o, risk, m.t), t: m.t}; X.open.push(d); T.draws.item = d; } show(m.t + 1); } }
      prev = m.c;
    }
    show(to);
  } finally { busy = false; }
};
const next = () => { const X = T.test, m = T.next(X.symbol, X.t); if (m === null || m >= X.to) { pause(); return go(X.to); } const k = step || Math.min(chart.tf, 1440); return go(T.start(X.symbol, k, m) + k); };
const pause = () => { clearInterval(timer); timer = 0; paint(); };
const jump = async id => {
  const X = T.test, s = X.symbol, m = T.next(s, X.t); if (m === null) return; pause(); if (id === 'hour') return go(m + 60); if (id === 'four') return go(m + 240);
  if (id === 'day' || id === 'week') {
    const k = id === 'day' ? 1440 : 10080, now = T.start(s, k, m); if (m > X.t && now > T.start(s, k, X.t - 1)) return go(m);
    let t = m; while (t !== null && T.start(s, k, t) === now) t = T.next(s, Math.max(t + 1, Math.min(t + 60, now + k)));
    if (t === null) return go(X.to); while (T.prev(s, t) !== null && T.start(s, k, T.prev(s, t)) > now) t = T.prev(s, t); return go(t);
  }
  const L = []; for (const q of T.S.ind.list) { const [h, i] = q.from.split(':'); for (let d = -1; d < 9; d++) { const day = Math.floor((X.t + d * 1440) / 1440) * 1440 + h * 60 + +i, t = day - C.shift(q.zone, day), n = T.next(s, t); if (t > X.t && n !== null && n - t < 60) L.push(t); } } go(L.length ? Math.min(...L) : X.to);
};

// ---- шапка и кнопки теста ----
let head = null, dock = null;
const price = () => chart.bars.c[chart.bars.n - 1];
const floating = d => d.parts.reduce((s, p) => s + p.result, 0) + C.money(T.test, d, price(), d.left).result;
const paint = () => {
  head?.remove(); dock?.remove(); const X = T.test; if (!X) return; const c = T.clock(X.t), open = X.open.reduce((s, d) => s + floating(d), 0), b = (a, i, t) => `<button class="btn" data-a="${a}" title="${t}">${T.icon(i)}</button>`;
  head = T.el(`<div class="banner"><b>${T.esc(X.name)}</b><span>Счёт <b>${$$(C.balance(X))}</b></span><span>Открыто <b class="${open < 0 ? 'neg' : 'pos'}">${sign(open)}</b></span><span>Сделок <b>${X.closed.length}</b></span><button class="btn" style="height:28px" data-a="stats">Статистика</button><button class="btn neg" style="height:28px" data-a="exit">Закрыть</button></div>`);
  const d = X.open.includes(T.draws.item) ? T.draws.item : X.open[0], ahead = d && (d.side === 'long' ? price() > d.entry : price() < d.entry);
  dock = T.el(`<div class="dock">${b('play', timer ? 'pause' : 'play', 'Играть, пробел')}${b('next', 'next', 'Вперёд')}<button class="btn" data-a="speed" title="Скорость">${speed}×</button><button class="btn" data-a="step" title="Шаг">${step ? step + ' мин' : 'Шаг: график'}</button><button class="btn" data-a="jump">Перейти к</button><b style="padding:0 6px">${c.d} ${T.MONTHS[c.mo]} ${c.y} ${T.two(c.h)}:${T.two(c.m)}</b>${X.t >= X.to ? '<span>Период закончился</span>' : ''}${d ? `<button class="btn" data-a="be" ${ahead && d.stop !== d.entry ? '' : 'disabled'}>В безубыток</button><button class="btn" data-a="half">Закрыть половину</button><button class="btn" data-a="shut">Закрыть сделку</button>` : ''}</div>`);
  head.onclick = dock.onclick = e => {
    const x = e.target.closest('[data-a]'), a = x?.dataset.a; if (!a || busy) return;
    if (a === 'play') timer ? pause() : (timer = setInterval(() => { if (!busy) next(); }, 1000 / speed), paint()); if (a === 'next') { pause(); next(); }
    if (a === 'speed') { const L = [1, 2, 3, 5, 10]; speed = L[(L.indexOf(speed) + 1) % 5]; if (timer) { clearInterval(timer); timer = setInterval(() => { if (!busy) next(); }, 1000 / speed); } paint(); }
    if (a === 'step') T.menu(x, [[0, 'Как график'], [1, '1 минута'], [5, '5 минут'], [15, '15 минут'], [30, '30 минут'], [60, '1 час']].map(([n, t]) => `<button data-n="${n}">${t}</button>`).join(''), q => { step = +q.n; paint(); });
    if (a === 'jump') T.menu(x, [['hour', 'Через час'], ['four', 'Через 4 часа'], ['session', 'Начало сессии'], ['day', 'Следующий день'], ['week', 'Следующая неделя']].map(([n, t]) => `<button data-n="${n}">${t}</button>`).join(''), q => jump(q.n));
    if (a === 'stats') { const t = X; T.leaveTest(); T.go('tests'); T.statsPage(document.querySelector('.page > div'), t); } if (a === 'exit') { T.leaveTest(); T.go('tests'); }
    if (a === 'be') { d.stop = d.entry; show(X.t); } if (a === 'half' || a === 'shut') { C.leave(X, d, price(), X.t - 1, 'вручную', a === 'half' ? d.left / 2 : d.left); if (!d.left) { X.open = X.open.filter(q => q !== d); if (T.draws.item === d) T.draws.item = null; } show(X.t); }
  };
  $('stage').append(head, dock);
};
T.runTest = async t => {
  fix(t); if (T.replay.on) T.replay.exit(); T.hideTrades(); if (!T.years(t.symbol).length) return T.window('Нет истории', `<p>Загрузите историю ${T.ASSETS[t.symbol].name} кнопкой «Данные»</p>`);
  T.source?.stop(); T.state?.('off'); T.go(null); T.panel(null); T.draws.item = null; if (T.flow) { T.flow = false; T.flowBar(); } await T.need(t.symbol, t.t - 40000); T.setCut(t.t); T.test = t; T.multi(); await T.open(t.symbol, T.S.tf); chart.toEnd(); show(t.t);
};
T.leaveTest = () => { if (!T.test) return; clearInterval(timer); timer = 0; T.test = null; T.draws.item = null; T.panel(null); T.setCut(Infinity); chart.bars = T.bars(chart.symbol, chart.tf); chart.toEnd(); T.draw(); paint(); T.multi(); T.connect?.(); };
const goPage = T.go; T.go = id => { if (id && T.test) T.leaveTest(); if (id) T.hideTrades(); goPage(id); };
addEventListener('keydown', e => { if (!T.test || e.target.matches?.('input, textarea') || document.querySelector('.dim, .page')) return; const a = {' ': 'play', ArrowRight: 'next'}[e.key]; if (a) { e.preventDefault(); e.stopImmediatePropagation(); dock.querySelector(`[data-a="${a}"]`).click(); } }, true);

// ---- новый тест: контракт индексов, комиссия биткоина в процентах, проверка дат ----
const create = T.newTest;
T.newTest = () => {
  if (!Object.keys(T.ASSETS).some(s => T.years(s).length)) return T.dataWindow(); create(); const box = [...document.querySelectorAll('.dim')].at(-1), $f = id => box.querySelector(`[data-f="${id}"]`), sel = $f('symbol'), start = box.querySelector('[data-go]'), was = start.onclick;
  if ([...sel.options].some(o => o.value === chart.symbol)) sel.value = chart.symbol; sel.closest('.row').insertAdjacentHTML('afterend', `<label class="row" data-c><span>Контракт, $ за пункт</span><select class="field" data-f="contract">${[1, 10, 20, 50].map(x => `<option ${x === 20 ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`); start.insertAdjacentHTML('beforebegin', '<p data-e style="color:var(--dnink);min-height:20px"></p>');
  const day = t => new Date(t * 60000).toISOString().slice(0, 10), sync = async () => { const s = sel.value; box.querySelector('[data-c]').hidden = !/^US/.test(s); $f('fee').previousElementSibling.textContent = s === 'BTCUSDT' ? 'Комиссия, % на входе и выходе' : 'Комиссия, $ за лот'; await T.need(s, Infinity).catch(() => {}); const M = T.store[s]?.[T.loaded(s).at(-1)]; if (M) { const z = M.t[M.n - 1]; $f('to').max = $f('from').max = day(z); $f('to').value = day(z); $f('from').value = day(z - 43200); } }; sel.onchange = sync; sync();
  start.onclick = () => { const a = Date.parse($f('from').value), b = Date.parse($f('to').value), first = Date.UTC(T.years(sel.value)[0], 0, 1), e = !(a > 0 && b > 0) ? 'Выберите даты' : a > b ? 'Дата начала позже конца' : a < first ? 'Так далеко истории нет' : !(parseFloat($f('balance').value) > 0) ? 'Впишите счёт' : ''; if (e) return box.querySelector('[data-e]').textContent = e; was(); fix(T.S.tests.at(-1)); T.keep(); };
};

// ---- статистика ----
T.testStats = t => { const s = C.stats(t); return !s.n ? {result: $$(0), count: 0} : {result: `<span class="${s.total < 0 ? 'neg' : 'pos'}">${sign(s.total)}</span><small style="display:block">${sign(s.part).replace('$', '')} % · ${ru(s.sumR)}R</small>`, count: `${s.n}<small style="display:block">${s.wins} прибыльных · ${s.losses} убыточных</small>`, winRate: `${ru(s.rate, 1)} %<small style="display:block">профит-фактор ${s.factor === null ? 'без убытков' : ru(s.factor)}</small>`, drawdown: `${$$(s.drop)}<small style="display:block">${ru(s.dropPart)} % от пика</small>`, avg: `<span class="pos">${$$(s.avgWin)}</span> / <span class="neg">${$$(s.avgLoss)}</span>`, r: ru(s.r) + 'R', streaks: `<span class="pos">${s.up} в плюс</span> · <span class="neg">${s.down} в минус</span>`, best: `<span class="${s.best < 0 ? 'neg' : 'pos'}">${sign(s.best)}</span> / <span class="${s.worst < 0 ? 'neg' : 'pos'}">${sign(s.worst)}</span>`}; };
const inside = (q, t) => { const z = t + C.shift(q.zone, t), m = ((z % 1440) + 1440) % 1440, f = x => { const [h, i] = x.split(':'); return h * 60 + +i; }, a = f(q.from), b = f(q.to); return a < b ? m >= a && m < b : m >= a || m < b; };
const session = t => { let name = 'Вне сессий'; for (const q of T.S.ind.list) if (inside(q, t)) name = q.name; return name; };
const table = (title, rows) => `<div class="card"><h3>${title}</h3><table><tr><th></th><th>Сделок</th><th>В плюс</th><th>R</th><th>$</th></tr>${rows.map(([n, L]) => `<tr><td>${T.esc(n)}</td><td>${L.length}</td><td>${L.length ? Math.round(L.filter(d => d.result > 0).length / L.length * 100) + ' %' : '—'}</td><td>${L.length ? ru(L.reduce((s, d) => s + d.r, 0)) : '—'}</td><td>${L.length ? sign(L.reduce((s, d) => s + d.result, 0)) : '—'}</td></tr>`).join('')}</table></div>`;
const page = T.statsPage;
T.csv = t => '\ufeff' + [['№', 'Тип', 'Вход', 'Выход', 'Время входа, UTC', 'Время выхода, UTC', 'Первый стоп', 'Тейк', 'Причина', 'R', 'Результат, $', 'Комиссия, $', 'Проскальзывание, $', 'Счёт, $', 'Сетап', 'Заметка'], ...t.closed.map((d, i) => { const u = x => new Date(x * 60000).toISOString().slice(0, 16).replace('T', ' '), n = x => x.toFixed(2).replace('.', ','), p = x => T.price(t.symbol, x).replace('.', ','); return [i + 1, d.side === 'long' ? 'Лонг' : 'Шорт', p(d.entry), p(d.exit), u(d.openedAt), u(d.closedAt), p(d.firstStop), p(d.take), d.why, n(d.r), n(d.result), n(d.fee), n(d.slip), n(d.balance), d.setup || '', d.note || '']; })].map(r => r.map(x => { x = String(x); if (/^[=+@]|^-\D/.test(x)) x = "'" + x; return /[;"\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; }).join(';')).join('\r\n');
T.statsPage = (el, t) => {
  fix(t); const all = t.closed, big = all.length > 400; page(el, big ? {...t, closed: all} : t); const L = all, names = [...T.S.ind.list.map(q => q.name), 'Вне сессий'], day = t => new Date((t + C.shift('America/New_York', t)) * 60000).getUTCDay();
  el.querySelector('header').insertAdjacentHTML('beforeend', '<button class="second" data-x="csv">Таблица для Excel</button><button class="second" data-x="monte">Монте-Карло</button><button class="main" data-x="chart">К графику</button>'); el.querySelector('header button').onclick = () => T.pages.tests.open(el, t.ai ? 'ai' : 'hand');
  const d = x => new Date(x * 60000).toLocaleDateString('ru-RU', {timeZone: 'UTC'}); el.querySelector('header').insertAdjacentHTML('afterend', `<p style="color:var(--muted);margin:-6px 0 14px">${T.ASSETS[t.symbol].name} · ${d(t.from)} – ${d(t.to - 1)} · старт ${$$(t.balance)} · счёт ${$$(C.balance(t))} · комиссии ${$$(L.reduce((s, q) => s + q.fee, 0))} · проскальзывание ${$$(L.reduce((s, q) => s + q.slip, 0))}</p>`);
  const cards = [...el.children].filter(x => x.classList.contains('card')), last = cards.at(-1); last.insertAdjacentHTML('beforebegin', `<div class="three" style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:14px">${table('Лонги и шорты', [['Лонг', L.filter(q => q.side === 'long')], ['Шорт', L.filter(q => q.side === 'short')]])}${table('По сессиям', names.map(n => [n, L.filter(q => session(q.openedAt) === n)]))}${table('По дням недели', [1, 2, 3, 4, 5, 6, 0].map(k => [T.DAYS[k], L.filter(q => day(q.openedAt) === k)]).filter(x => (x[0] !== 'сб' && x[0] !== 'вс') || x[1].length))}</div>`);
  const tab = last.querySelector('table'); if (tab) { tab.before(T.el('<div class="tablewrap"></div>')); tab.previousElementSibling.append(tab); tab.querySelector('tr').insertAdjacentHTML('beforeend', '<th>Сетап</th><th>Заметка</th>'); tab.querySelectorAll('[data-trade]').forEach(r => { const q = L[r.dataset.trade]; r.insertAdjacentHTML('beforeend', `<td><input class="field" style="width:110px;height:30px" data-n="setup" value="${T.esc(q.setup || '')}"></td><td><input class="field" style="width:170px;height:30px" data-n="note" value="${T.esc(q.note || '')}"></td>`); }); tab.oninput = e => { L[e.target.closest('[data-trade]').dataset.trade][e.target.dataset.n] = e.target.value; T.keep(); }; tab.onclick = e => { const r = e.target.closest('[data-trade]'); if (r && e.target.tagName !== 'INPUT') T.showTrades(t, +r.dataset.trade); }; }
  el.querySelector('header').addEventListener('click', e => { const x = e.target.dataset.x; if (x === 'csv') T.download(new Blob([T.csv(t)], {type: 'text/csv;charset=utf-8'}), 'sdelki.csv'); if (x === 'chart') t.ai ? T.showTrades(t, 0) : T.runTest(t); if (x === 'monte') { if (!L.length) return T.window('Монте-Карло', '<p>В тесте пока нет сделок</p>'); Object.assign(T.S.monte, {source: t.id, symbol: t.symbol}); T.keep(); T.go('monte'); } });
};

// ---- сделки на графике ----
let view = null, strip = null;
T.hideTrades = () => { if (!view) return; const manual = !view.test.ai; view = null; strip?.remove(); if (manual) T.setCut(Infinity); chart.bars = T.bars(chart.symbol, chart.tf); chart.changed(); T.connect?.(); };
T.showTrades = async (t, k) => {
  T.hideTrades(); T.go(null); if (T.flow) { T.flow = false; T.flowBar(); } T.source?.stop(); T.state?.('off'); if (!t.ai) T.setCut(t.t); const d = t.closed[k]; await T.need(t.symbol, (d?.openedAt ?? t.from) - 10000); await T.open(t.symbol, t.rules?.tf || T.S.tf); T.source?.stop(); T.state?.('off'); view = {test: t, k}; look();
};
const look = () => {
  const {test: t, k} = view, d = t.closed[k]; strip?.remove(); if (d) { chart.right = chart.indexAt((d.openedAt + d.closedAt) / 2) + chart.W / 2 / chart.barW; chart.auto = true; chart.changed(); }
  strip = T.el(`<div class="dock"><button class="btn" data-a="-1">${T.icon('back')}</button>${d ? `<span><b>${k + 1} из ${t.closed.length}</b> · ${d.side === 'long' ? 'лонг' : 'шорт'} <b class="${d.r < 0 ? 'neg' : 'pos'}">${ru(d.r)}R</b> · ${d.reason ? 'вход: ' + T.esc(d.reason) + ' · ' : ''}выход: ${d.why} · счёт ${$$(d.balance)}</span>` : '<span>Сделок нет</span>'}<button class="btn" data-a="1">${T.icon('next')}</button><button class="btn" data-a="stats">Статистика</button><button class="btn neg" data-a="exit">Закрыть</button></div>`); $('stage').append(strip);
  strip.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (+a) { view.k = Math.max(0, Math.min(t.closed.length - 1, k + +a)); return look(); } T.hideTrades(); if (a === 'stats') { T.go('tests'); T.statsPage(document.querySelector('.page > div'), t); } };
};
chart.layers.push((ctx, c) => {
  if (!view || view.test.symbol !== c.symbol) return; const a = c.bars.t[c.from], z = c.bars.t[c.to] + c.tf; ctx.textBaseline = 'middle';
  view.test.closed.forEach((d, i) => {
    if (d.closedAt < a || d.openedAt > z) return; const x1 = c.x(c.indexAt(d.openedAt)), x2 = Math.max(x1 + 4, c.x(c.indexAt(d.closedAt))), e = c.y(d.entry), y = c.y(d.exit), on = i === view.k, color = c.color(d.r < 0 ? 'dn' : 'up');
    if (on || x2 - x1 > 12) { ctx.globalAlpha = on ? 1 : 0.45; ctx.fillStyle = 'rgba(240,48,74,.22)'; ctx.fillRect(x1, Math.min(e, c.y(d.firstStop)), x2 - x1, Math.abs(c.y(d.firstStop) - e)); ctx.fillStyle = 'rgba(0,166,126,.22)'; ctx.fillRect(x1, Math.min(e, c.y(d.take)), x2 - x1, Math.abs(c.y(d.take) - e)); ctx.globalAlpha = 1; }
    ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = on ? 2.4 : 1.4; ctx.beginPath(); ctx.moveTo(x1, e); ctx.lineTo(x2, y); ctx.stroke(); ctx.beginPath(); ctx.arc(x1, e, 3.5, 0, 7); ctx.arc(x2, y, 3.5, 0, 7); ctx.fill(); if (on) { ctx.textAlign = 'left'; const s = `№ ${i + 1} · ${ru(d.r)}R`, w = ctx.measureText(s).width + 12; ctx.beginPath(); ctx.roundRect(x2 + 8, y - 10, w, 20, 5); ctx.fill(); ctx.fillStyle = '#0A0A0A'; ctx.fillText(s, x2 + 14, y); }
  });
});
}
