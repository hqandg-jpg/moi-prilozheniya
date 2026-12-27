// Анализ: экран с вкладками и готовыми блоками. Чужих данных и расчётов здесь ещё нет, их добавит следующий промпт.
// T.report(актив) → {main: ['фраза', …]}
// T.moneyFacts() → {USD: {rate: '4,25 %', facts: [['Инфляция', '3,1 %', 1], …]}, EUR: …, GBP: …}, 1 — выросла, −1 — упала
// T.similar(актив, с, по) → {text: 'Чаще рост', up: 8, down: 4, flat: 3, days: [{t, alike: 94, move: '+42 п'}, …]}
// T.bets(актив) → [{title, up: 64, down: 36, low: '45 000', high: '48 500', money: '$297 тыс.', levels: [['47 000', 58], …]}]
// новости лежат в window.NEWS: [{t: минута UTC, money, strong, name, fact, wait, was}, …]
{
T.report = T.moneyFacts = T.similar = T.bets = null;
T.S.analysis ||= {tab: 'report', symbol: 'EURUSD'};
T.ICONS.analysis = '<path d="M4 16V9M8.5 16V4M13 16v-5M17 16V7"/>';
const TABS = [['report', 'Утренний отчёт'], ['news', 'Новости и валюты'], ['similar', 'Похожие дни'], ['indexes', 'NASDAQ и S&P 500'], ['bets', 'Ставки рынка']];
const none = text => `<div class="card empty">${text}</div>`;
const percent = x => `<b class="${x < 0 ? 'neg' : 'pos'}">${(x < 0 ? '−' : '+') + Math.abs(x).toFixed(2).replace('.', ',')} %</b>`;

T.today = symbol => {                                                // свечи с начала дня и ход в процентах
  const B = T.bars(symbol, 15);
  if (!B.n) return null;
  const day = T.start(symbol, 1440, B.t[B.n - 1]); let from = B.n - 1;
  while (from > 0 && B.t[from - 1] >= day) from--;
  return {B, from, to: B.n - 1, move: (B.c[B.n - 1] / B.o[from] - 1) * 100};
};

const BLOCKS = {
  report(el, s) {
    const d = T.today(s), r = T.report?.(s);
    el.innerHTML = `<div class="card" style="margin-bottom:14px"><h3 style="font-size:22px">${T.ASSETS[s].name} ${d ? T.price(s, d.B.c[d.to]) : ''}</h3>
        ${r ? r.main.map(x => `<p style="font-size:15px;line-height:1.7">• ${T.esc(x)}</p>`).join('') : '<p style="color:var(--muted)">Отчёт добавит следующий промпт</p>'}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
        <div class="card"><h3>Сегодня ${d ? percent(d.move) : ''}</h3><canvas style="width:100%;height:260px"></canvas></div>
        <div class="card"><h3>Все активы сегодня</h3>${Object.keys(T.ASSETS).map(x => { const q = T.today(x); return `<div class="row"><span>${T.ASSETS[x].name}</span>
          <b>${q ? T.price(x, q.B.c[q.to]) : '—'}</b><span style="flex:none;width:80px;text-align:right">${q ? percent(q.move) : ''}</span></div>`; }).join('')}</div></div>`;
    if (d) T.mini(el.querySelector('canvas'), d.B, d.from, d.to);
  },
  news(el) {
    const M = T.moneyFacts?.() || {}, L = (window.NEWS || []).slice(-40), empty = [['Инфляция'], ['Безработица'], ['ВВП']];
    const money = [['USD', 'Доллар', '#0B8F62', '#065A40'], ['EUR', 'Евро', '#7446E8', '#43219E'], ['GBP', 'Фунт', '#D92F66', '#8E1540']];
    el.innerHTML = `<div class="cards" style="grid-template-columns:repeat(3,1fr);margin-bottom:14px">${money.map(([id, name, a, b]) => `
      <div class="card" style="background:linear-gradient(135deg,${a},${b});border:0;color:#fff"><b style="font-size:19px">${name}</b>
        <div style="font-size:36px;font-weight:800;margin:6px 0">${T.esc(M[id]?.rate ?? '—')}</div>
        ${(M[id]?.facts || empty).map(([n, v = '—', way]) => `<div style="display:flex;justify-content:space-between;line-height:1.9"><span>${T.esc(n)}</span><b>${T.esc(v)}${way > 0 ? ' ↑' : way < 0 ? ' ↓' : ''}</b></div>`).join('')}</div>`).join('')}</div>`
      + (L.length ? `<div class="card"><h3>Что вышло и что впереди</h3><table>${L.map(x => { const c = T.clock(x.t); return `<tr><td>${c.d} ${T.MONTHS[c.mo]} ${T.two(c.h)}:${T.two(c.m)}</td>
        <td>${T.esc(x.money)}</td><td><b>${T.esc(x.name)}</b></td><td>${T.esc(x.fact ?? '—')}</td><td>ждали ${T.esc(x.wait ?? '—')}</td><td>было ${T.esc(x.was ?? '—')}</td></tr>`; }).join('')}</table></div>` : none('Новостей пока нет'));
  },
  similar(el, s) {
    const d = T.today(s), r = d && T.similar?.(s, d.B.t[d.from], d.B.t[d.to] + 15);
    el.innerHTML = '<div class="card" style="margin-bottom:14px"><h3>На какие дни похож этот кусок</h3><canvas style="width:100%;height:230px"></canvas></div>' + (!r ? none('Поиск похожих дней добавит следующий промпт') : `
      <div class="card" style="margin-bottom:14px"><div style="font-size:34px;font-weight:800">${T.esc(r.text)}</div><p>рост ${r.up}, падение ${r.down}, на месте ${r.flat}</p><small>Это прошлое, а не прогноз</small></div>
      <div class="cards" style="grid-template-columns:repeat(3,1fr)">${r.days.map(x => { const c = T.clock(x.t); return `<div class="card"><canvas data-day="${x.t}" style="width:100%;height:110px"></canvas>
        <b>${c.d} ${T.MONTHS[c.mo]} ${c.y}</b><br><small>похож на ${x.alike} %, дальше ${T.esc(x.move)}</small><br><button class="second" data-open="${x.t}" style="margin-top:8px">Открыть</button></div>`; }).join('')}</div>`);
    if (d) T.mini(el.querySelector('canvas'), d.B, Math.max(0, d.from - 192), d.to);
    el.querySelectorAll('[data-day]').forEach(c => { const B = T.bars(s, 60), from = B.t.findIndex(t => t >= +c.dataset.day); if (from >= 0) T.mini(c, B, from, Math.min(B.n - 1, from + 47)); });
    el.querySelectorAll('[data-open]').forEach(b => b.onclick = async () => {
      T.go(null); await T.open(s, 15); chart.right = chart.indexAt(+b.dataset.open) + chart.W / 2 / chart.barW; chart.changed();
    });
  },
  indexes(el) {                                                      // две линии от одной точки: ход за сегодня
    const a = T.today('US100'), b = T.today('US500');
    if (!a || !b) return void (el.innerHTML = none('Нет истории индексов'));
    el.innerHTML = `<div class="card"><h3>Кто сильнее сегодня: ${Math.abs(a.move - b.move) < 0.05 ? 'наравне' : a.move > b.move ? 'NASDAQ' : 'S&amp;P 500'}</h3>
      <p style="margin-bottom:12px"><span style="color:#8B5CF6">NASDAQ</span> ${percent(a.move)} &nbsp; S&amp;P 500 ${percent(b.move)}</p><canvas style="width:100%;height:300px"></canvas></div>`;
    const {ctx, w, h} = T.fit(el.querySelector('canvas')), L = [a, b].map(d => d.B.c.slice(d.from, d.to + 1).map(p => (p / d.B.o[d.from] - 1) * 100));
    const all = L.flat(), lo = Math.min(0, ...all), hi = Math.max(0, ...all);
    L.forEach((P, k) => {
      ctx.strokeStyle = k ? chart.color('series') : '#8B5CF6'; ctx.lineWidth = 2.5; ctx.beginPath();
      P.forEach((v, i) => ctx.lineTo(i / (P.length - 1) * w, 10 + (hi - v) / (hi - lo || 1) * (h - 20))); ctx.stroke();
    });
  },
  bets(el, s) {
    const L = T.bets?.(s), tile = (v, note, cls = '') => `<div class="card"><div class="number ${cls}">${v}</div><small>${note}</small></div>`;
    el.innerHTML = !L ? none('Ставки рынка подключит следующий промпт') : !L.length ? none('Сейчас на этот актив не ставят') : L.map(x => `<div class="card" style="margin-bottom:14px"><h3>${T.esc(x.title)}</h3>
      <div class="cards" style="margin-bottom:10px">${tile(x.up + ' %', 'цена будет выше, чем сейчас', 'pos')}${tile(x.down + ' %', 'цена будет ниже', 'neg')}${tile(T.esc(x.low + '–' + x.high), 'скорее всего здесь')}${tile(T.esc(x.money), 'поставлено')}</div>
      ${x.levels.map(([p, v]) => `<div class="row"><b style="width:90px">${T.esc(p)}</b><i style="height:10px;border-radius:5px;background:var(--accent);width:${v * 0.7}%"></i><b>${v} %</b></div>`).join('')}</div>`).join('');
  },
};

T.page('analysis', {name: 'Анализ', color: '#F0508F', icon: 'analysis', open(el) {
  const A = T.S.analysis;
  el.innerHTML = T.head('Анализ') + `
    <div class="seg" style="margin-bottom:12px">${Object.keys(T.ASSETS).map(s => `<button data-s="${s}" class="${s === A.symbol ? 'on' : ''}">${T.ASSETS[s].name}</button>`).join('')}</div>
    <div class="seg" style="margin-bottom:18px;height:46px">${TABS.map(([id, n]) => `<button data-tab="${id}" style="flex:1" class="${id === A.tab ? 'on' : ''}">${n}</button>`).join('')}</div><div data-body></div>`;
  el.onclick = e => {
    const {s, tab} = e.target.dataset;
    if (!s && !tab) return;
    if (s) A.symbol = s; else A.tab = tab;
    T.keep(); T.go('analysis');
  };
  BLOCKS[A.tab](el.querySelector('[data-body]'), A.symbol);
}, picture(canvas) {                                                 // ход активов за день столбиками
  const {ctx, w, h} = T.fit(canvas), L = Object.keys(T.ASSETS).map(s => [s, T.today(s)]).filter(x => x[1]);
  const max = Math.max(0.01, ...L.map(x => Math.abs(x[1].move))); ctx.font = '600 13px sans-serif'; ctx.textBaseline = 'middle';
  L.forEach(([s, d], i) => {
    const y = (i + 0.5) * h / L.length, len = Math.abs(d.move) / max * w * 0.28;
    ctx.fillStyle = chart.color('axis'); ctx.fillText(T.ASSETS[s].name, 0, y);
    ctx.fillStyle = chart.color(d.move < 0 ? 'dn' : 'up'); ctx.fillRect(d.move < 0 ? w * 0.65 - len : w * 0.65, y - 7, len, 14);
  });
}});
}
