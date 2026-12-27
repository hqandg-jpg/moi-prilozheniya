// Монте-Карло: расчёт из core.js, сделки из бэктеста, строка издержек, столбики «За сколько дней проходят».
{
const C = T.core, ru = (x, n = 1) => x.toFixed(n).replace('.', ',').replace('-', '−'), sign = (x, n = 0) => (x < 0 ? '−' : '+') + Math.abs(x).toFixed(n).replace('.', ','), kept = new Map();
const RISKS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3], STOPS = {EURUSD: 15, XAUUSD: 30, US100: 50, US500: 10, BTCUSDT: 300};
const memo = (id, M, run) => { const key = id + JSON.stringify(M); if (!kept.has(key)) { if (kept.size > 30) kept.clear(); kept.set(key, run()); } return kept.get(key); };
const full = M => { const t = T.S.tests.find(x => x.id === M.source), x = T.FIRMS[M.firm], q = {...M, contract: T.costs(M.symbol).contract, trades: t?.closed.length ? t.closed.map(d => d.r) : null}; if (x && M.total === x[3] && M.day === x[4]) { q.total2 = x[5]; q.day2 = x[6]; } return q; };
const good = (M, L) => L.every(k => Number.isFinite(+M[k]) && +M[k] > 0);
T.runStrategy = M => { if (!good(M, ['win', 'take', 'risk']) && !M.source) return null; if (!(M.risk > 0)) return null; const q = full(M); return memo('s', q, () => { const r = C.strategy(q); return {big: r.big, paths: r.paths, mid: r.mid, raw: r, text: `Чаще всего итог около <b>${sign(r.end)} %</b> к счёту.<br>В 9 случаях из 10 он от <b>${sign(r.from)} %</b> до <b>${sign(r.to)} %</b>.`, tiles: [`${r.mean < 0 ? '−' : '+'}${ru(Math.abs(r.mean), 2)}R`, `−${ru(r.drop)} %`, `до ${r.row}`, r.zero === null ? '—' : ru(r.zero) + ' %']}; }); };
T.runFirm = M => { if (!good(M, ['t1', 't2', 'total', 'day', 'risk', 'perDay']) || (!M.source && !good(M, ['win', 'take']))) return null; const q = full(M); return memo('f', q, () => ({...C.firm(q), risks: memo('r', {...q, risk: 0}, () => RISKS.map(r => [r, C.firm(q, r).big]))})); };
const page = T.pages.monte, open = page.open;
page.open = el => {
  const M = T.S.monte, prop = M.tab === 'firm'; if (M.source && !T.S.tests.some(t => t.id === M.source && t.closed.length)) M.source = null;
  el.addEventListener('input', e => { if (e.target.dataset.f === 'symbol') { (M.stops ||= {})[M.symbol] = M.stop; M.stop = M.stops[e.target.value] ?? STOPS[e.target.value]; M.spread = M.slip = M.swap = 0; if (T.ASSETS[e.target.value].bybit) { e.stopPropagation(); M.symbol = e.target.value; M.fee = ''; M.stop ??= 100; T.keep(); T.go('monte'); } } else if (e.target.dataset.f === 'firm' && T.ASSETS[M.symbol].bybit) setTimeout(() => { M.fee = ''; T.keep(); T.go('monte'); }); }, true);
  open(el); const box = id => el.querySelector(`[data-f="${id}"]`), tests = T.S.tests.filter(t => t.closed.length);
  box('win').closest('.card').querySelector('h3').insertAdjacentHTML('afterend', `<select class="field" style="width:100%" data-source><option value="">Ввести вручную</option>${tests.map(t => `<option value="${t.id}" ${t.id === M.source ? 'selected' : ''}>${T.esc(t.name)} · ${t.closed.length} сделок</option>`).join('')}</select>`);
  el.querySelector('[data-source]').onchange = e => { M.source = +e.target.value || null; const t = tests.find(x => x.id === M.source); if (t) M.symbol = t.symbol; T.keep(); T.go('monte'); }; el.querySelector('[data-source]').addEventListener('input', e => e.stopPropagation());
  if (M.source) { for (const id of ['win', 'take']) box(id).closest('.row').hidden = true; box('stop').closest('.card').hidden = true; }
  const x = T.FIRMS[M.firm], fee = box('fee'); if (T.ASSETS[M.symbol].bybit) fee.nextElementSibling.textContent = '$/' + C.coin(M.symbol).unit; if (prop && x && M.fee === '') { fee.closest('.row').insertAdjacentHTML('afterend', '<small style="color:var(--gold)">на сайте не указана, впишите свою</small>'); }
  if (/^US/.test(M.symbol)) box('stop').closest('.row').insertAdjacentHTML('beforebegin', `<div class="row"><span>Контракт, $</span><div class="seg">${[1, 10, 20, 50].map(c => `<button data-contract="${c}" class="${T.costs(M.symbol).contract === c ? 'on' : ''}">${c}</button>`).join('')}</div></div>`); el.querySelectorAll('[data-contract]').forEach(b => b.onclick = () => { T.costs(M.symbol).contract = +b.dataset.contract; T.keep(); T.go('monte'); });
  box('stop').closest('.card').insertAdjacentHTML('beforeend', '<p data-costs style="margin-top:8px;color:var(--muted);font-weight:650"></p>');
  if (prop) el.querySelector('[data-risks]').closest('.card').insertAdjacentHTML('afterend', '<div class="card" style="margin-top:14px"><h3>За сколько дней проходят</h3><canvas data-days style="width:100%;height:170px"></canvas></div>');
  const more = () => {
    const r = M.stop > 0 && Number.isFinite(C.costR(M)) ? C.costR(M) : 0, unit = C.coin(M.symbol)?.unit || 'лот'; el.querySelector('[data-costs]').textContent = M.stop > 0 ? `Всего на ${unit} $${ru(r * M.stop * C.pipCost(M.symbol, T.costs(M.symbol).contract), 2).replace(',00', '')}, это ${ru(r * 100, 1).replace(',0', '')} % вашего риска` : '';
    if (!(M.source || M.stop > 0)) return; const f = prop && T.runFirm(M), c = el.querySelector('[data-days]'); if (!c) return; const {ctx, w, h} = T.fit(c); if (!f?.took.length) return;
    const L = f.took, max = L[Math.floor(L.length * 0.98)] || 1, n = Math.min(28, max), size = Math.max(1, Math.ceil(max / n)), B = []; for (const d of L) { const k = Math.floor((d - 1) / size); if (k <= n) B[k] = (B[k] || 0) + 1; } const top = Math.max(...B.filter(Boolean)), bw = (w - 20) / B.length, half = Math.floor((f.days - 1) / size); ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
    for (let k = 0; k < B.length; k++) { const y = (B[k] || 0) / top * (h - 52); ctx.globalAlpha = k === half ? 1 : 0.45; ctx.fillStyle = chart.color('up'); ctx.fillRect(10 + k * bw, h - 24 - y, bw - 2, y); ctx.globalAlpha = 1; ctx.fillStyle = chart.color('muted'); if (k % Math.ceil(B.length / 6) === 0) ctx.fillText(String(k * size + 1), 10 + k * bw + bw / 2, h - 8); } ctx.fillStyle = chart.color('text'); ctx.fillText(`половина успевает за ${f.days}`, Math.max(80, Math.min(w - 80, 10 + half * bw + bw / 2)), 12);
  };
  el.addEventListener('input', more); more();
};
page.value = () => { const r = T.S.monte.stop > 0 && T.runFirm(T.S.monte); return r ? Math.round(r.big) + ' %' : ''; }; page.note = 'Шанс пройти проп-фирму';
}
