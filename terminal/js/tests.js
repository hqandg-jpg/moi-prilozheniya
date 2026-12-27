// Бэктесты: экраны. Расчёта сделок здесь ещё нет, его пишет следующий промпт. Пока чисел нет, стоит «—».
{
T.S.tests ||= [];      // [{id, name, symbol, from, to, balance, fee, slip, t, orders: [], open: [], closed: []}]
const money = x => x === undefined || x === null ? '—' : (x < 0 ? '−$' : '$') + Math.abs(x).toLocaleString('ru-RU', {maximumFractionDigits: 2});
const row = (name, input) => `<label class="row"><span>${name}</span>${input}</label>`;
T.ICONS.test = '<path d="M3 15l4.5-5 3 3L17 5.5M12.5 5.5H17V10"/>';
T.page('tests', {name: 'Бэктесты', color: '#22C7DE', icon: 'test', open(el, tab = 'hand') {
  const list = T.S.tests;
  el.innerHTML = T.head('Бэктесты') + `<div class="seg" style="width:340px;margin-bottom:18px"><button data-tab="hand">Ручной тест</button><button data-tab="ai">Тест с ИИ</button></div><div data-body></div>`;
  el.querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === tab); b.style.flex = 1; b.onclick = () => T.pages.tests.open(el, b.dataset.tab); });
  const body = el.querySelector('[data-body]');
  if (tab === 'ai') return T.aiTests ? T.aiTests(body) : body.innerHTML = `<div class="card"><h3>Опишите стратегию</h3><textarea class="field" style="width:100%;height:120px;padding:11px" disabled></textarea><p style="margin:12px 0;color:var(--muted)">Заработает, когда подключите агента</p><button class="main" disabled>Проверить на истории</button></div>`;
  body.innerHTML = `<button class="main" data-new style="margin-bottom:16px">Новый тест</button>` + (list.length ? list.map(t => `<div class="card" style="display:flex;align-items:center;gap:18px;margin-bottom:12px"><div style="flex:1"><b style="font-size:17px">${T.esc(t.name)}</b><br><small>${T.ASSETS[t.symbol].name} · сделок ${t.closed.length}</small></div>
    <b class="number">${money(T.balance ? T.balance(t) : undefined)}</b><button class="main" data-open="${t.id}">Продолжить</button><button class="second" data-stats="${t.id}">Статистика</button><button class="second" data-del="${t.id}">✕</button></div>`).join('') : '<div class="card empty">Бэктестов пока нет</div>');
  body.onclick = e => {
    const d = e.target.dataset, t = list.find(x => x.id == (d.open || d.stats || d.del));
    if ('new' in d) T.newTest();
    if (d.open) T.runTest ? T.runTest(t) : T.window('Бэктест', 'Расчёт сделок добавит следующий промпт');
    if (d.stats) T.statsPage(el, t);
    if (d.del) { const w = T.window('Удалить тест?', '<button class="main" data-yes>Удалить</button>'); w.box.querySelector('[data-yes]').onclick = () => { T.S.tests = list.filter(x => x !== t); T.keep(); w.close(); T.go('tests'); }; }
  };
}, picture(c) { const t = T.S.tests.at(-1); T.curve(c, t && T.balances ? T.balances(t) : [], '#22C7DE'); }});

