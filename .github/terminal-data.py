# Собирает новости, цифры экономики и ставки рынка для «Торгового терминала». Только чтение открытых адресов, без ключей.
import base64, csv, io, json, re, sys, time, urllib.request
src = json.loads(re.search(r'window\.SOURCES = (\{.*\});', open('terminal/data/sources.js', encoding='utf-8').read(), re.S).group(1))
try: old = json.load(open(sys.argv[1]))
except Exception: old = {}
def get(u, wait=25):
    b = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0', 'Accept': '*/*'}), timeout=wait).read()
    if not b or b.lstrip()[:15].lower().startswith((b'<!doctype html', b'<html')): raise ValueError('не те данные')
    return b.decode('utf-8-sig')
out = lambda L: 'date,value\n' + '\n'.join(f'{d},{v}' for d, v in sorted(L))
def day(p):
    p = str(p)
    if 'Q' in p: return f'{p[:4]}-{int(p[-1]) * 3 - 2:02d}-01'
    return p if len(p) == 10 else p[:7] + '-01'
def bls(i): return lambda: out([(f"{x['year']}-{x['period'][1:]}-01", x['value']) for x in json.loads(get('https://api.bls.gov/publicAPI/v1/timeseries/data/' + i))['Results']['series'][0]['data'] if re.match(r'M(0\d|1[0-2])$', x['period']) and re.match(r'[\d.]+$', x['value'])])
def nyfed(): return out([(x['effectiveDate'], x['targetRateTo']) for x in json.loads(get('https://markets.newyorkfed.org/api/rates/unsecured/effr/last/250.json'))['refRates']])
def ecb(k): return lambda: out([(day(r['TIME_PERIOD']), r['OBS_VALUE']) for r in csv.DictReader(io.StringIO(get(f'https://data-api.ecb.europa.eu/service/data/{k}?format=csvdata&lastNObservations=30'))) if r['OBS_VALUE']])
def stat(k):
    def f():
        j = json.loads(get('https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/' + k + '&lastTimePeriod=24&format=JSON')); t = j['dimension']['time']['category']['index']
        if len(j['value']) > len(t): raise ValueError('несколько рядов')
        return out([(day(p), j['value'][str(i)]) for p, i in t.items() if str(i) in j['value']])
    return f
def nomics(k): return lambda: (lambda d: out([(p if len(p) == 10 else p + '-01', v) for p, v in zip(d['period_start_day'], d['value']) if isinstance(v, (int, float))][-30:]))(json.loads(get('https://api.db.nomics.world/v22/series/' + k + '?observations=1'))['series']['docs'][0])
def fred(i): return lambda: get('https://fred.stlouisfed.org/graph/fredgraph.csv?id=' + i, 12)
MORE = {
 'us_rate': [nyfed, fred('DFEDTARU')], 'us_cpi': [bls('CUUR0000SA0'), nomics('BLS/cu/CUUR0000SA0'), fred('CPIAUCNS')], 'us_jobs': [bls('LNS14000000'), nomics('BLS/ln/LNS14000000'), fred('UNRATE')],
 'us_gdp': [nomics('BEA/NIPA-T10101/A191RL-Q'), stat('naidq_10_gdp?geo=US&unit=CLV_PCH_PRE&s_adj=SCA&na_item=B1GQ'), fred('A191RL1Q225SBEA')],
 'eu_rate': [ecb('FM/D.U2.EUR.4F.KR.DFR.LEV'), ecb('FM/B.U2.EUR.4F.KR.DFR.LEV')], 'eu_cpi': [ecb('HICP/M.U2.N.000000.4D0.ANR'), stat('prc_hicp_minr?geo=EA&unit=RCH_A&coicop18=TOTAL'), stat('prc_hicp_manr?geo=EA&unit=RCH_A&coicop=CP00'), ecb('ICP/M.U2.N.000000.4.ANR')],
 'eu_jobs': [stat('une_rt_m?geo=EA21&s_adj=SA&age=TOTAL&unit=PC_ACT&sex=T'), stat('une_rt_m?geo=EA20&s_adj=SA&age=TOTAL&unit=PC_ACT&sex=T')], 'eu_gdp': [stat('namq_10_gdp?geo=EA21&unit=CLV_PCH_PRE&s_adj=SCA&na_item=B1GQ'), stat('namq_10_gdp?geo=EA20&unit=CLV_PCH_PRE&s_adj=SCA&na_item=B1GQ')]}
def slim(k, s):                                                                   # телефону нужны только цена, шанс, срок и деньги
    keep = lambda x, L: {q: x[q] for q in L if x.get(q) is not None}
    if k.startswith('pm_'): return json.dumps({'events': [{**keep(e, ['title', 'endDate', 'closed']), 'markets': [keep(m, ['groupItemTitle', 'question', 'outcomePrices', 'volume']) for m in e.get('markets', [])]} for e in json.loads(s)['events'] if 'above' in e['title'].lower()]})
    if k.startswith('ks_'): return json.dumps({'markets': [keep(m, ['event_ticker', 'strike_type', 'floor_strike', 'close_time', 'yes_bid_dollars', 'yes_ask_dollars', 'last_price_dollars', 'volume_fp']) for m in json.loads(s)['markets'] if 'greater' in m.get('strike_type', '')]})
    return s
log = []
for k, u in src.items():
    why = []
    for i, f in enumerate(MORE.get(k) or [lambda: get(u)]):
        try:
            s = slim(k, f())
            if k in MORE and s.count('\n') < 2: raise ValueError('пусто')
            old[k] = {'t': int(time.time()), 'd': base64.b64encode(s.encode()).decode()}; log.append(f'{k}: готово, источник {i + 1}, {len(s)}; {s[-40:]!r} {why}'); break
        except Exception as e: why.append(f'{i + 1}: {type(e).__name__} {e}'[:150])
    else: log.append(f'{k}: не ответил, прошлые данные остались {why}')
json.dump(old, open(sys.argv[1], 'w')); open(re.sub(r'[^/]+$', 'status.txt', sys.argv[1]), 'w').write('\n'.join(log)); print('\n'.join(log))
