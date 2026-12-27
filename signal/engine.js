// Правила сигнала. Считаются только по закрытым свечам, поэтому метки не появляются задним числом.
// Свечи: массивы t (мс), o, h, l, c. Те же правила в индикаторе для TradingView.
(function (G) {
  const P = {pivot: 5, ema: 34, atr: 14, fresh: 8, gap: 0.2, stop: 1.5, tp: [1, 2, 3], fee: 0.1};
  function run(B, opt) {
    const S = Object.assign({}, P, opt), n = B.c.length, out = {ema: [], breaks: [], gaps: [], levels: [], trades: [], open: null, S};
    let e = B.c[0], a = 0, hi = null, lo = null, trend = 0, up = -1e9, dn = -1e9, gu = -1e9, gd = -1e9, T = null; const k = 2 / (S.ema + 1), atr = [];
    const pivot = (V, i, w) => { for (let j = 1; j <= S.pivot; j++) if (w * V[i - j] >= w * V[i] || w * V[i + j] > w * V[i]) return false; return true; };
    for (let i = 0; i < n; i++) {
      e = i ? e + (B.c[i] - e) * k : e; out.ema.push(e);
      const r = i ? Math.max(B.h[i], B.c[i - 1]) - Math.min(B.l[i], B.c[i - 1]) : B.h[i] - B.l[i]; a = i < S.atr ? (a * i + r) / (i + 1) : (a * (S.atr - 1) + r) / S.atr; atr.push(a);
      // открытая сделка: сначала стоп, потом цели; после первой цели стоп в безубытке со следующей свечи
      if (T) {
        const w = T.side; let end = null;
        if (w > 0 ? B.l[i] <= T.sl : B.h[i] >= T.sl) { T.gross += (3 - T.hit) / 3 * (T.sl - T.entry) * w / T.risk; end = T.hit ? 'безубыток' : 'стоп'; }
        else { while (T.hit < 3 && (w > 0 ? B.h[i] >= T.tp[T.hit] : B.l[i] <= T.tp[T.hit])) { T.gross += S.tp[T.hit] / 3; T.hits.push(i); T.hit++; } if (T.hit === 3) end = 'TP3'; else if (T.hit) T.sl = T.entry; }
        if (end) { T.end = i; T.why = end; T.net = T.gross - T.cost; out.trades.push(T); T = null; }
      }
      // максимум и минимум подтверждаются только через S.pivot свечей
      const p = i - S.pivot; if (p >= S.pivot) { if (pivot(B.h, p, 1)) { if (hi) hi.end = i; out.levels.push(hi = {i: p, p: B.h[p], high: true, end: null}); } if (pivot(B.l, p, -1)) { if (lo) lo.end = i; out.levels.push(lo = {i: p, p: B.l[p], high: false, end: null}); } }
      if (hi && !hi.used && B.c[i] > hi.p) { out.breaks.push({i, from: hi.i, p: hi.p, up: true, name: trend < 0 ? 'CHoCH' : 'BOS'}); hi.used = true; hi.end = i; trend = 1; up = i; }
      if (lo && !lo.used && B.c[i] < lo.p) { out.breaks.push({i, from: lo.i, p: lo.p, up: false, name: trend > 0 ? 'CHoCH' : 'BOS'}); lo.used = true; lo.end = i; trend = -1; dn = i; }
      if (i > 1) { if (B.l[i] - B.h[i - 2] > S.gap * a) { out.gaps.push({i: i - 1, top: B.l[i], low: B.h[i - 2], up: true}); gu = i; } if (B.l[i - 2] - B.h[i] > S.gap * a) { out.gaps.push({i: i - 1, top: B.l[i - 2], low: B.h[i], up: false}); gd = i; } }
      if (!T && i > S.ema * 2) {
        const rise = e > out.ema[i - 1], long = trend > 0 && i - up <= S.fresh && i - gu <= S.fresh && (i === up || i === gu) && rise && B.c[i] > e, short = trend < 0 && i - dn <= S.fresh && i - gd <= S.fresh && (i === dn || i === gd) && !rise && B.c[i] < e;
        if (long || short) { const w = long ? 1 : -1, risk = a * S.stop, entry = B.c[i]; T = {side: w, i, entry, risk, sl: entry - w * risk, sl0: entry - w * risk, tp: S.tp.map(q => entry + w * q * risk), hit: 0, hits: [], gross: 0, cost: S.fee / 100 * entry / risk}; }
      }
    }
    for (const g of out.gaps) { g.end = null; for (let i = g.i + 2; i < n; i++) if (g.up ? B.l[i] <= g.low : B.h[i] >= g.top) { g.end = i; break; } }
    out.open = T; const L = out.trades, m = L.length; out.stat = {n: m, win: m ? L.filter(t => t.net > 0).length / m * 100 : 0, gross: L.reduce((s, t) => s + t.gross, 0), net: L.reduce((s, t) => s + t.net, 0)};
    return out;
  }
  G.Signal = {run, P}; if (typeof module !== 'undefined') module.exports = G.Signal;
})(typeof window !== 'undefined' ? window : globalThis);
