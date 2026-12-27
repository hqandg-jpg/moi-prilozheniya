// Bybit: история и живые цены бессрочных контрактов USDT. Только открытые данные рынка, без ключей и входа, сделок не открывает.
{
const HOST = 'https://api.bybit.com/v5/market/', WS = 'wss://stream.bybit.com/v5/public/linear', name = s => T.ASSETS[s]?.bybit, minute = () => Math.floor(Date.now() / 60000), wait = ms => new Promise(ok => setTimeout(ok, ms));
const get = async path => { for (let n = 1; ; n++) { let j = null; try { const r = await fetch(HOST + path); j = await r.json(); } catch (e) { if (n > 2) throw new Error('Bybit не отвечает. Проверьте интернет; если он есть, Bybit может быть закрыт в вашей сети или стране'); await wait(1200 * n); continue; } if (j.retCode === 0) return j.result; if (n > 3 || !/too many|limit/i.test(j.retMsg)) throw new Error('Bybit: ' + j.retMsg); await wait(1500 * n); } };
T.bybitKlines = async (s, from, to, say = () => {}) => {                         // минуты [from, to); биржа отдаёт новые первыми, до 1000 за раз
  const parts = []; for (let t = from; t < to; t += 1000) parts.push(t); const out = []; let k = 0, done = 0;
  const work = async () => { while (k < parts.length) { const i = k++, a = parts[i]; out[i] = (await get(`kline?category=linear&symbol=${name(s)}&interval=1&limit=1000&start=${a * 60000}&end=${Math.min(to, a + 1000) * 60000 - 1}`)).list.reverse(); say(++done / parts.length); } }; await Promise.all([1, 2, 3, 4].map(work));
  const L = out.flat(), R = {n: L.length, t: Int32Array.from(L, x => x[0] / 60000)}; 'ohlc'.split('').forEach((q, i) => { R[q] = Float64Array.from(L, x => +x[i + 1]); }); return R;
};
T.loadBybit = async (s, days, say) => { const now = minute() + 1, left = now - days * 1440; for (let to = now; to > left; to -= 43200) { const from = Math.max(left, to - 43200), R = await T.bybitKlines(s, from, to, x => say?.(Math.round((now - to + x * (to - from)) / (now - left) * 100))); if (!R.n) break; await T.merge(s, R); if (chart.symbol === s) chart.refresh(); } };

// ---- одно соединение: цены всех пар из списка и минутная свеча открытого графика ----
let ws = null, active = null, beat = 0, ping = 0, topics = new Set(), saver = 0;
const allowed = () => T.S.live && T.cut === Infinity && !T.test, send = o => ws?.readyState === 1 && ws.send(JSON.stringify(o));
const want = () => new Set([...T.coins.filter(c => !c.off).map(c => 'tickers.' + c.id), ...(active ? ['kline.1.' + name(active.s)] : [])]);
const sync = () => { if (ws?.readyState !== 1) return; const W = want(), add = [...W].filter(x => !topics.has(x)), cut = [...topics].filter(x => !W.has(x)); if (cut.length) send({op: 'unsubscribe', args: cut}); for (let i = 0; i < add.length; i += 10) send({op: 'subscribe', args: add.slice(i, i + 10)}); topics = W; };
const close = () => { clearInterval(ping); topics = new Set(); if (ws) { ws.onopen = ws.onclose = ws.onerror = ws.onmessage = null; ws.close(); ws = null; } };
const lost = () => { close(); if (!allowed()) return; if (active) { active.state('lost'); clearTimeout(T.again); T.again = setTimeout(T.connect, 4000); } else setTimeout(ensure, 6000); };
const ensure = () => { if (!allowed()) return close(); if (ws) return sync(); ws = new WebSocket(WS); beat = Date.now(); ws.onopen = sync; ws.onclose = ws.onerror = lost; ws.onmessage = hear; ping = setInterval(() => { if (Date.now() - beat > 45000) return lost(); send({op: 'ping'}); }, 18000); };
let later = 0; const redress = () => { later ||= setTimeout(() => { later = 0; T.dress(); legend(); }, 350); };
const hear = e => {
  beat = Date.now(); const m = JSON.parse(e.data); if (!m.topic) return; const [kind, a, b] = m.topic.split('.');
  if (kind === 'tickers') { const s = 'BY.' + a, q = T.livePrice[s] ||= {name: 'Bybit'}; if (m.data.lastPrice) q.price = +m.data.lastPrice; if (m.data.price24hPcnt) q.move = +m.data.price24hPcnt * 100; if (q.price) redress(); return; }
  if (kind !== 'kline' || !active || name(active.s) !== b) return; const {s, tick} = active;
  for (const k of m.data) { const t = k.start / 60000, M = T.store[s][T.loaded(s).at(-1)], end = M.t[M.n - 1]; if (t < end) continue; if (t - end <= 2) T.addMinutes(s, [{t, o: +k.open, h: +k.high, l: +k.low, c: +k.close}]); tick(+k.close, t); redress(); }
  saver ||= setTimeout(() => { saver = 0; T.persist(s).catch(console.error); }, 20000);
};
const old = T.source;
T.source = {name: 'Bybit, Binance и Kraken', has: s => !!name(s) || old.has(s),
  async history(s, from) { if (!name(s)) return old.history(s, from); const R = await T.bybitKlines(s, from, minute() + 1); return Array.from({length: R.n}, (_, i) => ({t: R.t[i], o: R.o[i], h: R.h[i], l: R.l[i], c: R.c[i]})); },
  connect(s, tick, state) { if (!name(s)) return old.connect(s, tick, state); active = {s, tick, state}; T.sourceName = 'Bybit'; ensure(); },
  stop() { old.stop(); active = null; if (!allowed()) close(); }};
const connect = T.connect; T.connect = async () => { const r = connect(); if (allowed()) ensure(); return r; };
addEventListener('offline', () => { if (ws) lost(); }); addEventListener('pagehide', close); document.addEventListener('visibilitychange', () => { if (!document.hidden && allowed() && (!ws || Date.now() - beat > 25000)) { close(); T.connect(); } });      // телефон разбудили — догружаем пропущенное

// ---- пара без истории: неделя загружается сама, дальше прошлое подгружается, когда листают влево ----
const card = [...$('stage').children].find(x => /Нет истории/.test(x.textContent) && x.classList.contains('card')), note = card.querySelector('p'), title = card.querySelector('h3'), first = note.textContent, open = T.open;
const online = T.el('<button class="main" style="margin-bottom:10px;width:100%">Включить онлайн</button>'); note.after(online); online.nextElementSibling.className = 'second'; online.nextElementSibling.style.width = '100%'; note.textContent = 'Живые цены Bybit включаются сразу. Для евро и индексов загрузите архивы';
online.onclick = () => { T.S.live = true; T.keep(); T.open(name(chart.symbol) ? chart.symbol : 'BY.BTCUSDT', T.S.tf); };
let loading = null;
T.open = async (s, tf) => {
  if (name(s) && !T.years(s).length && !T.test && loading !== s) {
    loading = s; T.S.live = true; card.classList.remove('hidden'); title.textContent = 'Загружаю ' + T.ASSETS[s].name; online.hidden = true; note.textContent = 'Цены за неделю с Bybit…';
    try { await T.loadBybit(s, 7, x => { note.textContent = `Цены за неделю с Bybit: ${x} %`; }); } catch (e) { title.textContent = 'Не загрузилось'; note.textContent = e.message; online.hidden = false; online.textContent = 'Попробовать ещё раз'; T.S.symbol = s; loading = null; await open(s, tf); return; }
    const mine = loading === s; loading = null; title.textContent = 'Нет истории'; note.textContent = first; online.hidden = false; online.textContent = 'Включить онлайн'; if (!mine) return;
  }
  return open(s, tf);
};
const past = chart.onNeedPast, spent = {}, CAP = {60: 45, 240: 90, 1440: 180, 10080: 365};
chart.onNeedPast = async () => {
  const s = chart.symbol; if (!name(s) || T.earlier(s)) return past(); if (chart.busy || !T.loaded(s).length || T.S.live === false || spent[s] === 'end') return; const start = T.store[s][T.loaded(s)[0]].t[0], have = (minute() - start) / 1440;
  if (chart.from > 5 && !(have < (CAP[chart.tf] || 0))) return; if (Date.now() < (spent[s] || 0)) return; chart.busy = true;
  try { const R = await T.bybitKlines(s, start - (chart.tf >= 1440 ? 43200 : chart.tf >= 60 ? 20160 : 5760), start); if (!R.n) spent[s] = 'end'; else { await T.merge(s, R); if (chart.symbol === s) chart.refresh(); } } catch (e) { spent[s] = Date.now() + 15000; console.warn(e); } finally { chart.busy = false; }
};

// ---- выбор любой пары Bybit ----
T.pickCoin = async () => {
  const w = T.window('Добавить с Bybit', '<div style="width:460px;max-width:100%"><input class="field" style="width:100%;margin-bottom:10px" placeholder="Например: DOGE, золото, NVDA"><div data-list style="height:min(52vh,460px);overflow:auto">Загружаю список…</div></div>'), box = w.box.querySelector('[data-list]'), input = w.box.querySelector('input'); let all;
  try { all = (await get('tickers?category=linear')).list.filter(x => /^[A-Z0-9]+USDT$/.test(x.symbol) && +x.lastPrice > 0).sort((a, b) => b.turnover24h - a.turnover24h); } catch (e) { return box.textContent = e.message; }
  const RU = {XAUUSDT: 'золото gold', XAGUSDT: 'серебро silver', QQQUSDT: 'nasdaq насдак', SPYUSDT: 's&p 500 sp500', CLUSDT: 'нефть oil wti', BZUSDT: 'нефть brent', BTCUSDT: 'биткоин bitcoin', ETHUSDT: 'эфир ethereum', SOLUSDT: 'солана', XRPUSDT: 'рипл', DOGEUSDT: 'доги', TONUSDT: 'тон', BNBUSDT: 'бнб'};
  const show = () => { const q = input.value.trim().toLowerCase().replace(/[/\s]/g, ''), L = all.filter(x => !q || x.symbol.toLowerCase().includes(q) || (RU[x.symbol] || '').replace(/\s/g, '').includes(q)); box.innerHTML = L.slice(0, 80).map(x => { const on = T.coins.some(c => c.id === x.symbol && !c.off), m = x.price24hPcnt * 100; return `<div class="row" style="border-bottom:1px solid var(--line)"><button data-open="${T.esc(x.symbol)}" style="flex:1;display:flex;gap:10px;height:44px;align-items:center;text-align:left"><b style="flex:1">${T.esc(T.ASSETS['BY.' + x.symbol]?.name || x.symbol.replace(/USDT$/, '/USDT'))}</b><span style="color:var(--muted)">${T.esc(x.lastPrice)}</span><b class="${m < 0 ? 'neg' : 'pos'}" style="width:66px;text-align:right">${m < 0 ? '−' : '+'}${Math.abs(m).toFixed(2)}%</b></button><button class="${on ? 'second' : 'main'}" style="width:44px;padding:6px 0" data-add="${T.esc(x.symbol)}" title="${on ? 'Убрать из списка' : 'Добавить в список'}">${on ? '✕' : '+'}</button></div>`; }).join('') || 'Ничего не нашлось'; };
  const put = (id, on) => { const L = T.coins.map(c => ({...c})), c = L.find(x => x.id === id); if (c) c.off = !on; else L.push(T.coinOf(id, all.find(x => x.symbol === id).lastPrice)); T.setCoins(L); T.S.coins = L; T.keep(); T.draw(); sync(); };
  input.oninput = show; show(); box.onclick = e => { const o = e.target.closest('[data-open]')?.dataset.open, a = e.target.closest('[data-add]')?.dataset.add; if (o) { put(o, true); w.close(); T.S.live = true; T.open('BY.' + o, T.S.tf); } if (a) { put(a, !T.coins.some(c => c.id === a && !c.off)); show(); } };
};
}
