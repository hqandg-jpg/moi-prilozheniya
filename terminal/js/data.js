// Активы, история, свечи любого таймфрейма. Время везде — целые минуты UTC от 01.01.1970.
window.T = window.T || {};
T.ASSETS = {
  BTCUSDT: {name: 'BTC/USDT', group: 'Крипта',  digits: 1, pip: 1, crypto: true},
  EURUSD:  {name: 'EUR/USD',  group: 'Форекс',  digits: 5, pip: 0.0001},
  US100:   {name: 'NASDAQ',   group: 'Индексы', digits: 2, pip: 1},
  US500:   {name: 'S&P 500',  group: 'Индексы', digits: 2, pip: 1},
  XAUUSD:  {name: 'XAU/USD',  group: 'Металлы', digits: 2, pip: 0.1},
};
T.TF = [[1, '1м'], [5, '5м'], [15, '15м'], [30, '30м'], [60, '1ч'], [240, '4ч'], [1440, 'Д'], [10080, 'Н']];

// ---- история ----
// data/years.js:       window.YEARS = {EURUSD: [годы по порядку], …}
// data/EURUSD-ГОД.js:  T.put('EURUSD', ГОД, {k: 100000, t: […], o: […], h: […], l: […], c: […]})
//   k — множитель, цены целые. t — минуты: первая целиком, дальше разница с прошлой строкой.
//   o — разница с прошлым закрытием (у первой сама цена). h, l, c — разница с открытием этой же строки.
//   у биткоина ещё v — объём и b — рыночные покупки, в десятых долях BTC.
const store = T.store = {}, waiting = {}, cache = {};
T.put = (symbol, year, d) => {
  const n = d.t.length, m = {n, t: new Int32Array(n)};
  for (const x of ['o', 'h', 'l', 'c', 'v', 'b']) if (d[x]) m[x] = new Float64Array(n);
  let t = 0, close = 0;
  for (let i = 0; i < n; i++) {
    t = m.t[i] = t + d.t[i];
    const open = close + d.o[i];
    close = open + d.c[i];
    m.o[i] = open / d.k; m.h[i] = (open + d.h[i]) / d.k; m.l[i] = (open + d.l[i]) / d.k; m.c[i] = close / d.k;
    if (d.v) { m.v[i] = d.v[i] / 10; m.b[i] = d.b[i] / 10; }
  }
  (store[symbol] ||= {})[year] = m;
  for (const key in cache) if (key.startsWith(symbol + '|')) delete cache[key];
};
T.years = symbol => (window.YEARS || {})[symbol] || [];
T.loaded = symbol => Object.keys(store[symbol] || {}).map(Number).sort((a, b) => a - b);
T.load = (symbol, year) => waiting[symbol + year] ||= new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = 'data/' + symbol + '-' + year + '.js'; s.onload = ok; s.onerror = () => no(new Error('Нет файла ' + s.src));
  document.head.append(s);
});
// прошлый год, которого ещё нет в памяти; больше нечего грузить — null
T.earlier = symbol => { const have = T.loaded(symbol)[0]; return T.years(symbol).filter(y => !have || y < have).pop() || null; };

// ---- время: летнее время Нью-Йорка и начало свечи ----
const sunday = (y, month, nth) => (7 - new Date(Date.UTC(y, month, 1)).getUTCDay()) % 7 + 1 + (nth - 1) * 7;
const summer = {};
T.newYork = t => {                                                   // Нью-Йорк минус UTC, в минутах
  const y = new Date(t * 60000).getUTCFullYear();
  const [from, to] = summer[y] ||= [Date.UTC(y, 2, sunday(y, 2, 2), 7) / 60000, Date.UTC(y, 10, sunday(y, 10, 1), 6) / 60000];
  return t >= from && t < to ? -240 : -300;
};
// до часа — ровное деление; 4ч, Д, Н — от 17:00 по Нью-Йорку, у биткоина от 00:00 UTC, неделя с понедельника
T.start = (symbol, tf, t) => {
  if (tf <= 60) return Math.floor(t / tf) * tf;
  if (T.ASSETS[symbol].crypto) return tf === 10080 ? Math.floor((t - 5760) / tf) * tf + 5760 : Math.floor(t / tf) * tf;
  const shift = T.newYork(t), ny = t + shift, day = Math.floor((ny - 1020) / 1440) * 1440 + 1020;
  if (tf === 240) return day + Math.floor((ny - day) / 240) * 240 - shift;
  return tf === 1440 ? day - shift : day - new Date(day * 60000).getUTCDay() * 1440 - shift;
};

