// Пары Bybit: какие добавлены, их пункты и шаг размера. Ключ актива — «BY.» и имя на бирже, чтобы не смешивать цены с архивами и Binance.
{
const TITLES = {XAUUSDT: 'Золото XAU', XAGUSDT: 'Серебро XAG', QQQUSDT: 'NASDAQ (QQQ)', SPYUSDT: 'S&P 500 (SPY)', CLUSDT: 'Нефть WTI', BZUSDT: 'Нефть Brent'}, own = {...T.ASSETS}; own.BTCUSDT = {...own.BTCUSDT, group: 'Binance'};
T.S0 = [['BTCUSDT', 1, 1], ['ETHUSDT', 2, 0.1], ['SOLUSDT', 2, 0.01], ['XRPUSDT', 4, 0.0001], ['XAUUSDT', 2, 0.1], ['QQQUSDT', 2, 0.01], ['SPYUSDT', 2, 0.01]].map(([id, digits, pip]) => ({id, digits, pip}));
T.coinOf = (id, price) => { const p = +price, digits = Math.min(8, (String(price).split('.')[1] || '').length); return {id, digits, pip: +Math.max(10 ** -digits, 10 ** (Math.floor(Math.log10(p)) - 4)).toFixed(8)}; };
T.setCoins = list => {
  T.coins = list; const A = {}; T.core.coins = {BTCUSDT: {pip: 1, step: 0.001, unit: 'BTC'}};
  for (const c of list) { const unit = c.id.replace(/USDT$/, ''); A['BY.' + c.id] = {name: TITLES[c.id] || unit + '/USDT', group: 'Bybit', digits: c.digits, pip: c.pip, crypto: true, bybit: c.id, off: !!c.off}; T.core.coins['BY.' + c.id] = {pip: c.pip, step: Math.min(1, +(c.pip < 0.001 ? 1 : 0.001 / c.pip).toFixed(8)), unit}; }
  T.ASSETS = {...A, ...own};
};
T.setCoins(T.S0); const read = T.read;
T.read = async key => { const v = await read(key); if (key === 'state' && v?.coins?.length) T.setCoins(v.coins); return v; };
T.likeOld = s => ({'BY.BTCUSDT': 'BTCUSDT', 'BY.XAUUSDT': 'XAUUSD'})[s] || s;     // тот же рынок в новостях и ставках
}
