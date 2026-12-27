// Монте-Карло: экран. Расчёта здесь ещё нет, его пишет следующий промпт. Пока чисел нет, стоит «—».
// T.runStrategy(поля) → {big: 75, text: 'Чаще всего…', tiles: [4 строки], paths: [[0, 1, −1, …], …] в % счёта, mid: […]}
// T.runFirm(поля) → {big: 59, phase1: 74, phase2: 80, days: 50, paths, target: 8, limit: −10, risks: [[0.25, 96], [0.5, 75], …]}
{
T.runStrategy = T.runFirm = null;
T.S.monte ||= {tab: 'strategy', firm: '', t1: 8, t2: 5, total: 10, day: 5, minDays: 4, win: 40, take: 2, perDay: 1, risk: 1,
  symbol: 'EURUSD', stop: 15, fee: '', spread: 0, slip: 0, swap: 0, nights: 0};
T.ICONS.monte = '<path d="M3 10c3 0 4-5 7-5s4 3 7 1M3 10c3 0 4 2 7 1s4 3 7 4M3 10c3 0 5 5 7 5"/>';

T.page('monte', {name: 'Монте-Карло', color: '#F5A524', icon: 'monte', open(el) {
  const M = T.S.monte, firm = T.FIRMS[M.firm], prop = M.tab === 'firm';
  const f = (id, name, unit) => `<label class="row"><span>${name}</span><input class="field" style="width:92px" data-f="${id}" value="${M[id]}">
    <small style="width:44px">${unit}</small></label>`;
  const pick = (id, list) => `<select class="field" style="width:100%" data-f="${id}">${list.map(([v, n]) => `<option value="${v}" ${String(v) === M[id] ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  el.innerHTML = T.head('Монте-Карло') + `
    <div class="seg" style="margin-bottom:16px;height:48px"><button data-tab="strategy" style="flex:1">Проверить стратегию</button>
      <button data-tab="firm" style="flex:1">Пройти проп-фирму</button></div>
    <div style="display:grid;grid-template-columns:320px 1fr;gap:16px;align-items:start"><div>
      ${prop ? `<div class="card" style="margin-bottom:12px"><h3>Фирма</h3>${pick('firm', [['', 'Свои правила'], ...T.FIRMS.map((x, i) => [i, x[0]])])}
        ${firm ? `<p style="margin:10px 0;padding:9px;border:1px solid var(--gold);border-radius:10px;text-align:center;color:var(--gold);font-weight:700">
          Актуально на ${T.firmsDate}, сверьте на сайте фирмы</p><small>Своп: ${firm[9]}</small>` : ''}
        ${f('t1', 'Цель фазы 1', '%')}${f('t2', 'Цель фазы 2', '%')}${f('total', 'Просадка всего', '%')}${f('day', 'Просадка за день', '%')}${f('minDays', 'Минимум дней', '')}</div>` : ''}
      <div class="card" style="margin-bottom:12px"><h3>Стратегия</h3>${f('win', 'Прибыльных', '%')}${f('take', 'Тейк к стопу', 'R')}${f('risk', 'Риск на сделку', '%')}${f('perDay', 'Сделок в день', '')}</div>
      <div class="card"><h3>Актив и издержки</h3>${pick('symbol', Object.keys(T.ASSETS).map(s => [s, T.ASSETS[s].name]))}
        ${f('stop', 'Стоп', 'п')}${f('fee', 'Комиссия', M.symbol === 'BTCUSDT' ? '$/BTC' : '$/лот')}${f('spread', 'Спред', 'п')}${f('slip', 'Проскальзывание', 'п')}
        ${f('swap', 'Своп за ночь', 'п')}${f('nights', 'Ночей', '')}</div></div>
    <div><div class="card" style="display:grid;grid-template-columns:280px 1fr;gap:20px">
        <div><small>${prop ? 'Шанс пройти обе фазы' : 'Шанс быть в плюсе через 100 сделок'}</small>
          <div data-big style="font-size:104px;font-weight:800;line-height:1.1"></div><div data-text style="font-size:15px;line-height:1.5"></div></div>
        <canvas data-runs style="width:100%;height:270px"></canvas></div>
      ${prop ? '<div class="card" style="margin-top:14px"><h3>Какой риск выбрать</h3><canvas data-risks style="width:100%;height:170px"></canvas></div>'
        : `<div class="cards" style="margin-top:14px">${['В среднем за сделку', 'Просадка, к которой готовиться', 'Убытков подряд', 'Прибыльных нужно для нуля'].map(n => `<div class="card"><small>${n}</small><div class="number" data-tile>—</div></div>`).join('')}</div>`}
    </div></div>`;
  el.querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === M.tab); b.onclick = () => { M.tab = b.dataset.tab; T.keep(); T.go('monte'); }; });

  const count = () => {
    const r = M.stop > 0 && (prop ? T.runFirm : T.runStrategy)?.(M);
    el.querySelector('[data-big]').innerHTML = r ? `${Math.round(r.big)}<span style="font-size:46px;color:var(--gold)">%</span>` : '—';
    el.querySelector('[data-text]').innerHTML = !(M.stop > 0) ? 'Впишите стоп больше нуля' : !r ? 'Расчёт добавит следующий промпт'
      : prop ? `Фаза 1 — <b>${Math.round(r.phase1)} %</b><br>Фаза 2 — <b>${Math.round(r.phase2)} %</b><br>Обычный срок — <b>${r.days} торг. дн.</b>` : r.text;
    el.querySelectorAll('[data-tile]').forEach((x, i) => x.textContent = r?.tiles?.[i] ?? '—');
    T.runs(el.querySelector('[data-runs]'), r || {paths: []});
    if (r?.risks) risks(el.querySelector('[data-risks]'), r.risks);
  };
  el.addEventListener('input', e => {
    const id = e.target.dataset.f, v = e.target.value;
    if (!id) return;
    M[id] = id === 'firm' || id === 'symbol' || v.trim() === '' ? v : parseFloat(v.replace(',', '.'));
    if (id === 'firm' || id === 'symbol') {                          // правила и комиссия фирмы встают сами, от прежних ничего не остаётся
      const x = T.FIRMS[M.firm], kind = {EURUSD: 'fx', XAUUSD: 'xau', BTCUSDT: 'btc'}[M.symbol] || 'idx';
      if (x && id === 'firm') [, M.t1, M.t2, M.total, M.day, , , M.minDays] = x;
      M.fee = x?.[8][kind] ?? ''; T.keep(); return T.go('monte');
    }
    T.keep(); count();
  });
  const risks = (canvas, L) => {                                     // шанс при разном риске, нажатие выбирает риск
    const {ctx, w, h} = T.fit(canvas), x = i => 26 + i / (L.length - 1) * (w - 52), y = v => 28 + (100 - v) / 100 * (h - 64);
    ctx.strokeStyle = chart.color('series'); ctx.lineWidth = 2; ctx.beginPath(); L.forEach(([, v], i) => ctx.lineTo(x(i), y(v))); ctx.stroke();
    ctx.textAlign = 'center'; ctx.font = '12px sans-serif';
    L.forEach(([risk, v], i) => {
      const mine = risk === M.risk; ctx.fillStyle = chart.color(mine ? 'gold' : 'text');
      ctx.beginPath(); ctx.arc(x(i), y(v), mine ? 6 : 3.5, 0, 7); ctx.fill(); ctx.fillText(Math.round(v) + ' %', x(i), y(v) - 13);
      ctx.fillStyle = chart.color('muted'); ctx.fillText(String(risk).replace('.', ',') + ' %', x(i), h - 10);
    });
    canvas.onclick = e => { const i = Math.round((e.offsetX - 26) / (w - 52) * (L.length - 1)); M.risk = L[Math.max(0, Math.min(L.length - 1, i))][0]; T.keep(); T.go('monte'); };
  };
  count();
}, picture(canvas) { const r = T.runFirm?.(T.S.monte); if (r) T.runs(canvas, r); }});

