// Реплей: выбор шага. Сам ход времени — в replay.js.
{
const R = T.replay, bar = R.bar, start = R.start, STEPS = [[0, 'Как график'], [1, '1 минута'], [5, '5 минут'], [15, '15 минут'], [30, '30 минут'], [60, '1 час']];
R.start = async t => { R.picking = false; await T.need(chart.symbol, t - 20000).catch(() => {}); if (T.S.live) { T.source?.stop(); T.state?.('off'); } start(t); };
let was1 = false;
R.bar = () => {
  bar(); if (was1 && !R.on && T.S.live) setTimeout(() => T.connect?.()); was1 = R.on; if (!R.on || !R.box?.isConnected) return; R.box.classList.add('dock'); R.box.style.whiteSpace = 'normal';
  const b = T.el(`<button class="btn" title="Шаг">${R.step ? STEPS.find(x => x[0] === R.step)[1] : 'Шаг: график'}</button>`); R.box.querySelector('[data-act="speed"]').after(b);
  b.onclick = e => { e.stopPropagation(); T.menu(b, STEPS.map(([n, x]) => `<button data-n="${n}">${x}</button>`).join(''), d => { R.step = +d.n; R.bar(); }); };
};
const press = document.querySelector('[title="Реплей"]'), was = press.onclick; press.onclick = () => { if (T.test) return; R.on ? R.exit() : was(); };
}
