// Правила двухфазных программ с сайтов проп-фирм. Дата, на которую они собраны, показана плашкой у выбранной фирмы.
// название, цель фазы 1 и фазы 2 в %, просадка всего и за день в фазе 1, всего и за день в фазе 2, минимум торговых дней,
// комиссия в ДОЛЛАРАХ за лот за вход и выход вместе (fx форекс, xau золото, idx индексы, btc за 1 BTC; нет поля — на сайте не указана), своп
T.firmsDate = '5 декабря 2026';
T.FIRMS = [
  ['AudacityCapital · 2-Step', 10, 5, 15, 7.5, 10, 5, 4, {}, 'есть'],
  ['Blue Guardian · 2 Step Nano', 8, 5, 10, 3, 10, 3, 0, {fx: 5, xau: 5, idx: 0, btc: 0}, 'не указан'],
  ['Blue Guardian · 2 Step Standard', 8, 4, 8, 4, 8, 4, 3, {fx: 5, xau: 5, idx: 0, btc: 0}, 'не указан'],
  ['Blueberry Funded · Prime', 8, 6, 10, 4, 10, 4, 3, {}, 'не указан'],
  ['BrightFunded · 2-Step Bright', 8, 5, 8, 4, 8, 4, 3, {}, 'есть, за доплату можно без него'],
  ['Fintokei · ProTrader', 8, 6, 10, 5, 10, 5, 3, {}, 'не указан'],
  ['Fintokei · ProTrader Scalp', 8, 6, 10, 5, 10, 5, 3, {fx: 3}, 'не указан'],
  ['Fintokei · ProTrader Swing', 8, 6, 10, 5, 10, 5, 3, {}, 'нет'],
  ['For Traders · Classic', 8, 5, 8, 4, 8, 4, 3, {}, 'есть'],
  ['FTMO · 2-Step', 10, 5, 10, 5, 10, 5, 4, {}, 'есть'],
  ['Funded Trading Plus · 2-Step Classic', 7, 7, 8, 4, 8, 4, 0, {}, 'нет'],
  ['FundedNext · Stellar 2-Step', 8, 5, 10, 5, 10, 5, 5, {}, 'есть, за доплату можно без него'],
  ['FundedNext · Stellar Lite', 8, 4, 8, 4, 8, 4, 2, {}, 'есть, за доплату можно без него'],
  ['FundingPips · 2 Step Standard', 8, 5, 10, 5, 10, 5, 3, {fx: 5, xau: 5, idx: 0}, 'есть, на валюте и золоте за доплату можно без него'],
  ['Goat Funded Trader · 2-Step GOAT', 8, 6, 10, 4, 10, 4, 3, {}, 'не указан'],
  ['IC Funded · 2-Step Professional', 10, 5, 10, 5, 10, 5, 3, {}, 'не указан'],
  ['Instant Funding · Two-Phase', 8, 5, 10, 5, 10, 5, 3, {fx: 5, xau: 5, btc: 1}, 'не указан'],
  ['Maven · Standard 2-Step', 8, 5, 8, 4, 8, 4, 3, {fx: 4, xau: 6}, 'нет'],
  ['SpiceProp · 2-Step', 7.5, 5, 11, 5.5, 11, 4.5, 0, {}, 'не указан'],
  ['The Trading Pit · CFD Intraday', 10, 5, 10, 5, 10, 5, 3, {fx: 4}, 'есть'],
  ['The5ers · High Stakes', 10, 5, 10, 5, 10, 5, 3, {}, 'есть'],
  ['ThinkCapital · Dual Step Swing', 9, 5, 7, 4, 7, 4, 3, {fx: 0, xau: 0, idx: 0, btc: 0}, 'есть'],
];
