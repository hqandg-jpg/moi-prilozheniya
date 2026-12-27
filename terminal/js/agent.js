// Агент через чат: вопрос, выделение, пометки, память. Отвечает ИИ из чата, без ключей и подключений к сайтам.
// Вопрос уходит в чат через буфер обмена. ИИ отвечает там и в конце даёт блок JSON, человек вставляет его в окно «Вставить ответ»:
//   {"number": номер вопроса, "symbol": "EURUSD", "text": "ответ", "marks": [{"type": "level", "price": 1.068, "label": "поддержка"}, …], "remember": "запись в память", "monte": {поля Монте-Карло}}
//   level — линия на цене price; zone — от price до price2, со времени time до time2; point — точка в time и price. Время — минута UTC, как в свечах вопроса.
// Стратегия для теста: {"number": номер описания, "name": "название", "rules": правила}. Вид правил придумывает следующий промпт, он же пишет расчёт T.aiTest(стратегия) → Promise.
// Вставленное читается только как данные, через JSON.parse. Не запускай его как код: ни eval, ни Function, ни <script>, ни innerHTML.
{
T.S.memory ||= []; T.S.question ||= 0; T.S.idea ||= 0;               // номера последнего вопроса и последней стратегии
T.ICONS.agent = '<path d="M10 3l1.6 4.4L16 9l-4.4 1.6L10 15l-1.6-4.4L4 9l4.4-1.6zM15.5 13.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>';
const A = T.agent = {chat: [], area: null, pick: null, marks: [], extra: []};   // extra — функции, которые добавляют к вопросу строку: рисунки, позиции, новости

// ---- обмен с чатом ----
T.copy = async text => {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {
    const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select();
    const ok = document.execCommand('copy'); a.remove(); return ok;
  }
};
// окно, куда вставляют блок JSON. check(данные) возвращает текст ошибки или пустую строку, тогда окно закрывается
T.paste = (title, check) => {
  const w = T.window(title, `<p style="max-width:430px;margin-bottom:12px;color:var(--muted)">Скопируйте в чате с ИИ блок JSON целиком и вставьте сюда: Cmd+V на Mac, Ctrl+V на Windows</p>
    <textarea class="field" style="width:100%;height:120px;padding:10px"></textarea><p data-error style="min-height:22px;margin-top:8px;color:var(--dn)"></p>`);
  const box = w.box.querySelector('textarea'), error = w.box.querySelector('[data-error]');
  box.oninput = () => {
    const s = box.value.replace(/\s+/g, ' '), a = s.indexOf('{'), z = s.lastIndexOf('}'); let data = null;
    if (!s.trim()) return error.textContent = '';
    try { data = JSON.parse(s.slice(a, z + 1)); } catch (e) { return error.textContent = 'Это не блок JSON или он скопирован не целиком'; }
    error.textContent = check(data); if (!error.textContent) w.close();
  };
  box.focus();
};
const num = Number.isFinite, line = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
A.clean = d => ({                                                    // берутся только известные поля и только нужного вида
  number: d.number, symbol: d.symbol, text: line(d.text, 6000), remember: line(d.remember, 300),
  marks: (Array.isArray(d.marks) ? d.marks : []).slice(0, 60).filter(m => m && ['level', 'zone', 'point'].includes(m.type) && num(m.price) && (m.type !== 'zone' || num(m.price2)) && (m.type !== 'point' || num(m.time)))
    .map(m => ({type: m.type, price: m.price, label: line(m.label, 60), symbol: d.symbol, ...(num(m.price2) && {price2: m.price2}), ...(num(m.time) && {time: m.time}), ...(num(m.time2) && {time2: m.time2})})),
  monte: Object.fromEntries(Object.entries(d.monte || {}).filter(([k, v]) => /^[a-z]\w{0,20}$/i.test(k) && num(v))),
});
const utc = t => new Date(t * 60000).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
A.text = question => {                                               // всё, что ИИ нужно знать о графике
  const {symbol, tf, bars: B} = chart, f = A.area && A.facts(), p = x => T.price(symbol, x), L = [];
  L.push(`Вопрос к графику № ${T.S.question}: ${question}`, '', `Актив ${symbol}, один пункт ${T.ASSETS[symbol].pip}, свечи по ${tf} мин, последняя открылась ${utc(B.t[chart.to])}`);
  if (f) L.push(`Выделено: ${utc(A.area.from)} — ${utc(A.area.to)}, свечей ${f.count}, ход ${f.move}, максимум ${f.high}, минимум ${f.low}` + (f.volume ? `, объём ${f.volume}, дельта ${f.delta}` : ''));
  for (const add of A.extra) { const s = add(chart); if (s) L.push(s); }
  if (T.S.memory.length) L.push('Помни обо мне: ' + T.S.memory.join('; '));
  L.push('', `Ответь здесь коротко обычным текстом. Потом дай один блок JSON для терминала, я вставлю его туда. Вид блока, номер и актив не меняй, пометки поставь свои, цены и время бери из свечей ниже:`,
    `{"number": ${T.S.question}, "symbol": "${symbol}", "text": "твой ответ одной строкой", "marks": [{"type": "level", "price": 0, "label": "линия на цене"}, {"type": "zone", "price": 0, "price2": 0, "time": 0, "time2": 0, "label": "зона от цены до цены"}, {"type": "point", "price": 0, "time": 0, "label": "точка"}]}`, '', 'Свечи: минута UTC; открытие; максимум; минимум; закрытие');
  for (let i = Math.max(0, chart.to - 179); i <= chart.to; i++) L.push([B.t[i], p(B.o[i]), p(B.h[i]), p(B.l[i]), p(B.c[i])].join('; '));
  return L.join('\n');
};

A.open = () => {
  const side = T.panel('Агент', `<div class="seg" style="margin-bottom:12px">${[['frame', 'Область'], ['candle', 'Свеча'], ['screen', 'Весь экран']].map(([a, n]) => `<button style="flex:1" data-a="${a}">${n}</button>`).join('')}</div>
    <div data-facts></div><div data-chat style="display:flex;flex-direction:column;gap:10px;margin:12px 0"></div>
    <textarea class="field" style="width:100%;height:74px;padding:10px" placeholder="Спросите о графике"></textarea>
    <button class="main" style="width:100%;margin-top:8px" data-a="copy">Скопировать для чата</button>
    <button class="main" style="width:100%;margin-top:8px" data-a="load">Вставить ответ</button>
    <div class="row" style="gap:8px;margin-top:8px"><button class="second" style="flex:1;white-space:nowrap;padding:10px" data-a="photo">Скопировать фото</button><button class="second" style="padding:10px 16px" data-a="memory">Память</button></div>
    <p style="color:var(--muted);margin-top:6px" data-note></p>`);
  side.onclick = e => { const a = e.target.dataset.a; if (a) A[a](); };
  side.querySelector('textarea').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); A.copy(); } };
  A.show();
  A.back();
};
A.back = () => { if (!A.chat.length && T.S.answer) A.put(T.S.answer); };                 // после перезагрузки последний ответ на месте
A.show = () => {
  const side = $('side'), chat = side.querySelector('[data-chat]');
  if (!chat) return;
  chat.replaceChildren(...A.chat.map(m => {                          // чужой текст показывается только как текст
    const d = T.el(`<div class="card" style="padding:10px 14px;white-space:pre-wrap;user-select:text;${m.me ? 'background:var(--accent);color:var(--accentfg);align-self:flex-end' : ''}"></div>`);
    d.textContent = m.text; return d;
  }));
  const f = A.area && A.facts(), row = (n, v) => `<div class="row" style="min-height:26px"><span>${n}</span><b>${v}</b></div>`;
  side.querySelector('[data-facts]').innerHTML = !f ? '' : `<div class="card" style="padding:12px 16px">${row('Свечей', f.count)}${row('Ход', f.move)}${row('Максимум', f.high)}${row('Минимум', f.low)}${f.volume ? row('Объём', f.volume) + row('Дельта', f.delta) : ''}</div>`;
};
A.facts = () => {                                                    // числа выделенного куска считает терминал, а не модель
  const {from, to, symbol} = A.area, B = chart.bars, L = [];
  if (symbol !== chart.symbol) return null;
  for (let i = 0; i < B.n; i++) if (B.t[i] >= from && B.t[i] <= to) L.push(i);
  if (!L.length) return null;
  const a = L[0], z = L.at(-1), sum = k => L.reduce((q, i) => q + B[k][i], 0), v = sum('v'), delta = 2 * sum('b') - v, d = B.c[z] - B.o[a], sign = x => x < 0 ? '−' : '+';
  return {count: L.length, move: sign(d) + (Math.abs(d) / T.ASSETS[symbol].pip).toFixed(1) + ' п',
    high: T.price(symbol, Math.max(...L.map(i => B.h[i]))), low: T.price(symbol, Math.min(...L.map(i => B.l[i]))),
    volume: v ? Math.round(v) + ' BTC' : '', delta: v ? sign(delta) + Math.round(Math.abs(delta)) + ' BTC' : ''};
};
A.setArea = (from, to) => { A.area = {symbol: chart.symbol, from, to}; A.pick = null; A.show(); chart.draw(); };
A.frame = () => { A.pick = {kind: 'frame'}; };
A.candle = () => { A.pick = {kind: 'candle'}; };
A.screen = () => A.setArea(chart.bars.t[chart.from], chart.bars.t[chart.to]);
A.note = text => { const x = $('side').querySelector('[data-note]'); if (x) x.textContent = text; };
A.copy = async () => {
  const box = $('side').querySelector('textarea'), question = box.value.trim();
  if (!question) return A.note('Сначала напишите вопрос');
  if (!chart.bars.n) return A.note('На графике нет свечей');
  T.S.question++; T.keep();
  if (!await T.copy(A.text(question))) return A.note('Браузер не дал скопировать. Нажмите ещё раз');
  box.value = ''; A.chat.push({me: true, text: question}); A.show(); A.note('Скопировано. Вставьте в чат с ИИ. Он ответит и даст блок JSON: скопируйте его и нажмите «Вставить ответ»');
};
A.photo = () => chart.canvas.toBlob(async b => {
  try { await navigator.clipboard.write([new ClipboardItem({'image/png': b})]); A.note('Фото графика скопировано. Вставьте его в чат вместе с вопросом'); }
  catch (e) { A.note('Браузер не дал скопировать фото. Сделайте снимок экрана'); }
}, 'image/png');
A.put = r => {                                                       // показать ответ; тот же номер ещё раз — ответ заменяется
  const old = A.chat.find(m => m.number === r.number);
  if (old) old.text = r.text; else A.chat.push({text: r.text, number: r.number});
  A.marks = r.marks; A.show(); chart.draw();
};
A.load = () => T.paste('Вставить ответ', d => {
  if (!Number.isInteger(d.number) || !Object.hasOwn(T.ASSETS, d.symbol) || typeof d.text !== 'string') return 'Это не ответ на вопрос из терминала';
  if (d.number !== T.S.question) return `Это ответ на вопрос № ${d.number}, а последний вопрос № ${T.S.question}`;
  const r = T.S.answer = A.clean(d); T.keep(); A.put(r);
  A.note(r.symbol === chart.symbol ? '' : 'Пометки стоят на графике ' + T.ASSETS[r.symbol].name); return '';
});
A.memory = () => {                                                   // память видно списком, любую запись можно удалить
  const w = T.window('Память агента', '<div data-list style="min-width:420px"></div><div class="row"><input class="field" style="flex:1" placeholder="Моя стратегия, правила, частые ошибки"><button class="main">Запомнить</button></div>');
  const list = w.box.querySelector('[data-list]'), input = w.box.querySelector('input');
  const show = () => { T.keep(); list.innerHTML = T.S.memory.map((x, i) => `<div class="row"><span style="color:var(--text)">${T.esc(x)}</span><button class="btn" data-del="${i}">✕</button></div>`).join('') || '<p style="color:var(--muted)">Пока пусто</p>'; };
  w.box.querySelector('.main').onclick = () => { if (input.value.trim()) { T.S.memory.push(input.value.trim()); input.value = ''; show(); } };
  list.onclick = e => { const i = e.target.dataset.del; if (i !== undefined) { T.S.memory.splice(+i, 1); show(); } };
  show();
};

