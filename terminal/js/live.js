// Живые цены: кнопка состояния, стакан и место для источника. Адресов и подключений здесь нет, их добавит следующий промпт.
// T.source = {
//   name, has(актив),                                  // какие активы есть у источника
//   history(актив, минута) → Promise [{t, o, h, l, c, v, b}, …],     // настоящие минуты с этой до сейчас
//   connect(актив, цена => …, состояние => …),           // живая цена
//   stop() }                                           // закрыть соединение
{
T.source = null;
T.S.live ??= true;
const STATES = {on: ['Онлайн', 'up'], load: ['Догружаю…', 'gold'], closed: ['Рынок закрыт', 'faint'], lost: ['Нет связи', 'dn'], off: ['История', 'faint']};
const state = T.el('<button class="btn"></button>'); $('top').append(state);
T.state = id => { T.liveState = id; state.innerHTML = `<i style="width:8px;height:8px;border-radius:50%;background:var(--${STATES[id][1]})"></i>${STATES[id][0]}`; };
T.state('off');
state.onclick = () => {
  if (!T.source) return T.window('Живые цены', 'Источник цен подключит следующий промпт');
  T.S.live = !T.S.live; T.keep(); T.connect();
};

const newest = symbol => T.store[symbol][T.loaded(symbol).at(-1)];
// поставить минуты в историю: такая же есть — заменить, новее — добавить. Другого пути нет, поэтому двойных минут не бывает
T.addMinutes = (symbol, list) => {
  const m = newest(symbol), last = m.t[m.n - 1], fresh = list.filter(x => x.t > last), same = list.find(x => x.t === last);
  const keys = ['o', 'h', 'l', 'c', ...(m.v ? ['v', 'b'] : [])];
  if (same) for (const k of keys) m[k][m.n - 1] = same[k] ?? 0;
  if (fresh.length) {
    for (const k of ['t', ...keys]) {
      const a = new m[k].constructor(m.n + fresh.length); a.set(m[k]); fresh.forEach((x, i) => a[m.n + i] = x[k] ?? 0); m[k] = a;
    }
    m.n += fresh.length;
  }
  T.setCut(T.cut);
};
const redraw = symbol => {                                           // новая свеча двигает график, только если стоим у последней
  if (chart.symbol !== symbol) return;
  const end = chart.atEnd, was = chart.bars.n; chart.bars = T.bars(symbol, chart.tf); if (end) chart.right += chart.bars.n - was; chart.draw();
};
T.connect = async () => {                                            // сначала настоящие минуты после последней свечи, потом живая цена
  const symbol = chart.symbol; T.source?.stop(); clearTimeout(T.again);
  if (!T.source || !T.S.live || T.cut !== Infinity || !T.source.has(symbol) || !T.loaded(symbol).length) return T.state('off');
  T.state('load');
  try {
    const m = newest(symbol); T.addMinutes(symbol, await T.source.history(symbol, m.t[m.n - 1]));
    if (chart.symbol !== symbol) return;
    redraw(symbol); T.draw(); T.state('on');
    T.source.connect(symbol, (price, now = Math.floor(Date.now() / 60000)) => {
      const m = newest(symbol), k = m.n - 1;
      if (now - m.t[k] > 2) return T.connect();                      // пропустили минуты — догружаем, ровную линию не рисуем
      const old = m.t[k] === now ? {o: m.o[k], h: m.h[k], l: m.l[k], v: m.v?.[k], b: m.b?.[k]} : {o: price, h: price, l: price};
      T.addMinutes(symbol, [{...old, t: now, h: Math.max(old.h, price), l: Math.min(old.l, price), c: price}]); redraw(symbol);
    }, T.state);
  } catch (e) { console.warn(e); T.state('lost'); T.again = setTimeout(T.connect, 5000); }
};
const openLive = T.open;
T.open = async (symbol, tf) => { const other = symbol !== chart.symbol; await openLive(symbol, tf); if (other || T.liveState === 'off') T.connect(); };

// ---- стакан: T.book = {price, sell: [[цена, объём], …], buy: [[цена, объём], …]} ----
T.book = null;
T.ICONS.book = '<path d="M4 4h12M4 7.5h8M4 12.5h9M4 16h12"/>';
T.drawBook = canvas => {
  const {ctx, w, h} = T.fit(canvas), Q = T.book, step = 20, mid = h / 2; ctx.textBaseline = 'middle'; ctx.font = '12px sans-serif';
  if (!Q) { ctx.fillStyle = chart.color('muted'); ctx.textAlign = 'center'; return ctx.fillText('Стакан подключит следующий промпт', w / 2, mid); }
  const fold = (L, up) => {                                          // продажи складываются вверх, покупки вниз: строка у цены не теряется
    const s = new Map(); for (const [p, v] of L) { const k = (up ? Math.ceil(p / step) : Math.floor(p / step)) * step; s.set(k, (s.get(k) || 0) + v); }
    return [...s].sort((a, b) => up ? a[0] - b[0] : b[0] - a[0]).slice(0, Math.floor((mid - 24) / 26));
  };
  const sides = [[fold(Q.sell, true), -1, 'dn'], [fold(Q.buy, false), 1, 'up']], max = Math.max(...sides.flatMap(s => s[0].map(x => x[1])));
  for (const [L, way, color] of sides) {
    const top = Math.max(...L.map(x => x[1]));
    L.forEach(([p, v], i) => {
      const y = mid + way * (30 + i * 26), len = v / max * (w - 130); T.bar(ctx, 62, y - 8, len, 16, chart.color(color));
      if (v === top) { ctx.strokeStyle = chart.color('gold'); ctx.lineWidth = 2; ctx.strokeRect(62, y - 8, len, 16); }
      ctx.textAlign = 'left'; ctx.fillStyle = chart.color('axis'); ctx.fillText(p.toLocaleString('ru-RU'), 0, y);
      ctx.textAlign = 'right'; ctx.fillStyle = chart.color('text'); ctx.fillText(v.toFixed(v < 10 ? 1 : 0), w, y);
    });
  }
  ctx.fillStyle = chart.color('text'); ctx.beginPath(); ctx.roundRect(0, mid - 14, w, 28, 8); ctx.fill();
  ctx.fillStyle = chart.color('chart'); ctx.textAlign = 'left'; ctx.font = '700 15px sans-serif'; ctx.fillText(T.price('BTCUSDT', Q.price), 12, mid);
};
T.button('book', 'Стакан', () => {
  if (!$('side').classList.contains('hidden')) return T.panel(null);
  T.drawBook(T.panel('Стакан BTC/USDT', '<canvas data-book style="width:100%;height:calc(100vh - 150px)"></canvas>').querySelector('canvas'));
});
setInterval(() => { const c = document.querySelector('[data-book]'); if (c && T.book) T.drawBook(c); }, 500);
}
