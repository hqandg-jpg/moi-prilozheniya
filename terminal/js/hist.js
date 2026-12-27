// История: загрузка архивов прямо в терминале, биткоин и его сделки с Binance, хранение в браузере (IndexedDB).
// Архивы: histdata.com (ZIP или CSV), data.binance.vision (klines и aggTrades). К сайтам терминал обращается только по нажатию кнопки.
{
const read = T.read, years = T.years, load = T.load;
let saved = {};
const page = new Promise(ok => document.readyState === 'loading' ? addEventListener('DOMContentLoaded', ok) : ok());
navigator.storage?.persist?.().catch(() => {});                                  // просим браузер не стирать историю
const ready = Promise.all([read('years').catch(() => null), page]).then(([y]) => { saved = y || {}; });
T.read = async key => { await ready; return read(key); };                        // экран стартует, когда известны годы и загружены все файлы
T.years = s => [...new Set([...years(s), ...(saved[s] || [])])].sort((a, b) => a - b);
const waiting = {}, bump = () => T.setCut(T.cut);
T.load = (s, y) => T.store[s]?.[y] ? Promise.resolve() : !(saved[s] || []).includes(y) ? load(s, y) : waiting[s + y] ||= read(`y|${s}|${y}`).then(m => { delete waiting[s + y]; if (!m) throw new Error('Нет истории ' + s + ' ' + y); (T.store[s] ||= {})[y] = m; bump(); });
T.need = async (s, from) => {                                                    // история в памяти не короче, чем с минуты from
  const L = T.years(s); if (!L.length) return; if (!T.loaded(s).length) await T.load(s, L.at(-1));
  while (T.earlier(s) && T.store[s][T.loaded(s)[0]].t[0] > from) await T.load(s, T.earlier(s));
};
const KEYS = ['t', 'o', 'h', 'l', 'c', 'v', 'b'], yearOf = t => new Date(t * 60000).getUTCFullYear();
const blank = (n, vol) => { const m = {n, t: new Int32Array(n)}; for (const k of KEYS.slice(1, vol ? 7 : 5)) m[k] = new Float64Array(n); return m; };
const keepYear = async (s, y) => { await T.save(`y|${s}|${y}`, T.store[s][y]); if (!(saved[s] ||= []).includes(y)) { saved[s] = [...saved[s], y].sort((a, b) => a - b); await T.save('years', saved); } };
const join = (A, B) => {                                                         // две упорядоченные истории; одинаковая минута берётся из B
  const vol = !!(A.v || B.v), m = blank(A.n + B.n, vol); let i = 0, j = 0, n = 0;
  while (i < A.n || j < B.n) { const b = j < B.n && (i >= A.n || B.t[j] <= A.t[i]), S = b ? B : A, k = b ? j : i; if (b && i < A.n && A.t[i] === B.t[j]) i++; for (const q of KEYS) if (m[q]) m[q][n] = S[q] ? S[q][k] : 0; n++; if (b) j++; else i++; }
  for (const q of KEYS) if (m[q]) m[q] = m[q].slice(0, n); m.n = n; return m;
};
T.merge = async (s, R) => {                                                      // добавить минуты в историю, по годам
  let a = 0; const touched = [];
  while (a < R.n) {
    const y = yearOf(R.t[a]), end = Date.UTC(y + 1, 0, 1) / 60000; let z = a; while (z < R.n && R.t[z] < end) z++;
    const part = {n: z - a}; for (const q of KEYS) if (R[q]) part[q] = R[q].slice(a, z);
    if (T.years(s).includes(y)) await T.load(s, y); const old = T.store[s]?.[y];
    (T.store[s] ||= {})[y] = old ? join(old, part) : part; touched.push(y); a = z;
  }
  bump(); for (const y of touched) await keepYear(s, y);
  const L = T.loaded(s); for (const y of T.years(s)) if (y > L[0] && y < L.at(-1)) await T.load(s, y);
};
T.persist = async s => {                                                         // сохранить догруженное; минуты нового года уходят в свой год
  const y = T.loaded(s).at(-1); if (!y) return; const m = T.store[s][y], end = Date.UTC(y + 1, 0, 1) / 60000;
  if (m.t[m.n - 1] >= end) { let k = m.n; while (k && m.t[k - 1] >= end) k--; const a = {n: k}, b = {n: m.n - k}; for (const q of KEYS) if (m[q]) { a[q] = m[q].slice(0, k); b[q] = m[q].slice(k); } T.store[s][y] = a; T.store[s][y + 1] = b; bump(); await keepYear(s, y + 1); }
  await keepYear(s, y);
};

// ---- ZIP без чужих библиотек ----
const unzip = async file => {
  const tail = new DataView(await file.slice(Math.max(0, file.size - 65600)).arrayBuffer()); let e = tail.byteLength - 22;
  while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('архив повреждён или скачан не целиком');
  const count = tail.getUint16(e + 10, true), size = tail.getUint32(e + 12, true), at = tail.getUint32(e + 16, true), dir = new DataView(await file.slice(at, at + size).arrayBuffer()), out = []; let p = 0;
  for (let i = 0; i < count; i++) {
    const way = dir.getUint16(p + 10, true), packed = dir.getUint32(p + 20, true), n = dir.getUint16(p + 28, true), x = dir.getUint16(p + 30, true), c = dir.getUint16(p + 32, true), pos = dir.getUint32(p + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(dir.buffer, p + 46, n)); p += 46 + n + x + c;
    if (/\.csv$/i.test(name) || (/\.txt$/i.test(name) && count === 1)) out.push({name, open: async () => { const h = new DataView(await file.slice(pos, pos + 30).arrayBuffer()), a = pos + 30 + h.getUint16(26, true) + h.getUint16(28, true), s = file.slice(a, a + packed).stream(); return way === 0 ? s : s.pipeThrough(new DecompressionStream('deflate-raw')); }});
  }
  return out;
};
const lines = async (stream, take) => { const r = stream.getReader(), d = new TextDecoder(); let rest = ''; for (;;) { const {done, value} = await r.read(); const L = (rest + (done ? d.decode() : d.decode(value, {stream: true}))).split('\n'); rest = done ? '' : L.pop(); for (const x of L) if (x) take(x); if (done) return; } };
const symbolOf = name => [[/EUR_?USD/i, 'EURUSD'], [/XAU_?USD/i, 'XAUUSD'], [/NSX_?USD|NAS100|US100|USTEC/i, 'US100'], [/SPX_?USD|US500|SPX500/i, 'US500'], [/BTC_?USDT/i, 'BTCUSDT']].find(x => x[0].test(name))?.[1];

// ---- в каком поясе записан архив: форекс открывается в воскресенье в 17:00 по Нью-Йорку, золото и индексы в 18:00 ----
const ZONES = [['Нью-Йорк без летнего времени', () => -300], ['Нью-Йорк с летним временем', t => T.newYork(t + 300)], ['UTC', () => 0], ['Лондон', t => C(t, 'Europe/London')], ['UTC+2 с летним временем', t => T.newYork(t - 120) + 420], ['UTC+3', () => 180]];
const C = (t, z) => T.core.shift(z, t);
T.zoneOf = (symbol, t) => {
  const open = symbol === 'EURUSD' ? 1020 : 1080, L = []; for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > 2400) L.push(t[i]);
  if (!L.length) return [...ZONES[0], null];
  const score = ZONES.map(([name, f]) => L.filter(x => { const u = x - f(x), m = (((u + T.newYork(u)) % 1440) + 1440) % 1440; return m >= open - 5 && m <= open + 20; }).length / L.length), best = score.indexOf(Math.max(...score));
  return [...ZONES[score[best] < 0.4 ? 0 : best], score[best]];
};

