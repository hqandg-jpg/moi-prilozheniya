// Калькулятор: окно с полями и место для результата. Расчёта здесь ещё нет.
// Следующий промпт напишет T.calc(поля) → {size: '0,66 лота', loss: '−$99', win: '+$198', ratio: '2,00', margin: '$2 350'}.
{
T.calc = null;
T.S.risk ||= {balance: 10000, risk: 1};                                        // счёт и риск лежат в одном месте на весь терминал
T.ICONS.calc = '<rect x="4" y="2.5" width="12" height="15" rx="2"/><path d="M7 6h6M7 10h.01M10 10h.01M13 10h.01M7 13.5h.01M10 13.5h.01M13 13.5h.01"/>';
T.openCalc = () => {
  const B = chart.bars, price = B.n ? B.c[B.n - 1] : 0, gap = (chart.hi - chart.lo) * 0.07, R = T.S.risk, f = p => T.price(chart.symbol, p);
  const field = (id, name, value) => `<label class="row"><span>${name}</span><input class="field" data-f="${id}" value="${value}"></label>`;
  const {box} = T.window('Калькулятор · ' + T.ASSETS[chart.symbol].name, `<div style="display:grid;grid-template-columns:330px 300px;gap:26px">
    <div><div class="seg" style="margin-bottom:8px"><button class="on" data-side="long">Лонг</button><button data-side="short">Шорт</button></div>
      ${field('balance', 'Счёт, $', R.balance)}${field('risk', 'Риск, %', R.risk)}${field('entry', 'Вход', f(price))}${field('stop', 'Стоп', f(price - gap))}${field('take', 'Тейк', f(price + 2 * gap))}${field('leverage', 'Плечо', 30)}</div>
    <div class="card"><small>Размер сделки</small><div class="number" data-r="size"></div>
      ${[['loss', 'Убыток по стопу'], ['win', 'Прибыль по тейку'], ['ratio', 'Тейк к стопу'], ['margin', 'Залог']].map(([id, name]) => `<div class="row"><span>${name}</span><b data-r="${id}"></b></div>`).join('')}</div></div>`);
  let side = 'long';
  const count = () => {
    const v = {symbol: chart.symbol, side};
    box.querySelectorAll('[data-f]').forEach(x => v[x.dataset.f] = parseFloat(x.value.replace(',', '.').replace(/\s/g, '')));
    if (v.balance > 0) R.balance = v.balance; if (v.risk > 0) R.risk = v.risk; T.keep();
    const r = T.calc && T.calc(v);
    box.querySelectorAll('[data-r]').forEach(x => x.textContent = r ? r[x.dataset.r] : '—');
  };
  box.addEventListener('input', count);
  box.querySelector('.seg').onclick = e => {
    if (!e.target.dataset.side) return;
    if (side !== e.target.dataset.side) for (const id of ['stop', 'take']) { const x = box.querySelector(`[data-f="${id}"]`), entry = parseFloat(box.querySelector('[data-f="entry"]').value); x.value = f(2 * entry - parseFloat(x.value)); }
    side = e.target.dataset.side; box.querySelectorAll('[data-side]').forEach(b => b.classList.toggle('on', b.dataset.side === side)); count();
  };
  count();
};
T.button('calc', 'Калькулятор', T.openCalc);
}
