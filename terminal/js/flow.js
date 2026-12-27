// Order flow по биткоину: слои рисуются из клеток «минута × 5 $». Сами клетки из настоящих сделок сделает следующий промпт.
// data/cells.js: window.CELLS = {from: первая минута, step: 5, minutes: [[[цена, куплено, продано], …], …]} — объём в BTC, цена — низ клетки
{
T.S.layers ||= [];
const LAYERS = [['foot', 'Футпринт'], ['volume', 'Объём и дельта'], ['cvd', 'Накопленная дельта'], ['profile', 'Профиль дня'], ['big', 'Крупные ордера'], ['hidden', 'Скрытые заявки']];
const on = id => T.flow && T.S.layers.includes(id), kept = new Map();
T.ICONS.flow = '<path d="M4 4h5v3H4zM11 4h5v3h-5zM4 8.5h5v3H4zM11 8.5h5v3h-5zM4 13h5v3H4zM11 13h5v3h-5z"/>';
// одна функция на все слои: сложить клетки отрезка в строки высотой row $. {low, rows: [{buy, sell}], buy, sell, poc: номер самой торгуемой} или null
T.cells = (from, to, row) => {
  const C = window.CELLS, end = Math.min(to, T.cut), key = from + '|' + end + '|' + row;
  if (!C || end <= C.from || from >= C.from + C.minutes.length) return null;
  if (kept.has(key)) return kept.get(key);
  const sum = new Map(); let low = Infinity, high = -Infinity;
  for (let m = Math.max(from, C.from); m < Math.min(end, C.from + C.minutes.length); m++) for (const [p, buy, sell] of C.minutes[m - C.from]) {
    const k = Math.floor(p / row), s = sum.get(k) || {buy: 0, sell: 0}; s.buy += buy; s.sell += sell; sum.set(k, s); if (k < low) low = k; if (k > high) high = k;
  }
  if (low > high) return null;
  const rows = []; let buy = 0, sell = 0, poc = 0;
  for (let k = low; k <= high; k++) { const s = sum.get(k) || {buy: 0, sell: 0}; rows.push(s); buy += s.buy; sell += s.sell; if (s.buy + s.sell > rows[poc].buy + rows[poc].sell) poc = rows.length - 1; }
  const out = {low: low * row, row, rows, buy, sell, poc}; if (kept.size > 4000) kept.clear(); kept.set(key, out); return out;
};
const short = v => v >= 1000 ? (v / 1000).toFixed(1).replace('.', ',') + 'к' : v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v);
chart.layers.push((ctx, c) => {
  if (!on('foot') || c.barW < 34) return;
  const row = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find(r => r / (c.hi - c.lo) * c.H >= 13.5) || 1000, L = []; let max = 0;
  for (let i = c.from; i <= c.to; i++) { const q = T.cells(c.bars.t[i], c.bars.t[i] + c.tf, row); if (q) { L.push([i, q]); for (const r of q.rows) max = Math.max(max, r.buy, r.sell); } }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [i, q] of L) {
    const left = c.x(i) - c.barW * 0.36, w = c.barW * 0.38, h = row / (c.hi - c.lo) * c.H;
    ctx.fillStyle = c.color('chart'); ctx.fillRect(c.x(i) - c.barW / 2, 0, c.barW, c.H);                                    // под клетками обычной свечи нет
    ctx.fillStyle = c.color(c.bars.c[i] >= c.bars.o[i] ? 'up' : 'dn'); ctx.fillRect(left - 7, c.y(Math.max(c.bars.o[i], c.bars.c[i])), 4, Math.max(1, Math.abs(c.y(c.bars.o[i]) - c.y(c.bars.c[i])))); ctx.fillRect(left - 5.5, c.y(c.bars.h[i]), 1, c.y(c.bars.l[i]) - c.y(c.bars.h[i]));
    q.rows.forEach((r, k) => {
      const y = c.y(q.low + (k + 1) * row), under = q.rows[k - 1], over = q.rows[k + 1];
      [[r.sell, 'dn', left, over && r.sell > 3 * over.buy], [r.buy, 'up', left + w, under && r.buy > 3 * under.sell]].forEach(([v, color, x, strong]) => {
        ctx.globalAlpha = strong && v > max * 0.06 ? 1 : 0.07 + 0.55 * Math.sqrt(v / max); ctx.fillStyle = c.color(color); ctx.fillRect(x, y, w - 1, h - 1); ctx.globalAlpha = 1;
        if (h >= 11 && w >= 25) { ctx.fillStyle = c.color('text'); ctx.fillText(short(v), x + w / 2, y + h / 2); }
      });
      if (k === q.poc) { ctx.strokeStyle = c.color('gold'); ctx.lineWidth = 2; ctx.strokeRect(left, y, 2 * w - 1, h - 1); ctx.lineWidth = 1; }
    });
  }
});
chart.layers.push((ctx, c) => {                                                // профиль каждого дня: покупки и продажи своими долями
  if (!on('profile')) return;
  const step = c.step(), row = [5, 10, 20, 25, 50, 100, 200, 250, 500].find(r => r / (c.hi - c.lo) * c.H >= 3) || 500;
  for (let d = Math.floor(c.bars.t[c.from] / 1440) * 1440; d <= c.bars.t[c.to]; d += 1440) {
    const q = T.cells(d, d + 1440, row); if (!q) continue;
    const x = c.x(c.indexAt(d)) - c.barW / 2, wide = Math.min(260, 0.35 * 1440 / c.tf * c.barW), max = q.rows[q.poc].buy + q.rows[q.poc].sell, h = Math.max(1, row / (c.hi - c.lo) * c.H - 0.5);
    q.rows.forEach((r, k) => { const y = c.y(q.low + (k + 1) * row), b = r.buy / max * wide; ctx.globalAlpha = 0.6; ctx.fillStyle = c.color('up'); ctx.fillRect(x, y, b, h); ctx.fillStyle = c.color('dn'); ctx.fillRect(x + b, y, r.sell / max * wide, h); });
    ctx.globalAlpha = 1; ctx.fillStyle = c.color('gold'); ctx.fillRect(x, c.y(q.low + (q.poc + 0.5) * row) - 1, 1440 / c.tf * c.barW, 2);
  }
});
// полосы под графиком: каждый столбик ровно под своей свечой
const volume = {height: 112, draw(ctx, c, top, h) {
  const B = c.bars; let max = 1; for (let i = c.from; i <= c.to; i++) max = Math.max(max, B.v[i]);
  ctx.fillStyle = c.color('panel'); ctx.fillRect(0, top, c.W + 76, h); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = c.from; i <= c.to; i++) {
    const buy = B.b[i], sell = B.v[i] - buy, all = h - 44, w = Math.max(1, c.barW * 0.78), x = c.x(i) - w / 2, a = buy / max * all, b = sell / max * all, base = top + h - 26;
    ctx.globalAlpha = buy >= sell ? 0.86 : 0.4; ctx.fillStyle = c.color('up'); ctx.fillRect(x, base - a, w, a); ctx.globalAlpha = sell > buy ? 0.86 : 0.4; ctx.fillStyle = c.color('dn'); ctx.fillRect(x, base - a - b, w, b); ctx.globalAlpha = 1;
    if (c.barW >= 38) { ctx.fillStyle = c.color(buy >= sell ? 'upink' : 'dnink'); ctx.fillText((buy >= sell ? '+' : '−') + short(Math.abs(buy - sell)), c.x(i), base + 13); }
  }
  ctx.textAlign = 'left'; ctx.fillStyle = c.color('muted'); ctx.fillText('Объём и дельта', 10, top + 11);
}}, cvd = {height: 78, draw(ctx, c, top, h) {
  const B = c.bars, L = []; let s = 0; for (let i = c.from; i <= c.to; i++) L.push(s += 2 * B.b[i] - B.v[i]);
  const lo = Math.min(0, ...L), hi = Math.max(0, ...L), y = v => top + 20 + (hi - v) / (hi - lo || 1) * (h - 28);
  ctx.fillStyle = c.color('panel'); ctx.fillRect(0, top, c.W + 76, h); ctx.strokeStyle = c.color('series'); ctx.lineWidth = 2; ctx.beginPath(); L.forEach((v, k) => ctx.lineTo(c.x(c.from + k), y(v))); ctx.stroke(); ctx.lineWidth = 1;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = c.color('muted'); ctx.fillText('Накопленная дельта ' + (s < 0 ? '−' : '+') + short(Math.abs(s)), 10, top + 11);
}};
T.flowBar = () => {
  chart.panes = [...chart.panes.filter(p => p !== volume && p !== cvd), ...(on('volume') ? [volume] : []), ...(on('cvd') ? [cvd] : [])];      // чужие полосы, например ATR, остаются
  $('under').innerHTML = !T.flow ? '' : `<div style="display:flex;gap:8px;height:44px;align-items:center;padding:0 12px;overflow-x:auto;border-top:1px solid var(--edge)">${LAYERS.map(([id, n]) => `<button class="btn ${on(id) ? 'on' : ''}" style="height:30px;flex:none;border:1px solid var(--line)" data-layer="${id}">${n}</button>`).join('')}${window.CELLS ? '' : '<small style="color:var(--faint)">Сделок пока нет</small>'}</div>`;
  chart.resize();
};
$('under').onclick = e => { const id = e.target.dataset.layer; if (!id) return; T.S.layers = on(id) ? T.S.layers.filter(x => x !== id) : [...T.S.layers, id]; if (id === 'foot' && on(id)) { chart.barW = Math.max(118, chart.barW); chart.toEnd(); } T.flowBar(); T.keep(); };
T.page('flow', {name: 'Order flow', color: '#8B5CF6', icon: 'flow', open() { T.flow = true; T.go(null); T.open('BTCUSDT', 5).then(T.flowBar); }, picture(canvas) {
  const B = T.bars('BTCUSDT', 30), {ctx, w, h} = T.fit(canvas), L = window.CELLS ? B.t.slice(-6).map(t => T.cells(t, t + 30, 100)).filter(Boolean) : [];           // только настоящие сделки, рисунка для вида нет
  if (!L.length) return;
  const lo = Math.min(...L.map(q => q.low)), hi = Math.max(...L.map(q => q.low + q.rows.length * 100)), max = Math.max(...L.flatMap(q => q.rows.map(r => Math.max(r.buy, r.sell)))), s = h / ((hi - lo) / 100), cw = w / L.length;
  L.forEach((q, i) => q.rows.forEach((r, k) => { const y = h - (q.low - lo) / 100 * s - (k + 1) * s; [['dn', r.sell, 0], ['up', r.buy, 1]].forEach(([color, v, side]) => { ctx.globalAlpha = 0.12 + 0.8 * Math.sqrt(v / max); ctx.fillStyle = chart.color(color); ctx.fillRect(i * cw + side * cw * 0.45, y, cw * 0.44, s - 2); }); }));
}});
const open = T.open; T.open = (symbol, tf) => { if (T.flow && symbol !== 'BTCUSDT') { T.flow = false; T.flowBar(); } return open(symbol, tf); };      // другой актив — выход из раздела
}
