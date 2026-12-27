// Новости кружками под своими свечами. Самих новостей здесь ещё нет: их источник подключит следующий промпт.
// data/news.js: window.NEWS = [{t: минута UTC, money: 'USD', strong: true, name: 'Инфляция CPI', fact: '3,1 %', wait: '3,0 %', was: '2,9 %'}, …]
{
T.newsOn = true;
T.newsFor = symbol => (window.NEWS || []).filter(x => x.t < T.cut && (x.money === 'USD' || (symbol === 'EURUSD' && x.money === 'EUR')));
let spots = [];
chart.layers.push((ctx, c) => {
  spots = [];
  if (!T.newsOn || c.tf >= 240) return;
  for (const x of T.newsFor(c.symbol)) {
    const i = Math.floor(c.indexAt(x.t)), X = c.x(i);
    if (X < 0 || X > c.W || x.t < c.bars.t[0]) continue;
    const same = spots.find(s => s.i === i);
    if (same) { same.list.push(x); same.strong ||= x.strong; } else spots.push({i, x: X, y: c.H - 14, list: [x], strong: x.strong});
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const s of spots) {
    ctx.fillStyle = s.strong ? '#F0304A' : '#FF8A00'; ctx.beginPath(); ctx.arc(s.x, s.y, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.fillText(s.list.length > 1 ? s.list.length : s.list[0].money === 'EUR' ? '€' : '$', s.x, s.y + 0.5);
  }
});
const tip = T.el('<div class="card hidden" style="position:absolute;z-index:6;pointer-events:none;padding:10px 14px"></div>'); $('stage').append(tip);
chart.canvas.addEventListener('pointermove', e => {
  const m = chart.zone(e), s = spots.find(q => Math.hypot(q.x - m.x, q.y - m.y) < 11); tip.classList.toggle('hidden', !s);
  if (!s) return;
  tip.innerHTML = s.list.map(x => { const c = T.clock(x.t); return `<b>${T.two(c.h)}:${T.two(c.m)} ${T.esc(x.name)}</b><br><small>вышло ${T.esc(x.fact ?? '—')} · ждали ${T.esc(x.wait ?? '—')} · было ${T.esc(x.was ?? '—')}</small>`; }).join('<br>');
  tip.style.left = Math.min(s.x, chart.W - 260) + 'px'; tip.style.bottom = '64px';
});
}