T.newTest = () => {
  const day = t => new Date(t * 60000).toISOString().slice(0, 10), last = chart.bars.t.at(-1) || 0, f = (id, type, value) => `<input class="field" data-f="${id}" type="${type}" value="${value}" ${type === 'date' ? `max="${day(last)}"` : ''}>`;
  const w = T.window('Новый тест', row('Название', f('name', 'text', '')) + row('Актив', `<select class="field" data-f="symbol">${Object.keys(T.ASSETS).filter(s => T.years(s).length).map(s => `<option value="${s}">${T.ASSETS[s].name}</option>`).join('')}</select>`)
    + row('С', f('from', 'date', day(last - 43200))) + row('По', f('to', 'date', day(last))) + row('Счёт, $', f('balance', 'text', 10000)) + row('Комиссия, $ за лот', f('fee', 'text', 0)) + row('Проскальзывание, пункты', f('slip', 'text', 0)) + '<button class="main" data-go style="margin-top:14px">Начать</button>');
  w.box.querySelector('[data-go]').onclick = () => {
    const v = {id: Date.now(), orders: [], open: [], closed: []}; w.box.querySelectorAll('[data-f]').forEach(x => v[x.dataset.f] = x.value);
    v.name = v.name.trim() || 'Бэктест'; for (const k of ['balance', 'fee', 'slip']) v[k] = parseFloat(v[k].replace(',', '.')) || 0;
    v.from = v.t = Date.parse(v.from) / 60000; v.to = Date.parse(v.to) / 60000 + 1440; T.S.tests.push(v); T.keep(); w.close(); T.go('tests');
  };
};
// окно «Цена дошла до входа»: ответ — риск в процентах или null, мимо окна не закрывается
// T.tradeMoney(ордер, риск) → {loss, win, costs} пишет следующий промпт
T.confirmEntry = order => new Promise(done => {
  const {box, close} = T.window('Цена дошла до входа', `<p><b class="${order.side === 'long' ? 'pos' : 'neg'}">${order.side === 'long' ? 'Лонг' : 'Шорт'}</b> ${T.ASSETS[order.symbol].name}</p>
    <div class="cards" style="grid-template-columns:repeat(3,1fr);margin:14px 0">${[['Вход', order.entry], ['Стоп', order.stop], ['Тейк', order.take]].map(([n, p]) => `<div class="card" style="padding:12px 16px"><small>${n}</small><br><b>${T.price(order.symbol, p)}</b></div>`).join('')}</div>
    <div class="row"><span>Риск на эту сделку, %</span><div class="seg">${[0.25, 0.5, 1, 1.5, 2].map(r => `<button data-risk="${r}">${String(r).replace('.', ',')}</button>`).join('')}</div><input class="field" style="width:80px" value="1"></div>
    <div class="cards" style="grid-template-columns:1fr 1fr;margin:14px 0"><div class="card"><small>Убыток по стопу</small><div class="number neg" data-m="loss"></div></div><div class="card"><small>Прибыль по тейку</small><div class="number pos" data-m="win"></div></div></div>
    <div class="row"><span>Издержки</span><b data-m="costs"></b></div><div class="row"><button class="main" data-ok>Войти в сделку</button><button class="second" data-no>Отменить ордер</button></div>`, true);
  const input = box.querySelector('input'), ok = box.querySelector('[data-ok]');
  const count = () => {
    const risk = parseFloat(input.value.replace(',', '.')), r = risk > 0 && T.tradeMoney ? T.tradeMoney(order, risk) : {}; ok.disabled = !(risk > 0);
    box.querySelectorAll('[data-m]').forEach(x => x.textContent = money(r[x.dataset.m])); box.querySelectorAll('[data-risk]').forEach(b => b.classList.toggle('on', +b.dataset.risk === risk)); return risk;
  };
  input.oninput = count; box.querySelectorAll('[data-risk]').forEach(b => b.onclick = () => { input.value = b.dataset.risk; count(); }); count();
  ok.onclick = () => { const r = count(); close(); done(r); }; box.querySelector('[data-no]').onclick = () => { close(); done(null); };
});
// статистика. T.testStats(тест) → {result, count, winRate, drawdown, avg, r, streaks, best} готовым текстом, T.balances(тест) → [10000, 10120, …]
T.statsPage = (el, t) => {
  const s = T.testStats ? T.testStats(t) : {};
  el.innerHTML = T.head(T.esc(t.name)) + `<div class="cards">${[['result', 'Результат'], ['count', 'Сделок'], ['winRate', 'Прибыльных и профит-фактор'], ['drawdown', 'Просадка'], ['avg', 'Средняя прибыль и убыток'], ['r', 'Средний R'], ['streaks', 'Серии подряд'], ['best', 'Лучшая и худшая']].map(([id, n]) => `<div class="card"><small>${n}</small><div class="number">${s[id] ?? '—'}</div></div>`).join('')}</div>
    <div class="card" style="margin:14px 0"><h3>Кривая счёта</h3><canvas style="width:100%;height:240px"></canvas></div>
    <div class="card"><h3>Сделки</h3>${t.closed.length ? `<table><tr>${['№', 'Тип', 'Вход', 'Стоп', 'Тейк', 'Выход', 'R', '$', 'Счёт'].map(x => `<th>${x}</th>`).join('')}</tr>${t.closed.map((d, i) => `<tr data-trade="${i}"><td>${i + 1}</td><td>${d.side === 'long' ? 'Лонг' : 'Шорт'}</td><td>${T.price(t.symbol, d.entry)}</td><td>${T.price(t.symbol, d.firstStop)}</td><td>${T.price(t.symbol, d.take)}</td><td>${T.price(t.symbol, d.exit)}</td><td>${d.r.toFixed(2)}</td><td>${money(d.result)}</td><td>${money(d.balance)}</td></tr>`).join('')}</table>` : '<div class="empty">Сделок пока нет</div>'}</div>`;
  T.curve(el.querySelector('canvas'), T.balances ? T.balances(t) : [], chart.color('up'));
};
T.curve = (canvas, L, color) => {                                              // линия счёта; сделок нет — ровная черта
  const {ctx, w, h} = T.fit(canvas), P = L.length > 1 ? L : [1, 1], lo = Math.min(...P), hi = Math.max(...P), y = v => hi === lo ? h / 2 : 8 + (hi - v) / (hi - lo) * (h - 16);
  ctx.beginPath(); P.forEach((v, i) => ctx.lineTo(i / (P.length - 1) * w, y(v))); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.globalAlpha = 0.16; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1;
};
}