// ---- сделки биткоина → клетки «минута × 5 $» и крупные ордера ----
// третье с конца поле сделки «покупатель был мейкером»: да — значит, рынком продавали; нет — рынком покупали
const hours = new Map();                                                         // час → {m: 60 списков клеток, big: [[мс, цена, BTC, 1 покупка | −1 продажа]]}
const sorter = done => {                                                         // принимает сделки по порядку, отдаёт готовые часы
  let hour = null, cells, big, last = {};
  const drop = s => { const q = last[s]; if (q && q.v >= 20) big.push([q.ms, q.sum / q.v, +q.v.toFixed(3), s]); last[s] = null; };
  const flush = () => { if (hour === null) return; drop(1); drop(-1); done(hour, {m: cells.map(M => [...M].map(([p, x]) => [p, +x[0].toFixed(5), +x[1].toFixed(5)])), big}); };
  return {add(ms, price, v, maker) {
    const h = Math.floor(ms / 3600000); if (h !== hour) { flush(); hour = h; cells = Array.from({length: 60}, () => new Map()); big = []; last = {}; }
    const M = cells[Math.floor(ms / 60000) % 60], p = Math.floor(price / 5) * 5, x = M.get(p) || [0, 0]; x[maker ? 1 : 0] += v; M.set(p, x);
    const s = maker ? -1 : 1, q = last[s]; if (q && q.ms === ms) { q.v += v; q.sum += v * price; } else { drop(s); last[s] = {ms, v, sum: v * price}; }
  }, flush() { flush(); hour = null; }};
};
const NONE = [];
T.showCells = () => {
  if (!hours.size) return; const L = [...hours.keys()].sort((a, b) => a - b), minutes = []; T.BIG = [];
  for (let h = L[0]; h <= L.at(-1); h++) { const x = hours.get(h); for (let i = 0; i < 60; i++) minutes.push(x ? x.m[i] : NONE); if (x) T.BIG.push(...x.big); }
  window.CELLS = {from: L[0] * 60, step: 5, minutes}; T.dropCells?.();
};
const keepHour = (h, x) => { hours.set(h, x); return T.save('c|' + h, x); };
T.BIG = [];
ready.then(async () => { const L = await read('hours').catch(() => null); if (!L) return; for (const h of L) { const x = await read('c|' + h); if (x) hours.set(h, x); } T.showCells(); if (T.flowBar) T.flowBar(); T.chart?.draw(); });
const keepHours = () => T.save('hours', [...hours.keys()]);
T.sorter = sorter; T.hours = hours;

