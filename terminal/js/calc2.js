// Расчёт для окна калькулятора и для панели у позиции: одна функция T.count, счёт и риск из T.S.risk, издержки у каждого актива свои.
{
Object.assign(T.S, {costs: {}}); T.S.risk.unit = '%';
const C = T.core, ru = (x, n = 2) => x.toFixed(n).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' '), read = x => parseFloat(String(x).replace(/\s/g, '').replace(',', '.'));
T.costs = s => { const q = T.S.costs[s] ||= {on: false, fee: 0, spread: 0, slip: 0, contract: 20}; return q; };
T.riskMoney = () => T.S.risk.unit === '$' ? T.S.risk.risk : T.S.risk.balance * T.S.risk.risk / 100;
T.count = v => { const k = T.costs(v.symbol); return C.position({...v, pip: T.ASSETS[v.symbol].pip, money: T.riskMoney(), contract: k.contract, costs: k.on ? k : null, leverage: v.leverage ?? 30}); };
const unit = s => C.coin(s)?.unit || 'лота', digits = s => C.coin(s) ? Math.max(0, Math.round(-Math.log10(C.coin(s).step))) : 2, index = s => s === 'US100' || s === 'US500', $$ = x => (x < 0 ? '−$' : '$') + ru(Math.abs(x));
T.money = x => $$(x);
T.calc = v => { const r = T.count(v); T.calcError = r.error || (r.size > 0 ? '' : 'Риска не хватает даже на самый маленький размер'); return r.error ? null : {size: ru(r.size, digits(v.symbol)) + ' ' + unit(v.symbol), loss: '−' + $$(r.loss), win: (r.win < 0 ? '−' : '+') + $$(Math.abs(r.win)), ratio: ru(r.ratio), margin: $$(r.margin)}; };
// издержки и контракт: одинаковые поля в окне и в панели
const more = s => { const k = T.costs(s); return `${index(s) ? `<div class="row"><span>Контракт, $ за пункт</span><div class="seg">${[1, 10, 20, 50].map(x => `<button data-contract="${x}" class="${k.contract === x ? 'on' : ''}">${x}</button>`).join('')}</div></div>` : ''}<label class="row"><span>Учесть издержки</span><input type="checkbox" data-k="on" ${k.on ? 'checked' : ''}></label><div data-costs ${k.on ? '' : 'hidden'}>${[['fee', C.coin(s) ? 'Комиссия, % на входе и на выходе' : 'Комиссия, $ за лот'], ['spread', 'Спред, пункты'], ['slip', 'Проскальзывание, пункты']].map(([id, n]) => `<label class="row"><span>${n}</span><input class="field" style="width:100px" data-k="${id}" value="${k[id]}"></label>`).join('')}</div>`; };
const wire = (el, s, again) => {
  el.querySelectorAll('[data-k]').forEach(x => x.addEventListener('input', () => { const k = T.costs(s); if (x.dataset.k === 'on') { k.on = x.checked; el.querySelector('[data-costs]').hidden = !k.on; } else k[x.dataset.k] = Math.max(0, read(x.value) || 0); T.keep(); }));
  el.querySelectorAll('[data-contract]').forEach(b => b.onclick = () => { T.costs(s).contract = +b.dataset.contract; el.querySelectorAll('[data-contract]').forEach(q => q.classList.toggle('on', q === b)); T.keep(); again(); });
  el.querySelectorAll('[data-unit]').forEach(b => b.onclick = () => { const R = T.S.risk, m = T.riskMoney(); if (R.unit !== b.dataset.unit) { R.unit = b.dataset.unit; R.risk = +(R.unit === '$' ? m : m / R.balance * 100).toFixed(4); } T.keep(); again(true); });
};
const units = () => `<div class="seg">${['%', '$'].map(u => `<button data-unit="${u}" class="${T.S.risk.unit === u ? 'on' : ''}">${u}</button>`).join('')}</div>`;
const open = T.openCalc;
T.openCalc = () => {
  open(); const box = [...document.querySelectorAll('.dim')].at(-1), left = box.querySelector('[data-f="leverage"]').closest('.row').parentNode, card = box.querySelector('.card'), fire = () => left.dispatchEvent(new Event('input', {bubbles: true})), s = chart.symbol;
  const risk = box.querySelector('[data-f="risk"]'); risk.previousElementSibling.textContent = 'Риск'; risk.style.width = '84px'; risk.insertAdjacentHTML('afterend', units());
  left.insertAdjacentHTML('beforeend', more(s)); card.insertAdjacentHTML('beforeend', '<p data-error style="color:var(--dnink);font-weight:650;min-height:20px;margin:6px 0"></p><button class="main" data-put style="width:100%">Поставить на график</button>');
  const show = () => { box.querySelector('[data-error]').textContent = T.calcError || ''; box.querySelector('[data-put]').disabled = !!T.calcError; }; box.addEventListener('input', show); box.querySelector('.seg').addEventListener('click', () => setTimeout(show));
  wire(box, s, unit => { if (unit) { risk.value = T.S.risk.risk; box.querySelectorAll('[data-unit]').forEach(b => b.classList.toggle('on', b.dataset.unit === T.S.risk.unit)); } fire(); });
  box.querySelector('[data-put]').onclick = () => { const f = id => read(box.querySelector(`[data-f="${id}"]`).value), side = box.querySelector('[data-side].on').dataset.side; box.querySelector('[data-close]').click(); T.openPosition(T.addPosition(side, {entry: f('entry'), stop: f('stop'), take: f('take')})); }; fire();
};
document.querySelector('[title="Калькулятор"]').onclick = () => T.openCalc();