// ---- выделение мышью и пометки на графике ----
let begin = null;
const stage = $('stage'), spot = e => chart.zone(e).x, nearest = x => Math.min(chart.bars.n - 1, Math.max(0, Math.round(chart.i(x))));
stage.addEventListener('pointerdown', e => { if (A.pick) { e.stopPropagation(); begin = spot(e); } }, true);
stage.addEventListener('pointermove', e => { if (A.pick && begin !== null) { A.pick.x = [begin, spot(e)].sort((a, b) => a - b); chart.draw(); } }, true);
stage.addEventListener('pointerup', e => {
  if (!A.pick || begin === null) return;
  const x = [begin, A.pick.kind === 'candle' ? begin : spot(e)].sort((a, b) => a - b); begin = null;
  A.setArea(chart.bars.t[nearest(x[0])], chart.bars.t[nearest(x[1])]);
}, true);
chart.layers.push((ctx, c) => {
  ctx.strokeStyle = ctx.fillStyle = c.color('accent'); ctx.setLineDash([5, 4]);
  const mine = A.area && A.area.symbol === c.symbol, edge = t => c.x(Math.floor(c.indexAt(t)));
  const x = A.pick?.x || (mine ? [edge(A.area.from) - c.barW / 2, edge(A.area.to) + c.barW / 2] : null);
  if (x) { ctx.globalAlpha = 0.08; ctx.fillRect(x[0], 0, x[1] - x[0], c.H); ctx.globalAlpha = 1; ctx.strokeRect(x[0], 1, x[1] - x[0], c.H - 2); }
  ctx.textBaseline = 'bottom';
  for (const m of A.marks) {
    if (m.symbol !== c.symbol || !isFinite(m.price)) continue;
    const y = c.y(m.price), left = m.time ? c.x(c.indexAt(m.time)) : 14, right = m.time2 ? c.x(c.indexAt(m.time2)) : c.W;
    if (m.type === 'zone') { ctx.globalAlpha = 0.14; ctx.fillRect(left, Math.min(y, c.y(m.price2)), right - left, Math.abs(c.y(m.price2) - y)); ctx.globalAlpha = 1; }
    else if (m.type === 'point') { ctx.beginPath(); ctx.arc(left, y, 5, 0, 7); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(c.W, y); ctx.stroke(); }
    ctx.fillText(m.label || '', left + 6, y - 5);
  }
});
T.button('agent', 'Агент', () => $('side').querySelector('[data-chat]') && !$('side').classList.contains('hidden') ? T.panel(null) : A.open());