// ---- разбор одного файла ----
const parse = async (name, stream) => {
  const s = symbolOf(name); if (!s) throw new Error('не понял по названию, какой это актив');
  const P = {t: [], o: [], h: [], l: [], c: [], v: [], b: []}; let kind = null, first = NaN, trades = null, got = new Set(), jobs = [], edge = null;
  await lines(stream, x => {
    if (!kind) {
      const f = x.split(/[;,]/);
      if (/^\d{8} \d{6}[;,]/.test(x)) kind = 'hist'; else if (/^\d{4}\.\d\d\.\d\d,\d\d:\d\d,/.test(x)) kind = 'mt'; else if (/^\d{12,},/.test(x) && f.length >= 11) kind = 'kline'; else if (/^\d+,/.test(x) && /true|false/i.test(f[6] || '')) { kind = 'trades'; trades = sorter((h, q) => { got.add(h); jobs.push(keepHour(h, q)); }); } else return;
    }
    const f = x.split(/[;,]/);
    if (kind === 'trades') { let ms = +f[5]; if (ms > 1e14) ms = Math.floor(ms / 1000); trades.add(ms, +f[1], +f[2], /true/i.test(f[6])); return; }
    let t, k = 1;
    if (kind === 'hist') { const d = f[0]; t = Date.UTC(+d.slice(0, 4), d.slice(4, 6) - 1, +d.slice(6, 8), +d.slice(9, 11), +d.slice(11, 13)) / 60000; }
    else if (kind === 'mt') { const d = f[0], h = f[1]; t = Date.UTC(+d.slice(0, 4), d.slice(5, 7) - 1, +d.slice(8, 10), +h.slice(0, 2), +h.slice(3, 5)) / 60000; k = 2; }
    else { t = +f[0]; t = Math.floor(t / (t > 1e14 ? 6e7 : 6e4)); P.v.push(+f[5]); P.b.push(+f[9]); }
    if (!(+f[k + 3] > 0)) { if (kind === 'kline') { P.v.pop(); P.b.pop(); } return; } P.t.push(t); P.o.push(+f[k]); P.h.push(+f[k + 1]); P.l.push(+f[k + 2]); P.c.push(+f[k + 3]);
  });
  if (trades) { trades.flush(); await Promise.all(jobs); await keepHours(); return {s, trades: got.size}; }
  if (!P.t.length) throw new Error('внутри нет минутных свечей');
  let zone = ['UTC']; if (kind !== 'kline') { zone = T.zoneOf(s, P.t); P.t = P.t.map(t => t - zone[1](t)); }
  const order = P.t.map((_, i) => i); if (P.t.some((t, i) => i && t <= P.t[i - 1])) order.sort((a, b) => P.t[a] - P.t[b]);
  const uniq = order.filter((k, i) => !i || P.t[k] !== P.t[order[i - 1]]), R = blank(uniq.length, kind === 'kline'); uniq.forEach((k, i) => { for (const q of KEYS) if (R[q]) R[q][i] = P[q][k]; });
  return {s, R, zone: zone[0], sure: zone[2]};
};
T.importFiles = async (files, say) => {
  const report = [];
  for (const file of files) {
    if (/\.(html?|js|md|png|jpe?g)$/i.test(file.name)) continue;
    try {
      say(`Читаю ${file.name}…`);
      const inside = /\.zip$/i.test(file.name) ? await unzip(file) : [{name: file.name, open: async () => file.stream()}];
      if (!inside.length) throw new Error('внутри нет CSV');
      for (const x of inside) {
        const r = await parse(symbolOf(x.name) ? x.name : file.name, await x.open());
        if (r.trades) report.push(`${file.name}: сделки за ${r.trades} ч`); else { await T.merge(r.s, r.R); const d = t => new Date(t * 60000).toLocaleDateString('ru-RU', {timeZone: 'UTC'}); report.push(`${T.ASSETS[r.s].name}: ${r.R.n.toLocaleString('ru-RU')} минут, ${d(r.R.t[0])} — ${d(r.R.t[r.R.n - 1])}, пояс архива: ${r.zone}${r.sure === null ? ' (принят по описанию histdata, выходных в файле нет)' : ''}`); }
      }
    } catch (e) { report.push(`${file.name}: ${e.message}`); }
  }
  T.showCells(); return report;
};

