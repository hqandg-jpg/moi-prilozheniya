// Реплей: рынок идёт свеча за свечой. Всё держится на T.cut — первой минуте, которой ещё не видно.
{
T.ICONS.replay = '<path d="M4 4v12M8 4.5l8 5.5-8 5.5z"/>'; T.ICONS.play = '<path d="M6 4l10 6-10 6z"/>'; T.ICONS.pause = '<path d="M7 4v12M13 4v12"/>';
T.ICONS.next = '<path d="M5 4l8 6-8 6zM15 4v12"/>'; T.ICONS.back = '<path d="M15 4l-8 6 8 6zM5 4v12"/>';
T.replay = {on: false, picking: false, step: 0, speed: 1, timer: 0};
const R = T.replay;
R.start = t => { R.on = true; R.picking = false; R.step = 0; R.move(t); };
R.move = t => {                                                                // поставить границу и обновить график
  T.setCut(t); const s = chart.symbol; chart.bars = T.bars(s, chart.tf);
  const last = chart.bars.n - 1; if (last > chart.right - 3 || last < chart.right - chart.W / chart.barW) chart.right = last + chart.space;
  chart.changed(); T.draw(); R.bar();
};
R.size = () => R.step || Math.min(chart.tf, 1440);                             // шаг в минутах; 0 — как таймфрейм графика
R.next = () => { const m = T.next(chart.symbol, T.cut); if (m === null) return R.pause(); R.move(T.start(chart.symbol, R.size(), m) + R.size()); };
R.prev = () => { const m = T.prev(chart.symbol, T.cut); if (m !== null) R.move(T.start(chart.symbol, R.size(), m)); };
R.play = () => { R.timer = setInterval(R.next, 1000 / R.speed); R.bar(); };
R.pause = () => { clearInterval(R.timer); R.timer = 0; R.bar(); };
R.exit = () => { clearInterval(R.timer); Object.assign(R, {on: false, picking: false, timer: 0}); T.setCut(Infinity); chart.bars = T.bars(chart.symbol, chart.tf); chart.toEnd(); T.draw(); R.bar(); };
R.bar = () => {
  R.box?.remove(); button.classList.toggle('on', R.on || R.picking);
  if (!R.on) return;
  const c = T.clock(T.cut), b = (icon, act, title) => `<button class="btn" data-act="${act}" title="${title}">${T.icon(icon)}</button>`;
  R.box = T.el(`<div style="position:absolute;left:50%;bottom:44px;transform:translateX(-50%);display:flex;gap:4px;align-items:center;padding:6px 9px;border-radius:14px;background:var(--bar);color:var(--barfg);box-shadow:0 12px 34px rgba(0,0,0,.4);white-space:nowrap">
    ${b('back', 'prev', 'Назад')}${b(R.timer ? 'pause' : 'play', 'play', 'Играть, пробел')}${b('next', 'next', 'Вперёд')}<button class="btn" data-act="speed" title="Скорость">${R.speed}×</button>
    <b style="padding:0 8px">${c.d} ${T.MONTHS[c.mo]} ${c.y}  ${T.two(c.h)}:${T.two(c.m)}</b><button class="btn neg" data-act="exit">Выйти</button></div>`);
  R.box.onclick = e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a) act[a](); };
  $('stage').append(R.box);
};
const act = {prev: () => { R.pause(); R.prev(); }, next: () => { R.pause(); R.next(); }, play: () => R.timer ? R.pause() : R.play(), exit: R.exit,
  speed: () => { const L = [1, 2, 3, 5, 10]; R.speed = L[(L.indexOf(R.speed) + 1) % L.length]; if (R.timer) { clearInterval(R.timer); R.play(); } else R.bar(); }};
const button = T.button('replay', 'Реплей', () => R.on ? R.exit() : (R.picking = !R.picking, R.bar(), chart.draw()));
// выбор начала: линия идёт за мышью, справа от неё всё притенено
chart.layers.push((ctx, c) => {
  if (!R.picking || !c.mouse) return;
  const x = c.x(Math.round(c.i(c.mouse.x)) + 0.5);
  ctx.globalAlpha = 0.55; ctx.fillStyle = c.color('chart'); ctx.fillRect(x, 0, c.W - x, c.H); ctx.globalAlpha = 1; ctx.fillStyle = c.color('accent'); ctx.fillRect(x, 0, 2, c.H);
});
chart.canvas.addEventListener('pointerup', e => {
  if (!R.picking) return;
  const i = Math.min(chart.bars.n - 1, Math.max(0, Math.round(chart.i(chart.zone(e).x)))), t = chart.bars.t[i];
  R.start(t + (chart.tf > 1440 ? 7 * 1440 : chart.tf));
});
addEventListener('keydown', e => {
  if (e.target.matches?.('input, textarea')) return;
  if (e.key === 'Escape' && R.picking) { R.picking = false; R.bar(); chart.draw(); }
  if (!R.on) return;
  const a = {' ': 'play', ArrowRight: 'next', ArrowLeft: 'prev'}[e.key]; if (a) { e.preventDefault(); act[a](); }
});
}
