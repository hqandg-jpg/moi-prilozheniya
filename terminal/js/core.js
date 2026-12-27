// Счёт: сделки, калькулятор, Монте-Карло, проверка стратегий. Без экрана: этот файл можно запустить и отдельно, в Node.
// Время — минуты UTC. Свеча минуты: {t, o, h, l, c}.
globalThis.T = globalThis.T || {};
{
const C = T.core = {};
// ---- размер и издержки ----
// цена одного пункта на 1 единицу размера, $
C.coins = {BTCUSDT: {pip: 1, step: 0.001, unit: 'BTC'}};                          // монеты и контракты Bybit: размер в штуках, комиссия в %
C.coin = symbol => C.coins[symbol];
C.pipCost = (symbol, contract = 20) => C.coin(symbol)?.pip ?? ({EURUSD: 10, XAUUSD: 10}[symbol] || contract);
C.step = symbol => C.coin(symbol)?.step ?? 0.01;
C.notional = (symbol, size, price, contract = 20) => size * price * (C.coin(symbol) ? 1 : {EURUSD: 100000, XAUUSD: 100}[symbol] || contract);
// v: {symbol, pip, side, entry, stop, take, risk$ → money, leverage, contract, costs: {fee, spread, slip} | null, size?}
C.position = v => {
  const long = v.side === 'long', cost = C.pipCost(v.symbol, v.contract), k = v.costs || {fee: 0, spread: 0, slip: 0}, step = C.step(v.symbol);
  const stopPips = (long ? v.entry - v.stop : v.stop - v.entry) / v.pip, takePips = (long ? v.take - v.entry : v.entry - v.take) / v.pip;
  if (![v.entry, v.stop, v.take].every(Number.isFinite)) return {error: 'Впишите вход, стоп и тейк'};
  if (!(stopPips > 0)) return {error: long ? 'Стоп должен быть ниже цены входа' : 'Стоп должен быть выше цены входа'};
  if (!(takePips > 0)) return {error: long ? 'Тейк должен быть выше цены входа' : 'Тейк должен быть ниже цены входа'};
  const fee = exit => C.coin(v.symbol) ? (v.entry + exit) * (k.fee || 0) / 100 : k.fee || 0;
  const other = ((k.spread || 0) + 2 * (k.slip || 0)) * cost, lossPer = stopPips * cost + fee(v.stop) + other, winPer = takePips * cost - fee(v.take) - other;
  const size = v.size ?? Math.floor(v.money / lossPer / step + 1e-9) * step;
  const sum = C.notional(v.symbol, size, v.entry, v.contract);
  return {size, stopPips, takePips, loss: size * lossPer, win: size * winPer, ratio: takePips / stopPips, sum, margin: sum / (v.leverage > 0 ? v.leverage : 1), lossPer, costs: size * (fee(v.stop) + other)};
};

// ---- сделка на минутках ----
// ордер: {side, entry, stop, take}; дошла ли цена до входа в этой минуте (или перескочила через него между минутами)
C.reached = (o, m, prev) => (m.l <= o.entry && m.h >= o.entry) || (prev !== undefined && (prev - o.entry) * (m.o - o.entry) < 0);
C.hit = (d, m) => {                                                              // оба в одной минуте — стоп
  const long = d.side === 'long';
  if (long ? m.l <= d.stop : m.h >= d.stop) return 'stop';
  if (long ? m.h >= d.take : m.l <= d.take) return 'take';
  return null;
};
C.enter = (test, o, risk, t) => {                                                // первый стоп, риск в $ и размер запоминаются здесь навсегда
  const first = Math.abs(o.entry - o.stop) / test.pip, money = C.balance(test) * risk / 100;
  return {...o, firstStop: o.stop, risk: money, percent: risk, size: money / (first * C.pipCost(test.symbol, test.contract)), openedAt: t, left: 1, parts: []};
};
C.money = (test, d, exit, share = 1) => {                                        // результат доли сделки при выходе по цене exit
  const long = d.side === 'long', first = Math.abs(d.entry - d.firstStop), move = (long ? exit - d.entry : d.entry - exit) / first, size = d.size * share;
  const fee = C.coin(test.symbol) ? size * (d.entry + exit) * test.fee / 100 : size * test.fee, slip = size * test.slip * 2 * C.pipCost(test.symbol, test.contract);
  return {result: move * d.risk * share - fee - slip, fee, slip};
};
C.leave = (test, d, exit, t, why, share = d.left) => {                           // закрыть долю; закрыта вся — сделка уходит в список
  const r = C.money(test, d, exit, share); d.parts.push({share, exit, t, why, ...r}); d.left = Math.max(0, +(d.left - share).toFixed(9));
  if (d.left > 0) return null;
  const result = d.parts.reduce((s, p) => s + p.result, 0), closed = {...d, exit, closedAt: t, why, result, fee: d.parts.reduce((s, p) => s + p.fee, 0), slip: d.parts.reduce((s, p) => s + p.slip, 0), r: result / d.risk};
  test.closed.push(closed); closed.balance = C.balance(test); return closed;
};
C.balance = test => test.balance + test.closed.reduce((s, d) => s + d.result, 0);
C.balances = test => { let b = test.balance; return [b, ...test.closed.map(d => b += d.result)]; };

C.stats = test => {
  const L = test.closed, n = L.length, win = L.filter(d => d.result > 0), bad = L.filter(d => d.result < 0), sum = q => q.reduce((s, d) => s + d.result, 0);
  let peak = test.balance, drop = 0, dropPart = 0, up = 0, down = 0, a = 0, b = 0;
  for (const v of C.balances(test)) { peak = Math.max(peak, v); if (peak - v > drop) drop = peak - v; dropPart = Math.max(dropPart, (peak - v) / peak); }
  for (const d of L) { if (d.result > 0) { a++; b = 0; } else if (d.result < 0) { b++; a = 0; } else a = b = 0; up = Math.max(up, a); down = Math.max(down, b); }
  return {n, wins: win.length, losses: bad.length, total: sum(L), part: sum(L) / test.balance * 100, rate: n ? win.length / n * 100 : 0, factor: bad.length ? sum(win) / -sum(bad) : null,
    drop, dropPart: dropPart * 100, avgWin: win.length ? sum(win) / win.length : 0, avgLoss: bad.length ? sum(bad) / bad.length : 0, r: n ? L.reduce((s, d) => s + d.r, 0) / n : 0, sumR: L.reduce((s, d) => s + d.r, 0),
    up, down, best: n ? Math.max(...L.map(d => d.result)) : 0, worst: n ? Math.min(...L.map(d => d.result)) : 0};
};

// ---- Монте-Карло ----
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
// издержки одной сделки в долях стопа. Комиссия в $ за лот (у биткоина в $ за 1 BTC), уже за вход и выход вместе
C.costR = M => ((+M.fee || 0) / C.pipCost(M.symbol, M.contract) + (+M.spread || 0) + 2 * (+M.slip || 0) + (+M.swap || 0) * (+M.nights || 0)) / M.stop;
const maker = M => {                                                             // следующая сделка в R, издержки уже сняты
  if (M.trades?.length) return next => M.trades[Math.floor(next() * M.trades.length)];
  const cost = C.costR(M), p = M.win / 100; return next => (next() < p ? M.take * (0.65 + next() * 0.7) : -1) - cost;
};
const at = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))];
C.strategy = M => {
  const next = dice(7), deal = maker(M), runs = 3000, n = 100, all = [], ends = [], drops = [], rows = [];
  for (let k = 0; k < runs; k++) {
    let s = 0, peak = 0, drop = 0, row = 0, worst = 0; const P = [0];
    for (let i = 0; i < n; i++) { const x = deal(next) * M.risk; s += x; P.push(s); peak = Math.max(peak, s); drop = Math.max(drop, peak - s); if (x < 0) worst = Math.max(worst, ++row); else row = 0; }
    all.push(P); ends.push(s); drops.push(drop); rows.push(worst);
  }
  const mid = [], low = [], high = []; for (let i = 0; i <= n; i++) { const c = all.map(P => P[i]).sort((a, b) => a - b); mid.push(at(c, 0.5)); low.push(at(c, 0.05)); high.push(at(c, 0.95)); }
  for (const L of [ends, drops, rows]) L.sort((a, b) => a - b);
  const mean = M.trades?.length ? M.trades.reduce((a, b) => a + b, 0) / M.trades.length : M.win / 100 * M.take - (1 - M.win / 100) - C.costR(M);
  return {big: ends.filter(x => x > 0).length / runs * 100, mean, mid, low, high, end: at(ends, 0.5), from: at(ends, 0.05), to: at(ends, 0.95), drop: at(drops, 0.95), row: at(rows, 0.95), zero: M.trades?.length ? null : (1 + C.costR(M)) / (1 + M.take) * 100, paths: all.slice(0, 45)};
};
const phase = (next, deal, M, target, total, daily, risk, keep) => {
  let s = 0, days = 0; const P = keep ? [0] : null, per = Math.max(1, Math.round(M.perDay) || 1);
  for (; days < 4000;) {
    const start = s; days++;
    for (let i = 0; i < per; i++) { s += deal(next) * risk; if (P) P.push(s); if (s <= -total + 1e-9 || s - start <= -daily + 1e-9) return {ok: false, days, P}; }
    if (s >= target - 1e-9 && days >= M.minDays) return {ok: true, days, P};
  }
  return {ok: false, days, P};
};
C.firm = (M, risk = M.risk, runs = 4000) => {
  const next = dice(11), deal = maker(M), paths = [], took = []; let one = 0, both = 0;
  const total2 = M.total2 ?? M.total, day2 = M.day2 ?? M.day;
  for (let k = 0; k < runs; k++) {
    const a = phase(next, deal, M, M.t1, M.total, M.day, risk, k < 70); if (a.P) paths.push(a.P);
    if (!a.ok) continue; one++;
    const b = phase(next, deal, M, M.t2, total2, day2, risk); if (b.ok) { both++; took.push(a.days + b.days); }
  }
  took.sort((a, b) => a - b);
  return {big: both / runs * 100, phase1: one / runs * 100, phase2: one ? both / one * 100 : 0, days: took.length ? at(took, 0.5) : 0, took, paths, target: +M.t1, limit: -M.total};
};