// ---- Binance: только открытые рыночные данные, без ключей. Запросов не больше половины разрешённого ----
let spent = [], halt = 0;
const wait = ms => new Promise(ok => setTimeout(ok, ms));
T.binance = async (path, weight) => {
  for (let tries = 0; ;) {
    const now = Date.now(); spent = spent.filter(x => now - x[0] < 60000);
    if (now < halt || spent.reduce((s, x) => s + x[1], 0) + weight > 3000) { await wait(400); continue; }
    spent.push([now, weight]); let r = null;
    try { r = await fetch('https://data-api.binance.vision/api/v3/' + path); } catch (e) { if (++tries > 3) throw new Error('Binance не отвечает'); await wait(1500 * tries); continue; }
    if (r.ok) return r.json();
    if (r.status === 429 || r.status === 418) { halt = Date.now() + 1000 * (r.headers.get('Retry-After') || 60); if (++tries > 3) throw new Error('Binance просит подождать'); continue; }
    throw new Error('Binance ответил ' + r.status);
  }
};
const candles = L => { const R = blank(L.length, true); L.forEach((x, i) => { R.t[i] = x[0] / 60000; [1, 2, 3, 4, 5, 9].forEach((k, j) => R['ohlcvb'[j]][i] = +x[k]); }); return R; };
T.klines = async (from, to, say = () => {}) => {                                 // минуты [from, to)
  const parts = []; for (let t = from; t < to; t += 1000) parts.push(t); const out = new Array(parts.length); let next = 0, done = 0;
  const work = async () => { while (next < parts.length) { const k = next++, a = parts[k]; out[k] = await T.binance(`klines?symbol=BTCUSDT&interval=1m&limit=1000&startTime=${a * 60000}&endTime=${Math.min(to, a + 1000) * 60000 - 1}`, 2); say(++done / parts.length); } };
  await Promise.all([1, 2, 3, 4].map(work)); return candles(out.flat());
};
T.loadCandles = async (days, say) => {
  const now = Math.floor(Date.now() / 60000), month = 43200;
  for (let to = now, left = now - days * 1440; to > left; to -= month) {          // месяц за месяцем от сегодня назад: прервалось — готовое уже сохранено
    const from = Math.max(left, to - month); await T.merge('BTCUSDT', await T.klines(from, to, x => say(Math.round((now - to + x * (to - from)) / (now - left) * 100)))); T.draw();
  }
};
T.loadTrades = async (days, say) => {
  const end = Math.floor(Date.now() / 3600000), need = []; for (let h = end - 1; h >= end - days * 24; h--) if (!hours.has(h) || hours.get(h).part) need.push(h); let next = 0, done = 0;
  const work = async () => { while (next < need.length) {
    const h = need[next++]; let out = null; const S = sorter((k, x) => { if (k === h) out = x; }), stop = (h + 1) * 3600000; let L = await T.binance(`aggTrades?symbol=BTCUSDT&startTime=${h * 3600000}&endTime=${stop - 1}&limit=1000`, 4);
    while (L.length) { for (const x of L) if (x.T < stop) S.add(x.T, +x.p, +x.q, x.m); const z = L.at(-1); if (z.T >= stop || L.length < 1000) break; L = await T.binance(`aggTrades?symbol=BTCUSDT&fromId=${z.a + 1}&limit=1000`, 4); }
    S.flush(); if (out) { await keepHour(h, out); await keepHours(); } say(Math.round(++done / need.length * 100)); if (done % 6 === 0) T.showCells();
  } };
  await Promise.all([1, 2, 3, 4].map(work)); T.showCells();
};