// ---- граница времени: позже неё не видно ничего и нигде (реплей, бэктест) ----
T.cut = Infinity;
T.setCut = t => { T.cut = t; for (const key in cache) delete cache[key]; };
const around = (symbol, t) => {                                      // минуты по обе стороны от t: [последняя раньше t, первая не раньше t]
  let before = null, after = null;
  for (const year of T.loaded(symbol)) {
    const m = store[symbol][year].t; let a = 0, b = m.length;
    while (a < b) { const k = (a + b) >> 1; if (m[k] < t) a = k + 1; else b = k; }
    if (a) before = m[a - 1]; if (a < m.length && after === null) after = m[a];
  }
  return [before, after];
};
T.prev = (symbol, t) => around(symbol, t)[0]; T.next = (symbol, t) => around(symbol, t)[1];
// минуты отрезка: [{t, o, h, l, c, v, b}, …], не дальше границы времени
T.minutes = (symbol, from, to) => {
  const out = [];
  for (const year of T.loaded(symbol)) {
    const m = store[symbol][year]; let a = 0, b = m.n;
    while (a < b) { const k = (a + b) >> 1; if (m.t[k] < from) a = k + 1; else b = k; }
    for (; a < m.n && m.t[a] < to && m.t[a] < T.cut; a++) out.push({t: m.t[a], o: m.o[a], h: m.h[a], l: m.l[a], c: m.c[a], v: m.v ? m.v[a] : 0, b: m.b ? m.b[a] : 0});
  }
  return out;
};

// ---- свечи таймфрейма из минуток: {n, t, o, h, l, c, v, b} ----
T.bars = (symbol, tf) => cache[symbol + '|' + tf] ||= (() => {
  const B = {n: 0, t: [], o: [], h: [], l: [], c: [], v: [], b: []};
  let now = NaN, i = -1;
  for (const year of T.loaded(symbol)) {
    const m = store[symbol][year];
    for (let k = 0; k < m.n && m.t[k] < T.cut; k++) {
      const s = T.start(symbol, tf, m.t[k]);
      if (s !== now) {
        now = s; i++;
        B.t.push(s); B.o.push(m.o[k]); B.h.push(m.h[k]); B.l.push(m.l[k]); B.c.push(m.c[k]);
        B.v.push(m.v ? m.v[k] : 0); B.b.push(m.b ? m.b[k] : 0);
      } else {
        if (m.h[k] > B.h[i]) B.h[i] = m.h[k];
        if (m.l[k] < B.l[i]) B.l[i] = m.l[k];
        B.c[i] = m.c[k];
        if (m.v) { B.v[i] += m.v[k]; B.b[i] += m.b[k]; }
      }
    }
  }
  B.n = i + 1;
  return B;
})();

// ---- числа и часы ----
T.price = (symbol, p) => p.toFixed(T.ASSETS[symbol].digits);
T.MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
T.DAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
T.two = x => String(x).padStart(2, '0');
// местные часы компьютера; выбор другого пояса добавляется здесь, свечи от него не меняются
T.clock = t => {
  const d = new Date(t * 60000);
  return {y: d.getFullYear(), mo: d.getMonth(), d: d.getDate(), wd: d.getDay(), h: d.getHours(), m: d.getMinutes()};
};

// ---- сохранение в IndexedDB: await T.save('имя', значение), await T.read('имя') ----
const base = new Promise((ok, no) => {
  const r = indexedDB.open('terminal', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const ask = async (mode, run) => {
  const s = (await base).transaction('kv', mode).objectStore('kv');
  return new Promise((ok, no) => { const r = run(s); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
};
T.save = (key, value) => ask('readwrite', s => s.put(value, key));
T.read = key => ask('readonly', s => s.get(key));