// ---- проверка стратегии по правилам ----
// bars — свечи таймфрейма правил, minutes — {n, t, o, h, l, c} минуты. Правила — только данные; незнакомое правило даёт ошибку с его названием.
const SESSIONS = C.SESSIONS = {asia: ['Asia/Tokyo', 540, 1080], london: ['Europe/London', 480, 1020], newyork: ['America/New_York', 480, 1020]};
const shifts = {};
C.shift = (zone, t) => {                                                         // пояс минус UTC, в минутах
  if (zone === 'UTC') return 0;
  const h = Math.floor(t / 60), S = shifts[zone] ||= {map: new Map(), f: new Intl.DateTimeFormat('en-US', {timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric'})};
  let v = S.map.get(h); if (v !== undefined) return v;
  const p = {}; for (const x of S.f.formatToParts(new Date(h * 3600000))) p[x.type] = +x.value;
  v = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 60000 - h * 60; S.map.set(h, v); return v;
};
const LEVELS = {day: 'вчерашнего дня', asia: 'азиатской сессии', london: 'лондонской сессии', newyork: 'нью-йоркской сессии', last: 'последних свечей', fractal: 'последний фрактал', sma: 'скользящая средняя', ema: 'экспоненциальная средняя'};
const WHAT = {high: 'максимум', low: 'минимум', mid: 'середина'};
const CONDS = {closeAbove: 'свеча закрылась выше: ', closeBelow: 'свеча закрылась ниже: ', crossAbove: 'цена пересекла снизу вверх: ', crossBelow: 'цена пересекла сверху вниз: ', touch: 'цена коснулась: ', above: 'цена выше: ', below: 'цена ниже: ', bull: 'свеча растущая', bear: 'свеча падающая'};
C.levelName = L => {
  if (!L || !LEVELS[L.of]) throw new Error('Не понял уровень «' + (L?.of ?? L) + '»');
  if (L.of === 'sma' || L.of === 'ema') { if (!(L.n > 0)) throw new Error('У средней не указано число свечей n'); return LEVELS[L.of] + ' ' + L.n; }
  if (!WHAT[L.what] || (L.of === 'fractal' && L.what === 'mid')) throw new Error('Не понял, какой край уровня «' + L.of + '»: ' + L.what);
  if (L.of === 'last') { if (!(L.n > 0)) throw new Error('У последних свечей не указано число n'); return `${WHAT[L.what]} последних ${L.n} свечей`; }
  return L.of === 'fractal' ? `последний фрактал, ${WHAT[L.what]}` : `${WHAT[L.what]} ${LEVELS[L.of]}`;
};
const KNOWN = ['tf', 'long', 'short', 'stop', 'take', 'hours', 'days', 'perDay', 'maxMinutes', 'closeAt', 'zone', 'guessed'];
C.explain = R => {                                                               // правила простыми пунктами; заодно проверка, что всё понятно
  const L = [], n = x => String(x).replace('.', ',');
  for (const k in R) if (!KNOWN.includes(k)) throw new Error('Не понял правило «' + k + '»');
  if (![1, 5, 15, 30, 60, 240, 1440].includes(R.tf)) throw new Error('Не понял таймфрейм «' + R.tf + '»');
  if (!R.long?.length && !R.short?.length) throw new Error('Нет ни одного условия входа');
  for (const [id, name] of [['long', 'Лонг'], ['short', 'Шорт']]) if (R[id]?.length) L.push(`${name}: ` + R[id].map(c => {
    if (!CONDS[c?.type]) throw new Error('Не понял условие «' + (c?.type ?? c) + '»');
    return CONDS[c.type] + (c.type === 'bull' || c.type === 'bear' ? '' : C.levelName(c.level));
  }).join('; и '));
  const S = R.stop, K = R.take;
  if (S?.type === 'points' && S.value > 0) L.push(`Стоп ${n(S.value)} п`); else if (S?.type === 'atr' && S.value > 0) L.push(`Стоп ${n(S.value)} ATR ${S.n || 14}`);
  else if (S?.type === 'level') L.push('Стоп за уровень: ' + C.levelName(S.level) + (S.offset ? `, отступ ${n(S.offset)} п` : '')); else if (S?.type === 'candle') L.push('Стоп за свечу входа' + (S.offset ? `, отступ ${n(S.offset)} п` : ''));
  else throw new Error('Не понял стоп «' + (S?.type ?? 'не указан') + '»');
  if (K?.type === 'points' && K.value > 0) L.push(`Тейк ${n(K.value)} п`); else if (K?.type === 'r' && K.value > 0) L.push(`Тейк ${n(K.value)} стопа`); else if (K?.type === 'level') L.push('Тейк у уровня: ' + C.levelName(K.level)); else throw new Error('Не понял тейк «' + (K?.type ?? 'не указан') + '»');
  const zone = R.zone || 'UTC'; try { C.shift(zone, 0); } catch (e) { throw new Error('Не понял часовой пояс «' + zone + '»'); }
  const clock = x => { const m = /^(\d{1,2}):(\d{2})$/.exec(x); if (!m) throw new Error('Не понял время «' + x + '»'); return m[1] * 60 + +m[2]; };
  if (R.hours) { if (!Array.isArray(R.hours) || R.hours.length !== 2) throw new Error('Не понял часы входа'); R.hours.map(clock); L.push(`Вход с ${R.hours[0]} до ${R.hours[1]}, ${zone}`); }
  if (R.days) { if (!Array.isArray(R.days) || R.days.some(d => !(d >= 0 && d <= 6))) throw new Error('Не понял дни входа'); L.push('Дни: ' + R.days.map(d => ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][d]).join(', ')); }
  if (R.perDay !== undefined) { if (!(R.perDay >= 1)) throw new Error('Не понял, сколько сделок в день'); L.push(`Не больше ${R.perDay} в день`); }
  if (R.maxMinutes !== undefined) { if (!(R.maxMinutes > 0)) throw new Error('Не понял, через сколько минут закрывать'); L.push(`Закрыть через ${R.maxMinutes} мин`); }
  if (R.closeAt !== undefined) { clock(R.closeAt); L.push(`Закрыть в ${R.closeAt}, ${zone}`); }
  return L;
};
// dayStart(t) — начало торгового дня. test: {symbol, pip, balance, fee, slip, contract, from, to, risk, closed: []}
C.run = (R, B, M, test, dayStart) => {
  C.explain(R); test.closed = [];
  const zone = R.zone || 'UTC', mins = x => { const [h, m] = x.split(':'); return h * 60 + +m; }, local = t => { const z = t + C.shift(zone, t); return {m: ((z % 1440) + 1440) % 1440, d: new Date(z * 60000).getUTCDay(), day: Math.floor(z / 1440)}; };
  // уровни готовятся заранее; каждая свеча видит только то, что закрылось до неё
  const n = B.n, F = {};
  const need = JSON.stringify(R), use = x => need.includes(`"${x}"`);
  if (use('day')) { const a = F.day = {high: [], low: []}; let day = null, h = 0, l = 0, H = NaN, L = NaN; for (let i = 0; i < n; i++) { const d = dayStart(B.t[i]); if (d !== day) { if (day !== null) { H = h; L = l; } day = d; h = B.h[i]; l = B.l[i]; } else { h = Math.max(h, B.h[i]); l = Math.min(l, B.l[i]); } a.high.push(H); a.low.push(L); } }
  for (const s of ['asia', 'london', 'newyork']) if (use(s)) {                    // последняя закончившаяся сессия
    const [tz, from, to] = SESSIONS[s], a = F[s] = {high: [], low: []}; let on = null, h = 0, l = 0, H = NaN, L = NaN;
    for (let i = 0; i < n; i++) { const z = B.t[i] + C.shift(tz, B.t[i]), m = ((z % 1440) + 1440) % 1440, id = m >= from && m < to ? Math.floor(z / 1440) : null; if (id !== on) { if (on !== null) { H = h; L = l; } on = id; h = -Infinity; l = Infinity; } if (id !== null) { h = Math.max(h, B.h[i]); l = Math.min(l, B.l[i]); } a.high.push(H); a.low.push(L); }
  }
  if (use('fractal')) { const a = F.fractal = {high: [], low: []}; let H = NaN, L = NaN; for (let i = 0; i < n; i++) { const k = i - 2; if (k >= 2) { if ([k - 2, k - 1, k + 1, k + 2].every(j => B.h[k] > B.h[j])) H = B.h[k]; if ([k - 2, k - 1, k + 1, k + 2].every(j => B.l[k] < B.l[j])) L = B.l[k]; } a.high.push(H); a.low.push(L); } }
  const avg = {}, line = (kind, k) => avg[kind + k] ||= (() => { const a = []; let s = 0; for (let i = 0; i < n; i++) { if (kind === 'sma') { s += B.c[i]; if (i >= k) s -= B.c[i - k]; a.push(i >= k - 1 ? s / k : NaN); } else { s = i ? s + (B.c[i] - s) * 2 / (k + 1) : B.c[0]; a.push(i >= k - 1 ? s : NaN); } } return a; })();
  const atr = k => avg['atr' + k] ||= C.atr(B, k);
  const level = (L, i) => {                                                       // для свечи i; «последние N» — до неё самой
    if (L.of === 'sma' || L.of === 'ema') return line(L.of, L.n)[i];
    let h, l; if (L.of === 'last') { if (i < L.n) return NaN; h = -Infinity; l = Infinity; for (let k = i - L.n; k < i; k++) { h = Math.max(h, B.h[k]); l = Math.min(l, B.l[k]); } } else { h = F[L.of].high[i]; l = F[L.of].low[i]; }
    return L.what === 'high' ? h : L.what === 'low' ? l : (h + l) / 2;
  };
  const yes = (c, i) => {
    if (c.type === 'bull') return B.c[i] > B.o[i]; if (c.type === 'bear') return B.c[i] < B.o[i];
    const p = level(c.level, i); if (!isFinite(p)) return false;
    if (c.type === 'above') return B.c[i] > p; if (c.type === 'below') return B.c[i] < p; if (c.type === 'touch') return B.l[i] <= p && B.h[i] >= p;
    if (c.type === 'closeAbove') return B.c[i] > p && B.o[i] <= p; if (c.type === 'closeBelow') return B.c[i] < p && B.o[i] >= p;
    const q = level(c.level, i - 1); return c.type === 'crossAbove' ? B.c[i] > p && B.c[i - 1] <= q : B.c[i] < p && B.c[i - 1] >= q;
  };
  let k = 0, count = 0, today = null, free = 0; const pip = test.pip;
  for (let i = 1; i < n; i++) {
    const end = i + 1 < n ? Math.min(B.t[i] + R.tf, B.t[i + 1]) : B.t[i] + R.tf;
    if (end < test.from || end >= test.to || end < free) continue;
    const z = local(end); if (z.day !== today) { today = z.day; count = 0; }
    if (R.perDay && count >= R.perDay) continue; if (R.days && !R.days.includes(z.d)) continue;
    if (R.hours) { const a = mins(R.hours[0]), b = mins(R.hours[1]); if (a < b ? z.m < a || z.m >= b : z.m < a && z.m >= b) continue; }
    const side = R.long?.length && R.long.every(c => yes(c, i)) ? 'long' : R.short?.length && R.short.every(c => yes(c, i)) ? 'short' : null; if (!side) continue;
    while (k < M.n && M.t[k] < end) k++; if (k >= M.n || M.t[k] >= test.to) break;
    const long = side === 'long', way = long ? 1 : -1, entry = M.o[k], S = R.stop, K = R.take, off = (S.offset || 0) * pip;
    const stop = S.type === 'points' ? entry - way * S.value * pip : S.type === 'atr' ? entry - way * S.value * atr(S.n || 14)[i] : S.type === 'candle' ? (long ? B.l[i] - off : B.h[i] + off) : level(S.level, i) - way * off;
    const dist = (entry - stop) * way; if (!(dist > pip * 0.05)) continue;
    const take = K.type === 'points' ? entry + way * K.value * pip : K.type === 'r' ? entry + way * K.value * dist : level(K.level, i); if (!((take - entry) * way > 0)) continue;
    const d = C.enter(test, {side, symbol: test.symbol, entry, stop, take, reason: (long ? R.long : R.short).map(c => CONDS[c.type] + (c.level ? C.levelName(c.level) : '')).join('; ')}, test.risk, M.t[k]);
    let j = k + 1, out = null;
    for (; j < M.n; j++) {
      if (M.t[j] >= test.to) { out = [M.c[j - 1], 'конец периода']; break; }
      const h = C.hit(d, {l: M.l[j], h: M.h[j]}); if (h) { out = [h === 'stop' ? stop : take, h === 'stop' ? 'стоп' : 'тейк']; break; }
      if (R.maxMinutes && M.t[j] - d.openedAt >= R.maxMinutes) { out = [M.c[j], 'по времени']; break; }
      if (R.closeAt) { const q = local(M.t[j]), a = mins(R.closeAt), w = local(M.t[j - 1]); if (q.m >= a && (w.m < a || q.day !== w.day)) { out = [M.o[j], 'по времени']; break; } }
    }
    if (!out) { j = M.n - 1; out = [M.c[j], 'конец истории']; }
    C.leave(test, d, out[0], M.t[j], out[1]); count++; free = M.t[j] + 1; k = j;
    if (C.balance(test) <= 0) break;
  }
  return test;
};
C.atr = (B, k) => { const a = []; let s = 0; for (let i = 0; i < B.n; i++) { const r = i ? Math.max(B.h[i], B.c[i - 1]) - Math.min(B.l[i], B.c[i - 1]) : B.h[i] - B.l[i]; if (i < k) { s += r; a.push(i === k - 1 ? s / k : NaN); if (i === k - 1) s /= k; } else a.push(s = (s * (k - 1) + r) / k); } return a; };
}