// ---- окно «Данные» ----
const SITE = 'https://www.histdata.com/download-free-forex-historical-data/?/ascii/1-minute-bar-quotes/';
let busy = '';
T.dataWindow = () => {
  const seg = (id, L) => `<div class="seg">${L.map(([d, n]) => `<button data-${id}="${d}">${n}</button>`).join('')}</div>`;
  const w = T.window('Данные', `<div style="width:620px;max-width:100%"><div class="card"><h3>Евро, золото, NASDAQ, S&amp;P 500</h3><p style="color:var(--muted);margin-bottom:10px">Скачайте архивы на histdata.com и выберите их здесь, можно сразу все. На телефоне скачанное лежит в «Файлах», папка «Загрузки»</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${[['EURUSD', 'Евро'], ['XAUUSD', 'Золото'], ['NSXUSD', 'NASDAQ'], ['SPXUSD', 'S&amp;P 500']].map(([s, n]) => `<a class="second" style="color:inherit;text-decoration:none" target="_blank" rel="noopener noreferrer" href="${SITE + s}">${n} ↗</a>`).join('')}</div>
    <label class="main" style="display:inline-block;cursor:pointer">Выбрать архивы<input type="file" multiple accept=".zip,.csv,.txt" style="position:absolute;opacity:0;width:1px;height:1px"></label></div>
    <div class="card" style="margin-top:12px"><h3>Биткоин с Binance</h3><div class="row"><span>Минутные свечи</span>${seg('candles', [[90, '3 месяца'], [365, 'Год'], [730, '2 года']])}</div><div class="row"><span>Сделки для Order flow</span>${seg('trades', [[1, '1 день'], [3, '3 дня'], [10, '10'], [30, '30']])}</div><small>Свечи за 2 года — примерно 180 МБ, сделки — от 100 МБ за день. На Binance уходит только запрос цен</small></div>
    <div class="card" style="margin-top:12px"><h3>Bybit</h3><p style="color:var(--muted);margin-bottom:8px">Неделя загружается сама. Для бэктестов возьмите больше</p><div class="row" style="flex-wrap:wrap"><select class="field" data-by>${Object.keys(T.ASSETS).filter(s => T.ASSETS[s].bybit && !T.ASSETS[s].off).map(s => `<option value="${s}" ${s === chart.symbol ? 'selected' : ''}>${T.esc(T.ASSETS[s].name)}</option>`).join('')}</select>${seg('bybit', [[30, 'Месяц'], [90, '3 месяца'], [365, 'Год'], [730, '2 года']])}</div></div>
    <div data-say style="margin-top:12px;color:var(--muted);line-height:1.6"></div></div>`);
  const box = w.box, out = box.querySelector('[data-say]'), say = x => { const q = document.querySelector('[data-say]'); if (q) q.textContent = x; }, now = () => { if (busy) say(busy); else { out.innerHTML = Object.keys(T.ASSETS).filter(s => !T.ASSETS[s].bybit || T.years(s).length).map(s => { const L = T.years(s); return `${T.ASSETS[s].name}: ${L.length ? L[0] + (L.length > 1 ? '–' + L.at(-1) : '') : 'нет истории'}`; }).join('<br>') + (hours.size ? `<br>Сделки BTC: ${hours.size} ч` : ''); } };
  const run = async (name, f) => { if (busy) return; busy = name; say(name); try { const r = await f(x => { busy = `${name}: ${x} %`; say(busy); }); busy = ''; now(); if (r) out.innerHTML = r.map(T.esc).join('<br>'); await T.open(T.S.symbol, T.S.tf); T.flowBar?.(); T.askLive?.(); } catch (e) { busy = ''; say(e.message + '. Загруженное сохранено, нажмите ещё раз — докачается остальное'); } };
  const take = L => run('Читаю архивы', async () => { const r = await T.importFiles([...L], x => { busy = x; say(x); }); const ok = Object.keys(T.ASSETS).find(s => T.years(s).length); if (!T.years(T.S.symbol).length && ok) T.S.symbol = ok; return r; });
  box.querySelector('input').onchange = e => take(e.target.files);
  box.ondragover = e => e.preventDefault(); box.ondrop = e => { e.preventDefault(); take(e.dataTransfer.files); };
  box.addEventListener('click', e => { const d = e.target.dataset; if (d.bybit) { const s = box.querySelector('[data-by]').value; run('Скачиваю ' + T.ASSETS[s].name, async say => { await T.loadBybit(s, +d.bybit, say); T.S.symbol = s; }); } if (d.candles) run('Скачиваю свечи', say => T.loadCandles(+d.candles, say)); if (d.trades) run('Скачиваю сделки', say => T.loadTrades(+d.trades, say)); }); now();
};
}