// ---- панель справа у позиции: те же числа, та же функция ----
T.sideItem = null;
T.openPosition = q => {
  T.draws.item = q; const s = q.symbol, live = T.test?.open.includes(q), f = (id, n, v, off) => `<label class="row"><span>${n}</span><input class="field" style="width:118px" data-p="${id}" value="${v}" ${off ? 'disabled' : ''}></label>`, P = p => T.price(s, p);
  const side = T.panel(`<span class="${q.side === 'long' ? 'pos' : 'neg'}">${q.side === 'long' ? 'Лонг' : 'Шорт'}</span> ${T.ASSETS[s].name}`, `<div class="box2"><div style="background:#D92A44"><small>Убыток по стопу</small><b data-o="loss"></b><small data-o="lossPart"></small></div><div style="background:#008F6B"><small>Прибыль по тейку</small><b data-o="win"></b><small data-o="winPart"></small></div></div>
    <p data-o="ratio" style="text-align:center;margin:10px 0;font-weight:650"></p><p data-o="error" style="color:var(--dnink);font-weight:650"></p>
    ${T.test ? '' : `<div class="card" style="padding:12px;margin-bottom:8px"><small>Размер, ${C.coin(s)?.unit || 'лот'}</small><div style="display:flex;gap:8px;margin-top:6px"><button class="second" data-size="-1">−</button><input class="field" data-p="size" style="flex:1;width:60px;text-align:center;font-size:17px"><button class="second" data-size="1">+</button></div></div>
    <div class="row"><span>Риск</span><input class="field" style="width:84px" data-p="risk" value="${T.S.risk.risk}">${units()}</div>`}
    ${f('entry', 'Вход', P(q.entry), live)}${f('stop', 'Стоп', P(q.stop))}${f('take', 'Тейк', P(q.take))}${T.test ? '' : f('balance', 'Счёт, $', T.S.risk.balance) + more(s)}<div class="row"><span>Итог</span><b data-o="state"></b></div><div class="row"><span>Сумма сделки</span><b data-o="sum"></b></div>${T.test ? '' : '<div class="row"><span>Залог, плечо 30×</span><b data-o="margin"></b></div>'}`);
  T.sideItem = q; const out = (id, v) => { const x = side.querySelector(`[data-o="${id}"]`); if (x) x.textContent = v; }, set = (id, v) => { const x = side.querySelector(`[data-p="${id}"]`); if (x && document.activeElement !== x) x.value = v; };
  const fresh = side.querySelector('.box2'), size = () => T.test ? T.tradePreview(q) : T.count({symbol: s, side: q.side, entry: q.entry, stop: q.stop, take: q.take});
  T.side = () => {
    if (!fresh.isConnected || $('side').classList.contains('hidden')) { T.side = T.sideItem = null; return; }
    const r = size(), balance = T.test ? T.core.balance(T.test) : T.S.risk.balance; for (const id of ['entry', 'stop', 'take']) set(id, P(q[id])); if (!T.test) { set('risk', +T.S.risk.risk.toFixed(4)); set('balance', T.S.risk.balance); }
    out('error', r.error || ''); if (r.error) { for (const id of ['loss', 'lossPart', 'win', 'winPart', 'ratio', 'sum', 'margin', 'state']) out(id, '—'); set('size', '—'); return; }
    const sign = x => (x < 0 ? '−' : '+') + $$(Math.abs(x)); out('loss', sign(-r.loss)); out('win', sign(r.win)); out('lossPart', `${ru(r.loss / balance * 100)} % счёта · ${ru(r.stopPips, 1)} п`); out('winPart', `${ru(r.win / balance * 100)} % счёта · ${ru(r.takePips, 1)} п`); out('ratio', `Тейк к стопу ${ru(r.ratio)} к 1`); set('size', ru(r.size, digits(s))); out('sum', $$(r.sum)); out('margin', $$(r.margin));
    if (T.test) out('state', T.test.open.includes(q) ? 'открыта' : T.test.orders.includes(q) ? 'ждёт входа' : 'закрыта'); else { const o = T.outcome(q); out('state', o.state + (o.hit ? ' ' + sign(o.hit === 'stop' ? -r.loss : r.win) : '')); }
  };
  const resize = n => { const r = size(), step = C.step(s); if (r.error || !(n >= step)) return; const m = n * r.lossPer; T.S.risk.risk = T.S.risk.unit === '$' ? m : m / T.S.risk.balance * 100; };
  side.onclick = e => { const d = e.target.dataset; if (d.size) { resize(size().size + d.size * C.step(s)); T.side(); T.keep(); chart.draw(); } };
  side.oninput = e => {
    const id = e.target.dataset.p, v = read(e.target.value); if (id && v > 0) { if (id === 'size') resize(v); else if (id === 'risk' || id === 'balance') T.S.risk[id] = v; else if (id === 'entry' || !T.test?.open.includes(q)) q[id] = v; else if ((q.side === 'long' ? 1 : -1) * (chart.bars.c.at(-1) - v) * (id === 'stop' ? 1 : -1) > 0) q[id] = v; } T.side(); T.keep(); chart.draw();
  };
  if (!T.test) wire(side, s, unit => { if (unit) { side.querySelectorAll('[data-unit]').forEach(b => b.classList.toggle('on', b.dataset.unit === T.S.risk.unit)); } T.side(); chart.draw(); }); T.side();
};
}
