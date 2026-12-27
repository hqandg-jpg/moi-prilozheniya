// Главная: карточка на каждый раздел из T.pages. Новый раздел появляется здесь сам.
{
T.ICONS.home = '<path d="M3.5 9.5L10 4l6.5 5.5M5.5 8.5V16h9V8.5"/>';
document.body.classList.add('has-home');                                       // кнопки разделов сверху больше не нужны
T.page('home', {name: 'Главная', icon: 'home', open(el) {
  const all = [['chart', {name: 'Графики', color: '#12C98B', note: T.ASSETS[T.S.symbol].name, picture: c => { const B = T.bars(T.S.symbol, 15); if (B.n) T.mini(c, B, Math.max(0, B.n - 60), B.n - 1); }}],
    ...Object.entries(T.pages).filter(([id]) => id !== 'home')], now = new Date();
  el.parentNode.classList.add('home');
  el.innerHTML = `<header><h1>Терминал</h1><b>${T.DAYS[now.getDay()]}, ${now.getDate()} ${T.MONTHS[now.getMonth()]}</b></header>
    <div class="wall">${all.map(([id, p]) => `<button class="tile" data-id="${id}" style="--c:${p.color}"><canvas></canvas><div><b>${p.name}</b><small>${p.note || ''}</small></div></button>`).join('')}</div>`;
  el.querySelectorAll('.tile').forEach((b, i) => { b.onclick = () => T.go(b.dataset.id === 'chart' ? null : b.dataset.id); all[i][1].picture?.(b.firstChild); });
}});
T.pages.home.button.classList.remove('nav'); $('top').prepend(T.pages.home.button);
}