// ---- вкладка «Тест с ИИ» в бэктестах: описание уходит в чат, правила приходят блоком JSON ----
T.aiTest = null;
T.aiTests = body => {
  body.innerHTML = `<div class="card"><h3>Опишите стратегию словами или вставьте ссылку на видео</h3><textarea class="field" style="width:100%;height:120px;padding:11px"></textarea>
    <div class="row" style="justify-content:flex-start;gap:10px"><button class="main" data-copy>Скопировать для чата</button><button class="main" data-run>Вставить правила</button><span data-note></span></div></div>`;
  const note = body.querySelector('[data-note]');
  body.querySelector('[data-copy]').onclick = async () => {
    const text = body.querySelector('textarea').value.trim();
    if (!text) return note.textContent = 'Сначала опишите стратегию';
    T.S.idea++; T.keep();
    const ok = await T.copy(`Стратегия для теста № ${T.S.idea}: ${text}\n\nПереведи её в правила. Дай один блок JSON для терминала, я вставлю его туда: {"number": ${T.S.idea}, "name": "название", "rules": …}. Вид правил описан в terminal/ЗАМЕТКИ.md.`);
    note.textContent = ok ? 'Скопировано. Вставьте в чат с ИИ. Он даст блок JSON: скопируйте его и нажмите «Вставить правила»' : 'Браузер не дал скопировать. Нажмите ещё раз';
  };
  body.querySelector('[data-run]').onclick = () => T.paste('Вставить правила', d => {
    if (!Number.isInteger(d.number) || !d.rules || typeof d.rules !== 'object') return 'Это не правила стратегии';
    if (d.number !== T.S.idea) return `Это правила № ${d.number}, а последнее описание № ${T.S.idea}`;
    (async () => {
      note.textContent = T.aiTest ? 'Проверяю…' : 'Расчёт добавит следующий промпт';
      try { if (T.aiTest) { await T.aiTest({number: d.number, name: line(d.name, 80) || 'Стратегия', rules: d.rules}); note.textContent = ''; } } catch (e) { note.textContent = 'Не получилось: ' + e.message; }
    })(); return '';
  });
};
}