// линии прогонов: дошли до цели — зелёные, провалились — красные; у стратегии серые линии и зелёный средний ход
T.runs = (canvas, r) => {
  const {ctx, w, h} = T.fit(canvas), all = r.paths.flat();
  if (!all.length) return;
  const lo = Math.min(r.limit ?? 0, ...all) - 1, hi = Math.max(r.target ?? 0, ...all) + 1, n = Math.max(...r.paths.map(p => p.length)) - 1;
  const y = v => (hi - v) / (hi - lo) * h, x = i => i / n * (w - 8), prop = r.target !== undefined;
  const line = (P, color, wide) => { ctx.strokeStyle = color; ctx.lineWidth = wide; ctx.beginPath(); P.forEach((v, i) => ctx.lineTo(x(i), y(v))); ctx.stroke(); };
  for (const P of r.paths) {
    const end = P.at(-1), good = prop && end >= r.target, bad = prop && end <= r.limit;
    ctx.globalAlpha = prop ? 0.7 : 0.25; line(P, chart.color(good ? 'up' : bad ? 'dn' : 'faint'), 1.2);
    if (good || bad) { ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(x(P.length - 1), y(end), 3, 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  if (r.mid) line(r.mid, chart.color('up'), 3);
  if (prop) for (const [v, color] of [[r.target, 'up'], [r.limit, 'dn']]) { ctx.fillStyle = chart.color(color); ctx.fillRect(0, y(v), w, 1.5); }
};
}
